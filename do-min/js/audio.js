'use strict';

/* =======================================================================
   2. RETRO 2000s COMEDY WEB AUDIO SYNTHESIZER
   ======================================================================= */
class MineAudio {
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
      this.tone(600, 880, 0.06, 'triangle', 0.12);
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
  playDig() {
    this.unlock();
    this.tone(420, 620, 0.055, 'triangle', 0.11);
  }
  playCascade() {
    this.unlock();
    this.tone(480, 740, 0.07, 'sine', 0.12, 0);
    this.tone(680, 960, 0.09, 'triangle', 0.1, 0.04);
  }
  playFlag(placed) {
    this.unlock();
    if (placed) this.tone(320, 560, 0.06, 'square', 0.08);
    else this.tone(460, 260, 0.06, 'square', 0.07);
  }
  playSplat() {
    this.unlock();
    // Comical squishy fart/splat when stepping on poop!
    this.tone(185, 58, 0.34, 'sawtooth', 0.22);
    this.tone(130, 48, 0.38, 'square', 0.12, 0.04);
    this.tone(240, 95, 0.2, 'triangle', 0.14, 0.16);
  }
  playWin() {
    this.unlock();
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this.tone(f, f * 1.02, i === 4 ? 0.28 : 0.11, 'triangle', 0.14, i * 0.075);
    });
  }
  playHint() {
    this.unlock();
    this.tone(740, 1180, 0.12, 'sine', 0.13);
  }
}

const audio = new MineAudio();
