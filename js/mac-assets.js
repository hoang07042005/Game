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
    { tier: 1, name: 'Cấp 1 — Đêm Sao Hextech', bgTop: '#050a16', bgBot: '#0d1e38', pattern: 'stars', dustColor: 0x7be8ff, beaconColor: 0x0ac8b9, rimColor: 0x56c8f5, keyColor: 0xfff5e4, bgFallback: '#081224' },
    { tier: 2, name: 'Cấp 2 — Rừng Ngọc Cổ Đại', bgTop: '#041510', bgBot: '#0d3326', pattern: 'aurora', dustColor: 0xf7e38d, beaconColor: 0x10b981, rimColor: 0x34d399, keyColor: 0xfff6e0, bgFallback: '#082018' },
    { tier: 3, name: 'Cấp 3 — Thung Lũng Sương Bạc', bgTop: '#101926', bgBot: '#293b52', pattern: 'frost', dustColor: 0xdbeafe, beaconColor: 0x93c5fd, rimColor: 0xbae6fd, keyColor: 0xf8fbff, bgFallback: '#1a2738' },
    { tier: 4, name: 'Cấp 4 — Hẻm Núi Dung Nham', bgTop: '#160706', bgBot: '#3b120c', pattern: 'embers', dustColor: 0xffa64d, beaconColor: 0xf97316, rimColor: 0xff6b3d, keyColor: 0xffeedb, bgFallback: '#240b09' },
    { tier: 5, name: 'Cấp 5 — Đỉnh Băng Tuyết', bgTop: '#071829', bgBot: '#153e5c', pattern: 'frost', dustColor: 0xe0f2fe, beaconColor: 0x38bdf8, rimColor: 0x7dd3fc, keyColor: 0xf0f9ff, bgFallback: '#0d2940' },
    { tier: 6, name: 'Cấp 6 — Sa Mạc Hoàng Kim', bgTop: '#241406', bgBot: '#593310', pattern: 'desert', dustColor: 0xfde68a, beaconColor: 0xf59e0b, rimColor: 0xfbbf24, keyColor: 0xfff3d4, bgFallback: '#3d220b' },
    { tier: 7, name: 'Cấp 7 — Đầm Lầy Độc Ảnh', bgTop: '#08170b', bgBot: '#1c3b16', pattern: 'abyss', dustColor: 0xa3e635, beaconColor: 0x84cc16, rimColor: 0x65a30d, keyColor: 0xf4fce3, bgFallback: '#112610' },
    { tier: 8, name: 'Cấp 8 — Đảo Sấm Sét', bgTop: '#0a0f24', bgBot: '#1e2c59', pattern: 'storm', dustColor: 0x93c5fd, beaconColor: 0x60a5fa, rimColor: 0x38bdf8, keyColor: 0xeff6ff, bgFallback: '#121b3b' },
    { tier: 9, name: 'Cấp 9 — Vườn Anh Đào Huyền', bgTop: '#210c19', bgBot: '#4d1f3a', pattern: 'sakura', dustColor: 0xfbcfe8, beaconColor: 0xf472b6, rimColor: 0xf9a8d4, keyColor: 0xfff1f7, bgFallback: '#361529' },
    { tier: 10, name: 'Cấp 10 — Hầm Ngục Hắc Ám', bgTop: '#0b0a12', bgBot: '#211c33', pattern: 'abyss', dustColor: 0xc4b5fd, beaconColor: 0x8b5cf6, rimColor: 0x7c3aed, keyColor: 0xf3f0ff, bgFallback: '#151221' },
    { tier: 11, name: 'Cấp 11 — Đại Dương San Hô', bgTop: '#041a26', bgBot: '#0a4154', pattern: 'aurora', dustColor: 0x67e8f9, beaconColor: 0x06b6d4, rimColor: 0x22d3ee, keyColor: 0xecfeff, bgFallback: '#062c3b' },
    { tier: 12, name: 'Cấp 12 — Thành Cổ Huyết Nguyệt', bgTop: '#1c060c', bgBot: '#470f1e', pattern: 'nebula', dustColor: 0xfda4af, beaconColor: 0xe11d48, rimColor: 0xfb7185, keyColor: 0xfff1f2, bgFallback: '#300914' },
    { tier: 13, name: 'Cấp 13 — Hang Pha Lê Tím', bgTop: '#120724', bgBot: '#301457', pattern: 'nebula', dustColor: 0xe879f9, beaconColor: 0xc026d3, rimColor: 0xd946ef, keyColor: 0xfdf4ff, bgFallback: '#200d3d' },
    { tier: 14, name: 'Cấp 14 — Lò Rèn Địa Ngục', bgTop: '#1c0904', bgBot: '#4f1b0a', pattern: 'embers', dustColor: 0xfb923c, beaconColor: 0xea580c, rimColor: 0xf97316, keyColor: 0xffedd5, bgFallback: '#331107' },
    { tier: 15, name: 'Cấp 15 — Bầu Trời Cực Quang', bgTop: '#041221', bgBot: '#0d3647', pattern: 'aurora', dustColor: 0x5eead4, beaconColor: 0x2dd4bf, rimColor: 0x34d399, keyColor: 0xf0fdfa, bgFallback: '#082233' },
    { tier: 16, name: 'Cấp 16 — Phế Tích Cổ Ngữ', bgTop: '#11161f', bgBot: '#29354a', pattern: 'stars', dustColor: 0xf2c14e, beaconColor: 0xc8aa6e, rimColor: 0xe5c168, keyColor: 0xfffbeb, bgFallback: '#1c2433' },
    { tier: 17, name: 'Cấp 17 — Rừng Cháy Tro Tàn', bgTop: '#140b09', bgBot: '#381a12', pattern: 'embers', dustColor: 0xfcd34d, beaconColor: 0xd97706, rimColor: 0xf59e0b, keyColor: 0xfff7ed, bgFallback: '#24120d' },
    { tier: 18, name: 'Cấp 18 — Vực Thẳm Hư Không', bgTop: '#0d051a', bgBot: '#2b0e44', pattern: 'nebula', dustColor: 0xd8b4fe, beaconColor: 0xa855f7, rimColor: 0xc084fc, keyColor: 0xfef3dc, bgFallback: '#18082b' },
    { tier: 19, name: 'Cấp 19 — Thánh Điện Mặt Trời', bgTop: '#261807', bgBot: '#5c3c0e', pattern: 'celestial', dustColor: 0xfef08a, beaconColor: 0xeab308, rimColor: 0xfacc15, keyColor: 0xfffde7, bgFallback: '#3d270a' },
    { tier: 20, name: 'Cấp 20 — Đỉnh Cao Chân Lý', bgTop: '#0b1026', bgBot: '#3b1d5e', pattern: 'celestial', dustColor: 0xfde68a, beaconColor: 0xf2c14e, rimColor: 0x67e8f9, keyColor: 0xffffff, bgFallback: '#1f1540' }
  ];

  const RARITY_META = {
    common: { id: 'common', label: 'Thường', color: '#94a3b8' },
    rare: { id: 'rare', label: 'Hiếm', color: '#38bdf8' },
    epic: { id: 'epic', label: 'Sử Thi', color: '#c084fc' },
    legendary: { id: 'legendary', label: 'Huyền Thoại', color: '#f2c14e' }
  };

  const ITEMS = [
    { id: 'bf_sword', name: 'Kiếm BF', icon: '⚔️', rarity: 'common', color: '#94a3b8', stats: { atk: 18 }, desc: '+18 ATK' },
    { id: 'recurve_bow', name: 'Cung Cong', icon: '🏹', rarity: 'common', color: '#94a3b8', stats: { aspd: 0.22 }, desc: '+22% Tốc đánh' },
    { id: 'chain_vest', name: 'Giáp Lưới', icon: '🛡️', rarity: 'common', color: '#94a3b8', stats: { armor: 18 }, desc: '+18 Giáp' },
    { id: 'giants_belt', name: 'Đai Khổng Lồ', icon: '🧣', rarity: 'common', color: '#94a3b8', stats: { hp: 220 }, desc: '+220 HP' },
    { id: 'tear', name: 'Nước Mắt Nữ Thần', icon: '💧', rarity: 'common', color: '#94a3b8', stats: { startMana: 35 }, desc: '+35 Mana khởi đầu' },
    { id: 'brawler_gloves', name: 'Găng Đấu Sĩ', icon: '🥊', rarity: 'rare', color: '#38bdf8', stats: { crit: 0.18, atk: 10 }, desc: '+18% Chí mạng, +10 ATK' },
    { id: 'infinity_edge', name: 'Vô Cực Kiếm', icon: '🗡️', rarity: 'epic', color: '#c084fc', stats: { atk: 34, crit: 0.28 }, desc: '+34 ATK, +28% Chí mạng' },
    { id: 'bramble_vest', name: 'Áo Choàng Gai', icon: '🔰', rarity: 'epic', color: '#c084fc', stats: { hp: 320, armor: 34 }, desc: '+320 HP, +34 Giáp' },
    { id: 'guinsoo', name: 'Cuồng Đao Guinsoo', icon: '⚡', rarity: 'epic', color: '#c084fc', stats: { atk: 20, aspd: 0.38 }, desc: '+20 ATK, +38% Tốc đánh' },
    { id: 'archangel', name: 'Quyền Trượng Thiên Sứ', icon: '🔮', rarity: 'epic', color: '#c084fc', stats: { skillPower: 0.45, startMana: 45 }, desc: '+45% Sát thương chiêu, +45 Mana' },
    { id: 'bloodthirster', name: 'Huyết Kiếm', icon: '🩸', rarity: 'legendary', color: '#f2c14e', stats: { atk: 42, lifesteal: 0.28, hp: 250 }, desc: '+42 ATK, +28% Hút máu, +250 HP' },
    { id: 'warmog', name: 'Giáp Máu Warmog', icon: '💚', rarity: 'legendary', color: '#f2c14e', stats: { hp: 700, regen: 45 }, desc: '+700 HP, +45 Hồi máu/s' }
  ];
  const ITEM_MAP = Object.create(null);
  const ITEMS_BY_RARITY = { common: [], rare: [], epic: [], legendary: [] };
  ITEMS.forEach(function (it) { ITEM_MAP[it.id] = it; ITEMS_BY_RARITY[it.rarity].push(it); });

  function rollItemDrop(tier, isMiniBoss, isBoss) {
    const chance = isBoss ? 1 : isMiniBoss ? 0.55 : 0.24;
    if (Math.random() > chance) return null;
    const t = Math.max(1, Math.min(20, tier | 0));
    const pLeg = (isBoss ? 0.14 : isMiniBoss ? 0.06 : 0.02) + (t - 1) * 0.012;
    const pEpic = (isBoss ? 0.36 : isMiniBoss ? 0.22 : 0.10) + (t - 1) * 0.012;
    const pRare = (isBoss ? 0.34 : isMiniBoss ? 0.32 : 0.24) + (t - 1) * 0.004;
    const r = Math.random();
    const bucket = r < pLeg ? 'legendary' : r < pLeg + pEpic ? 'epic' : r < pLeg + pEpic + pRare ? 'rare' : 'common';
    const list = ITEMS_BY_RARITY[bucket];
    return list[Math.floor(Math.random() * list.length)] || ITEMS[0];
  }

  function hexRgb(hex) {
    const n = parseInt(String(hex).replace('#', ''), 16);
    return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
  }
  function stageBgTex(tierIndex) {
    const idx = Math.max(0, Math.min(STAGE_THEMES.length - 1, tierIndex | 0));
    const key = 'stageBg_' + idx;
    if (texCache[key]) return texCache[key];
    if (!hasThree() || typeof document === 'undefined') return null;
    const theme = STAGE_THEMES[idx], S = 256, c = makeCanvas(S), ctx = c.getContext('2d');
    const rimRgb = hexRgb('#' + theme.rimColor.toString(16).padStart(6, '0'));
    const bcnRgb = hexRgb('#' + theme.beaconColor.toString(16).padStart(6, '0'));
    let seed = 701 + idx * 131;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    const g = ctx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0, theme.bgTop); g.addColorStop(1, theme.bgBot);
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    const p = theme.pattern;
    if (p === 'aurora') {
      for (let i = 0; i < 3; i++) {
        const ag = ctx.createLinearGradient(0, S * (0.08 + i * 0.16), S, S * (0.45 + i * 0.12));
        ag.addColorStop(0, 'rgba(' + bcnRgb + ',0)'); ag.addColorStop(0.5, 'rgba(' + rimRgb + ',0.2)'); ag.addColorStop(1, 'rgba(' + bcnRgb + ',0)');
        ctx.fillStyle = ag; ctx.fillRect(0, 0, S, S);
      }
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = 'rgba(248,236,165,' + (0.35 + rnd() * 0.55) + ')';
        ctx.beginPath(); ctx.arc(rnd() * S, S * 0.15 + rnd() * S * 0.8, 0.8 + rnd() * 1.6, 0, Math.PI * 2); ctx.fill();
      }
    } else if (p === 'embers' || p === 'desert') {
      const hz = ctx.createRadialGradient(S * 0.5, S * 1.0, 12, S * 0.5, S * 0.96, S * 0.78);
      hz.addColorStop(0, 'rgba(' + rimRgb + ',' + (p === 'embers' ? '0.45)' : '0.32)'));
      hz.addColorStop(0.5, 'rgba(' + bcnRgb + ',0.16)'); hz.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hz; ctx.fillRect(0, 0, S, S);
      if (p === 'desert') {
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        ctx.beginPath(); ctx.moveTo(0, S); ctx.quadraticCurveTo(S * 0.35, S * 0.74, S * 0.72, S * 0.86);
        ctx.quadraticCurveTo(S * 0.88, S * 0.8, S, S * 0.84); ctx.lineTo(S, S); ctx.closePath(); ctx.fill();
      }
      for (let i = 0; i < 48; i++) {
        ctx.fillStyle = 'rgba(255,220,130,' + (0.3 + rnd() * 0.6) + ')';
        ctx.beginPath(); ctx.arc(rnd() * S, S * 0.15 + rnd() * S * 0.85, 0.7 + rnd() * 1.5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (p === 'frost' || p === 'sakura') {
      const hg = ctx.createRadialGradient(S * 0.5, S * 0.25, 10, S * 0.5, S * 0.35, S * 0.7);
      hg.addColorStop(0, 'rgba(' + rimRgb + ',0.24)'); hg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hg; ctx.fillRect(0, 0, S, S);
      for (let i = 0; i < 50; i++) {
        ctx.fillStyle = p === 'sakura' ? 'rgba(255,205,232,' + (0.4 + rnd() * 0.5) + ')' : 'rgba(230,246,255,' + (0.35 + rnd() * 0.55) + ')';
        const x = rnd() * S, y = rnd() * S, r = 0.9 + rnd() * 2;
        ctx.beginPath();
        if (p === 'sakura') ctx.ellipse(x, y, r * 1.35, r * 0.75, rnd() * Math.PI, 0, Math.PI * 2);
        else ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (p === 'storm') {
      ctx.strokeStyle = 'rgba(' + rimRgb + ',0.28)'; ctx.lineWidth = 2;
      for (let b = 0; b < 3; b++) {
        let bx = S * (0.2 + b * 0.3 + (rnd() - 0.5) * 0.1), by = 0;
        ctx.beginPath(); ctx.moveTo(bx, by);
        for (let s = 0; s < 5; s++) { bx += (rnd() - 0.5) * 26; by += S * 0.16; ctx.lineTo(bx, by); }
        ctx.stroke();
      }
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = 'rgba(220,238,255,' + (0.25 + rnd() * 0.45) + ')';
        ctx.beginPath(); ctx.arc(rnd() * S, rnd() * S * 0.85, 0.7 + rnd() * 1.3, 0, Math.PI * 2); ctx.fill();
      }
    } else if (p === 'celestial') {
      const sun = ctx.createRadialGradient(S * 0.5, S * 0.32, 8, S * 0.5, S * 0.32, S * 0.65);
      sun.addColorStop(0, 'rgba(255,244,185,0.42)'); sun.addColorStop(0.42, 'rgba(' + bcnRgb + ',0.18)'); sun.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sun; ctx.fillRect(0, 0, S, S);
      ctx.strokeStyle = 'rgba(255,235,165,0.18)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(S * 0.5, S * 0.32, S * 0.24, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 64; i++) {
        ctx.fillStyle = rnd() > 0.3 ? 'rgba(255,248,215,' + (0.35 + rnd() * 0.6) + ')' : 'rgba(' + rimRgb + ',0.85)';
        ctx.beginPath(); ctx.arc(rnd() * S, rnd() * S, 0.6 + rnd() * 1.5, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      // stars / nebula / abyss
      const neb = ctx.createRadialGradient(S * (0.35 + rnd() * 0.3), S * (0.3 + rnd() * 0.25), 10, S * 0.5, S * 0.42, S * 0.64);
      neb.addColorStop(0, 'rgba(' + bcnRgb + ',0.32)'); neb.addColorStop(0.5, 'rgba(' + rimRgb + ',0.12)'); neb.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = neb; ctx.fillRect(0, 0, S, S);
      for (let i = 0; i < 60; i++) {
        ctx.fillStyle = rnd() > 0.28 ? 'rgba(235,240,255,' + (0.3 + rnd() * 0.6) + ')' : 'rgba(' + rimRgb + ',0.82)';
        ctx.beginPath(); ctx.arc(rnd() * S, rnd() * S * 0.9, 0.6 + rnd() * 1.4, 0, Math.PI * 2); ctx.fill();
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
    RARITY_META: RARITY_META,
    ITEMS: ITEMS,
    ITEM_MAP: ITEM_MAP,
    rollItemDrop: rollItemDrop,
    sfx: sfx,
    glowTex: glowTex,
    ringTex: ringTex,
    shadowTex: shadowTex,
    hexTileTex: hexTileTex,
    arenaDeckTex: arenaDeckTex,
    stageBgTex: stageBgTex
  };
})(window);
