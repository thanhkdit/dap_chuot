'use strict';

/* =======================================================================
   CỜ CÁ NGỰA XÓM TRỌ — DOM REFERENCES, STATE & AVATAR DRAFT UI HELPERS
   ======================================================================= */
const roomPill = document.getElementById('roomPill');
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
const playerCountGroup = document.getElementById('playerCountGroup');

const hudSeatsGrid = document.getElementById('hudSeatsGrid');
const btnRematch = document.getElementById('btnRematch');

const boardStage = document.getElementById('boardStage');
const canvasWrap = document.getElementById('canvasWrap');
const boardCanvas = document.getElementById('boardCanvas');
const ctx = boardCanvas.getContext('2d');
const reactToast = document.getElementById('reactToast');
const reactRow = document.getElementById('reactRow');

const stageSkinList = document.getElementById('stageSkinList');
const diceCube = document.getElementById('diceCube');
const diceNumberLbl = document.getElementById('diceNumberLbl');
const turnPrompt = document.getElementById('turnPrompt');
const btnRollDice = document.getElementById('btnRollDice');

const btnChat = document.getElementById('btnChat');
const chatBadge = document.getElementById('chatBadge');
const chatPanel = document.getElementById('chatPanel');
const chatTitle = document.getElementById('chatTitle');
const btnCloseChat = document.getElementById('btnCloseChat');
const chatMessages = document.getElementById('chatMessages');
const chatQuickBar = document.getElementById('chatQuickBar');
const chatForm = document.getElementById('chatForm');
const chatInput = document.getElementById('chatInput');

// Pre-Game Setup / First-Come Avatar Draft Overlay
const overlaySetup = document.getElementById('overlaySetup');
const setupBanner = document.getElementById('setupBanner');
const setupTitle = document.getElementById('setupTitle');
const setupSub = document.getElementById('setupSub');
const setupSeatsRow = document.getElementById('setupSeatsRow');
const avatarGrid = document.getElementById('avatarGrid');
const btnPickNormal = document.getElementById('btnPickNormal');
const btnAllNormal = document.getElementById('btnAllNormal');
const btnStartMatch = document.getElementById('btnStartMatch');
const btnSetupCopy = document.getElementById('btnSetupCopy');
const btnSetupBack = document.getElementById('btnSetupBack');
const fillBotsWrap = document.getElementById('fillBotsWrap');
const chkFillBots = document.getElementById('chkFillBots');

// Result Overlay
const overlayResult = document.getElementById('overlayResult');
const resBanner = document.getElementById('resBanner');
const resTitle = document.getElementById('resTitle');
const resSub = document.getElementById('resSub');

const state = {
  mode: 'lobby',      // 'lobby' | 'p2p' | 'local' | 'bot'
  roomNum: null,
  myName: 'Kỵ Sĩ Xóm',
  skin: 'classic',    // 'classic' | 'royal' | 'xomtro'
  playerCount: 4,     // 2 | 3 | 4 for Local & Bot modes

  // Seat configuration (4 seats: 0=Red, 1=Green, 2=Yellow, 3=Blue)
  // Each seat: { id, name, type: 'human'|'bot'|'empty', connected, isHost, peerId, avatarId: string|null, picked: boolean }
  seats: [],
  activeSeats: [0, 1, 2, 3],
  localPickIdx: 0,    // Index into activeSeats currently picking in Local 2-4P mode
  matchStarted: false,
  fillBotsInP2P: true,

  // Active Match State
  horses: LudoEngine.createHorses([0, 1, 2, 3]),
  turnOrderIdx: 0,    // Index into activeSeats
  turnSeat: 0,        // Seat ID (0..3)
  phase: 'roll',      // 'roll' | 'rolling' | 'choose' | 'moving' | 'over'
  diceValue: 6,
  bonusChain: 0,      // Max 3 consecutive bonus rolls on 1/6
  legalMoves: [],
  hoverMove: null,
  gameOver: false,
  winnerSeat: null,
  wins: [0, 0, 0, 0],

  // Animations & FX
  animHop: null,
  animKick: null,
  bursts: [],
  particles: [],
  botTimer: null,
  rollTimer: null,

  // Canvas metrics
  viewW: 600,
  viewH: 600,
  dpr: 1,
  boardX: 20,
  boardY: 20,
  cell: 36,

  // PeerJS P2P (2-4 Players Star Topology: Host = Seat 0, Guests = Seats 1..3)
  net: {
    peer: null,
    isHost: false,
    mySeat: 0,
    hostConn: null,
    guestConns: new Map(), // peerId -> { conn, seat }
    connected: false
  },

  // Toast & Room Chat
  toastTimer: null,
  chatOpen: false,
  chatUnread: 0,
  lastChatSentAt: 0
};

function makeEmptySeats() {
  return PLAYERS_META.map(pm => ({
    id: pm.id,
    name: pm.name,
    type: 'empty',
    connected: false,
    isHost: false,
    peerId: null,
    avatarId: null,
    picked: false
  }));
}

function getActiveSeatsForCount(count) {
  if (count === 2) return [0, 2];       // Opposite corners (Red vs Yellow) for fair 2P spacing!
  if (count === 3) return [0, 1, 2];    // Red, Green, Yellow
  return [0, 1, 2, 3];                  // All 4!
}

function initPrefs() {
  try {
    const savedName = localStorage.getItem(CCN_NAME_KEY);
    if (savedName && savedName.trim()) state.myName = savedName.trim().slice(0, 16);
    else state.myName = 'Kỵ Sĩ #' + (100 + Math.floor(Math.random() * 899));

    const savedSkin = localStorage.getItem(CCN_SKIN_KEY);
    if (savedSkin && SKINS.some(s => s.id === savedSkin)) state.skin = savedSkin;
  } catch (e) {
    state.myName = 'Kỵ Sĩ Xóm';
  }
  playerNameInput.value = state.myName;
}

function savePlayerName() {
  const val = (playerNameInput.value || '').trim().slice(0, 16);
  state.myName = val || 'Kỵ Sĩ Xóm';
  try { localStorage.setItem(CCN_NAME_KEY, state.myName); } catch (e) {}
}

function setSkin(skinId) {
  if (!SKINS.some(s => s.id === skinId)) return;
  state.skin = skinId;
  LudoPieces.clearCache();
  try { localStorage.setItem(CCN_SKIN_KEY, skinId); } catch (e) {}
  syncSkinUI();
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

function syncPlayerCountUI() {
  if (!playerCountGroup) return;
  playerCountGroup.querySelectorAll('.cnt-pill').forEach(btn => {
    btn.classList.toggle('active', parseInt(btn.dataset.count, 10) === state.playerCount);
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
    p2pStatusBadge.textContent = '⚠️ Offline — Chơi Chung Máy hoặc Đấu Máy';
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
      showToast(`🔗 Đã copy link Phòng ${roomNum}! Mời tối đa 4 bạn vào đua!`);
      audio.playReact();
    }).catch(() => {
      window.prompt(`Copy link mời bạn vào Phòng ${roomNum}:`, url);
    });
  } else {
    window.prompt(`Copy link mời bạn vào Phòng ${roomNum}:`, url);
  }
}

/* =======================================================================
   DICE FACE RENDERING (CRISP PIP DOTS 1..6)
   ======================================================================= */
const DICE_PIPS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8]
};

function renderDiceFace(val, rolling = false) {
  const pips = DICE_PIPS[val] || DICE_PIPS[6];
  const isRedPip = val === 1 || val === 6;
  let html = '';
  for (let i = 0; i < 9; i++) {
    const on = pips.includes(i);
    html += `<span class="pip${on ? ' on' : ''}${on && isRedPip ? ' hot' : ''}"></span>`;
  }
  diceCube.innerHTML = html;
  diceCube.classList.toggle('rolling', rolling);
  diceCube.classList.toggle('hot-roll', !rolling && (val === 1 || val === 6));
  diceNumberLbl.textContent = rolling ? 'Đang lắc...' : (val === 1 || val === 6 ? `Số ${val} • Xuất quân / Thêm lượt!` : `Xúc xắc: ${val} nút`);
}

/* =======================================================================
   FIRST-COME, FIRST-SERVED AVATAR DRAFT UI RENDERING
   ======================================================================= */
function getCurrentPickingSeatId() {
  if (state.mode === 'p2p') return state.net.mySeat;
  if (state.mode === 'bot') return 0; // Human is always Seat 0
  if (state.mode === 'local') {
    const idx = Math.min(state.localPickIdx, state.activeSeats.length - 1);
    return state.activeSeats[Math.max(0, idx)];
  }
  return 0;
}

function findAvatarOwnerSeat(avatarId) {
  if (!avatarId) return -1;
  for (let i = 0; i < state.seats.length; i++) {
    const s = state.seats[i];
    if (s && s.type !== 'empty' && s.avatarId === avatarId) return s.id;
  }
  return -1;
}

function renderSetupOverlay() {
  if (overlaySetup.classList.contains('hidden')) return;
  const pickSeat = getCurrentPickingSeatId();
  const pickMeta = PLAYERS_META[pickSeat] || PLAYERS_META[0];

  if (state.mode === 'p2p') {
    const humans = state.seats.filter(s => s.type === 'human' && s.connected).length;
    setupBanner.textContent = `🌐 PHÒNG ${state.roomNum} • ${humans}/4 NGƯỜI ONLINE`;
    setupTitle.textContent = 'CHỌN AVATAR QUÂN CỜ — AI CHỌN TRƯỚC ĐƯỢC TRƯỚC!';
    setupSub.innerHTML = state.net.isHost
      ? `Bạn là <b>Chủ phòng (${pickMeta.emoji} ${pickMeta.name})</b>. Chọn ngay 1 ảnh avatar bên dưới hoặc dùng <b>Quân Bình Thường</b> — đủ người thì bấm <b>Bắt Đầu Đua</b>!`
      : `Bạn là <b>${pickMeta.emoji} ${pickMeta.name}</b>. Hãy chọn nhanh ảnh avatar mình thích (ảnh người khác chọn rồi sẽ bị khóa), rồi chờ Chủ phòng bắt đầu!`;

    btnSetupCopy.style.display = 'inline-flex';
    fillBotsWrap.style.display = state.net.isHost ? 'inline-flex' : 'none';
    chkFillBots.checked = state.fillBotsInP2P;
    btnAllNormal.style.display = state.net.isHost ? 'inline-flex' : 'none';
    btnStartMatch.style.display = state.net.isHost ? 'inline-flex' : 'none';
    btnStartMatch.disabled = !state.net.isHost || (!state.fillBotsInP2P && humans < 2);
  } else if (state.mode === 'local') {
    setupBanner.textContent = `👥 CHƠI CHUNG MÁY • ${state.playerCount} NGƯỜI`;
    setupTitle.textContent = `LƯỢT CHỌN: ${pickMeta.emoji} ${state.seats[pickSeat].name.toUpperCase()}`;
    setupSub.innerHTML = 'Bấm vào ảnh để khóa avatar cho quân cờ của mình (<b>ai chọn trước được trước!</b>), hoặc bấm <b>Quân Thường / Bàn Bình Thường</b> để vào chơi ngay!';
    btnSetupCopy.style.display = 'none';
    fillBotsWrap.style.display = 'none';
    btnAllNormal.style.display = 'inline-flex';
    btnStartMatch.style.display = 'inline-flex';
    btnStartMatch.disabled = false;
  } else {
    setupBanner.textContent = `🤖 ĐẤU VỚI MÁY • 1 NGƯỜI VS ${state.playerCount - 1} BOT`;
    setupTitle.textContent = 'CHỌN AVATAR QUÂN ĐỎ CỦA BẠN!';
    setupSub.innerHTML = 'Chọn 1 ảnh từ thư mục <b>images/</b> làm quân cờ của bạn (Bot sẽ tự nhận ảnh còn lại), hoặc bấm <b>Bàn Cờ Bình Thường</b> để chơi quân ngựa truyền thống!';
    btnSetupCopy.style.display = 'none';
    fillBotsWrap.style.display = 'none';
    btnAllNormal.style.display = 'inline-flex';
    btnStartMatch.style.display = 'inline-flex';
    btnStartMatch.disabled = false;
  }

  // Render Player Seats Strip
  const displaySeats = state.mode === 'p2p' ? [0, 1, 2, 3] : state.activeSeats;
  setupSeatsRow.innerHTML = displaySeats.map(seatId => {
    const pm = PLAYERS_META[seatId];
    const s = state.seats[seatId];
    const isPicking = seatId === pickSeat && (state.mode !== 'p2p' || state.net.connected || state.net.isHost);
    const av = s.avatarId ? AvatarCatalog.getById(s.avatarId) : null;
    const isEmpty = s.type === 'empty';
    const thumbHtml = av
      ? `<img src="${av.url}" alt="${av.label}" class="ss-thumb">`
      : `<div class="ss-thumb-ico" style="background:${pm.color}">${isEmpty ? '➕' : '🐎'}</div>`;
    const statusTxt = isEmpty
      ? (state.mode === 'p2p' && state.fillBotsInP2P ? '🤖 Sẽ điền Bot' : 'Đang chờ...')
      : (av ? `🖼️ ${av.label}` : (s.picked ? '🐎 Quân thường' : '⏳ Chưa chọn'));

    return `
      <div class="setup-seat${isPicking ? ' picking' : ''}${isEmpty ? ' empty' : ''}" data-select-seat="${seatId}" style="--seat-clr:${pm.color}">
        ${thumbHtml}
        <div class="ss-meta">
          <div class="ss-name">${pm.emoji} ${escapeHtml(s.name)}</div>
          <div class="ss-sub">${statusTxt}</div>
        </div>
      </div>
    `;
  }).join('');

  // Render Avatar Grid from ../images/ with First-Come Locking!
  const list = AvatarCatalog.getList();
  avatarGrid.innerHTML = list.map(av => {
    const ownerSeat = findAvatarOwnerSeat(av.id);
    const isMine = ownerSeat === pickSeat;
    const isTakenOther = ownerSeat !== -1 && ownerSeat !== pickSeat;
    const ownerMeta = ownerSeat !== -1 ? PLAYERS_META[ownerSeat] : null;
    const ownerName = ownerSeat !== -1 ? state.seats[ownerSeat].name : '';

    return `
      <button
        type="button"
        class="av-card${isMine ? ' mine' : ''}${isTakenOther ? ' taken' : ''}"
        data-avatar-id="${av.id}"
        title="${isTakenOther ? `Đã bị ${ownerName} chọn trước!` : `Chọn ${av.label}`}"
      >
        <img src="${av.url}" alt="${av.label}" loading="lazy">
        <span class="av-lbl">${av.label}</span>
        ${ownerMeta ? `<span class="av-owner" style="background:${ownerMeta.color}">${isMine ? '✓ Bạn' : `${ownerMeta.emoji} ${escapeHtml(ownerName.slice(0, 8))}`}</span>` : ''}
      </button>
    `;
  }).join('');
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function syncHUD() {
  hudSeatsGrid.innerHTML = state.activeSeats.map(seatId => {
    const pm = PLAYERS_META[seatId];
    const s = state.seats[seatId];
    const av = s && s.avatarId ? AvatarCatalog.getById(s.avatarId) : null;
    const isTurn = !state.gameOver && state.matchStarted && state.turnSeat === seatId;
    const homeCount = LudoEngine.countFinishedHorses(state.horses, seatId);
    const iconHtml = av
      ? `<img src="${av.url}" alt="" class="hud-av-img" style="border-color:${pm.color}">`
      : `<div class="hud-av-dot" style="background:${pm.color}">🐎</div>`;

    return `
      <div class="hud-seat-card${isTurn ? ' active-turn' : ''}" style="--seat-clr:${pm.color}">
        ${iconHtml}
        <div class="hsc-info">
          <div class="hsc-name">${pm.emoji} ${escapeHtml(s ? s.name : pm.name)}</div>
          <div class="hsc-sub">Chuồng đích: ${homeCount}/4 ★</div>
        </div>
        <div class="hsc-wins">${state.wins[seatId]}</div>
      </div>
    `;
  }).join('');

  // Update Roll Dice button & prompt inside right dock
  const curSeat = state.seats[state.turnSeat];
  const curMeta = PLAYERS_META[state.turnSeat] || PLAYERS_META[0];
  const canRoll = canHumanRollNow();
  btnRollDice.disabled = !canRoll;

  if (!state.matchStarted) {
    turnPrompt.textContent = 'Đang chọn Avatar...';
  } else if (state.gameOver) {
    const wm = PLAYERS_META[state.winnerSeat] || PLAYERS_META[0];
    turnPrompt.textContent = `🏆 ${wm.emoji} ${state.seats[state.winnerSeat].name} VÔ ĐỊCH!`;
  } else if (state.phase === 'rolling') {
    turnPrompt.textContent = `🎲 ${curMeta.emoji} ${curSeat.name} đang lắc...`;
  } else if (state.phase === 'choose') {
    turnPrompt.textContent = canHumanSelectHorseNow()
      ? `⚡ Bấm ngựa phát sáng để đi ${state.diceValue} ô!`
      : `⏳ ${curMeta.emoji} ${curSeat.name} đang chọn ngựa...`;
  } else if (state.phase === 'moving') {
    turnPrompt.textContent = `🐎 ${curMeta.emoji} ${curSeat.name} đang chạy...`;
  } else {
    turnPrompt.textContent = canRoll
      ? `⚡ Lượt ${curMeta.emoji} ${curSeat.name} — Bấm Tung!`
      : `⏳ Lượt ${curMeta.emoji} ${curSeat.name}...`;
  }
}
