'use strict';

/* =======================================================================
   SINGLE-CONTEXT WEB AUDIO API SOUND EFFECTS FOR CỜ CÁ NGỰA
   Dice cup rattle, horse hop clacks, deploy fanfare, kick smack, crown & win
   ======================================================================= */
class LudoAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastAt = 0;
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
      this.tone(540, 820, 0.06, 'triangle', 0.12);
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
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.015);
    } catch (e) {}
  }

  noise(dur = 0.04, vol = 0.11, freq = 1400, delay = 0) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const t = this.ctx.currentTime + delay;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(freq, t);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.ctx.destination);
      src.start(t);
      src.stop(t + dur + 0.01);
    } catch (e) {}
  }

  playDiceRoll() {
    this.unlock();
    for (let i = 0; i < 6; i++) {
      this.noise(0.025, 0.1, 1100 + Math.random() * 900, i * 0.055);
      this.tone(240 + i * 35, 160, 0.035, 'triangle', 0.07, i * 0.055);
    }
  }

  playDiceLand(val) {
    this.unlock();
    if (val === 1 || val === 6) {
      this.tone(523.25, 783.99, 0.09, 'triangle', 0.14, 0);
      this.tone(783.99, 1046.5, 0.12, 'triangle', 0.14, 0.07);
    } else {
      this.tone(320, 210, 0.07, 'triangle', 0.12);
    }
  }

  playHop(stepIdx = 0) {
    this.unlock();
    const now = performance.now();
    if (now - this.lastAt < 45) return;
    this.lastAt = now;
    const base = 360 + (stepIdx % 6) * 45;
    this.tone(base, base * 1.25, 0.055, 'sine', 0.11);
  }

  playDeploy() {
    this.unlock();
    this.tone(440, 659.25, 0.08, 'triangle', 0.13, 0);
    this.tone(659.25, 880, 0.11, 'triangle', 0.13, 0.06);
  }

  playKick() {
    this.unlock();
    this.noise(0.08, 0.18, 850);
    this.tone(460, 110, 0.14, 'sawtooth', 0.14, 0);
    this.tone(740, 320, 0.1, 'triangle', 0.12, 0.04);
  }

  playHome() {
    this.unlock();
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, f * 1.03, 0.11, 'triangle', 0.13, i * 0.055);
    });
  }

  playPick() {
    this.unlock();
    this.tone(560, 780, 0.065, 'sine', 0.11);
  }

  playBlocked() {
    this.unlock();
    this.tone(190, 120, 0.1, 'square', 0.085);
  }

  playJoin() {
    this.unlock();
    this.tone(523.25, 659.25, 0.08, 'triangle', 0.12, 0);
    this.tone(783.99, 1046.5, 0.12, 'triangle', 0.14, 0.07);
  }

  playReact() {
    this.unlock();
    this.tone(680, 960, 0.065, 'sine', 0.095);
  }

  playWin() {
    this.unlock();
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
      this.tone(f, f * 1.02, i === 5 ? 0.3 : 0.11, 'triangle', 0.14, i * 0.075);
    });
  }
}

const audio = new LudoAudio();
