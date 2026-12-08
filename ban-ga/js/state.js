'use strict';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// DOM elements
const stagePill = document.getElementById('stagePill');
const hudScore = document.getElementById('hudScore');
const hudHpLbl = document.getElementById('hudHpLbl');
const hpFill = document.getElementById('hpFill');
const hudWeaponLbl = document.getElementById('hudWeaponLbl');
const heatFill = document.getElementById('heatFill');
const hudBombs = document.getElementById('hudBombs');
const hudBest = document.getElementById('hudBest');
const btnBomb = document.getElementById('btnBomb');
const btnTouchBomb = document.getElementById('btnTouchBomb');
const touchBombCount = document.getElementById('touchBombCount');
const btnTouchFire = document.getElementById('btnTouchFire');
const btnAutoFire = document.getElementById('btnAutoFire');
const joyZone = document.getElementById('joyZone');
const joyKnob = document.getElementById('joyKnob');

const overlayMenu = document.getElementById('overlayMenu');
const overlayPause = document.getElementById('overlayPause');
const overlayEnd = document.getElementById('overlayEnd');
const endBanner = document.getElementById('endBanner');
const endTitle = document.getElementById('endTitle');
const endSub = document.getElementById('endSub');
const endStage = document.getElementById('endStage');
const endScore = document.getElementById('endScore');
const endBest = document.getElementById('endBest');
const btnEndPrimary = document.getElementById('btnEndPrimary');

const btnPause = document.getElementById('btnPause');
const btnRestart = document.getElementById('btnRestart');
const btnSound = document.getElementById('btnSound');
const soundIcon = document.getElementById('soundIcon');
const soundTxt = document.getElementById('soundTxt');
const diffButtons = Array.from(document.querySelectorAll('.diff-btn'));
const chapterTitleLbl = document.getElementById('chapterTitleLbl');
const chapterTabs = document.getElementById('chapterTabs');
const stageGrid = document.getElementById('stageGrid');
const btnUnlockAll = document.getElementById('btnUnlockAll');
const btnStartEl = document.getElementById('btnStart');

function loadBest() {
  try {
    const v = parseInt(localStorage.getItem(BEST_KEY) || '0', 10);
    return Number.isFinite(v) ? v : 0;
  } catch (e) { return 0; }
}
function saveBest(v) {
  try { localStorage.setItem(BEST_KEY, String(v)); } catch (e) {}
}
function loadUnlocked() {
  try {
    const v = parseInt(localStorage.getItem(UNLOCKED_KEY) || '1', 10);
    return Number.isFinite(v) ? Math.max(1, Math.min(MAX_STAGES, v)) : 1;
  } catch (e) { return 1; }
}
function saveUnlocked(v) {
  const clamped = Math.max(1, Math.min(MAX_STAGES, v));
  if (clamped > state.unlockedStage) {
    state.unlockedStage = clamped;
    try { localStorage.setItem(UNLOCKED_KEY, String(clamped)); } catch (e) {}
  }
}

const state = {
  phase: 'menu', // 'menu' | 'playing' | 'paused' | 'victory' | 'gameover'
  difficulty: 'easy',
  loopCount: 1, // NG+ multiplier if player beats stage 35 and continues
  stage: 1,
  unlockedStage: loadUnlocked(),
  selectedChapter: 1,
  selectedStartStage: 1,
  score: 0,
  best: loadBest(),
  time: 0,

  player: {
    x: W / 2,
    y: H - 64,
    targetX: W / 2,
    targetY: H - 64,
    usingMouse: false,
    hp: 100,
    maxHp: 100,
    weaponType: 'spread', // 'spread' | 'laser' | 'plasma' | 'homing' | 'sandal_shot' | 'lightning' | 'flame' | 'boomerang'
    weaponLevel: 1,       // 1..5
    doubleTimer: 0,       // >0: x2 bullets fired for 12s!
    bombs: 3,
    heat: 0,              // 0..100
    overheated: false,
    fireCooldown: 0,
    invuln: 0,
    shockTimer: 0
  },

  // Entities
  enemies: [],
  boss: null,
  drones: [], // Ally wingman bots orbiting player & auto-firing!
  rocks: [],  // 4 obstacle kinds: concrete, electric_pole, ufo_pot, trash_barrel
  pBullets: [],
  eBullets: [],
  drops: [],
  particles: [],
  starbursts: [],
  popups: [],
  fxArcs: [],  // Chain-lightning visual bolts
  fxRings: [], // Flame AoE impact rings
  stars: [],
  houses: [],

  // Wave / Super-battery state
  waveBanner: { text: '', sub: '', timer: 0, maxTimer: 1.75 },
  pendingStageNum: null, // Chờ banner ẩn hẳn mới thả gà bay ra!
  waveTimer: 0,
  diveTimer: 2.2,
  rockSpawnTimer: 0,
  stageClearTimer: 0,
  batteryBomb: null, // { phase: 'fly'|'zap', x, y, tx, ty, ... }
  shakeTime: 0,
  shakeMag: 0,
  flashAlpha: 0,
  flashColor: '#7df9ff',
  vcdSide: 1,

  keys: {},
  pointerDown: false,
  joy: { x: 0, y: 0 },
  touchFire: false,
  autoFire: false,
  lastHeatPct: -1,
  lastOverheated: false,
  hudDirty: true,
  hudCache: {
    stageText: '',
    scoreText: '',
    bestText: '',
    hpText: '',
    hpPct: -1,
    weaponText: '',
    bombs: -1,
    bombDisabled: null
  }
};

// Reusable scratch arrays & O(1) swap-pop helper (zero per-frame GC allocation!)
const splitScratch = [];
const diverCandidates = [];
function swapPop(arr, i) {
  const last = arr.length - 1;
  if (i !== last) arr[i] = arr[last];
  arr.pop();
}

// Offscreen Caches (nền 7 Chương + sprite Dép Tông Lào, Đĩa VCD 2000 & Bình Ắc Quy -> KHÔNG tạo gradient mỗi frame!)
const bgCache = document.createElement('canvas');
bgCache.width = W;
bgCache.height = H;
const bgCtx = bgCache.getContext('2d');
let cachedBgChapter = -1;

const sandalSprite = document.createElement('canvas');
sandalSprite.width = 72;
sandalSprite.height = 104;
(function buildSandalSprite() {
  const sctx = sandalSprite.getContext('2d');
  sctx.translate(36, 52);
  sctx.scale(1.6, 1.6);
  const soleGrad = sctx.createLinearGradient(0, -22, 0, 22);
  soleGrad.addColorStop(0, '#fef08a');
  soleGrad.addColorStop(0.5, '#facc15');
  soleGrad.addColorStop(1, '#eab308');
  sctx.fillStyle = soleGrad;
  sctx.strokeStyle = '#1b2234';
  sctx.lineWidth = 3;
  sctx.beginPath();
  sctx.moveTo(0, -22);
  sctx.bezierCurveTo(13, -22, 15, -9, 12, 4);
  sctx.bezierCurveTo(10, 15, 9, 22, 0, 22);
  sctx.bezierCurveTo(-9, 22, -10, 15, -11, 4);
  sctx.bezierCurveTo(-14, -9, -12, -22, 0, -22);
  sctx.closePath();
  sctx.fill(); sctx.stroke();

  const yPath = () => {
    sctx.beginPath();
    sctx.moveTo(-10.5, 4);
    sctx.quadraticCurveTo(-7.5, -7, 0, -11.5);
    sctx.quadraticCurveTo(7.5, -7, 10.5, 4);
    sctx.moveTo(0, -11.5); sctx.lineTo(0, -14.5);
  };
  sctx.lineCap = 'round'; sctx.lineJoin = 'round';
  sctx.strokeStyle = '#1b2234'; sctx.lineWidth = 8; yPath(); sctx.stroke();
  sctx.strokeStyle = '#f59e0b'; sctx.lineWidth = 4; yPath(); sctx.stroke();
  sctx.strokeStyle = '#fef08a'; sctx.lineWidth = 1.5; yPath(); sctx.stroke();
})();

const vcdSprite = document.createElement('canvas');
vcdSprite.width = 48;
vcdSprite.height = 48;
(function buildVcdSprite() {
  const vctx = vcdSprite.getContext('2d');
  vctx.translate(24, 24);
  const grad = vctx.createLinearGradient(-16, -16, 16, 16);
  grad.addColorStop(0, '#f472b6');
  grad.addColorStop(0.32, '#fde047');
  grad.addColorStop(0.65, '#38e8ff');
  grad.addColorStop(1, '#c084fc');
  vctx.fillStyle = grad;
  vctx.strokeStyle = '#1b2234';
  vctx.lineWidth = 3;
  vctx.beginPath(); vctx.arc(0, 0, 18, 0, Math.PI * 2); vctx.fill(); vctx.stroke();
  // Shiny holographic reflection wedges
  vctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  vctx.beginPath(); vctx.moveTo(0, 0); vctx.arc(0, 0, 16, -0.5, 0.15); vctx.closePath(); vctx.fill();
  vctx.beginPath(); vctx.moveTo(0, 0); vctx.arc(0, 0, 16, Math.PI - 0.5, Math.PI + 0.15); vctx.closePath(); vctx.fill();
  // Center ring & hole
  vctx.fillStyle = '#e2e8f0';
  vctx.beginPath(); vctx.arc(0, 0, 7, 0, Math.PI * 2); vctx.fill(); vctx.stroke();
  vctx.fillStyle = '#1b2234';
  vctx.beginPath(); vctx.arc(0, 0, 3.2, 0, Math.PI * 2); vctx.fill();
})();

const batterySprite = document.createElement('canvas');
batterySprite.width = 56;
batterySprite.height = 56;
(function buildBatterySprite() {
  const bctx = batterySprite.getContext('2d');
  bctx.translate(28, 30);
  bctx.strokeStyle = '#1b2234';
  bctx.lineWidth = 2.6;
  bctx.fillStyle = '#ef4444';
  bctx.fillRect(-13, -19, 7, 6); bctx.strokeRect(-13, -19, 7, 6);
  bctx.fillStyle = '#38bdf8';
  bctx.fillRect(6, -19, 7, 6); bctx.strokeRect(6, -19, 7, 6);
  bctx.fillStyle = '#1e293b';
  bctx.beginPath(); bctx.roundRect(-18, -13, 36, 28, 5); bctx.fill(); bctx.stroke();
  bctx.fillStyle = '#0ea5e9';
  bctx.fillRect(-16.5, -11.5, 33, 7); bctx.strokeRect(-16.5, -11.5, 33, 7);
  bctx.fillStyle = '#facc15';
  bctx.beginPath(); bctx.roundRect(-13, -2, 26, 14, 3); bctx.fill(); bctx.stroke();
  bctx.fillStyle = '#dc2626';
  bctx.beginPath();
  bctx.moveTo(2, -1); bctx.lineTo(-4, 5.5); bctx.lineTo(0.5, 5.5);
  bctx.lineTo(-2, 11.5); bctx.lineTo(4.5, 4.5); bctx.lineTo(0, 4.5);
  bctx.closePath(); bctx.fill();
  bctx.fillStyle = '#ffffff';
  bctx.fillRect(-12, -8.8, 5, 1.8); bctx.fillRect(-10.4, -10.4, 1.8, 5);
  bctx.fillRect(7, -8.8, 5, 1.8);
})();

// Cached canvas mapping rect (không gọi getBoundingClientRect mỗi lần di chuột!)
let cachedMap = { left: 0, top: 0, offX: 0, offY: 0, scale: 1 };
function refreshCanvasMap() {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min((rect.width || W) / W, (rect.height || H) / H) || 1;
  const drawW = W * scale;
  const drawH = H * scale;
  cachedMap = {
    left: rect.left,
    top: rect.top,
    offX: ((rect.width || W) - drawW) * 0.5,
    offY: ((rect.height || H) - drawH) * 0.5,
    scale
  };
}

/* =======================================================================
   3. BACKGROUND STARS & NEIGHBORHOOD SKYLINE
   ======================================================================= */
function initScenery() {
  state.stars = [];
  for (let i = 0; i < 65; i++) {
    state.stars.push({
      x: Math.random() * W,
      y: Math.random() * (H - 80),
      r: 1.2 + Math.random() * 2.4,
      speed: 22 + Math.random() * 58,
      twinkle: Math.random() * Math.PI * 2
    });
  }
  state.houses = [];
  let hx = 0;
  while (hx < W + 40) {
    const w = 38 + Math.floor(Math.random() * 34);
    const h = 34 + Math.floor(Math.random() * 44);
    state.houses.push({ x: hx, w, h, slanted: Math.random() < 0.45 });
    hx += w + 4;
  }
}

/* =======================================================================
   4. HUD & EFFECT HELPERS (DIRTY-CHECKED — AT MOST 1 DOM SYNC PER FRAME!)
   ======================================================================= */
function markHUDDirty() {
  state.hudDirty = true;
}

function flushHUD() {
  state.hudDirty = false;
  const hc = state.hudCache;
  const chap = getChapterForStage(state.stage);
  const loopSuffix = state.loopCount > 1 ? ` (V${state.loopCount})` : '';
  const stageText = `C${chap} • MÀN ${state.stage} / ${MAX_STAGES}${loopSuffix}`;
  if (hc.stageText !== stageText) { hc.stageText = stageText; stagePill.textContent = stageText; }

  const scoreText = state.score.toLocaleString('en-US');
  if (hc.scoreText !== scoreText) { hc.scoreText = scoreText; hudScore.textContent = scoreText; }

  const bestText = state.best.toLocaleString('en-US');
  if (hc.bestText !== bestText) { hc.bestText = bestText; hudBest.textContent = bestText; }

  const hp = Math.max(0, Math.ceil(state.player.hp));
  const hpPct = Math.max(0, Math.min(100, Math.round((hp / state.player.maxHp) * 100)));
  const hpText = `❤️ MÁU: ${hp}/${state.player.maxHp}`;
  if (hc.hpText !== hpText) { hc.hpText = hpText; hudHpLbl.textContent = hpText; }
  if (hc.hpPct !== hpPct) {
    hc.hpPct = hpPct;
    hpFill.style.width = hpPct + '%';
    hpFill.classList.toggle('low', hpPct <= 30);
    hpFill.classList.toggle('mid', hpPct > 30 && hpPct <= 60);
  }

  const wm = WEAPON_META[state.player.weaponType] || WEAPON_META.spread;
  const botTag = state.drones.length > 0 ? ` +${state.drones.length}🤖` : '';
  const x2Tag = state.player.doubleTimer > 0 ? ` x2(${Math.ceil(state.player.doubleTimer)}s)` : '';
  const weaponText = state.player.overheated
    ? '🔥 QUÁ NHIỆT!'
    : `${wm.icon} ${wm.label} C${state.player.weaponLevel}${x2Tag}${botTag}`;
  if (hc.weaponText !== weaponText) { hc.weaponText = weaponText; hudWeaponLbl.textContent = weaponText; }

  const heatPct = Math.round(Math.min(100, Math.max(0, state.player.heat)));
  if (state.lastHeatPct !== heatPct) {
    state.lastHeatPct = heatPct;
    heatFill.style.width = heatPct + '%';
  }
  if (state.lastOverheated !== state.player.overheated) {
    state.lastOverheated = state.player.overheated;
    heatFill.classList.toggle('overheated', state.player.overheated);
  }

  if (hc.bombs !== state.player.bombs) {
    hc.bombs = state.player.bombs;
    hudBombs.textContent = state.player.bombs;
    if (touchBombCount) touchBombCount.textContent = state.player.bombs;
  }
  const bombDisabled = state.phase !== 'playing' || state.player.bombs <= 0 || state.batteryBomb !== null;
  if (hc.bombDisabled !== bombDisabled) {
    hc.bombDisabled = bombDisabled;
    btnBomb.disabled = bombDisabled;
    if (btnTouchBomb) btnTouchBomb.disabled = bombDisabled;
  }
}

function updateHUD() {
  flushHUD();
}

function addScore(pts) {
  const cfg = DIFFICULTIES[state.difficulty];
  state.score += Math.round(pts * cfg.scoreMult * state.loopCount);
  if (state.score > state.best) {
    state.best = state.score;
    saveBest(state.best);
  }
  state.hudDirty = true;
}

function addPopup(x, y, text, color = '#fff04d', big = false) {
  if (state.popups.length >= 14) state.popups.shift();
  state.popups.push({ x, y, text, color, big, life: 1.0, maxLife: 1.0 });
}

function addStarburst(x, y, text, fill = '#ffe600', textCol = '#dc2626') {
  if (state.starbursts.length >= 8) state.starbursts.shift();
  state.starbursts.push({ x, y, text, fill, textCol, life: 0.48, maxLife: 0.48 });
}

function spawnParticles(x, y, color, count = 10, speed = 170) {
  const MAX_PARTICLES = 80;
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.85);
    if (state.particles.length >= MAX_PARTICLES) {
      // Overwrite a random older slot in O(1) instead of O(n) shift()!
      const idx = Math.floor(Math.random() * MAX_PARTICLES);
      const p = state.particles[idx];
      p.x = x; p.y = y;
      p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s;
      p.r = 2.5 + Math.random() * 4.0;
      p.color = color;
      p.life = 0.28 + Math.random() * 0.26;
      p.maxLife = 0.54;
    } else {
      state.particles.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        r: 2.5 + Math.random() * 4.0,
        color,
        life: 0.28 + Math.random() * 0.26,
        maxLife: 0.54
      });
    }
  }
}

function triggerShake(dur = 0.24, mag = 7) {
  state.shakeTime = Math.max(state.shakeTime, dur);
  state.shakeMag = Math.max(state.shakeMag, mag);
}
