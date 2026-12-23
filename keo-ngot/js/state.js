'use strict';

/* =======================================================================
   SAVE DATA, DOM REFERENCES, BOARD STATE, FX POOLS, RESIZE & HUD
   ======================================================================= */
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) {}
  return { stages: {}, lastStage: 0 };
}

function writeSave(data) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch (e) {}
}

const saveData = loadSave();

// DOM References
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const stageWrap = document.getElementById('stageWrap');

const hudStage = document.getElementById('hudStage');
const hudMoves = document.getElementById('hudMoves');
const hudScore = document.getElementById('hudScore');
const goalTextPill = document.getElementById('goalTextPill');
const starBarFill = document.getElementById('starBarFill');
const starBadge = document.getElementById('starBadge');

const btnStages = document.getElementById('btnStages');
const btnHint = document.getElementById('btnHint');
const btnHammer = document.getElementById('btnHammer');
const hammerCount = document.getElementById('hammerCount');
const btnRestart = document.getElementById('btnRestart');
const btnPause = document.getElementById('btnPause');
const btnSound = document.getElementById('btnSound');
const hammerBanner = document.getElementById('hammerBanner');

const menuOverlay = document.getElementById('menuOverlay');
const stageGrid = document.getElementById('stageGrid');
const previewTitle = document.getElementById('previewTitle');
const previewMoves = document.getElementById('previewMoves');
const previewDesc = document.getElementById('previewDesc');
const previewRecord = document.getElementById('previewRecord');
const btnPlayStage = document.getElementById('btnPlayStage');

const pauseOverlay = document.getElementById('pauseOverlay');
const btnResume = document.getElementById('btnResume');
const btnPauseRestart = document.getElementById('btnPauseRestart');
const btnPauseMenu = document.getElementById('btnPauseMenu');

const resultOverlay = document.getElementById('resultOverlay');
const resultTag = document.getElementById('resultTag');
const resultHeading = document.getElementById('resultHeading');
const resultStars = document.getElementById('resultStars');
const resultSub = document.getElementById('resultSub');
const statScore = document.getElementById('statScore');
const statCombo = document.getElementById('statCombo');
const statLeft = document.getElementById('statLeft');
const btnNextStage = document.getElementById('btnNextStage');
const btnReplayStage = document.getElementById('btnReplayStage');
const btnResultMenu = document.getElementById('btnResultMenu');

// Core game state
const game = {
  mode: 'menu',        // 'menu', 'playing', 'paused', 'sugar_crush', 'result'
  phase: 'idle',       // 'idle', 'swapping', 'reverting', 'popping', 'falling', 'shuffling'
  stageIdx: Math.min(STAGES.length - 1, Math.max(0, saveData.lastStage || 0)),
  selectedMenuIdx: Math.min(STAGES.length - 1, Math.max(0, saveData.lastStage || 0)),
  score: 0,
  movesLeft: 20,
  hammersLeft: 2,
  hammerMode: false,
  combo: 0,
  maxCombo: 1,
  worldTime: 0,
  idleTime: 0,
  phaseTimer: 0,
  crushTimer: 0,
  shakeTimer: 0,
  shakeMag: 0,
  // Board matrices (8x8)
  grid: [],            // Candy object or null
  blocked: [],         // boolean (cut wall 'X')
  icing: [],           // number 0..3 (cracker 'I'/'J'=1, choco 'B'/'D'/'F'=2, ice-wafer 'T'/'E'=3)
  jelly: [],           // number 0..3 (jelly layers 1..3)
  locked: [],          // number 0..1 (sugar cage lock 'L'/'K'/'Q'/'W')
  choco: [],           // number 0..1 (spreading chocolate 'C'/'H'/'V')
  initialJellyCount: 0,
  totalJellyLeft: 0,
  totalIcingLeft: 0,
  totalLockLeft: 0,
  totalChocoLeft: 0,
  chocoBrokenThisTurn: false,
  turnActionTaken: false,
  collected: {},       // colorId -> count
  // Interaction & animation refs
  selected: null,      // { r, c } or null
  dragStart: null,     // { r, c, px, py }
  swapAnim: null,      // { r1, c1, r2, c2, t, dur, reverse }
  lastSwapCells: [],   // cells involved in latest player swap
  hintPair: null,      // [{r,c}, {r,c}] or null
  nextCandyUid: 1,
  hudCache: { stage: '', moves: -1, score: -1, goal: '', hammers: -1, starPct: -1 }
};

const particles = [];
const beams = [];      // laser stripe beams & rainbow lightning bolts
const popups = [];     // floating score numbers
const starbursts = []; // comic praise badges

// Canvas scaling (HiDPI capped <= 2)
let renderScale = 1;
let renderOffX = 0;
let renderOffY = 0;
let canvasDpr = 1;

function resizeCanvas() {
  const rect = stageWrap.getBoundingClientRect();
  const cw = Math.max(220, rect.width);
  const ch = Math.max(220, rect.height);
  canvasDpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(cw * canvasDpr);
  canvas.height = Math.round(ch * canvasDpr);

  const side = Math.min(cw * canvasDpr, ch * canvasDpr);
  renderScale = side / BOARD_LOGICAL;
  renderOffX = Math.floor((cw * canvasDpr - BOARD_LOGICAL * renderScale) * 0.5);
  renderOffY = Math.floor((ch * canvasDpr - BOARD_LOGICAL * renderScale) * 0.5);
}

function cellCenterX(c) {
  return BOARD_PAD + c * CELL_SIZE + CELL_SIZE * 0.5;
}

function cellCenterY(r) {
  return BOARD_PAD + r * CELL_SIZE + CELL_SIZE * 0.5;
}

function screenToCell(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const lx = ((clientX - rect.left) * canvasDpr - renderOffX) / renderScale;
  const ly = ((clientY - rect.top) * canvasDpr - renderOffY) / renderScale;
  const c = Math.floor((lx - BOARD_PAD) / CELL_SIZE);
  const r = Math.floor((ly - BOARD_PAD) / CELL_SIZE);
  if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return null;
  return { r, c };
}

function computeStars(stage, score) {
  let s = 0;
  if (score >= stage.starScores[0]) s = 1;
  if (score >= stage.starScores[1]) s = 2;
  if (score >= stage.starScores[2]) s = 3;
  return s;
}

function getGoalSummaryText(stage) {
  const parts = [];
  if (stage.goalType === 'score') {
    parts.push(`🎯 ${game.score.toLocaleString('vi-VN')} / ${stage.targetScore.toLocaleString('vi-VN')}đ`);
  }
  const compact = stage.goalType === 'mixed' && (
    (stage.requireChoco ? 1 : 0) +
    (game.initialJellyCount > 0 ? 1 : 0) +
    (stage.collectTargets ? Object.keys(stage.collectTargets).length : 0)
  ) >= 3;

  if (stage.goalType === 'choco' || (stage.goalType === 'mixed' && stage.requireChoco)) {
    parts.push(compact ? `🍫 ${game.totalChocoLeft}` : `🍫 Choco: ${game.totalChocoLeft}`);
  }
  if (stage.goalType === 'jelly' || (stage.goalType === 'mixed' && game.initialJellyCount > 0)) {
    parts.push(compact ? `🧊 ${game.totalJellyLeft}` : `🧊 Thạch: ${game.totalJellyLeft}`);
  }
  if (stage.goalType === 'icing' || (stage.goalType === 'mixed' && stage.requireIcing)) {
    parts.push(compact ? `🍪 ${game.totalIcingLeft}` : `🍪 Bánh: ${game.totalIcingLeft}`);
  }
  if ((stage.goalType === 'collect' || stage.goalType === 'mixed') && stage.collectTargets) {
    for (const k in stage.collectTargets) {
      const cid = Number(k);
      const need = stage.collectTargets[k];
      const got = Math.min(need, game.collected[cid] || 0);
      parts.push(`${CANDIES[cid].icon} ${got}/${need}`);
    }
  }
  return parts.join(' • ');
}

function updateHUD(force) {
  const stage = STAGES[game.stageIdx];
  const stageStr = `${stage.id}/${STAGES.length}`;
  if (force || game.hudCache.stage !== stageStr) {
    game.hudCache.stage = stageStr;
    hudStage.textContent = stageStr;
  }

  if (force || game.hudCache.moves !== game.movesLeft) {
    game.hudCache.moves = game.movesLeft;
    hudMoves.textContent = String(game.movesLeft);
    hudMoves.classList.toggle('val-low', game.movesLeft <= 5);
  }

  if (force || game.hudCache.score !== game.score) {
    game.hudCache.score = game.score;
    hudScore.textContent = game.score.toLocaleString('vi-VN');
  }

  const goalStr = getGoalSummaryText(stage);
  if (force || game.hudCache.goal !== goalStr) {
    game.hudCache.goal = goalStr;
    goalTextPill.textContent = goalStr;
  }

  if (force || game.hudCache.hammers !== game.hammersLeft) {
    game.hudCache.hammers = game.hammersLeft;
    hammerCount.textContent = String(game.hammersLeft);
    btnHammer.disabled = game.hammersLeft <= 0;
  }

  const maxStarScore = stage.starScores[2];
  const pct = Math.min(100, Math.round((game.score / maxStarScore) * 100));
  if (force || game.hudCache.starPct !== pct) {
    game.hudCache.starPct = pct;
    starBarFill.style.width = pct + '%';
    const st = computeStars(stage, game.score);
    starBadge.textContent = '★'.repeat(st) + '☆'.repeat(3 - st);
  }
}
