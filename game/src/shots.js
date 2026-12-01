// Starshard Salvage — deterministic screenshot scenes.
// ?shot=start shows the title screen, ?shot=play a busy wave 3 with an
// active combo, ?shot=end the game-over screen with a final score.
// Every scene seeds its random numbers with 1, so the same shot always
// renders the same frame. Sets window.__shotReady when the frame is ready.
(function (global) {
  'use strict';

  function applyShot(world, config) {
    var params = new URLSearchParams(window.location.search);
    var shot = params.get('shot');
    if (!shot) return false;
    var seed = parseInt(params.get('seed') || '1', 10) || 1;
    var random = global.STARSHARD_RANDOM.createSeededRandom(seed);
    var helpers = global.STARSHARD_RANDOM.makeRandomHelpers(random);

    if (shot === 'start') {
      world.state = 'title';
      world.score = 0;
      world.bestScore = 5200;
      world.lives = config.startLives;
      world.wave = 1;
      scatterDecor(world, helpers, 6);
    } else if (shot === 'play') {
      world.state = 'playing';
      world.waveState = 'spawning';
      world.score = 2450;
      world.bestScore = 5200;
      world.lives = 3;
      world.wave = 3;
      world.multiplier = 3;
      world.comboKills = 3;
      world.comboTimer = 2.4;
      world.rapidTimer = 5;
      world.shield = true;
      world.player.x = config.width / 2 - 80;
      world.player.y = config.height / 2 + 60;
      world.player.angle = -0.5;
      world.input.mouse.x = config.width / 2 + 220;
      world.input.mouse.y = config.height / 2 - 120;
      world.input.mouse.inside = true;
      placeBattle(world, helpers);
    } else if (shot === 'end') {
      world.state = 'gameover';
      world.score = 3850;
      world.bestScore = 5200;
      world.lives = 0;
      world.wave = 4;
      world.kills = 31;
      world.shardsCollected = 18;
      world.gameOverAt = 0;
      scatterDecor(world, helpers, 4);
    } else {
      return false;
    }

    // One render pass so the frame is painted before the photo is taken.
    world.renderer.render(world);
    window.__shotReady = true;
    return true;
  }

  function scatterDecor(world, helpers, count) {
    for (var i = 0; i < count; i++) {
      var kinds = ['drifter', 'chaser', 'splitter'];
      var kind = kinds[i % kinds.length];
      var enemy = world.enemiesApi.createEnemy(
        kind,
        helpers.range(120, world.config.width - 120),
        helpers.range(140, world.config.height - 140),
        2, helpers
      );
      world.enemies.push(enemy);
    }
    for (var j = 0; j < 5; j++) {
      world.shards.push({
        x: helpers.range(200, world.config.width - 200),
        y: helpers.range(200, world.config.height - 200),
        vx: 0, vy: 0, radius: 8, age: 0.4, life: 8, magnet: false
      });
    }
  }

  function placeBattle(world, helpers) {
    // A busy wave 3: enemies closing in from several directions.
    var placements = [
      { kind: 'drifter', x: 880, y: 180 },
      { kind: 'chaser', x: 960, y: 320 },
      { kind: 'splitter', x: 820, y: 470 },
      { kind: 'dasher', x: 1080, y: 240 },
      { kind: 'drifter', x: 700, y: 150 },
      { kind: 'chaser', x: 1020, y: 520 },
      { kind: 'drifter', x: 420, y: 560 },
      { kind: 'splitter', x: 1180, y: 420 }
    ];
    for (var i = 0; i < placements.length; i++) {
      var placement = placements[i];
      var enemy = world.enemiesApi.createEnemy(
        placement.kind, placement.x, placement.y, 3, helpers);
      world.enemies.push(enemy);
    }
    // Player bullets already in flight toward the pack.
    var bulletTargets = [[880, 180], [960, 320], [820, 470]];
    for (var b = 0; b < bulletTargets.length; b++) {
      var target = bulletTargets[b];
      var dx = target[0] - world.player.x;
      var dy = target[1] - world.player.y;
      var length = Math.hypot(dx, dy) || 1;
      world.bullets.push({
        x: world.player.x + (dx / length) * (60 + b * 55),
        y: world.player.y + (dy / length) * (60 + b * 55),
        vx: (dx / length) * world.config.playerBulletSpeed,
        vy: (dy / length) * world.config.playerBulletSpeed,
        radius: world.config.playerBulletRadius,
        damage: 1,
        life: 1.1
      });
    }
    // Starshards on the floor and a burst of explosion particles.
    for (var s = 0; s < 6; s++) {
      world.shards.push({
        x: helpers.range(560, 980),
        y: helpers.range(220, 540),
        vx: 0, vy: 0, radius: 8, age: 0.3, life: 8, magnet: false
      });
    }
    world.powerups.push({
      kind: 'rapid', x: 480, y: 300, vx: 0, vy: 0, radius: 14, age: 0.2, life: 9
    });
    world.spawnBurst(880, 180, 'drifter', 18);
    world.spawnBurst(700, 150, 'chaser', 16);
    world.flashMessage = 'WAVE 3';
    world.waveBannerTimer = 0;
    world.flashTimer = 0;
  }

  global.STARSHARD_SHOTS = { applyShot: applyShot };
})(typeof window !== 'undefined' ? window : globalThis);
