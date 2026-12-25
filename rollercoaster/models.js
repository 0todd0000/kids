// Ready-made coasters. Each node is [x, height, z] in meters, plus 'L' (lift to the next node) or 'O' (loop).
// Node 0 -> 1 is the station; the last node -> 0 is the brake run.
(function () {
  function nodes(list) { return list.map(function (a) { var n = { p: [a[0], a[1], a[2]] }; if (a[3] === 'L') n.lift = 1; if (a[3] === 'O') n.loop = a[4] || 7; return n; }); }
  function make(name, theme, color, train, list, extra, k) {
    if (k) list = list.map(function (a) { a = a.slice(); a[0] = Math.round(a[0] * k * 2) / 2; a[2] = Math.round(a[2] * k * 2) / 2; return a; });
    return function () { var d = { app: 'rollercoaster', v: 1, name: name, theme: theme, color: color, train: train, nodes: nodes(list) }; for (var k in extra || {}) d[k] = extra[k]; return d; };
  }
  window.RC_BLANK = make('My coaster', 'meadow', '#e03131', { cars: 4, color: '#1c7ed6' }, [
    [-14, 2, 22], [6, 2, 22], [26, 2, 20], [36, 2, 6], [28, 2, -8, 'L'], [-10, 14, -8], [-26, 13, 0], [-30, 5, 14]
  ]);
  window.RC_MODELS = [
    { name: 'First Hill', icon: '⛰️', design: make('First Hill', 'meadow', '#e03131', { cars: 4, color: '#1c7ed6' }, [
      [-20, 2, 26], [0, 2, 26], [22, 2, 26], [38, 2, 14], [38, 2, -8], [24, 2, -22, 'L'], [-20, 18, -22],
      [-36, 18, -14], [-42, 11, 2], [-34, 3, 14], [-16, 3, 8], [0, 7, 2], [16, 3, -2], [24, 3, -10], [14, 3.5, -14], [-8, 3, -6], [-30, 2.5, 4], [-46, 2, 16], [-38, 2, 26]
    ]) },
    { name: 'Figure Eight', icon: '♾️', design: make('Figure Eight', 'desert', '#7048e8', { cars: 5, color: '#f08c00' }, [
      [-12, 2, 34], [8, 2, 34], [28, 2, 32], [42, 2, 20], [42, 2, 4], [30, 2, -6, 'L'], [-10, 20, -26],
      [-28, 20, -32], [-42, 17, -24], [-44, 9, -8], [-34, 3, 6], [-14, 3, 4], [4, 7, -12], [22, 4, -28], [40, 4, -36], [54, 7, -26],
      [54, 9, -8], [50, 6, 10], [30, 9, 16], [8, 10, 12], [-12, 6, 16], [-36, 3, 22], [-46, 2.5, 32], [-36, 2, 38]
    ]) },
    { name: 'Loop the Loop', icon: '🔄', design: make('Loop the Loop', 'meadow', '#1c7ed6', { cars: 5, color: '#e03131' }, [
      [-16, 2, 30], [6, 2, 30], [28, 2, 30], [44, 2, 18], [44, 2, 0], [32, 2, -14, 'L'], [-22, 26, -14],
      [-40, 24.5, -6], [-46, 17, 8], [-36, 4, 14], [-10, 2, 10, 'O', 7], [20, 3, 6], [32, 6, -2], [22, 8, -8], [4, 6, -2], [-20, 4, -4], [-44, 3, -10],
      [-58, 3, -2], [-61, 3, 12, 'O', 5.5], [-57, 2.5, 25], [-44, 2, 30]
    ]) },
    { name: 'Sky Spiral', icon: '🌀', design: make('Sky Spiral', 'desert', '#0ca678', { cars: 4, color: '#e64980' }, [
      [-18, 2, 36], [2, 2, 36], [24, 2, 36], [40, 2, 26], [44, 2, 10, 'L'], [44, 30, -50],
      [34, 30, -62], [18, 28, -56], [10, 24, -40], [18, 21, -24], [34, 19, -22], [42, 17, -36], [34, 14.5, -50], [18, 12.5, -48], [12, 10.5, -34], [20, 8.5, -24], [32, 7, -28],
      [36, 5, -40], [24, 3.5, -52], [4, 3, -46], [-14, 6, -30], [-28, 3, -12], [-40, 5, 4], [-44, 3, 20], [-36, 2, 32]
    ]) },
    // After the real family coaster in Bracebridge, Ontario (about 407 m long, 20 m high, a little over 60 km/h), laid out
    // in the order seen from the front seat: out of the chalet and left onto the wheel lift, a left turn over the pond at
    // the top, a banked dive beside the lift, up and through the top floor of the chalet across the station, a right turn
    // down to the forest floor, a left turn, a tight rising right helix, a hop, a left turn up and a right turn down to the brakes.
    { name: 'Yeti', icon: '❄️', design: make('Yeti', 'forest', '#b9bcb2', { cars: 10, color: '#f8f9fa', mascot: 'yeti' }, [
      [-10, 2, 0], [8, 2, 0], [16, 2, -0.5], [22.5, 2, -5], [25, 2, -14, 'L'], [25, 20.4, -64],
      [23.5, 16.5, -70.5], [17, 11.5, -75.5], [9, 7.2, -72], [5.5, 4.6, -63], [9, 3.2, -54], [13.5, 1.8, -44],
      [12.5, 1.8, -30], [8, 4.6, -19], [4.5, 7.5, -8], [2.5, 7.5, 2], [-3.5, 6.5, 9.5], [-13, 4.6, 12.5], [-38, 3.6, 14],
      [-57, 3.8, 14], [-62.5, 3.8, 16.5], [-65, 4, 22],
      [-67, 5, 27.5], [-72.5, 6, 29.5], [-78, 7, 27.5], [-80, 7.5, 22], [-78, 8, 16.5], [-72.5, 8, 14.5],
      [-64, 7.5, 16], [-56, 5.5, 21], [-48, 4, 24], [-41, 6, 24.5], [-34, 4, 24],
      [-28.5, 5, 22], [-26.5, 7.8, 16.5], [-26.5, 8, 9], [-24.5, 5.5, 2], [-19.5, 2.5, 0]
    ], { river: { z: -88, w: 20 }, building: 1, lean: 3, liftV: 3.6 }, 1.034) }
  ];
})();
