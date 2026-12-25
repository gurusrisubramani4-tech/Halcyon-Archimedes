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

    // Update ambient temperature cycle (expansion & contraction phases)
    if (state.temperature) {
      const temp = state.temperature;
      const mid = (temp.min + temp.max) * 0.5;
      const amp = (temp.max - temp.min) * 0.5;
      const cycleRate = 0.12; // ~52s full thermal cycle
      const wave = Math.sin(state.time * cycleRate);
      const slope = Math.cos(state.time * cycleRate);
      temp.current = mid + wave * amp;
      temp.thermalFactor = wave; // -1..+1
      temp.phase = slope >= 0 ? 'Expansion' : 'Contraction';
      // Warmer expansion boosts fluid mobility; cooler contraction increases viscosity drag
      temp.efficiency = 0.85 + (wave + 1) * 0.15; // 0.85 .. 1.15
    }

    // Keep water alive on the title screen for ambient atmosphere
    if (HA.WATER) {
      HA.WATER.update(dt, state.time);
    }

    // Update two-node Archimedes pump system with smooth accel/decel
    if (state.pumps) {
      const a = state.pumps.nodeA;
      const b = state.pumps.nodeB;
      const pc = state.pumps.controls;
      const baseY = HA.WATER ? HA.WATER.baseY : 350;
      a.y1 = baseY + 26;
      b.y1 = baseY + 26;

      const tempEff = state.temperature ? state.temperature.efficiency : 1.0;

      // Step Node A angular velocity (CW positive, CCW negative)
      let targetA = a.active ? a.pumpSpeed * tempEff : 0;
      if (pc && pc.aCW) targetA = a.maxSpeed * tempEff;
      else if (pc && pc.aCCW) targetA = -a.maxSpeed * tempEff;
      a.angularVel += (targetA - a.angularVel) * Math.min(1, 5.5 * dt);
      a.rotation += a.angularVel * dt;

      if (a.angularVel > 0.15) {
        a.waterLevel = Math.min(a.capacity, a.waterLevel + a.angularVel * 3.8 * tempEff * dt);
      } else if (a.angularVel < -0.15) {
        a.waterLevel = Math.max(0, a.waterLevel + a.angularVel * 2.5 * dt);
      } else {
        a.waterLevel = Math.max(0, a.waterLevel - 1.5 * dt);
      }

      // Step Node B angular velocity
      let targetB = b.active ? b.pumpSpeed * tempEff : 0;
      if (pc && pc.bCW) targetB = b.maxSpeed * tempEff;
      else if (pc && pc.bCCW) targetB = -b.maxSpeed * tempEff;
      b.angularVel += (targetB - b.angularVel) * Math.min(1, 5.5 * dt);
      b.rotation += b.angularVel * dt;

      if (b.angularVel > 0.15) {
        b.waterLevel = Math.min(b.capacity, b.waterLevel + b.angularVel * 3.4 * tempEff * dt);
      } else if (b.angularVel < -0.15) {
        b.waterLevel = Math.max(0, b.waterLevel + b.angularVel * 2.5 * dt);
      } else {
        b.waterLevel = Math.max(0, b.waterLevel - 1.5 * dt);
      }

      // Update moving receding moon-tide eddies (environmental obstacles)
      state.eddies = [];
      let eddyBlockFactor = 1.0;
      if (state.hasMoonTideEddies) {
        for (let i = 0; i < 2; i++) {
          const ex = HA.CONFIG.WIDTH * (0.34 + i * 0.34) + Math.sin(state.time * (0.55 + i * 0.25) + i * 2) * 110;
          const ey = baseY + 125 + Math.cos(state.time * 0.8 + i) * 35;
          const r = 46 + Math.sin(state.time * 1.4 + i) * 6;
          state.eddies.push({ x: ex, y: ey, r: r, dir: i === 0 ? 1 : -1 });
          // When an eddy sweeps near the central transfer column, reduce aqueduct flow
          if (Math.abs(ex - HA.CONFIG.WIDTH * 0.5) < 95) {
            eddyBlockFactor = 0.25;
          }
        }
      }
      state.eddyBlocking = eddyBlockFactor < 1.0;

      // Advanced two-node coordination & water-routing modes
      const routeMode = state.pumps.routeMode || 'AUTO';
      const bothForward = a.angularVel > 1.2 && b.angularVel > 1.2;
      const balanced = bothForward && Math.abs(a.angularVel - b.angularVel) < 2.2;
      state.pumps.syncBonus = balanced && !state.eddyBlocking;
      const syncMult = state.pumps.syncBonus ? 1.35 : 1.0;

      const diff = a.waterLevel - b.waterLevel;
      let flow = diff * 0.45;
      if (routeMode === 'A->B') flow = Math.max(8, diff * 0.65);
      else if (routeMode === 'B->A') flow = Math.min(-8, diff * 0.65);
      flow *= tempEff * eddyBlockFactor * syncMult;

      state.pumps.transferFlow = flow;
      a.waterLevel = Math.max(0, Math.min(a.capacity, a.waterLevel - flow * dt));
      b.waterLevel = Math.max(0, Math.min(b.capacity, b.waterLevel + flow * dt));

      // Dynamic tidepool water level: responds to pumping draw & temperature expansion/contraction
      if (state.basin && HA.WATER) {
        const pumpDraw =
          (a.angularVel > 0.15 ? a.angularVel * 0.9 : 0) +
          (b.angularVel > 0.15 ? b.angularVel * 0.8 : 0);
        const naturalInflow = 2.4; // gentle coastal tide recharge
        state.basin.volume = Math.max(
          15,
          Math.min(state.basin.capacity, state.basin.volume + (naturalInflow - pumpDraw) * dt)
        );

        const levelOffsetFromVolume = (82 - state.basin.volume) * 1.15; // lower volume => higher Y (deeper)
        const thermalOffset = -(state.temperature ? state.temperature.thermalFactor : 0) * 10; // expansion raises waterline
        const targetY = (state.waterLevelY || 350) + levelOffsetFromVolume + thermalOffset;
        state.basin.currentY += (targetY - state.basin.currentY) * Math.min(1, 2.2 * dt);
        HA.WATER.baseY = state.basin.currentY;
      }

      // Custom water parcel simulation
      updateWaterParcels(dt, state, a, b, flow, baseY);

      // 12-hour cycle clock & failure conditions (during active gameplay)
      if (state.mode === state.MODES.PLAYING && state.cycle) {
        const c = state.cycle;
        c.hours += (c.maxHours / c.realDurationSec) * dt;

        const bothIdle = Math.abs(a.angularVel) < 0.2 && Math.abs(b.angularVel) < 0.2;
        if (bothIdle) c.idleTimer += dt;
        else c.idleTimer = Math.max(0, c.idleTimer - dt * 0.5);

        if (state.basin && state.basin.volume <= 15.5) {
          c.failReason = 'Insufficient tidepool water remaining.';
          if (HA.AUDIO) HA.AUDIO.playDefeat();
          state.setMode(state.MODES.GAME_OVER);
        } else if (c.idleTimer >= 18) {
          c.failReason = 'Inefficient pumping — both nodes stayed idle too long.';
          if (HA.AUDIO) HA.AUDIO.playDefeat();
          state.setMode(state.MODES.GAME_OVER);
        } else if (c.hours >= c.maxHours && state.cistern && !state.cistern.filled) {
          c.failReason = 'The 12-hour tidal cycle expired before the cistern was filled.';
          if (HA.AUDIO) HA.AUDIO.playDefeat();
          state.setMode(state.MODES.GAME_OVER);
        }
      }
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

  let parcelSpawnTimer = 0;

  function updateWaterParcels(dt, state, nodeA, nodeB, transferFlow, baseY) {
    const parcels = state.waterParcels;
    const maxParcels = 48;
    parcelSpawnTimer += dt;

    // 1. Spawn parcels at active pump inlets
    if (parcelSpawnTimer >= 0.24 && parcels.length < maxParcels) {
      parcelSpawnTimer = 0;
      if (nodeA.active) {
        parcels.push({ stage: 'screw', nodeId: 'A', t: 0, x: nodeA.x1, y: nodeA.y1, vx: 0, vy: 0, r: 4.8 + Math.random() * 1.4 });
      }
      if (nodeB.active) {
        parcels.push({ stage: 'screw', nodeId: 'B', t: 0, x: nodeB.x1, y: nodeB.y1, vx: 0, vy: 0, r: 4.8 + Math.random() * 1.4 });
      }
    }

    const grav = 620;
    for (let i = parcels.length - 1; i >= 0; i--) {
      const p = parcels[i];
      const node = p.nodeId === 'A' ? nodeA : nodeB;
      const dir = p.nodeId === 'A' ? 1 : -1;

      if (p.stage === 'screw') {
        if (node.active) {
          p.t += (node.pumpSpeed / 9.2) * dt;
        } else {
          // Gravity slips idle parcel back toward the inlet
          p.t -= 0.25 * dt;
          if (p.t <= 0) {
            parcels.splice(i, 1);
            continue;
          }
        }

        // Compute world position inside the inclined helical chamber
        const dx = node.x2 - node.x1;
        const dy = node.y2 - node.y1;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const spiralOffset = Math.sin(p.t * Math.PI * 8.4 - node.rotation) * 5;
        p.x = node.x1 + dx * p.t + nx * spiralOffset;
        p.y = node.y1 + dy * p.t + ny * spiralOffset;

        // Reached upper cistern outlet!
        if (p.t >= 1) {
          node.waterLevel = Math.min(node.capacity, node.waterLevel + 1.1);
          if (state.cistern && !state.cistern.filled) {
            state.cistern.volume = Math.min(state.cistern.target, state.cistern.volume + 4.0);
            if (state.cistern.volume >= state.cistern.target) {
              state.cistern.filled = true;
              state.score += 300;
              if (HA.AUDIO) HA.AUDIO.playLevelComplete();
              if (state.mode === state.MODES.PLAYING) {
                state.setMode(state.MODES.LEVEL_COMPLETE);
              }
            }
          }
          const shouldTransfer =
            (p.nodeId === 'A' && transferFlow > 2.2) ||
            (p.nodeId === 'B' && transferFlow < -2.2);
          if (shouldTransfer) {
            p.stage = 'transfer';
            p.t = 0;
            p.from = p.nodeId;
          } else {
            p.stage = 'falling';
            p.vx = -dir * (38 + Math.random() * 24);
            p.vy = -30 - Math.random() * 25;
          }
        }
      } else if (p.stage === 'transfer') {
        p.t += 0.55 * dt;
        const startX = p.from === 'A' ? 146 : HA.CONFIG.WIDTH - 154;
        const startY = p.from === 'A' ? 146 : 172;
        const endX = p.from === 'A' ? HA.CONFIG.WIDTH - 154 : 146;
        const endY = p.from === 'A' ? 172 : 146;
        const u = 1 - p.t;
        p.x = u * u * startX + 2 * u * p.t * ((startX + endX) * 0.5) + p.t * p.t * endX;
        p.y = u * u * startY + 2 * u * p.t * 128 + p.t * p.t * endY;
        if (p.t >= 1) {
          const targetNode = p.from === 'A' ? nodeB : nodeA;
          targetNode.waterLevel = Math.min(targetNode.capacity, targetNode.waterLevel + 0.9);
          p.stage = 'falling';
          p.x = endX;
          p.y = endY;
          p.vx = p.from === 'A' ? -28 : 28;
          p.vy = 15;
        }
      } else if (p.stage === 'falling') {
        // Gravity + collision with eddies and water surface
        p.vy += grav * dt;
        if (state.eddies && state.eddies.length) {
          for (let e = 0; e < state.eddies.length; e++) {
            const ed = state.eddies[e];
            const dx = p.x - ed.x;
            const dy = p.y - ed.y;
            const dist = Math.hypot(dx, dy);
            if (dist < ed.r + p.r) {
              // Swirl parcel tangentially off course
              p.vx += (-dy / (dist || 1)) * ed.dir * 260 * dt;
              p.vy += (dx / (dist || 1)) * ed.dir * 180 * dt;
            }
          }
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const surfY = HA.WATER ? HA.WATER.getSurfaceY(p.x) : baseY;
        if (p.y >= surfY) {
          if (state.basin) {
            state.basin.volume = Math.min(state.basin.capacity, state.basin.volume + 0.55);
          }
          if (HA.WATER) HA.WATER.splash(p.x, 1.8);
          if (HA.PHYSICS) HA.PHYSICS.spawnSplashParticles(p.x, surfY, 2, 0.35);
          parcels.splice(i, 1);
        } else if (p.y > HA.CONFIG.HEIGHT) {
          parcels.splice(i, 1);
        }
      }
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
