/*
 * HALCYON ARCHIMEDES - Controls Module
 * Keyboard and pointer input handling mapped to logical canvas coordinates.
 */
(function (global) {
  'use strict';

  const HA = (global.HA = global.HA || {});

  function mapKey(code, isDown) {
    const input = HA.STATE.input;
    switch (code) {
      case 'ArrowLeft':
      case 'KeyA':
        input.left = isDown;
        return true;
      case 'ArrowRight':
      case 'KeyD':
        input.right = isDown;
        return true;
      case 'ArrowUp':
      case 'KeyW':
        input.up = isDown;
        return true;
      case 'ArrowDown':
      case 'KeyS':
        input.down = isDown;
        return true;
      case 'Space':
        input.pulse = isDown;
        return true;
      default:
        return false;
    }
  }

  const Controls = {
    init: function (canvas) {
      window.addEventListener('keydown', function (e) {
        if (mapKey(e.code, true)) {
          e.preventDefault();
          return;
        }
        if (e.repeat) return;

        const state = HA.STATE;
        if (e.code === 'KeyP' || e.code === 'Escape') {
          if (state.mode === state.MODES.PLAYING) {
            state.setMode(state.MODES.PAUSED);
          } else if (state.mode === state.MODES.PAUSED) {
            state.setMode(state.MODES.PLAYING);
          }
        } else if (e.code === 'KeyR') {
          if (state.mode === state.MODES.PLAYING || state.mode === state.MODES.PAUSED) {
            HA.LEVELS.load(state.levelIndex);
            state.setMode(state.MODES.PLAYING);
          }
        } else if (e.code === 'KeyM') {
          if (HA.AUDIO) HA.AUDIO.toggleMute();
        } else if (e.code === 'Digit1' && state.pumps) {
          state.pumps.nodeA.active = !state.pumps.nodeA.active;
          if (HA.AUDIO) HA.AUDIO.playClick();
        } else if (e.code === 'Digit2' && state.pumps) {
          state.pumps.nodeB.active = !state.pumps.nodeB.active;
          if (HA.AUDIO) HA.AUDIO.playClick();
        }
      });

      window.addEventListener('keyup', function (e) {
        mapKey(e.code, false);
      });

      window.addEventListener('blur', function () {
        const input = HA.STATE.input;
        input.left = false;
        input.right = false;
        input.up = false;
        input.down = false;
        input.pulse = false;
      });

      if (canvas) {
        canvas.addEventListener('pointerdown', function (e) {
          if (HA.AUDIO) HA.AUDIO.unlock();
          const rect = canvas.getBoundingClientRect();
          const scaleX = HA.CONFIG.WIDTH / rect.width;
          const scaleY = HA.CONFIG.HEIGHT / rect.height;
          const wx = (e.clientX - rect.left) * scaleX;
          const wy = (e.clientY - rect.top) * scaleY;

          // Toggle Node A or Node B if clicked directly
          const pumps = HA.STATE.pumps;
          if (pumps) {
            const distA = Math.hypot(wx - (pumps.nodeA.x1 + pumps.nodeA.x2) * 0.5, wy - (pumps.nodeA.y1 + pumps.nodeA.y2) * 0.5);
            const distB = Math.hypot(wx - (pumps.nodeB.x1 + pumps.nodeB.x2) * 0.5, wy - (pumps.nodeB.y1 + pumps.nodeB.y2) * 0.5);
            if (distA < 62) {
              pumps.nodeA.active = !pumps.nodeA.active;
              if (HA.AUDIO) HA.AUDIO.playClick();
              return;
            }
            if (distB < 62) {
              pumps.nodeB.active = !pumps.nodeB.active;
              if (HA.AUDIO) HA.AUDIO.playClick();
              return;
            }
          }

          HA.WATER.splash(wx, 18);
          if (HA.PHYSICS) {
            HA.PHYSICS.spawnSplashParticles(wx, Math.min(wy, HA.WATER.getSurfaceY(wx)), 8, 0.85);
          }
          if (HA.AUDIO) HA.AUDIO.playSplash(0.5);
        });
      }
    }
  };

  HA.CONTROLS = Controls;
})(window);
