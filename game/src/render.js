// render.js — everything the judge sees: dusk sky, Jakarta rooftop, the two
// handlers and their kites, the strings that draw the ranges, hit sparks,
// and the HUD (health, rounds, timer, wind, GUST meter).
(function () {
  var W = 960, H = 540, GY = 460;

  // ---- backdrop: dusk gradient, low sun, drifting clouds, skyline, rooftop ----
  function sky(ctx, t, wind) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#241145'); g.addColorStop(0.45, '#7a2d5e');
    g.addColorStop(0.72, '#e2603f'); g.addColorStop(1, '#f7a54d');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // low sun
    var sg = ctx.createRadialGradient(700, 330, 8, 700, 330, 120);
    sg.addColorStop(0, 'rgba(255,236,170,0.95)'); sg.addColorStop(0.35, 'rgba(255,190,90,0.55)');
    sg.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = sg; ctx.fillRect(560, 190, 280, 280);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(700, 330, 34, 0, 6.29); ctx.fill();
    // clouds drift with the wind
    ctx.fillStyle = 'rgba(255,205,180,0.20)';
    for (var i = 0; i < 5; i++) {
      var cx = ((i * 260 + t * (6 + wind * 22)) % (W + 260)) - 130;
      var cy = 52 + i * 26;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 74, 13, 0, 0, 6.29); ctx.ellipse(cx + 42, cy + 5, 52, 10, 0, 0, 6.29);
      ctx.fill();
    }
    // distant skyline, dark against the sunset
    ctx.fillStyle = '#3a1c4e';
    var skyline = [0, 42, 26, 70, 34, 96, 52, 30, 80, 44, 110, 58, 36, 74, 28, 88, 48, 60];
    var x = -20;
    for (var b = 0; b < skyline.length; b++) {
      var bw = 46 + (b % 3) * 12, bh = skyline[b];
      ctx.fillRect(x, 396 - bh, bw, bh);
      if (b % 4 === 1) ctx.fillRect(x + bw / 2 - 3, 396 - bh - 22, 6, 22); // antenna
      x += bw + 6;
    }
    // rooftop floor: parapet, water tank, laundry line, antenna
    ctx.fillStyle = '#241533'; ctx.fillRect(0, GY, W, H - GY);
    ctx.fillStyle = '#33204a'; ctx.fillRect(0, GY, W, 5);
    ctx.fillStyle = '#1a0e26';
    ctx.fillRect(28, GY - 96, 92, 96);            // water tank block
    ctx.fillRect(40, GY - 112, 68, 16);
    ctx.beginPath(); ctx.arc(74, GY - 112, 26, Math.PI, 0); ctx.fill();
    ctx.fillRect(850, GY - 130, 10, 130);          // antenna mast
    ctx.fillRect(838, GY - 130, 34, 4); ctx.fillRect(844, GY - 106, 22, 3);
    ctx.strokeStyle = '#1a0e26'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(150, GY - 84); ctx.lineTo(300, GY - 84); ctx.stroke();
    ctx.fillStyle = '#e8442e'; ctx.fillRect(180, GY - 82, 20, 26); // laundry
    ctx.fillStyle = '#f2e6c8'; ctx.fillRect(210, GY - 82, 16, 22);
    ctx.fillStyle = '#17b8a6'; ctx.fillRect(238, GY - 82, 18, 24);
  }

  // ---- kites: hawk diamond (Raka) and dragon diamond with fins (Sinta) ----
  function drawKite(ctx, f, k, t) {
    var x = k.x, y = k.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(k.sway) * 0.08 + window.LDWind.get() * 0.12);
    if (f.id === 'raka') {
      ctx.fillStyle = f.kiteColor;
      ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(24, 0); ctx.lineTo(0, 26); ctx.lineTo(-24, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(12, 0); ctx.lineTo(0, 26); ctx.lineTo(-12, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = f.dark;
      ctx.beginPath(); ctx.arc(0, -4, 4, 0, 6.29); ctx.fill();
      // tail ribbons
      ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 26); ctx.quadraticCurveTo(8, 44, -2, 58); ctx.stroke();
      ctx.fillStyle = '#ff5a3c'; ctx.fillRect(-6, 56, 8, 6);
    } else {
      ctx.fillStyle = f.kiteColor;
      ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(20, -6); ctx.lineTo(26, 14); ctx.lineTo(0, 30); ctx.lineTo(-26, 14); ctx.lineTo(-20, -6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0a6e63';
      ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(10, 0); ctx.lineTo(0, 30); ctx.lineTo(-10, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8fff9';
      ctx.beginPath(); ctx.arc(-6, -8, 3, 0, 6.29); ctx.arc(6, -8, 3, 0, 6.29); ctx.fill();
      // dragon fins
      ctx.fillStyle = f.kiteColor;
      ctx.beginPath(); ctx.moveTo(-20, -6); ctx.lineTo(-34, -14); ctx.lineTo(-24, 4); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(20, -6); ctx.lineTo(34, -14); ctx.lineTo(24, 4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e8fff9'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 30); ctx.quadraticCurveTo(-8, 48, 4, 62); ctx.stroke();
    }
    ctx.restore();
  }

  // ---- handlers: drawn from simple shapes so silhouettes stay distinct ----
  function drawFighter(ctx, f, t) {
    var x = f.x, y = f.y, dir = f.facing;
    var bob = f.state === 'idle' ? Math.sin(t * 0.09 + (f.id === 'sinta' ? 2 : 0)) * 1.5 : 0;
    var crouch = (f.state === 'attack' && (f.move === 'slash')) ? 4 : 0;
    var flash = f.hitFlash > 0;
    ctx.save();
    ctx.translate(x, y - bob - crouch);
    if (f.ko) ctx.rotate(-dir * Math.PI / 2 * 0.92); // knocked out: lying flat on the roof
    if (flash) ctx.filter = 'brightness(2.2)';
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(0, bob + crouch, 26, 6, 0, 0, 6.29); ctx.fill();
    var h = f.height;
    // legs
    ctx.strokeStyle = '#2b1c3d'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    var step = f.state === 'walk' ? Math.sin(t * 0.5) * 8 : 0;
    ctx.beginPath(); ctx.moveTo(0, -h + 34); ctx.lineTo(-8 - step, 0); ctx.moveTo(0, -h + 34); ctx.lineTo(9 + step, 0); ctx.stroke();
    // torso
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.moveTo(-11, -h + 38); ctx.lineTo(11, -h + 38); ctx.lineTo(8, -h + 66); ctx.lineTo(-8, -h + 66);
    ctx.closePath(); ctx.fill();
    if (f.id === 'sinta') { // sash
      ctx.fillStyle = '#ffd23e'; ctx.fillRect(-11, -h + 52, 22, 5);
      ctx.fillRect(dir * 6 - 3, -h + 52, 6, 16);
    }
    // arms: front arm holds the string, rear arm guards / strikes
    var reach = 0;
    if (f.state === 'attack' && f.move === 'fist') reach = 16;
    if (f.state === 'attack' && f.move === 'slash') reach = 22;
    ctx.strokeStyle = f.dark; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(0, -h + 42); ctx.lineTo(dir * (16 + reach), -h + 26 + (f.move === 'dive' || f.move === 'super' ? -14 : 0)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -h + 44); ctx.lineTo(dir * -10, -h + 30); ctx.stroke();
    // head
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath(); ctx.arc(dir * 2, -h + 12, 10, 0, 6.29); ctx.fill();
    if (f.ko) { // X eyes on the knocked-out fighter
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-2, -h + 8); ctx.lineTo(6, -h + 16); ctx.moveTo(6, -h + 8); ctx.lineTo(-2, -h + 16);
      ctx.stroke();
    }
    if (f.id === 'raka') { // wide-brim cap
      ctx.fillStyle = '#8f1d10';
      ctx.beginPath(); ctx.ellipse(dir * 2, -h + 6, 17, 4.5, 0, 0, 6.29); ctx.fill();
      ctx.fillRect(dir * 2 - 9, -h - 2, 18, 9);
    } else { // ponytail
      ctx.fillStyle = '#241533';
      ctx.beginPath(); ctx.arc(dir * 2, -h + 10, 10, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.moveTo(dir * -8, -h + 8); ctx.quadraticCurveTo(dir * -22, -h + 2, dir * -18, -h + 22); ctx.lineTo(dir * -12, -h + 20); ctx.quadraticCurveTo(dir * -14, -h + 8, dir * -8, -h + 8); ctx.fill();
      ctx.fillStyle = '#ffd23e'; ctx.fillRect(dir * -11, -h + 4, 6, 4);
    }
    // blocking: string-guard arc in front
    if (f.blocking || f.blockFlash > 0) {
      ctx.strokeStyle = f.blockFlash > 0 ? 'rgba(255,255,255,0.95)' : 'rgba(255,240,180,0.75)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(dir * 18, -h + 40, 26, -1.2 * dir, 1.2 * dir, dir < 0); ctx.stroke();
    }
    // re-launch wind-up: swirling wind lines around the handler
    if (f.state === 'relaunch') {
      ctx.strokeStyle = 'rgba(180,240,255,0.8)'; ctx.lineWidth = 2;
      for (var i = 0; i < 3; i++) {
        var a = t * 0.25 + i * 2.1;
        ctx.beginPath(); ctx.arc(0, -h + 40, 26 + i * 7, a, a + 1.6); ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ---- hit sparks: paper shards + string glints ----
  function drawSparks(ctx, sparks) {
    sparks.forEach(function (s) {
      var a = Math.max(0, s.life / s.max);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot + s.life * 0.1);
      ctx.globalAlpha = a;
      if (s.kind === 'shard') {
        ctx.fillStyle = s.color;
        ctx.fillRect(-s.size / 2, -s.size / 4, s.size, s.size / 2);
      } else {
        ctx.strokeStyle = '#fff6c8'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-s.size, 0); ctx.lineTo(s.size, 0);
        ctx.moveTo(0, -s.size); ctx.lineTo(0, s.size); ctx.stroke();
      }
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }

  // ---- HUD ----
  function bar(ctx, x, y, w, h, frac, color, flip) {
    ctx.fillStyle = 'rgba(10,5,20,0.75)'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#3a2340'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    var fw = Math.max(0, Math.min(1, frac)) * w;
    if (flip) ctx.fillRect(x + w - fw, y, fw, h); else ctx.fillRect(x, y, fw, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1; ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
  }

  function hud(ctx, g) {
    var f1 = g.fighters[0], f2 = g.fighters[1];
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    // names + health
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = '#fff'; ctx.fillText(f1.name, 28, 30);
    ctx.fillText(f2.name, 932 - ctx.measureText(f2.name).width, 30);
    bar(ctx, 28, 38, 360, 16, f1.hp / 100, f1.hp < 30 ? '#ff5a3c' : '#e8442e', false);
    bar(ctx, 572, 38, 360, 16, f2.hp / 100, f2.hp < 30 ? '#ff5a3c' : '#17b8a6', true);
    // round pips
    for (var i = 0; i < 2; i++) {
      ctx.fillStyle = i < f1.roundsWon ? '#ffd23e' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(44 + i * 22, 66, 7, 0, 6.29); ctx.fill();
      ctx.fillStyle = i < f2.roundsWon ? '#ffd23e' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(916 - i * 22, 66, 7, 0, 6.29); ctx.fill();
    }
    // timer
    ctx.font = 'bold 30px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.fillText(g.timer > 0 ? String(Math.ceil(g.timer / 60)) : '0', 480, 52);
    // wind meter (centre, under timer)
    var w = window.LDWind.get();
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(window.LDWind.label(), 480, 76);
    ctx.fillStyle = 'rgba(10,5,20,0.6)'; ctx.fillRect(400, 82, 160, 8);
    ctx.fillStyle = '#7fd4ff';
    var wx = 480 + w * 76;
    ctx.beginPath(); ctx.moveTo(wx, 78); ctx.lineTo(wx + (w >= 0 ? 10 : -10), 86); ctx.lineTo(wx, 94); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(479, 82, 2, 8);
    // GUST meters (bottom corners)
    ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd23e';
    ctx.fillText('GUST ' + (f1.meter >= 100 ? '— BADAI READY! (press G)' : Math.floor(f1.meter) + '%'), 28, 512);
    bar(ctx, 28, 518, 180, 8, f1.meter / 100, '#ffd23e', false);
    ctx.textAlign = 'right';
    ctx.fillText((f2.meter >= 100 ? 'BADAI READY! (press .) — ' : '') + 'GUST ' + Math.floor(f2.meter) + '%', 932, 512);
    bar(ctx, 752, 518, 180, 8, f2.meter / 100, '#ffd23e', true);
    ctx.textAlign = 'left';
    // string state tags
    if (f1.stringCut) { ctx.fillStyle = '#ff9d8a'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.fillText('STRING CUT — press S+W to RE-LAUNCH!', 28, 100); }
    if (f2.stringCut) { ctx.fillStyle = '#9df0e4'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.fillText('STRING CUT — press ↓+↑ to RE-LAUNCH!', 932, 100); ctx.textAlign = 'left'; }
  }

  function banner(ctx, text, sub, color) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 18;
    ctx.fillStyle = color || '#ffd23e';
    ctx.fillText(text, 480, 240);
    ctx.shadowBlur = 0;
    if (sub) { ctx.font = 'bold 20px system-ui, sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(sub, 480, 278); }
    ctx.restore();
  }

  window.LDRender = {
    W: W, H: H, sky: sky, drawKite: drawKite, drawFighter: drawFighter,
    drawSparks: drawSparks, hud: hud, banner: banner
  };
})();
