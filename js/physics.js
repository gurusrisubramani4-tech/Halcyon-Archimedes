/*
 * HALCYON ARCHIMEDES - Physics Module
 * Fixed-timestep kinematics, Archimedes buoyancy, drag, collisions, and particles.
 */
(function (global) {
  'use strict';

  const HA = (global.HA = global.HA || {});

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function spawnSplashParticles(x, y, count, intensity) {
    const state = HA.STATE;
    for (let i = 0; i < count; i++) {
      if (state.particles.length > 180) break;
      const angle = -Math.PI * (0.15 + Math.random() * 0.7);
      const speed = (60 + Math.random() * 160) * intensity;
      state.particles.push({
        kind: 'droplet',
        x: x + (Math.random() - 0.5) * 18,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 2 + Math.random() * 2.8,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8
      });
    }
  }

  function spawnBubble(x, y) {
    const state = HA.STATE;
    if (state.particles.length > 180) return;
    state.particles.push({
      kind: 'bubble',
      x: x + (Math.random() - 0.5) * 20,
      y: y,
      vx: (Math.random() - 0.5) * 24,
      vy: -(35 + Math.random() * 45),
      radius: 2 + Math.random() * 3,
      life: 0.6 + Math.random() * 0.6,
      maxLife: 1.2
    });
  }

  function applyBuoyancyBody(body, dt, isPlayer) {
    const cfg = HA.CONFIG;
    const surfaceY = HA.WATER.getSurfaceY(body.x);
    const topY = body.y - body.radius;
    const bottomY = body.y + body.radius;

    // Linearly approximate submerged fraction (0 = airborne, 1 = fully submerged)
    const submergedRatio = clamp((bottomY - surfaceY) / (body.radius * 2), 0, 1);
    const wasSubmerged = body.wasSubmerged;

    // Splash trigger on water entry
    if (!wasSubmerged && submergedRatio > 0.12 && body.vy > 80) {
      HA.WATER.splash(body.x, clamp(body.vy * 0.04, 2, 18));
      spawnSplashParticles(body.x, surfaceY, isPlayer ? 10 : 5, clamp(body.vy / 260, 0.5, 1.4));
      if (isPlayer && HA.AUDIO) {
        HA.AUDIO.playSplash(clamp(body.vy / 380, 0.25, 1));
      }
    }

    // Gravity
    let ay = cfg.GRAVITY;

    // Archimedes' Principle: F_buoyancy = rho_water * V_submerged * g
    // Divided by body mass (rho_body * V_total) => a_b = (rho_water / rho_body) * submergedRatio * g
    const buoyancyAccel = (cfg.WATER_DENSITY / body.density) * submergedRatio * cfg.GRAVITY;
    ay -= buoyancyAccel;

    body.vy += ay * dt;
    body.submergedRatio = submergedRatio;
    body.buoyancyForce = buoyancyAccel / cfg.GRAVITY;
    body.wasSubmerged = submergedRatio > 0.08;

    // Fluid / air drag
    const drag = submergedRatio > 0 ? cfg.WATER_DRAG : cfg.AIR_DRAG;
    body.vx *= Math.pow(drag, dt * 60);
    body.vy *= Math.pow(drag, dt * 60);

    // Gentle tilt alignment with water slope when floating
    if (submergedRatio > 0 && submergedRatio < 1) {
      const slope = HA.WATER.getSurfaceSlope(body.x);
      const targetAngle = clamp(Math.atan(slope) * 0.85, -0.35, 0.35);
      body.angularVel += (targetAngle - body.angle) * 6.5 * dt;
    } else if (submergedRatio >= 1) {
      body.angularVel += (0 - body.angle) * 3.0 * dt;
    }
    body.angularVel *= Math.pow(cfg.ANGULAR_DRAG, dt * 60);
    body.angle += body.angularVel * dt;

    // Integrate position
    body.x += body.vx * dt;
    body.y += body.vy * dt;

    // World bounds
    if (body.x - body.radius < 12) {
      body.x = 12 + body.radius;
      body.vx = Math.abs(body.vx) * 0.45;
    } else if (body.x + body.radius > cfg.WIDTH - 12) {
      body.x = cfg.WIDTH - 12 - body.radius;
      body.vx = -Math.abs(body.vx) * 0.45;
    }
    if (body.y - body.radius < 12) {
      body.y = 12 + body.radius;
      body.vy = Math.abs(body.vy) * 0.25;
    } else if (body.y + body.radius > cfg.HEIGHT - 16) {
      body.y = cfg.HEIGHT - 16 - body.radius;
      body.vy = -Math.abs(body.vy) * 0.2;
      body.vx *= 0.92;
    }

    // Subtle trail ripples when moving fast along the surface
    if (submergedRatio > 0.05 && submergedRatio < 0.95 && Math.abs(body.vx) > 90 && Math.random() < 0.22) {
      HA.WATER.splash(body.x, (body.vx > 0 ? 1 : -1) * 0.8);
    }
  }

  function resolveCircleRect(body, rect) {
    const closestX = clamp(body.x, rect.x, rect.x + rect.w);
    const closestY = clamp(body.y, rect.y, rect.y + rect.h);
    const dx = body.x - closestX;
    const dy = body.y - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq < body.radius * body.radius) {
      const dist = Math.sqrt(distSq) || 0.0001;
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = body.radius - dist;
      body.x += nx * overlap;
      body.y += ny * overlap;

      const vn = body.vx * nx + body.vy * ny;
      if (vn < 0) {
        body.vx -= 1.35 * vn * nx;
        body.vy -= 1.35 * vn * ny;
      }
    }
  }

  function resolveCircleCircle(a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const minDist = a.radius + b.radius;
    const distSq = dx * dx + dy * dy;
    if (distSq >= minDist * minDist || distSq < 0.0001) return;

    const dist = Math.sqrt(distSq);
    const nx = dx / dist;
    const ny = dy / dist;
    const overlap = minDist - dist;

    // Separate proportionally
    a.x -= nx * overlap * 0.5;
    a.y -= ny * overlap * 0.5;
    b.x += nx * overlap * 0.5;
    b.y += ny * overlap * 0.5;

    // Relative velocity impulse along normal
    const rvx = b.vx - a.vx;
    const rvy = b.vy - a.vy;
    const velAlongNormal = rvx * nx + rvy * ny;
    if (velAlongNormal > 0) return;

    const restitution = 0.55;
    const impulse = -(1 + restitution) * velAlongNormal * 0.5;
    a.vx -= impulse * nx;
    a.vy -= impulse * ny;
    b.vx += impulse * nx;
    b.vy += impulse * ny;
  }

  function applyEddyCurrents(body, eddies, dt) {
    if (!eddies || !eddies.length) return;
    for (let i = 0; i < eddies.length; i++) {
      const ed = eddies[i];
      const dx = body.x - ed.x;
      const dy = body.y - ed.y;
      const dist = Math.hypot(dx, dy);
      if (dist < ed.r + body.radius) {
        const strength = (1 - dist / (ed.r + body.radius)) * 420;
        body.vx += (-dy / (dist || 1)) * ed.dir * strength * dt;
        body.vy += (dx / (dist || 1)) * ed.dir * (strength * 0.65) * dt;
      }
    }
  }

  const Physics = {
    spawnSplashParticles: spawnSplashParticles,

    update: function (dt) {
      const state = HA.STATE;
      const cfg = HA.CONFIG;
      const p = state.player;
      const input = state.input;

      // Cooldown
      if (state.pulseCooldown > 0) state.pulseCooldown -= dt;

      // Player ballast (Archimedes density control)
      if (input.up) {
        p.density = clamp(p.density - cfg.BALLAST_RATE * dt, cfg.BALLAST_MIN, cfg.BALLAST_MAX);
        if (p.submergedRatio > 0.4 && Math.random() < 0.25) spawnBubble(p.x, p.y - 8);
      } else if (input.down) {
        p.density = clamp(p.density + cfg.BALLAST_RATE * dt, cfg.BALLAST_MIN, cfg.BALLAST_MAX);
        if (p.submergedRatio > 0.4 && Math.random() < 0.35) spawnBubble(p.x, p.y - 12);
      }

      // Player horizontal thrust
      let thrust = 0;
      if (input.left) thrust -= 1;
      if (input.right) thrust += 1;
      p.thrustDir = thrust;
      if (thrust !== 0) {
        const thrustScale = p.submergedRatio > 0.1 ? 1.0 : 0.42;
        p.vx += thrust * cfg.THRUST_FORCE * thrustScale * dt;
        p.angularVel += thrust * 0.65 * dt;
      }

      // Pulse wave action (Spacebar)
      if (input.pulse && state.pulseCooldown <= 0) {
        HA.WATER.pulseWave(p.x, cfg.WAVE_IMPULSE_STRENGTH);
        spawnSplashParticles(p.x, HA.WATER.getSurfaceY(p.x), 12, 1.15);
        p.vy -= p.submergedRatio > 0.15 ? 160 : 0;
        state.pulseCooldown = 0.55;
        if (HA.AUDIO) HA.AUDIO.playSplash(0.7);
      }

      // Integrate player
      applyEddyCurrents(p, state.eddies, dt);
      applyBuoyancyBody(p, dt, true);

      // Integrate dynamic buoys/props
      for (let i = 0; i < state.buoys.length; i++) {
        applyEddyCurrents(state.buoys[i], state.eddies, dt);
        applyBuoyancyBody(state.buoys[i], dt, false);
      }

      // Accurate sprite-to-sprite collisions (player <-> buoys, buoy <-> buoy)
      for (let i = 0; i < state.buoys.length; i++) {
        resolveCircleCircle(p, state.buoys[i]);
        for (let j = i + 1; j < state.buoys.length; j++) {
          resolveCircleCircle(state.buoys[i], state.buoys[j]);
        }
      }

      // Screw-pump inlet proximity interaction (bubbles & gentle intake wake)
      if (state.pumps) {
        [state.pumps.nodeA, state.pumps.nodeB].forEach(function (node) {
          if (!node || Math.abs(node.angularVel) < 0.4) return;
          const dx = node.x1 - p.x;
          const dy = node.y1 - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 85 && dist > 1) {
            p.vx += (dx / dist) * 55 * dt;
            if (Math.random() < 0.25) spawnBubble(node.x1, node.y1);
          }
        });
      }

      // Obstacle collisions
      for (let i = 0; i < state.obstacles.length; i++) {
        const obs = state.obstacles[i];
        resolveCircleRect(p, obs);
        for (let j = 0; j < state.buoys.length; j++) {
          resolveCircleRect(state.buoys[j], obs);
        }
      }

      // Target beacon collection
      let newlyCollected = false;
      for (let i = 0; i < state.targets.length; i++) {
        const t = state.targets[i];
        if (t.collected) continue;
        const dx = p.x - t.x;
        const dy = p.y - t.y;
        const r = p.radius + t.radius;
        if (dx * dx + dy * dy <= r * r) {
          t.collected = true;
          state.score += 100;
          newlyCollected = true;
          spawnSplashParticles(t.x, t.y, 14, 0.9);
          if (HA.AUDIO) HA.AUDIO.playCollect();
        }
      }

      // Check basin completion
      if (newlyCollected && state.getCollectedCount() === state.targets.length) {
        state.score += 250;
        state.setMode(state.MODES.LEVEL_COMPLETE);
        if (HA.AUDIO) HA.AUDIO.playLevelComplete();
      }

      // Update particles
      for (let i = state.particles.length - 1; i >= 0; i--) {
        const pt = state.particles[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          state.particles.splice(i, 1);
          continue;
        }
        if (pt.kind === 'droplet') {
          pt.vy += cfg.GRAVITY * 0.65 * dt;
        } else if (pt.kind === 'bubble') {
          pt.vx += Math.sin(state.time * 6 + i) * 18 * dt;
          if (pt.y <= HA.WATER.getSurfaceY(pt.x)) {
            state.particles.splice(i, 1);
            continue;
          }
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
      }
    }
  };

  HA.PHYSICS = Physics;
})(window);
