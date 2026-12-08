'use strict';

/* =======================================================================
   1. RETRO WEB AUDIO API SOUND SYNTHESIZER
   Synthesizes tile select blip, combo-scaled electric zap + chime,
   mismatch buzzer, shuffle whoosh, hint twinkle, level clear fanfare,
   and game over descending jingle.
   ======================================================================= */
class RetroAudio {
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
      this.playSelect();
    }
    return this.enabled;
  }

  playSelect() {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(580, t);
    osc.frequency.exponentialRampToValueAtTime(880, t + 0.05);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.065);
  }

  playMatch(combo = 1) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const semitoneBoost = Math.pow(1.06, Math.min(combo - 1, 12));

    // Electric zap crackle
    this._noise(t, 0.075, 2400, 0.16);

    // Cheerful 2-note chime scaling up with combo
    [523.25, 783.99].forEach((baseFreq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const st = t + i * 0.055;
      osc.frequency.setValueAtTime(baseFreq * semitoneBoost, st);
      g.gain.setValueAtTime(0.18, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.16);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(st); osc.stop(st + 0.17);
    });
  }

  playMismatch() {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(175, t);
    osc.frequency.linearRampToValueAtTime(120, t + 0.13);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.15);
  }

  playShuffle() {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._noise(t, 0.22, 1100, 0.18);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, t);
    osc.frequency.exponentialRampToValueAtTime(640, t + 0.18);
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.21);
  }

  playHint() {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [880, 1174.66, 1567.98].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const st = t + i * 0.045;
      osc.frequency.setValueAtTime(f, st);
      g.gain.setValueAtTime(0.12, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.14);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(st); osc.stop(st + 0.15);
    });
  }

  playLevelClear() {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      const st = t + i * 0.09;
      const dur = i === 3 ? 0.32 : 0.1;
      osc.frequency.setValueAtTime(f, st);
      g.gain.setValueAtTime(0.11, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + dur);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(st); osc.stop(st + dur + 0.02);
    });
  }

  playGameOver() {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [392, 349.23, 329.63, 261.63].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      const st = t + i * 0.12;
      const dur = i === 3 ? 0.34 : 0.11;
      osc.frequency.setValueAtTime(f, st);
      g.gain.setValueAtTime(0.11, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + dur);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(st); osc.stop(st + dur + 0.02);
    });
  }

  _noise(start, dur, cutoff, vol) {
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(cutoff, start);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + dur);
    src.connect(flt); flt.connect(g); g.connect(this.ctx.destination);
    src.start(start); src.stop(start + dur);
  }
}
