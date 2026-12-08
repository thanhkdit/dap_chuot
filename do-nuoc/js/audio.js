'use strict';

/* =======================================================================
   2. SYNTHESIZED WEB AUDIO API SOUND ENGINE (Throttled & Safe)
   ======================================================================= */
class WaterAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastGlugTime = 0;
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
    } catch (e) { /* ignore */ }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.unlock();
      this.playGlassClink(740);
    }
    return this.enabled;
  }

  playGlassClink(freq) {
    if (!this.enabled) return;
    this.unlock();
    try {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq || 880, t);
      osc.frequency.exponentialRampToValueAtTime((freq || 880) * 1.18, t + 0.055);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.12);
    } catch (e) { /* ignore */ }
  }

  playPutDown() {
    if (!this.enabled) return;
    this.unlock();
    try {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, t);
      osc.frequency.exponentialRampToValueAtTime(240, t + 0.06);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.075);
    } catch (e) { /* ignore */ }
  }

  playGlug(progress) {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastGlugTime < 68) return;
    this.lastGlugTime = nowMs;
    this.unlock();
    try {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const baseFreq = 290 + progress * 340 + (Math.random() - 0.5) * 45;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * 0.78, t);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.42, t + 0.06);
      g.gain.setValueAtTime(0.085, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.068);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.072);
    } catch (e) { /* ignore */ }
  }

  playError() {
    if (!this.enabled) return;
    this.unlock();
    try {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, t);
      osc.frequency.exponentialRampToValueAtTime(120, t + 0.13);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.145);
    } catch (e) { /* ignore */ }
  }

  playTubeComplete() {
    if (!this.enabled) return;
    this.unlock();
    try {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      for (let i = 0; i < notes.length; i++) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const st = t + i * 0.055;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(notes[i], st);
        g.gain.setValueAtTime(0.13, st);
        g.gain.exponentialRampToValueAtTime(0.001, st + 0.22);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(st);
        osc.stop(st + 0.24);
      }
    } catch (e) { /* ignore */ }
  }

  playWinFanfare() {
    if (!this.enabled) return;
    this.unlock();
    try {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const melody = [
        { f: 523.25, d: 0.00, l: 0.14 },
        { f: 659.25, d: 0.10, l: 0.14 },
        { f: 783.99, d: 0.20, l: 0.14 },
        { f: 1046.5, d: 0.32, l: 0.28 },
        { f: 880.00, d: 0.48, l: 0.14 },
        { f: 1046.5, d: 0.60, l: 0.42 }
      ];
      for (let i = 0; i < melody.length; i++) {
        const m = melody[i];
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const st = t + m.d;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(m.f, st);
        g.gain.setValueAtTime(0.14, st);
        g.gain.exponentialRampToValueAtTime(0.001, st + m.l);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(st);
        osc.stop(st + m.l + 0.02);
      }
    } catch (e) { /* ignore */ }
  }
}

const audio = new WaterAudio();
