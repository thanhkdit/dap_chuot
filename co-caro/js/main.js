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
