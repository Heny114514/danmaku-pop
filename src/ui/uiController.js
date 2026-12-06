import { CHARACTERS, COMPANIONS, STAGES } from '../config/gameData.js';

const RING_CIRCUMFERENCE = 2 * Math.PI * 44;

export class UIController {
  constructor(engine, audio) {
    this.engine = engine;
    this.audio = audio;
    this.activeTab = 'characters';
    this.cutInTimer = null;

    this.el = {
      hudLayer: document.getElementById('hud-layer'),
      zenRestoreBtn: document.getElementById('zen-restore-btn'),
      stageLabel: document.getElementById('stage-label'),
      patternLabel: document.getElementById('pattern-label'),
      powerValue: document.getElementById('power-value'),
      comboPill: document.getElementById('combo-pill'),
      comboValue: document.getElementById('combo-value'),
      hintPill: document.getElementById('hint-pill'),
      unlockDot: document.getElementById('unlock-dot'),
      charStrip: document.getElementById('char-strip'),
      spellOrbBtn: document.getElementById('spell-orb-btn'),
      spellRingFg: document.getElementById('spell-ring-fg'),
      spellOrbKicker: document.getElementById('spell-orb-kicker'),
      spellOrbName: document.getElementById('spell-orb-name'),
      spellOrbPct: document.getElementById('spell-orb-pct'),
      btnCollection: document.getElementById('btn-collection'),
      btnAuto: document.getElementById('btn-auto'),
      autoLabel: document.getElementById('auto-label'),
      btnCutIn: document.getElementById('btn-cutin'),
      btnAudio: document.getElementById('btn-audio'),
      audioLabel: document.getElementById('audio-label'),
      btnZen: document.getElementById('btn-zen'),
      drawerBackdrop: document.getElementById('drawer-backdrop'),
      btnCloseDrawer: document.getElementById('btn-close-drawer'),
      drawerBody: document.getElementById('drawer-body'),
      drawerPower: document.getElementById('drawer-power'),
      drawerBgm: document.getElementById('drawer-bgm'),
      cutInBanner: document.getElementById('cutin-banner'),
      cutInEmblem: document.getElementById('cutin-emblem'),
      cutInChar: document.getElementById('cutin-char'),
      cutInSpell: document.getElementById('cutin-spell'),
      cutInEn: document.getElementById('cutin-en'),
    };

    this.bindEvents();
    this.syncStaticUI();
  }

  bindEvents() {
    this.el.spellOrbBtn.addEventListener('click', () => {
      this.audio.unlockAndStart(this.engine.getStageConfig());
      this.engine.tryCastSpell();
    });

    this.el.btnAuto.addEventListener('click', () => {
      this.engine.toggleAutoSpell();
    });

    this.el.btnCutIn.addEventListener('click', () => {
      this.engine.toggleCutIn();
    });

    this.el.btnAudio.addEventListener('click', () => {
      this.audio.unlockAndStart(this.engine.getStageConfig());
      const muted = this.audio.toggleMute();
      this.el.btnAudio.classList.toggle('active', !muted);
      this.el.audioLabel.textContent = muted ? '♪ 已静音' : '♪ 音效开';
    });

    this.el.btnZen.addEventListener('click', () => {
      this.engine.toggleZenMode();
    });

    this.el.zenRestoreBtn.addEventListener('click', () => {
      this.engine.toggleZenMode();
    });

    this.el.btnCollection.addEventListener('click', () => {
      this.audio.unlockAndStart(this.engine.getStageConfig());
      this.openDrawer();
    });

    this.el.btnCloseDrawer.addEventListener('click', () => {
      this.closeDrawer();
    });

    this.el.drawerBackdrop.addEventListener('click', (e) => {
      if (e.target === this.el.drawerBackdrop) this.closeDrawer();
    });

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.tab;
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        this.renderDrawerContent();
      });
    });
  }

  onFirstInteraction() {
    setTimeout(() => {
      this.el.hintPill.classList.add('faded');
    }, 3200);
  }

  onTick(snap) {
    this.el.powerValue.textContent = snap.power.toLocaleString();
    this.el.patternLabel.textContent = snap.patternLabel;

    if (snap.combo >= 3) {
      this.el.comboPill.classList.remove('hidden');
      this.el.comboValue.textContent = snap.combo;
    } else {
      this.el.comboPill.classList.add('hidden');
    }

    const ratio = Math.max(0, Math.min(1, snap.spellCharge / snap.spellMax));
    const offset = RING_CIRCUMFERENCE * (1 - ratio);
    this.el.spellRingFg.style.strokeDashoffset = `${offset}`;
    const ready = ratio >= 1 && !snap.spellActive;
    this.el.spellOrbBtn.classList.toggle('ready', ready);
    this.el.spellOrbKicker.textContent = snap.spellActive ? '符卡绽放' : ready ? '右键/点击' : '灵力充能';
    this.el.spellOrbPct.textContent = snap.spellActive ? '✦' : ready ? 'READY' : `${Math.floor(ratio * 100)}%`;

    if (!this.el.drawerBackdrop.classList.contains('hidden')) {
      this.el.drawerPower.textContent = snap.power.toLocaleString();
    }

    this.updateUnlockIndicator(snap.power);
  }

  updateUnlockIndicator(power) {
    const st = this.engine.state;
    const canUnlockChar = CHARACTERS.some((c) => !st.unlockedChars.includes(c.id) && power >= c.cost);
    const canUnlockComp = COMPANIONS.some((c) => !st.unlockedCompanions.includes(c.id) && power >= c.cost);
    const canUnlockStage = STAGES.some((s) => !st.unlockedStages.includes(s.id) && power >= s.cost);
    this.el.unlockDot.classList.toggle('hidden', !(canUnlockChar || canUnlockComp || canUnlockStage));
  }

  syncStaticUI() {
    const st = this.engine.state;
    const char = this.engine.getCharacterConfig();
    const stage = this.engine.getStageConfig();

    this.el.stageLabel.textContent = stage.name;
    this.el.spellOrbName.textContent = char.spellName.replace(/.*「|」/g, '');
    this.el.spellRingFg.style.stroke = char.accent;
    this.el.drawerBgm.textContent = `♪ ${stage.bgmName}`;

    this.el.btnAuto.classList.toggle('active', st.autoSpell);
    this.el.autoLabel.textContent = st.autoSpell ? '✦ 挂机中' : '☽ 放空挂机';

    this.el.btnCutIn.classList.toggle('active', st.showCutIn);

    this.el.hudLayer.classList.toggle('zen-hidden', st.zenMode);
    this.el.zenRestoreBtn.classList.toggle('hidden', !st.zenMode);

    this.renderCharStrip();
    if (!this.el.drawerBackdrop.classList.contains('hidden')) {
      this.renderDrawerContent();
    }
  }

  renderCharStrip() {
    const st = this.engine.state;
    this.el.charStrip.innerHTML = '';

    for (const c of CHARACTERS) {
      const unlocked = st.unlockedChars.includes(c.id);
      const active = st.currentChar === c.id;
      const btn = document.createElement('button');
      btn.className = `char-chip${active ? ' active' : ''}${unlocked ? '' : ' locked'}`;
      btn.style.setProperty('--chip-accent', c.accent);
      const shortName = c.shortName || c.name.slice(-2);
      const hasSprite = this.engine.chibi.hasLoadedSprite(c.id);
      const avatarHtml = hasSprite
        ? `<img class="char-mini-avatar" src="${c.sprite}" alt="${c.name}" />`
        : `<span class="char-dot"></span>`;
      btn.innerHTML = `${avatarHtml}<span>${shortName}</span>${unlocked ? '' : '<span style="font-size:10px;opacity:0.75">🔒</span>'}`;
      btn.title = unlocked ? `${c.name} · ${c.spellName}` : `需要 ${c.cost} P 解锁 ${c.name}`;
      btn.addEventListener('click', () => {
        if (unlocked) {
          this.engine.selectCharacter(c.id);
        } else if (st.power >= c.cost) {
          this.engine.unlockCharacter(c.id);
        } else {
          this.activeTab = 'characters';
          this.openDrawer();
        }
      });
      this.el.charStrip.appendChild(btn);
    }
  }

  onSpellCutIn(char) {
    const emblems = {
      reimu: '☯',
      marisa: '★',
      youmu: '❀',
      flandre: '❖',
    };
    if (this.engine.chibi.hasLoadedSprite(char.id)) {
      this.el.cutInEmblem.innerHTML = `<img class="cutin-portrait" src="${char.sprite}" alt="${char.name}" />`;
    } else {
      this.el.cutInEmblem.textContent = emblems[char.id] || '✦';
    }
    this.el.cutInEmblem.style.borderColor = char.accent;
    this.el.cutInChar.textContent = `${char.name} · ${char.title}`;
    this.el.cutInSpell.textContent = char.spellName;
    this.el.cutInEn.textContent = char.spellEn;

    this.el.cutInBanner.classList.add('show');
    if (this.cutInTimer) clearTimeout(this.cutInTimer);
    this.cutInTimer = setTimeout(() => {
      this.el.cutInBanner.classList.remove('show');
    }, 1450);
  }

  openDrawer() {
    this.el.drawerBackdrop.classList.remove('hidden');
    this.el.drawerPower.textContent = this.engine.state.power.toLocaleString();
    this.renderDrawerContent();
  }

  closeDrawer() {
    this.el.drawerBackdrop.classList.add('hidden');
  }

  renderDrawerContent() {
    const st = this.engine.state;
    const body = this.el.drawerBody;
    body.innerHTML = '';

    if (this.activeTab === 'characters') {
      for (const c of CHARACTERS) {
        const unlocked = st.unlockedChars.includes(c.id);
        const equipped = st.currentChar === c.id;
        const canAfford = st.power >= c.cost;

        const card = document.createElement('div');
        card.className = `item-card${equipped ? ' selected' : ''}`;
        const hasSprite = this.engine.chibi.hasLoadedSprite(c.id);
        const thumbHtml = hasSprite
          ? `<img class="drawer-char-thumb" src="${c.sprite}" alt="${c.name}" />`
          : `<div class="drawer-char-fallback" style="border-color:${c.accent};color:${c.accent}">❖</div>`;
        card.innerHTML = `
          <div class="item-head">
            <div class="item-head-left">
              ${thumbHtml}
              <div>
                <div class="item-title" style="color:${c.accent}">${c.name}</div>
                <div class="item-subtitle">${c.spellName} · ${c.spellEn}</div>
              </div>
            </div>
            <button class="item-btn ${equipped ? 'equipped' : unlocked ? '' : 'primary'}" ${!unlocked && !canAfford ? 'disabled' : ''}>
              ${equipped ? '✦ 使用中' : unlocked ? '切换' : `解锁 ${c.cost} P`}
            </button>
          </div>
          <div class="item-desc">${c.spellDesc}</div>
        `;
        card.querySelector('button').addEventListener('click', () => {
          this.engine.unlockCharacter(c.id);
        });
        body.appendChild(card);
      }
    } else if (this.activeTab === 'companions') {
      for (const comp of COMPANIONS) {
        const unlocked = st.unlockedCompanions.includes(comp.id);
        const active = st.activeCompanions.includes(comp.id);
        const canAfford = st.power >= comp.cost;

        const card = document.createElement('div');
        card.className = `item-card${active ? ' selected' : ''}`;
        card.innerHTML = `
          <div class="item-head">
            <div>
              <div class="item-title" style="color:${comp.color}">${comp.name}</div>
              <div class="item-subtitle">${comp.enName}</div>
            </div>
            <button class="item-btn ${active ? 'equipped' : unlocked ? '' : 'primary'}" ${!unlocked && !canAfford ? 'disabled' : ''}>
              ${active ? '✦ 陪伴中' : unlocked ? '召唤出场' : `解锁 ${comp.cost} P`}
            </button>
          </div>
          <div class="item-desc">${comp.desc}</div>
        `;
        card.querySelector('button').addEventListener('click', () => {
          this.engine.toggleOrUnlockCompanion(comp.id);
        });
        body.appendChild(card);
      }
    } else if (this.activeTab === 'stages') {
      for (const s of STAGES) {
        const unlocked = st.unlockedStages.includes(s.id);
        const active = st.currentStage === s.id;
        const canAfford = st.power >= s.cost;

        const card = document.createElement('div');
        card.className = `item-card${active ? ' selected' : ''}`;
        card.innerHTML = `
          <div class="item-head">
            <div>
              <div class="item-title" style="color:${s.palette.glow}">${s.name}</div>
              <div class="item-subtitle">♪ ${s.bgmName}</div>
            </div>
            <button class="item-btn ${active ? 'equipped' : unlocked ? '' : 'primary'}" ${!unlocked && !canAfford ? 'disabled' : ''}>
              ${active ? '✦ 当前场景' : unlocked ? '切换场景' : `解锁 ${s.cost} P`}
            </button>
          </div>
          <div class="item-desc">${s.desc}</div>
        `;
        card.querySelector('button').addEventListener('click', () => {
          this.engine.selectOrUnlockStage(s.id);
        });
        body.appendChild(card);
      }
    }
  }
}
