// Starshard Salvage — keyboard and mouse input.
// Tracks held keys, the mouse position in canvas coordinates, mouse
// buttons, and one-frame "just pressed" edges for menus and actions.
(function (global) {
  'use strict';

  function createInput(canvas) {
    var keys = Object.create(null);
    var pressed = Object.create(null);
    var mouse = { x: 0, y: 0, down: false, inside: false };
    var anyKeyPressed = false;

    function canvasPoint(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      return {
        x: (clientX - rect.left) * (canvas.width / rect.width),
        y: (clientY - rect.top) * (canvas.height / rect.height)
      };
    }

    function onKeyDown(event) {
      var code = event.code;
      if (!keys[code]) pressed[code] = true;
      keys[code] = true;
      anyKeyPressed = true;
      if (code === 'Space' || code.startsWith('Arrow')) event.preventDefault();
    }

    function onKeyUp(event) {
      keys[event.code] = false;
    }

    function onMouseMove(event) {
      var point = canvasPoint(event.clientX, event.clientY);
      mouse.x = point.x;
      mouse.y = point.y;
      mouse.inside = true;
    }

    function onMouseDown(event) {
      if (event.button !== 0) return;
      var point = canvasPoint(event.clientX, event.clientY);
      mouse.x = point.x;
      mouse.y = point.y;
      mouse.down = true;
      mouse.inside = true;
    }

    function onMouseUp(event) {
      if (event.button !== 0) return;
      mouse.down = false;
    }

    function onBlur() {
      for (var code in keys) keys[code] = false;
      mouse.down = false;
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('blur', onBlur);

    return {
      // True while the key is held.
      isDown: function isDown(code) {
        return !!keys[code];
      },
      // True only on the frame the key went down.
      wasPressed: function wasPressed(code) {
        return !!pressed[code];
      },
      // True when any key went down this frame.
      anyKeyPressed: function anyKeyPressedNow() {
        return anyKeyPressed;
      },
      // Movement axis from WASD or arrows, normalised.
      moveAxis: function moveAxis() {
        var x = 0;
        var y = 0;
        if (keys.KeyA || keys.ArrowLeft) x -= 1;
        if (keys.KeyD || keys.ArrowRight) x += 1;
        if (keys.KeyW || keys.ArrowUp) y -= 1;
        if (keys.KeyS || keys.ArrowDown) y += 1;
        var length = Math.hypot(x, y);
        if (length > 0) {
          x /= length;
          y /= length;
        }
        return { x: x, y: y };
      },
      // Firing: hold mouse, hold Space, or hold Z.
      firing: function firing() {
        return mouse.down || !!keys.Space || !!keys.KeyZ;
      },
      mouse: mouse,
      // Call at the end of each frame so edges last exactly one frame.
      endFrame: function endFrame() {
        for (var code in pressed) pressed[code] = false;
        anyKeyPressed = false;
      }
    };
  }

  global.STARSHARD_INPUT = { createInput: createInput };
})(typeof window !== 'undefined' ? window : globalThis);
