(function (global) {
  'use strict';

  /* =========================================================================
     KHO GAME 2000 — SHARED REALTIME PLAYER PRESENCE (PeerJS P2P + Local Sync)
     - Theo dõi số người đang chơi từng game theo thời gian thực (zero-backend).
     - Lớp 1: localStorage + BroadcastChannel (đồng bộ tức thì giữa các tab, chạy cả offline).
     - Lớp 2: PeerJS Host/Guest tự bầu Hub + tự chuyển giao khi Host thoát (xuyên máy/online).
     ========================================================================= */

  const LOCAL_STORAGE_KEY = 'kg2000_presence_local_v1';
  const BROADCAST_NAME = 'kg2000_presence_bc_v1';
  const PEERJS_CDN = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
  const LOCAL_HEARTBEAT_MS = 4000;
  const LOCAL_TTL_MS = 12000;
  const P2P_HEARTBEAT_MS = 6000;
  const P2P_TTL_MS = 18000;

  let started = false;
  let peerScriptPromise = null;

  function sanitizeHost(host) {
    const clean = String(host || 'local')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 28);
    return clean || 'local';
  }

  function loadPeerJS() {
    if (typeof global.Peer === 'function') return Promise.resolve(global.Peer);
    if (peerScriptPromise) return peerScriptPromise;
    peerScriptPromise = new Promise((resolve) => {
      try {
        const existing = document.querySelector('script[src*="peerjs"]');
        if (existing) {
          let tries = 0;
          const wait = () => {
            if (typeof global.Peer === 'function') return resolve(global.Peer);
            if (++tries > 40) return resolve(null);
            setTimeout(wait, 150);
          };
          wait();
          return;
        }
        const s = document.createElement('script');
        s.src = PEERJS_CDN;
        s.async = true;
        s.onload = () => resolve(typeof global.Peer === 'function' ? global.Peer : null);
        s.onerror = () => resolve(null);
        document.head.appendChild(s);
      } catch (e) {
        resolve(null);
      }
    });
    return peerScriptPromise;
  }

  function start(options) {
    if (started) return;
    started = true;

    const opts = options || {};
    const gameId = opts.gameId || 'lobby';
    const onUpdate = typeof opts.onUpdate === 'function' ? opts.onUpdate : null;
    const clientId = 'c_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
    const hubPeerId = 'kg2000-portal-hub-v1-' + sanitizeHost(location.hostname);

    let disposed = false;
    let bc = null;
    let localCounts = {};
    let localTotal = 1;
    let p2pConnected = false;
    let p2pCounts = null;
    let p2pTotal = 0;

    // PeerJS state
    let peer = null;
    let isHost = false;
    let hostConn = null;
    const hostGuests = new Map(); // conn.peer -> { clientId, game, ts, conn }
    let reconnectTimer = null;
    let p2pPingTimer = null;
    let hostPruneTimer = null;
    let broadcastDebounce = null;

    function emitSnapshot() {
      if (!onUpdate || disposed) return;
      const counts = Object.assign({}, p2pConnected && p2pCounts ? p2pCounts : localCounts);
      if (p2pConnected && p2pCounts) {
        // Đảm bảo không bao giờ thấp hơn các tab cục bộ đang mở
        for (const gid in localCounts) {
          if (Object.prototype.hasOwnProperty.call(localCounts, gid)) {
            counts[gid] = Math.max(counts[gid] || 0, localCounts[gid] || 0);
          }
        }
      }
      const total = p2pConnected && p2pCounts
        ? Math.max(p2pTotal, localTotal)
        : localTotal;
      try {
        onUpdate({
          counts,
          total,
          mode: p2pConnected ? 'p2p' : 'local'
        });
      } catch (e) {}
    }

    /* ---------------------------------------------------------------------
       LỚP 1: ĐỒNG BỘ TỨC THÌ GIỮA CÁC TAB (localStorage + BroadcastChannel)
       --------------------------------------------------------------------- */
    function readLocalMap() {
      try {
        const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        return parsed && typeof parsed === 'object' ? parsed : {};
      } catch (e) {
        return {};
      }
    }

    function writeLocalMap(map) {
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(map));
      } catch (e) {}
    }

    function computeLocalSnapshot(map) {
      const now = Date.now();
      const counts = {};
      let total = 0;
      let changed = false;

      for (const cid in map) {
        if (!Object.prototype.hasOwnProperty.call(map, cid)) continue;
        const entry = map[cid];
        if (!entry || typeof entry.ts !== 'number' || now - entry.ts > LOCAL_TTL_MS) {
          delete map[cid];
          changed = true;
          continue;
        }
        total++;
        if (entry.game && entry.game !== 'lobby') {
          counts[entry.game] = (counts[entry.game] || 0) + 1;
        }
      }

      if (changed) writeLocalMap(map);
      localCounts = counts;
      localTotal = Math.max(1, total);
      emitSnapshot();
    }

    function localHeartbeat() {
      if (disposed) return;
      const map = readLocalMap();
      map[clientId] = { game: gameId, ts: Date.now() };
      writeLocalMap(map);
      computeLocalSnapshot(map);
      if (bc) {
        try { bc.postMessage({ type: 'sync' }); } catch (e) {}
      }
    }

    function localLeave() {
      const map = readLocalMap();
      if (map[clientId]) {
        delete map[clientId];
        writeLocalMap(map);
      }
      if (bc) {
        try { bc.postMessage({ type: 'sync' }); } catch (e) {}
      }
    }

    try {
      if (typeof BroadcastChannel === 'function') {
        bc = new BroadcastChannel(BROADCAST_NAME);
        bc.onmessage = () => {
          if (!disposed) computeLocalSnapshot(readLocalMap());
        };
      }
    } catch (e) {}

    window.addEventListener('storage', (e) => {
      if (e.key === LOCAL_STORAGE_KEY && !disposed) {
        computeLocalSnapshot(readLocalMap());
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !disposed) localHeartbeat();
    });

    localHeartbeat();
    const localTimer = setInterval(localHeartbeat, LOCAL_HEARTBEAT_MS);

    /* ---------------------------------------------------------------------
       LỚP 2: PEERJS ZERO-SETUP HUB (ĐỒNG BỘ XUYÊN NGƯỜI DÙNG ONLINE)
       --------------------------------------------------------------------- */
    function clearP2PTimers() {
      if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
      if (p2pPingTimer) { clearInterval(p2pPingTimer); p2pPingTimer = null; }
      if (hostPruneTimer) { clearInterval(hostPruneTimer); hostPruneTimer = null; }
      if (broadcastDebounce) { clearTimeout(broadcastDebounce); broadcastDebounce = null; }
    }

    function destroyPeer() {
      clearP2PTimers();
      hostGuests.clear();
      if (hostConn) {
        try { hostConn.close(); } catch (e) {}
        hostConn = null;
      }
      if (peer) {
        try { peer.destroy(); } catch (e) {}
        peer = null;
      }
      isHost = false;
      p2pConnected = false;
    }

    function buildHostCounts() {
      const counts = {};
      const seenClients = new Set();
      seenClients.add(clientId);
      if (gameId !== 'lobby') counts[gameId] = 1;

      const now = Date.now();
      hostGuests.forEach((info, pid) => {
        if (now - info.ts > P2P_TTL_MS) {
          hostGuests.delete(pid);
          return;
        }
        if (seenClients.has(info.clientId)) return;
        seenClients.add(info.clientId);
        if (info.game && info.game !== 'lobby') {
          counts[info.game] = (counts[info.game] || 0) + 1;
        }
      });

      return { counts, total: seenClients.size };
    }

    function broadcastHubCountsNow() {
      if (!isHost || disposed) return;
      const snap = buildHostCounts();
      p2pCounts = snap.counts;
      p2pTotal = snap.total;
      emitSnapshot();

      const msg = { type: 'counts', counts: snap.counts, total: snap.total };
      hostGuests.forEach((info) => {
        if (info.conn && info.conn.open) {
          try { info.conn.send(msg); } catch (e) {}
        }
      });
    }

    function scheduleHostBroadcast() {
      if (broadcastDebounce) return;
      broadcastDebounce = setTimeout(() => {
        broadcastDebounce = null;
        broadcastHubCountsNow();
      }, 90);
    }

    function scheduleReconnect(delayMs) {
      if (disposed || reconnectTimer) return;
      reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        if (!disposed && navigator.onLine) connectHub();
      }, delayMs);
    }

    function connectAsGuest(PeerCtor) {
      if (disposed) return;
      try {
        const guest = new PeerCtor(undefined, { debug: 0 });
        peer = guest;
        isHost = false;

        guest.on('open', () => {
          if (peer !== guest || disposed) return;
          const conn = guest.connect(hubPeerId, { reliable: true });
          hostConn = conn;

          conn.on('open', () => {
            if (hostConn !== conn || disposed) return;
            p2pConnected = true;
            try { conn.send({ type: 'hello', clientId, game: gameId }); } catch (e) {}
            if (p2pPingTimer) clearInterval(p2pPingTimer);
            p2pPingTimer = setInterval(() => {
              if (conn.open && !disposed) {
                try { conn.send({ type: 'ping', clientId, game: gameId }); } catch (e) {}
              }
            }, P2P_HEARTBEAT_MS);
          });

          conn.on('data', (data) => {
            if (!data || disposed) return;
            if (data.type === 'counts' && data.counts && typeof data.counts === 'object') {
              p2pCounts = data.counts;
              p2pTotal = typeof data.total === 'number' ? data.total : 1;
              p2pConnected = true;
              emitSnapshot();
            }
          });

          conn.on('close', () => {
            if (hostConn !== conn || disposed) return;
            destroyPeer();
            emitSnapshot();
            // Tự động bầu Hub mới khi Host đóng tab
            scheduleReconnect(450 + Math.random() * 1400);
          });

          conn.on('error', () => {
            if (hostConn !== conn || disposed) return;
            destroyPeer();
            scheduleReconnect(2000 + Math.random() * 1500);
          });
        });

        guest.on('error', () => {
          if (peer !== guest || disposed) return;
          destroyPeer();
          scheduleReconnect(4000 + Math.random() * 2000);
        });
      } catch (e) {}
    }

    function connectHub() {
      if (disposed || !navigator.onLine) return;
      loadPeerJS().then((PeerCtor) => {
        if (!PeerCtor || disposed) return;
        destroyPeer();

        try {
          const hostAttempt = new PeerCtor(hubPeerId, { debug: 0 });
          peer = hostAttempt;

          hostAttempt.on('open', () => {
            if (peer !== hostAttempt || disposed) return;
            isHost = true;
            p2pConnected = true;
            broadcastHubCountsNow();

            hostPruneTimer = setInterval(() => {
              const before = hostGuests.size;
              const now = Date.now();
              hostGuests.forEach((info, pid) => {
                if (now - info.ts > P2P_TTL_MS || !info.conn || !info.conn.open) {
                  hostGuests.delete(pid);
                }
              });
              if (hostGuests.size !== before) scheduleHostBroadcast();
            }, 5000);
          });

          hostAttempt.on('connection', (conn) => {
            if (peer !== hostAttempt || !isHost || disposed) return;

            conn.on('data', (data) => {
              if (!data || disposed) return;
              if (data.type === 'hello' || data.type === 'ping') {
                hostGuests.set(conn.peer, {
                  clientId: String(data.clientId || conn.peer),
                  game: String(data.game || 'lobby'),
                  ts: Date.now(),
                  conn
                });
                if (data.type === 'hello') {
                  scheduleHostBroadcast();
                }
              } else if (data.type === 'bye') {
                if (hostGuests.delete(conn.peer)) scheduleHostBroadcast();
              }
            });

            conn.on('close', () => {
              if (hostGuests.delete(conn.peer)) scheduleHostBroadcast();
            });

            conn.on('error', () => {
              if (hostGuests.delete(conn.peer)) scheduleHostBroadcast();
            });
          });

          hostAttempt.on('error', (err) => {
            if (peer !== hostAttempt || disposed) return;
            if (err && err.type === 'unavailable-id') {
              try { hostAttempt.destroy(); } catch (e) {}
              peer = null;
              connectAsGuest(PeerCtor);
            } else {
              destroyPeer();
              scheduleReconnect(5000);
            }
          });
        } catch (e) {}
      });
    }

    // Chỉ bật PeerJS nhẹ sau khi trang ổn định để không cản trở render game
    const startP2PDelay = gameId === 'lobby' ? 200 : 500;
    setTimeout(() => {
      if (!disposed && navigator.onLine) connectHub();
    }, startP2PDelay);

    window.addEventListener('online', () => {
      if (!disposed && !p2pConnected) connectHub();
    });

    function cleanup() {
      if (disposed) return;
      disposed = true;
      clearInterval(localTimer);
      localLeave();
      if (hostConn && hostConn.open) {
        try { hostConn.send({ type: 'bye', clientId }); } catch (e) {}
      }
      destroyPeer();
      if (bc) {
        try { bc.close(); } catch (e) {}
        bc = null;
      }
    }

    window.addEventListener('pagehide', cleanup);
    window.addEventListener('beforeunload', cleanup);
  }

  global.KhoGamePresence = { start };
})(window);
