// audio.js — all sounds are synthesised with WebAudio. No audio files, no network.
(function () {
  var ctx = null, muted = false, master = null;

  function ensure() {
    if (!ctx) {
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.5;
        master.connect(ctx.destination);
      } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // Short burst of filtered noise: paper snap / whoosh / thud.
  function noise(dur, freq, type, gain, slideTo) {
    if (!ensure() || muted) return;
    var t = ctx.currentTime;
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource();
    src.buffer = buf;
    var f = ctx.createBiquadFilter();
    f.type = type || 'bandpass';
    f.frequency.setValueAtTime(freq, t);
    if (slideTo) f.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur);
  }

  // Simple oscillator blip: hit thock, block clink, UI tick.
  function tone(freq, dur, type, gain, slideTo) {
    if (!ensure() || muted) return;
    var t = ctx.currentTime;
    var o = ctx.createOscillator();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur);
  }

  window.LDSound = {
    unlock: ensure,
    toggleMute: function () { muted = !muted; return muted; },
    isMuted: function () { return muted; },
    whoosh: function () { noise(0.28, 900, 'bandpass', 0.35, 2400); },       // kite dive
    snap: function () { noise(0.09, 2600, 'highpass', 0.5); tone(1800, 0.05, 'square', 0.12, 900); }, // paper snap on hit
    thud: function () { tone(140, 0.14, 'sine', 0.55, 55); noise(0.08, 300, 'lowpass', 0.3); },        // fist connect
    slash: function () { noise(0.14, 3200, 'bandpass', 0.4, 700); },         // string slash
    cut: function () { noise(0.2, 4200, 'highpass', 0.5); tone(2400, 0.12, 'sawtooth', 0.14, 500); },  // string cut!
    block: function () { tone(950, 0.06, 'triangle', 0.3, 700); },           // guard clink
    jump: function () { noise(0.12, 500, 'bandpass', 0.16, 1400); },
    relaunch: function () { noise(0.4, 600, 'bandpass', 0.3, 2600); tone(300, 0.3, 'sine', 0.14, 700); },
    ko: function () { tone(220, 0.7, 'sawtooth', 0.25, 55); tone(110, 0.9, 'sine', 0.4, 40); noise(0.5, 200, 'lowpass', 0.4); },
    round: function () { tone(660, 0.09, 'square', 0.2); setTimeout(function () { tone(880, 0.14, 'square', 0.22); }, 110); },
    tick: function () { tone(1200, 0.04, 'square', 0.12); }
  };
})();
