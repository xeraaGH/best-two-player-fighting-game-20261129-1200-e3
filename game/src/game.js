// game.js — the match itself: states, combat resolution, rounds, wind, meter,
// string-cut / re-launch, hitstop, training dummy, and staged screenshot scenes.
(function () {
  var R = window.LDRender, F = window.LDFighters, K = window.LDKites, W = window.LDWind;
  var GY = F.GROUND_Y;

  var G = null; // the whole match state

  function newMatch(mode) {
    var roster = F.roster();
    var f1 = F.makeFighter(roster[0]);
    var f2 = F.makeFighter(roster[1]);
    G = {
      mode: mode || 'versus', // 'versus' | 'training'
      screen: 'title', // title | fight | roundEnd | matchEnd
      fighters: [f1, f2],
      round: 1, timer: 60 * 60, // 60 seconds at 60fps
      t: 0, hitstop: 0, shake: 0,
      sparks: [], popups: [],
      banner: null, bannerT: 0,
      dummyMode: 0, // training: 0 stand, 1 block, 2 walk
      showMoves: false,
      frameLog: [], // training: recent frame-data lines
      winner: null, shot: null
    };
    K.init(G.fighters, 0);
    W.reroll(1);
    return G;
  }

  function startRound() {
    var f1 = G.fighters[0], f2 = G.fighters[1];
    [f1, f2].forEach(function (f, i) {
      f.hp = 100; f.meter = Math.max(0, f.meter - 30); // keep some meter between rounds
      f.x = i === 0 ? 300 : 660; f.y = GY; f.vx = 0; f.vy = 0;
      f.facing = i === 0 ? 1 : -1;
      f.state = 'idle'; f.stateT = 0; f.move = null; f.stringCut = false;
      f.ko = false; f.winPose = false; f.blocking = false; f.airborne = false;
    });
    G.timer = 60 * 60;
    G.screen = 'fight';
    W.reroll(G.round);
    showBanner('ROUND ' + G.round, W.label() + '  —  read the wind!', 90);
    window.LDSound.round();
    K.init(G.fighters, G.t);
  }

  function showBanner(text, sub, frames) {
    G.banner = { text: text, sub: sub || '', color: '#ffd23e' };
    G.bannerT = frames || 70;
  }

  function spawnSparks(x, y, colors, n, kind) {
    for (var i = 0; i < (n || 10); i++) {
      var a = Math.random() * 6.28, sp = 1 + Math.random() * 4;
      G.sparks.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
        life: 14 + Math.random() * 10, max: 24,
        size: 4 + Math.random() * 8, rot: Math.random() * 6.28,
        color: colors[i % colors.length], kind: kind || (i % 3 === 0 ? 'glint' : 'shard')
      });
    }
  }

  function addPopup(x, y, text, color) {
    G.popups.push({ x: x, y: y, text: text, color: color, life: 50 });
  }

  // ---- combat: one attack landing ----
  function resolveHit(att, def) {
    var m = F.MOVES[att.move];
    if (!m || att.hasHit) return;
    var dist = Math.abs(def.x - att.x);
    var facingRight = def.x > att.x;
    var inFront = (att.facing === 1) === facingRight;
    var range = m.range;
    if (att.move === 'dive' || att.move === 'super') {
      var bonus = W.diveBonus(att.facing);
      range += bonus.range;
    }
    // Kite dives also need the kite to actually be near the defender.
    if ((att.move === 'dive' || att.move === 'super') && Math.abs(K.kiteOf(att).x - def.x) > 70) return;
    if (!inFront || dist > range) return;
    att.hasHit = true;
    var dmg = m.damage;
    if (att.move === 'dive' || att.move === 'super') dmg += W.diveBonus(att.facing).damage;
    var blocked = def.blocking && !m.unblockable;
    if (blocked) {
      def.hp = Math.max(0, def.hp - 1);
      def.state = 'blockstun'; def.stateT = 0;
      def.blockFlash = 8;
      G.hitstop = 3; G.shake = 3;
      spawnSparks(def.x - def.facing * 16, def.y - 60, ['#fff6c8', '#ffd23e'], 6, 'glint');
      window.LDSound.block();
      addPopup(def.x, def.y - 120, 'BLOCK', '#ffe9a8');
      if (def.lastMove) def.lastMove.advantage = null;
    } else {
      if (m.unblockable) {
        def.hp = Math.max(0, def.hp - m.chip); // chip through the guard
        addPopup(def.x, def.y - 120, 'CHIP ' + m.chip, '#ff9d8a');
      }
      def.hp = Math.max(0, def.hp - dmg);
      def.state = 'hitstun'; def.stateT = 0;
      def.hitFlash = 8;
      def.vx = att.facing * m.push;
      G.hitstop = m.hitstop; G.shake = m.hitstop;
      att.meter = Math.min(100, att.meter + m.meter);
      def.meter = Math.min(100, def.meter + 4);
      var hx = def.x - def.facing * 10, hy = def.y - 62;
      spawnSparks(hx, hy, [att.kiteColor, '#ffd23e', '#ffffff'], 12);
      spawnSparks(hx, hy, ['#fff6c8'], 4, 'glint');
      window.LDSound[m.sound]();
      window.LDSound.snap();
      addPopup(def.x, def.y - 130, m.name + '  -' + dmg, '#ffd23e');
      if (att.lastMove) att.lastMove.advantage = '+' + Math.max(1, Math.round(m.recover / 6));
      // STRING SLASH cuts the string — the kite falls.
      if (m.cutsString && !def.stringCut) {
        F.cutString(def);
        window.LDSound.cut();
        spawnSparks(def.x + def.facing * 40, 150, ['#ffffff', '#ffd23e'], 14, 'glint');
        addPopup(def.x, def.y - 160, 'STRING CUT!', '#ff9d8a');
        addPopup(def.x, def.y - 140, 'Re-launch: hold block + jump', '#ffffff');
      }
    }
    if (def.hp <= 0) endRound(att, def);
  }

  function endRound(winner, loser) {
    loser.hp = 0; loser.ko = true; loser.state = 'ko'; loser.stateT = 0;
    winner.winPose = true; winner.state = 'win'; winner.stateT = 0;
    winner.roundsWon++;
    G.screen = 'roundEnd';
    G.bannerT = 0;
    window.LDSound.ko();
    spawnSparks(loser.x, loser.y - 60, [loser.kiteColor, '#ffd23e', '#fff'], 22);
    if (winner.roundsWon >= 2) {
      G.screen = 'matchEnd';
      G.winner = winner;
      showBanner(winner.name + ' WINS!', winner.title + '  —  first to 2 rounds', 9999);
    } else {
      showBanner('K.O.!', winner.name + ' takes round ' + G.round, 110);
      G.round++;
    }
  }

  function timeOut() {
    var f1 = G.fighters[0], f2 = G.fighters[1];
    if (f1.hp === f2.hp) { // draw round: replay it
      showBanner('TIME — DRAW', 'Round replayed', 110);
      G.screen = 'roundEnd';
      return;
    }
    var winner = f1.hp > f2.hp ? f1 : f2;
    endRound(winner, winner === f1 ? f2 : f1);
  }

  // ---- per-fighter update ----
  function updateFighter(f, foe, input, isDummy) {
    f.stateT++;
    if (f.hitFlash > 0) f.hitFlash--;
    if (f.blockFlash > 0) f.blockFlash--;
    if (f.state === 'ko' || f.state === 'win') return;

    // facing: always toward the foe on the ground
    if (!f.airborne && f.state !== 'attack') f.facing = foe.x > f.x ? 1 : -1;

    // blocking = holding AWAY from the foe (classic fighting-game guard)
    var holdBack = (f.facing === 1 && input.left) || (f.facing === -1 && input.right);
    f.blocking = holdBack && !f.airborne && f.state !== 'attack' && f.state !== 'relaunch';

    if (f.state === 'hitstun') {
      if (f.stateT > 16) { f.state = 'idle'; f.stateT = 0; }
    } else if (f.state === 'blockstun') {
      if (f.stateT > 10) { f.state = 'idle'; f.stateT = 0; }
    } else if (f.state === 'relaunch') {
      f.relaunchT--;
      if (f.relaunchT <= 0) {
        f.stringCut = false; f.state = 'idle'; f.stateT = 0;
        K.kiteOf(f).fallY = 0;
        addPopup(f.x, f.y - 150, 'KITE UP!', '#9df0e4');
      }
    } else if (f.state === 'attack') {
      var m = F.MOVES[f.move];
      f.moveT++;
      var total = m.startup + m.active + m.recover;
      if (f.moveT === m.startup) {
        if (f.move === 'dive' || f.move === 'super') {
          K.startDive(f, foe.x, foe.y - 60);
          window.LDSound.whoosh();
        }
      }
      if (f.moveT >= m.startup && f.moveT < m.startup + m.active) resolveHit(f, foe);
      if (f.moveT >= total) {
        if (G.mode === 'training' && f.lastMove) {
          G.frameLog.unshift(f.lastMove.name + ': ' + m.startup + 'f startup / ' + m.active + 'f active / ' + m.recover + 'f recover');
          if (G.frameLog.length > 5) G.frameLog.pop();
        }
        f.move = null; f.state = 'idle'; f.stateT = 0;
      }
    } else {
      // neutral: walk / jump / attack / re-launch
      var speed = f.stringCut ? 3.1 : 2.6; // barehanded is quicker on foot
      if (input.left && !f.blocking) { f.x -= speed; f.state = 'walk'; }
      else if (input.right && !f.blocking) { f.x += speed; f.state = 'walk'; }
      else if (f.state === 'walk') f.state = 'idle';

      if (input.up && !f.airborne) {
        f.vy = -11; f.airborne = true;
        window.LDSound.jump();
      }
      // Re-launch: block + jump together while the string is cut.
      if (f.stringCut && holdBack && input.up) F.startRelaunch(f);
      else if (input.fist) {
        if (!F.startMove(f, 'fist')) { /* never fails */ }
      } else if (input.kite) {
        if (f.meter >= 100 && !f.stringCut) F.startMove(f, 'super');
        else if (!f.stringCut) F.startMove(f, 'dive');
        else if (f.stringCut) F.startMove(f, 'slash'); // barehanded: slash is the mid poke
        else F.startMove(f, 'slash');
      }
      // G key alone (no kite button confusion): slash is on the kite button when
      // close? No — slash is the second attack: F = fist, G = kite move, and
      // slash is thrown with S+G... keep it simple: slash on its own key is
      // handled below in the input mapping (see main.js: KeyH is unused).
      if (input.slash) F.startMove(f, 'slash');
    }

    // gravity + floor
    if (f.airborne) {
      f.vy += 0.55; f.y += f.vy;
      if (f.y >= GY) { f.y = GY; f.vy = 0; f.airborne = false; }
    }
    // knockback decay
    if (f.vx !== 0) { f.x += f.vx; f.vx *= 0.8; if (Math.abs(f.vx) < 0.3) f.vx = 0; }
    // stay on the roof
    f.x = Math.max(50, Math.min(910, f.x));
    // no walking through the foe
    if (Math.abs(f.x - foe.x) < 36 && !f.airborne && !foe.airborne) {
      f.x = foe.x + (f.x < foe.x ? -36 : 36);
    }
  }

  // ---- training dummy brain ----
  function dummyInput(f, foe) {
    var inp = { left: false, right: false, up: false, down: false, fist: false, kite: false, slash: false };
    var dist = Math.abs(foe.x - f.x);
    if (G.dummyMode === 1) { // block: hold away from the foe
      if (foe.facing === 1) inp.left = true; else inp.right = true;
      return inp;
    }
    if (G.dummyMode === 2) { // walk toward / away
      if (dist > 120) { if (foe.x > f.x) inp.right = true; else inp.left = true; }
      else if (dist < 60) { if (foe.x > f.x) inp.left = true; else inp.right = true; }
      return inp;
    }
    return inp; // stand still
  }

  // ---- main update ----
  function update() {
    G.t++;
    W.update();
    if (G.bannerT > 0) G.bannerT--;
    G.sparks = G.sparks.filter(function (s) {
      s.life--; s.x += s.vx; s.y += s.vy; s.vy += 0.15; return s.life > 0;
    });
    G.popups = G.popups.filter(function (p) { p.life--; p.y -= 0.6; return p.life > 0; });
    if (G.shake > 0) G.shake--;

    if (G.screen === 'title') return;
    if (G.screen === 'roundEnd' && G.bannerT <= 0 && G.round <= 2 && !G.winner) { startRound(); return; }
    if (G.screen !== 'fight') return;

    if (G.hitstop > 0) { G.hitstop--; return; } // hits freeze the action
    G.timer--;
    if (G.timer <= 0) { timeOut(); return; }

    var pads = window.LDInput.read();
    var p1 = pads.p1, p2 = pads.p2;
    // slash key: P1 = KeyH, P2 = Slash (/) — mapped in main.js via extra keys
    p1.slash = window.LDInput.wasPressed('KeyH');
    p2.slash = window.LDInput.wasPressed('Slash');
    // super on full meter: G / . already handled in updateFighter
    var f1 = G.fighters[0], f2 = G.fighters[1];
    if (G.mode === 'training') p2 = dummyInput(f2, f1);
    updateFighter(f1, f2, p1, false);
    updateFighter(f2, f1, p2, G.mode === 'training');
    K.update(G.fighters, G.t);
  }

  // ---- drawing ----
  function draw(ctx) {
    ctx.save();
    if (G.shake > 0) ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
    R.sky(ctx, G.t, W.get());
    if (G.screen === 'title') { drawTitle(ctx); ctx.restore(); return; }

    // strings first (behind the fighters), then kites, then handlers
    G.fighters.forEach(function (f) {
      var p = K.stringPath(f);
      ctx.strokeStyle = p.slack ? 'rgba(240,230,200,0.45)' : 'rgba(250,244,220,0.9)';
      ctx.lineWidth = p.slack ? 1 : 1.6;
      ctx.beginPath(); ctx.moveTo(p.hand.x, p.hand.y);
      ctx.quadraticCurveTo(p.mid.x, p.mid.y, p.kite.x, p.kite.y); ctx.stroke();
    });
    G.fighters.forEach(function (f) { R.drawKite(ctx, f, K.kiteOf(f), G.t); });
    // draw the farther fighter first so the near one overlaps correctly
    var order = G.fighters.slice().sort(function (a, b) { return a.y - b.y; });
    order.forEach(function (f) { R.drawFighter(ctx, f, G.t); });
    R.drawSparks(ctx, G.sparks);
    R.hud(ctx, G);
    // move-name popups
    ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'center';
    G.popups.forEach(function (p) {
      ctx.globalAlpha = Math.min(1, p.life / 25);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    });
    ctx.globalAlpha = 1; ctx.textAlign = 'left';
    if (G.banner && G.bannerT > 0) R.banner(ctx, G.banner.text, G.banner.sub);
    if (G.screen === 'matchEnd' && G.winner) {
      R.banner(ctx, G.winner.name + ' WINS!', G.winner.title + ' — press ENTER for a rematch', '#ffd23e');
    }
    if (G.mode === 'training') drawTraining(ctx);
    if (G.showMoves) drawMoveList(ctx);
    ctx.restore();
  }

  function drawTitle(ctx) {
    ctx.fillStyle = 'rgba(12,4,26,0.45)'; ctx.fillRect(0, 0, 960, 540);
    ctx.textAlign = 'center';
    ctx.font = 'bold 74px Georgia, serif';
    ctx.fillStyle = '#ffd23e';
    ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 22;
    ctx.fillText('LAYANGAN DUEL', 480, 128);
    ctx.shadowBlur = 0;
    ctx.font = 'bold 22px system-ui, sans-serif'; ctx.fillStyle = '#fff';
    ctx.fillText('RAKA  vs  SINTA  —  kite fighters on the Jakarta rooftop', 480, 164);
    // the two kites, crossed strings
    ctx.strokeStyle = 'rgba(250,244,220,0.85)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(370, 330); ctx.quadraticCurveTo(410, 260, 438, 205); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(590, 330); ctx.quadraticCurveTo(550, 265, 522, 212); ctx.stroke();
    var k1 = { x: 438, y: 205, sway: 0.4 }, k2 = { x: 522, y: 212, sway: 2.2 };
    R.drawKite(ctx, { id: 'raka', kiteColor: '#ff5a3c', dark: '#8f1d10' }, k1, G.t);
    R.drawKite(ctx, { id: 'sinta', kiteColor: '#2ee6cf', dark: '#0a6e63' }, k2, G.t);
    // the rules, in plain words — the depth, at a glance
    ctx.font = 'bold 17px system-ui, sans-serif'; ctx.fillStyle = '#ffe9a8';
    var lines = [
      'THREE RANGES, drawn on screen as kite strings:',
      'FIST up close (fast)  •  STRING SLASH at mid range (CUTS the enemy string)',
      'KITE DIVE from far away (slow, heavy — the kite itself swoops)',
      'String cut? Your kite falls — fight barehanded, then RE-LAUNCH (block + jump).',
      'WIND blows the kites: dives fly further downwind. It changes every round.',
      'Full GUST meter = SUPER “BADAI” storm dive — cuts straight through block.'
    ];
    lines.forEach(function (ln, i) { ctx.fillText(ln, 480, 348 + i * 22); });
    ctx.font = 'bold 19px system-ui, sans-serif'; ctx.fillStyle = '#fff';
    ctx.fillText('1 — VERSUS (one keyboard, two players)      2 — TRAINING (frame data + dummy)', 480, 500);
    ctx.font = '15px system-ui, sans-serif'; ctx.fillStyle = '#cbb8e8';
    ctx.fillText('P1: A/D move · W jump · S block · F fist · H slash · G kite dive      P2: arrows · , fist · / slash · . kite dive', 480, 526);
    ctx.textAlign = 'left';
  }

  function drawMoveList(ctx) {
    ctx.fillStyle = 'rgba(12,4,26,0.88)';
    ctx.fillRect(230, 120, 500, 300);
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 2; ctx.strokeRect(230, 120, 500, 300);
    ctx.textAlign = 'left'; ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('MOVE LIST — three ranges + wind + string', 250, 152);
    ctx.fillStyle = '#fff'; ctx.font = '16px system-ui, sans-serif';
    var rows = [
      ['FIST (F / ,)', 'range 58 · 6f startup · 4f active · 10f recover · 5 dmg'],
      ['STRING SLASH (H / /)', 'range 150 · 12f startup · 5f active · 18f recover · 8 dmg · CUTS STRING'],
      ['KITE DIVE (G / .)', 'range 330 · 24f startup · 8f active · 30f recover · 14 dmg · needs kite'],
      ['SUPER BADAI (G / . at full GUST)', 'range 360 · 18f startup · 22 dmg · cuts through BLOCK'],
      ['BLOCK', 'hold AWAY from your opponent — chip damage only'],
      ['RE-LAUNCH (string cut)', 'hold block + jump: 90f wind-up, kite climbs back'],
      ['WIND', 'pushes kites; dives +55 range / +3 dmg downwind, less upwind'],
      ['ROUNDS', 'first to 2 · 60s timer · KO or time wins the round']
    ];
    rows.forEach(function (r, i) {
      ctx.fillStyle = '#ffd23e'; ctx.fillText(r[0], 250, 182 + i * 28);
      ctx.fillStyle = '#fff'; ctx.fillText(r[1], 250, 182 + i * 28 + 0);
    });
    ctx.fillStyle = '#cbb8e8'; ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('H — close this list  •  M — mute  •  ENTER — rematch after a win', 250, 404);
  }

  function drawTraining(ctx) {
    ctx.fillStyle = 'rgba(12,4,26,0.8)';
    ctx.fillRect(28, 110, 300, 30 + G.frameLog.length * 20);
    ctx.fillStyle = '#9df0e4'; ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('TRAINING — frame data (last moves)', 38, 130);
    ctx.fillStyle = '#fff'; ctx.font = '13px monospace';
    G.frameLog.forEach(function (ln, i) { ctx.fillText(ln, 38, 152 + i * 20); });
    ctx.fillStyle = '#cbb8e8'; ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('Dummy: ' + ['STAND', 'BLOCK', 'WALK'][G.dummyMode] + '  (press T to cycle)', 28, 500 - 24);
    ctx.fillText('H — move list  •  1 — versus  •  2 — training', 28, 500 - 6);
  }

  // ---- staged scenes for screenshots (?shot=start|play|cut|ko) ----
  function stageShot(name) {
    G.shot = name;
    if (name === 'start') { G.screen = 'title'; return; }
    G.screen = 'fight';
    var f1 = G.fighters[0], f2 = G.fighters[1];
    f1.x = 380; f2.x = 580; f1.hp = 78; f2.hp = 64;
    f1.meter = 62; f2.meter = 100;
    f1.facing = 1; f2.facing = -1;
    if (name === 'play') {
      // Both kites mid-dive, sparks at the clash point. The staged frame is
      // frozen, so place the kites mid-swoop by hand (no update loop runs).
      F.startMove(f1, 'dive'); f1.moveT = 26;
      F.startMove(f2, 'dive'); f2.moveT = 25;
      K.startDive(f1, f2.x, f2.y - 60); K.startDive(f2, f1.x, f1.y - 60);
      K.kiteOf(f1).x = 520; K.kiteOf(f1).y = 250;
      K.kiteOf(f2).x = 440; K.kiteOf(f2).y = 250;
      spawnSparks(480, 300, ['#ff5a3c', '#2ee6cf', '#ffd23e', '#fff'], 18);
      addPopup(480, 220, 'KITE DIVE!', '#ffd23e');
    } else if (name === 'cut') {
      // Sinta's string is cut: her kite lies on the roof, shards in the air.
      F.cutString(f2);
      K.kiteOf(f2).y = 452; K.kiteOf(f2).fallY = 1;
      f2.state = 'hitstun'; f2.stateT = 4; f2.hitFlash = 6;
      F.startMove(f1, 'slash'); f1.moveT = 13;
      spawnSparks(f2.x + 40, 170, ['#ffffff', '#ffd23e'], 14, 'glint');
      addPopup(f2.x, f2.y - 160, 'STRING CUT!', '#ff9d8a');
      addPopup(f2.x, f2.y - 140, 'Re-launch: block + jump', '#ffffff');
    } else if (name === 'ko') {
      f2.hp = 0; f2.ko = true; f2.state = 'ko';
      f1.winPose = true; f1.state = 'win'; f1.roundsWon = 2;
      G.screen = 'matchEnd'; G.winner = f1;
      G.banner = null; G.bannerT = 0; // the match-end banner draws itself; no double text
      spawnSparks(f2.x, f2.y - 60, [f2.kiteColor, '#ffd23e', '#fff'], 20);
    }
    // Freeze the staged action: screenshots should catch this exact frame.
    G.frozen = true;
  }

  window.LDGame = {
    newMatch: newMatch, startRound: startRound, update: update, draw: draw,
    stageShot: stageShot,
    get state() { return G; },
    backToTitle: function () { newMatch(G ? G.mode : 'versus'); },
    cycleDummy: function () { if (G) G.dummyMode = (G.dummyMode + 1) % 3; },
    toggleMoves: function () { if (G) G.showMoves = !G.showMoves; }
  };
})();
