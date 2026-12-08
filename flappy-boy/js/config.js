'use strict';

/* =======================================================================
   2. DIFFICULTY PRESETS & GAME CONSTANTS
   ======================================================================= */
const DIFFICULTIES = {
  easy: {
    id: 'easy',
    label: 'DỄ',
    speed: 145,        // Horizontal scroll speed (px/s)
    gap: 178,          // Vertical gap between top & bottom electric poles
    spawnDist: 255,    // Horizontal distance between poles
    gravity: 1120,
    jumpVel: -380
  },
  normal: {
    id: 'normal',
    label: 'CHUẨN',
    speed: 178,
    gap: 152,
    spawnDist: 235,
    gravity: 1260,
    jumpVel: -405
  },
  highvolt: {
    id: 'highvolt',
    label: 'CAO ÁP',
    speed: 215,
    gap: 132,
    spawnDist: 218,
    gravity: 1380,
    jumpVel: -425
  }
};

const STORAGE_PREFIX = 'bayQuaCotDien2000_best_';
const GROUND_HEIGHT = 76;
const POLE_WIDTH = 62;

const audio = new RetroAudio();
