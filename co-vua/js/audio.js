'use strict';

/* =======================================================================
   SINGLE-CONTEXT WEB AUDIO API SOUND EFFECTS FOR CỜ VUA
   ======================================================================= */
class ChessAudio {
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
      this.tone(560, 840, 0.06, 'triangle', 0.12);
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

  noiseBurst(dur = 0.05, vol = 0.1, highpass = 700, delay = 0) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const t = this.ctx.currentTime + delay;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'highpass';
      flt.frequency.setValueAtTime(highpass, t);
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

  playSelect() {
    this.unlock();
    const now = performance.now();
    if (now - this.lastPlayedAt < 45) return;
    this.lastPlayedAt = now;
    this.tone(520, 700, 0.045, 'sine', 0.08);
  }

  playMove() {
    this.unlock();
    this.tone(280, 140, 0.065, 'triangle', 0.15);
    this.noiseBurst(0.03, 0.08, 1000);
  }

  playCapture() {
    this.unlock();
    this.tone(400, 130, 0.1, 'sawtooth', 0.13);
    this.tone(660, 290, 0.08, 'triangle', 0.12, 0.02);
    this.noiseBurst(0.07, 0.15, 750);
  }

  playCastle() {
    this.unlock();
    this.tone(290, 160, 0.06, 'triangle', 0.13, 0);
    this.tone(360, 210, 0.07, 'triangle', 0.13, 0.08);
    this.noiseBurst(0.04, 0.08, 900, 0.08);
  }

  playPromote() {
    this.unlock();
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, f * 1.03, 0.1, 'triangle', 0.13, i * 0.055);
    });
  }

  playCheck() {
    this.unlock();
    this.tone(622.25, 587.33, 0.15, 'sawtooth', 0.13, 0);
    this.tone(932.33, 830.61, 0.22, 'triangle', 0.15, 0.07);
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

  playPremove() {
    this.unlock();
    this.tone(620, 880, 0.055, 'sine', 0.085);
  }

  playDraw() {
    this.unlock();
    const now = performance.now();
    if (now - this.lastPlayedAt < 50) return;
    this.lastPlayedAt = now;
    this.tone(740, 880, 0.04, 'sine', 0.06);
  }

  playTick() {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = performance.now();
    if (now - this.lastPlayedAt < 180) return;
    this.lastPlayedAt = now;
    this.tone(860, 620, 0.04, 'triangle', 0.075);
  }

  playTimeout() {
    this.unlock();
    this.tone(520, 380, 0.18, 'sawtooth', 0.13, 0);
    this.tone(380, 220, 0.26, 'sawtooth', 0.13, 0.16);
  }

  // Crisp mechanical chess-clock seesaw "CLACK!"
  playClockPunch() {
    this.unlock();
    this.noiseBurst(0.032, 0.16, 1600, 0);
    this.tone(420, 165, 0.045, 'triangle', 0.16, 0);
    this.tone(190, 95, 0.05, 'sine', 0.14, 0.012);
  }
}

const audio = new ChessAudio();
