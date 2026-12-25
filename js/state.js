/*
 * HALCYON ARCHIMEDES - Game State Module
 * Single source of truth for runtime state, entities, scoring, and mode transitions.
 */
(function (global) {
  'use strict';

  const HA = (global.HA = global.HA || {});

  const MODES = {
    MENU: 'menu',
    PLAYING: 'playing',
    PAUSED: 'paused',
    LEVEL_COMPLETE: 'level_complete',
    GAME_OVER: 'game_over'
  };

  function createDefaultPlayer() {
    return {
      x: 180,
      y: 300,
      vx: 0,
      vy: 0,
      angle: 0,
      angularVel: 0,
      radius: HA.CONFIG.PLAYER.RADIUS,
      width: HA.CONFIG.PLAYER.WIDTH,
      height: HA.CONFIG.PLAYER.HEIGHT,
      density: HA.CONFIG.PLAYER.DEFAULT_DENSITY,
      submergedRatio: 0,
      buoyancyForce: 0,
      wasSubmerged: false,
      thrustDir: 0
    };
  }

  HA.STATE = {
    MODES: MODES,
    mode: MODES.MENU,
    time: 0,
    levelIndex: 0,
    levelName: '',
    levelHint: '',
    score: 0,
    waterLevelY: HA.CONFIG.WATER.DEFAULT_LEVEL_Y,
    pulseCooldown: 0,

    player: createDefaultPlayer(),
    buoys: [],     // Dynamic floating/sinking props (crates, amphorae, spheres)
    targets: [],   // Collectible beacons
    obstacles: [], // Submerged pillars / walls / ledges
    particles: [], // Splash droplets & bubbles
    waterParcels: [], // Discrete water parcels moving through screw-pumps, cisterns & transfer route

    // Ambient temperature simulation (expansion & contraction phases)
    temperature: {
      current: 22.0,       // degrees Celsius
      min: 12.0,
      max: 34.0,
      phase: 'Expansion',  // 'Expansion' (warming) | 'Contraction' (cooling)
      efficiency: 1.0,     // multiplier for pump & transfer performance
      thermalFactor: 0.0   // normalized -1 (cold) .. +1 (warm)
    },

    // Finite tidepool/basin water resource
    basin: {
      volume: 82.0,        // 0..100 finite reserve
      capacity: 100.0,
      baseLevelY: 350,     // nominal waterline when volume is 82%
      currentY: 350        // smoothly interpolated waterline Y
    },

    // Upper cistern filling system
    cistern: {
      volume: 0,           // total lifted volume entering the upper cistern
      target: 100,         // completion target capacity
      filled: false
    },

    // 12-hour cycle & failure tracking
    cycle: {
      hours: 0,            // 0.0 .. 12.0 in-game hours
      maxHours: 12.0,
      realDurationSec: 90, // 12 in-game hours = 90 real seconds
      idleTimer: 0,        // tracks inefficient pumping (both nodes idle)
      failReason: ''
    },

    // Two-node Archimedes pump system
    pumps: {
      nodeA: {
        id: 'A',
        label: 'Node A (West)',
        x1: 192, y1: 376,
        x2: 128, y2: 152,
        rotation: 0,
        pumpSpeed: 3.4,    // target magnitude (rad/s)
        angularVel: 3.4,   // live signed angular velocity (rad/s)
        maxSpeed: 7.0,
        waterLevel: 58,    // 0..100
        capacity: 100,
        active: true
      },
      nodeB: {
        id: 'B',
        label: 'Node B (East)',
        x1: 1088, y1: 376,
        x2: 1152, y2: 178,
        rotation: 0,
        pumpSpeed: 2.3,    // target magnitude (rad/s)
        angularVel: 2.3,   // live signed angular velocity (rad/s)
        maxSpeed: 7.0,
        waterLevel: 34,    // 0..100
        capacity: 100,
        active: true
      },
      transferFlow: 0,     // signed flow rate A -> B
      routeMode: 'AUTO',   // 'AUTO' | 'A->B' | 'B->A'
      syncBonus: false,    // true when both nodes coordinate cleanly
      controls: {
        aCW: false,
        aCCW: false,
        bCW: false,
        bCCW: false,
        dragNode: null,
        lastDragY: 0
      }
    },

    input: {
      left: false,
      right: false,
      up: false,
      down: false,
      pulse: false
    },

    resetPlayer: function (spawnX, spawnY) {
      this.player = createDefaultPlayer();
      if (typeof spawnX === 'number') this.player.x = spawnX;
      if (typeof spawnY === 'number') this.player.y = spawnY;
    },

    setMode: function (nextMode) {
      this.mode = nextMode;
      if (HA.HUD && typeof HA.HUD.syncOverlays === 'function') {
        HA.HUD.syncOverlays(nextMode);
      }
    },

    getCollectedCount: function () {
      let count = 0;
      for (let i = 0; i < this.targets.length; i++) {
        if (this.targets[i].collected) count++;
      }
      return count;
    }
  };
})(window);
