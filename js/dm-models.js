/* Thợ Mỏ Địa Tầng 3D - Sculpted Procedural 3D Models (No Boxy Primitives) */
(function (root) {
  'use strict';

  function getTHREE() { return root.THREE; }

  // Deterministic pseudo-random for consistent organic silhouettes
  function hash(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function mkMat(color, opts) {
    const THREE = getTHREE();
    const o = opts || {};
    return new THREE.MeshStandardMaterial({
      color: color !== undefined ? color : 0x888888,
      emissive: o.emissive !== undefined ? o.emissive : 0x000000,
      emissiveIntensity: o.emissiveIntensity !== undefined ? o.emissiveIntensity : 0,
      roughness: o.roughness !== undefined ? o.roughness : 0.7,
      metalness: o.metalness !== undefined ? o.metalness : 0.15,
      side: o.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      transparent: !!o.transparent,
      opacity: o.opacity !== undefined ? o.opacity : 1,
      flatShading: !!o.flatShading
    });
  }

  function sculpt(geo, fn) {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const res = fn(pos.getX(i), pos.getY(i), pos.getZ(i), i);
      if (res) pos.setXYZ(i, res[0], res[1], res[2]);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  function lathe(profile, segs, phiLen) {
    const THREE = getTHREE();
    const pts = profile.map(p => new THREE.Vector2(Math.max(0.002, p[0]), p[1]));
    return new THREE.LatheGeometry(pts, segs || 14, 0, phiLen || Math.PI * 2);
  }

  function extrude(points, depth, bevel, bevelSize, bevelThick) {
    const THREE = getTHREE();
    const shape = new THREE.Shape();
    shape.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) shape.lineTo(points[i][0], points[i][1]);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: depth !== undefined ? depth : 0.1,
      bevelEnabled: bevel !== false,
      bevelThickness: bevelThick !== undefined ? bevelThick : 0.03,
      bevelSize: bevelSize !== undefined ? bevelSize : 0.025,
      bevelSegments: 2,
      curveSegments: 6
    });
    geo.center();
    return geo;
  }

  function tube(pts, radius, tubularSegs, radialSegs, closed) {
    const THREE = getTHREE();
    const vecs = pts.map(p => new THREE.Vector3(p[0], p[1], p[2]));
    const curve = new THREE.CatmullRomCurve3(vecs, !!closed);
    return new THREE.TubeGeometry(curve, tubularSegs || 14, radius || 0.08, radialSegs || 7, !!closed);
  }

  // Tapered organic limb/horn/spine along a curve
  function taperedTube(pts, rStart, rEnd, tubularSegs, radialSegs) {
    const THREE = getTHREE();
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
    const ts = tubularSegs || 12, rs = radialSegs || 7;
    const geo = new THREE.TubeGeometry(curve, ts, 1, rs, false);
    const pos = geo.attributes.position;
    const ring = rs + 1;
    const center = new THREE.Vector3();
    for (let i = 0; i <= ts; i++) {
      const t = i / ts;
      curve.getPointAt(t, center);
      const r = rStart + (rEnd - rStart) * t;
      for (let j = 0; j < ring; j++) {
        const idx = i * ring + j;
        if (idx >= pos.count) continue;
        const dx = pos.getX(idx) - center.x, dy = pos.getY(idx) - center.y, dz = pos.getZ(idx) - center.z;
        pos.setXYZ(idx, center.x + dx * r, center.y + dy * r, center.z + dz * r);
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  function addMesh(parent, geo, mat, x, y, z, rx, ry, rz) {
    const THREE = getTHREE();
    const m = new THREE.Mesh(geo, mat);
    if (x || y || z) m.position.set(x || 0, y || 0, z || 0);
    if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
    parent.add(m);
    return m;
  }

  function addEyePair(parent, z, y, spread, r, color) {
    const THREE = getTHREE();
    const eyeMat = mkMat(color, { emissive: color, emissiveIntensity: 1.8, roughness: 0.15, metalness: 0.1 });
    const g = new THREE.SphereGeometry(r, 8, 7);
    g.scale(1.15, 0.85, 0.75);
    addMesh(parent, g, eyeMat, -spread, y, z);
    addMesh(parent, g, eyeMat, spread, y, z);
    return eyeMat;
  }

  function baseParts(hoverOffset) {
    return { wings: [], legs: [], tail: null, head: null, jaw: null, core: null, crown: null, hoverOffset: hoverOffset || 0 };
  }

  function applyScale(group, def, defaultScale) {
    const s = (def && def.scale) ? def.scale : (defaultScale || 1);
    group.scale.setScalar(s);
  }

  // Faceted irregular boulder via sculpted high-detail icosahedron
  function boulderGeo(radius, detail, seed, sy) {
    const THREE = getTHREE();
    const geo = new THREE.IcosahedronGeometry(radius, detail !== undefined ? detail : 2);
    sculpt(geo, (x, y, z) => {
      const n = 0.82 + 0.34 * Math.sin(x * 3.1 + seed) * Math.cos(z * 2.7 - seed * 0.7) + 0.14 * Math.sin(y * 5.2 + seed * 1.4);
      const fy = (sy !== undefined ? sy : 1) * (y < 0 ? 0.8 : 1.0);
      return [x * n, y * n * fy, z * n];
    });
    return geo;
  }

  // Hexagonal crystal prism tapering to a point
  function crystalSpireGeo(r, h, sides) {
    const THREE = getTHREE();
    const s = sides || 6;
    const prof = [[0.004, 0], [r * 0.92, h * 0.04], [r * 1.05, h * 0.25], [r * 0.88, h * 0.68], [r * 0.42, h * 0.88], [0.004, h]];
    const geo = lathe(prof, s);
    geo.computeVertexNormals();
    return geo;
  }

  // Sharp curved claw/fang
  function clawGeo(len, r, bend) {
    const b = bend !== undefined ? bend : 0.45;
    return taperedTube([[0, 0, 0], [0, -len * 0.35, len * b * 0.3], [0, -len * 0.8, len * b * 0.85], [0, -len, len * b * 1.15]], r, 0.006, 8, 6);
  }

  // Curved wing with bone spars and scalloped membrane
  function buildWingAssembly(span, height, boneMat, memMat, side) {
    const THREE = getTHREE();
    const pivot = new THREE.Group();
    const s = side; // 1 = right (+X), -1 = left (-X)
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(span * 0.42 * s, height * 0.55, span * 0.65 * s, height * 0.42);
    shape.quadraticCurveTo(span * 0.92 * s, height * 0.28, span * s, -height * 0.12);
    shape.quadraticCurveTo(span * 0.78 * s, -height * 0.22, span * 0.72 * s, -height * 0.52);
    shape.quadraticCurveTo(span * 0.55 * s, -height * 0.26, span * 0.44 * s, -height * 0.58);
    shape.quadraticCurveTo(span * 0.28 * s, -height * 0.28, span * 0.18 * s, -height * 0.44);
    shape.quadraticCurveTo(span * 0.08 * s, -height * 0.2, 0, -height * 0.14);
    shape.closePath();

    const memGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.018, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1, curveSegments: 8 });
    memGeo.translate(0, 0, -0.009);
    addMesh(pivot, memGeo, memMat);

    // Leading curved arm bone
    addMesh(pivot, taperedTube([
      [0, 0, 0.01], [span * 0.3 * s, height * 0.35, 0.02], [span * 0.64 * s, height * 0.4, 0.01], [span * 0.98 * s, -height * 0.1, 0]
    ], 0.055, 0.015, 10, 6), boneMat);
    // Finger ribs
    addMesh(pivot, taperedTube([[span * 0.62 * s, height * 0.37, 0.01], [span * 0.72 * s, -height * 0.5, 0]], 0.026, 0.008, 6, 5), boneMat);
    addMesh(pivot, taperedTube([[span * 0.58 * s, height * 0.34, 0.01], [span * 0.44 * s, -height * 0.56, 0]], 0.026, 0.008, 6, 5), boneMat);
    addMesh(pivot, taperedTube([[span * 0.45 * s, height * 0.32, 0.01], [span * 0.18 * s, -height * 0.42, 0]], 0.022, 0.007, 6, 5), boneMat);
    return pivot;
  }

  // ==================== MONSTERS ====================

  function buildCaveBat(def) {
    const THREE = getTHREE();
    const g = new THREE.Group();
    const parts = baseParts(1.35);
    const bodyCol = (def && def.color) || 0x581c87;
    const mat = mkMat(bodyCol, { roughness: 0.85, metalness: 0.05 });
    const furDark = mkMat(0x2e1065, { roughness: 0.95 });
    const accentMat = mkMat(0xd946ef, { emissive: 0xa21caf, emissiveIntensity: 0.9, roughness: 0.4, transparent: true, opacity: 0.84, doubleSide: true });
    const boneMat = mkMat(0x4c1d95, { roughness: 0.6, metalness: 0.15 });
    const fangMat = mkMat(0xf8fafc, { roughness: 0.25 });

    // Sculpted furry teardrop torso oriented slightly upright-forward
    const torsoGeo = lathe([[0.01, -0.45], [0.16, -0.34], [0.28, -0.1], [0.3, 0.15], [0.22, 0.34], [0.01, 0.42]], 14);
    sculpt(torsoGeo, (x, y, z) => {
      const tuft = 1 + 0.08 * Math.sin(y * 18) * Math.cos(Math.atan2(z, x) * 6);
      return [x * tuft, y, z * 1.12 * tuft];
    });
    addMesh(g, torsoGeo, mat, 0, 1.35, 0, 0.55, 0, 0);

    // Tufted chest mane
    const maneGeo = lathe([[0.01, -0.2], [0.26, -0.05], [0.31, 0.1], [0.2, 0.22], [0.01, 0.26]], 12);
    sculpt(maneGeo, (x, y, z) => [x * (1 + 0.12 * Math.sin(Math.atan2(z, x) * 8)), y, z * 0.9]);
    addMesh(g, maneGeo, furDark, 0, 1.48, 0.06, 0.45, 0, 0);

    // Sculpted bat head + pointed snout
    const head = new THREE.Group();
    head.position.set(0, 1.62, 0.26);
    const skullGeo = lathe([[0.01, -0.18], [0.18, -0.14], [0.23, 0.02], [0.19, 0.18], [0.01, 0.24]], 12);
    sculpt(skullGeo, (x, y, z) => [x * 1.05, y * 0.92, z * (z > 0 ? 1.32 : 0.95)]);
    addMesh(head, skullGeo, mat);
    // Pointed ears
    const earGeo = extrude([[-0.08, 0], [0.08, 0], [0.02, 0.34], [-0.04, 0.22]], 0.03, true, 0.012, 0.01);
    addMesh(head, earGeo, furDark, -0.14, 0.28, -0.02, -0.15, 0.2, 0.32);
    addMesh(head, earGeo, furDark, 0.14, 0.28, -0.02, -0.15, -0.2, -0.32);
    // Fanged snout
    addMesh(head, taperedTube([[0, -0.04, 0.16], [0, -0.05, 0.3]], 0.08, 0.035, 6, 7), furDark);
    addMesh(head, clawGeo(0.09, 0.018, 0.1), fangMat, -0.045, -0.06, 0.25);
    addMesh(head, clawGeo(0.09, 0.018, 0.1), fangMat, 0.045, -0.06, 0.25);
    addEyePair(head, 0.2, 0.05, 0.095, 0.042, 0xf43f5e);
    g.add(head);
    parts.head = head;

    // Scalloped bat wings
    const wR = buildWingAssembly(1.15, 0.78, boneMat, accentMat, 1);
    wR.position.set(0.22, 1.48, 0.04);
    wR.rotation.y = -0.18;
    const wL = buildWingAssembly(1.15, 0.78, boneMat, accentMat, -1);
    wL.position.set(-0.22, 1.48, 0.04);
    wL.rotation.y = 0.18;
    g.add(wR, wL);
    parts.wings.push(wL, wR);

    // Tucked clawed hind legs
    for (const s of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(0.11 * s, 1.05, -0.16);
      addMesh(leg, taperedTube([[0, 0, 0], [0.05 * s, -0.18, -0.08], [0.03 * s, -0.32, 0.02]], 0.035, 0.015, 6, 5), boneMat);
      g.add(leg);
      parts.legs.push(leg);
    }

    // Small pointed tail
    const tail = new THREE.Group();
    tail.position.set(0, 1.02, -0.22);
    addMesh(tail, taperedTube([[0, 0, 0], [0, -0.16, -0.22], [0, -0.26, -0.36]], 0.045, 0.008, 7, 5), boneMat);
    g.add(tail);
    parts.tail = tail;

    applyScale(g, def, 0.9);
    return { group: g, mat, accentMat, parts };
  }

  function buildStoneSpider(def) {
    const THREE = getTHREE();
    const g = new THREE.Group();
    const parts = baseParts(0);
    const bodyCol = (def && def.color) || 0x57534e;
    const mat = mkMat(bodyCol, { roughness: 0.88, metalness: 0.18, flatShading: true });
    const darkMat = mkMat(0x292524, { roughness: 0.92, metalness: 0.1 });
    const accentMat = mkMat(0xf59e0b, { emissive: 0xd97706, emissiveIntensity: 1.1, roughness: 0.35 });

    // Ribbed tapered abdomen (rear)
    const abdGeo = lathe([[0.01, -0.62], [0.22, -0.52], [0.46, -0.24], [0.54, 0.08], [0.44, 0.38], [0.2, 0.56], [0.01, 0.62]], 14);
    sculpt(abdGeo, (x, y, z) => {
      const rib = 1 + 0.09 * Math.sin(y * 16);
      return [x * 1.1 * rib, y * 0.85, z * 1.2 * rib];
    });
    addMesh(g, abdGeo, mat, 0, 0.72, -0.58, 1.25, 0, 0);

    // Dorsal rocky ridges & amber venom markings on abdomen
    for (let i = 0; i < 4; i++) {
      const spine = extrude([[-0.12, 0], [0.12, 0], [0, 0.24 - i * 0.03]], 0.06, true, 0.015, 0.01);
      addMesh(g, spine, i % 2 === 0 ? accentMat : darkMat, 0, 1.02 - i * 0.07, -0.34 - i * 0.22, -0.35, 0, 0);
    }

    // Cephalothorax (front body)
    const cepGeo = lathe([[0.01, -0.34], [0.28, -0.24], [0.36, 0.04], [0.3, 0.28], [0.01, 0.38]], 12);
    sculpt(cepGeo, (x, y, z) => [x * 1.12, y * 0.78, z * 1.1]);
    const head = new THREE.Group();
    head.position.set(0, 0.56, 0.26);
    addMesh(head, cepGeo, mat, 0, 0, 0, Math.PI / 2, 0, 0);

    // Cluster of glowing spider eyes
    addEyePair(head, 0.34, 0.08, 0.1, 0.048, 0xfbbf24);
    addEyePair(head, 0.31, 0.11, 0.2, 0.032, 0xef4444);
    addEyePair(head, 0.32, 0.0, 0.055, 0.028, 0xfbbf24);

    // Curved venomous chelicerae / fangs
    const jaw = new THREE.Group();
    jaw.position.set(0, -0.05, 0.32);
    for (const s of [-1, 1]) {
      addMesh(jaw, taperedTube([[0.12 * s, 0, 0], [0.17 * s, -0.14, 0.18], [0.06 * s, -0.28, 0.24]], 0.055, 0.01, 8, 6), darkMat);
      addMesh(jaw, clawGeo(0.11, 0.018, 0.25), accentMat, 0.06 * s, -0.26, 0.22, 0.3, 0, -0.2 * s);
    }
    head.add(jaw);
    g.add(head);
    parts.head = head;
    parts.jaw = jaw;

    // 8 curved multi-segment arched legs
    const zOffsets = [0.22, 0.04, -0.16, -0.36];
    const spreads = [0.9, 0.32, -0.28, -0.82];
    for (let i = 0; i < 4; i++) {
      for (const s of [-1, 1]) {
        const leg = new THREE.Group();
        leg.position.set(0.28 * s, 0.56, zOffsets[i]);
        const dirZ = spreads[i] * 0.65;
        const reach = (i === 0 || i === 3) ? 1.18 : 1.05;
        const legGeo = taperedTube([
          [0, 0, 0],
          [0.36 * s, 0.48, dirZ * 0.4],
          [0.72 * s * reach, 0.18, dirZ * 0.85],
          [0.92 * s * reach, -0.56, dirZ * 1.15]
        ], 0.075, 0.02, 12, 6);
        addMesh(leg, legGeo, darkMat);
        // Armor knee cap
        addMesh(leg, extrude([[-0.06, 0], [0.06, 0], [0, 0.16]], 0.045, true, 0.01, 0.01), mat, 0.36 * s, 0.48, dirZ * 0.4, 0, 0, -0.5 * s);
        g.add(leg);
        parts.legs.push(leg);
      }
    }

    applyScale(g, def, 1.0);
    return { group: g, mat, accentMat, parts };
  }

  function buildToxicSlime(def) {
    const THREE = getTHREE();
    const g = new THREE.Group();
    const parts = baseParts(0);
    const col = (def && def.color) || 0x22c55e;
    const mat = mkMat(col, { emissive: 0x15803d, emissiveIntensity: 0.45, roughness: 0.14, metalness: 0.08, transparent: true, opacity: 0.82 });
    const accentMat = mkMat(0xbef264, { emissive: 0x84cc16, emissiveIntensity: 1.5, roughness: 0.2 });

    // Sculpted rippling dome with flaring skirt
    const domeGeo = lathe([
      [0.01, 0.02], [0.76, 0.0], [0.84, 0.1], [0.74, 0.26], [0.68, 0.56],
      [0.54, 0.86], [0.34, 1.06], [0.14, 1.14], [0.01, 1.16]
    ], 22);
    sculpt(domeGeo, (x, y, z) => {
      const ang = Math.atan2(z, x);
      const skirtWave = y < 0.28 ? 1 + 0.14 * Math.sin(ang * 5) + 0.08 * Math.cos(ang * 8) : 1 + 0.06 * Math.sin(ang * 4 + y * 5);
      const wobbleY = y + (y < 0.12 ? 0.03 * Math.sin(ang * 6) : 0);
      return [x * skirtWave, wobbleY, z * skirtWave];
    });
    const body = addMesh(g, domeGeo, mat, 0, 0, 0);
    parts.head = body;

    // Dripping tendril pseudopods around base
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const r = 0.62;
      const tend = taperedTube([
        [Math.cos(a) * r, 0.32, Math.sin(a) * r],
        [Math.cos(a) * (r + 0.16), 0.12, Math.sin(a) * (r + 0.16)],
        [Math.cos(a) * (r + 0.24), 0.02, Math.sin(a) * (r + 0.24)]
      ], 0.09, 0.035, 8, 6);
      addMesh(g, tend, mat);
    }

    // Floating glowing toxic nucleus + internal bubbles
    const core = new THREE.Group();
    core.position.set(0, 0.52, 0.02);
    const nucGeo = boulderGeo(0.24, 1, 2.3, 0.9);
    addMesh(core, nucGeo, accentMat);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const bR = 0.05 + (i % 3) * 0.025;
      addMesh(core, new THREE.SphereGeometry(bR, 8, 7), accentMat, Math.cos(a) * 0.32, (i - 2) * 0.11, Math.sin(a) * 0.28);
    }
    g.add(core);
    parts.core = core;

    // Expressive sunken dark-ringed glowing eyes
    const eyeMat = mkMat(0x052e16, { roughness: 0.2 });
    const pupilMat = mkMat(0xfef08a, { emissive: 0xfacc15, emissiveIntensity: 1.8 });
    for (const s of [-1, 1]) {
      addMesh(g, new THREE.SphereGeometry(0.095, 8, 7), eyeMat, 0.22 * s, 0.56, 0.6).scale.set(1, 1.15, 0.45);
      addMesh(g, new THREE.SphereGeometry(0.042, 7, 6), pupilMat, 0.21 * s, 0.57, 0.64);
    }

    applyScale(g, def, 1.0);
    return { group: g, mat, accentMat, parts };
  }

  function buildCrystalWisp(def) {
    const THREE = getTHREE();
    const g = new THREE.Group();
    const parts = baseParts(1.2);
    const col = (def && def.color) || 0x38bdf8;
    const mat = mkMat(col, { emissive: 0x0369a1, emissiveIntensity: 0.65, roughness: 0.15, metalness: 0.55, transparent: true, opacity: 0.88, flatShading: true });
    const accentMat = mkMat(0xe0f2fe, { emissive: 0x38bdf8, emissiveIntensity: 1.9, roughness: 0.1, metalness: 0.3 });

    // Central faceted levitating shard body
    const core = new THREE.Group();
    core.position.set(0, 1.25, 0);
    addMesh(core, crystalSpireGeo(0.28, 0.95, 6), mat, 0, -0.1, 0);
    addMesh(core, crystalSpireGeo(0.26, 0.72, 6), mat, 0, -0.1, 0, Math.PI, 0.5, 0);
    addMesh(core, new THREE.OctahedronGeometry(0.19, 0), accentMat, 0, 0.02, 0);
    addEyePair(core, 0.22, 0.12, 0.09, 0.036, 0xffffff);
    g.add(core);
    parts.core = core;
    parts.head = core;

    // Sweeping curved crescent halo blades (wings)
    const bladeShape = [[-0.08, -0.58], [0.06, -0.32], [0.22, 0.05], [0.08, 0.45], [-0.14, 0.68], [0.02, 0.28], [0.04, -0.12]];
    const bladeGeo = extrude(bladeShape, 0.045, true, 0.015, 0.012);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const wp = new THREE.Group();
      wp.position.set(Math.cos(a) * 0.62, 1.28 + Math.sin(a * 2) * 0.08, Math.sin(a) * 0.35);
      wp.rotation.set(0.18 * Math.sin(a), -a + Math.PI / 2, (i % 2 === 0 ? 0.35 : -0.35));
      addMesh(wp, bladeGeo, i % 2 === 0 ? mat : accentMat);
      g.add(wp);
      parts.wings.push(wp);
    }

    // Flowing energy ribbons spiralling downward
    const tail = new THREE.Group();
    tail.position.set(0, 1.0, 0);
    for (let i = 0; i < 3; i++) {
      const off = (i / 3) * Math.PI * 2;
      const ribbon = taperedTube([
        [Math.cos(off) * 0.24, 0, Math.sin(off) * 0.24],
        [Math.cos(off + 1.1) * 0.42, -0.32, Math.sin(off + 1.1) * 0.42],
        [Math.cos(off + 2.2) * 0.26, -0.68, Math.sin(off + 2.2) * 0.26],
        [Math.cos(off + 3.0) * 0.08, -0.95, Math.sin(off + 3.0) * 0.08]
      ], 0.032, 0.006, 12, 5);
      addMesh(tail, ribbon, accentMat);
    }
    g.add(tail);
    parts.tail = tail;

    applyScale(g, def, 0.95);
    return { group: g, mat, accentMat, parts };
  }

  function buildOreGolem(def) {
    const THREE = getTHREE();
    const g = new THREE.Group();
    const parts = baseParts(0);
    const bodyCol = (def && def.color) || 0x64748b;
    const mat = mkMat(bodyCol, { roughness: 0.86, metalness: 0.25, flatShading: true });
    const darkStone = mkMat(0x1e293b, { roughness: 0.92, metalness: 0.2, flatShading: true });
    const accentMat = mkMat(0xf59e0b, { emissive: 0xd97706, emissiveIntensity: 1.5, roughness: 0.25, metalness: 0.5 });

    // Tapered muscular waist + hunched broad torso (Lathe + sculpt)
    const torsoGeo = lathe([
      [0.01, 0.65], [0.36, 0.72], [0.3, 0.95], [0.48, 1.32], [0.68, 1.62], [0.58, 1.88], [0.34, 2.02], [0.01, 2.06]
    ], 12);
    sculpt(torsoGeo, (x, y, z) => {
      const n = 1 + 0.1 * Math.sin(x * 6 + y * 5) * Math.cos(z * 6);
      return [x * 1.18 * n, y, z * (z > 0 ? 0.95 : 1.12) * n];
    });
    addMesh(g, torsoGeo, mat);

    // Glowing ore core heart embedded in chest
    const core = new THREE.Group();
    core.position.set(0, 1.46, 0.44);
    addMesh(core, crystalSpireGeo(0.2, 0.34, 5), accentMat, 0, -0.1, 0, 1.2, 0, 0);
    g.add(core);
    parts.core = core;

    // Angled armored shoulder pauldrons with embedded glowing ore spires
    const pauldronGeo = extrude([[-0.32, -0.16], [0.3, -0.22], [0.42, 0.14], [0.1, 0.34], [-0.28, 0.2]], 0.38, true, 0.05, 0.04);
    for (const s of [-1, 1]) {
      const sh = new THREE.Group();
      sh.position.set(0.76 * s, 1.72, 0);
      sh.rotation.z = -0.35 * s;
      addMesh(sh, pauldronGeo, darkStone);
      addMesh(sh, crystalSpireGeo(0.11, 0.48, 5), accentMat, 0.12 * s, 0.16, 0, 0.2, 0, -0.45 * s);
      addMesh(sh, crystalSpireGeo(0.08, 0.34, 5), accentMat, -0.08 * s, 0.2, -0.1, -0.25, 0, -0.2 * s);
      g.add(sh);
    }

    // Sculpted horned visor head
    const head = new THREE.Group();
    head.position.set(0, 2.02, 0.24);
    const skullGeo = lathe([[0.01, -0.22], [0.22, -0.18], [0.29, 0.04], [0.25, 0.24], [0.01, 0.3]], 10);
    sculpt(skullGeo, (x, y, z) => [x * 1.1, y, z * 1.15]);
    addMesh(head, skullGeo, darkStone);
    // Glowing slit visor
    const visor = extrude([[-0.18, -0.03], [0.18, -0.03], [0.22, 0.04], [-0.22, 0.04]], 0.06, true, 0.01, 0.01);
    addMesh(head, visor, accentMat, 0, 0.03, 0.24);
    // Curved horns
    for (const s of [-1, 1]) {
      addMesh(head, taperedTube([[0.18 * s, 0.14, 0], [0.36 * s, 0.32, 0.08], [0.42 * s, 0.56, 0.22]], 0.07, 0.012, 8, 6), mat);
    }
    g.add(head);
    parts.head = head;

    // Massive curved clawed forearms
    for (const s of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(0.82 * s, 1.54, 0.05);
      addMesh(arm, taperedTube([[0, 0, 0], [0.26 * s, -0.44, 0.16], [0.22 * s, -0.94, 0.36]], 0.2, 0.24, 10, 7), mat);
      // 3 stony claws
      for (let c = -1; c <= 1; c++) {
        addMesh(arm, clawGeo(0.28, 0.048, 0.35), darkStone, (0.22 + c * 0.09) * s, -0.92, 0.42, 0.25, 0, c * 0.12);
      }
      g.add(arm);
      parts.legs.push(arm);
    }

    // Thick pillar-angled stony legs
    for (const s of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(0.32 * s, 0.72, 0);
      addMesh(leg, taperedTube([[0, 0, 0], [0.08 * s, -0.36, 0.05], [0.12 * s, -0.7, -0.02]], 0.22, 0.25, 8, 7), darkStone);
      addMesh(leg, extrude([[-0.16, 0], [0.16, 0], [0.22, 0.14], [-0.14, 0.16]], 0.34, true, 0.03, 0.02), mat, 0.12 * s, -0.66, 0.1, 0, 0, 0);
      g.add(leg);
      parts.legs.push(leg);
    }

    applyScale(g, def, 1.25);
    return { group: g, mat, accentMat, parts };
  }

  function buildMagmaWorm(def) {
    const THREE = getTHREE();
    const g = new THREE.Group();
    const parts = baseParts(0);
    const bodyCol = (def && def.color) || 0x451a03;
    const mat = mkMat(bodyCol, { roughness: 0.78, metalness: 0.25, flatShading: true });
    const accentMat = mkMat(0xf97316, { emissive: 0xea580c, emissiveIntensity: 1.9, roughness: 0.25 });

    // Coiled multi-segment tapered serpent body rising up
    const path = [
      [0, 1.75, 0.62],
      [0, 1.32, 0.42],
      [0.14, 0.85, 0.12],
      [-0.22, 0.42, -0.22],
      [-0.45, 0.22, -0.68],
      [-0.08, 0.2, -1.12],
      [0.42, 0.18, -0.95],
      [0.58, 0.14, -0.45]
    ];
    const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(p[0], p[1], p[2])));
    const segCount = 11;
    const tail = new THREE.Group();
    for (let i = 1; i < segCount; i++) {
      const t = i / segCount;
      const pt = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const r = 0.42 * (1 - t * 0.68);
      const segGeo = lathe([[r * 0.65, -0.18], [r * 1.05, -0.04], [r * 1.02, 0.1], [r * 0.72, 0.2]], 10);
      const seg = new THREE.Mesh(segGeo, mat);
      seg.position.copy(pt);
      seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
      // Glowing magma vent ring between ribs
      const vent = new THREE.Mesh(new THREE.TorusGeometry(r * 0.82, r * 0.14, 6, 10), accentMat);
      vent.position.set(0, -0.12, 0);
      vent.rotation.x = Math.PI / 2;
      seg.add(vent);
      // Dorsal ridge fin
      if (i < 8) {
        addMesh(seg, extrude([[-0.06, 0], [0.06, 0], [0, r * 0.85]], 0.05, true, 0.01, 0.01), accentMat, 0, 0, -r * 0.9, -Math.PI / 2, 0, 0);
      }
      tail.add(seg);
    }
    g.add(tail);
    parts.tail = tail;

    // Flared armored collar + segmented jaw head
    const head = new THREE.Group();
    head.position.set(0, 1.75, 0.62);
    const collarGeo = lathe([[0.28, -0.25], [0.58, -0.02], [0.64, 0.12], [0.42, 0.24]], 10);
    sculpt(collarGeo, (x, y, z) => [x * 1.15, y, z * 0.9]);
    addMesh(head, collarGeo, mat, 0, -0.08, -0.1, 1.15, 0, 0);
    // Glowing maw core
    const core = addMesh(head, new THREE.SphereGeometry(0.24, 10, 8), accentMat, 0, 0, 0.14);
    parts.core = core;
    // 4 curved radial mandibles/fangs
    const jaw = new THREE.Group();
    jaw.position.set(0, 0, 0.22);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const fang = taperedTube([
        [Math.cos(a) * 0.28, Math.sin(a) * 0.28, -0.05],
        [Math.cos(a) * 0.34, Math.sin(a) * 0.34, 0.22],
        [Math.cos(a) * 0.16, Math.sin(a) * 0.16, 0.42]
      ], 0.085, 0.012, 8, 6);
      addMesh(jaw, fang, i % 2 === 0 ? mat : accentMat);
    }
    head.add(jaw);
    addEyePair(head, 0.16, 0.22, 0.24, 0.055, 0xfef08a);
    g.add(head);
    parts.head = head;
    parts.jaw = jaw;

    applyScale(g, def, 1.2);
    return { group: g, mat, accentMat, parts };
  }

  function buildFallbackBeast(def) {
    const g = new THREE.Group();
    const parts = baseParts(0);
    const mat = mkMat((def && def.color) || 0x64748b, { roughness: 0.78, metalness: 0.2, flatShading: true });
    const accentMat = mkMat((def && def.accent) || 0xf59e0b, { emissive: (def && def.accent) || 0xd97706, emissiveIntensity: 1.2 });
    const body = lathe([[0.01, 0.45], [0.42, 0.6], [0.5, 1.05], [0.38, 1.48], [0.01, 1.62]], 12);
    addMesh(g, body, mat);
    const head = new THREE.Group();
    head.position.set(0, 1.62, 0.28);
    addMesh(head, boulderGeo(0.28, 1, 1.7, 0.9), mat);
    addEyePair(head, 0.24, 0.05, 0.12, 0.045, 0xf43f5e);
    g.add(head);
    parts.head = head;
    for (const s of [-1, 1]) {
      addMesh(g, taperedTube([[0.18 * s, 1.8, 0.2], [0.38 * s, 2.1, 0.1]], 0.06, 0.01, 7, 5), accentMat);
      const leg = new THREE.Group();
      leg.position.set(0.26 * s, 0.52, 0);
      addMesh(leg, taperedTube([[0, 0, 0], [0.06 * s, -0.5, 0]], 0.12, 0.14, 6, 6), mat);
      g.add(leg);
      parts.legs.push(leg);
    }
    applyScale(g, def, 1.0);
    return { group: g, mat, accentMat, parts };
  }

  function buildMonsterMesh(def) {
    const id = (def && def.id) || '';
    if (id === 'cave_bat') return buildCaveBat(def);
    if (id === 'stone_spider') return buildStoneSpider(def);
    if (id === 'toxic_slime') return buildToxicSlime(def);
    if (id === 'crystal_wisp') return buildCrystalWisp(def);
    if (id === 'ore_golem') return buildOreGolem(def);
    if (id === 'magma_worm') return buildMagmaWorm(def);
    return buildFallbackBeast(def);
  }

  // ==================== BOSSES ====================

  function buildBossArmorBase(def, opts) {
    const THREE = getTHREE();
    const g = new THREE.Group();
    const parts = baseParts(0);
    const o = opts || {};
    const mat = mkMat((def && def.color) || o.color || 0x57534e, { roughness: o.roughness !== undefined ? o.roughness : 0.65, metalness: o.metalness !== undefined ? o.metalness : 0.35, flatShading: !!o.flat });
    const darkMat = mkMat(o.darkColor || 0x1c1917, { roughness: 0.75, metalness: 0.45, flatShading: !!o.flat });
    const accentMat = mkMat((def && def.accent) || o.accent || 0xf59e0b, { emissive: (def && def.accent) || o.accent || 0xf59e0b, emissiveIntensity: o.emissiveIntensity || 1.6, roughness: 0.2, metalness: 0.5 });

    // Sculpted towering torso
    const torso = lathe([
      [0.01, 0.85], [0.46, 0.92], [0.38, 1.24], [0.68, 1.68], [0.92, 2.08], [0.76, 2.42], [0.44, 2.58], [0.01, 2.64]
    ], 14);
    sculpt(torso, (x, y, z) => {
      const armor = 1 + 0.08 * Math.sin(Math.atan2(z, x) * 6 + y * 3);
      return [x * 1.15 * armor, y, z * (z > 0 ? 0.95 : 1.08) * armor];
    });
    addMesh(g, torso, mat);

    // Chest emblem / core
    const core = new THREE.Group();
    core.position.set(0, 1.92, 0.6);
    addMesh(core, new THREE.OctahedronGeometry(0.28, 0), accentMat);
    addMesh(core, new THREE.TorusGeometry(0.36, 0.055, 6, 12), darkMat);
    g.add(core);
    parts.core = core;

    // Armored belt sash
    addMesh(g, new THREE.TorusGeometry(0.46, 0.11, 7, 14), darkMat, 0, 1.12, 0, Math.PI / 2, 0, 0);

    // Horned/crowned head
    const head = new THREE.Group();
    head.position.set(0, 2.72, 0.2);
    const helm = lathe([[0.01, -0.28], [0.32, -0.22], [0.38, 0.08], [0.32, 0.34], [0.01, 0.44]], 10);
    addMesh(head, helm, darkMat);
    addEyePair(head, 0.34, 0.06, 0.14, 0.065, (def && def.accent) || o.accent || 0xf59e0b);
    // Crown/horns
    const crown = new THREE.Group();
    const hornShape = extrude([[-0.08, 0], [0.08, 0], [0.02, 0.56], [-0.06, 0.38]], 0.06, true, 0.015, 0.01);
    for (let i = -2; i <= 2; i++) {
      addMesh(crown, hornShape, i === 0 ? accentMat : mat, i * 0.13, 0.32, -0.02, -0.15, 0, -i * 0.22);
    }
    head.add(crown);
    parts.crown = crown;
    g.add(head);
    parts.head = head;

    // Broad sculpted shoulder pauldrons
    const pGeo = extrude([[-0.42, -0.22], [0.4, -0.28], [0.56, 0.18], [0.14, 0.48], [-0.36, 0.28]], 0.52, true, 0.06, 0.05);
    for (const s of [-1, 1]) {
      const sh = new THREE.Group();
      sh.position.set(1.06 * s, 2.18, 0);
      sh.rotation.z = -0.32 * s;
      addMesh(sh, pGeo, darkMat);
      addMesh(sh, crystalSpireGeo(0.14, 0.65, 5), accentMat, 0.14 * s, 0.22, 0, 0.2, 0, -0.4 * s);
      g.add(sh);
    }

    // Articulated arms & gauntlets
    for (const s of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(1.12 * s, 1.98, 0.05);
      addMesh(arm, taperedTube([[0, 0, 0], [0.3 * s, -0.56, 0.18], [0.22 * s, -1.16, 0.42]], 0.24, 0.29, 10, 8), mat);
      for (let c = -1; c <= 1; c++) {
        addMesh(arm, clawGeo(0.32, 0.055, 0.35), darkMat, (0.22 + c * 0.1) * s, -1.12, 0.48, 0.2, 0, c * 0.14);
      }
      g.add(arm);
      parts.legs.push(arm);
    }

    // Heavy armored legs
    for (const s of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(0.42 * s, 0.9, 0);
      addMesh(leg, taperedTube([[0, 0, 0], [0.1 * s, -0.46, 0.08], [0.12 * s, -0.88, -0.02]], 0.26, 0.3, 8, 8), darkMat);
      addMesh(leg, extrude([[-0.22, 0], [0.22, 0], [0.26, 0.16], [-0.2, 0.18]], 0.44, true, 0.03, 0.02), mat, 0.12 * s, -0.84, 0.14);
      g.add(leg);
      parts.legs.push(leg);
    }

    return { group: g, mat, accentMat, darkMat, parts };
  }

  function buildCopperBeetleBoss(def) {
    const THREE = getTHREE();
    const g = new THREE.Group();
    const parts = baseParts(0);
    const mat = mkMat((def && def.color) || 0xb45309, { roughness: 0.38, metalness: 0.78 });
    const verdigris = mkMat(0x0f766e, { roughness: 0.65, metalness: 0.35 });
    const accentMat = mkMat((def && def.accent) || 0x2dd4bf, { emissive: 0x14b8a6, emissiveIntensity: 1.5, roughness: 0.2 });

    // Domed segmented beetle carapace
    const shell = lathe([[0.01, -0.95], [0.68, -0.78], [1.05, -0.1], [0.98, 0.56], [0.55, 0.95], [0.01, 1.08]], 16);
    sculpt(shell, (x, y, z) => [x * 1.12, y * 0.78, z * 1.25]);
    addMesh(g, shell, mat, 0, 1.02, -0.18, Math.PI / 2, 0, 0);
    // Split wing-casing ridge & oxidized copper veins
    addMesh(g, tube([[0, 1.65, -0.92], [0, 1.8, -0.15], [0, 1.58, 0.55]], 0.07, 10, 6), accentMat);
    for (const s of [-1, 1]) {
      const wingCover = extrude([[0, -0.6], [0.52 * s, -0.4], [0.72 * s, 0.28], [0.22 * s, 0.66], [0, 0.5]], 0.08, true, 0.03, 0.02);
      const wp = new THREE.Group();
      wp.position.set(0.18 * s, 1.48, -0.15);
      wp.rotation.set(0.3, 0.1 * s, -0.25 * s);
      addMesh(wp, wingCover, verdigris);
      g.add(wp);
      parts.wings.push(wp);
    }

    // Armored head with giant curved rhinoceros horn & pincers
    const head = new THREE.Group();
    head.position.set(0, 0.88, 0.88);
    addMesh(head, boulderGeo(0.46, 1, 3.1, 0.72), verdigris);
    addEyePair(head, 0.38, 0.08, 0.22, 0.068, 0x2dd4bf);
    // Giant swept-up rhino horn
    addMesh(head, taperedTube([[0, 0.12, 0.28], [0, 0.35, 0.85], [0, 0.92, 1.12], [0, 1.26, 0.98]], 0.14, 0.02, 12, 7), mat);
    const jaw = new THREE.Group();
    jaw.position.set(0, -0.12, 0.32);
    for (const s of [-1, 1]) {
      addMesh(jaw, taperedTube([[0.22 * s, 0, 0], [0.46 * s, 0, 0.36], [0.28 * s, 0.04, 0.72]], 0.09, 0.015, 9, 6), accentMat);
    }
    head.add(jaw);
    g.add(head);
    parts.head = head;
    parts.jaw = jaw;
    parts.core = addMesh(g, new THREE.OctahedronGeometry(0.22, 0), accentMat, 0, 1.42, 0.45);

    // 6 heavy beetle legs
    const zs = [0.46, -0.05, -0.62];
    for (let i = 0; i < 3; i++) {
      for (const s of [-1, 1]) {
        const leg = new THREE.Group();
        leg.position.set(0.75 * s, 0.78, zs[i]);
        addMesh(leg, taperedTube([[0, 0, 0], [0.48 * s, 0.34, 0.1 * (1 - i)], [0.85 * s, -0.18, 0.2 * (1 - i)], [0.96 * s, -0.78, 0.25 * (1 - i)]], 0.11, 0.03, 10, 6), verdigris);
        g.add(leg);
        parts.legs.push(leg);
      }
    }

    applyScale(g, def, 1.0);
    return { group: g, mat, accentMat, parts };
  }

  function buildSilverWyrmBoss(def) {
    const THREE = getTHREE();
    const g = new THREE.Group();
    const parts = baseParts(0);
    const mat = mkMat((def && def.color) || 0xcbd5e1, { roughness: 0.24, metalness: 0.88 });
    const darkMat = mkMat(0x334155, { roughness: 0.45, metalness: 0.7 });
    const accentMat = mkMat((def && def.accent) || 0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 1.7, roughness: 0.15 });

    // Coiling metallic silver serpent body
    const pts = [
      [0, 2.75, 0.7], [0, 2.1, 0.32], [0.48, 1.45, 0.0], [0.68, 0.78, -0.48],
      [0.12, 0.35, -1.05], [-0.62, 0.32, -0.82], [-0.78, 0.28, -0.1], [-0.4, 0.22, 0.58]
    ];
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
    const tail = new THREE.Group();
    for (let i = 1; i < 14; i++) {
      const t = i / 14;
      const pt = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const r = 0.52 * (1 - t * 0.65);
      const seg = new THREE.Mesh(lathe([[r * 0.72, -0.22], [r * 1.06, 0], [r * 0.8, 0.22]], 10), i % 2 === 0 ? mat : darkMat);
      seg.position.copy(pt);
      seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
      // Glowing silver fin plate
      if (i < 11) {
        addMesh(seg, extrude([[-0.05, 0], [0.05, 0], [0.02, r * 1.15], [-0.08, r * 0.7]], 0.04, true, 0.01, 0.01), accentMat, 0, 0, -r * 0.85, -Math.PI / 2, 0, 0);
      }
      tail.add(seg);
    }
    g.add(tail);
    parts.tail = tail;

    // Dragon-wyrm head with swept blade fins & jaw
    const head = new THREE.Group();
    head.position.set(0, 2.78, 0.72);
    const snout = lathe([[0.01, -0.45], [0.36, -0.25], [0.42, 0.05], [0.28, 0.45], [0.14, 0.72], [0.01, 0.78]], 10);
    sculpt(snout, (x, y, z) => [x * 1.05, y, z * 0.85]);
    addMesh(head, snout, mat, 0, 0.06, 0.1, Math.PI / 2, 0, 0);
    addEyePair(head, 0.34, 0.2, 0.24, 0.065, 0x38bdf8);
    // Swept metallic crest fins
    for (const s of [-1, 1]) {
      addMesh(head, taperedTube([[0.22 * s, 0.2, -0.1], [0.52 * s, 0.56, -0.45], [0.68 * s, 0.92, -0.82]], 0.09, 0.01, 10, 6), accentMat);
      addMesh(head, extrude([[0, -0.15], [0.45 * s, 0], [0.85 * s, 0.42], [0.2 * s, 0.36]], 0.05, true, 0.015, 0.01), mat, 0.28 * s, -0.02, -0.15, 0, 0.2 * s, 0);
    }
    const jaw = new THREE.Group();
    jaw.position.set(0, -0.12, 0.15);
    addMesh(jaw, extrude([[-0.18, 0], [0.18, 0], [0.08, 0.6], [-0.08, 0.6]], 0.12, true, 0.02, 0.02), darkMat, 0, -0.02, 0.26, Math.PI / 2 - 0.15, 0, 0);
    head.add(jaw);
    g.add(head);
    parts.head = head;
    parts.jaw = jaw;
    parts.core = addMesh(head, new THREE.OctahedronGeometry(0.18, 0), accentMat, 0, 0.05, 0.45);

    applyScale(g, def, 1.0);
    return { group: g, mat, accentMat, parts };
  }

  function buildCrystalQueenBoss(def) {
    const THREE = getTHREE();
    const g = new THREE.Group();
    const parts = baseParts(0.35);
    const mat = mkMat((def && def.color) || 0x06b6d4, { emissive: 0x0e7490, emissiveIntensity: 0.45, roughness: 0.18, metalness: 0.62, flatShading: true });
    const accentMat = mkMat((def && def.accent) || 0xe879f9, { emissive: 0xd946ef, emissiveIntensity: 1.5, roughness: 0.14, metalness: 0.4 });
    const dressMat = mkMat(0x164e63, { roughness: 0.35, metalness: 0.55, transparent: true, opacity: 0.9, flatShading: true });

    // Flowing faceted crystal gown
    const gown = lathe([[0.01, 0.1], [0.95, 0.22], [0.78, 0.72], [0.46, 1.32], [0.34, 1.62], [0.54, 2.08], [0.34, 2.38], [0.01, 2.48]], 12);
    sculpt(gown, (x, y, z) => {
      const flare = y < 1.2 ? 1 + 0.14 * Math.sin(Math.atan2(z, x) * 6) : 1;
      return [x * flare, y, z * flare];
    });
    addMesh(g, gown, dressMat);

    // Floating crystal skirt shards
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      addMesh(g, crystalSpireGeo(0.18, 0.95, 5), i % 2 === 0 ? mat : accentMat, Math.cos(a) * 0.78, 0.38, Math.sin(a) * 0.78, 0.25 * Math.sin(a), a, -0.25 * Math.cos(a));
    }

    // Regal head & towering spire crown
    const head = new THREE.Group();
    head.position.set(0, 2.66, 0.05);
    addMesh(head, lathe([[0.01, -0.2], [0.22, -0.14], [0.25, 0.08], [0.2, 0.26], [0.01, 0.34]], 10), mat);
    addEyePair(head, 0.22, 0.05, 0.095, 0.042, 0xf0abfc);
    const crown = new THREE.Group();
    for (let i = -2; i <= 2; i++) {
      const h = 0.75 - Math.abs(i) * 0.18;
      addMesh(crown, crystalSpireGeo(0.06, h, 5), i === 0 ? accentMat : mat, i * 0.11, 0.22, -0.02, -0.1, 0, -i * 0.22);
    }
    head.add(crown);
    parts.crown = crown;
    g.add(head);
    parts.head = head;

    // Grand crystalline butterfly/seraph wings
    for (const s of [-1, 1]) {
      const wp = new THREE.Group();
      wp.position.set(0.32 * s, 2.02, -0.22);
      const upper = extrude([[0, 0], [0.55 * s, 0.22], [1.45 * s, 0.92], [1.18 * s, -0.08], [0.42 * s, -0.22]], 0.06, true, 0.02, 0.015);
      const lower = extrude([[0, 0], [0.98 * s, -0.18], [0.82 * s, -0.82], [0.22 * s, -0.42]], 0.05, true, 0.02, 0.012);
      addMesh(wp, upper, mat);
      addMesh(wp, lower, accentMat, 0.04 * s, -0.12, -0.02);
      g.add(wp);
      parts.wings.push(wp);
    }

    // Orbiting core diamond
    const core = addMesh(g, new THREE.OctahedronGeometry(0.24, 0), accentMat, 0, 1.92, 0.52);
    parts.core = core;

    applyScale(g, def, 1.0);
    return { group: g, mat, accentMat, parts };
  }

  function buildBossMesh(def) {
    const THREE = getTHREE();
    const id = (def && def.id) || '';
    if (id === 'boss_copper_beetle') return buildCopperBeetleBoss(def);
    if (id === 'boss_silver_wyrm') return buildSilverWyrmBoss(def);
    if (id === 'boss_crystal_queen') return buildCrystalQueenBoss(def);

    if (id === 'boss_stone_warden') {
      const b = buildBossArmorBase(def, { color: 0x78716c, darkColor: 0x292524, accent: 0xf59e0b, roughness: 0.9, metalness: 0.15, flat: true });
      // Add mossy jagged stone monolith spikes on back
      for (let i = -1; i <= 1; i++) {
        addMesh(b.group, crystalSpireGeo(0.22, 1.05 - Math.abs(i) * 0.2, 5), b.darkMat, i * 0.42, 2.0, -0.62, -0.42, 0, -i * 0.2);
      }
      applyScale(b.group, def, 1.0);
      return { group: b.group, mat: b.mat, accentMat: b.accentMat, parts: b.parts };
    }

    if (id === 'boss_iron_juggernaut') {
      const b = buildBossArmorBase(def, { color: 0x94a3b8, darkColor: 0x1e293b, accent: 0xf97316, roughness: 0.38, metalness: 0.85, flat: false });
      // Furnace smokestacks on back
      for (const s of [-1, 1]) {
        addMesh(b.group, taperedTube([[0.46 * s, 2.25, -0.45], [0.58 * s, 2.95, -0.58]], 0.16, 0.22, 6, 8), b.darkMat);
        addMesh(b.group, new THREE.SphereGeometry(0.14, 8, 6), b.accentMat, 0.58 * s, 3.0, -0.58);
      }
      applyScale(b.group, def, 1.0);
      return { group: b.group, mat: b.mat, accentMat: b.accentMat, parts: b.parts };
    }

    if (id === 'boss_gold_colossus') {
      const b = buildBossArmorBase(def, { color: 0xfacc15, darkColor: 0x713f12, accent: 0xfef08a, roughness: 0.22, metalness: 0.92, flat: false });
      // Solar halo ring behind head
      const halo = new THREE.Group();
      halo.position.set(0, 2.65, -0.45);
      addMesh(halo, new THREE.TorusGeometry(0.95, 0.08, 8, 20), b.accentMat);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        addMesh(halo, extrude([[-0.06, 0], [0.06, 0], [0, 0.42]], 0.04, true, 0.01, 0.01), b.mat, Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0, 0, 0, a - Math.PI / 2);
      }
      b.group.add(halo);
      b.parts.wings.push(halo);
      applyScale(b.group, def, 1.0);
      return { group: b.group, mat: b.mat, accentMat: b.accentMat, parts: b.parts };
    }

    if (id === 'boss_diamond_sentinel') {
      const b = buildBossArmorBase(def, { color: 0x38bdf8, darkColor: 0x0c4a6e, accent: 0xe0f2fe, roughness: 0.14, metalness: 0.72, flat: true, emissiveIntensity: 1.9 });
      // Floating diamond sentinel shields/wings
      for (const s of [-1, 1]) {
        const wp = new THREE.Group();
        wp.position.set(0.85 * s, 2.35, -0.45);
        addMesh(wp, extrude([[0, -0.65], [0.55 * s, 0], [0.22 * s, 0.85], [-0.15 * s, 0.25]], 0.08, true, 0.03, 0.02), b.accentMat);
        b.group.add(wp);
        b.parts.wings.push(wp);
      }
      applyScale(b.group, def, 1.0);
      return { group: b.group, mat: b.mat, accentMat: b.accentMat, parts: b.parts };
    }

    if (id === 'boss_magma_sovereign') {
      const b = buildBossArmorBase(def, { color: 0x7f1d1d, darkColor: 0x1c0a09, accent: 0xf97316, roughness: 0.55, metalness: 0.35, flat: true, emissiveIntensity: 2.1 });
      // Sweeping volcanic dragon wings
      const wingMem = mkMat(0xea580c, { emissive: 0xc2410c, emissiveIntensity: 1.2, roughness: 0.4, transparent: true, opacity: 0.86, doubleSide: true });
      for (const s of [-1, 1]) {
        const wp = buildWingAssembly(1.95, 1.35, b.darkMat, wingMem, s);
        wp.position.set(0.65 * s, 2.28, -0.38);
        wp.rotation.y = -0.32 * s;
        b.group.add(wp);
        b.parts.wings.push(wp);
      }
      // Flaming tail
      const tail = new THREE.Group();
      tail.position.set(0, 1.1, -0.45);
      addMesh(tail, taperedTube([[0, 0, 0], [0, -0.35, -0.78], [0, 0.12, -1.45]], 0.24, 0.04, 10, 7), b.darkMat);
      addMesh(tail, extrude([[-0.18, 0], [0.18, 0], [0, 0.46]], 0.06, true, 0.015, 0.01), b.accentMat, 0, 0.18, -1.45, -0.6, 0, 0);
      b.group.add(tail);
      b.parts.tail = tail;
      applyScale(b.group, def, 1.0);
      return { group: b.group, mat: b.mat, accentMat: b.accentMat, parts: b.parts };
    }

    // Default: boss_void_golem or fallback
    const b = buildBossArmorBase(def, { color: 0x3b0764, darkColor: 0x090514, accent: 0xc084fc, roughness: 0.48, metalness: 0.52, flat: true, emissiveIntensity: 1.8 });
    for (const s of [-1, 1]) {
      const wp = new THREE.Group();
      wp.position.set(0.75 * s, 2.35, -0.45);
      addMesh(wp, extrude([[0, 0], [0.7 * s, 0.6], [1.15 * s, 0.05], [0.55 * s, -0.55]], 0.06, true, 0.02, 0.015), b.accentMat);
      b.group.add(wp);
      b.parts.wings.push(wp);
    }
    applyScale(b.group, def, 1.0);
    return { group: b.group, mat: b.mat, accentMat: b.accentMat, parts: b.parts };
  }

  // ==================== ORES ====================

  function buildOreMesh(type, def, isBarrier) {
    const THREE = getTHREE();
    const g = new THREE.Group();
    const key = isBarrier ? 'barrier' : (type || (def && def.id) || 'coal');
    const col = (def && def.color) !== undefined ? def.color : 0x64748b;
    const emi = (def && def.emissive) !== undefined ? def.emissive : 0x000000;

    if (key === 'barrier') {
      const mat = mkMat(col || 0x475569, { roughness: 0.94, metalness: 0.1, flatShading: true });
      const oreMat = mkMat(0x334155, { roughness: 0.96, metalness: 0.12, flatShading: true });
      const coreMat = mkMat(0x64748b, { roughness: 0.9, metalness: 0.15, flatShading: true });
      // Jagged striated basalt wall slab
      const slabGeo = extrude([[-1.15, 0], [-0.92, 1.55], [-0.28, 1.98], [0.46, 1.82], [1.05, 1.38], [1.18, 0]], 0.95, true, 0.09, 0.08);
      addMesh(g, slabGeo, mat, 0, 0.95, 0);
      for (let i = -1; i <= 1; i++) {
        addMesh(g, boulderGeo(0.55, 1, 1.2 + i * 2.1, 1.35), i === 0 ? coreMat : oreMat, i * 0.58, 0.58, 0.12 * i);
      }
      return { group: g, mat, oreMat, coreMat };
    }

    if (key === 'coal') {
      const mat = mkMat(0x1f2024, { roughness: 0.96, metalness: 0.08, flatShading: true });
      const oreMat = mkMat(0x111215, { roughness: 0.82, metalness: 0.22, flatShading: true });
      const coreMat = mkMat(0x3f3f46, { roughness: 0.9, metalness: 0.15, flatShading: true });
      addMesh(g, boulderGeo(0.86, 1, 0.9, 0.72), mat, 0, 0.56, 0);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        addMesh(g, extrude([[-0.38, 0], [0.32, 0.06], [0.24, 0.42], [-0.28, 0.36]], 0.32, true, 0.04, 0.03), i % 2 === 0 ? oreMat : coreMat, Math.cos(a) * 0.35, 0.62 + i * 0.08, Math.sin(a) * 0.32, 0.3 * i, a, 0.2);
      }
      return { group: g, mat, oreMat, coreMat };
    }

    if (key === 'copper') {
      const mat = mkMat(0x5c3a2a, { roughness: 0.9, metalness: 0.12, flatShading: true });
      const oreMat = mkMat(col || 0xd97736, { emissive: emi || 0x7c2d12, emissiveIntensity: 0.28, roughness: 0.36, metalness: 0.78 });
      const coreMat = mkMat(0x2dd4bf, { emissive: 0x0f766e, emissiveIntensity: 0.25, roughness: 0.62, metalness: 0.28 });
      addMesh(g, boulderGeo(0.82, 2, 2.2, 0.85), mat, 0, 0.62, 0);
      // Curved oxidized green-teal & copper ribbons
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const vein = tube([
          [Math.cos(a) * 0.55, 0.18, Math.sin(a) * 0.55],
          [Math.cos(a + 0.5) * 0.76, 0.62, Math.sin(a + 0.5) * 0.76],
          [Math.cos(a + 1.0) * 0.44, 1.08, Math.sin(a + 1.0) * 0.44]
        ], 0.085, 10, 6);
        addMesh(g, vein, i === 1 ? coreMat : oreMat);
      }
      return { group: g, mat, oreMat, coreMat };
    }

    if (key === 'iron') {
      const mat = mkMat(0x334155, { roughness: 0.88, metalness: 0.25, flatShading: true });
      const oreMat = mkMat(col || 0xcbd5e1, { emissive: emi || 0x475569, emissiveIntensity: 0.2, roughness: 0.32, metalness: 0.86 });
      const coreMat = mkMat(0x64748b, { roughness: 0.42, metalness: 0.78, flatShading: true });
      // Heavy stepped hematite plates
      for (let i = 0; i < 4; i++) {
        const w = 0.78 - i * 0.12;
        const plate = extrude([[-w, 0], [w * 0.9, 0.04], [w * 0.75, 0.32], [-w * 0.8, 0.28]], 0.72 - i * 0.1, true, 0.035, 0.03);
        addMesh(g, plate, i % 2 === 0 ? oreMat : mat, (i - 1.5) * 0.08, 0.2 + i * 0.26, (i % 2 === 0 ? 0.06 : -0.06), 0.08 * (i % 2 ? 1 : -1), i * 0.45, 0.06 * (i - 1));
      }
      return { group: g, mat, oreMat, coreMat };
    }

    if (key === 'silver') {
      const mat = mkMat(0x1e293b, { roughness: 0.88, metalness: 0.2, flatShading: true });
      const oreMat = mkMat(col || 0xe2e8f0, { emissive: emi || 0x64748b, emissiveIntensity: 0.3, roughness: 0.18, metalness: 0.94 });
      const coreMat = mkMat(0xf8fafc, { emissive: 0x94a3b8, emissiveIntensity: 0.4, roughness: 0.12, metalness: 0.96 });
      addMesh(g, boulderGeo(0.7, 1, 4.1, 0.6), mat, 0, 0.38, 0);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const h = 0.75 + hash(i + 3) * 0.52;
        addMesh(g, crystalSpireGeo(0.14, h, 6), i % 2 === 0 ? oreMat : coreMat, Math.cos(a) * 0.28, 0.4, Math.sin(a) * 0.28, Math.sin(a) * 0.38, a, -Math.cos(a) * 0.38);
      }
      return { group: g, mat, oreMat, coreMat };
    }

    if (key === 'gold') {
      const mat = mkMat(0x27272a, { roughness: 0.9, metalness: 0.12, flatShading: true });
      const oreMat = mkMat(col || 0xfacc15, { emissive: emi || 0xa16207, emissiveIntensity: 0.42, roughness: 0.2, metalness: 0.95 });
      const coreMat = mkMat(0xfef08a, { emissive: 0xeab308, emissiveIntensity: 0.65, roughness: 0.15, metalness: 0.95 });
      addMesh(g, boulderGeo(0.82, 2, 5.4, 0.8), mat, 0, 0.56, 0);
      // Rounded gleaming gold nuggets studded on rock
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const r = 0.48 + hash(i * 3) * 0.22;
        const y = 0.4 + hash(i + 1) * 0.55;
        addMesh(g, boulderGeo(0.18 + hash(i) * 0.1, 1, i * 1.9, 0.85), i === 0 ? coreMat : oreMat, Math.cos(a) * r, y, Math.sin(a) * r);
      }
      addMesh(g, tube([[-0.5, 0.3, 0.55], [0, 0.72, 0.68], [0.46, 0.95, 0.28]], 0.055, 8, 6), coreMat);
      return { group: g, mat, oreMat, coreMat };
    }

    if (key === 'quartz') {
      const mat = mkMat(0x3f3f46, { roughness: 0.88, metalness: 0.12, flatShading: true });
      const oreMat = mkMat(col || 0xfce7f3, { emissive: emi || 0xf472b6, emissiveIntensity: 0.38, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.86, flatShading: true });
      const coreMat = mkMat(0xffffff, { emissive: 0xfbcfe8, emissiveIntensity: 0.55, roughness: 0.08, metalness: 0.2 });
      addMesh(g, boulderGeo(0.68, 1, 6.2, 0.58), mat, 0, 0.36, 0);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + 0.2;
        const tilt = i === 0 ? 0 : 0.42;
        addMesh(g, crystalSpireGeo(0.13 + (i === 0 ? 0.07 : 0), 0.72 + (i === 0 ? 0.58 : hash(i) * 0.38), 6), i % 3 === 0 ? coreMat : oreMat, Math.cos(a) * (i === 0 ? 0 : 0.24), 0.38, Math.sin(a) * (i === 0 ? 0 : 0.24), Math.sin(a) * tilt, a, -Math.cos(a) * tilt);
      }
      return { group: g, mat, oreMat, coreMat };
    }

    if (key === 'emerald') {
      const mat = mkMat(0x1f2e28, { roughness: 0.92, metalness: 0.1, flatShading: true });
      const oreMat = mkMat(col || 0x10b981, { emissive: emi || 0x065f46, emissiveIntensity: 0.55, roughness: 0.14, metalness: 0.32, transparent: true, opacity: 0.92, flatShading: true });
      const coreMat = mkMat(0x6ee7b7, { emissive: 0x10b981, emissiveIntensity: 0.9, roughness: 0.1, metalness: 0.35 });
      addMesh(g, boulderGeo(0.74, 1, 7.3, 0.62), mat, 0, 0.4, 0);
      addMesh(g, crystalSpireGeo(0.24, 1.38, 6), coreMat, 0, 0.38, 0);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        addMesh(g, crystalSpireGeo(0.15, 0.85 + hash(i + 8) * 0.35, 6), oreMat, Math.cos(a) * 0.34, 0.36, Math.sin(a) * 0.34, Math.sin(a) * 0.36, a, -Math.cos(a) * 0.36);
      }
      return { group: g, mat, oreMat, coreMat };
    }

    if (key === 'diamond') {
      const mat = mkMat(0x0f172a, { roughness: 0.86, metalness: 0.25, flatShading: true });
      const oreMat = mkMat(col || 0x38bdf8, { emissive: emi || 0x0284c7, emissiveIntensity: 0.65, roughness: 0.08, metalness: 0.45, transparent: true, opacity: 0.92, flatShading: true });
      const coreMat = mkMat(0xe0f2fe, { emissive: 0x38bdf8, emissiveIntensity: 1.25, roughness: 0.06, metalness: 0.5, flatShading: true });
      addMesh(g, boulderGeo(0.72, 1, 8.1, 0.6), mat, 0, 0.36, 0);
      // Brilliant double-pyramid diamond cluster
      addMesh(g, new THREE.OctahedronGeometry(0.46, 0), coreMat, 0, 0.95, 0, 0.15, 0.4, 0.1);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.5;
        addMesh(g, new THREE.OctahedronGeometry(0.24 + (i % 2) * 0.06, 0), oreMat, Math.cos(a) * 0.42, 0.62, Math.sin(a) * 0.42, a * 0.5, a, 0.2);
      }
      return { group: g, mat, oreMat, coreMat };
    }

    if (key === 'uranium') {
      const mat = mkMat(0x1e201e, { roughness: 0.92, metalness: 0.22, flatShading: true });
      const oreMat = mkMat(col || 0x84cc16, { emissive: emi || 0x65a30d, emissiveIntensity: 1.35, roughness: 0.2, metalness: 0.35, flatShading: true });
      const coreMat = mkMat(0xd9f99d, { emissive: 0x84cc16, emissiveIntensity: 2.0, roughness: 0.12, metalness: 0.25 });
      addMesh(g, boulderGeo(0.76, 1, 9.5, 0.68), mat, 0, 0.44, 0);
      // Neon-green glowing hexagonal radioactive crystal rods
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const rod = lathe([[0.01, 0], [0.11, 0.04], [0.11, 0.92], [0.01, 0.98]], 6);
        const rx = i === 0 ? 0 : Math.cos(a) * 0.32, rz = i === 0 ? 0 : Math.sin(a) * 0.32;
        addMesh(g, rod, i === 0 ? coreMat : oreMat, rx, 0.36, rz, i === 0 ? 0 : Math.sin(a) * 0.28, a, i === 0 ? 0 : -Math.cos(a) * 0.28);
      }
      return { group: g, mat, oreMat, coreMat };
    }

    // Default / 'core' geode
    const mat = mkMat(0x180909, { roughness: 0.92, metalness: 0.18, flatShading: true });
    const oreMat = mkMat(col || 0xff5722, { emissive: emi || 0xff3d00, emissiveIntensity: 1.65, roughness: 0.24, metalness: 0.3 });
    const coreMat = mkMat(0xfef08a, { emissive: 0xf97316, emissiveIntensity: 2.2, roughness: 0.15, metalness: 0.2 });
    // Cracked obsidian geode shell halves
    addMesh(g, boulderGeo(0.84, 2, 11.2, 0.85), mat, -0.22, 0.68, 0).scale.set(0.65, 1, 1);
    addMesh(g, boulderGeo(0.84, 2, 13.7, 0.85), mat, 0.24, 0.68, -0.08).scale.set(0.65, 1, 1);
    // Pulsing magma heart + bursting curved tendrils
    addMesh(g, new THREE.OctahedronGeometry(0.36, 1), coreMat, 0, 0.78, 0.08);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      addMesh(g, taperedTube([
        [0, 0.75, 0.08],
        [Math.cos(a) * 0.48, 0.95, Math.sin(a) * 0.48],
        [Math.cos(a) * 0.72, 1.32, Math.sin(a) * 0.72]
      ], 0.07, 0.015, 8, 6), oreMat);
    }
    return { group: g, mat, oreMat, coreMat };
  }

  // ==================== SURFACE MINE ENTRANCE ====================

  function buildMineEntrance() {
    const THREE = getTHREE();
    const group = new THREE.Group();
    const woodMat = mkMat(0x6b4423, { roughness: 0.9, metalness: 0.05 });
    const woodDark = mkMat(0x3f2612, { roughness: 0.94, metalness: 0.05 });
    const stoneMat = mkMat(0x57534e, { roughness: 0.92, metalness: 0.1, flatShading: true });
    const darkRock = mkMat(0x292524, { roughness: 0.96, metalness: 0.08, flatShading: true });
    const ironMat = mkMat(0x475569, { roughness: 0.45, metalness: 0.82 });
    const voidMat = mkMat(0x050507, { roughness: 1, metalness: 0 });
    const lanternMat = mkMat(0xfde68a, { emissive: 0xf59e0b, emissiveIntensity: 2.2, roughness: 0.2 });

    // Rocky hillside mound framing the portal
    addMesh(group, boulderGeo(2.8, 2, 1.4, 0.85), stoneMat, -2.5, 1.4, -1.8);
    addMesh(group, boulderGeo(2.7, 2, 3.8, 0.88), stoneMat, 2.5, 1.35, -1.7);
    addMesh(group, boulderGeo(3.2, 2, 5.1, 0.7), darkRock, 0, 2.85, -2.4);

    // Arched stone tunnel portal surround
    const archPts = [[-1.65, 0], [-1.65, 2.1], [-1.35, 3.0], [-0.55, 3.45], [0.55, 3.45], [1.35, 3.0], [1.65, 2.1], [1.65, 0]];
    addMesh(group, tube(archPts.map(p => [p[0], p[1], -0.4]), 0.42, 20, 8), stoneMat);
    // Dark tunnel interior void
    const gate = addMesh(group, extrude([[-1.3, 0], [-1.3, 1.95], [-0.95, 2.75], [0, 3.05], [0.95, 2.75], [1.3, 1.95], [1.3, 0]], 0.9, false), voidMat, 0, 1.5, -1.0);

    // Heavy timber portal frame (beams + angled braces)
    for (const s of [-1, 1]) {
      addMesh(group, new THREE.CylinderGeometry(0.18, 0.2, 3.4, 8), woodMat, 1.52 * s, 1.7, 0.28);
      addMesh(group, taperedTube([[1.5 * s, 2.4, 0.28], [0.9 * s, 3.15, 0.28]], 0.11, 0.1, 5, 6), woodDark);
    }
    addMesh(group, new THREE.CylinderGeometry(0.18, 0.18, 3.8, 8), woodMat, 0, 3.25, 0.28, 0, 0, Math.PI / 2);

    // A-frame headframe tower with pulley wheel
    for (const s of [-1, 1]) {
      addMesh(group, taperedTube([[1.65 * s, 0, 0.95], [0.75 * s, 5.1, 0.05]], 0.15, 0.11, 6, 7), woodDark);
      addMesh(group, taperedTube([[1.55 * s, 0, -0.55], [0.75 * s, 5.1, 0.05]], 0.14, 0.1, 6, 7), woodMat);
    }
    addMesh(group, new THREE.CylinderGeometry(0.12, 0.12, 2.0, 7), woodDark, 0, 5.05, 0.05, 0, 0, Math.PI / 2);
    // Sheave pulley wheel + cable descending
    addMesh(group, new THREE.TorusGeometry(0.55, 0.07, 6, 16), ironMat, 0, 4.95, 0.05, 0, Math.PI / 2, 0);
    addMesh(group, tube([[0, 4.95, 0.52], [0, 2.4, 0.52], [0, 0.4, -0.6]], 0.025, 8, 5), ironMat);

    // Wooden sign plank above portal
    addMesh(group, extrude([[-1.05, -0.24], [1.05, -0.24], [1.1, 0.24], [-1.1, 0.24]], 0.08, true, 0.02, 0.015), woodDark, 0, 3.62, 0.48);

    // Hanging overhead lantern
    addMesh(group, tube([[0, 3.18, 0.28], [0, 2.8, 0.28]], 0.02, 4, 4), ironMat);
    addMesh(group, new THREE.OctahedronGeometry(0.2, 0), lanternMat, 0, 2.66, 0.28);

    // Sloped stone steps & iron rail tracks entering the mine
    for (let i = 0; i < 6; i++) {
      addMesh(group, extrude([[-1.15, -0.09], [1.15, -0.09], [1.15, 0.09], [-1.15, 0.09]], 0.42, true, 0.02, 0.02), stoneMat, 0, 0.06 - i * 0.03, 2.4 - i * 0.62);
      // Wooden rail ties
      addMesh(group, extrude([[-0.9, -0.04], [0.9, -0.04], [0.9, 0.04], [-0.9, 0.04]], 0.14, false), woodDark, 0, 0.15 - i * 0.02, 2.5 - i * 0.62);
    }
    for (const s of [-1, 1]) {
      addMesh(group, tube([[0.52 * s, 0.18, 2.9], [0.52 * s, 0.12, 0.6], [0.52 * s, 0.04, -1.2]], 0.045, 8, 6), ironMat);
    }

    // Ore cart prop beside entrance
    const cart = new THREE.Group();
    cart.position.set(2.85, 0.05, 1.55);
    cart.rotation.y = -0.35;
    addMesh(cart, lathe([[0.01, 0.22], [0.52, 0.24], [0.72, 0.82], [0.01, 0.84]], 4), ironMat, 0, 0, 0, 0, Math.PI / 4, 0);
    // Pile of gleaming ore chunks inside cart
    addMesh(cart, boulderGeo(0.28, 1, 2.1, 0.7), mkMat(0xfacc15, { emissive: 0xa16207, emissiveIntensity: 0.35, roughness: 0.25, metalness: 0.9 }), -0.14, 0.84, 0.08);
    addMesh(cart, boulderGeo(0.24, 1, 4.7, 0.7), mkMat(0xd97736, { roughness: 0.35, metalness: 0.8 }), 0.18, 0.82, -0.08);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addMesh(cart, new THREE.CylinderGeometry(0.16, 0.16, 0.08, 10), woodDark, 0.42 * sx, 0.16, 0.38 * sz, 0, 0, Math.PI / 2);
      }
    }
    group.add(cart);

    // Pulsing guide beacon crystal hovering at entrance
    const beaconMat = mkMat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 2.2, roughness: 0.1, transparent: true, opacity: 0.9 });
    const beacon = addMesh(group, new THREE.OctahedronGeometry(0.42, 0), beaconMat, 0, 1.55, 1.85);
    addMesh(group, new THREE.TorusGeometry(0.95, 0.055, 6, 20), beaconMat, 0, 0.18, 1.85, Math.PI / 2, 0, 0);

    return { group, beacon, gate };
  }

  root.DM_MODELS = { buildMonsterMesh, buildBossMesh, buildOreMesh, buildMineEntrance };
})(window);
