/*
 * HALCYON ARCHIMEDES - Renderer Module
 * HTML5 2D Canvas renderer: Aegean sky, parallax silhouettes, translucent water,
 * marble obstacles, buoys, beacons, brass hydro-craft, and particles.
 */
(function (global) {
  'use strict';

  const HA = (global.HA = global.HA || {});

  function drawSky(ctx, w, h, time) {
    const c = HA.CONFIG.COLORS;
    const grad = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    grad.addColorStop(0, c.SKY_TOP);
    grad.addColorStop(0.58, c.SKY_MID);
    grad.addColorStop(1, c.SKY_HORIZON);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Sun & halo
    const sunX = w * 0.78;
    const sunY = h * 0.22;
    const glow = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 190);
    glow.addColorStop(0, 'rgba(255, 240, 195, 0.75)');
    glow.addColorStop(0.35, c.SUN_GLOW);
    glow.addColorStop(1, 'rgba(255, 224, 150, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 190, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = c.SUN_CORE;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
    ctx.fill();

    // Soft clouds
    ctx.fillStyle = 'rgba(255, 248, 232, 0.14)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 360 + time * (8 + i * 2)) % (w + 280)) - 140;
      const cy = 78 + (i % 2) * 48;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 88, 20, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant island silhouettes
    ctx.fillStyle = c.DISTANT_ISLAND;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.6);
    ctx.quadraticCurveTo(w * 0.16, h * 0.42, w * 0.34, h * 0.56);
    ctx.quadraticCurveTo(w * 0.56, h * 0.46, w * 0.75, h * 0.58);
    ctx.quadraticCurveTo(w * 0.9, h * 0.44, w, h * 0.56);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
  }

  function drawObstacles(ctx, obstacles) {
    const c = HA.CONFIG.COLORS;
    for (let i = 0; i < obstacles.length; i++) {
      const o = obstacles[i];
      const grad = ctx.createLinearGradient(o.x, o.y, o.x + o.w, o.y);
      grad.addColorStop(0, c.STONE);
      grad.addColorStop(1, c.STONE_DARK);
      ctx.fillStyle = grad;
      ctx.fillRect(o.x, o.y, o.w, o.h);

      // Subtle fluting lines (classical marble look)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 2;
      const step = 18;
      for (let fx = o.x + 12; fx < o.x + o.w - 8; fx += step) {
        ctx.beginPath();
        ctx.moveTo(fx, o.y + 8);
        ctx.lineTo(fx, o.y + o.h - 6);
        ctx.stroke();
      }

      // Top cap
      ctx.fillStyle = '#aeb9c4';
      ctx.fillRect(o.x - 4, o.y, o.w + 8, 12);
    }
  }

  function drawTargets(ctx, targets, time) {
    const c = HA.CONFIG.COLORS;
    for (let i = 0; i < targets.length; i++) {
      const t = targets[i];
      if (t.collected) continue;
      const pulse = 1 + Math.sin(time * 4 + i) * 0.14;

      const glow = ctx.createRadialGradient(t.x, t.y, 4, t.x, t.y, t.radius * 2.1 * pulse);
      glow.addColorStop(0, c.BEACON_GLOW);
      glow.addColorStop(1, 'rgba(100, 245, 228, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.radius * 2.1 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = c.BEACON;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.radius * 0.85, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#e8fffb';
      ctx.beginPath();
      ctx.arc(t.x, t.y, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBuoys(ctx, buoys) {
    for (let i = 0; i < buoys.length; i++) {
      const b = buoys[i];
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.angle);

      if (b.kind === 'crate') {
        const s = b.radius * 1.7;
        ctx.fillStyle = '#b98344';
        ctx.strokeStyle = '#6f481b';
        ctx.lineWidth = 2.5;
        ctx.fillRect(-s / 2, -s / 2, s, s);
        ctx.strokeRect(-s / 2, -s / 2, s, s);
        ctx.beginPath();
        ctx.moveTo(-s / 2, -s / 2);
        ctx.lineTo(s / 2, s / 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#e6b85c';
        ctx.strokeStyle = '#8b5e18';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.beginPath();
        ctx.arc(-b.radius * 0.3, -b.radius * 0.3, b.radius * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawPlayer(ctx, p) {
    const c = HA.CONFIG.COLORS;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);

    // Thruster bubble jet when moving horizontally
    if (p.thrustDir !== 0 && p.submergedRatio > 0.1) {
      ctx.fillStyle = 'rgba(190, 244, 255, 0.55)';
      const dir = -p.thrustDir;
      ctx.beginPath();
      ctx.moveTo(dir * (p.radius + 4), -4);
      ctx.lineTo(dir * (p.radius + 20), 0);
      ctx.lineTo(dir * (p.radius + 4), 4);
      ctx.closePath();
      ctx.fill();
    }

    // Brass diving hull
    const hullGrad = ctx.createLinearGradient(0, -p.radius, 0, p.radius);
    hullGrad.addColorStop(0, '#f5d282');
    hullGrad.addColorStop(0.55, c.BRASS);
    hullGrad.addColorStop(1, c.BRASS_DARK);
    ctx.fillStyle = hullGrad;
    ctx.strokeStyle = '#5c3d0c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.width * 0.5, p.height * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Brass keel band
    ctx.strokeStyle = 'rgba(92, 61, 12, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-p.width * 0.38, 4);
    ctx.lineTo(p.width * 0.38, 4);
    ctx.stroke();

    // Porthole viewport
    ctx.fillStyle = '#6fe6f5';
    ctx.strokeStyle = '#4e350d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -3, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Specular glint on porthole
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.arc(-2.5, -5.5, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Conning fin
    ctx.fillStyle = c.BRASS_DARK;
    ctx.beginPath();
    ctx.moveTo(-8, -p.height * 0.48);
    ctx.lineTo(8, -p.height * 0.48);
    ctx.lineTo(4, -p.height * 0.78);
    ctx.lineTo(-4, -p.height * 0.78);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawWater(ctx, w, h) {
    const cols = HA.WATER.columns;
    if (!cols.length) return;
    const baseY = HA.WATER.baseY;
    const c = HA.CONFIG.COLORS;

    // Translucent water volume
    const grad = ctx.createLinearGradient(0, baseY - 30, 0, h);
    grad.addColorStop(0, c.WATER_TOP);
    grad.addColorStop(1, c.WATER_DEEP);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cols[0].x, baseY + cols[0].height);
    for (let i = 1; i < cols.length; i++) {
      ctx.lineTo(cols[i].x, baseY + cols[i].height);
    }
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Bright surface crest / foam line
    ctx.strokeStyle = c.WATER_SURFACE;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cols[0].x, baseY + cols[0].height);
    for (let i = 1; i < cols.length; i++) {
      ctx.lineTo(cols[i].x, baseY + cols[i].height);
    }
    ctx.stroke();

    ctx.strokeStyle = c.FOAM;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cols[0].x, baseY + cols[0].height - 2);
    for (let i = 1; i < cols.length; i++) {
      ctx.lineTo(cols[i].x, baseY + cols[i].height - 2);
    }
    ctx.stroke();
  }

  function drawParticles(ctx, particles) {
    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      const alpha = Math.max(0, pt.life / pt.maxLife);
      if (pt.kind === 'droplet') {
        ctx.fillStyle = `rgba(215, 248, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = `rgba(210, 250, 255, ${(alpha * 0.85).toFixed(2)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  const Renderer = {
    ctx: null,
    canvas: null,

    init: function (canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
    },

    render: function () {
      const ctx = this.ctx;
      if (!ctx) return;
      const w = HA.CONFIG.WIDTH;
      const h = HA.CONFIG.HEIGHT;
      const state = HA.STATE;

      drawSky(ctx, w, h, state.time);
      drawObstacles(ctx, state.obstacles);
      drawTargets(ctx, state.targets, state.time);
      drawBuoys(ctx, state.buoys);
      drawPlayer(ctx, state.player);
      drawWater(ctx, w, h);
      drawParticles(ctx, state.particles);
    }
  };

  HA.RENDERER = Renderer;
})(window);
