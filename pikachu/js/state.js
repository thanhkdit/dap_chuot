'use strict';

/* =======================================================================
   4. DOM REFERENCES & GAME STATE
   ======================================================================= */
const boardStage = document.getElementById('boardStage');
const boardGrid = document.getElementById('boardGrid');
const fxCanvas = document.getElementById('fxCanvas');
const fxCtx = fxCanvas.getContext('2d');
const stageBanner = document.getElementById('stageBanner');

const hudLevelPill = document.getElementById('hudLevelPill');
const hudScore = document.getElementById('hudScore');
const hudHigh = document.getElementById('hudHigh');
const hudCombo = document.getElementById('hudCombo');
const hudTimeText = document.getElementById('hudTimeText');
const timerFill = document.getElementById('timerFill');

const btnHint = document.getElementById('btnHint');
const btnShuffle = document.getElementById('btnShuffle');
const btnPause = document.getElementById('btnPause');
const btnSound = document.getElementById('btnSound');
const btnMenu = document.getElementById('btnMenu');
const hintCountEl = document.getElementById('hintCount');
const shuffleCountEl = document.getElementById('shuffleCount');
const soundIcon = document.getElementById('soundIcon');
const soundLabel = document.getElementById('soundLabel');

const startOverlay = document.getElementById('startOverlay');
const pauseOverlay = document.getElementById('pauseOverlay');
const levelClearOverlay = document.getElementById('levelClearOverlay');
const gameOverOverlay = document.getElementById('gameOverOverlay');

const startDiffInfo = document.getElementById('startDiffInfo');
const diffButtons = Array.from(document.querySelectorAll('.diff-btn'));
const btnStart = document.getElementById('btnStart');
const btnResume = document.getElementById('btnResume');
const btnPauseMenu = document.getElementById('btnPauseMenu');
const btnNextLevel = document.getElementById('btnNextLevel');
const btnReplay = document.getElementById('btnReplay');

const lcTitle = document.getElementById('lcTitle');
const lcSub = document.getElementById('lcSub');
const lcBonus = document.getElementById('lcBonus');
const lcScore = document.getElementById('lcScore');

const goNewRecord = document.getElementById('goNewRecord');
const goSub = document.getElementById('goSub');
const goScore = document.getElementById('goScore');
const goHigh = document.getElementById('goHigh');

const state = {
  phase: 'menu',       // 'menu' | 'playing' | 'paused' | 'levelclear' | 'gameover'
  difficulty: 'normal',
  level: 1,
  rows: 8,
  cols: 12,
  board: [],           // Padded (rows + 2) x (cols + 2) array; 0 = empty, 1..24 = icon id
  remaining: 0,
  score: 0,
  highScores: { easy: 0, normal: 0, hard: 0, extreme: 0 },
  timeLeft: 210,
  maxTime: 210,
  hints: 3,
  shuffles: 3,
  combo: 0,
  lastMatchTime: 0,
  selected: null,      // { r, c }
  hintPair: null,      // [{ r, c }, { r, c }]
  // Visual FX state for overlay canvas
  bolts: [],
  particles: [],
  popups: [],
  bannerTimer: 0
};

/* =======================================================================
   5. HIGH SCORE STORAGE & HUD UPDATES
   ======================================================================= */
function loadHighScores() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state.highScores = Object.assign({ easy: 0, normal: 0, hard: 0, extreme: 0 }, parsed);
    }
  } catch (e) { /* Ignore storage errors */ }
}

function saveHighScores() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.highScores));
  } catch (e) { /* Ignore storage errors */ }
}

function getCurrentHigh() {
  return state.highScores[state.difficulty] || 0;
}

function syncDifficultyUI() {
  const cfg = DIFFICULTIES[state.difficulty];
  diffButtons.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.diff === state.difficulty);
  });
  const totalUserImgs = USER_ICON_IDS.length;
  let mixText = `${cfg.types} hình`;
  if (imagesDiscoveryDone && totalUserImgs > 0) {
    const uUsed = Math.min(totalUserImgs, cfg.types);
    const pUsed = Math.max(0, cfg.types - uUsed);
    mixText = pUsed > 0 ? `${uUsed} ảnh + ${pUsed} Pokemon` : `${uUsed}/${totalUserImgs} ảnh user`;
  }
  startDiffInfo.innerHTML = `
    <span>${cfg.rows}×${cfg.cols} (${cfg.rows * cfg.cols} ô) • ${mixText} • ${cfg.time}s</span>
    <span>🏆 Kỷ lục: ${getCurrentHigh().toLocaleString('vi-VN')}</span>
  `;
  hudHigh.textContent = getCurrentHigh().toLocaleString('vi-VN');
}

function updateHUD() {
  const rule = LEVEL_RULES[(state.level - 1) % LEVEL_RULES.length];
  hudLevelPill.textContent = `Màn ${state.level}: ${rule.name} ${rule.icon}`;
  hudScore.textContent = state.score.toLocaleString('vi-VN');
  hudHigh.textContent = getCurrentHigh().toLocaleString('vi-VN');

  const displayCombo = Math.max(1, state.combo);
  hudCombo.textContent = `x${displayCombo}`;
  hudCombo.classList.toggle('hot', state.combo >= 3);

  hintCountEl.textContent = state.hints;
  shuffleCountEl.textContent = state.shuffles;
  btnHint.disabled = state.phase !== 'playing' || state.hints <= 0;
  btnShuffle.disabled = state.phase !== 'playing' || state.shuffles <= 0;
  btnPause.disabled = state.phase !== 'playing' && state.phase !== 'paused';

  const pct = Math.max(0, Math.min(100, (state.timeLeft / state.maxTime) * 100));
  timerFill.style.width = pct + '%';
  timerFill.classList.remove('warn', 'danger');
  if (pct < 22) timerFill.classList.add('danger');
  else if (pct < 48) timerFill.classList.add('warn');
  hudTimeText.textContent = Math.ceil(Math.max(0, state.timeLeft)) + 's';
}

function showBanner(text) {
  stageBanner.textContent = text;
  stageBanner.classList.add('show');
  clearTimeout(state.bannerTimer);
  state.bannerTimer = setTimeout(() => {
    stageBanner.classList.remove('show');
  }, 1900);
}

/* =======================================================================
   6. RESPONSIVE BOARD SIZING & OVERLAY CANVAS SYNC
   ======================================================================= */
function resizeBoard() {
  const rect = boardStage.getBoundingClientRect();
  const padX = 36; // Extra breathing room for outer border lightning paths
  const padY = 36;
  const availW = Math.max(200, rect.width - padX);
  const availH = Math.max(180, rect.height - padY);

  const gap = 3;
  const maxTileW = Math.floor((availW - gap * (state.cols - 1)) / state.cols);
  const maxTileH = Math.floor(((availH - gap * (state.rows - 1)) / state.rows) / 1.06);
  const size = Math.max(24, Math.min(maxTileW, maxTileH, 68));

  boardGrid.style.setProperty('--cols', state.cols);
  boardGrid.style.setProperty('--rows', state.rows);
  boardGrid.style.setProperty('--tile-w', size + 'px');
  boardGrid.style.setProperty('--tile-h', Math.round(size * 1.06) + 'px');

  // Resize FX overlay canvas to match boardStage in DPR pixels
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  fxCanvas.width = Math.floor(rect.width * dpr);
  fxCanvas.height = Math.floor(rect.height * dpr);
  fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// Convert padded grid coordinate (r, c) to pixel center relative to boardStage
function getCellCenterPx(r, c) {
  const stageRect = boardStage.getBoundingClientRect();
  const gridRect = boardGrid.getBoundingClientRect();
  const cellW = (gridRect.width + 3) / state.cols;
  const cellH = (gridRect.height + 3) / state.rows;
  const originX = gridRect.left - stageRect.left;
  const originY = gridRect.top - stageRect.top;
  return {
    x: originX + (c - 1) * cellW + (cellW - 3) * 0.5,
    y: originY + (r - 1) * cellH + (cellH - 3) * 0.5
  };
}
