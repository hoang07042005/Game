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
      color: 0x10b981, accentColor: 0xd97706, role: 'ranged', scale: 0.96
    },
    imp: {
      id: 'imp', name: 'Tiểu Quỷ Lửa', cost: 1, origins: ['hoa-nguc'], classes: ['phap-su'],
      hp: 440, atk: 50, armor: 16, range: 3, aspd: 0.78, mana: 65,
      skillName: 'Cầu Lửa Tinh Nghịch', skillDesc: 'Phóng cầu lửa gây sát thương phép và thiêu đốt nhẹ.',
      color: 0xef4444, accentColor: 0xf97316, role: 'mage', scale: 0.88
    },
    assassin: {
      id: 'assassin', name: 'Sát Thủ Đêm', cost: 2, origins: ['bong-dem'], classes: ['xa-thu'],
      hp: 540, atk: 74, armor: 22, range: 1, aspd: 1.08, mana: 60,
      skillName: 'Ảnh Trảm', skillDesc: 'Lao tới chém chí mạng bằng song đoản đao bóng đêm.',
      color: 0x7c3aed, accentColor: 0x38bdf8, role: 'melee', scale: 0.98
    },
    treant: {
      id: 'treant', name: 'Cổ Thụ Vệ', cost: 2, origins: ['rung-xanh'], classes: ['ho-ve'],
      hp: 920, atk: 52, armor: 46, range: 1, aspd: 0.62, mana: 90,
      skillName: 'Rễ Cây Sinh Mệnh', skillDesc: 'Triệu hồi rễ cổ thụ hồi máu cho bản thân và đồng minh cạnh bên.',
      color: 0x16a34a, accentColor: 0x86efac, role: 'melee', scale: 1.18
    },
    pyromancer: {
      id: 'pyromancer', name: 'Hỏa Pháp Sư', cost: 2, origins: ['hoa-nguc'], classes: ['phap-su'],
      hp: 520, atk: 68, armor: 20, range: 4, aspd: 0.76, mana: 75,
      skillName: 'Cột Lửa Địa Ngục', skillDesc: 'Gọi vụ nổ lửa diện rộng thiêu rụi kẻ địch xung quanh mục tiêu.',
      color: 0xdc2626, accentColor: 0xfde047, role: 'mage', scale: 1.0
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
      color: 0x581c87, accentColor: 0xc084fc, role: 'mage', scale: 1.05
    },
    fire_ranger: {
      id: 'fire_ranger', name: 'Xạ Thủ Rồng', cost: 3, origins: ['hoa-nguc'], classes: ['xa-thu'],
      hp: 640, atk: 94, armor: 26, range: 4, aspd: 0.96, mana: 70,
      skillName: 'Nỏ Rồng Rực Cháy', skillDesc: 'Bắn tên lửa nỏ rồng xuyên thấu gây sát thương bùng nổ.',
      color: 0xea580c, accentColor: 0xfef08a, role: 'ranged', scale: 1.02
    },
    sylvan_queen: {
      id: 'sylvan_queen', name: 'Nữ Hoàng Tinh Linh', cost: 4, origins: ['rung-xanh'], classes: ['phap-su'],
      hp: 820, atk: 106, armor: 30, range: 4, aspd: 0.86, mana: 85,
      skillName: 'Liên Hoa Thần Lâm', skillDesc: 'Nở rộ hoa sen linh lực, hồi máu toàn đội và gây sát thương phép.',
      color: 0x059669, accentColor: 0xfde68a, role: 'mage', scale: 1.14
    },
    goblin_raider: {
      id: 'goblin_raider', name: 'Goblin Cướp Bóc', cost: 0, origins: ['bong-dem'], classes: ['xa-thu'],
      hp: 420, atk: 38, armor: 15, range: 1, aspd: 0.85, mana: 90,
      skillName: 'Chém Lén', skillDesc: 'Đòn chém nhanh bằng dao răng cưa.',
      color: 0x65a30d, accentColor: 0xa16207, role: 'melee', scale: 0.84, isEnemy: true
    },
    skeleton_knight: {
      id: 'skeleton_knight', name: 'Hiệp Sĩ Xương', cost: 0, origins: ['bong-dem'], classes: ['ho-ve'],
      hp: 680, atk: 52, armor: 34, range: 1, aspd: 0.72, mana: 90,
      skillName: 'Kiếm Hắc Ám', skillDesc: 'Chém kiếm cổ gỉ sắt gây sát thương nặng.',
      color: 0x64748b, accentColor: 0xe2e8f0, role: 'melee', scale: 1.0, isEnemy: true
    },
    shadow_archer: {
      id: 'shadow_archer', name: 'Cung Thủ Bóng Tối', cost: 0, origins: ['bong-dem'], classes: ['xa-thu'],
      hp: 460, atk: 62, armor: 16, range: 4, aspd: 0.9, mana: 80,
      skillName: 'Tên Đen', skillDesc: 'Mũi tên tẩm bóng tối bay xuyên màn sương.',
      color: 0x4c1d95, accentColor: 0xf43f5e, role: 'ranged', scale: 0.96, isEnemy: true
    },
    obsidian_golem: {
      id: 'obsidian_golem', name: 'Người Đá Hắc Diệu', cost: 0, origins: ['hoa-nguc'], classes: ['ho-ve'],
      hp: 1450, atk: 88, armor: 60, range: 1, aspd: 0.54, mana: 100,
      skillName: 'Địa Chấn Dung Nham', skillDesc: 'Nện tay đá xuống đất làm rung chuyển chiến trường.',
      color: 0x1e1b4b, accentColor: 0xa855f7, role: 'melee', scale: 1.28, isEnemy: true
    },
    dragon_boss: {
      id: 'dragon_boss', name: 'Hắc Long Chúa Tể', cost: 0, origins: ['hoa-nguc', 'bong-dem'], classes: ['phap-su'],
      hp: 3400, atk: 145, armor: 65, range: 3, aspd: 0.68, mana: 95,
      skillName: 'Hơi Thở Tận Thế', skillDesc: 'Khạc ngọn lửa hắc ám thiêu đốt toàn bộ đội hình địch.',
      color: 0x111827, accentColor: 0xf97316, role: 'boss', scale: 1.48, isEnemy: true
    }
  };

  function resolveAsset(name, arg) {
    var A = global.MacAssets;
    if (!A) return null;
    try {
      var candidate = A[name] || (A.textures && A.textures[name]) || (typeof A.getTexture === 'function' ? A.getTexture(name, arg) : null);
      if (typeof candidate === 'function') candidate = candidate.call(A, arg);
      if (!candidate) return null;
      if (candidate.isTexture) return { map: candidate };
      return candidate;
    } catch (e) {
      return null;
    }
  }

  function makeMat(opts, assetName, assetArg) {
    var asset = assetName ? resolveAsset(assetName, assetArg) : null;
    var cfg = Object.assign({ roughness: 0.5, metalness: 0.1 }, opts || {});
    if (asset) {
      if (asset.map && !cfg.map) cfg.map = asset.map;
      if (asset.bumpMap && !cfg.bumpMap) { cfg.bumpMap = asset.bumpMap; if (cfg.bumpScale === undefined) cfg.bumpScale = 0.03; }
      if (asset.roughnessMap && !cfg.roughnessMap) cfg.roughnessMap = asset.roughnessMap;
      if (asset.emissiveMap && !cfg.emissiveMap) cfg.emissiveMap = asset.emissiveMap;
    }
    return new THREE.MeshStandardMaterial(cfg);
  }

  function makeGlowMat(color, opacity) {
    var asset = resolveAsset('glowSprite');
    return new THREE.SpriteMaterial({
      color: color,
      map: asset ? asset.map : undefined,
      transparent: true,
      opacity: opacity === undefined ? 0.85 : opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
  }

  function lathe(pts, segs, mat) {
    var vecs = [];
    for (var i = 0; i < pts.length; i++) vecs.push(new THREE.Vector2(Math.max(0.0005, pts[i][0]), pts[i][1]));
    var geo = new THREE.LatheGeometry(vecs, segs || 24);
    var m = new THREE.Mesh(geo, mat);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }

  function extrudeShape(shape, opts, mat, centerZ) {
    var o = Object.assign({ depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3, curveSegments: 16 }, opts || {});
    var geo = new THREE.ExtrudeGeometry(shape, o);
    if (centerZ !== false) geo.translate(0, 0, -o.depth * 0.5);
    var m = new THREE.Mesh(geo, mat);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }

  function tube(pts, radius, tSegs, rSegs, mat, closed) {
    var curve = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }), !!closed);
    var geo = new THREE.TubeGeometry(curve, tSegs || 20, radius || 0.04, rSegs || 10, !!closed);
    var m = new THREE.Mesh(geo, mat);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }

  function taperedTube(pts, rStart, rEnd, tSegs, rSegs, mat) {
    var curve = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
    tSegs = tSegs || 18; rSegs = rSegs || 10;
    var frames = curve.computeFrenetFrames(tSegs, false);
    var positions = [], uvs = [], indices = [];
    for (var i = 0; i <= tSegs; i++) {
      var u = i / tSegs;
      var p = curve.getPointAt(u);
      var r = rStart + (rEnd - rStart) * Math.pow(u, 0.9);
      var N = frames.normals[i], B = frames.binormals[i];
      for (var j = 0; j <= rSegs; j++) {
        var v = j / rSegs, a = v * Math.PI * 2;
        var s = Math.sin(a), c = -Math.cos(a);
        positions.push(p.x + r * (c * N.x + s * B.x), p.y + r * (c * N.y + s * B.y), p.z + r * (c * N.z + s * B.z));
        uvs.push(u, v);
      }
    }
    var stride = rSegs + 1;
    for (var i2 = 0; i2 < tSegs; i2++) {
      for (var j2 = 0; j2 < rSegs; j2++) {
        var a1 = i2 * stride + j2, b1 = (i2 + 1) * stride + j2, c1 = (i2 + 1) * stride + (j2 + 1), d1 = i2 * stride + (j2 + 1);
        indices.push(a1, b1, d1, b1, c1, d1);
      }
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    var m = new THREE.Mesh(geo, mat);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }

  function sculptSphere(radius, wSeg, hSeg, deformFn, mat) {
    var geo = new THREE.SphereGeometry(radius, wSeg || 20, hSeg || 16);
    if (deformFn) {
      var pos = geo.attributes.position;
      for (var i = 0; i < pos.count; i++) {
        var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        var res = deformFn(x, y, z, radius);
        if (res) pos.setXYZ(i, res[0], res[1], res[2]);
      }
      geo.computeVertexNormals();
    }
    var m = new THREE.Mesh(geo, mat);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }

  function makeFlowingCape(wTop, wBot, height, sweep, mat, folds) {
    var segU = 14, segV = 12, foldCount = folds || 4;
    var pos = [], uvs = [], idx = [];
    for (var iv = 0; iv <= segV; iv++) {
      var v = iv / segV;
      var w = wTop + (wBot - wTop) * Math.pow(v, 0.85);
      var y = -v * height;
      var zBase = -v * v * sweep - 0.08;
      for (var iu = 0; iu <= segU; iu++) {
        var u = iu / segU;
        var s = (u - 0.5) * 2;
        var x = s * w * 0.5;
        var arc = Math.cos(s * Math.PI * 0.48) * 0.08;
        var ripple = Math.sin(u * Math.PI * foldCount) * 0.035 * Math.pow(v, 1.1);
        pos.push(x, y - Math.abs(s) * 0.04 * v, zBase - arc + ripple);
        uvs.push(u, v);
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
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    var m = new THREE.Mesh(geo, mat);
    m.material = mat.clone();
    m.material.side = THREE.DoubleSide;
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }

  function makeBlade(len, wid, thick, bladeMat, hiltMat) {
    var g = new THREE.Group();
    var s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(wid * 0.65, len * 0.16, wid * 0.45, len * 0.72);
    s.quadraticCurveTo(wid * 0.2, len * 0.9, 0, len);
    s.quadraticCurveTo(-wid * 0.2, len * 0.9, -wid * 0.45, len * 0.72);
    s.quadraticCurveTo(-wid * 0.65, len * 0.16, 0, 0);
    var blade = extrudeShape(s, { depth: thick, bevelEnabled: true, bevelThickness: thick * 0.65, bevelSize: wid * 0.12, bevelSegments: 2 }, bladeMat);
    g.add(blade);
    if (hiltMat) {
      var guard = lathe([[0.01, -0.025], [wid * 1.15, -0.015], [wid * 1.35, 0], [wid * 1.15, 0.015], [0.01, 0.025]], 12, hiltMat);
      guard.rotation.z = Math.PI * 0.5; guard.scale.set(0.7, 1, 0.45);
      g.add(guard);
      var grip = lathe([[0.032, -0.2], [0.026, -0.1], [0.034, 0]], 12, hiltMat);
      g.add(grip);
      var pommel = sculptSphere(0.048, 12, 10, null, hiltMat);
      pommel.position.y = -0.22; g.add(pommel);
    }
    return g;
  }

  function makeShield(kind, bodyMat, trimMat, emblemMat) {
    var g = new THREE.Group();
    var s = new THREE.Shape();
    if (kind === 'tower') {
      s.moveTo(-0.24, 0.34); s.quadraticCurveTo(0, 0.4, 0.24, 0.34);
      s.lineTo(0.26, -0.14); s.quadraticCurveTo(0.18, -0.34, 0, -0.44);
      s.quadraticCurveTo(-0.18, -0.34, -0.26, -0.14); s.closePath();
    } else if (kind === 'buckler') {
      s.absarc(0, 0, 0.24, 0, Math.PI * 2, false);
    } else {
      s.moveTo(-0.22, 0.28); s.quadraticCurveTo(0, 0.35, 0.22, 0.28);
      s.quadraticCurveTo(0.24, 0.02, 0, -0.36); s.quadraticCurveTo(-0.24, 0.02, -0.22, 0.28);
    }
    var plate = extrudeShape(s, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.022, bevelSegments: 3 }, bodyMat);
    g.add(plate);
    var rim = new THREE.Mesh(new THREE.TorusGeometry(kind === 'buckler' ? 0.24 : 0.14, 0.02, 10, 24), trimMat);
    if (kind !== 'buckler') { rim.position.set(0, 0.02, 0.045); rim.scale.set(0.85, 1.35, 0.5); } else { rim.position.z = 0.02; }
    g.add(rim);
    var boss = sculptSphere(kind === 'buckler' ? 0.085 : 0.075, 16, 12, null, emblemMat || trimMat);
    boss.position.z = 0.045; boss.scale.set(1, 1, 0.58);
    g.add(boss);
    return g;
  }

  function makeWing(span, height, boneMat, memMat, mirror) {
    var g = new THREE.Group();
    var dir = mirror ? -1 : 1;
    var spine = taperedTube([[0, 0, 0], [dir * span * 0.28, height * 0.42, -0.05], [dir * span * 0.65, height * 0.72, -0.14], [dir * span, height * 0.56, -0.2]], 0.048, 0.014, 16, 8, boneMat);
    g.add(spine);
    var s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(dir * span * 0.3, height * 0.45, dir * span * 0.66, height * 0.74);
    s.quadraticCurveTo(dir * span * 0.85, height * 0.66, dir * span, height * 0.55);
    s.quadraticCurveTo(dir * span * 0.78, height * 0.28, dir * span * 0.72, height * 0.06);
    s.quadraticCurveTo(dir * span * 0.52, height * 0.16, dir * span * 0.44, -height * 0.08);
    s.quadraticCurveTo(dir * span * 0.26, height * 0.06, dir * span * 0.16, -height * 0.16);
    s.quadraticCurveTo(dir * span * 0.08, -height * 0.05, 0, 0);
    var mem = extrudeShape(s, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 }, memMat);
    mem.position.z = -0.05;
    g.add(mem);
    return g;
  }

  function makeHumanoidBody(opts) {
    var g = new THREE.Group();
    var armorMat = opts.armorMat, clothMat = opts.clothMat || armorMat, trimMat = opts.trimMat, skinMat = opts.skinMat || clothMat;
    var torsoPts = opts.robe
      ? [[0.01, 0], [0.32, 0.02], [0.27, 0.2], [0.2, 0.45], [0.15, 0.62], [0.21, 0.84], [0.18, 0.96], [0.09, 1.03], [0.01, 1.04]]
      : [[0.01, 0.02], [0.24, 0.08], [0.2, 0.26], [0.14, 0.48], [0.17, 0.66], [0.23, 0.82], [0.19, 0.95], [0.09, 1.02], [0.01, 1.03]];
    var torso = lathe(torsoPts, 24, opts.robe ? clothMat : armorMat);
    torso.position.y = opts.robe ? 0.16 : 0.3;
    g.add(torso);

    var belt = new THREE.Mesh(new THREE.TorusGeometry(opts.robe ? 0.165 : 0.155, 0.032, 10, 24), trimMat);
    belt.rotation.x = Math.PI * 0.5; belt.position.y = opts.robe ? 0.78 : 0.76;
    g.add(belt);

    if (!opts.robe) {
      [-1, 1].forEach(function (side) {
        var leg = taperedTube([[side * 0.11, 0.42, 0], [side * 0.125, 0.24, 0.02], [side * 0.13, 0.04, 0.01]], 0.082, 0.064, 10, 12, opts.legMat || armorMat);
        g.add(leg);
        var boot = sculptSphere(0.075, 12, 10, null, trimMat);
        boot.scale.set(0.95, 0.55, 1.45); boot.position.set(side * 0.13, 0.045, 0.06);
        g.add(boot);
      });
    }

    var pauldronSize = opts.pauldronSize || 0.115;
    [-1, 1].forEach(function (side) {
      var sh = sculptSphere(pauldronSize, 16, 12, function (x, y, z, r) {
        return [x * 1.15, y * 0.82, z * 1.08];
      }, opts.pauldronMat || armorMat);
      sh.position.set(side * 0.24, 1.09, 0);
      sh.rotation.z = -side * 0.28;
      g.add(sh);
      var rim = new THREE.Mesh(new THREE.TorusGeometry(pauldronSize * 0.82, 0.016, 8, 18, Math.PI * 1.2), trimMat);
      rim.position.set(side * 0.25, 1.07, 0); rim.rotation.set(Math.PI * 0.4, 0, side * 0.35);
      g.add(rim);
    });

    var leftArm = new THREE.Group(), rightArm = new THREE.Group();
    rightArm.position.set(-0.24, 1.05, 0);
    leftArm.position.set(0.24, 1.05, 0);
    var rMesh = taperedTube([[0, 0, 0], [-0.07, -0.18, 0.06], [-0.09, -0.32, 0.22]], 0.064, 0.046, 10, 10, opts.armMat || armorMat);
    var lMesh = taperedTube([[0, 0, 0], [0.07, -0.18, 0.06], [0.09, -0.32, 0.22]], 0.064, 0.046, 10, 10, opts.armMat || armorMat);
    rightArm.add(rMesh); leftArm.add(lMesh);
    var rHand = sculptSphere(0.052, 12, 10, null, skinMat); rHand.position.set(-0.09, -0.33, 0.24); rightArm.add(rHand);
    var lHand = sculptSphere(0.052, 12, 10, null, skinMat); lHand.position.set(0.09, -0.33, 0.24); leftArm.add(lHand);
    g.add(rightArm, leftArm);

    var neck = lathe([[0.072, 0], [0.06, 0.1], [0.068, 0.16]], 14, skinMat);
    neck.position.y = 1.18; g.add(neck);
    var head = sculptSphere(0.155, 22, 18, function (x, y, z) { return [x * 0.94, y * 1.06, z * 1.0]; }, skinMat);
    head.position.y = 1.38; g.add(head);

    return { group: g, head: head, rightArm: rightArm, leftArm: leftArm, rHand: rHand, lHand: lHand };
  }

  function makePedestal(starTier, team, scaleMul) {
    var g = new THREE.Group();
    var tierColors = {
      1: { color: 0x8b6239, metal: 0.72, rough: 0.38 },
      2: { color: 0xcbd5e1, metal: 0.86, rough: 0.24 },
      3: { color: 0xf5c542, metal: 0.92, rough: 0.18 }
    };
    var tc = tierColors[starTier] || tierColors[1];
    var rScale = (scaleMul || 1.0);
    var pts = [
      [0.01, 0], [0.56 * rScale, 0], [0.58 * rScale, 0.04], [0.53 * rScale, 0.09],
      [0.46 * rScale, 0.12], [0.49 * rScale, 0.16], [0.44 * rScale, 0.2], [0.42 * rScale, 0.24], [0.01, 0.25]
    ];
    var baseMat = makeMat({ color: tc.color, metalness: tc.metal, roughness: tc.rough }, 'brass');
    var base = lathe(pts, 32, baseMat);
    g.add(base);

    var rimColor = team === 'enemy' ? 0xef4444 : 0x10b981;
    var rimAccent = team === 'enemy' ? 0xa855f7 : 0xfbbf24;
    var teamRingMat = new THREE.MeshStandardMaterial({
      color: rimColor, emissive: rimColor, emissiveIntensity: starTier >= 3 ? 0.9 : 0.45,
      metalness: 0.4, roughness: 0.25
    });
    var teamRing = new THREE.Mesh(new THREE.TorusGeometry(0.555 * rScale, 0.024, 10, 36), teamRingMat);
    teamRing.rotation.x = Math.PI * 0.5; teamRing.position.y = 0.055;
    g.add(teamRing);

    var collarMat = makeMat({ color: starTier === 3 ? 0xfff3b0 : rimAccent, metalness: 0.85, roughness: 0.2 }, 'brass');
    var collar = new THREE.Mesh(new THREE.TorusGeometry(0.455 * rScale, 0.018, 10, 32), collarMat);
    collar.rotation.x = Math.PI * 0.5; collar.position.y = 0.21;
    g.add(collar);

    var runeAsset = resolveAsset('runeRing');
    var runeRing = null;
    if (starTier >= 2) {
      var rMat = new THREE.MeshBasicMaterial({
        color: starTier === 3 ? 0xfde047 : (team === 'enemy' ? 0xc084fc : 0x38bdf8),
        map: runeAsset ? runeAsset.map : undefined,
        transparent: true,
        opacity: starTier === 3 ? 0.85 : 0.38,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      runeRing = new THREE.Mesh(new THREE.PlaneGeometry(1.48 * rScale, 1.48 * rScale), rMat);
      runeRing.rotation.x = -Math.PI * 0.5; runeRing.position.y = 0.02;
      g.add(runeRing);
    }

    return { group: g, topY: 0.24, ring: teamRing, runeRing: runeRing };
  }

  function buildChampionModel(unitId) {
    var def = UNIT_DEFS[unitId] || UNIT_DEFS.vanguard;
    var root = new THREE.Group();
    var weapon = null, cape = null, aura = null;

    var steel = makeMat({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.26 }, 'steel');
    var darkSteel = makeMat({ color: 0x334155, metalness: 0.78, roughness: 0.34 }, 'steel');
    var brass = makeMat({ color: 0xd4a442, metalness: 0.88, roughness: 0.24 }, 'brass');
    var ivory = makeMat({ color: 0xf1ece1, roughness: 0.5, metalness: 0.08 }, 'marbleLight');
    var obsidian = makeMat({ color: 0x1e1633, metalness: 0.45, roughness: 0.22 }, 'obsidian');
    var bark = makeMat({ color: 0x5c3d2e, roughness: 0.9, metalness: 0.04 }, 'bark');
    var magma = makeMat({ color: 0x3b1f1a, emissive: 0xf97316, emissiveIntensity: 0.65, roughness: 0.45, metalness: 0.25 }, 'magma');
    var skinWarm = makeMat({ color: 0xe6c3a5, roughness: 0.68, metalness: 0.02 });
    var skinElf = makeMat({ color: 0xf0dcc8, roughness: 0.62, metalness: 0.02 });

    if (unitId === 'vanguard') {
      var royalCloth = makeMat({ color: 0x1d4ed8, roughness: 0.78, metalness: 0.05 }, 'cloth', 0x1d4ed8);
      var hum = makeHumanoidBody({ armorMat: steel, clothMat: royalCloth, trimMat: brass, skinMat: skinWarm, pauldronSize: 0.13 });
      root.add(hum.group);
      var helm = lathe([[0.01, 0.22], [0.09, 0.21], [0.165, 0.14], [0.175, 0.0], [0.165, -0.14], [0.12, -0.18]], 22, steel);
      helm.position.y = 1.4; root.add(helm);
      var visor = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 8, 18, Math.PI * 0.95), brass);
      visor.position.set(0, 1.38, 0.04); visor.rotation.y = Math.PI * 0.02; root.add(visor);
      var plume = taperedTube([[0, 1.62, -0.02], [0, 1.78, -0.12], [0, 1.7, -0.28], [0, 1.48, -0.36]], 0.055, 0.012, 16, 10, makeMat({ color: 0xdc2626, roughness: 0.7 }));
      root.add(plume);
      weapon = makeBlade(0.88, 0.11, 0.026, steel, brass);
      weapon.position.set(-0.34, 0.78, 0.28); weapon.rotation.set(0.32, 0.08, -0.12);
      root.add(weapon);
      var shield = makeShield('kite', royalCloth, brass, brass);
      shield.position.set(0.36, 0.82, 0.26); shield.rotation.set(-0.08, 0.35, 0.08);
      root.add(shield);
      cape = makeFlowingCape(0.42, 0.62, 0.92, 0.28, royalCloth, 5);
      cape.position.set(0, 1.12, -0.08); root.add(cape);
    } else if (unitId === 'archer') {
      var forestCloth = makeMat({ color: 0x065f46, roughness: 0.82 }, 'cloth', 0x065f46);
      var leather = makeMat({ color: 0x78350f, roughness: 0.76 });
      var h2 = makeHumanoidBody({ armorMat: leather, clothMat: forestCloth, trimMat: brass, skinMat: skinWarm, pauldronSize: 0.095, robe: true });
      root.add(h2.group);
      var hood = lathe([[0.005, 0.34], [0.06, 0.24], [0.16, 0.12], [0.21, -0.04], [0.18, -0.18]], 20, forestCloth);
      hood.position.set(0, 1.44, -0.03); hood.rotation.x = -0.22; root.add(hood);
      var bowGroup = new THREE.Group();
      var bowLimb = taperedTube([[0, -0.48, -0.08], [0, -0.32, 0.12], [0, 0, 0.19], [0, 0.32, 0.12], [0, 0.48, -0.08]], 0.026, 0.026, 22, 10, bark);
      var bowStr = tube([[0, -0.47, -0.08], [0, 0, -0.08], [0, 0.47, -0.08]], 0.008, 6, 6, ivory);
      bowGroup.add(bowLimb, bowStr);
      bowGroup.position.set(0.32, 0.88, 0.3); bowGroup.rotation.set(0.1, 0.12, 0.08);
      weapon = bowGroup; root.add(weapon);
      var quiver = lathe([[0.045, 0], [0.055, 0.42], [0.062, 0.46]], 12, leather);
      quiver.position.set(-0.14, 0.92, -0.22); quiver.rotation.set(0.25, 0, -0.45); root.add(quiver);
      cape = makeFlowingCape(0.38, 0.56, 0.82, 0.32, forestCloth, 4);
      cape.position.set(0, 1.12, -0.1); root.add(cape);
    } else if (unitId === 'imp') {
      var impSkin = makeMat({ color: 0xb91c1c, roughness: 0.58, emissive: 0x450a0a, emissiveIntensity: 0.35 });
      var h3 = makeHumanoidBody({ armorMat: impSkin, clothMat: darkSteel, trimMat: magma, skinMat: impSkin, pauldronSize: 0.075 });
      h3.group.scale.set(0.95, 0.86, 0.95); h3.group.rotation.x = 0.12;
      root.add(h3.group);
      [-1, 1].forEach(function (side) {
        var horn = taperedTube([[side * 0.09, 1.32, 0.03], [side * 0.19, 1.48, -0.04], [side * 0.22, 1.66, -0.18]], 0.042, 0.008, 12, 8, darkSteel);
        root.add(horn);
        var w = makeWing(0.48, 0.42, impSkin, magma, side < 0);
        w.position.set(side * 0.1, 0.95, -0.14); root.add(w);
      });
      var tail = taperedTube([[0, 0.38, -0.12], [0.16, 0.24, -0.36], [0.32, 0.42, -0.5], [0.22, 0.65, -0.44]], 0.038, 0.012, 18, 8, impSkin);
      root.add(tail);
      var tailTip = sculptSphere(0.055, 10, 8, function (x, y, z) { return [x * 0.7, y * 1.4, z * 1.1]; }, magma);
      tailTip.position.set(0.22, 0.68, -0.44); root.add(tailTip);
      var fireOrb = new THREE.Group();
      var core = sculptSphere(0.14, 16, 12, null, new THREE.MeshBasicMaterial({ color: 0xfde047 }));
      var sprite = new THREE.Sprite(makeGlowMat(0xf97316, 0.95)); sprite.scale.set(0.68, 0.68, 1);
      fireOrb.add(core, sprite); fireOrb.position.set(-0.34, 1.05, 0.36);
      weapon = fireOrb; aura = sprite; root.add(fireOrb);
    } else if (unitId === 'assassin') {
      var shadowCloth = makeMat({ color: 0x3b0764, roughness: 0.74 }, 'cloth', 0x3b0764);
      var h4 = makeHumanoidBody({ armorMat: obsidian, clothMat: shadowCloth, trimMat: makeMat({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.7 }), skinMat: obsidian, pauldronSize: 0.105 });
      h4.group.rotation.x = 0.16; root.add(h4.group);
      var cowl = lathe([[0.005, 0.26], [0.11, 0.2], [0.18, 0.06], [0.2, -0.1], [0.17, -0.2]], 20, shadowCloth);
      cowl.position.set(0, 1.42, -0.02); cowl.rotation.x = -0.15; root.add(cowl);
      var visorGlow = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.015, 6, 16, Math.PI * 0.55), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      visorGlow.position.set(0, 1.38, 0.05); visorGlow.rotation.set(Math.PI * 0.5, 0, Math.PI * 0.22); root.add(visorGlow);
      weapon = new THREE.Group();
      [-1, 1].forEach(function (side) {
        var dag = makeBlade(0.54, 0.09, 0.02, makeMat({ color: 0xa78bfa, metalness: 0.9, roughness: 0.15, emissive: 0x6d28d9, emissiveIntensity: 0.35 }), obsidian);
        dag.position.set(side * 0.34, 0.74, 0.28); dag.rotation.set(0.55, side * -0.4, side * 0.35);
        weapon.add(dag);
      });
      root.add(weapon);
      cape = makeFlowingCape(0.36, 0.64, 0.94, 0.42, shadowCloth, 6);
      cape.position.set(0, 1.1, -0.1); root.add(cape);
    } else if (unitId === 'treant') {
      var leafMat = makeMat({ color: 0x15803d, roughness: 0.78 });
      var glowGreen = new THREE.MeshBasicMaterial({ color: 0x86efac });
      [-1, 0, 1].forEach(function (i) {
        var rt = taperedTube([[i * 0.16, 0.28, 0], [i * 0.26, 0.1, i === 0 ? 0.22 : -0.12], [i * 0.36, 0.02, i === 0 ? 0.36 : -0.22]], 0.13, 0.04, 12, 10, bark);
        root.add(rt);
      });
      var trunk = lathe([[0.01, 0.04], [0.34, 0.08], [0.25, 0.38], [0.23, 0.68], [0.32, 0.98], [0.28, 1.28], [0.18, 1.48], [0.01, 1.54]], 18, bark);
      root.add(trunk);
      var coreGlow = sculptSphere(0.11, 16, 12, null, glowGreen); coreGlow.position.set(0, 0.9, 0.24); root.add(coreGlow);
      aura = new THREE.Sprite(makeGlowMat(0x4ade80, 0.55)); aura.scale.set(0.85, 0.85, 1); aura.position.set(0, 0.9, 0.26); root.add(aura);
      [-1, 1].forEach(function (side) {
        var antler = taperedTube([[side * 0.18, 1.32, 0], [side * 0.36, 1.62, -0.05], [side * 0.52, 1.9, 0.08]], 0.068, 0.018, 12, 8, bark);
        root.add(antler);
        var arm = taperedTube([[side * 0.28, 1.08, 0.02], [side * 0.44, 0.82, 0.16], [side * 0.42, 0.5, 0.28]], 0.11, 0.085, 12, 10, bark);
        root.add(arm);
        var foliage = sculptSphere(0.24, 14, 12, function (x, y, z) {
          var n = 1 + 0.16 * Math.sin(x * 16) * Math.cos(y * 14);
          return [x * n * 1.15, y * n * 0.8, z * n];
        }, leafMat);
        foliage.position.set(side * 0.38, 1.72, 0); root.add(foliage);
      });
      var crownLeaf = sculptSphere(0.28, 14, 12, null, leafMat); crownLeaf.scale.set(1.2, 0.72, 1.05); crownLeaf.position.set(0, 1.62, -0.04); root.add(crownLeaf);
      [-1, 1].forEach(function (s) {
        var eye = sculptSphere(0.036, 10, 8, null, glowGreen); eye.position.set(s * 0.09, 1.24, 0.24); root.add(eye);
      });
      weapon = new THREE.Group();
    } else if (unitId === 'pyromancer') {
      var pyroCloth = makeMat({ color: 0x991b1b, roughness: 0.72 }, 'cloth', 0x991b1b);
      var h6 = makeHumanoidBody({ armorMat: pyroCloth, clothMat: pyroCloth, trimMat: brass, skinMat: skinWarm, robe: true, pauldronSize: 0.12 });
      root.add(h6.group);
      var tiara = new THREE.Group();
      for (var ti = -2; ti <= 2; ti++) {
        var sp = taperedTube([[ti * 0.06, 1.48, 0.08], [ti * 0.08, 1.64 + (2 - Math.abs(ti)) * 0.05, 0.04], [ti * 0.06, 1.76 + (2 - Math.abs(ti)) * 0.06, -0.02]], 0.028, 0.006, 10, 8, brass);
        tiara.add(sp);
      }
      root.add(tiara);
      var staff = new THREE.Group();
      var shaft = taperedTube([[0, 0, 0], [0.03, 0.5, 0.04], [-0.02, 1.0, 0.02], [0.02, 1.45, 0.06]], 0.032, 0.024, 16, 10, darkSteel);
      var cup = lathe([[0.01, 1.4], [0.1, 1.45], [0.14, 1.56], [0.08, 1.59]], 16, brass);
      var flame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 14), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
      flame.position.set(0.02, 1.72, 0.06);
      var glow = new THREE.Sprite(makeGlowMat(0xfde047, 0.9)); glow.scale.set(0.65, 0.65, 1); glow.position.set(0.02, 1.72, 0.06);
      staff.add(shaft, cup, flame, glow);
      staff.position.set(-0.34, 0.05, 0.24); staff.rotation.x = 0.08;
      weapon = staff; aura = glow; root.add(staff);
      cape = makeFlowingCape(0.4, 0.65, 0.98, 0.3, magma, 5);
      cape.position.set(0, 1.12, -0.1); root.add(cape);
    } else if (unitId === 'paladin') {
      var h7 = makeHumanoidBody({ armorMat: ivory, clothMat: ivory, trimMat: brass, skinMat: skinWarm, pauldronSize: 0.165 });
      root.add(h7.group);
      var pHelm = lathe([[0.01, 0.26], [0.14, 0.18], [0.18, 0.02], [0.16, -0.16]], 24, brass);
      pHelm.position.y = 1.42; root.add(pHelm);
      var halo = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.02, 10, 32), new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.8, metalness: 0.9, roughness: 0.15 }));
      halo.position.set(0, 1.56, -0.14); root.add(halo); aura = halo;
      var hammer = new THREE.Group();
      var hShaft = lathe([[0.028, 0], [0.026, 0.9], [0.036, 1.18]], 14, brass);
      var hHead = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.38, 16), steel);
      hHead.rotation.z = Math.PI * 0.5; hHead.position.y = 1.15;
      var hCapL = sculptSphere(0.15, 14, 10, function (x, y, z) { return [x * 0.55, y, z]; }, brass); hCapL.position.set(-0.2, 1.15, 0);
      var hCapR = hCapL.clone(); hCapR.position.x = 0.2;
      hammer.add(hShaft, hHead, hCapL, hCapR);
      hammer.position.set(-0.36, 0.08, 0.28); hammer.rotation.set(0.2, 0.1, -0.1);
      weapon = hammer; root.add(hammer);
      cape = makeFlowingCape(0.48, 0.72, 1.05, 0.28, ivory, 5);
      cape.position.set(0, 1.14, -0.1); root.add(cape);
    } else if (unitId === 'shadow_mage') {
      var voidCloth = makeMat({ color: 0x2e1065, roughness: 0.76 }, 'cloth', 0x2e1065);
      var h8 = makeHumanoidBody({ armorMat: obsidian, clothMat: voidCloth, trimMat: makeMat({ color: 0xc084fc, emissive: 0x7e22ce, emissiveIntensity: 0.65 }), skinMat: obsidian, robe: true, pauldronSize: 0.13 });
      root.add(h8.group);
      var hood8 = lathe([[0.005, 0.36], [0.1, 0.26], [0.2, 0.08], [0.22, -0.12]], 22, voidCloth);
      hood8.position.set(0, 1.44, -0.02); hood8.rotation.x = -0.16; root.add(hood8);
      [-1, 1].forEach(function (side) {
        var eye = sculptSphere(0.028, 10, 8, null, new THREE.MeshBasicMaterial({ color: 0xe879f9 }));
        eye.position.set(side * 0.055, 1.38, 0.14); root.add(eye);
        var spike = taperedTube([[side * 0.2, 1.12, -0.04], [side * 0.34, 1.38, -0.12], [side * 0.3, 1.62, -0.16]], 0.052, 0.01, 12, 8, obsidian);
        root.add(spike);
      });
      var orbGrp = new THREE.Group();
      var vCore = sculptSphere(0.14, 18, 14, null, new THREE.MeshBasicMaterial({ color: 0x1e1b4b }));
      var vRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.016, 8, 28), new THREE.MeshBasicMaterial({ color: 0xc084fc }));
      var vRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.012, 8, 28), new THREE.MeshBasicMaterial({ color: 0xf472b6 }));
      vRing2.rotation.set(0.9, 0.5, 0);
      var vGlow = new THREE.Sprite(makeGlowMat(0xa855f7, 0.88)); vGlow.scale.set(0.75, 0.75, 1);
      orbGrp.add(vCore, vRing1, vRing2, vGlow); orbGrp.position.set(-0.36, 1.15, 0.34);
      weapon = orbGrp; aura = vRing1; root.add(orbGrp);
      cape = makeFlowingCape(0.42, 0.68, 1.0, 0.35, voidCloth, 6);
      cape.position.set(0, 1.12, -0.1); root.add(cape);
    } else if (unitId === 'fire_ranger') {
      var dracoArmor = makeMat({ color: 0x7c2d12, metalness: 0.65, roughness: 0.32 }, 'magma');
      var h9 = makeHumanoidBody({ armorMat: dracoArmor, clothMat: darkSteel, trimMat: brass, skinMat: skinWarm, pauldronSize: 0.135 });
      root.add(h9.group);
      var dHelm = lathe([[0.01, 0.24], [0.14, 0.16], [0.17, 0.0], [0.15, -0.14]], 20, dracoArmor);
      dHelm.position.y = 1.4; root.add(dHelm);
      [-1, 1].forEach(function (side) {
        var hCorn = taperedTube([[side * 0.12, 1.48, 0], [side * 0.26, 1.66, -0.08], [side * 0.28, 1.82, -0.22]], 0.036, 0.008, 12, 8, brass);
        root.add(hCorn);
      });
      var xbow = new THREE.Group();
      var stock = taperedTube([[0, 0, -0.18], [0, 0, 0.36]], 0.042, 0.028, 10, 10, brass);
      var arms = taperedTube([[-0.38, 0, 0.14], [-0.18, 0, 0.34], [0, 0, 0.38], [0.18, 0, 0.34], [0.38, 0, 0.14]], 0.024, 0.024, 18, 8, magma);
      var bolt = taperedTube([[0, 0.04, -0.05], [0, 0.04, 0.56]], 0.014, 0.004, 8, 8, new THREE.MeshBasicMaterial({ color: 0xfde047 }));
      xbow.add(stock, arms, bolt); xbow.position.set(0.06, 0.84, 0.34);
      weapon = xbow; root.add(xbow);
      cape = makeFlowingCape(0.42, 0.64, 0.92, 0.3, makeMat({ color: 0xb91c1c, roughness: 0.72 }), 5);
      cape.position.set(0, 1.12, -0.08); root.add(cape);
    } else if (unitId === 'sylvan_queen') {
      var queenGown = makeMat({ color: 0x059669, roughness: 0.58, metalness: 0.12 }, 'cloth', 0x059669);
      var h10 = makeHumanoidBody({ armorMat: ivory, clothMat: queenGown, trimMat: brass, skinMat: skinElf, robe: true, pauldronSize: 0.1 });
      root.add(h10.group);
      [-1, 1].forEach(function (side) {
        var ant = taperedTube([[side * 0.1, 1.48, 0], [side * 0.24, 1.72, -0.04], [side * 0.34, 1.96, 0.04]], 0.024, 0.006, 12, 8, brass);
        root.add(ant);
        var twig = taperedTube([[side * 0.22, 1.68, -0.02], [side * 0.14, 1.86, 0.08]], 0.014, 0.005, 8, 6, brass);
        root.add(twig);
        var fw = makeWing(0.58, 0.56, brass, new THREE.MeshStandardMaterial({ color: 0x6ee7b7, emissive: 0x10b981, emissiveIntensity: 0.45, transparent: true, opacity: 0.68, side: THREE.DoubleSide }), side < 0);
        fw.position.set(side * 0.08, 1.0, -0.16); root.add(fw);
      });
      var qGem = sculptSphere(0.055, 14, 12, null, new THREE.MeshBasicMaterial({ color: 0xfde68a }));
      qGem.position.set(0, 1.76, 0.02); root.add(qGem);
      var lStaff = new THREE.Group();
      var lShaft = taperedTube([[0, 0, 0], [0.04, 0.55, 0.05], [-0.03, 1.1, 0.02], [0.01, 1.56, 0.06]], 0.028, 0.02, 18, 10, brass);
      lStaff.add(lShaft);
      for (var pi = 0; pi < 6; pi++) {
        var a = (pi / 6) * Math.PI * 2;
        var pet = sculptSphere(0.09, 10, 8, function (x, y, z) { return [x * 0.55, y * 1.4, z * 0.35]; }, ivory);
        pet.position.set(0.01 + Math.cos(a) * 0.08, 1.62, 0.06 + Math.sin(a) * 0.08);
        pet.rotation.set(0.45, -a, 0); lStaff.add(pet);
      }
      var lCore = sculptSphere(0.075, 14, 12, null, new THREE.MeshBasicMaterial({ color: 0xfde047 }));
      lCore.position.set(0.01, 1.66, 0.06); lStaff.add(lCore);
      var lGlow = new THREE.Sprite(makeGlowMat(0x6ee7b7, 0.85)); lGlow.scale.set(0.7, 0.7, 1); lGlow.position.set(0.01, 1.66, 0.06);
      lStaff.add(lGlow);
      lStaff.position.set(-0.34, 0.06, 0.22); weapon = lStaff; aura = lGlow; root.add(lStaff);
      cape = makeFlowingCape(0.44, 0.74, 1.06, 0.34, ivory, 6);
      cape.position.set(0, 1.12, -0.1); root.add(cape);
    } else if (unitId === 'goblin_raider') {
      var gobSkin = makeMat({ color: 0x65a30d, roughness: 0.72 });
      var gCloth = makeMat({ color: 0x713f12, roughness: 0.84 });
      var hg = makeHumanoidBody({ armorMat: gCloth, clothMat: gCloth, trimMat: brass, skinMat: gobSkin, pauldronSize: 0.09 });
      hg.group.scale.set(1.0, 0.84, 1.0); hg.group.rotation.x = 0.2; root.add(hg.group);
      [-1, 1].forEach(function (s) {
        var ear = taperedTube([[s * 0.13, 1.24, 0], [s * 0.32, 1.32, -0.06]], 0.04, 0.008, 8, 8, gobSkin);
        root.add(ear);
      });
      weapon = makeBlade(0.6, 0.15, 0.025, darkSteel, gCloth);
      weapon.position.set(-0.32, 0.72, 0.28); weapon.rotation.set(0.42, 0, -0.18); root.add(weapon);
      var buck = makeShield('buckler', gCloth, darkSteel, brass);
      buck.position.set(0.32, 0.72, 0.24); root.add(buck);
    } else if (unitId === 'skeleton_knight') {
      var boneMat = makeMat({ color: 0xe2e8f0, roughness: 0.66, metalness: 0.08 });
      var rust = makeMat({ color: 0x475569, metalness: 0.72, roughness: 0.48 }, 'steel');
      var hs = makeHumanoidBody({ armorMat: rust, clothMat: obsidian, trimMat: boneMat, skinMat: boneMat, pauldronSize: 0.13 });
      root.add(hs.group);
      [-1, 1].forEach(function (s) {
        var e = sculptSphere(0.032, 10, 8, null, new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
        e.position.set(s * 0.058, 1.38, 0.13); root.add(e);
      });
      weapon = makeBlade(0.86, 0.11, 0.024, rust, boneMat);
      weapon.position.set(-0.34, 0.78, 0.28); weapon.rotation.set(0.36, 0.05, -0.15); root.add(weapon);
      var tSh = makeShield('tower', rust, boneMat, darkSteel);
      tSh.position.set(0.36, 0.8, 0.26); tSh.rotation.y = 0.34; root.add(tSh);
      cape = makeFlowingCape(0.4, 0.6, 0.9, 0.26, obsidian, 5);
      cape.position.set(0, 1.1, -0.1); root.add(cape);
    } else if (unitId === 'shadow_archer') {
      var saCloth = makeMat({ color: 0x312e81, roughness: 0.78 }, 'cloth', 0x312e81);
      var hsa = makeHumanoidBody({ armorMat: darkSteel, clothMat: saCloth, trimMat: makeMat({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.5 }), skinMat: obsidian, robe: true, pauldronSize: 0.11 });
      root.add(hsa.group);
      var saHood = lathe([[0.005, 0.34], [0.1, 0.22], [0.19, 0.04], [0.2, -0.14]], 20, saCloth);
      saHood.position.set(0, 1.42, -0.02); saHood.rotation.x = -0.2; root.add(saHood);
      var sb = new THREE.Group();
      sb.add(taperedTube([[0, -0.5, -0.08], [0, -0.28, 0.14], [0, 0, 0.22], [0, 0.28, 0.14], [0, 0.5, -0.08]], 0.028, 0.024, 22, 10, obsidian));
      sb.add(tube([[0, -0.49, -0.08], [0, 0, -0.08], [0, 0.49, -0.08]], 0.008, 6, 6, new THREE.MeshBasicMaterial({ color: 0xf43f5e })));
      sb.position.set(0.32, 0.88, 0.3); weapon = sb; root.add(sb);
      cape = makeFlowingCape(0.38, 0.58, 0.88, 0.32, saCloth, 5);
      cape.position.set(0, 1.1, -0.1); root.add(cape);
    } else if (unitId === 'obsidian_golem') {
      var rockMat = makeMat({ color: 0x1e1b4b, metalness: 0.38, roughness: 0.42 }, 'obsidian');
      var fissureMat = new THREE.MeshBasicMaterial({ color: 0xc084fc });
      var deform = function (x, y, z) { var d = 1 + 0.14 * Math.sin(x * 11 + y * 9) * Math.cos(z * 12); return [x * d, y * d, z * d]; };
      [-1, 1].forEach(function (side) {
        var gLeg = sculptSphere(0.18, 16, 12, deform, rockMat); gLeg.scale.set(0.9, 1.4, 0.9); gLeg.position.set(side * 0.22, 0.26, 0); root.add(gLeg);
        var gSh = sculptSphere(0.26, 18, 14, deform, rockMat); gSh.position.set(side * 0.42, 1.16, -0.02); root.add(gSh);
        var gArm = taperedTube([[side * 0.44, 1.05, 0], [side * 0.54, 0.7, 0.12], [side * 0.48, 0.4, 0.26]], 0.16, 0.13, 12, 12, rockMat);
        root.add(gArm);
        var fist = sculptSphere(0.19, 14, 12, deform, rockMat); fist.position.set(side * 0.48, 0.36, 0.32); root.add(fist);
      });
      var gTorso = sculptSphere(0.42, 22, 18, function (x, y, z) { return [x * 1.12, y * 1.18, z * 0.88]; }, rockMat);
      gTorso.position.set(0, 0.96, 0); root.add(gTorso);
      var gCore = sculptSphere(0.14, 16, 12, null, fissureMat); gCore.position.set(0, 0.98, 0.32); root.add(gCore);
      var gHead = sculptSphere(0.19, 16, 14, deform, rockMat); gHead.position.set(0, 1.46, 0.08); root.add(gHead);
      aura = new THREE.Sprite(makeGlowMat(0xa855f7, 0.7)); aura.scale.set(0.9, 0.9, 1); aura.position.set(0, 0.98, 0.36); root.add(aura);
      weapon = new THREE.Group();
    } else if (unitId === 'dragon_boss') {
      var dScale = makeMat({ color: 0x18181b, metalness: 0.55, roughness: 0.32 }, 'obsidian');
      var dBelly = makeMat({ color: 0x9a3412, emissive: 0xea580c, emissiveIntensity: 0.45, roughness: 0.4 }, 'magma');
      var dGold = makeMat({ color: 0xd97706, metalness: 0.85, roughness: 0.22 }, 'brass');
      var dBody = taperedTube([[0, 0.28, -0.62], [0, 0.42, -0.25], [0, 0.82, 0.02], [0, 1.24, 0.16], [0, 1.54, 0.34]], 0.12, 0.28, 22, 14, dScale);
      root.add(dBody);
      var chest = sculptSphere(0.34, 20, 16, function (x, y, z) { return [x * 0.98, y * 1.15, z * 0.92]; }, dBelly);
      chest.position.set(0, 0.88, 0.18); root.add(chest);
      var tail = taperedTube([[0, 0.34, -0.4], [-0.28, 0.18, -0.78], [-0.62, 0.22, -0.96], [-0.88, 0.42, -0.82]], 0.16, 0.03, 20, 10, dScale);
      root.add(tail);
      var dHead = sculptSphere(0.24, 18, 14, function (x, y, z) { return [x * 0.92, y * 0.86, z * 1.48]; }, dScale);
      dHead.position.set(0, 1.58, 0.48); root.add(dHead);
      var jaw = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 12), dBelly);
      jaw.rotation.x = Math.PI * 0.55; jaw.position.set(0, 1.46, 0.68); root.add(jaw);
      [-1, 1].forEach(function (side) {
        var eye = sculptSphere(0.036, 10, 8, null, new THREE.MeshBasicMaterial({ color: 0xfde047 }));
        eye.position.set(side * 0.12, 1.66, 0.58); root.add(eye);
        var dHorn = taperedTube([[side * 0.14, 1.72, 0.4], [side * 0.28, 1.98, 0.18], [side * 0.34, 2.18, -0.08]], 0.052, 0.012, 14, 8, dGold);
        root.add(dHorn);
        var dw = makeWing(1.12, 0.92, dScale, dBelly, side < 0);
        dw.position.set(side * 0.18, 1.15, -0.08); dw.rotation.y = side * -0.18; root.add(dw);
        var claw = taperedTube([[side * 0.26, 0.42, 0.12], [side * 0.36, 0.16, 0.22], [side * 0.34, 0.04, 0.34]], 0.1, 0.06, 10, 10, dScale);
        root.add(claw);
      });
      for (var si = 0; si < 5; si++) {
        var sp = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 8), dGold);
        sp.position.set(0, 1.38 - si * 0.18, 0.04 - si * 0.14); sp.rotation.x = -0.65;
        root.add(sp);
      }
      aura = new THREE.Sprite(makeGlowMat(0xf97316, 0.72)); aura.scale.set(1.25, 1.25, 1); aura.position.set(0, 1.48, 0.72); root.add(aura);
      weapon = jaw;
    }

    return { root: root, weapon: weapon, cape: cape, aura: aura };
  }

  function buildUnitMesh(unitId, options) {
    var opts = options || {};
    var starTier = Math.max(1, Math.min(3, opts.star || 1));
    var team = opts.team === 'enemy' ? 'enemy' : 'player';
    var def = UNIT_DEFS[unitId] || UNIT_DEFS.vanguard;

    var group = new THREE.Group();
    group.name = 'unit_' + unitId;
    var scaleMul = (def.scale || 1.0) * (starTier === 3 ? 1.14 : (starTier === 2 ? 1.06 : 1.0));

    var ped = makePedestal(starTier, team, Math.max(0.9, Math.min(1.3, def.scale || 1.0)));
    group.add(ped.group);

    var body = new THREE.Group();
    body.position.y = ped.topY;
    var built = buildChampionModel(unitId);
    body.add(built.root);
    body.scale.setScalar(scaleMul);
    if (team === 'player') body.rotation.y = Math.PI;
    group.add(body);

    var state = 'idle';
    var stateTime = 0;
    var baseBodyY = ped.topY;
    var baseWeaponRotX = built.weapon ? built.weapon.rotation.x : 0;

    function setState(next) {
      if (state === next) return;
      state = next || 'idle';
      stateTime = 0;
    }

    function update(t, dt) {
      var step = Math.min(dt || 0.016, 0.05);
      stateTime += step;
      if (ped.runeRing) ped.runeRing.rotation.z += step * (starTier === 3 ? 0.9 : 0.35);

      if (state === 'idle') {
        body.position.y = baseBodyY + Math.sin(t * 2.4 + (scaleMul * 3)) * 0.025;
        body.rotation.x = 0; body.rotation.z = 0;
        if (built.cape) built.cape.rotation.x = 0.06 + Math.sin(t * 2.1) * 0.05;
        if (built.weapon) built.weapon.rotation.x = baseWeaponRotX + Math.sin(t * 2.4) * 0.04;
      } else if (state === 'move') {
        body.position.y = baseBodyY + Math.abs(Math.sin(t * 10)) * 0.08;
        body.rotation.x = 0.14;
        body.rotation.z = Math.sin(t * 10) * 0.06;
        if (built.cape) built.cape.rotation.x = 0.24 + Math.sin(t * 10) * 0.08;
      } else if (state === 'attack') {
        var swing = Math.sin(Math.min(1, stateTime * 5.2) * Math.PI);
        body.position.y = baseBodyY + swing * 0.06;
        body.rotation.x = swing * 0.22;
        if (built.weapon) built.weapon.rotation.x = baseWeaponRotX + swing * 0.95;
        if (stateTime > 0.36) setState('idle');
      } else if (state === 'cast') {
        var pulse = Math.sin(Math.min(1, stateTime * 3.0) * Math.PI);
        body.position.y = baseBodyY + pulse * 0.18;
        body.rotation.x = -pulse * 0.12;
        if (built.aura) built.aura.scale.multiplyScalar(1 + Math.sin(t * 18) * 0.015);
        if (stateTime > 0.55) setState('idle');
      } else if (state === 'hit') {
        var recoil = Math.max(0, 1 - stateTime * 4.5);
        body.rotation.x = -recoil * 0.28;
        body.position.y = baseBodyY + recoil * 0.04;
        if (stateTime > 0.24) setState('idle');
      } else if (state === 'dead') {
        var fall = Math.min(1, stateTime * 2.6);
        body.rotation.x = -fall * Math.PI * 0.48;
        body.position.y = baseBodyY * (1 - fall * 0.65);
        group.scale.setScalar(Math.max(0.01, 1 - Math.max(0, stateTime - 0.5) * 1.4));
      } else if (state === 'victory') {
        body.position.y = baseBodyY + Math.abs(Math.sin(t * 5.5)) * 0.16;
        body.rotation.z = Math.sin(t * 4) * 0.06;
      }
      if (built.aura && built.aura.isMesh) built.aura.rotation.y += step * 1.5;
    }

    return {
      group: group,
      body: body,
      weapon: built.weapon,
      cape: built.cape,
      aura: built.aura,
      pedestal: ped.group,
      ring: ped.ring,
      starTier: starTier,
      setState: setState,
      update: update
    };
  }

  function makeOctagonShape(radius) {
    var s = new THREE.Shape();
    for (var i = 0; i < 8; i++) {
      var a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      var x = Math.cos(a) * radius, y = Math.sin(a) * radius;
      if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
    }
    s.closePath();
    return s;
  }

  function makeRoundedRectShape(w, h, r) {
    var s = new THREE.Shape(), hw = w * 0.5, hh = h * 0.5;
    s.moveTo(-hw + r, -hh);
    s.lineTo(hw - r, -hh); s.quadraticCurveTo(hw, -hh, hw, -hh + r);
    s.lineTo(hw, hh - r); s.quadraticCurveTo(hw, hh, hw - r, hh);
    s.lineTo(-hw + r, hh); s.quadraticCurveTo(-hw, hh, -hw, hh - r);
    s.lineTo(-hw, -hh + r); s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
    return s;
  }

  function buildBrazier(x, z, brassMat, obsidianMat) {
    var g = new THREE.Group();
    g.position.set(x, 0, z);
    var stand = lathe([
      [0.01, -0.35], [0.48, -0.35], [0.42, -0.22], [0.22, -0.05],
      [0.16, 0.35], [0.22, 0.65], [0.42, 0.85], [0.48, 0.96], [0.36, 0.98], [0.28, 0.82], [0.01, 0.78]
    ], 24, obsidianMat);
    g.add(stand);
    var trim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.036, 10, 28), brassMat);
    trim.rotation.x = Math.PI * 0.5; trim.position.y = 0.94; g.add(trim);
    var coals = sculptSphere(0.28, 14, 10, null, new THREE.MeshBasicMaterial({ color: 0xea580c }));
    coals.scale.set(1, 0.4, 1); coals.position.y = 0.88; g.add(coals);
    var flame = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.58, 14), new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.92 }));
    flame.position.y = 1.18; g.add(flame);
    var innerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.38, 12), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    innerFlame.position.y = 1.1; g.add(innerFlame);
    var glow = new THREE.Sprite(makeGlowMat(0xf59e0b, 0.82));
    glow.scale.set(1.5, 1.5, 1); glow.position.y = 1.25; g.add(glow);
    var light = new THREE.PointLight(0xff9e44, 1.35, 11, 1.7);
    light.position.set(0, 1.45, 0); g.add(light);
    return { group: g, flame: flame, innerFlame: innerFlame, glow: glow, light: light };
  }

  function buildArena(scene, cols, rows, tileSize) {
    cols = cols || 5; rows = rows || 6; tileSize = tileSize || 1.45;
    var group = new THREE.Group();
    group.name = 'mac_arena';

    var woodMat = makeMat({ color: 0x3b2416, roughness: 0.52, metalness: 0.08 }, 'woodWalnut');
    var brassMat = makeMat({ color: 0xd4a442, roughness: 0.28, metalness: 0.86 }, 'brass');
    var marbleMat = makeMat({ color: 0xe6dcc8, roughness: 0.34, metalness: 0.08 }, 'marbleLight');
    var slateMat = makeMat({ color: 0x2a3140, roughness: 0.42, metalness: 0.16 }, 'slateDark');
    var floorMat = makeMat({ color: 0x1e222d, roughness: 0.88, metalness: 0.06 }, 'stoneFloor');
    var obsidianMat = makeMat({ color: 0x1f1b2e, roughness: 0.32, metalness: 0.35 }, 'obsidian');

    var floor = lathe([[0.01, -0.92], [18, -0.92], [18, -0.82], [9.5, -0.78], [8.8, -0.62], [0.01, -0.62]], 48, floorMat);
    group.add(floor);

    var boardW = cols * tileSize, boardH = rows * tileSize;
    var octRadius = Math.max(boardW, boardH) * 0.72 + 1.25;
    var plinth = extrudeShape(makeOctagonShape(octRadius), { depth: 0.44, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.16, bevelSegments: 4 }, woodMat, false);
    plinth.rotation.x = Math.PI * 0.5; plinth.position.y = -0.14;
    group.add(plinth);

    var brassTrim = new THREE.Mesh(new THREE.TorusGeometry(octRadius * 0.94, 0.065, 10, 8), brassMat);
    brassTrim.rotation.set(Math.PI * 0.5, 0, Math.PI / 8); brassTrim.position.y = -0.12;
    group.add(brassTrim);

    var innerBezel = extrudeShape(makeRoundedRectShape(boardW + 0.58, boardH + 0.58, 0.24), { depth: 0.16, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.05, bevelSegments: 3 }, brassMat, false);
    innerBezel.rotation.x = Math.PI * 0.5; innerBezel.position.y = -0.02;
    group.add(innerBezel);

    var boardTiles = [];
    var tileGeoShape = makeRoundedRectShape(tileSize * 0.93, tileSize * 0.93, 0.09);
    for (var r = 0; r < rows; r++) {
      boardTiles[r] = [];
      for (var c = 0; c < cols; c++) {
        var x = (c - (cols - 1) * 0.5) * tileSize;
        var z = (r - (rows - 1) * 0.5) * tileSize;
        var isLight = (r + c) % 2 === 0;
        var tileMesh = extrudeShape(tileGeoShape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }, isLight ? marbleMat : slateMat, false);
        tileMesh.rotation.x = Math.PI * 0.5; tileMesh.position.set(x, -0.02, z);
        tileMesh.userData = { kind: 'board', row: r, col: c };
        group.add(tileMesh);

        var hlMat = new THREE.MeshBasicMaterial({
          color: r >= Math.floor(rows / 2) ? 0x10b981 : 0xef4444,
          transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false
        });
        var hl = new THREE.Mesh(new THREE.PlaneGeometry(tileSize * 0.9, tileSize * 0.9), hlMat);
        hl.rotation.x = -Math.PI * 0.5; hl.position.set(x, 0.015, z);
        group.add(hl);

        boardTiles[r][c] = { mesh: tileMesh, center: new THREE.Vector3(x, 0.0, z), highlightMesh: hl, row: r, col: c };
      }
    }

    var benchCount = 6, benchSpacing = tileSize * 0.96;
    var benchZ = ((rows - 1) * 0.5) * tileSize + tileSize * 1.38;
    var benchTray = extrudeShape(makeRoundedRectShape(benchCount * benchSpacing + 0.55, tileSize * 1.05, 0.22), { depth: 0.16, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.05, bevelSegments: 3 }, woodMat, false);
    benchTray.rotation.x = Math.PI * 0.5; benchTray.position.set(0, -0.04, benchZ);
    group.add(benchTray);

    var benchTiles = [];
    var benchShape = makeRoundedRectShape(benchSpacing * 0.88, tileSize * 0.78, 0.12);
    for (var i = 0; i < benchCount; i++) {
      var bx = (i - (benchCount - 1) * 0.5) * benchSpacing;
      var bMesh = extrudeShape(benchShape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }, i % 2 === 0 ? slateMat : marbleMat, false);
      bMesh.rotation.x = Math.PI * 0.5; bMesh.position.set(bx, -0.02, benchZ);
      bMesh.userData = { kind: 'bench', index: i };
      group.add(bMesh);

      var bHl = new THREE.Mesh(new THREE.PlaneGeometry(benchSpacing * 0.84, tileSize * 0.74), new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false }));
      bHl.rotation.x = -Math.PI * 0.5; bHl.position.set(bx, 0.015, benchZ);
      group.add(bHl);

      benchTiles.push({ mesh: bMesh, center: new THREE.Vector3(bx, 0.0, benchZ), highlightMesh: bHl, index: i });
    }

    var braziers = [], fireLights = [];
    var bxOff = boardW * 0.5 + 1.15, bzOff = boardH * 0.5 + 0.95;
    [[-bxOff, -bzOff], [bxOff, -bzOff], [-bxOff, bzOff], [bxOff, bzOff]].forEach(function (pos) {
      var br = buildBrazier(pos[0], pos[1], brassMat, obsidianMat);
      group.add(br.group); braziers.push(br); fireLights.push(br.light);
    });

    var dustCount = 90, dPos = new Float32Array(dustCount * 3);
    for (var d = 0; d < dustCount; d++) {
      dPos[d * 3] = (Math.random() - 0.5) * 14;
      dPos[d * 3 + 1] = Math.random() * 5.5 + 0.4;
      dPos[d * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    var dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    var glowAsset = resolveAsset('glowSprite');
    var dustMat = new THREE.PointsMaterial({ color: 0xfde68a, map: glowAsset ? glowAsset.map : undefined, size: 0.14, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false });
    var dustPoints = new THREE.Points(dustGeo, dustMat);
    group.add(dustPoints);

    if (scene && typeof scene.add === 'function') scene.add(group);
    return { group: group, boardTiles: boardTiles, benchTiles: benchTiles, braziers: braziers, fireLights: fireLights, dustPoints: dustPoints };
  }

  global.MacModels = {
    UNIT_DEFS: UNIT_DEFS,
    buildArena: buildArena,
    buildUnitMesh: buildUnitMesh
  };
})(window);
