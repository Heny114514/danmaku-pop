import { BULLET_TYPES } from '../config/gameData.js';

/**
 * Generates mesmerizing, hypnotic, non-threatening Touhou-style kaleidoscopic
 * bullet fountains that morph smoothly and breathe with the BGM beat.
 */
export class DanmakuDirector {
  constructor() {
    this.patternIndex = 0;
    this.patternTimer = 0;
    this.emitTimer = 0;
    this.angle = 0;
    this.patterns = [
      'sakura_vortex',
      'flower_mandala',
      'yinyang_twin',
      'star_pendulum',
      'snowflake_bloom',
      'moon_ripples',
    ];
  }

  getCurrentPatternLabel() {
    const labels = {
      sakura_vortex: '樱花螺旋万华镜',
      flower_mandala: '花瓣绽放曼陀罗',
      yinyang_twin: '双生阴阳玫瑰阵',
      star_pendulum: '星屑钟摆银河波',
      snowflake_bloom: '绯红雪花结晶阵',
      moon_ripples: '竹月琉璃涟漪环',
    };
    return labels[this.patterns[this.patternIndex]] || '幻想弹幕阵';
  }

  update(dt, width, height, stageConfig, spawnBullet, bulletCount, beatJustHit) {
    this.patternTimer += dt;
    this.emitTimer += dt;
    this.angle += dt * 0.95;

    // Cycle to a fresh kaleidoscopic formation every ~14 seconds
    if (this.patternTimer > 14) {
      this.patternTimer = 0;
      this.patternIndex = (this.patternIndex + 1) % this.patterns.length;
    }

    // Keep density rich and satisfying like bubble wrap, without lagging
    const maxBullets = 340;
    if (bulletCount >= maxBullets) return;

    const pattern = this.patterns[this.patternIndex];
    const preferred = stageConfig.preferredBullets || ['sakura', 'star', 'butterfly', 'ice'];
    const cx = width * 0.5;
    const cy = height * 0.44;

    if (pattern === 'sakura_vortex' && this.emitTimer >= 0.24) {
      this.emitTimer = 0;
      const arms = 6;
      const typeId = preferred[0];
      const colors = BULLET_TYPES[typeId].colors;
      for (let i = 0; i < arms; i++) {
        const a = this.angle * 1.15 + (i * Math.PI * 2) / arms;
        const color = colors[i % colors.length];
        spawnBullet({
          x: cx + Math.cos(a) * 18,
          y: cy + Math.sin(a) * 18,
          vx: Math.cos(a) * 78,
          vy: Math.sin(a) * 78,
          angularVel: 0.32 * (i % 2 === 0 ? 1 : -1),
          typeId,
          color,
        });
      }
    } else if (pattern === 'flower_mandala' && this.emitTimer >= 0.52) {
      this.emitTimer = 0;
      const count = 16;
      const typeId = preferred[1] || 'butterfly';
      const colors = BULLET_TYPES[typeId].colors;
      const color = colors[Math.floor(this.patternTimer * 2) % colors.length];
      for (let i = 0; i < count; i++) {
        const a = this.angle * 0.5 + (i * Math.PI * 2) / count;
        const speed = 58 + 34 * Math.sin(i * 3 + this.angle);
        spawnBullet({
          x: cx,
          y: cy,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          angularVel: 0,
          typeId,
          color,
        });
      }
    } else if (pattern === 'yinyang_twin' && this.emitTimer >= 0.26) {
      this.emitTimer = 0;
      const orbitR = Math.min(width, height) * 0.18;
      const ex1 = cx + Math.cos(this.angle * 0.9) * orbitR;
      const ey1 = cy + Math.sin(this.angle * 0.9) * orbitR;
      const ex2 = cx - Math.cos(this.angle * 0.9) * orbitR;
      const ey2 = cy - Math.sin(this.angle * 0.9) * orbitR;

      const t1 = preferred[0] || 'sakura';
      const t2 = preferred[2] || 'yinyang';
      const c1 = BULLET_TYPES[t1].colors[0];
      const c2 = BULLET_TYPES[t2].colors[1 % BULLET_TYPES[t2].colors.length];

      for (let i = 0; i < 4; i++) {
        const a1 = -this.angle * 1.8 + (i * Math.PI) / 2;
        spawnBullet({
          x: ex1,
          y: ey1,
          vx: Math.cos(a1) * 72,
          vy: Math.sin(a1) * 72,
          typeId: t1,
          color: c1,
        });
        const a2 = this.angle * 1.8 + (i * Math.PI) / 2;
        spawnBullet({
          x: ex2,
          y: ey2,
          vx: Math.cos(a2) * 72,
          vy: Math.sin(a2) * 72,
          typeId: t2,
          color: c2,
        });
      }
    } else if (pattern === 'star_pendulum' && this.emitTimer >= 0.22) {
      this.emitTimer = 0;
      const emitters = [
        { x: width * 0.25, y: height * 0.24, dir: 1 },
        { x: width * 0.75, y: height * 0.24, dir: -1 },
      ];
      const typeId = preferred[3] || 'star';
      const colors = BULLET_TYPES[typeId].colors;
      for (const em of emitters) {
        const sweep = Math.PI * 0.5 + Math.sin(this.angle * 1.4) * 0.95 * em.dir;
        for (let k = -1; k <= 1; k++) {
          const a = sweep + k * 0.24;
          spawnBullet({
            x: em.x,
            y: em.y,
            vx: Math.cos(a) * 86,
            vy: Math.sin(a) * 86,
            typeId,
            color: colors[(k + 2 + Math.floor(this.patternTimer)) % colors.length],
          });
        }
      }
    } else if (pattern === 'snowflake_bloom' && this.emitTimer >= 0.45) {
      this.emitTimer = 0;
      const spokes = 6;
      const typeId = 'ice';
      const colors = BULLET_TYPES.ice.colors;
      for (let i = 0; i < spokes; i++) {
        const baseA = this.angle * 0.6 + (i * Math.PI * 2) / spokes;
        for (let layer = 0; layer < 3; layer++) {
          const offset = (layer - 1) * 0.1;
          const spd = 62 + layer * 22;
          spawnBullet({
            x: cx,
            y: cy,
            vx: Math.cos(baseA + offset) * spd,
            vy: Math.sin(baseA + offset) * spd,
            typeId: layer === 1 ? 'ice' : preferred[0],
            color: colors[layer % colors.length],
          });
        }
      }
    } else if (pattern === 'moon_ripples' && this.emitTimer >= 0.48) {
      this.emitTimer = 0;
      const count = 14;
      const typeId = preferred[Math.floor(this.patternTimer / 3) % preferred.length];
      const colors = BULLET_TYPES[typeId].colors;
      const color = colors[Math.floor(this.patternTimer) % colors.length];
      for (let i = 0; i < count; i++) {
        const a = this.angle * 0.4 + (i * Math.PI * 2) / count;
        spawnBullet({
          x: cx + Math.cos(a) * 26,
          y: cy + Math.sin(a) * 26,
          vx: Math.cos(a) * 68,
          vy: Math.sin(a) * 68,
          angularVel: 0.18,
          typeId,
          color,
        });
      }
    }

    // Extra celebratory blossom ring right on strong beats when screen has room
    if (beatJustHit && bulletCount < 190) {
      const bonusType = preferred[Math.floor(Math.random() * preferred.length)];
      const colors = BULLET_TYPES[bonusType].colors;
      const color = colors[Math.floor(Math.random() * colors.length)];
      const n = 10;
      for (let i = 0; i < n; i++) {
        const a = this.angle + (i * Math.PI * 2) / n;
        spawnBullet({
          x: cx,
          y: cy,
          vx: Math.cos(a) * 56,
          vy: Math.sin(a) * 56,
          typeId: bonusType,
          color,
        });
      }
    }
  }
}
