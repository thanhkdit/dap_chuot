'use strict';

/* =========================================================================
   PICO XÓM TRỌ — CENTRAL STATE, DOM REFS, PERSISTENCE & DIRTY-CHECK HUD
   ========================================================================= */
const $ = (id) => document.getElementById(id);

const dom = {
  // Topbar
  roomPill: $('roomPill'),
  btnChat: $('btnChat'),
  chatBadge: $('chatBadge'),
  btnStages: $('btnStages'),
  btnLobby: $('btnLobby'),
  btnCopyInvite: $('btnCopyInvite'),
  btnRestart: $('btnRestart'),
  btnSound: $('btnSound'),
  soundIcon: $('soundIcon'),

  // Views
  lobbyView: $('lobbyView'),
  playView: $('playView'),

  // Lobby elements
  playerNameInput: $('playerNameInput'),
  skinPicker: $('skinPicker'),
  p2pBadge: $('p2pBadge'),
  roomsGrid: $('roomsGrid'),
  customRoomInput: $('customRoomInput'),
  btnJoinCustom: $('btnJoinCustom'),
  btnRandomCode: $('btnRandomCode'),
  btnLocal2P: $('btnLocal2P'),
  btnSolo2P: $('btnSolo2P'),
  btnSolo3P: $('btnSolo3P'),
  lobbyProgressBadge: $('lobbyProgressBadge'),

  // HUD
  hudBar: $('hudBar'),
  hudStage: $('hudStage'),
  hudStageName: $('hudStageName'),
  hudTeam: $('hudTeam'),
  hudKey: $('hudKey'),
  hudDoor: $('hudDoor'),
  hudDeaths: $('hudDeaths'),
  hudTime: $('hudTime'),

  // Pico Park Hub World Selector Bar (visible when inside Hub!)
  hubWorldBar: $('hubWorldBar'),
  hubStarsCount: $('hubStarsCount'),

  // Solo switch strip
  soloSwitchBar: $('soloSwitchBar'),

  // Canvas & Overlays
  stageWrap: $('stageWrap'),
  canvas: $('gameCanvas'),
  hintToast: $('hintToast'),

  // Room Waiting Overlay (Online 2-3P Lobby)
  overlayRoom: $('overlayRoom'),
  roomBanner: $('roomBanner'),
  roomTitle: $('roomTitle'),
  roomSub: $('roomSub'),
  roomSlotsGrid: $('roomSlotsGrid'),
  hostControls: $('hostControls'),
  btnCount2: $('btnCount2'),
  btnCount3: $('btnCount3'),
  btnStartOnline: $('btnStartOnline'),
  btnRoomCopy: $('btnRoomCopy'),
  btnRoomSkin: $('btnRoomSkin'),
  btnRoomLeave: $('btnRoomLeave'),

  // Quick 18-Stage Picker Drawer Overlay (Pico Park 3 Worlds x 6 Stages)
  overlayStages: $('overlayStages'),
  stageModalTabs: $('stageModalTabs'),
  stageModalGrid: $('stageModalGrid'),
  btnGoHub: $('btnGoHub'),
  btnCloseStages: $('btnCloseStages'),

  // Stage Clear Overlay
  overlayClear: $('overlayClear'),
  clearBanner: $('clearBanner'),
  clearTitle: $('clearTitle'),
  clearStars: $('clearStars'),
  clearSub: $('clearSub'),
  statTime: $('statTime'),
  statDeaths: $('statDeaths'),
  statMode: $('statMode'),
  btnNextLevel: $('btnNextLevel'),
  btnClearHub: $('btnClearHub'),
  btnReplayLevel: $('btnReplayLevel'),

  // Room Chat Drawer
  chatPanel: $('chatPanel'),
  chatTitle: $('chatTitle'),
  btnCloseChat: $('btnCloseChat'),
  chatMessages: $('chatMessages'),
  chatQuickBar: $('chatQuickBar'),
  chatForm: $('chatForm'),
  chatInput: $('chatInput'),
  btnSendChat: $('btnSendChat'),

  // Disconnect / Info Overlay
  overlayAlert: $('overlayAlert'),
  alertBanner: $('alertBanner'),
  alertTitle: $('alertTitle'),
  alertSub: $('alertSub'),
  btnAlertLobby: $('btnAlertLobby'),

  // Footer & Touch Controls
  emoteRow: $('emoteRow'),
  footerControls: $('footerControls'),
  touchPad: $('touchPad'),
  touchLeft: $('touchLeft'),
  touchRight: $('touchRight'),
  touchJump: $('touchJump'),
  touchDown: $('touchDown'),
  touchSwitch: $('touchSwitch'),
  touchLock: $('touchLock')
};

const STORAGE_NAME_KEY = 'pico_xom_tro_name';
const STORAGE_SKIN_KEY = 'pico_xom_tro_skin';
const STORAGE_REC_KEY  = 'pico_xom_tro_records_v1';

function loadProfile() {
  let name = 'Thanh Niên';
  let skinIdx = 0;
  try {
    const savedName = localStorage.getItem(STORAGE_NAME_KEY);
    if (savedName && savedName.trim()) name = savedName.trim().slice(0, 14);
    const savedSkin = parseInt(localStorage.getItem(STORAGE_SKIN_KEY), 10);
    if (!Number.isNaN(savedSkin) && savedSkin >= 0 && savedSkin < PLAYER_SKINS.length) {
      skinIdx = savedSkin;
    }
  } catch (e) { /* ignore */ }
  return { name, skinIdx };
}

function saveProfile() {
  try {
    localStorage.setItem(STORAGE_NAME_KEY, state.myName);
    localStorage.setItem(STORAGE_SKIN_KEY, String(state.mySkinIdx));
  } catch (e) { /* ignore */ }
}

function loadRecords() {
  try {
    const raw = localStorage.getItem(STORAGE_REC_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) { /* ignore */ }
  return {};
}

function saveLevelRecord(levelIdx, timeSec, stars) {
  const key = String(levelIdx);
  const prev = state.records[key];
  if (!prev || stars > prev.stars || (stars === prev.stars && timeSec < prev.bestTime)) {
    state.records[key] = {
      stars: Math.max(stars, prev ? prev.stars : 0),
      bestTime: prev ? Math.min(timeSec, prev.bestTime) : timeSec
    };
    try {
      localStorage.setItem(STORAGE_REC_KEY, JSON.stringify(state.records));
    } catch (e) { /* ignore */ }
  }
}

function getProgressSummary() {
  let cleared = 0;
  let stars = 0;
  for (let i = 0; i < LEVELS_META.length; i++) {
    const r = state.records[String(i)];
    if (r && r.stars > 0) {
      cleared++;
      stars += r.stars;
    }
  }
  return { cleared, total: LEVELS_META.length, stars, maxStars: LEVELS_META.length * 3 };
}

const initProf = loadProfile();

const state = {
  view: 'lobby',           // 'lobby' | 'play'
  mode: 'solo',            // 'online' | 'local2p' | 'solo'
  phase: 'lobby',          // 'lobby' | 'waiting' | 'hub' | 'playing' | 'resetting' | 'clear' | 'allclear'

  myName: initProf.name,
  mySkinIdx: initProf.skinIdx,
  hubWorldIndex: 0,        // 0..2 (Khu 1, Khu 2, Khu 3)
  stageModalWorld: 0,      // Active tab inside Quick 18-Stage Picker
  hoveredHubDoor: -1,      // Mouse hover index (0..5) in Hub for 1-click entry
  targetPlayers: 2,        // 2 or 3

  // Local / Solo control helpers
  activeSoloSlot: 0,
  soloPushLock: [0, 0, 0],

  // Current level or Hub runtime
  levelIndex: 0,
  level: null,
  hubDoors: [],
  players: [],
  crates: [],
  elevators: [],
  conveyors: [],
  buttons: [],
  syncUnlocked: {},
  seqProgress: {},
  seqUnlocked: {},
  bridges: [],
  gates: [],
  springs: [],
  crumbles: [],
  movers: [],
  key: null,
  door: null,

  // Timing & stats
  elapsed: 0,
  levelTime: 0,
  totalTime: 0,
  deaths: 0,
  totalDeaths: 0,
  resetTimer: 0,
  resetReason: '',
  portalCooldown: 0,
  physAccum: 0,

  // Visual FX (local, capped)
  particles: [],
  starbursts: [],
  popups: [],
  shakeTimer: 0,
  shakeMag: 0,
  toastTimer: 0,

  // Records
  records: loadRecords(),

  // Dirty-check HUD cache
  hudCache: {
    stage: '',
    team: '',
    key: '',
    door: '',
    deaths: -1,
    sec: -1
  },

  // Local keyboard / touch input state
  keysDown: Object.create(null),
  p1Input: { left: false, right: false, jumpHeld: false, jumpSeq: 0, down: false },
  p2Input: { left: false, right: false, jumpHeld: false, jumpSeq: 0, down: false },
  touchInput: { left: false, right: false, jumpHeld: false, down: false },

  // Online P2P state
  chatOpen: false,
  chatUnread: 0,
  lastChatSentAt: 0,

  net: {
    peer: null,
    isHost: false,
    connected: false,
    roomKey: '1',
    mySlot: 0,
    hostConn: null,
    guestConns: new Map(),
    slots: [],
    syncAccum: 0,
    inpAccum: 0,
    lastInpSig: '',
    pendingEvents: []
  }
};

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m < 10 ? '0' : ''}${m}:${r < 10 ? '0' : ''}${r}`;
}

function showToast(text, duration) {
  if (!dom.hintToast) return;
  dom.hintToast.textContent = text;
  dom.hintToast.classList.add('show');
  state.toastTimer = duration || 2.8;
}

function hideAllOverlays() {
  dom.overlayRoom.classList.add('hidden');
  dom.overlayStages.classList.add('hidden');
  dom.overlayClear.classList.add('hidden');
  dom.overlayAlert.classList.add('hidden');
}

function spawnParticles(x, y, color, count, speedMin, speedMax) {
  const maxParticles = 140;
  const n = Math.min(count || 10, 24);
  for (let i = 0; i < n; i++) {
    if (state.particles.length >= maxParticles) state.particles.shift();
    const ang = Math.random() * Math.PI * 2;
    const spd = (speedMin || 60) + Math.random() * ((speedMax || 220) - (speedMin || 60));
    state.particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 65,
      size: 3 + Math.random() * 4.5,
      color: color || '#fde047',
      life: 0.35 + Math.random() * 0.4,
      maxLife: 0.75
    });
  }
}

function spawnStarburst(x, y, text, color) {
  if (state.starbursts.length >= 6) state.starbursts.shift();
  state.starbursts.push({
    x: Math.max(95, Math.min(WORLD_W - 95, x)),
    y: Math.max(70, Math.min(WORLD_H - 70, y)),
    text: text || 'BỐP!',
    color: color || '#dc2626',
    life: 1.05,
    maxLife: 1.05
  });
}

function spawnPopup(x, y, text, color) {
  if (state.popups.length >= 16) state.popups.shift();
  state.popups.push({
    x,
    y,
    text,
    color: color || '#fde047',
    life: 1.1,
    maxLife: 1.1
  });
}

function updateHubBarUI() {
  const inHub = state.view === 'play' && state.phase === 'hub';
  dom.hubWorldBar.classList.toggle('hidden', !inHub);
  dom.hudBar.classList.toggle('hidden', inHub);

  if (!inHub) return;
  const prog = getProgressSummary();
  dom.hubStarsCount.textContent = `⭐ ${prog.stars}/${prog.maxStars} • Đã qua ${prog.cleared}/${prog.total}`;
  const btns = dom.hubWorldBar.querySelectorAll('.hub-world-btn');
  for (let i = 0; i < btns.length; i++) {
    const wId = parseInt(btns[i].dataset.world, 10);
    btns[i].classList.toggle('active', wId === state.hubWorldIndex);
  }
}

function updateHUD(force) {
  if (state.view !== 'play' || !state.level) return;
  updateHubBarUI();
  if (state.level.isHub) return;

  const c = state.hudCache;
  const totalLv = LEVELS_META.length;
  const stageStr = `${state.level.meta.code} (${state.levelIndex + 1}/${totalLv})`;
  if (force || c.stage !== stageStr) {
    c.stage = stageStr;
    dom.hudStage.textContent = stageStr;
    dom.hudStageName.textContent = `${state.level.meta.icon} ${state.level.meta.name}`;
  }

  const teamStr = state.mode === 'online'
    ? `🌐 ${state.players.length}P • Phòng ${state.net.roomKey}`
    : (state.mode === 'local2p' ? '👥 2P Chung Máy' : `🧠 Tự Chơi ${state.players.length}P`);
  if (force || c.team !== teamStr) {
    c.team = teamStr;
    dom.hudTeam.textContent = teamStr;
  }

  let keyStr = 'Chưa lấy';
  if (state.door && !state.door.locked) keyStr = 'Đã mở cửa!';
  else if (state.key && state.key.holderId >= 0) {
    const holder = state.players[state.key.holderId];
    keyStr = holder ? `🔑 ${holder.name}` : '🔑 Đang cầm';
  }
  if (force || c.key !== keyStr) {
    c.key = keyStr;
    dom.hudKey.textContent = keyStr;
    dom.hudKey.className = 'hud-val ' + (state.door && !state.door.locked ? 'val-lime' : (state.key && state.key.holderId >= 0 ? 'val-gold' : 'val-sky'));
  }

  const inCnt = state.door ? state.door.inCount : 0;
  const doorStr = `${inCnt}/${state.players.length}`;
  if (force || c.door !== doorStr) {
    c.door = doorStr;
    dom.hudDoor.textContent = doorStr;
  }

  if (force || c.deaths !== state.deaths) {
    c.deaths = state.deaths;
    dom.hudDeaths.textContent = String(state.deaths);
  }

  const sec = Math.floor(state.levelTime);
  if (force || c.sec !== sec) {
    c.sec = sec;
    dom.hudTime.textContent = formatTime(sec);
  }
}

function renderSoloSwitchBar() {
  if (state.mode !== 'solo' || state.view !== 'play') {
    dom.soloSwitchBar.classList.add('hidden');
    return;
  }
  dom.soloSwitchBar.classList.remove('hidden');
  let html = '<span class="solo-lbl">Điều khiển (Tab):</span>';
  for (let i = 0; i < state.players.length; i++) {
    const p = state.players[i];
    const sk = PLAYER_SKINS[p.skinIdx] || PLAYER_SKINS[i];
    const active = i === state.activeSoloSlot ? ' active' : '';
    const lock = state.soloPushLock[i];
    const lockTxt = lock === 1 ? ' ➡🔒' : (lock === -1 ? ' ⬅🔒' : '');
    html += `<button class="solo-pill${active}" data-slot="${i}" type="button" style="--pill-bg:${sk.badgeBg}">P${i + 1}${lockTxt}</button>`;
  }
  const curLock = state.soloPushLock[state.activeSoloSlot] || 0;
  html += `<button class="solo-lock-btn${curLock ? ' locked' : ''}" id="btnSoloPushLock" type="button" title="Khóa nhân vật này đẩy liên tục (F) để đổi người đẩy phụ!">📌 ${curLock ? 'Bỏ khóa đẩy (F)' : 'Khóa đẩy (F)'}</button>`;
  dom.soloSwitchBar.innerHTML = html;
}
