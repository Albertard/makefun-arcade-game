// Starshard Salvage — synthesized sound effects with WebAudio.
// No audio files: every sound is an oscillator (and a noise buffer for
// explosions) shaped by a gain envelope. M toggles mute.
(function (global) {
  'use strict';

  function createSoundBank() {
    var context = null;
    var master = null;
    var muted = false;
    var noiseBuffer = null;

    function ensureContext() {
      if (context) {
        if (context.state === 'suspended') context.resume();
        return context;
      }
      var AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.32;
      master.connect(context.destination);
      var length = Math.floor(context.sampleRate * 0.4);
      noiseBuffer = context.createBuffer(1, length, context.sampleRate);
      var data = noiseBuffer.getChannelData(0);
      for (var i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      return context;
    }

    function tone(options) {
      if (muted) return;
      var ctx = ensureContext();
      if (!ctx) return;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      var now = ctx.currentTime;
      osc.type = options.type || 'square';
      osc.frequency.setValueAtTime(options.from, now);
      if (options.to !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, options.to), now + options.duration);
      }
      gain.gain.setValueAtTime(options.volume || 0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + options.duration);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + options.duration + 0.02);
    }

    function noise(options) {
      if (muted) return;
      var ctx = ensureContext();
      if (!ctx) return;
      var source = ctx.createBufferSource();
      source.buffer = noiseBuffer;
      var filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = options.cutoff || 1200;
      var gain = ctx.createGain();
      var now = ctx.currentTime;
      gain.gain.setValueAtTime(options.volume || 0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + options.duration);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      source.start(now);
      source.stop(now + options.duration + 0.02);
    }

    return {
      unlock: function unlock() {
        ensureContext();
      },
      toggleMute: function toggleMute() {
        muted = !muted;
        return muted;
      },
      isMuted: function isMuted() {
        return muted;
      },
      shoot: function shoot() {
        tone({ type: 'square', from: 880, to: 320, duration: 0.09, volume: 0.12 });
      },
      enemyHit: function enemyHit() {
        tone({ type: 'triangle', from: 240, to: 120, duration: 0.06, volume: 0.14 });
      },
      explosion: function explosion(big) {
        noise({ duration: big ? 0.45 : 0.25, cutoff: big ? 900 : 1400, volume: big ? 0.4 : 0.25 });
        tone({ type: 'sawtooth', from: 160, to: 40, duration: big ? 0.4 : 0.22, volume: 0.2 });
      },
      playerHit: function playerHit() {
        tone({ type: 'sawtooth', from: 320, to: 50, duration: 0.5, volume: 0.3 });
        noise({ duration: 0.4, cutoff: 800, volume: 0.3 });
      },
      shardPickup: function shardPickup(comboStep) {
        var base = 660 + comboStep * 90;
        tone({ type: 'sine', from: base, to: base * 1.5, duration: 0.12, volume: 0.18 });
      },
      powerup: function powerup() {
        tone({ type: 'sine', from: 523, duration: 0.1, volume: 0.2 });
        setTimeout(function () { tone({ type: 'sine', from: 784, duration: 0.14, volume: 0.2 }); }, 90);
      },
      waveStart: function waveStart() {
        tone({ type: 'square', from: 440, duration: 0.09, volume: 0.16 });
        setTimeout(function () { tone({ type: 'square', from: 660, duration: 0.12, volume: 0.16 }); }, 110);
      },
      gameOver: function gameOver() {
        tone({ type: 'triangle', from: 392, to: 196, duration: 0.35, volume: 0.22 });
        setTimeout(function () { tone({ type: 'triangle', from: 311, to: 155, duration: 0.5, volume: 0.22 }); }, 300);
      }
    };
  }

  global.STARSHARD_AUDIO = { createSoundBank: createSoundBank };
})(typeof window !== 'undefined' ? window : globalThis);
