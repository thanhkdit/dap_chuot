'use strict';

/* =======================================================================
   CỜ TƯỚNG XÓM TRỌ — DOM REFERENCES, STATE & LOBBY / CLOCK / DOCK HELPERS
   ======================================================================= */
const roomPill = document.getElementById('roomPill');
const btnChat = document.getElementById('btnChat');
const chatBadge = document.getElementById('chatBadge');
const btnBackLobby = document.getElementById('btnBackLobby');
const btnCopyInvite = document.getElementById('btnCopyInvite');
const btnSound = document.getElementById('btnSound');
const soundIcon = document.getElementById('soundIcon');
const soundTxt = document.getElementById('soundTxt');

const lobbyView = document.getElementById('lobbyView');
const playView = document.getElementById('playView');
const playerNameInput = document.getElementById('playerNameInput');
const p2pStatusBadge = document.getElementById('p2pStatusBadge');
const roomsGrid = document.getElementById('roomsGrid');
const skinPreviewRow = document.getElementById('skinPreviewRow');
const lobbyClockRow = document.getElementById('lobbyClockRow');
const lobbyClockSummary = document.getElementById('lobbyClockSummary');
const diffGroup = document.getElementById('diffGroup');

const cardRed = document.getElementById('cardRed');
const cardBlack = document.getElementById('cardBlack');
const nameRed = document.getElementById('nameRed');
const nameBlack = document.getElementById('nameBlack');
const scoreRed = document.getElementById('scoreRed');
const scoreBlack = document.getElementById('scoreBlack');
const capRed = document.getElementById('capRed');
const capBlack = document.getElementById('capBlack');
const clockBoxRed = document.getElementById('clockBoxRed');
const clockBoxBlack = document.getElementById('clockBoxBlack');
const clockRed = document.getElementById('clockRed');
const clockBlack = document.getElementById('clockBlack');
const clockSubRed = document.getElementById('clockSubRed');
const clockSubBlack = document.getElementById('clockSubBlack');
const btnPauseClock = document.getElementById('btnPauseClock');
const modeBadgeLbl = document.getElementById('modeBadgeLbl');
const turnStatus = document.getElementById('turnStatus');
const btnUndo = document.getElementById('btnUndo');
const btnUndoTxt = document.getElementById('btnUndoTxt');
const btnFlip = document.getElementById('btnFlip');
const btnRematch = document.getElementById('btnRematch');

const boardStage = document.getElementById('boardStage');
const canvasWrap = document.getElementById('canvasWrap');
const boardCanvas = document.getElementById('boardCanvas');
const ctx = boardCanvas.getContext('2d');
const stageSkinDock = document.getElementById('stageSkinDock');
const stageSkinList = document.getElementById('stageSkinList');
const reactToast = document.getElementById('reactToast');
const boardChatTop = document.getElementById('boardChatTop');
const boardChatBot = document.getElementById('boardChatBot');
const reactRow = document.getElementById('reactRow');
const footerHint = document.getElementById('footerHint');
const drawModeBanner = document.getElementById('drawModeBanner');
const btnExitDrawMode = document.getElementById('btnExitDrawMode');
const setupBanner = document.getElementById('setupBanner');

// Tactical Side Dock & Physical Clock Switch DOM
const dockTabs = document.getElementById('dockTabs');
const btnDockCollapse = document.getElementById('btnDockCollapse');
const paneDraw = document.getElementById('paneDraw');
const paneSetup = document.getElementById('paneSetup');
const paneClock = document.getElementById('paneClock');
const rockerSeesaw = document.getElementById('rockerSeesaw');
const rockerBtnTop = document.getElementById('rockerBtnTop');
const rockerBtnBot = document.getElementById('rockerBtnBot');
const rockerLblTop = document.getElementById('rockerLblTop');
const rockerLblBot = document.getElementById('rockerLblBot');
const rockerStateTop = document.getElementById('rockerStateTop');
const rockerStateBot = document.getElementById('rockerStateBot');
const rockerArrow = document.getElementById('rockerArrow');
const clockCardTop = document.getElementById('clockCardTop');
const clockCardBot = document.getElementById('clockCardBot');
const rockerTagTop = document.getElementById('rockerTagTop');
const rockerTagBot = document.getElementById('rockerTagBot');
const rockerTimeTop = document.getElementById('rockerTimeTop');
const rockerTimeBot = document.getElementById('rockerTimeBot');
const rockerSubTop = document.getElementById('rockerSubTop');
const rockerSubBot = document.getElementById('rockerSubBot');
const rockerHint = document.getElementById('rockerHint');
const chkManualClock = document.getElementById('chkManualClock');

const drawToolGroup = document.getElementById('drawToolGroup');
const drawColorGroup = document.getElementById('drawColorGroup');
const chkPinDraw = document.getElementById('chkPinDraw');
const btnUndoDraw = document.getElementById('btnUndoDraw');
const btnClearDraw = document.getElementById('btnClearDraw');
const chkEnablePremove = document.getElementById('chkEnablePremove');
const btnLocalPremove = document.getElementById('btnLocalPremove');
const premoveStatus = document.getElementById('premoveStatus');
const btnClearPremove = document.getElementById('btnClearPremove');

const setupLibraryBox = document.getElementById('setupLibraryBox');
const setupCatSeg = document.getElementById('setupCatSeg');
const setupPresetList = document.getElementById('setupPresetList');
const btnEnterSetup = document.getElementById('btnEnterSetup');
const setupEditorBox = document.getElementById('setupEditorBox');
const setupPalette = document.getElementById('setupPalette');
const setupTurnSeg = document.getElementById('setupTurnSeg');
const btnSetupStd = document.getElementById('btnSetupStd');
const btnSetupClear = document.getElementById('btnSetupClear');
const setupFenInput = document.getElementById('setupFenInput');
const btnLoadFen = document.getElementById('btnLoadFen');
const btnCopyFen = document.getElementById('btnCopyFen');
const setupValidMsg = document.getElementById('setupValidMsg');
const setupActionBar = document.getElementById('setupActionBar');
const btnApplySetup = document.getElementById('btnApplySetup');
const btnCancelSetup = document.getElementById('btnCancelSetup');

const dockClockSummary = document.getElementById('dockClockSummary');
const dockClockDesc = document.getElementById('dockClockDesc');
const dockClockPresets = document.getElementById('dockClockPresets');
const customClockMode = document.getElementById('customClockMode');
const ccMainWrap = document.getElementById('ccMainWrap');
const ccMainLbl = document.getElementById('ccMainLbl');
const ccMainVal = document.getElementById('ccMainVal');
const ccIncWrap = document.getElementById('ccIncWrap');
const ccIncLbl = document.getElementById('ccIncLbl');
const ccIncVal = document.getElementById('ccIncVal');
const ccPerWrap = document.getElementById('ccPerWrap');
const ccPerVal = document.getElementById('ccPerVal');
const btnApplyCustomClock = document.getElementById('btnApplyCustomClock');

const overlayWait = document.getElementById('overlayWait');
const waitBanner = document.getElementById('waitBanner');
const waitTitle = document.getElementById('waitTitle');
const waitSub = document.getElementById('waitSub');

const overlayUndo = document.getElementById('overlayUndo');
const undoBanner = document.getElementById('undoBanner');
const undoTitle = document.getElementById('undoTitle');
const undoSub = document.getElementById('undoSub');
const btnUndoAccept = document.getElementById('btnUndoAccept');
const btnUndoReject = document.getElementById('btnUndoReject');

const overlayResult = document.getElementById('overlayResult');
const resBanner = document.getElementById('resBanner');
const resTitle = document.getElementById('resTitle');
const resSub = document.getElementById('resSub');

const chatPanel = document.getElementById('chatPanel');
const chatTitle = document.getElementById('chatTitle');
const btnCloseChat = document.getElementById('btnCloseChat');
const chatMessages = document.getElementById('chatMessages');
const chatQuickBar = document.getElementById('chatQuickBar');
const chatForm = document.getElementById('chatForm');
const chatInput = document.getElementById('chatInput');

const state = {
  mode: 'lobby', // 'lobby' | 'p2p' | 'local' | 'bot'
  roomNum: null,
  myName: 'Kỳ Thủ Xóm',
  oppName: 'Đối thủ',
  myRole: 'R',   // 'R' (Host - Đỏ đi trước) | 'B' (Guest - Đen)
  skin: 'classic', // 'classic' | 'octagon' | 'seal'
  aiDiff: 'medium',
  flipped: false,

  board: XiangqiEngine.createInitialBoard('classic'),
  turn: 'R',
  gameOver: false,
  winner: null,
  endReason: null,
  inCheckSide: null,
  selected: null,       // { r, c }
  legalMoves: [],
  lastMove: null,
  history: [],
  undoPending: null,
  posCounts: new Map(),
  halfMoveNoCapture: 0,
  moveCount: 0,
  capturedByRed: [],
  capturedByBlack: [],
  scores: { R: 0, B: 0 },

  // Multi-Mode Clock & Physical Rocker Switch
  clock: XiangqiClock.createClock(XiangqiClock.loadConfig()),
  clockSide: 'R',
  manualClock: true,
  awaitingPunch: false,
  lastClockDom: { rTxt: '', rSub: '', rCls: '', bTxt: '', bSub: '', bCls: '', topTxt: '', topSub: '', botTxt: '', botSub: '', vKey: '' },

  // Tactical Dock & Drawing / Annotations
  activeDockTab: 'draw',
  drawStore: XiangqiTools.createDrawStore(),
  drawTool: 'play',
  drawColor: 'green',
  pinDrawings: false,
  drawDraft: null,

  // Premove Queue + Drag-and-Drop
  premoveEnabled: true,
  localPremoveArmed: false,
  premoveSel: null,
  premoveTargets: [],
  premoveQueue: [],
  drag: null,

  // Setup Library & Custom Editor
  setupCat: 'all',
  setupMode: false,
  setupBackup: null,
  setupBrush: 'rR',
  setupTurn: 'R',

  // Animation & FX
  animMove: null,
  bursts: [],
  particles: [],
  botThinking: false,
  cancelBotSearch: null,

  // Canvas layout metrics
  viewW: 600,
  viewH: 640,
  dpr: 1,
  boardX: 40,
  boardY: 30,
  cell: 52,

  // PeerJS P2P
  peer: null,
  conn: null,
  connected: false,
  toastTimer: null,

  // Room chat
  chatOpen: false,
  chatUnread: 0,
  lastChatSentAt: 0
};

function initPrefs() {
  try {
    const savedName = localStorage.getItem(CT_NAME_KEY);
    if (savedName && savedName.trim()) state.myName = savedName.trim().slice(0, 16);
    else state.myName = 'Kỳ Thủ #' + (100 + Math.floor(Math.random() * 899));

    const savedSkin = localStorage.getItem(CT_SKIN_KEY);
    if (savedSkin && SKINS.some(s => s.id === savedSkin)) state.skin = savedSkin;

    const savedDiff = localStorage.getItem(CT_DIFF_KEY);
    if (savedDiff && AI_LEVELS[savedDiff]) state.aiDiff = savedDiff;
  } catch (e) {
    state.myName = 'Kỳ Thủ Xóm';
  }
  playerNameInput.value = state.myName;
}

function savePlayerName() {
  const val = (playerNameInput.value || '').trim().slice(0, 16);
  state.myName = val || 'Kỳ Thủ Xóm';
  try { localStorage.setItem(CT_NAME_KEY, state.myName); } catch (e) {}
}

function setSkin(skinId) {
  if (!SKINS.some(s => s.id === skinId)) return;
  state.skin = skinId;
  XiangqiPieces.clearCache();
  if (typeof invalidateBoardCache === 'function') invalidateBoardCache();
  try { localStorage.setItem(CT_SKIN_KEY, skinId); } catch (e) {}
  syncSkinUI();
  if (state.setupMode && typeof renderSetupPalette === 'function') renderSetupPalette();
}

function setAIDiff(diffKey) {
  if (!AI_LEVELS[diffKey]) return;
  state.aiDiff = diffKey;
  try { localStorage.setItem(CT_DIFF_KEY, diffKey); } catch (e) {}
  syncDiffUI();
}

function syncSkinUI() {
  if (skinPreviewRow) {
    skinPreviewRow.querySelectorAll('.skin-pill').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.skin === state.skin);
    });
  }
  if (stageSkinList) {
    stageSkinList.querySelectorAll('[data-skin]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.skin === state.skin);
    });
  }
}

function syncDiffUI() {
  if (!diffGroup) return;
  diffGroup.querySelectorAll('.diff-pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.diff === state.aiDiff);
  });
}

function renderRoomsLobby() {
  roomsGrid.innerHTML = DEFAULT_ROOMS.map(rm => `
    <div class="room-card">
      <div class="room-top">
        <div class="room-ico" aria-hidden="true">${rm.icon}</div>
        <div class="room-meta">
          <div class="room-name">${rm.name}</div>
          <div class="room-sub">${rm.sub}</div>
        </div>
      </div>
      <div class="room-actions">
        <button class="join-btn soft-shadow" data-join-room="${rm.id}" type="button">
          ⚡ VÀO PHÒNG ${rm.id}
        </button>
        <button class="share-mini-btn soft-shadow" data-copy-room="${rm.id}" type="button" title="Copy link mời bạn vào Phòng ${rm.id}">
          🔗
        </button>
      </div>
    </div>
  `).join('');

  if (typeof window.Peer !== 'function') {
    p2pStatusBadge.textContent = '⚠️ Offline — Chơi 2 người chung máy hoặc Đấu Máy';
    p2pStatusBadge.style.background = '#fef3c7';
    p2pStatusBadge.style.color = '#92400e';
  }
}

function renderClockSelectors() {
  const curId = state.clock.config.id;
  const lobbyIds = ['unlimited', 'blitz_3_2', 'blitz_5_3', 'rapid_10_5', 'byo_5_3x30', 'byo_10_3x30', 'bron_5_5', 'hour_3', 'permove_30'];
  if (lobbyClockRow) {
    lobbyClockRow.innerHTML = CLOCK_PRESETS.filter(p => lobbyIds.includes(p.id)).map(p => `
      <button class="skin-pill${curId === p.id ? ' active' : ''}" data-clock-preset="${p.id}" type="button" title="${p.name}">
        ${p.badge}
      </button>
    `).join('');
  }
  if (dockClockPresets) {
    dockClockPresets.innerHTML = CLOCK_PRESETS.map(p => `
      <button class="clk-pre-btn${curId === p.id ? ' active' : ''}" data-clock-preset="${p.id}" type="button" title="${p.name}">
        <b>${p.badge}</b>
        <span>${p.cat}</span>
      </button>
    `).join('');
  }
  syncClockConfigUI();
}

function syncClockConfigUI() {
  const cfg = state.clock.config;
  const summary = XiangqiClock.formatConfigSummary(cfg);
  const meta = CLOCK_MODE_META[cfg.mode] || CLOCK_MODE_META.fischer;
  if (lobbyClockSummary) lobbyClockSummary.textContent = summary;
  if (dockClockSummary) dockClockSummary.textContent = summary;
  if (dockClockDesc) dockClockDesc.textContent = meta.desc;

  document.querySelectorAll('[data-clock-preset]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.clockPreset === cfg.id);
  });

  if (customClockMode) {
    customClockMode.value = cfg.mode;
    syncCustomClockFields();
  }
}

function syncCustomClockFields() {
  if (!customClockMode) return;
  const m = customClockMode.value;
  ccMainWrap.classList.toggle('hidden', m === 'unlimited');
  ccIncWrap.classList.toggle('hidden', m === 'unlimited' || m === 'sudden' || m === 'hourglass' || m === 'permove');
  ccPerWrap.classList.toggle('hidden', m !== 'byoyomi');

  if (m === 'permove') {
    ccMainLbl.textContent = 'Giây/nước';
    ccMainVal.min = '5'; ccMainVal.max = '300';
    if (Number(ccMainVal.value) < 5) ccMainVal.value = '30';
  } else {
    ccMainLbl.textContent = 'Phút chính';
    ccMainVal.min = m === 'byoyomi' ? '0' : '1';
    ccMainVal.max = '60';
  }
  if (m === 'fischer') ccIncLbl.textContent = '+Giây';
  else if (m === 'bronstein') ccIncLbl.textContent = 'Hoàn (s)';
  else if (m === 'delay') ccIncLbl.textContent = 'Trì hoãn (s)';
  else if (m === 'byoyomi') ccIncLbl.textContent = 'Giây/kỳ';
}

function updateClockDOM(force = false) {
  const activeClkSide = state.clockSide || state.turn;
  const isLive = !state.gameOver && !state.setupMode && state.clock.running && !state.clock.paused &&
    (state.mode !== 'p2p' || state.connected);
  const rDisp = XiangqiClock.getDisplay(state.clock, 'R', isLive && activeClkSide === 'R');
  const bDisp = XiangqiClock.getDisplay(state.clock, 'B', isLive && activeClkSide === 'B');

  const rCls = 'p-clock' +
    (isLive && activeClkSide === 'R' ? ' active' : '') +
    (rDisp.danger ? ' danger' : '') +
    (rDisp.inDelay ? ' in-delay' : '') +
    (rDisp.inByo ? ' in-byo' : '');
  const bCls = 'p-clock' +
    (isLive && activeClkSide === 'B' ? ' active' : '') +
    (bDisp.danger ? ' danger' : '') +
    (bDisp.inDelay ? ' in-delay' : '') +
    (bDisp.inByo ? ' in-byo' : '');

  const d = state.lastClockDom;
  if (force || d.rTxt !== rDisp.text) { clockRed.textContent = rDisp.text; d.rTxt = rDisp.text; }
  if (force || d.rSub !== rDisp.sub) { clockSubRed.textContent = rDisp.sub; d.rSub = rDisp.sub; }
  if (force || d.rCls !== rCls) { clockBoxRed.className = rCls; d.rCls = rCls; }

  if (force || d.bTxt !== bDisp.text) { clockBlack.textContent = bDisp.text; d.bTxt = bDisp.text; }
  if (force || d.bSub !== bDisp.sub) { clockSubBlack.textContent = bDisp.sub; d.bSub = bDisp.sub; }
  if (force || d.bCls !== bCls) { clockBoxBlack.className = bCls; d.bCls = bCls; }

  // Desktop vertical clock column: Top/Bottom always match board orientation (flipped aware!)
  const topSide = state.flipped ? 'R' : 'B';
  const botSide = state.flipped ? 'B' : 'R';
  const topDisp = topSide === 'R' ? rDisp : bDisp;
  const botDisp = botSide === 'R' ? rDisp : bDisp;
  const topUp = activeClkSide === topSide;
  const botUp = !topUp;

  if (rockerTimeTop && (force || d.topTxt !== topDisp.text)) { rockerTimeTop.textContent = topDisp.text; d.topTxt = topDisp.text; }
  if (rockerSubTop && (force || d.topSub !== topDisp.sub)) { rockerSubTop.textContent = topDisp.sub; d.topSub = topDisp.sub; }
  if (rockerTimeBot && (force || d.botTxt !== botDisp.text)) { rockerTimeBot.textContent = botDisp.text; d.botTxt = botDisp.text; }
  if (rockerSubBot && (force || d.botSub !== botDisp.sub)) { rockerSubBot.textContent = botDisp.sub; d.botSub = botDisp.sub; }

  const vKey = `${topSide}|${topUp ? 1 : 0}|${topDisp.danger ? 1 : 0}|${botDisp.danger ? 1 : 0}|${state.awaitingPunch ? 1 : 0}`;
  if (force || d.vKey !== vKey) {
    d.vKey = vKey;
    const topLabel = topSide === 'R' ? '帥 ĐỎ' : '將 ĐEN';
    const botLabel = botSide === 'R' ? '帥 ĐỎ' : '將 ĐEN';
    if (rockerTagTop) rockerTagTop.textContent = topLabel;
    if (rockerTagBot) rockerTagBot.textContent = botLabel;
    if (rockerLblTop) rockerLblTop.textContent = topLabel;
    if (rockerLblBot) rockerLblBot.textContent = botLabel;

    if (clockCardTop) clockCardTop.className = 'vclk-lcd' + (topUp ? ' active' : '') + (topDisp.danger ? ' danger' : '');
    if (clockCardBot) clockCardBot.className = 'vclk-lcd' + (botUp ? ' active' : '') + (botDisp.danger ? ' danger' : '');

    const activeDanger = topUp ? topDisp.danger : botDisp.danger;
    if (rockerSeesaw) {
      rockerSeesaw.className = 'vclk-rocker-body ' + (topUp ? 'tilt-top-up' : 'tilt-bot-up') +
        (state.awaitingPunch ? ' need-punch' : '') +
        (activeDanger ? ' is-danger' : '');
    }
    if (rockerBtnTop) {
      rockerBtnTop.className = 'vclk-pad pad-top ' + (topUp ? 'is-up' : 'is-down') +
        (topUp && topDisp.danger ? ' is-danger' : '') +
        (topUp && state.awaitingPunch ? ' need-punch' : '');
    }
    if (rockerBtnBot) {
      rockerBtnBot.className = 'vclk-pad pad-bot ' + (botUp ? 'is-up' : 'is-down') +
        (botUp && botDisp.danger ? ' is-danger' : '') +
        (botUp && state.awaitingPunch ? ' need-punch' : '');
    }
    if (rockerStateTop) {
      rockerStateTop.textContent = topUp
        ? (state.awaitingPunch ? '⚡ ẤN NGAY!' : (topDisp.danger ? '⚠ SẮP HẾT' : '● ON'))
        : 'OFF';
    }
    if (rockerStateBot) {
      rockerStateBot.textContent = botUp
        ? (state.awaitingPunch ? '⚡ ẤN NGAY!' : (botDisp.danger ? '⚠ SẮP HẾT' : '● ON'))
        : 'OFF';
    }
    if (rockerArrow) {
      rockerArrow.textContent = topUp ? '▲' : '▼';
    }
  }

  if (rockerHint && force) {
    if (state.awaitingPunch) {
      rockerHint.innerHTML = '👆 Đi xong — ấn <b>Nút vàng / Space</b>!';
      rockerHint.classList.add('urgent');
    } else if (state.manualClock) {
      rockerHint.innerHTML = 'Đi xong ấn <b>Công tắc / Space</b>!';
      rockerHint.classList.remove('urgent');
    } else {
      rockerHint.innerHTML = 'Ấn nút sáng / <b>Space</b>';
      rockerHint.classList.remove('urgent');
    }
  }
}

function showToast(msg) {
  reactToast.textContent = msg;
  reactToast.classList.add('show');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => reactToast.classList.remove('show'), 2300);
}

function copyRoomInviteLink(roomNum) {
  const base = window.location.href.split('?')[0];
  const url = `${base}?room=${roomNum}`;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(() => {
      showToast(`🔗 Đã copy link Phòng ${roomNum}! Gửi bạn ngay!`);
      audio.playReact();
    }).catch(() => {
      window.prompt(`Copy link mời bạn vào Phòng ${roomNum}:`, url);
    });
  } else {
    window.prompt(`Copy link mời bạn vào Phòng ${roomNum}:`, url);
  }
}

function formatCapturedList(list) {
  if (!list || list.length === 0) return 'Chưa ăn quân nào';
  const order = { R: 1, C: 2, H: 3, E: 4, A: 5, P: 6 };
  const revealed = list.map(p => XiangqiEngine.revealPiece(p));
  const sorted = revealed.sort((a, b) => (order[a[1]] || 9) - (order[b[1]] || 9));
  return sorted.map(p => {
    const meta = PIECE_META[p[1]];
    return p[0] === 'r' ? meta.hanR : meta.hanB;
  }).join(' ');
}

function syncPremoveUI() {
  if (btnLocalPremove) {
    const showLocalBtn = state.mode === 'local' && !state.gameOver && !state.setupMode;
    btnLocalPremove.classList.toggle('hidden', !showLocalBtn);
    btnLocalPremove.classList.toggle('armed', state.localPremoveArmed);
    const waitingSide = state.turn === 'R' ? 'Phe Đen' : 'Phe Đỏ';
    btnLocalPremove.textContent = state.localPremoveArmed
      ? `✅ Đang chọn nước trước cho ${waitingSide}...`
      : `⚡ Đặt trước cho ${waitingSide} (Q)`;
  }

  if (premoveStatus) {
    if (state.premoveQueue.length === 0) {
      premoveStatus.textContent = 'Chưa đặt trước nước nào';
    } else {
      const list = state.premoveQueue.map((pm, idx) => `${idx + 1}. ${pm.label}`).join(' → ');
      premoveStatus.textContent = `⚡ Đã đặt (${state.premoveQueue.length}/3): ${list}`;
    }
  }
  if (btnClearPremove) {
    btnClearPremove.classList.toggle('hidden', state.premoveQueue.length === 0);
  }
}

function syncPlayersHUD() {
  if (state.mode === 'p2p') {
    nameRed.textContent = state.myRole === 'R' ? `${state.myName} (Bạn)` : state.oppName;
    nameBlack.textContent = state.myRole === 'B' ? `${state.myName} (Bạn)` : state.oppName;
  } else if (state.mode === 'bot') {
    const lvl = AI_LEVELS[state.aiDiff] || AI_LEVELS.medium;
    nameRed.textContent = `${state.myName} (Bạn)`;
    nameBlack.textContent = `🤖 ${lvl.label}`;
  } else {
    nameRed.textContent = 'Phe Đỏ (Đi trước)';
    nameBlack.textContent = 'Phe Đen (Đi sau)';
  }

  scoreRed.textContent = state.scores.R;
  scoreBlack.textContent = state.scores.B;

  const redCapTxt = formatCapturedList(state.capturedByRed);
  const blkCapTxt = formatCapturedList(state.capturedByBlack);
  if (capRed.textContent !== redCapTxt) capRed.textContent = redCapTxt;
  if (capBlack.textContent !== blkCapTxt) capBlack.textContent = blkCapTxt;

  cardRed.classList.toggle('active-turn', !state.gameOver && !state.setupMode && state.turn === 'R');
  cardBlack.classList.toggle('active-turn', !state.gameOver && !state.setupMode && state.turn === 'B');
  cardRed.classList.toggle('in-check', !state.gameOver && !state.setupMode && state.inCheckSide === 'R');
  cardBlack.classList.toggle('in-check', !state.gameOver && !state.setupMode && state.inCheckSide === 'B');

  const canPause = state.mode !== 'p2p' && state.clock.config.mode !== 'unlimited' && !state.gameOver && !state.setupMode;
  if (btnPauseClock) {
    btnPauseClock.classList.toggle('hidden', !canPause);
    btnPauseClock.classList.toggle('paused', state.clock.paused);
    btnPauseClock.textContent = state.clock.paused ? '▶️' : '⏸️';
    btnPauseClock.title = state.clock.paused ? 'Tiếp tục đồng hồ (P)' : 'Tạm dừng đồng hồ (P)';
  }

  const isWaitingOut = Boolean(state.undoPending && state.undoPending.dir === 'out');
  const isIncoming = Boolean(state.undoPending && state.undoPending.dir !== 'out');
  const p2pNotReady = state.mode === 'p2p' && !state.connected;
  btnUndo.disabled = state.gameOver || state.setupMode || state.history.length === 0 || state.botThinking || p2pNotReady || isIncoming;
  btnUndo.classList.toggle('pending', isWaitingOut);
  if (btnUndoTxt) btnUndoTxt.textContent = isWaitingOut ? 'Hủy xin' : 'Đi lại';
  btnUndo.title = isWaitingOut ? 'Bấm để hủy yêu cầu xin đi lại' : 'Xin đi lại nước vừa rồi (Z)';

  syncPremoveUI();
  updateClockDOM(true);

  turnStatus.classList.remove('my-turn', 'waiting', 'danger');
  if (state.setupMode) {
    turnStatus.textContent = '🛠️ ĐANG XẾP THẾ CỜ';
    turnStatus.classList.add('waiting');
    return;
  }
  if (state.gameOver) {
    if (!state.winner) turnStatus.textContent = '🤝 HÒA CỜ!';
    else turnStatus.textContent = state.winner === 'R' ? '🏆 PHE ĐỎ THẮNG!' : '🏆 PHE ĐEN THẮNG!';
    return;
  }
  if (state.clock.paused) {
    turnStatus.textContent = '⏸️ ĐÃ TẠM DỪNG GIỜ';
    turnStatus.classList.add('waiting');
    return;
  }
  if (state.awaitingPunch) {
    const waiter = state.clockSide === 'R' ? 'PHE ĐỎ' : 'PHE ĐEN';
    const canIPunch = state.mode === 'p2p'
      ? state.clockSide === state.myRole
      : (state.mode === 'bot' ? state.clockSide === 'R' : true);
    turnStatus.textContent = canIPunch
      ? `✋ ${waiter}: BẤM ĐỒNG HỒ (SPACE) ĐỂ ĐỔI LƯỢT!`
      : `⏳ CHỜ ${waiter} BẤM ĐỒNG HỒ...`;
    turnStatus.classList.add(canIPunch ? 'danger' : 'waiting');
    return;
  }

  const checkTag = state.inCheckSide ? ' • 🔥 CHIẾU!' : '';
  if (state.inCheckSide) turnStatus.classList.add('danger');

  if (state.mode === 'p2p') {
    if (!state.connected) {
      turnStatus.textContent = 'ĐANG CHỜ ĐỐI THỦ...';
      turnStatus.classList.add('waiting');
    } else if (state.turn === state.myRole) {
      turnStatus.textContent = '⚡ LƯỢT CỦA BẠN!' + checkTag;
      if (!state.inCheckSide) turnStatus.classList.add('my-turn');
    } else {
      turnStatus.textContent = '⏳ ĐỐI THỦ ĐANG TÍNH...' + checkTag;
      if (!state.inCheckSide) turnStatus.classList.add('waiting');
    }
  } else if (state.mode === 'bot') {
    turnStatus.textContent = state.turn === 'R'
      ? ('⚡ LƯỢT CỦA BẠN!' + checkTag)
      : ('🤖 MÁY ĐANG TÍNH...' + checkTag);
    if (!state.inCheckSide) turnStatus.classList.add(state.turn === 'R' ? 'my-turn' : 'waiting');
  } else {
    turnStatus.textContent = (state.turn === 'R' ? 'LƯỢT PHE ĐỎ' : 'LƯỢT PHE ĐEN') + checkTag;
    if (!state.inCheckSide) turnStatus.classList.add('my-turn');
  }
}
