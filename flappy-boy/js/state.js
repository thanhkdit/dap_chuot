'use strict';

/* =======================================================================
   3. DOM REFERENCES & GAME STATE
   ======================================================================= */
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const stageWrap = document.getElementById('stageWrap');

const liveScoreEl = document.getElementById('liveScore');
const topHighPill = document.getElementById('topHighPill');
const footerDiff = document.getElementById('footerDiff');
const btnSound = document.getElementById('btnSound');
const soundIcon = document.getElementById('soundIcon');
const soundLabel = document.getElementById('soundLabel');

const startOverlay = document.getElementById('startOverlay');
const gameOverOverlay = document.getElementById('gameOverOverlay');
const btnStart = document.getElementById('btnStart');
const btnReplay = document.getElementById('btnReplay');
const diffButtons = Array.from(document.querySelectorAll('.diff-btn'));

const goScoreEl = document.getElementById('goScore');
const goBestEl = document.getElementById('goBest');
const goSubEl = document.getElementById('goSub');
const medalCircleEl = document.getElementById('medalCircle');
const medalNameEl = document.getElementById('medalName');
const newBestBadge = document.getElementById('newBestBadge');

const state = {
  phase: 'menu',        // 'menu' | 'playing' | 'shocking' | 'falling' | 'gameover'
  difficulty: 'normal',
  score: 0,
  best: 0,
  width: 480,
  height: 620,
  dpr: 1,
  time: 0,

  // Tied-up cartoon player physics & animation state
  player: {
    x: 120,
    y: 260,
    vy: 0,
    radius: 17,         // Fair circular hitbox radius
    rot: 0,
    wiggleTimer: 0,
    singed: false
  },

  // Electrocution animation state
  shockTimer: 0,
  shockDuration: 0.82,
  shockOrigin: { x: 120, y: 260 },
  shakeTimer: 0,
  shakePower: 0,
  flashAlpha: 0,
  flashColor: '#7df9ff',
  deathCause: 'pole',   // 'pole' | 'ground' | 'ceiling'
  gameOverStamp: 0,

  // World entities
  poles: [],
  puffs: [],
  smoke: [],
  sparks: [],
  clouds: [],
  houses: [],
  groundOffset: 0,
  houseOffset: 0
};

/* =======================================================================
   4. STORAGE & UI HELPERS
   ======================================================================= */
function loadBest(diff = state.difficulty) {
  try {
    const v = parseInt(localStorage.getItem(STORAGE_PREFIX + diff) || '0', 10);
    return Number.isFinite(v) ? v : 0;
  } catch (e) {
    return 0;
  }
}

function saveBest(val, diff = state.difficulty) {
  try {
    localStorage.setItem(STORAGE_PREFIX + diff, String(val));
  } catch (e) { /* Ignore storage errors */ }
}

function syncDifficultyUI() {
  const cfg = DIFFICULTIES[state.difficulty];
  state.best = loadBest();
  topHighPill.textContent = 'KỶ LỤC: ' + state.best;
  footerDiff.textContent = 'ĐỘ KHÓ: ' + cfg.label;
  diffButtons.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.diff === state.difficulty);
  });
}

function bumpLiveScore() {
  liveScoreEl.textContent = state.score;
  liveScoreEl.classList.remove('bump');
  void liveScoreEl.offsetWidth;
  liveScoreEl.classList.add('bump');
  setTimeout(() => liveScoreEl.classList.remove('bump'), 95);
}

/* =======================================================================
   5. CANVAS RESIZING & PARALLAX SCENERY INITIALIZATION
   ======================================================================= */
function initScenery() {
  state.clouds = [];
  for (let i = 0; i < 6; i++) {
    state.clouds.push({
      x: Math.random() * state.width,
      y: 38 + Math.random() * (state.height * 0.36),
      scale: 0.65 + Math.random() * 0.65,
      speed: 12 + Math.random() * 14
    });
  }

  // Distant Vietnamese neighborhood rooftops (tube houses & tiled roofs)
  state.houses = [];
  let hx = 0;
  const colors = ['#74a9d8', '#689cc9', '#82b4de', '#5f91bd'];
  while (hx < state.width + 260) {
    const w = 36 + Math.floor(Math.random() * 34);
    const h = 48 + Math.floor(Math.random() * 68);
    state.houses.push({
      x: hx,
      w,
      h,
      color: colors[Math.floor(Math.random() * colors.length)],
      slanted: Math.random() < 0.45,
      windows: Math.floor(h / 24)
    });
    hx += w + 4;
  }
}

function resizeCanvas() {
  const rect = stageWrap.getBoundingClientRect();
  const w = Math.max(280, Math.floor(rect.width));
  const h = Math.max(360, Math.floor(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  state.width = w;
  state.height = h;
  state.dpr = dpr;

  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  state.player.x = Math.round(w * 0.28);
  if (state.phase === 'menu') {
    state.player.y = (h - GROUND_HEIGHT) * 0.46;
  }
  if (state.clouds.length === 0) initScenery();
}
