'use strict';

/* =======================================================================
   CỜ CÁ NGỰA XÓM TRỌ — MATCH CONTROLLER, AVATAR DRAFT, DICE & 60FPS LOOP
   ======================================================================= */
function canHumanRollNow() {
  if (!state.matchStarted || state.gameOver || state.phase !== 'roll') return false;
  const curSeat = state.seats[state.turnSeat];
  if (!curSeat || curSeat.type !== 'human') return false;
  if (state.mode === 'p2p') return state.turnSeat === state.net.mySeat;
  return true;
}

function canHumanSelectHorseNow() {
  if (!state.matchStarted || state.gameOver || state.phase !== 'choose') return false;
  const curSeat = state.seats[state.turnSeat];
  if (!curSeat || curSeat.type !== 'human') return false;
  if (state.mode === 'p2p') return state.turnSeat === state.net.mySeat;
  return true;
}

function enterPlayScreen(pillText, roomTitleText) {
  lobbyView.classList.add('hidden');
  playView.classList.remove('hidden');
  roomPill.textContent = pillText;
  btnChat.style.display = 'inline-flex';
  btnBackLobby.style.display = 'inline-flex';
  btnCopyInvite.style.display = state.mode === 'p2p' ? 'inline-flex' : 'none';
  reactRow.style.display = state.mode === 'p2p' ? 'flex' : 'none';
  toggleRoomChat(false);
  chatTitle.textContent = state.mode === 'p2p'
    ? `PHÒNG CHAT • PHÒNG ${state.roomNum}`
    : `PHÒNG CHAT CỜ CÁ NGỰA`;
  clearRoomChat(
    state.mode === 'p2p'
      ? `💬 Đã mở phòng chat ${roomTitleText}! Nhấn phím T để mở/đóng nhanh.`
      : '💬 Khung chat cục bộ (Vào 1 trong 5 Phòng Online để chat 2–4 người trực tiếp!).'
  );
  overlayResult.classList.add('hidden');
  requestAnimationFrame(resizeBoardCanvas);
}

function backToLobby() {
  clearTimeout(state.botTimer);
  clearTimeout(state.rollTimer);
  cancelHandShake();
  cleanupP2P();
  state.mode = 'lobby';
  state.roomNum = null;
  state.matchStarted = false;
  state.diceAnim = null;
  playView.classList.add('hidden');
  lobbyView.classList.remove('hidden');
  roomPill.textContent = 'SẢNH 5 PHÒNG';
  toggleRoomChat(false);
  btnChat.style.display = 'none';
  btnBackLobby.style.display = 'none';
  btnCopyInvite.style.display = 'none';
  overlaySetup.classList.add('hidden');
  overlayResult.classList.add('hidden');
  if (window.history && window.history.replaceState) {
    window.history.replaceState({}, '', window.location.pathname);
  }
}

/* =======================================================================
   PRE-GAME AVATAR DRAFT LOGIC ("AI CHỌN TRƯỚC ĐƯỢC TRƯỚC!")
   ======================================================================= */
function applyAvatarClaimAuthoritative(seatId, avatarId) {
  const s = state.seats[seatId];
  if (!s || s.type === 'empty') return false;
  if (avatarId === null) {
    s.avatarId = null;
    s.picked = true;
    LudoPieces.clearCache();
    return true;
  }
  const owner = findAvatarOwnerSeat(avatarId);
  if (owner !== -1 && owner !== seatId) {
    return false; // Already claimed by someone who picked earlier!
  }
  s.avatarId = avatarId;
  s.picked = true;
  LudoPieces.clearCache();
  return true;
}

function handleUserPickAvatar(avatarId) {
  audio.unlock();
  const pickSeat = getCurrentPickingSeatId();

  if (state.mode === 'p2p') {
    if (state.net.isHost) {
      const ok = applyAvatarClaimAuthoritative(0, avatarId);
      if (!ok) {
        audio.playBlocked();
        showToast('⚡ Ảnh này đã có người chọn trước rồi!');
        return;
      }
      audio.playPick();
      broadcastSetupState();
      renderSetupOverlay();
      syncHUD();
    } else {
      const owner = findAvatarOwnerSeat(avatarId);
      if (avatarId && owner !== -1 && owner !== state.net.mySeat) {
        audio.playBlocked();
        showToast('⚡ Ảnh này đã có người chọn trước rồi!');
        return;
      }
      audio.playPick();
      sendToHost({ type: 'claimAvatar', avatarId });
    }
    return;
  }

  // Offline Local or Bot mode
  const ok = applyAvatarClaimAuthoritative(pickSeat, avatarId);
  if (!ok) {
    audio.playBlocked();
    showToast('⚡ Ảnh này đã có người chọn trước rồi! Hãy chọn ảnh khác.');
    return;
  }
  audio.playPick();

  if (state.mode === 'local') {
    // Advance picker smoothly to next seat that hasn't picked yet
    const nextUnpicked = state.activeSeats.findIndex((sid, idx) => idx > state.localPickIdx && !state.seats[sid].picked);
    if (nextUnpicked !== -1) {
      state.localPickIdx = nextUnpicked;
    } else {
      const anyUnpicked = state.activeSeats.findIndex(sid => !state.seats[sid].picked);
      if (anyUnpicked !== -1) state.localPickIdx = anyUnpicked;
    }
  }
  renderSetupOverlay();
  syncHUD();
}

function autoAssignBotAvatars(useAvatarsForBots) {
  const pool = AvatarCatalog.getList().map(a => a.id).filter(id => findAvatarOwnerSeat(id) === -1);
  // Shuffle unclaimed photos cleanly
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
  }
  let pIdx = 0;
  for (let i = 0; i < state.activeSeats.length; i++) {
    const sid = state.activeSeats[i];
    const s = state.seats[sid];
    if (s.type === 'bot') {
      s.avatarId = (useAvatarsForBots && pIdx < pool.length) ? pool[pIdx++] : null;
      s.picked = true;
    }
  }
  LudoPieces.clearCache();
}

function launchMatchFromSetup(forceAllNormal = false) {
  audio.unlock();
  audio.playJoin();

  if (forceAllNormal) {
    for (let i = 0; i < 4; i++) {
      if (state.seats[i]) {
        state.seats[i].avatarId = null;
        state.seats[i].picked = true;
      }
    }
    LudoPieces.clearCache();
  }

  if (state.mode === 'p2p') {
    if (!state.net.isHost) return;
    // Build activeSeats: all connected humans + optionally fill Bots up to 4 seats!
    const humans = state.seats.filter(s => s.type === 'human' && s.connected).map(s => s.id);
    if (state.fillBotsInP2P) {
      state.activeSeats = [0, 1, 2, 3];
      for (let i = 0; i < 4; i++) {
        if (state.seats[i].type === 'empty') {
          state.seats[i] = {
            id: i,
            name: `Bot ${PLAYERS_META[i].name}`,
            type: 'bot',
            connected: false,
            isHost: false,
            peerId: null,
            avatarId: null,
            picked: true
          };
        }
      }
    } else {
      if (humans.length < 2) {
        showToast('⚠️ Cần ít nhất 2 người (hoặc bật Điền thêm Bot) để bắt đầu!');
        return;
      }
      state.activeSeats = humans;
    }
    const anyHumanUsedAvatar = !forceAllNormal && state.seats.some(s => s.type === 'human' && s.avatarId);
    autoAssignBotAvatars(anyHumanUsedAvatar);

    broadcastFromHost({
      type: 'matchStart',
      seats: serializeSeats(),
      activeSeats: state.activeSeats,
      wins: state.wins,
      turnOrderIdx: 0
    });
    beginMatchLocalState(0);
    return;
  }

  // Local or vs Bot
  const anyHumanUsedAvatar = !forceAllNormal && state.seats.some(s => s.type === 'human' && s.avatarId);
  autoAssignBotAvatars(anyHumanUsedAvatar);
  beginMatchLocalState(0);
}

function beginMatchLocalState(startOrderIdx = 0) {
  clearTimeout(state.botTimer);
  clearTimeout(state.rollTimer);
  cancelHandShake();
  state.matchStarted = true;
  state.gameOver = false;
  state.winnerSeat = null;
  state.horses = LudoEngine.createHorses(state.activeSeats);
  state.turnOrderIdx = startOrderIdx;
  state.turnSeat = state.activeSeats[startOrderIdx];
  state.phase = 'roll';
  state.diceValue = 6;
  state.bonusChain = 0;
  state.legalMoves = [];
  state.hoverMove = null;
  state.diceAnim = null;
  state.animHop = null;
  state.animKick = null;
  state.bursts = [];
  state.particles = [];

  overlaySetup.classList.add('hidden');
  overlayResult.classList.add('hidden');
  renderDiceFace(6, false);
  resizeBoardCanvas();
  syncHUD();

  showToast('🐴 XUẤT PHÁT! Giữ bàn tay lắc rồi thả để tung xúc xắc (1 hoặc 6 ra quân)!');
  scheduleBotStep();
}

function openOfflineSetup(mode) {
  savePlayerName();
  audio.unlock();
  audio.playJoin();
  cleanupP2P();

  state.mode = mode;
  state.wins = [0, 0, 0, 0];
  state.matchStarted = false;
  state.seats = makeEmptySeats();
  state.activeSeats = getActiveSeatsForCount(state.playerCount);
  state.localPickIdx = 0;

  for (let i = 0; i < state.activeSeats.length; i++) {
    const sid = state.activeSeats[i];
    const pm = PLAYERS_META[sid];
    if (mode === 'local') {
      state.seats[sid] = {
        id: sid,
        name: i === 0 ? state.myName : `Người ${i + 1}`,
        type: 'human',
        connected: true,
        isHost: i === 0,
        peerId: null,
        avatarId: null,
        picked: false
      };
    } else {
      state.seats[sid] = {
        id: sid,
        name: i === 0 ? state.myName : `Bot ${pm.name}`,
        type: i === 0 ? 'human' : 'bot',
        connected: i === 0,
        isHost: i === 0,
        peerId: null,
        avatarId: null,
        picked: i > 0
      };
    }
  }

  enterPlayScreen(
    mode === 'local' ? `${state.playerCount}P CHUNG MÁY` : `ĐẤU ${state.playerCount - 1} BOT`,
    mode === 'local' ? 'Cờ Cá Ngựa Chung Máy' : 'Cờ Cá Ngựa Đấu Máy'
  );
  overlaySetup.classList.remove('hidden');
  renderSetupOverlay();
  syncHUD();
}

/* =======================================================================
   DICE ROLL (HOLD HAND -> SHAKE -> RELEASE) & HORSE MOVEMENT FLOW
   ======================================================================= */
function cancelHandShake() {
  state.handShake = null;
  state.handShakePointerId = null;
  state.handShakeViaKey = false;
  updateHandShakeUI(null);
  if (boardCanvas) boardCanvas.style.cursor = 'default';
}

function beginHandShake(source, pointerId, clientX, clientY) {
  audio.unlock();
  if (!canHumanRollNow()) return false;
  if (state.handShake && state.handShake.isLocal) return false;

  // Cancel any fading previous board die so the gripping hand takes over smoothly
  state.diceAnim = null;

  const shake = LudoDice3D.createLiveShakeSession(state.turnSeat, clientX, clientY);
  shake.isLocal = true;
  state.handShake = shake;
  state.handShakePointerId = pointerId !== undefined ? pointerId : null;
  state.handShakeViaKey = source === 'key';

  audio.playHandGrab();
  if (boardCanvas) boardCanvas.style.cursor = 'grabbing';
  syncHUD();
  updateHandShakeUI(shake);

  if (state.mode === 'p2p') {
    const payload = { type: 'shakeStart', seat: state.turnSeat };
    if (state.net.isHost) broadcastFromHost(payload);
    else sendToHost(payload);
  }
  return true;
}

function releaseHandShake() {
  const shake = state.handShake;
  if (!shake || !shake.isLocal || shake.waitingHost) return;

  state.handShakePointerId = null;
  state.handShakeViaKey = false;
  if (boardCanvas) boardCanvas.style.cursor = 'default';

  if (!canHumanRollNow()) {
    cancelHandShake();
    syncHUD();
    return;
  }

  const throwParams = LudoDice3D.buildThrowParamsFromShake(shake);

  if (state.mode === 'p2p' && !state.net.isHost) {
    // Keep hand visually alive during brief P2P roundtrip so release is seamless!
    shake.waitingHost = true;
    state.phase = 'rolling';
    updateHandShakeUI(shake);
    syncHUD();
    sendToHost({ type: 'reqRoll', throwParams });
    return;
  }

  state.handShake = null;
  updateHandShakeUI(null);
  hostPerformDiceRoll(throwParams);
}

function hostPerformDiceRoll(throwParams = null) {
  if (!state.matchStarted || state.gameOver || state.phase !== 'roll') return;
  const seat = state.turnSeat;
  const value = 1 + Math.floor(Math.random() * 6);
  const legal = LudoEngine.getLegalMoves(state.horses, state.activeSeats, seat, value);
  const noMove = legal.length === 0;

  if (state.mode === 'p2p' && state.net.isHost) {
    broadcastFromHost({ type: 'diceRoll', seat, value, legalMoves: legal, noMove, throwParams });
  }
  playDiceRollVisual(seat, value, legal, noMove, throwParams);
}

function playDiceRollVisual(seat, finalValue, legalMoves, noMove, throwParams = null) {
  clearTimeout(state.rollTimer);
  cancelHandShake();
  state.phase = 'rolling';
  state.legalMoves = [];
  state.hoverMove = null;

  const sim = LudoDice3D.createRollSimulation(seat, finalValue, throwParams);
  sim.holdDur = noMove ? 0.72 : 0.62;
  state.diceAnim = sim;

  renderDiceFace(finalValue, true);
  syncHUD();

  let settled = false;
  const finishRoll = () => {
    if (settled) return;
    settled = true;
    clearTimeout(state.rollTimer);
    if (!state.matchStarted || state.gameOver) return;
    if (state.diceAnim && state.diceAnim !== sim) return;

    state.diceValue = finalValue;
    renderDiceFace(finalValue, false);
    audio.playDiceLand(finalValue);

    const pm = PLAYERS_META[seat];
    const sName = state.seats[seat].name;

    if (finalValue === 1 || finalValue === 6) {
      spawnDiceDust(sim.landPos.x, sim.landPos.y, 1, true);
      spawnLudoFX(
        Math.max(1.2, 7 - sim.landPos.y - 1.45),
        7 + sim.landPos.x,
        finalValue === 6 ? 'SỐ 6!!' : 'SỐ 1!!',
        '#fde047',
        '#dc2626'
      );
    }

    if (noMove) {
      showToast(`🎲 ${pm.emoji} ${sName} đổ ${finalValue} — Không có ngựa đi được!`);
      state.phase = 'moving';
      syncHUD();
      // Authoritative turn pass after short pause
      if (state.mode !== 'p2p' || state.net.isHost) {
        state.rollTimer = setTimeout(() => {
          advanceTurnAuthoritative(false);
        }, 760);
      }
    } else {
      state.legalMoves = legalMoves;
      state.phase = 'choose';
      syncHUD();

      // If Bot's turn -> AI chooses move automatically!
      if (state.seats[seat].type === 'bot' && (state.mode !== 'p2p' || state.net.isHost)) {
        state.botTimer = setTimeout(() => {
          const best = LudoEngine.chooseAIMove(state.horses, state.activeSeats, seat, finalValue);
          if (best) hostExecuteHorseMove(best);
          else advanceTurnAuthoritative(false);
        }, 420);
      }
    }
  };

  sim.onLand = finishRoll;
  // Safety fallback if browser tab is backgrounded and pauses requestAnimationFrame
  state.rollTimer = setTimeout(finishRoll, Math.ceil(sim.rollDur * 1000) + 140);
}

function buildHopPath(mv) {
  const path = [];
  if (mv.kind === 'deploy') {
    path.push(LudoEngine.gridCoordOf(mv.p, mv.h, -1));
    path.push(LudoEngine.gridCoordOf(mv.p, mv.h, 0));
    return path;
  }
  if (mv.kind === 'ladder') {
    path.push(LudoEngine.gridCoordOf(mv.p, mv.h, LudoEngine.GATE_PROG));
    for (let pr = LudoEngine.LADDER_START; pr <= mv.to; pr++) {
      path.push(LudoEngine.gridCoordOf(mv.p, mv.h, pr));
    }
    return path;
  }
  for (let pr = mv.from; pr <= mv.to; pr++) {
    path.push(LudoEngine.gridCoordOf(mv.p, mv.h, pr));
  }
  return path;
}

function hostExecuteHorseMove(mv) {
  if (!state.matchStarted || state.gameOver || state.phase !== 'choose') return;
  const clone = LudoEngine.cloneHorses(state.horses);
  const won = LudoEngine.applyMove(clone, mv);

  let bonusRoll = false;
  let nextIdx = (state.turnOrderIdx + 1) % state.activeSeats.length;
  if (!won && (state.diceValue === 1 || state.diceValue === 6) && state.bonusChain < 2) {
    bonusRoll = true;
    nextIdx = state.turnOrderIdx;
  }

  const winnerSeat = won ? mv.p : null;
  if (state.mode === 'p2p' && state.net.isHost) {
    broadcastFromHost({ type: 'horseMove', move: mv, nextTurnOrderIdx: nextIdx, bonusRoll, winnerSeat });
  }
  animateAndCommitMove(mv, nextIdx, bonusRoll, winnerSeat);
}

function animateAndCommitMove(mv, nextTurnOrderIdx, bonusRoll, winnerSeat) {
  state.phase = 'moving';
  state.legalMoves = [];
  state.hoverMove = null;
  // Gently fade out landed board die once a horse begins moving so the board stays clear
  if (state.diceAnim && state.diceAnim.landed && state.diceAnim.dismissAt === null) {
    state.diceAnim.dismissAt = Math.max(0, (performance.now() - state.diceAnim.startTime) / 1000);
  }
  syncHUD();

  const path = buildHopPath(mv);
  const kickedFrom = mv.kick
    ? LudoEngine.gridCoordOf(mv.kick.p, mv.kick.h, state.horses[mv.kick.p][mv.kick.h].progress)
    : null;

  state.animHop = {
    p: mv.p,
    h: mv.h,
    path,
    start: performance.now(),
    stepDur: mv.kind === 'deploy' ? 210 : 125,
    lastSoundStep: -1,
    onDone: () => {
      LudoEngine.applyMove(state.horses, mv);
      const destCoord = LudoEngine.gridCoordOf(mv.p, mv.h, mv.to);

      if (mv.kick && kickedFrom) {
        const stableCoord = LudoEngine.gridCoordOf(mv.kick.p, mv.kick.h, -1);
        state.animKick = {
          p: mv.kick.p,
          h: mv.kick.h,
          from: kickedFrom,
          to: stableCoord,
          start: performance.now(),
          dur: 460
        };
        audio.playKick();
        spawnLudoFX(destCoord.r, destCoord.c, 'ĐÁ BAY!', '#ffe600', '#dc2626');
        showToast(`💥 ${state.seats[mv.p].name} ĐÁ BAY ngựa ${PLAYERS_META[mv.kick.p].name} về chuồng!`);
      } else if (mv.kind === 'deploy') {
        audio.playDeploy();
        spawnLudoFX(destCoord.r, destCoord.c, 'XUẤT QUÂN!', '#38bdf8', '#1b2234');
      } else if (mv.kind === 'ladder' || mv.kind === 'climb') {
        audio.playHome();
        spawnLudoFX(destCoord.r, destCoord.c, `BẬC ${mv.to - 51} ★`, '#fde047', '#15803d');
      }

      if (winnerSeat !== null && winnerSeat !== undefined) {
        state.gameOver = true;
        state.phase = 'over';
        state.winnerSeat = winnerSeat;
        state.wins[winnerSeat]++;
        syncHUD();
        showResultModal(winnerSeat);
        return;
      }

      if (bonusRoll) {
        state.bonusChain++;
        showToast(`🎲 Đổ ${state.diceValue} — ${state.seats[mv.p].name} được THÊM LƯỢT!`);
      } else {
        state.bonusChain = 0;
      }

      state.turnOrderIdx = nextTurnOrderIdx;
      state.turnSeat = state.activeSeats[state.turnOrderIdx];
      state.phase = 'roll';
      syncHUD();
      scheduleBotStep();
    }
  };
}

function advanceTurnAuthoritative(bonusRoll) {
  if (state.gameOver) return;
  if (!bonusRoll) {
    state.bonusChain = 0;
    state.turnOrderIdx = (state.turnOrderIdx + 1) % state.activeSeats.length;
    state.turnSeat = state.activeSeats[state.turnOrderIdx];
  }
  state.phase = 'roll';
  state.legalMoves = [];
  state.hoverMove = null;
  if (state.mode === 'p2p' && state.net.isHost) {
    broadcastFromHost({ type: 'nextTurn', turnOrderIdx: state.turnOrderIdx });
  }
  syncHUD();
  scheduleBotStep();
}

function scheduleBotStep() {
  clearTimeout(state.botTimer);
  if (!state.matchStarted || state.gameOver || state.phase !== 'roll') return;
  if (state.mode === 'p2p' && !state.net.isHost) return;
  const curSeat = state.seats[state.turnSeat];
  if (!curSeat || curSeat.type !== 'bot') return;

  state.botTimer = setTimeout(() => {
    if (state.matchStarted && !state.gameOver && state.phase === 'roll' && state.seats[state.turnSeat].type === 'bot') {
      hostPerformDiceRoll();
    }
  }, 520);
}

function showResultModal(winnerSeat) {
  audio.playWin();
  const wm = PLAYERS_META[winnerSeat] || PLAYERS_META[0];
  const wName = state.seats[winnerSeat] ? state.seats[winnerSeat].name : wm.name;
  const isMyWin =
    (state.mode === 'p2p' && winnerSeat === state.net.mySeat) ||
    (state.mode === 'bot' && winnerSeat === 0) ||
    state.mode === 'local';

  resBanner.textContent = isMyWin ? '🏆 VÔ ĐỊCH ĐƯỜNG ĐUA!' : '🏁 KẾT THÚC CHẶNG ĐUA!';
  resBanner.style.background = isMyWin ? 'linear-gradient(180deg, #22c55e, #15803d)' : '#ff4757';
  resTitle.textContent = `${wm.emoji} ${wName.toUpperCase()} VỀ ĐÍCH!`;
  resSub.textContent = `Cả 4 chiến mã ${wm.name} đã chiếm trọn bậc 6-5-4-3 trên chuồng đích! Làm ván mới chọn lại avatar đua tiếp nhé!`;

  setTimeout(() => {
    if (state.gameOver) overlayResult.classList.remove('hidden');
  }, 600);
}

/* =======================================================================
   CANVAS CLICK / HOVER TO PICK MOVABLE HORSE
   ======================================================================= */
function findHoveredLegalMove(sx, sy) {
  if (!canHumanSelectHorseNow() || state.legalMoves.length === 0) return null;
  let best = null;
  let bestDist = state.cell * 0.78;
  for (let i = 0; i < state.legalMoves.length; i++) {
    const mv = state.legalMoves[i];
    const hs = state.horses[mv.p][mv.h];
    const coord = LudoEngine.gridCoordOf(mv.p, mv.h, hs.progress);
    const pt = gridCenter(coord.r, coord.c);
    const dist = Math.hypot(sx - pt.x, sy - pt.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = mv;
    }
  }
  return best;
}

boardCanvas.addEventListener('pointermove', (e) => {
  if (state.handShake && state.handShake.isLocal) return;
  if (canHumanRollNow()) {
    state.hoverMove = null;
    boardCanvas.style.cursor = 'grab';
    return;
  }
  if (!canHumanSelectHorseNow()) {
    state.hoverMove = null;
    boardCanvas.style.cursor = 'default';
    return;
  }
  const rect = boardCanvas.getBoundingClientRect();
  state.hoverMove = findHoveredLegalMove(e.clientX - rect.left, e.clientY - rect.top);
  boardCanvas.style.cursor = state.hoverMove ? 'pointer' : 'default';
});

boardCanvas.addEventListener('pointerleave', () => {
  state.hoverMove = null;
  if (!(state.handShake && state.handShake.isLocal)) {
    boardCanvas.style.cursor = 'default';
  }
});

boardCanvas.addEventListener('pointerdown', (e) => {
  audio.unlock();
  // During Roll phase, player can also grab & shake directly on the board!
  if (canHumanRollNow()) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    beginHandShake('pointer', e.pointerId, e.clientX, e.clientY);
    return;
  }
  if (!canHumanSelectHorseNow()) return;
  const rect = boardCanvas.getBoundingClientRect();
  const mv = findHoveredLegalMove(e.clientX - rect.left, e.clientY - rect.top);
  if (!mv) return;

  if (state.mode === 'p2p' && !state.net.isHost) {
    state.phase = 'moving';
    state.legalMoves = [];
    state.hoverMove = null;
    syncHUD();
    sendToHost({ type: 'reqMove', horseIdx: mv.h });
  } else {
    hostExecuteHorseMove(mv);
  }
});

boardCanvas.addEventListener('contextmenu', (e) => e.preventDefault());

/* =======================================================================
   UI BUTTONS, INTERACTIVE HAND GRIP (HOLD -> SHAKE -> RELEASE) & KEYBOARD
   ======================================================================= */
function onHandPadPointerDown(e) {
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  if (!canHumanRollNow()) return;
  e.preventDefault();
  beginHandShake('pointer', e.pointerId, e.clientX, e.clientY);
}

if (handRollPad) handRollPad.addEventListener('pointerdown', onHandPadPointerDown);
if (diceTray) diceTray.addEventListener('pointerdown', onHandPadPointerDown);

window.addEventListener('pointermove', (e) => {
  if (!state.handShake || !state.handShake.isLocal) return;
  if (state.handShakePointerId !== null && e.pointerId !== state.handShakePointerId) return;
  LudoDice3D.feedLiveShakePointer(state.handShake, e.clientX, e.clientY, state.cell);
});

function onWindowPointerRelease(e) {
  if (!state.handShake || !state.handShake.isLocal) return;
  if (state.handShakePointerId !== null && e.pointerId !== state.handShakePointerId) return;
  releaseHandShake();
}

window.addEventListener('pointerup', onWindowPointerRelease);
window.addEventListener('pointercancel', onWindowPointerRelease);
window.addEventListener('blur', () => {
  if (state.handShake && state.handShake.isLocal) {
    releaseHandShake();
  }
});

roomsGrid.addEventListener('click', (e) => {
  const joinBtn = e.target.closest('[data-join-room]');
  if (joinBtn) { joinOnlineRoom(parseInt(joinBtn.dataset.joinRoom, 10)); return; }
  const copyBtn = e.target.closest('[data-copy-room]');
  if (copyBtn) copyRoomInviteLink(parseInt(copyBtn.dataset.copyRoom, 10));
});

skinPreviewRow.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-skin]');
  if (!btn) return;
  audio.unlock(); audio.playPick();
  setSkin(btn.dataset.skin);
});

stageSkinList.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-skin]');
  if (!btn) return;
  audio.unlock(); audio.playPick();
  setSkin(btn.dataset.skin);
  const s = SKINS.find(x => x.id === state.skin);
  if (s) showToast(`🎨 Đã đổi giao diện quân: ${s.label}!`);
});

playerCountGroup.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-count]');
  if (!btn) return;
  audio.unlock(); audio.playPick();
  state.playerCount = parseInt(btn.dataset.count, 10);
  syncPlayerCountUI();
});

document.getElementById('btnLocalMode').addEventListener('click', () => openOfflineSetup('local'));
document.getElementById('btnBotMode').addEventListener('click', () => openOfflineSetup('bot'));

// Avatar Draft Overlay listeners
avatarGrid.addEventListener('click', (e) => {
  const card = e.target.closest('[data-avatar-id]');
  if (!card) return;
  handleUserPickAvatar(card.dataset.avatarId);
});

setupSeatsRow.addEventListener('click', (e) => {
  if (state.mode !== 'local') return;
  const el = e.target.closest('[data-select-seat]');
  if (!el) return;
  const sid = parseInt(el.dataset.selectSeat, 10);
  const idx = state.activeSeats.indexOf(sid);
  if (idx !== -1) {
    state.localPickIdx = idx;
    audio.playPick();
    renderSetupOverlay();
  }
});

btnPickNormal.addEventListener('click', () => handleUserPickAvatar(null));
btnAllNormal.addEventListener('click', () => launchMatchFromSetup(true));
btnStartMatch.addEventListener('click', () => launchMatchFromSetup(false));
btnSetupCopy.addEventListener('click', () => { if (state.roomNum) copyRoomInviteLink(state.roomNum); });
btnSetupBack.addEventListener('click', backToLobby);

chkFillBots.addEventListener('change', () => {
  state.fillBotsInP2P = chkFillBots.checked;
  if (state.mode === 'p2p' && state.net.isHost) broadcastSetupState();
  renderSetupOverlay();
});

function triggerRematchSetup() {
  if (state.mode === 'p2p' && !state.net.isHost) {
    showToast('⏳ Chờ Chủ phòng mở ván mới nhé!');
    return;
  }
  audio.unlock();
  audio.playJoin();
  clearTimeout(state.botTimer);
  clearTimeout(state.rollTimer);
  cancelHandShake();
  state.diceAnim = null;
  state.matchStarted = false;
  state.gameOver = false;
  state.localPickIdx = 0;

  // Reset seats cleanly back to pre-game avatar draft so players can re-pick or play normal!
  if (state.mode === 'p2p') {
    for (let i = 0; i < 4; i++) {
      if (state.seats[i].type === 'bot') {
        state.seats[i] = { id: i, name: PLAYERS_META[i].name, type: 'empty', connected: false, isHost: false, peerId: null, avatarId: null, picked: false };
      } else {
        state.seats[i].picked = false;
      }
    }
    broadcastFromHost({ type: 'returnSetup', seats: serializeSeats() });
  } else {
    for (let i = 0; i < 4; i++) {
      if (state.seats[i].type === 'human') {
        state.seats[i].picked = false;
      } else if (state.seats[i].type === 'bot') {
        state.seats[i].avatarId = null;
        state.seats[i].picked = true;
      }
    }
    LudoPieces.clearCache();
  }

  overlayResult.classList.add('hidden');
  overlaySetup.classList.remove('hidden');
  renderSetupOverlay();
  syncHUD();
}

btnRematch.addEventListener('click', triggerRematchSetup);
document.getElementById('btnResRematch').addEventListener('click', triggerRematchSetup);
document.getElementById('btnResInspect').addEventListener('click', () => overlayResult.classList.add('hidden'));

btnBackLobby.addEventListener('click', backToLobby);
btnCopyInvite.addEventListener('click', () => { if (state.roomNum) copyRoomInviteLink(state.roomNum); });

btnSound.addEventListener('click', () => {
  const on = audio.toggle();
  soundIcon.textContent = on ? '🔊' : '🔇';
  soundTxt.textContent = on ? 'Âm' : 'Tắt';
  btnSound.classList.toggle('muted', !on);
});

reactRow.addEventListener('click', (e) => {
  const btn = e.target.closest('.react-btn');
  if (!btn) return;
  const msg = btn.dataset.msg;
  const seat = state.mode === 'p2p' ? state.net.mySeat : state.turnSeat;
  const pm = PLAYERS_META[seat] || PLAYERS_META[0];
  audio.playReact();
  showToast(`Bạn: ${msg}`);
  appendRoomChat({ sender: `${state.myName} (${pm.name})`, seat, text: msg, isMe: true });
  if (state.mode === 'p2p') {
    const payload = { type: 'react', seat, name: state.myName, text: msg };
    if (state.net.isHost) broadcastFromHost(payload);
    else sendToHost(payload);
  }
});

btnChat.addEventListener('click', () => { audio.unlock(); audio.playPick(); toggleRoomChat(); });
btnCloseChat.addEventListener('click', () => toggleRoomChat(false));
chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const val = chatInput.value;
  if (!val.trim()) return;
  chatInput.value = '';
  sendRoomChat(val);
});
chatQuickBar.addEventListener('click', (e) => {
  const btn = e.target.closest('.cq-btn');
  if (btn) sendRoomChat(btn.dataset.text || '');
});

playerNameInput.addEventListener('change', savePlayerName);
window.addEventListener('resize', resizeBoardCanvas);
window.addEventListener('beforeunload', cleanupP2P);

window.addEventListener('keydown', (e) => {
  const tag = e.target && e.target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    if (e.code === 'Escape' && state.chatOpen) { e.preventDefault(); toggleRoomChat(false); }
    return;
  }
  if (e.code === 'KeyM') { btnSound.click(); return; }
  if (playView.classList.contains('hidden')) return;

  if (e.code === 'Escape' && state.chatOpen) { e.preventDefault(); toggleRoomChat(false); return; }
  if (e.code === 'KeyT') { e.preventDefault(); toggleRoomChat(); return; }
  if (e.code === 'Space' && overlaySetup.classList.contains('hidden') && !state.chatOpen) {
    e.preventDefault();
    if (!e.repeat && canHumanRollNow()) {
      beginHandShake('key', null, null, null);
    }
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'Space' && state.handShakeViaKey) {
    e.preventDefault();
    releaseHandShake();
  }
});

/* =======================================================================
   SAFE 60FPS ANIMATION LOOP (CLAMPED DT <= 0.05s)
   ======================================================================= */
let lastFrameTime = performance.now();
function tickLoop(now) {
  requestAnimationFrame(tickLoop);
  try {
    const dt = Math.max(0, Math.min(0.05, (now - lastFrameTime) / 1000));
    lastFrameTime = now;
    if (playView.classList.contains('hidden')) return;
    renderLudoBoard(now, dt);
  } catch (err) {
    console.error(err);
  }
}

// Boot & Async discover any extra images in ../images/
initPrefs();
LudoDice3D.initDockCube(diceCube, diceTrayShadow);
renderRoomsLobby();
syncSkinUI();
syncPlayerCountUI();
renderDiceFace(6, false);
AvatarCatalog.discoverExtra(() => renderSetupOverlay());
requestAnimationFrame(tickLoop);

const urlParams = new URLSearchParams(window.location.search);
const autoRoom = parseInt(urlParams.get('room') || '0', 10);
if (autoRoom >= 1 && autoRoom <= 5) {
  joinOnlineRoom(autoRoom);
}
