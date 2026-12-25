'use strict';

/* =========================================================================
   WEB AUDIO API COMEDY SOUND ENGINE — THÁNH ĂN XIN XÓM TRỌ
   Single AudioContext, throttled per-sound, zero external audio assets.
   ========================================================================= */
const SFX = (function () {
  let ctx = null;
  let noiseBuf = null;
  let muted = false;
  const lastPlayed = Object.create(null);

  function ensureCtx() {
    if (muted) return null;
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    } catch (e) {
      return null;
    }
  }

  function getNoiseBuffer(ac) {
    if (noiseBuf && noiseBuf.sampleRate === ac.sampleRate) return noiseBuf;
    const len = Math.floor(ac.sampleRate * 0.6);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    noiseBuf = buf;
    return buf;
  }

  function canPlay(key, minGapMs) {
    const now = performance.now();
    if (lastPlayed[key] && now - lastPlayed[key] < minGapMs) return false;
    lastPlayed[key] = now;
    return true;
  }

  function playTone(ac, type, freqStart, freqEnd, startOffset, dur, vol) {
    const t0 = ac.currentTime + startOffset;
    const t1 = t0 + dur;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), t0);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t1);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.015, dur * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, t1);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t1 + 0.02);
  }

  function playNoise(ac, startOffset, dur, vol, filterType, freqStart, freqEnd) {
    const t0 = ac.currentTime + startOffset;
    const t1 = t0 + dur;
    const src = ac.createBufferSource();
    src.buffer = getNoiseBuffer(ac);
    const filter = ac.createBiquadFilter();
    filter.type = filterType || 'bandpass';
    filter.frequency.setValueAtTime(freqStart || 900, t0);
    if (freqEnd && freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(60, freqEnd), t1);
    }
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.02, dur * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, t1);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(t0);
    src.stop(t1 + 0.02);
  }

  return {
    unlock() {
      ensureCtx();
    },
    setMuted(flag) {
      muted = !!flag;
    },
    isMuted() {
      return muted;
    },
    click() {
      if (!canPlay('click', 45)) return;
      const ac = ensureCtx();
      if (!ac) return;
      try {
        playTone(ac, 'triangle', 580, 860, 0, 0.06, 0.14);
      } catch (e) {}
    },
    punch() {
      if (!canPlay('punch', 55)) return;
      const ac = ensureCtx();
      if (!ac) return;
      try {
        playTone(ac, 'triangle', 220, 58, 0, 0.14, 0.34);
        playNoise(ac, 0, 0.09, 0.24, 'bandpass', 1100, 320);
      } catch (e) {}
    },
    kick() {
      if (!canPlay('kick', 70)) return;
      const ac = ensureCtx();
      if (!ac) return;
      try {
        playTone(ac, 'sine', 160, 42, 0, 0.18, 0.36);
        playNoise(ac, 0, 0.12, 0.22, 'lowpass', 900, 180);
        // Cartoon flying whistle
        playTone(ac, 'sine', 420, 920, 0.06, 0.22, 0.12);
      } catch (e) {}
    },
    slipper() {
      if (!canPlay('slipper', 60)) return;
      const ac = ensureCtx();
      if (!ac) return;
      try {
        // Sharp "CHÁT!" slap
        playNoise(ac, 0, 0.085, 0.36, 'highpass', 1400, 2600);
        playTone(ac, 'square', 360, 110, 0, 0.08, 0.18);
      } catch (e) {}
    },
    splash() {
      if (!canPlay('splash', 120)) return;
      const ac = ensureCtx();
      if (!ac) return;
      try {
        playNoise(ac, 0, 0.42, 0.28, 'bandpass', 1700, 420);
        playTone(ac, 'sine', 340, 620, 0.05, 0.09, 0.11);
        playTone(ac, 'sine', 480, 780, 0.14, 0.09, 0.1);
        playTone(ac, 'sine', 300, 560, 0.24, 0.1, 0.09);
      } catch (e) {}
    },
    zap() {
      if (!canPlay('zap', 120)) return;
      const ac = ensureCtx();
      if (!ac) return;
      try {
        for (let i = 0; i < 6; i++) {
          playTone(ac, 'sawtooth', 120 + (i % 2) * 320, 90 + (i % 3) * 180, i * 0.055, 0.05, 0.16);
        }
        playNoise(ac, 0, 0.34, 0.2, 'highpass', 2200, 3800);
      } catch (e) {}
    },
    thunder() {
      if (!canPlay('thunder', 200)) return;
      const ac = ensureCtx();
      if (!ac) return;
      try {
        playNoise(ac, 0, 0.55, 0.34, 'lowpass', 480, 85);
        playTone(ac, 'sawtooth', 140, 38, 0, 0.38, 0.22);
      } catch (e) {}
    },
    coin() {
      if (!canPlay('coin', 50)) return;
      const ac = ensureCtx();
      if (!ac) return;
      try {
        playTone(ac, 'sine', 1180, 1220, 0, 0.09, 0.16);
        playTone(ac, 'sine', 1760, 1800, 0.055, 0.16, 0.16);
      } catch (e) {}
    },
    tingTing() {
      if (!canPlay('tingTing', 140)) return;
      const ac = ensureCtx();
      if (!ac) return;
      try {
        // Iconic bank notification chime!
        playTone(ac, 'sine', 1046.5, 1046.5, 0.0, 0.16, 0.22);
        playTone(ac, 'sine', 1318.5, 1318.5, 0.09, 0.18, 0.22);
        playTone(ac, 'sine', 1568.0, 1568.0, 0.18, 0.22, 0.24);
        playTone(ac, 'triangle', 2093.0, 2093.0, 0.27, 0.32, 0.2);
      } catch (e) {}
    },
    squish() {
      if (!canPlay('squish', 90)) return;
      const ac = ensureCtx();
      if (!ac) return;
      try {
        // Hilarious cartoon poop/slip "TẸT!"
        playTone(ac, 'sawtooth', 190, 62, 0, 0.22, 0.24);
        playTone(ac, 'triangle', 140, 52, 0.03, 0.2, 0.2);
        playNoise(ac, 0, 0.16, 0.14, 'bandpass', 520, 190);
      } catch (e) {}
    },
    birdDrop() {
      if (!canPlay('birdDrop', 80)) return;
      const ac = ensureCtx();
      if (!ac) return;
      try {
        playTone(ac, 'sine', 1200, 420, 0, 0.22, 0.12);
      } catch (e) {}
    },
    bark() {
      if (!canPlay('bark', 120)) return;
      const ac = ensureCtx();
      if (!ac) return;
      try {
        playTone(ac, 'sawtooth', 380, 190, 0, 0.09, 0.2);
        playTone(ac, 'sawtooth', 420, 210, 0.13, 0.11, 0.22);
      } catch (e) {}
    },
    whistle() {
      if (!canPlay('whistle', 160)) return;
      const ac = ensureCtx();
      if (!ac) return;
      try {
        playTone(ac, 'sine', 2450, 2650, 0, 0.12, 0.14);
        playTone(ac, 'sine', 2550, 2350, 0.15, 0.16, 0.14);
      } catch (e) {}
    },
    noodle() {
      if (!canPlay('noodle', 100)) return;
      const ac = ensureCtx();
      if (!ac) return;
      try {
        playTone(ac, 'triangle', 440, 660, 0, 0.09, 0.16);
        playTone(ac, 'triangle', 554, 880, 0.09, 0.11, 0.16);
        playTone(ac, 'sine', 880, 1174, 0.19, 0.18, 0.18);
      } catch (e) {}
    },
    rummage() {
      if (!canPlay('rummage', 90)) return;
      const ac = ensureCtx();
      if (!ac) return;
      try {
        playNoise(ac, 0, 0.14, 0.2, 'bandpass', 720, 1400);
        playTone(ac, 'triangle', 260, 380, 0.04, 0.1, 0.14);
      } catch (e) {}
    },
    speakerBeat(step) {
      if (!canPlay('beat', 140)) return;
      const ac = ensureCtx();
      if (!ac) return;
      try {
        // Bouncy mini vinahouse loop
        const bassNotes = [110, 110, 146.8, 130.8, 110, 164.8, 146.8, 98];
        const leadNotes = [440, 523.2, 659.2, 587.3, 440, 659.2, 783.9, 523.2];
        const idx = step % bassNotes.length;
        playTone(ac, 'sine', 130, 48, 0, 0.1, 0.17);
        playTone(ac, 'triangle', bassNotes[idx], bassNotes[idx] * 0.96, 0.01, 0.13, 0.11);
        if (step % 2 === 1) {
          playNoise(ac, 0, 0.05, 0.09, 'highpass', 1800, 3000);
        }
        if (step % 2 === 0) {
          playTone(ac, 'square', leadNotes[idx], leadNotes[idx], 0, 0.09, 0.045);
        }
      } catch (e) {}
    },
    gagUnlock() {
      if (!canPlay('gagUnlock', 200)) return;
      const ac = ensureCtx();
      if (!ac) return;
      try {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, i) => {
          playTone(ac, 'triangle', f, f, i * 0.07, 0.18, 0.2);
        });
      } catch (e) {}
    }
  };
})();
