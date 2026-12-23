'use strict';

/* =========================================================================
   SÀN NHẢY XÓM TRỌ — DOM REFERENCES, STORAGE & RUNTIME GAME STATE
   ========================================================================= */

const STORAGE_KEY = 'sannhay_xomtro_v1';

const DOM = {
  stageWrap:       document.getElementById('stageWrap'),
  canvas:          document.getElementById('gameCanvas'),
  topSongBadge:    document.getElementById('topSongBadge'),
  topRoomPill:     document.getElementById('topRoomPill'),
  btnTopCopy:      document.getElementById('btnTopCopy'),
  btnLobby:        document.getElementById('btnLobby'),
  btnRestart:      document.getElementById('btnRestart'),
  btnPause:        document.getElementById('btnPause'),
  btnSound:        document.getElementById('btnSound'),
  stageToast:      document.getElementById('stageToast'),

  hudScore:        document.getElementById('hudScore'),
  hudCombo:        document.getElementById('hudCombo'),
  hudLevel:        document.getElementById('hudLevel'),
  hudFeverFill:    document.getElementById('hudFeverFill'),
  hudFeverText:    document.getElementById('hudFeverText'),
  feverBox:        document.querySelector('.fever-box'),
  btnChanceToggle: document.getElementById('btnChanceToggle'),
  chanceLabel:     document.getElementById('chanceLabel'),
  hudSongProg:     document.getElementById('hudSongProg'),
  hudTime:         document.getElementById('hudTime'),

  lobbyOverlay:    document.getElementById('lobbyOverlay'),
  lobbyTabs:       document.getElementById('lobbyTabs'),
  offlineTabView:  document.getElementById('offlineTabView'),
  onlineTabView:   document.getElementById('onlineTabView'),
  songList:        document.getElementById('songList'),
  lobbyBpmHint:    document.getElementById('lobbyBpmHint'),
  charGrid:        document.getElementById('charGrid'),
  charNameHint:    document.getElementById('charNameHint'),
  modeRow:         document.getElementById('modeRow'),
  battleRow:       document.getElementById('battleRow'),
  btnCalibMinus:   document.getElementById('btnCalibMinus'),
  btnCalibPlus:    document.getElementById('btnCalibPlus'),
  calibVal:        document.getElementById('calibVal'),
  btnStartDance:   document.getElementById('btnStartDance'),
  btnToggleTouchLobby: document.getElementById('btnToggleTouchLobby'),

  // Online Lobby & Waiting Room DOM
  playerNameInput:   document.getElementById('playerNameInput'),
  onlineCharStrip:   document.getElementById('onlineCharStrip'),
  p2pStatusPill:     document.getElementById('p2pStatusPill'),
  onlineRoomsGrid:   document.getElementById('onlineRoomsGrid'),
  customRoomInput:   document.getElementById('customRoomInput'),
  btnJoinCustomRoom: document.getElementById('btnJoinCustomRoom'),
  btnRandomRoomCode: document.getElementById('btnRandomRoomCode'),

  roomOverlay:       document.getElementById('roomOverlay'),
  roomTagPill:       document.getElementById('roomTagPill'),
  roomTitle:         document.getElementById('roomTitle'),
  btnRoomCopy:       document.getElementById('btnRoomCopy'),
  btnRoomLeave:      document.getElementById('btnRoomLeave'),
  roomSlotsGrid:     document.getElementById('roomSlotsGrid'),
  roomRoleHint:      document.getElementById('roomRoleHint'),
  btnRoomSongPrev:   document.getElementById('btnRoomSongPrev'),
  btnRoomSongNext:   document.getElementById('btnRoomSongNext'),
  roomSongTitle:     document.getElementById('roomSongTitle'),
  roomSongMeta:      document.getElementById('roomSongMeta'),
  roomModeRow:       document.getElementById('roomModeRow'),
  roomCharGrid:      document.getElementById('roomCharGrid'),
  roomChatMessages:  document.getElementById('roomChatMessages'),
  roomQuickEmotes:   document.getElementById('roomQuickEmotes'),
  roomChatForm:      document.getElementById('roomChatForm'),
  roomChatInput:     document.getElementById('roomChatInput'),
  btnRoomStart:      document.getElementById('btnRoomStart'),
  btnRoomReady:      document.getElementById('btnRoomReady'),

  alertOverlay:      document.getElementById('alertOverlay'),
  alertTag:          document.getElementById('alertTag'),
  alertTitle:        document.getElementById('alertTitle'),
  alertMsg:          document.getElementById('alertMsg'),
  btnAlertBack:      document.getElementById('btnAlertBack'),

  pauseOverlay:    document.getElementById('pauseOverlay'),
  pauseSongInfo:   document.getElementById('pauseSongInfo'),
  btnResume:       document.getElementById('btnResume'),
  btnPauseRestart: document.getElementById('btnPauseRestart'),
  btnPauseLobby:   document.getElementById('btnPauseLobby'),

  resultOverlay:   document.getElementById('resultOverlay'),
  resRankStamp:    document.getElementById('resRankStamp'),
  resPlacePill:    document.getElementById('resPlacePill'),
  resTag:          document.getElementById('resTag'),
  resSongTitle:    document.getElementById('resSongTitle'),
  resScore:        document.getElementById('resScore'),
  resNewBest:      document.getElementById('resNewBest'),
  resSubLine:      document.getElementById('resSubLine'),
  resPerfect:      document.getElementById('resPerfect'),
  resGreat:        document.getElementById('resGreat'),
  resCool:         document.getElementById('resCool'),
  resBad:          document.getElementById('resBad'),
  resMiss:         document.getElementById('resMiss'),
  resFinish:       document.getElementById('resFinish'),
  resStandings:    document.getElementById('resStandings'),
  btnBackToRoom:   document.getElementById('btnBackToRoom'),
  btnReplay:       document.getElementById('btnReplay'),
  btnNextSong:     document.getElementById('btnNextSong'),
  btnResultLobby:  document.getElementById('btnResultLobby'),

  touchPad:        document.getElementById('touchPad'),
  touchArrows:     document.getElementById('touchArrows'),
  touchSpace:      document.getElementById('touchSpace')
};

const ctx = DOM.canvas.getContext('2d');

/* -------------------------------------------------------------------------
   SAFE PERSISTENT SAVE DATA
   ------------------------------------------------------------------------- */
function loadSaveData() {
  const defaults = {
    selectedSongId: 'ca-phe-sua',
    selectedCharId: 'ty',
    playerName: 'Vũ Công ' + (10 + Math.floor(Math.random() * 89)),
    mode: '4k',           // '4k' | '8k' | 'chance'
    battleMode: 'battle', // 'battle' | 'solo'
    calibrationMs: 0,
    muted: false,
    touchForced: false,
    best: {}
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaults;
    return Object.assign(defaults, parsed, {
      best: (parsed.best && typeof parsed.best === 'object') ? parsed.best : {}
    });
  } catch (e) {
    return defaults;
  }
}

function persistSaveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
  } catch (e) {}
}

const saveData = loadSaveData();

/* -------------------------------------------------------------------------
   MASTER GAME STATE
   ------------------------------------------------------------------------- */
const game = {
  phase: 'lobby', // 'lobby' | 'room' | 'playing' | 'paused' | 'result'
  worldTime: 0,
  lobbyTab: 'offline', // 'offline' | 'online'
  isOnline: false,
  onlineResults: {},   // slot -> { score, grade, accuracy, maxCombo, finished }
  toastTimer: null,

  // Active selection
  song: SONGS[0],
  charId: saveData.selectedCharId || 'ty',
  mode: saveData.mode || '4k',
  chanceOn: saveData.mode === 'chance',
  battleMode: saveData.battleMode || 'battle',
  calibrationMs: saveData.calibrationMs || 0,

  // Musical clock
  songTime: 0,
  songDurationSec: 48,
  songBeat: 0,
  lastWholeBeat: -1,
  beatPulse: 0,    // 1.0 -> 0.0 on every beat
  snarePulse: 0,   // 1.0 -> 0.0 on beats 2 & 4
  cameraZoom: 1,
  cameraShake: 0,
  screenFlash: 0,
  screenFlashColor: '#ffffff',

  // Scoring & stats
  score: 0,
  displayScore: 0,
  combo: 0,
  maxCombo: 0,
  perfectChain: 0,
  maxPerfectChain: 0,
  fever: 0,          // 0..100
  feverActive: false,
  feverEndBeat: 0,
  counts: {
    PERFECT: 0,
    GREAT: 0,
    COOL: 0,
    BAD: 0,
    MISS: 0
  },
  finishHit: 0,
  finishTotal: 0,
  turnsTotal: 0,

  // Active Audition turns & bar state
  turns: [],
  activeTurnIdx: -1,
  barShake: 0,
  barWrongFlash: 0,
  barReadyGlow: 0,
  barSlideIn: 0,
  spaceHitRipple: 0,
  spaceHitColor: '#ffe600',

  // Dancers on stage (index 0 = player center, 1 = left rival, 2 = right rival)
  dancers: [],

  // Crowd members & floating visuals (strictly capped!)
  crowd: [],
  particles: [],
  starbursts: [],
  popups: [],
  ribbons: [],
  confetti: [],
  lasers: [],

  // Big center judgement banner
  judgeBanner: {
    active: false,
    kind: '',
    label: '',
    subLabel: '',
    chain: 0,
    color: '#ffe600',
    glow: '#ff3d8b',
    timer: 0,
    maxTimer: 0.95
  },

  // Count-in / hype banner
  hypeBanner: {
    text: '',
    sub: '',
    color: '#ffe600',
    timer: 0,
    maxTimer: 0.85
  },

  // Dirty-check cache for zero-spam DOM HUD updates
  hudCache: {
    score: -1,
    combo: -1,
    level: '',
    feverPct: -1,
    feverActive: false,
    chanceOn: null,
    secLeft: -1,
    progPct: -1,
    spaceReady: null
  }
};

function getSongById(id) {
  for (let i = 0; i < SONGS.length; i++) {
    if (SONGS[i].id === id) return SONGS[i];
  }
  return SONGS[0];
}

function getCharById(id) {
  for (let i = 0; i < CHARACTERS.length; i++) {
    if (CHARACTERS[i].id === id) return CHARACTERS[i];
  }
  return CHARACTERS[0];
}

function formatMMSS(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
}

function showStageToast(text, durMs) {
  if (!DOM.stageToast) return;
  DOM.stageToast.textContent = text;
  DOM.stageToast.classList.remove('hidden');
  if (game.toastTimer) clearTimeout(game.toastTimer);
  game.toastTimer = setTimeout(function () {
    DOM.stageToast.classList.add('hidden');
    game.toastTimer = null;
  }, durMs || 2800);
}

/* -------------------------------------------------------------------------
   DIRTY-CHECKED HUD UPDATE (Only touches DOM when values change!)
   ------------------------------------------------------------------------- */
function updateHUD(force) {
  const c = game.hudCache;
  const shownScore = Math.round(game.displayScore);
  if (force || c.score !== shownScore) {
    c.score = shownScore;
    DOM.hudScore.textContent = shownScore.toLocaleString('vi-VN');
  }

  const comboText = game.perfectChain >= 2
    ? (game.combo + ' (★x' + game.perfectChain + ')')
    : String(game.combo);
  if (force || c.combo !== comboText) {
    c.combo = comboText;
    DOM.hudCombo.textContent = comboText;
  }

  const curTurn = game.activeTurnIdx >= 0 ? game.turns[game.activeTurnIdx] : null;
  const lvText = curTurn
    ? (curTurn.isFinish ? '★ FINISH!' : ('LV.' + curTurn.level))
    : 'INTRO';
  if (force || c.level !== lvText) {
    c.level = lvText;
    DOM.hudLevel.textContent = lvText;
    DOM.hudLevel.className = 'hud-val ' + (curTurn && curTurn.isFinish ? 'val-pink' : 'val-gold');
  }

  const feverPct = game.feverActive ? 100 : Math.round(game.fever);
  if (force || c.feverPct !== feverPct || c.feverActive !== game.feverActive) {
    c.feverPct = feverPct;
    c.feverActive = game.feverActive;
    DOM.hudFeverFill.style.width = feverPct + '%';
    DOM.hudFeverText.textContent = game.feverActive ? 'x2!' : (feverPct + '%');
    DOM.feverBox.classList.toggle('is-fever', game.feverActive);
  }

  if (force || c.chanceOn !== game.chanceOn) {
    c.chanceOn = game.chanceOn;
    DOM.btnChanceToggle.classList.toggle('active', game.chanceOn);
    DOM.chanceLabel.textContent = game.chanceOn ? 'PHÍM ĐỎ: BẬT' : 'PHÍM ĐỎ: TẮT';
  }

  const remain = Math.max(0, game.songDurationSec - game.songTime);
  const secLeft = Math.ceil(remain);
  if (force || c.secLeft !== secLeft) {
    c.secLeft = secLeft;
    DOM.hudTime.textContent = formatMMSS(remain);
  }

  const progPct = Math.min(100, Math.max(0, Math.round((game.songTime / Math.max(1, game.songDurationSec)) * 100)));
  if (force || c.progPct !== progPct) {
    c.progPct = progPct;
    DOM.hudSongProg.style.width = progPct + '%';
  }

  // Highlight Touch SPACE button when all arrows are completed!
  const spaceReady = !!(curTurn && !curTurn.resolved && curTurn.cursor >= curTurn.arrows.length);
  if (force || c.spaceReady !== spaceReady) {
    c.spaceReady = spaceReady;
    if (DOM.touchSpace) DOM.touchSpace.classList.toggle('ready', spaceReady);
  }
}
