'use strict';

/* =======================================================================
   STAGE SELECT MENU, POINTER SWIPE/TAP CONTROLS, SHORTCUTS & 60FPS LOOP
   ======================================================================= */
function renderStageSelectMenu() {
  let html = '';
  let clearedCount = 0;
  let totalStars = 0;

  for (let i = 0; i < STAGES.length; i++) {
    const st = STAGES[i];
    const rec = saveData.stages[st.id];
    const cleared = rec && rec.cleared;
    if (cleared) {
      clearedCount++;
      totalStars += rec.stars || 0;
    }
    const stars = cleared ? ('★'.repeat(rec.stars) + '☆'.repeat(3 - rec.stars)) : '☆☆☆';
    const cls = `stage-btn tier-${st.tier || 1}${i === game.selectedMenuIdx ? ' selected' : ''}${cleared ? ' cleared' : ''}`;
    html += `
      <button class="${cls}" data-stage-idx="${i}" type="button">
        <span class="stage-num">Màn ${st.id}</span>
        <span class="stage-meta">${st.diff || (st.moves + ' lượt')}</span>
        <span class="stage-stars">${stars}</span>
      </button>
    `;
  }
  stageGrid.innerHTML = html;

  const cur = STAGES[game.selectedMenuIdx];
  const rec = saveData.stages[cur.id];
  previewTitle.textContent = `🍬 Màn ${cur.id}: ${cur.name}`;
  previewMoves.textContent = `${cur.diff} • ${cur.moves} lượt • ${cur.colors} màu`;
  previewDesc.textContent = cur.desc;
  const progressStr = `Tiến độ: ${clearedCount}/${STAGES.length} màn (${totalStars}/${STAGES.length * 3}★)`;
  previewRecord.textContent = rec && rec.cleared
    ? `🏆 Kỷ lục: ${rec.bestScore.toLocaleString('vi-VN')}đ • ${'★'.repeat(rec.stars)}  |  ${progressStr}`
    : `🎯 Chưa hoàn thành  |  ${progressStr}`;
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
  game.hammerMode = false;
  syncHammerUI();
  game.selectedMenuIdx = game.stageIdx;
  pauseOverlay.classList.add('hidden');
  resultOverlay.classList.add('hidden');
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

function triggerHint() {
  if (game.mode !== 'playing' || game.phase !== 'idle') return;
  audio.playClick();
  const mv = findValidMove();
  if (mv) {
    game.hintPair = mv;
  } else {
    shuffleBoard();
  }
}

// Pointer Drag/Swipe & Tap-to-Swap Input
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  e.preventDefault();
  audio.unlock();
  if (game.mode !== 'playing' || game.phase !== 'idle') return;

  const cell = screenToCell(e.clientX, e.clientY);
  if (!cell) return;

  // Hammer booster active -> smash target!
  if (game.hammerMode) {
    useHammerAt(cell.r, cell.c);
    return;
  }

  if (!isPlayableCell(cell.r, cell.c) || !game.grid[cell.r][cell.c]) return;

  // Locked candy feedback: wobble & buzz!
  if (game.locked[cell.r][cell.c] > 0) {
    game.selected = null;
    game.grid[cell.r][cell.c].scaleX = 1.2;
    game.grid[cell.r][cell.c].scaleY = 0.82;
    audio.playInvalid();
    return;
  }

  game.dragStart = { r: cell.r, c: cell.c, px: e.clientX, py: e.clientY };

  if (game.selected) {
    const dist = Math.abs(game.selected.r - cell.r) + Math.abs(game.selected.c - cell.c);
    if (dist === 1) {
      attemptSwap(game.selected.r, game.selected.c, cell.r, cell.c);
      game.dragStart = null;
      return;
    } else if (dist === 0) {
      game.selected = null;
      return;
    }
  }
  game.selected = { r: cell.r, c: cell.c };
  audio.playClick();
});

canvas.addEventListener('pointermove', (e) => {
  if (!game.dragStart || game.mode !== 'playing' || game.phase !== 'idle') return;
  const dx = e.clientX - game.dragStart.px;
  const dy = e.clientY - game.dragStart.py;
  const threshold = 22;
  if (Math.hypot(dx, dy) < threshold) return;

  let tr = game.dragStart.r;
  let tc = game.dragStart.c;
  if (Math.abs(dx) > Math.abs(dy)) tc += dx > 0 ? 1 : -1;
  else tr += dy > 0 ? 1 : -1;

  const sr = game.dragStart.r;
  const sc = game.dragStart.c;
  game.dragStart = null;
  attemptSwap(sr, sc, tr, tc);
});

window.addEventListener('pointerup', () => {
  game.dragStart = null;
});
window.addEventListener('pointercancel', () => {
  game.dragStart = null;
});

// Keyboard Shortcuts (e.code Vietnamese IME safe)
window.addEventListener('keydown', (e) => {
  const code = e.code;
  if (code === 'KeyM') {
    const on = audio.toggle();
    btnSound.textContent = on ? '🔊' : '🔇';
    btnSound.classList.toggle('muted', !on);
  } else if (code === 'KeyP' || code === 'Escape') {
    if (game.hammerMode) {
      game.hammerMode = false;
      syncHammerUI();
    } else if (game.mode === 'playing' || game.mode === 'paused') {
      togglePause();
    }
  } else if (code === 'KeyH' && game.mode === 'playing') {
    triggerHint();
  } else if (code === 'KeyB' && game.mode === 'playing') {
    toggleHammerMode();
  } else if (code === 'KeyR' && (game.mode === 'playing' || game.mode === 'paused')) {
    audio.playClick();
    startStage(game.stageIdx);
  }
});

// Topbar & Modal Buttons
btnPlayStage.addEventListener('click', () => {
  audio.playClick();
  startStage(game.selectedMenuIdx);
});
btnStages.addEventListener('click', openStageMenu);
btnHint.addEventListener('click', triggerHint);
btnHammer.addEventListener('click', toggleHammerMode);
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
btnResultMenu.addEventListener('click', openStageMenu);

// Anti-Freeze 60FPS Animation Loop
let lastTime = performance.now();

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
  lastTime = now;
  try {
    update(dt);
    render();
  } catch (err) {
    console.error('[KeoNgot] Loop error:', err);
  }
}

window.addEventListener('resize', resizeCanvas);
if (window.ResizeObserver) {
  new ResizeObserver(resizeCanvas).observe(stageWrap);
}

// Initialize initial menu state & background board preview
startStage(game.stageIdx);
game.mode = 'menu';
menuOverlay.classList.remove('hidden');
renderStageSelectMenu();
resizeCanvas();
requestAnimationFrame(loop);
