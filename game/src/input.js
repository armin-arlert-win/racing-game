// Keyboard + mouse input: one shared state object the game loop reads.
// Arrow keys / WASD drive, Space is the handbrake, R restarts, P pauses.
(function (global) {
  'use strict';

  var KEYS = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'handbrake',
    KeyR: 'restart',
    KeyP: 'pause',
    Enter: 'confirm',
    Escape: 'escape',
  };

  function createInput() {
    var state = {
      up: false, down: false, left: false, right: false,
      handbrake: false, restart: false, pause: false,
      confirm: false, escape: false,
      mouseX: 0, mouseY: 0, mouseClicked: false,
    };
    // Edge-triggered presses (true for exactly one frame after the key goes down).
    var pressed = {};
    var queue = [];

    function onKeyDown(e) {
      var name = KEYS[e.code];
      if (name) {
        e.preventDefault();
        if (!state[name]) queue.push(name);
        state[name] = true;
        pressed[name] = true;
      }
    }

    function onKeyUp(e) {
      var name = KEYS[e.code];
      if (name) {
        e.preventDefault();
        state[name] = false;
      }
    }

    function onMouseMove(e) {
      var r = e.target.getBoundingClientRect ? e.target.getBoundingClientRect() : null;
      if (r) {
        state.mouseX = (e.clientX - r.left) * (1280 / r.width);
        state.mouseY = (e.clientY - r.top) * (720 / r.height);
      }
    }

    function onMouseDown(e) {
      onMouseMove(e);
      state.mouseClicked = true;
    }

    function attach(canvas) {
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      canvas.addEventListener('mousemove', onMouseMove);
      canvas.addEventListener('mousedown', onMouseDown);
    }

    // Call once per frame after the game has read the state: clears edges.
    function endFrame() {
      for (var k in pressed) pressed[k] = false;
      state.mouseClicked = false;
      queue.length = 0;
    }

    function wasPressed(name) {
      return !!pressed[name];
    }

    return { state: state, attach: attach, endFrame: endFrame, wasPressed: wasPressed };
  }

  global.EmberInput = { createInput: createInput };
})(typeof window !== 'undefined' ? window : globalThis);
