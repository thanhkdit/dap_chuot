'use strict';

/* =======================================================================
   9. MAIN LOOP & CONTROLS
   ======================================================================= */
let lastTime = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
  lastTime = now;
  try {
    update(dt);
    render();
  } catch (err) {
    console.error('Game loop error:', err);
  }
}

function togglePause() {
  if (state.phase === 'playing') {
    state.phase = 'paused';
    canvas.classList.add('show-cursor');
    overlayPause.classList.remove('hidden');
  } else if (state.phase === 'paused') {
    state.phase = 'playing';
    canvas.classList.remove('show-cursor');
    overlayPause.classList.add('hidden');
  }
}

function toggleSound() {
  const on = audio.toggle();
  soundIcon.textContent = on ? '🔊' : '🔇';
  soundTxt.textContent = on ? 'Âm thanh' : 'Đã tắt';
  btnSound.classList.toggle('muted', !on);
}

function mapPointerToCanvas(e) {
  return {
    x: (e.clientX - cachedMap.left - cachedMap.offX) / cachedMap.scale,
    y: (e.clientY - cachedMap.top - cachedMap.offY) / cachedMap.scale
  };
}
window.addEventListener('resize', refreshCanvasMap);
window.addEventListener('scroll', refreshCanvasMap, { passive: true });

window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  state.keys[e.code] = true;
  if (e.code === 'KeyM') { toggleSound(); return; }
  if (e.code === 'KeyP' || e.code === 'Escape') { togglePause(); return; }
  if (state.phase === 'playing' && (e.code === 'KeyE' || e.code === 'KeyB' || e.code === 'ShiftLeft' || e.code === 'ShiftRight')) {
    useBatteryBomb();
  }
  if (state.phase === 'menu' && (e.code === 'Space' || e.code === 'Enter')) {
    startNewGame(false);
  }
});
window.addEventListener('keyup', (e) => { state.keys[e.code] = false; });

// Hỗ trợ vừa bấm giữ chuột trái (bắn liên tục) vừa bấm chuột phải (ném Ắc Quy giật điện)!
let rightBtnDown = false;
let lastBombTriggerAt = 0;
let activeTouchId = null;

function triggerRightClickBomb() {
  const now = performance.now();
  if (now - lastBombTriggerAt < 140) return;
  lastBombTriggerAt = now;
  useBatteryBomb();
}

canvas.addEventListener('pointermove', (e) => {
  if (state.phase !== 'playing') return;
  const pt = mapPointerToCanvas(e);
  state.player.targetX = pt.x;
  state.player.targetY = pt.y;
  state.player.usingMouse = true;
  if (e.pointerType === 'mouse') {
    state.pointerDown = (e.buttons & 1) !== 0;
    const rNow = (e.buttons & 2) !== 0;
    if (rNow && !rightBtnDown) triggerRightClickBomb();
    rightBtnDown = rNow;
  }
});

canvas.addEventListener('mousedown', (e) => {
  if (e.button === 2) {
    e.preventDefault();
    audio.unlock();
    if (state.phase === 'playing') {
      rightBtnDown = true;
      triggerRightClickBomb();
    }
  } else if (e.button === 0) {
    audio.unlock();
    if (state.phase === 'playing') state.pointerDown = true;
  }
});

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  audio.unlock();
  if (state.phase !== 'playing') return;
  const pt = mapPointerToCanvas(e);
  state.player.targetX = pt.x;
  state.player.targetY = pt.y;
  state.player.usingMouse = true;
  if (e.pointerType === 'mouse') {
    state.pointerDown = (e.buttons & 1) !== 0 || e.button === 0;
    if (e.button === 2 || (e.buttons & 2) !== 0) {
      if (!rightBtnDown) {
        rightBtnDown = true;
        triggerRightClickBomb();
      }
    }
  } else {
    activeTouchId = e.pointerId;
    state.pointerDown = true;
  }
});

window.addEventListener('mouseup', (e) => {
  state.pointerDown = (e.buttons & 1) !== 0;
  if (e.button === 2 || (e.buttons & 2) === 0) rightBtnDown = false;
});

window.addEventListener('pointerup', (e) => {
  if (e.pointerType === 'mouse') {
    state.pointerDown = (e.buttons & 1) !== 0;
    rightBtnDown = (e.buttons & 2) !== 0;
  } else if (activeTouchId === null || e.pointerId === activeTouchId) {
    activeTouchId = null;
    state.pointerDown = false;
  }
});

window.addEventListener('pointercancel', () => {
  state.pointerDown = false;
  rightBtnDown = false;
  activeTouchId = null;
});
window.addEventListener('blur', () => {
  state.pointerDown = false;
  rightBtnDown = false;
  activeTouchId = null;
});

canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (state.phase === 'playing' && !rightBtnDown) {
    triggerRightClickBomb();
  }
});

// UI Buttons
diffButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    audio.unlock();
    audio.tone(540, 760, 0.05, 'triangle', 0.1);
    state.difficulty = btn.dataset.diff;
    diffButtons.forEach(b => b.classList.toggle('active', b === btn));
  });
});

chapterTabs.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-chap]');
  if (!btn) return;
  audio.unlock();
  audio.tone(560, 780, 0.05, 'triangle', 0.1);
  state.selectedChapter = parseInt(btn.dataset.chap, 10);
  const minS = (state.selectedChapter - 1) * 5 + 1;
  const maxS = minS + 4;
  if (state.selectedStartStage < minS || state.selectedStartStage > maxS) {
    if (minS <= state.unlockedStage) state.selectedStartStage = minS;
  }
  renderCampaignSelector();
});

stageGrid.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-stg]');
  if (!btn || btn.disabled) return;
  audio.unlock();
  audio.tone(620, 880, 0.05, 'triangle', 0.1);
  state.selectedStartStage = parseInt(btn.dataset.stg, 10);
  renderCampaignSelector();
});

btnUnlockAll.addEventListener('click', () => {
  audio.unlock();
  audio.playPickup(true);
  saveUnlocked(MAX_STAGES);
  renderCampaignSelector();
});

document.getElementById('btnStart').addEventListener('click', () => startNewGame(false, state.selectedStartStage));
document.getElementById('btnResume').addEventListener('click', togglePause);
document.getElementById('btnPauseRestart').addEventListener('click', () => startNewGame(false, state.stage));
btnEndPrimary.addEventListener('click', () => startNewGame(state.phase === 'victory', state.phase === 'victory' ? 1 : state.stage));
document.getElementById('btnEndMenu').addEventListener('click', () => {
  state.phase = 'menu';
  state.selectedChapter = getChapterForStage(state.stage);
  state.selectedStartStage = state.stage;
  renderCampaignSelector();
  overlayEnd.classList.add('hidden');
  overlayMenu.classList.remove('hidden');
});

btnPause.addEventListener('click', togglePause);
btnRestart.addEventListener('click', () => startNewGame(false, state.stage));
btnSound.addEventListener('click', toggleSound);
btnBomb.addEventListener('click', useBatteryBomb);

// Mobile Virtual Analog Joystick & Touch Action Buttons (Multi-touch safe)
(function bindMobileControls() {
  if (!joyZone || !joyKnob) return;
  let joyPointerId = null;
  let firePointerId = null;
  const DEADZONE = 0.1;

  function resetJoy() {
    joyPointerId = null;
    state.joy.x = 0;
    state.joy.y = 0;
    joyKnob.style.transform = 'translate3d(0px, 0px, 0px)';
    joyZone.classList.remove('active');
  }

  function updateJoy(clientX, clientY) {
    const rect = joyZone.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = Math.max(18, rect.width * 0.36);
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    const nx = dx / maxR;
    const ny = dy / maxR;
    const mag = Math.hypot(nx, ny);
    if (mag < DEADZONE) {
      state.joy.x = 0;
      state.joy.y = 0;
    } else {
      state.joy.x = nx;
      state.joy.y = ny;
    }
    state.player.usingMouse = false;
    joyKnob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0px)`;
  }

  joyZone.addEventListener('pointerdown', (e) => {
    if (joyPointerId !== null) return;
    e.preventDefault();
    audio.unlock();
    joyPointerId = e.pointerId;
    try { joyZone.setPointerCapture(e.pointerId); } catch (err) {}
    joyZone.classList.add('active');
    updateJoy(e.clientX, e.clientY);
  });
  joyZone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyPointerId) return;
    e.preventDefault();
    updateJoy(e.clientX, e.clientY);
  });
  const endJoy = (e) => {
    if (e.pointerId !== joyPointerId) return;
    resetJoy();
  };
  joyZone.addEventListener('pointerup', endJoy);
  joyZone.addEventListener('pointercancel', endJoy);

  if (btnTouchFire) {
    const releaseFire = (e) => {
      if (e && firePointerId !== null && e.pointerId !== firePointerId) return;
      firePointerId = null;
      state.touchFire = false;
      btnTouchFire.classList.remove('pressed');
    };
    btnTouchFire.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      audio.unlock();
      firePointerId = e.pointerId;
      try { btnTouchFire.setPointerCapture(e.pointerId); } catch (err) {}
      state.touchFire = true;
      btnTouchFire.classList.add('pressed');
    });
    btnTouchFire.addEventListener('pointerup', releaseFire);
    btnTouchFire.addEventListener('pointercancel', releaseFire);
  }

  if (btnAutoFire) {
    btnAutoFire.addEventListener('click', () => {
      audio.unlock();
      audio.tone(560, 760, 0.05, 'triangle', 0.1);
      state.autoFire = !state.autoFire;
      btnAutoFire.classList.toggle('active', state.autoFire);
      btnAutoFire.textContent = state.autoFire ? '🔁 Tự bắn: BẬT' : '🔁 Tự bắn';
    });
  }

  if (btnTouchBomb) {
    btnTouchBomb.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      audio.unlock();
      if (state.phase === 'playing') useBatteryBomb();
    });
  }

  window.addEventListener('blur', () => {
    resetJoy();
    firePointerId = null;
    state.touchFire = false;
    if (btnTouchFire) btnTouchFire.classList.remove('pressed');
  });
})();

initScenery();
refreshCanvasMap();
renderCampaignSelector();
updateHUD();
requestAnimationFrame(loop);
