'use strict';
/* Optics Valley Skyrail ("Photon" / 光子号) 2-car articulated suspended monorail train + 4 internal powered bogies.
   Local frame: +x forward, +y up, y = 0 at the interior car floor (y = 5.15 world). */
(function () {
  const T = THREE;
  const R_DRIVE = 0.32;
  const R_GUIDE = 0.14;

  function textTex(w, h, bg, draw) {
    return CC.canvasTex(w, h, (g) => {
      if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
      g.textAlign = 'center'; g.textBaseline = 'middle';
      draw(g, w, h);
    });
  }

  /* Loft a streamlined nose (dir = +1, xBase = 11, xTip = 12) or tail (dir = -1, xBase = -11, xTip = -12).
     Cross-section points run CCW when viewed from +x so normals face outward. */
  function loftFairingGeo(dir, xBase, xTip, yLo, yHi, hw, yTipLo, yTipHi, nl) {
    const NL = nl || 14;
    // Normalized cross-section [zFrac, yFrac] from belly center -> +z side -> crown, mirrored to -z
    const baseProf = [
      [0, 0], [0.56, 0], [0.94, 0.08], [1.0, 0.28],
      [1.0, 0.72], [0.90, 0.90], [0.62, 0.98], [0, 1.0]
    ];
    const ring = baseProf.slice();
    for (let k = baseProf.length - 2; k >= 0; k--) ring.push([-baseProf[k][0], baseProf[k][1]]);
    const NR = ring.length;
    const pos = [], idx = [];
    for (let i = 0; i <= NL; i++) {
      const t = i / NL;
      const x = CC.lerp(xBase, xTip, t);
      const wz = Math.pow(Math.max(0.002, 1 - Math.pow(t, 2.0)), 0.52);
      const yBot = CC.lerp(yLo, yTipLo, Math.pow(t, 1.55));
      const yTop = CC.lerp(yHi, yTipHi, Math.pow(t, 1.35));
      for (let j = 0; j < NR; j++) {
        const y = CC.lerp(yBot, yTop, ring[j][1]);
        const z = ring[j][0] * hw * wz;
        pos.push(x, y, z);
      }
    }
    const pushTri = (a, b, c) => {
      if (dir > 0) idx.push(a, b, c);
      else idx.push(a, c, b);
    };
    for (let i = 0; i < NL; i++) {
      for (let j = 0; j < NR - 1; j++) {
        const a = i * NR + j, b = (i + 1) * NR + j;
        pushTri(a, b, a + 1);
        pushTri(b, b + 1, a + 1);
      }
    }
    // End cap at tip
    const tipStart = NL * NR;
    const cy = (yTipLo + yTipHi) * 0.5;
    const tipCenter = pos.length / 3;
    pos.push(xTip, cy, 0);
    for (let j = 0; j < NR - 1; j++) {
      pushTri(tipStart + j, tipCenter, tipStart + j + 1);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    const out = g.toNonIndexed();
    out.computeVertexNormals();
    const n = out.attributes.position.count;
    out.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2));
    return out;
  }

  /* Curved wraparound cab windscreen / rear observation glazing conforming cleanly to the nose/tail fairing. */
  function curvedWindscreenGeo(dir, xBase, xTip, t0, t1, hw, yLo, yHi, yTipLo, yTipHi, offsetOut) {
    const NI = 10, NJ = 14;
    const pos = [], idx = [];
    const ySpan0 = yHi - yLo;
    for (let i = 0; i <= NI; i++) {
      const t = CC.lerp(t0, t1, i / NI);
      const x = CC.lerp(xBase, xTip, t);
      const wz = Math.pow(Math.max(0.01, 1 - Math.pow(t, 2.0)), 0.52);
      const yBot = CC.lerp(yLo, yTipLo, Math.pow(t, 1.55));
      const yTop = CC.lerp(yHi, yTipHi, Math.pow(t, 1.35));
      for (let j = 0; j <= NJ; j++) {
        // Sweep from +z side (s=+1) over crown (0) to -z side (s=-1) so (a+1 - a) is -z at crown
        const s = 1 - 2 * (j / NJ);
        const z = s * hw * wz * 0.94;
        const u = 1 - 0.34 * s * s;
        const y = CC.lerp(yBot, yTop, u) + offsetOut;
        const px = x + dir * offsetOut;
        const pz = z + Math.sign(z) * offsetOut * 0.4;
        pos.push(px, y, pz);
      }
    }
    const row = NJ + 1;
    for (let i = 0; i < NI; i++) {
      for (let j = 0; j < NJ; j++) {
        const a = i * row + j, b = a + row;
        if (dir > 0) { idx.push(a, b, a + 1, b, b + 1, a + 1); }
        else { idx.push(a, a + 1, b, b, a + 1, b + 1); }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    const out = g.toNonIndexed();
    out.computeVertexNormals();
    out.setAttribute('uv', new T.BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2));
    return out;
  }

  CC.buildSkyrailTrain = function (o) {
    o = o || {};
    const train = new T.Group();
    const ghost = [], deep = [];
    const G = (m) => { ghost.push(m); return m; };
    const D = (m) => { deep.push(m); return m; };

    const M = {
      white: G(CC.paint(0xf1f4f7, { clearcoat: 0.45, clearcoatRoughness: 0.25, roughness: 0.36 })),
      blue: G(CC.paint(0x1b7fc2, { clearcoat: 0.45, clearcoatRoughness: 0.25, roughness: 0.36 })),
      roof: G(CC.paint(0xe5eaef, { clearcoat: 0.25, roughness: 0.48 })),
      mullion: G(CC.mat(0x1f262e, { roughness: 0.5, metalness: 0.25 })),
      glass: G(CC.glass(0x7fc4e8, 0.36)),
      cabGlass: G(CC.glass(0x132230, 0.56)),
      floorGlass: G(CC.glass(0x88cce8, 0.32)),
      floorDeck: G(CC.mat(0xc9d0d8, { roughness: 0.78 })),
      ceil: G(CC.mat(0xe8edf2, { roughness: 0.7 })),
      seat: G(CC.paint(0x288cd0, { clearcoat: 0.25, roughness: 0.45 })),
      seatTrim: G(CC.metal(0xb9c3cc, { roughness: 0.35 })),
      pole: G(CC.metal(0xd5dce2, { roughness: 0.24, metalness: 0.85 })),
      bellows: G(CC.mat(0x23282e, { roughness: 0.88 })),
      cabDark: G(CC.mat(0x171c22, { roughness: 0.65 })),
      headLight: CC.basic(0xeef7ff),
      tailLight: CC.basic(0xd93829),
      ceilLight: CC.basic(0xf4f9ff),
      doorLed: CC.basic(0x52e5a8),

      // Bogie & mechanical highlightable materials
      bogieFrame: D(CC.metal(0x3a414a, { roughness: 0.48, metalness: 0.7 })),
      bogieHousing: D(CC.metal(0x56606b, { roughness: 0.42, metalness: 0.68 })),
      tire: CC.mat(0x1b1e22, { roughness: 0.88, metalness: 0.05 }),
      alloy: CC.metal(0xc2cad2, { roughness: 0.28, metalness: 0.82 }),
      guideTire: CC.mat(0x23272c, { roughness: 0.84, metalness: 0.08 }),
      guideHub: CC.metal(0x9ca6b0, { roughness: 0.35, metalness: 0.75 }),
      powerCopper: CC.metal(0xd2943a, { roughness: 0.28, metalness: 0.88 }),
      powerIns: CC.mat(0x8e4228, { roughness: 0.55, metalness: 0.1 }),
      linkSteel: CC.metal(0x6e7782, { roughness: 0.36, metalness: 0.78 }),
      linkBellows: CC.mat(0x22262b, { roughness: 0.82, metalness: 0.05 }),
      brakeDisc: CC.metal(0x9da5ae, { roughness: 0.32, metalness: 0.85 }),
      brakeCaliper: CC.paint(0xd6482b, { clearcoat: 0.3, roughness: 0.42 })
    };

    const HW = 1.12;
    const DOOR_XS = [-7.8, -3.4, 3.4, 7.8];
    const BOGIE_XS = [-8.2, -3.0, 3.0, 8.2];
    const DOOR_W = 1.30;

    const B = (w, h, d, m, x, y, z, sh, par) => CC.box(w, h, d, m, par || train, x, y, z, sh);
    const plane = (w, h, tex, x, y, z, ry, rz) => {
      const mat = G(new T.MeshStandardMaterial({
        map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.45,
        roughness: 0.4, metalness: 0.15, transparent: true, alphaTest: 0.03,
        polygonOffset: true, polygonOffsetFactor: -2
      }));
      const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
      m.position.set(x, y, z);
      if (ry) m.rotation.y = ry;
      if (rz) m.rotation.z = rz;
      train.add(m);
      return m;
    };

    const destTex = textTex(512, 96, '#0f1822', (g, w, h) => {
      g.strokeStyle = '#2ba2eb'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = '#e8f7ff'; g.font = '700 40px "PingFang SC", "Microsoft YaHei", "Public Sans", Arial, sans-serif';
      g.fillText('光谷光子号 · PHOTON', w / 2, h / 2 + 2);
    });

    /* ---- 1. Car Bodies: Rear [-11.0, -0.45] & Front [+0.45, +11.0] ---- */
    const carBodies = [
      { x0: -11.0, x1: -0.45, doors: [-7.8, -3.4], bays: [[-11.0, -8.45], [-7.15, -4.05], [-2.75, -0.45]] },
      { x0: 0.45, x1: 11.0, doors: [3.4, 7.8], bays: [[0.45, 2.75], [4.05, 7.15], [8.45, 11.0]] }
    ];

    carBodies.forEach((car) => {
      const len = car.x1 - car.x0, xm = (car.x0 + car.x1) / 2;

      // Floor decks flanking the central transparent glass viewing strip (z in [-0.44, +0.44])
      [-1, 1].forEach((s) => {
        B(len, 0.04, 0.64, M.floorDeck, xm, -0.02, s * 0.78);
        B(len, 0.045, 0.04, M.mullion, xm, -0.015, s * 0.45);
        // Underbody aerodynamic skirt
        B(len, 0.16, 0.56, M.blue, xm, -0.10, s * 0.80);
      });
      // Central 270-degree transparent glass floor viewing strip (z in [-0.44, +0.44], y = 0.0)
      B(len, 0.025, 0.88, M.floorGlass, xm, -0.012, 0, 0);
      // Thin structural transverse ribs beneath floor glass
      for (let rx = car.x0 + 1.2; rx < car.x1 - 0.6; rx += 2.3) {
        B(0.05, 0.035, 0.90, M.mullion, rx, -0.04, 0);
      }

      // Roof deck + upper cantrail shell + signature sky-blue stripe
      CC.mesh(CC.roofGeo(car.x0 - 0.05, car.x1 + 0.05, 1.06, 0.16, 0.25, 0.05), M.roof, train, 0, 2.42, 0);
      B(len, 0.03, 2.02, M.ceil, xm, 2.38, 0);
      [-1, 1].forEach((s) => {
        B(len, 0.14, 0.05, M.white, xm, 2.34, s * 1.08);
        B(len, 0.09, 0.055, M.blue, xm, 2.23, s * 1.10);
        B(len, 0.04, 0.05, M.mullion, xm, 2.17, s * 1.105);
        // Ceiling LED light strips
        B(len - 0.5, 0.015, 0.08, M.ceilLight, xm, 2.362, s * 0.46, 0);
      });

      // Roof HVAC pods between bogies (clear of bogie X positions)
      const hvacX = xm < 0 ? -5.6 : 5.6;
      CC.rbox(2.1, 0.13, 1.12, 0.04, 'y', M.roof, train, hvacX, 2.59, 0);
      B(1.6, 0.02, 0.84, M.mullion, hvacX, 2.66, 0);

      // Side panoramic window bays (skip doorways)
      [-1, 1].forEach((s) => {
        car.bays.forEach(([bx0, bx1]) => {
          const bw = bx1 - bx0;
          const nSub = 2, subW = bw / nSub;
          // Lower sky-blue skirt & sill
          B(bw, 0.16, 0.05, M.blue, (bx0 + bx1) / 2, 0.00, s * 1.09);
          B(bw, 0.05, 0.06, M.blue, (bx0 + bx1) / 2, 0.535, s * 1.105);
          B(bw, 0.025, 0.05, M.mullion, (bx0 + bx1) / 2, 0.56, s * 1.105);
          for (let k = 0; k <= nSub; k++) {
            const mx = bx0 + k * subW;
            B(0.075, 1.62, 0.055, M.mullion, mx, 1.37, s * 1.105);
            const lowM = B(0.075, 0.45, 0.05, M.mullion, mx, 0.30, s * 1.07);
            lowM.rotation.x = s * 0.11;
          }
          for (let k = 0; k < nSub; k++) {
            const sx = bx0 + (k + 0.5) * subW;
            const gw = subW - 0.07;
            // Upper panoramic window (y = 0.57..2.16)
            B(gw, 1.59, 0.014, M.glass, sx, 1.365, s * 1.10, 0);
            // Angled lower observation window (y = 0.08..0.52)
            const lowG = B(gw, 0.44, 0.014, M.glass, sx, 0.30, s * 1.065, 0);
            lowG.rotation.x = s * 0.11;
          }
        });

        // Doorway threshold & jambs
        car.doors.forEach((dx) => {
          B(DOOR_W + 0.08, 0.08, 0.08, M.mullion, dx, -0.02, s * 1.09);
          B(DOOR_W, 0.025, 0.04, M.doorLed, dx, 2.18, s * 1.11, 0);
          [-1, 1].forEach((e) => B(0.07, 2.18, 0.06, M.mullion, dx + e * (DOOR_W * 0.5), 1.09, s * 1.10));
        });
      });

      // End bulkheads closing the outer ends at x = ±11.0 (inner gangway ends open through bellows)
      const endX = car.x0 < 0 ? car.x0 : car.x1;
      B(0.06, 2.38, 2.14, M.cabDark, endX, 1.19, 0);
      // Gangway doorway framing at x = ±0.45
      const gwX = car.x0 < 0 ? car.x1 : car.x0;
      [-1, 1].forEach((s) => {
        B(0.08, 2.40, 0.46, M.white, gwX, 1.20, s * 0.87);
        B(0.09, 2.16, 0.06, M.mullion, gwX, 1.08, s * 0.64);
      });
      B(0.08, 0.28, 1.30, M.white, gwX, 2.26, 0);
    });

    /* ---- 2. Articulated Flexible Bellows Gangway: x in [-0.45, +0.45] ---- */
    const nRibs = 7;
    for (let i = 0; i < nRibs; i++) {
      const rx = CC.lerp(-0.39, 0.39, i / (nRibs - 1));
      const bulge = i % 2 === 0 ? 0.03 : 0.0;
      [-1, 1].forEach((s) => B(0.07, 2.42 + bulge, 0.08, M.bellows, rx, 1.19, s * (1.01 + bulge * 0.6)));
      B(0.07, 0.09, 2.04 + bulge, M.bellows, rx, 2.39 + bulge * 0.5, 0);
      B(0.07, 0.08, 2.04 + bulge, M.bellows, rx, -0.05, 0);
    }
    // Interior gangway walkthrough floor (keeps transparent center continuity)
    [-1, 1].forEach((s) => B(0.90, 0.04, 0.58, M.floorDeck, 0, -0.02, s * 0.74));
    B(0.90, 0.025, 0.88, M.floorGlass, 0, -0.012, 0, 0);

    /* ---- 3. Streamlined Aerodynamic Nose [+11.0, +12.0] & Tail [-12.0, -11.0] ---- */
    [
      { dir: 1, xBase: 11.0, xTip: 12.0, isFront: true },
      { dir: -1, xBase: -11.0, xTip: -12.0, isFront: false }
    ].forEach((end) => {
      // Lower sky-blue aerodynamic chin / skirt
      CC.mesh(loftFairingGeo(end.dir, end.xBase, end.xTip, -0.18, 0.535, HW, 0.14, 0.54, 12), M.blue, train, 0, 0, 0);
      // Upper pearl-white bullet fairing
      CC.mesh(loftFairingGeo(end.dir, end.xBase, end.xTip, 0.545, 2.55, HW, 0.55, 0.86, 14), M.white, train, 0, 0, 0);
      // Dark wraparound windscreen / observation glazing
      CC.mesh(curvedWindscreenGeo(end.dir, end.xBase, end.xTip, 0.24, 0.86, HW, 0.54, 2.55, 0.55, 0.86, 0.016), M.cabGlass, train, 0, 0, 0, 0);

      // LED light bar & bezel
      const lx = end.dir * 11.95;
      B(0.06, 0.11, 0.96, M.mullion, lx - end.dir * 0.02, 0.49, 0);
      B(0.04, 0.055, 0.86, end.isFront ? M.headLight : M.tailLight, lx, 0.49, 0, 0);

      // Side destination headers on front & rear cantrails + front nose header above windscreen
      if (end.isFront) {
        const visor = B(0.10, 0.21, 1.06, M.mullion, 11.17, 2.34, 0);
        visor.rotation.z = 0.72;
        const sign = plane(1.02, 0.18, destTex, 11.21, 2.37, 0, Math.PI / 2);
        sign.rotation.z = 0.72;
      }
      [-1, 1].forEach((s) => {
        plane(1.36, 0.22, destTex, end.dir * 9.72, 2.25, s * 1.132, s > 0 ? 0 : Math.PI);
      });
    });

    /* ---- 4. Sliding Plug Doors (4 doorways at [-7.8, -3.4, +3.4, +7.8]) ---- */
    const dynDoors = [];
    const buildDoorLeaf = (parent, dx, side, zPos, isDyn) => {
      const grp = CC.group(parent, dx + side * 0.325, 0, zPos);
      if (isDyn) grp.userData.dyn = true;
      const lw = 0.635;
      // Lower sky-blue door leaf panel
      B(lw, 0.50, 0.036, M.blue, 0, 0.28, 0, 1, grp);
      // Outer charcoal stiles & top rail
      B(0.045, 1.62, 0.036, M.mullion, -lw * 0.5 + 0.022, 1.34, 0, 1, grp);
      B(0.045, 1.62, 0.036, M.mullion, lw * 0.5 - 0.022, 1.34, 0, 1, grp);
      B(lw, 0.06, 0.036, M.mullion, 0, 2.12, 0, 1, grp);
      // Panoramic glass pane
      B(lw - 0.09, 1.54, 0.014, M.glass, 0, 1.32, 0, 0, grp);
      // Safety accent stripe across glass waist
      B(lw - 0.06, 0.03, 0.022, M.white, 0, 1.16, 0, 0, grp);
      return grp;
    };

    DOOR_XS.forEach((dx) => {
      [-1, 1].forEach((side) => {
        // -z (station side): dynamic sliding plug doors
        const grp = buildDoorLeaf(train, dx, side, -1.11, true);
        dynDoors.push({ grp, baseX: dx + side * 0.325, baseZ: -1.11, side });
        // +z (off-platform side): static closed visual doors
        buildDoorLeaf(train, dx, side, 1.11, false);
      });
    });

    /* ---- 5. Interior Benches, Stanchions & Passengers ---- */
    const seatBays = [
      [-10.65, -8.65], [-6.95, -4.25], [-2.55, -0.65],
      [0.65, 2.55], [4.25, 6.95], [8.65, 10.55]
    ];
    const seatSpots = [];
    seatBays.forEach(([x0, x1]) => {
      const len = x1 - x0, xm = (x0 + x1) / 2;
      [-1, 1].forEach((s) => {
        // Cantilevered longitudinal metro bench at z = ±0.78
        B(len, 0.06, 0.42, M.seat, xm, 0.42, s * 0.78);
        B(len, 0.38, 0.05, M.seat, xm, 0.64, s * 0.97);
        B(len, 0.04, 0.44, M.seatTrim, xm, 0.38, s * 0.78);
        for (let sx = x0 + 0.32; sx < x1 - 0.25; sx += 0.58) {
          seatSpots.push([sx, s]);
        }
      });
    });

    // Vertical stanchion grab poles flanking the glass floor viewing strip & overhead handrails
    const poleXs = [-8.55, -7.05, -5.60, -4.15, -2.65, 2.65, 4.15, 5.60, 7.05, 8.55];
    [-1, 1].forEach((s) => {
      poleXs.forEach((px) => CC.cyl(0.017, 2.38, 'y', M.pole, train, px, 1.19, s * 0.46, 1, 8));
      [-5.6, 5.6].forEach((cx) => {
        CC.cyl(0.015, 9.6, 'x', M.pole, train, cx, 2.06, s * 0.50, 1, 8);
        for (let hx = cx - 4.2; hx <= cx + 4.2; hx += 1.2) {
          B(0.025, 0.16, 0.04, M.seatTrim, hx, 1.96, s * 0.50, 0);
        }
      });
    });

    if (o.people !== false) {
      const rnd = CC.rng(o.seed || 17);
      const pmat = G(CC.peopleMat());
      let pid = 1;
      const sd = () => (o.seed || 17) * 100 + (pid++);
      // Seated riders facing inward across the central glass floor strip
      seatSpots.forEach(([sx, s]) => {
        if (rnd() < 0.68) {
          CC.human(train, sx, 0.43, s * 0.80, { pose: 'sit', face: s > 0 ? Math.PI : 0, seed: sd(), mat: pmat });
        }
      });
      // Standing / pole-holding riders near vestibules (clear of doors and seated knees)
      [-8.55, -5.60, -2.65, 2.65, 5.60, 8.55].forEach((px, idx) => {
        if (rnd() < 0.72) {
          const s = idx % 2 === 0 ? 1 : -1;
          CC.human(train, px + (rnd() - 0.5) * 0.18, 0.0, s * 0.28, {
            pose: 'hang', hand: s > 0 ? 1 : -1, face: s > 0 ? 0.35 : Math.PI - 0.35, seed: sd(), mat: pmat
          });
        }
      });
      // Train attendant / safety officer near front cab
      CC.human(train, 10.65, 0.0, 0.12, { crew: true, pose: 'stand', face: Math.PI * 0.5, seed: sd(), mat: pmat });
    }

    /* ---- 6. 4 Internal Powered Bogies + Suspension Links at [-8.2, -3.0, +3.0, +8.2] ---- */
    const driveWheels = [];
    const guideWheels = [];

    // Profiled rubber tire + alloy rim for drive wheels (R = 0.32, width = 0.14, axis z)
    const driveTireGeo = CC.latheGeo([
      [0.20, -0.07], [0.29, -0.07], [0.32, -0.055], [0.32, 0.055], [0.29, 0.07], [0.20, 0.07], [0.20, -0.07]
    ], 36, 'z');
    const driveRimGeo = CC.latheGeo([
      [0.05, -0.055], [0.205, -0.055], [0.205, 0.055], [0.05, 0.055], [0.05, -0.055]
    ], 24, 'z');
    const guideTireGeo = CC.latheGeo([
      [0.08, -0.036], [0.132, -0.036], [0.14, -0.025], [0.14, 0.025], [0.132, 0.036], [0.08, 0.036], [0.08, -0.036]
    ], 24, 'y');
    const bellowsGeo = CC.latheGeo([
      [0.09, -0.12], [0.145, -0.08], [0.115, -0.03], [0.15, 0.02], [0.115, 0.07], [0.145, 0.11], [0.09, 0.13], [0, 0.13]
    ], 20, 'y');

    BOGIE_XS.forEach((bx) => {
      const bg = CC.group(train, bx, 0, 0);

      // Suspension bolster on car roof (y = 2.52..2.65)
      B(1.06, 0.12, 0.54, M.linkSteel, 0, 2.58, 0, 3, bg);
      // Central suspension hanger neck rising through girder slot (y = 2.55..3.48, z thickness 0.10m)
      B(0.46, 0.94, 0.10, M.linkSteel, 0, 3.02, 0, 3, bg);
      // Air-spring bellows & anti-sway hydraulic dampers (y = 2.65..2.95)
      [-0.34, 0.34].forEach((dx) => {
        CC.mesh(bellowsGeo, M.linkBellows, bg, dx, 2.79, 0, 1);
        CC.cyl(0.065, 0.04, 'y', M.linkSteel, bg, dx, 2.66, 0, 0, 12);
        CC.cyl(0.065, 0.04, 'y', M.linkSteel, bg, dx, 2.93, 0, 0, 12);
      });
      [-0.18, 0.18].forEach((dx) => {
        const damper = CC.cyl(0.024, 0.32, 'y', M.linkSteel, bg, dx, 2.80, 0, 1, 8);
        damper.rotation.z = dx > 0 ? 0.22 : -0.22;
      });
      // Transverse upper bolster yoke inside bogie frame
      B(0.42, 0.14, 0.84, M.linkSteel, 0, 3.42, 0, 3, bg);

      // Internal bogie frame & motor housing (y = 3.25..4.10, z in [-0.46, +0.46])
      [-1, 1].forEach((s) => {
        B(1.76, 0.38, 0.055, M.bogieFrame, 0, 3.68, s * 0.43, 3, bg);
        B(0.84, 0.18, 0.06, M.bogieFrame, 0, 3.36, s * 0.43, 3, bg);
      });
      [-0.84, 0.84].forEach((dx) => B(0.08, 0.26, 0.90, M.bogieFrame, dx, 3.66, 0, 3, bg));
      // Central traction motor / gearbox housing shroud
      CC.rbox(0.76, 0.36, 0.56, 0.06, 'z', M.bogieHousing, bg, 0, 3.88, 0, 3);
      CC.rbox(1.12, 0.14, 0.42, 0.03, 'z', M.bogieHousing, bg, 0, 4.02, 0, 3);

      // 4 wide rubber-tired drive wheels (R = 0.32, axis z, dx = ±0.58, dz = ±0.35, y = 3.57)
      // + axles & brake disc calipers
      [-0.58, 0.58].forEach((dx) => {
        CC.cyl(0.05, 0.82, 'z', M.bogieFrame, bg, dx, 3.57, 0, 1, 12);
        // Brake discs & calipers on each axle
        [-0.16, 0.16].forEach((bz) => {
          CC.cyl(0.20, 0.03, 'z', M.brakeDisc, bg, dx, 3.57, bz, 1, 24);
          B(0.14, 0.13, 0.08, M.brakeCaliper, dx, 3.74, bz, 1, bg);
        });
        [-1, 1].forEach((s) => {
          const w = CC.group(bg, dx, 3.57, s * 0.35);
          w.userData.dyn = true;
          CC.mesh(driveTireGeo, M.tire, w, 0, 0, 0, 1);
          CC.mesh(driveRimGeo, M.alloy, w, 0, 0, 0, 1);
          CC.cyl(0.065, 0.14, 'z', M.alloy, w, 0, 0, 0, 1, 12);
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            const sp = B(0.16, 0.028, 0.03, M.alloy, Math.cos(a) * 0.11, Math.sin(a) * 0.11, s * 0.05, 0, w);
            sp.rotation.z = a;
          }
          driveWheels.push(w);
        });
      });

      // 4 horizontal rubber guide wheels (R = 0.14, axis y, dx = ±0.76, dz = ±0.40, y = 3.65)
      [-0.76, 0.76].forEach((dx) => {
        [-1, 1].forEach((s) => {
          CC.cyl(0.025, 0.22, 'y', M.bogieFrame, bg, dx, 3.65, s * 0.40, 0, 8);
          const gw = CC.group(bg, dx, 3.65, s * 0.40);
          gw.userData.dyn = true;
          gw.userData.s = s;
          CC.mesh(guideTireGeo, M.guideTire, gw, 0, 0, 0, 1);
          CC.cyl(0.085, 0.06, 'y', M.guideHub, gw, 0, 0, 0, 1, 16);
          for (let k = 0; k < 4; k++) {
            const a = (k / 4) * Math.PI * 2;
            B(0.022, 0.015, 0.022, M.alloy, Math.cos(a) * 0.055, 0.036, Math.sin(a) * 0.055, 0, gw);
          }
          guideWheels.push(gw);
        });
      });

      // 750V DC copper/brass power collector shoe on +z side (z = +0.44, y = 3.70) with insulated spring arm
      B(0.18, 0.12, 0.06, M.powerIns, 0, 3.70, 0.44, 1, bg);
      const arm = B(0.28, 0.04, 0.06, M.powerCopper, 0.10, 3.70, 0.46, 1, bg);
      arm.rotation.y = -0.18;
      B(0.32, 0.075, 0.035, M.powerCopper, 0.20, 3.70, 0.475, 1, bg);
      CC.tube([[0, 3.73, 0.43], [0.06, 3.80, 0.40], [0.16, 3.73, 0.45]], 0.012, M.powerCopper, bg, 0, 6);
    });

    CC.bake(train);

    const api = {
      group: train,
      bogieXs: BOGIE_XS,
      doorXs: DOOR_XS,
      spin(dist) {
        driveWheels.forEach((w) => { w.rotation.z -= dist / R_DRIVE; });
        guideWheels.forEach((gw) => { gw.rotation.y += gw.userData.s * (dist / R_GUIDE); });
      },
      setDoors(open) {
        const v = CC.clamp(open, 0, 1);
        const zOut = -0.05 * CC.smooth(0, 0.25, v);
        const xSlide = 0.66 * CC.smooth(0.15, 1, v);
        dynDoors.forEach((d) => {
          d.grp.position.z = d.baseZ + zOut;
          d.grp.position.x = d.baseX + d.side * xSlide;
        });
      },
      setGhost(a, d) {
        const fade = (list, v, k) => {
          const on = v > 0.01;
          list.forEach((m) => {
            if (m._o === undefined) { m._o = m.opacity; m._t = m.transparent; }
            m.transparent = on || m._t;
            m.opacity = m._o * (1 - k * v);
            m.depthWrite = !on;
          });
        };
        fade(ghost, a || 0, 0.92);
        fade(deep, d || 0, 0.78);
      },
      highlight(part, k) {
        const map = {
          bogie: [M.bogieFrame, M.bogieHousing],
          guide: [M.guideTire, M.guideHub],
          power: [M.powerCopper, M.powerIns],
          link: [M.linkSteel, M.linkBellows],
          brake: [M.brakeDisc, M.brakeCaliper]
        };
        const col = {
          bogie: 0x38bdf8,
          guide: 0xffb347,
          power: 0xffd24c,
          link: 0x4ade80,
          brake: 0xff4d3a
        }[part];
        const ms = map[part];
        if (!ms) return;
        ms.forEach((m) => { m.emissive.setHex(col); m.emissiveIntensity = k; });
      }
    };
    api.setDoors(0);
    return api;
  };
})();
