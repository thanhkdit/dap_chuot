'use strict';

/* =======================================================================
   PEERJS P2P 5-ROOM ONLINE + REAL-TIME ROOM CHAT FOR CỜ VUA
   ======================================================================= */
function cleanupP2P() {
  try { if (state.conn) state.conn.close(); } catch (e) {}
  try { if (state.peer) state.peer.destroy(); } catch (e) {}
  state.conn = null;
  state.peer = null;
  state.connected = false;
}

function joinOnlineRoom(roomNum) {
  savePlayerName();
  audio.unlock();
  audio.playMove();
  cleanupP2P();

  if (typeof window.Peer !== 'function') {
    showToast('⚠️ Không tải được PeerJS (đang offline). Hãy chơi Chung Máy hoặc Đấu Máy!');
    return;
  }

  const roomObj = DEFAULT_ROOMS.find(r => r.id === roomNum) || DEFAULT_ROOMS[0];
  state.mode = 'p2p';
  state.roomNum = roomNum;
  state.scores = { W: 0, B: 0 };
  state.connected = false;
  state.flipped = false;

  enterPlayScreen(`PHÒNG ${roomNum}`, `${roomObj.icon} PHÒNG ${roomNum} • ONLINE P2P`);
  resetMatchState('W');

  waitBanner.textContent = `🔄 ĐANG KẾT NỐI PHÒNG ${roomNum}...`;
  waitTitle.textContent = roomObj.name.toUpperCase();
  waitSub.innerHTML = 'Đang kiểm tra xem phòng đã có chủ phòng chưa...';
  overlayWait.classList.remove('hidden');

  const hostPeerId = getRoomPeerId(roomNum);
  const peer = new window.Peer(hostPeerId, { debug: 0 });
  state.peer = peer;

  // Case 1: Host claims room (Phe Trắng - đi trước)
  peer.on('open', () => {
    if (state.peer !== peer) return;
    state.myRole = 'W';
    state.flipped = false;
    state.oppName = 'Đang chờ...';
    syncPlayersHUD();
    waitBanner.textContent = `⏳ PHÒNG ${roomNum} ĐANG CHỜ (1/2)`;
    waitTitle.textContent = 'BẠN LÀ CHỦ PHÒNG (PHE TRẮNG)';
    waitSub.innerHTML = `Bảo bạn bè bấm vào <b>Phòng ${roomNum}</b> hoặc bấm <b>Copy Link Mời</b> bên dưới để vào quyết chiến ngay!`;
    overlayWait.classList.remove('hidden');
  });

  peer.on('connection', (incoming) => {
    if (state.peer !== peer) return;
    if (state.conn && state.connected) {
      incoming.on('open', () => {
        incoming.send({ type: 'full' });
        setTimeout(() => incoming.close(), 250);
      });
      return;
    }
    bindDataChannel(incoming, true);
  });

  peer.on('error', (err) => {
    if (state.peer !== peer) return;
    if (err && err.type === 'unavailable-id') {
      try { peer.destroy(); } catch (e) {}
      connectAsGuest(roomNum, hostPeerId);
    } else {
      waitBanner.textContent = '⚠️ LỖI KẾT NỐI P2P';
      waitTitle.textContent = 'KHÔNG KẾT NỐI ĐƯỢC MẠNG P2P';
      waitSub.innerHTML = 'Mạng hiện tại có thể chặn WebRTC hoặc mất mạng. Hãy thử lại hoặc chơi <b>2 Người Chung Máy / Đấu Máy</b>!';
      overlayWait.classList.remove('hidden');
    }
  });
}

function connectAsGuest(roomNum, hostPeerId) {
  const guestPeer = new window.Peer(undefined, { debug: 0 });
  state.peer = guestPeer;
  state.myRole = 'B';
  state.flipped = true; // Guest sees their Black army at the bottom!

  guestPeer.on('open', () => {
    if (state.peer !== guestPeer) return;
    waitBanner.textContent = `⚡ ĐANG VÀO PHÒNG ${roomNum} (2/2)...`;
    waitTitle.textContent = 'ĐÃ THẤY CHỦ PHÒNG!';
    waitSub.innerHTML = 'Đang bắt tay kết nối trực tiếp P2P...';
    const conn = guestPeer.connect(hostPeerId, { reliable: true });
    bindDataChannel(conn, false);
  });

  guestPeer.on('error', () => {
    if (state.peer !== guestPeer) return;
    waitBanner.textContent = '⚠️ KHÔNG VÀO ĐƯỢC PHÒNG';
    waitTitle.textContent = 'CHỦ PHÒNG VỪA RỜI ĐI';
    waitSub.innerHTML = `Hãy bấm <b>Chọn phòng khác</b> rồi vào lại Phòng ${roomNum} để làm chủ phòng nhé!`;
    overlayWait.classList.remove('hidden');
  });
}

function bindDataChannel(conn, isHost) {
  state.conn = conn;

  conn.on('open', () => {
    if (state.conn !== conn) return;
    state.connected = true;
    overlayWait.classList.add('hidden');
    audio.playJoin();

    if (isHost) {
      resetMatchState('W');
      conn.send({
        type: 'welcome',
        hostName: state.myName,
        scores: state.scores,
        clockConfig: state.clock.config,
        fen: ChessSetups.positionToFEN(state.pos, state.turn, state.halfMoveClock, Math.floor(state.moveCount / 2) + 1)
      });
    } else {
      conn.send({ type: 'hello', guestName: state.myName });
    }
    syncPlayersHUD();
  });

  conn.on('data', (msg) => {
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'full') {
      state.connected = false;
      waitBanner.textContent = `🚫 PHÒNG ${state.roomNum} ĐÃ ĐỦ 2/2 NGƯỜI!`;
      waitTitle.textContent = 'PHÒNG NÀY ĐANG ĐẤU RỒI!';
      waitSub.innerHTML = 'Vui lòng quay lại Sảnh chọn một phòng trống khác trong 5 phòng nhé!';
      overlayWait.classList.remove('hidden');
      cleanupP2P();
      return;
    }
    if (msg.type === 'hello') {
      state.oppName = msg.guestName || 'Khách (Đen)';
      syncPlayersHUD();
      showToast(`🎉 ${state.oppName} đã vào phòng! Chiến thôi!`);
      appendRoomChat({ isSys: true, text: `🟢 ${state.oppName} (Phe Đen) đã vào phòng!` });
      return;
    }
    if (msg.type === 'welcome') {
      state.oppName = msg.hostName || 'Chủ phòng (Trắng)';
      state.scores = msg.scores || { W: 0, B: 0 };
      if (msg.clockConfig) applyClockConfig(msg.clockConfig, false);
      if (msg.fen) {
        applySetupFEN(msg.fen, { broadcast: false, silent: true });
      } else {
        resetMatchState('W');
      }
      syncPlayersHUD();
      showToast(`🎉 Đã ghép đôi với ${state.oppName}!`);
      appendRoomChat({ isSys: true, text: `🟢 Đã ghép đôi với ${state.oppName} (Phe Trắng)!` });
      return;
    }
    if (msg.type === 'move') {
      if (msg.clockSnap) ChessClock.applySnapshot(state.clock, msg.clockSnap);
      executeMove(msg.fr, msg.fc, msg.tr, msg.tc, msg.promo || null, false, Boolean(msg.awaitingPunch));
      return;
    }
    if (msg.type === 'clockPunch') {
      if (msg.clockSnap) ChessClock.applySnapshot(state.clock, msg.clockSnap);
      if (msg.side === 'W' || msg.side === 'B') {
        state.clockSide = ChessEngine.oppSide(msg.side);
        state.awaitingPunch = false;
        triggerRockerSlamFX(msg.side, true);
        syncPlayersHUD();
        tryConsumeQueuedPremove();
      }
      return;
    }
    if (msg.type === 'setupPosition') {
      if (msg.clockConfig) applyClockConfig(msg.clockConfig, false);
      if (msg.fen) {
        applySetupFEN(msg.fen, { broadcast: false, title: msg.title || 'Thế cờ tùy chỉnh' });
        appendRoomChat({ isSys: true, text: `♟️ ${state.oppName} đã triển khai: ${msg.title || 'Thế cờ tùy chỉnh'}!` });
      }
      return;
    }
    if (msg.type === 'clockSync') {
      if (msg.clockConfig) {
        applyClockConfig(msg.clockConfig, false);
        showToast(`⏱️ ${state.oppName} đã đổi đồng hồ: ${ChessClock.formatConfigSummary(state.clock.config)}`);
        appendRoomChat({ isSys: true, text: `⏱️ Đồng hồ đổi sang ${ChessClock.formatConfigSummary(state.clock.config)}!` });
      }
      return;
    }
    if (msg.type === 'timeout') {
      if (!state.gameOver && (msg.loser === 'W' || msg.loser === 'B')) {
        handleClockFlag(msg.loser, false);
      }
      return;
    }
    if (msg.type === 'undoReq') {
      handleIncomingUndoReq(msg);
      return;
    }
    if (msg.type === 'undoRes') {
      handleIncomingUndoRes(msg);
      return;
    }
    if (msg.type === 'undoCancel') {
      handleIncomingUndoCancel();
      return;
    }
    if (msg.type === 'rematch') {
      if (msg.clockConfig) applyClockConfig(msg.clockConfig, false);
      resetMatchState('W');
      overlayResult.classList.add('hidden');
      showToast('🔄 Đối thủ đã mở ván mới!');
      appendRoomChat({ isSys: true, text: `🔄 ${state.oppName} đã mở ván mới!` });
      audio.playJoin();
      return;
    }
    if (msg.type === 'react') {
      audio.playReact();
      showToast(`${state.oppName}: ${msg.text}`);
      const oppRole = state.myRole === 'W' ? 'B' : 'W';
      handleIncomingChat({
        sender: `${state.oppName} (${oppRole === 'W' ? 'Trắng' : 'Đen'})`,
        side: oppRole,
        text: msg.text
      }, false, true);
      return;
    }
    if (msg.type === 'chat') {
      handleIncomingChat(msg, false, false);
    }
  });

  conn.on('close', () => {
    if (state.conn !== conn) return;
    state.connected = false;
    state.conn = null;
    if (state.mode !== 'p2p') return;

    if (state.myRole === 'W') {
      state.undoPending = null;
      if (overlayUndo) overlayUndo.classList.add('hidden');
      appendRoomChat({ isSys: true, text: `👋 ${state.oppName} đã rời phòng.` });
      state.oppName = 'Đang chờ...';
      syncPlayersHUD();
      overlayResult.classList.add('hidden');
      overlayPromo.classList.add('hidden');
      waitBanner.textContent = `👋 ĐỐI THỦ ĐÃ RỜI PHÒNG (1/2)`;
      waitTitle.textContent = `PHÒNG ${state.roomNum} ĐANG CHỜ NGƯỜI MỚI`;
      waitSub.innerHTML = 'Đối thủ vừa thoát phòng. Bạn vẫn giữ phòng — chờ người khác vào hoặc gửi lại link mời nhé!';
      overlayWait.classList.remove('hidden');
    } else {
      state.undoPending = null;
      if (overlayUndo) overlayUndo.classList.add('hidden');
      appendRoomChat({ isSys: true, text: '🔌 Chủ phòng đã thoát.' });
      overlayResult.classList.add('hidden');
      overlayPromo.classList.add('hidden');
      waitBanner.textContent = '🔌 CHỦ PHÒNG ĐÃ THOÁT';
      waitTitle.textContent = 'MẤT KẾT NỐI PHÒNG';
      waitSub.innerHTML = 'Chủ phòng vừa rời đi. Hãy quay lại Sảnh để chọn phòng khác nhé!';
      overlayWait.classList.remove('hidden');
    }
  });
}

/* =======================================================================
   REAL-TIME ROOM CHAT HELPERS
   ======================================================================= */
function getClockHM() {
  const d = new Date();
  const h = d.getHours();
  const m = d.getMinutes();
  return `${h < 10 ? '0' : ''}${h}:${m < 10 ? '0' : ''}${m}`;
}

function updateChatBadge() {
  if (!chatBadge) return;
  if (state.chatUnread > 0 && !state.chatOpen) {
    chatBadge.textContent = state.chatUnread > 9 ? '9+' : String(state.chatUnread);
    chatBadge.classList.remove('hidden');
  } else {
    chatBadge.classList.add('hidden');
  }
}

function clearRoomChat(welcomeText) {
  state.chatUnread = 0;
  updateChatBadge();
  if (chatMessages) chatMessages.innerHTML = '';
  if (boardChatTop) boardChatTop.innerHTML = '';
  if (boardChatBot) boardChatBot.innerHTML = '';
  if (welcomeText) appendRoomChat({ isSys: true, text: welcomeText });
}

function showBoardChatBubble(sender, side, text) {
  const txt = String(text || '').trim().slice(0, 140);
  if (!txt || (side !== 'W' && side !== 'B')) return;
  const topSide = state.flipped ? 'W' : 'B';
  const slot = side === topSide ? boardChatTop : boardChatBot;
  if (!slot) return;

  const bubble = document.createElement('div');
  bubble.className = 'board-chat-bubble ' + (side === 'W' ? 'side-w' : 'side-b');

  const senderEl = document.createElement('span');
  senderEl.className = 'bcb-sender';
  senderEl.textContent = (side === 'W' ? '♔ ' : '♚ ') + (sender || (side === 'W' ? 'Phe Trắng' : 'Phe Đen'));

  const textEl = document.createElement('span');
  textEl.className = 'bcb-text';
  textEl.textContent = txt;

  bubble.appendChild(senderEl);
  bubble.appendChild(textEl);
  slot.appendChild(bubble);

  while (slot.children.length > 2) {
    slot.removeChild(slot.firstChild);
  }

  setTimeout(() => bubble.classList.add('leaving'), 4200);
  setTimeout(() => {
    if (bubble.parentNode === slot) slot.removeChild(bubble);
  }, 4600);
}

function appendRoomChat(opts) {
  if (!chatMessages) return;
  const el = document.createElement('div');
  if (opts.isSys) {
    el.className = 'chat-msg sys';
    el.textContent = opts.text;
  } else {
    el.className = 'chat-msg' + (opts.isMe ? ' me' : '');
    const head = document.createElement('div');
    head.className = 'chat-msg-head';

    const senderEl = document.createElement('span');
    senderEl.className = 'chat-sender';
    senderEl.style.color = opts.side === 'B' ? '#7c3aed' : '#0284c7';
    senderEl.textContent = opts.sender || 'Kiện tướng';

    const timeEl = document.createElement('span');
    timeEl.className = 'chat-time';
    timeEl.textContent = getClockHM();

    const bodyEl = document.createElement('div');
    bodyEl.className = 'chat-text';
    bodyEl.textContent = opts.text;

    head.appendChild(senderEl);
    head.appendChild(timeEl);
    el.appendChild(head);
    el.appendChild(bodyEl);
  }

  chatMessages.appendChild(el);
  while (chatMessages.children.length > 80) {
    chatMessages.removeChild(chatMessages.firstChild);
  }
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function handleIncomingChat(msg, isMe, skipToast) {
  const txt = String(msg.text || '').trim().slice(0, 140);
  if (!txt) return;
  const side = msg.side || (state.myRole === 'W' ? 'B' : 'W');
  const sender = msg.sender || state.oppName;
  appendRoomChat({
    sender,
    side,
    text: txt,
    isMe: !!isMe
  });
  showBoardChatBubble(sender, side, txt);
  if (!isMe && !skipToast) {
    audio.playReact();
    if (!state.chatOpen) {
      state.chatUnread++;
      updateChatBadge();
      showToast(`💬 ${sender}: ${txt}`);
    }
  } else if (!isMe && !state.chatOpen) {
    state.chatUnread++;
    updateChatBadge();
  }
}

function toggleRoomChat(forceState) {
  const next = typeof forceState === 'boolean' ? forceState : !state.chatOpen;
  state.chatOpen = next;
  if (chatPanel) chatPanel.classList.toggle('hidden', !next);
  if (btnChat) btnChat.classList.toggle('open', next);

  if (next) {
    state.chatUnread = 0;
    updateChatBadge();
    if (chatMessages) chatMessages.scrollTop = chatMessages.scrollHeight;
    if (chatInput) setTimeout(() => { try { chatInput.focus(); } catch (e) {} }, 20);
  } else if (chatInput) {
    try { chatInput.blur(); } catch (e) {}
  }
}

function sendRoomChat(rawText) {
  const now = performance.now();
  if (now - state.lastChatSentAt < 220) return;
  const txt = String(rawText || '').trim().slice(0, 140);
  if (!txt) return;
  state.lastChatSentAt = now;

  audio.unlock();
  const side = state.mode === 'p2p'
    ? state.myRole
    : (state.mode === 'bot' ? 'W' : (state.awaitingPunch ? state.clockSide : state.turn));
  const senderLabel = `${state.myName} (${side === 'W' ? 'Trắng' : 'Đen'})`;

  handleIncomingChat({ sender: senderLabel, side, text: txt }, true, true);

  if (state.mode === 'p2p' && state.conn && state.connected) {
    try {
      state.conn.send({ type: 'chat', sender: senderLabel, side, text: txt });
    } catch (e) {}
  } else if (state.mode === 'p2p' && !state.connected) {
    appendRoomChat({ isSys: true, text: '⏳ Đối thủ chưa vào phòng — tin nhắn chỉ hiện cục bộ.' });
  }
}
