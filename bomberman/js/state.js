'use strict';

/* =======================================================================
   3. DOM REFERENCES & GAME STATE
   ======================================================================= */
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const stageWrap = document.getElementById('stageWrap');
const portalHintBanner = document.getElementById('portalHintBanner');

const hudStagePill = document.getElementById('hudStagePill');
const hudScore = document.getElementById('hudScore');
const hudHigh = document.getElementById('hudHigh');
const hudHearts = document.getElementById('hudHearts');
const hudTimer = document.getElementById('hudTimer');
const puBombsEl = document.getElementById('puBombs');
const puFireEl = document.getElementById('puFire');
const puSpeedEl = document.getElementById('puSpeed');

const btnPause = document.getElementById('btnPause');
const btnRestart = document.getElementById('btnRestart');
const btnSound = document.getElementById('btnSound');
const soundIcon = document.getElementById('soundIcon');
const soundLabel = document.getElementById('soundLabel');

const startOverlay = document.getElementById('startOverlay');
const pauseOverlay = document.getElementById('pauseOverlay');
const stageClearOverlay = document.getElementById('stageClearOverlay');
const gameOverOverlay = document.getElementById('gameOverOverlay');

const startDiffDesc = document.getElementById('startDiffDesc');
const diffButtons = Array.from(document.querySelectorAll('.diff-btn'));
const btnStart = document.getElementById('btnStart');
const btnResume = document.getElementById('btnResume');
const btnPauseMenu = document.getElementById('btnPauseMenu');
const btnNextStage = document.getElementById('btnNextStage');
const btnReplay = document.getElementById('btnReplay');

const scTitle = document.getElementById('scTitle');
const scSub = document.getElementById('scSub');
const scBonus = document.getElementById('scBonus');
const scScore = document.getElementById('scScore');

const goNewRecord = document.getElementById('goNewRecord');
const goReason = document.getElementById('goReason');
const goScore = document.getElementById('goScore');
const goHigh = document.getElementById('goHigh');

// Online / 5-Round Versus UI references
const soloHudBar = document.getElementById('soloHudBar');
const vsHudBar = document.getElementById('vsHudBar');
const roundBanner = document.getElementById('roundBanner');
const tabSolo = document.getElementById('tabSolo');
const tabOnline = document.getElementById('tabOnline');
const panelSolo = document.getElementById('panelSolo');
const panelOnline = document.getElementById('panelOnline');
const onlineRoomBtns = Array.from(document.querySelectorAll('#onlineRoomsGrid .room-btn'));
const btnStartBotVs = document.getElementById('btnStartBotVs');

const waitOverlay = document.getElementById('waitOverlay');
const waitPill = document.getElementById('waitPill');
const waitTitle = document.getElementById('waitTitle');
const waitSub = document.getElementById('waitSub');
const btnCopyInvite = document.getElementById('btnCopyInvite');
const copyToast = document.getElementById('copyToast');
const btnWaitCancel = document.getElementById('btnWaitCancel');

const vsRoundOverlay = document.getElementById('vsRoundOverlay');
const vsRoundPill = document.getElementById('vsRoundPill');
const vsRoundTitle = document.getElementById('vsRoundTitle');
const vsRoundReason = document.getElementById('vsRoundReason');
const vsRoundBlueSc = document.getElementById('vsRoundBlueSc');
const vsRoundRedSc = document.getElementById('vsRoundRedSc');
const vsRoundNextInfo = document.getElementById('vsRoundNextInfo');
const btnVsNextRound = document.getElementById('btnVsNextRound');

const vsMatchEndOverlay = document.getElementById('vsMatchEndOverlay');
const vsEndTitle = document.getElementById('vsEndTitle');
const vsEndSub = document.getElementById('vsEndSub');
const vsEndBlueSc = document.getElementById('vsEndBlueSc');
const vsEndRedSc = document.getElementById('vsEndRedSc');
const btnVsRematch = document.getElementById('btnVsRematch');
const btnVsBackMenu = document.getElementById('btnVsBackMenu');

const vsBlueLabel = document.getElementById('vsBlueLabel');
const vsRedLabel = document.getElementById('vsRedLabel');
const vsBlueHp = document.getElementById('vsBlueHp');
const vsRedHp = document.getElementById('vsRedHp');
const vsBlueHpBar = document.getElementById('vsBlueHpBar');
const vsRedHpBar = document.getElementById('vsRedHpBar');
const vsBlueTroops = document.getElementById('vsBlueTroops');
const vsRedTroops = document.getElementById('vsRedTroops');
const vsRoundLabel = document.getElementById('vsRoundLabel');
const vsScoreBlue = document.getElementById('vsScoreBlue');
const vsScoreRed = document.getElementById('vsScoreRed');
const vsPuBombs = document.getElementById('vsPuBombs');
const vsPuFire = document.getElementById('vsPuFire');
const vsPuSpeed = document.getElementById('vsPuSpeed');
const vsTimer = document.getElementById('vsTimer');

const state = {
  gameMode: 'solo',      // 'solo' | 'online' | 'bot_vs'
  phase: 'menu',         // 'menu' | 'waiting' | 'playing' | 'paused' | 'stageclear' | 'gameover' | 'vs_round_end' | 'vs_match_end'
  difficulty: 'normal',
  stage: 1,
  score: 0,
  highScores: { easy: 0, normal: 0, hard: 0 },
  timeLeft: 180,
  lastSecDisplayed: 180,
  time: 0,

  // Canvas layout metrics
  width: 650,
  height: 550,
  tileSize: 48,
  offsetX: 0,
  offsetY: 0,

  // Grid & entities
  grid: [],
  hiddenItems: [],       // Power-ups hidden under crates: { r, c, type }
  powerups: [],          // Revealed collectible power-ups: { r, c, type, bob }
  portal: { r: 1, c: 1, revealed: false, open: false },
  bombs: [],
  flames: [],
  enemies: [],
  shocks: [],            // Electric taser arcs connecting enemy -> player
  particles: [],
  popups: [],
  deathTimer: 0,
  deathReason: '',

  // Player state (coordinates in tile units, center of tile (1,1) is 1.5, 1.5)
  player: {
    x: 1.5,
    y: 1.5,
    dir: 'down',
    walkCycle: 0,
    lives: 3,
    maxBombs: 1,
    fireRange: 1,
    speedLevel: 1,
    shield: false,
    invulnTimer: 0,
    shockTimer: 0
  },

  // Screen shake
  shakeTime: 0,
  shakePower: 0,

  // Active directional inputs
  keys: { up: false, down: false, left: false, right: false }
};

// State riêng cho chế độ Đấu Online 5 Ván / Đấu Bot 5 Ván
const vs = {
  round: 1,              // 1..5 tương ứng 5 map ONLINE_MAPS[0..4]
  scores: { blue: 0, red: 0 },
  myTeam: 'blue',        // Host / Bot-mode = 'blue' (trên), Guest = 'red' (dưới)
  roomNum: 1,
  timeLeft: VS_ROUND_TIME,
  lastSecDisplayed: VS_ROUND_TIME,
  formationTimer: 0,     // 0.65s giữ đội hình đầu ván cho thấy rõ Phe Trên vs Phe Dưới
  roundBannerTimer: 0,
  autoNextTimer: 0,
  gridDirty: false,
  bombers: { blue: null, red: null },
  troopers: [],          // { id, team: 'blue'|'red', x, y, tx, ty, dir, speed, bob, decisionTimer, faceLeft }
  remoteKeys: { up: false, down: false, left: false, right: false },
  remoteBombQueued: false,
  pendingEvents: [],
  nextTroopId: 1,
  botAi: { dir: 'left', timer: 0, bombCd: 0.9 }
};

// PeerJS P2P state
const net = {
  peer: null,
  conn: null,
  isHost: false,
  connected: false,
  syncAccum: 0,
  inpAccum: 0,
  lastInpSig: ''
};

function isVsMode() {
  return state.gameMode === 'online' || state.gameMode === 'bot_vs';
}

function sanitizeHost(h) {
  const s = String(h || 'local').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24);
  return s || 'local';
}

function getOnlineRoomPeerId(roomNum) {
  return `kg2000-bomberman-v1-${sanitizeHost(location.hostname)}-r${roomNum}`;
}

/* =======================================================================
   4. STORAGE & HUD HELPERS
   ======================================================================= */
function loadHighScores() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      state.highScores = Object.assign({ easy: 0, normal: 0, hard: 0 }, JSON.parse(raw));
    }
  } catch (e) { /* Ignore storage errors */ }
}

function saveHighScores() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.highScores));
  } catch (e) { /* Ignore storage errors */ }
}

function getBest() {
  return state.highScores[state.difficulty] || 0;
}

function addScore(points) {
  const cfg = DIFFICULTIES[state.difficulty];
  const earned = Math.round(points * cfg.scoreMult);
  state.score += earned;
  if (state.score > getBest()) {
    state.highScores[state.difficulty] = state.score;
    saveHighScores();
  }
  return earned;
}

function syncDifficultyUI() {
  const cfg = DIFFICULTIES[state.difficulty];
  diffButtons.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.diff === state.difficulty);
  });
  startDiffDesc.innerHTML = `
    <span>${cfg.desc}</span>
    <span>🏆 Kỷ lục: ${getBest().toLocaleString('vi-VN')}</span>
  `;
  hudHigh.textContent = getBest().toLocaleString('vi-VN');
}

function updateHUD() {
  const vsActive = isVsMode();
  soloHudBar.classList.toggle('hidden', vsActive);
  vsHudBar.classList.toggle('hidden', !vsActive);

  if (vsActive) {
    const mapObj = ONLINE_MAPS[(vs.round - 1) % ONLINE_MAPS.length];
    const modeTag = state.gameMode === 'online' ? `Phòng ${vs.roomNum} • P2P` : 'Đấu Bot';
    hudStagePill.textContent = `${mapObj.icon} Ván ${vs.round}/${VS_TOTAL_ROUNDS}: ${mapObj.name} (${modeTag})`;

    const bPl = vs.bombers.blue;
    const rPl = vs.bombers.red;
    const bHp = bPl ? Math.max(0, Math.ceil(bPl.hp)) : VS_MAX_HP;
    const rHp = rPl ? Math.max(0, Math.ceil(rPl.hp)) : VS_MAX_HP;
    let bCount = 0, rCount = 0;
    for (let i = 0; i < vs.troopers.length; i++) {
      if (vs.troopers[i].team === 'blue') bCount++;
      else rCount++;
    }

    vsBlueLabel.textContent = vs.myTeam === 'blue' ? '🔵 XANH (BẠN)' : '🔵 XANH';
    vsRedLabel.textContent = vs.myTeam === 'red' ? '🔴 ĐỎ (BẠN)' : (state.gameMode === 'bot_vs' ? '🔴 ĐỎ (BOT)' : '🔴 ĐỎ');
    vsBlueHp.textContent = bHp;
    vsRedHp.textContent = rHp;
    vsBlueHpBar.style.width = bHp + '%';
    vsRedHpBar.style.width = rHp + '%';
    vsBlueTroops.textContent = bCount;
    vsRedTroops.textContent = rCount;

    vsRoundLabel.textContent = `TỈ SỐ • VÁN ${vs.round}/${VS_TOTAL_ROUNDS}`;
    vsScoreBlue.textContent = vs.scores.blue;
    vsScoreRed.textContent = vs.scores.red;

    const myPl = vs.bombers[vs.myTeam];
    if (myPl) {
      vsPuBombs.textContent = myPl.maxBombs;
      vsPuFire.textContent = myPl.fireRange;
      vsPuSpeed.textContent = myPl.speedLevel;
    }

    const sec = Math.ceil(Math.max(0, vs.timeLeft));
    vs.lastSecDisplayed = sec;
    vsTimer.textContent = sec + 's';
    vsTimer.classList.toggle('danger', sec <= 25);
    portalHintBanner.classList.remove('show');
    return;
  }

  const theme = THEMES[(state.stage - 1) % THEMES.length];
  hudStagePill.textContent = `Màn ${state.stage}: ${theme.name}`;
  hudScore.textContent = state.score.toLocaleString('vi-VN');
  hudHigh.textContent = getBest().toLocaleString('vi-VN');

  let heartsStr = '';
  for (let i = 0; i < state.player.lives; i++) heartsStr += '❤️';
  if (state.player.shield) heartsStr += '🛡️';
  hudHearts.textContent = heartsStr || '💀';

  puBombsEl.textContent = state.player.maxBombs;
  puFireEl.textContent = state.player.fireRange;
  puSpeedEl.textContent = state.player.speedLevel;

  const sec = Math.ceil(Math.max(0, state.timeLeft));
  state.lastSecDisplayed = sec;
  hudTimer.textContent = sec + 's';
  hudTimer.classList.toggle('danger', sec <= 30);

  const needFindPortal = state.phase === 'playing' && state.enemies.length === 0 && !state.portal.revealed;
  portalHintBanner.classList.toggle('show', needFindPortal);
}

/* =======================================================================
   5. CANVAS RESIZING
   ======================================================================= */
function resizeCanvas() {
  const rect = stageWrap.getBoundingClientRect();
  const w = Math.max(260, Math.floor(rect.width));
  const h = Math.max(220, Math.floor(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  state.width = w;
  state.height = h;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const ts = Math.floor(Math.min(w / COLS, h / ROWS));
  state.tileSize = Math.max(20, ts);
  state.offsetX = Math.floor((w - state.tileSize * COLS) * 0.5);
  state.offsetY = Math.floor((h - state.tileSize * ROWS) * 0.5);
}
