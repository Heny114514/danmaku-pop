/**
 * Four iconic, high-spectacle Touhou Spell Cards (Spell Bombs):
 * 1. Reimu — 灵符「梦想封印」 (Fantasy Seal): 7 rainbow orbs orbit & detonate clusters into ofuda rain
 * 2. Marisa — 恋符「极限火花」 (Master Spark): Aimable screen-piercing rainbow starlight mega-beam
 * 3. Youmu — 人鬼「未来永劫斩」 (Future Eternal Slash): Ink-wash slow-mo + silver katana cuts + synchronized sakura shatter
 * 4. Flandre — 禁忌「捏爆目玉」 (Crush & Pop): Gravity singularity pulls all bullets into a crystal, then SNAPS into stained glass!
 */
export class SpellCardController {
  constructor() {
    this.active = null;
  }

  isActive() {
    return this.active !== null;
  }

  getInkWashAlpha() {
    if (!this.active || this.active.id !== 'youmu') return 0;
    const t = this.active.elapsed;
    if (t < 0.25) return t / 0.25;
    if (t < 1.35) return 1;
    return Math.max(0, 1 - (t - 1.35) / 0.45);
  }

  getTimeScale() {
    if (!this.active) return 1;
    if (this.active.id === 'youmu') {
      if (this.active.elapsed < 1.25) return 0.22;
      if (this.active.elapsed < 1.38) return 0.04; // Crisp katana sheathing hit-stop!
    }
    if (this.active.id === 'flandre') {
      if (this.active.elapsed >= 1.15 && this.active.elapsed < 1.36) return 0.05; // Dramatic crush pause
    }
    return 1;
  }

  cast(charId, originX, originY, cursorX, cursorY, width, height, fx, audio) {
    if (this.active) return false;

    fx.triggerChromatic(0.8);
    fx.triggerShake(7);
    audio.playSpellCast(charId);

    if (charId === 'reimu') {
      const colors = ['#ff4d6d', '#ff9f1c', '#ffd166', '#80ed99', '#4cc9f0', '#9d4edd', '#ff70a6'];
      const orbs = colors.map((color, i) => ({
        x: originX,
        y: originY,
        angle: (i * Math.PI * 2) / colors.length,
        dist: 12,
        color,
        detonated: false,
        detonateAt: 0.55 + i * 0.17,
        targetX: width * (0.2 + Math.random() * 0.6),
        targetY: height * (0.2 + Math.random() * 0.55),
      }));
      this.active = {
        id: 'reimu',
        elapsed: 0,
        duration: 2.1,
        originX,
        originY,
        orbs,
      };
    } else if (charId === 'marisa') {
      const aimAngle = Math.atan2(cursorY - originY, cursorX - originX);
      this.active = {
        id: 'marisa',
        elapsed: 0,
        duration: 2.25,
        originX,
        originY,
        angle: Number.isFinite(aimAngle) ? aimAngle : -Math.PI / 4,
        sparkTimer: 0,
      };
    } else if (charId === 'youmu') {
      const slashes = [];
      for (let i = 0; i < 7; i++) {
        const y1 = height * (0.12 + Math.random() * 0.76);
        const y2 = height * (0.12 + Math.random() * 0.76);
        slashes.push({
          x1: i % 2 === 0 ? -40 : width + 40,
          y1,
          x2: i % 2 === 0 ? width + 40 : -40,
          y2,
          appearAt: 0.14 + i * 0.13,
          played: false,
        });
      }
      this.active = {
        id: 'youmu',
        elapsed: 0,
        duration: 1.85,
        slashes,
        shattered: false,
      };
    } else if (charId === 'flandre') {
      this.active = {
        id: 'flandre',
        elapsed: 0,
        duration: 1.9,
        cx: cursorX || width * 0.5,
        cy: cursorY || height * 0.44,
        absorbed: 0,
        crushed: false,
      };
    }

    return true;
  }

  update(dt, width, height, chibiX, chibiY, cursorX, cursorY, bullets, fx, audio, popBulletFn) {
    if (!this.active) return;
    const sp = this.active;
    sp.elapsed += dt;

    if (sp.id === 'reimu') {
      for (const orb of sp.orbs) {
        if (orb.detonated) continue;
        // Orbit gracefully, then home toward a live bullet cluster
        orb.angle += dt * 4.4;
        if (sp.elapsed < orb.detonateAt - 0.25) {
          orb.dist += dt * 190;
          orb.x = chibiX + Math.cos(orb.angle) * Math.min(180, orb.dist);
          orb.y = chibiY + Math.sin(orb.angle) * Math.min(180, orb.dist);
        } else {
          // Seek nearest living bullet if available
          const sample = bullets.find((b) => !b.dead);
          if (sample) {
            orb.targetX = sample.x;
            orb.targetY = sample.y;
          }
          orb.x += (orb.targetX - orb.x) * Math.min(1, dt * 8);
          orb.y += (orb.targetY - orb.y) * Math.min(1, dt * 8);
        }

        if (sp.elapsed >= orb.detonateAt) {
          orb.detonated = true;
          fx.spawnShockwave(orb.x, orb.y, 240, orb.color, 4, 0.55);
          fx.spawnShatter(orb.x, orb.y, orb.color, 'ofuda', 16);
          fx.triggerShake(5);
          audio.playPop('bell', 24 + Math.floor(Math.random() * 12));

          for (const b of bullets) {
            if (b.dead) continue;
            if (Math.hypot(b.x - orb.x, b.y - orb.y) < 250) {
              popBulletFn(b, 'spell_reimu', true);
            }
          }
        }
      }
    } else if (sp.id === 'marisa') {
      // Smoothly steer Master Spark beam toward cursor!
      sp.originX = chibiX;
      sp.originY = chibiY;
      const desired = Math.atan2(cursorY - sp.originY, cursorX - sp.originX);
      let diff = desired - sp.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      sp.angle += diff * Math.min(1, dt * 4.2);

      const ramp = Math.min(1, sp.elapsed / 0.25);
      const fade = sp.elapsed > sp.duration - 0.35 ? Math.max(0, (sp.duration - sp.elapsed) / 0.35) : 1;
      const beamHalfWidth = 92 * ramp * fade;

      if (beamHalfWidth > 18) {
        fx.triggerShake(2.6 * fade);
        const cos = Math.cos(sp.angle);
        const sin = Math.sin(sp.angle);

        for (const b of bullets) {
          if (b.dead) continue;
          const dx = b.x - sp.originX;
          const dy = b.y - sp.originY;
          const along = dx * cos + dy * sin;
          if (along < -20) continue;
          const perp = Math.abs(-dx * sin + dy * cos);
          if (perp < beamHalfWidth + 16) {
            popBulletFn(b, 'spell_marisa', true);
          }
        }

        // Stream sparkling stardust along the beam
        sp.sparkTimer += dt;
        if (sp.sparkTimer > 0.04) {
          sp.sparkTimer = 0;
          const dist = 80 + Math.random() * Math.max(width, height) * 0.85;
          const spread = (Math.random() - 0.5) * beamHalfWidth * 1.4;
          const px = sp.originX + cos * dist - sin * spread;
          const py = sp.originY + sin * dist + cos * spread;
          const colors = ['#ffd166', '#72efdd', '#ff70a6', '#ffffff'];
          fx.spawnShatter(px, py, colors[Math.floor(Math.random() * colors.length)], 'spark', 3);
        }
      }
    } else if (sp.id === 'youmu') {
      for (const s of sp.slashes) {
        if (!s.played && sp.elapsed >= s.appearAt) {
          s.played = true;
          audio.playSlash();
          fx.triggerShake(3);
        }
      }
      // At 1.38s: CRACK! Shatter ALL bullets simultaneously into sakura blizzard!
      if (!sp.shattered && sp.elapsed >= 1.38) {
        sp.shattered = true;
        fx.triggerChromatic(0.95);
        fx.triggerShake(11);
        fx.spawnShockwave(width * 0.5, height * 0.45, Math.max(width, height) * 0.72, '#ffb3c6', 5, 0.7);
        audio.playGrandShatter();

        for (const b of bullets) {
          if (b.dead) continue;
          popBulletFn(b, 'spell_youmu', true);
        }
      }
    } else if (sp.id === 'flandre') {
      // Phase 1 (0 -> 1.15s): Gravity vortex pulls ALL bullets into a glowing red-blue crystal!
      if (sp.elapsed < 1.15) {
        for (const b of bullets) {
          if (b.dead) continue;
          const dx = sp.cx - b.x;
          const dy = sp.cy - b.y;
          const dist = Math.hypot(dx, dy) || 1;
          const pull = 1250 + sp.elapsed * 1800;
          b.vx = (dx / dist) * pull * 0.55 - (dy / dist) * 140;
          b.vy = (dy / dist) * pull * 0.55 + (dx / dist) * 140;
          if (dist < 38) {
            b.dead = true;
            sp.absorbed++;
            fx.spawnPowerOrb(sp.cx, sp.cy, 2);
          }
        }
      }
      // Phase 2 (1.36s): CRISP SNAP! Shatter into prismatic stained glass!
      if (!sp.crushed && sp.elapsed >= 1.36) {
        sp.crushed = true;
        fx.triggerChromatic(1);
        fx.triggerShake(13);
        audio.playGrandShatter();

        fx.spawnShockwave(sp.cx, sp.cy, Math.max(width, height) * 0.75, '#ff477e', 6, 0.75);
        fx.spawnShockwave(sp.cx, sp.cy, Math.max(width, height) * 0.52, '#4cc9f0', 4, 0.62);

        const prismColors = ['#ff477e', '#4cc9f0', '#ffd166', '#9d4edd', '#80ed99', '#ffffff'];
        for (let i = 0; i < prismColors.length; i++) {
          fx.spawnShatter(sp.cx, sp.cy, prismColors[i], 'shard', 18);
        }

        // Also clear any remaining stray bullets
        for (const b of bullets) {
          if (b.dead) continue;
          popBulletFn(b, 'spell_flandre', true);
        }
      }
    }

    if (sp.elapsed >= sp.duration) {
      this.active = null;
    }
  }

  render(ctx, width, height) {
    if (!this.active) return;
    const sp = this.active;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (sp.id === 'reimu') {
      for (const orb of sp.orbs) {
        if (orb.detonated) continue;
        const g = ctx.createRadialGradient(orb.x, orb.y, 4, orb.x, orb.y, 42);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.4, orb.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, 42, 0, Math.PI * 2);
        ctx.fill();

        // Rotating inner seal ring
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, 20, orb.angle, orb.angle + Math.PI * 1.4);
        ctx.stroke();
      }
    } else if (sp.id === 'marisa') {
      const ramp = Math.min(1, sp.elapsed / 0.25);
      const fade = sp.elapsed > sp.duration - 0.35 ? Math.max(0, (sp.duration - sp.elapsed) / 0.35) : 1;
      const scale = ramp * fade;
      const beamLen = Math.hypot(width, height) * 1.2;

      ctx.save();
      ctx.translate(sp.originX, sp.originY);
      ctx.rotate(sp.angle);

      // Outer rainbow prism aura
      const outerH = 128 * scale;
      const outerGrad = ctx.createLinearGradient(0, -outerH, 0, outerH);
      outerGrad.addColorStop(0, 'rgba(255, 80, 140, 0)');
      outerGrad.addColorStop(0.2, 'rgba(255, 112, 166, 0.55)');
      outerGrad.addColorStop(0.38, 'rgba(255, 214, 102, 0.72)');
      outerGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.96)');
      outerGrad.addColorStop(0.62, 'rgba(114, 239, 221, 0.72)');
      outerGrad.addColorStop(0.8, 'rgba(116, 143, 252, 0.55)');
      outerGrad.addColorStop(1, 'rgba(116, 143, 252, 0)');
      ctx.fillStyle = outerGrad;
      ctx.fillRect(0, -outerH, beamLen, outerH * 2);

      // Blinding pure starlight core
      const coreH = 38 * scale * (0.9 + 0.1 * Math.sin(sp.elapsed * 32));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.fillRect(0, -coreH, beamLen, coreH * 2);

      // Origin star flare
      const flare = ctx.createRadialGradient(0, 0, 6, 0, 0, 120 * scale);
      flare.addColorStop(0, '#ffffff');
      flare.addColorStop(0.45, 'rgba(255, 225, 120, 0.85)');
      flare.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = flare;
      ctx.beginPath();
      ctx.arc(0, 0, 120 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Travelling energy rings along beam
      for (let i = 0; i < 6; i++) {
        const rx = ((sp.elapsed * 950 + i * 220) % beamLen);
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.65 * scale})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(rx, 0, 18, outerH * 0.78, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (sp.id === 'youmu') {
      for (const s of sp.slashes) {
        if (sp.elapsed < s.appearAt) continue;
        const age = sp.elapsed - s.appearAt;
        const alpha = sp.shattered ? Math.max(0, 1 - (sp.elapsed - 1.38) / 0.35) : Math.min(1, age * 8);

        // Outer jade-silver blade glow
        ctx.strokeStyle = `rgba(111, 255, 233, ${alpha * 0.55})`;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.stroke();

        // Crisp white razor line
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.95})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.stroke();
      }
    } else if (sp.id === 'flandre' && !sp.crushed) {
      const progress = Math.min(1, sp.elapsed / 1.15);
      const pulse = sp.elapsed >= 1.15 ? 1 + Math.sin(sp.elapsed * 40) * 0.08 : 1;
      const r = (24 + progress * 46) * pulse;

      // Swirling crimson-azure gravity halo
      const halo = ctx.createRadialGradient(sp.cx, sp.cy, 4, sp.cx, sp.cy, r * 3.1);
      halo.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      halo.addColorStop(0.28, 'rgba(255, 71, 126, 0.78)');
      halo.addColorStop(0.62, 'rgba(76, 201, 240, 0.38)');
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(sp.cx, sp.cy, r * 3.1, 0, Math.PI * 2);
      ctx.fill();

      // Faceted pulsing red-blue crystal orb ("目玉")
      ctx.save();
      ctx.translate(sp.cx, sp.cy);
      ctx.rotate(sp.elapsed * 2.4);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const rr = i % 2 === 0 ? r : r * 0.82;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 71, 126, 0.62)';
      ctx.fill();
      ctx.stroke();

      // Inner azure pupil core
      ctx.fillStyle = '#4cc9f0';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }
}
