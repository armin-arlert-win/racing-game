// Screenshot driver: ?shot=start|race|drift|finish&seed=N
// Plays the real game with the autopilot under a fixed seed, fast-forwards
// to a chosen moment, freezes the frame and sets window.__shotReady.
// The same seed always produces the same frame.
(function (global) {
  'use strict';

  function params() {
    var out = {};
    var q = window.location.search.replace(/^\?/, '');
    var parts = q ? q.split('&') : [];
    for (var i = 0; i < parts.length; i++) {
      var kv = parts[i].split('=');
      out[decodeURIComponent(kv[0] || '')] = decodeURIComponent(kv[1] || '');
    }
    return out;
  }

  function runShots(game, track) {
    var p = params();
    var shot = p.shot || '';
    if (!shot) return;
    var seed = parseInt(p.seed || '1', 10) || 1;

    game.autopilot = true;
    game.shotMode = shot;

    function freeze() {
      game.frozen = true;
      window.__shotReady = true;
    }

    function lapFrac(car) {
      return Math.max(0, car.lap.progress) / track.total;
    }

    if (shot === 'start') {
      // Countdown, second light lit: the grid, the red lights, the line.
      game.startCountdown();
      game.fastForward(1.3);
      freeze();
      return;
    }

    if (shot === 'race') {
      // Mid-race, lap 2, the pack bunched through the left hairpin.
      game.startCountdown();
      game.fastForward(150, function (g) {
        var player = g.cars[0];
        if (player.lap.lap !== 2) return false;
        var f = lapFrac(player);
        return f > 0.885 && f < 0.93 && player.speed > 150;
      });
      freeze();
      return;
    }

    if (shot === 'drift') {
      // Lap 1 through the crater chicane, handbrake held: tail out, tyre
      // marks and smoke behind the player car.
      game.startCountdown();
      game.fastForward(150, function (g) {
        var player = g.cars[0];
        if (player.lap.lap !== 1) return false;
        var f = lapFrac(player);
        return f > 0.40 && f < 0.44;
      });
      game.forceHandbrake = true;
      game.fastForward(0.35);
      game.forceHandbrake = false;
      freeze();
      return;
    }

    if (shot === 'finish') {
      // A full 3-lap race to the results board.
      game.startCountdown();
      game.fastForward(240, function (g) {
        return g.state === 'finished';
      });
      freeze();
      return;
    }

    window.__shotReady = true;
  }

  // Runs after the page's scripts: window.__emberGame is set by index.html.
  function boot() {
    var game = window.__emberGame;
    if (!game) return;
    try {
      runShots(game, window.__emberTrack);
    } catch (e) {
      window.__shotError = String(e && e.message || e);
      window.__shotReady = true;
    }
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    setTimeout(boot, 0);
  } else {
    window.addEventListener('DOMContentLoaded', boot);
  }
  global.EmberShots = { runShots: runShots };
})(typeof window !== 'undefined' ? window : globalThis);
