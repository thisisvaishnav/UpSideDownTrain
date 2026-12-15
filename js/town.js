'use strict';
/* Street set: San Francisco row houses, masonry blocks, trees, lamps and parked cars, all built from geometry.
   Every builder returns a group with its origin on the ground; callers bake the result. */
(function () {
  const T = THREE;

  CC.townLib = function () {
    const walls = [0xd9caa9, 0xa9bcc7, 0xcdb3a6, 0xa8b9a1, 0xe6e1d4, 0xc8b5c5, 0x8fa4b6, 0xe2d09c, 0xbaa68c, 0x86968b, 0xd5a48f, 0xa3a6ab];
    const shade = (h, k) => { const c = new T.Color(h); c.multiplyScalar(k); return c.getHex(); };
    return {
      walls: walls.map((h) => CC.mat(h, { roughness: 0.92 })), accents: walls.map((h) => CC.mat(shade(h, 0.78), { roughness: 0.9 })),
      trim: CC.mat(0xf3eee2, { roughness: 0.75 }), pane: CC.pane(0x2c3b47), lit: CC.basic(0xc9b481),
      stone: CC.mat(0xa39e92, { roughness: 0.95 }), dark: CC.mat(0x1b1d20, { roughness: 0.9 }), roof: CC.mat(0x5d5a55, { roughness: 0.95 }),
      garage: [0x6a5544, 0xe9e3d3, 0x454b52, 0x7d8a80].map((h) => CC.paint(h, { clearcoat: 0.15, roughness: 0.6 })),
      door: [0x7a2e2a, 0x2f4a5a, 0x35553c, 0x1f2428, 0xa77f2a, 0x4b3560].map((h) => CC.paint(h)),
      brass: CC.metal(0xc9a23f, { roughness: 0.3 }), iron: CC.metal(0x2c2e31, { metalness: 0.5, roughness: 0.6 }),
      leaf: [0x5f7a58, 0x6f8a62, 0x4f6a4e].map((h) => CC.mat(h, { roughness: 0.95 })), bark: CC.mat(0x54473a, { roughness: 1 }),
      masonry: [0xcfc6b4, 0xb9b1a2, 0xa98f7c, 0xd9d2c2, 0x9c8676].map((h) => CC.mat(h, { roughness: 0.93 })),
      carPaint: [0xe9e9e6, 0x9aa0a6, 0x2a2d31, 0x3d5a78, 0x8c2f2a, 0x5e6b5a, 0xc9c2ad].map((h) => CC.paint(h, { clearcoat: 0.9, clearcoatRoughness: 0.1, roughness: 0.35, metalness: 0.3 })),
      tyre: CC.mat(0x18191b, { roughness: 0.9 }), chrome: CC.metal(0xbfc4c8, { roughness: 0.2, metalness: 0.9 }), carGlass: CC.pane(0x1c262e),
      lampGlass: CC.basic(0xf7f1dc), red: CC.basic(0xb5302a)
    };
  };

  // a double-hung window: dark reflective glass set inside a raised casing
  function win(lib, par, x, y, ww, wh, z, ry, hood, lit) {
    const g = CC.group(par, x, y, z); g.rotation.y = ry || 0;
    CC.box(ww, wh, 0.03, lit ? lib.lit : lib.pane, g, 0, 0, 0.015, 0);
    [-1, 1].forEach((s) => CC.box(0.1, wh + 0.2, 0.09, lib.trim, g, s * (ww / 2 + 0.05), 0, 0.045));
    CC.box(ww + 0.2, 0.1, 0.09, lib.trim, g, 0, wh / 2 + 0.05, 0.045);
    CC.box(ww, 0.05, 0.05, lib.trim, g, 0, 0.03, 0.03, 0);
    CC.box(ww + 0.34, 0.07, 0.17, lib.trim, g, 0, -wh / 2 - 0.035, 0.085);
    if (hood) { CC.box(ww + 0.36, 0.09, 0.2, lib.trim, g, 0, wh / 2 + 0.2, 0.1); CC.box(ww + 0.24, 0.1, 0.1, lib.trim, g, 0, wh / 2 + 0.12, 0.05); }
    return g;
  }
  function bayGeo(bw, bd, h, k) {
    const s = new T.Shape(), a = bw / 2 * k, b = (bw / 2 - bd * 0.8) * k, d = bd * k;
    s.moveTo(-a, 0); s.lineTo(a, 0); s.lineTo(b, d); s.lineTo(-b, d); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); g.rotateX(Math.PI / 2); return g;      // top at y = 0, hangs down
  }

  /* ---- a Victorian row house. Origin at the middle of the facade on the sidewalk; the house extends to -z. ---- */
  CC.victorian = function (lib, w, seed) {
    const r = CC.rng(seed * 7 + 3), g = new T.Group();
    const ci = Math.floor(r() * lib.walls.length), wall = lib.walls[ci], acc = lib.accents[ci];
    const floors = r() < 0.4 ? 3 : 2, h0 = 2.75, fh = 3.2, H = h0 + floors * fh, depth = 11;
    const gs = r() < 0.5 ? -1 : 1;
    CC.box(w, H + 2.2, depth, wall, g, 0, (H - 2.2) / 2, -depth / 2);
    CC.box(w + 0.04, 0.5, 0.1, lib.stone, g, 0, 0.1, 0.02);
    CC.box(w - 0.4, 0.3, depth - 0.4, lib.roof, g, 0, H + 0.2, -depth / 2);
    // garage
    const gw = CC.clamp(w * 0.4, 2.3, 2.8), gx = gs * (w / 2 - gw / 2 - 0.4), gm = lib.garage[Math.floor(r() * lib.garage.length)];
    CC.box(gw, 2.2, 0.06, gm, g, gx, 1.1, 0.03);
    for (let k = 1; k < 5; k++) CC.box(gw, 0.025, 0.07, lib.dark, g, gx, k * 0.44, 0.03, 0);
    [-1, 1].forEach((s) => CC.box(0.14, 2.3, 0.12, lib.trim, g, gx + s * (gw / 2 + 0.07), 1.15, 0.06));
    CC.box(gw + 0.4, 0.16, 0.14, lib.trim, g, gx, 2.3, 0.07);
    // stairs, landing and the front door under a small portico
    const ex = -gs * (w / 2 - 1.05), rise = 0.19, run = 0.27, top = rise * 6;
    for (let k = 0; k < 6; k++) CC.box(1.3, rise * (k + 1), run, lib.stone, g, ex, rise * (k + 1) / 2, 0.7 + (5 - k) * run + run / 2);
    CC.box(1.6, top, 0.7, lib.stone, g, ex, top / 2, 0.35); CC.box(1.64, 2.0, 2.45, lib.stone, g, ex, -1.0, 1.225);
    [-1, 1].forEach((s) => { CC.box(0.16, top + 0.5, 1.75, lib.stone, g, ex + s * 0.74, (top + 0.5) / 2 - 0.25, 1.4); CC.box(0.22, 0.07, 1.8, lib.trim, g, ex + s * 0.74, top + 0.02, 1.4); });
    const dm = lib.door[Math.floor(r() * lib.door.length)];
    CC.box(0.95, 2.05, 0.06, dm, g, ex, top + 1.025, 0.03);
    [0.55, 1.45].forEach((y) => CC.box(0.6, 0.6, 0.02, lib.dark, g, ex, top + y, 0.065, 0));
    CC.mesh(new T.SphereGeometry(0.035, 8, 6), lib.brass, g, ex + 0.36, top + 1.0, 0.09, 0);
    CC.box(0.95, 0.32, 0.04, lib.pane, g, ex, top + 2.26, 0.02, 0);
    [-1, 1].forEach((s) => CC.box(0.12, 2.5, 0.1, lib.trim, g, ex + s * 0.535, top + 1.25, 0.05));
    [-1, 1].forEach((s) => { CC.cyl(0.085, 2.4, 'y', lib.trim, g, ex + s * 0.66, top + 1.2, 0.52, 3, 12); CC.box(0.24, 0.1, 0.24, lib.trim, g, ex + s * 0.66, top + 0.05, 0.52); CC.box(0.24, 0.1, 0.24, lib.trim, g, ex + s * 0.66, top + 2.4, 0.52); });
    CC.box(1.75, 0.26, 0.78, lib.trim, g, ex, top + 2.58, 0.36); CC.box(1.95, 0.09, 0.92, lib.trim, g, ex, top + 2.75, 0.4);
    // upper floors: an angled bay over the garage, single windows over the door
    const bw = CC.clamp(w * 0.46, 2.5, 3.2), bd = 0.82, bx = gs * (w / 2 - bw / 2 - 0.32), by0 = h0 - 0.2, by1 = H - 0.6;
    CC.mesh(bayGeo(bw, bd, by1 - by0, 1), wall, g, bx, by1, 0);
    CC.mesh(bayGeo(bw, bd, 0.24, 1.07), lib.trim, g, bx, by0 + 0.1, 0);
    CC.mesh(bayGeo(bw, bd, 0.5, 0.8), acc, g, bx, by0 - 0.1, 0);
    CC.mesh(bayGeo(bw, bd, 0.2, 1.09), lib.trim, g, bx, by1 + 0.14, 0);
    CC.mesh(bayGeo(bw, bd, 0.14, 1.0), lib.roof, g, bx, by1 + 0.24, 0);
    const cw = bw - 2 * bd * 0.8 - 0.42, sw = Math.hypot(bd, bd * 0.8) - 0.5, ang = Math.atan2(1, 0.8);
    for (let f = 0; f < floors; f++) {
      const yc = h0 + f * fh + fh * 0.54, wh = 1.8, lit = r() < 0.05;
      win(lib, g, bx, yc, cw, wh, bd, 0, false, lit);
      [-1, 1].forEach((s) => win(lib, g, bx + s * (bw / 2 - bd * 0.4), yc, sw, wh, bd / 2, s * ang, false, lit));
      CC.box(cw + 0.2, 0.5, 0.04, acc, g, bx, yc - wh / 2 - 0.42, bd + 0.02); CC.box(cw + 0.3, 0.07, 0.07, lib.trim, g, bx, yc - wh / 2 - 0.7, bd + 0.03);
      CC.box(bw - 2 * bd * 0.8 + 0.1, 0.12, 0.08, lib.trim, g, bx, yc + wh / 2 + 0.3, bd + 0.03);
      if (f === 0) win(lib, g, ex, yc + 0.42, 1.0, 1.3, 0, 0, true, false); else win(lib, g, ex, yc, 1.0, wh, 0, 0, true, r() < 0.05);
      CC.box(w, 0.16, 0.1, lib.trim, g, 0, h0 + f * fh - 0.05, 0.05);
    }
    [-1, 1].forEach((s) => CC.box(0.2, H - h0, 0.09, lib.trim, g, s * (w / 2 - 0.1), (H + h0) / 2, 0.045));
    // bracketed cornice
    CC.box(w, 0.6, 0.1, acc, g, 0, H - 0.5, 0.05);
    const nb = Math.floor(w / 0.52);
    for (let k = 0; k < nb; k++) { const x = -w / 2 + 0.2 + k * (w - 0.4) / (nb - 1); CC.box(0.11, 0.42, 0.34, lib.trim, g, x, H - 0.4, 0.2); CC.box(0.11, 0.14, 0.46, lib.trim, g, x, H - 0.24, 0.26); }
    CC.box(w + 0.34, 0.14, 0.66, lib.trim, g, 0, H - 0.12, 0.3); CC.box(w + 0.2, 0.12, 0.54, lib.trim, g, 0, H + 0.01, 0.25);
    CC.box(w, 0.55, 0.3, wall, g, 0, H + 0.3, -0.15);
    if (r() < 0.5) {                                             // gable over the bay
      const gwid = bw + 0.9, gh = 1.35, s = new T.Shape(); s.moveTo(-gwid / 2, 0); s.lineTo(gwid / 2, 0); s.lineTo(0, gh); s.closePath();
      const gg = new T.ExtrudeGeometry(s, { depth: 0.55, bevelEnabled: false });
      CC.mesh(gg, wall, g, bx, H + 0.07, 0);
      const rl = Math.hypot(gwid / 2, gh), ra = Math.atan2(gh, gwid / 2);
      [-1, 1].forEach((sd) => { const b = CC.box(rl + 0.25, 0.14, 0.7, lib.trim, g, bx + sd * gwid / 4, H + 0.07 + gh / 2 + 0.05, 0.3); b.rotation.z = -sd * ra; });
      CC.cyl(0.26, 0.05, 'z', lib.pane, g, bx, H + 0.55, 0.56, 0, 16); CC.mesh(new T.TorusGeometry(0.28, 0.045, 6, 20), lib.trim, g, bx, H + 0.55, 0.56, 0);
    }
    g.userData.H = H;
    return g;
  };

  /* ---- a masonry commercial block with a shopfront floor and a grid of windows. Origin at the centre of its footprint. ---- */
  CC.block = function (lib, w, d, h, seed, sides) {
    const r = CC.rng(seed * 11 + 5), g = new T.Group(), wall = lib.masonry[Math.floor(r() * lib.masonry.length)];
    CC.box(w, h, d, wall, g, 0, h / 2, 0);
    const gf = 4.4, fh = 3.5, nf = Math.max(1, Math.floor((h - gf - 1.2) / fh));
    (sides || ['+z', '-z', '+x', '-x']).forEach((sd) => {
      const f = CC.group(g), len = (sd[1] === 'z') ? w : d, off = (sd[1] === 'z') ? d / 2 : w / 2;
      if (sd === '+z') f.position.z = off; if (sd === '-z') { f.position.z = -off; f.rotation.y = Math.PI; }
      if (sd === '+x') { f.position.x = off; f.rotation.y = Math.PI / 2; } if (sd === '-x') { f.position.x = -off; f.rotation.y = -Math.PI / 2; }
      const nb = Math.max(2, Math.round(len / 2.9)), bw = len / nb;
      CC.box(len + 0.1, 0.6, 0.16, lib.stone, f, 0, 0.3, 0.08);
      for (let b = 0; b < nb; b++) {
        const x = -len / 2 + (b + 0.5) * bw;
        CC.box(bw - 0.7, gf - 1.5, 0.05, lib.pane, f, x, 0.6 + (gf - 1.5) / 2, 0.03, 0);       // shop window
        CC.box(bw - 0.7, 0.5, 0.1, lib.dark, f, x, gf - 0.65, 0.05, 0);
        CC.box(0.5, gf, 0.2, wall, f, x - bw / 2, gf / 2, 0.1);
        for (let k = 0; k < nf; k++) {
          const y = gf + 0.9 + k * fh + 1.0;
          CC.box(bw * 0.48, 2.0, 0.04, r() < 0.08 ? lib.lit : lib.pane, f, x, y, 0.02, 0);
          CC.box(bw * 0.48 + 0.24, 0.1, 0.16, lib.trim, f, x, y - 1.05, 0.08); CC.box(bw * 0.48 + 0.2, 0.16, 0.1, lib.trim, f, x, y + 1.08, 0.05);
          CC.box(bw * 0.48, 0.05, 0.06, lib.trim, f, x, y + 0.05, 0.03, 0);
        }
      }
      CC.box(0.5, gf, 0.2, wall, f, len / 2, gf / 2, 0.1);
      CC.box(len + 0.3, 0.3, 0.3, lib.trim, f, 0, gf + 0.05, 0.15);
      CC.box(len + 0.5, 0.25, 0.5, lib.trim, f, 0, h - 0.6, 0.25);
      for (let x = -len / 2 + 0.3; x < len / 2; x += 0.6) CC.box(0.2, 0.3, 0.3, lib.trim, f, x, h - 0.88, 0.15, 0);
      CC.box(len + 0.3, 0.6, 0.2, wall, f, 0, h - 0.18, 0.05);
    });
    CC.box(w - 0.6, 0.2, d - 0.6, lib.roof, g, 0, h + 0.02, 0);
    return g;
  };

  /* ---- street furniture ---- */
  CC.tree = function (lib, seed, size) {
    const r = CC.rng(seed * 5 + 9), g = new T.Group(), k = size || 1;
    CC.tube([[0, 0, 0], [0.05, 1.2 * k, 0.03], [-0.04, 2.3 * k, -0.02], [0.02, 3.0 * k, 0]], 0.1 * k, lib.bark, g, 1, 7);
    CC.box(1.1, 0.03, 1.1, lib.iron, g, 0, 0.012, 0, 2);
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + r(), l = 0.8 + r() * 0.5; CC.tube([[0, 2.5 * k, 0], [Math.cos(a) * l * 0.6, 3.0 * k, Math.sin(a) * l * 0.6], [Math.cos(a) * l, 3.5 * k, Math.sin(a) * l]], 0.04, lib.bark, g, 1, 5); }
    for (let i = 0; i < 9; i++) {
      const geo = new T.IcosahedronGeometry((0.65 + r() * 0.5) * k, 1), p = geo.attributes.position;
      for (let v = 0; v < p.count; v++) { const n = 0.86 + 0.28 * Math.abs(Math.sin(p.getX(v) * 7.1 + p.getY(v) * 5.3 + p.getZ(v) * 9.7 + i)); p.setXYZ(v, p.getX(v) * n, p.getY(v) * n * 0.85, p.getZ(v) * n); }
      geo.computeVertexNormals();
      const a = r() * 6.28, d = (i ? 0.5 + r() * 0.75 : 0) * k;
      CC.mesh(geo, lib.leaf[i % 3], g, Math.cos(a) * d, (3.5 + r() * 1.2) * k, Math.sin(a) * d, 3);
    }
    return g;
  };
  CC.lamp = function (lib) {
    const g = new T.Group();
    CC.mesh(new T.CylinderGeometry(0.07, 0.11, 6.6, 10), lib.iron, g, 0, 3.3, 0, 1);
    CC.mesh(new T.CylinderGeometry(0.15, 0.18, 0.7, 10), lib.iron, g, 0, 0.35, 0, 1);
    CC.tube([[0, 6.3, 0], [0, 6.75, 0.25], [0, 6.9, 0.9], [0, 6.85, 1.6]], 0.045, lib.iron, g, 1, 6);
    CC.mesh(new T.SphereGeometry(0.26, 12, 8).scale(1, 0.45, 1.5), lib.iron, g, 0, 6.82, 1.75, 1);
    CC.mesh(new T.SphereGeometry(0.2, 12, 8).scale(1, 0.4, 1.4), lib.lampGlass, g, 0, 6.74, 1.75, 0);
    return g;
  };
  CC.hydrant = function (lib) {
    const g = new T.Group(), m = lib.trim;
    CC.mesh(CC.latheGeo([[0, 0], [0.11, 0], [0.11, 0.06], [0.085, 0.08], [0.085, 0.5], [0.1, 0.52], [0.1, 0.56], [0.07, 0.64], [0.03, 0.68], [0, 0.69]], 12), m, g, 0, 0, 0, 3);
    [-1, 1].forEach((s) => CC.cyl(0.045, 0.1, 'x', m, g, s * 0.11, 0.4, 0, 1, 8)); CC.cyl(0.055, 0.1, 'z', m, g, 0, 0.36, 0.11, 1, 8);
    return g;
  };
  // a parked car, facing +x
  CC.parked = function (lib, seed) {
    const r = CC.rng(seed * 3 + 1), g = new T.Group(), paint = lib.carPaint[Math.floor(r() * lib.carPaint.length)];
    const suv = r() < 0.35, top = suv ? 1.62 : 1.42, len = suv ? 4.5 : 4.35, hx = len / 2;
    const s = new T.Shape();
    [[-hx, 0.34], [-hx, 0.78], [-hx + 0.08, 0.9], [suv ? -hx + 0.18 : -hx + 0.5, suv ? 1.02 : 0.96], [suv ? -hx + 0.3 : -1.35, suv ? top - 0.04 : 1.0], [suv ? -hx + 0.55 : -0.8, top], [0.35, top], [1.05, 1.0], [hx - 0.25, 0.88], [hx, 0.7], [hx, 0.34]]
      .forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]));
    const body = new T.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: true, bevelThickness: 0.11, bevelSize: 0.07, bevelSegments: 3 }); body.translate(0, 0, -0.75);
    CC.mesh(body, paint, g, 0, 0, 0, 3);
    const gl = new T.Shape(), gb = suv ? -hx + 0.48 : -1.3;
    [[gb, 1.03], [suv ? -hx + 0.62 : -0.78, top - 0.06], [0.3, top - 0.06], [0.93, 1.03]].forEach((p, i) => i ? gl.lineTo(p[0], p[1]) : gl.moveTo(p[0], p[1]));
    const glass = new T.ExtrudeGeometry(gl, { depth: 1.735, bevelEnabled: false }); glass.translate(0, 0, -0.8675);
    CC.mesh(glass, lib.carGlass, g, 0, 0, 0, 0);
    const wa = Math.atan2(0.7, top - 1.0), ws = CC.box(0.03, Math.hypot(0.7, top - 1.0) - 0.12, 1.42, lib.carGlass, g, 0.7 + Math.cos(wa) * 0.02, (top + 1.0) / 2 + Math.sin(wa) * 0.02, 0, 0); ws.rotation.z = wa;
    CC.box(0.07, top - 1.08, 1.75, paint, g, -0.28, (top + 1.0) / 2, 0, 0);                              // pillar
    if (!suv) { const ra = -Math.atan2(0.55, top - 1.0), rw = CC.box(0.03, Math.hypot(0.55, top - 1.0) - 0.12, 1.38, lib.carGlass, g, -1.075 - Math.cos(ra) * 0.02, (top + 1.0) / 2 + 0.015, 0, 0); rw.rotation.z = ra; }
    else CC.box(0.03, 0.42, 1.36, lib.carGlass, g, -hx + 0.2, top - 0.3, 0, 0).rotation.z = -0.22;
    [[-hx + 0.82, 1], [hx - 0.85, 1]].forEach(([x]) => [-1, 1].forEach((sd) => {
      CC.cyl(0.33, 0.22, 'z', lib.tyre, g, x, 0.33, sd * 0.76, 1, 20); CC.cyl(0.2, 0.03, 'z', lib.chrome, g, x, 0.33, sd * 0.875, 0, 14);
    }));
    [-1, 1].forEach((sd) => { CC.box(0.05, 0.11, 0.3, lib.lampGlass, g, hx + 0.085, 0.72, sd * 0.56, 0); CC.box(0.05, 0.1, 0.3, lib.red, g, -hx - 0.085, 0.8, sd * 0.56, 0); });
    CC.box(0.06, 0.1, 1.5, lib.tyre, g, hx + 0.08, 0.42, 0, 0); CC.box(0.06, 0.1, 1.5, lib.tyre, g, -hx - 0.08, 0.42, 0, 0);
    return g;
  };
})();
