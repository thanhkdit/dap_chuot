'use strict';

/* =======================================================================
   SINGLE-CONTEXT WEB AUDIO API SOUND EFFECTS FOR CỜ CÁ NGỰA
   Dice cup rattle, horse hop clacks, deploy fanfare, kick smack, crown & win
   ======================================================================= */
class LudoAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastAt = 0;
    this.lastBounceAt = 0;
    this.lastShakeAt = 0;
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

  noise(dur = 0.04, vol = 0.11, freq = 1400, delay = 0) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const t = this.ctx.currentTime + delay;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(freq, t);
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

  playHandGrab() {
    this.unlock();
    // Crisp tactile "chộp!" sound when gripping the die in hand
    this.noise(0.024, 0.08, 1300, 0);
    this.tone(280, 440, 0.055, 'triangle', 0.095, 0);
  }

  playDiceShakeTick(idx = 0, power = 0.5) {
    this.unlock();
    const now = performance.now();
    if (now - this.lastShakeAt < 65) return;
    this.lastShakeAt = now;

    // Crisp muffled hollow rattle inside cupped hand ("lọc cọc!") scaling with shake vigor
    const p = Math.max(0.15, Math.min(1, power));
    const fNoise = 1650 + p * 650 + (idx % 2) * 340 + Math.random() * 350;
    const fBody = 490 + p * 170 + (idx % 2) * 95 + Math.random() * 80;
    const vol = 0.06 + p * 0.055;
    this.noise(0.015, vol, fNoise, 0);
    this.tone(fBody, fBody * 0.58, 0.023, 'triangle', vol * 0.72, 0);
    // Tiny secondary echo click inside palm
    this.noise(0.010, vol * 0.52, fNoise + 420, 0.030);
  }

  playDiceRelease(power = 0.5) {
    this.unlock();
    // Crisp wrist-flick & fingers opening whoosh
    const p = Math.max(0.2, Math.min(1, power));
    this.noise(0.055, 0.055 + p * 0.045, 1100 + p * 650, 0);
    this.tone(460 + p * 180, 240, 0.05, 'sine', 0.05 + p * 0.03, 0);
  }

  playDiceShake() {
    this.playDiceShakeTick(0);
  }

  playDiceBounce(strength = 0.7, isSettleTap = false) {
    this.unlock();
    const now = performance.now();
    if (now - this.lastBounceAt < 28) return;
    this.lastBounceAt = now;

    const s = Math.max(0.16, Math.min(1, strength));
    if (isSettleTap) {
      // Subtle double micro-slap as the flat face settles flush on the board
      this.noise(0.011, 0.055 * s, 2600 + Math.random() * 500, 0);
      this.tone(860 + Math.random() * 140, 420, 0.016, 'triangle', 0.04 * s, 0);
      this.noise(0.009, 0.032 * s, 2900 + Math.random() * 400, 0.028);
      return;
    }

    // Layer 1: Hard acrylic/resin corner impact click ("cạch!")
    const clickFreq = 2200 + s * 1100 + Math.random() * 420;
    this.noise(0.012 + s * 0.008, 0.14 * s, clickFreq, 0);
    this.tone(980 + s * 460 + Math.random() * 160, 460, 0.02, 'triangle', 0.085 * s, 0);

    // Layer 2: Warm hollow wooden/cardboard board resonance ("cốc!")
    this.tone(215 + s * 65, 92, 0.042 + s * 0.018, 'sine', 0.13 * s, 0.002);
  }

  playDiceRoll() {
    this.playDiceShake();
  }

  playDiceLand(val) {
    this.unlock();
    if (val === 1 || val === 6) {
      // Bright celebratory shimmer for rolling 1 or 6 (ra quân / thêm lượt!)
      this.tone(523.25, 659.25, 0.08, 'triangle', 0.13, 0);
      this.tone(659.25, 783.99, 0.09, 'triangle', 0.13, 0.055);
      this.tone(783.99, 1046.5, 0.14, 'triangle', 0.14, 0.11);
    } else {
      // Soft crisp wooden confirm tap
      this.tone(390, 290, 0.05, 'triangle', 0.065, 0);
    }
  }

  playHop(stepIdx = 0) {
    this.unlock();
    const now = performance.now();
    if (now - this.lastAt < 45) return;
    this.lastAt = now;
    const base = 360 + (stepIdx % 6) * 45;
    this.tone(base, base * 1.25, 0.055, 'sine', 0.11);
  }

  playDeploy() {
    this.unlock();
    this.tone(440, 659.25, 0.08, 'triangle', 0.13, 0);
    this.tone(659.25, 880, 0.11, 'triangle', 0.13, 0.06);
  }

  playKick() {
    this.unlock();
    this.noise(0.08, 0.18, 850);
    this.tone(460, 110, 0.14, 'sawtooth', 0.14, 0);
    this.tone(740, 320, 0.1, 'triangle', 0.12, 0.04);
  }

  playHome() {
    this.unlock();
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, f * 1.03, 0.11, 'triangle', 0.13, i * 0.055);
    });
  }

  playPick() {
    this.unlock();
    this.tone(560, 780, 0.065, 'sine', 0.11);
  }

  playBlocked() {
    this.unlock();
    this.tone(190, 120, 0.1, 'square', 0.085);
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
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
      this.tone(f, f * 1.02, i === 5 ? 0.3 : 0.11, 'triangle', 0.14, i * 0.075);
    });
  }
}

const audio = new LudoAudio();
