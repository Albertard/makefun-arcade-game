// Starshard Salvage — combat: bullets, collisions, combo scoring,
// starshard pickups and power-ups.
// Pure functions over the world state: fire a bullet, move bullets,
// resolve every hit, and hand out the rewards.
(function (global) {
  'use strict';

  function fireBullet(world, now) {
    var player = world.player;
    var cooldown = world.rapidTimer > 0
      ? world.config.playerFireCooldown * 0.45
      : world.config.playerFireCooldown;
    if (now - world.lastShotAt < cooldown) return;
    world.lastShotAt = now;
    var aimX = world.input.mouse.x - player.x;
    var aimY = world.input.mouse.y - player.y;
    var aimLength = Math.hypot(aimX, aimY);
    if (aimLength < 1) {
      aimX = Math.cos(player.angle);
      aimY = Math.sin(player.angle);
      aimLength = 1;
    }
    var speed = world.config.playerBulletSpeed;
    world.bullets.push({
      x: player.x + (aimX / aimLength) * (player.radius + 6),
      y: player.y + (aimY / aimLength) * (player.radius + 6),
      vx: (aimX / aimLength) * speed,
      vy: (aimY / aimLength) * speed,
      radius: world.config.playerBulletRadius,
      damage: world.config.playerBulletDamage,
      life: 1.1
    });
    world.sound.shoot();
  }

  function moveBullets(world, dt) {
    var config = world.config;
    for (var i = world.bullets.length - 1; i >= 0; i--) {
      var bullet = world.bullets[i];
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      bullet.life -= dt;
      if (bullet.life <= 0 ||
          bullet.x < -20 || bullet.x > config.width + 20 ||
          bullet.y < -20 || bullet.y > config.height + 20) {
        world.bullets.splice(i, 1);
      }
    }
  }

  function registerKill(world, enemy) {
    var now = world.time;
    if (now - world.lastKillAt <= world.config.comboWindowSeconds) {
      world.comboKills += 1;
    } else {
      world.comboKills = 1;
    }
    world.lastKillAt = now;
    world.comboTimer = world.config.comboWindowSeconds;
    world.kills += 1;
    var step = Math.min(world.comboKills, world.config.comboMaxMultiplier);
    world.multiplier = Math.max(1, step);
    var gained = enemy.score * world.multiplier;
    world.score += gained;
    return gained;
  }

  function dropLoot(world, enemy) {
    var random = world.random;
    if (random.chance(world.config.powerupDropChance)) {
      var kinds = ['shield', 'rapid', 'life'];
      var kind = random.pick(kinds);
      if (kind === 'life' && world.lives >= world.config.maxLives) kind = 'rapid';
      world.powerups.push({
        kind: kind, x: enemy.x, y: enemy.y, vx: 0, vy: 0,
        radius: 14, age: 0, life: 9
      });
      return;
    }
    if (random.chance(world.config.shardDropChance)) {
      var count = random.int(1, 2);
      for (var i = 0; i < count; i++) {
        var angle = random.angle();
        world.shards.push({
          x: enemy.x, y: enemy.y,
          vx: Math.cos(angle) * random.range(40, 110),
          vy: Math.sin(angle) * random.range(40, 110),
          radius: 8, age: 0, life: 8,
          magnet: false
        });
      }
    }
  }

  function destroyEnemy(world, index, byBullet) {
    var enemy = world.enemies[index];
    world.enemies.splice(index, 1);
    world.spawnBurst(enemy.x, enemy.y, enemy.kind, enemy.radius);
    world.sound.explosion(enemy.radius >= 20);
    if (enemy.kind === 'splitter') {
      var children = world.enemiesApi.splitEnemy(enemy, world.random);
      for (var i = 0; i < children.length; i++) world.enemies.push(children[i]);
    }
    if (byBullet) {
      registerKill(world, enemy);
      dropLoot(world, enemy);
    }
    world.shake = Math.min(world.config.shakeMax, world.shake + 4);
    world.hitstop = Math.max(world.hitstop, world.config.hitstopSeconds);
  }

  function resolveBulletHits(world) {
    for (var b = world.bullets.length - 1; b >= 0; b--) {
      var bullet = world.bullets[b];
      var consumed = false;
      for (var e = world.enemies.length - 1; e >= 0; e--) {
        var enemy = world.enemies[e];
        var dx = bullet.x - enemy.x;
        var dy = bullet.y - enemy.y;
        var reach = bullet.radius + enemy.radius;
        if (dx * dx + dy * dy <= reach * reach) {
          enemy.health -= bullet.damage;
          enemy.flash = 0.09;
          world.sound.enemyHit();
          world.bullets.splice(b, 1);
          consumed = true;
          if (enemy.health <= 0) destroyEnemy(world, e, true);
          break;
        }
      }
      if (consumed) continue;
    }
  }

  function collectShards(world, dt) {
    var player = world.player;
    for (var i = world.shards.length - 1; i >= 0; i--) {
      var shard = world.shards[i];
      shard.age += dt;
      shard.life -= dt;
      var dx = player.x - shard.x;
      var dy = player.y - shard.y;
      var distance = Math.hypot(dx, dy) || 1;
      // Magnet: nearby shards drift toward the ship.
      if (distance < 130) {
        shard.vx += (dx / distance) * 420 * dt;
        shard.vy += (dy / distance) * 420 * dt;
      } else {
        shard.vx *= (1 - 1.6 * dt);
        shard.vy *= (1 - 1.6 * dt);
      }
      shard.x += shard.vx * dt;
      shard.y += shard.vy * dt;
      if (distance < player.radius + shard.radius + 6) {
        world.score += world.config.scoreShardPickup * world.multiplier;
        world.shardsCollected += 1;
        world.sound.shardPickup(world.multiplier);
        world.spawnSpark(shard.x, shard.y, world.config.colors.shard, 6);
        world.shards.splice(i, 1);
        continue;
      }
      if (shard.life <= 0) world.shards.splice(i, 1);
    }
  }

  function applyPowerup(world, powerup) {
    if (powerup.kind === 'shield') {
      world.shield = true;
    } else if (powerup.kind === 'rapid') {
      world.rapidTimer = world.config.rapidFireSeconds;
    } else if (powerup.kind === 'life') {
      world.lives = Math.min(world.config.maxLives, world.lives + 1);
    }
    world.sound.powerup();
    world.spawnSpark(powerup.x, powerup.y, world.config.colors.rapid, 14);
  }

  function collectPowerups(world, dt) {
    var player = world.player;
    for (var i = world.powerups.length - 1; i >= 0; i--) {
      var powerup = world.powerups[i];
      powerup.age += dt;
      powerup.life -= dt;
      var dx = player.x - powerup.x;
      var dy = player.y - powerup.y;
      var distance = Math.hypot(dx, dy) || 1;
      if (distance < player.radius + powerup.radius + 6) {
        applyPowerup(world, powerup);
        world.powerups.splice(i, 1);
        continue;
      }
      if (powerup.life <= 0) world.powerups.splice(i, 1);
    }
  }

  function hurtPlayer(world) {
    var player = world.player;
    if (player.invulnerable > 0 || world.state !== 'playing') return;
    if (world.shield) {
      world.shield = false;
      player.invulnerable = 1.2;
      world.sound.playerHit();
      world.spawnBurst(player.x, player.y, 'shield', 20);
      world.shake = Math.min(world.config.shakeMax, world.shake + 8);
      return;
    }
    world.lives -= 1;
    world.multiplier = 1;
    world.comboKills = 0;
    world.comboTimer = 0;
    player.invulnerable = world.config.playerInvulnerableSeconds;
    world.sound.playerHit();
    world.spawnBurst(player.x, player.y, 'player', 26);
    world.shake = world.config.shakeMax;
    world.hitstop = Math.max(world.hitstop, world.config.hitstopOnDeathSeconds);
    if (world.lives <= 0) {
      world.state = 'gameover';
      world.gameOverAt = world.time;
      world.sound.gameOver();
      world.saveBestScore();
    }
  }

  function resolvePlayerHits(world) {
    var player = world.player;
    for (var e = world.enemies.length - 1; e >= 0; e--) {
      var enemy = world.enemies[e];
      var dx = player.x - enemy.x;
      var dy = player.y - enemy.y;
      var reach = player.radius + enemy.radius - 4;
      if (dx * dx + dy * dy <= reach * reach) {
        hurtPlayer(world);
        // The colliding enemy also bursts, so the death always has a cause.
        if (world.state === 'playing' || world.state === 'gameover') {
          world.enemies.splice(e, 1);
          world.spawnBurst(enemy.x, enemy.y, enemy.kind, enemy.radius);
        }
        break;
      }
    }
  }

  global.STARSHARD_COMBAT = {
    fireBullet: fireBullet,
    moveBullets: moveBullets,
    resolveBulletHits: resolveBulletHits,
    collectShards: collectShards,
    collectPowerups: collectPowerups,
    resolvePlayerHits: resolvePlayerHits,
    hurtPlayer: hurtPlayer,
    destroyEnemy: destroyEnemy,
    registerKill: registerKill,
    dropLoot: dropLoot
  };
})(typeof window !== 'undefined' ? window : globalThis);
