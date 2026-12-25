// A short treble stave, for Home and lessons. The full "music only" view is still to come.
const LETTERS = ['C', 'C', 'D', 'E', 'E', 'F', 'F', 'G', 'A', 'A', 'B', 'B'];
const SIGNS = { 1: '♯', 3: '♭', 6: '♯', 8: '♭', 10: '♭' };
const GAP = 16, BOTTOM = 104; // line spacing, and the y of the bottom line (E above middle C)

function shape(tag, attrs, text) {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text) n.textContent = text;
  return n;
}
// Silences are the gaps between notes, split into two-beat and one-beat rests.
function withRests(notes, first) {
  const items = [];
  let t = first;
  notes.forEach((n, i) => {
    while (n.t > t) {
      const d = n.t - t >= 4 && t % 4 === 0 ? 4 : n.t - t >= 2 && t % 2 === 0 ? 2 : Math.min(1, n.t - t);
      items.push({ rest: true, t, d });
      t += d;
    }
    items.push({ ...n, i });
    t = n.t + n.d;
  });
  return items;
}
function rest(x, d) {
  const mid = BOTTOM - 2 * GAP;
  if (d >= 2) return shape('rect', { x: x - 9, y: d >= 4 ? BOTTOM - 3 * GAP : mid - 8, width: 18, height: 8, fill: 'currentColor' });
  return shape('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 3.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round',
    d: `M${x - 3} ${mid - 22}l9 12l-7 8l7 10q-12 -3 -5 10` });
}
const line = (x1, y1, x2, y2, width = 2) => shape('line', { x1, y1, x2, y2, stroke: 'currentColor', 'stroke-width': width });
// Steps up the stave from middle C: one per letter name.
const step = p => (Math.floor(p / 12) - 5) * 7 + 'CDEFGAB'.indexOf(LETTERS[p % 12]);

export function stavePreview(song, { beats = 8, letters = true, current = -1, bars = false, counts = false, slots = 0, align = 'xMinYMid' } = {}) {
  const right = song.notes.filter(n => n.h === 'R').sort((a, b) => a.t - b.t);
  // Bars are four beats long, counted from the start of the music.
  const first = Math.floor((right[0]?.t ?? 0) / 4) * 4;
  const notes = right.filter(n => n.t < first + beats).slice(0, 12);
  const items = withRests(notes, first);
  const width = 80 + Math.max(items.length, slots) * 46;
  const ys = items.map(n => n.rest ? BOTTOM - 2 * GAP : BOTTOM - (step(n.p) - 2) * GAP / 2);
  const top = Math.min(14, ...ys.map(y => y - 54)), letterY = Math.max(146, ...ys.map(y => y + 46));
  const height = letterY + (counts ? 34 : 8);
  const svg = shape('svg', { viewBox: `0 ${top} ${width} ${height - top}`, role: 'img', preserveAspectRatio: `${align} meet`,
    'aria-label': `First notes: ${notes.map(n => LETTERS[n.p % 12] + (SIGNS[n.p % 12] ?? '')).join(', ')}` });
  for (let i = 0; i < 5; i++) svg.append(line(0, BOTTOM - i * GAP, width, BOTTOM - i * GAP, 1.5));
  // Treble clef: its spiral circles the G line.
  svg.append(shape('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 3.5, 'stroke-linecap': 'round',
    d: 'M33 92C28 82 41 77 45 86C49 97 39 106 28 102C16 98 14 82 23 72C32 62 45 52 45 36C45 26 42 19 38 20C33 21 30 31 31 42L40 113C42 125 35 132 28 129C22 126 23 118 30 118' }));
  // Two half-beat notes in the same beat share a beam instead of having flags.
  const beams = new Map();
  items.forEach((n, i) => {
    const m = items[i + 1];
    if (n.rest || m?.rest || n.d !== 0.5 || m?.d !== 0.5 || (n.t - first) % 1 !== 0 || m.t !== n.t + 0.5) return;
    const up = ys[i] + ys[i + 1] > 2 * (BOTTOM - 2 * GAP);
    const end = up ? Math.min(ys[i], ys[i + 1]) - 48 : Math.max(ys[i], ys[i + 1]) + 48;
    beams.set(i, { up, end }).set(i + 1, { up, end });
    const side = up ? 9 : -9, y = up ? end + 3 : end - 3;
    svg.append(line(84 + i * 46 + side - 1, y, 84 + (i + 1) * 46 + side + 1, y, 6));
  });
  items.forEach((n, i) => {
    const x = 84 + i * 46, y = ys[i], beam = beams.get(i), up = beam ? beam.up : y > BOTTOM - 2 * GAP, open = n.d >= 2;
    // Bar lines assume four beats in a bar.
    if (bars && i > 0 && (n.t - first) % 4 === 0) svg.append(line(x - 23, BOTTOM - 4 * GAP, x - 23, BOTTOM, 1.5));
    const now = !n.rest && n.i === current;
    const g = shape('g', now ? { class: 'now' } : {});
    if (now) g.append(shape('rect', { x: x - 21, y: top + 2, width: 42, height: height - 4 - top, rx: 10, class: 'glow' }));
    svg.append(g);
    // The count: beat numbers in the bar, with & on the half beat.
    const beat = (n.t - first) % 4;
    if (counts) g.append(shape('text', { x, y: letterY + 25, fill: 'currentColor', 'font-size': 15, 'text-anchor': 'middle' },
      beat % 1 ? '&' : beat + 1));
    if (n.rest) { g.append(rest(x, n.d)); return; }
    for (let l = BOTTOM + GAP; l <= y; l += GAP) g.append(line(x - 15, l, x + 15, l, 1.5));
    for (let l = BOTTOM - 5 * GAP; l >= y; l -= GAP) g.append(line(x - 15, l, x + 15, l, 1.5));
    g.append(shape('ellipse', { cx: x, cy: y, rx: 10, ry: 7, transform: `rotate(-20 ${x} ${y})`,
      fill: open ? 'none' : 'currentColor', stroke: 'currentColor', 'stroke-width': 2.5 }));
    if (n.d < 4) {
      const sx = up ? x + 9 : x - 9, end = beam ? beam.end : up ? y - 48 : y + 48;
      g.append(line(sx, y, sx, end, 2.5));
      if (n.d < 1 && !beam) g.append(shape('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 2.5,
        d: up ? `M${sx} ${end}q12 10 8 26` : `M${sx} ${end}q12 -10 8 -26` }));
    }
    if ([0.75, 1.5, 3].includes(n.d)) g.append(shape('circle', { cx: x + 17, cy: y - 4, r: 3, fill: 'currentColor' }));
    if (SIGNS[n.p % 12]) g.append(shape('text', { x: x - 20, y: y + 6, fill: 'currentColor', 'font-size': 20, 'text-anchor': 'middle' }, SIGNS[n.p % 12]));
    if (letters) g.append(shape('text', { x, y: letterY, fill: 'currentColor', 'font-size': 18, 'font-weight': 600, 'text-anchor': 'middle' },
      LETTERS[n.p % 12] + (SIGNS[n.p % 12] ?? '')));
  });
  if (bars && notes.length && (notes.at(-1).t + notes.at(-1).d - first) % 4 === 0)
    svg.append(line(width - 2, BOTTOM - 4 * GAP, width - 2, BOTTOM, 1.5));
  return svg;
}
