'use strict';

/* =======================================================================
   3. 5 DEFAULT ROOMS DEFINITION & ZERO-SETUP P2P NAMESPACE (60x60 BOARD)
   ======================================================================= */
const BOARD_SIZE = 60;
const BOARD_CENTER = Math.floor(BOARD_SIZE / 2); // 30
const BASE_CELL = 36;
const WORLD_SIZE = BOARD_SIZE * BASE_CELL;
const MIN_ZOOM = 0.35;
const MAX_ZOOM = 2.4;
const DRAG_THRESHOLD = 6;
const NAME_STORAGE_KEY = 'caro_xom_tro_2000_name';

// Namespace room Peer IDs by hostname so GitHub Pages site has clean private rooms
const SITE_NS = ((window.location.hostname || 'local') + (window.location.pathname || ''))
  .toLowerCase()
  .replace(/[^a-z0-9]/g, '')
  .slice(0, 18) || 'local';

const DEFAULT_ROOMS = [
  { id: 1, icon: '☕', name: 'Phòng 1: Trà Đá Vỉa Hè',   sub: 'Khai cuộc nhẹ nhàng đầu ngõ' },
  { id: 2, icon: '🩴', name: 'Phòng 2: Tạp Hóa Bà Tư',   sub: 'Đánh thua trả tiền trà đá' },
  { id: 3, icon: '⚡', name: 'Phòng 3: Dưới Cột Điện',   sub: 'Nước cờ giật điện khét lẹt' },
  { id: 4, icon: '🐔', name: 'Phòng 4: Chuồng Gà Điên',  sub: 'Dành cho anh em thích khịa' },
  { id: 5, icon: '👑', name: 'Phòng 5: Cao Thủ Ao Làng', sub: 'Kỳ thủ 5 ô đỉnh cao hội tụ' }
];

function getRoomPeerId(roomNum) {
  return `kg2000caro-${SITE_NS}-phong${roomNum}`;
}

// DOM References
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
const lobbySkinRow = document.getElementById('lobbySkinRow');
const stageSkinBar = document.getElementById('stageSkinBar');

const cardX = document.getElementById('cardX');
const cardO = document.getElementById('cardO');
const badgeX = document.getElementById('badgeX');
const badgeO = document.getElementById('badgeO');
const nameX = document.getElementById('nameX');
const nameO = document.getElementById('nameO');
const scoreX = document.getElementById('scoreX');
const scoreO = document.getElementById('scoreO');
const modeBadgeLbl = document.getElementById('modeBadgeLbl');
const turnStatus = document.getElementById('turnStatus');
const btnUndo = document.getElementById('btnUndo');
const btnUndoTxt = document.getElementById('btnUndoTxt');
const btnRematch = document.getElementById('btnRematch');

const boardStage = document.getElementById('boardStage');
const caroCanvas = document.getElementById('caroCanvas');
const ctx = caroCanvas.getContext('2d');
const coordPill = document.getElementById('coordPill');
const zoomPctEl = document.getElementById('zoomPct');
const btnZoomIn = document.getElementById('btnZoomIn');
const btnZoomOut = document.getElementById('btnZoomOut');
const btnCenterBoard = document.getElementById('btnCenterBoard');
const reactToast = document.getElementById('reactToast');
const reactRow = document.getElementById('reactRow');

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
const btnSendChat = document.getElementById('btnSendChat');

const state = {
  mode: 'lobby', // 'lobby' | 'p2p' | 'local' | 'bot'
  roomNum: null,
  myName: 'Thanh Niên Xóm',
  oppName: 'Đối thủ',
  myRole: 'X',   // 'X' (Host) | 'O' (Guest)
  skin: 'classic', // 'classic' (X/O) | 'comedy' (Dép Vàng / Cục Shit)

  board: [],     // 60x60: '' | 'X' | 'O'
  occupied: [],  // list of {r, c} for fast AI candidate scan
  history: [],   // move stack for Undo: [{ r, c, side, prevLastMove, prevTurn }]
  undoPending: null, // null | { dir: 'out'|'in'|'local', steps, moveCount, requester }
  turn: 'X',
  gameOver: false,
  winner: null,
  winLine: [],
  winSet: new Set(),
  lastMove: null,
  lastMoveTime: 0,
  hoverCell: null,
  moveCount: 0,
  scores: { X: 0, O: 0 },

  // Viewport & Pan/Zoom Camera
  viewW: 600,
  viewH: 480,
  dpr: 1,
  camX: (BOARD_CENTER + 0.5) * BASE_CELL,
  camY: (BOARD_CENTER + 0.5) * BASE_CELL,
  zoom: 1.0,
  targetCamX: (BOARD_CENTER + 0.5) * BASE_CELL,
  targetCamY: (BOARD_CENTER + 0.5) * BASE_CELL,
  targetZoom: 1.0,
  camSmooth: false,

  // PeerJS P2P connection state
  peer: null,
  conn: null,
  connected: false,
  toastTimer: null,

  // Bot AI state ('local' = AI Xóm Trọ | 'gemini' = Kỳ Thủ Gemini qua Cloudflare Pages)
  botTier: 'local',
  botThinking: false,
  botTimer: null,
  botAbortCtrl: null,
  botRequestId: 0,
  geminiFallbackNotified: false,

  // Room chat state
  chatOpen: false,
  chatUnread: 0,
  lastChatSentAt: 0
};

/* =======================================================================
   4. LOBBY RENDERING & PLAYER NAME PERSISTENCE
   ======================================================================= */
function initPlayerName() {
  try {
    const saved = localStorage.getItem(NAME_STORAGE_KEY);
    if (saved && saved.trim()) state.myName = saved.trim().slice(0, 16);
    else state.myName = 'Xóm Trọ #' + (100 + Math.floor(Math.random() * 899));
  } catch (e) {
    state.myName = 'Thanh Niên Xóm';
  }
  playerNameInput.value = state.myName;
}

function savePlayerName() {
  const val = (playerNameInput.value || '').trim().slice(0, 16);
  state.myName = val || 'Thanh Niên Xóm';
  try { localStorage.setItem(NAME_STORAGE_KEY, state.myName); } catch (e) {}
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
  state.toastTimer = setTimeout(() => reactToast.classList.remove('show'), 2200);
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
