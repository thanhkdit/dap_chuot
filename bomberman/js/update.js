'use strict';

/* =======================================================================
   11. MAIN UPDATE LOOP (60FPS DELTA TIME)
   ======================================================================= */
function update(dt) {
  state.time += dt;
  if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
  if (state.player.shockTimer > 0) {
    state.player.shockTimer = Math.max(0, state.player.shockTimer - dt);
  }

  for (let i = state.shocks.length - 1; i >= 0; i--) {
    state.shocks[i].life -= dt;
    if (state.shocks[i].life <= 0) state.shocks.splice(i, 1);
  }

  if (isVsMode()) {
    updateVs(dt);
    return;
  }

  if (state.phase !== 'playing') return;

  // If electrocuted on final life, play out the X-ray shock animation before Game Over modal
  if (state.deathTimer > 0) {
    state.deathTimer -= dt;
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 6 * dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const p = state.popups[i];
      p.life -= dt;
      p.y -= 0.9 * dt;
      if (p.life <= 0) state.popups.splice(i, 1);
    }
    if (state.deathTimer <= 0) {
      state.deathTimer = 0;
      triggerGameOver(state.deathReason);
    }
    return;
  }

  // Countdown timer
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    updateHUD();
    triggerGameOver('Hết thời gian mất rồi!');
    return;
  }

  // Update bombs
  for (let i = state.bombs.length - 1; i >= 0; i--) {
    const b = state.bombs[i];
    b.fuse -= dt;
    if (b.fuse <= 0) detonateBomb(b);
  }

  // Update flames & check flame hits on player and enemies
  const pr = Math.floor(state.player.y);
  const pc = Math.floor(state.player.x);

  for (let i = state.flames.length - 1; i >= 0; i--) {
    const f = state.flames[i];
    f.life -= dt;
    if (f.life <= 0) {
      state.flames.splice(i, 1);
      continue;
    }

    // Flame hits player
    if (f.r === pr && f.c === pc) {
      hurtPlayer('Bạn dính trúng lửa bom nổ tung!');
      if (state.phase !== 'playing') return;
    }

    // Flame hits enemies
    for (let j = state.enemies.length - 1; j >= 0; j--) {
      const en = state.enemies[j];
      if (Math.floor(en.y) === f.r && Math.floor(en.x) === f.c) {
        const pts = en.type === 'ghost' ? 250 : (en.type === 'goblin' ? 150 : 100);
        const earned = addScore(pts);
        state.enemies.splice(j, 1);
        audio.playEnemyDefeat();
        spawnPopupTile(en.x, en.y - 0.2, `+${earned}`, '#76ff03', 18);
        updateHUD();
      }
    }
  }

  // Update player, enemies, particles & popups
  updatePlayer(dt);
  if (state.phase !== 'playing') return;
  updateEnemies(dt);

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 6 * dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }

  for (let i = state.popups.length - 1; i >= 0; i--) {
    const p = state.popups[i];
    p.life -= dt;
    p.y -= 0.9 * dt;
    if (p.life <= 0) state.popups.splice(i, 1);
  }

  // Refresh timer text only when integer second changes
  const secNow = Math.ceil(Math.max(0, state.timeLeft));
  if (secNow !== state.lastSecDisplayed) {
    state.lastSecDisplayed = secNow;
    hudTimer.textContent = secNow + 's';
    hudTimer.classList.toggle('danger', secNow <= 30);
  }
}
