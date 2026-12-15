'use strict';
/* Scene 1: a hill street with a cutaway. The car stays at the origin; the street scrolls past it. */
(function () {
  const T = THREE, C = CC.COL;

  // road, curbs and sidewalks painted to scale: 24 m along the street, from the far house line to the near edge
  function paintStreet(g, w, h, m, bump) {
    const { TEXL, ZA, ZB, Z0, Z1, OT } = m;
    const px = w / TEXL, pz = h / (ZB - ZA), zy = (z) => (z - ZA) * pz, r = CC.rng(bump ? 41 : 17);
    const rect = (x, z, lx, lz, fill) => { g.fillStyle = fill; g.fillRect(x * px, zy(z), lx * px, lz * pz); };
    const speck = (z0, z1, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = (r() < 0.5 ? 'rgba(255,255,255,' : 'rgba(0,0,0,') + (a * (0.4 + r() * 0.6)) + ')'; g.fillRect(r() * w, zy(z0) + r() * (z1 - z0) * pz, 1 + r() * 3, 1 + r() * 2); } };
    g.fillStyle = bump ? '#808080' : '#4d5155'; g.fillRect(0, 0, w, h);
    speck(Z0, Z1, bump ? 60000 : 26000, bump ? 0.5 : 0.09);
    if (!bump) for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(' + (r() < 0.6 ? '0,0,0' : '160,160,160') + ',' + (0.03 + r() * 0.05) + ')'; g.beginPath(); g.ellipse(r() * w, zy(Z0) + r() * (Z1 - Z0) * pz, 20 + r() * 120, 8 + r() * 30, 0, 0, 7); g.fill(); }
    for (let i = 0; i < 6; i++) {                                 // utility patches
      const x = r() * (TEXL - 3), z = Z0 + 0.4 + r() * (Z1 - Z0 - 2.5), lx = 0.8 + r() * 2.2, lz = 0.5 + r() * 1.2;
      rect(x, z, lx, lz, bump ? '#8a8a8a' : (r() < 0.5 ? '#44484c' : '#565a5e')); g.strokeStyle = bump ? '#606060' : 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.strokeRect(x * px, zy(z), lx * px, lz * pz);
    }
    g.strokeStyle = bump ? '#3c3c3c' : 'rgba(20,20,20,.55)'; g.lineWidth = 1.5;
    for (let i = 0; i < 16; i++) { let x = r() * w, y = zy(Z0) + r() * (Z1 - Z0) * pz; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (r() - 0.3) * 60; y += (r() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
    [0, OT].forEach((tz) => {                                     // concrete track slab
      rect(0, tz - 0.95, TEXL, 1.9, bump ? '#8c8c8c' : '#868985');
      speck(tz - 0.95, tz + 0.95, bump ? 9000 : 5000, bump ? 0.25 : 0.07);
      g.strokeStyle = bump ? '#505050' : 'rgba(0,0,0,.22)'; g.lineWidth = 2;
      for (let x = 0; x <= TEXL; x += 1.2) { g.beginPath(); g.moveTo(x * px, zy(tz - 0.95)); g.lineTo(x * px, zy(tz + 0.95)); g.stroke(); }
      if (!bump) { [-0.6, 0.47, -0.11, 0.07].forEach((d) => rect(0, tz + d, TEXL, 0.13, 'rgba(40,30,25,.16)')); }
      for (let x = 3; x < TEXL; x += 6) {                           // access hatches over the pulleys
        [-0.43, 0.08].forEach((d) => {
          rect(x - 0.45, tz + d, 0.9, 0.35, bump ? '#9a9a9a' : '#42464b');
          g.fillStyle = bump ? '#c8c8c8' : 'rgba(255,255,255,.1)';
          for (let a = 0; a < 14; a++) for (let b = 0; b < 5; b++) g.fillRect((x - 0.42 + a * 0.062) * px, zy(tz + d + 0.03 + b * 0.062), 0.03 * px, 0.022 * pz);
          g.strokeStyle = bump ? '#505050' : 'rgba(0,0,0,.5)'; g.lineWidth = 2; g.strokeRect((x - 0.45) * px, zy(tz + d), 0.9 * px, 0.35 * pz);
        });
      }
    });
    if (!bump) {
      rect(0, OT - 0.012, TEXL, 0.024, '#17181a');
      rect(0, -1.56, TEXL, 0.045, 'rgba(206,164,58,.8)'); rect(0, -1.46, TEXL, 0.045, 'rgba(206,164,58,.8)');
      for (let i = 0; i < 400; i++) rect(r() * TEXL, -1.56 + r() * 0.15, 0.05 + r() * 0.2, 0.01, 'rgba(70,74,78,.8)');
      for (let x = 0; x < TEXL; x += 6) { rect(x, Z0 + 0.05, 0.07, 1.9, 'rgba(232,232,226,.55)'); rect(x - 0.35, Z0 + 1.9, 0.77, 0.07, 'rgba(232,232,226,.55)'); }
      rect(0, Z0, TEXL, 0.38, 'rgba(20,18,16,.22)'); rect(0, Z1 - 0.38, TEXL, 0.38, 'rgba(20,18,16,.22)');
    }
    // curbs and sidewalks
    [[ZA, Z0], [Z1, ZB]].forEach(([a, b], k) => {
      rect(0, a, TEXL, b - a, bump ? '#868686' : '#b3b0a6');
      speck(a, b, bump ? 14000 : 7000, bump ? 0.22 : 0.07);
      if (!bump) for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(70,60,50,' + (0.03 + r() * 0.06) + ')'; g.beginPath(); g.ellipse(r() * w, zy(a) + r() * (b - a) * pz, 6 + r() * 40, 5 + r() * 22, r() * 3, 0, 7); g.fill(); }
      const c0 = k ? a : b - 0.16;
      rect(0, c0, TEXL, 0.16, bump ? '#909090' : '#c3c0b7');
      g.strokeStyle = bump ? '#4a4a4a' : 'rgba(0,0,0,.26)'; g.lineWidth = 2;
      for (let x = 0; x <= TEXL; x += 1.5) { g.beginPath(); g.moveTo(x * px, zy(a)); g.lineTo(x * px, zy(b)); g.stroke(); }
      const lj = k ? a + 0.16 : b - 0.16, mj = (a + b) / 2;
      [lj, mj].forEach((z) => { g.beginPath(); g.moveTo(0, zy(z)); g.lineTo(w, zy(z)); g.stroke(); });
    });
  }

  // a hazy view down the hill: the bay, Alcatraz and the far shore
  function backdrop(scene) {
    const AZ = 55, E1 = 9, E0 = -16, W = 2048, H = 512;
    const tex = CC.canvasTex(W, H, (g) => {
      const X = (az) => (az + AZ) / (2 * AZ) * W, Y = (el) => (E1 - el) / (E1 - E0) * H, r = CC.rng(5);
      const hills = (base, amp, col, seed, lo) => {
        const q = CC.rng(seed); const ph = [q() * 6, q() * 6, q() * 6];
        g.fillStyle = col; g.beginPath(); g.moveTo(0, Y(lo));
        for (let az = -AZ; az <= AZ; az += 0.5) g.lineTo(X(az), Y(base + amp * (0.5 + 0.5 * Math.sin(az * 0.11 + ph[0])) * (0.6 + 0.4 * Math.sin(az * 0.31 + ph[1])) + 0.15 * Math.sin(az * 1.3 + ph[2])));
        g.lineTo(W, Y(lo)); g.closePath(); g.fill();
      };
      hills(0.5, 2.6, 'rgba(160,176,188,.55)', 3, -0.6); hills(0.1, 1.5, 'rgba(142,160,173,.7)', 8, -0.6);
      let gr = g.createLinearGradient(0, Y(-0.3), 0, Y(-5.5));
      gr.addColorStop(0, 'rgba(178,194,203,.85)'); gr.addColorStop(0.5, 'rgba(150,172,186,.95)'); gr.addColorStop(1, 'rgba(160,178,188,.9)');
      g.fillStyle = gr; g.fillRect(0, Y(-0.3), W, Y(-5.5) - Y(-0.3));
      g.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 160; i++) g.fillRect(r() * W, Y(-0.5 - r() * 4.3), 8 + r() * 40, 1);
      // Alcatraz
      g.fillStyle = 'rgba(112,128,138,.95)'; g.beginPath(); g.moveTo(X(-5.2), Y(-1.75));
      [[-4.6, -1.45], [-3.2, -1.2], [-1.8, -0.95], [-0.4, -0.8], [1.2, -0.85], [2.6, -1.05], [3.9, -1.35], [4.8, -1.75]].forEach((p) => g.lineTo(X(p[0]), Y(p[1]))); g.closePath(); g.fill();
      g.fillStyle = 'rgba(196,202,200,.9)'; g.fillRect(X(-2.2), Y(-0.62), X(1.6) - X(-2.2), Y(-0.9) - Y(-0.62)); g.fillRect(X(2.2), Y(-0.86), 16, 6);
      g.fillStyle = 'rgba(120,134,142,.95)'; g.fillRect(X(-0.5), Y(-0.2), 3, Y(-0.62) - Y(-0.2)); g.fillRect(X(3.3), Y(-0.55), 4, 12);
      g.fillStyle = 'rgba(245,245,240,.8)'; [[-14, -2.6], [9, -3.4], [21, -1.9], [-27, -3.9]].forEach((p) => g.fillRect(X(p[0]), Y(p[1]), 10, 2));
      // waterfront and rooftops, dissolving into fog
      for (let i = 0; i < 5200; i++) {
        const el = -5.0 - Math.pow(r(), 1.6) * 6, k = (-el - 5.0) / 6, s = 2 + k * 7, v = 168 + Math.floor(r() * 46);
        g.fillStyle = 'rgba(' + v + ',' + (v + 3) + ',' + (v + 6) + ',' + (0.42 * (1 - k)) + ')';
        g.fillRect(r() * W, Y(el), s * (1 + r() * 1.5), s * 0.4);
      }
      // fade every edge into the sky
      g.globalCompositeOperation = 'destination-out';
      gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.16, 'rgba(0,0,0,0)'); gr.addColorStop(0.84, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      gr = g.createLinearGradient(0, Y(-5.5), 0, Y(-11.5)); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.fillRect(0, Y(-5.5), W, H);
      g.globalCompositeOperation = 'source-over';
    });
    const R = 600, rad = Math.PI / 180;
    const geo = new T.CylinderGeometry(R, R, R * (Math.tan(E1 * rad) - Math.tan(E0 * rad)), 48, 1, true, -Math.PI / 2 - AZ * rad, 2 * AZ * rad);
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({ map: tex, transparent: true, side: T.BackSide, fog: false, depthWrite: false }));
    m.position.y = R * (Math.tan(E1 * rad) + Math.tan(E0 * rad)) / 2 + 2; m.renderOrder = -5; m.frustumCulled = false; scene.add(m);
  }

  CC.buildStreet = function () {
    const scene = new T.Scene();
    scene.background = new T.Color(C.fog);
    scene.fog = new T.Fog(CC.lin(C.fog), 38, 150);
    CC.sky(scene, C.fog);
    CC.sun(scene, [16, 40, 30], [-28, 28, -18, 26], 115);
    backdrop(scene);

    const slope = Math.atan(0.17);
    const world = CC.group(scene); world.rotation.z = slope;
    const m = { TEXL: 24, ZA: -8.7, ZB: 5.9, Z0: -6.2, Z1: 3.2, OT: -3.0 };
    const { TEXL, ZA, ZB, Z0, Z1, OT } = m, P = 72, X = 150, W = 7.5, HZ = -10.3;

    const roadTex = CC.canvasTex(2048, 1248, (g, w, h) => paintStreet(g, w, h, m, false));
    const roadBump = CC.canvasTex(2048, 1248, (g, w, h) => paintStreet(g, w, h, m, true));
    roadTex.wrapS = roadBump.wrapS = T.RepeatWrapping;
    const roadMat = new T.MeshStandardMaterial({ map: roadTex, bumpMap: roadBump, bumpScale: 0.012, roughness: 0.93 });

    const soil = CC.mat(C.soil, { roughness: 1 }), conc = CC.mat(C.concrete, { roughness: 0.95 }), walk = CC.mat(0xb3b0a6, { roughness: 0.95 });
    const cutMats = [soil.clone(), conc.clone(), walk.clone(), roadMat.clone()];
    const cutGroup = CC.group(world);

    function slab(x0, x1, y0, y1, z0, z1, mat, parent, sh) {
      return CC.box(x1 - x0, y1 - y0, z1 - z0, mat, parent || world, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, sh === undefined ? 2 : sh);
    }
    function roadPlane(x0, x1, z0, z1, y, mat, parent) {
      const g = new T.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
      const p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / TEXL, 1 - (p.getZ(i) - ZA) / (ZB - ZA));
      return CC.mesh(g, mat, parent || world, 0, 0, 0, 2);
    }

    // far half: always solid
    slab(-X, X, -0.95, -0.004, Z0, -0.28, [soil, soil, soil, soil, conc, soil]);
    slab(-X, X, -0.12, -0.004, -0.28, -0.075, conc);
    roadPlane(-X, X, Z0, -0.075, 0, roadMat);
    slab(-X, X, -0.95, 0.15, ZA, Z0, walk); roadPlane(-X, X, ZA, Z0, 0.151, roadMat);
    slab(-X, X, -0.95, 0.16, -27, ZA, CC.mat(0xa8a59b, { roughness: 0.95 }));
    slab(-X, X, -1.4, -0.95, -27, ZB, CC.mat(0x4a3d33, { roughness: 1 }));
    slab(-X, X, -0.95, -0.93, -0.28, 0.28, conc);
    // near half: two solid ends and a removable middle
    [[-X, -W, 0], [W, X, 0], [-W, W, 1]].forEach(([x0, x1, cut]) => {
      const s = cut ? cutMats[0] : soil, c = cut ? cutMats[1] : conc, wk = cut ? cutMats[2] : walk, rd = cut ? cutMats[3] : roadMat;
      const par = cut ? cutGroup : world;
      slab(x0, x1, -0.95, -0.004, 0.28, Z1, [s, s, s, s, s, c], par);
      slab(x0, x1, -0.12, -0.004, 0.075, 0.28, c, par);
      slab(x0, x1, -0.95, 0.15, Z1, ZB, [s, s, wk, s, s, wk], par);
      roadPlane(x0, x1, 0.075, Z1, 0, rd, par); roadPlane(x0, x1, Z1, ZB, 0.151, rd, par);
    });

    // rails and slot rails for both tracks
    const railM = CC.metal(0x6a6f75, { roughness: 0.28, metalness: 0.85 });
    [0, OT].forEach((tz) => {
      [-0.5335, 0.5335].forEach((z) => slab(-X, X, -0.115, 0.006, tz + z - 0.03, tz + z + 0.03, railM, world, 3));
      [-0.045, 0.045].forEach((z) => slab(-X, X, -0.1, 0.005, tz + z - 0.03, tz + z + 0.03, railM, world, 3));
    });

    /* ---- everything that scrolls ---- */
    const scroll = CC.group(world);
    const iron = CC.metal(C.iron, { metalness: 0.35, roughness: 0.7 }), pulM = CC.metal(0x80858b, { roughness: 0.35, side: T.DoubleSide });
    // yokes, drawn as the far half only: the cutaway slices each one along the slot
    const ys = new T.Shape();
    [[0.08, -0.125], [0.72, -0.125], [0.72, -0.3], [0.42, -0.95], [-0.02, -0.95], [-0.02, -0.9], [0.24, -0.9], [0.24, -0.33]].forEach((p, i) => i ? ys.lineTo(p[0], p[1]) : ys.moveTo(p[0], p[1]));
    const yg = new T.ExtrudeGeometry(ys, { depth: 0.09, bevelEnabled: false }); yg.rotateY(Math.PI / 2); yg.translate(-0.045, 0, 0);
    const yokes = new T.InstancedMesh(yg, iron, 76); yokes.castShadow = true; yokes.frustumCulled = false; scroll.add(yokes);
    const m4 = new T.Matrix4();
    for (let k = 0; k < 76; k++) { m4.makeTranslation(-8.4 + 1.2 * k, 0, 0); yokes.setMatrixAt(k, m4); }
    // carrying pulleys: only the ones that can pass the cutaway are built
    const pulleys = [];
    const gPul = CC.latheGeo([[0.03, -0.07], [0.165, -0.07], [0.165, -0.05], [0.13, -0.02], [0.13, 0.02], [0.165, 0.05], [0.165, 0.07], [0.03, 0.07]], 28, 'z');
    for (let k = -2; k <= 13; k++) {
      const pg = CC.group(scroll, 3 + 6 * k, -0.772, 0), wh = CC.group(pg);
      CC.mesh(gPul, pulM, wh, 0, 0, 0, 1);
      for (let q = 0; q < 3; q++) [-1, 1].forEach((s) => { const mk = CC.box(0.22, 0.03, 0.006, iron, wh, 0, 0, s * 0.072, 0); mk.rotation.z = q * Math.PI / 3; });
      CC.cyl(0.02, 0.5, 'z', iron, pg, 0, 0, 0, 0, 8);
      CC.box(0.2, 0.16, 0.03, iron, pg, 0, -0.09, -0.2, 0);
      wh.userData.dyn = true; CC.bake(wh); CC.bake(pg);
      pulleys.push(wh);
    }
    // one 72 m block of houses, trees, lamps and parked cars, built once and repeated along the hill
    const lib = CC.townLib(), block = new T.Group();
    let hx = 0;
    [7.5, 6.5, 8, 7, 6.5, 7.5, 7, 8, 6.5, 7.5].forEach((w, i) => {
      const h = CC.victorian(lib, w, i + 2); h.position.set(hx + w / 2, 0.16, HZ); h.rotation.z = -slope; block.add(h);
      CC.box(w + 0.1, 2.6, 0.4, lib.stone, h, 0, -1.05, 0.02);
      hx += w;
    });
    [5, 23, 41, 59].forEach((x, i) => { const t = CC.tree(lib, i + 1, 0.95 + (i % 2) * 0.15); t.position.set(x, 0.15, -7.2); t.rotation.z = -slope; t.rotation.y = i; block.add(t); });
    [14, 50].forEach((x) => { const l = CC.lamp(lib); l.position.set(x, 0.15, -6.65); l.rotation.z = -slope; block.add(l); });
    const hy = CC.hydrant(lib); hy.position.set(32, 0.15, -6.6); hy.rotation.z = -slope; block.add(hy);
    [3.5, 9.5, 21.5, 27.5, 33.5, 45.5, 57.5, 63.5, 69.5].forEach((x, i) => { const c = CC.parked(lib, i + 4); c.position.set(x, 0, -5.28); c.rotation.y = Math.PI; block.add(c); });
    CC.bake(block);
    for (let c = -2; c <= 2; c++) { const b = c ? block.clone(true) : block; b.position.x = c * P; scroll.add(b); }

    /* ---- the cable ---- */
    const REST = -0.62, GRIPY = -0.5;
    const cable = CC.flexRope('x', -X, X, 0.4, 0.022, CC.ropeTex());
    world.add(cable);
    let lastLift = -1;
    function shapeCable(lift) {
      cable.userData.shape((x) => { const d = Math.max(0, Math.abs(x) - 0.32); return REST + (GRIPY - REST) * lift * Math.exp(-(d * d) / 2.2); });
    }

    /* ---- cars ---- */
    const car = CC.buildCar({ type: 'powell', number: '16', sign: 'POWELL & HYDE STS.', dest: 'HYDE & BEACH', seed: 11 });
    car.group.position.x = -car.gripX; world.add(car.group);
    const other = CC.buildCar({ type: 'powell', number: '9', sign: 'POWELL & HYDE STS.', dest: 'POWELL & MARKET', seed: 5 });
    other.group.rotation.y = Math.PI; other.group.position.set(60, 0, OT); world.add(other.group);

    /* ---- labels ---- */
    const L = (set, text, x, y, z, dx, dy, parent) => CC.label('street', set, text, parent || world, x, y, z, dx, dy);
    L('under', 'Slot between the rails', 2.3, 0.0, 0, 30, -50);
    L('under', 'Running rail', 3.3, 0.0, 0.53, 44, 26);
    L('under', 'Cable, always moving', -3.1, REST, 0, -30, 50);
    L('under', 'Carrying pulleys', 2.6, -0.85, 0.05, 30, 50);
    L('under', 'Yoke: a frame holding rails and slot, cut away here', -1.8, -0.6, -0.26, 20, 100);
    L('under', 'Grip reaches down from the car', 0, -0.2, 0.02, -44, -36);
    L('grip', 'Grip lever', -0.12, car.floorY + 1.5, 0, 34, -30, car.grips[0].g);
    L('grip', 'Shank: a steel plate thin enough for the slot', 0, 0.2, 0.02, 60, -6, car.grips[0].g);
    L('grip', 'Jaws lined with soft steel dies', 0.25, -0.5, 0.05, 50, 30, car.grips[0].g);
    L('grip', 'Cable', -1.7, REST, 0, -30, 40);
    L('brakes', 'Wheel brakes: steel shoes on all eight wheels', car.P.trucks[0] - 0.93, 0.34, 0.6, -30, -110, car.group);
    L('brakes', 'Track brakes: fir blocks pressed on the rails', car.P.trucks[0], 0.1, 0.6, -20, 150, car.group);
    L('brakes', 'Slot brake: steel wedge rammed into the slot', -0.6, 0.12, 0.03, 30, 80, car.group);

    let g = 2, bw = 0, bt = 0, bs = 0, ghost = 0, deepG = 0, cut = 0, s = 0, v = CC.VC, t = 0, wait = 0;

    return {
      key: 'street', scene, world, car,
      get speed() { return v; },
      update(dt, st) {
        t += dt;
        if (st.snap) { ghost = st.ghost; deepG = st.deep || 0; cut = st.cut; const f0 = st.fog || [38, 150]; scene.fog.near = f0[0]; scene.fog.far = f0[1]; }
        g = CC.approach(g, st.grip, 6, dt); car.setGrip(g);
        bw = CC.approach(bw, st.brake.wheel ? 1 : 0, 9, dt);
        bt = CC.approach(bt, st.brake.track ? 1 : 0, 9, dt);
        bs = CC.approach(bs, st.brake.slot ? 1 : 0, 14, dt);
        car.setBrakes(bw, bt, bs);
        ghost = CC.approach(ghost, st.ghost, 4, dt); deepG = CC.approach(deepG, st.deep || 0, 4, dt); car.setGhost(ghost, deepG);
        const fg = st.fog || [38, 150];
        scene.fog.near = CC.approach(scene.fog.near, fg[0], 3, dt); scene.fog.far = CC.approach(scene.fog.far, fg[1], 3, dt);
        cut = CC.approach(cut, st.cut, 3.5, dt);
        cutMats.forEach((cm) => { cm.transparent = cut > 0.004; cm.opacity = 1 - cut; cm.depthWrite = cut < 0.5; });
        cutGroup.visible = cut < 0.985;

        const braking = st.brake.wheel || st.brake.track || st.brake.slot;
        if (g > 1.75 && !braking) v = Math.min(CC.VC, v + 1.1 * dt);
        else v = Math.max(0, v - ((st.coast || 0.35) + 1.1 * bw + 2.0 * bt + 9 * bs) * dt);
        s += v * dt;
        scroll.position.x = -(s % P);
        roadTex.offset.x = roadBump.offset.x = (s / TEXL) % 1;
        car.spin(v * dt);
        car.group.position.y = 0.004 * Math.sin(t * 31) * v / CC.VC;
        CC.ropeAdvance(cable, (CC.VC - v) * dt);
        pulleys.forEach((p) => { p.rotation.z -= CC.VC * dt / 0.13; });
        const lift = CC.smooth(0.1, 1, g);
        if (Math.abs(lift - lastLift) > 0.002) { shapeCable(lift); lastLift = lift; }

        // a car coming down the other track now and then
        other.group.visible = st.oncoming;
        if (wait > 0) wait -= dt;
        else {
          other.group.position.x -= (CC.VC + v) * dt; other.spin(CC.VC * dt);
          if (other.group.position.x < -120) { other.group.position.x = 120; wait = 6; }
        }

        const pulse = 0.5 + 0.5 * Math.sin(t * 3.2);
        car.highlight('grip', st.hi === 'grip' ? 0.22 + 0.2 * pulse : 0);
        const hb = st.hi === 'brakes' ? 0.1 : 0;
        car.highlight('shoe', hb + 0.9 * bw); car.highlight('fir', hb * 0.6 + 0.5 * bt); car.highlight('wedge', hb + 0.9 * bs);
      }
    };
  };
})();
