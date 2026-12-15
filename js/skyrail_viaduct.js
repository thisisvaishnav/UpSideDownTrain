'use strict';
/* Optics Valley Skyrail (Wuhan Optics Valley Photon) elevated viaduct,
   slotted steel box girders with cutaway X-ray window, top-hung T-pillars,
   and elevated island station with animated Platform Screen Doors (PSDs). */
(function () {
  const T = THREE;

  const TRACK1_Z = 0;       // foreground stopping track
  const TRACK2_Z = -5.6;    // background opposite-direction track
  const CENTER_Z = -2.8;    // viaduct median centerline

  const X_MIN = -90;
  const X_MAX = 90;
  const CUT_X0 = -11.5;
  const CUT_X1 = 11.5;

  const GIRDER_Y0 = 8.15;
  const GIRDER_Y1 = 9.43;
  const GIRDER_HW = 0.59;   // half-width (total 1.18 m)
  const SLOT_HW = 0.11;     // half-width of bottom slot (total 0.22 m)
  const WALL_T = 0.06;

  const PILLAR_XS = [-81, -63, -45, -27, -9, 9, 27, 45, 63, 81];

  const PLATFORM_Y = 5.10;
  const PSD_Z = -1.18;
  const BACK_BARRIER_Z = -4.42;
  const DOOR_XS = [-7.8, -3.4, 3.4, 7.8];
  const DOOR_OPEN_W = 1.30;
  const DOOR_SLIDE = 0.66;

  /* ---------- geometry helpers ---------- */
  function slab(x0, x1, y0, y1, z0, z1, mat, parent, sh) {
    return CC.box(
      x1 - x0, y1 - y0, z1 - z0, mat, parent,
      (x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5,
      sh === undefined ? 3 : sh
    );
  }

  // Extruded U-rib stiffener sitting inside the box girder around local z in [-0.53, +0.53]
  function makeURibGeo() {
    const s = new T.Shape();
    // Trace in (z, y) plane; extrude along +z then rotateY(PI/2) so extrusion runs along x
    s.moveTo(-0.53, 8.30);
    s.lineTo(-0.53, 9.37);
    s.lineTo(0.53, 9.37);
    s.lineTo(0.53, 8.30);
    s.lineTo(0.50, 8.30);
    s.lineTo(0.50, 9.20);
    s.lineTo(0.41, 9.27);
    s.lineTo(-0.37, 9.27);
    s.lineTo(-0.45, 9.19);
    s.lineTo(-0.45, 8.30);
    s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false });
    g.translate(0, 0, -0.03);
    g.rotateY(-Math.PI / 2); // shape X -> world +Z, shape Y -> world +Y, extrude Z -> world -X
    return g;
  }

  // Tapered rounded-rect pier column along Y from y0 to y1 (outward normals)
  function makeTaperedPierGeo(y0, y1, wx0, wz0, wx1, wz1, r0, r1) {
    const segY = 10, arcN = 6;
    const pos = [], idx = [];
    function ringPts(wx, wz, r) {
      const hx = wx * 0.5 - r, hz = wz * 0.5 - r;
      const pts = [];
      const corners = [
        [hx, hz, 0],
        [-hx, hz, Math.PI * 0.5],
        [-hx, -hz, Math.PI],
        [hx, -hz, Math.PI * 1.5]
      ];
      corners.forEach(([cx, cz, a0]) => {
        for (let k = 0; k <= arcN; k++) {
          const a = a0 + (k / arcN) * (Math.PI * 0.5);
          pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
        }
      });
      pts.push(pts[0]); // close loop
      return pts;
    }
    const nRing = 4 * (arcN + 1) + 1;
    for (let iy = 0; iy <= segY; iy++) {
      const t = iy / segY;
      const y = CC.lerp(y0, y1, t);
      const pts = ringPts(CC.lerp(wx0, wx1, t), CC.lerp(wz0, wz1, t), CC.lerp(r0, r1, t));
      for (let ic = 0; ic < nRing; ic++) pos.push(pts[ic][0], y, pts[ic][1]);
    }
    for (let iy = 0; iy < segY; iy++) {
      for (let ic = 0; ic < nRing - 1; ic++) {
        const a = iy * nRing + ic, b = a + nRing;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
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

  // Top-mounted T-crossarm geometry spanning local z in [-3.5, +3.5], y in [9.44, 9.95]
  function makeTCrossarmGeo() {
    const s = new T.Shape();
    s.moveTo(-3.5, 9.44);
    s.lineTo(3.5, 9.44);
    s.lineTo(3.5, 9.66);
    s.quadraticCurveTo(3.5, 9.77, 3.34, 9.79);
    s.lineTo(1.15, 9.93);
    s.quadraticCurveTo(0.85, 9.95, 0.55, 9.95);
    s.lineTo(-0.55, 9.95);
    s.quadraticCurveTo(-0.85, 9.95, -1.15, 9.93);
    s.lineTo(-3.34, 9.79);
    s.quadraticCurveTo(-3.5, 9.77, -3.5, 9.66);
    s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: 0.90, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 2 });
    g.translate(0, 0, -0.45);
    g.rotateY(-Math.PI / 2); // shape X -> world Z (centered on parent Z), extrude -> X
    return g;
  }

  // Station LED fascia texture: "光谷空轨 · OPTICS VALLEY SKYRAIL"
  function makeStationSignTex() {
    return CC.canvasTex(1024, 128, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, '#0a1624');
      grad.addColorStop(0.5, '#10253c');
      grad.addColorStop(1, '#0a1624');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);

      // Photon cyan LED top/bottom border strips
      g.fillStyle = '#1ec8ff';
      g.fillRect(0, 0, w, 5);
      g.fillRect(0, h - 5, w, 5);

      // Photon emblem badge on left
      g.fillStyle = '#1ec8ff';
      g.beginPath();
      g.arc(62, h / 2, 24, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#0a1624';
      g.font = '800 24px "Public Sans", Arial, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('L1', 62, h / 2 + 1);

      // Station title text
      g.fillStyle = '#f2fbff';
      g.font = '700 44px "PingFang SC", "Microsoft YaHei", "Public Sans", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('光谷空轨 · OPTICS VALLEY SKYRAIL', w / 2 + 24, h / 2 + 2);
    });
  }

  // Platform information display board texture
  function makeInfoBoardTex() {
    return CC.canvasTex(512, 192, (g, w, h) => {
      g.fillStyle = '#0b1420';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#1498d6';
      g.fillRect(0, 0, w, 40);
      g.fillStyle = '#ffffff';
      g.font = '700 22px "PingFang SC", "Public Sans", sans-serif';
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillText('光谷空轨旅游线  OPTICS VALLEY', 18, 21);

      g.fillStyle = '#6fe3ff';
      g.font = '700 28px "PingFang SC", "Public Sans", sans-serif';
      g.fillText('九峰山 → 龙泉山', 20, 84);

      g.fillStyle = '#92f29c';
      g.font = '600 22px "Public Sans", monospace';
      g.fillText('NEXT TRAIN: 00:15   [PHOTON]', 20, 142);
    });
  }

  // Platform terrazzo tile texture
  function makeDeckTex() {
    const t = CC.canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#cfd4da';
      g.fillRect(0, 0, w, h);
      const r = CC.rng(4207);
      for (let i = 0; i < 900; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(60,72,88,0.10)';
        g.fillRect(r() * w, r() * h, 2, 2);
      }
      g.strokeStyle = 'rgba(70,84,102,0.18)';
      g.lineWidth = 2;
      for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      for (let y = 0; y <= h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(14, 2);
    return t;
  }

  /* ================================================================
     CC.buildViaduct(scene)
     ================================================================ */
  CC.buildViaduct = function (scene) {
    const root = CC.group(scene);

    // Core materials
    const girderMat = CC.paint(0xdde3ea, { roughness: 0.42, metalness: 0.25, clearcoat: 0.25 });
    const girderInnerMat = CC.metal(0x525a64, { roughness: 0.55, metalness: 0.6 });
    const runTrackMat = CC.metal(0x3a4048, { roughness: 0.38, metalness: 0.78 });
    const runWearMat = CC.metal(0x88929e, { roughness: 0.22, metalness: 0.88 });
    const uRibMat = CC.metal(0x6c747e, { roughness: 0.48, metalness: 0.65 });
    const insulMat = CC.mat(0x232830, { roughness: 0.75, metalness: 0.1 });
    const photonAccentMat = CC.paint(0x16a8e8, { roughness: 0.35, metalness: 0.15, clearcoat: 0.4 });

    // 750V DC copper/orange power conductor rail material (animated via setPowerGlow)
    const powerRailMat = new T.MeshStandardMaterial({
      color: CC.lin(0xe86b24),
      roughness: 0.28,
      metalness: 0.72,
      emissive: CC.lin(0xff5a00),
      emissiveIntensity: 0.15
    });

    // Cutaway materials (non-baked, inside cutGroup)
    const cutSideMat = girderMat.clone();
    const cutTopMat = girderMat.clone();
    const cutAccentMat = photonAccentMat.clone();
    const cutMats = [cutSideMat, cutTopMat, cutAccentMat];

    const cutGroup = CC.group(root);
    cutGroup.userData.dyn = true; // prevent CC.bake from merging cutGroup

    // Pillar & station materials
    const concPedestalMat = CC.mat(0x8c9096, { roughness: 0.9 });
    const darkConcMat = CC.mat(0x50565f, { roughness: 0.82 });
    const pierWhiteMat = CC.paint(0xe6ebf0, { roughness: 0.45, metalness: 0.12, clearcoat: 0.25 });
    const saddleMat = CC.metal(0x3a414a, { roughness: 0.42, metalness: 0.75 });

    const deckTex = makeDeckTex();
    const deckMat = new T.MeshStandardMaterial({ map: deckTex, roughness: 0.78, metalness: 0.05 });
    const deckTrimMat = CC.paint(0xcfd6de, { roughness: 0.48, metalness: 0.2 });
    const tactileMat = CC.mat(0xf2b705, { roughness: 0.65, metalness: 0.05 });
    const psdFrameMat = CC.metal(0x88929e, { roughness: 0.32, metalness: 0.75 });
    const psdDarkMat = CC.metal(0x28323e, { roughness: 0.42, metalness: 0.6 });
    const psdGlassMat = CC.glass(0x9ecce2, 0.36);
    const canopyGlassMat = CC.glass(0x8cc9e8, 0.44);
    const canopyRibMat = CC.paint(0xe2e8ee, { roughness: 0.38, metalness: 0.28 });
    const stairStepMat = CC.metal(0x464e58, { roughness: 0.52, metalness: 0.55 });
    const ledAccentMat = new T.MeshStandardMaterial({
      color: CC.lin(0x28c8ff),
      emissive: CC.lin(0x1cb8ff),
      emissiveIntensity: 0.65,
      roughness: 0.25
    });
    const gateGreenMat = new T.MeshStandardMaterial({
      color: CC.lin(0x24d178),
      emissive: CC.lin(0x16c468),
      emissiveIntensity: 0.55,
      roughness: 0.3
    });

    const signTex = makeStationSignTex();
    const signMat = new T.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: new T.Color(0xffffff),
      emissiveIntensity: 0.75,
      roughness: 0.35
    });

    const infoTex = makeInfoBoardTex();
    const infoMat = new T.MeshStandardMaterial({
      map: infoTex,
      emissiveMap: infoTex,
      emissive: new T.Color(0xffffff),
      emissiveIntensity: 0.65,
      roughness: 0.35
    });

    /* ============================================================
       1. SLOTTED STEEL BOX-GIRDER BEAMS (Track 1 & Track 2)
       ============================================================ */
    const botY0 = GIRDER_Y0;          // 8.15
    const botY1 = GIRDER_Y0 + 0.14;   // 8.29
    const topY0 = GIRDER_Y1 - WALL_T; // 9.37
    const topY1 = GIRDER_Y1;          // 9.43 (center 9.40)

    [TRACK1_Z, TRACK2_Z].forEach((tz, ti) => {
      const isFG = ti === 0;

      // Bottom left & right flange lips leaving continuous 0.22 m slot (z in [-0.11, +0.11])
      slab(X_MIN, X_MAX, botY0, botY1, tz - GIRDER_HW, tz - SLOT_HW, girderMat, root);
      slab(X_MIN, X_MAX, botY0, botY1, tz + SLOT_HW, tz + GIRDER_HW, girderMat, root);

      // Subtle slot-lip dark steel guide edges
      slab(X_MIN, X_MAX, botY0 + 0.01, botY1 - 0.01, tz - SLOT_HW - 0.015, tz - SLOT_HW + 0.004, girderInnerMat, root, 1);
      slab(X_MIN, X_MAX, botY0 + 0.01, botY1 - 0.01, tz + SLOT_HW - 0.004, tz + SLOT_HW + 0.015, girderInnerMat, root, 1);

      // Far (-z) side wall (solid full length on both tracks)
      slab(X_MIN, X_MAX, botY1, topY0, tz - GIRDER_HW, tz - GIRDER_HW + WALL_T, girderMat, root);
      // Photon cyan livery accent strip on far (-z) outer face
      slab(X_MIN, X_MAX, 8.78, 8.85, tz - GIRDER_HW - 0.006, tz - GIRDER_HW, photonAccentMat, root, 0);

      if (!isFG) {
        // Background girder: solid near (+z) wall and solid top plate
        slab(X_MIN, X_MAX, botY1, topY0, tz + GIRDER_HW - WALL_T, tz + GIRDER_HW, girderMat, root);
        slab(X_MIN, X_MAX, topY0, topY1, tz - GIRDER_HW, tz + GIRDER_HW, girderMat, root);
        slab(X_MIN, X_MAX, 8.78, 8.85, tz + GIRDER_HW, tz + GIRDER_HW + 0.006, photonAccentMat, root, 0);
      } else {
        // Foreground girder: split near (+z) wall (z = +0.56) and top plate (y = 9.40) at [CUT_X0, CUT_X1]
        // Outer solid spans
        [[X_MIN, CUT_X0], [CUT_X1, X_MAX]].forEach(([x0, x1]) => {
          slab(x0, x1, botY1, topY0, tz + GIRDER_HW - WALL_T, tz + GIRDER_HW, girderMat, root);
          slab(x0, x1, topY0, topY1, tz - GIRDER_HW, tz + GIRDER_HW, girderMat, root);
          slab(x0, x1, 8.78, 8.85, tz + GIRDER_HW, tz + GIRDER_HW + 0.006, photonAccentMat, root, 0);
        });
        // Cutaway window span [-11.5, +11.5] inside cutGroup (unbaked, userData.keep = true)
        const cutWall = slab(CUT_X0, CUT_X1, botY1, topY0, tz + GIRDER_HW - WALL_T, tz + GIRDER_HW, cutSideMat, cutGroup);
        const cutTop = slab(CUT_X0, CUT_X1, topY0, topY1, tz - GIRDER_HW, tz + GIRDER_HW, cutTopMat, cutGroup);
        const cutStripe = slab(CUT_X0, CUT_X1, 8.78, 8.85, tz + GIRDER_HW, tz + GIRDER_HW + 0.006, cutAccentMat, cutGroup, 0);
        cutWall.userData.keep = true;
        cutTop.userData.keep = true;
        cutStripe.userData.keep = true;
      }

      // Internal running tracks at y = 8.40 (z = ±0.35 relative to track Z)
      [-0.35, 0.35].forEach((zo) => {
        slab(X_MIN, X_MAX, botY1, 8.40, tz + zo - 0.12, tz + zo + 0.12, runTrackMat, root, 2);
        slab(X_MIN, X_MAX, 8.40, 8.414, tz + zo - 0.08, tz + zo + 0.08, runWearMat, root, 2);
      });

      // Internal 750V DC copper/orange power conductor rail along +z inner wall (z = +0.48, y = 8.85)
      slab(X_MIN, X_MAX, 8.825, 8.875, tz + 0.466, tz + 0.494, powerRailMat, root, 0);
    });

    // Instanced internal U-rib stiffeners every 1.5 m along both girders
    const ribGeo = makeURibGeo();
    const ribXs = [];
    for (let x = -88.5; x <= 88.51; x += 1.5) ribXs.push(x);
    const ribCount = ribXs.length * 2;
    const ribIM = new T.InstancedMesh(ribGeo, uRibMat, ribCount);
    ribIM.castShadow = false;
    ribIM.receiveShadow = true;
    ribIM.frustumCulled = false;
    const m4 = new T.Matrix4();
    let idx = 0;
    [TRACK1_Z, TRACK2_Z].forEach((tz) => {
      ribXs.forEach((x) => {
        m4.makeTranslation(x, 0, tz);
        ribIM.setMatrixAt(idx++, m4);
      });
    });
    ribIM.instanceMatrix.needsUpdate = true;
    root.add(ribIM);

    // Instanced insulated mounting clips for the 750V DC rail every 3.0 m along both girders
    const clipGeo = new T.BoxGeometry(0.08, 0.06, 0.04);
    const clipXs = [];
    for (let x = -87; x <= 87.01; x += 3.0) clipXs.push(x);
    const clipIM = new T.InstancedMesh(clipGeo, insulMat, clipXs.length * 2);
    clipIM.frustumCulled = false;
    idx = 0;
    [TRACK1_Z, TRACK2_Z].forEach((tz) => {
      clipXs.forEach((x) => {
        m4.makeTranslation(x, 8.85, tz + 0.51);
        clipIM.setMatrixAt(idx++, m4);
      });
    });
    clipIM.instanceMatrix.needsUpdate = true;
    root.add(clipIM);

    /* ============================================================
       2. TOP-HUNG T-PILLARS (z = -2.8, skipping x = 0)
       ============================================================ */
    const pierShaftGeo = makeTaperedPierGeo(1.30, 9.45, 1.06, 1.18, 0.86, 0.96, 0.22, 0.18);
    const crossarmGeo = makeTCrossarmGeo();

    PILLAR_XS.forEach((px) => {
      const pg = CC.group(root, px, 0, CENTER_Z);

      // Median concrete pedestal island (y = 0..0.35)
      CC.rbox(2.35, 0.35, 1.48, 0.32, 'y', concPedestalMat, pg, 0, 0.175, 0, 3);
      CC.rbox(1.36, 0.16, 1.42, 0.24, 'y', darkConcMat, pg, 0, 0.34, 0, 3);

      // Lower architectural plinth collar (y = 0.25..1.35)
      CC.rbox(1.12, 1.10, 1.24, 0.23, 'y', darkConcMat, pg, 0, 0.80, 0, 3);

      // Sleek tapered white-painted steel pier column (y = 1.30..9.45)
      CC.mesh(pierShaftGeo, pierWhiteMat, pg, 0, 0, 0, 3);

      // Photon cyan collar ring at pier capital
      CC.rbox(0.92, 0.08, 1.02, 0.19, 'y', photonAccentMat, pg, 0, 9.38, 0, 1);

      // Top-mounted T-crossarm (y = 9.44..9.95, spanning world z in [-6.3, +0.7])
      CC.mesh(crossarmGeo, pierWhiteMat, pg, 0, 0, 0, 3);

      // Steel saddle brackets gripping the TOP of both box girders (TRACK1 & TRACK2)
      [-2.8, 2.8].forEach((localZ) => {
        // Elastomer + steel top bearing pad (y = 9.42..9.45)
        CC.box(0.92, 0.04, 1.16, saddleMat, pg, 0, 9.44, localZ, 3);
        // Side cheek saddle brackets gripping outer top corners (y = 9.22..9.49)
        [-0.61, 0.61].forEach((dz) => {
          CC.box(0.56, 0.27, 0.05, saddleMat, pg, 0, 9.355, localZ + dz, 3);
        });
      });
    });

    /* ============================================================
       3. ELEVATED ISLAND STATION (x in [-12.5, +12.5], z in [-4.42, -1.18], y = 5.10)
       ============================================================ */
    const stGroup = CC.group(root);

    // --- 3A. Platform deck (y = 4.78..5.10) framing stairwell cutout x in [0, 4], z in [-3.1, -2.5] ---
    slab(-12.5, 0, 4.78, PLATFORM_Y, BACK_BARRIER_Z, PSD_Z, deckMat, stGroup);
    slab(4, 12.5, 4.78, PLATFORM_Y, BACK_BARRIER_Z, PSD_Z, deckMat, stGroup);
    slab(0, 4, 4.78, PLATFORM_Y, BACK_BARRIER_Z, -3.1, deckMat, stGroup);
    slab(0, 4, 4.78, PLATFORM_Y, -2.5, PSD_Z, deckMat, stGroup);

    // Architectural fascia trim & under-deck structural steel spine beams (y = 4.55..4.78)
    slab(-12.5, 12.5, 4.72, 4.82, PSD_Z - 0.03, PSD_Z + 0.03, deckTrimMat, stGroup);
    slab(-12.5, 12.5, 4.72, 4.82, BACK_BARRIER_Z - 0.03, BACK_BARRIER_Z + 0.03, deckTrimMat, stGroup);
    [-12.5, 12.5].forEach((ex) => {
      slab(ex - 0.05, ex + 0.05, 4.72, PLATFORM_Y + 0.01, BACK_BARRIER_Z, PSD_Z, deckTrimMat, stGroup);
    });
    // Longitudinal twin under-deck support girders & cross-ribs
    [-3.65, -1.95].forEach((bz) => {
      slab(-11.8, 11.8, 4.46, 4.78, bz - 0.16, bz + 0.16, saddleMat, stGroup);
    });
    for (let rx = -12; rx <= 12; rx += 3) {
      slab(rx - 0.10, rx + 0.10, 4.52, 4.78, BACK_BARRIER_Z + 0.08, PSD_Z - 0.08, saddleMat, stGroup);
    }
    // Cantilever collar brackets connecting platform beams to x = ±9 T-pillars
    [-9, 9].forEach((px) => {
      slab(px - 0.48, px + 0.48, 4.38, 4.76, BACK_BARRIER_Z + 0.18, PSD_Z - 0.18, darkConcMat, stGroup);
    });

    // Yellow safety tactile edge lines along z = -1.26 and z = -4.34
    slab(-12.2, 12.2, PLATFORM_Y, PLATFORM_Y + 0.008, -1.31, -1.21, tactileMat, stGroup, 2);
    slab(-12.2, 12.2, PLATFORM_Y, PLATFORM_Y + 0.008, -4.39, -4.29, tactileMat, stGroup, 2);

    // Boarding zone floor markers in front of the 4 Track 1 PSD doorways
    DOOR_XS.forEach((dx) => {
      slab(dx - 0.58, dx + 0.58, PLATFORM_Y, PLATFORM_Y + 0.006, -1.62, -1.34, photonAccentMat, stGroup, 0);
    });

    // --- 3B. Enclosed Stair / Escalator Shaft (x = 0..4, z = -3.1..-2.5 to street median plaza) ---
    // Street median plaza pad (y = 0..0.22)
    CC.rbox(6.2, 0.22, 1.34, 0.26, 'y', concPedestalMat, stGroup, 2.0, 0.11, CENTER_Z, 3);
    CC.rbox(5.8, 0.03, 1.18, 0.22, 'y', deckMat, stGroup, 2.0, 0.225, CENTER_Z, 2);

    // Stairwell safety glass balustrade on the platform around x = [0, 4], z = [-3.1, -2.5]
    slab(0, 4.04, PLATFORM_Y, 6.02, -3.14, -3.10, psdGlassMat, stGroup, 0);
    slab(0, 4.04, PLATFORM_Y, 6.02, -2.50, -2.46, psdGlassMat, stGroup, 0);
    slab(4.0, 4.04, PLATFORM_Y, 6.02, -3.14, -2.46, psdGlassMat, stGroup, 0);
    slab(0, 4.06, 6.02, 6.07, -3.16, -3.08, psdFrameMat, stGroup, 1);
    slab(0, 4.06, 6.02, 6.07, -2.52, -2.44, psdFrameMat, stGroup, 1);
    slab(3.98, 4.06, 6.02, 6.07, -3.16, -2.44, psdFrameMat, stGroup, 1);

    // Sloped stair/escalator shaft enclosure descending from (x=0, y=5.10) to (x=4.0, y=0.22)
    const stairLen = Math.hypot(4.0, PLATFORM_Y - 0.22); // ~6.31 m
    const stairAng = Math.atan2(PLATFORM_Y - 0.22, 4.0);
    const stairShaft = CC.group(stGroup, 2.0, (PLATFORM_Y + 0.22) * 0.5, CENTER_Z);
    stairShaft.rotation.z = -stairAng;

    // Structural floor stringer & glass side walls + roof hood
    CC.box(stairLen + 0.3, 0.18, 0.66, saddleMat, stairShaft, 0, -0.09, 0, 3);
    CC.box(stairLen + 0.2, 1.85, 0.03, psdGlassMat, stairShaft, 0, 0.95, -0.30, 0);
    CC.box(stairLen + 0.2, 1.85, 0.03, psdGlassMat, stairShaft, 0, 0.95, 0.30, 0);
    CC.box(stairLen + 0.3, 0.08, 0.68, canopyRibMat, stairShaft, 0, 1.92, 0, 3);
    // Glowing cyan handrail strips along the escalator/stair shaft
    CC.box(stairLen + 0.1, 0.04, 0.04, ledAccentMat, stairShaft, 0, 0.85, -0.26, 0);
    CC.box(stairLen + 0.1, 0.04, 0.04, ledAccentMat, stairShaft, 0, 0.85, 0.26, 0);
    // Architectural steel frame ribs along the sloped shaft
    for (let sx = -2.7; sx <= 2.71; sx += 1.35) {
      CC.box(0.08, 1.96, 0.06, canopyRibMat, stairShaft, sx, 0.96, -0.31, 1);
      CC.box(0.08, 1.96, 0.06, canopyRibMat, stairShaft, sx, 0.96, 0.31, 1);
    }

    // Individual horizontal stair/escalator treads descending inside the shaft
    const nSteps = 20;
    for (let i = 0; i < nSteps; i++) {
      const f = (i + 0.5) / nSteps;
      const sx = CC.lerp(0.12, 3.88, f);
      const sy = CC.lerp(PLATFORM_Y - 0.14, 0.28, f);
      CC.box(0.24, 0.06, 0.52, stairStepMat, stGroup, sx, sy, CENTER_Z, 1);
    }

    // Street-level entrance portal arch at x = 4.0..4.55
    slab(3.96, 4.06, 0.22, 2.55, -3.14, -3.06, canopyRibMat, stGroup, 3);
    slab(3.96, 4.06, 0.22, 2.55, -2.54, -2.46, canopyRibMat, stGroup, 3);
    slab(3.96, 4.55, 2.48, 2.62, -3.18, -2.42, canopyRibMat, stGroup, 3);
    slab(4.50, 4.55, 2.48, 2.56, -3.18, -2.42, ledAccentMat, stGroup, 0);
    // Mid-height vertical support column under stair junction (x = 0)
    CC.rbox(0.32, 4.78, 0.56, 0.06, 'y', darkConcMat, stGroup, 0.0, 2.39, CENTER_Z, 3);

    // --- 3C. Translucent Arched Glass & Steel Canopy Roof (y = 7.75..8.05, z in [-4.4, -1.2]) ---
    const canopyGeo = CC.roofGeo(-12.5, 12.5, 1.60, 0.30, 1.15, 0.045);
    CC.mesh(canopyGeo, canopyGlassMat, stGroup, 0, 7.75, CENTER_Z, 1);

    // Longitudinal canopy fascia beams & central spine beam
    slab(-12.1, 12.1, 7.70, 7.78, -1.24, -1.16, canopyRibMat, stGroup, 3);
    slab(-12.1, 12.1, 7.70, 7.78, -4.44, -4.36, canopyRibMat, stGroup, 3);
    slab(-11.8, 11.8, 7.82, 7.98, CENTER_Z - 0.12, CENTER_Z + 0.12, canopyRibMat, stGroup, 3);

    // Curved arch steel ribs every 3 m across the canopy
    for (let rx = -12; rx <= 12; rx += 3) {
      const nSeg = 8;
      for (let j = 0; j < nSeg; j++) {
        const a0 = -1 + 2 * j / nSeg, a1 = -1 + 2 * (j + 1) / nSeg;
        const z0 = CENTER_Z + a0 * 1.58, z1 = CENTER_Z + a1 * 1.58;
        const y0 = 7.74 + 0.28 * (1 - a0 * a0), y1 = 7.74 + 0.28 * (1 - a1 * a1);
        const segLen = Math.hypot(z1 - z0, y1 - y0);
        const seg = CC.box(0.08, 0.07, segLen + 0.02, canopyRibMat, stGroup, rx, (y0 + y1) * 0.5, (z0 + z1) * 0.5, 1);
        seg.rotation.x = -Math.atan2(y1 - y0, z1 - z0);
      }
    }

    // Slender architectural Y-columns supporting canopy spine (skipping x = ±9 pillars and x = 3 stairwell)
    [-12, -6, -3, 0, 6, 12].forEach((cx) => {
      CC.cyl(0.09, 2.75, 'y', canopyRibMat, stGroup, cx, PLATFORM_Y + 1.375, CENTER_Z, 3, 12);
    });

    // LED Station Sign "光谷空轨 · OPTICS VALLEY SKYRAIL" via CC.canvasTex (front & back fascia)
    const signBoxW = 7.8, signBoxH = 0.54;
    CC.box(signBoxW + 0.12, signBoxH + 0.08, 0.10, psdDarkMat, stGroup, 0, 7.56, -1.16, 3);
    CC.mesh(new T.PlaneGeometry(signBoxW, signBoxH), signMat, stGroup, 0, 7.56, -1.105, 0);

    CC.box(signBoxW + 0.12, signBoxH + 0.08, 0.10, psdDarkMat, stGroup, 0, 7.56, -4.44, 3);
    const backSign = CC.mesh(new T.PlaneGeometry(signBoxW, signBoxH), signMat, stGroup, 0, 7.56, -4.495, 0);
    backSign.rotation.y = Math.PI;

    // --- 3D. Ticket Gates, Benches & Passenger Display Boards ---
    // Ticket fare gates near stairwell west entrance (x = -1.4)
    [-3.42, -2.80, -2.18].forEach((gz) => {
      CC.rbox(1.05, 0.98, 0.16, 0.04, 'z', psdFrameMat, stGroup, -1.35, PLATFORM_Y + 0.49, gz, 3);
      CC.box(0.88, 0.04, 0.17, psdDarkMat, stGroup, -1.35, PLATFORM_Y + 0.99, gz, 1);
      CC.box(0.06, 0.18, 0.12, gateGreenMat, stGroup, -0.82, PLATFORM_Y + 0.78, gz, 0);
    });
    // Translucent barrier flaps between turnstiles
    [-3.11, -2.49].forEach((fz) => {
      CC.box(0.03, 0.76, 0.42, psdGlassMat, stGroup, -1.35, PLATFORM_Y + 0.48, fz, 0);
    });

    // Sleek station benches at x = -5.6 and +5.6 along centerline
    [-5.6, 5.6].forEach((bx) => {
      CC.rbox(1.9, 0.07, 0.50, 0.02, 'z', deckTrimMat, stGroup, bx, PLATFORM_Y + 0.46, CENTER_Z, 3);
      [-0.68, 0.68].forEach((dx) => {
        CC.box(0.09, 0.44, 0.38, psdDarkMat, stGroup, bx + dx, PLATFORM_Y + 0.22, CENTER_Z, 3);
      });
    });

    // Overhead Passenger Info Display Boards at x = -5.6 and +5.6
    [-5.6, 5.6].forEach((dx) => {
      CC.box(1.86, 0.72, 0.12, psdDarkMat, stGroup, dx, 6.95, CENTER_Z, 3);
      CC.cyl(0.025, 0.65, 'y', psdFrameMat, stGroup, dx - 0.65, 7.58, CENTER_Z, 1, 8);
      CC.cyl(0.025, 0.65, 'y', psdFrameMat, stGroup, dx + 0.65, 7.58, CENTER_Z, 1, 8);
      CC.mesh(new T.PlaneGeometry(1.78, 0.64), infoMat, stGroup, dx, 6.95, CENTER_Z + 0.065, 0);
      const backInfo = CC.mesh(new T.PlaneGeometry(1.78, 0.64), infoMat, stGroup, dx, 6.95, CENTER_Z - 0.065, 0);
      backInfo.rotation.y = Math.PI;
    });

    // --- 3E. Platform Screen Doors (PSDs) along z = -1.18 (facing Track 1) ---
    const psdH0 = PLATFORM_Y; // 5.10
    const psdH1 = 7.35;
    const headerY0 = 7.12;
    const kickY1 = 5.26;

    // Continuous overhead PSD lintel housing (x in [-12.3, +12.3])
    slab(-12.3, 12.3, headerY0, psdH1, PSD_Z - 0.07, PSD_Z + 0.07, psdDarkMat, stGroup);
    slab(-12.3, 12.3, psdH1 - 0.04, psdH1 + 0.02, PSD_Z - 0.08, PSD_Z + 0.08, psdFrameMat, stGroup);

    // Fixed barrier spans between the 4 doorway openings
    const fixedSpans = [
      [-12.3, DOOR_XS[0] - DOOR_OPEN_W * 0.5],
      [DOOR_XS[0] + DOOR_OPEN_W * 0.5, DOOR_XS[1] - DOOR_OPEN_W * 0.5],
      [DOOR_XS[1] + DOOR_OPEN_W * 0.5, DOOR_XS[2] - DOOR_OPEN_W * 0.5],
      [DOOR_XS[2] + DOOR_OPEN_W * 0.5, DOOR_XS[3] - DOOR_OPEN_W * 0.5],
      [DOOR_XS[3] + DOOR_OPEN_W * 0.5, 12.3]
    ];
    fixedSpans.forEach(([x0, x1]) => {
      // Bottom stainless kickplate
      slab(x0, x1, psdH0, kickY1, PSD_Z - 0.04, PSD_Z + 0.04, psdFrameMat, stGroup);
      // Tempered glass barrier panel
      slab(x0 + 0.04, x1 - 0.04, kickY1, headerY0, PSD_Z - 0.015, PSD_Z + 0.015, psdGlassMat, stGroup, 0);
      // End & intermediate mullions
      slab(x0, x0 + 0.06, psdH0, headerY0, PSD_Z - 0.045, PSD_Z + 0.045, psdFrameMat, stGroup);
      slab(x1 - 0.06, x1, psdH0, headerY0, PSD_Z - 0.045, PSD_Z + 0.045, psdFrameMat, stGroup);
      const midX = (x0 + x1) * 0.5;
      if (x1 - x0 > 2.4) slab(midX - 0.03, midX + 0.03, psdH0, headerY0, PSD_Z - 0.035, PSD_Z + 0.035, psdFrameMat, stGroup);
    });

    // Doorway status LED indicators above each opening
    DOOR_XS.forEach((dx) => {
      slab(dx - 0.24, dx + 0.24, 7.20, 7.26, PSD_Z - 0.075, PSD_Z + 0.075, ledAccentMat, stGroup, 0);
    });

    // Animated sliding PSD door leaves (userData.dyn = true)
    const leafW = 0.65;
    const leafZ = PSD_Z - 0.04; // recessed 4 cm inside platform so open leaves slide behind fixed screens cleanly
    const doorPairs = DOOR_XS.map((cx) => {
      function makeLeaf(offsetX) {
        const leaf = CC.group(stGroup, cx + offsetX, 0, leafZ);
        leaf.userData.dyn = true;
        // Bottom metal rail, left/right stiles, top rail
        CC.box(leafW, 0.14, 0.032, psdFrameMat, leaf, 0, psdH0 + 0.07, 0, 1);
        CC.box(leafW, 0.06, 0.032, psdFrameMat, leaf, 0, headerY0 - 0.03, 0, 1);
        CC.box(0.04, headerY0 - psdH0, 0.032, psdFrameMat, leaf, -leafW * 0.5 + 0.02, (psdH0 + headerY0) * 0.5, 0, 1);
        CC.box(0.04, headerY0 - psdH0, 0.032, psdFrameMat, leaf, leafW * 0.5 - 0.02, (psdH0 + headerY0) * 0.5, 0, 1);
        // Tempered glass pane & photon cyan safety band
        CC.box(leafW - 0.06, headerY0 - psdH0 - 0.20, 0.014, psdGlassMat, leaf, 0, (psdH0 + headerY0) * 0.5 + 0.04, 0, 0);
        CC.box(leafW - 0.06, 0.04, 0.018, photonAccentMat, leaf, 0, 6.08, 0, 0);
        CC.bake(leaf);
        return leaf;
      }
      return {
        cx,
        left: makeLeaf(-0.325),
        right: makeLeaf(0.325)
      };
    });

    // --- 3F. Static Glass Safety Barrier along Track 2 side (z = -4.42) ---
    slab(-12.3, 12.3, psdH0, kickY1, BACK_BARRIER_Z - 0.04, BACK_BARRIER_Z + 0.04, psdFrameMat, stGroup);
    slab(-12.3, 12.3, headerY0, psdH1, BACK_BARRIER_Z - 0.07, BACK_BARRIER_Z + 0.07, psdDarkMat, stGroup);
    slab(-12.3, 12.3, kickY1, headerY0, BACK_BARRIER_Z - 0.015, BACK_BARRIER_Z + 0.015, psdGlassMat, stGroup, 0);
    for (let mx = -12.3; mx <= 12.31; mx += 2.05) {
      slab(mx - 0.035, mx + 0.035, psdH0, headerY0, BACK_BARRIER_Z - 0.045, BACK_BARRIER_Z + 0.045, psdFrameMat, stGroup);
    }

    // Bake all static geometry (skips cutGroup, InstancedMeshes, and dynamic PSD door leaves)
    CC.bake(root);

    /* ============================================================
       4. INTERACTIVE CONTROLS
       ============================================================ */
    function setCutaway(v) {
      const k = CC.clamp(v, 0, 1);
      cutMats.forEach((cm) => {
        cm.transparent = k > 0.004;
        cm.opacity = 1 - k;
        cm.depthWrite = k < 0.5;
      });
      cutGroup.visible = k < 0.985;
    }

    function setDoors(open) {
      const k = CC.clamp(open, 0, 1);
      doorPairs.forEach((p) => {
        p.left.position.x = p.cx - 0.325 - DOOR_SLIDE * k;
        p.right.position.x = p.cx + 0.325 + DOOR_SLIDE * k;
      });
    }

    function setPowerGlow(k) {
      const g = Math.max(0, k);
      powerRailMat.emissiveIntensity = 0.12 + 1.35 * g;
    }

    return {
      cutGroup,
      powerRailMat,
      setCutaway,
      setDoors,
      setPowerGlow,
      platformY: PLATFORM_Y,
      psdZ: PSD_Z,
      doorXs: DOOR_XS.slice()
    };
  };
})();
