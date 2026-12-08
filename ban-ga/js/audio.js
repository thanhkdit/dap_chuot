'use strict';

/* =======================================================================
   1. RETRO 2000s ARCADE WEB AUDIO SYNTHESIZER
   ======================================================================= */
class ArcadeAudio {
  constructor() {
    this.ctx = null;
    this.noiseBuf = null;
    this.enabled = true;
    this.lastShootAt = 0;
    this.lastCluckAt = 0;
    this.lastArmorAt = 0;
    this.lastChainAt = 0;
    this.lastFlameAt = 0;
  }
  unlock() {
    if (!this.enabled) return;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          this.ctx = new AC();
          const len = Math.floor(this.ctx.sampleRate * 0.36);
          const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
          const d = buf.getChannelData(0);
          for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.7);
          this.noiseBuf = buf;
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) {}
  }
  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.unlock();
      this.tone(600, 880, 0.06, 'triangle', 0.12);
    }
    return this.enabled;
  }
  tone(f1, f2, dur, type = 'triangle', vol = 0.1, delay = 0) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f1, t);
      if (f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(25, f2), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + dur + 0.015);
    } catch (e) {}
  }
  playShoot(isLaser) {
    const now = performance.now();
    if (now - this.lastShootAt < 55) return;
    this.lastShootAt = now;
    if (isLaser) this.tone(920, 420, 0.06, 'sawtooth', 0.07);
    else this.tone(680, 260, 0.055, 'square', 0.06);
  }
  playChickenCluck() {
    const now = performance.now();
    if (now - this.lastCluckAt < 65) return;
    this.lastCluckAt = now;
    this.tone(720, 460, 0.065, 'triangle', 0.10);
    this.tone(520, 860, 0.075, 'sawtooth', 0.08, 0.045);
  }
  playHitArmor() {
    const now = performance.now();
    if (now - this.lastArmorAt < 70) return;
    this.lastArmorAt = now;
    this.tone(240, 140, 0.045, 'square', 0.075);
  }
  playChainZap() {
    const now = performance.now();
    if (now - this.lastChainAt < 75) return;
    this.lastChainAt = now;
    this.tone(1120, 460, 0.065, 'sawtooth', 0.075);
  }
  playFlamePop() {
    const now = performance.now();
    if (now - this.lastFlameAt < 80) return;
    this.lastFlameAt = now;
    this.tone(220, 72, 0.085, 'triangle', 0.11);
  }
  playPickup(isPower) {
    if (isPower) {
      [523.25, 659.25, 1046.5].forEach((f, i) => this.tone(f, f * 1.03, 0.09, 'triangle', 0.12, i * 0.048));
    } else {
      this.tone(700, 1050, 0.085, 'sine', 0.11);
    }
  }
  playOverheat() {
    this.tone(360, 130, 0.24, 'sawtooth', 0.11);
  }
  playPoisonHit() {
    this.tone(420, 150, 0.15, 'sawtooth', 0.12);
    this.tone(310, 110, 0.19, 'triangle', 0.11, 0.075);
  }
  playBatteryThrow() {
    this.tone(240, 760, 0.16, 'triangle', 0.14);
    this.tone(420, 920, 0.11, 'sine', 0.08, 0.04);
  }
  playBatteryZap() {
    this.tone(920, 180, 0.22, 'sawtooth', 0.15);
    this.tone(160, 52, 0.42, 'sawtooth', 0.19, 0.04);
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const t = this.ctx.currentTime;
      // Crackling high-voltage LFO electric buzz
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoG = this.ctx.createGain();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(210, t);
      osc.frequency.exponentialRampToValueAtTime(95, t + 0.56);
      lfo.type = 'square';
      lfo.frequency.setValueAtTime(42, t);
      lfoG.gain.setValueAtTime(110, t);
      lfo.connect(lfoG); lfoG.connect(osc.frequency);
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.58);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); lfo.start(t);
      osc.stop(t + 0.59); lfo.stop(t + 0.59);

      // Reused noise burst for thunder crackle
      if (this.noiseBuf) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(0.28, t);
        ng.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        src.connect(ng); ng.connect(this.ctx.destination);
        src.start(t); src.stop(t + 0.35);
      }
    } catch (e) {}
  }
  playSuperSandal() {
    this.tone(280, 920, 0.14, 'sine', 0.14);
    this.tone(180, 48, 0.40, 'sawtooth', 0.20, 0.12);
    if (!this.enabled || !this.ctx || !this.noiseBuf || this.ctx.state !== 'running') return;
    try {
      const t = this.ctx.currentTime + 0.12;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.30, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      src.connect(g); g.connect(this.ctx.destination);
      src.start(t); src.stop(t + 0.36);
    } catch (e) {}
  }
  playPlayerShock() {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const t = this.ctx.currentTime;
      const dur = 0.55;
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoG = this.ctx.createGain();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(130, t);
      lfo.type = 'square';
      lfo.frequency.setValueAtTime(30, t);
      lfoG.gain.setValueAtTime(60, t);
      lfo.connect(lfoG); lfoG.connect(osc.frequency);
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); lfo.start(t);
      osc.stop(t + dur); lfo.stop(t + dur);
    } catch (e) {}
  }
  playStageClear() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, f, 0.14, 'triangle', 0.14, i * 0.085));
  }
  playGameOver() {
    [392, 349.23, 311.13, 261.63].forEach((f, i) => this.tone(f, f * 0.96, 0.22, 'square', 0.11, i * 0.14));
  }
}

const audio = new ArcadeAudio();
