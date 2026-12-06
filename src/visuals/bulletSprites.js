import { BULLET_TYPES } from '../config/gameData.js';

/**
 * Pre-bakes luminous stained-glass / crystal Touhou bullets onto offscreen canvases
 * so rendering 500+ glowing intricate bullets stays locked at silky 60fps.
 */
export class BulletSpriteAtlas {
  constructor() {
    this.cache = new Map();
    this.prebakeAll();
  }

  prebakeAll() {
    for (const type of Object.values(BULLET_TYPES)) {
      for (const color of type.colors) {
        this.getSprite(type.id, color, false);
        this.getSprite(type.id, color, true);
      }
    }
  }

  getSprite(typeId, color, frozen = false) {
    const key = `${typeId}|${color}|${frozen ? 'F' : 'N'}`;
    if (this.cache.has(key)) return this.cache.get(key);

    const sprite = this.bakeSprite(typeId, color, frozen);
    this.cache.set(key, sprite);
    return sprite;
  }

  bakeSprite(typeId, color, frozen) {
    const size = 76;
    const half = size / 2;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const baseColor = frozen ? '#b8f2ff' : color;

    // 1. Soft outer bloom halo
    const halo = ctx.createRadialGradient(half, half, 4, half, half, half - 2);
    halo.addColorStop(0, this.withAlpha(baseColor, 0.72));
    halo.addColorStop(0.42, this.withAlpha(baseColor, 0.28));
    halo.addColorStop(0.76, this.withAlpha(baseColor, 0.08));
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(half, half, half - 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(half, half);

    switch (typeId) {
      case 'sakura':
        this.drawSakura(ctx, baseColor);
        break;
      case 'star':
        this.drawStar(ctx, baseColor);
        break;
      case 'butterfly':
        this.drawButterfly(ctx, baseColor);
        break;
      case 'ice':
        this.drawIce(ctx, baseColor);
        break;
      case 'rice':
        this.drawRice(ctx, baseColor);
        break;
      case 'yinyang':
        this.drawYinYang(ctx, baseColor);
        break;
      default:
        this.drawRice(ctx, baseColor);
    }

    if (frozen) {
      // Delicate frost rim around frozen bullets
      ctx.strokeStyle = 'rgba(235, 252, 255, 0.92)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const r = 17;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    }

    ctx.restore();
    return canvas;
  }

  drawSakura(ctx, color) {
    // Heart-notched sakura petal facing +X
    ctx.beginPath();
    ctx.moveTo(-15, 0);
    ctx.bezierCurveTo(-12, -13, 6, -15, 16, -4);
    ctx.lineTo(10, 0);
    ctx.lineTo(16, 4);
    ctx.bezierCurveTo(6, 15, -12, 13, -15, 0);
    ctx.closePath();

    const grad = ctx.createLinearGradient(-15, -10, 15, 10);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.35, this.withAlpha(color, 0.92));
    grad.addColorStop(1, this.withAlpha(color, 0.65));
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Inner petal vein shimmer
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.quadraticCurveTo(0, -3, 7, -1);
    ctx.moveTo(-9, 0);
    ctx.quadraticCurveTo(0, 3, 7, 1);
    ctx.stroke();

    // Specular drop
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.ellipse(-4, -4, 4, 2, -0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  drawStar(ctx, color) {
    const spikes = 5;
    const outerR = 16;
    const innerR = 7.2;

    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();

    const grad = ctx.createRadialGradient(-2, -3, 1, 0, 0, outerR);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.45, color);
    grad.addColorStop(1, this.withAlpha(color, 0.7));
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Inner crystal facet star
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  drawButterfly(ctx, color) {
    // Upper and lower stained-glass wings facing +X
    const wingGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
    wingGrad.addColorStop(0, '#ffffff');
    wingGrad.addColorStop(0.38, this.withAlpha(color, 0.92));
    wingGrad.addColorStop(1, this.withAlpha(color, 0.55));

    ctx.fillStyle = wingGrad;
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.lineWidth = 1.3;

    // Left & right symmetric upper wings (oriented along +X flight direction)
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.bezierCurveTo(10, dir * 5, 16, dir * 16, 4, dir * 17);
      ctx.bezierCurveTo(-4, dir * 17, -6, dir * 8, -2, dir * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Lower wing
      ctx.beginPath();
      ctx.moveTo(-1, dir * 2);
      ctx.bezierCurveTo(-6, dir * 12, -16, dir * 13, -15, dir * 5);
      ctx.bezierCurveTo(-14, dir * 1, -6, dir * 1, -2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Decorative wing eye-spot
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.arc(4, dir * 10, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = wingGrad;
    }

    // Glowing slender body
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 2.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawIce(ctx, color) {
    // Faceted crystal hexagon + snowflake filigree
    const r = 15;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();

    const grad = ctx.createLinearGradient(-r, -r, r, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.5, this.withAlpha(color, 0.85));
    grad.addColorStop(1, 'rgba(130, 210, 255, 0.65)');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Inner snowflake spokes
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 11, Math.sin(a) * 11);
      ctx.stroke();
    }

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  drawRice(ctx, color) {
    // Luminous glass rice / kunai teardrop bullet facing +X
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.bezierCurveTo(9, -8.5, -9, -8.5, -14, 0);
    ctx.bezierCurveTo(-9, 8.5, 9, 8.5, 15, 0);
    ctx.closePath();

    const grad = ctx.createRadialGradient(2, -2, 1, 0, 0, 15);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.45, color);
    grad.addColorStop(1, this.withAlpha(color, 0.72));
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Specular highlight
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.beginPath();
    ctx.ellipse(2, -2.6, 5.2, 1.8, -0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  drawYinYang(ctx, color) {
    const r = 15;
    // Outer crystal sphere
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();

    // Bright half
    ctx.fillStyle = 'rgba(255, 250, 252, 0.96)';
    ctx.fillRect(-r, -r, r * 2, r * 2);

    // Colored half (S-curve)
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
    ctx.arc(0, r / 2, r / 2, Math.PI / 2, -Math.PI / 2, true);
    ctx.arc(0, -r / 2, r / 2, Math.PI / 2, -Math.PI / 2, false);
    ctx.closePath();
    ctx.fill();

    // Inner dots
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, -r / 2, 2.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, r / 2, 2.7, 0, Math.PI * 2);
    ctx.fill();

    // Glass dome reflection
    const glass = ctx.createRadialGradient(-5, -6, 1, 0, 0, r);
    glass.addColorStop(0, 'rgba(255,255,255,0.55)');
    glass.addColorStop(0.55, 'rgba(255,255,255,0)');
    glass.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = glass;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.restore();

    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  withAlpha(hex, alpha) {
    const clean = hex.replace('#', '');
    const n = parseInt(clean, 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
}
