'use strict';

/* =======================================================================
   CỜ TƯỚNG XÓM TRỌ — GAMEPLAY CONTROLLER, GRAPH, DRAWING, PREMOVE,
   KHAI CUỘC / CỜ THẾ EDITOR, MULTI-MODE CLOCKS & SMOOTH 60FPS LOOP
   ======================================================================= */
function cancelActiveBot() {
  if (typeof state.cancelBotSearch === 'function') {
    state.cancelBotSearch();
    state.cancelBotSearch = null;
  }
  state.botThinking = false;
}

function canLocalMoveNow() {
  if (state.gameOver || state.setupMode || state.botThinking || state.undoPending) return false;
  if (state.reviewPly !== null) return false;
  if (state.clock.paused) return false;
  if (state.mode === 'p2p') return state.connected && state.turn === state.myRole;
  if (state.mode === 'bot') return state.turn === 'R';
  if (state.mode === 'local') return !state.localPremoveArmed;
  return false;
}

function getPremoveOwnerSide() {
  if (!state.premoveEnabled || state.gameOver || state.setupMode || state.undoPending) return null;
  if (state.reviewPly !== null || state.clock.paused) return null;
  if (state.mode === 'p2p') {
    if (!state.connected || state.turn === state.myRole) return null;
    return state.myRole;
  }
  if (state.mode === 'bot') {
    if (state.turn !== 'B') return null;
    return 'R';
  }
  if (state.mode === 'local' && state.localPremoveArmed) {
    return XiangqiEngine.oppSide(state.turn);
  }
  return null;
}

function clearPremoves(silent = true) {
  const had = state.premoveQueue.length > 0 || state.premoveSel !== null;
  state.premoveQueue.length = 0;
  state.premoveSel = null;
  state.premoveTargets = [];
  if (had && !silent) {
    audio.playSelect();
    showToast('❌ Đã hủy nước đi đặt trước!');
  }
  syncPremoveUI();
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
  requestAnimationFrame(() => {
    resizeBoardCanvas();
    redrawGraphIfVisible();
  });
}

function backToLobby() {
  cancelActiveBot();
  state.undoPending = null;
  state.setupMode = false;
  state.setupBackup = null;
  state.localPremoveArmed = false;
  clearPremoves(true);
  XiangqiTools.clearDrawings(state.drawStore);
  if (overlayUndo) overlayUndo.classList.add('hidden');
  if (setupBanner) setupBanner.classList.add('hidden');
  if (reviewBanner) reviewBanner.classList.add('hidden');
  exitSetupUIOnly();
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

/* =======================================================================
   GRAPH, EVAL BAR & HISTORICAL REPLAY INSPECTOR
   ======================================================================= */
function resetGraphAndSnapshots() {
  const initCp = XiangqiAI.evaluate(state.board, 'R', 'classic');
  state.graphPoints = [{ ply: 0, cp: initCp, label: 'Khởi đầu', mover: null, timeSec: 0 }];
  state.plySnapshots = [{ board: XiangqiEngine.cloneBoard(state.board), lastMove: null }];
  state.reviewPly = null;
  state.graphHoverPly = null;
  syncReviewBanner();
  refreshGraphAndMovesUI();
}

function recordPlyTelemetry(label, moverSide, timeSec, status) {
  let cp = XiangqiAI.evaluate(state.board, 'R', 'classic');
  if (status && status.over) {
    if (status.winner === 'R') cp = 1600;
    else if (status.winner === 'B') cp = -1600;
    else cp = 0;
  }
  const ply = state.graphPoints.length;
  state.graphPoints.push({ ply, cp, label, mover: moverSide, timeSec });
  state.plySnapshots.push({
    board: XiangqiEngine.cloneBoard(state.board),
    lastMove: state.lastMove ? { ...state.lastMove } : null
  });
  state.reviewPly = null;
  state.graphHoverPly = null;
  syncReviewBanner();
  refreshGraphAndMovesUI();
}

function popPlyTelemetry() {
  if (state.graphPoints.length > 1) state.graphPoints.pop();
  if (state.plySnapshots.length > 1) state.plySnapshots.pop();
  state.reviewPly = null;
  state.graphHoverPly = null;
  syncReviewBanner();
  refreshGraphAndMovesUI();
}

function setReviewPly(ply) {
  const maxPly = state.plySnapshots.length - 1;
  if (ply === null || ply >= maxPly) {
    state.reviewPly = null;
  } else {
    state.reviewPly = Math.max(0, ply);
  }
  syncReviewBanner();
  redrawGraphIfVisible();
  syncMoveListActive();
}

function syncReviewBanner() {
  if (!reviewBanner) return;
  if (state.reviewPly === null) {
    reviewBanner.classList.add('hidden');
  } else {
    const pt = state.graphPoints[state.reviewPly];
    const lbl = pt ? `Nước ${state.reviewPly}/${state.plySnapshots.length - 1} (${pt.label})` : `Nước ${state.reviewPly}`;
    reviewBannerTxt.textContent = `👁️ Đang xem: ${lbl}`;
    reviewBanner.classList.remove('hidden');
  }
}

function syncMoveListActive() {
  if (!moveListBox) return;
  const focus = state.reviewPly !== null ? state.reviewPly : (state.graphPoints.length - 1);
  moveListBox.querySelectorAll('.mv-chip').forEach(ch => {
    ch.classList.toggle('active', Number(ch.dataset.ply) === focus);
  });
}

function refreshGraphAndMovesUI() {
  const pts = state.graphPoints;
  const focusIdx = state.reviewPly !== null ? state.reviewPly : (pts.length - 1);
  const cur = pts[focusIdx] || { cp: 0, label: 'Khởi đầu', timeSec: 0 };
  const winnerForBar = (state.reviewPly === null && state.gameOver) ? state.winner : null;

  if (evalScoreBadge) evalScoreBadge.textContent = XiangqiTools.formatEvalText(cur.cp, winnerForBar);
  if (evalBarFill) evalBarFill.style.width = XiangqiTools.evalToRedPct(cur.cp, winnerForBar) + '%';
  if (evalSideText) {
    if (winnerForBar === 'R') evalSideText.textContent = '🏆 Phe Đỏ thắng!';
    else if (winnerForBar === 'B') evalSideText.textContent = '🏆 Phe Đen thắng!';
    else if (cur.cp > 140) evalSideText.textContent = '帥 Đỏ đang ưu thế';
    else if (cur.cp < -140) evalSideText.textContent = '將 Đen đang ưu thế';
    else evalSideText.textContent = '⚖️ Thế trận cân bằng';
  }

  if (moveListBox) {
    if (pts.length <= 1) {
      moveListBox.innerHTML = '<div class="move-list-empty">Chưa có nước đi nào</div>';
    } else {
      let html = '';
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i];
        if (i % 2 === 1) html += `<span class="mv-num">${Math.ceil(i / 2)}.</span>`;
        const isAct = i === focusIdx;
        html += `<button class="mv-chip${isAct ? ' active' : ''}" data-ply="${i}" type="button">${p.label}</button>`;
      }
      moveListBox.innerHTML = html;
      moveListBox.scrollTop = moveListBox.scrollHeight;
    }
  }

  updateGraphHoverText(state.graphHoverPly !== null ? state.graphHoverPly : focusIdx);
  redrawGraphIfVisible();
}

function updateGraphHoverText(plyIdx) {
  if (!graphHoverInfo) return;
  const pt = state.graphPoints[plyIdx];
  if (!pt || plyIdx === 0) {
    graphHoverInfo.textContent = 'Bấm lên biểu đồ để xem lại nước đi';
    return;
  }
  const evalTxt = XiangqiTools.formatEvalText(pt.cp, null);
  graphHoverInfo.textContent = `#${pt.ply} ${pt.label} • Ưu thế ${evalTxt} • ${pt.timeSec.toFixed(1)}s`;
}

function redrawGraphIfVisible() {
  if (!graphCanvas || state.activeDockTab !== 'graph') return;
  if (playView.classList.contains('hidden')) return;
  const active = state.reviewPly !== null ? state.reviewPly : (state.graphPoints.length - 1);
  XiangqiTools.renderGraphCanvas(graphCanvas, state.graphPoints, state.graphMode, active, state.graphHoverPly);
}

/* =======================================================================
   MATCH RESET, SETUP DEPLOYMENT & CUSTOM POSITION EDITOR
   ======================================================================= */
function resetMatchState(starter = 'R', customBoard = null) {
  cancelActiveBot();
  state.undoPending = null;
  state.localPremoveArmed = false;
  clearPremoves(true);
  if (!state.pinDrawings) XiangqiTools.clearDrawings(state.drawStore);
  if (overlayUndo) overlayUndo.classList.add('hidden');
  overlayResult.classList.add('hidden');

  state.board = customBoard ? XiangqiEngine.cloneBoard(customBoard) : XiangqiEngine.createInitialBoard('classic');
  state.turn = starter;
  state.gameOver = false;
  state.winner = null;
  state.endReason = null;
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

  const initStatus = XiangqiEngine.evaluateGameStatus(state.board, state.turn, 0, 1, 'classic');
  state.inCheckSide = initStatus.inCheck ? state.turn : null;

  XiangqiClock.reset(state.clock, null, state.turn);
  resetGraphAndSnapshots();
  syncPlayersHUD();

  if (state.mode === 'bot' && state.turn === 'B' && !state.gameOver && !state.setupMode) {
    scheduleBotTurn();
  }
}

function applyClockConfig(newCfg, broadcast = true) {
  const norm = XiangqiClock.normalizeConfig(newCfg);
  XiangqiClock.saveConfig(norm);
  XiangqiClock.reset(state.clock, norm, state.turn);
  syncClockConfigUI();
  updateClockDOM(true);
  syncPlayersHUD();

  if (broadcast && state.mode === 'p2p' && state.conn && state.connected) {
    try { state.conn.send({ type: 'clockSync', clockConfig: state.clock.config }); } catch (e) {}
  }
}

function applySetupFEN(fenStr, opts = {}) {
  const parsed = XiangqiSetups.parseFEN(fenStr);
  if (!parsed.ok) {
    if (!opts.silent) showToast(`⚠️ ${parsed.error}`);
    return false;
  }
  state.setupMode = false;
  state.setupBackup = null;
  exitSetupUIOnly();
  resetMatchState(parsed.turn, parsed.board);

  if (!opts.silent) {
    audio.playJoin();
    showToast(`🏯 Đã triển khai: ${opts.title || 'Thế cờ tùy chỉnh'}!`);
  }
  if (opts.broadcast && state.mode === 'p2p' && state.conn && state.connected) {
    try {
      state.conn.send({
        type: 'setupPosition',
        fen: XiangqiSetups.boardToFEN(state.board, state.turn),
        title: opts.title || 'Thế cờ tùy chỉnh',
        clockConfig: state.clock.config
      });
    } catch (e) {}
  }
  return true;
}

function renderSetupPresets() {
  if (!setupPresetList) return;
  const list = XiangqiSetups.PRESETS.filter(p => state.setupCat === 'all' || p.cat === state.setupCat);
  setupPresetList.innerHTML = list.map(p => `
    <button class="preset-card" data-preset-id="${p.id}" type="button">
      <span class="preset-ico" aria-hidden="true">${p.icon}</span>
      <div class="preset-info">
        <div class="preset-name">${p.name}</div>
        <div class="preset-desc">${p.desc}</div>
      </div>
    </button>
  `).join('');
}

function renderSetupPalette() {
  if (!setupPalette) return;
  const pieces = [
    { id: 'rK', lbl: 'Soái Đ' }, { id: 'rA', lbl: 'Sĩ Đ' }, { id: 'rE', lbl: 'Tượng Đ' }, { id: 'rH', lbl: 'Mã Đ' },
    { id: 'rR', lbl: 'Xe Đ' },   { id: 'rC', lbl: 'Pháo Đ' }, { id: 'rP', lbl: 'Binh Đ' }, { id: 'bK', lbl: 'Tướng' },
    { id: 'bA', lbl: 'Sĩ' },     { id: 'bE', lbl: 'Tịnh' },   { id: 'bH', lbl: 'Mã' },     { id: 'bR', lbl: 'Xe' },
    { id: 'bC', lbl: 'Pháo' },   { id: 'bP', lbl: 'Tốt' }
  ];
  let html = pieces.map(p => `
    <button class="pal-btn${state.setupBrush === p.id ? ' active' : ''}" data-brush="${p.id}" type="button">
      <img src="${XiangqiPieces.getDataURL(state.skin, p.id, 64)}" alt="${p.lbl}">
      <span>${p.lbl}</span>
    </button>
  `).join('');
  html += `
    <button class="pal-btn${state.setupBrush === 'erase' ? ' active' : ''}" data-brush="erase" type="button" style="grid-column: span 2; flex-direction: row; gap: 4px;">
      <span>🧹 Xóa quân</span>
    </button>
  `;
  setupPalette.innerHTML = html;
}

function enterSetupEditor() {
  cancelActiveBot();
  clearPremoves(true);
  state.reviewPly = null;
  syncReviewBanner();
  state.setupBackup = {
    board: XiangqiEngine.cloneBoard(state.board),
    turn: state.turn
  };
  state.setupMode = true;
  state.setupTurn = state.turn;
  state.selected = null;
  state.legalMoves = [];
  if (setupLibraryBox) setupLibraryBox.classList.add('hidden');
  if (setupEditorBox) setupEditorBox.classList.remove('hidden');
  if (setupBanner) setupBanner.classList.remove('hidden');
  renderSetupPalette();
  syncSetupEditorFields();
  syncPlayersHUD();
}

function exitSetupUIOnly() {
  if (setupLibraryBox) setupLibraryBox.classList.remove('hidden');
  if (setupEditorBox) setupEditorBox.classList.add('hidden');
  if (setupBanner) setupBanner.classList.add('hidden');
}

function cancelSetupEditor() {
  if (!state.setupMode) return;
  if (state.setupBackup) {
    state.board = state.setupBackup.board;
    state.turn = state.setupBackup.turn;
  }
  state.setupBackup = null;
  state.setupMode = false;
  exitSetupUIOnly();
  syncPlayersHUD();
}

function syncSetupEditorFields() {
  if (!state.setupMode) return;
  if (setupTurnSeg) {
    setupTurnSeg.querySelectorAll('[data-sturn]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.sturn === state.setupTurn);
    });
  }
  if (setupFenInput && document.activeElement !== setupFenInput) {
    setupFenInput.value = XiangqiSetups.boardToFEN(state.board, state.setupTurn);
  }
  const val = XiangqiSetups.validateBoard(state.board, state.setupTurn);
  if (setupValidMsg) {
    setupValidMsg.textContent = val.ok ? '✅ Thế cờ hợp lệ — Sẵn sàng chiến!' : `⚠️ ${val.error}`;
    setupValidMsg.className = 'setup-valid-msg ' + (val.ok ? 'ok' : 'err');
  }
  if (btnApplySetup) btnApplySetup.disabled = !val.ok;
}

function applySetupBrushAt(r, c, forceErase = false) {
  const b = state.board;
  const brush = forceErase ? 'erase' : state.setupBrush;
  if (brush === 'erase') {
    if (b[r][c] && b[r][c][1] !== 'K') {
      b[r][c] = null;
      audio.playSelect();
    } else if (b[r][c] && b[r][c][1] === 'K') {
      showToast('👑 Hãy đặt Tướng sang ô mới trong Cung thay vì xóa hẳn!');
    }
  } else {
    const side = brush[0] === 'r' ? 'R' : 'B';
    const type = brush[1];
    if ((type === 'K' || type === 'A') && !XiangqiEngine.inPalace(r, c, side)) {
      showToast(`⚠️ ${type === 'K' ? 'Tướng' : 'Sĩ'} chỉ được đứng trong Cung!`);
      return;
    }
    if (type === 'E' && ((side === 'R' && r < 5) || (side === 'B' && r > 4))) {
      showToast('⚠️ Tượng / Tịnh không được vượt sông!');
      return;
    }
    if (type === 'P' && ((side === 'R' && r >= 7) || (side === 'B' && r <= 2))) {
      showToast('⚠️ Binh / Tốt không thể đứng ở 3 hàng đáy nhà mình!');
      return;
    }
    if (type === 'K') {
      for (let rr = 0; rr < 10; rr++) {
        for (let cc = 0; cc < 9; cc++) {
          if (b[rr][cc] === brush) b[rr][cc] = null;
        }
      }
    }
    b[r][c] = (b[r][c] === brush && type !== 'K') ? null : brush;
    audio.playSelect();
  }
  syncSetupEditorFields();
}

/* =======================================================================
   CORE MOVE EXECUTION, PREMOVE AUTO-FIRE & CLOCK FLAG FALL
   ======================================================================= */
function executeMove(fr, fc, tr, tc, broadcast = true) {
  if (state.gameOver || state.setupMode) return false;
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

  if (!state.pinDrawings) XiangqiTools.clearDrawings(state.drawStore);

  const finalPiece = XiangqiEngine.revealPiece(piece);
  const revealedCapture = found.captured ? XiangqiEngine.revealPiece(found.captured) : null;

  state.history.push({
    fr, fc, tr, tc,
    piece,
    captured: found.captured,
    prevLastMove: state.lastMove,
    prevHalfMove: state.halfMoveNoCapture,
    prevTurn: state.turn,
    prevInCheck: state.inCheckSide
  });

  state.board[tr][tc] = finalPiece;
  state.board[fr][fc] = null;
  state.selected = null;
  state.legalMoves = [];
  state.lastMove = { fr, fc, tr, tc, piece: finalPiece, captured: found.captured };
  state.moveCount++;
  state.localPremoveArmed = false;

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
    fr, fc, tr, tc,
    start: performance.now(),
    dur: 170,
    crossed
  };

  const nextTurn = XiangqiEngine.oppSide(moverSide);
  const spentSec = XiangqiClock.onMoveCompleted(state.clock, moverSide, nextTurn);
  state.turn = nextTurn;

  if (broadcast && state.mode === 'p2p' && state.conn && state.connected) {
    try {
      state.conn.send({
        type: 'move',
        fr, fc, tr, tc,
        clockSnap: XiangqiClock.exportSnapshot(state.clock)
      });
    } catch (e) {}
  }

  const key = XiangqiEngine.positionKey(state.board, nextTurn);
  const repCount = (state.posCounts.get(key) || 0) + 1;
  state.posCounts.set(key, repCount);

  const status = XiangqiEngine.evaluateGameStatus(state.board, nextTurn, state.halfMoveNoCapture, repCount, 'classic');
  state.inCheckSide = status.inCheck ? nextTurn : null;

  const moveLabel = XiangqiEngine.formatMoveNotation(found, status.inCheck);
  recordPlyTelemetry(moveLabel, moverSide, spentSec, status);

  if (status.over) {
    clearPremoves(true);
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

  if (status.inCheck) {
    audio.playCheck();
    spawnCaptureFX(tr, tc, 'CHIẾU!', '#ffe600', '#dc2626');
    showToast(nextTurn === 'R' ? '🔥 CHIẾU SOÁI ĐỎ!' : '🔥 CHIẾU TƯỚNG ĐEN!');
  } else if (found.captured) {
    audio.playCapture();
    const capMeta = PIECE_META[revealedCapture[1]];
    const capName = (revealedCapture[0] === 'r' ? capMeta.viR : capMeta.viB).toUpperCase();
    spawnCaptureFX(tr, tc, `ĂN ${capName}!`, '#ffe600', '#dc2626');
  } else {
    audio.playMove();
  }

  syncPlayersHUD();

  if (tryConsumeQueuedPremove()) return true;

  if (state.mode === 'bot' && state.turn === 'B' && !state.gameOver) {
    scheduleBotTurn();
  }
  return true;
}

function tryConsumeQueuedPremove() {
  if (!state.premoveEnabled || state.premoveQueue.length === 0 || state.gameOver || state.setupMode) return false;
  const pm = state.premoveQueue[0];
  const piece = state.board[pm.fr][pm.fc];
  if (!piece || XiangqiEngine.sideOf(piece) !== state.turn) {
    const expectedOwner = state.mode === 'p2p' ? state.myRole : (state.mode === 'bot' ? 'R' : pm.side);
    if (state.turn === expectedOwner) {
      clearPremoves(true);
      showToast('⚠️ Nước đặt trước không còn hợp lệ — đã hủy!');
    }
    return false;
  }

  state.premoveQueue.shift();
  syncPremoveUI();
  const legal = XiangqiEngine.getLegalMovesFrom(state.board, pm.fr, pm.fc, 'classic');
  const ok = legal.some(m => m.tr === pm.tr && m.tc === pm.tc);
  if (!ok) {
    clearPremoves(true);
    showToast('⚠️ Nước đặt trước bị chặn / phạm luật — đã hủy!');
    return false;
  }

  setTimeout(() => {
    if (state.gameOver || state.setupMode) return;
    const executed = executeMove(pm.fr, pm.fc, pm.tr, pm.tc, true);
    if (!executed) clearPremoves(true);
  }, 55);
  return true;
}

function handleClockFlag(loserSide, broadcast = true) {
  if (state.gameOver || state.setupMode) return;
  cancelActiveBot();
  clearPremoves(true);
  state.gameOver = true;

  const opp = XiangqiEngine.oppSide(loserSide);
  const oppHasAttack = hasAttackingPieceForSide(state.board, opp);
  if (oppHasAttack) {
    state.winner = opp;
    state.endReason = 'timeout';
    state.scores[opp]++;
  } else {
    state.winner = null;
    state.endReason = 'timeout-draw';
  }

  audio.playTimeout();
  if (broadcast && state.mode === 'p2p' && state.conn && state.connected) {
    try { state.conn.send({ type: 'timeout', loser: loserSide }); } catch (e) {}
  }

  syncPlayersHUD();
  showResultModal();
}

function hasAttackingPieceForSide(board, side) {
  const pref = side === 'R' ? 'r' : 'b';
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (!p || p[0] !== pref) continue;
      const t = p[1];
      if (t === 'R' || t === 'C' || t === 'H' || t === 'P') return true;
    }
  }
  return false;
}

function scheduleBotTurn() {
  cancelActiveBot();
  state.botThinking = true;
  syncPlayersHUD();

  state.cancelBotSearch = XiangqiAI.chooseBestMoveAsync(state.board, 'B', state.aiDiff, 'classic', (best) => {
    state.cancelBotSearch = null;
    state.botThinking = false;
    if (state.mode !== 'bot' || state.gameOver || state.setupMode || state.turn !== 'B') {
      syncPlayersHUD();
      return;
    }
    if (best) {
      executeMove(best.fr, best.fc, best.tr, best.tc, false);
    } else {
      syncPlayersHUD();
    }
  });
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
  clearPremoves(true);
  overlayResult.classList.add('hidden');
  popPlyTelemetry();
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
  if (state.gameOver || state.setupMode || state.botThinking || state.history.length === 0) return;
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
  if (state.gameOver || state.setupMode || state.undoPending || state.history.length < steps || msg.moveCount !== state.moveCount) {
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
    if (state.endReason === 'timeout-draw') {
      resSub.textContent = 'Hết giờ nhưng đối thủ không còn quân tấn công — ván cờ hòa!';
    } else if (state.endReason === 'insufficient') {
      resSub.textContent = 'Cả hai bên đều hết quân tấn công — ván cờ hòa theo luật!';
    } else if (state.endReason === 'repetition') {
      resSub.textContent = 'Lặp lại cùng thế cờ 3 lần — hòa cờ đầy căng thẳng!';
    } else {
      resSub.textContent = 'Đủ 60 lượt không ăn quân — kỳ phùng địch thủ ngang tài ngang sức!';
    }
  } else if (isMyWin) {
    audio.playWin();
    resBanner.textContent = state.endReason === 'timeout'
      ? '⏰ THẮNG DO HẾT GIỜ!'
      : (state.endReason === 'stalemate' ? '🏆 KHỐN BÍ TOÀN THẮNG!' : '🏆 CHIẾU BÍ RỰC RỠ!');
    resBanner.style.background = 'linear-gradient(180deg, #22c55e, #15803d)';
    resTitle.textContent = state.mode === 'local'
      ? (w === 'R' ? 'PHE ĐỎ CHIẾN THẮNG!' : 'PHE ĐEN CHIẾN THẮNG!')
      : (state.endReason === 'timeout' ? 'ĐỐI THỦ ĐÃ RỤNG KIM!' : 'BẠN ĐÃ HẠ GỤC ĐỐI THỦ!');
    resSub.textContent = state.endReason === 'timeout'
      ? 'Quản lý đồng hồ chuẩn Kỳ Tiên! Xem Graph phân tích hoặc làm tiếp ván nữa!'
      : 'Đòn chiếu bí quá khét! Xem biểu đồ ưu thế Graph hoặc làm tiếp ván nữa!';
  } else {
    audio.playLose();
    resBanner.textContent = state.endReason === 'timeout' ? '⏰ HẾT GIỜ RỒI!' : '😂 BỊ CHIẾU BÍ RỒI!';
    resBanner.style.background = '#ff4757';
    resTitle.textContent = state.mode === 'bot' ? 'MÁY XÓM TRỌ THẮNG!' : `${state.oppName} THẮNG!`;
    resSub.textContent = state.endReason === 'timeout'
      ? 'Đồng hồ vừa chạm 00:00! Bấm Đấu Ván Mới phục thù nào!'
      : 'Sơ hở một nước là mất Tướng ngay! Bấm Đấu Ván Mới phục thù nào!';
  }

  setTimeout(() => {
    if (state.gameOver) overlayResult.classList.remove('hidden');
  }, 540);
}

/* =======================================================================
   POINTER INTERACTION: PLAY, DRAG-AND-DROP, PREMOVE, RIGHT-CLICK DRAWING & SETUP
   ======================================================================= */
function pickRightClickColor(e) {
  if (e.shiftKey) return 'red';
  if (e.altKey) return 'blue';
  if (e.ctrlKey || e.metaKey) return 'amber';
  return state.drawColor || 'green';
}

function queuePremoveMove(fr, fc, tr, tc, side) {
  if (fr === tr && fc === tc) return false;
  if (state.premoveQueue.length >= 3) state.premoveQueue.shift();
  const piece = state.board[fr][fc];
  const label = piece ? XiangqiEngine.formatMoveNotation({ fr, fc, tr, tc, piece }, false) : `${fc},${fr}→${tc},${tr}`;
  state.premoveQueue.push({ fr, fc, tr, tc, side, label });
  state.premoveSel = null;
  state.premoveTargets = [];
  if (state.mode === 'local') state.localPremoveArmed = false;
  audio.playPremove();
  syncPremoveUI();
  showToast(`⚡ Đã đặt trước: ${label}`);
  return true;
}

function handleBoardPointerDown(e) {
  audio.unlock();
  const rect = boardCanvas.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;
  const pt = screenToBoard(sx, sy);

  // 1. Setup Mode
  if (state.setupMode) {
    if (!pt) return;
    applySetupBrushAt(pt.r, pt.c, e.button === 2);
    state.drawDraft = { kind: 'setupPaint', erase: e.button === 2, lastKey: pt.r * 9 + pt.c };
    try { boardCanvas.setPointerCapture(e.pointerId); } catch (err) {}
    return;
  }

  // 2. Right-Click Drawing
  if (e.button === 2) {
    if (!pt) return;
    const color = pickRightClickColor(e);
    state.drawDraft = { kind: 'arrow', from: pt, to: pt, color, isRightClick: true, pointerId: e.pointerId };
    try { boardCanvas.setPointerCapture(e.pointerId); } catch (err) {}
    return;
  }

  // 3. Explicit Draw Toolbar Modes
  if (state.drawTool === 'arrow') {
    if (!pt) return;
    state.drawDraft = { kind: 'arrow', from: pt, to: pt, color: state.drawColor, isRightClick: false, pointerId: e.pointerId };
    try { boardCanvas.setPointerCapture(e.pointerId); } catch (err) {}
    return;
  }
  if (state.drawTool === 'brush') {
    const fpt = screenToBoardFloat(sx, sy);
    if (fpt.u < -0.5 || fpt.u > 8.5 || fpt.v < -0.5 || fpt.v > 9.5) return;
    state.drawDraft = { kind: 'stroke', stroke: { color: state.drawColor, pts: [fpt] }, pointerId: e.pointerId };
    try { boardCanvas.setPointerCapture(e.pointerId); } catch (err) {}
    return;
  }
  if (state.drawTool === 'erase') {
    if (pt) {
      const fpt = screenToBoardFloat(sx, sy);
      if (XiangqiTools.eraseNear(state.drawStore, fpt.u, fpt.v, pt.r, pt.c)) audio.playSelect();
    }
    state.drawDraft = { kind: 'erase', pointerId: e.pointerId };
    try { boardCanvas.setPointerCapture(e.pointerId); } catch (err) {}
    return;
  }

  if (state.reviewPly !== null) {
    setReviewPly(null);
    return;
  }

  if (!state.pinDrawings && (state.drawStore.arrows.length || state.drawStore.highlights.length || state.drawStore.strokes.length)) {
    XiangqiTools.clearDrawings(state.drawStore);
  }

  if (!pt) {
    state.selected = null;
    state.legalMoves = [];
    state.premoveSel = null;
    state.premoveTargets = [];
    return;
  }

  const clickedPiece = state.board[pt.r][pt.c];
  const clickedSide = XiangqiEngine.sideOf(clickedPiece);

  // 4. Active Turn Play
  if (canLocalMoveNow()) {
    if (state.selected) {
      const targetMove = state.legalMoves.find(m => m.tr === pt.r && m.tc === pt.c);
      if (targetMove) {
        executeMove(state.selected.r, state.selected.c, pt.r, pt.c, true);
        return;
      }
    }

    const activeSide = state.mode === 'p2p' ? state.myRole : state.turn;
    if (clickedPiece && clickedSide === activeSide) {
      const samePt = state.selected && state.selected.r === pt.r && state.selected.c === pt.c;
      state.selected = { r: pt.r, c: pt.c };
      state.legalMoves = XiangqiEngine.getLegalMovesFrom(state.board, pt.r, pt.c, 'classic');
      audio.playSelect();
      state.drag = {
        fr: pt.r, fc: pt.c, piece: clickedPiece,
        x: sx, y: sy, startX: sx, startY: sy,
        active: false, wasSelectedBefore: samePt, isPremove: false,
        pointerId: e.pointerId
      };
      try { boardCanvas.setPointerCapture(e.pointerId); } catch (err) {}
    } else {
      state.selected = null;
      state.legalMoves = [];
    }
    return;
  }

  // 5. Premove Mode
  const pmOwner = getPremoveOwnerSide();
  if (pmOwner) {
    if (state.premoveSel) {
      const okTarget = state.premoveTargets.some(t => t.r === pt.r && t.c === pt.c);
      if (okTarget) {
        queuePremoveMove(state.premoveSel.r, state.premoveSel.c, pt.r, pt.c, pmOwner);
        return;
      }
    }
    if (clickedPiece && clickedSide === pmOwner) {
      state.premoveSel = { r: pt.r, c: pt.c };
      state.premoveTargets = XiangqiEngine.getPremoveTargetsFrom(state.board, pt.r, pt.c);
      audio.playSelect();
      state.drag = {
        fr: pt.r, fc: pt.c, piece: clickedPiece,
        x: sx, y: sy, startX: sx, startY: sy,
        active: false, wasSelectedBefore: false, isPremove: true, pmOwner,
        pointerId: e.pointerId
      };
      try { boardCanvas.setPointerCapture(e.pointerId); } catch (err) {}
    } else {
      state.premoveSel = null;
      state.premoveTargets = [];
    }
  }
}

function handleBoardPointerMove(e) {
  const rect = boardCanvas.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;

  if (state.drawDraft) {
    const d = state.drawDraft;
    if (d.kind === 'setupPaint') {
      const pt = screenToBoard(sx, sy);
      if (pt) {
        const key = pt.r * 9 + pt.c;
        if (key !== d.lastKey) {
          d.lastKey = key;
          applySetupBrushAt(pt.r, pt.c, d.erase);
        }
      }
      return;
    }
    if (d.kind === 'arrow') {
      const pt = screenToBoard(sx, sy);
      if (pt) d.to = pt;
      return;
    }
    if (d.kind === 'stroke') {
      const fpt = screenToBoardFloat(sx, sy);
      if (fpt.u >= -0.5 && fpt.u <= 8.5 && fpt.v >= -0.5 && fpt.v <= 9.5) {
        const pts = d.stroke.pts;
        const last = pts[pts.length - 1];
        if (!last || Math.hypot(fpt.u - last.u, fpt.v - last.v) >= 0.08) {
          pts.push(fpt);
          if (pts.length > 260) pts.shift();
        }
      }
      return;
    }
    if (d.kind === 'erase') {
      const pt = screenToBoard(sx, sy);
      const fpt = screenToBoardFloat(sx, sy);
      if (pt) XiangqiTools.eraseNear(state.drawStore, fpt.u, fpt.v, pt.r, pt.c);
      return;
    }
  }

  if (state.drag && e.pointerId === state.drag.pointerId) {
    state.drag.x = sx;
    state.drag.y = sy;
    if (!state.drag.active && Math.hypot(sx - state.drag.startX, sy - state.drag.startY) > 7) {
      state.drag.active = true;
    }
  }
}

function handleBoardPointerUp(e) {
  const rect = boardCanvas.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;

  if (state.drawDraft) {
    const d = state.drawDraft;
    state.drawDraft = null;
    if (d.kind === 'arrow') {
      const endPt = screenToBoard(sx, sy) || d.to;
      if (endPt && d.from) {
        if (endPt.r === d.from.r && endPt.c === d.from.c) {
          if (d.isRightClick && state.premoveQueue.length > 0 && !e.shiftKey && !e.altKey && !e.ctrlKey) {
            clearPremoves(false);
          } else {
            XiangqiTools.toggleHighlight(state.drawStore, d.from.r, d.from.c, d.color);
            audio.playDraw();
          }
        } else {
          XiangqiTools.toggleArrow(state.drawStore, d.from.r, d.from.c, endPt.r, endPt.c, d.color);
          audio.playDraw();
        }
      }
    } else if (d.kind === 'stroke') {
      XiangqiTools.addStroke(state.drawStore, d.stroke);
      audio.playDraw();
    }
    return;
  }

  if (state.drag && e.pointerId === state.drag.pointerId) {
    const drag = state.drag;
    state.drag = null;
    if (drag.active) {
      const dropPt = screenToBoard(sx, sy);
      if (dropPt && (dropPt.r !== drag.fr || dropPt.c !== drag.fc)) {
        if (drag.isPremove) {
          const ok = state.premoveTargets.some(t => t.r === dropPt.r && t.c === dropPt.c);
          if (ok) queuePremoveMove(drag.fr, drag.fc, dropPt.r, dropPt.c, drag.pmOwner);
          else { state.premoveSel = null; state.premoveTargets = []; }
        } else if (canLocalMoveNow()) {
          const ok = state.legalMoves.some(m => m.tr === dropPt.r && m.tc === dropPt.c);
          if (ok) executeMove(drag.fr, drag.fc, dropPt.r, dropPt.c, true);
        }
      }
    } else if (drag.wasSelectedBefore && !drag.isPremove) {
      state.selected = null;
      state.legalMoves = [];
    }
  }
}

boardCanvas.addEventListener('pointerdown', handleBoardPointerDown);
boardCanvas.addEventListener('pointermove', handleBoardPointerMove);
boardCanvas.addEventListener('pointerup', handleBoardPointerUp);
boardCanvas.addEventListener('pointercancel', () => { state.drag = null; state.drawDraft = null; });
boardCanvas.addEventListener('contextmenu', (e) => e.preventDefault());

/* =======================================================================
   TACTICAL DOCK LISTENERS (TABS, GRAPH, DRAW, PREMOVE, SETUPS, CLOCKS)
   ======================================================================= */
function switchDockTab(tabName, toggleMobile = false) {
  const isMobile = window.innerWidth <= 820;
  if (isMobile && toggleMobile && state.activeDockTab === tabName && stageSkinDock.classList.contains('mobile-open')) {
    stageSkinDock.classList.remove('mobile-open');
    requestAnimationFrame(resizeBoardCanvas);
    return;
  }
  state.activeDockTab = tabName;
  if (isMobile && stageSkinDock) stageSkinDock.classList.add('mobile-open');

  dockTabs.querySelectorAll('.dock-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  paneGraph.classList.toggle('hidden', tabName !== 'graph');
  paneDraw.classList.toggle('hidden', tabName !== 'draw');
  paneSetup.classList.toggle('hidden', tabName !== 'setup');
  paneClock.classList.toggle('hidden', tabName !== 'clock');

  if (tabName === 'graph') requestAnimationFrame(redrawGraphIfVisible);
  if (isMobile) requestAnimationFrame(resizeBoardCanvas);
}

if (dockTabs) {
  dockTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('.dock-tab');
    if (!btn) return;
    audio.unlock();
    audio.playSelect();
    switchDockTab(btn.dataset.tab, true);
  });
}
if (btnDockCollapse) {
  btnDockCollapse.addEventListener('click', () => {
    stageSkinDock.classList.remove('mobile-open');
    requestAnimationFrame(resizeBoardCanvas);
  });
}

if (graphModeSeg) {
  graphModeSeg.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-gmode]');
    if (!btn) return;
    state.graphMode = btn.dataset.gmode;
    graphModeSeg.querySelectorAll('[data-gmode]').forEach(b => b.classList.toggle('active', b === btn));
    redrawGraphIfVisible();
  });
}
if (graphCanvas) {
  graphCanvas.addEventListener('pointermove', (e) => {
    const ply = XiangqiTools.hitTestGraphPly(graphCanvas, e.clientX, state.graphPoints.length, state.graphMode);
    if (ply !== state.graphHoverPly) {
      state.graphHoverPly = ply;
      updateGraphHoverText(ply);
      redrawGraphIfVisible();
    }
  });
  graphCanvas.addEventListener('pointerleave', () => {
    state.graphHoverPly = null;
    const focus = state.reviewPly !== null ? state.reviewPly : (state.graphPoints.length - 1);
    updateGraphHoverText(focus);
    redrawGraphIfVisible();
  });
  graphCanvas.addEventListener('pointerdown', (e) => {
    const ply = XiangqiTools.hitTestGraphPly(graphCanvas, e.clientX, state.graphPoints.length, state.graphMode);
    audio.unlock();
    audio.playSelect();
    setReviewPly(ply);
  });
}
if (moveListBox) {
  moveListBox.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-ply]');
    if (!chip) return;
    audio.unlock();
    audio.playSelect();
    setReviewPly(Number(chip.dataset.ply));
  });
}
if (btnRepFirst) btnRepFirst.addEventListener('click', () => setReviewPly(0));
if (btnRepPrev) btnRepPrev.addEventListener('click', () => {
  const cur = state.reviewPly !== null ? state.reviewPly : (state.plySnapshots.length - 1);
  setReviewPly(Math.max(0, cur - 1));
});
if (btnRepNext) btnRepNext.addEventListener('click', () => {
  if (state.reviewPly === null) return;
  setReviewPly(state.reviewPly + 1);
});
if (btnRepLast) btnRepLast.addEventListener('click', () => setReviewPly(null));
if (btnExitReview) btnExitReview.addEventListener('click', () => setReviewPly(null));

if (drawToolGroup) {
  drawToolGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-dtool]');
    if (!btn) return;
    audio.unlock();
    audio.playSelect();
    state.drawTool = btn.dataset.dtool;
    drawToolGroup.querySelectorAll('[data-dtool]').forEach(b => b.classList.toggle('active', b === btn));
    boardCanvas.style.cursor = state.drawTool === 'play' ? 'pointer' : 'crosshair';
  });
}
if (drawColorGroup) {
  drawColorGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-dcolor]');
    if (!btn) return;
    audio.unlock();
    audio.playSelect();
    state.drawColor = btn.dataset.dcolor;
    drawColorGroup.querySelectorAll('[data-dcolor]').forEach(b => b.classList.toggle('active', b === btn));
  });
}
if (chkPinDraw) chkPinDraw.addEventListener('change', () => { state.pinDrawings = chkPinDraw.checked; });
if (btnUndoDraw) btnUndoDraw.addEventListener('click', () => { if (XiangqiTools.undoDrawing(state.drawStore)) audio.playSelect(); });
if (btnClearDraw) btnClearDraw.addEventListener('click', () => { XiangqiTools.clearDrawings(state.drawStore); audio.playSelect(); });
if (chkEnablePremove) {
  chkEnablePremove.addEventListener('change', () => {
    state.premoveEnabled = chkEnablePremove.checked;
    if (!state.premoveEnabled) clearPremoves(true);
    syncPremoveUI();
  });
}
if (btnLocalPremove) {
  btnLocalPremove.addEventListener('click', () => {
    if (state.mode !== 'local' || state.gameOver || state.setupMode) return;
    audio.unlock();
    audio.playSelect();
    state.localPremoveArmed = !state.localPremoveArmed;
    state.selected = null;
    state.legalMoves = [];
    state.premoveSel = null;
    state.premoveTargets = [];
    syncPremoveUI();
  });
}
if (btnClearPremove) btnClearPremove.addEventListener('click', () => clearPremoves(false));

// Setup Library & Custom Editor
if (setupCatSeg) {
  setupCatSeg.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-scat]');
    if (!btn) return;
    state.setupCat = btn.dataset.scat;
    setupCatSeg.querySelectorAll('[data-scat]').forEach(b => b.classList.toggle('active', b === btn));
    renderSetupPresets();
  });
}
if (setupPresetList) {
  setupPresetList.addEventListener('click', (e) => {
    const card = e.target.closest('[data-preset-id]');
    if (!card) return;
    const preset = XiangqiSetups.PRESETS.find(p => p.id === card.dataset.presetId);
    if (!preset) return;
    audio.unlock();
    applySetupFEN(preset.fen, { broadcast: true, title: preset.name });
  });
}
if (btnEnterSetup) btnEnterSetup.addEventListener('click', () => { audio.unlock(); audio.playSelect(); enterSetupEditor(); });
if (btnCancelSetup) btnCancelSetup.addEventListener('click', () => { audio.playSelect(); cancelSetupEditor(); });
if (setupPalette) {
  setupPalette.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-brush]');
    if (!btn) return;
    audio.unlock();
    audio.playSelect();
    state.setupBrush = btn.dataset.brush;
    setupPalette.querySelectorAll('[data-brush]').forEach(b => b.classList.toggle('active', b === btn));
  });
}
if (setupTurnSeg) {
  setupTurnSeg.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-sturn]');
    if (!btn) return;
    state.setupTurn = btn.dataset.sturn;
    syncSetupEditorFields();
  });
}
if (btnSetupStd) {
  btnSetupStd.addEventListener('click', () => {
    state.board = XiangqiEngine.createInitialBoard('classic');
    state.setupTurn = 'R';
    audio.playSelect();
    syncSetupEditorFields();
  });
}
if (btnSetupClear) {
  btnSetupClear.addEventListener('click', () => {
    state.board = XiangqiSetups.createKingsOnlyBoard();
    audio.playSelect();
    syncSetupEditorFields();
  });
}
if (btnLoadFen) {
  btnLoadFen.addEventListener('click', () => {
    const parsed = XiangqiSetups.parseFEN(setupFenInput.value);
    if (!parsed.ok) {
      showToast(`⚠️ ${parsed.error}`);
      return;
    }
    state.board = parsed.board;
    state.setupTurn = parsed.turn;
    audio.playJoin();
    syncSetupEditorFields();
    showToast('✅ Đã nạp thế cờ từ mã FEN!');
  });
}
if (btnCopyFen) {
  btnCopyFen.addEventListener('click', () => {
    const fen = XiangqiSetups.boardToFEN(state.board, state.setupTurn);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(fen).then(() => showToast('📋 Đã copy mã FEN!')).catch(() => window.prompt('Mã FEN:', fen));
    } else {
      window.prompt('Mã FEN:', fen);
    }
  });
}
if (btnApplySetup) {
  btnApplySetup.addEventListener('click', () => {
    const val = XiangqiSetups.validateBoard(state.board, state.setupTurn);
    if (!val.ok) {
      showToast(`⚠️ ${val.error}`);
      return;
    }
    const fen = XiangqiSetups.boardToFEN(state.board, state.setupTurn);
    applySetupFEN(fen, { broadcast: true, title: 'Thế cờ tự xếp' });
  });
}

// Clock Preset & Custom Clock Controls
function handleClockPresetClick(e) {
  const btn = e.target.closest('[data-clock-preset]');
  if (!btn) return;
  const pre = CLOCK_PRESETS.find(p => p.id === btn.dataset.clockPreset);
  if (!pre) return;
  audio.unlock();
  audio.playSelect();
  applyClockConfig(pre, true);
  if (!playView.classList.contains('hidden')) {
    showToast(`⏱️ Đã đổi đồng hồ: ${XiangqiClock.formatConfigSummary(state.clock.config)}`);
  }
}
if (lobbyClockRow) lobbyClockRow.addEventListener('click', handleClockPresetClick);
if (dockClockPresets) dockClockPresets.addEventListener('click', handleClockPresetClick);
if (customClockMode) customClockMode.addEventListener('change', syncCustomClockFields);
if (btnApplyCustomClock) {
  btnApplyCustomClock.addEventListener('click', () => {
    const mode = customClockMode.value;
    const rawMain = Math.max(0, Number(ccMainVal.value) || 0);
    const mainSec = mode === 'permove' ? rawMain : rawMain * 60;
    const incSec = Math.max(0, Number(ccIncVal.value) || 0);
    const periods = Math.max(1, Number(ccPerVal.value) || 3);
    audio.unlock();
    audio.playJoin();
    applyClockConfig({ id: 'custom', mode, mainSec, incSec, periods }, true);
    showToast(`⏱️ Đã áp dụng: ${XiangqiClock.formatConfigSummary(state.clock.config)}`);
  });
}
if (btnPauseClock) {
  btnPauseClock.addEventListener('click', () => {
    if (state.mode === 'p2p' || state.gameOver || state.setupMode || state.clock.config.mode === 'unlimited') return;
    audio.unlock();
    audio.playSelect();
    state.clock.paused = !state.clock.paused;
    syncPlayersHUD();
    showToast(state.clock.paused ? '⏸️ Đã tạm dừng đồng hồ!' : '▶️ Tiếp tục tính giờ!');
  });
}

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
  if (state.setupMode) cancelSetupEditor();
  resetMatchState('R');
  overlayResult.classList.add('hidden');
  audio.playJoin();
  if (state.mode === 'p2p' && state.conn && state.connected) {
    try { state.conn.send({ type: 'rematch', clockConfig: state.clock.config }); } catch (e) {}
  }
}

btnUndo.addEventListener('click', triggerUndo);
btnUndoAccept.addEventListener('click', () => respondUndoApproval(true));
btnUndoReject.addEventListener('click', () => respondUndoApproval(false));
btnFlip.addEventListener('click', () => {
  audio.unlock();
  audio.playSelect();
  state.flipped = !state.flipped;
  invalidateBoardCache();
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
    else if (state.setupMode) { e.preventDefault(); cancelSetupEditor(); }
    else if (state.reviewPly !== null) { e.preventDefault(); setReviewPly(null); }
    else if (state.premoveQueue.length > 0) { e.preventDefault(); clearPremoves(false); }
    else { state.selected = null; state.legalMoves = []; state.premoveSel = null; state.premoveTargets = []; }
    return;
  }
  if (e.code === 'KeyT') { e.preventDefault(); toggleRoomChat(); return; }
  if (e.code === 'KeyF') { e.preventDefault(); btnFlip.click(); return; }
  if (e.code === 'KeyZ') { e.preventDefault(); triggerUndo(); return; }
  if (e.code === 'KeyP') { e.preventDefault(); if (btnPauseClock && !btnPauseClock.classList.contains('hidden')) btnPauseClock.click(); return; }
  if (e.code === 'KeyQ') { e.preventDefault(); if (btnLocalPremove && !btnLocalPremove.classList.contains('hidden')) btnLocalPremove.click(); return; }
  if (e.code === 'ArrowLeft') { e.preventDefault(); if (btnRepPrev) btnRepPrev.click(); return; }
  if (e.code === 'ArrowRight') { e.preventDefault(); if (btnRepNext) btnRepNext.click(); }
});

/* =======================================================================
   SAFE 60FPS ANIMATION & PRECISION CLOCK LOOP (CLAMPED DT <= 0.05s)
   ======================================================================= */
let lastFrameTime = performance.now();
let lastClockRealTime = performance.now();

function tickLoop(now) {
  requestAnimationFrame(tickLoop);
  try {
    const dt = Math.max(0, Math.min(0.05, (now - lastFrameTime) / 1000));
    const clockDtMs = Math.max(0, Math.min(250, now - lastClockRealTime));
    lastFrameTime = now;
    lastClockRealTime = now;
    if (playView.classList.contains('hidden')) return;

    const clockActive = !state.gameOver && !state.setupMode && !state.undoPending &&
      overlayWait.classList.contains('hidden') &&
      (state.mode !== 'p2p' || state.connected);

    if (clockActive && !state.clock.paused) {
      const tickRes = XiangqiClock.tick(state.clock, state.turn, clockDtMs);
      if (tickRes.beep) audio.playTick();
      if (tickRes.byoDrop) {
        audio.playCheck();
        showToast(`🔔 Hết 1 kỳ đọc giây — Còn ${state.clock.periodsLeft[state.turn]} kỳ!`);
      }
      if (tickRes.flaggedSide) {
        if (state.mode !== 'p2p' || tickRes.flaggedSide === state.myRole) {
          handleClockFlag(tickRes.flaggedSide, true);
        }
      }
      updateClockDOM(false);
    }

    renderXiangqiBoard(now, dt);
  } catch (err) {
    console.error(err);
  }
}

// Boot & Auto-join if opened via shared ?room=1..5 link
initPrefs();
renderRoomsLobby();
renderClockSelectors();
renderSetupPresets();
syncSkinUI();
syncDiffUI();
requestAnimationFrame(tickLoop);

const urlParams = new URLSearchParams(window.location.search);
const autoRoom = parseInt(urlParams.get('room') || '0', 10);
if (autoRoom >= 1 && autoRoom <= 5) {
  joinOnlineRoom(autoRoom);
}
