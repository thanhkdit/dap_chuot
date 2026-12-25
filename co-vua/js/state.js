'use strict';

/* =======================================================================
   CỜ VUA XÓM TRỌ — DOM REFERENCES, STATE & LOBBY HELPERS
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
const diffGroup = document.getElementById('diffGroup');

const cardWhite = document.getElementById('cardWhite');
const cardBlack = document.getElementById('cardBlack');
const nameWhite = document.getElementById('nameWhite');
const nameBlack = document.getElementById('nameBlack');
const scoreWhite = document.getElementById('scoreWhite');
const scoreBlack = document.getElementById('scoreBlack');
const capWhite = document.getElementById('capWhite');
const capBlack = document.getElementById('capBlack');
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
const stageSkinList = document.getElementById('stageSkinList');
const reactToast = document.getElementById('reactToast');
const reactRow = document.getElementById('reactRow');
const footerHint = document.getElementById('footerHint');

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

  // Animations & Comic FX
  animMove: null,
  bursts: [],
  particles: [],
  botThinking: false,
  botTimer: null,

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
  try { localStorage.setItem(CV_SKIN_KEY, skinId); } catch (e) {}
  syncSkinUI();
}

function cycleSkin() {
  const idx = SKINS.findIndex(s => s.id === state.skin);
  const next = SKINS[(idx + 1) % SKINS.length];
  setSkin(next.id);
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
    stageSkinList.querySelectorAll('.std-btn').forEach(btn => {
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

  cardWhite.classList.toggle('active-turn', !state.gameOver && state.turn === 'W');
  cardBlack.classList.toggle('active-turn', !state.gameOver && state.turn === 'B');
  cardWhite.classList.toggle('in-check', !state.gameOver && state.inCheckSide === 'W');
  cardBlack.classList.toggle('in-check', !state.gameOver && state.inCheckSide === 'B');

  const isWaitingOut = Boolean(state.undoPending && state.undoPending.dir === 'out');
  const isIncoming = Boolean(state.undoPending && state.undoPending.dir !== 'out');
  const p2pNotReady = state.mode === 'p2p' && !state.connected;
  btnUndo.disabled = state.gameOver || state.history.length === 0 || state.botThinking || Boolean(state.pendingPromo) || p2pNotReady || isIncoming;
  btnUndo.classList.toggle('pending', isWaitingOut);
  if (btnUndoTxt) btnUndoTxt.textContent = isWaitingOut ? 'Hủy xin' : 'Đi lại';
  btnUndo.title = isWaitingOut ? 'Bấm để hủy yêu cầu xin đi lại' : 'Xin đi lại nước vừa rồi (Z)';

  turnStatus.classList.remove('my-turn', 'waiting', 'danger');
  if (state.gameOver) {
    if (!state.winner) turnStatus.textContent = '🤝 HÒA CỜ!';
    else turnStatus.textContent = state.winner === 'W' ? '🏆 PHE TRẮNG THẮNG!' : '🏆 PHE ĐEN THẮNG!';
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
