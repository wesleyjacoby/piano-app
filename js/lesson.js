// Lesson screen: one step at a time through see, hear, try and play.
import { el, icon } from './dom.js';
import { stavePreview } from './display/stave.js';
import { noteName } from './display/bars.js';
import { startMic } from './input/mic.js';
import { startMidi } from './input/midi.js';
import { tone } from './audio.js';

const FINGERS = [null, 'thumb', 'index finger', 'middle finger', 'ring finger', 'little finger'];
const KINDS = { see: 'See', hear: 'Hear', try: 'Try', play: 'Play' };
const SPEED = 0.7; // seconds per beat when the app plays

export async function loadLessons() {
  const ids = await (await fetch('lessons/index.json')).json();
  return Promise.all(ids.map(async id => (await fetch(`lessons/${id}.json`)).json()));
}
// Gives each note its place in time, so the stave can draw it. A { rest } entry is silence.
export const timed = entries => {
  let t = 0;
  const notes = [];
  for (const n of entries) {
    if (!n.rest) notes.push({ ...n, t, h: 'R' });
    t += n.rest ?? n.d;
  }
  return { notes, length: t };
};

// Longer music is written two bars to a line.
function music(notes, length, current, options) {
  const lines = length > 8 ? Array.from({ length: Math.ceil(length / 8) }, (_, i) => notes.filter(n => Math.floor(n.t / 8) === i)) : [notes];
  const slots = Math.max(...lines.map(l => l.length));
  let before = 0;
  const staves = lines.map(l => {
    const stave = stavePreview({ notes: l }, { ...options, beats: Infinity, slots, current: current - before });
    before += l.length;
    return stave;
  });
  return el('div', { className: lines.length > 1 ? 'music two' : 'music' }, ...staves);
}

export function lessonScreen(root, lesson, { back, done }) {
  let index = 0, mic = null, listening = false, timers = [], sounds = [], stopped = false;
  let at = 0, misses = 0, simpler = false, say = '', lit = null;
  const step = () => lesson.steps[index];
  const notes = () => timed(step().notes).notes;
  const playing = () => step().kind === 'try' || step().kind === 'play';
  const complete = () => !playing() || at >= notes().length;

  const screen = el('div', { className: 'split lesson' });
  root.append(screen);
  const midiStop = startMidi(press, () => {});

  function quiet() {
    timers.forEach(clearTimeout); timers = [];
    sounds.forEach(o => { try { o.stop(); } catch {} }); sounds = [];
    lit = null;
  }
  function stopMic() { listening = false; mic?.(); mic = null; }

  function press(midi) {
    if (!playing() || complete()) return;
    if (midi !== notes()[at].p) { misses++; say = 'Not that one. Try again.'; render(); return; }
    at++; misses = 0; say = 'Good.';
    render();
  }

  function hear() {
    stopMic(); quiet();
    notes().forEach((n, i) => {
      const when = n.t * SPEED;
      sounds.push(tone(n.p, when, n.d * SPEED));
      timers.push(setTimeout(() => { lit = i; render(); }, when * 1000));
    });
    timers.push(setTimeout(() => { lit = null; render(); }, timed(step().notes).length * SPEED * 1000));
  }

  async function toggleMic() {
    if (listening) { stopMic(); say = 'Not listening.'; render(); return; }
    quiet(); listening = true;
    try {
      const stop = await startMic(press);
      // The player may have moved on while the browser was asking permission.
      if (stopped || !listening) { stop(); return; }
      mic = stop; say = 'Listening.';
    } catch { listening = false; say = 'Microphone unavailable. Tap the keys instead.'; }
    render();
  }

  function go(to) {
    quiet();
    index = to; at = 0; misses = 0; simpler = false; say = '';
    if (!playing()) stopMic();
    render();
  }

  // In words, so the instruction never relies on colour.
  function prompt() {
    const s = step(), all = notes();
    if (playing()) {
      if (complete()) return 'Well done. That is all of them.';
      const n = all[at], help = s.kind === 'try' || misses >= 2;
      const ask = help ? `Play ${noteName(n.p)} with your ${FINGERS[n.f]} (finger ${n.f})` : `Play note ${at + 1} of ${all.length}`;
      const gap = n.t - (at ? all[at - 1].t + all[at - 1].d : 0);
      const text = gap > 0 ? `Rest for ${gap} ${gap === 1 ? 'beat' : 'beats'}, then ${ask[0].toLowerCase()}${ask.slice(1)}` : ask;
      return say && say !== 'Good.' ? `${say} ${text}` : text;
    }
    if (lit !== null) return `${noteName(all[lit].p)}, finger ${all[lit].f}`;
    return s.notes.map(n => n.rest ? 'rest' : noteName(n.p)).join(', ');
  }

  function keyboard(marked) {
    const fingers = new Map(marked.map(n => [n.p, n.f]));
    const keys = [];
    for (let m = 60; m <= 71; m++) {
      const white = !noteName(m).match(/[♯♭]/), finger = fingers.get(m);
      const whitesBefore = keys.filter(k => k.classList.contains('white')).length;
      const key = el('button', { className: `key ${white ? 'white' : 'black'}${finger ? ' on' : ''}`,
        ariaLabel: `${noteName(m)}${m === 60 ? ', middle C' : ''}${finger ? `, finger ${finger}` : ''}`,
        onclick: () => { if (!listening) sounds.push(tone(m)); press(m); } },
        finger ? el('b', { textContent: finger }) : null,
        white && step().kind !== 'play' ? el('span', { textContent: noteName(m) }) : null);
      key.style.left = white ? `${whitesBefore / 7 * 100}%` : `${(whitesBefore - 0.28) / 7 * 100}%`;
      keys.push(key);
    }
    return el('div', { className: 'keys' }, ...keys);
  }

  function render() {
    if (stopped) return;
    const s = step(), all = notes(), last = index === lesson.steps.length - 1;
    const current = playing() ? (complete() ? -1 : at) : lit ?? -1;
    const marked = s.kind === 'play' ? (misses >= 2 && !complete() ? [all[at]] : [])
      : s.kind === 'try' ? (complete() ? [] : [all[at]])
      : lit !== null ? [all[lit]] : s.kind === 'see' ? all : [];
    const focused = document.activeElement?.ariaLabel ?? document.activeElement?.textContent;
    screen.replaceChildren(
      el('section', { className: 'panel' },
        el('div', { className: 'top' }, el('button', { textContent: 'Back', onclick: back }),
          el('span', { textContent: `${KINDS[s.kind]} · step ${index + 1} of ${lesson.steps.length}` })),
        el('div', { className: 'lead' }, el('h1', { textContent: s.title })),
        el('p', { className: 'sub', textContent: simpler ? s.another : s.text }),
        el('button', { className: 'another', textContent: simpler ? 'Show the first explanation' : 'Explain it another way',
          onclick: () => { simpler = !simpler; render(); } }),
        el('div', { className: 'foot' },
          complete() ? null : el('button', { textContent: 'Skip this step', onclick: () => last ? done(false) : go(index + 1) }),
          index > 0 ? el('button', { textContent: 'Previous step', onclick: () => go(index - 1) }) : null,
          el('button', { className: 'go', disabled: !complete(), onclick: () => last ? done(true) : go(index + 1) },
            last ? 'Finish lesson' : 'Next', icon('next')))),
      el('section', { className: 'side' },
        el('p', { className: 'say', role: 'status', textContent: prompt() }),
        music(all, timed(s.notes).length, current, { bars: true, letters: s.kind !== 'play', counts: lesson.count, align: 'xMidYMid' }),
        keyboard(marked),
        el('div', { className: 'tools' },
          s.kind === 'hear' || s.kind === 'see' ? el('button', { onclick: hear }, 'Hear it') : null,
          playing() ? el('button', { textContent: listening ? 'Stop listening' : 'Use the microphone', onclick: toggleMic }) : null,
          playing() && at > 0 ? el('button', { textContent: 'Start again', onclick: () => go(index) }) : null)));
    // Rebuilding the screen must not lose the keyboard user's place.
    [...screen.querySelectorAll('button')].find(b => (b.ariaLabel ?? b.textContent) === focused)?.focus({ preventScroll: true });
  }

  render();
  return () => { stopped = true; quiet(); stopMic(); midiStop(); };
}
