'use strict';

/* =======================================================================
   12. EVENT LISTENERS & INITIALIZATION
   ======================================================================= */
boardGrid.addEventListener('click', (e) => {
  const tile = e.target.closest('.tile');
  if (!tile) return;
  onTileClick(parseInt(tile.dataset.r, 10), parseInt(tile.dataset.c, 10));
});

diffButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    audio.playSelect();
    state.difficulty = btn.dataset.diff;
    syncDifficultyUI();
  });
});

btnStart.addEventListener('click', () => startGame(true));
btnReplay.addEventListener('click', () => startGame(true));
btnNextLevel.addEventListener('click', () => {
  state.level++;
  startGame(false);
});
btnHint.addEventListener('click', useHint);
btnShuffle.addEventListener('click', useShuffle);
btnPause.addEventListener('click', togglePause);
btnResume.addEventListener('click', togglePause);
btnPauseMenu.addEventListener('click', openMenu);
btnMenu.addEventListener('click', openMenu);

btnSound.addEventListener('click', () => {
  const on = audio.toggle();
  soundIcon.textContent = on ? '🔊' : '🔇';
  soundLabel.textContent = on ? 'Âm thanh' : 'Đã tắt';
  btnSound.classList.toggle('muted', !on);
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyH') { e.preventDefault(); useHint(); }
  else if (e.code === 'KeyR') { e.preventDefault(); useShuffle(); }
  else if (e.code === 'KeyP' || e.code === 'Escape') { e.preventDefault(); togglePause(); }
});

window.onload = function () {
  loadHighScores();
  syncDifficultyUI();
  resizeBoard();
  window.addEventListener('resize', resizeBoard);
  if (window.ResizeObserver) {
    new ResizeObserver(resizeBoard).observe(boardStage);
  }
  requestAnimationFrame(mainLoop);
};
