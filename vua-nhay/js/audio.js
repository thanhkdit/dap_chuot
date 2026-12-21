'use strict';

/* =======================================================================
   SYNTHESIZED RETRO WEB AUDIO ENGINE (SINGLE CONTEXT, THROTTLED)
   ======================================================================= */
class SoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastStepAt = 0;
    this.lastChargeTickAt = 0;
    this.lastSlideAt = 0;
    this.lastBonkAt = 0;
  }

  unlock() {
    if (!this.enabled) return;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    } catch (e) { /* Ignore */ }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.unlock();
      this.playClick();
    }
    return this.enabled;
  }

  playClick() {
    if (!this.enabled) return;
    this.unlock();
    try {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.exponentialRampToValueAtTime(940, t + 0.05);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.065);
    } catch (e) {}
  }

  playStep(isIce) {
    if (!this.enabled) return;
    const now = performance.now();
    if (now - this.lastStepAt < 180) return;
    this.lastStepAt = now;
    try {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = isIce ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(isIce ? 880 : 190, t);
      osc.frequency.exponentialRampToValueAtTime(isIce ? 1240 : 95, t + 0.045);
      g.gain.setValueAtTime(isIce ? 0.045 : 0.07, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.055);
    } catch (e) {}
  }

  playChargeTick(ratio) {
    if (!this.enabled) return;
    const now = performance.now();
    if (now - this.lastChargeTickAt < 95) return;
    this.lastChargeTickAt = now;
    try {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const f = 220 + ratio * 380;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f + 55, t + 0.05);
      g.gain.setValueAtTime(0.04 + ratio * 0.04, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.06);
    } catch (e) {}
  }

  playJump(ratio) {
    if (!this.enabled) return;
    this.unlock();
    try {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const base = 180 + ratio * 110;
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 2.55, t + 0.14);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.17);
    } catch (e) {}
  }

  playWallBonk(isCeiling) {
    if (!this.enabled) return;
    const now = performance.now();
    if (now - this.lastBonkAt < 85) return;
    this.lastBonkAt = now;
    try {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(isCeiling ? 310 : 215, t);
      osc.frequency.exponentialRampToValueAtTime(75, t + 0.1);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.12);
    } catch (e) {}
  }

  playFallWhistle() {
    if (!this.enabled) return;
    try {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(860, t);
      osc.frequency.exponentialRampToValueAtTime(240, t + 0.36);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.4);
    } catch (e) {}
  }

  playLand(heavy) {
    if (!this.enabled) return;
    try {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = heavy ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(heavy ? 145 : 170, t);
      osc.frequency.exponentialRampToValueAtTime(48, t + (heavy ? 0.13 : 0.075));
      g.gain.setValueAtTime(heavy ? 0.18 : 0.1, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 0.14 : 0.08));
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + (heavy ? 0.15 : 0.085));
    } catch (e) {}
  }

  playSplat() {
    if (!this.enabled) return;
    try {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      // 1. Heavy cartoon pancake thud
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(165, t);
      osc.frequency.exponentialRampToValueAtTime(34, t + 0.22);
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.25);

      // 2. Comedic slap noise burst
      const bufLen = Math.floor(this.ctx.sampleRate * 0.12);
      const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.28));
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const nf = this.ctx.createBiquadFilter();
      nf.type = 'bandpass';
      nf.frequency.setValueAtTime(700, t);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.22, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      noise.connect(nf); nf.connect(ng); ng.connect(this.ctx.destination);
      noise.start(t); noise.stop(t + 0.13);

      // 3. Dizzy cartoon stars warble
      [740, 920, 680].forEach((freq, idx) => {
        const b = this.ctx.createOscillator();
        const bg = this.ctx.createGain();
        const st = t + 0.18 + idx * 0.11;
        b.type = 'sine';
        b.frequency.setValueAtTime(freq, st);
        b.frequency.exponentialRampToValueAtTime(freq * 1.24, st + 0.08);
        bg.gain.setValueAtTime(0.075, st);
        bg.gain.exponentialRampToValueAtTime(0.001, st + 0.09);
        b.connect(bg); bg.connect(this.ctx.destination);
        b.start(st); b.stop(st + 0.1);
      });
    } catch (e) {}
  }

  playSlide() {
    if (!this.enabled) return;
    const now = performance.now();
    if (now - this.lastSlideAt < 130) return;
    this.lastSlideAt = now;
    try {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340, t);
      osc.frequency.exponentialRampToValueAtTime(210, t + 0.08);
      g.gain.setValueAtTime(0.045, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.095);
    } catch (e) {}
  }

  playStarPickup() {
    if (!this.enabled) return;
    this.unlock();
    try {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      [783.99, 1046.5, 1318.5].forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        const st = t + idx * 0.045;
        osc.frequency.setValueAtTime(f, st);
        g.gain.setValueAtTime(0.13, st);
        g.gain.exponentialRampToValueAtTime(0.001, st + 0.14);
        osc.connect(g); g.connect(this.ctx.destination);
        osc.start(st); osc.stop(st + 0.15);
      });
    } catch (e) {}
  }

  playVictory() {
    if (!this.enabled) return;
    this.unlock();
    try {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
      const times = [0, 0.09, 0.18, 0.28, 0.42, 0.52];
      const durs  = [0.1, 0.1, 0.11, 0.16, 0.1, 0.35];
      notes.forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        const st = t + times[i];
        osc.frequency.setValueAtTime(f, st);
        g.gain.setValueAtTime(0.16, st);
        g.gain.exponentialRampToValueAtTime(0.001, st + durs[i]);
        osc.connect(g); g.connect(this.ctx.destination);
        osc.start(st); osc.stop(st + durs[i] + 0.02);
      });
    } catch (e) {}
  }
}

const audio = new SoundFX();
