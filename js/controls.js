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
        } else if (e.code === 'KeyQ' && state.pumps) {
          state.pumps.controls.aCCW = true;
        } else if (e.code === 'KeyE' && state.pumps) {
          state.pumps.controls.aCW = true;
        } else if (e.code === 'KeyJ' && state.pumps) {
          state.pumps.controls.bCCW = true;
        } else if (e.code === 'KeyL' && state.pumps) {
          state.pumps.controls.bCW = true;
        } else if ((e.code === 'Equal' || e.code === 'NumpadAdd') && state.pumps) {
          state.pumps.nodeA.pumpSpeed = Math.min(state.pumps.nodeA.maxSpeed, state.pumps.nodeA.pumpSpeed + 0.6);
          state.pumps.nodeB.pumpSpeed = Math.min(state.pumps.nodeB.maxSpeed, state.pumps.nodeB.pumpSpeed + 0.6);
        } else if ((e.code === 'Minus' || e.code === 'NumpadSubtract') && state.pumps) {
          state.pumps.nodeA.pumpSpeed = Math.max(0.5, state.pumps.nodeA.pumpSpeed - 0.6);
          state.pumps.nodeB.pumpSpeed = Math.max(0.5, state.pumps.nodeB.pumpSpeed - 0.6);
        } else if (e.code === 'KeyT' && state.pumps) {
          const modes = ['AUTO', 'A->B', 'B->A'];
          const idx = modes.indexOf(state.pumps.routeMode || 'AUTO');
          state.pumps.routeMode = modes[(idx + 1) % modes.length];
          if (HA.AUDIO) HA.AUDIO.playClick();
        }
      });

      window.addEventListener('keyup', function (e) {
        mapKey(e.code, false);
        const pc = HA.STATE.pumps && HA.STATE.pumps.controls;
        if (!pc) return;
        if (e.code === 'KeyQ') pc.aCCW = false;
        else if (e.code === 'KeyE') pc.aCW = false;
        else if (e.code === 'KeyJ') pc.bCCW = false;
        else if (e.code === 'KeyL') pc.bCW = false;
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

        // Mouse wheel adjusts rotation speed/direction over Node A or Node B
        canvas.addEventListener('wheel', function (e) {
          const pumps = HA.STATE.pumps;
          if (!pumps) return;
          const rect = canvas.getBoundingClientRect();
          const wx = (e.clientX - rect.left) * (HA.CONFIG.WIDTH / rect.width);
          const wy = (e.clientY - rect.top) * (HA.CONFIG.HEIGHT / rect.height);
          const distA = Math.hypot(wx - (pumps.nodeA.x1 + pumps.nodeA.x2) * 0.5, wy - (pumps.nodeA.y1 + pumps.nodeA.y2) * 0.5);
          const distB = Math.hypot(wx - (pumps.nodeB.x1 + pumps.nodeB.x2) * 0.5, wy - (pumps.nodeB.y1 + pumps.nodeB.y2) * 0.5);
          const delta = e.deltaY < 0 ? 0.6 : -0.6;
          if (distA < 90) {
            e.preventDefault();
            pumps.nodeA.angularVel = Math.max(-pumps.nodeA.maxSpeed, Math.min(pumps.nodeA.maxSpeed, pumps.nodeA.angularVel + delta * 1.6));
          } else if (distB < 90) {
            e.preventDefault();
            pumps.nodeB.angularVel = Math.max(-pumps.nodeB.maxSpeed, Math.min(pumps.nodeB.maxSpeed, pumps.nodeB.angularVel + delta * 1.6));
          }
        }, { passive: false });
      }
    }
  };

  HA.CONTROLS = Controls;
})(window);
