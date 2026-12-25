/* Blocks: the start screen and the games. The games drive the builder through window.BB
   and never touch the saved build. Each level has: text, the tools and blocks it offers,
   setup() to lay out the scene, and check() that reports { done, status } a few times a second. */
(function () {
  'use strict';
  var BB = window.BB, MODELS = window.BLOCK_MODELS || [], N = BB.N;
  var R = '#e3352f', O = '#f58a1f', Y = '#f7cf2d', L = '#9bcb3c', G = '#2e9e4f', S = '#4db8e8', B = '#2166c9',
      P = '#8c55c9', PK = '#f08bb8', BR = '#8a5a3a', GY = '#a3a8b0', W = '#f4f4f0', K = '#3a3d44', GRASS = '#57b85a';
  var COLOR_NAMES = {}; COLOR_NAMES[R] = 'red'; COLOR_NAMES[Y] = 'yellow'; COLOR_NAMES[G] = 'green'; COLOR_NAMES[B] = 'blue';
  function $(id) { return document.getElementById(id); }
  function rng(seed) {                      // small seeded random, so a level is the same every time
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shuffle(list, rand) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  // A green base w by d, and a function that makes blocks measured from its corner.
  function ground(w, d, c) {
    var ox = (N - w) / 2, oz = (N - d) / 2;
    return {
      base: { preset: 'ground', w: w, d: d, c: c || GRASS },
      at: function (t, x, y, z, color, r, lock) {
        var b = { t: t, c: color, r: r || 0, x: ox + x, y: y, z: oz + z };
        if (lock) b.lock = lock;
        return b;
      }
    };
  }
  function model(name) { return MODELS.filter(function (m) { return m.name === name; })[0]; }
  function copyBlocks(list, lock) {
    return list.map(function (b) { var c = JSON.parse(JSON.stringify(b)); if (lock) c.lock = lock; return c; });
  }
  function mine() { return BB.state().filter(function (b) { return !b.lock; }); }
  function cellKeys(b) { return BB.cellsOf(b).map(function (c) { return c.join(','); }).sort().join(' '); }
  function sameSpot(a, b) { return a.t === b.t && cellKeys(a) === cellKeys(b); }
  // Cells of a set of blocks as [x, y, z, color], moved so the smallest x, y and z are 0, as one string.
  function shape(list, turns, flip) {
    var cells = [];
    list.forEach(function (b) { BB.cellsOf(b).forEach(function (c) { cells.push([c[0], c[1], c[2], b.c]); }); });
    if (flip) cells = cells.map(function (c) { return [-c[0], c[1], c[2], c[3]]; });       // a mirror image
    for (var k = 0; k < (turns || 0); k++) cells = cells.map(function (c) { return [-c[2], c[1], c[0], c[3]]; });
    var min = [Infinity, Infinity, Infinity];
    cells.forEach(function (c) { for (var i = 0; i < 3; i++) min[i] = Math.min(min[i], c[i]); });
    return cells.map(function (c) { return [c[0] - min[0], c[1] - min[1], c[2] - min[2], c[3]].join(','); }).sort().join(' ');
  }

  // ---------------- the showing hand ----------------
  // First steps is for children who cannot read yet, so each level is shown, not told: a hand acts
  // out the move on the real screen, over and over, until the child starts. It comes back after a
  // few quiet seconds. A demo is a list of steps: ['tap', point], ['drag', from, to, picture],
  // ['pinch', point] (two fingers moving apart), ['call', fn] or ['wait', ms]; a point is a function, so it is worked out when the hand gets there.
  var hand = document.createElement('div'), hand2 = document.createElement('div'), ripple = document.createElement('div'), held = document.createElement('img');
  hand.id = 'demo-hand'; hand2.id = 'demo-hand2'; hand.textContent = hand2.textContent = '👆'; ripple.id = 'demo-ripple'; held.id = 'demo-held'; held.alt = '';
  [held, ripple, hand, hand2].forEach(function (el) { el.hidden = true; document.body.appendChild(el); });
  var demo = { run: 0, at: { x: 0, y: 0 }, idle: null };
  function onElement(sel) {
    return function () {
      var el = document.querySelector(sel);
      if (!el) return null;
      var r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    };
  }
  function onBlock(b) {                                   // the middle of a block's top (or of where it will go)
    return function () {
      var f = BB.footprint(b.t, b.r || 0);
      return BB.screenOf(b.x + f.w / 2 - 0.5, b.y + BB.TYPE[b.t].h, b.z + f.d / 2 - 0.5);
    };
  }
  function menuPicture() { var img = document.querySelector('#blocks .blk img'); return img ? img.src : ''; }
  function placeHand(p) {
    demo.at = p;
    hand.style.left = ripple.style.left = held.style.left = p.x + 'px';
    hand.style.top = ripple.style.top = held.style.top = p.y + 'px';
  }
  function press(on) {
    hand.classList.toggle('down', on);
    if (on) { ripple.hidden = false; ripple.classList.remove('go'); void ripple.offsetWidth; ripple.classList.add('go'); }
  }
  function stopDemo() {
    demo.run++;
    clearTimeout(demo.idle);
    hand.hidden = hand2.hidden = ripple.hidden = held.hidden = true;
    hand.classList.remove('down'); hand2.classList.remove('down');
  }
  function playDemo() {
    stopDemo();
    if (!cur || cur.won || !cur.level.demo) return;
    var run = demo.run, steps = cur.level.demo().slice(), first = true;
    var alive = function () { return run === demo.run; };
    var pause = function (ms, then) { setTimeout(function () { if (alive()) then(); }, ms); };
    function glide(point, then) {
      var to = point(), from = demo.at, t0 = null;
      if (!to) { then(); return; }
      if (first) { first = false; placeHand({ x: to.x + 70, y: to.y + 90 }); from = demo.at; hand.hidden = false; }
      var ms = Math.max(450, Math.min(1500, Math.hypot(to.x - from.x, to.y - from.y) * 2.6));
      requestAnimationFrame(function frame(now) {
        if (!alive()) return;
        if (t0 === null) t0 = now;
        var u = Math.min(1, (now - t0) / ms), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        placeHand({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e });
        if (u < 1) requestAnimationFrame(frame); else then();
      });
    }
    function next() {
      if (!alive()) return;
      var st = steps.shift();
      if (!st) { pause(1400, function () { hand.hidden = true; pause(500, playDemo); }); return; }
      if (st[0] === 'wait') pause(st[1], next);
      else if (st[0] === 'call') { st[1](); pause(350, next); }
      else if (st[0] === 'pinch') {
        var mid = st[1]();
        glide(function () { return { x: mid.x + 26, y: mid.y - 14 }; }, function () {
          var t0 = null, put = function (d) {
            placeHand({ x: mid.x + d, y: mid.y - d * 0.55 });
            hand2.style.left = (mid.x - d) + 'px'; hand2.style.top = (mid.y + d * 0.55) + 'px';
          };
          put(26); hand2.hidden = false;
          pause(250, function () {
            press(true); hand2.classList.add('down');
            pause(300, function () {
              requestAnimationFrame(function frame(now) {
                if (!alive()) return;
                if (t0 === null) t0 = now;
                var u = Math.min(1, (now - t0) / 1100);
                put(26 + 120 * (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2));
                if (u < 1) requestAnimationFrame(frame);
                else pause(250, function () { press(false); hand2.classList.remove('down'); pause(450, function () { hand2.hidden = true; next(); }); });
              });
            });
          });
        });
      } else if (st[0] === 'tap') {
        glide(st[1], function () { pause(200, function () { press(true); pause(320, function () { press(false); pause(380, next); }); }); });
      } else if (st[0] === 'drag') {
        glide(st[1], function () {
          pause(200, function () {
            press(true);
            if (st[3]) { held.src = st[3](); held.hidden = !held.src; }
            pause(300, function () {
              glide(st[2], function () { pause(250, function () { press(false); held.hidden = true; pause(450, next); }); });
            });
          });
        });
      }
    }
    next();
  }
  // the child's own touch ends the demo; it returns when nothing has happened for a while
  document.addEventListener('pointerdown', function () {
    if (!cur || !cur.level.demo) return;
    stopDemo();
    demo.idle = setTimeout(playDemo, 7000);
  }, true);
  function demoColor(c) {                                  // point at a color (opening the Colors frame first if it is folded)
    var frame = $('colors-frame'), steps = [];
    if (frame.classList.contains('closed')) steps.push(['tap', onElement('#colors-head')], ['call', function () { if (frame.classList.contains('closed')) $('colors-head').click(); }]);
    return steps.concat([['tap', onElement('.swatch[data-color="' + c + '"]')]]);
  }

  // ---------------- 1. First steps ----------------
  function tutorial() {
    var g = ground(16, 16), spot;
    function fresh(blocks) { BB.load(g.base, blocks || []); }
    function onSpot() { return mine().some(function (b) { return sameSpot(b, spot); }); }
    // Pass or fail: a block dropped anywhere but on the marked spot is refused and goes back.
    function spotOnly(list) { return list.every(function (b) { return sameSpot(b, spot); }); }
    var fromMenu = onElement('#blocks .blk'), middle = g.at('b22', 7, -3, 7);       // -3: on the base itself
    function bring(to) { return ['drag', fromMenu, to, menuPicture]; }
    var red, white;
    return [
      { label: 'Add', tools: ['add'], types: ['b22'],                                     // drag a block onto the base
        setup: function () { fresh(); },
        demo: function () { return [bring(onBlock(middle))]; },
        check: function () { return { done: mine().length > 0 }; } },
      { label: 'Place', tools: ['add', 'undo'], types: ['b22'],                             // put a block on the marked spot
        setup: function () { fresh(); spot = g.at('b22', 9, 0, 5, R); BB.setHints([spot]); },
        demo: function () { return [bring(onBlock(spot))]; }, canDrop: spotOnly,
        check: function () { return { done: onSpot() }; } },
      { label: 'Stack', tools: ['add', 'undo'], types: ['b22'],                             // stack on the blue block
        setup: function () { fresh([g.at('b22', 7, 0, 7, B, 0, 1)]); spot = g.at('b22', 7, 3, 7, R); BB.setHints([spot]); },
        demo: function () { return [bring(onBlock(spot))]; }, canDrop: spotOnly,
        check: function () { return { done: onSpot() }; } },
      { label: 'Color', tools: ['add', 'undo'], types: ['b22'],                             // choose yellow, add a yellow block
        setup: function () { fresh(); BB.selectColor(R); },
        demo: function () { return demoColor(Y).concat([['drag', fromMenu, onBlock(middle), function () { return BB.thumbnail('b22', Y); }]]); },   // the hand carries a yellow block
        canDrop: function (list) { return list.every(function (b) { return b.c === Y; }); },      // any other color is refused
        check: function () { return { done: mine().some(function (b) { return b.c === Y; }) }; } },
      { label: 'Move', tools: ['grab', 'undo'], types: [],                               // pick the block up, put it on the spot
        setup: function () { red = g.at('b22', 3, 0, 4, R); fresh([red]); spot = g.at('b22', 10, 0, 9, R); BB.setHints([spot]); },
        demo: function () { return [['drag', onBlock(red), onBlock(spot)]]; }, canDrop: spotOnly,
        check: function () { return { done: onSpot() }; } },
      { label: 'Rotate', tools: ['grab', 'rotate', 'undo'], types: [],                     // turn the outlined block, then move it into the spot
        setup: function () { red = g.at('b24', 3, 0, 4, R); fresh([red]); spot = g.at('b24', 10, 0, 6, R, 1); BB.setHints([spot]); },
        ready: function () { BB.keepSelected(mine()[0].id); },             // the block starts selected, so Turn turns it
        demo: function () {
          var block = function () { var b = mine()[0]; return b ? onBlock(b)() : null; };
          return [['tap', onElement('#t-rotate')], ['wait', 500], ['drag', block, onBlock(spot)]];
        },
        canDrop: spotOnly,
        check: function () { return { done: onSpot() }; } },
      { label: 'Paint', tools: ['paint', 'undo'], types: [],                                // choose green, paint the white block
        setup: function () { white = g.at('b22', 7, 0, 7, W); fresh([white]); BB.selectColor(R); },
        demo: function () { return demoColor(G).concat([['tap', onBlock(white)]]); },
        fail: function () { return mine().some(function (b) { return b.c !== W && b.c !== G; }); },      // painted the wrong color: start again
        check: function () { return { done: mine().some(function (b) { return b.c === G; }) }; } },
      { label: 'Erase', tools: ['grab', 'erase', 'undo'], types: [],                      // switch to Erase, then tap the block
        setup: function () { red = g.at('b24', 6, 0, 7, R); fresh([red]); },
        demo: function () {
          var block = function () { var b = mine()[0]; return b ? onBlock(b)() : null; };
          return (BB.mode() === 'erase' ? [] : [['tap', onElement('#t-erase')]]).concat([['tap', block]]);
        },
        check: function () { return { done: mine().length === 0 }; } },
      { label: 'Clear', tools: ['grab', 'clear'], types: [],                             // Clear takes everything away: press it twice
        setup: function () { fresh([g.at('b22', 4, 0, 5, R), g.at('b24', 8, 0, 4, B), g.at('b22', 6, 0, 9, Y), g.at('b22', 10, 0, 9, G), g.at('b22', 8, 3, 5, O)]); },
        demo: function () { return [['tap', onElement('#t-clear')], ['wait', 300], ['tap', onElement('#t-clear')]]; },
        check: function () { return { done: mine().length === 0 }; } },
      { label: 'Storage: put away', tools: ['grab', 'undo'], types: [],   // drag the block into the storage box
        setup: function () { red = g.at('b22', 7, 0, 7, R); fresh([red]); BB.storageGame([]); },
        demo: function () {
          var block = function () { var b = mine()[0]; return b ? onBlock(b)() : null; };
          return [['drag', block, onElement('#storage')]];
        },
        canDrop: function () { return false; },                           // the only place for it is the box
        check: function () { return { done: mine().length === 0 && BB.stored().length > 0 }; } },
      { label: 'Storage: take out', tools: ['grab', 'undo'], types: [],   // drag the block out of the box onto the spot
        setup: function () {
          fresh(); BB.storageGame([{ items: [{ t: 'b22', c: R, r: 0, dx: 0, dy: 0, dz: 0 }] }]);
          spot = g.at('b22', 8, 0, 8, R); BB.setHints([spot]);
        },
        demo: function () { return [['drag', onElement('#storage .slot'), onBlock(spot), function () { return BB.thumbnail('b22', R); }]]; },
        canDrop: spotOnly,
        check: function () { return { done: onSpot() }; } }
    ];
  }

  // ---------------- Shortcuts: copy, group, ungroup ----------------
  function shortcuts() {
    var g = ground(16, 16), spots = [], first;
    function fresh(blocks) { BB.load(g.base, blocks); }
    function filled() { var m = mine(); return spots.every(function (s) { return m.some(function (b) { return b.c === s.c && sameSpot(b, s); }); }); }
    function pair(x, z, joined) {                         // a red and a blue block side by side, grouped or not
      var a = g.at('b22', x, 0, z, R), b = g.at('b22', x + 2, 0, z, B);
      if (joined) { a.g = [1]; b.g = [1]; }
      return [a, b];
    }
    function hint(list) { spots = list; BB.setHints(list); }
    // Pass or fail: a drop that does not fill the marked spots is refused, so no stray copies pile up.
    function spotsOnly(list) { return list.every(function (b) { return spots.some(function (s) { return s.c === b.c && sameSpot(s, b); }); }); }
    function block(c) { return function () { var b = mine().filter(function (q) { return q.c === c; })[0]; return b ? onBlock(b)() : null; }; }
    return [
      { label: 'Copy', tools: ['copy'], types: [],                                         // drag a block: a copy comes along
        setup: function () { first = g.at('b24', 3, 0, 5, R); fresh([first]); hint([g.at('b24', 10, 0, 8, R)]); },
        demo: function () { return [['drag', onBlock(first), onBlock(spots[0]), function () { return BB.thumbnail('b24', R); }]]; },
        canDrop: spotsOnly,
        check: function () { return { done: mine().length === 2 && filled() }; } },
      { label: 'Group', tools: ['group'], types: [],                                       // tap both blocks, then press Group
        setup: function () { fresh(pair(6, 7)); spots = []; },
        canDrop: function () { return false; },                           // nothing moves in this step
        demo: function () {
          var open = BB.mode() === 'group' ? [] : [['tap', onElement('#t-group')]];
          return open.concat([['tap', block(R)], ['tap', block(B)], ['tap', onElement('#t-group')]]);
        },
        check: function () { var m = mine(); return { done: m.length === 2 && !!m[0].g && !!m[1].g && m[0].g[0] === m[1].g[0] }; } },
      { label: 'Group: move', tools: ['grab'], types: [],                                // a group moves as one
        setup: function () { fresh(pair(3, 4, true)); hint(pair(9, 9)); },
        demo: function () { return [['drag', block(R), onBlock(spots[0])]]; },
        canDrop: spotsOnly,
        check: function () { return { done: filled() }; } },
      { label: 'Group: copy', tools: ['copy'], types: [],                                  // a group copies as one
        setup: function () { fresh(pair(3, 4, true)); hint(pair(9, 9)); },
        demo: function () { return [['drag', block(R), onBlock(spots[0])]]; },
        canDrop: spotsOnly,
        check: function () { return { done: mine().length === 4 && filled() }; } },
      { label: 'Ungroup', tools: ['ungroup'], types: [],                                   // tap the group to split it
        setup: function () { fresh(pair(6, 7, true)); spots = []; },
        demo: function () { return [['tap', block(R)]]; },
        check: function () { var m = mine(); return { done: m.length === 2 && !m.some(function (b) { return b.g && b.g.length; }) }; } }
    ];
  }

  // ---------------- 2. Copy the model ----------------
  // The model stands on a white plate of its own, set apart and turned a little so the two plates do
  // not read as mirror images; the player builds the same thing on the green plate. Left and right
  // matter: a mirror image is a different model.
  var COPY = [
    [['b22', 0, 0, 0, R], ['b22', 0, 3, 0, B]],
    [['b24', 0, 0, 0, R], ['b22', 1, 3, 0, Y]],
    [['b24', 0, 0, 0, R], ['b24', 0, 0, 2, B], ['b22', 4, 0, 0, Y]],
    [['b12', 2, 0, 0, R], ['b12', 0, 0, 1, B], ['b12', 2, 0, 1, Y], ['b12', 4, 0, 1, B], ['b12', 2, 0, 2, R]],
    [['b24', 0, 0, 0, G], ['b22', 4, 0, 0, G], ['b24', 0, 3, 0, Y], ['b22', 0, 6, 0, R]],
    [['b24', 0, 0, 0, Y], ['b24', 0, 0, 2, Y], ['b24', 0, 3, 0, Y], ['b24', 0, 3, 2, Y], ['b22', 1, 6, 1, R]],
    [['b22', 0, 0, 0, B], ['b22', 4, 0, 0, B], ['b22', 0, 3, 0, B], ['b22', 4, 3, 0, B], ['b26', 0, 6, 0, P], ['b22', 2, 9, 0, Y]],
    [['b66', 0, 0, 0, R], ['b44', 1, 3, 1, O], ['b22', 2, 6, 2, Y], ['b11', 2, 9, 2, G], ['b11', 3, 9, 3, G]]
  ];
  function copyGame() {
    return COPY.map(function (def, i) {
      var g = ground(12, 12), target;
      return {
        text: i < 2 ? 'Look at the model on the white plate. Build the same on the green plate.' : i < 4 ? 'Copy the model. Count the studs!' : 'Copy the model, layer by layer.',
        tools: ['add', 'grab', 'paint', 'erase', 'rotate', 'undo'],
        types: def.map(function (d) { return d[0]; }).filter(function (t, k, a) { return a.indexOf(t) === k; }),
        setup: function () {
          BB.load(g.base, []);
          BB.setDisplay({
            w: 10, d: 10, c: W, px: -14, pz: -3, rot: 0.3,
            blocks: def.map(function (d) { return { t: d[0], c: d[4], x: 2 + d[1], y: d[2], z: 2 + d[3] }; })
          });
          target = shape(def.map(function (d) { return { t: d[0], c: d[4], r: 0, x: d[1], y: d[2], z: d[3] }; }));
        },
        view: function () {                     // look at both plates
          BB.fit(); BB.camera.target.x = -5; BB.camera.radius = 36; BB.updateCamera();
        },
        check: function () {
          var m = mine();
          for (var k = 0; k < 4; k++) if (m.length && shape(m, k) === target) return { done: true };      // turned any way round is fine
          for (k = 0; k < 4; k++) if (m.length && shape(m, k, true) === target) return { done: false, status: 'Close! Yours is a mirror image. Check left and right.' };
          return { done: false, status: m.length ? 'Not the same yet.' : '' };
        }
      };
    });
  }

  // ---------------- 4. Pose the joints ----------------
  // [model, target angle for each hinge, starting angles, text (no text: show a picture of the goal)]
  var POSES = [
    ['Treasure chest', [70], [0]],
    ['Dump truck', [40], [0]],
    ['Drawbridge', [0], [50], 'Lower the bridge all the way down.'],
    ['Bird', [30, 30], [0, 0]],
    ['Laptop', [90], [0], 'Open the screen to 90°.'],
    ['Robot with arms', [90, 0], [0, 60]],
    ['Excavator', [50, -80], [0, 0]],
    ['Flower', [90, 90, 90, 90], [45, 45, 45, 45], 'Close the flower: set all four petals to 90°.']
  ];
  function poseGame() {
    return POSES.map(function (def) {
      var m = model(def[0]), hinges = [];
      return {
        text: def[3] || 'Tap the parts that move and set their angles to match the picture.',
        tools: ['joints'], types: [], mode: 'joints',
        setup: function () {
          BB.load(m.base, copyBlocks(m.blocks, 1));
          BB.setMode('joints'); BB.fit();
          hinges = BB.state().filter(function (b) { return /^j_/.test(b.t); }).map(function (b) { return b.id; });
          hinges.forEach(function (id, k) { BB.setAngleOf(id, def[1][k]); });
          var far = BB.camera.radius;                 // step closer for the picture of the goal
          BB.camera.radius = far * 0.62; BB.updateCamera();
          this.picture = def[3] ? null : BB.capture();
          BB.camera.radius = far; BB.updateCamera();
          BB.poseGhosts('#bfe6ff');                     // ghost blocks stay behind in the target pose
          hinges.forEach(function (id, k) { BB.setAngleOf(id, def[2][k]); });
          this.answer = { hinges: hinges, angles: def[1] };
        },
        check: function () {
          var st = BB.state(), n = hinges.filter(function (id, k) {
            var b = st.filter(function (o) { return o.id === id; })[0];
            return b && Math.abs((b.a || 0) - def[1][k]) <= 7;
          }).length;
          return { done: n === hinges.length, left: hinges.length - n, total: hinges.length };      // shown as countdown bricks
        }
      };
    });
  }

  // ---------------- 5. Spot the difference ----------------
  var SPOT = [['Dog', 2], ['House', 3], ['Tree', 3], ['Robot (simple)', 3], ['Spaceship (simple)', 4], ['Sailboat (simple)', 4], ['Helicopter', 4], ['Jet (simple)', 5]];
  var spotLast = null;
  function spotGame() {
    return SPOT.map(function (def, i) {
      var m = null, diffs = [], found = 0, ghosts = [], gap = 0, clueTimer = 0;
      return {
        text: 'The two models are not quite the same. Tap every block that is different.',
        tools: [], types: [], mode: 'tap',
        setup: function () {
          // every start picks one of the models at random (never the one just shown) and new differences
          var pool = SPOT.map(function (d) { return model(d[0]); }).filter(function (o) { return o && o !== spotLast && o.blocks.length >= def[1] * 3; });
          m = spotLast = pool[Math.floor(Math.random() * pool.length)];
          var w = m.base.w, ox = (N - w) / 2, nx = (N - (2 * w + 2)) / 2, blocks = [], rand = Math.random;
          [0, 1].forEach(function (side) {
            copyBlocks(m.blocks, 2).forEach(function (b) { b.x = nx + (b.x - ox) + side * (w + 2); blocks.push(b); });
          });
          BB.load({ preset: 'ground', w: 2 * w + 2, d: m.base.d, c: m.base.c }, blocks);
          var st = BB.state(), n = m.blocks.length, gone = [];
          diffs = []; found = 0; ghosts = [];
          if (st.length !== 2 * n) return;
          shuffle(st.slice(n), rand).forEach(function (b) {
            if (diffs.length >= def[1] || /^(tr_|v_glass)/.test(b.t)) return;
            var left = st[st.indexOf(b) - n];
            if (diffs.length % 3 === 2 && BB.supportedWithout(gone.concat(b.id))) {          // every third one: a block is gone
              gone.push(b.id); diffs.push({ ids: [left.id], found: false });
            } else {
              var c = shuffle(BB.COLORS.filter(function (o) { return o !== b.c; }), rand)[0];
              diffs.push({ ids: [left.id, b.id], found: false, paint: [b, c] });
            }
          });
          // where each difference is, for the Clue button: the middle of its block on the left model
          var all = BB.state();
          diffs.forEach(function (d) {
            var b = all.filter(function (o) { return o.id === d.ids[0]; })[0], f = BB.footprint(b.t, b.r);
            d.at = { x: b.x + f.w / 2, y: b.y + BB.TYPE[b.t].h / 2, z: b.z + f.d / 2 };
          });
          gap = w + 2; clearTimeout(clueTimer);
          BB.remove(gone);
          diffs.forEach(function (d) { if (d.paint) BB.paint(d.paint[0].id, d.paint[1]); });
          BB.setSplit((w + 2) / 2);           // split screen: one model in each half, seen and lit alike
          BB.setMode('tap'); BB.fit();
          this.answer = diffs;
          BB.onTap = function (id) {
            if (!id) return;
            var d = diffs.filter(function (o) { return o.ids.indexOf(id) >= 0; })[0];
            if (!d) { BB.showMsg('Those two look the same.', 1500); BB.blip(220); return; }
            if (d.found) return;
            d.found = true; found++; BB.blip(700);
            clearTimeout(clueTimer); BB.setClues([]);
            // a found difference fades to a see-through block on both models, with no outline
            BB.state().forEach(function (b) { if (d.ids.indexOf(b.id) >= 0) { b.fade = true; ghosts.push(b); } });
            BB.remove(d.ids);
            BB.select([]);
            BB.setHints(ghosts);
          };
        },
        // Clue: a soft yellow ball on both models, roughly where one of the differences still to find is
        clue: function () {
          var open = diffs.filter(function (d) { return !d.found; });
          if (!open.length) return;
          var d = open[Math.floor(Math.random() * open.length)], off = function () { return Math.random() * 2 - 1; };
          var c = { x: d.at.x + off(), y: d.at.y + off() * 2, z: d.at.z + off(), r: 3 };
          BB.setClues([c, { x: c.x + gap, y: c.y, z: c.z, r: c.r }]);
          BB.blip(520);
          clearTimeout(clueTimer);
          clueTimer = setTimeout(function () { BB.setClues([]); }, 4000);
        },
        check: function () { return { done: diffs.length > 0 && found === diffs.length, left: diffs.length - found, total: diffs.length }; }
      };
    });
  }


  // ---------------- 6. Clean ----------------
  // Blocks lie scattered on the floor around a green plate. Three kinds of tidying take turns:
  // 'color' (each block into the basket of its color), 'pile' (blocks of one shape in one pile) and
  // 'model' (build the two little models shown on the white plate). Every start of a level deals new
  // blocks, colors, places and models, so a level is never the same twice.
  // [kind, blocks, shapes, colors, blocks in each model]. For the models the scattered blocks are
  // exactly the blocks of the models, so tidying up means using every one of them.
  var CLEAN = [['color', 10, 3, 3], ['pile', 10, 3, 3], ['model', 0, 3, 3, [2, 3]], ['color', 14, 4, 4], ['pile', 14, 4, 4],
               ['model', 0, 4, 4, [3, 4]], ['color', 18, 5, 5], ['pile', 18, 5, 5], ['model', 0, 5, 5, [3, 4, 4]], ['model', 0, 5, 6, [4, 5, 5]]];
  var CLEAN_SHAPES = ['b12', 'b22', 'b23', 'b24', 'b14', 'p22', 'p24', 'b13'];
  var CLEAN_COLORS = [R, B, Y, G, O, P, PK];
  var FLOOR = '#e9dfc8', GHOST = '#eaf6ff';
  // little models, as [type, x, level, z, turn]; made of 2 to 5 blocks
  var MINI = {
    2: [[['b24', 0, 0, 0], ['b22', 0, 3, 0]], [['b22', 1, 0, 0], ['b24', 0, 3, 0]], [['b22', 0, 0, 0], ['b22', 0, 3, 0]],
        [['b24', 0, 0, 1], ['b24', 1, 3, 0, 1]], [['b24', 0, 0, 0], ['b24', 2, 3, 0]], [['b22', 0, 0, 0], ['p24', 0, 3, 0]]],
    3: [[['b22', 0, 0, 0], ['b22', 4, 0, 0], ['b24', 1, 3, 0]], [['b22', 0, 0, 0], ['b22', 0, 3, 0], ['b22', 0, 6, 0]],
        [['b24', 0, 0, 0], ['b24', 2, 3, 0], ['b24', 4, 6, 0]], [['b24', 0, 0, 0], ['b22', 1, 3, 0], ['p24', 0, 6, 0]],
        [['b24', 0, 0, 0], ['b22', 0, 3, 0], ['b22', 2, 3, 0]], [['b22', 1, 0, 0], ['b24', 0, 3, 0], ['b22', 1, 6, 0]]],
    4: [[['b22', 0, 0, 0], ['b22', 4, 0, 0], ['b24', 1, 3, 0], ['b22', 2, 6, 0]], [['b24', 0, 0, 0], ['b24', 0, 0, 2], ['b24', 1, 3, 0, 1], ['b22', 1, 6, 1]],
        [['b24', 0, 0, 0], ['b22', 0, 3, 0], ['b22', 2, 3, 0], ['b24', 0, 6, 0]], [['b22', 0, 0, 0], ['b22', 0, 3, 0], ['b24', 0, 6, 0], ['b22', 2, 9, 0]],
        [['b24', 0, 0, 0], ['b24', 2, 3, 0], ['b24', 0, 6, 0], ['b22', 1, 9, 0]]],
    5: [[['b22', 0, 0, 0], ['b22', 4, 0, 0], ['b24', 1, 3, 0], ['b22', 0, 6, 0], ['b22', 4, 6, 0]],
        [['b24', 0, 0, 0], ['b24', 0, 0, 2], ['b24', 1, 3, 0, 1], ['b22', 1, 6, 1], ['p22', 1, 9, 1]],
        [['b24', 0, 0, 0], ['b22', 0, 3, 0], ['b22', 2, 3, 0], ['b24', 0, 6, 0], ['b22', 1, 9, 0]],
        [['b22', 0, 0, 0], ['b22', 4, 0, 0], ['b22', 0, 3, 0], ['b22', 4, 3, 0], ['b24', 1, 6, 0]]]
  };
  function pickN(list, n) { return shuffle(list, Math.random).slice(0, n); }
  function cleanGame() {
    return CLEAN.map(function (def) {
      var kind = def[0], count = def[1];
      return {
        text: kind === 'color' ? 'Tidy up! Put every block into the basket of its color.'
            : kind === 'pile' ? 'Tidy up! Stack the blocks of each shape where its ghost block shows.'
            : 'Tidy up! Build the models from the white plate. Use every block.',
        tools: ['grab', 'rotate', 'undo'], mode: 'grab',
        setup: function () {
          var self = this, colors = pickN(CLEAN_COLORS, def[3]), shapes = pickN(CLEAN_SHAPES, def[2]);
          var slots = kind === 'color' ? colors.length : 4, pw = slots > 4 ? 18 : 12, pd = 12;       // the green plate, in 6 x 6 tiles
          var roomy = count > 14 || (kind === 'model' && def[4].length > 2);
          var fw = pw + (roomy ? 18 : 14), fd = pd + (roomy ? 18 : 14);
          var px = (N - pw) / 2, pz = (N - pd) / 2, list = [], i, j;
          for (i = 0; i < pw / 6; i++) for (j = 0; j < pd / 6; j++) list.push({ t: 'p66', c: GRASS, r: 0, x: px + i * 6, y: 0, z: pz + j * 6, lock: 1 });
          self.plate = { x: px, z: pz, w: pw, d: pd };
          self.baskets = [];
          if (kind === 'color') colors.forEach(function (c, k) {
            var bx = px + (k % (pw / 6)) * 6, bz = pz + Math.floor(k / (pw / 6)) * 6;
            list.push({ t: 'p66', c: c, r: 0, x: bx, y: 1, z: bz, lock: 1 });
            [[0, 0, 0], [0, 5, 0], [0, 1, 1], [5, 1, 1]].forEach(function (w) {            // a low wall round the edge
              list.push({ t: w[2] ? 'p14' : 'p16', c: c, r: w[2], x: bx + w[0], y: 2, z: bz + w[1], lock: 1 });
            });
            self.baskets.push({ c: c, x: bx, z: bz });
          });
          // what to scatter: for the models exactly their blocks first, then others to make up the number
          var want = [];
          self.targets = [];
          if (kind === 'model') {
            var shown = [], at = 1, taken2 = [];
            def[4].map(function (size) {                       // one model of each size asked for, no model twice
              var m = pickN(MINI[size].filter(function (o) { return taken2.indexOf(o) < 0; }), 1)[0];
              taken2.push(m); return m;
            }).forEach(function (m) {
              var blocks = m.map(function (d) { return { t: d[0], c: colors[Math.floor(Math.random() * colors.length)], r: d[4] || 0, x: d[1], y: d[2], z: d[3] }; });
              self.targets.push(shape(blocks));
              var wide = 0;
              blocks.forEach(function (b) {
                var f = BB.footprint(b.t, b.r);
                wide = Math.max(wide, b.x + f.w);
                shown.push({ t: b.t, c: b.c, r: b.r, x: at + b.x, y: b.y, z: 2 + b.z });
                want.push({ t: b.t, c: b.c });
              });
              at += wide + 2;
            });
            BB.setDisplay(null);
            self.display = { w: at, d: 8, c: W, px: -(fw / 2 + 3 + at / 2), pz: 0, rot: 0.25, blocks: shown };
          }
          // piles: every shape has its own spot on the plate, shown by a pale ghost block
          self.spots = {};
          if (kind === 'pile') shapes.forEach(function (t, k) { self.spots[t] = { x: px + 1 + (k % 2) * 6, z: pz + 1 + Math.floor(k / 2) * 4 }; });      // two columns, three rows: at least two studs between any two spots
          self.ghostKey = '';
          for (i = want.length; i < count; i++) want.push({ t: shapes[i % shapes.length], c: colors[(i * 7 + Math.floor(i / colors.length)) % colors.length] });
          BB.load({ preset: 'ground', w: fw, d: fd, c: FLOOR }, list);
          if (self.display) BB.setDisplay(self.display);
          // scatter them on the floor, clear of the plate and of each other
          var fx = (N - fw) / 2, fz = (N - fd) / 2, taken = [];
          var clash = function (x, z, w, d, o, gap) { return x < o.x + o.w + gap && x + w + gap > o.x && z < o.z + o.d + gap && z + d + gap > o.z; };
          shuffle(want, Math.random).forEach(function (b) {
            for (var tries = 0; tries < 400; tries++) {
              var r = Math.floor(Math.random() * 4), f = BB.footprint(b.t, r);
              var x = fx + Math.floor(Math.random() * (fw - f.w + 1)), z = fz + Math.floor(Math.random() * (fd - f.d + 1));
              if (clash(x, z, f.w, f.d, self.plate, 1) || taken.some(function (o) { return clash(x, z, f.w, f.d, o, 1); })) continue;
              if (!BB.add(b.t, x, 0, z, r, b.c)) continue;
              taken.push({ x: x, z: z, w: f.w, d: f.d });
              return;
            }
          });
          self.total = mine().length;
        },
        // On the green plate a block may only go to its own place: the basket of its color, or the
        // pile of its shape. Anywhere else on the plate is refused. The floor around it is always fine.
        canDrop: function (list) {
          var self = this, P = self.plate;
          if (kind === 'model') return true;
          return list.every(function (b) {
            var cells = BB.cellsOf(b), box;
            if (!cells.some(function (c) { return c[0] >= P.x && c[0] < P.x + P.w && c[2] >= P.z && c[2] < P.z + P.d; })) return true;
            if (kind === 'color') {
              var k = self.baskets.filter(function (o) { return o.c === b.c; })[0];
              box = { x: k.x, z: k.z, w: 6, d: 6 };
            } else {
              var f = BB.footprint(b.t, 0);
              box = { x: self.spots[b.t].x, z: self.spots[b.t].z, w: f.w, d: f.d };
            }
            return cells.every(function (c) { return c[0] >= box.x && c[0] < box.x + box.w && c[2] >= box.z && c[2] < box.z + box.d; });
          });
        },
        view: function () {
          BB.fit();
          if (this.display) { BB.camera.target.x = this.display.px / 2 + 2; BB.camera.radius *= 1.5; BB.updateCamera(); }
        },
        check: function () {
          var self = this, m = mine(), n = 0, P = self.plate;
          if (kind === 'color') {
            m.forEach(function (b) {
              var k = self.baskets.filter(function (o) { return o.c === b.c; })[0];
              if (b.y > 0 && BB.cellsOf(b).every(function (c) { return c[0] >= k.x && c[0] < k.x + 6 && c[2] >= k.z && c[2] < k.z + 6; })) n++;
            });
            return { done: n === m.length && m.length === self.total, status: n + ' of ' + self.total + ' tidied' };
          }
          if (kind === 'pile') {
            // a block is tidy when it lies in the pile of its shape: straight above that shape's spot
            var counts = {}, ghosts = [], key = '';
            m.forEach(function (b) {
              var s = self.spots[b.t], f = BB.footprint(b.t, 0);
              if (b.y >= 1 && BB.cellsOf(b).every(function (c) { return c[0] >= s.x && c[0] < s.x + f.w && c[2] >= s.z && c[2] < s.z + f.d; }) && BB.footprint(b.t, b.r).w === f.w) { n++; counts[b.t] = (counts[b.t] || 0) + 1; }
            });
            // the ghost block marks an empty spot; once a block lies there it shows the shape itself
            Object.keys(self.spots).forEach(function (t) {
              var all = m.filter(function (b) { return b.t === t; }).length, have = counts[t] || 0;
              key += t + have + ' ';
              if (!have && all) ghosts.push({ t: t, c: GHOST, glow: true, r: 0, x: self.spots[t].x, y: 1, z: self.spots[t].z });
            });
            if (key !== self.ghostKey) { self.ghostKey = key; BB.setHints(ghosts); }
            return { done: n === m.length && m.length === self.total, status: n + ' of ' + self.total + ' tidied' };
          }
          // models: split the blocks into groups that hold together, and look for both models among them
          var byId = {}, cellOwner = {}, seen = {}, groups = [];
          m.forEach(function (b) { byId[b.id] = b; BB.cellsOf(b).forEach(function (c) { cellOwner[c.join(',')] = b.id; }); });
          m.forEach(function (b) {
            if (seen[b.id]) return;
            var grp = [], q = [b.id]; seen[b.id] = true;
            while (q.length) {
              var cur2 = byId[q.pop()]; grp.push(cur2);
              BB.cellsOf(cur2).forEach(function (c) {
                [1, -1].forEach(function (s) {
                  var o = cellOwner[c[0] + ',' + (c[1] + s) + ',' + c[2]];
                  if (o !== undefined && !seen[o]) { seen[o] = true; q.push(o); }
                });
              });
            }
            if (grp.length > 1) groups.push(grp);
          });
          var used = {}, found = 0, inModels = 0;
          self.targets.forEach(function (t) {
            for (var gi = 0; gi < groups.length; gi++) {
              if (used[gi]) continue;
              for (var k = 0; k < 4; k++) if (shape(groups[gi], k) === t) { used[gi] = true; found++; inModels += groups[gi].length; return; }
            }
          });
          return { done: found === self.targets.length && inModels === self.total && m.length === self.total, status: found + ' of ' + self.targets.length + ' models built' };
        }
      };
    });
  }


  // ---------------- 7, 8 and 9. Tower, Down and Step: flat games, drawn by flat.js over the 3D view ----------------
  function flatGame(kind, text) {
    var n = window.BBFlat ? BBFlat.levels[kind] : 0, out = [];
    for (var i = 0; i < n; i++) (function (i) {
      out.push({
        text: text, tools: [], types: [], mode: 'tap', flat: kind,
        setup: function () { BB.load({ preset: 'ground', w: 8, d: 8, c: GRASS }, []); BBFlat.open(kind, i); },
        check: function () { var s = BBFlat.status(); return { done: s.won, left: s.left, total: s.total, status: s.text }; },
        fail: function () { return BBFlat.status().lost; },
        clue: kind === 'tower' ? function () { BBFlat.game().clue(); } : null
      });
    })(i);
    return out;
  }

  // Tutorials are opened from the Tutorials button, the rest from Games.
  var GAMES = [
    { id: 'steps', name: 'Basics', icon: 'tutorial', levels: tutorial(), tutorial: true },
    { id: 'shortcuts', name: 'Shortcuts', icon: 'copy', levels: shortcuts(), tutorial: true },
    { id: 'pose', noMenu: true, name: 'Joints', icon: 'g_pose', levels: poseGame(), tutorial: true },
    { id: 'copy', name: 'Copy', icon: 'g_copy', levels: copyGame() },
    { id: 'spot', noMenu: true, name: 'Spot', icon: 'g_spot', levels: spotGame() },
    { id: 'clean', noMenu: true, name: 'Clean', icon: 'g_clean', levels: cleanGame() },
    { id: 'tower', noMenu: true, name: 'Tower', icon: 'g_tower', levels: flatGame('tower', 'Tap a brick to pull it out. Take out every brick you can without making anything fall!') },
    { id: 'down', noMenu: true, name: 'Down', icon: 'g_down', levels: flatGame('down', 'Fill a whole row with bricks to clear it. Use the arrows: left, right, down to drop, and the round arrow to turn.') },
    { id: 'step', noMenu: true, name: 'Step', icon: 'g_step', levels: flatGame('step', 'The princess cannot cross! Drag the right brick into each gap.') }
  ];

  // ---------------- running a game ----------------
  var TOOLS = ['add', 'grab', 'select', 'group', 'ungroup', 'paint', 'copy', 'erase', 'joints', 'rotate', 'undo', 'clear'];
  var PROGRESS_KEY = 'block_builder_games', progress = {};
  try { progress = JSON.parse(localStorage.getItem(PROGRESS_KEY)) || {}; } catch (e) {}
  var cur = null, timer = 0;

  // Games show only the tools a level uses. The tutorial shows them all, so the toolbar looks the way
  // it will when building, with the tools a step does not use faded out and switched off.
  function showTools(list, fade) {
    TOOLS.forEach(function (k) {
      var off = !!list && list.indexOf(k) < 0;
      $('t-' + k).hidden = off && !fade;
      $('t-' + k).classList.toggle('faded', off && !!fade);
    });
    var bar = $('tools');
    // the bar has three groups (tools, functions, modes); a divider shows only between two groups that both have buttons showing
    var seen = false, kids = Array.prototype.slice.call(bar.children);
    kids.forEach(function (el, n) {
      if (el.tagName !== 'I') { if (!el.hidden) seen = true; return; }
      var after = false;
      for (var m = n + 1; m < kids.length && kids[m].tagName !== 'I'; m++) if (!kids[m].hidden) after = true;
      el.hidden = !(seen && after);
    });
    bar.hidden = !fade && !!list && !list.length;
    // with one working tool the buttons all look alike; with two, the one in use keeps its dark border
    var modes = (list || []).filter(function (k) { return k !== 'rotate' && k !== 'undo' && k !== 'clear'; }).length;
    document.body.classList.toggle('tutorial', !!fade && modes < 2);
  }
  // "Well done!" lands in the middle of the screen, letter by letter, with a burst of little blocks.
  var wellTimer = 0;
  function hideWellDone() { clearTimeout(wellTimer); $('welldone').hidden = true; $('welldone').textContent = ''; }
  function showWellDone() {
    var el = $('welldone'), inks = [R, O, Y, G, S, B, P, PK], words = document.createElement('div');
    hideWellDone();
    words.className = 'words';
    'Well done!'.split('').forEach(function (ch, i) {
      var sp = document.createElement('span');
      sp.textContent = ch; sp.style.color = inks[i % inks.length];
      sp.style.animationDelay = (i * 0.06) + 's, ' + (0.7 + i * 0.08) + 's';
      words.appendChild(sp);
    });
    for (var k = 0; k < 26; k++) {
      var bit = document.createElement('i'), turn = k / 26 * Math.PI * 2, far = 180 + (k * 53) % 170;
      bit.className = 'bit'; bit.style.background = inks[k % inks.length];
      bit.style.setProperty('--dx', Math.round(Math.cos(turn) * far * 1.5) + 'px');
      bit.style.setProperty('--dy', Math.round(Math.sin(turn) * far) + 'px');
      bit.style.setProperty('--rot', ((k * 97) % 360 - 180) + 'deg');
      bit.style.animationDelay = (0.25 + (k % 5) * 0.04) + 's';
      el.appendChild(bit);
    }
    el.appendChild(words);
    el.hidden = false;
    wellTimer = setTimeout(hideWellDone, 2800);
  }
  function startLevel(game, i) {
    clearInterval(timer);
    var level = game.levels[i];
    cur = { game: game, i: i, level: level, won: false };
    if (window.BBFlat) BBFlat.close();
    BB.setHints([]); BB.onTap = null; BB.canDrop = null; BB.setDisplay(null); BB.storageGame(null);
    BB.setMenu(!!game.noMenu);                             // games that need nothing from the menu fold it away
    level.setup();
    if (level.canDrop) BB.canDrop = function (list) { return level.canDrop(list); };
    BB.resetUndo();
    BB.setMode(level.mode || level.tools[0] || 'grab');
    BB.showTypes(level.types || []);
    if (level.ready) level.ready();
    document.body.classList.toggle('noblocks', !(level.types && level.types.length) && !(level.tools.indexOf('paint') >= 0));
    showTools(level.tools, game.tutorial);
    if (level.view) level.view(); else if (level.mode !== 'joints' && level.mode !== 'tap') BB.fit();
    $('game').hidden = false;
    placeCard();
    $('game-nav').hidden = false;
    $('game-title').innerHTML = BBIcon(game.icon, 44, 22) + '<span></span>'; $('game-title').lastChild.textContent = game.name;
    $('game-level').textContent = (i + 1) + ' / ' + game.levels.length;
    $('game-label').textContent = level.label || ''; $('game-label').hidden = !level.label;      // a short name for the step, for whoever is testing
    $('game-text').textContent = level.text || '';
    $('game-text').hidden = !level.text;
    $('game-pic').hidden = !level.picture;
    if (level.picture) $('game-pic').src = level.picture;
    $('game-status').textContent = '';
    showCount({});
    hideWellDone();
    $('game-peek').hidden = !level.peek;
    $('game-clue').hidden = !level.clue;
    $('game-prev').disabled = i === 0;
    $('game-next').classList.remove('go');
    timer = setInterval(tick, 300);
    stopDemo();
    if (level.demo) demo.idle = setTimeout(playDemo, 700);
  }
  // the level card sits just under the toolbar, however many rows the toolbar takes
  function placeCard() {
    var bar = $('tools');
    $('game').style.top = (bar.hidden ? 10 : bar.offsetTop + bar.offsetHeight + 8) + 'px';
  }
  window.addEventListener('resize', function () { if (cur) placeCard(); });
  // A countdown without words: one brick for each thing still to find; a found one turns pale.
  function showCount(r) {
    var el = $('game-count'), key = r.total ? r.left + '/' + r.total : '';
    if (el.dataset.key === key) return;
    el.dataset.key = key; el.hidden = !r.total; el.textContent = '';
    for (var k = 0; k < (r.total || 0); k++) {
      var b = document.createElement('i');
      if (k >= r.left) b.className = 'found';
      el.appendChild(b);
    }
  }
  function tick() {
    if (!cur || cur.won) return;
    if (BB.carrying()) return;              // a block in the hand is not on the table: judge only once it is put down
    var r = cur.level.check();
    $('game-status').textContent = r.status || '';
    showCount(r);
    if (!r.done && cur.level.fail && cur.level.fail()) {     // a wrong move in a tutorial: say no and set the step up again
      BB.blip(200);
      startLevel(cur.game, cur.i);
      return;
    }
    if (!r.done) return;
    cur.won = true;
    clearInterval(timer);
    stopDemo();
    progress[cur.game.id] = Math.max(progress[cur.game.id] || 0, cur.i + 1);
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); } catch (e) {}
    $('game-next').classList.add('go');
    showWellDone();
    BB.blip(880); setTimeout(function () { BB.blip(1175); }, 140);
  }
  function stopGame() {
    clearInterval(timer);
    stopDemo();
    if (!cur) return;
    cur = null;
    if (window.BBFlat) BBFlat.close();
    $('game').hidden = true; $('game-nav').hidden = true;
    hideWellDone();
    document.body.classList.remove('noblocks');
    showTools(null);
    BB.gameMode(false);
  }
  function showPicker(tutorials) {
    stopGame();
    var cards = $('game-cards');
    cards.textContent = '';
    cards.className = 'three';
    // the title is laid in bricks like the logo: mostly red for Tutorials, mostly blue for Games
    $('picker-title').setAttribute('aria-label', tutorials ? 'Tutorials' : 'Games');
    $('picker-title').className = tutorials ? '' : 'games';
    $('picker-title').innerHTML = tutorials ? BBWords(['TUTORIALS'], [R, K, O, Y], 0.5, 11) : BBWords(['GAMES'], [B, K, GY, P, PK], 0.5, 23);
    GAMES.forEach(function (game) {
      if (!game.tutorial !== !tutorials) return;
      var b = document.createElement('button'), done = Math.min(progress[game.id] || 0, game.levels.length);
      b.innerHTML = '<b></b><span></span><small></small>';
      b.children[0].innerHTML = BBIcon(game.icon, 220, 110);
      b.children[1].textContent = game.name;
      b.children[2].textContent = done + '/' + game.levels.length + (done === game.levels.length ? ' ⭐' : '');
      b.addEventListener('click', function () {
        $('picker').hidden = true;
        BB.gameMode(true);
        startLevel(game, done < game.levels.length ? done : 0);
      });
      cards.appendChild(b);
    });
    $('start').hidden = true;
    $('picker').hidden = false;
  }
  $('go-build').addEventListener('click', function () { stopGame(); $('start').hidden = true; });
  $('go-games').addEventListener('click', function () { showPicker(false); });
  $('go-tutorial').addEventListener('click', function () { showPicker(true); });
  $('picker-back').addEventListener('click', function () { $('picker').hidden = true; $('start').hidden = false; });
  // Back: from a game or a tutorial to its list, from building to the start screen.
  $('home').addEventListener('click', function () {
    if (cur) showPicker(!!cur.game.tutorial); else { stopGame(); $('start').hidden = false; }
  });
  // the logo always goes home
  $('logo-home').addEventListener('click', function () { BB.blip(660); stopGame(); $('start').hidden = false; });
  $('game-again').addEventListener('click', function () { if (cur) startLevel(cur.game, cur.i); });
  $('game-prev').addEventListener('click', function () { if (cur && cur.i > 0) startLevel(cur.game, cur.i - 1); });
  $('game-next').addEventListener('click', function () {
    if (!cur) return;
    if (cur.i < cur.game.levels.length - 1) startLevel(cur.game, cur.i + 1);
    else showPicker(!!cur.game.tutorial);
  });
  $('game-clue').addEventListener('click', function () { if (cur && cur.level.clue && !cur.won) cur.level.clue(); });
  $('game-peek').addEventListener('click', function () { if (cur && cur.level.showPeek) cur.level.showPeek(); });
  if (/[?&]build\b/.test(location.search)) $('start').hidden = true;      // straight to building

  window.BBGames = {
    games: GAMES,
    start: function (id, i) { $('start').hidden = true; $('picker').hidden = true; BB.gameMode(true); startLevel(GAMES.filter(function (g) { return g.id === id; })[0], i); },
    speed: 1, stop: stopGame, tick: tick, answer: function () { return cur && cur.level.answer; },
    current: function () { return cur && { game: cur.game.id, level: cur.i, won: cur.won }; }
  };
})();
