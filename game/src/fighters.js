// fighters.js — the two handlers and every move they can throw.
// RAKA (crimson hawk kite, tall, wide-brim cap) vs SINTA (teal dragon kite,
// shorter, ponytail + sash). Same move list, different silhouette and colour,
// so the match-up is about range and wind, not hidden stats.
//
// Ranges, in pixels from the attacker's chest:
//   FIST ......... 58   fast, fastest recovery — the close-range tool
//   STRING SLASH . 150  mid range — and it CUTS the opponent's kite string
//   KITE DIVE .... 330  long range — the kite itself swoops down its string
//   SUPER "BADAI"  360  full GUST meter — storm dive, cuts through block
(function () {
  var GROUND_Y = 460;

  var MOVES = {
    fist:  { name: 'FIST',         range: 58,  startup: 6,  active: 4, recover: 10, damage: 5,  meter: 7,  hitstop: 4, push: 3,  cutsString: false, needsKite: false, sound: 'thud' },
    slash: { name: 'STRING SLASH', range: 150, startup: 12, active: 5, recover: 18, damage: 8,  meter: 9,  hitstop: 6, push: 6,  cutsString: true,  needsKite: false, sound: 'slash' },
    dive:  { name: 'KITE DIVE',    range: 330, startup: 24, active: 8, recover: 30, damage: 14, meter: 12, hitstop: 8, push: 10, cutsString: false, needsKite: true,  sound: 'whoosh' },
    super: { name: 'BADAI!',       range: 360, startup: 18, active: 10, recover: 34, damage: 22, meter: 0,  hitstop: 12, push: 16, cutsString: true,  needsKite: true,  sound: 'whoosh', unblockable: true, chip: 6 }
  };

  function makeFighter(cfg) {
    return {
      id: cfg.id, name: cfg.name, title: cfg.title,
      color: cfg.color, dark: cfg.dark, kiteColor: cfg.kiteColor,
      height: cfg.height, // handler height in px (silhouette difference)
      x: cfg.x, y: GROUND_Y, vx: 0, vy: 0,
      facing: cfg.facing, // +1 looks right, -1 looks left
      hp: 100, meter: 0, roundsWon: 0,
      state: 'idle', stateT: 0,
      move: null, moveT: 0, hasHit: false,
      blocking: false, stringCut: false, relaunchT: 0,
      airborne: false, ko: false, winPose: false,
      lastMove: null, // for training frame data: {name, startup, active, recover, advantage}
      hitFlash: 0, blockFlash: 0
    };
  }

  function startMove(f, key) {
    var m = MOVES[key];
    if (!m) return false;
    if (m.needsKite && f.stringCut) return false; // no kite, no dive
    if (key === 'super' && f.meter < 100) return false;
    if (key === 'super') f.meter = 0;
    f.move = key; f.moveT = 0; f.hasHit = false;
    f.state = 'attack'; f.stateT = 0;
    f.lastMove = { name: m.name, startup: m.startup, active: m.active, recover: m.recover, advantage: null };
    return true;
  }

  // Cut a fighter's string: the kite falls, they lose long range until RE-LAUNCH.
  function cutString(f) {
    if (f.stringCut) return false;
    f.stringCut = true;
    f.relaunchT = 0;
    return true;
  }

  // Re-launch: a visible wind-up (90 frames) the opponent can punish.
  function startRelaunch(f) {
    if (!f.stringCut || f.state === 'relaunch') return false;
    f.state = 'relaunch'; f.stateT = 0; f.relaunchT = 90;
    window.LDSound && window.LDSound.relaunch();
    return true;
  }

  window.LDFighters = {
    GROUND_Y: GROUND_Y,
    MOVES: MOVES,
    makeFighter: makeFighter,
    startMove: startMove,
    cutString: cutString,
    startRelaunch: startRelaunch,
    roster: function () {
      return [
        { id: 'raka', name: 'RAKA', title: 'Hawk of the Rooftop', color: '#e8442e', dark: '#8f1d10', kiteColor: '#ff5a3c', height: 92, x: 300, facing: 1 },
        { id: 'sinta', name: 'SINTA', title: 'Dragon of the Dusk', color: '#17b8a6', dark: '#0a6e63', kiteColor: '#2ee6cf', height: 78, x: 660, facing: -1 }
      ];
    }
  };
})();
