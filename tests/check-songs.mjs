import { readFileSync } from 'node:fs';
import { validate } from '../js/songs.js';
const read = f => JSON.parse(readFileSync(new URL(`../songs/${f}.json`, import.meta.url)));
let failed = false;
for (const id of read('index')) { const bad = validate(read(id)); console.log(id, bad.length ? bad.join(', ') : 'ok'); failed ||= bad.length > 0; }
const lesson = id => JSON.parse(readFileSync(new URL(`../lessons/${id}.json`, import.meta.url)));
for (const id of lesson('index')) {
  const l = lesson(id);
  // The lesson keyboard is one octave from middle C.
  const bad = l.steps.filter(s => !['see', 'hear', 'try', 'play'].includes(s.kind) || !s.title || !s.text || !s.another
    || !s.notes?.length || s.notes.some(n => !(n.rest > 0) && !(n.p >= 60 && n.p <= 71 && n.d > 0 && n.f >= 1 && n.f <= 5)));
  if (l.id !== id || !l.title || !l.summary || (l.song && !read('index').includes(l.song))) bad.push('header');
  console.log(id, bad.length ? `${bad.length} problems` : 'ok'); failed ||= bad.length > 0;
}
process.exit(failed ? 1 : 0);
