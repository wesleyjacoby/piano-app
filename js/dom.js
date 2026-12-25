// Small DOM helpers. Text is always set as text, never as HTML.
export function el(tag, props = {}, ...kids) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids.filter(k => k !== null && k !== false));
  return n;
}
const PATHS = { play: 'M6 4l14 8-14 8z', next: 'M4 11h12.2l-5-5L13 4l8 8-8 8-1.8-2 5-5H4z' };
export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: '26', height: '26', 'aria-hidden': 'true' })) svg.setAttribute(k, v);
  path.setAttribute('d', PATHS[name]); path.setAttribute('fill', 'currentColor');
  svg.append(path);
  return svg;
}
