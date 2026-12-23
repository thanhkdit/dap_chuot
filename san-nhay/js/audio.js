'use strict';

/* =========================================================================
   SÀN NHẢY XÓM TRỌ — SAMPLE-ACCURATE WEB AUDIO SEQUENCER & SFX SYNTH
   - Single AudioContext + DynamicsCompressor to prevent clipping
   - 6 distinct original 2000s dance tracks with Verse / Chorus sections
   - Lookahead 16th-note scheduler locked tightly to master song clock
   - Throttled SFX for zero-latency Audition keypress & judgement feel
   ========================================================================= */

const SoundFX = (function () {
  let ctx = null;
  let masterGain = null;
  let musicGain = null;
  let sfxGain = null;
  let noiseBuf = null;
  let muted = false;

  // Song playback clock state
  let playing = false;
  let paused = false;
  let currentTrack = null;
  let songStartAudioTime = 0;
  let songStartPerfTime = 0;
  let pausedAtSongTime = 0;
  let nextStepIndex = 0;
  let totalSteps = 0;
  let stepDurSec = 0.125;
  let schedulerTimer = null;
  let previewTimers = [];

  // Throttle map for rapid SFX
  const lastSfxAt = Object.create(null);

  // MIDI note -> Hz
  function mtof(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function ensureContext() {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();

        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 18;
        comp.ratio.value = 6;
        comp.attack.value = 0.004;
        comp.release.value = 0.14;

        masterGain = ctx.createGain();
        masterGain.gain.value = muted ? 0 : 0.85;

        musicGain = ctx.createGain();
        musicGain.gain.value = 0.56;

        sfxGain = ctx.createGain();
        sfxGain.gain.value = 0.82;

        musicGain.connect(comp);
        sfxGain.connect(comp);
        comp.connect(masterGain);
        masterGain.connect(ctx.destination);

        // Pre-build reusable 1s white noise buffer
        const len = Math.floor(ctx.sampleRate * 0.6);
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(function () {});
      }
      return ctx;
    } catch (e) {
      return null;
    }
  }

  function unlock() {
    ensureContext();
  }

  function setMuted(isMuted) {
    muted = !!isMuted;
    if (masterGain && ctx) {
      try {
        masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, ctx.currentTime, 0.015);
      } catch (e) {
        masterGain.gain.value = muted ? 0 : 0.85;
      }
    }
  }

  function isMuted() {
    return muted;
  }

  function canTrigger(key, minGapMs) {
    const now = performance.now();
    if (lastSfxAt[key] && now - lastSfxAt[key] < minGapMs) return false;
    lastSfxAt[key] = now;
    return true;
  }

  /* -----------------------------------------------------------------------
     INSTRUMENT VOICES (Scheduled at exact AudioContext time `t`)
     ----------------------------------------------------------------------- */
  function trigKick(t, punch, vol) {
    if (!ctx || !musicGain) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(punch || 152, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.11);
    g.gain.setValueAtTime(vol || 0.68, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
    osc.connect(g);
    g.connect(musicGain);
    osc.start(t);
    osc.stop(t + 0.21);
  }

  function trigSnare(t, isClap, vol) {
    if (!ctx || !musicGain || !noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const filt = ctx.createBiquadFilter();
    filt.type = isClap ? 'bandpass' : 'highpass';
    filt.frequency.value = isClap ? 1550 : 1200;
    filt.Q.value = isClap ? 1.2 : 0.7;

    const g = ctx.createGain();
    const v = vol || 0.34;
    if (isClap) {
      g.gain.setValueAtTime(v * 0.9, t);
      g.gain.setValueAtTime(v * 0.4, t + 0.012);
      g.gain.setValueAtTime(v, t + 0.022);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    } else {
      g.gain.setValueAtTime(v, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    }
    src.connect(filt);
    filt.connect(g);
    g.connect(musicGain);
    src.start(t);
    src.stop(t + 0.18);

    // Body snap
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(195, t);
    osc.frequency.exponentialRampToValueAtTime(98, t + 0.06);
    og.gain.setValueAtTime(v * 0.65, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(og);
    og.connect(musicGain);
    osc.start(t);
    osc.stop(t + 0.09);
  }

  function trigHat(t, open, vol) {
    if (!ctx || !musicGain || !noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = open ? 6500 : 8200;
    const g = ctx.createGain();
    const dur = open ? 0.16 : 0.045;
    g.gain.setValueAtTime(vol || (open ? 0.14 : 0.11), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(hp);
    hp.connect(g);
    g.connect(musicGain);
    src.start(t);
    src.stop(t + dur + 0.015);
  }

  function trigBass(t, midi, dur, style, vol) {
    if (!ctx || !musicGain || !midi) return;
    const osc = ctx.createOscillator();
    const filt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = style === 'saw' ? 'sawtooth' : (style === 'square' ? 'square' : 'triangle');
    osc.frequency.setValueAtTime(mtof(midi), t);

    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(style === 'saw' ? 920 : 620, t);
    filt.frequency.exponentialRampToValueAtTime(220, t + Math.max(0.06, dur));

    const v = vol || 0.34;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(filt);
    filt.connect(g);
    g.connect(musicGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function trigChord(t, midis, dur, wave, vol) {
    if (!ctx || !musicGain || !midis || !midis.length) return;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(2200, t);
    filt.frequency.exponentialRampToValueAtTime(860, t + dur);

    const g = ctx.createGain();
    const perNote = (vol || 0.14) / Math.sqrt(midis.length);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(perNote, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    filt.connect(g);
    g.connect(musicGain);

    for (let i = 0; i < midis.length; i++) {
      const osc = ctx.createOscillator();
      osc.type = wave || 'triangle';
      osc.frequency.setValueAtTime(mtof(midis[i]), t);
      osc.connect(filt);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }
  }

  function trigLead(t, midi, dur, timbre, vol) {
    if (!ctx || !musicGain || !midi) return;
    const osc = ctx.createOscillator();
    const filt = ctx.createBiquadFilter();
    const g = ctx.createGain();

    if (timbre === 'bell') {
      osc.type = 'sine';
      filt.type = 'highshelf';
      filt.frequency.value = 1800;
      filt.gain.value = 4;
    } else if (timbre === 'euro') {
      osc.type = 'sawtooth';
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(3400, t);
      filt.frequency.exponentialRampToValueAtTime(1100, t + dur);
    } else if (timbre === 'square') {
      osc.type = 'square';
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(2400, t);
      filt.frequency.exponentialRampToValueAtTime(900, t + dur);
    } else {
      osc.type = 'triangle';
      filt.type = 'lowpass';
      filt.frequency.value = 2800;
    }

    osc.frequency.setValueAtTime(mtof(midi), t);
    const v = vol || 0.21;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(filt);
    filt.connect(g);
    g.connect(musicGain);
    osc.start(t);
    osc.stop(t + dur + 0.025);

    // Subtle shimmer harmonic for bell/euro leads
    if (timbre === 'bell' || timbre === 'euro') {
      const osc2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(mtof(midi + 12), t);
      g2.gain.setValueAtTime(v * 0.28, t);
      g2.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.72);
      osc2.connect(g2);
      g2.connect(musicGain);
      osc2.start(t);
      osc2.stop(t + dur * 0.75 + 0.02);
    }
  }

  /* -----------------------------------------------------------------------
     9 ORIGINAL CATCHY 2000s TRACK PATTERNS (16th-note grid per 4-bar phrase)
     Each track has 4 chord bars; every bar = 16 sixteenth steps.
     ----------------------------------------------------------------------- */
  const TRACK_SCORES = {
    'ca-phe-sua': {
      // 76 BPM — Siêu Dễ: Chill Lo-fi Morning Pop (Cmaj7 - Am7 - Fmaj7 - G6)
      chords: [
        [60, 64, 67, 71],
        [57, 60, 64, 67],
        [53, 57, 60, 64],
        [55, 59, 62, 64]
      ],
      bassStyle: 'triangle',
      leadTimbre: 'bell',
      chordWave: 'triangle',
      kick:  [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
      snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      clap: false,
      hat:   [1,0,0,0, 1,0,1,0, 1,0,0,0, 1,0,2,0],
      bassPat: [0,0,0,0, 0,0,0,0, 0,0,7,0, 0,0,0,0],
      leadA: [
        [76,0,0,0, 79,0,76,0, 72,0,0,0, 74,0,0,0],
        [72,0,0,0, 76,0,72,0, 69,0,0,0, 72,0,0,0],
        [74,0,0,0, 77,0,74,0, 72,0,0,0, 69,0,0,0],
        [71,0,0,0, 74,0,76,0, 74,0,0,0, 72,0,0,0]
      ],
      leadB: [
        [84,0,0,0, 79,0,76,0, 79,0,0,0, 76,0,74,0],
        [76,0,0,0, 72,0,69,0, 72,0,0,0, 76,0,0,0],
        [77,0,0,0, 81,0,79,0, 76,0,0,0, 74,0,72,0],
        [74,0,0,0, 79,0,76,0, 74,0,0,0, 72,0,0,0]
      ]
    },
    'banh-mi': {
      // 84 BPM — Siêu Dễ: Playful Sunny Morning Pop (G - Em - C - D)
      chords: [
        [55, 59, 62],
        [52, 55, 59],
        [60, 64, 67],
        [50, 54, 57]
      ],
      bassStyle: 'triangle',
      leadTimbre: 'triangle',
      chordWave: 'triangle',
      kick:  [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,0,0],
      snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      clap: true,
      hat:   [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,2,0],
      bassPat: [0,0,0,0, 7,0,0,0, 0,0,7,0, 0,0,5,0],
      leadA: [
        [74,0,79,0, 78,0,74,0, 71,0,74,0, 76,0,0,0],
        [71,0,76,0, 74,0,71,0, 67,0,71,0, 74,0,0,0],
        [72,0,76,0, 79,0,76,0, 74,0,72,0, 71,0,0,0],
        [74,0,78,0, 81,0,78,0, 74,0,0,0, 71,0,74,0]
      ],
      leadB: [
        [79,0,83,0, 86,0,83,0, 79,0,76,0, 79,0,0,0],
        [76,0,79,0, 83,0,79,0, 76,0,74,0, 71,0,0,0],
        [76,0,79,0, 84,0,83,0, 79,0,76,0, 74,0,76,0],
        [78,0,81,0, 86,0,81,0, 78,0,74,0, 79,0,0,0]
      ]
    },
    'xe-dap': {
      // 92 BPM — Dễ: Nostalgic 2000s V-Pop Acoustic Groove (A - F#m - D - E)
      chords: [
        [57, 61, 64],
        [54, 57, 61],
        [50, 54, 57],
        [52, 56, 59]
      ],
      bassStyle: 'triangle',
      leadTimbre: 'bell',
      chordWave: 'triangle',
      kick:  [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,1,0],
      snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      clap: false,
      hat:   [1,0,1,0, 1,0,1,1, 1,0,1,0, 1,0,2,0],
      bassPat: [0,0,0,0, 0,0,7,0, 0,0,7,0, 0,0,5,0],
      leadA: [
        [76,0,73,0, 76,0,81,0, 76,0,73,0, 71,0,0,0],
        [73,0,69,0, 73,0,76,0, 73,0,71,0, 69,0,0,0],
        [74,0,73,0, 74,0,78,0, 76,0,74,0, 73,0,74,0],
        [76,0,74,0, 73,0,71,0, 68,0,71,0, 76,0,0,0]
      ],
      leadB: [
        [81,0,80,0, 81,0,85,0, 81,0,76,0, 78,0,76,0],
        [76,0,73,0, 76,0,81,0, 78,0,76,0, 73,0,0,0],
        [78,0,76,0, 78,0,81,0, 83,0,81,0, 78,0,76,0],
        [80,0,76,0, 78,0,80,0, 83,0,80,0, 81,0,0,0]
      ]
    },
    'tra-da': {
      // 98 BPM — Chill V-Pop R&B Groove (F major: F - Dm7 - Bb - C7)
      chords: [
        [53, 57, 60, 64],
        [50, 53, 57, 60],
        [58, 62, 65, 69],
        [55, 58, 60, 64]
      ],
      bassStyle: 'triangle',
      leadTimbre: 'bell',
      chordWave: 'triangle',
      kick:  [1,0,0,0, 0,0,1,0, 1,0,0,1, 0,0,0,0],
      snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      clap: false,
      hat:   [1,0,1,0, 1,0,1,1, 1,0,1,0, 1,0,2,0],
      bassPat: [0,0,0,0, 0,0,0,0, 0,0,7,0, 0,0,5,0], // offsets from root-12
      leadA: [
        [72,0,0,74, 77,0,74,0, 72,0,69,0, 72,0,0,0],
        [69,0,0,72, 74,0,72,0, 69,0,65,0, 69,0,0,0],
        [70,0,74,0, 77,0,74,0, 72,0,70,0, 69,0,70,0],
        [72,0,0,74, 72,0,69,0, 67,0,0,0, 72,0,74,0]
      ],
      leadB: [
        [77,0,76,0, 77,0,81,0, 77,0,74,0, 72,0,74,0],
        [74,0,72,0, 74,0,77,0, 74,0,72,0, 69,0,0,0],
        [74,0,77,0, 81,0,79,0, 77,0,74,0, 72,0,74,0],
        [79,0,77,0, 76,0,74,0, 72,0,0,74, 77,0,0,0]
      ]
    },
    'xom-tro': {
      // 114 BPM — Upbeat 2000s Teen Pop / K-Pop (C - G - Am - F)
      chords: [
        [60, 64, 67],
        [55, 59, 62],
        [57, 60, 64],
        [53, 57, 60]
      ],
      bassStyle: 'square',
      leadTimbre: 'square',
      chordWave: 'triangle',
      kick:  [1,0,0,0, 1,0,0,0, 1,0,1,0, 1,0,0,0],
      snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1],
      clap: true,
      hat:   [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,2,0],
      bassPat: [0,0,12,0, 0,0,12,0, 0,0,7,0, 0,0,12,0],
      leadA: [
        [76,0,79,0, 84,0,79,0, 76,0,74,0, 72,0,74,0],
        [74,0,79,0, 83,0,79,0, 74,0,71,0, 74,0,0,0],
        [76,0,72,0, 76,0,81,0, 79,0,76,0, 72,0,74,0],
        [77,0,76,0, 74,0,72,0, 74,0,76,0, 79,0,0,0]
      ],
      leadB: [
        [84,0,84,0, 83,0,81,0, 79,0,76,0, 79,0,81,0],
        [79,0,83,0, 86,0,83,0, 79,0,74,0, 79,0,0,0],
        [81,0,84,0, 88,0,84,0, 81,0,79,0, 76,0,79,0],
        [81,0,79,0, 77,0,76,0, 74,0,76,0, 79,0,84,0]
      ]
    },
    'quan-net': {
      // 126 BPM — Iconic 2006 Audition Club House (Am - F - C - G)
      chords: [
        [57, 60, 64],
        [53, 57, 60],
        [60, 64, 67],
        [55, 59, 62]
      ],
      bassStyle: 'saw',
      leadTimbre: 'euro',
      chordWave: 'sawtooth',
      kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
      snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      clap: true,
      hat:   [0,0,2,0, 0,0,2,0, 0,0,2,0, 0,1,2,1],
      bassPat: [0,0,12,0, 0,12,0,12, 0,0,12,0, 0,12,7,12],
      leadA: [
        [81,0,79,0, 76,0,79,0, 81,0,84,0, 81,0,0,0],
        [77,0,76,0, 72,0,76,0, 77,0,81,0, 79,0,0,0],
        [79,0,76,0, 72,0,76,0, 79,0,84,0, 83,0,79,0],
        [79,0,74,0, 71,0,74,0, 79,0,83,0, 79,0,76,0]
      ],
      leadB: [
        [88,0,84,0, 81,0,84,0, 88,0,91,0, 88,0,84,0],
        [86,0,84,0, 81,0,77,0, 81,0,84,0, 81,0,0,0],
        [84,0,83,0, 84,0,88,0, 84,0,79,0, 84,0,86,0],
        [83,0,79,0, 83,0,86,0, 88,0,86,0, 83,0,79,0]
      ]
    },
    'dep-tong': {
      // 136 BPM — Funky Vietnamese Eurobeat Disco (Em - C - D - Bm)
      chords: [
        [52, 55, 59],
        [48, 52, 55],
        [50, 54, 57],
        [59, 62, 66]
      ],
      bassStyle: 'saw',
      leadTimbre: 'euro',
      chordWave: 'square',
      kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,1,0],
      snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      clap: true,
      hat:   [1,0,2,0, 1,0,2,0, 1,0,2,0, 1,1,2,1],
      bassPat: [0,12,0,12, 0,12,7,12, 0,12,0,12, 0,12,5,7],
      leadA: [
        [76,0,79,0, 83,0,79,0, 76,74,76,0, 79,0,0,0],
        [72,0,76,0, 79,0,76,0, 72,71,72,0, 76,0,0,0],
        [74,0,78,0, 81,0,78,0, 74,0,78,0, 81,0,83,0],
        [83,0,81,0, 79,0,78,0, 76,0,74,0, 71,0,74,0]
      ],
      leadB: [
        [88,0,86,0, 83,0,79,0, 83,0,86,0, 88,0,83,0],
        [84,0,83,0, 79,0,76,0, 79,0,83,0, 84,0,79,0],
        [86,0,83,0, 81,0,78,0, 81,0,86,0, 88,0,86,0],
        [83,0,86,0, 90,0,86,0, 83,0,79,0, 78,0,79,0]
      ]
    },
    'cot-dien': {
      // 146 BPM — Electric 220V Trance Rave (Gm - Eb - Bb - F)
      chords: [
        [55, 58, 62],
        [51, 55, 58],
        [58, 62, 65],
        [53, 57, 60]
      ],
      bassStyle: 'saw',
      leadTimbre: 'euro',
      chordWave: 'sawtooth',
      kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
      snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,1,0],
      clap: true,
      hat:   [0,1,2,1, 0,1,2,1, 0,1,2,1, 0,1,2,1],
      bassPat: [0,0,12,0, 12,0,0,12, 0,0,12,0, 12,7,12,5],
      leadA: [
        [79,0,82,0, 86,0,82,0, 79,0,77,0, 79,0,82,0],
        [75,0,79,0, 82,0,79,0, 75,0,74,0, 75,0,79,0],
        [82,0,86,0, 89,0,86,0, 82,0,79,0, 82,0,84,0],
        [81,0,79,0, 77,0,74,0, 77,0,81,0, 84,0,81,0]
      ],
      leadB: [
        [91,0,89,0, 86,0,82,0, 86,0,89,0, 91,0,86,0],
        [87,0,86,0, 82,0,79,0, 82,0,86,0, 87,0,82,0],
        [89,0,86,0, 82,0,86,0, 89,0,94,0, 91,0,89,0],
        [89,0,88,0, 86,0,84,0, 81,0,84,0, 86,0,89,0]
      ]
    },
    'bao-san': {
      // 158 BPM — Boss Happy Hardcore Audition Finale (Dm - Bb - C - A7)
      chords: [
        [50, 53, 57],
        [58, 62, 65],
        [60, 64, 67],
        [57, 61, 64]
      ],
      bassStyle: 'saw',
      leadTimbre: 'euro',
      chordWave: 'sawtooth',
      kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
      snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,1,1],
      clap: true,
      hat:   [1,1,2,1, 1,1,2,1, 1,1,2,1, 1,1,2,1],
      bassPat: [0,12,0,12, 0,12,0,12, 0,12,7,12, 0,12,10,12],
      leadA: [
        [74,0,77,0, 81,0,77,0, 86,0,84,0, 81,0,77,0],
        [82,0,81,0, 77,0,74,0, 77,0,82,0, 86,0,82,0],
        [84,0,81,0, 79,0,76,0, 79,0,84,0, 88,0,84,0],
        [81,0,85,0, 88,0,85,0, 81,0,79,0, 76,0,79,0]
      ],
      leadB: [
        [86,0,89,0, 93,0,89,0, 86,0,84,0, 81,0,86,0],
        [89,0,86,0, 82,0,86,0, 89,0,94,0, 89,0,86,0],
        [88,0,84,0, 88,0,91,0, 96,0,91,0, 88,0,84,0],
        [93,0,91,0, 88,0,85,0, 88,0,91,0, 93,0,88,0]
      ]
    }
  };

  /* -----------------------------------------------------------------------
     STEP SCHEDULER
     ----------------------------------------------------------------------- */
  function scheduleStep(stepIdx, t) {
    if (!currentTrack || !ctx || muted) return;
    const score = TRACK_SCORES[currentTrack.id] || TRACK_SCORES['tra-da'];

    const bar = Math.floor(stepIdx / 16);
    const stepInBar = stepIdx % 16;
    const chordBar = bar % 4;
    const phrase = Math.floor(bar / 4);
    const isIntro = bar === 0;
    const isChorus = phrase % 2 === 1;
    const isBuild = (bar % 8 === 7) && stepInBar >= 8;

    const chord = score.chords[chordBar];
    const root = chord[0] - 12;

    // Count-in intro bar: clean hi-hat + punchy kick on every quarter beat!
    if (isIntro) {
      if (stepInBar % 4 === 0) {
        trigKick(t, 145, 0.55);
        trigHat(t, stepInBar === 12, 0.16);
        if (stepInBar === 0 || stepInBar === 4 || stepInBar === 8 || stepInBar === 12) {
          trigLead(t, stepInBar === 12 ? 84 : 76, stepDurSec * 1.4, 'bell', 0.18);
        }
      } else if (stepInBar % 2 === 0) {
        trigHat(t, false, 0.08);
      }
      return;
    }

    // Drums
    if (score.kick[stepInBar]) {
      trigKick(t, isChorus ? 164 : 148, isChorus ? 0.72 : 0.62);
    }
    if (score.snare[stepInBar] || (isBuild && stepInBar % 2 === 0)) {
      trigSnare(t, score.clap, isChorus ? 0.36 : 0.28);
    }
    const hatCode = score.hat[stepInBar];
    if (hatCode === 1) trigHat(t, false, isChorus ? 0.11 : 0.08);
    else if (hatCode === 2) trigHat(t, true, isChorus ? 0.15 : 0.11);

    // Bassline
    if (stepInBar % 2 === 0 || score.bassPat[stepInBar] > 0) {
      const bOff = score.bassPat[stepInBar];
      if (bOff > 0 || stepInBar === 0 || stepInBar === 4 || stepInBar === 8 || stepInBar === 12) {
        trigBass(t, root + bOff, stepDurSec * 1.7, score.bassStyle, isChorus ? 0.34 : 0.28);
      }
    }

    // Chords (on beat 1 & beat 3, plus rhythmic offbeat stab in chorus)
    if (stepInBar === 0 || stepInBar === 8 || (isChorus && (stepInBar === 6 || stepInBar === 14))) {
      trigChord(t, chord, stepDurSec * (isChorus ? 2.4 : 4.2), score.chordWave, isChorus ? 0.17 : 0.13);
    }

    // Catchy Lead Melody
    const leadBank = isChorus ? score.leadB : score.leadA;
    const note = leadBank[chordBar][stepInBar];
    if (note > 0) {
      trigLead(t, note, stepDurSec * 1.9, score.leadTimbre, isChorus ? 0.22 : 0.17);
    }
  }

  function pumpScheduler() {
    if (!playing || paused || !ctx) return;
    const lookAheadSec = 0.13;
    const now = ctx.currentTime;
    while (nextStepIndex < totalSteps) {
      const stepTime = songStartAudioTime + nextStepIndex * stepDurSec;
      if (stepTime > now + lookAheadSec) break;
      if (stepTime >= now - 0.04) {
        scheduleStep(nextStepIndex, stepTime);
      }
      nextStepIndex++;
    }
  }

  function startSong(track) {
    stopSong();
    clearPreview();
    ensureContext();
    currentTrack = track;
    stepDurSec = 60 / track.bpm / 4; // 16th note
    totalSteps = track.totalMeasures * 16;
    nextStepIndex = 0;
    playing = true;
    paused = false;
    pausedAtSongTime = 0;

    const leadIn = 0.08;
    songStartPerfTime = performance.now() / 1000 + leadIn;
    if (ctx) {
      songStartAudioTime = ctx.currentTime + leadIn;
    } else {
      songStartAudioTime = 0;
    }

    schedulerTimer = setInterval(pumpScheduler, 25);
    pumpScheduler();
  }

  function stopSong() {
    playing = false;
    paused = false;
    currentTrack = null;
    if (schedulerTimer) {
      clearInterval(schedulerTimer);
      schedulerTimer = null;
    }
  }

  function pauseSong() {
    if (!playing || paused) return;
    pausedAtSongTime = getSongTime();
    paused = true;
    if (schedulerTimer) {
      clearInterval(schedulerTimer);
      schedulerTimer = null;
    }
  }

  function resumeSong() {
    if (!playing || !paused) return;
    ensureContext();
    paused = false;
    const nowPerf = performance.now() / 1000;
    songStartPerfTime = nowPerf - pausedAtSongTime;
    if (ctx) {
      songStartAudioTime = ctx.currentTime - pausedAtSongTime;
    }
    nextStepIndex = Math.max(0, Math.floor((pausedAtSongTime + 0.04) / stepDurSec));
    schedulerTimer = setInterval(pumpScheduler, 25);
    pumpScheduler();
  }

  function getSongTime() {
    if (!playing) return 0;
    if (paused) return pausedAtSongTime;
    if (ctx && ctx.state === 'running') {
      return ctx.currentTime - songStartAudioTime;
    }
    return performance.now() / 1000 - songStartPerfTime;
  }

  /* -----------------------------------------------------------------------
     LOBBY TRACK PREVIEW RIFF
     ----------------------------------------------------------------------- */
  function clearPreview() {
    for (let i = 0; i < previewTimers.length; i++) {
      clearTimeout(previewTimers[i]);
    }
    previewTimers = [];
  }

  function playPreview(track) {
    if (muted) return;
    const c = ensureContext();
    if (!c) return;
    clearPreview();
    const score = TRACK_SCORES[track.id] || TRACK_SCORES['tra-da'];
    const sd = 60 / track.bpm / 4;
    const baseT = c.currentTime + 0.03;
    // Schedule 1 quick energetic bar preview (16 steps)
    for (let s = 0; s < 16; s++) {
      const t = baseT + s * sd;
      if (score.kick[s]) trigKick(t, 155, 0.45);
      if (score.snare[s]) trigSnare(t, score.clap, 0.24);
      if (s === 0 || s === 8) trigChord(t, score.chords[0], sd * 3.5, score.chordWave, 0.14);
      const note = score.leadB[0][s];
      if (note > 0) trigLead(t, note, sd * 1.8, score.leadTimbre, 0.2);
    }
  }

  /* -----------------------------------------------------------------------
     AUDITION GAMEPLAY SFX (Ultra-crisp, throttled, zero lag)
     ----------------------------------------------------------------------- */
  function playTone(freq, endFreq, dur, type, vol, delay) {
    if (muted) return;
    const c = ensureContext();
    if (!c || !sfxGain) return;
    try {
      const t = c.currentTime + (delay || 0);
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t + dur);
      }
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol || 0.25, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(sfxGain);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (e) {}
  }

  function playArrowOk(stepIndex, isReverse) {
    if (muted || !canTrigger('arrowOk', 35)) return;
    const base = isReverse ? 660 : 520;
    const freq = base + Math.min(10, stepIndex) * 48;
    playTone(freq, freq * 1.18, 0.065, 'triangle', 0.28, 0);
    playTone(freq * 1.5, freq * 1.62, 0.045, 'sine', 0.14, 0.008);
  }

  function playArrowWrong() {
    if (muted || !canTrigger('arrowWrong', 65)) return;
    playTone(190, 105, 0.12, 'sawtooth', 0.26, 0);
    playTone(142, 86, 0.13, 'square', 0.16, 0.02);
  }

  function playJudge(kind, perfChain) {
    if (muted || !canTrigger('judge', 55)) return;
    if (kind === 'PERFECT') {
      const shift = Math.pow(1.045, Math.min(8, Math.max(0, (perfChain || 1) - 1)));
      playTone(587.3 * shift, 587.3 * shift, 0.15, 'triangle', 0.28, 0);
      playTone(880 * shift, 880 * shift, 0.18, 'sine', 0.26, 0.025);
      playTone(1174.6 * shift, 1318.5 * shift, 0.22, 'sine', 0.22, 0.05);
    } else if (kind === 'GREAT') {
      playTone(523.25, 659.25, 0.12, 'triangle', 0.26, 0);
      playTone(784, 880, 0.14, 'sine', 0.2, 0.03);
    } else if (kind === 'COOL') {
      playTone(440, 523.25, 0.11, 'triangle', 0.22, 0);
    } else if (kind === 'BAD') {
      playTone(270, 210, 0.12, 'triangle', 0.2, 0);
    } else if (kind === 'MISS') {
      // Comic DJ vinyl scratch + wah-wah drop
      playTone(340, 125, 0.18, 'sawtooth', 0.24, 0);
      playTone(240, 92, 0.22, 'square', 0.14, 0.08);
    }
  }

  function playFinishBoom() {
    if (muted || !canTrigger('finish', 150)) return;
    playTone(150, 48, 0.32, 'sine', 0.52, 0);
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    for (let i = 0; i < notes.length; i++) {
      playTone(notes[i], notes[i] * 1.02, 0.26, 'triangle', 0.22, i * 0.035);
    }
  }

  function playFeverStart() {
    if (muted || !canTrigger('fever', 200)) return;
    const arp = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568];
    for (let i = 0; i < arp.length; i++) {
      playTone(arp[i], arp[i], 0.14, 'sawtooth', 0.16, i * 0.03);
    }
  }

  function playUiClick() {
    if (muted || !canTrigger('ui', 40)) return;
    playTone(620, 840, 0.055, 'triangle', 0.2, 0);
  }

  function playResultFanfare(rank) {
    if (muted) return;
    const high = rank === 'SSS' || rank === 'SS' || rank === 'S' || rank === 'A';
    const seq = high
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
      : [440, 523.25, 587.33, 659.25];
    for (let i = 0; i < seq.length; i++) {
      playTone(seq[i], seq[i], 0.28, 'triangle', 0.24, i * 0.09);
    }
  }

  return {
    unlock,
    setMuted,
    isMuted,
    startSong,
    stopSong,
    pauseSong,
    resumeSong,
    getSongTime,
    playPreview,
    clearPreview,
    playArrowOk,
    playArrowWrong,
    playJudge,
    playFinishBoom,
    playFeverStart,
    playUiClick,
    playResultFanfare
  };
})();
