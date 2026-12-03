// The six-car field: creation, the AI drivers, and race positions.
// AI cars chase a look-ahead point on the centreline and brake for corners
// by the curvature ahead; a light rubber-band keeps the field close.
(function (global) {
  'use strict';

  function createCar(def, name, isPlayer, slot) {
    return {
      def: def,
      name: name,
      isPlayer: isPlayer,
      slot: slot,
      x: 0, y: 0, angle: 0,
      vx: 0, vy: 0,
      speed: 0,
      drifting: false,
      driftTime: 0,
      offTrack: false,
      lap: null, // filled by the race with a lap tracker
      aiSkill: 1,
      aiWobble: 0,
      brakeLight: false,
      nearIndex: 0,
      lineOffset: 0, // lateral racing-line offset: spreads the field across the asphalt
    };
  }

  // Place the field on the grid: two columns behind the start line.
  function placeOnGrid(cars, track) {
    for (var i = 0; i < cars.length; i++) {
      var car = cars[i];
      var col = i % 2;
      var row = Math.floor(i / 2);
      var s = track.total - 55 - row * 46;
      var p = track.pointAt(s);
      var nx = -Math.sin(p.angle);
      var ny = Math.cos(p.angle);
      var lateral = (col === 0 ? -1 : 1) * 20;
      car.x = p.x + nx * lateral;
      car.y = p.y + ny * lateral;
      car.angle = p.angle;
      car.vx = 0;
      car.vy = 0;
      car.speed = 0;
      car.nearIndex = track.nearest(car.x, car.y).index;
    }
  }

  // How fast this car should be going at arc position s: slow for the
  // corners ahead, flat out on the straights.
  function cornerSpeed(car, track, s) {
    var look = 130;
    var worst = 0;
    for (var d = 0; d < look; d += 20) {
      var c = Math.abs(track.pointAt(s + d).curve);
      if (c > worst) worst = c;
    }
    // curve is heading change per px; a hairpin peaks near 0.02.
    var cornerCap = 460 - Math.min(300, worst * 11000);
    return Math.min(car.def.topSpeed, Math.max(150, cornerCap));
  }

  // One AI decision: returns {up, down, left, right, handbrake}.
  function aiDrive(car, track, playerProgress, totalProgress, rng) {
    var s = track.wrapS(car.lap.progress + 60 + car.speed * 0.28);
    var target = track.pointAt(s);
    // Each car holds its own line across the track width.
    var tx = target.x + -Math.sin(target.angle) * (car.lineOffset || 0);
    var ty = target.y + Math.cos(target.angle) * (car.lineOffset || 0);
    var dx = tx - car.x;
    var dy = ty - car.y;
    var want = Math.atan2(dy, dx);
    var diff = want - car.angle;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;

    var targetSpeed = cornerSpeed(car, track, car.lap.progress) * car.aiSkill;
    // Rubber-band: an AI car well ahead of the player eases off, one behind
    // finds a little extra, so the field never strings out.
    var gap = totalProgress - playerProgress;
    var band = 1;
    if (gap > 0) band = 1 - (1 - 0.93) * Math.min(1, gap / 260);
    else band = 1 + (1.07 - 1) * Math.min(1, -gap / 260);
    targetSpeed *= band;

    var drive = { up: false, down: false, left: false, right: false, handbrake: false };
    if (car.speed < targetSpeed) drive.up = true;
    else if (car.speed > targetSpeed + 25) drive.down = true;
    if (diff > 0.06) drive.right = true;
    else if (diff < -0.06) drive.left = true;
    // A very sharp turn at speed: lift the handbrake for a slide.
    if (Math.abs(diff) > 0.55 && car.speed > 200 && car.def.drift > 0.6) {
      drive.handbrake = true;
    }
    car.brakeLight = drive.down;
    return drive;
  }

  // The same steering brain, used by the screenshot autopilot for the player.
  function autopilotDrive(car, track, rng) {
    return aiDrive(car, track, car.lap.progress, car.lap.progress, rng);
  }

  // Race order by total progress (laps + arc length). Returns car indices,
  // best first.
  function raceOrder(cars) {
    var idx = cars.map(function (c, i) { return i; });
    idx.sort(function (a, b) {
      var pa = (cars[a].lap.lap - 1) * 100000 + cars[a].lap.progress;
      var pb = (cars[b].lap.lap - 1) * 100000 + cars[b].lap.progress;
      if (cars[a].lap.finished && !cars[b].lap.finished) return -1;
      if (!cars[a].lap.finished && cars[b].lap.finished) return 1;
      if (cars[a].lap.finished && cars[b].lap.finished) return cars[a].lap.finishTime - cars[b].lap.finishTime;
      return pb - pa;
    });
    return idx;
  }

  function positionOf(cars, car) {
    var order = raceOrder(cars);
    return order.indexOf(cars.indexOf(car)) + 1;
  }

  global.EmberCars = {
    createCar: createCar,
    placeOnGrid: placeOnGrid,
    cornerSpeed: cornerSpeed,
    aiDrive: aiDrive,
    autopilotDrive: autopilotDrive,
    raceOrder: raceOrder,
    positionOf: positionOf,
  };
})(typeof window !== 'undefined' ? window : globalThis);
