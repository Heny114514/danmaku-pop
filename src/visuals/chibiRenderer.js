/**
 * Renders expressive, lively Q-version floating Touhou characters
 * (Reimu, Marisa, Youmu, Flandre) that gently follow the player's cursor,
 * smile / sparkle / spin happily at high combo, and wave their signature tools.
 */
export class ChibiRenderer {
  constructor() {
    this.x = 400;
    this.y = 320;
    this.vx = 0;
    this.vy = 0;
    this.spinAngle = 0;
    this.happyTimer = 0;
    this.myonX = 360;
    this.myonY = 310;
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

    // Myon phantom gently trails Youmu
    this.myonX += (this.x - 36 - this.myonX) * Math.min(1, dt * 5.2);
    this.myonY += (this.y - 16 - this.myonY) * Math.min(1, dt * 5.2);

    if (this.happyTimer > 0) {
      this.happyTimer = Math.max(0, this.happyTimer - dt);
      this.spinAngle += dt * 11;
    } else if (combo >= 35) {
      // Gentle joyful tilt when vibing at high combo
      this.spinAngle = Math.sin(performance.now() * 0.008) * 0.16;
    } else {
      // Lean smoothly into horizontal movement
      const targetTilt = Math.max(-0.28, Math.min(0.28, this.vx * 0.00055));
      this.spinAngle += (targetTilt - this.spinAngle) * Math.min(1, dt * 8);
    }
  }

  render(ctx, charId, time, combo, spellActive) {
    const bob = Math.sin(time * 3.6) * 5;
    const drawX = this.x;
    const drawY = this.y + bob;

    // Youmu's floating phantom half (Myon)
    if (charId === 'youmu') {
      this.drawMyon(ctx, this.myonX, this.myonY + Math.sin(time * 4.2 + 1) * 4, time);
    }

    ctx.save();
    ctx.translate(drawX, drawY);
    ctx.rotate(this.happyTimer > 0 ? this.spinAngle : this.spinAngle);

    // Subtle luminous spiritual aura underneath chibi
    const auraColor =
      charId === 'reimu' ? 'rgba(255, 93, 122, 0.28)'
        : charId === 'marisa' ? 'rgba(255, 209, 102, 0.28)'
          : charId === 'youmu' ? 'rgba(111, 255, 233, 0.28)'
            : 'rgba(255, 71, 126, 0.30)';
    const auraR = spellActive ? 46 : 32;
    const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, auraR);
    aura.addColorStop(0, auraColor);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.fill();

    const excited = combo >= 20 || this.happyTimer > 0 || spellActive;

    if (charId === 'reimu') {
      this.drawReimu(ctx, time, excited);
    } else if (charId === 'marisa') {
      this.drawMarisa(ctx, time, excited);
    } else if (charId === 'youmu') {
      this.drawYoumu(ctx, time, excited);
    } else if (charId === 'flandre') {
      this.drawFlandre(ctx, time, excited);
    }

    ctx.restore();
  }

  drawFace(ctx, eyeColor, excited) {
    // Cute round chibi head
    ctx.fillStyle = '#ffece1';
    ctx.beginPath();
    ctx.arc(0, -6, 12.5, 0, Math.PI * 2);
    ctx.fill();

    // Rosy cheeks
    ctx.fillStyle = 'rgba(255, 138, 165, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-6.5, -2.5, 2.8, 1.6, 0, 0, Math.PI * 2);
    ctx.ellipse(6.5, -2.5, 2.8, 1.6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (excited) {
      // Joyful sparkling (^ ^) eyes!
      ctx.strokeStyle = eyeColor;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (const ex of [-4.5, 4.5]) {
        ctx.beginPath();
        ctx.arc(ex, -5.5, 2.6, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
      // Happy little smile
      ctx.fillStyle = '#ff7b9c';
      ctx.beginPath();
      ctx.arc(0, -1.8, 2.1, 0, Math.PI);
      ctx.fill();
    } else {
      // Big gentle anime eyes
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.ellipse(-4.5, -5.5, 2.1, 2.7, 0, 0, Math.PI * 2);
      ctx.ellipse(4.5, -5.5, 2.1, 2.7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Eye highlights
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-5.1, -6.5, 0.9, 0, Math.PI * 2);
      ctx.arc(3.9, -6.5, 0.9, 0, Math.PI * 2);
      ctx.fill();

      // Calm smile
      ctx.strokeStyle = '#9c5a6a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, -2.2, 2, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  }

  drawReimu(ctx, time, excited) {
    // Iconic oversized crimson shrine ribbon behind head
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.ellipse(-13, -15, 11, 5.5, -0.45, 0, Math.PI * 2);
    ctx.ellipse(13, -15, 11, 5.5, 0.45, 0, Math.PI * 2);
    ctx.fill();
    // Trailing ribbon tails
    const sway = Math.sin(time * 6) * 2.5;
    ctx.beginPath();
    ctx.moveTo(-8, -11);
    ctx.lineTo(-17 + sway, 4);
    ctx.lineTo(-10 + sway, 5);
    ctx.closePath();
    ctx.moveTo(8, -11);
    ctx.lineTo(17 + sway, 4);
    ctx.lineTo(10 + sway, 5);
    ctx.closePath();
    ctx.fill();

    // Red-white miko dress
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(-13, 21);
    ctx.lineTo(13, 21);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fff8fa';
    ctx.fillRect(-7, 5, 14, 7);
    // Yellow bow accent
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(0, 8, 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Hair back
    ctx.fillStyle = '#2d1b2e';
    ctx.beginPath();
    ctx.arc(0, -7, 13.5, 0, Math.PI * 2);
    ctx.fill();

    this.drawFace(ctx, '#8b2635', excited);

    // Front bangs & side locks with white hair tubes
    ctx.fillStyle = '#2d1b2e';
    ctx.beginPath();
    ctx.arc(0, -8.5, 13, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    ctx.fillRect(-13, -7, 4, 14);
    ctx.fillRect(9, -7, 4, 14);
    ctx.fillStyle = '#fff5f7';
    ctx.fillRect(-13.2, 3, 4.4, 3.2);
    ctx.fillRect(8.8, 3, 4.4, 3.2);

    // Gohei purification wand waving gently on right side
    const wave = Math.sin(time * 7) * 0.25;
    ctx.save();
    ctx.translate(14, 6);
    ctx.rotate(0.35 + wave);
    ctx.strokeStyle = '#d4a373';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(0, -14);
    ctx.stroke();
    // Zigzag paper shide
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(6, -9);
    ctx.lineTo(2, -5);
    ctx.lineTo(7, -1);
    ctx.moveTo(0, -12);
    ctx.lineTo(-5, -8);
    ctx.lineTo(-2, -4);
    ctx.stroke();
    ctx.restore();
  }

  drawMarisa(ctx, time, excited) {
    // Little broomstick under Marisa
    ctx.save();
    ctx.rotate(-0.18 + Math.sin(time * 5) * 0.06);
    ctx.strokeStyle = '#c68b59';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-22, 16);
    ctx.lineTo(22, 12);
    ctx.stroke();
    // Broom bristles
    ctx.fillStyle = '#e9c46a';
    ctx.beginPath();
    ctx.moveTo(-18, 16);
    ctx.lineTo(-28, 11);
    ctx.lineTo(-26, 22);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Black & white witch apron dress
    ctx.fillStyle = '#1d1e2c';
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(-14, 20);
    ctx.lineTo(14, 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.lineTo(-7, 20);
    ctx.lineTo(7, 20);
    ctx.closePath();
    ctx.fill();

    // Blonde hair back + side braid
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(0, -6.5, 13.5, 0, Math.PI * 2);
    ctx.fill();

    this.drawFace(ctx, '#b07d1a', excited);

    // Blonde bangs
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(0, -8.5, 13, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();

    // Iconic big black witch hat with white ribbon!
    ctx.fillStyle = '#1c1b29';
    ctx.beginPath();
    ctx.ellipse(0, -16, 20, 5.5, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-12, -16);
    ctx.quadraticCurveTo(-2, -36, 10, -34);
    ctx.lineTo(12, -16);
    ctx.closePath();
    ctx.fill();
    // White hat bow
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-6, -18, 5, 2.6, -0.25, 0, Math.PI * 2);
    ctx.ellipse(3, -18, 5, 2.6, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Sparkling Mini-Hakkero orb floating near hand
    const glow = ctx.createRadialGradient(16, 4, 1, 16, 4, 9);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.5, '#72efdd');
    glow.addColorStop(1, 'rgba(114,239,221,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(16, 4, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  drawYoumu(ctx, time, excited) {
    // Deep teal hakama dress + white vest
    ctx.fillStyle = '#1b6b63';
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(-13, 21);
    ctx.lineTo(13, 21);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#eef8f6';
    ctx.fillRect(-7, 4, 14, 7);
    ctx.fillStyle = '#16262e';
    ctx.beginPath();
    ctx.arc(0, 8, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Silver-white bob hair
    ctx.fillStyle = '#dceef2';
    ctx.beginPath();
    ctx.arc(0, -6.5, 13.6, 0, Math.PI * 2);
    ctx.fill();

    this.drawFace(ctx, '#2a7f76', excited);

    // Silver bangs + cute black hairband ribbon
    ctx.fillStyle = '#e6f4f7';
    ctx.beginPath();
    ctx.arc(0, -8.5, 13, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();

    ctx.fillStyle = '#1e272e';
    ctx.beginPath();
    ctx.ellipse(9, -16, 6.5, 3.4, 0.45, 0, Math.PI * 2);
    ctx.ellipse(2, -18, 5.5, 3, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Roukanken katana shimmering gently at side
    ctx.save();
    ctx.translate(14, 6);
    ctx.rotate(-0.45 + Math.sin(time * 5) * 0.12);
    ctx.strokeStyle = '#e0fbfc';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-4, 10);
    ctx.lineTo(8, -15);
    ctx.stroke();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-3, 5);
    ctx.lineTo(3, 8);
    ctx.stroke();
    ctx.restore();
  }

  drawMyon(ctx, x, y, time) {
    ctx.save();
    ctx.translate(x, y);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 20);
    glow.addColorStop(0, 'rgba(240, 255, 252, 0.92)');
    glow.addColorStop(0.55, 'rgba(130, 255, 235, 0.38)');
    glow.addColorStop(1, 'rgba(130, 255, 235, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();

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
    // Iconic 7-crystal rainbow wings behind Flandre!
    const wingColors = ['#4cc9f0', '#4361ee', '#b5179e', '#ff477e', '#ff9f1c', '#ffd166', '#80ed99'];
    const flutter = Math.sin(time * 4.5) * 0.08;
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

    // Crimson vampire dress with yellow ribbon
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

    // Blonde hair + side ponytail
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.arc(0, -6.5, 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-14, 0, 4.5, 8.5, 0.35, 0, Math.PI * 2);
    ctx.fill();

    this.drawFace(ctx, '#c9184a', excited);

    // Blonde bangs
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.arc(0, -8.5, 13, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();

    // White mob cap with red ribbon
    ctx.fillStyle = '#fff5f8';
    ctx.beginPath();
    ctx.ellipse(0, -17.5, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef233c';
    ctx.fillRect(-10, -16, 20, 2.6);
  }
}
