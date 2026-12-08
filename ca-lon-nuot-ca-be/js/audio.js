'use strict';

/* =======================================================================
   1. OPTIMIZED WEB AUDIO API SOUND SYNTHESIZER (SINGLE CONTEXT + THROTTLE)
   ======================================================================= */
class PondAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastChomp = 0;
  }
  unlock() {
    if (!this.enabled) return;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) {}
  }
  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.unlock();
      this.tone(580, 860, 0.06, 'triangle', 0.12);
    }
    return this.enabled;
  }
  tone(f1, f2, dur, type = 'triangle', vol = 0.12, delay = 0) {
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
  playChomp(combo) {
    const now = performance.now();
    if (now - this.lastChomp < 55) return;
    this.lastChomp = now;
    const base = Math.min(920, 360 + combo * 38);
    this.tone(base, base * 1.45, 0.075, 'triangle', 0.13);
    this.tone(base * 0.7, base * 0.45, 0.055, 'sine', 0.09, 0.02);
  }
  playNetWarn() {
    this.tone(860, 620, 0.09, 'square', 0.08, 0);
    this.tone(860, 620, 0.09, 'square', 0.08, 0.16);
  }
  playNetCast() {
    this.tone(420, 140, 0.22, 'sawtooth', 0.14);
    this.tone(900, 1400, 0.14, 'square', 0.07, 0.08);
  }
  playEvolve() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this.tone(f, f * 1.03, i === 4 ? 0.24 : 0.1, 'triangle', 0.15, i * 0.065);
    });
  }
  playPowerup() {
    [587.33, 880, 1174.66].forEach((f, i) => this.tone(f, f * 1.05, 0.11, 'sine', 0.14, i * 0.055));
  }
  playStink() {
    this.tone(185, 65, 0.28, 'sawtooth', 0.18);
    this.tone(125, 55, 0.3, 'square', 0.09, 0.03);
  }
  playShock() {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const t = this.ctx.currentTime;
      const dur = 0.56;
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoG = this.ctx.createGain();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(125, t);
      lfo.type = 'square';
      lfo.frequency.setValueAtTime(30, t);
      lfoG.gain.setValueAtTime(58, t);
      lfo.connect(lfoG); lfoG.connect(osc.frequency);
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); lfo.start(t);
      osc.stop(t + dur); lfo.stop(t + dur);
    } catch (e) {}
  }
  playBiteHurt() {
    this.tone(240, 85, 0.2, 'sawtooth', 0.2);
    this.tone(150, 60, 0.22, 'square', 0.12, 0.05);
  }
  playGameOver() {
    [392, 349.23, 311.13, 261.63].forEach((f, i) => this.tone(f, f * 0.96, 0.22, 'square', 0.11, i * 0.14));
  }
}

const audio = new PondAudio();
