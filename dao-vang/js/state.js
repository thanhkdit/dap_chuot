'use strict';

/* =======================================================================
   2. CONSTANTS & GAME STATE
   ======================================================================= */
const W = 900;
const H = 600;
const GROUND_Y = 128;   // Top of bright green grass curb (flappy-boy style!)
const ANCHOR_X = W / 2;
const ANCHOR_Y = 122;   // Pulley pivot right above the excavation pit
const CLAW_BASE_LEN = 34;
const MAX_SWING_ANGLE = 1.28;
const BEST_KEY = 'thanh_gap_xom_tro_2000_best_v1';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// DOM References
const stagePill = document.getElementById('stagePill');
const hudMoney = document.getElementById('hudMoney');
const hudTarget = document.getElementById('hudTarget');
const hudTime = document.getElementById('hudTime');
const hudSandal = document.getElementById('hudSandal');
const hudBest = document.getElementById('hudBest');
const btnSandal = document.getElementById('btnSandal');
const buffsStrip = document.getElementById('buffsStrip');

const overlayMenu = document.getElementById('overlayMenu');
const overlayPause = document.getElementById('overlayPause');
const overlayShop = document.getElementById('overlayShop');
const overlayGameOver = document.getElementById('overlayGameOver');

const shopStageBanner = document.getElementById('shopStageBanner');
const merchantSpeech = document.getElementById('merchantSpeech');
const shopMoney = document.getElementById('shopMoney');
const shopNextTarget = document.getElementById('shopNextTarget');
const shopGrid = document.getElementById('shopGrid');

const endStage = document.getElementById('endStage');
const endMoney = document.getElementById('endMoney');
const endBest = document.getElementById('endBest');
const gameOverReason = document.getElementById('gameOverReason');

const btnPause = document.getElementById('btnPause');
const btnRestart = document.getElementById('btnRestart');
const btnSound = document.getElementById('btnSound');
const soundIcon = document.getElementById('soundIcon');
const soundTxt = document.getElementById('soundTxt');

function loadBest() {
  try {
    const val = parseInt(localStorage.getItem(BEST_KEY) || '0', 10);
    return Number.isFinite(val) ? val : 0;
  } catch (e) { return 0; }
}
function saveBest(val) {
  try { localStorage.setItem(BEST_KEY, String(val)); } catch (e) {}
}

// Hilarious Everyday Vietnamese Items! (value in "k" VND, e.g. 500 = 500k)
const ITEM_DEFS = {
  piggyBig:   { label: 'Heo Đất Béo Ú',     value: 500, weight: 4.9, radius: 34, valuable: true },
  cashStack:  { label: 'Cọc Tiền 500k',     value: 260, weight: 2.6, radius: 25, valuable: true },
  coin5k:     { label: 'Xu 5000 Sáng Loáng',value: 110, weight: 1.35, radius: 17, valuable: true },
  goldRing:   { label: 'Nhẫn Vàng 9999',    value: 680, weight: 1.2, radius: 17, valuable: true, isJewelry: true },
  watchLux:   { label: 'Đồng Hồ Hiệu Xịn',  value: 820, weight: 1.15, radius: 16, valuable: true, isJewelry: true },
  mysteryBox: { label: 'Hộp Túi Mù ?',      value: 0,   weight: 2.0, radius: 22, valuable: true, isMystery: true },
  ratGold:    { label: 'Chuột Ôm Vàng',     value: 620, weight: 1.45, radius: 22, valuable: true, isJewelry: true, mobile: true, speed: 82 },
  chicken:    { label: 'Gà Đẻ Trứng Vàng',  value: 220, weight: 1.25, radius: 20, valuable: true, mobile: true, speed: 108 },
  poopBig:    { label: 'Cục Shit Khổng Lồ', value: 5,   weight: 5.5, radius: 31, valuable: false, isJunk: true, isPoop: true },
  poopMed:    { label: 'Cục Shit Bốc Mùi',  value: 3,   weight: 3.3, radius: 22, valuable: false, isJunk: true, isPoop: true },
  concrete:   { label: 'Khối Bê Tông',      value: 20,  weight: 4.8, radius: 29, valuable: false, isJunk: true },
  oldSandal:  { label: 'Dép Đứt Quai',      value: 12,  weight: 1.5, radius: 19, valuable: false, isJunk: true },
  voltBox:    { label: 'Ổ Điện Cao Áp Hở',  value: 0,   weight: 1.0, radius: 22, valuable: false, isShock: true }
};

const state = {
  phase: 'menu', // 'menu' | 'playing' | 'paused' | 'shop' | 'gameover'
  stage: 1,
  money: 0,
  target: 650,
  best: loadBest(),
  timeLeft: 65,
  lastWholeSecond: 65,
  sandals: 2, // Start with 2 Dép Tổ Ong so player immediately enjoys slapping poop!

  buffs: {
    redbull: false,   // Trà sữa Tăng Lực x2
    luckyEnv: false,  // Bao Lì Xì Hên Xui
    loupe: false,     // Kính Lúp Tiệm Vàng (+60% jewelry/rat)
    laser: false      // Đèn Laser Ngắm Chuẩn
  },

  claw: {
    mode: 'swing', // 'swing' | 'extend' | 'retract'
    angle: 0,
    swingDir: 1,
    swingSpeed: 1.5,
    length: CLAW_BASE_LEN,
    caught: null,
    winchRot: 0
  },

  // Flying spinning Dép Tổ Ong down the rope
  sandalThrow: null, // { t, duration }

  // Hero comedy animation states (just like flappy-boy!)
  heroMood: 'normal', // 'normal' | 'strain' | 'happy' | 'gross' | 'power' | 'shock'
  heroMoodTimer: 0,
  shockTimer: 0,      // X-ray skeleton flicker timer when hitting exposed power box!
  singedTimer: 0,     // Frizzy smoking afro hair right after getting zapped!
  shockSource: null,  // { x, y }
  flashAlpha: 0,
  flashColor: '#7df9ff',

  items: [],
  particles: [],
  starbursts: [],
  popups: [],
  smoke: [],
  clouds: [],
  houses: [],
  pebbles: [],
  shakeTime: 0,
  shakeMag: 0,
  elapsed: 0,
  stageClearDelay: 0,
  shopItems: []
};

/* =======================================================================
   3. NEIGHBORHOOD SCENERY INITIALIZATION (FLAPPY-BOY STYLE!)
   ======================================================================= */
function initScenery() {
  state.clouds = [
    { x: 95, y: 34, s: 0.9, v: 13 },
    { x: 320, y: 26, s: 0.7, v: 9 },
    { x: 640, y: 36, s: 1.0, v: 14 },
    { x: 825, y: 24, s: 0.75, v: 10 }
  ];

  // Distant Vietnamese neighborhood tube houses (nhà ống) — exact flappy-boy style!
  state.houses = [];
  const colors = ['#74a9d8', '#689cc9', '#82b4de', '#5f91bd'];
  let hx = 0;
  while (hx < W + 40) {
    const w = 36 + Math.floor(Math.random() * 34);
    const h = 42 + Math.floor(Math.random() * 54);
    state.houses.push({
      x: hx,
      w,
      h,
      color: colors[Math.floor(Math.random() * colors.length)],
      slanted: Math.random() < 0.45
    });
    hx += w + 4;
  }

  // Subtle dirt pebbles & buried pipe details underground
  state.pebbles = [];
  for (let i = 0; i < 42; i++) {
    state.pebbles.push({
      x: 20 + Math.random() * (W - 40),
      y: GROUND_Y + 46 + Math.random() * (H - GROUND_Y - 62),
      rx: 4 + Math.random() * 8,
      ry: 2.5 + Math.random() * 4.5,
      rot: Math.random() * Math.PI,
      alpha: 0.1 + Math.random() * 0.12
    });
  }
}
