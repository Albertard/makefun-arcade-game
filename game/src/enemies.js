// Starshard Salvage — enemy shards: kinds, spawning and movement.
// Four kinds, each readable at a glance by shape and colour:
// drifter (red shard, wanders), chaser (purple shard, hunts the player),
// splitter (green shard, breaks into two drifters), dasher (orange shard,
// telegraphs then lunges).
(function (global) {
  'use strict';

  var KIND_STATS = {
    drifter: { radius: 18, health: 1, speed: 70, score: 100, sides: 4 },
    chaser: { radius: 16, health: 2, speed: 120, score: 150, sides: 5 },
    splitter: { radius: 22, health: 2, speed: 55, score: 120, sides: 6 },
    dasher: { radius: 15, health: 1, speed: 90, score: 200, sides: 3 }
  };

  function spawnEdgePosition(random, config) {
    var side = random.int(0, 3);
    var margin = config.arenaMargin + 20;
    if (side === 0) return { x: random.range(margin, config.width - margin), y: -24 };
    if (side === 1) return { x: random.range(margin, config.width - margin), y: config.height + 24 };
    if (side === 2) return { x: -24, y: random.range(margin, config.height - margin) };
    return { x: config.width + 24, y: random.range(margin, config.height - margin) };
  }

  function createEnemy(kind, x, y, wave, random) {
    var stats = KIND_STATS[kind];
    var speedBoost = 1 + (wave - 1) * 0.06;
    return {
      kind: kind,
      x: x,
      y: y,
      vx: 0,
      vy: 0,
      radius: stats.radius,
      health: stats.health,
      maxHealth: stats.health,
      speed: stats.speed * speedBoost,
      score: stats.score,
      sides: stats.sides,
      rotation: random.angle(),
      spin: random.range(-1.6, 1.6),
      age: 0,
      // Dasher state machine: drift, telegraph, lunge, recover.
      dashState: 'drift',
      dashTimer: random.range(1.2, 2.4),
      dashDirX: 0,
      dashDirY: 0,
      // Chaser wobble phase so chasers do not fly in a dead straight line.
      wobblePhase: random.angle(),
      flash: 0
    };
  }

  function spawnEnemyForWave(wave, random, config) {
    var kinds = config.waveKinds(wave);
    var kind = random.pick(kinds);
    var position = spawnEdgePosition(random, config);
    return createEnemy(kind, position.x, position.y, wave, random);
  }

  function updateEnemy(enemy, dt, player, random) {
    enemy.age += dt;
    if (enemy.flash > 0) enemy.flash -= dt;
    var dx = player.x - enemy.x;
    var dy = player.y - enemy.y;
    var distance = Math.hypot(dx, dy) || 1;
    var nx = dx / distance;
    var ny = dy / distance;

    if (enemy.kind === 'drifter') {
      // Slow wander with a gentle pull toward the player.
      enemy.wobblePhase += dt;
      var wobbleX = Math.cos(enemy.wobblePhase * 1.7) * 0.6;
      var wobbleY = Math.sin(enemy.wobblePhase * 1.3) * 0.6;
      enemy.vx = (nx * 0.5 + wobbleX) * enemy.speed;
      enemy.vy = (ny * 0.5 + wobbleY) * enemy.speed;
    } else if (enemy.kind === 'chaser') {
      // Steady hunt, with a sine wobble so the path stays readable.
      var wobble = Math.sin(enemy.age * 3.1) * 0.45;
      var px = -ny * wobble;
      var py = nx * wobble;
      enemy.vx = (nx + px) * enemy.speed;
      enemy.vy = (ny + py) * enemy.speed;
    } else if (enemy.kind === 'splitter') {
      enemy.vx = nx * enemy.speed;
      enemy.vy = ny * enemy.speed;
    } else if (enemy.kind === 'dasher') {
      enemy.dashTimer -= dt;
      if (enemy.dashState === 'drift') {
        enemy.vx = nx * enemy.speed;
        enemy.vy = ny * enemy.speed;
        if (enemy.dashTimer <= 0 && distance < 420) {
          enemy.dashState = 'telegraph';
          enemy.dashTimer = 0.55;
        }
      } else if (enemy.dashState === 'telegraph') {
        // Freeze and flash: the warning before the lunge.
        enemy.vx = 0;
        enemy.vy = 0;
        enemy.flash = 0.05;
        if (enemy.dashTimer <= 0) {
          enemy.dashState = 'lunge';
          enemy.dashTimer = 0.42;
          enemy.dashDirX = nx;
          enemy.dashDirY = ny;
        }
      } else if (enemy.dashState === 'lunge') {
        enemy.vx = enemy.dashDirX * enemy.speed * 4.6;
        enemy.vy = enemy.dashDirY * enemy.speed * 4.6;
        if (enemy.dashTimer <= 0) {
          enemy.dashState = 'recover';
          enemy.dashTimer = 0.9;
        }
      } else {
        enemy.vx *= 0.9;
        enemy.vy *= 0.9;
        if (enemy.dashTimer <= 0) {
          enemy.dashState = 'drift';
          enemy.dashTimer = random.range(1.4, 2.6);
        }
      }
    }

    enemy.x += enemy.vx * dt;
    enemy.y += enemy.vy * dt;
    enemy.rotation += enemy.spin * dt;

    // Keep enemies inside the arena once they have entered it.
    var margin = 24;
    if (enemy.x < margin) enemy.x = margin;
    if (enemy.x > 1280 - margin) enemy.x = 1280 - margin;
    if (enemy.y < margin) enemy.y = margin;
    if (enemy.y > 720 - margin) enemy.y = 720 - margin;
  }

  // Splitting: a splitter destroyed by a bullet becomes two small drifters.
  function splitEnemy(enemy, random) {
    var children = [];
    for (var i = 0; i < 2; i++) {
      var child = createEnemy('drifter', enemy.x, enemy.y, 1, random);
      child.radius = 12;
      child.health = 1;
      child.maxHealth = 1;
      child.speed = enemy.speed * 1.6;
      child.score = 50;
      var angle = random.angle();
      child.vx = Math.cos(angle) * 160;
      child.vy = Math.sin(angle) * 160;
      children.push(child);
    }
    return children;
  }

  global.STARSHARD_ENEMIES = {
    KIND_STATS: KIND_STATS,
    createEnemy: createEnemy,
    spawnEnemyForWave: spawnEnemyForWave,
    updateEnemy: updateEnemy,
    splitEnemy: splitEnemy
  };
})(typeof window !== 'undefined' ? window : globalThis);
