'use strict';
/* Predefined animation controller: phase timeline, camera presets, cutaway toggle, telemetry, and render loop. */
(function () {
  const $ = (s) => document.querySelector(s);
  const view = $('#view'), canvas = $('#gl'), panelBody = $('#stop'), strip = $('#strip'), prog = $('#prog');
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const LIM = { th: [0.18, 2.96], ph: [0.25, 1.56], r: [4.2, 70] };
  const state = CC.state = { xray: 'auto', camKey: 'street', showLabels: true, snap: false };

  let renderer = null, camera = null, demo = null;
  const T = window.THREE;
  const cam = { t: null, r: 21.5, th: 1.08, ph: 1.32 }, goal = { t: null, r: 21.5, th: 1.08, ph: 1.32 };
  let tween = 1, from = null;
  let paused = reduce, curPhase = -1, userOrbited = false;
  let els = {};

  function fail(msg) { $('#nogl').hidden = false; $('#nogl').textContent = msg; }

  function init3D() {
    if (!T) return fail('The 3D library did not load.');
    try {
      renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    } catch (e) {
      renderer = null;
      return fail('This browser could not start WebGL.');
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    CC.small = Math.min(window.innerWidth, window.innerHeight) < 700;
    CC.setupEnv(renderer);
    camera = new T.PerspectiveCamera(38, 1, 0.2, 1600);
    cam.t = new T.Vector3();
    goal.t = new T.Vector3();
    demo = CC.buildDemo();
    resize();
    if (window.ResizeObserver) new ResizeObserver(resize).observe(view);
    else window.addEventListener('resize', resize);
  }

  function resize() {
    if (!renderer) return;
    const w = Math.max(1, view.clientWidth), h = Math.max(1, view.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const wide = window.matchMedia('(min-width: 861px)').matches;
    const shift = wide ? ($('#panel').getBoundingClientRect().right) / 2 : 0;
    const lift = wide ? $('#line').offsetHeight / 2 : 0;
    camera.setViewOffset(w, h, -shift, lift, w, h);
    camera.fov = w / h < 0.9 ? 50 : 38;
    camera.updateProjectionMatrix();
  }

  /* ---------- panel & controls ---------- */
  function buildPanelSkeleton() {
    panelBody.innerHTML =
      '<p class="kicker" id="pkicker"></p>' +
      '<h1 id="ptitle"></h1>' +
      '<div id="pbody"></div>' +
      '<div class="ctl"><span class="ctl-lbl">Girder &amp; bogie view</span><div class="seg" role="group" aria-label="Cutaway mode">' +
        '<button type="button" data-xray="auto">Auto X-Ray</button>' +
        '<button type="button" data-xray="off">Solid</button>' +
        '<button type="button" data-xray="on">Cutaway</button>' +
      '</div></div>' +
      '<div class="ctl"><span class="ctl-lbl">Camera preset</span><div class="seg cols2 navy" role="group" aria-label="Camera preset" id="camBtns"></div></div>' +
      '<div class="meters">' +
        '<div><b id="vcar">60</b><span>speed, km/h</span></div>' +
        '<div><b>750 V</b><span>DC power rail</span></div>' +
        '<div><b class="mono" id="vgrip">Traction</b><span>bogie drive</span></div>' +
        '<div><b class="mono" id="vbrake">Sealed</b><span>doors &amp; PSDs</span></div>' +
        '<div><b class="mono" id="vtraffic">Free flow</b><span>street below</span></div>' +
        '<div><b class="mono" id="vloop">0.0s / 30s</b><span>loop time</span></div>' +
      '</div>' +
      '<p class="hint">Drag to orbit, scroll or pinch to zoom. All motions run on a 30-second predefined loop.</p>';

    const camBtns = $('#camBtns');
    const cams = demo ? demo.cams : {
      street: { label: 'Street & Viaduct' }, follow: { label: 'Follow Skyrail' },
      bogie: { label: 'Bogie & Girder' }, station: { label: 'Station & Doors' }
    };
    camBtns.innerHTML = Object.keys(cams).map((k) => '<button type="button" data-cam="' + k + '">' + cams[k].label + '</button>').join('');

    els = {
      kicker: $('#pkicker'), title: $('#ptitle'), body: $('#pbody'),
      vcar: $('#vcar'), vgrip: $('#vgrip'), vbrake: $('#vbrake'), vtraffic: $('#vtraffic'), vloop: $('#vloop')
    };

    panelBody.addEventListener('click', (e) => {
      const xr = e.target.closest('[data-xray]');
      if (xr) {
        state.xray = xr.dataset.xray;
        syncButtons();
      }
      const cm = e.target.closest('[data-cam]');
      if (cm) {
        setCam(cm.dataset.cam, false);
      }
    });
    syncButtons();
  }

  function syncButtons() {
    panelBody.querySelectorAll('[data-xray]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.xray === state.xray)));
    panelBody.querySelectorAll('[data-cam]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cam === state.camKey)));
  }

  function renderPhase(pi) {
    if (!demo || pi === curPhase) return;
    curPhase = pi;
    const p = demo.phases[pi];
    els.kicker.textContent = p.kicker;
    els.title.textContent = p.title;
    els.body.innerHTML = p.body;
    strip.querySelectorAll('button').forEach((b, i) => {
      b.setAttribute('aria-current', i === pi ? 'step' : 'false');
      b.classList.toggle('done', i < pi);
    });
    $('#next').textContent = pi === demo.phases.length - 1 ? 'Loop: ' + demo.phases[0].short + ' →' : 'Next: ' + demo.phases[pi + 1].short + ' →';
  }

  function buildStrip() {
    const phases = demo ? demo.phases : [];
    strip.innerHTML = '<div class="segm"><ol>' +
      phases.map((p, i) => '<li><button type="button" data-i="' + i + '"><i></i><span>' + p.short + '</span></button></li>').join('') +
      '</ol></div>';
    strip.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-i]');
      if (b) jumpPhase(+b.dataset.i);
    });
  }

  function setCam(key, snap) {
    if (!demo || !demo.cams[key]) return;
    state.camKey = key;
    userOrbited = false;
    syncButtons();
    const c = demo.cams[key];
    goal.t.set(c.t[0], c.t[1], c.t[2]);
    goal.r = c.r * (camera && camera.aspect < 0.9 ? 1.08 : 1);
    goal.th = c.th;
    goal.ph = c.ph;
    if (snap || reduce) {
      cam.t.copy(goal.t); cam.r = goal.r; cam.th = goal.th; cam.ph = goal.ph;
      tween = 1;
    } else {
      from = { t: cam.t.clone(), r: cam.r, th: cam.th, ph: cam.ph };
      tween = 0;
    }
  }

  function jumpPhase(i) {
    if (!demo) return;
    const n = demo.phases.length;
    const idx = ((i % n) + n) % n;
    demo.setTime(demo.phases[idx].t0 + 0.05);
    state.snap = true;
    renderPhase(idx);
    if (!userOrbited && state.camKey !== 'follow') {
      setCam(demo.phases[idx].cam, false);
    }
  }

  /* ---------- UI bindings ---------- */
  function togglePause() {
    paused = !paused;
    $('#pause').textContent = paused ? 'Play' : 'Pause';
    $('#pause').setAttribute('aria-pressed', String(paused));
  }
  $('#pause').addEventListener('click', togglePause);
  if (paused) { $('#pause').textContent = 'Play'; $('#pause').setAttribute('aria-pressed', 'true'); }

  $('#labelsBtn').addEventListener('click', () => {
    state.showLabels = !state.showLabels;
    $('#labelsBtn').setAttribute('aria-pressed', String(state.showLabels));
    if (!state.showLabels) CC.labels.forEach((L) => { L.el.style.display = 'none'; });
  });

  $('#reset').addEventListener('click', () => setCam(state.camKey, false));
  $('#prev').addEventListener('click', () => jumpPhase(curPhase - 1));
  $('#next').addEventListener('click', () => jumpPhase(curPhase + 1));
  $('#restart').addEventListener('click', () => {
    jumpPhase(0);
    if (paused) togglePause();
  });

  window.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input,textarea,select')) return;
    if (e.key === 'ArrowRight') jumpPhase(curPhase + 1);
    if (e.key === 'ArrowLeft') jumpPhase(curPhase - 1);
    if (e.key === ' ') { e.preventDefault(); togglePause(); }
  });

  /* ---------- orbit ---------- */
  const ptrs = new Map(); let pinch = 0;
  function userMoved() {
    userOrbited = true;
    if (tween < 1) tween = 1;
    goal.r = cam.r; goal.th = cam.th; goal.ph = cam.ph; goal.t.copy(cam.t);
  }
  function clampCam() {
    cam.th = CC.clamp(cam.th, LIM.th[0], LIM.th[1]);
    cam.ph = CC.clamp(cam.ph, LIM.ph[0], LIM.ph[1]);
    cam.r = CC.clamp(cam.r, LIM.r[0], LIM.r[1]);
  }
  canvas.addEventListener('pointerdown', (e) => {
    ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* ok */ }
    canvas.classList.add('drag');
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1];
    p[0] = e.clientX; p[1] = e.clientY;
    if (ptrs.size === 1) { userMoved(); cam.th += dx * 0.006; cam.ph -= dy * 0.005; clampCam(); }
    else if (ptrs.size === 2) {
      const a = Array.from(ptrs.values()), d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]);
      if (pinch) { userMoved(); cam.r *= pinch / d; clampCam(); }
      pinch = d;
    }
  });
  const up = (e) => { ptrs.delete(e.pointerId); pinch = 0; if (!ptrs.size) canvas.classList.remove('drag'); };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    userMoved();
    cam.r *= Math.exp(e.deltaY * 0.0012);
    clampCam();
  }, { passive: false });

  /* ---------- render loop ---------- */
  const v3 = T ? new T.Vector3() : null;
  let last = performance.now(), hud = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!renderer || !demo) return;

    demo.update(paused ? 0 : dt, state);
    state.snap = false;

    // Follow Skyrail camera smoothly tracks along the elevated guideway without jumping at loop wrap
    if (state.camKey === 'follow') {
      const cx = demo.carX;
      const tx = cx * CC.smooth(-45, -24, cx) * (1 - CC.smooth(24, 45, cx));
      goal.t.set(tx, 6.4, 0);
      if (tween >= 1) cam.t.lerp(goal.t, Math.min(1, 6 * dt));
    }

    if (tween < 1) {
      tween = Math.min(1, tween + dt / 1.25);
      const k = tween * tween * (3 - 2 * tween);
      cam.t.lerpVectors(from.t, goal.t, k);
      cam.r = CC.lerp(from.r, goal.r, k);
      cam.ph = CC.lerp(from.ph, goal.ph, k);
      cam.th = CC.lerp(from.th, goal.th, k);
    }

    const sp = Math.sin(cam.ph);
    camera.position.set(
      cam.t.x + cam.r * sp * Math.cos(cam.th),
      cam.t.y + cam.r * Math.cos(cam.ph),
      cam.t.z + cam.r * sp * Math.sin(cam.th)
    );
    camera.lookAt(cam.t);
    renderer.render(demo.scene, camera);

    // Update 3D callout labels
    const w = view.clientWidth, h = view.clientHeight;
    for (let i = 0; i < CC.labels.length; i++) {
      const L = CC.labels[i];
      if (!L.on || !state.showLabels) { L.el.style.display = 'none'; continue; }
      L.a.getWorldPosition(v3);
      v3.project(camera);
      const ok = v3.z < 1 && v3.z > -1 && Math.abs(v3.x) < 1.04 && Math.abs(v3.y) < 1.04;
      L.el.style.display = ok ? 'block' : 'none';
      if (ok) L.el.style.transform = 'translate(' + ((v3.x * 0.5 + 0.5) * w).toFixed(1) + 'px,' + ((-v3.y * 0.5 + 0.5) * h).toFixed(1) + 'px)';
    }

    // Update panel phase, progress bar, and live telemetry
    hud += dt;
    if (hud > 0.08) {
      hud = 0;
      const tel = demo.getTelemetry();
      renderPhase(tel.phase);
      prog.style.width = (tel.progress * 100).toFixed(1) + '%';
      const speedKmh = typeof tel.speedKmh === 'number' ? tel.speedKmh : (typeof tel.carMph === 'number' ? tel.carMph * 1.609 : 0);
      els.vcar.textContent = speedKmh.toFixed(0);
      els.vgrip.textContent = tel.bogieLabel || tel.gripLabel || '—';
      els.vbrake.textContent = tel.doorLabel || tel.brakeLabel || '—';
      els.vtraffic.textContent = tel.trafficLabel || '—';
      els.vloop.textContent = demo.time.toFixed(1) + 's / ' + demo.loopLength.toFixed(0) + 's';
    }
  }

  /* ---------- start ---------- */
  init3D();
  buildStrip();
  buildPanelSkeleton();
  if (demo) {
    const hashIdx = demo.phases.findIndex((p) => '#' + p.id === location.hash);
    if (hashIdx >= 0) {
      demo.setTime(demo.phases[hashIdx].t0 + 1.0);
      setCam(demo.phases[hashIdx].cam, true);
    } else {
      setCam('street', true);
    }
    renderPhase(demo.getPhaseIndex());
    state.snap = true;
  }
  CC.demo = demo;
  requestAnimationFrame(frame);
})();
