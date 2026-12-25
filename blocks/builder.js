/* Blocks: a 3D stud-brick building toy. No build step; open index.html. */
(function () {
  'use strict';

  var N = 40;          // the building grid is N x N cells; the base plate sits in its middle
  var U = 0.4;         // height of one level (a plate); a brick is 3 levels
  var MAXH = 180;      // tallest allowed build, in levels
  var SAVE_KEY = 'block_builder_v1';      // storage keys keep the app's first name, so saved builds and progress survive the rename

  var COLORS = ['#e3352f', '#f58a1f', '#f7cf2d', '#9bcb3c', '#2e9e4f', '#4db8e8',
                '#2166c9', '#8c55c9', '#f08bb8', '#8a5a3a', '#a3a8b0', '#f4f4f0', '#3a3d44'];

  // w = studs along x, d = studs along z, h = levels. shape: box | slope | round
  var TYPES = [
    { id: 'r11', page: 'irregular', name: 'round', w: 1, d: 1, h: 3, shape: 'round' },
    { id: 's12', page: 'irregular', name: 'roof', w: 1, d: 2, h: 3, shape: 'slope' },
    { id: 's22', page: 'irregular', name: 'roof 2', w: 2, d: 2, h: 3, shape: 'slope' },
    { id: 's42', page: 'irregular', name: 'roof 4', w: 4, d: 2, h: 3, shape: 'slope' },

    // Vehicles. The front of a vehicle is -z; a driver sits facing -z.
    // retired from the menu, kept so that older saved builds still load
    { id: 'v_wheels', page: 'hidden', name: 'wheels', w: 4, d: 2, h: 3, make: wheelPair(0.6, 2) },
    { id: 'v_bigwheels', page: 'hidden', name: 'big wheels', w: 4, d: 2, h: 4, make: wheelPair(0.8, 2) },
    { id: 'v_wheel', page: 'hidden', name: 'wheel', w: 1, d: 2, h: 3, make: makeWheel(0.6) },
    { id: 'v_steer', page: 'vehicles', name: 'steering', w: 2, d: 1, h: 3, make: makeSteering },
    { id: 'v_seat', page: 'vehicles', name: 'seat', w: 2, d: 2, h: 4, make: makeSeat },
    { id: 'v_panel', page: 'vehicles', name: 'panel', w: 2, d: 2, h: 3, make: makePanel, thumbRot: Math.PI },
    { id: 'v_panel4', page: 'vehicles', name: 'big panel', w: 4, d: 2, h: 3, make: makePanel, thumbRot: Math.PI },
    { id: 'v_glass', page: 'vehicles', name: 'window', w: 2, d: 2, h: 3, make: makeWindshield },
    { id: 'v_glass4', page: 'vehicles', name: 'big window', w: 4, d: 2, h: 3, make: makeWindshield },
    { id: 'v_dome', page: 'vehicles', name: 'dome', w: 2, d: 2, h: 3, make: makeDome },
    { id: 'v_light', page: 'vehicles', name: 'light', w: 1, d: 1, h: 1, make: makeLight },
    { id: 'v_base', page: 'vehicles', name: 'base 4×8', w: 4, d: 8, h: 1, shape: 'box' },
    { id: 'v_wingl', page: 'vehicles', name: 'wing L', w: 4, d: 3, h: 1, make: makeWing(-1) },
    { id: 'v_wingr', page: 'vehicles', name: 'wing R', w: 4, d: 3, h: 1, make: makeWing(1) },
    { id: 'v_delta', page: 'vehicles', name: 'delta wing', w: 6, d: 4, h: 1, make: makeDelta },
    { id: 'v_tail', page: 'vehicles', name: 'tail', w: 1, d: 3, h: 6, make: makeTail },
    { id: 'v_fin', page: 'vehicles', name: 'fin', w: 1, d: 2, h: 4, make: makeFin },
    { id: 'v_prop', page: 'vehicles', name: 'propeller', w: 1, d: 1, h: 3, make: makePropeller, thumbRot: Math.PI },
    { id: 'v_jet', page: 'vehicles', name: 'jet', w: 1, d: 3, h: 3, make: makeJet, thumbRot: Math.PI },
    { id: 'v_rocket', page: 'vehicles', name: 'rocket', w: 2, d: 2, h: 3, make: makeRocket },
    { id: 'v_cone', page: 'vehicles', name: 'cone', w: 2, d: 2, h: 5, make: makeCone },
    { id: 'v_tip', page: 'vehicles', name: 'tip', w: 1, d: 1, h: 3, make: makeCone },
    { id: 'v_antenna', page: 'vehicles', name: 'antenna', w: 1, d: 1, h: 6, make: makeAntenna },
    { id: 'v_dish', page: 'vehicles', name: 'dish', w: 2, d: 2, h: 4, make: makeDish },
    { id: 'v_flame', page: 'vehicles', name: 'flame', w: 2, d: 2, h: 4, make: makeFlame }
  ];
  // Characters: five boys and five girls. w 2, d 1, 7 levels tall.
  [
    { k: 'leo', name: 'Leo', skin: '#f6d3b3', hair: '#5a3a22', style: 'short', pants: '#2166c9', badge: 'stripe' },
    { k: 'kai', name: 'Kai', skin: '#e9b98f', hair: '#22201f', style: 'spiky', pants: '#3a3d44', badge: 'star' },
    { k: 'sam', name: 'Sam', skin: '#8d5a3b', hair: '#22201f', style: 'curly', pants: '#8a5a3a', extra: 'headset' },
    { k: 'ben', name: 'Ben', skin: '#f6d3b3', hair: '#c0562a', style: 'hardhat', pants: '#2166c9', badge: 'belt' },
    { k: 'omar', name: 'Omar', skin: '#c98d5e', hair: '#3a2618', style: 'side', pants: '#3a3d44', extra: 'moustache', badge: 'tie' },
    { k: 'mia', name: 'Mia', skin: '#f6d3b3', hair: '#e8c15a', style: 'long', pants: '#8c55c9', badge: 'heart' },
    { k: 'zoe', name: 'Zoe', skin: '#8d5a3b', hair: '#22201f', style: 'pony', pants: '#2e9e4f', badge: 'star' },
    { k: 'yuki', name: 'Yuki', skin: '#f3ceb0', hair: '#22201f', style: 'bob', pants: '#e3352f', extra: 'flower' },
    { k: 'ana', name: 'Ana', skin: '#c98d5e', hair: '#c0562a', style: 'buns', pants: '#2166c9', extra: 'glasses', badge: 'buttons' },
    { k: 'lily', name: 'Lily', skin: '#e9b98f', hair: '#5a3a22', style: 'pigtails', pants: '#f58a1f', badge: 'stripe' }
  ].forEach(function (c) {
    TYPES.push({ id: 'c_' + c.k, page: 'characters', name: c.name, w: 2, d: 1, h: 7, person: true, make: person(c), thumbRot: Math.PI });
  });
  // Basic: a set of common rectangles, each as a thick block (3 levels) or a thin one (1 level).
  [[1, 1], [1, 2], [1, 3], [1, 4], [1, 6], [2, 2], [2, 3], [2, 4], [2, 6], [2, 8], [4, 4], [6, 6]].forEach(function (z) {
    [false, true].forEach(function (thin) {
      TYPES.push({ id: (thin ? 'p' : 'b') + z[0] + z[1], page: 'basic', thin: thin, name: z[0] + '×' + z[1], w: z[1], d: z[0], h: thin ? 1 : 3, shape: 'box' });
    });
  });
  // Basic: customizable. Any rectangle up to CUSTOM_MAX studs each way, thick or thin.
  var CUSTOM_MAX = 12;
  function customId(o) { return 'x' + o.w + '_' + o.d + (o.thin ? 'n' : 'k'); }
  (function () {
    for (var w = 1; w <= CUSTOM_MAX; w++) for (var d = 1; d <= CUSTOM_MAX; d++) [false, true].forEach(function (thin) {
      TYPES.push({ id: customId({ w: w, d: d, thin: thin }), page: 'custom', name: d + '×' + w, w: w, d: d, h: thin ? 1 : 3, shape: 'box' });
    });
  })();
  // Tires. One piece for every choice in the tire selector:
  // size (small, big = 2x, huge = 4x), one tire or two, thick or thin block, and block width.
  var TIRE_SIZES = { s: { name: 'small', r: 1, tw: 1 }, b: { name: 'big', r: 2, tw: 2 }, h: { name: 'huge', r: 4, tw: 4 } };
  var TIRE_WIDTHS = [2, 4, 6, 8];
  function tireId(o) { return 'tr_' + o.size + o.count + (o.thin ? 'n' : 'k') + o.len; }
  function tireType(o) {
    var z = TIRE_SIZES[o.size], r = z.r, R = r / U, bh = o.thin ? 1 : 3, len = o.len;
    var d = Math.max(2, 2 * r), j0 = (d - 2) / 2;                 // the block is 2 studs deep, in the middle
    var t = { id: tireId(o), page: 'tires', name: z.name + (o.count === 1 ? ' single ' : ' pair ') + len, d: d };
    var spec = { r: r, thick: z.tw * 0.66 - 0.04, bh: bh, len: len, count: o.count };
    var k0, k1;
    // cols: what the piece fills, as [first column, last column, bottom level, top level, first row, last row]
    if (o.count === 2) {
      // a tire on each end of the block, the axle running through (or just under) the block
      var c = o.size === 's' ? (o.thin ? -0.5 : 0.5) : (o.thin ? 0 : 1);       // axle height, in levels
      k0 = Math.floor(c - R); k1 = Math.ceil(c + R);
      t.w = len + 2 * z.tw; t.h = Math.max(bh, k1); t.dropY = r - c * U;
      t.cols = [[z.tw, z.tw + len - 1, 0, bh, j0, j0 + 1], [0, z.tw - 1, k0, k1], [z.tw + len, t.w - 1, k0, k1]];
      spec.cy = c * U; spec.tx = len / 2 + z.tw / 2;
    } else {
      // one tire under the middle of the block, on a pole 1.1 times the tire radius long
      var tw = z.tw + ((len - z.tw) % 2 ? 1 : 0);                                // keep it on the grid
      k0 = -Math.ceil(2.1 * R - 1e-9);
      t.w = Math.max(len, tw); t.h = bh; t.dropY = 2.1 * r;
      t.cols = [[(t.w - len) / 2, (t.w - len) / 2 + len - 1, 0, bh, j0, j0 + 1], [(t.w - tw) / 2, (t.w - tw) / 2 + tw - 1, k0, 0]];
      spec.cy = -1.1 * r;
    }
    t.make = tirePiece(spec);
    return t;
  }
  Object.keys(TIRE_SIZES).forEach(function (size) {
    [1, 2].forEach(function (count) {
      [false, true].forEach(function (thin) {
        TIRE_WIDTHS.forEach(function (len) { TYPES.push(tireType({ size: size, count: count, thin: thin, len: len })); });
      });
    });
  });
  // Earlier tire pieces, retired from the menu but kept so that older saved builds still load:
  // a block with a tire on each end (2, 4, 6 or 8 studs between them), or a block with one tire.
  // The block is thick (a brick) or thin (a plate). Tires may reach below the block, so the block
  // snaps onto studs like any other piece while its tires hang over the edge of whatever it sits on.
  [false, true].forEach(function (thin) {
    [{ k: 's', name: 'small', lv: 3 }, { k: 'm', name: 'medium', lv: 4 }, { k: 'l', name: 'big', lv: 5 }].forEach(function (z) {
      [1, 2, 4, 6, 8].forEach(function (len) {
        var single = len === 1, bh = thin ? 1 : 3, top = thin ? 2 : 3, drop = z.lv - top;
        TYPES.push({
          id: 't_' + z.k + len + (thin ? 'n' : ''), page: 'hidden',
          name: z.name + ' ' + (single ? 'single' : len),
          w: single ? 2 : len + 2, d: 2, h: top, drop: drop,
          // what it fills, as runs of columns along w: [first, last, bottom level, top level]
          cols: single ? [[0, 0, 0, bh], [1, 1, -drop, top]] : [[1, len, 0, bh], [0, 0, -drop, top], [len + 1, len + 1, -drop, top]],
          make: tireSet(z.lv * U / 2, len, bh, top)
        });
      });
    });
  });
  // Joints: two halves joined by a hinge. `cols` lists what each half fills, like a tire piece does;
  // the half that is free to move turns about the hinge, and takes along whatever is built on it.
  TYPES.push({
    id: 'j_fold', page: 'joints', name: 'Hinge plate', w: 2, d: 2, h: 1, make: makeFoldHinge,
    hinge: { axis: 'z', y: 0.5, min: -90, max: 180, cols: [[[0, 0, 0, 1]], [[1, 1, 0, 1]]] }
  });
  TYPES.push({
    id: 'j_swing', page: 'joints', name: 'Hinge block', w: 4, d: 1, h: 3, make: makeSwingHinge,
    hinge: { axis: 'y', y: 0, min: -120, max: 120, cols: [[[0, 1, 0, 3]], [[2, 3, 0, 3]]] }
  });
  var PAGES = [
    { id: 'basic', name: 'Basic' },
    { id: 'custom', name: 'Basic: custom' },
    { id: 'irregular', name: 'Irregular' },
    { id: 'vehicles', name: 'Vehicles' },
    { id: 'tires', name: 'Tires' },
    { id: 'joints', name: 'Joints' },
    { id: 'characters', name: 'Characters' }
  ];
  var TYPE = {};
  TYPES.forEach(function (t) { TYPE[t.id] = t; if (!t.page) t.page = 'basic'; });
  var DARK = '#2b2d33', METAL = '#b9bec6', GLASS = '#9fd8f5';

  // ---------- state ----------
  var blocks = [];            // {id, t, c, x, y, z, r}
  var occ = new Map();        // "x,y,z" -> block id
  var meshes = new Map();     // block id -> THREE.Group
  var nextId = 1;
  var undoStack = [];
  var curType = 'b24', curColor = COLORS[0], curRot = 0, mode = 'add';

  // ---------- three.js scene ----------
  var canvas = document.getElementById('view');
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0xcfe9f7);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(40, 1, 0.5, 800);
  var cam = { theta: 0.7, phi: 1.0, radius: 40, target: new THREE.Vector3(0, 2.5, 0) };

  function addLights(s, shadows) {
    s.add(new THREE.HemisphereLight(0xffffff, 0xb8c4a8, 0.62));
    var sun = new THREE.DirectionalLight(0xffffff, 0.62);
    sun.position.set(14, 30, 10);
    if (shadows) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      var c = sun.shadow.camera;
      c.left = -28; c.right = 28; c.top = 28; c.bottom = -28; c.near = 1; c.far = 80;
      sun.shadow.bias = -0.0008;
      sun.shadow.normalBias = 0.03;
    }
    s.add(sun);
    return sun;
  }
  var sun = addLights(scene, true);

  var studGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.17, 20);
  var geoCache = {}, matCache = {};

  // kind: undefined (plain plastic) | 'glass' | 'glow' | 'flame' | 'double'
  function material(color, kind) {
    var k = color + '|' + (kind || '');
    if (!matCache[k]) {
      var m = new THREE.MeshStandardMaterial({ color: color, roughness: 0.42, metalness: 0.0 });
      if (kind === 'glass') { m.transparent = true; m.opacity = 0.45; m.roughness = 0.1; m.depthWrite = false; }
      if (kind === 'glow' || kind === 'flame') { m.emissive = new THREE.Color(color); m.emissiveIntensity = 0.55; }
      if (kind === 'flame') { m.transparent = true; m.opacity = 0.8; }
      if (kind === 'double') m.side = THREE.DoubleSide;
      matCache[k] = m;
    }
    return matCache[k];
  }

  function G(key, make) { return geoCache[key] || (geoCache[key] = make()); }
  function boxGeo(x, y, z) { return G('box' + [x, y, z], function () { return new THREE.BoxGeometry(x, y, z); }); }
  function cylGeo(rTop, rBot, h, seg) {
    return G('cyl' + [rTop, rBot, h, seg], function () { return new THREE.CylinderGeometry(rTop, rBot, h, seg || 24); });
  }
  // Wedge: full height along the back row (-z), sloping down to a low lip at the front (+z).
  function slopeGeo(w, h) {
    return G('slope' + [w, h], function () {
      var H = h * U, e = 0.02, s = new THREE.Shape();
      s.moveTo(1 - e, 0); s.lineTo(1 - e, H); s.lineTo(0, H); s.lineTo(-1 + e, U); s.lineTo(-1 + e, 0);
      s.closePath();
      var g = new THREE.ExtrudeGeometry(s, { depth: w - 2 * e, bevelEnabled: false });
      g.rotateY(Math.PI / 2);          // shape x -> -z, extrusion -> +x
      g.translate(-w / 2 + e, 0, 0);
      return g;
    });
  }
  // Flat plate, one level thick, with an outline given as [x, z] points.
  function plateGeo(key, pts) {
    return G('plate' + key, function () {
      var s = new THREE.Shape();
      pts.forEach(function (p, i) { if (i) s.lineTo(p[0], p[1]); else s.moveTo(p[0], p[1]); });
      s.closePath();
      var g = new THREE.ExtrudeGeometry(s, { depth: U, bevelEnabled: false });
      g.rotateX(Math.PI / 2);          // shape y -> z, extrusion -> -y
      g.translate(0, U, 0);
      return g;
    });
  }
  // Thin upright fin with a side outline given as [z, y] points.
  function finGeo(key, pts, thick) {
    return G('fin' + key, function () {
      var s = new THREE.Shape();
      pts.forEach(function (p, i) { if (i) s.lineTo(-p[0], p[1]); else s.moveTo(-p[0], p[1]); });
      s.closePath();
      var g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false });
      g.rotateY(Math.PI / 2);
      g.translate(-thick / 2, 0, 0);
      return g;
    });
  }
  function inside(pts, x, z) {
    var c = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var a = pts[i], b = pts[j];
      if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }

  // A block mesh is centered on its footprint in x/z with its base at y = 0.
  function makeBlock(typeId, color, ghost, sit) {
    var t = TYPE[typeId];
    var g = new THREE.Group(), picks = [], ghostMats = {}, ghostList = [], parent = g;
    function M(c, kind) {
      var m = material(c === undefined ? color : c, kind);
      if (!ghost) return m;
      var k = c + '|' + kind;
      if (!ghostMats[k]) {
        var gm = m.clone();
        gm.transparent = true; gm.opacity = Math.min(gm.opacity, 0.62); gm.depthWrite = false;
        ghostMats[k] = gm; ghostList.push(gm);
      }
      return ghostMats[k];
    }
    var P = {
      t: t, H: t.h * U, M: M, sit: !!sit,
      // add a part; x, y, z is its center
      add: function (geo, m, x, y, z, rx, ry, rz) {
        var mesh = new THREE.Mesh(geo, m || M());
        mesh.position.set(x || 0, y || 0, z || 0);
        mesh.rotation.set(rx || 0, ry || 0, rz || 0);
        mesh.castShadow = !ghost && !mesh.material.transparent;
        mesh.receiveShadow = !ghost;
        parent.add(mesh);
        picks.push(mesh);
        return mesh;
      },
      // a stud on cell (i, j) of the footprint, sitting at height y (default: the top)
      stud: function (i, j, y, m) {
        var stud = new THREE.Mesh(studGeo, m || M());
        stud.userData.stud = !ghost;
        stud.position.set(i - t.w / 2 + 0.5, (y === undefined ? P.H : y) + 0.085, j - t.d / 2 + 0.5);
        stud.castShadow = !ghost && !stud.material.transparent;
        parent.add(stud);
      },
      studs: function (rows, m) {
        for (var i = 0; i < t.w; i++) for (var j = 0; j < (rows || t.d); j++) P.stud(i, j, undefined, m);
      },
      spin: function (mesh) { g.userData.spin = mesh; },
      // what is added next belongs to half k of a hinge piece, which can turn by itself
      part: function (k) {
        parent = new THREE.Group();
        parent.matrixAutoUpdate = false;
        g.add(parent);
        (g.userData.halves = g.userData.halves || [])[k] = parent;
      }
    };
    if (t.make) {
      t.make(P);
    } else if (t.shape === 'round') {
      P.add(cylGeo(0.47, 0.47, P.H, 28), null, 0, P.H / 2, 0); P.studs();
    } else if (t.shape === 'slope') {
      P.add(slopeGeo(t.w, t.h)); P.studs(1);
    } else {
      P.add(boxGeo(t.w - 0.04, P.H, t.d - 0.04), null, 0, P.H / 2, 0); P.studs();
    }
    g.userData.picks = picks;
    g.userData.ghostMats = ghostList;
    return g;
  }

  // ---------- characters ----------
  // Simple original figures. They face -z, wear the chosen color, and sit down when placed on a seat.
  function person(o) {
    return function (P) {
      var sit = P.sit, dy = sit ? -0.54 : 0, dz = sit ? 0.25 : 0, hy = 2.27;
      var skin = P.M(o.skin), hair = P.M(o.hair), pants = P.M(o.pants), dark = P.M(DARK), shirt = P.M();
      function up(geo, m, x, y, z, rx, ry, rz) { return P.add(geo, m, x, y + dy, z + dz, rx, ry, rz); }
      function ball(r) { return G('ball' + r, function () { return new THREE.SphereGeometry(r, 20, 14); }); }
      function cap(r, reach) {
        return G('cap' + [r, reach], function () { return new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, reach); });
      }

      // legs
      [-0.22, 0.22].forEach(function (x) {
        if (sit) {
          P.add(boxGeo(0.36, 0.36, 0.9), pants, x, 0.18, -0.2);
          P.add(boxGeo(0.38, 0.5, 0.18), dark, x, 0.25, -0.72);
        } else {
          P.add(boxGeo(0.36, 0.9, 0.4), pants, x, 0.45, 0);
          P.add(boxGeo(0.38, 0.16, 0.56), dark, x, 0.08, -0.07);
        }
      });
      // body, arms, hands
      var torso = G('torso', function () { var g = new THREE.CylinderGeometry(0.4, 0.5, 0.95, 20); g.scale(1, 1, 0.6); return g; });
      up(torso, shirt, 0, 1.375, 0);
      [-1, 1].forEach(function (s) {
        up(cylGeo(0.12, 0.12, 0.8, 12), shirt, s * 0.6, 1.4, 0, 0, 0, s * 0.2);
        up(ball(0.14), skin, s * 0.69, 0.98, 0);
      });
      // head and face
      up(ball(0.46), skin, 0, hy, 0);
      [-0.16, 0.16].forEach(function (x) { up(ball(0.055), dark, x, hy + 0.05, -0.42); });
      var smile = G('smile', function () { return new THREE.TorusGeometry(0.13, 0.025, 6, 12, Math.PI); });
      up(smile, P.M('#a8322c'), 0, hy - 0.08, -0.425, 0, 0, Math.PI);

      // hair
      var st = o.style;
      if (st === 'bob') up(cap(0.52, 1.9), hair, 0, hy, 0, 0.55);
      else if (st === 'hardhat') {
        up(cap(0.52, 1.35), P.M('#f7cf2d'), 0, hy + 0.02, 0);
        up(cylGeo(0.62, 0.62, 0.06, 24), P.M('#f7cf2d'), 0, hy + 0.14, -0.08);
        up(cap(0.49, 1.7), hair, 0, hy, 0, 0.75);
      } else up(cap(0.5, 1.3), hair, 0, hy, 0, 0.4);
      if (st === 'spiky') {
        var spike = G('spike', function () { return new THREE.ConeGeometry(0.12, 0.3, 8); });
        [[0, 0.5, -0.1, 0], [-0.22, 0.44, 0, 0.5], [0.22, 0.44, 0, -0.5], [0, 0.46, 0.2, 0], [-0.12, 0.47, -0.25, 0.3], [0.12, 0.47, -0.25, -0.3]]
          .forEach(function (k) { up(spike, hair, k[0], hy + k[1], k[2], k[2] < 0 ? -0.4 : 0.2, 0, k[3]); });
      } else if (st === 'curly') {
        for (var i = 0; i < 8; i++) {
          var a = i / 8 * Math.PI * 2;
          up(ball(0.2), hair, Math.cos(a) * 0.36, hy + 0.3, Math.sin(a) * 0.36 + 0.06);
        }
        up(ball(0.2), hair, 0, hy + 0.45, 0.05);
      } else if (st === 'side') {
        up(boxGeo(0.5, 0.14, 0.2), hair, -0.14, hy + 0.36, -0.34, 0, 0, 0.25);
      } else if (st === 'long') {
        up(boxGeo(0.86, 1.0, 0.22), hair, 0, hy - 0.28, 0.36);
        up(boxGeo(0.7, 0.12, 0.2), hair, 0, hy + 0.37, -0.33);
      } else if (st === 'pony') {
        up(ball(0.2), hair, 0, hy + 0.28, 0.5);
        up(cylGeo(0.16, 0.06, 0.7, 12), hair, 0, hy - 0.12, 0.66, -0.25);
      } else if (st === 'buns') {
        [-0.36, 0.36].forEach(function (x) { up(ball(0.21), hair, x, hy + 0.4, 0.06); });
      } else if (st === 'pigtails') {
        [-1, 1].forEach(function (s) {
          up(cylGeo(0.15, 0.08, 0.6, 12), hair, s * 0.56, hy - 0.2, 0.1, 0, 0, s * 0.25);
          up(ball(0.07), P.M('#e3352f'), s * 0.5, hy + 0.08, 0.1);
        });
      }

      // little extras
      var ex = o.extra;
      if (ex === 'glasses') {
        var rim = G('rim', function () { return new THREE.TorusGeometry(0.1, 0.022, 6, 16); });
        [-0.16, 0.16].forEach(function (x) { up(rim, dark, x, hy + 0.05, -0.44); });
        up(boxGeo(0.14, 0.03, 0.03), dark, 0, hy + 0.06, -0.45);
      } else if (ex === 'headset') {
        var band = G('band', function () { return new THREE.TorusGeometry(0.52, 0.04, 6, 20, Math.PI); });
        up(band, dark, 0, hy, 0.02);
        [-0.5, 0.5].forEach(function (x) { up(ball(0.13), dark, x, hy, 0.02); });
        up(cylGeo(0.02, 0.02, 0.36, 6), dark, -0.42, hy - 0.16, -0.2, 1.0, 0, 0.4);
      } else if (ex === 'moustache') {
        up(boxGeo(0.26, 0.06, 0.04), hair, 0, hy - 0.05, -0.45);
      } else if (ex === 'flower') {
        up(ball(0.1), P.M('#f08bb8'), 0.34, hy + 0.3, -0.26);
        up(ball(0.05), P.M('#f7cf2d'), 0.36, hy + 0.31, -0.35);
      }
      var badge = o.badge;
      if (badge === 'star') up(cylGeo(0.12, 0.12, 0.04, 5), P.M('#f7cf2d'), 0.16, 1.55, -0.275, HALF);
      else if (badge === 'tie') up(boxGeo(0.1, 0.42, 0.03), P.M('#e3352f'), 0, 1.5, -0.285);
      else if (badge === 'stripe') up(boxGeo(0.14, 0.9, 0.03), P.M('#f4f4f0'), 0, 1.38, -0.29, -0.1);
      else if (badge === 'buttons') [1.25, 1.5].forEach(function (y) { up(cylGeo(0.05, 0.05, 0.03, 10), P.M('#f4f4f0'), 0, y, -0.29, HALF); });
      else if (badge === 'belt') up(G('belt', function () { var g = new THREE.CylinderGeometry(0.52, 0.52, 0.14, 20); g.scale(1, 1, 0.62); return g; }), P.M('#8a5a3a'), 0, 1.0, 0);
      else if (badge === 'heart') up(ball(0.09), P.M('#f08bb8'), 0.16, 1.55, -0.27);
    };
  }

  // ---------- vehicle pieces ----------
  var HALF = Math.PI / 2;

  function tirePiece(spec) {
    return function (P) {
      var t = P.t, r = spec.r, H = spec.bh * U, len = spec.len, th = spec.thick, cy = spec.cy, s = Math.sqrt(r);
      var metal = P.M(METAL);
      P.add(boxGeo(len - 0.04, H, 1.96), null, 0, H / 2, 0);
      for (var i = 0; i < len; i++) { P.stud((t.w - len) / 2 + i, (t.d - 2) / 2, H); P.stud((t.w - len) / 2 + i, (t.d - 2) / 2 + 1, H); }
      function tire(x) {
        P.add(cylGeo(r, r, th, 40), P.M(DARK), x, cy, 0, 0, 0, HALF);
        P.add(cylGeo(r * 0.5, r * 0.5, th + 0.08, 24), metal, x, cy, 0, 0, 0, HALF);
      }
      if (spec.count === 2) {
        tire(-spec.tx); tire(spec.tx);
        P.add(cylGeo(0.17 * s, 0.17 * s, 2 * spec.tx, 12), metal, 0, cy, 0, 0, 0, HALF);
      } else {
        tire(0);
        var lx = th / 2 + 0.16 * s;                       // a fork: one pole down each side of the tire
        [-lx, lx].forEach(function (x) { P.add(boxGeo(0.18 * s, 1.1 * r, 0.34 * s), metal, x, cy / 2, 0); });
        P.add(cylGeo(0.14 * s, 0.14 * s, 2 * lx + 0.18 * s, 12), metal, 0, cy, 0, 0, 0, HALF);
        if (lx + 0.09 * s > len / 2) P.add(boxGeo(2 * lx + 0.18 * s, 0.09 * r, 0.7), metal, 0, -0.045 * r, 0);
      }
    };
  }
  function tireSet(r, len, bh, top) {     // r: tire radius, bh: block levels, top: level of the tire's top
    return function (P) {
      var single = len === 1, H = bh * U, cy = top * U - r;
      P.add(boxGeo((single ? 1 : len) - 0.04, H, 1.96), null, single ? -0.5 : 0, H / 2, 0);
      (single ? [0.5] : [-(len / 2 + 0.5), len / 2 + 0.5]).forEach(function (wx) {
        var inward = wx > 0 ? -1 : 1;
        P.add(cylGeo(r, r, 0.62, 32), P.M(DARK), wx, cy, 0, 0, 0, HALF);
        P.add(cylGeo(r * 0.5, r * 0.5, 0.7, 20), P.M(METAL), wx, cy, 0, 0, 0, HALF);
        P.add(cylGeo(0.17, 0.17, 0.5, 12), P.M(METAL), wx + inward * 0.4, cy, 0, 0, 0, HALF);
      });
      for (var i = single ? 0 : 1; i <= (single ? 0 : len); i++) { P.stud(i, 0, H); P.stud(i, 1, H); }
    };
  }
  function wheelPair(r, len) {        // len: studs between the two tires
    return function (P) {
      var H = P.H, x = len / 2 + 0.5;
      P.add(boxGeo(len - 0.04, H - r, 1.96), null, 0, (H + r) / 2, 0);
      P.add(cylGeo(0.12, 0.12, len + 1.1, 10), P.M(METAL), 0, r, 0, 0, 0, HALF);
      [-x, x].forEach(function (wx) {
        P.add(cylGeo(r, r, 0.6, 32), P.M(DARK), wx, r, 0, 0, 0, HALF);
        P.add(cylGeo(r * 0.5, r * 0.5, 0.66, 20), P.M(METAL), wx, r, 0, 0, 0, HALF);
      });
      for (var i = 1; i <= len; i++) { P.stud(i, 0); P.stud(i, 1); }
    };
  }
  function makeWheel(r) {             // a single tire; its hub takes the chosen color
    return function (P) {
      P.add(cylGeo(r, r, 0.7, 32), P.M(DARK), 0, r, 0, 0, 0, HALF);
      P.add(cylGeo(r * 0.52, r * 0.52, 0.76, 20), null, 0, r, 0, 0, 0, HALF);
    };
  }
  function makeSteering(P) {
    var tilt = -0.5, cy = 0.86, cz = 0.1;
    P.add(boxGeo(1.96, U, 0.96), null, 0, U / 2, 0);
    P.add(cylGeo(0.08, 0.08, 0.7, 10), P.M(METAL), 0, cy - 0.16, cz - 0.29, HALF + tilt);
    var ring = G('steer', function () { return new THREE.TorusGeometry(0.4, 0.07, 10, 28); });
    P.add(ring, P.M(DARK), 0, cy, cz, tilt);
    P.add(boxGeo(0.8, 0.08, 0.05), P.M(DARK), 0, cy, cz, tilt);
    P.add(boxGeo(0.08, 0.8, 0.05), P.M(DARK), 0, cy, cz, tilt);
  }
  function makeSeat(P) {
    P.add(boxGeo(1.9, 0.5, 1.9), null, 0, 0.25, 0);
    P.add(boxGeo(1.9, 1.1, 0.4), null, 0, 1.05, 0.75);      // backrest behind the driver (+z)
    P.add(boxGeo(1.5, 0.12, 1.3), P.M(DARK), 0, 0.56, -0.12);
  }
  function makePanel(P) {
    var t = P.t, H = P.H;
    P.add(slopeGeo(t.w, t.h));
    P.studs(1);
    var a = Math.atan2(H - U, 0.98), sa = Math.sin(a), ca = Math.cos(a);
    function put(geo, m, x, s, lift) {        // x across, s down the slope, lift off the face
      lift = lift || 0.03;
      return P.add(geo, m, x, (H + U) / 2 - s * sa + ca * lift, 0.49 + s * ca + sa * lift, a);
    }
    var lamps = ['#e3352f', '#f7cf2d', '#2e9e4f', '#f4f4f0'];
    for (var k = 0; k < t.w / 2; k++) {
      var x = -t.w / 2 + 1 + 2 * k;
      if (k % 2 === 0) {
        put(boxGeo(0.8, 0.05, 0.62), P.M('#3fb6ff', 'glow'), x - 0.42, 0);
        put(boxGeo(0.5, 0.06, 0.06), P.M('#f4f4f0'), x - 0.5, -0.1, 0.05);
        put(boxGeo(0.3, 0.06, 0.06), P.M('#f4f4f0'), x - 0.6, 0.08, 0.05);
        lamps.forEach(function (c, i) {
          put(cylGeo(0.11, 0.11, 0.08, 16), P.M(c, 'glow'), x + 0.3 + 0.36 * (i % 2), i < 2 ? -0.18 : 0.18);
        });
      } else {
        [-0.45, 0.45].forEach(function (dx, i) {
          put(cylGeo(0.3, 0.3, 0.05, 24), P.M('#f4f4f0'), x + dx, 0);
          put(boxGeo(0.05, 0.06, 0.26), P.M('#e3352f'), x + dx + (i ? 0.06 : -0.06), -0.06, 0.05).rotation.z = i ? -0.5 : 0.5;
        });
      }
    }
  }
  function makeWindshield(P) {
    var glass = P.M(GLASS, 'glass');
    P.add(slopeGeo(P.t.w, P.t.h), glass);
    P.add(boxGeo(P.t.w - 0.04, 0.12, 1.96), null, 0, 0.06, 0);
    P.studs(1, glass);
  }
  function makeDome(P) {
    var dome = G('dome', function () {
      var g = new THREE.SphereGeometry(0.96, 28, 14, 0, Math.PI * 2, 0, HALF);
      g.scale(1, 1.1 / 0.96, 1);
      return g;
    });
    P.add(cylGeo(0.98, 0.98, 0.12, 32), null, 0, 0.06, 0);
    P.add(dome, P.M(GLASS, 'glass'), 0, 0.1, 0);
  }
  function makeLight(P) {
    var m = P.M(undefined, 'glow');
    P.add(cylGeo(0.42, 0.42, U, 20), m, 0, U / 2, 0);
    P.stud(0, 0, undefined, m);
  }
  function plateStuds(P, pts) {
    var t = P.t;
    for (var i = 0; i < t.w; i++) for (var j = 0; j < t.d; j++) {
      var x = i - t.w / 2 + 0.5, z = j - t.d / 2 + 0.5, ok = true;
      [[-0.32, -0.32], [0.32, -0.32], [-0.32, 0.32], [0.32, 0.32]].forEach(function (o) {
        if (!inside(pts, x + o[0], z + o[1])) ok = false;
      });
      if (ok) P.stud(i, j);
    }
  }
  function makeWing(side) {              // side 1: sticks out to +x (right wing), -1: left wing
    return function (P) {
      var pts = [[-1.98, -1.48], [-0.9, -1.48], [1.98, 0.35], [1.98, 1.48], [-1.98, 1.48]]
        .map(function (p) { return [p[0] * side, p[1]]; });
      P.add(plateGeo('wing' + side, pts));
      plateStuds(P, pts);
    };
  }
  function makeDelta(P) {
    var pts = [[-0.98, -1.98], [0.98, -1.98], [2.98, 1.1], [2.98, 1.98], [-2.98, 1.98], [-2.98, 1.1]];
    P.add(plateGeo('delta', pts));
    plateStuds(P, pts);
  }
  function makeTail(P) {
    P.add(boxGeo(0.96, U, 2.96), null, 0, U / 2, 0);
    P.add(finGeo('tail', [[-1.4, U], [1.4, U], [1.4, P.H], [0.5, P.H]], 0.3));
  }
  function makeFin(P) {
    P.add(finGeo('fin', [[-0.96, 0], [0.96, 0], [0.96, 0.35], [-0.5, P.H], [-0.96, P.H]], 0.3));
  }
  function makePropeller(P) {
    P.add(boxGeo(0.96, P.H, 0.96), null, 0, P.H / 2, 0);
    P.studs();
    var cone = G('spinner', function () { return new THREE.ConeGeometry(0.26, 0.45, 20); });
    P.add(cone, P.M(METAL), 0, 0.6, -0.7, -HALF);
    var blades = P.add(boxGeo(2.3, 0.26, 0.05), P.M(DARK), 0, 0.6, -0.62);
    blades.rotation.z = 0.6;
    P.spin(blades);
  }
  function makeJet(P) {
    P.add(cylGeo(0.48, 0.48, 2.5, 28), null, 0, 0.6, -0.2, HALF);
    P.add(cylGeo(0.4, 0.4, 0.06, 24), P.M(DARK), 0, 0.6, -1.44, HALF);
    P.add(cylGeo(0.14, 0.02, 0.3, 16), P.M(METAL), 0, 0.6, -1.5, HALF);
    P.add(cylGeo(0.3, 0.44, 0.42, 24), P.M(METAL), 0, 0.6, 1.25, HALF);
    P.add(boxGeo(0.6, 0.2, 0.9), null, 0, 1.1, 0);
    P.stud(0, 1);
  }
  function makeRocket(P) {
    P.add(cylGeo(0.96, 0.96, 0.5, 32), null, 0, 0.95, 0);
    P.add(cylGeo(0.45, 0.9, 0.7, 28), P.M(METAL), 0, 0.35, 0);
    P.add(cylGeo(0.6, 0.6, 0.1, 24), P.M(DARK), 0, 0.72, 0);
    P.studs();
  }
  function makeCone(P) {
    var r = P.t.w / 2 - 0.03, H = P.H;
    P.add(G('cone' + [r, H], function () { return new THREE.ConeGeometry(r, H, 32); }), null, 0, H / 2, 0);
  }
  function makeAntenna(P) {
    P.add(cylGeo(0.42, 0.42, U, 20), null, 0, U / 2, 0);
    P.add(cylGeo(0.06, 0.06, 1.8, 8), P.M(METAL), 0, 1.3, 0);
    P.add(G('ball', function () { return new THREE.SphereGeometry(0.16, 16, 12); }), P.M('#e3352f', 'glow'), 0, 2.24, 0);
  }
  function makeDish(P) {
    P.add(cylGeo(0.55, 0.55, U, 24), null, 0, U / 2, 0);
    P.add(cylGeo(0.1, 0.1, 0.7, 10), P.M(METAL), 0, 0.7, 0);
    var bowl = G('dish', function () { return new THREE.SphereGeometry(0.95, 28, 10, 0, Math.PI * 2, 0, 0.9); });
    var tilt = 0.4;                       // bowl opens upward, leaning to the front
    P.add(bowl, P.M('#f4f4f0', 'double'), 0, 1.0 + 0.95 * Math.cos(tilt), 0.95 * Math.sin(tilt), Math.PI + tilt);
    P.add(cylGeo(0.03, 0.03, 0.5, 6), P.M(METAL), 0, 1.25, 0.1, tilt);
    P.add(G('ball', function () { return new THREE.SphereGeometry(0.16, 16, 12); }), null, 0, 1.48, 0.2);
  }
  function makeFlame(P) {
    var H = P.H;
    P.add(G('flame1', function () { return new THREE.ConeGeometry(0.5, 1.2, 20); }), P.M('#fff27a', 'glow'), 0, H - 0.6, 0, Math.PI);
    P.add(G('flame2', function () { return new THREE.ConeGeometry(0.88, H, 24); }), P.M('#ff7a1a', 'flame'), 0, H / 2, 0, Math.PI);
  }

  // ---------- hinge pieces ----------
  function makeFoldHinge(P) {            // two 1x2 plates side by side; the seam between them is the hinge
    var H = P.H;
    [-1, 1].forEach(function (s, k) {
      P.part(k);
      P.add(boxGeo(0.9, H, 1.96), null, s * 0.53, H / 2, 0);
      P.add(cylGeo(0.17, 0.17, 0.9, 14), P.M(METAL), 0, H / 2, -s * 0.5, Math.PI / 2);
      P.add(boxGeo(0.12, H * 0.6, 0.9), P.M(METAL), s * 0.08, H / 2, -s * 0.5);
      P.stud(k, 0); P.stud(k, 1);
    });
  }
  function makeSwingHinge(P) {           // two 1x2 blocks end to end; they swing about a pin where they meet
    var H = P.H, half = H / 2 - 0.02;
    [-1, 1].forEach(function (s, k) {
      var y = k ? H - half / 2 : half / 2;
      P.part(k);
      P.add(boxGeo(1.7, H, 0.96), null, s * 1.13, H / 2, 0);
      P.add(boxGeo(0.3, half, 0.96), null, s * 0.14, y, 0);
      P.add(cylGeo(0.48, 0.48, half, 24), null, 0, y, 0);
      if (k) P.add(cylGeo(0.14, 0.14, 0.1, 14), P.M(METAL), 0, H + 0.05, 0);
      P.stud(k ? 2 : 0, 0); P.stud(k ? 3 : 1, 0);
    });
  }

  // ---------- base plate ----------
  // The base can be resized and recolored. Sizes are even so it stays centered on the grid.
  var BASES = {
    ground: { name: 'Ground', w: 24, d: 24, c: '#57b85a' },
    vehicle: { name: 'Vehicle', w: 6, d: 14, c: '#8b9099' }
  };
  var BASE_MIN = 4, BASE_MAX = 32;
  var base = { preset: 'ground', w: 24, d: 24, c: BASES.ground.c };
  var ground = null, groundStuds = null;
  var showcase = null, zone = null;      // games: the left `w` studs of the base in another color, for display only
  function baseX0() { return (N - base.w) / 2; }
  function baseZ0() { return (N - base.d) / 2; }
  function rebuildGround() {
    if (ground) {
      scene.remove(ground); scene.remove(groundStuds);
      ground.geometry.dispose(); ground.material.dispose(); groundStuds.dispose();
    }
    if (zone) {
      scene.remove(zone.plate); scene.remove(zone.studs);
      zone.plate.geometry.dispose(); zone.plate.material.dispose(); zone.studs.dispose();
      zone = null;
    }
    var zw = showcase ? Math.min(showcase.w, base.w) : 0;
    var chassis = base.preset === 'vehicle';
    ground = new THREE.Mesh(
      new THREE.BoxGeometry(base.w, 0.3, base.d),
      new THREE.MeshStandardMaterial({ color: base.c, roughness: chassis ? 0.45 : 0.6 })
    );
    ground.position.y = -0.15;
    ground.receiveShadow = true;
    scene.add(ground);
    groundStuds = new THREE.InstancedMesh(studGeo, ground.material, (base.w - zw) * base.d);
    var m = new THREE.Matrix4(), k = 0, kz = 0;
    if (zw) {
      var zm = new THREE.MeshStandardMaterial({ color: showcase.c, roughness: 0.6 });
      zone = { plate: new THREE.Mesh(new THREE.BoxGeometry(zw + 0.004, 0.304, base.d + 0.004), zm), studs: new THREE.InstancedMesh(studGeo, zm, zw * base.d) };
      zone.plate.position.set(-base.w / 2 + zw / 2 - 0.002, -0.15, 0);
      zone.plate.receiveShadow = true; zone.studs.receiveShadow = true;
      scene.add(zone.plate); scene.add(zone.studs);
    }
    for (var i = 0; i < base.w; i++) for (var j = 0; j < base.d; j++) {
      m.makeTranslation(i - base.w / 2 + 0.5, 0.085, j - base.d / 2 + 0.5);
      if (i < zw) zone.studs.setMatrixAt(kz++, m); else groundStuds.setMatrixAt(k++, m);
    }
    groundStuds.receiveShadow = true;
    scene.add(groundStuds);
  }
  function setBase(nb) {
    var even = function (v) { return Math.max(BASE_MIN, Math.min(BASE_MAX, Math.round(v / 2) * 2)); };
    base = {
      preset: BASES[nb.preset] ? nb.preset : 'ground',
      w: even(nb.w), d: even(nb.d),
      c: /^#[0-9a-f]{6}$/i.test(nb.c) ? nb.c : BASES.ground.c
    };
    rebuildGround();
    syncBaseUI();
    dirty = true;
  }
  rebuildGround();
  var table = null;
  (function () {
    table = new THREE.Mesh(
      new THREE.CylinderGeometry(N * 1.1, N * 1.1, 0.4, 64),
      new THREE.MeshStandardMaterial({ color: 0xf1e3c6, roughness: 0.9 })
    );
    table.position.y = -0.5;
    table.receiveShadow = true;
    table.visible = false;        // kept only to carry the floor height; the backdrops below draw the floor
    scene.add(table);
  })();

  // ---------- backdrops: what is around and under the base ----------
  var BACKDROPS = { grid: 'Grid', meadow: 'Meadow', table: 'Tabletop' };
  var BACKDROP_KEY = 'block_builder_scene', backdrop = null, floorObj = null;
  function canvasTex(w, h, draw) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'));
    return new THREE.CanvasTexture(c);
  }
  function skyTex(stops) {
    return canvasTex(4, 512, function (x) {
      var g = x.createLinearGradient(0, 0, 0, 512);
      stops.forEach(function (p) { g.addColorStop(p[0], p[1]); });
      x.fillStyle = g; x.fillRect(0, 0, 4, 512);
    });
  }
  // Wooden planks for the tabletop, drawn once: boards running along x, each with its own shade and grain.
  function woodTex() {
    var tex = canvasTex(512, 512, function (x) {
      var seed = 11, rnd = function () { return (seed = (seed * 16807) % 2147483647) / 2147483647; };
      for (var b = 0; b < 4; b++) {
        var y0 = b * 128, shade = 196 + Math.floor(rnd() * 26);
        x.fillStyle = 'rgb(' + shade + ',' + Math.round(shade * 0.74) + ',' + Math.round(shade * 0.46) + ')';
        x.fillRect(0, y0, 512, 128);
        for (var i = 0; i < 46; i++) {                       // grain: thin wavy streaks along the board
          var y = y0 + 4 + rnd() * 120, wave = 1 + rnd() * 3, phase = rnd() * 6;
          x.strokeStyle = 'rgba(' + (rnd() < 0.5 ? '120,74,30,' : '255,236,200,') + (0.06 + rnd() * 0.16) + ')';
          x.lineWidth = 0.6 + rnd() * 1.6;
          x.beginPath();
          for (var px = 0; px <= 512; px += 16) x.lineTo(px, y + Math.sin(px / 512 * Math.PI * 2 * Math.round(1 + rnd() * 0) + phase) * wave);
          x.stroke();
        }
        x.fillStyle = 'rgba(96,58,24,0.55)'; x.fillRect(0, y0, 512, 2);                 // the gap between boards
        var end = Math.floor(rnd() * 512);
        x.fillRect(end, y0, 2, 128);                                                    // where two boards meet end to end
      }
    });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return tex;
  }
  function setBackdrop(name, keep) {
    if (!BACKDROPS[name]) name = 'grid';
    if (floorObj) {
      scene.remove(floorObj); floorObj.geometry.dispose();
      if (floorObj.material.map) floorObj.material.map.dispose();
      floorObj.material.dispose(); floorObj = null;
    }
    if (scene.background && scene.background.dispose) scene.background.dispose();
    scene.fog = null;
    backdrop = name;
    var flat = function (mat) {
      var m = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), mat);
      m.rotation.x = -Math.PI / 2;
      return m;
    };
    if (name === 'meadow') {
      scene.background = skyTex([[0, '#8fd0f5'], [0.55, '#dff3fc'], [1, '#dff3fc']]);
      scene.fog = new THREE.Fog(0xdff3fc, 45, 120);
      floorObj = flat(new THREE.MeshStandardMaterial({ color: 0x7fbf6b, roughness: 1 }));
    } else if (name === 'table') {
      scene.background = skyTex([[0, '#d8e6ee'], [1, '#b9cfdb']]);
      floorObj = new THREE.Mesh(new THREE.BoxGeometry(1, 1.2, 1), new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.75 }));
      floorObj.userData.thick = 1.2;
    } else if (name === 'grid') {
      scene.background = new THREE.Color(0xeef1f4);
      scene.fog = new THREE.Fog(0xeef1f4, 70, 170);
      var tex = canvasTex(128, 128, function (x) {
        x.fillStyle = '#e4e8ed'; x.fillRect(0, 0, 128, 128);
        x.strokeStyle = '#b4bec9'; x.lineWidth = 3; x.strokeRect(0, 0, 128, 128);
        x.strokeStyle = '#cdd5dd'; x.lineWidth = 1;
        x.beginPath(); x.moveTo(64, 0); x.lineTo(64, 128); x.moveTo(0, 64); x.lineTo(128, 64); x.stroke();
      });
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(175, 175);
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      floorObj = flat(new THREE.MeshBasicMaterial({ map: tex }));
    }
    if (floorObj) { floorObj.receiveShadow = true; scene.add(floorObj); }
    if (keep) { try { localStorage.setItem(BACKDROP_KEY, name); } catch (e) {} }      // remember only what the user chose
    var pickEl = document.getElementById('backdrop');
    if (pickEl) pickEl.value = name;
    dirty = true;
  }

  var blockLayer = new THREE.Group();
  scene.add(blockLayer);
  // Hints: see-through blocks that show where something goes. They cannot be touched.
  var hintLayer = new THREE.Group();
  scene.add(hintLayer);
  // A hint is a see-through copy of a block, or with `wire` only the edges of the space it takes up,
  // drawn in the block's color and with a dark rim, visible through anything in front.
  function wireBlock(typeId, color) {
    var t = TYPE[typeId], g = new THREE.Group(), H = t.h * U, T = 0.09;
    var mat = new THREE.MeshBasicMaterial({ color: color, depthTest: false, transparent: true });
    var edge = new THREE.MeshBasicMaterial({ color: 0x22252b, depthTest: false, transparent: true });
    function bar(sx, sy, sz, x, y, z) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
      m.position.set(x, y, z); m.renderOrder = 20; g.add(m);
      var dark = new THREE.Mesh(new THREE.BoxGeometry(sx + 0.07, sy + 0.07, sz + 0.07), edge);    // a dark rim, so it shows on its own color
      dark.position.set(x, y, z); dark.renderOrder = 19; g.add(dark);
    }
    [-1, 1].forEach(function (i) {
      [-1, 1].forEach(function (j) {
        bar(t.w + T, T, T, 0, (j + 1) / 2 * H, i * t.d / 2);          // along the width
        bar(T, T, t.d + T, i * t.w / 2, (j + 1) / 2 * H, 0);          // along the depth
        bar(T, H + T, T, i * t.w / 2, H / 2, j * t.d / 2);            // the four uprights
      });
    });
    g.userData.wire = true;
    return g;
  }
  function setHints(list, wire) {
    while (hintLayer.children.length) hintLayer.remove(hintLayer.children[0]);
    (list || []).forEach(function (h) {
      var g = wire ? wireBlock(h.t, h.c) : makeBlock(h.t, h.c, true);
      if (h.glow && g.userData.ghostMats) g.userData.ghostMats.forEach(function (m) { m.emissive = new THREE.Color(0x9fd8ff); m.emissiveIntensity = 0.55; m.opacity = 0.7; });   // a pale, glowing ghost
      if (h.fade && g.userData.ghostMats) g.userData.ghostMats.forEach(function (m) { m.opacity = 0.2; });       // barely there: something already dealt with
      poseMesh(g, h.t, h.r || 0, h.x, h.y, h.z);
      hintLayer.add(g);
    });
    invalidate();
  }

  // ---------- render loop (draws only when something changed) ----------
  // ---------- orange outline around selected blocks ----------
  // The outlined blocks are drawn white-on-black into a mask; a full-screen pass then paints orange
  // wherever a pixel is just outside the mask.
  var maskRT = new THREE.WebGLRenderTarget(4, 4);
  var maskMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  var edgeMat = new THREE.ShaderMaterial({
    uniforms: { mask: { value: maskRT.texture }, px: { value: new THREE.Vector2(1, 1) } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: [
      'uniform sampler2D mask; uniform vec2 px; varying vec2 vUv;',
      'void main() {',
      '  float inside = texture2D(mask, vUv).r, near = 0.0;',
      '  for (int i = 0; i < 12; i++) {',                                  // a rim nine pixels wide
      '    float a = float(i) * 0.5235988; vec2 d = vec2(cos(a), sin(a)) * px;',
      '    near = max(near, max(max(texture2D(mask, vUv + d * 2.25).r, texture2D(mask, vUv + d * 4.5).r),',
      '                         max(texture2D(mask, vUv + d * 6.75).r, texture2D(mask, vUv + d * 9.0).r)));',
      '  }',
      '  if (near * (1.0 - inside) < 0.5) discard;',
      '  gl_FragColor = vec4(1.0, 0.55, 0.0, 1.0);',
      '}'].join('\n'),
    depthTest: false, depthWrite: false
  });
  var edgeScene = new THREE.Scene(), edgeCam = new THREE.Camera();
  edgeScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), edgeMat));
  function drawOutline(list) {
    var size = renderer.getDrawingBufferSize(new THREE.Vector2());
    if (maskRT.width !== size.x || maskRT.height !== size.y) maskRT.setSize(size.x, size.y);
    var ratio = renderer.getPixelRatio();
    edgeMat.uniforms.px.value.set(ratio / size.x, ratio / size.y);
    var mark = function (on) {
      list.forEach(function (o) {
        if (on) { o.userData.shown = o.visible; o.visible = true; } else o.visible = o.userData.shown;   // batched blocks are hidden
        o.traverse(function (m) { if (m.isMesh) { if (on) m.layers.enable(1); else m.layers.disable(1); } });
      });
    };
    mark(true);
    camera.layers.set(1);
    var sky = scene.background, fog = scene.fog;
    scene.background = null; scene.fog = null;          // only the marked blocks may show in the mask
    scene.overrideMaterial = maskMat;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(maskRT);
    renderer.setClearColor(0x000000);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.setClearColor(0xcfe9f7);
    renderer.shadowMap.autoUpdate = true;
    scene.overrideMaterial = null;
    scene.background = sky; scene.fog = fog;
    camera.layers.set(0);
    mark(false);
    renderer.autoClear = false;
    renderer.render(edgeScene, edgeCam);
    renderer.autoClear = true;
  }

  var dirty = true, capturing = false;
  function invalidate() { dirty = true; }
  function updateCamera() {
    cam.phi = Math.max(0.12, Math.min(2.7, cam.phi));      // past level (1.57) the view looks up from underneath
    cam.radius = Math.max(12, Math.min(240, cam.radius));
    var sp = Math.sin(cam.phi);
    camera.position.set(
      cam.target.x + cam.radius * sp * Math.sin(cam.theta),
      cam.target.y + cam.radius * Math.cos(cam.phi),
      cam.target.z + cam.radius * sp * Math.cos(cam.theta)
    );
    camera.lookAt(cam.target);
    invalidate();
  }
  // Slide the view sideways and up or down by a step on screen (in pixels), keeping the build in reach.
  var panRight = new THREE.Vector3(), panUp = new THREE.Vector3();
  function panBy(dx, dy) {
    var k = cam.radius * 0.0016;
    camera.updateMatrixWorld();
    panRight.setFromMatrixColumn(camera.matrixWorld, 0); panUp.setFromMatrixColumn(camera.matrixWorld, 1);
    cam.target.addScaledVector(panRight, -dx * k).addScaledVector(panUp, dy * k);
    cam.target.x = Math.max(-30, Math.min(30, cam.target.x)); cam.target.z = Math.max(-30, Math.min(30, cam.target.z));
    cam.target.y = Math.max(-4, Math.min(MAXH * U, cam.target.y));
    updateCamera();
  }
  function resize() {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || flight) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    invalidate();
  }
  function render() {
    applyPoses();
    if (studsDirty) rebuildBatch();
    renderScene();
    if (!flight && !capturing && !split) {
      var list = outlineTargets();                     // hints (where a block should go) are not outlined: the outline means "selected"
      if (list.length) drawOutline(list);
    }
  }
  function renderScene() {
    // the table sits under the base, or lower when tires hang below it, so vehicles stand on their wheels
    var low = 0;
    blocks.forEach(function (b) {
      var t = TYPE[b.t];
      low = Math.min(low, b.y * U - (t.dropY || (t.drop || 0) * U));
    });
    table.position.y = Math.min(-0.3, low) - 0.2;
    var top = table.position.y + 0.2;
    if (floorObj) {
      if (floorObj.userData.thick) {              // the tabletop grows with the base, and with what stands beside it
        floorObj.scale.set(Math.max(46, base.w + 16), 1, Math.max(32, base.d + 12));
        floorObj.material.map.repeat.set(floorObj.scale.x / 16, floorObj.scale.z / 16);
        floorObj.position.y = top - floorObj.userData.thick / 2;
      } else floorObj.position.y = top;
      floorObj.visible = camera.position.y > top;      // from underneath, the floor is out of the way
    }
    if (scene.fog) {                              // the haze starts behind the build, however far the camera is
      var far = backdrop === 'grid' ? 1.5 : 1;
      scene.fog.near = cam.radius + 25 * far; scene.fog.far = cam.radius + 100 * far;
    }
    if (split) renderSplit(); else renderer.render(scene, camera);
    dirty = false;
  }
  // ---------- split screen (the Spot game) ----------
  // Two models stand side by side, `split` studs either side of the middle. Each half of the screen
  // shows one of them from exactly the same angle and distance, under a sun with no sideways slant, so
  // both are lit alike. There is one camera setting for both halves: turning, sliding or zooming in
  // either half moves both.
  var split = 0, splitAim = new THREE.Vector3(), splitSize = new THREE.Vector2();
  var splitPlanes = [new THREE.Plane(new THREE.Vector3(1, 0, 0), -1)], noPlanes = [];      // -1: the one-stud strip between the two plates is cut away too
  function setSplit(d) {
    split = d || 0;
    sun.position.x = split ? 0 : sun.position.y * 14 / 30;
    if (ground) { ground.material.side = split ? THREE.DoubleSide : THREE.FrontSide; ground.material.needsUpdate = true; }   // the plate is cut in two: its cut edge must not look hollow
    if (!split) { renderer.clippingPlanes = noPlanes; resize(); updateCamera(); }
    invalidate();
  }
  function splitCamera(side) {              // -1: the left half, 1: the right half
    var sp = Math.sin(cam.phi), x = cam.target.x + side * split;
    camera.position.set(x + cam.radius * sp * Math.sin(cam.theta), cam.target.y + cam.radius * Math.cos(cam.phi), cam.target.z + cam.radius * sp * Math.cos(cam.theta));
    camera.lookAt(splitAim.set(x, cam.target.y, cam.target.z));
    camera.aspect = (canvas.clientWidth / 2) / canvas.clientHeight;
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  function renderSplit() {
    var size = renderer.getSize(splitSize), w = size.x, h = size.y, half = Math.floor(w / 2);
    var kids = scene.children, shown = kids.map(function (o) { return o.visible; });
    var only = function (floor) {           // the table and floor, or everything else; the lights always
      kids.forEach(function (o, i) { o.visible = shown[i] && (o.isLight || (o === table || o === floorObj) === floor); });
    };
    renderer.setScissorTest(true);
    renderer.clippingPlanes = noPlanes;
    renderer.setViewport(0, 0, 1, 1); renderer.setScissor(0, 0, 1, 1);
    renderer.render(scene, camera);          // one small pass with everything in it, for the shadows
    renderer.shadowMap.autoUpdate = false;
    renderer.autoClear = false;
    [-1, 1].forEach(function (side) {
      var x0 = side < 0 ? 0 : half;
      renderer.setViewport(x0, 0, half, h); renderer.setScissor(x0, 0, half, h);
      splitCamera(side);
      renderer.clear();
      only(true);
      renderer.clippingPlanes = noPlanes;
      var floors = [table, floorObj].filter(Boolean), at = floors.map(function (o) { return o.position.x; });
      floors.forEach(function (o) { o.position.x += side * split; });      // the floor's grid lies the same way under both models
      renderer.render(scene, camera);        // the table runs on under both halves
      floors.forEach(function (o, i) { o.position.x = at[i]; });
      only(false);
      var sky = scene.background; scene.background = null;
      splitPlanes[0].normal.x = side;        // the other model is cut away from this half
      renderer.clippingPlanes = splitPlanes;
      renderer.render(scene, camera);
      scene.background = sky;
    });
    kids.forEach(function (o, i) { o.visible = shown[i]; });
    renderer.clippingPlanes = noPlanes;
    renderer.setViewport(half - 2, 0, 4, h); renderer.setScissor(half - 2, 0, 4, h);      // the line between the halves
    renderer.setClearColor(0xffffff); renderer.clear(); renderer.setClearColor(0xcfe9f7);
    renderer.autoClear = true;
    renderer.shadowMap.autoUpdate = true;
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, w, h);
  }
  var spinners = new Set();      // propellers that turn
  function loop() {
    if (flight) flyStep();
    if (spinners.size) { spinners.forEach(function (m) { m.rotation.z += 0.25; }); dirty = true; }
    if (debris.length) stepDebris();
    if (dirty) render();
    requestAnimationFrame(loop);
  }
  window.addEventListener('resize', resize);

  // ---------- grid helpers ----------
  function footprint(typeId, r) {
    var t = TYPE[typeId];
    return (r % 2) ? { w: t.d, d: t.w } : { w: t.w, d: t.d };
  }
  function key(x, y, z) { return x + ',' + y + ',' + z; }
  function inBase(cx, cz) {
    return cx >= baseX0() && cx < baseX0() + base.w && cz >= baseZ0() && cz < baseZ0() + base.d;
  }
  // Every grid cell a piece fills, as [x, level, z]. Most pieces fill their whole box;
  // tire pieces list their own columns, and their tires may reach below the block.
  function cellsOf(typeId, r, x, y, z, cols) {
    var t = TYPE[typeId], out = [];
    (cols || t.cols || [[0, t.w - 1, 0, t.h]]).forEach(function (c) {
      for (var i = c[0]; i <= c[1]; i++) for (var j = c[4] === undefined ? 0 : c[4]; j <= (c[5] === undefined ? t.d - 1 : c[5]); j++) {
        var fi = r === 0 ? i : r === 1 ? j : r === 2 ? t.w - 1 - i : t.d - 1 - j;
        var fj = r === 0 ? j : r === 1 ? t.w - 1 - i : r === 2 ? t.d - 1 - j : i;
        for (var k = c[2]; k < c[3]; k++) out.push([x + fi, y + k, z + fj]);
      }
    });
    return out;
  }
  var DEEP = -24;                // nothing reaches lower than this below the base
  function isFree(typeId, r, x, y, z) {
    return cellsOf(typeId, r, x, y, z).every(function (c) {
      if (c[0] < 0 || c[2] < 0 || c[0] >= N || c[2] >= N || c[1] >= MAXH || c[1] < DEEP) return false;
      if (c[1] < 0 && inBase(c[0], c[2])) return false;       // the base plate is in the way
      return !occ.has(key(c[0], c[1], c[2]));
    });
  }
  // Nothing may float: a piece must stand on the base, or touch another piece above or below it.
  function isHeld(typeId, r, x, y, z) {
    return cellsOf(typeId, r, x, y, z).some(function (c) {
      return (c[1] === 0 && inBase(c[0], c[2])) || occ.has(key(c[0], c[1] - 1, c[2])) || occ.has(key(c[0], c[1] + 1, c[2]));
    });
  }
  function setOcc(b, on) {
    cellsOf(b.t, b.r, b.x, b.y, b.z).forEach(function (c) {
      var kk = key(c[0], c[1], c[2]);
      if (on) occ.set(kk, b.id); else occ.delete(kk);
    });
    studsDirty = pickDirty = true;
  }
  // Big builds stay quick to draw. Plain blocks (bricks and plates) are not drawn one by one: all
  // their bodies go to the graphics card as one batch and all their studs as another, and a stud
  // buried under another plain block is left out altogether. Each block still has its own mesh,
  // kept hidden, for tapping and for the orange outline; a block moved out of place by a hinge is
  // drawn the ordinary way. The sun (with its shadow area) moves up and out as the build grows.
  var studsDirty = false, pickDirty = true, PLAIN = /^[bp]\d+$|^x\d+_\d+[kn]$/;
  var batchMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.0 });
  var unitBox = new THREE.BoxGeometry(1, 1, 1), inkCache = {}, posedIds = new Set(), poseKey = '';
  function batchOf(geo) {
    var o = { geo: geo, mesh: null, cap: 0 };
    o.fit = function (n) {
      if (n <= o.cap) return;
      if (o.mesh) { blockLayer.remove(o.mesh); o.mesh.dispose(); }
      o.cap = Math.ceil(n * 1.3) + 64;
      o.mesh = new THREE.InstancedMesh(geo, batchMat, o.cap);
      o.mesh.castShadow = o.mesh.receiveShadow = true;
      o.mesh.frustumCulled = false;                        // the batch is spread over the whole build
      o.mesh.raycast = function () {};                     // taps are answered by the hidden per-block meshes
      blockLayer.add(o.mesh);
    };
    return o;
  }
  var bodies = batchOf(unitBox), studBatch = batchOf(studGeo), putAt = new THREE.Matrix4();
  // Glass: the plain bricks turn see-through and get thin lines along their edges, so every brick of a
  // packed structure can be told apart (the Tower game).
  var glass = false, wire = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x26323f, transparent: true, opacity: 0.85 }));
  wire.frustumCulled = false; wire.visible = false; wire.raycast = function () {};
  blockLayer.add(wire);
  function setGlass(on) {
    on = !!on;
    if (on === glass) return;
    glass = on;
    batchMat.transparent = on; batchMat.opacity = on ? 0.5 : 1; batchMat.depthWrite = !on; batchMat.needsUpdate = true;
    wire.visible = on;
    studsDirty = true; invalidate();
  }
  function wireFor(plain) {
    var pts = [], E = [[0, 0, 0, 1, 0, 0], [0, 0, 1, 1, 0, 1], [0, 1, 0, 1, 1, 0], [0, 1, 1, 1, 1, 1], [0, 0, 0, 0, 1, 0], [1, 0, 0, 1, 1, 0], [0, 0, 1, 0, 1, 1], [1, 0, 1, 1, 1, 1],
                    [0, 0, 0, 0, 0, 1], [1, 0, 0, 1, 0, 1], [0, 1, 0, 0, 1, 1], [1, 1, 0, 1, 1, 1]];
    plain.forEach(function (b) {
      var f = footprint(b.t, b.r), h = TYPE[b.t].h * U, x = b.x - N / 2 + 0.02, y = b.y * U, z = b.z - N / 2 + 0.02, w = f.w - 0.04, d = f.d - 0.04;
      E.forEach(function (e) { pts.push(x + e[0] * w, y + e[1] * h, z + e[2] * d, x + e[3] * w, y + e[4] * h, z + e[5] * d); });
    });
    wire.geometry.dispose();
    wire.geometry = new THREE.BufferGeometry();
    wire.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  }
  function rebuildBatch() {
    studsDirty = false;
    var byId = {}, top = 0, plain = [], nStuds = 0;
    blocks.forEach(function (b) {
      byId[b.id] = b; top = Math.max(top, (b.y + TYPE[b.t].h) * U);
      var g = meshes.get(b.id), batch = !!g && PLAIN.test(b.t) && !posedIds.has(b.id);
      if (g) {
        var at = batch ? b.x + ',' + b.y + ',' + b.z + ',' + b.r : '';
        if (batch && g.userData.still !== at) {            // a hidden mesh is placed once, not every frame
          g.matrixWorldAutoUpdate = true; g.updateMatrixWorld(true);
        }
        g.userData.still = at; g.visible = !batch; g.matrixWorldAutoUpdate = !batch;
      }
      if (batch) { plain.push(b); nStuds += TYPE[b.t].w * TYPE[b.t].d; }
    });
    bodies.fit(plain.length); studBatch.fit(nStuds);
    if (glass) wireFor(plain);
    var k = 0;
    plain.forEach(function (b, i) {
      var f = footprint(b.t, b.r), h = TYPE[b.t].h, ink = inkCache[b.c] || (inkCache[b.c] = new THREE.Color(b.c));
      putAt.makeScale(f.w - 0.04, h * U, f.d - 0.04).setPosition(b.x - N / 2 + f.w / 2, (b.y + h / 2) * U, b.z - N / 2 + f.d / 2);
      bodies.mesh.setMatrixAt(i, putAt); bodies.mesh.setColorAt(i, ink);
      for (var dx = 0; dx < f.w; dx++) for (var dz = 0; dz < f.d; dz++) {
        var over = byId[occ.get(key(b.x + dx, b.y + h, b.z + dz))];
        if (over && PLAIN.test(over.t)) continue;          // a block sits on this stud
        putAt.makeTranslation(b.x + dx - N / 2 + 0.5, (b.y + h) * U + 0.085, b.z + dz - N / 2 + 0.5);
        studBatch.mesh.setMatrixAt(k, putAt); studBatch.mesh.setColorAt(k, ink); k++;
      }
    });
    [[bodies, plain.length], [studBatch, k]].forEach(function (q) {
      var m = q[0].mesh;
      if (!m) return;
      m.count = q[1]; m.visible = q[1] > 0;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    });
    var s = Math.max(1, (top + 14) / 30), c = sun.shadow.camera;
    sun.position.set(split ? 0 : 14 * s, 30 * s, 10 * s);
    c.left = -28 * s; c.right = 28 * s; c.top = 28 * s; c.bottom = -28 * s; c.far = 80 * s;
    c.updateProjectionMatrix();
  }
  // Let go of anything left floating: it drops straight down until it rests on something.
  // Pieces with nothing beneath them at all are removed. Returns true if anything changed.
  function settle() {
    var changed = false, stuck = {};
    for (var pass = 0; pass < 300; pass++) {
      var cells = {}, ok = {}, queue = [];
      blocks.forEach(function (b) {
        var cs = cells[b.id] = cellsOf(b.t, b.r, b.x, b.y, b.z);
        if (stuck[b.id] || cs.some(function (c) { return c[1] === 0 && inBase(c[0], c[2]); })) { ok[b.id] = true; queue.push(b.id); }
      });
      var touching = function (id) {
        var out = {};
        cells[id].forEach(function (c) {
          [1, -1].forEach(function (s) {
            var o = occ.get(key(c[0], c[1] + s, c[2]));
            if (o !== undefined && o !== id) out[o] = true;
          });
        });
        return Object.keys(out).map(Number);
      };
      while (queue.length) touching(queue.pop()).forEach(function (n) { if (!ok[n]) { ok[n] = true; queue.push(n); } });
      var loose = blocks.filter(function (b) { return !ok[b.id]; });
      if (!loose.length) break;
      // take one group of pieces that hold on to each other and drop it as a whole
      var group = {}, q = [loose[0].id];
      group[loose[0].id] = true;
      while (q.length) touching(q.pop()).forEach(function (n) { if (!ok[n] && !group[n]) { group[n] = true; q.push(n); } });
      var members = loose.filter(function (b) { return group[b.id]; });
      members.forEach(function (b) { removeBlock(b.id, true); });
      var fall = 0, gone = false;
      for (;;) {
        var hit = false, deep = false;
        members.forEach(function (b) {
          cells[b.id].forEach(function (c) {
            var cy = c[1] - fall - 1;
            if (cy < DEEP) deep = true;
            else if ((cy < 0 && inBase(c[0], c[2])) || occ.has(key(c[0], cy, c[2]))) hit = true;
          });
        });
        if (hit) break;
        if (deep) { gone = true; break; }
        fall++;
      }
      changed = changed || gone || fall > 0;
      if (gone) continue;
      members.sort(function (a, b) { return a.y - b.y; }).forEach(function (b) {
        b.y -= fall;
        if (!fall) stuck[b.id] = true;
        addBlock(b, true);
      });
    }
    if (changed) { save(); invalidate(); }
    return changed;
  }
  function poseMesh(g, typeId, r, x, y, z) {
    var f = footprint(typeId, r);
    g.position.set(x - N / 2 + f.w / 2, y * U, z - N / 2 + f.d / 2);
    g.rotation.y = r * Math.PI / 2;
  }

  // ---------- joints ----------
  // A hinge has one degree of freedom: one of its halves turns about the hinge, together with every
  // block connected to that half. The half that leads to the base stays put; if neither does, the
  // second half moves. A hinge whose two sides are tied together, or both held, cannot bend.
  // The grid always holds the straight build; a hinge's angle (`a`, in degrees) only poses it.
  function jointDof(h) {
    var hinge = h && TYPE[h.t].hinge;
    if (!hinge) return null;
    var sides = [0, 1].map(function (k) {
      var cs = cellsOf(h.t, h.r, h.x, h.y, h.z, hinge.cols[k]), set = new Map(), queue = [];
      var push = function (id) {
        if (id === undefined || id === h.id || set.has(id)) return;
        var o = getBlock(id);
        if (o) { set.set(id, o); queue.push(o); }
      };
      var around = function (cells) {
        cells.forEach(function (c) { push(occ.get(key(c[0], c[1] + 1, c[2]))); push(occ.get(key(c[0], c[1] - 1, c[2]))); });
      };
      var onBase = function (cells) { return cells.some(function (c) { return c[1] === 0 && inBase(c[0], c[2]); }); };
      var grounded = false;
      around(cs);
      while (queue.length) {
        var o = queue.pop(), oc = cellsOf(o.t, o.r, o.x, o.y, o.z);
        if (onBase(oc)) grounded = true;
        around(oc);
        unitOf(o.id).forEach(function (u) { push(u.id); });
      }
      return { set: set, grounded: grounded, own: onBase(cs) };
    });
    var tied = false;
    sides[0].set.forEach(function (o, id) { if (sides[1].set.has(id)) tied = true; });
    if (tied || (sides[0].grounded && sides[1].grounded)) return null;
    var k = sides[1].grounded ? 0 : sides[0].grounded ? 1 : (sides[1].own && !sides[0].own) ? 0 : 1;
    return { k: k, ids: sides[k].set };
  }
  // The hinge a tap means: the hinge itself, or the nearest hinge that this block hangs on.
  function jointAt(id) {
    var b = getBlock(id), best = null, size = Infinity;
    if (!b) return null;
    if (TYPE[b.t].hinge) return b;
    blocks.forEach(function (h) {
      var dof = TYPE[h.t].hinge ? jointDof(h) : null;
      if (dof && dof.ids.has(id) && dof.ids.size < size) { best = h; size = dof.ids.size; }
    });
    return best;
  }
  function posed() { return mode === 'joints' || capturing || !!flight; }
  var AXES = { y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
  // Put every mesh where its hinges say. Hinges further out carry the hinges built on them.
  function applyPoses() {
    var bent = [], show = posed(), was = poseKey;
    if (posedIds.size || show) meshes.forEach(function (g) {
      g.matrixAutoUpdate = true; g.updateMatrix();
      (g.userData.halves || []).forEach(function (hf) { hf.matrix.identity(); });
    });
    posedIds.clear(); poseKey = '';
    if (show) posePieces(bent);
    if (poseKey !== was) studsDirty = true;             // blocks went to, or came back from, a pose
  }
  function posePieces(bent) {
    blocks.forEach(function (h) {
      var hinge = TYPE[h.t].hinge, dof = hinge && h.a ? jointDof(h) : null;
      if (!dof) return;
      var g = meshes.get(h.id), py = hinge.y * TYPE[h.t].h * U;
      var local = new THREE.Matrix4().makeTranslation(0, py, 0)
        .multiply(new THREE.Matrix4().makeRotationAxis(AXES[hinge.axis], (dof.k ? 1 : -1) * h.a * Math.PI / 180))
        .multiply(new THREE.Matrix4().makeTranslation(0, -py, 0));
      bent.push({ h: h, dof: dof, local: local, world: g.matrix.clone().multiply(local).multiply(g.matrix.clone().invert()) });
    });
    if (!bent.length) return;
    bent.sort(function (a, b) { return b.dof.ids.size - a.dof.ids.size; });
    meshes.forEach(function (g, id) {
      var m = null;
      bent.forEach(function (j) { if (j.dof.ids.has(id)) m = m ? m.multiply(j.world) : j.world.clone(); });
      if (m) { g.matrix.premultiply(m); g.matrixAutoUpdate = false; posedIds.add(id); poseKey += id + ','; }
    });
    bent.forEach(function (j) { meshes.get(j.h.id).userData.halves[j.dof.k].matrix.copy(j.local); });
  }
  // Pale, glowing copies of every block a hinge has moved, left standing where they are now.
  // The pose game calls this while the model is in the target pose, then puts the hinges back.
  function poseGhosts(color) {
    applyPoses();
    posedIds.forEach(function (id) {
      var blk = getBlock(id), src = meshes.get(id);
      if (!blk || !src || TYPE[blk.t].hinge) return;
      var g = makeBlock(blk.t, color || blk.c, true);
      (g.userData.ghostMats || []).forEach(function (m) { m.emissive = new THREE.Color(0x9fd8ff); m.emissiveIntensity = 0.5; m.opacity = 0.74; });
      g.matrixAutoUpdate = false; g.matrix.copy(src.matrix);
      hintLayer.add(g);
    });
    invalidate();
  }
  var jointSel = null, jointEditing = false;
  function jointOutline(h) {
    var dof = h ? jointDof(h) : null, out = [];
    if (!dof) return out;
    dof.ids.forEach(function (o, id) { var m = meshes.get(id); if (m) out.push(m); });
    out.push(meshes.get(h.id).userData.halves[dof.k]);
    return out;
  }
  function syncJoint() {
    var el = document.getElementById('joint'), h = jointSel && getBlock(jointSel);
    if (!h || mode !== 'joints') { jointSel = null; el.hidden = true; return; }
    var hinge = TYPE[h.t].hinge, range = document.getElementById('joint-angle');
    range.min = hinge.min; range.max = hinge.max; range.value = h.a || 0;
    document.getElementById('joint-val').textContent = (h.a || 0) + '°';
    el.hidden = false;
  }
  function selectJoint(id) { jointSel = id; jointEditing = false; syncJoint(); invalidate(); }
  function setAngle(a) {
    var h = jointSel && getBlock(jointSel);
    if (!h || (h.a || 0) === a) return;
    if (!jointEditing) { pushUndo(); jointEditing = true; }
    if (a) h.a = a; else delete h.a;
    syncJoint(); save(); invalidate();
  }

  // ---------- model edits ----------
  function addBlock(b, quiet) {
    if (!b.id) b.id = nextId++;
    if (typeof b.g === 'number') b.g = [b.g];          // builds saved before groups could nest
    nextId = Math.max(nextId, b.id + 1);
    blocks.push(b);
    setOcc(b, true);
    // A character standing on a seat sits down in it, facing the way the seat faces.
    var seat = TYPE[b.t].person && b.y > 0 ? getBlock(occ.get(key(b.x, b.y - 1, b.z))) : null;
    if (seat && seat.t !== 'v_seat') seat = null;
    var g = makeBlock(b.t, b.c, false, !!seat);
    g.userData.picks.forEach(function (m) { m.userData.id = b.id; });
    if (g.userData.spin) spinners.add(g.userData.spin);
    if (seat) { poseMesh(g, seat.t, seat.r, seat.x, seat.y, seat.z); g.position.y += 0.62; }
    else poseMesh(g, b.t, b.r, b.x, b.y, b.z);
    blockLayer.add(g);
    g.updateMatrixWorld(true);       // so a tap can find it even before the next frame is drawn
    meshes.set(b.id, g);
    if (!quiet) { save(); invalidate(); }
    return b;
  }
  function removeBlock(id, quiet) {
    var i = blocks.findIndex(function (b) { return b.id === id; });
    if (i < 0) return null;
    var b = blocks.splice(i, 1)[0];
    setOcc(b, false);
    var gone = meshes.get(id);
    if (gone.userData.spin) spinners.delete(gone.userData.spin);
    blockLayer.remove(gone);
    meshes.delete(id);
    if (!quiet) { save(); invalidate(); }
    return b;
  }
  function clearBlocks() {
    blocks.slice().forEach(function (b) { removeBlock(b.id, true); });
    save(); invalidate();
  }
  function getBlock(id) { return blocks.find(function (b) { return b.id === id; }); }
  function snapshot() { return JSON.stringify({ v: 2, base: base, blocks: blocks }); }
  function parseState(json) {
    var st = JSON.parse(json);
    if (Array.isArray(st)) {             // first save format: blocks only, on a 24-wide grid
      var shift = (N - 24) / 2;
      st.forEach(function (b) { b.x += shift; b.z += shift; });
      return { base: null, blocks: st };
    }
    return st;
  }
  function restore(json) {
    var st = parseState(json);
    blocks.slice().forEach(function (b) { removeBlock(b.id, true); });
    sel.clear(); hoverId = null;
    if (st.base) setBase(st.base);
    st.blocks.forEach(function (b) {
      if (TYPE[b.t] && isFree(b.t, b.r, b.x, b.y, b.z)) addBlock(b, true);
    });
    settle();
    syncJoint();
    save(); invalidate();
  }
  function pushUndo(snap) {
    undoStack.push(snap || snapshot());
    if (undoStack.length > 100) undoStack.shift();
  }
  function undo() { cancelGesture(); if (undoStack.length) { restore(undoStack.pop()); blip(330); } }
  var noSave = false;          // games use the builder without touching the saved build
  function save() { if (noSave) return; try { localStorage.setItem(SAVE_KEY, snapshot()); } catch (e) {} }
  function load() {
    try {
      var s = localStorage.getItem(SAVE_KEY);
      if (s) restore(s);
    } catch (e) {}
  }

  // ---------- sound ----------
  var actx = null;
  var lastSound = 0;
  function blip(freq) {
    lastSound = performance.now();
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();     // tablets keep sound off until the first touch
      if (freq < 240) {              // "no": two clear falling notes, pitched for small tablet speakers
        [[622, 0], [466, 0.13]].forEach(function (n) {
          var o2 = actx.createOscillator(), g2 = actx.createGain(), t2 = actx.currentTime + n[1];
          o2.type = 'triangle'; o2.frequency.setValueAtTime(n[0], t2);
          g2.gain.setValueAtTime(0.0001, t2); g2.gain.exponentialRampToValueAtTime(0.2, t2 + 0.015); g2.gain.exponentialRampToValueAtTime(0.001, t2 + 0.14);
          o2.connect(g2); g2.connect(actx.destination); o2.start(t2); o2.stop(t2 + 0.15);
        });
        return;
      }
      var o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
      o.type = 'triangle'; o.frequency.setValueAtTime(freq, t);
      o.frequency.exponentialRampToValueAtTime(freq * 0.6, t + 0.08);
      g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + 0.11);
    } catch (e) {}
  }

  // Every button answers with a sound, so a press is felt even when a hand hides the screen.
  // Buttons that already make a sound of their own keep it; all the others get a short click.
  var pressAt = 0, pressed = null;
  document.addEventListener('click', function (e) {     // noted first: the press itself may switch the button off
    pressAt = performance.now();
    pressed = e.target.closest && e.target.closest('button, select, summary, input[type=range]');
    if (pressed && pressed.disabled) pressed = null;
  }, true);
  document.addEventListener('click', function () {
    var el = pressed;
    if (!el || lastSound >= pressAt) return;
    blip(el.closest('#game-nav, #start, #picker, #foot') ? 660 : 560);
  });
  document.addEventListener('change', function (e) {
    if (e.target.tagName === 'SELECT' && performance.now() - lastSound > 150) blip(480);
  });

  // ---------- picking and snapping ----------
  var raycaster = new THREE.Raycaster();
  var ndc = new THREE.Vector2();
  var pickList = [];
  function pick(clientX, clientY) {
    var r = canvas.getBoundingClientRect();
    if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) return null;
    var side = 0;
    if (split) {                              // each half of a split screen is a view of its own
      side = clientX < r.left + r.width / 2 ? -1 : 1;
      splitCamera(side);
      ndc.set(((clientX - r.left - (side < 0 ? 0 : r.width / 2)) / (r.width / 2)) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    } else ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    if (pickDirty) {
      pickDirty = false;
      pickList = [ground];
      meshes.forEach(function (g) { Array.prototype.push.apply(pickList, g.userData.picks); });
    }
    var hit = raycaster.intersectObjects(pickList, false).filter(function (h) { return !side || h.point.x * side > 0; })[0];
    if (!hit) return null;
    var n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    return { point: hit.point, normal: n, id: hit.object.userData.id || null };
  }

  // Where would a block of this type land if dropped at this screen point?
  // It snaps to the stud grid and rests on the first free level at or above the spot.
  function placement(clientX, clientY, typeId, r) {
    var hit = pick(clientX, clientY);
    if (!hit) return null;
    if (hit.id && (getBlock(hit.id) || {}).lock === 2) return null;      // a display model: nothing goes on it
    var f = footprint(typeId, r);
    var top = hit.normal.y > 0.5;
    var px = hit.point.x + (top ? 0 : hit.normal.x * 0.05);
    var pz = hit.point.z + (top ? 0 : hit.normal.z * 0.05);
    var x = Math.round(px + N / 2 - f.w / 2), z = Math.round(pz + N / 2 - f.d / 2);
    x = Math.max(0, Math.min(N - f.w, x));
    z = Math.max(0, Math.min(N - f.d, z));
    var y = top ? Math.max(0, Math.round(hit.point.y / U)) : 0;
    if (TYPE[typeId].cols) {
      // Tire pieces: look close by for a spot where the block sits down and the tires hang free.
      var best = null;
      for (var dx = -2; dx <= 2; dx++) for (var dz = -2; dz <= 2; dz++) {
        var dist = dx * dx + dz * dz;
        if ((!best || dist < best.dist) && isFree(typeId, r, x + dx, y, z + dz) && isHeld(typeId, r, x + dx, y, z + dz)) {
          best = { x: x + dx, y: y, z: z + dz, dist: dist };
        }
      }
      if (best) return best;
    }
    if (hit.normal.y < -0.5) {
      // The underside of a piece: hang the block below it, as high as it will go.
      y = Math.round(hit.point.y / U) - TYPE[typeId].h;
      while (y > DEEP && !isFree(typeId, r, x, y, z)) y--;
      if (!isFree(typeId, r, x, y, z) || !isHeld(typeId, r, x, y, z)) return null;
      if (showcase && x < baseX0() + showcase.w) return null;
      return { x: x, y: y, z: z };
    }
    while (y < MAXH && !isFree(typeId, r, x, y, z)) y++;
    if (!isFree(typeId, r, x, y, z) || !isHeld(typeId, r, x, y, z)) return null;   // no floating pieces
    if (showcase && x < baseX0() + showcase.w) return null;                       // the display side is not for building
    return { x: x, y: y, z: z };
  }

  // ---------- ghost (what is being carried: one block, or several that move together) ----------
  var ghost = null, ghostSpec = null, ghostPos = null;
  function one(t, c, r) { return { items: [{ t: t, c: c, r: r, dx: 0, dy: 0, dz: 0 }] }; }
  // The ghost for a set of placed blocks, measured from the first one (the one that was grabbed).
  function specOf(list, outline) {
    var a = list[0];
    return {
      outline: !!outline,
      items: list.map(function (b) { return { t: b.t, c: b.c, r: b.r, g: b.g && b.g.slice(), a: b.a, dx: b.x - a.x, dy: b.y - a.y, dz: b.z - a.z }; })
    };
  }
  function setGhost(spec) {
    if (ghost) { scene.remove(ghost); ghost.userData.ghostMats.forEach(function (m) { m.dispose(); }); ghost = null; }
    ghostSpec = spec; ghostPos = null;
    if (!spec && dragImg) dragImg.hidden = true;
    if (spec) {
      ghost = new THREE.Group();
      ghost.userData.ghostMats = [];
      spec.items.forEach(function (it) {
        var m = makeBlock(it.t, it.c, true);
        ghost.userData.ghostMats = ghost.userData.ghostMats.concat(m.userData.ghostMats);
        ghost.add(m);
      });
      ghost.visible = false;
      scene.add(ghost);
    }
    invalidate();
  }
  // Where the whole ghost would land: place the grabbed block, then lift until every block fits.
  function unitPlacement(clientX, clientY, spec) {
    var a = spec.items[0], p = placement(clientX, clientY, a.t, a.r);
    if (!p || spec.items.length === 1) return p;
    for (var up = 0; up < MAXH; up++) {
      var ok = true, held = false;
      spec.items.forEach(function (it) {
        var x = p.x + it.dx, y = p.y + up + it.dy, z = p.z + it.dz;
        if (!isFree(it.t, it.r, x, y, z)) ok = false;
        else if (isHeld(it.t, it.r, x, y, z)) held = true;
      });
      if (ok) return held ? { x: p.x, y: p.y + up, z: p.z } : null;
    }
    return null;
  }
  function moveGhost(clientX, clientY) {
    if (!ghost) return;
    showGhostAt(unitPlacement(clientX, clientY, ghostSpec));
  }
  function showGhostAt(pos) {
    ghostPos = pos;
    ghost.visible = !!ghostPos;
    if (ghostPos) ghostSpec.items.forEach(function (it, i) {
      poseMesh(ghost.children[i], it.t, it.r, ghostPos.x + it.dx, ghostPos.y + it.dy, ghostPos.z + it.dz);
    });
    invalidate();
  }
  function newGroupId() { return blocks.reduce(function (m, b) { return Math.max.apply(null, [m].concat(b.g || [])); }, 0) + 1; }
  function dropGhost(undoSnap) {
    if (!ghost || !ghostPos) return null;
    if (!carry && window.BB.canDrop) {                     // a game may refuse a new block too
      var gp = ghostPos, asked = ghostSpec.items.map(function (it) { return { t: it.t, c: it.c, r: it.r, x: gp.x + it.dx, y: gp.y + it.dy, z: gp.z + it.dz }; });
      if (!window.BB.canDrop(asked)) { blip(170); return null; }
    }
    pushUndo(undoSnap);
    var regroup = {}, first = null;
    ghostSpec.items.slice().sort(function (a, b) { return a.dy - b.dy; }).forEach(function (it) {
      var b = { t: it.t, c: it.c, r: it.r, x: ghostPos.x + it.dx, y: ghostPos.y + it.dy, z: ghostPos.z + it.dz };
      if (it.a) b.a = it.a;
      if (it.g && it.g.length) {           // a copy gets group numbers of its own, nested the same way
        b.g = !ghostSpec.regroup ? it.g.slice() : it.g.map(function (k) { return regroup[k] || (regroup[k] = newGroupId() + Object.keys(regroup).length); });
      }
      addBlock(b, true);
      if (it === ghostSpec.items[0]) first = b;
    });
    settle();
    save(); invalidate();
    blip(520 + ghostPos.y * 12);
    hideHint();
    return first;
  }

  // ---------- selection ----------
  // A unit is a block, or all the blocks of a group. Groups can hold groups: a block's `g` lists
  // its groups from the outermost in, and its unit is everything in the same outermost group.
  var sel = new Set(), hoverId = null, carry = null;
  function unitOf(id) {
    var b = getBlock(id);
    if (!b) return [];
    return b.g && b.g.length ? blocks.filter(function (o) { return o.g && o.g[0] === b.g[0]; }) : [b];
  }
  // What moves when a block is picked up: its unit (or the whole selection), plus everything that
  // sits on top of those blocks, and on top of those, and so on.
  function moveSet(id) {
    var set = new Map(), queue = (sel.has(id) ? blocks.filter(function (b) { return sel.has(b.id); }) : unitOf(id)).slice();
    while (queue.length) {
      var b = queue.pop();
      if (!b || set.has(b.id)) continue;
      set.set(b.id, b);
      unitOf(b.id).forEach(function (u) { if (!set.has(u.id)) queue.push(u); });
      cellsOf(b.t, b.r, b.x, b.y, b.z).forEach(function (c) {
        var o = occ.get(key(c[0], c[1] + 1, c[2]));
        if (o !== undefined && o !== b.id && !set.has(o)) queue.push(getBlock(o));
      });
    }
    return Array.from(set.values());
  }
  var HOVER_MODES = { grab: true, select: true, group: true, ungroup: true, joints: true, tap: true };
  function toggleSel(unit) {
    var on = unit.some(function (b) { return !sel.has(b.id); });
    unit.forEach(function (b) { if (on) sel.add(b.id); else sel.delete(b.id); });
    invalidate();
  }
  function clearSel() { if (sel.size || hoverId) { sel.clear(); hoverId = null; invalidate(); } }
  // What gets the orange outline: the selection, the block under the mouse, and blocks being moved.
  function outlineTargets() {
    var ids = new Set(sel), out = [];
    if (mode === 'grab' && !carry) justPut.forEach(function (id) { ids.add(id); });
    if (mode === 'joints') return jointOutline(jointSel ? getBlock(jointSel) : hoverId ? jointAt(hoverId) : null);
    if (hoverId && !carry && HOVER_MODES[mode]) (mode === 'grab' ? moveSet(hoverId) : unitOf(hoverId)).forEach(function (b) { ids.add(b.id); });
    ids.forEach(function (id) { var m = meshes.get(id); if (m) out.push(m); });
    if (ghost && ghost.visible && ghostSpec.outline) out.push(ghost);
    return out;
  }
  // Grab: a click picks blocks up, they follow the pointer, and the next click puts them down.
  // Pressing a block and dragging does the same in one move: it is put down where the pointer lets go.
  function startCarry(id, e) {
    justPut.clear();
    var list = moveSet(id);
    var grabbed = getBlock(id);
    list = [grabbed].concat(list.filter(function (b) { return b !== grabbed; }));
    // The blocks stay exactly where they are until the pointer moves. After that they follow the
    // pointer from the spot they were grabbed by: `off` is the step on screen from the click to the
    // point under the middle of the grabbed block, so the first small move does not make them jump.
    var f = footprint(grabbed.t, grabbed.r), rect = canvas.getBoundingClientRect();
    var foot = new THREE.Vector3(grabbed.x - N / 2 + f.w / 2, grabbed.y * U, grabbed.z - N / 2 + f.d / 2).project(camera);
    carry = {
      snap: snapshot(), list: list,
      home: { x: grabbed.x, y: grabbed.y, z: grabbed.z }, at: { x: e.clientX, y: e.clientY },
      off: { x: rect.left + (foot.x + 1) / 2 * rect.width - e.clientX, y: rect.top + (1 - foot.y) / 2 * rect.height - e.clientY }
    };
    list.forEach(function (b) { removeBlock(b.id, true); });
    sel.clear(); hoverId = null;
    setGhost(specOf(list, true));
    showGhostAt(carry.home);
    document.body.classList.add('moving');
    blip(600);
  }
  // A game may refuse a spot (BB.canDrop): the blocks go back where they came from, with a buzz.
  function refused() {
    var ask = window.BB.canDrop;
    if (!ask || !ghostSpec || !ghostPos) return false;
    var list = ghostSpec.items.map(function (it) { return { t: it.t, c: it.c, r: it.r, x: ghostPos.x + it.dx, y: ghostPos.y + it.dy, z: ghostPos.z + it.dz }; });
    if (ask(list)) return false;
    cancelCarry();
    blip(170);
    return true;
  }
  function endCarry() { carry = null; setGhost(null); document.body.classList.remove('moving'); }
  function carryTo(e) {
    if (e.clientX === carry.at.x && e.clientY === carry.at.y) showGhostAt(carry.home);   // not moved yet
    else moveGhost(e.clientX + carry.off.x, e.clientY + carry.off.y);
  }
  function dropCarry(e) {
    carryTo(e);
    if (!ghostPos) { blip(170); return; }            // cannot go there: keep holding it
    if (refused()) return;
    var first = dropGhost(carry.snap);
    endCarry();
    keepSelected(first);
  }
  // What was just put down stays selected (outlined), so Turn can still turn it where it stands.
  var justPut = new Set();
  function keepSelected(first) {
    justPut.clear();
    if (first && mode === 'grab') unitOf(first.id).forEach(function (b) { justPut.add(b.id); });
    invalidate();
  }
  // Is there a block for Turn to turn? The one just put down, or the only block there is to move.
  function turnable() {
    if (justPut.size && getBlock(justPut.values().next().value)) return true;
    var free = blocks.filter(function (b) { return !isLocked(b.id); });
    if (free.length !== 1) return false;
    keepSelected(free[0]);
    return true;
  }
  function turnSelected() {
    var id = justPut.values().next().value;
    startCarry(id, lastPointer ? { clientX: lastPointer.x, clientY: lastPointer.y } : { clientX: 0, clientY: 0 });
    turnCarried();
    if (!ghostPos) { cancelCarry(); keepSelected(getBlock(id)); blip(170); return; }
    if (refused()) { keepSelected(getBlock(id)); return; }      // a game refuses a turn that leaves the block's place
    var first = dropGhost(carry.snap);
    endCarry();
    keepSelected(first);
  }
  function cancelCarry() {
    if (!carry) return;
    carry.list.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (b) { addBlock(b, true); });
    endCarry();
    save(); invalidate();
  }
  document.getElementById('bin').addEventListener('click', function () {
    if (!carry) return;
    pushUndo(carry.snap);
    endCarry();
    settle(); save(); invalidate();
    blip(260);
  });
  // Group: join the selected units into one. Ungroup: take a unit apart again, one level at a time,
  // so a group made of groups comes apart into those groups.
  function unitKeys(list) {
    var keys = {};
    list.forEach(function (b) { keys[b.g && b.g.length ? 'g' + b.g[0] : 'b' + b.id] = true; });
    return Object.keys(keys);
  }
  function applyGroup() {
    var bs = blocks.filter(function (b) { return sel.has(b.id); });
    var n = unitKeys(bs).length;
    if (n < 2) { if (bs.length) showMsg('Tap two or more blocks to group them.'); return; }
    pushUndo();
    var g = newGroupId();
    bs.forEach(function (b) { b.g = [g].concat(b.g || []); });
    showMsg('Grouped ' + n + ' parts into one.');
    save();
    blip(760);
  }
  function ungroup(list) {
    var bs = list.filter(function (b) { return b.g && b.g.length; });
    if (!bs.length) { showMsg('That is not a group.'); return false; }
    pushUndo();
    bs.forEach(function (b) { b.g = b.g.slice(1); if (!b.g.length) delete b.g; });
    showMsg('Ungrouped into ' + unitKeys(bs).length + ' parts.');
    save(); invalidate();
    blip(380);
    return true;
  }
  function syncGroupButton() {
    var joining = mode === 'group' && unitKeys(blocks.filter(function (b) { return sel.has(b.id); })).length > 1;
    document.querySelector('#t-group em').textContent = joining ? 'Join' : 'Group';
  }

  // ---------- pointer handling ----------
  var down = null;                 // the gesture in progress
  var touches = new Map();         // active pointers on the canvas: two fingers move the view, pinching zooms
  var pinch = null, slide = null;
  var lastPointer = null;

  function cancelGesture() {
    cancelCarry();
    down = null;
    setGhost(null);
  }

  canvas.addEventListener('pointerdown', function (e) {
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2) {
      down = null;
      if (!carry) setGhost(null);
      var p = Array.from(touches.values());
      pinch = { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), mx: (p[0].x + p[1].x) / 2, my: (p[0].y + p[1].y) / 2, radius: cam.radius, theta: cam.theta, phi: cam.phi };
      return;
    }
    if (touches.size > 2) return;
    var hit = carry ? null : pick(e.clientX, e.clientY);
    var fixed = hit && hit.id && isLocked(hit.id);          // game pieces that are not the player's to change
    down = { kind: hit && hit.id && !fixed ? 'block' : 'bg', id: fixed ? null : hit && hit.id, base: !!hit && !hit.id, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
    if (!carry) setGhost(null);
  });

  // A block on its way somewhere never vanishes: wherever it has no place to land (over the menu,
  // or off the base) a picture of it follows the pointer; where it can land, the see-through block
  // shows the spot.
  var dragImg = document.createElement('img');
  dragImg.id = 'dragimg'; dragImg.alt = ''; dragImg.hidden = true;
  document.body.appendChild(dragImg);
  function overCanvas(e) {
    var r = canvas.getBoundingClientRect();
    return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  }
  function floatImg(e, show, of) {
    dragImg.hidden = !show;
    if (!show) return;
    var src = of ? thumbnail(of.t, of.c) : thumbnail(curType, curColor);
    if (dragImg.dataset.src !== src) { dragImg.dataset.src = src; dragImg.src = src; }
    dragImg.style.left = e.clientX + 'px'; dragImg.style.top = e.clientY + 'px';
  }
  function startMenuDrag(e, typeId) {
    cancelGesture();
    selectType(typeId);
    down = { kind: 'menu', x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}       // keep the drag even if the finger slides off the button
  }

  function isLocked(id) { var b = getBlock(id); return !!(b && b.lock) && mode !== 'joints' && mode !== 'tap'; }
  function setHover(id) { if (id && isLocked(id)) id = null; if (id !== hoverId) { hoverId = id; invalidate(); } }

  window.addEventListener('pointermove', function (e) {
    lastPointer = { x: e.clientX, y: e.clientY, type: e.pointerType };
    if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 3) {                              // three fingers slide the view
      var q = Array.from(touches.values()), at = { x: (q[0].x + q[1].x + q[2].x) / 3, y: (q[0].y + q[1].y + q[2].y) / 3 };
      if (slide) panBy(at.x - slide.x, at.y - slide.y);
      slide = at;
      return;
    }
    slide = null;
    if (pinch && touches.size === 2) {
      var p = Array.from(touches.values());
      var d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      var mx = (p[0].x + p[1].x) / 2, my = (p[0].y + p[1].y) / 2;
      // Fingers never stay exactly the same distance apart while they slide, so zooming starts
      // only after a clear pinch: the gap must change by a quarter (and at least 50 px).
      if (!pinch.zoom && Math.abs(d - pinch.d) > Math.max(50, pinch.d * 0.25)) { pinch.zoom = true; pinch.d = d; pinch.radius = cam.radius; }
      if (pinch.zoom) cam.radius = pinch.radius * pinch.d / Math.max(d, 1);
      panBy(mx - pinch.mx, my - pinch.my);                 // two fingers sliding together move the view
      pinch.mx = mx; pinch.my = my;
      return;
    }
    if (!down) {
      var onCanvas = e.pointerType === 'mouse' && e.target === canvas;
      if (carry) {                                   // blocks being moved follow the pointer
        if (e.target === canvas) { carryTo(e); floatImg(e, !ghostPos, carry.list[0]); }
        else floatImg(e, false);
      } else if (onCanvas && mode === 'add') {       // preview of where the current block would go
        if (!ghost) setGhost(one(curType, curColor, curRot));
        moveGhost(e.clientX, e.clientY);
        floatImg(e, !ghostPos);
      } else {
        if (!carry) floatImg(e, false);
        if (ghost) setGhost(null);
        var h = onCanvas && HOVER_MODES[mode] ? pick(e.clientX, e.clientY) : null;
        setHover(h && h.id ? h.id : null);
      }
      return;
    }
    if (!down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) {
      down.moved = true;
      if (carry && down.kind === 'bg' && e.pointerType !== 'mouse') {
        // On a touch screen a block picked up by a tap has no pointer to follow, so the next
        // swipe moves it (it does not turn the view) and letting go puts it down.
        down.kind = 'drag'; carry.off = { x: 0, y: 0 }; carry.at = { x: -1, y: -1 };
      } else if (down.kind === 'store') {                          // out of the storage box
        setGhost({ regroup: true, items: JSON.parse(JSON.stringify(stored[down.idx].items)) });
      } else if (down.kind === 'menu') {
        setGhost(one(curType, curColor, curRot));
      } else if (down.kind === 'block' && mode === 'copy') {        // Copy: carry a copy, leave the block
        var src = getBlock(down.id);
        setCurrent(src.t, src.c, src.r);
        down.kind = 'copy';
        var spec = specOf([src].concat(unitOf(down.id).filter(function (b) { return b !== src; })));
        spec.regroup = true;
        setGhost(spec);
      } else if (down.kind === 'block' && mode === 'grab' && !carry) {   // Grab: dragging a block moves it
        startCarry(down.id, { clientX: down.x, clientY: down.y });
        down.kind = 'drag';
      } else {
        down.kind = 'orbit';                                         // everything else turns the view
      }
    }
    if (!down.moved) return;
    if (down.kind === 'orbit') {
      cam.theta -= (e.clientX - down.lx) * 0.008;
      cam.phi -= (e.clientY - down.ly) * 0.008;
      updateCamera();
      hideHint();
    } else if (down.kind === 'menu' && !overCanvas(e)) {
      showGhostAt(null);
      floatImg(e, true);
    } else if (down.kind === 'drag') {
      carryTo(e);
      floatImg(e, !ghostPos, carry.list[0]);
    } else {
      moveGhost(e.clientX, e.clientY);
      floatImg(e, !ghostPos, down.kind === 'store' && ghostSpec ? ghostSpec.items[0] : undefined);
    }
    down.lx = e.clientX; down.ly = e.clientY;
  });

  function endPointer(e) {
    touches.delete(e.pointerId);
    slide = null;
    if (pinch) {
      if (touches.size < 2) pinch = null;
      else {                                               // back from three fingers to two: start the pinch afresh
        var p = Array.from(touches.values());
        pinch = { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), mx: (p[0].x + p[1].x) / 2, my: (p[0].y + p[1].y) / 2, radius: cam.radius, theta: cam.theta, phi: cam.phi };
      }
      return;
    }
    if (!down) return;
    var d = down; down = null;
    dragImg.hidden = true;
    if (e.type === 'pointercancel') { if (!carry) setGhost(null); return; }

    if (!d.moved) {
      if (d.kind === 'menu' || d.kind === 'store') return;    // a tap on the menu only selects
      if (carry) { dropCarry(e); return; }                // second click: put the blocks down
      if (mode === 'tap') { if (window.BB.onTap) window.BB.onTap(d.id || null); return; }
      var unit = d.id ? unitOf(d.id) : [];
      if (mode === 'grab') {                              // Grab: pick up one block or one group
        if (d.id) startCarry(d.id, e);
      } else if (mode === 'select') {                     // Select only marks blocks, for Group, Paint or Erase
        if (!d.id) clearSel();
        else { toggleSel(unit); blip(600); }
      } else if (mode === 'group') {
        if (d.id) { toggleSel(unit); syncGroupButton(); blip(600); }
      } else if (mode === 'ungroup') {
        if (d.id) ungroup(unit);
      } else if (mode === 'joints') {
        var joint = d.id ? jointAt(d.id) : null;
        if (!joint) { selectJoint(null); if (d.id) showMsg('That block is not on a hinge.'); }
        else if (!jointDof(joint)) { selectJoint(null); showMsg('That hinge cannot bend: both of its sides are held.'); }
        else { selectJoint(joint.id); blip(600); }
      } else if (mode === 'erase' && d.id) {
        pushUndo();
        unit.forEach(function (b) { removeBlock(b.id, true); });
        settle(); save(); invalidate(); blip(260);
      } else if (mode === 'paint' && d.id) {
        if (unit.some(function (b) { return b.c !== curColor; })) {
          pushUndo();
          unit.forEach(function (b) { removeBlock(b.id, true); b.c = curColor; });
          unit.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (b) { addBlock(b, true); });
          save(); invalidate(); blip(700);
        }
      } else if (mode === 'paint' && d.base) {            // tapping the base paints the base
        if (base.c !== curColor) changeBase({ preset: base.preset, w: base.w, d: base.d, c: curColor });
      } else if (mode === 'copy' && d.id) {               // a tap in Copy makes that block the current block
        var picked = getBlock(d.id);
        setCurrent(picked.t, picked.c, picked.r);
        blip(700);
      } else if (mode === 'add') {
        setGhost(one(curType, curColor, curRot));
        moveGhost(e.clientX, e.clientY);
        dropGhost();
        if (e.pointerType !== 'mouse') setGhost(null);
      }
      return;
    }
    if (d.kind === 'orbit') return;
    if (d.kind === 'drag') {                              // let go of a dragged block
      if (!carry) return;
      if (overStore(e)) { storeCarry(); return; }                                  // dropped on the storage box: kept there
      if (!overCanvas(e)) { document.getElementById('bin').click(); return; }     // dropped on the menu: removed
      carryTo(e);
      if (ghostPos && refused()) return;
      if (ghostPos) { dropGhost(carry.snap); endCarry(); } else { cancelCarry(); blip(170); }   // nowhere to land: it goes back
      return;
    }

    if (overStore(e)) {                                    // a new block or a copy dropped on the storage box is kept there
      if (d.kind !== 'store' && ghostSpec) storeSpec(ghostSpec);
      setGhost(null); return;
    }
    if ((d.kind === 'menu' || d.kind === 'store') && !overCanvas(e)) { setGhost(null); return; }      // let go outside the building area: nothing happens
    if (d.kind === 'store') {                              // out of the storage box and onto the build
      moveGhost(e.clientX, e.clientY);
      if (ghostPos && dropGhost()) { stored.splice(d.idx, 1); saveStore(); drawStore(); } else blip(170);
      setGhost(null);
      return;
    }
    moveGhost(e.clientX, e.clientY);                      // dragged in from the menu, or a copy
    dropGhost();
    setGhost(null);
  }
  window.addEventListener('pointerup', endPointer);
  window.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('pointerleave', function () {
    if (!down) dragImg.hidden = true;
    if (!down && ghost && !carry) setGhost(null);
    setHover(null);
  });


  canvas.addEventListener('wheel', function (e) {
    // Trackpad: sliding two fingers moves the view sideways and up or down, as on a touch screen;
    // pinching (which arrives with ctrlKey set) zooms; sliding with Shift held turns the view.
    e.preventDefault();
    var unit = e.deltaMode === 1 ? 16 : 1;
    if (e.ctrlKey || e.metaKey) {
      cam.radius *= Math.exp(e.deltaY * 0.01);
    } else if (!e.shiftKey) {
      panBy(-e.deltaX * unit, -e.deltaY * unit);
    } else {
      cam.theta += e.deltaX * unit * 0.006;
      cam.phi += e.deltaY * unit * 0.006;
    }
    updateCamera();
    hideHint();
  }, { passive: false });
  // Safari reports a trackpad pinch as gesture events instead.
  var gestureRadius = 0;
  canvas.addEventListener('gesturestart', function (e) { e.preventDefault(); gestureRadius = cam.radius; });
  canvas.addEventListener('gesturechange', function (e) {
    e.preventDefault();
    if (touches.size) return;                              // fingers on a touch screen are handled above
    cam.radius = gestureRadius / Math.max(e.scale, 0.05);
    updateCamera();
  });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // ---------- menu ----------
  var thumb = null, thumbCache = {};
  function thumbnail(typeId, color) {
    if (!thumb) {
      thumb = {};
      thumb.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      thumb.r.setSize(264, 216, false);
      thumb.s = new THREE.Scene();
      addLights(thumb.s, false);
      thumb.c = new THREE.PerspectiveCamera(30, 132 / 108, 0.1, 100);
    }
    var t = TYPE[typeId];
    var cacheKey = typeId + color;
    if (thumbCache[cacheKey]) return thumbCache[cacheKey];
    var g = makeBlock(typeId, color, false);
    g.rotation.y = t.thumbRot || (t.shape === 'slope' ? Math.PI : 0);
    thumb.s.add(g);
    var size = t.person ? 2.5 : Math.max(t.w, t.d, t.h * U * 1.6) + (t.id === 'v_prop' ? 1.2 : 0);
    var mid = t.h * U / 2;
    if (t.cols) {                              // tire pieces: fit the whole shape, tires included
      var box = new THREE.Box3().setFromObject(g), dim = box.getSize(new THREE.Vector3());
      size = Math.max(dim.x, dim.z, dim.y * 1.3) * 0.85;
      mid = (box.min.y + box.max.y) / 2;
    }
    var dist = 3.2 + size * 2.1;
    thumb.c.position.set(dist * 0.55, dist * 0.55 + mid, dist * 0.68);
    thumb.c.lookAt(0, mid, 0);
    thumb.r.render(thumb.s, thumb.c);
    var url = thumb.r.domElement.toDataURL('image/png');
    thumb.s.remove(g);
    thumbCache[cacheKey] = url;
    return url;
  }

  // A picture of a whole small build (a list of blocks), for the home screen's background.
  function picture(list) {
    if (!list.length) return '';
    thumbnail(list[0].t, list[0].c);                       // makes sure the little renderer exists
    var group = new THREE.Group();
    list.forEach(function (b) {
      if (!TYPE[b.t]) return;
      var g = makeBlock(b.t, b.c, false);
      poseMesh(g, b.t, b.r || 0, b.x, b.y, b.z);
      group.add(g);
    });
    thumb.s.add(group);
    var box = new THREE.Box3().setFromObject(group), dim = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
    var dist = 3.2 + Math.max(dim.x, dim.z, dim.y * 1.3) * 1.9;
    thumb.c.position.set(mid.x + dist * 0.55, mid.y + dist * 0.5, mid.z + dist * 0.68);
    thumb.c.lookAt(mid);
    thumb.r.render(thumb.s, thumb.c);
    var url = thumb.r.domElement.toDataURL('image/png');
    thumb.s.remove(group);
    return url;
  }

  var blocksEl = document.getElementById('blocks'), colorsEl = document.getElementById('colors');
  var pageEl = document.getElementById('page'), tireOptsEl = document.getElementById('tire-opts');
  // The tire selector: every button sets one choice, and the single block below shows the result.
  var tireSel = { size: 's', count: 2, thin: false, len: 4 };
  var basicThin = false, customSel = { w: 4, d: 2, thin: false };
  var basicOptsEl = document.getElementById('basic-opts'), customOptsEl = document.getElementById('custom-opts');
  function syncBlockOpts() {
    Array.prototype.forEach.call(basicOptsEl.querySelectorAll('button'), function (btn) {
      btn.classList.toggle('on', (btn.dataset.v === 'true') === basicThin);
    });
    Array.prototype.forEach.call(customOptsEl.querySelectorAll('.opt button'), function (btn) {
      btn.classList.toggle('on', (btn.dataset.v === 'true') === customSel.thin);
    });
    var $c = function (k) { return document.getElementById('custom-' + k); };
    var big = Math.max(customSel.w, customSel.d), small = Math.min(customSel.w, customSel.d);
    $c('w-val').textContent = customSel.w; $c('d-val').textContent = customSel.d;
    $c('size-val').textContent = big; $c('aspect-val').textContent = customSel.w + ' × ' + customSel.d;
    if (customDrag) return;                                 // leave a slider alone while it is being moved
    $c('w').value = customSel.w; $c('d').value = customSel.d; $c('size').value = big;
    $c('aspect').value = Math.round((1 - small / big) * 8) * (customSel.w < customSel.d ? -1 : 1);
  }
  // The same two ways to size as the base has: Relative (size and shape) or Absolute (length and width).
  var customDrag = false;
  document.getElementById('custom-mode').addEventListener('change', function (e) {
    document.getElementById('custom-rel').hidden = e.target.value !== 'rel';
    document.getElementById('custom-abs').hidden = e.target.value !== 'abs';
    syncBlockOpts();
  });
  ['size', 'aspect', 'w', 'd'].forEach(function (k) {
    var el = document.getElementById('custom-' + k), val = function (q) { return +document.getElementById('custom-' + q).value; };
    el.addEventListener('input', function () {
      if (k === 'w' || k === 'd') { customSel.w = val('w'); customSel.d = val('d'); }
      else {
        var big = val('size'), a = val('aspect'), small = Math.max(1, Math.round(big * (1 - Math.abs(a) / 8)));
        customSel.w = a < 0 ? small : big; customSel.d = a < 0 ? big : small;
      }
      customDrag = true;
      curType = customId(customSel);
      if (mode !== 'add') setMode('add');
      if (ghost && !down) setGhost(null);
      showPage('custom');
      refreshCurrent();
    });
    el.addEventListener('change', function () { customDrag = false; syncBlockOpts(); });
  });
  Array.prototype.forEach.call(basicOptsEl.querySelectorAll('button'), function (btn) {
    btn.addEventListener('click', function () {
      basicThin = btn.dataset.v === 'true';
      var t = TYPE[curType];
      if (t.page === 'basic') curType = (basicThin ? 'p' : 'b') + t.d + t.w;    // keep the same size selected
      showPage('basic');
      refreshCurrent();
    });
  });
  Array.prototype.forEach.call(customOptsEl.querySelectorAll('button'), function (btn) {
    btn.addEventListener('click', function () {
      customSel.thin = btn.dataset.v === 'true';
      curType = customId(customSel);
      if (mode !== 'add') setMode('add');
      if (ghost && !down) setGhost(null);
      showPage('custom');
      refreshCurrent();
    });
  });
  function onPage(t, page) {
    if (t.page !== page) return false;
    if (page === 'basic') return !!t.thin === basicThin;
    if (page === 'custom') return t.id === customId(customSel);
    if (page === 'tires') return t.id === tireId(tireSel);
    return true;
  }
  function syncTireOpts() {
    Array.prototype.forEach.call(tireOptsEl.querySelectorAll('button'), function (btn) {
      btn.classList.toggle('on', String(tireSel[btn.dataset.k]) === btn.dataset.v);
    });
  }
  Array.prototype.forEach.call(tireOptsEl.querySelectorAll('button'), function (btn) {
    btn.addEventListener('click', function () {
      var k = btn.dataset.k, v = btn.dataset.v;
      tireSel[k] = k === 'size' ? v : k === 'thin' ? v === 'true' : Number(v);
      curType = tireId(tireSel);
      if (mode !== 'add') setMode('add');
      if (ghost && !down) setGhost(null);
      showPage('tires');
      refreshCurrent();
    });
  });
  function buildMenu() {
    COLORS.forEach(function (c) {
      var b = document.createElement('button');
      b.className = 'swatch'; b.style.background = c; b.dataset.color = c;
      b.setAttribute('aria-label', 'color ' + c);
      b.addEventListener('click', function () { selectColor(c); closePops(); });
      colorsEl.appendChild(b);
    });
    PAGES.forEach(function (p) {
      var o = document.createElement('option');
      o.value = p.id; o.textContent = p.name;
      pageEl.appendChild(o);
    });
    pageEl.addEventListener('change', function () { showPage(pageEl.value); });
    showPage(TYPE[curType].page);
  }
  var menuOverride = null;       // games list just the blocks a level needs
  function showPage(page) {
    pageEl.value = page;
    tireOptsEl.hidden = page !== 'tires';
    basicOptsEl.hidden = page !== 'basic';
    customOptsEl.hidden = page !== 'custom';
    blocksEl.classList.toggle('one', page === 'tires' || page === 'custom');
    syncTireOpts(); syncBlockOpts();
    blocksEl.textContent = '';
    if (menuOverride) blocksEl.classList.remove('one');
    (menuOverride ? menuOverride.map(function (id) { return TYPE[id]; }) : TYPES).forEach(function (t) {
      if (!menuOverride && !onPage(t, page)) return;
      var b = document.createElement('button');
      b.className = 'blk'; b.dataset.type = t.id;
      b.innerHTML = '<img alt="" draggable="false"><span></span>';
      b.lastChild.textContent = t.name;
      b.title = t.name; b.setAttribute('aria-label', t.name);
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); startMenuDrag(e, t.id); });
      b.classList.toggle('on', t.id === curType);
      blocksEl.appendChild(b);
    });
    refreshThumbs();
  }
  function refreshThumbs() {
    Array.prototype.forEach.call(blocksEl.children, function (b) {
      b.firstChild.src = thumbnail(b.dataset.type, curColor);
    });
  }
  function selectColor(c) {
    curColor = c;
    Array.prototype.forEach.call(colorsEl.children, function (b) { b.classList.toggle('on', b.dataset.color === c); });
    document.getElementById('color-dot').style.background = c;
    refreshThumbs();
    refreshCurrent();
    if (ghost && !down && !carry) setGhost(null);
  }
  function selectType(id) {
    curType = id;
    Array.prototype.forEach.call(blocksEl.children, function (b) { b.classList.toggle('on', b.dataset.type === id); });
    refreshCurrent();
    if (mode !== 'add') setMode('add');
  }
  // The current block is what Add places. It comes from the block menu, or from a block picked with Copy.
  function setCurrent(typeId, color, rot) {
    curType = typeId; curRot = rot;
    Array.prototype.forEach.call(blocksEl.children, function (b) { b.classList.toggle('on', b.dataset.type === typeId); });
    selectColor(color);
  }
  function refreshCurrent() {
    document.getElementById('current-img').src = thumbnail(curType, curColor);
    document.getElementById('current-name').textContent = TYPE[curType].name;
  }
  document.body.classList.add('mode-add');
  var MODES = ['add', 'grab', 'select', 'group', 'ungroup', 'paint', 'copy', 'erase', 'joints'];
  function setMode(m) {
    cancelCarry();
    justPut.clear();
    if (m !== 'select' && m !== 'group') clearSel();
    else if (hoverId) setHover(null);
    mode = m;
    document.body.classList.toggle('mode-add', m === 'add');      // the Current block card belongs to Add
    selectJoint(null);
    syncGroupButton();
    MODES.forEach(function (k) { document.getElementById('t-' + k).classList.toggle('on', k === m); });
    canvas.style.cursor = { erase: 'not-allowed', paint: 'crosshair', grab: 'grab', select: 'pointer', group: 'pointer', ungroup: 'pointer', joints: 'pointer', tap: 'pointer', copy: 'copy' }[m] || 'default';
    if (ghost && !down) setGhost(null);
  }
  // Turn whatever is being moved a quarter turn about the middle of the grabbed block. It turns
  // where it is, so pressing the Turn button does not drag it over to the toolbar; it goes back to
  // following the pointer on the next move.
  function turnCarried() {
    var was = ghostPos || carry.home, items = ghostSpec.items, fa = footprint(items[0].t, items[0].r);
    var px = was.x + fa.w / 2, pz = was.z + fa.d / 2;
    if ((fa.w - fa.d) % 2) pz += 0.5;                  // keeps every block on the stud grid
    var abs = items.map(function (it) {
      var f = footprint(it.t, it.r), x = was.x + it.dx, z = was.z + it.dz;
      return { t: it.t, c: it.c, g: it.g, a: it.a, r: (it.r + 1) % 4, x: px - pz + z, y: was.y + it.dy, z: pz + px - x - f.w };
    });
    setGhost({
      outline: ghostSpec.outline,
      items: abs.map(function (b) { return { t: b.t, c: b.c, r: b.r, g: b.g, a: b.a, dx: b.x - abs[0].x, dy: b.y - abs[0].y, dz: b.z - abs[0].z }; })
    });
    var p = { x: abs[0].x, y: abs[0].y, z: abs[0].z }, fits = false;
    for (; p.y < MAXH && !fits; p.y++) {
      var ok = true, held = false;
      ghostSpec.items.forEach(function (it) {
        var x = p.x + it.dx, y = p.y + it.dy, z = p.z + it.dz;
        if (!isFree(it.t, it.r, x, y, z)) ok = false; else if (isHeld(it.t, it.r, x, y, z)) held = true;
      });
      if (ok) { fits = held; break; }
    }
    showGhostAt(fits ? p : null);
    if (fits) { carry.home = p; if (lastPointer) carry.at = { x: lastPointer.x, y: lastPointer.y }; }
  }
  function rotate() {
    if (carry) {
      turnCarried();
    } else if (mode === 'grab' && turnable()) {
      turnSelected();
      return;
    } else {
      curRot = (curRot + 1) % 4;                       // the current block, for the next Add
      if (ghostSpec && ghostSpec.items.length === 1) {
        var it = ghostSpec.items[0];
        setGhost(one(it.t, it.c, (it.r + 1) % 4));
        if (lastPointer) moveGhost(lastPointer.x, lastPointer.y);
      }
    }
    blip(440);
  }

  // ---------- base controls ----------
  // Relative: one slider for the size (the longer side) and one for the shape, from long and narrow
  // through square to wide and short. Absolute: width and length, each on its own slider.
  var baseEl = {}, ASPECTS = 8;
  ['mode', 'rel', 'abs', 'size', 'size-val', 'aspect', 'aspect-val', 'w', 'w-val', 'd', 'd-val'].forEach(function (k) { baseEl[k] = document.getElementById('base-' + k); });
  var baseDrag = false;                 // a slider is being moved: leave the sliders alone, and judge the blocks at the end
  function syncBaseUI() {
    if (!baseEl || !baseEl.mode) return;
    baseEl['w-val'].textContent = base.w; baseEl['d-val'].textContent = base.d;
    baseEl['size-val'].textContent = Math.max(base.w, base.d);
    baseEl['aspect-val'].textContent = base.w + ' × ' + base.d;
    if (baseDrag) return;
    baseEl.w.value = base.w; baseEl.d.value = base.d;
    var big = Math.max(base.w, base.d), small = Math.min(base.w, base.d);
    baseEl.size.value = big;
    baseEl.aspect.value = Math.round((1 - small / big) * ASPECTS) * (base.w < base.d ? -1 : 1);
  }
  function changeBase(nb, refit) {
    pushUndo();
    setBase(nb);
    settle();
    save();
    if (refit) { cam.radius = Math.max(base.w, base.d) * 1.1 + 14; updateCamera(); }
    blip(480);
  }
  baseEl.mode.addEventListener('change', function () {
    baseEl.rel.hidden = baseEl.mode.value !== 'rel'; baseEl.abs.hidden = baseEl.mode.value !== 'abs';
    syncBaseUI();
  });
  function sliderBase(rel) {
    if (!rel) return { w: +baseEl.w.value, d: +baseEl.d.value };
    var big = +baseEl.size.value, a = +baseEl.aspect.value, small = Math.max(BASE_MIN, Math.round(big * (1 - Math.abs(a) / ASPECTS) / 2) * 2);
    return a < 0 ? { w: small, d: big } : { w: big, d: small };
  }
  [['size', true], ['aspect', true], ['w', false], ['d', false]].forEach(function (q) {
    baseEl[q[0]].addEventListener('input', function () {
      var nb = sliderBase(q[1]);
      if (nb.w === base.w && nb.d === base.d) return;
      if (!baseDrag) { pushUndo(); baseDrag = true; }
      setBase({ preset: base.preset, w: nb.w, d: nb.d, c: base.c });
      cam.radius = Math.max(cam.radius, Math.max(base.w, base.d) * 1.1 + 14); updateCamera();
    });
    baseEl[q[0]].addEventListener('change', function () {
      if (!baseDrag) return;
      baseDrag = false;
      settle(); save(); syncBaseUI(); blip(480);
    });
  });
  syncBaseUI();

  var clearArmed = 0;
  var clearBtn = document.getElementById('t-clear');
  function disarmClear() {
    clearArmed = 0; clearBtn.classList.remove('warn'); clearBtn.querySelector('em').textContent = 'Clear';
  }
  clearBtn.addEventListener('click', function () {
    if (!blocks.length) return;
    if (!clearArmed) {                 // first tap asks, second tap clears
      clearBtn.classList.add('warn'); clearBtn.querySelector('em').textContent = 'Sure?';
      clearArmed = setTimeout(disarmClear, 3000);
      return;
    }
    clearTimeout(clearArmed); disarmClear();
    pushUndo(); clearBlocks(); blip(200);
  });
  MODES.forEach(function (k) {
    document.getElementById('t-' + k).addEventListener('click', function () {
      if (k === 'ungroup') {
        // with blocks already selected, ungroup them right away; otherwise wait for a tap on a group
        var picked = blocks.filter(function (b) { return sel.has(b.id); });
        if (picked.length) { ungroup(picked); clearSel(); return; }
        setMode('ungroup');
        showMsg('Tap a group to split it into its parts.', 6000);
        return;
      }
      if (k === 'joints') {
        setMode('joints');
        var any = blocks.some(function (b) { return TYPE[b.t].hinge; });
        showMsg(any ? 'Tap a hinge, or something built on one, then set its angle.' : 'Add a hinge from the Joints page first.', 6000);
        return;
      }
      // With blocks selected, Group, Paint and Erase act on the selection at once.
      var chosen = mode === 'select' ? blocks.filter(function (b) { return sel.has(b.id); }) : [];
      if (chosen.length && k === 'group' && unitKeys(chosen).length > 1) { applyGroup(); clearSel(); return; }
      if (chosen.length && k === 'paint') {
        if (chosen.some(function (b) { return b.c !== curColor; })) {
          pushUndo();
          chosen.forEach(function (b) { removeBlock(b.id, true); b.c = curColor; });
          chosen.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (b) { addBlock(b, true); });
          save(); invalidate(); blip(700);
        }
        return;
      }
      if (chosen.length && k === 'erase') {
        pushUndo();
        chosen.forEach(function (b) { removeBlock(b.id, true); });
        clearSel(); settle(); save(); invalidate(); blip(260);
        return;
      }
      if (k !== 'group') { setMode(k); return; }
      if (mode === 'group') { applyGroup(); setMode('select'); return; }     // second press: join
      setMode('group');
      showMsg('Tap the blocks to group, then press Group again.', 6000);
    });
  });
  document.getElementById('joint-angle').addEventListener('input', function (e) { setAngle(Number(e.target.value)); });
  document.getElementById('joint-angle').addEventListener('change', function () { jointEditing = false; });
  document.getElementById('joint-reset').addEventListener('click', function () { jointEditing = false; setAngle(0); jointEditing = false; });
  document.getElementById('t-rotate').addEventListener('click', rotate);
  document.getElementById('t-undo').addEventListener('click', undo);

  window.addEventListener('keydown', function (e) {
    if (e.target && e.target.type === 'range') return;      // arrow keys there move the slider
    var k = e.key.toLowerCase();
    if (k === 'r') rotate();
    else if (k === 'z') undo();
    else if (k === 'escape') { cancelGesture(); document.getElementById('models').hidden = true; }
    else if (k === 'arrowleft') { cam.theta -= 0.1; updateCamera(); }
    else if (k === 'arrowright') { cam.theta += 0.1; updateCamera(); }
    else if (k === 'arrowup') { cam.phi -= 0.06; updateCamera(); }
    else if (k === 'arrowdown') { cam.phi += 0.06; updateCamera(); }
  });

  var hintEl = document.getElementById('hint'), msgTimer = 0;
  function hideHint() { if (!msgTimer) hintEl.classList.add('gone'); }
  function showMsg(text, ms) {
    clearTimeout(msgTimer);
    hintEl.textContent = text; hintEl.classList.remove('gone');
    msgTimer = setTimeout(function () { msgTimer = 0; hintEl.classList.add('gone'); }, ms || 4000);
  }

  // ---------- saving a photo or a flyby movie ----------
  // Only the 3D canvas is captured, so menus and buttons never appear in the result.
  var flight = null, lastSave = null;
  function stamp() {
    var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
  }
  function download(blob, name) {
    lastSave = { name: name, size: blob.size, type: blob.type };
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
  }
  // Render at up to 1920 x 1080 with even pixel sizes (video encoders need even sizes).
  function captureSize(on) {
    if (!on) { renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); resize(); return; }
    var aspect = canvas.clientWidth / canvas.clientHeight;
    var h = 1080, w = Math.round(h * aspect / 2) * 2;
    if (w > 1920) { w = 1920; h = Math.round(w / aspect / 2) * 2; }
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
  }
  function savePhoto() {
    if (flight) return;
    cancelGesture();
    captureSize(true);
    capturing = true; render(); capturing = false; invalidate();
    canvas.toBlob(function (blob) {
      download(blob, 'blocks-' + stamp() + '.jpg');
      showMsg('Photo saved to your downloads.');
    }, 'image/jpeg', 0.92);
    captureSize(false);
    blip(880);
  }
  // Where the build is, so the camera can circle it.
  function buildBounds() {
    var b = { x0: baseX0(), x1: baseX0() + base.w, z0: baseZ0(), z1: baseZ0() + base.d, top: 0 };
    blocks.forEach(function (k) {
      var f = footprint(k.t, k.r);
      b.x0 = Math.min(b.x0, k.x); b.x1 = Math.max(b.x1, k.x + f.w);
      b.z0 = Math.min(b.z0, k.z); b.z1 = Math.max(b.z1, k.z + f.d);
      b.top = Math.max(b.top, (k.y + TYPE[k.t].h) * U);
    });
    return b;
  }
  function movieType() {
    var types = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
    if (!window.MediaRecorder || !canvas.captureStream) return null;
    for (var i = 0; i < types.length; i++) if (MediaRecorder.isTypeSupported(types[i])) return types[i];
    return null;
  }
  function saveMovie(seconds) {
    if (flight) return;
    var type = movieType();
    if (!type) { showMsg('This browser cannot record movies.'); return; }
    cancelGesture();
    captureSize(true);
    var b = buildBounds();
    var chunks = [];
    var rec = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 8000000 });
    rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = function () {
      var f = flight; flight = null;
      cam.theta = f.cam.theta; cam.phi = f.cam.phi; cam.radius = f.cam.radius; cam.target.copy(f.cam.target);
      captureSize(false); updateCamera();
      document.body.classList.remove('filming');
      var mp4 = type.indexOf('mp4') > 0;
      download(new Blob(chunks, { type: mp4 ? 'video/mp4' : 'video/webm' }), 'blocks-' + stamp() + (mp4 ? '.mp4' : '.webm'));
      showMsg(mp4 ? 'Movie saved to your downloads.' : 'This browser cannot make MP4, so the movie was saved as WebM.', 6000);
    };
    flight = {
      rec: rec, t0: performance.now(), dur: (seconds || 8) * 1000, done: false,
      cam: { theta: cam.theta, phi: cam.phi, radius: cam.radius, target: cam.target.clone() },
      target: new THREE.Vector3((b.x0 + b.x1) / 2 - N / 2, Math.max(1, b.top * 0.4), (b.z0 + b.z1) / 2 - N / 2),
      radius: Math.max(b.x1 - b.x0, b.z1 - b.z0, b.top * 1.5) * 1.15 + 12
    };
    document.body.classList.add('filming');
    flyStep();
    rec.start();
    blip(660);
  }
  // One full circle around the build, rising and dipping a little, closest at the halfway point.
  function flyStep() {
    var f = flight, p = Math.min(1, (performance.now() - f.t0) / f.dur);
    var ease = p * p * (3 - 2 * p);
    cam.target.copy(f.target);
    cam.theta = f.cam.theta + ease * Math.PI * 2;
    cam.phi = 1.02 - 0.22 * Math.sin(p * Math.PI);
    cam.radius = f.radius * (1 - 0.14 * Math.sin(p * Math.PI));
    updateCamera();
    if (p >= 1 && !f.done) { f.done = true; render(); setTimeout(function () { f.rec.stop(); }, 120); }
  }

  // ---------- File: new, open, save ----------
  function fitCamera() { cam.radius = Math.max(base.w, base.d) * 1.1 + 14; cam.target.set(0, 2.5, 0); updateCamera(); }
  function newBuild() {
    cancelGesture();
    pushUndo();
    clearBlocks();
    setBase({ preset: 'ground', w: BASES.ground.w, d: BASES.ground.d, c: BASES.ground.c });
    save(); fitCamera();
    showMsg('New build. Undo brings the old one back.');
  }
  function saveBuild() {
    cancelGesture();
    download(new Blob([snapshot()], { type: 'application/json' }), 'blocks-' + stamp() + '.json');
    showMsg('Build saved to your downloads.');
  }
  function openBuild(text, name) {
    try {
      var st = parseState(text);
      if (!st || !Array.isArray(st.blocks)) throw new Error('not a build');
    } catch (e) { showMsg('That file is not a Blocks build.', 5000); return; }
    cancelGesture();
    pushUndo();
    restore(text);
    fitCamera();
    hideHint();
    showMsg('Opened ' + name + '.');
  }
  // ---------- support for the games (games.js) ----------
  // A display: a plate of its own, off the building grid, with a model on it to look at. It can
  // stand anywhere and at any angle, and nothing on it can be touched.
  var displayLayer = new THREE.Group();
  scene.add(displayLayer);
  // Tumble: blocks that give way fall off the build. Each is taken out of the model at once and a loose
  // copy of it is thrown outwards, turning as it drops, bounces on the table and is cleared away.
  var debrisLayer = new THREE.Group(), debris = [], debrisAt = 0;
  scene.add(debrisLayer);
  function clearDebris() { while (debrisLayer.children.length) debrisLayer.remove(debrisLayer.children[0]); debris = []; }
  function tumble(ids) {
    var list = ids.map(getBlock).filter(Boolean), mx = 0, mz = 0;
    if (!list.length) return;
    list.forEach(function (b) { var f = footprint(b.t, b.r); mx += b.x + f.w / 2; mz += b.z + f.d / 2; });
    mx = mx / list.length - N / 2; mz = mz / list.length - N / 2;
    list.forEach(function (b) {
      var f = footprint(b.t, b.r), hgt = TYPE[b.t].h * U, g = makeBlock(b.t, b.c, false, false), pivot = new THREE.Group();
      poseMesh(g, b.t, b.r, b.x, b.y, b.z);
      pivot.position.set(b.x + f.w / 2 - N / 2, b.y * U + hgt / 2, b.z + f.d / 2 - N / 2);
      g.position.sub(pivot.position);
      pivot.add(g); debrisLayer.add(pivot);
      var ox = pivot.position.x - mx, oz = pivot.position.z - mz, far = Math.sqrt(ox * ox + oz * oz) || 1, push = 1.5 + Math.random() * 3.5;
      if (far < 0.5) { var t = Math.random() * 6.283; ox = Math.cos(t); oz = Math.sin(t); far = 1; }
      debris.push({
        o: pivot, wait: Math.random() * 0.18 + Math.min(0.25, b.y * 0.006), age: 0, rest: Math.max(f.w, f.d, hgt) * 0.3,
        vx: ox / far * push + (Math.random() - 0.5) * 2, vy: Math.random() * 2, vz: oz / far * push + (Math.random() - 0.5) * 2,
        ax: (Math.random() - 0.5) * 9, ay: (Math.random() - 0.5) * 5, az: (Math.random() - 0.5) * 9
      });
      removeBlock(b.id, true);
    });
    debrisAt = performance.now();
    invalidate();
  }
  function stepDebris() {
    var now = performance.now(), dt = Math.min(0.05, (now - debrisAt) / 1000), floor = table.position.y + 0.2;
    debrisAt = now;
    debris = debris.filter(function (d) {
      d.age += dt;
      if (d.age < d.wait) return true;
      d.vy -= 34 * dt;
      var p = d.o.position;
      p.x += d.vx * dt; p.y += d.vy * dt; p.z += d.vz * dt;
      d.o.rotation.x += d.ax * dt; d.o.rotation.y += d.ay * dt; d.o.rotation.z += d.az * dt;
      if (p.y < floor + d.rest && d.vy < 0) {              // it hits the table: a low bounce, slower each time
        p.y = floor + d.rest; d.vy = -d.vy * 0.32; d.vx *= 0.6; d.vz *= 0.6; d.ax *= 0.5; d.ay *= 0.5; d.az *= 0.5;
        if (d.vy < 1.2) { d.vy = 0; d.ax = d.ay = d.az = 0; d.vx *= 0.3; d.vz *= 0.3; }
      }
      if (d.age > 2.6) { debrisLayer.remove(d.o); return false; }
      return true;
    });
    dirty = true;
  }
  // Clues: soft yellow balls that mark roughly where to look. Each is { x, y, z (studs and levels), r (studs) }.
  var clueLayer = new THREE.Group(), clueGeo = new THREE.SphereGeometry(1, 28, 18);
  var clueMat = new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: 0.28, depthWrite: false, depthTest: false });      // drawn over the model, so it shows even when the spot is hidden
  scene.add(clueLayer);
  function setClues(list) {
    while (clueLayer.children.length) clueLayer.remove(clueLayer.children[0]);
    (list || []).forEach(function (c) {
      var m = new THREE.Mesh(clueGeo, clueMat);
      m.position.set(c.x - N / 2, c.y * U, c.z - N / 2); m.scale.setScalar(c.r); m.renderOrder = 5;
      clueLayer.add(m);
    });
    invalidate();
  }
  function setDisplay(d) {
    while (displayLayer.children.length) displayLayer.remove(displayLayer.children[0]);
    invalidate();
    if (!d) return;
    var grp = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: d.c, roughness: 0.6 });
    var plate = new THREE.Mesh(new THREE.BoxGeometry(d.w, 0.3, d.d), mat);
    plate.position.y = -0.15; plate.receiveShadow = true;
    grp.add(plate);
    var studs = new THREE.InstancedMesh(studGeo, mat, d.w * d.d), m = new THREE.Matrix4(), k = 0;
    for (var i = 0; i < d.w; i++) for (var j = 0; j < d.d; j++) {
      m.makeTranslation(i - d.w / 2 + 0.5, 0.085, j - d.d / 2 + 0.5);
      studs.setMatrixAt(k++, m);
    }
    studs.receiveShadow = true;
    grp.add(studs);
    d.blocks.forEach(function (b) {
      var g = makeBlock(b.t, b.c, false), f = footprint(b.t, b.r || 0);
      g.position.set(b.x - d.w / 2 + f.w / 2, b.y * U, b.z - d.d / 2 + f.d / 2);
      g.rotation.y = (b.r || 0) * Math.PI / 2;
      grp.add(g);
    });
    grp.position.set(d.px, 0, d.pz);
    grp.rotation.y = d.rot || 0;
    displayLayer.add(grp);
  }
  function fitAll() {
    fitCamera();
    var span = 0;
    blocks.forEach(function (b) {
      var f = footprint(b.t, b.r);
      span = Math.max(span, Math.abs(b.x - N / 2) * 2, Math.abs(b.x + f.w - N / 2) * 2, Math.abs(b.z - N / 2) * 2, Math.abs(b.z + f.d - N / 2) * 2, (b.y + TYPE[b.t].h) * U * 1.6);
    });
    if (split) {                              // one model in half the screen
      span = 0;
      blocks.forEach(function (b) {
        var f = footprint(b.t, b.r), mid = N / 2 + (b.x + f.w / 2 < N / 2 ? -split : split);
        span = Math.max(span, Math.abs(b.x - mid) * 2, Math.abs(b.x + f.w - mid) * 2, Math.abs(b.z - N / 2) * 2, Math.abs(b.z + f.d - N / 2) * 2, (b.y + TYPE[b.t].h) * U * 1.6);
      });
      var narrow = (canvas.clientWidth / 2) / (canvas.clientHeight || 1);
      cam.radius = (span * 1.1 + 12) * Math.max(1, 1.1 / narrow);
    } else cam.radius = Math.max(cam.radius, span * 1.1 + 12);
    updateCamera();
  }
  var stash = null;
  function gameMode(on) {
    cancelGesture();
    if (on && !noSave) { stash = snapshot(); noSave = true; }
    else if (!on && noSave) {
      menuOverride = null; setHints([]); window.BB.onTap = null; window.BB.canDrop = null; storageGame(null); showcase = null; setDisplay(null); setSplit(0); setClues([]); clearDebris(); setGlass(false);
      restore(stash);
      noSave = false; save();
      setMode('add'); showPage(pageEl.value); setMenu(menuPref); fitCamera();
    }
    undoStack.length = 0;
    document.body.classList.toggle('game', !!on);
    if (on) { clearTimeout(msgTimer); msgTimer = 0; hintEl.classList.add('gone'); }      // the building tip is not for games
    resize();
  }
  // Would every other block still be held up if these were taken away?
  function supportedWithout(ids) {
    var skip = {}, ok = {}, queue = [], cells = {};
    ids.forEach(function (id) { skip[id] = true; });
    blocks.forEach(function (b) {
      if (skip[b.id]) return;
      cells[b.id] = cellsOf(b.t, b.r, b.x, b.y, b.z);
      if (cells[b.id].some(function (c) { return c[1] === 0 && inBase(c[0], c[2]); })) { ok[b.id] = true; queue.push(b.id); }
    });
    while (queue.length) {
      cells[queue.pop()].forEach(function (c) {
        [1, -1].forEach(function (s) {
          var o = occ.get(key(c[0], c[1] + s, c[2]));
          if (o !== undefined && !skip[o] && !ok[o]) { ok[o] = true; queue.push(o); }
        });
      });
    }
    return blocks.every(function (b) { return skip[b.id] || ok[b.id]; });
  }
  function restsOn(id) {
    var b = getBlock(id);
    return cellsOf(b.t, b.r, b.x, b.y, b.z).some(function (c) {
      var o = occ.get(key(c[0], c[1] - 1, c[2]));
      return (c[1] === 0 && inBase(c[0], c[2])) || (o !== undefined && o !== id);
    });
  }
  function capture() {
    capturing = true; render(); capturing = false;
    var url = canvas.toDataURL('image/jpeg', 0.8);
    invalidate();
    return url;
  }

  // ---------- File: pre-set models ----------
  var MODELS = window.BLOCK_MODELS || [], modelsEl = document.getElementById('models');
  function openModel(m) {
    cancelGesture();
    pushUndo();
    restore(JSON.stringify({ v: 2, base: m.base, blocks: m.blocks }));
    fitCamera();
    var span = 0, top = 0;                          // models may reach past their base: step back to see all of it
    blocks.forEach(function (b) {
      top = Math.max(top, (b.y + TYPE[b.t].h) * U);
      var f = footprint(b.t, b.r);
      span = Math.max(span, Math.abs(b.x - N / 2) * 2, Math.abs(b.x + f.w - N / 2) * 2, Math.abs(b.z - N / 2) * 2, Math.abs(b.z + f.d - N / 2) * 2, (b.y + TYPE[b.t].h) * U * 1.6);
    });
    cam.target.y = Math.max(2.5, top * 0.4);        // look at the middle of a tall model
    cam.radius = Math.max(cam.radius, span * 1.1 + 12 + Math.min(top, 20) * 0.6); updateCamera();
    setMode(m.joints ? 'joints' : mode === 'joints' ? 'add' : mode);
    hideHint();
    showMsg(m.joints ? 'Opened ' + m.name + '. Tap a part that moves to change its angle.' : 'Opened ' + m.name + '.', 5000);
  }
  MODELS.forEach(function (m) {
    if (m.hidden) return;
    var b = document.createElement('button');
    b.textContent = m.name;
    b.addEventListener('click', function () { modelsEl.hidden = true; openModel(m); });
    document.getElementById(m.joints ? 'models-joints' : 'models-plain').appendChild(b);
  });
  modelsEl.addEventListener('click', function (e) { if (e.target === modelsEl || e.target.id === 'models-close') modelsEl.hidden = true; });
  var fileEl = document.getElementById('f-file');
  fileEl.addEventListener('change', function () {
    var f = fileEl.files[0];
    if (!f) return;
    var reader = new FileReader();
    reader.onload = function () { openBuild(String(reader.result), f.name); };
    reader.readAsText(f);
    fileEl.value = '';
  });
  [['f-new', newBuild], ['f-models', function () { modelsEl.hidden = false; }], ['f-open', function () { fileEl.click(); }], ['f-save', saveBuild], ['f-image', savePhoto], ['f-movie', function () { saveMovie(); }]]
    .forEach(function (a) { document.getElementById(a[0]).addEventListener('click', function () { closePops(); a[1](); }); });

  // ---------- Color, Base and File pop-ups ----------
  function closePops() {
    Array.prototype.forEach.call(document.querySelectorAll('.pop'), function (p) { p.hidden = true; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-pop]'), function (b) { b.classList.remove('on'); });
    document.body.classList.remove('pop-open');
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-pop]'), function (btn) {
    btn.addEventListener('click', function () {
      var pop = document.getElementById('pop-' + btn.dataset.pop), open = pop.hidden;
      closePops();
      pop.hidden = !open;
      btn.classList.toggle('on', open);
      document.body.classList.toggle('pop-open', open);      // the menu behind a pop-up fades, so the pop-up stands out
    });
  });
  document.addEventListener('pointerdown', function (e) {
    if (!e.target.closest('.pop, [data-pop]')) closePops();
  });
  // The Colors frame folds down to its title bar, and remembers that.
  var COLORS_KEY = 'block_builder_colors_closed', colorsFrame = document.getElementById('colors-frame');
  try { colorsFrame.classList.toggle('closed', localStorage.getItem(COLORS_KEY) === '1'); } catch (e) {}
  document.getElementById('colors-head').addEventListener('click', function () {
    var closed = colorsFrame.classList.toggle('closed');
    try { localStorage.setItem(COLORS_KEY, closed ? '1' : '0'); } catch (e) {}
  });

  // ---------- the logo: "BLOCKS" laid in bricks ----------
  // Each letter is a small wall, seen from the front: runs of studs in a bold 6 x 7 pattern become
  // bricks one to three studs long, each nudged a little sideways so the edges are jagged. Every brick
  // takes its own color from a small cool set.
  (function () {
    var FONT = {
      B: ['11111.', '111111', '11..11', '11111.', '11..11', '111111', '11111.'],
      L: ['11....', '11....', '11....', '11....', '11....', '111111', '111111'],
      O: ['.1111.', '111111', '11..11', '11..11', '11..11', '111111', '.1111.'],
      C: ['.11111', '111111', '11....', '11....', '11....', '111111', '.11111'],
      K: ['11..11', '11.11.', '1111..', '111...', '1111..', '11.11.', '11..11'],
      U: ['11..11', '11..11', '11..11', '11..11', '11..11', '111111', '.1111.'],
      I: ['111111', '111111', '..11..', '..11..', '..11..', '111111', '111111'],
      D: ['11111.', '111111', '11..11', '11..11', '11..11', '111111', '11111.'],
      E: ['111111', '111111', '11....', '1111..', '11....', '111111', '111111'],
      R: ['11111.', '111111', '11..11', '11111.', '1111..', '11.11.', '11..11'],
      T: ['111111', '111111', '..11..', '..11..', '..11..', '..11..', '..11..'],
      S: ['.11111', '111111', '11....', '.1111.', '....11', '111111', '11111.'],
      A: ['.1111.', '111111', '11..11', '111111', '111111', '11..11', '11..11'],
      G: ['.11111', '111111', '11....', '11.111', '11..11', '111111', '.1111.'],
      M: ['11..11', '111111', '111111', '11..11', '11..11', '11..11', '11..11']
    };
    var INK = ['#3a3d44', '#f4f4f0', '#a3a8b0', '#2166c9', '#4db8e8'];      // black, white, gray, blue, light blue
    var seed = 7, share = 0.7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var C = 10, H = 9, out = [];
    function shade(hex, k) {
      var n = parseInt(hex.slice(1), 16), f = function (v) { return Math.max(0, Math.min(255, Math.round(v * k))); };
      return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')';
    }
    function letter(ch, x0, y0) {
      var rows = FONT[ch];
      rows.forEach(function (row, r) {
        for (var c = 0; c < row.length; c++) {
          if (row[c] !== '1') continue;
          var len = 1, most = 1 + Math.floor(rnd() * 3);
          while (len < most && row[c + len] === '1') len++;
          var k = rnd() < share ? 0 : 1 + Math.floor(rnd() * (INK.length - 1));     // most bricks take the first color, the rest any of the others
          var x = x0 + c * C + (rnd() - 0.5) * 1.0, y = y0 + r * H, w = len * C - 0.8, ink = INK[k];
          for (var i = 0; i < len; i++) {                      // studs show wherever nothing sits on top
            if (r > 0 && rows[r - 1][c + i] === '1') continue;
            out.push('<rect x="' + (x + i * C + 2.4).toFixed(1) + '" y="' + (y - 2.2) + '" width="5" height="3" rx="1" fill="' + ink + '" stroke="' + shade(ink, 0.6) + '" stroke-width="0.7"/>');
          }
          out.push('<rect x="' + x.toFixed(1) + '" y="' + y + '" width="' + w.toFixed(1) + '" height="' + (H - 0.6) + '" rx="1.3" fill="' + ink + '" stroke="' + shade(ink, 0.6) + '" stroke-width="0.8"/>');
          out.push('<rect x="' + (x + 1).toFixed(1) + '" y="' + (y + 1) + '" width="' + (w - 2).toFixed(1) + '" height="1.6" rx="0.8" fill="#fff" opacity="0.35"/>');
          c += len - 1;
        }
      });
    }
    var PITCH = 7.4 * C;
    // words (one per line) in bricks: `inks` lists the colors, the first of which takes `main` of the bricks
    function brickWords(words, inks, main, start) {
      var longest = Math.max.apply(null, words.map(function (w) { return w.length; })), wide = longest * PITCH - 1.4 * C;
      INK = inks; share = main; seed = start; out = [];
      words.forEach(function (word, line) {
        var x0 = (wide - (word.length * PITCH - 1.4 * C)) / 2;
        word.split('').forEach(function (ch, i) { letter(ch, x0 + i * PITCH, 4 + line * (7 * H + 10)); });
      });
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 0 ' + (wide + 6) + ' ' + (words.length * (7 * H + 10) - 4) + '">' + out.join('') + '</svg>';
    }
    window.BBWords = brickWords;
    var svg = brickWords(['BLOCKS'], INK, 0.7, 7);
    Array.prototype.forEach.call(document.querySelectorAll('.logo'), function (el) { el.innerHTML = svg; });
  })();

  // ---------- start ----------
  (function () {
    var pickEl = document.getElementById('backdrop'), saved = null;
    Object.keys(BACKDROPS).forEach(function (k) {
      var o = document.createElement('option');
      o.value = k; o.textContent = BACKDROPS[k];
      pickEl.appendChild(o);
    });
    pickEl.addEventListener('change', function () { setBackdrop(pickEl.value, true); blip(480); });
    try { saved = localStorage.getItem(BACKDROP_KEY); } catch (e) {}
    setBackdrop(saved);
  })();
  buildMenu();
  selectColor(curColor);
  selectType(curType);
  resize();
  updateCamera();
  load();
  cam.radius = Math.max(base.w, base.d) * 1.1 + 14;
  updateCamera();
  if (blocks.length) hideHint();
  if (!/[?&]noloop\b/.test(location.search)) loop();

  // Test hook, in the style of the other games in this folder.

  // ---------- the storage box ----------
  // A place to put blocks aside without losing them. Whatever is dragged onto the box (one block,
  // a stack, a group) waits there as a small picture and can be dragged back out onto the build.
  var STORE_KEY = 'block_builder_storage', STORE_MAX = 24, stored = [];
  try { stored = JSON.parse(localStorage.getItem(STORE_KEY)) || []; } catch (e) {}
  stored = stored.filter(function (s) { return s && s.items && s.items.length && s.items.every(function (it) { return TYPE[it.t]; }); });
  var storeEl = document.getElementById('storage'), storeList = document.getElementById('storage-list');
  var storeStash = null;        // the builder's own box, set aside while a game borrows the storage box
  function storageGame(list) {
    if (list) { if (!storeStash) storeStash = stored; stored = JSON.parse(JSON.stringify(list)); }
    else if (storeStash) { stored = storeStash; storeStash = null; }
    else return;
    document.body.classList.toggle('game-storage', !!list);
    drawStore();
  }
  function saveStore() { if (storeStash) return; try { localStorage.setItem(STORE_KEY, JSON.stringify(stored)); } catch (e) {} }
  function drawStore() {
    storeList.textContent = '';
    stored.forEach(function (spec, i) {
      var s = document.createElement('button');
      s.className = 'slot'; s.title = 'Drag back onto the build';
      s.innerHTML = '<img alt="" draggable="false">' + (spec.items.length > 1 ? '<b>' + spec.items.length + '</b>' : '');
      s.firstChild.src = thumbnail(spec.items[0].t, spec.items[0].c);
      s.addEventListener('pointerdown', function (e) {
        if (carry) return;
        e.preventDefault(); cancelGesture();
        down = { kind: 'store', idx: i, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
        try { s.setPointerCapture(e.pointerId); } catch (err) {}
      });
      storeList.appendChild(s);
    });
  }
  function overStore(e) {
    if (!storeEl.offsetParent) return false;
    var r = storeEl.getBoundingClientRect();
    return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  }
  function storeSpec(spec) {
    if (stored.length >= STORE_MAX) { showMsg('The storage box is full.'); blip(170); return false; }
    stored.push({ items: spec.items.map(function (it) { return { t: it.t, c: it.c, r: it.r, g: it.g, a: it.a, dx: it.dx, dy: it.dy, dz: it.dz }; }) });
    saveStore(); drawStore(); blip(520);
    return true;
  }
  function storeCarry() {
    if (!carry) return;
    if (stored.length >= STORE_MAX) { cancelCarry(); showMsg('The storage box is full.'); blip(170); return; }
    var spec = specOf(carry.list);
    pushUndo(carry.snap);
    endCarry();
    settle(); save(); invalidate();
    storeSpec(spec);
  }
  storeEl.addEventListener('click', function () { if (carry) storeCarry(); });      // carrying a block: a tap on the box puts it in
  drawStore();

  // ---------- the menu can fold away ----------
  var MENU_KEY = 'block_builder_menu_closed', menuPref = false;
  try { menuPref = localStorage.getItem(MENU_KEY) === '1'; } catch (e) {}
  function setMenu(closed) {
    document.body.classList.toggle('menu-closed', !!closed);
    resize(); invalidate();
  }
  document.getElementById('menu-toggle').addEventListener('click', function () {
    var closed = !document.body.classList.contains('menu-closed');
    setMenu(closed);
    if (!noSave) { menuPref = closed; try { localStorage.setItem(MENU_KEY, closed ? '1' : '0'); } catch (e) {} }    // games do not change the choice made for building
  });
  setMenu(menuPref);

  window.BB = {
    setMenu: setMenu, storageGame: storageGame, poseGhosts: poseGhosts, stored: function () { return JSON.parse(JSON.stringify(stored)); },
    TYPES: TYPES, COLORS: COLORS, N: N, showPage: showPage,
    jointDof: function (id) { var d = jointDof(getBlock(id)); return d && { k: d.k, ids: Array.from(d.ids.keys()) }; },
    jointSel: function () { return jointSel; },
    worldPos: function (id, half) {
      render();
      var g = meshes.get(id), o = half === undefined ? g : g.userData.halves[half];
      scene.updateMatrixWorld(true);
      var v = new THREE.Vector3(half === undefined ? 0 : half ? 1 : -1, 0, 0).applyMatrix4(o.matrixWorld);
      return [v.x, v.y, v.z].map(function (n) { return Math.round(n * 100) / 100; });
    },
    setBackdrop: function (n) { setBackdrop(n, true); }, backdrop: function () { return backdrop; },
    gameMode: gameMode, setHints: setHints, setDisplay: setDisplay, setSplit: setSplit, setClues: setClues, tumble: tumble, setGlass: setGlass, debris: function () { return debris.length; }, supportedWithout: supportedWithout, restsOn: restsOn, capture: capture, fit: fitAll,
    showMsg: function (t, ms) { showMsg(t, ms); }, blip: blip, onTap: null, canDrop: null,
    showTypes: function (list) { menuOverride = list; showPage(pageEl.value); if (list && list.length) selectType(list[0]); },
    load: function (b, list, show) { showcase = show || null; if (split) setSplit(0); setClues([]); clearDebris(); setGlass(false); restore(JSON.stringify({ v: 2, base: b, blocks: list })); undoStack.length = 0; },
    remove: function (ids) { ids.forEach(function (id) { removeBlock(id, true); }); invalidate(); },
    select: function (ids) { sel.clear(); ids.forEach(function (id) { sel.add(id); }); invalidate(); },
    cellsOf: function (b) { return cellsOf(b.t, b.r, b.x, b.y, b.z); },
    setAngleOf: function (id, a) { var b = getBlock(id); if (!b) return; if (a) b.a = a; else delete b.a; syncJoint(); invalidate(); },
    footprint: footprint, TYPE: TYPE,
    resetUndo: function () { undoStack.length = 0; },
    paint: function (id, c) { var b = getBlock(id); if (!b) return; removeBlock(id, true); b.c = c; addBlock(b, true); invalidate(); },
    models: function () { return MODELS; }, openModel: function (i) { openModel(MODELS[i]); },
    settle: settle, tireId: tireId, tireSel: tireSel, sel: function () { return Array.from(sel); }, keepSelected: function (id) { keepSelected(getBlock(id)); }, thumbnail: thumbnail, picture: picture, carrying: function () { return !!carry; }, ghostPos: function () { return ghostPos; }, openBuild: openBuild, snapshot: snapshot, savePhoto: savePhoto, saveMovie: saveMovie, movieType: movieType, lastSave: function () { return lastSave; }, filming: function () { return !!flight; },
    state: function () { return JSON.parse(JSON.stringify(blocks)); },
    add: function (t, x, y, z, r, c) {
      r = r || 0;
      if (!isFree(t, r, x, y, z)) return null;
      return addBlock({ t: t, c: c || curColor, r: r, x: x, y: y, z: z });
    },
    clear: function () { clearBlocks(); undoStack.length = 0; },
    base: function () { return JSON.parse(JSON.stringify(base)); }, setBase: setBase,
    undo: undo, rotate: rotate, current: function () { return { t: curType, c: curColor, r: curRot }; }, mode: function () { return mode; }, setMode: setMode, selectType: selectType, selectColor: selectColor,
    camera: cam, updateCamera: updateCamera, render: function () { resize(); render(); },
    // screen position of the top center of a grid cell, for automated drags
    screenOf: function (x, y, z) {
      var r = canvas.getBoundingClientRect(), side = x < N / 2 ? -1 : 1;
      if (split) splitCamera(side);
      var v = new THREE.Vector3(x - N / 2 + 0.5, y * U, z - N / 2 + 0.5).project(camera);
      if (split) return { x: r.left + (side < 0 ? 0 : r.width / 2) + (v.x + 1) / 2 * r.width / 2, y: r.top + (1 - v.y) / 2 * r.height };
      return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
    }
  };
})();

// full screen toggle
(function () {
  'use strict';
  var root = document.documentElement;
  var enter = root.requestFullscreen || root.webkitRequestFullscreen;
  var leave = document.exitFullscreen || document.webkitExitFullscreen;
  var standalone = window.navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  var list = document.querySelectorAll('.fs'), i;
  if (standalone) { for (i = 0; i < list.length; i++) list[i].hidden = true; return; }   // opened from the Home Screen: already full screen
  if (!enter || !leave) {   // no full screen in this browser: the button explains the Home Screen way
    var tip = document.getElementById('fs-tip'), timer = 0;
    for (i = 0; i < list.length; i++) list[i].addEventListener('click', function () {
      tip.hidden = false; clearTimeout(timer); timer = setTimeout(function () { tip.hidden = true; }, 9000);
    });
    tip.addEventListener('click', function () { tip.hidden = true; });
    return;
  }
  function current() { return document.fullscreenElement || document.webkitFullscreenElement; }
  function show() {
    var on = !!current();
    document.body.classList.toggle('full', on);
    var list = document.querySelectorAll('.fs');
    for (var i = 0; i < list.length; i++) { list[i].title = on ? 'Leave full screen' : 'Full screen'; list[i].setAttribute('aria-label', list[i].title); }
  }
  for (i = 0; i < list.length; i++) {
    list[i].addEventListener('click', function () {
      try { var p = current() ? leave.call(document) : enter.call(root); if (p && p.catch) p.catch(function () {}); } catch (e) {}
    });
  }
  document.addEventListener('fullscreenchange', show);
  document.addEventListener('webkitfullscreenchange', show);
})();
