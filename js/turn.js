'use strict';
/* Scene 4: the Powell & Market turntable. The cable loops round a terminal sheave short of
   the table; the car coasts on and the crew push it round by hand. */
(function () {
  const T = THREE, C = CC.COL;

  CC.buildTurn = function () {
    const scene = new T.Scene();
    scene.background = new T.Color(C.fog);
    scene.fog = new T.Fog(CC.lin(C.fog), 42, 115);
    CC.sky(scene, C.fog);
    CC.sun(scene, [18, 38, 22], [-34, 34, -40, 30], 125);

    const TRK = 1.5, SZ = -15, C0 = -13, C1 = -6.5, lib = CC.townLib();
    const xin = (z) => -TRK * (1 - CC.smooth(C0, C1, z));
    const dxin = (z) => (xin(z + 0.05) - xin(z - 0.05)) / 0.1;

    // plaza you can see through, sheave pit below
    const plaza = CC.mat(0xa88473, { transparent: true, opacity: 0.34, depthWrite: false, roughness: 0.9 });
    const pl = CC.box(70, 0.1, 110, plaza, scene, 0, -0.06, -35, 0); pl.renderOrder = 5;
    const st = new T.Group(); scene.add(st);
    CC.box(70, 0.4, 110, CC.mat(0xb4b1a6, { roughness: 1 }), st, 0, -1.9, -35, 2);
    const pit = CC.mat(0x8a8780, { roughness: 1 });
    CC.box(4.8, 0.08, 4.8, pit, st, 0, -1.66, SZ, 2);
    [-1, 1].forEach((s) => { CC.box(0.12, 1.5, 4.8, pit, st, s * 2.4, -0.95, SZ, 2); CC.box(4.8, 1.5, 0.12, pit, st, 0, -0.95, SZ + s * 2.4, 2); });
    [-TRK, TRK].forEach((x) => CC.box(0.6, 0.06, 62, pit, st, x, -1.67, SZ - 31, 2));

    // Powell Street: buildings, sidewalks, lamps and trees
    const walk = CC.mat(0xb3b0a6, { roughness: 0.95 });
    [[-1, 19, 4], [1, 24, 9]].forEach(([s, h, seed]) => {
      const b = CC.block(lib, 26, 62, h, seed, [s < 0 ? '+x' : '-x', '+z']); b.position.set(s * 24, 0.16, -53); st.add(b);
      CC.box(30, 0.3, 66, walk, st, s * 23, 0.0, -53, 2);
      [-28, -44, -60].forEach((z, k) => { const t = CC.tree(lib, seed + k, 1.0); t.position.set(s * 9.2, 0.15, z); st.add(t); });
      [-24, -52].forEach((z) => { const l = CC.lamp(lib); l.position.set(s * 8.6, 0.15, z); l.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2; st.add(l); });
    });

    // rails
    const railM = CC.metal(0x6a6f75, { roughness: 0.3, metalness: 0.85 }), slotM = CC.mat(0x1c1e20);
    [-1, 1].forEach((side) => {
      [-0.5335, 0.5335, 0].forEach((off) => {
        const pts = [];
        for (let z = -78; z <= -4.75; z += 0.75) pts.push(new T.Vector3((side < 0 ? xin(z) : -xin(z)) + off, 0.0, z));
        const tube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 120, off ? 0.035 : 0.02, 6), off ? railM : slotM);
        tube.castShadow = !!off; st.add(tube);
      });
    });

    // turntable: plank deck on a steel frame, turning inside a ring
    const R = 4.7;
    const planks = CC.canvasTex(1024, 1024, (g, w, h) => {
      const r = CC.rng(2);
      for (let x = 0; x < w; x += 40) {
        const k = 0.78 + r() * 0.34; g.fillStyle = 'rgb(' + Math.round(136 * k) + ',' + Math.round(100 * k) + ',' + Math.round(68 * k) + ')'; g.fillRect(x, 0, 39, h);
        for (let i = 0; i < 30; i++) { g.strokeStyle = 'rgba(0,0,0,' + (0.04 + r() * 0.08) + ')'; g.lineWidth = 1; const xx = x + r() * 39; g.beginPath(); g.moveTo(xx, 0); g.lineTo(xx + (r() - 0.5) * 6, h); g.stroke(); }
        for (let y = r() * 300; y < h; y += 260 + r() * 200) { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x, y, 39, 2); [8, 30].forEach((d) => { g.beginPath(); g.arc(x + d, y + 12, 2.5, 0, 7); g.arc(x + d, y - 10, 2.5, 0, 7); g.fill(); }); }
      }
      g.fillStyle = 'rgba(0,0,0,.35)'; for (let x = 0; x < w; x += 40) g.fillRect(x + 39, 0, 1.5, h);
    });
    const dark = CC.metal(0x3a3e43, { roughness: 0.5 });
    CC.cyl(R + 0.3, 0.6, 'y', CC.mat(0x26282b, { roughness: 1 }), st, 0, -0.38, 0, 2, 56);
    CC.mesh(new T.TorusGeometry(R + 0.16, 0.07, 8, 72), dark, st, 0, 0.0, 0, 2).rotation.x = Math.PI / 2;
    const disc = CC.group(scene);
    CC.mesh(new T.CylinderGeometry(R, R, 0.14, 64), [dark, new T.MeshStandardMaterial({ map: planks, roughness: 0.8 }), dark], disc, 0, -0.03, 0, 2);
    [-0.5335, 0.5335].forEach((x) => CC.box(0.06, 0.07, R * 2 - 0.1, railM, disc, x, 0.05, 0, 1));
    CC.box(0.03, 0.02, R * 2 - 0.1, slotM, disc, 0, 0.045, 0, 0);
    CC.cyl(0.5, 0.02, 'y', dark, disc, 0, 0.045, 0, 0, 20);
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.4; CC.cyl(0.05, 0.03, 'y', dark, disc, Math.cos(a) * 4.4, 0.05, Math.sin(a) * 4.4, 0, 8); }
    const pm = CC.peopleMat();
    const crew = [CC.human(disc, 1.6, 0.04, 3.7, { face: -Math.PI / 2, crew: true, pose: 'grip', seed: 3, mat: pm, bake: true }), CC.human(disc, -1.6, 0.04, -3.7, { face: Math.PI / 2, crew: true, pose: 'grip', seed: 4, mat: pm, bake: true })];

    // terminal sheave and the cable loop
    const pts = [];
    for (let z = -78; z < SZ; z += 6) pts.push(new T.Vector3(-TRK, -0.5, z));
    for (let k = 0; k <= 16; k++) { const a = Math.PI * k / 16; pts.push(new T.Vector3(-TRK * Math.cos(a), -0.5, SZ + TRK * Math.sin(a))); }
    for (let z = SZ - 3; z >= -78; z -= 6) pts.push(new T.Vector3(TRK, -0.5, z));
    const rope = CC.ropeAlong(pts, 0.04, CC.ropeTex(C.powell)); scene.add(rope);
    const sh = CC.group(scene, 0, -0.5, SZ); sh.rotation.x = Math.PI / 2;
    const green = CC.paint(0x2c5a4d, { side: T.DoubleSide });
    const wheel = CC.sheave2(TRK, 0.22, [0], green, green, 6); sh.add(wheel);
    CC.cyl(0.12, 1.1, 'y', CC.metal(C.steel), st, 0, -1.1, SZ, 1); CC.box(1.0, 0.2, 1.0, pit, st, 0, -1.55, SZ, 2);

    // queue behind rope stanchions, ticket booth
    for (let i = 0; i < 16; i++) {
      const zz = 3.5 - Math.min(i, 10) * 1.0, xx = 6.6 + Math.sin(i * 1.7) * 0.3 + (i > 10 ? (i - 10) * 0.85 : 0);
      CC.human(st, xx, 0, zz, { face: Math.PI + Math.sin(i * 2.3) * 0.5, seed: 20 + i, mat: pm });
    }
    const brass = CC.metal(0xc9a23f, { roughness: 0.3 }), ropeM = CC.mat(0x7a1f2b, { roughness: 0.8 });
    [5.8, 7.5].forEach((x) => {
      for (let z = 4.5; z >= -7.5; z -= 3) {
        CC.cyl(0.03, 0.95, 'y', brass, st, x, 0.475, z, 1, 8); CC.cyl(0.16, 0.03, 'y', brass, st, x, 0.015, z, 0, 12); CC.mesh(new T.SphereGeometry(0.05, 8, 6), brass, st, x, 0.97, z, 0);
        if (z > -7.5) CC.tube([[x, 0.9, z], [x, 0.72, z - 1.5], [x, 0.9, z - 3]], 0.02, ropeM, st, 0, 6);
      }
    });
    const booth = CC.group(st, -8, 0, 2.5), bp = CC.paint(C.maroon), cream = CC.paint(0xeadfc0);
    CC.rbox(2.4, 2.4, 2.4, 0.15, 'y', bp, booth, 0, 1.2, 0);
    CC.box(1.5, 0.85, 0.06, CC.pane(0x24313b), booth, 0, 1.6, 1.2, 0);
    [[1.66, 0.08, 0, 2.06], [1.66, 0.08, 0, 1.14], [0.08, 1.0, -0.79, 1.6], [0.08, 1.0, 0.79, 1.6]].forEach((q) => CC.box(q[0], q[1], 0.1, cream, booth, q[2], q[3], 1.2));
    CC.box(1.7, 0.06, 0.3, cream, booth, 0, 1.12, 1.33);
    CC.mesh(CC.roofGeo(-1.6, 1.6, 1.6, 0.3, 0.9, 0.06), CC.mat(0xb9b29d, { roughness: 0.95 }), booth, 0, 2.42, 0);
    const sgn = CC.canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#6d1f2b'; g.fillRect(0, 0, w, h); g.fillStyle = '#e2bd58'; g.font = '700 50px Besley, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CABLE CAR TICKETS', w / 2, h / 2 + 3); });
    const sp = new T.Mesh(new T.PlaneGeometry(2.0, 0.36), new T.MeshStandardMaterial({ map: sgn, roughness: 0.6 })); sp.position.set(0, 2.27, 1.215); booth.add(sp);
    CC.bake(st);

    const car = CC.buildCar({ type: 'powell', number: '11', sign: 'POWELL & HYDE STS.', dest: 'HYDE & BEACH', seed: 44 });
    scene.add(car.group);

    CC.label('turn', 'turn', 'Turntable, pushed round by the crew', scene, 4.3, 0.1, -1.8, 70, -24);
    CC.label('turn', 'turn', 'Terminal sheave sends the cable back uphill', scene, 0, -0.5, SZ + TRK, 70, 30);
    CC.label('turn', 'turn', 'Car drops the cable here and coasts on', scene, -TRK, 0.05, SZ - 2.5, -50, -40);
    CC.label('turn', 'turn', 'Outbound track', scene, TRK, 0.05, -26, 50, -30);

    const V = CC.VC, TC = 12, TD = 4;                       // cruise seconds, deceleration seconds
    const D = V * TC + V * TD / 2;                          // run-in distance
    const T_IN = TC + TD, T_ROT = 6, LOOP = 2 * T_IN + T_ROT + 2;
    let t = 9, lastZ = -D;

    return {
      key: 'turn', scene,
      update(dt) {
        t = (t + dt) % LOOP;
        let z, a = 0, out = false;
        if (t < T_IN) z = t < TC ? -D + V * t : -V * TD / 2 + V * ((t - TC) - (t - TC) * (t - TC) / (2 * TD));
        else if (t < T_IN + 1) z = 0;
        else if (t < T_IN + 1 + T_ROT) { z = 0; a = Math.PI * CC.smooth(0, 1, (t - T_IN - 1) / T_ROT); }
        else if (t < T_IN + 2 + T_ROT) { z = 0; a = Math.PI; out = true; }
        else { const u = t - (T_IN + 2 + T_ROT); out = true; a = Math.PI; z = u < TD ? -V * u * u / (2 * TD) : -V * TD / 2 - V * (u - TD); }
        const x = out ? -xin(z) : xin(z), dx = dxin(z);
        car.group.position.set(x, 0.05 * CC.smooth(-5.2, -4.2, z), z);
        car.group.rotation.y = z > -0.01 ? -Math.PI / 2 + a : (out ? Math.atan2(1, dx) : Math.atan2(-1, dx));
        disc.rotation.y = a % Math.PI;
        const turning = a > 0.001 && a < Math.PI - 0.001;
        crew.forEach((c) => { c.visible = turning; });
        car.spin(Math.abs(z - lastZ)); lastZ = z;
        const gz = z + (out ? -car.gripX : car.gripX);
        car.setGrip(CC.approach(car.grips[0].value, gz < SZ - 1.5 ? 2 : 0, 7, dt));
        car.highlight('grip', 0.2);
        CC.ropeAdvance(rope, V * dt);
        wheel.rotation.z -= V * dt / TRK;
      }
    };
  };
})();
