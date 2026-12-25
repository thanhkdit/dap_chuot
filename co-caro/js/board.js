'use strict';

/* =======================================================================
   6. 60x60 CANVAS RENDERER, PAN/ZOOM CAMERA & GAME LOGIC (5-IN-A-ROW)
   ======================================================================= */
function resizeCanvas() {
  if (playView.classList.contains('hidden')) return;
  const rect = boardStage.getBoundingClientRect();
  const w = Math.max(200, Math.floor(rect.width));
  const h = Math.max(200, Math.floor(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  state.viewW = w;
  state.viewH = h;
  state.dpr = dpr;
  if (caroCanvas.width !== Math.floor(w * dpr) || caroCanvas.height !== Math.floor(h * dpr)) {
    caroCanvas.width = Math.floor(w * dpr);
    caroCanvas.height = Math.floor(h * dpr);
  }
  clampCamera();
}

function clampCamera() {
  const margin = BASE_CELL * 2;
  state.camX = Math.max(-margin, Math.min(WORLD_SIZE + margin, state.camX));
  state.camY = Math.max(-margin, Math.min(WORLD_SIZE + margin, state.camY));
  state.targetCamX = Math.max(-margin, Math.min(WORLD_SIZE + margin, state.targetCamX));
  state.targetCamY = Math.max(-margin, Math.min(WORLD_SIZE + margin, state.targetCamY));
  state.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, state.zoom));
  state.targetZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, state.targetZoom));
}

function updateZoomUI() {
  const pct = Math.round(state.zoom * 100);
  const text = pct + '%';
  if (zoomPctEl.textContent !== text) zoomPctEl.textContent = text;
}

function screenToWorld(sx, sy) {
  return {
    wx: state.camX + (sx - state.viewW * 0.5) / state.zoom,
    wy: state.camY + (sy - state.viewH * 0.5) / state.zoom
  };
}

function worldToScreen(wx, wy) {
  return {
    sx: (wx - state.camX) * state.zoom + state.viewW * 0.5,
    sy: (wy - state.camY) * state.zoom + state.viewH * 0.5
  };
}

function screenToCell(sx, sy) {
  const { wx, wy } = screenToWorld(sx, sy);
  const c = Math.floor(wx / BASE_CELL);
  const r = Math.floor(wy / BASE_CELL);
  if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) return null;
  return { r, c };
}

function zoomAtScreen(factor, sx, sy) {
  state.camSmooth = false;
  const before = screenToWorld(sx, sy);
  state.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, state.zoom * factor));
  state.targetZoom = state.zoom;
  // Keep exact world point under (sx, sy) anchored while zooming
  state.camX = before.wx - (sx - state.viewW * 0.5) / state.zoom;
  state.camY = before.wy - (sy - state.viewH * 0.5) / state.zoom;
  state.targetCamX = state.camX;
  state.targetCamY = state.camY;
  clampCamera();
  updateZoomUI();
}

function focusCell(r, c, smooth = true, resetZoom = false) {
  const wx = (c + 0.5) * BASE_CELL;
  const wy = (r + 0.5) * BASE_CELL;
  if (smooth) {
    state.targetCamX = wx;
    state.targetCamY = wy;
    if (resetZoom) state.targetZoom = 1.0;
    state.camSmooth = true;
  } else {
    state.camX = wx;
    state.camY = wy;
    state.targetCamX = wx;
    state.targetCamY = wy;
    if (resetZoom) {
      state.zoom = 1.0;
      state.targetZoom = 1.0;
    }
    state.camSmooth = false;
  }
  clampCamera();
  updateZoomUI();
}

function ensureCellVisible(r, c) {
  const wx = (c + 0.5) * BASE_CELL;
  const wy = (r + 0.5) * BASE_CELL;
  const { sx, sy } = worldToScreen(wx, wy);
  const padX = Math.min(90, state.viewW * 0.18);
  const padY = Math.min(90, state.viewH * 0.18);
  if (sx < padX || sx > state.viewW - padX || sy < padY || sy > state.viewH - padY) {
    focusCell(r, c, true, false);
  }
}

function canLocalUserPlaceNow() {
  if (state.gameOver || state.undoPending) return false;
  if (state.mode === 'p2p') return state.connected && state.turn === state.myRole;
  if (state.mode === 'bot') return state.turn === 'X' && !state.botThinking;
  if (state.mode === 'local') return true;
  return false;
}

function updateCoordPill() {
  let text = 'Bàn 60×60 • Tâm (31, 31)';
  if (state.hoverCell) {
    text = `Ô (${state.hoverCell.r + 1}, ${state.hoverCell.c + 1}) • Bàn 60×60`;
  } else if (state.lastMove) {
    text = `Nước mới: (${state.lastMove.r + 1}, ${state.lastMove.c + 1}) • ${state.moveCount} quân`;
  }
  if (coordPill.textContent !== text) coordPill.textContent = text;
}

function renderBoard(now) {
  const w = state.viewW;
  const h = state.viewH;
  const dpr = state.dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // 1. Warm wooden desk backdrop outside the 60x60 notebook sheet
  ctx.fillStyle = '#9a4a12';
  ctx.fillRect(0, 0, w, h);

  const zoom = state.zoom;
  const cellPx = BASE_CELL * zoom;
  const originX = w * 0.5 - state.camX * zoom;
  const originY = h * 0.5 - state.camY * zoom;
  const boardPx = WORLD_SIZE * zoom;

  // Soft desk shadow under notebook paper
  ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.fillRect(originX + 8, originY + 8, boardPx, boardPx);

  // 2. Notebook paper sheet background (clipped to viewport intersection)
  const visLeft = Math.max(0, originX);
  const visTop = Math.max(0, originY);
  const visRight = Math.min(w, originX + boardPx);
  const visBottom = Math.min(h, originY + boardPx);

  if (visRight > visLeft && visBottom > visTop) {
    ctx.fillStyle = '#fffef5';
    ctx.fillRect(visLeft, visTop, visRight - visLeft, visBottom - visTop);
  }

  // Compute visible cell range (Viewport Culling for constant 60FPS!)
  const minC = Math.max(0, Math.floor((0 - originX) / cellPx));
  const maxC = Math.min(BOARD_SIZE - 1, Math.ceil((w - originX) / cellPx));
  const minR = Math.max(0, Math.floor((0 - originY) / cellPx));
  const maxR = Math.min(BOARD_SIZE - 1, Math.ceil((h - originY) / cellPx));

  // 3. Highlight cells: Hover, Last Move, Winning 5-in-a-row
  if (state.hoverCell && !isDragging && canLocalUserPlaceNow()) {
    const { r, c } = state.hoverCell;
    if (r >= minR && r <= maxR && c >= minC && c <= maxC && state.board[r][c] === '') {
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(originX + c * cellPx, originY + r * cellPx, cellPx, cellPx);
    }
  }

  if (state.lastMove) {
    const { r, c } = state.lastMove;
    if (r >= minR && r <= maxR && c >= minC && c <= maxC) {
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.006);
      ctx.fillStyle = `rgba(254, 240, 138, ${0.55 + pulse * 0.3})`;
      ctx.fillRect(originX + c * cellPx, originY + r * cellPx, cellPx, cellPx);
    }
  }

  if (state.winLine.length > 0) {
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.009);
    ctx.fillStyle = `rgba(134, 239, 172, ${0.62 + pulse * 0.32})`;
    for (let i = 0; i < state.winLine.length; i++) {
      const [wr, wc] = state.winLine[i];
      if (wr >= minR && wr <= maxR && wc >= minC && wc <= maxC) {
        ctx.fillRect(originX + wc * cellPx, originY + wr * cellPx, cellPx, cellPx);
      }
    }
  }

  // 4. Classic blue school notebook grid lines (minor + every 5 cells major)
  const lineTop = Math.max(originY, 0);
  const lineBot = Math.min(originY + boardPx, h);
  const lineLeft = Math.max(originX, 0);
  const lineRight = Math.min(originX + boardPx, w);

  if (lineRight > lineLeft && lineBot > lineTop) {
    // Minor lines
    ctx.strokeStyle = '#bfdbfe';
    ctx.lineWidth = Math.max(1, 1.2 * zoom);
    ctx.beginPath();
    for (let c = minC; c <= maxC + 1; c++) {
      if (c % 5 === 0) continue;
      const x = originX + c * cellPx;
      ctx.moveTo(x, lineTop);
      ctx.lineTo(x, lineBot);
    }
    for (let r = minR; r <= maxR + 1; r++) {
      if (r % 5 === 0) continue;
      const y = originY + r * cellPx;
      ctx.moveTo(lineLeft, y);
      ctx.lineTo(lineRight, y);
    }
    ctx.stroke();

    // Major 5x5 grid lines (makes counting 5-in-a-row on 60x60 effortless!)
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = Math.max(1.2, 1.8 * zoom);
    ctx.beginPath();
    for (let c = Math.floor(minC / 5) * 5; c <= maxC + 1; c += 5) {
      if (c < 0 || c > BOARD_SIZE) continue;
      const x = originX + c * cellPx;
      ctx.moveTo(x, lineTop);
      ctx.lineTo(x, lineBot);
    }
    for (let r = Math.floor(minR / 5) * 5; r <= maxR + 1; r += 5) {
      if (r < 0 || r > BOARD_SIZE) continue;
      const y = originY + r * cellPx;
      ctx.moveTo(lineLeft, y);
      ctx.lineTo(lineRight, y);
    }
    ctx.stroke();

    // Classic red vertical notebook margin line at column 2
    const marginX = originX + 2 * cellPx;
    if (marginX >= 0 && marginX <= w) {
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.72)';
      ctx.lineWidth = Math.max(1.5, 2.2 * zoom);
      ctx.beginPath();
      ctx.moveTo(marginX, lineTop);
      ctx.lineTo(marginX, lineBot);
      ctx.stroke();
    }
  }

  // Center dot at (BOARD_CENTER, BOARD_CENTER) so players find center easily
  if (BOARD_CENTER >= minR && BOARD_CENTER <= maxR && BOARD_CENTER >= minC && BOARD_CENTER <= maxC) {
    const cx = originX + (BOARD_CENTER + 0.5) * cellPx;
    const cy = originY + (BOARD_CENTER + 0.5) * cellPx;
    ctx.fillStyle = 'rgba(245, 158, 11, 0.45)';
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(3, cellPx * 0.14), 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle row/col index numbers along the outer top/left margin when zoomed in
  if (cellPx >= 18) {
    ctx.fillStyle = 'rgba(71, 85, 105, 0.6)';
    ctx.font = `800 ${Math.max(9, Math.min(12, Math.floor(cellPx * 0.28)))}px "Baloo 2", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (originY >= -20 && originY <= h) {
      const labelY = originY + cellPx * 0.22;
      for (let c = minC; c <= maxC; c++) {
        if (c % 5 === 0 || cellPx >= 28) {
          ctx.fillText(String(c + 1), originX + (c + 0.5) * cellPx, labelY);
        }
      }
    }
    if (originX >= -20 && originX <= w) {
      ctx.textAlign = 'left';
      const labelX = originX + 3;
      for (let r = minR; r <= maxR; r++) {
        if (r === 0) continue;
        if (r % 5 === 0 || cellPx >= 28) {
          ctx.fillText(String(r + 1), labelX, originY + (r + 0.5) * cellPx);
        }
      }
    }
  }

  // 5. Ghost hover piece preview
  if (state.hoverCell && !isDragging && canLocalUserPlaceNow()) {
    const { r, c } = state.hoverCell;
    if (r >= minR && r <= maxR && c >= minC && c <= maxC && state.board[r][c] === '') {
      const previewSide = state.mode === 'p2p' ? state.myRole : state.turn;
      drawPiece(ctx, previewSide, originX + (c + 0.5) * cellPx, originY + (r + 0.5) * cellPx, cellPx * 0.44, 0.34);
    }
  }

  // 6. Placed stones inside visible viewport only
  const popElapsed = now - state.lastMoveTime;
  const pieceRad = cellPx * 0.44;
  for (let r = minR; r <= maxR; r++) {
    const row = state.board[r];
    if (!row) continue;
    const cy = originY + (r + 0.5) * cellPx;
    for (let c = minC; c <= maxC; c++) {
      const side = row[c];
      if (!side) continue;
      const cx = originX + (c + 0.5) * cellPx;
      let rad = pieceRad;
      if (state.lastMove && state.lastMove.r === r && state.lastMove.c === c && popElapsed < 180) {
        const t = popElapsed / 180;
        rad = pieceRad * (0.55 + 0.45 * Math.sin(t * Math.PI * 0.72) / Math.sin(Math.PI * 0.72));
      }
      drawPiece(ctx, side, cx, cy, rad, 1);
    }
  }

  // 7. Pulsing amber frame around last move
  if (state.lastMove) {
    const { r, c } = state.lastMove;
    if (r >= minR && r <= maxR && c >= minC && c <= maxC) {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = Math.max(2, 2.6 * zoom);
      ctx.strokeRect(
        originX + c * cellPx + 1.5,
        originY + r * cellPx + 1.5,
        cellPx - 3,
        cellPx - 3
      );
    }
  }

  // 8. Golden strike-through line across winning 5-in-a-row
  if (state.winLine.length >= 5) {
    const first = state.winLine[0];
    const last = state.winLine[state.winLine.length - 1];
    const x1 = originX + (first[1] + 0.5) * cellPx;
    const y1 = originY + (first[0] + 0.5) * cellPx;
    const x2 = originX + (last[1] + 0.5) * cellPx;
    const y2 = originY + (last[0] + 0.5) * cellPx;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = Math.max(6, cellPx * 0.28);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = Math.max(3.5, cellPx * 0.16);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.restore();
  }

  // 9. Thick cartoon outer border around the 60x60 notebook sheet
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = Math.max(3, 4 * zoom);
  ctx.strokeRect(originX, originY, boardPx, boardPx);
}

// Safe 60FPS animation loop (clamped dt <= 0.05s, keyboard pan + smooth glide)
const heldKeys = new Set();
let lastFrameTime = performance.now();

function tickLoop(now) {
  requestAnimationFrame(tickLoop);
  try {
    const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
    lastFrameTime = now;
    if (playView.classList.contains('hidden')) return;

    // Keyboard arrow / WASD panning
    if (heldKeys.size > 0 && document.activeElement !== playerNameInput && document.activeElement !== chatInput) {
      const panSpd = (540 / state.zoom) * dt;
      let dx = 0, dy = 0;
      if (heldKeys.has('ArrowLeft') || heldKeys.has('KeyA')) dx -= panSpd;
      if (heldKeys.has('ArrowRight') || heldKeys.has('KeyD')) dx += panSpd;
      if (heldKeys.has('ArrowUp') || heldKeys.has('KeyW')) dy -= panSpd;
      if (heldKeys.has('ArrowDown') || heldKeys.has('KeyS')) dy += panSpd;
      if (dx !== 0 || dy !== 0) {
        state.camSmooth = false;
        state.camX += dx;
        state.camY += dy;
        state.targetCamX = state.camX;
        state.targetCamY = state.camY;
        clampCamera();
      }
    }

    // Smooth camera glide when focusing last move / center
    if (state.camSmooth) {
      const k = 1 - Math.exp(-10 * dt);
      state.camX += (state.targetCamX - state.camX) * k;
      state.camY += (state.targetCamY - state.camY) * k;
      state.zoom += (state.targetZoom - state.zoom) * k;
      if (
        Math.abs(state.targetCamX - state.camX) < 0.5 &&
        Math.abs(state.targetCamY - state.camY) < 0.5 &&
        Math.abs(state.targetZoom - state.zoom) < 0.005
      ) {
        state.camX = state.targetCamX;
        state.camY = state.targetCamY;
        state.zoom = state.targetZoom;
        state.camSmooth = false;
      }
      clampCamera();
      updateZoomUI();
    }

    renderBoard(now);
  } catch (err) {
    // Keep rAF alive on unexpected transient errors
  }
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
  toggleCaroChat(false);
  const isGeminiBot = state.mode === 'bot' && state.botTier === 'gemini';
  chatTitle.textContent = state.mode === 'p2p'
    ? `PHÒNG CHAT • PHÒNG ${state.roomNum}`
    : isGeminiBot
      ? 'PHÒNG ĐẤU • KỲ THỦ GEMINI'
      : 'PHÒNG CHAT CARO (CỤC BỘ)';
  clearCaroChat(
    state.mode === 'p2p'
      ? `💬 Đã mở phòng chat Phòng ${state.roomNum}! Nhấn phím T để mở/đóng nhanh.`
      : isGeminiBot
        ? '👑 Kỳ Thủ Gemini đã sẵn sàng! Mọi bình luận nước cờ của Kỳ Thủ sẽ hiện ở đây.'
        : '💬 Khung chat ghi chú cục bộ (Vào Phòng Online để chat trực tiếp với đối thủ!).'
  );
  overlayResult.classList.add('hidden');
  overlayWait.classList.add('hidden');
  if (overlayUndo) overlayUndo.classList.add('hidden');
  requestAnimationFrame(() => {
    resizeCanvas();
    focusCell(BOARD_CENTER, BOARD_CENTER, false, true);
  });
}

function backToLobby() {
  if (typeof cancelPendingBotMove === 'function') cancelPendingBotMove();
  state.undoPending = null;
  if (overlayUndo) overlayUndo.classList.add('hidden');
  cleanupP2P();
  state.mode = 'lobby';
  state.roomNum = null;
  playView.classList.add('hidden');
  lobbyView.classList.remove('hidden');
  roomPill.textContent = 'SẢNH 5 PHÒNG';
  toggleCaroChat(false);
  btnChat.style.display = 'none';
  btnBackLobby.style.display = 'none';
  btnCopyInvite.style.display = 'none';
  overlayWait.classList.add('hidden');
  overlayResult.classList.add('hidden');
  // Clear ?room query string cleanly
  if (window.history && window.history.replaceState) {
    window.history.replaceState({}, '', window.location.pathname);
  }
}

function resetBoardState(starter = 'X') {
  if (typeof cancelPendingBotMove === 'function') cancelPendingBotMove();
  state.undoPending = null;
  if (overlayUndo) overlayUndo.classList.add('hidden');
  state.board = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(''));
  state.occupied = [];
  state.history = [];
  state.turn = starter;
  state.gameOver = false;
  state.winner = null;
  state.winLine = [];
  state.winSet.clear();
  state.lastMove = null;
  state.lastMoveTime = 0;
  state.hoverCell = null;
  state.moveCount = 0;

  focusCell(BOARD_CENTER, BOARD_CENTER, false, true);
  btnCenterBoard.textContent = '📍 Về tâm';
  updateCoordPill();
  syncPlayersHUD();
}

function syncSkinUI() {
  const isComedy = state.skin === 'comedy';
  badgeX.textContent = isComedy ? '🩴' : 'X';
  badgeO.textContent = isComedy ? '💩' : 'O';
  if (lobbySkinRow) {
    lobbySkinRow.querySelectorAll('.skin-pill').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.skin === state.skin);
    });
  }
  if (stageSkinBar) {
    stageSkinBar.querySelectorAll('.ssb-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.skin === state.skin);
    });
  }
}

function syncPlayersHUD() {
  if (state.mode === 'p2p') {
    nameX.textContent = state.myRole === 'X' ? `${state.myName} (Bạn)` : state.oppName;
    nameO.textContent = state.myRole === 'O' ? `${state.myName} (Bạn)` : state.oppName;
  } else if (state.mode === 'bot') {
    nameX.textContent = `${state.myName} (Bạn)`;
    nameO.textContent = state.botTier === 'gemini' ? '👑 Kỳ Thủ Gemini' : '🤖 Máy Xóm Trọ';
  } else {
    nameX.textContent = 'Người chơi 1';
    nameO.textContent = 'Người chơi 2';
  }

  scoreX.textContent = state.scores.X;
  scoreO.textContent = state.scores.O;

  cardX.classList.toggle('active-turn', !state.gameOver && state.turn === 'X');
  cardO.classList.toggle('active-turn', !state.gameOver && state.turn === 'O');

  if (btnUndo) {
    const isWaitingOut = Boolean(state.undoPending && state.undoPending.dir === 'out');
    const isIncoming = Boolean(state.undoPending && state.undoPending.dir !== 'out');
    const noMoves = state.history.length === 0;
    const p2pNotReady = state.mode === 'p2p' && !state.connected;
    btnUndo.disabled = state.gameOver || noMoves || state.botThinking || p2pNotReady || isIncoming;
    btnUndo.classList.toggle('pending', isWaitingOut);
    if (btnUndoTxt) btnUndoTxt.textContent = isWaitingOut ? 'Hủy xin' : 'Đi lại';
    btnUndo.title = isWaitingOut
      ? 'Bấm để hủy yêu cầu xin đi lại'
      : 'Xin đi lại nước vừa rồi (Z)';
  }

  turnStatus.classList.remove('my-turn', 'waiting');
  if (state.gameOver) {
    turnStatus.textContent = state.winner ? `🏆 QUÂN ${state.winner} THẮNG!` : '🤝 HÒA CỜ!';
    return;
  }

  if (state.mode === 'p2p') {
    if (!state.connected) {
      turnStatus.textContent = 'ĐANG CHỜ ĐỐI THỦ...';
      turnStatus.classList.add('waiting');
    } else if (state.turn === state.myRole) {
      turnStatus.textContent = '⚡ LƯỢT CỦA BẠN!';
      turnStatus.classList.add('my-turn');
    } else {
      turnStatus.textContent = '⏳ ĐỐI THỦ ĐANG NGHĨ...';
      turnStatus.classList.add('waiting');
    }
  } else if (state.mode === 'bot') {
    if (state.turn === 'X') {
      turnStatus.textContent = '⚡ LƯỢT CỦA BẠN!';
      turnStatus.classList.add('my-turn');
    } else {
      turnStatus.textContent = state.botTier === 'gemini'
        ? '🧠 KỲ THỦ ĐANG TÍNH...'
        : '🤖 MÁY ĐANG NGHĨ...';
      turnStatus.classList.add('waiting');
    }
  } else {
    turnStatus.textContent = state.turn === 'X' ? 'LƯỢT NGƯỜI 1 (X)' : 'LƯỢT NGƯỜI 2 (O)';
    turnStatus.classList.add('my-turn');
  }
}

function inBounds(r, c) {
  return r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE;
}

// Luật Caro Việt Nam: đủ >= 5 quân liên tiếp và KHÔNG bị đối thủ chặn cả 2 đầu
function checkWin(r, c, side) {
  const opp = side === 'X' ? 'O' : 'X';
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  let blockedFive = false;

  for (const [dr, dc] of dirs) {
    const line = [[r, c]];
    let step = 1;
    while (true) {
      const nr = r + dr * step, nc = c + dc * step;
      if (!inBounds(nr, nc) || state.board[nr][nc] !== side) break;
      line.push([nr, nc]);
      step++;
    }
    const endFR = r + dr * step, endFC = c + dc * step;

    step = 1;
    while (true) {
      const nr = r - dr * step, nc = c - dc * step;
      if (!inBounds(nr, nc) || state.board[nr][nc] !== side) break;
      line.unshift([nr, nc]);
      step++;
    }
    const endBR = r - dr * step, endBC = c - dc * step;

    if (line.length >= 5) {
      const blockedFwd = inBounds(endFR, endFC) && state.board[endFR][endFC] === opp;
      const blockedBwd = inBounds(endBR, endBC) && state.board[endBR][endBC] === opp;
      if (blockedFwd && blockedBwd) {
        blockedFive = true;
      } else {
        return { winLine: line, blockedFive: false };
      }
    }
  }
  return { winLine: null, blockedFive };
}

function applyMove(r, c, side, broadcast = true) {
  if (state.gameOver) return;
  if (!inBounds(r, c)) return;
  if (state.board[r][c] !== '') return;

  // Nếu có yêu cầu đi lại chưa duyệt mà đã có nước mới -> tự đóng
  if (state.undoPending) {
    state.undoPending = null;
    if (overlayUndo) overlayUndo.classList.add('hidden');
  }

  state.history.push({
    r, c, side,
    prevLastMove: state.lastMove,
    prevTurn: state.turn
  });

  state.board[r][c] = side;
  state.occupied.push({ r, c });
  state.moveCount++;
  state.lastMove = { r, c };
  state.lastMoveTime = performance.now();
  btnCenterBoard.textContent = '📍 Nước mới';
  updateCoordPill();
  audio.playPlace(side);

  // Smoothly pan camera if opponent / bot placed a stone off-screen
  if (!broadcast || (state.mode === 'bot' && side === 'O')) {
    ensureCellVisible(r, c);
  }

  if (broadcast && state.mode === 'p2p' && state.conn && state.connected) {
    state.conn.send({ type: 'move', r, c, side });
  }

  const result = checkWin(r, c, side);
  if (result.winLine) {
    state.gameOver = true;
    state.winner = side;
    state.winLine = result.winLine;
    state.winSet = new Set(result.winLine.map(([wr, wc]) => wr * BOARD_SIZE + wc));
    state.scores[side]++;
    ensureCellVisible(r, c);
    syncPlayersHUD();
    showResultModal(side);
    return;
  }

  if (result.blockedFive) {
    showToast('🛡️ 5 ô bị chặn 2 đầu — Chưa tính thắng!');
  }

  if (state.moveCount >= BOARD_SIZE * BOARD_SIZE) {
    state.gameOver = true;
    state.winner = null;
    syncPlayersHUD();
    showResultModal(null);
    return;
  }

  state.turn = side === 'X' ? 'O' : 'X';
  syncPlayersHUD();

  if (state.mode === 'bot' && state.turn === 'O' && !state.gameOver) {
    if (typeof scheduleBotMove === 'function') scheduleBotMove(state.botTier === 'gemini' ? 160 : 240);
    else setTimeout(runBotMove, 240);
  }
}

function showResultModal(winner) {
  const isMyWin =
    (state.mode === 'p2p' && winner === state.myRole) ||
    (state.mode === 'bot' && winner === 'X') ||
    state.mode === 'local';

  if (!winner) {
    resBanner.textContent = '🤝 HÒA CỜ!';
    resBanner.style.background = '#f59e0b';
    resTitle.textContent = 'BẤT PHÂN THẮNG BẠI!';
    resSub.textContent = 'Kín cả bàn cờ 60×60 rồi mà chưa ai chịu thua! Đỉnh thực sự!';
    audio.playJoin();
  } else if (isMyWin) {
    audio.playWin();
    resBanner.textContent = '🏆 CHIẾN THẮNG RỰC RỠ!';
    resBanner.style.background = 'linear-gradient(180deg, #22c55e, #15803d)';
    resTitle.textContent = state.mode === 'local'
      ? `QUÂN ${winner} THẮNG 5 Ô!`
      : 'BẠN ĐÃ HẠ GỤC ĐỐI THỦ!';
    resSub.textContent = 'Đường cờ 5 ô liên tiếp quá khét! Làm thêm ván nữa xem ai mới là trùm xóm trọ!';
  } else {
    audio.playLose();
    resBanner.textContent = '😂 THUA RỒI NHÉ!';
    resBanner.style.background = '#ff4757';
    resTitle.textContent = state.mode === 'bot'
      ? (state.botTier === 'gemini' ? '👑 KỲ THỦ GEMINI THẮNG!' : 'MÁY XÓM TRỌ THẮNG!')
      : `${state.oppName} THẮNG!`;
    resSub.textContent = 'Chậm một nhịp là ăn đủ 5 ô ngay! Bấm Đấu Ván Mới phục thù nào!';
  }

  setTimeout(() => {
    if (state.gameOver) overlayResult.classList.remove('hidden');
  }, 520);
}
