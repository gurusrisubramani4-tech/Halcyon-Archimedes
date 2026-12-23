/*
 * HALCYON ARCHIMEDES - Main Entry Point
 * Bootstraps all modules and runs the fixed-timestep requestAnimationFrame loop.
 */
(function (global) {
  'use strict';

  const HA = (global.HA = global.HA || {});

  let lastTimestamp = 0;
  let accumulator = 0;

  function step(dt) {
    const state = HA.STATE;
    state.time += dt;

    // Keep water alive on the title screen for ambient atmosphere
    if (HA.WATER) {
      HA.WATER.update(dt, state.time);
    }

    if (state.mode === state.MODES.PLAYING) {
      HA.PHYSICS.update(dt);
    } else if (state.mode === state.MODES.MENU) {
      // Gentle bobbing preview for the vessel on the menu screen
      const p = state.player;
      const surfaceY = HA.WATER.getSurfaceY(p.x);
      p.y += (surfaceY - p.y) * 4 * dt;
      p.angle = Math.atan(HA.WATER.getSurfaceSlope(p.x)) * 0.7;
    }
  }

  function frame(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const rawDt = (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;

    const dt = Math.min(rawDt, HA.CONFIG.MAX_FRAME_DT);
    accumulator += dt;

    const fixedDt = HA.CONFIG.FIXED_DT;
    while (accumulator >= fixedDt) {
      step(fixedDt);
      accumulator -= fixedDt;
    }

    HA.RENDERER.render();
    HA.HUD.update();

    global.requestAnimationFrame(frame);
  }

  function boot() {
    const canvas = document.getElementById('game-canvas');
    if (!canvas) return;

    canvas.width = HA.CONFIG.WIDTH;
    canvas.height = HA.CONFIG.HEIGHT;

    HA.RENDERER.init(canvas);
    HA.CONTROLS.init(canvas);
    HA.LEVELS.load(0);
    HA.HUD.init();

    global.requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
