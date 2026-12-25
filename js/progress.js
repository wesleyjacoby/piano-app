// Stored per device. Swap this module for Supabase later if syncing is wanted.
const KEY = 'piano-v1';
function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d?.players) return d; } catch {}
  return { players: { 'Player 1': {} } };
}
const data = load();
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {} };
export const players = () => Object.keys(data.players);
export function addPlayer(name) { if (!Object.hasOwn(data.players, name)) { data.players[name] = {}; store(); } }
export function removePlayer(name) {
  delete data.players[name];
  if (data.recent) delete data.recent[name];
  if (data.lessons) delete data.lessons[name];
  store();
}
export const best = (who, song) => data.players[who]?.[song] ?? null;
export const finished = who => Object.keys(data.players[who] ?? {}).length;
// Songs this player has opened, latest first.
export const recent = who => data.recent?.[who] ?? [];
export function opened(who, song) {
  data.recent = { ...data.recent, [who]: [song, ...recent(who).filter(s => s !== song)].slice(0, 5) };
  store();
}
export const lessonsDone = who => data.lessons?.[who] ?? [];
export function lessonDone(who, id) {
  data.lessons = { ...data.lessons, [who]: [...new Set([...lessonsDone(who), id])] };
  store();
}
export function save(who, song, wrong) { const b = best(who, song); data.players[who][song] = b === null ? wrong : Math.min(b, wrong); store(); }
