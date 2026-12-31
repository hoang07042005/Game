(function () {
  const VC = (window.VortexCity = window.VortexCity || {});
  let ctx = null, enabled = true, vibrateOn = true, lastEatTime = 0;

  function ensureCtx() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (_) { return null; }
    }
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (_) {} }
    return ctx;
  }

  function tone(freq, endFreq, dur, type, vol, delay) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(Math.max(30, freq), t0);
    if (endFreq && endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol || 0.14, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, vol, filterFreq, delay) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const flt = c.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(filterFreq || 900, t0);
    const g = c.createGain();
    g.gain.setValueAtTime(vol || 0.08, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(c.destination);
    src.start(t0);
  }

  VC.Audio = {
    init() { ensureCtx(); },
    setEnabled(on) { enabled = !!on; },
    setVibrate(on) { vibrateOn = !!on; },
    isEnabled() { return enabled; },
    isVibrate() { return vibrateOn; },
    vibrate(ms) {
      if (!vibrateOn || !navigator || typeof navigator.vibrate !== 'function') return;
      try { navigator.vibrate(ms); } catch (_) {}
    },
    playEat(tier) {
      if (!enabled) return;
      const now = performance.now();
      if (now - lastEatTime < 38) return;
      lastEatTime = now;
      const t = Math.max(1, Math.min(5, tier || 1));
      const base = [520, 410, 300, 210, 145][t - 1];
      const end = [760, 580, 420, 120, 72][t - 1];
      const dur = 0.075 + t * 0.025;
      tone(base, end, dur, t >= 4 ? 'triangle' : 'sine', 0.11 + t * 0.02, 0);
      if (t >= 3) {
        tone(base * 0.5, end * 0.45, dur + 0.06, 'sawtooth', 0.06, 0.01);
        noiseBurst(0.11, 0.07, 650, 0);
      }
    },
    playSizeUp() {
      if (!enabled) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => tone(n, n * 1.03, 0.16, 'triangle', 0.14, i * 0.065));
      tone(261.63, 523.25, 0.3, 'sine', 0.1, 0);
    },
    playEatHole() {
      if (!enabled) return;
      tone(140, 48, 0.34, 'sawtooth', 0.18, 0);
      tone(320, 880, 0.28, 'triangle', 0.15, 0.05);
      tone(660, 1320, 0.22, 'sine', 0.12, 0.14);
      noiseBurst(0.24, 0.12, 1200, 0);
    },
    playTick(urgent) {
      if (!enabled) return;
      if (urgent) {
        tone(920, 1080, 0.08, 'square', 0.11, 0);
        tone(1180, 1320, 0.07, 'sine', 0.08, 0.06);
      } else {
        tone(660, 720, 0.07, 'triangle', 0.1, 0);
      }
    },
    playGo() {
      if (!enabled) return;
      tone(523.25, 523.25, 0.24, 'triangle', 0.15, 0);
      tone(659.25, 659.25, 0.26, 'triangle', 0.13, 0.03);
      tone(1046.5, 1174.66, 0.34, 'sine', 0.16, 0.05);
    },
    playGameOver(isWin) {
      if (!enabled) return;
      if (isWin) {
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) =>
          tone(n, n * 1.01, 0.22, 'triangle', 0.14, i * 0.08)
        );
      } else {
        [392, 349.23, 311.13, 261.63].forEach((n, i) =>
          tone(n, n * 0.96, 0.24, 'sawtooth', 0.09, i * 0.11)
        );
      }
    }
  };
})();
