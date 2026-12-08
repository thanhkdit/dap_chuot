'use strict';

/* =======================================================================
   2. WEB AUDIO API TEMPLE SOUND ENGINE (Single Context, Throttled)
   ======================================================================= */
class TempleAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastWoodTime = 0;
    this.lastBellTime = 0;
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
      this.playWoodblock();
    }
    return this.enabled;
  }

  // Crisp hollow wooden fish (Mõ) knock: "cốc!"
  playWoodblock(isRemote) {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastWoodTime < (isRemote ? 120 : 55)) return;
    this.lastWoodTime = nowMs;
    this.unlock();
    try {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const pitch = 720 + (Math.random() - 0.5) * 35;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch, t);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.68, t + 0.065);
      const vol = isRemote ? 0.05 : 0.17;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.09);
    } catch (e) { /* ignore */ }
  }

  // Deep resonant bronze temple bell: "BOONG~"
  playTempleBell(isRemote) {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastBellTime < (isRemote ? 400 : 180)) return;
    this.lastBellTime = nowMs;
    this.unlock();
    try {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const partials = [
        { f: 196.0, gain: 0.14, dur: 1.9 },
        { f: 393.5, gain: 0.08, dur: 1.45 },
        { f: 589.0, gain: 0.045, dur: 1.0 },
        { f: 786.0, gain: 0.025, dur: 0.65 }
      ];
      const scale = isRemote ? 0.45 : 1.0;
      for (let i = 0; i < partials.length; i++) {
        const p = partials[i];
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(p.f, t);
        g.gain.setValueAtTime(p.gain * scale, t);
        g.gain.exponentialRampToValueAtTime(0.0008, t + p.dur);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + p.dur + 0.03);
      }
    } catch (e) { /* ignore */ }
  }

  // Pentatonic blessing chime on prayer / offering completion
  playBlessingChime() {
    if (!this.enabled) return;
    this.unlock();
    try {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
      for (let i = 0; i < notes.length; i++) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const st = t + i * 0.075;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(notes[i], st);
        g.gain.setValueAtTime(0.11, st);
        g.gain.exponentialRampToValueAtTime(0.001, st + 0.36);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(st);
        osc.stop(st + 0.38);
      }
    } catch (e) { /* ignore */ }
  }

  playShakeTube() {
    if (!this.enabled) return;
    this.unlock();
    try {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      for (let i = 0; i < 6; i++) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const st = t + i * 0.065;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(480 + (i % 3) * 140, st);
        g.gain.setValueAtTime(0.08, st);
        g.gain.exponentialRampToValueAtTime(0.001, st + 0.045);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(st);
        osc.stop(st + 0.05);
      }
    } catch (e) { /* ignore */ }
  }
}

const audio = new TempleAudio();
