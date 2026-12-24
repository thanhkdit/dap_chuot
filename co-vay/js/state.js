'use strict';

/* =======================================================================
   CỜ VÂY XÓM TRỌ — DOM REFERENCES, STATE & LOBBY HELPERS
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
const sizePreviewRow = document.getElementById('sizePreviewRow');
const skinPreviewRow = document.getElementById('skinPreviewRow');
const diffGroup = document.getElementById('diffGroup');

const cardBlack = document.getElementById('cardBlack');
const cardWhite = document.getElementById('cardWhite');
const nameBlack = document.getElementById('nameBlack');
const nameWhite = document.getElementById('nameWhite');
const scoreBlack = document.getElementById('scoreBlack');
const scoreWhite = document.getElementById('scoreWhite');
const capBlack = document.getElementById('capBlack');
const capWhite = document.getElementById('capWhite');
const modeBadgeLbl = document.getElementById('modeBadgeLbl');
const turnStatus = document.getElementById('turnStatus');
const btnPass = document.getElementById('btnPass');
const btnTerritory = document.getElementById('btnTerritory');
const btnUndo = document.getElementById('btnUndo');
const btnResign = document.getElementById('btnResign');
const btnRematch = document.getElementById('btnRematch');

const boardStage = document.getElementById('boardStage');
const canvasWrap = document.getElementById('canvasWrap');
const boardCanvas = document.getElementById('boardCanvas');
const ctx = boardCanvas.getContext('2d');
const stageSkinList = document.getElementById('stageSkinList');
const stageSizeList = document.getElementById('stageSizeList');
const reactToast = document.getElementById('reactToast');
const reactRow = document.getElementById('reactRow');
const footerHint = document.getElementById('footerHint');

const overlayWait = document.getElementById('overlayWait');
const waitBanner = document.getElementById('waitBanner');
const waitTitle = document.getElementById('waitTitle');
const waitSub = document.getElementById('waitSub');

const overlayResult = document.getElementById('overlayResult');
const resBanner = document.getElementById('resBanner');
const resTitle = document.getElementById('resTitle');
const resSub = document.getElementById('resSub');
const scoreBreakdown = document.getElementById('scoreBreakdown');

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
  myName: 'Kỳ Sĩ Xóm',
  oppName: 'Đối thủ',
  myRole: 'B',   // 'B' (Host - Đen đi trước chuẩn Cờ Vây) | 'W' (Guest - Trắng có Komi)
  skin: 'gem',   // 'gem' | 'xomtro' | 'kaya'
  aiDiff: 'medium',
  boardSize: 19,  // 19 (Chuẩn Quốc Tế) | 13 | 9

  board: GoEngine.createBoard(19),
  turn: 'B',
  gameOver: false,
  winner: null,
  endReason: null,       // 'score' | 'resign'
  finalScore: null,
  koIndex: -1,
  consecutivePasses: 0,
  capturedByBlack: 0,
  capturedByWhite: 0,
  moveCount: 0,
  lastMove: null,        // { r, c, side, pass }
  lastMoveTime: 0,
  history: [],           // stack for undo
  hashHistory: new Set(),
  atariMap: null,
  territoryMap: null,
  showTerritory: false,
  scores: { B: 0, W: 0 },

  // Effects & Input
  hoverCell: null,
  bursts: [],
  particles: [],
  botThinking: false,
  botTimer: null,

  // Canvas metrics
  viewW: 600,
  viewH: 600,
  dpr: 1,
  boardX: 40,
  boardY: 40,
  cell: 48,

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
    const savedName = localStorage.getItem(CVAY_NAME_KEY);
    if (savedName && savedName.trim()) state.myName = savedName.trim().slice(0, 16);
    else state.myName = 'Kỳ Sĩ #' + (100 + Math.floor(Math.random() * 899));

    const savedSkin = localStorage.getItem(CVAY_SKIN_KEY);
    if (savedSkin && SKINS.some(s => s.id === savedSkin)) state.skin = savedSkin;

    const savedDiff = localStorage.getItem(CVAY_DIFF_KEY);
    if (savedDiff && AI_LEVELS[savedDiff]) state.aiDiff = savedDiff;

    const savedSize = parseInt(localStorage.getItem(CVAY_SIZE_KEY) || '19', 10);
    if (BOARD_SIZES.some(b => b.size === savedSize)) state.boardSize = savedSize;
  } catch (e) {
    state.myName = 'Kỳ Sĩ Xóm';
  }
  playerNameInput.value = state.myName;
}

function savePlayerName() {
  const val = (playerNameInput.value || '').trim().slice(0, 16);
  state.myName = val || 'Kỳ Sĩ Xóm';
  try { localStorage.setItem(CVAY_NAME_KEY, state.myName); } catch (e) {}
}

function setSkin(skinId) {
  if (!SKINS.some(s => s.id === skinId)) return;
  state.skin = skinId;
  GoPieces.clearCache();
  try { localStorage.setItem(CVAY_SKIN_KEY, skinId); } catch (e) {}
  syncSkinUI();
}

function cycleSkin() {
  const idx = SKINS.findIndex(s => s.id === state.skin);
  const next = SKINS[(idx + 1) % SKINS.length];
  setSkin(next.id);
}

function setBoardSize(size) {
  if (!BOARD_SIZES.some(b => b.size === size)) return;
  state.boardSize = size;
  try { localStorage.setItem(CVAY_SIZE_KEY, String(size)); } catch (e) {}
  syncSizeUI();
}

function setAIDiff(diffKey) {
  if (!AI_LEVELS[diffKey]) return;
  state.aiDiff = diffKey;
  try { localStorage.setItem(CVAY_DIFF_KEY, diffKey); } catch (e) {}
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

function syncSizeUI() {
  if (sizePreviewRow) {
    sizePreviewRow.querySelectorAll('.size-pill').forEach(btn => {
      btn.classList.toggle('active', parseInt(btn.dataset.size, 10) === state.boardSize);
    });
  }
  if (stageSizeList) {
    stageSizeList.querySelectorAll('.std-size-btn').forEach(btn => {
      btn.classList.toggle('active', parseInt(btn.dataset.size, 10) === state.boardSize);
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

function syncPlayersHUD() {
  const bCfg = getBoardConfig(state.boardSize);
  const liveScore = GoEngine.scoreBoard(state.board, state.boardSize, bCfg.komi);
  state.territoryMap = liveScore.territoryMap;

  if (state.mode === 'p2p') {
    nameBlack.textContent = state.myRole === 'B' ? `${state.myName} (Bạn)` : state.oppName;
    nameWhite.textContent = state.myRole === 'W' ? `${state.myName} (Bạn)` : state.oppName;
  } else if (state.mode === 'bot') {
    const lvl = AI_LEVELS[state.aiDiff] || AI_LEVELS.medium;
    nameBlack.textContent = `${state.myName} (Bạn)`;
    nameWhite.textContent = `🤖 ${lvl.label}`;
  } else {
    nameBlack.textContent = 'Quân Đen (Đi trước)';
    nameWhite.textContent = 'Quân Trắng (+Komi)';
  }

  scoreBlack.textContent = state.scores.B;
  scoreWhite.textContent = state.scores.W;

  const bInfo = `Bốc: ${state.capturedByBlack} • Đất+Quân: ${liveScore.blackTotal}`;
  const wInfo = `Bốc: ${state.capturedByWhite} • Điểm: ${liveScore.whiteTotal.toFixed(1)} (+${bCfg.komi})`;
  if (capBlack.textContent !== bInfo) capBlack.textContent = bInfo;
  if (capWhite.textContent !== wInfo) capWhite.textContent = wInfo;

  cardBlack.classList.toggle('active-turn', !state.gameOver && state.turn === 'B');
  cardWhite.classList.toggle('active-turn', !state.gameOver && state.turn === 'W');

  const canAct = canLocalMoveNow();
  btnPass.disabled = !canAct;
  btnResign.disabled = state.gameOver || (state.mode === 'p2p' && !state.connected);
  btnUndo.disabled = state.mode === 'p2p' || state.history.length === 0 || state.botThinking;
  btnTerritory.classList.toggle('active', state.showTerritory);

  turnStatus.classList.remove('my-turn', 'waiting', 'danger');
  if (state.gameOver) {
    turnStatus.textContent = state.winner === 'B' ? '🏆 QUÂN ĐEN THẮNG!' : '🏆 QUÂN TRẮNG THẮNG!';
    return;
  }

  const passTag = state.consecutivePasses === 1 ? ' • ⏭️ ĐÃ BỎ 1 LƯỢT' : '';

  if (state.mode === 'p2p') {
    if (!state.connected) {
      turnStatus.textContent = 'ĐANG CHỜ ĐỐI THỦ...';
      turnStatus.classList.add('waiting');
    } else if (state.turn === state.myRole) {
      turnStatus.textContent = '⚡ LƯỢT CỦA BẠN!' + passTag;
      turnStatus.classList.add('my-turn');
    } else {
      turnStatus.textContent = '⏳ ĐỐI THỦ ĐANG NGHĨ...' + passTag;
      turnStatus.classList.add('waiting');
    }
  } else if (state.mode === 'bot') {
    turnStatus.textContent = state.turn === 'B'
      ? ('⚡ LƯỢT CỦA BẠN!' + passTag)
      : ('🤖 MÁY ĐANG TÍNH...' + passTag);
    turnStatus.classList.add(state.turn === 'B' ? 'my-turn' : 'waiting');
  } else {
    turnStatus.textContent = (state.turn === 'B' ? 'LƯỢT QUÂN ĐEN' : 'LƯỢT QUÂN TRẮNG') + passTag;
    turnStatus.classList.add('my-turn');
  }
}
