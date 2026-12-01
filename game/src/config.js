// Starshard Salvage — tuning constants for the whole game.
// One place holds every number a designer would tweak: arena size,
// player feel, enemy behaviour, waves, scoring and power-ups.
(function (global) {
  'use strict';

  var CONFIG = {
    // Arena (internal canvas resolution; CSS scales it to fit).
    width: 1280,
    height: 720,
    arenaMargin: 36,

    // Player salvage ship.
    playerRadius: 16,
    playerSpeed: 340,
    playerAccel: 2600,
    playerDrag: 6.5,
    playerFireCooldown: 0.16,
    playerBulletSpeed: 620,
    playerBulletRadius: 4,
    playerBulletDamage: 1,
    playerInvulnerableSeconds: 2.0,
    maxLives: 5,
    startLives: 3,

    // Combo: kills chained inside this window raise the multiplier.
    comboWindowSeconds: 3.0,
    comboMaxMultiplier: 5,

    // Scoring (multiplied by the combo multiplier at the moment of the kill).
    scoreKillDrifter: 100,
    scoreKillChaser: 150,
    scoreKillSplitter: 120,
    scoreKillDasher: 200,
    scoreShardPickup: 25,
    scoreWaveClearBonus: 250,

    // Enemies.
    enemySpawnIntervalStart: 1.15,
    enemySpawnIntervalMin: 0.34,
    enemySpawnIntervalFalloff: 0.07,
    waveEnemyBase: 6,
    waveEnemyPerWave: 3,
    waveClearPauseSeconds: 2.2,
    shardDropChance: 0.55,
    powerupDropChance: 0.09,

    // Power-up durations.
    rapidFireSeconds: 8,
    shieldHits: 1,

    // Feel: particles, shake and hitstop.
    particleCap: 420,
    shakeMax: 14,
    hitstopSeconds: 0.05,
    hitstopOnDeathSeconds: 0.12,

    // Colours.
    colors: {
      backgroundTop: '#0a0e24',
      backgroundBottom: '#05060f',
      starDim: '#5a6b9e',
      starBright: '#cfd8ff',
      player: '#ffd166',
      playerGlow: '#ff9f1c',
      bullet: '#ffe66d',
      shard: '#7df9ff',
      drifter: '#ff6b6b',
      chaser: '#c77dff',
      splitter: '#90e0a0',
      dasher: '#ff9f1c',
      shield: '#4cc9f0',
      rapid: '#ff9f1c',
      life: '#80ed99',
      text: '#f4f6ff',
      textDim: '#9aa5c8',
      danger: '#ff4d6d'
    }
  };

  // Wave composition: which enemy kinds appear from which wave on.
  CONFIG.waveKinds = function waveKinds(wave) {
    var kinds = ['drifter'];
    if (wave >= 2) kinds.push('chaser');
    if (wave >= 3) kinds.push('splitter');
    if (wave >= 4) kinds.push('dasher');
    return kinds;
  };

  // How many enemies a wave throws at the player.
  CONFIG.waveEnemyCount = function waveEnemyCount(wave) {
    return CONFIG.waveEnemyBase + CONFIG.waveEnemyPerWave * (wave - 1);
  };

  // Spawn pacing for a wave: faster as waves climb, never below the floor.
  CONFIG.waveSpawnInterval = function waveSpawnInterval(wave) {
    var interval = CONFIG.enemySpawnIntervalStart -
      CONFIG.enemySpawnIntervalFalloff * (wave - 1);
    return Math.max(CONFIG.enemySpawnIntervalMin, interval);
  };

  global.STARSHARD_CONFIG = CONFIG;
})(typeof window !== 'undefined' ? window : globalThis);
