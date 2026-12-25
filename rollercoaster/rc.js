// Rollercoaster: draw a track with balls, press Go, ride it.
// World units are meters. The track is one closed curve through the balls (nodes).
// Node 0 -> 1 is the station, the last node -> 0 is the brake run.
(function () {
  'use strict';
  var T = THREE, D2R = Math.PI / 180, G = 9.81;
  var AREA = 120, CEIL = 45, MINY = 1.5, STEP = 0.5;        // build area half size, max height, lowest track, sample spacing
  var CARL = 1.7, RAIL = 0.55;                                // car pitch, half gauge
  var RIDEFOV = 100;                                          // wide, like an action camera: this is most of the feeling of speed
  var SMOOTH = 3;                                             // meters of track averaged on each side
  var MU = 0.012, CD = 0.0011, LIFTV = 6, STATV = 3.5, BRAKEV = 4.5;
  var KEY = 'rollercoaster_design';
  function liftV() { return design.liftV || LIFTV; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function $(id) { return document.getElementById(id); }

  // ---------- design ----------
  var design = null, sel = -1, undo = [];
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function valid(d) { return d && d.app === 'rollercoaster' && Array.isArray(d.nodes) && d.nodes.length >= 4 && d.nodes.every(function (n) { return Array.isArray(n.p) && n.p.length === 3 && n.p.every(isFinite); }); }
  function tidy(d) {
    d.app = 'rollercoaster'; d.v = 1; d.name = String(d.name || 'My coaster').slice(0, 40);
    if (!THEMES[d.theme]) d.theme = 'meadow';
    d.color = /^#[0-9a-f]{6}$/i.test(d.color) ? d.color : '#e03131';
    d.train = d.train || {}; d.train.cars = clamp(Math.round(d.train.cars || 4), 1, 12);
    d.train.color = /^#[0-9a-f]{6}$/i.test(d.train.color) ? d.train.color : '#1c7ed6';
    if (d.liftV) d.liftV = clamp(+d.liftV || LIFTV, 2, 10);
    if (d.lean) d.lean = clamp(+d.lean || 1, 0.3, 4);
    d.nodes.forEach(function (n, i) {
      n.p[0] = clamp(+n.p[0], -AREA, AREA); n.p[1] = clamp(+n.p[1], MINY, CEIL); n.p[2] = clamp(+n.p[2], -AREA, AREA);
      if (i < 2 || !n.lift) delete n.lift; if (i < 2 || !n.loop) delete n.loop; else n.loop = clamp(+n.loop || 7, 4, 12);
    });
    d.nodes[1].p[1] = d.nodes[0].p[1];
    return d;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(design)); } catch (e) {} }
  function pushUndo() { undo.push(JSON.stringify(design)); if (undo.length > 60) undo.shift(); $('b-undo').disabled = false; }
  function load(d, keepView) {
    if (!valid(d)) return false;
    stop(true); parkF = 0; design = tidy(clone(d)); sel = -1; applyTheme(); rebuild(); if (!keepView) frame(); save(); return true;
  }

  // ---------- three.js scene ----------
  var canvas = $('view');
  var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  var scene = new T.Scene(), camera = new T.PerspectiveCamera(45, 1, 0.3, 1200);
  var hemi = new T.HemisphereLight(0xffffff, 0x8899aa, 0.62); scene.add(hemi);
  var sun = new T.DirectionalLight(0xffffff, 0.7); sun.position.set(80, 140, 60); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -150; sc.right = 150; sc.top = 150; sc.bottom = -150; sc.near = 10; sc.far = 400; sun.shadow.bias = -0.0008;
  scene.add(sun);
  function mat(c, o) { var m = new T.MeshLambertMaterial({ color: c }); if (o) for (var k in o) m[k] = o[k]; return m; }

  var THEMES = {
    meadow: { icon: '🌳', sky: 0xbfe3ff, ground: 0x7ccf6b, edge: 0x69bd58, leaf: [0x2f9e44, 0x40c057, 0x51cf66], trunk: 0x8a5a2b, tree: 'round' },
    forest: { icon: '🌲', sky: 0x9fd0ff, ground: 0xd2b48a, edge: 0x5f9a55, leaf: [0x1f6f43, 0x2b8a57, 0x237a4b], trunk: 0x6b4a2a, tree: 'tall' },
    snow:   { icon: '⛄', sky: 0xd6ebfa, ground: 0xf3f7fb, edge: 0xe1eaf2, leaf: [0x1f6f43, 0x2b8a57, 0x237a4b], trunk: 0x6b4a2a, tree: 'pine', peaks: true },
    desert: { icon: '🌵', sky: 0xffe2ad, ground: 0xe8c98a, edge: 0xdcb974, leaf: [0x4c9a4a, 0x5aa85a, 0x3f8f45], trunk: 0x4c9a4a, tree: 'cactus' }
  };
  var ground = new T.Mesh(new T.PlaneGeometry(1400, 1400), mat(0x7ccf6b)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  var pad = new T.Mesh(new T.PlaneGeometry(AREA * 2 + 8, AREA * 2 + 8), mat(0x69bd58)); pad.rotation.x = -Math.PI / 2; pad.position.y = 0.02; pad.receiveShadow = true; scene.add(pad);
  (function () {
    // speckles on the ground: without them the floor gives no feeling of speed
    var cv = document.createElement('canvas'), n = 256, g, rnd = seeded(11), i; cv.width = cv.height = n; g = cv.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, n, n);
    for (i = 0; i < 900; i++) { var sh = 205 + Math.floor(rnd() * 40); g.fillStyle = 'rgb(' + sh + ',' + sh + ',' + sh + ')'; var r = 2 + rnd() * 9; g.beginPath(); g.ellipse(rnd() * n, rnd() * n, r, r * (0.5 + rnd() * 0.5), rnd() * 3, 0, 7); g.fill(); }
    for (i = 0; i < 260; i++) { g.fillStyle = 'rgba(90,70,50,' + (0.25 + rnd() * 0.3) + ')'; g.fillRect(rnd() * n, rnd() * n, 1.5 + rnd() * 2.5, 1.5 + rnd() * 2.5); }
    [pad, ground].forEach(function (m, k) { var tx = new T.CanvasTexture(cv); tx.wrapS = tx.wrapT = T.RepeatWrapping; var sz = k ? 1400 : AREA * 2 + 8; tx.repeat.set(sz / 14, sz / 14); tx.anisotropy = 4; m.material.map = tx; m.material.needsUpdate = true; });
  })();
  var river = new T.Mesh(new T.PlaneGeometry(1400, 1), mat(0x3688d4)); river.rotation.x = -Math.PI / 2; river.position.y = 0.06; scene.add(river);
  var bankA = new T.Mesh(new T.PlaneGeometry(1400, 1), mat(0xb9c4ce)); bankA.rotation.x = -Math.PI / 2; bankA.position.y = 0.04; scene.add(bankA);
  var peaks = new T.Group(); scene.add(peaks);
  (function () {
    var rnd = seeded(7), i, a, r, h, m, cap;
    for (i = 0; i < 16; i++) {
      a = i / 16 * Math.PI * 2 + rnd() * 0.25; r = 430 + rnd() * 120; h = 90 + rnd() * 110;
      m = new T.Mesh(new T.ConeGeometry(h * 0.95, h, 7), mat(0x9fb3c8)); m.position.set(Math.cos(a) * r, h / 2 - 2, Math.sin(a) * r); m.rotation.y = rnd() * 3;
      cap = new T.Mesh(new T.ConeGeometry(h * 0.42, h * 0.44, 7), mat(0xffffff)); cap.position.y = h * 0.285; m.add(cap); peaks.add(m);
    }
  })();
  function seeded(s) { return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  // trees: fixed spots, hidden where the track, the river or the station is
  var NT = 700, spots = [], trunks = null, leaves = null, treeKind = '';
  (function () { var rnd = seeded(42), i; for (i = 0; i < NT; i++) spots.push({ x: (rnd() * 2 - 1) * (AREA + 60), z: (rnd() * 2 - 1) * (AREA + 60), s: 0.7 + rnd() * 0.9, c: Math.floor(rnd() * 3), r: rnd() * 6.3 }); })();
  function makeTrees(th) {
    if (trunks) { scene.remove(trunks); scene.remove(leaves); trunks.geometry.dispose(); leaves.geometry.dispose(); }
    var tg, lg;
    if (th.tree === 'tall') { tg = new T.CylinderGeometry(0.32, 0.45, 12, 6); tg.translate(0, 6, 0); lg = new T.ConeGeometry(2.7, 13, 8); lg.translate(0, 14.5, 0); }
    else if (th.tree === 'pine') { tg = new T.CylinderGeometry(0.35, 0.45, 2.4, 6); tg.translate(0, 1.2, 0); lg = new T.ConeGeometry(2.6, 9, 8); lg.translate(0, 6.2, 0); }
    else if (th.tree === 'cactus') { tg = new T.CylinderGeometry(0.5, 0.55, 4.4, 8); tg.translate(0, 2.2, 0); lg = new T.SphereGeometry(0.75, 8, 6); lg.scale(2.6, 0.75, 0.75); lg.translate(0, 2.6, 0); }
    else { tg = new T.CylinderGeometry(0.4, 0.5, 3, 6); tg.translate(0, 1.5, 0); lg = new T.SphereGeometry(2.6, 9, 7); lg.translate(0, 4.6, 0); }
    trunks = new T.InstancedMesh(tg, mat(th.trunk), NT); leaves = new T.InstancedMesh(lg, mat(0xffffff), NT);
    trunks.castShadow = leaves.castShadow = true; var c = new T.Color();
    spots.forEach(function (s, i) { leaves.setColorAt(i, c.setHex(th.leaf[s.c])); });
    scene.add(trunks); scene.add(leaves); treeKind = th.tree;
  }
  var station = new T.Group(); scene.add(station);
  (function () {
    var deck = new T.Mesh(new T.BoxGeometry(3.4, 1, 1), mat(0xced4da)); deck.name = 'deck'; deck.receiveShadow = true; station.add(deck);
    var roof = new T.Mesh(new T.BoxGeometry(7.4, 0.35, 1), mat(0xc92a2a)); roof.name = 'roof'; roof.castShadow = true; station.add(roof);
    for (var i = 0; i < 4; i++) { var p = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 1, 6), mat(0x5c6770)); p.name = 'post' + i; station.add(p); }
  })();
  var statues = new T.Group(); scene.add(statues);

  function applyTheme() {
    var th = THEMES[design.theme];
    scene.background = new T.Color(th.sky); scene.fog = new T.Fog(th.sky, 260, 900);
    ground.material.color.setHex(th.edge); pad.material.color.setHex(th.ground); peaks.visible = !!th.peaks;
    if (treeKind !== th.tree) makeTrees(th); else { var c = new T.Color(); spots.forEach(function (s, i) { leaves.setColorAt(i, c.setHex(th.leaf[s.c])); }); leaves.instanceColor.needsUpdate = true; trunks.material.color.setHex(th.trunk); }
    var r = design.river; river.visible = bankA.visible = !!r;
    if (r) { river.scale.y = r.w; river.position.z = r.z; bankA.scale.y = r.w + 3; bankA.position.z = r.z; }
    $('b-land').firstElementChild.textContent = th.icon;
    station.getObjectByName('roof').material.color.setHex(design.theme === 'snow' ? 0x1971c2 : 0xc92a2a);
  }

  // ---------- the track ----------
  // samples along the curve; all arrays have the same length N
  var trk = { N: 0, L: 1, P: [], Tn: [], U: [], S: [], s: [], kind: [], node: [], v: [], stall: -1, maxV: 0, maxY: 0, sStop: 0 };
  var trackMesh = null, ties = null, posts = null, handles = [], pole = null;
  var railMat = new T.MeshPhongMaterial({ vertexColors: true, shininess: 60 });
  var tieGeo = new T.BoxGeometry(RAIL * 2, 0.07, 0.14), postGeo = new T.CylinderGeometry(0.22, 0.22, 1, 8); postGeo.translate(0, 0.5, 0);
  var ballGeo = new T.SphereGeometry(1, 16, 12);
  var Y = new T.Vector3(0, 1, 0), tv = new T.Vector3(), tv2 = new T.Vector3(), tv3 = new T.Vector3();

  function expand() {
    // turn the nodes into curve points; a loop node becomes a ring of points
    var n = design.nodes, pts = [], i, k, fl = 0;
    for (i = 2; i < n.length; i++) if (n[i].lift) { fl = i; break; }      // wheels push the train from the station to the first lift
    for (i = 0; i < n.length; i++) {
      var a = n[i], P = new T.Vector3(a.p[0], a.p[1], a.p[2]);
      if (!a.loop) { pts.push({ p: P, node: i, kind: i === 0 ? 'station' : i === n.length - 1 ? 'brake' : a.lift ? 'lift' : i < fl ? 'drive' : 'run' }); continue; }
      var pr = n[(i + n.length - 1) % n.length].p, nx = n[(i + 1) % n.length].p, r = a.loop;
      var d = new T.Vector3(nx[0] - pr[0], 0, nx[2] - pr[2]); if (d.lengthSq() < 0.01) d.set(1, 0, 0); d.normalize();
      var side = new T.Vector3(d.z, 0, -d.x), C = P.clone().addScaledVector(Y, r);
      pts.push({ p: P.clone().addScaledVector(d, -r * 1.5).addScaledVector(side, -2.0), node: i, kind: 'run' });
      for (k = 0; k <= 8; k++) {
        var th = k / 8 * Math.PI * 2, q = P.clone().addScaledVector(d, r * Math.sin(th)).addScaledVector(Y, r * (1 - Math.cos(th))).addScaledVector(side, (k / 8 - 0.5) * 3.2);
        pts.push({ p: q, node: i, kind: k < 8 ? 'loop' : (i === n.length - 1 ? 'brake' : 'run'), C: C, side: side });
      }
      pts.push({ p: P.clone().addScaledVector(d, r * 1.5).addScaledVector(side, 2.0), node: i, kind: i === n.length - 1 ? 'brake' : 'run' });
      pts[pts.length - 11].kind = 'run';
    }
    return pts;
  }

  function rebuild() {
    var pts = expand(), m = pts.length, i, j, f;
    var curve = new T.CatmullRomCurve3(pts.map(function (q) { return q.p; }), true, 'centripetal');
    var P = [], kind = [], node = [], ref = [], stopP = new T.Vector3();
    for (j = 0; j < m; j++) {
      var len = pts[j].p.distanceTo(pts[(j + 1) % m].p), sub = Math.max(2, Math.ceil(len * 1.08 / STEP));
      for (f = 0; f < sub; f++) {
        var p = curve.getPoint((j + f / sub) / m); if (p.y < 0.9) p.y = 0.9;
        P.push(p); kind.push(pts[j].kind); node.push(pts[j].node); ref.push(pts[j].kind === 'loop' ? pts[j] : null);
        if (j === 0 && f === Math.floor(sub * 0.8)) stopP = p.clone();
      }
    }
    // Even spacing, then a few rounds of averaging. The curve through the balls changes its bend suddenly at
    // every ball; averaging turns that into a gentle lead-in, so the ride does not jerk.
    var raw = P, rk = kind, rn = node, rr = ref, acc = [0], n0 = raw.length;
    for (i = 1; i <= n0; i++) acc.push(acc[i - 1] + raw[i % n0].distanceTo(raw[i - 1]));
    var N = Math.max(40, Math.round(acc[n0] / STEP)), W = Math.round(SMOOTH / STEP); P = []; kind = []; node = []; ref = [];
    for (i = 0, j = 0; i < N; i++) {
      var d = i / N * acc[n0]; while (acc[j + 1] < d) j++;
      P.push(raw[j].clone().lerp(raw[(j + 1) % n0], (d - acc[j]) / ((acc[j + 1] - acc[j]) || 1))); kind.push(rk[j]); node.push(rn[j]); ref.push(rr[j]);
    }
    for (var round = 0; round < 3; round++) {
      var Q = [], sx = 0, sy = 0, sz = 0, w = 2 * W + 1;
      for (j = -W; j <= W; j++) { var q = P[(j + N) % N]; sx += q.x; sy += q.y; sz += q.z; }
      for (i = 0; i < N; i++) {
        Q.push(new T.Vector3(sx / w, Math.max(0.9, sy / w), sz / w));
        var o = P[(i - W + N) % N], a2 = P[(i + W + 1) % N]; sx += a2.x - o.x; sy += a2.y - o.y; sz += a2.z - o.z;
      }
      P = Q;
    }
    var bestD = 1e9; trk.stopI = 0;
    for (i = 0; i < N; i++) if (kind[i] === 'station') { var dd0 = P[i].distanceToSquared(stopP); if (dd0 < bestD) { bestD = dd0; trk.stopI = i; } }
    var s = [0], Tn = [], U0 = [], U = [], S = [], v = [], bank = [];
    for (i = 1; i < N; i++) s.push(s[i - 1] + P[i].distanceTo(P[i - 1]));
    var L = s[N - 1] + P[0].distanceTo(P[N - 1]);
    for (i = 0; i < N; i++) Tn.push(P[(i + 1) % N].clone().sub(P[(i + N - 1) % N]).normalize());
    for (i = 0; i < N; i++) {
      var u = new T.Vector3();
      if (ref[i]) { u.copy(ref[i].C).sub(P[i]); u.addScaledVector(ref[i].side, -u.dot(ref[i].side)); } else u.copy(Y);
      u.addScaledVector(Tn[i], -u.dot(Tn[i]));
      if (u.lengthSq() < 0.01) u.copy(i ? U0[i - 1] : Y); u.normalize(); U0.push(u);
    }
    // a quick run to learn the speed everywhere (and where the train would stop)
    var vv = STATV, stall = -1, maxV = 0, maxY = 0, yb = [], span = Math.max(1, Math.round(design.train.cars * CARL / STEP)), ys = 0;
    for (j = 0; j < span; j++) ys += P[(N - j) % N].y;                 // the train's middle height: mean over its length
    for (i = 0; i < N; i++) { yb.push(ys / span); ys += P[(i + 1) % N].y - P[(i + 1 - span + N) % N].y; }
    for (i = 0; i < N; i++) {
      var q0 = P[i], q1 = P[(i + 1) % N], ds = q0.distanceTo(q1), k = kind[i], km = kind[(i - (span >> 1) + N) % N];
      if (k === 'run' && (km === 'lift' || km === 'drive')) k = km;      // still pushed while the middle of the train is on the wheels
      if (k === 'station') vv = STATV;
      else if (k === 'lift') vv = Math.max(vv, liftV());
      if (k !== 'station') {
        var e = vv * vv - 2 * G * (yb[(i + 1) % N] - yb[i]) - 2 * (MU * G + CD * vv * vv) * ds;
        if (k === 'lift') e = Math.max(e, liftV() * liftV());
        if (k === 'drive') e = Math.max(e, STATV * STATV);
        if (k === 'brake') e = Math.max(Math.min(e, Math.max(BRAKEV * BRAKEV, vv * vv - 2 * 9 * ds)), 4);
        if (e < 0.3) { if (stall < 0) stall = i; e = 4; }
        vv = Math.sqrt(e);
      }
      v.push(vv); if (stall < 0 && vv > maxV) maxV = vv; if (q0.y > maxY) maxY = q0.y;
    }
    // lean into the turns (design.lean: 1 = just enough for the speed, more = steeper, like the tight family coasters)
    var lean = design.lean || 0.9;
    for (i = 0; i < N; i++) {
      var a = Tn[(i + 2) % N], b = Tn[(i + N - 2) % N], dd = s[(i + 2) % N] - s[(i + N - 2) % N]; if (dd < 0) dd += L;
      tv.copy(a).sub(b).divideScalar(dd || 1); tv2.crossVectors(Tn[i], U0[i]);
      var sp = Math.min(v[i], 22), th = Math.atan(lean * sp * sp * tv.dot(tv2) / G);
      bank.push(kind[i] === 'station' || kind[i] === 'loop' ? 0 : clamp(th, -1.48, 1.48));
    }
    for (var pass = 0; pass < 3; pass++) { var nb = []; for (i = 0; i < N; i++) { var sum = 0; for (j = -5; j <= 5; j++) sum += bank[(i + j + N) % N]; nb.push(sum / 11); } bank = nb; }
    for (i = 0; i < N; i++) {
      tv2.crossVectors(Tn[i], U0[i]);
      var up = U0[i].clone().multiplyScalar(Math.cos(bank[i])).addScaledVector(tv2, Math.sin(bank[i])).normalize();
      U.push(up); S.push(new T.Vector3().crossVectors(Tn[i], up).normalize());
    }
    trk.N = N; trk.L = L; trk.P = P; trk.Tn = Tn; trk.U = U; trk.S = S; trk.s = s; trk.kind = kind; trk.node = node; trk.v = v;
    trk.stall = stall; trk.maxV = maxV; trk.maxY = maxY; trk.sStop = s[trk.stopI || 0];
    poseStation(); buildMesh(); buildSupports(); buildHandles(); placeScenery(); buildLodge();
    if (!running) { run.s = wrap(trk.sStop + parkF * trk.L); run.v = parkF ? profV(run.s) : 0; }
    showStats(); pose(1);
  }

  var KCOL = { run: null, lift: new T.Color(0xf08c00), brake: new T.Color(0xc92a2a), station: new T.Color(0x868e96), drive: new T.Color(0x868e96), loop: null };
  function buildMesh() {
    var N = trk.N, SIDES = 6, tubes = [[-RAIL, 0, 0.1, 0], [RAIL, 0, 0.1, 0], [0, -0.42, 0.2, 1]];
    var pos = new Float32Array(N * SIDES * 3 * 3), nor = new Float32Array(pos.length), col = new Float32Array(pos.length), idx = [], o = 0, base;
    var main = new T.Color(design.color), spine = main.clone().multiplyScalar(0.72), c;
    tubes.forEach(function (tb, t) {
      base = o / 3;
      for (var i = 0; i < N; i++) {
        var P = trk.P[i], S = trk.S[i], U = trk.U[i];
        c = tb[3] ? (KCOL[trk.kind[i]] || spine) : main;
        for (var j = 0; j < SIDES; j++) {
          var a = j / SIDES * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a);
          var nx = S.x * cs + U.x * sn, ny = S.y * cs + U.y * sn, nz = S.z * cs + U.z * sn;
          pos[o] = P.x + S.x * tb[0] + U.x * tb[1] + nx * tb[2]; pos[o + 1] = P.y + S.y * tb[0] + U.y * tb[1] + ny * tb[2]; pos[o + 2] = P.z + S.z * tb[0] + U.z * tb[1] + nz * tb[2];
          nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz; col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b; o += 3;
        }
        var i2 = (i + 1) % N;
        for (j = 0; j < SIDES; j++) { var j2 = (j + 1) % SIDES, A = base + i * SIDES + j, B = base + i * SIDES + j2, C = base + i2 * SIDES + j, D = base + i2 * SIDES + j2; idx.push(A, C, B, B, C, D); }
      }
    });
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(idx);
    if (trackMesh) { trackMesh.geometry.dispose(); trackMesh.geometry = g; } else { trackMesh = new T.Mesh(g, railMat); trackMesh.castShadow = true; trackMesh.frustumCulled = false; scene.add(trackMesh); }
    // cross ties
    var every = Math.max(1, Math.round(1.0 / STEP)), cnt = Math.ceil(N / every), mx = new T.Matrix4();
    if (!ties || ties.count < cnt || ties.instanceMatrix.count < cnt) { if (ties) scene.remove(ties); ties = new T.InstancedMesh(tieGeo, mat(0x495057), Math.max(cnt + 400, 1200)); ties.frustumCulled = false; scene.add(ties); }
    ties.count = cnt;
    for (var i = 0, t = 0; i < N; i += every, t++) {
      mx.makeBasis(trk.S[i], trk.U[i], trk.Tn[i]); tv.copy(trk.P[i]).addScaledVector(trk.U[i], -0.2); mx.setPosition(tv); ties.setMatrixAt(t, mx);
    }
    ties.instanceMatrix.needsUpdate = true;
  }

  function buildSupports() {
    var N = trk.N, every = Math.round(7 / STEP), list = [], i, j;
    var a0 = design.nodes[0].p, a1 = design.nodes[1].p, ax = a1[0] - a0[0], az = a1[2] - a0[2], al = ax * ax + az * az || 1;
    for (i = Math.floor(every / 2); i < N; i += every) {
      var P = trk.P[i]; if (trk.U[i].y < 0.05 || P.y < 1.4) continue;
      var clear = true, f = clamp(((P.x - a0[0]) * ax + (P.z - a0[2]) * az) / al, 0, 1);
      if (P.y > a0[1] + 2 && (Math.hypot(P.x - a0[0] - ax * f, P.z - a0[2] - az * f) < 5.5 || inLodge(P.x, P.z, 0.5))) continue;      // not through the station roof
      for (j = 0; j < N; j += 3) { var Q = trk.P[j]; if (Q.y < P.y - 1.2 && (Q.x - P.x) * (Q.x - P.x) + (Q.z - P.z) * (Q.z - P.z) < 2.2) { clear = false; break; } }
      if (clear) list.push(i);
    }
    if (!posts || posts.instanceMatrix.count < list.length) { if (posts) scene.remove(posts); posts = new T.InstancedMesh(postGeo, mat(0xadb5bd), Math.max(list.length + 80, 240)); posts.castShadow = true; posts.frustumCulled = false; scene.add(posts); }
    posts.count = list.length; var mx = new T.Matrix4();
    list.forEach(function (i, t) { var P = trk.P[i]; mx.makeScale(1, Math.max(0.1, P.y - 0.5), 1); mx.setPosition(P.x, 0, P.z); posts.setMatrixAt(t, mx); });
    posts.instanceMatrix.needsUpdate = true;
  }

  var hMat = { n: new T.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, opacity: 0.95 }), st: new T.MeshBasicMaterial({ color: 0x74c0fc, depthTest: false, transparent: true, opacity: 0.95 }),
    lift: new T.MeshBasicMaterial({ color: 0xffa94d, depthTest: false, transparent: true, opacity: 0.95 }), sel: new T.MeshBasicMaterial({ color: 0xfa5252, depthTest: false, transparent: true }) };
  var rim = new T.MeshBasicMaterial({ color: 0x263238, depthTest: false, side: T.BackSide, transparent: true });
  function buildHandles() {
    var n = design.nodes;
    while (handles.length < n.length) { var h = new T.Mesh(ballGeo, hMat.n); h.renderOrder = 10; var r = new T.Mesh(ballGeo, rim); r.scale.setScalar(1.22); r.renderOrder = 9; h.add(r); scene.add(h); handles.push(h); }
    handles.forEach(function (h, i) {
      h.visible = i < n.length && !running && view === 'watch'; if (i >= n.length) return;
      h.position.set(n[i].p[0], n[i].p[1], n[i].p[2]);
      h.material = i === sel ? hMat.sel : i < 2 ? hMat.st : n[i].lift ? hMat.lift : hMat.n;
    });
    if (!pole) { pole = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 1, 6), new T.MeshBasicMaterial({ color: 0xfa5252, transparent: true, opacity: 0.6 })); pole.geometry.translate(0, 0.5, 0); scene.add(pole); }
    pole.visible = sel >= 0 && !running && view === 'watch'; if (pole.visible) { pole.position.set(n[sel].p[0], 0, n[sel].p[2]); pole.scale.y = n[sel].p[1]; }
    var a = sel >= 2 ? n[sel] : null;
    $('b-lift').disabled = !a || !!a.loop; $('b-loop').disabled = !a || !!a.lift; $('b-del').disabled = !a || n.length <= 4;
    $('b-lift').classList.toggle('on', !!(a && a.lift)); $('b-loop').classList.toggle('on', !!(a && a.loop));
  }

  // the station: a deck beside the track and a roof on posts, or (design.building) a lodge the track runs through
  var st = { len: 10, y: 2, cx: 0, cz: 0, cos: 1, sin: 0 }, LX0 = -6, LX1 = 9, lodgeWalls = null, lodgeRoof = null, lodgeFloor = null, dummy = new T.Object3D();
  function poseStation() {
    var a = design.nodes[0].p, b = design.nodes[1].p, dx = b[0] - a[0], dz = b[2] - a[2], len = Math.max(6, Math.hypot(dx, dz)), y = a[1], th = Math.atan2(dx, dz), on = !!design.building;
    st.len = len; st.y = y; st.cx = (a[0] + b[0]) / 2; st.cz = (a[2] + b[2]) / 2; st.cos = Math.cos(th); st.sin = Math.sin(th);
    station.position.set(st.cx, 0, st.cz); station.rotation.y = th;
    var deck = station.getObjectByName('deck'), roof = station.getObjectByName('roof');
    deck.scale.set(1, Math.max(0.3, y - 0.25), len + (on ? 3 : 0)); deck.position.set(2.6, Math.max(0.3, y - 0.25) / 2, 0);
    roof.scale.set(1, 1, len + 1); roof.position.set(1.2, y + 4.2, 0); roof.visible = !on;
    for (var i = 0; i < 4; i++) { var p = station.getObjectByName('post' + i); p.visible = !on; p.scale.y = y + 4.2; p.position.set(i < 2 ? -2.2 : 4.6, (y + 4.2) / 2, (i % 2 ? 1 : -1) * len / 2); }
  }
  function lodgeX(x, z) { return (x - st.cx) * st.cos - (z - st.cz) * st.sin; }
  function lodgeZ(x, z) { return (x - st.cx) * st.sin + (z - st.cz) * st.cos; }
  function inLodge(x, z, m) { if (!design.building) return false; var lx = lodgeX(x, z); return lx > LX0 - m && lx < LX1 + m && Math.abs(lodgeZ(x, z)) < st.len / 2 + 2 + m; }
  function buildLodge() {
    var on = !!design.building;
    if (lodgeWalls) lodgeWalls.visible = lodgeRoof.visible = lodgeFloor.visible = on;
    if (!on) return;
    if (!lodgeWalls) {
      lodgeWalls = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat(0xffffff), 3200); lodgeRoof = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat(0x4a4f57), 2200);
      lodgeWalls.castShadow = lodgeRoof.castShadow = true; lodgeWalls.frustumCulled = lodgeRoof.frustumCulled = false;
      lodgeFloor = new T.Mesh(new T.BoxGeometry(1, 0.12, 1), mat(0x9aa5b1)); lodgeFloor.receiveShadow = true;
      station.add(lodgeWalls); station.add(lodgeRoof); station.add(lodgeFloor);
      var cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; var g = cv.getContext('2d');
      g.fillStyle = '#17324d'; g.beginPath(); g.ellipse(128, 64, 124, 60, 0, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 6; g.stroke();
      g.fillStyle = '#fff'; g.font = 'bold 76px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('YETI', 128, 68);
      var sm = new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), transparent: true });
      for (var q = -1; q <= 1; q += 2) { var sg = new T.Mesh(new T.PlaneGeometry(4.4, 2.2), sm); sg.name = 'sign' + q; if (q < 0) sg.rotation.y = Math.PI; lodgeWalls.add(sg); }
    }
    var len = st.len + 4, E = st.y + 10, RISE = 7, xc = (LX0 + LX1) / 2, hw = (LX1 - LX0) / 2, near = [], i, ix, iy, iz, h;
    lodgeFloor.scale.set(LX1 - LX0, 1, len); lodgeFloor.position.set(xc, 0.06, 0);
    for (i = -1; i <= 1; i += 2) lodgeWalls.getObjectByName('sign' + i).position.set(xc, E + 2.2, i * (len / 2 + 0.22));
    for (i = 0; i < trk.N; i++) {                                   // where the trains need a hole
      var P = trk.P[i], U = trk.U[i], qx = P.x + U.x * 0.8, qz = P.z + U.z * 0.8;
      if (inLodge(qx, qz, 3)) near.push(lodgeX(qx, qz), P.y + U.y * 0.8, lodgeZ(qx, qz));
    }
    function open(x, y, z) { for (var k = 0; k < near.length; k += 3) { var a = near[k] - x, b = near[k + 1] - y, c = near[k + 2] - z; if (a * a + b * b + c * c < 4.6) return true; } return false; }
    var wi = 0, ri = 0, col = new T.Color(), WOOD = [0x8a5a36, 0x7a4e2e], STONE = [0x9aa0a6, 0x868c93];
    function put(mesh, n, x, y, z, sx, sy, sz, rz) {
      dummy.position.set(x, y, z); dummy.rotation.set(0, 0, rz || 0); if (open(x, y, z)) dummy.scale.setScalar(0.0001); else dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix(); mesh.setMatrixAt(n, dummy.matrix);
    }
    function wall(x, y, z, sx, sy, sz, row) { if (wi >= 3200) return; put(lodgeWalls, wi, x, y, z, sx, sy, sz); lodgeWalls.setColorAt(wi++, col.setHex(typeof row === 'string' ? (row === 'y' ? 0xffd43b : 0xe03131) : row < 3 ? STONE[row % 2] : WOOD[row % 2])); }
    var nz = Math.round(len), cz = len / nz, nx = LX1 - LX0;
    for (iz = 0; iz < nz; iz++) for (iy = 0; iy < E; iy++) {
      h = Math.min(1, E - iy); var z = -len / 2 + (iz + 0.5) * cz;
      var m4 = iz % 4, win = iy === 4 || iy === 5 || iy === 8 || iy === 9, row = iy;
      if (win && m4 === 1) continue;                                    // windows
      if (win && (m4 === 0 || m4 === 2)) row = 'y';                     // yellow shutters
      if ((iy === 3 || iy === 7) && m4 === 1) row = 'r';                // flower boxes
      wall(LX0, iy + h / 2, z, row === 'r' ? 0.7 : 0.35, h, cz, row); wall(LX1, iy + h / 2, z, row === 'r' ? 0.7 : 0.35, h, cz, row);
    }
    for (ix = 0; ix < nx; ix++) {
      var x = LX0 + ix + 0.5, top = E + RISE * (1 - Math.abs(x - xc) / hw);
      for (iy = 0; iy < top; iy++) { h = Math.min(1, top - iy); wall(x, iy + h / 2, -len / 2, 1, h, 0.35, iy); wall(x, iy + h / 2, len / 2, 1, h, 0.35, iy); }
    }
    lodgeWalls.count = wi; lodgeWalls.instanceMatrix.needsUpdate = true; lodgeWalls.instanceColor.needsUpdate = true;
    var A = Math.atan2(RISE, hw), sl = Math.hypot(hw, RISE) + 1.2, n = Math.ceil(sl), w = sl / n, rl = len + 1.6, rn = Math.round(rl), rc = rl / rn;
    for (var side = -1; side <= 1; side += 2) for (i = 0; i < n; i++) for (iz = 0; iz < rn; iz++) {
      var d = (i + 0.5) * w - 1.2;
      if (ri < 2200) put(lodgeRoof, ri++, xc + side * (hw - d * Math.cos(A)), E + d * Math.sin(A) + 0.25, -rl / 2 + (iz + 0.5) * rc, w + 0.02, 0.4, rc + 0.02, -side * A);
    }
    lodgeRoof.count = ri; lodgeRoof.instanceMatrix.needsUpdate = true;
  }
  function nearTrack(x, z, r) { for (var j = 0; j < trk.N; j += 2) { var Q = trk.P[j]; if ((Q.x - x) * (Q.x - x) + (Q.z - z) * (Q.z - z) < r * r) return true; } return false; }
  function placeScenery() {
    var mx = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), ps = new T.Vector3(), rv = design.river;
    spots.forEach(function (sp, i) {
      var hide = nearTrack(sp.x, sp.z, 4.2) || inLodge(sp.x, sp.z, 4) || (rv && Math.abs(sp.z - rv.z) < rv.w / 2 + 4);
      q.setFromAxisAngle(Y, sp.r); sc.setScalar(hide ? 0.0001 : sp.s); ps.set(sp.x, 0, sp.z); mx.compose(ps, q, sc);
      trunks.setMatrixAt(i, mx); leaves.setMatrixAt(i, mx);
    });
    trunks.instanceMatrix.needsUpdate = leaves.instanceMatrix.needsUpdate = true;
    // big yetis hiding in the trees
    while (statues.children.length) statues.remove(statues.children[0]);
    if (design.train.mascot === 'yeti') {
      var rnd = seeded(5), tries = 0;
      while (statues.children.length < 4 && tries++ < 200) {
        var x = (rnd() * 2 - 1) * 70, z = (rnd() * 2 - 1) * 60;
        if (nearTrack(x, z, 7) || !nearTrack(x, z, 22) || inLodge(x, z, 6) || (rv && Math.abs(z - rv.z) < rv.w / 2 + 3)) continue;
        var yt = makeYeti(); yt.scale.setScalar(4.2); yt.position.set(x, 0, z); yt.rotation.y = rnd() * 6.3; statues.add(yt);
      }
    }
  }

  // where is the track at distance s along it?
  var fr = { P: new T.Vector3(), T: new T.Vector3(), U: new T.Vector3(), i: 0 };
  function wrap(s) { s %= trk.L; return s < 0 ? s + trk.L : s; }
  function at(s, out) {
    out = out || fr; s = wrap(s);
    var lo = 0, hi = trk.N - 1; while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (trk.s[mid] <= s) lo = mid; else hi = mid - 1; }
    var j = (lo + 1) % trk.N, seg = (j ? trk.s[j] : trk.L) - trk.s[lo], f = seg > 0 ? (s - trk.s[lo]) / seg : 0;
    out.P.lerpVectors(trk.P[lo], trk.P[j], f); out.T.lerpVectors(trk.Tn[lo], trk.Tn[j], f).normalize(); out.U.lerpVectors(trk.U[lo], trk.U[j], f).normalize(); out.i = lo;
    return out;
  }

  // ---------- the train ----------
  var train = new T.Group(), cars = []; scene.add(train);
  function makeYeti() {
    var g = new T.Group(), w = mat(0xfafcff), bl = mat(0x74c0fc), dk = mat(0x1b2a38);
    function ball(m, r, x, y, z, sx, sy, sz) { var b = new T.Mesh(new T.SphereGeometry(r, 12, 9), m); b.position.set(x, y, z); b.scale.set(sx || 1, sy || 1, sz || 1); b.castShadow = true; g.add(b); return b; }
    ball(w, 0.5, 0, 0.75, 0, 1, 1.25, 0.9);                      // body
    ball(w, 0.36, 0, 1.5, 0.05);                                 // head
    ball(bl, 0.24, 0, 1.47, 0.24, 1, 0.85, 0.6);                 // face
    ball(dk, 0.045, -0.09, 1.52, 0.385); ball(dk, 0.045, 0.09, 1.52, 0.385);
    ball(w, 0.05, -0.05, 1.38, 0.375, 1, 1.4, 1); ball(w, 0.05, 0.05, 1.38, 0.375, 1, 1.4, 1);   // teeth
    ball(w, 0.17, -0.55, 1.05, 0.25, 1, 1, 2.2); ball(w, 0.17, 0.55, 1.05, 0.25, 1, 1, 2.2);       // arms reaching forward
    ball(bl, 0.14, -0.55, 1.05, 0.62); ball(bl, 0.14, 0.55, 1.05, 0.62);                           // hands
    ball(w, 0.2, -0.24, 0.2, 0.05, 1, 1.5, 1.2); ball(w, 0.2, 0.24, 0.2, 0.05, 1, 1.5, 1.2);       // legs
    return g;
  }
  function makeTrain() {
    cars.forEach(function (c) { train.remove(c); }); cars = [];
    var n = design.train.cars, col = new T.Color(design.train.color), SKIN = [0xf1c27d, 0x8d5524, 0xffdbac, 0xc68642], SH = [0xfab005, 0xe64980, 0x12b886, 0x7950f2, 0xfd7e14];
    for (var i = 0; i < n; i++) {
      var c = new T.Group(), body = new T.Mesh(new T.BoxGeometry(1.25, 0.55, CARL - 0.25), mat(col)); body.position.y = 0.42; body.castShadow = true; c.add(body);
      var back = new T.Mesh(new T.BoxGeometry(1.15, 0.6, 0.14), mat(col.clone().multiplyScalar(0.75))); back.position.set(0, 0.95, -0.5); c.add(back);
      var stripe = new T.Mesh(new T.BoxGeometry(1.29, 0.14, CARL - 0.3), mat(0xffffff)); stripe.position.y = 0.5; c.add(stripe);
      if (i === 0) { var nose = new T.Mesh(new T.SphereGeometry(0.62, 12, 8), mat(col)); nose.scale.set(1, 0.6, 1.1); nose.position.set(0, 0.45, 0.72); nose.castShadow = true; c.add(nose); }
      for (var k = -1; k <= 1; k += 2) {
        var sh = new T.Mesh(new T.SphereGeometry(0.24, 8, 6), mat(SH[(i * 2 + (k > 0)) % SH.length])); sh.scale.set(1, 1.3, 0.9); sh.position.set(k * 0.3, 0.85, -0.18); c.add(sh);
        var hd = new T.Mesh(new T.SphereGeometry(0.19, 10, 8), mat(SKIN[(i * 2 + (k > 0)) % SKIN.length])); hd.position.set(k * 0.3, 1.28, -0.18); c.add(hd);
      }
      if (i === n - 1 && design.train.mascot === 'yeti') { var y = makeYeti(); y.scale.setScalar(0.95); y.position.set(0, 0.25, -1.1); c.add(y); }
      c.matrixAutoUpdate = false; train.add(c); cars.push(c);
    }
  }
  var cf = { P: new T.Vector3(), T: new T.Vector3(), U: new T.Vector3(), i: 0 }, cx = new T.Vector3();
  function placeTrain(s) {
    if (cars.length !== design.train.cars || train.userData.key !== design.train.color + design.train.mascot) { makeTrain(); train.userData.key = design.train.color + design.train.mascot; }
    cars.forEach(function (c, i) {
      at(s - i * CARL - CARL / 2, cf); cx.crossVectors(cf.U, cf.T).normalize();
      c.matrix.makeBasis(cx, cf.U, cf.T); c.matrix.setPosition(cf.P.x + cf.U.x * 0.12, cf.P.y + cf.U.y * 0.12, cf.P.z + cf.U.z * 0.12);
    });
  }

  // ---------- running ----------
  var running = false, run = { s: 0, v: 0, mode: 'idle', wait: 0, dist: 0, back: 0, laps: 0 }, view = 'watch', parkF = 0, rate = '';
  function profV(s) { return Math.max(trk.v[at(s, cf).i] || 0, 2); }
  function kindAtS(s) { return trk.kind[at(s, cf).i]; }
  function stepSim(dt) {
    if (run.mode === 'load') { run.wait -= dt; if (run.wait <= 0) { run.mode = 'run'; blip(988, 0.12); } return; }
    if (run.mode !== 'run') return;
    var n = cars.length, slope = 0, i;
    for (i = 0; i < n; i++) slope += at(run.s - (i + 0.5) * CARL, cf).T.y;
    slope /= n;
    var kf = kindAtS(run.s), k = kindAtS(run.s - n * CARL / 2), v0 = run.v, v = v0;
    v += (-G * slope - (v > 0 ? 1 : v < 0 ? -1 : 0) * MU * G - CD * v * Math.abs(v)) * dt;
    if (k === 'lift' || kf === 'lift') { if (v < liftV()) v = Math.min(liftV(), Math.max(v, v0 + 3 * dt)); }
    else if (k === 'drive' || kf === 'drive') { if (v < STATV) v = Math.min(STATV, Math.max(v, v0 + 2.5 * dt)); }
    else if (k === 'station' || kf === 'station') { if (v > STATV) v = Math.max(STATV, v0 - 9 * dt); else v = Math.min(STATV, v0 + 2.5 * dt); }
    else if (k === 'brake' || kf === 'brake') { if (v > BRAKEV) v = Math.max(BRAKEV, v0 - 9 * dt); else if (v < 2.5) v = Math.min(2.5, v0 + 2.5 * dt); }
    var ds = v * dt, toStop = wrap(trk.sStop - run.s);
    if (run.dist > trk.L * 0.5 && ds > 0 && toStop <= ds) { run.s = trk.sStop; run.v = 0; run.mode = 'load'; run.wait = 3; run.dist = 0; run.laps++; jingle(); return; }
    run.s = wrap(run.s + ds); run.v = v; run.dist += ds;
    if (v < -0.4) {
      if (!run.back) { toast('Too slow! The train rolls back.', 4000); buzz(); }
      run.back += dt; if (run.back > 9) { stop(false, true); toast('Make that hill lower, or the lift higher.', 5000); }
    }
  }
  function start() {
    if (running) return; running = true; closePops(); sel = -1; document.body.classList.add('running');
    var go = parkF > 0.002;
    run = { s: run.s, v: go ? profV(run.s) : 0, mode: go ? 'run' : 'load', wait: 0.9, dist: go ? trk.L : 0, back: 0, laps: 0 }; buildHandles(); hideHint(); dirty = true;
  }
  // Stop leaves the train where it is, so Go carries on from there. reset sends it back to the station.
  function stop(quiet, reset) {
    if (!running) return; running = false; document.body.classList.remove('running'); setRate('');
    parkF = reset || run.mode === 'load' ? 0 : wrap(run.s - trk.sStop) / trk.L; if (parkF > 0.998) parkF = 0;
    run.s = wrap(trk.sStop + parkF * trk.L); run.v = parkF ? profV(run.s) : 0; run.mode = 'idle';
    buildHandles(); wind(0); pose(1); if (!quiet) blip(523, 0.08);
  }
  function setRate(r) { rate = r; $('b-rew').classList.toggle('on', r === 'rew'); $('b-ff').classList.toggle('on', r === 'ff'); }
  // jump to any part of the ride: f = 0 (station) to 1 (all the way round)
  function seek(f) {
    parkF = clamp(f, 0, 0.998); run.s = wrap(trk.sStop + parkF * trk.L); run.v = parkF ? profV(run.s) : 0;
    if (running) { run.v = profV(run.s); run.mode = 'run'; run.dist = trk.L; run.back = 0; }
    pose(1);
  }
  function pose(dt) {
    placeTrain(run.s); at(run.s, cf); showMeter(run.v, cf.P.y); if (running) sounds(dt);
    if (view !== 'watch') rideCamera(dt);
    var f = wrap(run.s - trk.sStop) / trk.L * 100; $('scrub').firstElementChild.style.width = f + '%'; $('scrub').lastElementChild.style.left = f + '%';
    dirty = true;
  }

  // ---------- camera ----------
  var cam = { az: 35 * D2R, el: 32 * D2R, rad: 150, tx: 0, ty: 4, tz: 0 }, dirty = true;
  var camR = new T.Vector3(), camU = new T.Vector3(), look = new T.Vector3(), camPos = new T.Vector3(), camUp = new T.Vector3(0, 1, 0), eye = new T.PerspectiveCamera();
  function updateCamera() {
    if (view !== 'watch') { dirty = true; return; }
    var ce = Math.cos(cam.el);
    camera.position.set(cam.tx + cam.rad * ce * Math.sin(cam.az), cam.ty + cam.rad * Math.sin(cam.el), cam.tz + cam.rad * ce * Math.cos(cam.az));
    camera.up.set(0, 1, 0); camera.fov = 45; camera.updateProjectionMatrix(); camera.lookAt(cam.tx, cam.ty, cam.tz); dirty = true;
  }
  function frame() {
    var x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; design.nodes.forEach(function (n) { x0 = Math.min(x0, n.p[0]); x1 = Math.max(x1, n.p[0]); z0 = Math.min(z0, n.p[2]); z1 = Math.max(z1, n.p[2]); });
    cam.tx = (x0 + x1) / 2; cam.tz = (z0 + z1) / 2; cam.ty = 4; cam.az = 30 * D2R; cam.el = 34 * D2R;
    var w = Math.max(x1 - x0, z1 - z0, 40), asp = window.innerWidth / window.innerHeight;
    cam.rad = clamp(w * (asp < 1 ? 1.7 / asp : 1.7), 40, 300); updateCamera();
  }
  function rideCamera(dt) {
    var f, k = Math.min(1, dt * 8);
    if (view === 'ride') {
      // sit on the track, look at the track a little way ahead, and ease the turning of the head
      f = at(run.s + 0.6, cf); camPos.copy(f.P).addScaledVector(f.U, 1.25); tv3.copy(f.U);
      if (running) { var sk = Math.min(Math.abs(run.v), 20) * 0.0012; camPos.x += (Math.random() - 0.5) * sk; camPos.y += (Math.random() - 0.5) * sk; camPos.z += (Math.random() - 0.5) * sk; }
      at(run.s + 10, fr); look.copy(fr.P).addScaledVector(fr.U, 1.0).lerp(tv.copy(camPos).addScaledVector(f.T, 9), 0.35);
      camUp.lerp(tv3, 1 - Math.exp(-dt * 5)).normalize();
      eye.position.copy(camPos); eye.up.copy(camUp); eye.lookAt(look);
      camera.position.copy(camPos); camera.quaternion.slerp(eye.quaternion, 1 - Math.exp(-dt * 9)); camera.fov = RIDEFOV; camera.updateProjectionMatrix(); return;
    } else {
      f = at(run.s - cars.length * CARL / 2, cf); look.lerp(tv.copy(f.P).addScaledVector(Y, 1), Math.min(1, dt * 6));
      at(run.s - cars.length * CARL - 9, cf); tv.copy(cf.P); tv.y += 5.5; camera.position.lerp(tv, Math.min(1, dt * 3)); camera.up.set(0, 1, 0); camera.fov = 55;
    }
    camera.updateProjectionMatrix(); camera.lookAt(look);
  }
  function setView(v) {
    view = v; Array.prototype.forEach.call($('views').children, function (b) { b.classList.toggle('on', b.dataset.v === v); });
    if (v === 'watch') updateCamera(); else rideCamera(1);
    buildHandles(); dirty = true;
  }
  function resize() { var w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = true; }
  window.addEventListener('resize', resize);

  var sv = new T.Vector3();
  function toScreen(p) { sv.copy(p).project(camera); return { x: (sv.x + 1) / 2 * window.innerWidth, y: (1 - sv.y) / 2 * window.innerHeight, z: sv.z }; }
  function pxUnit(p) { return camera.position.distanceTo(p) * 2 * Math.tan(camera.fov * D2R / 2) / window.innerHeight; }

  // ---------- drawing ----------
  var last = 0, API = { frozen: false, speed: 1 };
  function render() {
    var show = !running && view === 'watch', i;
    for (i = 0; i < design.nodes.length; i++) if (handles[i].visible) handles[i].scale.setScalar(clamp(camera.position.distanceTo(handles[i].position) * 0.011, 0.4, 4) * (i === sel ? 1.25 : 1));
    renderer.render(scene, camera); dirty = false;
    var hu = $('h-up'), wn = $('warn');
    if (show && sel >= 0) { var p = toScreen(handles[sel].position); hu.hidden = false; hu.style.left = p.x + 'px'; hu.style.top = (p.y - 58) + 'px'; } else hu.hidden = true;
    if (trk.stall >= 0 && !(view !== 'watch')) { var q = toScreen(trk.P[trk.stall]); wn.hidden = q.z > 1; wn.style.left = q.x + 'px'; wn.style.top = q.y + 'px'; } else wn.hidden = true;
  }
  function tick(now) {
    requestAnimationFrame(tick);
    var dt = Math.min(0.05, (now - last) / 1000) * API.speed; last = now;
    if (API.frozen) return;
    if (running) advance(dt);
    if (dirty) render();
  }
  function advance(dt) {
    if (rate === 'rew') { var pv = profV(run.s); run.s = wrap(run.s - pv * dt * 3); run.v = pv; run.mode = 'run'; run.dist = trk.L; run.back = 0; }
    else { var m = rate === 'ff' ? 4 : 1, n = Math.max(1, Math.ceil(dt * m / 0.008)); for (var i = 0; i < n; i++) stepSim(dt * m / n); }
    if (running) pose(dt);
  }
  function showMeter(v, y) {
    var k = Math.abs(v) * 3.6; $('m-speed').textContent = Math.round(k); $('m-high').textContent = Math.round(y);
  }
  function showStats() {
    $('s-len').textContent = Math.round(trk.L) + ' m'; $('s-high').textContent = Math.round(trk.maxY) + ' m';
    $('s-fast').textContent = trk.stall >= 0 ? 'Too slow!' : Math.round(trk.maxV * 3.6) + ' km/h';
    $('s-fast').parentNode.classList.toggle('bad', trk.stall >= 0);
  }

  // ---------- sound (kept above 400 Hz for small tablet speakers) ----------
  var ac = null, windGain = null, tickT = 0;
  function audio() {
    if (!ac) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C(); }
    if (ac.state === 'suspended') ac.resume(); return ac;
  }
  function blip(f, d, type, vol) {
    var a = audio(); if (!a) return; var o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(vol || 0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + 0.02);
  }
  function buzz() { blip(622, 0.14, 'square', 0.06); setTimeout(function () { blip(466, 0.2, 'square', 0.06); }, 150); }
  function jingle() { [784, 988, 1175].forEach(function (f, i) { setTimeout(function () { blip(f, 0.16); }, i * 110); }); }
  function wind(level) {
    var a = audio(); if (!a) return;
    if (!windGain) {
      var buf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = buf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      var src = a.createBufferSource(); src.buffer = buf; src.loop = true; var bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.6;
      windGain = a.createGain(); windGain.gain.value = 0; src.connect(bp); bp.connect(windGain); windGain.connect(a.destination); src.start();
    }
    windGain.gain.setTargetAtTime(level, a.currentTime, 0.15);
  }
  function sounds(dt) {
    var v = Math.abs(run.v); wind(run.mode === 'run' ? clamp(v * v / 2600, 0, 0.16) : 0);
    if (run.mode === 'run' && kindAtS(run.s - cars.length * CARL / 2) === 'lift') { tickT -= dt; if (tickT <= 0) { tickT = 0.22; blip(1400, 0.03, 'square', 0.035); } }
  }

  // ---------- editing ----------
  var hintEl = $('hint'), toastTimer = 0;
  function showHint(t) { hintEl.textContent = t; hintEl.hidden = false; }
  function hideHint() { hintEl.hidden = true; }
  function toast(t, ms) { var e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(function () { e.hidden = true; }, ms || 2500); }
  function changed() { rebuild(); save(); }
  function snap(v) { return Math.round(v); }
  function setHeight(i, y) {
    var n = design.nodes; y = clamp(Math.round(y * 2) / 2, MINY, CEIL); n[i].p[1] = y;
    if (i === 0) n[1].p[1] = y; if (i === 1) n[0].p[1] = y;
  }
  function insertAt(si) {
    var k = trk.kind[si], i = trk.node[si], n = design.nodes;
    if (k === 'loop' || k === 'station' || n.length >= 60) { buzz(); return; }
    if (n[i].loop) { buzz(); return; }
    pushUndo(); var P = trk.P[si], nn = { p: [snap(P.x), clamp(Math.round(P.y * 2) / 2, MINY, CEIL), snap(P.z)] };
    if (n[i].lift) nn.lift = 1;
    n.splice(i + 1, 0, nn); sel = i + 1; blip(880, 0.07); changed();
  }
  $('b-lift').addEventListener('click', function () { if (sel < 2) return; pushUndo(); var a = design.nodes[sel]; if (a.lift) delete a.lift; else a.lift = 1; changed(); });
  $('b-loop').addEventListener('click', function () { if (sel < 2) return; pushUndo(); var a = design.nodes[sel]; if (a.loop) delete a.loop; else a.loop = 7; changed(); });
  $('b-del').addEventListener('click', function () { if (sel < 2 || design.nodes.length <= 4) return; pushUndo(); design.nodes.splice(sel, 1); sel = -1; changed(); });
  $('b-undo').addEventListener('click', function () { if (!undo.length) return; design = JSON.parse(undo.pop()); sel = -1; $('b-undo').disabled = !undo.length; applyTheme(); changed(); });
  $('b-play').addEventListener('click', function () { audio(); if (running) stop(); else { start(); blip(784, 0.1); } });
  $('b-rew').addEventListener('click', function () { audio(); if (!running) start(); setRate(rate === 'rew' ? '' : 'rew'); });
  $('b-ff').addEventListener('click', function () { audio(); if (!running) start(); setRate(rate === 'ff' ? '' : 'ff'); });
  (function () {
    var sc = $('scrub'), down = false;
    function go(e) { var r = sc.getBoundingClientRect(); seek((e.clientX - r.left - 14) / Math.max(1, r.width - 28)); }
    sc.addEventListener('pointerdown', function (e) { audio(); closePops(); down = true; try { sc.setPointerCapture(e.pointerId); } catch (err) {} hideHint(); go(e); });
    sc.addEventListener('pointermove', function (e) { if (down) go(e); });
    function end() { if (down) blip(880, 0.05); down = false; }
    sc.addEventListener('pointerup', end); sc.addEventListener('pointercancel', end);
  })();
  $('views').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { setView(b.dataset.v); blip(660, 0.06); } });
  $('b-land').addEventListener('click', function () { pushUndo(); var ks = Object.keys(THEMES); design.theme = ks[(ks.indexOf(design.theme) + 1) % ks.length]; applyTheme(); changed(); blip(660, 0.06); });

  // the green up/down badge
  (function () {
    var hu = $('h-up'), d = null;
    hu.addEventListener('pointerdown', function (e) {
      if (sel < 0) return; e.preventDefault(); try { hu.setPointerCapture(e.pointerId); } catch (err) {}
      d = { y: e.clientY, y0: design.nodes[sel].p[1], k: pxUnit(handles[sel].position) / Math.max(Math.cos(cam.el), 0.35), moved: false };
    });
    hu.addEventListener('pointermove', function (e) {
      if (!d) return; if (!d.moved) { if (Math.abs(e.clientY - d.y) < 4) return; d.moved = true; pushUndo(); hideHint(); }
      var old = design.nodes[sel].p[1]; setHeight(sel, d.y0 + (d.y - e.clientY) * d.k); if (design.nodes[sel].p[1] !== old) rebuild();
    });
    function end() { if (d && d.moved) { save(); blip(880, 0.05); } d = null; }
    hu.addEventListener('pointerup', end); hu.addEventListener('pointercancel', end);
  })();

  var ray = new T.Raycaster(), ndc = new T.Vector2(), plane = new T.Plane(), hit = new T.Vector3();
  var pointers = {}, drag = null, gesture = null, slide = null;
  function castTo(x, y, pl) { ndc.set(x / window.innerWidth * 2 - 1, 1 - y / window.innerHeight * 2); ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(pl, hit); }
  function pick(x, y) {
    if (running || view !== 'watch') return { type: 'orbit' };
    var best = -1, bd = 34, i, p, d;
    for (i = 0; i < design.nodes.length; i++) { p = toScreen(handles[i].position); if (p.z > 1) continue; d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = i; } }
    if (best >= 0) return { type: 'move', node: best };
    best = -1; bd = 18;
    for (i = 0; i < trk.N; i += 2) { p = toScreen(trk.P[i]); if (p.z > 1) continue; d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = i; } }
    return best >= 0 ? { type: 'orbit', track: best } : { type: 'orbit' };
  }
  function beginDrag(x, y) {
    var d = pick(x, y); d.x0 = d.lx = x; d.y0 = d.ly = y; d.moved = false;
    if (d.type === 'move') {
      if (sel !== d.node) { sel = d.node; blip(784, 0.06); buildHandles(); dirty = true; }
      var p = design.nodes[sel].p; d.p0 = new T.Vector3(p[0], p[1], p[2]); plane.setFromNormalAndCoplanarPoint(Y, d.p0);
      d.off = castTo(x, y, plane) ? d.p0.clone().sub(hit) : new T.Vector3();
    }
    drag = d;
  }
  function moveDrag(x, y) {
    var d = drag; if (!d) return;
    var dx = x - d.lx, dy = y - d.ly; d.lx = x; d.ly = y;
    if (!d.moved && Math.hypot(x - d.x0, y - d.y0) < 6) return;
    if (d.type === 'orbit') { d.moved = true; if (view !== 'watch') return; cam.az -= dx * 0.008; cam.el = clamp(cam.el + dy * 0.008, 0.04, 89 * D2R); updateCamera(); return; }
    if (!d.moved) { d.moved = true; pushUndo(); hideHint(); }
    plane.setFromNormalAndCoplanarPoint(Y, d.p0); if (!castTo(x, y, plane)) return;
    hit.add(d.off); var p = design.nodes[sel].p, nx = clamp(snap(hit.x), -AREA, AREA), nz = clamp(snap(hit.z), -AREA, AREA);
    if (nx !== p[0] || nz !== p[2]) { p[0] = nx; p[2] = nz; rebuild(); }
  }
  function endDrag() {
    var d = drag; drag = null; if (!d) return;
    if (d.type === 'move' && d.moved) { blip(880, 0.05); save(); }
    else if (d.type === 'orbit' && !d.moved && !running) { if (d.track !== undefined) insertAt(d.track); else if (sel >= 0) { sel = -1; buildHandles(); dirty = true; } }
  }
  // Camera gestures are the same as in Blocks and Animator.
  function panBy(dx, dy) {
    if (view !== 'watch') return;
    var k = cam.rad * 0.0016;
    camera.updateMatrixWorld(); camR.setFromMatrixColumn(camera.matrixWorld, 0); camU.setFromMatrixColumn(camera.matrixWorld, 1);
    cam.tx = clamp(cam.tx - camR.x * dx * k + camU.x * dy * k, -AREA, AREA);
    cam.ty = clamp(cam.ty - camR.y * dx * k + camU.y * dy * k, 0, CEIL);
    cam.tz = clamp(cam.tz - camR.z * dx * k + camU.z * dy * k, -AREA, AREA);
    updateCamera();
  }
  function zoomBy(f) { cam.rad = clamp(cam.rad * f, 12, 320); if (!(view !== 'watch')) updateCamera(); }
  function two() { var p = Object.keys(pointers).map(function (i) { return pointers[i]; }); return { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2, gap: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) }; }
  canvas.addEventListener('pointerdown', function (e) {
    closePops(); audio(); pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    var n = Object.keys(pointers).length;
    if (n === 1) beginDrag(e.clientX, e.clientY);
    else if (n === 2) { if (drag && drag.moved && drag.type === 'move') save(); drag = null; gesture = two(); gesture.gap0 = gesture.gap; gesture.zoom = false; }
  });
  canvas.addEventListener('pointermove', function (e) {
    var p = pointers[e.pointerId]; if (!p) return; p.x = e.clientX; p.y = e.clientY;
    var n = Object.keys(pointers).length;
    if (n === 3) {
      var q = Object.keys(pointers).map(function (i) { return pointers[i]; }), a3 = { x: (q[0].x + q[1].x + q[2].x) / 3, y: (q[0].y + q[1].y + q[2].y) / 3 };
      if (slide) panBy(a3.x - slide.x, a3.y - slide.y);
      slide = a3; return;
    }
    slide = null;
    if (n === 1 && drag) moveDrag(e.clientX, e.clientY);
    else if (n === 2 && gesture) {
      var g = two(); panBy(g.x - gesture.x, g.y - gesture.y);
      if (!gesture.zoom && (Math.abs(g.gap - gesture.gap0) > 50 || Math.abs(g.gap / gesture.gap0 - 1) > 0.25)) { gesture.zoom = true; gesture.gap = g.gap; }
      if (gesture.zoom) { zoomBy(gesture.gap / g.gap); gesture.gap = g.gap; }
      gesture.x = g.x; gesture.y = g.y;
    }
  });
  function up(e) { if (!pointers[e.pointerId]) return; delete pointers[e.pointerId]; if (drag) endDrag(); slide = null; var n = Object.keys(pointers).length; if (n < 2) gesture = null; else if (n === 2) { gesture = two(); gesture.gap0 = gesture.gap; gesture.zoom = false; } }
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    var unit = e.deltaMode === 1 ? 16 : 1;
    if (e.ctrlKey || e.metaKey) zoomBy(Math.exp(e.deltaY * 0.01));
    else if (!e.shiftKey) panBy(-e.deltaX * unit, -e.deltaY * unit);
    else if (!(view !== 'watch')) { cam.az += e.deltaX * unit * 0.006; cam.el = clamp(cam.el - e.deltaY * unit * 0.006, 0.04, 89 * D2R); updateCamera(); }
  }, { passive: false });
  var gestureRad = 0;
  canvas.addEventListener('gesturestart', function (e) { e.preventDefault(); gestureRad = cam.rad; });
  canvas.addEventListener('gesturechange', function (e) { e.preventDefault(); if (Object.keys(pointers).length) return; cam.rad = clamp(gestureRad / Math.max(e.scale, 0.05), 12, 320); updateCamera(); });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // ---------- menus ----------
  function closePops() { $('pop-file').hidden = true; $('pop-models').hidden = true; }
  function openPop(pop, btn, above) {
    var was = pop.hidden; closePops(); if (!was) return; pop.hidden = false;
    var r = btn.getBoundingClientRect(); pop.style.left = Math.min(r.left, window.innerWidth - pop.offsetWidth - 8) + 'px';
    if (above) { pop.style.top = ''; pop.style.bottom = (window.innerHeight - r.bottom) + 'px'; pop.style.left = (r.right + 8) + 'px'; } else { pop.style.bottom = ''; pop.style.top = (r.bottom + 8) + 'px'; }
  }
  $('b-file').addEventListener('click', function () { openPop($('pop-file'), this, true); });
  $('b-models').addEventListener('click', function () { openPop($('pop-models'), this); });
  (window.RC_MODELS || []).forEach(function (m, i) {
    var b = document.createElement('button'), e = document.createElement('span'), t = document.createElement('span');
    e.className = 'em'; e.textContent = m.icon; t.textContent = m.name; b.appendChild(e); b.appendChild(t);
    b.addEventListener('click', function () { pushUndo(); load(m.design()); closePops(); blip(784, 0.08); });
    $('pop-models').appendChild(b);
  });
  $('pop-file').addEventListener('click', function (e) {
    var act = e.target.dataset.act; if (!act) return; closePops();
    if (act === 'new') { pushUndo(); load(window.RC_BLANK()); }
    else if (act === 'open') $('file-in').click();
    else if (act === 'save') {
      var a = document.createElement('a'), d = new Date(), st = d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '-' + ('0' + d.getHours()).slice(-2) + ('0' + d.getMinutes()).slice(-2);
      a.href = URL.createObjectURL(new Blob([JSON.stringify(design)], { type: 'application/json' })); a.download = 'rollercoaster-' + st + '.json'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    }
  });
  $('file-in').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return; var rd = new FileReader(), me = this;
    rd.onload = function () { var d = null; try { d = JSON.parse(rd.result); } catch (e) {} if (valid(d)) { pushUndo(); load(d); } else { toast('That file is not a rollercoaster.'); buzz(); } me.value = ''; };
    rd.readAsText(f);
  });
  (function () {
    var b = $('b-full'), el = document.documentElement;
    if (window.navigator.standalone) { b.hidden = true; return; }
    b.addEventListener('click', function () {
      var on = document.fullscreenElement || document.webkitFullscreenElement, req = el.requestFullscreen || el.webkitRequestFullscreen, ex = document.exitFullscreen || document.webkitExitFullscreen;
      if (!req) { toast('Use Share, then Add to Home Screen.', 4000); return; }
      if (on) ex.call(document); else req.call(el);
    });
    function ch() { document.body.classList.toggle('full', !!(document.fullscreenElement || document.webkitFullscreenElement)); }
    document.addEventListener('fullscreenchange', ch); document.addEventListener('webkitfullscreenchange', ch);
  })();
  document.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b && !b.dataset.quiet && ['b-play', 'b-land'].indexOf(b.id) < 0 && !b.closest('#views') && !b.closest('#pop-models')) blip(660, 0.05); });

  // ---------- start ----------
  var first = null; try { first = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  resize();
  if (!load(first)) { load(window.RC_MODELS[0].design()); showHint('Drag a ball to bend the track. Tap the track to add a ball. Then press the green button!'); }
  undo = []; $('b-undo').disabled = true; setView('watch');
  requestAnimationFrame(tick);

  // test hook
  API.design = function () { return design; }; API.load = load; API.track = trk; API.start = start; API.stop = stop; API.run = function () { return run; };
  API.advance = function (sec, dt) { dt = dt || 1 / 60; for (var t = 0; t < sec && running; t += dt) advance(dt); };
  API.render = render; API.camera = camera; API.cam = cam; API.updateCamera = updateCamera; API.setView = setView; API.select = function (i) { sel = i; buildHandles(); dirty = true; };
  API.nodeScreen = function (i) { return toScreen(handles[i].position); }; API.trackScreen = function (i) { return toScreen(trk.P[i]); };
  API.bankAt = function (f) { var c = at(trk.sStop + f * trk.L, cf); return Math.round(Math.acos(clamp(c.U.y / Math.max(1e-6, Math.hypot(c.T.x, c.T.z) ), -1, 1)) * 180 / Math.PI); };
  API.running = function () { return running; }; API.seek = seek; API.setRate = setRate; API.park = function () { return parkF; }; API.rate = function () { return rate; };
  window.RC = API;
})();
