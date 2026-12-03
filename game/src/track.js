// The Volcano Loop circuit: a closed Catmull-Rom spline through the control
// points, sampled into a dense polyline. Everything lap- and position-related
// is measured as arc length along that polyline.
(function (global) {
  'use strict';

  var SEGMENTS_PER_SPAN = 75;

  function catmullRom(p0, p1, p2, p3, t) {
    var t2 = t * t;
    var t3 = t2 * t;
    return [
      0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
      0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
    ];
  }

  function buildTrack(config) {
    var pts = config.CONTROL_POINTS;
    var n = pts.length;
    var samples = [];
    for (var i = 0; i < n; i++) {
      var p0 = pts[(i - 1 + n) % n];
      var p1 = pts[i];
      var p2 = pts[(i + 1) % n];
      var p3 = pts[(i + 2) % n];
      for (var j = 0; j < SEGMENTS_PER_SPAN; j++) {
        samples.push(catmullRom(p0, p1, p2, p3, j / SEGMENTS_PER_SPAN));
      }
    }
    var count = samples.length;
    var cum = new Float64Array(count + 1);
    var total = 0;
    for (var k = 0; k < count; k++) {
      var a = samples[k];
      var b = samples[(k + 1) % count];
      total += Math.hypot(b[0] - a[0], b[1] - a[1]);
      cum[k + 1] = total;
    }
    // Heading at each sample, from the next sample.
    var heading = new Float64Array(count);
    for (var h = 0; h < count; h++) {
      var p = samples[h];
      var q = samples[(h + 1) % count];
      heading[h] = Math.atan2(q[1] - p[1], q[0] - p[0]);
    }
    // Curvature at each sample: heading change per pixel, smoothed over ±10
    // samples so one kink does not spike the value.
    var curve = new Float64Array(count);
    for (var c = 0; c < count; c++) {
      var d = heading[(c + 10) % count] - heading[(c - 10 + count) % count];
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      var arc = (cum[(c + 10) % count + 1] - cum[(c - 10 + count) % count + 1] + total) % total;
      if (arc <= 0) arc = 20;
      curve[c] = d / arc;
    }

    function wrapS(s) {
      s = s % total;
      return s < 0 ? s + total : s;
    }

    function indexAt(s) {
      s = wrapS(s);
      // Binary search over cumulative lengths.
      var lo = 0;
      var hi = count;
      while (lo < hi) {
        var mid = (lo + hi) >> 1;
        if (cum[mid + 1] < s) lo = mid + 1;
        else hi = mid;
      }
      return lo % count;
    }

    function pointAt(s) {
      var i = indexAt(s);
      return { x: samples[i][0], y: samples[i][1], angle: heading[i], index: i, curve: curve[i] };
    }

    // Nearest sample to a world point. With a hint (the previous nearest
    // index) only a window around it is searched: where the track doubles
    // back on itself (the hairpin) a global search would jump to the other
    // arm and the lap tracker would wedge. Without a hint, or when the car
    // is far from the window, fall back to the full search.
    function nearest(x, y, hint) {
      var WINDOW = 90;
      if (hint !== undefined && hint !== null) {
        var best = -1;
        var bestD = Infinity;
        for (var w = -WINDOW; w <= WINDOW; w++) {
          var i = (hint + w + count) % count;
          var dx = samples[i][0] - x;
          var dy = samples[i][1] - y;
          var d = dx * dx + dy * dy;
          if (d < bestD) {
            bestD = d;
            best = i;
          }
        }
        if (bestD < 70 * 70) {
          return { index: best, s: cum[best], dist: Math.sqrt(bestD), x: samples[best][0], y: samples[best][1], angle: heading[best] };
        }
      }
      var gbest = -1;
      var gbestD = Infinity;
      for (var j = 0; j < count; j++) {
        var gx = samples[j][0] - x;
        var gy = samples[j][1] - y;
        var gd = gx * gx + gy * gy;
        if (gd < gbestD) {
          gbestD = gd;
          gbest = j;
        }
      }
      return { index: gbest, s: cum[gbest], dist: Math.sqrt(gbestD), x: samples[gbest][0], y: samples[gbest][1], angle: heading[gbest] };
    }

    function isOnTrack(x, y, hint) {
      return nearest(x, y, hint).dist <= config.TRACK_HALF + 6;
    }

    // Where the lava stream crosses the track (for the bridge drawing).
    var bridgeAt = -1;
    var stream = config.LAVA_STREAM;
    var bestBridge = Infinity;
    for (var m = 0; m < count; m++) {
      var mx = (stream.x1 + stream.x2) / 2;
      var my = (stream.y1 + stream.y2) / 2;
      var dd = Math.hypot(samples[m][0] - mx, samples[m][1] - my);
      if (dd < bestBridge) {
        bestBridge = dd;
        bridgeAt = m;
      }
    }

    return {
      samples: samples,
      count: count,
      total: total,
      halfWidth: config.TRACK_HALF,
      cum: cum,
      heading: heading,
      curve: curve,
      wrapS: wrapS,
      indexAt: indexAt,
      pointAt: pointAt,
      nearest: nearest,
      isOnTrack: isOnTrack,
      bridgeIndex: bridgeAt,
      bridgeS: cum[bridgeAt],
      start: { x: samples[0][0], y: samples[0][1], angle: heading[0] },
    };
  }

  // Lap bookkeeping for one car: continuous progress, checkpointed laps.
  function createLapTracker(track) {
    return {
      progress: 0, // arc length along the current lap
      lap: 1,
      lapStartTime: 0,
      lastLapTime: 0,
      bestLapTime: 0,
      totalRaceTime: 0,
      finished: false,
      finishTime: 0,
      midPassed: false, // passed the far checkpoint this lap (anti-cut)
      prevIndex: 0,
    };
  }

  // Advance a car's lap tracker from its world position. Returns 'lap' when a
  // lap completes, 'finish' when the race distance is done, else null.
  function updateLap(track, tracker, x, y, now, maxStep, lapsTotal) {
    var near = track.nearest(x, y, tracker.prevIndex);
    var s = near.s;
    var prev = tracker.prevIndex;
    var delta = s - track.cum[prev];
    var total = track.total;
    // Wrap the delta into [-total/2, total/2].
    if (delta > total / 2) delta -= total;
    if (delta < -total / 2) delta += total;
    // A jump bigger than the car could have driven is a teleport across the
    // infield: ignore it, so cutting the crater never counts as progress —
    // but re-sync the hint so the tracker never wedges on a stale index.
    if (Math.abs(delta) > maxStep) {
      tracker.prevIndex = near.index;
      return null;
    }
    tracker.progress += delta;
    tracker.prevIndex = near.index;
    // Far checkpoint: halfway round, on the top straight.
    if (!tracker.midPassed && tracker.progress > total * 0.42 && tracker.progress < total * 0.62) {
      tracker.midPassed = true;
    }
    if (tracker.progress >= total) {
      tracker.progress -= total;
      if (!tracker.midPassed) {
        // Crossed the line without the checkpoint: the lap does not count,
        // but the car keeps going and can earn the next one.
        return null;
      }
      tracker.midPassed = false;
      var lapTime = now - tracker.lapStartTime;
      tracker.lapStartTime = now;
      tracker.lastLapTime = lapTime;
      if (tracker.bestLapTime === 0 || lapTime < tracker.bestLapTime) tracker.bestLapTime = lapTime;
      tracker.lap += 1;
      if (tracker.lap > lapsTotal) {
        tracker.finished = true;
        tracker.finishTime = now;
        tracker.totalRaceTime = now;
        return 'finish';
      }
      return 'lap';
    }
    if (tracker.progress < -total * 0.5) tracker.progress = -total * 0.5;
    return null;
  }

  global.EmberTrack = { buildTrack: buildTrack, createLapTracker: createLapTracker, updateLap: updateLap };
})(typeof window !== 'undefined' ? window : globalThis);
