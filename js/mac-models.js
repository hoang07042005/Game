(function (global) {
  'use strict';

  var UNIT_DEFS = {
    vanguard: {
      id: 'vanguard', name: 'Hiệp Sĩ Vệ Binh', cost: 1, origins: ['hoang-gia'], classes: ['ho-ve'],
      hp: 680, atk: 46, armor: 38, range: 1, aspd: 0.72, mana: 80,
      skillName: 'Thuẫn Kích Hoàng Gia', skillDesc: 'Đập khiên tạo lá chắn 180 và gây sát thương cận chiến.',
      color: 0x3b82f6, accentColor: 0xfbbf24, role: 'melee', scale: 1.0
    },
    archer: {
      id: 'archer', name: 'Cung Thủ Rừng', cost: 1, origins: ['rung-xanh'], classes: ['xa-thu'],
      hp: 460, atk: 58, armor: 18, range: 4, aspd: 0.88, mana: 70,
      skillName: 'Mưa Tên Rừng Sâu', skillDesc: 'Bắn loạt 3 mũi tên xuyên giáp vào mục tiêu gần nhất.',
      color: 0x10b981, accentColor: 0xf59e0b, role: 'ranged', scale: 0.98
    },
    imp: {
      id: 'imp', name: 'Tiểu Quỷ Lửa', cost: 1, origins: ['hoa-nguc'], classes: ['phap-su'],
      hp: 440, atk: 50, armor: 16, range: 3, aspd: 0.78, mana: 65,
      skillName: 'Cầu Lửa Tinh Nghịch', skillDesc: 'Phóng cầu lửa gây sát thương phép và thiêu đốt nhẹ.',
      color: 0xef4444, accentColor: 0xfb923c, role: 'mage', scale: 0.9
    },
    assassin: {
      id: 'assassin', name: 'Sát Thủ Đêm', cost: 2, origins: ['bong-dem'], classes: ['xa-thu'],
      hp: 540, atk: 74, armor: 22, range: 1, aspd: 1.08, mana: 60,
      skillName: 'Ảnh Trảm', skillDesc: 'Lao tới chém chí mạng bằng song đoản đao bóng đêm.',
      color: 0x8b5cf6, accentColor: 0x38bdf8, role: 'melee', scale: 0.98
    },
    treant: {
      id: 'treant', name: 'Cổ Thụ Vệ', cost: 2, origins: ['rung-xanh'], classes: ['ho-ve'],
      hp: 920, atk: 52, armor: 46, range: 1, aspd: 0.62, mana: 90,
      skillName: 'Rễ Cây Sinh Mệnh', skillDesc: 'Triệu hồi rễ cổ thụ hồi máu cho bản thân và đồng minh cạnh bên.',
      color: 0x22c55e, accentColor: 0x86efac, role: 'melee', scale: 1.15
    },
    pyromancer: {
      id: 'pyromancer', name: 'Hỏa Pháp Sư', cost: 2, origins: ['hoa-nguc'], classes: ['phap-su'],
      hp: 520, atk: 68, armor: 20, range: 4, aspd: 0.76, mana: 75,
      skillName: 'Cột Lửa Địa Ngục', skillDesc: 'Gọi vụ nổ lửa diện rộng thiêu rụi kẻ địch xung quanh mục tiêu.',
      color: 0xe11d48, accentColor: 0xfde047, role: 'mage', scale: 1.02
    },
    paladin: {
      id: 'paladin', name: 'Thánh Kỵ Sĩ', cost: 3, origins: ['hoang-gia'], classes: ['ho-ve'],
      hp: 1050, atk: 72, armor: 54, range: 1, aspd: 0.7, mana: 85,
      skillName: 'Thánh Chùy Phán Quyết', skillDesc: 'Giáng búa thánh gây choáng nhẹ và hồi khiên lớn.',
      color: 0xf59e0b, accentColor: 0xfef3c7, role: 'melee', scale: 1.1
    },
    shadow_mage: {
      id: 'shadow_mage', name: 'Hắc Pháp Sư', cost: 3, origins: ['bong-dem'], classes: ['phap-su'],
      hp: 620, atk: 88, armor: 24, range: 4, aspd: 0.8, mana: 75,
      skillName: 'Hố Đen Hư Vô', skillDesc: 'Ném cầu hư vô phát nổ gây sát thương phép cực lớn.',
      color: 0x7c3aed, accentColor: 0xe879f9, role: 'mage', scale: 1.04
    },
    fire_ranger: {
      id: 'fire_ranger', name: 'Xạ Thủ Rồng', cost: 3, origins: ['hoa-nguc'], classes: ['xa-thu'],
      hp: 640, atk: 94, armor: 26, range: 4, aspd: 0.96, mana: 70,
      skillName: 'Nỏ Rồng Rực Cháy', skillDesc: 'Bắn tên lửa nỏ rồng xuyên thấu gây sát thương bùng nổ.',
      color: 0xf97316, accentColor: 0xfef08a, role: 'ranged', scale: 1.02
    },
    sylvan_queen: {
      id: 'sylvan_queen', name: 'Nữ Hoàng Tinh Linh', cost: 4, origins: ['rung-xanh'], classes: ['phap-su'],
      hp: 820, atk: 106, armor: 30, range: 4, aspd: 0.86, mana: 85,
      skillName: 'Liên Hoa Thần Lâm', skillDesc: 'Nở rộ hoa sen linh lực, hồi máu toàn đội và gây sát thương phép.',
      color: 0x10b981, accentColor: 0xfde68a, role: 'mage', scale: 1.12
    },
    goblin_raider: {
      id: 'goblin_raider', name: 'Goblin Cướp Bóc', cost: 0, origins: ['bong-dem'], classes: ['xa-thu'],
      hp: 420, atk: 38, armor: 15, range: 1, aspd: 0.85, mana: 90,
      skillName: 'Chém Lén', skillDesc: 'Đòn chém nhanh bằng dao răng cưa.',
      color: 0x84cc16, accentColor: 0xd97706, role: 'melee', scale: 0.86, isEnemy: true
    },
    skeleton_knight: {
      id: 'skeleton_knight', name: 'Hiệp Sĩ Xương', cost: 0, origins: ['bong-dem'], classes: ['ho-ve'],
      hp: 680, atk: 52, armor: 34, range: 1, aspd: 0.72, mana: 90,
      skillName: 'Kiếm Hắc Ám', skillDesc: 'Chém kiếm cổ gỉ sắt gây sát thương nặng.',
      color: 0x94a3b8, accentColor: 0xf43f5e, role: 'melee', scale: 1.0, isEnemy: true
    },
    shadow_archer: {
      id: 'shadow_archer', name: 'Cung Thủ Bóng Tối', cost: 0, origins: ['bong-dem'], classes: ['xa-thu'],
      hp: 460, atk: 62, armor: 16, range: 4, aspd: 0.9, mana: 80,
      skillName: 'Tên Đen', skillDesc: 'Mũi tên tẩm bóng tối bay xuyên màn sương.',
      color: 0x6366f1, accentColor: 0xf43f5e, role: 'ranged', scale: 0.97, isEnemy: true
    },
    obsidian_golem: {
      id: 'obsidian_golem', name: 'Người Đá Hắc Diệu', cost: 0, origins: ['hoa-nguc'], classes: ['ho-ve'],
      hp: 1450, atk: 88, armor: 60, range: 1, aspd: 0.54, mana: 100,
      skillName: 'Địa Chấn Dung Nham', skillDesc: 'Nện tay đá xuống đất làm rung chuyển chiến trường.',
      color: 0x4c1d95, accentColor: 0xc084fc, role: 'melee', scale: 1.24, isEnemy: true
    },
    dragon_boss: {
      id: 'dragon_boss', name: 'Hắc Long Chúa Tể', cost: 0, origins: ['hoa-nguc', 'bong-dem'], classes: ['phap-su'],
      hp: 3400, atk: 145, armor: 65, range: 3, aspd: 0.68, mana: 95,
      skillName: 'Hơi Thở Tận Thế', skillDesc: 'Khạc ngọn lửa hắc ám thiêu đốt toàn bộ đội hình địch.',
      color: 0x3f1d2e, accentColor: 0xf97316, role: 'boss', scale: 1.4, isEnemy: true
    }
  };

  var matCache = {};
  var geoCache = {};

  function resolveAsset(name, arg) {
    var A = global.MacAssets;
    if (!A) return null;
    try {
      var candidate = A[name] || (A.textures && A.textures[name]) || (typeof A.getTexture === 'function' ? A.getTexture(name, arg) : null);
      if (typeof candidate === 'function') candidate = candidate.call(A, arg);
      if (!candidate) return null;
      return candidate.isTexture ? { map: candidate } : candidate;
    } catch (e) {
      return null;
    }
  }

  function getMat(key, opts, assetName, assetArg) {
    if (matCache[key]) return matCache[key];
    var asset = assetName ? resolveAsset(assetName, assetArg) : null;
    var cfg = Object.assign({ roughness: 0.72, metalness: 0.08 }, opts || {});
    if (global.MacAssets && typeof global.MacAssets.envMap === 'function' && !cfg.envMap) {
      var env = global.MacAssets.envMap();
      if (env) { cfg.envMap = env; if (cfg.envMapIntensity === undefined) cfg.envMapIntensity = cfg.metalness > 0.5 ? 1.15 : 0.3; }
    }
    if (asset) {
      if (asset.map && !cfg.map) cfg.map = asset.map;
      if (asset.bumpMap && !cfg.bumpMap) { cfg.bumpMap = asset.bumpMap; cfg.bumpScale = cfg.bumpScale === undefined ? 0.025 : cfg.bumpScale; }
      if (asset.roughnessMap && !cfg.roughnessMap) cfg.roughnessMap = asset.roughnessMap;
      if (asset.emissiveMap && !cfg.emissiveMap) cfg.emissiveMap = asset.emissiveMap;
    }
    var m = new THREE.MeshStandardMaterial(cfg);
    matCache[key] = m;
    return m;
  }

  function getBasicMat(key, color, opacity, doubleSide) {
    if (matCache[key]) return matCache[key];
    var cfg = { color: color };
    if (opacity !== undefined && opacity < 1) { cfg.transparent = true; cfg.opacity = opacity; cfg.depthWrite = false; }
    if (doubleSide) cfg.side = THREE.DoubleSide;
    var m = new THREE.MeshBasicMaterial(cfg);
    matCache[key] = m;
    return m;
  }

  function getGlowMat(key, color, opacity) {
    if (matCache[key]) return matCache[key];
    var asset = resolveAsset('glowSprite');
    var m = new THREE.SpriteMaterial({
      color: color, map: asset ? asset.map : undefined,
      transparent: true, opacity: opacity === undefined ? 0.8 : opacity,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    matCache[key] = m;
    return m;
  }

  function sharedPalette() {
    return {
      steel: getMat('steel', { color: 0xdbe5f0, metalness: 0.84, roughness: 0.28 }, 'steel'),
      darkIron: getMat('darkIron', { color: 0x475569, metalness: 0.78, roughness: 0.36 }, 'steel'),
      gold: getMat('gold', { color: 0xf4c44e, metalness: 0.88, roughness: 0.22 }, 'brass'),
      bronze: getMat('bronze', { color: 0xb07d4f, metalness: 0.72, roughness: 0.36 }, 'brass'),
      silver: getMat('silver', { color: 0xe2e8f0, metalness: 0.88, roughness: 0.22 }, 'steel'),
      ivory: getMat('ivory', { color: 0xf8f3e6, roughness: 0.52, metalness: 0.08 }, 'marbleLight'),
      obsidian: getMat('obsidian', { color: 0x3b2f5c, metalness: 0.42, roughness: 0.28 }, 'obsidian'),
      bark: getMat('bark', { color: 0x7c4d32, roughness: 0.88, metalness: 0.04 }, 'bark'),
      leather: getMat('leather', { color: 0x924d23, roughness: 0.78, metalness: 0.06 }),
      darkJoint: getMat('darkJoint', { color: 0x1f2430, roughness: 0.82, metalness: 0.14 }),
      skinWarm: getMat('skinWarm', { color: 0xf0c7a4, roughness: 0.7, metalness: 0.02 }),
      skinElf: getMat('skinElf', { color: 0xf7dfc9, roughness: 0.64, metalness: 0.02 }),
      magma: getMat('magma', { color: 0x5c2018, emissive: 0xff6a1a, emissiveIntensity: 0.85, roughness: 0.45, metalness: 0.2 }, 'magma'),
      bladeBright: getMat('bladeBright', { color: 0xf1f5f9, metalness: 0.92, roughness: 0.16 }, 'steel'),
      bone: getMat('bone', { color: 0xf1ece0, roughness: 0.66, metalness: 0.05 })
    };
  }

  function makeMesh(geo, mat, castShadow, receiveShadow) {
    var m = new THREE.Mesh(geo, mat);
    m.castShadow = !!castShadow;
    m.receiveShadow = !!receiveShadow;
    return m;
  }

  function sphereGeo(r, w, h) {
    var k = 'sp_' + r.toFixed(3) + '_' + w + '_' + h;
    if (!geoCache[k]) geoCache[k] = new THREE.SphereGeometry(r, w || 12, h || 10);
    return geoCache[k];
  }

  function torusGeo(r, t, rs, ts, arc) {
    var k = 'tr_' + r.toFixed(3) + '_' + t.toFixed(3) + '_' + rs + '_' + ts + '_' + (arc || 6.283).toFixed(2);
    if (!geoCache[k]) geoCache[k] = new THREE.TorusGeometry(r, t, rs || 8, ts || 16, arc === undefined ? Math.PI * 2 : arc);
    return geoCache[k];
  }

  function coneGeo(r, h, s) {
    var k = 'cn_' + r.toFixed(3) + '_' + h.toFixed(3) + '_' + (s || 8);
    if (!geoCache[k]) geoCache[k] = new THREE.ConeGeometry(r, h, s || 8);
    return geoCache[k];
  }

  function lathe(pts, segs, mat, castShadow) {
    var vecs = [];
    for (var i = 0; i < pts.length; i++) vecs.push(new THREE.Vector2(Math.max(0.001, pts[i][0]), pts[i][1]));
    return makeMesh(new THREE.LatheGeometry(vecs, segs || 12), mat, castShadow, true);
  }

  function extrudeShape(shape, opts, mat, centerZ, castShadow) {
    var o = Object.assign({ depth: 0.05, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.016, bevelSegments: 2, curveSegments: 8 }, opts || {});
    var geo = new THREE.ExtrudeGeometry(shape, o);
    if (centerZ !== false) geo.translate(0, 0, -o.depth * 0.5);
    return makeMesh(geo, mat, castShadow, true);
  }

  function tube(pts, radius, tSegs, rSegs, mat, castShadow) {
    var curve = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
    return makeMesh(new THREE.TubeGeometry(curve, tSegs || 10, radius || 0.03, rSegs || 7, false), mat, castShadow, false);
  }

  function taperedTube(pts, rStart, rEnd, tSegs, rSegs, mat, castShadow) {
    var curve = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
    tSegs = tSegs || 10; rSegs = rSegs || 7;
    var frames = curve.computeFrenetFrames(tSegs, false);
    var pos = [], idx = [];
    for (var i = 0; i <= tSegs; i++) {
      var u = i / tSegs, p = curve.getPointAt(u);
      var r = rStart + (rEnd - rStart) * Math.pow(u, 0.9);
      var N = frames.normals[i], B = frames.binormals[i];
      for (var j = 0; j <= rSegs; j++) {
        var a = (j / rSegs) * Math.PI * 2, s = Math.sin(a), c = -Math.cos(a);
        pos.push(p.x + r * (c * N.x + s * B.x), p.y + r * (c * N.y + s * B.y), p.z + r * (c * N.z + s * B.z));
      }
    }
    var stride = rSegs + 1;
    for (var i2 = 0; i2 < tSegs; i2++) {
      for (var j2 = 0; j2 < rSegs; j2++) {
        var a1 = i2 * stride + j2, b1 = (i2 + 1) * stride + j2, c1 = (i2 + 1) * stride + (j2 + 1), d1 = i2 * stride + (j2 + 1);
        idx.push(a1, b1, d1, b1, c1, d1);
      }
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return makeMesh(geo, mat, castShadow, false);
  }

  function makeCape(wTop, wBot, height, sweep, mat, trimMat) {
    var g = new THREE.Group();
    var segU = 8, segV = 6, pos = [], idx = [];
    for (var iv = 0; iv <= segV; iv++) {
      var v = iv / segV;
      var w = wTop + (wBot - wTop) * Math.pow(v, 0.8);
      var y = -v * height, zBase = -v * v * sweep - 0.08;
      for (var iu = 0; iu <= segU; iu++) {
        var u = iu / segU, s = (u - 0.5) * 2;
        var ripple = Math.sin(u * Math.PI * 4) * 0.03 * v;
        pos.push(s * w * 0.5, y - Math.abs(s) * 0.04 * v, zBase - Math.cos(s * 1.4) * 0.07 + ripple);
      }
    }
    var st = segU + 1;
    for (var iv2 = 0; iv2 < segV; iv2++) {
      for (var iu2 = 0; iu2 < segU; iu2++) {
        var a = iv2 * st + iu2, b = (iv2 + 1) * st + iu2, c = (iv2 + 1) * st + (iu2 + 1), d = iv2 * st + (iu2 + 1);
        idx.push(a, b, d, b, c, d);
      }
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    var capeMat = mat.side === THREE.DoubleSide ? mat : getMat('cape_' + mat.uuid, {
      color: mat.color ? mat.color.getHex() : 0x334155,
      roughness: 0.82, metalness: 0.06, side: THREE.DoubleSide
    });
    g.add(makeMesh(geo, capeMat, true, false));
    if (trimMat) {
      var collar = makeMesh(torusGeo(wTop * 0.55, 0.03, 6, 12, Math.PI), trimMat, false, false);
      collar.rotation.set(Math.PI * 0.5, 0, Math.PI); collar.position.set(0, -0.02, -0.06);
      g.add(collar);
    }
    return g;
  }

  function makeEyes(headGroup, color, y, z, sep, size) {
    var eMat = getBasicMat('eye_' + color, color);
    [-1, 1].forEach(function (s) {
      var e = makeMesh(sphereGeo(size || 0.032, 8, 6), eMat, false, false);
      e.scale.set(1.25, 0.72, 0.6);
      e.position.set(s * (sep || 0.062), y || 0.01, z || 0.148);
      headGroup.add(e);
    });
  }

  function makeSword(len, wid, bladeMat, hiltMat, gemColor) {
    var g = new THREE.Group();
    var s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(wid * 0.62, len * 0.12);
    s.lineTo(wid * 0.48, len * 0.78);
    s.lineTo(0, len);
    s.lineTo(-wid * 0.48, len * 0.78);
    s.lineTo(-wid * 0.62, len * 0.12);
    s.closePath();
    var blade = extrudeShape(s, { depth: 0.028, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.012, bevelSegments: 1, curveSegments: 4 }, bladeMat, true, true);
    blade.position.y = 0.04; g.add(blade);
    var guard = makeMesh(torusGeo(wid * 0.95, 0.026, 6, 10, Math.PI), hiltMat, false, false);
    guard.rotation.z = Math.PI; guard.scale.set(1.15, 0.52, 0.85); guard.position.y = 0.08;
    g.add(guard);
    var grip = lathe([[0.03, -0.18], [0.026, -0.09], [0.034, 0.04]], 8, hiltMat, false);
    g.add(grip);
    var pom = makeMesh(sphereGeo(0.048, 8, 6), gemColor ? getBasicMat('gem_' + gemColor, gemColor) : hiltMat, false, false);
    pom.position.y = -0.2; g.add(pom);
    return g;
  }

  function makeShield(kind, bodyMat, trimMat, emblemMat) {
    var g = new THREE.Group();
    var s = new THREE.Shape();
    if (kind === 'tower') {
      s.moveTo(-0.24, 0.34); s.quadraticCurveTo(0, 0.4, 0.24, 0.34);
      s.lineTo(0.25, -0.18); s.quadraticCurveTo(0.14, -0.36, 0, -0.44);
      s.quadraticCurveTo(-0.14, -0.36, -0.25, -0.18); s.closePath();
    } else if (kind === 'buckler') {
      s.absarc(0, 0, 0.24, 0, Math.PI * 2, false);
    } else {
      s.moveTo(-0.22, 0.28); s.quadraticCurveTo(0, 0.36, 0.22, 0.28);
      s.quadraticCurveTo(0.24, -0.02, 0, -0.34); s.quadraticCurveTo(-0.24, -0.02, -0.22, 0.28);
    }
    g.add(extrudeShape(s, { depth: 0.042, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1, curveSegments: 8 }, bodyMat, true, true));
    var crest = makeMesh(sphereGeo(kind === 'buckler' ? 0.085 : 0.082, 10, 8), emblemMat || trimMat, false, false);
    crest.scale.set(1, 1.15, 0.55); crest.position.z = 0.045; g.add(crest);
    var rim = makeMesh(torusGeo(kind === 'buckler' ? 0.24 : 0.14, 0.02, 6, 14), trimMat, false, false);
    if (kind !== 'buckler') { rim.scale.set(0.95, 1.35, 0.6); rim.position.set(0, 0.02, 0.04); } else { rim.position.z = 0.025; }
    g.add(rim);
    return g;
  }

  function makeWing(span, height, boneMat, memMat, mirror) {
    var g = new THREE.Group();
    var d = mirror ? -1 : 1;
    g.add(taperedTube([[0, 0, 0], [d * span * 0.3, height * 0.48, -0.06], [d * span * 0.68, height * 0.78, -0.14], [d * span, height * 0.52, -0.2]], 0.045, 0.012, 8, 6, boneMat, true));
    var s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(d * span * 0.32, height * 0.5, d * span * 0.7, height * 0.78);
    s.lineTo(d * span, height * 0.52);
    s.quadraticCurveTo(d * span * 0.75, height * 0.22, d * span * 0.68, 0.02);
    s.quadraticCurveTo(d * span * 0.45, height * 0.14, d * span * 0.36, -height * 0.14);
    s.quadraticCurveTo(d * span * 0.18, height * 0.05, 0, 0);
    var mem = extrudeShape(s, { depth: 0.014, bevelEnabled: false, curveSegments: 6 }, memMat, true, false);
    mem.position.z = -0.06; g.add(mem);
    return g;
  }

  function makeHero(opts) {
    var P = sharedPalette();
    var g = new THREE.Group();
    var armor = opts.armor || P.steel;
    var cloth = opts.cloth || armor;
    var trim = opts.trim || P.gold;
    var skin = opts.skin || P.skinWarm;
    var legMat = opts.leg || P.darkJoint;
    var pauldronR = opts.pauldron || 0.135;

    var torso = lathe(opts.robe
      ? [[0.01, 0], [0.34, 0.02], [0.27, 0.24], [0.16, 0.52], [0.23, 0.74], [0.2, 0.88], [0.1, 0.94], [0.01, 0.95]]
      : [[0.01, 0.02], [0.24, 0.06], [0.18, 0.26], [0.14, 0.4], [0.22, 0.58], [0.26, 0.76], [0.19, 0.88], [0.1, 0.93], [0.01, 0.94]],
      14, opts.robe ? cloth : armor, true);
    torso.position.y = opts.robe ? 0.06 : 0.26;
    g.add(torso);

    var sash = makeMesh(torusGeo(opts.robe ? 0.17 : 0.165, 0.036, 7, 14), trim, false, false);
    sash.rotation.x = Math.PI * 0.5; sash.position.y = opts.robe ? 0.58 : 0.6; g.add(sash);

    if (opts.tabard) {
      var ts = new THREE.Shape();
      ts.moveTo(-0.11, 0); ts.lineTo(0.11, 0); ts.lineTo(0.13, -0.34); ts.lineTo(0, -0.44); ts.lineTo(-0.13, -0.34); ts.closePath();
      var tab = extrudeShape(ts, { depth: 0.018, bevelEnabled: false, curveSegments: 4 }, opts.tabard, true, false);
      tab.position.set(0, 0.6, 0.19); g.add(tab);
    }

    if (!opts.robe) {
      [-1, 1].forEach(function (side) {
        g.add(taperedTube([[side * 0.115, 0.34, 0], [side * 0.13, 0.18, 0.02], [side * 0.135, 0.04, 0.01]], 0.088, 0.068, 6, 8, legMat, false));
        var boot = makeMesh(sphereGeo(0.08, 9, 7), opts.boot || armor, false, false);
        boot.scale.set(0.95, 0.58, 1.48); boot.position.set(side * 0.135, 0.045, 0.065);
        g.add(boot);
      });
    }

    [-1, 1].forEach(function (side) {
      var sh = makeMesh(sphereGeo(pauldronR, 10, 8), opts.pauldronMat || armor, true, false);
      sh.scale.set(1.18, 0.86, 1.1); sh.position.set(side * 0.275, 0.96, 0); sh.rotation.z = -side * 0.25;
      g.add(sh);
      var rim = makeMesh(torusGeo(pauldronR * 0.92, 0.02, 6, 12, Math.PI * 1.15), trim, false, false);
      rim.position.set(side * 0.28, 0.94, 0.01); rim.rotation.set(Math.PI * 0.42, 0, side * 0.35);
      g.add(rim);
    });

    var rArm = new THREE.Group(), lArm = new THREE.Group();
    rArm.position.set(-0.27, 0.92, 0); lArm.position.set(0.27, 0.92, 0);
    rArm.add(taperedTube([[0, 0, 0], [-0.07, -0.17, 0.08], [-0.08, -0.28, 0.25]], 0.068, 0.052, 6, 8, opts.armMat || legMat, false));
    lArm.add(taperedTube([[0, 0, 0], [0.07, -0.17, 0.08], [0.08, -0.28, 0.25]], 0.068, 0.052, 6, 8, opts.armMat || legMat, false));
    var rHand = new THREE.Group(); rHand.position.set(-0.08, -0.29, 0.26);
    var lHand = new THREE.Group(); lHand.position.set(0.08, -0.29, 0.26);
    rHand.add(makeMesh(sphereGeo(0.058, 8, 6), opts.glove || trim, false, false));
    lHand.add(makeMesh(sphereGeo(0.058, 8, 6), opts.glove || trim, false, false));
    rArm.add(rHand); lArm.add(lHand);
    g.add(rArm, lArm);

    var headGroup = new THREE.Group();
    headGroup.position.set(0, 1.2, 0.01);
    var headMesh = makeMesh(sphereGeo(0.178, 12, 10), opts.headMat || skin, true, false);
    headMesh.scale.set(0.95, 1.04, 1.0);
    headGroup.add(headMesh);
    g.add(headGroup);

    return { group: g, head: headGroup, rightArm: rArm, leftArm: lArm, rHand: rHand, lHand: lHand };
  }

  function buildChampionModel(unitId) {
    var P = sharedPalette();
    var root = new THREE.Group();
    var weapon = null, cape = null, aura = null;

    if (unitId === 'vanguard') {
      var royal = getMat('royalBlue', { color: 0x2563eb, roughness: 0.72, metalness: 0.08 }, 'cloth', 0x2563eb);
      var h = makeHero({ armor: P.steel, cloth: royal, trim: P.gold, tabard: royal, pauldron: 0.15, glove: P.steel });
      root.add(h.group);
      var helm = lathe([[0.01, 0.21], [0.14, 0.16], [0.195, 0.02], [0.185, -0.14], [0.14, -0.19]], 14, P.steel, true);
      h.head.add(helm);
      var faceSlot = makeMesh(sphereGeo(0.14, 10, 8), P.darkJoint, false, false);
      faceSlot.scale.set(1.05, 0.42, 0.6); faceSlot.position.set(0, 0.01, 0.11); h.head.add(faceSlot);
      makeEyes(h.head, 0x38bdf8, 0.01, 0.192, 0.058, 0.026);
      var crest = makeMesh(torusGeo(0.195, 0.026, 6, 12, Math.PI), P.gold, false, false);
      crest.rotation.y = Math.PI * 0.5; h.head.add(crest);
      h.head.add(taperedTube([[0, 0.21, 0], [0, 0.38, -0.1], [0, 0.28, -0.3], [0, 0.04, -0.4]], 0.072, 0.016, 10, 7, getMat('plumeRed', { color: 0xef4444, roughness: 0.7 }), false));
      var sw = makeSword(0.92, 0.13, P.bladeBright, P.gold, 0x38bdf8);
      sw.rotation.set(0.35, 0, -0.08); h.rHand.add(sw); weapon = h.rightArm;
      var sh = makeShield('kite', royal, P.gold, P.gold);
      sh.position.set(0.06, 0.02, 0.06); sh.rotation.set(-0.08, 0.38, 0.05); h.lHand.add(sh);
      cape = makeCape(0.46, 0.68, 0.9, 0.26, royal, P.gold);
      cape.position.set(0, 1.0, -0.08); root.add(cape);
    } else if (unitId === 'archer') {
      var green = getMat('forestGreen', { color: 0x059669, roughness: 0.78 }, 'cloth', 0x059669);
      var h2 = makeHero({ armor: P.leather, cloth: green, trim: P.gold, skin: P.skinElf, robe: true, pauldron: 0.11, tabard: P.leather });
      root.add(h2.group);
      var cowl = lathe([[0.01, 0.36], [0.1, 0.24], [0.22, 0.06], [0.23, -0.14]], 12, green, true);
      cowl.rotation.x = -0.24; cowl.position.set(0, 0.02, -0.04); h2.head.add(cowl);
      makeEyes(h2.head, 0xa7f3d0, 0.01, 0.165, 0.06, 0.026);
      var bow = new THREE.Group();
      bow.add(taperedTube([[0, -0.52, -0.08], [0, -0.3, 0.16], [0, 0, 0.24], [0, 0.3, 0.16], [0, 0.52, -0.08]], 0.03, 0.03, 14, 7, P.bark, true));
      bow.add(tube([[0, -0.5, -0.08], [0, 0, -0.08], [0, 0.5, -0.08]], 0.008, 4, 5, P.ivory, false));
      var arr = taperedTube([[0, 0, -0.08], [0, 0, 0.54]], 0.014, 0.004, 4, 6, getBasicMat('arrGlow', 0xfef08a), false);
      bow.add(arr); bow.rotation.set(0.06, 0.14, 0.08);
      h2.lHand.add(bow); weapon = h2.leftArm;
      var quiv = lathe([[0.05, 0], [0.065, 0.44], [0.072, 0.48]], 8, P.leather, false);
      quiv.position.set(-0.14, 0.72, -0.22); quiv.rotation.set(0.25, 0, -0.45); root.add(quiv);
      cape = makeCape(0.4, 0.62, 0.84, 0.3, green, P.gold); cape.position.set(0, 1.0, -0.09); root.add(cape);
    } else if (unitId === 'imp') {
      var impSkin = getMat('impSkin', { color: 0xe11d48, roughness: 0.56, emissive: 0x7f1d1d, emissiveIntensity: 0.35 });
      var h3 = makeHero({ armor: impSkin, cloth: P.darkIron, trim: P.gold, skin: impSkin, headMat: impSkin, pauldron: 0.09, leg: impSkin, boot: P.darkJoint });
      h3.group.scale.set(0.96, 0.88, 0.96); h3.group.rotation.x = 0.12; root.add(h3.group);
      makeEyes(h3.head, 0xfef08a, 0.02, 0.165, 0.068, 0.036);
      [-1, 1].forEach(function (side) {
        h3.head.add(taperedTube([[side * 0.1, 0.12, 0.02], [side * 0.24, 0.3, -0.04], [side * 0.28, 0.46, -0.18]], 0.048, 0.01, 8, 6, P.darkJoint, false));
        var w = makeWing(0.54, 0.46, impSkin, P.magma, side < 0);
        w.position.set(side * 0.1, 0.84, -0.14); root.add(w);
      });
      root.add(taperedTube([[0, 0.34, -0.1], [0.18, 0.22, -0.34], [0.34, 0.42, -0.46], [0.24, 0.64, -0.4]], 0.042, 0.014, 10, 6, impSkin, false));
      var fireGrp = new THREE.Group();
      fireGrp.add(makeMesh(sphereGeo(0.14, 10, 8), getBasicMat('impCore', 0xfef08a), false, false));
      var spr = new THREE.Sprite(getGlowMat('glowOrange', 0xf97316, 0.92)); spr.scale.set(0.75, 0.75, 1);
      fireGrp.add(spr); fireGrp.position.set(0, 0.12, 0.08);
      h3.rHand.add(fireGrp); weapon = h3.rightArm; aura = spr;
    } else if (unitId === 'assassin') {
      var purple = getMat('shadowPurple', { color: 0x5b21b6, roughness: 0.72 }, 'cloth', 0x5b21b6);
      var cyan = getBasicMat('cyanNeon', 0x38bdf8);
      var h4 = makeHero({ armor: P.obsidian, cloth: purple, trim: cyan, headMat: P.obsidian, pauldron: 0.115, glove: P.obsidian });
      h4.group.rotation.x = 0.16; root.add(h4.group);
      var hood = lathe([[0.01, 0.28], [0.13, 0.2], [0.21, 0.04], [0.22, -0.14]], 12, purple, true);
      hood.rotation.x = -0.18; h4.head.add(hood);
      makeEyes(h4.head, 0x38bdf8, 0.015, 0.165, 0.062, 0.032);
      var dMat = getMat('daggerViolet', { color: 0xc4b5fd, metalness: 0.9, roughness: 0.16, emissive: 0x7c3aed, emissiveIntensity: 0.4 });
      var d1 = makeSword(0.56, 0.095, dMat, P.gold, 0x38bdf8); d1.rotation.set(0.58, -0.25, 0.18); h4.rHand.add(d1);
      var d2 = makeSword(0.56, 0.095, dMat, P.gold, 0x38bdf8); d2.rotation.set(0.58, 0.25, -0.18); h4.lHand.add(d2);
      weapon = h4.rightArm;
      cape = makeCape(0.4, 0.66, 0.92, 0.4, purple, cyan); cape.position.set(0, 1.0, -0.1); root.add(cape);
    } else if (unitId === 'treant') {
      var leaf = getMat('leafRich', { color: 0x16a34a, roughness: 0.72 });
      var gGlow = getBasicMat('emeraldGlow', 0x86efac);
      [-1, 0, 1].forEach(function (i) {
        root.add(taperedTube([[i * 0.16, 0.28, 0], [i * 0.26, 0.1, i === 0 ? 0.2 : -0.12], [i * 0.36, 0.02, i === 0 ? 0.34 : -0.2]], 0.13, 0.045, 7, 7, P.bark, true));
      });
      root.add(lathe([[0.01, 0.04], [0.32, 0.08], [0.24, 0.36], [0.22, 0.64], [0.34, 0.92], [0.28, 1.2], [0.18, 1.38], [0.01, 1.42]], 12, P.bark, true));
      var core = makeMesh(sphereGeo(0.125, 10, 8), gGlow, false, false); core.position.set(0, 0.82, 0.25); root.add(core);
      aura = new THREE.Sprite(getGlowMat('glowGreen', 0x4ade80, 0.65)); aura.scale.set(0.9, 0.9, 1); aura.position.set(0, 0.82, 0.28); root.add(aura);
      var lArm = new THREE.Group();
      [-1, 1].forEach(function (side) {
        root.add(taperedTube([[side * 0.18, 1.22, 0], [side * 0.38, 1.54, -0.05], [side * 0.54, 1.82, 0.06]], 0.072, 0.02, 8, 6, P.bark, false));
        var arm = taperedTube([[side * 0.3, 0.98, 0.02], [side * 0.48, 0.72, 0.18], [side * 0.44, 0.42, 0.3]], 0.12, 0.095, 7, 7, P.bark, true);
        if (side < 0) lArm.add(arm); else root.add(arm);
        var f = makeMesh(sphereGeo(0.25, 10, 8), leaf, true, false); f.scale.set(1.2, 0.78, 1.05); f.position.set(side * 0.38, 1.62, 0); root.add(f);
        var eye = makeMesh(sphereGeo(0.042, 8, 6), gGlow, false, false); eye.position.set(side * 0.1, 1.15, 0.25); root.add(eye);
      });
      var topLeaf = makeMesh(sphereGeo(0.28, 10, 8), leaf, true, false); topLeaf.scale.set(1.25, 0.72, 1.05); topLeaf.position.set(0, 1.54, -0.02); root.add(topLeaf);
      root.add(lArm); weapon = lArm;
    } else if (unitId === 'pyromancer') {
      var crimson = getMat('pyroCrimson', { color: 0xdc2626, roughness: 0.7 }, 'cloth', 0xdc2626);
      var h6 = makeHero({ armor: crimson, cloth: crimson, trim: P.gold, robe: true, pauldron: 0.135 });
      root.add(h6.group);
      makeEyes(h6.head, 0xfde047, 0.015, 0.168, 0.06, 0.028);
      for (var ti = -2; ti <= 2; ti++) {
        h6.head.add(taperedTube([[ti * 0.07, 0.12, 0.08], [ti * 0.09, 0.34 + (2 - Math.abs(ti)) * 0.06, 0.02]], 0.032, 0.008, 6, 6, P.gold, false));
      }
      var st = new THREE.Group();
      st.add(taperedTube([[0, -0.68, 0], [0.02, 0.1, 0.04], [0, 0.78, 0.04]], 0.032, 0.026, 8, 7, P.darkIron, false));
      st.add(lathe([[0.01, 0.72], [0.12, 0.78], [0.15, 0.9], [0.08, 0.92]], 10, P.gold, false));
      var fl = makeMesh(coneGeo(0.11, 0.34, 8), getBasicMat('flameO', 0xf97316), false, false); fl.position.set(0, 1.04, 0.04); st.add(fl);
      var fg = new THREE.Sprite(getGlowMat('glowYellow', 0xfde047, 0.92)); fg.scale.set(0.75, 0.75, 1); fg.position.set(0, 1.04, 0.04); st.add(fg);
      h6.rHand.add(st); weapon = h6.rightArm; aura = fg;
      cape = makeCape(0.42, 0.68, 0.92, 0.3, P.magma, P.gold); cape.position.set(0, 1.0, -0.1); root.add(cape);
    } else if (unitId === 'paladin') {
      var h7 = makeHero({ armor: P.ivory, cloth: P.ivory, trim: P.gold, pauldron: 0.175, pauldronMat: P.gold, glove: P.gold });
      root.add(h7.group);
      var pHelm = lathe([[0.01, 0.24], [0.15, 0.16], [0.195, 0.02], [0.175, -0.16]], 12, P.gold, true);
      h7.head.add(pHelm);
      makeEyes(h7.head, 0xfef08a, 0.01, 0.185, 0.06, 0.028);
      var halo = makeMesh(torusGeo(0.32, 0.026, 7, 20), getMat('haloGold', { color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.85, metalness: 0.85, roughness: 0.18 }), false, false);
      halo.position.set(0, 1.38, -0.14); root.add(halo); aura = halo;
      var ham = new THREE.Group();
      ham.add(lathe([[0.032, -0.25], [0.028, 0.65], [0.04, 0.92]], 8, P.gold, false));
      var hh = makeMesh(new THREE.CylinderGeometry(0.15, 0.15, 0.42, 10), P.steel, true, false);
      hh.rotation.z = Math.PI * 0.5; hh.position.y = 0.92; ham.add(hh);
      [-1, 1].forEach(function (s) {
        var cap = makeMesh(sphereGeo(0.155, 8, 6), P.gold, false, false);
        cap.scale.set(0.55, 1, 1); cap.position.set(s * 0.21, 0.92, 0); ham.add(cap);
      });
      ham.rotation.set(0.22, 0.05, -0.06); h7.rHand.add(ham); weapon = h7.rightArm;
      var pSh = makeShield('tower', P.ivory, P.gold, P.gold); pSh.position.set(0.06, 0.02, 0.06); pSh.rotation.y = 0.35; h7.lHand.add(pSh);
      cape = makeCape(0.5, 0.76, 0.98, 0.28, P.ivory, P.gold); cape.position.set(0, 1.02, -0.1); root.add(cape);
    } else if (unitId === 'shadow_mage') {
      var voidM = getMat('voidCloth', { color: 0x4c1d95, roughness: 0.74 }, 'cloth', 0x4c1d95);
      var h8 = makeHero({ armor: P.obsidian, cloth: voidM, trim: getBasicMat('magTrim', 0xe879f9), headMat: P.darkJoint, robe: true, pauldron: 0.14 });
      root.add(h8.group);
      var hood8 = lathe([[0.01, 0.38], [0.12, 0.26], [0.22, 0.06], [0.23, -0.14]], 12, voidM, true);
      hood8.rotation.x = -0.16; h8.head.add(hood8);
      makeEyes(h8.head, 0xe879f9, 0.015, 0.158, 0.06, 0.032);
      [-1, 1].forEach(function (s) {
        root.add(taperedTube([[s * 0.2, 1.02, -0.04], [s * 0.36, 1.32, -0.12], [s * 0.32, 1.56, -0.16]], 0.058, 0.012, 7, 6, P.obsidian, false));
      });
      var orb = new THREE.Group();
      orb.add(makeMesh(sphereGeo(0.14, 10, 8), getBasicMat('vCore', 0x1e1b4b), false, false));
      var r1 = makeMesh(torusGeo(0.24, 0.018, 6, 18), getBasicMat('vr1', 0xc084fc), false, false);
      var r2 = makeMesh(torusGeo(0.29, 0.014, 6, 18), getBasicMat('vr2', 0xf472b6), false, false); r2.rotation.set(0.9, 0.5, 0);
      var vg = new THREE.Sprite(getGlowMat('glowVoid', 0xa855f7, 0.9)); vg.scale.set(0.85, 0.85, 1);
      orb.add(r1, r2, vg); orb.position.set(0, 0.18, 0.08);
      h8.rHand.add(orb); weapon = h8.rightArm; aura = r1;
      cape = makeCape(0.44, 0.72, 0.96, 0.34, voidM, getBasicMat('magTrim2', 0xc084fc)); cape.position.set(0, 1.0, -0.1); root.add(cape);
    } else if (unitId === 'fire_ranger') {
      var draco = getMat('dracoArmor', { color: 0xb45309, metalness: 0.72, roughness: 0.28 }, 'magma');
      var h9 = makeHero({ armor: draco, cloth: P.darkJoint, trim: P.gold, pauldron: 0.145, glove: P.gold });
      root.add(h9.group);
      var dh = lathe([[0.01, 0.24], [0.15, 0.16], [0.185, 0.02], [0.16, -0.14]], 12, draco, true);
      h9.head.add(dh); makeEyes(h9.head, 0xfef08a, 0.015, 0.175, 0.058, 0.028);
      [-1, 1].forEach(function (s) {
        h9.head.add(taperedTube([[s * 0.12, 0.14, 0], [s * 0.28, 0.34, -0.06], [s * 0.3, 0.5, -0.2]], 0.04, 0.008, 8, 6, P.gold, false));
      });
      var xb = new THREE.Group();
      xb.add(taperedTube([[0, 0, -0.16], [0, 0, 0.38]], 0.045, 0.032, 6, 7, P.gold, true));
      xb.add(taperedTube([[-0.44, 0, 0.1], [-0.2, 0, 0.36], [0, 0, 0.4], [0.2, 0, 0.36], [0.44, 0, 0.1]], 0.026, 0.026, 12, 6, P.magma, false));
      xb.add(taperedTube([[0, 0.045, -0.02], [0, 0.045, 0.62]], 0.018, 0.005, 4, 6, getBasicMat('boltY', 0xfef08a), false));
      h9.rHand.add(xb); weapon = h9.rightArm;
      cape = makeCape(0.44, 0.68, 0.88, 0.3, getMat('redCap', { color: 0xdc2626, roughness: 0.72 }), P.gold); cape.position.set(0, 1.0, -0.08); root.add(cape);
    } else if (unitId === 'sylvan_queen') {
      var qGown = getMat('queenGown', { color: 0x059669, roughness: 0.58, metalness: 0.16 }, 'cloth', 0x059669);
      var fMem = getMat('fairyWing', { color: 0x6ee7b7, emissive: 0x10b981, emissiveIntensity: 0.55, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
      var h10 = makeHero({ armor: P.ivory, cloth: qGown, trim: P.gold, skin: P.skinElf, robe: true, pauldron: 0.115 });
      root.add(h10.group);
      makeEyes(h10.head, 0xfde68a, 0.015, 0.17, 0.06, 0.028);
      [-1, 1].forEach(function (s) {
        h10.head.add(taperedTube([[s * 0.1, 0.14, 0], [s * 0.28, 0.42, -0.04], [s * 0.36, 0.68, 0.05]], 0.028, 0.007, 8, 6, P.gold, false));
        var fw = makeWing(0.64, 0.6, P.gold, fMem, s < 0); fw.position.set(s * 0.08, 0.88, -0.16); root.add(fw);
      });
      var qg = makeMesh(sphereGeo(0.062, 10, 8), getBasicMat('qGem', 0xfde68a), false, false); qg.position.set(0, 0.42, 0.02); h10.head.add(qg);
      var ls = new THREE.Group();
      ls.add(taperedTube([[0, -0.68, 0], [0.03, 0.12, 0.04], [0, 0.82, 0.04]], 0.028, 0.022, 8, 7, P.gold, false));
      for (var pi = 0; pi < 5; pi++) {
        var a = (pi / 5) * Math.PI * 2;
        var pet = makeMesh(sphereGeo(0.095, 8, 6), P.ivory, false, false);
        pet.scale.set(0.55, 1.35, 0.35); pet.position.set(Math.cos(a) * 0.085, 0.9, 0.04 + Math.sin(a) * 0.085);
        pet.rotation.set(0.45, -a, 0); ls.add(pet);
      }
      var lg = new THREE.Sprite(getGlowMat('glowSyl', 0x6ee7b7, 0.9)); lg.scale.set(0.78, 0.78, 1); lg.position.set(0, 0.96, 0.04); ls.add(lg);
      h10.rHand.add(ls); weapon = h10.rightArm; aura = lg;
      cape = makeCape(0.46, 0.76, 0.96, 0.32, P.ivory, P.gold); cape.position.set(0, 1.0, -0.1); root.add(cape);
    } else if (unitId === 'goblin_raider') {
      var gob = getMat('gobSkin', { color: 0x84cc16, roughness: 0.72 });
      var hg = makeHero({ armor: P.leather, cloth: P.leather, trim: P.bronze, skin: gob, headMat: gob, pauldron: 0.1 });
      hg.group.scale.set(1.0, 0.84, 1.0); hg.group.rotation.x = 0.2; root.add(hg.group);
      makeEyes(hg.head, 0xfef08a, 0.015, 0.165, 0.068, 0.036);
      [-1, 1].forEach(function (s) {
        hg.head.add(taperedTube([[s * 0.14, 0.04, 0], [s * 0.36, 0.14, -0.06]], 0.046, 0.008, 5, 6, gob, false));
      });
      var cl = makeSword(0.62, 0.16, P.darkIron, P.leather, 0xf59e0b); cl.rotation.set(0.4, 0, -0.1); hg.rHand.add(cl); weapon = hg.rightArm;
      var bk = makeShield('buckler', P.leather, P.darkIron, P.bronze); hg.lHand.add(bk);
    } else if (unitId === 'skeleton_knight') {
      var hs = makeHero({ armor: P.darkIron, cloth: P.obsidian, trim: P.bone, headMat: P.bone, pauldron: 0.14 });
      root.add(hs.group); makeEyes(hs.head, 0xf43f5e, 0.015, 0.165, 0.062, 0.034);
      var sks = makeSword(0.9, 0.125, P.darkIron, P.bone, 0xf43f5e); sks.rotation.set(0.36, 0, -0.1); hs.rHand.add(sks); weapon = hs.rightArm;
      var ts = makeShield('tower', P.darkIron, P.bone, getBasicMat('skEm', 0xf43f5e)); ts.rotation.y = 0.32; hs.lHand.add(ts);
      cape = makeCape(0.42, 0.64, 0.88, 0.26, P.obsidian, P.bone); cape.position.set(0, 1.0, -0.1); root.add(cape);
    } else if (unitId === 'shadow_archer') {
      var indigo = getMat('saIndigo', { color: 0x4338ca, roughness: 0.76 }, 'cloth', 0x4338ca);
      var hsa = makeHero({ armor: P.darkIron, cloth: indigo, trim: getBasicMat('redTrim', 0xf43f5e), headMat: P.darkJoint, robe: true, pauldron: 0.12 });
      root.add(hsa.group);
      var shd = lathe([[0.01, 0.34], [0.12, 0.22], [0.21, 0.04], [0.22, -0.14]], 12, indigo, true); shd.rotation.x = -0.2; hsa.head.add(shd);
      makeEyes(hsa.head, 0xf43f5e, 0.015, 0.16, 0.06, 0.03);
      var sb = new THREE.Group();
      sb.add(taperedTube([[0, -0.52, -0.08], [0, -0.28, 0.16], [0, 0, 0.24], [0, 0.28, 0.16], [0, 0.52, -0.08]], 0.028, 0.024, 12, 6, P.obsidian, false));
      sb.add(tube([[0, -0.5, -0.08], [0, 0, -0.08], [0, 0.5, -0.08]], 0.008, 4, 5, getBasicMat('saStr', 0xf43f5e), false));
      hsa.lHand.add(sb); weapon = hsa.leftArm;
      cape = makeCape(0.4, 0.62, 0.86, 0.3, indigo, getBasicMat('redTrim2', 0xf43f5e)); cape.position.set(0, 1.0, -0.1); root.add(cape);
    } else if (unitId === 'obsidian_golem') {
      var rock = getMat('golemRock', { color: 0x3b2f5c, metalness: 0.34, roughness: 0.48 }, 'obsidian');
      var fis = getBasicMat('golemCore', 0xc084fc);
      var torsoG = makeMesh(sphereGeo(0.42, 12, 10), rock, true, true); torsoG.scale.set(1.18, 1.12, 0.88); torsoG.position.set(0, 0.88, 0); root.add(torsoG);
      var coreG = makeMesh(sphereGeo(0.15, 10, 8), fis, false, false); coreG.position.set(0, 0.9, 0.32); root.add(coreG);
      var hdG = makeMesh(sphereGeo(0.2, 10, 8), rock, true, false); hdG.position.set(0, 1.38, 0.06); root.add(hdG);
      makeEyes(hdG, 0xe879f9, 0.02, 0.18, 0.075, 0.036);
      var armGrp = new THREE.Group();
      [-1, 1].forEach(function (side) {
        var lg = makeMesh(sphereGeo(0.17, 10, 8), rock, true, false); lg.scale.set(0.95, 1.45, 0.95); lg.position.set(side * 0.22, 0.24, 0); root.add(lg);
        var shG = makeMesh(sphereGeo(0.27, 10, 8), rock, true, false); shG.position.set(side * 0.46, 1.08, 0); root.add(shG);
        var aG = taperedTube([[side * 0.46, 0.96, 0], [side * 0.56, 0.64, 0.14], [side * 0.5, 0.36, 0.28]], 0.16, 0.13, 7, 8, rock, true);
        var fst = makeMesh(sphereGeo(0.2, 9, 7), rock, false, false); fst.position.set(side * 0.5, 0.32, 0.34);
        if (side < 0) { armGrp.add(aG, fst); } else { root.add(aG, fst); }
      });
      root.add(armGrp); weapon = armGrp;
      aura = new THREE.Sprite(getGlowMat('glowGolem', 0xa855f7, 0.78)); aura.scale.set(0.95, 0.95, 1); aura.position.set(0, 0.9, 0.36); root.add(aura);
    } else if (unitId === 'dragon_boss') {
      var dScale = getMat('dScale', { color: 0x3b1d2e, metalness: 0.48, roughness: 0.34 }, 'obsidian');
      var dBody = taperedTube([[0, 0.26, -0.58], [0, 0.42, -0.22], [0, 0.82, 0.04], [0, 1.24, 0.18], [0, 1.52, 0.36]], 0.14, 0.28, 12, 9, dScale, true);
      root.add(dBody);
      var chest = makeMesh(sphereGeo(0.35, 12, 10), P.magma, false, false); chest.scale.set(0.98, 1.15, 0.92); chest.position.set(0, 0.88, 0.2); root.add(chest);
      root.add(taperedTube([[0, 0.32, -0.38], [-0.28, 0.18, -0.74], [-0.62, 0.24, -0.92], [-0.88, 0.46, -0.78]], 0.16, 0.03, 12, 7, dScale, true));
      var dHead = makeMesh(sphereGeo(0.24, 12, 10), dScale, true, false); dHead.scale.set(0.92, 0.84, 1.5); dHead.position.set(0, 1.56, 0.48); root.add(dHead);
      makeEyes(dHead, 0xfef08a, 0.05, 0.14, 0.125, 0.038);
      var jaw = makeMesh(coneGeo(0.11, 0.28, 8), P.magma, false, false); jaw.rotation.x = Math.PI * 0.55; jaw.position.set(0, 1.44, 0.68); root.add(jaw);
      [-1, 1].forEach(function (s) {
        root.add(taperedTube([[s * 0.14, 1.7, 0.4], [s * 0.28, 1.98, 0.16], [s * 0.36, 2.2, -0.1]], 0.054, 0.012, 8, 6, P.gold, false));
        var dw = makeWing(1.18, 0.95, dScale, P.magma, s < 0); dw.position.set(s * 0.18, 1.14, -0.06); dw.rotation.y = s * -0.16; root.add(dw);
        root.add(taperedTube([[s * 0.26, 0.4, 0.1], [s * 0.36, 0.14, 0.2], [s * 0.34, 0.04, 0.34]], 0.1, 0.06, 6, 7, dScale, false));
      });
      for (var si = 0; si < 4; si++) {
        var sp = makeMesh(coneGeo(0.048, 0.2, 6), P.gold, false, false);
        sp.position.set(0, 1.38 - si * 0.22, 0.04 - si * 0.15); sp.rotation.x = -0.65; root.add(sp);
      }
      aura = new THREE.Sprite(getGlowMat('glowBoss', 0xf97316, 0.78)); aura.scale.set(1.3, 1.3, 1); aura.position.set(0, 1.46, 0.72); root.add(aura);
      weapon = jaw;
    }

    return { root: root, weapon: weapon, cape: cape, aura: aura };
  }

  function makePedestal(starTier, team, scaleMul) {
    var P = sharedPalette();
    var g = new THREE.Group();
    var r = scaleMul || 1.0;
    var key = 'ped_' + r.toFixed(2);
    if (!geoCache[key]) {
      var pts = [
        [0.01, 0], [0.55 * r, 0], [0.57 * r, 0.04], [0.51 * r, 0.09],
        [0.45 * r, 0.13], [0.47 * r, 0.17], [0.42 * r, 0.21], [0.01, 0.22]
      ].map(function (p) { return new THREE.Vector2(p[0], p[1]); });
      geoCache[key] = new THREE.LatheGeometry(pts, 20);
    }
    var baseMat = starTier === 3 ? P.gold : (starTier === 2 ? P.silver : P.bronze);
    g.add(makeMesh(geoCache[key], baseMat, true, true));

    var rimColor = team === 'enemy' ? 0xf43f5e : 0x10b981;
    var rimMat = getMat('rim_' + team + '_' + starTier, {
      color: rimColor, emissive: rimColor, emissiveIntensity: starTier >= 3 ? 0.9 : 0.45, roughness: 0.25, metalness: 0.35
    });
    var teamRing = makeMesh(torusGeo(0.55 * r, 0.025, 6, 22), rimMat, false, false);
    teamRing.rotation.x = Math.PI * 0.5; teamRing.position.y = 0.055; g.add(teamRing);

    var runeRing = null;
    if (starTier >= 2) {
      var runeAsset = resolveAsset('runeRing');
      var rKey = 'rune_' + team + '_' + starTier;
      if (!matCache[rKey]) {
        matCache[rKey] = new THREE.MeshBasicMaterial({
          color: starTier === 3 ? 0xfde047 : (team === 'enemy' ? 0xc084fc : 0x38bdf8),
          map: runeAsset ? runeAsset.map : undefined,
          transparent: true, opacity: starTier === 3 ? 0.8 : 0.36,
          blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
        });
      }
      if (!geoCache.runePlane) geoCache.runePlane = new THREE.PlaneGeometry(1.44, 1.44);
      runeRing = makeMesh(geoCache.runePlane, matCache[rKey], false, false);
      runeRing.scale.setScalar(r); runeRing.rotation.x = -Math.PI * 0.5; runeRing.position.y = 0.018;
      g.add(runeRing);
    }

    return { group: g, topY: 0.22, ring: teamRing, runeRing: runeRing };
  }

  function buildUnitMesh(unitId, options) {
    var opts = options || {};
    var starTier = Math.max(1, Math.min(3, opts.star || 1));
    var team = opts.team === 'enemy' ? 'enemy' : 'player';
    var def = UNIT_DEFS[unitId] || UNIT_DEFS.vanguard;

    var group = new THREE.Group();
    group.name = 'unit_' + unitId;
    var scaleMul = (def.scale || 1.0) * (starTier === 3 ? 1.12 : (starTier === 2 ? 1.05 : 1.0));
    var ped = makePedestal(starTier, team, Math.max(0.92, Math.min(1.26, def.scale || 1.0)));
    group.add(ped.group);

    var body = new THREE.Group();
    body.position.y = ped.topY;
    var built = buildChampionModel(unitId);
    body.add(built.root);
    body.scale.setScalar(scaleMul);
    if (team === 'player') body.rotation.y = Math.PI;
    group.add(body);

    var state = 'idle', stateTime = 0, baseBodyY = ped.topY;
    var baseWeaponRotX = built.weapon ? built.weapon.rotation.x : 0;

    function setState(next) {
      if (state === next) return;
      state = next || 'idle'; stateTime = 0;
    }

    function update(t, dt) {
      var step = Math.min(dt || 0.016, 0.05);
      stateTime += step;
      if (ped.runeRing) ped.runeRing.rotation.z += step * (starTier === 3 ? 0.9 : 0.35);
      if (state === 'idle') {
        body.position.y = baseBodyY + Math.sin(t * 2.4 + scaleMul * 3) * 0.022;
        body.rotation.x = 0; body.rotation.z = 0;
        if (built.cape) built.cape.rotation.x = 0.05 + Math.sin(t * 2.1) * 0.04;
        if (built.weapon) built.weapon.rotation.x = baseWeaponRotX + Math.sin(t * 2.4) * 0.035;
      } else if (state === 'move') {
        body.position.y = baseBodyY + Math.abs(Math.sin(t * 10)) * 0.075;
        body.rotation.x = 0.12; body.rotation.z = Math.sin(t * 10) * 0.05;
        if (built.cape) built.cape.rotation.x = 0.22 + Math.sin(t * 10) * 0.06;
      } else if (state === 'attack') {
        var swing = Math.sin(Math.min(1, stateTime * 5.2) * Math.PI);
        body.position.y = baseBodyY + swing * 0.05; body.rotation.x = swing * 0.2;
        if (built.weapon) built.weapon.rotation.x = baseWeaponRotX - swing * 0.9;
        if (stateTime > 0.34) setState('idle');
      } else if (state === 'cast') {
        var pulse = Math.sin(Math.min(1, stateTime * 3.0) * Math.PI);
        body.position.y = baseBodyY + pulse * 0.16; body.rotation.x = -pulse * 0.1;
        if (stateTime > 0.5) setState('idle');
      } else if (state === 'hit') {
        var recoil = Math.max(0, 1 - stateTime * 4.5);
        body.rotation.x = -recoil * 0.26; body.position.y = baseBodyY + recoil * 0.04;
        if (stateTime > 0.22) setState('idle');
      } else if (state === 'dead') {
        var fall = Math.min(1, stateTime * 2.6);
        body.rotation.x = -fall * Math.PI * 0.48; body.position.y = baseBodyY * (1 - fall * 0.65);
        group.scale.setScalar(Math.max(0.01, 1 - Math.max(0, stateTime - 0.45) * 1.45));
      } else if (state === 'victory') {
        body.position.y = baseBodyY + Math.abs(Math.sin(t * 5.5)) * 0.15; body.rotation.z = Math.sin(t * 4) * 0.05;
      }
      if (built.aura && built.aura.isMesh) built.aura.rotation.y += step * 1.4;
    }

    return {
      group: group, body: body, weapon: built.weapon, cape: built.cape,
      aura: built.aura, pedestal: ped.group, ring: ped.ring, starTier: starTier,
      setState: setState, update: update
    };
  }

  function makeOctagonShape(r) {
    var s = new THREE.Shape();
    for (var i = 0; i < 8; i++) {
      var a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r); else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    s.closePath(); return s;
  }

  function makeRoundedRectShape(w, h, r) {
    var s = new THREE.Shape(), hw = w * 0.5, hh = h * 0.5;
    s.moveTo(-hw + r, -hh); s.lineTo(hw - r, -hh); s.quadraticCurveTo(hw, -hh, hw, -hh + r);
    s.lineTo(hw, hh - r); s.quadraticCurveTo(hw, hh, hw - r, hh);
    s.lineTo(-hw + r, hh); s.quadraticCurveTo(-hw, hh, -hw, hh - r);
    s.lineTo(-hw, -hh + r); s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
    return s;
  }

  function buildBrazier(x, z, brassMat, obsidianMat, withLight) {
    var g = new THREE.Group(); g.position.set(x, 0, z);
    g.add(lathe([
      [0.01, -0.35], [0.46, -0.35], [0.4, -0.22], [0.2, -0.05],
      [0.15, 0.35], [0.22, 0.65], [0.42, 0.85], [0.46, 0.94], [0.34, 0.96], [0.01, 0.78]
    ], 14, obsidianMat, true));
    var trim = makeMesh(torusGeo(0.44, 0.036, 6, 18), brassMat, false, false);
    trim.rotation.x = Math.PI * 0.5; trim.position.y = 0.93; g.add(trim);
    var flame = makeMesh(coneGeo(0.2, 0.56, 8), getBasicMat('brFlame', 0xf97316, 0.92), false, false);
    flame.position.y = 1.16; g.add(flame);
    var inner = makeMesh(coneGeo(0.11, 0.36, 8), getBasicMat('brInner', 0xfef08a), false, false);
    inner.position.y = 1.08; g.add(inner);
    var glow = new THREE.Sprite(getGlowMat('brGlow', 0xf59e0b, 0.8));
    glow.scale.set(1.5, 1.5, 1); glow.position.y = 1.24; g.add(glow);
    var light = null;
    if (withLight) {
      light = new THREE.PointLight(0xffaa55, 1.25, 14, 1.6);
      light.castShadow = false; light.position.set(0, 1.5, 0); g.add(light);
    }
    return { group: g, flame: flame, innerFlame: inner, glow: glow, light: light };
  }

  function buildArena(scene, cols, rows, tileSize) {
    cols = cols || 5; rows = rows || 6; tileSize = tileSize || 1.45;
    var group = new THREE.Group(); group.name = 'mac_arena';

    var woodMat = getMat('arenaWood', { color: 0x4a2e1d, roughness: 0.54, metalness: 0.08 }, 'woodWalnut');
    var brassMat = getMat('arenaBrass', { color: 0xe3b450, roughness: 0.28, metalness: 0.85 }, 'brass');
    var marbleMat = getMat('arenaMarble', { color: 0xf0e6d2, roughness: 0.38, metalness: 0.06 }, 'marbleLight');
    var slateMat = getMat('arenaSlate', { color: 0x3b4458, roughness: 0.44, metalness: 0.14 }, 'slateDark');
    var floorMat = getMat('arenaFloor', { color: 0x252a38, roughness: 0.86, metalness: 0.06 }, 'stoneFloor');
    var obsMat = getMat('arenaObs', { color: 0x2b243f, roughness: 0.34, metalness: 0.32 }, 'obsidian');

    group.add(lathe([[0.01, -0.92], [18, -0.92], [18, -0.82], [9.5, -0.78], [8.8, -0.62], [0.01, -0.62]], 28, floorMat, false));

    var boardW = cols * tileSize, boardH = rows * tileSize;
    var octRadius = Math.max(boardW, boardH) * 0.72 + 1.25;
    var plinth = extrudeShape(makeOctagonShape(octRadius), { depth: 0.44, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.14, bevelSegments: 2, curveSegments: 4 }, woodMat, false, true);
    plinth.rotation.x = Math.PI * 0.5; plinth.position.y = -0.14; group.add(plinth);

    var brassTrim = makeMesh(torusGeo(octRadius * 0.94, 0.065, 6, 8), brassMat, false, false);
    brassTrim.rotation.set(Math.PI * 0.5, 0, Math.PI / 8); brassTrim.position.y = -0.12; group.add(brassTrim);

    var innerBezel = extrudeShape(makeRoundedRectShape(boardW + 0.56, boardH + 0.56, 0.24), { depth: 0.14, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.04, bevelSegments: 1, curveSegments: 6 }, brassMat, false, false);
    innerBezel.rotation.x = Math.PI * 0.5; innerBezel.position.y = -0.02; group.add(innerBezel);

    var tileGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(tileSize * 0.93, tileSize * 0.93, 0.09), { depth: 0.08, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 1, curveSegments: 5 });
    var hlGeo = new THREE.PlaneGeometry(tileSize * 0.9, tileSize * 0.9);
    var boardTiles = [];
    for (var r = 0; r < rows; r++) {
      boardTiles[r] = [];
      for (var c = 0; c < cols; c++) {
        var x = (c - (cols - 1) * 0.5) * tileSize, z = (r - (rows - 1) * 0.5) * tileSize;
        var tMesh = makeMesh(tileGeo, (r + c) % 2 === 0 ? marbleMat : slateMat, false, true);
        tMesh.rotation.x = Math.PI * 0.5; tMesh.position.set(x, -0.02, z);
        tMesh.userData = { kind: 'board', row: r, col: c }; group.add(tMesh);
        var hl = makeMesh(hlGeo, new THREE.MeshBasicMaterial({ color: r >= Math.floor(rows / 2) ? 0x10b981 : 0xef4444, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false }), false, false);
        hl.rotation.x = -Math.PI * 0.5; hl.position.set(x, 0.016, z); group.add(hl);
        boardTiles[r][c] = { mesh: tMesh, center: new THREE.Vector3(x, 0.0, z), highlightMesh: hl, row: r, col: c };
      }
    }

    var benchCount = 6, benchSpacing = tileSize * 0.96;
    var benchZ = ((rows - 1) * 0.5) * tileSize + tileSize * 1.38;
    var benchTray = extrudeShape(makeRoundedRectShape(benchCount * benchSpacing + 0.55, tileSize * 1.05, 0.22), { depth: 0.16, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.04, bevelSegments: 1, curveSegments: 6 }, woodMat, false, false);
    benchTray.rotation.x = Math.PI * 0.5; benchTray.position.set(0, -0.04, benchZ); group.add(benchTray);

    var bTileGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(benchSpacing * 0.88, tileSize * 0.78, 0.12), { depth: 0.08, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 1, curveSegments: 5 });
    var bHlGeo = new THREE.PlaneGeometry(benchSpacing * 0.84, tileSize * 0.74);
    var benchTiles = [];
    for (var i = 0; i < benchCount; i++) {
      var bx = (i - (benchCount - 1) * 0.5) * benchSpacing;
      var bm = makeMesh(bTileGeo, i % 2 === 0 ? slateMat : marbleMat, false, true);
      bm.rotation.x = Math.PI * 0.5; bm.position.set(bx, -0.02, benchZ);
      bm.userData = { kind: 'bench', index: i }; group.add(bm);
      var bhl = makeMesh(bHlGeo, new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false }), false, false);
      bhl.rotation.x = -Math.PI * 0.5; bhl.position.set(bx, 0.016, benchZ); group.add(bhl);
      benchTiles.push({ mesh: bm, center: new THREE.Vector3(bx, 0.0, benchZ), highlightMesh: bhl, index: i });
    }

    var braziers = [], fireLights = [];
    var bxOff = boardW * 0.5 + 1.15, bzOff = boardH * 0.5 + 0.95;
    [[-bxOff, -bzOff, true], [bxOff, -bzOff, false], [-bxOff, bzOff, false], [bxOff, bzOff, true]].forEach(function (cfg) {
      var br = buildBrazier(cfg[0], cfg[1], brassMat, obsMat, cfg[2]);
      group.add(br.group); braziers.push(br);
      if (br.light) fireLights.push(br.light);
    });

    var dustCount = 48, dPos = new Float32Array(dustCount * 3);
    for (var d = 0; d < dustCount; d++) {
      dPos[d * 3] = (Math.random() - 0.5) * 14;
      dPos[d * 3 + 1] = Math.random() * 5.2 + 0.4;
      dPos[d * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    var dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    var glowAsset = resolveAsset('glowSprite');
    var dustPoints = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xfde68a, map: glowAsset ? glowAsset.map : undefined, size: 0.14, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false }));
    group.add(dustPoints);

    if (scene && typeof scene.add === 'function') scene.add(group);
    return { group: group, boardTiles: boardTiles, benchTiles: benchTiles, braziers: braziers, fireLights: fireLights, dustPoints: dustPoints };
  }

  global.MacModels = { UNIT_DEFS: UNIT_DEFS, buildArena: buildArena, buildUnitMesh: buildUnitMesh };
})(window);
