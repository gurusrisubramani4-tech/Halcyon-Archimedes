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
    grad.addColorStop(0.54, c.SKY_MID);
    grad.addColorStop(1, c.SKY_HORIZON);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Sun & atmospheric halo
    const sunX = w * 0.72;
    const sunY = h * 0.21;
    const glow = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 240);
    glow.addColorStop(0, 'rgba(255, 244, 204, 0.85)');
    glow.addColorStop(0.32, c.SUN_GLOW);
    glow.addColorStop(1, 'rgba(255, 224, 150, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 240, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = c.SUN_CORE;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
    ctx.fill();

    // Soft clouds
    ctx.fillStyle = 'rgba(255, 248, 232, 0.16)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 360 + time * (7 + i * 2)) % (w + 280)) - 140;
      const cy = 70 + (i % 2) * 46;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 92, 20, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant coastal gulls
    ctx.strokeStyle = 'rgba(30, 52, 70, 0.55)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      const gx = ((w * 0.25 + i * 190 + time * (16 + i * 3)) % (w + 80)) - 40;
      const gy = 95 + Math.sin(time * 2 + i * 1.7) * 14 + (i % 2) * 24;
      const flap = Math.sin(time * 5.2 + i * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(gx - 9, gy - flap);
      ctx.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
      ctx.quadraticCurveTo(gx + 4, gy - 5, gx + 9, gy - flap);
      ctx.stroke();
    }

    // Distant headland silhouettes
    ctx.fillStyle = c.DISTANT_ISLAND;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.58);
    ctx.quadraticCurveTo(w * 0.18, h * 0.39, w * 0.36, h * 0.54);
    ctx.quadraticCurveTo(w * 0.55, h * 0.45, w * 0.74, h * 0.56);
    ctx.quadraticCurveTo(w * 0.9, h * 0.42, w, h * 0.55);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Soft sky god rays
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const rx = sunX - 90 + i * 95 + Math.sin(time * 0.4 + i) * 14;
      const rayGrad = ctx.createLinearGradient(sunX, sunY, rx - 140, h * 0.72);
      rayGrad.addColorStop(0, 'rgba(255, 240, 195, 0.12)');
      rayGrad.addColorStop(1, 'rgba(255, 240, 195, 0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(sunX - 18 + i * 16, sunY + 12);
      ctx.lineTo(rx - 220, h * 0.72);
      ctx.lineTo(rx - 90, h * 0.72);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCoastalCove(ctx, w, h, waterBaseY, time) {
    // Left sheltering cliff
    const leftGrad = ctx.createLinearGradient(0, 80, 210, h);
    leftGrad.addColorStop(0, '#6a747c');
    leftGrad.addColorStop(0.55, '#46525c');
    leftGrad.addColorStop(1, '#26333d');
    ctx.fillStyle = leftGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(135, 0);
    ctx.lineTo(168, 92);
    ctx.lineTo(148, 175);
    ctx.lineTo(195, 255);
    ctx.lineTo(164, 345);
    ctx.lineTo(128, 450);
    ctx.lineTo(105, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Right sheltering cliff
    const rightGrad = ctx.createLinearGradient(w - 220, 80, w, h);
    rightGrad.addColorStop(0, '#5a6670');
    rightGrad.addColorStop(0.5, '#3b4854');
    rightGrad.addColorStop(1, '#212e38');
    ctx.fillStyle = rightGrad;
    ctx.beginPath();
    ctx.moveTo(w, 0);
    ctx.lineTo(w - 155, 0);
    ctx.lineTo(w - 182, 108);
    ctx.lineTo(w - 146, 198);
    ctx.lineTo(w - 190, 286);
    ctx.lineTo(w - 152, 378);
    ctx.lineTo(w - 118, 495);
    ctx.lineTo(w - 96, h);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Upper cistern on left cliff ledge
    drawCistern(ctx, 18, 142, 128, 42, time, 1);
    // Upper cistern on right cliff ledge
    drawCistern(ctx, w - 154, 168, 134, 40, time, -1);

    // Coastal vegetation (Mediterranean cypresses & cliffside shrubs)
    drawCypress(ctx, 42, 138, 18, 66, time);
    drawCypress(ctx, 68, 138, 14, 52, time);
    drawCypress(ctx, w - 48, 164, 18, 62, time);
    drawShrub(ctx, 118, 178, 22);
    drawShrub(ctx, 165, 250, 18);
    drawShrub(ctx, w - 160, 280, 20);

    // Trailing ivy vines hanging down cliff ledges
    ctx.strokeStyle = '#3f6e49';
    ctx.lineWidth = 2.4;
    const vines = [148, 158, w - 166, w - 154];
    vines.forEach((vx, idx) => {
      const topY = idx < 2 ? 184 : 208;
      const sway = Math.sin(time * 1.6 + idx) * 5;
      ctx.beginPath();
      ctx.moveTo(vx, topY);
      ctx.quadraticCurveTo(vx + sway, topY + 26, vx + sway * 0.5, topY + 52 + (idx % 2) * 18);
      ctx.stroke();
    });

    // Perched coastal tidepools on rock shelves
    drawTidepool(ctx, 108, waterBaseY - 12, 54, 11, time);
    drawTidepool(ctx, w - 114, waterBaseY - 6, 58, 12, time);

    // Layered foreground rocks at the cove edges
    ctx.fillStyle = '#394650';
    ctx.beginPath();
    ctx.ellipse(92, h - 18, 110, 38, 0.08, 0, Math.PI * 2);
    ctx.ellipse(w - 104, h - 16, 120, 40, -0.08, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCistern(ctx, x, y, w, h, time, streamDir) {
    // Stone basin
    ctx.fillStyle = '#9aa6b0';
    ctx.strokeStyle = '#4e5963';
    ctx.lineWidth = 2;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);

    // Top rim
    ctx.fillStyle = '#bac5ce';
    ctx.fillRect(x - 4, y - 5, w + 8, 8);

    // Shimmering cistern water surface inside rim
    const shimmer = 0.65 + Math.sin(time * 3.1) * 0.12;
    ctx.fillStyle = `rgba(98, 224, 238, ${shimmer.toFixed(2)})`;
    ctx.fillRect(x + 4, y - 3, w - 8, 4);

    // Thin waterfall stream spilling over the cliff edge into the cove
    const sx = streamDir > 0 ? x + w - 10 : x + 6;
    const streamGrad = ctx.createLinearGradient(sx, y + 6, sx, HA.WATER.baseY + 12);
    streamGrad.addColorStop(0, 'rgba(175, 244, 255, 0.72)');
    streamGrad.addColorStop(1, 'rgba(124, 224, 239, 0.16)');
    ctx.fillStyle = streamGrad;
    const wobble = Math.sin(time * 5 + streamDir) * 2.5;
    ctx.beginPath();
    ctx.moveTo(sx, y + 4);
    ctx.lineTo(sx + 6, y + 4);
    ctx.lineTo(sx + 10 + wobble, HA.WATER.baseY + 14);
    ctx.lineTo(sx - 2 + wobble, HA.WATER.baseY + 14);
    ctx.closePath();
    ctx.fill();
  }

  function drawCypress(ctx, x, baseY, width, height, time) {
    const sway = Math.sin(time * 1.1 + x * 0.05) * 3;
    ctx.fillStyle = '#4e3927';
    ctx.fillRect(x - 2, baseY - 10, 4, 12);

    ctx.fillStyle = '#2c5438';
    ctx.beginPath();
    ctx.moveTo(x - width * 0.5, baseY - 6);
    ctx.quadraticCurveTo(x - width * 0.65, baseY - height * 0.55, x + sway, baseY - height);
    ctx.quadraticCurveTo(x + width * 0.65, baseY - height * 0.55, x + width * 0.5, baseY - 6);
    ctx.closePath();
    ctx.fill();
  }

  function drawShrub(ctx, x, y, r) {
    ctx.fillStyle = '#366642';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.7, 0, Math.PI * 2);
    ctx.arc(x - r * 0.45, y + 4, r * 0.52, 0, Math.PI * 2);
    ctx.arc(x + r * 0.45, y + 3, r * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawTidepool(ctx, x, y, rx, ry, time) {
    ctx.fillStyle = '#4a5864';
    ctx.beginPath();
    ctx.ellipse(x, y + 3, rx + 8, ry + 5, 0, 0, Math.PI * 2);
    ctx.fill();

    const poolGrad = ctx.createRadialGradient(x, y - 2, 4, x, y, rx);
    poolGrad.addColorStop(0, 'rgba(124, 232, 240, 0.85)');
    poolGrad.addColorStop(1, 'rgba(26, 98, 122, 0.85)');
    ctx.fillStyle = poolGrad;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Gentle highlight ripple
    ctx.strokeStyle = 'rgba(230, 252, 255, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(x + Math.sin(time * 1.8 + x) * 4, y - 1, rx * 0.45, ry * 0.35, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawSeafloorDetails(ctx, w, h, time) {
    // Swaying seagrass/kelp along the seabed
    ctx.strokeStyle = 'rgba(42, 118, 92, 0.55)';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    const blades = [180, 200, 215, 390, 412, 600, 620, 745, 765, 960, 980, 1085];
    for (let i = 0; i < blades.length; i++) {
      const bx = blades[i];
      const bh = 38 + (i % 3) * 18;
      const sway = Math.sin(time * 1.7 + i * 0.9) * 12;
      ctx.beginPath();
      ctx.moveTo(bx, h - 8);
      ctx.quadraticCurveTo(bx + sway * 0.6, h - bh * 0.55, bx + sway, h - bh);
      ctx.stroke();
    }

    // Smooth coastal pebbles on basin floor
    ctx.fillStyle = 'rgba(130, 150, 165, 0.35)';
    for (let i = 0; i < 16; i++) {
      const px = 130 + (i * 68) % (w - 260);
      const py = h - 10 - (i % 2) * 4;
      ctx.beginPath();
      ctx.ellipse(px, py, 14 + (i % 3) * 6, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawAtmosphericParticles(ctx, w, h, waterBaseY, time) {
    // Floating sunlit dust motes / sea spray in air
    for (let i = 0; i < 14; i++) {
      const ax = ((i * 97 + time * (6 + (i % 4) * 2)) % (w - 200)) + 100;
      const ay = 60 + ((i * 53 + Math.sin(time * 0.9 + i) * 18) % Math.max(80, waterBaseY - 80));
      const alpha = 0.2 + Math.sin(time * 2 + i) * 0.12;
      ctx.fillStyle = `rgba(255, 245, 210, ${Math.max(0.05, alpha).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(ax, ay, 1.5 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }

    // Underwater drifting plankton / bioluminescent specks
    for (let i = 0; i < 18; i++) {
      const ux = ((i * 73 + Math.sin(time * 0.5 + i) * 26) % (w - 220)) + 110;
      const uy = waterBaseY + 36 + ((i * 41 + time * 5) % Math.max(120, h - waterBaseY - 60));
      const alpha = 0.18 + Math.sin(time * 2.4 + i * 1.3) * 0.12;
      ctx.fillStyle = `rgba(140, 248, 240, ${Math.max(0.05, alpha).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(ux, uy, 1.6 + (i % 3) * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPumpNode(ctx, node, time, dir) {
    const x1 = node.x1;
    const y1 = node.y1;
    const x2 = node.x2;
    const y2 = node.y2;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const length = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    const radius = 20;
    const turns = 4.2;
    const phase = node.rotation;

    // 1. Timber/stone support trestle frame
    ctx.save();
    ctx.strokeStyle = '#5a4028';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1 - dir * 36, y1 + 8);
    ctx.lineTo(x1 - dir * 16, y1 - 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x1 - dir * 52, y1 + 4);
    ctx.lineTo((x1 + x2) * 0.5, (y1 + y2) * 0.5);
    ctx.stroke();
    ctx.fillStyle = '#737f88';
    ctx.fillRect(x2 - 13, y2, 26, 22);
    ctx.restore();

    // 2. Inlet swirling intake highlight (stronger when active)
    const inletPulse = node.active ? 0.45 + Math.sin(time * 4.5) * 0.16 : 0.18;
    ctx.fillStyle = `rgba(124, 232, 240, ${inletPulse.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(x1, y1, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3. Draw inclined cylindrical channel & rotating screw
    ctx.save();
    ctx.translate(x1, y1);
    ctx.rotate(angle);

    const backGrad = ctx.createLinearGradient(0, -radius, 0, radius);
    backGrad.addColorStop(0, '#1f3644');
    backGrad.addColorStop(0.5, '#12222c');
    backGrad.addColorStop(1, '#1b313e');
    ctx.fillStyle = backGrad;
    ctx.fillRect(0, -radius, length, radius * 2);

    const segs = 72;
    ctx.strokeStyle = '#7a5722';
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const a0 = t0 * Math.PI * 2 * turns - phase;
      const a1 = t1 * Math.PI * 2 * turns - phase;
      if (Math.sin(a0) <= 0) {
        ctx.beginPath();
        ctx.moveTo(t0 * length, Math.cos(a0) * (radius - 3));
        ctx.lineTo(t1 * length, Math.cos(a1) * (radius - 3));
        ctx.stroke();
      }
    }

    // Water pockets moving up when active
    if (node.active || node.waterLevel > 15) {
      const pocketAlpha = node.active ? 0.78 : 0.35;
      for (let p = 0; p < 5; p++) {
        const frac = ((p / 5) + (phase / (Math.PI * 2 * turns))) % 1;
        const px = frac * length;
        const py = 5 + Math.sin(frac * Math.PI * 4) * 2;
        ctx.fillStyle = `rgba(84, 218, 236, ${pocketAlpha})`;
        ctx.beginPath();
        ctx.ellipse(px, py, 10, 6.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Central brass auger shaft
    const shaftGrad = ctx.createLinearGradient(0, -5, 0, 5);
    shaftGrad.addColorStop(0, '#f0cc7a');
    shaftGrad.addColorStop(0.5, '#9b6e26');
    shaftGrad.addColorStop(1, '#5a3d12');
    ctx.fillStyle = shaftGrad;
    ctx.fillRect(-6, -4.5, length + 14, 9);

    // Front spiral blades
    ctx.strokeStyle = node.active ? '#e6b85c' : '#9c8656';
    ctx.lineWidth = 6.2;
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const a0 = t0 * Math.PI * 2 * turns - phase;
      const a1 = t1 * Math.PI * 2 * turns - phase;
      if (Math.sin(a0) > 0) {
        ctx.beginPath();
        ctx.moveTo(t0 * length, Math.cos(a0) * (radius - 3));
        ctx.lineTo(t1 * length, Math.cos(a1) * (radius - 3));
        ctx.stroke();
      }
    }

    // Outer casing rims
    ctx.strokeStyle = node.active ? 'rgba(180, 224, 236, 0.48)' : 'rgba(160, 175, 185, 0.25)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -radius);
    ctx.lineTo(length, -radius);
    ctx.moveTo(0, radius);
    ctx.lineTo(length, radius);
    ctx.stroke();

    // Brass bearing collars
    ctx.fillStyle = '#c49138';
    ctx.strokeStyle = '#5c3d0c';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-3, -radius - 3, 9, radius * 2 + 6);
    ctx.strokeRect(-3, -radius - 3, 9, radius * 2 + 6);
    ctx.fillRect(length - 6, -radius - 3, 9, radius * 2 + 6);
    ctx.strokeRect(length - 6, -radius - 3, 9, radius * 2 + 6);

    // Drive wheel on upper end
    ctx.save();
    ctx.translate(length + 10, 0);
    ctx.rotate(phase);
    ctx.strokeStyle = node.active ? '#f0cc7a' : '#8c7d62';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(10, 0);
    ctx.moveTo(0, -10);
    ctx.lineTo(0, 10);
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    // 4. Outlet pouring arc into cistern (when active)
    if (node.active) {
      ctx.save();
      const pourGrad = ctx.createLinearGradient(x2, y2, x2 - dir * 24, y2 + 10);
      pourGrad.addColorStop(0, 'rgba(165, 244, 255, 0.85)');
      pourGrad.addColorStop(1, 'rgba(84, 210, 232, 0.2)');
      ctx.strokeStyle = pourGrad;
      ctx.lineWidth = 6.5 + Math.sin(time * 8) * 1.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x2 - dir * 2, y2 + 2);
      ctx.quadraticCurveTo(x2 - dir * 18, y2 - 6, x2 - dir * 28, y2 + 6);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Compact status badge (Node label, ON/OFF lamp, capacity bar, speed)
    const bx = dir > 0 ? 18 : HA.CONFIG.WIDTH - 166;
    const by = 82;
    const bw = 148;
    const bh = 46;
    ctx.save();
    ctx.fillStyle = 'rgba(7, 22, 38, 0.82)';
    ctx.strokeStyle = node.active ? 'rgba(100, 245, 228, 0.55)' : 'rgba(235, 110, 95, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 8);
    ctx.fill();
    ctx.stroke();

    // Status lamp
    ctx.fillStyle = node.active ? '#64f5e4' : '#f07167';
    ctx.beginPath();
    ctx.arc(bx + 14, by + 15, 5, 0, Math.PI * 2);
    ctx.fill();

    // Text label & speed
    const vel = typeof node.angularVel === 'number' ? node.angularVel : (node.active ? node.pumpSpeed : 0);
    const dirLabel = Math.abs(vel) < 0.2 ? 'IDLE' : (vel > 0 ? 'CW' : 'CCW');
    ctx.fillStyle = '#edf6f9';
    ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('NODE ' + node.id + '  ' + dirLabel, bx + 26, by + 18);

    ctx.fillStyle = '#9ec0d1';
    ctx.font = '10px "Segoe UI", system-ui, sans-serif';
    const pct = Math.round((node.waterLevel / node.capacity) * 100);
    ctx.fillText(pct + '% • ' + vel.toFixed(1) + ' rad/s', bx + 12, by + 32);

    // Capacity fill bar
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(bx + 12, by + 36, bw - 24, 5);
    ctx.fillStyle = node.active ? '#49c2d6' : '#8b9ca8';
    ctx.fillRect(bx + 12, by + 36, (bw - 24) * (node.waterLevel / node.capacity), 5);
    ctx.restore();
  }

  function drawTransferRoute(ctx, nodeA, nodeB, transferFlow, time) {
    const startX = 146;
    const startY = 146;
    const endX = HA.CONFIG.WIDTH - 154;
    const endY = 172;
    const midY = 128;

    ctx.save();
    // Overhead translucent bronze/glass aqueduct conduit
    ctx.strokeStyle = 'rgba(130, 165, 180, 0.35)';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo((startX + endX) * 0.5, midY, endX, endY);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(73, 194, 214, 0.28)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo((startX + endX) * 0.5, midY, endX, endY);
    ctx.stroke();

    // Animated water-transfer droplets along the quadratic curve
    const flowMag = Math.abs(transferFlow);
    if (flowMag > 0.25) {
      const dir = transferFlow > 0 ? 1 : -1;
      const speed = Math.min(0.65, 0.12 + flowMag * 0.025);
      const count = 9;
      ctx.fillStyle = 'rgba(140, 244, 255, 0.85)';
      for (let i = 0; i < count; i++) {
        let t = (i / count + time * speed * dir) % 1;
        if (t < 0) t += 1;
        const u = 1 - t;
        const px = u * u * startX + 2 * u * t * ((startX + endX) * 0.5) + t * t * endX;
        const py = u * u * startY + 2 * u * t * midY + t * t * endY;
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawWaterParcels(ctx, parcels) {
    if (!parcels || !parcels.length) return;
    ctx.save();
    for (let i = 0; i < parcels.length; i++) {
      const p = parcels[i];
      ctx.fillStyle = p.stage === 'transfer' ? 'rgba(130, 248, 255, 0.92)' : 'rgba(92, 224, 242, 0.88)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();

      // Specular glint for liquid bead look
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.beginPath();
      ctx.arc(p.x - p.r * 0.28, p.y - p.r * 0.28, p.r * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBasinReserveIndicator(ctx, w, h) {
    const basin = HA.STATE.basin;
    if (!basin) return;
    const bw = 200;
    const bh = 28;
    const bx = (w - bw) * 0.5;
    const by = h - 42;
    const pct = Math.max(0, Math.min(1, basin.volume / basin.capacity));

    ctx.save();
    ctx.fillStyle = 'rgba(7, 22, 38, 0.78)';
    ctx.strokeStyle = 'rgba(124, 224, 239, 0.4)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#cfe4ee';
    ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('TIDEPOOL RESERVE  ' + Math.round(pct * 100) + '%', bx + 12, by + 12);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(bx + 12, by + 17, bw - 24, 5);
    ctx.fillStyle = pct < 0.3 ? '#f07167' : '#49c2d6';
    ctx.fillRect(bx + 12, by + 17, (bw - 24) * pct, 5);
    ctx.restore();
  }

  function drawCisternFillIndicator(ctx, w) {
    const cistern = HA.STATE.cistern;
    if (!cistern) return;
    const pct = Math.max(0, Math.min(1, cistern.volume / cistern.target));
    const bw = 210;
    const bh = 30;
    const bx = (w - bw) * 0.5;
    const by = 18;

    ctx.save();
    ctx.fillStyle = 'rgba(7, 22, 38, 0.84)';
    ctx.strokeStyle = cistern.filled ? 'rgba(230, 184, 92, 0.85)' : 'rgba(100, 245, 228, 0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = cistern.filled ? '#f5ce7a' : '#edf6f9';
    ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
    const label = cistern.filled
      ? 'UPPER CISTERN  FULL (100%)'
      : 'UPPER CISTERN  ' + Math.round(pct * 100) + '%';
    ctx.fillText(label, bx + 12, by + 13);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(bx + 12, by + 18, bw - 24, 6);
    ctx.fillStyle = cistern.filled ? '#e6b85c' : '#64f5e4';
    ctx.fillRect(bx + 12, by + 18, (bw - 24) * pct, 6);
    ctx.restore();

    // Compact water-routing & sync bonus pill beneath the upper cistern bar
    const pumps = HA.STATE.pumps;
    if (pumps) {
      const rw = 210;
      const rh = 20;
      const rx = (w - rw) * 0.5;
      const ry = 52;
      ctx.save();
      ctx.fillStyle = pumps.syncBonus ? 'rgba(20, 62, 58, 0.86)' : 'rgba(7, 22, 38, 0.72)';
      ctx.strokeStyle = pumps.syncBonus ? 'rgba(100, 245, 228, 0.75)' : 'rgba(124, 224, 239, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(rx, ry, rw, rh, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pumps.syncBonus ? '#64f5e4' : '#9ec0d1';
      ctx.font = 'bold 9.5px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      const routeText = 'ROUTE [T]: ' + (pumps.routeMode || 'AUTO') + (pumps.syncBonus ? '  •  SYNC +35%' : '');
      ctx.fillText(routeText, w * 0.5, ry + 13);
      ctx.textAlign = 'start';
      ctx.restore();
    }
  }

  function drawMoonTideEddies(ctx, w, h, waterBaseY, time) {
    if (!HA.STATE.hasMoonTideEddies || !HA.STATE.eddies) return;
    ctx.save();
    for (let i = 0; i < HA.STATE.eddies.length; i++) {
      const ed = HA.STATE.eddies[i];
      ctx.save();
      ctx.translate(ed.x, ed.y);
      ctx.rotate(time * (ed.dir * 1.9));
      for (let arm = 0; arm < 3; arm++) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.strokeStyle = HA.STATE.eddyBlocking
          ? 'rgba(240, 113, 103, 0.55)'
          : 'rgba(130, 232, 255, 0.42)';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(ed.r * 0.32, 0, ed.r * 0.45, 0.2, Math.PI * 1.15);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (HA.STATE.eddyBlocking) {
      ctx.fillStyle = 'rgba(240, 113, 103, 0.9)';
      ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('EDDY INTERFERENCE — TRANSFER REDUCED', w * 0.5, 114);
      ctx.textAlign = 'start';
    }
    ctx.restore();
  }

  function drawArchimedesScrew(ctx, time) {
    const pumps = HA.STATE.pumps;
    if (!pumps) return;
    drawTransferRoute(ctx, pumps.nodeA, pumps.nodeB, pumps.transferFlow, time);
    drawPumpNode(ctx, pumps.nodeA, time, 1);
    drawPumpNode(ctx, pumps.nodeB, time, -1);
    drawWaterParcels(ctx, HA.STATE.waterParcels);
    drawBasinReserveIndicator(ctx, HA.CONFIG.WIDTH, HA.CONFIG.HEIGHT);
    drawCisternFillIndicator(ctx, HA.CONFIG.WIDTH);
    drawMoonTideEddies(ctx, HA.CONFIG.WIDTH, HA.CONFIG.HEIGHT, HA.WATER.baseY, time);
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
      drawCoastalCove(ctx, w, h, HA.WATER.baseY, state.time);
      drawArchimedesScrew(ctx, state.time);
      drawObstacles(ctx, state.obstacles);
      drawTargets(ctx, state.targets, state.time);
      drawBuoys(ctx, state.buoys);
      drawPlayer(ctx, state.player);
      drawWater(ctx, w, h);
      drawSeafloorDetails(ctx, w, h, state.time);
      drawAtmosphericParticles(ctx, w, h, HA.WATER.baseY, state.time);
      drawParticles(ctx, state.particles);
    }
  };

  HA.RENDERER = Renderer;
})(window);
