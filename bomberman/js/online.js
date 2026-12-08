'use strict';

/* =======================================================================
   10B. CHẾ ĐỘ ĐẤU ONLINE P2P & ĐẤU BOT (5 VÁN = 5 MAP, XANH VS ĐỎ)
   ======================================================================= */
function cleanupOnlineP2P() {
  try { if (net.conn) net.conn.close(); } catch (e) {}
  try { if (net.peer) net.peer.destroy(); } catch (e) {}
  net.conn = null;
  net.peer = null;
  net.connected = false;
  net.isHost = false;
  net.syncAccum = 0;
  net.inpAccum = 0;
  net.lastInpSig = '';
}

function createVsBomber(team) {
  const isBlue = team === 'blue';
  return {
    team,
    x: 7.5,
    y: isBlue ? 1.5 : 11.5,
    tx: 7.5,
    ty: isBlue ? 1.5 : 11.5,
    dir: isBlue ? 'down' : 'up',
    walkCycle: 0,
    hp: VS_MAX_HP,
    maxBombs: 1,
    fireRange: 1,
    speedLevel: 1,
    stunTimer: 0,        // Đứng im 1.5s khi bị lính địch giật điện
    shockTimer: 0,       // Hiệu ứng giật điện lộ xương X-Ray
    electricInvuln: 0,   // Miễn nhiễm chạm lính tạm sau khi giật
    bombInvuln: 0        // Miễn nhiễm tick lặp trong 1 vụ nổ bom
  };
}

function serializeGrid() {
  let s = '';
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) s += state.grid[r][c];
  }
  return s;
}

function applySerializedGrid(str) {
  if (!str || str.length !== ROWS * COLS) return;
  if (!state.grid || state.grid.length !== ROWS) {
    state.grid = Array.from({ length: ROWS }, () => new Uint8Array(COLS));
  }
  let idx = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      state.grid[r][c] = str.charCodeAt(idx++) - 48;
    }
  }
}

function showRoundBanner(text) {
  roundBanner.textContent = text;
  roundBanner.classList.add('show');
  vs.roundBannerTimer = 2.1;
}

function buildVsRound(roundNum) {
  COLS = VS_COLS;
  ROWS = VS_ROWS;
  resizeCanvas();
  vs.round = roundNum;
  const mapDef = ONLINE_MAPS[(roundNum - 1) % ONLINE_MAPS.length];

  state.grid = Array.from({ length: ROWS }, () => new Uint8Array(COLS));
  state.hiddenItems = [];
  state.powerups = [];
  state.bombs = [];
  state.flames = [];
  state.enemies = [];
  state.shocks = [];
  state.particles = [];
  state.popups = [];

  const crates = [];
  for (let r = 0; r < ROWS; r++) {
    const rowStr = mapDef.layout[r];
    for (let c = 0; c < COLS; c++) {
      const ch = rowStr[c];
      if (ch === '#') state.grid[r][c] = TILE_WALL;
      else if (ch === 'C') {
        state.grid[r][c] = TILE_CRATE;
        crates.push({ r, c });
      } else {
        state.grid[r][c] = TILE_EMPTY;
      }
    }
  }

  // Giấu vật phẩm trong thùng gỗ (36% tỉ lệ rơi, có thêm hồi +15 HP)
  shuffleArray(crates);
  const puTypes = ['bomb', 'fire', 'speed', 'heal'];
  const puWeights = [0.32, 0.32, 0.22, 0.14];
  for (let i = 0; i < crates.length; i++) {
    if (Math.random() < 0.36) {
      state.hiddenItems.push({
        r: crates[i].r,
        c: crates[i].c,
        type: weightedPick(puTypes, puWeights)
      });
    }
  }

  // 2 Bomberman: Xanh phía trên, Đỏ phía dưới (100 HP mỗi bên)
  vs.bombers.blue = createVsBomber('blue');
  vs.bombers.red = createVsBomber('red');

  // 4 Lính Xanh phía trên + 4 Lính Đỏ phía dưới (tốc độ vừa phải dễ né & gài bom!)
  vs.troopers = [];
  vs.nextTroopId = 1;
  for (let i = 0; i < BLUE_TROOP_SPAWNS.length; i++) {
    const [c, r] = BLUE_TROOP_SPAWNS[i];
    vs.troopers.push({
      id: vs.nextTroopId++,
      team: 'blue',
      x: c + 0.5, y: r + 0.5, tx: c + 0.5, ty: r + 0.5,
      dir: 'down',
      speed: 1.28 + (i % 2) * 0.12,
      bob: Math.random() * Math.PI * 2,
      decisionTimer: 0.1,
      faceLeft: i >= 2
    });
  }
  for (let i = 0; i < RED_TROOP_SPAWNS.length; i++) {
    const [c, r] = RED_TROOP_SPAWNS[i];
    vs.troopers.push({
      id: vs.nextTroopId++,
      team: 'red',
      x: c + 0.5, y: r + 0.5, tx: c + 0.5, ty: r + 0.5,
      dir: 'up',
      speed: 1.28 + (i % 2) * 0.12,
      bob: Math.random() * Math.PI * 2,
      decisionTimer: 0.1,
      faceLeft: i >= 2
    });
  }

  vs.timeLeft = VS_ROUND_TIME;
  vs.formationTimer = 0.65;
  vs.autoNextTimer = 0;
  vs.gridDirty = true;
  vs.pendingEvents = [];
  vs.remoteKeys = { up: false, down: false, left: false, right: false };
  vs.remoteBombQueued = false;
  vs.botAi = { dir: 'left', timer: 0, bombCd: 1.0 };

  state.phase = 'playing';
  hideAllOverlays();
  showRoundBanner(`${mapDef.icon} VÁN ${roundNum}/${VS_TOTAL_ROUNDS}: ${mapDef.name.toUpperCase()} — XUẤT QUÂN!`);
  updateHUD();

  // Host gửi gói bắt đầu ván mới cho Guest
  if (state.gameMode === 'online' && net.isHost && net.conn && net.connected) {
    try {
      net.conn.send({
        type: 'round_start',
        round: roundNum,
        scores: vs.scores,
        grid: serializeGrid()
      });
    } catch (e) {}
    net.syncAccum = 1; // Gửi snapshot đầu tiên ngay lập tức
  }
}

function startBotVsMatch() {
  cleanupOnlineP2P();
  audio.unlock();
  audio.playUI();
  state.gameMode = 'bot_vs';
  vs.myTeam = 'blue';
  vs.scores = { blue: 0, red: 0 };
  buildVsRound(1);
}

function startOnlineMatchAsHost() {
  vs.myTeam = 'blue';
  vs.scores = { blue: 0, red: 0 };
  buildVsRound(1);
}

function joinOnlineRoom(roomNum) {
  audio.unlock();
  audio.playUI();
  cleanupOnlineP2P();

  if (typeof window.Peer !== 'function') {
    waitPill.textContent = '⚠️ KHÔNG CÓ MẠNG / PEERJS';
    waitTitle.textContent = 'KHÔNG TẢI ĐƯỢC P2P';
    waitSub.textContent = 'Trình duyệt hiện đang offline hoặc chặn PeerJS. Bạn có thể bấm Đấu Thử 5 Ván Với Bot Đỏ để chơi ngay!';
    btnCopyInvite.style.display = 'none';
    hideAllOverlays();
    waitOverlay.classList.remove('hidden');
    return;
  }

  state.gameMode = 'online';
  state.phase = 'waiting';
  vs.roomNum = roomNum;
  vs.scores = { blue: 0, red: 0 };
  vs.round = 1;
  copyToast.textContent = '';
  btnCopyInvite.style.display = 'block';

  hideAllOverlays();
  waitPill.textContent = `🔄 ĐANG VÀO PHÒNG ${roomNum}...`;
  waitTitle.textContent = 'ĐANG KẾT NỐI P2P...';
  waitSub.textContent = 'Đang kiểm tra chủ phòng trong mạng P2P...';
  waitOverlay.classList.remove('hidden');
  updateHUD();

  const hostId = getOnlineRoomPeerId(roomNum);
  const peer = new window.Peer(hostId, { debug: 0 });
  net.peer = peer;

  peer.on('open', () => {
    if (net.peer !== peer) return;
    net.isHost = true;
    vs.myTeam = 'blue';
    waitPill.textContent = `⏳ PHÒNG ${roomNum} • ĐANG CHỜ (1/2)`;
    waitTitle.textContent = 'BẠN LÀ PHE XANH (PHÍA TRÊN)';
    waitSub.innerHTML = `Bảo bạn bè vào <b>Phòng ${roomNum}</b> hoặc bấm <b>Copy Link Mời</b> bên dưới để chiến 5 ván ngay!`;
    updateHUD();
  });

  peer.on('connection', (incoming) => {
    if (net.peer !== peer) return;
    if (net.conn && net.connected) {
      incoming.on('open', () => {
        try { incoming.send({ type: 'full' }); } catch (e) {}
        setTimeout(() => { try { incoming.close(); } catch (e) {} }, 250);
      });
      return;
    }
    bindOnlineConn(incoming, true);
  });

  peer.on('error', (err) => {
    if (net.peer !== peer) return;
    if (err && err.type === 'unavailable-id') {
      try { peer.destroy(); } catch (e) {}
      net.peer = null;
      connectOnlineGuest(roomNum, hostId);
    } else {
      waitPill.textContent = '⚠️ LỖI KẾT NỐI P2P';
      waitTitle.textContent = 'KHÔNG KẾT NỐI ĐƯỢC';
      waitSub.textContent = 'Mạng hiện tại có thể chặn WebRTC. Hãy thử phòng khác hoặc chơi chế độ Đấu Bot 5 Ván!';
    }
  });
}

function connectOnlineGuest(roomNum, hostId) {
  const guest = new window.Peer(undefined, { debug: 0 });
  net.peer = guest;
  net.isHost = false;
  vs.myTeam = 'red';

  guest.on('open', () => {
    if (net.peer !== guest) return;
    waitPill.textContent = `⚡ PHÒNG ${roomNum} • ĐANG VÀO (2/2)`;
    waitTitle.textContent = 'BẠN LÀ PHE ĐỎ (PHÍA DƯỚI)';
    waitSub.textContent = 'Đã tìm thấy chủ phòng Phe Xanh! Đang đồng bộ bản đồ...';
    const conn = guest.connect(hostId, { reliable: true });
    bindOnlineConn(conn, false);
  });

  guest.on('error', () => {
    if (net.peer !== guest) return;
    waitPill.textContent = '⚠️ CHỦ PHÒNG VỪA RỜI ĐI';
    waitTitle.textContent = 'KHÔNG VÀO ĐƯỢC PHÒNG';
    waitSub.textContent = `Hãy quay lại chọn lại Phòng ${roomNum} để làm chủ phòng mới!`;
  });
}

function bindOnlineConn(conn, asHost) {
  net.conn = conn;
  net.isHost = asHost;

  conn.on('open', () => {
    if (net.conn !== conn) return;
    net.connected = true;
    audio.playPowerup();
    if (asHost) {
      startOnlineMatchAsHost();
    } else {
      try { conn.send({ type: 'ready' }); } catch (e) {}
    }
  });

  conn.on('data', (msg) => {
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'full') {
      cleanupOnlineP2P();
      waitPill.textContent = `🚫 PHÒNG ${vs.roomNum} ĐÃ ĐẦY (2/2)`;
      waitTitle.textContent = 'PHÒNG NÀY ĐANG ĐẤU RỒI!';
      waitSub.textContent = 'Hãy bấm Quay Lại để chọn một phòng trống khác trong 5 phòng nhé!';
      btnCopyInvite.style.display = 'none';
      waitOverlay.classList.remove('hidden');
      return;
    }

    if (asHost) {
      if (msg.type === 'inp') {
        vs.remoteKeys.up = !!msg.u;
        vs.remoteKeys.down = !!msg.d;
        vs.remoteKeys.left = !!msg.l;
        vs.remoteKeys.right = !!msg.r;
        if (msg.b) vs.remoteBombQueued = true;
      } else if (msg.type === 'req_rematch' && state.phase === 'vs_match_end') {
        startOnlineMatchAsHost();
      }
    } else {
      handleGuestPacket(msg);
    }
  });

  conn.on('close', () => {
    if (net.conn !== conn) return;
    const wasPlaying = state.gameMode === 'online' && state.phase !== 'menu';
    cleanupOnlineP2P();
    if (wasPlaying) {
      state.phase = 'waiting';
      hideAllOverlays();
      roundBanner.classList.remove('show');
      waitPill.textContent = '🔌 MẤT KẾT NỐI ĐỐI THỦ';
      waitTitle.textContent = 'ĐỐI THỦ ĐÃ RỜI PHÒNG';
      waitSub.textContent = 'Kết nối P2P đã kết thúc. Bạn có thể quay lại chọn phòng khác hoặc đấu với Bot!';
      btnCopyInvite.style.display = 'none';
      waitOverlay.classList.remove('hidden');
    }
  });
}

function handleGuestPacket(msg) {
  if (msg.type === 'round_start') {
    COLS = VS_COLS;
    ROWS = VS_ROWS;
    resizeCanvas();
    vs.round = msg.round || 1;
    vs.scores = msg.scores || { blue: 0, red: 0 };
    applySerializedGrid(msg.grid);
    state.bombs = [];
    state.flames = [];
    state.powerups = [];
    state.shocks = [];
    state.particles = [];
    state.popups = [];
    vs.bombers.blue = createVsBomber('blue');
    vs.bombers.red = createVsBomber('red');
    vs.troopers = [];
    vs.timeLeft = VS_ROUND_TIME;
    state.phase = 'playing';
    hideAllOverlays();
    const mapDef = ONLINE_MAPS[(vs.round - 1) % ONLINE_MAPS.length];
    showRoundBanner(`${mapDef.icon} VÁN ${vs.round}/${VS_TOTAL_ROUNDS}: ${mapDef.name.toUpperCase()} — XUẤT QUÂN!`);
    updateHUD();
    return;
  }

  if (msg.type === 'snap') {
    if (msg.g) applySerializedGrid(msg.g);
    vs.round = msg.rd || vs.round;
    if (msg.sc) { vs.scores.blue = msg.sc[0]; vs.scores.red = msg.sc[1]; }
    vs.timeLeft = typeof msg.tm === 'number' ? msg.tm : vs.timeLeft;

    // Đồng bộ 2 Bomberman với target interpolation
    if (msg.p && msg.p.length === 2) {
      ['blue', 'red'].forEach((tm, idx) => {
        const d = msg.p[idx];
        let pl = vs.bombers[tm];
        if (!pl) pl = vs.bombers[tm] = createVsBomber(tm);
        pl.tx = d[0]; pl.ty = d[1];
        if (Math.hypot(pl.tx - pl.x, pl.ty - pl.y) > 2.2) { pl.x = pl.tx; pl.y = pl.ty; }
        pl.dir = d[2]; pl.hp = d[3];
        pl.stunTimer = d[4]; pl.shockTimer = d[5];
        pl.electricInvuln = d[6]; pl.bombInvuln = d[7];
        pl.maxBombs = d[8]; pl.fireRange = d[9]; pl.speedLevel = d[10];
        pl.walkCycle = d[11];
      });
    }

    // Đồng bộ quân lính Xanh & Đỏ mượt theo ID
    if (Array.isArray(msg.t)) {
      const prevById = new Map();
      for (let i = 0; i < vs.troopers.length; i++) prevById.set(vs.troopers[i].id, vs.troopers[i]);
      const nextList = [];
      for (let i = 0; i < msg.t.length; i++) {
        const td = msg.t[i];
        const existing = prevById.get(td[0]);
        if (existing) {
          existing.tx = td[2]; existing.ty = td[3];
          if (Math.hypot(existing.tx - existing.x, existing.ty - existing.y) > 2.2) {
            existing.x = existing.tx; existing.y = existing.ty;
          }
          existing.dir = td[4];
          nextList.push(existing);
        } else {
          nextList.push({
            id: td[0], team: td[1],
            x: td[2], y: td[3], tx: td[2], ty: td[3],
            dir: td[4], speed: 2.1, bob: td[0], decisionTimer: 0, faceLeft: td[4] === 'left'
          });
        }
      }
      vs.troopers = nextList;
    }

    if (Array.isArray(msg.b)) {
      state.bombs = msg.b.map(b => ({ r: b[0], c: b[1], fuse: b[2], maxFuse: b[3], owner: b[4] }));
    }
    if (Array.isArray(msg.f)) {
      state.flames = msg.f.map(f => ({ r: f[0], c: f[1], life: f[2], maxLife: f[3], kind: 'center' }));
    }
    if (Array.isArray(msg.pu)) {
      state.powerups = msg.pu.map(u => ({ r: u[0], c: u[1], type: u[2], bob: 0 }));
    }

    if (Array.isArray(msg.ev)) {
      for (let i = 0; i < msg.ev.length; i++) playVsEvent(msg.ev[i]);
    }
    updateHUD();
    return;
  }

  if (msg.type === 'round_end') {
    vs.scores = msg.scores || vs.scores;
    showVsRoundOverlay(msg.winner, msg.reason, msg.round);
    return;
  }

  if (msg.type === 'match_end') {
    vs.scores = msg.scores || vs.scores;
    showVsMatchEndOverlay();
  }
}

function playVsEvent(ev) {
  const kind = ev[0];
  if (kind === 'drop') {
    audio.playBombDrop();
  } else if (kind === 'exp') {
    audio.playExplosion();
    state.shakeTime = Math.max(state.shakeTime, 0.2);
    state.shakePower = Math.max(state.shakePower, 6);
    spawnPopupTile(ev[2] + 0.5, ev[1] + 0.3, 'BÙM!', '#ffeb3b', 17);
  } else if (kind === 'crate') {
    spawnCrateDebris(ev[2] + 0.5, ev[1] + 0.5);
  } else if (kind === 'shock') {
    audio.playElectricShock();
    state.shakeTime = Math.max(state.shakeTime, 0.32);
    state.shakePower = Math.max(state.shakePower, 7.5);
    spawnElectricSparks(ev[3], ev[4], 18);
    if (state.shocks.length >= 10) state.shocks.shift();
    state.shocks.push({ x1: ev[1], y1: ev[2], x2: ev[3], y2: ev[4], life: 0.45, maxLife: 0.45 });
    spawnPopupTile(ev[3], ev[4] - 0.35, `⚡ GIẬT -${VS_SHOCK_DMG}HP (1.5s)`, '#fff04d', 15);
  } else if (kind === 'bhit') {
    audio.playHit();
    state.shakeTime = Math.max(state.shakeTime, 0.22);
    state.shakePower = Math.max(state.shakePower, 6.5);
    spawnPopupTile(ev[1], ev[2] - 0.35, `💥 -${VS_BOMB_DMG} HP`, '#ff5252', 17);
  } else if (kind === 'kill') {
    audio.playEnemyDefeat();
    spawnPopupTile(ev[1], ev[2] - 0.25, ev[3] === 'blue' ? 'HẠ LÍNH XANH!' : 'HẠ LÍNH ĐỎ!', '#76ff03', 15);
  } else if (kind === 'pu') {
    audio.playPowerup();
    spawnPopupTile(ev[1], ev[2] - 0.2, ev[3], ev[4], 15);
  }
}

function pushVsEvent(ev) {
  playVsEvent(ev);
  if (state.gameMode === 'online' && net.isHost) {
    vs.pendingEvents.push(ev);
  }
}

function isTileSolidForVsBomber(r, c, bomber) {
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return true;
  if (state.grid[r][c] !== TILE_EMPTY) return true;
  for (let i = 0; i < state.bombs.length; i++) {
    const b = state.bombs[i];
    if (b.r === r && b.c === c) {
      if (b.passableBy && b.passableBy[bomber.team]) return false;
      if (isPlayerTouchingTile(bomber.x, bomber.y, r, c)) return false;
      return true;
    }
  }
  return false;
}

function canVsBomberOccupy(x, y, bomber) {
  const minC = Math.floor(x - PLAYER_RAD);
  const maxC = Math.floor(x + PLAYER_RAD);
  const minR = Math.floor(y - PLAYER_RAD);
  const maxR = Math.floor(y + PLAYER_RAD);
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      if (isTileSolidForVsBomber(r, c, bomber)) return false;
    }
  }
  return true;
}

function moveVsBomberAxis(bomber, dx, dy) {
  if (dx === 0 && dy === 0) return;
  const nx = bomber.x + dx;
  const ny = bomber.y + dy;
  if (canVsBomberOccupy(nx, ny, bomber)) {
    bomber.x = nx; bomber.y = ny;
    return;
  }
  for (const frac of [0.5, 0.25]) {
    const sx = bomber.x + dx * frac;
    const sy = bomber.y + dy * frac;
    if (canVsBomberOccupy(sx, sy, bomber)) {
      bomber.x = sx; bomber.y = sy;
      break;
    }
  }
  // Corner assist mượt như chế độ đơn
  const snapSpeed = Math.abs(dx || dy) * 0.95;
  if (dx !== 0) {
    const targetCol = Math.floor(bomber.x + dx + Math.sign(dx) * PLAYER_RAD);
    const baseR = Math.floor(bomber.y);
    let bestDiff = Infinity, bestSign = 0;
    for (const r of [baseR, baseR - 1, baseR + 1]) {
      const diff = (r + 0.5) - bomber.y;
      if (Math.abs(diff) > 0.01 && Math.abs(diff) <= 0.56 && !isTileSolidForVsBomber(r, targetCol, bomber)) {
        if (Math.abs(diff) < bestDiff) { bestDiff = Math.abs(diff); bestSign = Math.sign(diff); }
      }
    }
    if (bestSign !== 0) {
      const nudgeY = bomber.y + bestSign * Math.min(bestDiff, snapSpeed);
      if (canVsBomberOccupy(bomber.x, nudgeY, bomber)) bomber.y = nudgeY;
    }
  } else if (dy !== 0) {
    const targetRow = Math.floor(bomber.y + dy + Math.sign(dy) * PLAYER_RAD);
    const baseC = Math.floor(bomber.x);
    let bestDiff = Infinity, bestSign = 0;
    for (const c of [baseC, baseC - 1, baseC + 1]) {
      const diff = (c + 0.5) - bomber.x;
      if (Math.abs(diff) > 0.01 && Math.abs(diff) <= 0.56 && !isTileSolidForVsBomber(targetRow, c, bomber)) {
        if (Math.abs(diff) < bestDiff) { bestDiff = Math.abs(diff); bestSign = Math.sign(diff); }
      }
    }
    if (bestSign !== 0) {
      const nudgeX = bomber.x + bestSign * Math.min(bestDiff, snapSpeed);
      if (canVsBomberOccupy(nudgeX, bomber.y, bomber)) bomber.x = nudgeX;
    }
  }
}

function placeVsBomb(bomber) {
  if (!bomber || state.phase !== 'playing') return;
  if (bomber.stunTimer > 0 || bomber.hp <= 0) return; // Đang bị giật điện 1.5s không thể đặt bom!
  let ownBombs = 0;
  for (let i = 0; i < state.bombs.length; i++) {
    if (state.bombs[i].owner === bomber.team) ownBombs++;
  }
  if (ownBombs >= bomber.maxBombs) return;

  const r = Math.floor(bomber.y);
  const c = Math.floor(bomber.x);
  if (state.bombs.some(b => b.r === r && b.c === c)) return;

  const passableBy = { blue: false, red: false };
  passableBy[bomber.team] = true;
  // Nếu đối thủ tình cờ đứng đè ô đó thì cũng không bị kẹt cứng
  const otherTeam = bomber.team === 'blue' ? 'red' : 'blue';
  const otherB = vs.bombers[otherTeam];
  if (otherB && doesPlayerOverlapTile(otherB.x, otherB.y, r, c, 0.02)) {
    passableBy[otherTeam] = true;
  }

  state.bombs.push({
    r, c,
    fuse: 2.1,
    maxFuse: 2.1,
    range: bomber.fireRange,
    owner: bomber.team,
    passableBy
  });
  pushVsEvent(['drop']);
}

function detonateVsBomb(bomb) {
  const idx = state.bombs.indexOf(bomb);
  if (idx === -1) return;
  state.bombs.splice(idx, 1);

  pushVsEvent(['exp', bomb.r, bomb.c]);
  state.flames.push({ r: bomb.r, c: bomb.c, kind: 'center', owner: bomb.owner, life: 0.42, maxLife: 0.42 });

  const dirs = [[-1, 0, 'v'], [1, 0, 'v'], [0, -1, 'h'], [0, 1, 'h']];
  for (let d = 0; d < dirs.length; d++) {
    const [dr, dc, kind] = dirs[d];
    for (let step = 1; step <= bomb.range; step++) {
      const nr = bomb.r + dr * step;
      const nc = bomb.c + dc * step;
      if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) break;
      const cell = state.grid[nr][nc];
      if (cell === TILE_WALL) break;

      const other = state.bombs.find(b => b.r === nr && b.c === nc);
      if (other) detonateVsBomb(other);

      state.flames.push({ r: nr, c: nc, kind, owner: bomb.owner, life: 0.42, maxLife: 0.42 });

      if (cell === TILE_CRATE) {
        state.grid[nr][nc] = TILE_EMPTY;
        vs.gridDirty = true;
        pushVsEvent(['crate', nr, nc]);
        const hiIdx = state.hiddenItems.findIndex(it => it.r === nr && it.c === nc);
        if (hiIdx !== -1) {
          const it = state.hiddenItems.splice(hiIdx, 1)[0];
          state.powerups.push({ r: it.r, c: it.c, type: it.type, bob: 0 });
        }
        break;
      }
    }
  }
}

function hurtVsBomberByShock(bomber, trooper) {
  if (!bomber || bomber.hp <= 0 || bomber.electricInvuln > 0) return;
  bomber.hp = Math.max(0, bomber.hp - VS_SHOCK_DMG);
  bomber.stunTimer = VS_STUN_SEC;        // Đứng im đúng 1.5s!
  bomber.shockTimer = VS_STUN_SEC;       // Giật điện X-Ray suốt 1.5s!
  bomber.electricInvuln = VS_STUN_SEC + 0.65;
  pushVsEvent(['shock', trooper.x, trooper.y, bomber.x, bomber.y]);
  updateHUD();
}

function hurtVsBomberByBomb(bomber) {
  if (!bomber || bomber.hp <= 0 || bomber.bombInvuln > 0) return;
  bomber.hp = Math.max(0, bomber.hp - VS_BOMB_DMG); // -30 HP (= 1.5x của -20 HP), KHÔNG đứng im!
  bomber.bombInvuln = 0.65;
  pushVsEvent(['bhit', bomber.x, bomber.y]);
  updateHUD();
}

function updateVsBomber(bomber, inputKeys, dt) {
  if (!bomber || bomber.hp <= 0) return;
  if (bomber.stunTimer > 0) bomber.stunTimer = Math.max(0, bomber.stunTimer - dt);
  if (bomber.shockTimer > 0) bomber.shockTimer = Math.max(0, bomber.shockTimer - dt);
  if (bomber.electricInvuln > 0) bomber.electricInvuln = Math.max(0, bomber.electricInvuln - dt);
  if (bomber.bombInvuln > 0) bomber.bombInvuln = Math.max(0, bomber.bombInvuln - dt);

  // Nếu đang bị lính địch giật điện -> đứng im 1.5s!
  if (bomber.stunTimer <= 0) {
    let dx = 0, dy = 0;
    if (inputKeys.left) dx -= 1;
    if (inputKeys.right) dx += 1;
    if (inputKeys.up) dy -= 1;
    if (inputKeys.down) dy += 1;

    if (dx !== 0 || dy !== 0) {
      if (Math.abs(dx) >= Math.abs(dy)) bomber.dir = dx < 0 ? 'left' : 'right';
      else bomber.dir = dy < 0 ? 'up' : 'down';
      const speed = 3.45 + (bomber.speedLevel - 1) * 0.45;
      const len = Math.hypot(dx, dy);
      moveVsBomberAxis(bomber, (dx / len) * speed * dt, 0);
      moveVsBomberAxis(bomber, 0, (dy / len) * speed * dt);
      bomber.walkCycle += dt * 13;
    }
  }

  // Nhả passable cho bom sau khi bước ra hẳn
  for (let i = 0; i < state.bombs.length; i++) {
    const b = state.bombs[i];
    if (b.passableBy && b.passableBy[bomber.team] && !doesPlayerOverlapTile(bomber.x, bomber.y, b.r, b.c, 0.03)) {
      b.passableBy[bomber.team] = false;
    }
  }

  // Nhặt vật phẩm
  const pr = Math.floor(bomber.y);
  const pc = Math.floor(bomber.x);
  for (let i = state.powerups.length - 1; i >= 0; i--) {
    const pu = state.powerups[i];
    if (pu.r === pr && pu.c === pc) {
      state.powerups.splice(i, 1);
      if (pu.type === 'bomb') {
        bomber.maxBombs = Math.min(5, bomber.maxBombs + 1);
        pushVsEvent(['pu', pu.c + 0.5, pu.r + 0.3, 'BOM +1', '#38bdf8']);
      } else if (pu.type === 'fire') {
        bomber.fireRange = Math.min(5, bomber.fireRange + 1);
        pushVsEvent(['pu', pu.c + 0.5, pu.r + 0.3, 'LỬA +1', '#ff7043']);
      } else if (pu.type === 'speed') {
        bomber.speedLevel = Math.min(4, bomber.speedLevel + 1);
        pushVsEvent(['pu', pu.c + 0.5, pu.r + 0.3, 'TỐC ĐỘ!', '#fde047']);
      } else if (pu.type === 'heal') {
        bomber.hp = Math.min(VS_MAX_HP, bomber.hp + 15);
        pushVsEvent(['pu', pu.c + 0.5, pu.r + 0.3, '+15 HP!', '#4ade80']);
      }
      updateHUD();
    }
  }
}

function isTileSolidForTrooper(r, c) {
  if (r <= 0 || r >= ROWS - 1 || c <= 0 || c >= COLS - 1) return true;
  if (state.grid[r][c] !== TILE_EMPTY) return true;
  if (state.bombs.some(b => b.r === r && b.c === c)) return true;
  return false;
}

function updateVsTroopers(dt) {
  const dirVec = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const oppDir = { up: 'down', down: 'up', left: 'right', right: 'left' };
  const dirNames = ['up', 'down', 'left', 'right'];

  for (let i = 0; i < vs.troopers.length; i++) {
    const tr = vs.troopers[i];
    tr.bob += dt * 9;

    // Đầu ván giữ đội hình 0.65s ở trên/dưới rồi mới tỏa quân khắp map!
    if (vs.formationTimer > 0) continue;

    tr.decisionTimer -= dt;
    const [vx, vy] = dirVec[tr.dir];
    const nx = tr.x + vx * tr.speed * dt;
    const ny = tr.y + vy * tr.speed * dt;
    const rad = 0.35;
    const checkC = Math.floor(nx + vx * rad);
    const checkR = Math.floor(ny + vy * rad);

    if (!isTileSolidForTrooper(checkR, checkC)) {
      tr.x = nx;
      tr.y = ny;

      const nearCenter = Math.abs(tr.x - (Math.floor(tr.x) + 0.5)) < 0.08 &&
                         Math.abs(tr.y - (Math.floor(tr.y) + 0.5)) < 0.08;
      if (nearCenter && tr.decisionTimer <= 0) {
        tr.decisionTimer = 0.35;
        const er = Math.floor(tr.y);
        const ec = Math.floor(tr.x);
        const targetBomber = tr.team === 'blue' ? vs.bombers.red : vs.bombers.blue;
        const opts = dirNames.filter(d => !isTileSolidForTrooper(er + dirVec[d][1], ec + dirVec[d][0]));

        // Ưu tiên rẽ về phía Bomberman địch nếu nhìn thấy cùng hàng/cột, còn lại tỏa khắp nơi (tránh quay đầu liên tục)
        let chosen = null;
        if (targetBomber && targetBomber.hp > 0) {
          const br = Math.floor(targetBomber.y);
          const bc = Math.floor(targetBomber.x);
          if ((er === br || ec === bc) && Math.random() < 0.45) {
            const chaseDir = er === br ? (bc < ec ? 'left' : 'right') : (br < er ? 'up' : 'down');
            if (opts.includes(chaseDir)) chosen = chaseDir;
          }
        }
        if (!chosen && opts.length > 0 && Math.random() < 0.34) {
          const nonBack = opts.filter(d => d !== oppDir[tr.dir]);
          const pool = nonBack.length > 0 ? nonBack : opts;
          chosen = pool[Math.floor(Math.random() * pool.length)];
        }
        if (chosen) tr.dir = chosen;
      }
    } else {
      const er = Math.floor(tr.y);
      const ec = Math.floor(tr.x);
      tr.x = ec + 0.5;
      tr.y = er + 0.5;
      const opts = dirNames.filter(d => !isTileSolidForTrooper(er + dirVec[d][1], ec + dirVec[d][0]));
      if (opts.length > 0) {
        const nonBack = opts.filter(d => d !== oppDir[tr.dir]);
        const pool = nonBack.length > 0 ? nonBack : opts;
        tr.dir = pool[Math.floor(Math.random() * pool.length)];
      }
    }

    // Lính KHÔNG giết nhau — chỉ kiểm tra va chạm với Bomberman ĐỊCH -> giật điện -20 HP & đứng im 1.5s!
    const enemyBomber = tr.team === 'blue' ? vs.bombers.red : vs.bombers.blue;
    if (enemyBomber && enemyBomber.hp > 0 && Math.hypot(tr.x - enemyBomber.x, tr.y - enemyBomber.y) < 0.62) {
      tr.faceLeft = enemyBomber.x < tr.x;
      hurtVsBomberByShock(enemyBomber, tr);
    }
  }
}

// AI thông minh điều khiển Bomberman Đỏ khi chơi chế độ Đấu Thử 5 Ván Với Bot
function computeBotRedKeys(dt) {
  const bot = vs.bombers.red;
  const keys = { up: false, down: false, left: false, right: false };
  if (!bot || bot.hp <= 0 || bot.stunTimer > 0) return keys;

  const br = Math.floor(bot.y);
  const bc = Math.floor(bot.x);
  vs.botAi.timer -= dt;
  vs.botAi.bombCd = Math.max(0, vs.botAi.bombCd - dt);

  // Xác định các ô nguy hiểm (đang cháy hoặc trong tầm nổ bom)
  const danger = new Set();
  for (let i = 0; i < state.flames.length; i++) {
    danger.add(state.flames[i].r * COLS + state.flames[i].c);
  }
  for (let i = 0; i < state.bombs.length; i++) {
    const b = state.bombs[i];
    danger.add(b.r * COLS + b.c);
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      for (let s = 1; s <= b.range; s++) {
        const nr = b.r + dr * s, nc = b.c + dc * s;
        if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || state.grid[nr][nc] === TILE_WALL) break;
        danger.add(nr * COLS + nc);
        if (state.grid[nr][nc] === TILE_CRATE) break;
      }
    }
  }

  const dirVec = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const dirs = ['up', 'down', 'left', 'right'];
  const openDirs = dirs.filter(d => !isTileSolidForVsBomber(br + dirVec[d][1], bc + dirVec[d][0], bot));
  const inDanger = danger.has(br * COLS + bc);

  // 1) Nếu đang trong vùng nguy hiểm -> tìm hướng thoát an toàn ngay
  if (inDanger) {
    const safeDirs = openDirs.filter(d => !danger.has((br + dirVec[d][1]) * COLS + (bc + dirVec[d][0])));
    const pickPool = safeDirs.length > 0 ? safeDirs : openDirs;
    if (pickPool.length > 0) {
      if (!pickPool.includes(vs.botAi.dir)) {
        vs.botAi.dir = pickPool[Math.floor(Math.random() * pickPool.length)];
      }
      keys[vs.botAi.dir] = true;
    }
    return keys;
  }

  // 2) Nếu có mục tiêu gần (Lính Xanh, Bomberman Xanh, hoặc Thùng gỗ) và có đường chạy -> đặt bom!
  if (vs.botAi.bombCd <= 0 && openDirs.length >= 1) {
    let shouldBomb = false;
    const bluePl = vs.bombers.blue;
    if (bluePl && Math.hypot(bluePl.x - bot.x, bluePl.y - bot.y) <= bot.fireRange + 0.6) shouldBomb = true;
    if (!shouldBomb) {
      for (let i = 0; i < vs.troopers.length; i++) {
        const tr = vs.troopers[i];
        if (tr.team === 'blue' && Math.hypot(tr.x - bot.x, tr.y - bot.y) <= bot.fireRange + 0.5) {
          shouldBomb = true; break;
        }
      }
    }
    if (!shouldBomb && Math.random() < 0.35) {
      for (const d of dirs) {
        const nr = br + dirVec[d][1], nc = bc + dirVec[d][0];
        if (nr > 0 && nr < ROWS - 1 && nc > 0 && nc < COLS - 1 && state.grid[nr][nc] === TILE_CRATE) {
          shouldBomb = true; break;
        }
      }
    }
    if (shouldBomb) {
      placeVsBomb(bot);
      vs.botAi.bombCd = 1.65;
      return keys;
    }
  }

  // 3) Di chuyển an toàn hướng về lính Xanh / Bomberman Xanh / vật phẩm
  const safeOpen = openDirs.filter(d => !danger.has((br + dirVec[d][1]) * COLS + (bc + dirVec[d][0])));
  if (safeOpen.length > 0) {
    if (vs.botAi.timer <= 0 || !safeOpen.includes(vs.botAi.dir)) {
      vs.botAi.timer = 0.45 + Math.random() * 0.45;
      // Chọn hướng tiến gần mục tiêu nhất
      let target = vs.bombers.blue;
      let bestDist = Infinity;
      for (let i = 0; i < vs.troopers.length; i++) {
        const tr = vs.troopers[i];
        if (tr.team === 'blue') {
          const d = Math.hypot(tr.x - bot.x, tr.y - bot.y);
          if (d < bestDist) { bestDist = d; target = tr; }
        }
      }
      if (target && Math.random() < 0.7) {
        let bestD = Infinity, bestDir = safeOpen[0];
        for (const d of safeOpen) {
          const dist = Math.hypot((bc + 0.5 + dirVec[d][0]) - target.x, (br + 0.5 + dirVec[d][1]) - target.y);
          if (dist < bestD) { bestD = dist; bestDir = d; }
        }
        vs.botAi.dir = bestDir;
      } else {
        vs.botAi.dir = safeOpen[Math.floor(Math.random() * safeOpen.length)];
      }
    }
    keys[vs.botAi.dir] = true;
  }
  return keys;
}

function checkVsRoundWinner() {
  const bluePl = vs.bombers.blue;
  const redPl = vs.bombers.red;
  let blueTroops = 0, redTroops = 0;
  for (let i = 0; i < vs.troopers.length; i++) {
    if (vs.troopers[i].team === 'blue') blueTroops++;
    else redTroops++;
  }

  const blueDead = !bluePl || bluePl.hp <= 0 || blueTroops === 0;
  const redDead = !redPl || redPl.hp <= 0 || redTroops === 0;

  if (!blueDead && !redDead && vs.timeLeft > 0) return false;

  let winner = 'draw';
  let reason = 'Hai phe bất phân thắng bại trong ván này!';

  if (blueDead && !redDead) {
    winner = 'red';
    reason = blueTroops === 0
      ? 'Phe Đỏ đã tiêu diệt toàn bộ Quân Lính Xanh!'
      : 'Phe Đỏ đã hạ gục Bomberman Xanh (0 HP)!';
  } else if (redDead && !blueDead) {
    winner = 'blue';
    reason = redTroops === 0
      ? 'Phe Xanh đã tiêu diệt toàn bộ Quân Lính Đỏ!'
      : 'Phe Xanh đã hạ gục Bomberman Đỏ (0 HP)!';
  } else if (vs.timeLeft <= 0) {
    const bScore = blueTroops * 25 + (bluePl ? bluePl.hp : 0);
    const rScore = redTroops * 25 + (redPl ? redPl.hp : 0);
    if (bScore > rScore) { winner = 'blue'; reason = 'Hết giờ! Phe Xanh áp đảo quân số & HP!'; }
    else if (rScore > bScore) { winner = 'red'; reason = 'Hết giờ! Phe Đỏ áp đảo quân số & HP!'; }
    else { winner = 'draw'; reason = 'Hết giờ! Hai phe ngang tài ngang sức!'; }
  }

  if (winner === 'blue') vs.scores.blue++;
  else if (winner === 'red') vs.scores.red++;

  finishVsRound(winner, reason);
  return true;
}

function finishVsRound(winner, reason) {
  const finishedRound = vs.round;
  if (state.gameMode === 'online' && net.isHost && net.conn && net.connected) {
    try {
      net.conn.send({
        type: finishedRound >= VS_TOTAL_ROUNDS ? 'match_end' : 'round_end',
        winner, reason, round: finishedRound, scores: vs.scores
      });
    } catch (e) {}
  }

  if (finishedRound >= VS_TOTAL_ROUNDS) {
    showVsMatchEndOverlay();
  } else {
    showVsRoundOverlay(winner, reason, finishedRound);
  }
}

function showVsRoundOverlay(winner, reason, finishedRound) {
  state.phase = 'vs_round_end';
  vs.autoNextTimer = 3.6;
  roundBanner.classList.remove('show');
  if (winner === vs.myTeam) audio.playStageClear();
  else audio.playGameOver();

  vsRoundPill.textContent = `KẾT THÚC VÁN ${finishedRound}/${VS_TOTAL_ROUNDS}`;
  if (winner === 'blue') {
    vsRoundTitle.textContent = '🔵 PHE XANH THẮNG VÁN!';
    vsRoundTitle.style.color = '#1d4ed8';
    vsRoundPill.style.background = '#2563eb';
  } else if (winner === 'red') {
    vsRoundTitle.textContent = '🔴 PHE ĐỎ THẮNG VÁN!';
    vsRoundTitle.style.color = '#dc2626';
    vsRoundPill.style.background = '#dc2626';
  } else {
    vsRoundTitle.textContent = '⚖️ HÒA VÁN ĐẤU!';
    vsRoundTitle.style.color = '#b45309';
    vsRoundPill.style.background = '#d97706';
  }

  vsRoundReason.textContent = reason;
  vsRoundBlueSc.textContent = vs.scores.blue;
  vsRoundRedSc.textContent = vs.scores.red;

  const nextMap = ONLINE_MAPS[finishedRound % ONLINE_MAPS.length];
  const canControl = state.gameMode === 'bot_vs' || net.isHost;
  vsRoundNextInfo.textContent = `Tiếp theo — Ván ${finishedRound + 1}/${VS_TOTAL_ROUNDS}: ${nextMap.icon} ${nextMap.name}`;
  btnVsNextRound.style.display = canControl ? 'block' : 'none';

  updateHUD();
  vsRoundOverlay.classList.remove('hidden');
}

function showVsMatchEndOverlay() {
  state.phase = 'vs_match_end';
  roundBanner.classList.remove('show');
  const b = vs.scores.blue;
  const r = vs.scores.red;

  if (b > r) {
    vsEndTitle.textContent = '🏆 PHE XANH VÔ ĐỊCH!';
    vsEndTitle.style.color = '#1d4ed8';
    vsEndSub.textContent = vs.myTeam === 'blue' ? 'Chúc mừng bạn đã thắng chung cuộc 5 bản đồ!' : 'Phe Xanh đã chiến thắng sau 5 ván đấu!';
    if (vs.myTeam === 'blue') audio.playStageClear(); else audio.playGameOver();
  } else if (r > b) {
    vsEndTitle.textContent = '🏆 PHE ĐỎ VÔ ĐỊCH!';
    vsEndTitle.style.color = '#dc2626';
    vsEndSub.textContent = vs.myTeam === 'red' ? 'Chúc mừng bạn đã thắng chung cuộc 5 bản đồ!' : 'Phe Đỏ đã chiến thắng sau 5 ván đấu!';
    if (vs.myTeam === 'red') audio.playStageClear(); else audio.playGameOver();
  } else {
    vsEndTitle.textContent = '🤝 HÒA CHUNG CUỘC!';
    vsEndTitle.style.color = '#b45309';
    vsEndSub.textContent = 'Cả 2 phe quá cân tài cân sức sau 5 ván đấu!';
    audio.playStageClear();
  }

  vsEndBlueSc.textContent = b;
  vsEndRedSc.textContent = r;
  updateHUD();
  vsMatchEndOverlay.classList.remove('hidden');
}

function sendGuestInput(forceBomb) {
  if (state.gameMode !== 'online' || net.isHost || !net.conn || !net.connected) return;
  const k = state.keys;
  const sig = `${k.up ? 1 : 0}${k.down ? 1 : 0}${k.left ? 1 : 0}${k.right ? 1 : 0}`;
  if (!forceBomb && sig === net.lastInpSig && net.inpAccum < 0.07) return;
  net.lastInpSig = sig;
  net.inpAccum = 0;
  try {
    net.conn.send({ type: 'inp', u: k.up, d: k.down, l: k.left, r: k.right, b: !!forceBomb });
  } catch (e) {}
}

function sendHostSnapshot() {
  if (state.gameMode !== 'online' || !net.isHost || !net.conn || !net.connected) return;
  const bPl = vs.bombers.blue;
  const rPl = vs.bombers.red;
  const packBomber = (p) => [
    +p.x.toFixed(3), +p.y.toFixed(3), p.dir, p.hp,
    +p.stunTimer.toFixed(2), +p.shockTimer.toFixed(2),
    +p.electricInvuln.toFixed(2), +p.bombInvuln.toFixed(2),
    p.maxBombs, p.fireRange, p.speedLevel, +p.walkCycle.toFixed(2)
  ];

  const packet = {
    type: 'snap',
    rd: vs.round,
    sc: [vs.scores.blue, vs.scores.red],
    tm: +vs.timeLeft.toFixed(1),
    p: [packBomber(bPl), packBomber(rPl)],
    t: vs.troopers.map(tr => [tr.id, tr.team, +tr.x.toFixed(2), +tr.y.toFixed(2), tr.dir]),
    b: state.bombs.map(b => [b.r, b.c, +b.fuse.toFixed(2), b.maxFuse, b.owner]),
    f: state.flames.map(f => [f.r, f.c, +f.life.toFixed(2), f.maxLife]),
    pu: state.powerups.map(u => [u.r, u.c, u.type])
  };
  if (vs.gridDirty) {
    packet.g = serializeGrid();
    vs.gridDirty = false;
  }
  if (vs.pendingEvents.length > 0) {
    packet.ev = vs.pendingEvents.splice(0);
  }
  try { net.conn.send(packet); } catch (e) {}
}

function updateVs(dt) {
  if (vs.roundBannerTimer > 0) {
    vs.roundBannerTimer = Math.max(0, vs.roundBannerTimer - dt);
    if (vs.roundBannerTimer === 0) roundBanner.classList.remove('show');
  }

  // Tự động sang ván tiếp theo sau 3.6s (Host hoặc Bot mode)
  if (state.phase === 'vs_round_end' && (state.gameMode === 'bot_vs' || net.isHost)) {
    vs.autoNextTimer -= dt;
    if (vs.autoNextTimer <= 0) {
      buildVsRound(vs.round + 1);
    }
    return;
  }

  if (state.phase !== 'playing') return;

  // Cập nhật hạt & popup cục bộ
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 6 * dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.popups.length - 1; i >= 0; i--) {
    const p = state.popups[i];
    p.life -= dt; p.y -= 0.9 * dt;
    if (p.life <= 0) state.popups.splice(i, 1);
  }

  // GUEST (Online): gửi input lên Host & nội suy 60FPS cực mượt
  if (state.gameMode === 'online' && !net.isHost) {
    net.inpAccum += dt;
    sendGuestInput(false);
    const lerpRate = Math.min(1, dt * 18);
    ['blue', 'red'].forEach(tm => {
      const p = vs.bombers[tm];
      if (!p) return;
      p.x += (p.tx - p.x) * lerpRate;
      p.y += (p.ty - p.y) * lerpRate;
      if (p.stunTimer > 0) p.stunTimer = Math.max(0, p.stunTimer - dt);
      if (p.shockTimer > 0) p.shockTimer = Math.max(0, p.shockTimer - dt);
    });
    for (let i = 0; i < vs.troopers.length; i++) {
      const tr = vs.troopers[i];
      tr.x += (tr.tx - tr.x) * lerpRate;
      tr.y += (tr.ty - tr.y) * lerpRate;
      tr.bob += dt * 9;
    }
    return;
  }

  // HOST (Online) hoặc BOT MODE: chạy toàn bộ vật lý chuẩn xác
  if (vs.formationTimer > 0) vs.formationTimer = Math.max(0, vs.formationTimer - dt);

  vs.timeLeft = Math.max(0, vs.timeLeft - dt);
  const secNow = Math.ceil(vs.timeLeft);
  if (secNow !== vs.lastSecDisplayed) {
    vs.lastSecDisplayed = secNow;
    vsTimer.textContent = secNow + 's';
    vsTimer.classList.toggle('danger', secNow <= 25);
  }

  // Xử lý đặt bom từ Guest
  if (vs.remoteBombQueued) {
    vs.remoteBombQueued = false;
    placeVsBomb(vs.bombers.red);
  }

  // Cập nhật bom
  for (let i = state.bombs.length - 1; i >= 0; i--) {
    const b = state.bombs[i];
    b.fuse -= dt;
    if (b.fuse <= 0) detonateVsBomb(b);
  }

  // Cập nhật lửa nổ: gây -30 HP (1.5x) lên Bomberman (vẫn đi được!) & hạ lính ĐỊCH
  const bPl = vs.bombers.blue;
  const rPl = vs.bombers.red;
  const br = bPl ? Math.floor(bPl.y) : -1, bc = bPl ? Math.floor(bPl.x) : -1;
  const rr = rPl ? Math.floor(rPl.y) : -1, rc = rPl ? Math.floor(rPl.x) : -1;

  for (let i = state.flames.length - 1; i >= 0; i--) {
    const f = state.flames[i];
    f.life -= dt;
    if (f.life <= 0) {
      state.flames.splice(i, 1);
      continue;
    }
    if (bPl && f.r === br && f.c === bc) hurtVsBomberByBomb(bPl);
    if (rPl && f.r === rr && f.c === rc) hurtVsBomberByBomb(rPl);

    for (let j = vs.troopers.length - 1; j >= 0; j--) {
      const tr = vs.troopers[j];
      // Bom chỉ tiêu diệt lính ĐỊCH (không tự giết lính đồng đội)
      if (tr.team !== f.owner && Math.floor(tr.y) === f.r && Math.floor(tr.x) === f.c) {
        vs.troopers.splice(j, 1);
        pushVsEvent(['kill', tr.x, tr.y, tr.team]);
        updateHUD();
      }
    }
  }

  // Cập nhật 2 Bomberman
  updateVsBomber(vs.bombers.blue, state.keys, dt);
  const redKeys = state.gameMode === 'bot_vs' ? computeBotRedKeys(dt) : vs.remoteKeys;
  updateVsBomber(vs.bombers.red, redKeys, dt);

  // Cập nhật quân lính Xanh & Đỏ
  updateVsTroopers(dt);

  // Kiểm tra điều kiện thắng ván
  if (checkVsRoundWinner()) return;

  // Host đồng bộ 20Hz tới Guest
  if (state.gameMode === 'online' && net.isHost) {
    net.syncAccum += dt;
    if (net.syncAccum >= 0.05) {
      net.syncAccum = 0;
      sendHostSnapshot();
    }
  }
}
