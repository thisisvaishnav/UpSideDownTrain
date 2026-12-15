'use strict';
/* Scene 2: the powerhouse winding room. One bay per cable: motor, reduction gears, two winding wheels
   wrapped in a figure 8, and a tension wheel on a carriage. Layout is simplified. */
(function () {
  const T = THREE, C = CC.COL;

  function gearGeo(rp, n, width, hole) {
    const s = new T.Shape(), m = 2 * rp / n, ro = rp + m, rr = rp - 1.2 * m, da = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) {
      const a = i * da;
      [[rr, 0], [rr, 0.2], [ro, 0.36], [ro, 0.64], [rr, 0.8]].forEach((q, k) => { const x = Math.cos(a + q[1] * da) * q[0], y = Math.sin(a + q[1] * da) * q[0]; (i || k) ? s.lineTo(x, y) : s.moveTo(x, y); });
    }
    s.closePath();
    const h = new T.Path(); h.absarc(0, 0, hole, 0, Math.PI * 2, true); s.holes.push(h);
    const g = new T.ExtrudeGeometry(s, { depth: width, bevelEnabled: false, curveSegments: 24 }); g.translate(0, 0, -width / 2); return g;
  }

  CC.buildPower = function () {
    const scene = new T.Scene();
    scene.background = new T.Color(C.fog);
    scene.fog = new T.Fog(CC.lin(C.fog), 70, 170);
    CC.sky(scene, C.fog);
    CC.sun(scene, [-14, 34, 26], [-28, 28, -24, 24], 110, 0.95);

    /* ---- the room ---- */
    const room = new T.Group(); scene.add(room);
    const floorTex = CC.canvasTex(1024, 1024, (g, w, h) => {
      g.fillStyle = '#8b8c87'; g.fillRect(0, 0, w, h);
      const r = CC.rng(9);
      for (let i = 0; i < 14000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)'; g.fillRect(r() * w, r() * h, 2 + r() * 3, 1 + r() * 2); }
      for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(30,26,22,' + (0.02 + r() * 0.05) + ')'; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 60, 8 + r() * 30, r() * 3, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    });
    floorTex.wrapS = floorTex.wrapT = T.RepeatWrapping; floorTex.repeat.set(5, 3.5);
    const floorBump = CC.noiseTex(256, 3, 90, 170, 30); floorBump.repeat.set(20, 14);
    CC.mesh(new T.BoxGeometry(44, 0.6, 30), new T.MeshStandardMaterial({ map: floorTex, bumpMap: floorBump, bumpScale: 0.01, roughness: 0.85 }), scene, 0, -0.3, 0, 2);
    const brick = (rw, nWin) => {
      const draw = (bump) => CC.canvasTex(2048, 1024, (g, w, h) => {
        g.fillStyle = bump ? '#404040' : '#6b3a2e'; g.fillRect(0, 0, w, h);
        const r = CC.rng(4);
        for (let y = 0; y < h; y += 16) for (let x = (y / 16 % 2) * 22 - 22; x < w; x += 44) {
          const k = 0.82 + r() * 0.36, v = Math.round(150 + k * 60);
          g.fillStyle = bump ? 'rgb(' + v + ',' + v + ',' + v + ')' : 'rgb(' + Math.round(158 * k) + ',' + Math.round(80 * k) + ',' + Math.round(62 * k) + ')';
          g.fillRect(x + 1.5, y + 1.5, 41, 13);
        }
        for (let i = 0; i < nWin; i++) {                          // tall arched windows, bright with daylight
          const ww = 150, wh = 600, x = (i + 0.5) * w / nWin - ww / 2, y = 230;
          const arch = (pad) => { g.beginPath(); g.moveTo(x - pad, y + wh + pad); g.lineTo(x - pad, y); g.arc(x + ww / 2, y, ww / 2 + pad, Math.PI, 0); g.lineTo(x + ww + pad, y + wh + pad); g.closePath(); };
          g.fillStyle = bump ? '#c8c8c8' : '#d9d2bf'; arch(16); g.fill();
          if (bump) { g.fillStyle = '#303030'; arch(0); g.fill(); continue; }
          const gr = g.createLinearGradient(0, y - 80, 0, y + wh); gr.addColorStop(0, '#eef4f6'); gr.addColorStop(1, '#b9cad3'); g.fillStyle = gr; arch(0); g.fill();
          g.strokeStyle = '#d9d2bf'; g.lineWidth = 7; g.beginPath(); g.moveTo(x + ww / 2, y - 75); g.lineTo(x + ww / 2, y + wh);
          for (let k = 0; k < 5; k++) { g.moveTo(x, y + k * 125); g.lineTo(x + ww, y + k * 125); } g.stroke();
        }
        if (!bump) { g.fillStyle = 'rgba(40,30,25,.5)'; g.fillRect(0, h - 60, w, 60); }
      });
      const t = draw(false), b = draw(true);
      [t, b].forEach((x) => { x.wrapS = T.RepeatWrapping; x.repeat.set(rw, 1); });
      return new T.MeshStandardMaterial({ map: t, bumpMap: b, bumpScale: 0.03, roughness: 0.95 });
    };
    CC.mesh(new T.BoxGeometry(44, 14, 0.7), brick(1, 8), scene, 0, 7, -15.35, 2);
    CC.mesh(new T.BoxGeometry(0.7, 14, 30), brick(1, 5), scene, -22.35, 7, 0, 2);
    const trimM = CC.mat(0xd9d2bf, { roughness: 0.9 });
    for (let i = 0; i <= 8; i++) CC.box(0.7, 14, 0.25, CC.mat(0x8a4838, { roughness: 0.95 }), room, -22 + i * 5.5, 7, -14.9);
    CC.box(44, 0.5, 0.5, trimM, room, 0, 13.6, -14.85); CC.box(44, 1.1, 0.3, CC.mat(0x4a4f4a), room, 0, 0.55, -14.9);

    const green = CC.paint(0x2c5a4d, { roughness: 0.5, side: T.DoubleSide }), yellow = CC.paint(0xd9a521, { roughness: 0.55, side: T.DoubleSide });
    const blue = CC.paint(0x3f5f78), grey = CC.metal(0x767b80, { roughness: 0.5 }), dark = CC.metal(0x33373b, { roughness: 0.55 });
    const steel = CC.metal(0xa3a8ad, { roughness: 0.25, metalness: 0.9 }), concrete = CC.mat(0x9c9b95, { roughness: 0.95 }), rail = CC.metal(0x55595e, { roughness: 0.4 });
    const safety = CC.paint(0xe0aa1e, { roughness: 0.6 });

    const R = 2.1, CY = 2.6, AX = -2.75, BX = 2.75, RT = 1.05, TX = 12.5, IN = -21.6, GZ = -0.98;
    const phi = Math.asin(2 * R / (BX - AX)), th = Math.PI / 2 - phi;      // tangent angle of the crossing strands
    const names = [['California', 'calif', '21,700 ft'], ['Hyde', 'hyde', '16,000 ft'], ['Mason', 'mason', '10,300 ft'], ['Powell', 'powell', '9,300 ft']];
    const ropes = [], spinA = [], spinB = [], spinT = [], pinions = [];
    const gBull = gearGeo(1.45, 58, 0.24, 1.12), gPin = gearGeo(0.35, 14, 0.28, 0.1);
    const gFin = new T.CylinderGeometry(0.68, 0.68, 0.035, 28).rotateZ(Math.PI / 2);
    const gBell = CC.latheGeo([[0, 0], [0.3, 0.02], [0.52, 0.1], [0.62, 0.24], [0.62, 0.3], [0, 0.3]], 28, 'x');
    const gTruckW = CC.latheGeo([[0.03, -0.05], [0.17, -0.05], [0.17, -0.035], [0.14, -0.025], [0.14, 0.05], [0.03, 0.05]], 16, 'z');

    names.forEach((nm, i) => {
      const zb = -8.1 + i * 5.4, bay = CC.group(scene, 0, 0, zb), st = CC.group(bay);      // st: static parts, merged below
      const g1 = -0.13, gm = 0, g2 = 0.13;
      const pts = [];
      const add = (x, y, z) => pts.push(new T.Vector3(x, y, z));
      const arc = (cx, a0, a1, z0, z1) => {
        const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 0.14));
        for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * k / n; add(cx + R * Math.cos(a), CY + R * Math.sin(a), z0 + (z1 - z0) * k / n); }
      };
      const line = (ax, ay, az, bx, by, bz, n) => { for (let k = 1; k < n; k++) add(ax + (bx - ax) * k / n, ay + (by - ay) * k / n, az + (bz - az) * k / n); };
      add(IN, CY + R, g1); line(IN, CY + R, g1, AX, CY + R, g1, 6);
      arc(AX, Math.PI / 2, th, g1, g1);                                             // over the first wheel
      line(AX + R * Math.cos(th), CY + R * Math.sin(th), g1, BX + R * Math.cos(th + Math.PI), CY + R * Math.sin(th + Math.PI), g1, 4);
      arc(BX, th + Math.PI, th + Math.PI + (2 * Math.PI - 2 * th), g1, gm);        // around the driver
      line(BX + R * Math.cos(Math.PI - th), CY + R * Math.sin(Math.PI - th), gm, AX + R * Math.cos(-th), CY + R * Math.sin(-th), gm, 4);
      arc(AX, -th, -th - (2 * Math.PI - 2 * th), gm, g2);                         // around the idler
      line(AX + R * Math.cos(th), CY + R * Math.sin(th), g2, BX + R * Math.cos(th + Math.PI), CY + R * Math.sin(th + Math.PI), g2, 4);
      arc(BX, th + Math.PI, 1.5 * Math.PI, g2, g2);                                // under the driver
      line(BX, CY - R, g2, TX, CY - R, g2, 6);
      for (let k = 0; k <= 16; k++) { const a = Math.PI * k / 16; add(TX + RT * Math.sin(a), CY - R, g2 + RT - RT * Math.cos(a)); }
      line(TX, CY - R, g2 + 2 * RT, IN, CY - R, g2 + 2 * RT, 12); add(IN, CY - R, g2 + 2 * RT);
      const rope = CC.ropeAlong(pts, 0.045, CC.ropeTex(C[nm[1]]));
      bay.add(rope); ropes.push(rope);

      // winding wheels on A-frame pedestals
      [[AX, spinA], [BX, spinB]].forEach(([x, arr], wi) => {
        const sh = CC.sheave2(R, 0.52, [g1, gm, g2], green, green, 8); sh.position.set(x, CY, 0); bay.add(sh); arr.push(sh);
        const z0 = wi ? -1.35 : -0.75;
        CC.cyl(0.13, 0.75 - z0 + 0.2, 'z', steel, st, x, CY, (0.75 + z0) / 2 + 0.1, 1, 18);
        [-0.62, 0.62].forEach((z) => {
          CC.box(1.9, 0.5, 0.6, concrete, st, x, 0.25, z);
          [-1, 1].forEach((e) => { const leg = CC.rbox(0.22, CY - 0.5, 0.2, 0.04, 'z', grey, st, x + e * 0.42, (CY + 0.4) / 2, z); leg.rotation.z = e * 0.3; });
          CC.box(0.9, 0.12, 0.24, grey, st, x, 1.3, z); CC.box(1.5, 0.08, 0.4, grey, st, x, 0.54, z);
          CC.rbox(0.56, 0.36, 0.3, 0.08, 'z', dark, st, x, CY, z);
          [-0.2, 0.2].forEach((e) => CC.cyl(0.03, 0.06, 'y', steel, st, x + e, CY + 0.2, z, 0, 6));
        });
      });
      // bull gear on the driver shaft, pinion, gearbox, coupling and motor
      const bull = CC.group(bay, BX, CY, GZ);
      CC.mesh(gBull, yellow, bull, 0, 0, 0, 1);
      for (let k = 0; k < 6; k++) { const sp = CC.box(1.2, 0.14, 0.1, yellow, bull, 0, 0, 0, 1); sp.rotation.z = k * Math.PI / 3; sp.translateX(0.62); }
      CC.cyl(0.3, 0.3, 'z', yellow, bull, 0, 0, 0, 1, 20);
      CC.bake(bull); spinB.push(bull);
      const px = BX + 1.8, pin = CC.mesh(gPin, steel, bay, px, CY, GZ, 1); pinions.push(pin);
      CC.cyl(0.09, 0.5, 'z', steel, st, px, CY, GZ - 0.25, 1, 12);
      const gx = px + 0.35, gz = GZ - 0.95;
      CC.box(2.1, CY - 0.85, 1.5, concrete, st, gx, (CY - 0.85) / 2, gz);
      CC.rbox(1.8, 1.5, 1.1, 0.18, 'z', blue, st, gx, CY - 0.05, gz);
      CC.box(1.9, 0.08, 1.2, dark, st, gx, CY - 0.05, gz);
      for (let k = -2; k <= 2; k++) { CC.box(0.05, 1.4, 1.14, blue, st, gx + k * 0.36, CY - 0.05, gz); [-1, 1].forEach((e) => CC.cyl(0.03, 0.05, 'y', steel, st, gx + k * 0.36, CY + 0.0, gz + e * 0.58, 0, 6)); }
      CC.cyl(0.07, 0.5, 'x', steel, st, gx + 1.1, CY, gz, 1, 12);
      CC.cyl(0.2, 0.3, 'x', dark, st, gx + 1.3, CY, gz, 1, 16);                                  // coupling
      for (let k = 0; k < 8; k++) CC.cyl(0.025, 0.34, 'x', steel, st, gx + 1.3, CY + Math.sin(k * 0.785) * 0.15, gz + Math.cos(k * 0.785) * 0.15, 0, 6);
      const mx = gx + 2.55;
      CC.box(2.3, CY - 0.82, 1.6, concrete, st, mx, (CY - 0.82) / 2, gz);
      CC.cyl(0.62, 1.7, 'x', blue, st, mx, CY, gz, 1, 28);
      for (let k = 0; k < 15; k++) CC.mesh(gFin, blue, st, mx - 0.7 + k * 0.1, CY, gz, 1);
      CC.mesh(gBell, blue, st, mx - 1.15, CY, gz, 1); const b2 = CC.mesh(gBell, blue, st, mx + 1.15, CY, gz, 1); b2.rotation.z = Math.PI;
      CC.rbox(0.5, 0.3, 0.44, 0.05, 'x', dark, st, mx, CY + 0.72, gz);
      [-0.6, 0.6].forEach((e) => CC.box(0.3, 0.24, 1.5, dark, st, mx + e, CY - 0.7, gz));
      CC.box(0.4, 0.2, 0.01, steel, st, mx, CY + 0.2, gz + 0.685, 0);
      // tension wheel on its carriage, with a screw to take up stretch
      const tz = g2 + RT;
      const tw = CC.group(bay, TX, CY - R, tz); tw.rotation.x = Math.PI / 2;
      const tsh = CC.sheave2(RT, 0.24, [0], yellow, yellow, 6); tw.add(tsh); spinT.push(tsh);
      CC.cyl(0.1, 0.9, 'y', steel, st, TX, 0.45, tz, 1, 14);
      [-1, 1].forEach((s) => {
        CC.box(3.2, 0.2, 0.16, grey, st, TX, 0.42, tz + s * 1.28); CC.box(3.2, 0.2, 0.16, grey, st, TX, 0.82, tz + s * 1.28);
        [-1.2, 0, 1.2].forEach((e) => CC.box(0.14, 0.4, 0.14, grey, st, TX + e, 0.62, tz + s * 1.28));
        CC.box(11, 0.05, 0.16, rail, st, TX + 2.2, 0.025, tz + s * 1.28, 2); CC.box(11, 0.14, 0.035, rail, st, TX + 2.2, 0.1, tz + s * 1.28); CC.box(11, 0.04, 0.09, rail, st, TX + 2.2, 0.18, tz + s * 1.28);
        [-1.25, 1.25].forEach((e) => CC.mesh(gTruckW, dark, st, TX + e, 0.34, tz + s * 1.28, 1));
      });
      [-1.5, 1.5].forEach((e) => CC.box(0.18, 0.2, 2.7, grey, st, TX + e, 0.62, tz));
      CC.box(0.6, 0.14, 2.7, grey, st, TX, 0.9, tz); CC.box(0.6, 0.12, 2.7, grey, st, TX, 0.12, tz);
      CC.cyl(0.035, 4.2, 'x', steel, st, TX + 3.6, 0.62, tz, 1, 10);
      CC.box(0.5, 1.0, 1.0, concrete, st, TX + 5.7, 0.5, tz); CC.mesh(new T.TorusGeometry(0.28, 0.03, 8, 20), safety, st, TX + 6.0, 0.62, tz, 1).rotation.y = Math.PI / 2;
      // where the strands leave through the wall
      [[CY + R, g1], [CY - R, g2 + 2 * RT]].forEach(([y, z]) => { CC.box(0.5, 0.9, 0.9, CC.mat(0x141516), st, -21.95, y, z, 0); CC.box(0.2, 1.1, 0.12, trimM, st, -21.9, y, z - 0.5); CC.box(0.2, 1.1, 0.12, trimM, st, -21.9, y, z + 0.5); CC.box(0.2, 0.12, 1.12, trimM, st, -21.9, y + 0.5, z); });
      CC.bake(st);

      CC.label('power', 'power', nm[0] + ' cable · ' + nm[2], bay, -9 - i * 2.2, CY + R, g1, -20, -40);
      if (i === 3) {
        CC.label('power', 'power', 'Winding wheels, wrapped in a figure 8', bay, 0, CY + 0.4, 0.3, 30, 80);
        CC.label('power', 'power', 'Gears and 510 hp motor', bay, mx, CY + 0.7, gz, 50, -40);
        CC.label('power', 'power', 'Tension wheel on a sliding carriage', bay, TX, CY - R + 0.2, tz, 40, 50);
      }
    });
    CC.label('power', 'power', 'Out to the street', scene, IN, 0.6, -8.1 + 0.13 + 2 * RT, -30, 50);

    // signs naming each cable, hung from a beam over the incoming strands
    const signs = new T.Group(); scene.add(signs);
    CC.box(0.3, 0.4, 24, dark, signs, -8.5, 7.6, 0); [-11.6, 11.6].forEach((z) => CC.box(0.35, 7.8, 0.35, dark, signs, -8.5, 3.9, z));
    names.forEach((nm, i) => {
      const zb = -8.1 + i * 5.4;
      const tex = CC.canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#1f3b33'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8e2d0'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#f1ecdf'; g.font = '700 62px Besley, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nm[0].toUpperCase(), w / 2, h / 2 + 4); });
      const sg = new T.Mesh(new T.BoxGeometry(0.08, 0.75, 3.0), [new T.MeshStandardMaterial({ map: tex, roughness: 0.6 }), new T.MeshStandardMaterial({ map: tex, roughness: 0.6 }), dark, dark, dark, dark]);
      sg.position.set(-8.5, 6.75, zb); sg.castShadow = true; scene.add(sg);
      [-1.2, 1.2].forEach((e) => CC.cyl(0.02, 0.5, 'y', steel, signs, -8.5, 7.3, zb + e, 0, 6));
    });
    // guard rail, visitors' gallery along the back wall, and two people for scale
    const pm = CC.peopleMat();
    for (let x = -20; x <= 20; x += 2.5) CC.cyl(0.04, 1.1, 'y', safety, signs, x, 0.55, 13.4, 1, 8);
    [0.6, 1.1].forEach((y) => CC.cyl(0.035, 40, 'x', safety, signs, 0, y, 13.4, 1, 8));
    CC.box(40, 0.25, 2.6, CC.mat(0x5d6165, { roughness: 0.7 }), signs, 0, 4.4, -13.6); CC.box(40, 0.5, 0.2, dark, signs, 0, 4.1, -12.4);
    for (let x = -19.5; x <= 19.5; x += 3) { CC.cyl(0.035, 1.1, 'y', safety, signs, x, 5.05, -12.4, 1, 8); CC.box(0.25, 4.3, 0.25, dark, signs, x, 2.15, -12.5); }
    [5.0, 5.6].forEach((y) => CC.cyl(0.03, 40, 'x', safety, signs, 0, y, -12.4, 1, 8));
    [[-6, -13.2, 0.3], [-5.2, -13.0, -0.2], [3, -13.3, 0], [9.5, -13.1, 0.4], [10.3, -13.2, -0.3]].forEach((q, k) => CC.human(signs, q[0], 4.53, q[1], { face: q[2], seed: 60 + k, mat: pm }));
    CC.human(signs, 6.2, 0, 11.2, { face: 2.6, seed: 90, mat: pm, crew: true }); CC.human(signs, 7.1, 0, 11.6, { face: -2.4, seed: 91, mat: pm });
    CC.bake(signs); CC.bake(room);

    return {
      key: 'power', scene,
      update(dt) {
        const d = CC.VC * dt, w = d / R;
        ropes.forEach((r) => CC.ropeAdvance(r, d));
        spinA.forEach((s) => { s.rotation.z -= w; });
        spinB.forEach((s) => { s.rotation.z += w; });
        pinions.forEach((p) => { p.rotation.z -= w * 58 / 14; });
        spinT.forEach((s) => { s.rotation.z += d / RT; });
      }
    };
  };
})();
