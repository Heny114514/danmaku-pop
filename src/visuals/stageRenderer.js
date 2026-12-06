import { STAGES } from '../config/gameData.js';

/**
 * Renders 4 serene, dark-toned Japanese illustrated scroll backdrops
 * with Tyndall light rays, layered depth silhouettes, glowing lanterns,
 * moon halos, and gently drifting ambient leaves/petals/fireflies.
 */
export class StageRenderer {
  constructor() {
    this.stageId = 'shrine';
    this.prevStageId = null;
    this.transition = 1;
    this.ambientMotes = [];
    this.stars = [];
    this.bambooStalks = [];
    this.initAmbient();
  }

  initAmbient() {
    this.stars = Array.from({ length: 65 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.65,
      r: 0.7 + Math.random() * 1.6,
      phase: Math.random() * Math.PI * 2,
      speed: 0.7 + Math.random() * 1.4,
    }));

    this.ambientMotes = Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: -0.008 - Math.random() * 0.015,
      vy: 0.012 + Math.random() * 0.022,
      size: 3 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 1.6,
      phase: Math.random() * Math.PI * 2,
      depth: 0.35 + Math.random() * 0.65,
    }));

    this.bambooStalks = Array.from({ length: 24 }, (_, i) => ({
      x: (i / 23) + (Math.random() - 0.5) * 0.04,
      width: 6 + Math.random() * 18,
      tilt: (Math.random() - 0.5) * 0.05,
      depth: 0.25 + Math.random() * 0.75,
      segments: 6 + Math.floor(Math.random() * 4),
    })).sort((a, b) => a.depth - b.depth);
  }

  setStage(stageId) {
    if (stageId === this.stageId) return;
    this.prevStageId = this.stageId;
    this.stageId = stageId;
    this.transition = 0;
  }

  getStageConfig(id = this.stageId) {
    return STAGES.find((s) => s.id === id) || STAGES[0];
  }

  update(dt) {
    if (this.transition < 1) {
      this.transition = Math.min(1, this.transition + dt * 1.6);
    }

    for (const m of this.ambientMotes) {
      m.x += m.vx * dt * m.depth;
      m.y += m.vy * dt * m.depth;
      m.rot += m.vrot * dt;
      m.phase += dt * 1.5;

      if (m.x < -0.06) m.x = 1.06;
      if (m.x > 1.06) m.x = -0.06;
      if (m.y > 1.06) {
        m.y = -0.06;
        m.x = Math.random();
      }
    }
  }

  render(ctx, width, height, time, beatPulse, inkWashAlpha = 0) {
    const stage = this.getStageConfig(this.stageId);
    this.drawStageLayer(ctx, stage, width, height, time, beatPulse, 1);

    if (this.transition < 1 && this.prevStageId) {
      const prev = this.getStageConfig(this.prevStageId);
      ctx.save();
      ctx.globalAlpha = 1 - this.transition;
      this.drawStageLayer(ctx, prev, width, height, time, beatPulse, 1 - this.transition);
      ctx.restore();
    }

    // Subtle dark scroll vignette to keep glowing danmaku easy on the eyes
    const vig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.28,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.78
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(4, 3, 12, 0.52)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    // Optional Youmu Sumi-e ink-wash overlay during Future Eternal Slash
    if (inkWashAlpha > 0.005) {
      ctx.save();
      ctx.fillStyle = `rgba(10, 14, 18, ${inkWashAlpha * 0.72})`;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }

  drawStageLayer(ctx, stage, width, height, time, beatPulse) {
    const { palette } = stage;

    // 1. Rich deep gradient sky
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, palette.skyTop);
    sky.addColorStop(0.58, palette.skyMid);
    sky.addColorStop(1, palette.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // 2. Subtle twinkling night stars
    ctx.save();
    for (const s of this.stars) {
      const alpha = 0.22 + 0.48 * (0.5 + 0.5 * Math.sin(time * s.speed + s.phase));
      ctx.fillStyle = `rgba(255, 250, 240, ${alpha})`;
      ctx.beginPath();
      ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3. Stage-specific architectural & nature illustrations
    if (stage.id === 'shrine') {
      this.drawHakureiShrine(ctx, width, height, time, beatPulse);
    } else if (stage.id === 'hakugyokurou') {
      this.drawHakugyokurou(ctx, width, height, time, beatPulse);
    } else if (stage.id === 'scarlet') {
      this.drawScarletMansion(ctx, width, height, time, beatPulse);
    } else if (stage.id === 'bamboo') {
      this.drawBambooForest(ctx, width, height, time, beatPulse);
    }

    // 4. Drifting ambient petals / maple leaves / candle embers / fireflies
    this.drawAmbientMotes(ctx, stage, width, height, time);
  }

  drawHakureiShrine(ctx, w, h, time, beatPulse) {
    // Distant misty mountains
    ctx.fillStyle = 'rgba(26, 15, 34, 0.75)';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.72);
    ctx.quadraticCurveTo(w * 0.22, h * 0.58, w * 0.45, h * 0.7);
    ctx.quadraticCurveTo(w * 0.72, h * 0.55, w, h * 0.68);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Warm autumn dusk glow behind torii
    const duskGlow = ctx.createRadialGradient(w * 0.5, h * 0.74, 20, w * 0.5, h * 0.74, w * 0.45);
    duskGlow.addColorStop(0, `rgba(255, 138, 80, ${0.22 + beatPulse * 0.06})`);
    duskGlow.addColorStop(0.5, 'rgba(255, 92, 110, 0.08)');
    duskGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = duskGlow;
    ctx.fillRect(0, 0, w, h);

    // Subtle Tyndall light rays slanting from upper right
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const rx = w * (0.25 + i * 0.24) + Math.sin(time * 0.25 + i) * 18;
      const rayGrad = ctx.createLinearGradient(rx, 0, rx - 140, h * 0.9);
      rayGrad.addColorStop(0, 'rgba(255, 198, 138, 0.055)');
      rayGrad.addColorStop(0.65, 'rgba(255, 150, 100, 0.02)');
      rayGrad.addColorStop(1, 'rgba(255, 150, 100, 0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(rx - 45, 0);
      ctx.lineTo(rx + 45, 0);
      ctx.lineTo(rx - 70, h);
      ctx.lineTo(rx - 220, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Silhouette Torii gate centered near horizon
    const cx = w * 0.5;
    const baseY = h * 0.86;
    const tw = Math.min(w * 0.28, 280);
    const th = Math.min(h * 0.34, 240);

    ctx.save();
    ctx.fillStyle = 'rgba(24, 10, 22, 0.84)';
    // Pillars
    ctx.fillRect(cx - tw * 0.34, baseY - th, tw * 0.08, th + h * 0.2);
    ctx.fillRect(cx + tw * 0.26, baseY - th, tw * 0.08, th + h * 0.2);
    // Lower lintel (nuki)
    ctx.fillRect(cx - tw * 0.45, baseY - th * 0.78, tw * 0.9, th * 0.075);
    // Upper curved lintel (kasagi)
    ctx.beginPath();
    ctx.moveTo(cx - tw * 0.56, baseY - th * 1.05);
    ctx.quadraticCurveTo(cx, baseY - th * 0.94, cx + tw * 0.56, baseY - th * 1.05);
    ctx.lineTo(cx + tw * 0.5, baseY - th * 0.91);
    ctx.quadraticCurveTo(cx, baseY - th * 0.84, cx - tw * 0.5, baseY - th * 0.91);
    ctx.closePath();
    ctx.fill();
    // Center tablet
    ctx.fillRect(cx - tw * 0.055, baseY - th * 0.92, tw * 0.11, th * 0.18);
    ctx.restore();

    // Glowing hanging shrine lanterns on both sides
    const lanterns = [
      { x: w * 0.14, y: h * 0.24, s: 1 },
      { x: w * 0.86, y: h * 0.24, s: 1 },
      { x: w * 0.24, y: h * 0.32, s: 0.72 },
      { x: w * 0.76, y: h * 0.32, s: 0.72 },
    ];
    for (let i = 0; i < lanterns.length; i++) {
      const l = lanterns[i];
      const sway = Math.sin(time * 1.1 + i * 1.7) * 5;
      const lx = l.x + sway;
      const ly = l.y;
      const flicker = 0.85 + 0.15 * Math.sin(time * 4.5 + i * 2.3);

      // Hanging cord
      ctx.strokeStyle = 'rgba(255, 200, 160, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(l.x, 0);
      ctx.lineTo(lx, ly - 16 * l.s);
      ctx.stroke();

      // Warm lantern glow
      const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 85 * l.s);
      lg.addColorStop(0, `rgba(255, 210, 120, ${0.38 * flicker})`);
      lg.addColorStop(0.4, `rgba(255, 110, 80, ${0.14 * flicker})`);
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly, 85 * l.s, 0, Math.PI * 2);
      ctx.fill();

      // Paper lantern body
      ctx.fillStyle = `rgba(255, 180, 105, ${0.75 * flicker})`;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 11 * l.s, 15 * l.s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(40, 14, 24, 0.85)';
      ctx.fillRect(lx - 7 * l.s, ly - 17 * l.s, 14 * l.s, 4 * l.s);
      ctx.fillRect(lx - 6 * l.s, ly + 13 * l.s, 12 * l.s, 3 * l.s);
    }
  }

  drawHakugyokurou(ctx, w, h, time, beatPulse) {
    // Pale luminous full moon
    const mx = w * 0.72;
    const my = h * 0.25;
    const mr = Math.min(w, h) * 0.105;

    const halo = ctx.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 4.2);
    halo.addColorStop(0, `rgba(255, 232, 248, ${0.26 + beatPulse * 0.05})`);
    halo.addColorStop(0.35, 'rgba(180, 160, 255, 0.11)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(mx, my, mr * 4.2, 0, Math.PI * 2);
    ctx.fill();

    const moonGrad = ctx.createRadialGradient(mx - mr * 0.2, my - mr * 0.2, 4, mx, my, mr);
    moonGrad.addColorStop(0, 'rgba(255, 250, 255, 0.92)');
    moonGrad.addColorStop(0.85, 'rgba(240, 220, 248, 0.8)');
    moonGrad.addColorStop(1, 'rgba(220, 185, 240, 0.25)');
    ctx.fillStyle = moonGrad;
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();

    // Distant Hakugyokurou stone stair & pavilion silhouette
    ctx.fillStyle = 'rgba(17, 13, 34, 0.82)';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.78);
    ctx.quadraticCurveTo(w * 0.35, h * 0.69, w * 0.68, h * 0.76);
    ctx.lineTo(w, h * 0.72);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Weeping cherry branches framing top-left and top-right
    ctx.save();
    ctx.strokeStyle = 'rgba(20, 12, 32, 0.82)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-10, h * 0.12);
    ctx.quadraticCurveTo(w * 0.18, h * 0.14, w * 0.34, h * 0.26);
    ctx.stroke();

    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(w * 0.15, h * 0.14);
    ctx.quadraticCurveTo(w * 0.22, h * 0.07, w * 0.36, h * 0.09);
    ctx.stroke();

    // Soft blossom clusters along branch
    const clusters = [
      [w * 0.08, h * 0.13, 52],
      [w * 0.18, h * 0.15, 48],
      [w * 0.28, h * 0.22, 42],
      [w * 0.27, h * 0.09, 38],
      [w * 0.92, h * 0.14, 54],
      [w * 0.84, h * 0.19, 40],
    ];
    for (let i = 0; i < clusters.length; i++) {
      const [bx, by, br] = clusters[i];
      const sway = Math.sin(time * 0.8 + i) * 4;
      const g = ctx.createRadialGradient(bx + sway, by, 4, bx + sway, by, br);
      g.addColorStop(0, 'rgba(255, 185, 220, 0.34)');
      g.addColorStop(0.6, 'rgba(220, 130, 195, 0.15)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx + sway, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawScarletMansion(ctx, w, h, time, beatPulse) {
    // Gothic stained-glass rose window centered in upper background
    const cx = w * 0.5;
    const cy = h * 0.42;
    const r = Math.min(w, h) * 0.28;

    ctx.save();
    // Prismatic glow from rose window
    const glow = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r * 1.9);
    glow.addColorStop(0, `rgba(255, 75, 125, ${0.22 + beatPulse * 0.08})`);
    glow.addColorStop(0.45, 'rgba(130, 45, 120, 0.11)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.9, 0, Math.PI * 2);
    ctx.fill();

    // Intricate stained-glass mandala geometry
    ctx.translate(cx, cy);
    ctx.rotate(time * 0.03);
    ctx.strokeStyle = 'rgba(255, 130, 165, 0.14)';
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
    ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
    ctx.stroke();

    const petals = 12;
    for (let i = 0; i < petals; i++) {
      const a = (i * Math.PI * 2) / petals;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.stroke();

      // Stained glass colored arch accents
      const px = Math.cos(a + Math.PI / petals) * r * 0.82;
      const py = Math.sin(a + Math.PI / petals) * r * 0.82;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 80, 125, 0.09)' : 'rgba(90, 210, 255, 0.07)';
      ctx.beginPath();
      ctx.arc(px, py, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Gothic pillars flanking edges
    ctx.fillStyle = 'rgba(14, 5, 12, 0.72)';
    ctx.fillRect(0, 0, w * 0.055, h);
    ctx.fillRect(w * 0.945, 0, w * 0.055, h);
  }

  drawBambooForest(ctx, w, h, time, beatPulse) {
    // Cool silver moon & volumetric shafts
    const mx = w * 0.5;
    const my = h * 0.18;
    const mr = Math.min(w, h) * 0.09;

    const halo = ctx.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 4.8);
    halo.addColorStop(0, `rgba(215, 255, 245, ${0.24 + beatPulse * 0.05})`);
    halo.addColorStop(0.4, 'rgba(100, 220, 200, 0.08)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(mx, my, mr * 4.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(236, 255, 248, 0.85)';
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();

    // Layered misty bamboo stalks
    for (const b of this.bambooStalks) {
      const bx = b.x * w;
      const sway = Math.sin(time * 0.7 + b.x * 10) * 8 * b.depth;
      const alpha = 0.18 + b.depth * 0.45;
      ctx.save();
      ctx.strokeStyle = `rgba(9, 28, 28, ${alpha})`;
      ctx.lineWidth = b.width;
      ctx.beginPath();
      ctx.moveTo(bx, h + 20);
      ctx.quadraticCurveTo(bx + sway * 0.4 + b.tilt * w, h * 0.5, bx + sway + b.tilt * w * 1.4, -20);
      ctx.stroke();

      // Bamboo joints
      ctx.strokeStyle = `rgba(120, 225, 205, ${alpha * 0.22})`;
      ctx.lineWidth = 1.6;
      for (let s = 1; s < b.segments; s++) {
        const t = s / b.segments;
        const jx = bx + (sway + b.tilt * w * 1.4) * t;
        const jy = h * (1 - t);
        ctx.beginPath();
        ctx.moveTo(jx - b.width * 0.55, jy);
        ctx.lineTo(jx + b.width * 0.55, jy);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Soft jade ground mist
    const mist = ctx.createLinearGradient(0, h * 0.7, 0, h);
    mist.addColorStop(0, 'rgba(130, 240, 215, 0)');
    mist.addColorStop(1, 'rgba(110, 220, 195, 0.11)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, h * 0.7, w, h * 0.3);
  }

  drawAmbientMotes(ctx, stage, w, h, time) {
    ctx.save();
    for (const m of this.ambientMotes) {
      const x = m.x * w + Math.sin(m.phase) * 14 * m.depth;
      const y = m.y * h;
      const alpha = 0.2 + m.depth * 0.4;

      if (stage.id === 'bamboo' || stage.id === 'scarlet') {
        // Luminous floating fireflies / candle embers
        const pulse = 0.5 + 0.5 * Math.sin(time * 2.8 + m.phase * 2);
        const r = m.size * 0.55 * m.depth;
        const color = stage.id === 'bamboo' ? '180, 255, 195' : '255, 150, 115';
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.5);
        g.addColorStop(0, `rgba(${color}, ${alpha * pulse})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r * 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Drifting maple leaves or sakura petals
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(m.rot);
        ctx.scale(1, 0.55 + 0.35 * Math.sin(m.phase));
        ctx.fillStyle = stage.id === 'shrine'
          ? `rgba(255, 125, 88, ${alpha})`
          : `rgba(255, 192, 224, ${alpha})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, m.size * m.depth, m.size * 0.55 * m.depth, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }
}
