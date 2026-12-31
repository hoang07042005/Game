(function (global) {
  'use strict';
  const VC = (global.VortexCity = global.VortexCity || {});

  const ROAD_POSITIONS = [-220, -132, -44, 44, 132, 220];
  const ROAD_WIDTH = 8.4;
  const SIDEWALK_WIDTH = 3.6;
  const HALF_CORRIDOR = ROAD_WIDTH * 0.5 + SIDEWALK_WIDTH;

  const PALETTE_CAR = [0xe03131, 0x1971c2, 0xf59f00, 0xf1f5f9, 0x0ca678, 0xe8590c, 0x7048e8, 0xd6336c];
  const PALETTE_BRIGHT = [0xe03131, 0x1c7ed6, 0xf59f00, 0x2f9e44, 0x7950f2, 0xe8590c, 0xd6336c, 0x0ca678];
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
  const FARM_ROADS = [-140, 0, 140];
  const FARM_FIELDS = [
    [-220, -220], [-70, -220], [70, -220], [220, -220],
    [-220, -70], [220, -70], [-220, 70], [220, 70],
    [-220, 220], [-70, 220], [70, 220], [220, 220]
  ];
  const BEACH_ROADS_X = [-150, 0, 150];
  const BEACH_ROADS_Z = [-140, 10, 140];
  const BEACH_WATER_X = 228;

  // Reusable scratch objects (zero per-frame allocations)
  const _dummy = new THREE.Object3D();
  const _zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
  const _tmpCol = new THREE.Color();
  const _tmpMat4 = new THREE.Matrix4();
  const _tmpPos = new THREE.Vector3();
  const _tmpQuat = new THREE.Quaternion();
  const _tmpEuler = new THREE.Euler();
  const _tmpScale = new THREE.Vector3();

  // Merge multi-part BufferGeometries with baked vertex colors (1 draw call per thousands of instances!)
  function mergeGeos(parts) {
    const built = [];
    let totalVerts = 0;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
      _tmpPos.set(p.x || 0, p.y || 0, p.z || 0);
      _tmpEuler.set(p.rx || 0, p.ry || 0, p.rz || 0);
      _tmpQuat.setFromEuler(_tmpEuler);
      _tmpScale.set(p.sx !== undefined ? p.sx : 1, p.sy !== undefined ? p.sy : 1, p.sz !== undefined ? p.sz : 1);
      _tmpMat4.compose(_tmpPos, _tmpQuat, _tmpScale);
      g.applyMatrix4(_tmpMat4);
      if (!g.attributes.normal) g.computeVertexNormals();
      const count = g.attributes.position.count;
      totalVerts += count;
      built.push({ g, count, col: _tmpCol.setHex(p.color !== undefined ? p.color : 0xffffff).clone() });
    }
    const pos = new Float32Array(totalVerts * 3);
    const norm = new Float32Array(totalVerts * 3);
    const col = new Float32Array(totalVerts * 3);
    let offset = 0;
    for (let i = 0; i < built.length; i++) {
      const { g, count, col: c } = built[i];
      pos.set(g.attributes.position.array, offset);
      norm.set(g.attributes.normal.array, offset);
      for (let v = 0; v < count; v++) {
        const idx = offset + v * 3;
        col[idx] = c.r; col[idx + 1] = c.g; col[idx + 2] = c.b;
      }
      offset += count * 3;
      g.dispose();
    }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    merged.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return merged;
  }

  // Data-driven theme registry for all 6 maps
  const MAP_THEMES = {
    city: {
      layout: 'grid',
      instTypes: ['cone', 'pedestrian', 'flower', 'trashcan', 'hydrant', 'bollard', 'crate', 'bench', 'bush', 'scooter'],
      t3: ['tree', 'tree', 'tree', 'kiosk', 'car', 'car', 'fountain'],
      t4: ['house', 'house', 'store', 'warehouse']
    },
    park: {
      layout: 'grid',
      instTypes: ['flower', 'pedestrian', 'bush', 'bench', 'flower', 'trashcan', 'cone', 'scooter', 'bollard'],
      t3: ['tree', 'tree', 'tree', 'tree', 'fountain', 'kiosk'],
      t4: ['house', 'store', 'house']
    },
    industrial: {
      layout: 'grid',
      instTypes: ['crate', 'cone', 'bollard', 'trashcan', 'hydrant', 'pedestrian', 'crate', 'scooter', 'bench'],
      t3: ['car', 'car', 'tree', 'kiosk', 'fountain'],
      t4: ['warehouse', 'warehouse', 'store', 'house']
    },
    beach: {
      layout: 'coastal',
      instTypes: ['starfish', 'lifebuoy', 'beach_ball', 'seashell', 'sunbed', 'beach_umbrella', 'cooler', 'surfboard'],
      t3: ['palm_tree', 'palm_tree', 'palm_tree', 'icecream_stall', 'speedboat'],
      t4: ['bungalow', 'bungalow', 'beach_bar']
    },
    farm: {
      layout: 'organic',
      instTypes: ['pumpkin', 'chicken', 'sheep', 'wood_post', 'crate', 'sunflower', 'hay_bale', 'melon'],
      t3: ['apple_tree', 'apple_tree', 'cow', 'cow', 'tractor'],
      t4: ['barn', 'barn', 'silo']
    },
    snow: {
      layout: 'snow_grid',
      instTypes: ['snowman', 'gift_box', 'candy_cane', 'snowball', 'sapling', 'sled', 'snow_lantern'],
      t3: ['snow_pine', 'snow_pine', 'snow_pine', 'cocoa_stall', 'snowplow'],
      t4: ['chalet', 'chalet', 'store']
    }
  };

  // Spec metadata for every instanced archetype
  const INST_META = {
    cone: { tier: 1, radius: 0.72, height: 1.1, score: 1, tintable: false },
    pedestrian: { tier: 1, radius: 0.8, height: 1.6, score: 2, tintable: true },
    flower: { tier: 1, radius: 0.75, height: 1.15, score: 1, tintable: true },
    trashcan: { tier: 1, radius: 0.72, height: 1.15, score: 2, tintable: false },
    hydrant: { tier: 1, radius: 0.68, height: 1.0, score: 2, tintable: false },
    bollard: { tier: 1, radius: 0.6, height: 1.05, score: 1, tintable: false },
    crate: { tier: 1, radius: 0.88, height: 1.1, score: 2, tintable: true },
    bench: { tier: 2, radius: 1.35, height: 1.0, score: 4, tintable: false },
    bush: { tier: 2, radius: 1.35, height: 1.5, score: 4, tintable: false },
    scooter: { tier: 2, radius: 1.3, height: 1.3, score: 5, tintable: true },
    starfish: { tier: 1, radius: 0.72, height: 0.4, score: 1, tintable: true },
    lifebuoy: { tier: 1, radius: 0.82, height: 0.45, score: 2, tintable: false },
    beach_ball: { tier: 1, radius: 0.75, height: 1.1, score: 1, tintable: true },
    seashell: { tier: 1, radius: 0.65, height: 0.5, score: 1, tintable: true },
    sunbed: { tier: 2, radius: 1.3, height: 0.6, score: 4, tintable: true },
    beach_umbrella: { tier: 2, radius: 1.4, height: 2.3, score: 5, tintable: true },
    cooler: { tier: 1, radius: 0.85, height: 0.95, score: 2, tintable: true },
    surfboard: { tier: 2, radius: 1.15, height: 2.4, score: 4, tintable: true },
    pumpkin: { tier: 1, radius: 0.75, height: 0.9, score: 1, tintable: false },
    chicken: { tier: 1, radius: 0.68, height: 1.0, score: 1, tintable: false },
    sheep: { tier: 1, radius: 0.95, height: 1.25, score: 2, tintable: false },
    wood_post: { tier: 1, radius: 0.62, height: 1.3, score: 1, tintable: false },
    sunflower: { tier: 1, radius: 0.72, height: 1.6, score: 1, tintable: false },
    hay_bale: { tier: 2, radius: 1.35, height: 1.8, score: 5, tintable: false },
    melon: { tier: 1, radius: 0.72, height: 0.8, score: 1, tintable: false },
    snowman: { tier: 1, radius: 0.85, height: 1.8, score: 2, tintable: false },
    gift_box: { tier: 1, radius: 0.82, height: 1.0, score: 2, tintable: true },
    candy_cane: { tier: 1, radius: 0.65, height: 1.6, score: 1, tintable: false },
    snowball: { tier: 1, radius: 0.7, height: 0.85, score: 1, tintable: false },
    sapling: { tier: 2, radius: 1.25, height: 2.4, score: 4, tintable: false },
    sled: { tier: 2, radius: 1.25, height: 0.6, score: 4, tintable: false },
    snow_lantern: { tier: 2, radius: 1.05, height: 2.1, score: 4, tintable: false }
  };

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
        sky: 0x76bce0, fog: 0xc2e2f4, fogNear: 155, fogFar: 360, ground: 0xb5bbc4,
        road: 0x3b4250, sidewalk: 0xd6cfc2, grass: 0x4b8a3b, sunColor: 0xfff0d4, sunIntensity: 0.96, hemiSky: 0xaad6f5, hemiGround: 0x485244
      };
      this.theme = MAP_THEMES[this.mapId] || MAP_THEMES.city;
      this.worldSize = cfg.WORLD_SIZE || 640;
      this.worldHalf = cfg.WORLD_HALF || 320;
      this.cellSize = cfg.GRID_CELL_SIZE || 24;

      this.props = [];
      this._heroProps = [];
      this._poppingProps = [];
      this._instMeshes = [];
      this._freeInstSlots = [];
      this.grid = new Map();
      this._spinners = [];
      this._waterTex = null;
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
      this._buildLayout();
      this._populateWorld();
      this.scene.add(this._envGroup);
      this.scene.add(this._propGroup);
    }

    isOnIce(x, z) {
      return this.mapId === 'snow' && (x * x + z * z) < 64 * 64;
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

      this._groundTex = this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = hex(m.ground); ctx.fillRect(0, 0, w, h);
        if (this.mapId === 'beach') {
          for (let i = 0; i < 180; i++) {
            ctx.fillStyle = i % 2 ? 'rgba(255,250,230,0.14)' : 'rgba(160,120,60,0.08)';
            ctx.fillRect(Math.random() * w, Math.random() * h, 14, 3);
          }
        } else if (this.mapId === 'snow') {
          for (let i = 0; i < 60; i++) {
            ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.22)' : 'rgba(140,180,215,0.12)';
            ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, 10 + Math.random() * 14, 0, Math.PI * 2); ctx.fill();
          }
        } else if (this.mapId === 'park' || this.mapId === 'farm') {
          for (let i = 0; i < 30; i++) {
            ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(15,45,10,0.07)';
            ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, 8 + Math.random() * 14, 0, Math.PI * 2); ctx.fill();
          }
        } else {
          ctx.strokeStyle = 'rgba(0,0,0,0.07)'; ctx.lineWidth = 2;
          for (let i = 0; i <= 128; i += 32) {
            ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
          }
        }
      }, 36, 36));

      this._grassTex = this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = hex(m.grass); ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 36; i++) {
          ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.055)' : 'rgba(10,35,10,0.08)';
          ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, 6 + Math.random() * 14, 0, Math.PI * 2); ctx.fill();
        }
      }, 9, 9));

      this._sidewalkTex = this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = hex(m.sidewalk); ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 16) {
          for (let x = 0; x < w; x += 16) {
            const shade = ((x * 7 + y * 13) % 5) - 2;
            ctx.fillStyle = shade > 0 ? `rgba(255,248,235,${shade * 0.035})` : `rgba(45,40,35,${-shade * 0.03})`;
            ctx.fillRect(x + 1, y + 1, 14, 14);
          }
        }
        ctx.strokeStyle = 'rgba(60,55,48,0.13)'; ctx.lineWidth = 1;
        for (let i = 0; i <= 128; i += 16) {
          ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(35,42,54,0.24)';
        ctx.fillRect(0, 0, w, 4); ctx.fillRect(0, h - 4, w, 4);
      }, 1, 1));

      this._plazaStoneTex = this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = '#cfc3b0'; ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 16) {
          for (let x = 0; x < w; x += 16) {
            const v = ((x * 5 + y * 11) % 3);
            ctx.fillStyle = v === 0 ? 'rgba(255,245,228,0.1)' : (v === 1 ? 'rgba(90,72,54,0.06)' : 'rgba(180,120,95,0.05)');
            ctx.fillRect(x + 1, y + 1, 14, 14);
          }
        }
        ctx.strokeStyle = 'rgba(85,72,58,0.12)'; ctx.lineWidth = 1;
        for (let i = 0; i <= 128; i += 16) {
          ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
        }
      }, 6, 6));

      this._roadTex = this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = hex(m.road); ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.fillRect(0, 5, w, 3); ctx.fillRect(0, h - 8, w, 3);
        ctx.fillStyle = this.mapId === 'farm' || this.mapId === 'beach' ? 'rgba(255,240,210,0.28)' : 'rgba(248,250,252,0.85)';
        ctx.fillRect(24, h * 0.5 - 2.5, 52, 5);
      }, 68, 1));

      this._roadTexV = this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = hex(m.road); ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.fillRect(5, 0, 3, h); ctx.fillRect(w - 8, 0, 3, h);
        ctx.fillStyle = this.mapId === 'farm' || this.mapId === 'beach' ? 'rgba(255,240,210,0.28)' : 'rgba(248,250,252,0.85)';
        ctx.fillRect(w * 0.5 - 2.5, 24, 5, 52);
      }, 1, 68));

      this._intersectionTex = this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = hex(m.road); ctx.fillRect(0, 0, w, h);
        if (this.mapId !== 'farm' && this.mapId !== 'beach') {
          ctx.fillStyle = this.mapId === 'snow' ? 'rgba(180,210,235,0.35)' : 'rgba(176,92,76,0.34)';
          ctx.fillRect(2, 22, 18, 84); ctx.fillRect(w - 20, 22, 18, 84);
          ctx.fillRect(22, 2, 84, 18); ctx.fillRect(22, h - 20, 84, 18);
          ctx.fillStyle = 'rgba(245,247,250,0.9)';
          for (let s = 26; s <= 94; s += 18) {
            ctx.fillRect(4, s, 14, 9); ctx.fillRect(w - 18, s, 14, 9);
            ctx.fillRect(s, 4, 9, 14); ctx.fillRect(s, h - 18, 9, 14);
          }
        }
      }));

      if (this.mapId === 'farm') {
        this._fieldTex = this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
          ctx.fillStyle = '#7d5636'; ctx.fillRect(0, 0, w, h);
          for (let y = 0; y < h; y += 16) {
            ctx.fillStyle = '#68452a'; ctx.fillRect(0, y, w, 6);
            ctx.fillStyle = '#4e8a38';
            for (let x = 6; x < w; x += 16) { ctx.beginPath(); ctx.arc(x, y + 11, 3.5, 0, Math.PI * 2); ctx.fill(); }
          }
        }, 5, 5));
      } else if (this.mapId === 'beach') {
        this._waterTex = this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
          ctx.fillStyle = '#28a6d6'; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          for (let y = 12; y < h; y += 28) { ctx.fillRect(8, y, 42, 4); ctx.fillRect(68, y + 12, 46, 4); }
        }, 8, 16));
        this._woodPlankTex = this._regTex(makeCanvasTex(64, 64, (ctx, w, h) => {
          ctx.fillStyle = '#b88b5a'; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = 'rgba(60,35,15,0.2)';
          for (let y = 0; y < h; y += 8) ctx.fillRect(0, y, w, 2);
        }, 1, 28));
      } else if (this.mapId === 'snow') {
        this._iceTex = this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
          ctx.fillStyle = '#8ed2f0'; ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = 'rgba(255,255,255,0.38)'; ctx.lineWidth = 2;
          for (let i = 0; i < 16; i++) {
            ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, 14 + Math.random() * 24, 0, Math.PI * 1.3); ctx.stroke();
          }
        }, 3, 3));
      }

      this._houseMats = PALETTE_HOUSE.map((col, idx) => {
        const bg = hex(col);
        const tex = this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
          ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = 'rgba(255,255,255,0.38)'; ctx.fillRect(0, 62, w, 4);
          const xs = [20, 74], ys = [16, 76];
          for (let r = 0; r < 2; r++) {
            for (let c = 0; c < 2; c++) {
              const wx = xs[c], wy = ys[r];
              ctx.fillStyle = '#f8fafc'; ctx.fillRect(wx - 4, wy - 4, 42, 40);
              ctx.fillStyle = (r + c + idx) % 4 === 0 ? '#f6d88b' : '#4a6b8a';
              ctx.fillRect(wx, wy, 34, 32);
              ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(wx + 3, wy + 3, 12, 26);
              ctx.fillStyle = '#e2e8f0'; ctx.fillRect(wx - 6, wy + 33, 46, 5);
            }
          }
        }));
        return this._texMat(`house_m_${idx}`, tex);
      });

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
        }));
        return this._texMat(`tower_m_${idx}`, tex);
      });

      this._awningMats = ['#d95b5b', '#4b86d4', '#4da87d', '#e6a740'].map((col, idx) => {
        const tex = this._regTex(makeCanvasTex(64, 64, (ctx, w, h) => {
          for (let x = 0; x < w; x += 16) {
            ctx.fillStyle = (x / 16) % 2 === 0 ? col : '#f8fafc';
            ctx.fillRect(x, 0, 16, h);
          }
        }, 2, 1));
        return this._texMat(`awning_${idx}`, tex);
      });

      this._clockMat = this._texMat('clock_face', this._regTex(makeCanvasTex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = '#475569'; ctx.fillRect(0, 0, w, h);
        ctx.beginPath(); ctx.arc(64, 64, 54, 0, Math.PI * 2); ctx.fillStyle = '#fefce8'; ctx.fill();
        ctx.lineWidth = 6; ctx.strokeStyle = '#c98349'; ctx.stroke();
        ctx.strokeStyle = '#1e293b'; ctx.lineCap = 'round';
        ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(44, 46); ctx.stroke();
        ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(90, 44); ctx.stroke();
      })));

      const shTex = this._regTex(makeCanvasTex(64, 64, (ctx) => {
        const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
        g.addColorStop(0, 'rgba(15,23,42,0.34)');
        g.addColorStop(0.65, 'rgba(15,23,42,0.16)');
        g.addColorStop(1, 'rgba(15,23,42,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
      }, 1, 1, false));
      this._shadowMat = this._mat('soft_shadow', () => new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, opacity: 0.9 }));
      this._shadowGeo = this._geo('sh_q', () => { const p = new THREE.PlaneGeometry(1, 1); p.rotateX(-Math.PI * 0.5); return p; });
      this._instMat = this._mat('inst_vc_mat', () => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    }

    _setupAtmosphere() {
      const m = this.mapCfg;
      this.scene.background = new THREE.Color(m.sky);
      this.scene.fog = new THREE.Fog(m.fog, m.fogNear || 155, m.fogFar || 360);
      const hemi = new THREE.HemisphereLight(m.hemiSky || 0xaad6f5, m.hemiGround || 0x485244, 0.62);
      hemi.position.set(0, 120, 0);
      const sun = new THREE.DirectionalLight(m.sunColor || 0xfff0d4, m.sunIntensity || 0.96);
      sun.position.set(110, 155, 85);
      const fill = new THREE.DirectionalLight(0xa3c9eb, 0.22);
      fill.position.set(-90, 55, -80);
      this._lights.push(hemi, sun, fill);
      this.scene.add(hemi, sun, fill);
    }

    _buildPerimeter() {
      const S = this.worldSize, H = this.worldHalf, bThick = 4;
      const borderMat = this._lambert(this.mapId === 'beach' ? 0x8f7450 : (this.mapId === 'farm' ? 0x6e4e32 : 0x3b4252));
      const bLong = this._geo('border_h', () => new THREE.BoxGeometry(S + bThick * 2, 2.0, bThick));
      const bSide = this._geo('border_v', () => new THREE.BoxGeometry(bThick, 2.0, S));
      [-H - bThick * 0.5, H + bThick * 0.5].forEach((z) => { const bm = new THREE.Mesh(bLong, borderMat); bm.position.set(0, 0.8, z); this._envGroup.add(bm); });
      [-H - bThick * 0.5, H + bThick * 0.5].forEach((x) => { const bm = new THREE.Mesh(bSide, borderMat); bm.position.set(x, 0.8, 0); this._envGroup.add(bm); });
    }

    _buildLayout() {
      const S = this.worldSize;
      const ground = new THREE.Mesh(this._geo('ground', () => new THREE.PlaneGeometry(S + 140, S + 140)), this._texMat('ground_mat', this._groundTex));
      ground.rotation.x = -Math.PI * 0.5; ground.position.y = -0.04;
      this._envGroup.add(ground);
      this._buildPerimeter();

      const layout = this.theme.layout;
      if (layout === 'coastal') this._buildCoastalLayout();
      else if (layout === 'organic') this._buildOrganicFarmLayout();
      else if (layout === 'snow_grid') this._buildSnowGridLayout();
      else this._buildUrbanGridLayout();
    }

    _buildUrbanGridLayout() {
      const S = this.worldSize;
      const parkMat = this._texMat('park_pad_m', this._grassTex);
      const parkGeo = this._geo('park_pad_g', () => new THREE.PlaneGeometry(66, 66));
      const pathMat = this._lambert(this.mapCfg.sidewalk);
      const pathGeoX = this._geo('park_px', () => new THREE.PlaneGeometry(64, 5.5));
      const pathGeoZ = this._geo('park_pz', () => new THREE.PlaneGeometry(5.5, 64));

      for (let i = 0; i < PARK_CENTERS.length; i++) {
        const [px, pz] = PARK_CENTERS[i];
        const pad = new THREE.Mesh(parkGeo, parkMat); pad.rotation.x = -Math.PI * 0.5; pad.position.set(px, 0.015, pz); this._envGroup.add(pad);
        if (i < 8) {
          const p1 = new THREE.Mesh(pathGeoX, pathMat); p1.rotation.x = -Math.PI * 0.5; p1.position.set(px, 0.025, pz);
          const p2 = new THREE.Mesh(pathGeoZ, pathMat); p2.rotation.x = -Math.PI * 0.5; p2.position.set(px, 0.028, pz);
          this._envGroup.add(p1, p2);
        }
      }
      const warmPlazaMat = this._texMat('warm_plaza_m', this._plazaStoneTex);
      for (const [bx, bz] of PLAZA_BLOCKS) {
        const pad = new THREE.Mesh(parkGeo, warmPlazaMat); pad.rotation.x = -Math.PI * 0.5; pad.position.set(bx, 0.014, bz); this._envGroup.add(pad);
      }
      this._buildRoadGrid(S, false);
      const plazaTex = this._regTex(this._sidewalkTex.clone()); plazaTex.needsUpdate = true; plazaTex.repeat.set(8, 8);
      const plazaPad = new THREE.Mesh(this._geo('plaza_pad', () => new THREE.PlaneGeometry(70, 70)), this._texMat('plaza_mat', plazaTex));
      plazaPad.rotation.x = -Math.PI * 0.5; plazaPad.position.set(0, 0.04, 0);
      const plazaRing = new THREE.Mesh(this._geo('plaza_ring', () => new THREE.RingGeometry(15, 22, 28)), parkMat);
      plazaRing.rotation.x = -Math.PI * 0.5; plazaRing.position.set(0, 0.055, 0);
      this._envGroup.add(plazaPad, plazaRing);
    }

    _buildSnowGridLayout() {
      const S = this.worldSize;
      this._buildRoadGrid(S, true);
      const rink = new THREE.Mesh(this._geo('ice_rink', () => new THREE.CircleGeometry(64, 36)), this._texMat('ice_mat', this._iceTex));
      rink.rotation.x = -Math.PI * 0.5; rink.position.set(0, 0.072, 0);
      const rinkBorder = new THREE.Mesh(this._geo('ice_brd', () => new THREE.RingGeometry(63.2, 66.2, 36)), this._lambert(0x8c5a32));
      rinkBorder.rotation.x = -Math.PI * 0.5; rinkBorder.position.set(0, 0.078, 0);
      this._envGroup.add(rink, rinkBorder);
    }

    _buildRoadGrid(S, skipCenter) {
      const swMatX = this._texMat('sw_mx', this._regTex(this._sidewalkTex.clone())); swMatX.map.needsUpdate = true; swMatX.map.repeat.set(96, 2);
      const swMatZ = this._texMat('sw_mz', this._regTex(this._sidewalkTex.clone())); swMatZ.map.needsUpdate = true; swMatZ.map.repeat.set(2, 96);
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
          if (skipCenter && Math.hypot(rx, rz) < 66) continue;
          const sq = new THREE.Mesh(intGeo, intMat); sq.rotation.x = -Math.PI * 0.5; sq.position.set(rx, 0.068, rz); this._envGroup.add(sq);
        }
      }
    }

    _buildCoastalLayout() {
      const S = this.worldSize;
      const ocean = new THREE.Mesh(this._geo('ocean_p', () => new THREE.PlaneGeometry(160, S)), this._texMat('ocean_m', this._waterTex));
      ocean.rotation.x = -Math.PI * 0.5; ocean.position.set(BEACH_WATER_X + 78, 0.03, 0);
      const foam = new THREE.Mesh(this._geo('foam_p', () => new THREE.PlaneGeometry(7, S)), this._lambert(0xeef9ff));
      foam.rotation.x = -Math.PI * 0.5; foam.position.set(BEACH_WATER_X, 0.045, 0);
      const bwMat = this._texMat('bw_m', this._woodPlankTex);
      const boardwalk = new THREE.Mesh(this._geo('bw_g', () => new THREE.PlaneGeometry(11, S)), bwMat);
      boardwalk.rotation.x = -Math.PI * 0.5; boardwalk.position.set(212, 0.06, 0);
      const pierGeo = this._geo('pier_g', () => new THREE.PlaneGeometry(92, 10));
      [-140, 0, 140].forEach((pz) => {
        const pier = new THREE.Mesh(pierGeo, bwMat); pier.rotation.x = -Math.PI * 0.5; pier.position.set(262, 0.065, pz); this._envGroup.add(pier);
      });
      const rdMatX = this._texMat('rd_mx', this._roadTex), rdMatZ = this._texMat('rd_mz', this._roadTexV);
      const rdGeoX = this._geo('bch_rx', () => new THREE.PlaneGeometry(526, 8.2));
      const rdGeoZ = this._geo('bch_rz', () => new THREE.PlaneGeometry(8.2, S));
      BEACH_ROADS_X.forEach((rz) => { const r = new THREE.Mesh(rdGeoX, rdMatX); r.rotation.x = -Math.PI * 0.5; r.position.set(-55, 0.048, rz); this._envGroup.add(r); });
      BEACH_ROADS_Z.forEach((rx) => { const r = new THREE.Mesh(rdGeoZ, rdMatZ); r.rotation.x = -Math.PI * 0.5; r.position.set(rx, 0.052, 0); this._envGroup.add(r); });
      this._envGroup.add(ocean, foam, boardwalk);
    }

    _buildOrganicFarmLayout() {
      const S = this.worldSize;
      const fieldMat = this._texMat('field_m', this._fieldTex);
      const fieldGeo = this._geo('field_g', () => new THREE.PlaneGeometry(88, 88));
      for (const [fx, fz] of FARM_FIELDS) {
        const f = new THREE.Mesh(fieldGeo, fieldMat); f.rotation.x = -Math.PI * 0.5; f.position.set(fx, 0.02, fz); this._envGroup.add(f);
      }
      const rdMatX = this._texMat('rd_mx', this._roadTex), rdMatZ = this._texMat('rd_mz', this._roadTexV);
      const rdGeoX = this._geo('frm_rx', () => new THREE.PlaneGeometry(S, 7.8));
      const rdGeoZ = this._geo('frm_rz', () => new THREE.PlaneGeometry(7.8, S));
      FARM_ROADS.forEach((pos) => {
        const rx = new THREE.Mesh(rdGeoX, rdMatX); rx.rotation.x = -Math.PI * 0.5; rx.position.set(0, 0.045, pos); this._envGroup.add(rx);
        const rz = new THREE.Mesh(rdGeoZ, rdMatZ); rz.rotation.x = -Math.PI * 0.5; rz.position.set(pos, 0.048, 0); this._envGroup.add(rz);
      });
      const yard = new THREE.Mesh(this._geo('frm_yd', () => new THREE.CircleGeometry(42, 24)), this._lambert(0xc4a882));
      yard.rotation.x = -Math.PI * 0.5; yard.position.set(0, 0.055, 0);
      this._envGroup.add(yard);
    }

    // ---- Instanced Multi-Part Merged Geometries (1 draw call per thousands of Tier 1/2 props!) ----
    _getInstancedGeo(type) {
      return this._geo(`inst_${type}`, () => {
        if (type === 'cone') {
          return mergeGeos([
            { geo: new THREE.BoxGeometry(0.9, 0.14, 0.9), color: 0x334155, y: 0.07 },
            { geo: new THREE.CylinderGeometry(0.1, 0.36, 1.05, 7), color: 0xf06520, y: 0.62 },
            { geo: new THREE.CylinderGeometry(0.19, 0.27, 0.22, 7), color: 0xf8fafc, y: 0.7 }
          ]);
        }
        if (type === 'pedestrian') {
          return mergeGeos([
            { geo: new THREE.CylinderGeometry(0.18, 0.16, 0.62, 6), color: 0x334155, y: 0.31 },
            { geo: new THREE.CylinderGeometry(0.28, 0.24, 0.68, 7), color: 0xffffff, y: 0.94 },
            { geo: new THREE.SphereGeometry(0.26, 7, 5), color: 0xf5cca8, y: 1.48 }
          ]);
        }
        if (type === 'flower') {
          return mergeGeos([
            { geo: new THREE.CylinderGeometry(0.48, 0.34, 0.52, 7), color: 0xc45a3b, y: 0.26 },
            { geo: new THREE.IcosahedronGeometry(0.46, 0), color: 0x3d9140, y: 0.72 },
            { geo: new THREE.IcosahedronGeometry(0.36, 0), color: 0xffffff, y: 1.08 }
          ]);
        }
        if (type === 'trashcan') {
          return mergeGeos([
            { geo: new THREE.CylinderGeometry(0.44, 0.38, 1.05, 7), color: 0x28824e, y: 0.52 },
            { geo: new THREE.CylinderGeometry(0.47, 0.47, 0.18, 7), color: 0x475569, y: 1.1 }
          ]);
        }
        if (type === 'hydrant') {
          return mergeGeos([
            { geo: new THREE.CylinderGeometry(0.26, 0.34, 0.9, 7), color: 0xd63636, y: 0.45 },
            { geo: new THREE.BoxGeometry(0.7, 0.18, 0.18), color: 0xe2e8f0, y: 0.68 },
            { geo: new THREE.SphereGeometry(0.26, 6, 5), color: 0xd63636, y: 0.92 }
          ]);
        }
        if (type === 'bollard') {
          return mergeGeos([
            { geo: new THREE.CylinderGeometry(0.22, 0.26, 0.95, 7), color: 0x334155, y: 0.48 },
            { geo: new THREE.CylinderGeometry(0.24, 0.24, 0.24, 7), color: 0xfacc15, y: 0.72 }
          ]);
        }
        if (type === 'crate') {
          return mergeGeos([
            { geo: new THREE.BoxGeometry(1.05, 0.95, 1.05), color: 0xffffff, y: 0.48 },
            { geo: new THREE.BoxGeometry(1.1, 0.16, 1.1), color: 0x7c4f2b, y: 0.85 }
          ]);
        }
        if (type === 'bench') {
          return mergeGeos([
            { geo: new THREE.BoxGeometry(2.2, 0.14, 0.68), color: 0xc47533, y: 0.54 },
            { geo: new THREE.BoxGeometry(2.2, 0.46, 0.12), color: 0xb06327, y: 0.88, z: -0.28, rx: -0.18 },
            { geo: new THREE.BoxGeometry(0.16, 0.56, 0.68), color: 0x334155, x: -0.9, y: 0.28 },
            { geo: new THREE.BoxGeometry(0.16, 0.56, 0.68), color: 0x334155, x: 0.9, y: 0.28 }
          ]);
        }
        if (type === 'bush') {
          return mergeGeos([
            { geo: new THREE.IcosahedronGeometry(1.05, 0), color: 0x3b8a3e, y: 0.88 },
            { geo: new THREE.IcosahedronGeometry(0.76, 0), color: 0x4ea349, x: 0.72, y: 0.66, z: 0.18 },
            { geo: new THREE.IcosahedronGeometry(0.74, 0), color: 0x2f7535, x: -0.68, y: 0.64, z: -0.16 }
          ]);
        }
        if (type === 'scooter') {
          return mergeGeos([
            { geo: new THREE.BoxGeometry(0.62, 0.5, 1.6), color: 0xffffff, y: 0.58 },
            { geo: new THREE.CylinderGeometry(0.32, 0.32, 0.22, 7), color: 0x222938, y: 0.32, z: 0.68, rz: Math.PI * 0.5 },
            { geo: new THREE.CylinderGeometry(0.32, 0.32, 0.22, 7), color: 0x222938, y: 0.32, z: -0.64, rz: Math.PI * 0.5 },
            { geo: new THREE.CylinderGeometry(0.08, 0.1, 1.0, 5), color: 0x334155, y: 0.96, z: 0.58, rx: -0.2 }
          ]);
        }
        // Beach instanced archetypes
        if (type === 'starfish') {
          return mergeGeos([{ geo: new THREE.CylinderGeometry(0.62, 0.7, 0.22, 5), color: 0xffffff, y: 0.12 }]);
        }
        if (type === 'lifebuoy') {
          return mergeGeos([
            { geo: new THREE.TorusGeometry(0.58, 0.19, 5, 10), color: 0xe03131, y: 0.2, rx: Math.PI * 0.5 },
            { geo: new THREE.BoxGeometry(1.4, 0.22, 0.3), color: 0xf8fafc, y: 0.2 }
          ]);
        }
        if (type === 'beach_ball') {
          return mergeGeos([
            { geo: new THREE.SphereGeometry(0.56, 8, 6), color: 0xffffff, y: 0.56 },
            { geo: new THREE.CylinderGeometry(0.58, 0.58, 0.22, 8), color: 0xf8fafc, y: 0.56 }
          ]);
        }
        if (type === 'seashell') {
          return mergeGeos([{ geo: new THREE.ConeGeometry(0.52, 0.42, 6), color: 0xffffff, y: 0.22 }]);
        }
        if (type === 'sunbed') {
          return mergeGeos([
            { geo: new THREE.BoxGeometry(1.05, 0.24, 2.25), color: 0xb8864b, y: 0.24 },
            { geo: new THREE.BoxGeometry(0.92, 0.12, 1.95), color: 0xffffff, y: 0.4 }
          ]);
        }
        if (type === 'beach_umbrella') {
          return mergeGeos([
            { geo: new THREE.CylinderGeometry(0.08, 0.1, 2.1, 5), color: 0xe2e8f0, y: 1.05 },
            { geo: new THREE.ConeGeometry(1.42, 0.58, 7), color: 0xffffff, y: 2.2 }
          ]);
        }
        if (type === 'cooler') {
          return mergeGeos([
            { geo: new THREE.BoxGeometry(1.18, 0.82, 0.78), color: 0xffffff, y: 0.41 },
            { geo: new THREE.BoxGeometry(1.25, 0.16, 0.85), color: 0xf8fafc, y: 0.88 }
          ]);
        }
        if (type === 'surfboard') {
          return mergeGeos([
            { geo: new THREE.BoxGeometry(0.62, 2.3, 0.14), color: 0xffffff, y: 1.15, rx: -0.14 },
            { geo: new THREE.BoxGeometry(0.2, 2.2, 0.16), color: 0xf8fafc, y: 1.15, rx: -0.14 }
          ]);
        }
        // Farm instanced archetypes
        if (type === 'pumpkin') {
          return mergeGeos([
            { geo: new THREE.SphereGeometry(0.56, 7, 5), color: 0xe86c1c, y: 0.46, sx: 1.15, sy: 0.82, sz: 1.15 },
            { geo: new THREE.CylinderGeometry(0.08, 0.14, 0.3, 5), color: 0x3b7a33, y: 0.92 }
          ]);
        }
        if (type === 'chicken') {
          return mergeGeos([
            { geo: new THREE.SphereGeometry(0.42, 6, 5), color: 0xf8fafc, y: 0.48 },
            { geo: new THREE.SphereGeometry(0.24, 6, 5), color: 0xf8fafc, y: 0.86, z: 0.32 },
            { geo: new THREE.BoxGeometry(0.12, 0.18, 0.22), color: 0xe03131, y: 1.08, z: 0.32 }
          ]);
        }
        if (type === 'sheep') {
          return mergeGeos([
            { geo: new THREE.IcosahedronGeometry(0.72, 0), color: 0xf4f1ea, y: 0.88 },
            { geo: new THREE.BoxGeometry(0.42, 0.4, 0.48), color: 0x2d3748, y: 1.0, z: 0.68 },
            { geo: new THREE.BoxGeometry(0.6, 0.48, 0.8), color: 0x2d3748, y: 0.24 }
          ]);
        }
        if (type === 'wood_post') {
          return mergeGeos([{ geo: new THREE.CylinderGeometry(0.2, 0.24, 1.3, 6), color: 0x7c4f2b, y: 0.65 }]);
        }
        if (type === 'sunflower') {
          return mergeGeos([
            { geo: new THREE.CylinderGeometry(0.1, 0.12, 1.35, 5), color: 0x3b8a3e, y: 0.68 },
            { geo: new THREE.CylinderGeometry(0.46, 0.46, 0.14, 7), color: 0xf5c420, y: 1.4, rx: Math.PI * 0.4 },
            { geo: new THREE.CylinderGeometry(0.24, 0.24, 0.18, 7), color: 0x5c3a1e, y: 1.4, rx: Math.PI * 0.4 }
          ]);
        }
        if (type === 'hay_bale') {
          return mergeGeos([{ geo: new THREE.CylinderGeometry(1.08, 1.08, 1.65, 8), color: 0xd9a83c, y: 1.08, rz: Math.PI * 0.5 }]);
        }
        if (type === 'melon') {
          return mergeGeos([
            { geo: new THREE.SphereGeometry(0.55, 7, 5), color: 0x2b7a3d, y: 0.46, sx: 1.2, sy: 0.9, sz: 0.95 },
            { geo: new THREE.CylinderGeometry(0.06, 0.08, 0.22, 5), color: 0x65a30d, y: 0.92 }
          ]);
        }
        // Snow instanced archetypes
        if (type === 'snowman') {
          return mergeGeos([
            { geo: new THREE.SphereGeometry(0.58, 7, 5), color: 0xf8fafc, y: 0.52 },
            { geo: new THREE.SphereGeometry(0.4, 7, 5), color: 0xf8fafc, y: 1.3 },
            { geo: new THREE.ConeGeometry(0.1, 0.42, 5), color: 0xf97316, y: 1.3, z: 0.44, rx: Math.PI * 0.5 },
            { geo: new THREE.CylinderGeometry(0.26, 0.34, 0.44, 6), color: 0x1e293b, y: 1.78 }
          ]);
        }
        if (type === 'gift_box') {
          return mergeGeos([
            { geo: new THREE.BoxGeometry(0.98, 0.9, 0.98), color: 0xffffff, y: 0.45 },
            { geo: new THREE.BoxGeometry(1.04, 0.94, 0.22), color: 0xfacc15, y: 0.47 }
          ]);
        }
        if (type === 'candy_cane') {
          return mergeGeos([
            { geo: new THREE.CylinderGeometry(0.15, 0.15, 1.45, 6), color: 0xf8fafc, y: 0.72 },
            { geo: new THREE.TorusGeometry(0.3, 0.14, 5, 7, Math.PI), color: 0xe03131, x: 0.3, y: 1.45 }
          ]);
        }
        if (type === 'snowball') {
          return mergeGeos([
            { geo: new THREE.SphereGeometry(0.44, 6, 5), color: 0xf4f8fc, y: 0.4 },
            { geo: new THREE.SphereGeometry(0.32, 6, 5), color: 0xe8f1fa, x: 0.42, y: 0.28, z: 0.18 }
          ]);
        }
        if (type === 'sapling') {
          return mergeGeos([
            { geo: new THREE.CylinderGeometry(0.18, 0.24, 0.9, 5), color: 0x6e472b, y: 0.45 },
            { geo: new THREE.ConeGeometry(1.05, 1.7, 6), color: 0x285e43, y: 1.5 },
            { geo: new THREE.ConeGeometry(0.65, 0.9, 6), color: 0xf4f8fc, y: 2.15 }
          ]);
        }
        if (type === 'sled') {
          return mergeGeos([
            { geo: new THREE.BoxGeometry(1.05, 0.16, 2.05), color: 0xb85a32, y: 0.38 },
            { geo: new THREE.BoxGeometry(1.15, 0.2, 2.15), color: 0x334155, y: 0.16 }
          ]);
        }
        // snow_lantern
        return mergeGeos([
          { geo: new THREE.CylinderGeometry(0.38, 0.48, 1.3, 6), color: 0x94a3b8, y: 0.65 },
          { geo: new THREE.BoxGeometry(0.6, 0.6, 0.6), color: 0xfef08a, y: 1.55 },
          { geo: new THREE.ConeGeometry(0.68, 0.42, 6), color: 0xf1f5f9, y: 2.05 }
        ]);
      });
    }

    // ---- Hero Tier 3-5 THREE.Group Prop Models ----
    _createHeroMesh(type, radius, height) {
      const g = new THREE.Group();
      const sh = new THREE.Mesh(this._shadowGeo, this._shadowMat);
      const sc = radius * 2.1;
      sh.scale.set(sc, 1, sc); sh.position.y = 0.088; g.add(sh);

      if (type === 'car') {
        const paintM = this._lambert(pick(PALETTE_CAR)), glassM = this._lambert(0x284766), tireM = this._lambert(0x1e2430);
        const bodyGeo = this._geo('car_prof', () => {
          const s = new THREE.Shape();
          s.moveTo(-2.15, 0.35); s.lineTo(2.15, 0.35); s.lineTo(2.22, 0.72); s.lineTo(2.05, 1.04); s.lineTo(1.12, 1.15);
          s.lineTo(0.62, 1.88); s.lineTo(-0.95, 1.88); s.lineTo(-1.55, 1.16); s.lineTo(-2.12, 1.06); s.lineTo(-2.22, 0.7); s.closePath();
          const eg = new THREE.ExtrudeGeometry(s, { depth: 1.94, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.1, bevelSegments: 2 });
          eg.translate(0, 0, -0.97); eg.rotateY(-Math.PI * 0.5); return eg;
        });
        const glassGeo = this._geo('car_gls', () => {
          const s = new THREE.Shape();
          s.moveTo(1.24, 1.18); s.lineTo(0.68, 1.88); s.lineTo(-1.02, 1.88); s.lineTo(-1.66, 1.18); s.closePath();
          const eg = new THREE.ExtrudeGeometry(s, { depth: 2.14, bevelEnabled: false });
          eg.translate(0, 0, -1.07); eg.rotateY(-Math.PI * 0.5); return eg;
        });
        const roofCap = new THREE.Mesh(this._geo('car_rc', () => new THREE.BoxGeometry(1.76, 0.14, 1.48)), paintM); roofCap.position.set(0, 1.94, -0.16);
        const hl = new THREE.Mesh(this._geo('car_hl', () => new THREE.BoxGeometry(1.75, 0.24, 0.14)), this._lambert(0xfef9c3, false, 0xfef08a, 0.55)); hl.position.set(0, 0.78, 2.28);
        const tl = new THREE.Mesh(this._geo('car_tl', () => new THREE.BoxGeometry(1.75, 0.22, 0.14)), this._lambert(0xdc2626, false, 0xdc2626, 0.45)); tl.position.set(0, 0.78, -2.26);
        const axGeo = this._geo('car_ax', () => new THREE.CylinderGeometry(0.46, 0.46, 2.58, 10));
        const ax1 = new THREE.Mesh(axGeo, tireM); ax1.rotation.z = Math.PI * 0.5; ax1.position.set(0, 0.46, 1.38);
        const ax2 = ax1.clone(); ax2.position.z = -1.35;
        g.add(new THREE.Mesh(bodyGeo, paintM), new THREE.Mesh(glassGeo, glassM), roofCap, hl, tl, ax1, ax2);
      } else if (type === 'truck' || type === 'snowplow') {
        const isPlow = type === 'snowplow';
        const cabM = this._lambert(isPlow ? 0xf59f00 : pick([0xd9534f, 0x4b86d4, 0xe89b3c, 0x4da87d]));
        const glassM = this._lambert(0x284766), cargoM = this._lambert(isPlow ? 0xe05a2b : pick([0xf1f5f9, 0xf7e8c4, 0xdbeafe])), tireM = this._lambert(0x1e2430);
        const cab = new THREE.Mesh(this._geo('trk_cb', () => new THREE.BoxGeometry(2.65, 2.05, 2.1)), cabM); cab.position.set(0, 1.52, 2.05);
        const wind = new THREE.Mesh(this._geo('trk_wn', () => new THREE.BoxGeometry(2.38, 0.85, 0.14)), glassM); wind.position.set(0, 1.92, 3.12);
        const cargo = new THREE.Mesh(this._geo('trk_cg', () => new THREE.BoxGeometry(2.85, 2.4, 4.4)), cargoM); cargo.position.set(0, 1.78, -1.18);
        const axGeo = this._geo('trk_ax', () => new THREE.CylinderGeometry(0.56, 0.56, 3.05, 10));
        const ax1 = new THREE.Mesh(axGeo, tireM); ax1.rotation.z = Math.PI * 0.5; ax1.position.set(0, 0.56, 2.05);
        const ax2 = ax1.clone(); ax2.position.z = -1.95;
        g.add(cab, wind, cargo, ax1, ax2);
        if (isPlow) {
          const blade = new THREE.Mesh(this._geo('plw_bl', () => new THREE.BoxGeometry(3.4, 1.15, 0.35)), this._lambert(0xfacc15));
          blade.rotation.y = 0.22; blade.position.set(0, 0.72, 3.6); g.add(blade);
        }
      } else if (type === 'bus') {
        const body = new THREE.Mesh(this._geo('bus_bd', () => new THREE.BoxGeometry(3.05, 2.85, 9.2)), this._lambert(pick([0xebb144, 0xd9534f, 0x4b86d4, 0x4da87d]))); body.position.y = 1.96;
        const wins = new THREE.Mesh(this._geo('bus_wn', () => new THREE.BoxGeometry(3.12, 1.05, 8.2)), this._lambert(0x3a5570)); wins.position.set(0, 2.45, 0.1);
        const roofCap = new THREE.Mesh(this._geo('bus_rc', () => new THREE.BoxGeometry(2.6, 0.35, 7.6)), this._lambert(0xf1f5f9)); roofCap.position.set(0, 3.52, -0.2);
        const axGeo = this._geo('bus_ax', () => new THREE.CylinderGeometry(0.58, 0.58, 3.24, 10));
        const ax1 = new THREE.Mesh(axGeo, this._lambert(0x222938)); ax1.rotation.z = Math.PI * 0.5; ax1.position.set(0, 0.58, 2.9);
        const ax2 = ax1.clone(); ax2.position.z = -2.9;
        g.add(body, wins, roofCap, ax1, ax2);
      } else if (type === 'tree' || type === 'apple_tree') {
        const barkM = this._lambert(0x7c4f2b), pal = this.mapId === 'industrial' ? PALETTE_TREE_IND : PALETTE_TREE;
        const isPine = this.mapId === 'park' && type === 'tree' && Math.random() < 0.45;
        const trunk = new THREE.Mesh(this._geo('tr_tk', () => new THREE.CylinderGeometry(0.42, 0.68, 3.4, 6)), barkM); trunk.position.y = 1.7;
        const m1 = this._lambert(pick(pal), true), m2 = this._lambert(pick(pal), true);
        if (isPine) {
          const c1 = new THREE.Mesh(this._geo('tr_p1', () => new THREE.ConeGeometry(2.7, 4.0, 7)), m1); c1.position.y = 4.4;
          const c2 = new THREE.Mesh(this._geo('tr_p2', () => new THREE.ConeGeometry(2.0, 3.4, 7)), m2); c2.position.y = 6.4;
          g.add(trunk, c1, c2);
        } else {
          const f1 = new THREE.Mesh(this._geo('tr_f1', () => new THREE.IcosahedronGeometry(2.45, 1)), m1); f1.position.set(0, 4.95, 0);
          const f2 = new THREE.Mesh(this._geo('tr_f2', () => new THREE.IcosahedronGeometry(1.75, 0)), m2); f2.position.set(-1.3, 4.15, 0.5);
          const f3 = new THREE.Mesh(this._geo('tr_f2', () => new THREE.IcosahedronGeometry(1.75, 0)), m1); f3.position.set(1.25, 4.2, -0.45);
          g.add(trunk, f1, f2, f3);
          if (type === 'apple_tree') {
            const apM = this._lambert(0xe03131), apG = this._geo('ap_g', () => new THREE.SphereGeometry(0.28, 6, 5));
            [[-1.2, 5.1, 1.4], [1.4, 4.8, 1.1], [0.2, 5.8, -1.6]].forEach(([ax, ay, az]) => { const a = new THREE.Mesh(apG, apM); a.position.set(ax, ay, az); g.add(a); });
          }
        }
      } else if (type === 'kiosk' || type === 'icecream_stall' || type === 'cocoa_stall') {
        const baseCol = type === 'icecream_stall' ? 0xfbcfe8 : (type === 'cocoa_stall' ? 0x8c5a32 : 0xf5e6c8);
        const base = new THREE.Mesh(this._geo('ksk_bs', () => new THREE.BoxGeometry(4.0, 1.65, 3.0)), this._lambert(baseCol)); base.position.y = 0.82;
        const win = new THREE.Mesh(this._geo('ksk_wn', () => new THREE.BoxGeometry(3.7, 1.4, 2.75)), this._lambert(type === 'cocoa_stall' ? 0xf6c86e : 0x3a5570)); win.position.y = 2.25;
        const awning = new THREE.Mesh(this._geo('ksk_aw', () => new THREE.BoxGeometry(4.5, 0.44, 3.7)), type === 'cocoa_stall' ? this._lambert(0xf1f5f9) : pick(this._awningMats));
        awning.rotation.x = 0.14; awning.position.set(0, 3.22, 0.18);
        g.add(base, win, awning);
      } else if (type === 'fountain') {
        const stoneM = this._lambert(0xe2e6ec), waterM = this._lambert(0x5ec2eb, false, 0x38bdf8, 0.2);
        const basin = new THREE.Mesh(this._geo('fnt_bs', () => new THREE.CylinderGeometry(3.8, 4.2, 1.05, 8)), stoneM); basin.position.y = 0.52;
        const water = new THREE.Mesh(this._geo('fnt_wt', () => new THREE.CylinderGeometry(3.3, 3.3, 0.85, 8)), waterM); water.position.y = 0.68;
        const bowl = new THREE.Mesh(this._geo('fnt_bw', () => new THREE.CylinderGeometry(1.75, 0.75, 1.8, 8)), stoneM); bowl.position.y = 1.95;
        const jet = new THREE.Mesh(this._geo('fnt_jt', () => new THREE.SphereGeometry(0.82, 8, 6)), this._lambert(0xb8e6fa, false, 0x7dd3fc, 0.25)); jet.position.y = 3.25;
        g.add(basin, water, bowl, jet);
      } else if (type === 'house') {
        const floors = randInt(2, 3), h = floors * 3.1, w = Math.round(radius * 1.45), d = Math.round(radius * 1.25);
        const wall = new THREE.Mesh(this._geo(`hs_${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d)), pick(this._houseMats)); wall.position.y = h * 0.5;
        const eaves = new THREE.Mesh(this._geo(`hse_${w}_${d}`, () => new THREE.BoxGeometry(w + 0.8, 0.5, d + 0.8)), this._lambert(0xf1f5f9)); eaves.position.y = h + 0.25;
        const roof = new THREE.Mesh(this._geo(`hsr_${w}_${d}`, () => new THREE.ConeGeometry(Math.max(w, d) * 0.84, 3.6, 4)), this._lambert(pick(PALETTE_ROOF)));
        roof.rotation.y = Math.PI * 0.25; roof.position.y = h + 2.2;
        const door = new THREE.Mesh(this._geo('hs_dr', () => new THREE.BoxGeometry(1.6, 2.45, 0.24)), this._lambert(0x824c28)); door.position.set(0, 1.22, d * 0.5 + 0.08);
        g.add(wall, eaves, roof, door);
      } else if (type === 'store') {
        const w = Math.round(radius * 1.6), h = 6.6, d = Math.round(radius * 1.3);
        const body = new THREE.Mesh(this._geo(`st_${w}_${d}`, () => new THREE.BoxGeometry(w, h, d)), pick(this._houseMats)); body.position.y = h * 0.5;
        const parapet = new THREE.Mesh(this._geo(`str_${w}_${d}`, () => new THREE.BoxGeometry(w + 0.5, 0.9, d + 0.5)), this._lambert(pick(PALETTE_ROOF))); parapet.position.y = h + 0.45;
        const awning = new THREE.Mesh(this._geo(`sta_${w}`, () => new THREE.BoxGeometry(w + 0.3, 0.46, 1.85)), pick(this._awningMats)); awning.rotation.x = 0.22; awning.position.set(0, 3.3, d * 0.5 + 0.8);
        const glass = new THREE.Mesh(this._geo(`stg_${w}`, () => new THREE.BoxGeometry(w * 0.8, 2.6, 0.22)), this._lambert(0x3a648a)); glass.position.set(0, 1.45, d * 0.5 + 0.06);
        g.add(body, parapet, awning, glass);
      } else if (type === 'warehouse') {
        const w = Math.round(radius * 1.65), h = 6.8, d = Math.round(radius * 1.35);
        const body = new THREE.Mesh(this._geo(`wh_${w}_${d}`, () => new THREE.BoxGeometry(w, h, d)), this._lambert(pick([0xc4cad4, 0xd4c4b0, 0xb8c4cc]))); body.position.y = h * 0.5;
        const roof = new THREE.Mesh(this._geo(`whr_${w}_${d}`, () => new THREE.CylinderGeometry(0.2, Math.max(w, d) * 0.8, 2.6, 4)), this._lambert(pick([0x5a687a, 0x9c5544, 0x4d736e])));
        roof.rotation.y = Math.PI * 0.25; roof.position.y = h + 1.3;
        const d1 = new THREE.Mesh(this._geo('wh_dr', () => new THREE.BoxGeometry(3.0, 3.5, 0.22)), this._lambert(0x3b4454)); d1.position.set(0, 1.85, d * 0.5 + 0.06);
        g.add(body, roof, d1);
      } else if (type === 'skyscraper') {
        const w = Math.round(radius * 1.3), h = Math.round(height), mat = pick(this._towerMats);
        const shaftH = Math.round(h * 0.72), topW = Math.round(w * 0.74), topH = Math.round(h * 0.28);
        const shaft = new THREE.Mesh(this._geo(`sks_${w}_${shaftH}`, () => new THREE.BoxGeometry(w, shaftH, w)), mat); shaft.position.y = shaftH * 0.5;
        const topTier = new THREE.Mesh(this._geo(`skt_${topW}_${topH}`, () => new THREE.BoxGeometry(topW, topH, topW)), mat); topTier.position.y = shaftH + topH * 0.5;
        const parapet = new THREE.Mesh(this._geo(`skp_${topW}`, () => new THREE.BoxGeometry(topW + 0.8, 1.1, topW + 0.8)), this._lambert(pick([0x4f6d8a, 0x5c7a78, 0x6b607a, 0x8a5b52]))); parapet.position.y = shaftH + topH + 0.5;
        const spire = new THREE.Mesh(this._geo('sky_sp', () => new THREE.CylinderGeometry(0.16, 0.45, 5.5, 6)), this._lambert(0xe2e8f0)); spire.position.y = shaftH + topH + 3.6;
        g.add(shaft, topTier, parapet, spire);
      } else if (type === 'clock_tower') {
        const w = 9.4, h = Math.round(height);
        const shaft = new THREE.Mesh(this._geo('clk_sh', () => new THREE.BoxGeometry(w, h, w)), this._lambert(0xf0e1c4)); shaft.position.y = h * 0.5;
        const cornice = new THREE.Mesh(this._geo('clk_cn', () => new THREE.BoxGeometry(w + 1.4, 1.2, w + 1.4)), this._lambert(0x9c6244)); cornice.position.y = h + 0.4;
        const dialG = this._geo('clk_dl', () => new THREE.PlaneGeometry(4.8, 4.8)), dy = h - 3.6;
        [[0, w * 0.5 + 0.08, 0], [0, -w * 0.5 - 0.08, Math.PI], [w * 0.5 + 0.08, 0, Math.PI * 0.5], [-w * 0.5 - 0.08, 0, -Math.PI * 0.5]].forEach(([dx, dz, ry]) => {
          const d = new THREE.Mesh(dialG, this._clockMat); d.position.set(dx, dy, dz); d.rotation.y = ry; g.add(d);
        });
        const spire = new THREE.Mesh(this._geo('clk_sp', () => new THREE.ConeGeometry(w * 0.8, 8.8, 4)), this._lambert(0x4c8a80)); spire.rotation.y = Math.PI * 0.25; spire.position.y = h + 5.2;
        g.add(shaft, cornice, spire);
      } else if (type === 'monument') {
        const marbleM = this._lambert(0xebeef2), goldM = this._lambert(0xe6a83c);
        const base = new THREE.Mesh(this._geo('mon_s1', () => new THREE.CylinderGeometry(7.2, 8.6, 2.4, 8)), marbleM); base.position.y = 1.2;
        const pillarG = this._geo('mon_pl', () => new THREE.BoxGeometry(2.6, 10.5, 3.2));
        const pL = new THREE.Mesh(pillarG, marbleM); pL.position.set(-3.2, 7.6, 0);
        const pR = new THREE.Mesh(pillarG, marbleM); pR.position.set(3.2, 7.6, 0);
        const lintel = new THREE.Mesh(this._geo('mon_ln', () => new THREE.BoxGeometry(10.2, 2.8, 3.8)), marbleM); lintel.position.y = 13.8;
        const obelisk = new THREE.Mesh(this._geo('mon_ob', () => new THREE.CylinderGeometry(0.9, 2.2, 8.8, 4)), goldM); obelisk.rotation.y = Math.PI * 0.25; obelisk.position.y = 19.6;
        g.add(base, pL, pR, lintel, obelisk);
      } else if (type === 'palm_tree') {
        const barkM = this._lambert(0x8c6239), leafM = this._lambert(pick([0x3b9e49, 0x4fb353, 0x2e8540]), true);
        const t1 = new THREE.Mesh(this._geo('plm_t1', () => new THREE.CylinderGeometry(0.32, 0.52, 3.2, 6)), barkM); t1.rotation.z = 0.16; t1.position.set(-0.2, 1.55, 0);
        const t2 = new THREE.Mesh(this._geo('plm_t2', () => new THREE.CylinderGeometry(0.24, 0.34, 3.1, 6)), barkM); t2.rotation.z = -0.18; t2.position.set(-0.15, 4.4, 0);
        const frondG = this._geo('plm_fr', () => new THREE.ConeGeometry(0.85, 3.4, 4));
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          const fr = new THREE.Mesh(frondG, leafM); fr.position.set(Math.cos(a) * 1.45, 5.85, Math.sin(a) * 1.45);
          fr.rotation.z = -Math.cos(a) * 1.15; fr.rotation.x = Math.sin(a) * 1.15; g.add(fr);
        }
        g.add(t1, t2);
      } else if (type === 'speedboat') {
        const hull = new THREE.Mesh(this._geo('bt_hl', () => new THREE.BoxGeometry(2.4, 0.95, 5.2)), this._lambert(0xf8fafc)); hull.position.y = 0.55;
        const stripe = new THREE.Mesh(this._geo('bt_st', () => new THREE.BoxGeometry(2.48, 0.32, 5.1)), this._lambert(pick([0x06b6d4, 0xe03131, 0x2563eb]))); stripe.position.y = 0.82;
        const wind = new THREE.Mesh(this._geo('bt_wn', () => new THREE.BoxGeometry(1.9, 0.65, 1.4)), this._lambert(0x284766)); wind.rotation.x = -0.35; wind.position.set(0, 1.25, 0.4);
        g.add(hull, stripe, wind);
      } else if (type === 'bungalow' || type === 'beach_bar') {
        const w = radius * 1.45, h = 4.6, d = radius * 1.25;
        const base = new THREE.Mesh(this._geo(`bng_${Math.round(w)}`, () => new THREE.BoxGeometry(w, h, d)), this._lambert(type === 'beach_bar' ? 0xd9a066 : 0xe8d0a9)); base.position.y = h * 0.5;
        const roof = new THREE.Mesh(this._geo(`bngr_${Math.round(w)}`, () => new THREE.ConeGeometry(Math.max(w, d) * 0.88, 3.2, 4)), this._lambert(0xc48a3b, true));
        roof.rotation.y = Math.PI * 0.25; roof.position.y = h + 1.6;
        const door = new THREE.Mesh(this._geo('bng_dr', () => new THREE.BoxGeometry(2.2, 2.5, 0.24)), this._lambert(0x4a3320)); door.position.set(0, 1.25, d * 0.5 + 0.06);
        g.add(base, roof, door);
      } else if (type === 'lighthouse') {
        const b1 = new THREE.Mesh(this._geo('lh_1', () => new THREE.CylinderGeometry(3.4, 4.6, 8, 10)), this._lambert(0xf8fafc)); b1.position.y = 4;
        const b2 = new THREE.Mesh(this._geo('lh_2', () => new THREE.CylinderGeometry(2.7, 3.4, 6, 10)), this._lambert(0xe03131)); b2.position.y = 11;
        const b3 = new THREE.Mesh(this._geo('lh_3', () => new THREE.CylinderGeometry(2.2, 2.7, 6, 10)), this._lambert(0xf8fafc)); b3.position.y = 17;
        const lamp = new THREE.Mesh(this._geo('lh_l', () => new THREE.CylinderGeometry(2.0, 2.0, 2.8, 10)), this._lambert(0xfef08a, false, 0xfacc15, 0.75)); lamp.position.y = 21.4;
        const cap = new THREE.Mesh(this._geo('lh_c', () => new THREE.ConeGeometry(2.8, 3.2, 10)), this._lambert(0xd63636)); cap.position.y = 24.4;
        g.add(b1, b2, b3, lamp, cap);
      } else if (type === 'resort') {
        const w = 13.5, h = 15.5, d = 10.5;
        const b1 = new THREE.Mesh(this._geo('res_1', () => new THREE.BoxGeometry(w, h, d)), this._lambert(0xf5ead6)); b1.position.y = h * 0.5;
        const b2 = new THREE.Mesh(this._geo('res_2', () => new THREE.BoxGeometry(w * 0.68, 6.5, d * 0.72)), this._lambert(0xf5ead6)); b2.position.y = h + 3.25;
        const pool = new THREE.Mesh(this._geo('res_p', () => new THREE.BoxGeometry(w * 0.56, 0.4, d * 0.56)), this._lambert(0x38bdf8, false, 0x0ea5e9, 0.3)); pool.position.y = h + 6.6;
        const band = new THREE.Mesh(this._geo('res_b', () => new THREE.BoxGeometry(w + 0.3, 2.2, d + 0.3)), this._lambert(0x3894b8)); band.position.y = 8.5;
        g.add(b1, b2, pool, band);
      } else if (type === 'cow') {
        const body = new THREE.Mesh(this._geo('cw_b', () => new THREE.BoxGeometry(1.4, 1.2, 2.4)), this._lambert(0xf8fafc)); body.position.y = 1.2;
        const patch = new THREE.Mesh(this._geo('cw_p', () => new THREE.BoxGeometry(1.44, 0.72, 0.95)), this._lambert(0x222938)); patch.position.set(0, 1.32, -0.2);
        const head = new THREE.Mesh(this._geo('cw_h', () => new THREE.BoxGeometry(0.85, 0.8, 0.92)), this._lambert(0xf8fafc)); head.position.set(0, 1.65, 1.5);
        const legs = new THREE.Mesh(this._geo('cw_l', () => new THREE.BoxGeometry(1.2, 0.65, 2.1)), this._lambert(0x2d3748)); legs.position.y = 0.32;
        g.add(body, patch, head, legs);
      } else if (type === 'tractor') {
        const paintM = this._lambert(pick([0xd63636, 0x2f9e44, 0x1971c2])), tireM = this._lambert(0x1e2430);
        const hood = new THREE.Mesh(this._geo('trc_h', () => new THREE.BoxGeometry(1.65, 1.2, 2.5)), paintM); hood.position.set(0, 1.3, 0.9);
        const cab = new THREE.Mesh(this._geo('trc_c', () => new THREE.BoxGeometry(1.9, 1.6, 1.7)), this._lambert(0x284766)); cab.position.set(0, 2.1, -0.95);
        const roof = new THREE.Mesh(this._geo('trc_r', () => new THREE.BoxGeometry(2.05, 0.22, 1.85)), paintM); roof.position.set(0, 2.98, -0.95);
        const bigW = new THREE.Mesh(this._geo('trc_bw', () => new THREE.CylinderGeometry(0.95, 0.95, 2.6, 10)), tireM); bigW.rotation.z = Math.PI * 0.5; bigW.position.set(0, 0.95, -0.95);
        const smW = new THREE.Mesh(this._geo('trc_sw', () => new THREE.CylinderGeometry(0.55, 0.55, 2.1, 8)), tireM); smW.rotation.z = Math.PI * 0.5; smW.position.set(0, 0.55, 1.55);
        g.add(hood, cab, roof, bigW, smW);
      } else if (type === 'barn') {
        const w = 8.4, h = 6.2, d = 10.2;
        const body = new THREE.Mesh(this._geo('brn_b', () => new THREE.BoxGeometry(w, h, d)), this._lambert(0xc4362c)); body.position.y = h * 0.5;
        const roof = new THREE.Mesh(this._geo('brn_r', () => new THREE.CylinderGeometry(0.4, 7.6, 3.8, 4)), this._lambert(0x475569)); roof.rotation.y = Math.PI * 0.25; roof.position.y = h + 1.9;
        const door = new THREE.Mesh(this._geo('brn_d', () => new THREE.BoxGeometry(3.6, 4.0, 0.24)), this._lambert(0xf8fafc)); door.position.set(0, 2.0, d * 0.5 + 0.08);
        const doorIn = new THREE.Mesh(this._geo('brn_di', () => new THREE.BoxGeometry(3.0, 3.4, 0.28)), this._lambert(0x9e2820)); doorIn.position.set(0, 2.0, d * 0.5 + 0.1);
        g.add(body, roof, door, doorIn);
      } else if (type === 'silo') {
        const cyl = new THREE.Mesh(this._geo('slo_c', () => new THREE.CylinderGeometry(3.2, 3.4, 11.5, 12)), this._lambert(0xdbe2ea)); cyl.position.y = 5.75;
        const dome = new THREE.Mesh(this._geo('slo_d', () => new THREE.SphereGeometry(3.2, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.5)), this._lambert(0x94a3b8)); dome.position.y = 11.5;
        g.add(cyl, dome);
      } else if (type === 'windmill') {
        const tower = new THREE.Mesh(this._geo('wm_t', () => new THREE.CylinderGeometry(2.6, 5.2, 19, 8)), this._lambert(0xe8d5b7)); tower.position.y = 9.5;
        const cap = new THREE.Mesh(this._geo('wm_c', () => new THREE.ConeGeometry(3.4, 4.2, 8)), this._lambert(0xb54434)); cap.position.y = 21.1;
        const hub = new THREE.Group(); hub.position.set(0, 17.5, 3.3);
        const sailM = this._lambert(0xf8fafc), armM = this._lambert(0x7c4f2b);
        hub.add(
          new THREE.Mesh(this._geo('wm_a', () => new THREE.BoxGeometry(0.45, 15, 0.3)), armM),
          new THREE.Mesh(this._geo('wm_a2', () => new THREE.BoxGeometry(15, 0.45, 0.3)), armM),
          new THREE.Mesh(this._geo('wm_s1', () => new THREE.BoxGeometry(2.2, 13.5, 0.14)), sailM),
          new THREE.Mesh(this._geo('wm_s2', () => new THREE.BoxGeometry(13.5, 2.2, 0.14)), sailM)
        );
        this._spinners.push(hub);
        g.add(tower, cap, hub);
      } else if (type === 'farmhouse') {
        const w = 11.5, h = 9.2, d = 9.5;
        const body = new THREE.Mesh(this._geo('fh_b', () => new THREE.BoxGeometry(w, h, d)), this._houseMats[0]); body.position.y = h * 0.5;
        const roof = new THREE.Mesh(this._geo('fh_r', () => new THREE.ConeGeometry(9.4, 4.5, 4)), this._lambert(0xb54434)); roof.rotation.y = Math.PI * 0.25; roof.position.y = h + 2.25;
        const porch = new THREE.Mesh(this._geo('fh_p', () => new THREE.BoxGeometry(w + 1.2, 0.6, 2.6)), this._lambert(0xc4a480)); porch.position.set(0, 0.3, d * 0.5 + 1.1);
        g.add(body, roof, porch);
      } else if (type === 'snow_pine') {
        const trunk = new THREE.Mesh(this._geo('sp_tk', () => new THREE.CylinderGeometry(0.42, 0.62, 2.6, 6)), this._lambert(0x6e472b)); trunk.position.y = 1.3;
        const c1 = new THREE.Mesh(this._geo('sp_1', () => new THREE.ConeGeometry(2.7, 3.8, 7)), this._lambert(0x285e43, true)); c1.position.y = 3.8;
        const c2 = new THREE.Mesh(this._geo('sp_2', () => new THREE.ConeGeometry(2.0, 3.2, 7)), this._lambert(0x327352, true)); c2.position.y = 5.6;
        const cap = new THREE.Mesh(this._geo('sp_3', () => new THREE.ConeGeometry(1.35, 2.0, 7)), this._lambert(0xf4f8fc, true)); cap.position.y = 7.0;
        g.add(trunk, c1, c2, cap);
      } else if (type === 'chalet') {
        const w = 7.6, h = 5.8, d = 8.4;
        const body = new THREE.Mesh(this._geo('chl_b', () => new THREE.BoxGeometry(w, h, d)), this._lambert(0x8f5b34)); body.position.y = h * 0.5;
        const win = new THREE.Mesh(this._geo('chl_w', () => new THREE.BoxGeometry(w + 0.16, 1.8, 3.2)), this._lambert(0xfef08a, false, 0xfacc15, 0.45)); win.position.y = 3.1;
        const roof = new THREE.Mesh(this._geo('chl_r', () => new THREE.ConeGeometry(6.8, 4.4, 4)), this._lambert(0xf1f6fb)); roof.rotation.y = Math.PI * 0.25; roof.position.y = h + 2.1;
        g.add(body, win, roof);
      } else if (type === 'ice_castle') {
        const iceM = this._lambert(0xb8e3fa), trimM = this._lambert(0x6ec3eb);
        const keep = new THREE.Mesh(this._geo('ic_k', () => new THREE.BoxGeometry(11.5, 13, 11.5)), iceM); keep.position.y = 6.5;
        const mainSpire = new THREE.Mesh(this._geo('ic_ms', () => new THREE.ConeGeometry(4.4, 11, 6)), trimM); mainSpire.position.y = 18.5;
        const turG = this._geo('ic_t', () => new THREE.CylinderGeometry(1.6, 1.8, 15, 6));
        [[-5.2, -5.2], [5.2, -5.2], [-5.2, 5.2], [5.2, 5.2]].forEach(([tx, tz]) => { const t = new THREE.Mesh(turG, trimM); t.position.set(tx, 7.5, tz); g.add(t); });
        g.add(keep, mainSpire);
      } else if (type === 'xmas_tree') {
        const trunk = new THREE.Mesh(this._geo('xm_tk', () => new THREE.CylinderGeometry(1.4, 2.0, 4, 7)), this._lambert(0x6e472b)); trunk.position.y = 2;
        const t1 = new THREE.Mesh(this._geo('xm_1', () => new THREE.ConeGeometry(8.5, 10, 8)), this._lambert(0x1f6e43, true)); t1.position.y = 8;
        const t2 = new THREE.Mesh(this._geo('xm_2', () => new THREE.ConeGeometry(6.4, 9, 8)), this._lambert(0x288250, true)); t2.position.y = 14.5;
        const t3 = new THREE.Mesh(this._geo('xm_3', () => new THREE.ConeGeometry(4.2, 7.5, 8)), this._lambert(0x32965e, true)); t3.position.y = 20.5;
        const star = new THREE.Mesh(this._geo('xm_st', () => new THREE.OctahedronGeometry(1.8, 0)), this._lambert(0xfef08a, false, 0xfacc15, 0.8)); star.position.y = 25.2;
        g.add(trunk, t1, t2, t3, star);
      }
      return g;
    }

    _spawnHero(spec) {
      const mesh = this._createHeroMesh(spec.type, spec.radius, spec.height);
      const origY = spec.origY || 0;
      mesh.position.set(spec.x, origY, spec.z);
      if (spec.rotY !== undefined) mesh.rotation.y = spec.rotY;
      const isAnimated = spec.isVehicle || spec.type === 'windmill';
      if (!isAnimated) { mesh.updateMatrix(); mesh.matrixAutoUpdate = false; }
      this._propGroup.add(mesh);

      const prop = {
        id: this._nextId++, isInstanced: false, mesh,
        x: spec.x, z: spec.z, radius: spec.radius, height: spec.height,
        score: spec.score, tier: spec.tier, type: spec.type,
        isCar: Boolean(spec.isCar), state: 'IDLE', fallProgress: 0, targetHole: null, origY,
        rotY: spec.rotY || 0, baseScale: 1,
        isVehicle: Boolean(spec.isVehicle), roadAxis: spec.roadAxis || null, roadDir: spec.roadDir || 0, speed: spec.speed || 0,
        spawnPop: 1, _cellKey: null
      };
      this.props.push(prop);
      this._heroProps.push(prop);
      this.insertProp(prop);
      return prop;
    }

    _isOnRoad(x, z, pad = 2) {
      const layout = this.theme.layout;
      if (layout === 'coastal') {
        if (Math.abs(x - 212) < 6 + pad) return true;
        if (x < 216) {
          for (const rz of BEACH_ROADS_X) if (Math.abs(z - rz) < 4.5 + pad) return true;
          for (const rx of BEACH_ROADS_Z) if (Math.abs(x - rx) < 4.5 + pad) return true;
        }
        return false;
      }
      if (layout === 'organic') {
        for (const r of FARM_ROADS) if (Math.abs(x - r) < 4.2 + pad || Math.abs(z - r) < 4.2 + pad) return true;
        return false;
      }
      for (const r of ROAD_POSITIONS) {
        if (Math.abs(x - r) < ROAD_WIDTH * 0.5 + pad || Math.abs(z - r) < ROAD_WIDTH * 0.5 + pad) return true;
      }
      return false;
    }

    _overlaps(x, z, radius, minGap = 0.5) {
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
      const layout = this.theme.layout;
      if (layout === 'coastal') this._populateBeachHeroes();
      else if (layout === 'organic') this._populateFarmHeroes();
      else if (layout === 'snow_grid') this._populateSnowHeroes();
      else this._populateUrbanHeroes();

      // Carpet the entire 640x640 world with ~19,000-22,000 InstancedMesh Tier 1 & Tier 2 props!
      this._populateInstancedSwarm();
    }

    _populateUrbanHeroes() {
      this._spawnHero({ type: 'monument', tier: 5, x: 0, z: 0, radius: 11.0, height: 26, score: 250 });
      this._spawnHero({ type: 'clock_tower', tier: 5, x: -76, z: -76, radius: 9.2, height: 25, score: 195 });
      this._spawnHero({ type: 'clock_tower', tier: 5, x: 76, z: 76, radius: 9.2, height: 25, score: 195 });
      [[-22, -22], [22, -22], [-22, 22], [22, 22]].forEach(([fx, fz]) => {
        this._spawnHero({ type: 'fountain', tier: 3, x: fx, z: fz, radius: 3.8, height: 3.6, score: 22 });
      });

      const towerCap = this.mapId === 'park' ? 16 : 34;
      let placed = 0, tries = 0;
      while (placed < towerCap && tries < 500) {
        tries++;
        const x = rand(-195, 195), z = rand(-195, 195);
        if (Math.hypot(x, z) < 38 || this._isOnRoad(x, z, 11.5)) continue;
        const r = rand(8.6, 11.4);
        if (this._overlaps(x, z, r, 2.0)) continue;
        this._spawnHero({ type: 'skyscraper', tier: 5, x, z, radius: r, height: rand(22, 34), score: randInt(130, 235) });
        placed++;
      }
      this._populateGridVehicles(['car', 'truck', 'bus']);
      this._populateHeroScatter(165, 290, (x, z) => Math.hypot(x, z) < 34 || PARK_CENTERS.some(([cx, cz]) => Math.abs(x - cx) < 33 && Math.abs(z - cz) < 33));
    }

    _populateBeachHeroes() {
      this._spawnHero({ type: 'lighthouse', tier: 5, x: 196, z: -26, radius: 9.2, height: 25, score: 250 });
      this._spawnHero({ type: 'lighthouse', tier: 5, x: 196, z: -195, radius: 9.2, height: 25, score: 220 });
      [[-75, -75], [-75, 75], [75, -75], [75, 75], [-210, -75], [-210, 75]].forEach(([rx, rz]) => {
        this._spawnHero({ type: 'resort', tier: 5, x: rx, z: rz, radius: 10.5, height: 22, score: 210, rotY: Math.PI * 0.5 });
      });
      for (let i = 0; i < 14; i++) {
        const dir = i % 2 === 0 ? 1 : -1;
        this._spawnHero({
          type: 'speedboat', tier: 3, x: 245 + (i % 3) * 26, z: -270 + i * 40,
          radius: 3.1, height: 2.0, score: 18, isCar: true, isVehicle: true,
          roadAxis: 'z', roadDir: dir, speed: rand(11, 16), rotY: dir > 0 ? 0 : Math.PI
        });
      }
      for (const rz of BEACH_ROADS_X) {
        for (let i = 0; i < 4; i++) {
          const dir = i % 2 === 0 ? 1 : -1;
          this._spawnHero({
            type: 'car', tier: 3, x: -270 + i * 145, z: rz + dir * 2.1,
            radius: 3.0, height: 2.0, score: 15, isCar: true, isVehicle: true,
            roadAxis: 'x', roadDir: dir, speed: rand(10, 14), rotY: dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5
          });
        }
      }
      this._populateHeroScatter(145, 320, (x, z) => x > 180 || Math.hypot(x - 196, z + 26) < 20, -this.worldHalf + 12, 202);
    }

    _populateFarmHeroes() {
      this._spawnHero({ type: 'windmill', tier: 5, x: 0, z: 0, radius: 10.5, height: 24, score: 250 });
      [[-70, -70], [70, -70], [-70, 70], [70, 70]].forEach(([fx, fz], idx) => {
        this._spawnHero({ type: idx % 2 === 0 ? 'farmhouse' : 'windmill', tier: 5, x: fx, z: fz, radius: 10.2, height: 22, score: 210 });
      });
      for (const rPos of FARM_ROADS) {
        for (let i = 0; i < 4; i++) {
          const dir = i % 2 === 0 ? 1 : -1;
          this._spawnHero({
            type: 'tractor', tier: 3, x: -260 + i * 160, z: rPos + dir * 2.0,
            radius: 3.1, height: 3.0, score: 18, isCar: true, isVehicle: true,
            roadAxis: 'x', roadDir: dir, speed: rand(9, 13), rotY: dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5
          });
          this._spawnHero({
            type: 'tractor', tier: 3, x: rPos - dir * 2.0, z: -260 + i * 160,
            radius: 3.1, height: 3.0, score: 18, isCar: true, isVehicle: true,
            roadAxis: 'z', roadDir: dir, speed: rand(9, 13), rotY: dir > 0 ? 0 : Math.PI
          });
        }
      }
      this._populateHeroScatter(145, 310, (x, z) => Math.hypot(x, z) < 38 || FARM_FIELDS.some(([fx, fz]) => Math.abs(x - fx) < 36 && Math.abs(z - fz) < 36));
    }

    _populateSnowHeroes() {
      this._spawnHero({ type: 'xmas_tree', tier: 5, x: 0, z: 0, radius: 10.5, height: 26, score: 250 });
      [[-88, -88], [88, -88], [-88, 88], [88, 88], [-176, 0], [176, 0], [0, -176], [0, 176]].forEach(([cx, cz]) => {
        this._spawnHero({ type: 'ice_castle', tier: 5, x: cx, z: cz, radius: 10.2, height: 23, score: 215 });
      });
      this._populateGridVehicles(['snowplow', 'car', 'snowplow']);
      this._populateHeroScatter(160, 300, (x, z) => Math.hypot(x, z) < 68);
    }

    _populateGridVehicles(kinds) {
      const laneOffset = 2.15;
      for (const rPos of ROAD_POSITIONS) {
        for (let i = 0; i < 4; i++) {
          const dir = i % 2 === 0 ? 1 : -1;
          const kind = kinds[i % kinds.length], isBus = kind === 'bus';
          this._spawnHero({
            type: kind, tier: isBus ? 4 : 3, x: -265 + i * 165 + rand(-15, 15), z: rPos + dir * laneOffset,
            radius: isBus ? 5.1 : (kind === 'truck' || kind === 'snowplow' ? 3.8 : 3.1),
            height: isBus ? 3.5 : 2.5, score: isBus ? 48 : 18, isCar: true, isVehicle: true,
            roadAxis: 'x', roadDir: dir, speed: isBus ? rand(8, 10.5) : rand(10.5, 14.5), rotY: dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5
          });
          const kind2 = kinds[(i + 1) % kinds.length] === 'bus' ? 'car' : kinds[(i + 1) % kinds.length];
          this._spawnHero({
            type: kind2, tier: 3, x: rPos - dir * laneOffset, z: -265 + i * 165 + rand(-15, 15),
            radius: kind2 === 'truck' || kind2 === 'snowplow' ? 3.8 : 3.1, height: 2.5, score: 18,
            isCar: true, isVehicle: true, roadAxis: 'z', roadDir: dir, speed: rand(10, 14), rotY: dir > 0 ? 0 : Math.PI
          });
        }
      }
    }

    _populateHeroScatter(n4, n3, skipT4Fn, minX, maxX) {
      const H = this.worldHalf, xLo = minX !== undefined ? minX : -H + 14, xHi = maxX !== undefined ? maxX : H - 14, th = this.theme;
      let placed = 0, tries = 0;
      while (placed < n4 && tries < n4 * 16) {
        tries++;
        const x = rand(xLo, xHi), z = rand(-H + 14, H - 14);
        if (this._isOnRoad(x, z, 6.8) || (skipT4Fn && skipT4Fn(x, z))) continue;
        const type = pick(th.t4), r = rand(5.1, 6.8);
        if (this._overlaps(x, z, r, 1.1)) continue;
        this._spawnHero({ type, tier: 4, x, z, radius: r, height: rand(6.2, 9.6), score: randInt(42, 74), rotY: pick([0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) });
        placed++;
      }
      placed = 0; tries = 0;
      while (placed < n3 && tries < n3 * 12) {
        tries++;
        const x = rand(xLo, xHi), z = rand(-H + 12, H - 12);
        if (this._isOnRoad(x, z, 3.6)) continue;
        const type = pick(th.t3);
        const isCar = type === 'car' || type === 'tractor' || type === 'speedboat' || type === 'snowplow';
        const r = type === 'fountain' ? 3.8 : (isCar ? 3.0 : rand(2.8, 3.35));
        if (this._overlaps(x, z, r, 0.7)) continue;
        this._spawnHero({ type, tier: 3, x, z, radius: r, height: 5.5, score: randInt(12, 24), isCar, rotY: isCar ? pick([0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) : rand(0, Math.PI * 2) });
        placed++;
      }
    }

    // ---- 20x Denser Chunked (3x3) InstancedMesh Swarm (~19,000-22,000 props, chunk-culled for 60 FPS!) ----
    _populateInstancedSwarm() {
      const H = this.worldHalf - 8;
      const types = this.theme.instTypes;
      const CHUNKS = 3;
      const chunkSpan = (this.worldSize) / CHUNKS;
      const isBeach = this.mapId === 'beach';
      const xMax = isBeach ? 222 : H;
      const step = isBeach ? 3.65 : 3.95;

      // Buckets keyed by "ci_cj_type" so each 213x213 chunk can be distance-culled as a unit!
      const buckets = new Map();
      let seq = 0;
      for (let gx = -H; gx <= xMax; gx += step) {
        for (let gz = -H; gz <= H; gz += step) {
          const x = gx + rand(-1.05, 1.05);
          const z = gz + rand(-1.05, 1.05);
          if (Math.abs(x) > H || Math.abs(z) > H) continue;
          if (this._isOnRoad(x, z, 0.7)) continue;
          const type = types[(seq++) % types.length];
          const meta = INST_META[type] || INST_META.cone;
          if (this._overlaps(x, z, meta.radius, 0.35)) continue;
          const ci = Math.max(0, Math.min(CHUNKS - 1, Math.floor((x + this.worldHalf) / chunkSpan)));
          const cj = Math.max(0, Math.min(CHUNKS - 1, Math.floor((z + this.worldHalf) / chunkSpan)));
          const key = `${ci}_${cj}_${type}`;
          let arr = buckets.get(key);
          if (!arr) { arr = { ci, cj, type, items: [] }; buckets.set(key, arr); }
          arr.items.push({ x, z, rotY: rand(0, Math.PI * 2), baseScale: rand(0.88, 1.14) });
        }
      }

      const SPARE = 10;
      buckets.forEach(({ ci, cj, type, items }) => {
        const meta = INST_META[type] || INST_META.cone;
        const geo = this._getInstancedGeo(type);
        const totalCap = items.length + SPARE;
        const instMesh = new THREE.InstancedMesh(geo, this._instMat, totalCap);
        instMesh.frustumCulled = false;
        const centerX = -this.worldHalf + (ci + 0.5) * chunkSpan;
        const centerZ = -this.worldHalf + (cj + 0.5) * chunkSpan;
        instMesh.userData = { propType: type, centerX, centerZ, halfSpan: chunkSpan * 0.5 + 8 };

        for (let i = 0; i < items.length; i++) {
          const it = items[i];
          _dummy.position.set(it.x, 0, it.z);
          _dummy.rotation.set(0, it.rotY, 0);
          _dummy.scale.setScalar(it.baseScale);
          _dummy.updateMatrix();
          instMesh.setMatrixAt(i, _dummy.matrix);
          _tmpCol.setHex(meta.tintable ? pick(PALETTE_BRIGHT) : 0xffffff);
          instMesh.setColorAt(i, _tmpCol);

          const prop = {
            id: this._nextId++, isInstanced: true, instMesh, instIndex: i, mesh: null,
            x: it.x, z: it.z, radius: meta.radius, height: meta.height,
            score: meta.score, tier: meta.tier, type, isCar: false,
            state: 'IDLE', fallProgress: 0, targetHole: null, origY: 0,
            rotY: it.rotY, baseScale: it.baseScale,
            isVehicle: false, roadAxis: null, roadDir: 0, speed: 0,
            spawnPop: 1, _cellKey: null
          };
          this.props.push(prop);
          this.insertProp(prop);
        }

        for (let i = items.length; i < totalCap; i++) {
          instMesh.setMatrixAt(i, _zeroMat);
          _tmpCol.setHex(meta.tintable ? pick(PALETTE_BRIGHT) : 0xffffff);
          instMesh.setColorAt(i, _tmpCol);
          this._freeInstSlots.push({ instMesh, instIndex: i, type, centerX, centerZ, halfSpan: chunkSpan * 0.5 - 4 });
        }
        instMesh.instanceMatrix.needsUpdate = true;
        if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
        this._instMeshes.push(instMesh);
        this._propGroup.add(instMesh);
      });
    }

    // ---- Unified Transform API for engine.js (handles both InstancedMesh & THREE.Group) ----
    applyPropTransform(p, x, y, z, rx, ry, rz, scale) {
      if (p.isInstanced) {
        if (!p.instMesh || p.instIndex < 0) return;
        const sc = Math.max(0.001, scale) * (p.baseScale || 1);
        _dummy.position.set(x, y, z);
        _dummy.rotation.set(rx, ry, rz);
        _dummy.scale.set(sc, sc, sc);
        _dummy.updateMatrix();
        p.instMesh.setMatrixAt(p.instIndex, _dummy.matrix);
        p.instMesh.instanceMatrix.needsUpdate = true;
      } else if (p.mesh) {
        if (!p.mesh.matrixAutoUpdate) p.mesh.matrixAutoUpdate = true;
        p.mesh.position.set(x, y, z);
        p.mesh.rotation.set(rx, ry, rz);
        p.mesh.scale.set(scale, scale, scale);
      }
    }

    spawnReplenishWave(count = 400, holes = []) {
      const H = this.worldHalf - 10;
      const xHi = this.mapId === 'beach' ? 220 : H;
      const activeHoles = Array.isArray(holes) ? holes.filter((h) => h && h.alive !== false) : [];
      const spawned = [];
      const limit = Math.min(count, this._freeInstSlots.length);
      if (limit <= 0) return spawned;

      for (let i = 0; i < limit; i++) {
        const slot = this._freeInstSlots.pop();
        if (!slot) break;
        const meta = INST_META[slot.type] || INST_META.cone;
        let placed = false;
        for (let tries = 0; tries < 10; tries++) {
          const x = Math.min(xHi, Math.max(-H, (slot.centerX || 0) + rand(-(slot.halfSpan || H), slot.halfSpan || H)));
          const z = Math.min(H, Math.max(-H, (slot.centerZ || 0) + rand(-(slot.halfSpan || H), slot.halfSpan || H)));
          if (this._isOnRoad(x, z, 1.0)) continue;
          let nearHole = false;
          for (let j = 0; j < activeHoles.length; j++) {
            const hl = activeHoles[j], minD = (hl.radius || 2.5) + meta.radius + 8;
            const dx = x - hl.x, dz = z - hl.z;
            if (dx * dx + dz * dz < minD * minD) { nearHole = true; break; }
          }
          if (nearHole) continue;
          const rotY = rand(0, Math.PI * 2), baseScale = rand(0.88, 1.14);
          const prop = {
            id: this._nextId++, isInstanced: true, instMesh: slot.instMesh, instIndex: slot.instIndex, mesh: null,
            x, z, radius: meta.radius, height: meta.height, score: meta.score, tier: meta.tier,
            type: slot.type, isCar: false, state: 'IDLE', fallProgress: 0, targetHole: null, origY: 0,
            rotY, baseScale, isVehicle: false, roadAxis: null, roadDir: 0, speed: 0,
            spawnPop: 0.05, _cellKey: null
          };
          this.applyPropTransform(prop, x, 0, z, 0, rotY, 0, 0.05);
          this.props.push(prop);
          this._poppingProps.push(prop);
          this.insertProp(prop);
          spawned.push(prop);
          placed = true;
          break;
        }
        if (!placed) this._freeInstSlots.push(slot);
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
      if (p._cellKey) {
        const cell = this.grid.get(p._cellKey);
        if (cell) {
          cell.delete(p);
          if (cell.size === 0) this.grid.delete(p._cellKey);
        }
        p._cellKey = null;
      }
      if (p.isInstanced && p.instMesh && p.instIndex >= 0) {
        p.instMesh.setMatrixAt(p.instIndex, _zeroMat);
        p.instMesh.instanceMatrix.needsUpdate = true;
        const ud = p.instMesh.userData || {};
        this._freeInstSlots.push({ instMesh: p.instMesh, instIndex: p.instIndex, type: p.type, centerX: ud.centerX || 0, centerZ: ud.centerZ || 0, halfSpan: (ud.halfSpan || 100) - 10 });
        p.instIndex = -1;
      }
    }

    updatePropCell(p) {
      const newKey = this._cellKeyFor(p.x, p.z);
      if (newKey === p._cellKey) return;
      if (p._cellKey) {
        const cell = this.grid.get(p._cellKey);
        if (cell) { cell.delete(p); if (cell.size === 0) this.grid.delete(p._cellKey); }
        p._cellKey = null;
      }
      this.insertProp(p);
    }

    queryNearby(x, z, radius) {
      const pad = radius + 12;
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

    // ---- Frame Update (only touches ~650 hero props + popping instances = blazing 60 FPS!) ----
    update(dt, camX, camZ, viewRadius) {
      const step = Math.min(dt || 0.016, 0.05);
      this._time += step;
      if (this._waterTex) this._waterTex.offset.y = (this._waterTex.offset.y + step * 0.14) % 1;
      for (let i = 0; i < this._spinners.length; i++) this._spinners[i].rotation.z += step * 0.85;

      // Animate pop-in scale for replenished instanced props
      for (let i = this._poppingProps.length - 1; i >= 0; i--) {
        const p = this._poppingProps[i];
        if (p.state !== 'IDLE') { this._poppingProps.splice(i, 1); continue; }
        p.spawnPop = Math.min(1, p.spawnPop + step / 0.45);
        const s = p.spawnPop < 1 ? 1 - Math.pow(1 - p.spawnPop, 3) : 1;
        this.applyPropTransform(p, p.x, p.origY, p.z, 0, p.rotY || 0, 0, Math.max(0.05, s));
        if (p.spawnPop >= 1) this._poppingProps.splice(i, 1);
      }

      const limit = this.worldHalf - 8;
      const beachXMax = 204;
      const doCull = (this._cullFrame % 3) === 0;
      this._cullFrame++;
      const cull = doCull && typeof viewRadius === 'number' && viewRadius > 0;
      const cx = camX || 0, cz = camZ || 0;

      // Chunk-cull 3x3 InstancedMesh batches (cuts rendered triangles by ~75%!)
      if (doCull) {
        for (let i = 0; i < this._instMeshes.length; i++) {
          const im = this._instMeshes[i];
          if (cull) {
            const ud = im.userData;
            const lim = viewRadius + ud.halfSpan;
            const vis = Math.abs(ud.centerX - cx) <= lim && Math.abs(ud.centerZ - cz) <= lim;
            if (im.visible !== vis) im.visible = vis;
          } else if (!im.visible) {
            im.visible = true;
          }
        }
      }

      for (let i = 0; i < this._heroProps.length; i++) {
        const p = this._heroProps[i];
        if (p.state === 'EATEN') continue;
        if (p.state === 'IDLE') {
          if (p.isVehicle) {
            if (p.roadAxis === 'x') {
              p.x += p.roadDir * p.speed * step;
              const xMax = this.mapId === 'beach' ? beachXMax : limit;
              if (p.x > xMax) p.x = -limit;
              else if (p.x < -limit) p.x = xMax;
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
        } else if (p.mesh) {
          if (!p.mesh.matrixAutoUpdate) p.mesh.matrixAutoUpdate = true;
          if (!p.mesh.visible) p.mesh.visible = true;
        }
      }
    }

    getStats() {
      const total = this.props.length;
      let eaten = 0;
      for (let i = 0; i < total; i++) if (this.props[i].state === 'EATEN') eaten++;
      const percent = total > 0 ? Math.round((eaten / total) * 1000) / 10 : 0;
      return { total, eaten, percent };
    }

    dispose() {
      this.scene.remove(this._envGroup);
      this.scene.remove(this._propGroup);
      for (const l of this._lights) this.scene.remove(l);
      this._lights.length = 0;
      this._spinners.length = 0;
      this._instMeshes.length = 0;
      this._freeInstSlots.length = 0;
      this._heroProps.length = 0;
      this._poppingProps.length = 0;
      this._waterTex = null;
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

  VC.World = { WorldManager, MAP_THEMES };
})(typeof window !== 'undefined' ? window : globalThis);
