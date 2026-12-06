/**
 * ASMR Web Audio synthesizer for 《幻想碎弹录 ～ Danmaku Pop!》:
 * - Scale-quantized wind-chime / music-box / crystal-glass bullet pops
 * - Warm stereo echo tail + soft dynamics limiter (zero harsh clipping)
 * - Soothing procedural Touhou-evocative ambient music-box & Rhodes pad BGM
 */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.bgmGain = null;
    this.delayNode = null;

    this.muted = false;
    this.bgmEnabled = true;
    this.sfxEnabled = true;

    this.stageTheme = {
      id: 'shrine',
      bpm: 84,
      scale: [0, 2, 4, 7, 9],
      rootMidi: 62,
    };

    this.lastPopTime = 0;
    this.bgmTimer = null;
    this.bgmStep = 0;
  }

  ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    this.ctx = new AudioCtx();

    // Soft master compressor so huge chain pops stay silky and soothing
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.008;
    comp.release.value = 0.2;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.72;

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = this.sfxEnabled ? 0.62 : 0;

    this.bgmGain = this.ctx.createGain();
    this.bgmGain.gain.value = this.bgmEnabled ? 0.34 : 0;

    // Silky dream-like feedback delay (pseudo-reverb for music box & chimes)
    const delay = this.ctx.createDelay(1.0);
    delay.delayTime.value = 0.28;
    const delayFilter = this.ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 2600;
    const delayFeedback = this.ctx.createGain();
    delayFeedback.gain.value = 0.34;
    const delayWet = this.ctx.createGain();
    delayWet.gain.value = 0.32;

    delay.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delay);
    delayFilter.connect(delayWet);

    this.sfxGain.connect(comp);
    this.sfxGain.connect(delay);
    this.bgmGain.connect(comp);
    this.bgmGain.connect(delay);
    delayWet.connect(comp);

    comp.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);
    return true;
  }

  unlockAndStart(stageConfig) {
    if (stageConfig) this.stageTheme = stageConfig;
    if (!this.ensureContext()) return;
    if (!this.bgmTimer) {
      this.startBgmLoop();
    }
  }

  setStageTheme(stageConfig) {
    if (!stageConfig) return;
    this.stageTheme = stageConfig;
    this.bgmStep = 0;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
      this.startBgmLoop();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.04);
    }
    return this.muted;
  }

  toggleBgm() {
    this.bgmEnabled = !this.bgmEnabled;
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setTargetAtTime(this.bgmEnabled ? 0.34 : 0, this.ctx.currentTime, 0.08);
    }
    return this.bgmEnabled;
  }

  midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  playPop(timbre = 'harp', combo = 1) {
    if (this.muted || !this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    // Soft micro-throttle so huge bursts shimmer like wind chimes instead of clipping
    if (now - this.lastPopTime < 0.024) return;
    this.lastPopTime = now;

    const scale = this.stageTheme.scale || [0, 2, 4, 7, 9];
    const root = (this.stageTheme.rootMidi || 62) + 12; // Bright music-box octave
    const stepIdx = (combo - 1) % (scale.length * 2);
    const octaveOffset = Math.floor(stepIdx / scale.length) * 12;
    const midi = root + scale[stepIdx % scale.length] + octaveOffset;
    const freq = this.midiToFreq(midi);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';

    if (timbre === 'crystal') {
      osc.type = 'sine';
      filter.frequency.value = 5200;
      this.spawnHarmonicOvertone(freq * 2.99, now, 0.045, 0.16);
    } else if (timbre === 'bell' || timbre === 'chime') {
      osc.type = 'sine';
      filter.frequency.value = 4600;
      this.spawnHarmonicOvertone(freq * 2, now, 0.055, 0.24);
    } else if (timbre === 'marimba') {
      osc.type = 'triangle';
      filter.frequency.setValueAtTime(2200, now);
      filter.frequency.exponentialRampToValueAtTime(600, now + 0.14);
    } else {
      // Soft koto / music-box harp
      osc.type = 'triangle';
      filter.frequency.setValueAtTime(3400, now);
      filter.frequency.exponentialRampToValueAtTime(900, now + 0.22);
    }

    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.3);
  }

  spawnHarmonicOvertone(freq, startTime, peakGain, duration) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0005, startTime + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  playRipple() {
    if (this.muted || !this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const root = this.stageTheme.rootMidi || 62;
    const chord = [root, root + 7, root + 12];
    chord.forEach((m, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.028;
      osc.frequency.setValueAtTime(this.midiToFreq(m), t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.45);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  playSpellCast(charId) {
    if (this.muted || !this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const scale = this.stageTheme.scale || [0, 2, 4, 7, 9];
    const root = this.stageTheme.rootMidi || 62;

    // Ascending shimmering Touhou spell-declaration arpeggio
    for (let i = 0; i < 6; i++) {
      const m = root + scale[i % scale.length] + Math.floor(i / scale.length) * 12 + 12;
      const t = now + i * 0.045;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = charId === 'marisa' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(this.midiToFreq(m), t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.13, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.65);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.7);
    }
  }

  playSlash() {
    if (this.muted || !this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2200, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.14);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playGrandShatter() {
    if (this.muted || !this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const scale = this.stageTheme.scale || [0, 2, 4, 7, 9];
    const root = (this.stageTheme.rootMidi || 62) + 12;

    // Sparkling cascade of crystal glass chimes
    for (let i = 0; i < 8; i++) {
      const m = root + scale[i % scale.length] + (i >= 4 ? 12 : 0);
      const t = now + i * 0.024;
      this.spawnHarmonicOvertone(this.midiToFreq(m), t, 0.12, 0.52);
    }
  }

  playUnlock() {
    if (this.muted || !this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const notes = [74, 78, 81, 86];
    notes.forEach((m, i) => {
      this.spawnHarmonicOvertone(this.midiToFreq(m), now + i * 0.07, 0.11, 0.42);
    });
  }

  startBgmLoop() {
    const bpm = this.stageTheme.bpm || 84;
    const eighthMs = (60 / bpm / 2) * 1000;

    // Gentle Touhou-inspired lyrical music-box motifs per stage (scale degree indices)
    const motifs = {
      shrine: [0, 2, 4, 3, 2, 4, 5, 4, 3, 2, 1, 2, 0, -1, 1, 2],
      hakugyokurou: [4, 3, 2, 0, 2, 3, 4, 6, 4, 3, 2, 1, 0, 2, 3, 2],
      scarlet: [0, 2, 3, 4, 3, 2, 4, 5, 4, 3, 2, 0, 1, 2, 3, 2],
      bamboo: [2, 4, 5, 4, 2, 1, 0, 2, 4, 6, 5, 4, 2, 3, 2, 0],
    };

    const bassProgressions = {
      shrine: [0, -3, -5, -2],
      hakugyokurou: [0, -4, -5, -2],
      scarlet: [0, -2, -4, -5],
      bamboo: [0, -5, -3, -2],
    };

    this.bgmTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted || !this.bgmEnabled) return;

      const now = this.ctx.currentTime;
      const scale = this.stageTheme.scale || [0, 2, 4, 7, 9];
      const root = this.stageTheme.rootMidi || 62;
      const motif = motifs[this.stageTheme.id] || motifs.shrine;
      const bassProg = bassProgressions[this.stageTheme.id] || bassProgressions.shrine;

      const step = this.bgmStep % 16;
      const deg = motif[step];

      // 1. Soft music-box / celesta melody note
      if (deg !== -1) {
        const oct = Math.floor(deg / scale.length) * 12;
        const idx = ((deg % scale.length) + scale.length) % scale.length;
        const midi = root + 12 + scale[idx] + oct;
        this.playBgmVoice(this.midiToFreq(midi), now, 0.12, 0.72, 'sine');
      }

      // 2. Warm Rhodes / ambient pad chord every 4 steps
      if (step % 4 === 0) {
        const chordIdx = Math.floor(step / 4) % bassProg.length;
        const bassMidi = root - 12 + bassProg[chordIdx];
        this.playBgmVoice(this.midiToFreq(bassMidi), now, 0.14, 1.85, 'triangle');
        this.playBgmVoice(this.midiToFreq(bassMidi + 7), now, 0.08, 1.75, 'sine');
        this.playBgmVoice(this.midiToFreq(bassMidi + 12), now, 0.07, 1.7, 'sine');
      }

      this.bgmStep++;
    }, eighthMs);
  }

  playBgmVoice(freq, startTime, peak, duration, wave = 'sine') {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.value = wave === 'triangle' ? 1100 : 2800;

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0006, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }
}
