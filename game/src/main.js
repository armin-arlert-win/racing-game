// Ember GP — Volcano Loop: game loop, state machine, race setup and the
// effects sink (tyre marks, smoke, sparks) the physics calls into.
(function (global) {
  'use strict';

  var DT = 1 / 60;
  var BEST_LAP_KEY = 'embergp-best-lap-v1';

  function loadBestLap() {
    try {
      var v = window.localStorage.getItem(BEST_LAP_KEY);
      return v ? parseFloat(v) : 0;
    } catch (e) {
      return 0;
    }
  }

  function saveBestLap(ms) {
    try {
      window.localStorage.setItem(BEST_LAP_KEY, String(ms));
    } catch (e) { /* hosted sites may not keep storage; best lap is optional */ }
  }

  function createGame(canvas, config, deps) {
    var track = deps.track;
    var input = deps.input;
    var audio = deps.audio;
    var render = deps.render;
    var carsApi = deps.cars;
    var physics = deps.physics;
    var rng = deps.rng;

    var game = {
      config: config,
      state: 'menu', // menu | countdown | race | finished
      paused: false,
      cars: [],
      selectedCar: 0,
      raceTime: 0, // ms since GO
      countdownT: 0,
      countdownLights: 0,
      countdownText: 'READY…',
      position: 1,
      resultsOrder: [],
      finishDelay: 0,
      tireMarks: [],
      particles: [],
      bestLapEver: loadBestLap(),
      time: 0, // wall-clock seconds for animations
      autopilot: false,
      shotMode: null,
      frozen: false, // screenshot driver holds the frame here
      forceHandbrake: false,
    };

    var fx = {
      tireMark: function (x1, y1, x2, y2) {
        game.tireMarks.push({ x1: x1, y1: y1, x2: x2, y2: y2, life: 1 });
        if (game.tireMarks.length > 700) game.tireMarks.splice(0, game.tireMarks.length - 700);
      },
      smoke: function (x, y) {
        game.particles.push({ kind: 'smoke', x: x, y: y, size: 5 + rng() * 5, life: 1, vx: (rng() - 0.5) * 12, vy: (rng() - 0.5) * 12 });
      },
      spark: function (x, y, strength) {
        for (var i = 0; i < 6; i++) {
          game.particles.push({ kind: 'spark', x: x, y: y, size: 2, life: 1, vx: (rng() - 0.5) * 160, vy: (rng() - 0.5) * 160 });
        }
        audio.thud(strength);
      },
      dust: function (x, y) {
        if (rng() < 0.4) game.particles.push({ kind: 'dust', x: x, y: y, size: 4 + rng() * 4, life: 1, vx: (rng() - 0.5) * 20, vy: (rng() - 0.5) * 20 });
      },
    };

    function setupRace() {
      var defs = config.CARS.slice();
      var playerDef = defs.splice(game.selectedCar, 1)[0];
      var ordered = [playerDef].concat(defs);
      game.cars = [];
      for (var i = 0; i < 6; i++) {
        var car = carsApi.createCar(ordered[i], i === 0 ? 'YOU' : config.AI_NAMES[i - 1], i === 0, i);
        car.aiSkill = 0.94 + rng() * 0.09;
        car.lineOffset = [0, -18, -9, 9, 18, -4][i];
        car.lap = deps.trackApi.createLapTracker(track);
        game.cars.push(car);
      }
      carsApi.placeOnGrid(game.cars, track);
      for (var j = 0; j < game.cars.length; j++) {
        var c = game.cars[j];
        var near = track.nearest(c.x, c.y);
        c.lap.prevIndex = near.index;
        c.lap.progress = near.s - track.total; // behind the line: lap 1 starts at the line
        c.lap.lapStartTime = 0;
        c.lap.bestLapTime = 0;
      }
      game.cars[0].lap.bestLapTime = 0;
      game.raceTime = 0;
      game.position = 1;
      game.resultsOrder = [];
      game.finishDelay = 0;
      game.tireMarks = [];
      game.particles = [];
    }

    function startCountdown() {
      setupRace();
      game.state = 'countdown';
      game.countdownT = 0;
      game.countdownLights = 0;
      game.countdownText = 'READY…';
      audio.resume();
      audio.beep(440, 0.15, 0);
    }

    function finishRace() {
      // AI cars still out there get an estimated finish from their pace.
      var now = game.raceTime;
      for (var i = 0; i < game.cars.length; i++) {
        var car = game.cars[i];
        if (!car.lap.finished) {
          var remaining = (config.LAPS - (car.lap.lap - 1)) * track.total - Math.max(0, car.lap.progress);
          var pace = Math.max(120, car.speed || 200);
          car.lap.finishTime = now + (remaining / pace) * 1000;
          car.lap.totalRaceTime = car.lap.finishTime;
        }
      }
      game.resultsOrder = carsApi.raceOrder(game.cars);
      game.state = 'finished';
      var best = game.cars[0].lap.bestLapTime;
      if (best > 0 && (game.bestLapEver === 0 || best < game.bestLapEver)) {
        game.bestLapEver = best;
        saveBestLap(best);
      }
    }

    function totalProgress(car) {
      return (car.lap.lap - 1) * track.total + Math.max(0, car.lap.progress);
    }

    function step(dt) {
      game.time += dt;
      if (game.frozen) return;
      if (game.state === 'menu') {
        if (input.wasPressed('left')) game.selectedCar = (game.selectedCar + 5) % 6;
        if (input.wasPressed('right')) game.selectedCar = (game.selectedCar + 1) % 6;
        if (input.state.mouseClicked) {
          for (var i = 0; i < 6; i++) {
            var x = 640 + (i - 2.5) * 150 - 60;
            if (input.state.mouseX >= x && input.state.mouseX <= x + 120 && input.state.mouseY >= 310 && input.state.mouseY <= 420) {
              if (game.selectedCar === i) startCountdown();
              else game.selectedCar = i;
            }
          }
        }
        if (input.wasPressed('confirm')) startCountdown();
        return;
      }
      if (input.wasPressed('restart')) {
        startCountdown();
        return;
      }
      if (game.state === 'finished') return;
      if (input.wasPressed('pause')) {
        game.paused = !game.paused;
        return;
      }
      if (game.paused) return;

      if (game.state === 'countdown') {
        game.countdownT += dt;
        var lights = Math.min(3, Math.floor(game.countdownT / 0.6));
        if (lights !== game.countdownLights) {
          game.countdownLights = lights;
          if (lights >= 1) {
            game.countdownText = String(4 - lights); // 3, then 2, then 1
            audio.beep(440, 0.15, 0);
          }
        }
        if (game.countdownT >= 2.4) {
          game.countdownText = 'GO!';
          audio.beep(880, 0.4, 0);
          game.state = 'race';
          game.raceTime = 0;
          for (var c = 0; c < game.cars.length; c++) game.cars[c].lap.lapStartTime = 0;
        }
        return;
      }

      // Race.
      game.raceTime += dt * 1000;
      var player = game.cars[0];
      var playerTotal = totalProgress(player);
      for (var i = 0; i < game.cars.length; i++) {
        var car = game.cars[i];
        var drive;
        if (car.isPlayer && !game.autopilot) {
          drive = {
            up: input.state.up, down: input.state.down,
            left: input.state.left, right: input.state.right,
            handbrake: input.state.handbrake,
          };
          car.brakeLight = drive.down;
        } else {
          drive = carsApi.aiDrive(car, track, playerTotal, totalProgress(car), rng);
          if (car.isPlayer && game.forceHandbrake) drive.handbrake = true;
        }
        physics.stepCar(car, drive, track, dt, fx);
        var maxStep = car.speed * dt + 40;
        var ev = deps.trackApi.updateLap(track, car.lap, car.x, car.y, game.raceTime, maxStep, config.LAPS);
        if (ev === 'finish' && car.isPlayer && game.finishDelay === 0) {
          game.finishDelay = 1.5;
        }
      }
      game.position = carsApi.positionOf(game.cars, player);
      audio.setEngine(Math.min(1, player.speed / 445), true);
      audio.setSkid(player.drifting);

      // Particles and tyre marks age.
      for (var p = game.particles.length - 1; p >= 0; p--) {
        var part = game.particles[p];
        part.life -= dt * 1.4;
        part.x += part.vx * dt;
        part.y += part.vy * dt;
        if (part.life <= 0) game.particles.splice(p, 1);
      }
      for (var m = game.tireMarks.length - 1; m >= 0; m--) {
        game.tireMarks[m].life -= dt * 0.04;
        if (game.tireMarks[m].life <= 0) game.tireMarks.splice(m, 1);
      }

      if (game.finishDelay > 0) {
        game.finishDelay -= dt;
        if (game.finishDelay <= 0) finishRace();
      }
    }

    function draw(ctx) {
      var t = game.time;
      render.drawIsland(ctx, config, track, t);
      render.drawTrack(ctx, config, track, t);
      render.drawTireMarks(ctx, game.tireMarks);
      render.drawParticles(ctx, game.particles);
      for (var i = game.cars.length - 1; i >= 0; i--) {
        var car = game.cars[i];
        render.drawSpeedLines(ctx, car, config);
        render.drawCar(ctx, car, t, car.isPlayer);
      }
      if (game.state === 'menu') {
        render.drawMenu(ctx, game);
      } else if (game.state === 'countdown') {
        render.drawHud(ctx, game);
        render.drawCountdown(ctx, game);
      } else if (game.state === 'race' || game.state === 'finished') {
        render.drawHud(ctx, game);
        if (game.state === 'finished') render.drawResults(ctx, game);
        if (game.paused) render.drawPaused(ctx);
      }
    }

    var raf = 0;
    var last = 0;
    var acc = 0;
    function frame(ts) {
      raf = requestAnimationFrame(frame);
      if (!last) last = ts;
      var elapsed = Math.min(0.1, (ts - last) / 1000);
      last = ts;
      acc += elapsed;
      while (acc >= DT) {
        step(DT);
        acc -= DT;
      }
      var ctx = canvas.getContext('2d');
      draw(ctx);
      input.endFrame();
    }

    function start() {
      setupRace(); // grid preview behind the menu
      game.state = 'menu';
      raf = requestAnimationFrame(frame);
    }

    // Fast-forward the simulation without drawing: used by the screenshot
    // driver to reach a chosen race moment deterministically.
    function fastForward(seconds, until) {
      var steps = Math.ceil(seconds / DT);
      for (var i = 0; i < steps; i++) {
        step(DT);
        if (until && until(game)) break;
      }
    }

    game.setupRace = setupRace;
    game.startCountdown = startCountdown;
    game.start = start;
    game.step = step;
    game.draw = draw;
    game.fastForward = fastForward;
    game.fx = fx;
    return game;
  }

  global.EmberMain = { createGame: createGame };
})(typeof window !== 'undefined' ? window : globalThis);
