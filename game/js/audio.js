// Tiny WebAudio synth: engine hum, countdown beeps, item chimes and a
// finish fanfare. No audio files, everything is oscillators.
(function () {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  }

  function tone(freq, dur, type, vol, when, slideTo) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + (when || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function startEngine() {
    if (!ensure() || engineOsc) return;
    engineOsc = ctx.createOscillator();
    engineGain = ctx.createGain();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 62;
    engineGain.gain.value = 0.0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
  }

  HL.audio = {
    unlock() { ensure(); startEngine(); },
    engine(speedRatio, boosting) {
      if (!engineOsc) return;
      const target = 58 + Math.abs(speedRatio) * (boosting ? 210 : 165);
      engineOsc.frequency.setTargetAtTime(target, ctx.currentTime, 0.08);
      engineGain.gain.setTargetAtTime(0.016 + Math.abs(speedRatio) * 0.03, ctx.currentTime, 0.1);
    },
    count(n) {
      if (n > 0) tone(440, 0.16, 'square', 0.09);
      else { tone(880, 0.42, 'square', 0.11); tone(1320, 0.42, 'sine', 0.07, 0.02); }
    },
    item() {
      tone(784, 0.12, 'triangle', 0.13);
      tone(1047, 0.14, 'triangle', 0.13, 0.09);
      tone(1568, 0.2, 'triangle', 0.11, 0.18);
    },
    lap() {
      tone(659, 0.14, 'triangle', 0.12);
      tone(988, 0.22, 'triangle', 0.12, 0.12);
    },
    fanfare(won) {
      const notes = won ? [523, 659, 784, 1047, 784, 1047] : [523, 587, 659, 784];
      notes.forEach((freq, i) => tone(freq, 0.34, 'triangle', 0.14, i * 0.16));
      if (won) tone(1319, 0.7, 'triangle', 0.13, notes.length * 0.16);
    },
    click() { tone(660, 0.07, 'triangle', 0.08); },
  };
})();
