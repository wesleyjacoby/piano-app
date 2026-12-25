// Single-note pitch detection (YIN-style), ported from the prototype. Returns a stop function.
import { audio } from '../audio.js';

export async function startMic(onNote) {
  const a = audio();
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  const an = a.createAnalyser(); an.fftSize = 4096;
  a.createMediaStreamSource(stream).connect(an);
  const buf = new Float32Array(4096);
  let low = 1, armed = true, last = 0, count = 0;
  const timer = setInterval(() => {
    an.getFloatTimeDomainData(buf);
    let e = 0; for (let i = 2048; i < 4096; i++) e += buf[i] * buf[i];
    const rms = Math.sqrt(e / 2048);
    if (rms < 0.008) { armed = true; low = rms; count = 0; return; }
    if (rms > low * 1.5) { armed = true; low = rms; count = 0; } else low = Math.min(low * 1.02, rms);
    if (!armed) return;
    const f = pitch(buf.subarray(2048), a.sampleRate);
    if (!f) { count = 0; return; }
    const m = Math.round(69 + 12 * Math.log2(f / 440));
    count = m === last ? count + 1 : 1; last = m;
    if (count >= 2) { armed = false; count = 0; if (m >= 48 && m <= 84) onNote(m); }
  }, 30);
  return () => { clearInterval(timer); stream.getTracks().forEach(t => t.stop()); };
}

export function pitch(b, sr) {
  const min = Math.floor(sr / 1150), max = Math.ceil(sr / 120), n = b.length - max, d = new Float32Array(max + 1);
  let sum = 0;
  for (let t = 1; t <= max; t++) { let s = 0; for (let i = 0; i < n; i++) { const v = b[i] - b[i + t]; s += v * v; } sum += s; d[t] = s * t / (sum || 1); }
  for (let t = min; t < max; t++) if (d[t] < 0.15) {
    while (t + 1 < max && d[t + 1] < d[t]) t++;
    const p = d[t - 1], q = d[t], r = d[t + 1], k = p - 2 * q + r;
    return sr / (t + (k ? (p - r) / (2 * k) : 0));
  }
  return 0;
}
