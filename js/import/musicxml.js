// Basic MusicXML reader: single piano part, one tempo. Ties are joined. Repeats are not expanded.
// Rejects bars longer than the time signature (a missing <backup> causes this).
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function parseMusicXML(xml, fileName) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const part = doc.querySelector('score-partwise > part');
  if (!part) throw new Error('not a score-partwise MusicXML file');
  const num = (node, q, fallback = 0) => Number(node.querySelector(q)?.textContent ?? fallback);
  const notes = [], ties = {};
  let divisions = 1, barLength = 4, start = 0;
  for (const bar of part.querySelectorAll(':scope > measure')) {
    divisions = num(bar, 'attributes > divisions', divisions);
    const time = bar.querySelector('attributes > time');
    if (time) barLength = num(time, 'beats') * 4 / num(time, 'beat-type');
    let pos = 0, previous = 0, longest = 0;
    for (const e of bar.children) {
      const d = num(e, ':scope > duration') / divisions;
      if (e.tagName === 'backup') pos -= d;
      else if (e.tagName === 'forward') pos += d;
      else if (e.tagName === 'note' && !e.querySelector('grace')) {
        const at = e.querySelector('chord') ? previous : pos;
        if (!e.querySelector('chord')) { previous = pos; pos += d; }
        const pitch = e.querySelector('pitch');
        if (pitch) {
          const p = 12 * (num(pitch, 'octave') + 1) + STEP[pitch.querySelector('step').textContent] + num(pitch, 'alter');
          const h = num(e, 'staff', 1) === 2 ? 'L' : 'R', key = h + p;
          const stop = e.querySelector('tie[type="stop"]'), go = e.querySelector('tie[type="start"]');
          let note = stop && ties[key];
          if (note) note.d += d; else notes.push(note = { p, t: start + at, d, h });
          if (go) ties[key] = note; else delete ties[key];
        }
      }
      longest = Math.max(longest, pos);
    }
    if (longest > barLength + 0.01) throw new Error(`bar ${bar.getAttribute('number')} is too long (${longest} beats instead of ${barLength})`);
    start += bar.getAttribute('implicit') === 'yes' ? longest : barLength;
  }
  const bpm = Number(doc.querySelector('sound[tempo]')?.getAttribute('tempo') ?? 80);
  const title = doc.querySelector('work-title, movement-title')?.textContent ?? fileName;
  return { id: `import-${fileName}`, title, level: 9, bpm, notes };
}
