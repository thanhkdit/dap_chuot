'use strict';

/* =======================================================================
   9. SAFE 60FPS MAIN LOOP & INPUT CONTROLS (EVENT.CODE FOR VIETNAMESE IME)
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
    overlayPause.classList.remove('hidden');
  } else if (state.phase === 'paused') {
    state.phase = 'playing';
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
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / W, rect.height / H);
  const offX = (rect.width - W * scale) / 2;
  const offY = (rect.height - H * scale) / 2;
  return {
    x: (e.clientX - rect.left - offX) / scale,
    y: (e.clientY - rect.top - offY) / scale
  };
}

window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  state.keys[e.code] = true;
  if (e.code === 'KeyM') { toggleSound(); return; }
  if (e.code === 'KeyP' || e.code === 'Escape') { togglePause(); return; }
  if (state.phase === 'menu' && (e.code === 'Space' || e.code === 'Enter')) {
    startNewGame();
  }
});
window.addEventListener('keyup', (e) => { state.keys[e.code] = false; });

canvas.addEventListener('pointermove', (e) => {
  if (state.phase !== 'playing') {
    // Keep boat patrolling smoothly across surface on Start Menu preview!
    if (state.phase === 'menu') {
      const fi = state.fisher;
      fi.x += fi.facing * 115 * dt;
      if (fi.x > W - 85) { fi.x = W - 85; fi.facing = -1; }
      if (fi.x < 85) { fi.x = 85; fi.facing = 1; }
      fi.netX = fi.x;
    }
    return;
  }
  const pt = mapPointerToCanvas(e);
  state.player.targetX = pt.x;
  state.player.targetY = pt.y;
  state.player.usingMouse = true;
});
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  audio.unlock();
  if (state.phase !== 'playing') {
    // Keep boat patrolling smoothly across surface on Start Menu preview!
    if (state.phase === 'menu') {
      const fi = state.fisher;
      fi.x += fi.facing * 115 * dt;
      if (fi.x > W - 85) { fi.x = W - 85; fi.facing = -1; }
      if (fi.x < 85) { fi.x = 85; fi.facing = 1; }
      fi.netX = fi.x;
    }
    return;
  }
  const pt = mapPointerToCanvas(e);
  state.player.targetX = pt.x;
  state.player.targetY = pt.y;
  state.player.usingMouse = true;
  state.pointerDown = true;
});
window.addEventListener('pointerup', () => { state.pointerDown = false; });

diffButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    audio.unlock();
    audio.tone(540, 760, 0.05, 'triangle', 0.1);
    state.difficulty = btn.dataset.diff;
    diffButtons.forEach(b => b.classList.toggle('active', b === btn));
  });
});

document.getElementById('btnStart').addEventListener('click', startNewGame);
document.getElementById('btnResume').addEventListener('click', togglePause);
document.getElementById('btnPauseRestart').addEventListener('click', startNewGame);

btnEndPrimary.addEventListener('click', () => {
  if (state.phase === 'won') {
    state.endless = true;
    state.phase = 'playing';
    state.player.invuln = 1.5;
    overlayEnd.classList.add('hidden');
    updateHUD();
  } else {
    startNewGame();
  }
});

btnEndSecondary.addEventListener('click', () => {
  if (state.phase === 'won') {
    startNewGame();
  } else {
    state.phase = 'menu';
    overlayEnd.classList.add('hidden');
    overlayMenu.classList.remove('hidden');
  }
});

btnPause.addEventListener('click', togglePause);
btnRestart.addEventListener('click', startNewGame);
btnSound.addEventListener('click', toggleSound);

// Mobile Virtual Analog Joystick & Touch Dash Button (Multi-touch safe)
(function bindMobileControls() {
  if (!joyZone || !joyKnob) return;
  let joyPointerId = null;
  let dashPointerId = null;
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

  if (btnTouchDash) {
    const releaseDash = (e) => {
      if (e && dashPointerId !== null && e.pointerId !== dashPointerId) return;
      dashPointerId = null;
      state.touchDash = false;
      btnTouchDash.classList.remove('pressed');
    };
    btnTouchDash.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      audio.unlock();
      dashPointerId = e.pointerId;
      try { btnTouchDash.setPointerCapture(e.pointerId); } catch (err) {}
      state.touchDash = true;
      btnTouchDash.classList.add('pressed');
    });
    btnTouchDash.addEventListener('pointerup', releaseDash);
    btnTouchDash.addEventListener('pointercancel', releaseDash);
  }

  window.addEventListener('blur', () => {
    resetJoy();
    dashPointerId = null;
    state.touchDash = false;
    if (btnTouchDash) btnTouchDash.classList.remove('pressed');
  });
})();

initScenery();
for (let i = 0; i < 10; i++) spawnFish(true);
updateHUD();
requestAnimationFrame(loop);
