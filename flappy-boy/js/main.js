'use strict';

/* =======================================================================
   11. INPUT LISTENERS (KEYBOARD, MOUSE, TOUCH)
   ======================================================================= */
function handleActionInput() {
  if (state.phase === 'playing') {
    jump();
  } else if (state.phase === 'menu') {
    startGame();
  } else if (state.phase === 'gameover' && performance.now() - state.gameOverStamp > 420) {
    startGame();
  }
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault();
    if (e.repeat) return;
    handleActionInput();
  }
});

canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  e.preventDefault();
  if (state.phase === 'playing') jump();
});

btnStart.addEventListener('click', startGame);
btnReplay.addEventListener('click', startGame);

diffButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.playClick();
    state.difficulty = btn.dataset.diff;
    syncDifficultyUI();
  });
});

btnSound.addEventListener('click', () => {
  const on = audio.toggle();
  soundIcon.textContent = on ? '🔊' : '🔇';
  soundLabel.textContent = on ? 'ÂM' : 'TẮT';
  btnSound.classList.toggle('muted', !on);
});

/* =======================================================================
   12. MAIN 60FPS ANIMATION LOOP (STARTED ON WINDOW.ONLOAD)
   ======================================================================= */
let lastTs = 0;
function gameLoop(ts) {
  if (!lastTs) lastTs = ts;
  const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
  lastTs = ts;

  update(dt);
  render();
  requestAnimationFrame(gameLoop);
}

window.onload = function () {
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  if (window.ResizeObserver) {
    new ResizeObserver(resizeCanvas).observe(stageWrap);
  }
  syncDifficultyUI();
  requestAnimationFrame(gameLoop);
};
