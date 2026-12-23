'use strict';

/* =========================================================================
   SÀN NHẢY XÓM TRỌ — SOLO ONLINE MULTIPLAYER (MAX 3 PLAYERS / ROOM)
   - Zero-setup WebRTC P2P via PeerJS (runs cleanly on GitHub Pages)
   - Up to 3 real players per room (Host + up to 2 Guests)
   - Shared Host-generated arrow chart for 100% fair zero-lag rhythm battles
   - Real-time score, judgement, dance animation, Fever aura & chat sync
   ========================================================================= */

const MAX_ONLINE_PLAYERS = 3;

const PRESET_ONLINE_ROOMS = [
  { key: '1', icon: '☕', name: 'Phòng 1', desc: 'Tập Sự Chill' },
  { key: '2', icon: '🏮', name: 'Phòng 2', desc: 'Sân Thượng' },
  { key: '3', icon: '🪩', name: 'Phòng 3', desc: 'Quán Net 2006' },
  { key: '4', icon: '⚡', name: 'Phòng 4', desc: 'Cao Thế 220V' },
  { key: '5', icon: '🔥', name: 'Phòng 5', desc: 'Solo Tự Do' }
];

const Online = (function () {
  const net = {
    active: false,
    connected: false,
    isHost: false,
    roomKey: '',
    mySlot: 0,
    peer: null,
    hostConn: null,
    guestConns: new Map(), // peerId -> { conn, slot }
    slots: [null, null, null], // 3 slots max
    songId: 'ca-phe-sua',
    mode: '4k',
    inMatch: false,
    chatLog: []
  };

  function sanitizeHost(host) {
    const clean = String(host || 'local')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 26);
    return clean || 'local';
  }

  function getRoomPeerId(roomKey) {
    return 'kg2000-sannhay-v1-' + sanitizeHost(window.location.hostname) + '-' + roomKey;
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, function (ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
    });
  }

  function getMyName() {
    const raw = DOM.playerNameInput ? DOM.playerNameInput.value : saveData.playerName;
    const clean = String(raw || '').trim().slice(0, 14) || 'Vũ Công';
    saveData.playerName = clean;
    persistSaveData();
    return clean;
  }

  function getConnectedCount() {
    let n = 0;
    for (let i = 0; i < MAX_ONLINE_PLAYERS; i++) {
      if (net.slots[i] && net.slots[i].connected) n++;
    }
    return n;
  }

  function cleanup() {
    net.guestConns.forEach(function (entry) {
      try { if (entry && entry.conn) entry.conn.close(); } catch (e) {}
    });
    net.guestConns.clear();
    try { if (net.hostConn) net.hostConn.close(); } catch (e) {}
    try { if (net.peer) net.peer.destroy(); } catch (e) {}
    net.hostConn = null;
    net.peer = null;
    net.active = false;
    net.connected = false;
    net.isHost = false;
    net.roomKey = '';
    net.mySlot = 0;
    net.slots = [null, null, null];
    net.inMatch = false;
    net.chatLog = [];
    game.isOnline = false;
    updateTopOnlineBar();
  }

  function broadcastFromHost(msg, excludePeerId) {
    if (!net.isHost) return;
    net.guestConns.forEach(function (entry, pid) {
      if (excludePeerId && pid === excludePeerId) return;
      if (entry && entry.conn && entry.conn.open) {
        try { entry.conn.send(msg); } catch (e) {}
      }
    });
  }

  function sendToHost(msg) {
    if (net.isHost) return;
    if (net.hostConn && net.hostConn.open) {
      try { net.hostConn.send(msg); } catch (e) {}
    }
  }

  function buildRoomSnapshot() {
    return {
      type: 'room_state',
      roomKey: net.roomKey,
      songId: net.songId,
      mode: net.mode,
      inMatch: net.inMatch,
      slots: net.slots.map(function (s) {
        if (!s || !s.connected) return null;
        return {
          slot: s.slot,
          name: s.name,
          charId: s.charId,
          isHost: s.isHost,
          ready: !!s.ready,
          connected: true
        };
      })
    };
  }

  /* -----------------------------------------------------------------------
     INVITE LINK & ALERTS
     ----------------------------------------------------------------------- */
  function getInviteUrl() {
    try {
      const u = new URL(window.location.href);
      u.searchParams.set('room', net.roomKey);
      return u.toString();
    } catch (e) {
      return window.location.href;
    }
  }

  function copyInviteLink() {
    if (!net.roomKey) return;
    const url = getInviteUrl();
    SoundFX.playUiClick();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () {
        showStageToast('🔗 Đã copy link mời Phòng ' + net.roomKey + ' (tối đa 3 người)!', 3200);
      }).catch(function () {
        showStageToast('🔗 Mã phòng: ' + net.roomKey + ' — Nhắn bạn nhập mã này!', 3500);
      });
    } else {
      showStageToast('🔗 Mã phòng: ' + net.roomKey + ' — Nhắn bạn nhập mã này!', 3500);
    }
  }

  function showAlert(tag, title, msg) {
    SoundFX.stopSong();
    cleanup();
    game.phase = 'lobby';
    DOM.lobbyOverlay.classList.add('hidden');
    DOM.roomOverlay.classList.add('hidden');
    DOM.pauseOverlay.classList.add('hidden');
    DOM.resultOverlay.classList.add('hidden');
    DOM.alertTag.textContent = tag || '⚠️ THÔNG BÁO PHÒNG';
    DOM.alertTitle.textContent = title || 'MẤT KẾT NỐI';
    DOM.alertMsg.innerHTML = msg || '';
    DOM.alertOverlay.classList.remove('hidden');
    document.body.classList.add('overlay-open');
  }

  /* -----------------------------------------------------------------------
     CHAT INSIDE WAITING ROOM
     ----------------------------------------------------------------------- */
  function appendChat(entry) {
    net.chatLog.push(entry);
    if (net.chatLog.length > 40) net.chatLog.shift();
    if (!DOM.roomChatMessages) return;
    const div = document.createElement('div');
    div.className = 'rc-msg' + (entry.isSys ? ' rc-sys' : '');
    if (entry.isSys) {
      div.textContent = entry.text;
    } else {
      div.innerHTML =
        '<span class="rc-sender" style="color:' + escapeHtml(entry.color || '#0369a1') + '">' +
          escapeHtml(entry.sender) + ':</span>' +
        '<span>' + escapeHtml(entry.text) + '</span>';
    }
    DOM.roomChatMessages.appendChild(div);
    DOM.roomChatMessages.scrollTop = DOM.roomChatMessages.scrollHeight;
  }

  function sendChat(text) {
    const clean = String(text || '').trim().slice(0, 120);
    if (!clean || !net.connected) return;
    const me = net.slots[net.mySlot];
    const ch = getCharById(me ? me.charId : saveData.selectedCharId);
    const payload = {
      type: 'chat',
      slot: net.mySlot,
      sender: (me ? me.name : getMyName()) + ' (P' + (net.mySlot + 1) + ')',
      color: ch.shirt || '#0369a1',
      text: clean
    };
    appendChat(payload);
    if (net.isHost) {
      broadcastFromHost(payload);
    } else {
      sendToHost(payload);
    }
  }

  /* -----------------------------------------------------------------------
     TOP BAR & WAITING ROOM UI SYNC
     ----------------------------------------------------------------------- */
  function updateTopOnlineBar() {
    const show = net.active && !!net.roomKey;
    if (DOM.topRoomPill) {
      DOM.topRoomPill.classList.toggle('hidden', !show);
      if (show) {
        DOM.topRoomPill.textContent = '🌐 P.' + net.roomKey + ' (' + getConnectedCount() + '/3)';
      }
    }
    if (DOM.btnTopCopy) {
      DOM.btnTopCopy.classList.toggle('hidden', !show);
    }
  }

  function syncRoomUI() {
    updateTopOnlineBar();
    if (!net.active) return;

    const cnt = getConnectedCount();
    const song = getSongById(net.songId);
    DOM.roomTagPill.textContent = '🌐 PHÒNG ' + net.roomKey + ' • ' + cnt + '/' + MAX_ONLINE_PLAYERS + ' NGƯỜI';
    DOM.roomTitle.textContent = net.isHost
      ? (cnt >= 2 ? 'ĐÃ CÓ ĐỐI THỦ — SẴN SÀNG LÊN SÀN!' : 'ĐANG CHỜ ĐỐI THỦ VÀO PHÒNG...')
      : (net.connected ? 'ĐÃ VÀO PHÒNG ' + net.roomKey + ' — CHỜ CHỦ PHÒNG!' : 'ĐANG KẾT NỐI P2P...');

    // Render 3 Player Slots
    let html = '';
    for (let i = 0; i < MAX_ONLINE_PLAYERS; i++) {
      const s = net.slots[i];
      if (s && s.connected) {
        const ch = getCharById(s.charId);
        const isMe = i === net.mySlot;
        const stCls = s.isHost ? 'st-host' : (s.ready ? 'st-ready' : 'st-wait');
        const stTxt = s.isHost ? '👑 Chủ phòng' : (s.ready ? '✅ Sẵn sàng' : '⏳ Chưa sẵn sàng');
        html +=
          '<div class="room-slot-card' + (isMe ? ' is-me' : '') + '">' +
            '<div class="rslot-av">' + ch.avatarSVG + '</div>' +
            '<div class="rslot-info">' +
              '<div class="rslot-name">P' + (i + 1) + ' • ' + escapeHtml(s.name) + (isMe ? ' (Bạn)' : '') + '</div>' +
              '<div class="rslot-sub">' + escapeHtml(ch.name) + '</div>' +
              '<span class="rslot-status ' + stCls + '">' + stTxt + '</span>' +
            '</div>' +
          '</div>';
      } else {
        html +=
          '<div class="room-slot-card empty">' +
            '<div class="rslot-av empty-av">?</div>' +
            '<div class="rslot-info">' +
              '<div class="rslot-name">Slot P' + (i + 1) + ' đang trống</div>' +
              '<div class="rslot-sub">Tối đa 3 người / phòng</div>' +
              '<span class="rslot-status">Mời bạn vào Phòng ' + escapeHtml(net.roomKey) + '</span>' +
            '</div>' +
          '</div>';
      }
    }
    DOM.roomSlotsGrid.innerHTML = html;

    // Song & Mode display (interactive for Host, read-only for Guests)
    DOM.roomRoleHint.textContent = net.isHost ? '👑 Chủ Phòng chọn bài & bắt đầu' : '🎧 Chủ Phòng đang chọn bài';
    DOM.roomSongTitle.textContent = song.icon + ' ' + song.title;
    DOM.roomSongMeta.textContent = song.bpm + ' BPM • ' + song.stars + ' • ' + song.stageName;
    DOM.btnRoomSongPrev.disabled = !net.isHost;
    DOM.btnRoomSongNext.disabled = !net.isHost;

    const modeBtns = DOM.roomModeRow.querySelectorAll('.opt-btn');
    for (let i = 0; i < modeBtns.length; i++) {
      modeBtns[i].classList.toggle('active', modeBtns[i].dataset.mode === net.mode);
      modeBtns[i].disabled = !net.isHost;
    }

    // Character picker inside Waiting Room (every player picks freely!)
    const myChar = (net.slots[net.mySlot] && net.slots[net.mySlot].charId) || saveData.selectedCharId;
    DOM.roomCharGrid.innerHTML = CHARACTERS.map(function (ch) {
      return (
        '<button type="button" class="char-btn' + (ch.id === myChar ? ' selected' : '') + '" data-char="' + ch.id + '">' +
          ch.avatarSVG +
          '<span class="char-lbl">' + ch.shortName + '</span>' +
        '</button>'
      );
    }).join('');

    // Action CTA: Host Start vs Guest Ready
    if (net.isHost) {
      DOM.btnRoomStart.classList.remove('hidden');
      DOM.btnRoomReady.classList.add('hidden');
      let allGuestsReady = true;
      for (let i = 1; i < MAX_ONLINE_PLAYERS; i++) {
        if (net.slots[i] && net.slots[i].connected && !net.slots[i].ready) {
          allGuestsReady = false;
        }
      }
      const canStart = cnt >= 2;
      DOM.btnRoomStart.disabled = !canStart;
      if (!canStart) {
        DOM.btnRoomStart.textContent = '⏳ CHỜ THÊM BẠN VÀO PHÒNG (1/3)';
      } else if (allGuestsReady) {
        DOM.btnRoomStart.textContent = '🚀 BẮT ĐẦU SOLO ONLINE (' + cnt + '/3)!';
      } else {
        DOM.btnRoomStart.textContent = '🚀 BẮT ĐẦU NGAY (' + cnt + '/3 • Chờ Sẵn Sàng)';
      }
    } else {
      DOM.btnRoomStart.classList.add('hidden');
      DOM.btnRoomReady.classList.remove('hidden');
      const me = net.slots[net.mySlot];
      const isReady = !!(me && me.ready);
      DOM.btnRoomReady.textContent = isReady ? '⏳ HỦY SẴN SÀNG' : '✅ SẴN SÀNG NHẢY!';
      DOM.btnRoomReady.className = 'candy-btn soft-shadow ' + (isReady ? 'candy-orange' : 'candy-green');
    }

    // Update live stage preview behind Waiting Room so friends see each other grooving!
    game.song = song;
    game.mode = net.mode;
    game.chanceOn = net.mode === 'chance';
    if (typeof buildOnlineDancers === 'function') {
      buildOnlineDancers();
    }
    updateHUD(true);
  }

  /* -----------------------------------------------------------------------
     JOIN / CREATE ROOM (HOST OR GUEST AUTOMATICALLY)
     ----------------------------------------------------------------------- */
  function joinRoom(roomKey) {
    SoundFX.unlock();
    SoundFX.playUiClick();
    cleanup();

    if (typeof window.Peer !== 'function') {
      showAlert(
        '⚠️ KHÔNG TẢI ĐƯỢC PEERJS',
        'CHƯA KẾT NỐI ĐƯỢC MẠNG P2P',
        'Trình duyệt đang offline hoặc chặn PeerJS CDN. Bạn có thể chuyển sang tab <b>🎮 Chơi Ngay</b> để nhảy Solo hoặc Đấu AI 3P!'
      );
      return;
    }

    const cleanKey = String(roomKey || '1').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 10) || '1';
    const myName = getMyName();

    net.active = true;
    net.connected = false;
    net.isHost = false;
    net.roomKey = cleanKey;
    net.songId = saveData.selectedSongId || 'ca-phe-sua';
    net.mode = saveData.mode || '4k';
    net.slots = [null, null, null];
    net.chatLog = [];
    game.isOnline = true;
    game.phase = 'room';

    DOM.roomChatMessages.innerHTML = '';
    DOM.lobbyOverlay.classList.add('hidden');
    DOM.pauseOverlay.classList.add('hidden');
    DOM.resultOverlay.classList.add('hidden');
    DOM.alertOverlay.classList.add('hidden');
    DOM.roomOverlay.classList.remove('hidden');
    document.body.classList.add('overlay-open');

    DOM.roomTagPill.textContent = '🔄 ĐANG VÀO PHÒNG ' + cleanKey + '...';
    DOM.roomTitle.textContent = 'ĐANG KẾT NỐI WEBRTC P2P...';
    DOM.roomSlotsGrid.innerHTML = '';
    DOM.btnRoomStart.classList.add('hidden');
    DOM.btnRoomReady.classList.add('hidden');
    updateTopOnlineBar();

    const hostPeerId = getRoomPeerId(cleanKey);
    const peer = new window.Peer(hostPeerId, { debug: 0 });
    net.peer = peer;

    peer.on('open', function (id) {
      if (net.peer !== peer) return;
      net.isHost = true;
      net.connected = true;
      net.mySlot = 0;
      net.slots[0] = {
        slot: 0,
        peerId: id,
        name: myName,
        charId: saveData.selectedCharId || 'ty',
        isHost: true,
        ready: true,
        connected: true
      };
      appendChat({ isSys: true, text: '👑 Bạn đã mở Phòng ' + cleanKey + ' (tối đa 3 người). Bấm Copy Link Mời gửi bạn bè nhé!' });
      SoundFX.playJudge('GREAT', 1);
      syncRoomUI();
    });

    peer.on('connection', function (conn) {
      if (net.peer !== peer) return;
      handleIncomingGuest(conn);
    });

    peer.on('error', function (err) {
      if (net.peer !== peer) return;
      if (err && err.type === 'unavailable-id') {
        try { peer.destroy(); } catch (e) {}
        net.peer = null;
        connectAsGuest(cleanKey, hostPeerId, myName);
      } else {
        showAlert(
          '⚠️ LỖI KẾT NỐI P2P',
          'KHÔNG MỞ ĐƯỢC PHÒNG ' + cleanKey,
          'Mạng hiện tại có thể chặn WebRTC hoặc đang chập chờn. Hãy thử phòng khác hoặc chơi chế độ Đấu AI nhé!'
        );
      }
    });
  }

  function handleIncomingGuest(conn) {
    conn.on('open', function () {
      if (net.inMatch) {
        try { conn.send({ type: 'full', reason: 'playing' }); } catch (e) {}
        setTimeout(function () { try { conn.close(); } catch (e) {} }, 250);
        return;
      }

      let freeSlot = -1;
      for (let i = 1; i < MAX_ONLINE_PLAYERS; i++) {
        if (!net.slots[i] || !net.slots[i].connected) {
          freeSlot = i;
          break;
        }
      }

      if (freeSlot === -1) {
        try { conn.send({ type: 'full', reason: 'full' }); } catch (e) {}
        setTimeout(function () { try { conn.close(); } catch (e) {} }, 250);
        return;
      }

      const defaultChars = ['ty', 'na', 'ba', 'ga'];
      net.slots[freeSlot] = {
        slot: freeSlot,
        peerId: conn.peer,
        name: 'Vũ Công ' + (freeSlot + 1),
        charId: defaultChars[freeSlot % defaultChars.length],
        isHost: false,
        ready: false,
        connected: true
      };
      net.guestConns.set(conn.peer, { conn: conn, slot: freeSlot });

      try {
        conn.send({ type: 'welcome', slot: freeSlot, room: buildRoomSnapshot() });
      } catch (e) {}

      SoundFX.playJudge('GREAT', 1);
      broadcastFromHost(buildRoomSnapshot());
      syncRoomUI();
    });

    conn.on('data', function (msg) {
      if (!msg || typeof msg !== 'object') return;
      const entry = net.guestConns.get(conn.peer);
      if (!entry) return;
      const sObj = net.slots[entry.slot];
      if (!sObj) return;

      if (msg.type === 'hello' || msg.type === 'profile') {
        if (msg.name) sObj.name = String(msg.name).trim().slice(0, 14) || ('Vũ Công ' + (entry.slot + 1));
        if (msg.charId) sObj.charId = getCharById(msg.charId).id;
        broadcastFromHost(buildRoomSnapshot());
        syncRoomUI();
        if (msg.type === 'hello') {
          const joinTxt = '🎉 ' + sObj.name + ' (P' + (entry.slot + 1) + ') vừa vào phòng!';
          appendChat({ isSys: true, text: joinTxt });
          showStageToast(joinTxt, 2400);
          broadcastFromHost({ type: 'chat_sys', text: joinTxt }, conn.peer);
        }
        return;
      }

      if (msg.type === 'ready') {
        sObj.ready = !!msg.ready;
        broadcastFromHost(buildRoomSnapshot());
        syncRoomUI();
        return;
      }

      if (msg.type === 'chat') {
        const clean = String(msg.text || '').trim().slice(0, 120);
        if (!clean) return;
        const ch = getCharById(sObj.charId);
        const payload = {
          type: 'chat',
          slot: entry.slot,
          sender: sObj.name + ' (P' + (entry.slot + 1) + ')',
          color: ch.shirt,
          text: clean
        };
        appendChat(payload);
        broadcastFromHost(payload, conn.peer);
        return;
      }

      if (msg.type === 'turn_update') {
        const relay = Object.assign({}, msg, { slot: entry.slot });
        applyRemoteTurnUpdate(relay);
        broadcastFromHost(relay, conn.peer);
        return;
      }

      if (msg.type === 'fever_on') {
        const relay = { type: 'fever_on', slot: entry.slot };
        applyRemoteFever(entry.slot);
        broadcastFromHost(relay, conn.peer);
        return;
      }

      if (msg.type === 'match_finish') {
        const relay = Object.assign({}, msg, { slot: entry.slot });
        applyRemoteMatchFinish(relay);
        broadcastFromHost(relay, conn.peer);
        return;
      }
    });

    const onDrop = function () {
      const entry = net.guestConns.get(conn.peer);
      if (!entry) return;
      const leftName = net.slots[entry.slot] ? net.slots[entry.slot].name : ('P' + (entry.slot + 1));
      net.guestConns.delete(conn.peer);
      net.slots[entry.slot] = null;

      const txt = '👋 ' + leftName + ' đã rời phòng.';
      appendChat({ isSys: true, text: txt });
      showStageToast(txt, 2600);
      broadcastFromHost({ type: 'chat_sys', text: txt });
      broadcastFromHost(buildRoomSnapshot());
      if (game.phase === 'room') {
        syncRoomUI();
      } else {
        updateTopOnlineBar();
      }
    };

    conn.on('close', onDrop);
    conn.on('error', onDrop);
  }

  function connectAsGuest(roomKey, hostPeerId, myName) {
    const guestPeer = new window.Peer(undefined, { debug: 0 });
    net.peer = guestPeer;
    net.isHost = false;

    guestPeer.on('open', function () {
      if (net.peer !== guestPeer) return;
      DOM.roomTagPill.textContent = '⚡ ĐANG BẮT TAY PHÒNG ' + roomKey + '...';
      DOM.roomTitle.textContent = 'ĐÃ TÌM THẤY CHỦ PHÒNG!';

      const conn = guestPeer.connect(hostPeerId, { reliable: true });
      net.hostConn = conn;

      conn.on('open', function () {
        if (net.hostConn !== conn) return;
        net.connected = true;
        try {
          conn.send({ type: 'hello', name: myName, charId: saveData.selectedCharId || 'ty' });
        } catch (e) {}
      });

      conn.on('data', function (msg) {
        handleGuestMessage(msg);
      });

      const onHostLost = function () {
        if (net.hostConn !== conn) return;
        if (!net.active) return;
        showAlert(
          '🔌 MẤT KẾT NỐI',
          'CHỦ PHÒNG ĐÃ RỜI PHÒNG',
          'Chủ phòng ' + escapeHtml(roomKey) + ' vừa thoát ra. Bạn có thể quay về sảnh để mở lại phòng này hoặc vào phòng khác!'
        );
      };
      conn.on('close', onHostLost);
      conn.on('error', onHostLost);
    });

    guestPeer.on('error', function () {
      if (net.peer !== guestPeer) return;
      showAlert(
        '⚠️ KHÔNG VÀO ĐƯỢC PHÒNG',
        'PHÒNG KHÔNG PHẢN HỒI',
        'Chủ phòng ' + escapeHtml(roomKey) + ' có thể vừa đóng. Hãy quay về sảnh chọn phòng khác nhé!'
      );
    });
  }

  function handleGuestMessage(msg) {
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'full') {
      const playing = msg.reason === 'playing';
      showAlert(
        playing ? '💃 PHÒNG ĐANG NHẢY' : '🚫 PHÒNG ĐÃ ĐỦ 3/3 NGƯỜI',
        playing ? 'PHÒNG NÀY ĐANG TRONG TRẬN!' : 'PHÒNG ĐÃ ĐẦY (TỐI ĐA 3 NGƯỜI)',
        playing
          ? 'Các vũ công trong phòng đang nhảy dở bài nhạc. Bạn hãy thử vào phòng khác hoặc chờ một chút nhé!'
          : 'Mỗi phòng Solo Online tối đa <b>3 người</b>. Hãy chọn phòng trống khác hoặc tạo mã phòng riêng!'
      );
      return;
    }

    if (msg.type === 'welcome') {
      net.mySlot = msg.slot || 1;
      applyRoomSnapshot(msg.room);
      SoundFX.playJudge('GREAT', 1);
      appendChat({ isSys: true, text: '🎉 Đã vào Phòng ' + net.roomKey + ' ở vị trí P' + (net.mySlot + 1) + '! Bấm Sẵn sàng khi bạn đã chọn xong vũ công.' });
      return;
    }

    if (msg.type === 'room_state') {
      applyRoomSnapshot(msg);
      return;
    }

    if (msg.type === 'chat') {
      appendChat(msg);
      return;
    }

    if (msg.type === 'chat_sys') {
      if (msg.text) {
        appendChat({ isSys: true, text: String(msg.text).slice(0, 140) });
        showStageToast(String(msg.text).slice(0, 80), 2200);
      }
      return;
    }

    if (msg.type === 'match_start') {
      net.inMatch = true;
      if (Array.isArray(msg.slots)) net.slots = msg.slots;
      net.songId = msg.songId || net.songId;
      net.mode = msg.mode || net.mode;
      if (typeof startOnlineMatch === 'function') {
        startOnlineMatch(msg);
      }
      return;
    }

    if (msg.type === 'turn_update') {
      applyRemoteTurnUpdate(msg);
      return;
    }

    if (msg.type === 'fever_on') {
      applyRemoteFever(msg.slot);
      return;
    }

    if (msg.type === 'match_finish') {
      applyRemoteMatchFinish(msg);
      return;
    }

    if (msg.type === 'back_to_room') {
      net.inMatch = false;
      applyRoomSnapshot(msg.room);
      returnToWaitingRoom(false);
    }
  }

  function applyRoomSnapshot(room) {
    if (!room) return;
    if (room.songId) net.songId = room.songId;
    if (room.mode) net.mode = room.mode;
    net.inMatch = !!room.inMatch;
    if (Array.isArray(room.slots)) {
      for (let i = 0; i < MAX_ONLINE_PLAYERS; i++) {
        net.slots[i] = room.slots[i] || null;
      }
    }
    if (game.phase === 'room') syncRoomUI();
    else updateTopOnlineBar();
  }

  /* -----------------------------------------------------------------------
     HOST & GUEST ROOM ACTIONS
     ----------------------------------------------------------------------- */
  function hostCycleSong(delta) {
    if (!net.isHost || !net.connected) return;
    let idx = 0;
    for (let i = 0; i < SONGS.length; i++) {
      if (SONGS[i].id === net.songId) { idx = i; break; }
    }
    idx = (idx + delta + SONGS.length) % SONGS.length;
    net.songId = SONGS[idx].id;
    saveData.selectedSongId = net.songId;
    persistSaveData();
    SoundFX.playPreview(SONGS[idx]);
    broadcastFromHost(buildRoomSnapshot());
    syncRoomUI();
  }

  function hostSetMode(mode) {
    if (!net.isHost || !net.connected) return;
    net.mode = mode;
    saveData.mode = mode;
    persistSaveData();
    SoundFX.playUiClick();
    broadcastFromHost(buildRoomSnapshot());
    syncRoomUI();
  }

  function selectMyChar(charId) {
    const valid = getCharById(charId).id;
    saveData.selectedCharId = valid;
    persistSaveData();
    SoundFX.playUiClick();
    if (!net.active || !net.connected) return;
    if (net.slots[net.mySlot]) {
      net.slots[net.mySlot].charId = valid;
    }
    if (net.isHost) {
      broadcastFromHost(buildRoomSnapshot());
      syncRoomUI();
    } else {
      sendToHost({ type: 'profile', name: getMyName(), charId: valid });
      syncRoomUI();
    }
  }

  function toggleGuestReady() {
    if (!net.active || net.isHost || !net.connected) return;
    const me = net.slots[net.mySlot];
    if (!me) return;
    me.ready = !me.ready;
    SoundFX.playUiClick();
    sendToHost({ type: 'ready', ready: me.ready });
    syncRoomUI();
  }

  function hostLaunchMatch() {
    if (!net.active || !net.isHost || !net.connected) return;
    if (getConnectedCount() < 2) return;

    const song = getSongById(net.songId);
    const use8K = net.mode === '8k';
    const chanceOn = net.mode === 'chance';

    // Generate ONE identical fair arrow chart for all players in the room!
    const totalDanceTurns = song.totalMeasures - 1;
    const finishSet = new Set(song.finishMeasures || []);
    const serializedChart = [];
    for (let m = 1; m <= totalDanceTurns; m++) {
      const progress = (m - 1) / Math.max(1, totalDanceTurns - 1);
      const isFinish = finishSet.has(m);
      let level = Math.round(song.startLevel + progress * (song.maxLevel - song.startLevel));
      level = Math.max(1, Math.min(9, level));
      if (isFinish) {
        const finishMinLv = Math.min(6, song.maxLevel + 1);
        level = Math.min(9, Math.max(level, finishMinLv));
      }
      const arrows = generateTurnArrows(level, isFinish, use8K, chanceOn);
      serializedChart.push({
        m: m,
        lv: level,
        fin: isFinish ? 1 : 0,
        a: arrows.map(function (ar) { return ar.isReverse ? [ar.dir, 1] : [ar.dir, 0]; })
      });
    }

    net.inMatch = true;
    const payload = {
      type: 'match_start',
      songId: net.songId,
      mode: net.mode,
      chanceOn: chanceOn,
      chart: serializedChart,
      slots: buildRoomSnapshot().slots
    };

    broadcastFromHost(payload);
    if (typeof startOnlineMatch === 'function') {
      startOnlineMatch(payload);
    }
  }

  /* -----------------------------------------------------------------------
     IN-MATCH REALTIME SYNC (SCORES, JUDGEMENTS, MOVES, FEVER, FINISH)
     ----------------------------------------------------------------------- */
  function sendTurnUpdate(turn, kind, score, combo, perfectChain) {
    if (!net.active || !net.connected) return;
    const msg = {
      type: 'turn_update',
      slot: net.mySlot,
      kind: kind,
      level: turn ? turn.level : 1,
      fin: turn && turn.isFinish ? 1 : 0,
      score: score,
      combo: combo,
      pc: perfectChain
    };
    if (net.isHost) {
      broadcastFromHost(msg);
    } else {
      sendToHost(msg);
    }
  }

  function sendFeverOn() {
    if (!net.active || !net.connected) return;
    const msg = { type: 'fever_on', slot: net.mySlot };
    if (net.isHost) broadcastFromHost(msg);
    else sendToHost(msg);
  }

  function sendMatchFinish(summary) {
    if (!net.active || !net.connected) return;
    const msg = Object.assign({ type: 'match_finish', slot: net.mySlot }, summary);
    game.onlineResults[net.mySlot] = summary;
    if (net.isHost) broadcastFromHost(msg);
    else sendToHost(msg);
  }

  function applyRemoteTurnUpdate(msg) {
    if (!msg || typeof msg.slot !== 'number' || msg.slot === net.mySlot) return;
    let dancer = null;
    for (let i = 0; i < game.dancers.length; i++) {
      if (game.dancers[i].netSlot === msg.slot) {
        dancer = game.dancers[i];
        break;
      }
    }
    if (!dancer) return;

    const kind = msg.kind || 'COOL';
    const meta = JUDGE_META[kind] || JUDGE_META.COOL;
    dancer.score = msg.score || 0;
    dancer.combo = msg.combo || 0;
    dancer.perfectChain = msg.pc || 0;

    dancer.miniJudge.text = kind === 'PERFECT'
      ? (dancer.perfectChain >= 2 ? 'PERFECT x' + dancer.perfectChain : 'PERFECT!')
      : meta.label;
    dancer.miniJudge.color = meta.color;
    dancer.miniJudge.timer = 0.95;

    assignDancerMove(dancer, kind, msg.level || 1, !!msg.fin);
    if (kind === 'PERFECT') {
      spawnParticles(dancer.x, dancer.y - 52, 10, [dancer.charDef.glow, '#ffe600'], 50, 180, 2.5, 5.5, 300);
    } else if (kind === 'MISS') {
      const sideOff = dancer.x < VIEW_W * 0.5 ? -56 : 56;
      spawnStarburst(dancer.x + sideOff, dancer.y - 102, 'OẶC!', '#ffffff', '#ef4444');
    }
  }

  function applyRemoteFever(slot) {
    for (let i = 0; i < game.dancers.length; i++) {
      if (game.dancers[i].netSlot === slot) {
        game.dancers[i].auraAlpha = 1;
        game.dancers[i].mood = 'fever';
        game.dancers[i].moodTimer = 3.0;
        spawnParticles(game.dancers[i].x, game.dancers[i].y - 60, 14, ['#ffe600', '#ff3d8b', '#38e8ff'], 70, 220, 3, 6, 260);
        break;
      }
    }
  }

  function applyRemoteMatchFinish(msg) {
    if (!msg || typeof msg.slot !== 'number') return;
    game.onlineResults[msg.slot] = {
      score: msg.score || 0,
      grade: msg.grade || 'C',
      accuracy: msg.accuracy || 0,
      maxCombo: msg.maxCombo || 0,
      finished: true
    };
    for (let i = 0; i < game.dancers.length; i++) {
      if (game.dancers[i].netSlot === msg.slot) {
        game.dancers[i].score = msg.score || game.dancers[i].score;
        break;
      }
    }
    if (game.phase === 'result' && typeof renderOnlineResultStandings === 'function') {
      renderOnlineResultStandings();
    }
  }

  function returnToWaitingRoom(notifyRoom) {
    if (!net.active) {
      openLobby();
      return;
    }
    SoundFX.stopSong();
    net.inMatch = false;
    game.phase = 'room';
    // Reset Guest ready states for next round
    if (net.isHost) {
      for (let i = 1; i < MAX_ONLINE_PLAYERS; i++) {
        if (net.slots[i]) net.slots[i].ready = false;
      }
      if (notifyRoom) {
        broadcastFromHost({ type: 'back_to_room', room: buildRoomSnapshot() });
      }
    }
    DOM.pauseOverlay.classList.add('hidden');
    DOM.resultOverlay.classList.add('hidden');
    DOM.lobbyOverlay.classList.add('hidden');
    DOM.roomOverlay.classList.remove('hidden');
    document.body.classList.add('overlay-open');
    syncRoomUI();
  }

  function leaveRoom() {
    SoundFX.stopSong();
    cleanup();
    openLobby('online');
  }

  return {
    net: net,
    joinRoom: joinRoom,
    leaveRoom: leaveRoom,
    cleanup: cleanup,
    copyInviteLink: copyInviteLink,
    sendChat: sendChat,
    hostCycleSong: hostCycleSong,
    hostSetMode: hostSetMode,
    selectMyChar: selectMyChar,
    toggleGuestReady: toggleGuestReady,
    hostLaunchMatch: hostLaunchMatch,
    sendTurnUpdate: sendTurnUpdate,
    sendFeverOn: sendFeverOn,
    sendMatchFinish: sendMatchFinish,
    returnToWaitingRoom: returnToWaitingRoom,
    syncRoomUI: syncRoomUI,
    getConnectedCount: getConnectedCount
  };
})();
