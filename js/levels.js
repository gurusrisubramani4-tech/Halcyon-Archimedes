/*
 * HALCYON ARCHIMEDES - Levels Module
 * Handcrafted basin definitions with water depth, pillars, buoys, and beacons.
 */
(function (global) {
  'use strict';

  const HA = (global.HA = global.HA || {});

  const LEVELS = [
    {
      name: 'I. Sheltered Cove',
      hint: 'SHELTERED COVE: Rotate pumps (Q/E & J/L or Mouse Wheel) to lift tidepool water into the cistern • Expansion raises efficiency',
      waterLevelY: 350,
      hasMoonTideEddies: false,
      hasTwoNodeSystem: true,
      hasUpperCistern: true,
      hasTransferRoute: true,
      spawn: { x: 180, y: 310 },
      obstacles: [
        { x: 460, y: 470, w: 90, h: 250 },
        { x: 820, y: 520, w: 120, h: 200 }
      ],
      buoys: [
        { x: 340, y: 320, vx: 0, vy: 0, angle: 0, angularVel: 0, radius: 18, density: 0.62, kind: 'crate' },
        { x: 690, y: 330, vx: 0, vy: 0, angle: 0, angularVel: 0, radius: 16, density: 0.55, kind: 'orb' }
      ],
      targets: [
        { x: 360, y: 500, radius: 20, collected: false },
        { x: 660, y: 600, radius: 20, collected: false },
        { x: 1050, y: 450, radius: 20, collected: false }
      ]
    },
    {
      name: 'II. High-Pressure Tidepool',
      hint: 'HIGH-PRESSURE TIDEPOOL: Coordinate both nodes against moving moon-tide eddies & rapid thermal swings',
      waterLevelY: 310,
      hasMoonTideEddies: true,
      hasTwoNodeSystem: true,
      hasUpperCistern: true,
      hasTransferRoute: true,
      tempCycleRate: 0.24,
      spawn: { x: 140, y: 270 },
      obstacles: [
        { x: 320, y: 380, w: 68, h: 340 },
        { x: 610, y: 260, w: 68, h: 230 },
        { x: 610, y: 600, w: 68, h: 120 },
        { x: 920, y: 380, w: 68, h: 340 }
      ],
      buoys: [
        { x: 240, y: 290, vx: 0, vy: 0, angle: 0, angularVel: 0, radius: 18, density: 0.7, kind: 'crate' },
        { x: 490, y: 300, vx: 0, vy: 0, angle: 0, angularVel: 0, radius: 16, density: 0.52, kind: 'orb' },
        { x: 780, y: 280, vx: 0, vy: 0, angle: 0, angularVel: 0, radius: 18, density: 0.65, kind: 'crate' }
      ],
      targets: [
        { x: 490, y: 575, radius: 20, collected: false },
        { x: 644, y: 545, radius: 20, collected: false },
        { x: 800, y: 440, radius: 20, collected: false },
        { x: 1110, y: 600, radius: 20, collected: false }
      ]
    },
    {
      name: 'III. Deep Cistern',
      hint: 'Master ballast balance to reach the abyssal beacons',
      waterLevelY: 260,
      spawn: { x: 130, y: 230 },
      obstacles: [
        { x: 280, y: 340, w: 58, h: 380 },
        { x: 520, y: 210, w: 58, h: 280 },
        { x: 770, y: 390, w: 58, h: 330 },
        { x: 1000, y: 220, w: 58, h: 310 }
      ],
      buoys: [
        { x: 410, y: 240, vx: 0, vy: 0, angle: 0, angularVel: 0, radius: 16, density: 0.58, kind: 'orb' },
        { x: 660, y: 245, vx: 0, vy: 0, angle: 0, angularVel: 0, radius: 18, density: 0.68, kind: 'crate' },
        { x: 890, y: 250, vx: 0, vy: 0, angle: 0, angularVel: 0, radius: 16, density: 0.54, kind: 'orb' }
      ],
      targets: [
        { x: 420, y: 630, radius: 20, collected: false },
        { x: 660, y: 520, radius: 20, collected: false },
        { x: 890, y: 625, radius: 20, collected: false },
        { x: 1150, y: 400, radius: 20, collected: false }
      ]
    }
  ];

  HA.LEVELS = {
    list: LEVELS,
    count: function () {
      return LEVELS.length;
    },
    load: function (index) {
      const safeIndex = ((index % LEVELS.length) + LEVELS.length) % LEVELS.length;
      const def = LEVELS[safeIndex];
      const state = HA.STATE;

      state.levelIndex = safeIndex;
      state.levelName = def.name;
      state.levelHint = def.hint;
      state.hasMoonTideEddies = Boolean(def.hasMoonTideEddies);
      state.tempCycleRate = def.tempCycleRate || 0.12;
      state.waterLevelY = def.waterLevelY;
      state.particles = [];
      state.pulseCooldown = 0;

      state.obstacles = def.obstacles.map(function (o) {
        return { x: o.x, y: o.y, w: o.w, h: o.h };
      });
      state.buoys = def.buoys.map(function (b) {
        return {
          x: b.x,
          y: b.y,
          vx: b.vx || 0,
          vy: b.vy || 0,
          angle: b.angle || 0,
          angularVel: b.angularVel || 0,
          radius: b.radius,
          density: b.density,
          kind: b.kind,
          submergedRatio: 0,
          buoyancyForce: 0,
          wasSubmerged: false
        };
      });
      state.targets = def.targets.map(function (t) {
        return { x: t.x, y: t.y, radius: t.radius, collected: false };
      });

      state.resetPlayer(def.spawn.x, def.spawn.y);
      if (state.basin) {
        state.basin.volume = 82.0;
        state.basin.currentY = def.waterLevelY;
      }
      if (state.cistern) {
        state.cistern.volume = 0;
        state.cistern.filled = false;
      }
      if (state.cycle) {
        state.cycle.hours = 0;
        state.cycle.idleTimer = 0;
        state.cycle.failReason = '';
      }
      if (HA.WATER) HA.WATER.init(def.waterLevelY);
      if (HA.HUD) HA.HUD.updateStatic();
    }
  };
})(window);
