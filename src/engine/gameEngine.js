import { BULLET_TYPES, CHARACTERS, COMPANIONS, STAGES } from '../config/gameData.js';
import { BulletSpriteAtlas } from '../visuals/bulletSprites.js';
import { StageRenderer } from '../visuals/stageRenderer.js';
import { ChibiRenderer } from '../visuals/chibiRenderer.js';
import { FxRenderer } from '../visuals/fxRenderer.js';
import { DanmakuDirector } from './danmakuPatterns.js';
import { CompanionManager } from './companions.js';
import { SpellCardController } from './spellCards.js';

const SAVE_KEY = 'danmaku_pop_save_v1';

/**
 * Core 60fps simulation engine for 《幻想碎弹录 ～ Danmaku Pop!》
 */
export class GameEngine {
  constructor(canvas, audio, uiCallbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = audio;
    this.uiCallbacks = uiCallbacks;

    this.atlas = new BulletSpriteAtlas();
    this.stageRenderer = new StageRenderer();
    this.chibi = new ChibiRenderer(() => {
      if (this.uiCallbacks?.onStateChange) this.uiCallbacks.onStateChange();
    });
    this.fx = new FxRenderer();
    this.director = new DanmakuDirector();
    this.companions = new CompanionManager();
    this.spell = new SpellCardController();

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.bullets = [];
    this.chainQueue = [];

    this.time = 0;
    this.lastFrame = 0;
    this.running = false;
    this.beatTimer = 0;
    this.beatPulse = 0;

    // Player pointer state
    this.pointerX = this.width * 0.5;
    this.pointerY = this.height * 0.62;
    this.prevPointerX = this.pointerX;
    this.prevPointerY = this.pointerY;
    this.lastMouseX = this.pointerX;
    this.lastMouseY = this.pointerY;
    this.hasMousePos = false;
    this.pointerActive = false;
    this.idlePauseTimer = 0;
    this.isIdleWandering = false;
    this.hasInteracted = false;

    // Gameplay & progression state
    this.state = this.loadState();
    this.combo = 0;
    this.comboTimer = 0;
    this.spellCharge = 55; // Start half-charged so first Spell Bomb arrives fast!
    this.spellMax = 100;

    this.stageRenderer.setStage(this.state.currentStage);
    this.companions.setActive(this.state.activeCompanions);

    this.handleResize();
    this.bindEvents();
    this.seedInitialBloom();
  }

  loadState() {
    const defaults = {
      power: 0,
      totalPopped: 0,
      maxCombo: 0,
      currentChar: 'reimu',
      currentStage: 'shrine',
      unlockedChars: ['reimu'],
      unlockedStages: ['shrine'],
      unlockedCompanions: [],
      activeCompanions: [],
      autoSpell: false,
      showCutIn: true,
      zenMode: false,
    };
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return { ...defaults, ...parsed };
    } catch {
      return defaults;
    }
  }

  saveState() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore storage quota errors
    }
  }

  seedInitialBloom() {
    // Immediately populate a gorgeous welcoming ring of crystal bullets on launch
    const cx = this.width * 0.5;
    const cy = this.height * 0.44;
    const types = ['sakura', 'star', 'butterfly', 'ice'];
    for (let ring = 0; ring < 3; ring++) {
      const count = 14 + ring * 6;
      const dist = 70 + ring * 68;
      const typeId = types[ring % types.length];
      const colors = BULLET_TYPES[typeId].colors;
      for (let i = 0; i < count; i++) {
        const a = (i * Math.PI * 2) / count + ring * 0.25;
        this.spawnBullet({
          x: cx + Math.cos(a) * dist,
          y: cy + Math.sin(a) * dist,
          vx: Math.cos(a) * (42 + ring * 12),
          vy: Math.sin(a) * (42 + ring * 12),
          angularVel: ring % 2 === 0 ? 0.14 : -0.14,
          typeId,
          color: colors[i % colors.length],
        });
      }
    }
  }

  getCharacterConfig(id = this.state.currentChar) {
    return CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
  }

  getStageConfig(id = this.state.currentStage) {
    return STAGES.find((s) => s.id === id) || STAGES[0];
  }

  handleResize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  bindEvents() {
    window.addEventListener('resize', () => this.handleResize());

    this.canvas.addEventListener('pointermove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      this.lastMouseX = mx;
      this.lastMouseY = my;
      this.hasMousePos = true;

      if (!this.hasInteracted) {
        this.hasInteracted = true;
        this.audio.unlockAndStart(this.getStageConfig());
        this.uiCallbacks.onFirstInteraction();
      }

      // In Auto/Zen idle mode, disable mouse following completely
      if (this.state.autoSpell) {
        return;
      }

      const wasWandering = this.isIdleWandering;
      this.prevPointerX = wasWandering ? mx : this.pointerX;
      this.prevPointerY = wasWandering ? my : this.pointerY;
      this.pointerX = mx;
      this.pointerY = my;
      this.pointerActive = true;
      this.idlePauseTimer = 0;
      this.isIdleWandering = false;

      const char = this.getCharacterConfig();
      this.fx.addCursorPoint(this.pointerX, this.pointerY, char.trailColors);
      this.swipePopSegment(this.prevPointerX, this.prevPointerY, this.pointerX, this.pointerY, char.swipeRadius);
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      this.lastMouseX = mx;
      this.lastMouseY = my;
      this.hasMousePos = true;

      if (!this.hasInteracted) {
        this.hasInteracted = true;
        this.audio.unlockAndStart(this.getStageConfig());
        this.uiCallbacks.onFirstInteraction();
      } else {
        this.audio.unlockAndStart(this.getStageConfig());
      }

      if (e.button === 2) {
        this.tryCastSpell();
        return;
      }

      // When NOT in auto-cruise mode, a single left-click fully exits idle wandering
      // and locks the chibi back into pointer-follow mode at the clicked position.
      if (!this.state.autoSpell) {
        this.prevPointerX = mx;
        this.prevPointerY = my;
        this.pointerX = mx;
        this.pointerY = my;
        this.pointerActive = true;
        this.idlePauseTimer = 0;
        this.isIdleWandering = false;
      }

      // Left-click / tap emits a soothing ripple triggering domino chain explosions!
      this.triggerRipple(mx, my);
    });

    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        this.tryCastSpell();
      } else if (e.key === '1') {
        this.selectCharacter('reimu');
      } else if (e.key === '2') {
        this.selectCharacter('marisa');
      } else if (e.key === '3') {
        this.selectCharacter('youmu');
      } else if (e.key === '4') {
        this.selectCharacter('flandre');
      } else if (e.key.toLowerCase() === 'z') {
        this.toggleZenMode();
      }
    });
  }

  spawnBullet(cfg) {
    const type = BULLET_TYPES[cfg.typeId] || BULLET_TYPES.sakura;
    this.bullets.push({
      x: cfg.x,
      y: cfg.y,
      vx: cfg.vx || 0,
      vy: cfg.vy || 0,
      angularVel: cfg.angularVel || 0,
      typeId: type.id,
      color: cfg.color || type.colors[0],
      radius: type.radius,
      rot: Math.atan2(cfg.vy || 0, cfg.vx || 1),
      age: 0,
      scale: 0.01,
      frozen: false,
      chainScheduled: false,
      dead: false,
    });
  }

  swipePopSegment(x0, y0, x1, y1, radius) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const lenSq = dx * dx + dy * dy;

    for (const b of this.bullets) {
      if (b.dead) continue;
      let t = 0;
      if (lenSq > 0.001) {
        t = Math.max(0, Math.min(1, ((b.x - x0) * dx + (b.y - y0) * dy) / lenSq));
      }
      const px = x0 + t * dx;
      const py = y0 + t * dy;
      const dist = Math.hypot(b.x - px, b.y - py);
      if (dist <= radius + b.radius) {
        this.popBullet(b, 'swipe', false);
      }
    }
  }

  triggerRipple(x, y) {
    const char = this.getCharacterConfig();
    const r = char.rippleRadius;

    this.fx.spawnShockwave(x, y, r, char.accent, 3.2, 0.48);
    this.fx.spawnShockwave(x, y, r * 0.65, '#ffffff', 1.6, 0.36);
    this.audio.playRipple();

    // Find bullets inside ripple and schedule staggered domino chain explosions!
    let hitAny = false;
    for (const b of this.bullets) {
      if (b.dead || b.chainScheduled) continue;
      const d = Math.hypot(b.x - x, b.y - y);
      if (d <= r) {
        hitAny = true;
        this.scheduleChainPop(b, (d / r) * 0.14, 0);
      }
    }

    if (hitAny) {
      this.fx.triggerShake(2.2);
    }
  }

  scheduleChainPop(bullet, delay, depth) {
    if (bullet.dead || bullet.chainScheduled) return;
    bullet.chainScheduled = true;
    this.chainQueue.push({
      bullet,
      timer: delay,
      depth,
    });
  }

  popBullet(bullet, source = 'swipe', silentThrottle = false) {
    if (bullet.dead) return;
    bullet.dead = true;

    const type = BULLET_TYPES[bullet.typeId] || BULLET_TYPES.sakura;
    const style =
      source === 'spell_reimu' ? 'ofuda'
        : source === 'spell_youmu' ? 'petal'
          : source === 'spell_flandre' || bullet.frozen ? 'shard'
            : type.particleStyle;

    const particleCount = source.startsWith('spell_') ? 6 : 9;
    this.fx.spawnShatter(bullet.x, bullet.y, bullet.frozen ? '#ade8f4' : bullet.color, style, particleCount);

    // Spawn magnetic golden Power orb carrying both P value and spell recharge value
    const bonusP = bullet.frozen ? type.pValue + 1 : type.pValue;
    const spellGain = source.startsWith('spell_') ? 0 : (source === 'chain' ? 1.8 : 1.35);
    this.fx.spawnPowerOrb(bullet.x, bullet.y, bonusP, spellGain);

    // Update combo (spell gauge now charges when orbs are absorbed by the chibi!)
    this.combo++;
    this.comboTimer = 2.4;
    this.state.totalPopped++;
    if (this.combo > this.state.maxCombo) this.state.maxCombo = this.combo;

    if (this.combo > 0 && this.combo % 40 === 0) {
      this.chibi.triggerJoySpin();
      this.fx.spawnFloatingText(bullet.x, bullet.y - 12, `${this.combo} 连锁!`, '#ffe599', 18);
    }

    // Play quantized ASMR chime (lightly throttled during full-screen Spell Bombs)
    if (!silentThrottle || Math.random() < 0.28) {
      this.audio.playPop(bullet.frozen ? 'crystal' : type.soundTimbre, this.combo);
    }

    // Frozen bullets always trigger an icy mini-chain!
    if (bullet.frozen && source !== 'spell_youmu' && source !== 'spell_flandre') {
      this.propagateDomino(bullet, 1, 130);
    }
  }

  propagateDomino(originBullet, depth, customRadius = null) {
    if (depth > 5) return;
    const chainRadius = customRadius || (originBullet.frozen ? 130 : 92);
    let chained = 0;

    for (const b of this.bullets) {
      if (b.dead || b.chainScheduled) continue;
      const sameColor = b.color === originBullet.color || b.typeId === originBullet.typeId;
      const d = Math.hypot(b.x - originBullet.x, b.y - originBullet.y);
      const effectiveR = sameColor ? chainRadius : chainRadius * 0.65;
      if (d <= effectiveR) {
        this.scheduleChainPop(b, 0.045 + Math.random() * 0.035, depth + 1);
        chained++;
        if (chained >= 5) break;
      }
    }
  }

  tryCastSpell() {
    if (this.spell.isActive()) return false;
    if (this.spellCharge < this.spellMax) return false;

    const char = this.getCharacterConfig();
    this.spellCharge = 0;
    this.chibi.triggerJoySpin();
    const castAimX = this.state.autoSpell ? this.width * 0.5 : this.pointerX;
    const castAimY = this.state.autoSpell ? this.height * 0.44 : this.pointerY;
    this.spell.cast(
      char.id,
      this.chibi.x,
      this.chibi.y,
      castAimX,
      castAimY,
      this.width,
      this.height,
      this.fx,
      this.audio
    );

    if (this.state.showCutIn) {
      this.uiCallbacks.onSpellCutIn(char);
    }
    this.uiCallbacks.onStateChange();
    return true;
  }

  selectCharacter(charId) {
    if (!this.state.unlockedChars.includes(charId)) return false;
    this.state.currentChar = charId;
    this.chibi.triggerJoySpin();
    this.saveState();
    this.uiCallbacks.onStateChange();
    return true;
  }

  unlockCharacter(charId) {
    const cfg = CHARACTERS.find((c) => c.id === charId);
    if (!cfg) return false;
    if (this.state.unlockedChars.includes(charId)) {
      return this.selectCharacter(charId);
    }
    if (this.state.power < cfg.cost) return false;
    this.state.power -= cfg.cost;
    this.state.unlockedChars.push(charId);
    this.state.currentChar = charId;
    this.chibi.triggerJoySpin();
    this.audio.playUnlock();
    this.saveState();
    this.uiCallbacks.onStateChange();
    return true;
  }

  selectOrUnlockStage(stageId) {
    const cfg = STAGES.find((s) => s.id === stageId);
    if (!cfg) return false;
    if (!this.state.unlockedStages.includes(stageId)) {
      if (this.state.power < cfg.cost) return false;
      this.state.power -= cfg.cost;
      this.state.unlockedStages.push(stageId);
      this.audio.playUnlock();
    }
    this.state.currentStage = stageId;
    this.stageRenderer.setStage(stageId);
    this.audio.setStageTheme(cfg);
    this.saveState();
    this.uiCallbacks.onStateChange();
    return true;
  }

  toggleOrUnlockCompanion(compId) {
    const cfg = COMPANIONS.find((c) => c.id === compId);
    if (!cfg) return false;

    if (!this.state.unlockedCompanions.includes(compId)) {
      if (this.state.power < cfg.cost) return false;
      this.state.power -= cfg.cost;
      this.state.unlockedCompanions.push(compId);
      this.state.activeCompanions.push(compId);
      this.audio.playUnlock();
    } else {
      const idx = this.state.activeCompanions.indexOf(compId);
      if (idx >= 0) this.state.activeCompanions.splice(idx, 1);
      else this.state.activeCompanions.push(compId);
    }
    this.companions.setActive(this.state.activeCompanions);
    this.saveState();
    this.uiCallbacks.onStateChange();
    return true;
  }

  toggleAutoSpell() {
    this.state.autoSpell = !this.state.autoSpell;
    if (!this.state.autoSpell) {
      this.idlePauseTimer = 0;
      this.isIdleWandering = false;
      if (this.hasMousePos) {
        this.pointerX = this.lastMouseX;
        this.pointerY = this.lastMouseY;
        this.prevPointerX = this.lastMouseX;
        this.prevPointerY = this.lastMouseY;
      }
    }
    this.saveState();
    this.uiCallbacks.onStateChange();
  }

  toggleCutIn() {
    this.state.showCutIn = !this.state.showCutIn;
    this.saveState();
    this.uiCallbacks.onStateChange();
  }

  toggleZenMode() {
    this.state.zenMode = !this.state.zenMode;
    this.saveState();
    this.uiCallbacks.onStateChange();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastFrame = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      const rawDt = Math.min(0.05, (now - this.lastFrame) / 1000);
      this.lastFrame = now;
      this.update(rawDt);
      this.render();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  update(rawDt) {
    const timeScale = this.spell.getTimeScale();
    const simDt = rawDt * timeScale;
    this.time += rawDt;

    const stage = this.getStageConfig();
    const beatInterval = 60 / (stage.bpm || 84);
    this.beatTimer += rawDt;
    let beatJustHit = false;
    if (this.beatTimer >= beatInterval) {
      this.beatTimer -= beatInterval;
      this.beatPulse = 1;
      beatJustHit = true;
    }
    this.beatPulse = Math.max(0, this.beatPulse - rawDt * 2.8);

    // Movement target:
    // 1. In Auto/Zen idle mode (`autoSpell`), completely ignore mouse follow and cruise autonomously.
    // 2. Otherwise, follow the player's pointer; only enter gentle idle wandering after 3.5s without input.
    const prevChibiX = this.chibi.x;
    const prevChibiY = this.chibi.y;
    let spellAimX = this.pointerX;
    let spellAimY = this.pointerY;

    if (this.state.autoSpell) {
      this.isIdleWandering = true;
      const cruiseX = this.width * 0.5 + Math.cos(this.time * 0.72) * Math.min(this.width * 0.28, 250);
      const cruiseY = this.height * 0.48 + Math.sin(this.time * 1.18) * Math.min(this.height * 0.19, 145);
      this.pointerX += (cruiseX - this.pointerX) * Math.min(1, rawDt * 2.6);
      this.pointerY += (cruiseY - this.pointerY) * Math.min(1, rawDt * 2.6);
      spellAimX = this.width * 0.5;
      spellAimY = this.height * 0.44;
    } else {
      this.idlePauseTimer += rawDt;
      if (this.idlePauseTimer > 3.5) {
        this.isIdleWandering = true;
        const driftX = this.width * 0.5 + Math.cos(this.time * 0.65) * Math.min(this.width * 0.24, 210);
        const driftY = this.height * 0.52 + Math.sin(this.time * 1.1) * Math.min(this.height * 0.16, 120);
        this.pointerX += (driftX - this.pointerX) * Math.min(1, rawDt * 1.8);
        this.pointerY += (driftY - this.pointerY) * Math.min(1, rawDt * 1.8);
      }
    }

    // Auto-spell cast when enabled and full
    if (this.state.autoSpell && this.spellCharge >= this.spellMax && !this.spell.isActive()) {
      this.tryCastSpell();
    }

    // Combo timer decay
    if (this.comboTimer > 0) {
      this.comboTimer -= rawDt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
      }
    }

    // Stage background & danmaku director
    this.stageRenderer.update(rawDt);
    this.director.update(
      simDt,
      this.width,
      this.height,
      stage,
      (cfg) => this.spawnBullet(cfg),
      this.bullets.length,
      beatJustHit
    );

    // Update bullets
    const margin = 75;
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      if (b.dead) {
        this.bullets.splice(i, 1);
        continue;
      }
      b.age += simDt;
      b.scale = Math.min(1, b.scale + rawDt * 4.5);

      if (b.angularVel) {
        const cos = Math.cos(b.angularVel * simDt);
        const sin = Math.sin(b.angularVel * simDt);
        const nvx = b.vx * cos - b.vy * sin;
        const nvy = b.vx * sin + b.vy * cos;
        b.vx = nvx;
        b.vy = nvy;
      }

      b.x += b.vx * simDt;
      b.y += b.vy * simDt;
      if (b.typeId === 'yinyang' || b.typeId === 'star' || b.typeId === 'ice') {
        b.rot += (b.typeId === 'yinyang' ? 2.1 : 1.1) * simDt;
      } else {
        b.rot = Math.atan2(b.vy, b.vx);
      }

      if (b.x < -margin || b.x > this.width + margin || b.y < -margin || b.y > this.height + margin) {
        this.bullets.splice(i, 1);
      }
    }

    // Process staggered domino chain explosions
    for (let i = this.chainQueue.length - 1; i >= 0; i--) {
      const item = this.chainQueue[i];
      item.timer -= rawDt;
      if (item.timer <= 0) {
        this.chainQueue.splice(i, 1);
        if (!item.bullet.dead) {
          this.popBullet(item.bullet, 'chain', false);
          this.propagateDomino(item.bullet, item.depth);
        }
      }
    }

    // Companions
    this.companions.update(
      rawDt,
      this.width,
      this.height,
      this.bullets,
      this.fx,
      (b, src, throttle) => this.popBullet(b, src, throttle)
    );

    // Active Spell Card
    this.spell.update(
      rawDt,
      this.width,
      this.height,
      this.chibi.x,
      this.chibi.y,
      spellAimX,
      spellAimY,
      this.bullets,
      this.fx,
      this.audio,
      (b, src, throttle) => this.popBullet(b, src, throttle)
    );

    // Chibi & FX
    this.chibi.update(rawDt, this.pointerX, this.pointerY, this.combo);

    // In Auto/Zen mode, chibi's autonomous flight draws a glowing ribbon & pops bullets along its path
    if (this.state.autoSpell) {
      const char = this.getCharacterConfig();
      this.fx.addCursorPoint(this.chibi.x, this.chibi.y, char.trailColors);
      this.swipePopSegment(prevChibiX, prevChibiY, this.chibi.x, this.chibi.y, char.swipeRadius);
    }

    this.fx.update(rawDt, this.chibi.x, this.chibi.y, (val, spellGain) => {
      this.state.power += val;
      if (!this.spell.isActive() && spellGain > 0) {
        this.spellCharge = Math.min(this.spellMax, this.spellCharge + spellGain);
      }
    });

    // Periodic save & HUD update
    this.uiCallbacks.onTick({
      power: this.state.power,
      combo: this.combo,
      spellCharge: this.spellCharge,
      spellMax: this.spellMax,
      spellActive: this.spell.isActive(),
      patternLabel: this.director.getCurrentPatternLabel(),
    });

    if (Math.floor(this.time * 2) !== Math.floor((this.time - rawDt) * 2)) {
      this.saveState();
    }
  }

  render() {
    const ctx = this.ctx;
    const shake = this.fx.getShakeOffset();

    ctx.save();
    ctx.translate(shake.x, shake.y);

    // 1. Dark Japanese scroll stage backdrop
    this.stageRenderer.render(
      ctx,
      this.width,
      this.height,
      this.time,
      this.beatPulse,
      this.spell.getInkWashAlpha()
    );

    // 2. Companions
    this.companions.render(ctx, this.time);

    // 3. Luminous stained-glass danmaku bullets
    for (const b of this.bullets) {
      const sprite = this.atlas.getSprite(b.typeId, b.color, b.frozen);
      const drawSize = 76 * b.scale * (1 + this.beatPulse * 0.045);
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
      ctx.restore();
    }

    // 4. Cursor spiritual ribbon
    this.fx.renderTrail(ctx);

    // 5. Active Spell Card spectacle
    this.spell.render(ctx, this.width, this.height);

    // 6. Expressive Q-version chibi character
    this.chibi.render(ctx, this.state.currentChar, this.time, this.combo, this.spell.isActive());

    // 7. Shatter particles, shockwaves, magnetic P-orbs, floating score, chromatic flash
    this.fx.renderParticlesAndWaves(ctx);

    ctx.restore();
  }
}
