import { loadLibrary, validate } from './songs.js';
import { importFile } from './import/index.js';
import * as progress from './progress.js';
import { playScreen } from './play.js';
import { el, icon } from './dom.js';
import { stavePreview } from './display/stave.js';

const app = document.getElementById('app');
let songs = [], player = null, cleanup = null;

function show(...nodes) { cleanup?.(); cleanup = null; app.replaceChildren(...nodes); window.scrollTo(0, 0); }
const split = (panel, side) => show(el('div', { className: 'split' }, el('section', { className: 'panel' }, ...panel), side));

const item = (name, note, onclick, before = null) => el('button', { className: 'item', onclick },
  before,
  el('span', { className: 'text' }, el('span', { className: 'name', textContent: name }), el('span', { className: 'note', textContent: note })),
  el('span', { className: 'arrow' }, icon('next')));

const byLevel = () => [...songs].sort((a, b) => a.level - b.level);
function songNote(song) {
  const best = progress.best(player, song.id);
  return `Level ${song.level} · ${best === null ? 'not finished yet' : `best: ${best} wrong`}`;
}
function practise(song, back) {
  progress.opened(player, song.id);
  show();
  cleanup = playScreen(app, song, player, back);
}

// mode: null picks a player, 'remove' chooses one to delete, or the name awaiting confirmation.
function profiles(mode = null) {
  player = null;
  const name = el('input', { placeholder: 'New player name', maxLength: 20, ariaLabel: 'New player name' });
  const add = e => { e.preventDefault(); if (name.value.trim()) { progress.addPlayer(name.value.trim()); profiles(); } };
  const names = progress.players();
  const doomed = names.includes(mode) ? mode : null;
  const avatar = p => el('span', { className: 'avatar', textContent: [...p][0].toUpperCase() });
  const done = p => {
    const n = progress.finished(p);
    return n ? `${n} ${n === 1 ? 'song' : 'songs'} finished` : 'No songs finished yet';
  };
  const rows = names.map(p => mode
    ? item(p, 'Tap to remove', () => profiles(p), avatar(p))
    : item(p, done(p), () => { player = p; home(); }, avatar(p)));
  const side = doomed
    ? [el('h2', { textContent: `Remove ${doomed}?` }),
      el('p', { className: 'muted', textContent: 'Their progress on this device is deleted. This cannot be undone.' }),
      el('div', { className: 'add' },
        el('button', { textContent: 'Keep player', onclick: () => profiles() }),
        el('button', { className: 'danger', textContent: `Remove ${doomed}`, onclick: () => { progress.removePlayer(doomed); profiles(); } }))]
    : [...rows,
      mode ? null : el('form', { className: 'add', onsubmit: add }, name, el('button', { textContent: 'Add player' })),
      // The last player cannot be removed.
      names.length > 1 ? el('button', { className: 'quiet', textContent: mode ? 'Done' : 'Remove a player', onclick: () => profiles(mode ? null : 'remove') }) : null];
  split(
    [el('div', { className: 'lead' }, el('h1', { textContent: mode ? 'Remove a player' : "Who's playing?" })),
      el('p', { className: 'sub', textContent: mode ? 'Choose who to remove.' : 'Pick your name to carry on.' }),
      el('div', { className: 'foot' })],
    el('section', { className: 'side middle' }, ...side.filter(Boolean)));
}

function home() {
  const recent = progress.recent(player).map(id => songs.find(s => s.id === id)).filter(Boolean);
  const current = recent[0] ?? byLevel()[0], review = recent[1];
  split(
    [el('div', { className: 'top' }, el('span', { textContent: player })),
      el('div', { className: 'lead' }, el('h1', { textContent: current.title })),
      el('p', { className: 'sub', textContent: songNote(current) }),
      el('div', { className: 'stave' }, stavePreview(current)),
      el('div', { className: 'foot' }, el('button', { className: 'go', onclick: () => practise(current, home) },
        icon('play'), recent.length ? 'Continue' : 'Start'))],
    el('section', { className: 'side' },
      el('h2', { textContent: 'Today' }),
      review ? item('Review', review.title, () => practise(review, home)) : null,
      item('Songs', `${songs.length} ready, or import one`, () => library()),
      item('Switch player', `Playing as ${player}`, () => profiles())));
}

function library(message = '') {
  const file = el('input', { type: 'file', accept: '.musicxml,.xml,.mxl,.mid,.midi', onchange: async () => {
    try {
      const song = await importFile(file.files[0]);
      const problems = validate(song);
      if (problems.length) throw new Error(problems.join('; '));
      songs.push(song);
      library(`Added “${song.title}” until the app is closed.`);
    } catch (e) { library(`Could not import: ${e.message}`); }
  } });
  split(
    [el('div', { className: 'top' }, el('button', { textContent: 'Back', onclick: home })),
      el('div', { className: 'lead' }, el('h1', { textContent: 'Your songs' })),
      el('p', { className: 'sub', textContent: 'Play any song you like, or add your own.' }),
      el('p', { className: 'sub', role: 'status', textContent: message }),
      el('div', { className: 'foot' }, el('label', { className: 'file go' }, '+ Import a song', file))],
    el('section', { className: 'side' }, ...byLevel().map(s => item(s.title, songNote(s), () => practise(s, () => library())))));
}

songs = await loadLibrary();
profiles();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
