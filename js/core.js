'use strict';
/* Shared helpers: materials, meshes, textures, cables, labels. */
window.CC = {};
(function () {
  const T = THREE;
  CC.MPH = 0.44704;
  CC.VC = 9.5 * CC.MPH;               // cable speed, m/s

  CC.COL = {
    fog: 0xcfd8dc, maroon: 0x6d1f2b, cream: 0xe9e0c6, roof: 0xb8b3a3, wood: 0x8b5d3a,
    fir: 0xd2b48a, brass: 0xc9a03c, steel: 0x3d4248, iron: 0x4c4845, dark: 0x25282c,
    asphalt: 0x585c60, concrete: 0x9a9a94, soil: 0x5d4b3d, walk: 0xb7b4aa,
    powell: 0x1f6f8b, mason: 0xd08c1f, hyde: 0x3f8f5a, calif: 0xa8324a
  };

  CC.lin = (hex) => new T.Color(hex).convertSRGBToLinear();
  CC.mat = (hex, o) => {
    const m = new T.MeshStandardMaterial(Object.assign({ roughness: 0.85, metalness: 0 }, o || {}));
    m.color.copy(CC.lin(hex));
    return m;
  };
  CC.metal = (hex, o) => CC.mat(hex, Object.assign({ roughness: 0.45, metalness: 0.65 }, o || {}));
  CC.basic = (hex, o) => {
    const m = new T.MeshBasicMaterial(o || {});
    m.color.copy(CC.lin(hex));
    return m;
  };

  // sh: bit 1 = cast shadow, bit 2 = receive shadow
  CC.mesh = (geo, mat, parent, x, y, z, sh) => {
    const m = new T.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    if (sh === undefined) sh = 3;
    m.castShadow = !!(sh & 1);
    m.receiveShadow = !!(sh & 2);
    if (parent) parent.add(m);
    return m;
  };
  CC.box = (w, h, d, mat, parent, x, y, z, sh) => CC.mesh(new T.BoxGeometry(w, h, d), mat, parent, x, y, z, sh);
  // cylinder with its axis along 'x' | 'y' | 'z'
  CC.cyl = (r, len, axis, mat, parent, x, y, z, sh, seg, open) => {
    const g = new T.CylinderGeometry(r, r, len, seg || 20, 1, !!open);
    if (axis === 'x') g.rotateZ(Math.PI / 2);
    if (axis === 'z') g.rotateX(Math.PI / 2);
    return CC.mesh(g, mat, parent, x, y, z, sh);
  };
  CC.group = (parent, x, y, z) => {
    const g = new T.Group();
    g.position.set(x || 0, y || 0, z || 0);
    if (parent) parent.add(g);
    return g;
  };

  CC.canvasTex = (w, h, draw) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    t.anisotropy = 8;
    return t;
  };

  // seeded random
  CC.rng = (seed) => {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  CC.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  CC.lerp = (a, b, t) => a + (b - a) * t;
  CC.smooth = (a, b, v) => { const t = CC.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  CC.approach = (cur, target, rate, dt) => cur + (target - cur) * Math.min(1, rate * dt);

  // Wire-rope texture: helical strands. u runs along the rope.
  CC.ropeTex = (tintHex) => {
    const base = new T.Color(tintHex === undefined ? 0x9aa0a6 : tintHex);
    const hi = base.clone().lerp(new T.Color(0xffffff), 0.45);
    const lo = base.clone().lerp(new T.Color(0x000000), 0.45);
    const t = CC.canvasTex(64, 64, (g, w, h) => {
      g.fillStyle = '#' + lo.getHexString(); g.fillRect(0, 0, w, h);
      g.lineCap = 'butt';
      for (let i = -2; i < 8; i++) {
        g.strokeStyle = '#' + (i % 2 ? base : hi).getHexString();
        g.lineWidth = 7;
        g.beginPath(); g.moveTo(i * 16, h + 4); g.lineTo(i * 16 + 32, -4); g.stroke();
      }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  };

  // A rope along a sampled path. Texture u is scaled to metres so strands look right.
  CC.ropeAlong = (pts, radius, tex, closed) => {
    const curve = new T.CatmullRomCurve3(pts, !!closed, 'centripetal');
    const len = curve.getLength();
    const geo = new T.TubeGeometry(curve, Math.max(40, Math.round(len * 3)), radius, 8, !!closed);
    const tx = tex.clone(); tx.needsUpdate = true;
    tx.repeat.set(len / (radius * 10), 2);
    const m = new T.MeshStandardMaterial({ map: tx, roughness: 0.55, metalness: 0.35 });
    const mesh = new T.Mesh(geo, m);
    mesh.castShadow = true;
    mesh.userData.tex = tx; mesh.userData.len = len; mesh.userData.unit = radius * 10;
    return mesh;
  };
  // advance a rope's texture by metres (positive = pattern moves toward the end of the path)
  CC.ropeAdvance = (mesh, metres) => {
    const tx = mesh.userData.tex;
    tx.offset.x = (tx.offset.x - metres / mesh.userData.unit) % 1;
  };

  // A straight rope along 'x' or 'z' whose height can be reshaped every frame.
  CC.flexRope = (axis, from, to, step, radius, tex) => {
    const n = Math.round((to - from) / step) + 1, R = 8;
    const pos = new Float32Array(n * (R + 1) * 3), nor = new Float32Array(n * (R + 1) * 3), uv = new Float32Array(n * (R + 1) * 2);
    const idx = [];
    const unit = radius * 10;
    for (let i = 0; i < n; i++) {
      const s = from + (to - from) * i / (n - 1);
      for (let j = 0; j <= R; j++) {
        const a = j / R * Math.PI * 2, k = (i * (R + 1) + j);
        const cy = Math.cos(a), cl = Math.sin(a);
        if (axis === 'x') { pos[k * 3] = s; pos[k * 3 + 2] = cl * radius; nor[k * 3 + 2] = cl; }
        else { pos[k * 3 + 2] = s; pos[k * 3] = cl * radius; nor[k * 3] = cl; }
        pos[k * 3 + 1] = cy * radius; nor[k * 3 + 1] = cy;
        uv[k * 2] = s / unit; uv[k * 2 + 1] = j / R * 2;
      }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < R; j++) {
      const a = i * (R + 1) + j, b = a + R + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    const tx = tex.clone(); tx.needsUpdate = true; tx.repeat.set(1, 1);
    const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ map: tx, roughness: 0.55, metalness: 0.35, side: T.DoubleSide }));
    mesh.castShadow = true; mesh.frustumCulled = false;
    const baseY = new Float32Array(n * (R + 1));
    for (let k = 0; k < baseY.length; k++) baseY[k] = pos[k * 3 + 1];
    mesh.userData = {
      tex: tx, unit,
      // fn(s) -> centre height at coordinate s
      shape(fn) {
        for (let i = 0; i < n; i++) {
          const s = from + (to - from) * i / (n - 1), y = fn(s);
          for (let j = 0; j <= R; j++) { const k = i * (R + 1) + j; pos[k * 3 + 1] = baseY[k] + y; }
        }
        geo.attributes.position.needsUpdate = true;
      }
    };
    return mesh;
  };

  // A spoked wheel (sheave) in the XY plane, axis along z.
  CC.sheave = (R, width, rimMat, spokeMat, spokes) => {
    const g = new T.Group();
    const rim = new T.Mesh(new T.CylinderGeometry(R - 0.02, R - 0.02, width, 48, 1, true).rotateX(Math.PI / 2), rimMat);
    rim.material.side = T.DoubleSide; g.add(rim);
    const fl = new T.TorusGeometry(R, Math.max(0.03, R * 0.035), 8, 48);
    [-1, 1].forEach((s) => { const f = new T.Mesh(fl, rimMat); f.position.z = s * width / 2; f.castShadow = true; g.add(f); });
    const n = spokes || 8;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI;
      const sp = new T.Mesh(new T.BoxGeometry(R * 2 - 0.06, R * 0.07, width * 0.3), spokeMat);
      sp.rotation.z = a; sp.castShadow = true; g.add(sp);
    }
    const hub = new T.Mesh(new T.CylinderGeometry(R * 0.16, R * 0.16, width * 1.3, 20).rotateX(Math.PI / 2), spokeMat);
    hub.castShadow = true; g.add(hub);
    return g;
  };

  // A small stylised person. y is the level of the feet (standing) or seat (seated).
  CC.person = (parent, x, y, z, o) => {
    o = o || {};
    const g = CC.group(parent, x, y, z);
    const coat = o.coatMat, skin = o.skinMat, leg = o.legMat;
    if (o.seated) {
      CC.box(0.3, 0.13, 0.42, leg, g, 0, 0.07, 0.2, 1);
      CC.box(0.28, 0.42, 0.13, leg, g, 0, -0.16, 0.38, 1);
      CC.cyl(0.17, 0.52, 'y', coat, g, 0, 0.36, 0, 1, 12);
      CC.mesh(new T.SphereGeometry(0.115, 12, 10), skin, g, 0, 0.76, 0, 1);
    } else {
      CC.box(0.27, 0.82, 0.2, leg, g, 0, 0.41, 0, 1);
      CC.cyl(0.17, 0.6, 'y', coat, g, 0, 1.1, 0, 1, 12);
      CC.mesh(new T.SphereGeometry(0.115, 12, 10), skin, g, 0, 1.54, 0, 1);
      if (o.hatMat) CC.cyl(0.125, 0.07, 'y', o.hatMat, g, 0, 1.66, 0, 1, 12);
    }
    g.rotation.y = o.face || 0;
    return g;
  };

  /* ---------- labels: HTML chips pinned to 3D anchors ---------- */
  CC.labels = [];
  CC.label = (sceneKey, set, text, parent, x, y, z, dx, dy) => {
    const a = new T.Object3D(); a.position.set(x, y, z); parent.add(a);
    const el = document.createElement('div');
    el.className = 'lab';
    dx = dx === undefined ? 34 : dx; dy = dy === undefined ? -30 : dy;
    if (window.innerWidth < 700) { dx = Math.round(dx * 0.5); dy = Math.round(dy * 0.55); }
    el.innerHTML = '<svg width="2" height="2"><line x1="0" y1="0" x2="' + dx + '" y2="' + dy + '"/></svg><i></i><span></span>';
    const chip = el.querySelector('span');
    chip.textContent = text;
    chip.style.left = dx + 'px'; chip.style.top = dy + 'px';
    chip.style.transform = 'translate(' + (dx < 0 ? '-100%' : '0') + ',' + (dy < 0 ? '-100%' : '0') + ')';
    document.getElementById('labels').appendChild(el);
    const L = { scene: sceneKey, set, a, el, chip, on: false };
    CC.labels.push(L);
    return L;
  };
})();
