let ctx;
export const audio = () => { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); return ctx; };
export function tone(midi, delay = 0, length = 0.5) {
  const a = audio(), o = a.createOscillator(), g = a.createGain(), at = a.currentTime + delay;
  o.type = 'triangle'; o.frequency.value = 440 * 2 ** ((midi - 69) / 12);
  g.gain.setValueAtTime(0.001, at); g.gain.exponentialRampToValueAtTime(0.25, at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, at + length);
  o.connect(g).connect(a.destination); o.start(at); o.stop(at + length);
  return o;
}
