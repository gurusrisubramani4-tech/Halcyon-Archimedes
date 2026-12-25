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
      el.cycle = document.getElementById('hud-cycle');
      el.pumps = document.getElementById('hud-pumps');
      el.parcels = document.getElementById('hud-parcels');
      el.cistern = document.getElementById('hud-cistern');
      el.tidepool = document.getElementById('hud-tidepool');
      el.buoyancyBar = document.getElementById('hud-buoyancy-bar');
      el.tempLabel = document.getElementById('hud-temp-label');
      el.tempBar = document.getElementById('hud-temp-bar');
      el.settingVolume = document.getElementById('setting-volume');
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
      el.overlayGameOver = document.getElementById('overlay-gameover');
      el.gameOverReason = document.getElementById('gameover-reason');
      el.levelGrid = document.getElementById('level-grid');
      el.settingSound = document.getElementById('setting-sound');
      el.settingWaves = document.getElementById('setting-waves');
      el.settingDebug = document.getElementById('setting-debug');
      el.tutorialCard = document.getElementById('tutorial-card');
      el.tutorialBadge = document.getElementById('tutorial-step-badge');
      el.tutorialTitle = document.getElementById('tutorial-title');
      el.tutorialText = document.getElementById('tutorial-text');
      el.tutorialBar = document.getElementById('tutorial-progress-bar');

      this.tutorial = { step: 0, dismissed: false, timer: 0 };

      bindClick(document.getElementById('btn-tutorial-skip'), () => {
        this.tutorial.dismissed = true;
        if (el.tutorialCard) el.tutorialCard.classList.remove('is-visible');
      });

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
      if (el.settingVolume) {
        el.settingVolume.addEventListener('input', function () {
          if (HA.AUDIO) {
            HA.AUDIO.masterVolume = parseFloat(el.settingVolume.value);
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

      bindClick(document.getElementById('btn-retry'), function () {
        HA.LEVELS.load(HA.STATE.levelIndex);
        HA.STATE.setMode(HA.STATE.MODES.PLAYING);
      });

      bindClick(document.getElementById('btn-gameover-menu'), function () {
        HA.STATE.setMode(HA.STATE.MODES.MENU);
      });

      bindClick(el.muteBtn, function () {
        if (HA.AUDIO) HA.AUDIO.toggleMute();
      });

      this.updateStatic();
      this.updateMuteButton();
      this.syncOverlays(HA.STATE.mode);
    },

    loadProgress: function () {
      try {
        const raw = window.localStorage.getItem('halcyon_archimedes_progress');
        return raw ? JSON.parse(raw) : { completed: {}, bestScore: 0 };
      } catch (e) {
        return { completed: {}, bestScore: 0 };
      }
    },

    saveProgress: function (levelIndex, score) {
      try {
        const prog = this.loadProgress();
        prog.completed[String(levelIndex)] = true;
        if (score > (prog.bestScore || 0)) prog.bestScore = score;
        window.localStorage.setItem('halcyon_archimedes_progress', JSON.stringify(prog));
      } catch (e) {
        // Ignore storage errors (e.g. private browsing)
      }
    },

    buildLevelGrid: function () {
      if (!el.levelGrid || !HA.LEVELS) return;
      const prog = this.loadProgress();
      el.levelGrid.innerHTML = '';
      HA.LEVELS.list.forEach(function (lvl, idx) {
        const cleared = Boolean(prog.completed && prog.completed[String(idx)]);
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'level-card';
        card.innerHTML =
          '<div class="level-card-num">Basin ' + (idx + 1) + (cleared ? ' • ✓ Cleared' : '') + '</div>' +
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
        el.overlayComplete,
        el.overlayGameOver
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
      if (el.cycle && s.cycle) el.cycle.textContent = s.cycle.hours.toFixed(1) + 'h / 12h';
      if (el.pumps && s.pumps) {
        el.pumps.textContent = s.pumps.nodeA.angularVel.toFixed(1) + ' / ' + s.pumps.nodeB.angularVel.toFixed(1);
      }
      if (el.parcels && s.waterParcels) el.parcels.textContent = String(s.waterParcels.length);
      if (el.cistern && s.cistern) {
        el.cistern.textContent = Math.round((s.cistern.volume / s.cistern.target) * 100) + '%';
      }
      if (el.tidepool && s.basin) {
        el.tidepool.textContent = Math.round((s.basin.volume / s.basin.capacity) * 100) + '%';
      }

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

      this.updateTutorial();
    },

    updateTutorial: function () {
      if (!el.tutorialCard || !this.tutorial) return;
      const s = HA.STATE;
      const show = s.mode === s.MODES.PLAYING && s.levelIndex === 0 && !this.tutorial.dismissed;
      if (!show) {
        el.tutorialCard.classList.remove('is-visible');
        return;
      }

      el.tutorialCard.classList.add('is-visible');
      const pumps = s.pumps;
      if (!pumps) return;

      const t = this.tutorial;
      const a = pumps.nodeA;
      const b = pumps.nodeB;
      const bothActive = a.active && b.active;
      const rotating = Math.abs(a.angularVel) > 2.8 || Math.abs(b.angularVel) > 2.8;
      const parcelsMoving = s.waterParcels && s.waterParcels.length >= 4;
      const cisternHigh = a.waterLevel >= 75 || b.waterLevel >= 75;

      // Auto-advance interactive steps as the player performs actions
      if (t.step === 0 && rotating) t.step = 1;
      else if (t.step === 1 && parcelsMoving) t.step = 2;
      else if (t.step === 2 && bothActive) t.step = 3;
      else if (t.step === 3 && cisternHigh) t.step = 4;

      const steps = [
        {
          badge: 'Step 1 / 4',
          title: 'Rotate the Screw-Pumps',
          text: 'Hold <kbd>E</kbd> (Node A) or <kbd>L</kbd> (Node B) — or scroll the mouse wheel over a pump — to spin it clockwise.',
          pct: 25
        },
        {
          badge: 'Step 2 / 4',
          title: 'Move Water Parcels',
          text: 'Watch liquid parcels ascend the spiral chambers from the tidepool toward the upper cisterns.',
          pct: 50
        },
        {
          badge: 'Step 3 / 4',
          title: 'Activate Both Nodes',
          text: 'Press <kbd>1</kbd> and <kbd>2</kbd> (or click each pump) so both Node A and Node B stay active together.',
          pct: 75
        },
        {
          badge: 'Step 4 / 4',
          title: 'Fill the Upper Cistern',
          text: 'Keep lifting water until a cistern reaches <strong>75%</strong> to trigger overhead transfer flow.',
          pct: 90
        },
        {
          badge: 'Tutorial Complete',
          title: 'Sheltered Cove Mastered!',
          text: 'Great work! Now dive with <kbd>S</kbd>/<kbd>&darr;</kbd> and collect all 3 beacons to clear the basin.',
          pct: 100
        }
      ];

      const current = steps[Math.min(t.step, steps.length - 1)];
      if (el.tutorialBadge) el.tutorialBadge.textContent = current.badge;
      if (el.tutorialTitle) el.tutorialTitle.textContent = current.title;
      if (el.tutorialText) el.tutorialText.innerHTML = current.text;
      if (el.tutorialBar) el.tutorialBar.style.width = current.pct + '%';
      el.tutorialCard.classList.toggle('is-complete', t.step >= 4);
    },

    syncOverlays: function (mode) {
      const M = HA.STATE.MODES;
      if (mode === M.MENU) {
        this.showOverlay(el.overlayMenu);
      } else if (mode === M.PAUSED) {
        this.showOverlay(el.overlayPause);
      } else if (mode === M.LEVEL_COMPLETE) {
        this.saveProgress(HA.STATE.levelIndex, HA.STATE.score);
        this.buildLevelGrid();
        if (el.completeSummary) {
          const prog = this.loadProgress();
          el.completeSummary.textContent =
            HA.STATE.levelName + ' cleared! Score: ' + HA.STATE.score + ' (Best: ' + prog.bestScore + ')';
        }
        this.showOverlay(el.overlayComplete);
      } else if (mode === M.GAME_OVER) {
        if (el.gameOverReason && HA.STATE.cycle) {
          el.gameOverReason.textContent = HA.STATE.cycle.failReason || 'The basin could not be filled in time.';
        }
        this.showOverlay(el.overlayGameOver);
      } else {
        this.showOverlay(null);
      }
    }
  };

  HA.HUD = HUD;
})(window);
