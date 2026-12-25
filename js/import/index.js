import { parseMusicXML } from './musicxml.js';
import { parseMidi } from './midi.js';
export async function importFile(file) {
  const name = file.name.toLowerCase();
  if (name.endsWith('.musicxml') || name.endsWith('.xml')) return parseMusicXML(await file.text(), file.name);
  if (name.endsWith('.mid') || name.endsWith('.midi')) return parseMidi(await file.arrayBuffer(), file.name);
  throw new Error('compressed .mxl is not supported yet, export as .musicxml');
}
