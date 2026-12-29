(function (global) {
  'use strict';

  var ADV_BASE = 'https://cdn.jsdelivr.net/gh/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0@main/addons/kaykit_character_pack_adventures/Characters/gltf/';
  var SKEL_BASE = 'https://cdn.jsdelivr.net/gh/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0@main/addons/kaykit_character_pack_skeletons/Characters/gltf/';

  var MODEL_URLS = {
    Knight: ADV_BASE + 'Knight.glb',
    Barbarian: ADV_BASE + 'Barbarian.glb',
    Mage: ADV_BASE + 'Mage.glb',
    Rogue: ADV_BASE + 'Rogue.glb',
    Rogue_Hooded: ADV_BASE + 'Rogue_Hooded.glb',
    Skeleton_Warrior: SKEL_BASE + 'Skeleton_Warrior.glb',
    Skeleton_Mage: SKEL_BASE + 'Skeleton_Mage.glb',
    Skeleton_Rogue: SKEL_BASE + 'Skeleton_Rogue.glb',
    Skeleton_Minion: SKEL_BASE + 'Skeleton_Minion.glb'
  };

  var UNIT_DEFS = {
    vanguard: {
      id: 'vanguard', name: 'Hiệp Sĩ Vệ Binh', cost: 1, origins: ['hoang-gia'], classes: ['ho-ve'],
      hp: 700, atk: 48, armor: 38, range: 1, aspd: 0.74, mana: 80,
      skillName: 'Thuẫn Kích Hoàng Gia', skillType: 'shield_slam',
      skillDesc: 'Đập khiên tạo lá chắn 200 và gây sát thương cận chiến xung quanh.',
      color: '#2563eb', accentColor: '#f0c45c', role: 'melee', scale: 1.0,
      modelKey: 'Knight', tint: 0xdbeafe, emissiveTint: 0x0b1f44
    },
    archer: {
      id: 'archer', name: 'Cung Thủ Rừng', cost: 1, origins: ['rung-xanh'], classes: ['xa-thu'],
      hp: 470, atk: 58, armor: 18, range: 4, aspd: 0.9, mana: 70,
      skillName: 'Mưa Tên Rừng Sâu', skillType: 'volley',
      skillDesc: 'Bắn loạt 3 mũi tên xuyên giáp vào các mục tiêu phía trước.',
      color: '#10b981', accentColor: '#fbbf24', role: 'ranged', scale: 0.98,
      modelKey: 'Rogue_Hooded', tint: 0xa7f3d0, emissiveTint: 0x052e20
    },
    imp: {
      id: 'imp', name: 'Tiểu Quỷ Lửa', cost: 1, origins: ['hoa-nguc'], classes: ['phap-su'],
      hp: 450, atk: 52, armor: 16, range: 3, aspd: 0.8, mana: 65,
      skillName: 'Cầu Lửa Tinh Nghịch', skillType: 'fireball',
      skillDesc: 'Phóng cầu lửa phát nổ gây sát thương phép diện hẹp.',
      color: '#ef4444', accentColor: '#fb923c', role: 'mage', scale: 0.9,
      modelKey: 'Skeleton_Mage', tint: 0xfca5a5, emissiveTint: 0x7c2d12
    },
    assassin: {
      id: 'assassin', name: 'Sát Thủ Đêm', cost: 2, origins: ['bong-dem'], classes: ['xa-thu'],
      hp: 560, atk: 76, armor: 22, range: 1, aspd: 1.1, mana: 60,
      skillName: 'Ảnh Trảm', skillType: 'shadow_strike',
      skillDesc: 'Lướt tới mục tiêu yếu máu nhất, chém chí mạng bằng song đao.',
      color: '#7c3aed', accentColor: '#38bdf8', role: 'melee', scale: 1.0,
      modelKey: 'Rogue', tint: 0xc4b5fd, emissiveTint: 0x2e1065
    },
    treant: {
      id: 'treant', name: 'Cổ Thụ Vệ', cost: 2, origins: ['rung-xanh'], classes: ['ho-ve'],
      hp: 950, atk: 54, armor: 46, range: 1, aspd: 0.64, mana: 85,
      skillName: 'Rễ Cây Sinh Mệnh', skillType: 'root_heal',
      skillDesc: 'Nở sóng linh lực hồi máu cho bản thân và đồng minh lân cận.',
      color: '#16a34a', accentColor: '#86efac', role: 'melee', scale: 1.12,
      modelKey: 'Barbarian', tint: 0x86efac, emissiveTint: 0x052e16
    },
    pyromancer: {
      id: 'pyromancer', name: 'Hỏa Pháp Sư', cost: 2, origins: ['hoa-nguc'], classes: ['phap-su'],
      hp: 540, atk: 70, armor: 20, range: 4, aspd: 0.78, mana: 75,
      skillName: 'Cột Lửa Địa Ngục', skillType: 'meteor',
      skillDesc: 'Triệu hồi thiên thạch lửa nổ tung gây sát thương phép diện rộng.',
      color: '#dc2626', accentColor: '#fde047', role: 'mage', scale: 1.0,
      modelKey: 'Mage', tint: 0xfca5a5, emissiveTint: 0x7f1d1d
    },
    paladin: {
      id: 'paladin', name: 'Thánh Kỵ Sĩ', cost: 3, origins: ['hoang-gia'], classes: ['ho-ve'],
      hp: 1080, atk: 74, armor: 55, range: 1, aspd: 0.72, mana: 80,
      skillName: 'Thánh Chùy Phán Quyết', skillType: 'divine_aegis',
      skillDesc: 'Ban khiên thánh cho toàn đội và giáng sóng ánh sáng quanh bản thân.',
      color: '#f59e0b', accentColor: '#fef3c7', role: 'melee', scale: 1.12,
      modelKey: 'Knight', tint: 0xfde68a, emissiveTint: 0x713f12
    },
    shadow_mage: {
      id: 'shadow_mage', name: 'Hắc Pháp Sư', cost: 3, origins: ['bong-dem'], classes: ['phap-su'],
      hp: 640, atk: 90, armor: 24, range: 4, aspd: 0.82, mana: 75,
      skillName: 'Hố Đen Hư Vô', skillType: 'void_nova',
      skillDesc: 'Phóng nổ hư vô lan rộng gây sát thương phép cực lớn.',
      color: '#6d28d9', accentColor: '#e879f9', role: 'mage', scale: 1.04,
      modelKey: 'Skeleton_Mage', tint: 0xd8b4fe, emissiveTint: 0x3b0764
    },
    fire_ranger: {
      id: 'fire_ranger', name: 'Xạ Thủ Rồng', cost: 3, origins: ['hoa-nguc'], classes: ['xa-thu'],
      hp: 650, atk: 96, armor: 26, range: 4, aspd: 0.98, mana: 70,
      skillName: 'Nỏ Rồng Rực Cháy', skillType: 'dragon_shot',
      skillDesc: 'Bắn tên rồng rực cháy gây sát thương bùng nổ và xuyên giáp.',
      color: '#ea580c', accentColor: '#fef08a', role: 'ranged', scale: 1.02,
      modelKey: 'Rogue_Hooded', tint: 0xfdba74, emissiveTint: 0x7c2d12
    },
    sylvan_queen: {
      id: 'sylvan_queen', name: 'Nữ Hoàng Tinh Linh', cost: 4, origins: ['rung-xanh'], classes: ['phap-su'],
      hp: 840, atk: 108, armor: 30, range: 4, aspd: 0.88, mana: 80,
      skillName: 'Liên Hoa Thần Lâm', skillType: 'lotus_bloom',
      skillDesc: 'Hoa sen thần nở rộ: hồi máu toàn đội và gây sát thương phép diện rộng.',
      color: '#059669', accentColor: '#fde68a', role: 'mage', scale: 1.08,
      modelKey: 'Mage', tint: 0x5eead4, emissiveTint: 0x064e3b
    },
    goblin_raider: {
      id: 'goblin_raider', name: 'Goblin Cướp Bóc', cost: 0, origins: ['bong-dem'], classes: ['xa-thu'],
      hp: 420, atk: 38, armor: 15, range: 1, aspd: 0.86, mana: 90,
      skillName: 'Chém Lén', skillType: 'cleave',
      skillDesc: 'Đòn chém nhanh bằng dao răng cưa.',
      color: '#84cc16', accentColor: '#d97706', role: 'melee', scale: 0.88,
      modelKey: 'Skeleton_Minion', tint: 0xbef264, emissiveTint: 0x1a2e05, isEnemy: true
    },
    skeleton_knight: {
      id: 'skeleton_knight', name: 'Hiệp Sĩ Xương', cost: 0, origins: ['bong-dem'], classes: ['ho-ve'],
      hp: 690, atk: 52, armor: 34, range: 1, aspd: 0.74, mana: 90,
      skillName: 'Kiếm Hắc Ám', skillType: 'cleave',
      skillDesc: 'Chém kiếm cổ gỉ sắt gây sát thương nặng.',
      color: '#94a3b8', accentColor: '#f43f5e', role: 'melee', scale: 1.0,
      modelKey: 'Skeleton_Warrior', tint: 0xcbd5e1, emissiveTint: 0x1e293b, isEnemy: true
    },
    shadow_archer: {
      id: 'shadow_archer', name: 'Cung Thủ Bóng Tối', cost: 0, origins: ['bong-dem'], classes: ['xa-thu'],
      hp: 470, atk: 62, armor: 16, range: 4, aspd: 0.9, mana: 80,
      skillName: 'Tên Đen', skillType: 'volley',
      skillDesc: 'Mũi tên tẩm bóng tối bay xuyên màn sương.',
      color: '#6366f1', accentColor: '#f43f5e', role: 'ranged', scale: 0.96,
      modelKey: 'Skeleton_Rogue', tint: 0xa5b4fc, emissiveTint: 0x1e1b4b, isEnemy: true
    },
    obsidian_golem: {
      id: 'obsidian_golem', name: 'Người Đá Hắc Diệu', cost: 0, origins: ['hoa-nguc'], classes: ['ho-ve'],
      hp: 1450, atk: 88, armor: 58, range: 1, aspd: 0.56, mana: 95,
      skillName: 'Địa Chấn Dung Nham', skillType: 'shield_slam',
      skillDesc: 'Nện tay đá xuống đất làm rung chuyển chiến trường.',
      color: '#4c1d95', accentColor: '#c084fc', role: 'melee', scale: 1.24,
      modelKey: 'Skeleton_Warrior', tint: 0x94a3b8, emissiveTint: 0x3b0764, isEnemy: true
    },
    dragon_boss: {
      id: 'dragon_boss', name: 'Hắc Long Chúa Tể', cost: 0, origins: ['hoa-nguc', 'bong-dem'], classes: ['phap-su'],
      hp: 3400, atk: 145, armor: 65, range: 3, aspd: 0.7, mana: 90,
      skillName: 'Hơi Thở Tận Thế', skillType: 'boss_breath',
      skillDesc: 'Khạc ngọn lửa hắc ám thiêu đốt toàn bộ đội hình địch.',
      color: '#3b152a', accentColor: '#f97316', role: 'boss', scale: 1.48,
      modelKey: 'Skeleton_Mage', tint: 0xfb7185, emissiveTint: 0x881337, isEnemy: true
    }
  };

  var modelCache = {};
  var preloadPromise = null;
  var texCache = {};
  var geoCache = {};
  var matCache = {};
  var portraitCache = {};

  function getHelperTex(name, arg) {
    var cacheKey = arg !== undefined ? (name + '_' + arg) : name;
    if (texCache[cacheKey]) return texCache[cacheKey];
    var A = global.MacAssets;
    if (A && typeof A[name] === 'function') {
      try {
        var t = A[name](arg);
        if (t) { texCache[cacheKey] = t; return t; }
      } catch (e) {}
    }
    if (typeof document === 'undefined' || !global.THREE) return null;
    if (name === 'hexTileTex' || name === 'arenaDeckTex') return null;

    var cv = document.createElement('canvas');
    cv.width = name === 'ringTex' ? 128 : 64;
    cv.height = cv.width;
    var ctx = cv.getContext('2d');
    var c = cv.width * 0.5;
    if (name === 'shadowTex') {
      var sg = ctx.createRadialGradient(c, c, 4, c, c, c);
      sg.addColorStop(0, 'rgba(2,5,12,0.78)');
      sg.addColorStop(0.6, 'rgba(2,5,12,0.34)');
      sg.addColorStop(1, 'rgba(2,5,12,0)');
      ctx.fillStyle = sg; ctx.fillRect(0, 0, cv.width, cv.height);
    } else if (name === 'ringTex') {
      ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(c, c, c * 0.8, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2.5;
      ctx.setLineDash([10, 10]);
      ctx.beginPath(); ctx.arc(c, c, c * 0.65, 0, Math.PI * 2); ctx.stroke();
    } else {
      var gg = ctx.createRadialGradient(c, c, 1, c, c, c);
      gg.addColorStop(0, 'rgba(255,255,255,1)');
      gg.addColorStop(0.35, 'rgba(255,245,210,0.6)');
      gg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gg; ctx.fillRect(0, 0, cv.width, cv.height);
    }
    var tex = new THREE.CanvasTexture(cv);
    texCache[cacheKey] = tex;
    return tex;
  }

  // Hide extra duplicate weapons/shields bundled inside KayKit .glb files
  function filterWeapons(model, unitId, modelKey) {
    var weaponPattern = /(sword|blade|axe|dagger|knife|bow|crossbow|staff|wand|spellbook|book|shield|mug|bomb|quiver|arrow|club|mace|hammer|spear)/i;
    var keepPattern = null;

    if (modelKey === 'Knight') {
      keepPattern = unitId === 'paladin'
        ? /(2h_sword|sword_2h)/i
        : /(1h_sword|sword_1h|badge_shield|round_shield)/i;
    } else if (modelKey === 'Barbarian') {
      keepPattern = /(2h_axe|1h_axe|axe)/i;
    } else if (modelKey === 'Mage') {
      keepPattern = /(staff|wand)/i;
    } else if (modelKey === 'Rogue_Hooded') {
      keepPattern = /(crossbow|bow)/i;
    } else if (modelKey === 'Rogue') {
      keepPattern = /(dagger|knife)/i;
    } else if (modelKey === 'Skeleton_Warrior') {
      keepPattern = /(blade|sword|shield)/i;
    } else if (modelKey === 'Skeleton_Mage') {
      keepPattern = /(staff)/i;
    } else if (modelKey === 'Skeleton_Rogue') {
      keepPattern = /(crossbow|bow)/i;
    }

    var weaponMeshes = [];
    var keptCount = 0;
    model.traverse(function (node) {
      if (!node.isMesh) return;
      var nm = (node.name || '') + ' ' + (node.parent && node.parent.name ? node.parent.name : '');
      if (weaponPattern.test(nm)) {
        weaponMeshes.push(node);
        var keep = keepPattern ? keepPattern.test(nm) : true;
        // Avoid showing BOTH 1H and 2H crossbow/axe/shield duplicates
        if (keep && modelKey === 'Barbarian' && /offhand|shield/i.test(nm)) keep = false;
        if (keep && modelKey === 'Knight' && unitId !== 'paladin' && /rectangle_shield|spike_shield|2h/i.test(nm)) keep = false;
        if (keep && modelKey === 'Rogue_Hooded' && /2h_crossbow/i.test(nm) && weaponMeshes.length > 2) keep = false;
        node.visible = keep;
        if (keep) keptCount++;
      }
    });
    // Safety fallback: ensure at least 1 weapon remains visible if naming differs
    if (weaponMeshes.length > 0 && keptCount === 0) weaponMeshes[0].visible = true;
  }

  function styleCharacterMaterials(model, def, clonedMats) {
    model.traverse(function (node) {
      if (!node.isMesh || !node.material) return;
      var m = node.material.clone();
      if (m.map && global.THREE && THREE.sRGBEncoding !== undefined) {
        m.map.encoding = THREE.sRGBEncoding;
        m.map.generateMipmaps = true;
        m.map.anisotropy = 4;
        m.map.needsUpdate = true;
      }
      if (typeof m.roughness === 'number') m.roughness = 0.62;
      if (typeof m.metalness === 'number') m.metalness = 0.05;
      if (m.metalnessMap) m.metalnessMap = null;
      if (m.color) {
        if (def.tint) m.color.lerp(new THREE.Color(def.tint), 0.32);
        else m.color.setHex(0xf5f5f5);
      }
      if (m.map) {
        m.emissiveMap = m.map;
        m.emissive = new THREE.Color(0xffffff);
        m.emissiveIntensity = def.role === 'boss' ? 0.1 : 0.04;
      } else if (def.emissiveTint && m.emissive) {
        m.emissive.setHex(def.emissiveTint);
        m.emissiveIntensity = def.role === 'boss' ? 0.1 : 0.04;
      }
      node.material = m;
      if (clonedMats) clonedMats.push(m);
    });
  }

  // Render crisp 3D studio portraits of all playable champions using a single short-lived offscreen WebGLRenderer
  function renderAllPortraits() {
    if (typeof document === 'undefined' || !global.THREE) return;
    var ids = Object.keys(UNIT_DEFS).filter(function (id) { return !UNIT_DEFS[id].isEnemy && modelCache[UNIT_DEFS[id].modelKey]; });
    if (!ids.length) return;

    var size = 128;
    var offRenderer;
    try {
      offRenderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    } catch (e) {
      return;
    }
    offRenderer.setSize(size, size);
    offRenderer.setPixelRatio(1);
    offRenderer.outputEncoding = THREE.sRGBEncoding;
    offRenderer.toneMapping = THREE.LinearToneMapping;
    offRenderer.toneMappingExposure = 1.0;

    var pScene = new THREE.Scene();
    var pCam = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
    pCam.position.set(0.32, 1.0, 2.0);
    pCam.lookAt(0, 0.85, 0);

    pScene.add(new THREE.HemisphereLight(0xf1f5f9, 0x3b4252, 0.95));
    var key = new THREE.DirectionalLight(0xfff5e4, 1.55);
    key.position.set(2.5, 4, 3.5);
    pScene.add(key);
    var fill = new THREE.DirectionalLight(0x93c5fd, 0.75);
    fill.position.set(-2.5, 2.5, 2.0);
    pScene.add(fill);

    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      var def = UNIT_DEFS[id];
      var cached = modelCache[def.modelKey];
      if (!cached) continue;

      var clonedMats = [];
      var model = (THREE.SkeletonUtils && typeof THREE.SkeletonUtils.clone === 'function')
        ? THREE.SkeletonUtils.clone(cached.scene)
        : cached.scene.clone(true);
      filterWeapons(model, id, def.modelKey);
      styleCharacterMaterials(model, def, clonedMats);

      var s = cached.normScale * 1.02;
      model.scale.setScalar(s);
      model.position.y = -cached.minY * s;
      model.rotation.y = 0.28;
      pScene.add(model);

      offRenderer.clear();
      offRenderer.render(pScene, pCam);

      var cv = document.createElement('canvas');
      cv.width = size; cv.height = size;
      var c = cv.getContext('2d');
      var bg = c.createRadialGradient(size * 0.5, size * 0.38, 6, size * 0.5, size * 0.52, size * 0.72);
      bg.addColorStop(0, def.color);
      bg.addColorStop(0.7, '#0d1b33');
      bg.addColorStop(1, '#070d19');
      c.fillStyle = bg;
      c.fillRect(0, 0, size, size);
      c.drawImage(offRenderer.domElement, 0, 0, size, size);

      portraitCache[id] = cv;
      pScene.remove(model);
      for (var mi = 0; mi < clonedMats.length; mi++) clonedMats[mi].dispose();
    }

    offRenderer.dispose();
  }

  function preload(onProgress) {
    if (preloadPromise) {
      if (typeof onProgress === 'function') {
        var keys0 = Object.keys(MODEL_URLS);
        var loadedCount = 0;
        for (var k0 = 0; k0 < keys0.length; k0++) if (modelCache[keys0[k0]]) loadedCount++;
        onProgress(loadedCount, keys0.length);
      }
      return preloadPromise;
    }
    var keys = Object.keys(MODEL_URLS);
    var total = keys.length;
    var done = 0;

    if (!global.THREE || typeof THREE.GLTFLoader !== 'function') {
      if (typeof onProgress === 'function') onProgress(total, total);
      preloadPromise = Promise.resolve(modelCache);
      return preloadPromise;
    }

    var loader = new THREE.GLTFLoader();
    var tasks = keys.map(function (key) {
      return new Promise(function (resolve) {
        loader.load(
          MODEL_URLS[key],
          function (gltf) {
            var root = gltf.scene || gltf.scenes[0];
            var box = new THREE.Box3().setFromObject(root);
            var size = new THREE.Vector3();
            box.getSize(size);
            var h = size.y > 0.01 ? size.y : 1;
            var normScale = 1.28 / h;
            var minY = isFinite(box.min.y) ? box.min.y : 0;
            modelCache[key] = {
              scene: root,
              animations: gltf.animations || [],
              normScale: normScale,
              minY: minY
            };
            done++;
            if (typeof onProgress === 'function') onProgress(done, total);
            resolve();
          },
          undefined,
          function () {
            done++;
            if (typeof onProgress === 'function') onProgress(done, total);
            resolve();
          }
        );
      });
    });

    preloadPromise = Promise.all(tasks).then(function () {
      renderAllPortraits();
      return modelCache;
    });
    return preloadPromise;
  }

  function matchClip(animations, regex) {
    if (!animations || !animations.length) return null;
    for (var i = 0; i < animations.length; i++) {
      if (regex.test(animations[i].name)) return animations[i];
    }
    return null;
  }

  function makeFallbackMesh(def) {
    var g = new THREE.Group();
    var mat = new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.55, metalness: 0.25 });
    var body = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.25, 8), mat);
    body.position.y = 0.65;
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), mat);
    head.position.y = 1.35;
    g.add(body, head);
    return g;
  }

  function makePedestal(starTier, team, radiusScale) {
    var g = new THREE.Group();
    var r = 0.54 * (radiusScale || 1.0);

    if (!geoCache.shadowDisc) geoCache.shadowDisc = new THREE.CircleGeometry(0.82, 18);
    if (!matCache.shadowDisc) {
      matCache.shadowDisc = new THREE.MeshBasicMaterial({
        map: getHelperTex('shadowTex'), transparent: true, opacity: 0.92, depthWrite: false
      });
    }
    var shadow = new THREE.Mesh(geoCache.shadowDisc, matCache.shadowDisc);
    shadow.rotation.x = -Math.PI * 0.5;
    shadow.position.y = 0.012;
    shadow.scale.setScalar(radiusScale || 1.0);
    g.add(shadow);

    if (!geoCache.pedBase) geoCache.pedBase = new THREE.CylinderGeometry(0.51, 0.58, 0.14, 6);
    var pKey = 'ped_' + starTier;
    if (!matCache[pKey]) {
      var pCol = starTier === 3 ? 0xf5c542 : (starTier === 2 ? 0xcbd5e1 : 0x8f6239);
      matCache[pKey] = new THREE.MeshStandardMaterial({
        color: pCol, metalness: starTier >= 2 ? 0.82 : 0.58, roughness: starTier === 3 ? 0.24 : 0.42
      });
    }
    var base = new THREE.Mesh(geoCache.pedBase, matCache[pKey]);
    base.position.y = 0.07;
    base.scale.set(radiusScale || 1, 1, radiusScale || 1);
    g.add(base);

    if (!geoCache.teamRim) geoCache.teamRim = new THREE.TorusGeometry(0.53, 0.028, 6, 6);
    var rKey = 'rim_' + team + '_' + starTier;
    if (!matCache[rKey]) {
      var col = team === 'enemy' ? 0xef4444 : 0x0ac8b9;
      matCache[rKey] = new THREE.MeshBasicMaterial({ color: starTier === 3 && team === 'player' ? 0xfde047 : col });
    }
    var rim = new THREE.Mesh(geoCache.teamRim, matCache[rKey]);
    rim.rotation.set(Math.PI * 0.5, 0, Math.PI / 6);
    rim.position.y = 0.135;
    rim.scale.setScalar(radiusScale || 1.0);
    g.add(rim);

    var runeRing = null;
    if (starTier >= 2) {
      if (!geoCache.runePlane) geoCache.runePlane = new THREE.PlaneGeometry(1.58, 1.58);
      var rnKey = 'rn_' + team + '_' + starTier;
      if (!matCache[rnKey]) {
        matCache[rnKey] = new THREE.MeshBasicMaterial({
          map: getHelperTex('ringTex'),
          color: starTier === 3 ? 0xfde047 : (team === 'enemy' ? 0xf43f5e : 0x0ac8b9),
          transparent: true, opacity: starTier === 3 ? 0.85 : 0.45,
          blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
        });
      }
      runeRing = new THREE.Mesh(geoCache.runePlane, matCache[rnKey]);
      runeRing.rotation.x = -Math.PI * 0.5;
      runeRing.position.y = 0.022;
      runeRing.scale.setScalar(radiusScale || 1.0);
      g.add(runeRing);
    }

    return { group: g, topY: 0.14, runeRing: runeRing, radius: r };
  }

  function buildUnitMesh(unitId, options) {
    var opts = options || {};
    var starTier = Math.max(1, Math.min(3, opts.star || 1));
    var team = opts.team === 'enemy' ? 'enemy' : 'player';
    var def = UNIT_DEFS[unitId] || UNIT_DEFS.vanguard;
    var scaleMul = (def.scale || 1.0) * (starTier === 3 ? 1.12 : (starTier === 2 ? 1.05 : 1.0));
    var pedScale = Math.max(0.9, Math.min(1.3, def.scale || 1.0));

    var group = new THREE.Group();
    group.name = 'unit_' + unitId;

    var ped = makePedestal(starTier, team, pedScale);
    group.add(ped.group);

    var holder = new THREE.Group();
    holder.position.y = ped.topY;
    group.add(holder);

    var cached = modelCache[def.modelKey];
    var mixer = null;
    var actions = {};
    var currentAction = null;
    var clonedMats = [];
    var model;

    if (cached && global.THREE && THREE.SkeletonUtils && typeof THREE.SkeletonUtils.clone === 'function') {
      model = THREE.SkeletonUtils.clone(cached.scene);
      model.scale.setScalar(cached.normScale * scaleMul);
      model.position.y = -cached.minY * cached.normScale * scaleMul;

      filterWeapons(model, unitId, def.modelKey);
      styleCharacterMaterials(model, def, clonedMats);

      mixer = new THREE.AnimationMixer(model);
      var clips = cached.animations;
      var defs = {
        idle: /idle/i,
        move: /walk|run/i,
        attack: /melee_attack|1h_melee|2h_melee|shoot|slice|stab|chop|throw|attack/i,
        cast: /spellcast|cast/i,
        hit: /hit/i,
        dead: /death/i,
        victory: /cheer|victory|wave/i
      };
      for (var name in defs) {
        var clip = matchClip(clips, defs[name]);
        if (clip) {
          var act = mixer.clipAction(clip);
          if (name === 'attack' || name === 'cast' || name === 'hit' || name === 'dead') {
            act.setLoop(THREE.LoopOnce, 1);
            act.clampWhenFinished = name === 'dead';
          }
          actions[name] = act;
        }
      }
      if (actions.idle) {
        actions.idle.play();
        currentAction = actions.idle;
      }
    } else {
      model = makeFallbackMesh(def);
      model.scale.setScalar(scaleMul);
    }

    // Keep native +Z forward on model/holder so group.rotation.y = atan2(dx, dz) always faces target
    holder.rotation.y = 0;
    holder.add(model);
    if (team === 'player' && !opts.onBench) group.rotation.y = Math.PI;
    else group.rotation.y = 0;

    var hitMat = new THREE.SpriteMaterial({
      map: getHelperTex('glowTex'),
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var hitSprite = new THREE.Sprite(hitMat);
    hitSprite.position.set(0, 0.78 * scaleMul, 0.12);
    hitSprite.scale.set(1.25 * scaleMul, 1.25 * scaleMul, 1);
    group.add(hitSprite);

    var state = 'idle';
    var stateTime = 0;
    var hitTimer = 0;

    function playClip(name, fade) {
      if (!mixer) return;
      var next = actions[name] || actions.idle;
      if (!next) return;
      if (currentAction === next) {
        if (name === 'attack' || name === 'cast' || name === 'hit') next.reset().play();
        return;
      }
      if (currentAction) currentAction.fadeOut(fade || 0.14);
      next.reset().fadeIn(fade || 0.14).play();
      currentAction = next;
    }

    function setState(next) {
      if (next === state && next !== 'attack' && next !== 'cast' && next !== 'hit') return;
      state = next || 'idle';
      stateTime = 0;
      playClip(state, 0.12);
    }

    function triggerHit() {
      hitTimer = 0.22;
      hitMat.opacity = 0.72;
      if (state === 'idle') {
        state = 'hit'; stateTime = 0;
        if (actions.hit) playClip('hit', 0.06);
      }
    }

    function update(t, dt) {
      var step = Math.min(dt || 0.016, 0.05);
      stateTime += step;
      if (mixer) mixer.update(step);
      if (ped.runeRing) ped.runeRing.rotation.z += step * (starTier === 3 ? 1.15 : 0.45);
      if (hitTimer > 0) {
        hitTimer -= step;
        hitMat.opacity = Math.max(0, (hitTimer / 0.22) * 0.72);
      }
      if (!mixer) {
        if (state === 'idle') holder.position.y = ped.topY + Math.sin(t * 2.8) * 0.04;
        else if (state === 'move') holder.position.y = ped.topY + Math.abs(Math.sin(t * 11)) * 0.1;
      }
      if ((state === 'attack' && stateTime > 0.52) || (state === 'cast' && stateTime > 0.65) || (state === 'hit' && stateTime > 0.26)) {
        state = 'idle'; stateTime = 0;
        playClip('idle', 0.15);
      }
    }

    function dispose() {
      if (mixer) { mixer.stopAllAction(); mixer.uncacheRoot(model); }
      for (var i = 0; i < clonedMats.length; i++) clonedMats[i].dispose();
      hitMat.dispose();
    }

    return {
      group: group,
      mixer: mixer,
      body: holder,
      pedestal: ped.group,
      starTier: starTier,
      setState: setState,
      triggerHit: triggerHit,
      update: update,
      dispose: dispose
    };
  }

  function buildArena(scene, cols, rows, tileSize) {
    cols = cols || 5; rows = rows || 6; tileSize = tileSize || 1.5;
    var group = new THREE.Group();
    group.name = 'mac_hex_arena';

    var rowStep = tileSize * 0.87;
    var boardW = cols * tileSize + tileSize * 0.6;
    var boardH = rows * rowStep + tileSize * 0.6;

    var deckTex = getHelperTex('arenaDeckTex');
    var platR = Math.max(boardW, boardH) * 0.72 + 1.3;
    var platMat = new THREE.MeshStandardMaterial({
      color: deckTex ? 0xffffff : 0x0b1220,
      map: deckTex || undefined,
      roughness: 0.78, metalness: 0.16
    });
    var plat = new THREE.Mesh(new THREE.CylinderGeometry(platR, platR * 1.07, 0.58, 8), platMat);
    plat.position.y = -0.36; plat.rotation.y = Math.PI / 8;
    group.add(plat);

    var brassMat = new THREE.MeshStandardMaterial({ color: 0xc8aa6e, roughness: 0.3, metalness: 0.85 });
    var rim = new THREE.Mesh(new THREE.TorusGeometry(platR * 0.99, 0.085, 8, 8), brassMat);
    rim.rotation.set(Math.PI * 0.5, 0, Math.PI / 8); rim.position.y = -0.09;
    group.add(rim);

    var hexRadius = tileSize * 0.51;
    var tileGeo = new THREE.CylinderGeometry(hexRadius * 0.94, hexRadius, 0.16, 6);
    var hlGeo = new THREE.RingGeometry(hexRadius * 0.66, hexRadius * 0.93, 6);

    var pTex = getHelperTex('hexTileTex', 'player');
    var eTex = getHelperTex('hexTileTex', 'enemy');
    var bTex = getHelperTex('hexTileTex', 'bench');
    var playerMat = new THREE.MeshStandardMaterial({
      color: pTex ? 0xffffff : 0x142640, map: pTex || undefined, roughness: 0.62, metalness: 0.2
    });
    var enemyMat = new THREE.MeshStandardMaterial({
      color: eTex ? 0xffffff : 0x241730, map: eTex || undefined, roughness: 0.62, metalness: 0.2
    });
    var benchMat = new THREE.MeshStandardMaterial({
      color: bTex ? 0xffffff : 0x172235, map: bTex || undefined, roughness: 0.66, metalness: 0.18
    });
    var borderPlayer = new THREE.MeshBasicMaterial({ color: 0x0ac8b9 });
    var borderEnemy = new THREE.MeshBasicMaterial({ color: 0x9b3e5e });
    var borderGeo = new THREE.TorusGeometry(hexRadius * 0.92, 0.02, 4, 6);

    var boardTiles = [];
    for (var r = 0; r < rows; r++) {
      boardTiles[r] = [];
      var stagger = (r % 2 === 1 ? tileSize * 0.22 : -tileSize * 0.22);
      var z = (r - (rows - 1) * 0.5) * rowStep;
      for (var c = 0; c < cols; c++) {
        var x = (c - (cols - 1) * 0.5) * tileSize + stagger;
        var isPlayer = r >= Math.floor(rows / 2);
        var mesh = new THREE.Mesh(tileGeo, isPlayer ? playerMat : enemyMat);
        mesh.position.set(x, -0.08, z);
        mesh.userData = { kind: 'board', row: r, col: c };
        group.add(mesh);

        var brd = new THREE.Mesh(borderGeo, isPlayer ? borderPlayer : borderEnemy);
        brd.rotation.set(Math.PI * 0.5, 0, Math.PI / 6);
        brd.position.set(x, 0.008, z);
        group.add(brd);

        var hl = new THREE.Mesh(hlGeo, new THREE.MeshBasicMaterial({
          color: isPlayer ? 0x0ac8b9 : 0xef4444, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false
        }));
        hl.rotation.set(-Math.PI * 0.5, 0, Math.PI / 6);
        hl.position.set(x, 0.016, z);
        group.add(hl);

        boardTiles[r][c] = { mesh: mesh, highlightMesh: hl, center: new THREE.Vector3(x, 0, z), row: r, col: c };
      }
    }

    var benchCount = 6, benchSpacing = tileSize * 0.88;
    var benchZ = ((rows - 1) * 0.5) * rowStep + tileSize * 1.28;
    var benchBase = new THREE.Mesh(new THREE.CylinderGeometry(benchCount * benchSpacing * 0.55, benchCount * benchSpacing * 0.58, 0.16, 12), platMat);
    benchBase.scale.set(1, 1, 0.24);
    benchBase.position.set(0, -0.1, benchZ);
    group.add(benchBase);

    var bTileGeo = new THREE.CylinderGeometry(tileSize * 0.4, tileSize * 0.44, 0.14, 6);
    var bHlGeo = new THREE.RingGeometry(tileSize * 0.29, tileSize * 0.41, 6);
    var benchTiles = [];
    for (var i = 0; i < benchCount; i++) {
      var bx = (i - (benchCount - 1) * 0.5) * benchSpacing;
      var bm = new THREE.Mesh(bTileGeo, benchMat);
      bm.position.set(bx, -0.07, benchZ);
      bm.userData = { kind: 'bench', index: i };
      group.add(bm);

      var bhl = new THREE.Mesh(bHlGeo, new THREE.MeshBasicMaterial({
        color: 0xc8aa6e, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false
      }));
      bhl.rotation.set(-Math.PI * 0.5, 0, Math.PI / 6);
      bhl.position.set(bx, 0.016, benchZ);
      group.add(bhl);

      benchTiles.push({ mesh: bm, highlightMesh: bhl, center: new THREE.Vector3(bx, 0, benchZ), index: i });
    }

    // Warm corner sanctuary glow beacons
    var glowSpriteMat = new THREE.SpriteMaterial({
      map: getHelperTex('glowTex'), color: 0xf59e0b, transparent: true, opacity: 0.72,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    var ex = boardW * 0.5 + 0.8, ez = boardH * 0.5 + 0.5;
    [[-ex, -ez], [ex, -ez], [-ex, ez], [ex, ez]].forEach(function (pos) {
      var pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.65, 6), brassMat);
      pillar.position.set(pos[0], 0.22, pos[1]);
      group.add(pillar);
      var glow = new THREE.Sprite(glowSpriteMat);
      glow.position.set(pos[0], 0.68, pos[1]);
      glow.scale.set(1.25, 1.25, 1);
      group.add(glow);
    });

    var dustCount = 44, dPos = new Float32Array(dustCount * 3);
    for (var d = 0; d < dustCount; d++) {
      dPos[d * 3] = (Math.random() - 0.5) * 14;
      dPos[d * 3 + 1] = Math.random() * 4.5 + 0.4;
      dPos[d * 3 + 2] = (Math.random() - 0.5) * 12;
    }
    var dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    var dustMat = new THREE.PointsMaterial({
      color: 0xf0d78c, map: getHelperTex('glowTex'), size: 0.16,
      transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false
    });
    var dustPoints = new THREE.Points(dustGeo, dustMat);
    group.add(dustPoints);

    function setStageTheme(theme) {
      if (!theme) return;
      if (theme.dustColor !== undefined && dustMat.color) dustMat.color.set(theme.dustColor);
      if (theme.beaconColor !== undefined && glowSpriteMat.color) glowSpriteMat.color.set(theme.beaconColor);
    }

    if (scene && typeof scene.add === 'function') scene.add(group);
    return { group: group, boardTiles: boardTiles, benchTiles: benchTiles, dustPoints: dustPoints, setStageTheme: setStageTheme };
  }

  function drawPortrait(canvas, unitId) {
    if (!canvas || !canvas.getContext) return;
    var w = canvas.width || 96, h = canvas.height || 96;
    var ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    if (portraitCache[unitId]) {
      ctx.drawImage(portraitCache[unitId], 0, 0, w, h);
      return;
    }

    // Sleek dark Hextech crest placeholder before 3D models finish loading (NO yellow stick figures)
    var def = UNIT_DEFS[unitId] || UNIT_DEFS.vanguard;
    var g = ctx.createRadialGradient(w * 0.5, h * 0.42, 4, w * 0.5, h * 0.5, w * 0.7);
    g.addColorStop(0, def.color);
    g.addColorStop(0.75, '#0d1b33');
    g.addColorStop(1, '#070d19');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.strokeStyle = def.accentColor;
    ctx.lineWidth = Math.max(2, w * 0.03);
    ctx.beginPath();
    for (var i = 0; i < 6; i++) {
      var a = (Math.PI / 3) * i - Math.PI / 2;
      var px = Math.cos(a) * w * 0.24, py = Math.sin(a) * w * 0.24;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(7,13,25,0.65)';
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  global.MacModels = {
    UNIT_DEFS: UNIT_DEFS,
    MODEL_URLS: MODEL_URLS,
    preload: preload,
    renderAllPortraits: renderAllPortraits,
    renderPortraits: renderAllPortraits,
    buildArena: buildArena,
    buildUnitMesh: buildUnitMesh,
    drawPortrait: drawPortrait
  };
})(window);
