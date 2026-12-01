// Starshard Salvage — all canvas drawing: starfield, ship, enemies,
// bullets, shards, power-ups, particles, HUD, title, pause and game over.
// Nothing here changes game state; it only paints what the world holds.
(function (global) {
  'use strict';

  function createRenderer(canvas, config) {
    var ctx = canvas.getContext('2d');
    var colors = config.colors;

    function clearBackground(world) {
      var gradient = ctx.createLinearGradient(0, 0, 0, config.height);
      gradient.addColorStop(0, colors.backgroundTop);
      gradient.addColorStop(1, colors.backgroundBottom);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, config.width, config.height);
      drawStarfield(world);
      drawNebula();
    }

    function drawStarfield(world) {
      for (var i = 0; i < world.stars.length; i++) {
        var star = world.stars[i];
        var twinkle = 0.55 + 0.45 * Math.sin(world.time * 2 + star.twinkle);
        ctx.globalAlpha = star.bright ? 0.9 * twinkle : 0.45 * twinkle;
        ctx.fillStyle = star.bright ? colors.starBright : colors.starDim;
        ctx.fillRect(star.x, star.y, star.size, star.size);
      }
      ctx.globalAlpha = 1;
    }

    function drawNebula() {
      ctx.save();
      ctx.globalAlpha = 0.10;
      ctx.fillStyle = '#274690';
      ctx.beginPath();
      ctx.ellipse(1020, 140, 260, 120, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5b2a86';
      ctx.beginPath();
      ctx.ellipse(240, 580, 300, 130, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawShipShape(x, y, angle, radius, color, glow) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.shadowColor = glow;
      ctx.shadowBlur = 14;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(radius + 6, 0);
      ctx.lineTo(-radius * 0.7, -radius * 0.75);
      ctx.lineTo(-radius * 0.35, 0);
      ctx.lineTo(-radius * 0.7, radius * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#1d2b53';
      ctx.beginPath();
      ctx.arc(radius * 0.15, 0, radius * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawShardShape(x, y, rotation, radius, sides, color, flash) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.fillStyle = flash > 0 ? '#ffffff' : color;
      ctx.beginPath();
      for (var i = 0; i < sides; i++) {
        var angle = (i / sides) * Math.PI * 2;
        var r = (i % 2 === 0) ? radius : radius * 0.62;
        var px = Math.cos(angle) * r;
        var py = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.arc(-radius * 0.2, -radius * 0.2, radius * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawEnemies(world) {
      for (var i = 0; i < world.enemies.length; i++) {
        var enemy = world.enemies[i];
        var color = colors[enemy.kind] || colors.drifter;
        var telegraph = enemy.kind === 'dasher' && enemy.dashState === 'telegraph';
        if (telegraph) {
          ctx.save();
          ctx.globalAlpha = 0.35 + 0.3 * Math.sin(world.time * 30);
          ctx.strokeStyle = colors.danger;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(enemy.x, enemy.y, enemy.radius + 12, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        drawShardShape(enemy.x, enemy.y, enemy.rotation, enemy.radius,
          enemy.sides, color, enemy.flash);
        if (enemy.maxHealth > 1 && enemy.health < enemy.maxHealth) {
          var width = enemy.radius * 2;
          ctx.fillStyle = 'rgba(255,255,255,0.25)';
          ctx.fillRect(enemy.x - width / 2, enemy.y - enemy.radius - 10, width, 4);
          ctx.fillStyle = color;
          ctx.fillRect(enemy.x - width / 2, enemy.y - enemy.radius - 10,
            width * (enemy.health / enemy.maxHealth), 4);
        }
      }
    }

    function drawBullets(world) {
      ctx.save();
      ctx.shadowColor = colors.bullet;
      ctx.shadowBlur = 10;
      ctx.fillStyle = colors.bullet;
      for (var i = 0; i < world.bullets.length; i++) {
        var bullet = world.bullets[i];
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawShards(world) {
      ctx.save();
      for (var i = 0; i < world.shards.length; i++) {
        var shard = world.shards[i];
        var pulse = 0.7 + 0.3 * Math.sin(world.time * 6 + shard.age * 4);
        ctx.globalAlpha = Math.min(1, shard.life) * pulse;
        ctx.shadowColor = colors.shard;
        ctx.shadowBlur = 10;
        ctx.fillStyle = colors.shard;
        ctx.save();
        ctx.translate(shard.x, shard.y);
        ctx.rotate(shard.age * 2);
        ctx.fillRect(-5, -5, 10, 10);
        ctx.restore();
      }
      ctx.restore();
    }

    function drawPowerups(world) {
      for (var i = 0; i < world.powerups.length; i++) {
        var powerup = world.powerups[i];
        var bob = Math.sin(world.time * 3 + powerup.age) * 3;
        var color = colors.rapid;
        var label = 'R';
        if (powerup.kind === 'shield') { color = colors.shield; label = 'S'; }
        if (powerup.kind === 'life') { color = colors.life; label = '+'; }
        ctx.save();
        ctx.globalAlpha = Math.min(1, powerup.life);
        ctx.shadowColor = color;
        ctx.shadowBlur = 14;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(powerup.x, powerup.y + bob, powerup.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, powerup.x, powerup.y + bob + 1);
        ctx.restore();
      }
    }

    function drawParticles(world) {
      for (var i = 0; i < world.particles.length; i++) {
        var p = world.particles[i];
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function drawAim(world) {
      if (world.state !== 'playing') return;
      var mouse = world.input.mouse;
      if (!mouse.inside) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(244,246,255,0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mouse.x - 15, mouse.y);
      ctx.lineTo(mouse.x - 6, mouse.y);
      ctx.moveTo(mouse.x + 6, mouse.y);
      ctx.lineTo(mouse.x + 15, mouse.y);
      ctx.moveTo(mouse.x, mouse.y - 15);
      ctx.lineTo(mouse.x, mouse.y - 6);
      ctx.moveTo(mouse.x, mouse.y + 6);
      ctx.lineTo(mouse.x, mouse.y + 15);
      ctx.stroke();
      ctx.restore();
    }

    function drawPlayer(world) {
      var player = world.player;
      if (world.state === 'gameover') return;
      if (player.invulnerable > 0 && Math.floor(world.time * 14) % 2 === 0) return;
      // Engine flame while thrusting.
      if (player.thrust > 0.15) {
        var flameLength = 10 + player.thrust * 16 + Math.random() * 6;
        ctx.save();
        ctx.translate(player.x, player.y);
        ctx.rotate(player.angle);
        ctx.fillStyle = '#ff9f1c';
        ctx.beginPath();
        ctx.moveTo(-player.radius * 0.6, -5);
        ctx.lineTo(-player.radius * 0.6 - flameLength, 0);
        ctx.lineTo(-player.radius * 0.6, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      drawShipShape(player.x, player.y, player.angle, player.radius,
        colors.player, colors.playerGlow);
      if (world.shield) {
        ctx.save();
        ctx.strokeStyle = colors.shield;
        ctx.lineWidth = 2.5;
        ctx.shadowColor = colors.shield;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(player.x, player.y, player.radius + 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    function drawHud(world) {
      // Score, centred at the top.
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = colors.text;
      ctx.font = 'bold 34px monospace';
      ctx.fillText(String(world.score), config.width / 2, 14);
      ctx.font = 'bold 13px monospace';
      ctx.fillStyle = colors.textDim;
      ctx.fillText('SCORE', config.width / 2, 50);
      if (world.multiplier > 1) {
        ctx.fillStyle = colors.shard;
        ctx.font = 'bold 20px monospace';
        ctx.fillText('COMBO x' + world.multiplier, config.width / 2, 68);
      }
      // Lives, top-left, as little ships.
      ctx.textAlign = 'left';
      ctx.fillStyle = colors.textDim;
      ctx.font = 'bold 13px monospace';
      ctx.fillText('LIVES', 20, 16);
      for (var i = 0; i < world.lives; i++) {
        drawShipShape(36 + i * 30, 46, -Math.PI / 2, 9, colors.player, colors.playerGlow);
      }
      // Wave, top-right.
      ctx.textAlign = 'right';
      ctx.fillStyle = colors.textDim;
      ctx.font = 'bold 13px monospace';
      ctx.fillText('WAVE', config.width - 20, 16);
      ctx.fillStyle = colors.text;
      ctx.font = 'bold 30px monospace';
      ctx.fillText(String(Math.max(1, world.wave)), config.width - 20, 32);
      // Power-up timers, bottom-left.
      ctx.textAlign = 'left';
      ctx.font = 'bold 14px monospace';
      var lineY = config.height - 26;
      if (world.rapidTimer > 0) {
        ctx.fillStyle = colors.rapid;
        ctx.fillText('RAPID FIRE ' + Math.ceil(world.rapidTimer) + 's', 20, lineY);
        lineY -= 22;
      }
      if (world.shield) {
        ctx.fillStyle = colors.shield;
        ctx.fillText('SHIELD READY', 20, lineY);
      }
      // Wave banner, centre screen.
      if (world.waveBannerTimer > 0 && world.flashMessage) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, world.waveBannerTimer);
        ctx.textAlign = 'center';
        ctx.fillStyle = colors.text;
        ctx.font = 'bold 44px monospace';
        ctx.fillText(world.flashMessage, config.width / 2, config.height / 2 - 90);
        ctx.restore();
      }
    }

    function drawTitle(world) {
      ctx.fillStyle = 'rgba(5,6,15,0.55)';
      ctx.fillRect(0, 0, config.width, config.height);
      ctx.textAlign = 'center';
      ctx.fillStyle = colors.shard;
      ctx.font = 'bold 64px monospace';
      ctx.fillText('STARSHARD', config.width / 2, 150);
      ctx.fillStyle = colors.player;
      ctx.font = 'bold 64px monospace';
      ctx.fillText('SALVAGE', config.width / 2, 222);
      ctx.fillStyle = colors.text;
      ctx.font = '20px monospace';
      ctx.fillText('Blast the shards. Grab the starshards. Chain the combo.', config.width / 2, 310);
      ctx.fillStyle = colors.textDim;
      ctx.font = '17px monospace';
      ctx.fillText('WASD / ARROWS — fly      MOUSE — aim      HOLD CLICK / SPACE — fire', config.width / 2, 360);
      ctx.fillText('ESC / P — pause      R — restart      M — mute', config.width / 2, 390);
      ctx.fillText('Power-ups: S = shield      R = rapid fire      + = extra life', config.width / 2, 420);
      ctx.fillStyle = colors.player;
      ctx.font = 'bold 24px monospace';
      var blink = 0.6 + 0.4 * Math.sin(world.time * 4);
      ctx.globalAlpha = blink;
      ctx.fillText('CLICK OR PRESS ENTER TO START', config.width / 2, 500);
      ctx.globalAlpha = 1;
      if (world.bestScore > 0) {
        ctx.fillStyle = colors.textDim;
        ctx.font = '17px monospace';
        ctx.fillText('BEST SCORE  ' + world.bestScore, config.width / 2, 550);
      }
      drawShipShape(config.width / 2, 620, -Math.PI / 2, 22, colors.player, colors.playerGlow);
    }

    function drawPaused(world) {
      ctx.fillStyle = 'rgba(5,6,15,0.6)';
      ctx.fillRect(0, 0, config.width, config.height);
      ctx.textAlign = 'center';
      ctx.fillStyle = colors.text;
      ctx.font = 'bold 52px monospace';
      ctx.fillText('PAUSED', config.width / 2, 300);
      ctx.fillStyle = colors.textDim;
      ctx.font = '20px monospace';
      ctx.fillText('ESC / P to resume      R to restart', config.width / 2, 380);
    }

    function drawGameOver(world) {
      ctx.fillStyle = 'rgba(5,6,15,0.72)';
      ctx.fillRect(0, 0, config.width, config.height);
      ctx.textAlign = 'center';
      ctx.fillStyle = colors.danger;
      ctx.font = 'bold 58px monospace';
      ctx.fillText('GAME OVER', config.width / 2, 150);
      ctx.fillStyle = colors.textDim;
      ctx.font = 'bold 16px monospace';
      ctx.fillText('FINAL SCORE', config.width / 2, 250);
      ctx.fillStyle = colors.text;
      ctx.font = 'bold 84px monospace';
      ctx.fillText(String(world.score), config.width / 2, 280);
      ctx.fillStyle = colors.shard;
      ctx.font = 'bold 22px monospace';
      ctx.fillText('BEST  ' + world.bestScore, config.width / 2, 390);
      ctx.fillStyle = colors.textDim;
      ctx.font = '18px monospace';
      ctx.fillText('WAVE ' + world.wave + '   •   ' + world.kills + ' SHARDS DESTROYED   •   ' +
        world.shardsCollected + ' STARSHARDS COLLECTED', config.width / 2, 440);
      ctx.fillStyle = colors.player;
      ctx.font = 'bold 24px monospace';
      var blink = 0.6 + 0.4 * Math.sin(world.time * 4);
      ctx.globalAlpha = blink;
      ctx.fillText('PRESS R TO PLAY AGAIN', config.width / 2, 510);
      ctx.globalAlpha = 1;
    }

    function render(world) {
      ctx.save();
      if (world.shake > 0.5) {
        var ox = (Math.random() * 2 - 1) * world.shake * 0.5;
        var oy = (Math.random() * 2 - 1) * world.shake * 0.5;
        ctx.translate(ox, oy);
      }
      clearBackground(world);
      if (world.state === 'title') {
        drawTitle(world);
        ctx.restore();
        return;
      }
      drawShards(world);
      drawPowerups(world);
      drawEnemies(world);
      drawBullets(world);
      drawPlayer(world);
      drawParticles(world);
      drawAim(world);
      drawHud(world);
      if (world.state === 'paused') drawPaused(world);
      if (world.state === 'gameover') drawGameOver(world);
      ctx.restore();
    }

    return { render: render };
  }

  global.STARSHARD_RENDER = { createRenderer: createRenderer };
})(typeof window !== 'undefined' ? window : globalThis);
