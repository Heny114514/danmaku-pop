/**
 * High-craft particle, shockwave, spiritual cursor ribbon, ofuda,
 * and magnetic golden P-point renderer.
 */
export class FxRenderer {
  constructor() {
    this.particles = [];
    this.shockwaves = [];
    this.powerOrbs = [];
    this.cursorTrail = [];
    this.floatingTexts = [];
    this.chromaticPulse = 0;
    this.screenShake = 0;
    this.maxParticles = 1400;
  }

  triggerChromatic(amount = 0.65) {
    this.chromaticPulse = Math.min(1, Math.max(this.chromaticPulse, amount));
  }

  triggerShake(amount = 6) {
    this.screenShake = Math.min(18, Math.max(this.screenShake, amount));
  }

  addCursorPoint(x, y, colors) {
    this.cursorTrail.push({
      x,
      y,
      life: 1,
      maxLife: 0.34,
      color: colors[0],
      secondary: colors[2] || colors[1],
    });
    if (this.cursorTrail.length > 42) {
      this.cursorTrail.shift();
    }
  }

  spawnShockwave(x, y, maxRadius, color, lineWidth = 3, duration = 0.45) {
    this.shockwaves.push({
      x,
      y,
      r: 8,
      maxRadius,
      color,
      lineWidth,
      life: duration,
      maxLife: duration,
    });
  }

  spawnFloatingText(x, y, text, color = '#ffe599', size = 16) {
    if (this.floatingTexts.length > 40) this.floatingTexts.shift();
    this.floatingTexts.push({
      x,
      y,
      vy: -42,
      text,
      color,
      size,
      life: 0.72,
      maxLife: 0.72,
    });
  }

  spawnPowerOrb(x, y, value = 1, spellGain = 0) {
    if (this.powerOrbs.length > 260) {
      // Merge into an existing orb so neither P value nor spell charge is ever lost
      this.powerOrbs[0].value += value;
      this.powerOrbs[0].spellGain += spellGain;
      return;
    }
    const angle = Math.random() * Math.PI * 2;
    const speed = 70 + Math.random() * 110;
    this.powerOrbs.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      value,
      spellGain,
      homingSpeed: 0,
      age: 0,
      size: value >= 3 ? 8.5 : 6.2,
    });
  }

  /**
   * Material-differentiated bullet shatter burst:
   * - petal: fluttering 3D sakura petals affected by gentle wind
   * - shard: faceted crystalline ice shards
   * - spark: gravity-arcing colorful starlight sparks
   * - dust: dreamy glowing butterfly motes
   * - bead: glossy bouncing glass beads
   * - ring: golden luminous expansion ring + sparkles
   * - ofuda: fluttering Reimu red-white paper talismans
   */
  spawnShatter(x, y, color, style = 'petal', count = 9) {
    if (this.particles.length > this.maxParticles) {
      this.particles.splice(0, count);
    }

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
      const speed = style === 'shard'
        ? 110 + Math.random() * 190
        : style === 'petal'
          ? 55 + Math.random() * 115
          : 80 + Math.random() * 160;

      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: style === 'shard'
          ? 4 + Math.random() * 5.5
          : style === 'petal'
            ? 4.5 + Math.random() * 4.5
            : style === 'ofuda'
              ? 6 + Math.random() * 4
              : 2.5 + Math.random() * 4,
        color: i % 3 === 0 ? '#ffffff' : color,
        style,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 9,
        life: style === 'petal' || style === 'ofuda'
          ? 0.75 + Math.random() * 0.55
          : 0.42 + Math.random() * 0.35,
        maxLife: 1,
        phase: Math.random() * Math.PI * 2,
      });
      const p = this.particles[this.particles.length - 1];
      p.maxLife = p.life;
    }

    // Subtle tiny pop ring
    this.shockwaves.push({
      x,
      y,
      r: 5,
      maxRadius: style === 'ring' ? 54 : 34,
      color,
      lineWidth: style === 'ring' ? 2.4 : 1.5,
      life: 0.24,
      maxLife: 0.24,
    });
  }

  update(dt, targetX, targetY, onCollectPower) {
    // Decay chromatic pulse and soft screen shake
    this.chromaticPulse = Math.max(0, this.chromaticPulse - dt * 2.2);
    this.screenShake = Math.max(0, this.screenShake - dt * 26);

    // Cursor trail
    for (let i = this.cursorTrail.length - 1; i >= 0; i--) {
      const pt = this.cursorTrail[i];
      pt.life -= dt / pt.maxLife;
      if (pt.life <= 0) this.cursorTrail.splice(i, 1);
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      if (p.style === 'petal' || p.style === 'ofuda') {
        // Gentle drifting wind & flutter
        p.vx *= Math.pow(0.24, dt);
        p.vy = p.vy * Math.pow(0.3, dt) + 32 * dt;
        p.x += (p.vx + Math.sin(p.phase + p.life * 6) * 28) * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt * 0.65;
      } else if (p.style === 'spark') {
        p.vx *= Math.pow(0.45, dt);
        p.vy += 260 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      } else if (p.style === 'shard') {
        p.vx *= Math.pow(0.22, dt);
        p.vy = p.vy * Math.pow(0.22, dt) + 95 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
      } else {
        p.vx *= Math.pow(0.18, dt);
        p.vy *= Math.pow(0.18, dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
      }
    }

    // Shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      const progress = 1 - s.life / s.maxLife;
      const eased = 1 - Math.pow(1 - progress, 3);
      s.r = 6 + (s.maxRadius - 6) * eased;
    }

    // Magnetic Power (P) orbs: no hard timeout; continuously accelerate toward chibi until absorbed
    const captureRadius = 28;
    for (let i = this.powerOrbs.length - 1; i >= 0; i--) {
      const o = this.powerOrbs[i];
      o.age += dt;

      const prevX = o.x;
      const prevY = o.y;
      const dx = targetX - o.x;
      const dy = targetY - o.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= captureRadius) {
        onCollectPower(o.value, o.spellGain);
        this.powerOrbs.splice(i, 1);
        continue;
      }

      if (o.age > 0.14) {
        const seekTime = o.age - 0.14;
        // Continuously accelerate homing speed with no upper cap so fast movement can never outrun orbs
        const accel = 760 + seekTime * 1950;
        o.homingSpeed += accel * dt;

        const desiredVx = (dx / dist) * o.homingSpeed;
        const desiredVy = (dy / dist) * o.homingSpeed;
        const steer = Math.min(1, dt * (8.5 + seekTime * 14));
        o.vx += (desiredVx - o.vx) * steer;
        o.vy += (desiredVy - o.vy) * steer;
      } else {
        const drag = Math.pow(0.28, dt);
        o.vx *= drag;
        o.vy *= drag;
      }

      o.x += o.vx * dt;
      o.y += o.vy * dt;

      // Swept segment-to-point distance check prevents tunneling at high homing speed
      const segX = o.x - prevX;
      const segY = o.y - prevY;
      const segLenSq = segX * segX + segY * segY;
      let t = 0;
      if (segLenSq > 0.0001) {
        t = Math.max(0, Math.min(1, ((targetX - prevX) * segX + (targetY - prevY) * segY) / segLenSq));
      }
      const closestX = prevX + segX * t;
      const closestY = prevY + segY * t;
      if (Math.hypot(targetX - closestX, targetY - closestY) <= captureRadius) {
        onCollectPower(o.value, o.spellGain);
        this.powerOrbs.splice(i, 1);
      }
    }

    // Floating texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.life -= dt;
      f.y += f.vy * dt;
      f.vy *= Math.pow(0.35, dt);
      if (f.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  getShakeOffset() {
    if (this.screenShake <= 0.1) return { x: 0, y: 0 };
    return {
      x: (Math.random() - 0.5) * this.screenShake * 2,
      y: (Math.random() - 0.5) * this.screenShake * 2,
    };
  }

  renderTrail(ctx) {
    if (this.cursorTrail.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 1; i < this.cursorTrail.length; i++) {
      const p0 = this.cursorTrail[i - 1];
      const p1 = this.cursorTrail[i];
      const alpha = Math.max(0, p1.life);

      // Outer glowing ribbon
      ctx.strokeStyle = this.hexToRgba(p1.color, alpha * 0.42);
      ctx.lineWidth = 18 * alpha;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();

      // Inner bright core
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.85})`;
      ctx.lineWidth = 5.5 * alpha;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  renderParticlesAndWaves(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Shockwaves
    for (const s of this.shockwaves) {
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.strokeStyle = this.hexToRgba(s.color, alpha * 0.72);
      ctx.lineWidth = s.lineWidth * (0.5 + alpha * 0.8);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.stroke();

      if (s.maxRadius > 80) {
        // Subtle refractive inner halo for big ripples / spells
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.42})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * 0.92, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Particles
    for (const p of this.particles) {
      const alpha = Math.min(1, (p.life / p.maxLife) * 1.25);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = alpha;

      if (p.style === 'petal') {
        ctx.scale(1, 0.55 + 0.4 * Math.sin(p.life * 9 + p.phase));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.58, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.style === 'shard') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.65, 0);
        ctx.lineTo(0, p.size);
        ctx.lineTo(-p.size * 0.65, 0);
        ctx.closePath();
        ctx.fill();
      } else if (p.style === 'spark') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.size * 1.4);
        ctx.lineTo(p.size * 0.4, -p.size * 0.4);
        ctx.lineTo(p.size * 1.4, 0);
        ctx.lineTo(p.size * 0.4, p.size * 0.4);
        ctx.lineTo(0, p.size * 1.4);
        ctx.lineTo(-p.size * 0.4, p.size * 0.4);
        ctx.lineTo(-p.size * 1.4, 0);
        ctx.lineTo(-p.size * 0.4, -p.size * 0.4);
        ctx.closePath();
        ctx.fill();
      } else if (p.style === 'ofuda') {
        // Reimu red-white talisman slip
        ctx.fillStyle = '#fff5f5';
        ctx.fillRect(-p.size * 0.55, -p.size, p.size * 1.1, p.size * 2);
        ctx.fillStyle = '#ff4d6d';
        ctx.fillRect(-p.size * 0.2, -p.size * 0.7, p.size * 0.4, p.size * 1.4);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Magnetic golden P-point items
    for (const o of this.powerOrbs) {
      const r = o.size;
      const g = ctx.createRadialGradient(o.x, o.y, 1, o.x, o.y, r * 2.1);
      g.addColorStop(0, 'rgba(255, 245, 180, 0.95)');
      g.addColorStop(0.45, 'rgba(255, 196, 70, 0.55)');
      g.addColorStop(1, 'rgba(255, 160, 40, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(o.x, o.y, r * 2.1, 0, Math.PI * 2);
      ctx.fill();

      // Cute Touhou square P-block core
      ctx.fillStyle = '#ff5d7a';
      ctx.fillRect(o.x - r * 0.65, o.y - r * 0.65, r * 1.3, r * 1.3);
      ctx.strokeStyle = '#fff3b0';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(o.x - r * 0.65, o.y - r * 0.65, r * 1.3, r * 1.3);

      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.round(r * 1.1)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('P', o.x, o.y + 0.5);
    }

    ctx.restore();

    // Floating chain / bonus text
    ctx.save();
    for (const f of this.floatingTexts) {
      const alpha = Math.min(1, (f.life / f.maxLife) * 1.4);
      ctx.globalAlpha = alpha;
      ctx.font = `600 ${f.size}px "Hiragino Mincho ProN", "Songti SC", serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = f.color;
      ctx.shadowColor = f.color;
      ctx.shadowBlur = 10;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();

    // Subtle chromatic dispersion / luminous flash overlay on big Spell Cards
    if (this.chromaticPulse > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const w = ctx.canvas.width;
      const h = ctx.canvas.height;
      const a = this.chromaticPulse * 0.22;
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, `rgba(255, 80, 140, ${a})`);
      grad.addColorStop(0.5, `rgba(255, 255, 255, ${a * 0.6})`);
      grad.addColorStop(1, `rgba(80, 220, 255, ${a})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  hexToRgba(hex, alpha) {
    if (!hex || !hex.startsWith('#')) return `rgba(255, 255, 255, ${alpha})`;
    const clean = hex.replace('#', '');
    const n = parseInt(clean, 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
}
