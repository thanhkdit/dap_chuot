'use strict';

/* =========================================================================
   PICO XÓM TRỌ — WEB AUDIO API SYNTHESIZER
   100% procedural retro-cartoon sound effects, single AudioContext, throttled.
   ========================================================================= */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastPlayed = {};
    try {
      this.muted = localStorage.getItem('pico_xom_tro_muted') === '1';
    } catch (e) { /* ignore */ }
  }

  unlock() {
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

  setMuted(val) {
    this.muted = !!val;
    try {
      localStorage.setItem('pico_xom_tro_muted', this.muted ? '1' : '0');
    } catch (e) { /* ignore */ }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.unlock();
      this.playUI();
    }
    return this.muted;
  }

  canPlay(key, cooldownMs) {
    if (this.muted) return false;
    this.unlock();
    if (!this.ctx) return false;
    const now = performance.now();
    const prev = this.lastPlayed[key] || 0;
    if (now - prev < cooldownMs) return false;
    this.lastPlayed[key] = now;
    return true;
  }

  tone(freqStart, freqEnd, dur, type, vol, delay) {
    try {
      const ctx = this.ctx;
      const t0 = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(Math.max(40, freqStart), t0);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + dur);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol || 0.14, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch (e) { /* ignore */ }
  }

  noise(dur, vol, filterFreq, delay) {
    try {
      const ctx = this.ctx;
      const t0 = ctx.currentTime + (delay || 0);
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq || 900, t0);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol || 0.12, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    } catch (e) { /* ignore */ }
  }

  playUI() {
    if (!this.canPlay('ui', 45)) return;
    this.tone(540, 760, 0.08, 'triangle', 0.11);
  }

  playJoin() {
    if (!this.canPlay('join', 120)) return;
    this.tone(523, 523, 0.09, 'triangle', 0.12, 0);
    this.tone(659, 659, 0.09, 'triangle', 0.12, 0.07);
    this.tone(784, 880, 0.14, 'triangle', 0.14, 0.14);
  }

  playJump(pitchOffset) {
    if (!this.canPlay('jump', 55)) return;
    const p = 1 + (pitchOffset || 0) * 0.08;
    this.tone(250 * p, 560 * p, 0.13, 'square', 0.075);
    this.tone(330 * p, 680 * p, 0.11, 'triangle', 0.085);
  }

  playHeadBonk() {
    if (!this.canPlay('bonk', 70)) return;
    this.tone(320, 480, 0.07, 'sine', 0.11);
    this.tone(520, 420, 0.06, 'triangle', 0.08, 0.03);
  }

  playSpring() {
    if (!this.canPlay('spring', 90)) return;
    this.tone(180, 780, 0.22, 'sawtooth', 0.08);
    this.tone(260, 960, 0.24, 'triangle', 0.12, 0.02);
  }

  playButton(isOn) {
    if (!this.canPlay('btn', 70)) return;
    if (isOn) {
      this.tone(420, 720, 0.09, 'square', 0.07);
    } else {
      this.tone(480, 300, 0.08, 'triangle', 0.07);
    }
  }

  playLatch() {
    if (!this.canPlay('latch', 140)) return;
    this.tone(523, 523, 0.09, 'triangle', 0.13, 0);
    this.tone(659, 659, 0.09, 'triangle', 0.13, 0.08);
    this.tone(784, 1046, 0.18, 'triangle', 0.15, 0.16);
  }

  playPush() {
    if (!this.canPlay('push', 130)) return;
    this.noise(0.08, 0.055, 320);
  }

  playCrumble() {
    if (!this.canPlay('crumble', 110)) return;
    this.noise(0.14, 0.09, 520);
    this.tone(210, 95, 0.14, 'sawtooth', 0.06);
  }

  playKey() {
    if (!this.canPlay('key', 150)) return;
    this.tone(784, 784, 0.09, 'triangle', 0.13, 0);
    this.tone(1046, 1046, 0.09, 'triangle', 0.14, 0.07);
    this.tone(1318, 1568, 0.22, 'sine', 0.15, 0.14);
  }

  playUnlock() {
    if (!this.canPlay('unlock', 180)) return;
    this.tone(440, 554, 0.09, 'square', 0.08, 0);
    this.tone(554, 659, 0.09, 'square', 0.08, 0.08);
    this.tone(659, 880, 0.2, 'triangle', 0.14, 0.16);
  }

  playDoorIn() {
    if (!this.canPlay('door', 80)) return;
    this.tone(460, 780, 0.12, 'triangle', 0.12);
    this.tone(680, 980, 0.1, 'sine', 0.09, 0.05);
  }

  playEmote() {
    if (!this.canPlay('emote', 120)) return;
    this.tone(620, 880, 0.07, 'sine', 0.1);
    this.tone(880, 1020, 0.07, 'triangle', 0.09, 0.05);
  }

  playZap() {
    if (!this.canPlay('zap', 180)) return;
    this.noise(0.28, 0.14, 1800);
    this.tone(140, 620, 0.08, 'sawtooth', 0.11, 0);
    this.tone(580, 120, 0.1, 'sawtooth', 0.11, 0.08);
    this.tone(160, 520, 0.1, 'square', 0.09, 0.17);
  }

  playSplash() {
    if (!this.canPlay('splash', 180)) return;
    this.noise(0.26, 0.15, 680);
    this.tone(360, 120, 0.22, 'sine', 0.12);
  }

  playStageClear() {
    if (!this.canPlay('clear', 300)) return;
    const notes = [523, 659, 784, 1046, 880, 1046];
    const times = [0, 0.09, 0.18, 0.28, 0.42, 0.52];
    const durs  = [0.09, 0.09, 0.1, 0.14, 0.1, 0.34];
    for (let i = 0; i < notes.length; i++) {
      this.tone(notes[i], notes[i], durs[i], 'triangle', 0.14, times[i]);
      this.tone(notes[i] * 0.5, notes[i] * 0.5, durs[i], 'sine', 0.07, times[i]);
    }
  }

  playAllClear() {
    if (!this.canPlay('allclear', 400)) return;
    const notes = [523, 659, 784, 1046, 988, 1046, 1318, 1568];
    const times = [0, 0.09, 0.18, 0.27, 0.40, 0.50, 0.62, 0.76];
    const durs  = [0.09, 0.09, 0.09, 0.13, 0.1, 0.12, 0.14, 0.42];
    for (let i = 0; i < notes.length; i++) {
      this.tone(notes[i], notes[i], durs[i], 'triangle', 0.15, times[i]);
    }
  }
}

const audio = new SoundEngine();
