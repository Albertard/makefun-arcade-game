// Starshard Salvage — deterministic seeded random numbers.
// The live game seeds from the clock; the screenshot scenes seed with 1,
// so the same shot always lays out the same arena.
(function (global) {
  'use strict';

  // mulberry32: small, fast, deterministic for a 32-bit seed.
  function createSeededRandom(seed) {
    var state = seed >>> 0;
    return function nextRandom() {
      state = (state + 0x6D2B79F5) >>> 0;
      var t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeRandomHelpers(random) {
    return {
      // Float in [min, max).
      range: function range(min, max) {
        return min + random() * (max - min);
      },
      // Integer in [min, max] inclusive.
      int: function intInRange(min, max) {
        return Math.floor(min + random() * (max - min + 1));
      },
      // One element of an array.
      pick: function pick(items) {
        return items[Math.floor(random() * items.length)];
      },
      // True with the given probability.
      chance: function chance(probability) {
        return random() < probability;
      },
      // Angle in radians, full circle.
      angle: function randomAngle() {
        return random() * Math.PI * 2;
      }
    };
  }

  global.STARSHARD_RANDOM = {
    createSeededRandom: createSeededRandom,
    makeRandomHelpers: makeRandomHelpers
  };
})(typeof window !== 'undefined' ? window : globalThis);
