// wind.js — the rooftop wind. One value, -1 (blowing left) to +1 (blowing right),
// shown on the wind meter. It pushes kites, stretches dives downwind and weakens
// them upwind, and it changes every round so the match-up must be re-learned.
(function () {
  var wind = 0.3;      // current signed strength
  var gust = 0;        // short-lived gust added on top, decays to 0
  var gustT = 0;

  window.LDWind = {
    get: function () { return wind + gust; },
    base: function () { return wind; },
    // New round, new wind: pick a fresh direction and strength.
    reroll: function (round) {
      var choices = [-0.8, -0.55, -0.3, 0.3, 0.55, 0.8];
      var next = choices[Math.floor(Math.random() * choices.length)];
      if (Math.abs(next - wind) < 0.2) next = -next; // make the change readable
      wind = next;
      gust = 0; gustT = 0;
      return wind;
    },
    set: function (v) { wind = Math.max(-1, Math.min(1, v)); gust = 0; },
    update: function () {
      // Occasional gust: a visible surge that lasts ~2 seconds.
      if (gustT > 0) { gustT--; if (gustT === 0) gust = 0; }
      else if (Math.random() < 0.004) {
        gust = (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.3);
        gustT = 110 + Math.floor(Math.random() * 40);
      }
      if (gustT > 0) gust *= 0.995;
    },
    // How the wind treats a kite dive: +range and +damage downwind, less upwind.
    // dir is the dive direction (+1 right, -1 left).
    diveBonus: function (dir) {
      var w = wind + gust;
      var along = w * dir; // +1 fully downwind, -1 fully upwind
      return { range: Math.round(along * 55), damage: Math.round(along * 3) };
    },
    label: function () {
      var w = wind + gust;
      if (w > 0.6) return 'WIND: STRONG EAST >>';
      if (w > 0.2) return 'WIND: EAST >';
      if (w < -0.6) return 'WIND: << STRONG WEST';
      if (w < -0.2) return 'WIND: < WEST';
      return 'WIND: CALM';
    }
  };
})();
