'use strict';

/* =======================================================================
   1. RETRO 2000s COMEDY WEB AUDIO API SYNTHESIZER
   Includes cartoon sandal slap "CHÁT!", fart/squish for poop, classic
   flappy-boy electrocution buzz, coin cha-ching, and shop chimes!
   ======================================================================= */
class ComedyAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastReelTick = 0;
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
      this.playTone(580, 880, 0.06, 'triangle', 0.13);
    }
    return this.enabled;
  }

  playTone(f1, f2, dur, type = 'triangle', vol = 0.12, delay = 0) {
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
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + dur + 0.015);
    } catch (e) {}
  }

  playShoot() {
    this.unlock();
    this.playTone(520, 220, 0.12, 'sawtooth', 0.1);
    this.playTone(300, 150, 0.1, 'triangle', 0.12, 0.02);
  }

  playGrab(item) {
    if (item.isPoop) {
      // Comical squishy splat sound when hooking poop!
      this.playTone(190, 72, 0.19, 'sawtooth', 0.16);
      this.playTone(125, 58, 0.22, 'square', 0.09, 0.03);
    } else if (item.valuable) {
      this.playTone(520, 780, 0.08, 'triangle', 0.15);
      this.playTone(780, 1080, 0.1, 'sine', 0.13, 0.05);
    } else {
      this.playTone(165, 95, 0.14, 'square', 0.12);
    }
  }

  playReelTick(heavy) {
    const now = performance.now();
    if (now - this.lastReelTick < (heavy ? 180 : 105)) return;
    this.lastReelTick = now;
    this.playTone(heavy ? 175 : 340, heavy ? 140 : 410, 0.04, 'triangle', 0.055);
  }

  // Whoosh of spinning sandal flying down the rope
  playSandalThrow() {
    this.unlock();
    this.playTone(320, 780, 0.09, 'sine', 0.14, 0);
    this.playTone(780, 380, 0.09, 'sine', 0.12, 0.08);
  }

  // Crisp loud comic SLAP "CHÁT!!" when sandal smashes poop/concrete!
  playSandalSlap() {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const t = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * 0.18);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(1600, t);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.38, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      src.connect(flt); flt.connect(g); g.connect(this.ctx.destination);
      src.start(t);

      this.playTone(260, 75, 0.14, 'triangle', 0.2);
    } catch (e) {}
  }

  // Classic flappy-boy cartoon high-voltage electrocution buzz!
  playElectrocute() {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const t = this.ctx.currentTime;
      const dur = 0.68;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const master = this.ctx.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'square';
      osc1.frequency.setValueAtTime(115, t);
      osc2.frequency.setValueAtTime(175, t);

      lfo.type = 'square';
      lfo.frequency.setValueAtTime(28, t);
      lfoGain.gain.setValueAtTime(55, t);
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);
      lfoGain.connect(osc2.frequency);

      master.gain.setValueAtTime(0.22, t);
      master.gain.exponentialRampToValueAtTime(0.001, t + dur);

      osc1.connect(master); osc2.connect(master);
      master.connect(this.ctx.destination);
      osc1.start(t); osc2.start(t); lfo.start(t);
      osc1.stop(t + dur); osc2.stop(t + dur); lfo.stop(t + dur);
    } catch (e) {}
  }

  playCollect(val) {
    if (val >= 500) {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this.playTone(f, f * 1.02, 0.14, 'triangle', 0.14, i * 0.055);
      });
    } else if (val >= 100) {
      this.playTone(620, 740, 0.08, 'triangle', 0.13, 0);
      this.playTone(920, 1020, 0.13, 'triangle', 0.14, 0.06);
    } else {
      // Sad trombone-ish tiny blip for collecting poop/junk
      this.playTone(230, 165, 0.15, 'sawtooth', 0.1);
    }
  }

  playBuy() {
    this.unlock();
    this.playTone(659.25, 659.25, 0.07, 'triangle', 0.14, 0);
    this.playTone(987.77, 1046.5, 0.14, 'triangle', 0.15, 0.06);
  }

  playError() {
    this.unlock();
    this.playTone(210, 145, 0.14, 'sawtooth', 0.12);
  }

  playStageClear() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.085, 0.17, 0.26, 0.39, 0.49];
    notes.forEach((f, i) => {
      this.playTone(f, f, i === 5 ? 0.28 : 0.1, 'triangle', 0.15, times[i]);
    });
  }

  playGameOver() {
    [392, 349.23, 311.13, 261.63].forEach((f, i) => {
      this.playTone(f, f * 0.96, 0.22, 'square', 0.1, i * 0.14);
    });
  }

  playTickUrgent() {
    this.playTone(880, 660, 0.05, 'square', 0.06);
  }
}

const audio = new ComedyAudio();
