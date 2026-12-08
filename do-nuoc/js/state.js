'use strict';

/* =======================================================================
   4. DOM REFERENCES & GAME STATE
   ======================================================================= */
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const stageWrap = document.getElementById('stageWrap');

const diffPills = Array.from(document.querySelectorAll('.diff-pill'));
const btnSymbols = document.getElementById('btnSymbols');
const symbolsLabel = document.getElementById('symbolsLabel');
const btnSound = document.getElementById('btnSound');
const soundIcon = document.getElementById('soundIcon');

const hudLevel = document.getElementById('hudLevel');
const hudMoves = document.getElementById('hudMoves');
const hudDone = document.getElementById('hudDone');
const hudBest = document.getElementById('hudBest');

const btnUndo = document.getElementById('btnUndo');
const undoCount = document.getElementById('undoCount');
const btnHint = document.getElementById('btnHint');
const hintCount = document.getElementById('hintCount');
const btnAddTube = document.getElementById('btnAddTube');
const extraCount = document.getElementById('extraCount');
const btnRestart = document.getElementById('btnRestart');
const btnNewBoard = document.getElementById('btnNewBoard');

const statusToast = document.getElementById('statusToast');
const startOverlay = document.getElementById('startOverlay');
const btnStartPlay = document.getElementById('btnStartPlay');
const winOverlay = document.getElementById('winOverlay');
const winRibbon = document.getElementById('winRibbon');
const winTitle = document.getElementById('winTitle');
const winJoke = document.getElementById('winJoke');
const winMoves = document.getElementById('winMoves');
const winTime = document.getElementById('winTime');
const winStars = document.getElementById('winStars');
const btnNextLevel = document.getElementById('btnNextLevel');
const btnReplayWin = document.getElementById('btnReplayWin');

// Persistent stats per difficulty
let stats = {
  easy:   { level: 1, cleared: 0 },
  medium: { level: 1, cleared: 0 },
  hard:   { level: 1, cleared: 0 },
  insane: { level: 1, cleared: 0 }
};

function loadStats() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    for (const k of Object.keys(stats)) {
      if (parsed[k] && typeof parsed[k].level === 'number') {
        stats[k].level = Math.max(1, Math.floor(parsed[k].level));
        stats[k].cleared = Math.max(0, Math.floor(parsed[k].cleared || 0));
      }
    }
  } catch (e) { /* ignore storage errors */ }
}

function saveStats() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch (e) { /* ignore storage errors */ }
}

loadStats();

// Core runtime state
const state = {
  mode: 'menu', // 'menu' | 'playing' | 'won'
  diffKey: 'medium',
  tubes: [],
  initialTubes: [],
  history: [],
  selectedIdx: -1,
  hoverIdx: -1,
  cursorIdx: -1,
  moves: 0,
  elapsedSec: 0,
  hintsLeft: 3,
  extraLeft: 1,
  showSymbols: false,

  // Hint highlight
  hintPair: null, // { from, to, timer }

  // Active pour animation
  pour: null,

  // Per-tube visual state (lift, shake, corkPop, waveEnergy, glow)
  tubeVis: [],

  // Ambient particles, bubbles, comic starbursts
  particles: [],
  bubbles: [],
  popups: [],
  starsBg: [],

  // Layout metrics computed on resize / tube count change
  width: 800,
  height: 480,
  dpr: 1,
  slots: [],
  tubeW: 54,
  tubeH: 186,

  // Toast timer
  toastTimer: 0,
  time: 0,

  // HUD dirty check cache
  lastHudKey: ''
};

// Pre-generate subtle twinkling background stars once (no per-frame allocation)
for (let i = 0; i < 42; i++) {
  state.starsBg.push({
    nx: Math.random(),
    ny: Math.random(),
    r: 0.8 + Math.random() * 1.5,
    phase: Math.random() * Math.PI * 2,
    speed: 1.1 + Math.random() * 1.8
  });
}

/* =======================================================================
   5. RESPONSIVE TUBE LAYOUT CALCULATION
   Matches the clean 2-row grid in the user's screenshot!
   ======================================================================= */
function computeLayout() {
  const rect = stageWrap.getBoundingClientRect();
  const w = Math.max(280, Math.floor(rect.width));
  const h = Math.max(220, Math.floor(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
  }
  state.width = w;
  state.height = h;
  state.dpr = dpr;

  const n = state.tubes.length;
  if (n === 0) {
    state.slots = [];
    return;
  }

  // Split into 2 balanced rows when n > 6 (e.g., 10 tubes => 5 + 5, 7 tubes => 4 + 3, 12 => 6 + 6)
  const rows = n <= 5 ? [n] : [Math.ceil(n / 2), Math.floor(n / 2)];
  const numRows = rows.length;
  const maxPerRow = Math.max.apply(null, rows);

  const padX = Math.max(24, w * 0.055);
  const padTop = numRows === 1 ? Math.max(54, h * 0.17) : Math.max(46, h * 0.115);
  const padBot = Math.max(24, h * 0.065);
  const rowGap = numRows === 2 ? Math.max(36, h * 0.11) : 0;

  const availW = w - padX * 2;
  const availH = h - padTop - padBot - rowGap * (numRows - 1);

  // Ideal tube aspect ratio ~ 1 : 3.25 (matches screenshot!)
  const maxTubeH = availH / numRows;
  const maxTubeWByRow = availW / (maxPerRow * 1.52);
  const maxTubeWByH = maxTubeH / 3.15;

  const tubeW = Math.max(32, Math.min(64, maxTubeWByRow, maxTubeWByH));
  const tubeH = Math.min(maxTubeH, tubeW * 3.15);

  state.tubeW = tubeW;
  state.tubeH = tubeH;

  const totalGridH = numRows * tubeH + (numRows - 1) * rowGap;
  const startY = padTop + Math.max(0, (h - padTop - padBot - totalGridH) * 0.5);

  const slots = [];
  let idx = 0;
  for (let r = 0; r < numRows; r++) {
    const count = rows[r];
    const gapX = Math.min(tubeW * 0.92, (availW - count * tubeW) / Math.max(1, count));
    const rowTotalW = count * tubeW + (count - 1) * gapX;
    const startX = (w - rowTotalW) * 0.5;
    const cy = startY + r * (tubeH + rowGap) + tubeH * 0.5;

    for (let c = 0; c < count; c++) {
      const cx = startX + c * (tubeW + gapX) + tubeW * 0.5;
      slots.push({ idx, row: r, col: c, cx, cy });
      idx++;
    }
  }
  state.slots = slots;
}

function initTubeVisuals() {
  state.tubeVis = state.tubes.map(t => ({
    lift: 0,
    shake: 0,
    waveAmp: 0,
    corkPop: isTubeSolved(t) ? 1 : 0,
    doneGlow: isTubeSolved(t) ? 1 : 0
  }));
}
