(function () {
  const VC = (window.VortexCity = window.VortexCity || {});
  const R_MIN = 2.2, R_K = 0.34, R_MAX = 24;
  const DEFAULT_LEVELS = [
    { minScore: 0, label: 'Lv 1', radiusBonus: 0 },
    { minScore: 25, label: 'Lv 2', radiusBonus: 0.4 },
    { minScore: 70, label: 'Lv 3', radiusBonus: 0.8 },
    { minScore: 150, label: 'Lv 4', radiusBonus: 1.2 },
    { minScore: 300, label: 'Lv 5', radiusBonus: 1.7 },
    { minScore: 550, label: 'Lv 6', radiusBonus: 2.2 },
    { minScore: 950, label: 'Lv 7', radiusBonus: 2.8 },
    { minScore: 1600, label: 'Lv 8', radiusBonus: 3.5 }
  ];
  const FALLBACK_SKIN = {
    id: 'ruby-red', name: 'Ruby Red', category: 'neon',
    coreColor: '#05020a', rimColor: '#ff2a5f', glowColor: '#ff6b8b', accentColor: '#ffd1dc', style: 'neon'
  };

  const texCache = {};

  function getLevels() {
    return (VC.Config && Array.isArray(VC.Config.LEVELS) && VC.Config.LEVELS.length) ? VC.Config.LEVELS : DEFAULT_LEVELS;
  }

  function getSkin(skinOrId) {
    if (skinOrId && typeof skinOrId === 'object' && skinOrId.rimColor) return skinOrId;
    const skins = VC.Config && VC.Config.SKINS;
    if (Array.isArray(skins)) {
      const found = skins.find((s) => s.id === skinOrId);
      if (found) return found;
      if (skins[0]) return skins[0];
    } else if (skins && typeof skins === 'object') {
      if (skins[skinOrId]) return skins[skinOrId];
      const first = Object.values(skins)[0];
      if (first) return first;
    }
    return FALLBACK_SKIN;
  }

  function makeCoreTexture(coreColor, rimColor) {
    const key = 'core_' + coreColor + '_' + rimColor;
    if (texCache[key]) return texCache[key];
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 64);
    g.addColorStop(0, '#010104');
    g.addColorStop(0.62, coreColor || '#05020a');
    g.addColorStop(0.88, '#140c1f');
    g.addColorStop(1, rimColor || '#ff2a5f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    texCache[key] = t;
    return t;
  }

  function makeGlowTexture(glowColor) {
    const key = 'glow_' + glowColor;
    if (texCache[key]) return texCache[key];
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 34, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.45, glowColor || '#ff6b8b');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    texCache[key] = t;
    return t;
  }

  function makeVortexTexture(rimColor, accentColor) {
    const key = 'vortex_' + rimColor + '_' + accentColor;
    if (texCache[key]) return texCache[key];
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    ctx.translate(64, 64);
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      for (let a = 0; a < 2.2; a += 0.15) {
        const r = 18 + a * 20;
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = i % 2 === 0 ? rimColor : accentColor;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }
    const t = new THREE.CanvasTexture(c);
    texCache[key] = t;
    return t;
  }

  function makeNameSprite(name, isPlayer) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 64;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 64);
    ctx.fillStyle = isPlayer ? 'rgba(15,23,42,0.82)' : 'rgba(15,23,42,0.64)';
    ctx.strokeStyle = isPlayer ? '#38bdf8' : 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    const r = 16;
    ctx.beginPath();
    ctx.moveTo(20 + r, 10); ctx.lineTo(236 - r, 10); ctx.quadraticCurveTo(236, 10, 236, 10 + r);
    ctx.lineTo(236, 54 - r); ctx.quadraticCurveTo(236, 54, 236 - r, 54);
    ctx.lineTo(20 + r, 54); ctx.quadraticCurveTo(20, 54, 20, 54 - r);
    ctx.lineTo(20, 10 + r); ctx.quadraticCurveTo(20, 10, 20 + r, 10);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.font = 'bold 26px Outfit, Fredoka, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = isPlayer ? '#fde047' : '#ffffff';
    ctx.fillText((name || 'Player').slice(0, 14), 128, 33);
    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sp = new THREE.Sprite(mat);
    sp.renderOrder = 20;
    return sp;
  }

  function buildCrown() {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xb45309, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.8 });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.55, 0.35, 12, 1, true), mat);
    g.add(band);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.45, 4), mat);
      tip.position.set(Math.cos(a) * 0.58, 0.35, Math.sin(a) * 0.58);
      g.add(tip);
    }
    g.visible = false;
    return g;
  }

  function calcLevelAndRadius(score) {
    const levels = getLevels();
    const s = Math.max(0, score || 0);
    let lvIdx = 0;
    for (let i = levels.length - 1; i >= 0; i--) {
      if (s >= levels[i].minScore) { lvIdx = i; break; }
    }
    const bonus = levels[lvIdx].radiusBonus || 0;
    const rawR = R_MIN + R_K * Math.sqrt(s) + bonus * 0.25;
    const radius = Math.min(R_MAX, rawR);
    return { level: lvIdx + 1, radius };
  }

  class HoleEntity {
    constructor(scene, opts) {
      this.scene = scene;
      this.id = opts.id || ('hole_' + Math.random().toString(36).slice(2, 7));
      this.name = opts.name || 'Player';
      this.isPlayer = !!opts.isPlayer;
      this.isBot = !!opts.isBot;
      this.skin = getSkin(opts.skinId);
      this.x = opts.x || 0;
      this.z = opts.z || 0;
      this.score = opts.score || 0;
      const initLR = calcLevelAndRadius(this.score);
      this.level = initLR.level;
      this.radius = initLR.radius;
      this.targetRadius = initLR.radius;
      this.maxLevel = this.level;
      this.maxRadius = this.radius;
      this.eatenCount = 0;
      this.carsEaten = 0;
      this.alive = true;
      this.isTop1 = false;
      this.spawnProtect = 0;
      this.respawnTimer = 0;
      this.dirX = 0; this.dirZ = 0;
      this.aiState = 'FORAGE';
      this.aiHuntId = null;
      this.aiHuntTimer = 0;
      this.aiHuntCooldown = 0;
      this.aiWanderAngle = Math.random() * Math.PI * 2;
      this.aiWanderTimer = 0;
      this.particles = [];
      this.shockwaves = [];
      this.fxNodes = {};

      this.group = new THREE.Group();
      this.group.position.set(this.x, 0, this.z);
      this.visualGroup = new THREE.Group();
      this.group.add(this.visualGroup);
      this.crown = buildCrown();
      this.group.add(this.crown);
      this.nameSprite = makeNameSprite(this.name, this.isPlayer);
      this.group.add(this.nameSprite);
      this.scene.add(this.group);

      this._buildVisuals();
      this._syncScale();
    }

    _clearVisuals() {
      while (this.visualGroup.children.length) {
        const ch = this.visualGroup.children[0];
        this.visualGroup.remove(ch);
      }
      this.fxNodes = {};
    }

    _buildVisuals() {
      this._clearVisuals();
      const s = this.skin;
      const rimCol = new THREE.Color(s.rimColor || '#ff2a5f');
      const glowCol = new THREE.Color(s.glowColor || s.rimColor || '#ff6b8b');
      const accCol = new THREE.Color(s.accentColor || '#ffffff');

      // Layer 1: Dark Abyss Core + inner depth rim
      const coreMesh = new THREE.Mesh(
        new THREE.CircleGeometry(1.0, 36),
        new THREE.MeshBasicMaterial({ map: makeCoreTexture(s.coreColor, s.rimColor), depthWrite: false })
      );
      coreMesh.rotation.x = -Math.PI / 2;
      coreMesh.position.y = 0.08;
      coreMesh.renderOrder = 2;
      this.visualGroup.add(coreMesh);

      const depthRim = new THREE.Mesh(
        new THREE.RingGeometry(0.84, 1.01, 36),
        new THREE.MeshBasicMaterial({ color: 0x05030a, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false })
      );
      depthRim.rotation.x = -Math.PI / 2;
      depthRim.position.y = 0.095;
      depthRim.renderOrder = 3;
      this.visualGroup.add(depthRim);

      // Layer 2: Animated Rim + Halo
      const torusMat = new THREE.MeshStandardMaterial({
        color: rimCol, emissive: glowCol, emissiveIntensity: 0.65, roughness: 0.3, metalness: 0.35
      });
      const torus = new THREE.Mesh(new THREE.TorusGeometry(1.03, 0.11, 10, 40), torusMat);
      torus.rotation.x = Math.PI / 2;
      torus.position.y = 0.13;
      this.visualGroup.add(torus);
      this.fxNodes.torus = torus;

      const halo = new THREE.Mesh(
        new THREE.RingGeometry(0.95, 1.42, 36),
        new THREE.MeshBasicMaterial({
          map: makeGlowTexture(s.glowColor || s.rimColor), transparent: true, opacity: 0.72,
          blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
        })
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 0.06;
      halo.renderOrder = 1;
      this.visualGroup.add(halo);
      this.fxNodes.halo = halo;

      // Skin-specific animated effects
      const cat = s.category || 'neon';
      const style = s.style || s.id || '';
      if (cat === 'scifi') {
        const vortex = new THREE.Mesh(
          new THREE.RingGeometry(0.55, 1.32, 36),
          new THREE.MeshBasicMaterial({
            map: makeVortexTexture(s.rimColor, s.accentColor), transparent: true, opacity: 0.85,
            blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
          })
        );
        vortex.rotation.x = -Math.PI / 2;
        vortex.position.y = 0.15;
        this.visualGroup.add(vortex);
        this.fxNodes.vortex = vortex;

        const starGroup = new THREE.Group();
        const starMat = new THREE.MeshBasicMaterial({ color: accCol });
        const starGeo = new THREE.OctahedronGeometry(0.08, 0);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const st = new THREE.Mesh(starGeo, starMat);
          st.position.set(Math.cos(a) * 1.24, 0.22 + (i % 2) * 0.1, Math.sin(a) * 1.24);
          starGroup.add(st);
        }
        this.visualGroup.add(starGroup);
        this.fxNodes.orbitGroup = starGroup;
      } else if (cat === 'elemental') {
        if (style.includes('frost') || s.id === 'frost-core') {
          const grp = new THREE.Group();
          const iceMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 0.5, roughness: 0.15 });
          const coneGeo = new THREE.ConeGeometry(0.11, 0.36, 4);
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            const c = new THREE.Mesh(coneGeo, iceMat);
            c.position.set(Math.cos(a) * 1.12, 0.22, Math.sin(a) * 1.12);
            c.rotation.z = -Math.cos(a) * 0.45;
            c.rotation.x = Math.sin(a) * 0.45;
            grp.add(c);
          }
          this.visualGroup.add(grp);
          this.fxNodes.orbitGroup = grp;
        } else if (style.includes('storm') || s.id === 'storm-bolt') {
          const pts = [];
          for (let i = 0; i <= 24; i++) {
            const a = (i / 24) * Math.PI * 2;
            pts.push(new THREE.Vector3(Math.cos(a) * 1.12, 0.22, Math.sin(a) * 1.12));
          }
          const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
          const bolt = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xfef08a }));
          this.visualGroup.add(bolt);
          this.fxNodes.lightning = bolt;
        } else {
          // Magma cracks + embers
          const grp = new THREE.Group();
          const embMat = new THREE.MeshBasicMaterial({ color: 0xfb923c });
          const embGeo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            const m = new THREE.Mesh(embGeo, embMat);
            m.position.set(Math.cos(a) * 1.08, 0.22, Math.sin(a) * 1.08);
            m.userData = { angle: a, phase: i * 0.8 };
            grp.add(m);
          }
          this.visualGroup.add(grp);
          this.fxNodes.embers = grp;
        }
      } else if (cat === 'fun') {
        if (style.includes('monster') || s.id === 'monster-jaws') {
          const grp = new THREE.Group();
          const toothMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
          const toothGeo = new THREE.ConeGeometry(0.11, 0.28, 4);
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2;
            const t = new THREE.Mesh(toothGeo, toothMat);
            t.position.set(Math.cos(a) * 0.96, 0.18, Math.sin(a) * 0.96);
            t.lookAt(0, 0.14, 0);
            t.rotateX(Math.PI / 2);
            grp.add(t);
          }
          this.visualGroup.add(grp);
          this.fxNodes.orbitGroup = grp;
        } else if (style.includes('donut') || s.id === 'glazed-donut') {
          const grp = new THREE.Group();
          const colors = [0xff4d6d, 0x38bdf8, 0xfacc15, 0x4ade80, 0xffffff];
          const spGeo = new THREE.BoxGeometry(0.12, 0.05, 0.05);
          for (let i = 0; i < 14; i++) {
            const a = (i / 14) * Math.PI * 2;
            const m = new THREE.Mesh(spGeo, new THREE.MeshBasicMaterial({ color: colors[i % colors.length] }));
            m.position.set(Math.cos(a) * (0.98 + (i % 2) * 0.08), 0.24, Math.sin(a) * (0.98 + (i % 2) * 0.08));
            m.rotation.y = a + i;
            grp.add(m);
          }
          this.visualGroup.add(grp);
          this.fxNodes.orbitGroup = grp;
        } else {
          // Royal gold gems
          const grp = new THREE.Group();
          const gemGeo = new THREE.OctahedronGeometry(0.11, 0);
          const gemCols = [0xef4444, 0x3b82f6, 0x10b981];
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const g = new THREE.Mesh(gemGeo, new THREE.MeshStandardMaterial({ color: gemCols[i % 3], emissive: gemCols[i % 3], emissiveIntensity: 0.4 }));
            g.position.set(Math.cos(a) * 1.05, 0.25, Math.sin(a) * 1.05);
            grp.add(g);
          }
          this.visualGroup.add(grp);
          this.fxNodes.orbitGroup = grp;
        }
      } else {
        // Neon orbiting thin ring
        const pulseRing = new THREE.Mesh(
          new THREE.RingGeometry(1.14, 1.2, 36),
          new THREE.MeshBasicMaterial({ color: accCol, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false })
        );
        pulseRing.rotation.x = -Math.PI / 2;
        pulseRing.position.y = 0.14;
        this.visualGroup.add(pulseRing);
        this.fxNodes.pulseRing = pulseRing;
      }
    }

    setSkin(skinId) {
      this.skin = getSkin(skinId);
      this._buildVisuals();
      this._syncScale();
    }

    setName(name) {
      this.name = name || 'Player';
      if (this.nameSprite) {
        this.group.remove(this.nameSprite);
        if (this.nameSprite.material.map) this.nameSprite.material.map.dispose();
        this.nameSprite.material.dispose();
      }
      this.nameSprite = makeNameSprite(this.name, this.isPlayer);
      this.group.add(this.nameSprite);
      this._syncScale();
    }

    setTop1(flag) {
      this.isTop1 = !!flag;
      if (this.crown) this.crown.visible = this.alive && this.isTop1;
    }

    getSpeed() { return Math.max(14, 34 - 0.55 * this.radius); }

    addScore(pts, isCar) {
      const prevLv = this.level;
      this.score = Math.max(0, this.score + pts);
      this.eatenCount++;
      if (isCar) this.carsEaten++;
      const lr = calcLevelAndRadius(this.score);
      this.level = lr.level;
      this.targetRadius = lr.radius;
      if (this.level > this.maxLevel) this.maxLevel = this.level;
      if (this.targetRadius > this.maxRadius) this.maxRadius = this.targetRadius;
      return { leveledUp: this.level > prevLv, newLevel: this.level };
    }

    setScore(newScore) {
      this.score = Math.max(0, Math.floor(newScore));
      const lr = calcLevelAndRadius(this.score);
      this.level = lr.level;
      this.targetRadius = lr.radius;
      this.radius = lr.radius;
      this._syncScale();
    }

    spawnBurst(colorHex, count) {
      const n = Math.min(10, count || 5);
      const geo = new THREE.BoxGeometry(0.26, 0.26, 0.26);
      const mat = new THREE.MeshBasicMaterial({ color: colorHex || this.skin.rimColor || '#ff6b8b', transparent: true, opacity: 0.95 });
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(geo, mat.clone());
        const a = Math.random() * Math.PI * 2;
        const spd = 2.5 + Math.random() * 5.5;
        m.position.set(this.x + Math.cos(a) * this.radius * 0.4, 0.4, this.z + Math.sin(a) * this.radius * 0.4);
        this.scene.add(m);
        this.particles.push({ mesh: m, vx: Math.cos(a) * spd, vy: 5 + Math.random() * 5, vz: Math.sin(a) * spd, life: 0.45 + Math.random() * 0.25, maxLife: 0.65 });
      }
    }

    triggerSizeUp() {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.85, 1.15, 36),
        new THREE.MeshBasicMaterial({ color: this.skin.accentColor || '#fde047', transparent: true, opacity: 0.95, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(this.x, 0.24, this.z);
      ring.scale.setScalar(this.radius);
      this.scene.add(ring);
      this.shockwaves.push({ mesh: ring, life: 0.65, maxLife: 0.65, startR: this.radius });
    }

    _syncScale() {
      const r = this.radius;
      this.visualGroup.scale.set(r, 1, r);
      const labelScale = Math.max(3.6, Math.min(11, r * 1.15));
      this.nameSprite.scale.set(labelScale * 2.1, labelScale * 0.52, 1);
      this.nameSprite.position.set(0, Math.min(6.5, 1.8 + r * 0.22), 0);
      if (this.crown) {
        const cs = Math.max(0.9, Math.min(2.6, r * 0.22));
        this.crown.scale.setScalar(cs);
      }
    }

    updateAI(dt, holes, worldManager, safeZone) {
      if (!this.alive) return;
      if (this.aiHuntCooldown > 0) this.aiHuntCooldown -= dt;
      const worldHalf = (VC.Config && VC.Config.WORLD_HALF) || 200;

      // 1. FLEE (highest priority)
      let fleeX = 0, fleeZ = 0, threatened = false;
      for (let i = 0; i < holes.length; i++) {
        const e = holes[i];
        if (e === this || !e.alive) continue;
        if (e.radius >= this.radius * 1.12) {
          const dx = this.x - e.x, dz = this.z - e.z;
          const dist = Math.hypot(dx, dz);
          const dangerDist = this.radius * 4 + e.radius * 3;
          if (dist < dangerDist && dist > 0.01) {
            const w = (dangerDist - dist) / dangerDist;
            fleeX += (dx / dist) * w;
            fleeZ += (dz / dist) * w;
            threatened = true;
          }
        }
      }
      if (threatened) {
        this.aiState = 'FLEE';
        this.aiHuntId = null;
        const len = Math.hypot(fleeX, fleeZ) || 1;
        let tx = fleeX / len, tz = fleeZ / len;
        if (Math.abs(this.x) > worldHalf - 18) tx -= Math.sign(this.x) * 0.9;
        if (Math.abs(this.z) > worldHalf - 18) tz -= Math.sign(this.z) * 0.9;
        const l2 = Math.hypot(tx, tz) || 1;
        this.dirX = tx / l2; this.dirZ = tz / l2;
        return;
      }

      // BR safe zone pull if near/outside border
      if (safeZone && safeZone.active) {
        const distC = Math.hypot(this.x, this.z);
        if (distC > safeZone.radius - Math.max(10, this.radius * 1.5)) {
          this.dirX = -this.x / (distC || 1);
          this.dirZ = -this.z / (distC || 1);
          return;
        }
      }

      // 2. HUNT smaller hole (max 4.5s)
      if (this.aiHuntCooldown <= 0) {
        let prey = null;
        if (this.aiHuntId) {
          prey = holes.find((h) => h.id === this.aiHuntId && h.alive && this.radius >= h.radius * 1.15);
          this.aiHuntTimer += dt;
          if (!prey || this.aiHuntTimer > 4.5) {
            prey = null; this.aiHuntId = null; this.aiHuntTimer = 0; this.aiHuntCooldown = 3.0;
          }
        }
        if (!prey && this.aiHuntCooldown <= 0) {
          let bestD = this.radius * 6 + 18;
          for (let i = 0; i < holes.length; i++) {
            const h = holes[i];
            if (h === this || !h.alive || h.spawnProtect > 0) continue;
            if (this.radius >= h.radius * 1.15) {
              const d = Math.hypot(h.x - this.x, h.z - this.z);
              if (d < bestD && (!safeZone || !safeZone.active || Math.hypot(h.x, h.z) < safeZone.radius - 6)) {
                bestD = d; prey = h;
              }
            }
          }
          if (prey) { this.aiHuntId = prey.id; this.aiHuntTimer = 0; }
        }
        if (prey) {
          this.aiState = 'HUNT';
          const dx = prey.x - this.x, dz = prey.z - this.z;
          const d = Math.hypot(dx, dz) || 1;
          this.dirX = dx / d; this.dirZ = dz / d;
          return;
        }
      }

      // 3. FORAGE props closest to radius * 0.7
      this.aiState = 'FORAGE';
      let bestProp = null, bestScore = -Infinity;
      if (worldManager && typeof worldManager.queryNearby === 'function') {
        const nearby = worldManager.queryNearby(this.x, this.z, Math.max(28, this.radius * 5.5));
        const idealR = this.radius * 0.7;
        for (let i = 0; i < nearby.length; i++) {
          const p = nearby[i];
          if (p.state !== 'IDLE' || p.radius > this.radius * 0.85) continue;
          if (safeZone && safeZone.active && Math.hypot(p.x, p.z) > safeZone.radius - 4) continue;
          const d = Math.hypot(p.x - this.x, p.z - this.z);
          const fit = 1 / (0.35 + Math.abs(p.radius - idealR));
          const val = fit * 18 + (p.score || 1) * 0.45 - d * 0.55;
          if (val > bestScore) { bestScore = val; bestProp = p; }
        }
      }
      if (bestProp) {
        const dx = bestProp.x - this.x, dz = bestProp.z - this.z;
        const d = Math.hypot(dx, dz) || 1;
        this.dirX = dx / d; this.dirZ = dz / d;
      } else {
        this.aiWanderTimer -= dt;
        if (this.aiWanderTimer <= 0) {
          this.aiWanderTimer = 1.6 + Math.random() * 2.0;
          const toCenter = Math.atan2(-this.z, -this.x);
          this.aiWanderAngle = Math.hypot(this.x, this.z) > worldHalf * 0.72 ? toCenter + (Math.random() - 0.5) * 1.1 : Math.random() * Math.PI * 2;
        }
        this.dirX = Math.cos(this.aiWanderAngle);
        this.dirZ = Math.sin(this.aiWanderAngle);
      }
    }

    move(dt, worldHalf) {
      if (!this.alive) return;
      const spd = this.getSpeed();
      const mag = Math.hypot(this.dirX, this.dirZ);
      if (mag > 0.05) {
        const k = Math.min(1, mag);
        this.x += (this.dirX / mag) * spd * k * dt;
        this.z += (this.dirZ / mag) * spd * k * dt;
      }
      const lim = Math.max(10, (worldHalf || 200) - Math.max(3, this.radius * 0.5));
      if (this.x < -lim) this.x = -lim; else if (this.x > lim) this.x = lim;
      if (this.z < -lim) this.z = -lim; else if (this.z > lim) this.z = lim;
    }

    update(dt, time) {
      if (this.spawnProtect > 0) this.spawnProtect = Math.max(0, this.spawnProtect - dt);
      if (this.alive) {
        this.radius += (this.targetRadius - this.radius) * Math.min(1, dt * 7);
        this.group.position.set(this.x, 0, this.z);
        this._syncScale();
        this.group.visible = this.spawnProtect > 0 ? Math.floor(time * 12) % 2 === 0 : true;

        // Animate Layer 2 effects
        if (this.fxNodes.halo) {
          const p = 0.96 + Math.sin(time * 4.2) * 0.06;
          this.fxNodes.halo.scale.set(p, p, 1);
        }
        if (this.fxNodes.pulseRing) {
          const p = 1.0 + Math.sin(time * 5.0) * 0.08;
          this.fxNodes.pulseRing.scale.set(p, p, 1);
        }
        if (this.fxNodes.vortex) this.fxNodes.vortex.rotation.z -= dt * 2.2;
        if (this.fxNodes.orbitGroup) this.fxNodes.orbitGroup.rotation.y += dt * 1.9;
        if (this.fxNodes.embers) {
          this.fxNodes.embers.rotation.y += dt * 1.2;
          this.fxNodes.embers.children.forEach((m) => {
            m.position.y = 0.16 + ((time * 1.4 + m.userData.phase) % 0.6);
          });
        }
        if (this.fxNodes.lightning) {
          const pos = this.fxNodes.lightning.geometry.attributes.position;
          for (let i = 0; i <= 24; i++) {
            const a = (i / 24) * Math.PI * 2 + time * 3;
            const r = 1.08 + (i % 2 === 0 ? 0.12 : -0.08) * Math.sin(time * 24 + i * 3);
            pos.setXYZ(i, Math.cos(a) * r, 0.22 + Math.sin(time * 30 + i) * 0.04, Math.sin(a) * r);
          }
          pos.needsUpdate = true;
        }
        if (this.crown && this.crown.visible) {
          this.crown.position.y = Math.min(7.8, 2.8 + this.radius * 0.25) + Math.sin(time * 3.5) * 0.35;
          this.crown.rotation.y += dt * 2.2;
        }
      } else {
        this.group.visible = false;
      }

      // Update burst particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.scene.remove(p.mesh);
          p.mesh.geometry.dispose();
          p.mesh.material.dispose();
          this.particles.splice(i, 1);
        } else {
          p.vy -= 18 * dt;
          p.mesh.position.x += p.vx * dt;
          p.mesh.position.y = Math.max(0.1, p.mesh.position.y + p.vy * dt);
          p.mesh.position.z += p.vz * dt;
          p.mesh.rotation.x += dt * 6;
          p.mesh.rotation.y += dt * 5;
          p.mesh.material.opacity = p.life / p.maxLife;
        }
      }

      // Update shockwaves
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.life -= dt;
        if (sw.life <= 0) {
          this.scene.remove(sw.mesh);
          sw.mesh.geometry.dispose();
          sw.mesh.material.dispose();
          this.shockwaves.splice(i, 1);
        } else {
          const prog = 1 - sw.life / sw.maxLife;
          sw.mesh.position.set(this.x, 0.24, this.z);
          sw.mesh.scale.setScalar(sw.startR * (1 + prog * 1.7));
          sw.mesh.material.opacity = (1 - prog) * 0.9;
        }
      }
    }

    dispose() {
      this.scene.remove(this.group);
      this.particles.forEach((p) => { this.scene.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh.material.dispose(); });
      this.shockwaves.forEach((sw) => { this.scene.remove(sw.mesh); sw.mesh.geometry.dispose(); sw.mesh.material.dispose(); });
      this.particles.length = 0;
      this.shockwaves.length = 0;
      if (this.nameSprite && this.nameSprite.material.map) {
        this.nameSprite.material.map.dispose();
        this.nameSprite.material.dispose();
      }
    }
  }

  function findSafeRespawn(holes, worldHalf, myRadius) {
    const wh = worldHalf || 200;
    const r = myRadius || R_MIN;
    const pad = Math.min(36, wh * 0.2);
    const corners = [
      { x: -wh + pad, z: -wh + pad, bait: true },
      { x: wh - pad, z: -wh + pad, bait: true },
      { x: -wh + pad, z: wh - pad, bait: true },
      { x: wh - pad, z: wh - pad, bait: true }
    ];
    const candidates = corners.map((c) => ({
      x: c.x + (Math.random() - 0.5) * 18,
      z: c.z + (Math.random() - 0.5) * 18,
      bait: true
    }));
    for (let i = 0; i < 16; i++) {
      candidates.push({
        x: (Math.random() * 2 - 1) * (wh - 28),
        z: (Math.random() * 2 - 1) * (wh - 28),
        bait: false
      });
    }
    const threats = (holes || []).filter((h) => h && h.alive && h.radius >= r * 1.05);
    let best = candidates[0], bestScore = -Infinity;
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      let minClear = Infinity, safe = true;
      for (let j = 0; j < threats.length; j++) {
        const e = threats[j];
        const d = Math.hypot(c.x - e.x, c.z - e.z);
        const req = Math.max(22, 3 * e.radius + r);
        if (d < req) safe = false;
        if (d - req < minClear) minClear = d - req;
      }
      const sc = (safe ? 1000 : 0) + (c.bait ? 150 : 0) + Math.min(300, minClear);
      if (sc > bestScore) { bestScore = sc; best = c; }
    }
    return { x: best.x, z: best.z };
  }

  function drawSkinPreview2D(canvas, skinOrId, time) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const s = getSkin(skinOrId);
    const t = time || 0;
    const w = canvas.width, h = canvas.height;
    const cx = w * 0.5, cy = h * 0.5;
    const r = Math.min(w, h) * 0.34;
    ctx.clearRect(0, 0, w, h);

    // Outer glow
    const glow = ctx.createRadialGradient(cx, cy, r * 0.7, cx, cy, r * 1.42);
    glow.addColorStop(0, 'rgba(0,0,0,0)');
    glow.addColorStop(0.55, s.glowColor || s.rimColor || '#ff6b8b');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = 0.75 + Math.sin(t * 4) * 0.15;
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.42, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Layer 1: Abyss Core
    const core = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
    core.addColorStop(0, '#010104');
    core.addColorStop(0.7, s.coreColor || '#05020a');
    core.addColorStop(1, '#1a1026');
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();

    // Layer 2: Rim + Style FX
    ctx.lineWidth = Math.max(3, r * 0.18);
    ctx.strokeStyle = s.rimColor || '#ff2a5f';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();

    const cat = s.category || 'neon';
    const style = s.style || s.id || '';
    ctx.save();
    ctx.translate(cx, cy);
    if (cat === 'scifi') {
      ctx.rotate(-t * 1.8);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.08, 0, 1.1);
        ctx.strokeStyle = i % 2 === 0 ? (s.accentColor || '#fff') : (s.glowColor || '#38bdf8');
        ctx.lineWidth = Math.max(2, r * 0.08);
        ctx.stroke();
      }
      ctx.rotate(t * 3.2);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.fillStyle = s.accentColor || '#ffffff';
        ctx.beginPath(); ctx.arc(Math.cos(a) * r * 1.22, Math.sin(a) * r * 1.22, Math.max(1.5, r * 0.06), 0, Math.PI * 2); ctx.fill();
      }
    } else if (cat === 'elemental') {
      if (style.includes('frost') || s.id === 'frost-core') {
        ctx.rotate(t * 1.1);
        ctx.fillStyle = '#e0f2fe';
        for (let i = 0; i < 8; i++) {
          ctx.rotate(Math.PI / 4);
          ctx.beginPath();
          ctx.moveTo(r * 0.95, -r * 0.09); ctx.lineTo(r * 1.32, 0); ctx.lineTo(r * 0.95, r * 0.09);
          ctx.closePath(); ctx.fill();
        }
      } else if (style.includes('storm') || s.id === 'storm-bolt') {
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = Math.max(1.8, r * 0.07);
        ctx.beginPath();
        for (let i = 0; i <= 18; i++) {
          const a = (i / 18) * Math.PI * 2 + t * 2.5;
          const rr = r * (1.06 + (i % 2 === 0 ? 0.14 : -0.07) * Math.sin(t * 16 + i * 2));
          if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
          else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        ctx.closePath(); ctx.stroke();
      } else {
        ctx.rotate(t * 0.9);
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = Math.max(2, r * 0.09);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.beginPath(); ctx.arc(0, 0, r * 1.05, a, a + 0.45); ctx.stroke();
        }
      }
    } else if (cat === 'fun') {
      if (style.includes('monster') || s.id === 'monster-jaws') {
        ctx.rotate(t * 1.2);
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 10; i++) {
          ctx.rotate((Math.PI * 2) / 10);
          ctx.beginPath();
          ctx.moveTo(r * 0.96, -r * 0.12); ctx.lineTo(r * 0.66, 0); ctx.lineTo(r * 0.96, r * 0.12);
          ctx.closePath(); ctx.fill();
        }
      } else if (style.includes('donut') || s.id === 'glazed-donut') {
        ctx.rotate(t * 0.8);
        const cols = ['#ff4d6d', '#38bdf8', '#facc15', '#4ade80', '#ffffff'];
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          ctx.save();
          ctx.rotate(a);
          ctx.fillStyle = cols[i % cols.length];
          ctx.fillRect(r * 0.93, -r * 0.04, r * 0.16, r * 0.07);
          ctx.restore();
        }
      } else {
        ctx.rotate(t * 1.0);
        const gems = ['#ef4444', '#3b82f6', '#10b981'];
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.fillStyle = gems[i % 3];
          ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, r * 0.11, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else {
      const pr = r * (1.14 + Math.sin(t * 4.5) * 0.06);
      ctx.strokeStyle = s.accentColor || '#ffffff';
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = Math.max(1.5, r * 0.06);
      ctx.beginPath(); ctx.arc(0, 0, pr, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  VC.Holes = { HoleEntity, findSafeRespawn, drawSkinPreview2D };
})();
