/**
 * Autonomous idle-healing Touhou companions:
 * 1. Fluffy Kedama (软萌毛玉) — bounces playfully around the screen popping bullets
 * 2. Yukari's Gap (八云紫的间隙) — opens periodically, pulling in nearby bullets into P-points
 * 3. Cirno's Frost Fairy (琪露诺的冰雾) — orbits and pulses ice mist freezing bullets for mega-chains
 */
export class CompanionManager {
  constructor() {
    this.activeIds = new Set();
    this.kedama = {
      x: 220,
      y: 220,
      vx: 145,
      vy: 112,
      squash: 1,
      rot: 0,
    };
    this.gap = {
      x: 420,
      y: 300,
      state: 'closed', // closed | opening | open | closing
      timer: 1.5,
      openAmount: 0,
      rot: -0.15,
    };
    this.cirno = {
      angle: 0,
      x: 300,
      y: 300,
      frostTimer: 1.8,
      wingPhase: 0,
    };
  }

  setActive(ids) {
    this.activeIds = new Set(ids);
  }

  update(dt, width, height, bullets, fx, popBulletFn) {
    // 1. Kedama bouncing puffball
    if (this.activeIds.has('kedama')) {
      const k = this.kedama;
      k.x += k.vx * dt;
      k.y += k.vy * dt;
      k.rot += dt * 2.6;
      k.squash += (1 - k.squash) * Math.min(1, dt * 10);

      const pad = 42;
      if (k.x < pad) {
        k.x = pad;
        k.vx = Math.abs(k.vx);
        k.squash = 0.72;
      } else if (k.x > width - pad) {
        k.x = width - pad;
        k.vx = -Math.abs(k.vx);
        k.squash = 0.72;
      }
      if (k.y < pad) {
        k.y = pad;
        k.vy = Math.abs(k.vy);
        k.squash = 0.72;
      } else if (k.y > height - pad - 60) {
        k.y = height - pad - 60;
        k.vy = -Math.abs(k.vy);
        k.squash = 0.72;
      }

      for (const b of bullets) {
        if (b.dead) continue;
        const d = Math.hypot(b.x - k.x, b.y - k.y);
        if (d < 34) {
          popBulletFn(b, 'companion', true);
          k.squash = 1.22;
        }
      }
    }

    // 2. Yukari's Gap portal
    if (this.activeIds.has('yukari_gap')) {
      const g = this.gap;
      g.timer -= dt;
      if (g.state === 'closed' && g.timer <= 0) {
        g.x = width * (0.2 + Math.random() * 0.6);
        g.y = height * (0.22 + Math.random() * 0.48);
        g.rot = (Math.random() - 0.5) * 0.7;
        g.state = 'opening';
        g.timer = 0.55;
      } else if (g.state === 'opening') {
        g.openAmount = Math.min(1, g.openAmount + dt * 2.2);
        if (g.timer <= 0) {
          g.state = 'open';
          g.timer = 3.8;
        }
      } else if (g.state === 'open') {
        g.openAmount = 1;
        // Gently pull nearby bullets into the gap!
        for (const b of bullets) {
          if (b.dead) continue;
          const dx = g.x - b.x;
          const dy = g.y - b.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < 200) {
            const pull = (1 - d / 200) * 320;
            b.vx += (dx / d) * pull * dt * 2.2;
            b.vy += (dy / d) * pull * dt * 2.2;
            if (d < 34) {
              popBulletFn(b, 'companion', true);
            }
          }
        }
        if (g.timer <= 0) {
          g.state = 'closing';
          g.timer = 0.5;
        }
      } else if (g.state === 'closing') {
        g.openAmount = Math.max(0, g.openAmount - dt * 2.4);
        if (g.timer <= 0) {
          g.state = 'closed';
          g.timer = 2.4;
        }
      }
    }

    // 3. Cirno's Frost Fairy
    if (this.activeIds.has('cirno')) {
      const c = this.cirno;
      c.angle += dt * 0.75;
      c.wingPhase += dt * 11;
      const rx = Math.min(width, height) * 0.28;
      const ry = Math.min(width, height) * 0.19;
      c.x = width * 0.5 + Math.cos(c.angle) * rx;
      c.y = height * 0.44 + Math.sin(c.angle * 1.4) * ry;

      c.frostTimer -= dt;
      if (c.frostTimer <= 0) {
        c.frostTimer = 2.6;
        fx.spawnShockwave(c.x, c.y, 145, '#90e0ef', 2.4, 0.55);
        for (const b of bullets) {
          if (b.dead) continue;
          if (Math.hypot(b.x - c.x, b.y - c.y) < 155) {
            b.frozen = true;
            b.vx *= 0.45;
            b.vy *= 0.45;
          }
        }
      }
    }
  }

  render(ctx, time) {
    // 1. Yukari's Gap (drawn beneath foreground)
    if (this.activeIds.has('yukari_gap') && this.gap.openAmount > 0.02) {
      const g = this.gap;
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(g.rot);

      const rx = 56 * g.openAmount;
      const ry = 22 * g.openAmount;

      // Outer violet aura
      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, rx * 1.5);
      aura.addColorStop(0, 'rgba(157, 78, 221, 0.48)');
      aura.addColorStop(0.6, 'rgba(90, 24, 154, 0.18)');
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 1.5, ry * 2.1, 0, 0, Math.PI * 2);
      ctx.fill();

      // Dark void interior
      ctx.fillStyle = '#0e051c';
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Glowing violet rim
      ctx.strokeStyle = '#e0aaff';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Iconic red ribbons at tips
      ctx.fillStyle = '#ff4d6d';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * rx, 0);
        ctx.lineTo(side * (rx + 12), -7);
        ctx.lineTo(side * (rx + 12), 7);
        ctx.closePath();
        ctx.fill();
      }

      // Cute peeking anime eyes inside the gap
      const blink = Math.sin(time * 2.2) > -0.88 ? 1 : 0.15;
      for (const ex of [-14, 14]) {
        ctx.fillStyle = '#fff5f7';
        ctx.beginPath();
        ctx.ellipse(ex, 0, 7 * g.openAmount, 4.5 * g.openAmount * blink, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff4d6d';
        ctx.beginPath();
        ctx.arc(ex, 0, 2.5 * g.openAmount * blink, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. Fluffy Kedama
    if (this.activeIds.has('kedama')) {
      const k = this.kedama;
      ctx.save();
      ctx.translate(k.x, k.y);
      ctx.scale(k.squash, 2 - k.squash);

      // Soft warm glow
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 32);
      glow.addColorStop(0, 'rgba(255, 224, 236, 0.72)');
      glow.addColorStop(1, 'rgba(255, 179, 198, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.fill();

      // Fluffy cloud silhouette
      ctx.fillStyle = '#fff5f8';
      for (let i = 0; i < 8; i++) {
        const a = k.rot + (i * Math.PI * 2) / 8;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 10, Math.sin(a) * 10, 9.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();

      // Happy cute eyes (^ ^)
      ctx.strokeStyle = '#5a2a3a';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      for (const ex of [-5, 5]) {
        ctx.beginPath();
        ctx.arc(ex, 0, 2.5, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      }
      // Rosy cheeks
      ctx.fillStyle = 'rgba(255, 130, 165, 0.6)';
      ctx.beginPath();
      ctx.arc(-8.5, 3, 2.5, 0, Math.PI * 2);
      ctx.arc(8.5, 3, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Cirno's Frost Fairy
    if (this.activeIds.has('cirno')) {
      const c = this.cirno;
      ctx.save();
      ctx.translate(c.x, c.y);

      const flutter = Math.sin(c.wingPhase) * 0.14;
      // 6 iconic crystal icicle wings
      ctx.fillStyle = 'rgba(180, 244, 255, 0.78)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 1.1;
      for (const side of [-1, 1]) {
        for (let i = -1; i <= 1; i++) {
          ctx.save();
          ctx.rotate(side * (0.45 + i * 0.38 + flutter));
          ctx.beginPath();
          ctx.moveTo(side * 6, 0);
          ctx.lineTo(side * 22, -4);
          ctx.lineTo(side * 26, 0);
          ctx.lineTo(side * 22, 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      // Little blue dress & head
      ctx.fillStyle = '#48cae4';
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(-9, 15);
      ctx.lineTo(9, 15);
      ctx.closePath();
      ctx.fill();

      // Head + sky-blue hair + blue ribbon
      ctx.fillStyle = '#ffe5d9';
      ctx.beginPath();
      ctx.arc(0, -4, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#56cfe1';
      ctx.beginPath();
      ctx.arc(0, -6, 8.5, Math.PI, Math.PI * 2);
      ctx.fill();

      // Ribbon
      ctx.fillStyle = '#0096c7';
      ctx.beginPath();
      ctx.ellipse(-6, -12, 4.5, 2.5, -0.4, 0, Math.PI * 2);
      ctx.ellipse(6, -12, 4.5, 2.5, 0.4, 0, Math.PI * 2);
      ctx.fill();

      // Smug proud eyes
      ctx.fillStyle = '#023e8a';
      ctx.beginPath();
      ctx.arc(-3, -3.5, 1.4, 0, Math.PI * 2);
      ctx.arc(3, -3.5, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
