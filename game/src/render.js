// All drawing: the volcanic island, the asphalt loop, the cars, the smoke
// and sparks, and every screen (menu, countdown, HUD, results).
(function (global) {
  'use strict';

  var HUD_H = 58;

  function fmtTime(ms) {
    if (!ms || ms <= 0) return '--:--.---';
    var total = Math.floor(ms);
    var m = Math.floor(total / 60000);
    var s = Math.floor((total % 60000) / 1000);
    var c = total % 1000;
    return (m > 0 ? m + ':' : '') + (s < 10 && m > 0 ? '0' : '') + s + '.' + ('00' + c).slice(-3);
  }

  function fmtClock(ms) {
    var total = Math.floor(ms);
    var m = Math.floor(total / 60000);
    var s = Math.floor((total % 60000) / 1000);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  // ---- world ---------------------------------------------------------------

  function drawIsland(ctx, config, track, t) {
    var W = config.WORLD_W;
    var H = config.WORLD_H;
    // Sea and sand.
    var sea = ctx.createLinearGradient(0, 0, 0, H);
    sea.addColorStop(0, '#0d2b3d');
    sea.addColorStop(1, '#0a1f2e');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, W, H);
    // Island rock: a big rounded blob the track loops around.
    ctx.fillStyle = '#3a2a22';
    ctx.beginPath();
    ctx.ellipse(640, 385, 560, 300, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#46332a';
    ctx.beginPath();
    ctx.ellipse(640, 385, 520, 268, 0, 0, Math.PI * 2);
    ctx.fill();
    // Rocky texture: speckles.
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (var i = 0; i < 90; i++) {
      var a = i * 2.39996;
      var r = 180 + (i * 53) % 330;
      ctx.beginPath();
      ctx.arc(640 + Math.cos(a) * r * 1.15, 385 + Math.sin(a) * r * 0.62, 3 + (i % 5), 0, Math.PI * 2);
      ctx.fill();
    }
    drawLavaStream(ctx, config, t);
    drawCrater(ctx, config, t);
  }

  function drawCrater(ctx, config, t) {
    var c = config.CRATER;
    var pulse = 0.75 + 0.25 * Math.sin(t * 2.2);
    // Glow halo.
    var glow = ctx.createRadialGradient(c.x, c.y, 10, c.x, c.y, c.rx + 70);
    glow.addColorStop(0, 'rgba(255,110,20,' + (0.55 * pulse) + ')');
    glow.addColorStop(0.6, 'rgba(255,60,10,0.18)');
    glow.addColorStop(1, 'rgba(255,60,10,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, c.rx + 70, c.ry + 60, 0, 0, Math.PI * 2);
    ctx.fill();
    // Lava pool.
    var lava = ctx.createRadialGradient(c.x, c.y, 8, c.x, c.y, c.rx);
    lava.addColorStop(0, '#ffe14d');
    lava.addColorStop(0.45, '#ff7a1a');
    lava.addColorStop(1, '#c81e00');
    ctx.fillStyle = lava;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    // Bubbling crust cracks.
    ctx.strokeStyle = 'rgba(120,10,0,0.55)';
    ctx.lineWidth = 3;
    for (var i = 0; i < 7; i++) {
      var a0 = i * 0.9 + Math.sin(t * 0.7 + i) * 0.15;
      ctx.beginPath();
      ctx.moveTo(c.x + Math.cos(a0) * c.rx * 0.25, c.y + Math.sin(a0) * c.ry * 0.25);
      ctx.lineTo(c.x + Math.cos(a0 + 0.5) * c.rx * 0.8, c.y + Math.sin(a0 + 0.5) * c.ry * 0.8);
      ctx.stroke();
    }
    // Crater rim.
    ctx.strokeStyle = '#241811';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, c.rx + 7, c.ry + 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MT. EMBER', c.x, c.y + 5);
  }

  function drawLavaStream(ctx, config, t) {
    var s = config.LAVA_STREAM;
    ctx.save();
    ctx.strokeStyle = '#ff6a00';
    ctx.lineWidth = 26;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
    ctx.stroke();
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
    ctx.stroke();
    ctx.restore();
  }

  function drawTrack(ctx, config, track, t) {
    var pts = track.samples;
    var n = track.count;
    // Asphalt ribbon.
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#2b2f36';
    ctx.lineWidth = config.TRACK_HALF * 2;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < n; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.stroke();
    // Asphalt centre shading.
    ctx.strokeStyle = '#33383f';
    ctx.lineWidth = config.TRACK_HALF * 2 - 16;
    ctx.stroke();
    // Edge lines: white outside, red/white kerb on the hairpin and chicane.
    ctx.strokeStyle = '#e8e8e8';
    ctx.lineWidth = 3;
    drawOffsetLine(ctx, track, config.TRACK_HALF - 4);
    drawOffsetLine(ctx, track, -(config.TRACK_HALF - 4));
    // Centre dashes.
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.setLineDash([18, 26]);
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var j = 1; j < n; j++) ctx.lineTo(pts[j][0], pts[j][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
    drawBridge(ctx, config, track);
    drawStartLine(ctx, track);
    drawBrakeZones(ctx, track);
  }

  function drawOffsetLine(ctx, track, offset) {
    var pts = track.samples;
    var n = track.count;
    ctx.beginPath();
    for (var i = 0; i <= n; i++) {
      var k = i % n;
      var h = track.heading[k];
      var x = pts[k][0] + -Math.sin(h) * offset;
      var y = pts[k][1] + Math.cos(h) * offset;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  function drawBridge(ctx, config, track) {
    // Planks over the lava stream where the track crosses it.
    var p = track.pointAt(track.bridgeS);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.fillStyle = '#6b4a2b';
    ctx.fillRect(-34, -config.TRACK_HALF - 2, 68, (config.TRACK_HALF + 2) * 2);
    ctx.strokeStyle = '#3d2a17';
    ctx.lineWidth = 2;
    for (var i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 10, -config.TRACK_HALF - 2);
      ctx.lineTo(i * 10, config.TRACK_HALF + 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-34, -config.TRACK_HALF - 2);
    ctx.lineTo(34, -config.TRACK_HALF - 2);
    ctx.moveTo(-34, config.TRACK_HALF + 2);
    ctx.lineTo(34, config.TRACK_HALF + 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawStartLine(ctx, track) {
    var s = track.start;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle + Math.PI / 2);
    // Chequered finish line across the asphalt.
    var w = 88;
    var cell = 11;
    for (var r = 0; r < 2; r++) {
      for (var c = 0; c < w / cell; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#111111';
        ctx.fillRect(-w / 2 + c * cell, -11 + r * cell, cell, cell);
      }
    }
    ctx.restore();
  }

  function drawBrakeZones(ctx, track) {
    // Chevron boards before the hairpin and the chicane: brake early, win time.
    var spots = [0.84, 0.42];
    ctx.save();
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (var i = 0; i < spots.length; i++) {
      var p = track.pointAt(track.total * spots[i]);
      ctx.save();
      ctx.translate(p.x, p.y - 58);
      ctx.fillStyle = '#111';
      ctx.fillRect(-26, -13, 52, 26);
      ctx.fillStyle = '#ffd23e';
      ctx.fillText('BRAKE', 0, 4);
      ctx.restore();
    }
    ctx.restore();
  }

  // ---- cars ---------------------------------------------------------------

  function drawCar(ctx, car, t, isPlayer) {
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(2, 3, 17, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    var def = car.def;
    // Body.
    ctx.fillStyle = def.color;
    roundRect(ctx, -15, -8, 30, 16, 5);
    ctx.fill();
    ctx.strokeStyle = def.dark;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Nose stripe.
    ctx.fillStyle = def.dark;
    ctx.fillRect(8, -8, 4, 16);
    // Cockpit + windshield.
    ctx.fillStyle = '#101418';
    roundRect(ctx, -4, -6, 10, 12, 3);
    ctx.fill();
    ctx.fillStyle = '#9fd8ff';
    ctx.fillRect(2, -5, 3, 10);
    // Rear wing.
    ctx.fillStyle = def.dark;
    ctx.fillRect(-15, -10, 4, 20);
    // Wheels.
    ctx.fillStyle = '#0c0c0c';
    ctx.fillRect(-10, -10, 7, 3);
    ctx.fillRect(-10, 7, 7, 3);
    ctx.fillRect(7, -10, 7, 3);
    ctx.fillRect(7, 7, 7, 3);
    // Brake lights.
    if (car.brakeLight || car.speed < 5) {
      ctx.fillStyle = '#ff2211';
      ctx.fillRect(-16, -6, 2, 4);
      ctx.fillRect(-16, 2, 2, 4);
    }
    // Player marker: a gold chevron above the car.
    if (isPlayer) {
      ctx.rotate(-car.angle);
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.moveTo(0, -24 - Math.sin(t * 5) * 2);
      ctx.lineTo(-6, -32 - Math.sin(t * 5) * 2);
      ctx.lineTo(6, -32 - Math.sin(t * 5) * 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ---- effects --------------------------------------------------------------

  function drawTireMarks(ctx, marks) {
    ctx.save();
    ctx.strokeStyle = 'rgba(10,10,10,0.5)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (var i = 0; i < marks.length; i++) {
      var m = marks[i];
      ctx.globalAlpha = m.life;
      ctx.beginPath();
      ctx.moveTo(m.x1, m.y1);
      ctx.lineTo(m.x2, m.y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawParticles(ctx, particles) {
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      if (p.kind === 'smoke') {
        ctx.fillStyle = 'rgba(220,220,220,' + (0.5 * p.life) + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1.6 - p.life * 0.6), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'spark') {
        ctx.fillStyle = 'rgba(255,200,60,' + p.life + ')';
        ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
      } else if (p.kind === 'dust') {
        ctx.fillStyle = 'rgba(190,170,140,' + (0.4 * p.life) + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawSpeedLines(ctx, car, config) {
    if (car.speed < 300) return;
    var a = (car.speed - 300) / 140;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.25 * a) + ')';
    ctx.lineWidth = 2;
    for (var i = 0; i < 8; i++) {
      var ang = car.angle + Math.PI + (i - 4) * 0.35;
      var r0 = 60 + (i * 37) % 80;
      var x1 = car.x + Math.cos(ang) * r0;
      var y1 = car.y + Math.sin(ang) * r0;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + Math.cos(ang) * 26, y1 + Math.sin(ang) * 26);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---- HUD ------------------------------------------------------------------

  function drawHud(ctx, game) {
    var W = 1280;
    var player = game.cars[0];
    var pos = game.position;
    ctx.save();
    // Top bar.
    ctx.fillStyle = 'rgba(8,10,14,0.82)';
    ctx.fillRect(0, 0, W, HUD_H);
    ctx.fillStyle = '#ff6a1a';
    ctx.fillRect(0, HUD_H - 3, W, 3);
    ctx.textBaseline = 'middle';
    // Lap.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('LAP ' + Math.min(game.config.LAPS, player.lap.lap) + '/' + game.config.LAPS, 18, 28);
    ctx.fillStyle = '#ffb37a';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('BEST ' + fmtTime(player.lap.bestLapTime), 18, 48);
    // Position, centre.
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('P' + pos + '/6', 640, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('LAST ' + fmtTime(player.lap.lastLapTime), 640, 48);
    // Speed, right.
    var kmh = Math.round(player.speed * game.config.KMH);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(kmh + '', 1150, 26);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = '#ffb37a';
    ctx.fillText('km/h', 1150, 48);
    // Timer.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(fmtClock(game.raceTime), 1262, 20);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = '#9fb3c8';
    ctx.fillText('R restart · P pause', 1262, 44);
    // Speed bar under the top bar.
    var frac = Math.min(1, player.speed / 445);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(1080, HUD_H + 6, 180, 5);
    ctx.fillStyle = player.drifting ? '#ff8a00' : '#3ec6ff';
    ctx.fillRect(1080, HUD_H + 6, 180 * frac, 5);
    if (player.drifting) {
      ctx.fillStyle = '#ff8a00';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('DRIFT!', 1260, HUD_H + 24);
    }
    ctx.restore();
  }

  function drawCountdown(ctx, game) {
    var lights = game.countdownLights;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(8,10,14,0.75)';
    ctx.fillRect(520, 150, 240, 120);
    ctx.strokeStyle = '#ff6a1a';
    ctx.lineWidth = 3;
    ctx.strokeRect(520, 150, 240, 120);
    for (var i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(580 + i * 60, 200, 22, 0, Math.PI * 2);
      ctx.fillStyle = i < lights ? '#ff2211' : '#3a1210';
      ctx.fill();
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(game.countdownText, 640, 245);
    ctx.restore();
  }

  function drawMenu(ctx, game) {
    var cfg = game.config;
    ctx.save();
    ctx.fillStyle = 'rgba(5,8,12,0.72)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6a1a';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('EMBER GP', 640, 150);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('— VOLCANO LOOP —', 640, 195);
    ctx.fillStyle = '#ffffff';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('3 laps around Mt. Ember · 6 cars · brake early, drift the chicane', 640, 235);
    // Car select.
    var sel = game.selectedCar;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText('CHOOSE YOUR CAR  ( ← → or click )', 640, 285);
    for (var i = 0; i < cfg.CARS.length; i++) {
      var def = cfg.CARS[i];
      var x = 640 + (i - 2.5) * 150 - 60;
      var y = 310;
      var chosen = i === sel;
      ctx.fillStyle = chosen ? 'rgba(255,210,62,0.25)' : 'rgba(255,255,255,0.06)';
      ctx.fillRect(x, y, 120, 110);
      ctx.strokeStyle = chosen ? '#ffd23e' : '#555';
      ctx.lineWidth = chosen ? 3 : 1;
      ctx.strokeRect(x, y, 120, 110);
      // Mini car top-down.
      ctx.save();
      ctx.translate(x + 60, y + 42);
      ctx.fillStyle = def.color;
      roundRect(ctx, -24, -10, 48, 20, 6);
      ctx.fill();
      ctx.fillStyle = '#101418';
      roundRect(ctx, -6, -7, 14, 14, 3);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText(def.name, x + 60, y + 78);
      ctx.fillStyle = '#ffb37a';
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(def.desc, x + 60, y + 97);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('Press ENTER or click to race', 640, 480);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#c8d4e0';
    ctx.fillText('↑/W accelerate · ↓/S brake · ←→/AD steer · SPACE handbrake drift', 640, 520);
    ctx.fillText('R instant restart · P pause · first across the line after 3 laps wins', 640, 548);
    ctx.fillStyle = '#ff8a00';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('Best lap is saved on this machine.', 640, 590);
    ctx.restore();
  }

  function drawResults(ctx, game) {
    var order = game.resultsOrder;
    ctx.save();
    ctx.fillStyle = 'rgba(5,8,12,0.78)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center';
    var playerPos = game.resultsOrder.indexOf(0) + 1;
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText(playerPos === 1 ? 'YOU WIN THE EMBER GP!' : 'RACE COMPLETE — P' + playerPos + '/6', 640, 130);
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px system-ui, sans-serif';
    var player = game.cars[0];
    ctx.fillText('Total time ' + fmtTime(player.lap.totalRaceTime) + '   ·   Best lap ' + fmtTime(player.lap.bestLapTime), 640, 175);
    // Results table.
    var y0 = 225;
    ctx.font = 'bold 20px system-ui, sans-serif';
    for (var i = 0; i < order.length; i++) {
      var car = game.cars[order[i]];
      var y = y0 + i * 44;
      ctx.fillStyle = i === 0 ? 'rgba(255,210,62,0.18)' : 'rgba(255,255,255,0.05)';
      ctx.fillRect(390, y - 24, 500, 38);
      ctx.fillStyle = car.def.color;
      ctx.fillRect(402, y - 14, 22, 12);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.fillText('P' + (i + 1), 435, y);
      ctx.fillText(car.isPlayer ? car.def.name + '  (YOU)' : car.name, 490, y);
      ctx.textAlign = 'right';
      var timeText = car.lap.finished ? fmtTime(car.lap.finishTime) : 'DNF';
      ctx.fillText(timeText, 868, y);
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('Press R to race again', 640, y0 + order.length * 44 + 30);
    ctx.restore();
  }

  function drawPaused(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(5,8,12,0.6)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', 640, 340);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Press P to resume · R to restart', 640, 385);
    ctx.restore();
  }

  global.EmberRender = {
    fmtTime: fmtTime,
    fmtClock: fmtClock,
    drawIsland: drawIsland,
    drawTrack: drawTrack,
    drawCar: drawCar,
    drawTireMarks: drawTireMarks,
    drawParticles: drawParticles,
    drawSpeedLines: drawSpeedLines,
    drawHud: drawHud,
    drawCountdown: drawCountdown,
    drawMenu: drawMenu,
    drawResults: drawResults,
    drawPaused: drawPaused,
  };
})(typeof window !== 'undefined' ? window : globalThis);
