/* Blocks: the flat (2D) games, drawn on a canvas of their own that lies over the 3D view.
   Down: bricks fall into a well; a full row clears. Four buttons: left, down, right, turn.
   Tower: pull out every brick that can come out without the tower falling.
   Step: a princess wants to cross, but pieces of the way are missing; drag the right brick into each gap.
   games.js opens a level with BBFlat.open(kind, level) and asks BBFlat.status() how it is going. */
(function () {
  'use strict';
  var stage = document.getElementById('stage');
  if (!stage) return;
  var R = '#e3352f', O = '#f58a1f', Y = '#f7cf2d', L = '#9bcb3c', G = '#2e9e4f', S = '#4db8e8', B = '#2166c9', P = '#8c55c9', PK = '#f08bb8', GY = '#a3a8b0';
  var INKS = [R, O, Y, G, S, B, P, PK];
  var box = document.createElement('div'), canvas = document.createElement('canvas'), pad = document.createElement('div');
  box.id = 'flat'; box.hidden = true; pad.id = 'flat-pad';
  var ARROW = { left: 'M26 8L10 20l16 12z', right: 'M14 8l16 12-16 12z', down: 'M8 13h24L20 31z', turn: 'M20 7a13 13 0 1 0 13 13h-5.5a7.5 7.5 0 1 1-7.5-7.5v5.5l10-8.5-10-8.5z' };
  ['left', 'down', 'right', 'turn'].forEach(function (k) {
    var b = document.createElement('button');
    b.className = 'round'; b.id = 'flat-' + k; b.setAttribute('aria-label', k);
    b.innerHTML = '<svg viewBox="0 0 40 40" width="54" height="54" aria-hidden="true"><path d="' + ARROW[k] + '" fill="#2166c9" stroke="#12386f" stroke-width="2.5" stroke-linejoin="round"/></svg>';
    pad.appendChild(b);
  });
  box.appendChild(canvas); box.appendChild(pad);
  var view = document.getElementById('view');
  stage.insertBefore(box, view ? view.nextSibling : null);      // right over the 3D view, under the level card and buttons
  var ctx = canvas.getContext('2d'), W = 0, H = 0, game = null, raf = 0, last = 0;
  function blip(f) { if (window.BB && window.BB.blip) window.BB.blip(f); }
  // quiet little tunes for feelings: notes as [Hz, seconds after now, seconds long]
  var actx = null;
  function soft(notes, loud) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      notes.forEach(function (n) {
        var o = actx.createOscillator(), v = actx.createGain(), at = actx.currentTime + n[1];
        o.type = 'sine'; o.frequency.setValueAtTime(n[0], at);
        v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(loud || 0.045, at + 0.02); v.gain.exponentialRampToValueAtTime(0.0001, at + n[2]);
        o.connect(v); v.connect(actx.destination); o.start(at); o.stop(at + n[2] + 0.02);
      });
    } catch (e) {}
  }
  function speed() { return (window.BBGames && window.BBGames.speed) || 1; }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  function shuffle(list) { var a = list.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function shade(hex, k) {
    var n = parseInt(hex.slice(1), 16), f = function (v) { return Math.round(Math.max(0, Math.min(255, v * k))); };
    return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')';
  }
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  // a brick seen from the side: w by h cells of size c, its top-left corner at x, y; one stud on each cell of the top
  function brick(x, y, w, h, c, ink, alpha) {
    ctx.save();
    if (alpha !== undefined) ctx.globalAlpha = alpha;
    ctx.lineWidth = Math.max(1.5, c * 0.06); ctx.strokeStyle = shade(ink, 0.55); ctx.fillStyle = ink;
    for (var i = 0; i < w; i++) { rr(x + i * c + c * 0.24, y - c * 0.17, c * 0.52, c * 0.3, c * 0.06); ctx.fill(); ctx.stroke(); }
    rr(x + 1, y + 1, w * c - 2, h * c - 2, c * 0.12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.3)'; rr(x + c * 0.12, y + c * 0.12, w * c - c * 0.24, c * 0.14, c * 0.07); ctx.fill();
    ctx.restore();
  }
  function resize() {
    var r = box.getBoundingClientRect(), k = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * k); canvas.height = Math.round(H * k);
    ctx.setTransform(k, 0, 0, k, 0, 0);
  }
  // The sky behind every flat game: a soft blue with a few puffy white clouds drifting slowly across.
  var skyT = Math.random() * 100, CLOUDS = [[0.08, 0.2, 1.15, 1], [0.36, 0.34, 0.8, 0.6], [0.63, 0.15, 1, 0.8], [0.9, 0.3, 1.3, 1.1]];
  function sky() {
    var grad = ctx.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, '#bfe6fb'); grad.addColorStop(1, '#eaf7fd');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    var u = Math.max(26, Math.min(W, H) * 0.06);
    CLOUDS.forEach(function (c) {
      var k = u * c[2], span = W + k * 6, x = ((c[0] * span + skyT * 5 * c[3]) % span) - k * 3, y = c[1] * H;
      ctx.fillStyle = 'rgba(255,255,255,.92)';
      ctx.beginPath();
      [[-1.25, 0.1, 0.5], [-0.6, -0.25, 0.68], [0.15, -0.45, 0.8], [0.9, -0.15, 0.62], [1.4, 0.15, 0.45]].forEach(function (q) { ctx.moveTo(x + q[0] * k + q[2] * k, y + q[1] * k); ctx.arc(x + q[0] * k, y + q[1] * k, q[2] * k, 0, 7); });
      ctx.fill();
      rr(x - 1.7 * k, y + 0.05 * k, 3.5 * k, 0.56 * k, 0.28 * k); ctx.fill();             // a flat base
    });
  }
  function loop(t) {
    if (!game) return;
    raf = requestAnimationFrame(loop);
    var dt = Math.min(0.1, (t - last) / 1000 || 0) * speed(); last = t;
    if (!W || box.clientWidth !== W || box.clientHeight !== H) resize();
    game.step(dt); skyT += dt / speed();
    ctx.clearRect(0, 0, W, H);
    game.draw();
  }

  // ---------------- Down ----------------
  // shapes as lists of [column, row]; row 0 is the top of the shape.
  var FLAT = [[[0, 0]], [[0, 0]], [[0, 0], [1, 0]], [[0, 0], [1, 0]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [1, 0], [2, 0], [3, 0]],
              [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [0, 1]]];
  var BENT = [[[0, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [1, 1]]];             // corner bricks, from the fourth level on
  var DOWN = [[2, 0.9], [3, 0.8], [4, 0.7], [5, 0.6], [6, 0.5], [8, 0.42]];      // rows to clear, seconds a step
  function downGame(level) {
    var COLS = 8, ROWS = 12, def = DOWN[level], grid = [], cur = null, next = null, wait = 0, cleared = 0, flash = 0, flashRows = [];
    var g = { won: false, lost: false, kind: 'down' };
    for (var r = 0; r < ROWS; r++) grid.push(new Array(COLS).fill(null));
    function make() { var s = pick(level >= 3 ? FLAT.concat(BENT) : FLAT), w = 0; s.forEach(function (c) { w = Math.max(w, c[0] + 1); }); return { cells: s, ink: pick(INKS), w: w, x: 0, y: 0 }; }
    function fits(p, x, y) {
      return p.cells.every(function (c) { var cx = x + c[0], cy = y + c[1]; return cx >= 0 && cx < COLS && cy < ROWS && (cy < 0 || !grid[cy][cx]); });
    }
    function spawn() {
      cur = next || make(); next = make();
      cur.x = Math.floor((COLS - cur.w) / 2); cur.y = 0; wait = 0;
      if (!fits(cur, cur.x, cur.y)) { g.lost = true; cur = null; blip(140); }
    }
    function land() {
      cur.cells.forEach(function (c) { grid[cur.y + c[1]][cur.x + c[0]] = cur.ink; });
      cur = null; blip(330);
      flashRows = [];
      for (var r = 0; r < ROWS; r++) if (grid[r].every(Boolean)) flashRows.push(r);
      if (flashRows.length) { flash = 0.28; blip(880); } else spawn();
    }
    function clearRows() {
      flashRows.forEach(function (r) { grid.splice(r, 1); grid.unshift(new Array(COLS).fill(null)); });
      cleared += flashRows.length; flashRows = [];
      if (cleared >= def[0]) g.won = true; else spawn();
    }
    g.move = function (k) {
      if (!cur || g.won || g.lost) return;
      if (k === 'left' && fits(cur, cur.x - 1, cur.y)) { cur.x--; blip(520); }
      if (k === 'right' && fits(cur, cur.x + 1, cur.y)) { cur.x++; blip(520); }
      if (k === 'down') { while (fits(cur, cur.x, cur.y + 1)) cur.y++; land(); }
      if (k === 'turn') {                           // a quarter turn to the right; near a wall or a brick it may shift a little to fit
        var hgt = 0; cur.cells.forEach(function (c) { hgt = Math.max(hgt, c[1] + 1); });
        var t = { cells: cur.cells.map(function (c) { return [hgt - 1 - c[1], c[0]]; }), ink: cur.ink, w: hgt };
        var ok = [0, -1, 1, -2, 2].some(function (dx) {
          return [0, -1].some(function (dy) {
            if (!fits(t, cur.x + dx, cur.y + dy)) return false;
            cur.cells = t.cells; cur.w = t.w; cur.x += dx; cur.y += dy; return true;
          });
        });
        blip(ok ? 660 : 200);
      }
    };
    g.step = function (dt) {
      if (g.won || g.lost) return;
      if (flash > 0) { flash -= dt; if (flash <= 0) clearRows(); return; }
      if (!cur) return;
      wait += dt;
      if (wait >= def[1]) { wait = 0; if (fits(cur, cur.x, cur.y + 1)) cur.y++; else land(); }
    };
    g.status = function () { return { won: g.won, lost: g.lost, left: Math.max(0, def[0] - cleared), total: def[0] }; };
    g.draw = function () {
      var c = Math.floor(Math.min((H - 150) / ROWS, (W - 40) / (COLS + 5))), bw = COLS * c, bh = ROWS * c;
      var x0 = Math.round((W - bw) / 2), y0 = Math.round(Math.max(18, (H - 120 - bh) / 2));
      g.box = { x: x0, y: y0, c: c };
      sky();
      ctx.fillStyle = '#eef6fb'; rr(x0 - 8, y0 - 8, bw + 16, bh + 16, 14); ctx.fill();
      ctx.strokeStyle = '#9bb8cc'; ctx.lineWidth = 4; ctx.stroke();
      ctx.strokeStyle = 'rgba(120,150,170,.18)'; ctx.lineWidth = 1;
      for (var i = 1; i < COLS; i++) { ctx.beginPath(); ctx.moveTo(x0 + i * c, y0); ctx.lineTo(x0 + i * c, y0 + bh); ctx.stroke(); }
      if (cur) {                                   // a pale shadow shows where the brick will land
        var gy = cur.y; while (fits(cur, cur.x, gy + 1)) gy++;
        cur.cells.forEach(function (q) { ctx.fillStyle = 'rgba(33,102,201,.13)'; rr(x0 + (cur.x + q[0]) * c + 3, y0 + (gy + q[1]) * c + 3, c - 6, c - 6, c * 0.12); ctx.fill(); });
      }
      for (var r = ROWS - 1; r >= 0; r--) for (var k = 0; k < COLS; k++) {
        if (!grid[r][k]) continue;
        var lit = flashRows.indexOf(r) >= 0;
        brick(x0 + k * c, y0 + r * c, 1, 1, c, lit ? '#ffffff' : grid[r][k]);
      }
      if (cur) cur.cells.slice().sort(function (a, b) { return b[1] - a[1]; }).forEach(function (q) { brick(x0 + (cur.x + q[0]) * c, y0 + (cur.y + q[1]) * c, 1, 1, c, cur.ink); });
      if (next) {                                  // the brick that comes after this one
        var nc = Math.round(c * 0.6), nx = x0 + bw + 26, ny = y0 + 10;
        ctx.fillStyle = '#fffaf0'; rr(nx - 10, ny - 16, nc * 4 + 20, nc * 2 + 34, 12); ctx.fill(); ctx.strokeStyle = '#e8dcc4'; ctx.lineWidth = 3; ctx.stroke();
        next.cells.slice().sort(function (a, b) { return b[1] - a[1]; }).forEach(function (q) { brick(nx + q[0] * nc, ny + q[1] * nc + 4, 1, 1, nc, next.ink); });
      }
    };
    g.peek = function () { return { grid: grid, cur: cur, cols: COLS, rows: ROWS }; };      // for tests
    spawn();
    return g;
  }

  // ---------------- Step ----------------
  // A level is drawn on a grid 16 wide; row 0 is the bottom. land(x, w, h) is solid ground, the rest are bricks
  // [x, y, w, h]; a brick marked true is missing and has to be put back. `more` are bricks that fit nowhere.
  function steps(x, tops, widths, base) {               // stairs: columns of stone with a brick on top of each
    var out = [];
    tops.forEach(function (h, i) {
      out.push({ x: x, y: 0, w: widths[i], h: h - 1, stone: true });
      out.push({ x: x, y: h - 1, w: widths[i], h: 1, top: i });
      x += widths[i];
    });
    return out;
  }
  function deck(y, x, list) {                           // a row of bricks: widths, a negative width is a missing one
    var out = [];
    list.forEach(function (w) { out.push({ x: x, y: y, w: Math.abs(w), h: 1, miss: w < 0 }); x += Math.abs(w); });
    return out;
  }
  function pier(x, h) { return { x: x, y: 0, w: 1, h: h, stone: true }; }
  var STEP = [
    function () { return { left: 4, right: 4, bricks: deck(3, 3, [2, -2, 2, 2, 2]).concat([pier(4, 3), pier(11, 3)]), more: [[1, 1], [3, 1]] }; },
    function () { return { left: 4, right: 4, bricks: deck(3, 3, [3, -1, 2, -3, 1]).concat([pier(4, 3), pier(8, 3), pier(12, 3)]), more: [[2, 1], [4, 1]] }; },
    function () {
      var b = steps(3, [3, 4, 5, 6, 6], [2, 2, 2, 2, 2]);
      b.forEach(function (o) { if (o.top === 1 || o.top === 3) o.miss = true; });
      return { left: 2, right: 6, bricks: b, more: [[1, 1], [3, 1]] };
    },
    function () {
      return { left: 4, right: 4, bricks: [
        { x: 3, y: 2, w: 3, h: 1 }, { x: 3, y: 3, w: 3, h: 1 }, { x: 6, y: 2, w: 2, h: 2, miss: true }, { x: 8, y: 2, w: 2, h: 1 }, { x: 8, y: 3, w: 2, h: 1 },
        { x: 10, y: 2, w: 1, h: 2, miss: true }, { x: 11, y: 2, w: 2, h: 1 }, { x: 11, y: 3, w: 2, h: 1 }, pier(4, 2), pier(9, 2), pier(12, 2)
      ], more: [[1, 1], [2, 1], [3, 1]] };
    },
    function () {
      var b = steps(3, [4, 5, 6, 5, 4], [1, 2, 3, 2, 2]);
      b.forEach(function (o) { if (o.top === 0 || o.top === 2 || o.top === 4) o.miss = true; });
      return { left: 3, right: 3, bricks: b, more: [[4, 1], [1, 2]] };
    },
    function () {
      var b = deck(3, 3, [-1, 2, -4, 1, -2]).concat([pier(4, 3), { x: 7, y: 0, w: 1, h: 2, miss: true }, { x: 7, y: 2, w: 1, h: 1, stone: true }, pier(11, 3)]);
      return { left: 4, right: 4, bricks: b, more: [[3, 1], [2, 2]] };
    },
    function () {
      var b = [{ x: 3, y: 0, w: 2, h: 3, stone: true }, { x: 3, y: 3, w: 2, h: 1, miss: true }].concat(deck(4, 5, [-3, 2, -3])).concat([pier(6, 4), pier(11, 4)]);
      return { left: 3, right: 5, bricks: b, more: [[1, 1], [4, 1], [1, 2]] };
    },
    function () {
      return { left: 4, right: 4, bricks: [
        { x: 3, y: 2, w: 1, h: 2, miss: true }, { x: 4, y: 2, w: 2, h: 2, miss: true }, { x: 6, y: 3, w: 4, h: 1, miss: true }, { x: 10, y: 3, w: 3, h: 1, miss: true },
        { x: 6, y: 2, w: 3, h: 1 }, { x: 9, y: 2, w: 4, h: 1 }, pier(3, 2), pier(7, 2), pier(12, 2)
      ], more: [[1, 1], [2, 1]] };
    }
  ];
  function stepGame(level) {
    var COLS = 16, def = STEP[level](), g = { won: false, lost: false, kind: 'step' };
    var bricks = def.bricks.map(function (b, i) { return { x: b.x, y: b.y, w: b.w, h: b.h, stone: !!b.stone, miss: !!b.miss, ink: b.stone ? '#b9b3a8' : INKS[(i * 3 + level) % INKS.length] }; });
    var slots = bricks.filter(function (b) { return b.miss; });
    var tray = shuffle(slots.map(function (s) { return { w: s.w, h: s.h, ink: s.ink }; }).concat(def.more.map(function (m, i) { return { w: m[0], h: m[1], ink: INKS[(i * 5 + 2) % INKS.length] }; })));
    var held = null, who = { x: 0.5, t: 0, walking: false, nope: 0, glad: 0 }, cell = 40, tc = 30, ox = 0, oy = 0, done = 0, points = 0, shine = 0;
    function solid(x, y) {
      if (x < 3) return y < def.left;
      if (x > 12) return y < def.right;
      return bricks.some(function (b) { return !b.miss && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h; });
    }
    function top(x) { for (var y = 9; y >= 0; y--) if (solid(x, y)) return y + 1; return 0; }      // 0: nothing to stand on
    function canGo(x) {                           // may she step from column x to the next? Not over a gap, a high step, or a brick still missing below
      var a = top(x), b = top(x + 1);
      if (slots.some(function (s) { return s.miss && x + 1 >= s.x && x + 1 < s.x + s.w; })) return false;
      return b > 0 && Math.abs(a - b) <= 1;
    }
    function px(x) { return ox + x * cell; }
    function py(y) { return oy - y * cell; }                    // the top edge of row y is py(y + 1)
    function layout() {
      cell = Math.floor(Math.min(W / COLS, (H - 40) / 12.5));
      ox = Math.round((W - COLS * cell) / 2); oy = Math.round(H - Math.max(8, (H - cell * 12.5) / 2) - cell * 0.4);
      // the tray: a strip along the top, to the right of the level card
      var x0 = Math.min(330, W * 0.34), cells = 0;
      tray.forEach(function (p) { cells += p.w + 0.5; });
      tc = Math.floor(Math.min(cell * 0.8, (W - x0 - 30) / cells));        // the bricks wait at a smaller size, so they all fit
      var tx = x0 + 14, ty = 14 + tc * 0.45;
      tray.forEach(function (p) {
        p.hx = tx; p.hy = ty + (2 - p.h) * tc;
        tx += (p.w + 0.5) * tc;
      });
      g.tray = { x: x0, y: 8, w: tx - x0 + 6, h: tc * 2.45 + 16 };
    }
    function pieceAt(x, y) {
      for (var i = tray.length - 1; i >= 0; i--) {
        var p = tray[i];
        if (!p.used && x >= p.hx - 10 && x <= p.hx + p.w * tc + 10 && y >= p.hy - 14 && y <= p.hy + p.h * tc + 10) return p;
      }
      return null;
    }
    g.down = function (x, y) {
      if (g.won) return;
      var p = pieceAt(x, y);
      if (!p) return;
      held = { p: p, dx: (x - p.hx) / tc * cell, dy: (y - p.hy) / tc * cell, x: 0, y: 0 }; blip(600);      // in the hand it is full size
      g.moveTo(x, y);
    };
    g.moveTo = function (x, y) { if (held) { held.x = x - held.dx; held.y = y - held.dy; } };
    g.up = function () {
      if (!held) return;
      var p = held.p, best = null, far = 1e9;
      slots.forEach(function (s) {                         // the nearest open gap
        if (!s.miss) return;
        var d = Math.hypot(px(s.x) - held.x, py(s.y + s.h) - held.y);
        if (d < far) { far = d; best = s; }
      });
      if (best && far < cell * 1.4 && best.w === p.w && best.h === p.h) {
        best.miss = false; best.ink = p.ink; p.used = true; done++; blip(520 + done * 60);
        best.mended = true;
        if (!best.late) { points++; shine = 1; setTimeout(function () { blip(1320); }, 120); }      // mended before she had to wait for it: a star
      } else blip(200);                                    // not here: it goes back to the tray
      held = null;
    };
    g.status = function () { return { won: g.won, lost: false, left: slots.length - done, total: slots.length, points: points }; };
    g.step = function (dt) {
      who.t += dt;
      if (who.nope > 0) who.nope -= dt;
      if (who.glad > 0) who.glad -= dt;
      if (shine > 0) shine -= dt * 1.5;
      var col = Math.floor(who.x), next = col + 1;
      fireworks(dt);
      if (g.won) return;
      if (who.x >= COLS - 1.5) { g.won = true; party = 0.001; return; }
      // she walks on while the next column can be stepped onto; at a gap she waits at the edge
      var into = who.x - col;
      if (who.t < 1) return;                               // she looks around for a second before setting off
      if (into < 0.5 || canGo(col)) { who.x += dt * 1.6; who.walking = true; }
      else {
        if (who.walking) { who.nope = 1.2; soft([[494, 0, 0.22], [415, 0.2, 0.34]]); }       // a quiet sigh: two soft notes going down
        who.walking = false;
        // she has to wait: the nearest gap ahead earns no star any more
        var ahead = slots.filter(function (q) { return q.miss && q.x + q.w > col; }).sort(function (a, b) { return a.x - b.x; })[0];
        if (ahead) slots.forEach(function (q) { if (q.miss && q.x < ahead.x + ahead.w && q.x + q.w > ahead.x) q.late = true; });
      }
      // stepping onto a brick that was put back before she had to wait for it: her eyes squint and she gives a quiet giggle
      var here = Math.floor(who.x);
      slots.forEach(function (q) {
        if (!q.mended || q.late || q.cheered || here < q.x || here >= q.x + q.w) return;
        q.cheered = true;
        if (who.glad <= 0) soft([[988, 0, 0.1], [1175, 0.1, 0.13]], 0.035);
        who.glad = 1.3;
      });
    };
    // little fireworks over the flag when she arrives: a few bursts of sparks that spread, sink and fade
    var party = 0, bursts = 0, sparks = [];
    function fireworks(dt) {
      if (!party) return;
      party += dt;
      while (bursts < 6 && party > bursts * 0.38) {
        var bx = px(15.2) + (Math.random() - 0.5) * cell * 4.5 - cell * 1.2, by = py(def.right) - cell * (3 + Math.random() * 2.6), ink = INKS[(bursts * 3 + level) % INKS.length];
        for (var i = 0; i < 26; i++) {
          var a = i / 26 * 6.283 + Math.random() * 0.2, v = cell * (1.6 + Math.random() * 1.6);
          sparks.push({ x: bx, y: by, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, ink: i % 5 ? ink : '#ffffff' });
        }
        blip(700 + bursts * 90);
        bursts++;
      }
      sparks = sparks.filter(function (q) {
        q.x += q.vx * dt; q.y += q.vy * dt; q.vy += cell * 2.2 * dt; q.vx *= 1 - dt * 1.2; q.life -= dt * 0.8;
        return q.life > 0;
      });
    }
    function drawSparks() {
      sparks.forEach(function (q) {
        ctx.globalAlpha = Math.max(0, Math.min(1, q.life * 1.6)); ctx.fillStyle = q.ink;
        ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(1.5, cell * 0.07 * (0.5 + q.life)), 0, 7); ctx.fill();
      });
      ctx.globalAlpha = 1;
    }
    function princess(x, y, walking, t, sad, glad) {              // x: middle, y: where her feet are
      var s = cell / 40, bob = walking ? Math.abs(Math.sin(t * 9)) * 3 * s : 0, sway = walking ? Math.sin(t * 9) * 4 * s : 0;
      ctx.save(); ctx.translate(x, y - bob); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.strokeStyle = '#7a4a2a'; ctx.lineWidth = 4 * s;                                    // shoes
      ctx.beginPath(); ctx.moveTo(-5 * s + sway, -2 * s); ctx.lineTo(-5 * s + sway, 0); ctx.moveTo(5 * s - sway, -2 * s); ctx.lineTo(5 * s - sway, 0); ctx.stroke();
      ctx.fillStyle = '#f08bb8'; ctx.strokeStyle = '#a84f7c'; ctx.lineWidth = 2 * s;           // dress
      ctx.beginPath(); ctx.moveTo(-15 * s, -3 * s); ctx.lineTo(15 * s, -3 * s); ctx.lineTo(7 * s, -34 * s); ctx.lineTo(-7 * s, -34 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fbd3e4'; ctx.beginPath(); ctx.moveTo(-15 * s, -3 * s); ctx.lineTo(15 * s, -3 * s); ctx.lineTo(13 * s, -10 * s); ctx.lineTo(-13 * s, -10 * s); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#f2c79c'; ctx.lineWidth = 4 * s;                                    // arms
      ctx.beginPath(); ctx.moveTo(-7 * s, -30 * s); ctx.lineTo(-14 * s, -20 * s - sway); ctx.moveTo(7 * s, -30 * s); ctx.lineTo(14 * s, -20 * s + sway); ctx.stroke();
      ctx.fillStyle = '#8a5a3a'; ctx.beginPath(); ctx.arc(0, -42 * s, 11 * s, 0, 7); ctx.fill();         // hair
      ctx.fillRect(-11 * s, -42 * s, 22 * s, 14 * s);
      ctx.fillStyle = '#f2c79c'; ctx.beginPath(); ctx.arc(0, -41 * s, 8.5 * s, 0, 7); ctx.fill();       // face
      ctx.strokeStyle = '#26323f'; ctx.lineWidth = 1.4 * s;
      if (glad) {                                          // happier: only her eyes change, squinting in a smile
        ctx.beginPath(); ctx.arc(-3 * s, -41.5 * s, 1.9 * s, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
        ctx.beginPath(); ctx.arc(4 * s, -41.5 * s, 1.9 * s, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      } else { ctx.fillStyle = '#26323f'; ctx.beginPath(); ctx.arc(-3 * s, -42 * s, 1.2 * s, 0, 7); ctx.arc(4 * s, -42 * s, 1.2 * s, 0, 7); ctx.fill(); }
      ctx.beginPath();
      if (sad) ctx.arc(0.5 * s, -35 * s, 3 * s, Math.PI * 1.15, Math.PI * 1.85); else ctx.arc(0.5 * s, -39.5 * s, 3 * s, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      ctx.fillStyle = '#f7cf2d'; ctx.strokeStyle = '#887219'; ctx.lineWidth = 1.5 * s;       // crown
      ctx.beginPath(); ctx.moveTo(-8 * s, -50 * s); ctx.lineTo(-8 * s, -60 * s); ctx.lineTo(-4 * s, -55 * s); ctx.lineTo(0, -62 * s); ctx.lineTo(4 * s, -55 * s); ctx.lineTo(8 * s, -60 * s); ctx.lineTo(8 * s, -50 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    function landBlock(x, w, h) {
      ctx.fillStyle = '#b98a5a'; ctx.fillRect(x ? px(x) : 0, py(h), x ? W : px(w), H);
      ctx.fillStyle = '#57b85a'; ctx.fillRect(x ? px(x) : 0, py(h), x ? W : px(w), cell * 0.35);
      ctx.fillStyle = 'rgba(0,0,0,.08)'; for (var i = 0; i < w * 2; i++) ctx.fillRect(px(x) + i * cell * 0.5 + 6, py(h) + cell * (0.7 + (i % 3) * 0.6), cell * 0.18, cell * 0.12);
    }
    g.draw = function () {
      layout();
      sky();
      // water in the gap
      ctx.fillStyle = '#4db8e8'; ctx.fillRect(px(3), py(1) + cell * 0.2, 10 * cell, H);
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2;
      for (var i = 0; i < 10; i++) { ctx.beginPath(); ctx.arc(px(3) + (i + 0.5) * cell + Math.sin(who.t * 2 + i) * 4, py(1) + cell * 0.45, cell * 0.22, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
      landBlock(0, 3, def.left); landBlock(13, 3, def.right);
      // the way home: a little flag on the far side
      var fx = px(15) + cell * 0.2, fy = py(def.right);
      ctx.strokeStyle = '#7a4a2a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - cell * 1.9); ctx.stroke();
      ctx.fillStyle = '#e3352f'; ctx.beginPath(); ctx.moveTo(fx, fy - cell * 1.9); ctx.lineTo(fx - cell * 0.8, fy - cell * 1.6); ctx.lineTo(fx, fy - cell * 1.3); ctx.closePath(); ctx.fill();
      bricks.filter(function (b) { return !b.miss; }).sort(function (a, b) { return a.y - b.y; }).forEach(function (b) { brick(px(b.x), py(b.y + b.h), b.w, b.h, cell, b.ink); });
      slots.forEach(function (s) {                          // a gap shows as a dashed outline
        if (!s.miss) return;
        ctx.save(); ctx.setLineDash([cell * 0.22, cell * 0.16]); ctx.lineWidth = 3; ctx.strokeStyle = '#26323f'; ctx.fillStyle = 'rgba(255,255,255,.45)';
        rr(px(s.x) + 2, py(s.y + s.h) + 2, s.w * cell - 4, s.h * cell - 4, cell * 0.12); ctx.fill(); ctx.stroke(); ctx.restore();
      });
      var col = Math.min(COLS - 1, Math.floor(who.x)), into = who.x - col, a = top(col), b = top(Math.min(COLS - 1, col + 1));
      var feet = into > 0.5 && b > 0 ? a + (b - a) * (into - 0.5) * 2 : a;
      princess(px(who.x), py(feet), who.walking && !g.won, who.t, !who.walking && !g.won && who.t >= 1 && who.glad <= 0, who.glad > 0);
      drawSparks();
      // the points: one star for each gap, gold once it was mended before she had to wait
      var sr = Math.max(11, cell * 0.3), sx0 = g.tray.x + sr + 4, sy0 = g.tray.y + g.tray.h + sr + 10;
      slots.forEach(function (q, i) {
        var on = i < points, k = on && i === points - 1 && shine > 0 ? 1 + shine * 0.6 : 1, cx = sx0 + i * sr * 2.5;
        ctx.beginPath();
        for (var n = 0; n < 10; n++) { var a = -Math.PI / 2 + n * Math.PI / 5, rad = (n % 2 ? sr * 0.45 : sr) * k; ctx[n ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rad, sy0 + Math.sin(a) * rad); }
        ctx.closePath();
        ctx.fillStyle = on ? '#f7cf2d' : 'rgba(255,255,255,.6)'; ctx.fill();
        ctx.lineWidth = 2.5; ctx.strokeStyle = on ? '#887219' : '#9bb8cc'; ctx.lineJoin = 'round'; ctx.stroke();
      });
      // the tray of bricks
      ctx.fillStyle = 'rgba(255,250,240,.92)'; rr(g.tray.x, g.tray.y, g.tray.w, g.tray.h, 14); ctx.fill(); ctx.strokeStyle = '#e8dcc4'; ctx.lineWidth = 3; ctx.stroke();
      tray.forEach(function (p) { if (!p.used && !(held && held.p === p)) brick(p.hx, p.hy, p.w, p.h, tc, p.ink); });
      if (held) brick(held.x, held.y, held.p.w, held.p.h, cell, held.p.ink, 0.9);
    };
    // test hooks: where things are on screen
    g.slots = function () { return slots.filter(function (s) { return s.miss; }).map(function (s) { return { w: s.w, h: s.h, x: px(s.x), y: py(s.y + s.h) }; }); };
    g.pieces = function () { return tray.filter(function (p) { return !p.used; }).map(function (p) { return { w: p.w, h: p.h, x: p.hx, y: p.hy, c: tc }; }); };
    g.at = function () { return who.x; };
    g.mood = function () { return { glad: who.glad > 0, sad: who.nope > 0 }; };
    g.sparks = function () { return sparks.length; };
    return g;
  }

  // ---------------- Tower ----------------
  // Seen from the side. Pull out every brick that can come out without anything falling. Only a brick that
  // holds something up may be pulled (the others are black). Stability is worked out: every brick must have
  // its weight, and the weight of what it carries, over the bricks that hold it up.
  function row(y, x, widths, h) {            // bricks side by side; a negative width is a space
    var out = [];
    widths.forEach(function (w) { if (w > 0) out.push([x, y, w, h || 1]); x += Math.abs(w); });
    return out;
  }
  function pile(list) { return [].concat.apply([], list); }
  var TOWER = [
    ['Little tower', function () { return pile([row(0, 0, [1, -1, 1, 1, -1, 1], 2), row(2, 0, [6]), row(3, 0, [1, -1, 1, 1, -1, 1], 2), row(5, 0, [6]), row(6, 1, [2, 2])]); }],
    ['Pyramid', function () { return pile([row(0, 0, [2, 2, 2, 2, 2]), row(1, 1, [2, 2, 2, 2]), row(2, 2, [2, 2, 2]), row(3, 3, [2, 2]), row(4, 4, [2])]); }],
    ['Wall', function () { return pile([row(0, 0, [2, 2, 2, 2, 2, 2]), row(1, 0, [4, 4, 4]), row(2, 0, [2, 2, 2, 2, 2, 2]), row(3, 0, [6, 6]), row(4, 0, [2, 2, 2, 2, 2, 2]), row(5, 0, [1, -1, 1, -1, 1, -2, 1, -1, 1, -1, 1])]); }],
    ['Bridge', function () {
      return pile([row(0, 0, [3, -2, 3, -2, 3]), row(1, 0, [1, 1, 1, -2, 1, 1, 1, -2, 1, 1, 1]), row(2, 0, [3, -2, 3, -2, 3]), row(3, 0, [7, 6]), row(4, 0, [1, -2, 1, -2, 1, -2, 1, -2, 1]), row(5, 0, [5, 3, 5])]);
    }],
    ['Tall tower', function () {
      return pile([row(0, 0, [1, -1, 1, 1, -1, 1], 2), row(2, 0, [6]), row(3, 0, [1, 1, -2, 1, 1], 2), row(5, 0, [3, 3]), row(6, 0, [1, -1, 2, -1, 1], 2), row(8, 0, [6]), row(9, 1, [1, -2, 1], 2), row(11, 0, [6]), row(12, 2, [2])]);
    }],
    ['Building', function () {
      return pile([row(0, 0, [1, -1, 1, -1, 1, 1, -1, 1, -1, 1], 2), row(2, 0, [5, 5]), row(3, 0, [1, -1, 1, -1, 1, 1, -1, 1, -1, 1], 2), row(5, 0, [5, 5]), row(6, 1, [1, -1, 1, 1, 1, 1, -1, 1], 2), row(8, 1, [4, 4]), row(9, 2, [2, 2, 2])]);
    }],
    ['Gate', function () {
      return pile([row(0, 0, [2, 1, -6, 1, 2]), row(1, 0, [1, 2, -6, 2, 1]), row(2, 0, [2, 1, -6, 1, 2]), row(3, 0, [1, 2, -6, 2, 1]), row(4, 0, [12]), row(5, 0, [4, 4, 4]), row(6, 0, [2, -1, 2, -2, 2, -1, 2])]);
    }],
    ['Castle', function () {
      return pile([row(0, 0, [2, 2, -6, 2, 2]), row(1, 0, [1, 2, 1, -6, 1, 2, 1]), row(2, 0, [2, 2, -6, 2, 2]), row(3, 0, [1, 2, 1, -6, 1, 2, 1]), row(4, 0, [14]),
                   row(5, 0, [4, -1, 4, -1, 4]), row(6, 0, [2, 2, -2, 2, -2, 2, 2]), row(7, 0, [1, -2, 1, -2, 2, -2, 1, -2, 1])]);
    }]
  ];
  var DARK = '#33383f';
  function towerFalls(list) {                // the bricks that would fall, given the ones left standing
    var fallen = [], left = list.slice(), again = true;
    while (again) {
      again = false;
      var info = new Map(), down = [];
      left.forEach(function (b) { info.set(b, { w: b.w * b.h, m: b.w * b.h * (b.x + b.w / 2) }); });
      left.slice().sort(function (a, b) { return b.y - a.y; }).forEach(function (b) {
        var me = info.get(b), x0 = 1e9, x1 = -1e9, on = [], total = 0;
        if (b.y === 0) { x0 = b.x; x1 = b.x + b.w; }
        else left.forEach(function (o) {
          if (o.y + o.h !== b.y) return;
          var a = Math.max(o.x, b.x), z = Math.min(o.x + o.w, b.x + b.w);
          if (z <= a) return;
          on.push({ o: o, a: a, z: z }); total += z - a; x0 = Math.min(x0, a); x1 = Math.max(x1, z);
        });
        var c = me.m / me.w;
        if (x1 < x0 || c < x0 - 0.01 || c > x1 + 0.01) { down.push(b); return; }
        on.forEach(function (q) { var share = me.w * (q.z - q.a) / total, i = info.get(q.o); i.w += share; i.m += share * (q.a + q.z) / 2; });
      });
      if (down.length) { again = true; fallen = fallen.concat(down); left = left.filter(function (b) { return down.indexOf(b) < 0; }); }
    }
    return fallen;
  }
  function towerGame(level) {
    var g = { won: false, lost: false, kind: 'tower' }, busy = false, gauge = 0, most = 0, jobs = [], loose = [], t = 0, cell = 40, ox = 0, oy = 0;
    var bricks = TOWER[level][1]().map(function (q, i) { return { x: q[0], y: q[1], w: q[2], h: q[3], ink: INKS[(i * 3 + q[1] + level) % INKS.length] }; });
    var wide = 0, tall = 0;
    bricks.forEach(function (b) { wide = Math.max(wide, b.x + b.w); tall = Math.max(tall, b.y + b.h); });
    function carries(b) { return bricks.some(function (o) { return o.y === b.y + b.h && o.x < b.x + b.w && o.x + o.w > b.x; }); }
    function moves() {
      return bricks.filter(carries).map(function (b) { return { b: b, safe: towerFalls(bricks.filter(function (o) { return o !== b; })).length === 0 }; });
    }
    function measure() { gauge = moves().filter(function (o) { return o.safe; }).length; most = Math.max(most, gauge); }      // bricks that can still come out safely
    function after(sec, fn) { jobs.push({ at: t + sec, fn: fn }); }
    function throwOut(b, vx, vy, spin) { loose.push({ b: b, x: b.x, y: b.y, r: 0, vx: vx, vy: vy, spin: spin, age: 0 }); }
    function pull(b) {
      busy = true; b.lit = true; blip(600);
      after(0.45, function () {
        bricks = bricks.filter(function (o) { return o !== b; });
        b.lit = false; b.slide = true;
        throwOut(b, (b.x + b.w / 2 < wide / 2 ? -1 : 1) * 7, 0, 0);       // the pulled brick slides out sideways
        var falls = towerFalls(bricks);
        if (!falls.length) {
          measure();
          if (!gauge) after(0.6, function () { g.won = true; });        // every brick that could come out is out: won
          else busy = false;
          return;
        }
        falls.forEach(function (f) { f.lit = true; });
        blip(160);
        after(0.5, function () {                           // it falls: the bricks that go tumble down
          bricks = bricks.filter(function (o) { return falls.indexOf(o) < 0; });
          var mid = 0; falls.forEach(function (f) { mid += f.x + f.w / 2; }); mid /= falls.length;
          falls.forEach(function (f) {
            f.lit = false;
            var dir = f.x + f.w / 2 - mid;
            throwOut(f, (dir || (Math.random() - 0.5)) * 0.9 + (Math.random() - 0.5) * 3, 1 + Math.random() * 3, (Math.random() - 0.5) * 7);
          });
          blip(110); after(0.35, function () { blip(90); }); after(0.65, function () { blip(70); });
          after(2.2, function () { g.lost = true; });
        });
      });
    }
    g.down = function (x, y) {
      if (busy || g.won || g.lost) return;
      var cx = (x - ox) / cell, cy = (oy - y) / cell;
      var b = bricks.filter(function (o) { return cx >= o.x && cx < o.x + o.w && cy >= o.y && cy < o.y + o.h; })[0];
      if (!b) return;
      if (!carries(b)) { blip(200); b.no = 0.3; return; }                 // a brick with nothing on it stays
      pull(b);
    };
    g.step = function (dt) {
      t += dt;
      jobs.slice().forEach(function (j) { if (t >= j.at) { jobs.splice(jobs.indexOf(j), 1); j.fn(); } });
      bricks.forEach(function (b) { if (b.no > 0) b.no -= dt; if (b.clue > 0) b.clue -= dt; });
      loose = loose.filter(function (q) {
        q.age += dt;
        if (q.b.slide) { q.x += q.vx * dt; return q.age < 0.5; }
        q.vy -= 26 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.spin * dt;
        if (q.y < 0 && q.vy < 0) { q.y = 0; q.vy = -q.vy * 0.3; q.vx *= 0.6; q.spin *= 0.4; if (q.vy < 1.5) { q.vy = 0; q.spin = 0; q.r = Math.round(q.r / (Math.PI / 2)) * Math.PI / 2; q.vx = 0; } }
        return q.age < 3;
      });
    };
    g.status = function () {
      return { won: g.won, lost: g.lost, left: gauge, total: most, text: '' };
    };
    g.draw = function () {
      cell = Math.floor(Math.min((W - 60) / Math.max(18, wide + 6), (H - 190) / Math.max(11, tall + 2)));
      ox = Math.round((W - wide * cell) / 2); oy = Math.round(H - 118);
      sky();
      ctx.fillStyle = '#b98a5a'; ctx.fillRect(0, oy, W, H - oy); ctx.fillStyle = '#57b85a'; ctx.fillRect(0, oy, W, 12);
      bricks.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (b) {
        var shake = b.no > 0 ? Math.sin(b.no * 60) * 3 : 0;
        brick(ox + b.x * cell + shake, oy - (b.y + b.h) * cell, b.w, b.h, cell, carries(b) ? b.ink : DARK);       // black: holds nothing up, cannot be pulled
        if (b.clue > 0) { ctx.strokeStyle = '#19c24a'; ctx.lineWidth = 6; rr(ox + b.x * cell + 1, oy - (b.y + b.h) * cell + 1, b.w * cell - 2, b.h * cell - 2, cell * 0.12); ctx.stroke(); }
        if (b.lit) { ctx.strokeStyle = '#ff7a00'; ctx.lineWidth = 5; rr(ox + b.x * cell + 1, oy - (b.y + b.h) * cell + 1, b.w * cell - 2, b.h * cell - 2, cell * 0.12); ctx.stroke(); }
      });
      loose.forEach(function (q) {
        var b = q.b, cx = ox + (q.x + b.w / 2) * cell, cy = oy - (q.y + b.h / 2) * cell;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(q.r);
        brick(-b.w * cell / 2, -b.h * cell / 2, b.w, b.h, cell, b.ink, b.slide ? Math.max(0, 1 - q.age * 2) : Math.min(1, (3 - q.age) * 2));
        ctx.restore();
      });
    };
    g.clue = function () {                                  // the magnifier: a green ring on one brick that is safe to pull
      if (busy || g.won || g.lost) return;
      var safe = moves().filter(function (o) { return o.safe; });
      if (!safe.length) { blip(200); return; }
      bricks.forEach(function (b) { b.clue = 0; });
      pick(safe).b.clue = 3; blip(700);
    };
    g.moves = function () { return moves().map(function (o) { return { safe: o.safe, x: ox + (o.b.x + o.b.w / 2) * cell, y: oy - (o.b.y + o.b.h / 2) * cell }; }); };
    g.count = function () { return bricks.length; };
    g._pull = function (m) { var cx = (m.x - ox) / cell, cy = (oy - m.y) / cell; bricks = bricks.filter(function (o) { return !(cx >= o.x && cx < o.x + o.w && cy >= o.y && cy < o.y + o.h); }); };      // tests: take a brick at once
    g.falls = function () { return towerFalls(bricks).length; };
    g.top = function () { var b = bricks.filter(function (o) { return !carries(o); })[0]; return { x: ox + (b.x + b.w / 2) * cell, y: oy - (b.y + b.h / 2) * cell }; };
    g.turn = function () { return busy ? 'busy' : 'you'; };
    measure();
    return g;
  }

  // ---------------- pointer, keys, buttons ----------------
  function pt(e) { var r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  canvas.addEventListener('pointerdown', function (e) {
    if (!game || !game.down) return;
    var p = pt(e); game.down(p.x, p.y);
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', function (e) { if (game && game.moveTo) { var p = pt(e); game.moveTo(p.x, p.y); } });
  ['pointerup', 'pointercancel'].forEach(function (n) { canvas.addEventListener(n, function () { if (game && game.up) game.up(); }); });
  var hold = 0;
  ['left', 'down', 'right', 'turn'].forEach(function (k) {
    var b = document.getElementById('flat-' + k);
    b.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      if (!game || !game.move) return;
      game.move(k);
      clearTimeout(hold); clearInterval(hold);
      if (k === 'left' || k === 'right') hold = setTimeout(function () { hold = setInterval(function () { if (game && game.move) game.move(k); }, 110); }, 320);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { b.addEventListener(n, function () { clearTimeout(hold); clearInterval(hold); }); });
  });
  document.addEventListener('keydown', function (e) {
    if (!game || !game.move) return;
    var k = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'down', ' ': 'down', ArrowUp: 'turn' }[e.key];
    if (k) { game.move(k); e.preventDefault(); }
  });

  window.BBFlat = {
    open: function (kind, level) {
      window.BBFlat.close();
      box.hidden = false; box.className = kind;
      resize();
      game = kind === 'down' ? downGame(level) : kind === 'tower' ? towerGame(level) : stepGame(level);
      last = performance.now(); raf = requestAnimationFrame(loop);
    },
    close: function () { cancelAnimationFrame(raf); clearTimeout(hold); clearInterval(hold); game = null; box.hidden = true; },
    status: function () { return game ? game.status() : { won: false, lost: false }; },
    game: function () { return game; },
    levels: { down: DOWN.length, step: STEP.length, tower: TOWER.length }
  };
})();
