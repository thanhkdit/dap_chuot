'use strict';

/* =======================================================================
   1. RETRO WEB AUDIO API SOUND SYNTHESIZER
   Generates jump pop, point chime, cartoon electrocution buzz/zap, and
   game-over jingle completely procedurally.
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
    } catch (e) { /* Ignore audio context errors */ }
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
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(840, t + 0.05);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.065);
  }

  // Bouncy cartoon jump pop
  playJump() {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(560, t + 0.09);
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.11);
  }

  // Crisp 2-note retro score chime
  playPoint() {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const notes = [880, 1318.5];
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const st = t + idx * 0.06;
      osc.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(0.18, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.14);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(st); osc.stop(st + 0.15);
    });
  }

  // Classic cartoon high-voltage electrocution buzz + crackling zap bursts
  playElectrocute() {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const dur = 0.82;

    // Modulated sawtooth + square 60Hz/120Hz electric hum
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const master = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(115, t);
    osc2.frequency.setValueAtTime(173, t);

    // Rapid frequency jitter for cartoon zap texture
    lfo.type = 'square';
    lfo.frequency.setValueAtTime(28, t);
    lfoGain.gain.setValueAtTime(55, t);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
    lfoGain.connect(osc2.frequency);

    master.gain.setValueAtTime(0.24, t);
    master.gain.setValueAtTime(0.26, t + 0.6);
    master.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc1.connect(master);
    osc2.connect(master);
    master.connect(this.ctx.destination);

    osc1.start(t); osc2.start(t); lfo.start(t);
    osc1.stop(t + dur); osc2.stop(t + dur); lfo.stop(t + dur);

    // High-frequency electric crackle noise bursts
    for (let i = 0; i < 6; i++) {
      this._noiseBurst(t + i * 0.125, 0.08, 2800, 0.22);
    }
  }

  // Comical descending game-over jingle
  playGameOver() {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const melody = [392, 349.23, 311.13, 261.63];
    melody.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      const st = t + idx * 0.11;
      const len = idx === melody.length - 1 ? 0.3 : 0.1;
      osc.frequency.setValueAtTime(f, st);
      g.gain.setValueAtTime(0.11, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + len);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(st); osc.stop(st + len + 0.02);
    });
  }

  _noiseBurst(startTime, duration, cutoff, volume) {
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(cutoff, startTime);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(volume, startTime);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    src.connect(flt); flt.connect(g); g.connect(this.ctx.destination);
    src.start(startTime); src.stop(startTime + duration);
  }
}
