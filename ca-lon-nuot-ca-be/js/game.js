'use strict';

/* =======================================================================
   5. SPAWNERS (11 CREATURES + 5 DIVERSE HAZARDS + BONUS PICKUPS)
   ======================================================================= */
function spawnFish(initial = false) {
  const cfg = DIFFICULTIES[state.difficulty];
  const pTier = PLAYER_TIERS[state.player.tierIdx].tier; // 1..5
  const isPredator = pTier < 5 && Math.random() < cfg.predRatio;

  let chosenTier;
  if (isPredator) {
    const minPred = Math.min(5, pTier + 1);
    const maxPred = Math.min(5, pTier + 2);
    chosenTier = minPred + Math.floor(Math.random() * (maxPred - minPred + 1));
  } else {
    const minPrey = Math.max(0, pTier - 2);
    const maxPrey = pTier;
    chosenTier = minPrey + Math.floor(Math.random() * (maxPrey - minPrey + 1));
  }

  const pool = CREATURE_SPECS.filter(s => s.tier === chosenTier);
  const spec = pool[Math.floor(Math.random() * pool.length)];

  const fromLeft = Math.random() < 0.5;
  const x = initial
    ? (Math.random() < 0.5 ? 40 + Math.random() * 220 : W - 40 - Math.random() * 220)
    : (fromLeft ? -spec.r - 28 : W + spec.r + 28);
  // Chickens & dogs love upper/mid pond; crabs love lower pond!
  let minY = SURFACE_Y + 34;
  let maxY = H - 48;
  if (spec.kind === 'chicken') maxY = SURFACE_Y + 210;
  else if (spec.kind === 'crab') minY = H - 170;

  const y = minY + Math.random() * Math.max(40, maxY - minY);
  const dir = fromLeft ? 1 : -1;
  const spd = spec.speed * (0.88 + Math.random() * 0.34);

  state.fishes.push({
    kind: spec.kind,
    tier: spec.tier,
    r: spec.r,
    xp: spec.xp,
    score: spec.score,
    body: spec.body,
    fin: spec.fin,
    belly: spec.belly,
    x, y,
    vx: dir * spd,
    vy: (Math.random() - 0.5) * 26,
    baseSpeed: spd,
    facing: dir,
    phase: Math.random() * Math.PI * 2,
    dangerAlert: false,
    zappedTimer: 0
  });
}

// 5 Rich Everyday Hazards: Poop, Electric Eel, Fishing Hook, Spiky Pufferfish, Sinking Volt Battery!
function spawnHazard() {
  const fromLeft = Math.random() < 0.5;
  const roll = Math.random();

  if (roll < 0.24) {
    // Electric Eel
    state.hazards.push({
      kind: 'eel',
      x: fromLeft ? -55 : W + 55,
      y: SURFACE_Y + 60 + Math.random() * (H - SURFACE_Y - 120),
      vx: (fromLeft ? 1 : -1) * (150 + Math.random() * 50),
      vy: 0,
      r: 20,
      facing: fromLeft ? 1 : -1,
      phase: Math.random() * Math.PI * 2
    });
  } else if (roll < 0.48) {
    // Floating Stinky Poop
    state.hazards.push({
      kind: 'poop',
      x: 70 + Math.random() * (W - 140),
      y: SURFACE_Y + 8,
      vx: (Math.random() - 0.5) * 42,
      vy: 42 + Math.random() * 24,
      r: 20,
      phase: Math.random() * Math.PI * 2
    });
  } else if (roll < 0.68) {
    // Sneaky Fishing Hook dangling from surface!
    state.hazards.push({
      kind: 'hook',
      x: 80 + Math.random() * (W - 160),
      y: SURFACE_Y,
      targetY: SURFACE_Y + 120 + Math.random() * 280,
      vx: 0,
      vy: 155,
      r: 17,
      stayTimer: 3.4 + Math.random() * 1.8,
      retracting: false,
      phase: Math.random() * Math.PI * 2
    });
  } else if (roll < 0.85) {
    // Spiky Pufferfish that puffs up periodically!
    state.hazards.push({
      kind: 'puffer',
      x: fromLeft ? -40 : W + 40,
      y: SURFACE_Y + 65 + Math.random() * (H - SURFACE_Y - 120),
      vx: (fromLeft ? 1 : -1) * (88 + Math.random() * 35),
      vy: 0,
      r: 24,
      puffed: false,
      facing: fromLeft ? 1 : -1,
      phase: Math.random() * Math.PI * 2
    });
  } else {
    // Sinking Leaky High-Voltage Car Battery!
    state.hazards.push({
      kind: 'battery',
      x: 70 + Math.random() * (W - 140),
      y: SURFACE_Y + 6,
      vx: (Math.random() - 0.5) * 30,
      vy: 64 + Math.random() * 25,
      r: 22,
      phase: Math.random() * Math.PI * 2
    });
  }
}

function spawnPickup() {
  const isSandal = Math.random() < 0.56;
  state.pickups.push({
    kind: isSandal ? 'sandal' : 'drumstick',
    x: 75 + Math.random() * (W - 150),
    y: SURFACE_Y + 8,
    vy: 56,
    r: 18,
    phase: Math.random() * Math.PI * 2
  });
}

/* =======================================================================
   6. GAME LIFECYCLE & INTERACTIONS
   ======================================================================= */
function startNewGame() {
  audio.unlock();
  audio.playPowerup();

  const cfg = DIFFICULTIES[state.difficulty];
  state.phase = 'playing';
  state.endless = false;
  state.score = 0;
  state.fishes = [];
  state.hazards = [];
  state.pickups = [];
  state.particles = [];
  state.starbursts = [];
  state.popups = [];
  state.fishSpawnTimer = 0.35;
  state.hazardTimer = cfg.hazardCD * 0.7;
  state.pickupTimer = 8.5;
  state.lastGrowthPct = -1;
  state.lastDashPct = -1;
  state.lastStatusKey = '';

  // Reset Electro-Fisher Boat
  state.fisher = {
    x: 180,
    vx: cfg.boatSpeed,
    facing: 1,
    dragDir: 1,
    state: 'patrol',
    timer: cfg.netCD * 0.75,
    netX: 180,
    netW: cfg.netW,
    netDepth: 0,
    netMaxDepth: H - SURFACE_Y - 58,
    warnMax: cfg.netWarn
  };

  const pl = state.player;
  pl.x = W / 2;
  pl.y = H / 2 + 50;
  pl.targetX = pl.x;
  pl.targetY = pl.y;
  pl.vx = 0;
  pl.vy = 0;
  pl.facing = 1;
  pl.tierIdx = 0;
  pl.xp = 0;
  pl.r = PLAYER_TIERS[0].r;
  pl.lives = cfg.lives;
  pl.maxLives = cfg.lives;
  pl.stamina = 100;
  pl.dashing = false;
  pl.chompTimer = 0;
  pl.invuln = 1.6;
  pl.shockTimer = 0;
  pl.stinkTimer = 0;
  pl.sandalBoost = 0;
  pl.combo = 0;
  pl.comboTimer = 0;

  for (let i = 0; i < 14; i++) spawnFish(true);

  overlayMenu.classList.add('hidden');
  overlayPause.classList.add('hidden');
  overlayEnd.classList.add('hidden');
  updateHUD();
  syncLiveBars();
}

function addScore(pts) {
  state.score += Math.round(pts * DIFFICULTIES[state.difficulty].scoreMult);
  if (state.score > state.best) {
    state.best = state.score;
    saveBest(state.best);
  }
}

function grantGrowth(xpGain, x, y, baseScore) {
  const pl = state.player;
  pl.combo++;
  pl.comboTimer = 2.0;
  const mult = Math.min(5, 1 + Math.floor(pl.combo / 3));
  const earned = baseScore * mult;
  addScore(earned);
  pl.xp += xpGain;
  pl.chompTimer = 0.16;

  audio.playChomp(pl.combo);
  addPopup(x, y - 14, mult > 1 ? `+${earned} (x${mult})` : `+${earned}`, mult >= 3 ? '#76ff03' : '#fff04d', mult >= 3);

  const curTier = PLAYER_TIERS[pl.tierIdx];
  if (pl.xp >= curTier.needXp) {
    if (pl.tierIdx < PLAYER_TIERS.length - 1) {
      pl.tierIdx++;
      const nextTier = PLAYER_TIERS[pl.tierIdx];
      pl.r = nextTier.r;
      pl.invuln = Math.max(pl.invuln, 1.3);
      audio.playEvolve();
      triggerShake(0.28, 7);
      spawnParticles(pl.x, pl.y, '#ffe600', 22, 220);
      spawnParticles(pl.x, pl.y, '#38bdf8', 14, 180);
      addStarburst(pl.x, pl.y - 24, `LÊN CẤP ${nextTier.tier}!!`, '#ffe600', '#dc2626');
    } else if (!state.endless) {
      audio.playEvolve();
      showEndScreen(true);
      return;
    }
  }
  updateHUD();
}

function hurtPlayer(cause) {
  const pl = state.player;
  if (pl.invuln > 0 || state.phase !== 'playing') return;

  pl.lives--;
  pl.invuln = 2.2;
  pl.combo = 0;
  pl.comboTimer = 0;

  if (cause === 'eel' || cause === 'net' || cause === 'battery') {
    pl.shockTimer = 0.7;
    audio.playShock();
    state.flashAlpha = 0.52;
    state.flashColor = '#38e8ff';
    spawnParticles(pl.x, pl.y, '#38e8ff', 20, 220);
    spawnParticles(pl.x, pl.y, '#fff04d', 14, 175);
    const msg = cause === 'net' ? 'DÍNH LƯỚI ĐIỆN!' : 'GIẬT LỘ XƯƠNG!';
    addStarburst(pl.x, pl.y - 20, msg, '#38e8ff', '#1b2234');
  } else if (cause === 'hook') {
    audio.playBiteHurt();
    state.flashAlpha = 0.35;
    state.flashColor = '#ff5252';
    spawnParticles(pl.x, pl.y, '#fde047', 16, 180);
    addStarburst(pl.x, pl.y - 20, 'DÍNH MÓC CÂU!!', '#ffe600', '#dc2626');
  } else if (cause === 'puffer') {
    audio.playBiteHurt();
    state.flashAlpha = 0.35;
    state.flashColor = '#facc15';
    spawnParticles(pl.x, pl.y, '#fde047', 16, 190);
    addStarburst(pl.x, pl.y - 20, 'CHÍCH GAI!!', '#ffe600', '#dc2626');
  } else {
    audio.playBiteHurt();
    state.flashAlpha = 0.35;
    state.flashColor = '#ff5252';
    spawnParticles(pl.x, pl.y, '#ff5252', 16, 190);
    addStarburst(pl.x, pl.y - 20, 'BỊ ĐỚP!!', '#ffe600', '#dc2626');
  }
  triggerShake(0.4, 10);
  updateHUD();

  if (pl.lives <= 0) {
    showEndScreen(false, cause);
  }
}

function showEndScreen(isWin, cause = 'predator') {
  state.phase = isWin ? 'won' : 'gameover';
  const curTier = PLAYER_TIERS[state.player.tierIdx];

  if (isWin) {
    endBanner.textContent = '🏆 XƯNG VƯƠNG AO LÀNG THÀNH CÔNG!';
    endBanner.style.background = 'linear-gradient(180deg, #22c55e, #15803d)';
    endTitle.textContent = 'VUA CÁ XÓM TRỌ ĐỘC TÔN!';
    endSub.textContent = 'Vượt qua cả lưới điện, cá sấu lẫn cá mập để lên đỉnh ao làng! Bơi tiếp cày kỷ lục vô tận chứ?';
    btnEndPrimary.textContent = '🔥 BƠI TIẾP CÀY ĐIỂM!';
    btnEndSecondary.textContent = '🔄 CHƠI VÁN MỚI';
  } else {
    audio.playGameOver();
    const reasons = {
      net: '⚡ DÍNH LƯỚI ĐIỆN CHÍCH CÁ!',
      eel: '⚡ BỊ LƯƠN ĐIỆN GIẬT KHÉT!',
      battery: '⚡ ĐỤNG BÌNH ẮC QUY RÒ ĐIỆN!',
      hook: '🪝 CẮN PHẢI MÓC CÂU LÊN DĨA!',
      puffer: '🐡 ĐỤNG CÁ NÓC GAI XÌ HƠI!',
      predator: '🐟 BỊ QUÁI VẬT AO LÀNG NUỐT CHỬNG!'
    };
    endBanner.textContent = reasons[cause] || reasons.predator;
    endBanner.style.background = '#ff4757';
    endTitle.textContent = 'LÊN MÂM NHẬU RỒI!';
    endSub.textContent = 'Quan sát ông chú chèo thuyền phía trên để né vùng lưới điện nhấp nháy nhé!';
    btnEndPrimary.textContent = '🔄 LẶN LẠI PHỤC THÙ';
    btnEndSecondary.textContent = '⚙️ ĐỔI ĐỘ KHÓ';
  }

  endTier.textContent = `Cấp ${curTier.tier}`;
  endScore.textContent = state.score.toLocaleString('en-US');
  endBest.textContent = state.best.toLocaleString('en-US');
  overlayEnd.classList.remove('hidden');
  updateHUD();
}

/* =======================================================================
   7. 60FPS UPDATE LOOP (WITH ELECTRO-FISHER NET STATE MACHINE)
   ======================================================================= */
function updateElectroFisher(dt, cfg, pl) {
  const fi = state.fisher;
  fi.netW = cfg.netW;
  const minBoatX = 76;
  const maxBoatX = W - 76;

  if (fi.state === 'patrol') {
    // Continuously row boat across the pond, steering dynamically toward player's half!
    const targetSpd = cfg.boatSpeed;
    if (Math.abs(pl.x - fi.x) > 150) {
      fi.facing = pl.x > fi.x ? 1 : -1;
    }
    fi.vx = fi.facing * targetSpd;
    fi.x += fi.vx * dt;
    if (fi.x <= minBoatX) { fi.x = minBoatX; fi.facing = 1; }
    if (fi.x >= maxBoatX) { fi.x = maxBoatX; fi.facing = -1; }
    fi.netX = fi.x;

    fi.timer -= dt;
    if (fi.timer <= 0) {
      fi.state = 'warn';
      fi.warnMax = cfg.netWarn;
      fi.timer = cfg.netWarn;
      // Pick horizontal drag direction toward where the player is swimming!
      fi.dragDir = pl.x >= fi.x ? 1 : -1;
      if (fi.x < 170) fi.dragDir = 1;
      if (fi.x > W - 170) fi.dragDir = -1;
      fi.facing = fi.dragDir;
      fi.netX = fi.x;
      fi.netDepth = 0;
      fi.netMaxDepth = (H - SURFACE_Y) * (0.64 + Math.random() * 0.28);
      audio.playNetWarn();
      addPopup(fi.netX, SURFACE_Y + 34, '⚠️ THUYỀN SẮP QUÉT LƯỚI ĐIỆN!', '#fff04d', true);
    }
  } else if (fi.state === 'warn') {
    // Boat drifts gently in drag direction while telegraphing the net!
    fi.vx = fi.dragDir * (cfg.dragSpeed * 0.45);
    fi.x = Math.max(minBoatX, Math.min(maxBoatX, fi.x + fi.vx * dt));
    fi.netX = fi.x;
    fi.timer -= dt;
    if (fi.timer <= 0) {
      fi.state = 'drop';
      audio.playNetCast();
      triggerShake(0.2, 5);
    }
  } else if (fi.state === 'drop') {
    // Boat keeps moving while plunging the net down!
    fi.vx = fi.dragDir * cfg.dragSpeed;
    fi.x += fi.vx * dt;
    if (fi.x <= minBoatX) { fi.x = minBoatX; fi.dragDir = 1; fi.facing = 1; }
    if (fi.x >= maxBoatX) { fi.x = maxBoatX; fi.dragDir = -1; fi.facing = -1; }
    fi.netX = fi.x;

    fi.netDepth += 780 * dt;
    if (fi.netDepth >= fi.netMaxDepth) {
      fi.netDepth = fi.netMaxDepth;
      fi.state = 'active';
      fi.timer = cfg.netActive;
    }
  } else if (fi.state === 'active') {
    // Boat rows & drags the live electrified net horizontally across the pond!
    fi.vx = fi.dragDir * cfg.dragSpeed;
    fi.x += fi.vx * dt;
    if (fi.x <= minBoatX) { fi.x = minBoatX; fi.dragDir = 1; fi.facing = 1; }
    if (fi.x >= maxBoatX) { fi.x = maxBoatX; fi.dragDir = -1; fi.facing = -1; }
    fi.netX = fi.x;

    fi.timer -= dt;
    if (fi.timer <= 0) {
      fi.state = 'retract';
    }
  } else if (fi.state === 'retract') {
    fi.vx = fi.facing * (cfg.boatSpeed * 0.65);
    fi.x += fi.vx * dt;
    if (fi.x <= minBoatX) { fi.x = minBoatX; fi.facing = 1; }
    if (fi.x >= maxBoatX) { fi.x = maxBoatX; fi.facing = -1; }
    fi.netX = fi.x;

    fi.netDepth -= 520 * dt;
    if (fi.netDepth <= 0) {
      fi.netDepth = 0;
      fi.state = 'patrol';
      fi.timer = cfg.netCD * (0.82 + Math.random() * 0.36);
    }
  }

  // Electric Net live hazard check during 'drop' and 'active' phases!
  if (fi.state === 'drop' || fi.state === 'active') {
    const halfW = fi.netW * 0.46;
    const topY = SURFACE_Y;
    const botY = SURFACE_Y + fi.netDepth;

    for (let i = 0; i < state.fishes.length; i++) {
      const f = state.fishes[i];
      if (Math.abs(f.x - fi.netX) < halfW && f.y > topY && f.y < botY) {
        f.zappedTimer = 0.35;
      }
    }

    if (pl.invuln <= 0 && Math.abs(pl.x - fi.netX) < halfW + pl.r * 0.45 && pl.y > topY && pl.y < botY + pl.r * 0.3) {
      hurtPlayer('net');
    }
  }
}

function update(dt) {
  state.time += dt;

  // Ambient clouds & bubbles
  for (let i = 0; i < state.clouds.length; i++) {
    const c = state.clouds[i];
    c.x += c.v * dt;
    if (c.x > W + 70) c.x = -70;
  }
  for (let i = 0; i < state.bubbles.length; i++) {
    const b = state.bubbles[i];
    b.y -= b.vy * dt;
    b.x += Math.sin(state.time * 2.5 + b.wobble) * 12 * dt;
    if (b.y < SURFACE_Y + 4) {
      b.y = H - 8;
      b.x = Math.random() * W;
    }
  }

  if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
  if (state.flashAlpha > 0) state.flashAlpha = Math.max(0, state.flashAlpha - dt * 2.6);

  // Update FX
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.starbursts.length - 1; i >= 0; i--) {
    state.starbursts[i].life -= dt;
    if (state.starbursts[i].life <= 0) state.starbursts.splice(i, 1);
  }
  for (let i = state.popups.length - 1; i >= 0; i--) {
    state.popups[i].y -= 40 * dt;
    state.popups[i].life -= dt;
    if (state.popups[i].life <= 0) state.popups.splice(i, 1);
  }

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

  const cfg = DIFFICULTIES[state.difficulty];
  const pl = state.player;
  const pTierInfo = PLAYER_TIERS[pl.tierIdx];

  if (pl.invuln > 0) pl.invuln = Math.max(0, pl.invuln - dt);
  if (pl.shockTimer > 0) pl.shockTimer = Math.max(0, pl.shockTimer - dt);
  if (pl.stinkTimer > 0) pl.stinkTimer = Math.max(0, pl.stinkTimer - dt);
  if (pl.sandalBoost > 0) pl.sandalBoost = Math.max(0, pl.sandalBoost - dt);
  if (pl.chompTimer > 0) pl.chompTimer = Math.max(0, pl.chompTimer - dt);
  if (pl.comboTimer > 0) {
    pl.comboTimer -= dt;
    if (pl.comboTimer <= 0) pl.combo = 0;
  }

  // Dash Stamina
  const wantsDash = (state.pointerDown || state.touchDash || state.keys.Space || state.keys.ShiftLeft || state.keys.ShiftRight) && pl.stinkTimer <= 0;
  if (wantsDash && pl.stamina > 6) {
    pl.dashing = true;
    pl.stamina = Math.max(0, pl.stamina - 44 * dt);
    if (Math.random() < 0.35) {
      spawnParticles(pl.x - pl.facing * pl.r, pl.y, '#e0f2fe', 1, 55);
    }
  } else {
    pl.dashing = false;
    pl.stamina = Math.min(100, pl.stamina + 25 * dt);
  }

  // Smooth Swimming Physics
  const speedMult = (pl.sandalBoost > 0 ? 1.38 : 1.0) * (pl.dashing ? 1.56 : 1.0) * (pl.stinkTimer > 0 ? 0.54 : 1.0);
  const maxSpd = pTierInfo.speed * speedMult;

  let kx = 0, ky = 0;
  if (state.keys.ArrowLeft || state.keys.KeyA) kx -= 1;
  if (state.keys.ArrowRight || state.keys.KeyD) kx += 1;
  if (state.keys.ArrowUp || state.keys.KeyW) ky -= 1;
  if (state.keys.ArrowDown || state.keys.KeyS) ky += 1;
  if (state.joy && (state.joy.x !== 0 || state.joy.y !== 0)) {
    kx += state.joy.x;
    ky += state.joy.y;
  }

  if (kx !== 0 || ky !== 0) {
    pl.usingMouse = false;
    const len = Math.hypot(kx, ky);
    const scale = len > 1 ? (1 / len) : 1;
    pl.vx += (kx * scale * maxSpd - pl.vx) * Math.min(1, dt * 11);
    pl.vy += (ky * scale * maxSpd - pl.vy) * Math.min(1, dt * 11);
  } else if (pl.usingMouse) {
    const dx = pl.targetX - pl.x;
    const dy = pl.targetY - pl.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 6) {
      const sp = Math.min(maxSpd, dist * 6.5);
      pl.vx += ((dx / dist) * sp - pl.vx) * Math.min(1, dt * 12);
      pl.vy += ((dy / dist) * sp - pl.vy) * Math.min(1, dt * 12);
    } else {
      pl.vx *= Math.max(0, 1 - dt * 10);
      pl.vy *= Math.max(0, 1 - dt * 10);
    }
  } else {
    pl.vx *= Math.max(0, 1 - dt * 6);
    pl.vy *= Math.max(0, 1 - dt * 6);
  }

  pl.x += pl.vx * dt;
  pl.y += pl.vy * dt;
  if (Math.abs(pl.vx) > 12) pl.facing = pl.vx >= 0 ? 1 : -1;

  pl.x = Math.max(pl.r + 6, Math.min(W - pl.r - 6, pl.x));
  pl.y = Math.max(SURFACE_Y + pl.r + 4, Math.min(H - pl.r - 12, pl.y));

  // Update Electro-Fisher Boat & Electric Net!
  updateElectroFisher(dt, cfg, pl);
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

  // Spawn Creatures, Hazards & Pickups
  state.fishSpawnTimer -= dt;
  if (state.fishSpawnTimer <= 0 && state.fishes.length < cfg.maxFish) {
    spawnFish(false);
    state.fishSpawnTimer = 0.48 + Math.random() * 0.42;
  }
  state.hazardTimer -= dt;
  if (state.hazardTimer <= 0 && state.hazards.length < cfg.maxHazards) {
    spawnHazard();
    state.hazardTimer = cfg.hazardCD * (0.78 + Math.random() * 0.42);
  }
  state.pickupTimer -= dt;
  if (state.pickupTimer <= 0 && state.pickups.length < 2) {
    spawnPickup();
    state.pickupTimer = 10.0 + Math.random() * 5.0;
  }

  // Update Creatures (Pass 1: movement & AI)
  const pTier = pTierInfo.tier;
  for (let i = state.fishes.length - 1; i >= 0; i--) {
    const f = state.fishes[i];
    if (f.zappedTimer > 0) {
      f.zappedTimer = Math.max(0, f.zappedTimer - dt);
      f.x += (Math.random() - 0.5) * 4;
      continue;
    }
    const dx = pl.x - f.x;
    const dy = pl.y - f.y;
    const dist = Math.hypot(dx, dy) || 1;
    const canEat = f.tier <= pTier;

    f.dangerAlert = !canEat && dist < 195;

    if (pl.sandalBoost > 0 && dist < 215) {
      if (canEat) {
        f.vx += (dx / dist) * 520 * dt;
        f.vy += (dy / dist) * 520 * dt;
      } else {
        f.vx -= (dx / dist) * 500 * dt;
        f.vy -= (dy / dist) * 500 * dt;
      }
    } else if (!canEat && dist < 215 && pl.invuln <= 0) {
      const chase = 195 * cfg.chaseAggro;
      f.vx += (dx / dist) * chase * dt;
      f.vy += (dy / dist) * chase * dt;
    } else if (canEat && dist < 115 && (pl.dashing || f.kind === 'shrimp' || f.kind === 'tadpole')) {
      f.vx -= (dx / dist) * 165 * dt;
      f.vy -= (dy / dist) * 165 * dt;
    } else {
      f.vy += Math.sin(state.time * 2.4 + f.phase) * 34 * dt;
    }

    const maxFSpd = f.baseSpeed * (pl.sandalBoost > 0 ? 1.85 : 1.42);
    const curSpd = Math.hypot(f.vx, f.vy) || 1;
    if (curSpd > maxFSpd) {
      f.vx = (f.vx / curSpd) * maxFSpd;
      f.vy = (f.vy / curSpd) * maxFSpd;
    }

    f.x += f.vx * dt;
    f.y += f.vy * dt;
    if (Math.abs(f.vx) > 8) f.facing = f.vx >= 0 ? 1 : -1;

    if (f.y < SURFACE_Y + f.r + 6) { f.y = SURFACE_Y + f.r + 6; f.vy = Math.abs(f.vy); }
    if (f.y > H - f.r - 14) { f.y = H - f.r - 14; f.vy = -Math.abs(f.vy); }

    if (f.x < -f.r - 85 || f.x > W + f.r + 85) {
      state.fishes.splice(i, 1);
    }
  }

  // Creature Collisions (Pass 2)
  for (let i = state.fishes.length - 1; i >= 0; i--) {
    const f = state.fishes[i];
    const dist = Math.hypot(f.x - pl.x, f.y - pl.y);
    if (f.tier <= pTier) {
      if (dist < pl.r + f.r * 0.85) {
        spawnParticles(f.x, f.y, f.body, 9, 150);
        state.fishes.splice(i, 1);
        grantGrowth(f.xp, f.x, f.y, f.score);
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
      }
    } else if (f.zappedTimer <= 0) {
      if (pl.sandalBoost <= 0 && dist < (pl.r + f.r) * 0.74) {
        hurtPlayer('predator');
        break;
      }
    }
  }

  // Update & Collide 5 Hazard Types
  for (let i = state.hazards.length - 1; i >= 0; i--) {
    const hz = state.hazards[i];
    if (hz.kind === 'hook') {
      if (!hz.retracting) {
        if (hz.y < hz.targetY) {
          hz.y = Math.min(hz.targetY, hz.y + hz.vy * dt);
        } else {
          hz.stayTimer -= dt;
          hz.y = hz.targetY + Math.sin(state.time * 4 + hz.phase) * 7;
          if (hz.stayTimer <= 0) hz.retracting = true;
        }
      } else {
        hz.y -= 210 * dt;
        if (hz.y <= SURFACE_Y - 12) { state.hazards.splice(i, 1); continue; }
      }
    } else if (hz.kind === 'puffer') {
      hz.x += hz.vx * dt;
      hz.y += Math.sin(state.time * 2.5 + hz.phase) * 32 * dt;
      hz.puffed = Math.sin(state.time * 2.4 + hz.phase) > 0.05;
      hz.r = hz.puffed ? 31 : 19;
      if (hz.x < -70 || hz.x > W + 70) { state.hazards.splice(i, 1); continue; }
    } else {
      hz.x += hz.vx * dt;
      hz.y += hz.vy * dt;
      if (hz.kind === 'eel') {
        hz.y += Math.sin(state.time * 5.8 + hz.phase) * 58 * dt;
      }
      if (hz.x < -90 || hz.x > W + 90 || hz.y > H + 40) {
        state.hazards.splice(i, 1);
        continue;
      }
    }

    if (Math.hypot(hz.x - pl.x, hz.y - pl.y) < pl.r + hz.r * 0.76) {
      if (hz.kind === 'poop') {
        if (pl.sandalBoost > 0) {
          spawnParticles(hz.x, hz.y, '#854d0e', 14, 180);
          addStarburst(hz.x, hz.y, 'CHÁT!!', '#ffe600', '#dc2626');
        } else {
          pl.stinkTimer = 2.2;
          audio.playStink();
          spawnParticles(hz.x, hz.y, '#a3e635', 14, 140);
          addPopup(pl.x, pl.y - 24, '💩 THỐI QUÁ! BƠI CHẬM!', '#bef264', true);
        }
        state.hazards.splice(i, 1);
      } else if (hz.kind === 'puffer' && !hz.puffed && pl.tierIdx >= 2) {
        // Unpuffed pufferfish can be eaten by Tier 3+!
        spawnParticles(hz.x, hz.y, '#fde047', 12, 160);
        state.hazards.splice(i, 1);
        grantGrowth(40, hz.x, hz.y, 190);
      } else {
        if (pl.sandalBoost <= 0) {
          const cause = hz.kind;
          state.hazards.splice(i, 1);
          hurtPlayer(cause);
          break;
        }
      }
    }
  }

  // Update & Collect Pickups
  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const pk = state.pickups[i];
    pk.y += pk.vy * dt;
    pk.x += Math.sin(state.time * 3 + pk.phase) * 24 * dt;
    if (pk.y > H + 30) {
      state.pickups.splice(i, 1);
      continue;
    }
    if (Math.hypot(pk.x - pl.x, pk.y - pl.y) < pl.r + pk.r + 6) {
      if (pk.kind === 'sandal') {
        pl.sandalBoost = 5.2;
        pl.stinkTimer = 0;
        pl.stamina = 100;
        audio.playPowerup();
        spawnParticles(pk.x, pk.y, '#facc15', 18, 190);
        addStarburst(pk.x, pk.y, 'SIÊU DÉP 5s!', '#ffe600', '#dc2626');
      } else {
        audio.playPowerup();
        spawnParticles(pk.x, pk.y, '#fb923c', 12, 160);
        grantGrowth(60, pk.x, pk.y, 200);
        addPopup(pk.x, pk.y - 30, '🍗 ĐÙI GÀ +XP!', '#fde047');
      }
      state.pickups.splice(i, 1);
    }
  }

  syncLiveBars();
}
