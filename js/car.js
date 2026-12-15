'use strict';
/* Procedural cable car, modelled part by part. Local frame: +x forward, +y up, y = 0 at the rail head.
   Static parts are merged per material; wheels, levers, jaws and brake parts stay separate so they can move. */
(function () {
  const T = THREE, C = CC.COL;
  const R_WHEEL = 0.28;

  function textTex(w, h, bg, draw) {
    return CC.canvasTex(w, h, (g) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, w, h); });
  }
  const serif = (px, wt) => (wt || 700) + ' ' + px + 'px Besley, Georgia, "Times New Roman", serif';
  const GOLD = '#e2bd58';

  CC.buildCar = function (o) {
    o = o || {};
    const type = o.type || 'powell', cal = type === 'california';
    const car = new T.Group(), ghost = [], deep = [];
    const G = (m) => { ghost.push(m); return m; }, D = (m) => { deep.push(m); return m; };
    const bodyHex = cal ? 0x7a1b27 : C.maroon, bodyCss = '#' + new T.Color(bodyHex).getHexString();
    const M = {
      paint: G(CC.paint(bodyHex)), cream: G(CC.paint(0xeadfc0, { clearcoat: 0.3, roughness: 0.55 })),
      roof: G(CC.mat(0xb9b29d, { roughness: 0.95 })), ceil: G(CC.mat(0xd9cfae, { roughness: 0.8 })),
      wood: G(new T.MeshStandardMaterial({ map: CC.grainTex(0xa06a3a), roughness: 0.55 })),
      floor: G(new T.MeshStandardMaterial({ map: CC.grainTex(0x74503a, 9), roughness: 0.8 })),
      board: G(new T.MeshStandardMaterial({ map: CC.grainTex(0x5d4332), roughness: 0.85 })),
      dark: G(CC.mat(0x202327, { roughness: 0.7 })),
      glass: G(CC.glass(0x1f2a33, 0.36)), amber: G(CC.glass(0x6f6a3a, 0.5)),
      brass: G(CC.metal(0xcaa544, { roughness: 0.25, metalness: 0.95, side: T.DoubleSide })),
      steel: D(CC.metal(0x595e65, { roughness: 0.42, side: T.DoubleSide })), iron: D(CC.metal(0x302e2c, { metalness: 0.45, roughness: 0.62 })),
      wheel: D(CC.metal(0x6c7178, { roughness: 0.34, metalness: 0.8, side: T.DoubleSide })),
      grip: CC.metal(0x6a7078, { roughness: 0.36 }), gripC: CC.metal(0x8c939b, { roughness: 0.3 }),
      die: CC.metal(0xc9a03c, { roughness: 0.3 }), shoe: D(CC.metal(0x74797f, { roughness: 0.5 })),
      fir: D(new T.MeshStandardMaterial({ map: CC.grainTex(0xd6b98c), roughness: 0.8 })), wedge: D(CC.metal(0xb23a2e, { metalness: 0.3, roughness: 0.5 })),
      redLever: G(CC.paint(0xb5362b)), lamp: CC.basic(0xfff1c2), tail: CC.basic(0xc8362c)
    };
    const hw = 1.1, FLOOR = 0.8, BELT = 1.64, HEAD = 2.36, EAVE = 2.58;
    const P = cal
      ? { x0: -4.4, x1: 4.4, open: [[1.5, 4.4, 1], [-4.4, -1.5, -1]], cabin: [-1.5, 1.5], trucks: [2.95, -2.95], grips: [2.95, -2.95] }
      : { x0: -4.15, x1: 4.05, open: [[0.55, 4.05, 1]], cabin: [-3.05, 0.55], platform: [-4.15, -3.05], trucks: [2.25, -2.25], grips: [2.25] };
    const L = P.x1 - P.x0, mid = (P.x0 + P.x1) / 2;
    const B = (w, h, d, m, x, y, z, sh, par) => CC.box(w, h, d, m, par || car, x, y, z, sh);
    const plane = (w, h, tex, x, y, z, ry, rx) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), G(new T.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.32, roughness: 0.5, metalness: 0.2, transparent: true, alphaTest: 0.03, polygonOffset: true, polygonOffsetFactor: -2 })));
      m.position.set(x, y, z); m.rotation.y = ry || 0; if (rx) m.rotation.x = rx; car.add(m); return m;
    };

    /* ---- underframe and floor ---- */
    [-1, 1].forEach((s) => B(L - 0.1, 0.16, 0.1, M.dark, mid, 0.68, s * (hw - 0.05)));
    for (let x = P.x0 + 0.5; x < P.x1; x += 0.95) B(0.09, 0.1, 2.1, M.dark, x, 0.67, 0);
    B(L, 0.045, 2.2, M.floor, mid, FLOOR - 0.022, 0);
    [-1, 1].forEach((s) => {                                   // truss rods and queen posts
      CC.tube([[-2.7, 0.62, s * 0.86], [-1.05, 0.36, s * 0.86], [1.05, 0.36, s * 0.86], [2.7, 0.62, s * 0.86]].map((p) => [p[0] + mid * 0.2, p[1], p[2]]), 0.016, M.iron, car, 1);
      [-1.05, 1.05].forEach((x) => B(0.05, 0.26, 0.05, M.iron, x + mid * 0.2, 0.49, s * 0.86));
    });

    /* ---- enclosed cabin ---- */
    const [c0, c1] = P.cabin, cl = c1 - c0, cm = (c0 + c1) / 2, nWin = Math.round(cl / 0.9), bay = cl / nWin;
    const panelTex = textTex(1024, 256, null, (g, w, h) => {
      g.strokeStyle = GOLD; g.lineWidth = 8; g.strokeRect(26, 26, w - 52, h - 52); g.lineWidth = 3.5; g.strokeRect(44, 44, w - 88, h - 88);
      g.fillStyle = GOLD; g.font = serif(118, 800); g.fillText(o.number || '16', w / 2, h / 2 + 6);
      g.font = serif(40, 700); g.fillText('MUNICIPAL', w * 0.25, h / 2 + 4); g.fillText('RAILWAY', w * 0.76, h / 2 + 4);
    });
    [-1, 1].forEach((s) => {
      B(cl, BELT - FLOOR + 0.16, 0.05, M.paint, cm, (BELT + FLOOR - 0.16) / 2, s * hw);
      plane(cl - 0.24, 0.62, panelTex, cm, 1.2, s * (hw + 0.027), s > 0 ? 0 : Math.PI);
      CC.cyl(0.025, cl + 0.04, 'x', M.cream, car, cm, 0.7, s * (hw + 0.025), 1, 8);
      B(cl + 0.06, 0.07, 0.1, M.cream, cm, BELT, s * (hw + 0.01));
      for (let i = 0; i <= nWin; i++) B(0.09, HEAD - BELT, 0.085, M.cream, c0 + i * bay, (HEAD + BELT) / 2, s * hw);
      for (let i = 0; i < nWin; i++) {
        const x = c0 + (i + 0.5) * bay, ww = bay - 0.09;
        B(ww, 0.035, 0.04, M.cream, x, BELT + 0.055, s * hw); B(ww, 0.04, 0.04, M.cream, x, 2.07, s * hw); B(ww, 0.03, 0.04, M.cream, x, HEAD - 0.015, s * hw);
        B(ww, 2.05 - BELT - 0.07, 0.012, M.glass, x, (2.05 + BELT + 0.07) / 2, s * (hw - 0.005), 0);
        B(ww, HEAD - 2.09 - 0.03, 0.012, M.amber, x, (HEAD + 2.09 - 0.03) / 2, s * (hw - 0.005), 0);
      }
      B(cl + 0.06, EAVE - HEAD - 0.02, 0.07, M.paint, cm, (EAVE + HEAD) / 2 - 0.01, s * hw);
      B(cl + 0.08, 0.03, 0.09, M.cream, cm, HEAD + 0.01, s * hw);
      // inside: a bench along the wall
      B(cl - 0.3, 0.05, 0.4, M.wood, cm, 1.22, s * (hw - 0.26)); B(cl - 0.3, 0.4, 0.03, M.wood, cm, 1.0, s * (hw - 0.44));
    });
    [c0, c1].forEach((x) => {                                    // bulkheads with a sliding door
      [-1, 1].forEach((s) => {
        const zc = s * (hw + 0.38) / 2, zw = hw - 0.38;
        B(0.05, BELT - FLOOR + 0.1, zw, M.paint, x, (BELT + FLOOR - 0.1) / 2, zc);
        B(0.06, 0.06, zw, M.cream, x, BELT, zc); B(0.012, HEAD - BELT - 0.06, zw - 0.06, M.glass, x, (HEAD + BELT) / 2, zc, 0);
        B(0.085, HEAD - FLOOR, 0.085, M.cream, x, (HEAD + FLOOR) / 2, s * 0.38); B(0.085, HEAD - FLOOR, 0.085, M.cream, x, (HEAD + FLOOR) / 2, s * hw);
      });
      B(0.06, EAVE - HEAD, 2.2, M.paint, x, (EAVE + HEAD) / 2, 0);
      const dx = x + (x === c0 ? 0.035 : -0.035);                 // the door leaf itself, half open
      B(0.035, 0.85, 0.68, M.paint, dx, FLOOR + 0.425, 0.3); B(0.012, 0.62, 0.52, M.glass, dx, 1.98, 0.3, 0);
      [[0.03, 0.72, 0.07, 1.99, -0.01], [0.03, 0.72, 0.07, 1.99, 0.61], [0.03, 0.07, 0.68, 2.32, 0.3], [0.03, 0.07, 0.68, 1.66, 0.3]].forEach((q) => B(q[0], q[1], q[2], M.cream, dx, q[3], q[4]));
      CC.cyl(0.012, 0.16, 'y', M.brass, car, dx + (x === c0 ? -0.03 : 0.03), 1.45, 0.02, 0, 6);
    });

    /* ---- open sections ---- */
    const signTex = textTex(1024, 80, null, (g, w, h) => {
      g.strokeStyle = GOLD; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = GOLD; g.font = serif(50, 800); g.fillText(o.sign || 'POWELL & HYDE STS.', w / 2, h / 2 + 3);
    });
    const destTex = textTex(512, 96, '#15171a', (g, w, h) => { g.fillStyle = '#f4f1e6'; g.font = '700 44px "Public Sans", Arial, sans-serif'; g.fillText(o.dest || 'HYDE & BEACH', w / 2, h / 2 + 2); });
    const numTex = textTex(128, 96, null, (g, w, h) => { g.fillStyle = GOLD; g.font = serif(64, 800); g.fillText(o.number || '16', w / 2, h / 2 + 4); });
    const seatSpots = [];
    P.open.forEach(([x0, x1, dir], oi) => {
      const end = dir > 0 ? x1 : x0, inner = dir > 0 ? x0 : x1, len = x1 - x0, xm = (x0 + x1) / 2;
      const postX = [0, 1, 2, 3].map((i) => inner + dir * (0.1 + (len - 0.2) * i / 3));
      [-1, 1].forEach((s) => {
        postX.forEach((x, i) => {
          B(0.075, EAVE - FLOOR, 0.075, M.cream, x, (EAVE + FLOOR) / 2, s * (hw - 0.035));
          [-1, 1].forEach((e) => { if ((i === 0 && e * dir < 0) || (i === 3 && e * dir > 0)) return; const b = B(0.03, 0.34, 0.05, M.cream, x + e * 0.12, EAVE - 0.2, s * (hw - 0.035)); b.rotation.z = e * 0.75; });
          if (i > 0) {                                           // grab pole
            CC.cyl(0.017, 1.35, 'y', M.brass, car, x, 1.68, s * (hw + 0.045), 1, 8);
            [1.05, 2.3].forEach((y) => CC.cyl(0.012, 0.09, 'z', M.brass, car, x, y, s * (hw + 0.01), 0, 6));
          }
        });
        B(len, 0.1, 0.085, M.cream, xm, EAVE - 0.05, s * (hw - 0.04));
        B(len - 0.1, 0.15, 0.025, M.paint, xm, EAVE - 0.18, s * (hw + 0.005));
        plane(len - 0.5, 0.13, signTex, xm, EAVE - 0.18, s * (hw + 0.02), s > 0 ? 0 : Math.PI);
        // bench: slatted seat and back, facing outward
        const bl = len - 0.62, bx = xm - dir * 0.06;
        for (let k = 0; k < 4; k++) B(bl, 0.022, 0.085, M.wood, bx, 1.236, s * (0.5 + k * 0.105));
        CC.cyl(0.022, bl, 'x', M.wood, car, bx, 1.228, s * 0.875, 1, 8);
        B(bl, 0.42, 0.025, M.paint, bx, 1.01, s * 0.87);
        for (let k = 0; k < 5; k++) { const sl = B(bl, 0.078, 0.02, M.wood, bx, 1.32 + k * 0.105, s * (0.47 - k * 0.024)); sl.rotation.x = s * 0.22; }
        [-1, 0, 1].forEach((e) => {
          const p = B(0.04, 0.62, 0.05, M.dark, bx + e * (bl / 2 - 0.02), 1.5, s * 0.41); p.rotation.x = s * 0.22;
          if (e) { B(0.035, 0.035, 0.42, M.iron, bx + e * (bl / 2), 1.42, s * 0.66); const t = CC.mesh(new T.TorusGeometry(0.07, 0.014, 6, 14, Math.PI), M.iron, car, bx + e * (bl / 2), 1.35, s * 0.86, 1); t.rotation.y = Math.PI / 2; }
        });
        for (let x = bx - bl / 2 + 0.32; x < bx + bl / 2 - 0.2; x += 0.58) seatSpots.push([x, s]);
        // running board on iron hangers
        B(len + 0.16, 0.045, 0.3, M.board, xm, 0.43, s * (hw + 0.2));
        B(len + 0.16, 0.05, 0.02, M.steel, xm, 0.43, s * (hw + 0.355));
        postX.forEach((x) => { B(0.045, 0.3, 0.03, M.iron, x, 0.56, s * (hw + 0.07)); const d = B(0.035, 0.32, 0.03, M.iron, x, 0.52, s * (hw + 0.2)); d.rotation.x = s * 0.85; });
      });
      // dash, headlight, windscreen, destination sign, bumper
      CC.rbox(2.24, 0.92, 0.06, 0.1, 'x', M.paint, car, end + dir * 0.02, FLOOR + 0.46, 0);
      CC.cyl(0.02, 2.2, 'z', M.brass, car, end + dir * 0.02, FLOOR + 0.95, 0, 1, 8);
      [-1, 1].forEach((s) => plane(0.4, 0.3, numTex, end + dir * 0.055, 1.3, s * 0.7, dir > 0 ? Math.PI / 2 : -Math.PI / 2));
      CC.cyl(0.155, 0.17, 'x', M.dark, car, end + dir * 0.13, 1.28, 0, 1, 20);
      CC.mesh(new T.TorusGeometry(0.15, 0.022, 8, 24), M.brass, car, end + dir * 0.215, 1.28, 0, 1).rotation.y = Math.PI / 2;
      const lens = CC.mesh(new T.SphereGeometry(0.14, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.4), M.lamp, car, end + dir * 0.12, 1.28, 0, 0); lens.rotation.z = -dir * Math.PI / 2;
      [-(hw - 0.04), -0.38, 0.38, hw - 0.04].forEach((z) => B(0.07, HEAD - 1.72, 0.07, M.cream, end, (HEAD + 1.72) / 2, z));
      [-0.74, 0, 0.74].forEach((z) => B(0.012, HEAD - 1.78, z ? 0.64 : 0.7, M.glass, end, (HEAD + 1.76) / 2, z, 0));
      B(0.08, EAVE - HEAD, 2.24, M.paint, end, (EAVE + HEAD) / 2, 0);
      plane(1.1, 0.19, destTex, end + dir * 0.045, (EAVE + HEAD) / 2, 0, dir > 0 ? Math.PI / 2 : -Math.PI / 2);
      CC.rbox(0.16, 0.2, 2.34, 0.04, 'z', M.board, car, end + dir * 0.13, 0.6, 0);
      [-0.05, 0.02].forEach((y) => B(0.02, 0.025, 2.2, M.steel, end + dir * 0.215, 0.6 + y, 0));
      for (let k = -2; k <= 2; k++) { const sl = B(0.03, 0.3, 0.09, M.board, end + dir * 0.02, 0.36, k * 0.42); sl.rotation.z = dir * 0.5; }   // lifeguard
      B(0.05, 0.05, 1.9, M.iron, end - dir * 0.04, 0.26, 0);
      // steel tread plate around the levers
      B(1.25, 0.012, 0.66, M.steel, P.grips[oi] - dir * 0.3, FLOOR + 0.006, 0);
    });

    /* ---- rear platform (Powell cars) ---- */
    if (P.platform) {
      const [p0, p1] = P.platform, pm = (p0 + p1) / 2;
      CC.rbox(2.24, 0.92, 0.06, 0.1, 'x', M.paint, car, p0 - 0.02, FLOOR + 0.46, 0);
      CC.cyl(0.02, 2.2, 'z', M.brass, car, p0 - 0.02, FLOOR + 0.95, 0, 1, 8);
      plane(0.4, 0.3, numTex, p0 - 0.055, 1.3, 0.7, -Math.PI / 2);
      CC.mesh(new T.SphereGeometry(0.06, 12, 8), M.tail, car, p0 - 0.06, 1.3, -0.7, 0);
      [-1, 1].forEach((s) => {
        B(0.075, EAVE - FLOOR, 0.075, M.cream, p0 + 0.04, (EAVE + FLOOR) / 2, s * (hw - 0.035));
        B(p1 - p0, 0.1, 0.085, M.cream, pm, EAVE - 0.05, s * (hw - 0.04));
        CC.tube([[p0 + 0.04, 1.7, s * (hw - 0.03)], [p1 - 0.45, 1.7, s * (hw - 0.03)]], 0.018, M.brass, car, 1);
        CC.cyl(0.017, 1.3, 'y', M.brass, car, p1 - 0.45, 1.5, s * (hw - 0.03), 1, 8);
        B(0.6, 0.045, 0.3, M.board, p1 - 0.3, 0.43, s * (hw + 0.2)); B(0.045, 0.3, 0.03, M.iron, p1 - 0.3, 0.56, s * (hw + 0.07));
      });
      CC.rbox(0.16, 0.2, 2.34, 0.04, 'z', M.board, car, p0 - 0.13, 0.6, 0);
      B(0.02, 0.025, 2.2, M.steel, p0 - 0.215, 0.58, 0);
      // conductor's brake: a staff with a goose-neck handle
      CC.cyl(0.02, 1.0, 'y', M.steel, car, p0 + 0.32, FLOOR + 0.5, 0.62, 1, 8);
      CC.tube([[p0 + 0.32, FLOOR + 1.0, 0.62], [p0 + 0.34, FLOOR + 1.1, 0.6], [p0 + 0.46, FLOOR + 1.13, 0.52], [p0 + 0.6, FLOOR + 1.1, 0.45]], 0.018, M.steel, car, 1);
      CC.mesh(new T.SphereGeometry(0.035, 10, 8), M.brass, car, p0 + 0.6, FLOOR + 1.1, 0.45, 1);
    }

    /* ---- roof: arched deck with rounded ends, clerestory on top ---- */
    const rx0 = P.x0 - 0.2, rx1 = P.x1 + 0.24;
    CC.mesh(CC.roofGeo(rx0, rx1, 1.3, 0.15, 1.0, 0.045), M.roof, car, 0, EAVE + 0.01, 0);
    [-1, 1].forEach((s) => B(rx1 - rx0 - 2.0, 0.06, 0.03, M.cream, (rx0 + rx1) / 2, EAVE - 0.01, s * 1.29));
    const k0 = P.x0 + 0.75, k1 = P.x1 - 0.85, kl = k1 - k0, km = (k0 + k1) / 2, KY = EAVE + 0.12;
    [-1, 1].forEach((s) => {
      B(kl, 0.05, 0.05, M.cream, km, KY + 0.035, s * 0.58); B(kl, 0.05, 0.05, M.cream, km, KY + 0.235, s * 0.58);
      B(kl - 0.06, 0.15, 0.012, M.amber, km, KY + 0.135, s * 0.58, 0);
      for (let x = k0; x <= k1 + 0.01; x += kl / Math.round(kl / 0.46)) B(0.035, 0.16, 0.055, M.cream, x, KY + 0.135, s * 0.58);
    });
    [k0, k1].forEach((x) => B(0.05, 0.25, 1.16, M.cream, x, KY + 0.135, 0));
    CC.mesh(CC.roofGeo(k0 - 0.28, k1 + 0.28, 0.72, 0.085, 0.6, 0.04), M.roof, car, 0, KY + 0.265, 0);
    P.open.forEach(([x0, x1, dir]) => {                           // roof gong
      const bx = (dir > 0 ? x1 : x0) - dir * 0.2;
      CC.mesh(CC.latheGeo([[0, 0.11], [0.05, 0.105], [0.11, 0.075], [0.15, 0.02], [0.16, 0], [0.145, 0], [0.1, 0.06], [0, 0.085]], 24), M.brass, car, bx, EAVE + 0.2, 0, 1);
      CC.cyl(0.015, 0.1, 'y', M.iron, car, bx, EAVE + 0.17, 0, 0, 6);
    });

    /* ---- trucks ---- */
    const wheels = [], shoes = [], blocks = [];
    const wheelProf = (f) => [[0.045, -0.075], [0.1, -0.075], [0.1, -0.04], [0.21, -0.022], [0.245, -0.05 * f - 0.02 * (1 - f)], [0.315, -0.05], [0.318, -0.036], [0.286, -0.022], [0.279, 0.045], [0.25, 0.045], [0.22, 0.02], [0.1, 0.04], [0.1, 0.075], [0.045, 0.075]];
    const gWheelA = CC.latheGeo(wheelProf(1), 40, 'z'), gWheelB = CC.latheGeo(wheelProf(1).map((p) => [p[0], -p[1]]).reverse(), 40, 'z');
    const shoeGeo = (sign) => {
      const sh = new T.Shape(), a0 = (sign > 0 ? 0 : Math.PI) - 0.5, a1 = a0 + 1.0;
      sh.absarc(0, 0, 0.345, a0, a1, false); sh.absarc(0, 0, 0.29, a1, a0, true);
      const g = new T.ExtrudeGeometry(sh, { depth: 0.075, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -0.0375); return g;
    };
    const gShoe = { 1: shoeGeo(1), '-1': shoeGeo(-1) };
    const gCoil = new T.TorusGeometry(0.052, 0.012, 6, 14).rotateX(Math.PI / 2);
    P.trucks.forEach((tx) => {
      const tg = CC.group(car, tx, 0, 0);
      B(0.34, 0.12, 1.62, M.iron, 0, 0.55, 0, 3, tg);
      [-0.6, 0.6].forEach((ax) => {
        CC.cyl(0.045, 1.56, 'z', M.steel, tg, ax, R_WHEEL, 0, 1, 12);
        CC.tube([[ax + Math.sign(ax) * 0.4, 0.3, -0.62], [ax + Math.sign(ax) * 0.4, 0.3, 0.62]], 0.02, M.iron, tg, 1);   // brake beam
        [-1, 1].forEach((s) => {
          const w = CC.group(tg, ax, R_WHEEL, s * 0.522); w.userData.dyn = true;
          CC.mesh(s > 0 ? gWheelA : gWheelB, M.wheel, w, 0, 0, 0, 1);
          for (let k = 0; k < 6; k++) { const rb = CC.box(0.11, 0.022, 0.02, M.iron, w, Math.cos(k * Math.PI / 3) * 0.16, Math.sin(k * Math.PI / 3) * 0.16, s * 0.03, 0); rb.rotation.z = k * Math.PI / 3; }
          wheels.push(w);
          CC.rbox(0.17, 0.2, 0.11, 0.03, 'z', M.iron, tg, ax, R_WHEEL + 0.01, s * 0.775);                 // journal box
          B(0.12, 0.13, 0.015, M.steel, ax, R_WHEEL + 0.01, s * 0.835, 1, tg);
          [-1, 1].forEach((e) => B(0.03, 0.3, 0.07, M.iron, ax + e * 0.105, R_WHEEL + 0.05, s * 0.775, 1, tg));
          const sign = Math.sign(ax), sh = CC.mesh(gShoe[sign], M.shoe, tg, ax + sign * 0.016, R_WHEEL, s * 0.522, 1);
          sh.userData.dyn = true; sh.userData.rest = sh.position.x; sh.userData.dir = -sign; shoes.push(sh);
          B(0.025, 0.24, 0.025, M.iron, ax + sign * 0.36, 0.42, s * 0.6, 0, tg);
        });
      });
      [-1, 1].forEach((s) => {
        B(1.76, 0.045, 0.075, M.iron, 0, 0.47, s * 0.775, 3, tg);                                      // arch-bar side frame
        CC.tube([[-0.72, 0.19, s * 0.775], [-0.3, 0.13, s * 0.775], [0.3, 0.13, s * 0.775], [0.72, 0.19, s * 0.775]], 0.022, M.iron, tg, 1);
        B(0.5, 0.03, 0.12, M.iron, 0, 0.145, s * 0.775, 1, tg);
        [-0.14, 0.14].forEach((x) => { for (let k = 0; k < 6; k++) CC.mesh(gCoil, M.steel, tg, x, 0.18 + k * 0.05, s * 0.775, 1); });
        const b = CC.group(tg, 0, 0.07, s * 0.5335); b.userData.dyn = true;                              // track brake
        CC.rbox(0.61, 0.1, 0.075, 0.012, 'z', M.fir, b, 0, 0.05, 0, 1);
        CC.box(0.66, 0.02, 0.095, M.iron, b, 0, 0.11, 0, 1); [-0.33, 0.33].forEach((x) => CC.box(0.02, 0.07, 0.095, M.iron, b, x, 0.085, 0, 0));
        [-0.2, 0.2].forEach((x) => CC.cyl(0.014, 0.3, 'y', M.steel, b, x, 0.27, 0, 0, 6));
        blocks.push(b);
      });
      CC.cyl(0.022, 1.2, 'z', M.steel, tg, 0, 0.44, 0, 0, 8);
    });
    // emergency slot brake: an 18-inch steel wedge in a guide under the car
    let wedge = null;
    if (!cal) {
      B(0.08, 0.2, 0.09, M.iron, -0.6, 0.5, 0);
      wedge = CC.group(car, -0.6, 0.27, 0); wedge.userData.dyn = true;
      const ws = new T.Shape(); ws.moveTo(-0.23, 0.17); ws.lineTo(0.23, 0.17); ws.lineTo(0.2, -0.17); ws.lineTo(-0.14, -0.17); ws.closePath();
      const wg = new T.ExtrudeGeometry(ws, { depth: 0.022, bevelEnabled: false }); wg.translate(0, 0, -0.011);
      CC.mesh(wg, M.wedge, wedge, 0, 0, 0, 1); CC.box(0.05, 0.4, 0.028, M.iron, wedge, 0, 0.35, 0, 0);
    }

    /* ---- grip and levers ---- */
    const grips = [];
    const gRoller = CC.latheGeo([[0, -0.045], [0.04, -0.045], [0.04, -0.03], [0.024, -0.012], [0.024, 0.012], [0.04, 0.03], [0.04, 0.045], [0, 0.045]], 14, 'z');
    P.grips.forEach((gx, gi) => {
      const dir = gi === 0 ? 1 : -1;
      const g = CC.group(car, gx, 0, 0); g.userData.dyn = true;
      // quadrant with ratchet teeth, bolted to the floor
      const qx = -dir * 0.12;
      [-1, 1].forEach((s) => { CC.mesh(new T.TorusGeometry(0.42, 0.012, 6, 28, Math.PI * 0.62), M.brass, g, qx, FLOOR + 0.02, s * 0.04, 0).rotation.z = Math.PI * 0.19; });
      for (let k = 0; k < 13; k++) { const a = Math.PI * (0.21 + 0.58 * k / 12); const t = CC.box(0.02, 0.03, 0.07, M.brass, g, qx + Math.cos(a) * 0.435, FLOOR + 0.02 + Math.sin(a) * 0.435, 0, 0); t.rotation.z = a; }
      CC.box(0.5, 0.03, 0.14, M.iron, g, qx, FLOOR + 0.02, 0, 0);
      const lever = CC.group(g, qx, FLOOR + 0.03, 0);
      CC.mesh(new T.CylinderGeometry(0.016, 0.03, 1.32, 8).scale(1.3, 1, 0.8), M.grip, lever, 0, 0.66, 0, 1);
      CC.cyl(0.024, 0.2, 'y', M.wood, lever, 0, 1.42, 0, 1, 10); CC.mesh(new T.SphereGeometry(0.03, 10, 8), M.brass, lever, 0, 1.53, 0, 1);
      CC.box(0.012, 0.9, 0.012, M.steel, lever, dir * 0.045, 0.85, 0, 0); CC.box(0.07, 0.014, 0.014, M.steel, lever, dir * 0.03, 1.3, 0, 0);
      CC.cyl(0.03, 0.14, 'z', M.steel, lever, 0, 0, 0, 0, 10);
      CC.cyl(0.02, 0.26, 'y', M.steel, g, dir * 0.2, FLOOR + 0.13, 0, 0, 8);                           // adjuster
      CC.mesh(new T.TorusGeometry(0.06, 0.012, 6, 16), M.brass, g, dir * 0.2, FLOOR + 0.27, 0, 0).rotation.x = Math.PI / 2;
      // shank: outer plates and the sliding centre plate, thin enough to pass the slot
      CC.box(0.56, 1.24, 0.014, M.grip, g, 0, 0.16, 0, 1);
      const centre = CC.box(0.2, 1.3, 0.02, M.gripC, g, 0, 0.2, 0, 0);
      [[-0.22, 0.7], [0.22, 0.7], [-0.22, 0.25], [0.22, 0.25], [-0.22, -0.3], [0.22, -0.3]].forEach((q) => CC.cyl(0.014, 0.03, 'z', M.steel, g, q[0], q[1], 0, 0, 6));
      CC.box(1.1, 0.07, 0.1, M.grip, g, 0, 0.74, 0, 0);                                                  // carrier bar resting on the truck
      CC.rbox(0.66, 0.085, 0.2, 0.02, 'z', M.grip, g, 0, -0.43, 0, 1);                                   // crotch
      const jaws = [-1, 1].map((s) => {
        const j = CC.group(g, 0, -0.5, 0);
        CC.rbox(0.6, 0.11, 0.034, 0.012, 'z', M.grip, j, 0, 0, s * 0.017, 1);
        CC.box(0.5, 0.06, 0.012, M.die, j, 0, 0, s * 0.003, 0);
        [-0.2, 0, 0.2].forEach((x) => CC.cyl(0.011, 0.04, 'z', M.steel, j, x, 0.03, s * 0.02, 0, 6));
        j.userData.s = s; return j;
      });
      [-0.36, 0.36].forEach((x) => CC.mesh(gRoller, M.steel, g, x, -0.552, 0, 0));
      [-0.36, 0.36].forEach((x) => CC.box(0.03, 0.12, 0.14, M.grip, g, x, -0.47, 0, 0));
      // track-brake lever, slot-brake lever, wheel-brake pedal
      const tb = CC.group(g, -dir * 0.48, FLOOR, -0.2);
      CC.mesh(new T.CylinderGeometry(0.014, 0.024, 1.25, 8), M.steel, tb, 0, 0.62, 0, 1); CC.cyl(0.022, 0.16, 'y', M.wood, tb, 0, 1.3, 0, 1, 8);
      const sb = CC.group(g, -dir * 0.48, FLOOR, 0.22);
      CC.mesh(new T.CylinderGeometry(0.014, 0.022, 0.95, 8), M.redLever, sb, 0, 0.47, 0, 1); CC.cyl(0.022, 0.14, 'y', M.redLever, sb, 0, 0.98, 0, 1, 8);
      sb.rotation.z = -dir * 0.25;
      CC.box(0.16, 0.02, 0.09, M.steel, g, dir * 0.42, FLOOR + 0.07, 0.2, 0).rotation.z = dir * 0.3;
      grips.push({ g, lever, jaws, centre, tb, sb, dir, value: 2 });
    });

    /* ---- crew and riders ---- */
    if (o.people !== false) {
      const rnd = CC.rng(o.seed || 7), pmat = G(CC.peopleMat()); let n = 1;
      const sd = () => (o.seed || 7) * 100 + (n++);
      CC.human(car, P.grips[0] - 0.62, FLOOR, 0, { crew: true, pose: 'grip', face: Math.PI / 2, seed: sd(), mat: pmat });
      if (P.platform) CC.human(car, P.platform[0] + 0.62, FLOOR, 0.2, { crew: true, pose: 'stand', face: Math.PI / 2 - 0.5, seed: sd(), mat: pmat });
      seatSpots.forEach(([x, s]) => { if (rnd() < 0.72) CC.human(car, x, 1.25, s * 0.66, { pose: 'sit', face: s > 0 ? 0 : Math.PI, seed: sd(), mat: pmat }); });
      P.open.forEach(([x0, x1, dir]) => {
        [-1, 1].forEach((s) => [0.33, 0.66, 1].forEach((f) => {
          if (rnd() < 0.6) return;
          const x = (dir > 0 ? x0 : x1) + dir * (0.1 + (x1 - x0 - 0.2) * f) - dir * 0.02;
          CC.human(car, x - 0.14, 0.455, s * (hw + 0.2), { pose: 'hang', hand: s > 0 ? -1 : 1, face: s > 0 ? Math.PI * 0.86 : Math.PI * 0.14, seed: sd(), mat: pmat });
        }));
      });
      for (let x = c0 + 0.45; x < c1 - 0.3; x += 0.62) [-1, 1].forEach((s) => { if (rnd() < 0.45) CC.human(car, x, 1.25, s * (hw - 0.32), { pose: 'sit', face: s > 0 ? Math.PI : 0, seed: sd(), mat: pmat }); });
    }

    CC.bake(car);

    const api = {
      group: car, type, P, mats: M, wheels, shoes, blocks, wedge, grips, gripX: P.grips[0], floorY: FLOOR,
      // 0 = released, 1 = cable rides loose in the jaws, 2 = full grip
      setGrip(v, which) {
        const gr = grips[which || 0]; gr.value = v;
        gr.lever.rotation.z = gr.dir * CC.lerp(-0.42, 0.42, v / 2);
        const gap = v < 1 ? CC.lerp(0.16, 0.068, v) : CC.lerp(0.068, 0.05, v - 1);
        gr.jaws.forEach((j) => { j.position.z = j.userData.s * gap / 2; });
        gr.centre.position.y = 0.2 + 0.03 * CC.clamp(v - 1, 0, 1);
      },
      setBrakes(wheel, track, slot) {
        shoes.forEach((s) => { s.position.x = s.userData.rest + s.userData.dir * 0.016 * wheel; });
        blocks.forEach((b) => { b.position.y = 0.07 * (1 - track); });
        if (wedge) wedge.position.y = 0.27 - 0.33 * slot;
        grips.forEach((gr) => { gr.tb.rotation.z = gr.dir * 0.4 * track; gr.sb.rotation.z = gr.dir * (-0.25 + 0.6 * slot); });
      },
      spin(dist) { wheels.forEach((w) => { w.rotation.z -= dist / R_WHEEL; }); },
      setGhost(a, d) {                    // a: body 0 solid .. 1 x-ray; d: same for the running gear
        const fade = (list, v, k) => {
          const on = v > 0.01;
          list.forEach((m) => {
            if (m._o === undefined) { m._o = m.opacity; m._t = m.transparent; }
            m.transparent = on || m._t;
            m.opacity = m._o * (1 - k * v);
            m.depthWrite = !on;
          });
        };
        fade(ghost, a, 0.93); fade(deep, d || 0, 0.72);
      },
      highlight(part, k) {                // part: 'grip' | 'shoe' | 'fir' | 'wedge'
        const ms = { grip: [M.grip, M.gripC], shoe: [M.shoe], fir: [M.fir], wedge: [M.wedge] }[part];
        const c = { grip: 0xffb347, shoe: 0xff7a3c, fir: 0xffa040, wedge: 0xff3b2e }[part];
        ms.forEach((m) => { m.emissive.setHex(c); m.emissiveIntensity = k; });
      }
    };
    api.setGrip(2); api.setBrakes(0, 0, 0);
    return api;
  };
})();
