'use strict';

/* =======================================================================
   5. ZERO-SETUP PEERJS P2P AUTO-HOST / AUTO-JOIN FOR THE 5 DEFAULT ROOMS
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
  audio.playPlace('X');
  cleanupP2P();

  if (typeof window.Peer !== 'function') {
    showToast('⚠️ Không tải được PeerJS (đang offline). Hãy thử chơi Chung Máy hoặc Đấu Máy!');
    return;
  }

  const roomObj = DEFAULT_ROOMS.find(r => r.id === roomNum) || DEFAULT_ROOMS[0];
  state.mode = 'p2p';
  state.roomNum = roomNum;
  state.scores = { X: 0, O: 0 };
  state.connected = false;

  enterPlayScreen(`PHÒNG ${roomNum}`, `${roomObj.icon} PHÒNG ${roomNum} • ONLINE P2P`);
  resetBoardState('X');

  waitBanner.textContent = `🔄 ĐANG KẾT NỐI PHÒNG ${roomNum}...`;
  waitTitle.textContent = roomObj.name.toUpperCase();
  waitSub.innerHTML = 'Đang kiểm tra xem phòng đã có chủ phòng chưa...';
  overlayWait.classList.remove('hidden');

  const hostPeerId = getRoomPeerId(roomNum);
  const peer = new window.Peer(hostPeerId, { debug: 0 });
  state.peer = peer;

  // Case 1: Nobody in room yet -> We claim Host ID (Quân X)!
  peer.on('open', () => {
    if (state.peer !== peer) return;
    state.myRole = 'X';
    state.oppName = 'Đang chờ...';
    syncPlayersHUD();
    waitBanner.textContent = `⏳ PHÒNG ${roomNum} ĐANG CHỜ (1/2)`;
    waitTitle.textContent = 'BẠN LÀ CHỦ PHÒNG (QUÂN X)';
    waitSub.innerHTML = `Bảo bạn bè bấm vào <b>Phòng ${roomNum}</b> hoặc bấm nút <b>Copy Link Mời</b> bên dưới để vào chơi ngay!`;
    overlayWait.classList.remove('hidden');
  });

  // Host receives incoming Guest connection!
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
      // Case 2: Room ALREADY has a Host -> Connect as Guest (Quân O)!
      try { peer.destroy(); } catch (e) {}
      connectAsGuest(roomNum, hostPeerId);
    } else {
      waitBanner.textContent = '⚠️ LỖI KẾT NỐI P2P';
      waitTitle.textContent = 'KHÔNG KẾT NỐI ĐƯỢC MẠNG P2P';
      waitSub.innerHTML = 'Mạng hiện tại có thể chặn WebRTC hoặc mất kết nối. Bạn có thể thử lại hoặc chơi chế độ <b>2 Người Chung Máy / Đấu Máy</b>!';
      overlayWait.classList.remove('hidden');
    }
  });
}

function connectAsGuest(roomNum, hostPeerId) {
  const guestPeer = new window.Peer(undefined, { debug: 0 });
  state.peer = guestPeer;
  state.myRole = 'O';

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
      // Send fresh welcome packet to Guest
      resetBoardState('X');
      conn.send({
        type: 'welcome',
        hostName: state.myName,
        scores: state.scores,
        turn: state.turn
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
      state.oppName = msg.guestName || 'Khách (O)';
      syncPlayersHUD();
      showToast(`🎉 ${state.oppName} đã vào phòng! Chiến thôi!`);
      return;
    }
    if (msg.type === 'welcome') {
      state.oppName = msg.hostName || 'Chủ phòng (X)';
      state.scores = msg.scores || { X: 0, O: 0 };
      resetBoardState(msg.turn || 'X');
      syncPlayersHUD();
      showToast(`🎉 Đã ghép đôi với ${state.oppName}!`);
      return;
    }
    if (msg.type === 'move') {
      applyMove(msg.r, msg.c, msg.side, false);
      return;
    }
    if (msg.type === 'rematch') {
      resetBoardState(msg.starter || 'X');
      overlayResult.classList.add('hidden');
      showToast('🔄 Đối thủ đã mở ván mới!');
      audio.playJoin();
      return;
    }
    if (msg.type === 'react') {
      audio.playReact();
      showToast(`${state.oppName}: ${msg.text}`);
    }
  });

  conn.on('close', () => {
    if (state.conn !== conn) return;
    state.connected = false;
    state.conn = null;
    if (state.mode !== 'p2p') return;

    if (state.myRole === 'X') {
      // Host stays in room waiting for next challenger!
      state.oppName = 'Đang chờ...';
      syncPlayersHUD();
      overlayResult.classList.add('hidden');
      waitBanner.textContent = `👋 ĐỐI THỦ ĐÃ RỜI PHÒNG (1/2)`;
      waitTitle.textContent = `PHÒNG ${state.roomNum} ĐANG CHỜ NGƯỜI MỚI`;
      waitSub.innerHTML = 'Đối thủ vừa thoát phòng. Bạn vẫn giữ phòng — chờ người khác vào hoặc gửi lại link mời nhé!';
      overlayWait.classList.remove('hidden');
    } else {
      overlayResult.classList.add('hidden');
      waitBanner.textContent = '🔌 CHỦ PHÒNG ĐÃ THOÁT';
      waitTitle.textContent = 'MẤT KẾT NỐI PHÒNG';
      waitSub.innerHTML = 'Chủ phòng vừa rời đi. Hãy quay lại Sảnh để chọn phòng khác nhé!';
      overlayWait.classList.remove('hidden');
    }
  });
}
