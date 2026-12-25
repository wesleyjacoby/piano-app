// Web MIDI (Chrome, Firefox, or a MIDI browser on iPad). Returns a stop function.
export function startMidi(onNote, onConnect) {
  let access, stopped = false;
  // Linux lists a "Midi Through" port that is not a real keyboard.
  const bind = () => access.inputs.forEach(i => {
    if (/midi through/i.test(i.name)) return;
    i.onmidimessage = ({ data: [status, note, velocity] }) => { if ((status & 0xf0) === 0x90 && velocity > 0) onNote(note); };
    onConnect(i.name);
  });
  navigator.requestMIDIAccess?.().then(a => { if (stopped) return; access = a; bind(); a.onstatechange = bind; }).catch(() => {});
  return () => { stopped = true; if (access) { access.onstatechange = null; access.inputs.forEach(i => { i.onmidimessage = null; }); } };
}
