(function (global) {
  'use strict';
  const VC = (global.VortexCity = global.VortexCity || {});

  const ROAD_POSITIONS = [-120, -40, 40, 120];
  const ROAD_WIDTH = 14;
  const SIDEWALK_WIDTH = 3;
  const HALF_CORRIDOR = ROAD_WIDTH * 0.5 + SIDEWALK_WIDTH; // 10

  const PALETTE_BRIGHT = [0xff595e, 0xffca3a, 0x8ac926, 0x1982c4, 0x6a4c93, 0xff924c, 0x2ec4b6, 0xf15bb5];
  const PALETTE_HOUSE = [0xfef3c7, 0xfecdd3, 0xbae6fd, 0xd9f99d, 0xfde68a, 0xe9d5ff, 0xfed7aa, 0xc7d2fe];
  const PALETTE_ROOF = [0xdc2626, 0x2563eb, 0xd97706, 0x059669, 0x7c3aed, 0x475569];
  const PALETTE_TOWER = [0x60a5fa, 0x38bdf8, 0x818cf8, 0x94a3b8, 0x2dd4bf, 0xf472b6];

  function rand(min, max) { return min + Math.random() * (max - min); }
  function randInt(min, max) { return Math.floor(rand(min, max + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  class WorldManager {
    constructor(scene, mapId) {
      const cfg = VC.Config || { WORLD_SIZE: 400, WORLD_HALF: 200, GRID_CELL_SIZE: 20, MAPS: {} };
      this.scene = scene;
      this.mapId = cfg.MAPS && cfg.MAPS[mapId] ? mapId : 'city';
      this.mapCfg = (cfg.MAPS && cfg.MAPS[this.mapId]) || {
        sky: 0x74c7ff, fog: 0xaad8ff, fogNear: 95, fogFar: 285, ground: 0x66bb6a,
        road: 0x3b404c, sidewalk: 0xd8dce3, grass: 0x57b85c, sunColor: 0xfff7e6, sunIntensity: 1.05, hemiSky: 0x99dcff, hemiGround: 0x4b7042
      };
      this.worldSize = cfg.WORLD_SIZE || 400;
      this.worldHalf = cfg.WORLD_HALF || 200;
      this.cellSize = cfg.GRID_CELL_SIZE || 20;

      this.props = [];
      this.grid = new Map();
      this._nextId = 1;
      this._time = 0;
      this._geos = new Map();
      this._mats = new Map();
      this._lights = [];
      this._envGroup = new THREE.Group();
      this._propGroup = new THREE.Group();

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

    _stdMat(color, roughness = 0.75, metalness = 0.08, emissive = 0x000000, emissiveIntensity = 0) {
      const key = `std_${color}_${roughness}_${metalness}_${emissive}_${emissiveIntensity}`;
      return this._mat(key, () => new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity }));
    }

    _basicMat(color) {
      return this._mat(`bas_${color}`, () => new THREE.MeshBasicMaterial({ color }));
    }

    _setupAtmosphere() {
      const m = this.mapCfg;
      this.scene.background = new THREE.Color(m.sky);
      this.scene.fog = new THREE.Fog(m.fog, m.fogNear || 95, m.fogFar || 285);
      const hemi = new THREE.HemisphereLight(m.hemiSky || 0x99dcff, m.hemiGround || 0x4b7042, 0.85);
      hemi.position.set(0, 120, 0);
      const sun = new THREE.DirectionalLight(m.sunColor || 0xfff7e6, m.sunIntensity || 1.05);
      sun.position.set(110, 170, 85);
      const fill = new THREE.DirectionalLight(0xaad4ff, 0.3);
      fill.position.set(-90, 60, -100);
      this._lights.push(hemi, sun, fill);
      this.scene.add(hemi, sun, fill);
    }

    _buildTerrainAndRoads() {
      const S = this.worldSize;
      const H = this.worldHalf;
      const m = this.mapCfg;

      // Base ground
      const ground = new THREE.Mesh(
        this._geo('ground', () => new THREE.PlaneGeometry(S + 140, S + 140)),
        this._stdMat(m.ground, 0.95, 0.0)
      );
      ground.rotation.x = -Math.PI * 0.5;
      ground.position.y = -0.05;
      this._envGroup.add(ground);

      // Outer border curb
      const borderMat = this._stdMat(0x262b36, 0.8, 0.1);
      const bThick = 4;
      const bLong = this._geo('border_h', () => new THREE.BoxGeometry(S + bThick * 2, 1.4, bThick));
      const bSide = this._geo('border_v', () => new THREE.BoxGeometry(bThick, 1.4, S));
      [[-H - bThick * 0.5, 0], [H + bThick * 0.5, 0]].forEach(([z]) => {
        const bm = new THREE.Mesh(bLong, borderMat); bm.position.set(0, 0.5, z); this._envGroup.add(bm);
      });
      [[-H - bThick * 0.5, 0], [H + bThick * 0.5, 0]].forEach(([x]) => {
        const bm = new THREE.Mesh(bSide, borderMat); bm.position.set(x, 0.5, 0); this._envGroup.add(bm);
      });

      // Sidewalk strips under roads + asphalt roads
      const swMat = this._stdMat(m.sidewalk, 0.85, 0.0);
      const rdMat = this._stdMat(m.road, 0.88, 0.04);
      const dashMat = this._basicMat(0xf8fafc);
      const crossMat = this._basicMat(0xe2e8f0);

      const swGeoX = this._geo('sw_x', () => new THREE.PlaneGeometry(S, HALF_CORRIDOR * 2));
      const swGeoZ = this._geo('sw_z', () => new THREE.PlaneGeometry(HALF_CORRIDOR * 2, S));
      const rdGeoX = this._geo('rd_x', () => new THREE.PlaneGeometry(S, ROAD_WIDTH));
      const rdGeoZ = this._geo('rd_z', () => new THREE.PlaneGeometry(ROAD_WIDTH, S));
      const dashGeoX = this._geo('dash_x', () => new THREE.PlaneGeometry(4.2, 0.35));
      const dashGeoZ = this._geo('dash_z', () => new THREE.PlaneGeometry(0.35, 4.2));
      const cwGeoX = this._geo('cw_x', () => new THREE.PlaneGeometry(2.6, 0.85));
      const cwGeoZ = this._geo('cw_z', () => new THREE.PlaneGeometry(0.85, 2.6));

      for (const pos of ROAD_POSITIONS) {
        const swX = new THREE.Mesh(swGeoX, swMat); swX.rotation.x = -Math.PI * 0.5; swX.position.set(0, 0.02, pos); this._envGroup.add(swX);
        const swZ = new THREE.Mesh(swGeoZ, swMat); swZ.rotation.x = -Math.PI * 0.5; swZ.position.set(pos, 0.025, 0); this._envGroup.add(swZ);
        const rdX = new THREE.Mesh(rdGeoX, rdMat); rdX.rotation.x = -Math.PI * 0.5; rdX.position.set(0, 0.05, pos); this._envGroup.add(rdX);
        const rdZ = new THREE.Mesh(rdGeoZ, rdMat); rdZ.rotation.x = -Math.PI * 0.5; rdZ.position.set(pos, 0.055, 0); this._envGroup.add(rdZ);

        // Dashed lane markings (skip intersections)
        for (let d = -H + 8; d <= H - 8; d += 10) {
          if (ROAD_POSITIONS.some((rp) => Math.abs(d - rp) < 11)) continue;
          const dx = new THREE.Mesh(dashGeoX, dashMat); dx.rotation.x = -Math.PI * 0.5; dx.position.set(d, 0.07, pos); this._envGroup.add(dx);
          const dz = new THREE.Mesh(dashGeoZ, dashMat); dz.rotation.x = -Math.PI * 0.5; dz.position.set(pos, 0.07, d); this._envGroup.add(dz);
        }
      }

      // Crosswalks at each intersection
      for (const rx of ROAD_POSITIONS) {
        for (const rz of ROAD_POSITIONS) {
          for (let s = -4.5; s <= 4.5; s += 2.25) {
            const c1 = new THREE.Mesh(cwGeoX, crossMat); c1.rotation.x = -Math.PI * 0.5; c1.position.set(rx + 8.8, 0.072, rz + s); this._envGroup.add(c1);
            const c2 = new THREE.Mesh(cwGeoX, crossMat); c2.rotation.x = -Math.PI * 0.5; c2.position.set(rx - 8.8, 0.072, rz + s); this._envGroup.add(c2);
            const c3 = new THREE.Mesh(cwGeoZ, crossMat); c3.rotation.x = -Math.PI * 0.5; c3.position.set(rx + s, 0.072, rz + 8.8); this._envGroup.add(c3);
            const c4 = new THREE.Mesh(cwGeoZ, crossMat); c4.rotation.x = -Math.PI * 0.5; c4.position.set(rx + s, 0.072, rz - 8.8); this._envGroup.add(c4);
          }
        }
      }

      // Central Plaza / Park pad
      const plazaPad = new THREE.Mesh(
        this._geo('plaza_pad', () => new THREE.PlaneGeometry(58, 58)),
        this._stdMat(this.mapId === 'park' ? m.grass : m.sidewalk, 0.85, 0.0)
      );
      plazaPad.rotation.x = -Math.PI * 0.5;
      plazaPad.position.set(0, 0.04, 0);
      this._envGroup.add(plazaPad);

      const plazaRing = new THREE.Mesh(
        this._geo('plaza_ring', () => new THREE.RingGeometry(15, 22, 28)),
        this._stdMat(this.mapId === 'industrial' ? 0x8d95a3 : m.grass, 0.88, 0.0)
      );
      plazaRing.rotation.x = -Math.PI * 0.5;
      plazaRing.position.set(0, 0.06, 0);
      this._envGroup.add(plazaRing);
    }

    // ---- Mesh builders (shared geometries + materials) ----
    _createPropMesh(type, radius, height) {
      const g = new THREE.Group();
      if (type === 'pedestrian') {
        const shirt = pick(PALETTE_BRIGHT);
        const leg = new THREE.Mesh(this._geo('ped_leg', () => new THREE.BoxGeometry(0.42, 0.65, 0.28)), this._stdMat(0x263238));
        leg.position.y = 0.32;
        const body = new THREE.Mesh(this._geo('ped_body', () => new THREE.BoxGeometry(0.55, 0.72, 0.34)), this._stdMat(shirt));
        body.position.y = 0.96;
        const head = new THREE.Mesh(this._geo('ped_head', () => new THREE.SphereGeometry(0.24, 8, 8)), this._stdMat(0xffd6b0));
        head.position.y = 1.54;
        g.add(leg, body, head);
      } else if (type === 'cone') {
        const base = new THREE.Mesh(this._geo('cone_b', () => new THREE.BoxGeometry(0.95, 0.14, 0.95)), this._stdMat(0xf97316));
        base.position.y = 0.07;
        const cone = new THREE.Mesh(this._geo('cone_c', () => new THREE.ConeGeometry(0.38, 1.05, 8)), this._stdMat(0xff6b00));
        cone.position.y = 0.62;
        const stripe = new THREE.Mesh(this._geo('cone_s', () => new THREE.CylinderGeometry(0.18, 0.26, 0.22, 8)), this._stdMat(0xffffff));
        stripe.position.y = 0.68;
        g.add(base, cone, stripe);
      } else if (type === 'trashcan') {
        const body = new THREE.Mesh(this._geo('trash_b', () => new THREE.CylinderGeometry(0.45, 0.38, 1.15, 8)), this._stdMat(0x2e7d32, 0.55, 0.25));
        body.position.y = 0.58;
        const lid = new THREE.Mesh(this._geo('trash_l', () => new THREE.CylinderGeometry(0.49, 0.49, 0.15, 8)), this._stdMat(0x455a64, 0.5, 0.35));
        lid.position.y = 1.2;
        g.add(body, lid);
      } else if (type === 'bench') {
        const seat = new THREE.Mesh(this._geo('bench_s', () => new THREE.BoxGeometry(2.1, 0.14, 0.72)), this._stdMat(0xb45309));
        seat.position.y = 0.55;
        const back = new THREE.Mesh(this._geo('bench_b', () => new THREE.BoxGeometry(2.1, 0.5, 0.12)), this._stdMat(0x92400e));
        back.position.set(0, 0.88, -0.3);
        const legL = new THREE.Mesh(this._geo('bench_l', () => new THREE.BoxGeometry(0.14, 0.55, 0.62)), this._stdMat(0x334155));
        legL.position.set(-0.82, 0.28, 0);
        const legR = legL.clone(); legR.position.x = 0.82;
        g.add(seat, back, legL, legR);
      } else if (type === 'lamppost') {
        const pole = new THREE.Mesh(this._geo('lamp_p', () => new THREE.CylinderGeometry(0.11, 0.16, 4.4, 6)), this._stdMat(0x334155, 0.5, 0.4));
        pole.position.y = 2.2;
        const arm = new THREE.Mesh(this._geo('lamp_a', () => new THREE.BoxGeometry(0.8, 0.12, 0.12)), this._stdMat(0x334155));
        arm.position.set(0.35, 4.35, 0);
        const bulb = new THREE.Mesh(this._geo('lamp_b', () => new THREE.SphereGeometry(0.28, 8, 6)), this._stdMat(0xfff59d, 0.3, 0, 0xffe082, 0.5));
        bulb.position.set(0.68, 4.2, 0);
        g.add(pole, arm, bulb);
      } else if (type === 'flower') {
        const stem = new THREE.Mesh(this._geo('flw_s', () => new THREE.CylinderGeometry(0.25, 0.38, 0.45, 6)), this._stdMat(0x22c55e));
        stem.position.y = 0.22;
        const bloom = new THREE.Mesh(this._geo('flw_b', () => new THREE.DodecahedronGeometry(0.42, 0)), this._stdMat(pick([0xf43f5e, 0xfacc15, 0xa855f7, 0xfb923c, 0xec4899])));
        bloom.position.y = 0.62;
        g.add(stem, bloom);
      } else if (type === 'fence') {
        const rail = new THREE.Mesh(this._geo('fen_r', () => new THREE.BoxGeometry(3.4, 0.16, 0.14)), this._stdMat(0xe2e8f0));
        rail.position.y = 0.95;
        const rail2 = rail.clone(); rail2.position.y = 0.48;
        const postG = this._geo('fen_p', () => new THREE.BoxGeometry(0.2, 1.3, 0.2));
        const postM = this._stdMat(0xcbd5e1);
        for (let px = -1.5; px <= 1.5; px += 0.75) {
          const p = new THREE.Mesh(postG, postM); p.position.set(px, 0.65, 0); g.add(p);
        }
        g.add(rail, rail2);
      } else if (type === 'bush') {
        const c = pick([0x22c55e, 0x16a34a, 0x4ade80, 0x65a30d]);
        const m = this._stdMat(c, 0.85, 0);
        const s1 = new THREE.Mesh(this._geo('bush_1', () => new THREE.IcosahedronGeometry(1.15, 0)), m);
        s1.position.y = 0.95;
        const s2 = new THREE.Mesh(this._geo('bush_2', () => new THREE.IcosahedronGeometry(0.82, 0)), m);
        s2.position.set(0.75, 0.72, 0.2);
        const s3 = s2.clone(); s3.position.set(-0.7, 0.68, -0.2);
        g.add(s1, s2, s3);
      } else if (type === 'scooter') {
        const col = pick(PALETTE_BRIGHT);
        const body = new THREE.Mesh(this._geo('sct_b', () => new THREE.BoxGeometry(0.75, 0.6, 1.85)), this._stdMat(col, 0.4, 0.2));
        body.position.y = 0.55;
        const stem = new THREE.Mesh(this._geo('sct_s', () => new THREE.BoxGeometry(0.22, 0.95, 0.22)), this._stdMat(0x334155));
        stem.position.set(0, 1.05, 0.72);
        const wGeo = this._geo('sct_w', () => new THREE.CylinderGeometry(0.3, 0.3, 0.22, 8));
        const wMat = this._stdMat(0x1e293b);
        const w1 = new THREE.Mesh(wGeo, wMat); w1.rotation.z = Math.PI * 0.5; w1.position.set(0, 0.3, 0.65);
        const w2 = w1.clone(); w2.position.z = -0.65;
        g.add(body, stem, w1, w2);
      } else if (type === 'sign') {
        const pole = new THREE.Mesh(this._geo('sgn_p', () => new THREE.CylinderGeometry(0.1, 0.1, 3.0, 6)), this._stdMat(0x64748b, 0.5, 0.4));
        pole.position.y = 1.5;
        const board = new THREE.Mesh(this._geo('sgn_b', () => new THREE.BoxGeometry(1.15, 1.15, 0.12)), this._stdMat(pick([0xef4444, 0x3b82f6, 0xfacc15])));
        board.position.y = 2.85;
        g.add(pole, board);
      } else if (type === 'cafe_table') {
        const pole = new THREE.Mesh(this._geo('caf_p', () => new THREE.CylinderGeometry(0.1, 0.1, 2.7, 6)), this._stdMat(0x475569));
        pole.position.y = 1.35;
        const top = new THREE.Mesh(this._geo('caf_t', () => new THREE.CylinderGeometry(1.1, 1.1, 0.14, 10)), this._stdMat(0xf8fafc));
        top.position.y = 0.95;
        const umb = new THREE.Mesh(this._geo('caf_u', () => new THREE.ConeGeometry(1.85, 0.85, 8)), this._stdMat(pick(PALETTE_BRIGHT)));
        umb.position.y = 2.85;
        g.add(pole, top, umb);
      } else if (type === 'car') {
        const col = pick(PALETTE_BRIGHT);
        const chassis = new THREE.Mesh(this._geo('car_b', () => new THREE.BoxGeometry(2.3, 0.95, 4.4)), this._stdMat(col, 0.35, 0.25));
        chassis.position.y = 0.78;
        const cabin = new THREE.Mesh(this._geo('car_c', () => new THREE.BoxGeometry(1.95, 0.82, 2.2)), this._stdMat(0xe0f2fe, 0.2, 0.3));
        cabin.position.set(0, 1.55, -0.2);
        const wGeo = this._geo('car_w', () => new THREE.CylinderGeometry(0.42, 0.42, 0.32, 8));
        const wMat = this._stdMat(0x111827);
        [[-1.15, 1.35], [1.15, 1.35], [-1.15, -1.35], [1.15, -1.35]].forEach(([wx, wz]) => {
          const w = new THREE.Mesh(wGeo, wMat); w.rotation.z = Math.PI * 0.5; w.position.set(wx, 0.42, wz); g.add(w);
        });
        g.add(chassis, cabin);
      } else if (type === 'truck') {
        const cab = new THREE.Mesh(this._geo('trk_c', () => new THREE.BoxGeometry(2.5, 1.9, 1.8)), this._stdMat(pick([0xef4444, 0x2563eb, 0xf59e0b]), 0.4, 0.2));
        cab.position.set(0, 1.35, 2.0);
        const cargo = new THREE.Mesh(this._geo('trk_b', () => new THREE.BoxGeometry(2.65, 2.45, 4.2)), this._stdMat(pick([0xf8fafc, 0xfef08a, 0xbae6fd]), 0.65, 0.1));
        cargo.position.set(0, 1.72, -1.0);
        const wGeo = this._geo('trk_w', () => new THREE.CylinderGeometry(0.5, 0.5, 0.38, 8));
        const wMat = this._stdMat(0x111827);
        [[-1.28, 1.9], [1.28, 1.9], [-1.28, -1.9], [1.28, -1.9]].forEach(([wx, wz]) => {
          const w = new THREE.Mesh(wGeo, wMat); w.rotation.z = Math.PI * 0.5; w.position.set(wx, 0.5, wz); g.add(w);
        });
        g.add(cab, cargo);
      } else if (type === 'tree') {
        const trunk = new THREE.Mesh(this._geo('tr_t', () => new THREE.CylinderGeometry(0.42, 0.62, 2.8, 7)), this._stdMat(0x78350f));
        trunk.position.y = 1.4;
        const leafCol = this.mapId === 'industrial' ? pick([0x65a30d, 0x4d7c0f, 0xd97706]) : pick([0x16a34a, 0x22c55e, 0x15803d, 0x4ade80]);
        const c1 = new THREE.Mesh(this._geo('tr_c1', () => new THREE.ConeGeometry(2.5, 3.6, 7)), this._stdMat(leafCol));
        c1.position.y = 3.8;
        const c2 = new THREE.Mesh(this._geo('tr_c2', () => new THREE.ConeGeometry(1.8, 2.8, 7)), this._stdMat(leafCol));
        c2.position.y = 5.5;
        g.add(trunk, c1, c2);
      } else if (type === 'kiosk') {
        const base = new THREE.Mesh(this._geo('ksk_b', () => new THREE.BoxGeometry(3.4, 2.8, 2.8)), this._stdMat(pick(PALETTE_HOUSE)));
        base.position.y = 1.4;
        const roof = new THREE.Mesh(this._geo('ksk_r', () => new THREE.ConeGeometry(2.8, 1.3, 4)), this._stdMat(pick(PALETTE_BRIGHT)));
        roof.rotation.y = Math.PI * 0.25; roof.position.y = 3.45;
        g.add(base, roof);
      } else if (type === 'fountain') {
        const basin = new THREE.Mesh(this._geo('fnt_b', () => new THREE.CylinderGeometry(3.2, 3.5, 0.85, 12)), this._stdMat(0xe2e8f0));
        basin.position.y = 0.42;
        const water = new THREE.Mesh(this._geo('fnt_w', () => new THREE.CylinderGeometry(2.8, 2.8, 0.65, 12)), this._stdMat(0x38bdf8, 0.15, 0.1, 0x0ea5e9, 0.25));
        water.position.y = 0.56;
        const spire = new THREE.Mesh(this._geo('fnt_s', () => new THREE.CylinderGeometry(0.45, 0.75, 2.6, 8)), this._stdMat(0xcbd5e1));
        spire.position.y = 1.65;
        const jet = new THREE.Mesh(this._geo('fnt_j', () => new THREE.SphereGeometry(0.75, 8, 8)), this._stdMat(0x7dd3fc, 0.2, 0, 0x38bdf8, 0.3));
        jet.position.y = 3.1;
        g.add(basin, water, spire, jet);
      } else if (type === 'house') {
        const floors = randInt(2, 3);
        const h = floors * 3.1;
        const w = radius * 1.45;
        const d = radius * 1.25;
        const wall = new THREE.Mesh(this._geo(`hs_${Math.round(w)}_${Math.round(h)}`, () => new THREE.BoxGeometry(w, h, d)), this._stdMat(pick(PALETTE_HOUSE)));
        wall.position.y = h * 0.5;
        const roof = new THREE.Mesh(this._geo(`hsr_${Math.round(w)}`, () => new THREE.ConeGeometry(w * 0.8, 2.8, 4)), this._stdMat(pick(PALETTE_ROOF)));
        roof.rotation.y = Math.PI * 0.25; roof.position.y = h + 1.4;
        const winBand = new THREE.Mesh(this._geo(`hsw_${Math.round(w)}`, () => new THREE.BoxGeometry(w + 0.12, 1.1, d + 0.12)), this._stdMat(0x93c5fd, 0.2, 0.2));
        winBand.position.y = h * 0.62;
        g.add(wall, roof, winBand);
      } else if (type === 'store') {
        const w = radius * 1.65, h = 5.6, d = radius * 1.3;
        const body = new THREE.Mesh(this._geo(`st_${Math.round(w)}`, () => new THREE.BoxGeometry(w, h, d)), this._stdMat(0xf8fafc));
        body.position.y = h * 0.5;
        const awning = new THREE.Mesh(this._geo(`sta_${Math.round(w)}`, () => new THREE.BoxGeometry(w + 0.5, 1.15, d + 0.5)), this._stdMat(pick(PALETTE_BRIGHT)));
        awning.position.y = h - 0.6;
        const glass = new THREE.Mesh(this._geo(`stg_${Math.round(w)}`, () => new THREE.BoxGeometry(w * 0.8, 2.2, d + 0.14)), this._stdMat(0x38bdf8, 0.2, 0.3));
        glass.position.y = 1.6;
        g.add(body, awning, glass);
      } else if (type === 'bus') {
        const col = pick([0xfacc15, 0xef4444, 0x3b82f6, 0x10b981]);
        const body = new THREE.Mesh(this._geo('bus_b', () => new THREE.BoxGeometry(3.0, 2.9, 9.2)), this._stdMat(col, 0.4, 0.2));
        body.position.y = 1.95;
        const wins = new THREE.Mesh(this._geo('bus_w', () => new THREE.BoxGeometry(3.08, 1.0, 7.8)), this._stdMat(0xe0f2fe, 0.15, 0.3));
        wins.position.y = 2.45;
        const wGeo = this._geo('bus_wh', () => new THREE.CylinderGeometry(0.55, 0.55, 0.4, 8));
        const wMat = this._stdMat(0x111827);
        [[-1.45, 2.9], [1.45, 2.9], [-1.45, -2.9], [1.45, -2.9]].forEach(([wx, wz]) => {
          const w = new THREE.Mesh(wGeo, wMat); w.rotation.z = Math.PI * 0.5; w.position.set(wx, 0.55, wz); g.add(w);
        });
        g.add(body, wins);
      } else if (type === 'warehouse') {
        const w = radius * 1.7, h = 6.8, d = radius * 1.4;
        const body = new THREE.Mesh(this._geo(`wh_${Math.round(w)}`, () => new THREE.BoxGeometry(w, h, d)), this._stdMat(pick([0x94a3b8, 0xb45309, 0x64748b, 0xd97706])));
        body.position.y = h * 0.5;
        const roof = new THREE.Mesh(this._geo(`whr_${Math.round(w)}`, () => new THREE.BoxGeometry(w + 0.4, 0.8, d + 0.4)), this._stdMat(0x334155));
        roof.position.y = h + 0.4;
        const door = new THREE.Mesh(this._geo('wh_d', () => new THREE.BoxGeometry(3.4, 3.6, 0.2)), this._stdMat(0x1e293b));
        door.position.set(0, 1.8, d * 0.5 + 0.05);
        g.add(body, roof, door);
      } else if (type === 'skyscraper') {
        const w = radius * 1.35, h = height;
        const body = new THREE.Mesh(this._geo(`sky_${Math.round(w)}_${Math.round(h)}`, () => new THREE.BoxGeometry(w, h, w)), this._stdMat(pick(PALETTE_TOWER), 0.3, 0.35));
        body.position.y = h * 0.5;
        const cap = new THREE.Mesh(this._geo(`skyc_${Math.round(w)}`, () => new THREE.BoxGeometry(w * 0.65, 2.6, w * 0.65)), this._stdMat(0x334155));
        cap.position.y = h + 1.3;
        const spire = new THREE.Mesh(this._geo('sky_sp', () => new THREE.CylinderGeometry(0.15, 0.45, 5.5, 6)), this._stdMat(0xe2e8f0));
        spire.position.y = h + 4.8;
        g.add(body, cap, spire);
      } else if (type === 'clock_tower') {
        const w = radius * 1.1, h = height;
        const shaft = new THREE.Mesh(this._geo('clk_s', () => new THREE.BoxGeometry(w, h, w)), this._stdMat(0xfef3c7));
        shaft.position.y = h * 0.5;
        const face = new THREE.Mesh(this._geo('clk_f', () => new THREE.BoxGeometry(w + 0.3, 4.2, w + 0.3)), this._stdMat(0x1e293b));
        face.position.y = h - 4.0;
        const dial = new THREE.Mesh(this._geo('clk_d', () => new THREE.BoxGeometry(w + 0.45, 2.6, 2.6)), this._stdMat(0xfacc15, 0.3, 0.1, 0xfde047, 0.3));
        dial.position.y = h - 4.0;
        const spire = new THREE.Mesh(this._geo('clk_sp', () => new THREE.ConeGeometry(w * 0.85, 7.5, 4)), this._stdMat(0x0f766e));
        spire.rotation.y = Math.PI * 0.25; spire.position.y = h + 3.75;
        g.add(shaft, face, dial, spire);
      } else if (type === 'monument') {
        const base = new THREE.Mesh(this._geo('mon_b', () => new THREE.CylinderGeometry(6.5, 7.8, 2.4, 8)), this._stdMat(0xe2e8f0));
        base.position.y = 1.2;
        const obelisk = new THREE.Mesh(this._geo('mon_o', () => new THREE.CylinderGeometry(1.6, 3.6, height - 4, 4)), this._stdMat(0xf59e0b, 0.3, 0.5));
        obelisk.rotation.y = Math.PI * 0.25; obelisk.position.y = (height - 4) * 0.5 + 2.2;
        const tip = new THREE.Mesh(this._geo('mon_t', () => new THREE.OctahedronGeometry(2.4, 0)), this._stdMat(0xfef08a, 0.2, 0.4, 0xfacc15, 0.4));
        tip.position.y = height - 0.5;
        g.add(base, obelisk, tip);
      }
      return g;
    }

    _spawnProp(spec) {
      const mesh = this._createPropMesh(spec.type, spec.radius, spec.height);
      const origY = spec.origY || 0;
      mesh.position.set(spec.x, origY, spec.z);
      if (spec.rotY !== undefined) mesh.rotation.y = spec.rotY;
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
        _cellKey: null,
        _bobPhase: Math.random() * Math.PI * 2
      };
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

    _overlaps(x, z, radius, minGap = 1.0) {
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
      // 1. Tier 5 (~5%): Central Monument + Clock Tower + Skyscrapers around center
      this._spawnProp({ type: 'monument', tier: 5, x: 0, z: 0, radius: 11.5, height: 26, score: 250 });
      this._spawnProp({ type: 'clock_tower', tier: 5, x: -20, z: -20, radius: 9.0, height: 24, score: 190 });
      const towerSpots = [
        [20, -20], [-20, 20], [20, 20],
        [-78, -22], [-78, 22], [78, -22], [78, 22],
        [-22, -78], [22, -78], [-22, 78], [22, 78],
        [-78, -78], [78, -78], [-78, 78], [78, 78],
        [-64, -95], [64, -95], [-64, 95], [64, 95],
        [-95, -64], [95, 64]
      ];
      const towerLimit = this.mapId === 'park' ? 10 : 20;
      for (let i = 0; i < Math.min(towerLimit, towerSpots.length); i++) {
        const [tx, tz] = towerSpots[i];
        const r = rand(8.5, 11.5);
        if (!this._overlaps(tx, tz, r, 2.5)) {
          this._spawnProp({ type: 'skyscraper', tier: 5, x: tx, z: tz, radius: r, height: rand(22, 36), score: randInt(125, 220) });
        }
      }

      // 2. Bait Clusters in all 4 corners (dense Tier 1 for fast start!)
      const corners = [[-162, -162], [162, -162], [-162, 162], [162, 162]];
      const baitTypes = ['cone', 'pedestrian', 'bench', 'flower', 'trashcan'];
      for (const [cx, cz] of corners) {
        for (let i = 0; i < 18; i++) {
          const ang = (i / 18) * Math.PI * 2 + rand(-0.2, 0.2);
          const dist = rand(4, 24);
          const px = cx + Math.cos(ang) * dist;
          const pz = cz + Math.sin(ang) * dist;
          const t = baitTypes[i % baitTypes.length];
          const r = t === 'bench' ? 1.3 : rand(0.75, 1.15);
          if (!this._isOnRoad(px, pz, 1) && !this._overlaps(px, pz, r, 0.8)) {
            this._spawnProp({ type: t, tier: 1, x: px, z: pz, radius: r, height: t === 'pedestrian' ? 1.8 : 1.2, score: randInt(1, 3), rotY: rand(0, Math.PI * 2) });
          }
        }
      }

      // 3. Moving Vehicles along road lanes (Tier 3 cars/trucks + Tier 4 buses)
      const laneOffset = 3.4;
      for (const rPos of ROAD_POSITIONS) {
        // Horizontal roads (moving along X)
        for (let i = 0; i < 4; i++) {
          const dir = i % 2 === 0 ? 1 : -1;
          const x = -175 + i * 95 + rand(-18, 18);
          const z = rPos + dir * laneOffset;
          const kind = i === 3 ? 'bus' : (i === 1 ? 'truck' : 'car');
          const isBus = kind === 'bus';
          this._spawnProp({
            type: kind, tier: isBus ? 4 : 3, x, z,
            radius: isBus ? 5.2 : (kind === 'truck' ? 3.8 : 3.0),
            height: isBus ? 3.2 : (kind === 'truck' ? 2.8 : 2.0),
            score: isBus ? 48 : (kind === 'truck' ? 22 : 15),
            isCar: true, isVehicle: true, roadAxis: 'x', roadDir: dir,
            speed: isBus ? rand(9, 12) : rand(13, 19),
            rotY: dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5
          });
        }
        // Vertical roads (moving along Z)
        for (let i = 0; i < 4; i++) {
          const dir = i % 2 === 0 ? 1 : -1;
          const x = rPos - dir * laneOffset;
          const z = -175 + i * 95 + rand(-18, 18);
          const kind = i === 2 ? 'truck' : 'car';
          this._spawnProp({
            type: kind, tier: 3, x, z,
            radius: kind === 'truck' ? 3.8 : 3.0,
            height: kind === 'truck' ? 2.8 : 2.0,
            score: kind === 'truck' ? 22 : 15,
            isCar: true, isVehicle: true, roadAxis: 'z', roadDir: dir,
            speed: rand(12, 18),
            rotY: dir > 0 ? 0 : Math.PI
          });
        }
      }

      // 4. Tier 4 Buildings (~12%, ~50 props: houses, stores, warehouses)
      const t4Pool = this.mapId === 'industrial'
        ? ['warehouse', 'warehouse', 'store', 'house']
        : (this.mapId === 'park' ? ['house', 'store', 'house'] : ['house', 'house', 'store', 'warehouse']);
      let placedT4 = 0, tries = 0;
      while (placedT4 < 50 && tries < 600) {
        tries++;
        const x = rand(-182, 182), z = rand(-182, 182);
        if (Math.hypot(x, z) < 32 || this._isOnRoad(x, z, 8.5)) continue;
        const type = pick(t4Pool);
        const r = rand(5.2, 7.2);
        if (this._overlaps(x, z, r, 2.2)) continue;
        this._spawnProp({ type, tier: 4, x, z, radius: r, height: rand(6, 10), score: randInt(42, 74), rotY: pick([0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) });
        placedT4++;
      }

      // 5. Tier 3 Static Props (trees, kiosks, fountains) to reach ~18% total
      const t3Pool = this.mapId === 'park' ? ['tree', 'tree', 'tree', 'fountain', 'kiosk'] : ['tree', 'tree', 'kiosk', 'fountain'];
      let placedT3 = 0; tries = 0;
      while (placedT3 < 52 && tries < 600) {
        tries++;
        const x = rand(-186, 186), z = rand(-186, 186);
        if (this._isOnRoad(x, z, 5.5)) continue;
        const type = pick(t3Pool);
        const r = type === 'fountain' ? 3.8 : rand(2.8, 3.6);
        if (this._overlaps(x, z, r, 1.5)) continue;
        this._spawnProp({ type, tier: 3, x, z, radius: r, height: type === 'tree' ? 6.5 : 3.6, score: randInt(12, 24), rotY: rand(0, Math.PI * 2) });
        placedT3++;
      }

      // 6. Tier 2 Props (~27%, ~120 props: fences, bushes, scooters, street signs, cafe tables)
      const t2Pool = ['fence', 'bush', 'scooter', 'sign', 'cafe_table'];
      let placedT2 = 0; tries = 0;
      while (placedT2 < 120 && tries < 1000) {
        tries++;
        const x = rand(-188, 188), z = rand(-188, 188);
        if (this._isOnRoad(x, z, 2.2)) continue;
        const type = t2Pool[placedT2 % t2Pool.length];
        const r = rand(1.65, 2.3);
        if (this._overlaps(x, z, r, 1.0)) continue;
        this._spawnProp({ type, tier: 2, x, z, radius: r, height: type === 'sign' ? 3.4 : 2.2, score: randInt(4, 8), rotY: rand(0, Math.PI * 2) });
        placedT2++;
      }

      // 7. Tier 1 Street & Plaza Props (lampposts, pedestrians, cones, trashcans, benches) to reach ~38%
      const t1Pool = ['pedestrian', 'cone', 'trashcan', 'bench', 'lamppost'];
      let placedT1 = 0; tries = 0;
      while (placedT1 < 105 && tries < 1000) {
        tries++;
        const x = rand(-190, 190), z = rand(-190, 190);
        if (this._isOnRoad(x, z, 1.2)) continue;
        const type = t1Pool[placedT1 % t1Pool.length];
        const r = type === 'bench' ? 1.3 : rand(0.75, 1.25);
        if (this._overlaps(x, z, r, 0.8)) continue;
        this._spawnProp({ type, tier: 1, x, z, radius: r, height: type === 'lamppost' ? 4.4 : 1.6, score: randInt(1, 3), rotY: rand(0, Math.PI * 2) });
        placedT1++;
      }
    }

    // ---- Spatial Hash Grid ----
    _cellKeyFor(x, z) {
      return `${Math.floor(x / this.cellSize)},${Math.floor(z / this.cellSize)}`;
    }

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
          } else if (p.type === 'pedestrian') {
            p.mesh.position.y = p.origY + Math.abs(Math.sin(this._time * 5.5 + p._bobPhase)) * 0.18;
          }
          if (cull) {
            const dx = p.x - cx, dz = p.z - cz;
            const vr = viewRadius + p.radius;
            p.mesh.visible = (dx * dx + dz * dz) <= vr * vr;
          } else {
            p.mesh.visible = true;
          }
        } else {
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
      this._geos.clear();
      this._mats.clear();
      this.props.length = 0;
      this.grid.clear();
    }
  }

  VC.World = { WorldManager };
})(typeof window !== 'undefined' ? window : globalThis);
