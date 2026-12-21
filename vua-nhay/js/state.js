'use strict';

/* =======================================================================
   SAVE DATA, DOM REFERENCES, GAME & PLAYER STATE, CANVAS RESIZE & HUD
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
const hudAlt = document.getElementById('hudAlt');
const hudWindPill = document.getElementById('hudWindPill');
const hudWind = document.getElementById('hudWind');
const hudJumps = document.getElementById('hudJumps');
const hudSplats = document.getElementById('hudSplats');
const hudTime = document.getElementById('hudTime');

const btnStages = document.getElementById('btnStages');
const btnRestart = document.getElementById('btnRestart');
const btnPause = document.getElementById('btnPause');
const btnSound = document.getElementById('btnSound');

const menuOverlay = document.getElementById('menuOverlay');
const stageGrid = document.getElementById('stageGrid');
const previewTitle = document.getElementById('previewTitle');
const previewDiff = document.getElementById('previewDiff');
const previewDesc = document.getElementById('previewDesc');
const previewRecord = document.getElementById('previewRecord');
const btnPlayStage = document.getElementById('btnPlayStage');
const btnToggleTouch = document.getElementById('btnToggleTouch');

const pauseOverlay = document.getElementById('pauseOverlay');
const btnResume = document.getElementById('btnResume');
const btnPauseRestart = document.getElementById('btnPauseRestart');
const btnPauseMenu = document.getElementById('btnPauseMenu');

const clearOverlay = document.getElementById('clearOverlay');
const clearTag = document.getElementById('clearTag');
const clearHeading = document.getElementById('clearHeading');
const clearStars = document.getElementById('clearStars');
const clearSub = document.getElementById('clearSub');
const statTime = document.getElementById('statTime');
const statJumps = document.getElementById('statJumps');
const statSplats = document.getElementById('statSplats');
const btnNextStage = document.getElementById('btnNextStage');
const btnReplayStage = document.getElementById('btnReplayStage');
const btnClearMenu = document.getElementById('btnClearMenu');

const touchPad = document.getElementById('touchPad');
const touchLeft = document.getElementById('touchLeft');
const touchRight = document.getElementById('touchRight');
const touchJump = document.getElementById('touchJump');

// Input state
const input = {
  left: false,
  right: false,
  jumpHeld: false,
  touchLeft: false,
  touchRight: false,
  touchJump: false
};

function isLeft() { return input.left || input.touchLeft; }
function isRight() { return input.right || input.touchRight; }
function isJump() { return input.jumpHeld || input.touchJump; }

// Game state
const game = {
  mode: 'menu',
  stageIdx: Math.min(STAGES.length - 1, Math.max(0, saveData.lastStage || 0)),
  selectedMenuIdx: Math.min(STAGES.length - 1, Math.max(0, saveData.lastStage || 0)),
  elapsed: 0,
  worldTime: 0,
  jumps: 0,
  splats: 0,
  starsGot: 0,
  bestAltPx: 0,
  cameraY: -VIEW_H + 56,
  shakeTimer: 0,
  shakeMag: 0,
  hitstop: 0,
  victoryTimer: 0,
  currentWind: 0,
  lightningFlash: 0,
  hudCache: { stage: '', alt: '', wind: '', jumps: -1, splats: -1, sec: -1 },
  // Living animated world entities
  bgClouds: [],
  bgStars: [],
  bgRain: [],
  bgWindStreaks: [],
  bgCritters: [],       // birds, bubbles, leaves, fireflies, UFO, paper planes!
  stageCollectibles: [],// Golden stars along each stage
  platBounce: []        // Per-platform spring depression when player lands!
};

// Player physics & expressive animation rig state
const player = {
  x: WORLD_W * 0.5 - PW * 0.5,
  y: 0,
  vx: 0,
  vy: 0,
  facing: 1,
  grounded: true,
  groundType: 'normal',
  groundIdx: 0,
  onSlope: null,
  charging: false,
  chargeTime: 0,
  chargeDir: 0,
  fallStartY: 0,
  fallDist: 0,
  playedWhistle: false,
  animState: 'idle',
  stateTimer: 0,
  walkPhase: 0,
  stunTimer: 0,
  splatDuration: 0.96,
  bonkTimer: 0,
  bonkDir: 0,
  landTimer: 0,
  landType: 'none',
  sx: 1,
  sy: 1,
  svx: 0,
  svy: 0,
  tumbleAngle: 0,
  blinkTimer: 2.2,
  blinking: false,
  bumpTimer: 0,
  // Comedy speech bubble ("Hụt có 1 ly!!", "TA LÀ VUA NHẢY!!")
  quipText: '',
  quipTimer: 0,
  // Ghost soul floating briefly on huge splat!
  soulTimer: 0,
  soulY: 0,
  // Loose bouncing crown during splat!
  crownLoose: false,
  crownX: 0,
  crownY: 0,
  crownVx: 0,
  crownVy: 0,
  crownAngle: 0,
  crownSpin: 0,
  // Afterimage motion trail on high-speed jumps/falls
  trails: [],
  // Scarf chain (6 nodes)
  scarf: Array.from({ length: 6 }, () => ({ x: 320, y: -20 }))
};

const particles = [];
const starbursts = [];

// Canvas Viewport Scaling (HiDPI capped <= 2)
let renderScale = 1;
let renderOffX = 0;
let renderOffY = 0;

function resizeCanvas() {
  const rect = stageWrap.getBoundingClientRect();
  const cw = Math.max(240, rect.width);
  const ch = Math.max(180, rect.height);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(cw * dpr);
  canvas.height = Math.round(ch * dpr);

  const scaleX = (cw * dpr) / WORLD_W;
  const scaleY = (ch * dpr) / VIEW_H;
  renderScale = Math.min(scaleX, scaleY);
  renderOffX = Math.floor((cw * dpr - WORLD_W * renderScale) * 0.5);
  renderOffY = Math.floor((ch * dpr - VIEW_H * renderScale) * 0.5);
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
}

function updateHUD(force) {
  const stage = STAGES[game.stageIdx];
  const stageStr = `${stage.id}/5`;
  if (force || game.hudCache.stage !== stageStr) {
    game.hudCache.stage = stageStr;
    hudStage.textContent = stageStr;
  }

  const goalPlat = stage.platforms[stage.platforms.length - 1];
  const goalAltPx = Math.max(1, -goalPlat.y);
  const curMeters = Math.min(stage.meters, Math.max(0, Math.round((-player.y / goalAltPx) * stage.meters)));
  const altStr = `${curMeters}m / ${stage.meters}m`;
  if (force || game.hudCache.alt !== altStr) {
    game.hudCache.alt = altStr;
    hudAlt.textContent = altStr;
  }

  if (stage.windZones.length > 0) {
    const w = game.currentWind;
    let windStr = 'Lặng';
    if (w > 40) windStr = w > 190 ? '▶▶▶ Mạnh' : '▶ Phải';
    else if (w < -40) windStr = w < -190 ? '◀◀◀ Mạnh' : '◀ Trái';
    if (force || game.hudCache.wind !== windStr) {
      game.hudCache.wind = windStr;
      hudWind.textContent = windStr;
    }
  }

  if (force || game.hudCache.jumps !== game.jumps) {
    game.hudCache.jumps = game.jumps;
    hudJumps.textContent = String(game.jumps);
  }

  if (force || game.hudCache.splats !== game.splats) {
    game.hudCache.splats = game.splats;
    hudSplats.textContent = String(game.splats);
  }

  const sec = Math.floor(game.elapsed);
  if (force || game.hudCache.sec !== sec) {
    game.hudCache.sec = sec;
    hudTime.textContent = formatTime(sec);
  }
}
