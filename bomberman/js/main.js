'use strict';

/* =======================================================================
   13. INPUT LISTENERS (EVENT.CODE FOR VIETNAMESE IME COMPATIBILITY)
   ======================================================================= */
const CODE_TO_DIR = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right'
};

function triggerBombAction() {
  if (state.phase !== 'playing') return;
  if (isVsMode()) {
    if (state.gameMode === 'online' && !net.isHost) {
      sendGuestInput(true);
    } else {
      placeVsBomb(vs.bombers[vs.myTeam]);
    }
    return;
  }
  placeBomb();
}

window.addEventListener('keydown', (e) => {
  const dir = CODE_TO_DIR[e.code];
  if (dir) {
    e.preventDefault();
    state.keys[dir] = true;
    if (state.gameMode === 'online' && !net.isHost) sendGuestInput(false);
    return;
  }
  if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyZ' || e.code === 'KeyJ') {
    e.preventDefault();
    if (e.repeat) return;
    if (state.phase === 'playing') triggerBombAction();
    else if (state.phase === 'menu' && !panelSolo.classList.contains('hidden')) startGame(true);
    else if (state.phase === 'stageclear') { state.stage++; startGame(false); }
    return;
  }
  if (e.code === 'KeyP' || e.code === 'Escape') {
    e.preventDefault();
    togglePause();
  } else if (e.code === 'KeyR' && state.phase === 'playing' && state.gameMode !== 'online') {
    e.preventDefault();
    if (state.gameMode === 'bot_vs') startBotVsMatch();
    else startGame(true);
  }
});

window.addEventListener('keyup', (e) => {
  const dir = CODE_TO_DIR[e.code];
  if (dir) {
    state.keys[dir] = false;
    if (state.gameMode === 'online' && !net.isHost) sendGuestInput(false);
  }
});

window.addEventListener('blur', () => {
  state.keys.up = state.keys.down = state.keys.left = state.keys.right = false;
  if (state.gameMode === 'online' && !net.isHost) sendGuestInput(false);
});

// Touch D-Pad & Bomb button bindings
document.querySelectorAll('.pad-btn').forEach(btn => {
  const dir = btn.dataset.dir;
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    state.keys[dir] = true;
    if (state.gameMode === 'online' && !net.isHost) sendGuestInput(false);
  });
  const release = () => {
    state.keys[dir] = false;
    if (state.gameMode === 'online' && !net.isHost) sendGuestInput(false);
  };
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointerleave', release);
  btn.addEventListener('pointercancel', release);
});

document.getElementById('btnTouchBomb').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  triggerBombAction();
});

// UI buttons (Solo & Online)
tabSolo.addEventListener('click', () => { audio.playUI(); switchStartTab('solo'); });
tabOnline.addEventListener('click', () => { audio.playUI(); switchStartTab('online'); });

onlineRoomBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const rNum = parseInt(btn.dataset.room, 10) || 1;
    joinOnlineRoom(rNum);
  });
});

btnStartBotVs.addEventListener('click', startBotVsMatch);

btnCopyInvite.addEventListener('click', () => {
  audio.playUI();
  const url = new URL(window.location.href);
  url.searchParams.set('room', String(vs.roomNum));
  const inviteStr = url.toString();
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(inviteStr).then(() => {
      copyToast.textContent = '✅ Đã copy link mời! Gửi ngay cho bạn bè!';
    }).catch(() => {
      copyToast.textContent = inviteStr;
    });
  } else {
    copyToast.textContent = inviteStr;
  }
});

btnWaitCancel.addEventListener('click', () => openMenu(true));

btnVsNextRound.addEventListener('click', () => {
  if (state.phase === 'vs_round_end' && (state.gameMode === 'bot_vs' || net.isHost)) {
    audio.playUI();
    buildVsRound(vs.round + 1);
  }
});

btnVsRematch.addEventListener('click', () => {
  audio.playUI();
  if (state.gameMode === 'bot_vs') {
    startBotVsMatch();
  } else if (state.gameMode === 'online') {
    if (net.isHost) startOnlineMatchAsHost();
    else if (net.conn && net.connected) {
      try { net.conn.send({ type: 'req_rematch' }); } catch (e) {}
      vsEndSub.textContent = 'Đã gửi lời mời đấu lại 5 ván mới cho Chủ Phòng...';
    }
  }
});

btnVsBackMenu.addEventListener('click', () => openMenu(true));

diffButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    audio.playUI();
    state.difficulty = btn.dataset.diff;
    syncDifficultyUI();
  });
});

btnStart.addEventListener('click', () => startGame(true));
btnReplay.addEventListener('click', () => startGame(true));
btnRestart.addEventListener('click', () => {
  if (state.gameMode === 'online') openMenu(true);
  else if (state.gameMode === 'bot_vs') startBotVsMatch();
  else startGame(true);
});
btnNextStage.addEventListener('click', () => {
  state.stage++;
  startGame(false);
});
btnPause.addEventListener('click', togglePause);
btnResume.addEventListener('click', togglePause);
btnPauseMenu.addEventListener('click', () => openMenu(false));

btnSound.addEventListener('click', () => {
  const on = audio.toggle();
  soundIcon.textContent = on ? '🔊' : '🔇';
  soundLabel.textContent = on ? 'Âm' : 'Tắt';
  btnSound.classList.toggle('muted', !on);
});

/* =======================================================================
   14. MAIN 60FPS ANIMATION LOOP (ANTI-FREEZE)
   ======================================================================= */
let lastTs = 0;
function gameLoop(ts) {
  requestAnimationFrame(gameLoop);
  try {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;

    update(dt);
    render();
  } catch (err) {
    console.error('Bomberman loop error:', err);
  }
}

window.addEventListener('beforeunload', cleanupOnlineP2P);

window.onload = function () {
  loadHighScores();
  syncDifficultyUI();
  resizeCanvas();
  buildStage();
  window.addEventListener('resize', resizeCanvas);
  if (window.ResizeObserver) {
    new ResizeObserver(resizeCanvas).observe(stageWrap);
  }

  // Hỗ trợ mở thẳng phòng Online qua link mời ?room=1..5
  try {
    const params = new URLSearchParams(window.location.search);
    const roomParam = parseInt(params.get('room') || '', 10);
    if (roomParam >= 1 && roomParam <= 5) {
      switchStartTab('online');
      joinOnlineRoom(roomParam);
    }
  } catch (e) {}

  requestAnimationFrame(gameLoop);
};
