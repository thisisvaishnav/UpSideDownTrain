'use strict';
/* Scene 5: a relief model of the north-east corner of San Francisco with the cable lines draped
   over it. Positions are on the street grid (i = north-south streets counted east from Van Ness,
   j = east-west streets counted north from Ellis). Heights are approximate and exaggerated. */
(function () {
  const T = THREE, C = CC.COL;

  CC.buildMap = function () {
    const scene = new T.Scene();
    scene.background = new T.Color(C.fog);
    scene.fog = new T.Fog(CC.lin(C.fog), 55, 120);
    CC.sky(scene, C.fog);
    CC.sun(scene, [-22, 30, 14], [-24, 24, -24, 24], 100, 1.25);

    const I0 = 7.5, J0 = 11.5, SX = 1.47, SZ = 1.05, VE = 0.026, VB = 0.014;
    const IMIN = -2.5, IMAX = 17.8, JMIN = -2.6, JMAX = 26.2;
    const wx = (i) => (i - I0) * SX, wz = (j) => -(j - J0) * SZ;
    const marketJ = (i) => -0.5 + (i - 8) * 0.974;

    /* ---- land mask from a rough shoreline ---- */
    const shore = [[IMIN, JMIN], [IMAX, JMIN], [IMAX, 1], [17.4, 3], [16.8, 6], [16.5, 8], [16.1, 10.5], [15.2, 13], [14.2, 15.2], [13, 17.6],
      [11.6, 20.4], [10.2, 22.4], [8.6, 24.0], [6.5, 24.9], [4.5, 25.0], [3.3, 24.6], [2.2, 24.9], [0, 25.1], [IMIN, 25.3]];
    const inPoly = (poly, x, y) => {
      let c = false;
      for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
        const xa = poly[a][0], ya = poly[a][1], xb = poly[b][0], yb = poly[b][1];
        if ((ya > y) !== (yb > y) && x < (xb - xa) * (y - ya) / (yb - ya) + xa) c = !c;
      }
      return c;
    };
    const NI = 170, NJ = 240;
    let mask = new Float32Array(NI * NJ);
    for (let b = 0; b < NJ; b++) for (let a = 0; a < NI; a++)
      mask[b * NI + a] = inPoly(shore, IMIN + (IMAX - IMIN) * a / (NI - 1), JMIN + (JMAX - JMIN) * b / (NJ - 1)) ? 1 : 0;
    for (let pass = 0; pass < 3; pass++) {
      const out = new Float32Array(NI * NJ);
      for (let b = 0; b < NJ; b++) for (let a = 0; a < NI; a++) {
        let s = 0, n = 0;
        for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) {
          const aa = CC.clamp(a + p, 0, NI - 1), bb = CC.clamp(b + q, 0, NJ - 1); s += mask[bb * NI + aa]; n++;
        }
        out[b * NI + a] = s / n;
      }
      mask = out;
    }
    const land = (i, j) => {
      const a = CC.clamp((i - IMIN) / (IMAX - IMIN), 0, 1) * (NI - 1), b = CC.clamp((j - JMIN) / (JMAX - JMIN), 0, 1) * (NJ - 1);
      const a0 = Math.floor(a), b0 = Math.floor(b), a1 = Math.min(NI - 1, a0 + 1), b1 = Math.min(NJ - 1, b0 + 1), fa = a - a0, fb = b - b0;
      return CC.lerp(CC.lerp(mask[b0 * NI + a0], mask[b0 * NI + a1], fa), CC.lerp(mask[b1 * NI + a0], mask[b1 * NI + a1], fa), fb);
    };
    const hills = [[5.8, 7.7, 98, 2.6, 3.4], [4.7, 14.3, 88, 2.0, 3.0], [3.4, 18.6, 62, 1.5, 2.2], [10.9, 17.6, 80, 1.3, 1.9], [-4.5, 10, 90, 4.0, 6.0]];
    const elev = (i, j) => {
      let h = 5;
      hills.forEach((k) => { const a = (i - k[0]) / k[3], b = (j - k[1]) / k[4]; h += k[2] * Math.exp(-(a * a + b * b)); });
      const l = CC.smooth(0.45, 0.95, land(i, j));
      return h * l;
    };
    const Y = (i, j) => elev(i, j) * VE;

    /* ---- terrain ---- */
    const TW = 2048, TH = 2048;
    const px = (i) => (i - IMIN) / (IMAX - IMIN) * TW, py = (j) => (JMAX - j) / (JMAX - JMIN) * TH;
    const parks = [[8, 16, 1, 1], [8, 2, 1, 1], [6, 7, 1, 1], [11, 9, 1, 1], [10.4, 17.1, 1, 1], [2.2, 23.4, 2, 1.2], [3, 14, 1, 1]];
    const tex = CC.canvasTex(TW, TH, (g) => {
      g.fillStyle = '#86a9bd'; g.fillRect(0, 0, TW, TH);
      g.save(); g.beginPath(); shore.forEach((p, k) => k ? g.lineTo(px(p[0]), py(p[1])) : g.moveTo(px(p[0]), py(p[1]))); g.closePath(); g.clip();
      g.fillStyle = '#cfc7b2'; g.fillRect(0, 0, TW, TH);
      g.fillStyle = '#93ab82'; parks.forEach((p) => g.fillRect(px(p[0]) + 6, py(p[1] + p[3]) + 6, px(p[0] + p[2]) - px(p[0]) - 12, py(p[1]) - py(p[1] + p[3]) - 12));
      g.strokeStyle = '#f3f0e7'; g.lineWidth = 7;
      for (let i = -2; i <= 17; i++) { g.beginPath(); g.moveTo(px(i), py(Math.max(JMIN, marketJ(i)))); g.lineTo(px(i), py(JMAX)); g.stroke(); }
      for (let j = -2; j <= 25; j++) { g.beginPath(); g.moveTo(px(IMIN), py(j)); g.lineTo(px(Math.min(IMAX, 8 + (j + 0.5) / 0.974)), py(j)); g.stroke(); }
      // south of Market: a grid turned to follow Market Street
      const ux = SX, uz = 0.974 * SZ, ul = Math.hypot(ux, uz), U = [ux / ul, uz / ul], V = [uz / ul, -ux / ul];
      const toPx = (x, z) => [px(x / SX + 8), py(z / SZ - 0.5)];           // metres-ish offsets from Powell & Market
      g.lineWidth = 6;
      for (let v = 1.3; v < 30; v += 1.3) { const a = toPx(-20 * U[0] + v * V[0], -20 * U[1] + v * V[1]), b = toPx(30 * U[0] + v * V[0], 30 * U[1] + v * V[1]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
      for (let u = -20; u < 30; u += 2.6) { const a = toPx(u * U[0], u * U[1]), b = toPx(u * U[0] + 30 * V[0], u * U[1] + 30 * V[1]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
      g.lineWidth = 13; g.beginPath(); g.moveTo(px(5.5), py(marketJ(5.5))); g.lineTo(px(16.5), py(marketJ(16.5))); g.stroke();
      g.lineWidth = 8; g.beginPath(); [[12, 10], [7, 18.5], [6, 19.6], [4.4, 24.2]].forEach((p, k) => k ? g.lineTo(px(p[0]), py(p[1])) : g.moveTo(px(p[0]), py(p[1]))); g.stroke();
      g.restore();
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 5; g.beginPath(); shore.slice(1, -1).forEach((p, k) => k ? g.lineTo(px(p[0]), py(p[1])) : g.moveTo(px(p[0]), py(p[1]))); g.stroke();
    });
    const GW = 150, GH = 210;
    const tgeo = new T.PlaneGeometry((IMAX - IMIN) * SX, (JMAX - JMIN) * SZ, GW, GH); tgeo.rotateX(-Math.PI / 2);
    tgeo.translate(wx((IMIN + IMAX) / 2), 0, wz((JMIN + JMAX) / 2));
    const tp = tgeo.attributes.position;
    for (let k = 0; k < tp.count; k++) { const i = tp.getX(k) / SX + I0, j = -tp.getZ(k) / SZ + J0; tp.setY(k, Y(i, j)); }
    tgeo.computeVertexNormals();
    CC.mesh(tgeo, new T.MeshStandardMaterial({ map: tex, roughness: 1, envMapIntensity: 0.35 }), scene, 0, 0, 0, 2);
    // plinth
    CC.box((IMAX - IMIN) * SX, 1.2, (JMAX - JMIN) * SZ, CC.mat(0x8fa3ad), scene, wx((IMIN + IMAX) / 2), -0.62, wz((JMIN + JMAX) / 2), 2);

    // fire overlay for 1906
    const burn = [[0, JMIN], [0, 16.5], [3.5, 20], [7.5, 23], [10.2, 22.4], [11.6, 20.4], [13, 17.6], [14.2, 15.2], [15.2, 13], [16.1, 10.5], [16.5, 8], [16.8, 6], [17.4, 3], [IMAX, 1], [IMAX, JMIN]];
    const burnTex = CC.canvasTex(512, 512, (g) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512);
      try { g.filter = 'blur(7px)'; } catch (e) { /* hard edge is fine */ }
      g.fillStyle = '#fff'; g.beginPath(); burn.forEach((p, k) => { const x = px(p[0]) / 4, y = py(p[1]) / 4; k ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.fill();
    });
    const fireMat = new T.MeshBasicMaterial({ color: CC.lin(0xc9471f), alphaMap: burnTex, transparent: true, opacity: 0, depthWrite: false });
    const fire = new T.Mesh(tgeo, fireMat); fire.position.y = 0.015; fire.renderOrder = 2; scene.add(fire);

    /* ---- the city as small blocks ---- */
    const isPark = (i, j) => parks.some((p) => i >= p[0] - 0.01 && i < p[0] + p[2] - 0.01 && j >= p[1] - 0.01 && j < p[1] + p[3] - 0.01);
    const bl = [];
    const rnd = CC.rng(77);
    const boost = (i, j) => Math.exp(-Math.pow((i - 12.6) / 2.7, 2) - Math.pow((j - 5.2) / 3.6, 2));
    function addB(i, j, fi, fj) {
      if (land(i, j) < 0.97) return;
      const d = boost(i, j), mid = Math.exp(-Math.pow((i - 8) / 3.2, 2) - Math.pow((j - 2) / 3.2, 2));
      const low = 7 + rnd() * 11;
      const high = low + mid * (10 + rnd() * 30) + d * (25 + rnd() * rnd() * 190);
      const ymin = Math.min(Y(i - fi / 2, j - fj / 2), Y(i + fi / 2, j + fj / 2), Y(i - fi / 2, j + fj / 2), Y(i + fi / 2, j - fj / 2));
      bl.push({ x: wx(i), z: wz(j), y: ymin - 0.02, sx: fi * SX, sz: fj * SZ, low, high, burned: inPoly(burn, i, j), tone: 0.86 + rnd() * 0.14, rot: 0 });
    }
    for (let i = -2; i <= 16; i++) for (let j = -2; j <= 25; j++) {
      if (isPark(i, j)) continue;
      if (j < marketJ(i + 1) + 0.25) continue;
      for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) {
        if (rnd() < 0.06) continue;
        addB(i + 0.13 + (a + 0.5) * 0.37, j + 0.15 + (b + 0.5) * 0.7 / 3, 0.3 + rnd() * 0.05, 0.19 + rnd() * 0.03);
      }
    }
    {                                                                    // south of Market
      const ux = SX, uz = 0.974 * SZ, ul = Math.hypot(ux, uz), U = [ux / ul, uz / ul], V = [uz / ul, -ux / ul], ang = Math.atan2(uz, ux);
      for (let u = -4; u < 16; u += 1.3) for (let v = 0.75; v < 14; v += 1.3) for (let a = 0; a < 2; a++) {
        const xx = (u + a * 0.6) * U[0] + v * V[0], zz = (u + a * 0.6) * U[1] + v * V[1];
        const i = xx / SX + 8, j = zz / SZ - 0.5;
        if (i < IMIN + 0.3 || i > IMAX - 0.3 || j < JMIN + 0.3) continue;
        const n = bl.length; addB(i, j, 0.33, 0.6);
        if (bl.length > n) { bl[n].rot = ang; bl[n].sx = 0.5; bl[n].sz = 0.85; }
      }
    }
    const bgeo = new T.BoxGeometry(1, 1, 1); bgeo.translate(0, 0.5, 0);
    const bmesh = new T.InstancedMesh(bgeo, CC.mat(0xf4efe4, { roughness: 0.9, envMapIntensity: 0.4 }), bl.length);
    bmesh.castShadow = true; bmesh.receiveShadow = true; bmesh.frustumCulled = false; scene.add(bmesh);
    const dummy = new T.Object3D(), col = new T.Color();
    bl.forEach((b, k) => { col.setRGB(b.tone, b.tone * 0.985, b.tone * 0.95); bmesh.setColorAt(k, col); });
    let era = -1, ruin = -1;
    function layBuildings(e, r) {
      bl.forEach((b, k) => {
        let h = CC.lerp(b.low, b.high, e) * VB + 0.03;
        if (b.burned) h = CC.lerp(h, 0.03, r * 0.93);
        dummy.position.set(b.x, b.y, b.z); dummy.rotation.set(0, b.rot, 0); dummy.scale.set(b.sx, h + 0.02, b.sz); dummy.updateMatrix();
        bmesh.setMatrixAt(k, dummy.matrix);
      });
      bmesh.instanceMatrix.needsUpdate = true;
    }

    // landmarks for orientation in the present-day views
    const marks = CC.group(scene);
    const white = CC.mat(0xf6f4ee), brick = CC.mat(0x9a4f3c);
    CC.mesh(new T.ConeGeometry(0.34, 3.1, 4), white, marks, wx(12.1), Y(12.1, 9.6) + 1.55, wz(9.6)).rotation.y = Math.PI / 4;
    CC.cyl(0.09, 0.75, 'y', white, marks, wx(10.9), Y(10.9, 17.6) + 0.37, wz(17.6));
    CC.box(0.3, 0.16, 1.9, white, marks, wx(16.45), 0.14, wz(7.9));
    CC.box(0.16, 0.9, 0.16, white, marks, wx(16.45), 0.5, wz(7.9));
    // powerhouse and car barn at Washington & Mason
    const ph = CC.group(scene, wx(6.75), Y(6.75, 10.25), wz(10.25));
    CC.box(0.6, 0.3, 0.42, brick, ph, 0, 0.13, 0);
    CC.cyl(0.035, 0.6, 'y', brick, ph, 0.2, 0.4, 0.1);

    /* ---- cable lines ---- */
    function drape(poly, lift, side) {
      const out = [];
      for (let k = 0; k < poly.length - 1; k++) {
        const a = poly[k], b = poly[k + 1];
        const dx = (b[0] - a[0]) * SX, dz = -(b[1] - a[1]) * SZ, len = Math.hypot(dx, dz), n = Math.max(1, Math.round(len / 0.12));
        const ox = side ? -dz / len * side : 0, oz = side ? dx / len * side : 0;
        for (let q = k ? 1 : 0; q <= n; q++) {
          const i = CC.lerp(a[0], b[0], q / n), j = CC.lerp(a[1], b[1], q / n);
          out.push(new T.Vector3(wx(i) + ox, Y(i, j) + lift, wz(j) + oz));
        }
      }
      return out;
    }
    const dash = CC.canvasTex(64, 8, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 8); g.fillStyle = '#b9b9b9'; g.fillRect(40, 0, 24, 8); });
    dash.wrapS = T.RepeatWrapping;
    const defs = {
      powell: { hex: C.powell, r: 0.055, lines: [[[8, -0.5], [8, 11]], [[8, 10], [7, 10]], [[8, 11], [7, 11]]] },
      mason: { hex: C.mason, r: 0.055, lines: [[[7, 10], [7, 18.5], [6, 19.6], [6, 22]]] },
      jw: { hex: C.hyde, r: 0.055, lines: [[[7, 11], [3, 11]], [[7, 10], [3, 10]]] },
      hydeN: { hex: C.hyde, r: 0.055, lines: [[[3, 10], [3, 24]]] },
      calif: { hex: C.calif, r: 0.055, lines: [[[15.7, 7], [0, 7]]] },
      calMason: { hex: C.calif, r: 0.028, lines: [[[7.08, 10], [7.08, 7]]] },
      clay: { hex: 0x2b3a55, r: 0.05, lines: [[[11, 9], [4, 9]]] },
      calWest: { hex: 0x2b3a55, r: 0.04, lines: [[[0, 7], [-2.5, 7]]] },
      sutter: { hex: 0x2b3a55, r: 0.04, lines: [[[13, 4], [-2.5, 4]]] },
      geary: { hex: 0x2b3a55, r: 0.04, lines: [[[11, 2], [-2.5, 2]]] },
      union: { hex: 0x2b3a55, r: 0.04, lines: [[[12, 10], [8.47, 16], [-2.5, 16]]] },
      market: { hex: 0x2b3a55, r: 0.05, lines: [[[16.4, 7.68], [5.84, -2.6]]] },
      sacClay: { hex: 0x2b3a55, r: 0.04, lines: [[[16, 8], [-2.5, 8]], [[16, 9], [11, 9]], [[4, 9], [-2.5, 9]]] },
      washJack: { hex: 0x2b3a55, r: 0.04, lines: [[[3, 11], [-2.5, 11]], [[3, 10], [-2.5, 10]]] },
      ojh: { hex: 0x2b3a55, r: 0.04, lines: [[[9.5, 1], [5, 1], [5, 6], [3, 6], [3, 10]]] }
    };
    const layers = {};
    Object.keys(defs).forEach((key) => {
      const d = defs[key], g = CC.group(scene);
      const tx = dash.clone(); tx.needsUpdate = true;
      const m = new T.MeshBasicMaterial({ map: tx, transparent: true });
      const m2 = new T.MeshBasicMaterial({ transparent: true, opacity: 0.28, depthTest: false, depthWrite: false });
      d.lines.forEach((pl) => {
        const pts = drape(pl, 0.09 + d.r, 0), curve = new T.CatmullRomCurve3(pts, false, 'centripetal', 0.1);
        const mesh = new T.Mesh(new T.TubeGeometry(curve, pts.length * 2, d.r, 6), m); g.add(mesh);
        const over = new T.Mesh(mesh.geometry, m2); over.renderOrder = 4; g.add(over);
      });
      tx.repeat.set(24, 1);
      layers[key] = { g, m, m2, tx, hex: d.hex, state: 'off' };
      g.visible = false;
    });
    const stateCol = { hist: 0x6d5a45, cut: 0x8a9096, threat: 0xc23b2e };   // 'hot' keeps the line's own colour and pulses
    function setLayers(map) {
      Object.keys(layers).forEach((k) => {
        const L = layers[k], s = (map && map[k]) || 'off';
        L.state = s; L.g.visible = s !== 'off';
        L.m.color.copy(CC.lin(s === 'on' ? L.hex : (stateCol[s] || L.hex)));
        L.m.opacity = s === 'cut' ? 0.55 : 1; L.m2.color.copy(L.m.color); L.m2.opacity = s === 'cut' ? 0.12 : 0.28;
      });
    }

    // little cars running the three present-day routes
    const carG = CC.group(scene), carM = CC.mat(C.maroon), carR = CC.mat(C.cream);
    const routes = [
      { n: 5, loop: [[8, -0.5], [8, 11], [3, 11], [3, 24], [3, 10], [8, 10], [8, -0.5]] },
      { n: 4, loop: [[8, -0.5], [8, 11], [7, 11], [7, 18.5], [6, 19.6], [6, 22], [6, 19.6], [7, 18.5], [7, 10], [8, 10], [8, -0.5]] },
      { n: 4, loop: [[15.7, 7], [0, 7], [15.7, 7]] }
    ];
    const cars = [];
    routes.forEach((r, ri) => {
      const pts = drape(r.loop, 0.1, 0.11), cum = [0];
      for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + pts[k].distanceTo(pts[k - 1]));
      for (let c = 0; c < r.n; c++) {
        const g = CC.group(carG);
        CC.box(0.56, 0.17, 0.19, carM, g, 0, 0.11, 0, 1); CC.box(0.6, 0.045, 0.22, carR, g, 0, 0.215, 0, 1);
        cars.push({ g, pts, cum, s: (c + ri * 0.37) / r.n * cum[cum.length - 1], k: 1 });
      }
    });
    const tmp = new T.Vector3();
    function placeCar(c) {
      const total = c.cum[c.cum.length - 1]; c.s %= total;
      if (c.cum[c.k - 1] > c.s) c.k = 1;
      while (c.cum[c.k] < c.s) c.k++;
      const a = c.pts[c.k - 1], b = c.pts[c.k], f = (c.s - c.cum[c.k - 1]) / Math.max(1e-6, c.cum[c.k] - c.cum[c.k - 1]);
      c.g.position.lerpVectors(a, b, f);
      tmp.copy(b).sub(a); if (tmp.lengthSq() > 1e-8) { c.g.rotation.set(0, Math.atan2(-tmp.z, tmp.x), 0); c.g.rotation.z = Math.atan2(tmp.y, Math.hypot(tmp.x, tmp.z)); }
    }

    /* ---- labels ---- */
    const L = (set, text, i, j, dx, dy, up) => CC.label('map', set, text, scene, wx(i), Y(i, j) + (up || 0.12), wz(j), dx, dy);
    L('places', 'Powell & Market turntable', 8, -0.5, 40, 30);
    L('places', 'Hyde & Beach', 3, 24, -30, -40);
    L('places', 'Taylor & Bay', 6, 22, 40, -40);
    L('places', 'Van Ness Ave', 0, 7, -40, 30);
    L('places', 'California & Drumm', 15.7, 7, 30, 40);
    L('places', 'Powerhouse, Washington & Mason', 6.75, 10.25, 60, -70, 0.5);
    L('sys', 'Nob Hill', 5.8, 7.9, -60, -50, 0.3);
    L('sys', 'Russian Hill', 4.7, 14.3, 44, -44, 0.3);
    L('sys', '21% grade, the steepest', 3, 21.5, -50, 10);
    L('h1873', 'Clay Street Hill Railroad, 1873', 7.5, 9, 40, -70);
    L('h1873', 'Kearny St', 11, 9, 40, 20);
    L('h1873', 'Leavenworth St', 4, 9, -40, 30);
    L('h1890', 'Market St', 12.6, 4, 50, 40);
    L('h1890', 'California St', 13, 7, 60, -20);
    L('h1890', 'Clay and Sacramento Sts', 1, 9, -40, -50);
    L('h1890', 'Union St', 2, 16, -40, -40);
    L('h1890', 'Sutter St', 1, 4, -50, 20);
    L('h1890', 'Geary St', 4, 2, -30, 50);
    L('h1890', 'Powell St', 8, 3.4, 60, 30);
    L('h1906', 'Burned district (approximate)', 10, 6, 70, -60, 0.2);
    L('h1906', 'Van Ness Ave, where the fire was held', 0, 10, 30, -70, 0.2);
    L('h1947', 'City-owned Powell lines, marked for buses', 8, 4, 70, 20);
    L('h1947', 'California St lines, still privately run', 12, 7, 50, -50);
    L('h1957', 'Powell–Hyde, spliced together in 1957', 3, 17, -60, -30);
    L('h1957', 'Cut west of Van Ness, 1954', -1.2, 7, 30, 70);
    L('h1957', 'O’Farrell and Jones tracks removed', 5, 3.5, 60, 50);
    L('h1957', 'Washington–Jackson line removed', -0.6, 10.5, 30, -80);

    let fireT = 0, fireV = 0, eraT = 1, ruinT = 0, t = 0, showCars = true;
    layBuildings(1, 0); era = 1; ruin = 0;

    return {
      key: 'map', scene,
      // cfg: { layers:{name:state}, cars:bool, era:0..1, fire:0..1, marks:bool }
      configure(cfg) {
        setLayers(cfg.layers); showCars = !!cfg.cars; eraT = cfg.era === undefined ? 1 : cfg.era; ruinT = fireT = cfg.fire || 0;
        marks.visible = !!cfg.marks;
      },
      update(dt) {
        t += dt;
        carG.visible = showCars;
        if (showCars) cars.forEach((c) => { c.s += 0.5 * dt; placeCar(c); });
        Object.keys(layers).forEach((k) => {
          const L = layers[k]; if (L.state === 'off') return;
          if (L.state === 'on' || L.state === 'hot' || L.state === 'hist') L.tx.offset.x = (L.tx.offset.x - dt * (L.state === 'hist' ? 0.5 : 1.1)) % 1;
          if (L.state === 'hot' || L.state === 'threat') L.m.opacity = 0.72 + 0.28 * Math.sin(t * 4);
        });
        fireV = CC.approach(fireV, fireT, 2.5, dt); fireMat.opacity = fireV * (0.5 + 0.06 * Math.sin(t * 5));
        fire.visible = fireV > 0.01;
        const e2 = CC.approach(era, eraT, 3, dt), r2 = CC.approach(ruin, ruinT, 2.5, dt);
        if (Math.abs(e2 - era) > 0.0005 || Math.abs(r2 - ruin) > 0.0005) { era = e2; ruin = r2; layBuildings(era, ruin); }
      }
    };
  };
})();
