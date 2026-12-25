'use strict';

/* =======================================================================
   CỜ VUA XÓM TRỌ — GAMEPLAY CONTROLLER, PROMOTION PICKER & 60FPS LOOP
   ======================================================================= */
function canLocalMoveNow() {
  if (state.gameOver || state.botThinking || state.pendingPromo || state.undoPending) return false;
  if (state.mode === 'p2p') return state.connected && state.turn === state.myRole;
  if (state.mode === 'bot') return state.turn === 'W';
  if (state.mode === 'local') return true;
  return false;
}

function enterPlayScreen(pillText, modeLabel) {
  lobbyView.classList.add('hidden');
  playView.classList.remove('hidden');
  roomPill.textContent = pillText;
  modeBadgeLbl.textContent = modeLabel;
  btnChat.style.display = 'inline-flex';
  btnBackLobby.style.display = 'inline-flex';
  btnCopyInvite.style.display = state.mode === 'p2p' ? 'inline-flex' : 'none';
  reactRow.style.display = state.mode === 'p2p' ? 'flex' : 'none';
  toggleRoomChat(false);
  chatTitle.textContent = state.mode === 'p2p'
    ? `PHÒNG CHAT • PHÒNG ${state.roomNum}`
    : 'PHÒNG CHAT CỜ VUA (CỤC BỘ)';
  clearRoomChat(
    state.mode === 'p2p'
      ? `💬 Đã mở phòng chat Phòng ${state.roomNum}! Nhấn phím T để mở/đóng nhanh.`
      : '💬 Khung chat cục bộ (Vào 1 trong 5 Phòng Online để chat trực tiếp với đối thủ!).'
  );
  overlayResult.classList.add('hidden');
  overlayWait.classList.add('hidden');
  overlayPromo.classList.add('hidden');
  if (overlayUndo) overlayUndo.classList.add('hidden');
  requestAnimationFrame(resizeBoardCanvas);
}

function backToLobby() {
  clearTimeout(state.botTimer);
  state.botThinking = false;
  state.pendingPromo = null;
  state.undoPending = null;
  if (overlayUndo) overlayUndo.classList.add('hidden');
  cleanupP2P();
  state.mode = 'lobby';
  state.roomNum = null;
  playView.classList.add('hidden');
  lobbyView.classList.remove('hidden');
  roomPill.textContent = 'SẢNH 5 PHÒNG';
  toggleRoomChat(false);
  btnChat.style.display = 'none';
  btnBackLobby.style.display = 'none';
  btnCopyInvite.style.display = 'none';
  overlayWait.classList.add('hidden');
  overlayResult.classList.add('hidden');
  overlayPromo.classList.add('hidden');
  if (window.history && window.history.replaceState) {
    window.history.replaceState({}, '', window.location.pathname);
  }
}

function resetMatchState(starter = 'W') {
  clearTimeout(state.botTimer);
  state.botThinking = false;
  state.pendingPromo = null;
  state.undoPending = null;
  overlayPromo.classList.add('hidden');
  if (overlayUndo) overlayUndo.classList.add('hidden');
  state.pos = ChessEngine.createInitialPosition();
  state.turn = starter;
  state.gameOver = false;
  state.winner = null;
  state.endReason = null;
  state.inCheckSide = null;
  state.selected = null;
  state.legalMoves = [];
  state.lastMove = null;
  state.history = [];
  state.halfMoveClock = 0;
  state.moveCount = 0;
  state.capturedByWhite = [];
  state.capturedByBlack = [];
  state.animMove = null;
  state.bursts = [];
  state.particles = [];
  state.posCounts = new Map();
  const initKey = ChessEngine.positionKey(state.pos, state.turn);
  state.posCounts.set(initKey, 1);
  syncPlayersHUD();
}

function openPromoPicker(fr, fc, tr, tc, side) {
  state.pendingPromo = { fr, fc, tr, tc, side };
  const prefix = side === 'W' ? 'w' : 'b';
  const opts = [
    { t: 'Q', label: 'Hậu' },
    { t: 'R', label: 'Xe' },
    { t: 'B', label: 'Tượng' },
    { t: 'N', label: 'Mã' }
  ];
  promoChoices.innerHTML = opts.map(o => `
    <button class="promo-btn soft-shadow" data-promo="${o.t}" type="button">
      <img src="${ChessPieces.getDataURL(state.skin, prefix + o.t, 104)}" alt="${o.label}">
      <span>${o.label}</span>
    </button>
  `).join('');
  overlayPromo.classList.remove('hidden');
  syncPlayersHUD();
}

function closePromoPicker() {
  state.pendingPromo = null;
  overlayPromo.classList.add('hidden');
  syncPlayersHUD();
}

function executeMove(fr, fc, tr, tc, promo = null, broadcast = true) {
  if (state.gameOver) return false;
  const piece = state.pos.board[fr][fc];
  if (!piece) return false;
  const moverSide = ChessEngine.sideOf(piece);
  if (moverSide !== state.turn) return false;

  const legalList = ChessEngine.getLegalMovesFrom(state.pos, fr, fc);
  let found = null;
  if (promo) {
    found = legalList.find(m => m.tr === tr && m.tc === tc && m.promo === promo);
  } else {
    found = legalList.find(m => m.tr === tr && m.tc === tc && !m.promo) ||
            legalList.find(m => m.tr === tr && m.tc === tc && m.promo === 'Q');
  }
  if (!found) return false;

  if (state.undoPending) {
    state.undoPending = null;
    if (overlayUndo) overlayUndo.classList.add('hidden');
  }

  // Save snapshot for Undo
  const undoRecord = {
    mv: found,
    prevLastMove: state.lastMove,
    prevHalfMove: state.halfMoveClock,
    prevTurn: state.turn,
    prevInCheck: state.inCheckSide,
    undoData: null
  };

  undoRecord.undoData = ChessEngine.makeMoveInPlace(state.pos, found);
  state.history.push(undoRecord);

  state.selected = null;
  state.legalMoves = [];
  state.lastMove = found;
  state.moveCount++;

  if (found.captured || found.piece[1] === 'P') {
    state.halfMoveClock = 0;
  } else {
    state.halfMoveClock++;
  }

  if (found.captured) {
    if (moverSide === 'W') state.capturedByWhite.push(found.captured);
    else state.capturedByBlack.push(found.captured);
  }

  const finalPiece = found.promo ? (found.piece[0] + found.promo) : found.piece;
  state.animMove = {
    piece: finalPiece,
    fr, fc, tr, tc,
    start: performance.now(),
    dur: 170
  };

  if (broadcast && state.mode === 'p2p' && state.conn && state.connected) {
    try {
      state.conn.send({ type: 'move', fr, fc, tr, tc, promo: found.promo || null });
    } catch (e) {}
  }

  const nextTurn = ChessEngine.oppSide(moverSide);
  state.turn = nextTurn;

  const key = ChessEngine.positionKey(state.pos, nextTurn);
  const repCount = (state.posCounts.get(key) || 0) + 1;
  state.posCounts.set(key, repCount);

  const status = ChessEngine.evaluateGameStatus(state.pos, nextTurn, state.halfMoveClock, repCount);
  state.inCheckSide = status.inCheck ? nextTurn : null;

  if (status.over) {
    state.gameOver = true;
    state.winner = status.winner;
    state.endReason = status.reason;
    if (status.winner) state.scores[status.winner]++;

    if (status.reason === 'checkmate') {
      audio.playCheck();
      spawnFX(tr, tc, 'CHIẾU BÍ!', '#fde047', '#dc2626');
    } else if (status.reason === 'stalemate') {
      audio.playJoin();
      spawnFX(tr, tc, 'HÒA PAT!', '#38bdf8', '#1b2234');
    } else {
      audio.playJoin();
      spawnFX(tr, tc, 'HÒA CỜ!', '#38bdf8', '#1b2234');
    }

    syncPlayersHUD();
    showResultModal();
    return true;
  }

  if (status.inCheck) {
    audio.playCheck();
    spawnFX(tr, tc, 'CHIẾU!', '#ffe600', '#dc2626');
    showToast(nextTurn === 'W' ? '🔥 CHIẾU VUA TRẮNG!' : '🔥 CHIẾU VUA ĐEN!');
  } else if (found.promo) {
    audio.playPromote();
    spawnFX(tr, tc, `PHONG ${PIECE_META[found.promo].vi.toUpperCase()}!`, '#fde047', '#7e22ce');
    showToast(`👑 Tốt đã phong cấp thành ${PIECE_META[found.promo].vi}!`);
  } else if (found.castle) {
    audio.playCastle();
    spawnFX(tr, tc, 'NHẬP THÀNH!', '#38bdf8', '#1b2234');
  } else if (found.enPassant) {
    audio.playCapture();
    spawnFX(tr, tc, 'QUA ĐƯỜNG!', '#ffe600', '#dc2626');
  } else if (found.captured) {
    audio.playCapture();
    spawnFX(tr, tc, `ĂN ${PIECE_META[found.captured[1]].vi.toUpperCase()}!`, '#ffe600', '#dc2626');
  } else {
    audio.playMove();
  }

  syncPlayersHUD();

  if (state.mode === 'bot' && state.turn === 'B' && !state.gameOver) {
    scheduleBotTurn();
  }
  return true;
}

function scheduleBotTurn() {
  clearTimeout(state.botTimer);
  state.botThinking = true;
  syncPlayersHUD();

  state.botTimer = setTimeout(() => {
    if (state.mode !== 'bot' || state.gameOver || state.turn !== 'B') {
      state.botThinking = false;
      syncPlayersHUD();
      return;
    }
    const best = ChessAI.chooseBestMove(state.pos, 'B', state.aiDiff);
    state.botThinking = false;
    if (best) {
      executeMove(best.fr, best.fc, best.tr, best.tc, best.promo || null, false);
    } else {
      syncPlayersHUD();
    }
  }, 260);
}

function undoOnePly() {
  if (state.history.length === 0) return false;
  const curKey = ChessEngine.positionKey(state.pos, state.turn);
  const curCnt = state.posCounts.get(curKey) || 0;
  if (curCnt <= 1) state.posCounts.delete(curKey);
  else state.posCounts.set(curKey, curCnt - 1);

  const rec = state.history.pop();
  ChessEngine.unmakeMoveInPlace(state.pos, rec.mv, rec.undoData);
  state.lastMove = rec.prevLastMove;
  state.halfMoveClock = rec.prevHalfMove;
  state.turn = rec.prevTurn;
  state.inCheckSide = rec.prevInCheck;
  state.moveCount = Math.max(0, state.moveCount - 1);

  if (rec.mv.captured) {
    if (rec.prevTurn === 'W') state.capturedByWhite.pop();
    else state.capturedByBlack.pop();
  }
  state.gameOver = false;
  state.winner = null;
  state.endReason = null;
  state.selected = null;
  state.legalMoves = [];
  state.animMove = null;
  overlayResult.classList.add('hidden');
  return true;
}

function escapeUndoHtml(str) {
  return String(str || '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function applyUndoSteps(steps) {
  let done = 0;
  for (let i = 0; i < steps; i++) {
    if (undoOnePly()) done++;
  }
  if (done > 0) syncPlayersHUD();
  return done;
}

function openUndoApprovalModal(requesterName, steps, isLocal2P = false) {
  const safeName = escapeUndoHtml(requesterName);
  undoBanner.textContent = '↩️ XIN ĐI LẠI NƯỚC CỜ';
  undoTitle.textContent = `${requesterName.toUpperCase()} XIN ĐI LẠI!`;
  const stepText = steps > 1 ? `${steps} nước gần nhất` : '1 nước vừa đi';
  undoSub.innerHTML = isLocal2P
    ? `<b>${safeName}</b> muốn hoàn tác <b>${stepText}</b>. Đối thủ có đồng ý cho đi lại không?`
    : `<b>${safeName}</b> xin hoàn tác <b>${stepText}</b>. Bạn có đồng ý cho đi lại không?`;
  overlayUndo.classList.remove('hidden');
}

function triggerUndo() {
  if (state.gameOver || state.botThinking || state.pendingPromo || state.history.length === 0) return;
  audio.unlock();

  if (state.undoPending && state.undoPending.dir === 'out') {
    state.undoPending = null;
    if (state.mode === 'p2p' && state.conn && state.connected) {
      try { state.conn.send({ type: 'undoCancel' }); } catch (e) {}
    }
    showToast('↩️ Đã hủy yêu cầu xin đi lại.');
    syncPlayersHUD();
    return;
  }
  if (state.undoPending) return;

  if (state.mode === 'bot') {
    undoOnePly();
    if (state.turn === 'B' && state.history.length > 0) undoOnePly();
    audio.playSelect();
    showToast('↩️ Đã đi lại nước vừa rồi!');
    syncPlayersHUD();
    return;
  }

  if (state.mode === 'local') {
    const lastRec = state.history[state.history.length - 1];
    const requester = lastRec.prevTurn === 'W' ? 'Phe Trắng' : 'Phe Đen';
    state.undoPending = { dir: 'local', steps: 1, moveCount: state.moveCount, requester };
    audio.playReact();
    openUndoApprovalModal(requester, 1, true);
    syncPlayersHUD();
    return;
  }

  if (state.mode === 'p2p') {
    if (!state.connected || !state.conn) return;
    const steps = (state.turn === state.myRole && state.history.length >= 2) ? 2 : 1;
    state.undoPending = { dir: 'out', steps, moveCount: state.moveCount, requester: state.myName };
    try {
      state.conn.send({ type: 'undoReq', steps, moveCount: state.moveCount, fromName: state.myName });
    } catch (e) {
      state.undoPending = null;
      showToast('⚠️ Không gửi được yêu cầu xin đi lại!');
      syncPlayersHUD();
      return;
    }
    audio.playReact();
    showToast(`⏳ Đã gửi yêu cầu xin đi lại (${steps} nước) — chờ ${state.oppName} đồng ý...`);
    appendRoomChat({ isSys: true, text: `↩️ Bạn đã xin đi lại ${steps} nước — đang chờ ${state.oppName} đồng ý...` });
    syncPlayersHUD();
  }
}

function handleIncomingUndoReq(msg) {
  const steps = Math.max(1, Math.min(2, parseInt(msg.steps, 10) || 1));
  if (state.gameOver || state.undoPending || state.history.length < steps || msg.moveCount !== state.moveCount) {
    if (state.conn && state.connected) {
      try { state.conn.send({ type: 'undoRes', accepted: false, reason: 'stale' }); } catch (e) {}
    }
    return;
  }
  if (state.pendingPromo) closePromoPicker();
  const reqName = String(msg.fromName || state.oppName || 'Đối thủ').slice(0, 20);
  state.undoPending = { dir: 'in', steps, moveCount: msg.moveCount, requester: reqName };
  audio.playReact();
  openUndoApprovalModal(reqName, steps, false);
  appendRoomChat({ isSys: true, text: `↩️ ${reqName} xin đi lại ${steps} nước — chờ bạn xác nhận!` });
  syncPlayersHUD();
}

function handleIncomingUndoRes(msg) {
  const pend = state.undoPending;
  state.undoPending = null;
  if (overlayUndo) overlayUndo.classList.add('hidden');
  if (!pend || pend.dir !== 'out') {
    syncPlayersHUD();
    return;
  }
  if (msg.accepted && (msg.moveCount === undefined || msg.moveCount === state.moveCount)) {
    const steps = Math.max(1, Math.min(2, parseInt(msg.steps, 10) || pend.steps));
    applyUndoSteps(steps);
    audio.playJoin();
    showToast(`✅ ${state.oppName} đã đồng ý cho bạn đi lại!`);
    appendRoomChat({ isSys: true, text: `✅ ${state.oppName} đã đồng ý cho đi lại ${steps} nước!` });
  } else {
    audio.playReact();
    showToast(msg.reason === 'stale' ? '⚠️ Bàn cờ đã thay đổi — hủy xin đi lại.' : `❌ ${state.oppName} không đồng ý cho đi lại!`);
    if (msg.reason !== 'stale') {
      appendRoomChat({ isSys: true, text: `❌ ${state.oppName} đã từ chối yêu cầu đi lại.` });
    }
    syncPlayersHUD();
  }
}

function handleIncomingUndoCancel() {
  if (state.undoPending && state.undoPending.dir === 'in') {
    state.undoPending = null;
    if (overlayUndo) overlayUndo.classList.add('hidden');
    showToast(`↩️ ${state.oppName} đã hủy yêu cầu đi lại.`);
    syncPlayersHUD();
  }
}

function respondUndoApproval(accepted) {
  const pend = state.undoPending;
  if (!pend || (pend.dir !== 'in' && pend.dir !== 'local')) return;
  state.undoPending = null;
  if (overlayUndo) overlayUndo.classList.add('hidden');
  audio.unlock();

  if (pend.dir === 'local') {
    if (accepted) {
      applyUndoSteps(pend.steps);
      audio.playJoin();
      showToast(`✅ Đối thủ đồng ý — đã đi lại cho ${pend.requester}!`);
    } else {
      audio.playReact();
      showToast('❌ Đối thủ không đồng ý cho đi lại!');
      syncPlayersHUD();
    }
    return;
  }

  if (state.conn && state.connected) {
    try {
      state.conn.send({ type: 'undoRes', accepted, steps: pend.steps, moveCount: pend.moveCount });
    } catch (e) {}
  }
  if (accepted) {
    applyUndoSteps(pend.steps);
    audio.playJoin();
    showToast(`✅ Đã đồng ý cho ${pend.requester} đi lại!`);
    appendRoomChat({ isSys: true, text: `✅ Bạn đã đồng ý cho ${pend.requester} đi lại ${pend.steps} nước!` });
  } else {
    audio.playReact();
    showToast(`❌ Đã từ chối yêu cầu đi lại của ${pend.requester}.`);
    appendRoomChat({ isSys: true, text: `❌ Bạn đã từ chối yêu cầu đi lại.` });
    syncPlayersHUD();
  }
}

function showResultModal() {
  const w = state.winner;
  const isMyWin =
    (state.mode === 'p2p' && w === state.myRole) ||
    (state.mode === 'bot' && w === 'W') ||
    (state.mode === 'local' && w !== null);

  if (!w) {
    audio.playJoin();
    resBanner.textContent = state.endReason === 'stalemate' ? '🤝 HÒA PAT!' : '🤝 HÒA CỜ!';
    resBanner.style.background = '#f59e0b';
    resTitle.textContent = 'BẤT PHÂN THẮNG BẠI!';
    if (state.endReason === 'stalemate') {
      resSub.textContent = 'Không bị chiếu nhưng hết nước đi hợp lệ — Hòa Pat chuẩn luật FIDE!';
    } else if (state.endReason === 'insufficient') {
      resSub.textContent = 'Không đủ quân lực để chiếu bí — ván cờ kết thúc hòa!';
    } else if (state.endReason === 'repetition') {
      resSub.textContent = 'Lặp lại cùng thế cờ 3 lần — hòa cờ siêu kịch tính!';
    } else {
      resSub.textContent = 'Đủ 50 nước không đi Tốt hay ăn quân — hai bên hòa nhau!';
    }
  } else if (isMyWin) {
    audio.playWin();
    resBanner.textContent = '🏆 CHIẾU BÍ RỰC RỠ!';
    resBanner.style.background = 'linear-gradient(180deg, #22c55e, #15803d)';
    resTitle.textContent = state.mode === 'local'
      ? (w === 'W' ? 'PHE TRẮNG CHIẾN THẮNG!' : 'PHE ĐEN CHIẾN THẮNG!')
      : 'BẠN ĐÃ CHIẾU BÍ ĐỐI THỦ!';
    resSub.textContent = 'Đòn chiếu bí chuẩn Đại Kiện Tướng! Làm thêm ván nữa xem ai mới là trùm xóm trọ!';
  } else {
    audio.playLose();
    resBanner.textContent = '😂 BỊ CHIẾU BÍ RỒI!';
    resBanner.style.background = '#ff4757';
    resTitle.textContent = state.mode === 'bot' ? 'MÁY XÓM TRỌ THẮNG!' : `${state.oppName} THẮNG!`;
    resSub.textContent = 'Chậm một nhịp là mất Vua ngay! Bấm Đấu Ván Mới phục thù nào!';
  }

  setTimeout(() => {
    if (state.gameOver) overlayResult.classList.remove('hidden');
  }, 620);
}

/* =======================================================================
   POINTER INTERACTION ON CANVAS
   ======================================================================= */
function handleBoardPointerDown(e) {
  audio.unlock();
  if (!canLocalMoveNow()) return;
  const rect = boardCanvas.getBoundingClientRect();
  const sq = screenToSquare(e.clientX - rect.left, e.clientY - rect.top);
  if (!sq) {
    state.selected = null;
    state.legalMoves = [];
    return;
  }

  const clickedPiece = state.pos.board[sq.r][sq.c];
  const clickedSide = ChessEngine.sideOf(clickedPiece);

  if (state.selected) {
    const matchingMoves = state.legalMoves.filter(m => m.tr === sq.r && m.tc === sq.c);
    if (matchingMoves.length > 0) {
      if (matchingMoves.some(m => m.promo)) {
        openPromoPicker(state.selected.r, state.selected.c, sq.r, sq.c, state.turn);
      } else {
        executeMove(state.selected.r, state.selected.c, sq.r, sq.c, null, true);
      }
      return;
    }
  }

  const activeSide = state.mode === 'p2p' ? state.myRole : state.turn;
  if (clickedPiece && clickedSide === activeSide) {
    if (state.selected && state.selected.r === sq.r && state.selected.c === sq.c) {
      state.selected = null;
      state.legalMoves = [];
    } else {
      state.selected = { r: sq.r, c: sq.c };
      state.legalMoves = ChessEngine.getLegalMovesFrom(state.pos, sq.r, sq.c);
      audio.playSelect();
    }
  } else {
    state.selected = null;
    state.legalMoves = [];
  }
}

boardCanvas.addEventListener('pointerdown', handleBoardPointerDown);
boardCanvas.addEventListener('contextmenu', (e) => e.preventDefault());

promoChoices.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-promo]');
  if (!btn || !state.pendingPromo) return;
  const { fr, fc, tr, tc } = state.pendingPromo;
  const promoType = btn.dataset.promo;
  closePromoPicker();
  executeMove(fr, fc, tr, tc, promoType, true);
});
document.getElementById('btnPromoCancel').addEventListener('click', closePromoPicker);

/* =======================================================================
   LOBBY, CONTROLS & KEYBOARD LISTENERS
   ======================================================================= */
roomsGrid.addEventListener('click', (e) => {
  const joinBtn = e.target.closest('[data-join-room]');
  if (joinBtn) {
    joinOnlineRoom(parseInt(joinBtn.dataset.joinRoom, 10));
    return;
  }
  const copyBtn = e.target.closest('[data-copy-room]');
  if (copyBtn) {
    copyRoomInviteLink(parseInt(copyBtn.dataset.copyRoom, 10));
  }
});

if (skinPreviewRow) {
  skinPreviewRow.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-skin]');
    if (!btn) return;
    audio.unlock();
    audio.playSelect();
    setSkin(btn.dataset.skin);
  });
}

if (diffGroup) {
  diffGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-diff]');
    if (!btn) return;
    audio.unlock();
    audio.playSelect();
    setAIDiff(btn.dataset.diff);
  });
}

document.getElementById('btnLocal2P').addEventListener('click', () => {
  savePlayerName();
  audio.unlock();
  audio.playJoin();
  cleanupP2P();
  state.mode = 'local';
  state.scores = { W: 0, B: 0 };
  state.flipped = false;
  enterPlayScreen('2 NGƯỜI CHUNG MÁY', '👥 CỜ VUA 2 NGƯỜI OFFLINE');
  resetMatchState('W');
});

document.getElementById('btnVsBot').addEventListener('click', () => {
  savePlayerName();
  audio.unlock();
  audio.playJoin();
  cleanupP2P();
  state.mode = 'bot';
  state.scores = { W: 0, B: 0 };
  state.flipped = false;
  const lvl = AI_LEVELS[state.aiDiff] || AI_LEVELS.medium;
  enterPlayScreen('ĐẤU VỚI MÁY', `🤖 ĐẤU AI • ${lvl.label.toUpperCase()}`);
  resetMatchState('W');
});

function triggerRematch() {
  resetMatchState('W');
  overlayResult.classList.add('hidden');
  audio.playJoin();
  if (state.mode === 'p2p' && state.conn && state.connected) {
    try { state.conn.send({ type: 'rematch' }); } catch (e) {}
  }
}

btnUndo.addEventListener('click', triggerUndo);
btnUndoAccept.addEventListener('click', () => respondUndoApproval(true));
btnUndoReject.addEventListener('click', () => respondUndoApproval(false));
btnFlip.addEventListener('click', () => {
  audio.unlock();
  audio.playSelect();
  state.flipped = !state.flipped;
  showToast(state.flipped ? '🔄 Đã xoay góc nhìn Phe Đen ở dưới!' : '🔄 Đã xoay góc nhìn Phe Trắng ở dưới!');
});
btnRematch.addEventListener('click', triggerRematch);
document.getElementById('btnResRematch').addEventListener('click', triggerRematch);
document.getElementById('btnResInspect').addEventListener('click', () => overlayResult.classList.add('hidden'));

btnBackLobby.addEventListener('click', backToLobby);
document.getElementById('btnWaitBack').addEventListener('click', backToLobby);
btnCopyInvite.addEventListener('click', () => { if (state.roomNum) copyRoomInviteLink(state.roomNum); });
document.getElementById('btnWaitCopy').addEventListener('click', () => { if (state.roomNum) copyRoomInviteLink(state.roomNum); });

if (stageSkinList) {
  stageSkinList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-skin]');
    if (!btn) return;
    audio.unlock();
    audio.playSelect();
    setSkin(btn.dataset.skin);
    if (state.pendingPromo) {
      const { fr, fc, tr, tc, side } = state.pendingPromo;
      openPromoPicker(fr, fc, tr, tc, side);
    }
    const s = SKINS.find(x => x.id === state.skin);
    if (s) showToast(`🎨 Đã đổi giao diện: ${s.label}!`);
  });
}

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
  audio.playReact();
  showToast(`Bạn: ${msg}`);
  appendRoomChat({
    sender: `${state.myName} (${state.myRole === 'W' ? 'Trắng' : 'Đen'})`,
    side: state.myRole,
    text: msg,
    isMe: true
  });
  if (state.mode === 'p2p' && state.conn && state.connected) {
    try { state.conn.send({ type: 'react', text: msg }); } catch (e) {}
  }
});

btnChat.addEventListener('click', () => {
  audio.unlock();
  audio.playSelect();
  toggleRoomChat();
});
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
  if (!btn) return;
  sendRoomChat(btn.dataset.text || '');
});

playerNameInput.addEventListener('change', savePlayerName);
window.addEventListener('resize', resizeBoardCanvas);
window.addEventListener('beforeunload', cleanupP2P);

window.addEventListener('keydown', (e) => {
  const tag = e.target && e.target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    if (e.code === 'Escape' && state.chatOpen) {
      e.preventDefault();
      toggleRoomChat(false);
    }
    return;
  }
  if (e.code === 'KeyM') { btnSound.click(); return; }
  if (playView.classList.contains('hidden')) return;

  if (e.code === 'Escape') {
    if (state.pendingPromo) { e.preventDefault(); closePromoPicker(); }
    else if (state.chatOpen) { e.preventDefault(); toggleRoomChat(false); }
    else { state.selected = null; state.legalMoves = []; }
    return;
  }
  if (e.code === 'KeyT') { e.preventDefault(); toggleRoomChat(); return; }
  if (e.code === 'KeyF') { e.preventDefault(); btnFlip.click(); return; }
  if (e.code === 'KeyZ') { e.preventDefault(); triggerUndo(); }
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
    renderChessBoard(now, dt);
  } catch (err) {
    console.error(err);
  }
}

// Boot & Auto-join if opened via shared ?room=1..5 link
initPrefs();
renderRoomsLobby();
syncSkinUI();
syncDiffUI();
requestAnimationFrame(tickLoop);

const urlParams = new URLSearchParams(window.location.search);
const autoRoom = parseInt(urlParams.get('room') || '0', 10);
if (autoRoom >= 1 && autoRoom <= 5) {
  joinOnlineRoom(autoRoom);
}
