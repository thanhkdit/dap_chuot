'use strict';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// DOM References
const tierPill = document.getElementById('tierPill');
const hudScore = document.getElementById('hudScore');
const hudLives = document.getElementById('hudLives');
const hudGrowthLbl = document.getElementById('hudGrowthLbl');
const growthFill = document.getElementById('growthFill');
const dashFill = document.getElementById('dashFill');
const touchDashFill = document.getElementById('touchDashFill');
const btnTouchDash = document.getElementById('btnTouchDash');
const joyZone = document.getElementById('joyZone');
const joyKnob = document.getElementById('joyKnob');
const hudBest = document.getElementById('hudBest');
const statusStrip = document.getElementById('statusStrip');

const overlayMenu = document.getElementById('overlayMenu');
const overlayPause = document.getElementById('overlayPause');
const overlayEnd = document.getElementById('overlayEnd');
const endBanner = document.getElementById('endBanner');
const endTitle = document.getElementById('endTitle');
const endSub = document.getElementById('endSub');
const endTier = document.getElementById('endTier');
const endScore = document.getElementById('endScore');
const endBest = document.getElementById('endBest');
const btnEndPrimary = document.getElementById('btnEndPrimary');
const btnEndSecondary = document.getElementById('btnEndSecondary');

const btnPause = document.getElementById('btnPause');
const btnRestart = document.getElementById('btnRestart');
const btnSound = document.getElementById('btnSound');
const soundIcon = document.getElementById('soundIcon');
const soundTxt = document.getElementById('soundTxt');
const diffButtons = Array.from(document.querySelectorAll('.diff-btn'));

function loadBest() {
  try {
    const v = parseInt(localStorage.getItem(BEST_KEY) || '0', 10);
    return Number.isFinite(v) ? v : 0;
  } catch (e) { return 0; }
}
function saveBest(v) {
  try { localStorage.setItem(BEST_KEY, String(v)); } catch (e) {}
}

const state = {
  phase: 'menu', // 'menu' | 'playing' | 'paused' | 'won' | 'gameover'
  difficulty: 'normal',
  endless: false,
  score: 0,
  best: loadBest(),
  time: 0,

  player: {
    x: W / 2,
    y: H / 2 + 40,
    vx: 0,
    vy: 0,
    targetX: W / 2,
    targetY: H / 2 + 40,
    usingMouse: false,
    facing: 1,
    tierIdx: 0,
    xp: 0,
    r: 16,
    lives: 5,
    maxLives: 5,
    stamina: 100,
    dashing: false,
    chompTimer: 0,
    invuln: 0,
    shockTimer: 0,
    stinkTimer: 0,
    sandalBoost: 0,
    combo: 0,
    comboTimer: 0
  },

  // Electro-Fisher Boat on top cruising & dragging Electric Nets!
  fisher: {
    x: 200,
    vx: 160,
    facing: 1,
    dragDir: 1,
    state: 'patrol', // 'patrol' | 'warn' | 'drop' | 'active' | 'retract'
    timer: 4.0,
    netX: 200,
    netW: 142,
    netDepth: 0,
    netMaxDepth: 420,
    warnMax: 1.3
  },

  fishes: [],
  hazards: [],   // 'poop' | 'eel' | 'hook' | 'puffer' | 'battery'
  pickups: [],   // 'sandal' | 'drumstick'
  particles: [],
  starbursts: [],
  popups: [],
  bubbles: [],
  seaweeds: [],
  houses: [],
  clouds: [],

  fishSpawnTimer: 0,
  hazardTimer: 3.0,
  pickupTimer: 8.5,
  shakeTime: 0,
  shakeMag: 0,
  flashAlpha: 0,
  flashColor: '#7df9ff',

  lastGrowthPct: -1,
  lastDashPct: -1,
  lastStatusKey: '',

  keys: {},
  pointerDown: false,
  joy: { x: 0, y: 0 },
  touchDash: false
};

/* =======================================================================
   3. POND & SKY SCENERY INITIALIZATION
   ======================================================================= */
function initScenery() {
  state.clouds = [
    { x: 110, y: 24, s: 0.72, v: 11 },
    { x: 430, y: 18, s: 0.62, v: 8 },
    { x: 740, y: 26, s: 0.8, v: 12 }
  ];
  state.bubbles = [];
  for (let i = 0; i < 24; i++) {
    state.bubbles.push({
      x: Math.random() * W,
      y: SURFACE_Y + 20 + Math.random() * (H - SURFACE_Y - 30),
      r: 2.5 + Math.random() * 5,
      vy: 20 + Math.random() * 28,
      wobble: Math.random() * Math.PI * 2
    });
  }
  state.seaweeds = [];
  const greens = ['#22c55e', '#16a34a', '#10b981', '#0d9488'];
  for (let i = 0; i < 15; i++) {
    state.seaweeds.push({
      x: 28 + i * 61 + (Math.random() * 18 - 9),
      h: 46 + Math.random() * 54,
      color: greens[i % greens.length],
      phase: Math.random() * Math.PI * 2
    });
  }
  state.houses = [];
  let hx = 0;
  while (hx < W + 40) {
    const w = 36 + Math.floor(Math.random() * 34);
    const h = 34 + Math.floor(Math.random() * 34);
    state.houses.push({ x: hx, w, h, slanted: Math.random() < 0.45 });
    hx += w + 4;
  }
}

/* =======================================================================
   4. DIRTY-CHECKED HUD & FX HELPERS
   ======================================================================= */
function updateHUD() {
  const pl = state.player;
  const tInfo = PLAYER_TIERS[pl.tierIdx];
  tierPill.textContent = `CẤP ${tInfo.tier}: ${tInfo.name}`;
  hudScore.textContent = state.score.toLocaleString('en-US');
  hudBest.textContent = state.best.toLocaleString('en-US');
  hudLives.textContent = '❤️'.repeat(Math.max(0, pl.lives)) + '🖤'.repeat(Math.max(0, pl.maxLives - pl.lives));

  const prevNeed = pl.tierIdx === 0 ? 0 : PLAYER_TIERS[pl.tierIdx - 1].needXp;
  const curNeed = tInfo.needXp;
  if (pl.tierIdx === PLAYER_TIERS.length - 1 && state.endless) {
    hudGrowthLbl.textContent = '👑 VUA AO LÀNG (MAX)';
    growthFill.style.width = '100%';
    state.lastGrowthPct = 100;
  } else {
    const pct = Math.min(100, Math.max(0, Math.round(((pl.xp - prevNeed) / Math.max(1, curNeed - prevNeed)) * 100)));
    hudGrowthLbl.textContent = pl.tierIdx < PLAYER_TIERS.length - 1
      ? `⬆️ LÊN CẤP ${pl.tierIdx + 2} (${pct}%)`
      : `👑 XƯNG VƯƠNG (${pct}%)`;
    if (pct !== state.lastGrowthPct) {
      growthFill.style.width = pct + '%';
      state.lastGrowthPct = pct;
    }
  }
}

function syncLiveBars() {
  const pl = state.player;
  const dPct = Math.round(pl.stamina);
  if (Math.abs(dPct - state.lastDashPct) >= 1) {
    dashFill.style.width = dPct + '%';
    if (touchDashFill) touchDashFill.style.width = dPct + '%';
    state.lastDashPct = dPct;
  }

  const netWarn = state.fisher.state === 'warn' || state.fisher.state === 'drop' || state.fisher.state === 'active';
  const key = `${netWarn ? 1 : 0}|${pl.sandalBoost > 0 ? Math.ceil(pl.sandalBoost) : 0}|${pl.stinkTimer > 0 ? 1 : 0}|${pl.combo >= 3 ? pl.combo : 0}`;
  if (key !== state.lastStatusKey) {
    state.lastStatusKey = key;
    const chips = [];
    if (netWarn) chips.push('<div class="status-chip warn">⚡ NÉ LƯỚI ĐIỆN!</div>');
    if (pl.sandalBoost > 0) chips.push(`<div class="status-chip">🩴 SIÊU DÉP: ${Math.ceil(pl.sandalBoost)}s</div>`);
    if (pl.stinkTimer > 0) chips.push('<div class="status-chip">💩 BỊ THỐI CHẬM!</div>');
    if (pl.combo >= 3) chips.push(`<div class="status-chip">🔥 COMBO x${Math.min(5, 1 + Math.floor(pl.combo / 3))}</div>`);
    statusStrip.innerHTML = chips.join('');
  }
}

function addPopup(x, y, text, color = '#fff04d', big = false) {
  if (state.popups.length >= 28) state.popups.shift();
  state.popups.push({ x, y, text, color, big, life: 1.05, maxLife: 1.05 });
}

function addStarburst(x, y, text, fill = '#ffe600', textCol = '#dc2626') {
  if (state.starbursts.length >= 8) state.starbursts.shift();
  state.starbursts.push({ x, y, text, fill, textCol, life: 0.58, maxLife: 0.58 });
}

function spawnParticles(x, y, color, count = 10, speed = 150) {
  for (let i = 0; i < count; i++) {
    if (state.particles.length >= MAX_PARTICLES) break;
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.85);
    state.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      r: 2.5 + Math.random() * 4.5,
      color,
      life: 0.35 + Math.random() * 0.35,
      maxLife: 0.7
    });
  }
}

function triggerShake(dur = 0.25, mag = 7) {
  state.shakeTime = Math.max(state.shakeTime, dur);
  state.shakeMag = Math.max(state.shakeMag, mag);
}
