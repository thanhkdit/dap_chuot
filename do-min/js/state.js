'use strict';

/* =======================================================================
   3. DIFFICULTY PRESETS & GAME STATE
   ======================================================================= */
const DIFFS = {
  easy:   { label: 'Dễ (9×9)',       cols: 9,  rows: 9,  mines: 10, hints: 2 },
  normal: { label: 'Chuẩn (14×12)',  cols: 14, rows: 12, mines: 28, hints: 2 },
  hard:   { label: 'Khó (18×14)',    cols: 18, rows: 14, mines: 52, hints: 2 },
  insane: { label: 'Siêu Gắt (22×14)', cols: 22, rows: 14, mines: 76, hints: 1 }
};

const BEST_PREFIX = 'do_min_xom_tro_2000_best_';

// DOM elements
const boardStage = document.getElementById('boardStage');
const mineGrid = document.getElementById('mineGrid');
const hudMines = document.getElementById('hudMines');
const hudTime = document.getElementById('hudTime');
const hudBest = document.getElementById('hudBest');
const heroFaceSlot = document.getElementById('heroFaceSlot');
const btnHeroReset = document.getElementById('btnHeroReset');
const btnMode = document.getElementById('btnMode');
const modeTitle = document.getElementById('modeTitle');
const modeSub = document.getElementById('modeSub');
const btnHint = document.getElementById('btnHint');
const hintLeftEl = document.getElementById('hintLeft');
const btnSound = document.getElementById('btnSound');
const soundIcon = document.getElementById('soundIcon');
const soundTxt = document.getElementById('soundTxt');
const comicToast = document.getElementById('comicToast');

const overlayResult = document.getElementById('overlayResult');
const resBanner = document.getElementById('resBanner');
const resTitle = document.getElementById('resTitle');
const resSub = document.getElementById('resSub');
const resDiff = document.getElementById('resDiff');
const resTime = document.getElementById('resTime');
const resBest = document.getElementById('resBest');
const diffButtons = Array.from(document.querySelectorAll('.diff-pill'));

const state = {
  diff: 'normal',
  cols: 14,
  rows: 12,
  minesTotal: 28,
  grid: [],       // 2D array of cell objects
  cellsEl: [],    // 2D array of button DOM nodes
  phase: 'ready', // 'ready' | 'playing' | 'won' | 'lost'
  flagMode: false,
  flagsPlaced: 0,
  revealedCount: 0,
  hintsLeft: 2,
  elapsed: 0,
  timerId: null,
  toastTimer: null
};

function loadBest(diff = state.diff) {
  try {
    const v = parseInt(localStorage.getItem(BEST_PREFIX + diff) || '0', 10);
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch (e) { return null; }
}
function saveBest(diff, sec) {
  try { localStorage.setItem(BEST_PREFIX + diff, String(sec)); } catch (e) {}
}
