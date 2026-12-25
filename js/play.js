// Practice screen: connects the inputs, the song player and the display.
import { el } from './app.js';
import { createPlayer } from './player.js';
import { createBars } from './display/bars.js';
import { startMic } from './input/mic.js';
import { startMidi } from './input/midi.js';
import { tone } from './audio.js';
import * as progress from './progress.js';

export function playScreen(root, song, who, back) {
  const status = el('p', { className: 'muted', textContent: 'Wait for me: play the bars at the bottom.' });
  const canvas = el('canvas');
  let mic = null, demo = [];
  const player = createPlayer(song, {
    wrong: () => { status.textContent = 'Not that one. Try again.'; },
    right: () => { status.textContent = 'Good.'; },
    done: wrong => { progress.save(who, song.id, wrong); status.textContent = `Finished. Wrong notes: ${wrong}.`; }
  });
  const bars = createBars(canvas, song, player, midi => { if (!mic) tone(midi); player.press(midi, 'touch'); });
  const midiStop = startMidi(m => player.press(m, 'midi'), name => { status.textContent = `MIDI connected: ${name}`; });
  const stopDemo = () => { demo.forEach(o => { try { o.stop(); } catch {} }); demo = []; };
  const micButton = el('button', { className: 'primary', textContent: 'Start listening', onclick: async () => {
    if (mic) { mic(); mic = null; micButton.textContent = 'Start listening'; return; }
    stopDemo();
    try { mic = await startMic(m => player.press(m, 'mic')); micButton.textContent = 'Stop listening'; status.textContent = 'Listening. With the mic, only the right hand is checked.'; }
    catch { status.textContent = 'Microphone unavailable. Try Safari, over https.'; }
  } });
  root.append(el('header', { className: 'row practice' },
    el('button', { textContent: 'Exit', onclick: () => back() }),
    el('h1', { textContent: song.title }), status, micButton,
    el('button', { textContent: 'Hear it', onclick: () => {
      if (mic) { status.textContent = 'Stop listening first, or the app hears itself.'; return; }
      stopDemo(); demo = song.notes.map(n => tone(n.p, n.t * 60 / song.bpm, n.d * 60 / song.bpm));
    } }),
    el('button', { textContent: 'Start over', onclick: () => { stopDemo(); player.reset(); } })), canvas);
  return () => { stopDemo(); mic?.(); midiStop(); bars.stop(); };
}
