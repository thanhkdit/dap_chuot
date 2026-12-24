'use strict';

/* =========================================================================
   KHU VƯỜN TRÊN MÂY — WEB AUDIO API SYNTHESIZER & RELAXING SKY BGM
   Single shared AudioContext, smart per-SFX throttling, zero external files
   ========================================================================= */
const GardenAudio = (function () {
  let ctx = null;
  let sfxEnabled = true;
  let bgmEnabled = true;
  let bgmTimer = null;
  let bgmStep = 0;
  let noiseBuffer = null;
  const lastPlayed = Object.create(null);

  // Relaxing pentatonic music-box melody for sky garden atmosphere
  const BGM_MELODY = [
    523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 587.33, 0,
    587.33, 659.25, 783.99, 880.0,  783.99, 659.25, 523.25, 0,
    440.0,  523.25, 659.25, 880.0,  783.99, 659.25, 587.33, 523.25,
    392.0,  523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 0
  ];
  const BGM_BASS = [
    261.63, 0, 0, 0, 196.0, 0, 0, 0,
    220.0,  0, 0, 0, 196.0, 0, 0, 0,
    174.61, 0, 0, 0, 261.63,0, 0, 0,
    196.0,  0, 0, 0, 261.63,0, 0, 0
  ];

  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      createNoiseBuffer();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function createNoiseBuffer() {
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * 0.25);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    noiseBuffer = buf;
  }

  function throttle(key, minMs) {
    const now = performance.now();
    if (lastPlayed[key] && now - lastPlayed[key] < minMs) return false;
    lastPlayed[key] = now;
    return true;
  }

  function playTone(freq, duration, type, volume, delay, endFreq) {
    if (!sfxEnabled) return;
    try {
      const ac = ensureContext();
      if (!ac) return;
      const t0 = ac.currentTime + (delay || 0);
      const t1 = t0 + duration;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq && endFreq > 0) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, t1);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(volume || 0.12, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t1);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t0);
      osc.stop(t1 + 0.02);
    } catch (e) {}
  }

  function playNoise(duration, volume, filterFreq, delay) {
    if (!sfxEnabled) return;
    try {
      const ac = ensureContext();
      if (!ac || !noiseBuffer) return;
      const t0 = ac.currentTime + (delay || 0);
      const t1 = t0 + duration;
      const src = ac.createBufferSource();
      src.buffer = noiseBuffer;
      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq || 1400, t0);
      filter.Q.setValueAtTime(1.4, t0);
      const gain = ac.createGain();
      gain.gain.setValueAtTime(volume || 0.14, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t1);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      src.start(t0);
      src.stop(t1 + 0.01);
    } catch (e) {}
  }

  function bgmTick() {
    if (!bgmEnabled || document.hidden) return;
    try {
      const ac = ctx;
      if (!ac || ac.state !== 'running') return;
      const idx = bgmStep % BGM_MELODY.length;
      const mel = BGM_MELODY[idx];
      const bass = BGM_BASS[idx];
      const t0 = ac.currentTime;

      if (mel > 0) {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(mel, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.036, t0 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.34);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(t0);
        osc.stop(t0 + 0.36);
      }

      if (bass > 0) {
        const oscB = ac.createOscillator();
        const gB = ac.createGain();
        oscB.type = 'sine';
        oscB.frequency.setValueAtTime(bass, t0);
        gB.gain.setValueAtTime(0.0001, t0);
        gB.gain.linearRampToValueAtTime(0.03, t0 + 0.03);
        gB.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.72);
        oscB.connect(gB);
        gB.connect(ac.destination);
        oscB.start(t0);
        oscB.stop(t0 + 0.75);
      }

      bgmStep++;
    } catch (e) {}
  }

  function startBgmLoop() {
    if (bgmTimer) return;
    bgmTimer = setInterval(bgmTick, 330);
  }

  function stopBgmLoop() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  return {
    unlock() {
      ensureContext();
      if (bgmEnabled) startBgmLoop();
    },

    isSfxEnabled() { return sfxEnabled; },
    isBgmEnabled() { return bgmEnabled; },

    setSfx(val) { sfxEnabled = !!val; },
    setBgm(val) {
      bgmEnabled = !!val;
      if (bgmEnabled) {
        ensureContext();
        startBgmLoop();
      } else {
        stopBgmLoop();
      }
    },

    playClick() {
      if (!throttle('click', 45)) return;
      playTone(620, 0.055, 'triangle', 0.09, 0, 820);
    },

    playPlant(combo) {
      if (!throttle('plant', 55)) return;
      const mult = Math.pow(1.06, Math.min(combo || 0, 8));
      playTone(250 * mult, 0.08, 'sine', 0.14, 0, 420 * mult);
      playTone(460 * mult, 0.07, 'triangle', 0.08, 0.035, 620 * mult);
    },

    playWater(combo) {
      if (!throttle('water', 65)) return;
      const base = 520 + Math.min(combo || 0, 6) * 45;
      playTone(base, 0.08, 'sine', 0.1, 0, base * 1.45);
      playTone(base * 1.25, 0.09, 'sine', 0.09, 0.055, base * 1.85);
      playNoise(0.08, 0.055, 2200, 0.01);
    },

    playFertilize() {
      if (!throttle('fert', 85)) return;
      const notes = [587.33, 739.99, 880, 1174.66];
      notes.forEach((n, i) => playTone(n, 0.14, 'triangle', 0.1, i * 0.045));
    },

    playHarvest(combo) {
      if (!throttle('harvest', 50)) return;
      const step = Math.min(combo || 0, 10);
      const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98, 1760, 2093];
      const f = scale[step];
      playTone(f, 0.12, 'triangle', 0.13, 0, f * 1.08);
      playTone(f * 1.5, 0.13, 'sine', 0.09, 0.045);
    },

    playSlap() {
      if (!throttle('slap', 70)) return;
      // Classic comic Dép Tông Lào "CHÁT!"
      playNoise(0.11, 0.24, 1750, 0);
      playTone(230, 0.1, 'sawtooth', 0.13, 0, 75);
      playTone(680, 0.09, 'triangle', 0.09, 0.05, 980);
    },

    playCatchBug() {
      if (!throttle('bug', 70)) return;
      const notes = [659.25, 880, 1174.66, 1567.98];
      notes.forEach((n, i) => playTone(n, 0.16, 'sine', 0.11, i * 0.05));
    },

    playCoin() {
      if (!throttle('coin', 65)) return;
      playTone(987.77, 0.08, 'triangle', 0.12, 0);
      playTone(1318.51, 0.16, 'triangle', 0.12, 0.065);
    },

    playCraftStart() {
      if (!throttle('craft', 90)) return;
      playTone(392, 0.09, 'triangle', 0.11, 0, 523.25);
      playTone(523.25, 0.11, 'sine', 0.09, 0.07, 659.25);
    },

    playCraftDone() {
      if (!throttle('craftDone', 90)) return;
      [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
        playTone(n, 0.16, 'triangle', 0.11, i * 0.055);
      });
    },

    playOrderDeliver() {
      if (!throttle('order', 120)) return;
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      notes.forEach((n, i) => playTone(n, 0.2, 'triangle', 0.12, i * 0.065));
    },

    playEnchantWin() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      notes.forEach((n, i) => playTone(n, 0.22, 'triangle', 0.12, i * 0.055));
    },

    playEnchantFail() {
      playTone(360, 0.16, 'sawtooth', 0.09, 0, 260);
      playTone(250, 0.22, 'triangle', 0.1, 0.12, 185);
    },

    playUnlockFloor() {
      const notes = [392, 493.88, 587.33, 783.99, 987.77, 1174.66];
      notes.forEach((n, i) => playTone(n, 0.24, 'triangle', 0.12, i * 0.065));
    },

    playLevelUp() {
      const notes = [523.25, 659.25, 783.99, 659.25, 1046.5, 1318.51];
      const times = [0, 0.08, 0.16, 0.24, 0.34, 0.46];
      notes.forEach((n, i) => playTone(n, 0.25, 'triangle', 0.13, times[i]));
    },

    playFloorWhoosh() {
      if (!throttle('whoosh', 90)) return;
      playNoise(0.14, 0.075, 900, 0);
      playTone(320, 0.12, 'sine', 0.06, 0, 520);
    },

    playError() {
      if (!throttle('err', 120)) return;
      playTone(220, 0.11, 'square', 0.06, 0, 170);
    },

    playPerfectWater() {
      if (!throttle('pwater', 70)) return;
      [659.25, 880, 1318.5].forEach((n, i) => playTone(n, 0.14, 'sine', 0.11, i * 0.04));
    },

    playOverWater() {
      if (!throttle('owater', 100)) return;
      playTone(260, 0.12, 'sine', 0.11, 0, 160);
      playTone(190, 0.12, 'sine', 0.1, 0.07, 130);
    },

    playCrowAlert() {
      if (!throttle('crow', 180)) return;
      playTone(520, 0.11, 'sawtooth', 0.09, 0, 340);
      playTone(540, 0.13, 'sawtooth', 0.09, 0.14, 310);
    },

    playCrowHit() {
      if (!throttle('crowHit', 60)) return;
      playNoise(0.1, 0.22, 1900, 0);
      playTone(300, 0.1, 'sawtooth', 0.12, 0, 140);
      playTone(760, 0.08, 'triangle', 0.1, 0.04, 1040);
    },

    playLootPickup(combo) {
      if (!throttle('loot', 40)) return;
      const step = Math.min(combo || 0, 10);
      const f = 740 * Math.pow(1.07, step);
      playTone(f, 0.1, 'triangle', 0.11, 0, f * 1.18);
    },

    playHybridBloom() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
      notes.forEach((n, i) => playTone(n, 0.22, 'sine', 0.11, i * 0.045));
    },

    playFeverStart() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093];
      notes.forEach((n, i) => playTone(n, 0.25, 'triangle', 0.13, i * 0.05));
    }
  };
})();
