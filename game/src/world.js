// Starshard Salvage — the world: game state, waves, the player ship,
// particles and the per-frame update.
// States: title, playing, paused, gameover. Waves spawn in escalating
// batches; clearing a wave pays a bonus and opens the next one.
(function (global) {
  'use strict';

  var BEST_SCORE_KEY = 'starshard-salvage-best-score';

  function createWorld(config, random, input, sound, enemiesApi, combatApi) {
    var world = {
      config: config,
      random: random,
      input: input,
      sound: sound,
      enemiesApi: enemiesApi,
      combatApi: combatApi,
      state: 'title',
      time: 0,
      score: 0,
      bestScore: loadBestScore(),
      lives: config.startLives,
      wave: 0,
      waveState: 'idle',
      waveBannerTimer: 0,
      enemiesToSpawn: 0,
      spawnTimer: 0,
      enemies: [],
      bullets: [],
      shards: [],
      powerups: [],
      particles: [],
      player: makePlayer(config),
      lastShotAt: -10,
      lastKillAt: -10,
      comboKills: 0,
      comboTimer: 0,
      multiplier: 1,
      shield: false,
      rapidTimer: 0,
      shake: 0,
      hitstop: 0,
      gameOverAt: 0,
      shardsCollected: 0,
      kills: 0,
      stars: makeStarfield(config, random),
      flashMessage: '',
      flashTimer: 0
    };

    function makePlayer(cfg) {
      return {
        x: cfg.width / 2,
        y: cfg.height / 2,
        vx: 0,
        vy: 0,
        radius: cfg.playerRadius,
        angle: -Math.PI / 2,
        invulnerable: 0,
        thrust: 0
      };
    }

    function makeStarfield(cfg, rng) {
      var stars = [];
      for (var i = 0; i < 130; i++) {
        stars.push({
          x: rng.range(0, cfg.width),
          y: rng.range(0, cfg.height),
          size: rng.range(0.6, 2.2),
          bright: rng.chance(0.25),
          twinkle: rng.range(0, Math.PI * 2)
        });
      }
      return stars;
    }

    function loadBestScore() {
      try {
        var saved = window.localStorage.getItem(BEST_SCORE_KEY);
        var value = saved === null ? 0 : parseInt(saved, 10);
        return Number.isFinite(value) && value > 0 ? value : 0;
      } catch (error) {
        return 0;
      }
    }

    world.saveBestScore = function saveBestScore() {
      if (world.score > world.bestScore) world.bestScore = world.score;
      try {
        window.localStorage.setItem(BEST_SCORE_KEY, String(world.bestScore));
      } catch (error) {
        // Storage may be unavailable; the best score still shows this run.
      }
    };

    world.spawnBurst = function spawnBurst(x, y, kind, radius) {
      var colors = config.colors;
      var color = colors.drifter;
      if (kind === 'chaser') color = colors.chaser;
      if (kind === 'splitter') color = colors.splitter;
      if (kind === 'dasher') color = colors.dasher;
      if (kind === 'player') color = colors.player;
      if (kind === 'shield') color = colors.shield;
      var count = Math.min(22, 8 + Math.floor(radius));
      for (var i = 0; i < count; i++) {
        if (world.particles.length >= config.particleCap) return;
        var angle = random.angle();
        var speed = random.range(60, 320);
        world.particles.push({
          x: x, y: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: random.range(1.5, 4),
          color: color,
          life: random.range(0.35, 0.9),
          maxLife: 0.9
        });
      }
    };

    world.spawnSpark = function spawnSpark(x, y, color, count) {
      for (var i = 0; i < count; i++) {
        if (world.particles.length >= config.particleCap) return;
        var angle = random.angle();
        var speed = random.range(40, 200);
        world.particles.push({
          x: x, y: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: random.range(1, 3),
          color: color,
          life: random.range(0.2, 0.55),
          maxLife: 0.55
        });
      }
    };

    world.startGame = function startGame() {
      world.state = 'playing';
      world.time = 0;
      world.score = 0;
      world.lives = config.startLives;
      world.wave = 0;
      world.enemies = [];
      world.bullets = [];
      world.shards = [];
      world.powerups = [];
      world.particles = [];
      world.player = makePlayer(config);
      world.lastShotAt = -10;
      world.lastKillAt = -10;
      world.comboKills = 0;
      world.comboTimer = 0;
      world.multiplier = 1;
      world.shield = false;
      world.rapidTimer = 0;
      world.shake = 0;
      world.hitstop = 0;
      world.kills = 0;
      world.shardsCollected = 0;
      world.bestScore = loadBestScore();
      world.startWave(1);
    };

    world.startWave = function startWave(number) {
      world.wave = number;
      world.waveState = 'spawning';
      world.enemiesToSpawn = config.waveEnemyCount(number);
      world.spawnTimer = 0.6;
      world.waveBannerTimer = 2.0;
      world.flashMessage = 'WAVE ' + number;
      world.flashTimer = 2.0;
      world.sound.waveStart();
    };

    world.update = function update(dt) {
      world.time += dt;
      if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
      if (world.hitstop > 0) {
        world.hitstop -= dt;
        return;
      }
      updateParticles(world, dt);
      if (world.flashTimer > 0) world.flashTimer -= dt;
      if (world.waveBannerTimer > 0) world.waveBannerTimer -= dt;
      if (world.state !== 'playing') return;

      if (world.comboTimer > 0) {
        world.comboTimer -= dt;
        if (world.comboTimer <= 0) {
          world.comboKills = 0;
          world.multiplier = 1;
        }
      }
      if (world.rapidTimer > 0) world.rapidTimer -= dt;

      updatePlayer(world, dt);
      updateWave(world, dt);
      for (var i = 0; i < world.enemies.length; i++) {
        enemiesApi.updateEnemy(world.enemies[i], dt, world.player, random);
      }
      combatApi.moveBullets(world, dt);
      combatApi.resolveBulletHits(world);
      combatApi.resolvePlayerHits(world);
      combatApi.collectShards(world, dt);
      combatApi.collectPowerups(world, dt);
      if (world.player.invulnerable > 0) world.player.invulnerable -= dt;

      if (world.state === 'playing' &&
          world.waveState === 'spawning' &&
          world.enemiesToSpawn === 0 &&
          world.enemies.length === 0) {
        world.waveState = 'cleared';
        world.score += config.scoreWaveClearBonus * world.wave;
        world.flashMessage = 'WAVE CLEAR  +' + (config.scoreWaveClearBonus * world.wave);
        world.flashTimer = config.waveClearPauseSeconds;
        world.waveBannerTimer = config.waveClearPauseSeconds;
        world.sound.powerup();
      }
      if (world.waveState === 'cleared' && world.flashTimer <= 0) {
        world.startWave(world.wave + 1);
      }
    };

    function updateParticles(worldState, dt) {
      for (var i = worldState.particles.length - 1; i >= 0; i--) {
        var p = worldState.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= (1 - 2.2 * dt);
        p.vy *= (1 - 2.2 * dt);
        p.life -= dt;
        if (p.life <= 0) worldState.particles.splice(i, 1);
      }
    }

    function updatePlayer(worldState, dt) {
      var player = worldState.player;
      var axis = input.moveAxis();
      player.vx += axis.x * config.playerAccel * dt;
      player.vy += axis.y * config.playerAccel * dt;
      var drag = Math.max(0, 1 - config.playerDrag * dt);
      player.vx *= drag;
      player.vy *= drag;
      var speed = Math.hypot(player.vx, player.vy);
      if (speed > config.playerSpeed) {
        player.vx = (player.vx / speed) * config.playerSpeed;
        player.vy = (player.vy / speed) * config.playerSpeed;
      }
      player.x += player.vx * dt;
      player.y += player.vy * dt;
      var margin = config.arenaMargin;
      if (player.x < margin) { player.x = margin; player.vx = 0; }
      if (player.x > config.width - margin) { player.x = config.width - margin; player.vx = 0; }
      if (player.y < margin) { player.y = margin; player.vy = 0; }
      if (player.y > config.height - margin) { player.y = config.height - margin; player.vy = 0; }
      player.thrust = Math.min(1, speed / config.playerSpeed);
      var aimX = input.mouse.x - player.x;
      var aimY = input.mouse.y - player.y;
      if (Math.hypot(aimX, aimY) > 4) player.angle = Math.atan2(aimY, aimX);
      if (input.firing()) combatApi.fireBullet(worldState, worldState.time);
    }

    function updateWave(worldState, dt) {
      if (worldState.waveState !== 'spawning') return;
      if (worldState.enemiesToSpawn <= 0) return;
      worldState.spawnTimer -= dt;
      if (worldState.spawnTimer > 0) return;
      worldState.spawnTimer = config.waveSpawnInterval(worldState.wave);
      var enemy = enemiesApi.spawnEnemyForWave(worldState.wave, random, config);
      worldState.enemies.push(enemy);
      worldState.enemiesToSpawn -= 1;
    }

    return world;
  }

  global.STARSHARD_WORLD = { createWorld: createWorld };
})(typeof window !== 'undefined' ? window : globalThis);
