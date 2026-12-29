/* js/mac-assets.js — Procedural PBR CanvasTextures & Web Audio SFX for Cờ Nhân Phẩm Mini 3D (three@0.147.0) */
(function (global) {
  'use strict';
  const cache = Object.create(null);

  function hasThree() { return typeof global.THREE === 'object' && global.THREE !== null && !!global.THREE.CanvasTexture; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  // Deterministic PRNG & value noise (periodic-friendly for seamless tiling)
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash2(ix, iy, seed) {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  function smoothNoise(x, y, period, seed) {
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const fx = x - x0, fy = y - y0;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const px0 = ((x0 % period) + period) % period, px1 = (px0 + 1) % period;
    const py0 = ((y0 % period) + period) % period, py1 = (py0 + 1) % period;
    const a = hash2(px0, py0, seed), b = hash2(px1, py0, seed);
    const c = hash2(px0, py1, seed), d = hash2(px1, py1, seed);
    return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
  }
  function fbm(u, v, baseFreq, octaves, seed) {
    let sum = 0, amp = 0.5, norm = 0, freq = baseFreq;
    for (let i = 0; i < octaves; i++) {
      sum += amp * smoothNoise(u * freq, v * freq, freq, seed + i * 31);
      norm += amp; amp *= 0.5; freq *= 2;
    }
    return sum / norm;
  }

  function makeCanvas(size) {
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    return c;
  }
  function toTex(canvas, opts) {
    const THREE = global.THREE;
    const o = opts || {};
    const tex = new THREE.CanvasTexture(canvas);
    const wrap = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    tex.wrapS = wrap; tex.wrapT = wrap;
    if (o.repeat) tex.repeat.set(o.repeat[0], o.repeat[1]);
    if (o.srgb && THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = o.anisotropy || 2;
    tex.needsUpdate = true;
    return tex;
  }
  function emptySet(hasEmissive) {
    const out = { map: null, bumpMap: null, roughnessMap: null };
    if (hasEmissive) out.emissiveMap = null;
    return out;
  }
  function cached(key, fn, fallback) {
    if (cache[key]) return cache[key];
    if (!hasThree() || typeof document === 'undefined') return fallback;
    cache[key] = fn();
    return cache[key];
  }
  function parseHex(hex) {
    const h = String(hex || '#7c1d2e').replace('#', '');
    const full = h.length === 3 ? h[0] + h[0] + h[1] + h[1] + h[2] + h[2] : h;
    const n = parseInt(full, 16);
    if (isNaN(n)) return [124, 29, 46];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function writePixel(data, idx, r, g, b, a) {
    data[idx] = clamp(r | 0, 0, 255); data[idx + 1] = clamp(g | 0, 0, 255);
    data[idx + 2] = clamp(b | 0, 0, 255); data[idx + 3] = a === undefined ? 255 : clamp(a | 0, 0, 255);
  }
  function makeTriCanvases(size) {
    const cD = makeCanvas(size), cB = makeCanvas(size), cR = makeCanvas(size);
    const xD = cD.getContext('2d'), xB = cB.getContext('2d'), xR = cR.getContext('2d');
    return { cD, cB, cR, xD, xB, xR, iD: xD.createImageData(size, size), iB: xB.createImageData(size, size), iR: xR.createImageData(size, size) };
  }
  function finalizeSet(t, opts) {
    const o = opts || {};
    t.xD.putImageData(t.iD, 0, 0); t.xB.putImageData(t.iB, 0, 0); t.xR.putImageData(t.iR, 0, 0);
    return {
      map: toTex(t.cD, { srgb: true, clamp: o.clamp, repeat: o.repeat }),
      bumpMap: toTex(t.cB, { srgb: false, clamp: o.clamp, repeat: o.repeat }),
      roughnessMap: toTex(t.cR, { srgb: false, clamp: o.clamp, repeat: o.repeat })
    };
  }

  // 1. Light veined ivory/cream marble tile + subtle gold edge bevel
  function genMarbleLight() {
    const S = 256, t = makeTriCanvases(S), dD = t.iD.data, dB = t.iB.data, dR = t.iR.data;
    for (let y = 0; y < S; y++) {
      const v = y / S;
      for (let x = 0; x < S; x++) {
        const u = x / S, idx = (y * S + x) * 4;
        const warp = fbm(u, v, 3, 4, 11);
        const fine = fbm(u, v, 8, 3, 29);
        const veinRaw = Math.abs(Math.sin((u * 2.2 + v * 1.4 + warp * 2.6) * Math.PI));
        const vein = Math.pow(1 - veinRaw, 8.5);
        const vein2 = Math.pow(1 - Math.abs(Math.sin((u * 1.1 - v * 2.7 + fine * 1.8) * Math.PI)), 10);
        const edge = Math.min(u, 1 - u, v, 1 - v);
        let r = 232 - fine * 16 - vein * 42 - vein2 * 24;
        let g = 224 - fine * 18 - vein * 44 - vein2 * 25;
        let b = 205 - fine * 20 - vein * 40 - vein2 * 22;
        let bump = 165 - vein * 48 - vein2 * 24 + (fine - 0.5) * 18;
        let rough = 92 + vein * 48 + fine * 34;
        if (edge < 0.024) {
          const k = edge / 0.024;
          r = lerp(156, r, k * 0.65); g = lerp(124, g, k * 0.65); b = lerp(60, b, k * 0.65);
          bump = lerp(105, bump, k); rough = lerp(135, rough, k);
        } else if (edge < 0.048) {
          const rim = Math.sin(((edge - 0.024) / 0.024) * Math.PI);
          r = lerp(r, 214, rim * 0.55); g = lerp(g, 180, rim * 0.55); b = lerp(b, 98, rim * 0.55);
          bump = lerp(bump, 220, rim * 0.6); rough = lerp(rough, 86, rim * 0.5);
        }
        writePixel(dD, idx, r, g, b); writePixel(dB, idx, bump, bump, bump); writePixel(dR, idx, rough, rough, rough);
      }
    }
    return finalizeSet(t, { clamp: true });
  }

  // 2. Deep charcoal/obsidian carved stone tile + subtle veins & bevel
  function genSlateDark() {
    const S = 256, t = makeTriCanvases(S), dD = t.iD.data, dB = t.iB.data, dR = t.iR.data;
    for (let y = 0; y < S; y++) {
      const v = y / S;
      for (let x = 0; x < S; x++) {
        const u = x / S, idx = (y * S + x) * 4;
        const n1 = fbm(u, v, 4, 4, 43);
        const n2 = fbm(u, v, 12, 3, 59);
        const vein = Math.pow(1 - Math.abs(Math.sin((u * 1.8 - v * 2.1 + n1 * 2.8) * Math.PI)), 10);
        const edge = Math.min(u, 1 - u, v, 1 - v);
        let r = 42 + n1 * 18 + n2 * 10 + vein * 34;
        let g = 46 + n1 * 20 + n2 * 10 + vein * 38;
        let b = 56 + n1 * 22 + n2 * 12 + vein * 46;
        let bump = 135 + (n1 - 0.5) * 60 + (n2 - 0.5) * 32 - vein * 42;
        let rough = 152 + n2 * 52 - vein * 30;
        if (edge < 0.026) {
          const k = edge / 0.026;
          r = lerp(22, r, k); g = lerp(24, g, k); b = lerp(32, b, k);
          bump = lerp(60, bump, k); rough = lerp(215, rough, k);
        } else if (edge < 0.05) {
          const rim = Math.sin(((edge - 0.026) / 0.024) * Math.PI);
          r = lerp(r, 120, rim * 0.35); g = lerp(g, 108, rim * 0.35); b = lerp(b, 86, rim * 0.35);
          bump = lerp(bump, 210, rim * 0.6); rough = lerp(rough, 104, rim * 0.45);
        }
        writePixel(dD, idx, r, g, b); writePixel(dB, idx, bump, bump, bump); writePixel(dR, idx, rough, rough, rough);
      }
    }
    return finalizeSet(t, { clamp: true });
  }

  // 3. Rich dark walnut wood grain with warm sheen
  function genWoodWalnut() {
    const S = 256, t = makeTriCanvases(S), dD = t.iD.data, dB = t.iB.data, dR = t.iR.data;
    for (let y = 0; y < S; y++) {
      const v = y / S;
      for (let x = 0; x < S; x++) {
        const u = x / S, idx = (y * S + x) * 4;
        const warp = fbm(u, v, 3, 3, 71);
        const fine = fbm(u, v * 3, 6, 2, 83);
        const rings = 0.5 + 0.5 * Math.sin((u * 10 + warp * 5.2) * Math.PI * 2);
        const grain = Math.pow(rings, 0.75);
        const pore = smoothNoise(u * 40, v * 8, 40, 97);
        const r = 46 + grain * 52 + fine * 14 - (pore > 0.78 ? 14 : 0);
        const g = 25 + grain * 30 + fine * 8 - (pore > 0.78 ? 8 : 0);
        const b = 14 + grain * 17 + fine * 5 - (pore > 0.78 ? 5 : 0);
        const bump = 115 + grain * 45 - (pore > 0.78 ? 42 : 0);
        const rough = 128 + (1 - grain) * 48 + (pore > 0.78 ? 36 : 0);
        writePixel(dD, idx, r, g, b); writePixel(dB, idx, bump, bump, bump); writePixel(dR, idx, rough, rough, rough);
      }
    }
    return finalizeSet(t, { repeat: [1, 1] });
  }

  // 4. Brushed antique gold/brass metallic texture
  function genBrass() {
    const S = 256, t = makeTriCanvases(S), dD = t.iD.data, dB = t.iB.data, dR = t.iR.data;
    for (let y = 0; y < S; y++) {
      const v = y / S;
      for (let x = 0; x < S; x++) {
        const u = x / S, idx = (y * S + x) * 4;
        const brush = smoothNoise(u * 4, v * 48, 48, 107) * 0.6 + smoothNoise(u * 12, v * 96, 96, 113) * 0.4;
        const patina = fbm(u, v, 5, 3, 127);
        const dark = Math.max(0, patina - 0.56) * 1.9;
        const r = 208 + (brush - 0.5) * 32 - dark * 82;
        const g = 164 + (brush - 0.5) * 26 - dark * 66;
        const b = 76 + (brush - 0.5) * 18 - dark * 32;
        const bump = 128 + (brush - 0.5) * 48 - dark * 38;
        const rough = 64 + (1 - brush) * 34 + dark * 82;
        writePixel(dD, idx, r, g, b); writePixel(dB, idx, bump, bump, bump); writePixel(dR, idx, rough, rough, rough);
      }
    }
    return finalizeSet(t);
  }

  // 5. Brushed forged steel armor texture with subtle hammer marks
  function genSteel() {
    const S = 256, t = makeTriCanvases(S), dD = t.iD.data, dB = t.iB.data, dR = t.iR.data;
    const rng = mulberry32(2026);
    const marks = [];
    for (let i = 0; i < 20; i++) {
      const r = 0.05 + rng() * 0.06;
      marks.push({ x: rng(), y: rng(), r: r, r2: r * r, d: 0.4 + rng() * 0.45 });
    }
    for (let y = 0; y < S; y++) {
      const v = y / S;
      for (let x = 0; x < S; x++) {
        const u = x / S, idx = (y * S + x) * 4;
        const brush = smoothNoise(u * 28, v * 4, 28, 137) * 0.55 + smoothNoise(u * 72, v * 8, 72, 149) * 0.45;
        const mott = fbm(u, v, 5, 2, 151);
        let hammer = 0;
        for (let i = 0; i < marks.length; i++) {
          const m = marks[i];
          let dx = Math.abs(u - m.x), dy = Math.abs(v - m.y);
          if (dx > 0.5) dx = 1 - dx; if (dy > 0.5) dy = 1 - dy;
          const d2 = dx * dx + dy * dy;
          if (d2 < m.r2) { const f = 1 - Math.sqrt(d2) / m.r; hammer += f * f * m.d; }
        }
        hammer = clamp(hammer, 0, 1);
        const r = 164 + (brush - 0.5) * 30 + (mott - 0.5) * 24 - hammer * 28;
        const g = 172 + (brush - 0.5) * 30 + (mott - 0.5) * 24 - hammer * 28;
        const b = 184 + (brush - 0.5) * 30 + (mott - 0.5) * 24 - hammer * 22;
        const bump = 148 + (brush - 0.5) * 26 - hammer * 88;
        const rough = 72 + (1 - brush) * 36 + mott * 26 + hammer * 38;
        writePixel(dD, idx, r, g, b); writePixel(dB, idx, bump, bump, bump); writePixel(dR, idx, rough, rough, rough);
      }
    }
    return finalizeSet(t);
  }

  // 6. Dark volcanic obsidian with crisp violet mineral sheen (non-plastic)
  function genObsidian() {
    const S = 256, t = makeTriCanvases(S), dD = t.iD.data, dB = t.iB.data, dR = t.iR.data;
    for (let y = 0; y < S; y++) {
      const v = y / S;
      for (let x = 0; x < S; x++) {
        const u = x / S, idx = (y * S + x) * 4;
        const n1 = fbm(u, v, 4, 3, 163);
        const n2 = fbm(u, v, 10, 2, 179);
        const shard = Math.abs(Math.sin((u * 3 + v * 2 + n1 * 2.2) * Math.PI));
        const glint = Math.pow(1 - shard, 6);
        const r = 22 + n1 * 18 + glint * 48;
        const g = 18 + n1 * 14 + glint * 26;
        const b = 34 + n1 * 28 + n2 * 14 + glint * 78;
        const bump = 128 + (shard - 0.5) * 74 + (n2 - 0.5) * 26;
        const rough = 62 + (1 - glint) * 58 + n2 * 30;
        writePixel(dD, idx, r, g, b); writePixel(dB, idx, bump, bump, bump); writePixel(dR, idx, rough, rough, rough);
      }
    }
    return finalizeSet(t);
  }

  // 7. Organic gnarled forest bark with moss flecks
  function genBark() {
    const S = 256, t = makeTriCanvases(S), dD = t.iD.data, dB = t.iB.data, dR = t.iR.data;
    for (let y = 0; y < S; y++) {
      const v = y / S;
      for (let x = 0; x < S; x++) {
        const u = x / S, idx = (y * S + x) * 4;
        const warp = fbm(u, v, 3, 3, 191);
        const ridge = fbm(u * 2.2 + warp * 0.35, v * 0.65, 8, 3, 199);
        const furrow = Math.pow(clamp(ridge, 0, 1), 1.4);
        const mossMask = clamp((fbm(u, v, 6, 3, 211) - 0.56) * 4.2, 0, 1) * (1 - furrow * 0.35);
        let r = 54 + furrow * 48, g = 38 + furrow * 34, b = 26 + furrow * 20;
        r = lerp(r, 64, mossMask * 0.85); g = lerp(g, 112, mossMask * 0.85); b = lerp(b, 48, mossMask * 0.85);
        const bump = 50 + furrow * 185 + mossMask * 16;
        const rough = 216 - furrow * 20 + mossMask * 22;
        writePixel(dD, idx, r, g, b); writePixel(dB, idx, bump, bump, bump); writePixel(dR, idx, rough, rough, rough);
      }
    }
    return finalizeSet(t);
  }

  // 8. Dark forged bronze/basalt magma with glowing ember cracks
  function genMagma() {
    const S = 256, t = makeTriCanvases(S), dD = t.iD.data, dB = t.iB.data, dR = t.iR.data;
    const cE = makeCanvas(S), xE = cE.getContext('2d'), iE = xE.createImageData(S, S), dE = iE.data;
    for (let y = 0; y < S; y++) {
      const v = y / S;
      for (let x = 0; x < S; x++) {
        const u = x / S, idx = (y * S + x) * 4;
        const warp = fbm(u, v, 4, 3, 223);
        const n = fbm(u, v, 7, 2, 239);
        const crack1 = Math.pow(1 - Math.abs(Math.sin((u * 3.0 + v * 2.0 + warp * 3.2) * Math.PI)), 14);
        const crack2 = Math.pow(1 - Math.abs(Math.sin((u * 2.0 - v * 3.5 + n * 2.4) * Math.PI)), 16);
        const heat = clamp(Math.max(crack1, crack2 * 0.9), 0, 1);
        const rockR = 38 + n * 24, rockG = 30 + n * 18, rockB = 26 + n * 16;
        const emR = heat * 255, emG = Math.pow(heat, 1.8) * 165, emB = Math.pow(heat, 3.2) * 58;
        writePixel(dD, idx, lerp(rockR, emR, heat * 0.9), lerp(rockG, emG, heat * 0.9), lerp(rockB, emB, heat * 0.9));
        writePixel(dE, idx, emR, emG, emB);
        const bump = 175 + (n - 0.5) * 46 - heat * 145;
        const rough = 198 + n * 34 - heat * 115;
        writePixel(dB, idx, bump, bump, bump); writePixel(dR, idx, rough, rough, rough);
      }
    }
    xE.putImageData(iE, 0, 0);
    const out = finalizeSet(t);
    out.emissiveMap = toTex(cE, { srgb: true });
    return out;
  }

  // 9. Woven royal fabric/cape texture with subtle matte thread grain
  function genCloth(hexColor) {
    const S = 128, [cr, cg, cb] = parseHex(hexColor);
    const t = makeTriCanvases(S), dD = t.iD.data, dB = t.iB.data, dR = t.iR.data;
    for (let y = 0; y < S; y++) {
      const v = y / S;
      for (let x = 0; x < S; x++) {
        const u = x / S, idx = (y * S + x) * 4;
        const warp = Math.sin(x * 1.1) * 0.5 + 0.5;
        const weft = Math.sin(y * 1.1) * 0.5 + 0.5;
        const cross = ((x + y) & 2) ? warp * 0.7 + weft * 0.3 : weft * 0.7 + warp * 0.3;
        const fold = fbm(u, v, 3, 2, 257);
        const shade = 0.76 + cross * 0.16 + (fold - 0.5) * 0.24;
        writePixel(dD, idx, cr * shade, cg * shade, cb * shade);
        const bump = 96 + cross * 95 + (fold - 0.5) * 28;
        const rough = 212 + (1 - cross) * 30;
        writePixel(dB, idx, bump, bump, bump); writePixel(dR, idx, rough, rough, rough);
      }
    }
    return finalizeSet(t, { repeat: [2, 2] });
  }

  // 10. Radial transparent glowing arcane rune circle texture
  function genRuneRing() {
    const S = 256, c = makeCanvas(S), ctx = c.getContext('2d'), h = S / 2;
    ctx.clearRect(0, 0, S, S);
    const bg = ctx.createRadialGradient(h, h, S * 0.16, h, h, S * 0.49);
    bg.addColorStop(0, 'rgba(255,215,120,0)');
    bg.addColorStop(0.55, 'rgba(255,200,90,0.08)');
    bg.addColorStop(0.78, 'rgba(255,220,130,0.34)');
    bg.addColorStop(0.92, 'rgba(255,190,80,0.08)');
    bg.addColorStop(1, 'rgba(255,180,60,0)');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, S, S);
    ctx.save(); ctx.translate(h, h);
    ctx.strokeStyle = 'rgba(255,232,165,0.95)';
    ctx.shadowColor = 'rgba(255,196,72,0.95)'; ctx.shadowBlur = 7;
    [0.45, 0.415, 0.325, 0.295].forEach((r, i) => {
      ctx.lineWidth = i % 2 === 0 ? 2.2 : 1.1;
      ctx.beginPath(); ctx.arc(0, 0, S * r, 0, Math.PI * 2); ctx.stroke();
    });
    ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(255,222,135,0.8)';
    for (let s = 0; s < 2; s++) {
      ctx.beginPath();
      for (let i = 0; i <= 3; i++) {
        const a = (i / 3) * Math.PI * 2 + s * (Math.PI / 3);
        const px = Math.cos(a) * S * 0.295, py = Math.sin(a) * S * 0.295;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    const glyphs = ['ᛟ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 'ᚺ', 'ᛉ', 'ᛏ', 'ᛒ', 'ᛖ', 'ᛗ', 'ᛚ', 'ᛜ', 'ᛞ', 'ᛊ'];
    ctx.font = 'bold 13px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,244,200,0.95)';
    for (let i = 0; i < 16; i++) {
      ctx.save(); ctx.rotate((i / 16) * Math.PI * 2);
      ctx.fillText(glyphs[i], 0, -S * 0.37);
      ctx.beginPath(); ctx.moveTo(0, -S * 0.415); ctx.lineTo(0, -S * 0.45); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    return toTex(c, { srgb: true, clamp: true });
  }

  // 11. Soft radial glow sprite texture
  function genGlowSprite() {
    const S = 64, c = makeCanvas(S), ctx = c.getContext('2d'), h = S / 2;
    const g = ctx.createRadialGradient(h, h, 0, h, h, h);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.22, 'rgba(255,245,220,0.85)');
    g.addColorStop(0.5, 'rgba(255,210,130,0.34)');
    g.addColorStop(0.8, 'rgba(255,160,60,0.08)');
    g.addColorStop(1, 'rgba(255,120,20,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    return toTex(c, { srgb: true, clamp: true });
  }

  // 12. Dark medieval flagstone diorama floor texture
  function genStoneFloor() {
    const S = 256, t = makeTriCanvases(S), dD = t.iD.data, dB = t.iB.data, dR = t.iR.data;
    const rows = 4, cols = 4, rng = mulberry32(4099);
    const tint = [];
    for (let r = 0; r < rows * cols; r++) tint.push((rng() - 0.5) * 20);
    for (let y = 0; y < S; y++) {
      const v = y / S;
      for (let x = 0; x < S; x++) {
        const u = x / S, idx = (y * S + x) * 4;
        const ry = Math.floor(v * rows), fy = v * rows - ry;
        const stagger = (ry % 2) * 0.5;
        const ux = (u * cols + stagger) % cols;
        const cx = Math.floor(ux), fx = ux - cx;
        const stoneId = (ry * cols + (cx % cols)) % tint.length;
        const n1 = fbm(u, v, 8, 3, 307), n2 = fbm(u, v, 16, 2, 313);
        const edgeDist = Math.min(fx, 1 - fx, fy, 1 - fy);
        const mortar = edgeDist < 0.048 ? 1 : (edgeDist < 0.08 ? 1 - (edgeDist - 0.048) / 0.032 : 0);
        const base = 44 + tint[stoneId] + (n1 - 0.5) * 22 + (n2 - 0.5) * 14;
        const r = lerp(base + 2, 18, mortar);
        const g = lerp(base + 4, 20, mortar);
        const b = lerp(base + 10, 26, mortar);
        const bump = lerp(168 + (n1 - 0.5) * 42 + (n2 - 0.5) * 24, 32, mortar);
        const rough = lerp(186 + n2 * 44, 244, mortar);
        writePixel(dD, idx, r, g, b); writePixel(dB, idx, bump, bump, bump); writePixel(dR, idx, rough, rough, rough);
      }
    }
    return finalizeSet(t, { repeat: [4, 4] });
  }

  // 13. Lightweight studio equirectangular envMap for crisp painted-miniature metallic reflections
  function genEnvMap() {
    const W = 256, H = 128, c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0.0, '#fff2d8');
    sky.addColorStop(0.24, '#7d8db0');
    sky.addColorStop(0.48, '#2b3248');
    sky.addColorStop(0.55, '#191418');
    sky.addColorStop(1.0, '#0d0b10');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // Warm overhead softbox key + cool side rim strip for crisp armor specular bands
    const spots = [
      { x: W * 0.28, y: H * 0.22, r: 44, col: 'rgba(255,244,210,0.92)' },
      { x: W * 0.78, y: H * 0.30, r: 34, col: 'rgba(148,196,255,0.68)' },
      { x: W * 0.52, y: H * 0.44, r: 22, col: 'rgba(255,190,115,0.38)' }
    ];
    for (let i = 0; i < spots.length; i++) {
      const s = spots[i], g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
      g.addColorStop(0, s.col); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
    }
    const THREE = global.THREE;
    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  // 14. Crisp 4-step painted-miniature toon gradient ramp (NearestFilter)
  function genToonGradient() {
    const THREE = global.THREE;
    const data = new Uint8Array([56, 56, 56, 255, 118, 118, 118, 255, 192, 192, 192, 255, 255, 255, 255, 255]);
    const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
    tex.minFilter = THREE.NearestFilter; tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false; tex.needsUpdate = true;
    return tex;
  }

  // Painted-miniature PBR contrast presets (matte cloth/stone vs crisp metallic armor)
  const materialDefaults = {
    metal: { metalness: 0.88, roughness: 0.30, bumpScale: 0.02, envMapIntensity: 1.25 },
    gold: { metalness: 0.90, roughness: 0.28, bumpScale: 0.02, envMapIntensity: 1.35 },
    cloth: { metalness: 0.04, roughness: 0.86, bumpScale: 0.03, envMapIntensity: 0.35 },
    stone: { metalness: 0.08, roughness: 0.78, bumpScale: 0.04, envMapIntensity: 0.45 },
    wood: { metalness: 0.06, roughness: 0.62, bumpScale: 0.03, envMapIntensity: 0.55 },
    obsidian: { metalness: 0.45, roughness: 0.34, bumpScale: 0.03, envMapIntensity: 1.05 },
    bark: { metalness: 0.02, roughness: 0.90, bumpScale: 0.05, envMapIntensity: 0.25 },
    magma: { metalness: 0.22, roughness: 0.72, bumpScale: 0.04, envMapIntensity: 0.50 }
  };

  // ===== Web Audio Procedural SFX =====
  let audioCtx = null, muted = false;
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
    click: function () { tone(620, 420, 0.05, 'triangle', 0.08); },
    buy: function () { tone(587, 880, 0.09, 'triangle', 0.12); tone(880, 1175, 0.14, 'sine', 0.12, 0.06); },
    sell: function () { tone(740, 520, 0.08, 'triangle', 0.11); tone(988, 784, 0.12, 'sine', 0.09, 0.05); },
    place: function () { tone(180, 72, 0.1, 'triangle', 0.18); noiseBurst(0.06, 480, 0.09); },
    roll: function () { noiseBurst(0.09, 1800, 0.08); tone(320, 480, 0.06, 'sine', 0.07, 0.03); tone(420, 620, 0.08, 'sine', 0.07, 0.08); },
    merge: function () { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f * 1.01, 0.28, 'triangle', 0.13, i * 0.055)); noiseBurst(0.24, 3000, 0.05, 0.12); },
    levelUp: function () { [440, 554, 659, 880].forEach((f, i) => tone(f, f * 1.02, 0.26, 'sine', 0.14, i * 0.07)); },
    sword: function () { noiseBurst(0.11, 2400, 0.11); tone(420, 140, 0.1, 'sawtooth', 0.07); },
    arrow: function () { noiseBurst(0.08, 3200, 0.07); tone(920, 260, 0.09, 'triangle', 0.06); },
    spell: function () { tone(280, 840, 0.22, 'sine', 0.11); tone(560, 1120, 0.2, 'triangle', 0.07, 0.04); noiseBurst(0.16, 1600, 0.06, 0.02); },
    hit: function () { noiseBurst(0.07, 700, 0.12); tone(150, 65, 0.08, 'square', 0.08); },
    crit: function () { noiseBurst(0.12, 1500, 0.15); tone(260, 85, 0.16, 'sawtooth', 0.12); tone(1047, 523, 0.18, 'triangle', 0.09, 0.02); },
    win: function () { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.34, 'triangle', 0.14, i * 0.1)); },
    lose: function () { [392, 349, 311, 262].forEach((f, i) => tone(f, f * 0.96, 0.3, 'sawtooth', 0.08, i * 0.12)); }
  };

  const textures = {
    marbleLight: function () { return cached('marbleLight', genMarbleLight, emptySet(false)); },
    slateDark: function () { return cached('slateDark', genSlateDark, emptySet(false)); },
    woodWalnut: function () { return cached('woodWalnut', genWoodWalnut, emptySet(false)); },
    brass: function () { return cached('brass', genBrass, emptySet(false)); },
    steel: function () { return cached('steel', genSteel, emptySet(false)); },
    obsidian: function () { return cached('obsidian', genObsidian, emptySet(false)); },
    bark: function () { return cached('bark', genBark, emptySet(false)); },
    magma: function () { return cached('magma', genMagma, emptySet(true)); },
    cloth: function (hexColor) { const key = 'cloth_' + String(hexColor || '#7c1d2e').toLowerCase(); return cached(key, function () { return genCloth(hexColor); }, emptySet(false)); },
    runeRing: function () { return cached('runeRing', genRuneRing, null); },
    glowSprite: function () { return cached('glowSprite', genGlowSprite, null); },
    stoneFloor: function () { return cached('stoneFloor', genStoneFloor, emptySet(false)); },
    envMap: function () { return cached('envMap', genEnvMap, null); },
    toonGradient: function () { return cached('toonGradient', genToonGradient, null); }
  };

  const api = Object.assign({
    textures: textures,
    materialDefaults: materialDefaults,
    sfx: sfx,
    isReady: hasThree,
    clearCache: function () { Object.keys(cache).forEach(function (k) { delete cache[k]; }); }
  }, textures);

  global.MacAssets = api;
})(window);
