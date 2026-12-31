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
    coreColor: '#120308', rimColor: '#ff2e55', glowColor: '#ff5c7c', accentColor: '#ff9eb1', style: 'neon'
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

  function resolveStyle(s) {
    const st = (s.style || '').toLowerCase();
    const id = (s.id || '').toLowerCase();
    if (st === 'cat' || id.includes('cat') || id.includes('neko')) return 'cat';
    if (st === 'shiba' || id.includes('shiba')) return 'shiba';
    if (st === 'frog' || id.includes('frog')) return 'frog';
    if (st === 'panda' || id.includes('panda')) return 'panda';
    if (st === 'bunny' || id.includes('bunny')) return 'bunny';
    if (st === 'shark' || id.includes('shark')) return 'shark';
    if (st === 'lion' || id.includes('lion')) return 'lion';
    if (st === 'dragon' || id.includes('dragon')) return 'dragon';
    if (st === 'pizza' || id.includes('pizza')) return 'pizza';
    if (st === 'blackhole' || id.includes('accretion')) return 'blackhole';
    if (st === 'portal' || id.includes('portal')) return 'portal';
    if (st === 'galaxy' || id.includes('nebula') || id.includes('galaxy')) return 'galaxy';
    if (st === 'magma' || id.includes('magma')) return 'magma';
    if (st === 'frost' || id.includes('frost')) return 'frost';
    if (st === 'storm' || id.includes('storm')) return 'storm';
    if (st === 'jaws' || st === 'monster' || id.includes('monster')) return 'jaws';
    if (st === 'donut' || id.includes('donut')) return 'donut';
    if (st === 'royal' || id.includes('royal')) return 'royal';
    return 'neon';
  }

  function makeShadowTexture() {
    if (texCache._ao) return texCache._ao;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 34, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,0.78)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.42)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    texCache._ao = new THREE.CanvasTexture(c);
    return texCache._ao;
  }

  function makeCoreTexture(coreColor, rimColor) {
    const key = 'core2_' + coreColor + '_' + rimColor;
    if (texCache[key]) return texCache[key];
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, '#000000');
    g.addColorStop(0.58, '#020206');
    g.addColorStop(0.82, coreColor || '#0c0416');
    g.addColorStop(0.95, '#1c1028');
    g.addColorStop(1, rimColor || '#ff2e55');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    texCache[key] = new THREE.CanvasTexture(c);
    return texCache[key];
  }

  function makeGlowTexture(glowColor) {
    const key = 'glow2_' + glowColor;
    if (texCache[key]) return texCache[key];
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 34, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.45, glowColor || '#ff5c7c');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    texCache[key] = new THREE.CanvasTexture(c);
    return texCache[key];
  }

  function makeSpiralTexture(c1, c2, arms) {
    const key = 'sp_' + c1 + '_' + c2 + '_' + arms;
    if (texCache[key]) return texCache[key];
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const ctx = c.getContext('2d');
    ctx.translate(128, 128);
    const n = arms || 5;
    for (let i = 0; i < n; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / n);
      ctx.beginPath();
      for (let a = 0; a < 2.6; a += 0.12) {
        const r = 46 + a * 30;
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = i % 2 === 0 ? c1 : c2;
      ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.globalAlpha = 0.85;
      ctx.stroke();
      ctx.restore();
    }
    texCache[key] = new THREE.CanvasTexture(c);
    return texCache[key];
  }

  function makeNameSprite(name, isPlayer) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 56;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 56);
    ctx.fillStyle = isPlayer ? 'rgba(15,23,42,0.68)' : 'rgba(15,23,42,0.52)';
    ctx.strokeStyle = isPlayer ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    const r = 18;
    ctx.beginPath();
    ctx.moveTo(28 + r, 10); ctx.lineTo(228 - r, 10); ctx.quadraticCurveTo(228, 10, 228, 10 + r);
    ctx.lineTo(228, 46 - r); ctx.quadraticCurveTo(228, 46, 228 - r, 46);
    ctx.lineTo(28 + r, 46); ctx.quadraticCurveTo(28, 46, 28, 46 - r);
    ctx.lineTo(28, 10 + r); ctx.quadraticCurveTo(28, 10, 28 + r, 10);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.font = '600 22px Outfit, Fredoka, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText((name || 'Player').slice(0, 14), 128, 29);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
    sp.renderOrder = 20;
    return sp;
  }

  function buildCrown() {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xb45309, emissiveIntensity: 0.45, roughness: 0.22, metalness: 0.85 });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.56, 0.36, 14, 1, true), mat);
    g.add(band);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.48, 4), mat);
      tip.position.set(Math.cos(a) * 0.6, 0.36, Math.sin(a) * 0.6);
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
    const radius = Math.min(R_MAX, R_MIN + R_K * Math.sqrt(s) + bonus * 0.25);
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
      this.skinStyle = resolveStyle(this.skin);
      this.x = opts.x || 0; this.z = opts.z || 0;
      this.vx = 0; this.vz = 0;
      this.score = opts.score || 0;
      const initLR = calcLevelAndRadius(this.score);
      this.level = initLR.level;
      this.radius = initLR.radius;
      this.targetRadius = initLR.radius;
      this.maxLevel = this.level;
      this.maxRadius = this.radius;
      this.eatenCount = 0; this.carsEaten = 0;
      this.alive = true; this.isTop1 = false;
      this.spawnProtect = 0; this.respawnTimer = 0;
      this.dirX = 0; this.dirZ = 0;
      this.aiState = 'FORAGE';
      this.aiHuntId = null; this.aiHuntTimer = 0; this.aiHuntCooldown = 0;
      this.aiWanderAngle = Math.random() * Math.PI * 2; this.aiWanderTimer = 0;
      this.aiForageTimer = Math.random() * 0.35; this.aiTargetProp = null;
      this.particles = []; this.shockwaves = []; this.fxNodes = {};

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
      while (this.visualGroup.children.length) this.visualGroup.remove(this.visualGroup.children[0]);
      this.fxNodes = {};
    }

    _buildVisuals() {
      this._clearVisuals();
      const s = this.skin;
      const st = (this.skinStyle = resolveStyle(s));
      const rimCol = new THREE.Color(s.rimColor || '#ff2e55');
      const glowCol = new THREE.Color(s.glowColor || s.rimColor || '#ff5c7c');
      const accCol = new THREE.Color(s.accentColor || '#ffffff');
      const segs = st === 'portal' ? 6 : 40;

      // Ground contact shadow (AO halo) so hole looks cut into the street
      const ao = new THREE.Mesh(
        new THREE.RingGeometry(0.88, 1.48, segs),
        new THREE.MeshBasicMaterial({ map: makeShadowTexture(), transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })
      );
      ao.rotation.x = -Math.PI / 2; ao.position.y = 0.035; ao.renderOrder = 1;
      this.visualGroup.add(ao);

      // Layer 1: Deep abyss core + recessed inner depth bevel
      const coreMesh = new THREE.Mesh(
        new THREE.CircleGeometry(0.98, segs),
        new THREE.MeshBasicMaterial({ map: makeCoreTexture(s.coreColor, s.rimColor), depthWrite: false })
      );
      coreMesh.rotation.x = -Math.PI / 2; coreMesh.position.y = 0.075; coreMesh.renderOrder = 2;
      this.visualGroup.add(coreMesh);

      const innerBevel = new THREE.Mesh(
        new THREE.TorusGeometry(0.96, 0.075, 8, segs),
        new THREE.MeshStandardMaterial({ color: 0x07050d, roughness: 0.9, metalness: 0.1 })
      );
      innerBevel.rotation.x = Math.PI / 2; innerBevel.position.y = 0.085;
      this.visualGroup.add(innerBevel);

      // Soft colored outer glow
      const halo = new THREE.Mesh(
        new THREE.RingGeometry(0.96, 1.44, segs),
        new THREE.MeshBasicMaterial({
          map: makeGlowTexture(s.glowColor || s.rimColor), transparent: true, opacity: 0.65,
          blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
        })
      );
      halo.rotation.x = -Math.PI / 2; halo.position.y = 0.055; halo.renderOrder = 1;
      this.visualGroup.add(halo);
      this.fxNodes.halo = halo;

      // Layer 2: Skin-specific DISTINCT 3D silhouette
      if (st === 'cat') {
        const furMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 });
        const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.4 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.14, 10, 36), furMat);
        ring.rotation.x = Math.PI / 2; ring.position.y = 0.15; this.visualGroup.add(ring);
        const earGeo = new THREE.ConeGeometry(0.26, 0.52, 4), inEarGeo = new THREE.ConeGeometry(0.14, 0.3, 4);
        [-0.68, 0.68].forEach((ex) => {
          const ear = new THREE.Mesh(earGeo, furMat);
          ear.position.set(ex, 0.34, -0.96); ear.rotation.set(-0.55, 0, ex < 0 ? 0.38 : -0.38);
          const inE = new THREE.Mesh(inEarGeo, pinkMat);
          inE.position.set(ex, 0.34, -0.91); inE.rotation.copy(ear.rotation);
          this.visualGroup.add(ear, inE);
        });
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 }), pupMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
        [-0.36, 0.36].forEach((ox) => {
          const e = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), eyeMat); e.position.set(ox, 0.28, -1.04);
          const p = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.08), pupMat); p.position.set(ox, 0.29, -1.16);
          this.visualGroup.add(e, p);
        });
        const nose = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.12, 3), pinkMat);
        nose.position.set(0, 0.26, -1.14); nose.rotation.x = Math.PI / 2; this.visualGroup.add(nose);
        const wMat = new THREE.MeshBasicMaterial({ color: 0xfff7ed }), wGeo = new THREE.BoxGeometry(0.46, 0.03, 0.03);
        [-1, 1].forEach((side) => {
          [-0.14, 0, 0.14].forEach((ang, idx) => {
            const w = new THREE.Mesh(wGeo, wMat);
            w.position.set(side * 1.24, 0.22, -0.3 + idx * 0.14); w.rotation.y = side * ang;
            this.visualGroup.add(w);
          });
        });
      } else if (st === 'shiba') {
        const tanMat = new THREE.MeshStandardMaterial({ color: 0xea9a3d, roughness: 0.6 });
        const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.15, 10, 36), tanMat);
        ring.rotation.x = Math.PI / 2; ring.position.y = 0.15; this.visualGroup.add(ring);
        const earGeo = new THREE.ConeGeometry(0.24, 0.44, 4);
        [-0.7, 0.7].forEach((ex) => {
          const ear = new THREE.Mesh(earGeo, tanMat);
          ear.position.set(ex, 0.34, -0.94); ear.rotation.set(-0.45, 0, ex < 0 ? 0.42 : -0.42);
          this.visualGroup.add(ear);
        });
        const chkGeo = new THREE.SphereGeometry(0.18, 10, 8), eyeGeo = new THREE.SphereGeometry(0.1, 10, 8);
        const darkMat = new THREE.MeshBasicMaterial({ color: 0x1c1917 });
        [-0.42, 0.42].forEach((ox) => {
          const chk = new THREE.Mesh(chkGeo, creamMat); chk.position.set(ox * 1.35, 0.22, -0.95);
          const eye = new THREE.Mesh(eyeGeo, darkMat); eye.position.set(ox, 0.29, -1.06);
          this.visualGroup.add(chk, eye);
        });
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), darkMat);
        nose.position.set(0, 0.27, -1.14); this.visualGroup.add(nose);
      } else if (st === 'frog') {
        const frogMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.4 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.15, 10, 36), frogMat);
        ring.rotation.x = Math.PI / 2; ring.position.y = 0.15; this.visualGroup.add(ring);
        const wMat = new THREE.MeshBasicMaterial({ color: 0xffffff }), bMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
        const blushMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
        [-0.52, 0.52].forEach((ox) => {
          const lid = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 10), frogMat); lid.position.set(ox, 0.34, -0.98);
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), wMat); eye.position.set(ox, 0.38, -1.06);
          const pup = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), bMat); pup.position.set(ox, 0.4, -1.21);
          const chk = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), blushMat); chk.position.set(ox * 1.45, 0.22, -0.82);
          this.visualGroup.add(lid, eye, pup, chk);
        });
      } else if (st === 'panda') {
        const wMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
        const bMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.65 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.15, 10, 36), wMat);
        ring.rotation.x = Math.PI / 2; ring.position.y = 0.15; this.visualGroup.add(ring);
        [-0.72, 0.72].forEach((ex) => {
          const ear = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), bMat);
          ear.position.set(ex, 0.28, -0.96); this.visualGroup.add(ear);
        });
        [-0.38, 0.38].forEach((ox) => {
          const patch = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), bMat);
          patch.scale.set(1.1, 0.7, 1.3); patch.position.set(ox, 0.27, -1.02);
          const pup = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), wMat);
          pup.position.set(ox, 0.32, -1.16);
          this.visualGroup.add(patch, pup);
        });
        const bamboo = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.65, 8), new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.4 }));
        bamboo.rotation.z = Math.PI / 2; bamboo.position.set(0.85, 0.24, 0.8); this.visualGroup.add(bamboo);
      } else if (st === 'bunny') {
        const bMat = new THREE.MeshStandardMaterial({ color: 0xfce7f3, roughness: 0.5 });
        const pMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.4 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.14, 10, 36), bMat);
        ring.rotation.x = Math.PI / 2; ring.position.y = 0.15; this.visualGroup.add(ring);
        const earGrp = new THREE.Group();
        [-0.42, 0.42].forEach((ex) => {
          const ear = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), bMat);
          ear.scale.set(0.8, 2.5, 0.6); ear.position.set(ex, 0.52, -1.02); ear.rotation.set(-0.6, 0, ex < 0 ? 0.22 : -0.22);
          const inE = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), pMat);
          inE.scale.set(0.7, 2.0, 0.4); inE.position.set(ex, 0.52, -0.96); inE.rotation.copy(ear.rotation);
          earGrp.add(ear, inE);
        });
        this.visualGroup.add(earGrp);
        this.fxNodes.ears = earGrp;
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
        [-0.36, 0.36].forEach((ox) => {
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), eyeMat); eye.position.set(ox, 0.28, -1.06);
          this.visualGroup.add(eye);
        });
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), pMat); nose.position.set(0, 0.26, -1.14); this.visualGroup.add(nose);
      } else if (st === 'shark') {
        const sMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.32, metalness: 0.25 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.14, 10, 36), sMat);
        ring.rotation.x = Math.PI / 2; ring.position.y = 0.15; this.visualGroup.add(ring);
        const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 4), sMat);
        dorsal.position.set(0, 0.46, -1.06); dorsal.rotation.x = -0.35; this.visualGroup.add(dorsal);
        [-1.22, 1.22].forEach((fx) => {
          const fin = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.52, 4), sMat);
          fin.position.set(fx, 0.22, 0.08); fin.rotation.z = fx < 0 ? 1.15 : -1.15;
          this.visualGroup.add(fin);
        });
        const teethGrp = new THREE.Group(), tMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 }), tGeo = new THREE.ConeGeometry(0.11, 0.32, 4);
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          const t = new THREE.Mesh(tGeo, tMat); t.position.set(Math.cos(a) * 0.94, 0.18, Math.sin(a) * 0.94);
          t.lookAt(0, 0.14, 0); t.rotateX(Math.PI / 2); teethGrp.add(t);
        }
        this.visualGroup.add(teethGrp);
        this.fxNodes.jaws = teethGrp;
      } else if (st === 'lion') {
        const faceMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.55 });
        const maneMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.7 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.13, 10, 36), faceMat);
        ring.rotation.x = Math.PI / 2; ring.position.y = 0.16; this.visualGroup.add(ring);
        const maneGrp = new THREE.Group(), pGeo = new THREE.ConeGeometry(0.22, 0.44, 5);
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2;
          const m = new THREE.Mesh(pGeo, maneMat);
          m.position.set(Math.cos(a) * 1.24, 0.18, Math.sin(a) * 1.24);
          m.rotation.z = -Math.PI / 2; m.rotation.y = -a;
          maneGrp.add(m);
        }
        this.visualGroup.add(maneGrp);
        this.fxNodes.orbitGroup = maneGrp;
        [-0.62, 0.62].forEach((ex) => {
          const ear = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), faceMat);
          ear.position.set(ex, 0.32, -0.95); this.visualGroup.add(ear);
        });
      } else if (st === 'dragon') {
        const scMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x7f1d1d, emissiveIntensity: 0.4, roughness: 0.35 });
        const hornMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.7 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.15, 10, 28), scMat);
        ring.rotation.x = Math.PI / 2; ring.position.y = 0.15; this.visualGroup.add(ring);
        [-0.56, 0.56].forEach((hx) => {
          const horn = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.68, 6), hornMat);
          horn.position.set(hx, 0.44, -1.04); horn.rotation.set(-0.65, 0, hx < 0 ? 0.35 : -0.35);
          this.visualGroup.add(horn);
        });
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        [-0.36, 0.36].forEach((ox) => {
          const e = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), eyeMat); e.position.set(ox, 0.3, -1.08);
          this.visualGroup.add(e);
        });
        const embGrp = new THREE.Group(), eGeo = new THREE.BoxGeometry(0.1, 0.1, 0.1), eMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          const m = new THREE.Mesh(eGeo, eMat); m.position.set(Math.cos(a) * 1.12, 0.22, Math.sin(a) * 1.12);
          m.userData = { phase: i * 0.6 }; embGrp.add(m);
        }
        this.visualGroup.add(embGrp);
        this.fxNodes.embers = embGrp;
      } else if (st === 'pizza') {
        const crust = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.18, 12, 36), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.72 }));
        crust.rotation.x = Math.PI / 2; crust.position.y = 0.16; this.visualGroup.add(crust);
        const cheese = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.12, 10, 36), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 }));
        cheese.rotation.x = Math.PI / 2; cheese.position.y = 0.2; this.visualGroup.add(cheese);
        const topGrp = new THREE.Group(), pepGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.05, 10);
        const pepMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
        const basMat = new THREE.MeshBasicMaterial({ color: 0x16a34a }), basGeo = new THREE.BoxGeometry(0.14, 0.04, 0.08);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const pep = new THREE.Mesh(pepGeo, pepMat); pep.position.set(Math.cos(a) * 1.0, 0.31, Math.sin(a) * 1.0); topGrp.add(pep);
          if (i % 2 === 0) {
            const b = new THREE.Mesh(basGeo, basMat); b.position.set(Math.cos(a + 0.38) * 1.02, 0.31, Math.sin(a + 0.38) * 1.02); b.rotation.y = a; topGrp.add(b);
          }
        }
        this.visualGroup.add(topGrp);
        this.fxNodes.orbitGroup = topGrp;
      } else if (st === 'blackhole') {
        const photon = new THREE.Mesh(
          new THREE.TorusGeometry(1.01, 0.065, 10, 44),
          new THREE.MeshBasicMaterial({ color: 0xfff3c4 })
        );
        photon.rotation.x = Math.PI / 2; photon.position.y = 0.14;
        this.visualGroup.add(photon);

        const disk = new THREE.Mesh(
          new THREE.RingGeometry(0.95, 1.72, 48),
          new THREE.MeshBasicMaterial({
            map: makeSpiralTexture('#ff7b00', '#ffd166', 6), transparent: true, opacity: 0.92,
            blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
          })
        );
        disk.rotation.x = -Math.PI / 2 + 0.24; disk.position.y = 0.22;
        this.visualGroup.add(disk);
        this.fxNodes.vortex = disk;
      } else if (st === 'portal') {
        // Hexagonal metallic tech frame + glowing corner nodes + inner rune ring
        const hexFrame = new THREE.Mesh(
          new THREE.TorusGeometry(1.08, 0.12, 8, 6),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: rimCol, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.8 })
        );
        hexFrame.rotation.x = Math.PI / 2; hexFrame.position.y = 0.16;
        this.visualGroup.add(hexFrame);

        const nodes = new THREE.Group();
        const nodeGeo = new THREE.OctahedronGeometry(0.14, 0);
        const nodeMat = new THREE.MeshBasicMaterial({ color: accCol });
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const nd = new THREE.Mesh(nodeGeo, nodeMat);
          nd.position.set(Math.cos(a) * 1.12, 0.24, Math.sin(a) * 1.12);
          nodes.add(nd);
        }
        this.visualGroup.add(nodes);

        const runeRing = new THREE.Mesh(
          new THREE.RingGeometry(0.76, 0.94, 6),
          new THREE.MeshBasicMaterial({ color: glowCol, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false })
        );
        runeRing.rotation.x = -Math.PI / 2; runeRing.position.y = 0.14;
        this.visualGroup.add(runeRing);
        this.fxNodes.vortex = runeRing;
      } else if (st === 'galaxy') {
        const torus = new THREE.Mesh(
          new THREE.TorusGeometry(1.02, 0.085, 10, 40),
          new THREE.MeshStandardMaterial({ color: rimCol, emissive: glowCol, emissiveIntensity: 0.75, roughness: 0.3 })
        );
        torus.rotation.x = Math.PI / 2; torus.position.y = 0.12;
        this.visualGroup.add(torus);

        const arms = new THREE.Mesh(
          new THREE.RingGeometry(0.55, 1.56, 44),
          new THREE.MeshBasicMaterial({
            map: makeSpiralTexture('#ec4899', '#38bdf8', 4), transparent: true, opacity: 0.88,
            blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
          })
        );
        arms.rotation.x = -Math.PI / 2; arms.position.y = 0.15;
        this.visualGroup.add(arms);
        this.fxNodes.vortex = arms;

        const stars = new THREE.Group();
        const stGeo = new THREE.OctahedronGeometry(0.075, 0);
        const stCols = [0xffffff, 0x38bdf8, 0xf472b6, 0xfef08a];
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2;
          const rr = 1.06 + (i % 3) * 0.18;
          const stM = new THREE.Mesh(stGeo, new THREE.MeshBasicMaterial({ color: stCols[i % 4] }));
          stM.position.set(Math.cos(a) * rr, 0.2 + (i % 3) * 0.11, Math.sin(a) * rr);
          stars.add(stM);
        }
        this.visualGroup.add(stars);
        this.fxNodes.orbitGroup = stars;
      } else if (st === 'magma') {
        // Glowing lava ring + jagged volcanic basalt rocks + rising embers
        const lavaRing = new THREE.Mesh(
          new THREE.TorusGeometry(1.03, 0.1, 8, 28),
          new THREE.MeshBasicMaterial({ color: 0xff5500 })
        );
        lavaRing.rotation.x = Math.PI / 2; lavaRing.position.y = 0.11;
        this.visualGroup.add(lavaRing);

        const rockMat = new THREE.MeshStandardMaterial({ color: 0x2a1f24, emissive: 0x7c1d00, emissiveIntensity: 0.35, roughness: 0.92, flatShading: true });
        const rockGeo = new THREE.DodecahedronGeometry(0.22, 0);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          const rk = new THREE.Mesh(rockGeo, rockMat);
          rk.position.set(Math.cos(a) * (1.08 + (i % 2) * 0.08), 0.18, Math.sin(a) * (1.08 + (i % 2) * 0.08));
          rk.scale.set(0.9 + (i % 3) * 0.25, 0.65 + (i % 2) * 0.35, 0.9 + ((i + 1) % 3) * 0.2);
          rk.rotation.set(i * 0.7, a, i * 0.4);
          this.visualGroup.add(rk);
        }
        const embGrp = new THREE.Group();
        const embGeo = new THREE.BoxGeometry(0.09, 0.09, 0.09);
        const embMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          const m = new THREE.Mesh(embGeo, embMat);
          m.position.set(Math.cos(a) * 1.04, 0.24, Math.sin(a) * 1.04);
          m.userData = { phase: i * 0.65 };
          embGrp.add(m);
        }
        this.visualGroup.add(embGrp);
        this.fxNodes.embers = embGrp;
      } else if (st === 'frost') {
        // Spiky 8-point snowflake ice crystal star silhouette
        const frostRing = new THREE.Mesh(
          new THREE.TorusGeometry(1.03, 0.1, 8, 16),
          new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x0284c7, emissiveIntensity: 0.55, roughness: 0.15, metalness: 0.3 })
        );
        frostRing.rotation.x = Math.PI / 2; frostRing.position.y = 0.13;
        this.visualGroup.add(frostRing);

        const grp = new THREE.Group();
        const iceMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 0.55, roughness: 0.1, flatShading: true });
        const bigShard = new THREE.ConeGeometry(0.14, 0.58, 4);
        const smShard = new THREE.ConeGeometry(0.09, 0.34, 4);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const c = new THREE.Mesh(bigShard, iceMat);
          c.position.set(Math.cos(a) * 1.24, 0.2, Math.sin(a) * 1.24);
          c.rotation.z = -Math.PI / 2; c.rotation.y = -a;
          grp.add(c);
          const a2 = a + Math.PI / 8;
          const c2 = new THREE.Mesh(smShard, iceMat);
          c2.position.set(Math.cos(a2) * 1.15, 0.18, Math.sin(a2) * 1.15);
          c2.rotation.z = -Math.PI / 2; c2.rotation.y = -a2;
          grp.add(c2);
        }
        this.visualGroup.add(grp);
        this.fxNodes.orbitGroup = grp;
      } else if (st === 'storm') {
        // Jagged electric zigzag lightning star rim + crackling arc
        const pts = [];
        for (let i = 0; i <= 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          const r = i % 2 === 0 ? 1.28 : 0.96;
          pts.push(new THREE.Vector3(Math.cos(a) * r, 0.22, Math.sin(a) * r));
        }
        const bolt = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xfef08a }));
        this.visualGroup.add(bolt);
        this.fxNodes.lightning = bolt;

        const stormRing = new THREE.Mesh(
          new THREE.TorusGeometry(1.03, 0.09, 8, 12),
          new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x60a5fa, emissiveIntensity: 0.8, roughness: 0.25 })
        );
        stormRing.rotation.x = Math.PI / 2; stormRing.position.y = 0.13;
        this.visualGroup.add(stormRing);
      } else if (st === 'jaws') {
        // Crimson rim + 12 chomping sharp teeth + 2 glowing monster eyes
        const gum = new THREE.Mesh(
          new THREE.TorusGeometry(1.04, 0.13, 10, 36),
          new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x7f1d1d, emissiveIntensity: 0.4, roughness: 0.4 })
        );
        gum.rotation.x = Math.PI / 2; gum.position.y = 0.14;
        this.visualGroup.add(gum);

        const teethGrp = new THREE.Group();
        const tMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.3 });
        const tGeo = new THREE.ConeGeometry(0.12, 0.34, 4);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          const t = new THREE.Mesh(tGeo, tMat);
          t.position.set(Math.cos(a) * 0.94, 0.18, Math.sin(a) * 0.94);
          t.lookAt(0, 0.14, 0); t.rotateX(Math.PI / 2);
          teethGrp.add(t);
        }
        this.visualGroup.add(teethGrp);
        this.fxNodes.jaws = teethGrp;

        // Two glowing monster eyes on upper rim
        const eyeGeo = new THREE.SphereGeometry(0.16, 12, 10);
        const pupilGeo = new THREE.SphereGeometry(0.08, 10, 8);
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        const pupMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
        [-0.36, 0.36].forEach((ox) => {
          const eye = new THREE.Mesh(eyeGeo, eyeMat);
          eye.position.set(ox, 0.34, -1.04);
          const pup = new THREE.Mesh(pupilGeo, pupMat);
          pup.position.set(ox, 0.36, -1.16);
          this.visualGroup.add(eye, pup);
        });
      } else if (st === 'donut') {
        // Plump golden dough + glossy pink frosted torus + 18 colorful sprinkles
        const dough = new THREE.Mesh(
          new THREE.TorusGeometry(1.06, 0.21, 14, 40),
          new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.72 })
        );
        dough.rotation.x = Math.PI / 2; dough.position.y = 0.14;
        this.visualGroup.add(dough);

        const icing = new THREE.Mesh(
          new THREE.TorusGeometry(1.06, 0.185, 12, 40),
          new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xbe185d, emissiveIntensity: 0.18, roughness: 0.18, metalness: 0.1 })
        );
        icing.rotation.x = Math.PI / 2; icing.position.y = 0.21;
        this.visualGroup.add(icing);

        const spGrp = new THREE.Group();
        const cols = [0xff4d6d, 0x38bdf8, 0xfacc15, 0x4ade80, 0xffffff, 0xa855f7];
        const spGeo = new THREE.BoxGeometry(0.14, 0.055, 0.055);
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * Math.PI * 2;
          const rr = 0.96 + (i % 3) * 0.09;
          const m = new THREE.Mesh(spGeo, new THREE.MeshBasicMaterial({ color: cols[i % cols.length] }));
          m.position.set(Math.cos(a) * rr, 0.39, Math.sin(a) * rr);
          m.rotation.set(0.15, a + i * 0.7, 0.1);
          spGrp.add(m);
        }
        this.visualGroup.add(spGrp);
        this.fxNodes.orbitGroup = spGrp;
      } else if (st === 'royal') {
        // Ornate scalloped golden rim + ruby & emerald gems
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.4, roughness: 0.22, metalness: 0.85 });
        const baseGold = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.13, 10, 40), goldMat);
        baseGold.rotation.x = Math.PI / 2; baseGold.position.y = 0.15;
        this.visualGroup.add(baseGold);

        const scallopGrp = new THREE.Group();
        const beadGeo = new THREE.SphereGeometry(0.13, 10, 8);
        const gemGeo = new THREE.OctahedronGeometry(0.12, 0);
        const gemCols = [0xef4444, 0x10b981, 0x3b82f6];
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          const b = new THREE.Mesh(beadGeo, goldMat);
          b.position.set(Math.cos(a) * 1.15, 0.18, Math.sin(a) * 1.15);
          scallopGrp.add(b);
          if (i % 2 === 0) {
            const g = new THREE.Mesh(gemGeo, new THREE.MeshStandardMaterial({ color: gemCols[(i / 2) % 3], emissive: gemCols[(i / 2) % 3], emissiveIntensity: 0.55 }));
            g.position.set(Math.cos(a) * 1.06, 0.29, Math.sin(a) * 1.06);
            scallopGrp.add(g);
          }
        }
        this.visualGroup.add(scallopGrp);
        this.fxNodes.orbitGroup = scallopGrp;
      } else {
        // Crisp multi-ring neon bevel + orbiting comet arcs
        const torus = new THREE.Mesh(
          new THREE.TorusGeometry(1.04, 0.11, 10, 40),
          new THREE.MeshStandardMaterial({ color: rimCol, emissive: glowCol, emissiveIntensity: 0.72, roughness: 0.25, metalness: 0.35 })
        );
        torus.rotation.x = Math.PI / 2; torus.position.y = 0.14;
        this.visualGroup.add(torus);

        const comets = new THREE.Group();
        const arcMat = new THREE.MeshBasicMaterial({ color: accCol });
        for (let i = 0; i < 3; i++) {
          const arc = new THREE.Mesh(new THREE.TorusGeometry(1.19, 0.04, 8, 18, Math.PI * 0.45), arcMat);
          arc.rotation.x = Math.PI / 2; arc.rotation.z = (i * Math.PI * 2) / 3;
          arc.position.y = 0.17;
          comets.add(arc);
        }
        this.visualGroup.add(comets);
        this.fxNodes.orbitGroup = comets;
      }
      this._updateCrownVisibility();
    }

    _updateCrownVisibility() {
      if (this.crown) this.crown.visible = this.alive && (this.isTop1 || this.skinStyle === 'royal');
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
      this._updateCrownVisibility();
    }

    getSpeed() { return Math.max(11, 22 - 0.34 * this.radius); }

    addScore(pts, isCar) {
      const prevLv = this.level;
      this.score = Math.max(0, this.score + pts);
      this.eatenCount++;
      if (isCar) this.carsEaten++;
      const lr = calcLevelAndRadius(this.score);
      this.level = lr.level; this.targetRadius = lr.radius;
      if (this.level > this.maxLevel) this.maxLevel = this.level;
      if (this.targetRadius > this.maxRadius) this.maxRadius = this.targetRadius;
      return { leveledUp: this.level > prevLv, newLevel: this.level };
    }

    setScore(newScore) {
      this.score = Math.max(0, Math.floor(newScore));
      const lr = calcLevelAndRadius(this.score);
      this.level = lr.level; this.targetRadius = lr.radius; this.radius = lr.radius;
      this._syncScale();
    }

    spawnBurst(colorHex, count) {
      if (this.particles.length >= 16) return;
      const n = Math.min(6, count || 4, 16 - this.particles.length);
      const geo = new THREE.BoxGeometry(0.26, 0.26, 0.26);
      const mat = new THREE.MeshBasicMaterial({ color: colorHex || this.skin.rimColor || '#ff5c7c', transparent: true, opacity: 0.95 });
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(geo, mat.clone());
        const a = Math.random() * Math.PI * 2;
        const spd = 2.4 + Math.random() * 4.8;
        m.position.set(this.x + Math.cos(a) * this.radius * 0.4, 0.4, this.z + Math.sin(a) * this.radius * 0.4);
        this.scene.add(m);
        this.particles.push({ mesh: m, vx: Math.cos(a) * spd, vy: 5 + Math.random() * 4.5, vz: Math.sin(a) * spd, life: 0.45 + Math.random() * 0.25, maxLife: 0.65 });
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
      const labelScale = Math.max(2.2, Math.min(6.4, r * 0.72));
      this.nameSprite.scale.set(labelScale * 2.2, labelScale * 0.48, 1);
      this.nameSprite.position.set(0, Math.min(5.2, 1.4 + r * 0.18), 0);
      if (this.crown) this.crown.scale.setScalar(Math.max(0.9, Math.min(2.6, r * 0.22)));
    }

    updateAI(dt, holes, worldManager, safeZone) {
      if (!this.alive) return;
      if (this.aiHuntCooldown > 0) this.aiHuntCooldown -= dt;
      const worldHalf = (VC.Config && VC.Config.WORLD_HALF) || 180;

      // 1. FLEE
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
            fleeX += (dx / dist) * w; fleeZ += (dz / dist) * w; threatened = true;
          }
        }
      }
      if (threatened) {
        this.aiState = 'FLEE'; this.aiHuntId = null;
        const len = Math.hypot(fleeX, fleeZ) || 1;
        let tx = fleeX / len, tz = fleeZ / len;
        if (Math.abs(this.x) > worldHalf - 18) tx -= Math.sign(this.x) * 0.9;
        if (Math.abs(this.z) > worldHalf - 18) tz -= Math.sign(this.z) * 0.9;
        const l2 = Math.hypot(tx, tz) || 1;
        this.dirX = tx / l2; this.dirZ = tz / l2;
        return;
      }

      if (safeZone && safeZone.active) {
        const distC = Math.hypot(this.x, this.z);
        if (distC > safeZone.radius - Math.max(10, this.radius * 1.5)) {
          this.dirX = -this.x / (distC || 1); this.dirZ = -this.z / (distC || 1);
          return;
        }
      }

      // 2. HUNT (max 4.5s)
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
          const dx = prey.x - this.x, dz = prey.z - this.z, d = Math.hypot(dx, dz) || 1;
          this.dirX = dx / d; this.dirZ = dz / d;
          return;
        }
      }

      // 3. FORAGE (throttled spatial query every 0.35s per bot)
      this.aiState = 'FORAGE';
      this.aiForageTimer -= dt;
      if (this.aiTargetProp && (this.aiTargetProp.state !== 'IDLE' || this.aiTargetProp.radius > this.radius * 0.85)) {
        this.aiTargetProp = null;
      }
      if (this.aiForageTimer <= 0 || !this.aiTargetProp) {
        this.aiForageTimer = 0.35;
        let bestProp = null, bestScore = -Infinity;
        if (worldManager && typeof worldManager.queryNearby === 'function') {
          const nearby = worldManager.queryNearby(this.x, this.z, Math.max(26, this.radius * 5.0));
          const idealR = this.radius * 0.7;
          const limit = Math.min(nearby.length, 48);
          for (let i = 0; i < limit; i++) {
            const p = nearby[i];
            if (p.state !== 'IDLE' || p.radius > this.radius * 0.85) continue;
            if (safeZone && safeZone.active && Math.hypot(p.x, p.z) > safeZone.radius - 4) continue;
            const d = Math.hypot(p.x - this.x, p.z - this.z);
            const fit = 1 / (0.35 + Math.abs(p.radius - idealR));
            const val = fit * 18 + (p.score || 1) * 0.45 - d * 0.55;
            if (val > bestScore) { bestScore = val; bestProp = p; }
          }
        }
        this.aiTargetProp = bestProp;
      }
      if (this.aiTargetProp) {
        const dx = this.aiTargetProp.x - this.x, dz = this.aiTargetProp.z - this.z, d = Math.hypot(dx, dz) || 1;
        this.dirX = dx / d; this.dirZ = dz / d;
      } else {
        this.aiWanderTimer -= dt;
        if (this.aiWanderTimer <= 0) {
          this.aiWanderTimer = 1.6 + Math.random() * 2.0;
          const toCenter = Math.atan2(-this.z, -this.x);
          this.aiWanderAngle = Math.hypot(this.x, this.z) > worldHalf * 0.72 ? toCenter + (Math.random() - 0.5) * 1.1 : Math.random() * Math.PI * 2;
        }
        this.dirX = Math.cos(this.aiWanderAngle); this.dirZ = Math.sin(this.aiWanderAngle);
      }
    }

    move(dt, worldHalf, onIce) {
      if (!this.alive) return;
      const spd = this.getSpeed() * (this.isBot ? 0.92 : 1.0);
      const mag = Math.hypot(this.dirX, this.dirZ);
      let tvx = 0, tvz = 0;
      if (mag > 0.04) {
        const k = Math.min(1, mag);
        tvx = (this.dirX / mag) * spd * k;
        tvz = (this.dirZ / mag) * spd * k;
      }
      const accel = Math.min(1, dt * (onIce ? 6.5 : 22));
      this.vx += (tvx - this.vx) * accel;
      this.vz += (tvz - this.vz) * accel;
      this.x += this.vx * dt;
      this.z += this.vz * dt;
      const lim = Math.max(10, (worldHalf || 320) - Math.max(3, this.radius * 0.5));
      if (this.x < -lim) { this.x = -lim; this.vx = 0; } else if (this.x > lim) { this.x = lim; this.vx = 0; }
      if (this.z < -lim) { this.z = -lim; this.vz = 0; } else if (this.z > lim) { this.z = lim; this.vz = 0; }
    }

    update(dt, time) {
      if (this.spawnProtect > 0) this.spawnProtect = Math.max(0, this.spawnProtect - dt);
      if (this.alive) {
        this.radius += (this.targetRadius - this.radius) * Math.min(1, dt * 7);
        this.group.position.set(this.x, 0, this.z);
        this._syncScale();
        this.group.visible = this.spawnProtect > 0 ? Math.floor(time * 12) % 2 === 0 : true;
        this._updateCrownVisibility();

        if (this.fxNodes.halo) {
          const p = 0.96 + Math.sin(time * 4.0) * 0.06;
          this.fxNodes.halo.scale.set(p, p, 1);
        }
        if (this.fxNodes.vortex) this.fxNodes.vortex.rotation.z -= dt * 2.1;
        if (this.fxNodes.orbitGroup) this.fxNodes.orbitGroup.rotation.y += dt * 1.75;
        if (this.fxNodes.jaws) {
          const chomp = 0.94 + Math.sin(time * 6.5) * 0.09;
          this.fxNodes.jaws.scale.set(chomp, 1, chomp);
          this.fxNodes.jaws.rotation.y += dt * 0.7;
        }
        if (this.fxNodes.ears) {
          this.fxNodes.ears.position.y = Math.abs(Math.sin(time * 6.0)) * 0.12;
          this.fxNodes.ears.rotation.z = Math.sin(time * 4.5) * 0.08;
        }
        if (this.fxNodes.embers) {
          this.fxNodes.embers.rotation.y += dt * 1.1;
          this.fxNodes.embers.children.forEach((m) => { m.position.y = 0.16 + ((time * 1.4 + m.userData.phase) % 0.65); });
        }
        if (this.fxNodes.lightning) {
          const pos = this.fxNodes.lightning.geometry.attributes.position;
          for (let i = 0; i <= 24; i++) {
            const a = (i / 24) * Math.PI * 2 + time * 2.6;
            const r = (i % 2 === 0 ? 1.24 : 0.96) + Math.sin(time * 26 + i * 3) * 0.09;
            pos.setXYZ(i, Math.cos(a) * r, 0.22 + Math.sin(time * 30 + i) * 0.04, Math.sin(a) * r);
          }
          pos.needsUpdate = true;
        }
        if (this.crown && this.crown.visible) {
          this.crown.position.y = Math.min(7.8, 2.8 + this.radius * 0.25) + Math.sin(time * 3.5) * 0.35;
          this.crown.rotation.y += dt * 2.0;
        }
      } else {
        this.group.visible = false;
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.scene.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh.material.dispose();
          this.particles.splice(i, 1);
        } else {
          p.vy -= 18 * dt;
          p.mesh.position.x += p.vx * dt; p.mesh.position.y = Math.max(0.1, p.mesh.position.y + p.vy * dt); p.mesh.position.z += p.vz * dt;
          p.mesh.rotation.x += dt * 6; p.mesh.rotation.y += dt * 5;
          p.mesh.material.opacity = p.life / p.maxLife;
        }
      }

      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.life -= dt;
        if (sw.life <= 0) {
          this.scene.remove(sw.mesh); sw.mesh.geometry.dispose(); sw.mesh.material.dispose();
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
      this.particles.length = 0; this.shockwaves.length = 0;
      if (this.nameSprite && this.nameSprite.material.map) { this.nameSprite.material.map.dispose(); this.nameSprite.material.dispose(); }
    }
  }

  function findSafeRespawn(holes, worldHalf, myRadius) {
    const wh = worldHalf || 180, r = myRadius || R_MIN, pad = Math.min(34, wh * 0.2);
    const corners = [
      { x: -wh + pad, z: -wh + pad, bait: true }, { x: wh - pad, z: -wh + pad, bait: true },
      { x: -wh + pad, z: wh - pad, bait: true }, { x: wh - pad, z: wh - pad, bait: true }
    ];
    const candidates = corners.map((c) => ({ x: c.x + (Math.random() - 0.5) * 16, z: c.z + (Math.random() - 0.5) * 16, bait: true }));
    for (let i = 0; i < 16; i++) candidates.push({ x: (Math.random() * 2 - 1) * (wh - 26), z: (Math.random() * 2 - 1) * (wh - 26), bait: false });
    const threats = (holes || []).filter((h) => h && h.alive && h.radius >= r * 1.05);
    let best = candidates[0], bestScore = -Infinity;
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      let minClear = Infinity, safe = true;
      for (let j = 0; j < threats.length; j++) {
        const e = threats[j], d = Math.hypot(c.x - e.x, c.z - e.z), req = Math.max(22, 3 * e.radius + r);
        if (d < req) safe = false;
        if (d - req < minClear) minClear = d - req;
      }
      const sc = (safe ? 1000 : 0) + (c.bait ? 150 : 0) + Math.min(300, minClear);
      if (sc > bestScore) { bestScore = sc; best = c; }
    }
    return { x: best.x, z: best.z };
  }

  function drawPoly(ctx, sides, r, rot) {
    ctx.beginPath();
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2 + (rot || 0);
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function drawSkinPreview2D(canvas, skinOrId, time) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const s = getSkin(skinOrId), st = resolveStyle(s), t = time || 0;
    const w = canvas.width, h = canvas.height, cx = w * 0.5, cy = h * 0.5, r = Math.min(w, h) * 0.31;
    ctx.clearRect(0, 0, w, h);

    // Outer ambient glow + ground shadow
    const glow = ctx.createRadialGradient(cx, cy, r * 0.65, cx, cy, r * 1.48);
    glow.addColorStop(0, 'rgba(0,0,0,0)');
    glow.addColorStop(0.52, s.glowColor || s.rimColor || '#ff5c7c');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = 0.72 + Math.sin(t * 3.8) * 0.14;
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.48, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(cx, cy);

    // Core abyss (hexagonal for portal, circular for others)
    const coreGrad = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
    coreGrad.addColorStop(0, '#000000');
    coreGrad.addColorStop(0.68, s.coreColor || '#090314');
    coreGrad.addColorStop(1, '#1c1028');
    ctx.fillStyle = coreGrad;
    if (st === 'portal') { drawPoly(ctx, 6, r * 0.96, Math.PI / 6); ctx.fill(); }
    else { ctx.beginPath(); ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2); ctx.fill(); }

    if (st === 'cat') {
      ctx.strokeStyle = '#f97316'; ctx.lineWidth = Math.max(3.5, r * 0.24);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      [-1, 1].forEach((side) => {
        ctx.fillStyle = '#f97316';
        ctx.beginPath(); ctx.moveTo(side * r * 0.32, -r * 0.92); ctx.lineTo(side * r * 0.96, -r * 1.38); ctx.lineTo(side * r * 0.96, -r * 0.45); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#f9a8d4';
        ctx.beginPath(); ctx.moveTo(side * r * 0.46, -r * 0.88); ctx.lineTo(side * r * 0.84, -r * 1.18); ctx.lineTo(side * r * 0.84, -r * 0.58); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(side * r * 0.38, -r * 0.96, r * 0.16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#111111'; ctx.fillRect(side * r * 0.38 - r * 0.03, -r * 1.08, r * 0.06, r * 0.24);
        ctx.strokeStyle = '#fff7ed'; ctx.lineWidth = 1.5;
        [-0.2, 0, 0.2].forEach((dy) => { ctx.beginPath(); ctx.moveTo(side * r * 0.95, dy * r); ctx.lineTo(side * r * 1.42, (dy - 0.08) * r); ctx.stroke(); });
      });
      ctx.fillStyle = '#f472b6'; ctx.beginPath(); ctx.arc(0, -r * 0.78, r * 0.1, 0, Math.PI * 2); ctx.fill();
    } else if (st === 'shiba') {
      ctx.strokeStyle = '#ea9a3d'; ctx.lineWidth = Math.max(3.5, r * 0.24);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      [-1, 1].forEach((side) => {
        ctx.fillStyle = '#ea9a3d';
        ctx.beginPath(); ctx.moveTo(side * r * 0.34, -r * 0.9); ctx.lineTo(side * r * 0.94, -r * 1.32); ctx.lineTo(side * r * 0.96, -r * 0.48); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fef3c7'; ctx.beginPath(); ctx.arc(side * r * 0.78, -r * 0.62, r * 0.22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1c1917'; ctx.beginPath(); ctx.arc(side * r * 0.38, -r * 0.94, r * 0.11, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = '#1c1917'; ctx.beginPath(); ctx.arc(0, -r * 0.78, r * 0.12, 0, Math.PI * 2); ctx.fill();
    } else if (st === 'frog') {
      ctx.strokeStyle = '#22c55e'; ctx.lineWidth = Math.max(3.5, r * 0.24);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      [-0.5, 0.5].forEach((ox) => {
        ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.arc(ox * r, -r * 1.02, r * 0.34, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ox * r, -r * 1.04, r * 0.24, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(ox * r, -r * 1.06, r * 0.12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fb7185'; ctx.beginPath(); ctx.arc(ox * 1.55 * r, -r * 0.62, r * 0.14, 0, Math.PI * 2); ctx.fill();
      });
    } else if (st === 'panda') {
      ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = Math.max(3.5, r * 0.24);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      [-0.72, 0.72].forEach((ex) => {
        ctx.fillStyle = '#18181b'; ctx.beginPath(); ctx.arc(ex * r, -r * 0.96, r * 0.3, 0, Math.PI * 2); ctx.fill();
      });
      [-0.38, 0.38].forEach((ox) => {
        ctx.fillStyle = '#18181b'; ctx.beginPath(); ctx.ellipse(ox * r, -r * 0.96, r * 0.22, r * 0.16, ox * 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ox * r, -r * 0.98, r * 0.08, 0, Math.PI * 2); ctx.fill();
      });
    } else if (st === 'bunny') {
      ctx.strokeStyle = '#fce7f3'; ctx.lineWidth = Math.max(3.5, r * 0.24);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      const bounce = Math.abs(Math.sin(t * 5)) * r * 0.1;
      [-0.4, 0.4].forEach((ex) => {
        ctx.save(); ctx.translate(ex * r, -r * 1.15 - bounce); ctx.rotate(ex * 0.25);
        ctx.fillStyle = '#fce7f3'; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.2, r * 0.48, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f472b6'; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.1, r * 0.34, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
      [-0.34, 0.34].forEach((ox) => { ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.arc(ox * r, -r * 0.94, r * 0.1, 0, Math.PI * 2); ctx.fill(); });
      ctx.fillStyle = '#f472b6'; ctx.beginPath(); ctx.arc(0, -r * 0.78, r * 0.1, 0, Math.PI * 2); ctx.fill();
    } else if (st === 'shark') {
      ctx.strokeStyle = '#0284c7'; ctx.lineWidth = Math.max(3.5, r * 0.24);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#0284c7';
      ctx.beginPath(); ctx.moveTo(-r * 0.26, -r * 0.98); ctx.lineTo(0, -r * 1.56); ctx.lineTo(r * 0.28, -r * 0.98); ctx.closePath(); ctx.fill();
      [-1, 1].forEach((side) => {
        ctx.beginPath(); ctx.moveTo(side * r * 0.96, -r * 0.18); ctx.lineTo(side * r * 1.46, r * 0.18); ctx.lineTo(side * r * 0.96, r * 0.32); ctx.closePath(); ctx.fill();
      });
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 8; i++) {
        ctx.rotate((Math.PI * 2) / 8);
        ctx.beginPath(); ctx.moveTo(r * 0.95, -r * 0.14); ctx.lineTo(r * 0.64, 0); ctx.lineTo(r * 0.95, r * 0.14); ctx.closePath(); ctx.fill();
      }
    } else if (st === 'lion') {
      ctx.save(); ctx.rotate(t * 0.6);
      ctx.fillStyle = '#c2410c';
      for (let i = 0; i < 14; i++) {
        ctx.rotate((Math.PI * 2) / 14);
        ctx.beginPath(); ctx.moveTo(r * 0.92, -r * 0.18); ctx.lineTo(r * 1.42, 0); ctx.lineTo(r * 0.92, r * 0.18); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = Math.max(3.5, r * 0.22);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      [-0.58, 0.58].forEach((ex) => { ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(ex * r, -r * 0.96, r * 0.22, 0, Math.PI * 2); ctx.fill(); });
    } else if (st === 'dragon') {
      ctx.strokeStyle = '#dc2626'; ctx.lineWidth = Math.max(3.5, r * 0.24);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      [-1, 1].forEach((side) => {
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.moveTo(side * r * 0.34, -r * 0.95); ctx.lineTo(side * r * 0.84, -r * 1.52); ctx.lineTo(side * r * 0.72, -r * 0.78); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(side * r * 0.36, -r * 0.96, r * 0.14, 0, Math.PI * 2); ctx.fill();
      });
    } else if (st === 'pizza') {
      ctx.strokeStyle = '#d97706'; ctx.lineWidth = Math.max(5, r * 0.34);
      ctx.beginPath(); ctx.arc(0, 0, r * 1.04, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = Math.max(3.5, r * 0.2);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2); ctx.stroke();
      ctx.save(); ctx.rotate(t * 0.6);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.98, Math.sin(a) * r * 0.98, r * 0.14, 0, Math.PI * 2); ctx.fill();
        if (i % 2 === 0) {
          ctx.fillStyle = '#16a34a'; ctx.beginPath(); ctx.arc(Math.cos(a + 0.38) * r * 1.0, Math.sin(a + 0.38) * r * 1.0, r * 0.08, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    } else if (st === 'blackhole') {
      // Tilted glowing accretion disk + white-gold photon ring
      ctx.save();
      ctx.rotate(-0.35);
      ctx.scale(1.38, 0.52);
      ctx.rotate(t * 2.0);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath(); ctx.arc(0, 0, r * 1.08, 0, 1.25);
        ctx.strokeStyle = i % 2 === 0 ? '#ff7b00' : '#ffd166';
        ctx.lineWidth = Math.max(3, r * 0.18); ctx.lineCap = 'round'; ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = Math.max(2.5, r * 0.12);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2); ctx.stroke();
    } else if (st === 'portal') {
      // Hexagonal metallic frame + 6 glowing corner nodes + inner rotating rune hex
      ctx.strokeStyle = s.rimColor || '#14f195'; ctx.lineWidth = Math.max(3, r * 0.18);
      drawPoly(ctx, 6, r * 1.04, Math.PI / 6); ctx.stroke();
      ctx.save();
      ctx.rotate(-t * 1.4);
      ctx.strokeStyle = s.glowColor || '#00d2ff'; ctx.lineWidth = Math.max(1.6, r * 0.07);
      drawPoly(ctx, 6, r * 0.78, 0); ctx.stroke();
      ctx.restore();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        ctx.fillStyle = s.accentColor || '#9945ff';
        ctx.beginPath(); ctx.arc(Math.cos(a) * r * 1.06, Math.sin(a) * r * 1.06, Math.max(2.5, r * 0.13), 0, Math.PI * 2); ctx.fill();
      }
    } else if (st === 'galaxy') {
      ctx.save();
      ctx.rotate(-t * 1.6);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath(); ctx.arc(0, 0, r * 1.12, 0, 1.15);
        ctx.strokeStyle = i % 2 === 0 ? '#ec4899' : '#38bdf8';
        ctx.lineWidth = Math.max(2.5, r * 0.14); ctx.lineCap = 'round'; ctx.stroke();
      }
      ctx.rotate(t * 2.8);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2, rr = r * (1.05 + (i % 2) * 0.25);
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#fef08a';
        ctx.beginPath(); ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, Math.max(1.6, r * 0.065), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    } else if (st === 'magma') {
      ctx.strokeStyle = '#ff5500'; ctx.lineWidth = Math.max(3, r * 0.16);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.save(); ctx.rotate(t * 0.4);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ctx.save(); ctx.rotate(a);
        ctx.fillStyle = i % 2 === 0 ? '#3b2429' : '#26171b';
        ctx.strokeStyle = '#ff7b00'; ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(r * 0.9, -r * 0.18); ctx.lineTo(r * 1.26, -r * 0.06); ctx.lineTo(r * 1.18, r * 0.18); ctx.lineTo(r * 0.88, r * 0.14);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    } else if (st === 'frost') {
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = Math.max(2.5, r * 0.14);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.98, 0, Math.PI * 2); ctx.stroke();
      ctx.save(); ctx.rotate(t * 0.9);
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = i % 2 === 0 ? '#e0f2fe' : '#7dd3fc';
        ctx.beginPath();
        ctx.moveTo(r * 0.9, -r * 0.12); ctx.lineTo(r * 1.42, 0); ctx.lineTo(r * 0.9, r * 0.12);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    } else if (st === 'storm') {
      ctx.strokeStyle = '#3b82f6'; ctx.lineWidth = Math.max(2.5, r * 0.14);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = Math.max(2, r * 0.09);
      ctx.beginPath();
      for (let i = 0; i <= 16; i++) {
        const a = (i / 16) * Math.PI * 2 + t * 2.2;
        const rr = r * (i % 2 === 0 ? 1.32 : 0.92) + Math.sin(t * 18 + i * 2) * r * 0.05;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.stroke();
    } else if (st === 'jaws') {
      ctx.strokeStyle = '#dc2626'; ctx.lineWidth = Math.max(3.5, r * 0.22);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      const chomp = 0.94 + Math.sin(t * 6) * 0.08;
      ctx.save(); ctx.scale(chomp, chomp);
      ctx.fillStyle = '#fffbeb';
      for (let i = 0; i < 10; i++) {
        ctx.rotate((Math.PI * 2) / 10);
        ctx.beginPath();
        ctx.moveTo(r * 0.96, -r * 0.14); ctx.lineTo(r * 0.62, 0); ctx.lineTo(r * 0.96, r * 0.14);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      // 2 monster eyes on top
      [-0.36, 0.36].forEach((ox) => {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.arc(ox * r, -r * 0.98, r * 0.22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#111111';
        ctx.beginPath(); ctx.arc(ox * r, -r * 1.0, r * 0.1, 0, Math.PI * 2); ctx.fill();
      });
    } else if (st === 'donut') {
      ctx.strokeStyle = '#d99b52'; ctx.lineWidth = Math.max(5, r * 0.36);
      ctx.beginPath(); ctx.arc(0, 0, r * 1.02, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#f472b6'; ctx.lineWidth = Math.max(4, r * 0.26);
      ctx.beginPath(); ctx.arc(0, 0, r * 1.02, 0, Math.PI * 2); ctx.stroke();
      ctx.save(); ctx.rotate(t * 0.7);
      const cols = ['#ff4d6d', '#38bdf8', '#facc15', '#4ade80', '#ffffff', '#a855f7'];
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        ctx.save(); ctx.rotate(a);
        ctx.fillStyle = cols[i % cols.length];
        ctx.fillRect(r * (0.92 + (i % 2) * 0.1), -r * 0.045, r * 0.18, r * 0.075);
        ctx.restore();
      }
      ctx.restore();
    } else if (st === 'royal') {
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = Math.max(3.5, r * 0.2);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.save(); ctx.rotate(t * 0.8);
      const gems = ['#ef4444', '#10b981', '#3b82f6'];
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15, r * 0.13, 0, Math.PI * 2); ctx.fill();
        if (i % 2 === 0) {
          ctx.fillStyle = gems[(i / 2) % 3];
          ctx.beginPath(); ctx.arc(Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02, r * 0.11, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
      // Floating mini golden crown on top
      const cyOff = -r * 1.12 + Math.sin(t * 3.5) * r * 0.08;
      ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#b45309'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.34, cyOff); ctx.lineTo(-r * 0.38, cyOff - r * 0.32); ctx.lineTo(-r * 0.15, cyOff - r * 0.14);
      ctx.lineTo(0, cyOff - r * 0.38); ctx.lineTo(r * 0.15, cyOff - r * 0.14); ctx.lineTo(r * 0.38, cyOff - r * 0.32);
      ctx.lineTo(r * 0.34, cyOff); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      // Crisp multi-ring neon bevel + orbiting comet arcs
      ctx.strokeStyle = s.rimColor || '#ff2e55'; ctx.lineWidth = Math.max(3, r * 0.18);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.save(); ctx.rotate(t * 1.8);
      ctx.strokeStyle = s.accentColor || '#ffffff'; ctx.lineWidth = Math.max(2, r * 0.08); ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.beginPath(); ctx.arc(0, 0, r * 1.18, 0, 0.9); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  VC.Holes = { HoleEntity, findSafeRespawn, drawSkinPreview2D };
})();
