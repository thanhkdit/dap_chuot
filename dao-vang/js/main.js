'use strict';

/* =======================================================================
   13. MAIN LOOP & CONTROLS
   ======================================================================= */
let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  render();
  requestAnimationFrame(loop);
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

window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowDown', 'ArrowUp'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyM') { toggleSound(); return; }
  if (e.code === 'KeyP' || e.code === 'Escape') { togglePause(); return; }

  if (state.phase === 'playing') {
    if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'KeyS') shootClaw();
    else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'KeyE') throwSandal();
  } else if (state.phase === 'menu' && (e.code === 'Space' || e.code === 'Enter')) {
    startNewGame();
  }
});

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  audio.unlock();
  if (state.phase === 'playing') {
    if (e.button === 2) throwSandal();
    else shootClaw();
  }
});
canvas.addEventListener('contextmenu', e => e.preventDefault());

document.getElementById('btnStartGame').addEventListener('click', startNewGame);
document.getElementById('btnResume').addEventListener('click', togglePause);
document.getElementById('btnPauseRestart').addEventListener('click', startNewGame);
document.getElementById('btnNextStage').addEventListener('click', startNextStage);
document.getElementById('btnTryAgain').addEventListener('click', startNewGame);

btnPause.addEventListener('click', togglePause);
btnRestart.addEventListener('click', startNewGame);
btnSound.addEventListener('click', toggleSound);
btnSandal.addEventListener('click', throwSandal);

initScenery();
generateStage(1);
updateHUD();
requestAnimationFrame(loop);
