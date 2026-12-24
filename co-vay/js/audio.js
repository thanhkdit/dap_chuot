'use strict';

/* =======================================================================
   SINGLE-CONTEXT WEB AUDIO API SOUND EFFECTS FOR CỜ VÂY
   Authentic crisp stone-on-goban "Pạch!" + multi-stone capture chime
   ======================================================================= */
class GoAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastPlayedAt = 0;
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

  noiseBurst(dur = 0.04, vol = 0.12, bandpass = 1400, delay = 0) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const t = this.ctx.currentTime + delay;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(bandpass, t);
      flt.Q.setValueAtTime(1.4, t);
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

  // Crisp Go stone snap ("Pạch!")
  playPlace(side) {
    this.unlock();
    const now = performance.now();
    if (now - this.lastPlayedAt < 40) return;
    this.lastPlayedAt = now;
    if (side === 'B') {
      this.tone(240, 95, 0.055, 'triangle', 0.16);
      this.noiseBurst(0.032, 0.16, 1650);
    } else {
      this.tone(290, 125, 0.055, 'triangle', 0.15);
      this.noiseBurst(0.032, 0.15, 2000);
    }
  }

  // Satisfying multi-stone scoop chime
  playCapture(count = 1) {
    this.unlock();
    this.noiseBurst(0.05, 0.17, 1300);
    const notes = count >= 3 ? [523.25, 659.25, 880] : [493.88, 739.99];
    notes.forEach((f, i) => {
      this.tone(f, f * 1.06, 0.1, 'triangle', 0.13, i * 0.045);
    });
  }

  playAtari() {
    this.unlock();
    this.tone(620, 560, 0.12, 'sawtooth', 0.09, 0);
    this.tone(840, 740, 0.14, 'triangle', 0.11, 0.06);
  }

  playInvalid() {
    this.unlock();
    this.tone(180, 110, 0.11, 'square', 0.085);
  }

  playPass() {
    this.unlock();
    this.tone(392, 330, 0.1, 'sine', 0.11);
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
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this.tone(f, f * 1.02, i === 4 ? 0.28 : 0.11, 'triangle', 0.14, i * 0.075);
    });
  }

  playLose() {
    this.unlock();
    [392, 349.23, 311.13, 261.63].forEach((f, i) => {
      this.tone(f, f * 0.96, 0.18, 'square', 0.085, i * 0.12);
    });
  }
}

const audio = new GoAudio();
