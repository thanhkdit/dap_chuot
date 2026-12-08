'use strict';

/* =======================================================================
   2. SINGLE-CONTEXT WEB AUDIO API SOUND EFFECTS
   ======================================================================= */
class CaroAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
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
      this.tone(560, 820, 0.06, 'triangle', 0.12);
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
  playPlace(side) {
    this.unlock();
    if (side === 'X') this.tone(440, 620, 0.06, 'triangle', 0.13);
    else this.tone(360, 500, 0.06, 'sine', 0.13);
  }
  playJoin() {
    this.unlock();
    this.tone(523.25, 659.25, 0.08, 'triangle', 0.13, 0);
    this.tone(783.99, 1046.5, 0.12, 'triangle', 0.14, 0.07);
  }
  playReact() {
    this.unlock();
    this.tone(680, 960, 0.07, 'sine', 0.1);
  }
  playWin() {
    this.unlock();
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this.tone(f, f * 1.02, i === 4 ? 0.25 : 0.1, 'triangle', 0.14, i * 0.07);
    });
  }
  playLose() {
    this.unlock();
    [392, 349.23, 311.13, 261.63].forEach((f, i) => {
      this.tone(f, f * 0.96, 0.18, 'square', 0.09, i * 0.12);
    });
  }
}

const audio = new CaroAudio();
