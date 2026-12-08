'use strict';

/* =======================================================================
   2. CONSTANTS, DIFFICULTIES & STAGE THEMES
   ======================================================================= */
const SOLO_COLS = 13;
const SOLO_ROWS = 11;
const VS_COLS = 15;
const VS_ROWS = 13;
let COLS = SOLO_COLS;
let ROWS = SOLO_ROWS;
const TILE_EMPTY = 0;
const TILE_WALL = 1;
const TILE_CRATE = 2;

const STORAGE_KEY = 'bomberman_2000_best_scores';

const DIFFICULTIES = {
  easy: {
    id: 'easy',
    label: '🌱 Dễ',
    lives: 4,
    enemySpeedMult: 0.78,
    fuseTime: 2.4,
    powerupChance: 0.42,
    stageTime: 200,
    scoreMult: 1.0,
    desc: '4 mạng • Quái chậm • Rất nhiều vật phẩm hỗ trợ'
  },
  normal: {
    id: 'normal',
    label: '⚡ Chuẩn',
    lives: 3,
    enemySpeedMult: 1.0,
    fuseTime: 2.2,
    powerupChance: 0.30,
    stageTime: 180,
    scoreMult: 1.5,
    desc: '3 mạng • Nhịp độ cân bằng • Bom nổ sau 2.2s'
  },
  hard: {
    id: 'hard',
    label: '🔥 Siêu Khó',
    lives: 2,
    enemySpeedMult: 1.26,
    fuseTime: 1.75,
    powerupChance: 0.24,
    stageTime: 150,
    scoreMult: 2.5,
    desc: '2 mạng • Quái nhanh & thông minh • Bom nổ cực gắt 1.75s'
  }
};

const THEMES = [
  {
    name: 'Đồng Cỏ',
    floorA: '#5ad648',
    floorB: '#4cc43b',
    wallTop: '#94a3b8',
    wallFront: '#475569',
    crateLight: '#e09a4b',
    crateDark: '#a65d1e'
  },
  {
    name: 'Sa Mạc',
    floorA: '#f6d57a',
    floorB: '#eac360',
    wallTop: '#d99a5b',
    wallFront: '#8c5322',
    crateLight: '#c97b36',
    crateDark: '#874414'
  },
  {
    name: 'Pháo Đài',
    floorA: '#8da2b8',
    floorB: '#7a90a8',
    wallTop: '#64748b',
    wallFront: '#334155',
    crateLight: '#b97a45',
    crateDark: '#754119'
  }
];

/* =======================================================================
   2B. 5 MAP ĐẤU ONLINE (5 VÁN — ĐỐI XỨNG TRÊN/DƯỚI — MỞ ĐƯỜNG TỎA QUÂN)
   Phe Xanh (Host) xuất phát phía TRÊN, Phe Đỏ (Guest/Bot) phía DƯỚI.
   ======================================================================= */
const VS_MAX_HP = 100;
const VS_SHOCK_DMG = 20;           // Lính địch đi qua: -20 HP + giật điện đứng im 1.5s
const VS_BOMB_DMG = 30;            // Dính bom: -30 HP (gấp 1.5x lính) và vẫn di chuyển được!
const VS_STUN_SEC = 1.5;
const VS_ROUND_TIME = 120;
const VS_TOTAL_ROUNDS = 5;

const ONLINE_MAPS = [
  {
    name: 'Đồng Cỏ Xóm Trọ',
    icon: '🌿',
    floorA: '#5ad648', floorB: '#4cc43b',
    wallTop: '#94a3b8', wallFront: '#475569',
    crateLight: '#e09a4b', crateDark: '#a65d1e',
    layout: [
      '###############',
      '#C.C.C...C.C.C#',
      '#C#C#C#.#C#C#C#',
      '#.CC.CC.CC.CC.#',
      '#C#.#C#C#C#.#C#',
      '#CC.CCC.CCC.CC#',
      '#.#C#C#.#C#C#.#',
      '#CC.CCC.CCC.CC#',
      '#C#.#C#C#C#.#C#',
      '#.CC.CC.CC.CC.#',
      '#C#C#C#.#C#C#C#',
      '#C.C.C...C.C.C#',
      '###############'
    ]
  },
  {
    name: 'Sa Mạc Bão Cát',
    icon: '🏜️',
    floorA: '#f6d57a', floorB: '#eac360',
    wallTop: '#d99a5b', wallFront: '#8c5322',
    crateLight: '#c97b36', crateDark: '#874414',
    layout: [
      '###############',
      '#..C.C...C.C..#',
      '#C.##C#.#C##.C#',
      '#CCC.CC.CC.CCC#',
      '#.#C##C.C##C#.#',
      '#CC.CCCCCCC.CC#',
      '#C.C#C...C#C.C#',
      '#CC.CCCCCCC.CC#',
      '#.#C##C.C##C#.#',
      '#CCC.CC.CC.CCC#',
      '#C.##C#.#C##.C#',
      '#..C.C...C.C..#',
      '###############'
    ]
  },
  {
    name: 'Pháo Đài Gạch',
    icon: '🏰',
    floorA: '#94a3b8', floorB: '#8295ad',
    wallTop: '#64748b', wallFront: '#334155',
    crateLight: '#c28149', crateDark: '#78441b',
    layout: [
      '###############',
      '#C...C...C...C#',
      '#C#C##C.C##C#C#',
      '#CC.C.CCC.C.CC#',
      '#.#C#C#.#C#C#.#',
      '#CCC.CC#CC.CCC#',
      '#.CC#C...C#CC.#',
      '#CCC.CC#CC.CCC#',
      '#.#C#C#.#C#C#.#',
      '#CC.C.CCC.C.CC#',
      '#C#C##C.C##C#C#',
      '#C...C...C...C#',
      '###############'
    ]
  },
  {
    name: 'Đấu Trường Băng',
    icon: '❄️',
    floorA: '#bae6fd', floorB: '#93c5fd',
    wallTop: '#38bdf8', wallFront: '#0369a1',
    crateLight: '#e0f2fe', crateDark: '#60a5fa',
    layout: [
      '###############',
      '#C.C.C...C.C.C#',
      '#.C#C.#.#.C#C.#',
      '#CC.C#CCC#C.CC#',
      '#C#CC.C.C.CC#C#',
      '#CC#C##.##C#CC#',
      '#.C.CC...CC.C.#',
      '#CC#C##.##C#CC#',
      '#C#CC.C.C.CC#C#',
      '#CC.C#CCC#C.CC#',
      '#.C#C.#.#.C#C.#',
      '#C.C.C...C.C.C#',
      '###############'
    ]
  },
  {
    name: 'Chung Kết Núi Lửa',
    icon: '🌋',
    floorA: '#d6d3d1', floorB: '#c5bfb9',
    wallTop: '#57534e', wallFront: '#292524',
    crateLight: '#fb923c', crateDark: '#c2410c',
    layout: [
      '###############',
      '#..C.C...C.C..#',
      '#C#C#CC.CC#C#C#',
      '#CCC.C#C#C.CCC#',
      '#C#C#C...C#C#C#',
      '#.CC.C#C#C.CC.#',
      '#CC#CC...CC#CC#',
      '#.CC.C#C#C.CC.#',
      '#C#C#C...C#C#C#',
      '#CCC.C#C#C.CCC#',
      '#C#C#CC.CC#C#C#',
      '#..C.C...C.C..#',
      '###############'
    ]
  }
];

// 4 Lính Xanh phía trên & 4 Lính Đỏ phía dưới (chấp nhận ban đầu lính có thể bị kẹt trong hòm!)
const BLUE_TROOP_SPAWNS = [[2, 1], [4, 1], [10, 1], [12, 1]];
const RED_TROOP_SPAWNS  = [[2, 11], [4, 11], [10, 11], [12, 11]];

const audio = new RetroAudio();
