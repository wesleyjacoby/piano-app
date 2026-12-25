// Falling bars and keyboard. Range fits the song, so keys stay as large as possible.
const WHITE = [0, 2, 4, 5, 7, 9, 11], NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const isWhite = m => WHITE.includes(m % 12);

export const noteName = m => NAMES[m % 12];

export function createBars(canvas, song, player, source, onKey) {
  let lo = Math.min(...song.notes.map(n => n.p)), hi = Math.max(...song.notes.map(n => n.p));
  lo -= lo % 12; hi += 11 - (hi % 12);
  const keys = []; for (let m = lo; m <= hi; m++) keys.push(m);
  const whites = keys.filter(isWhite), g = canvas.getContext('2d');
  let W = 0, H = 0, KH = 0, shown = player.beat, frame;

  const rect = m => {
    const w = W / whites.length, before = whites.filter(k => k < m).length;
    return isWhite(m) ? { x: before * w, w, h: KH } : { x: before * w - w * 0.3, w: w * 0.6, h: KH * 0.62 };
  };
  function draw() {
    const d = window.devicePixelRatio || 1;
    if (canvas.clientWidth * d !== canvas.width || canvas.clientHeight * d !== canvas.height) {
      canvas.width = canvas.clientWidth * d; canvas.height = canvas.clientHeight * d;
    }
    W = canvas.clientWidth; H = canvas.clientHeight; KH = Math.min(220, H * 0.32);
    // Not laid out yet (or hidden): try again next frame.
    if (!W || !H) { frame = requestAnimationFrame(draw); return; }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    shown += (player.beat - shown) * 0.15;
    const hit = H - KH, ppb = 80, css = getComputedStyle(document.documentElement);
    const colour = name => css.getPropertyValue(name);
    const next = new Map(player.next(source()).map(n => [n.p, n]));
    const text = (t, x, y, size) => { g.font = `700 ${size}px Sora, system-ui, sans-serif`; g.fillText(t, x, y); };
    const box = (x, y, w, h, radius) => { g.beginPath(); g.roundRect(x, y, w, h, radius); g.fill(); };
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    // Faint lanes, one per white key.
    g.fillStyle = colour('--line');
    for (const k of whites.slice(1)) g.fillRect(rect(k).x, 0, 1, hit);
    for (const n of song.notes) {
      const bottom = hit - (n.t - shown) * ppb - 3, h = n.d * ppb - 6, r = rect(n.p);
      if (bottom <= 0 || bottom - h >= hit) continue;
      const visible = Math.min(h, hit - (bottom - h));
      g.fillStyle = colour(n.h === 'L' ? '--left' : '--right');
      box(r.x + 5, bottom - h, r.w - 10, visible, 10);
      const label = NAMES[n.p % 12] + (n.f ? ` ${n.f}` : ''), size = Math.min(24, (r.w - 10) / 2);
      g.fillStyle = '#fff';
      if (visible > size + 6) text(label, r.x + r.w / 2, Math.min(bottom, hit) - 10, size);
    }
    const roomy = W / whites.length >= 44;
    for (const m of [...keys.filter(isWhite), ...keys.filter(k => !isWhite(k))]) {
      const r = rect(m), white = isWhite(m), on = next.get(m), mid = r.x + r.w / 2;
      g.fillStyle = colour(on ? '--key-on' : white ? '--bg' : '--ink');
      g.strokeStyle = colour('--key-edge');
      box(r.x, hit, r.w, r.h, [0, 0, 8, 8]); g.stroke();
      const octave = m % 12 === 0;
      if (white && (roomy || octave)) {
        g.fillStyle = colour('--ink');
        text(roomy ? NAMES[m % 12] : `C${m / 12 - 1}`, mid, H - 14, roomy ? 20 : 14);
      }
      if (on) {
        // A marker with the finger number, as well as the tint.
        const radius = Math.min(24, r.w / 2 - 3), y = hit + r.h - (white ? 62 : 30);
        g.fillStyle = colour(on.h === 'L' ? '--left' : '--right');
        g.beginPath(); g.arc(mid, y, radius, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#fff'; g.textBaseline = 'middle';
        text(on.f ? String(on.f) : '●', mid, y + 1, radius);
        g.textBaseline = 'alphabetic';
      }
    }
    frame = requestAnimationFrame(draw);
  }
  canvas.onpointerdown = e => {
    const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top - (H - KH);
    if (y < 0) return;
    const under = k => { const r = rect(k); return x >= r.x && x < r.x + r.w && y < r.h; };
    const m = keys.filter(k => !isWhite(k)).find(under) ?? whites.find(under);
    if (m !== undefined) onKey(m);
  };
  draw();
  return { stop: () => cancelAnimationFrame(frame) };
}
