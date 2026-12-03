// Synthesised sound only (WebAudio, no audio files): engine hum, skid,
// countdown beeps and the wall thud. Starts on the first user gesture.
(function (global) {
  'use strict';

  function createAudio() {
    var ctx = null;
    var engineOsc = null;
    var engineOsc2 = null;
    var engineGain = null;
    var skidGain = null;
    var muted = false;

    function ensure() {
      if (ctx) return true;
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        ctx = new AC();
        // Engine: two detuned saws through a low-pass, pitch follows speed.
        engineOsc = ctx.createOscillator();
        engineOsc.type = 'sawtooth';
        engineOsc2 = ctx.createOscillator();
        engineOsc2.type = 'square';
        var filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 900;
        engineGain = ctx.createGain();
        engineGain.gain.value = 0;
        engineOsc.connect(filter);
        engineOsc2.connect(filter);
        filter.connect(engineGain);
        engineGain.connect(ctx.destination);
        engineOsc.start();
        engineOsc2.start();
        // Skid: looped white noise through a band-pass.
        var len = ctx.sampleRate * 1;
        var buf = ctx.createBuffer(1, len, ctx.sampleRate);
        var data = buf.getChannelData(0);
        for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        var noise = ctx.createBufferSource();
        noise.buffer = buf;
        noise.loop = true;
        var band = ctx.createBiquadFilter();
        band.type = 'bandpass';
        band.frequency.value = 1100;
        skidGain = ctx.createGain();
        skidGain.gain.value = 0;
        noise.connect(band);
        band.connect(skidGain);
        skidGain.connect(ctx.destination);
        noise.start();
      } catch (e) {
        ctx = null;
        return false;
      }
      return true;
    }

    function resume() {
      if (ensure() && ctx.state === 'suspended') ctx.resume();
    }

    function setEngine(speedFrac, racing) {
      if (!ctx || muted) return;
      var target = racing ? 0.05 + speedFrac * 0.06 : 0;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.1);
      var freq = 55 + speedFrac * 165;
      engineOsc.frequency.setTargetAtTime(freq, ctx.currentTime, 0.08);
      engineOsc2.frequency.setTargetAtTime(freq * 1.5 + 3, ctx.currentTime, 0.08);
    }

    function setSkid(on) {
      if (!ctx || muted) return;
      skidGain.gain.setTargetAtTime(on ? 0.09 : 0, ctx.currentTime, 0.05);
    }

    function beep(freq, dur, when) {
      if (!ensure() || muted) return;
      var t0 = ctx.currentTime + (when || 0);
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.22, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    }

    function thud(strength) {
      if (!ensure() || muted) return;
      var t0 = ctx.currentTime;
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(120, t0);
      o.frequency.exponentialRampToValueAtTime(45, t0 + 0.12);
      g.gain.setValueAtTime(Math.min(0.4, 0.1 + strength * 0.001), t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.15);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t0);
      o.stop(t0 + 0.2);
    }

    function toggleMute() {
      muted = !muted;
      if (ctx && engineGain) engineGain.gain.value = 0;
      return muted;
    }

    return { ensure: ensure, resume: resume, setEngine: setEngine, setSkid: setSkid, beep: beep, thud: thud, toggleMute: toggleMute };
  }

  global.EmberAudio = { createAudio: createAudio };
})(typeof window !== 'undefined' ? window : globalThis);
