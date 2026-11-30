// kites.js — where each kite flies, and what its string is doing.
// A kite hangs above its handler on a taut string. The string IS the range
// display: short and steep up close, long and low on a dive. When the string
// is cut the kite tumbles to the roof; on re-launch it climbs back up.
(function () {
  // Per-fighter kite state, keyed by fighter id.
  var kites = {};

  function init(fighters, t) {
    kites = {};
    fighters.forEach(function (f) {
      kites[f.id] = {
        x: f.x + f.facing * 40, y: 150, vx: 0, vy: 0,
        sway: Math.random() * 6.28, // phase, so the two kites never bob in sync
        fallY: 0, // >0 while the kite is falling after a cut
        diveT: 0, diveFromX: 0, diveFromY: 0, diveToX: 0, diveToY: 0
      };
    });
  }

  function kiteOf(f) { return kites[f.id]; }

  // Called when a dive starts: record the swoop from sky to target.
  function startDive(f, targetX, targetY) {
    var k = kiteOf(f);
    k.diveFromX = k.x; k.diveFromY = k.y;
    k.diveToX = targetX; k.diveToY = targetY;
    k.diveT = 1;
  }

  function update(fighters, t) {
    fighters.forEach(function (f) {
      var k = kiteOf(f);
      if (!k) return;
      k.sway += 0.03;
      var wind = window.LDWind.get();
      if (f.stringCut) {
        // Tumble down to the roof and lie there, string slack.
        if (k.fallY < 1) {
          k.vy += 0.5; k.y += k.vy; k.x += wind * 1.2 + (f.facing * 0.4);
          if (k.y >= 452) { k.y = 452; k.fallY = 1; k.vy = 0; }
        }
        return;
      }
      if (f.state === 'relaunch') {
        // Climbing back: rises as the wind-up progresses.
        var p = 1 - f.relaunchT / 90;
        k.y += ((150 + Math.sin(k.sway) * 8) - k.y) * 0.06;
        k.x += ((f.x + f.facing * 40 + wind * 30) - k.x) * 0.06;
        k.fallY = 0;
        return;
      }
      if (f.move === 'dive' || f.move === 'super') {
        // Swoop: during startup the kite rears back, during active it dives.
        var m = window.LDFighters.MOVES[f.move];
        if (f.moveT < m.startup) {
          var back = f.moveT / m.startup;
          k.x += ((f.x + f.facing * 40 - f.facing * 30 * back + wind * 20) - k.x) * 0.2;
          k.y += ((120 - back * 25) - k.y) * 0.2;
        } else {
          var a = Math.min(1, (f.moveT - m.startup) / m.active);
          k.x = k.diveFromX + (k.diveToX - k.diveFromX) * a;
          k.y = k.diveFromY + (k.diveToY - k.diveFromY) * a - Math.sin(a * Math.PI) * 26;
        }
        return;
      }
      // Idle hover: above the handler, drifting with the wind, bobbing.
      var hx = f.x + f.facing * 40 + wind * 34 + Math.sin(k.sway) * 7;
      var hy = 148 + Math.sin(k.sway * 1.3) * 9 - (f.airborne ? 30 : 0);
      k.x += (hx - k.x) * 0.12;
      k.y += (hy - k.y) * 0.12;
    });
  }

  // String path from the handler's hand to the kite: a slight sag curve.
  // Returns points so render.js can stroke it, and its mid point for sparks.
  function stringPath(f) {
    var k = kiteOf(f);
    var hx = f.x + f.facing * 14, hy = f.y - f.height + 26;
    var mx = (hx + k.x) / 2 + window.LDWind.get() * 14;
    var my = (hy + k.y) / 2 + (f.stringCut ? 26 : 6);
    return { hand: { x: hx, y: hy }, mid: { x: mx, y: my }, kite: { x: k.x, y: k.y }, slack: f.stringCut };
  }

  window.LDKites = { init: init, kiteOf: kiteOf, startDive: startDive, update: update, stringPath: stringPath };
})();
