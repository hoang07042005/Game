(function (global) {
  'use strict';
  const VC = (global.VortexCity = global.VortexCity || {});

  // Tighter, realistic 2-lane avenue grid (~40% narrower roads, wider sidewalks)
  const ROAD_POSITIONS = [-220, -132, -44, 44, 132, 220];
  const ROAD_WIDTH = 8.4;
  const SIDEWALK_WIDTH = 3.6;
  const HALF_CORRIDOR = ROAD_WIDTH * 0.5 + SIDEWALK_WIDTH; // 7.8

  // Vibrant, clear toy-city palettes
  const PALETTE_CAR = [0xe03131, 0x1971c2, 0xf59f00, 0xf1f5f9, 0x0ca678, 0xe8590c, 0x7048e8, 0xd6336c];
  const PALETTE_SHIRT = [0xe03131, 0x1c7ed6, 0xf59f00, 0x2f9e44, 0x7950f2, 0xe8590c, 0xd6336c, 0x0ca678];
  const PALETTE_PANTS = [0x263244, 0x384659, 0x2b457a, 0x3f3f46, 0x4a3225];
  const PALETTE_HOUSE = [0xe8d3ae, 0xe8b5ad, 0xb2cde2, 0xb6d6b4, 0xd0bfe0, 0xebc7a4, 0xdad4c5];
  const PALETTE_ROOF = [0xb54434, 0x3a5875, 0x437361, 0xbd6e32, 0x5a4e6b, 0x485260];
  const PALETTE_TOWER = [0xc2d0de, 0xb4c6d9, 0xd4cbbd, 0xb5cfcc, 0xc2bcd6];
  const PALETTE_UMBRELLA = [0xd63939, 0x2274c7, 0xe89c20, 0x269966, 0xcf4a82, 0x6f50bd];
  const PALETTE_TREE = [0x358238, 0x469943, 0x2a6b2f, 0x57a649];
  const PALETTE_TREE_IND = [0x58753a, 0x75853c, 0xb06d2c, 0x486132];
  const PARK_CENTERS = [
    [-88, -88], [88, -88], [-88, 88], [88, 88],
    [-176, 0], [176, 0], [0, -176], [0, 176],
    [-270, -270], [270, -270], [-270, 270], [270, 270]
  ];
  const PLAZA_BLOCKS = [
    [-88, 0], [88, 0], [0, -88], [0, 88],
    [-176, -88], [176, -88], [-176, 88], [176, 88]
  ];

  function rand(min, max) { return min + Math.random() * (max - min); }
  function randInt(min, max) { return Math.floor(rand(min, max + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function makeCanvasTex(w, h, drawFn, repeatX = 1, repeatY = 1, isColor = true) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(c);
    if (isColor && THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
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
        sky: 0x8ecae6, fog: 0xcbe5f5, fogNear: 105, fogFar: 295, ground: 0xc2c8d2,
        road: 0x4d5563, sidewalk: 0xd4d9e1, grass: 0x76b85c, sunColor: 0xfff2dc, sunIntensity: 0.92, hemiSky: 0xc2e4fa, hemiGround: 0x6f7568
      };
      this.worldSize = cfg.WORLD_SIZE || 640;
      this.worldHalf = cfg.WORLD_HALF || 320;
      this.cellSize = cfg.GRID_CELL_SIZE || 24;

      this.props = [];
      this.grid = new Map();
      this._nextId = 1;
      this._time = 0;
      this._cullFrame = 0;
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

    _lambert(color, flatShading = false, emissive = 0x000000, emissiveIntensity = 0) {
      const key = `lam_${color}_${flatShading ? 1 : 0}_${emissive}_${emissiveIntensity}`;
      return this._mat(key, () => new THREE.MeshLambertMaterial({ color, flatShading, emissive, emissiveIntensity }));
    }

    _texMat(key, tex, opts = {}) {
      return this._mat(key, () => new THREE.MeshLambertMaterial(Object.assign({ map: tex }, opts)));
    }

    _regTex(t) { this._texs.push(t); return t; }

    _initTextures() {
      const hex = (n) => '#' + n.toString(16).padStart(6, '0');
      const m = this.mapCfg;

      // 1. Base urban plaza/concrete or park turf texture
      this._groundTex = this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = hex(m.ground); ctx.fillRect(0, 0, w, h);
        if (this.mapId === 'park') {
          for (let i = 0; i < 240; i++) {
            ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
            ctx.fillRect(Math.random() * w, Math.random() * h, 4, 6);
          }
        } else {
          ctx.strokeStyle = 'rgba(0,0,0,0.07)'; ctx.lineWidth = 2;
          for (let i = 0; i <= 128; i += 32) {
            ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
          }
        }
      }, 40, 40));

      // 2. Deeper, varied meadow grass texture (dappled organic turf, never flat bright green)
      this._grassTex = this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = hex(m.grass); ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 40; i++) {
          ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.055)' : 'rgba(10,35,10,0.08)';
          ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, 6 + Math.random() * 14, 0, Math.PI * 2); ctx.fill();
        }
        for (let i = 0; i < 420; i++) {
          ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,25,0,0.07)';
          ctx.fillRect(Math.random() * w, Math.random() * h, 2, 4);
        }
      }, 9, 9));

      // 3. Smaller warm paving stone sidewalk texture with tonal variation + curb shadow
      this._sidewalkTex = this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = hex(m.sidewalk); ctx.fillRect(0, 0, w, h);
        const step = 16;
        for (let y = 0; y < h; y += step) {
          for (let x = 0; x < w; x += step) {
            const shade = ((x * 7 + y * 13) % 5) - 2;
            ctx.fillStyle = shade > 0 ? `rgba(255,248,235,${shade * 0.035})` : `rgba(45,40,35,${-shade * 0.03})`;
            ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
          }
        }
        ctx.strokeStyle = 'rgba(60,55,48,0.13)'; ctx.lineWidth = 1;
        for (let i = 0; i <= 128; i += step) {
          ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(35,42,54,0.26)';
        ctx.fillRect(0, 0, w, 4); ctx.fillRect(0, h - 4, w, 4);
      }, 1, 1));

      // Warm beige plaza paving texture (for varied block interiors)
      this._plazaStoneTex = this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = '#cfc3b0'; ctx.fillRect(0, 0, w, h);
        const step = 16;
        for (let y = 0; y < h; y += step) {
          for (let x = 0; x < w; x += step) {
            const v = ((x * 5 + y * 11) % 3);
            ctx.fillStyle = v === 0 ? 'rgba(255,245,228,0.1)' : (v === 1 ? 'rgba(90,72,54,0.06)' : 'rgba(180,120,95,0.05)');
            ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
          }
        }
        ctx.strokeStyle = 'rgba(85,72,58,0.12)'; ctx.lineWidth = 1;
        for (let i = 0; i <= 128; i += step) {
          ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
        }
      }, 6, 6));

      // 4. Clean 2-lane asphalt road with white edge lines + dashed center (0 extra draw calls!)
      this._roadTex = this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = hex(m.road); ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 180; i++) {
          ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
          ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(0, 5, w, 3); ctx.fillRect(0, h - 8, w, 3);
        ctx.fillStyle = 'rgba(248,250,252,0.85)';
        ctx.fillRect(24, h * 0.5 - 2.5, 52, 5);
      }, 68, 1));

      this._roadTexV = this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = hex(m.road); ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 180; i++) {
          ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
          ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(5, 0, 3, h); ctx.fillRect(w - 8, 0, 3, h);
        ctx.fillStyle = 'rgba(248,250,252,0.85)';
        ctx.fillRect(w * 0.5 - 2.5, 24, 5, 52);
      }, 1, 68));

      // 5. Intersection asphalt + warm brick-accented zebra crosswalks (1 quad per intersection)
      this._intersectionTex = this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = hex(m.road); ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(176,92,76,0.34)';
        ctx.fillRect(2, 22, 18, 84); ctx.fillRect(w - 20, 22, 18, 84);
        ctx.fillRect(22, 2, 84, 18); ctx.fillRect(22, h - 20, 84, 18);
        ctx.fillStyle = 'rgba(245,247,250,0.9)';
        for (let s = 26; s <= 94; s += 18) {
          ctx.fillRect(4, s, 14, 9); ctx.fillRect(w - 18, s, 14, 9);
          ctx.fillRect(s, 4, 9, 14); ctx.fillRect(s, h - 18, 9, 14);
        }
      }));

      // 6. Clean LOW-FREQUENCY residential facade: solid pastel wall + ONLY 2 LARGE windows per floor!
      this._houseMats = PALETTE_HOUSE.map((col, idx) => {
        const bg = hex(col);
        const tex = this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
          ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
          // Subtle floor trim band
          ctx.fillStyle = 'rgba(255,255,255,0.38)';
          ctx.fillRect(0, 62, w, 4);
          // 2 large cozy windows x 2 floors (generous wall spacing, zero clutter)
          const xs = [20, 74], ys = [16, 76];
          for (let r = 0; r < 2; r++) {
            for (let c = 0; c < 2; c++) {
              const wx = xs[c], wy = ys[r];
              ctx.fillStyle = '#f8fafc'; ctx.fillRect(wx - 4, wy - 4, 42, 40);
              ctx.fillStyle = (r + c + idx) % 4 === 0 ? '#f6d88b' : '#4a6b8a';
              ctx.fillRect(wx, wy, 34, 32);
              // Subtle sky reflection glint
              ctx.fillStyle = 'rgba(255,255,255,0.18)';
              ctx.fillRect(wx + 3, wy + 3, 12, 26);
              // Sill
              ctx.fillStyle = '#e2e8f0'; ctx.fillRect(wx - 6, wy + 33, 46, 5);
            }
          }
        }));
        return this._texMat(`house_m_${idx}`, tex);
      });

      // 7. Clean skyscraper facade: solid pastel/stone wall + 3-4 WIDE horizontal glass bands (NO tiny grid!)
      this._towerMats = PALETTE_TOWER.map((col, idx) => {
        const bg = hex(col);
        const bandCol = ['#466d8f', '#3d7b80', '#586994', '#4a7a8c', '#5e6b8a'][idx % 5];
        const tex = this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
          ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 4; i++) {
            const y = 10 + i * 30;
            ctx.fillStyle = '#eef4fa'; ctx.fillRect(8, y - 2, w - 16, 18);
            ctx.fillStyle = bandCol; ctx.fillRect(10, y, w - 20, 14);
            ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(14, y + 2, 32, 10);
          }
        }, 1, 1));
        return this._texMat(`tower_m_${idx}`, tex);
      });

      // 8. Soft striped shop/kiosk awnings
      this._awningMats = ['#d95b5b', '#4b86d4', '#4da87d', '#e6a740'].map((col, idx) => {
        const tex = this._regTex(makeCanvasTex(64, 64, (ctx, w, h) => {
          for (let x = 0; x < w; x += 16) {
            ctx.fillStyle = (x / 16) % 2 === 0 ? col : '#f8fafc';
            ctx.fillRect(x, 0, 16, h);
          }
        }, 2, 1));
        return this._texMat(`awning_${idx}`, tex);
      });

      // 9. Clean picket fence texture
      this._fenceMat = this._texMat('fence_tex', this._regTex(makeCanvasTex(128, 64, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#f1f5f9';
        ctx.fillRect(0, 18, w, 8); ctx.fillRect(0, 44, w, 8);
        for (let x = 5; x < w; x += 20) {
          ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x, 12); ctx.lineTo(x + 7, 3); ctx.lineTo(x + 14, 12); ctx.lineTo(x + 14, h); ctx.closePath(); ctx.fill();
        }
      })), { alphaTest: 0.5, side: THREE.DoubleSide });

      // 10. Clock face & road signs
      this._clockMat = this._texMat('clock_face', this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = '#475569'; ctx.fillRect(0, 0, w, h);
        ctx.beginPath(); ctx.arc(64, 64, 54, 0, Math.PI * 2); ctx.fillStyle = '#fefce8'; ctx.fill();
        ctx.lineWidth = 6; ctx.strokeStyle = '#c98349'; ctx.stroke();
        ctx.strokeStyle = '#1e293b'; ctx.lineCap = 'round';
        ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(44, 46); ctx.stroke();
        ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(90, 44); ctx.stroke();
      })));

      this._stopSignMat = this._texMat('sign_stop', this._regTex(makeCanvasTex(64, 64, (ctx) => {
        ctx.fillStyle = '#d94848'; ctx.fillRect(0, 0, 64, 64);
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.strokeRect(5, 5, 54, 54);
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('STOP', 32, 33);
      })));

      this._speedSignMat = this._texMat('sign_speed', this._regTex(makeCanvasTex(64, 64, (ctx) => {
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, 64, 64);
        ctx.beginPath(); ctx.arc(32, 32, 26, 0, Math.PI * 2); ctx.lineWidth = 6; ctx.strokeStyle = '#d94848'; ctx.stroke();
        ctx.fillStyle = '#1e293b'; ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('50', 32, 34);
      })));

      // 11. Shared cheap soft contact shadow decal texture (replaces expensive shadowMap!)
      const shTex = this._regTex(makeCanvasTex(64, 64, (ctx) => {
        const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
        g.addColorStop(0, 'rgba(15,23,42,0.34)');
        g.addColorStop(0.65, 'rgba(15,23,42,0.16)');
        g.addColorStop(1, 'rgba(15,23,42,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
      }, 1, 1, false));
      this._shadowMat = this._mat('soft_shadow', () => new THREE.MeshBasicMaterial({
        map: shTex, transparent: true, depthWrite: false, opacity: 0.9
      }));
      this._shadowGeo = this._geo('sh_q', () => {
        const p = new THREE.PlaneGeometry(1, 1); p.rotateX(-Math.PI * 0.5); return p;
      });
    }

    _setupAtmosphere() {
      const m = this.mapCfg;
      this.scene.background = new THREE.Color(m.sky);
      this.scene.fog = new THREE.Fog(m.fog, m.fogNear || 105, m.fogFar || 295);
      const hemi = new THREE.HemisphereLight(m.hemiSky || 0xaad6f5, m.hemiGround || 0x4f564a, 0.62);
      hemi.position.set(0, 120, 0);
      const sun = new THREE.DirectionalLight(m.sunColor || 0xfff0d4, m.sunIntensity || 0.96);
      sun.position.set(110, 155, 85);
      const fill = new THREE.DirectionalLight(0xa3c9eb, 0.22);
      fill.position.set(-90, 55, -80);
      this._lights.push(hemi, sun, fill);
      this.scene.add(hemi, sun, fill);
    }

    _buildTerrainAndRoads() {
      const S = this.worldSize;
      const H = this.worldHalf;

      // Base ground
      const ground = new THREE.Mesh(
        this._geo('ground', () => new THREE.PlaneGeometry(S + 140, S + 140)),
        this._texMat('ground_mat', this._groundTex)
      );
      ground.rotation.x = -Math.PI * 0.5; ground.position.y = -0.04;
      this._envGroup.add(ground);

      // Designated lush park lawn pads (so grass looks intentional & cozy, NOT empty neon lawns!)
      const parkMat = this._texMat('park_pad_m', this._grassTex);
      const parkGeo = this._geo('park_pad_g', () => new THREE.PlaneGeometry(66, 66));
      const pathMat = this._lambert(this.mapCfg.sidewalk);
      const pathGeoX = this._geo('park_px', () => new THREE.PlaneGeometry(64, 5.5));
      const pathGeoZ = this._geo('park_pz', () => new THREE.PlaneGeometry(5.5, 64));
      for (let i = 0; i < PARK_CENTERS.length; i++) {
        const [px, pz] = PARK_CENTERS[i];
        const pad = new THREE.Mesh(parkGeo, parkMat);
        pad.rotation.x = -Math.PI * 0.5; pad.position.set(px, 0.015, pz);
        this._envGroup.add(pad);
        if (i < 8) {
          const p1 = new THREE.Mesh(pathGeoX, pathMat); p1.rotation.x = -Math.PI * 0.5; p1.position.set(px, 0.025, pz);
          const p2 = new THREE.Mesh(pathGeoZ, pathMat); p2.rotation.x = -Math.PI * 0.5; p2.position.set(px, 0.028, pz);
          this._envGroup.add(p1, p2);
        }
      }

      // Warm beige plaza blocks for block-to-block color variation
      const warmPlazaMat = this._texMat('warm_plaza_m', this._plazaStoneTex);
      for (const [bx, bz] of PLAZA_BLOCKS) {
        const pad = new THREE.Mesh(parkGeo, warmPlazaMat);
        pad.rotation.x = -Math.PI * 0.5; pad.position.set(bx, 0.014, bz);
        this._envGroup.add(pad);
      }

      // Outer perimeter curb
      const borderMat = this._lambert(0x3b4252);
      const bThick = 4;
      const bLong = this._geo('border_h', () => new THREE.BoxGeometry(S + bThick * 2, 2.0, bThick));
      const bSide = this._geo('border_v', () => new THREE.BoxGeometry(bThick, 2.0, S));
      [-H - bThick * 0.5, H + bThick * 0.5].forEach((z) => {
        const bm = new THREE.Mesh(bLong, borderMat); bm.position.set(0, 0.8, z); this._envGroup.add(bm);
      });
      [-H - bThick * 0.5, H + bThick * 0.5].forEach((x) => {
        const bm = new THREE.Mesh(bSide, borderMat); bm.position.set(x, 0.8, 0); this._envGroup.add(bm);
      });

      // Sidewalks & narrower 2-lane roads
      const swMatX = this._texMat('sw_mx', this._regTex(this._sidewalkTex.clone()));
      swMatX.map.needsUpdate = true; swMatX.map.repeat.set(96, 2);
      const swMatZ = this._texMat('sw_mz', this._regTex(this._sidewalkTex.clone()));
      swMatZ.map.needsUpdate = true; swMatZ.map.repeat.set(2, 96);
      const rdMatX = this._texMat('rd_mx', this._roadTex);
      const rdMatZ = this._texMat('rd_mz', this._roadTexV);
      const intMat = this._texMat('int_m', this._intersectionTex);

      const swGeoX = this._geo('sw_x', () => new THREE.PlaneGeometry(S, HALF_CORRIDOR * 2));
      const swGeoZ = this._geo('sw_z', () => new THREE.PlaneGeometry(HALF_CORRIDOR * 2, S));
      const rdGeoX = this._geo('rd_x', () => new THREE.PlaneGeometry(S, ROAD_WIDTH));
      const rdGeoZ = this._geo('rd_z', () => new THREE.PlaneGeometry(ROAD_WIDTH, S));
      const intGeo = this._geo('int_sq', () => new THREE.PlaneGeometry(13.2, 13.2));

      for (const pos of ROAD_POSITIONS) {
        const swX = new THREE.Mesh(swGeoX, swMatX); swX.rotation.x = -Math.PI * 0.5; swX.position.set(0, 0.032, pos); this._envGroup.add(swX);
        const swZ = new THREE.Mesh(swGeoZ, swMatZ); swZ.rotation.x = -Math.PI * 0.5; swZ.position.set(pos, 0.036, 0); this._envGroup.add(swZ);
        const rdX = new THREE.Mesh(rdGeoX, rdMatX); rdX.rotation.x = -Math.PI * 0.5; rdX.position.set(0, 0.052, pos); this._envGroup.add(rdX);
        const rdZ = new THREE.Mesh(rdGeoZ, rdMatZ); rdZ.rotation.x = -Math.PI * 0.5; rdZ.position.set(pos, 0.056, 0); this._envGroup.add(rdZ);
      }

      for (const rx of ROAD_POSITIONS) {
        for (const rz of ROAD_POSITIONS) {
          const sq = new THREE.Mesh(intGeo, intMat);
          sq.rotation.x = -Math.PI * 0.5; sq.position.set(rx, 0.068, rz);
          this._envGroup.add(sq);
        }
      }

      // Central Grand Plaza
      const plazaTex = this._regTex(this._sidewalkTex.clone());
      plazaTex.needsUpdate = true; plazaTex.repeat.set(8, 8);
      const plazaPad = new THREE.Mesh(
        this._geo('plaza_pad', () => new THREE.PlaneGeometry(70, 70)),
        this._texMat('plaza_mat', plazaTex)
      );
      plazaPad.rotation.x = -Math.PI * 0.5; plazaPad.position.set(0, 0.04, 0);
      this._envGroup.add(plazaPad);

      const plazaRing = new THREE.Mesh(
        this._geo('plaza_ring', () => new THREE.RingGeometry(15, 22, 28)),
        parkMat
      );
      plazaRing.rotation.x = -Math.PI * 0.5; plazaRing.position.set(0, 0.055, 0);
      this._envGroup.add(plazaRing);
    }

    // ---- Chunky, Readable Toy-City 3D Prop Models (max 3-6 meshes + soft contact shadow) ----
    _createPropMesh(type, radius, height) {
      const g = new THREE.Group();

      // Cheap soft contact shadow decal under props (skip on tiniest flush street props to stay <=250 draw calls)
      if (type !== 'cone' && type !== 'flower' && type !== 'hydrant' && type !== 'trashcan') {
        const sh = new THREE.Mesh(this._shadowGeo, this._shadowMat);
        const shScale = type === 'car' || type === 'truck' || type === 'bus' ? radius * 2.0 : radius * 2.15;
        sh.scale.set(shScale, 1, shScale);
        sh.position.y = 0.085;
        g.add(sh);
      }

      if (type === 'pedestrian') {
        const pantsM = this._lambert(pick(PALETTE_PANTS));
        const shirtM = this._lambert(pick(PALETTE_SHIRT));
        const skinM = this._lambert(pick([0xf5cca8, 0xe5b58a, 0xcf986a]));
        const legGeo = this._geo('ped_leg', () => new THREE.CylinderGeometry(0.12, 0.1, 0.62, 6));
        const legL = new THREE.Mesh(legGeo, pantsM); legL.position.set(-0.14, 0.32, 0);
        const legR = new THREE.Mesh(legGeo, pantsM); legR.position.set(0.14, 0.32, 0);
        const torso = new THREE.Mesh(this._geo('ped_torso', () => new THREE.CylinderGeometry(0.28, 0.24, 0.68, 8)), shirtM);
        torso.position.y = 0.94;
        const head = new THREE.Mesh(this._geo('ped_head', () => new THREE.SphereGeometry(0.27, 9, 7)), skinM);
        head.position.y = 1.5;
        g.add(legL, legR, torso, head);
        g.userData.legL = legL; g.userData.legR = legR;
      } else if (type === 'cone') {
        const base = new THREE.Mesh(this._geo('cone_b', () => new THREE.BoxGeometry(0.95, 0.14, 0.95)), this._lambert(0x334155));
        base.position.y = 0.07;
        const body = new THREE.Mesh(this._geo('cone_c', () => new THREE.CylinderGeometry(0.1, 0.38, 1.1, 8)), this._lambert(0xf06520));
        body.position.y = 0.64;
        const band = new THREE.Mesh(this._geo('cone_s1', () => new THREE.CylinderGeometry(0.2, 0.28, 0.24, 8)), this._lambert(0xf8fafc));
        band.position.y = 0.72;
        g.add(base, body, band);
      } else if (type === 'trashcan') {
        const body = new THREE.Mesh(this._geo('trash_b', () => new THREE.CylinderGeometry(0.46, 0.4, 1.15, 8)), this._lambert(0x28824e));
        body.position.y = 0.58;
        const dome = new THREE.Mesh(this._geo('trash_d', () => new THREE.SphereGeometry(0.46, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.5)), this._lambert(0x475569));
        dome.position.y = 1.15;
        g.add(body, dome);
      } else if (type === 'hydrant') {
        const redM = this._lambert(0xd63636);
        const capM = this._lambert(0xe2e8f0);
        const barrel = new THREE.Mesh(this._geo('hyd_c', () => new THREE.CylinderGeometry(0.26, 0.36, 0.96, 8)), redM);
        barrel.position.y = 0.48;
        const nozzle = new THREE.Mesh(this._geo('hyd_n', () => new THREE.CylinderGeometry(0.11, 0.11, 0.74, 6)), capM);
        nozzle.rotation.z = Math.PI * 0.5; nozzle.position.y = 0.72;
        const dome = new THREE.Mesh(this._geo('hyd_d', () => new THREE.SphereGeometry(0.28, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.5)), redM);
        dome.position.y = 0.96;
        g.add(barrel, nozzle, dome);
      } else if (type === 'mailbox') {
        const post = new THREE.Mesh(this._geo('mb_p', () => new THREE.BoxGeometry(0.18, 0.95, 0.18)), this._lambert(0x475569));
        post.position.y = 0.48;
        const box = new THREE.Mesh(this._geo('mb_b', () => new THREE.BoxGeometry(0.6, 0.5, 0.76)), this._lambert(pick([0x2563eb, 0xd63636])));
        box.position.y = 1.1;
        const top = new THREE.Mesh(this._geo('mb_t', () => new THREE.CylinderGeometry(0.3, 0.3, 0.76, 8, 1, false, 0, Math.PI)), box.material);
        top.rotation.z = Math.PI * 0.5; top.rotation.y = Math.PI * 0.5; top.position.y = 1.34;
        g.add(post, box, top);
      } else if (type === 'bench') {
        const woodM = this._lambert(0xc47533);
        const ironM = this._lambert(0x334155);
        const seat = new THREE.Mesh(this._geo('bnc_st', () => new THREE.BoxGeometry(2.35, 0.14, 0.72)), woodM);
        seat.position.y = 0.58;
        const back = new THREE.Mesh(this._geo('bnc_bk', () => new THREE.BoxGeometry(2.35, 0.5, 0.12)), woodM);
        back.rotation.x = -0.18; back.position.set(0, 0.94, -0.32);
        const legG = this._geo('bnc_lg', () => new THREE.BoxGeometry(0.16, 0.6, 0.74));
        const legL = new THREE.Mesh(legG, ironM); legL.position.set(-0.96, 0.3, 0);
        const legR = new THREE.Mesh(legG, ironM); legR.position.set(0.96, 0.3, 0);
        g.add(seat, back, legL, legR);
      } else if (type === 'lamppost') {
        const metalM = this._lambert(0x3b4454);
        const pole = new THREE.Mesh(this._geo('lmp_pl', () => new THREE.CylinderGeometry(0.12, 0.22, 4.6, 6)), metalM);
        pole.position.y = 2.3;
        const arm = new THREE.Mesh(this._geo('lmp_nk', () => new THREE.BoxGeometry(0.95, 0.15, 0.15)), metalM);
        arm.position.set(0.38, 4.52, 0);
        const bulb = new THREE.Mesh(this._geo('lmp_bl', () => new THREE.SphereGeometry(0.32, 8, 6)), this._lambert(0xfef08a, false, 0xfde047, 0.5));
        bulb.position.set(0.78, 4.3, 0);
        g.add(pole, arm, bulb);
      } else if (type === 'flower') {
        const pot = new THREE.Mesh(this._geo('flw_pt', () => new THREE.CylinderGeometry(0.54, 0.38, 0.58, 8)), this._lambert(0xc45a3b));
        pot.position.y = 0.29;
        const leaf = new THREE.Mesh(this._geo('flw_lf', () => new THREE.IcosahedronGeometry(0.52, 0)), this._lambert(0x3d9140, true));
        leaf.position.y = 0.78;
        const bloom = new THREE.Mesh(this._geo('flw_bl', () => new THREE.IcosahedronGeometry(0.38, 0)), this._lambert(pick([0xe04868, 0xf0b83a, 0x9962cf, 0xeb7a38]), true));
        bloom.position.y = 1.15;
        g.add(pot, leaf, bloom);
      } else if (type === 'fence') {
        const panel = new THREE.Mesh(this._geo('fen_pn', () => new THREE.PlaneGeometry(3.6, 1.38)), this._fenceMat);
        panel.position.y = 0.7;
        const postG = this._geo('fen_ps', () => new THREE.BoxGeometry(0.2, 1.46, 0.2));
        const postM = this._lambert(0xe2e8f0);
        const pL = new THREE.Mesh(postG, postM); pL.position.set(-1.76, 0.73, 0);
        const pR = new THREE.Mesh(postG, postM); pR.position.set(1.76, 0.73, 0);
        g.add(panel, pL, pR);
      } else if (type === 'bush') {
        const pal = this.mapId === 'industrial' ? PALETTE_TREE_IND : PALETTE_TREE;
        const m1 = this._lambert(pick(pal), true);
        const m2 = this._lambert(pick(pal), true);
        const g1 = this._geo('bsh_1', () => new THREE.IcosahedronGeometry(1.18, 0));
        const g2 = this._geo('bsh_2', () => new THREE.IcosahedronGeometry(0.86, 0));
        const p1 = new THREE.Mesh(g1, m1); p1.position.set(0, 0.98, 0);
        const p2 = new THREE.Mesh(g2, m2); p2.position.set(0.82, 0.74, 0.2);
        const p3 = new THREE.Mesh(g2, m1); p3.position.set(-0.78, 0.72, -0.18);
        g.add(p1, p2, p3);
      } else if (type === 'scooter') {
        const paintM = this._lambert(pick(PALETTE_CAR));
        const darkM = this._lambert(0x2d3748);
        const wGeo = this._geo('sct_wh', () => new THREE.CylinderGeometry(0.36, 0.36, 0.22, 8));
        const w1 = new THREE.Mesh(wGeo, darkM); w1.rotation.z = Math.PI * 0.5; w1.position.set(0, 0.36, 0.76);
        const w2 = w1.clone(); w2.position.z = -0.72;
        const body = new THREE.Mesh(this._geo('sct_dk', () => new THREE.BoxGeometry(0.68, 0.56, 1.72)), paintM);
        body.position.set(0, 0.64, -0.04);
        const fork = new THREE.Mesh(this._geo('sct_fk', () => new THREE.CylinderGeometry(0.09, 0.12, 1.12, 6)), darkM);
        fork.rotation.x = -0.22; fork.position.set(0, 1.04, 0.66);
        g.add(w1, w2, body, fork);
      } else if (type === 'sign') {
        const pole = new THREE.Mesh(this._geo('sgn_pl', () => new THREE.CylinderGeometry(0.1, 0.13, 3.1, 6)), this._lambert(0x64748b));
        pole.position.y = 1.55;
        const isStop = Math.random() < 0.55;
        const plate = new THREE.Mesh(
          this._geo(isStop ? 'sgn_oct' : 'sgn_rnd', () => new THREE.CylinderGeometry(0.76, 0.76, 0.12, isStop ? 8 : 12)),
          isStop ? this._stopSignMat : this._speedSignMat
        );
        plate.rotation.x = Math.PI * 0.5; plate.position.set(0, 3.05, 0.08);
        g.add(pole, plate);
      } else if (type === 'cafe_table') {
        // Scaled ~0.6x so umbrella feels cozy and smaller than Lv1 hole
        const pole = new THREE.Mesh(this._geo('caf_pl', () => new THREE.CylinderGeometry(0.08, 0.11, 2.15, 6)), this._lambert(0x475569));
        pole.position.y = 1.08;
        const top = new THREE.Mesh(this._geo('caf_tp', () => new THREE.CylinderGeometry(0.82, 0.82, 0.12, 10)), this._lambert(0xf8fafc));
        top.position.y = 0.82;
        const umb = new THREE.Mesh(this._geo('caf_um', () => new THREE.ConeGeometry(1.42, 0.58, 8)), this._lambert(pick(PALETTE_UMBRELLA), true));
        umb.position.y = 2.28;
        const chM = this._lambert(0xb86f35);
        const chG = this._geo('caf_ch', () => new THREE.BoxGeometry(0.46, 0.48, 0.46));
        const cL = new THREE.Mesh(chG, chM); cL.position.set(-0.98, 0.24, 0);
        const cR = new THREE.Mesh(chG, chM); cR.position.set(0.98, 0.24, 0);
        g.add(pole, top, umb, cL, cR);
      } else if (type === 'car') {
        // Extruded sculpted side-profile car body with beveled edges + sloped dark-blue glass + protruding wheels!
        const paintM = this._lambert(pick(PALETTE_CAR));
        const glassM = this._lambert(0x284766);
        const tireM = this._lambert(0x1e2430);
        const bodyGeo = this._geo('car_prof', () => {
          const s = new THREE.Shape();
          s.moveTo(-2.15, 0.35);
          s.lineTo(2.15, 0.35);
          s.lineTo(2.22, 0.72);
          s.lineTo(2.05, 1.04);
          s.lineTo(1.12, 1.15);
          s.lineTo(0.62, 1.88);
          s.lineTo(-0.95, 1.88);
          s.lineTo(-1.55, 1.16);
          s.lineTo(-2.12, 1.06);
          s.lineTo(-2.22, 0.7);
          s.closePath();
          const eg = new THREE.ExtrudeGeometry(s, { depth: 1.94, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.1, bevelSegments: 2 });
          eg.translate(0, 0, -0.97);
          eg.rotateY(-Math.PI * 0.5);
          return eg;
        });
        const glassGeo = this._geo('car_gls', () => {
          const s = new THREE.Shape();
          s.moveTo(1.24, 1.18);
          s.lineTo(0.68, 1.88);
          s.lineTo(-1.02, 1.88);
          s.lineTo(-1.66, 1.18);
          s.closePath();
          const eg = new THREE.ExtrudeGeometry(s, { depth: 2.14, bevelEnabled: false });
          eg.translate(0, 0, -1.07);
          eg.rotateY(-Math.PI * 0.5);
          return eg;
        });
        const roofCap = new THREE.Mesh(this._geo('car_rc', () => new THREE.BoxGeometry(1.76, 0.14, 1.48)), paintM);
        roofCap.position.set(0, 1.94, -0.16);
        const body = new THREE.Mesh(bodyGeo, paintM);
        const glass = new THREE.Mesh(glassGeo, glassM);
        const hl = new THREE.Mesh(this._geo('car_hl', () => new THREE.BoxGeometry(1.75, 0.24, 0.14)), this._lambert(0xfef9c3, false, 0xfef08a, 0.55));
        hl.position.set(0, 0.78, 2.28);
        const tl = new THREE.Mesh(this._geo('car_tl', () => new THREE.BoxGeometry(1.75, 0.22, 0.14)), this._lambert(0xdc2626, false, 0xdc2626, 0.45));
        tl.position.set(0, 0.78, -2.26);
        const axGeo = this._geo('car_ax', () => new THREE.CylinderGeometry(0.46, 0.46, 2.58, 10));
        const ax1 = new THREE.Mesh(axGeo, tireM); ax1.rotation.z = Math.PI * 0.5; ax1.position.set(0, 0.46, 1.38);
        const ax2 = ax1.clone(); ax2.position.z = -1.35;
        g.add(body, glass, roofCap, hl, tl, ax1, ax2);
      } else if (type === 'truck') {
        const cabCol = pick([0xd9534f, 0x4b86d4, 0xe89b3c, 0x4da87d]);
        const cabM = this._lambert(cabCol);
        const glassM = this._lambert(0x3a5570);
        const cargoM = this._lambert(pick([0xf1f5f9, 0xf7e8c4, 0xdbeafe]));
        const tireM = this._lambert(0x222938);
        const cab = new THREE.Mesh(this._geo('trk_cb', () => new THREE.BoxGeometry(2.65, 2.05, 2.1)), cabM);
        cab.position.set(0, 1.52, 2.05);
        const wind = new THREE.Mesh(this._geo('trk_wn', () => new THREE.BoxGeometry(2.38, 0.85, 0.14)), glassM);
        wind.position.set(0, 1.92, 3.12);
        const cargo = new THREE.Mesh(this._geo('trk_cg', () => new THREE.BoxGeometry(2.85, 2.7, 4.6)), cargoM);
        cargo.position.set(0, 1.92, -1.18);
        const stripe = new THREE.Mesh(this._geo('trk_st', () => new THREE.BoxGeometry(2.92, 0.42, 4.64)), cabM);
        stripe.position.set(0, 1.62, -1.18);
        const axGeo = this._geo('trk_ax', () => new THREE.CylinderGeometry(0.56, 0.56, 3.05, 10));
        const ax1 = new THREE.Mesh(axGeo, tireM); ax1.rotation.z = Math.PI * 0.5; ax1.position.set(0, 0.56, 2.05);
        const ax2 = ax1.clone(); ax2.position.z = -1.95;
        g.add(cab, wind, cargo, stripe, ax1, ax2);
      } else if (type === 'tree') {
        const barkM = this._lambert(0x7c4f2b);
        const pal = this.mapId === 'industrial' ? PALETTE_TREE_IND : PALETTE_TREE;
        const isPine = this.mapId === 'park' && Math.random() < 0.45;
        const trunk = new THREE.Mesh(this._geo('tr_tk', () => new THREE.CylinderGeometry(0.42, 0.68, 3.4, 6)), barkM);
        trunk.position.y = 1.7;
        const m1 = this._lambert(pick(pal), true);
        const m2 = this._lambert(pick(pal), true);
        if (isPine) {
          const c1 = new THREE.Mesh(this._geo('tr_p1', () => new THREE.ConeGeometry(2.7, 4.0, 7)), m1); c1.position.y = 4.4;
          const c2 = new THREE.Mesh(this._geo('tr_p2', () => new THREE.ConeGeometry(2.0, 3.4, 7)), m2); c2.position.y = 6.4;
          g.add(trunk, c1, c2);
        } else {
          const f1 = new THREE.Mesh(this._geo('tr_f1', () => new THREE.IcosahedronGeometry(2.45, 1)), m1); f1.position.set(0, 4.95, 0);
          const f2 = new THREE.Mesh(this._geo('tr_f2', () => new THREE.IcosahedronGeometry(1.75, 0)), m2); f2.position.set(-1.3, 4.15, 0.5);
          const f3 = new THREE.Mesh(this._geo('tr_f2', () => new THREE.IcosahedronGeometry(1.75, 0)), m1); f3.position.set(1.25, 4.2, -0.45);
          g.add(trunk, f1, f2, f3);
        }
      } else if (type === 'kiosk') {
        const base = new THREE.Mesh(this._geo('ksk_bs', () => new THREE.BoxGeometry(4.0, 1.65, 3.0)), this._lambert(0xf5e6c8));
        base.position.y = 0.82;
        const win = new THREE.Mesh(this._geo('ksk_wn', () => new THREE.BoxGeometry(3.7, 1.4, 2.75)), this._lambert(0x3a5570));
        win.position.y = 2.25;
        const awning = new THREE.Mesh(this._geo('ksk_aw', () => new THREE.BoxGeometry(4.5, 0.44, 3.7)), pick(this._awningMats));
        awning.rotation.x = 0.14; awning.position.set(0, 3.22, 0.18);
        g.add(base, win, awning);
      } else if (type === 'fountain') {
        const stoneM = this._lambert(0xe2e6ec);
        const waterM = this._lambert(0x5ec2eb, false, 0x38bdf8, 0.2);
        const basin = new THREE.Mesh(this._geo('fnt_bs', () => new THREE.CylinderGeometry(3.8, 4.2, 1.05, 8)), stoneM);
        basin.position.y = 0.52;
        const water = new THREE.Mesh(this._geo('fnt_wt', () => new THREE.CylinderGeometry(3.3, 3.3, 0.85, 8)), waterM);
        water.position.y = 0.68;
        const bowl = new THREE.Mesh(this._geo('fnt_bw', () => new THREE.CylinderGeometry(1.75, 0.75, 1.8, 8)), stoneM);
        bowl.position.y = 1.95;
        const jet = new THREE.Mesh(this._geo('fnt_jt', () => new THREE.SphereGeometry(0.82, 8, 6)), this._lambert(0xb8e6fa, false, 0x7dd3fc, 0.25));
        jet.position.y = 3.25;
        g.add(basin, water, bowl, jet);
      } else if (type === 'house') {
        const floors = randInt(2, 3);
        const h = floors * 3.1;
        const w = Math.round(radius * 1.45);
        const d = Math.round(radius * 1.25);
        const wall = new THREE.Mesh(this._geo(`hs_${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d)), pick(this._houseMats));
        wall.position.y = h * 0.5;
        const roofCol = pick(PALETTE_ROOF);
        const roofM = this._lambert(roofCol);
        const eaves = new THREE.Mesh(this._geo(`hse_${w}_${d}`, () => new THREE.BoxGeometry(w + 0.8, 0.5, d + 0.8)), this._lambert(0xf1f5f9));
        eaves.position.y = h + 0.25;
        const roof = new THREE.Mesh(this._geo(`hsr_${w}_${d}`, () => new THREE.ConeGeometry(Math.max(w, d) * 0.84, 3.6, 4)), roofM);
        roof.rotation.y = Math.PI * 0.25; roof.position.y = h + 2.2;
        const chimney = new THREE.Mesh(this._geo('hs_ch', () => new THREE.BoxGeometry(1.05, 2.4, 1.05)), this._lambert(0xb35a44));
        chimney.position.set(w * 0.24, h + 2.1, -d * 0.18);
        const door = new THREE.Mesh(this._geo('hs_dr', () => new THREE.BoxGeometry(1.6, 2.45, 0.24)), this._lambert(0x824c28));
        door.position.set(0, 1.22, d * 0.5 + 0.08);
        g.add(wall, eaves, roof, chimney, door);
      } else if (type === 'store') {
        const w = Math.round(radius * 1.6), h = 6.6, d = Math.round(radius * 1.3);
        const body = new THREE.Mesh(this._geo(`st_${w}_${d}`, () => new THREE.BoxGeometry(w, h, d)), pick(this._houseMats));
        body.position.y = h * 0.5;
        const roofCol = pick(PALETTE_ROOF);
        const parapet = new THREE.Mesh(this._geo(`str_${w}_${d}`, () => new THREE.BoxGeometry(w + 0.5, 0.9, d + 0.5)), this._lambert(roofCol));
        parapet.position.y = h + 0.45;
        const roofInner = new THREE.Mesh(this._geo(`sti_${w}_${d}`, () => new THREE.BoxGeometry(w - 0.6, 0.2, d - 0.6)), this._lambert(0x475569));
        roofInner.position.y = h + 0.86;
        const acUnit = new THREE.Mesh(this._geo('st_ac', () => new THREE.BoxGeometry(1.8, 0.9, 1.5)), this._lambert(0xcbd5e1));
        acUnit.position.set(w * 0.18, h + 1.3, -d * 0.15);
        const awning = new THREE.Mesh(this._geo(`sta_${w}`, () => new THREE.BoxGeometry(w + 0.3, 0.46, 1.85)), pick(this._awningMats));
        awning.rotation.x = 0.22; awning.position.set(0, 3.3, d * 0.5 + 0.8);
        const glass = new THREE.Mesh(this._geo(`stg_${w}`, () => new THREE.BoxGeometry(w * 0.8, 2.6, 0.22)), this._lambert(0x3a648a));
        glass.position.set(0, 1.45, d * 0.5 + 0.06);
        g.add(body, parapet, roofInner, acUnit, awning, glass);
      } else if (type === 'bus') {
        const col = pick([0xebb144, 0xd9534f, 0x4b86d4, 0x4da87d]);
        const body = new THREE.Mesh(this._geo('bus_bd', () => new THREE.BoxGeometry(3.05, 2.85, 9.2)), this._lambert(col));
        body.position.y = 1.96;
        const wins = new THREE.Mesh(this._geo('bus_wn', () => new THREE.BoxGeometry(3.12, 1.05, 8.2)), this._lambert(0x3a5570));
        wins.position.set(0, 2.45, 0.1);
        const roofCap = new THREE.Mesh(this._geo('bus_rc', () => new THREE.BoxGeometry(2.6, 0.35, 7.6)), this._lambert(0xf1f5f9));
        roofCap.position.set(0, 3.52, -0.2);
        const tireM = this._lambert(0x222938);
        const axGeo = this._geo('bus_ax', () => new THREE.CylinderGeometry(0.58, 0.58, 3.24, 10));
        const ax1 = new THREE.Mesh(axGeo, tireM); ax1.rotation.z = Math.PI * 0.5; ax1.position.set(0, 0.58, 2.9);
        const ax2 = ax1.clone(); ax2.position.z = -2.9;
        g.add(body, wins, roofCap, ax1, ax2);
      } else if (type === 'warehouse') {
        const w = Math.round(radius * 1.65), h = 6.8, d = Math.round(radius * 1.35);
        const body = new THREE.Mesh(this._geo(`wh_${w}_${d}`, () => new THREE.BoxGeometry(w, h, d)), this._lambert(pick([0xc4cad4, 0xd4c4b0, 0xb8c4cc])));
        body.position.y = h * 0.5;
        const roof = new THREE.Mesh(this._geo(`whr_${w}_${d}`, () => new THREE.CylinderGeometry(0.2, Math.max(w, d) * 0.8, 2.6, 4)), this._lambert(pick([0x5a687a, 0x9c5544, 0x4d736e])));
        roof.rotation.y = Math.PI * 0.25; roof.position.y = h + 1.3;
        const doorG = this._geo('wh_dr', () => new THREE.BoxGeometry(3.0, 3.5, 0.22));
        const doorM = this._lambert(0x3b4454);
        const d1 = new THREE.Mesh(doorG, doorM); d1.position.set(-2.2, 1.85, d * 0.5 + 0.06);
        const d2 = new THREE.Mesh(doorG, doorM); d2.position.set(2.2, 1.85, d * 0.5 + 0.06);
        g.add(body, roof, d1, d2);
      } else if (type === 'skyscraper') {
        const w = Math.round(radius * 1.3), h = Math.round(height);
        const mat = pick(this._towerMats);
        const roofCol = pick([0x4f6d8a, 0x5c7a78, 0x6b607a, 0x8a5b52, 0x526070]);
        const roofM = this._lambert(roofCol);
        const shaftH = Math.round(h * 0.72);
        const shaft = new THREE.Mesh(this._geo(`sks_${w}_${shaftH}`, () => new THREE.BoxGeometry(w, shaftH, w)), mat);
        shaft.position.y = shaftH * 0.5;
        const topW = Math.round(w * 0.74), topH = Math.round(h * 0.28);
        const topTier = new THREE.Mesh(this._geo(`skt_${topW}_${topH}`, () => new THREE.BoxGeometry(topW, topH, topW)), mat);
        topTier.position.y = shaftH + topH * 0.5;
        // Distinct colored parapet roof deck + spire (highly readable from top-down camera!)
        const parapet = new THREE.Mesh(this._geo(`skp_${topW}`, () => new THREE.BoxGeometry(topW + 0.8, 1.1, topW + 0.8)), roofM);
        parapet.position.y = shaftH + topH + 0.5;
        const spire = new THREE.Mesh(this._geo('sky_sp', () => new THREE.CylinderGeometry(0.16, 0.45, 5.5, 6)), this._lambert(0xe2e8f0));
        spire.position.y = shaftH + topH + 3.6;
        g.add(shaft, topTier, parapet, spire);
      } else if (type === 'clock_tower') {
        const w = 9.4, h = Math.round(height);
        const shaft = new THREE.Mesh(this._geo('clk_sh', () => new THREE.BoxGeometry(w, h, w)), this._lambert(0xf0e1c4));
        shaft.position.y = h * 0.5;
        const cornice = new THREE.Mesh(this._geo('clk_cn', () => new THREE.BoxGeometry(w + 1.4, 1.2, w + 1.4)), this._lambert(0x9c6244));
        cornice.position.y = h + 0.4;
        const dialG = this._geo('clk_dl', () => new THREE.PlaneGeometry(4.8, 4.8));
        const dy = h - 3.6;
        [[0, w * 0.5 + 0.08, 0], [0, -w * 0.5 - 0.08, Math.PI], [w * 0.5 + 0.08, 0, Math.PI * 0.5], [-w * 0.5 - 0.08, 0, -Math.PI * 0.5]].forEach(([dx, dz, ry]) => {
          const d = new THREE.Mesh(dialG, this._clockMat); d.position.set(dx, dy, dz); d.rotation.y = ry; g.add(d);
        });
        const spire = new THREE.Mesh(this._geo('clk_sp', () => new THREE.ConeGeometry(w * 0.8, 8.8, 4)), this._lambert(0x4c8a80));
        spire.rotation.y = Math.PI * 0.25; spire.position.y = h + 5.2;
        g.add(shaft, cornice, spire);
      } else if (type === 'monument') {
        const marbleM = this._lambert(0xebeef2);
        const goldM = this._lambert(0xe6a83c);
        const base = new THREE.Mesh(this._geo('mon_s1', () => new THREE.CylinderGeometry(7.2, 8.6, 2.4, 8)), marbleM);
        base.position.y = 1.2;
        const pillarG = this._geo('mon_pl', () => new THREE.BoxGeometry(2.6, 10.5, 3.2));
        const pL = new THREE.Mesh(pillarG, marbleM); pL.position.set(-3.2, 7.6, 0);
        const pR = new THREE.Mesh(pillarG, marbleM); pR.position.set(3.2, 7.6, 0);
        const lintel = new THREE.Mesh(this._geo('mon_ln', () => new THREE.BoxGeometry(10.2, 2.8, 3.8)), marbleM);
        lintel.position.y = 13.8;
        const obelisk = new THREE.Mesh(this._geo('mon_ob', () => new THREE.CylinderGeometry(0.9, 2.2, 8.8, 4)), goldM);
        obelisk.rotation.y = Math.PI * 0.25; obelisk.position.y = 19.6;
        g.add(base, pL, pR, lintel, obelisk);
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

      // 1. Central Plaza Landmarks + Downtown Skyscrapers (~36 Tier 5 props)
      this._spawnProp({ type: 'monument', tier: 5, x: 0, z: 0, radius: 11.0, height: 26, score: 250 });
      this._spawnProp({ type: 'clock_tower', tier: 5, x: -76, z: -76, radius: 9.2, height: 25, score: 195 });
      this._spawnProp({ type: 'clock_tower', tier: 5, x: 76, z: 76, radius: 9.2, height: 25, score: 195 });
      [[-22, -22], [22, -22], [-22, 22], [22, 22]].forEach(([fx, fz]) => {
        this._spawnProp({ type: 'fountain', tier: 3, x: fx, z: fz, radius: 3.8, height: 3.6, score: 22 });
      });

      const towerCap = this.mapId === 'park' ? 16 : 34;
      let placedT5 = 0, tries = 0;
      while (placedT5 < towerCap && tries < 500) {
        tries++;
        const x = rand(-195, 195), z = rand(-195, 195);
        if (Math.hypot(x, z) < 38 || this._isOnRoad(x, z, 11.5)) continue;
        const r = rand(8.6, 11.4);
        if (this._overlaps(x, z, r, 2.0)) continue;
        this._spawnProp({ type: 'skyscraper', tier: 5, x, z, radius: r, height: rand(22, 34), score: randInt(130, 235) });
        placedT5++;
      }

      // 2. Dense 12 Park Gardens (trees, bushes, flowers, benches, cafe tables, pedestrians — ZERO empty lawns!)
      const parkFill = ['pedestrian', 'flower', 'bush', 'bench', 'tree', 'cafe_table', 'flower', 'pedestrian', 'bush', 'cone'];
      for (const [cx, cz] of PARK_CENTERS) {
        for (let i = 0; i < 36; i++) {
          const ang = (i / 36) * Math.PI * 2 + rand(-0.22, 0.22);
          const dist = rand(4.5, 30);
          const px = cx + Math.cos(ang) * dist;
          const pz = cz + Math.sin(ang) * dist;
          if (Math.abs(px - cx) < 3.4 || Math.abs(pz - cz) < 3.4) continue; // keep stone cross-paths clear
          const t = parkFill[i % parkFill.length];
          const tier = t === 'tree' ? 3 : (t === 'bush' || t === 'cafe_table' ? 2 : 1);
          const r = tier === 3 ? 2.8 : (tier === 2 ? 1.55 : (t === 'bench' ? 1.25 : 0.85));
          if (!this._isOnRoad(px, pz, 1.2) && !this._overlaps(px, pz, r, 0.35)) {
            this._spawnProp({ type: t, tier, x: px, z: pz, radius: r, height: tier === 3 ? 6.5 : 1.6, score: tier === 3 ? 16 : (tier === 2 ? 6 : randInt(1, 3)), rotY: rand(0, Math.PI * 2) });
          }
        }
      }

      // 3. Dense Continuous Sidewalk Rows along ALL 12 avenues (every 8-9 units + curb-parked cars!)
      const swOffset = ROAD_WIDTH * 0.5 + 1.85;
      const streetItems = ['pedestrian', 'flower', 'cone', 'trashcan', 'lamppost', 'pedestrian', 'bench', 'hydrant', 'scooter', 'mailbox', 'flower', 'pedestrian'];
      let swIdx = 0;
      for (const rPos of ROAD_POSITIONS) {
        for (let d = -H + 10; d <= H - 10; d += 9) {
          if (ROAD_POSITIONS.some((rp) => Math.abs(d - rp) < 9.5)) continue;
          for (const side of [-1, 1]) {
            const px = d + rand(-0.9, 0.9), pz = rPos + side * swOffset;
            const t = streetItems[swIdx++ % streetItems.length];
            const tier = t === 'scooter' ? 2 : 1;
            const r = t === 'bench' ? 1.25 : (tier === 2 ? 1.45 : 0.85);
            if (!this._overlaps(px, pz, r, 0.35)) {
              this._spawnProp({ type: t, tier, x: px, z: pz, radius: r, height: t === 'lamppost' ? 4.6 : 1.6, score: tier === 2 ? 5 : randInt(1, 3), rotY: side > 0 ? Math.PI : 0 });
            }
          }
          if (Math.abs(d) % 18 < 9) {
            for (const side of [-1, 1]) {
              const px = rPos + side * swOffset, pz = d + rand(-0.9, 0.9);
              const t = streetItems[swIdx++ % streetItems.length];
              const tier = t === 'scooter' ? 2 : 1;
              const r = t === 'bench' ? 1.25 : (tier === 2 ? 1.45 : 0.85);
              if (!this._overlaps(px, pz, r, 0.35)) {
                this._spawnProp({ type: t, tier, x: px, z: pz, radius: r, height: t === 'lamppost' ? 4.6 : 1.6, score: tier === 2 ? 5 : randInt(1, 3), rotY: side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5 });
              }
            }
          }
        }
      }

      // 4. Moving Vehicles on all 12 road lanes (48 cars, trucks & buses)
      const laneOffset = 2.15;
      for (const rPos of ROAD_POSITIONS) {
        for (let i = 0; i < 4; i++) {
          const dir = i % 2 === 0 ? 1 : -1;
          const x = -265 + i * 165 + rand(-15, 15);
          const z = rPos + dir * laneOffset;
          const kind = i === 3 ? 'bus' : (i === 1 ? 'truck' : 'car');
          const isBus = kind === 'bus';
          this._spawnProp({
            type: kind, tier: isBus ? 4 : 3, x, z,
            radius: isBus ? 5.1 : (kind === 'truck' ? 3.8 : 3.1),
            height: isBus ? 3.5 : (kind === 'truck' ? 3.0 : 2.1),
            score: isBus ? 48 : (kind === 'truck' ? 22 : 15),
            isCar: true, isVehicle: true, roadAxis: 'x', roadDir: dir,
            speed: isBus ? rand(8, 10.5) : rand(10.5, 14.5),
            rotY: dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5
          });
        }
        for (let i = 0; i < 4; i++) {
          const dir = i % 2 === 0 ? 1 : -1;
          const x = rPos - dir * laneOffset;
          const z = -265 + i * 165 + rand(-15, 15);
          const kind = i === 2 ? 'truck' : 'car';
          this._spawnProp({
            type: kind, tier: 3, x, z,
            radius: kind === 'truck' ? 3.8 : 3.1,
            height: kind === 'truck' ? 3.0 : 2.1,
            score: kind === 'truck' ? 22 : 15,
            isCar: true, isVehicle: true, roadAxis: 'z', roadDir: dir,
            speed: rand(10, 14),
            rotY: dir > 0 ? 0 : Math.PI
          });
        }
      }

      // 5. Tier 4 Buildings (~175 houses, shops, warehouses packed tightly into blocks)
      const t4Pool = this.mapId === 'industrial'
        ? ['warehouse', 'warehouse', 'store', 'house']
        : (this.mapId === 'park' ? ['house', 'store', 'house'] : ['house', 'house', 'store', 'warehouse']);
      let placedT4 = 0; tries = 0;
      while (placedT4 < 175 && tries < 2400) {
        tries++;
        const x = rand(-H + 14, H - 14), z = rand(-H + 14, H - 14);
        if (Math.hypot(x, z) < 34 || this._isOnRoad(x, z, 6.8)) continue;
        if (PARK_CENTERS.some(([cx, cz]) => Math.abs(x - cx) < 33 && Math.abs(z - cz) < 33)) continue;
        const type = pick(t4Pool);
        const r = rand(5.1, 6.8);
        if (this._overlaps(x, z, r, 1.1)) continue;
        this._spawnProp({ type, tier: 4, x, z, radius: r, height: rand(6.2, 9.6), score: randInt(42, 74), rotY: pick([0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) });
        placedT4++;
      }

      // 6. Tier 3 Static Props (~300 trees, kiosks, fountains, curb-parked cars)
      const t3Pool = this.mapId === 'park'
        ? ['tree', 'tree', 'tree', 'tree', 'fountain', 'kiosk']
        : ['tree', 'tree', 'tree', 'kiosk', 'car', 'car', 'car', 'fountain'];
      let placedT3 = 0; tries = 0;
      while (placedT3 < 300 && tries < 3200) {
        tries++;
        const x = rand(-H + 12, H - 12), z = rand(-H + 12, H - 12);
        if (this._isOnRoad(x, z, 3.6)) continue;
        const type = pick(t3Pool);
        const r = type === 'fountain' ? 3.8 : (type === 'car' ? 2.95 : rand(2.8, 3.35));
        if (this._overlaps(x, z, r, 0.7)) continue;
        this._spawnProp({
          type, tier: 3, x, z, radius: r,
          height: type === 'tree' ? 6.8 : 3.4,
          score: randInt(12, 24), isCar: type === 'car',
          rotY: type === 'car' ? pick([0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) : rand(0, Math.PI * 2)
        });
        placedT3++;
      }

      // 7. Tier 2 Block & Plaza Fillers (~500 bushes, cafe tables, scooters, fences, signs)
      const t2Pool = ['bush', 'cafe_table', 'scooter', 'fence', 'sign'];
      let placedT2 = 0; tries = 0;
      while (placedT2 < 500 && tries < 4600) {
        tries++;
        const x = rand(-H + 10, H - 10), z = rand(-H + 10, H - 10);
        if (this._isOnRoad(x, z, 1.8)) continue;
        const type = t2Pool[placedT2 % t2Pool.length];
        const r = rand(1.45, 1.95);
        if (this._overlaps(x, z, r, 0.45)) continue;
        this._spawnProp({ type, tier: 2, x, z, radius: r, height: type === 'sign' ? 3.2 : 2.1, score: randInt(4, 8), rotY: rand(0, Math.PI * 2) });
        placedT2++;
      }

      // 8. Extra Tier 1 Plaza, Park & Courtyard Life (~420 pedestrians, flowers, cones, benches, bins, hydrants)
      const t1Extra = ['pedestrian', 'flower', 'cone', 'bench', 'trashcan', 'hydrant', 'mailbox'];
      let placedT1 = 0; tries = 0;
      while (placedT1 < 420 && tries < 4200) {
        tries++;
        const x = rand(-H + 8, H - 8), z = rand(-H + 8, H - 8);
        if (this._isOnRoad(x, z, 1.3)) continue;
        const type = t1Extra[placedT1 % t1Extra.length];
        const r = type === 'bench' ? 1.25 : rand(0.8, 1.0);
        if (this._overlaps(x, z, r, 0.35)) continue;
        this._spawnProp({ type, tier: 1, x, z, radius: r, height: type === 'pedestrian' ? 1.65 : 1.2, score: randInt(1, 3), rotY: rand(0, Math.PI * 2) });
        placedT1++;
      }
    }

    spawnReplenishWave(count = 90, holes = []) {
      let activeCount = 0;
      for (let i = 0; i < this.props.length; i++) if (this.props[i].state !== 'EATEN') activeCount++;
      const cap = Math.min(count, Math.max(0, 3100 - activeCount));
      if (cap <= 0) return [];
      const H = this.worldHalf - 12;
      const activeHoles = Array.isArray(holes) ? holes.filter((h) => h && h.alive !== false) : [];
      const t1 = ['pedestrian', 'cone', 'flower', 'bench', 'trashcan', 'hydrant', 'mailbox'];
      const t2 = ['bush', 'cafe_table', 'scooter', 'fence', 'sign'];
      const t3 = ['tree', 'car', 'kiosk', 'fountain'];
      const t4 = ['house', 'store', 'warehouse'];
      const spawned = [];
      const maxTries = cap * 8;

      for (let t = 0; t < maxTries && spawned.length < cap; t++) {
        const roll = Math.random();
        let tier, type, r, h, score, isCar = false;
        if (roll < 0.45) {
          tier = 1; type = pick(t1); r = type === 'bench' ? 1.45 : rand(0.95, 1.25); h = type === 'pedestrian' ? 2.2 : 1.5; score = randInt(1, 3);
        } else if (roll < 0.73) {
          tier = 2; type = pick(t2); r = rand(1.85, 2.4); h = type === 'sign' ? 3.8 : 2.5; score = randInt(4, 8);
        } else if (roll < 0.92) {
          tier = 3; type = pick(t3); r = type === 'fountain' ? 3.8 : (type === 'car' ? 3.1 : rand(2.9, 3.5)); h = type === 'tree' ? 6.8 : 3.6; score = randInt(12, 24); isCar = type === 'car';
        } else {
          tier = 4; type = pick(t4); r = rand(5.1, 6.8); h = rand(6.2, 9.6); score = randInt(42, 74);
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

    // ---- Frame Update & Culling (zero-GC, 3-frame staggered visibility culling) ----
    update(dt, camX, camZ, viewRadius) {
      const step = Math.min(dt || 0.016, 0.05);
      this._time += step;
      const limit = this.worldHalf - 8;
      const doCull = (this._cullFrame % 3) === 0;
      this._cullFrame++;
      const cull = doCull && typeof viewRadius === 'number' && viewRadius > 0;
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
            const vis = (dx * dx + dz * dz) <= vr * vr;
            if (p.mesh.visible !== vis) p.mesh.visible = vis;
          } else if (doCull && !p.mesh.visible) {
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
            if (ud.legL) { ud.legL.rotation.x = swing; ud.legR.rotation.x = -swing; }
          }
        } else {
          if (!p.mesh.matrixAutoUpdate) p.mesh.matrixAutoUpdate = true;
          if (!p.mesh.visible) p.mesh.visible = true;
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
