'use strict';

/* =======================================================================
   2. CONSTANTS, SLOWER EVOLUTION CURVE, 11 CREATURE SPECIES & DIFFICULTY
   ======================================================================= */
const W = 900;
const H = 590;
const SURFACE_Y = 92; // Extra sky & riverbank space for the Electro-Fisher Boat!
const BEST_KEY = 'ca_lon_nuot_ca_be_2000_best_v1';
const MAX_PARTICLES = 130;

// Slower, deeper 5-Tier Growth Progression (takes real hunting & dodging!)
const PLAYER_TIERS = [
  { tier: 1, name: 'CÁ BỐNG',       r: 16, needXp: 240,  speed: 292 },
  { tier: 2, name: 'CÁ RÔ MŨM MĨM', r: 23, needXp: 640,  speed: 310 },
  { tier: 3, name: 'CÁ CHÉP XÓM',   r: 31, needXp: 1280, speed: 324 },
  { tier: 4, name: 'CÁ LÓC KÍNH',   r: 40, needXp: 2180, speed: 336 },
  { tier: 5, name: 'VUA AO LÀNG',   r: 49, needXp: 3400, speed: 348 }
];

// 11 Hilarious Vietnamese Pond Creatures across Tier 0..5 (Tôm, Cua, Cá, Gà, Chó, Cá Sấu, Cá Mập!)
const CREATURE_SPECS = [
  { kind: 'shrimp',   tier: 0, label: 'Tôm Sú Đỏ',      r: 10, xp: 10, score: 30,  speed: 108, body: '#fb7185', fin: '#e11d48', belly: '#ffe4e6' },
  { kind: 'tadpole',  tier: 0, label: 'Nòng Nọc',       r: 9,  xp: 9,  score: 25,  speed: 122, body: '#334155', fin: '#0f172a', belly: '#94a3b8' },
  { kind: 'guppy',    tier: 1, label: 'Cá Bảy Màu',     r: 14, xp: 16, score: 55,  speed: 118, body: '#38bdf8', fin: '#0284c7', belly: '#e0f2fe' },
  { kind: 'crab',     tier: 1, label: 'Cua Đồng',       r: 15, xp: 18, score: 65,  speed: 104, body: '#ef4444', fin: '#b91c1c', belly: '#fecaca' },
  { kind: 'goldfish', tier: 2, label: 'Cá Vàng Béo',    r: 21, xp: 28, score: 115, speed: 128, body: '#facc15', fin: '#f97316', belly: '#fef9c3' },
  { kind: 'chicken',  tier: 2, label: 'Gà Đeo Phao',    r: 22, xp: 32, score: 140, speed: 120, body: '#ffffff', fin: '#facc15', belly: '#fef08a' },
  { kind: 'catfish',  tier: 3, label: 'Cá Trê Râu',     r: 29, xp: 45, score: 210, speed: 140, body: '#4ade80', fin: '#15803d', belly: '#dcfce7' },
  { kind: 'dog',      tier: 3, label: 'Cậu Vàng Lặn',   r: 30, xp: 50, score: 240, speed: 146, body: '#f59e0b', fin: '#b45309', belly: '#fef3c7' },
  { kind: 'piranha',  tier: 4, label: 'Cá Piranha',     r: 38, xp: 68, score: 350, speed: 158, body: '#c084fc', fin: '#7e22ce', belly: '#f3e8ff' },
  { kind: 'croc',     tier: 4, label: 'Cá Sấu Ao Làng', r: 40, xp: 75, score: 390, speed: 154, body: '#16a34a', fin: '#14532d', belly: '#bbf7d0' },
  { kind: 'shark',    tier: 5, label: 'Cá Mập Kính',    r: 49, xp: 105, score: 580, speed: 174, body: '#64748b', fin: '#334155', belly: '#e2e8f0' }
];

// Increased Difficulty Tiers!
const DIFFICULTIES = {
  normal: {
    label: 'Gắt',
    lives: 5, maxFish: 24, predRatio: 0.39, chaseAggro: 1.05,
    hazardCD: 4.1, maxHazards: 5,
    netCD: 5.8, netWarn: 1.3, netW: 142, netActive: 2.0, boatSpeed: 185, dragSpeed: 88,
    scoreMult: 1.0
  },
  hard: {
    label: 'Siêu Gắt',
    lives: 5, maxFish: 27, predRatio: 0.47, chaseAggro: 1.4,
    hazardCD: 3.1, maxHazards: 7,
    netCD: 4.5, netWarn: 1.12, netW: 162, netActive: 2.2, boatSpeed: 215, dragSpeed: 112,
    scoreMult: 1.35
  },
  hell: {
    label: 'Địa Ngục',
    lives: 5, maxFish: 30, predRatio: 0.54, chaseAggro: 1.75,
    hazardCD: 2.3, maxHazards: 9,
    netCD: 3.5, netWarn: 0.96, netW: 178, netActive: 2.4, boatSpeed: 245, dragSpeed: 138,
    scoreMult: 1.8
  }
};
