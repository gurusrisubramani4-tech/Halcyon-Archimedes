/*
 * HALCYON ARCHIMEDES - Water Simulation Module
 * 1D spring-column wave solver with ambient swell, splashes, and height sampling.
 */
(function (global) {
  'use strict';

  const HA = (global.HA = global.HA || {});

  const Water = {
    columns: [],
    spacing: 0,
    baseY: HA.CONFIG.WATER.DEFAULT_LEVEL_Y,

    init: function (baseY) {
      const cfg = HA.CONFIG.WATER;
      const count = cfg.COLUMNS;
      this.baseY = typeof baseY === 'number' ? baseY : cfg.DEFAULT_LEVEL_Y;
      this.spacing = HA.CONFIG.WIDTH / (count - 1);
      this.columns = new Array(count);

      for (let i = 0; i < count; i++) {
        this.columns[i] = {
          x: i * this.spacing,
          height: 0,     // offset from baseY (positive = down)
          velocity: 0
        };
      }
    },

    splash: function (worldX, speed) {
      if (!this.columns.length) return;
      const index = Math.round(worldX / this.spacing);
      const clamped = Math.max(0, Math.min(this.columns.length - 1, index));
      const strength = Math.max(-28, Math.min(28, speed));
      this.columns[clamped].velocity += strength;
      if (clamped > 0) this.columns[clamped - 1].velocity += strength * 0.45;
      if (clamped < this.columns.length - 1) this.columns[clamped + 1].velocity += strength * 0.45;
    },

    pulseWave: function (worldX, strength) {
      const s = strength || HA.CONFIG.WAVE_IMPULSE_STRENGTH;
      this.splash(worldX - 18, -s);
      this.splash(worldX, s * 1.4);
      this.splash(worldX + 18, -s);
    },

    update: function (dt, elapsedTime) {
      const cfg = HA.CONFIG.WATER;
      const cols = this.columns;
      const n = cols.length;
      if (!n) return;

      // Gentle ambient swell + Hooke's law spring update
      for (let i = 0; i < n; i++) {
        const col = cols[i];
        const ambient =
          Math.sin(elapsedTime * 1.4 + i * 0.22) * cfg.AMBIENT_WAVE_AMP +
          Math.cos(elapsedTime * 0.8 - i * 0.11) * (cfg.AMBIENT_WAVE_AMP * 0.6);
        const displacement = col.height - ambient;
        col.velocity += -cfg.TENSION * displacement - cfg.DAMPING * col.velocity;
        col.height += col.velocity * (dt * 60);
      }

      // Propagate waves between neighboring columns
      const leftDeltas = new Float32Array(n);
      const rightDeltas = new Float32Array(n);
      for (let pass = 0; pass < cfg.PASSES; pass++) {
        for (let i = 0; i < n; i++) {
          if (i > 0) {
            leftDeltas[i] = cfg.SPREAD * (cols[i].height - cols[i - 1].height);
            cols[i - 1].velocity += leftDeltas[i];
          }
          if (i < n - 1) {
            rightDeltas[i] = cfg.SPREAD * (cols[i].height - cols[i + 1].height);
            cols[i + 1].velocity += rightDeltas[i];
          }
        }
        for (let i = 0; i < n; i++) {
          if (i > 0) cols[i - 1].height += leftDeltas[i];
          if (i < n - 1) cols[i + 1].height += rightDeltas[i];
        }
      }
    },

    getSurfaceY: function (worldX) {
      const cols = this.columns;
      if (!cols.length) return this.baseY;
      const f = Math.max(0, Math.min(cols.length - 1.001, worldX / this.spacing));
      const i = Math.floor(f);
      const t = f - i;
      const h = cols[i].height * (1 - t) + cols[i + 1].height * t;
      return this.baseY + h;
    },

    getSurfaceSlope: function (worldX) {
      const d = 12;
      const y1 = this.getSurfaceY(worldX - d);
      const y2 = this.getSurfaceY(worldX + d);
      return (y2 - y1) / (d * 2);
    }
  };

  HA.WATER = Water;
})(window);
