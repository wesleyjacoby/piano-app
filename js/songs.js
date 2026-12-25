// Every song, built in or imported, uses one format:
// { id, title, level, bpm, notes: [{ p: MIDI number, t: start beat, d: beats, h: 'R'|'L', f?: finger }] }
export async function loadLibrary() {
  const ids = await (await fetch('songs/index.json')).json();
  return Promise.all(ids.map(async id => (await fetch(`songs/${id}.json`)).json()));
}
export function validate(song) {
  const bad = [];
  if (!song.title) bad.push('no title');
  if (!(song.bpm > 0)) bad.push('no tempo');
  if (!song.notes?.length) bad.push('no notes');
  else if (song.notes.some(n => !(n.p >= 36 && n.p <= 96))) bad.push('notes outside a 61-key keyboard');
  else if (song.notes.some(n => !(n.t >= 0 && n.d > 0 && 'RL'.includes(n.h)))) bad.push('bad note timing or hand');
  return bad;
}
