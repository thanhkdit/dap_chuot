'use strict';

/* =======================================================================
   6. STAGE GENERATION (13x11 GRID, CRATES, POWER-UPS, PORTAL, ENEMIES)
   ======================================================================= */
function buildStage() {
  COLS = SOLO_COLS;
  ROWS = SOLO_ROWS;
  resizeCanvas();
  const cfg = DIFFICULTIES[state.difficulty];
  state.grid = Array.from({ length: ROWS }, () => new Uint8Array(COLS));
  state.hiddenItems = [];
  state.powerups = [];
  state.bombs = [];
  state.flames = [];
  state.enemies = [];
  state.shocks = [];
  state.particles = [];
  state.popups = [];
  state.deathTimer = 0;
  state.deathReason = '';
  state.timeLeft = cfg.stageTime;

  // Reset player position to top-left safe zone
  state.player.x = 1.5;
  state.player.y = 1.5;
  state.player.dir = 'down';
  state.player.invulnTimer = 1.2;
  state.player.shockTimer = 0;

  const cratePositions = [];
  const emptyEnemySpots = [];

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      // Outer border & even-even indestructible steel pillars
      if (r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1 || (r % 2 === 0 && c % 2 === 0)) {
        state.grid[r][c] = TILE_WALL;
        continue;
      }
      // Keep player spawn corner clear
      if ((r === 1 && c === 1) || (r === 1 && c === 2) || (r === 2 && c === 1)) {
        state.grid[r][c] = TILE_EMPTY;
        continue;
      }
      // Randomly place destructible wooden crates (~56% density)
      if (Math.random() < 0.56) {
        state.grid[r][c] = TILE_CRATE;
        cratePositions.push({ r, c });
      } else {
        state.grid[r][c] = TILE_EMPTY;
        if (r + c >= 6) emptyEnemySpots.push({ r, c });
      }
    }
  }

  // Hide Exit Portal under one random crate
  shuffleArray(cratePositions);
  const portalSpot = cratePositions.pop() || { r: ROWS - 2, c: COLS - 2 };
  state.portal = { r: portalSpot.r, c: portalSpot.c, revealed: false, open: false };

  // Hide Power-ups under crates
  const puTypes = ['bomb', 'fire', 'speed', 'shield', 'life'];
  const puWeights = [0.30, 0.30, 0.22, 0.11, 0.07];
  for (let i = 0; i < cratePositions.length; i++) {
    if (Math.random() < cfg.powerupChance) {
      state.hiddenItems.push({
        r: cratePositions[i].r,
        c: cratePositions[i].c,
        type: weightedPick(puTypes, puWeights)
      });
    }
  }

  // Spawn Enemies scaling with stage number
  shuffleArray(emptyEnemySpots);
  const totalEnemies = Math.min(9, 3 + state.stage);
  for (let i = 0; i < totalEnemies && i < emptyEnemySpots.length; i++) {
    const sp = emptyEnemySpots[i];
    let type = 'slime';
    if (state.stage >= 3 && i === totalEnemies - 1) {
      type = 'ghost';
    } else if (state.stage >= 2 && i % 2 === 1) {
      type = 'goblin';
    } else if (state.difficulty === 'hard' && i === 0) {
      type = 'goblin';
    }

    const baseSpeed = type === 'goblin' ? 2.55 : (type === 'ghost' ? 1.85 : 1.75);
    state.enemies.push({
      type,
      x: sp.c + 0.5,
      y: sp.r + 0.5,
      dir: ['up', 'down', 'left', 'right'][Math.floor(Math.random() * 4)],
      speed: baseSpeed * cfg.enemySpeedMult * (1 + (state.stage - 1) * 0.05),
      bob: Math.random() * Math.PI * 2,
      decisionTimer: 0
    });
  }

  updateHUD();
}

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
}

function weightedPick(items, weights) {
  let r = Math.random();
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[0];
}

/* =======================================================================
   7. GAME LIFECYCLE (START, PAUSE, STAGE CLEAR, GAME OVER)
   ======================================================================= */
function startGame(resetAll = true) {
  cleanupOnlineP2P();
  state.gameMode = 'solo';
  const cfg = DIFFICULTIES[state.difficulty];
  audio.unlock();
  audio.playUI();

  if (resetAll) {
    state.stage = 1;
    state.score = 0;
    state.player.lives = cfg.lives;
    state.player.maxBombs = 1;
    state.player.fireRange = 1;
    state.player.speedLevel = 1;
    state.player.shield = false;
  }

  state.phase = 'playing';
  hideAllOverlays();
  roundBanner.classList.remove('show');
  buildStage();
}

function hideAllOverlays() {
  startOverlay.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  stageClearOverlay.classList.add('hidden');
  gameOverOverlay.classList.add('hidden');
  waitOverlay.classList.add('hidden');
  vsRoundOverlay.classList.add('hidden');
  vsMatchEndOverlay.classList.add('hidden');
}

function togglePause() {
  if (state.gameMode === 'online') return; // Không tạm dừng giữa trận Online P2P
  if (state.phase === 'playing') {
    state.phase = 'paused';
    pauseOverlay.classList.remove('hidden');
    audio.playUI();
    updateHUD();
  } else if (state.phase === 'paused') {
    state.phase = 'playing';
    pauseOverlay.classList.add('hidden');
    audio.playUI();
    updateHUD();
  }
}

function openMenu(keepOnlineTab = false) {
  cleanupOnlineP2P();
  state.gameMode = 'solo';
  state.phase = 'menu';
  audio.playUI();
  hideAllOverlays();
  roundBanner.classList.remove('show');
  startOverlay.classList.remove('hidden');
  switchStartTab(keepOnlineTab ? 'online' : 'solo');
  syncDifficultyUI();
  updateHUD();
}

function switchStartTab(which) {
  const isOnline = which === 'online';
  tabSolo.classList.toggle('active', !isOnline);
  tabOnline.classList.toggle('active', isOnline);
  panelSolo.classList.toggle('hidden', isOnline);
  panelOnline.classList.toggle('hidden', !isOnline);
}

function triggerStageClear() {
  state.phase = 'stageclear';
  audio.playStageClear();

  const bonus = addScore(500 + Math.floor(state.timeLeft) * 5);
  const nextTheme = THEMES[state.stage % THEMES.length];

  scTitle.textContent = `QUA MÀN ${state.stage}!`;
  scSub.textContent = `Tuyệt vời! Chuẩn bị tiến vào Màn ${state.stage + 1}: ${nextTheme.name}!`;
  scBonus.textContent = '+' + bonus.toLocaleString('vi-VN');
  scScore.textContent = state.score.toLocaleString('vi-VN');

  updateHUD();
  stageClearOverlay.classList.remove('hidden');
}

function triggerGameOver(reasonText) {
  state.phase = 'gameover';
  audio.playGameOver();

  const best = getBest();
  const isNew = state.score > 0 && state.score >= best;
  goNewRecord.classList.toggle('hidden', !isNew);
  goReason.textContent = reasonText || `Bạn đã dừng chân tại Màn ${state.stage}!`;
  goScore.textContent = state.score.toLocaleString('vi-VN');
  goHigh.textContent = best.toLocaleString('vi-VN');

  syncDifficultyUI();
  updateHUD();
  gameOverOverlay.classList.remove('hidden');
}

/* =======================================================================
   8. BOMBS, EXPLOSIONS & CHAIN REACTIONS
   ======================================================================= */
function placeBomb() {
  if (state.phase !== 'playing') return;
  if (state.bombs.length >= state.player.maxBombs) return;

  const r = Math.floor(state.player.y);
  const c = Math.floor(state.player.x);
  if (state.bombs.some(b => b.r === r && b.c === c)) return;

  const cfg = DIFFICULTIES[state.difficulty];
  state.bombs.push({
    r,
    c,
    fuse: cfg.fuseTime,
    maxFuse: cfg.fuseTime,
    range: state.player.fireRange,
    passableByPlayer: true
  });
  audio.playBombDrop();
}

function detonateBomb(bomb) {
  const idx = state.bombs.indexOf(bomb);
  if (idx === -1) return;
  state.bombs.splice(idx, 1);

  audio.playExplosion();
  state.shakeTime = Math.max(state.shakeTime, 0.22);
  state.shakePower = Math.max(state.shakePower, 6.5);

  // Center flame
  addFlame(bomb.r, bomb.c, 'center');
  spawnPopupTile(bomb.c + 0.5, bomb.r + 0.3, 'BÙM!', '#ffeb3b', 18);

  const dirs = [
    { dr: -1, dc: 0, kind: 'v' },
    { dr: 1, dc: 0, kind: 'v' },
    { dr: 0, dc: -1, kind: 'h' },
    { dr: 0, dc: 1, kind: 'h' }
  ];

  for (let d = 0; d < dirs.length; d++) {
    const { dr, dc, kind } = dirs[d];
    for (let step = 1; step <= bomb.range; step++) {
      const nr = bomb.r + dr * step;
      const nc = bomb.c + dc * step;
      if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) break;

      const cell = state.grid[nr][nc];
      if (cell === TILE_WALL) break;

      // Chain reaction: trigger any other bomb hit by this blast!
      const otherBomb = state.bombs.find(b => b.r === nr && b.c === nc);
      if (otherBomb) {
        detonateBomb(otherBomb);
      }

      addFlame(nr, nc, kind);

      if (cell === TILE_CRATE) {
        state.grid[nr][nc] = TILE_EMPTY;
        addScore(20);
        spawnCrateDebris(nc + 0.5, nr + 0.5);

        // Reveal portal or hidden power-up
        if (state.portal.r === nr && state.portal.c === nc) {
          state.portal.revealed = true;
          if (state.portal.open) {
            spawnPopupTile(nc + 0.5, nr + 0.3, 'CỔNG ĐÃ MỞ!', '#76ff03', 17);
          }
        } else {
          const hiIdx = state.hiddenItems.findIndex(it => it.r === nr && it.c === nc);
          if (hiIdx !== -1) {
            const it = state.hiddenItems.splice(hiIdx, 1)[0];
            state.powerups.push({ r: it.r, c: it.c, type: it.type, bob: 0 });
          }
        }
        break; // Blast stops after destroying one wooden crate
      }
    }
  }
  updateHUD();
}

function addFlame(r, c, kind) {
  state.flames.push({ r, c, kind, life: 0.42, maxLife: 0.42 });
}

/* =======================================================================
   9. PLAYER MOVEMENT (CORNER-ASSIST), ENEMIES & COLLISIONS
   ======================================================================= */
const PLAYER_RAD = 0.32;

// Exact AABB overlap between player hitbox (at x, y) and grid tile (r, c)
function doesPlayerOverlapTile(x, y, r, c, extraMargin = 0) {
  const m = PLAYER_RAD + extraMargin;
  return (x + m > c) && (x - m < c + 1) && (y + m > r) && (y - m < r + 1);
}

function isPlayerTouchingTile(x, y, r, c) {
  return Math.floor(x - PLAYER_RAD) <= c && Math.floor(x + PLAYER_RAD) >= c &&
         Math.floor(y - PLAYER_RAD) <= r && Math.floor(y + PLAYER_RAD) >= r;
}

function isTileSolidForPlayer(r, c) {
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return true;
  if (state.grid[r][c] !== TILE_EMPTY) return true;
  const bomb = state.bombs.find(b => b.r === r && b.c === c);
  if (bomb) {
    // Never block the player on a bomb that is still passable OR currently touched by player
    if (bomb.passableByPlayer) return false;
    if (isPlayerTouchingTile(state.player.x, state.player.y, r, c)) return false;
    return true;
  }
  return false;
}

function canPlayerOccupy(x, y) {
  const minC = Math.floor(x - PLAYER_RAD);
  const maxC = Math.floor(x + PLAYER_RAD);
  const minR = Math.floor(y - PLAYER_RAD);
  const maxR = Math.floor(y + PLAYER_RAD);
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      if (isTileSolidForPlayer(r, c)) return false;
    }
  }
  return true;
}

function updatePlayer(dt) {
  const pl = state.player;
  if (pl.invulnTimer > 0) pl.invulnTimer = Math.max(0, pl.invulnTimer - dt);

  let dx = 0, dy = 0;
  if (state.keys.left) dx -= 1;
  if (state.keys.right) dx += 1;
  if (state.keys.up) dy -= 1;
  if (state.keys.down) dy += 1;

  if (dx !== 0 || dy !== 0) {
    if (Math.abs(dx) >= Math.abs(dy)) pl.dir = dx < 0 ? 'left' : 'right';
    else pl.dir = dy < 0 ? 'up' : 'down';

    const speed = 3.45 + (pl.speedLevel - 1) * 0.55;
    const len = Math.hypot(dx, dy);
    const stepX = (dx / len) * speed * dt;
    const stepY = (dy / len) * speed * dt;

    movePlayerAxis(stepX, 0);
    movePlayerAxis(0, stepY);
    pl.walkCycle += dt * 13;
  }

  // Solidify bomb ONLY after player's entire hitbox (+ margin) has completely exited the bomb tile
  for (let i = 0; i < state.bombs.length; i++) {
    const b = state.bombs[i];
    if (b.passableByPlayer && !doesPlayerOverlapTile(pl.x, pl.y, b.r, b.c, 0.03)) {
      b.passableByPlayer = false;
    }
  }

  // Collect revealed power-ups
  const pr = Math.floor(pl.y);
  const pc = Math.floor(pl.x);
  for (let i = state.powerups.length - 1; i >= 0; i--) {
    const pu = state.powerups[i];
    if (pu.r === pr && pu.c === pc) {
      state.powerups.splice(i, 1);
      applyPowerup(pu.type, pu.c + 0.5, pu.r + 0.3);
    }
  }

  // Enter open Exit Portal to clear stage
  if (state.portal.revealed && state.portal.open && state.portal.r === pr && state.portal.c === pc) {
    triggerStageClear();
  }
}

// Smooth axis movement with collision-safe corner-assist around pillars & bombs
function movePlayerAxis(dx, dy) {
  if (dx === 0 && dy === 0) return;
  const pl = state.player;
  const nx = pl.x + dx;
  const ny = pl.y + dy;

  if (canPlayerOccupy(nx, ny)) {
    pl.x = nx;
    pl.y = ny;
    return;
  }

  // Try partial sub-steps so player slides snugly up to walls instead of stopping early
  for (const frac of [0.5, 0.25]) {
    const sx = pl.x + dx * frac;
    const sy = pl.y + dy * frac;
    if (canPlayerOccupy(sx, sy)) {
      pl.x = sx;
      pl.y = sy;
      break;
    }
  }

  // Collision-safe Corner-Assist: smoothly nudge player around corners into adjacent open lane
  const snapSpeed = Math.abs(dx || dy) * 0.95;
  if (dx !== 0) {
    const targetCol = Math.floor(pl.x + dx + Math.sign(dx) * PLAYER_RAD);
    const baseR = Math.floor(pl.y);
    const candidates = [baseR, baseR - 1, baseR + 1];
    let bestDiff = Infinity;
    let bestSign = 0;

    for (let i = 0; i < candidates.length; i++) {
      const r = candidates[i];
      const diff = (r + 0.5) - pl.y;
      if (Math.abs(diff) > 0.01 && Math.abs(diff) <= 0.56 && !isTileSolidForPlayer(r, targetCol)) {
        if (Math.abs(diff) < bestDiff) {
          bestDiff = Math.abs(diff);
          bestSign = Math.sign(diff);
        }
      }
    }

    if (bestSign !== 0) {
      const nudgeY = pl.y + bestSign * Math.min(bestDiff, snapSpeed);
      if (canPlayerOccupy(pl.x, nudgeY)) {
        pl.y = nudgeY;
      }
    }
  } else if (dy !== 0) {
    const targetRow = Math.floor(pl.y + dy + Math.sign(dy) * PLAYER_RAD);
    const baseC = Math.floor(pl.x);
    const candidates = [baseC, baseC - 1, baseC + 1];
    let bestDiff = Infinity;
    let bestSign = 0;

    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      const diff = (c + 0.5) - pl.x;
      if (Math.abs(diff) > 0.01 && Math.abs(diff) <= 0.56 && !isTileSolidForPlayer(targetRow, c)) {
        if (Math.abs(diff) < bestDiff) {
          bestDiff = Math.abs(diff);
          bestSign = Math.sign(diff);
        }
      }
    }

    if (bestSign !== 0) {
      const nudgeX = pl.x + bestSign * Math.min(bestDiff, snapSpeed);
      if (canPlayerOccupy(nudgeX, pl.y)) {
        pl.x = nudgeX;
      }
    }
  }
}

function applyPowerup(type, tx, ty) {
  audio.playPowerup();
  addScore(50);

  if (type === 'bomb') {
    state.player.maxBombs = Math.min(6, state.player.maxBombs + 1);
    spawnPopupTile(tx, ty, 'BOM +1', '#38bdf8', 16);
  } else if (type === 'fire') {
    state.player.fireRange = Math.min(6, state.player.fireRange + 1);
    spawnPopupTile(tx, ty, 'LỬA +1', '#ff7043', 16);
  } else if (type === 'speed') {
    state.player.speedLevel = Math.min(5, state.player.speedLevel + 1);
    spawnPopupTile(tx, ty, 'TỐC ĐỘ!', '#fde047', 16);
  } else if (type === 'shield') {
    state.player.shield = true;
    spawnPopupTile(tx, ty, 'KHIÊN BẢO VỆ!', '#4ade80', 16);
  } else if (type === 'life') {
    state.player.lives = Math.min(5, state.player.lives + 1);
    spawnPopupTile(tx, ty, '+1 TIM!', '#fb7185', 17);
  }
  updateHUD();
}

function hurtPlayer(reason, isElectric = false, sourceEnemy = null) {
  const pl = state.player;
  if (pl.invulnTimer > 0 || state.deathTimer > 0) return;

  if (isElectric) {
    audio.playElectricShock();
    pl.shockTimer = 0.78;
    state.shakeTime = 0.38;
    state.shakePower = 8.5;
    spawnElectricSparks(pl.x, pl.y, 22);
    if (sourceEnemy) {
      state.shocks.push({
        x1: sourceEnemy.x,
        y1: sourceEnemy.y,
        x2: pl.x,
        y2: pl.y,
        life: 0.38,
        maxLife: 0.38
      });
    }
  } else {
    audio.playHit();
    state.shakeTime = 0.25;
    state.shakePower = 7;
  }

  if (pl.shield) {
    pl.shield = false;
    pl.invulnTimer = 1.6;
    spawnPopupTile(
      pl.x,
      pl.y - 0.35,
      isElectric ? '⚡ GIẬT VỠ KHIÊN!' : 'VỠ KHIÊN!',
      '#38e8ff',
      17
    );
    updateHUD();
    return;
  }

  pl.lives--;
  pl.invulnTimer = 2.0;
  spawnPopupTile(
    pl.x,
    pl.y - 0.35,
    isElectric ? '⚡ GIẬT ĐIỆN! -1 ❤️' : '-1 ❤️',
    isElectric ? '#fff04d' : '#ff5252',
    18
  );
  updateHUD();

  if (pl.lives <= 0) {
    if (isElectric) {
      // Let the hilarious X-ray electrocution animation play out briefly before Game Over modal
      state.deathTimer = 0.65;
      state.deathReason = reason;
    } else {
      triggerGameOver(reason);
    }
  }
}

function isTileSolidForEnemy(r, c, enemy) {
  if (r <= 0 || r >= ROWS - 1 || c <= 0 || c >= COLS - 1) return true;
  if (state.grid[r][c] === TILE_WALL) return true;
  if (state.grid[r][c] === TILE_CRATE && enemy.type !== 'ghost') return true;
  if (state.bombs.some(b => b.r === r && b.c === c)) return true;
  return false;
}

function updateEnemies(dt) {
  const dirVec = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const dirNames = ['up', 'down', 'left', 'right'];

  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const en = state.enemies[i];
    en.bob += dt * 9;
    en.decisionTimer -= dt;

    const [vx, vy] = dirVec[en.dir];
    const nx = en.x + vx * en.speed * dt;
    const ny = en.y + vy * en.speed * dt;
    const rad = 0.36;

    const checkC = Math.floor(nx + vx * rad);
    const checkR = Math.floor(ny + vy * rad);

    if (!isTileSolidForEnemy(checkR, checkC, en)) {
      en.x = nx;
      en.y = ny;

      // At tile centers, smart enemies can turn toward player or pick a new branch
      const nearCenter = Math.abs(en.x - (Math.floor(en.x) + 0.5)) < 0.08 &&
                         Math.abs(en.y - (Math.floor(en.y) + 0.5)) < 0.08;
      if (nearCenter && en.decisionTimer <= 0) {
        en.decisionTimer = 0.38;
        const er = Math.floor(en.y);
        const ec = Math.floor(en.x);
        const pr = Math.floor(state.player.y);
        const pc = Math.floor(state.player.x);

        // Goblin chases player when in line of sight
        if (en.type === 'goblin' && (er === pr || ec === pc)) {
          const wantDir = er === pr ? (pc < ec ? 'left' : 'right') : (pr < er ? 'up' : 'down');
          const [wx, wy] = dirVec[wantDir];
          if (!isTileSolidForEnemy(er + wy, ec + wx, en)) {
            en.dir = wantDir;
          }
        } else if (Math.random() < 0.25) {
          const opts = dirNames.filter(d => !isTileSolidForEnemy(er + dirVec[d][1], ec + dirVec[d][0], en));
          if (opts.length > 0) en.dir = opts[Math.floor(Math.random() * opts.length)];
        }
      }
    } else {
      // Pick a valid open direction
      const er = Math.floor(en.y);
      const ec = Math.floor(en.x);
      en.x = ec + 0.5;
      en.y = er + 0.5;
      const opts = dirNames.filter(d => !isTileSolidForEnemy(er + dirVec[d][1], ec + dirVec[d][0], en));
      if (opts.length > 0) en.dir = opts[Math.floor(Math.random() * opts.length)];
    }

    // Check collision with player -> Taser electrocution!
    if (Math.hypot(en.x - state.player.x, en.y - state.player.y) < 0.64) {
      // Face the taser directly toward the player on contact
      en.faceLeft = state.player.x < en.x;
      hurtPlayer('Bạn đã bị kẻ trích điện giật tê tái!', true, en);
      if (state.phase !== 'playing' || state.deathTimer > 0) return;
    }
  }

  // Open Exit Portal once all enemies are eliminated
  if (state.enemies.length === 0 && !state.portal.open) {
    state.portal.open = true;
    if (state.portal.revealed) {
      spawnPopupTile(state.portal.c + 0.5, state.portal.r + 0.3, 'CỔNG ĐÃ MỞ!', '#76ff03', 17);
    } else {
      spawnPopupTile(state.player.x, state.player.y - 0.45, 'HÃY ĐI TÌM CÁNH CỔNG!', '#38e8ff', 17);
    }
    updateHUD();
  }
}

/* =======================================================================
   10. PARTICLES & COMIC POPUPS
   ======================================================================= */
function spawnCrateDebris(tx, ty) {
  for (let i = 0; i < 10; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 1.2 + Math.random() * 2.8;
    state.particles.push({
      x: tx, y: ty,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 1.2,
      color: i % 2 === 0 ? '#e09a4b' : '#a65d1e',
      size: 4 + Math.random() * 4,
      life: 0.4, maxLife: 0.4
    });
  }
}

function spawnElectricSparks(tx, ty, count) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 1.8 + Math.random() * 4.2;
    state.particles.push({
      x: tx, y: ty,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 0.8,
      color: i % 2 === 0 ? '#38e8ff' : '#fff04d',
      size: 3.5 + Math.random() * 4,
      life: 0.45, maxLife: 0.45
    });
  }
}

function spawnPopupTile(tx, ty, text, color, size) {
  if (state.popups.length >= 16) state.popups.shift();
  state.popups.push({ x: tx, y: ty, text, color, size, life: 0.78, maxLife: 0.78 });
}
