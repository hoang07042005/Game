(function (global) {
  'use strict';
  const VC = (global.VortexCity = global.VortexCity || {});

  const ROAD_POSITIONS = [-220, -132, -44, 44, 132, 220];
  const ROAD_WIDTH = 13;
  const SIDEWALK_WIDTH = 3.5;
  const HALF_CORRIDOR = ROAD_WIDTH * 0.5 + SIDEWALK_WIDTH; // 10

  const PALETTE_CAR = [0xe63946, 0x2563eb, 0xf59e0b, 0x10b981, 0x8b5cf6, 0xf97316, 0x06b6d4, 0xec4899, 0xf8fafc, 0x334155];
  const PALETTE_SHIRT = [0xef4444, 0x3b82f6, 0xfacc15, 0x22c55e, 0xa855f7, 0xf97316, 0xec4899, 0x14b8a6, 0xf8fafc];
  const PALETTE_PANTS = [0x1e293b, 0x334155, 0x1d4ed8, 0x3f3f46, 0x451a03];
  const PALETTE_HAIR = [0x1c1917, 0x451a03, 0x78350f, 0xd97706, 0xfde047, 0x94a3b8];
  const PALETTE_ROOF = [0xb91c1c, 0x9a3412, 0x1d4ed8, 0x0f766e, 0x334155, 0x6d28d9];
  const PALETTE_UMBRELLA = [0xef4444, 0x0ea5e9, 0xf59e0b, 0x10b981, 0xec4899, 0x8b5cf6];

  function rand(min, max) { return min + Math.random() * (max - min); }
  function randInt(min, max) { return Math.floor(rand(min, max + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function makeCanvasTex(w, h, drawFn, repeatX = 1, repeatY = 1) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (repeatX !== 1 || repeatY !== 1) tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 4;
    return tex;
  }

  class WorldManager {
    constructor(scene, mapId) {
      const cfg = VC.Config || { WORLD_SIZE: 640, WORLD_HALF: 320, GRID_CELL_SIZE: 24, MAPS: {} };
      this.scene = scene;
      this.mapId = cfg.MAPS && cfg.MAPS[mapId] ? mapId : 'city';
      this.mapCfg = (cfg.MAPS && cfg.MAPS[this.mapId]) || {
        sky: 0x74c7ff, fog: 0xaad8ff, fogNear: 95, fogFar: 285, ground: 0x66bb6a,
        road: 0x3b404c, sidewalk: 0xd8dce3, grass: 0x57b85c, sunColor: 0xfff7e6, sunIntensity: 1.05, hemiSky: 0x99dcff, hemiGround: 0x4b7042
      };
      this.worldSize = cfg.WORLD_SIZE || 640;
      this.worldHalf = cfg.WORLD_HALF || 320;
      this.cellSize = cfg.GRID_CELL_SIZE || 24;

      this.props = [];
      this.grid = new Map();
      this._nextId = 1;
      this._time = 0;
      this._geos = new Map();
      this._mats = new Map();
      this._texs = [];
      this._lights = [];
      this._envGroup = new THREE.Group();
      this._propGroup = new THREE.Group();

      this._initTextures();
      this._setupAtmosphere();
      this._buildTerrainAndRoads();
      this._populateWorld();
      this.scene.add(this._envGroup);
      this.scene.add(this._propGroup);
    }

    _geo(key, factory) {
      let g = this._geos.get(key);
      if (!g) { g = factory(); this._geos.set(key, g); }
      return g;
    }

    _mat(key, factory) {
      let m = this._mats.get(key);
      if (!m) { m = factory(); this._mats.set(key, m); }
      return m;
    }

    _stdMat(color, roughness = 0.72, metalness = 0.08, emissive = 0x000000, emissiveIntensity = 0) {
      const key = `std_${color}_${roughness}_${metalness}_${emissive}_${emissiveIntensity}`;
      return this._mat(key, () => new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity }));
    }

    _texMat(key, tex, opts = {}) {
      return this._mat(key, () => new THREE.MeshStandardMaterial(Object.assign({ map: tex, roughness: 0.78, metalness: 0.05 }, opts)));
    }

    _regTex(t) { this._texs.push(t); return t; }

    _initTextures() {
      const hex = (n) => '#' + n.toString(16).padStart(6, '0');
      const m = this.mapCfg;

      // 1. Grass / ground turf texture
      this._grassTex = this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = hex(m.grass); ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 420; i++) {
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
          ctx.fillRect(Math.random() * w, Math.random() * h, 3, 5);
        }
      }, 42, 42));

      // 2. Tiled concrete sidewalk
      this._sidewalkTex = this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = hex(m.sidewalk); ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(0,0,0,0.14)'; ctx.lineWidth = 2;
        for (let i = 0; i <= 128; i += 32) {
          ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
        }
        for (let i = 0; i < 160; i++) {
          ctx.fillStyle = 'rgba(0,0,0,0.04)';
          ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
      }, 1, 1));

      // 3. Asphalt road with grain + curb edge lines
      this._roadTex = this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = hex(m.road); ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 500; i++) {
          ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)';
          ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(0, 3, w, 2); ctx.fillRect(0, h - 5, w, 2);
      }, 48, 1));

      this._roadTexV = this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = hex(m.road); ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 500; i++) {
          ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)';
          ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(3, 0, 2, h); ctx.fillRect(w - 5, 0, 2, h);
      }, 1, 48));

      // 4. Glass skyscraper curtain-wall textures (3 sleek architectural palettes)
      const glassThemes = [
        ['#1e3a5f', '#60a5fa', '#93c5fd', '#1e293b'],
        ['#134e4a', '#2dd4bf', '#99f6e4', '#0f172a'],
        ['#312e81', '#818cf8', '#c7d2fe', '#1e1b4b']
      ];
      this._towerMats = glassThemes.map(([base, pane, glint, mullion], idx) => {
        const tex = this._regTex(makeCanvasTex(128, 256, (ctx, w, h) => {
          ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
          const cols = 4, rows = 8, pad = 4;
          const cw = w / cols, rh = h / rows;
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const lit = ((r * 7 + c * 13 + idx * 5) % 5) === 0;
              const grad = ctx.createLinearGradient(c * cw, r * rh, c * cw, (r + 1) * rh);
              grad.addColorStop(0, lit ? '#fef08a' : glint);
              grad.addColorStop(1, lit ? '#f59e0b' : pane);
              ctx.fillStyle = grad;
              ctx.fillRect(c * cw + pad, r * rh + pad, cw - pad * 2, rh - pad * 2);
            }
            ctx.fillStyle = mullion; ctx.fillRect(0, r * rh, w, 3);
          }
        }, 1, 2));
        return this._texMat(`tower_mat_${idx}`, tex, { roughness: 0.25, metalness: 0.45 });
      });

      // 5. Residential stucco / brick facade textures with framed windows
      const houseColors = [
        ['#fef3c7', '#e5d4a8'], ['#fecdd3', '#f4a7b2'], ['#dbeafe', '#b8d5f5'],
        ['#dcfce7', '#b3e6c5'], ['#ffedd5', '#f5cba0'], ['#ede9fe', '#d3c9f5']
      ];
      this._houseMats = houseColors.map(([wall, trim], idx) => {
        const tex = this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
          ctx.fillStyle = wall; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = trim;
          for (let y = 0; y < h; y += 16) ctx.fillRect(0, y, w, 2);
          // 2x2 framed windows
          for (let r = 0; r < 2; r++) {
            for (let c = 0; c < 2; c++) {
              const wx = 14 + c * 58, wy = 14 + r * 58;
              ctx.fillStyle = '#ffffff'; ctx.fillRect(wx - 3, wy - 3, 42, 40);
              ctx.fillStyle = (r + c + idx) % 3 === 0 ? '#fde68a' : '#334155';
              ctx.fillRect(wx, wy, 36, 34);
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(wx + 17, wy, 2, 34);
              ctx.fillRect(wx, wy + 16, 36, 2);
              ctx.fillStyle = '#cbd5e1'; ctx.fillRect(wx - 5, wy + 34, 46, 5);
            }
          }
        }));
        return this._texMat(`house_mat_${idx}`, tex, { roughness: 0.82, metalness: 0.02 });
      });

      // 6. Roof shingle texture
      this._roofTex = this._regTex(makeCanvasTex(64, 64, (ctx, w, h) => {
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        for (let y = 0; y < h; y += 8) {
          ctx.fillRect(0, y, w, 2);
          const off = (y / 8) % 2 ? 8 : 0;
          for (let x = off; x < w; x += 16) ctx.fillRect(x, y, 1, 8);
        }
      }, 3, 3));

      // 7. Corrugated warehouse metal
      this._warehouseMat = this._texMat('wh_corr', this._regTex(makeCanvasTex(64, 64, (ctx, w, h) => {
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 8) {
          ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(x, 0, 3, h);
          ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fillRect(x + 4, 0, 3, h);
        }
      }, 3, 2)), { roughness: 0.6, metalness: 0.35 });

      // 8. Striped awning textures
      this._awningMats = ['#ef4444', '#2563eb', '#10b981', '#f59e0b'].map((col, idx) => {
        const tex = this._regTex(makeCanvasTex(64, 64, (ctx, w, h) => {
          for (let x = 0; x < w; x += 16) {
            ctx.fillStyle = (x / 16) % 2 === 0 ? col : '#f8fafc';
            ctx.fillRect(x, 0, 16, h);
          }
        }, 2, 1));
        return this._texMat(`awning_${idx}`, tex, { roughness: 0.85, metalness: 0.0 });
      });

      // 9. Clock face texture
      this._clockMat = this._texMat('clock_face', this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, w, h);
        ctx.beginPath(); ctx.arc(64, 64, 56, 0, Math.PI * 2); ctx.fillStyle = '#fef9c3'; ctx.fill();
        ctx.lineWidth = 5; ctx.strokeStyle = '#d97706'; ctx.stroke();
        ctx.fillStyle = '#0f172a';
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          ctx.beginPath(); ctx.arc(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44, i % 3 === 0 ? 4 : 2.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = '#0f172a'; ctx.lineCap = 'round';
        ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(44, 46); ctx.stroke();
        ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(90, 42); ctx.stroke();
      })), { roughness: 0.4, metalness: 0.1 });

      // 10. Street sign textures (STOP & Speed)
      this._stopSignMat = this._texMat('sign_stop', this._regTex(makeCanvasTex(64, 64, (ctx) => {
        ctx.fillStyle = '#dc2626'; ctx.fillRect(0, 0, 64, 64);
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.strokeRect(5, 5, 54, 54);
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('STOP', 32, 33);
      })), { roughness: 0.4, metalness: 0.2 });

      this._speedSignMat = this._texMat('sign_speed', this._regTex(makeCanvasTex(64, 64, (ctx) => {
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, 64, 64);
        ctx.beginPath(); ctx.arc(32, 32, 26, 0, Math.PI * 2); ctx.lineWidth = 6; ctx.strokeStyle = '#dc2626'; ctx.stroke();
        ctx.fillStyle = '#0f172a'; ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('50', 32, 34);
      })), { roughness: 0.4, metalness: 0.2 });
    }

    _setupAtmosphere() {
      const m = this.mapCfg;
      this.scene.background = new THREE.Color(m.sky);
      this.scene.fog = new THREE.Fog(m.fog, m.fogNear || 95, m.fogFar || 275);
      const hemi = new THREE.HemisphereLight(m.hemiSky || 0x99dcff, m.hemiGround || 0x4b7042, 0.9);
      hemi.position.set(0, 120, 0);
      const sun = new THREE.DirectionalLight(m.sunColor || 0xfff7e6, m.sunIntensity || 1.1);
      sun.position.set(105, 165, 80);
      const fill = new THREE.DirectionalLight(0xaad4ff, 0.35);
      fill.position.set(-95, 65, -90);
      this._lights.push(hemi, sun, fill);
      this.scene.add(hemi, sun, fill);
    }

    _buildTerrainAndRoads() {
      const S = this.worldSize;
      const H = this.worldHalf;

      // Textured lush grass ground
      const ground = new THREE.Mesh(
        this._geo('ground', () => new THREE.PlaneGeometry(S + 140, S + 140)),
        this._texMat('ground_mat', this._grassTex, { roughness: 0.92, metalness: 0 })
      );
      ground.rotation.x = -Math.PI * 0.5; ground.position.y = -0.05;
      this._envGroup.add(ground);

      // Outer perimeter wall/curb
      const borderMat = this._stdMat(0x262b36, 0.78, 0.12);
      const bThick = 4;
      const bLong = this._geo('border_h', () => new THREE.BoxGeometry(S + bThick * 2, 1.8, bThick));
      const bSide = this._geo('border_v', () => new THREE.BoxGeometry(bThick, 1.8, S));
      [-H - bThick * 0.5, H + bThick * 0.5].forEach((z) => {
        const bm = new THREE.Mesh(bLong, borderMat); bm.position.set(0, 0.7, z); this._envGroup.add(bm);
      });
      [-H - bThick * 0.5, H + bThick * 0.5].forEach((x) => {
        const bm = new THREE.Mesh(bSide, borderMat); bm.position.set(x, 0.7, 0); this._envGroup.add(bm);
      });

      // Textured sidewalks & asphalt roads
      const swMatX = this._texMat('sw_mx', this._regTex(this._sidewalkTex.clone()), { roughness: 0.85 });
      swMatX.map.needsUpdate = true; swMatX.map.repeat.set(64, 2);
      const swMatZ = this._texMat('sw_mz', this._regTex(this._sidewalkTex.clone()), { roughness: 0.85 });
      swMatZ.map.needsUpdate = true; swMatZ.map.repeat.set(2, 64);
      const rdMatX = this._texMat('rd_mx', this._roadTex, { roughness: 0.86, metalness: 0.04 });
      const rdMatZ = this._texMat('rd_mz', this._roadTexV, { roughness: 0.86, metalness: 0.04 });
      const dashMat = this._mat('dash_m', () => new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
      const crossMat = this._mat('cw_m', () => new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }));

      const swGeoX = this._geo('sw_x', () => new THREE.PlaneGeometry(S, HALF_CORRIDOR * 2));
      const swGeoZ = this._geo('sw_z', () => new THREE.PlaneGeometry(HALF_CORRIDOR * 2, S));
      const rdGeoX = this._geo('rd_x', () => new THREE.PlaneGeometry(S, ROAD_WIDTH));
      const rdGeoZ = this._geo('rd_z', () => new THREE.PlaneGeometry(ROAD_WIDTH, S));
      const dashGeoX = this._geo('dash_x', () => new THREE.PlaneGeometry(4.0, 0.34));
      const dashGeoZ = this._geo('dash_z', () => new THREE.PlaneGeometry(0.34, 4.0));
      const cwGeoX = this._geo('cw_x', () => new THREE.PlaneGeometry(2.5, 0.82));
      const cwGeoZ = this._geo('cw_z', () => new THREE.PlaneGeometry(0.82, 2.5));

      for (const pos of ROAD_POSITIONS) {
        const swX = new THREE.Mesh(swGeoX, swMatX); swX.rotation.x = -Math.PI * 0.5; swX.position.set(0, 0.02, pos); this._envGroup.add(swX);
        const swZ = new THREE.Mesh(swGeoZ, swMatZ); swZ.rotation.x = -Math.PI * 0.5; swZ.position.set(pos, 0.025, 0); this._envGroup.add(swZ);
        const rdX = new THREE.Mesh(rdGeoX, rdMatX); rdX.rotation.x = -Math.PI * 0.5; rdX.position.set(0, 0.05, pos); this._envGroup.add(rdX);
        const rdZ = new THREE.Mesh(rdGeoZ, rdMatZ); rdZ.rotation.x = -Math.PI * 0.5; rdZ.position.set(pos, 0.055, 0); this._envGroup.add(rdZ);

        for (let d = -H + 8; d <= H - 8; d += 9) {
          if (ROAD_POSITIONS.some((rp) => Math.abs(d - rp) < 10.5)) continue;
          const dx = new THREE.Mesh(dashGeoX, dashMat); dx.rotation.x = -Math.PI * 0.5; dx.position.set(d, 0.072, pos); this._envGroup.add(dx);
          const dz = new THREE.Mesh(dashGeoZ, dashMat); dz.rotation.x = -Math.PI * 0.5; dz.position.set(pos, 0.072, d); this._envGroup.add(dz);
        }
      }

      // Crosswalks at every intersection
      for (const rx of ROAD_POSITIONS) {
        for (const rz of ROAD_POSITIONS) {
          for (let s = -4.2; s <= 4.2; s += 2.1) {
            const c1 = new THREE.Mesh(cwGeoX, crossMat); c1.rotation.x = -Math.PI * 0.5; c1.position.set(rx + 8.3, 0.075, rz + s); this._envGroup.add(c1);
            const c2 = new THREE.Mesh(cwGeoX, crossMat); c2.rotation.x = -Math.PI * 0.5; c2.position.set(rx - 8.3, 0.075, rz + s); this._envGroup.add(c2);
            const c3 = new THREE.Mesh(cwGeoZ, crossMat); c3.rotation.x = -Math.PI * 0.5; c3.position.set(rx + s, 0.075, rz + 8.3); this._envGroup.add(c3);
            const c4 = new THREE.Mesh(cwGeoZ, crossMat); c4.rotation.x = -Math.PI * 0.5; c4.position.set(rx + s, 0.075, rz - 8.3); this._envGroup.add(c4);
          }
        }
      }

      // Central Grand Plaza
      const plazaTex = this._regTex(this._sidewalkTex.clone());
      plazaTex.needsUpdate = true; plazaTex.repeat.set(8, 8);
      const plazaPad = new THREE.Mesh(
        this._geo('plaza_pad', () => new THREE.PlaneGeometry(68, 68)),
        this._texMat('plaza_mat', plazaTex, { roughness: 0.82 })
      );
      plazaPad.rotation.x = -Math.PI * 0.5; plazaPad.position.set(0, 0.04, 0);
      this._envGroup.add(plazaPad);

      const plazaRing = new THREE.Mesh(
        this._geo('plaza_ring', () => new THREE.RingGeometry(15.5, 22.5, 32)),
        this._stdMat(this.mapId === 'industrial' ? 0x8d95a3 : this.mapCfg.grass, 0.88, 0)
      );
      plazaRing.rotation.x = -Math.PI * 0.5; plazaRing.position.set(0, 0.06, 0);
      this._envGroup.add(plazaRing);
    }

    // ---- Realistic Stylized Multi-Part 3D Mesh Builders ----
    _createPropMesh(type, radius, height) {
      const g = new THREE.Group();
      if (type === 'pedestrian') {
        const pantsM = this._stdMat(pick(PALETTE_PANTS), 0.8);
        const shirtM = this._stdMat(pick(PALETTE_SHIRT), 0.72);
        const skinM = this._stdMat(pick([0xffd6b0, 0xf1c27d, 0xe0ac69, 0xc68642]), 0.65);
        const hairM = this._stdMat(pick(PALETTE_HAIR), 0.8);
        const legGeo = this._geo('ped_leg', () => new THREE.CylinderGeometry(0.11, 0.09, 0.68, 6));
        const legL = new THREE.Mesh(legGeo, pantsM); legL.position.set(-0.14, 0.34, 0);
        const legR = new THREE.Mesh(legGeo, pantsM); legR.position.set(0.14, 0.34, 0);
        const torso = new THREE.Mesh(this._geo('ped_torso', () => new THREE.CylinderGeometry(0.24, 0.21, 0.68, 7)), shirtM);
        torso.position.y = 0.98;
        const armGeo = this._geo('ped_arm', () => new THREE.CylinderGeometry(0.08, 0.07, 0.56, 6));
        const armL = new THREE.Mesh(armGeo, shirtM); armL.position.set(-0.31, 0.96, 0); armL.rotation.z = 0.14;
        const armR = new THREE.Mesh(armGeo, shirtM); armR.position.set(0.31, 0.96, 0); armR.rotation.z = -0.14;
        const neck = new THREE.Mesh(this._geo('ped_neck', () => new THREE.CylinderGeometry(0.08, 0.09, 0.14, 6)), skinM);
        neck.position.y = 1.36;
        const head = new THREE.Mesh(this._geo('ped_head', () => new THREE.SphereGeometry(0.22, 10, 8)), skinM);
        head.position.y = 1.56;
        const hair = new THREE.Mesh(this._geo('ped_hair', () => new THREE.SphereGeometry(0.23, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.58)), hairM);
        hair.position.y = 1.59;
        g.add(legL, legR, torso, armL, armR, neck, head, hair);
        g.userData.legL = legL; g.userData.legR = legR; g.userData.armL = armL; g.userData.armR = armR;
      } else if (type === 'cone') {
        const base = new THREE.Mesh(this._geo('cone_b', () => new THREE.BoxGeometry(0.92, 0.12, 0.92)), this._stdMat(0x1f2937, 0.85));
        base.position.y = 0.06;
        const body = new THREE.Mesh(this._geo('cone_c', () => new THREE.CylinderGeometry(0.08, 0.36, 1.05, 10)), this._stdMat(0xff6b00, 0.5));
        body.position.y = 0.62;
        const band1 = new THREE.Mesh(this._geo('cone_s1', () => new THREE.CylinderGeometry(0.16, 0.21, 0.16, 10)), this._stdMat(0xffffff, 0.3, 0.1, 0xffffff, 0.15));
        band1.position.y = 0.82;
        const band2 = new THREE.Mesh(this._geo('cone_s2', () => new THREE.CylinderGeometry(0.25, 0.30, 0.16, 10)), this._stdMat(0xffffff, 0.3, 0.1, 0xffffff, 0.15));
        band2.position.y = 0.48;
        g.add(base, body, band1, band2);
      } else if (type === 'trashcan') {
        const body = new THREE.Mesh(this._geo('trash_b', () => new THREE.CylinderGeometry(0.44, 0.38, 1.05, 10)), this._stdMat(0x15803d, 0.5, 0.3));
        body.position.y = 0.54;
        const rib = new THREE.Mesh(this._geo('trash_r', () => new THREE.TorusGeometry(0.43, 0.04, 6, 12)), this._stdMat(0x166534, 0.5, 0.35));
        rib.rotation.x = Math.PI * 0.5; rib.position.y = 0.85;
        const dome = new THREE.Mesh(this._geo('trash_d', () => new THREE.SphereGeometry(0.44, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5)), this._stdMat(0x334155, 0.45, 0.4));
        dome.position.y = 1.05;
        const slot = new THREE.Mesh(this._geo('trash_s', () => new THREE.BoxGeometry(0.38, 0.2, 0.18)), this._stdMat(0x0f172a, 0.9));
        slot.position.set(0, 1.18, 0.34);
        g.add(body, rib, dome, slot);
      } else if (type === 'hydrant') {
        const redM = this._stdMat(0xdc2626, 0.4, 0.25);
        const capM = this._stdMat(0xe2e8f0, 0.35, 0.55);
        const base = new THREE.Mesh(this._geo('hyd_b', () => new THREE.CylinderGeometry(0.34, 0.4, 0.18, 8)), redM);
        base.position.y = 0.09;
        const barrel = new THREE.Mesh(this._geo('hyd_c', () => new THREE.CylinderGeometry(0.24, 0.26, 0.82, 8)), redM);
        barrel.position.y = 0.55;
        const nozzle = new THREE.Mesh(this._geo('hyd_n', () => new THREE.CylinderGeometry(0.1, 0.1, 0.68, 6)), capM);
        nozzle.rotation.z = Math.PI * 0.5; nozzle.position.y = 0.72;
        const dome = new THREE.Mesh(this._geo('hyd_d', () => new THREE.SphereGeometry(0.26, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5)), redM);
        dome.position.y = 0.95;
        const nut = new THREE.Mesh(this._geo('hyd_t', () => new THREE.CylinderGeometry(0.08, 0.08, 0.14, 6)), capM);
        nut.position.y = 1.22;
        g.add(base, barrel, nozzle, dome, nut);
      } else if (type === 'mailbox') {
        const post = new THREE.Mesh(this._geo('mb_p', () => new THREE.BoxGeometry(0.16, 0.95, 0.16)), this._stdMat(0x334155, 0.6, 0.3));
        post.position.y = 0.47;
        const box = new THREE.Mesh(this._geo('mb_b', () => new THREE.BoxGeometry(0.55, 0.45, 0.72)), this._stdMat(pick([0x2563eb, 0xdc2626]), 0.45, 0.25));
        box.position.y = 1.05;
        const top = new THREE.Mesh(this._geo('mb_t', () => new THREE.CylinderGeometry(0.275, 0.275, 0.72, 8, 1, false, 0, Math.PI)), box.material);
        top.rotation.z = Math.PI * 0.5; top.rotation.y = Math.PI * 0.5; top.position.y = 1.27;
        g.add(post, box, top);
      } else if (type === 'bench') {
        const woodM = this._stdMat(0xb45309, 0.8);
        const ironM = this._stdMat(0x1e293b, 0.45, 0.5);
        const slatG = this._geo('bnc_sl', () => new THREE.BoxGeometry(2.2, 0.08, 0.2));
        for (let i = 0; i < 3; i++) {
          const s = new THREE.Mesh(slatG, woodM); s.position.set(0, 0.54, -0.22 + i * 0.22); g.add(s);
        }
        for (let i = 0; i < 2; i++) {
          const b = new THREE.Mesh(slatG, woodM); b.rotation.x = Math.PI * 0.42; b.position.set(0, 0.78 + i * 0.22, -0.34); g.add(b);
        }
        const legG = this._geo('bnc_lg', () => new THREE.BoxGeometry(0.12, 0.56, 0.68));
        const armG = this._geo('bnc_ar', () => new THREE.BoxGeometry(0.12, 0.08, 0.62));
        [-0.92, 0.92].forEach((lx) => {
          const l = new THREE.Mesh(legG, ironM); l.position.set(lx, 0.28, 0);
          const a = new THREE.Mesh(armG, ironM); a.position.set(lx, 0.72, -0.02);
          g.add(l, a);
        });
      } else if (type === 'lamppost') {
        const metalM = this._stdMat(0x1e293b, 0.4, 0.55);
        const base = new THREE.Mesh(this._geo('lmp_bs', () => new THREE.CylinderGeometry(0.22, 0.34, 0.55, 8)), metalM);
        base.position.y = 0.27;
        const pole = new THREE.Mesh(this._geo('lmp_pl', () => new THREE.CylinderGeometry(0.09, 0.16, 4.4, 8)), metalM);
        pole.position.y = 2.4;
        const neck = new THREE.Mesh(this._geo('lmp_nk', () => new THREE.CylinderGeometry(0.07, 0.08, 0.95, 6)), metalM);
        neck.rotation.z = -0.85; neck.position.set(0.36, 4.78, 0);
        const hood = new THREE.Mesh(this._geo('lmp_hd', () => new THREE.ConeGeometry(0.38, 0.28, 6)), metalM);
        hood.position.set(0.75, 4.98, 0);
        const bulb = new THREE.Mesh(this._geo('lmp_bl', () => new THREE.CylinderGeometry(0.22, 0.16, 0.34, 6)), this._stdMat(0xfef08a, 0.2, 0, 0xfde047, 0.7));
        bulb.position.set(0.75, 4.72, 0);
        g.add(base, pole, neck, hood, bulb);
      } else if (type === 'flower') {
        const pot = new THREE.Mesh(this._geo('flw_pt', () => new THREE.CylinderGeometry(0.46, 0.32, 0.52, 8)), this._stdMat(0xc2410c, 0.85));
        pot.position.y = 0.26;
        const rim = new THREE.Mesh(this._geo('flw_rm', () => new THREE.CylinderGeometry(0.5, 0.48, 0.1, 8)), this._stdMat(0x9a3412, 0.85));
        rim.position.y = 0.52;
        const leaf = new THREE.Mesh(this._geo('flw_lf', () => new THREE.DodecahedronGeometry(0.45, 0)), this._stdMat(0x16a34a, 0.8));
        leaf.position.y = 0.72;
        const blMat = this._stdMat(pick([0xf43f5e, 0xfacc15, 0xa855f7, 0xfb923c, 0xec4899]), 0.6);
        const blGeo = this._geo('flw_bl', () => new THREE.SphereGeometry(0.18, 6, 6));
        [[-0.2, 0.98, 0.14], [0.22, 0.96, -0.1], [0, 1.08, -0.12]].forEach(([bx, by, bz]) => {
          const b = new THREE.Mesh(blGeo, blMat); b.position.set(bx, by, bz); g.add(b);
        });
        g.add(pot, rim, leaf);
      } else if (type === 'fence') {
        const woodM = this._stdMat(0xf1f5f9, 0.75);
        const railG = this._geo('fen_rl', () => new THREE.BoxGeometry(3.4, 0.14, 0.1));
        const r1 = new THREE.Mesh(railG, woodM); r1.position.y = 0.95;
        const r2 = new THREE.Mesh(railG, woodM); r2.position.y = 0.42;
        const pktG = this._geo('fen_pk', () => new THREE.BoxGeometry(0.18, 1.25, 0.08));
        const capG = this._geo('fen_cp', () => new THREE.ConeGeometry(0.13, 0.24, 4));
        for (let px = -1.5; px <= 1.5; px += 0.5) {
          const p = new THREE.Mesh(pktG, woodM); p.position.set(px, 0.64, 0);
          const c = new THREE.Mesh(capG, woodM); c.rotation.y = Math.PI * 0.25; c.position.set(px, 1.38, 0);
          g.add(p, c);
        }
        g.add(r1, r2);
      } else if (type === 'bush') {
        const m1 = this._stdMat(pick([0x16a34a, 0x22c55e, 0x15803d]), 0.88);
        const m2 = this._stdMat(pick([0x4ade80, 0x22c55e, 0x65a30d]), 0.85);
        const g1 = this._geo('bsh_1', () => new THREE.IcosahedronGeometry(1.05, 1));
        const g2 = this._geo('bsh_2', () => new THREE.IcosahedronGeometry(0.78, 1));
        const p1 = new THREE.Mesh(g1, m1); p1.position.set(0, 0.88, 0);
        const p2 = new THREE.Mesh(g2, m2); p2.position.set(0.78, 0.66, 0.24);
        const p3 = new THREE.Mesh(g2, m1); p3.position.set(-0.74, 0.64, -0.2);
        const p4 = new THREE.Mesh(g2, m2); p4.position.set(0.15, 0.72, -0.68);
        g.add(p1, p2, p3, p4);
        if (Math.random() < 0.6) {
          const fm = this._stdMat(pick([0xf43f5e, 0xfacc15, 0xec4899]), 0.5);
          const fg = this._geo('bsh_fl', () => new THREE.SphereGeometry(0.16, 5, 5));
          [[-0.3, 1.48, 0.4], [0.45, 1.32, -0.2], [0.1, 1.62, 0.05]].forEach(([fx, fy, fz]) => {
            const f = new THREE.Mesh(fg, fm); f.position.set(fx, fy, fz); g.add(f);
          });
        }
      } else if (type === 'scooter') {
        const paintM = this._stdMat(pick(PALETTE_CAR), 0.35, 0.3);
        const darkM = this._stdMat(0x1e293b, 0.75, 0.2);
        const wGeo = this._geo('sct_wh', () => new THREE.CylinderGeometry(0.32, 0.32, 0.18, 10));
        const w1 = new THREE.Mesh(wGeo, darkM); w1.rotation.z = Math.PI * 0.5; w1.position.set(0, 0.32, 0.72);
        const w2 = w1.clone(); w2.position.z = -0.68;
        const deck = new THREE.Mesh(this._geo('sct_dk', () => new THREE.BoxGeometry(0.56, 0.24, 1.45)), paintM);
        deck.position.set(0, 0.42, 0);
        const rear = new THREE.Mesh(this._geo('sct_rr', () => new THREE.BoxGeometry(0.62, 0.48, 0.82)), paintM);
        rear.position.set(0, 0.7, -0.42);
        const seat = new THREE.Mesh(this._geo('sct_st', () => new THREE.BoxGeometry(0.5, 0.18, 0.74)), darkM);
        seat.position.set(0, 0.98, -0.38);
        const fork = new THREE.Mesh(this._geo('sct_fk', () => new THREE.CylinderGeometry(0.08, 0.11, 1.05, 6)), paintM);
        fork.rotation.x = -0.22; fork.position.set(0, 0.88, 0.62);
        const bar = new THREE.Mesh(this._geo('sct_hb', () => new THREE.CylinderGeometry(0.05, 0.05, 0.76, 6)), darkM);
        bar.rotation.z = Math.PI * 0.5; bar.position.set(0, 1.38, 0.52);
        const light = new THREE.Mesh(this._geo('sct_lt', () => new THREE.SphereGeometry(0.14, 6, 6)), this._stdMat(0xfef08a, 0.2, 0, 0xfef08a, 0.6));
        light.position.set(0, 1.24, 0.68);
        g.add(w1, w2, deck, rear, seat, fork, bar, light);
      } else if (type === 'sign') {
        const pole = new THREE.Mesh(this._geo('sgn_pl', () => new THREE.CylinderGeometry(0.09, 0.11, 3.1, 6)), this._stdMat(0x64748b, 0.45, 0.5));
        pole.position.y = 1.55;
        const isStop = Math.random() < 0.55;
        const plate = new THREE.Mesh(
          this._geo(isStop ? 'sgn_oct' : 'sgn_rnd', () => new THREE.CylinderGeometry(0.68, 0.68, 0.1, isStop ? 8 : 16)),
          isStop ? this._stopSignMat : this._speedSignMat
        );
        plate.rotation.x = Math.PI * 0.5; plate.position.set(0, 3.0, 0.08);
        g.add(pole, plate);
      } else if (type === 'cafe_table') {
        const ironM = this._stdMat(0x334155, 0.45, 0.4);
        const base = new THREE.Mesh(this._geo('caf_bs', () => new THREE.CylinderGeometry(0.45, 0.55, 0.1, 8)), ironM);
        base.position.y = 0.05;
        const pole = new THREE.Mesh(this._geo('caf_pl', () => new THREE.CylinderGeometry(0.07, 0.07, 2.75, 6)), ironM);
        pole.position.y = 1.38;
        const top = new THREE.Mesh(this._geo('caf_tp', () => new THREE.CylinderGeometry(1.05, 1.05, 0.12, 12)), this._stdMat(0xf8fafc, 0.6));
        top.position.y = 0.96;
        const umb = new THREE.Mesh(this._geo('caf_um', () => new THREE.ConeGeometry(1.95, 0.78, 8)), this._stdMat(pick(PALETTE_UMBRELLA), 0.75));
        umb.position.y = 2.85;
        // 2 side chairs
        const chSeat = this._geo('caf_cs', () => new THREE.BoxGeometry(0.54, 0.08, 0.54));
        const chBack = this._geo('caf_cb', () => new THREE.BoxGeometry(0.54, 0.54, 0.08));
        const chLeg = this._geo('caf_cl', () => new THREE.CylinderGeometry(0.05, 0.05, 0.52, 5));
        const chM = this._stdMat(0xb45309, 0.75);
        [-1.25, 1.25].forEach((cx) => {
          const s = new THREE.Mesh(chSeat, chM); s.position.set(cx, 0.54, 0);
          const b = new THREE.Mesh(chBack, chM); b.position.set(cx + (cx > 0 ? 0.24 : -0.24), 0.82, 0); b.rotation.y = Math.PI * 0.5;
          const l = new THREE.Mesh(chLeg, ironM); l.position.set(cx, 0.26, 0);
          g.add(s, b, l);
        });
        g.add(base, pole, top, umb);
      } else if (type === 'car') {
        const paintM = this._stdMat(pick(PALETTE_CAR), 0.3, 0.35);
        const glassM = this._stdMat(0x1e293b, 0.12, 0.65);
        const bumperM = this._stdMat(0x1f2937, 0.7, 0.2);
        const tireM = this._stdMat(0x111827, 0.9);
        const hubM = this._stdMat(0xe2e8f0, 0.3, 0.7);

        const chassis = new THREE.Mesh(this._geo('car_ch', () => new THREE.BoxGeometry(2.26, 0.72, 4.45)), paintM);
        chassis.position.y = 0.68;
        const hood = new THREE.Mesh(this._geo('car_hd', () => new THREE.BoxGeometry(2.14, 0.22, 1.35)), paintM);
        hood.rotation.x = 0.08; hood.position.set(0, 1.06, 1.42);
        const cabin = new THREE.Mesh(this._geo('car_cb', () => new THREE.BoxGeometry(1.94, 0.76, 2.05)), paintM);
        cabin.position.set(0, 1.4, -0.18);
        const windF = new THREE.Mesh(this._geo('car_wf', () => new THREE.BoxGeometry(1.82, 0.62, 0.12)), glassM);
        windF.rotation.x = -0.35; windF.position.set(0, 1.36, 0.88);
        const windR = new THREE.Mesh(this._geo('car_wr', () => new THREE.BoxGeometry(1.82, 0.6, 0.12)), glassM);
        windR.rotation.x = 0.35; windR.position.set(0, 1.36, -1.22);
        const sideW = new THREE.Mesh(this._geo('car_sw', () => new THREE.BoxGeometry(1.98, 0.5, 1.65)), glassM);
        sideW.position.set(0, 1.38, -0.18);
        const bumpF = new THREE.Mesh(this._geo('car_bf', () => new THREE.BoxGeometry(2.3, 0.26, 0.24)), bumperM);
        bumpF.position.set(0, 0.44, 2.24);
        const bumpR = bumpF.clone(); bumpR.position.z = -2.24;

        // Headlights & taillights
        const hlM = this._stdMat(0xfef08a, 0.2, 0, 0xfef08a, 0.7);
        const tlM = this._stdMat(0xef4444, 0.2, 0, 0xdc2626, 0.7);
        const ltG = this._geo('car_lt', () => new THREE.BoxGeometry(0.42, 0.22, 0.1));
        [-0.74, 0.74].forEach((lx) => {
          const hl = new THREE.Mesh(ltG, hlM); hl.position.set(lx, 0.74, 2.23);
          const tl = new THREE.Mesh(ltG, tlM); tl.position.set(lx, 0.74, -2.23);
          g.add(hl, tl);
        });
        // Side mirrors
        const mirG = this._geo('car_mr', () => new THREE.BoxGeometry(0.24, 0.14, 0.16));
        [-1.12, 1.12].forEach((mx) => {
          const mir = new THREE.Mesh(mirG, paintM); mir.position.set(mx, 1.16, 0.65); g.add(mir);
        });
        // 4 wheels with silver hubcaps
        const wGeo = this._geo('car_wh', () => new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12));
        const hGeo = this._geo('car_hb', () => new THREE.CylinderGeometry(0.24, 0.24, 0.33, 8));
        [[-1.12, 1.38], [1.12, 1.38], [-1.12, -1.38], [1.12, -1.38]].forEach(([wx, wz]) => {
          const w = new THREE.Mesh(wGeo, tireM); w.rotation.z = Math.PI * 0.5; w.position.set(wx, 0.42, wz);
          const h = new THREE.Mesh(hGeo, hubM); h.rotation.z = Math.PI * 0.5; h.position.set(wx, 0.42, wz);
          g.add(w, h);
        });
        g.add(chassis, hood, cabin, windF, windR, sideW, bumpF, bumpR);
      } else if (type === 'truck') {
        const cabCol = pick([0xdc2626, 0x2563eb, 0xf59e0b, 0x059669]);
        const cabM = this._stdMat(cabCol, 0.35, 0.28);
        const glassM = this._stdMat(0x1e293b, 0.15, 0.6);
        const cargoM = this._stdMat(pick([0xf8fafc, 0xfef08a, 0xe0f2fe]), 0.65, 0.1);
        const tireM = this._stdMat(0x111827, 0.9);
        const hubM = this._stdMat(0xcbd5e1, 0.3, 0.65);

        const cab = new THREE.Mesh(this._geo('trk_cb', () => new THREE.BoxGeometry(2.45, 1.85, 1.95)), cabM);
        cab.position.set(0, 1.4, 1.95);
        const wind = new THREE.Mesh(this._geo('trk_wn', () => new THREE.BoxGeometry(2.2, 0.78, 0.12)), glassM);
        wind.position.set(0, 1.78, 2.94);
        const grill = new THREE.Mesh(this._geo('trk_gr', () => new THREE.BoxGeometry(1.4, 0.52, 0.12)), this._stdMat(0x334155, 0.4, 0.6));
        grill.position.set(0, 0.96, 2.94);
        const cargo = new THREE.Mesh(this._geo('trk_cg', () => new THREE.BoxGeometry(2.68, 2.48, 4.35)), cargoM);
        cargo.position.set(0, 1.78, -1.12);
        const stripe = new THREE.Mesh(this._geo('trk_st', () => new THREE.BoxGeometry(2.74, 0.36, 4.38)), cabM);
        stripe.position.set(0, 1.5, -1.12);
        const bump = new THREE.Mesh(this._geo('trk_bp', () => new THREE.BoxGeometry(2.58, 0.32, 0.28)), this._stdMat(0x1f2937, 0.6, 0.3));
        bump.position.set(0, 0.58, 2.98);
        const wGeo = this._geo('trk_wh', () => new THREE.CylinderGeometry(0.5, 0.5, 0.36, 12));
        const hGeo = this._geo('trk_hb', () => new THREE.CylinderGeometry(0.28, 0.28, 0.39, 8));
        [[-1.28, 1.95], [1.28, 1.95], [-1.28, -1.85], [1.28, -1.85]].forEach(([wx, wz]) => {
          const w = new THREE.Mesh(wGeo, tireM); w.rotation.z = Math.PI * 0.5; w.position.set(wx, 0.5, wz);
          const h = new THREE.Mesh(hGeo, hubM); h.rotation.z = Math.PI * 0.5; h.position.set(wx, 0.5, wz);
          g.add(w, h);
        });
        g.add(cab, wind, grill, cargo, stripe, bump);
      } else if (type === 'tree') {
        const barkM = this._stdMat(0x6d3b1e, 0.92);
        const trunk = new THREE.Mesh(this._geo('tr_tk', () => new THREE.CylinderGeometry(0.32, 0.58, 2.9, 8)), barkM);
        trunk.position.y = 1.45;
        const br1 = new THREE.Mesh(this._geo('tr_br', () => new THREE.CylinderGeometry(0.14, 0.24, 1.5, 6)), barkM);
        br1.rotation.z = 0.55; br1.position.set(-0.48, 2.75, 0.1);
        const br2 = br1.clone(); br2.rotation.z = -0.5; br2.position.set(0.45, 2.85, -0.15);

        const greens = this.mapId === 'industrial' ? [0x65a30d, 0x84cc16, 0xd97706] : [0x15803d, 0x16a34a, 0x22c55e, 0x4ade80];
        const m1 = this._stdMat(pick(greens), 0.85);
        const m2 = this._stdMat(pick(greens), 0.85);
        const f1 = new THREE.Mesh(this._geo('tr_f1', () => new THREE.IcosahedronGeometry(1.95, 1)), m1);
        f1.position.set(0, 4.35, 0);
        const f2 = new THREE.Mesh(this._geo('tr_f2', () => new THREE.IcosahedronGeometry(1.45, 1)), m2);
        f2.position.set(-1.15, 3.65, 0.55);
        const f3 = new THREE.Mesh(this._geo('tr_f2', () => new THREE.IcosahedronGeometry(1.45, 1)), m1);
        f3.position.set(1.12, 3.72, -0.45);
        const f4 = new THREE.Mesh(this._geo('tr_f3', () => new THREE.IcosahedronGeometry(1.25, 1)), m2);
        f4.position.set(0.15, 5.45, 0.25);
        g.add(trunk, br1, br2, f1, f2, f3, f4);
      } else if (type === 'kiosk') {
        const base = new THREE.Mesh(this._geo('ksk_bs', () => new THREE.BoxGeometry(3.4, 1.35, 2.6)), this._stdMat(0xfef3c7, 0.8));
        base.position.y = 0.68;
        const win = new THREE.Mesh(this._geo('ksk_wn', () => new THREE.BoxGeometry(3.2, 1.25, 2.4)), this._stdMat(0x1e293b, 0.2, 0.4));
        win.position.y = 1.92;
        const counter = new THREE.Mesh(this._geo('ksk_ct', () => new THREE.BoxGeometry(3.55, 0.14, 0.6)), this._stdMat(0x92400e, 0.7));
        counter.position.set(0, 1.36, 1.35);
        const awning = new THREE.Mesh(this._geo('ksk_aw', () => new THREE.BoxGeometry(3.85, 0.35, 3.3)), pick(this._awningMats));
        awning.rotation.x = 0.16; awning.position.set(0, 2.75, 0.18);
        g.add(base, win, counter, awning);
      } else if (type === 'fountain') {
        const stoneM = this._stdMat(0xe2e8f0, 0.78);
        const waterM = this._stdMat(0x38bdf8, 0.12, 0.15, 0x0ea5e9, 0.35);
        const basin = new THREE.Mesh(this._geo('fnt_bs', () => new THREE.CylinderGeometry(3.4, 3.7, 0.9, 8)), stoneM);
        basin.position.y = 0.45;
        const water = new THREE.Mesh(this._geo('fnt_wt', () => new THREE.CylinderGeometry(3.0, 3.0, 0.72, 8)), waterM);
        water.position.y = 0.56;
        const ped = new THREE.Mesh(this._geo('fnt_pd', () => new THREE.CylinderGeometry(0.55, 0.85, 2.1, 8)), stoneM);
        ped.position.y = 1.5;
        const bowl = new THREE.Mesh(this._geo('fnt_bw', () => new THREE.CylinderGeometry(1.65, 0.85, 0.55, 8)), stoneM);
        bowl.position.y = 2.65;
        const w2 = new THREE.Mesh(this._geo('fnt_w2', () => new THREE.CylinderGeometry(1.4, 1.4, 0.35, 8)), waterM);
        w2.position.y = 2.78;
        const jet = new THREE.Mesh(this._geo('fnt_jt', () => new THREE.SphereGeometry(0.68, 10, 8)), this._stdMat(0xbae6fd, 0.15, 0, 0x38bdf8, 0.45));
        jet.position.y = 3.45;
        g.add(basin, water, ped, bowl, w2, jet);
      } else if (type === 'house') {
        const floors = randInt(2, 3);
        const h = floors * 3.0;
        const w = Math.round(radius * 1.45);
        const d = Math.round(radius * 1.25);
        const wall = new THREE.Mesh(this._geo(`hs_${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d)), pick(this._houseMats));
        wall.position.y = h * 0.5;
        const roofCol = pick(PALETTE_ROOF);
        const roofMat = this._texMat(`rf_${roofCol}`, this._roofTex, { color: roofCol, roughness: 0.75 });
        const roof = new THREE.Mesh(this._geo(`hsr_${w}_${d}`, () => new THREE.ConeGeometry(Math.max(w, d) * 0.82, 3.2, 4)), roofMat);
        roof.rotation.y = Math.PI * 0.25; roof.position.y = h + 1.6;
        const chimney = new THREE.Mesh(this._geo('hs_ch', () => new THREE.BoxGeometry(0.95, 2.2, 0.95)), this._stdMat(0x9a3412, 0.85));
        chimney.position.set(w * 0.24, h + 1.9, -d * 0.18);
        const door = new THREE.Mesh(this._geo('hs_dr', () => new THREE.BoxGeometry(1.45, 2.35, 0.2)), this._stdMat(0x78350f, 0.7));
        door.position.set(0, 1.18, d * 0.5 + 0.06);
        const porch = new THREE.Mesh(this._geo('hs_pr', () => new THREE.BoxGeometry(2.4, 0.24, 1.1)), this._stdMat(0xcbd5e1, 0.8));
        porch.position.set(0, 0.12, d * 0.5 + 0.48);
        g.add(wall, roof, chimney, door, porch);
      } else if (type === 'store') {
        const w = Math.round(radius * 1.6), h = 6.2, d = Math.round(radius * 1.3);
        const body = new THREE.Mesh(this._geo(`st_${w}_${d}`, () => new THREE.BoxGeometry(w, h, d)), pick(this._houseMats));
        body.position.y = h * 0.5;
        const parapet = new THREE.Mesh(this._geo(`stp_${w}_${d}`, () => new THREE.BoxGeometry(w + 0.35, 0.75, d + 0.35)), this._stdMat(0x334155, 0.7));
        parapet.position.y = h + 0.35;
        const awning = new THREE.Mesh(this._geo(`sta_${w}`, () => new THREE.BoxGeometry(w + 0.3, 0.38, 1.6)), pick(this._awningMats));
        awning.rotation.x = 0.22; awning.position.set(0, 3.0, d * 0.5 + 0.72);
        const glass = new THREE.Mesh(this._geo(`stg_${w}`, () => new THREE.BoxGeometry(w * 0.78, 2.4, 0.18)), this._stdMat(0x38bdf8, 0.15, 0.4, 0x0ea5e9, 0.2));
        glass.position.set(0, 1.4, d * 0.5 + 0.05);
        const signBoard = new THREE.Mesh(this._geo(`sts_${w}`, () => new THREE.BoxGeometry(w * 0.65, 1.1, 0.24)), this._stdMat(pick(PALETTE_CAR), 0.4, 0.1, 0xffffff, 0.15));
        signBoard.position.set(0, h + 1.1, d * 0.5);
        g.add(body, parapet, awning, glass, signBoard);
      } else if (type === 'bus') {
        const col = pick([0xfacc15, 0xef4444, 0x2563eb, 0x10b981]);
        const bodyM = this._stdMat(col, 0.35, 0.25);
        const glassM = this._stdMat(0x1e293b, 0.15, 0.55);
        const body = new THREE.Mesh(this._geo('bus_bd', () => new THREE.BoxGeometry(2.95, 2.75, 9.2)), bodyM);
        body.position.y = 1.88;
        const wins = new THREE.Mesh(this._geo('bus_wn', () => new THREE.BoxGeometry(3.02, 0.98, 8.2)), glassM);
        wins.position.set(0, 2.35, 0.1);
        const frontW = new THREE.Mesh(this._geo('bus_fw', () => new THREE.BoxGeometry(2.65, 1.2, 0.12)), glassM);
        frontW.position.set(0, 2.25, 4.6);
        const dest = new THREE.Mesh(this._geo('bus_ds', () => new THREE.BoxGeometry(1.7, 0.32, 0.12)), this._stdMat(0xf59e0b, 0.3, 0, 0xf59e0b, 0.6));
        dest.position.set(0, 3.05, 4.62);
        const ac = new THREE.Mesh(this._geo('bus_ac', () => new THREE.BoxGeometry(1.7, 0.42, 3.2)), this._stdMat(0xe2e8f0, 0.6));
        ac.position.set(0, 3.45, -0.4);
        const tireM = this._stdMat(0x111827, 0.9), hubM = this._stdMat(0xe2e8f0, 0.3, 0.65);
        const wGeo = this._geo('bus_wh', () => new THREE.CylinderGeometry(0.54, 0.54, 0.38, 12));
        const hGeo = this._geo('bus_hb', () => new THREE.CylinderGeometry(0.28, 0.28, 0.41, 8));
        [[-1.44, 2.9], [1.44, 2.9], [-1.44, -2.9], [1.44, -2.9]].forEach(([wx, wz]) => {
          const w = new THREE.Mesh(wGeo, tireM); w.rotation.z = Math.PI * 0.5; w.position.set(wx, 0.54, wz);
          const h = new THREE.Mesh(hGeo, hubM); h.rotation.z = Math.PI * 0.5; h.position.set(wx, 0.54, wz);
          g.add(w, h);
        });
        g.add(body, wins, frontW, dest, ac);
      } else if (type === 'warehouse') {
        const w = Math.round(radius * 1.65), h = 6.6, d = Math.round(radius * 1.35);
        const body = new THREE.Mesh(this._geo(`wh_${w}_${d}`, () => new THREE.BoxGeometry(w, h, d)), this._warehouseMat);
        body.position.y = h * 0.5;
        const roof = new THREE.Mesh(this._geo(`whr_${w}_${d}`, () => new THREE.CylinderGeometry(0.2, Math.max(w, d) * 0.78, 2.2, 4)), this._stdMat(0x334155, 0.65, 0.3));
        roof.rotation.y = Math.PI * 0.25; roof.position.y = h + 1.1;
        const dock = new THREE.Mesh(this._geo(`whd_${w}`, () => new THREE.BoxGeometry(w * 0.88, 0.85, 1.5)), this._stdMat(0xcbd5e1, 0.85));
        dock.position.set(0, 0.42, d * 0.5 + 0.65);
        const doorG = this._geo('wh_dr', () => new THREE.BoxGeometry(2.8, 3.4, 0.18));
        const doorM = this._stdMat(0x1e293b, 0.6, 0.4);
        [-2.1, 2.1].forEach((dx) => {
          const dr = new THREE.Mesh(doorG, doorM); dr.position.set(dx, 2.4, d * 0.5 + 0.06); g.add(dr);
        });
        g.add(body, roof, dock);
      } else if (type === 'skyscraper') {
        const w = Math.round(radius * 1.28), h = Math.round(height);
        const mat = pick(this._towerMats);
        const trimM = this._stdMat(0x1e293b, 0.5, 0.4);
        // Lobby base + main shaft + upper setback tier
        const lobby = new THREE.Mesh(this._geo(`skl_${w}`, () => new THREE.BoxGeometry(w + 1.2, 4.2, w + 1.2)), trimM);
        lobby.position.y = 2.1;
        const shaftH = h * 0.72;
        const shaft = new THREE.Mesh(this._geo(`sks_${w}_${Math.round(shaftH)}`, () => new THREE.BoxGeometry(w, shaftH, w)), mat);
        shaft.position.y = 4.2 + shaftH * 0.5;
        const topW = Math.round(w * 0.72), topH = h * 0.28;
        const topTier = new THREE.Mesh(this._geo(`skt_${topW}_${Math.round(topH)}`, () => new THREE.BoxGeometry(topW, topH, topW)), mat);
        topTier.position.y = 4.2 + shaftH + topH * 0.5;
        const parapet = new THREE.Mesh(this._geo(`skp_${topW}`, () => new THREE.BoxGeometry(topW + 0.5, 0.9, topW + 0.5)), trimM);
        parapet.position.y = 4.2 + h + 0.4;
        const spire = new THREE.Mesh(this._geo('sky_sp', () => new THREE.CylinderGeometry(0.12, 0.4, 6.2, 6)), this._stdMat(0xe2e8f0, 0.3, 0.7));
        spire.position.y = 4.2 + h + 3.6;
        const beacon = new THREE.Mesh(this._geo('sky_bc', () => new THREE.SphereGeometry(0.38, 6, 6)), this._stdMat(0xef4444, 0.2, 0, 0xef4444, 0.9));
        beacon.position.y = 4.2 + h + 6.8;
        g.add(lobby, shaft, topTier, parapet, spire, beacon);
      } else if (type === 'clock_tower') {
        const w = 9.2, h = Math.round(height);
        const stoneM = this._stdMat(0xfef3c7, 0.8);
        const trimM = this._stdMat(0x78350f, 0.75);
        const base = new THREE.Mesh(this._geo('clk_bs', () => new THREE.BoxGeometry(w + 1.8, 3.6, w + 1.8)), this._stdMat(0xd6d3d1, 0.85));
        base.position.y = 1.8;
        const shaft = new THREE.Mesh(this._geo('clk_sh', () => new THREE.BoxGeometry(w, h, w)), stoneM);
        shaft.position.y = h * 0.5 + 1.5;
        const cornice = new THREE.Mesh(this._geo('clk_cn', () => new THREE.BoxGeometry(w + 1.4, 1.1, w + 1.4)), trimM);
        cornice.position.y = h + 1.6;
        const dialG = this._geo('clk_dl', () => new THREE.PlaneGeometry(4.4, 4.4));
        const dy = h - 2.6;
        [[0, w * 0.5 + 0.08, 0], [0, -w * 0.5 - 0.08, Math.PI], [w * 0.5 + 0.08, 0, Math.PI * 0.5], [-w * 0.5 - 0.08, 0, -Math.PI * 0.5]].forEach(([dx, dz, ry]) => {
          const d = new THREE.Mesh(dialG, this._clockMat); d.position.set(dx, dy, dz); d.rotation.y = ry; g.add(d);
        });
        const spire = new THREE.Mesh(this._geo('clk_sp', () => new THREE.ConeGeometry(w * 0.78, 9.0, 4)), this._stdMat(0x0f766e, 0.55, 0.25));
        spire.rotation.y = Math.PI * 0.25; spire.position.y = h + 6.5;
        g.add(base, shaft, cornice, spire);
      } else if (type === 'monument') {
        const marbleM = this._stdMat(0xf1f5f9, 0.65);
        const goldM = this._stdMat(0xf59e0b, 0.28, 0.65, 0xf59e0b, 0.15);
        const s1 = new THREE.Mesh(this._geo('mon_s1', () => new THREE.CylinderGeometry(7.8, 8.6, 1.4, 8)), marbleM);
        s1.position.y = 0.7;
        const s2 = new THREE.Mesh(this._geo('mon_s2', () => new THREE.CylinderGeometry(5.8, 6.6, 1.6, 8)), marbleM);
        s2.position.y = 2.2;
        const pillarG = this._geo('mon_pl', () => new THREE.BoxGeometry(2.6, 10.5, 3.2));
        const pL = new THREE.Mesh(pillarG, marbleM); pL.position.set(-3.2, 8.2, 0);
        const pR = new THREE.Mesh(pillarG, marbleM); pR.position.set(3.2, 8.2, 0);
        const lintel = new THREE.Mesh(this._geo('mon_ln', () => new THREE.BoxGeometry(10.2, 2.8, 3.8)), marbleM);
        lintel.position.y = 14.5;
        const obelisk = new THREE.Mesh(this._geo('mon_ob', () => new THREE.CylinderGeometry(0.9, 2.2, 9.0, 4)), goldM);
        obelisk.rotation.y = Math.PI * 0.25; obelisk.position.y = 20.4;
        const star = new THREE.Mesh(this._geo('mon_st', () => new THREE.OctahedronGeometry(2.1, 0)), this._stdMat(0xfef08a, 0.2, 0.5, 0xfacc15, 0.55));
        star.position.y = 25.8;
        g.add(s1, s2, pL, pR, lintel, obelisk, star);
      }
      return g;
    }

    _spawnProp(spec) {
      const mesh = this._createPropMesh(spec.type, spec.radius, spec.height);
      const origY = spec.origY || 0;
      mesh.position.set(spec.x, origY, spec.z);
      if (spec.rotY !== undefined) mesh.rotation.y = spec.rotY;
      const isStatic = !spec.isVehicle && spec.type !== 'pedestrian' && !(spec.spawnPop < 1);
      if (isStatic) { mesh.updateMatrix(); mesh.matrixAutoUpdate = false; }
      this._propGroup.add(mesh);

      const prop = {
        id: this._nextId++,
        mesh,
        x: spec.x,
        z: spec.z,
        radius: spec.radius,
        height: spec.height,
        score: spec.score,
        tier: spec.tier,
        type: spec.type,
        isCar: Boolean(spec.isCar),
        state: 'IDLE',
        fallProgress: 0,
        targetHole: null,
        origY,
        isVehicle: Boolean(spec.isVehicle),
        roadAxis: spec.roadAxis || null,
        roadDir: spec.roadDir || 0,
        speed: spec.speed || 0,
        spawnPop: spec.spawnPop !== undefined ? spec.spawnPop : 1,
        _cellKey: null,
        _bobPhase: Math.random() * Math.PI * 2
      };
      if (prop.spawnPop < 1) mesh.scale.setScalar(Math.max(0.05, prop.spawnPop));
      this.props.push(prop);
      this.insertProp(prop);
      return prop;
    }

    _isOnRoad(x, z, pad = 2) {
      for (const r of ROAD_POSITIONS) {
        if (Math.abs(x - r) < ROAD_WIDTH * 0.5 + pad || Math.abs(z - r) < ROAD_WIDTH * 0.5 + pad) return true;
      }
      return false;
    }

    _overlaps(x, z, radius, minGap = 0.6) {
      const nearby = this.queryNearby(x, z, radius + 12);
      for (let i = 0; i < nearby.length; i++) {
        const p = nearby[i];
        const minD = p.radius + radius + minGap;
        const dx = p.x - x, dz = p.z - z;
        if (dx * dx + dz * dz < minD * minD) return true;
      }
      return false;
    }

    _populateWorld() {
      const H = this.worldHalf;

      // 1. Central Plaza Landmarks + Downtown Skyscrapers (~44 Tier 5 props)
      this._spawnProp({ type: 'monument', tier: 5, x: 0, z: 0, radius: 11.0, height: 26, score: 250 });
      this._spawnProp({ type: 'clock_tower', tier: 5, x: -76, z: -76, radius: 9.2, height: 25, score: 195 });
      this._spawnProp({ type: 'clock_tower', tier: 5, x: 76, z: 76, radius: 9.2, height: 25, score: 195 });
      [[-22, -22], [22, -22], [-22, 22], [22, 22]].forEach(([fx, fz]) => {
        this._spawnProp({ type: 'fountain', tier: 3, x: fx, z: fz, radius: 3.6, height: 3.6, score: 22 });
      });

      const towerCap = this.mapId === 'park' ? 18 : 40;
      let placedT5 = 0, tries = 0;
      while (placedT5 < towerCap && tries < 600) {
        tries++;
        const x = rand(-195, 195), z = rand(-195, 195);
        if (Math.hypot(x, z) < 38 || this._isOnRoad(x, z, 11.5)) continue;
        const r = rand(8.6, 11.5);
        if (this._overlaps(x, z, r, 2.2)) continue;
        this._spawnProp({ type: 'skyscraper', tier: 5, x, z, radius: r, height: rand(22, 38), score: randInt(130, 235) });
        placedT5++;
      }

      // 2. Dense 4-Corner Bait Clusters (4 x 55 = ~220 Tier 1 props for instant action!)
      const corners = [[-270, -270], [270, -270], [-270, 270], [270, 270]];
      const baitTypes = ['cone', 'pedestrian', 'bench', 'flower', 'trashcan', 'hydrant', 'mailbox'];
      for (const [cx, cz] of corners) {
        for (let i = 0; i < 55; i++) {
          const ang = (i / 55) * Math.PI * 2 + rand(-0.2, 0.2);
          const dist = rand(3, 36);
          const px = cx + Math.cos(ang) * dist;
          const pz = cz + Math.sin(ang) * dist;
          const t = baitTypes[i % baitTypes.length];
          const r = t === 'bench' ? 1.25 : rand(0.75, 1.05);
          if (!this._isOnRoad(px, pz, 1) && !this._overlaps(px, pz, r, 0.4)) {
            this._spawnProp({ type: t, tier: 1, x: px, z: pz, radius: r, height: t === 'pedestrian' ? 1.8 : 1.2, score: randInt(1, 3), rotY: rand(0, Math.PI * 2) });
          }
        }
      }

      // 3. Continuous Sidewalk Street Furniture along ALL 12 avenues (~900 Tier 1 props!)
      const swOffset = ROAD_WIDTH * 0.5 + 1.8;
      const streetT1 = ['lamppost', 'pedestrian', 'trashcan', 'hydrant', 'bench', 'pedestrian', 'mailbox', 'cone', 'flower'];
      let swIdx = 0;
      for (const rPos of ROAD_POSITIONS) {
        for (let d = -H + 10; d <= H - 10; d += 12) {
          if (ROAD_POSITIONS.some((rp) => Math.abs(d - rp) < 12)) continue;
          for (const side of [-1, 1]) {
            const px = d + rand(-1.2, 1.2), pz = rPos + side * swOffset;
            const t = streetT1[swIdx++ % streetT1.length];
            const r = t === 'bench' ? 1.25 : 0.9;
            if (!this._overlaps(px, pz, r, 0.45)) {
              this._spawnProp({ type: t, tier: 1, x: px, z: pz, radius: r, height: t === 'lamppost' ? 4.8 : 1.6, score: randInt(1, 3), rotY: side > 0 ? Math.PI : 0 });
            }
          }
          if (Math.abs(d) % 24 < 12) {
            for (const side of [-1, 1]) {
              const px = rPos + side * swOffset, pz = d + rand(-1.2, 1.2);
              const t = streetT1[swIdx++ % streetT1.length];
              const r = t === 'bench' ? 1.25 : 0.9;
              if (!this._overlaps(px, pz, r, 0.45)) {
                this._spawnProp({ type: t, tier: 1, x: px, z: pz, radius: r, height: t === 'lamppost' ? 4.8 : 1.6, score: randInt(1, 3), rotY: side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5 });
              }
            }
          }
        }
      }

      // 4. Moving Vehicles on all 12 road lanes (72 cars, trucks & buses)
      const laneOffset = 3.2;
      for (const rPos of ROAD_POSITIONS) {
        for (let i = 0; i < 6; i++) {
          const dir = i % 2 === 0 ? 1 : -1;
          const x = -280 + i * 108 + rand(-15, 15);
          const z = rPos + dir * laneOffset;
          const kind = i === 5 ? 'bus' : (i === 1 || i === 3 ? 'truck' : 'car');
          const isBus = kind === 'bus';
          this._spawnProp({
            type: kind, tier: isBus ? 4 : 3, x, z,
            radius: isBus ? 5.1 : (kind === 'truck' ? 3.7 : 2.95),
            height: isBus ? 3.3 : (kind === 'truck' ? 2.9 : 1.9),
            score: isBus ? 48 : (kind === 'truck' ? 22 : 15),
            isCar: true, isVehicle: true, roadAxis: 'x', roadDir: dir,
            speed: isBus ? rand(8, 10.5) : rand(10.5, 14.5),
            rotY: dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5
          });
        }
        for (let i = 0; i < 6; i++) {
          const dir = i % 2 === 0 ? 1 : -1;
          const x = rPos - dir * laneOffset;
          const z = -280 + i * 108 + rand(-15, 15);
          const kind = i === 4 ? 'bus' : (i === 2 ? 'truck' : 'car');
          const isBus = kind === 'bus';
          this._spawnProp({
            type: kind, tier: isBus ? 4 : 3, x, z,
            radius: isBus ? 5.1 : (kind === 'truck' ? 3.7 : 2.95),
            height: isBus ? 3.3 : (kind === 'truck' ? 2.9 : 1.9),
            score: isBus ? 48 : (kind === 'truck' ? 22 : 15),
            isCar: true, isVehicle: true, roadAxis: 'z', roadDir: dir,
            speed: isBus ? rand(8, 10.5) : rand(10, 14),
            rotY: dir > 0 ? 0 : Math.PI
          });
        }
      }

      // 5. Tier 4 Buildings (~210 houses, shops, warehouses across all blocks)
      const t4Pool = this.mapId === 'industrial'
        ? ['warehouse', 'warehouse', 'store', 'house']
        : (this.mapId === 'park' ? ['house', 'store', 'house'] : ['house', 'house', 'store', 'warehouse']);
      let placedT4 = 0; tries = 0;
      while (placedT4 < 210 && tries < 2800) {
        tries++;
        const x = rand(-H + 14, H - 14), z = rand(-H + 14, H - 14);
        if (Math.hypot(x, z) < 34 || this._isOnRoad(x, z, 7.2)) continue;
        if (corners.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 30)) continue;
        const type = pick(t4Pool);
        const r = rand(5.0, 6.7);
        if (this._overlaps(x, z, r, 1.2)) continue;
        this._spawnProp({ type, tier: 4, x, z, radius: r, height: rand(6, 9.5), score: randInt(42, 74), rotY: pick([0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) });
        placedT4++;
      }

      // 6. Tier 3 Static Props (~360 lush trees, kiosks, fountains, parked cars)
      const t3Pool = this.mapId === 'park'
        ? ['tree', 'tree', 'tree', 'tree', 'fountain', 'kiosk']
        : ['tree', 'tree', 'tree', 'kiosk', 'car', 'car', 'fountain'];
      let placedT3 = 0; tries = 0;
      while (placedT3 < 360 && tries < 3600) {
        tries++;
        const x = rand(-H + 12, H - 12), z = rand(-H + 12, H - 12);
        if (this._isOnRoad(x, z, 4.2)) continue;
        if (corners.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 22)) continue;
        const type = pick(t3Pool);
        const r = type === 'fountain' ? 3.6 : (type === 'car' ? 2.95 : rand(2.75, 3.35));
        if (this._overlaps(x, z, r, 0.85)) continue;
        this._spawnProp({
          type, tier: 3, x, z, radius: r,
          height: type === 'tree' ? 6.2 : 3.4,
          score: randInt(12, 24), isCar: type === 'car',
          rotY: type === 'car' ? pick([0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) : rand(0, Math.PI * 2)
        });
        placedT3++;
      }

      // 7. Tier 2 Dense Block & Plaza Fillers (~640 bushes, cafe tables, scooters, fences, signs)
      const t2Pool = ['bush', 'cafe_table', 'scooter', 'fence', 'sign'];
      let placedT2 = 0; tries = 0;
      while (placedT2 < 640 && tries < 5600) {
        tries++;
        const x = rand(-H + 10, H - 10), z = rand(-H + 10, H - 10);
        if (this._isOnRoad(x, z, 2.0)) continue;
        const type = t2Pool[placedT2 % t2Pool.length];
        const r = rand(1.6, 2.15);
        if (this._overlaps(x, z, r, 0.55)) continue;
        this._spawnProp({ type, tier: 2, x, z, radius: r, height: type === 'sign' ? 3.4 : 2.1, score: randInt(4, 8), rotY: rand(0, Math.PI * 2) });
        placedT2++;
      }

      // 8. Extra Tier 1 Plaza, Park & Courtyard Life (~620 pedestrians, flowers, cones, benches, bins, hydrants)
      const t1Extra = ['pedestrian', 'flower', 'cone', 'bench', 'trashcan', 'hydrant', 'mailbox'];
      let placedT1 = 0; tries = 0;
      while (placedT1 < 620 && tries < 5200) {
        tries++;
        const x = rand(-H + 8, H - 8), z = rand(-H + 8, H - 8);
        if (this._isOnRoad(x, z, 1.3)) continue;
        const type = t1Extra[placedT1 % t1Extra.length];
        const r = type === 'bench' ? 1.25 : rand(0.75, 1.1);
        if (this._overlaps(x, z, r, 0.4)) continue;
        this._spawnProp({ type, tier: 1, x, z, radius: r, height: type === 'pedestrian' ? 1.8 : 1.3, score: randInt(1, 3), rotY: rand(0, Math.PI * 2) });
        placedT1++;
      }
    }

    spawnReplenishWave(count = 90, holes = []) {
      const H = this.worldHalf - 12;
      const activeHoles = Array.isArray(holes) ? holes.filter((h) => h && h.alive !== false) : [];
      const t1 = ['pedestrian', 'cone', 'flower', 'bench', 'trashcan', 'hydrant', 'mailbox'];
      const t2 = ['bush', 'cafe_table', 'scooter', 'fence', 'sign'];
      const t3 = ['tree', 'car', 'kiosk', 'fountain'];
      const t4 = ['house', 'store', 'warehouse'];
      const spawned = [];
      const maxTries = count * 8;

      for (let t = 0; t < maxTries && spawned.length < count; t++) {
        const roll = Math.random();
        let tier, type, r, h, score, isCar = false;
        if (roll < 0.45) {
          tier = 1; type = pick(t1); r = type === 'bench' ? 1.25 : rand(0.75, 1.1); h = type === 'pedestrian' ? 1.8 : 1.3; score = randInt(1, 3);
        } else if (roll < 0.73) {
          tier = 2; type = pick(t2); r = rand(1.6, 2.15); h = type === 'sign' ? 3.4 : 2.1; score = randInt(4, 8);
        } else if (roll < 0.92) {
          tier = 3; type = pick(t3); r = type === 'fountain' ? 3.6 : (type === 'car' ? 2.95 : rand(2.75, 3.35)); h = type === 'tree' ? 6.2 : 3.4; score = randInt(12, 24); isCar = type === 'car';
        } else {
          tier = 4; type = pick(t4); r = rand(5.0, 6.6); h = rand(6, 9.5); score = randInt(42, 74);
        }
        const x = rand(-H, H), z = rand(-H, H);
        if (this._isOnRoad(x, z, r + 1.2)) continue;
        let nearHole = false;
        for (let i = 0; i < activeHoles.length; i++) {
          const hl = activeHoles[i];
          const minD = (hl.radius || 2.5) + r + 8;
          const dx = x - hl.x, dz = z - hl.z;
          if (dx * dx + dz * dz < minD * minD) { nearHole = true; break; }
        }
        if (nearHole || this._overlaps(x, z, r, 0.5)) continue;
        spawned.push(this._spawnProp({
          type, tier, x, z, radius: r, height: h, score, isCar, spawnPop: 0.05,
          rotY: tier >= 4 || isCar ? pick([0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) : rand(0, Math.PI * 2)
        }));
      }
      return spawned;
    }

    // ---- Spatial Hash Grid ----
    _cellKeyFor(x, z) { return `${Math.floor(x / this.cellSize)},${Math.floor(z / this.cellSize)}`; }

    insertProp(p) {
      const key = this._cellKeyFor(p.x, p.z);
      let cell = this.grid.get(key);
      if (!cell) { cell = new Set(); this.grid.set(key, cell); }
      cell.add(p);
      p._cellKey = key;
    }

    removeProp(p) {
      if (!p._cellKey) return;
      const cell = this.grid.get(p._cellKey);
      if (cell) {
        cell.delete(p);
        if (cell.size === 0) this.grid.delete(p._cellKey);
      }
      p._cellKey = null;
    }

    updatePropCell(p) {
      const newKey = this._cellKeyFor(p.x, p.z);
      if (newKey === p._cellKey) return;
      this.removeProp(p);
      this.insertProp(p);
    }

    queryNearby(x, z, radius) {
      const pad = radius + 14;
      const minCx = Math.floor((x - pad) / this.cellSize);
      const maxCx = Math.floor((x + pad) / this.cellSize);
      const minCz = Math.floor((z - pad) / this.cellSize);
      const maxCz = Math.floor((z + pad) / this.cellSize);
      const out = [];
      for (let cx = minCx; cx <= maxCx; cx++) {
        for (let cz = minCz; cz <= maxCz; cz++) {
          const cell = this.grid.get(`${cx},${cz}`);
          if (!cell) continue;
          cell.forEach((p) => {
            if (p.state !== 'IDLE') return;
            const dx = p.x - x, dz = p.z - z;
            const lim = radius + p.radius;
            if (dx * dx + dz * dz <= lim * lim) out.push(p);
          });
        }
      }
      return out;
    }

    // ---- Frame Update & Culling ----
    update(dt, camX, camZ, viewRadius) {
      const step = Math.min(dt || 0.016, 0.05);
      this._time += step;
      const limit = this.worldHalf - 8;
      const cull = typeof viewRadius === 'number' && viewRadius > 0;
      const cx = camX || 0, cz = camZ || 0;

      for (let i = 0; i < this.props.length; i++) {
        const p = this.props[i];
        if (p.state === 'EATEN') continue;
        if (p.state === 'IDLE') {
          if (p.isVehicle) {
            if (p.roadAxis === 'x') {
              p.x += p.roadDir * p.speed * step;
              if (p.x > limit) p.x = -limit;
              else if (p.x < -limit) p.x = limit;
            } else if (p.roadAxis === 'z') {
              p.z += p.roadDir * p.speed * step;
              if (p.z > limit) p.z = -limit;
              else if (p.z < -limit) p.z = limit;
            }
            p.mesh.position.x = p.x;
            p.mesh.position.z = p.z;
            this.updatePropCell(p);
          }
          if (cull) {
            const dx = p.x - cx, dz = p.z - cz;
            const vr = viewRadius + p.radius;
            p.mesh.visible = (dx * dx + dz * dz) <= vr * vr;
          } else {
            p.mesh.visible = true;
          }
          if (p.spawnPop !== undefined && p.spawnPop < 1) {
            p.spawnPop = Math.min(1, p.spawnPop + step / 0.45);
            const s = p.spawnPop < 1 ? 1 - Math.pow(1 - p.spawnPop, 3) : 1;
            p.mesh.scale.setScalar(Math.max(0.05, s));
            if (p.spawnPop >= 1 && !p.isVehicle && p.type !== 'pedestrian') {
              p.mesh.updateMatrix(); p.mesh.matrixAutoUpdate = false;
            }
          }
          if (p.type === 'pedestrian' && p.mesh.visible) {
            const phase = this._time * 6.0 + p._bobPhase;
            const swing = Math.sin(phase) * 0.42;
            p.mesh.position.y = p.origY + Math.abs(Math.sin(phase)) * 0.14;
            const ud = p.mesh.userData;
            if (ud.legL) {
              ud.legL.rotation.x = swing; ud.legR.rotation.x = -swing;
              ud.armL.rotation.x = -swing * 0.7; ud.armR.rotation.x = swing * 0.7;
            }
          }
        } else {
          if (!p.mesh.matrixAutoUpdate) p.mesh.matrixAutoUpdate = true;
          p.mesh.visible = true;
        }
      }
    }

    getStats() {
      const total = this.props.length;
      let eaten = 0;
      for (let i = 0; i < total; i++) {
        if (this.props[i].state === 'EATEN') eaten++;
      }
      const percent = total > 0 ? Math.round((eaten / total) * 1000) / 10 : 0;
      return { total, eaten, percent };
    }

    dispose() {
      this.scene.remove(this._envGroup);
      this.scene.remove(this._propGroup);
      for (const l of this._lights) this.scene.remove(l);
      this._lights.length = 0;
      this._geos.forEach((g) => g.dispose());
      this._mats.forEach((m) => m.dispose());
      for (const t of this._texs) t.dispose();
      this._geos.clear();
      this._mats.clear();
      this._texs.length = 0;
      this.props.length = 0;
      this.grid.clear();
    }
  }

  VC.World = { WorldManager };
})(typeof window !== 'undefined' ? window : globalThis);
