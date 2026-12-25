'use strict';

/* =======================================================================
   8. CANVAS PAN, PINCH-ZOOM, WHEEL-ZOOM & CLICK INTERACTION
   ======================================================================= */
const activePointers = new Map();
let isDragging = false;
let isPinching = false;
let dragStartX = 0;
let dragStartY = 0;
let dragStartCamX = 0;
let dragStartCamY = 0;
let dragButton = 0;
let prevPinchDist = 0;
let prevPinchMidX = 0;
let prevPinchMidY = 0;

function getCanvasPoint(e) {
  const rect = caroCanvas.getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}

function tryPlaceAtScreen(sx, sy) {
  if (!canLocalUserPlaceNow()) return;
  const cell = screenToCell(sx, sy);
  if (!cell) return;
  if (state.board[cell.r][cell.c] !== '') return;

  if (state.mode === 'p2p') {
    applyMove(cell.r, cell.c, state.myRole, true);
  } else if (state.mode === 'bot') {
    applyMove(cell.r, cell.c, 'X', false);
  } else if (state.mode === 'local') {
    applyMove(cell.r, cell.c, state.turn, false);
  }
}

caroCanvas.addEventListener('contextmenu', (e) => e.preventDefault());

caroCanvas.addEventListener('pointerdown', (e) => {
  audio.unlock();
  caroCanvas.setPointerCapture(e.pointerId);
  const pt = getCanvasPoint(e);
  activePointers.set(e.pointerId, pt);
  state.camSmooth = false;

  if (activePointers.size === 1) {
    isDragging = false;
    isPinching = false;
    dragButton = e.button;
    dragStartX = pt.x;
    dragStartY = pt.y;
    dragStartCamX = state.camX;
    dragStartCamY = state.camY;
  } else if (activePointers.size === 2) {
    isPinching = true;
    isDragging = true;
    const pts = Array.from(activePointers.values());
    prevPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
    prevPinchMidX = (pts[0].x + pts[1].x) * 0.5;
    prevPinchMidY = (pts[0].y + pts[1].y) * 0.5;
    caroCanvas.classList.add('dragging');
  }
});

caroCanvas.addEventListener('pointermove', (e) => {
  const pt = getCanvasPoint(e);

  if (activePointers.has(e.pointerId)) {
    activePointers.set(e.pointerId, pt);

    if (activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      const midX = (pts[0].x + pts[1].x) * 0.5;
      const midY = (pts[0].y + pts[1].y) * 0.5;

      // Pan by midpoint delta
      state.camX -= (midX - prevPinchMidX) / state.zoom;
      state.camY -= (midY - prevPinchMidY) / state.zoom;
      // Zoom around midpoint
      const factor = dist / prevPinchDist;
      if (Number.isFinite(factor) && factor > 0.2 && factor < 5) {
        zoomAtScreen(factor, midX, midY);
      }
      prevPinchDist = dist;
      prevPinchMidX = midX;
      prevPinchMidY = midY;
      return;
    }

    if (activePointers.size === 1 && !isPinching) {
      const dx = pt.x - dragStartX;
      const dy = pt.y - dragStartY;
      if (!isDragging && Math.hypot(dx, dy) > DRAG_THRESHOLD) {
        isDragging = true;
        caroCanvas.classList.add('dragging');
      }
      if (isDragging) {
        state.camX = dragStartCamX - dx / state.zoom;
        state.camY = dragStartCamY - dy / state.zoom;
        state.targetCamX = state.camX;
        state.targetCamY = state.camY;
        clampCamera();
        return;
      }
    }
  }

  // Hover preview update when not dragging
  if (!isDragging) {
    state.hoverCell = screenToCell(pt.x, pt.y);
    const canClickEmpty = Boolean(
      state.hoverCell &&
      canLocalUserPlaceNow() &&
      state.board[state.hoverCell.r][state.hoverCell.c] === ''
    );
    caroCanvas.classList.toggle('can-place', canClickEmpty);
    updateCoordPill();
  }
});

function handlePointerEnd(e, isCancel = false) {
  const pt = getCanvasPoint(e);
  const wasSingleTap = !isCancel && !isDragging && !isPinching && activePointers.size === 1 && (dragButton === 0 || e.pointerType !== 'mouse');
  activePointers.delete(e.pointerId);

  if (wasSingleTap) {
    tryPlaceAtScreen(pt.x, pt.y);
  }

  if (activePointers.size === 0) {
    isDragging = false;
    isPinching = false;
    caroCanvas.classList.remove('dragging');
  } else if (activePointers.size === 1) {
    // Smoothly hand off remaining finger to pan without jumping
    const rem = Array.from(activePointers.values())[0];
    dragStartX = rem.x;
    dragStartY = rem.y;
    dragStartCamX = state.camX;
    dragStartCamY = state.camY;
  }
}

caroCanvas.addEventListener('pointerup', (e) => handlePointerEnd(e, false));
caroCanvas.addEventListener('pointercancel', (e) => handlePointerEnd(e, true));
caroCanvas.addEventListener('pointerleave', () => {
  if (activePointers.size === 0) {
    state.hoverCell = null;
    caroCanvas.classList.remove('can-place');
    updateCoordPill();
  }
});

// Mouse Wheel Zoom centered directly on cursor!
caroCanvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const pt = getCanvasPoint(e);
  const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
  zoomAtScreen(factor, pt.x, pt.y);
}, { passive: false });

// Floating Zoom & Focus Camera buttons
btnZoomIn.addEventListener('click', () => {
  zoomAtScreen(1.22, state.viewW * 0.5, state.viewH * 0.5);
});
btnZoomOut.addEventListener('click', () => {
  zoomAtScreen(1 / 1.22, state.viewW * 0.5, state.viewH * 0.5);
});
zoomPctEl.addEventListener('click', () => {
  const target = state.lastMove || { r: BOARD_CENTER, c: BOARD_CENTER };
  focusCell(target.r, target.c, true, true);
});
btnCenterBoard.addEventListener('click', () => {
  const target = state.lastMove || { r: BOARD_CENTER, c: BOARD_CENTER };
  focusCell(target.r, target.c, true, false);
});

/* =======================================================================
   9. LOBBY, MENU & KEYBOARD EVENT LISTENERS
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

document.getElementById('btnLocal2P').addEventListener('click', () => {
  savePlayerName();
  audio.unlock();
  audio.playJoin();
  cleanupP2P();
  state.mode = 'local';
  state.scores = { X: 0, O: 0 };
  enterPlayScreen('2 NGƯỜI CHUNG MÁY', '👥 CHƠI 2 NGƯỜI OFFLINE');
  resetBoardState('X');
});

document.getElementById('btnVsBot').addEventListener('click', () => {
  savePlayerName();
  audio.unlock();
  audio.playJoin();
  cleanupP2P();
  state.mode = 'bot';
  state.botTier = 'local';
  state.geminiFallbackNotified = false;
  state.scores = { X: 0, O: 0 };
  enterPlayScreen('ĐẤU VỚI MÁY', '🤖 ĐẤU AI XÓM TRỌ');
  resetBoardState('X');
});

document.getElementById('btnVsGemini').addEventListener('click', () => {
  savePlayerName();
  audio.unlock();
  audio.playJoin();
  cleanupP2P();
  state.mode = 'bot';
  state.botTier = 'gemini';
  state.geminiFallbackNotified = false;
  state.scores = { X: 0, O: 0 };
  enterPlayScreen('KỲ THỦ GEMINI', '👑 BOT AI – KỲ THỦ (GEMINI)');
  resetBoardState('X');
});

function triggerRematch() {
  const nextStarter = state.winner === 'X' ? 'O' : 'X';
  resetBoardState(nextStarter);
  overlayResult.classList.add('hidden');
  audio.playJoin();
  if (state.mode === 'p2p' && state.conn && state.connected) {
    state.conn.send({ type: 'rematch', starter: nextStarter });
  } else if (state.mode === 'bot' && state.turn === 'O') {
    scheduleBotMove(300);
  }
}

function undoOneStepCaro() {
  if (state.history.length === 0) return false;
  const rec = state.history.pop();
  state.board[rec.r][rec.c] = '';
  state.occupied.pop();
  state.moveCount = Math.max(0, state.moveCount - 1);
  state.lastMove = rec.prevLastMove;
  state.turn = rec.prevTurn;
  state.gameOver = false;
  state.winner = null;
  state.winLine = [];
  state.winSet.clear();
  overlayResult.classList.add('hidden');
  return true;
}

function applyUndoStepsCaro(steps) {
  let done = 0;
  for (let i = 0; i < steps; i++) {
    if (undoOneStepCaro()) done++;
  }
  if (done > 0) {
    if (state.lastMove) {
      btnCenterBoard.textContent = '📍 Nước mới';
      ensureCellVisible(state.lastMove.r, state.lastMove.c);
    } else {
      btnCenterBoard.textContent = '📍 Về tâm';
    }
    updateCoordPill();
    syncPlayersHUD();
  }
  return done;
}

function escapeUndoHtml(str) {
  return String(str || '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function openUndoApprovalModal(requesterName, steps, isLocal2P = false) {
  const safeName = escapeUndoHtml(requesterName);
  undoBanner.textContent = '↩️ XIN ĐI LẠI NƯỚC CỜ';
  undoTitle.textContent = `${requesterName.toUpperCase()} XIN ĐI LẠI!`;
  const stepText = steps > 1 ? `${steps} nước gần nhất` : '1 nước vừa đánh';
  undoSub.innerHTML = isLocal2P
    ? `<b>${safeName}</b> muốn hoàn tác <b>${stepText}</b>. Đối thủ có đồng ý cho đi lại không?`
    : `<b>${safeName}</b> xin hoàn tác <b>${stepText}</b>. Bạn có đồng ý cho đi lại không?`;
  overlayUndo.classList.remove('hidden');
}

function triggerUndo() {
  if (state.gameOver || state.botThinking || state.history.length === 0) return;
  audio.unlock();

  // Nếu đang chờ đối thủ duyệt -> bấm lại để hủy yêu cầu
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
    if (typeof cancelPendingBotMove === 'function') cancelPendingBotMove();
    const steps = (state.turn === 'X' && state.history.length >= 2) ? 2 : 1;
    applyUndoStepsCaro(steps);
    audio.playPlace('X');
    showToast('↩️ Đã đi lại nước vừa rồi!');
    return;
  }

  if (state.mode === 'local') {
    const lastRec = state.history[state.history.length - 1];
    const requester = lastRec.side === 'X' ? 'Người chơi 1 (X)' : 'Người chơi 2 (O)';
    state.undoPending = { dir: 'local', steps: 1, moveCount: state.moveCount, requester };
    audio.playReact();
    openUndoApprovalModal(requester, 1, true);
    syncPlayersHUD();
    return;
  }

  if (state.mode === 'p2p') {
    if (!state.connected || !state.conn) return;
    // Nếu vừa đánh xong (lượt đối thủ) -> xin lùi 1 nước; nếu đối thủ đã kịp đánh lại -> xin lùi 2 nước
    const steps = (state.turn === state.myRole && state.history.length >= 2) ? 2 : 1;
    state.undoPending = { dir: 'out', steps, moveCount: state.moveCount, requester: state.myName };
    try {
      state.conn.send({
        type: 'undoReq',
        steps,
        moveCount: state.moveCount,
        fromName: state.myName
      });
    } catch (e) {
      state.undoPending = null;
      showToast('⚠️ Không gửi được yêu cầu xin đi lại!');
      syncPlayersHUD();
      return;
    }
    audio.playReact();
    showToast(`⏳ Đã gửi yêu cầu xin đi lại (${steps} nước) — chờ ${state.oppName} đồng ý...`);
    appendCaroChat({ isSys: true, text: `↩️ Bạn đã xin đi lại ${steps} nước — đang chờ ${state.oppName} đồng ý...` });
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
  appendCaroChat({ isSys: true, text: `↩️ ${reqName} xin đi lại ${steps} nước — chờ bạn xác nhận!` });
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
    applyUndoStepsCaro(steps);
    audio.playJoin();
    showToast(`✅ ${state.oppName} đã đồng ý cho bạn đi lại!`);
    appendCaroChat({ isSys: true, text: `✅ ${state.oppName} đã đồng ý cho đi lại ${steps} nước!` });
  } else {
    audio.playReact();
    showToast(msg.reason === 'stale' ? '⚠️ Bàn cờ đã thay đổi — hủy xin đi lại.' : `❌ ${state.oppName} không đồng ý cho đi lại!`);
    if (msg.reason !== 'stale') {
      appendCaroChat({ isSys: true, text: `❌ ${state.oppName} đã từ chối yêu cầu đi lại.` });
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
      applyUndoStepsCaro(pend.steps);
      audio.playJoin();
      showToast(`✅ Đối thủ đồng ý — đã đi lại cho ${pend.requester}!`);
    } else {
      audio.playReact();
      showToast('❌ Đối thủ không đồng ý cho đi lại!');
      syncPlayersHUD();
    }
    return;
  }

  // P2P response to opponent
  if (state.conn && state.connected) {
    try {
      state.conn.send({ type: 'undoRes', accepted, steps: pend.steps, moveCount: pend.moveCount });
    } catch (e) {}
  }
  if (accepted) {
    applyUndoStepsCaro(pend.steps);
    audio.playJoin();
    showToast(`✅ Đã đồng ý cho ${pend.requester} đi lại!`);
    appendCaroChat({ isSys: true, text: `✅ Bạn đã đồng ý cho ${pend.requester} đi lại ${pend.steps} nước!` });
  } else {
    audio.playReact();
    showToast(`❌ Đã từ chối yêu cầu đi lại của ${pend.requester}.`);
    appendCaroChat({ isSys: true, text: `❌ Bạn đã từ chối yêu cầu đi lại.` });
    syncPlayersHUD();
  }
}

btnUndo.addEventListener('click', triggerUndo);
btnUndoAccept.addEventListener('click', () => respondUndoApproval(true));
btnUndoReject.addEventListener('click', () => respondUndoApproval(false));

btnRematch.addEventListener('click', triggerRematch);
document.getElementById('btnResRematch').addEventListener('click', triggerRematch);
document.getElementById('btnResInspect').addEventListener('click', () => overlayResult.classList.add('hidden'));

btnBackLobby.addEventListener('click', backToLobby);
document.getElementById('btnWaitBack').addEventListener('click', backToLobby);
btnCopyInvite.addEventListener('click', () => { if (state.roomNum) copyRoomInviteLink(state.roomNum); });
document.getElementById('btnWaitCopy').addEventListener('click', () => { if (state.roomNum) copyRoomInviteLink(state.roomNum); });

function setCaroSkin(skinId, announce = false) {
  if (skinId !== 'classic' && skinId !== 'comedy') return;
  audio.unlock();
  audio.playPlace('X');
  state.skin = skinId;
  syncSkinUI();
  if (announce) {
    showToast(skinId === 'comedy' ? '🎨 Đã đổi giao diện: 🩴 Dép Vàng / 💩 Cục Shit!' : '🎨 Đã đổi giao diện: ⭕ X / O Cổ Điển!');
  }
}

if (lobbySkinRow) {
  lobbySkinRow.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-skin]');
    if (btn) setCaroSkin(btn.dataset.skin, false);
  });
}

if (stageSkinBar) {
  stageSkinBar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-skin]');
    if (btn) setCaroSkin(btn.dataset.skin, true);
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
  appendCaroChat({ sender: `${state.myName} (${state.myRole})`, side: state.myRole, text: msg, isMe: true });
  if (state.mode === 'p2p' && state.conn && state.connected) {
    state.conn.send({ type: 'react', text: msg });
  }
});

btnChat.addEventListener('click', () => {
  audio.unlock();
  audio.playPlace('X');
  toggleCaroChat();
});
btnCloseChat.addEventListener('click', () => {
  toggleCaroChat(false);
});
chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const val = chatInput.value;
  if (!val.trim()) return;
  chatInput.value = '';
  sendCaroChat(val);
});
chatQuickBar.addEventListener('click', (e) => {
  const btn = e.target.closest('.cq-btn');
  if (!btn) return;
  sendCaroChat(btn.dataset.text || '');
});

playerNameInput.addEventListener('change', savePlayerName);
window.addEventListener('resize', resizeCanvas);
window.addEventListener('beforeunload', cleanupP2P);
window.addEventListener('keydown', (e) => {
  const tag = e.target && e.target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    if (e.code === 'Escape' && state.chatOpen) {
      e.preventDefault();
      toggleCaroChat(false);
    }
    return;
  }
  if (e.code === 'KeyM') { btnSound.click(); return; }
  if (playView.classList.contains('hidden')) return;

  if (e.code === 'Escape' && state.chatOpen) {
    e.preventDefault();
    toggleCaroChat(false);
    return;
  }
  if (e.code === 'KeyT') {
    e.preventDefault();
    toggleCaroChat();
    return;
  }
  if (e.code === 'KeyZ') {
    e.preventDefault();
    triggerUndo();
    return;
  }

  if (e.code === 'Equal' || e.code === 'NumpadAdd') {
    e.preventDefault();
    zoomAtScreen(1.2, state.viewW * 0.5, state.viewH * 0.5);
  } else if (e.code === 'Minus' || e.code === 'NumpadSubtract') {
    e.preventDefault();
    zoomAtScreen(1 / 1.2, state.viewW * 0.5, state.viewH * 0.5);
  } else if (e.code === 'Digit0' || e.code === 'Numpad0' || e.code === 'Space') {
    e.preventDefault();
    const target = state.lastMove || { r: BOARD_CENTER, c: BOARD_CENTER };
    focusCell(target.r, target.c, true, e.code !== 'Space');
  } else if (
    e.code === 'ArrowUp' || e.code === 'ArrowDown' ||
    e.code === 'ArrowLeft' || e.code === 'ArrowRight' ||
    e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD'
  ) {
    e.preventDefault();
    heldKeys.add(e.code);
  }
});
window.addEventListener('keyup', (e) => heldKeys.delete(e.code));
window.addEventListener('blur', () => heldKeys.clear());

// Boot & Auto-join if opened via shared ?room=1..5 link!
initPlayerName();
renderRoomsLobby();
syncSkinUI();
requestAnimationFrame(tickLoop);

const params = new URLSearchParams(window.location.search);
const autoRoom = parseInt(params.get('room') || '0', 10);
if (autoRoom >= 1 && autoRoom <= 5) {
  joinOnlineRoom(autoRoom);
}
