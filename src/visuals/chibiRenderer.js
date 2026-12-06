import { CHARACTERS } from '../config/gameData.js';

/**
 * Renders crisp anime-style Q-version floating Touhou characters
 * (Reimu, Marisa, Youmu, Flandre) using transparent high-DPI PNG sprites
 * with smooth spring-follow, directional facing, flight tilt, joyful bounce/spin,
 * luminous spiritual aura, and graceful vector fallback if a sprite is absent.
 */
export class ChibiRenderer {
  constructor(onSpriteLoaded = null) {
    this.onSpriteLoaded = onSpriteLoaded;
    this.x = 400;
    this.y = 320;
    this.vx = 0;
    this.vy = 0;
    this.spinAngle = 0;
    this.happyTimer = 0;
    this.facing = 1; // +1 default, -1 flipped smoothly when gliding left
    this.facingScale = 1;
    this.myonX = 360;
    this.myonY = 310;

    this.sprites = new Map();
    this.preloadSprites();
  }

  preloadSprites() {
    for (const c of CHARACTERS) {
      if (!c.sprite) continue;
      const img = new Image();
      const entry = { img, loaded: false, failed: false };
      img.onload = () => {
        entry.loaded = true;
        if (this.onSpriteLoaded) this.onSpriteLoaded(c.id);
      };
      img.onerror = () => {
        entry.failed = true;
      };
      img.src = c.sprite;
      this.sprites.set(c.id, entry);
    }
  }

  hasLoadedSprite(charId) {
    const entry = this.sprites.get(charId);
    return Boolean(entry && entry.loaded && !entry.failed);
  }

  triggerJoySpin() {
    this.happyTimer = Math.max(this.happyTimer, 0.85);
  }

  update(dt, targetX, targetY, combo) {
    // Smooth elastic spring follow slightly trailing behind cursor
    const dx = targetX - this.x;
    const dy = targetY - this.y;
    const followSpeed = 9.5;
    this.vx = dx * followSpeed;
    this.vy = dy * followSpeed;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Smoothly turn character toward horizontal movement direction
    if (this.vx > 85) this.facing = 1;
    else if (this.vx < -85) this.facing = -1;
    this.facingScale += (this.facing - this.facingScale) * Math.min(1, dt * 9);

    // Myon phantom gently trails fallback vector Youmu
    this.myonX += (this.x - 36 - this.myonX) * Math.min(1, dt * 5.2);
    this.myonY += (this.y - 16 - this.myonY) * Math.min(1, dt * 5.2);

    if (this.happyTimer > 0) {
      this.happyTimer = Math.max(0, this.happyTimer - dt);
      this.spinAngle += dt * 10.5;
    } else if (combo >= 35) {
      this.spinAngle = Math.sin(performance.now() * 0.008) * 0.14;
    } else {
      const targetTilt = Math.max(-0.24, Math.min(0.24, this.vx * 0.00048));
      this.spinAngle += (targetTilt - this.spinAngle) * Math.min(1, dt * 8);
    }
  }

  render(ctx, charId, time, combo, spellActive) {
    const bob = Math.sin(time * 3.5) * 5.5;
    const drawX = this.x;
    const drawY = this.y + bob;

    const entry = this.sprites.get(charId);
    const useSprite = Boolean(entry && entry.loaded && !entry.failed);

    if (!useSprite && charId === 'youmu') {
      this.drawMyon(ctx, this.myonX, this.myonY + Math.sin(time * 4.2 + 1) * 4, time);
    }

    ctx.save();
    ctx.translate(drawX, drawY);

    // Luminous character-colored spiritual halo underneath chibi
    const auraColor =
      charId === 'reimu' ? 'rgba(255, 93, 122, 0.34)'
        : charId === 'marisa' ? 'rgba(255, 209, 102, 0.34)'
          : charId === 'youmu' ? 'rgba(111, 255, 233, 0.34)'
            : 'rgba(255, 71, 126, 0.34)';
    const auraR = spellActive ? 68 : useSprite ? 56 : 36;
    const aura = ctx.createRadialGradient(0, 0, 6, 0, 0, auraR);
    aura.addColorStop(0, auraColor);
    aura.addColorStop(0.6, auraColor.replace('0.34', '0.12'));
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.fill();

    if (useSprite) {
      // Subtle celebratory squash-and-stretch breathing & high-combo excitement
      const joyBounce = this.happyTimer > 0
        ? 1 + Math.sin(this.happyTimer * Math.PI * 3) * 0.12
        : spellActive
          ? 1.09 + Math.sin(time * 10) * 0.04
          : 1 + Math.sin(time * 3.5) * 0.02;

      const baseSize = charId === 'flandre' ? 116 : 104;
      const size = baseSize * joyBounce;
      ctx.rotate(this.happyTimer > 0 ? this.spinAngle : this.spinAngle);

      // Gentle directional mirror with safe minimum width during flip transition
      const flipX = Math.abs(this.facingScale) < 0.08
        ? (this.facingScale >= 0 ? 0.08 : -0.08)
        : this.facingScale;
      ctx.scale(flipX, 1);

      // Soft warm rim glow so the anime chibi pops crisply over dense neon danmaku
      ctx.shadowColor = auraColor;
      ctx.shadowBlur = spellActive ? 22 : 12;
      ctx.drawImage(entry.img, -size / 2, -size / 2, size, size);
      ctx.shadowBlur = 0;

      // Tiny orbiting joy sparkles during high combo or Spell Card
      if (combo >= 20 || spellActive || this.happyTimer > 0) {
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 3; i++) {
          const a = time * 3.8 + (i * Math.PI * 2) / 3;
          const sx = Math.cos(a) * 44;
          const sy = Math.sin(a) * 34;
          ctx.fillStyle = 'rgba(255, 245, 200, 0.85)';
          ctx.beginPath();
          ctx.arc(sx, sy, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      ctx.rotate(this.spinAngle);
      const excited = combo >= 20 || this.happyTimer > 0 || spellActive;
      if (charId === 'reimu') this.drawReimu(ctx, time, excited);
      else if (charId === 'marisa') this.drawMarisa(ctx, time, excited);
      else if (charId === 'youmu') this.drawYoumu(ctx, time, excited);
      else if (charId === 'flandre') this.drawFlandre(ctx, time, excited);
    }

    ctx.restore();
  }

  drawFace(ctx, eyeColor, excited) {
    ctx.fillStyle = '#ffece1';
    ctx.beginPath();
    ctx.arc(0, -6, 12.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 138, 165, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-6.5, -2.5, 2.8, 1.6, 0, 0, Math.PI * 2);
    ctx.ellipse(6.5, -2.5, 2.8, 1.6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (excited) {
      ctx.strokeStyle = eyeColor;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (const ex of [-4.5, 4.5]) {
        ctx.beginPath();
        ctx.arc(ex, -5.5, 2.6, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
      ctx.fillStyle = '#ff7b9c';
      ctx.beginPath();
      ctx.arc(0, -1.8, 2.1, 0, Math.PI);
      ctx.fill();
    } else {
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.ellipse(-4.5, -5.5, 2.1, 2.7, 0, 0, Math.PI * 2);
      ctx.ellipse(4.5, -5.5, 2.1, 2.7, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-5.1, -6.5, 0.9, 0, Math.PI * 2);
      ctx.arc(3.9, -6.5, 0.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#9c5a6a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, -2.2, 2, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  }

  drawReimu(ctx, time, excited) {
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.ellipse(-13, -15, 11, 5.5, -0.45, 0, Math.PI * 2);
    ctx.ellipse(13, -15, 11, 5.5, 0.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(-13, 21);
    ctx.lineTo(13, 21);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#2d1b2e';
    ctx.beginPath();
    ctx.arc(0, -7, 13.5, 0, Math.PI * 2);
    ctx.fill();
    this.drawFace(ctx, '#8b2635', excited);
  }

  drawMarisa(ctx, time, excited) {
    ctx.fillStyle = '#1d1e2c';
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(-14, 20);
    ctx.lineTo(14, 20);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(0, -6.5, 13.5, 0, Math.PI * 2);
    ctx.fill();
    this.drawFace(ctx, '#b07d1a', excited);
  }

  drawYoumu(ctx, time, excited) {
    ctx.fillStyle = '#1b6b63';
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(-13, 21);
    ctx.lineTo(13, 21);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#dceef2';
    ctx.beginPath();
    ctx.arc(0, -6.5, 13.6, 0, Math.PI * 2);
    ctx.fill();
    this.drawFace(ctx, '#2a7f76', excited);
  }

  drawMyon(ctx, x, y, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#f4fffd';
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-6, 4);
    ctx.quadraticCurveTo(-15, 11 + Math.sin(time * 6) * 3, -18, 2);
    ctx.quadraticCurveTo(-11, -3, -4, -4);
    ctx.fill();
    ctx.restore();
  }

  drawFlandre(ctx, time, excited) {
    const wingColors = ['#4cc9f0', '#4361ee', '#b5179e', '#ff477e', '#ff9f1c', '#ffd166', '#80ed99'];
    const flutter = Math.sin(time * 4.5) * 0.08;
    ctx.save();
    ctx.scale(1.32, 1.32);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.rotate(side * (0.15 + flutter));
      ctx.strokeStyle = '#2b1b28';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(side * 4, 2);
      ctx.lineTo(side * 30, -8);
      ctx.stroke();

      for (let i = 0; i < 4; i++) {
        const cx = side * (11 + i * 6);
        const cy = -1 - i * 2.2;
        const c = wingColors[(i + (side > 0 ? 3 : 0)) % wingColors.length];
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(cx, cy + 1);
        ctx.lineTo(cx + side * 3, cy + 7);
        ctx.lineTo(cx, cy + 12);
        ctx.lineTo(cx - side * 3, cy + 7);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.fillStyle = '#d90429';
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(-14, 21);
    ctx.lineTo(14, 21);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff0f3';
    ctx.fillRect(-6, 5, 12, 6);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(0, 8, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.arc(0, -6.5, 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-14, 0, 4.5, 8.5, 0.35, 0, Math.PI * 2);
    ctx.fill();

    this.drawFace(ctx, '#c9184a', excited);

    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.arc(0, -8.5, 13, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();

    ctx.fillStyle = '#fff5f8';
    ctx.beginPath();
    ctx.ellipse(0, -17.5, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef233c';
    ctx.fillRect(-10, -16, 20, 2.6);
    ctx.restore();
  }
}
