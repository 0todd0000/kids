/* Blocks: the home screen's moving background and its jingle. Blocks, characters and small models
   move behind the buttons as pale pictures (drawn once each, then moved by the browser): some
   just float, others drive off, walk up to the camera, hop or dance. A
   short tune loops while the home screen is showing. */
(function () {
  'use strict';
  var BB = window.BB, start = document.getElementById('start'), bg = document.getElementById('home-bg');
  var COLORS = ['#e3352f', '#f58a1f', '#f7cf2d', '#9bcb3c', '#2e9e4f', '#4db8e8', '#2166c9', '#8c55c9', '#f08bb8'];
  var BRICKS = ['b22', 'b24', 'b12', 'b14', 'b26', 'p24', 'p22', 'b11'];
  var PEOPLE = ['c_leo', 'c_kai', 'c_sam', 'c_ben', 'c_omar', 'c_mia', 'c_zoe', 'c_yuki', 'c_ana', 'c_lily'];
  var MODELS = ['Basic car', 'Dog', 'House', 'Tree', 'Helicopter', 'Bus', 'Propeller plane', 'Bird', 'Pickup truck',
                'Robot (simple)', 'Sailboat (simple)', 'Spaceship (simple)', 'Dragon (simple)', 'Basic motorcycle'];
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  // ---------- the drifting pictures ----------
  // Each picture crosses the screen on its own slow path and starts again with a new subject.
  var pics = [], built = false, forced = null;      // forced: a test asks for one motion by name
  function subject(kind) {
    try {
      if (kind === 'model') {
        var name = pick(MODELS), m = BB.models().filter(function (q) { return q.name === name; })[0];
        return m ? BB.picture(m.blocks) : '';
      }
      if (kind === 'person') { var who = pick(PEOPLE); return BB.TYPE[who] ? BB.thumbnail(who, pick(COLORS)) : ''; }
      var t = pick(BRICKS);
      return BB.TYPE[t] ? BB.thumbnail(t, pick(COLORS)) : '';
    } catch (e) { return ''; }
  }
  var CARS = ['Basic car', 'Bus', 'Pickup truck', 'Basic motorcycle'];
  // What a picture does this time round. About four in ten simply float; the others act:
  // a car cruises, then speeds off and turns away; a character walks up close to the camera;
  // a brick dances; two characters dance together; an animal or robot hops across.
  function chooseAct(kind) {
    if (Math.random() < 0.33) return 'float';
    if (Math.random() < 0.25) {                // the acts that belong to one kind of picture
      if (kind === 'brick') return 'dance';
      if (kind === 'person') return Math.random() < 0.5 ? 'approach' : 'pair';
      return Math.random() < 0.55 ? 'zoom' : 'hop';
    }
    return pick(Object.keys(MOTIONS));         // the motions anything can do
  }
  function modelPicture(names) {
    var name = pick(names), m = BB.models().filter(function (q) { return q.name === name; })[0];
    try { return m ? BB.picture(m.blocks) : ''; } catch (e) { return ''; }
  }
  // sx squeezes the picture sideways; swinging it between 1 and -1 reads as turning on the spot
  function tf(x, y, scale, turn, sx) {
    var k = scale === undefined ? 1 : scale;
    return 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + (turn || 0).toFixed(1) + 'deg) scale(' + ((sx === undefined ? 1 : sx) * k).toFixed(3) + ',' + k.toFixed(3) + ')';
  }
  // one keyframe: where, and optionally s (size), r (turn), sx, at (0..1), ease, op (opacity)
  function F(x, y, o) {
    o = o || {};
    var k = { transform: tf(x, y, o.s, o.r, o.sx) };
    if (o.at !== undefined) k.offset = o.at;
    if (o.ease) k.easing = o.ease;
    if (o.op !== undefined) k.opacity = o.op;
    return k;
  }
  // a path worked out point by point: fn(u), u from 0 to 1, gives { x, y, s, r, sx, op }
  function sample(n, fn) {
    var out = [];
    for (var i = 0; i <= n; i++) { var q = fn(i / n); q.at = i / n; out.push(F(q.x, q.y, q)); }
    return out;
  }
  var TAU = Math.PI * 2;
  function fade(u) { return Math.min(1, u * 10, (1 - u) * 10); }
  // A floater never keeps to one straight line: its way bends (one bow or an S), or turns sharply once, or both.
  function floatPath(x0, y0, x1, y1, turn) {
    var N = 40, dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / L, ny = dx / L;
    var how = pick(['curve', 'kink', 'both']), side = Math.random() < 0.5 ? 1 : -1;
    var bow = how === 'kink' ? 0 : side * rnd(0.07, 0.14) * L, waves = Math.random() < 0.5 ? 1 : 2;
    var ku = Math.round(rnd(0.3, 0.7) * N) / N, kink = how === 'curve' ? 0 : (Math.random() < 0.5 ? 1 : -1) * rnd(0.14, 0.26) * L;
    return sample(N, function (u) {
      var off = bow * Math.sin(Math.PI * waves * u) + kink * (u < ku ? u / ku : (1 - u) / (1 - ku));
      return { x: x0 + dx * u + nx * off, y: y0 + dy * u + ny * off, r: turn * u };
    });
  }
  // a skating jump: glide in on a curve, lean back, leap and turn `turns` times in the air, land on a lean, glide out
  function jump(c, turns) {
    var a = 0.42, b = 0.58, high = c.h * (0.16 + 0.05 * turns);
    return { t: 9, f: sample(110, function (u) {
      var x = c.xa + (c.xb - c.xa) * u, y = c.y + 30 * Math.sin(TAU * u), q = { x: x, y: y, r: 0, sx: 1 };
      if (u > a - 0.08 && u <= a) q.r = -10 * c.dir * (u - a + 0.08) / 0.08;
      if (u > a && u < b) { var p = (u - a) / (b - a); q.y = y - high * 4 * p * (1 - p); q.sx = Math.cos(TAU * turns * p); }
      if (u >= b && u < b + 0.1) q.r = 12 * c.dir * (1 - (u - b) / 0.1);
      return q;
    }) };
  }
  // c = { w, h, S (picture width), xa (off-screen start), xb (off-screen end), y, dir (1 = left to right) }
  var MOTIONS = {
    rush: function (c) {                       // rush in, stop dead, wait, rush out
      var xs = c.w * rnd(0.3, 0.6) - c.S / 2;
      return { t: 7, f: [F(c.xa, c.y, { at: 0, ease: 'cubic-bezier(.1,.7,.2,1)' }), F(xs + 18 * c.dir, c.y, { at: 0.16, r: 10 * c.dir }), F(xs, c.y, { at: 0.22, r: -6 * c.dir }),
        F(xs, c.y, { at: 0.27 }), F(xs, c.y, { at: 0.72 }), F(xs - 16 * c.dir, c.y, { at: 0.77, r: -12 * c.dir, ease: 'cubic-bezier(.6,0,1,.4)' }), F(c.xb, c.y, { at: 1, r: 8 * c.dir })] };
    },
    peekTop: function (c) {                    // hangs down from the top edge for a look
      var x = rnd(0.1, 0.8) * c.w, out = -c.S * 0.95, in_ = -c.S * 0.38;
      return { t: 8, f: [F(x, out, { at: 0, r: 180, ease: 'ease-out' }), F(x, in_, { at: 0.2, r: 180 }), F(x, in_, { at: 0.38, r: 170 }), F(x, in_, { at: 0.52, r: 190 }),
        F(x, in_, { at: 0.66, r: 180, ease: 'ease-in' }), F(x, out, { at: 0.82, r: 180 }), F(x, out, { at: 1, r: 180 })] };
    },
    peekSide: function (c) {                   // leans in from the left or right edge
      var out = c.dir > 0 ? -c.S : c.w, in_ = c.dir > 0 ? -c.S * 0.45 : c.w - c.S * 0.55, y = rnd(0.1, 0.7) * c.h;
      return { t: 8, f: [F(out, y, { at: 0, ease: 'ease-out' }), F(in_, y, { at: 0.2, r: 22 * c.dir }), F(in_, y, { at: 0.4, r: 12 * c.dir }), F(in_, y, { at: 0.55, r: 26 * c.dir }),
        F(in_, y, { at: 0.68, r: 22 * c.dir, ease: 'ease-in' }), F(out, y, { at: 0.84 }), F(out, y, { at: 1 })] };
    },
    peekBottom: function (c) {                 // pops up from below, looks about, drops
      var x = rnd(0.1, 0.8) * c.w, in_ = c.h - c.S * 0.5;
      return { t: 7, f: [F(x, c.h, { at: 0, ease: 'cubic-bezier(.2,1.6,.4,1)' }), F(x, in_, { at: 0.18 }), F(x, in_, { at: 0.36, r: -12 }), F(x, in_, { at: 0.52, r: 12 }),
        F(x, in_, { at: 0.66, r: 0, ease: 'ease-in' }), F(x, c.h + 10, { at: 0.8 }), F(x, c.h + 10, { at: 1 })] };
    },
    spin: function (c) { return { t: 12, f: [F(c.xa, c.y, { r: 0 }), F(c.xb, c.y + rnd(-60, 60), { r: 1080 * c.dir })] }; },      // cartwheels across
    coin: function (c) {                       // turns on the spot like a coin while drifting
      return { t: 18, f: sample(120, function (u) { return { x: c.xa + (c.xb - c.xa) * u, y: c.y, sx: Math.cos(TAU * 9 * u) }; }) };
    },
    tornado: function (c) {                    // whirls up in a widening funnel
      var cx = rnd(0.25, 0.75) * c.w - c.S / 2;
      return { t: 9, f: sample(120, function (u) {
        var a = TAU * 6 * u, rad = 30 + u * c.w * 0.24;
        return { x: cx + rad * Math.cos(a), y: c.h * 0.9 - u * (c.h * 0.9 + c.S), r: 2880 * u, s: 0.6 + 0.6 * u };
      }) };
    },
    doubleJump: function (c) { return jump(c, 2); },
    tripleJump: function (c) { return jump(c, 3); },
    skateSpin: function (c) {                  // glide to a spot, spin faster and faster, pulled in tight, then glide away
      var xs = c.w * rnd(0.3, 0.6) - c.S / 2;
      return { t: 11, f: sample(140, function (u) {
        if (u < 0.28) { var e = u / 0.28; e = 1 - (1 - e) * (1 - e); return { x: c.xa + (xs - c.xa) * e, y: c.y, r: 8 * c.dir * (1 - e) }; }
        if (u < 0.74) { var p = (u - 0.28) / 0.46; return { x: xs, y: c.y - 18 * p, sx: Math.cos(TAU * (2 * p + 9 * p * p)) * (1 - 0.35 * p) }; }
        var o = (u - 0.74) / 0.26;
        return { x: xs + (c.xb - xs) * o * o, y: c.y - 18 * (1 - o), r: 10 * c.dir * o };
      }) };
    },
    figureEight: function (c) {                // traces a big figure of eight round the middle
      return { t: 16, f: sample(90, function (u) {
        var a = TAU * u;
        return { x: c.w / 2 - c.S / 2 + c.w * 0.36 * Math.sin(a), y: c.h * 0.5 - c.S * 0.4 + c.h * 0.22 * Math.sin(2 * a), r: 14 * Math.cos(a), op: fade(u) };
      }) };
    },
    zigzag: function (c) {
      var f = [], n = 7;
      for (var i = 0; i <= n; i++) f.push(F(c.xa + (c.xb - c.xa) * i / n, c.h * (0.45 + (i % 2 ? 0.2 : -0.2)), { at: i / n, r: (i % 2 ? 16 : -16) * c.dir, ease: 'ease-in-out' }));
      return { t: 11, f: f };
    },
    bounce: function (c) {                     // bounces across like a ball
      var floor = rnd(0.6, 0.82) * c.h;
      return { t: 9, f: sample(100, function (u) {
        var p = (u * 5) % 1, lift = 4 * p * (1 - p);
        return { x: c.xa + (c.xb - c.xa) * u, y: floor - lift * c.h * 0.36, s: 1, sx: 1 + 0.12 * (1 - lift) };
      }) };
    },
    drop: function (c) {                       // falls in, bounces twice, walks off
      var x = rnd(0.15, 0.75) * c.w, fl = rnd(0.55, 0.78) * c.h;
      return { t: 10, f: [F(x, -c.S, { at: 0, ease: 'cubic-bezier(.5,0,1,.6)' }), F(x, fl, { at: 0.2, ease: 'ease-out' }), F(x, fl - c.h * 0.25, { at: 0.32, ease: 'ease-in' }),
        F(x, fl, { at: 0.44, ease: 'ease-out' }), F(x, fl - c.h * 0.1, { at: 0.5, ease: 'ease-in' }), F(x, fl, { at: 0.56 }), F(x, fl, { at: 0.66, ease: 'ease-in' }), F(c.xb, fl, { at: 1 })] };
    },
    pendulum: function (c) {                   // swings from the top like a weight on a string
      var cx = rnd(0.25, 0.75) * c.w - c.S / 2, len = c.h * 0.45;
      return { t: 10, f: sample(100, function (u) {
        var env = fade(u * 0.5 + (u > 0.5 ? 0.5 : 0)) , ang = 0.9 * Math.sin(TAU * 3 * u) * Math.min(1, u * 5, (1 - u) * 5), up = 1 - Math.min(1, u * 6, (1 - u) * 6);
        return { x: cx + len * Math.sin(ang), y: -c.S * 0.3 + len * Math.cos(ang) - up * len * 1.4, r: -ang * 57 };
      }) };
    },
    orbit: function (c) {                      // one big lap round the screen
      var a0 = rnd(0, TAU);
      return { t: 17, f: sample(90, function (u) {
        var a = a0 + TAU * u * c.dir;
        return { x: c.w / 2 - c.S / 2 + c.w * 0.44 * Math.cos(a), y: c.h / 2 - c.S * 0.4 + c.h * 0.4 * Math.sin(a), s: 0.85 + 0.3 * Math.sin(a), op: fade(u) };
      }) };
    },
    boomerang: function (c) {                  // flies out spinning, curves round, comes back
      return { t: 9, f: sample(100, function (u) {
        return { x: c.xa + c.w * 0.8 * c.dir * Math.sin(Math.PI * u), y: c.y - c.h * 0.2 * Math.sin(TAU * u), r: 1440 * u * c.dir };
      }) };
    },
    loop: function (c) {                       // flies across and loops the loop in the middle
      var xm = c.w / 2 - c.S / 2, y0 = rnd(0.5, 0.78) * c.h, R = c.h * 0.17;
      return { t: 9, f: sample(120, function (u) {
        if (u < 0.4) return { x: c.xa + (xm - c.xa) * u / 0.4, y: y0 };
        if (u > 0.6) return { x: xm + (c.xb - xm) * (u - 0.6) / 0.4, y: y0 };
        var a = TAU * (u - 0.4) / 0.2;
        return { x: xm + R * Math.sin(a) * c.dir, y: y0 - R * (1 - Math.cos(a)), r: -360 * (u - 0.4) / 0.2 * c.dir };
      }) };
    },
    pop: function (c) {                        // pops into being, wobbles like jelly, pops away
      var x = rnd(0.1, 0.8) * c.w, y = rnd(0.1, 0.7) * c.h;
      return { t: 6, f: [F(x, y, { at: 0, s: 0.01, ease: 'cubic-bezier(.2,1.8,.4,1)' }), F(x, y, { at: 0.15, s: 1 }), F(x, y, { at: 0.3, s: 1, r: -12 }), F(x, y, { at: 0.42, s: 1, r: 12 }),
        F(x, y, { at: 0.54, s: 1, r: -8 }), F(x, y, { at: 0.64, s: 1, r: 0 }), F(x, y, { at: 0.8, s: 1.2, ease: 'ease-in' }), F(x, y, { at: 0.9, s: 0.01 }), F(x, y, { at: 1, s: 0.01 })] };
    },
    wave: function (c) {                       // rides up and down like a boat on waves
      return { t: 13, f: sample(90, function (u) { return { x: c.xa + (c.xb - c.xa) * u, y: c.y + c.h * 0.11 * Math.sin(TAU * 3 * u), r: 18 * Math.cos(TAU * 3 * u) * c.dir }; }) };
    },
    rocket: function (c) {                     // rises into view, shakes, then shoots up and away
      var x = rnd(0.1, 0.8) * c.w, fl = c.h - c.S * 0.9, f = [F(x, c.h + 10, { at: 0, ease: 'ease-out' }), F(x, fl, { at: 0.15 })];
      for (var i = 0; i < 6; i++) f.push(F(x + (i % 2 ? 5 : -5), fl, { at: 0.3 + i * 0.04, ease: i === 5 ? 'cubic-bezier(.7,0,1,.5)' : 'linear' }));
      f.push(F(x, -c.S * 1.6, { at: 0.8, s: 0.5 }), F(x, -c.S * 1.6, { at: 1, s: 0.5 }));
      return { t: 8, f: f };
    },
    backflip: function (c) {                   // strolls in, flips head over heels, strolls on
      return { t: 10, f: sample(110, function (u) {
        var q = { x: c.xa + (c.xb - c.xa) * u, y: c.y, r: 0 };
        if (u > 0.4 && u < 0.6) { var p = (u - 0.4) / 0.2; q.y = c.y - c.h * 0.2 * 4 * p * (1 - p); q.r = -360 * p * c.dir; }
        return q;
      }) };
    }
  };
  function launch(p, first) {
    var kind = p.kind, w = window.innerWidth, h = window.innerHeight, act = forced || chooseAct(kind);
    var src = act === 'zoom' ? modelPicture(CARS) : act === 'hop' ? modelPicture(MODELS.filter(function (n) { return CARS.indexOf(n) < 0; })) : subject(kind);
    if (!src) { setTimeout(function () { if (!start.hidden) launch(p); else p.waiting = true; }, 3000); return; }
    var size = kind === 'model' ? rnd(190, 300) : kind === 'person' ? rnd(120, 170) : rnd(90, 150);
    var img = p.img, img2 = p.img2, fromLeft = Math.random() < 0.5, dir = fromLeft ? 1 : -1, frames, secs;
    img.src = src; img.style.width = img2.style.width = size + 'px';
    img.className = kind; img2.hidden = true;
    img.style.setProperty('--flip', (kind === 'person' ? fromLeft : !fromLeft) ? 1 : -1);
    var xa = fromLeft ? -size - 30 : w + 30, xb = fromLeft ? w + 30 : -size - 30, y = rnd(0.04, 0.78) * h;
    if (MOTIONS[act]) {
      var made = MOTIONS[act]({ w: w, h: h, S: size, xa: xa, xb: xb, y: rnd(0.2, 0.7) * h, dir: dir });
      frames = made.f; secs = made.t;
      img.className = kind + ' still';
    } else if (act === 'zoom') {                      // cruise in, hesitate, then speed off and turn away into the distance
      var stopX = w * rnd(0.3, 0.6) - size / 2;
      y = rnd(0.45, 0.8) * h; secs = rnd(10, 14);
      frames = [
        { transform: tf(xa, y, 1, 0), offset: 0 },
        { transform: tf(stopX, y, 1, 0), offset: 0.58, easing: 'ease-in-out' },
        { transform: tf(stopX - 6 * dir, y, 1, -3 * dir), offset: 0.68, easing: 'cubic-bezier(.7,0,1,.6)' },
        { transform: tf(xb, y - h * 0.5, 0.3, -28 * dir), offset: 1 }
      ];
      img.className = 'model still';
    } else if (act === 'approach') {           // a small figure far away walks right up to the camera and past it
      var cx = rnd(0.25, 0.75) * w - size / 2;
      secs = rnd(13, 18);
      frames = [
        { transform: tf(cx, h * 0.3, 0.25), opacity: 0, offset: 0 },
        { transform: tf(cx + 10 * dir, h * 0.32, 0.4), opacity: 1, offset: 0.12 },
        { transform: tf(cx + 60 * dir, h * 0.5, 2.4), opacity: 1, offset: 0.8, easing: 'ease-in' },
        { transform: tf(cx + 90 * dir, h * 1.25, 3.4), opacity: 1, offset: 1 }
      ];
      img.style.setProperty('--flip', 1);
    } else if (act === 'dance' || act === 'pair') {      // dancers shuffle slowly across, on the spot most of the time
      secs = rnd(24, 34);
      frames = [{ transform: tf(xa, y) }, { transform: tf(xb, y + rnd(-40, 40)) }];
      if (act === 'pair') {
        if (fromLeft) frames[0].transform = tf(xa - size, y);
        img2.src = subject('person') || src; img2.hidden = false;
        img.className = 'dance-a'; img2.className = 'dance-b';
      } else img.className = 'dance';
    } else if (act === 'hop') {
      secs = rnd(18, 28);
      frames = [{ transform: tf(xa, y) }, { transform: tf(xb, y + rnd(-50, 50)) }];
      img.className = 'hop';
    } else if (kind === 'brick') {             // floating: bricks rise or sink, turning slowly
      var up = Math.random() < 0.5, x0 = rnd(0, w - size);
      secs = rnd(22, 38) / 1.5;
      frames = floatPath(x0, up ? h + 20 : -size * 0.9, x0 + rnd(-140, 140), up ? -size * 0.9 : h + 20, rnd(-200, 200));
    } else {                                   // floating: characters and models drift across
      secs = (kind === 'person' ? rnd(26, 40) : rnd(30, 52)) / 1.5;
      frames = floatPath(xa, y, xb, y + rnd(-70, 70), 0);
    }
    p.act = act;
    var lead = first && act === 'float' ? rnd(0, 0.85) : 0;       // at the start the screen is already populated
    if (p.anim) p.anim.cancel();
    p.anim = p.holder.animate(frames, { duration: secs * 1000, iterations: 1, fill: 'both' });
    p.anim.currentTime = lead * secs * 1000;
    p.anim.onfinish = function () { if (!start.hidden) launch(p); else p.waiting = true; };
  }
  function build() {
    if (built || !bg || !bg.animate) return;
    built = true;
    var kinds = ['model', 'brick', 'person', 'brick', 'model', 'person', 'brick', 'model', 'brick', 'person', 'brick', 'model'];
    kinds.forEach(function (kind, i) {
      var holder = document.createElement('div'), img = document.createElement('img'), img2 = document.createElement('img');
      img.alt = img2.alt = ''; img2.hidden = true; holder.appendChild(img); holder.appendChild(img2); bg.appendChild(holder);
      var p = { kind: kind, holder: holder, img: img, img2: img2, anim: null, waiting: false, act: '' };
      pics.push(p);
      setTimeout(function () { launch(p, true); }, 60 + i * 90);       // one picture at a time, so the page stays quick
    });
  }

  // ---------- the jingle ----------
  var KEY = 'block_builder_jingle', musicOn = true, ctx = null, tune = null, toggle = document.getElementById('jingle-toggle'), picker = document.getElementById('picker');
  try { musicOn = localStorage.getItem(KEY) !== '0'; } catch (e) {}
  function showToggle() { toggle.classList.toggle('off', !musicOn); }
  function music() {
    var want = musicOn && (!start.hidden || (picker && !picker.hidden)) && !document.hidden && !!ctx && ctx.state === 'running';   // home screen and the Tutorials and Games menus
    if (want && !tune) tune = window.BlocksJingle.start(ctx, window.BlocksJingle.home, 0.55);
    if (!want && tune) { tune.stop(); tune = null; }
  }
  // Most browsers allow sound only after a touch or a key press. The tune is asked for as soon as the page opens,
  // which works where the browser permits it; otherwise it begins with the first tap or key anywhere.
  function wake() {
    if (!window.BlocksJingle) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') { var p = ctx.resume(); if (p && p.then) p.then(music, function () {}); }
    } catch (e) { return; }
    music();
  }
  ['pointerdown', 'touchend', 'keydown'].forEach(function (name) { document.addEventListener(name, wake, true); });
  toggle.addEventListener('click', function () {
    musicOn = !musicOn;
    try { localStorage.setItem(KEY, musicOn ? '1' : '0'); } catch (e) {}
    showToggle(); wake(); music();
  });
  showToggle();

  // The home screen comes and goes by its `hidden` attribute: follow that.
  function sync() {
    if (!start.hidden) {
      build();
      pics.forEach(function (p) { if (p.waiting) { p.waiting = false; launch(p); } });
    }
    setTimeout(music, 0);
  }
  new MutationObserver(sync).observe(start, { attributes: true, attributeFilter: ['hidden'] });
  if (picker) new MutationObserver(sync).observe(picker, { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('visibilitychange', music);
  sync();
  wake();
  window.BBHome = { motions: function () { return Object.keys(MOTIONS); }, force: function (name) { pics.forEach(function (p) { forced = name; launch(p); }); forced = null; }, pictures: function () { return pics.length; }, acts: function () { return pics.map(function (p) { return p.act; }); }, playing: function () { return !!tune && !!ctx && ctx.state === 'running'; }, musicOn: function () { return musicOn; } };
})();
