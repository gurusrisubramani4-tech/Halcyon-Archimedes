/*
 * HALCYON ARCHIMEDES - HUD Module
 * DOM bindings for metrics, overlays, buttons, and status bar.
 */
(function (global) {
  'use strict';

  const HA = (global.HA = global.HA || {});

  const el = {};

  function bindClick(node, handler) {
    if (!node) return;
    node.addEventListener('click', function () {
      if (HA.AUDIO) HA.AUDIO.playClick();
      handler();
    });
  }

  const HUD = {
    init: function () {
      el.levelName = document.getElementById('hud-level-name');
      el.level = document.getElementById('hud-level');
      el.score = document.getElementById('hud-score');
      el.targets = document.getElementById('hud-targets');
      el.buoyancyBar = document.getElementById('hud-buoyancy-bar');
      el.hint = document.getElementById('hud-hint');
      el.coords = document.getElementById('hud-coords');
      el.muteBtn = document.getElementById('btn-mute');
      el.completeSummary = document.getElementById('complete-summary');

      el.overlayMenu = document.getElementById('overlay-menu');
      el.overlayPause = document.getElementById('overlay-pause');
      el.overlayComplete = document.getElementById('overlay-complete');

      bindClick(document.getElementById('btn-play'), function () {
        HA.STATE.score = 0;
        HA.LEVELS.load(0);
        HA.STATE.setMode(HA.STATE.MODES.PLAYING);
      });

      bindClick(document.getElementById('btn-pause'), function () {
        const s = HA.STATE;
        if (s.mode === s.MODES.PLAYING) s.setMode(s.MODES.PAUSED);
        else if (s.mode === s.MODES.PAUSED) s.setMode(s.MODES.PLAYING);
      });

      bindClick(document.getElementById('btn-resume'), function () {
        HA.STATE.setMode(HA.STATE.MODES.PLAYING);
      });

      bindClick(document.getElementById('btn-reset'), function () {
        HA.LEVELS.load(HA.STATE.levelIndex);
        if (HA.STATE.mode === HA.STATE.MODES.PAUSED || HA.STATE.mode === HA.STATE.MODES.LEVEL_COMPLETE) {
          HA.STATE.setMode(HA.STATE.MODES.PLAYING);
        }
      });

      bindClick(document.getElementById('btn-restart'), function () {
        HA.LEVELS.load(HA.STATE.levelIndex);
        HA.STATE.setMode(HA.STATE.MODES.PLAYING);
      });

      bindClick(document.getElementById('btn-menu'), function () {
        HA.STATE.setMode(HA.STATE.MODES.MENU);
      });

      bindClick(document.getElementById('btn-next'), function () {
        const nextIdx = (HA.STATE.levelIndex + 1) % HA.LEVELS.count();
        HA.LEVELS.load(nextIdx);
        HA.STATE.setMode(HA.STATE.MODES.PLAYING);
      });

      bindClick(document.getElementById('btn-replay-level'), function () {
        HA.LEVELS.load(HA.STATE.levelIndex);
        HA.STATE.setMode(HA.STATE.MODES.PLAYING);
      });

      bindClick(el.muteBtn, function () {
        if (HA.AUDIO) HA.AUDIO.toggleMute();
      });

      this.updateStatic();
      this.updateMuteButton();
      this.syncOverlays(HA.STATE.mode);
    },

    updateMuteButton: function () {
      if (!el.muteBtn || !HA.AUDIO) return;
      el.muteBtn.textContent = HA.AUDIO.muted ? '🔇' : '🔊';
    },

    updateStatic: function () {
      const s = HA.STATE;
      if (el.levelName) el.levelName.textContent = s.levelName;
      if (el.level) el.level.textContent = (s.levelIndex + 1) + ' / ' + HA.LEVELS.count();
      if (el.hint) el.hint.textContent = s.levelHint;
    },

    update: function () {
      const s = HA.STATE;
      if (el.score) el.score.textContent = String(s.score);
      if (el.targets) el.targets.textContent = s.getCollectedCount() + ' / ' + s.targets.length;

      if (el.buoyancyBar) {
        const pct = Math.max(0, Math.min(100, s.player.buoyancyForce * 62));
        el.buoyancyBar.style.width = pct.toFixed(1) + '%';
      }

      if (el.coords) {
        const depthPx = Math.max(0, s.player.y - HA.WATER.getSurfaceY(s.player.x));
        el.coords.textContent = 'Depth: ' + (depthPx / 25).toFixed(1) + 'm';
      }
    },

    syncOverlays: function (mode) {
      const M = HA.STATE.MODES;
      if (el.overlayMenu) el.overlayMenu.classList.toggle('is-visible', mode === M.MENU);
      if (el.overlayPause) el.overlayPause.classList.toggle('is-visible', mode === M.PAUSED);
      if (el.overlayComplete) {
        el.overlayComplete.classList.toggle('is-visible', mode === M.LEVEL_COMPLETE);
        if (mode === M.LEVEL_COMPLETE && el.completeSummary) {
          el.completeSummary.textContent =
            HA.STATE.levelName + ' cleared! Total Score: ' + HA.STATE.score;
        }
      }
    }
  };

  HA.HUD = HUD;
})(window);
