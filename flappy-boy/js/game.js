'use strict';

/* =======================================================================
   6. GAMEPLAY LIFECYCLE & CONTROLS
   ======================================================================= */
function startGame() {
  audio.unlock();
  audio.playClick();

  state.phase = 'playing';
  state.score = 0;
  state.best = loadBest();
  state.poles = [];
  state.puffs = [];
  state.smoke = [];
  state.sparks = [];
  state.shockTimer = 0;
  state.shakeTimer = 0;
  state.flashAlpha = 0;

  state.player.x = Math.round(state.width * 0.28);
  state.player.y = (state.height - GROUND_HEIGHT) * 0.45;
  state.player.vy = 0;
  state.player.rot = 0;
  state.player.wiggleTimer = 0;
  state.player.singed = false;

  startOverlay.classList.add('hidden');
  gameOverOverlay.classList.add('hidden');
  liveScoreEl.classList.remove('hidden');
  liveScoreEl.textContent = '0';

  // Give an immediate upward hop so the player starts smoothly
  jump();
}

function jump() {
  if (state.phase !== 'playing') return;
  const cfg = DIFFICULTIES[state.difficulty];
  state.player.vy = cfg.jumpVel;
  state.player.wiggleTimer = 0.22;
  audio.playJump();

  // Spawn funny cartoon hop puff & motion lines under the tied-up character
  for (let i = 0; i < 5; i++) {
    state.puffs.push({
      x: state.player.x - 10 + (Math.random() - 0.5) * 16,
      y: state.player.y + 16 + (Math.random() - 0.5) * 8,
      vx: -40 - Math.random() * 55,
      vy: 30 + Math.random() * 45,
      r: 5 + Math.random() * 6,
      life: 0.28,
      maxLife: 0.28
    });
  }
}

function triggerElectrocution(originX, originY, cause) {
  if (state.phase !== 'playing') return;
  state.phase = 'shocking';
  state.deathCause = cause;
  state.shockTimer = state.shockDuration;
  state.shockOrigin = { x: originX, y: originY };
  state.shakeTimer = 0.78;
  state.shakePower = 11;
  state.flashAlpha = 0.75;
  state.flashColor = '#7df9ff';
  audio.playElectrocute();

  // Burst of electric yellow/cyan sparks
  for (let i = 0; i < 24; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 80 + Math.random() * 240;
    state.sparks.push({
      x: state.player.x,
      y: state.player.y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      color: i % 2 === 0 ? '#fff04d' : '#38e8ff',
      size: 3 + Math.random() * 4,
      life: 0.35 + Math.random() * 0.35,
      maxLife: 0.7
    });
  }
}

function showGameOver() {
  state.phase = 'gameover';
  state.gameOverStamp = performance.now();
  liveScoreEl.classList.add('hidden');
  audio.playGameOver();

  const prevBest = loadBest();
  const isNewBest = state.score > prevBest;
  if (isNewBest) {
    saveBest(state.score);
    state.best = state.score;
  }
  topHighPill.textContent = 'KỶ LỤC: ' + state.best;

  goScoreEl.textContent = state.score;
  goBestEl.textContent = state.best;
  newBestBadge.classList.toggle('hidden', !isNewBest);

  if (state.deathCause === 'ground') {
    goSubEl.textContent = 'Rơi trúng dây điện ngầm, giật tê tái!';
  } else if (state.deathCause === 'ceiling') {
    goSubEl.textContent = 'Bay cao quá chạm đường dây 500kV!';
  } else {
    goSubEl.textContent = 'Chạm cột điện cao thế, tóc dựng đứng luôn!';
  }

  // Assign cartoon medal based on score
  medalCircleEl.className = 'medal-circle';
  if (state.score >= 30) {
    medalCircleEl.classList.add('medal-volt');
    medalCircleEl.textContent = '⚡';
    medalNameEl.textContent = 'Vua Cao Áp';
  } else if (state.score >= 18) {
    medalCircleEl.classList.add('medal-gold');
    medalCircleEl.textContent = '🥇';
    medalNameEl.textContent = 'Huy Chương Vàng';
  } else if (state.score >= 10) {
    medalCircleEl.classList.add('medal-silver');
    medalCircleEl.textContent = '🥈';
    medalNameEl.textContent = 'Huy Chương Bạc';
  } else if (state.score >= 4) {
    medalCircleEl.classList.add('medal-bronze');
    medalCircleEl.textContent = '🥉';
    medalNameEl.textContent = 'Huy Chương Đồng';
  } else {
    medalCircleEl.classList.add('medal-none');
    medalCircleEl.textContent = '💨';
    medalNameEl.textContent = 'Tập Sự';
  }

  syncDifficultyUI();
  gameOverOverlay.classList.remove('hidden');
}

/* =======================================================================
   7. POLE SPAWNING & COLLISION DETECTION
   ======================================================================= */
function spawnPole() {
  const cfg = DIFFICULTIES[state.difficulty];
  const playableH = state.height - GROUND_HEIGHT;
  const minTop = 74;
  const maxTop = Math.max(minTop + 20, playableH - cfg.gap - 74);
  const gapTop = minTop + Math.random() * (maxTop - minTop);

  state.poles.push({
    x: state.width + 44,
    w: POLE_WIDTH,
    gapTop,
    gapBottom: gapTop + cfg.gap,
    passed: false,
    sparkSeed: Math.random() * 10
  });
}

function circleRectHit(cx, cy, r, rx, ry, rw, rh) {
  const closestX = Math.max(rx, Math.min(cx, rx + rw));
  const closestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return {
    hit: dx * dx + dy * dy < r * r,
    hitX: closestX,
    hitY: closestY
  };
}

/* =======================================================================
   8. 60FPS DELTA-TIME UPDATE LOOP
   ======================================================================= */
function update(dt) {
  state.time += dt;
  const cfg = DIFFICULTIES[state.difficulty];
  const playableH = state.height - GROUND_HEIGHT;

  // Parallax clouds always drift gently
  for (let i = 0; i < state.clouds.length; i++) {
    const c = state.clouds[i];
    c.x -= c.speed * dt;
    if (c.x < -100) {
      c.x = state.width + 90;
      c.y = 36 + Math.random() * (state.height * 0.36);
    }
  }

  // Decay screen shake & flash
  if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
  if (state.flashAlpha > 0) state.flashAlpha = Math.max(0, state.flashAlpha - dt * 2.4);

  // Update particles (jump puffs, electric sparks, singed smoke)
  updateParticles(dt);

  // Menu idle bobbing animation
  if (state.phase === 'menu') {
    state.groundOffset = (state.groundOffset + 85 * dt) % 48;
    state.houseOffset = (state.houseOffset + 22 * dt);
    state.player.y = playableH * 0.45 + Math.sin(state.time * 4.5) * 10;
    state.player.rot = Math.sin(state.time * 4.5) * 0.08;
    return;
  }

  // Active Flying Gameplay
  if (state.phase === 'playing') {
    state.groundOffset = (state.groundOffset + cfg.speed * dt) % 48;
    state.houseOffset += cfg.speed * 0.24 * dt;

    // Player gravity & tilt
    state.player.vy += cfg.gravity * dt;
    state.player.y += state.player.vy * dt;
    if (state.player.wiggleTimer > 0) state.player.wiggleTimer -= dt;

    const targetRot = state.player.vy < 0
      ? -0.42
      : Math.min(1.15, (state.player.vy / 520) * 1.15);
    state.player.rot += (targetRot - state.player.rot) * Math.min(1, dt * 12);

    // Spawn electric poles at steady intervals
    const lastPole = state.poles[state.poles.length - 1];
    if (!lastPole || state.width - lastPole.x >= cfg.spawnDist) {
      spawnPole();
    }

    // Move poles, check score & check collisions
    for (let i = state.poles.length - 1; i >= 0; i--) {
      const p = state.poles[i];
      p.x -= cfg.speed * dt;

      // Award point when passing center of pole
      if (!p.passed && p.x + p.w * 0.5 < state.player.x) {
        p.passed = true;
        state.score++;
        audio.playPoint();
        bumpLiveScore();
      }

      // Collision with top pole (including cross-arm tip)
      const topHit = circleRectHit(
        state.player.x, state.player.y, state.player.radius,
        p.x + 6, 0, p.w - 12, p.gapTop
      );
      if (topHit.hit) {
        triggerElectrocution(topHit.hitX, topHit.hitY, 'pole');
        return;
      }

      // Collision with bottom pole
      const botHit = circleRectHit(
        state.player.x, state.player.y, state.player.radius,
        p.x + 6, p.gapBottom, p.w - 12, playableH - p.gapBottom
      );
      if (botHit.hit) {
        triggerElectrocution(botHit.hitX, botHit.hitY, 'pole');
        return;
      }

      if (p.x + p.w < -40) state.poles.splice(i, 1);
    }

    // Collision with electrified ceiling wires or ground
    if (state.player.y - state.player.radius <= 14) {
      state.player.y = 14 + state.player.radius;
      triggerElectrocution(state.player.x, 8, 'ceiling');
      return;
    }
    if (state.player.y + state.player.radius >= playableH) {
      state.player.y = playableH - state.player.radius;
      triggerElectrocution(state.player.x, playableH, 'ground');
      return;
    }
  }

  // Electrocution Freeze & X-Ray Flicker Phase (~0.82s)
  if (state.phase === 'shocking') {
    state.shockTimer -= dt;
    // Periodic bright yellow/cyan strobe flash
    if (Math.random() < 0.35) {
      state.flashAlpha = 0.25;
      state.flashColor = Math.random() < 0.5 ? '#fff04d' : '#38e8ff';
    }
    if (state.shockTimer <= 0) {
      state.phase = 'falling';
      state.player.singed = true;
      state.player.vy = -210; // Comical little pop before tumbling down
    }
  }

  // Singed & Smoking Tumble Down Phase
  if (state.phase === 'falling') {
    state.player.vy += 1250 * dt;
    state.player.y += state.player.vy * dt;
    state.player.rot += 8.5 * dt;

    // Emit rising cartoon smoke puffs from frizzy singed hair
    if (Math.random() < 0.45) {
      state.smoke.push({
        x: state.player.x + (Math.random() - 0.5) * 14,
        y: state.player.y - 10,
        vx: (Math.random() - 0.5) * 28,
        vy: -55 - Math.random() * 35,
        r: 6 + Math.random() * 6,
        life: 0.65,
        maxLife: 0.65
      });
    }

    if (state.player.y + state.player.radius >= playableH) {
      state.player.y = playableH - state.player.radius;
      showGameOver();
    }
  }
}

function updateParticles(dt) {
  for (let i = state.puffs.length - 1; i >= 0; i--) {
    const p = state.puffs[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) state.puffs.splice(i, 1);
  }
  for (let i = state.sparks.length - 1; i >= 0; i--) {
    const s = state.sparks[i];
    s.life -= dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 420 * dt;
    if (s.life <= 0) state.sparks.splice(i, 1);
  }
  for (let i = state.smoke.length - 1; i >= 0; i--) {
    const sm = state.smoke[i];
    sm.life -= dt;
    sm.x += sm.vx * dt;
    sm.y += sm.vy * dt;
    sm.r += 10 * dt;
    if (sm.life <= 0) state.smoke.splice(i, 1);
  }
}
