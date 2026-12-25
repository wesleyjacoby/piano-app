import { loadLibrary, validate } from './songs.js';
import { importFile } from './import/index.js';
import * as progress from './progress.js';
import { playScreen } from './play.js';
import { THEMES, theme, setTheme, apply } from './theme.js';

const app = document.getElementById('app');
let songs = [], player = null, cleanup = null;

// Small DOM helper. Text is always set as text, never as HTML.
export function el(tag, props = {}, ...kids) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
}
function show(...nodes) { cleanup?.(); cleanup = null; app.replaceChildren(...nodes); }

function profiles() {
  const name = el('input', { placeholder: 'New player name', maxLength: 20 });
  show(el('header', { className: 'row' }, el('h1', { textContent: "Who's playing?" })),
    el('div', { className: 'row' }, ...progress.players().map(p =>
      el('button', { textContent: p, onclick: () => { player = p; home(); } }))),
    el('div', { className: 'row' }, name, el('button', { textContent: 'Add player', onclick: () => {
      if (name.value.trim()) { progress.addPlayer(name.value.trim()); profiles(); } } })));
}

function home(message = '') {
  const file = el('input', { type: 'file', accept: '.musicxml,.xml,.mxl,.mid,.midi', onchange: async () => {
    try {
      const song = await importFile(file.files[0]);
      const problems = validate(song);
      if (problems.length) throw new Error(problems.join('; '));
      songs.push(song);
      home(`Added “${song.title}” for this session.`);
    } catch (e) { home(`Could not import: ${e.message}`); }
  } });
  show(el('header', { className: 'row' }, el('h1', { textContent: `Hello, ${player}` }),
      el('label', { className: 'file' }, '+ Import song', file),
      el('button', { textContent: 'Switch player', onclick: profiles })),
    el('p', { className: 'muted', textContent: message }),
    el('div', { className: 'songs' }, ...[...songs].sort((a, b) => a.level - b.level).map(song => {
      const best = progress.best(player, song.id);
      return el('button', { className: 'song', onclick: () => { show(); cleanup = playScreen(app, song, player, home); } },
        el('span', { className: 'title', textContent: song.title }),
        el('span', { className: 'muted', textContent: `Level ${song.level}${best === null ? '' : ` · best: ${best} wrong`}` }));
    })),
    colourPicker());
}

function colourPicker() {
  const buttons = THEMES.map(t => {
    const swatch = el('span', { className: 'swatch' });
    swatch.style.background = t.swatch;
    const b = el('button', { onclick: () => { setTheme(t.id); mark(); } }, swatch, t.name);
    b.dataset.id = t.id;
    return b;
  });
  const mark = () => buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === theme())));
  mark();
  return el('section', {}, el('h2', { textContent: 'Colours' }), el('div', { className: 'row themes' }, ...buttons));
}

apply();
songs = await loadLibrary();
profiles();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
