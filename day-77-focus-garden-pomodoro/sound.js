/* Tiny Web Audio chimes, no audio files needed. */
(function (root) {
  let ctx;
  function audio() {
    if (!ctx) ctx = new (root.AudioContext || root.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, start, dur, gain = 0.18, type = 'sine') {
    const a = audio();
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, a.currentTime + start);
    g.gain.exponentialRampToValueAtTime(gain, a.currentTime + start + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + start + dur);
    o.connect(g).connect(a.destination);
    o.start(a.currentTime + start);
    o.stop(a.currentTime + start + dur + 0.05);
  }
  root.FGSound = {
    // Rising arpeggio after focus, gentle two-note bell after a break.
    chime(kind) {
      const notes = kind === 'focus' ? [523.25, 659.25, 783.99, 1046.5] : [783.99, 523.25];
      notes.forEach((f, i) => tone(f, i * 0.14, 0.9, 0.16));
    },
    click() {
      tone(880, 0, 0.08, 0.06, 'triangle');
    }
  };
})(typeof self !== 'undefined' ? self : window);
