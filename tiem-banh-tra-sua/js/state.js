'use strict';

/* =========================================================================
   TIỆM BÁNH & TRÀ SỮA XÓM TRỌ — DOM REFERENCES, SAVE DATA & GAME STATE
   Dirty-checked HUD updates (zero DOM spam inside 60FPS loop).
   ========================================================================= */

const DOM = {
  stageWrap: document.getElementById('stageWrap'),
  canvas: document.getElementById('gameCanvas'),
  stageToast: document.getElementById('stageToast'),

  topDayBadge: document.getElementById('topDayBadge'),
  btnShopTop: document.getElementById('btnShopTop'),
  btnRecipeTop: document.getElementById('btnRecipeTop'),
  btnDaysTop: document.getElementById('btnDaysTop'),
  btnRestart: document.getElementById('btnRestart'),
  btnPause: document.getElementById('btnPause'),
  btnBgm: document.getElementById('btnBgm'),
  btnSound: document.getElementById('btnSound'),

  hudDay: document.getElementById('hudDay'),
  hudMoney: document.getElementById('hudMoney'),
  hudGoal: document.getElementById('hudGoal'),
  hudBank: document.getElementById('hudBank'),
  hudCombo: document.getElementById('hudCombo'),
  feverBox: document.getElementById('feverBox'),
  hudFeverFill: document.getElementById('hudFeverFill'),
  hudFeverPct: document.getElementById('hudFeverPct'),
  hudServed: document.getElementById('hudServed'),
  hudTime: document.getElementById('hudTime'),

  // Menu Overlay
  menuOverlay: document.getElementById('menuOverlay'),
  menuBankVal: document.getElementById('menuBankVal'),
  menuStarsVal: document.getElementById('menuStarsVal'),
  menuEndlessVal: document.getElementById('menuEndlessVal'),
  dayGrid: document.getElementById('dayGrid'),
  previewTitle: document.getElementById('previewTitle'),
  previewTarget: document.getElementById('previewTarget'),
  previewDesc: document.getElementById('previewDesc'),
  previewMenuChips: document.getElementById('previewMenuChips'),
  btnPlayDay: document.getElementById('btnPlayDay'),
  btnMenuShop: document.getElementById('btnMenuShop'),
  btnMenuRecipe: document.getElementById('btnMenuRecipe'),

  // Shop Overlay
  shopOverlay: document.getElementById('shopOverlay'),
  shopBankVal: document.getElementById('shopBankVal'),
  shopGrid: document.getElementById('shopGrid'),
  btnShopClose: document.getElementById('btnShopClose'),

  // Recipe Overlay
  recipeOverlay: document.getElementById('recipeOverlay'),
  btnRecipeClose: document.getElementById('btnRecipeClose'),

  // Pause Overlay
  pauseOverlay: document.getElementById('pauseOverlay'),
  pauseSubInfo: document.getElementById('pauseSubInfo'),
  btnResume: document.getElementById('btnResume'),
  btnPauseRestart: document.getElementById('btnPauseRestart'),
  btnPauseMenu: document.getElementById('btnPauseMenu'),

  // Result Overlay
  resultOverlay: document.getElementById('resultOverlay'),
  resultTag: document.getElementById('resultTag'),
  resultHeading: document.getElementById('resultHeading'),
  resultStars: document.getElementById('resultStars'),
  resultSub: document.getElementById('resultSub'),
  statRevenue: document.getElementById('statRevenue'),
  statTips: document.getElementById('statTips'),
  statServed: document.getElementById('statServed'),
  statCombo: document.getElementById('statCombo'),
  resultUnlockBanner: document.getElementById('resultUnlockBanner'),
  btnNextDay: document.getElementById('btnNextDay'),
  btnResultShop: document.getElementById('btnResultShop'),
  btnReplayDay: document.getElementById('btnReplayDay'),
  btnResultMenu: document.getElementById('btnResultMenu')
};

const ctx = DOM.canvas.getContext('2d');

/* ---- PERSISTENT SAVE DATA ---- */
function createDefaultSave() {
  return {
    bank: 0,
    unlockedDay: 1,
    selectedDay: 1,
    dayStars: {},       // { "1": 3, "2": 2, ... }
    dayBest: {},        // { "1": 350, ... }
    endlessBest: 0,
    upgrades: {
      ovenSpeed: 1,
      teaTurbo: 1,
      plates: 1,
      antiBurn: 1,
      cafeVibe: 1,
      candyJar: 1
    }
  };
}

function loadSaveData() {
  const def = createDefaultSave();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return def;
    def.bank = Math.max(0, Number(parsed.bank) || 0);
    def.unlockedDay = Math.max(1, Math.min(8, Number(parsed.unlockedDay) || 1));
    def.selectedDay = Math.max(1, Math.min(8, Number(parsed.selectedDay) || 1));
    def.endlessBest = Math.max(0, Number(parsed.endlessBest) || 0);
    if (parsed.dayStars && typeof parsed.dayStars === 'object') def.dayStars = parsed.dayStars;
    if (parsed.dayBest && typeof parsed.dayBest === 'object') def.dayBest = parsed.dayBest;
    if (parsed.upgrades && typeof parsed.upgrades === 'object') {
      for (const k in def.upgrades) {
        if (parsed.upgrades[k] >= 1) def.upgrades[k] = Number(parsed.upgrades[k]);
      }
    }
    return def;
  } catch (e) {
    return def;
  }
}

function persistSaveData() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
  } catch (e) {}
}

const saveData = loadSaveData();

/* ---- RUNTIME STATE ---- */
const state = {
  phase: 'menu',         // 'menu' | 'playing' | 'paused' | 'result'
  modalReturnPhase: 'menu',
  dayNum: 1,
  dayCfg: DAYS[0],
  isEndless: false,

  timeLeft: 90,
  elapsed: 0,
  revenue: 0,
  tips: 0,
  servedCount: 0,
  perfectCount: 0,
  lostCount: 0,
  maxEndlessLost: 5,

  combo: 0,
  maxCombo: 1,
  comboTimer: 0,

  feverMeter: 0,         // 0..100
  feverActive: false,
  feverTimer: 0,
  feverDuration: 12,

  candiesLeft: 2,
  bellCooldown: 0,
  spawnTimer: 1.0,
  totalSpawned: 0,
  criticSpawned: false,

  seats: [null, null, null],
  drinks: [],
  ovens: [],
  plates: [],

  selectedDrinkIdx: 0,
  selectedPlateIdx: 0,

  pointer: { x: 600, y: 360, down: false },
  hoverZone: null,
  drag: {
    active: false,
    kind: null,          // 'drink' | 'plate'
    idx: -1,
    x: 0,
    y: 0,
    startX: 0,
    startY: 0,
    moved: false
  },

  // Visual FX arrays (strictly capped in game.js)
  flyItems: [],
  particles: [],
  popups: [],
  starbursts: [],

  // Ambient animation timers
  animTime: 0,
  manekiBounce: 0,
  registerBounce: 0,
  shakeAmt: 0,
  toastTimer: 0,
  tapAnims: [0, 0, 0, 0],
  doughAnims: [0, 0, 0, 0, 0],
  teaTopAnims: [0, 0, 0, 0],
  cakeTopAnims: [0, 0, 0, 0],
  sealPressAnim: 0,
  clouds: [
    { x: 120, y: 54, r: 24, spd: 12 },
    { x: 460, y: 42, r: 30, spd: 9 },
    { x: 840, y: 58, r: 22, spd: 14 },
    { x: 1090, y: 46, r: 26, spd: 10 }
  ]
};

function makeEmptyDrink() {
  return {
    status: 'empty',     // 'empty' | 'pouring' | 'open' | 'sealing' | 'ready'
    flavor: null,
    toppings: [],
    fill: 0,             // 0..1
    sweetMin: 0.74,
    sweetMax: 0.93,
    perfectPour: false,
    sealProg: 0,
    wobble: 0,
    popAnim: 0
  };
}

function makeEmptyOven() {
  return {
    status: 'empty',     // 'empty' | 'baking' | 'golden' | 'warning' | 'burnt'
    cakeId: null,
    elapsed: 0,
    bakeTime: 4.5,
    perfectBake: false,
    dinged: false,
    warnTimer: 0,
    bounce: 0
  };
}

function makeEmptyPlate() {
  return {
    cakeId: null,
    toppings: [],
    perfectBake: false,
    bounce: 0,
    drizzleAnim: 0,
    drizzleColor: null
  };
}

/* ---- DIRTY-CHECKED HUD UPDATE ---- */
const hudCache = {
  day: '',
  money: '',
  goal: '',
  bank: '',
  combo: '',
  feverPct: '',
  feverOn: false,
  served: '',
  time: '',
  timeLow: false
};

function formatClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
}

function showStageToast(text, duration) {
  DOM.stageToast.textContent = text;
  DOM.stageToast.classList.remove('hidden');
  state.toastTimer = duration || 2.1;
}

function updateHUD(force) {
  const dayStr = state.isEndless ? '♾️ VÔ TẬN' : (state.dayNum + '/7');
  if (force || hudCache.day !== dayStr) {
    hudCache.day = dayStr;
    DOM.hudDay.textContent = dayStr;
  }

  const moneyStr = state.revenue + 'k';
  if (force || hudCache.money !== moneyStr) {
    hudCache.money = moneyStr;
    DOM.hudMoney.textContent = moneyStr;
  }

  const goalStr = state.isEndless
    ? (' • ❤️' + Math.max(0, state.maxEndlessLost - state.lostCount) + '/' + state.maxEndlessLost)
    : ('/ ' + state.dayCfg.target1 + 'k');
  if (force || hudCache.goal !== goalStr) {
    hudCache.goal = goalStr;
    DOM.hudGoal.textContent = goalStr;
  }

  const bankStr = saveData.bank + 'k';
  if (force || hudCache.bank !== bankStr) {
    hudCache.bank = bankStr;
    DOM.hudBank.textContent = bankStr;
  }

  const comboStr = 'x' + Math.max(1, state.combo);
  if (force || hudCache.combo !== comboStr) {
    hudCache.combo = comboStr;
    DOM.hudCombo.textContent = comboStr;
  }

  const fPctNum = state.feverActive
    ? Math.ceil((state.feverTimer / state.feverDuration) * 100)
    : Math.round(state.feverMeter);
  const fPctStr = state.feverActive ? ('x2 ' + Math.ceil(state.feverTimer) + 's') : (fPctNum + '%');
  if (force || hudCache.feverPct !== fPctStr || hudCache.feverOn !== state.feverActive) {
    hudCache.feverPct = fPctStr;
    hudCache.feverOn = state.feverActive;
    DOM.hudFeverFill.style.width = Math.max(0, Math.min(100, fPctNum)) + '%';
    DOM.hudFeverPct.textContent = fPctStr;
    DOM.feverBox.classList.toggle('is-fever', state.feverActive);
  }

  const servedStr = String(state.servedCount);
  if (force || hudCache.served !== servedStr) {
    hudCache.served = servedStr;
    DOM.hudServed.textContent = servedStr;
  }

  const timeStr = state.isEndless ? formatClock(state.elapsed) : formatClock(state.timeLeft);
  const timeLow = !state.isEndless && state.timeLeft <= 15 && state.phase === 'playing';
  if (force || hudCache.time !== timeStr || hudCache.timeLow !== timeLow) {
    hudCache.time = timeStr;
    hudCache.timeLow = timeLow;
    DOM.hudTime.textContent = timeStr;
    DOM.hudTime.classList.toggle('val-low', timeLow);
  }
}
