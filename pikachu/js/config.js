'use strict';

/* =======================================================================
   3. DIFFICULTY PRESETS & 9 CLASSIC SHIFTING LEVELS
   ======================================================================= */
const STORAGE_KEY = 'pikachu_2000_highscores_v1';

const DIFFICULTIES = {
  easy:    { id: 'easy',    label: '🌱 Dễ',         rows: 6, cols: 10, types: 12, time: 180, hints: 5, shuffles: 5, mult: 1.0 },
  normal:  { id: 'normal',  label: '⚡ Trung bình', rows: 8, cols: 12, types: 16, time: 210, hints: 3, shuffles: 3, mult: 1.5 },
  hard:    { id: 'hard',    label: '🔥 Khó',        rows: 8, cols: 14, types: 20, time: 220, hints: 3, shuffles: 2, mult: 2.0 },
  extreme: { id: 'extreme', label: '💀 Siêu khó',   rows: 9, cols: 16, types: 24, time: 240, hints: 2, shuffles: 2, mult: 3.0 }
};

const LEVEL_RULES = [
  { name: 'Đứng yên',          icon: '•',  fn: 'static' },
  { name: 'Dồn xuống',         icon: '↓',  fn: 'down' },
  { name: 'Dồn lên',           icon: '↑',  fn: 'up' },
  { name: 'Dồn trái',          icon: '←',  fn: 'left' },
  { name: 'Dồn phải',          icon: '→',  fn: 'right' },
  { name: 'Tách đôi ngang',    icon: '↔',  fn: 'splitH' },
  { name: 'Tách đôi dọc',      icon: '↕',  fn: 'splitV' },
  { name: 'Hút giữa ngang',    icon: '→←', fn: 'centerH' },
  { name: 'Hút giữa dọc',      icon: '↓↑', fn: 'centerV' }
];

const audio = new RetroAudio();
