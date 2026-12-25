/* Blocks: the home-screen jingle (the last one in the list) and six more ideas. Each jingle is a short loop written as notes,
   so the app, the listening page (jingles/index.html) and the .wav files all come from this one list.
   A note is [name, beats]; '-' is a rest. `chords` gives, for each bar, the two soft notes played under it.
   In the first six nothing goes below about 390 Hz, because small tablet speakers lose lower notes. */
(function () {
  'use strict';
  var LIST = [
    { name: 'Brick Hop', bpm: 132, bar: 4, wave: 'triangle',
      lead: [['E5', .5], ['G5', .5], ['C6', 1], ['G5', .5], ['E5', .5], ['G5', 1],
             ['A5', .5], ['G5', .5], ['E5', 1], ['D5', .5], ['E5', .5], ['C5', 1],
             ['E5', .5], ['G5', .5], ['C6', 1], ['D6', .5], ['C6', .5], ['A5', 1],
             ['G5', .5], ['E5', .5], ['D5', .5], ['E5', .5], ['C5', 2]],
      chords: [['C5', 'G5'], ['A4', 'E5'], ['F5', 'A5'], ['G4', 'D5']] },
    { name: 'Stacking Up', bpm: 120, bar: 4, wave: 'triangle',
      lead: [['G5', 1], ['A5', 1], ['B5', 1], ['D6', 1],
             ['B5', .5], ['A5', .5], ['G5', 1], ['A5', 2],
             ['G5', 1], ['B5', 1], ['D6', 1], ['G6', 1],
             ['E6', .5], ['D6', .5], ['B5', 1], ['G5', 2]],
      chords: [['G4', 'D5'], ['D5', 'A5'], ['G4', 'D5'], ['C5', 'G5']] },
    { name: 'Tiny Robot', bpm: 140, bar: 4, wave: 'square',
      lead: [['A5', .5], ['A5', .5], ['C6', .5], ['A5', .5], ['E6', 1], ['-', 1],
             ['G5', .5], ['G5', .5], ['A5', .5], ['C6', .5], ['D6', 1], ['-', 1],
             ['A5', .5], ['C6', .5], ['D6', .5], ['E6', .5], ['G6', 1], ['E6', 1],
             ['D6', .5], ['C6', .5], ['A5', 1], ['A5', 1], ['-', 1]],
      chords: [['A4', 'E5'], ['G4', 'D5'], ['A4', 'E5'], ['A4', 'E5']] },
    { name: 'Sunny Build', bpm: 150, bar: 3, wave: 'triangle',           // a waltz
      lead: [['F5', 2], ['A5', 1], ['C6', 2], ['A5', 1], ['Bb5', 1], ['A5', 1], ['G5', 1], ['F5', 3],
             ['A5', 2], ['C6', 1], ['F6', 2], ['D6', 1], ['C6', 1], ['Bb5', 1], ['G5', 1], ['F5', 3]],
      chords: [['F5', 'A5'], ['F5', 'A5'], ['C5', 'G5'], ['F5', 'A5'], ['F5', 'A5'], ['Bb4', 'D5'], ['C5', 'G5'], ['F5', 'A5']] },
    { name: 'Click Clack', bpm: 126, bar: 4, wave: 'triangle',           // off-beat, like bricks snapping
      lead: [['D5', .75], ['F#5', .75], ['A5', .5], ['B5', 1], ['A5', 1],
             ['F#5', .75], ['A5', .75], ['B5', .5], ['D6', 2],
             ['E6', .75], ['D6', .75], ['B5', .5], ['A5', 1], ['F#5', 1],
             ['E5', .75], ['F#5', .75], ['A5', .5], ['D5', 2]],
      chords: [['D5', 'A5'], ['B4', 'F#5'], ['G4', 'D5'], ['A4', 'E5']] },
    { name: 'Dream Bricks', bpm: 92, bar: 4, wave: 'sine',               // slow and gentle
      lead: [['G5', 1.5], ['E5', .5], ['C6', 2],
             ['B5', 1.5], ['G5', .5], ['A5', 2],
             ['F5', 1], ['A5', 1], ['C6', 1], ['E6', 1],
             ['D6', 2], ['C6', 2]],
      chords: [['C5', 'G5'], ['G4', 'D5'], ['F5', 'A5'], ['G4', 'C5']] },
    { name: 'Tiny Robot Two', bpm: 120, bar: 4, wave: 'square', beats: 32,   // Todd's reworking of Tiny Robot (6_tiny_robot_two.mid): the one the app plays
      // written out note by note as [start beat, beats long, MIDI note number, loudness 1-127]
      lead: [[0, 0.46, 81, 96], [0.5, 0.46, 81, 96], [1, 0.46, 84, 96], [1.5, 0.46, 81, 96], [2, 0.921, 88, 96], [4, 0.46, 79, 96],
             [4.5, 0.46, 79, 96], [5, 0.46, 81, 96], [5.5, 0.46, 84, 96], [6, 0.921, 86, 96], [8, 0.46, 81, 96], [8.5, 0.46, 88, 96],
             [9, 0.46, 86, 96], [9.5, 0.46, 84, 96], [10, 1.004, 91, 96], [11, 1.004, 88, 96], [11.5, 0.46, 84, 96], [12, 0.46, 86, 96],
             [12.5, 0.46, 79, 96], [13, 0.46, 79, 96], [13.5, 0.421, 81, 96], [14, 0.921, 84, 96], [16, 0.46, 81, 96], [16.5, 0.46, 81, 96],
             [17, 0.46, 84, 96], [17.5, 0.46, 81, 96], [18, 0.921, 88, 96], [20, 0.46, 79, 96], [20.5, 0.46, 79, 96], [21, 0.46, 81, 96],
             [21.5, 0.46, 84, 96], [22, 0.921, 86, 96], [24, 0.46, 81, 96], [24.5, 0.46, 84, 96], [25, 0.46, 86, 96], [25.5, 0.46, 88, 96],
             [26, 0.921, 91, 96], [27, 1.004, 88, 96], [27.5, 0.46, 84, 96], [28, 0.46, 86, 96], [28.5, 0.46, 79, 96], [29, 0.921, 83, 96],
             [30, 0.921, 84, 96], [31.5, 0.46, 88, 96]],
      under: [[0, 0.6, 57, 64], [1, 0.6, 60, 48], [2, 0.6, 57, 48], [3, 0.6, 60, 48], [4, 0.6, 55, 64], [5, 0.6, 60, 48],
             [6, 0.6, 55, 48], [7, 0.6, 60, 48], [8, 0.6, 54, 64], [9, 0.6, 59, 48], [10, 0.6, 54, 48], [11, 0.6, 60, 48],
             [12, 0.6, 53, 64], [13, 0.6, 60, 58], [15, 0.6, 65, 74], [16, 0.6, 57, 64], [17, 0.6, 60, 48], [18, 0.6, 57, 48],
             [19, 0.6, 60, 48], [20, 0.6, 55, 64], [21, 0.6, 60, 48], [22, 0.6, 55, 48], [23, 0.6, 60, 48], [24, 0.6, 54, 64],
             [25, 0.6, 59, 48], [26, 0.6, 54, 48], [27, 0.6, 60, 48], [28, 0.6, 53, 64], [29, 0.6, 60, 58], [31, 0.6, 65, 74]] }
  ];
  var STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function freq(name) {
    var m = /^([A-G])([#b]?)(\d)$/.exec(name), n = STEP[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1);
    return 440 * Math.pow(2, (n - 69) / 12);
  }
  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  // One pass of a jingle as plain sound events: { t, dur (seconds), f (Hz), gain, wave }.
  function events(i) {
    var j = LIST[i], beat = 60 / j.bpm, t = 0, out = [];
    if (j.under) {                             // a tune written note by note; its low notes get a brighter wave so small speakers still carry them
      j.lead.forEach(function (n) { out.push({ t: n[0] * beat, dur: n[1] * beat, f: hz(n[2]), gain: (j.wave === 'square' ? 0.07 : 0.16) * n[3] / 96, wave: j.wave }); });
      j.under.forEach(function (n) { out.push({ t: n[0] * beat, dur: n[1] * beat, f: hz(n[2]), gain: 0.085 * n[3] / 64, wave: 'triangle' }); });
      return { list: out, length: j.beats * beat };
    }
    j.lead.forEach(function (n) {
      if (n[0] !== '-') out.push({ t: t, dur: n[1] * beat * 0.92, f: freq(n[0]), gain: j.wave === 'square' ? 0.07 : 0.16, wave: j.wave });
      t += n[1] * beat;
    });
    j.chords.forEach(function (c, bar) {
      for (var b = 0; b < j.bar; b++) out.push({ t: (bar * j.bar + b) * beat, dur: beat * 0.6, f: freq(c[b === 0 ? 0 : 1]), gain: b === 0 ? 0.07 : 0.045, wave: 'sine' });
    });
    return { list: out, length: t };
  }
  // Loop jingle i on an AudioContext until stop() is called. Notes are queued a little ahead of time.
  function start(ctx, i, volume) {
    var ev = events(i), out = ctx.createGain(), from = ctx.currentTime + 0.08, done = 0, on = true;
    out.gain.value = volume === undefined ? 1 : volume;
    out.connect(ctx.destination);
    function queue() {
      if (!on) return;
      while (from + done * ev.length < ctx.currentTime + 0.6) {
        var base = from + done * ev.length;
        ev.list.forEach(function (e) {
          var o = ctx.createOscillator(), g = ctx.createGain(), t = base + e.t;
          o.type = e.wave; o.frequency.value = e.f;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(e.gain, t + 0.015);
          g.gain.exponentialRampToValueAtTime(e.gain * 0.5, t + e.dur * 0.6);
          g.gain.exponentialRampToValueAtTime(0.0001, t + e.dur);
          o.connect(g); g.connect(out); o.start(t); o.stop(t + e.dur + 0.02);
        });
        done++;
      }
    }
    queue();
    var timer = setInterval(queue, 200);
    return {
      stop: function () {
        if (!on) return;
        on = false; clearInterval(timer);
        try { out.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08); } catch (e) {}
        setTimeout(function () { try { out.disconnect(); } catch (e) {} }, 700);
      }
    };
  }
  var api = { list: LIST, events: events, start: start, freq: freq, home: LIST.length - 1 };   // home: the tune the app plays
  if (typeof window !== 'undefined') window.BlocksJingle = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
