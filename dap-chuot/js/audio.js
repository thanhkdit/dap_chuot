'use strict';

/* -------------------------------------------------------------------
   1. HỆ THỐNG ÂM THANH RETRO WEB AUDIO API (TỐI ƯU REUSE NOISE BUFFER)
   ------------------------------------------------------------------- */
class RetroSound {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.enabled = true;
    this.lastWhackAt = 0;
    this.lastMissAt = 0;
  }

  unlock() {
    if (!this.enabled) return;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          // Tạo sẵn 1 buffer nhiễu 0.5s dùng lại vĩnh viễn — không cấp phát rác mỗi cú đập!
          const len = Math.floor(this.ctx.sampleRate * 0.5);
          const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
          const data = buf.getChannelData(0);
          for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
          this.noiseBuffer = buf;
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    } catch (e) { /* Bỏ qua nếu trình duyệt chặn audio */ }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.unlock();
      this.playUI();
    }
    return this.enabled;
  }

  playUI() {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(540, t);
      osc.frequency.exponentialRampToValueAtTime(920, t + 0.055);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.07);
    } catch (e) {}
  }

  playWhack(combo = 1, isNinja = false, isSandal = false) {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastWhackAt < 32) return;
    this.lastWhackAt = nowMs;
    this.unlock();
    if (!this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = isSandal ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(isSandal ? 380 : (isNinja ? 310 : 240), t);
      osc.frequency.exponentialRampToValueAtTime(isSandal ? 95 : 52, t + 0.095);
      g.gain.setValueAtTime(0.36, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.105);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.11);

      this._noise(isSandal ? 0.075 : 0.055, isSandal ? 2400 : 1500, isSandal ? 0.28 : 0.20);

      const sq = this.ctx.createOscillator();
      const sg = this.ctx.createGain();
      sq.type = 'sine';
      const f0 = Math.min(1850, 920 + combo * 24);
      sq.frequency.setValueAtTime(f0, t + 0.015);
      sq.frequency.exponentialRampToValueAtTime(f0 * 1.48, t + 0.06);
      sq.frequency.exponentialRampToValueAtTime(f0 * 0.85, t + 0.10);
      sg.gain.setValueAtTime(0.13, t + 0.015);
      sg.gain.exponentialRampToValueAtTime(0.001, t + 0.105);
      sq.connect(sg); sg.connect(this.ctx.destination);
      sq.start(t + 0.015); sq.stop(t + 0.11);
    } catch (e) {}
  }

  playGolden(isSandal = false) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    this.playWhack(12, true, isSandal);
    try {
      const t = this.ctx.currentTime;
      const notes = [659.25, 880, 1174.66, 1567.98, 2093];
      for (let idx = 0; idx < notes.length; idx++) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'square';
        const st = t + idx * 0.04;
        osc.frequency.setValueAtTime(notes[idx], st);
        g.gain.setValueAtTime(0.085, st);
        g.gain.exponentialRampToValueAtTime(0.001, st + 0.12);
        osc.connect(g); g.connect(this.ctx.destination);
        osc.start(st); osc.stop(st + 0.13);
      }
    } catch (e) {}
  }

  playMiss() {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastMissAt < 45) return;
    this.lastMissAt = nowMs;
    this.unlock();
    if (!this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, t);
      osc.frequency.linearRampToValueAtTime(105, t + 0.085);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.10);
      this._noise(0.04, 700, 0.10);
    } catch (e) {}
  }

  playBomb() {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(145, t);
      osc.frequency.exponentialRampToValueAtTime(22, t + 0.42);
      g.gain.setValueAtTime(0.42, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.46);
      this._noise(0.38, 420, 0.38);
    } catch (e) {}
  }

  playEscape() {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(480, t);
      osc.frequency.exponentialRampToValueAtTime(145, t + 0.22);
      g.gain.setValueAtTime(0.20, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.25);
    } catch (e) {}
  }

  playComboUp() {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      for (let i = 0; i < notes.length; i++) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        const st = t + i * 0.036;
        osc.frequency.setValueAtTime(notes[i], st);
        g.gain.setValueAtTime(0.13, st);
        g.gain.exponentialRampToValueAtTime(0.001, st + 0.16);
        osc.connect(g); g.connect(this.ctx.destination);
        osc.start(st); osc.stop(st + 0.17);
      }
    } catch (e) {}
  }

  playGameOver() {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const melody = [392.0, 349.23, 329.63, 293.66, 261.63];
      for (let i = 0; i < melody.length; i++) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'square';
        const st = t + i * 0.12;
        const dur = i === melody.length - 1 ? 0.34 : 0.11;
        osc.frequency.setValueAtTime(melody[i], st);
        if (i === melody.length - 1) {
          osc.frequency.linearRampToValueAtTime(melody[i] * 0.84, st + dur);
        }
        g.gain.setValueAtTime(0.11, st);
        g.gain.exponentialRampToValueAtTime(0.001, st + dur);
        osc.connect(g); g.connect(this.ctx.destination);
        osc.start(st); osc.stop(st + dur + 0.02);
      }
    } catch (e) {}
  }

  _noise(duration, cutoff, volume) {
    if (!this.ctx || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(cutoff, t);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    src.connect(flt); flt.connect(g); g.connect(this.ctx.destination);
    src.start(t); src.stop(t + duration);
  }
}
