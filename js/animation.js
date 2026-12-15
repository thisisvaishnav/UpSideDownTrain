'use strict';
/* Predefined 3D animation assembling the Optics Valley Skyrail (Wuhan Photon suspended monorail)
   using core.js, kit.js, town.js, skyrail_car.js, and skyrail_viaduct.js:
   elevated slotted box-girder viaduct, X-ray bogie cutaway, island platform with PSDs,
   unobstructed street traffic underneath, and animated passengers & pedestrians. */
(function () {
  const T = THREE, C = CC.COL;

  const LOOP = 30.0;
  const PHASES = [
    {
      id: 'cruise',
      short: '1. Glide & Cruise',
      t0: 0,
      t1: 6.5,
      title: 'Gliding suspended above street traffic',
      kicker: 'Phase 1 of 4 · Approaching the station',
      cam: 'street',
      body: '<p>The Optics Valley Skyrail cruises smoothly at <strong>60 km/h</strong>, hanging from its elevated slotted steel box-girder 5.15 m above the avenue.</p><p>With the guideway completely grade-separated overhead, sedans and pedestrians move freely underneath with zero street-level conflict.</p>'
    },
    {
      id: 'cutaway',
      short: '2. Bogie Cutaway',
      t0: 6.5,
      t1: 10.5,
      title: 'Internal rubber-tired bogies brake smoothly',
      kicker: 'Phase 2 of 4 · Inside the slotted girder',
      cam: 'bogie',
      body: '<p>The X-Ray cutaway opens the enclosed steel box-girder to reveal the <strong>four rubber-tired drive wheels</strong>, <strong>horizontal guide wheels</strong>, and the <strong>750V DC power rail</strong>.</p><p>A vertical suspension link passes cleanly through the bottom slot to carry the suspended cabin while smooth braking brings it to rest.</p>'
    },
    {
      id: 'dock',
      short: '3. Dock & Board',
      t0: 10.5,
      t1: 18.5,
      title: 'Platform screen doors & 270° glass view',
      kicker: 'Phase 3 of 4 · Elevated station stop',
      cam: 'station',
      body: '<p>Stopped beside the elevated island platform (<strong>y = 5.10 m</strong>), train doors and glass <strong>platform screen doors (PSDs)</strong> slide open in sync as waiting passengers step forward to board.</p><p>Inside the cabin, <strong>270° panoramic glass windows</strong> and a transparent viewing floor look straight down at unobstructed street traffic below.</p>'
    },
    {
      id: 'depart',
      short: '4. Seal & Depart',
      t0: 18.5,
      t1: 30.0,
      title: 'Doors seal & traction drive accelerates',
      kicker: 'Phase 4 of 4 · Accelerating out',
      cam: 'bogie',
      body: '<p>Platform screen doors and cabin doors seal shut before the <strong>750V DC</strong> traction bogies spin back up to cruising speed inside the sheltered steel beam.</p><p>On Track 2 beside the island platform, an opposite-direction train glides steadily past in the other direction.</p>'
    }
  ];

  const CAMS = {
    street:  { label: 'Street & Viaduct', t: [-2.5, 5.2, -1.0], r: 30.5, th: 1.04, ph: 1.32 },
    follow:  { label: 'Follow Skyrail',   t: [0, 6.4, 0],       r: 21.0, th: 0.98, ph: 1.30, follow: true },
    bogie:   { label: 'Bogie Cutaway',    t: [3.0, 8.2, 0.0],   r: 10.5, th: 0.82, ph: 1.24 },
    station: { label: 'Station & Floor',  t: [0.5, 5.6, -1.2],  r: 16.5, th: 0.72, ph: 1.28 }
  };

  /* ---- Articulated actor built from prebuilt CC.human ---- */
  function makeActor(parent, pm, opts) {
    const g = CC.human(null, 0, 0, 0, opts);
    // Child order from CC.human (stand pose): 0:legL, 1:shoeL, 2:armL, 3:legR, 4:shoeR, 5:armR, 6+:body
    const legLM = g.children[0], shoeLM = g.children[1], armL = g.children[2];
    const legRM = g.children[3], shoeRM = g.children[4], armR = g.children[5];

    const makeLeg = (xOff, legM, shoeM) => {
      const piv = CC.group(g, xOff, 0.86, 0);
      legM.position.set(0, -0.41, 0);
      shoeM.position.set(0, -0.825, 0.045);
      piv.add(legM); piv.add(shoeM);
      CC.bake(piv);
      piv.userData.dyn = true;
      return piv;
    };
    const legL = makeLeg(-0.088, legLM, shoeLM);
    const legR = makeLeg(0.088, legRM, shoeRM);

    armL.rotation.set(0, 0, -0.08); CC.bake(armL); armL.userData.dyn = true;
    armR.rotation.set(0, 0, 0.08);  CC.bake(armR); armR.userData.dyn = true;
    CC.bake(g);

    const holder = CC.group(parent, opts.x || 0, opts.y || 0, opts.z || 0);
    holder.add(g);

    return {
      holder,
      root: g,
      legL, legR, armL, armR,
      setWalk(phase, amp) {
        const s = Math.sin(phase) * (amp || 0.55);
        legL.rotation.x = s;
        legR.rotation.x = -s;
        armL.rotation.x = -s * 0.7;
        armR.rotation.x = s * 0.7;
      },
      setIdle(t, waveAmt) {
        legL.rotation.x = 0; legR.rotation.x = 0;
        armL.rotation.x = 0.05 * Math.sin(t * 1.6);
        armR.rotation.x = waveAmt > 0.01
          ? CC.lerp(0, -2.55 + 0.25 * Math.sin(t * 6.5), waveAmt)
          : -0.05 * Math.sin(t * 1.6);
      }
    };
  }

  /* ---- Painted modern urban avenue: smooth asphalt, median strip, lane markings, sidewalks ---- */
  function paintRoad(g, w, h, m, bump) {
    const { TEXL, ZA, ZB, Z0, Z1, ZM0, ZM1 } = m;
    const px = w / TEXL, pz = h / (ZB - ZA), zy = (z) => (z - ZA) * pz, r = CC.rng(bump ? 51 : 23);
    const rect = (x, z, lx, lz, fill) => { g.fillStyle = fill; g.fillRect(x * px, zy(z), lx * px, lz * pz); };
    const speck = (z0, z1, n, a) => {
      for (let i = 0; i < n; i++) {
        g.fillStyle = (r() < 0.5 ? 'rgba(255,255,255,' : 'rgba(0,0,0,') + (a * (0.4 + r() * 0.6)) + ')';
        g.fillRect(r() * w, zy(z0) + r() * (z1 - z0) * pz, 1 + r() * 3, 1 + r() * 2);
      }
    };
    g.fillStyle = bump ? '#808080' : '#484d54';
    g.fillRect(0, 0, w, h);
    speck(Z0, Z1, bump ? 52000 : 22000, bump ? 0.42 : 0.07);
    if (!bump) {
      for (let i = 0; i < 40; i++) {
        g.fillStyle = 'rgba(' + (r() < 0.6 ? '0,0,0' : '160,165,172') + ',' + (0.025 + r() * 0.035) + ')';
        g.beginPath();
        g.ellipse(r() * w, zy(Z0) + r() * (Z1 - Z0) * pz, 22 + r() * 95, 7 + r() * 22, 0, 0, 7);
        g.fill();
      }
    }

    // Central median band along z = -2.8 for viaduct T-pillars
    rect(0, ZM0, TEXL, ZM1 - ZM0, bump ? '#8c8c8c' : '#8d908b');
    speck(ZM0, ZM1, bump ? 5000 : 2600, bump ? 0.2 : 0.05);

    if (!bump) {
      // Double yellow median edge lines
      rect(0, ZM0 - 0.16, TEXL, 0.05, 'rgba(218,176,62,.88)');
      rect(0, ZM1 + 0.11, TEXL, 0.05, 'rgba(218,176,62,.88)');
      // Dashed white lane dividers for near & far carriageways
      for (let x = 0.8; x < TEXL; x += 4.0) {
        rect(x, 1.65, 1.9, 0.08, 'rgba(236,238,234,.72)');
        rect(x, -6.2, 1.9, 0.08, 'rgba(236,238,234,.68)');
      }
      // Curbside edge stripes & gutter shading
      rect(0, Z0 + 0.14, TEXL, 0.06, 'rgba(232,232,226,.5)');
      rect(0, Z1 - 0.20, TEXL, 0.06, 'rgba(232,232,226,.5)');
      rect(0, Z0, TEXL, 0.35, 'rgba(18,20,24,.22)');
      rect(0, Z1 - 0.35, TEXL, 0.35, 'rgba(18,20,24,.22)');
    }

    // Paved sidewalks with expansion joints and curbs
    [[ZA, Z0], [Z1, ZB]].forEach(([a, b], k) => {
      rect(0, a, TEXL, b - a, bump ? '#868686' : '#b7b5ad');
      speck(a, b, bump ? 12000 : 6000, bump ? 0.2 : 0.05);
      const c0 = k ? a : b - 0.16;
      rect(0, c0, TEXL, 0.16, bump ? '#909090' : '#c6c4bc');
      g.strokeStyle = bump ? '#4a4a4a' : 'rgba(0,0,0,.22)'; g.lineWidth = 2;
      for (let x = 0; x <= TEXL; x += 1.5) { g.beginPath(); g.moveTo(x * px, zy(a)); g.lineTo(x * px, zy(b)); g.stroke(); }
      const lj = k ? a + 0.16 : b - 0.16, mj = (a + b) / 2;
      [lj, mj].forEach((z) => { g.beginPath(); g.moveTo(0, zy(z)); g.lineTo(w, zy(z)); g.stroke(); });
    });
  }

  /* ---- Hazy distant skyline / hills backdrop ---- */
  function backdrop(scene) {
    const AZ = 55, E1 = 9, E0 = -16, W = 1536, H = 384;
    const tex = CC.canvasTex(W, H, (g) => {
      const X = (az) => (az + AZ) / (2 * AZ) * W, Y = (el) => (E1 - el) / (E1 - E0) * H;
      const hills = (base, amp, col, seed, lo) => {
        const q = CC.rng(seed), ph = [q() * 6, q() * 6, q() * 6];
        g.fillStyle = col; g.beginPath(); g.moveTo(0, Y(lo));
        for (let az = -AZ; az <= AZ; az += 0.5) {
          g.lineTo(X(az), Y(base + amp * (0.5 + 0.5 * Math.sin(az * 0.11 + ph[0])) * (0.6 + 0.4 * Math.sin(az * 0.31 + ph[1])) + 0.15 * Math.sin(az * 1.3 + ph[2])));
        }
        g.lineTo(W, Y(lo)); g.closePath(); g.fill();
      };
      hills(0.5, 2.6, 'rgba(160,176,188,.55)', 3, -0.6);
      hills(0.1, 1.5, 'rgba(142,160,173,.7)', 8, -0.6);
      let gr = g.createLinearGradient(0, Y(-0.3), 0, Y(-5.5));
      gr.addColorStop(0, 'rgba(178,194,203,.85)');
      gr.addColorStop(0.5, 'rgba(150,172,186,.95)');
      gr.addColorStop(1, 'rgba(160,178,188,.9)');
      g.fillStyle = gr; g.fillRect(0, Y(-0.3), W, Y(-5.5) - Y(-0.3));
      g.fillStyle = 'rgba(112,128,138,.95)'; g.beginPath(); g.moveTo(X(-5.2), Y(-1.75));
      [[-4.6, -1.45], [-3.2, -1.2], [-1.8, -0.95], [-0.4, -0.8], [1.2, -0.85], [2.6, -1.05], [3.9, -1.35], [4.8, -1.75]].forEach((p) => g.lineTo(X(p[0]), Y(p[1])));
      g.closePath(); g.fill();
      g.fillStyle = 'rgba(196,202,200,.9)'; g.fillRect(X(-2.2), Y(-0.62), X(1.6) - X(-2.2), Y(-0.9) - Y(-0.62));
      g.globalCompositeOperation = 'destination-out';
      gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.16, 'rgba(0,0,0,0)'); gr.addColorStop(0.84, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      gr = g.createLinearGradient(0, Y(-5.5), 0, Y(-11.5)); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.fillRect(0, Y(-5.5), W, H);
      g.globalCompositeOperation = 'source-over';
    });
    const R = 600, rad = Math.PI / 180;
    const geo = new T.CylinderGeometry(R, R, R * (Math.tan(E1 * rad) - Math.tan(E0 * rad)), 48, 1, true, -Math.PI / 2 - AZ * rad, 2 * AZ * rad);
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({ map: tex, transparent: true, side: T.BackSide, fog: false, depthWrite: false }));
    m.position.y = R * (Math.tan(E1 * rad) + Math.tan(E0 * rad)) / 2 + 2;
    m.renderOrder = -5; m.frustumCulled = false; scene.add(m);
  }

  /* ---- Main predefined animation builder ---- */
  CC.buildDemo = function () {
    const scene = new T.Scene();
    scene.background = new T.Color(C.fog);
    scene.fog = new T.Fog(CC.lin(C.fog), 38, 132);
    CC.sky(scene, C.fog);
    CC.sun(scene, [18, 44, 30], [-42, 42, -26, 32], 140);
    backdrop(scene);

    // Flat level world (y = 0 street, no slope)
    const world = CC.group(scene);

    const m = { TEXL: 24, ZA: -13.5, ZB: 9.2, Z0: -9.0, Z1: 5.4, ZM0: -3.5, ZM1: -2.1 };
    const { TEXL, ZA, ZB, Z0, Z1, ZM0, ZM1 } = m;
    const X = 82;

    const roadTex = CC.canvasTex(2048, 1248, (g, w, h) => paintRoad(g, w, h, m, false));
    const roadBump = CC.canvasTex(2048, 1248, (g, w, h) => paintRoad(g, w, h, m, true));
    roadTex.wrapS = roadBump.wrapS = T.RepeatWrapping;
    const roadMat = new T.MeshStandardMaterial({ map: roadTex, bumpMap: roadBump, bumpScale: 0.01, roughness: 0.92 });

    const conc = CC.mat(C.concrete, { roughness: 0.95 });
    const walk = CC.mat(0xb7b5ad, { roughness: 0.95 });
    const apronMat = CC.mat(0xa6a49b, { roughness: 0.96 });

    function slab(x0, x1, y0, y1, z0, z1, mat, parent, sh) {
      return CC.box(x1 - x0, y1 - y0, z1 - z0, mat, parent || world, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, sh === undefined ? 2 : sh);
    }
    function roadPlane(x0, x1, z0, z1, y, mat, parent) {
      const g = new T.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
      const p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / TEXL, 1 - (p.getZ(i) - ZA) / (ZB - ZA));
      return CC.mesh(g, mat, parent || world, 0, 0, 0, 2);
    }

    // Flat roadbed, sidewalks, and ground aprons
    slab(-X, X, -0.6, -0.004, Z0, Z1, conc);
    roadPlane(-X, X, Z0, Z1, 0, roadMat);
    slab(-X, X, -0.6, 0.15, ZA, Z0, walk);
    roadPlane(-X, X, ZA, Z0, 0.151, roadMat);
    slab(-X, X, -0.6, 0.15, Z1, ZB, walk);
    roadPlane(-X, X, Z1, ZB, 0.151, roadMat);
    slab(-X, X, -0.6, 0.16, -34, ZA, apronMat);
    slab(-X, X, -0.6, 0.12, ZB, 16, apronMat);

    // Median curb along z = -2.8 supporting the viaduct T-pillars (broken cleanly at x = -15 crosswalk)
    slab(-X, -16.6, 0, 0.14, ZM0, ZM1, conc);
    slab(-13.4, X, 0, 0.14, ZM0, ZM1, conc);

    // Crosswalk at x = -15 across both carriageways
    const cwMat = CC.basic(0xf0eee6, { transparent: true, opacity: 0.88 });
    const cwGroup = CC.group(world);
    for (let z = Z0 + 0.55; z <= ZM0 - 0.45; z += 1.0) {
      CC.box(2.4, 0.012, 0.46, cwMat, cwGroup, -15.0, 0.008, z, 0);
    }
    for (let z = ZM1 + 0.45; z <= Z1 - 0.55; z += 1.0) {
      CC.box(2.4, 0.012, 0.46, cwMat, cwGroup, -15.0, 0.008, z, 0);
    }

    /* ---- Prebuilt urban scenery: modern masonry blocks, trees, lamps, hydrant, parked cars ---- */
    const lib = CC.townLib();
    const scenery = CC.group(world);

    // Commercial & office blocks along -z side behind Track 2 (z = -15..-19) and corners
    const blocks = [
      { x: -52, z: -18.5, w: 16, d: 12, h: 17, seed: 2 },
      { x: -34, z: -17.5, w: 15, d: 11, h: 22, seed: 5 },
      { x: -22, z: -20.5, w: 10, d: 12, h: 15, seed: 8 },  // corner flanking x = -15 cross-street
      { x: -6,  z: -20.5, w: 12, d: 12, h: 18, seed: 11 }, // corner flanking x = -15 cross-street
      { x: 10,  z: -18.0, w: 15, d: 12, h: 24, seed: 14 },
      { x: 28,  z: -17.5, w: 16, d: 11, h: 19, seed: 17 },
      { x: 47,  z: -18.5, w: 16, d: 12, h: 21, seed: 20 }
    ];
    blocks.forEach((b) => {
      const blk = CC.block(lib, b.w, b.d, b.h, b.seed, ['+z', '-x', '+x']);
      blk.position.set(b.x, 0.16, b.z);
      scenery.add(blk);
    });

    // Trees, street lamps, hydrant & parked cars along sidewalks
    [-46, -28, -6, 16, 36].forEach((x, i) => {
      const t = CC.tree(lib, i + 7, 0.95 + (i % 2) * 0.14);
      t.position.set(x, 0.15, -12.1); t.rotation.y = i * 1.1; scenery.add(t);
    });
    [-38, -20, 4, 24, 42].forEach((x) => {
      const l = CC.lamp(lib); l.position.set(x, 0.15, -9.5); scenery.add(l);
    });

    // Near sidewalk trees & lamps placed outside the center camera sightline
    [-36, -21, 22, 40].forEach((x, i) => {
      const t = CC.tree(lib, i + 25, 0.9);
      t.position.set(x, 0.15, 7.8); t.rotation.y = i * 0.9; scenery.add(t);
    });
    [-28, 16, 34].forEach((x) => {
      const l = CC.lamp(lib); l.position.set(x, 0.15, 5.8); l.rotation.y = Math.PI; scenery.add(l);
    });
    const hy = CC.hydrant(lib); hy.position.set(11.5, 0.15, 5.8); scenery.add(hy);

    // Parked cars along far curb (clear of the x = -15 crosswalk)
    [-42, -32, -23, -6, 6, 20, 32, 44].forEach((x, i) => {
      const pc = CC.parked(lib, i + 10);
      pc.position.set(x, 0, -7.85); pc.rotation.y = Math.PI; scenery.add(pc);
    });

    CC.bake(scenery);

    /* ---- Prebuilt Elevated Viaduct, Station & Skyrail Trains ---- */
    const viaduct = CC.buildViaduct(world);

    const train = CC.buildSkyrailTrain({ people: true, seed: 7 });
    train.group.position.set(0, 5.15, 0);
    world.add(train.group);

    const other = CC.buildSkyrailTrain({ people: true, seed: 19 });
    other.group.rotation.y = Math.PI;
    other.group.position.set(75, 5.15, -5.6);
    world.add(other.group);

    /* ---- Unobstructed Street Traffic Below ---- */
    const streetSedan = CC.parked(lib, 9);
    streetSedan.position.set(-55, 0, 3.2);
    world.add(streetSedan);

    /* ---- Prebuilt Animated Characters (CC.human) ---- */
    const pm = CC.peopleMat();
    // 4 waiting passengers on the elevated island platform (y = 5.10, z = -2.0 behind PSDs at z = -1.18, facing +z)
    const waiters = [
      { actor: makeActor(world, pm, { x: -7.75, y: 5.10, z: -2.0, face: -0.06, seed: 301, mat: pm }), bx: -7.75, bz: -2.0, stepZ: -1.35 },
      { actor: makeActor(world, pm, { x: -3.55, y: 5.10, z: -2.0, face: 0.08,  seed: 304, mat: pm }), bx: -3.55, bz: -2.0, stepZ: -1.35 },
      { actor: makeActor(world, pm, { x: 3.25,  y: 5.10, z: -2.0, face: -0.05, seed: 309, mat: pm }), bx: 3.25,  bz: -2.0, stepZ: -1.35 },
      { actor: makeActor(world, pm, { x: 7.85,  y: 5.10, z: -2.0, face: 0.08,  seed: 315, mat: pm }), bx: 7.85,  bz: -2.0, stepZ: -1.35 }
    ];

    // 3 street-level sidewalk strollers along near (z = +6.6) and far (z = -10.8) sidewalks
    const strollers = [
      { actor: makeActor(world, pm, { x: -20, y: 0.15, z: 6.6,   face: Math.PI / 2,  seed: 501, mat: pm }), x0: -26, x1: 14, speed: 1.15 },
      { actor: makeActor(world, pm, { x: 26,  y: 0.15, z: 6.6,   face: -Math.PI / 2, seed: 506, mat: pm }), x0: 10,  x1: 42, speed: 1.05 },
      { actor: makeActor(world, pm, { x: 4,   y: 0.15, z: -10.8, face: -Math.PI / 2, seed: 512, mat: pm }), x0: -28, x1: 24, speed: 1.10 }
    ];

    /* ---- 3D Callout Labels ---- */
    const L = (set, text, x, y, z, dx, dy, parent) => CC.label('demo', set, text, parent || world, x, y, z, dx, dy);
    L('xray', 'Slotted steel box girder', 3.0, 9.43, 0.50, 32, -34);
    L('xray', 'Internal rubber-tired bogie', 3.0, 3.68, 0.0, -36, -46, train.group);
    L('xray', 'Horizontal guide wheels', 3.76, 3.65, 0.40, 42, -16, train.group);
    L('xray', '750V DC power rail', 3.0, 8.85, 0.51, 42, 14);
    L('xray', 'Suspension link (through slot)', 3.0, 2.95, 0.0, 34, 40, train.group);

    L('street', 'Elevated island station', -5.2, 5.15, -2.8, -36, -44);
    L('street', 'Platform screen doors', 5.4, 6.25, -1.18, 34, -34);
    L('street', '270° panoramic glass & floor', 1.8, 0.05, 0.35, 30, 44, train.group);
    L('street', 'Zero street-level conflict', 0, 1.65, 0, -28, -42, streetSedan);

    /* ---- Predefined kinematics ---- */
    const V = 16.5; // rated cruise speed (~59.4 km/h)
    const T_BRAKE = 6.5, T_STOP = 10.5, TD = T_STOP - T_BRAKE; // 4.0s braking
    const T_DEP = 18.5, TA = 6.0, T_CRUISE2 = T_DEP + TA;     // 24.5s accel to cruise
    const X_MAX = 40.0;
    // Effective scene travel speed (m/s) so train covers [-40 .. 0] in 10.5s and [0 .. +40] in 11.5s seamlessly
    const V_SCENE = X_MAX / (T_BRAKE + 0.5 * TD); // 40 / 8.5 = 4.7059 m/s
    const X_BRAKE = -X_MAX + V_SCENE * T_BRAKE;   // -9.4118 m

    function trainMotion(t) {
      if (t < T_BRAKE) {
        return { x: -X_MAX + V_SCENE * t, v: V_SCENE, phase: 0 };
      }
      if (t < T_STOP) {
        const u = (t - T_BRAKE) / TD;
        return { x: X_BRAKE + V_SCENE * TD * (u - 0.5 * u * u), v: V_SCENE * (1 - u), phase: 1 };
      }
      if (t < T_DEP) {
        return { x: 0, v: 0, phase: 2 };
      }
      if (t < T_CRUISE2) {
        const u = (t - T_DEP) / TA;
        return { x: 0.5 * V_SCENE * TA * u * u, v: V_SCENE * u, phase: 3 };
      }
      return { x: 0.5 * V_SCENE * TA + V_SCENE * (t - T_CRUISE2), v: V_SCENE, phase: 3 };
    }

    // Continuous unobstructed street sedan flow along z = 3.2 (passes beneath the station in Phase 1 and Phase 3)
    const SEDAN_SPEED = 11.5;
    function sedanX(t) {
      return -65 + (((t + 1.5) * SEDAN_SPEED) % 130);
    }

    let time = 4.2;
    let lastCarX = trainMotion(time).x;
    let doorOpen = 0, cutSmooth = 0, deepSmooth = 0;

    return {
      key: 'demo',
      scene,
      phases: PHASES,
      cams: CAMS,
      loopLength: LOOP,
      get time() { return time; },
      setTime(t) {
        time = ((t % LOOP) + LOOP) % LOOP;
        lastCarX = trainMotion(time).x;
      },
      get carX() { return trainMotion(time).x; },
      getPhaseIndex(t) {
        const tt = t === undefined ? time : t;
        for (let i = PHASES.length - 1; i >= 0; i--) if (tt >= PHASES[i].t0) return i;
        return 0;
      },
      getTelemetry() {
        const tm = trainMotion(time);
        const speedFrac = tm.v / V_SCENE;
        const speedKmh = speedFrac * (V * 3.6);
        const carMph = speedFrac * (V / CC.MPH);
        const bogieLabel = tm.phase === 0 ? 'Traction drive'
          : tm.phase === 1 ? 'Regen braking'
          : tm.phase === 2 ? 'Holding brake'
          : (speedFrac < 0.95 ? 'Accelerating' : 'Traction drive');
        const doorLabel = doorOpen > 0.85 ? 'Open'
          : doorOpen > 0.05 ? (time < 14.5 ? 'Opening' : 'Closing')
          : 'Sealed';
        return {
          phase: tm.phase,
          speedKmh,
          carMph,
          powerLabel: tm.phase === 1 ? 'Regen brake' : '750V DC',
          bogieLabel,
          doorLabel,
          trafficLabel: 'Free flow',
          progress: time / LOOP
        };
      },
      update(dt, st) {
        time = (time + dt) % LOOP;
        const tm = trainMotion(time);

        // Synchronized train doors & platform screen doors open during 11.0..17.6s
        const wantDoor = CC.smooth(11.0, 12.1, time) * (1 - CC.smooth(16.5, 17.6, time));
        // Auto X-Ray opens cutaway during Phase 2 (6.3..10.5s) and Phase 4 (18.5..24.0s)
        const autoXray = (time >= 6.3 && time < 10.5) || (time >= 18.5 && time <= 24.0);
        const wantXray = st.xray === 'on' || (st.xray === 'auto' && autoXray);
        const wantCut = wantXray ? 1 : 0;
        const wantDeep = wantXray ? 0.16 : 0;

        if (st.snap) {
          doorOpen = wantDoor; cutSmooth = wantCut; deepSmooth = wantDeep;
        } else {
          doorOpen = CC.approach(doorOpen, wantDoor, 6.0, dt);
          cutSmooth = CC.approach(cutSmooth, wantCut, 3.8, dt);
          deepSmooth = CC.approach(deepSmooth, wantDeep, 4.2, dt);
        }

        // Train 1 motion, wheel spin, doors, ghosting & bogie highlights
        let dx = tm.x - lastCarX;
        if (Math.abs(dx) > 40) dx = 0; // loop wrap
        lastCarX = tm.x;
        train.group.position.set(tm.x, 5.15 + 0.002 * Math.sin(time * 26) * (tm.v / V_SCENE), 0);
        if (typeof train.spin === 'function') train.spin(dx);
        if (typeof train.setDoors === 'function') train.setDoors(doorOpen);
        if (typeof train.setGhost === 'function') train.setGhost(0, deepSmooth);

        // Viaduct cutaway, power rail glow & synchronized platform screen doors
        if (typeof viaduct.setDoors === 'function') viaduct.setDoors(doorOpen);
        if (typeof viaduct.setCutaway === 'function') viaduct.setCutaway(cutSmooth);
        const pulse = 0.5 + 0.5 * Math.sin(time * 3.8);
        const glow = wantXray ? (0.45 + 0.4 * pulse) * cutSmooth : 0.08;
        if (typeof viaduct.setPowerGlow === 'function') viaduct.setPowerGlow(glow);

        train.highlight('bogie', wantXray ? (0.35 + 0.25 * pulse) * cutSmooth : 0);
        train.highlight('guide', wantXray ? 0.35 * cutSmooth : 0);
        train.highlight('power', wantXray ? (0.45 + 0.35 * pulse) * cutSmooth : 0);
        train.highlight('link', wantXray ? 0.30 * cutSmooth : 0);
        train.highlight('brake', wantXray && tm.phase === 1 ? (0.65 + 0.35 * pulse) * cutSmooth : 0);

        // Opposite-direction train gliding steadily along Track 2 (z = -5.6, y = 5.15, +75 to -75)
        const otherSpeed = 10.0;
        const ox = 75 - (((time * otherSpeed) + 35) % 150);
        other.group.position.set(ox, 5.15 + 0.002 * Math.sin(time * 24), -5.6);
        if (typeof other.spin === 'function') other.spin(otherSpeed * dt);

        // Unobstructed street sedan cruising continuously below
        streetSedan.position.x = sedanX(time);

        // Waiting passengers on the elevated island platform: step toward PSDs when doors open
        const hailAmt = CC.smooth(T_BRAKE, T_BRAKE + 1.4, time) * (1 - CC.smooth(T_STOP, T_STOP + 1.2, time));
        const stepAmt = CC.smooth(11.3, 12.7, time) * (1 - CC.smooth(16.0, 17.2, time));
        waiters.forEach((w, i) => {
          w.actor.holder.position.z = CC.lerp(w.bz, w.stepZ, stepAmt);
          w.actor.holder.position.x = w.bx + Math.sin(time * 1.4 + i) * 0.03 * stepAmt;
          if (stepAmt > 0.05 && stepAmt < 0.95) {
            w.actor.setWalk(time * 6.0 + i, 0.34);
          } else {
            w.actor.setIdle(time + i * 1.3, i === 1 ? hailAmt : hailAmt * 0.4);
          }
        });

        // Casual street-level strollers along near & far sidewalks
        strollers.forEach((s, i) => {
          const span = s.x1 - s.x0;
          const u = ((time * s.speed + i * 11) % (span * 2)) / span;
          const back = u > 1;
          const f = back ? 2 - u : u;
          s.actor.holder.position.x = CC.lerp(s.x0, s.x1, f);
          s.actor.root.rotation.y = back ? -Math.PI / 2 : Math.PI / 2;
          s.actor.setWalk(time * 5.6 + i * 1.7, 0.5);
        });

        // Toggle 3D labels cleanly based on X-Ray state
        CC.labels.forEach((L) => {
          if (L.scene !== 'demo') return;
          L.on = L.set === 'xray' ? wantXray : !wantXray;
          if (!L.on) L.el.style.display = 'none';
        });
      }
    };
  };
})();
