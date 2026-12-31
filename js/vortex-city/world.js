(function (global) {
  'use strict';
  const VC = (global.VortexCity = global.VortexCity || {});

  const ROAD_POSITIONS = [-220, -132, -44, 44, 132, 220];
  const ROAD_WIDTH = 8.4;
  const SIDEWALK_WIDTH = 3.6;
  const HALF_CORRIDOR = ROAD_WIDTH * 0.5 + SIDEWALK_WIDTH;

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
  const FARM_ROADS = [-140, 0, 140];
  const FARM_FIELDS = [
    [-220, -220], [-70, -220], [70, -220], [220, -220],
    [-220, -70], [220, -70], [-220, 70], [220, 70],
    [-220, 220], [-70, 220], [70, 220], [220, 220]
  ];
  const BEACH_ROADS_X = [-150, 0, 150];
  const BEACH_ROADS_Z = [-140, 10, 140];
  const BEACH_WATER_X = 228;

  // Data-driven theme registry for all 6 maps
  const MAP_THEMES = {
    city: {
      layout: 'grid',
      t1: ['pedestrian', 'flower', 'cone', 'bench', 'trashcan', 'hydrant', 'mailbox'],
      t2: ['bush', 'cafe_table', 'scooter', 'fence', 'sign'],
      t3: ['tree', 'tree', 'tree', 'kiosk', 'car', 'car', 'car', 'fountain'],
      t4: ['house', 'house', 'store', 'warehouse']
    },
    park: {
      layout: 'grid',
      t1: ['pedestrian', 'flower', 'flower', 'bench', 'trashcan', 'cone'],
      t2: ['bush', 'cafe_table', 'scooter', 'fence', 'sign'],
      t3: ['tree', 'tree', 'tree', 'tree', 'fountain', 'kiosk'],
      t4: ['house', 'store', 'house']
    },
    industrial: {
      layout: 'grid',
      t1: ['pedestrian', 'cone', 'trashcan', 'hydrant', 'mailbox', 'bench'],
      t2: ['fence', 'scooter', 'sign', 'bush', 'cafe_table'],
      t3: ['car', 'car', 'tree', 'kiosk', 'fountain'],
      t4: ['warehouse', 'warehouse', 'store', 'house']
    },
    beach: {
      layout: 'coastal',
      t1: ['starfish', 'lifebuoy', 'sunbed', 'tourist', 'flower', 'cone'],
      t2: ['beach_umbrella', 'surfboard', 'cooler', 'bench'],
      t3: ['palm_tree', 'palm_tree', 'palm_tree', 'icecream_stall', 'speedboat'],
      t4: ['bungalow', 'bungalow', 'beach_bar']
    },
    farm: {
      layout: 'organic',
      t1: ['chicken', 'sheep', 'pumpkin', 'wood_post', 'flower'],
      t2: ['hay_bale', 'hay_bale', 'scarecrow', 'wheelbarrow', 'fence'],
      t3: ['apple_tree', 'apple_tree', 'cow', 'cow', 'tractor'],
      t4: ['barn', 'barn', 'silo']
    },
    snow: {
      layout: 'snow_grid',
      t1: ['snowman', 'gift_box', 'candy_cane', 'winter_person', 'bench', 'trashcan'],
      t2: ['sled', 'snow_fence', 'snow_lantern', 'bush'],
      t3: ['snow_pine', 'snow_pine', 'snow_pine', 'cocoa_stall', 'snowplow'],
      t4: ['chalet', 'chalet', 'store']
    }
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

      // Ground base texture tailored by map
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

      // Special map textures (plowed farm furrows, coastal water, snow ice rink, wooden boardwalk)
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

      // Clean low-frequency building facades (NO dense tiny window grids!)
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

      this._fenceMat = this._texMat('fence_tex', this._regTex(makeCanvasTex(128, 64, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#f1f5f9';
        ctx.fillRect(0, 18, w, 8); ctx.fillRect(0, 44, w, 8);
        for (let x = 5; x < w; x += 20) {
          ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x, 12); ctx.lineTo(x + 7, 3); ctx.lineTo(x + 14, 12); ctx.lineTo(x + 14, h); ctx.closePath(); ctx.fill();
        }
      })), { alphaTest: 0.5, side: THREE.DoubleSide });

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

      const shTex = this._regTex(makeCanvasTex(64, 64, (ctx) => {
        const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
        g.addColorStop(0, 'rgba(15,23,42,0.34)');
        g.addColorStop(0.65, 'rgba(15,23,42,0.16)');
        g.addColorStop(1, 'rgba(15,23,42,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
      }, 1, 1, false));
      this._shadowMat = this._mat('soft_shadow', () => new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, opacity: 0.9 }));
      this._shadowGeo = this._geo('sh_q', () => { const p = new THREE.PlaneGeometry(1, 1); p.rotateX(-Math.PI * 0.5); return p; });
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
      // Central Frozen Ice Rink Plaza (radius 64, matches isOnIce!)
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
      // Turquoise ocean strip on far east side (x > 228, well past spawn ring r=185!) + white foam shoreline
      const ocean = new THREE.Mesh(this._geo('ocean_p', () => new THREE.PlaneGeometry(160, S)), this._texMat('ocean_m', this._waterTex));
      ocean.rotation.x = -Math.PI * 0.5; ocean.position.set(BEACH_WATER_X + 78, 0.03, 0);
      const foam = new THREE.Mesh(this._geo('foam_p', () => new THREE.PlaneGeometry(7, S)), this._lambert(0xeef9ff));
      foam.rotation.x = -Math.PI * 0.5; foam.position.set(BEACH_WATER_X, 0.045, 0);
      // Wooden coastal boardwalk + 3 wooden pier jetties extending over water
      const bwMat = this._texMat('bw_m', this._woodPlankTex);
      const boardwalk = new THREE.Mesh(this._geo('bw_g', () => new THREE.PlaneGeometry(11, S)), bwMat);
      boardwalk.rotation.x = -Math.PI * 0.5; boardwalk.position.set(212, 0.06, 0);
      const pierGeo = this._geo('pier_g', () => new THREE.PlaneGeometry(92, 10));
      [-140, 0, 140].forEach((pz) => {
        const pier = new THREE.Mesh(pierGeo, bwMat); pier.rotation.x = -Math.PI * 0.5; pier.position.set(262, 0.065, pz); this._envGroup.add(pier);
      });
      // Sandy palm-grove roads on west & mid beach
      const rdMatX = this._texMat('rd_mx', this._roadTex);
      const rdMatZ = this._texMat('rd_mz', this._roadTexV);
      const rdGeoX = this._geo('bch_rx', () => new THREE.PlaneGeometry(526, 8.2));
      const rdGeoZ = this._geo('bch_rz', () => new THREE.PlaneGeometry(8.2, S));
      BEACH_ROADS_X.forEach((rz) => { const r = new THREE.Mesh(rdGeoX, rdMatX); r.rotation.x = -Math.PI * 0.5; r.position.set(-55, 0.048, rz); this._envGroup.add(r); });
      BEACH_ROADS_Z.forEach((rx) => { const r = new THREE.Mesh(rdGeoZ, rdMatZ); r.rotation.x = -Math.PI * 0.5; r.position.set(rx, 0.052, 0); this._envGroup.add(r); });
      this._envGroup.add(ocean, foam, boardwalk);
    }

    _buildOrganicFarmLayout() {
      const S = this.worldSize;
      // 12 Plowed crop fields with furrow texture
      const fieldMat = this._texMat('field_m', this._fieldTex);
      const fieldGeo = this._geo('field_g', () => new THREE.PlaneGeometry(88, 88));
      for (const [fx, fz] of FARM_FIELDS) {
        const f = new THREE.Mesh(fieldGeo, fieldMat); f.rotation.x = -Math.PI * 0.5; f.position.set(fx, 0.02, fz); this._envGroup.add(f);
      }
      // Warm dirt farm roads + central farmyard courtyard
      const rdMatX = this._texMat('rd_mx', this._roadTex);
      const rdMatZ = this._texMat('rd_mz', this._roadTexV);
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

    // ---- Chunky Stylized 3D Prop Models (shared geos/mats, max 3-6 meshes) ----
    _createPropMesh(type, radius, height) {
      const g = new THREE.Group();
      const skipSh = type === 'cone' || type === 'flower' || type === 'hydrant' || type === 'trashcan' || type === 'starfish' || type === 'lifebuoy' || type === 'chicken' || type === 'pumpkin' || type === 'wood_post' || type === 'gift_box' || type === 'candy_cane';
      if (!skipSh) {
        const sh = new THREE.Mesh(this._shadowGeo, this._shadowMat);
        const sc = radius * 2.1;
        sh.scale.set(sc, 1, sc); sh.position.y = 0.088; g.add(sh);
      }

      // ---- Shared / Urban props ----
      if (type === 'pedestrian' || type === 'tourist' || type === 'winter_person') {
        const pantsM = this._lambert(type === 'tourist' ? pick([0x0ea5e9, 0xf97316, 0xec4899]) : pick(PALETTE_PANTS));
        const shirtM = this._lambert(type === 'winter_person' ? pick([0xd63636, 0x1d4ed8, 0x0f766e, 0x7c3aed]) : pick(PALETTE_SHIRT));
        const skinM = this._lambert(pick([0xf5cca8, 0xe5b58a, 0xcf986a]));
        const legGeo = this._geo('ped_leg', () => new THREE.CylinderGeometry(0.12, 0.1, 0.62, 6));
        const legL = new THREE.Mesh(legGeo, pantsM); legL.position.set(-0.14, 0.32, 0);
        const legR = new THREE.Mesh(legGeo, pantsM); legR.position.set(0.14, 0.32, 0);
        const torso = new THREE.Mesh(this._geo('ped_torso', () => new THREE.CylinderGeometry(0.28, 0.24, 0.68, 8)), shirtM); torso.position.y = 0.94;
        const head = new THREE.Mesh(this._geo('ped_head', () => new THREE.SphereGeometry(0.27, 9, 7)), skinM); head.position.y = 1.5;
        g.add(legL, legR, torso, head);
        if (type === 'tourist') {
          const hat = new THREE.Mesh(this._geo('sun_hat', () => new THREE.CylinderGeometry(0.24, 0.48, 0.14, 8)), this._lambert(0xf5d08a));
          hat.position.y = 1.72; g.add(hat);
        } else if (type === 'winter_person') {
          const beanie = new THREE.Mesh(this._geo('w_hat', () => new THREE.ConeGeometry(0.28, 0.36, 7)), this._lambert(0xe03131));
          beanie.position.y = 1.82; g.add(beanie);
        }
        g.userData.legL = legL; g.userData.legR = legR;
      } else if (type === 'cone') {
        const base = new THREE.Mesh(this._geo('cone_b', () => new THREE.BoxGeometry(0.95, 0.14, 0.95)), this._lambert(0x334155)); base.position.y = 0.07;
        const body = new THREE.Mesh(this._geo('cone_c', () => new THREE.CylinderGeometry(0.1, 0.38, 1.1, 8)), this._lambert(0xf06520)); body.position.y = 0.64;
        const band = new THREE.Mesh(this._geo('cone_s1', () => new THREE.CylinderGeometry(0.2, 0.28, 0.24, 8)), this._lambert(0xf8fafc)); band.position.y = 0.72;
        g.add(base, body, band);
      } else if (type === 'trashcan') {
        const body = new THREE.Mesh(this._geo('trash_b', () => new THREE.CylinderGeometry(0.46, 0.4, 1.15, 8)), this._lambert(0x28824e)); body.position.y = 0.58;
        const dome = new THREE.Mesh(this._geo('trash_d', () => new THREE.SphereGeometry(0.46, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.5)), this._lambert(0x475569)); dome.position.y = 1.15;
        g.add(body, dome);
      } else if (type === 'hydrant') {
        const redM = this._lambert(0xd63636), capM = this._lambert(0xe2e8f0);
        const barrel = new THREE.Mesh(this._geo('hyd_c', () => new THREE.CylinderGeometry(0.26, 0.36, 0.96, 8)), redM); barrel.position.y = 0.48;
        const nozzle = new THREE.Mesh(this._geo('hyd_n', () => new THREE.CylinderGeometry(0.11, 0.11, 0.74, 6)), capM); nozzle.rotation.z = Math.PI * 0.5; nozzle.position.y = 0.72;
        const dome = new THREE.Mesh(this._geo('hyd_d', () => new THREE.SphereGeometry(0.28, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.5)), redM); dome.position.y = 0.96;
        g.add(barrel, nozzle, dome);
      } else if (type === 'mailbox') {
        const post = new THREE.Mesh(this._geo('mb_p', () => new THREE.BoxGeometry(0.18, 0.95, 0.18)), this._lambert(0x475569)); post.position.y = 0.48;
        const box = new THREE.Mesh(this._geo('mb_b', () => new THREE.BoxGeometry(0.6, 0.5, 0.76)), this._lambert(pick([0x2563eb, 0xd63636]))); box.position.y = 1.1;
        const top = new THREE.Mesh(this._geo('mb_t', () => new THREE.CylinderGeometry(0.3, 0.3, 0.76, 8, 1, false, 0, Math.PI)), box.material);
        top.rotation.z = Math.PI * 0.5; top.rotation.y = Math.PI * 0.5; top.position.y = 1.34;
        g.add(post, box, top);
      } else if (type === 'bench') {
        const woodM = this._lambert(0xc47533), ironM = this._lambert(0x334155);
        const seat = new THREE.Mesh(this._geo('bnc_st', () => new THREE.BoxGeometry(2.35, 0.14, 0.72)), woodM); seat.position.y = 0.58;
        const back = new THREE.Mesh(this._geo('bnc_bk', () => new THREE.BoxGeometry(2.35, 0.5, 0.12)), woodM); back.rotation.x = -0.18; back.position.set(0, 0.94, -0.32);
        const legG = this._geo('bnc_lg', () => new THREE.BoxGeometry(0.16, 0.6, 0.74));
        const legL = new THREE.Mesh(legG, ironM); legL.position.set(-0.96, 0.3, 0);
        const legR = new THREE.Mesh(legG, ironM); legR.position.set(0.96, 0.3, 0);
        g.add(seat, back, legL, legR);
      } else if (type === 'lamppost') {
        const metalM = this._lambert(0x3b4454);
        const pole = new THREE.Mesh(this._geo('lmp_pl', () => new THREE.CylinderGeometry(0.12, 0.22, 4.6, 6)), metalM); pole.position.y = 2.3;
        const arm = new THREE.Mesh(this._geo('lmp_nk', () => new THREE.BoxGeometry(0.95, 0.15, 0.15)), metalM); arm.position.set(0.38, 4.52, 0);
        const bulb = new THREE.Mesh(this._geo('lmp_bl', () => new THREE.SphereGeometry(0.32, 8, 6)), this._lambert(0xfef08a, false, 0xfde047, 0.5)); bulb.position.set(0.78, 4.3, 0);
        g.add(pole, arm, bulb);
      } else if (type === 'flower') {
        const pot = new THREE.Mesh(this._geo('flw_pt', () => new THREE.CylinderGeometry(0.54, 0.38, 0.58, 8)), this._lambert(0xc45a3b)); pot.position.y = 0.29;
        const leaf = new THREE.Mesh(this._geo('flw_lf', () => new THREE.IcosahedronGeometry(0.52, 0)), this._lambert(0x3d9140, true)); leaf.position.y = 0.78;
        const bloom = new THREE.Mesh(this._geo('flw_bl', () => new THREE.IcosahedronGeometry(0.38, 0)), this._lambert(pick([0xe04868, 0xf0b83a, 0x9962cf, 0xeb7a38]), true)); bloom.position.y = 1.15;
        g.add(pot, leaf, bloom);
      } else if (type === 'fence' || type === 'snow_fence') {
        const panel = new THREE.Mesh(this._geo('fen_pn', () => new THREE.PlaneGeometry(3.6, 1.38)), this._fenceMat); panel.position.y = 0.7;
        const postG = this._geo('fen_ps', () => new THREE.BoxGeometry(0.2, 1.46, 0.2));
        const postM = this._lambert(type === 'snow_fence' ? 0x8c5a32 : 0xe2e8f0);
        const pL = new THREE.Mesh(postG, postM); pL.position.set(-1.76, 0.73, 0);
        const pR = new THREE.Mesh(postG, postM); pR.position.set(1.76, 0.73, 0);
        g.add(panel, pL, pR);
      } else if (type === 'bush') {
        const pal = this.mapId === 'snow' ? [0x356e4d, 0xdfe9f2] : (this.mapId === 'industrial' ? PALETTE_TREE_IND : PALETTE_TREE);
        const m1 = this._lambert(pick(pal), true), m2 = this._lambert(pick(pal), true);
        const p1 = new THREE.Mesh(this._geo('bsh_1', () => new THREE.IcosahedronGeometry(1.18, 0)), m1); p1.position.set(0, 0.98, 0);
        const p2 = new THREE.Mesh(this._geo('bsh_2', () => new THREE.IcosahedronGeometry(0.86, 0)), m2); p2.position.set(0.82, 0.74, 0.2);
        const p3 = new THREE.Mesh(this._geo('bsh_2', () => new THREE.IcosahedronGeometry(0.86, 0)), m1); p3.position.set(-0.78, 0.72, -0.18);
        g.add(p1, p2, p3);
      } else if (type === 'scooter') {
        const paintM = this._lambert(pick(PALETTE_CAR)), darkM = this._lambert(0x2d3748);
        const wGeo = this._geo('sct_wh', () => new THREE.CylinderGeometry(0.36, 0.36, 0.22, 8));
        const w1 = new THREE.Mesh(wGeo, darkM); w1.rotation.z = Math.PI * 0.5; w1.position.set(0, 0.36, 0.76);
        const w2 = w1.clone(); w2.position.z = -0.72;
        const body = new THREE.Mesh(this._geo('sct_dk', () => new THREE.BoxGeometry(0.68, 0.56, 1.72)), paintM); body.position.set(0, 0.64, -0.04);
        const fork = new THREE.Mesh(this._geo('sct_fk', () => new THREE.CylinderGeometry(0.09, 0.12, 1.12, 6)), darkM); fork.rotation.x = -0.22; fork.position.set(0, 1.04, 0.66);
        g.add(w1, w2, body, fork);
      } else if (type === 'sign') {
        const pole = new THREE.Mesh(this._geo('sgn_pl', () => new THREE.CylinderGeometry(0.1, 0.13, 3.1, 6)), this._lambert(0x64748b)); pole.position.y = 1.55;
        const isStop = Math.random() < 0.55;
        const plate = new THREE.Mesh(this._geo(isStop ? 'sgn_oct' : 'sgn_rnd', () => new THREE.CylinderGeometry(0.76, 0.76, 0.12, isStop ? 8 : 12)), isStop ? this._stopSignMat : this._speedSignMat);
        plate.rotation.x = Math.PI * 0.5; plate.position.set(0, 3.05, 0.08);
        g.add(pole, plate);
      } else if (type === 'cafe_table' || type === 'beach_umbrella') {
        const pole = new THREE.Mesh(this._geo('caf_pl', () => new THREE.CylinderGeometry(0.08, 0.11, 2.15, 6)), this._lambert(0x475569)); pole.position.y = 1.08;
        const umb = new THREE.Mesh(this._geo('caf_um', () => new THREE.ConeGeometry(1.42, 0.58, 8)), this._lambert(pick(PALETTE_UMBRELLA), true)); umb.position.y = 2.28;
        g.add(pole, umb);
        if (type === 'cafe_table') {
          const top = new THREE.Mesh(this._geo('caf_tp', () => new THREE.CylinderGeometry(0.82, 0.82, 0.12, 10)), this._lambert(0xf8fafc)); top.position.y = 0.82;
          const chM = this._lambert(0xb86f35), chG = this._geo('caf_ch', () => new THREE.BoxGeometry(0.46, 0.48, 0.46));
          const cL = new THREE.Mesh(chG, chM); cL.position.set(-0.98, 0.24, 0);
          const cR = new THREE.Mesh(chG, chM); cR.position.set(0.98, 0.24, 0);
          g.add(top, cL, cR);
        }
      } else if (type === 'car') {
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
      } else if (type === 'tree' || type === 'apple_tree') {
        const barkM = this._lambert(0x7c4f2b);
        const pal = this.mapId === 'industrial' ? PALETTE_TREE_IND : PALETTE_TREE;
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
            [[-1.2, 5.1, 1.4], [1.4, 4.8, 1.1], [0.2, 5.8, -1.6]].forEach(([ax, ay, az]) => {
              const a = new THREE.Mesh(apG, apM); a.position.set(ax, ay, az); g.add(a);
            });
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
        const chimney = new THREE.Mesh(this._geo('hs_ch', () => new THREE.BoxGeometry(1.05, 2.4, 1.05)), this._lambert(0xb35a44)); chimney.position.set(w * 0.24, h + 2.1, -d * 0.18);
        const door = new THREE.Mesh(this._geo('hs_dr', () => new THREE.BoxGeometry(1.6, 2.45, 0.24)), this._lambert(0x824c28)); door.position.set(0, 1.22, d * 0.5 + 0.08);
        g.add(wall, eaves, roof, chimney, door);
      } else if (type === 'store') {
        const w = Math.round(radius * 1.6), h = 6.6, d = Math.round(radius * 1.3);
        const body = new THREE.Mesh(this._geo(`st_${w}_${d}`, () => new THREE.BoxGeometry(w, h, d)), pick(this._houseMats)); body.position.y = h * 0.5;
        const parapet = new THREE.Mesh(this._geo(`str_${w}_${d}`, () => new THREE.BoxGeometry(w + 0.5, 0.9, d + 0.5)), this._lambert(pick(PALETTE_ROOF))); parapet.position.y = h + 0.45;
        const roofInner = new THREE.Mesh(this._geo(`sti_${w}_${d}`, () => new THREE.BoxGeometry(w - 0.6, 0.2, d - 0.6)), this._lambert(0x475569)); roofInner.position.y = h + 0.86;
        const awning = new THREE.Mesh(this._geo(`sta_${w}`, () => new THREE.BoxGeometry(w + 0.3, 0.46, 1.85)), pick(this._awningMats)); awning.rotation.x = 0.22; awning.position.set(0, 3.3, d * 0.5 + 0.8);
        const glass = new THREE.Mesh(this._geo(`stg_${w}`, () => new THREE.BoxGeometry(w * 0.8, 2.6, 0.22)), this._lambert(0x3a648a)); glass.position.set(0, 1.45, d * 0.5 + 0.06);
        g.add(body, parapet, roofInner, awning, glass);
      } else if (type === 'bus') {
        const body = new THREE.Mesh(this._geo('bus_bd', () => new THREE.BoxGeometry(3.05, 2.85, 9.2)), this._lambert(pick([0xebb144, 0xd9534f, 0x4b86d4, 0x4da87d]))); body.position.y = 1.96;
        const wins = new THREE.Mesh(this._geo('bus_wn', () => new THREE.BoxGeometry(3.12, 1.05, 8.2)), this._lambert(0x3a5570)); wins.position.set(0, 2.45, 0.1);
        const roofCap = new THREE.Mesh(this._geo('bus_rc', () => new THREE.BoxGeometry(2.6, 0.35, 7.6)), this._lambert(0xf1f5f9)); roofCap.position.set(0, 3.52, -0.2);
        const axGeo = this._geo('bus_ax', () => new THREE.CylinderGeometry(0.58, 0.58, 3.24, 10));
        const ax1 = new THREE.Mesh(axGeo, this._lambert(0x222938)); ax1.rotation.z = Math.PI * 0.5; ax1.position.set(0, 0.58, 2.9);
        const ax2 = ax1.clone(); ax2.position.z = -2.9;
        g.add(body, wins, roofCap, ax1, ax2);
      } else if (type === 'warehouse') {
        const w = Math.round(radius * 1.65), h = 6.8, d = Math.round(radius * 1.35);
        const body = new THREE.Mesh(this._geo(`wh_${w}_${d}`, () => new THREE.BoxGeometry(w, h, d)), this._lambert(pick([0xc4cad4, 0xd4c4b0, 0xb8c4cc]))); body.position.y = h * 0.5;
        const roof = new THREE.Mesh(this._geo(`whr_${w}_${d}`, () => new THREE.CylinderGeometry(0.2, Math.max(w, d) * 0.8, 2.6, 4)), this._lambert(pick([0x5a687a, 0x9c5544, 0x4d736e])));
        roof.rotation.y = Math.PI * 0.25; roof.position.y = h + 1.3;
        const doorG = this._geo('wh_dr', () => new THREE.BoxGeometry(3.0, 3.5, 0.22)), doorM = this._lambert(0x3b4454);
        const d1 = new THREE.Mesh(doorG, doorM); d1.position.set(-2.2, 1.85, d * 0.5 + 0.06);
        const d2 = new THREE.Mesh(doorG, doorM); d2.position.set(2.2, 1.85, d * 0.5 + 0.06);
        g.add(body, roof, d1, d2);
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

      // ---- BEACH MAP SIGNATURE PROPS ----
      } else if (type === 'starfish') {
        const col = pick([0xf97316, 0xf43f5e, 0xf59e0b]);
        const star = new THREE.Mesh(this._geo('star_g', () => new THREE.CylinderGeometry(0.65, 0.72, 0.22, 5)), this._lambert(col, true)); star.position.y = 0.14;
        g.add(star);
      } else if (type === 'lifebuoy') {
        const ring = new THREE.Mesh(this._geo('buoy_g', () => new THREE.TorusGeometry(0.62, 0.2, 6, 12)), this._lambert(0xe03131)); ring.rotation.x = Math.PI * 0.5; ring.position.y = 0.22;
        const band = new THREE.Mesh(this._geo('buoy_w', () => new THREE.BoxGeometry(1.5, 0.24, 0.32)), this._lambert(0xf8fafc)); band.position.y = 0.22;
        g.add(ring, band);
      } else if (type === 'sunbed') {
        const frame = new THREE.Mesh(this._geo('sbd_f', () => new THREE.BoxGeometry(1.1, 0.28, 2.4)), this._lambert(0xb8864b)); frame.position.y = 0.28;
        const towel = new THREE.Mesh(this._geo('sbd_t', () => new THREE.BoxGeometry(0.96, 0.12, 2.1)), this._lambert(pick(PALETTE_UMBRELLA))); towel.position.y = 0.45;
        g.add(frame, towel);
      } else if (type === 'surfboard') {
        const brd = new THREE.Mesh(this._geo('srf_g', () => new THREE.BoxGeometry(0.68, 2.5, 0.14)), this._lambert(pick([0x06b6d4, 0xf59e0b, 0xec4899, 0x22c55e])));
        brd.rotation.x = -0.14; brd.position.y = 1.2;
        const stripe = new THREE.Mesh(this._geo('srf_s', () => new THREE.BoxGeometry(0.22, 2.4, 0.16)), this._lambert(0xf8fafc)); stripe.rotation.x = -0.14; stripe.position.y = 1.2;
        g.add(brd, stripe);
      } else if (type === 'cooler') {
        const box = new THREE.Mesh(this._geo('clr_b', () => new THREE.BoxGeometry(1.3, 0.9, 0.85)), this._lambert(pick([0x2563eb, 0xe03131, 0x0ca678]))); box.position.y = 0.45;
        const lid = new THREE.Mesh(this._geo('clr_l', () => new THREE.BoxGeometry(1.38, 0.18, 0.92)), this._lambert(0xf8fafc)); lid.position.y = 0.96;
        g.add(box, lid);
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

      // ---- FARM MAP SIGNATURE PROPS ----
      } else if (type === 'chicken') {
        const body = new THREE.Mesh(this._geo('chk_b', () => new THREE.SphereGeometry(0.45, 7, 6)), this._lambert(0xf8fafc)); body.position.y = 0.52;
        const head = new THREE.Mesh(this._geo('chk_h', () => new THREE.SphereGeometry(0.26, 7, 6)), this._lambert(0xf8fafc)); head.position.set(0, 0.92, 0.36);
        const comb = new THREE.Mesh(this._geo('chk_c', () => new THREE.BoxGeometry(0.12, 0.2, 0.24)), this._lambert(0xe03131)); comb.position.set(0, 1.16, 0.36);
        g.add(body, head, comb);
      } else if (type === 'sheep') {
        const wool = new THREE.Mesh(this._geo('shp_w', () => new THREE.IcosahedronGeometry(0.76, 0)), this._lambert(0xf4f1ea, true)); wool.position.y = 0.92;
        const head = new THREE.Mesh(this._geo('shp_h', () => new THREE.BoxGeometry(0.45, 0.42, 0.52)), this._lambert(0x2d3748)); head.position.set(0, 1.05, 0.72);
        const legs = new THREE.Mesh(this._geo('shp_l', () => new THREE.BoxGeometry(0.65, 0.5, 0.85)), this._lambert(0x2d3748)); legs.position.y = 0.25;
        g.add(wool, head, legs);
      } else if (type === 'pumpkin') {
        const body = new THREE.Mesh(this._geo('pmp_b', () => new THREE.SphereGeometry(0.58, 8, 6)), this._lambert(0xe86c1c, true)); body.scale.set(1.15, 0.85, 1.15); body.position.y = 0.48;
        const stem = new THREE.Mesh(this._geo('pmp_s', () => new THREE.CylinderGeometry(0.08, 0.14, 0.34, 5)), this._lambert(0x3b7a33)); stem.position.y = 0.98;
        g.add(body, stem);
      } else if (type === 'wood_post') {
        const p = new THREE.Mesh(this._geo('wp_g', () => new THREE.CylinderGeometry(0.22, 0.26, 1.35, 6)), this._lambert(0x7c4f2b)); p.position.y = 0.68;
        g.add(p);
      } else if (type === 'hay_bale') {
        const bale = new THREE.Mesh(this._geo('hay_g', () => new THREE.CylinderGeometry(1.15, 1.15, 1.8, 10)), this._lambert(0xd9a83c));
        bale.rotation.z = Math.PI * 0.5; bale.position.y = 1.15; g.add(bale);
      } else if (type === 'scarecrow') {
        const post = new THREE.Mesh(this._geo('scr_p', () => new THREE.CylinderGeometry(0.12, 0.14, 2.8, 6)), this._lambert(0x7c4f2b)); post.position.y = 1.4;
        const shirt = new THREE.Mesh(this._geo('scr_s', () => new THREE.BoxGeometry(2.1, 0.65, 0.45)), this._lambert(0xd94848)); shirt.position.y = 1.85;
        const head = new THREE.Mesh(this._geo('scr_h', () => new THREE.SphereGeometry(0.36, 7, 6)), this._lambert(0xe8c474)); head.position.y = 2.48;
        const hat = new THREE.Mesh(this._geo('scr_ht', () => new THREE.ConeGeometry(0.68, 0.45, 7)), this._lambert(0x9c6b30)); hat.position.y = 2.88;
        g.add(post, shirt, head, hat);
      } else if (type === 'wheelbarrow') {
        const tray = new THREE.Mesh(this._geo('wb_t', () => new THREE.BoxGeometry(1.15, 0.58, 1.5)), this._lambert(pick([0x2f9e44, 0xd63636]))); tray.position.y = 0.72;
        const wheel = new THREE.Mesh(this._geo('wb_w', () => new THREE.CylinderGeometry(0.36, 0.36, 0.22, 8)), this._lambert(0x222938)); wheel.rotation.z = Math.PI * 0.5; wheel.position.set(0, 0.36, 0.92);
        g.add(tray, wheel);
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
        const arm1 = new THREE.Mesh(this._geo('wm_a', () => new THREE.BoxGeometry(0.45, 15, 0.3)), armM);
        const arm2 = new THREE.Mesh(this._geo('wm_a2', () => new THREE.BoxGeometry(15, 0.45, 0.3)), armM);
        const sail1 = new THREE.Mesh(this._geo('wm_s1', () => new THREE.BoxGeometry(2.2, 13.5, 0.14)), sailM);
        const sail2 = new THREE.Mesh(this._geo('wm_s2', () => new THREE.BoxGeometry(13.5, 2.2, 0.14)), sailM);
        hub.add(arm1, arm2, sail1, sail2);
        this._spinners.push(hub);
        g.add(tower, cap, hub);
      } else if (type === 'farmhouse') {
        const w = 11.5, h = 9.2, d = 9.5;
        const body = new THREE.Mesh(this._geo('fh_b', () => new THREE.BoxGeometry(w, h, d)), this._houseMats[0]); body.position.y = h * 0.5;
        const roof = new THREE.Mesh(this._geo('fh_r', () => new THREE.ConeGeometry(9.4, 4.5, 4)), this._lambert(0xb54434)); roof.rotation.y = Math.PI * 0.25; roof.position.y = h + 2.25;
        const porch = new THREE.Mesh(this._geo('fh_p', () => new THREE.BoxGeometry(w + 1.2, 0.6, 2.6)), this._lambert(0xc4a480)); porch.position.set(0, 0.3, d * 0.5 + 1.1);
        g.add(body, roof, porch);

      // ---- SNOW MAP SIGNATURE PROPS ----
      } else if (type === 'snowman') {
        const snowM = this._lambert(0xf8fafc);
        const b1 = new THREE.Mesh(this._geo('snm_1', () => new THREE.SphereGeometry(0.62, 8, 6)), snowM); b1.position.y = 0.56;
        const b2 = new THREE.Mesh(this._geo('snm_2', () => new THREE.SphereGeometry(0.42, 8, 6)), snowM); b2.position.y = 1.38;
        const nose = new THREE.Mesh(this._geo('snm_n', () => new THREE.ConeGeometry(0.11, 0.45, 5)), this._lambert(0xf97316)); nose.rotation.x = Math.PI * 0.5; nose.position.set(0, 1.38, 0.48);
        const hat = new THREE.Mesh(this._geo('snm_h', () => new THREE.CylinderGeometry(0.28, 0.36, 0.48, 7)), this._lambert(0x1e293b)); hat.position.y = 1.88;
        g.add(b1, b2, nose, hat);
      } else if (type === 'gift_box') {
        const box = new THREE.Mesh(this._geo('gft_b', () => new THREE.BoxGeometry(1.05, 0.95, 1.05)), this._lambert(pick([0xe03131, 0x2563eb, 0x2f9e44, 0xa855f7]))); box.position.y = 0.48;
        const rib = new THREE.Mesh(this._geo('gft_r', () => new THREE.BoxGeometry(1.1, 1.0, 0.24)), this._lambert(0xfacc15)); rib.position.y = 0.5;
        g.add(box, rib);
      } else if (type === 'candy_cane') {
        const stem = new THREE.Mesh(this._geo('cnd_s', () => new THREE.CylinderGeometry(0.16, 0.16, 1.5, 6)), this._lambert(0xf8fafc)); stem.position.y = 0.75;
        const hook = new THREE.Mesh(this._geo('cnd_h', () => new THREE.TorusGeometry(0.32, 0.15, 6, 8, Math.PI)), this._lambert(0xe03131)); hook.position.set(0.32, 1.5, 0);
        g.add(stem, hook);
      } else if (type === 'sled') {
        const deck = new THREE.Mesh(this._geo('sld_d', () => new THREE.BoxGeometry(1.15, 0.18, 2.2)), this._lambert(0xb85a32)); deck.position.y = 0.42;
        const run = new THREE.Mesh(this._geo('sld_r', () => new THREE.BoxGeometry(1.25, 0.22, 2.3)), this._lambert(0x334155)); run.position.y = 0.18;
        g.add(deck, run);
      } else if (type === 'snow_lantern') {
        const base = new THREE.Mesh(this._geo('sl_b', () => new THREE.CylinderGeometry(0.42, 0.52, 1.4, 6)), this._lambert(0x94a3b8)); base.position.y = 0.7;
        const glow = new THREE.Mesh(this._geo('sl_g', () => new THREE.BoxGeometry(0.65, 0.65, 0.65)), this._lambert(0xfef08a, false, 0xfacc15, 0.7)); glow.position.y = 1.65;
        const cap = new THREE.Mesh(this._geo('sl_c', () => new THREE.ConeGeometry(0.72, 0.45, 6)), this._lambert(0xf1f5f9)); cap.position.y = 2.18;
        g.add(base, glow, cap);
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
        [[-5.2, -5.2], [5.2, -5.2], [-5.2, 5.2], [5.2, 5.2]].forEach(([tx, tz]) => {
          const t = new THREE.Mesh(turG, trimM); t.position.set(tx, 7.5, tz); g.add(t);
        });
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

    _spawnProp(spec) {
      const mesh = this._createPropMesh(spec.type, spec.radius, spec.height);
      const origY = spec.origY || 0;
      mesh.position.set(spec.x, origY, spec.z);
      if (spec.rotY !== undefined) mesh.rotation.y = spec.rotY;
      const isAnimated = spec.isVehicle || spec.type === 'pedestrian' || spec.type === 'tourist' || spec.type === 'winter_person' || spec.type === 'windmill' || (spec.spawnPop < 1);
      if (!isAnimated) { mesh.updateMatrix(); mesh.matrixAutoUpdate = false; }
      this._propGroup.add(mesh);

      const prop = {
        id: this._nextId++,
        mesh, x: spec.x, z: spec.z, radius: spec.radius, height: spec.height,
        score: spec.score, tier: spec.tier, type: spec.type,
        isCar: Boolean(spec.isCar), state: 'IDLE', fallProgress: 0, targetHole: null, origY,
        isVehicle: Boolean(spec.isVehicle), roadAxis: spec.roadAxis || null, roadDir: spec.roadDir || 0, speed: spec.speed || 0,
        spawnPop: spec.spawnPop !== undefined ? spec.spawnPop : 1,
        _cellKey: null, _bobPhase: Math.random() * Math.PI * 2
      };
      if (prop.spawnPop < 1) mesh.scale.setScalar(Math.max(0.05, prop.spawnPop));
      this.props.push(prop);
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
      if (layout === 'coastal') this._populateBeach();
      else if (layout === 'organic') this._populateFarm();
      else if (layout === 'snow_grid') this._populateSnow();
      else this._populateUrban();
    }

    _populateUrban() {
      const H = this.worldHalf;
      this._spawnProp({ type: 'monument', tier: 5, x: 0, z: 0, radius: 11.0, height: 26, score: 250 });
      this._spawnProp({ type: 'clock_tower', tier: 5, x: -76, z: -76, radius: 9.2, height: 25, score: 195 });
      this._spawnProp({ type: 'clock_tower', tier: 5, x: 76, z: 76, radius: 9.2, height: 25, score: 195 });
      [[-22, -22], [22, -22], [-22, 22], [22, 22]].forEach(([fx, fz]) => {
        this._spawnProp({ type: 'fountain', tier: 3, x: fx, z: fz, radius: 3.8, height: 3.6, score: 22 });
      });

      const towerCap = this.mapId === 'park' ? 16 : 34;
      let placed = 0, tries = 0;
      while (placed < towerCap && tries < 500) {
        tries++;
        const x = rand(-195, 195), z = rand(-195, 195);
        if (Math.hypot(x, z) < 38 || this._isOnRoad(x, z, 11.5)) continue;
        const r = rand(8.6, 11.4);
        if (this._overlaps(x, z, r, 2.0)) continue;
        this._spawnProp({ type: 'skyscraper', tier: 5, x, z, radius: r, height: rand(22, 34), score: randInt(130, 235) });
        placed++;
      }

      const parkFill = ['pedestrian', 'flower', 'bush', 'bench', 'tree', 'cafe_table', 'flower', 'pedestrian', 'bush', 'cone'];
      for (const [cx, cz] of PARK_CENTERS) {
        for (let i = 0; i < 36; i++) {
          const ang = (i / 36) * Math.PI * 2 + rand(-0.22, 0.22), dist = rand(4.5, 30);
          const px = cx + Math.cos(ang) * dist, pz = cz + Math.sin(ang) * dist;
          if (Math.abs(px - cx) < 3.4 || Math.abs(pz - cz) < 3.4) continue;
          const t = parkFill[i % parkFill.length];
          const tier = t === 'tree' ? 3 : (t === 'bush' || t === 'cafe_table' ? 2 : 1);
          const r = tier === 3 ? 2.8 : (tier === 2 ? 1.55 : (t === 'bench' ? 1.25 : 0.85));
          if (!this._isOnRoad(px, pz, 1.2) && !this._overlaps(px, pz, r, 0.35)) {
            this._spawnProp({ type: t, tier, x: px, z: pz, radius: r, height: tier === 3 ? 6.5 : 1.6, score: tier === 3 ? 16 : (tier === 2 ? 6 : randInt(1, 3)), rotY: rand(0, Math.PI * 2) });
          }
        }
      }

      this._populateSidewalkRows(H, ['pedestrian', 'flower', 'cone', 'trashcan', 'lamppost', 'pedestrian', 'bench', 'hydrant', 'scooter', 'mailbox', 'flower', 'pedestrian'], false);
      this._populateGridVehicles(['car', 'truck', 'bus']);
      this._populateScatter(170, 290, 480, 400, (x, z) => Math.hypot(x, z) < 34 || PARK_CENTERS.some(([cx, cz]) => Math.abs(x - cx) < 33 && Math.abs(z - cz) < 33));
    }

    _populateBeach() {
      const H = this.worldHalf;
      // Tier 5: Iconic Lighthouses near boardwalk + Beachfront Resorts
      this._spawnProp({ type: 'lighthouse', tier: 5, x: 196, z: -26, radius: 9.2, height: 25, score: 250 });
      this._spawnProp({ type: 'lighthouse', tier: 5, x: 196, z: -195, radius: 9.2, height: 25, score: 220 });
      [[-75, -75], [-75, 75], [75, -75], [75, 75], [-210, -75], [-210, 75]].forEach(([rx, rz]) => {
        this._spawnProp({ type: 'resort', tier: 5, x: rx, z: rz, radius: 10.5, height: 22, score: 210, rotY: Math.PI * 0.5 });
      });

      // Moving speedboats cruising along turquoise ocean strip + floating lifebuoys near shore
      for (let i = 0; i < 14; i++) {
        const dir = i % 2 === 0 ? 1 : -1;
        this._spawnProp({
          type: 'speedboat', tier: 3, x: 245 + (i % 3) * 26, z: -270 + i * 40,
          radius: 3.1, height: 2.0, score: 18, isCar: true, isVehicle: true,
          roadAxis: 'z', roadDir: dir, speed: rand(11, 16), rotY: dir > 0 ? 0 : Math.PI
        });
      }
      for (let z = -260; z <= 260; z += 32) {
        this._spawnProp({ type: 'lifebuoy', tier: 1, x: rand(236, 260), z: z + rand(-6, 6), radius: 0.9, height: 0.5, score: 2 });
      }
      for (const rz of BEACH_ROADS_X) {
        for (let i = 0; i < 4; i++) {
          const dir = i % 2 === 0 ? 1 : -1;
          this._spawnProp({
            type: 'car', tier: 3, x: -270 + i * 145, z: rz + dir * 2.1,
            radius: 3.0, height: 2.0, score: 15, isCar: true, isVehicle: true,
            roadAxis: 'x', roadDir: dir, speed: rand(10, 14), rotY: dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5
          });
        }
      }

      // Dense golden-sand beachfront clusters right along x = 150..204 (around spawn ring r=185!)
      const shoreItems = ['tourist', 'sunbed', 'beach_umbrella', 'lifebuoy', 'starfish', 'surfboard', 'cooler', 'palm_tree'];
      for (let z = -H + 14; z <= H - 14; z += 9) {
        for (let k = 0; k < 3; k++) {
          const x = k === 0 ? rand(182, 204) : (k === 1 ? rand(156, 180) : rand(112, 134));
          const t = shoreItems[(Math.abs(Math.round(z)) + k * 2) % shoreItems.length];
          const tier = t === 'palm_tree' ? 3 : (t === 'beach_umbrella' || t === 'surfboard' || t === 'cooler' ? 2 : 1);
          const r = tier === 3 ? 2.8 : (tier === 2 ? 1.5 : 0.9);
          if (!this._isOnRoad(x, z, 1.2) && !this._overlaps(x, z, r, 0.35)) {
            this._spawnProp({ type: t, tier, x, z, radius: r, height: tier === 3 ? 6.0 : 1.8, score: tier === 3 ? 16 : (tier === 2 ? 6 : randInt(1, 3)), rotY: rand(0, Math.PI * 2) });
          }
        }
      }
      // Scatter remaining tropical bungalows, beach bars, palm groves & shore life (west of boardwalk)
      this._populateScatter(155, 340, 500, 700, (x, z) => x > 180 || Math.hypot(x - 196, z + 26) < 20, -H + 12, 202);
    }

    _populateFarm() {
      const H = this.worldHalf;
      // Tier 5: Rotating Windmills + Grand Farmhouses
      this._spawnProp({ type: 'windmill', tier: 5, x: 0, z: 0, radius: 10.5, height: 24, score: 250 });
      [[-70, -70], [70, -70], [-70, 70], [70, 70]].forEach(([fx, fz], idx) => {
        this._spawnProp({ type: idx % 2 === 0 ? 'farmhouse' : 'windmill', tier: 5, x: fx, z: fz, radius: 10.2, height: 22, score: 210 });
      });

      // Moving tractors along dirt farm roads
      for (const rPos of FARM_ROADS) {
        for (let i = 0; i < 4; i++) {
          const dir = i % 2 === 0 ? 1 : -1;
          this._spawnProp({
            type: 'tractor', tier: 3, x: -260 + i * 160, z: rPos + dir * 2.0,
            radius: 3.1, height: 3.0, score: 18, isCar: true, isVehicle: true,
            roadAxis: 'x', roadDir: dir, speed: rand(9, 13), rotY: dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5
          });
          this._spawnProp({
            type: 'tractor', tier: 3, x: rPos - dir * 2.0, z: -260 + i * 160,
            radius: 3.1, height: 3.0, score: 18, isCar: true, isVehicle: true,
            roadAxis: 'z', roadDir: dir, speed: rand(9, 13), rotY: dir > 0 ? 0 : Math.PI
          });
        }
      }

      // Rich crop-field clusters (pumpkins, hay bales, scarecrows, chickens, sheep)
      const fieldItems = ['pumpkin', 'hay_bale', 'chicken', 'sheep', 'scarecrow', 'pumpkin', 'wood_post'];
      for (const [cx, cz] of FARM_FIELDS) {
        for (let i = 0; i < 28; i++) {
          const x = cx + rand(-38, 38), z = cz + rand(-38, 38);
          const t = fieldItems[i % fieldItems.length];
          const tier = t === 'hay_bale' || t === 'scarecrow' ? 2 : 1;
          const r = tier === 2 ? 1.55 : 0.9;
          if (!this._isOnRoad(x, z, 1.5) && !this._overlaps(x, z, r, 0.45)) {
            this._spawnProp({ type: t, tier, x, z, radius: r, height: 1.5, score: tier === 2 ? 6 : randInt(1, 3), rotY: rand(0, Math.PI * 2) });
          }
        }
      }
      this._populateScatter(145, 310, 440, 560, (x, z) => Math.hypot(x, z) < 38 || FARM_FIELDS.some(([fx, fz]) => Math.abs(x - fx) < 36 && Math.abs(z - fz) < 36));
    }

    _populateSnow() {
      const H = this.worldHalf;
      // Tier 5: Giant Christmas Tree at center of Ice Rink + surrounding Ice Castles
      this._spawnProp({ type: 'xmas_tree', tier: 5, x: 0, z: 0, radius: 10.5, height: 26, score: 250 });
      [[-88, -88], [88, -88], [-88, 88], [88, 88], [-176, 0], [176, 0], [0, -176], [0, 176]].forEach(([cx, cz]) => {
        this._spawnProp({ type: 'ice_castle', tier: 5, x: cx, z: cz, radius: 10.2, height: 23, score: 215 });
      });

      // Skaters / snowmen / gift boxes around the frozen ice rink
      const rinkItems = ['winter_person', 'snowman', 'gift_box', 'candy_cane', 'sled'];
      for (let i = 0; i < 48; i++) {
        const ang = (i / 48) * Math.PI * 2 + rand(-0.1, 0.1), dist = rand(18, 56);
        const x = Math.cos(ang) * dist, z = Math.sin(ang) * dist;
        const t = rinkItems[i % rinkItems.length];
        const tier = t === 'sled' ? 2 : 1;
        const r = tier === 2 ? 1.5 : 0.9;
        if (!this._overlaps(x, z, r, 0.5)) {
          this._spawnProp({ type: t, tier, x, z, radius: r, height: 1.8, score: tier === 2 ? 6 : randInt(1, 3), rotY: rand(0, Math.PI * 2) });
        }
      }

      this._populateSidewalkRows(H, ['winter_person', 'snowman', 'gift_box', 'candy_cane', 'lamppost', 'winter_person', 'bench', 'snow_lantern', 'gift_box'], true);
      this._populateGridVehicles(['snowplow', 'car', 'snowplow']);
      this._populateScatter(165, 310, 440, 440, (x, z) => Math.hypot(x, z) < 68);
    }

    _populateSidewalkRows(H, items, skipCenter) {
      const swOffset = ROAD_WIDTH * 0.5 + 1.85;
      let swIdx = 0;
      for (const rPos of ROAD_POSITIONS) {
        for (let d = -H + 10; d <= H - 10; d += 9) {
          if (ROAD_POSITIONS.some((rp) => Math.abs(d - rp) < 9.5)) continue;
          for (const side of [-1, 1]) {
            const px = d + rand(-0.9, 0.9), pz = rPos + side * swOffset;
            if (skipCenter && Math.hypot(px, pz) < 67) continue;
            const t = items[swIdx++ % items.length];
            const tier = t === 'scooter' || t === 'snow_lantern' ? 2 : 1;
            const r = t === 'bench' ? 1.25 : (tier === 2 ? 1.45 : 0.85);
            if (!this._overlaps(px, pz, r, 0.35)) {
              this._spawnProp({ type: t, tier, x: px, z: pz, radius: r, height: t === 'lamppost' ? 4.6 : 1.6, score: tier === 2 ? 5 : randInt(1, 3), rotY: side > 0 ? Math.PI : 0 });
            }
          }
          if (Math.abs(d) % 18 < 9) {
            for (const side of [-1, 1]) {
              const px = rPos + side * swOffset, pz = d + rand(-0.9, 0.9);
              if (skipCenter && Math.hypot(px, pz) < 67) continue;
              const t = items[swIdx++ % items.length];
              const tier = t === 'scooter' || t === 'snow_lantern' ? 2 : 1;
              const r = t === 'bench' ? 1.25 : (tier === 2 ? 1.45 : 0.85);
              if (!this._overlaps(px, pz, r, 0.35)) {
                this._spawnProp({ type: t, tier, x: px, z: pz, radius: r, height: t === 'lamppost' ? 4.6 : 1.6, score: tier === 2 ? 5 : randInt(1, 3), rotY: side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5 });
              }
            }
          }
        }
      }
    }

    _populateGridVehicles(kinds) {
      const laneOffset = 2.15;
      for (const rPos of ROAD_POSITIONS) {
        for (let i = 0; i < 4; i++) {
          const dir = i % 2 === 0 ? 1 : -1;
          const kind = kinds[i % kinds.length];
          const isBus = kind === 'bus';
          this._spawnProp({
            type: kind, tier: isBus ? 4 : 3, x: -265 + i * 165 + rand(-15, 15), z: rPos + dir * laneOffset,
            radius: isBus ? 5.1 : (kind === 'truck' || kind === 'snowplow' ? 3.8 : 3.1),
            height: isBus ? 3.5 : 2.5, score: isBus ? 48 : 18,
            isCar: true, isVehicle: true, roadAxis: 'x', roadDir: dir,
            speed: isBus ? rand(8, 10.5) : rand(10.5, 14.5), rotY: dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5
          });
          const kind2 = kinds[(i + 1) % kinds.length] === 'bus' ? 'car' : kinds[(i + 1) % kinds.length];
          this._spawnProp({
            type: kind2, tier: 3, x: rPos - dir * laneOffset, z: -265 + i * 165 + rand(-15, 15),
            radius: kind2 === 'truck' || kind2 === 'snowplow' ? 3.8 : 3.1,
            height: 2.5, score: 18, isCar: true, isVehicle: true,
            roadAxis: 'z', roadDir: dir, speed: rand(10, 14), rotY: dir > 0 ? 0 : Math.PI
          });
        }
      }
    }

    _populateScatter(n4, n3, n2, n1, skipT4Fn, minX, maxX) {
      const H = this.worldHalf;
      const xLo = minX !== undefined ? minX : -H + 14;
      const xHi = maxX !== undefined ? maxX : H - 14;
      const th = this.theme;

      let placed = 0, tries = 0;
      while (placed < n4 && tries < n4 * 16) {
        tries++;
        const x = rand(xLo, xHi), z = rand(-H + 14, H - 14);
        if (this._isOnRoad(x, z, 6.8) || (skipT4Fn && skipT4Fn(x, z))) continue;
        const type = pick(th.t4), r = rand(5.1, 6.8);
        if (this._overlaps(x, z, r, 1.1)) continue;
        this._spawnProp({ type, tier: 4, x, z, radius: r, height: rand(6.2, 9.6), score: randInt(42, 74), rotY: pick([0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) });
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
        this._spawnProp({ type, tier: 3, x, z, radius: r, height: 5.5, score: randInt(12, 24), isCar, rotY: isCar ? pick([0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) : rand(0, Math.PI * 2) });
        placed++;
      }
      placed = 0; tries = 0;
      while (placed < n2 && tries < n2 * 10) {
        tries++;
        const x = rand(xLo, xHi), z = rand(-H + 10, H - 10);
        if (this._isOnRoad(x, z, 1.8)) continue;
        const type = th.t2[placed % th.t2.length], r = rand(1.45, 1.95);
        if (this._overlaps(x, z, r, 0.45)) continue;
        this._spawnProp({ type, tier: 2, x, z, radius: r, height: 2.2, score: randInt(4, 8), rotY: rand(0, Math.PI * 2) });
        placed++;
      }
      placed = 0; tries = 0;
      while (placed < n1 && tries < n1 * 10) {
        tries++;
        const x = rand(xLo, xHi), z = rand(-H + 8, H - 8);
        if (this._isOnRoad(x, z, 1.3)) continue;
        const type = th.t1[placed % th.t1.length], r = type === 'bench' ? 1.25 : rand(0.8, 1.0);
        if (this._overlaps(x, z, r, 0.35)) continue;
        this._spawnProp({ type, tier: 1, x, z, radius: r, height: 1.5, score: randInt(1, 3), rotY: rand(0, Math.PI * 2) });
        placed++;
      }
    }

    spawnReplenishWave(count = 90, holes = []) {
      let activeCount = 0;
      for (let i = 0; i < this.props.length; i++) if (this.props[i].state !== 'EATEN') activeCount++;
      const cap = Math.min(count, Math.max(0, 3100 - activeCount));
      if (cap <= 0) return [];
      const H = this.worldHalf - 12;
      const xHi = this.mapId === 'beach' ? 204 : H;
      const activeHoles = Array.isArray(holes) ? holes.filter((h) => h && h.alive !== false) : [];
      const th = this.theme;
      const spawned = [];
      const maxTries = cap * 8;

      for (let t = 0; t < maxTries && spawned.length < cap; t++) {
        const roll = Math.random();
        let tier, type, r, h, score, isCar = false;
        if (roll < 0.45) {
          tier = 1; type = pick(th.t1); r = type === 'bench' ? 1.25 : rand(0.8, 1.05); h = 1.5; score = randInt(1, 3);
        } else if (roll < 0.73) {
          tier = 2; type = pick(th.t2); r = rand(1.45, 1.95); h = 2.2; score = randInt(4, 8);
        } else if (roll < 0.92) {
          tier = 3; type = pick(th.t3); isCar = type === 'car' || type === 'tractor' || type === 'speedboat' || type === 'snowplow';
          r = isCar ? 3.0 : rand(2.8, 3.4); h = 5.5; score = randInt(12, 24);
        } else {
          tier = 4; type = pick(th.t4); r = rand(5.1, 6.8); h = rand(6.2, 9.6); score = randInt(42, 74);
        }
        const x = rand(-H, xHi), z = rand(-H, H);
        if (this._isOnRoad(x, z, r + 1.2)) continue;
        let nearHole = false;
        for (let i = 0; i < activeHoles.length; i++) {
          const hl = activeHoles[i], minD = (hl.radius || 2.5) + r + 8;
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
      if (this._waterTex) this._waterTex.offset.y = (this._waterTex.offset.y + step * 0.14) % 1;
      for (let i = 0; i < this._spinners.length; i++) this._spinners[i].rotation.z += step * 0.85;

      const limit = this.worldHalf - 8;
      const beachXMax = 204;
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
          if (p.spawnPop !== undefined && p.spawnPop < 1) {
            p.spawnPop = Math.min(1, p.spawnPop + step / 0.45);
            const s = p.spawnPop < 1 ? 1 - Math.pow(1 - p.spawnPop, 3) : 1;
            p.mesh.scale.setScalar(Math.max(0.05, s));
            if (p.spawnPop >= 1 && !p.isVehicle && p.type !== 'pedestrian' && p.type !== 'tourist' && p.type !== 'winter_person' && p.type !== 'windmill') {
              p.mesh.updateMatrix(); p.mesh.matrixAutoUpdate = false;
            }
          }
          if ((p.type === 'pedestrian' || p.type === 'tourist' || p.type === 'winter_person') && p.mesh.visible) {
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
