'use strict';

/* -------------------------------------------------------------------
   12. BẮT SỰ KIỆN BÀN PHÍM, CHUỘT & CẢM ỨNG
   ------------------------------------------------------------------- */
const CODE_TO_LANE = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3 };

function setKeyHeldUI(lane, held) {
  state.lanes[lane].held = held;
  if (keyButtons[lane]) keyButtons[lane].classList.toggle('pressed', held);
}

function flashKeyStun(lane) {
  const btn = keyButtons[lane];
  if (!btn) return;
  btn.classList.remove('stunned');
  void btn.offsetWidth;
  btn.classList.add('stunned');
  setTimeout(() => btn.classList.remove('stunned'), 160);
}

// Bắt phím theo e.code để miễn nhiễm hoàn toàn bộ gõ Tiếng Việt Telex/VNI
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'Enter') {
    if (state.screen === 'menu') {
      e.preventDefault();
      startGame();
      return;
    }
    if (state.screen === 'gameover' && performance.now() - state.gameOverStamp > 420) {
      e.preventDefault();
      startGame();
      return;
    }
  }

  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (state.screen === 'playing') { e.preventDefault(); pauseGame(); }
    else if (state.screen === 'paused') { e.preventDefault(); resumeGame(); }
    return;
  }

  if (e.code === 'KeyW') {
    btnWeapon.click();
    return;
  }

  const lane = CODE_TO_LANE[e.code];
  if (lane !== undefined && state.controlMode === 'keyboard') {
    e.preventDefault();
    if (e.repeat) return; // Không cho giữ phím để spam
    setKeyHeldUI(lane, true);
    triggerKeyboardLane(lane);
  }
});

window.addEventListener('keyup', (e) => {
  const lane = CODE_TO_LANE[e.code];
  if (lane !== undefined) setKeyHeldUI(lane, false);
});

window.addEventListener('blur', () => {
  for (let i = 0; i < NUM_LANES; i++) setKeyHeldUI(i, false);
});

// 4 Nút phím D-F-J-K trên màn hình (hỗ trợ bấm chuột / chạm đa điểm)
keyButtons.forEach((btn) => {
  const lane = parseInt(btn.dataset.lane, 10);
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (state.controlMode !== 'keyboard') return;
    setKeyHeldUI(lane, true);
    triggerKeyboardLane(lane);
  });
  const up = () => setKeyHeldUI(lane, false);
  btn.addEventListener('pointerup', up);
  btn.addEventListener('pointerleave', up);
  btn.addEventListener('pointercancel', up);
});

// Tương tác trực tiếp trên Canvas (dùng cached canvasRect, KHÔNG gọi getBoundingClientRect mỗi pointermove!)
canvas.addEventListener('pointermove', (e) => {
  const rect = state.canvasRect;
  state.cursor.x = e.clientX - rect.left;
  state.cursor.y = e.clientY - rect.top;
  state.cursor.visible = true;
});

canvas.addEventListener('pointerleave', () => {
  state.cursor.visible = false;
});

canvas.addEventListener('pointerdown', (e) => {
  if (state.screen !== 'playing') return;
  // Chỉ nhận chuột trái (button === 0) hoặc chạm cảm ứng
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  e.preventDefault();

  const rect = state.canvasRect;
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  if (state.controlMode === 'mouse') {
    triggerMouseClickWhack(x, y);
  } else {
    // Ở chế độ Bàn phím: vẫn cho click/chạm trực tiếp vào 4 vùng búa dưới cùng để bấm thử
    const lane = Math.max(0, Math.min(NUM_LANES - 1, Math.floor((x / rect.width) * NUM_LANES)));
    setKeyHeldUI(lane, true);
    triggerKeyboardLane(lane);
    setTimeout(() => setKeyHeldUI(lane, false), 95);
  }
});

// Nút chọn Chế độ điều khiển (Start Screen & Game Over)
modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    sound.playUI();
    state.controlMode = btn.dataset.mode;
    refreshConfigUI();
  });
});

goModeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    sound.playUI();
    state.controlMode = btn.dataset.goMode;
    refreshConfigUI();
  });
});

// Nút chọn 5 Mức độ khó
diffButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    sound.playUI();
    state.difficulty = btn.dataset.diff;
    refreshConfigUI();
  });
});

// Nút điều hướng & âm thanh
btnStart.addEventListener('click', startGame);
btnPlayAgain.addEventListener('click', startGame);
btnPauseRestart.addEventListener('click', startGame);
btnResume.addEventListener('click', resumeGame);
btnPauseMenu.addEventListener('click', openMenu);
btnGoMenu.addEventListener('click', openMenu);

btnPause.addEventListener('click', () => {
  if (state.screen === 'playing') pauseGame();
  else if (state.screen === 'paused') resumeGame();
});

btnWeapon.addEventListener('click', () => {
  sound.playUI();
  state.weapon = state.weapon === 'mallet' ? 'sandal' : 'mallet';
  const isSandal = state.weapon === 'sandal';
  weaponIcon.textContent = isSandal ? '🩴' : '🔨';
  weaponText.textContent = isSandal ? 'Dép Lào' : 'Búa';
  state.needsRender = true;
});

btnSound.addEventListener('click', () => {
  const on = sound.toggle();
  soundIcon.textContent = on ? '🔊' : '🔇';
  soundText.textContent = on ? 'Âm' : 'Tắt';
  btnSound.classList.toggle('muted', !on);
});

/* -------------------------------------------------------------------
   13. VÒNG LẶP CHÍNH 60FPS AN TOÀN CHỐNG ĐƠ & TIẾT KIỆM GPU KHI DỪNG
   ------------------------------------------------------------------- */
let lastTime = 0;
function gameLoop(ts) {
  requestAnimationFrame(gameLoop);
  try {
    if (!lastTime) lastTime = ts;
    const dt = Math.min(0.05, Math.max(0, (ts - lastTime) / 1000));
    lastTime = ts;

    if (state.screen === 'playing') {
      update(dt);
      render();
      state.needsRender = false;
    } else if (state.needsRender) {
      render();
      state.needsRender = false;
    }
  } catch (err) {
    console.error('Game loop error:', err);
  }
}

window.onload = function () {
  buildWeaponSprites();
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('scroll', refreshCanvasRect, { passive: true });
  if (window.ResizeObserver) {
    new ResizeObserver(resizeCanvas).observe(stageWrap);
  }

  refreshConfigUI();
  state.needsRender = true;
  requestAnimationFrame(gameLoop);
};
