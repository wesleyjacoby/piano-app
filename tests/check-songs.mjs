import { readFileSync } from 'node:fs';
import { validate } from '../js/songs.js';
const read = f => JSON.parse(readFileSync(new URL(`../songs/${f}.json`, import.meta.url)));
let failed = false;
for (const id of read('index')) { const bad = validate(read(id)); console.log(id, bad.length ? bad.join(', ') : 'ok'); failed ||= bad.length > 0; }
process.exit(failed ? 1 : 0);
