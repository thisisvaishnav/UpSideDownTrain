'use strict';
/* Scene 3: Powell & California, seen through the pavement. California's cable runs on top;
   Powell cars drop their cable, coast across and pick it up again. */
(function () {
  const T = THREE, C = CC.COL;

  CC.buildCross = function () {
    const scene = new T.Scene();
    scene.background = new T.Color(C.fog);
    scene.fog = new T.Fog(CC.lin(C.fog), 55, 140);
    CC.sky(scene, C.fog);
    CC.sun(scene, [20, 40, 24], [-36, 36, -36, 36], 125);

    const HALF = 44, RW = 5.2, TR = 1.6, lib = CC.townLib();
    // glassy street slabs so the conduits show through
    const glass = CC.mat(0x7c8286, { transparent: true, opacity: 0.3, roughness: 0.9, depthWrite: false });
    const sl1 = CC.box(HALF * 2, 0.1, RW * 2, glass, scene, 0, -0.05, 0, 0); sl1.renderOrder = 5;
    [-1, 1].forEach((s) => { const b = CC.box(RW * 2, 0.1, HALF - RW, glass, scene, 0, -0.05, s * (HALF + RW) / 2, 0); b.renderOrder = 5; });
    const st = new T.Group(); scene.add(st);                    // static set, merged below
    CC.box(HALF * 2, 0.5, HALF * 2, CC.mat(0xb4b1a6, { roughness: 1 }), st, 0, -2.45, 0, 2);
    const trough = CC.mat(0x8a8780, { roughness: 1 });
    [-TR, TR].forEach((o) => { CC.box(HALF * 2, 0.06, 0.6, trough, st, 0, -2.17, o, 2); CC.box(0.6, 0.06, HALF * 2, trough, st, o, -2.18, 0, 2); });
    // crosswalks and stop bars painted on the glass
    const paintW = CC.basic(0xe9e9e2, { transparent: true, opacity: 0.8 });
    [-1, 1].forEach((s) => {
      for (let k = -4; k <= 4; k++) { CC.box(0.5, 0.012, 2.6, paintW, st, k * 1.05, 0.008, s * (RW + 1.9), 0); CC.box(2.6, 0.012, 0.5, paintW, st, s * (RW + 1.9), 0.008, k * 1.05, 0); }
    });
    // corner blocks: sidewalks, buildings, lamps, trees and a few people
    const walk = CC.mat(0xb3b0a6, { roughness: 0.95 }), curb = CC.mat(0xc3c0b7, { roughness: 0.9 }), pm = CC.peopleMat();
    let bi = 0;
    [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => {
      const cx = sx * (HALF + RW) / 2, cz = sz * (HALF + RW) / 2, w = HALF - RW;
      CC.box(w, 2.35, w, walk, st, cx, -1.025, cz, 2);
      CC.box(w, 0.16, 0.18, curb, st, cx, 0.07, sz * (RW + 0.09), 2); CC.box(0.18, 0.16, w, curb, st, sx * (RW + 0.09), 0.07, cz, 2);
      const h = [22, 13, 16, 0][bi++];
      if (h) {
        const b = CC.block(lib, w - 4.5, w - 4.5, h, bi * 3 + 1, [sx > 0 ? '-x' : '+x', sz > 0 ? '-z' : '+z']);
        b.position.set(cx + sx * 2.25, 0.15, cz + sz * 2.25); st.add(b);
      }
      if (!h) return;                                            // the near corner stays clear so the crossing can be seen
      if (sz < 0) { const l = CC.lamp(lib); l.position.set(sx * (RW + 0.8), 0.15, sz * (RW + 0.8)); l.rotation.y = Math.atan2(-sx, -sz); st.add(l); }
      [10, 20, 30].forEach((d, k) => {
        const t1 = CC.tree(lib, bi * 7 + k, 0.9); t1.position.set(sx * (RW + 1.2), 0.15, sz * (RW + d)); st.add(t1);
        const t2 = CC.tree(lib, bi * 9 + k, 0.9); t2.position.set(sx * (RW + d), 0.15, sz * (RW + 1.2)); st.add(t2);
      });
      for (let k = 0; k < 4; k++) {
        const r = CC.rng(bi * 31 + k), along = 3 + r() * 24, onX = r() < 0.5;
        CC.human(st, onX ? sx * (RW + along) : sx * (RW + 1.4 + r() * 1.2), 0.15, onX ? sz * (RW + 1.4 + r() * 1.2) : sz * (RW + along), { face: r() * 6.28, seed: bi * 17 + k, mat: pm });
      }
    }));
    // signal tower on the corner: a little booth on a post with a flared roof
    const tw = CC.group(st, RW + 1.5, 0.15, -RW - 1.5), tg = CC.paint(0x3f5a49), tr = CC.paint(0x7a3b30);
    CC.cyl(0.16, 2.3, 'y', tg, tw, 0, 1.15, 0, 1, 10); CC.cyl(0.3, 0.3, 'y', tg, tw, 0, 0.15, 0, 1, 10);
    CC.mesh(new T.CylinderGeometry(1.0, 0.75, 0.35, 8), tg, tw, 0, 2.45, 0, 1);
    CC.mesh(new T.CylinderGeometry(0.95, 0.95, 0.5, 8), tg, tw, 0, 2.87, 0, 1);
    CC.mesh(new T.CylinderGeometry(0.9, 0.9, 0.85, 8), CC.pane(0x2b3a44), tw, 0, 3.55, 0, 0);
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; CC.box(0.07, 0.9, 0.07, lib.trim, tw, Math.cos(a) * 0.93, 3.55, Math.sin(a) * 0.93, 0); }
    CC.mesh(CC.latheGeo([[1.3, 0], [1.1, 0.1], [0.7, 0.3], [0.35, 0.6], [0.12, 0.8], [0, 0.95]], 8), tr, tw, 0, 3.98, 0, 1);
    CC.mesh(new T.SphereGeometry(0.1, 10, 8), lib.brass, tw, 0, 4.98, 0, 1);
    CC.bake(st);

    // rails
    const railM = CC.metal(0xa9adb1, { roughness: 0.35, metalness: 0.6 });
    [-TR, TR].forEach((o) => {
      [-0.5335, 0.5335, -0.045, 0.045].forEach((d) => {
        CC.box(HALF * 2, 0.06, 0.035, railM, scene, 0, -0.02, o + d, 0);
        CC.box(0.035, 0.06, HALF * 2, railM, scene, o + d, -0.02, 0, 0);
      });
    });

    // cables. California (along x) rides high; Powell (along z) ducks under near the crossing.
    const YN = -0.62, YG = -0.5, YD = -1.7;
    const calRope = CC.ropeTex(C.calif), powRope = CC.ropeTex(C.powell);
    const cal = CC.flexRope('x', -HALF, HALF, 0.4, 0.055, calRope); cal.position.z = TR; scene.add(cal);
    const cal2 = CC.flexRope('x', -HALF, HALF, 2, 0.055, calRope); cal2.position.z = -TR; cal2.userData.shape(() => YN); scene.add(cal2);
    const pow = CC.flexRope('z', -HALF, HALF, 0.4, 0.055, powRope); pow.position.x = TR; scene.add(pow);
    const pow2 = CC.flexRope('z', -HALF, HALF, 0.5, 0.055, powRope); pow2.position.x = -TR; scene.add(pow2);
    const dip = (z) => YN + (YD - YN) * (1 - CC.smooth(3.4, 8, Math.abs(z)));
    pow2.userData.shape(dip);
    // pulleys: carrying pulleys under both cables, depression pulleys above Powell's at the dip
    const pulM = CC.metal(0x80858b, { roughness: 0.35, side: T.DoubleSide }), depM = CC.metal(C.brass, { roughness: 0.35, side: T.DoubleSide });
    const prof = (r) => [[0.03, -0.09], [r + 0.05, -0.09], [r + 0.05, -0.065], [r, -0.03], [r, 0.03], [r + 0.05, 0.065], [r + 0.05, 0.09], [0.03, 0.09]];
    const gPz = CC.latheGeo(prof(0.12), 20, 'z'), gPx = CC.latheGeo(prof(0.12), 20, 'x'), gDep = CC.latheGeo(prof(0.15), 20, 'x');
    const pg = new T.Group(); scene.add(pg);
    for (let s = -40; s <= 40; s += 8) {
      [-TR, TR].forEach((o) => {
        CC.mesh(gPz, pulM, pg, s, YN - 0.175, o, 1);
        if (Math.abs(s) > 8) CC.mesh(gPx, pulM, pg, o, YN - 0.175, s, 1);
      });
    }
    [-TR, TR].forEach((o) => [-3.4, 3.4].forEach((z) => { CC.mesh(gDep, depM, pg, o, YD + 0.21, z, 1); CC.box(0.5, 0.06, 0.06, pulM, pg, o, YD + 0.21, z, 0); }));
    CC.bake(pg);

    // let-go and take-rope markers painted across the Powell track
    const LET = -9.5, TAKE = 9.5;
    CC.box(1.5, 0.02, 0.35, CC.basic(0xe8c33a), scene, TR, 0.014, LET, 0);
    CC.box(1.5, 0.02, 0.35, CC.basic(0xf1f1ea), scene, TR, 0.014, TAKE, 0);

    const pcar = CC.buildCar({ type: 'powell', number: '24', sign: 'POWELL & MASON STS.', dest: 'BAY & TAYLOR', seed: 21 });
    pcar.group.rotation.y = -Math.PI / 2; pcar.group.position.x = TR; scene.add(pcar.group);
    const ccar = CC.buildCar({ type: 'california', number: '53', sign: 'CALIFORNIA ST.', dest: 'VAN NESS AVE', seed: 31 });
    ccar.group.position.z = TR; scene.add(ccar.group);
    ccar.setGrip(2, 0); ccar.setGrip(0, 1);

    CC.label('cross', 'cross', 'California cable stays on top', scene, 3.2, YN, TR, 60, 70);
    CC.label('cross', 'cross', 'Powell cable ducks underneath', scene, -TR, YD, 0, -60, 70);
    CC.label('cross', 'cross', 'Let go here', scene, TR + 0.8, 0.05, LET, 50, -30);
    CC.label('cross', 'cross', 'Take the rope again', scene, TR + 0.8, 0.05, TAKE, 60, 20);
    CC.label('cross', 'cross', 'Depression pulleys push it down', scene, TR, YD + 0.2, -3.4, 30, -110);
    CC.label('cross', 'cross', 'Signal tower', scene, RW + 1.5, 5.0, -RW - 1.5, 30, -30);

    let t = 4, g = 2;
    const SPAN = 80, SPEED = CC.VC;
    const bump = (d) => { d = Math.max(0, Math.abs(d) - 0.32); return Math.exp(-(d * d) / 2.2); };

    return {
      key: 'cross', scene,
      update(dt) {
        t += dt;
        const pz = -SPAN / 2 + ((t * SPEED) % SPAN), cx = -SPAN / 2 + ((t * SPEED + SPAN / 2) % SPAN);
        // Powell car
        const gz = pz + pcar.gripX;                    // grip position along z
        const holding = gz < LET || gz > TAKE;
        g = CC.approach(g, holding ? 2 : 0, 7, dt);
        pcar.group.position.z = pz; pcar.setGrip(g); pcar.spin(SPEED * dt);
        const lift = CC.smooth(0.1, 1, g);
        pow.userData.shape((z) => { const b = dip(z); return b + (YG - b) * lift * bump(z - gz) * (Math.abs(gz) > 6 ? 1 : 0); });
        pcar.highlight('grip', holding ? 0.15 : 0.6);
        // California car
        ccar.group.position.x = cx; ccar.spin(SPEED * dt);
        const gx = cx + ccar.gripX;
        cal.userData.shape((x) => YN + (YG - YN) * bump(x - gx));
        ccar.highlight('grip', 0.15);
        CC.ropeAdvance(cal, CC.VC * dt); CC.ropeAdvance(cal2, -CC.VC * dt);
        CC.ropeAdvance(pow, CC.VC * dt); CC.ropeAdvance(pow2, -CC.VC * dt);
      }
    };
  };
})();
