// input.js — one keyboard, two fighters. P1 left hand, P2 right hand.
// Also tracks "pressed this frame" edges so attacks fire exactly when meant.
(function () {
  var down = {};
  var pressed = {}; // keys pressed since last frame consumption

  var P1 = { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS', fist: 'KeyF', kite: 'KeyG' };
  var P2 = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', fist: 'Comma', kite: 'Period' };

  window.addEventListener('keydown', function (e) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].indexOf(e.code) >= 0) e.preventDefault();
    if (!down[e.code]) pressed[e.code] = true;
    down[e.code] = true;
    window.LDSound && window.LDSound.unlock();
  });
  window.addEventListener('keyup', function (e) { down[e.code] = false; });

  function pad(map) {
    var back = map.left; // holding away from the opponent = block; resolved by game.js with facing
    return {
      left: !!down[map.left], right: !!down[map.right],
      up: !!down[map.up], down: !!down[map.down],
      fist: !!pressed[map.fist], kite: !!pressed[map.kite],
      fistHeld: !!down[map.fist], kiteHeld: !!down[map.kite],
      backKey: back
    };
  }

  window.LDInput = {
    read: function () { return { p1: pad(P1), p2: pad(P2) }; },
    endFrame: function () { pressed = {}; },
    // UI keys (checked as edges too)
    wasPressed: function (code) { return !!pressed[code]; },
    isDown: function (code) { return !!down[code]; },
    P1: P1, P2: P2
  };
})();
