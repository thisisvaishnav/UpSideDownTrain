'use strict';
/* Modelling kit: image-based lighting, sky, geometry merging, rounded and lofted shapes, people, sheaves. */
(function () {
  const T = THREE;

  /* ---------- lighting environment (prefiltered, used for reflections and soft ambient) ---------- */
  CC.setupEnv = function (renderer) {
    const pm = new T.PMREMGenerator(renderer);
    const s = new T.Scene();
    const g = new T.SphereGeometry(50, 32, 16), p = g.attributes.position, col = new Float32Array(p.count * 3);
    const hor = CC.lin(0xe9eef0), zen = CC.lin(0x9db4c8), gnd = CC.lin(0x8a8479), c = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) / 50;
      if (t >= 0) c.copy(hor).lerp(zen, Math.pow(t, 0.55)); else c.copy(hor).lerp(gnd, Math.min(1, -t * 3));
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    const sm = new T.MeshBasicMaterial(); sm.color.setRGB(14, 12.5, 10);
    const sun = new T.Mesh(new T.SphereGeometry(4, 16, 12), sm); sun.position.set(16, 40, 30).normalize().multiplyScalar(44); s.add(sun);
    CC.envTex = pm.fromScene(s, 0.035).texture;
    pm.dispose();
  };

  /* ---------- sky dome: fog colour at the horizon, deeper blue overhead ---------- */
  CC.sky = function (scene, fogHex, zenHex) {
    const g = new T.SphereGeometry(700, 40, 20), p = g.attributes.position, col = new Float32Array(p.count * 3);
    const hor = CC.lin(fogHex), zen = CC.lin(zenHex === undefined ? 0x9bb3c7 : zenHex), c = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) / 700;
      c.copy(hor); if (t > 0.02) c.lerp(zen, CC.smooth(0.02, 0.6, t));
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false }));
    m.renderOrder = -10; m.frustumCulled = false; scene.add(m);
    if (CC.envTex) scene.environment = CC.envTex;
    return m;
  };
  // standard key light with shadows
  CC.sun = function (scene, pos, box, far, intensity) {
    scene.add(new T.HemisphereLight(0xeaf2f6, 0x8c867a, 0.22));
    const sun = new T.DirectionalLight(0xfff0d8, intensity || 1.05);
    sun.position.set(pos[0], pos[1], pos[2]); sun.castShadow = true; const ms = CC.small ? 2048 : 4096; sun.shadow.mapSize.set(ms, ms);
    const sc = sun.shadow.camera; sc.left = box[0]; sc.right = box[1]; sc.bottom = box[2]; sc.top = box[3]; sc.near = 4; sc.far = far || 120;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025; sun.shadow.radius = 2.5;
    scene.add(sun);
    return sun;
  };

  /* ---------- materials ---------- */
  CC.paint = (hex, o) => {
    const m = new T.MeshPhysicalMaterial(Object.assign({ roughness: 0.5, metalness: 0, clearcoat: 0.3, clearcoatRoughness: 0.35, envMapIntensity: 0.75 }, o || {}));
    m.color.copy(CC.lin(hex)); return m;
  };
  CC.glass = (hex, opacity) => {
    const m = new T.MeshStandardMaterial({ roughness: 0.06, metalness: 0.25, transparent: true, opacity: opacity === undefined ? 0.4 : opacity, envMapIntensity: 1.6 });
    m.color.copy(CC.lin(hex === undefined ? 0x1f2a33 : hex)); return m;
  };
  // window glass for buildings: opaque, dark and reflective
  CC.pane = (hex) => { const m = new T.MeshStandardMaterial({ roughness: 0.08, metalness: 0.55, envMapIntensity: 1.5 }); m.color.copy(CC.lin(hex === undefined ? 0x2a3944 : hex)); return m; };
  CC.grainTex = (hex, planks) => {
    const base = new T.Color(hex);
    const t = CC.canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#' + base.getHexString(); g.fillRect(0, 0, w, h);
      const r = CC.rng(hex & 0xffff);
      for (let i = 0; i < 260; i++) {
        const y = r() * h, k = r();
        g.strokeStyle = k < 0.5 ? 'rgba(0,0,0,' + (0.04 + r() * 0.1) + ')' : 'rgba(255,255,255,' + (0.03 + r() * 0.06) + ')';
        g.lineWidth = 0.5 + r() * 1.5; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 6, w * 0.7, y + (r() - 0.5) * 6, w, y + (r() - 0.5) * 3); g.stroke();
      }
      if (planks) { g.fillStyle = 'rgba(0,0,0,.45)'; for (let y = 0; y < h; y += h / planks) g.fillRect(0, y, w, 2); }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  };
  CC.noiseTex = (size, seed, lo, hi, blotch) => {
    const t = CC.canvasTex(size, size, (g, w, h) => {
      const r = CC.rng(seed), img = g.createImageData(w, h), d = img.data;
      for (let i = 0; i < w * h; i++) { const v = lo + (hi - lo) * r(); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
      g.putImageData(img, 0, 0);
      for (let i = 0; i < (blotch || 0); i++) { g.fillStyle = 'rgba(' + (r() < 0.5 ? '0,0,0' : '255,255,255') + ',' + (0.03 + r() * 0.05) + ')'; g.beginPath(); g.ellipse(r() * w, r() * h, 6 + r() * 30, 4 + r() * 14, r() * 3, 0, 7); g.fill(); }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  };

  /* ---------- geometry helpers ---------- */
  // box with rounded edges along one axis: the cross-section (w x h) is rounded, d is the length along `axis`
  CC.rboxGeo = (w, h, d, r, axis) => {
    r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4);
    const s = new T.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 5 }); g.translate(0, 0, -d / 2);
    if (axis === 'x') g.rotateY(Math.PI / 2);          // w runs along z, h along y
    if (axis === 'y') g.rotateX(Math.PI / 2);          // w runs along x, h along z
    return g;
  };
  CC.rbox = (w, h, d, r, axis, mat, parent, x, y, z, sh) => CC.mesh(CC.rboxGeo(w, h, d, r, axis), mat, parent, x, y, z, sh);
  CC.tube = (pts, r, mat, parent, sh, seg) => {
    const v = pts.map((p) => new T.Vector3(p[0], p[1], p[2]));
    const c = v.length > 2 ? new T.CatmullRomCurve3(v, false, 'centripetal') : new T.LineCurve3(v[0], v[1]);
    return CC.mesh(new T.TubeGeometry(c, v.length > 2 ? v.length * 6 : 1, r, seg || 8, false), mat, parent, 0, 0, 0, sh);
  };
  // revolve a profile of [radius, axial] pairs; axis 'y' (default), 'x' or 'z'
  CC.latheGeo = (prof, seg, axis) => {
    const g = new T.LatheGeometry(prof.map((p) => new T.Vector2(p[0], p[1])), seg || 32);
    if (axis === 'z') g.rotateX(Math.PI / 2);
    if (axis === 'x') g.rotateZ(-Math.PI / 2);
    return g;
  };
  // an arched roof deck with rounded ends. Runs along x from x0 to x1, eaves at local y = 0.
  CC.roofGeo = (x0, x1, hw, camber, endR, thick) => {
    const NL = 44, NW = 14, pos = [], idx = [];
    const wAt = (x) => {
      const d = Math.min(x - x0, x1 - x);
      if (d >= endR) return 1;
      const u = 1 - d / endR; return Math.pow(Math.max(0, 1 - Math.pow(u, 2.6)), 1 / 2.6);
    };
    const xs = [];
    for (let i = 0; i <= NL; i++) { let t = i / NL; t = 0.5 - 0.5 * Math.cos(Math.PI * t); t = 0.5 * t + 0.5 * (i / NL); xs.push(CC.lerp(x0, x1, t)); }
    for (let layer = 0; layer < 2; layer++) for (let i = 0; i <= NL; i++) {
      const k = Math.max(0.07, wAt(xs[i])), w = hw * k, cam = camber * (0.45 + 0.55 * k);
      for (let j = 0; j <= NW; j++) { const a = -1 + 2 * j / NW; pos.push(xs[i], cam * (1 - a * a) - layer * thick, a * w); }
    }
    const row = NW + 1, L2 = (NL + 1) * row;
    for (let i = 0; i < NL; i++) for (let j = 0; j < NW; j++) {
      const a = i * row + j, b = a + row;
      idx.push(a, a + 1, b, b, a + 1, b + 1);                 // top
      idx.push(L2 + a, L2 + b, L2 + a + 1, L2 + b, L2 + b + 1, L2 + a + 1);   // underside
    }
    for (let i = 0; i < NL; i++) {                            // long edges
      [[0, 1], [NW, -1]].forEach(([j, s]) => {
        const a = i * row + j, b = a + row;
        if (s > 0) idx.push(a, b, L2 + a, b, L2 + b, L2 + a); else idx.push(a, L2 + a, b, b, L2 + a, L2 + b);
      });
    }
    for (let j = 0; j < NW; j++) {                            // end caps
      const a = j, b = NL * row + j;
      idx.push(a, L2 + a, a + 1, a + 1, L2 + a, L2 + a + 1);
      idx.push(b, b + 1, L2 + b, b + 1, L2 + b + 1, L2 + b);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const out = g.toNonIndexed(); out.computeVertexNormals();
    const n = out.attributes.position.count; out.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2));
    return out;
  };

  /* ---------- merge static meshes by material (hundreds of parts become a handful of draw calls) ---------- */
  CC.bake = function (root) {
    root.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(root.matrixWorld).invert(), buckets = new Map(), gone = [];
    (function walk(o) {
      if (o !== root && o.userData.dyn) return;
      if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.userData.keep) {
        let b = buckets.get(o.material);
        if (!b) buckets.set(o.material, b = { list: [], cast: false, recv: false, order: o.renderOrder });
        b.list.push(o); b.cast = b.cast || o.castShadow; b.recv = b.recv || o.receiveShadow; gone.push(o);
        return;
      }
      o.children.slice().forEach(walk);
    })(root);
    const v = new T.Vector3(), nm = new T.Matrix3(), mx = new T.Matrix4();
    buckets.forEach((b, mat) => {
      let n = 0;
      const parts = b.list.map((m) => { const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry; n += g.attributes.position.count; return [g, m.matrixWorld]; });
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = mat.vertexColors ? new Float32Array(n * 3) : null;
      let o = 0;
      parts.forEach(([g, mw], pi) => {
        const vc = b.list[pi].userData.vc;
        mx.multiplyMatrices(inv, mw); nm.getNormalMatrix(mx);
        const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
        for (let i = 0; i < P.count; i++) {
          v.fromBufferAttribute(P, i).applyMatrix4(mx); pos[(o + i) * 3] = v.x; pos[(o + i) * 3 + 1] = v.y; pos[(o + i) * 3 + 2] = v.z;
          if (N) { v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[(o + i) * 3] = v.x; nor[(o + i) * 3 + 1] = v.y; nor[(o + i) * 3 + 2] = v.z; }
          if (U) { uv[(o + i) * 2] = U.getX(i); uv[(o + i) * 2 + 1] = U.getY(i); }
          if (col) { col[(o + i) * 3] = vc ? vc.r : 1; col[(o + i) * 3 + 1] = vc ? vc.g : 1; col[(o + i) * 3 + 2] = vc ? vc.b : 1; }
        }
        o += P.count;
      });
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2));
      if (col) g.setAttribute('color', new T.BufferAttribute(col, 3));
      const mesh = new T.Mesh(g, mat); mesh.castShadow = b.cast; mesh.receiveShadow = b.recv; mesh.renderOrder = b.order;
      mesh.userData.keep = true; root.add(mesh);
    });
    gone.forEach((m) => { if (m.parent) m.parent.remove(m); });
    return root;
  };

  /* ---------- a person: stand | sit | hang (one arm up on a pole) | grip (both hands forward) ---------- */
  const HAIR = [0x2b2019, 0x4a3524, 0x15130f, 0x8a6a3e, 0x9a9690, 0x5a2e1c];
  const SKIN = [0xe0b99a, 0xc99670, 0x9c6b47, 0xf0cdb2, 0x7a5236];
  const COAT = [0x3f5d73, 0x8a6a3c, 0x65785f, 0x7c5a72, 0x9a4b3c, 0x4a5568, 0xc9b58a, 0x2f3b46, 0xb86a4a, 0x55708a, 0xd9d4c8, 0x3a5a48];
  const LEG = [0x2b3038, 0x3b4658, 0x4a4033, 0x1e2125, 0x5a5f66];
  // People share one vertex-coloured material per group, so a crowd is a single draw call once baked.
  const PM = { hair: HAIR.map(CC.lin), skin: SKIN.map(CC.lin), coat: COAT.map(CC.lin), leg: LEG.map(CC.lin), shoe: CC.lin(0x1c1a19), uniform: CC.lin(0x26303f), cap: CC.lin(0x1d2430) };
  CC.peopleMat = () => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  const gTorso = new T.CylinderGeometry(0.168, 0.14, 0.5, 14).scale(1, 1, 0.64);
  const gShould = new T.SphereGeometry(0.17, 14, 10).scale(1.2, 0.5, 0.72);
  const gHip = new T.SphereGeometry(0.155, 12, 8).scale(1.05, 0.6, 0.72);
  const gHead = new T.SphereGeometry(0.1, 16, 12).scale(0.95, 1.16, 1.05);
  const gHair = new T.SphereGeometry(0.106, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52).scale(0.97, 1.16, 1.08);
  const gHairL = new T.SphereGeometry(0.112, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.72).scale(0.98, 1.2, 1.06);
  const gNeck = new T.CylinderGeometry(0.045, 0.05, 0.1, 10);
  const gLeg = new T.CylinderGeometry(0.078, 0.058, 0.84, 10);
  const gThigh = new T.CylinderGeometry(0.08, 0.068, 0.44, 10).rotateX(Math.PI / 2);
  const gShin = new T.CylinderGeometry(0.066, 0.054, 0.46, 10);
  const gShoe = new T.BoxGeometry(0.095, 0.07, 0.25);
  const gUp = new T.CylinderGeometry(0.05, 0.043, 0.3, 8).translate(0, -0.15, 0);
  const gFore = new T.CylinderGeometry(0.042, 0.035, 0.26, 8).translate(0, -0.13, 0);
  const gHand = new T.SphereGeometry(0.043, 8, 6);
  const gCap = new T.CylinderGeometry(0.108, 0.112, 0.07, 14);
  const gBrim = new T.CylinderGeometry(0.1, 0.1, 0.012, 12, 1, false, -0.9, 1.8).scale(1, 1, 1.45);
  CC.human = (parent, x, y, z, o) => {
    o = o || {};
    const r = CC.rng(o.seed || 1), pick = (a) => a[Math.floor(r() * a.length)], pmat = o.mat;
    const put = (geo, c, par, px, py, pz) => { const m = CC.mesh(geo, pmat, par, px, py, pz, 1); m.userData.vc = c; return m; };
    const coat = o.crew ? PM.uniform : (o.coat || pick(PM.coat)), leg = o.crew ? PM.uniform : pick(PM.leg), skin = pick(PM.skin), hair = pick(PM.hair);
    const g = CC.group(parent, x, y, z); g.rotation.y = o.face || 0;
    const sc = (o.crew ? 1.02 : 0.93 + r() * 0.12); g.scale.setScalar(sc);
    const pose = o.pose || 'stand', sit = pose === 'sit', hip = sit ? 0.1 : 0.86, long = !o.crew && r() < 0.4;
    [-1, 1].forEach((sd) => {
      if (sit) {
        put(gThigh, leg, g, sd * 0.09, hip, 0.2); put(gShin, leg, g, sd * 0.09, hip - 0.23, 0.4); put(gShoe, PM.shoe, g, sd * 0.09, hip - 0.47, 0.46);
      } else { put(gLeg, leg, g, sd * 0.088, 0.45, 0); put(gShoe, PM.shoe, g, sd * 0.088, 0.035, 0.045); }
      const up = CC.group(g, sd * 0.215, hip + 0.52, 0), raised = pose === 'hang' && sd === (o.hand || 1);
      let a = 0.06 + r() * 0.12, e = -0.25 - r() * 0.3;
      if (sit) { a = -0.45; e = -1.15; } if (pose === 'grip') { a = -0.95; e = -0.55; } if (raised) { a = -2.5; e = -0.5; }
      up.rotation.set(a, 0, sd * (raised ? -0.12 : 0.1));
      put(gUp, coat, up, 0, 0, 0);
      const fo = CC.group(up, 0, -0.3, 0); fo.rotation.x = e;
      put(gFore, coat, fo, 0, 0, 0); put(gHand, skin, fo, 0, -0.28, 0);
    });
    put(gHip, leg, g, 0, hip + 0.02, 0);
    put(gTorso, coat, g, 0, hip + 0.3, 0); put(gShould, coat, g, 0, hip + 0.53, 0);
    put(gNeck, skin, g, 0, hip + 0.64, 0); put(gHead, skin, g, 0, hip + 0.79, 0.01);
    if (o.crew) { put(gCap, PM.cap, g, 0, hip + 0.905, 0); const b = put(gBrim, PM.cap, g, 0, hip + 0.875, 0.02); b.rotation.y = 0; }
    else put(long ? gHairL : gHair, hair, g, 0, hip + 0.8, -0.006);
    if (o.bake) CC.bake(g);
    return g;
  };

  /* ---------- a cast sheave: grooved rim, tapered spokes, bolted hub. Lies in the XY plane, axis z. ---------- */
  CC.wheelGeo = (R, width, grooves, gw) => {
    const w2 = width / 2, lip = R + 0.07, prof = [[R - 0.17, -w2], [lip, -w2]];
    gw = gw || 0.14;
    for (let k = 0; k < grooves.length; k++) { const a = grooves[k]; prof.push([lip, a - gw / 2], [R - 0.05, a - gw / 5], [R - 0.05, a + gw / 5], [lip, a + gw / 2]); }
    prof.push([lip, w2], [R - 0.17, w2], [R - 0.17, -w2]);
    return CC.latheGeo(prof, 72, 'z');
  };
  CC.sheave2 = (R, width, grooves, rimMat, spokeMat, nSpokes) => {
    const g = new T.Group();
    CC.mesh(CC.wheelGeo(R, width, grooves), rimMat, g, 0, 0, 0, 3);
    const rh = R * 0.15, len = R - 0.17 - rh * 0.8, n = nSpokes || 8;
    const sp = new T.CylinderGeometry(R * 0.035, R * 0.06, len, 8).scale(1, 1, 1.5).translate(0, rh * 0.8 + len / 2, 0);
    const web = new T.BoxGeometry(R * 0.02, len, width * 0.55).translate(0, rh * 0.8 + len / 2, 0);
    for (let i = 0; i < n; i++) { [sp, web].forEach((geo) => { const m = CC.mesh(geo, spokeMat, g, 0, 0, 0, 3); m.rotation.z = i / n * Math.PI * 2; }); }
    CC.mesh(CC.latheGeo([[0, -width * 0.75], [rh * 0.7, -width * 0.75], [rh * 0.7, -width * 0.5], [rh, -width * 0.45], [rh * 1.25, -width * 0.2], [rh * 1.25, width * 0.2], [rh, width * 0.45], [rh * 0.7, width * 0.5], [rh * 0.7, width * 0.75], [0, width * 0.75]], 24, 'z'), spokeMat, g, 0, 0, 0, 3);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; [-1, 1].forEach((s) => CC.cyl(rh * 0.09, 0.04, 'z', rimMat, g, Math.cos(a) * rh, Math.sin(a) * rh, s * width * 0.47, 0, 6)); }
    CC.bake(g);
    return g;
  };
})();
