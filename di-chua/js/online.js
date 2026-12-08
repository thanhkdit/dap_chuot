'use strict';

/* =======================================================================
   4. UNLIMITED PEERJS P2P MULTI-USER TEMPLE HALL (Host + Guest + Migration)
   No hard player cap: accepts every incoming connection cleanly!
   ======================================================================= */
const net = {
  peer: null,
  isHost: false,
  connected: false,
  hostConn: null,
  guestConns: new Map(), // peerId -> DataConnection (unlimited)
  reconnectTimer: null,
  lastPosSent: 0,
  myPeerId: ''
};

function setNetBadge(status, label) {
  netDot.className = 'net-dot' + (status === 'online' ? ' online' : (status === 'offline' ? ' offline' : ''));
  netLabel.textContent = label;
}

function cleanupP2P() {
  if (net.reconnectTimer) {
    clearTimeout(net.reconnectTimer);
    net.reconnectTimer = null;
  }
  net.guestConns.forEach(conn => {
    try { conn.close(); } catch (e) { /* ignore */ }
  });
  net.guestConns.clear();
  if (net.hostConn) {
    try { net.hostConn.close(); } catch (e) { /* ignore */ }
    net.hostConn = null;
  }
  if (net.peer) {
    try { net.peer.destroy(); } catch (e) { /* ignore */ }
    net.peer = null;
  }
  net.isHost = false;
  net.connected = false;
  state.remotePeers.clear();
  updateHUD(true);
}

function getMyPublicPayload() {
  return {
    id: net.myPeerId || state.session.sessionId,
    nickname: state.session.nickname,
    avatarId: state.session.avatarId,
    nx: Number(state.player.nx.toFixed(4)),
    ny: Number(state.player.ny.toFixed(4)),
    facing: state.player.facing
  };
}

function broadcastFromHost(msg, excludePeerId) {
  if (!net.isHost) return;
  net.guestConns.forEach((conn, pid) => {
    if (pid === excludePeerId) return;
    if (conn && conn.open) {
      try { conn.send(msg); } catch (e) { /* ignore */ }
    }
  });
}

function sendToNetwork(msg) {
  if (net.isHost) {
    broadcastFromHost(msg, null);
  } else if (net.hostConn && net.hostConn.open) {
    try { net.hostConn.send(msg); } catch (e) { /* ignore */ }
  }
}

function upsertRemotePeer(p) {
  if (!p || !p.id || p.id === net.myPeerId) return;
  let existing = state.remotePeers.get(p.id);
  if (!existing) {
    existing = {
      id: p.id,
      nickname: p.nickname || 'Khách hành hương',
      avatarId: p.avatarId || 'spiky-boy',
      nx: typeof p.nx === 'number' ? p.nx : 0.5,
      ny: typeof p.ny === 'number' ? p.ny : 0.78,
      targetNx: typeof p.nx === 'number' ? p.nx : 0.5,
      targetNy: typeof p.ny === 'number' ? p.ny : 0.78,
      facing: p.facing || 1,
      walkPhase: 0,
      bowTimer: 0,
      bubbleText: '',
      bubbleTimer: 0
    };
    state.remotePeers.set(p.id, existing);
  } else {
    if (p.nickname) existing.nickname = p.nickname;
    if (p.avatarId) existing.avatarId = p.avatarId;
    if (typeof p.nx === 'number') existing.targetNx = p.nx;
    if (typeof p.ny === 'number') existing.targetNy = p.ny;
    if (p.facing) existing.facing = p.facing;
  }
  updateHUD(true);
}

function handleRemoteEvent(msg) {
  if (!msg || !msg.type) return;

  if (msg.type === 'world_state') {
    if (Array.isArray(msg.peers)) {
      for (let i = 0; i < msg.peers.length; i++) {
        upsertRemotePeer(msg.peers[i]);
      }
    }
    if (msg.altarState) {
      for (const k of Object.keys(msg.altarState)) {
        if (state.altarState[k]) Object.assign(state.altarState[k], msg.altarState[k]);
      }
    }
    return;
  }

  if (msg.type === 'peer_join' || msg.type === 'peer_profile') {
    const isNew = !state.remotePeers.has(msg.peer.id);
    upsertRemotePeer(msg.peer);
    if (msg.type === 'peer_join' && isNew && msg.peer.id !== net.myPeerId) {
      pushFeed(`🏮 ${msg.peer.nickname} vừa bước vào sảnh chùa!`);
    }
    return;
  }

  if (msg.type === 'peer_leave') {
    const left = state.remotePeers.get(msg.id);
    if (left) {
      state.remotePeers.delete(msg.id);
      pushFeed(`👋 ${left.nickname} đã rời sảnh chùa.`);
      updateHUD(true);
    }
    return;
  }

  if (msg.type === 'peer_move') {
    upsertRemotePeer(msg);
    return;
  }

  if (msg.type === 'peer_action') {
    const peer = state.remotePeers.get(msg.id);
    if (peer) {
      if (msg.bow) peer.bowTimer = 1.4;
      if (msg.bubble) {
        peer.bubbleText = msg.bubble;
        peer.bubbleTimer = 2.8;
      }
    }
    if (msg.actionKind === 'woodfish') {
      audio.playWoodblock(true);
      if (peer) {
        spawnPopup(peer.nx * state.width, peer.ny * state.height - 52, 'CỐC! +1', '#fde047');
      }
    } else if (msg.actionKind === 'bell') {
      audio.playTempleBell(true);
      triggerBellWave();
      pushFeed(`🔔 ${msg.nickname} vừa thỉnh chuông chùa!`);
    } else if (msg.actionKind === 'offering') {
      applyOfferingVisualToAltar(msg.areaId, msg.offeringId);
      pushFeed(`${msg.icon || '🪔'} ${msg.nickname} vừa ${msg.label} tại ${msg.areaName}!`);
    } else if (msg.actionKind === 'prayer') {
      triggerAltarBurst(msg.areaId, msg.fxColor || '#fde047', msg.comic || 'TÂM AN!');
      pushFeed(`${msg.icon || '🙏'} ${msg.nickname} vừa ${msg.label} tại ${msg.areaName}!`);
    } else if (msg.actionKind === 'fortune') {
      pushFeed(`🎋 ${msg.nickname} vừa xin được ${msg.label}!`);
    }
  }
}

function setupHostConnection(conn) {
  conn.on('open', () => {
    // No hard cap: welcome every incoming pilgrim!
    net.guestConns.set(conn.peer, conn);
    const allPeers = [getMyPublicPayload()];
    state.remotePeers.forEach(p => {
      allPeers.push({
        id: p.id,
        nickname: p.nickname,
        avatarId: p.avatarId,
        nx: p.nx,
        ny: p.ny,
        facing: p.facing
      });
    });
    try {
      conn.send({ type: 'world_state', peers: allPeers, altarState: state.altarState });
    } catch (e) { /* ignore */ }
    updateHUD(true);
  });

  conn.on('data', (data) => {
    if (!data || typeof data !== 'object') return;
    if (data.type === 'peer_join' || data.type === 'peer_profile') {
      data.peer.id = conn.peer;
      handleRemoteEvent(data);
      broadcastFromHost(data, conn.peer);
    } else if (data.type === 'peer_move') {
      data.id = conn.peer;
      handleRemoteEvent(data);
      broadcastFromHost(data, conn.peer);
    } else if (data.type === 'peer_action') {
      data.id = conn.peer;
      handleRemoteEvent(data);
      broadcastFromHost(data, conn.peer);
    }
  });

  const onDrop = () => {
    net.guestConns.delete(conn.peer);
    const leaveMsg = { type: 'peer_leave', id: conn.peer };
    handleRemoteEvent(leaveMsg);
    broadcastFromHost(leaveMsg, conn.peer);
  };
  conn.on('close', onDrop);
  conn.on('error', onDrop);
}

function connectAsGuest(hallHostId) {
  if (typeof Peer === 'undefined') {
    setNetBadge('offline', 'Chế độ Offline');
    return;
  }
  const guestPeer = new Peer(undefined, { debug: 0 });
  net.peer = guestPeer;
  net.isHost = false;

  guestPeer.on('open', (id) => {
    net.myPeerId = id;
    const conn = guestPeer.connect(hallHostId, { reliable: true });
    net.hostConn = conn;

    conn.on('open', () => {
      net.connected = true;
      setNetBadge('online', 'Online P2P (Sảnh chung)');
      try {
        conn.send({ type: 'peer_join', peer: getMyPublicPayload() });
      } catch (e) { /* ignore */ }
      updateHUD(true);
    });

    conn.on('data', (data) => handleRemoteEvent(data));

    const onHostLost = () => {
      if (!net.connected) return;
      net.connected = false;
      setNetBadge('connecting', 'Đang chuyển chủ sảnh...');
      showToast('🔄 Chủ sảnh vừa rời đi — đang tự động kết nối lại sảnh!', 2.6);
      scheduleHallReconnect(hallHostId);
    };
    conn.on('close', onHostLost);
    conn.on('error', onHostLost);
  });

  guestPeer.on('error', () => {
    setNetBadge('offline', 'Offline (Tự do đi chùa)');
    scheduleHallReconnect(hallHostId);
  });
}

function scheduleHallReconnect(hallHostId) {
  if (net.reconnectTimer) clearTimeout(net.reconnectTimer);
  const delay = 500 + Math.random() * 900;
  net.reconnectTimer = setTimeout(() => {
    if (PEER_PREFIX + state.templeId === hallHostId) {
      joinOnlineHall(state.templeId);
    }
  }, delay);
}

function joinOnlineHall(templeId) {
  cleanupP2P();
  if (typeof Peer === 'undefined' || !navigator.onLine) {
    setNetBadge('offline', 'Offline (Tự do đi chùa)');
    return;
  }

  const hallHostId = PEER_PREFIX + templeId;
  setNetBadge('connecting', 'Đang vào sảnh Online...');

  try {
    const hostAttempt = new Peer(hallHostId, { debug: 0 });
    net.peer = hostAttempt;

    hostAttempt.on('open', (id) => {
      net.myPeerId = id;
      net.isHost = true;
      net.connected = true;
      setNetBadge('online', 'Online P2P (Chủ sảnh)');
      updateHUD(true);
    });

    hostAttempt.on('connection', (conn) => {
      setupHostConnection(conn);
    });

    hostAttempt.on('error', (err) => {
      if (err && err.type === 'unavailable-id') {
        // Hall host already exists => join as Guest!
        try { hostAttempt.destroy(); } catch (e) { /* ignore */ }
        net.peer = null;
        connectAsGuest(hallHostId);
      } else {
        setNetBadge('offline', 'Offline (Tự do đi chùa)');
      }
    });
  } catch (e) {
    setNetBadge('offline', 'Offline (Tự do đi chùa)');
  }
}
