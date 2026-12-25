// Practice screen: connects the inputs, the song player and the display.
import { el } from './dom.js';
import { createPlayer } from './player.js';
import { createBars, noteName } from './display/bars.js';
import { startMic } from './input/mic.js';
import { startMidi } from './input/midi.js';
import { tone } from './audio.js';
import * as progress from './progress.js';

const FINGERS = [null, 'thumb', 'index finger', 'middle finger', 'ring finger', 'little finger'];
const HANDS = { R: 'right hand', L: 'left hand' };

export function playScreen(root, song, who, back) {
  const status = el('p', { role: 'status', textContent: 'Wait for me: play the bars as they reach the keys.' });
  const prompt = el('div', { className: 'prompt', ariaLive: 'polite' });
  const canvas = el('canvas', { ariaLabel: 'Falling notes above a keyboard' });
  let mic = null, demo = [], finished = null, missed = false;

  // Says which key comes next, in words, so it never relies on colour.
  function ask() {
    if (finished !== null) { prompt.textContent = `Finished. Wrong notes: ${finished}.`; return; }
    const notes = player.next(mic ? 'mic' : 'touch');
    const parts = notes.map(n => {
      const hand = new Set(notes.map(x => x.h)).size > 1 ? ` (${HANDS[n.h]})` : '';
      return `${noteName(n.p)}${n.f ? ` with your ${FINGERS[n.f]} (finger ${n.f})` : ''}${hand}`;
    });
    prompt.textContent = parts.length ? `${missed ? 'Not that one. ' : ''}Play ${parts.join(' and ')}` : '';
  }
  const player = createPlayer(song, {
    wrong: () => { missed = true; ask(); },
    right: () => { missed = false; ask(); },
    done: wrong => { finished = wrong; progress.save(who, song.id, wrong); ask(); }
  });
  const bars = createBars(canvas, song, player, () => mic ? 'mic' : 'touch', midi => { if (!mic) tone(midi); player.press(midi, 'touch'); });
  const midiStop = startMidi(m => player.press(m, 'midi'), name => { status.textContent = `MIDI connected: ${name}`; });
  const stopDemo = () => { demo.forEach(o => { try { o.stop(); } catch {} }); demo = []; };
  const micButton = el('button', { className: 'go', textContent: 'Start listening', onclick: async () => {
    if (mic) { mic(); mic = null; micButton.textContent = 'Start listening'; status.textContent = 'Not listening.'; ask(); return; }
    stopDemo();
    try {
      mic = await startMic(m => player.press(m, 'mic'));
      micButton.textContent = 'Stop listening'; status.textContent = 'Listening. The mic only checks your right hand.'; ask();
    } catch { status.textContent = 'Microphone unavailable. Try Safari, over https.'; }
  } });
  const screen = el('div', { className: 'practice' },
    el('header', {},
      el('button', { textContent: 'Exit', onclick: () => back() }),
      el('div', { className: 'title' }, el('h1', { textContent: song.title }), status),
      micButton,
      el('button', { textContent: 'Hear it', onclick: () => {
        if (mic) { status.textContent = 'Stop listening first, or the app hears itself.'; return; }
        stopDemo(); demo = song.notes.map(n => tone(n.p, n.t * 60 / song.bpm, n.d * 60 / song.bpm));
      } }),
      el('button', { textContent: 'Start over', onclick: () => { stopDemo(); player.reset(); finished = null; missed = false; ask(); } })),
    prompt, canvas);
  root.append(screen);
  ask();
  return () => { stopDemo(); mic?.(); midiStop(); bars.stop(); };
}
