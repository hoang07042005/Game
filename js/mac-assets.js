/* js/mac-assets.js — TFT Hextech Theme, Traits Metadata & Rate-Limited Web Audio SFX for Cờ Nhân Phẩm Mini */
(function (global) {
  'use strict';

  const THEME = {
    bg: '#091428',
    bgDeep: '#050b16',
    panel: '#0d1b33',
    panelAlt: '#112240',
    panelBorder: 'rgba(200,170,110,0.42)',
    gold: '#c8aa6e',
    goldBright: '#f0e6d2',
    goldDeep: '#785a28',
    cyan: '#0ac8b9',
    cyanDim: '#0a5e63',
    emerald: '#10b981',
    crimson: '#ef4444',
    amber: '#f59e0b',
    violet: '#a855f7',
    ink: '#090d16',
    text: '#f0e6d2',
    textMuted: '#a09b8c',
    tier: {
      bronze: '#a97142',
      silver: '#b8c4d4',
      gold: '#f2c14e',
      inactive: '#465266'
    },
    cost: {
      1: '#8b9bb4',
      2: '#10b981',
      3: '#3b82f6',
      4: '#c084fc'
    },
    team: {
      player: '#0ac8b9',
      playerGold: '#c8aa6e',
      enemy: '#ef4444',
      enemyGlow: '#f97316'
    }
  };

  const TRAITS = {
    'hoang-gia': {
      id: 'hoang-gia', name: 'Hoàng Gia', color: '#f2c14e', icon: '♛', thresholds: [2, 3],
      desc: '2: +25 Giáp & +180 Khiên | 3: +55 Giáp & +420 Khiên'
    },
    'bong-dem': {
      id: 'bong-dem', name: 'Bóng Đêm', color: '#a855f7', icon: '☾', thresholds: [2, 3],
      desc: '2: +25% Tốc đánh & +20% Chí mạng | 3: +50% Tốc đánh & +40% Chí mạng'
    },
    'rung-xanh': {
      id: 'rung-xanh', name: 'Rừng Xanh', color: '#10b981', icon: '☘', thresholds: [2, 3],
      desc: '2: Hồi 28 HP/s | 3: Hồi 65 HP/s'
    },
    'hoa-nguc': {
      id: 'hoa-nguc', name: 'Hỏa Ngục', color: '#f97316', icon: '🔥', thresholds: [2, 3],
      desc: '2: +22% ATK & đòn đốt | 3: +50% ATK & nổ lửa'
    },
    'ho-ve': {
      id: 'ho-ve', name: 'Hộ Vệ', color: '#60a5fa', icon: '🛡', thresholds: [2, 3],
      desc: '2: +220 HP & giảm 15% sát thương | 3: +520 HP & giảm 30% sát thương'
    },
    'xa-thu': {
      id: 'xa-thu', name: 'Xạ Thủ', color: '#38bdf8', icon: '➶', thresholds: [2, 3],
      desc: '2: +25% Tốc đánh & +15% Chí mạng | 3: +55% Tốc đánh & +30% Chí mạng'
    },
    'phap-su': {
      id: 'phap-su', name: 'Pháp Sư', color: '#c084fc', icon: '✦', thresholds: [2, 3],
      desc: '2: +30% Sát thương kỹ năng & hồi mana nhanh | 3: +70% Sát thương kỹ năng & hồi mana x2'
    }
  };

  // ===== Lightweight Rate-Limited Web Audio Procedural SFX =====
  let audioCtx = null, muted = false;
  const lastSfxAt = Object.create(null);

  function nowMs() {
    return typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  }
  function canPlay(key, minMs) {
    const now = nowMs();
    if (lastSfxAt[key] && now - lastSfxAt[key] < minMs) return false;
    lastSfxAt[key] = now;
    return true;
  }
  function getCtx() {
    if (muted) return null;
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(function () {});
    return audioCtx;
  }
  function tone(freq, endFreq, dur, type, vol, delay) {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(Math.max(30, freq), now);
    if (endFreq && endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol || 0.14, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(now); osc.stop(now + dur + 0.02);
  }
  function noiseBurst(dur, filterFreq, vol, delay) {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.setValueAtTime(filterFreq || 1200, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
    src.start(now); src.stop(now + dur + 0.02);
  }

  const sfx = {
    setMuted: function (flag) { muted = !!flag; },
    isMuted: function () { return muted; },
    unlock: function () { getCtx(); },
    click: function () { if (!canPlay('click', 48)) return; tone(620, 420, 0.05, 'triangle', 0.08); },
    buy: function () { tone(587, 880, 0.09, 'triangle', 0.12); tone(880, 1175, 0.14, 'sine', 0.12, 0.06); },
    sell: function () { tone(740, 520, 0.08, 'triangle', 0.11); tone(988, 784, 0.12, 'sine', 0.09, 0.05); },
    place: function () { if (!canPlay('place', 48)) return; tone(180, 72, 0.1, 'triangle', 0.18); noiseBurst(0.06, 480, 0.09); },
    roll: function () { if (!canPlay('roll', 60)) return; noiseBurst(0.09, 1800, 0.08); tone(320, 480, 0.06, 'sine', 0.07, 0.03); tone(420, 620, 0.08, 'sine', 0.07, 0.08); },
    merge: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, f * 1.01, 0.28, 'triangle', 0.13, i * 0.055); }); noiseBurst(0.24, 3000, 0.05, 0.12); },
    levelUp: function () { [440, 554, 659, 880].forEach(function (f, i) { tone(f, f * 1.02, 0.26, 'sine', 0.14, i * 0.07); }); },
    sword: function () { if (!canPlay('sword', 55)) return; noiseBurst(0.11, 2400, 0.11); tone(420, 140, 0.1, 'sawtooth', 0.07); },
    arrow: function () { if (!canPlay('arrow', 50)) return; noiseBurst(0.08, 3200, 0.07); tone(920, 260, 0.09, 'triangle', 0.06); },
    spell: function () { if (!canPlay('spell', 60)) return; tone(280, 840, 0.22, 'sine', 0.11); tone(560, 1120, 0.2, 'triangle', 0.07, 0.04); noiseBurst(0.16, 1600, 0.06, 0.02); },
    hit: function () { if (!canPlay('hit', 48)) return; noiseBurst(0.07, 700, 0.12); tone(150, 65, 0.08, 'square', 0.08); },
    crit: function () { if (!canPlay('crit', 55)) return; noiseBurst(0.12, 1500, 0.15); tone(260, 85, 0.16, 'sawtooth', 0.12); tone(1047, 523, 0.18, 'triangle', 0.09, 0.02); },
    death: function () { if (!canPlay('death', 65)) return; noiseBurst(0.18, 420, 0.12); tone(210, 58, 0.24, 'sawtooth', 0.09); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, f, 0.34, 'triangle', 0.14, i * 0.1); }); },
    lose: function () { [392, 349, 311, 262].forEach(function (f, i) { tone(f, f * 0.96, 0.3, 'sawtooth', 0.08, i * 0.12); }); }
  };

  // ===== Lightweight Cached Three.js VFX/Decal Textures =====
  const texCache = Object.create(null);
  function hasThree() { return typeof global.THREE === 'object' && global.THREE !== null && !!global.THREE.CanvasTexture; }
  function makeCanvas(size) { const c = document.createElement('canvas'); c.width = size; c.height = size; return c; }
  function makeTex(key, fn) {
    if (texCache[key]) return texCache[key];
    if (!hasThree() || typeof document === 'undefined') return null;
    const THREE = global.THREE, tex = new THREE.CanvasTexture(fn());
    tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    texCache[key] = tex;
    return tex;
  }
  function glowTex() {
    return makeTex('glow', function () {
      const S = 64, c = makeCanvas(S), ctx = c.getContext('2d'), h = S / 2;
      const g = ctx.createRadialGradient(h, h, 0, h, h, h);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.28, 'rgba(255,250,235,0.8)');
      g.addColorStop(0.6, 'rgba(255,235,200,0.22)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
      return c;
    });
  }
  function ringTex() {
    return makeTex('ring', function () {
      const S = 128, c = makeCanvas(S), ctx = c.getContext('2d'), h = S / 2;
      ctx.clearRect(0, 0, S, S);
      const bg = ctx.createRadialGradient(h, h, S * 0.24, h, h, S * 0.49);
      bg.addColorStop(0, 'rgba(255,255,255,0)');
      bg.addColorStop(0.55, 'rgba(255,240,190,0.12)');
      bg.addColorStop(0.78, 'rgba(255,245,210,0.45)');
      bg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, S, S);
      ctx.save(); ctx.translate(h, h);
      ctx.strokeStyle = 'rgba(255,248,225,0.95)';
      ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(0, 0, S * 0.42, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 0, S * 0.34, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * S * 0.34, Math.sin(a) * S * 0.34);
        ctx.lineTo(Math.cos(a) * S * 0.42, Math.sin(a) * S * 0.42);
        ctx.stroke();
      }
      ctx.restore();
      return c;
    });
  }
  function shadowTex() {
    return makeTex('shadow', function () {
      const S = 64, c = makeCanvas(S), ctx = c.getContext('2d'), h = S / 2;
      const g = ctx.createRadialGradient(h, h, S * 0.08, h, h, h);
      g.addColorStop(0, 'rgba(4,6,14,0.68)');
      g.addColorStop(0.55, 'rgba(4,6,14,0.34)');
      g.addColorStop(0.85, 'rgba(4,6,14,0.08)');
      g.addColorStop(1, 'rgba(4,6,14,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
      return c;
    });
  }

  function hexTileTex(kind) {
    const k = kind === 'enemy' ? 'enemy' : kind === 'bench' ? 'bench' : 'player';
    return makeTex('hex_' + k, function () {
      const S = 256, c = makeCanvas(S), ctx = c.getContext('2d'), h = S / 2;
      const base = k === 'enemy' ? ['#2a1b38', '#1b1126', '#120a1b']
        : k === 'bench' ? ['#1f2d44', '#131d2d', '#0c1320']
        : ['#1a3152', '#102138', '#0a1526'];
      const rim = k === 'enemy' ? 'rgba(239,98,98,0.72)' : k === 'bench' ? 'rgba(200,170,110,0.72)' : 'rgba(10,200,185,0.72)';
      const rim2 = k === 'enemy' ? 'rgba(242,193,78,0.38)' : 'rgba(200,170,110,0.48)';
      const g = ctx.createRadialGradient(h, h * 0.92, S * 0.06, h, h, S * 0.52);
      g.addColorStop(0, base[0]); g.addColorStop(0.68, base[1]); g.addColorStop(1, base[2]);
      ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
      // Subtle carved stone veins & speckles (deterministic)
      let seed = k === 'enemy' ? 91 : k === 'bench' ? 53 : 17;
      function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
      ctx.strokeStyle = k === 'enemy' ? 'rgba(190,130,220,0.11)' : 'rgba(170,215,245,0.11)';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        let px = rnd() * S, py = rnd() * S;
        ctx.moveTo(px, py);
        for (let s = 0; s < 4; s++) { px += (rnd() - 0.5) * 70; py += (rnd() - 0.5) * 70; ctx.lineTo(px, py); }
        ctx.stroke();
      }
      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)';
        const sz = 2 + rnd() * 5; ctx.fillRect(rnd() * S, rnd() * S, sz, sz);
      }
      // Crisp beveled inner ring / hex filigree matching CylinderGeometry cap UVs
      ctx.save(); ctx.translate(h, h);
      ctx.strokeStyle = rim; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, S * 0.435, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = rim2; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        const px = Math.cos(a) * S * 0.37, py = Math.sin(a) * S * 0.37;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.stroke();
      ctx.restore();
      return c;
    });
  }
  function arenaDeckTex() {
    if (texCache.deck) return texCache.deck;
    if (!hasThree() || typeof document === 'undefined') return null;
    const S = 256, c = makeCanvas(S), ctx = c.getContext('2d');
    ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, S, S);
    let seed = 409;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    // Carved dark obsidian flagstones with faint gold filigree seams
    const rows = 4, cols = 4, ch = S / rows, cw = S / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * cw + off, y = r * ch;
        const v = Math.floor((rnd() - 0.5) * 14);
        ctx.fillStyle = 'rgb(' + (13 + v) + ',' + (20 + v) + ',' + (35 + v) + ')';
        ctx.fillRect(x + 2, y + 2, cw - 4, ch - 4);
        ctx.strokeStyle = 'rgba(200,170,110,0.08)'; ctx.lineWidth = 1;
        ctx.strokeRect(x + 4, y + 4, cw - 8, ch - 8);
      }
    }
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(180,200,240,0.025)' : 'rgba(0,0,0,0.09)';
      const sz = 2 + rnd() * 5; ctx.fillRect(rnd() * S, rnd() * S, sz, sz);
    }
    const THREE = global.THREE, tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    texCache.deck = tex;
    return tex;
  }

  const STAGE_THEMES = [
    { tier: 1, name: 'Cấp 1 — Đêm Sao', dustColor: 0x7be8ff, beaconColor: 0x0ac8b9, rimColor: 0x56c8f5, keyColor: 0xfff5e4, bgFallback: '#081224' },
    { tier: 2, name: 'Cấp 2 — Rừng Ngọc', dustColor: 0xf7e38d, beaconColor: 0x10b981, rimColor: 0x34d399, keyColor: 0xfff6e0, bgFallback: '#082018' },
    { tier: 3, name: 'Cấp 3 — Dung Nham', dustColor: 0xffa64d, beaconColor: 0xf97316, rimColor: 0xff6b3d, keyColor: 0xffeedb, bgFallback: '#240b09' },
    { tier: 4, name: 'Cấp 4 — Hư Không', dustColor: 0xd8b4fe, beaconColor: 0xa855f7, rimColor: 0xc084fc, keyColor: 0xfef3dc, bgFallback: '#18082b' }
  ];

  function stageBgTex(tierIndex) {
    const idx = Math.max(0, Math.min(STAGE_THEMES.length - 1, tierIndex | 0));
    const key = 'stageBg_' + idx;
    if (texCache[key]) return texCache[key];
    if (!hasThree() || typeof document === 'undefined') return null;
    const S = 256, c = makeCanvas(S), ctx = c.getContext('2d');
    let seed = 701 + idx * 131;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    const g = ctx.createLinearGradient(0, 0, 0, S);
    if (idx === 0) {
      g.addColorStop(0, '#050a16'); g.addColorStop(0.58, '#081428'); g.addColorStop(1, '#0d1e38');
      ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
      const neb = ctx.createRadialGradient(S * 0.68, S * 0.34, 8, S * 0.68, S * 0.34, S * 0.56);
      neb.addColorStop(0, 'rgba(10,200,185,0.22)'); neb.addColorStop(0.5, 'rgba(56,140,220,0.1)'); neb.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = neb; ctx.fillRect(0, 0, S, S);
      for (let i = 0; i < 68; i++) {
        const x = rnd() * S, y = rnd() * S * 0.85, r = 0.6 + rnd() * 1.4;
        ctx.fillStyle = rnd() > 0.25 ? 'rgba(225,244,255,' + (0.35 + rnd() * 0.6) + ')' : 'rgba(120,235,255,0.85)';
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
    } else if (idx === 1) {
      g.addColorStop(0, '#041510'); g.addColorStop(0.55, '#07241a'); g.addColorStop(1, '#0d3326');
      ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
      for (let i = 0; i < 3; i++) {
        const ag = ctx.createLinearGradient(0, S * (0.1 + i * 0.14), S, S * (0.45 + i * 0.1));
        ag.addColorStop(0, 'rgba(16,185,129,0)'); ag.addColorStop(0.45, 'rgba(52,211,153,0.16)');
        ag.addColorStop(0.65, 'rgba(20,184,166,0.14)'); ag.addColorStop(1, 'rgba(16,185,129,0)');
        ctx.fillStyle = ag; ctx.fillRect(0, 0, S, S);
      }
      for (let i = 0; i < 42; i++) {
        const x = rnd() * S, y = S * 0.18 + rnd() * S * 0.78, r = 0.8 + rnd() * 1.8;
        ctx.fillStyle = 'rgba(248,224,132,' + (0.35 + rnd() * 0.6) + ')';
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
    } else if (idx === 2) {
      g.addColorStop(0, '#160706'); g.addColorStop(0.58, '#280b08'); g.addColorStop(1, '#3b120c');
      ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
      const hz = ctx.createRadialGradient(S * 0.5, S * 1.02, 12, S * 0.5, S * 0.96, S * 0.78);
      hz.addColorStop(0, 'rgba(255,140,42,0.44)'); hz.addColorStop(0.45, 'rgba(220,68,26,0.2)'); hz.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hz; ctx.fillRect(0, 0, S, S);
      for (let i = 0; i < 52; i++) {
        const x = rnd() * S, y = S * 0.15 + rnd() * S * 0.85, r = 0.7 + rnd() * 1.6;
        ctx.fillStyle = rnd() > 0.35 ? 'rgba(255,168,68,' + (0.4 + rnd() * 0.55) + ')' : 'rgba(255,232,165,0.85)';
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      g.addColorStop(0, '#0d051a'); g.addColorStop(0.55, '#1b092d'); g.addColorStop(1, '#2b0e44');
      ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
      const vn = ctx.createRadialGradient(S * 0.5, S * 0.36, 10, S * 0.5, S * 0.42, S * 0.65);
      vn.addColorStop(0, 'rgba(168,85,247,0.34)'); vn.addColorStop(0.5, 'rgba(242,193,78,0.1)'); vn.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = vn; ctx.fillRect(0, 0, S, S);
      for (let i = 0; i < 64; i++) {
        const x = rnd() * S, y = rnd() * S * 0.9, r = 0.6 + rnd() * 1.5;
        ctx.fillStyle = rnd() > 0.3 ? 'rgba(232,205,255,' + (0.35 + rnd() * 0.6) + ')' : 'rgba(242,205,112,0.85)';
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
    }
    const THREE = global.THREE, tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
    if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    texCache[key] = tex;
    return tex;
  }

  global.MacAssets = {
    THEME: THEME,
    TRAITS: TRAITS,
    STAGE_THEMES: STAGE_THEMES,
    sfx: sfx,
    glowTex: glowTex,
    ringTex: ringTex,
    shadowTex: shadowTex,
    hexTileTex: hexTileTex,
    arenaDeckTex: arenaDeckTex,
    stageBgTex: stageBgTex
  };
})(window);
