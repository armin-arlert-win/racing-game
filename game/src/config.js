// Ember GP — Volcano Loop: every constant that shapes the game.
// World is one fixed 1280x720 view: the whole circuit is visible at once,
// so a single screenshot always shows the track, the cars and the HUD.
(function (global) {
  'use strict';

  var WORLD_W = 1280;
  var WORLD_H = 720;
  var TRACK_HALF = 44; // half the asphalt width, in world pixels
  var CAR_W = 30; // car body length (top-down)
  var CAR_H = 16; // car body width
  var LAPS = 3;
  var KMH = 0.45; // displayed km/h per world pixel-per-second

  // Circuit centreline, clockwise from the start straight. The loop wraps a
  // volcanic island: a tight hairpin on the left, a sweeping top straight,
  // and an S-chicane down the crater's right edge.
  var CONTROL_POINTS = [
    [180, 600], [560, 600], [980, 600], [1120, 585],
    [1175, 520], [1150, 420], [1065, 335], [975, 385],
    [935, 285], [855, 185], [640, 150], [420, 160],
    [280, 220], [190, 300], [148, 400], [168, 500],
  ];

  // The volcano crater the track circles: an ellipse of glowing lava.
  var CRATER = { x: 640, y: 385, rx: 185, ry: 135 };

  // A lava stream the track crosses on a bridge near the top-right sweep.
  var LAVA_STREAM = { x1: 830, y1: 120, x2: 905, y2: 255 };

  // Six cars, each with its own silhouette colour and handling character.
  // grip: how hard it holds a line. drift: how easily the tail steps out.
  // topSpeed: px/s. accel: px/s^2. braking: px/s^2.
  var CARS = [
    { name: 'EMBER', color: '#ff4d2e', dark: '#a11f0e', grip: 0.92, drift: 0.55, topSpeed: 430, accel: 300, braking: 520, desc: 'Balanced rocket' },
    { name: 'ASHFALCON', color: '#ffd23e', dark: '#a67c00', grip: 0.98, drift: 0.35, topSpeed: 405, accel: 330, braking: 560, desc: 'High grip, late braker' },
    { name: 'LAVAWASP', color: '#ff8a00', dark: '#9c5200', grip: 0.80, drift: 0.95, topSpeed: 445, accel: 285, braking: 480, desc: 'Drift king, top speed' },
    { name: 'OBSIDIAN', color: '#3ec6ff', dark: '#0f6ea6', grip: 0.88, drift: 0.65, topSpeed: 420, accel: 315, braking: 540, desc: 'Smooth all-rounder' },
    { name: 'MAGMA', color: '#c95bff', dark: '#7a1fa6', grip: 0.84, drift: 0.80, topSpeed: 435, accel: 295, braking: 500, desc: 'Wild, fast, loose' },
    { name: 'CINDER', color: '#7dff5e', dark: '#3d8f1d', grip: 0.95, drift: 0.45, topSpeed: 400, accel: 360, braking: 580, desc: 'Quick off the line' },
  ];

  var AI_NAMES = ['VEX', 'NOVA', 'ORIN', 'SABLE', 'KIP'];

  // Rubber-band: AI ahead of the player loses a little pace, AI behind gains
  // a little, so the field stays close for the whole race.
  var RUBBER_AHEAD = 0.93;
  var RUBBER_BEHIND = 1.07;
  var RUBBER_RANGE = 260; // progress px over which the band fades in

  var CONFIG = {
    WORLD_W: WORLD_W,
    WORLD_H: WORLD_H,
    TRACK_HALF: TRACK_HALF,
    CAR_W: CAR_W,
    CAR_H: CAR_H,
    LAPS: LAPS,
    KMH: KMH,
    CONTROL_POINTS: CONTROL_POINTS,
    CRATER: CRATER,
    LAVA_STREAM: LAVA_STREAM,
    CARS: CARS,
    AI_NAMES: AI_NAMES,
    RUBBER_AHEAD: RUBBER_AHEAD,
    RUBBER_BEHIND: RUBBER_BEHIND,
    RUBBER_RANGE: RUBBER_RANGE,
  };

  global.EmberConfig = CONFIG;
})(typeof window !== 'undefined' ? window : globalThis);
