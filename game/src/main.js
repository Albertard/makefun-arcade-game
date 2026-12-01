// Starshard Salvage — entrypoint: wires the modules together, runs the
// frame loop, and handles the menu keys (Enter/click to start, Esc/P to
// pause, R to restart, M to mute).
(function (global) {
  'use strict';

  function startGame() {
    var canvas = document.getElementById('game');
    var config = global.STARSHARD_CONFIG;
    var randomFn = global.STARSHARD_RANDOM.createSeededRandom(
      (Date.now() % 2147483647) || 1);
    var random = global.STARSHARD_RANDOM.makeRandomHelpers(randomFn);
    var input = global.STARSHARD_INPUT.createInput(canvas);
    var sound = global.STARSHARD_AUDIO.createSoundBank();
    var world = global.STARSHARD_WORLD.createWorld(
      config, random, input, sound,
      global.STARSHARD_ENEMIES, global.STARSHARD_COMBAT);
    var renderer = global.STARSHARD_RENDER.createRenderer(canvas, config);
    world.renderer = renderer;

    // Deterministic screenshot scenes take over before the first frame.
    var shotMode = global.STARSHARD_SHOTS.applyShot(world, config);

    var lastTime = performance.now();

    function handleMenuKeys() {
      if (input.wasPressed('KeyM')) {
        var muted = sound.toggleMute();
        world.flashMessage = muted ? 'SOUND OFF' : 'SOUND ON';
        world.flashTimer = 1.0;
      }
      if (world.state === 'title') {
        if (input.wasPressed('Enter') || input.wasPressed('Space') ||
            input.mouse.down) {
          sound.unlock();
          world.startGame();
        }
        return;
      }
      if (world.state === 'gameover') {
        if (input.wasPressed('KeyR') || input.wasPressed('Enter') ||
            input.mouse.down) {
          sound.unlock();
          world.startGame();
        }
        return;
      }
      if (world.state === 'playing') {
        if (input.wasPressed('Escape') || input.wasPressed('KeyP')) {
          world.state = 'paused';
          return;
        }
      }
      if (world.state === 'paused') {
        if (input.wasPressed('Escape') || input.wasPressed('KeyP') ||
            input.wasPressed('Enter')) {
          world.state = 'playing';
          return;
        }
      }
      if (input.wasPressed('KeyR') &&
          (world.state === 'playing' || world.state === 'paused')) {
        world.startGame();
      }
    }

    function frame(now) {
      var dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      handleMenuKeys();
      if (!shotMode) world.update(dt);
      renderer.render(world);
      input.endFrame();
      requestAnimationFrame(frame);
    }

    // Expose the live world for play-testing and debugging.
    window.__starshard = world;
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startGame);
  } else {
    startGame();
  }
})(typeof window !== 'undefined' ? window : globalThis);
