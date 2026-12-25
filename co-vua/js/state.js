'use strict';

/* =======================================================================
   CỜ VUA XÓM TRỌ — DOM REFERENCES, STATE & LOBBY / CLOCK / DOCK HELPERS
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

const cardWhite = document.getElementById('cardWhite');
const cardBlack = document.getElementById('cardBlack');
const nameWhite = document.getElementById('nameWhite');
const nameBlack = document.getElementById('nameBlack');
const scoreWhite = document.getElementById('scoreWhite');
const scoreBlack = document.getElementById('scoreBlack');
const capWhite = document.getElementById('capWhite');
const capBlack = document.getElementById('capBlack');
const clockBoxWhite = document.getElementById('clockBoxWhite');
const clockBoxBlack = document.getElementById('clockBoxBlack');
const clockWhite = document.getElementById('clockWhite');
const clockBlack = document.getElementById('clockBlack');
const clockSubWhite = document.getElementById('clockSubWhite');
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
const setupActionBar = document.getElementById('setupActionBar');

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
const chkCWK = document.getElementById('chkCWK');
const chkCWQ = document.getElementById('chkCWQ');
const chkCBK = document.getElementById('chkCBK');
const chkCBQ = document.getElementById('chkCBQ');
const btnSetupStd = document.getElementById('btnSetupStd');
const btnSetupClear = document.getElementById('btnSetupClear');
const setupFenInput = document.getElementById('setupFenInput');
const btnLoadFen = document.getElementById('btnLoadFen');
const btnCopyFen = document.getElementById('btnCopyFen');
const setupValidMsg = document.getElementById('setupValidMsg');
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

const overlayPromo = document.getElementById('overlayPromo');
const promoChoices = document.getElementById('promoChoices');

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
  myName: 'Kiện Tướng Xóm',
  oppName: 'Đối thủ',
  myRole: 'W',   // 'W' (Host - Trắng đi trước) | 'B' (Guest - Đen)
  skin: 'cyber', // 'cyber' | 'xomtro' | 'crystal'
  aiDiff: 'medium',
  flipped: false,

  pos: ChessEngine.createInitialPosition(),
  turn: 'W',
  gameOver: false,
  winner: null,
  endReason: null,
  inCheckSide: null,
  selected: null,        // { r, c }
  legalMoves: [],        // legal moves for selected square
  pendingPromo: null,    // { fr, fc, tr, tc, side }
  lastMove: null,
  history: [],
  undoPending: null,
  posCounts: new Map(),
  halfMoveClock: 0,
  moveCount: 0,
  capturedByWhite: [],
  capturedByBlack: [],
  scores: { W: 0, B: 0 },

  // Multi-Mode Clock & Physical Rocker Switch
  clock: ChessClock.createClock(ChessClock.loadConfig()),
  clockSide: 'W',        // Which side's clock is currently ticking
  manualClock: true,     // True = real-life rule: must punch switch/Space after moving before opp can move
  awaitingPunch: false,  // True = move made in manualClock mode, waiting for mover to punch!
  lastClockDom: { wTxt: '', wSub: '', wCls: '', bTxt: '', bSub: '', bCls: '', topTxt: '', topSub: '', botTxt: '', botSub: '', vKey: '' },

  // Tactical Dock & Drawing / Annotations
  activeDockTab: 'draw',
  drawStore: ChessTools.createDrawStore(),
  drawTool: 'play',      // 'play' | 'arrow' | 'brush' | 'erase'
  drawColor: 'green',    // 'green' | 'red' | 'blue' | 'amber'
  pinDrawings: false,
  drawDraft: null,       // active right-drag arrow or brush stroke

  // Premove Queue + Drag-and-drop
  premoveEnabled: true,
  localPremoveArmed: false,
  premoveSel: null,      // { r, c }
  premoveTargets: [],
  premoveQueue: [],      // [{ fr, fc, tr, tc, promo, label }]
  drag: null,            // { fr, fc, piece, x, y, startX, startY, active, isPremove, pointerId }

  // Board Setup / Openings / Position Editor
  setupCat: 'all',
  setupMode: false,
  setupBackup: null,     // snapshot before entering custom editor
  setupBrush: 'wQ',      // 'wK'..'bP' | 'erase'
  setupTurn: 'W',

  // Animations & Comic FX
  animMove: null,
  bursts: [],
  particles: [],
  botThinking: false,
  cancelBotSearch: null,

  // Canvas layout metrics
  viewW: 600,
  viewH: 600,
  dpr: 1,
  boardX: 30,
  boardY: 30,
  sq: 64,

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
    const savedName = localStorage.getItem(CV_NAME_KEY);
    if (savedName && savedName.trim()) state.myName = savedName.trim().slice(0, 16);
    else state.myName = 'Kiện Tướng #' + (100 + Math.floor(Math.random() * 899));

    const savedSkin = localStorage.getItem(CV_SKIN_KEY);
    if (savedSkin && SKINS.some(s => s.id === savedSkin)) state.skin = savedSkin;

    const savedDiff = localStorage.getItem(CV_DIFF_KEY);
    if (savedDiff && AI_LEVELS[savedDiff]) state.aiDiff = savedDiff;
  } catch (e) {
    state.myName = 'Kiện Tướng Xóm';
  }
  playerNameInput.value = state.myName;
}

function savePlayerName() {
  const val = (playerNameInput.value || '').trim().slice(0, 16);
  state.myName = val || 'Kiện Tướng Xóm';
  try { localStorage.setItem(CV_NAME_KEY, state.myName); } catch (e) {}
}

function setSkin(skinId) {
  if (!SKINS.some(s => s.id === skinId)) return;
  state.skin = skinId;
  ChessPieces.clearCache();
  if (typeof invalidateBoardCache === 'function') invalidateBoardCache();
  try { localStorage.setItem(CV_SKIN_KEY, skinId); } catch (e) {}
  syncSkinUI();
  if (state.setupMode && typeof renderSetupPalette === 'function') renderSetupPalette();
}

function setAIDiff(diffKey) {
  if (!AI_LEVELS[diffKey]) return;
  state.aiDiff = diffKey;
  try { localStorage.setItem(CV_DIFF_KEY, diffKey); } catch (e) {}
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
  const lobbyIds = ['unlimited', 'bullet_1_0', 'blitz_3_2', 'blitz_5_3', 'rapid_10_5', 'bron_5_5', 'byo_5_3x30', 'hour_3', 'permove_30'];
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
  const summary = ChessClock.formatConfigSummary(cfg);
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
  const wDisp = ChessClock.getDisplay(state.clock, 'W', isLive && activeClkSide === 'W');
  const bDisp = ChessClock.getDisplay(state.clock, 'B', isLive && activeClkSide === 'B');

  const wCls = 'p-clock' +
    (isLive && activeClkSide === 'W' ? ' active' : '') +
    (wDisp.danger ? ' danger' : '') +
    (wDisp.inDelay ? ' in-delay' : '') +
    (wDisp.inByo ? ' in-byo' : '');
  const bCls = 'p-clock' +
    (isLive && activeClkSide === 'B' ? ' active' : '') +
    (bDisp.danger ? ' danger' : '') +
    (bDisp.inDelay ? ' in-delay' : '') +
    (bDisp.inByo ? ' in-byo' : '');

  const d = state.lastClockDom;
  if (force || d.wTxt !== wDisp.text) { clockWhite.textContent = wDisp.text; d.wTxt = wDisp.text; }
  if (force || d.wSub !== wDisp.sub) { clockSubWhite.textContent = wDisp.sub; d.wSub = wDisp.sub; }
  if (force || d.wCls !== wCls) { clockBoxWhite.className = wCls; d.wCls = wCls; }

  if (force || d.bTxt !== bDisp.text) { clockBlack.textContent = bDisp.text; d.bTxt = bDisp.text; }
  if (force || d.bSub !== bDisp.sub) { clockSubBlack.textContent = bDisp.sub; d.bSub = bDisp.sub; }
  if (force || d.bCls !== bCls) { clockBoxBlack.className = bCls; d.bCls = bCls; }

  // Desktop vertical clock column: Top/Bottom always match board orientation (flipped aware!)
  const topSide = state.flipped ? 'W' : 'B';
  const botSide = state.flipped ? 'B' : 'W';
  const topDisp = topSide === 'W' ? wDisp : bDisp;
  const botDisp = botSide === 'W' ? wDisp : bDisp;
  const topUp = activeClkSide === topSide;
  const botUp = !topUp;

  if (rockerTimeTop && (force || d.topTxt !== topDisp.text)) { rockerTimeTop.textContent = topDisp.text; d.topTxt = topDisp.text; }
  if (rockerSubTop && (force || d.topSub !== topDisp.sub)) { rockerSubTop.textContent = topDisp.sub; d.topSub = topDisp.sub; }
  if (rockerTimeBot && (force || d.botTxt !== botDisp.text)) { rockerTimeBot.textContent = botDisp.text; d.botTxt = botDisp.text; }
  if (rockerSubBot && (force || d.botSub !== botDisp.sub)) { rockerSubBot.textContent = botDisp.sub; d.botSub = botDisp.sub; }

  const vKey = `${topSide}|${topUp ? 1 : 0}|${topDisp.danger ? 1 : 0}|${botDisp.danger ? 1 : 0}|${state.awaitingPunch ? 1 : 0}`;
  if (force || d.vKey !== vKey) {
    d.vKey = vKey;
    const topLabel = topSide === 'W' ? '♔ TRẮNG' : '♚ ĐEN';
    const botLabel = botSide === 'W' ? '♔ TRẮNG' : '♚ ĐEN';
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
  const order = { Q: 1, R: 2, B: 3, N: 4, P: 5 };
  const sorted = list.slice().sort((a, b) => (order[a[1]] || 9) - (order[b[1]] || 9));
  return sorted.map(p => {
    const meta = PIECE_META[p[1]];
    return p[0] === 'w' ? meta.symW : meta.symB;
  }).join(' ');
}

function syncPremoveUI() {
  if (btnLocalPremove) {
    const showLocalBtn = state.mode === 'local' && !state.gameOver && !state.setupMode;
    btnLocalPremove.classList.toggle('hidden', !showLocalBtn);
    btnLocalPremove.classList.toggle('armed', state.localPremoveArmed);
    const waitingSide = state.turn === 'W' ? 'Phe Đen' : 'Phe Trắng';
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
    nameWhite.textContent = state.myRole === 'W' ? `${state.myName} (Bạn)` : state.oppName;
    nameBlack.textContent = state.myRole === 'B' ? `${state.myName} (Bạn)` : state.oppName;
  } else if (state.mode === 'bot') {
    const lvl = AI_LEVELS[state.aiDiff] || AI_LEVELS.medium;
    nameWhite.textContent = `${state.myName} (Bạn)`;
    nameBlack.textContent = `🤖 ${lvl.label}`;
  } else {
    nameWhite.textContent = 'Phe Trắng (Đi trước)';
    nameBlack.textContent = 'Phe Đen (Đi sau)';
  }

  scoreWhite.textContent = state.scores.W;
  scoreBlack.textContent = state.scores.B;

  const wCapTxt = formatCapturedList(state.capturedByWhite);
  const bCapTxt = formatCapturedList(state.capturedByBlack);
  if (capWhite.textContent !== wCapTxt) capWhite.textContent = wCapTxt;
  if (capBlack.textContent !== bCapTxt) capBlack.textContent = bCapTxt;

  cardWhite.classList.toggle('active-turn', !state.gameOver && !state.setupMode && state.turn === 'W');
  cardBlack.classList.toggle('active-turn', !state.gameOver && !state.setupMode && state.turn === 'B');
  cardWhite.classList.toggle('in-check', !state.gameOver && !state.setupMode && state.inCheckSide === 'W');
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
  btnUndo.disabled = state.gameOver || state.setupMode || state.history.length === 0 || state.botThinking || Boolean(state.pendingPromo) || p2pNotReady || isIncoming;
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
    else turnStatus.textContent = state.winner === 'W' ? '🏆 PHE TRẮNG THẮNG!' : '🏆 PHE ĐEN THẮNG!';
    return;
  }
  if (state.clock.paused) {
    turnStatus.textContent = '⏸️ ĐÃ TẠM DỪNG GIỜ';
    turnStatus.classList.add('waiting');
    return;
  }
  if (state.awaitingPunch) {
    const waiter = state.clockSide === 'W' ? 'PHE TRẮNG' : 'PHE ĐEN';
    const canIPunch = state.mode === 'p2p'
      ? state.clockSide === state.myRole
      : (state.mode === 'bot' ? state.clockSide === 'W' : true);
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
    turnStatus.textContent = state.turn === 'W'
      ? ('⚡ LƯỢT CỦA BẠN!' + checkTag)
      : ('🤖 MÁY ĐANG TÍNH...' + checkTag);
    if (!state.inCheckSide) turnStatus.classList.add(state.turn === 'W' ? 'my-turn' : 'waiting');
  } else {
    turnStatus.textContent = (state.turn === 'W' ? 'LƯỢT PHE TRẮNG' : 'LƯỢT PHE ĐEN') + checkTag;
    if (!state.inCheckSide) turnStatus.classList.add('my-turn');
  }
}
