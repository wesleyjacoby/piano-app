// Song position and scoring. Knows nothing about the screen or where notes come from.
export function createPlayer(song, on) {
  const steps = [...new Set(song.notes.map(n => n.t))].sort((a, b) => a - b)
    .map(t => ({ t, notes: song.notes.filter(n => n.t === t) }));
  let i = 0, wrong = 0, held = new Set();
  return {
    get beat() { return i < steps.length ? steps[i].t : Math.max(...song.notes.map(n => n.t + n.d)); },
    // The notes to play now. The mic skips steps that are left hand only.
    next(source) {
      const mine = n => source !== 'mic' || n.h === 'R';
      return steps.slice(i).find(s => s.notes.some(mine))?.notes.filter(mine) ?? [];
    },
    reset() { i = 0; wrong = 0; held = new Set(); },
    press(midi, source) {
      // The mic hears one note at a time, so it only checks the right hand.
      while (source === 'mic' && i < steps.length && !steps[i].notes.some(n => n.h === 'R')) { i++; held.clear(); }
      if (i >= steps.length) return;
      const need = steps[i].notes.filter(n => source !== 'mic' || n.h === 'R').map(n => n.p);
      if (!need.includes(midi)) { wrong++; on.wrong(); return; }
      held.add(midi);
      if (!need.every(p => held.has(p))) return;
      held.clear(); i++; on.right();
      if (i === steps.length) on.done(wrong);
    }
  };
}
