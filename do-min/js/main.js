'use strict';

/* =======================================================================
   7. EVENT LISTENERS (DELEGATED GRID CLICKS, RIGHT-CLICK, LONG-PRESS, KEYS)
   ======================================================================= */
mineGrid.addEventListener('pointerdown', (e) => {
  const btn = e.target.closest('.cell');
  if (!btn) return;
  audio.unlock();
  if (e.button === 0 && (state.phase === 'ready' || state.phase === 'playing')) {
    setHeroMood('nervous');
  }
});

window.addEventListener('pointerup', () => {
  if (state.phase === 'ready' || state.phase === 'playing') {
    setHeroMood('normal');
  }
});

mineGrid.addEventListener('click', (e) => {
  const btn = e.target.closest('.cell');
  if (!btn) return;
  const r = parseInt(btn.dataset.r, 10);
  const c = parseInt(btn.dataset.c, 10);
  if (state.flagMode && !state.grid[r][c].open) {
    toggleFlag(r, c);
  } else {
    openCell(r, c);
  }
});

mineGrid.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  const btn = e.target.closest('.cell');
  if (!btn) return;
  const r = parseInt(btn.dataset.r, 10);
  const c = parseInt(btn.dataset.c, 10);
  toggleFlag(r, c);
});

// UI Controls
diffButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    audio.unlock();
    audio.playDig();
    initGame(btn.dataset.diff);
  });
});

btnHeroReset.addEventListener('click', () => {
  audio.unlock();
  audio.playDig();
  initGame(state.diff);
});

btnMode.addEventListener('click', () => {
  audio.unlock();
  state.flagMode = !state.flagMode;
  audio.playFlag(state.flagMode);
  syncModeUI();
});

btnHint.addEventListener('click', useHint);

btnSound.addEventListener('click', () => {
  const on = audio.toggle();
  soundIcon.textContent = on ? '🔊' : '🔇';
  soundTxt.textContent = on ? 'Âm' : 'Tắt';
  btnSound.classList.toggle('muted', !on);
});

document.getElementById('btnPlayAgain').addEventListener('click', () => {
  audio.playDig();
  initGame(state.diff);
});
document.getElementById('btnInspectBoard').addEventListener('click', () => {
  overlayResult.classList.add('hidden');
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyF' || e.code === 'Space') {
    e.preventDefault();
    state.flagMode = !state.flagMode;
    audio.playFlag(state.flagMode);
    syncModeUI();
  } else if (e.code === 'KeyH') {
    useHint();
  } else if (e.code === 'KeyR') {
    initGame(state.diff);
  } else if (e.code === 'KeyM') {
    btnSound.click();
  }
});

window.addEventListener('resize', computeTileSize);

// Boot!
syncModeUI();
initGame('normal');
