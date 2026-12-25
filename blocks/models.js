/* Blocks: the pre-set models in File > Models. Each model is a list of blocks, written
   with x and z measured from the corner of its own base plate. */
(function () {
  'use strict';
  var N = 40;
  var R = '#e3352f', O = '#f58a1f', Y = '#f7cf2d', L = '#9bcb3c', G = '#2e9e4f', S = '#4db8e8', B = '#2166c9',
      P = '#8c55c9', PK = '#f08bb8', BR = '#8a5a3a', GY = '#a3a8b0', W = '#f4f4f0', K = '#3a3d44';
  var GRASS = '#57b85a', ROAD = '#8b9099', TARMAC = '#9aa3ad', SAND = '#e2cf9f', SEA = '#4db8e8';
  function bk(w, d) { return 'x' + w + '_' + d + 'k'; }      // a thick block, w studs along x and d along z
  function pl(w, d) { return 'x' + w + '_' + d + 'n'; }      // a thin one
  var out = [];
  function model(name, joints, base, build, hidden) {
    var ox = (N - base[1]) / 2, oz = (N - base[2]) / 2, blocks = [];
    build(function (t, x, y, z, c, r, angle) {
      var b = { t: t, c: c || GY, r: r || 0, x: ox + x, y: y, z: oz + z };
      if (angle) b.a = angle;
      blocks.push(b);
    });
    out.push({
      name: name, joints: joints, blocks: blocks, hidden: !!hidden,
      base: { preset: base[0], w: base[1], d: base[2], c: base[3] || (base[0] === 'vehicle' ? ROAD : GRASS) }
    });
  }
  function each(list, fn) { list.forEach(fn); }
  // two axles with small tires on a 6-wide chassis, and blocks filling the rest of the bottom layer
  function chassis(a, len, z1, z2, c) {
    a('tr_s2k6', -1, 0, z1, K); a('tr_s2k6', -1, 0, z2, K);
    if (z1 > 0) a(bk(6, z1), 0, 0, 0, c);
    a(bk(6, z2 - z1 - 2), 0, 0, z1 + 2, c);
    if (len - z2 - 2 > 0) a(bk(6, len - z2 - 2), 0, 0, z2 + 2, c);
  }

  // ---------------- models ----------------
  model('Basic car', false, ['vehicle', 6, 12], function (a) {
    chassis(a, 12, 1, 8, R);
    a(pl(6, 3), 0, 3, 0, R); a('v_light', 0, 4, 0, Y); a('v_light', 5, 4, 0, Y);
    a('v_glass4', 1, 3, 3, S); a(bk(1, 2), 0, 3, 3, R); a(bk(1, 2), 5, 3, 3, R);
    a('v_steer', 1, 3, 5, K);
    a(bk(1, 4), 0, 3, 5, R); a(bk(1, 4), 5, 3, 5, R); a(bk(4, 2), 1, 3, 7, R);
    a(pl(6, 3), 0, 3, 9, R); a('v_light', 0, 4, 11, O); a('v_light', 5, 4, 11, O);
    a(pl(6, 6), 0, 6, 3, W);
  });
  model('Sports car (simple)', false, ['vehicle', 6, 14], function (a) {
    a('tr_s2k6', -1, 0, 1, K); a('tr_b2k6', -2, 0, 9, K);
    a(bk(6, 1), 0, 0, 0, Y); a(bk(6, 6), 0, 0, 3, Y); a(bk(6, 1), 0, 0, 9, Y); a(bk(6, 2), 0, 0, 12, Y);
    a('s42', 1, 3, 0, Y, 2); a('v_light', 0, 3, 0, W); a('v_light', 5, 3, 0, W);
    a(pl(6, 2), 0, 3, 2, Y); a('v_glass4', 1, 3, 4, S); a('v_steer', 2, 3, 6, K); a('v_seat', 2, 3, 7, K);
    a(bk(1, 5), 0, 3, 4, Y); a(bk(1, 5), 5, 3, 4, Y);
    a(bk(6, 5), 0, 3, 9, Y); a('r11', 0, 6, 13, K); a('r11', 5, 6, 13, K); a(pl(6, 2), 0, 9, 12, K);
    a('c_kai', 2, 7, 7, R);
  }, true);
  model('Basic motorcycle', false, ['vehicle', 4, 4, K], function (a) {
    a(pl(2, 4), 1, 0, 0, GY);
    a('tr_s1n2', 1, 0, -3, K); a('tr_s1n2', 1, 0, 5, K);
    a(pl(2, 10), 1, 1, -3, R);
    a('v_light', 1, 2, -3, Y); a('v_light', 2, 2, -3, Y); a(bk(2, 1), 1, 2, -2, K); a('v_steer', 1, 5, -2, K);
    a(bk(2, 2), 1, 2, -1, R); a('v_seat', 1, 2, 1, K); a(bk(2, 2), 1, 2, 3, R); a(pl(2, 2), 1, 2, 5, R);
    a('v_light', 1, 3, 6, O); a('v_light', 2, 3, 6, O);
    a('c_leo', 1, 6, 1, B);
  });
  model('Racing motorcycle', false, ['vehicle', 4, 4, K], function (a) {
    a(pl(2, 4), 1, 0, 0, GY);
    a('tr_b1n2', 1, 0, -5, K); a('tr_b1n2', 1, 0, 5, K);
    a(pl(2, 12), 1, 1, -4, B);
    a('s22', 1, 2, -4, B, 2); a('v_glass', 1, 5, -4, S); a('v_steer', 1, 2, -2, K);
    a(bk(2, 2), 1, 2, -1, B); a('v_seat', 1, 2, 1, K); a('s22', 1, 2, 3, B, 0); a(pl(2, 3), 1, 2, 5, W);
    a('c_zoe', 1, 6, 1, Y);
  });
  model('Bus', false, ['vehicle', 6, 16], function (a) {
    chassis(a, 16, 2, 12, Y);
    a('v_glass4', 1, 3, 0, S); a(bk(1, 2), 0, 3, 0, Y); a(bk(1, 2), 5, 3, 0, Y);
    each([0, 5], function (x) {
      each([2, 5, 8, 11], function (z) { a(bk(1, 1), x, 3, z, Y); a(bk(1, 2), x, 3, z + 1, S); });
    });
    a(bk(6, 2), 0, 3, 14, Y);
    a(pl(6, 8), 0, 6, 0, Y); a(pl(6, 8), 0, 6, 8, Y);
    a(bk(4, 10), 1, 7, 3, W);
  });
  model('Jet (simple)', false, ['ground', 16, 16, TARMAC], function (a) {
    a('v_wingl', 2, 0, 7, GY); a('v_wingr', 10, 0, 7, GY); a(pl(4, 11), 6, 0, 2, GY);
    a('s22', 7, 1, 2, W, 2); a(bk(2, 8), 7, 1, 4, W);
    a('v_jet', 6, 1, 9, K); a('v_jet', 9, 1, 9, K);
    a('v_glass', 7, 4, 4, S); a(bk(2, 4), 7, 4, 6, W); a('v_fin', 7, 4, 10, R); a('v_fin', 8, 4, 10, R);
  }, true);
  model('Spaceship (simple)', false, ['ground', 12, 12, SAND], function (a) {
    each([[4, 4], [6, 4], [4, 6], [6, 6]], function (p) { a('v_rocket', p[0], 0, p[1], GY); });
    a(bk(4, 4), 4, 3, 4, W); a(bk(4, 4), 4, 6, 4, R); a(bk(4, 4), 4, 9, 4, W); a(pl(4, 4), 4, 12, 4, R);
    a(bk(2, 2), 5, 13, 5, W); a('v_cone', 5, 16, 5, R);
    a('v_fin', 3, 0, 5, R); a('v_fin', 8, 0, 5, R); a('v_fin', 5, 0, 3, R, 1); a('v_fin', 5, 0, 8, R, 1);
    a('c_sam', 9, 0, 10, O); a('v_dish', 1, 0, 1, GY);
  }, true);
  model('Tank (simple)', false, ['vehicle', 8, 12, '#6f7a5a'], function (a) {
    each([1, 5, 9], function (z) { a('tr_s2k8', -1, 0, z, K); });
    a(bk(8, 1), 0, 0, 0, G); a(bk(8, 2), 0, 0, 3, G); a(bk(8, 2), 0, 0, 7, G); a(bk(8, 1), 0, 0, 11, G);
    a(bk(8, 12), 0, 3, 0, G);
    a(bk(4, 4), 2, 6, 5, G); a('v_jet', 3, 6, 2, K); a('v_jet', 4, 6, 2, K);
    a('v_dome', 2, 9, 5, GY); a('v_antenna', 5, 9, 8, K); a('v_light', 4, 9, 5, Y);
  }, true);
  model('Dog', false, ['ground', 10, 10], function (a) {
    each([[4, 3], [5, 3], [4, 7], [5, 7]], function (p) { a(bk(1, 1), p[0], 0, p[1], BR); });
    a(bk(2, 5), 4, 3, 3, BR); a(bk(2, 2), 4, 6, 2, BR); a(bk(2, 3), 4, 9, 1, BR);
    a(pl(2, 1), 4, 8, 1, K);
    a(bk(1, 1), 4, 12, 3, K); a(bk(1, 1), 5, 12, 3, K); a('v_light', 4, 12, 1, W); a('v_light', 5, 12, 1, W);
    a('v_tip', 4, 6, 7, BR); a(pl(2, 1), 4, 6, 5, R);
  });
  function dragon(a, hinged) {
    each([[6, 6], [9, 6], [6, 10], [9, 10]], function (p) { a(bk(1, 1), p[0], 0, p[1], G); });
    a(bk(4, 6), 6, 3, 6, G);
    a(bk(2, 2), 7, 6, 5, G); a(bk(2, 2), 7, 9, 4, G); a(bk(2, 4), 7, 12, 1, G); a(pl(2, 3), 7, 11, 1, R);
    a('v_light', 7, 15, 3, Y); a('v_light', 8, 15, 3, Y); a('v_tip', 7, 15, 4, W); a('v_tip', 8, 15, 4, W);
    if (hinged) {
      a('j_fold', 9, 6, 8, G, 0, 40); a('v_wingr', 10, 7, 7, R);
      a('j_fold', 5, 6, 8, G, 2, 40); a('v_wingl', 2, 7, 7, R);
    } else {
      a('v_wingl', 3, 6, 7, R); a('v_wingr', 9, 6, 7, R);
    }
    a('v_tip', 7, 6, 7, Y); a('v_tip', 8, 6, 9, Y); a('v_tip', 7, 6, 11, Y);
    a(pl(2, 4), 7, 2, 11, G); a(bk(2, 2), 7, 3, 12, G); a('s22', 7, 3, 14, G, 0);
  }
  model('Dragon (simple)', false, ['ground', 16, 16], function (a) { dragon(a, false); }, true);
  model('Castle (simple)', false, ['ground', 20, 20], function (a) {
    each([2, 15], function (tx) {
      each([2, 15], function (tz) {
        each([0, 3, 6, 9], function (y) { a(bk(3, 3), tx, y, tz, GY); });
        each([[0, 0], [2, 0], [0, 2], [2, 2]], function (p) { a(bk(1, 1), tx + p[0], 12, tz + p[1], GY); });
        a('v_antenna', tx + 1, 12, tz + 1, R);
      });
    });
    each([0, 3, 6], function (y) {
      a(bk(10, 1), 5, y, 3, GY); a(bk(1, 10), 3, y, 5, GY); a(bk(1, 10), 16, y, 5, GY);
      if (y < 6) { a(bk(4, 1), 5, y, 16, GY); a(bk(4, 1), 11, y, 16, GY); } else a(bk(10, 1), 5, y, 16, GY);
    });
    each([5, 7, 9, 11, 13], function (q) {
      a(bk(1, 1), q, 9, 3, GY); a(bk(1, 1), q, 9, 16, GY); a(bk(1, 1), 3, 9, q, GY); a(bk(1, 1), 16, 9, q, GY);
    });
    a(bk(4, 4), 8, 0, 8, W); a(bk(4, 4), 8, 3, 8, W); a(bk(2, 2), 9, 6, 9, R); a('v_cone', 9, 9, 9, R);
    a('c_omar', 9, 0, 18, P);
  }, true);
  function house(a, hinged) {
    each([0, 3], function (y) {
      a(bk(8, 1), 3, y, 4, Y); a(bk(2, 1), 3, y, 9, Y); a(bk(2, 1), 9, y, 9, Y);
      each([3, 10], function (x) {
        if (y) { a(bk(1, 1), x, y, 5, Y); a(bk(1, 2), x, y, 6, S); a(bk(1, 1), x, y, 8, Y); } else a(bk(1, 4), x, y, 5, Y);
      });
    });
    if (hinged) {
      a('j_swing', 5, 0, 9, BR, 0, 75); a(bk(2, 1), 5, 3, 9, Y); a(pl(2, 1), 7, 3, 9, BR); a(pl(2, 1), 7, 4, 9, BR);
    } else {
      a(bk(2, 1), 5, 0, 9, Y); a(bk(2, 1), 5, 3, 9, Y); a(bk(2, 1), 7, 0, 9, BR); a(bk(2, 1), 7, 3, 9, BR);
    }
    a('s42', 3, 6, 4, R, 2); a('s42', 7, 6, 4, R, 2); a(bk(8, 2), 3, 6, 6, R); a('s42', 3, 6, 8, R, 0); a('s42', 7, 6, 8, R, 0);
    a(bk(1, 1), 9, 9, 6, BR);
    a('c_mia', 6, 0, 11, PK); a('r11', 1, 0, 11, PK); a('r11', 12, 0, 12, Y);
  }
  model('House', false, ['ground', 14, 14], function (a) { house(a, false); });
  model('Pickup truck', false, ['vehicle', 6, 14], function (a) {
    chassis(a, 14, 2, 10, B);
    a(pl(6, 3), 0, 3, 0, B); a('v_light', 0, 4, 0, Y); a('v_light', 5, 4, 0, Y);
    a('v_glass4', 1, 3, 3, S); a(bk(1, 2), 0, 3, 3, B); a(bk(1, 2), 5, 3, 3, B);
    a(bk(1, 2), 0, 3, 5, B); a(bk(1, 2), 5, 3, 5, B); a(bk(6, 1), 0, 3, 7, B); a(pl(6, 5), 0, 6, 3, B);
    a(bk(1, 6), 0, 3, 8, B); a(bk(1, 6), 5, 3, 8, B); a(bk(4, 1), 1, 3, 13, B);
    a(bk(2, 2), 1, 3, 9, BR); a(bk(2, 2), 3, 3, 11, O);
  });
  model('Propeller plane', false, ['ground', 16, 16, TARMAC], function (a) {
    a('v_wingl', 2, 0, 5, Y); a('v_wingr', 10, 0, 5, Y); a(pl(4, 10), 6, 0, 2, Y);
    a(bk(2, 8), 7, 1, 3, R); a('v_prop', 7, 1, 2, K); a('v_prop', 8, 1, 2, K);
    a('v_glass', 7, 4, 4, S); a(bk(2, 3), 7, 4, 6, R); a('v_fin', 7, 4, 9, Y); a('v_fin', 8, 4, 9, Y);
    a(pl(6, 1), 5, 1, 11, Y);
  });
  model('Helicopter', false, ['ground', 14, 14, TARMAC], function (a) {
    a(pl(1, 6), 5, 0, 3, K); a(pl(1, 6), 8, 0, 3, K); a(pl(4, 6), 5, 1, 3, O);
    a('v_glass4', 5, 2, 3, S); a(bk(4, 4), 5, 2, 5, O); a(pl(4, 6), 5, 5, 3, O);
    a(bk(2, 2), 6, 6, 5, K); a(pl(12, 2), 1, 9, 5, K); a(pl(2, 10), 6, 10, 1, K);
    a(pl(2, 7), 6, 6, 7, O); a('v_fin', 6, 7, 12, O); a('v_prop', 7, 7, 13, K);
  });
  model('Steam train (simple)', false, ['vehicle', 4, 12, '#7a5a3c'], function (a) {
    each([1, 5, 9], function (z) { a('tr_s2k4', -1, 0, z, K); });
    a(bk(4, 1), 0, 0, 0, K); a(bk(4, 2), 0, 0, 3, K); a(bk(4, 2), 0, 0, 7, K); a(bk(4, 1), 0, 0, 11, K);
    a(bk(4, 7), 0, 3, 0, G); a(bk(4, 4), 0, 3, 7, R);
    a(bk(4, 1), 0, 6, 10, R); a(bk(1, 3), 0, 6, 7, S); a(bk(1, 3), 3, 6, 7, S); a(pl(4, 5), 0, 9, 7, K);
    a(bk(2, 2), 1, 6, 0, K); a(bk(2, 2), 1, 9, 0, K); a('v_dome', 1, 6, 3, Y); a('v_light', 1, 6, 5, Y);
  }, true);
  model('Sailboat (simple)', false, ['ground', 14, 16, SEA], function (a) {
    a(bk(4, 8), 5, 0, 4, BR); a('s42', 5, 0, 2, BR, 2);
    a(bk(1, 8), 5, 3, 4, W); a(bk(1, 8), 8, 3, 4, W); a(bk(2, 1), 6, 3, 11, W);
    each([3, 6, 9, 12, 15, 18], function (y) { a('r11', 6, y, 5, BR); });
    each([5, 4, 3, 2, 1], function (n, i) { a(bk(1, n), 7, 3 + 3 * i, 5, W); });
    a('v_light', 6, 21, 5, R); a('c_ben', 6, 3, 10, B);
  }, true);
  function robot(a, hinged) {
    each([3, 5], function (x) { a(pl(2, 3), x, 0, 4, K); a(bk(2, 2), x, 1, 4, GY); a(bk(2, 2), x, 4, 4, GY); });
    a(pl(4, 2), 3, 7, 4, K); a(bk(4, 2), 3, 8, 4, B); a(bk(4, 2), 3, 11, 4, B);
    each([2, 7], function (x) { a(bk(1, 2), x, 11, 4, GY); a(bk(1, 2), x, 8, 4, GY); a(bk(1, 2), x, 5, 4, R); });
    if (hinged) {
      a('j_fold', 6, 14, 4, GY, 0, 60); a('j_fold', 2, 14, 4, GY, 2, 60);
      a(bk(2, 2), 4, 14, 4, W); a('v_antenna', 4, 17, 4, R); a('v_light', 5, 17, 5, Y);
    } else {
      a(pl(6, 2), 2, 14, 4, GY); a(bk(2, 2), 4, 15, 4, W); a('v_antenna', 4, 18, 4, R); a('v_light', 5, 18, 5, Y);
    }
  }
  model('Robot (simple)', false, ['ground', 10, 10, TARMAC], function (a) { robot(a, false); }, true);
  model('Tree', false, ['ground', 12, 12], function (a) {
    each([0, 3, 6], function (y) { a(bk(2, 2), 5, y, 5, BR); });
    a(bk(6, 6), 3, 9, 3, G); a(bk(8, 8), 2, 12, 2, G); a(bk(6, 6), 3, 15, 3, L); a(bk(4, 4), 4, 18, 4, G); a(bk(2, 2), 5, 21, 5, L);
    a('r11', 2, 15, 2, R); a('r11', 9, 15, 6, R); a('r11', 5, 15, 9, R);
    a('r11', 1, 0, 1, Y); a('r11', 10, 0, 9, PK); a('r11', 9, 0, 2, R); a('c_lily', 8, 0, 10, Y);
  });
  model('Monster truck (simple)', false, ['vehicle', 6, 12, K], function (a) {
    a('tr_h2k6', -4, 0, -3, K); a('tr_h2k6', -4, 0, 7, K);
    a(bk(6, 8), 0, 0, 2, P);
    a(bk(6, 12), 0, 3, 0, P);
    a('s42', 1, 6, 0, P, 2); a('v_glass4', 1, 6, 3, S); a(bk(1, 2), 0, 6, 3, P); a(bk(1, 2), 5, 6, 3, P);
    a(bk(6, 3), 0, 6, 5, P); a(pl(6, 5), 0, 9, 3, P);
    each([1, 2, 3, 4], function (x) { a('v_light', x, 10, 3, Y); });
    a(bk(6, 1), 0, 6, 11, P); a('r11', 0, 6, 9, K); a('r11', 5, 6, 9, K); a('r11', 0, 9, 9, K); a('r11', 5, 9, 9, K);
  }, true);

  // ---------------- detailed models ----------------
  // These are drawn layer by layer, like pixel art: each layer is a list of rows (front row first),
  // one letter per stud, '.' for nothing. vox() turns every run of one letter into ordinary blocks.
  function rp(n, row) { var o = []; for (var i = 0; i < n; i++) o.push(row); return o; }
  // a layer: h = 3 for thick blocks or 1 for thin; then rows or lists of rows. `big` allows larger blocks.
  function layer(h, parts, big) {
    var rows = [];
    parts.forEach(function (q) { rows = rows.concat(q); });
    return { h: h, rows: rows, long: big ? 8 : 4, short: big ? 4 : 2 };
  }
  function LY(h) { return layer(h, Array.prototype.slice.call(arguments, 1), false); }
  function LB(h) { return layer(h, Array.prototype.slice.call(arguments, 1), true); }
  // Lay the layers from (x0, y0, z0) upward; returns the level above the last layer.
  function vox(a, x0, y0, z0, pal, layers) {
    var y = y0;
    layers.forEach(function (ly) {
      var rows = ly.rows, used = {};
      rows.forEach(function (row, z) {
        for (var x = 0; x < row.length; x++) {
          var c = row[x];
          if (c === '.' || used[x + ',' + z]) continue;
          var w = 1, d = 1, far = w;
          while (w < ly.long && row[x + w] === c && !used[(x + w) + ',' + z]) w++;
          far = w > ly.short ? ly.short : ly.long;
          for (; d < far && rows[z + d]; d++) {
            var ok = true;
            for (var i = 0; i < w; i++) if (rows[z + d][x + i] !== c || used[(x + i) + ',' + (z + d)]) ok = false;
            if (!ok) break;
          }
          for (var dz = 0; dz < d; dz++) for (var dx = 0; dx < w; dx++) used[(x + dx) + ',' + (z + dz)] = true;
          a((ly.h === 1 ? pl : bk)(w, d), x0 + x, y, z0 + z, pal[c]);
        }
      });
      y += ly.h;
    });
    return y;
  }
  var PAL = { R: R, O: O, Y: Y, L: L, G: G, S: S, B: B, P: P, N: BR, A: GY, W: W, K: K, D: '#c9a36b', E: '#8d939c', M: '#6b8e3a' };

  model('Sports car', false, ['vehicle', 8, 18], function (a) {
    a('tr_b2k8', -2, 0, 1, K); a('tr_b2k8', -2, 0, 12, K);
    vox(a, 0, 0, 0, PAL, [
      LY(3, rp(2, 'RRRRRRRR'), rp(2, '........'), rp(9, 'RRRRRRRR'), rp(2, '........'), rp(3, 'RRRRRRRR')),
      LY(3, rp(2, '........'), rp(4, 'RRRWWRRR'), rp(2, '........'), rp(4, 'R..KK..R'), 'RRRRRRRR', rp(5, 'RRRWWRRR')),
      LY(1, rp(2, '........'), rp(4, '.RRWWRR.'), rp(7, '........'), rp(4, 'KRRWWRRK'), '........')
    ]);
    a('s42', 0, 3, 0, R, 2); a('s42', 4, 3, 0, R, 2);
    a('v_glass4', 0, 3, 6, S); a('v_glass4', 4, 3, 6, S);
    a('v_steer', 1, 3, 8, K); a('v_seat', 1, 3, 9, K); a('v_seat', 5, 3, 9, K); a('c_kai', 1, 7, 9, Y);
    a('v_light', 0, 6, 2, Y); a('v_light', 7, 6, 2, Y); a('v_light', 0, 6, 8, R); a('v_light', 7, 6, 8, R);
    a('r11', 0, 6, 12, K); a('r11', 7, 6, 12, K); a(pl(8, 1), 0, 9, 12, K);
    a('v_jet', 1, 7, 13, GY); a('v_jet', 6, 7, 13, GY);
    a('v_light', 1, 6, 17, O); a('v_light', 6, 6, 17, O); a('r11', 0, 6, 17, K); a('r11', 7, 6, 17, K);
    a(pl(8, 2), 0, 9, 16, K); a(pl(1, 2), 0, 10, 16, R); a(pl(1, 2), 7, 10, 16, R);
  });

  model('Dragon', false, ['ground', 24, 28], function (a) {
    each([[8, 10], [14, 10], [8, 18], [14, 18]], function (f) {
      a(bk(2, 2), f[0], 0, f[1], G); a(bk(2, 2), f[0], 3, f[1], G);
      a('v_light', f[0], 0, f[1] - 1, W); a('v_light', f[0] + 1, 0, f[1] - 1, W);
    });
    vox(a, 9, 6, 8, PAL, [
      LY(3, '......', rp(12, 'GGLLGG'), '......'),
      LY(3, rp(14, 'GGGGGG')),
      LY(3, '......', rp(12, '.GGGG.'), '......')
    ]);
    // tail, stepping down to the ground
    vox(a, 10, 6, 21, PAL, [LY(3, rp(4, 'GGGG'))]);
    vox(a, 11, 3, 23, PAL, [LY(3, rp(4, 'GG'))]);
    a(bk(2, 1), 11, 0, 25, G); a('s22', 11, 0, 26, G, 0);
    a('v_tip', 11, 9, 22, Y); a('v_tip', 12, 9, 24, Y); a('v_tip', 11, 6, 26, Y);
    // neck and head
    vox(a, 10, 12, 6, PAL, [LY(3, rp(3, 'GLLG'))]);
    vox(a, 10, 15, 4, PAL, [LY(3, rp(4, 'GLLG'))]);
    vox(a, 10, 18, 3, PAL, [LY(3, rp(3, 'GLLG'))]);
    vox(a, 9, 21, 0, PAL, [LY(3, rp(6, 'GGGGGG')), LY(3, '......', rp(5, 'GGGGGG'))]);
    vox(a, 10, 18, 0, PAL, [LY(3, rp(3, 'RRRR'))]);
    each([0, 2], function (z) { a('v_light', 9, 20, z, W); a('v_light', 14, 20, z, W); });
    a('v_light', 10, 27, 1, Y); a('v_light', 13, 27, 1, Y); a('v_tip', 10, 27, 4, W); a('v_tip', 13, 27, 4, W);
    a('v_light', 10, 24, 0, K); a('v_light', 13, 24, 0, K); a('v_tip', 11, 27, 3, Y); a('v_tip', 12, 27, 5, Y);
    // wings: spars on the back, then ribs laid across them
    each([0, 1], function (side) {
      var x = side ? 13 : 0, in2 = side ? 13 : 2;
      a(pl(11, 2), x, 15, 13, R); a(pl(9, 2), in2, 15, 11, R); a(pl(9, 2), in2, 15, 15, R);   // spars resting on the back
      each([[0, 2], [1, 4], [2, 6], [3, 8], [4, 10], [5, 10]], function (q) {                  // ribs across the spars
        var cx = side ? 23 - q[0] : q[0], half = q[1] / 2, col = q[0] % 2 ? O : R;
        a(pl(1, half), cx, 16, 14 - half, col); a(pl(1, half), cx, 16, 14, col);
      });
    });
    a('v_tip', 11, 15, 10, Y); a('v_tip', 12, 15, 13, Y); a('v_tip', 11, 15, 16, Y); a('v_tip', 12, 15, 19, Y);
  });

  model('Castle', false, ['ground', 28, 28], function (a) {
    var stone = [GY, '#8d939c'];
    // a wall one stud thick: 2-long stones, shifted by one on every other layer like real brickwork
    function wall(x, z, len, alongX, layers, gapFrom, gapTo) {
      for (var k = 0; k < layers; k++) {
        var p = 0, n = 0;
        while (p < len) {
          var w = (p === 0 && k % 2) || p === len - 1 ? 1 : 2;
          if (gapFrom !== undefined && k < layers - 1 && p + w > gapFrom && p < gapTo) { p += w; continue; }
          if (gapFrom !== undefined && k === layers - 1) {         // one long stone bridges the gate
            if (p < gapFrom - 1 && p + w > gapFrom - 1) w = gapFrom - 1 - p;
            else if (p === gapFrom - 1) w = gapTo - gapFrom + 2;
          }
          a(alongX ? bk(w, 1) : bk(1, w), alongX ? x + p : x, 3 * k, alongX ? z : z + p, stone[(n++ + k) % 2]);
          p += w;
        }
      }
    }
    function tower(x, z, size, layers, roof) {
      for (var k = 0; k < layers; k++) for (var i = 0; i < size; i += 2) for (var j = 0; j < size; j += 2) {
        a(bk(2, 2), x + i, 3 * k, z + j, stone[(i / 2 + j / 2 + k) % 2]);
      }
      for (i = 0; i < size; i++) for (j = 0; j < size; j++) {
        if ((i === 0 || j === 0 || i === size - 1 || j === size - 1) && (i + j) % 2 === 0) a(bk(1, 1), x + i, 3 * layers, z + j, GY);
      }
      if (roof) a('v_cone', x + size / 2 - 1, 3 * layers, z + size / 2 - 1, R);
    }
    each([[2, 2], [22, 2], [2, 22], [22, 22]], function (t) { tower(t[0], t[1], 4, 5, true); });
    wall(6, 3, 16, true, 4); wall(3, 6, 16, false, 4); wall(24, 6, 16, false, 4);
    wall(6, 24, 16, true, 4, 6, 10);                          // the front wall, with the gate in it
    each([7, 9, 11, 13, 15, 17, 19], function (q) {
      a(bk(1, 1), q, 12, 3, GY); a(bk(1, 1), q, 12, 24, GY); a(bk(1, 1), 3, 12, q, GY); a(bk(1, 1), 24, 12, q, GY);
    });
    a(pl(4, 3), 12, 0, 25, BR); a('c_omar', 13, 1, 26, P);
    // the keep: a hollow tower with windows, a red roof and a turret
    for (var k = 0; k < 5; k++) {
      each([[10, 9, true], [10, 16, true], [10, 10, false], [17, 10, false]], function (s) {
        for (var p = 0; p < (s[2] ? 8 : 6); p += 2) {
          var win = k === 2 && p === 2;
          a(s[2] ? bk(2, 1) : bk(1, 2), s[2] ? s[0] + p : s[0], 3 * k, s[2] ? s[1] : s[1] + p, win ? K : W);
        }
      });
    }
    each([[10, 9], [14, 9], [10, 13], [14, 13]], function (q) { a(pl(4, 4), q[0], 15, q[1], R); });
    each([[10, 9], [17, 9], [10, 16], [17, 16]], function (q) { a(bk(1, 1), q[0], 16, q[1], W); a('v_antenna', q[0], 19, q[1], R); });
    a(bk(2, 2), 12, 16, 11, W); a(bk(2, 2), 14, 16, 11, W); a(bk(2, 2), 12, 16, 13, W); a(bk(2, 2), 14, 16, 13, W);
    a(bk(2, 2), 13, 19, 12, W); a('v_cone', 13, 22, 12, R);
    a('r11', 7, 0, 18, BR); a('r11', 8, 0, 18, BR); a('r11', 7, 0, 19, BR); a('r11', 8, 0, 19, S); a('c_ben', 19, 0, 19, B);
  });

  model('Spaceship', false, ['ground', 18, 18, SAND], function (a) {
    each([[7, 7], [9, 7], [7, 9], [9, 9]], function (q) { a('v_rocket', q[0], 0, q[1], GY); });
    each([[4, 8], [12, 8], [8, 4], [8, 12]], function (q) {                // four boosters around the core
      a('v_rocket', q[0], 0, q[1], GY);
      a(bk(2, 2), q[0], 3, q[1], W); a(bk(2, 2), q[0], 6, q[1], R); a(bk(2, 2), q[0], 9, q[1], W); a('v_cone', q[0], 12, q[1], R);
    });
    a(bk(1, 4), 6, 0, 7, GY); a(bk(1, 4), 11, 0, 7, GY);       // feet under the hull's side walls
    a('v_fin', 3, 0, 8, R); a('v_fin', 14, 0, 8, R); a('v_fin', 8, 0, 3, R, 1); a('v_fin', 8, 0, 14, R, 1);
    function ring(c, front) { return [front || '.' + c + c + c + c + '.'].concat(rp(4, c + c + c + c + c + c), ['.' + c + c + c + c + '.']); }
    var top = vox(a, 6, 3, 6, PAL, [
      LY(3, ring('W')), LY(3, ring('W')), LY(3, ring('R')), LY(3, ring('W', '.WSSW.')), LY(3, ring('W')),
      LY(3, ring('K')), LY(3, ring('W')), LY(3, ring('R'))
    ]);
    top = vox(a, 7, top, 7, PAL, [LY(3, rp(4, 'WWWW')), LY(3, rp(4, 'RRRR'))]);
    a(bk(2, 2), 8, top, 8, W); a('v_cone', 8, top + 3, 8, R);
    // launch tower
    for (var k = 0; k < 6; k++) a(bk(2, 2), 14, 3 * k, 14, k % 2 ? GY : O);
    a(pl(4, 4), 13, 18, 13, GY); a('v_antenna', 14, 19, 14, R); a('v_light', 15, 19, 15, R);
    a('v_dish', 1, 0, 1, GY); a('c_sam', 3, 0, 14, O); a('c_yuki', 6, 0, 15, W);
  });

  model('Jet', false, ['ground', 6, 24, TARMAC], function (put) {
    // the plate is only as wide as the fuselage; the wings reach out past it, on spars
    // that cross under the fuselage, with a second layer whose joints fall elsewhere
    var a = function (t, x, y, z, c, r) { put(t, x - 7, y + 1, z - 1, c, r); };
    var wing = [
      '.........BB.........', rp(5, '........BBBB........'), '.......BBBBBB.......', '......BBBBBBBB......',
      '.....BBBBBBBBBB.....', '....BBBBBBBBBBBB....', '...BBBBBBBBBBBBBB...', '..BBBBBBBBBBBBBBBB..',
      '.BBBBBBBBBBBBBBBBBB.', rp(3, 'BBBBBBBBBBBBBBBBBBBB'), '......BBBBBBBB......', rp(2, '........BBBB........'),
      '......BBBBBBBB......', rp(2, '.....BBBBBBBBBB.....'), '........BBBB........'];
    [].concat.apply([], wing).forEach(function (row, z) {
      var s = row.indexOf('B'), e = row.lastIndexOf('B') + 1, c0 = Math.max(s, 4), c1 = Math.min(e, 16);
      if (s < c0) { a(pl(c0 - s, 1), s, -1, 1 + z, B); a(pl(e - c1, 1), c1, -1, 1 + z, B); }
      a(pl(c1 - c0, 1), c0, -1, 1 + z, B);
      a(pl(10 - s, 1), s, 0, 1 + z, B); a(pl(e - 10, 1), 10, 0, 1 + z, B);
    });
    a('s22', 8, 1, 2, W, 2); a('s22', 10, 1, 2, W, 2);
    vox(a, 7, 1, 4, PAL, [LY(3, rp(3, '.WWWW.'), rp(4, 'KWWWWK'), rp(10, '.WWWW.'))]);
    each([8, 9, 10, 11], function (x) { a('v_jet', x, 1, 21, K); });
    a('v_glass4', 8, 4, 4, S); vox(a, 8, 4, 6, PAL, [LY(3, rp(4, 'WWWW'), rp(11, '.WW.'))]);
    a('v_tail', 8, 4, 18, R); a('v_tail', 11, 4, 18, R);
    a(pl(1, 3), 0, 1, 14, R); a(pl(1, 3), 19, 1, 14, R); a('v_light', 1, 1, 13, R); a('v_light', 18, 1, 13, G);
    a('v_jet', 3, 1, 13, K); a('v_jet', 16, 1, 13, K); a('v_jet', 5, 1, 12, W); a('v_jet', 14, 1, 12, W);
    a('v_antenna', 9, 7, 12, K);
  });

  model('Tank', false, ['vehicle', 8, 16, '#6f7a5a'], function (a) {
    each([1, 4, 7, 10, 14], function (z) { a('tr_s2k8', -1, 0, z, K); });
    each([0, 3, 6, 9, 12, 13], function (z) { a(bk(4, 1), 0, 0, z, G); a(bk(4, 1), 4, 0, z, G); });
    vox(a, -1, 3, 0, PAL, [LB(3,
      'GGGGMMGGGG', 'GGGMMMMGGG', 'GGGGGGGGNN', 'GNNGGGGGNN', 'GNNNGGMMGG', 'GGGGGMMMGG', 'MMGGGGGGGG', 'MMMGGGGNNG',
      'GGGGGGNNNG', 'GGNNGGGGGG', 'GGNNGGGMMG', 'GGGGGGMMMG', 'GGGGGGGGGG', 'GMMGNNGGGG', 'GGGNNNGGGG', 'GGGGGGGGGG')]);
    a('s42', 0, 6, 0, G, 2); a('s42', 4, 6, 0, G, 2);
    vox(a, 0, 6, 2, PAL, [LB(3,
      'GGGGGGGG', 'GGMMGGGG', 'GMMMGGNN', 'GGGGGGNN', 'GGGGGGGG', 'NNGGGGGG', 'NNGGMMGG', 'GGGMMMGG', 'GGGGGGGG', 'GGGGNNGG', 'GMGGNNGG', 'GGGGGGGG')]);
    vox(a, 1, 9, 5, PAL, [LY(3, rp(2, 'GGGGGG'), 'GMMGGG', 'GMMGNN', rp(2, 'GGGGGG')), LY(1, '......', rp(4, '.GGGG.'), '......')]);
    each([3, 4], function (x) { a('v_jet', x, 9, 2, K); a('v_jet', x, 9, -1, K); });
    a('v_dome', 2, 13, 6, GY); a('v_antenna', 5, 13, 9, K); a('v_light', 4, 13, 6, Y); a('v_antenna', 5, 13, 7, K);
    a('r11', 0, 6, 14, BR); a('r11', 7, 6, 14, BR); a('r11', 1, 6, 14, BR); a('v_light', -1, 6, 0, Y); a('v_light', 8, 6, 0, Y);
    a('v_light', -1, 6, 15, R); a('v_light', 8, 6, 15, R);
  });

  model('Monster truck', false, ['vehicle', 6, 12, K], function (a) {
    a('tr_h2k6', -4, 0, -3, K); a('tr_h2k6', -4, 0, 7, K);
    vox(a, 0, 0, 2, PAL, [LY(3, rp(8, 'KKKKKK'))]);
    vox(a, 0, 3, 0, PAL, [
      LY(3, rp(12, 'KAAAAK')),
      LY(3, 'YPPPPY', 'OYPPYO', 'OOPPOO', 'POPPOP', rp(8, 'PPPPPP')),
      LY(3, rp(3, '......'), rp(2, 'P....P'), rp(3, 'P....P'), 'PPPPPP', rp(2, 'P....P'), 'PPPPPP')
    ]);
    a(bk(2, 2), 2, 9, 0, GY); a('v_light', 2, 12, 0, K); a('v_light', 3, 12, 1, K);
    a('r11', 0, 9, 2, GY); a('r11', 5, 9, 2, GY); a('r11', 0, 12, 2, GY); a('r11', 5, 12, 2, GY);
    a('v_glass4', 1, 9, 3, S); a('v_seat', 2, 9, 5, K); a('c_kai', 2, 13, 5, O);
    each([0, 5], function (x) { a('r11', x, 12, 8, K); a('r11', x, 15, 8, K); });
    a(pl(6, 1), 0, 18, 8, K); each([1, 2, 3, 4], function (x) { a('v_light', x, 19, 8, Y); });
    a(bk(2, 2), 2, 9, 9, BR); a('v_antenna', 5, 12, 11, R); a('v_light', 0, 12, 11, R); a('v_light', 0, 9, 0, Y); a('v_light', 5, 9, 0, Y);
  });

  model('Steam train', false, ['vehicle', 4, 20, '#7a5a3c'], function (a) {
    each([3, 6, 9, 15, 18], function (z) { a('tr_s2k4', -1, 0, z, K); });
    a('s42', 0, 0, 0, R, 2);
    each([2, 5, 8, 11, 12, 13, 14, 17], function (z) { a(bk(4, 1), 0, 0, z, K); });
    vox(a, 0, 3, 0, PAL, [
      LY(3, rp(2, 'KKKK'), rp(8, 'GGGG'), rp(4, 'RRRR'), '.KK.', rp(5, 'GGGG')),
      LY(3, rp(2, 'KKKK'), rp(8, 'GGGG'), 'RRRR', rp(2, 'S..S'), 'R..R', '....', 'GGGG', rp(3, 'GKKG'), 'GGGG'),
      LY(1, '....', rp(9, '.GG.'), 'RRRR', rp(3, 'R..R'))
    ]);
    vox(a, 0, 10, 10, PAL, [LY(3, 'RRRR', rp(2, 'S..S'), 'R..R'), LY(1, rp(4, 'KKKK'))]);
    a(bk(2, 2), 1, 10, 1, K); a(bk(2, 2), 1, 13, 1, K); a(pl(2, 2), 1, 16, 1, R);
    a('v_dome', 1, 10, 4, Y); a('r11', 1, 10, 7, Y); a('r11', 2, 10, 8, Y);
    a('v_light', 1, 9, 0, Y); a('v_light', 2, 9, 0, Y); a('c_sam', 1, 6, 12, B);
    a('r11', 1, 9, 16, K); a('r11', 2, 9, 17, K); a('r11', 1, 9, 18, K);
  });

  model('Sailboat', false, ['ground', 16, 26, SEA], function (a) {
    var top = vox(a, 4, 0, 2, PAL, [
      LB(3, '...NN...', '..NNNN..', '.NNNNNN.', rp(16, 'NNNNNNNN'), '.NNNNNN.', '..NNNN..'),
      LB(3, '...WW...', '..WWWW..', '.WDDDDW.', rp(16, 'WDDDDDDW'), '.WWWWWW.', '..WWWW..'),
      LY(3, '...RR...', '..R..R..', '.R....R.', rp(12, 'R......R'), 'WSWWWWSW', rp(3, 'WWWWWWWW'), '.WWWWWW.', '..WWWW..'),
      LY(1, rp(15, '........'), rp(4, 'DDDDDDDD'), '.DDDDDD.', '..DDDD..')
    ]);
    // main mast and sail
    for (var k = 0; k < 8; k++) a(bk(2, 2), 7, 6 + 3 * k, 12, BR);
    a(pl(4, 4), 6, 30, 11, BR); a(bk(2, 2), 7, 31, 12, BR); a('v_antenna', 7, 34, 12, R); a('v_light', 8, 34, 13, R);
    a(bk(3, 1), 5, 6, 11, BR); a(bk(3, 1), 8, 6, 11, BR);
    each([9, 12, 15, 18], function (y) { a(bk(4, 1), 4, y, 11, y === 15 ? R : W); a(bk(4, 1), 8, y, 11, y === 15 ? R : W); });
    each([21, 24], function (y) { a(bk(3, 1), 5, y, 11, W); a(bk(3, 1), 8, y, 11, W); });
    a(bk(4, 1), 6, 27, 11, W);
    // fore mast and sail
    for (k = 0; k < 5; k++) a(bk(2, 2), 7, 6 + 3 * k, 7, BR);
    a('v_tip', 7, 21, 7, R);
    a(bk(3, 1), 5, 6, 6, BR); a(bk(3, 1), 8, 6, 6, BR);
    each([9, 12, 15], function (y) { a(bk(3, 1), 5, y, 6, W); a(bk(3, 1), 8, y, 6, W); });
    a(bk(4, 1), 6, 18, 6, W);
    a('v_light', 7, 6, 3, Y); a('v_light', 8, 6, 3, Y);
    a(bk(2, 1), 5, 6, 15, BR); a(pl(2, 1), 5, 9, 15, Y);
    a('v_steer', 7, top, 18, BR); a('c_omar', 7, top, 20, R); a('v_light', 4, top, 17, Y); a('v_light', 11, top, 17, Y);
    a('v_antenna', 7, top, 22, K);
  });

  model('Robot', false, ['ground', 14, 14, TARMAC], function (a) {
    each([3, 8], function (x) {
      vox(a, x, 0, 4, PAL, [LY(1, rp(4, 'KKK')), LY(3, '...', rp(2, 'AAA'), '...'), LY(3, '...', rp(2, 'YKY'), '...'), LY(3, '...', rp(2, 'AAA'), '...')]);
    });
    var top = vox(a, 3, 10, 4, PAL, [
      LY(1, '........', rp(2, 'KKKKKKKK'), '........'),
      LY(3, rp(4, 'BBBBBBBB')),
      LY(3, 'BYRRRRYB', rp(3, 'BBBBBBBB')),
      LY(3, 'BBSSSSBB', rp(3, 'BBBBBBBB'))
    ]);
    vox(a, 1, top, 4, PAL, [LY(3, rp(3, 'AAAAAAAAAAAA'), 'AAAAKKKKAAAA', '....KKKK....')]);
    each([1, 11], function (x) {                                   // arms hang from the shoulders
      a(bk(2, 2), x, 17, 5, GY); a(bk(2, 2), x, 14, 5, Y); a(bk(2, 2), x, 11, 5, GY); a(bk(2, 2), x, 8, 5, R);
      a('v_light', x, 7, 5, K); a('v_light', x + 1, 7, 6, K);
    });
    a(bk(4, 1), 5, 17, 8, K); a(bk(4, 1), 5, 14, 8, K); a(pl(4, 1), 5, 13, 8, O);
    vox(a, 5, top + 3, 4, PAL, [LY(3, 'WKKW', rp(3, 'WWWW')), LY(3, 'SWWS', rp(3, 'WWWW'))]);
    a('v_antenna', 5, top + 9, 5, R); a('v_light', 8, top + 9, 6, Y); a('v_light', 5, top + 9, 7, B);
  });


  // ---------------- models with joints ----------------
  model('Treasure chest', true, ['ground', 10, 10, SAND], function (a) {
    a(pl(6, 4), 2, 0, 3, BR);
    a(bk(6, 1), 2, 1, 3, BR); a(bk(6, 1), 2, 1, 6, BR); a(bk(1, 2), 2, 1, 4, BR); a(bk(1, 2), 7, 1, 4, BR);
    a('r11', 3, 1, 4, Y); a('r11', 5, 1, 5, Y); a('r11', 6, 1, 5, Y); a('v_light', 4, 1, 5, R); a('v_light', 6, 1, 4, S);
    a('j_fold', 4, 4, 3, Y, 3, 70);
    a(pl(6, 3), 2, 5, 4, BR); a(pl(6, 1), 2, 6, 6, Y); a('v_light', 4, 6, 4, Y); a('v_light', 5, 6, 4, Y);
  });
  model('Drawbridge', true, ['ground', 16, 16], function (a) {
    each([0, 3, 6], function (y) { a(bk(4, 2), 2, y, 6, GY); a(bk(4, 2), 10, y, 6, GY); });
    a(bk(12, 2), 2, 9, 6, GY);
    each([2, 4, 6, 8, 10, 12], function (x) { a(bk(1, 2), x, 12, 6, GY); });
    a(bk(4, 2), 6, 0, 6, BR);
    a('j_fold', 7, 3, 7, K, 3, 50); a(pl(4, 6), 6, 4, 8, BR);
    a(pl(12, 3), 2, 0, 9, S);
    a('v_antenna', 2, 15, 6, R); a('v_antenna', 12, 15, 7, R); a('c_omar', 7, 0, 3, P);
  });
  model('House with a door', true, ['ground', 14, 14], function (a) { house(a, true); });
  model('Crocodile', true, ['ground', 10, 16, SAND], function (a) {
    a(bk(4, 8), 3, 0, 6, G); a(pl(4, 5), 3, 0, 1, G);
    a('j_fold', 4, 3, 5, G, 1, 35);
    a(pl(4, 5), 3, 4, 1, G); a(pl(4, 4), 3, 5, 1, G); a('v_light', 4, 6, 1, K); a('v_light', 5, 6, 1, K);
    each([1, 3], function (z) { a('v_light', 3, 3, z, W); a('v_light', 6, 3, z, W); });
    each([2, 4], function (z) { a('v_light', 3, 1, z, W); a('v_light', 6, 1, z, W); });
    a(bk(1, 1), 3, 3, 7, W); a(bk(1, 1), 6, 3, 7, W); a('v_light', 3, 6, 7, K); a('v_light', 6, 6, 7, K);
    a('v_tip', 4, 3, 9, L); a('v_tip', 5, 3, 11, L); a('v_tip', 4, 3, 13, L);
    a(bk(2, 2), 4, 0, 14, G);
    each([7, 11], function (z) { a(bk(1, 2), 2, 0, z, G); a(bk(1, 2), 7, 0, z, G); });
  });
  model('Bird', true, ['ground', 10, 10], function (a) {
    a(bk(1, 1), 4, 0, 5, O); a(bk(1, 1), 5, 0, 5, O);
    a(bk(2, 4), 4, 3, 3, B); a(bk(2, 2), 4, 6, 2, B); a(pl(2, 1), 4, 5, 2, O);
    a('v_light', 4, 9, 2, W); a('v_light', 5, 9, 2, W);
    a('j_fold', 5, 6, 4, B, 0, 30); a(pl(3, 2), 6, 7, 4, S);
    a('j_fold', 3, 6, 4, B, 2, 30); a(pl(3, 2), 1, 7, 4, S);
    a(pl(2, 2), 4, 6, 6, S);
  });
  model('Dragon with wings', true, ['ground', 16, 16], function (a) { dragon(a, true); });
  model('Folding-wing jet', true, ['ground', 16, 16, TARMAC], function (a) {
    a(pl(4, 11), 6, 0, 2, GY); a('s22', 7, 1, 2, W, 2); a(bk(2, 8), 7, 1, 4, W);
    a('v_jet', 6, 1, 9, K); a('v_jet', 9, 1, 9, K);
    a('j_fold', 8, 4, 6, GY, 0, 60); a('v_wingr', 9, 5, 5, GY);
    a('j_fold', 6, 4, 6, GY, 2, 60); a('v_wingl', 3, 5, 5, GY);
    a('v_glass', 7, 4, 4, S); a(bk(2, 3), 7, 4, 8, W); a('v_fin', 7, 7, 9, R); a('v_fin', 8, 7, 9, R);
  });
  model('Dump truck', true, ['vehicle', 6, 14], function (a) {
    chassis(a, 14, 2, 10, Y);
    a(bk(6, 1), 0, 3, 0, Y); a('v_glass4', 1, 3, 1, S); a(bk(1, 2), 0, 3, 1, Y); a(bk(1, 2), 5, 3, 1, Y);
    a(bk(6, 1), 0, 3, 3, Y); a(pl(6, 4), 0, 6, 0, Y);
    a(pl(6, 1), 0, 3, 13, Y); a('j_fold', 2, 4, 12, K, 1, 40);
    a(pl(6, 8), 0, 5, 5, O); a(bk(1, 8), 0, 6, 5, O); a(bk(1, 8), 5, 6, 5, O); a(bk(4, 1), 1, 6, 5, O);
    a('r11', 2, 6, 8, BR); a('r11', 3, 6, 10, BR); a('r11', 2, 6, 10, GY); a('r11', 4, 6, 7, GY);
  });
  model('Excavator', true, ['vehicle', 6, 10, K], function (a) {
    a('tr_s2k6', -1, 0, 1, K); a('tr_s2k6', -1, 0, 7, K);
    a(bk(6, 1), 0, 0, 0, K); a(bk(6, 4), 0, 0, 3, K); a(bk(6, 1), 0, 0, 9, K);
    a(pl(6, 8), 0, 3, 1, Y); a(bk(3, 4), 0, 4, 4, Y); a(pl(3, 4), 0, 7, 4, K); a(bk(3, 3), 3, 4, 5, Y);
    a(bk(2, 1), 3, 4, 2, Y);
    a('j_fold', 3, 7, 1, K, 1, 50); a(pl(2, 6), 3, 8, -4, Y);
    a('j_fold', 3, 9, -5, K, 1, -80); a(pl(2, 5), 3, 10, -9, Y); a(bk(2, 1), 3, 7, -9, GY);
  });
  model('Crane', true, ['ground', 14, 14, TARMAC], function (a) {
    each([0, 3, 6, 9, 12, 15], function (y) { a(bk(2, 2), 6, y, 8, Y); });
    a(bk(4, 4), 5, 0, 10, GY);
    a('j_fold', 6, 18, 7, K, 1, 30); a(pl(2, 8), 6, 19, 0, R);
    a('r11', 6, 16, 0, K); a(bk(1, 1), 6, 13, 0, GY);
    a(bk(2, 2), 6, 19, 8, GY); a('c_ben', 10, 0, 6, O);
  });
  model('Robot with arms', true, ['ground', 10, 10, TARMAC], function (a) { robot(a, true); });
  model('Snake', true, ['ground', 4, 4], function (a) {
    a(bk(1, 2), 1, 3, 2, G); a('v_light', 1, 6, 2, Y); a(pl(1, 1), 1, 6, 3, R);
    each([30, -40, 40, -30], function (angle, i) {
      a('j_swing', 1, 0, 2 + 4 * i, i % 2 ? L : G, 3, angle);
      a(pl(1, 4), 1, 3, 4 + 4 * i, i % 2 ? G : L);
    });
    a('v_tip', 1, 4, 19, Y);
  });
  model('Scorpion', true, ['ground', 10, 12, SAND], function (a) {
    a(bk(4, 5), 3, 0, 4, BR);
    each([5, 7], function (z) { a(bk(1, 1), 2, 0, z, BR); a(bk(1, 1), 7, 0, z, BR); });
    a('j_fold', 4, 3, 8, K, 3, 45); a(pl(2, 3), 4, 4, 9, BR);
    a('j_fold', 4, 5, 11, K, 3, 45); a(pl(2, 3), 4, 6, 12, BR);
    a('j_fold', 4, 7, 14, K, 3, 45); a(pl(2, 2), 4, 8, 15, BR); a('v_tip', 4, 9, 16, R);
    a('j_swing', 3, 3, 2, BR, 1, 25); a(pl(1, 3), 3, 6, 0, R);
    a('j_swing', 6, 3, 2, BR, 1, -25); a(pl(1, 3), 6, 6, 0, R);
    a('v_light', 4, 3, 4, Y); a('v_light', 5, 3, 4, Y);
  });
  model('Catapult', true, ['ground', 12, 14], function (a) {
    a(bk(1, 8), 3, 0, 4, BR); a(bk(1, 8), 8, 0, 4, BR);
    a(bk(4, 2), 4, 0, 8, BR); a(bk(4, 2), 4, 3, 8, BR);
    a('j_fold', 5, 6, 7, K, 1, 50); a(pl(2, 8), 5, 7, 0, BR);
    a(pl(2, 2), 5, 8, 0, GY); a('r11', 5, 9, 0, GY);
    a('r11', 2, 0, 1, GY); a('r11', 9, 0, 2, GY); a('c_kai', 9, 0, 12, G);
  });
  model('Laptop', true, ['ground', 10, 10, '#c9a36b'], function (a) {
    a(pl(6, 4), 2, 0, 3, GY); a(pl(4, 2), 3, 1, 4, K);
    a('j_fold', 4, 1, 6, K, 3, 100); a(pl(6, 4), 2, 2, 7, K); a(pl(4, 2), 3, 3, 8, S);
    a('r11', 8, 0, 1, R);
  });
  model('Double gate', true, ['ground', 16, 10], function (a) {
    each([0, 3, 6], function (y) { a(bk(2, 2), 1, y, 4, GY); a(bk(2, 2), 13, y, 4, GY); });
    a('v_tip', 1, 9, 4, R); a('v_tip', 14, 9, 5, R);
    a('j_swing', 3, 0, 4, K, 0, 60); a(bk(2, 1), 3, 3, 4, GY); a(bk(2, 1), 3, 6, 4, GY);
    a(bk(3, 1), 5, 3, 4, BR); a(bk(3, 1), 5, 6, 4, BR);
    a('j_swing', 9, 0, 4, K, 2, -60); a(bk(2, 1), 11, 3, 4, GY); a(bk(2, 1), 11, 6, 4, GY);
    a(bk(3, 1), 8, 3, 4, BR); a(bk(3, 1), 8, 6, 4, BR);
  });
  model('Fire truck', true, ['vehicle', 6, 16], function (a) {
    chassis(a, 16, 2, 12, R);
    a('v_glass4', 1, 3, 0, S); a(bk(1, 2), 0, 3, 0, R); a(bk(1, 2), 5, 3, 0, R); a(bk(6, 2), 0, 3, 2, R);
    a(pl(6, 4), 0, 6, 0, R); a('v_light', 1, 7, 1, B); a('v_light', 4, 7, 1, B);
    a(bk(6, 10), 0, 3, 4, R); a(bk(6, 2), 0, 3, 14, W);
    a(bk(2, 1), 2, 6, 13, GY); a('j_fold', 2, 9, 12, K, 1, 35);
    a(pl(2, 10), 2, 10, 3, GY); each([4, 6, 8, 10], function (z) { a(pl(2, 1), 2, 11, z, W); });
    a(bk(1, 4), 0, 6, 6, Y); a(bk(1, 4), 5, 6, 6, Y);
  });
  model('Shark', true, ['ground', 10, 16, SEA], function (a) {
    a(bk(2, 2), 4, 0, 7, K);
    a(bk(4, 8), 3, 3, 4, GY); a(pl(4, 5), 3, 2, 2, W); a('s42', 3, 3, 2, GY, 2);
    a('v_fin', 4, 6, 6, GY); a('v_light', 3, 6, 4, K); a('v_light', 6, 6, 4, K);
    a(pl(2, 3), 2, 6, 7, GY, 0); a(pl(2, 3), 6, 6, 7, GY);
    a('j_swing', 4, 6, 10, GY, 3, 30); a(pl(2, 3), 4, 9, 12, GY); a(bk(2, 2), 4, 3, 12, GY);
    a('v_fin', 4, 10, 13, GY); a('v_fin', 5, 10, 13, GY);
  });
  model('Butterfly', true, ['ground', 12, 12], function (a) {
    a(bk(2, 2), 5, 0, 5, G); a(bk(2, 6), 5, 3, 3, K);
    a('j_fold', 6, 6, 5, K, 0, 35); a(pl(4, 6), 7, 7, 3, PK); a(pl(2, 2), 8, 8, 4, Y); a(pl(2, 2), 8, 8, 6, P);
    a('j_fold', 4, 6, 5, K, 2, 35); a(pl(4, 6), 1, 7, 3, PK); a(pl(2, 2), 2, 8, 4, Y); a(pl(2, 2), 2, 8, 6, P);
    a('v_antenna', 5, 6, 3, K); a('v_antenna', 6, 6, 3, K);
  });
  model('Flower', true, ['ground', 12, 12], function (a) {
    a(bk(2, 2), 5, 0, 5, G); a(pl(4, 2), 5, 3, 5, L); a(bk(2, 2), 5, 4, 5, G); a(pl(4, 2), 3, 7, 5, L); a(bk(2, 2), 5, 8, 5, G);
    a(bk(4, 4), 4, 11, 4, Y); a(bk(2, 2), 5, 14, 5, O);
    a('j_fold', 7, 14, 5, Y, 0, 45); a(pl(3, 2), 8, 15, 5, PK);
    a('j_fold', 3, 14, 5, Y, 2, 45); a(pl(3, 2), 1, 15, 5, PK);
    a('j_fold', 5, 14, 3, Y, 1, 45); a(pl(2, 3), 5, 15, 1, PK);
    a('j_fold', 5, 14, 7, Y, 3, 45); a(pl(2, 3), 5, 15, 8, PK);
  });

  // ---------------- Mega Castle ----------------
  // Stone by stone: paint cells into brick layers, then build() pairs them into 2-long stones laid in
  // a running bond (each layer shifted by one stud), so every stone rests on the layer below.
  // h = 3 builds with thick blocks, h = 1 with thin ones; len is the longest stone (2 by default),
  // and lens can give some materials their own length.
  function masonry(a, y0, shades, h, len, lens) {
    h = h || 3; len = len || 2;
    var g = [], piece = h === 1 ? pl : bk, loose = [];
    function get(k, x, z) { return g[k] && g[k][x + ',' + z]; }
    function put(x, z, k, m) { (g[k] = g[k] || {})[x + ',' + z] = m; }
    function box(x0, z0, w, d, k0, k1, m) {
      for (var k = k0; k <= k1; k++) for (var x = x0; x < x0 + w; x++) for (var z = z0; z < z0 + d; z++) put(x, z, k, m);
    }
    function ring(x0, z0, w, d, k0, k1, m, pick) {
      for (var k = k0; k <= k1; k++) for (var x = x0; x < x0 + w; x++) for (var z = z0; z < z0 + d; z++) {
        if ((x === x0 || z === z0 || x === x0 + w - 1 || z === z0 + d - 1) && (!pick || pick(x, z))) put(x, z, k, m);
      }
    }
    function clear(x0, z0, w, d, k0, k1) {
      for (var k = k0; k <= k1; k++) for (var x = x0; x < x0 + w; x++) for (var z = z0; z < z0 + d; z++) if (g[k]) delete g[k][x + ',' + z];
    }
    // one big block laid directly (a floor or a lintel); the cells it covers count as support
    function slab(x, z, w, d, k, c) { a(piece(w, d), x, y0 + h * k, z, c); box(x, z, w, d, k, k, '#'); }
    function build() {
      g.forEach(function (cellsOf, k) {
        var used = {}, cells = Object.keys(cellsOf).map(function (s) { var q = s.split(','); return [+q[0], +q[1]]; });
        cells.sort(function (p, q) { return p[1] - q[1] || p[0] - q[0]; });
        function mat(x, z) { return used[x + ',' + z] ? undefined : cellsOf[x + ',' + z]; }
        function held(x, z) { return k === 0 || !!get(k - 1, x, z); }
        function lay(x, z, w, d, m) {
          for (var i = 0; i < w; i++) for (var j = 0; j < d; j++) used[(x + i) + ',' + (z + j)] = true;
          var tones = shades[m], n = ((x * 73856093) ^ (z * 19349663) ^ (k * 83492791)) >>> 0;
          a(piece(w, d), x, y0 + h * k, z, tones[n % tones.length]);
        }
        var solid = function (m) { return m && m !== '#' && m === m.toUpperCase(); };
        // stones over a gap first: join each to a neighbor that has something under it
        cells.forEach(function (c) {
          var x = c[0], z = c[1], m = mat(x, z);
          if (!solid(m) || held(x, z)) return;
          for (var n = 1; n <= 3; n++) {                         // reach up to three studs for a footing
            var done = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(function (s) {
              for (var i = 1; i <= n; i++) if (!solid(mat(x + s[0] * i, z + s[1] * i))) return false;
              var nx = x + s[0] * n, nz = z + s[1] * n;
              if (!held(nx, nz)) return false;
              lay(Math.min(x, nx), Math.min(z, nz), s[0] ? n + 1 : 1, s[1] ? n + 1 : 1, m);
              return true;
            });
            if (done) return;
          }
          loose.push([x, k, z]);
        });
        cells.forEach(function (c) {
          var x = c[0], z = c[1], m = mat(x, z);
          if (!m || m === '#') return;
          if (!solid(m)) { lay(x, z, 1, 1, m); return; }
          var same = function (i, j) { return cellsOf[(x + i) + ',' + (z + j)] === m ? 1 : 0; };
          var alongX = same(1, 0) + same(-1, 0) >= same(0, 1) + same(0, -1);
          // run on to the next joint; joints shift by half a stone on every other layer
          var ln = (lens && lens[m]) || len, at = (alongX ? x : z) + (k % 2) * (ln / 2), n = 1;
          while (ln > 1 && (at + n) % ln !== 0 && (alongX ? mat(x + n, z) : mat(x, z + n)) === m) n++;
          lay(x, z, alongX ? n : 1, alongX ? 1 : n, m);
        });
      });
    }
    return { get: get, put: put, box: box, ring: ring, clear: clear, slab: slab, build: build, loose: loose };
  }

  model('Mega Castle', true, ['ground', 32, 32, SEA], function (a) {
    var WALL = 4, CORNER = 8, GATE = 7, KEEP = 10;      // heights, in brick layers
    var DARK = '#8d939c', PALE = '#b6bbc2', TAN = '#d9c7a0', RD = '#c62f2a', COB = '#c9b68d';
    var m = masonry(a, 1, {
      S: [GY, DARK, GY, PALE], s: [GY], T: [DARK, GY, '#7d838c'], D: [TAN, COB], W: [W, '#e6e6e0'],
      R: [R, RD], B: [B, '#1c58b0'], N: [BR, '#7a4e31'], k: [K], g: [S]
    });
    var x, z, checker = function (px, pz) { return (px + pz) % 2 === 0; };
    // the island the castle stands on, and the far bank of the moat
    for (x = 2; x < 30; x += 2) for (z = 2; z < 26; z += 2) a(pl(2, 2), x, 0, z, (x + z) % 4 ? GRASS : '#4fae55');
    for (x = 0; x < 32; x += 4) a(pl(4, 2), x, 0, 30, x === 12 || x === 16 ? COB : GRASS);

    // curtain wall: two stones thick with a walk on top, a parapet and battlements
    m.ring(3, 3, 26, 22, 0, WALL - 1, 'S'); m.ring(4, 4, 24, 20, 0, WALL - 1, 'S');
    m.ring(3, 3, 26, 22, WALL, WALL, 'S'); m.ring(3, 3, 26, 22, WALL + 1, WALL + 1, 's', checker);

    function tower(tx, tz, size, top, thick) {
      m.clear(tx, tz, size, size, 0, 13);
      m.ring(tx, tz, size, size, 0, top - 1, 'T');
      if (thick) m.ring(tx + 1, tz + 1, size - 2, size - 2, 0, top - 1, 'T');
      var mid = size / 2;
      for (var k = 2; k < top - 1; k += 3) {                         // arrow slits
        m.put(tx + mid, tz, k, 'k'); m.put(tx + mid - 1, tz + size - 1, k, 'k');
        m.put(tx, tz + mid - 1, k, 'k'); m.put(tx + size - 1, tz + mid, k, 'k');
      }
      m.slab(tx, tz, size, size, top, DARK);
      m.ring(tx, tz, size, size, top + 1, top + 1, 's', checker);
      if (size >= 6) {                                               // red roof with a spire
        var off = (size - 4) / 2;
        m.box(tx + off, tz + off, 4, 4, top + 1, top + 1, 'R'); m.box(tx + off + 1, tz + off + 1, 2, 2, top + 2, top + 2, 'R');
        a('v_cone', tx + off + 1, 1 + 3 * (top + 3), tz + off + 1, R);
      }
    }
    each([[2, 2], [24, 2], [2, 20], [24, 20]], function (q) { tower(q[0], q[1], 6, CORNER, true); });
    each([[2, 11], [26, 11], [14, 2]], function (q) { tower(q[0], q[1], 4, WALL + 2, false); });   // wall towers
    // gatehouse: two towers, a passage with a portcullis, and a room over the gate
    tower(10, 22, 4, GATE, false); tower(18, 22, 4, GATE, false);
    m.clear(14, 22, 4, 4, 0, 13);
    m.slab(13, 23, 6, 1, 3, DARK); m.slab(13, 24, 6, 1, 3, DARK);
    m.box(14, 23, 4, 2, 4, GATE - 1, 'T'); m.put(15, 24, 5, 'k'); m.put(16, 24, 5, 'k');
    m.box(14, 23, 4, 2, GATE, GATE, 's'); m.clear(14, 23, 4, 1, GATE, GATE); m.clear(15, 24, 1, 1, GATE, GATE); m.clear(17, 24, 1, 1, GATE, GATE);
    each([14, 15, 16, 17], function (px) { a('v_antenna', px, 1, 23, K); });
    a('v_antenna', 11, 1 + 3 * (GATE + 1), 23, R); a('v_antenna', 19, 1 + 3 * (GATE + 1), 23, R);

    // the great tower
    tower(12, 6, 8, KEEP, true);
    m.clear(15, 13, 2, 1, 0, 1); m.clear(15, 12, 2, 1, 0, 1);
    for (var k = 4; k < KEEP - 1; k += 3) each([2, 5], function (o) {
      m.put(12 + o, 13, k, 'g'); m.put(12 + o, 6, k, 'g'); m.put(12, 6 + o, k, 'g'); m.put(19, 6 + o, k, 'g');
    });

    // great hall (tan, red roof) on the east side
    m.ring(21, 9, 5, 10, 0, 3, 'D'); m.clear(21, 13, 1, 2, 0, 1);
    each([10, 16], function (pz) { m.put(21, pz, 1, 'g'); m.put(21, pz, 2, 'g'); });
    m.slab(21, 9, 5, 10, 4, RD); m.box(22, 9, 3, 10, 5, 5, 'R'); m.box(23, 9, 1, 10, 6, 6, 'R');
    // chapel (white, blue roof, bell tower) on the west side
    m.ring(6, 9, 5, 7, 0, 3, 'W'); m.clear(10, 12, 1, 1, 0, 1);
    each([10, 14], function (pz) { m.put(10, pz, 2, 'g'); m.put(6, pz, 2, 'g'); });
    m.slab(6, 9, 5, 7, 4, B); m.box(7, 9, 3, 7, 5, 5, 'B'); m.box(8, 11, 1, 3, 6, 6, 'B');
    m.box(8, 12, 1, 1, 7, 8, 'W'); a('v_tip', 8, 1 + 27, 12, Y);
    // stable: three brown walls and a flat roof
    m.ring(8, 17, 5, 4, 0, 1, 'N'); m.clear(9, 20, 3, 1, 0, 1); m.slab(8, 17, 5, 4, 2, COB);
    // buttresses against the outside of the wall
    each([8, 11, 20, 23], function (p) { m.box(p, 2, 1, 1, 0, 2, 'S'); });
    each([8, 17], function (p) { m.box(2, p, 1, 1, 0, 2, 'S'); m.box(29, p, 1, 1, 0, 2, 'S'); });
    each([8, 23], function (p) { m.box(p, 25, 1, 1, 0, 2, 'S'); });
    m.build();

    // courtyard: cobbles wherever nothing else stands, a well, barrels, trees and people
    var keepOff = {};
    each([[20, 19], [21, 19], [20, 20], [21, 20], [9, 21], [11, 21], [22, 20], [23, 20], [9, 6], [22, 6], [19, 16], [20, 16], [12, 15], [13, 15],
      [15, 18], [16, 18]], function (q) { keepOff[q[0] + ',' + q[1]] = true; });
    var open = function (px, pz) { return !m.get(0, px, pz) && !keepOff[px + ',' + pz]; };
    for (x = 5; x < 27; x += 2) for (z = 5; z < 23; z += 2) {
      if (open(x, z) && open(x + 1, z) && open(x, z + 1) && open(x + 1, z + 1)) a(pl(2, 2), x, 1, z, (x * 3 + z) % 5 < 2 ? GY : COB);
    }
    a(bk(2, 2), 20, 1, 19, GY); a(pl(2, 2), 20, 4, 19, S);
    a('r11', 9, 1, 21, BR); a('r11', 11, 1, 21, BR); a('r11', 22, 1, 20, BR); a('r11', 23, 1, 20, BR); a('r11', 22, 4, 20, BR);
    each([[9, 6], [22, 6]], function (q) {
      a(bk(1, 1), q[0], 1, q[1], BR); a(bk(1, 1), q[0], 4, q[1], BR); a(bk(3, 3), q[0] - 1, 7, q[1] - 1, G); a(bk(1, 1), q[0], 10, q[1], L);
    });
    a('c_omar', 15, 1, 18, P); a('c_mia', 19, 1, 16, PK); a('c_ben', 9, 1 + 3 * WALL, 4, B); a('c_kai', 22, 1 + 3 * WALL, 23, R);
    a('c_lily', 12, 1, 15, Y);
    // drawbridge: one hinge at the gate carries the deck over the moat
    a('j_fold', 15, 1, 25, BR, 3, 30); a(pl(4, 5), 14, 2, 26, BR);
    a(pl(1, 5), 14, 3, 26, K); a(pl(1, 5), 17, 3, 26, K);
  });

  // ---------------- Kyoto Tower ----------------
  // Built from thin blocks only, one level at a time: the nine-story building, the round base on its
  // roof, the white shaft, the observation deck and the spire. One stud is about 1.9 m.
  model('Kyoto Tower', false, ['ground', 32, 24, '#b9bcc0'], function (a) {
    var VERM = '#e8502a', CX = 16, CZ = 12;
    var m = masonry(a, 0, {
      B: ['#ecebe4', '#e2e0d7'], G: ['#34465a', '#3f546b', '#2d3c4e'], W: [W, '#ecece6'], V: [VERM, '#dd4722'], D: ['#8d939c']
    }, 1, 2, { B: 4 });
    // the building: glass shop fronts between piers, then eight floors of ribbon windows
    m.ring(1, 2, 30, 20, 0, 37, 'B');
    for (var k = 0; k < 38; k++) {
      var floor = (k - 6) % 4, glass = k < 5 || (k >= 6 && (floor === 1 || floor === 2));
      if (!glass) continue;
      for (var p = 2; p < 30; p++) if ((p - 1) % 4) { m.put(p, 2, k, 'G'); m.put(p, 21, k, 'G'); }
      for (p = 3; p < 21; p++) if ((p - 2) % 4) { m.put(1, p, k, 'G'); m.put(30, p, k, 'G'); }
    }
    each([1, 11, 21], function (x) { m.slab(x, 2, 10, 10, 38, '#c9ccd0'); m.slab(x, 12, 10, 10, 38, '#c9ccd0'); });
    m.ring(1, 2, 30, 20, 39, 40, 'B');
    // rings and discs around the tower's axis; `skin` picks the material of the outermost stud
    function round(k0, k1, r0, r1, thick, mat, skin) {
      for (var k = k0; k <= k1; k++) {
        var r = k1 === k0 ? r0 : r0 + (r1 - r0) * (k - k0) / (k1 - k0);
        for (var x = 0; x < 32; x++) for (var z = 0; z < 24; z++) {
          var d = Math.sqrt((x + 0.5 - CX) * (x + 0.5 - CX) + (z + 0.5 - CZ) * (z + 0.5 - CZ));
          if (d <= r && d > r - thick) m.put(x, z, k, skin && d > r - 1 ? skin : mat);
        }
      }
    }
    round(39, 46, 7.5, 7.5, 3.4, 'W'); round(42, 44, 7.5, 7.5, 3.4, 'W', 'G');          // two-story round base
    round(47, 52, 6, 6, 2.6, 'W'); round(49, 50, 6, 6, 2.6, 'W', 'G');
    for (k = 53; k <= 70; k++) {                                                        // the shaft flares out at its foot
      var t = (70 - k) / 17;
      round(k, k, 3 + 2 * t * t, 0, 2.6, 'W');
    }
    round(71, 118, 3, 2.6, 9, 'W');                                                     // the shaft
    round(119, 128, 3, 6.5, 2.8, 'W');                                                  // observation deck: underside,
    round(129, 131, 6.5, 6.5, 2.8, 'W', 'G');                                           // windows,
    round(132, 133, 6.9, 6.9, 3.2, 'V');                                                // vermilion ring,
    round(134, 137, 6, 4.6, 2.8, 'W');                                                  // roof
    round(138, 141, 4, 4, 2.6, 'W'); round(139, 140, 4, 4, 2.6, 'W', 'G');              // upper deck
    round(142, 144, 4.3, 3.2, 3, 'V');
    round(145, 150, 2.1, 2.1, 9, 'W');                                                  // spire
    round(151, 162, 1.6, 1.6, 9, 'V');
    round(163, 168, 1.2, 1.2, 9, 'W');
    m.build();
    a('v_antenna', 15, 169, 11, VERM); a('v_light', 16, 169, 12, R);
    // street level
    each([[3, 0], [9, 0], [22, 0], [28, 0]], function (q) {
      a(pl(1, 1), q[0], 0, q[1], BR); a(bk(1, 1), q[0], 1, q[1], BR); a(bk(1, 1), q[0], 4, q[1], BR); a(bk(3, 2), q[0] - 1, 7, q[1], G); a(pl(1, 1), q[0], 10, q[1], L);
    });
    a('c_yuki', 13, 0, 22, R); a('c_leo', 18, 0, 23, B); a('c_ana', 6, 0, 23, Y); a('c_sam', 25, 0, 22, O);
    if (m.loose.length && typeof console !== 'undefined') console.warn('Kyoto Tower: loose cells', JSON.stringify(m.loose));
  });

  // ---------------- Super Castle ----------------
  // Thin blocks only, like Kyoto Tower. An island in a moat carries the outer wall with its round
  // corner towers, square wall towers and gatehouse; inside it a raised inner ward with four taller
  // towers; on that the keep with four turrets, and the great tower standing on the keep's roof.
  model('Super Castle', true, ['ground', 32, 32, SEA], function (a) {
    var DARK = '#8d939c', PALE = '#b6bbc2', TAN = '#d9c7a0', COB = '#c9b68d', RD = '#c62f2a', NAVY = '#1c58b0';
    var m = masonry(a, 1, {
      S: [GY, DARK, GY, PALE], T: [DARK, GY, '#7d838c'], D: [TAN, COB, '#e3d3ae'], F: [COB, TAN], C: [PALE, '#c6cad0', GY],
      R: [R, RD], B: [B, NAVY], s: [GY], t: [DARK], d: [TAN], k: [K], w: [Y], g: [S]
    }, 1, 2);
    var WALL = 29, GATE = 38, WARD = 40, KEEP = 80;            // heights, in levels of thin blocks
    var x, z, k, checker = function (px, pz) { return (px + pz) % 2 === 0; };
    // the island and the far bank of the moat
    for (x = 1; x < 31; x += 2) for (z = 2; z < 26; z += 2) {
      if (x === 15 && z === 24) a(pl(2, 1), x, 0, z, COB);              // water under the drawbridge's moving half
      else a(pl(2, 2), x, 0, z, (x + z) % 4 < 2 ? GRASS : '#4fae55');
    }
    for (x = 0; x < 32; x += 4) a(pl(4, 2), x, 0, 30, x === 12 || x === 16 ? COB : GRASS);

    // discs and rings around a point; cells under a slab are left alone
    function round(cx, cz, k0, k1, r0, r1, thick, mat, pick) {
      for (var k = k0; k <= k1; k++) {
        var r = k1 === k0 ? r0 : r0 + (r1 - r0) * (k - k0) / (k1 - k0);
        for (var x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) for (var z = Math.floor(cz - r - 1); z <= cz + r + 1; z++) {
          var d = Math.sqrt((x + 0.5 - cx) * (x + 0.5 - cx) + (z + 0.5 - cz) * (z + 0.5 - cz));
          if (d <= r && d > r - thick && m.get(k, x, z) !== '#' && (!pick || pick(x, z))) m.put(x, z, k, mat);
        }
      }
    }
    // a round tower: shaft, a wider fighting deck with battlements, and (with `roof`) a pointed roof
    function tower(cx, cz, r, k0, top, mat, small, roof, slit) {
      round(cx, cz, k0, top, r, r, 9, mat);
      for (var k = k0 + 8; k < top - 4; k += 10) each([[r - 0.5, 0], [-r + 0.5, 0], [0, r - 0.5], [0, -r + 0.5]], function (q, i) {
        var px = Math.floor(cx + q[0] - (q[1] && cx % 1 === 0 ? i % 2 : 0)), pz = Math.floor(cz + q[1] - (q[0] ? i % 2 : 0));
        for (var j = 0; j < 3; j++) if (m.get(k + j, px, pz) === mat) m.put(px, pz, k + j, slit || 'k');
      });
      round(cx, cz, top + 1, top + 3, r + 0.3, r + 0.9, 9, mat);
      round(cx, cz, top + 4, top + 4, r + 0.9, 0, 9, mat);
      round(cx, cz, top + 5, top + 6, r + 0.9, r + 0.9, 1, small, checker);
      if (!roof) return top + 5;
      var h = Math.round(r * 5), tip = top + 5 + h;
      round(cx, cz, top + 5, tip, r - 0.1, 0.75, 9, roof);
      return tip + 1;
    }

    // outer wall, two studs thick, with a parapet and battlements
    m.ring(2, 3, 28, 22, 0, WALL, 'S'); m.ring(3, 4, 26, 20, 0, WALL, 'S');
    m.ring(2, 3, 28, 22, WALL + 1, WALL + 3, 'S'); m.ring(2, 3, 28, 22, WALL + 4, WALL + 5, 's', checker);
    for (k = 14; k < 18; k++) {                                              // arrow slits
      for (x = 8; x < 25; x += 4) if (x !== 16) m.put(x, 3, k, 'k');
      for (z = 9; z < 20; z += 5) { m.put(2, z, k, 'k'); m.put(29, z, k, 'k'); }
    }
    // square towers on the back and side walls
    each([[14, 2], [1, 12], [27, 12]], function (q) {
      m.box(q[0], q[1], 4, 4, 0, WALL + 12, 'T');
      for (k = 10; k < WALL + 9; k += 9) for (var j = 0; j < 3; j++) {
        m.put(q[0] + 1, q[1], k + j, 'k'); m.put(q[0] + 2, q[1] + 3, k + j, 'k'); m.put(q[0], q[1] + 2, k + j, 'k'); m.put(q[0] + 3, q[1] + 1, k + j, 'k');
      }
      m.ring(q[0], q[1], 4, 4, WALL + 13, WALL + 14, 't', checker);
    });
    // inner ward: a raised stone terrace with its own wall
    m.ring(7, 8, 18, 12, 0, 12, 'S'); m.ring(8, 9, 16, 10, 0, 12, 'S');
    m.box(9, 10, 14, 8, 12, 12, 'F');
    for (x = 11; x < 21; x += 2) m.slab(x, 9, 2, 10, 12, x % 4 === 3 ? COB : TAN);
    m.slab(8, 11, 3, 6, 12, COB); m.slab(21, 11, 3, 6, 12, COB);
    m.ring(7, 8, 18, 12, 13, WARD, 'S'); m.ring(8, 9, 16, 10, 13, WARD - 3, 'S');
    m.ring(7, 8, 18, 12, WARD + 1, WARD + 2, 's', checker);
    // stairs from the gate up to the inner ward, and the inner gate
    m.box(14, 20, 4, 1, 0, 11, 'C'); m.box(14, 21, 4, 1, 0, 7, 'C'); m.box(14, 22, 4, 1, 0, 3, 'C');
    // the keep, with lit windows, and its four turrets
    m.ring(12, 10, 8, 8, 13, KEEP, 'D'); m.ring(13, 11, 6, 6, 13, KEEP, 'D');
    for (k = 22; k < KEEP - 4; k += 11) for (var j = 0; j < 4; j++) {
      each([14, 17], function (p) { m.put(p, 17, k + j, 'w'); m.put(p, 10, k + j, 'w'); m.put(12, p - 1, k + j, 'w'); m.put(19, p - 1, k + j, 'w'); });
    }
    m.box(15, 17, 2, 1, 13, 19, 'k');
    var tops = [];
    each([[12, 10], [20, 10], [12, 18], [20, 18]], function (q) { tops.push([q, tower(q[0], q[1], 2, 13, KEEP + 16, 'T', 't', 'B')]); });
    // inner ward towers and outer corner towers, from the ground up
    each([[8, 9], [24, 9], [8, 19], [24, 19]], function (q) { tops.push([q, tower(q[0], q[1], 2.5, 0, WARD + 22, 'T', 't', 'R')]); });
    each([[4, 5], [28, 5], [4, 23], [28, 23]], function (q) { tops.push([q, tower(q[0], q[1], 3, 0, WALL + 15, 'S', 's', 'R')]); });
    // gatehouse: two towers, the gate passage and a room over it
    var g1 = tower(11.5, 23, 2.5, 0, GATE, 'T', 't'), g2 = tower(20.5, 23, 2.5, 0, GATE, 'T', 't');
    m.clear(14, 23, 4, 2, 0, 11);
    m.slab(13, 23, 6, 1, 12, DARK); m.slab(13, 24, 6, 1, 12, DARK);
    m.box(14, 23, 4, 2, 13, GATE - 1, 'T');
    for (k = 18; k < 22; k++) { m.put(15, 24, k, 'k'); m.put(16, 24, k, 'k'); }
    m.box(14, 24, 4, 1, GATE, GATE + 1, 't'); m.clear(15, 24, 1, 1, GATE, GATE + 1); m.clear(17, 24, 1, 1, GATE + 1, GATE + 1);
    m.clear(14, 18, 4, 2, 13, 22);
    m.slab(13, 18, 6, 1, 23, DARK); m.slab(13, 19, 6, 1, 23, DARK);
    // the keep's roof walk and the great tower standing on it
    m.slab(12, 10, 8, 8, KEEP + 1, DARK);
    m.ring(12, 10, 8, 8, KEEP + 2, KEEP + 4, 'D'); m.ring(12, 10, 8, 8, KEEP + 5, KEEP + 6, 'd', checker);
    var tip = tower(16, 14, 3, KEEP + 2, KEEP + 60, 'D', 'd', 'B', 'w');
    // paving in the lower ward, wherever nothing else stands (not inside the hollow terrace)
    for (x = 4; x < 28; x++) for (z = 5; z < 23; z++) if (!m.get(0, x, z) && !(x > 8 && x < 23 && z > 9 && z < 18)) m.put(x, z, 0, 'C');
    m.build();

    each(tops, function (q) { a('v_tip', q[0][0] - 1, 1 + q[1], q[0][1] - 1, Y); });
    a('v_antenna', 15, 1 + tip, 13, K); a(pl(1, 2), 15, 1 + tip + 6, 13, R); a('v_light', 16, 1 + tip, 14, Y);
    a('v_antenna', 11, 1 + g1, 23, R); a('v_antenna', 20, 1 + g2, 23, R);
    each([14, 15, 16, 17], function (px) { a('v_antenna', px, 1, 23, K); a('v_antenna', px, 7, 23, K); });
    // people, trees, and the drawbridge on its hinge
    a('c_omar', 9, 14, 13, P); a('c_mia', 21, 14, 14, PK); a('c_ben', 4, 2, 10, B); a('c_lily', 26, 2, 10, Y); a('c_kai', 8, 1, 30, R);
    each([[3, 30], [26, 31], [22, 30]], function (q) {
      a(bk(1, 1), q[0], 1, q[1], BR); a(bk(1, 1), q[0], 4, q[1], BR); a(bk(3, 2), q[0] - 1, 7, q[1] - (q[1] === 31 ? 1 : 0), G); a(pl(1, 1), q[0], 10, q[1], L);
    });
    a('j_fold', 15, 1, 24, BR, 3, 30); a(pl(4, 5), 14, 2, 25, BR);
    a(pl(1, 5), 14, 3, 25, K); a(pl(1, 5), 17, 3, 25, K);
    if (m.loose.length && typeof console !== 'undefined') console.warn('Super Castle: loose cells', JSON.stringify(m.loose));
  });

  // ---------------- Ginkaku-ji ----------------
  // The Silver Pavilion in Kyoto, in thin blocks only. One stud is about half a meter. A stone
  // platform carries the lower story (posts, white paper screens, a veranda toward the pond); its
  // shingled roof skirts the smaller upper story with the bell-shaped windows and a railed balcony;
  // on top the pyramid roof with flared eaves and the bronze phoenix. Around it the mossy garden:
  // the pond, the striped sand terrace, the sand cone, and a wooded hill behind.
  model('Ginkaku-ji', false, ['ground', 32, 32, '#5e9d4f'], function (a) {
    var WOOD = '#4a2f1b', SHINGLE = '#4b4640', GOLD = '#c9a227', LEAF = { U: '#b3261e', O: '#d8572a', E: '#e9b824' };
    // everything is laid as single studs, on plates where a floor or an overhang needs carrying
    var m = masonry(a, 0, {
      M: ['#5e9d4f', '#57b85a', '#4f9a48', '#68a856'], D: ['#6a5a3c', '#5f5136'], A: ['#4db8e8', '#45a9d8', '#5cc1ee'], N: ['#eeeade', '#e6e1d3'], Q: ['#d3ccb9', '#cbc4b0'],
      S: [GY, '#8d939c', '#b6bbc2'], C: ['#c9b68d', '#d9c7a0'], W: [WOOD, '#56371f', '#402817'], V: ['#6b452a', '#74502f', '#62401f'],
      P: ['#f1ede0', '#e9e4d6'], R: [SHINGLE, '#5a544c', '#3f3a35', '#544e46'], F: ['#8a5a3a', '#7b5033'], T: ['#d7c98f', '#cdbf86'],
      U: ['#c62f2a', '#b3261e', '#e3352f', '#d8572a'], O: ['#f58a1f', '#e8742a', '#d8572a', '#f7a13a'], E: ['#f7cf2d', '#f58a1f', '#e9b824'],
      s: [GY, '#8d939c'], w: [WOOD], k: [K], t: ['#6b4a2b', '#5c3f24'], y: [GOLD]
    }, 1, 2, { M: 1, N: 1, Q: 1, R: 1, U: 1, O: 1, E: 1, D: 1, A: 1, S: 1, W: 1, V: 1, P: 1, F: 1, T: 1, C: 1 });
    var x, z, k;
    var G0 = 3;                                               // the garden floor lies on three layers of earth
    // LX.. = the lower story's outer wall, UX.. = the upper story's; levels count from the base plate
    var LX = 7, LZ = 10, LW = 18, LD = 16, UX = 10, UZ = 12, UW = 12, UD = 12;
    var L0 = G0 + 4, LTOP = L0 + 14, U0 = LTOP + 10, UTOP = U0 + 14;
    function pond(px, pz) {
      var e1 = Math.pow((px + 0.5 - 20) / 12, 2) + Math.pow((pz + 0.5 - 32) / 5, 2), e2 = Math.pow((px + 0.5 - 32) / 5, 2) + Math.pow((pz + 0.5 - 22) / 10, 2);
      return e1 < 1 || e2 < 1;
    }
    function sand(px, pz) { return px < 6 && pz >= 11 && pz < 22; }
    function hill(px, pz) {                                   // how high the ground rises behind the pavilion
      var back = (9 - pz) * 3.2 + ((px * 7 + pz * 13) % 3) - 1, side = px >= 28 && pz < 13 ? (px - 27) * 2.4 + (pz % 2) : 0;
      var left = px < 3 && pz < 11 ? (3 - px) * 2 : 0;
      return Math.max(0, Math.floor(Math.max(back, side, left)));
    }
    // a ring of cells `o` studs outside (or inside) a rectangle, on one level
    function ringAt(x0, z0, w, d, o, k, mat, pick) {
      for (var px = x0 - o; px < x0 + w + o; px++) for (var pz = z0 - o; pz < z0 + d + o; pz++) {
        var edge = px === x0 - o || pz === z0 - o || px === x0 + w + o - 1 || pz === z0 + d + o - 1;
        if (edge && m.get(k, px, pz) !== '#' && (!pick || pick(px, pz))) m.put(px, pz, k, mat);
      }
    }
    // square plates on the four corners of a rectangle grown by `o`, reaching `size` studs back in:
    // they carry the corner of an overhang, which no single stone could reach
    function corners(x0, z0, w, d, o, size, k, c) {
      each([[x0 - o, z0 - o], [x0 + w + o - size, z0 - o], [x0 - o, z0 + d + o - size], [x0 + w + o - size, z0 + d + o - size]], function (q) {
        m.slab(q[0], q[1], size, size, k, c);
      });
    }
    // brackets under an eave: each level reaches one stud further out, so every stone has a footing
    function brackets(x0, z0, w, d, top, reach) {
      for (var j = 1; j <= reach; j++) {
        for (var o = 1; o <= j; o++) ringAt(x0, z0, w, d, o, top - reach + j, 'W');
        corners(x0, z0, w, d, j, j + 1, top - reach + j, WOOD);
      }
    }
    // a solid roof layer: everything inside the rectangle grown by ox and oz, except `hole`
    function roofLayer(x0, z0, w, d, ox, oz, k, hole) {
      for (var px = x0 - ox; px < x0 + w + ox; px++) for (var pz = z0 - oz; pz < z0 + d + oz; pz++) {
        if (hole && px >= hole[0] && px < hole[0] + hole[2] && pz >= hole[1] && pz < hole[1] + hole[3]) continue;
        if (m.get(k, px, pz) !== '#') m.put(px, pz, k, 'R');
      }
    }
    function disc(cx, cz, k, r, mat) {
      for (var px = Math.floor(cx - r - 1); px <= cx + r + 1; px++) for (var pz = Math.floor(cz - r - 1); pz <= cz + r + 1; pz++) {
        if (px < 0 || pz < 0 || px > 31 || pz > 31) continue;
        var d = Math.sqrt((px + 0.5 - cx) * (px + 0.5 - cx) + (pz + 0.5 - cz) * (pz + 0.5 - cz));
        if (d <= r && !m.get(k, px, pz)) m.put(px, pz, k, mat);
      }
    }
    // A tree: a trunk, then pads of leaves. Each pad is one plate with a rounder layer of leaves on
    // it, so the crown can widen as it goes up; above the widest pad it closes again.
    function tree(tx, tz, trunk, size, mat) {
      var k = G0 + 2 + hill(tx, tz), j;
      for (j = 0; j < trunk; j++) m.put(tx, tz, k++, 't');
      for (j = 1; j <= size; j++) {
        m.slab(tx - j, tz - j, 2 * j + 1, 2 * j + 1, k++, LEAF[mat]);
        disc(tx + 0.5, tz + 0.5, k++, j + 0.7, mat);
      }
      each(size === 3 ? [3.6, 3.1, 2.5, 1.7] : size === 2 ? [2.5, 1.7] : [1.2], function (r) { disc(tx + 0.5, tz + 0.5, k++, r, mat); });
    }

    // ---- earth, then the garden floor: water, sand, moss; the ground rises around the pond
    m.box(0, 0, 32, 32, 0, G0 - 1, 'D');
    for (x = 0; x < 32; x++) for (z = 0; z < 32; z++) {
      m.put(x, z, G0, pond(x, z) ? 'A' : sand(x, z) ? 'N' : 'M');
      if (pond(x, z)) continue;
      m.put(x, z, G0 + 1, sand(x, z) ? 'N' : 'M');
      for (k = 2; k <= 1 + hill(x, z); k++) m.put(x, z, G0 + k, 'M');
    }
    // rocks on the bank, stepping stones in the water
    for (x = 0; x < 32; x++) for (z = 12; z < 32; z++) {
      var bank = !pond(x, z) && (pond(x + 1, z) || pond(x - 1, z) || pond(x, z + 1) || pond(x, z - 1));
      if (bank && (x * 5 + z * 3) % 4 === 0) { m.put(x, z, G0 + 2, 'S'); if ((x + z) % 3 === 0) m.put(x, z, G0 + 3, 's'); }
    }
    each([[22, 29], [24, 30], [26, 29], [28, 27]], function (q) { m.put(q[0], q[1], G0 + 1, 's'); });
    // the sand terrace with its raked stripes, and the sand cone
    m.box(0, 11, 6, 11, G0 + 2, G0 + 3, 'N');
    for (z = 11; z < 22; z++) m.box(0, z, 6, 1, G0 + 4, G0 + 4, z % 2 ? 'N' : 'Q');
    each([3.4, 3.3, 3.1, 2.9, 2.7, 2.5, 2.3, 2.1, 1.9, 1.7, 1.5], function (r, j) { disc(3.5, 27, G0 + 2 + j, r, 'N'); });
    // the path from the gate to the steps
    m.box(7, 29, 2, 3, G0 + 1, G0 + 1, 'C'); m.box(7, 28, 6, 1, G0 + 1, G0 + 1, 'C');

    // ---- stone platform, veranda and steps
    m.box(LX - 1, LZ - 1, LW + 2, LD + 2, G0 + 1, G0 + 3, 'S');
    m.box(LX - 1, LZ + LD + 1, LW + 2, 1, G0 + 1, G0 + 2, 'S'); m.box(LX - 1, LZ + LD, LW + 2, 2, G0 + 3, G0 + 3, 'F');
    m.box(13, 28, 6, 1, G0 + 1, G0 + 2, 'S'); m.box(13, 29, 6, 1, G0 + 1, G0 + 1, 'S');

    // ---- lower story: posts every third stud, a wooden dado, paper screens, a beam on top
    function along(px, pz, x0, z0, d) { return (pz === z0 || pz === z0 + d - 1) ? px - x0 : pz - z0; }
    for (k = L0; k <= LTOP; k++) {
      ringAt(LX, LZ, LW, LD, 0, k, 'W');
      ringAt(LX, LZ, LW, LD, 0, k, k >= LTOP - 1 ? 'W' : k < L0 + 3 ? 'V' : k === L0 + 8 ? 'W' : 'P', function (px, pz) {
        var i = along(px, pz, LX, LZ, LD), last = (pz === LZ || pz === LZ + LD - 1) ? LW - 1 : LD - 1;
        return i % 3 !== 0 && i !== last;
      });
      ringAt(LX, LZ, LW, LD, -1, k, 'V');
    }
    for (k = L0; k < L0 + 10; k++) { m.put(15, LZ + LD - 1, k, 'k'); m.put(16, LZ + LD - 1, k, 'k'); }      // the open doorway
    m.box(LX + 2, LZ + 2, LW - 4, LD - 4, L0, L0, 'T');                                                    // straw mats inside
    brackets(LX, LZ, LW, LD, LTOP, 2);
    each([[8, 11], [16, 11], [8, 18], [16, 18]], function (q) { m.slab(q[0], q[1], 8, 7, LTOP + 1, WOOD); });   // the ceiling carries the upper story
    // the lower roof: a thick eave, then stepping in up to the balcony
    corners(LX, LZ, LW, LD, 3, 2, LTOP + 1, SHINGLE);
    each([3, 3, 2, 2, 1, 0, -1, -2, -2], function (o, j) {
      roofLayer(LX, LZ, LW, LD, o, Math.max(o, -1), LTOP + 1 + j, [UX + 1, UZ + 1, UW - 2, UD - 2]);
    });
    each([[LX - 3, LZ - 3], [LX + LW + 2, LZ - 3], [LX - 3, LZ + LD + 2], [LX + LW + 2, LZ + LD + 2]], function (q) { m.put(q[0], q[1], LTOP + 3, 'R'); });

    // ---- upper story: dark boards, bell-shaped windows, a door in the middle of each side
    function corner(px, pz) { return (px === UX || px === UX + UW - 1) && (pz === UZ || pz === UZ + UD - 1); }
    for (k = LTOP + 2; k <= UTOP; k++) {
      ringAt(UX, UZ, UW, UD, 0, k, 'W');
      if (k > U0 + 1 && k < UTOP - 1) ringAt(UX, UZ, UW, UD, 0, k, 'V', function (px, pz) { var i = along(px, pz, UX, UZ, UD); return i > 0 && i < 11 && !corner(px, pz); });
      ringAt(UX, UZ, UW, UD, -1, k, 'V');
    }
    for (k = U0 + 3; k <= U0 + 10; k++) ringAt(UX, UZ, UW, UD, 0, k, 'P', function (px, pz) {
      var i = along(px, pz, UX, UZ, UD);
      if (corner(px, pz)) return false;
      if (k > U0 + 8) return i === 2 || i === 9;                                   // the pointed top of the window
      return (i >= 1 && i <= 3) || (i >= 8 && i <= 10);
    });
    for (k = U0 + 2; k <= U0 + 10; k++) ringAt(UX, UZ, UW, UD, 0, k, 'F', function (px, pz) {
      var i = along(px, pz, UX, UZ, UD);
      return (i === 5 || i === 6) && !corner(px, pz);
    });
    // the balcony rail
    for (k = U0; k <= U0 + 2; k++) ringAt(UX, UZ, UW, UD, 1, k, 'w', function (px, pz) { return (px + pz) % 2 === 0; });
    ringAt(UX, UZ, UW, UD, 1, U0 + 3, 'W');
    // brackets, ceiling, and the pyramid roof: flared at the eaves, steeper toward the top
    brackets(UX, UZ, UW, UD, UTOP, 3);
    m.slab(UX, UZ, UW, UD, UTOP + 1, WOOD);
    corners(UX, UZ, UW, UD, 4, 2, UTOP + 1, SHINGLE);
    var TIP = 0;
    each([4, 4, 3, 3, 2, 1, 0, -1, -1, -2, -2, -3, -3, -3, -4, -4, -4, -5, -5, -5], function (o, j) {
      TIP = UTOP + 1 + j;
      roofLayer(UX, UZ, UW, UD, o, o, TIP, null);
    });
    each([[UX - 4, UZ - 4], [UX + UW + 3, UZ - 4], [UX - 4, UZ + UD + 3], [UX + UW + 3, UZ + UD + 3]], function (q) {
      m.put(q[0], q[1], UTOP + 3, 'R'); m.put(q[0], q[1], UTOP + 4, 'R');
      m.put(q[0] + (q[0] < 16 ? 1 : -1), q[1], UTOP + 3, 'R'); m.put(q[0], q[1] + (q[1] < 16 ? 1 : -1), UTOP + 3, 'R');
    });
    // the phoenix on the ridge, looking out over the pond
    for (k = TIP + 1; k <= TIP + 3; k++) m.put(15, 17, k, 'y');
    m.slab(14, 17, 4, 1, TIP + 4, GOLD);
    m.put(15, 17, TIP + 5, 'y'); m.put(16, 17, TIP + 5, 'y'); m.put(16, 17, TIP + 6, 'y');

    // ---- trees: maples in red, orange and yellow autumn color on the hill and round the garden
    each([[4, 2, 7, 3, 'U'], [12, 2, 8, 3, 'E'], [20, 2, 7, 3, 'O'], [28, 3, 8, 3, 'U'],
          [8, 5, 6, 2, 'O'], [16, 5, 6, 2, 'U'], [24, 5, 6, 2, 'E'], [30, 10, 5, 2, 'O'], [1, 7, 5, 1, 'E'],
          [1, 24, 3, 1, 'U'], [5, 31, 2, 1, 'O']], function (q) {
      tree(q[0], q[1], q[2], q[3], q[4]);
    });
    m.build();
    a('c_yuki', 11, G0 + 4, 27, PK); a('c_kai', 20, G0 + 4, 27, B); a('c_ana', 7, G0 + 2, 29, Y);
    if (m.loose.length && typeof console !== 'undefined') console.warn('Ginkaku-ji: loose cells', JSON.stringify(m.loose));
  });

  window.BLOCK_MODELS = out;
})();
