'use strict';

/* =========================================================================
   PICO XÓM TRỌ — ZERO-SETUP PEERJS WEBRTC 2-3 PLAYER ONLINE NETWORKING
   - Syncs Playable Pico Park Stage Hub (3 Worlds x 6 Doors) + all 18 Levels!
   - Host-authoritative 60Hz physics + 30Hz compact snapshots to 1-2 Guests
   - Zero-drop jumpSeq inputs from Guests
   ========================================================================= */
function cleanupP2P() {
  const net = state.net;
  net.guestConns.forEach((entry) => {
    try { if (entry && entry.conn) entry.conn.close(); } catch (e) { /* ignore */ }
  });
  net.guestConns.clear();
  try { if (net.hostConn) net.hostConn.close(); } catch (e) { /* ignore */ }
  try { if (net.peer) net.peer.destroy(); } catch (e) { /* ignore */ }
  net.hostConn = null;
  net.peer = null;
  net.connected = false;
  net.isHost = false;
  net.mySlot = 0;
  net.slots = [];
  net.syncAccum = 0;
  net.inpAccum = 0;
  net.lastInpSig = '';
  net.pendingEvents = [];
}

function getInviteUrl() {
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('room', state.net.roomKey);
    return url.toString();
  } catch (e) {
    return window.location.href;
  }
}

function copyInviteLink() {
  const link = getInviteUrl();
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(link).then(() => {
      showToast(`🔗 Đã copy link mời Phòng ${state.net.roomKey}! Gửi cho bạn bè vào chung nhé!`, 3.2);
      audio.playJoin();
    }).catch(() => {
      showToast(`🔗 Mã phòng: ${state.net.roomKey} — Nhắn bạn chọn cùng phòng này!`, 3.5);
    });
  } else {
    showToast(`🔗 Mã phòng: ${state.net.roomKey} — Nhắn bạn chọn cùng phòng này!`, 3.5);
  }
}

function getConnectedSlotCount() {
  let cnt = 0;
  for (let i = 0; i < state.net.slots.length; i++) {
    if (state.net.slots[i] && state.net.slots[i].connected) cnt++;
  }
  return cnt;
}

function broadcastFromHost(msg, excludePeerId) {
  if (!state.net.isHost) return;
  state.net.guestConns.forEach((entry, pid) => {
    if (excludePeerId && pid === excludePeerId) return;
    if (entry && entry.conn && entry.conn.open) {
      try { entry.conn.send(msg); } catch (e) { /* ignore */ }
    }
  });
}

function sendToHost(msg) {
  if (state.net.isHost) return;
  if (state.net.hostConn && state.net.hostConn.open) {
    try { state.net.hostConn.send(msg); } catch (e) { /* ignore */ }
  }
}

function buildLobbyPayload() {
  return {
    type: 'lobby',
    roomKey: state.net.roomKey,
    targetPlayers: state.targetPlayers,
    slots: state.net.slots.map((s) => (s ? {
      slot: s.slot,
      name: s.name,
      skinIdx: s.skinIdx,
      isHost: s.isHost,
      connected: s.connected
    } : null))
  };
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function syncRoomOverlayUI() {
  const net = state.net;
  const N = state.targetPlayers;
  const connected = getConnectedSlotCount();

  dom.roomBanner.textContent = `🌐 PHÒNG ${net.roomKey} • ${connected}/${N} NGƯỜI`;
  dom.roomTitle.textContent = net.isHost
    ? (connected >= N ? 'ĐỦ ĐỘI HÌNH — VÀO SẢNH CHỌN MÀN!' : `ĐANG CHỜ ĐỒNG ĐỘI (${connected}/${N})`)
    : (net.connected ? 'ĐÃ VÀO PHÒNG — CHỜ CHỦ PHÒNG BẮT ĐẦU!' : 'ĐANG KẾT NỐI P2P...');

  dom.roomSub.innerHTML = net.isHost
    ? `Gửi link mời hoặc bảo bạn bè vào đúng <b>Phòng ${net.roomKey}</b>. Khi đủ người bấm Bắt đầu để cùng nhau vào <b>Sảnh Cửa Chọn 18 Màn</b> chuẩn Pico Park!`
    : `Bạn là <b>Người chơi P${net.mySlot + 1}</b>! Trong lúc chờ, bấm <b>Đổi áo</b> để chọn trang phục xóm trọ ưa thích nhé!`;

  let cardsHtml = '';
  for (let i = 0; i < N; i++) {
    const s = net.slots[i];
    if (s && s.connected) {
      const sk = PLAYER_SKINS[s.skinIdx] || PLAYER_SKINS[i];
      const isMe = i === net.mySlot;
      cardsHtml += `
        <div class="room-slot filled${isMe ? ' is-me' : ''}">
          <div class="slot-avatar" style="background:${sk.shirt}; border-color:${sk.badgeBorder};">
            <span>P${i + 1}</span>
          </div>
          <div class="slot-info">
            <div class="slot-name">${escapeHtml(s.name)} ${isMe ? '(Bạn)' : ''}</div>
            <div class="slot-skin">${sk.name} • ${s.isHost ? '👑 Chủ phòng' : '🟢 Đã sẵn sàng'}</div>
          </div>
        </div>
      `;
    } else {
      cardsHtml += `
        <div class="room-slot empty">
          <div class="slot-avatar empty-av">?</div>
          <div class="slot-info">
            <div class="slot-name">Đang chờ P${i + 1}...</div>
            <div class="slot-skin">Vào Phòng ${escapeHtml(net.roomKey)} để ghép đội</div>
          </div>
        </div>
      `;
    }
  }
  dom.roomSlotsGrid.innerHTML = cardsHtml;

  if (net.isHost) {
    dom.hostControls.classList.remove('hidden');
    dom.btnCount2.classList.toggle('active', N === 2);
    dom.btnCount3.classList.toggle('active', N === 3);
    dom.btnCount2.disabled = connected > 2;

    dom.btnStartOnline.style.display = 'inline-flex';
    const ready = connected >= N;
    dom.btnStartOnline.disabled = !ready;
    dom.btnStartOnline.textContent = ready
      ? `🚀 VÀO SẢNH 18 MÀN (${connected}/${N})`
      : `⏳ CHỜ ĐỦ ${N} NGƯỜI (${connected}/${N})`;
  } else {
    dom.hostControls.classList.add('hidden');
    dom.btnStartOnline.style.display = 'none';
  }
}

function joinOnlineRoom(roomKey) {
  saveProfile();
  audio.unlock();
  audio.playUI();
  cleanupP2P();

  if (typeof window.Peer !== 'function') {
    showAlertOverlay('⚠️ KHÔNG TẢI ĐƯỢC PEERJS', 'KHÔNG THỂ CHƠI ONLINE LÚC NÀY', 'Trình duyệt đang offline hoặc bị chặn PeerJS CDN. Bạn có thể chọn chơi <b>2P Chung Máy</b> hoặc <b>Tự Điều Khiển 2P/3P</b> ngay nhé!');
    return;
  }

  const cleanKey = String(roomKey || '1').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 12) || '1';
  state.mode = 'online';
  state.phase = 'waiting';
  state.net.roomKey = cleanKey;
  state.net.connected = false;
  state.net.isHost = false;
  state.net.slots = [];

  enterPlayView(`🌐 PHÒNG ${cleanKey}`);
  hideAllOverlays();
  dom.overlayRoom.classList.remove('hidden');
  dom.roomBanner.textContent = `🔄 ĐANG VÀO PHÒNG ${cleanKey}...`;
  dom.roomTitle.textContent = 'ĐANG KẾT NỐI P2P...';
  dom.roomSub.textContent = 'Đang tìm chủ phòng trong mạng WebRTC...';
  dom.roomSlotsGrid.innerHTML = '';
  dom.hostControls.classList.add('hidden');
  dom.btnStartOnline.style.display = 'none';

  const hostPeerId = getRoomPeerId(cleanKey);
  const peer = new window.Peer(hostPeerId, { debug: 0 });
  state.net.peer = peer;

  peer.on('open', (id) => {
    if (state.net.peer !== peer) return;
    state.net.isHost = true;
    state.net.connected = true;
    state.net.mySlot = 0;
    state.net.slots = [
      {
        slot: 0,
        peerId: id,
        name: state.myName,
        skinIdx: state.mySkinIdx,
        isHost: true,
        connected: true,
        inp: state.p1Input
      },
      null,
      null
    ];
    audio.playJoin();
    syncRoomOverlayUI();
  });

  peer.on('connection', (conn) => {
    if (state.net.peer !== peer) return;
    handleHostIncomingGuest(conn);
  });

  peer.on('error', (err) => {
    if (state.net.peer !== peer) return;
    if (err && err.type === 'unavailable-id') {
      try { peer.destroy(); } catch (e) { /* ignore */ }
      state.net.peer = null;
      connectAsGuest(cleanKey, hostPeerId);
    } else {
      showAlertOverlay('⚠️ LỖI KẾT NỐI P2P', 'KHÔNG TẠO ĐƯỢC PHÒNG', 'Mạng hiện tại có thể chặn WebRTC hoặc đang chập chờn. Hãy thử phòng khác hoặc chơi chế độ Chung Máy!');
    }
  });
}

function handleHostIncomingGuest(conn) {
  conn.on('open', () => {
    let freeSlot = -1;
    const maxCap = state.phase === 'waiting' ? 3 : state.targetPlayers;
    for (let i = 1; i < maxCap; i++) {
      if (!state.net.slots[i] || !state.net.slots[i].connected) {
        freeSlot = i;
        break;
      }
    }

    if (freeSlot === -1) {
      try { conn.send({ type: 'full', max: state.targetPlayers }); } catch (e) { /* ignore */ }
      setTimeout(() => { try { conn.close(); } catch (e) { /* ignore */ } }, 250);
      return;
    }

    if (freeSlot === 2 && state.targetPlayers < 3 && state.phase === 'waiting') {
      state.targetPlayers = 3;
    }

    const usedSkins = new Set(state.net.slots.filter((s) => s && s.connected).map((s) => s.skinIdx));
    let defSkin = freeSlot;
    while (usedSkins.has(defSkin)) defSkin = (defSkin + 1) % PLAYER_SKINS.length;

    const slotObj = {
      slot: freeSlot,
      peerId: conn.peer,
      name: `Bạn ${freeSlot + 1}`,
      skinIdx: defSkin,
      isHost: false,
      connected: true,
      inp: { left: false, right: false, jumpHeld: false, jumpSeq: 0, down: false }
    };
    state.net.slots[freeSlot] = slotObj;
    state.net.guestConns.set(conn.peer, { conn, slot: freeSlot });

    try {
      conn.send({ type: 'welcome', slot: freeSlot, lobby: buildLobbyPayload() });
    } catch (e) { /* ignore */ }

    audio.playJoin();
    broadcastFromHost(buildLobbyPayload());
    syncRoomOverlayUI();

    if (state.phase === 'hub') {
      try {
        conn.send({
          type: 'start_hub',
          worldIndex: state.hubWorldIndex,
          targetPlayers: state.targetPlayers,
          slots: buildLobbyPayload().slots
        });
      } catch (e) { /* ignore */ }
    } else if (state.phase !== 'waiting') {
      try {
        conn.send({
          type: 'start_level',
          levelIndex: state.levelIndex,
          targetPlayers: state.targetPlayers,
          slots: buildLobbyPayload().slots,
          deaths: state.deaths
        });
      } catch (e) { /* ignore */ }
    }
  });

  conn.on('data', (msg) => {
    if (!msg || typeof msg !== 'object') return;
    const entry = state.net.guestConns.get(conn.peer);
    if (!entry) return;
    const slotObj = state.net.slots[entry.slot];
    if (!slotObj) return;

    if (msg.type === 'hello' || msg.type === 'profile') {
      if (msg.name) slotObj.name = String(msg.name).trim().slice(0, 14) || `Bạn ${entry.slot + 1}`;
      if (typeof msg.skinIdx === 'number') slotObj.skinIdx = Math.abs(msg.skinIdx) % PLAYER_SKINS.length;
      if (state.players[entry.slot]) {
        state.players[entry.slot].name = slotObj.name;
        state.players[entry.slot].skinIdx = slotObj.skinIdx;
      }
      broadcastFromHost(buildLobbyPayload());
      syncRoomOverlayUI();
      if (msg.type === 'hello') {
        showToast(`🎉 ${slotObj.name} (P${entry.slot + 1}) vừa vào phòng!`, 2.6);
        appendChatMessage({ isSys: true, text: `🟢 ${slotObj.name} (P${entry.slot + 1}) vừa vào phòng!` });
        broadcastFromHost({ type: 'chat_sys', text: `🟢 ${slotObj.name} (P${entry.slot + 1}) vừa vào phòng!` }, conn.peer);
      }
      return;
    }

    if (msg.type === 'chat') {
      const cleanTxt = String(msg.text || '').trim().slice(0, 140);
      if (!cleanTxt) return;
      const sk = PLAYER_SKINS[slotObj.skinIdx] || PLAYER_SKINS[entry.slot] || PLAYER_SKINS[0];
      const payload = {
        type: 'chat',
        slot: entry.slot,
        sender: `${slotObj.name} (P${entry.slot + 1})`,
        color: sk.badgeBg,
        text: cleanTxt
      };
      handleIncomingChat(payload, false);
      broadcastFromHost(payload, conn.peer);
      return;
    }

    if (msg.type === 'inp') {
      slotObj.inp.left = !!msg.l;
      slotObj.inp.right = !!msg.r;
      slotObj.inp.jumpHeld = !!msg.j;
      slotObj.inp.down = !!msg.d;
      if (typeof msg.js === 'number' && msg.js > slotObj.inp.jumpSeq) {
        slotObj.inp.jumpSeq = msg.js;
      }
      return;
    }

    if (msg.type === 'emote') {
      const idx = Math.max(0, Math.min(QUICK_EMOTES.length - 1, msg.idx | 0));
      pushGameEvent(['emote', entry.slot, idx]);
      return;
    }

    if (msg.type === 'restart_req') {
      showToast(`🔄 ${slotObj.name} muốn chơi lại màn này! (Chủ phòng bấm R để reset)`, 3.2);
      return;
    }

    if (msg.type === 'hub_enter') {
      if (state.phase === 'hub' && typeof tryEnterReadyHubDoor === 'function') {
        tryEnterReadyHubDoor();
      }
    }
  });

  const onGuestDrop = () => {
    const entry = state.net.guestConns.get(conn.peer);
    if (!entry) return;
    const leftName = state.net.slots[entry.slot] ? state.net.slots[entry.slot].name : `P${entry.slot + 1}`;
    state.net.guestConns.delete(conn.peer);
    state.net.slots[entry.slot] = null;

    showToast(`👋 ${leftName} đã rời phòng!`, 3.0);
    appendChatMessage({ isSys: true, text: `👋 ${leftName} đã rời phòng.` });
    broadcastFromHost({ type: 'chat_sys', text: `👋 ${leftName} đã rời phòng.` });
    broadcastFromHost(buildLobbyPayload());

    if (state.phase === 'waiting') {
      syncRoomOverlayUI();
    } else {
      state.phase = 'waiting';
      hideAllOverlays();
      dom.overlayRoom.classList.remove('hidden');
      syncRoomOverlayUI();
      broadcastFromHost({ type: 'back_to_room', lobby: buildLobbyPayload() });
    }
  };

  conn.on('close', onGuestDrop);
  conn.on('error', onGuestDrop);
}

function connectAsGuest(roomKey, hostPeerId) {
  const guestPeer = new window.Peer(undefined, { debug: 0 });
  state.net.peer = guestPeer;
  state.net.isHost = false;

  guestPeer.on('open', () => {
    if (state.net.peer !== guestPeer) return;
    dom.roomBanner.textContent = `⚡ ĐANG BẮT TAY PHÒNG ${roomKey}...`;
    dom.roomTitle.textContent = 'ĐÃ THẤY CHỦ PHÒNG!';
    dom.roomSub.textContent = 'Đang kết nối trực tiếp WebRTC P2P...';

    const conn = guestPeer.connect(hostPeerId, { reliable: true });
    state.net.hostConn = conn;

    conn.on('open', () => {
      if (state.net.hostConn !== conn) return;
      state.net.connected = true;
      try {
        conn.send({ type: 'hello', name: state.myName, skinIdx: state.mySkinIdx });
      } catch (e) { /* ignore */ }
    });

    conn.on('data', (msg) => handleGuestMessage(msg));

    const onHostLost = () => {
      if (state.net.hostConn !== conn) return;
      state.net.connected = false;
      state.net.hostConn = null;
      if (state.mode !== 'online') return;
      showAlertOverlay('🔌 MẤT KẾT NỐI', 'CHỦ PHÒNG ĐÃ RỜI ĐI', 'Chủ phòng vừa đóng phòng. Bạn hãy quay lại Sảnh để vào lại phòng này làm chủ phòng hoặc chọn phòng khác nhé!');
    };
    conn.on('close', onHostLost);
    conn.on('error', onHostLost);
  });

  guestPeer.on('error', () => {
    if (state.net.peer !== guestPeer) return;
    showAlertOverlay('⚠️ KHÔNG VÀO ĐƯỢC PHÒNG', 'PHÒNG KHÔNG PHẢN HỒI', `Chủ phòng ${roomKey} có thể vừa rời đi. Hãy quay về Sảnh rồi thử vào lại nhé!`);
  });
}

function handleGuestMessage(msg) {
  if (!msg || typeof msg !== 'object') return;

  if (msg.type === 'full') {
    cleanupP2P();
    showAlertOverlay(`🚫 PHÒNG ĐÃ ĐỦ ${msg.max || 3} NGƯỜI!`, 'PHÒNG NÀY ĐANG CHƠI RỒI!', 'Hãy quay về Sảnh chọn một phòng trống khác hoặc nhập mã phòng mới nhé!');
    return;
  }

  if (msg.type === 'welcome') {
    state.net.mySlot = msg.slot || 1;
    applyLobbyPayload(msg.lobby);
    audio.playJoin();
    appendChatMessage({ isSys: true, text: `🎉 Đã vào Phòng ${state.net.roomKey} với vị trí P${state.net.mySlot + 1}! Nhấn T để chat cùng đồng đội.` });
    return;
  }

  if (msg.type === 'chat') {
    handleIncomingChat(msg, false);
    return;
  }

  if (msg.type === 'chat_sys') {
    if (msg.text) appendChatMessage({ isSys: true, text: String(msg.text).slice(0, 140) });
    return;
  }

  if (msg.type === 'lobby') {
    applyLobbyPayload(msg);
    return;
  }

  if (msg.type === 'back_to_room') {
    state.phase = 'waiting';
    applyLobbyPayload(msg.lobby);
    hideAllOverlays();
    dom.overlayRoom.classList.remove('hidden');
    showToast('⏳ Có thành viên rời phòng — đang quay lại phòng chờ!', 3.0);
    return;
  }

  if (msg.type === 'start_hub') {
    state.targetPlayers = msg.targetPlayers === 3 ? 3 : 2;
    if (Array.isArray(msg.slots)) state.net.slots = msg.slots;
    loadHub(msg.worldIndex || 0);
    return;
  }

  if (msg.type === 'start_level') {
    state.targetPlayers = msg.targetPlayers === 3 ? 3 : 2;
    if (Array.isArray(msg.slots)) state.net.slots = msg.slots;
    loadLevel(msg.levelIndex || 0, false);
    if (typeof msg.deaths === 'number') state.deaths = msg.deaths;
    updateHUD(true);
    return;
  }

  if (msg.type === 'snap') {
    applyHostSnapshot(msg);
  }
}

function applyLobbyPayload(lobby) {
  if (!lobby) return;
  state.targetPlayers = lobby.targetPlayers === 3 ? 3 : 2;
  state.net.slots = Array.isArray(lobby.slots) ? lobby.slots : [];
  if (state.phase === 'waiting') syncRoomOverlayUI();
}

function broadcastHubLoad(worldIndex) {
  if (state.mode !== 'online' || !state.net.isHost) return;
  broadcastFromHost({
    type: 'start_hub',
    worldIndex,
    targetPlayers: state.targetPlayers,
    slots: buildLobbyPayload().slots
  });
  state.net.syncAccum = 1;
}

function broadcastLevelLoad(levelIndex) {
  if (state.mode !== 'online' || !state.net.isHost) return;
  broadcastFromHost({
    type: 'start_level',
    levelIndex,
    targetPlayers: state.targetPlayers,
    slots: buildLobbyPayload().slots,
    deaths: state.deaths
  });
  state.net.syncAccum = 1;
}

function hostStartOnlineMatch() {
  if (!state.net.isHost) return;
  if (getConnectedSlotCount() < state.targetPlayers) return;
  audio.playJoin();
  state.totalDeaths = 0;
  state.totalTime = 0;
  // Launch directly into the Playable Pico Park Stage Hub!
  loadHub(state.hubWorldIndex || 0);
  broadcastHubLoad(state.hubWorldIndex || 0);
}

function sendGuestInput(forceNow) {
  if (state.mode !== 'online' || state.net.isHost || !state.net.connected) return;
  const inp = state.p1Input;
  const sig = `${inp.left ? 1 : 0}${inp.right ? 1 : 0}${inp.jumpHeld ? 1 : 0}${inp.down ? 1 : 0}:${inp.jumpSeq}`;
  if (!forceNow && sig === state.net.lastInpSig && state.net.inpAccum < 0.06) return;
  state.net.lastInpSig = sig;
  state.net.inpAccum = 0;
  sendToHost({
    type: 'inp',
    l: inp.left ? 1 : 0,
    r: inp.right ? 1 : 0,
    j: inp.jumpHeld ? 1 : 0,
    d: inp.down ? 1 : 0,
    js: inp.jumpSeq
  });
}

function sendHostSnapshot(forceNow) {
  if (state.mode !== 'online' || !state.net.isHost || state.net.guestConns.size === 0) return;
  if (!forceNow && state.net.syncAccum < 0.034) return;
  state.net.syncAccum = 0;

  const isHub = state.phase === 'hub' && state.level && state.level.isHub;

  const snap = {
    type: 'snap',
    hub: isHub ? 1 : 0,
    w: state.hubWorldIndex,
    lv: state.levelIndex,
    ph: state.phase,
    tm: +state.levelTime.toFixed(1),
    dt: state.deaths,
    pl: state.players.map((p) => [
      p.id,
      Math.round(p.x * 10) / 10,
      Math.round(p.y * 10) / 10,
      Math.round(p.vx),
      Math.round(p.vy),
      p.facing,
      p.onGround ? 1 : 0,
      p.inDoor ? 1 : 0,
      p.alive ? 1 : 0,
      p.pushing,
      p.squishTimer > 0 ? +(p.squishTimer.toFixed(2)) : 0,
      p.deathKind || ''
    ])
  };

  if (isHub) {
    snap.hd = state.hubDoors.map((d) => [d.readyCount, Math.round(d.charge * 100)]);
  } else {
    snap.cr = state.crates.map((c) => [Math.round(c.x * 10) / 10, Math.round(c.y * 10) / 10, c.pushingCount, c.strainTimer > 0.05 ? 1 : 0, c.carriedBy]);
    snap.el = state.elevators.map((e) => [Math.round(e.x * 10) / 10, Math.round(e.y * 10) / 10, e.weight]);
    snap.cv = state.conveyors.map((c) => (c.reversed ? 1 : 0));
    snap.bt = state.buttons.map((b) => [(b.pressed ? 1 : 0) + (b.latched ? 2 : 0), Math.round((b.timer || 0) * 10)]);
    snap.gt = state.gates.map((g) => Math.round(g.openProgress * 100));
    snap.br = state.bridges.map((b) => (b.active ? 1 : 0));
    snap.sp = state.springs.map((s) => (s.active ? 1 : 0) + (s.bounceTimer > 0.05 ? 2 : 0));
    snap.cm = state.crumbles.map((c) => [c.state === 'solid' ? 0 : (c.state === 'shaking' ? 1 : 2), +(c.timer.toFixed(2))]);
    snap.mv = state.movers.map((m) => [Math.round(m.x * 10) / 10, Math.round(m.y * 10) / 10, m.active ? 1 : 0, +(m.telegraph.toFixed(2))]);
    if (state.key) snap.ky = [Math.round(state.key.x), Math.round(state.key.y), state.key.holderId, state.key.used ? 1 : 0];
    if (state.door) snap.dr = [state.door.locked ? 1 : 0, state.door.inCount];
  }

  if (state.net.pendingEvents.length > 0) {
    snap.ev = state.net.pendingEvents.splice(0);
  }
  broadcastFromHost(snap);
}

function applyHostSnapshot(s) {
  if (s.hub) {
    if (!state.level || !state.level.isHub || state.hubWorldIndex !== s.w) {
      loadHub(s.w || 0);
    }
  } else {
    if (!state.level || state.level.isHub || s.lv !== state.levelIndex) {
      loadLevel(s.lv || 0, false);
    }
  }

  state.phase = s.ph || (s.hub ? 'hub' : 'playing');
  state.levelTime = s.tm || 0;
  state.deaths = s.dt || 0;

  if (Array.isArray(s.pl)) {
    for (let i = 0; i < s.pl.length; i++) {
      const d = s.pl[i];
      const p = state.players[i];
      if (!p || !d) continue;
      const dist = Math.hypot(d[1] - p.rx, d[2] - p.ry);
      p.x = d[1]; p.y = d[2];
      p.tx = d[1]; p.ty = d[2];
      if (dist > 140) { p.rx = d[1]; p.ry = d[2]; }
      p.vx = d[3]; p.vy = d[4];
      p.facing = d[5];
      p.onGround = !!d[6];
      p.inDoor = !!d[7];
      p.alive = !!d[8];
      p.pushing = d[9];
      p.squishTimer = d[10];
      p.deathKind = d[11] || '';
    }
  }

  if (s.hub && Array.isArray(s.hd)) {
    for (let i = 0; i < s.hd.length; i++) {
      const hd = state.hubDoors[i];
      if (!hd) continue;
      hd.readyCount = s.hd[i][0];
      hd.charge = s.hd[i][1] / 100;
    }
  }

  if (!s.hub) {
    if (Array.isArray(s.cr)) {
      for (let i = 0; i < s.cr.length; i++) {
        const c = state.crates[i];
        if (!c) continue;
        c.x = s.cr[i][0]; c.y = s.cr[i][1]; c.tx = c.x; c.ty = c.y;
        if (Math.hypot(c.tx - c.rx, c.ty - c.ry) > 120) { c.rx = c.tx; c.ry = c.ty; }
        c.pushingCount = s.cr[i][2];
        c.strainTimer = s.cr[i][3] ? 0.5 : 0;
        c.carriedBy = typeof s.cr[i][4] === 'number' ? s.cr[i][4] : -1;
      }
    }
    if (Array.isArray(s.el)) {
      for (let i = 0; i < s.el.length; i++) {
        const e = state.elevators[i];
        if (!e) continue;
        e.x = s.el[i][0]; e.y = s.el[i][1];
        e.tx = e.x; e.ty = e.y;
        e.weight = s.el[i][2];
      }
    }
    if (Array.isArray(s.cv)) {
      for (let i = 0; i < s.cv.length; i++) {
        if (state.conveyors[i]) state.conveyors[i].reversed = !!s.cv[i];
      }
    }
    if (Array.isArray(s.bt)) {
      for (let i = 0; i < s.bt.length; i++) {
        const b = state.buttons[i];
        if (!b) continue;
        const entry = s.bt[i];
        const fl = Array.isArray(entry) ? entry[0] : entry;
        b.pressed = !!(fl & 1);
        b.latched = !!(fl & 2);
        if (Array.isArray(entry)) b.timer = (entry[1] || 0) / 10;
      }
    }
    if (Array.isArray(s.gt)) {
      for (let i = 0; i < s.gt.length; i++) {
        const g = state.gates[i];
        if (!g) continue;
        g.openProgress = s.gt[i] / 100;
        g.open = g.openProgress > 0.5;
      }
    }
    if (Array.isArray(s.br)) {
      for (let i = 0; i < s.br.length; i++) {
        if (state.bridges[i]) state.bridges[i].active = !!s.br[i];
      }
    }
    if (Array.isArray(s.sp)) {
      for (let i = 0; i < s.sp.length; i++) {
        const sp = state.springs[i];
        if (!sp) continue;
        sp.active = !!(s.sp[i] & 1);
        if (s.sp[i] & 2) sp.bounceTimer = 0.2;
      }
    }
    if (Array.isArray(s.cm)) {
      for (let i = 0; i < s.cm.length; i++) {
        const cm = state.crumbles[i];
        if (!cm) continue;
        cm.state = s.cm[i][0] === 0 ? 'solid' : (s.cm[i][0] === 1 ? 'shaking' : 'gone');
        cm.timer = s.cm[i][1];
      }
    }
    if (Array.isArray(s.mv)) {
      for (let i = 0; i < s.mv.length; i++) {
        const m = state.movers[i];
        if (!m) continue;
        m.x = s.mv[i][0]; m.y = s.mv[i][1]; m.tx = m.x; m.ty = m.y;
        m.active = !!s.mv[i][2];
        m.telegraph = s.mv[i][3];
      }
    }
    if (Array.isArray(s.ky) && state.key) {
      state.key.x = s.ky[0]; state.key.y = s.ky[1];
      state.key.tx = s.ky[0]; state.key.ty = s.ky[1];
      state.key.holderId = s.ky[2];
      state.key.used = !!s.ky[3];
    }
    if (Array.isArray(s.dr) && state.door) {
      state.door.locked = !!s.dr[0];
      state.door.inCount = s.dr[1];
    }
  }

  if (Array.isArray(s.ev)) {
    for (let i = 0; i < s.ev.length; i++) applyGameEvent(s.ev[i]);
  }

  updateHUD(false);
}

function interpolateGuestFrame(dt) {
  state.elapsed += dt;
  const rate = 1 - Math.exp(-22 * dt);

  for (let i = 0; i < state.players.length; i++) {
    const p = state.players[i];
    p.rx += (p.tx - p.rx) * rate;
    p.ry += (p.ty - p.ry) * rate;
    if (p.emoteTimer > 0) p.emoteTimer = Math.max(0, p.emoteTimer - dt);
    if (p.chatBubbleTimer > 0) p.chatBubbleTimer = Math.max(0, p.chatBubbleTimer - dt);
    if (p.squishTimer > 0) p.squishTimer = Math.max(0, p.squishTimer - dt);
    if (p.onGround && Math.abs(p.vx) > 25) p.walkPhase += dt * (Math.abs(p.vx) / 24);
    else if (!p.onGround) p.walkPhase += dt * 3;
    else p.walkPhase *= 0.85;
  }

  for (let i = 0; i < state.crates.length; i++) {
    const c = state.crates[i];
    c.rx += (c.tx - c.rx) * rate;
    c.ry += (c.ty - c.ry) * rate;
  }
  for (let i = 0; i < state.elevators.length; i++) {
    const e = state.elevators[i];
    e.rx += (e.tx - e.rx) * rate;
    e.ry += (e.ty - e.ry) * rate;
  }
  for (let i = 0; i < state.conveyors.length; i++) {
    const cv = state.conveyors[i];
    const effSpeed = cv.speed * (cv.reversed ? -1 : 1);
    cv.scroll = (cv.scroll + effSpeed * dt) % 28;
  }
  for (let i = 0; i < state.bridges.length; i++) {
    const br = state.bridges[i];
    br.anim += ((br.active ? 1 : 0) - br.anim) * Math.min(1, dt * 16);
  }
  for (let i = 0; i < state.springs.length; i++) {
    if (state.springs[i].bounceTimer > 0) state.springs[i].bounceTimer = Math.max(0, state.springs[i].bounceTimer - dt);
  }
  for (let i = 0; i < state.movers.length; i++) {
    const m = state.movers[i];
    m.rx += (m.tx - m.rx) * rate;
    m.ry += (m.ty - m.ry) * rate;
  }
  if (state.key) {
    state.key.rx += (state.key.tx - state.key.rx) * rate;
    state.key.ry += (state.key.ty - state.key.ry) * rate;
  }
}

function sendEmote(idx) {
  if (state.view !== 'play' || (state.phase !== 'playing' && state.phase !== 'hub')) return;
  const eIdx = Math.max(0, Math.min(QUICK_EMOTES.length - 1, idx));
  if (state.mode === 'online' && !state.net.isHost) {
    sendToHost({ type: 'emote', idx: eIdx });
    const me = state.players[state.net.mySlot];
    if (me) { me.emoteId = eIdx; me.emoteTimer = 2.6; }
    audio.playEmote();
    return;
  }
  const slot = state.mode === 'solo' ? state.activeSoloSlot : 0;
  pushGameEvent(['emote', slot, eIdx]);
}

/* =========================================================================
   ROOM CHAT (ONLINE 2-3P P2P + LOCAL SPEECH BUBBLES!)
   ========================================================================= */
function getClockHM() {
  const d = new Date();
  const h = d.getHours();
  const m = d.getMinutes();
  return `${h < 10 ? '0' : ''}${h}:${m < 10 ? '0' : ''}${m}`;
}

function updateChatBadge() {
  if (!dom.chatBadge) return;
  if (state.chatUnread > 0 && !state.chatOpen) {
    dom.chatBadge.textContent = state.chatUnread > 9 ? '9+' : String(state.chatUnread);
    dom.chatBadge.classList.remove('hidden');
  } else {
    dom.chatBadge.classList.add('hidden');
  }
}

function clearRoomChat(welcomeText) {
  state.chatUnread = 0;
  updateChatBadge();
  if (dom.chatMessages) dom.chatMessages.innerHTML = '';
  if (welcomeText) appendChatMessage({ isSys: true, text: welcomeText });
}

function appendChatMessage(opts) {
  if (!dom.chatMessages) return;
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
    senderEl.style.color = opts.color || '#0284c7';
    senderEl.textContent = opts.sender || 'Người chơi';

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

  dom.chatMessages.appendChild(el);
  while (dom.chatMessages.children.length > 80) {
    dom.chatMessages.removeChild(dom.chatMessages.firstChild);
  }
  dom.chatMessages.scrollTop = dom.chatMessages.scrollHeight;
}

function showPlayerChatBubble(slot, text) {
  if (typeof slot !== 'number' || slot < 0 || !state.players[slot]) return;
  const p = state.players[slot];
  p.chatBubble = text.length > 34 ? text.slice(0, 33) + '…' : text;
  p.chatBubbleTimer = 3.8;
}

function handleIncomingChat(msg, isMe) {
  const txt = String(msg.text || '').trim().slice(0, 140);
  if (!txt) return;
  appendChatMessage({
    sender: msg.sender || 'Đồng đội',
    color: msg.color || '#0284c7',
    text: txt,
    isMe: !!isMe
  });
  showPlayerChatBubble(msg.slot, txt);

  if (!isMe) {
    audio.playEmote();
    if (!state.chatOpen) {
      state.chatUnread++;
      updateChatBadge();
      showToast(`💬 ${msg.sender || 'Đồng đội'}: ${txt}`, 3.2);
    }
  }
}

function toggleChatPanel(forceState) {
  const next = typeof forceState === 'boolean' ? forceState : !state.chatOpen;
  state.chatOpen = next;
  if (dom.chatPanel) dom.chatPanel.classList.toggle('hidden', !next);
  if (dom.btnChat) dom.btnChat.classList.toggle('open', next);

  if (next) {
    state.chatUnread = 0;
    updateChatBadge();
    // Clear any held movement keys so character doesn't keep walking while typing
    for (const k of Object.keys(state.keysDown)) state.keysDown[k] = false;
    if (typeof syncKeyboardInputs === 'function') syncKeyboardInputs(false, false);
    if (dom.chatMessages) dom.chatMessages.scrollTop = dom.chatMessages.scrollHeight;
    if (dom.chatInput) {
      setTimeout(() => { try { dom.chatInput.focus(); } catch (e) {} }, 20);
    }
  } else if (dom.chatInput) {
    try { dom.chatInput.blur(); } catch (e) {}
  }
}

function sendRoomChat(rawText) {
  const now = performance.now();
  if (now - state.lastChatSentAt < 220) return;
  const txt = String(rawText || '').trim().slice(0, 140);
  if (!txt) return;
  state.lastChatSentAt = now;

  audio.unlock();
  const mySlot = state.mode === 'online' ? state.net.mySlot : (state.mode === 'solo' ? state.activeSoloSlot : 0);
  const sk = PLAYER_SKINS[state.mySkinIdx] || PLAYER_SKINS[mySlot] || PLAYER_SKINS[0];
  const senderLabel = `${state.myName || 'Bạn'} (P${mySlot + 1})`;

  const payload = {
    type: 'chat',
    slot: mySlot,
    sender: senderLabel,
    color: sk.badgeBg,
    text: txt
  };

  handleIncomingChat(payload, true);

  if (state.mode === 'online') {
    if (state.net.isHost) {
      broadcastFromHost(payload);
    } else {
      sendToHost({ type: 'chat', text: txt });
    }
  }
}
