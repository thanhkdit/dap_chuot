'use strict';

/* =======================================================================
   CANDY MATCH-3 WEB AUDIO SYNTHESIZER (SINGLE CONTEXT, ESCALATING PITCH!)
   ======================================================================= */
class CandyAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastPopAt = 0;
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
    } catch (e) {}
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
      osc.frequency.setValueAtTime(560, t);
      osc.frequency.exponentialRampToValueAtTime(980, t + 0.05);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.065);
    } catch (e) {}
  }

  playSwap() {
    if (!this.enabled) return;
    this.unlock();
    try {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(360, t);
      osc.frequency.exponentialRampToValueAtTime(620, t + 0.08);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.09);
    } catch (e) {}
  }

  playInvalid() {
    if (!this.enabled) return;
    try {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.linearRampToValueAtTime(145, t + 0.13);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.15);
    } catch (e) {}
  }

  // Rising major pentatonic / diatonic scale chime as combo climbs!
  playPop(combo) {
    if (!this.enabled) return;
    const now = performance.now();
    if (now - this.lastPopAt < 45) return;
    this.lastPopAt = now;
    try {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
      const base = scale[Math.min(scale.length - 1, Math.max(0, (combo || 1) - 1))];
      const t = this.ctx.currentTime;
      [base, base * 1.25].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = i === 0 ? 'sine' : 'triangle';
        const st = t + i * 0.032;
        osc.frequency.setValueAtTime(freq, st);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.12, st + 0.09);
        g.gain.setValueAtTime(i === 0 ? 0.14 : 0.09, st);
        g.gain.exponentialRampToValueAtTime(0.001, st + 0.11);
        osc.connect(g); g.connect(this.ctx.destination);
        osc.start(st); osc.stop(st + 0.12);
      });
    } catch (e) {}
  }

  playSpecialCreate() {
    if (!this.enabled) return;
    try {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      [587.33, 783.99, 1174.66].forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        const st = t + idx * 0.045;
        osc.frequency.setValueAtTime(f, st);
        g.gain.setValueAtTime(0.13, st);
        g.gain.exponentialRampToValueAtTime(0.001, st + 0.13);
        osc.connect(g); g.connect(this.ctx.destination);
        osc.start(st); osc.stop(st + 0.14);
      });
    } catch (e) {}
  }

  playStripeBlast() {
    if (!this.enabled) return;
    try {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(980, t);
      osc.frequency.exponentialRampToValueAtTime(220, t + 0.22);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.23);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.24);
    } catch (e) {}
  }

  playBombBoom() {
    if (!this.enabled) return;
    try {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(36, t + 0.26);
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.27);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.28);
    } catch (e) {}
  }

  playRainbowZap() {
    if (!this.enabled) return;
    try {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      [440, 659, 880, 1175, 1568].forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        const st = t + i * 0.04;
        osc.frequency.setValueAtTime(f, st);
        osc.frequency.exponentialRampToValueAtTime(f * 1.4, st + 0.14);
        g.gain.setValueAtTime(0.11, st);
        g.gain.exponentialRampToValueAtTime(0.001, st + 0.16);
        osc.connect(g); g.connect(this.ctx.destination);
        osc.start(st); osc.stop(st + 0.17);
      });
    } catch (e) {}
  }

  playChocoSpread() {
    if (!this.enabled) return;
    try {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, t);
      osc.frequency.exponentialRampToValueAtTime(115, t + 0.08);
      osc.frequency.exponentialRampToValueAtTime(240, t + 0.15);
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.17);
    } catch (e) {}
  }

  playWin() {
    if (!this.enabled) return;
    this.unlock();
    try {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
      const times = [0, 0.09, 0.18, 0.28, 0.42, 0.52];
      const durs  = [0.1, 0.1, 0.12, 0.16, 0.1, 0.36];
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

  playLose() {
    if (!this.enabled) return;
    try {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      [392, 349.23, 311.13, 261.63].forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        const st = t + i * 0.14;
        osc.frequency.setValueAtTime(f, st);
        g.gain.setValueAtTime(0.14, st);
        g.gain.exponentialRampToValueAtTime(0.001, st + 0.18);
        osc.connect(g); g.connect(this.ctx.destination);
        osc.start(st); osc.stop(st + 0.2);
      });
    } catch (e) {}
  }
}

const audio = new CandyAudio();
