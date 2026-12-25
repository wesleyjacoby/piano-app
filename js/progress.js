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
export const best = (who, song) => data.players[who]?.[song] ?? null;
export function save(who, song, wrong) { const b = best(who, song); data.players[who][song] = b === null ? wrong : Math.min(b, wrong); store(); }
