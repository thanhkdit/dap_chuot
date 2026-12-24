'use strict';

/* =======================================================================
   CỜ VÂY XÓM TRỌ — GAMEPLAY CONTROLLER, INPUT & 60FPS LOOP
   ======================================================================= */
function canLocalMoveNow() {
  if (state.gameOver || state.botThinking) return false;
  if (state.mode === 'p2p') return state.connected && state.turn === state.myRole;
  if (state.mode === 'bot') return state.turn === 'B';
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
    : 'PHÒNG CHAT CỜ VÂY (CỤC BỘ)';
  clearRoomChat(
    state.mode === 'p2p'
      ? `💬 Đã mở phòng chat Phòng ${state.roomNum}! Nhấn phím T để mở/đóng nhanh.`
      : '💬 Khung chat cục bộ (Vào 1 trong 5 Phòng Online để chat trực tiếp với đối thủ!).'
  );
  overlayResult.classList.add('hidden');
  overlayWait.classList.add('hidden');
  requestAnimationFrame(resizeBoardCanvas);
}

function backToLobby() {
  clearTimeout(state.botTimer);
  state.botThinking = false;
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

function resetMatchState() {
  clearTimeout(state.botTimer);
  state.botThinking = false;
  state.board = GoEngine.createBoard(state.boardSize);
  state.turn = 'B';
  state.gameOver = false;
  state.winner = null;
  state.endReason = null;
  state.finalScore = null;
  state.koIndex = -1;
  state.consecutivePasses = 0;
  state.capturedByBlack = 0;
  state.capturedByWhite = 0;
  state.moveCount = 0;
  state.lastMove = null;
  state.lastMoveTime = 0;
  state.history = [];
  state.hashHistory = new Set([GoEngine.boardHash(state.board)]);
  state.atariMap = new Uint8Array(state.boardSize * state.boardSize);
  state.showTerritory = false;
  state.hoverCell = null;
  state.bursts = [];
  state.particles = [];
  syncPlayersHUD();
}

function pushHistorySnapshot() {
  state.history.push({
    board: GoEngine.cloneBoard(state.board),
    turn: state.turn,
    koIndex: state.koIndex,
    consecutivePasses: state.consecutivePasses,
    capturedByBlack: state.capturedByBlack,
    capturedByWhite: state.capturedByWhite,
    moveCount: state.moveCount,
    lastMove: state.lastMove,
    addedHash: null
  });
}

function executeStoneMove(r, c, broadcast = true) {
  if (state.gameOver) return false;
  const side = state.turn;
  const res = GoEngine.tryPlay(state.board, state.boardSize, r, c, side, state.koIndex, state.hashHistory);

  if (!res.ok) {
    if (broadcast) {
      audio.playInvalid();
      if (res.reason === 'suicide') {
        showToast('🚫 Cấm tự sát! Nước đi đó không còn khí nào!');
      } else if (res.reason === 'ko') {
        showToast('🚫 Luật Cướp Cờ (Ko)! Không được ăn lại ngay vị trí cũ!');
      }
    }
    return false;
  }

  pushHistorySnapshot();
  state.history[state.history.length - 1].addedHash = res.hash;

  state.board = res.board;
  state.koIndex = res.nextKo;
  state.consecutivePasses = 0;
  state.hashHistory.add(res.hash);
  state.moveCount++;
  state.lastMove = { r, c, side, pass: false };
  state.lastMoveTime = performance.now();

  if (res.captured.length > 0) {
    if (side === 'B') state.capturedByBlack += res.captured.length;
    else state.capturedByWhite += res.captured.length;
    audio.playCapture(res.captured.length);
    const enemyVal = side === 'B' ? GoEngine.WHITE : GoEngine.BLACK;
    spawnStonePopParticles(res.captured, enemyVal);
    spawnGoFX(
      r, c,
      res.captured.length === 1 ? 'BỐC 1 QUÂN!' : `BỐC ${res.captured.length} QUÂN!`,
      '#ffe600',
      '#dc2626'
    );
  } else if (res.atariCount > 0) {
    audio.playAtari();
    spawnGoFX(r, c, 'ATARI!', '#fde047', '#dc2626');
  } else {
    audio.playPlace(side);
  }

  if (broadcast && state.mode === 'p2p' && state.conn && state.connected) {
    try { state.conn.send({ type: 'move', r, c }); } catch (e) {}
  }

  state.turn = GoEngine.oppSide(side);
  state.atariMap = GoEngine.findAtariStones(state.board, state.boardSize);
  syncPlayersHUD();

  if (state.mode === 'bot' && state.turn === 'W' && !state.gameOver) {
    scheduleBotTurn(false);
  }
  return true;
}

function executePassMove(broadcast = true) {
  if (state.gameOver) return;
  const side = state.turn;

  pushHistorySnapshot();
  state.koIndex = -1;
  state.consecutivePasses++;
  state.moveCount++;
  state.lastMove = { r: -1, c: -1, side, pass: true };
  audio.playPass();

  const label = side === 'B' ? 'Quân Đen' : 'Quân Trắng';
  showToast(`⏭️ ${label} bỏ lượt (${state.consecutivePasses}/2)`);
  appendRoomChat({ isSys: true, text: `⏭️ ${label} đã bỏ lượt.` });

  if (broadcast && state.mode === 'p2p' && state.conn && state.connected) {
    try { state.conn.send({ type: 'pass' }); } catch (e) {}
  }

  if (state.consecutivePasses >= 2) {
    finishByScoring();
    return;
  }

  state.turn = GoEngine.oppSide(side);
  syncPlayersHUD();

  if (state.mode === 'bot' && state.turn === 'W' && !state.gameOver) {
    scheduleBotTurn(true);
  }
}

function finishByScoring() {
  const bCfg = getBoardConfig(state.boardSize);
  const sc = GoEngine.scoreBoard(state.board, state.boardSize, bCfg.komi);
  state.gameOver = true;
  state.endReason = 'score';
  state.finalScore = sc;
  state.winner = sc.winner;
  state.territoryMap = sc.territoryMap;
  state.scores[sc.winner]++;
  syncPlayersHUD();
  showResultModal();
}

function handleResign(resigningSide, broadcast = true) {
  if (state.gameOver) return;
  state.gameOver = true;
  state.endReason = 'resign';
  state.winner = GoEngine.oppSide(resigningSide);
  state.scores[state.winner]++;

  if (broadcast && state.mode === 'p2p' && state.conn && state.connected) {
    try { state.conn.send({ type: 'resign' }); } catch (e) {}
  }

  appendRoomChat({
    isSys: true,
    text: `🏳️ ${resigningSide === 'B' ? 'Quân Đen' : 'Quân Trắng'} đã xin thua!`
  });
  syncPlayersHUD();
  showResultModal();
}

function scheduleBotTurn(oppPassed) {
  clearTimeout(state.botTimer);
  state.botThinking = true;
  syncPlayersHUD();

  state.botTimer = setTimeout(() => {
    if (state.mode !== 'bot' || state.gameOver || state.turn !== 'W') {
      state.botThinking = false;
      syncPlayersHUD();
      return;
    }
    const move = GoAI.chooseMove(
      state.board,
      state.boardSize,
      'W',
      state.koIndex,
      state.hashHistory,
      state.aiDiff,
      state.moveCount,
      oppPassed
    );
    state.botThinking = false;
    if (!move || move.pass) {
      executePassMove(false);
    } else {
      executeStoneMove(move.r, move.c, false);
    }
  }, 240);
}

function undoOnePly() {
  if (state.history.length === 0) return false;
  const rec = state.history.pop();
  if (rec.addedHash) state.hashHistory.delete(rec.addedHash);
  state.board = rec.board;
  state.turn = rec.turn;
  state.koIndex = rec.koIndex;
  state.consecutivePasses = rec.consecutivePasses;
  state.capturedByBlack = rec.capturedByBlack;
  state.capturedByWhite = rec.capturedByWhite;
  state.moveCount = rec.moveCount;
  state.lastMove = rec.lastMove;
  state.gameOver = false;
  state.winner = null;
  state.endReason = null;
  state.finalScore = null;
  state.atariMap = GoEngine.findAtariStones(state.board, state.boardSize);
  overlayResult.classList.add('hidden');
  return true;
}

function triggerUndo() {
  if (state.mode === 'p2p' || state.botThinking || state.history.length === 0) return;
  audio.unlock();
  if (state.mode === 'bot') {
    undoOnePly();
    if (state.turn === 'W' && state.history.length > 0) undoOnePly();
  } else {
    undoOnePly();
  }
  audio.playPlace('B');
  showToast('↩️ Đã đi lại nước vừa rồi!');
  syncPlayersHUD();
}

function showResultModal() {
  const w = state.winner;
  const isMyWin =
    (state.mode === 'p2p' && w === state.myRole) ||
    (state.mode === 'bot' && w === 'B') ||
    state.mode === 'local';

  if (state.endReason === 'resign') {
    scoreBreakdown.innerHTML = `
      <div class="sb-row"><span>Kết quả:</span><b>${w === 'B' ? '⚫ Quân Đen thắng (Đối thủ xin thua)' : '⚪ Quân Trắng thắng (Đối thủ xin thua)'}</b></div>
    `;
  } else if (state.finalScore) {
    const s = state.finalScore;
    scoreBreakdown.innerHTML = `
      <div class="sb-row"><span>⚫ Quân Đen:</span><b>${s.blackStones} quân + ${s.blackTerr} đất = ${s.blackTotal} điểm</b></div>
      <div class="sb-row"><span>⚪ Quân Trắng:</span><b>${s.whiteStones} quân + ${s.whiteTerr} đất + ${s.komi} Komi = ${s.whiteTotal.toFixed(1)} điểm</b></div>
      <div class="sb-row sb-win"><span>Cách biệt:</span><b>${w === 'B' ? '⚫ Đen' : '⚪ Trắng'} hơn ${s.margin.toFixed(1)} mục!</b></div>
    `;
  }

  if (isMyWin) {
    audio.playWin();
    resBanner.textContent = '🏆 CHIẾN THẮNG KỲ ĐẠO!';
    resBanner.style.background = 'linear-gradient(180deg, #22c55e, #15803d)';
    resTitle.textContent = state.mode === 'local'
      ? (w === 'B' ? 'QUÂN ĐEN CHIẾN THẮNG!' : 'QUÂN TRẮNG CHIẾN THẮNG!')
      : 'BẠN ĐÃ VÂY GỌN ĐỐI THỦ!';
    resSub.textContent = 'Bản đồ đất đã hiện trên bàn cờ — bấm Xem Bàn Cờ để ngắm địa bàn của bạn!';
  } else {
    audio.playLose();
    resBanner.textContent = '😂 THUA RỒI NHÉ!';
    resBanner.style.background = '#ff4757';
    resTitle.textContent = state.mode === 'bot' ? 'MÁY KỲ ĐẠO THẮNG!' : `${state.oppName} THẮNG!`;
    resSub.textContent = 'Đối thủ vây đất quá kín! Làm ván mới phục thù ngay nào!';
  }

  setTimeout(() => {
    if (state.gameOver) overlayResult.classList.remove('hidden');
  }, 450);
}

/* =======================================================================
   POINTER INTERACTION ON CANVAS
   ======================================================================= */
boardCanvas.addEventListener('pointermove', (e) => {
  const rect = boardCanvas.getBoundingClientRect();
  state.hoverCell = screenToGrid(e.clientX - rect.left, e.clientY - rect.top);
});

boardCanvas.addEventListener('pointerleave', () => {
  state.hoverCell = null;
});

boardCanvas.addEventListener('pointerdown', (e) => {
  audio.unlock();
  if (!canLocalMoveNow()) return;
  const rect = boardCanvas.getBoundingClientRect();
  const pt = screenToGrid(e.clientX - rect.left, e.clientY - rect.top);
  if (!pt) return;
  executeStoneMove(pt.r, pt.c, true);
});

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

if (sizePreviewRow) {
  sizePreviewRow.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-size]');
    if (!btn) return;
    audio.unlock();
    audio.playPlace('B');
    setBoardSize(parseInt(btn.dataset.size, 10));
  });
}

if (skinPreviewRow) {
  skinPreviewRow.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-skin]');
    if (!btn) return;
    audio.unlock();
    audio.playPlace('W');
    setSkin(btn.dataset.skin);
  });
}

if (diffGroup) {
  diffGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-diff]');
    if (!btn) return;
    audio.unlock();
    audio.playPlace('B');
    setAIDiff(btn.dataset.diff);
  });
}

document.getElementById('btnLocal2P').addEventListener('click', () => {
  savePlayerName();
  audio.unlock();
  audio.playJoin();
  cleanupP2P();
  state.mode = 'local';
  state.scores = { B: 0, W: 0 };
  enterPlayScreen(`2P • ${state.boardSize}×${state.boardSize}`, `👥 CỜ VÂY ${state.boardSize}×${state.boardSize} OFFLINE`);
  resetMatchState();
});

document.getElementById('btnVsBot').addEventListener('click', () => {
  savePlayerName();
  audio.unlock();
  audio.playJoin();
  cleanupP2P();
  state.mode = 'bot';
  state.scores = { B: 0, W: 0 };
  const lvl = AI_LEVELS[state.aiDiff] || AI_LEVELS.medium;
  enterPlayScreen(`ĐẤU MÁY • ${state.boardSize}×${state.boardSize}`, `🤖 AI ${lvl.label.toUpperCase()} • ${state.boardSize}×${state.boardSize}`);
  resetMatchState();
});

function triggerRematch() {
  resetMatchState();
  overlayResult.classList.add('hidden');
  audio.playJoin();
  if (state.mode === 'p2p' && state.conn && state.connected) {
    try { state.conn.send({ type: 'rematch', boardSize: state.boardSize }); } catch (e) {}
  }
}

btnPass.addEventListener('click', () => {
  audio.unlock();
  if (canLocalMoveNow()) executePassMove(true);
});

btnTerritory.addEventListener('click', () => {
  audio.unlock();
  audio.playPlace('W');
  state.showTerritory = !state.showTerritory;
  syncPlayersHUD();
  showToast(state.showTerritory ? '🗺️ Đang hiện ước lượng vùng đất!' : '🗺️ Đã tắt lớp xem đất!');
});

btnUndo.addEventListener('click', triggerUndo);

btnResign.addEventListener('click', () => {
  if (state.gameOver) return;
  audio.unlock();
  const side = state.mode === 'p2p' ? state.myRole : (state.mode === 'bot' ? 'B' : state.turn);
  handleResign(side, true);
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
    audio.playPlace('W');
    setSkin(btn.dataset.skin);
    const s = SKINS.find(x => x.id === state.skin);
    if (s) showToast(`🎨 Đã đổi giao diện: ${s.label}!`);
  });
}

if (stageSizeList) {
  stageSizeList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-size]');
    if (!btn) return;
    const newSize = parseInt(btn.dataset.size, 10);
    if (newSize === state.boardSize) return;
    if (state.mode === 'p2p' && state.connected && state.myRole !== 'B') {
      showToast('⚠️ Chỉ Chủ phòng (Quân Đen) mới đổi cỡ bàn trong phòng Online!');
      return;
    }
    audio.unlock();
    audio.playJoin();
    setBoardSize(newSize);
    resetMatchState();
    resizeBoardCanvas();
    overlayResult.classList.add('hidden');
    if (state.mode === 'p2p') {
      const roomObj = DEFAULT_ROOMS.find(r => r.id === state.roomNum) || DEFAULT_ROOMS[0];
      modeBadgeLbl.textContent = `${roomObj.icon} PHÒNG ${state.roomNum} • ${newSize}×${newSize} P2P`;
      if (state.conn && state.connected) {
        try { state.conn.send({ type: 'rematch', boardSize: newSize }); } catch (err) {}
      }
    } else if (state.mode === 'bot') {
      const lvl = AI_LEVELS[state.aiDiff] || AI_LEVELS.medium;
      roomPill.textContent = `ĐẤU MÁY • ${newSize}×${newSize}`;
      modeBadgeLbl.textContent = `🤖 AI ${lvl.label.toUpperCase()} • ${newSize}×${newSize}`;
    } else {
      roomPill.textContent = `2P • ${newSize}×${newSize}`;
      modeBadgeLbl.textContent = `👥 CỜ VÂY ${newSize}×${newSize} OFFLINE`;
    }
    showToast(`📐 Đã đổi sang bàn chuẩn ${newSize}×${newSize}!`);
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
    sender: `${state.myName} (${state.myRole === 'B' ? 'Đen' : 'Trắng'})`,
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
  audio.playPlace('B');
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

  if (e.code === 'Escape' && state.chatOpen) {
    e.preventDefault();
    toggleRoomChat(false);
    return;
  }
  if (e.code === 'KeyT') { e.preventDefault(); toggleRoomChat(); return; }
  if (e.code === 'KeyP') { e.preventDefault(); if (canLocalMoveNow()) executePassMove(true); return; }
  if (e.code === 'KeyG') { e.preventDefault(); btnTerritory.click(); return; }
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
    renderGoBoard(now, dt);
  } catch (err) {
    console.error(err);
  }
}

// Boot & Auto-join if opened via shared ?room=1..5 link
initPrefs();
renderRoomsLobby();
syncSizeUI();
syncSkinUI();
syncDiffUI();
requestAnimationFrame(tickLoop);

const urlParams = new URLSearchParams(window.location.search);
const autoRoom = parseInt(urlParams.get('room') || '0', 10);
if (autoRoom >= 1 && autoRoom <= 5) {
  joinOnlineRoom(autoRoom);
}
