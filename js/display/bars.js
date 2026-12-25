// Falling bars and keyboard. Range fits the song, so keys stay as large as possible.
const WHITE = [0, 2, 4, 5, 7, 9, 11], NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const isWhite = m => WHITE.includes(m % 12);

export function createBars(canvas, song, player, onKey) {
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
    W = canvas.clientWidth; H = canvas.clientHeight; KH = Math.min(160, H * 0.3);
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    shown += (player.beat - shown) * 0.15;
    const hit = H - KH, ppb = 70, css = getComputedStyle(document.documentElement);
    const colour = name => css.getPropertyValue(name), serif = colour('--serif');
    g.textAlign = 'center';
    // A thin line at each C, so octaves are easy to find.
    g.fillStyle = colour('--line');
    for (const k of whites) if (k % 12 === 0 && k !== lo) g.fillRect(rect(k).x, 0, 1, hit);
    g.font = `600 20px ${serif}`;
    for (const n of song.notes) {
      const bottom = hit - (n.t - shown) * ppb, h = n.d * ppb - 6, r = rect(n.p);
      if (bottom <= 0 || bottom - h >= hit) continue;
      g.fillStyle = colour(n.h === 'L' ? '--left' : '--right');
      g.beginPath(); g.roundRect(r.x + 4, bottom - h, r.w - 8, Math.min(h, hit - (bottom - h)), 3); g.fill();
      g.fillStyle = '#fff';
      g.fillText(NAMES[n.p % 12] + (n.f ? ` ${n.f}` : ''), r.x + r.w / 2, Math.min(bottom, hit) - 8);
    }
    for (const m of [...keys.filter(isWhite), ...keys.filter(k => !isWhite(k))]) {
      const r = rect(m);
      g.fillStyle = colour(isWhite(m) ? '--paper' : '--ink');
      g.strokeStyle = colour('--edge');
      g.beginPath(); g.roundRect(r.x, hit, r.w, r.h, [0, 0, 4, 4]); g.fill(); g.stroke();
      if (m % 12 === 0) { g.fillStyle = colour('--muted'); g.font = `16px ${serif}`; g.fillText(`C${m / 12 - 1}`, r.x + r.w / 2, H - 10); }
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
