'use strict';

/* =======================================================================
   STAGE SELECT UI, INPUT HANDLERS (e.code + TOUCH) & ANTI-FREEZE 60FPS LOOP
   ======================================================================= */
function renderStageSelectMenu() {
  let html = '';
  for (let i = 0; i < STAGES.length; i++) {
    const st = STAGES[i];
    const rec = saveData.stages[st.id];
    const cleared = rec && rec.cleared;
    const stars = cleared ? ('★'.repeat(rec.stars) + '☆'.repeat(3 - rec.stars)) : '☆☆☆';
    const cls = `stage-btn${i === game.selectedMenuIdx ? ' selected' : ''}${cleared ? ' cleared' : ''}`;
    html += `
      <button class="${cls}" data-stage-idx="${i}" type="button">
        <span class="stage-num">Màn ${st.id}</span>
        <span class="stage-meta">${st.meters}m</span>
        <span class="stage-stars">${stars}</span>
      </button>
    `;
  }
  stageGrid.innerHTML = html;

  const cur = STAGES[game.selectedMenuIdx];
  const rec = saveData.stages[cur.id];
  previewTitle.textContent = `${cur.goalIcon} Màn ${cur.id}: ${cur.name}`;
  previewDiff.textContent = `${cur.diffLabel} • Cao ${cur.meters}m`;
  previewDesc.textContent = cur.desc;
  previewRecord.textContent = rec && rec.cleared
    ? `🏆 Kỷ lục: ${formatTime(rec.bestTime)} • Ít nhất ${rec.bestJumps} cú nhảy • ${'★'.repeat(rec.stars)}`
    : '🎯 Chưa chinh phục — chạm cờ vàng trên đỉnh để qua màn!';
}

stageGrid.addEventListener('click', (e) => {
  const btn = e.target.closest('.stage-btn');
  if (!btn) return;
  audio.playClick();
  game.selectedMenuIdx = Number(btn.dataset.stageIdx) || 0;
  renderStageSelectMenu();
});

function openStageMenu() {
  audio.playClick();
  game.mode = 'menu';
  game.selectedMenuIdx = game.stageIdx;
  pauseOverlay.classList.add('hidden');
  clearOverlay.classList.add('hidden');
  renderStageSelectMenu();
  menuOverlay.classList.remove('hidden');
}

function togglePause() {
  if (game.mode === 'playing') {
    audio.playClick();
    game.mode = 'paused';
    pauseOverlay.classList.remove('hidden');
  } else if (game.mode === 'paused') {
    audio.playClick();
    game.mode = 'playing';
    pauseOverlay.classList.add('hidden');
  }
}

// Keyboard Input (e.code Vietnamese IME safe)
window.addEventListener('keydown', (e) => {
  const code = e.code;
  if (code === 'Space' || code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight') {
    e.preventDefault();
  }
  audio.unlock();

  if (code === 'KeyM') {
    const on = audio.toggle();
    btnSound.textContent = on ? '🔊' : '🔇';
    btnSound.classList.toggle('muted', !on);
    return;
  }
  if (code === 'KeyP' || code === 'Escape') {
    if (game.mode === 'playing' || game.mode === 'paused') togglePause();
    return;
  }
  if (code === 'KeyR' && (game.mode === 'playing' || game.mode === 'paused')) {
    audio.playClick();
    startStage(game.stageIdx);
    return;
  }

  if (code === 'ArrowLeft' || code === 'KeyA') input.left = true;
  if (code === 'ArrowRight' || code === 'KeyD') input.right = true;
  if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') input.jumpHeld = true;
});

window.addEventListener('keyup', (e) => {
  const code = e.code;
  if (code === 'ArrowLeft' || code === 'KeyA') input.left = false;
  if (code === 'ArrowRight' || code === 'KeyD') input.right = false;
  if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') input.jumpHeld = false;
});

window.addEventListener('blur', () => {
  input.left = false;
  input.right = false;
  input.jumpHeld = false;
  input.touchLeft = false;
  input.touchRight = false;
  input.touchJump = false;
});

// Touch Arcade Pad
function bindHoldBtn(el, prop) {
  const down = (e) => {
    e.preventDefault();
    audio.unlock();
    input[prop] = true;
    el.classList.add('pressed');
  };
  const up = (e) => {
    e.preventDefault();
    input[prop] = false;
    el.classList.remove('pressed');
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('pointerleave', up);
}

bindHoldBtn(touchLeft, 'touchLeft');
bindHoldBtn(touchRight, 'touchRight');
bindHoldBtn(touchJump, 'touchJump');

// UI Buttons
btnPlayStage.addEventListener('click', () => {
  audio.playClick();
  startStage(game.selectedMenuIdx);
});
btnToggleTouch.addEventListener('click', () => {
  audio.playClick();
  touchPad.classList.toggle('visible');
  resizeCanvas();
});
btnStages.addEventListener('click', openStageMenu);
btnRestart.addEventListener('click', () => {
  audio.playClick();
  startStage(game.stageIdx);
});
btnPause.addEventListener('click', togglePause);
btnSound.addEventListener('click', () => {
  const on = audio.toggle();
  btnSound.textContent = on ? '🔊' : '🔇';
  btnSound.classList.toggle('muted', !on);
});

btnResume.addEventListener('click', togglePause);
btnPauseRestart.addEventListener('click', () => {
  audio.playClick();
  startStage(game.stageIdx);
});
btnPauseMenu.addEventListener('click', openStageMenu);

btnNextStage.addEventListener('click', () => {
  audio.playClick();
  if (game.stageIdx + 1 < STAGES.length) startStage(game.stageIdx + 1);
});
btnReplayStage.addEventListener('click', () => {
  audio.playClick();
  startStage(game.stageIdx);
});
btnClearMenu.addEventListener('click', openStageMenu);

// Anti-Freeze 60FPS Game Loop
let lastTime = performance.now();

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
  lastTime = now;
  try {
    update(dt);
    render();
  } catch (err) {
    console.error('[VuaNhay] Loop error:', err);
  }
}

window.addEventListener('resize', resizeCanvas);
if (window.ResizeObserver) {
  new ResizeObserver(resizeCanvas).observe(stageWrap);
}

initStageDecor(STAGES[game.stageIdx]);
resetPlayerForStage(STAGES[game.stageIdx]);
renderStageSelectMenu();
updateHUD(true);
resizeCanvas();
requestAnimationFrame(loop);
