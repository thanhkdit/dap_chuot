'use strict';

/* =======================================================================
   2-4 PLAYER HOST-AUTHORITATIVE PEERJS P2P + FIRST-COME AVATAR LOCKING + CHAT
   ======================================================================= */
function cleanupP2P() {
  const net = state.net;
  net.guestConns.forEach(entry => {
    try { if (entry && entry.conn) entry.conn.close(); } catch (e) {}
  });
  net.guestConns.clear();
  try { if (net.hostConn) net.hostConn.close(); } catch (e) {}
  try { if (net.peer) net.peer.destroy(); } catch (e) {}
  net.hostConn = null;
  net.peer = null;
  net.connected = false;
  net.isHost = false;
  net.mySeat = 0;
}

function broadcastFromHost(msg, excludePeerId = null) {
  if (!state.net.isHost) return;
  state.net.guestConns.forEach((entry, pid) => {
    if (excludePeerId && pid === excludePeerId) return;
    if (entry && entry.conn && entry.conn.open) {
      try { entry.conn.send(msg); } catch (e) {}
    }
  });
}

function sendToHost(msg) {
  if (state.net.isHost) return;
  if (state.net.hostConn && state.net.hostConn.open) {
    try { state.net.hostConn.send(msg); } catch (e) {}
  }
}

function serializeSeats() {
  return state.seats.map(s => ({
    id: s.id,
    name: s.name,
    type: s.type,
    connected: s.connected,
    isHost: s.isHost,
    avatarId: s.avatarId,
    picked: s.picked
  }));
}

function broadcastSetupState() {
  if (!state.net.isHost) return;
  broadcastFromHost({
    type: 'setupState',
    seats: serializeSeats(),
    fillBots: state.fillBotsInP2P,
    wins: state.wins
  });
}

function joinOnlineRoom(roomNum) {
  savePlayerName();
  audio.unlock();
  audio.playPick();
  cleanupP2P();

  if (typeof window.Peer !== 'function') {
    showToast('⚠️ Không tải được PeerJS (đang offline). Hãy chơi Chung Máy hoặc Đấu Máy!');
    return;
  }

  const roomObj = DEFAULT_ROOMS.find(r => r.id === roomNum) || DEFAULT_ROOMS[0];
  state.mode = 'p2p';
  state.roomNum = roomNum;
  state.wins = [0, 0, 0, 0];
  state.matchStarted = false;
  state.seats = makeEmptySeats();
  state.activeSeats = [0, 1, 2, 3];
  state.horses = LudoEngine.createHorses([0, 1, 2, 3]);

  enterPlayScreen(`PHÒNG ${roomNum} • P2P`, roomObj.name);
  overlaySetup.classList.remove('hidden');
  setupBanner.textContent = `🔄 ĐANG KẾT NỐI PHÒNG ${roomNum}...`;
  setupTitle.textContent = roomObj.name.toUpperCase();
  setupSub.textContent = 'Đang kiểm tra xem phòng đã có chủ phòng chưa...';

  const hostPeerId = getRoomPeerId(roomNum);
  const peer = new window.Peer(hostPeerId, { debug: 0 });
  state.net.peer = peer;

  // Case 1: Claim Host (Seat 0 - Red)
  peer.on('open', () => {
    if (state.net.peer !== peer) return;
    state.net.isHost = true;
    state.net.connected = true;
    state.net.mySeat = 0;

    state.seats[0] = {
      id: 0,
      name: state.myName,
      type: 'human',
      connected: true,
      isHost: true,
      peerId: hostPeerId,
      avatarId: null,
      picked: false
    };

    renderSetupOverlay();
    syncHUD();
    appendRoomChat({ isSys: true, text: `🟢 Bạn là Chủ Phòng ${roomNum} (Đỏ)! Mời tối đa 3 bạn nữa vào cùng đua.` });
  });

  peer.on('connection', (incoming) => {
    if (state.net.peer !== peer) return;
    handleHostIncomingGuest(incoming);
  });

  peer.on('error', (err) => {
    if (state.net.peer !== peer) return;
    if (err && err.type === 'unavailable-id') {
      try { peer.destroy(); } catch (e) {}
      connectAsGuest(roomNum, hostPeerId);
    } else {
      setupBanner.textContent = '⚠️ LỖI KẾT NỐI P2P';
      setupTitle.textContent = 'KHÔNG KẾT NỐI ĐƯỢC MẠNG P2P';
      setupSub.textContent = 'Hãy thử lại hoặc chơi chế độ Chung Máy / Đấu Máy nhé!';
    }
  });
}

function handleHostIncomingGuest(conn) {
  conn.on('open', () => {
    if (state.matchStarted) {
      conn.send({ type: 'rejected', reason: 'Phòng này đang trong trận rồi! Hãy chọn phòng khác nhé.' });
      setTimeout(() => { try { conn.close(); } catch (e) {} }, 250);
      return;
    }

    // Find first empty seat (1, 2, 3)
    const openSeat = state.seats.find(s => s.id > 0 && s.type === 'empty');
    if (!openSeat) {
      conn.send({ type: 'rejected', reason: 'Phòng đã đủ tối đa 4/4 người chơi!' });
      setTimeout(() => { try { conn.close(); } catch (e) {} }, 250);
      return;
    }

    const seatId = openSeat.id;
    state.net.guestConns.set(conn.peer, { conn, seat: seatId });
    state.seats[seatId] = {
      id: seatId,
      name: `Người chơi ${seatId + 1}`,
      type: 'human',
      connected: true,
      isHost: false,
      peerId: conn.peer,
      avatarId: null,
      picked: false
    };

    conn.send({
      type: 'assigned',
      seat: seatId,
      seats: serializeSeats(),
      fillBots: state.fillBotsInP2P,
      wins: state.wins
    });
    broadcastSetupState();
    renderSetupOverlay();
    syncHUD();
    audio.playJoin();
  });

  conn.on('data', (msg) => {
    if (!msg || typeof msg !== 'object') return;
    const entry = state.net.guestConns.get(conn.peer);
    if (!entry) return;
    const seatId = entry.seat;

    if (msg.type === 'hello') {
      state.seats[seatId].name = String(msg.name || `Người chơi ${seatId + 1}`).trim().slice(0, 16) || `Người ${seatId + 1}`;
      broadcastSetupState();
      renderSetupOverlay();
      syncHUD();
      const pm = PLAYERS_META[seatId];
      showToast(`🎉 ${state.seats[seatId].name} (${pm.emoji} ${pm.name}) đã vào phòng!`);
      appendRoomChat({ isSys: true, text: `🟢 ${state.seats[seatId].name} (${pm.emoji} ${pm.name}) đã vào phòng!` });
      return;
    }

    if (msg.type === 'claimAvatar') {
      // STRICT FIRST-COME, FIRST-SERVED AUTHORITATIVE LOCK ON HOST!
      const ok = applyAvatarClaimAuthoritative(seatId, msg.avatarId || null);
      if (!ok) {
        try { conn.send({ type: 'claimDenied', avatarId: msg.avatarId }); } catch (e) {}
      } else {
        broadcastSetupState();
        renderSetupOverlay();
        syncHUD();
      }
      return;
    }

    if (msg.type === 'shakeStart') {
      if (state.matchStarted && state.turnSeat === seatId && state.phase === 'roll') {
        const remoteShake = LudoDice3D.createLiveShakeSession(seatId);
        remoteShake.isLocal = false;
        state.diceAnim = null;
        state.handShake = remoteShake;
        broadcastFromHost({ type: 'shakeStart', seat: seatId }, conn.peer);
      }
      return;
    }

    if (msg.type === 'reqRoll') {
      if (state.matchStarted && state.turnSeat === seatId && state.phase === 'roll') {
        const tp = msg.throwParams && typeof msg.throwParams === 'object' ? msg.throwParams : null;
        hostPerformDiceRoll(tp);
      }
      return;
    }

    if (msg.type === 'reqMove') {
      if (state.matchStarted && state.turnSeat === seatId && state.phase === 'choose') {
        const mv = state.legalMoves.find(m => m.h === msg.horseIdx);
        if (mv) hostExecuteHorseMove(mv);
      }
      return;
    }

    if (msg.type === 'react') {
      const pm = PLAYERS_META[seatId];
      audio.playReact();
      showToast(`${state.seats[seatId].name}: ${msg.text}`);
      handleIncomingChat({ sender: `${state.seats[seatId].name} (${pm.name})`, seat: seatId, text: msg.text }, false, true);
      broadcastFromHost({ type: 'react', seat: seatId, name: state.seats[seatId].name, text: msg.text }, conn.peer);
      return;
    }

    if (msg.type === 'chat') {
      handleIncomingChat(msg, false, false);
      broadcastFromHost(msg, conn.peer);
    }
  });

  conn.on('close', () => {
    const entry = state.net.guestConns.get(conn.peer);
    if (!entry) return;
    const seatId = entry.seat;
    const leftName = state.seats[seatId].name;
    state.net.guestConns.delete(conn.peer);

    if (!state.matchStarted) {
      state.seats[seatId] = {
        id: seatId,
        name: PLAYERS_META[seatId].name,
        type: 'empty',
        connected: false,
        isHost: false,
        peerId: null,
        avatarId: null,
        picked: false
      };
      broadcastSetupState();
      renderSetupOverlay();
    } else {
      // Mid-match disconnect -> Seamless Bot takeover so remaining players can finish!
      if (state.handShake && state.handShake.seatId === seatId && typeof cancelHandShake === 'function') {
        cancelHandShake();
      }
      state.seats[seatId].type = 'bot';
      state.seats[seatId].connected = false;
      state.seats[seatId].name = `${leftName} (Bot)`;
      broadcastFromHost({ type: 'seatBotTakeover', seat: seatId, name: state.seats[seatId].name });
      if (state.turnSeat === seatId && !state.gameOver) {
        if (state.phase === 'choose') {
          state.botTimer = setTimeout(() => {
            if (!state.matchStarted || state.gameOver || state.turnSeat !== seatId || state.phase !== 'choose') return;
            const best = LudoEngine.chooseAIMove(state.horses, state.activeSeats, seatId, state.diceValue);
            if (best) hostExecuteHorseMove(best);
            else advanceTurnAuthoritative(false);
          }, 420);
        } else {
          scheduleBotStep();
        }
      }
    }
    appendRoomChat({ isSys: true, text: `👋 ${leftName} đã rời phòng.` });
    syncHUD();
  });
}

function connectAsGuest(roomNum, hostPeerId) {
  const guestPeer = new window.Peer(undefined, { debug: 0 });
  state.net.peer = guestPeer;
  state.net.isHost = false;

  guestPeer.on('open', () => {
    if (state.net.peer !== guestPeer) return;
    setupBanner.textContent = `⚡ ĐANG VÀO PHÒNG ${roomNum}...`;
    setupTitle.textContent = 'ĐÃ THẤY CHỦ PHÒNG!';
    setupSub.textContent = 'Đang bắt tay kết nối trực tiếp P2P...';
    const conn = guestPeer.connect(hostPeerId, { reliable: true });
    state.net.hostConn = conn;

    conn.on('open', () => {
      if (state.net.hostConn !== conn) return;
      state.net.connected = true;
      conn.send({ type: 'hello', name: state.myName });
      audio.playJoin();
    });

    conn.on('data', (msg) => {
      if (!msg || typeof msg !== 'object') return;

      if (msg.type === 'rejected') {
        setupBanner.textContent = `🚫 KHÔNG VÀO ĐƯỢC PHÒNG ${roomNum}`;
        setupTitle.textContent = 'PHÒNG ĐÃ ĐẦY HOẶC ĐANG ĐUA!';
        setupSub.textContent = msg.reason || 'Hãy quay lại chọn phòng khác nhé!';
        cleanupP2P();
        return;
      }

      if (msg.type === 'assigned') {
        state.net.mySeat = msg.seat;
        applyRemoteSeats(msg.seats);
        state.fillBotsInP2P = Boolean(msg.fillBots);
        if (Array.isArray(msg.wins)) state.wins = msg.wins.slice();
        renderSetupOverlay();
        syncHUD();
        const pm = PLAYERS_META[msg.seat];
        appendRoomChat({ isSys: true, text: `🟢 Bạn đã vào ghế ${pm.emoji} ${pm.name}! Chọn avatar ngay nhé.` });
        return;
      }

      if (msg.type === 'setupState') {
        applyRemoteSeats(msg.seats);
        state.fillBotsInP2P = Boolean(msg.fillBots);
        if (Array.isArray(msg.wins)) state.wins = msg.wins.slice();
        renderSetupOverlay();
        syncHUD();
        return;
      }

      if (msg.type === 'claimDenied') {
        audio.playBlocked();
        showToast('⚡ Chậm tay 1 nhịp! Ảnh đó vừa có người chọn trước rồi!');
        return;
      }

      if (msg.type === 'matchStart') {
        applyRemoteSeats(msg.seats);
        state.activeSeats = msg.activeSeats.slice();
        if (Array.isArray(msg.wins)) state.wins = msg.wins.slice();
        beginMatchLocalState(msg.turnOrderIdx || 0);
        return;
      }

      if (msg.type === 'shakeStart') {
        if (state.matchStarted && state.phase === 'roll' && typeof msg.seat === 'number' && msg.seat !== state.net.mySeat) {
          const remoteShake = LudoDice3D.createLiveShakeSession(msg.seat);
          remoteShake.isLocal = false;
          state.diceAnim = null;
          state.handShake = remoteShake;
        }
        return;
      }

      if (msg.type === 'diceRoll') {
        playDiceRollVisual(msg.seat, msg.value, msg.legalMoves, msg.noMove, msg.throwParams || null);
        return;
      }

      if (msg.type === 'horseMove') {
        animateAndCommitMove(msg.move, msg.nextTurnOrderIdx, msg.bonusRoll, msg.winnerSeat);
        return;
      }

      if (msg.type === 'nextTurn') {
        state.turnOrderIdx = msg.turnOrderIdx;
        state.turnSeat = state.activeSeats[state.turnOrderIdx];
        state.phase = 'roll';
        state.legalMoves = [];
        state.hoverMove = null;
        syncHUD();
        return;
      }

      if (msg.type === 'seatBotTakeover') {
        if (state.seats[msg.seat]) {
          state.seats[msg.seat].type = 'bot';
          state.seats[msg.seat].name = msg.name;
          syncHUD();
        }
        return;
      }

      if (msg.type === 'returnSetup') {
        clearTimeout(state.botTimer);
        clearTimeout(state.rollTimer);
        if (typeof cancelHandShake === 'function') cancelHandShake();
        applyRemoteSeats(msg.seats);
        state.matchStarted = false;
        state.gameOver = false;
        state.diceAnim = null;
        state.animHop = null;
        state.animKick = null;
        overlayResult.classList.add('hidden');
        overlaySetup.classList.remove('hidden');
        renderSetupOverlay();
        syncHUD();
        return;
      }

      if (msg.type === 'react') {
        const pm = PLAYERS_META[msg.seat] || PLAYERS_META[0];
        audio.playReact();
        showToast(`${msg.name}: ${msg.text}`);
        handleIncomingChat({ sender: `${msg.name} (${pm.name})`, seat: msg.seat, text: msg.text }, false, true);
        return;
      }

      if (msg.type === 'chat') {
        handleIncomingChat(msg, false, false);
      }
    });

    conn.on('close', () => {
      if (state.net.hostConn !== conn) return;
      state.net.connected = false;
      state.matchStarted = false;
      overlayResult.classList.add('hidden');
      overlaySetup.classList.remove('hidden');
      setupBanner.textContent = '🔌 CHỦ PHÒNG ĐÃ THOÁT';
      setupTitle.textContent = 'MẤT KẾT NỐI PHÒNG';
      setupSub.textContent = 'Chủ phòng vừa rời đi. Hãy quay lại Sảnh chọn phòng khác nhé!';
    });
  });

  guestPeer.on('error', () => {
    if (state.net.peer !== guestPeer) return;
    setupBanner.textContent = '⚠️ KHÔNG VÀO ĐƯỢC PHÒNG';
    setupTitle.textContent = 'CHỦ PHÒNG VỪA RỜI ĐI';
    setupSub.textContent = `Hãy quay lại sảnh và vào lại Phòng ${roomNum} để làm chủ phòng nhé!`;
  });
}

function applyRemoteSeats(remoteSeats) {
  if (!Array.isArray(remoteSeats)) return;
  for (let i = 0; i < 4; i++) {
    const r = remoteSeats[i];
    if (!r) continue;
    state.seats[i] = { ...state.seats[i], ...r };
  }
  LudoPieces.clearCache();
}

/* =======================================================================
   REAL-TIME ROOM CHAT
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
  if (welcomeText) appendRoomChat({ isSys: true, text: welcomeText });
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

    const pm = PLAYERS_META[opts.seat] || PLAYERS_META[0];
    const senderEl = document.createElement('span');
    senderEl.className = 'chat-sender';
    senderEl.style.color = pm.dark;
    senderEl.textContent = opts.sender || 'Kỵ sĩ';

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
  while (chatMessages.children.length > 80) chatMessages.removeChild(chatMessages.firstChild);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function handleIncomingChat(msg, isMe, skipToast) {
  const txt = String(msg.text || '').trim().slice(0, 140);
  if (!txt) return;
  appendRoomChat({
    sender: msg.sender || 'Kỵ sĩ',
    seat: typeof msg.seat === 'number' ? msg.seat : 0,
    text: txt,
    isMe: !!isMe
  });
  if (!isMe && !skipToast) {
    audio.playReact();
    if (!state.chatOpen) {
      state.chatUnread++;
      updateChatBadge();
      showToast(`💬 ${msg.sender || 'Bạn'}: ${txt}`);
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
  const seat = state.mode === 'p2p' ? state.net.mySeat : state.turnSeat;
  const pm = PLAYERS_META[seat] || PLAYERS_META[0];
  const senderLabel = `${state.myName} (${pm.name})`;
  const payload = { type: 'chat', sender: senderLabel, seat, text: txt };

  handleIncomingChat(payload, true, true);

  if (state.mode === 'p2p') {
    if (state.net.isHost) broadcastFromHost(payload);
    else sendToHost(payload);
  }
}
