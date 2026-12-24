'use strict';

/* =========================================================================
   TIỆM BÁNH & TRÀ SỮA XÓM TRỌ — WEB AUDIO API SYNTHESIZER + COZY CAFÉ BGM
   Single AudioContext, throttled SFX, lightweight scheduled BGM.
   ========================================================================= */

const audio = (function () {
  let ctx = null;
  let sfxOn = true;
  let bgmOn = true;
  let lastPlay = {};
  let bgmTimer = null;
  let bgmStep = 0;
  let bgmFever = false;
  let bgmRunning = false;

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function unlock() {
    try {
      ensureCtx();
    } catch (e) {}
  }

  function canPlay(key, minGapMs) {
    if (!sfxOn) return false;
    const now = performance.now();
    if (lastPlay[key] && now - lastPlay[key] < minGapMs) return false;
    lastPlay[key] = now;
    return true;
  }

  function playTone(freq, endFreq, dur, type, vol, delay) {
    try {
      const c = ensureCtx();
      if (!c) return;
      const t0 = c.currentTime + (delay || 0);
      const t1 = t0 + dur;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t1);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol || 0.14, t0 + Math.min(0.015, dur * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0001, t1);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t0);
      osc.stop(t1 + 0.01);
    } catch (e) {}
  }

  function playNoise(dur, vol, highpassFreq, delay) {
    try {
      const c = ensureCtx();
      if (!c) return;
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = highpassFreq || 1800;
      filter.Q.value = 1.4;
      const gain = c.createGain();
      const t0 = c.currentTime + (delay || 0);
      gain.gain.setValueAtTime(vol || 0.08, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);
      src.start(t0);
      src.stop(t0 + dur + 0.01);
    } catch (e) {}
  }

  /* ---- COZY BOUTIQUE CAFÉ BGM (Lightweight Web Audio Arpeggio) ---- */
  const MELODY_NORMAL = [523.25, 659.25, 783.99, 659.25, 587.33, 739.99, 880.0, 783.99, 523.25, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25, 587.33];
  const BASS_NORMAL   = [261.63, 0, 196.0, 0, 293.66, 0, 220.0, 0, 261.63, 0, 246.94, 0, 220.0, 0, 196.0, 0];

  function scheduleBgmTick() {
    if (!bgmRunning) return;
    if (bgmOn && sfxOn && ctx && ctx.state === 'running') {
      const idx = bgmStep % MELODY_NORMAL.length;
      const mult = bgmFever ? 1.122 : 1.0; // subtle uplifting key shift during Fever!
      const mNote = MELODY_NORMAL[idx] * mult;
      const bNote = BASS_NORMAL[idx] * mult;
      playTone(mNote, mNote * 1.002, 0.16, bgmFever ? 'triangle' : 'sine', bgmFever ? 0.045 : 0.032, 0);
      if (bNote > 0) {
        playTone(bNote, bNote, 0.22, 'triangle', 0.038, 0);
      }
      if (bgmFever && idx % 2 === 1) {
        playNoise(0.035, 0.018, 5200, 0);
      }
      bgmStep++;
    }
    const intervalMs = bgmFever ? 195 : 275;
    bgmTimer = setTimeout(scheduleBgmTick, intervalMs);
  }

  function startBgm(isFever) {
    bgmFever = !!isFever;
    if (bgmRunning) return;
    bgmRunning = true;
    scheduleBgmTick();
  }

  function setFeverBgm(isFever) {
    bgmFever = !!isFever;
  }

  function stopBgm() {
    bgmRunning = false;
    if (bgmTimer) {
      clearTimeout(bgmTimer);
      bgmTimer = null;
    }
  }

  return {
    unlock: unlock,
    isSfxOn: function () { return sfxOn; },
    isBgmOn: function () { return bgmOn; },
    toggleSfx: function () {
      sfxOn = !sfxOn;
      if (sfxOn) this.playClick();
      return sfxOn;
    },
    toggleBgm: function () {
      bgmOn = !bgmOn;
      if (bgmOn) this.playClick();
      return bgmOn;
    },
    startBgm: startBgm,
    setFeverBgm: setFeverBgm,
    stopBgm: stopBgm,

    playClick: function () {
      if (!canPlay('click', 45)) return;
      playTone(540, 740, 0.06, 'triangle', 0.1, 0);
    },

    playPourTick: function (pct) {
      if (!canPlay('pour', 95)) return;
      const base = 310 + pct * 380;
      playTone(base, base + 95, 0.065, 'sine', 0.075, 0);
    },

    playSweetSpot: function () {
      if (!canPlay('sweet', 90)) return;
      playTone(784, 784, 0.09, 'triangle', 0.16, 0);
      playTone(1046.5, 1046.5, 0.11, 'triangle', 0.17, 0.06);
      playTone(1318.5, 1568, 0.18, 'sine', 0.18, 0.12);
    },

    playTopping: function (kind) {
      if (!canPlay('top', 50)) return;
      if (kind === 'boba' || kind === 'peach_jelly' || kind === 'pudding') {
        playTone(320, 620, 0.085, 'sine', 0.15, 0);
        playTone(520, 780, 0.07, 'sine', 0.11, 0.05);
      } else if (kind === 'cheese' || kind === 'strawberry_cream' || kind === 'cheese_sauce') {
        playTone(460, 290, 0.11, 'triangle', 0.12, 0);
        playNoise(0.08, 0.055, 1400, 0.01);
      } else {
        // choco / salted egg sprinkles
        playTone(680, 960, 0.065, 'triangle', 0.12, 0);
        playTone(900, 1240, 0.07, 'sine', 0.1, 0.045);
      }
    },

    playSealShake: function () {
      if (!canPlay('seal', 120)) return;
      // Cup sealer clamp thump + brisk ice shake + straw pop
      playTone(210, 90, 0.085, 'square', 0.12, 0);
      playNoise(0.055, 0.09, 3400, 0.08);
      playNoise(0.055, 0.09, 4100, 0.16);
      playTone(580, 1120, 0.09, 'triangle', 0.15, 0.24);
    },

    playDoughHop: function () {
      if (!canPlay('dough', 55)) return;
      playTone(280, 460, 0.09, 'sine', 0.13, 0);
    },

    playOvenDing: function () {
      if (!canPlay('ding', 110)) return;
      playTone(1396.9, 1396.9, 0.34, 'sine', 0.17, 0);
      playTone(2793.8, 2793.8, 0.22, 'sine', 0.07, 0.01);
    },

    playOvenWarn: function () {
      if (!canPlay('warn', 420)) return;
      playTone(880, 880, 0.06, 'square', 0.075, 0);
      playTone(880, 880, 0.06, 'square', 0.075, 0.09);
    },

    playBurn: function () {
      if (!canPlay('burn', 160)) return;
      playNoise(0.24, 0.13, 900, 0);
      playTone(260, 110, 0.28, 'sawtooth', 0.11, 0.04);
    },

    playServe: function (combo, isPerfect) {
      if (!canPlay('serve', 70)) return;
      const step = Math.min(8, Math.max(0, (combo || 1) - 1));
      const root = 523.25 * Math.pow(1.06, step);
      playTone(root, root, 0.1, 'triangle', 0.16, 0);
      playTone(root * 1.25, root * 1.25, 0.12, 'triangle', 0.16, 0.06);
      playTone(root * 1.5, root * 1.5, 0.18, 'sine', 0.18, 0.12);
      if (isPerfect) {
        playTone(root * 2.0, root * 2.0, 0.24, 'sine', 0.16, 0.18);
      }
    },

    playCoin: function () {
      if (!canPlay('coin', 70)) return;
      playTone(1318.5, 1318.5, 0.075, 'sine', 0.12, 0);
      playTone(1975.5, 1975.5, 0.16, 'sine', 0.13, 0.055);
    },

    playCandy: function () {
      if (!canPlay('candy', 110)) return;
      playTone(659.25, 880, 0.08, 'sine', 0.14, 0);
      playTone(880, 1174.66, 0.1, 'sine', 0.15, 0.06);
      playTone(1174.66, 1568, 0.15, 'triangle', 0.15, 0.12);
    },

    playCustomerIn: function (isVip) {
      if (!canPlay('custIn', 240)) return;
      if (isVip) {
        playTone(659.25, 659.25, 0.09, 'triangle', 0.14, 0);
        playTone(880, 880, 0.09, 'triangle', 0.14, 0.08);
        playTone(1174.66, 1174.66, 0.18, 'sine', 0.16, 0.16);
      } else {
        playTone(784, 784, 0.09, 'sine', 0.08, 0);
        playTone(659.25, 659.25, 0.14, 'sine', 0.08, 0.09);
      }
    },

    playCustomerAngry: function () {
      if (!canPlay('angry', 180)) return;
      playTone(230, 150, 0.22, 'sawtooth', 0.12, 0);
      playTone(165, 115, 0.25, 'sawtooth', 0.11, 0.14);
    },

    playWrong: function () {
      if (!canPlay('wrong', 120)) return;
      playTone(240, 175, 0.14, 'triangle', 0.13, 0);
    },

    playTrash: function () {
      if (!canPlay('trash', 90)) return;
      playTone(300, 140, 0.1, 'square', 0.09, 0);
      playNoise(0.08, 0.07, 1200, 0.02);
    },

    playFeverStart: function () {
      if (!canPlay('fever', 300)) return;
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      for (let i = 0; i < notes.length; i++) {
        playTone(notes[i], notes[i] * 1.01, 0.16, 'triangle', 0.15, i * 0.065);
      }
    },

    playUpgrade: function () {
      if (!canPlay('upg', 100)) return;
      playTone(587.33, 587.33, 0.08, 'triangle', 0.15, 0);
      playTone(783.99, 783.99, 0.09, 'triangle', 0.15, 0.07);
      playTone(1174.66, 1318.5, 0.22, 'sine', 0.17, 0.14);
    },

    playDayEnd: function (won) {
      if (!canPlay('dayEnd', 300)) return;
      if (won) {
        const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
        for (let i = 0; i < chord.length; i++) {
          playTone(chord[i], chord[i], 0.24, 'triangle', 0.15, i * 0.08);
        }
      } else {
        playTone(440, 392, 0.18, 'triangle', 0.13, 0);
        playTone(392, 349.23, 0.2, 'triangle', 0.13, 0.17);
        playTone(349.23, 293.66, 0.34, 'sine', 0.14, 0.35);
      }
    }
  };
})();
