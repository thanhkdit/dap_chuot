'use strict';

/* =======================================================================
   1. RETRO WEB AUDIO API SOUND EFFECTS
   Synthesizes hover blips, UI clicks, randomizer ticks, and launch chime.
   ======================================================================= */
class PortalAudio {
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
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    } catch (e) { /* Ignore audio restrictions */ }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.unlock();
      this.playClick();
    }
    return this.enabled;
  }

  playHover() {
    if (!this.enabled) return;
    try {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, t);
      osc.frequency.exponentialRampToValueAtTime(840, t + 0.04);
      g.gain.setValueAtTime(0.05, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.05);
    } catch (e) { /* Ignore */ }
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
      osc.frequency.setValueAtTime(480, t);
      osc.frequency.exponentialRampToValueAtTime(920, t + 0.055);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.07);
    } catch (e) { /* Ignore */ }
  }

  playSpinTick(step) {
    if (!this.enabled) return;
    this.unlock();
    try {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(420 + (step % 4) * 90, t);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.055);
    } catch (e) { /* Ignore */ }
  }

  playLaunch() {
    if (!this.enabled) return;
    this.unlock();
    try {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      [523.25, 659.25, 1046.5].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        const st = t + idx * 0.05;
        osc.frequency.setValueAtTime(freq, st);
        g.gain.setValueAtTime(0.14, st);
        g.gain.exponentialRampToValueAtTime(0.001, st + 0.14);
        osc.connect(g); g.connect(this.ctx.destination);
        osc.start(st); osc.stop(st + 0.15);
      });
    } catch (e) { /* Ignore */ }
  }
}

const audio = new PortalAudio();
