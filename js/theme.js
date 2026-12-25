// Colour scheme, stored per device. The colours themselves are in css/style.css.
const KEY = 'piano-theme';
export const THEMES = [
  { id: 'sage', name: 'Sage', swatch: '#E6ECE3' },
  { id: 'warm', name: 'Warm paper', swatch: '#F6F1E6' },
  { id: 'grey', name: 'Cool grey', swatch: '#EFF1F4' }
];
let current = 'sage';
try { const saved = localStorage.getItem(KEY); if (THEMES.some(t => t.id === saved)) current = saved; } catch {}

export const theme = () => current;
export function setTheme(id) {
  current = id;
  try { localStorage.setItem(KEY, id); } catch {}
  apply();
}
export function apply() {
  document.documentElement.dataset.theme = current;
  document.querySelector('meta[name="theme-color"]').content = THEMES.find(t => t.id === current).swatch;
}
