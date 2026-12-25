'use strict';

/* =========================================================================
   WEB AUDIO API SYNTHESIZER — CHÚ KHỈ BUỒN XÓM TRỌ
   Single shared AudioContext, throttled triggers, crisp 2000s Flash SFX.
   ========================================================================= */
const audio = (function () {
  let ctx = null;
  let muted = false;
  const lastPlayed = {};

  function getCtx() {
    if (muted) return null;
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      return ctx;
    } catch (e) {
      return null;
    }
  }

  function throttle(key, ms) {
    const now = performance.now();
    if (lastPlayed[key] && now - lastPlayed[key] < ms) return false;
    lastPlayed[key] = now;
    return true;
  }

  function tone(freq, dur, type, vol, delay, slideTo) {
    const c = getCtx();
    if (!c) return;
    try {
      const t0 = c.currentTime + (delay || 0);
      const t1 = t0 + dur;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t1);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol || 0.14, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t1);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t0);
      osc.stop(t1 + 0.02);
    } catch (e) { /* ignore */ }
  }

  function noise(dur, vol, delay, highpass) {
    const c = getCtx();
    if (!c) return;
    try {
      const t0 = c.currentTime + (delay || 0);
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = highpass ? 'highpass' : 'bandpass';
      filter.frequency.setValueAtTime(highpass || 1100, t0);
      const gain = c.createGain();
      gain.gain.setValueAtTime(vol || 0.16, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    } catch (e) { /* ignore */ }
  }

  return {
    unlock() {
      getCtx();
    },
    isMuted() {
      return muted;
    },
    toggle() {
      muted = !muted;
      if (!muted) {
        this.playClick();
      }
      return !muted;
    },
    playClick() {
      if (!throttle('click', 45)) return;
      tone(520, 0.055, 'triangle', 0.11, 0, 740);
    },
    playDial() {
      if (!throttle('dial', 40)) return;
      tone(420, 0.045, 'square', 0.07, 0, 560);
    },
    playPickup() {
      if (!throttle('pickup', 70)) return;
      tone(523, 0.08, 'triangle', 0.14, 0, 659);
      tone(784, 0.13, 'triangle', 0.14, 0.06, 1046);
    },
    playCombine() {
      if (!throttle('combine', 120)) return;
      tone(440, 0.09, 'triangle', 0.14, 0);
      tone(554, 0.09, 'triangle', 0.14, 0.07);
      tone(659, 0.09, 'triangle', 0.14, 0.14);
      tone(880, 0.22, 'sine', 0.16, 0.21);
    },
    playMiniMonkey() {
      if (!throttle('mini', 100)) return;
      // Cute monkey "Ooh-ooh-aah!" chirpy arpeggio
      tone(680, 0.07, 'sine', 0.14, 0, 960);
      tone(760, 0.07, 'sine', 0.14, 0.08, 1120);
      tone(980, 0.16, 'triangle', 0.16, 0.16, 1380);
    },
    playUnlock() {
      if (!throttle('unlock', 120)) return;
      noise(0.06, 0.12, 0, 1800);
      tone(587, 0.09, 'triangle', 0.14, 0.03);
      tone(880, 0.18, 'triangle', 0.16, 0.1);
    },
    playSlap() {
      if (!throttle('slap', 90)) return;
      // Classic Dép Tông Lào "CHÁT!"
      noise(0.11, 0.24, 0, 900);
      tone(240, 0.09, 'sawtooth', 0.14, 0, 80);
    },
    playZap() {
      if (!throttle('zap', 120)) return;
      noise(0.16, 0.18, 0, 2200);
      tone(190, 0.16, 'sawtooth', 0.12, 0, 95);
      tone(640, 0.12, 'square', 0.08, 0.04, 180);
    },
    playPump() {
      if (!throttle('pump', 75)) return;
      noise(0.09, 0.14, 0, 1400);
      tone(280, 0.08, 'sine', 0.1, 0, 520);
    },
    playWrong() {
      if (!throttle('wrong', 120)) return;
      tone(260, 0.11, 'sawtooth', 0.1, 0, 175);
      tone(190, 0.14, 'sawtooth', 0.1, 0.1, 135);
    },
    playHint() {
      if (!throttle('hint', 150)) return;
      tone(660, 0.09, 'sine', 0.12, 0);
      tone(880, 0.16, 'sine', 0.13, 0.08);
    },
    playNote(idx) {
      const notes = [523.25, 587.33, 659.25, 783.99, 880.0];
      const f = notes[idx % notes.length];
      tone(f, 0.22, 'triangle', 0.15, 0);
    },
    playFirework() {
      if (!throttle('fw', 90)) return;
      tone(240, 0.18, 'sine', 0.09, 0, 920);
      noise(0.24, 0.2, 0.14, 650);
      tone(780, 0.14, 'triangle', 0.09, 0.16, 420);
    },
    playWin() {
      if (!throttle('win', 300)) return;
      // Happy Monkey giggle + 2000s victory fanfare!
      const melody = [
        [523.25, 0.11, 0.00],
        [659.25, 0.11, 0.10],
        [783.99, 0.11, 0.20],
        [1046.5, 0.24, 0.31],
        [880.00, 0.10, 0.56],
        [1046.5, 0.38, 0.67]
      ];
      melody.forEach(n => {
        tone(n[0], n[1], 'triangle', 0.16, n[2]);
        tone(n[0] * 0.5, n[1], 'sine', 0.08, n[2]);
      });
    }
  };
})();
