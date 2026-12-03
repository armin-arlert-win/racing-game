// Seeded random numbers (mulberry32) so screenshot runs are deterministic:
// the same seed always replays the same race.
(function (global) {
  'use strict';

  function makeRng(seed) {
    var s = (seed >>> 0) || 1;
    return function next() {
      s |= 0;
      s = (s + 0x6d2b79f5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function range(rng, lo, hi) {
    return lo + rng() * (hi - lo);
  }

  function pick(rng, list) {
    return list[Math.floor(rng() * list.length)];
  }

  // A deterministic hash of a short string, for turning a seed word into a number.
  function hashString(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  global.EmberRandom = { makeRng: makeRng, range: range, pick: pick, hashString: hashString };
})(typeof window !== 'undefined' ? window : globalThis);
