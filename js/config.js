/*
 * HALCYON ARCHIMEDES - Configuration Module
 * Centralized constants, world dimensions, physics tuning, and palette.
 */
(function (global) {
  'use strict';

  const HA = (global.HA = global.HA || {});

  HA.CONFIG = {
    TITLE: 'HALCYON ARCHIMEDES',
    VERSION: '0.1.0',

    // Logical canvas resolution (scaled cleanly via CSS)
    WIDTH: 1280,
    HEIGHT: 720,

    // Fixed simulation timestep (seconds)
    FIXED_DT: 1 / 60,
    MAX_FRAME_DT: 0.05,

    // Physics & Archimedes buoyancy tuning
    GRAVITY: 980,              // px/s^2
    WATER_DENSITY: 1.0,        // normalized fluid density
    AIR_DRAG: 0.992,           // per-step damping in air
    WATER_DRAG: 0.935,         // per-step damping in water
    ANGULAR_DRAG: 0.91,
    THRUST_FORCE: 640,         // horizontal vessel thrust
    BALLAST_MIN: 0.55,         // lighter than water (floats high)
    BALLAST_MAX: 1.48,         // heavier than water (sinks smoothly)
    BALLAST_RATE: 0.95,        // density change per second
    WAVE_IMPULSE_STRENGTH: 18, // Spacebar pulse wave strength

    // Spring-wave water grid
    WATER: {
      COLUMNS: 96,
      DEFAULT_LEVEL_Y: 360,
      TENSION: 0.028,
      DAMPING: 0.032,
      SPREAD: 0.22,
      PASSES: 3,
      AMBIENT_WAVE_AMP: 2.2
    },

    // Vessel defaults
    PLAYER: {
      RADIUS: 24,
      WIDTH: 58,
      HEIGHT: 34,
      DEFAULT_DENSITY: 0.88
    },

    // Visual palette (sunlit Aegean / brass-and-marble)
    COLORS: {
      SKY_TOP: '#12334f',
      SKY_MID: '#2d6e8e',
      SKY_HORIZON: '#d9b98c',
      SUN_CORE: '#fff2cc',
      SUN_GLOW: 'rgba(255, 224, 150, 0.28)',
      DISTANT_ISLAND: 'rgba(26, 62, 84, 0.72)',
      MID_ISLAND: 'rgba(18, 44, 62, 0.88)',
      WATER_SURFACE: '#7ce0ef',
      WATER_TOP: 'rgba(54, 168, 194, 0.74)',
      WATER_DEEP: 'rgba(7, 34, 54, 0.94)',
      FOAM: 'rgba(235, 250, 255, 0.78)',
      BRASS: '#e6b85c',
      BRASS_DARK: '#9e6f22',
      BEACON: '#64f5e4',
      BEACON_GLOW: 'rgba(100, 245, 228, 0.35)',
      STONE: '#8d99a6',
      STONE_DARK: '#4b5563'
    },

    DEBUG: false
  };
})(window);
