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
      el.tempLabel = document.getElementById('hud-temp-label');
      el.tempBar = document.getElementById('hud-temp-bar');
      el.hint = document.getElementById('hud-hint');
      el.coords = document.getElementById('hud-coords');
      el.muteBtn = document.getElementById('btn-mute');
      el.completeSummary = document.getElementById('complete-summary');

      el.overlayMenu = document.getElementById('overlay-menu');
      el.overlayLevels = document.getElementById('overlay-levels');
      el.overlayInstructions = document.getElementById('overlay-instructions');
      el.overlaySettings = document.getElementById('overlay-settings');
      el.overlayCredits = document.getElementById('overlay-credits');
      el.overlayPause = document.getElementById('overlay-pause');
      el.overlayComplete = document.getElementById('overlay-complete');
      el.levelGrid = document.getElementById('level-grid');
      el.settingSound = document.getElementById('setting-sound');
      el.settingWaves = document.getElementById('setting-waves');
      el.settingDebug = document.getElementById('setting-debug');

      this.buildLevelGrid();

      bindClick(document.getElementById('btn-play'), function () {
        HA.STATE.score = 0;
        HA.LEVELS.load(0);
        HA.STATE.setMode(HA.STATE.MODES.PLAYING);
      });

      bindClick(document.getElementById('btn-open-levels'), () => this.showOverlay(el.overlayLevels));
      bindClick(document.getElementById('btn-open-instructions'), () => this.showOverlay(el.overlayInstructions));
      bindClick(document.getElementById('btn-open-settings'), () => this.showOverlay(el.overlaySettings));
      bindClick(document.getElementById('btn-open-credits'), () => this.showOverlay(el.overlayCredits));

      bindClick(document.getElementById('btn-levels-back'), () => this.showOverlay(el.overlayMenu));
      bindClick(document.getElementById('btn-instructions-back'), () => this.showOverlay(el.overlayMenu));
      bindClick(document.getElementById('btn-settings-back'), () => this.showOverlay(el.overlayMenu));
      bindClick(document.getElementById('btn-credits-back'), () => this.showOverlay(el.overlayMenu));

      if (el.settingSound) {
        el.settingSound.addEventListener('change', function () {
          if (HA.AUDIO) {
            HA.AUDIO.muted = !el.settingSound.checked;
            HA.HUD.updateMuteButton();
          }
        });
      }
      if (el.settingWaves) {
        el.settingWaves.addEventListener('input', function () {
          HA.CONFIG.WATER.AMBIENT_WAVE_AMP = parseFloat(el.settingWaves.value);
        });
      }
      if (el.settingDebug) {
        el.settingDebug.addEventListener('change', function () {
          HA.CONFIG.DEBUG = el.settingDebug.checked;
        });
      }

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

    buildLevelGrid: function () {
      if (!el.levelGrid || !HA.LEVELS) return;
      el.levelGrid.innerHTML = '';
      HA.LEVELS.list.forEach(function (lvl, idx) {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'level-card';
        card.innerHTML =
          '<div class="level-card-num">Basin ' + (idx + 1) + '</div>' +
          '<div class="level-card-title">' + lvl.name + '</div>' +
          '<div class="level-card-meta">' + lvl.targets.length + ' beacons &bull; ' + lvl.buoys.length + ' buoys</div>';
        bindClick(card, function () {
          HA.STATE.score = 0;
          HA.LEVELS.load(idx);
          HA.STATE.setMode(HA.STATE.MODES.PLAYING);
        });
        el.levelGrid.appendChild(card);
      });
    },

    showOverlay: function (target) {
      const list = [
        el.overlayMenu,
        el.overlayLevels,
        el.overlayInstructions,
        el.overlaySettings,
        el.overlayCredits,
        el.overlayPause,
        el.overlayComplete
      ];
      list.forEach(function (node) {
        if (node) node.classList.toggle('is-visible', node === target);
      });
    },

    updateMuteButton: function () {
      if (!el.muteBtn || !HA.AUDIO) return;
      el.muteBtn.textContent = HA.AUDIO.muted ? '🔇' : '🔊';
      if (el.settingSound) el.settingSound.checked = !HA.AUDIO.muted;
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

      if (s.temperature && el.tempLabel && el.tempBar) {
        const t = s.temperature;
        const pct = Math.max(0, Math.min(100, ((t.current - t.min) / (t.max - t.min)) * 100));
        el.tempLabel.textContent = t.current.toFixed(1) + '°C • ' + t.phase;
        el.tempBar.style.width = pct.toFixed(1) + '%';
      }

      if (el.coords) {
        const depthPx = Math.max(0, s.player.y - HA.WATER.getSurfaceY(s.player.x));
        el.coords.textContent = 'Depth: ' + (depthPx / 25).toFixed(1) + 'm';
      }
    },

    syncOverlays: function (mode) {
      const M = HA.STATE.MODES;
      if (mode === M.MENU) {
        this.showOverlay(el.overlayMenu);
      } else if (mode === M.PAUSED) {
        this.showOverlay(el.overlayPause);
      } else if (mode === M.LEVEL_COMPLETE) {
        if (el.completeSummary) {
          el.completeSummary.textContent =
            HA.STATE.levelName + ' cleared! Total Score: ' + HA.STATE.score;
        }
        this.showOverlay(el.overlayComplete);
      } else {
        this.showOverlay(null);
      }
    }
  };

  HA.HUD = HUD;
})(window);
