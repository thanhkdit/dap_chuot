'use strict';

/* =======================================================================
   CỜ TƯỚNG XÓM TRỌ — GAMEPLAY CONTROLLER, INPUT & 60FPS LOOP
   ======================================================================= */
function canLocalMoveNow() {
  if (state.gameOver || state.botThinking || state.undoPending) return false;
  if (state.mode === 'p2p') return state.connected && state.turn === state.myRole;
  if (state.mode === 'bot') return state.turn === 'R';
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
    : 'PHÒNG CHAT CỜ TƯỚNG (CỤC BỘ)';
  clearRoomChat(
    state.mode === 'p2p'
      ? `💬 Đã mở phòng chat Phòng ${state.roomNum}! Nhấn phím T để mở/đóng nhanh.`
      : '💬 Khung chat cục bộ (Vào 1 trong 5 Phòng Online để chat trực tiếp với đối thủ!).'
  );
  overlayResult.classList.add('hidden');
  overlayWait.classList.add('hidden');
  if (overlayUndo) overlayUndo.classList.add('hidden');
  requestAnimationFrame(resizeBoardCanvas);
}

function backToLobby() {
  clearTimeout(state.botTimer);
  state.botThinking = false;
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
  if (window.history && window.history.replaceState) {
    window.history.replaceState({}, '', window.location.pathname);
  }
}

function resetMatchState(starter = 'R') {
  clearTimeout(state.botTimer);
  state.botThinking = false;
  state.undoPending = null;
  if (overlayUndo) overlayUndo.classList.add('hidden');
  state.board = XiangqiEngine.createInitialBoard('classic');
  state.turn = starter;
  state.gameOver = false;
  state.winner = null;
  state.endReason = null;
  state.inCheckSide = null;
  state.selected = null;
  state.legalMoves = [];
  state.lastMove = null;
  state.history = [];
  state.halfMoveNoCapture = 0;
  state.moveCount = 0;
  state.capturedByRed = [];
  state.capturedByBlack = [];
  state.animMove = null;
  state.bursts = [];
  state.particles = [];
  state.posCounts = new Map();
  const initKey = XiangqiEngine.positionKey(state.board, state.turn);
  state.posCounts.set(initKey, 1);
  syncPlayersHUD();
}

function executeMove(fr, fc, tr, tc, broadcast = true) {
  if (state.gameOver) return false;
  const piece = state.board[fr][fc];
  if (!piece) return false;
  const moverSide = XiangqiEngine.sideOf(piece);
  if (moverSide !== state.turn) return false;

  const legalList = XiangqiEngine.getLegalMovesFrom(state.board, fr, fc, 'classic');
  const found = legalList.find(m => m.tr === tr && m.tc === tc);
  if (!found) return false;

  if (state.undoPending) {
    state.undoPending = null;
    if (overlayUndo) overlayUndo.classList.add('hidden');
  }

  const wasHidden = XiangqiEngine.isHidden(piece);
  const finalPiece = wasHidden ? XiangqiEngine.revealPiece(piece) : piece;
  const capturedWasHidden = found.captured && XiangqiEngine.isHidden(found.captured);
  const revealedCapture = found.captured ? XiangqiEngine.revealPiece(found.captured) : null;

  // Save snapshot for Undo (preserves original hidden 4-char encoding!)
  state.history.push({
    fr, fc, tr, tc,
    piece,
    captured: found.captured,
    prevLastMove: state.lastMove,
    prevHalfMove: state.halfMoveNoCapture,
    prevTurn: state.turn,
    prevInCheck: state.inCheckSide
  });

  // Apply move (automatically reveals hidden piece upon moving!)
  state.board[tr][tc] = finalPiece;
  state.board[fr][fc] = null;
  state.selected = null;
  state.legalMoves = [];
  state.lastMove = { fr, fc, tr, tc, piece: finalPiece, captured: found.captured };
  state.moveCount++;

  if (found.captured) {
    state.halfMoveNoCapture = 0;
    if (moverSide === 'R') state.capturedByRed.push(revealedCapture);
    else state.capturedByBlack.push(revealedCapture);
  } else {
    state.halfMoveNoCapture++;
  }

  const crossed = finalPiece[1] === 'P' && XiangqiEngine.hasCrossedRiver(tr, moverSide);
  state.animMove = {
    piece: finalPiece,
    flipFrom: wasHidden ? piece : null,
    fr, fc, tr, tc,
    start: performance.now(),
    dur: wasHidden ? 290 : 175,
    crossed
  };

  if (broadcast && state.mode === 'p2p' && state.conn && state.connected) {
    try {
      state.conn.send({ type: 'move', fr, fc, tr, tc });
    } catch (e) {}
  }

  const nextTurn = XiangqiEngine.oppSide(moverSide);
  state.turn = nextTurn;

  const key = XiangqiEngine.positionKey(state.board, nextTurn);
  const repCount = (state.posCounts.get(key) || 0) + 1;
  state.posCounts.set(key, repCount);

  const status = XiangqiEngine.evaluateGameStatus(state.board, nextTurn, state.halfMoveNoCapture, repCount, 'classic');
  state.inCheckSide = status.inCheck ? nextTurn : null;

  if (status.over) {
    state.gameOver = true;
    state.winner = status.winner;
    state.endReason = status.reason;
    if (status.winner) state.scores[status.winner]++;

    if (status.reason === 'checkmate') {
      audio.playCheck();
      spawnCaptureFX(tr, tc, 'CHIẾU BÍ!', '#fde047', '#dc2626');
    } else if (status.reason === 'stalemate') {
      audio.playCheck();
      spawnCaptureFX(tr, tc, 'KHỐN BÍ!', '#fde047', '#dc2626');
    } else if (found.captured) {
      audio.playCapture();
      spawnCaptureFX(tr, tc, 'HÒA!', '#38bdf8', '#1b2234');
    } else {
      audio.playMove();
    }

    syncPlayersHUD();
    showResultModal();
    return true;
  }

  const revMeta = PIECE_META[finalPiece[1]];
  const revName = (finalPiece[0] === 'r' ? revMeta.viR : revMeta.viB).toUpperCase();

  if (status.inCheck) {
    audio.playCheck();
    spawnCaptureFX(tr, tc, wasHidden ? `LẬT ${revName} CHIẾU!` : 'CHIẾU!', '#ffe600', '#dc2626');
    showToast(nextTurn === 'R' ? '🔥 CHIẾU SOÁI ĐỎ!' : '🔥 CHIẾU TƯỚNG ĐEN!');
  } else if (found.captured) {
    audio.playCapture();
    const capMeta = PIECE_META[revealedCapture[1]];
    const capName = (revealedCapture[0] === 'r' ? capMeta.viR : capMeta.viB).toUpperCase();
    spawnCaptureFX(tr, tc, capturedWasHidden ? `ĂN ❓→${capName}!` : `ĂN ${capName}!`, '#ffe600', '#dc2626');
    if (wasHidden) {
      showToast(`🎭 Lật ra ${revName} & ăn ${capturedWasHidden ? 'quân úp ' : ''}${capName}!`);
    } else if (capturedWasHidden) {
      showToast(`💥 Ăn quân úp lộ ra ${capName}!`);
    }
  } else if (wasHidden) {
    audio.playFlip();
    spawnCaptureFX(tr, tc, `LẬT ${revName}!`, '#38bdf8', '#1b2234');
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
    const best = XiangqiAI.chooseBestMove(state.board, 'B', state.aiDiff, 'classic');
    state.botThinking = false;
    if (best) {
      executeMove(best.fr, best.fc, best.tr, best.tc, false);
    } else {
      syncPlayersHUD();
    }
  }, 260);
}

function undoOnePly() {
  if (state.history.length === 0) return false;
  const curKey = XiangqiEngine.positionKey(state.board, state.turn);
  const curCnt = state.posCounts.get(curKey) || 0;
  if (curCnt <= 1) state.posCounts.delete(curKey);
  else state.posCounts.set(curKey, curCnt - 1);

  const rec = state.history.pop();
  state.board[rec.fr][rec.fc] = rec.piece;
  state.board[rec.tr][rec.tc] = rec.captured;
  state.lastMove = rec.prevLastMove;
  state.halfMoveNoCapture = rec.prevHalfMove;
  state.turn = rec.prevTurn;
  state.inCheckSide = rec.prevInCheck;
  state.moveCount = Math.max(0, state.moveCount - 1);

  if (rec.captured) {
    if (rec.prevTurn === 'R') state.capturedByRed.pop();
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
  if (state.gameOver || state.botThinking || state.history.length === 0) return;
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
    const requester = lastRec.prevTurn === 'R' ? 'Phe Đỏ' : 'Phe Đen';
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
    (state.mode === 'bot' && w === 'R') ||
    (state.mode === 'local' && w !== null);

  if (!w) {
    audio.playJoin();
    resBanner.textContent = '🤝 HÒA CỜ!';
    resBanner.style.background = '#f59e0b';
    resTitle.textContent = 'BẤT PHÂN THẮNG BẠI!';
    if (state.endReason === 'insufficient') {
      resSub.textContent = 'Cả hai bên đều hết quân tấn công — ván cờ hòa theo luật!';
    } else if (state.endReason === 'repetition') {
      resSub.textContent = 'Lặp lại cùng thế cờ 3 lần — hòa cờ đầy căng thẳng!';
    } else {
      resSub.textContent = 'Đủ 60 lượt không ăn quân — kỳ phùng địch thủ ngang tài ngang sức!';
    }
  } else if (isMyWin) {
    audio.playWin();
    resBanner.textContent = state.endReason === 'stalemate' ? '🏆 KHỐN BÍ TOÀN THẮNG!' : '🏆 CHIẾU BÍ RỰC RỠ!';
    resBanner.style.background = 'linear-gradient(180deg, #22c55e, #15803d)';
    resTitle.textContent = state.mode === 'local'
      ? (w === 'R' ? 'PHE ĐỎ CHIẾN THẮNG!' : 'PHE ĐEN CHIẾN THẮNG!')
      : 'BẠN ĐÃ HẠ GỤC ĐỐI THỦ!';
    resSub.textContent = state.endReason === 'stalemate'
      ? 'Bịt kín toàn bộ đường đi khiến đối thủ khốn bí! Đẳng cấp Kỳ Tiên!'
      : 'Đòn chiếu bí quá khét! Làm tiếp ván nữa khẳng định ngôi trùm xóm trọ!';
  } else {
    audio.playLose();
    resBanner.textContent = '😂 BỊ CHIẾU BÍ RỒI!';
    resBanner.style.background = '#ff4757';
    resTitle.textContent = state.mode === 'bot' ? 'MÁY XÓM TRỌ THẮNG!' : `${state.oppName} THẮNG!`;
    resSub.textContent = 'Sơ hở một nước là mất Tướng ngay! Bấm Đấu Ván Mới phục thù nào!';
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
  const pt = screenToBoard(e.clientX - rect.left, e.clientY - rect.top);
  if (!pt) {
    state.selected = null;
    state.legalMoves = [];
    return;
  }

  const clickedPiece = state.board[pt.r][pt.c];
  const clickedSide = XiangqiEngine.sideOf(clickedPiece);

  // If a piece is selected and user tapped one of its legal destinations -> MOVE!
  if (state.selected) {
    const targetMove = state.legalMoves.find(m => m.tr === pt.r && m.tc === pt.c);
    if (targetMove) {
      executeMove(state.selected.r, state.selected.c, pt.r, pt.c, true);
      return;
    }
  }

  // Otherwise, select own piece if it belongs to current turn
  const activeSide = state.mode === 'p2p' ? state.myRole : state.turn;
  if (clickedPiece && clickedSide === activeSide) {
    if (state.selected && state.selected.r === pt.r && state.selected.c === pt.c) {
      state.selected = null;
      state.legalMoves = [];
    } else {
      state.selected = { r: pt.r, c: pt.c };
      state.legalMoves = XiangqiEngine.getLegalMovesFrom(state.board, pt.r, pt.c, 'classic');
      audio.playSelect();
    }
  } else {
    state.selected = null;
    state.legalMoves = [];
  }
}

boardCanvas.addEventListener('pointerdown', handleBoardPointerDown);
boardCanvas.addEventListener('contextmenu', (e) => e.preventDefault());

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
  state.scores = { R: 0, B: 0 };
  state.flipped = false;
  enterPlayScreen('2P CHUNG MÁY', '👥 CỜ TƯỚNG 2 NGƯỜI OFFLINE');
  resetMatchState('R');
});

document.getElementById('btnVsBot').addEventListener('click', () => {
  savePlayerName();
  audio.unlock();
  audio.playJoin();
  cleanupP2P();
  state.mode = 'bot';
  state.scores = { R: 0, B: 0 };
  state.flipped = false;
  const lvl = AI_LEVELS[state.aiDiff] || AI_LEVELS.medium;
  enterPlayScreen('ĐẤU MÁY AI', `🤖 CỜ TƯỚNG AI • ${lvl.label.toUpperCase()}`);
  resetMatchState('R');
});

function triggerRematch() {
  resetMatchState('R');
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
  showToast(state.flipped ? '🔄 Đã xoay góc nhìn Phe Đen ở dưới!' : '🔄 Đã xoay góc nhìn Phe Đỏ ở dưới!');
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
    sender: `${state.myName} (${state.myRole === 'R' ? 'Đỏ' : 'Đen'})`,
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
    if (state.chatOpen) { e.preventDefault(); toggleRoomChat(false); }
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
    renderXiangqiBoard(now, dt);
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
