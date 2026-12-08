'use strict';

/* =======================================================================
   8. 60FPS UPDATE LOOP (Delta-Time Clamped & Anti-Freeze)
   ======================================================================= */
function update(dt) {
  state.time += dt;

  if (state.mode === 'playing') {
    state.elapsedSec += dt;
  }

  // Toast auto-hide
  if (state.toastTimer > 0) {
    state.toastTimer -= dt;
    if (state.toastTimer <= 0) hideToast();
  }

  // Hint auto-fade
  if (state.hintPair) {
    state.hintPair.timer -= dt;
    if (state.hintPair.timer <= 0) state.hintPair = null;
  }

  // Update per-tube visual animations (smooth spring lift, shake decay, cork pop)
  for (let i = 0; i < state.tubeVis.length; i++) {
    const vis = state.tubeVis[i];
    const targetLift = (state.selectedIdx === i) ? 22 : (state.hoverIdx === i && !state.pour ? 6 : 0);
    vis.lift += (targetLift - vis.lift) * Math.min(1, dt * 16);

    if (vis.shake > 0) vis.shake = Math.max(0, vis.shake - dt);
    if (vis.waveAmp > 0) vis.waveAmp = Math.max(0, vis.waveAmp - dt * 2.2);
    if (vis.corkPop > 0 && vis.corkPop < 1) {
      vis.corkPop = Math.min(1, vis.corkPop + dt * 4.5);
    }
  }

  // Update active pour animation
  if (state.pour) {
    const p = state.pour;
    p.t += dt;

    if (p.phase === 'move') {
      if (p.t >= p.moveDur) {
        p.phase = 'pouring';
        p.t = 0;
      }
    } else if (p.phase === 'pouring') {
      const frac = Math.min(1, p.t / p.pourDur);
      p.pouredFloat = p.amt * frac;

      const dstVis = state.tubeVis[p.toIdx];
      if (dstVis) dstVis.waveAmp = 1;

      // Glugging sound & splash particles while pouring
      const fillProgress = (p.dstStartCount + p.pouredFloat) / CAPACITY;
      audio.playGlug(fillProgress);

      if (Math.random() < dt * 22) {
        const dstSlot = state.slots[p.toIdx];
        const colObj = LIQUID_COLORS[p.colorId] || LIQUID_COLORS[0];
        if (dstSlot) {
          const innerH = state.tubeH - 6;
          const surfY = dstSlot.cy + innerH * 0.5 - fillProgress * (innerH * 0.88);
          spawnParticles(dstSlot.cx, surfY, colObj.light, 1, 0.45);
          spawnBubble(p.toIdx, colObj.light);
        }
      }

      if (p.t >= p.pourDur) {
        commitPourLogicalState(p);
        p.phase = 'return';
        p.t = 0;
      }
    } else if (p.phase === 'return') {
      if (p.t >= p.returnDur) {
        state.pour = null;
        updateHUD(true);
        checkPostMoveState();
      }
    }
  }

  // Update rising bubbles (reverse loop safe removal)
  for (let i = state.bubbles.length - 1; i >= 0; i--) {
    const b = state.bubbles[i];
    b.life += dt;
    b.y += b.vy * dt;
    if (b.life >= b.maxLife || b.y <= b.minY) {
      state.bubbles.splice(i, 1);
    }
  }

  // Update particles
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.life += dt;
    pt.vy += 380 * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.life >= pt.maxLife) {
      state.particles.splice(i, 1);
    }
  }

  // Update comic popups
  for (let i = state.popups.length - 1; i >= 0; i--) {
    const pop = state.popups[i];
    pop.life += dt;
    if (pop.life >= pop.maxLife) {
      state.popups.splice(i, 1);
    }
  }
}

let lastTime = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
  lastTime = now;
  try {
    update(dt);
    render();
  } catch (err) {
    console.error(err);
  }
}

/* =======================================================================
   9. POINTER & KEYBOARD INPUT (e.code safe for Vietnamese IME)
   ======================================================================= */
function hitTestTube(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const padX = state.tubeW * 0.24;
  const padY = 18;

  for (let i = 0; i < state.slots.length; i++) {
    const sl = state.slots[i];
    const vis = state.tubeVis[i];
    const cy = sl.cy - (vis ? vis.lift : 0);
    if (
      Math.abs(x - sl.cx) <= state.tubeW * 0.5 + padX &&
      Math.abs(y - cy) <= state.tubeH * 0.5 + padY
    ) {
      return i;
    }
  }
  return -1;
}

canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== undefined && e.button !== 0) return;
  const idx = hitTestTube(e.clientX, e.clientY);
  if (idx !== -1) {
    state.cursorIdx = -1;
    handleTubeClick(idx);
  } else if (state.selectedIdx !== -1 && !state.pour) {
    state.selectedIdx = -1;
    audio.playPutDown();
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  const idx = hitTestTube(e.clientX, e.clientY);
  state.hoverIdx = idx;
  canvas.style.cursor = idx !== -1 ? 'pointer' : 'default';
});

canvas.addEventListener('pointerleave', () => {
  state.hoverIdx = -1;
});

window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;

  // Global shortcuts
  if (e.code === 'KeyM') {
    const on = audio.toggle();
    soundIcon.textContent = on ? '🔊' : '🔇';
    btnSound.classList.toggle('muted', !on);
    return;
  }
  if (e.code === 'KeyC') {
    toggleSymbols();
    return;
  }

  if (state.mode === 'menu') {
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      startGameFromMenu();
    }
    return;
  }

  if (state.mode === 'won') {
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      startNewBoard(false);
    }
    return;
  }

  // Playing shortcuts
  if (e.code === 'KeyZ') { e.preventDefault(); actionUndo(); return; }
  if (e.code === 'KeyH') { e.preventDefault(); actionHint(); return; }
  if (e.code === 'KeyE') { e.preventDefault(); actionAddTube(); return; }
  if (e.code === 'KeyR') { e.preventDefault(); startNewBoard(true); audio.playGlassClink(520); return; }
  if (e.code === 'KeyN') { e.preventDefault(); startNewBoard(false); audio.playGlassClink(620); return; }
  if (e.code === 'Escape') {
    if (state.selectedIdx !== -1) {
      state.selectedIdx = -1;
      audio.playPutDown();
    }
    return;
  }

  // Direct tube selection 1..9, 0 (=10)
  if (e.code.startsWith('Digit')) {
    const num = parseInt(e.code.slice(5), 10);
    const idx = num === 0 ? 9 : num - 1;
    if (idx >= 0 && idx < state.tubes.length) {
      state.cursorIdx = idx;
      handleTubeClick(idx);
    }
    return;
  }

  // Arrow / WASD cursor navigation
  const n = state.tubes.length;
  if (n === 0) return;
  const firstRowCount = n <= 5 ? n : Math.ceil(n / 2);

  if (e.code === 'ArrowRight' || e.code === 'KeyD') {
    e.preventDefault();
    state.cursorIdx = state.cursorIdx < 0 ? 0 : (state.cursorIdx + 1) % n;
  } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
    e.preventDefault();
    state.cursorIdx = state.cursorIdx <= 0 ? n - 1 : state.cursorIdx - 1;
  } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
    e.preventDefault();
    if (state.cursorIdx < 0) state.cursorIdx = 0;
    else if (state.cursorIdx < firstRowCount && n > firstRowCount) {
      state.cursorIdx = Math.min(n - 1, state.cursorIdx + firstRowCount);
    }
  } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault();
    if (state.cursorIdx < 0) state.cursorIdx = 0;
    else if (state.cursorIdx >= firstRowCount) {
      state.cursorIdx = state.cursorIdx - firstRowCount;
    }
  } else if (e.code === 'Space' || e.code === 'Enter') {
    e.preventDefault();
    if (state.cursorIdx >= 0 && state.cursorIdx < n) {
      handleTubeClick(state.cursorIdx);
    }
  }
});

/* =======================================================================
   10. BUTTON BINDINGS & INITIALIZATION
   ======================================================================= */
function toggleSymbols() {
  state.showSymbols = !state.showSymbols;
  btnSymbols.classList.toggle('active', state.showSymbols);
  symbolsLabel.textContent = state.showSymbols ? 'Đã bật' : 'Ký hiệu';
  audio.playGlassClink(state.showSymbols ? 900 : 620);
}

function startGameFromMenu() {
  audio.unlock();
  audio.playGlassClink(860);
  startOverlay.classList.add('hidden');
  state.mode = 'playing';
  updateHUD(true);
}

diffPills.forEach(pill => {
  pill.addEventListener('click', () => {
    setDifficulty(pill.dataset.diff);
    if (state.mode === 'menu') startGameFromMenu();
  });
});

btnSymbols.addEventListener('click', toggleSymbols);

btnSound.addEventListener('click', () => {
  const on = audio.toggle();
  soundIcon.textContent = on ? '🔊' : '🔇';
  btnSound.classList.toggle('muted', !on);
});

btnStartPlay.addEventListener('click', startGameFromMenu);
btnNextLevel.addEventListener('click', () => {
  audio.playGlassClink(880);
  startNewBoard(false);
});
btnReplayWin.addEventListener('click', () => {
  audio.playGlassClink(640);
  startNewBoard(true);
});

btnUndo.addEventListener('click', actionUndo);
btnHint.addEventListener('click', actionHint);
btnAddTube.addEventListener('click', actionAddTube);
btnRestart.addEventListener('click', () => {
  if (state.mode !== 'playing' || state.pour) return;
  audio.playGlassClink(520);
  startNewBoard(true);
  showToast('🔄 Đã xếp lại màn hiện tại từ đầu!', true, 1.8);
});
btnNewBoard.addEventListener('click', () => {
  if (state.pour) return;
  audio.playGlassClink(680);
  if (state.mode === 'menu') startGameFromMenu();
  startNewBoard(false);
  showToast('🎲 Đã pha đề mới tinh, chiến thôi!', true, 1.8);
});

window.addEventListener('resize', computeLayout);

// Initialize first board behind Start modal so player immediately sees colorful glowing tubes!
startNewBoard(false);
requestAnimationFrame(loop);
