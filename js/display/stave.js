// A short treble stave showing how a song begins. The full "music only" view is still to come.
const LETTERS = ['C', 'C', 'D', 'E', 'E', 'F', 'F', 'G', 'A', 'A', 'B', 'B'];
const SIGNS = { 1: '♯', 3: '♭', 6: '♯', 8: '♭', 10: '♭' };
const GAP = 16, BOTTOM = 104; // line spacing, and the y of the bottom line (E above middle C)

function shape(tag, attrs, text) {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text) n.textContent = text;
  return n;
}
const line = (x1, y1, x2, y2, width = 2) => shape('line', { x1, y1, x2, y2, stroke: 'currentColor', 'stroke-width': width });
// Steps up the stave from middle C: one per letter name.
const step = p => (Math.floor(p / 12) - 5) * 7 + 'CDEFGAB'.indexOf(LETTERS[p % 12]);

export function stavePreview(song, beats = 8) {
  const right = song.notes.filter(n => n.h === 'R').sort((a, b) => a.t - b.t);
  const notes = right.filter(n => n.t < (right[0]?.t ?? 0) + beats).slice(0, 12);
  const width = 80 + notes.length * 46;
  const ys = notes.map(n => BOTTOM - (step(n.p) - 2) * GAP / 2);
  const top = Math.min(0, ...ys.map(y => y - 60)), letterY = Math.max(150, ...ys.map(y => y + 56));
  const svg = shape('svg', { viewBox: `0 ${top} ${width} ${letterY + 8 - top}`, role: 'img', preserveAspectRatio: 'xMinYMid meet',
    'aria-label': `First notes: ${notes.map(n => LETTERS[n.p % 12] + (SIGNS[n.p % 12] ?? '')).join(', ')}` });
  for (let i = 0; i < 5; i++) svg.append(line(0, BOTTOM - i * GAP, width, BOTTOM - i * GAP, 1.5));
  // Treble clef: its spiral circles the G line.
  svg.append(shape('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 3.5, 'stroke-linecap': 'round',
    d: 'M33 92C28 82 41 77 45 86C49 97 39 106 28 102C16 98 14 82 23 72C32 62 45 52 45 36C45 26 42 19 38 20C33 21 30 31 31 42L40 113C42 125 35 132 28 129C22 126 23 118 30 118' }));
  notes.forEach((n, i) => {
    const x = 84 + i * 46, y = ys[i], up = y > BOTTOM - 2 * GAP, open = n.d >= 2;
    for (let l = BOTTOM + GAP; l <= y; l += GAP) svg.append(line(x - 15, l, x + 15, l, 1.5));
    for (let l = BOTTOM - 5 * GAP; l >= y; l -= GAP) svg.append(line(x - 15, l, x + 15, l, 1.5));
    svg.append(shape('ellipse', { cx: x, cy: y, rx: 10, ry: 7, transform: `rotate(-20 ${x} ${y})`,
      fill: open ? 'none' : 'currentColor', stroke: 'currentColor', 'stroke-width': 2.5 }));
    if (n.d < 4) {
      const sx = up ? x + 9 : x - 9, end = up ? y - 48 : y + 48;
      svg.append(line(sx, y, sx, end, 2.5));
      if (n.d < 1) svg.append(shape('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 2.5,
        d: up ? `M${sx} ${end}q12 10 8 26` : `M${sx} ${end}q12 -10 8 -26` }));
    }
    if ([0.75, 1.5, 3].includes(n.d)) svg.append(shape('circle', { cx: x + 17, cy: y - 4, r: 3, fill: 'currentColor' }));
    if (SIGNS[n.p % 12]) svg.append(shape('text', { x: x - 20, y: y + 6, fill: 'currentColor', 'font-size': 20, 'text-anchor': 'middle' }, SIGNS[n.p % 12]));
    svg.append(shape('text', { x, y: letterY, fill: 'currentColor', 'font-size': 18, 'font-weight': 600, 'text-anchor': 'middle' },
      LETTERS[n.p % 12] + (SIGNS[n.p % 12] ?? '')));
  });
  return svg;
}
