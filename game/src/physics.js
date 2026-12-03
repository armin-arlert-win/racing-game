// Car physics: arcade bicycle-ish model with drift. Velocity is a vector;
// steering turns the heading, grip pulls the velocity back toward the
// heading. The handbrake kills grip so the tail steps out and the car slides.
(function (global) {
  'use strict';

  var WALL_MARGIN = 10; // car centre must stay this far inside the asphalt edge
  var OFFTRACK_DRAG = 0.55; // extra drag per second off the asphalt
  var WALL_BOUNCE = 0.35;

  function stepCar(car, drive, track, dt, fx) {
    var def = car.def;
    var fxDir = Math.cos(car.angle);
    var fyDir = Math.sin(car.angle);
    // Split velocity into forward and sideways parts.
    var vForward = car.vx * fxDir + car.vy * fyDir;
    var vSide = -car.vx * fyDir + car.vy * fxDir;

    // Throttle / brake / reverse.
    if (drive.up) vForward += def.accel * dt;
    if (drive.down) {
      if (vForward > 20) vForward -= def.braking * dt;
      else vForward -= def.accel * 0.45 * dt; // reverse
    }
    // Rolling drag + a top-speed wall.
    vForward -= vForward * 0.22 * dt;
    if (vForward > def.topSpeed) vForward = def.topSpeed;
    if (vForward < -120) vForward = -120;

    var drifting = drive.handbrake && Math.abs(vForward) > 90;
    // Steering: sharper at low speed, gentler flat-out; reversed in reverse.
    var steerRange = 4.2 - Math.min(2.0, Math.abs(vForward) / 220);
    var steer = (drive.left ? -1 : 0) + (drive.right ? 1 : 0);
    var steerRate = steer * steerRange * Math.min(1, Math.abs(vForward) / 140 + 0.25);
    if (vForward < 0) steerRate = -steerRate;
    if (drifting) steerRate *= 1.7; // handbrake lets the nose swing round
    car.angle += steerRate * dt;

    // Grip: sideways velocity decays toward zero. Drifting or off-track
    // grip is weak, so the car slides and leaves marks.
    var onTrack = track.isOnTrack(car.x, car.y, car.nearIndex);
    var grip = def.grip;
    if (drifting) grip = def.grip * (1 - def.drift * 0.82);
    if (!onTrack) grip *= 0.45;
    var gripRate = Math.exp(-grip * 7.5 * dt);
    vSide *= gripRate;
    if (drifting) {
      // The slide bleeds a little speed but keeps the car moving.
      vForward *= Math.exp(-0.12 * dt);
    }

    // Rebuild the velocity vector from the (possibly new) heading.
    var nx = Math.cos(car.angle);
    var ny = Math.sin(car.angle);
    car.vx = nx * vForward - ny * vSide;
    car.vy = ny * vForward + nx * vSide;
    car.x += car.vx * dt;
    car.y += car.vy * dt;
    car.speed = Math.hypot(car.vx, car.vy);
    car.drifting = drifting;
    car.offTrack = !onTrack;

    // Off-track: gravel and grass drag the car down hard.
    if (!onTrack) {
      car.vx *= Math.exp(-OFFTRACK_DRAG * dt);
      car.vy *= Math.exp(-OFFTRACK_DRAG * dt);
      car.speed = Math.hypot(car.vx, car.vy);
      if (car.speed > 60 && fx) fx.dust(car.x, car.y);
    }

    // Wall: the asphalt edge pushes the car back and scrubs speed.
    var near = track.nearest(car.x, car.y, car.nearIndex);
    car.nearIndex = near.index;
    var maxDist = track.halfWidth - WALL_MARGIN;
    if (near.dist > maxDist) {
      var px = (car.x - near.x) / near.dist;
      var py = (car.y - near.y) / near.dist;
      var push = near.dist - maxDist;
      car.x -= px * push;
      car.y -= py * push;
      var vOut = car.vx * px + car.vy * py;
      if (vOut > 0) {
        car.vx -= px * vOut * (1 + WALL_BOUNCE);
        car.vy -= py * vOut * (1 + WALL_BOUNCE);
        car.speed = Math.hypot(car.vx, car.vy);
        if (vOut > 80 && fx) fx.spark(car.x + px * 14, car.y + py * 14, vOut);
      }
    }

    // Drift effects: tyre marks at the rear wheels, smoke at the tail.
    if (drifting && fx) {
      var rx = car.x - Math.cos(car.angle) * 12;
      var ry = car.y - Math.sin(car.angle) * 12;
      var sideX = -Math.sin(car.angle);
      var sideY = Math.cos(car.angle);
      fx.tireMark(rx + sideX * 6, ry + sideY * 6, rx - sideX * 6, ry - sideY * 6);
      if (Math.random() < 0.6) fx.smoke(rx, ry);
      car.driftTime = (car.driftTime || 0) + dt;
    } else {
      car.driftTime = 0;
    }
    return car;
  }

  global.EmberPhysics = { stepCar: stepCar };
})(typeof window !== 'undefined' ? window : globalThis);
