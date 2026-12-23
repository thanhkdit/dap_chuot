'use strict';

/* =======================================================================
   CANDY MATCH-3 ENGINE:
   - Match 3 / 4 (Striped) / L-T (Wrapped 3x3) / 5 (Color Bomb)
   - All Special + Special Combos (Cross, Mega 3x3 Cross, 5x5 Bomb, Rainbow)
   - Gravity Cascades, Jelly & Icing Crackers, Auto-Hint, Deadlock Shuffle
   ======================================================================= */
function makeCandy(r, c, color, special) {
  return {
    uid: game.nextCandyUid++,
    color,                     // 0..5 (or -1 for color-bomb)
    special: special || 'none', // 'none', 'striped-h', 'striped-v', 'wrapped', 'color-bomb'
    x: cellCenterX(c),
    y: cellCenterY(r),
    targetX: cellCenterX(c),
    targetY: cellCenterY(r),
    vy: 0,
    scaleX: 1,
    scaleY: 1,
    popping: false,
    popTimer: 0,
    spawnBounce: 0
  };
}

function isPlayableCell(r, c) {
  if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return false;
  return !game.blocked[r][c] && game.icing[r][c] === 0 && game.choco[r][c] === 0;
}

function canSwapCell(r, c) {
  return isPlayableCell(r, c) && game.locked[r][c] === 0 && game.grid[r][c] !== null;
}

function randomColor(numColors) {
  return Math.floor(Math.random() * numColors);
}

// FX Spawners
function spawnParticle(p) {
  if (particles.length >= MAX_PARTICLES) particles.shift();
  particles.push(p);
}

function spawnCandyBurst(x, y, colorHex, count) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 65 + Math.random() * 175;
    spawnParticle({
      x, y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 45,
      r: 3.5 + Math.random() * 4.5,
      life: 0.34 + Math.random() * 0.24,
      maxLife: 0.58,
      color: i % 3 === 0 ? '#ffffff' : colorHex,
      gravity: 440,
      kind: i % 4 === 0 ? 'star' : 'crumb'
    });
  }
}

function spawnShockwave(x, y, maxR, color) {
  spawnParticle({
    x, y, vx: 0, vy: 0, r: 10, maxR: maxR || 90,
    life: 0.32, maxLife: 0.32, color: color || '#fde047', gravity: 0, kind: 'ring'
  });
}

function spawnBeam(x1, y1, x2, y2, color, width, kind) {
  if (beams.length >= MAX_BEAMS) beams.shift();
  beams.push({
    x1, y1, x2, y2,
    color: color || '#fde047',
    width: width || 22,
    kind: kind || 'laser', // 'laser' or 'lightning'
    life: 0.30,
    maxLife: 0.30
  });
}

function spawnPopup(x, y, text, color) {
  if (popups.length > 26) popups.shift();
  popups.push({
    x, y, text,
    color: color || '#fff9c4',
    life: 0.72,
    maxLife: 0.72
  });
}

function spawnStarburst(x, y, text, scale) {
  if (starbursts.length >= MAX_STARBURSTS) starbursts.shift();
  starbursts.push({
    x: Math.max(95, Math.min(BOARD_LOGICAL - 95, x)),
    y: Math.max(75, Math.min(BOARD_LOGICAL - 75, y)),
    text,
    scale: scale || 1,
    life: 0.85,
    maxLife: 0.85,
    rot: (Math.random() - 0.5) * 0.24
  });
}

function triggerShake(mag, dur) {
  if (mag > game.shakeMag) game.shakeMag = mag;
  if (dur > game.shakeTimer) game.shakeTimer = dur;
}

// Stage Initialization
function startStage(idx) {
  game.stageIdx = idx;
  game.selectedMenuIdx = idx;
  saveData.lastStage = idx;
  writeSave(saveData);

  const stage = STAGES[idx];
  game.mode = 'playing';
  game.phase = 'idle';
  game.score = 0;
  game.movesLeft = stage.moves;
  game.hammersLeft = stage.hammers;
  game.hammerMode = false;
  game.combo = 0;
  game.maxCombo = 1;
  game.idleTime = 0;
  game.phaseTimer = 0;
  game.crushTimer = 0;
  game.shakeTimer = 0;
  game.shakeMag = 0;
  game.selected = null;
  game.dragStart = null;
  game.swapAnim = null;
  game.lastSwapCells = [];
  game.hintPair = null;
  game.collected = {};
  particles.length = 0;
  beams.length = 0;
  popups.length = 0;
  starbursts.length = 0;

  // Build matrices from stage layout
  game.grid = [];
  game.blocked = [];
  game.icing = [];
  game.jelly = [];
  game.locked = [];
  game.choco = [];
  game.initialJellyCount = 0;
  game.totalJellyLeft = 0;
  game.totalIcingLeft = 0;
  game.totalLockLeft = 0;
  game.totalChocoLeft = 0;
  game.chocoBrokenThisTurn = false;
  game.turnActionTaken = false;

  for (let r = 0; r < GRID_SIZE; r++) {
    game.grid[r] = [];
    game.blocked[r] = [];
    game.icing[r] = [];
    game.jelly[r] = [];
    game.locked[r] = [];
    game.choco[r] = [];
    const rowStr = stage.layout[r];
    for (let c = 0; c < GRID_SIZE; c++) {
      const ch = rowStr[c];
      game.blocked[r][c] = (ch === 'X');
      const ic = (ch === 'I' || ch === 'J') ? 1
        : ((ch === 'B' || ch === 'D' || ch === 'F') ? 2
        : ((ch === 'T' || ch === 'E') ? 3 : 0));
      const j = (ch === '1' || ch === 'J' || ch === 'K' || ch === 'H') ? 1
        : ((ch === '2' || ch === 'D' || ch === 'E' || ch === 'Q' || ch === 'V') ? 2
        : ((ch === '3' || ch === 'F' || ch === 'W') ? 3 : 0));
      const lk = (ch === 'L' || ch === 'K' || ch === 'Q' || ch === 'W') ? 1 : 0;
      const cho = (ch === 'C' || ch === 'H' || ch === 'V') ? 1 : 0;
      game.icing[r][c] = ic;
      game.jelly[r][c] = j;
      game.locked[r][c] = lk;
      game.choco[r][c] = cho;
      if (j > 0) {
        game.totalJellyLeft++;
        game.initialJellyCount++;
      }
      if (ic > 0) game.totalIcingLeft++;
      if (lk > 0) game.totalLockLeft++;
      if (cho > 0) game.totalChocoLeft++;
      game.grid[r][c] = null;
    }
  }

  fillInitialBoardNoMatches(stage.colors);
  syncHammerUI();

  menuOverlay.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  resultOverlay.classList.add('hidden');

  game.hudCache = { stage: '', moves: -1, score: -1, goal: '', hammers: -1, starPct: -1 };
  updateHUD(true);
}

function fillInitialBoardNoMatches(numColors) {
  for (let attempt = 0; attempt < 40; attempt++) {
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (!isPlayableCell(r, c)) {
          game.grid[r][c] = null;
          continue;
        }
        let col = randomColor(numColors);
        for (let tries = 0; tries < 20; tries++) {
          const left2 = c >= 2 && game.grid[r][c - 1] && game.grid[r][c - 2]
            && game.grid[r][c - 1].color === col && game.grid[r][c - 2].color === col;
          const up2 = r >= 2 && game.grid[r - 1][c] && game.grid[r - 2][c]
            && game.grid[r - 1][c].color === col && game.grid[r - 2][c].color === col;
          if (!left2 && !up2) break;
          col = (col + 1) % numColors;
        }
        const candy = makeCandy(r, c, col, 'none');
        // Gentle staggered drop-in at stage start
        candy.y = cellCenterY(r) - 180 - r * 26 - c * 10;
        game.grid[r][c] = candy;
      }
    }
    if (findValidMove()) {
      game.phase = 'falling';
      return;
    }
  }
  ensureValidMoveOnBoard(numColors);
  game.phase = 'falling';
}

// =======================================================================
// MATCH DETECTION (3, 4 STRIPED, L/T WRAPPED, 5 COLOR BOMB)
// =======================================================================
function findMatchClusters() {
  const runs = [];

  // Horizontal runs
  for (let r = 0; r < GRID_SIZE; r++) {
    let c = 0;
    while (c < GRID_SIZE) {
      const a = game.grid[r][c];
      if (!a || a.color < 0) { c++; continue; }
      let len = 1;
      while (c + len < GRID_SIZE && game.grid[r][c + len] && game.grid[r][c + len].color === a.color) {
        len++;
      }
      if (len >= 3) {
        const cells = [];
        for (let k = 0; k < len; k++) cells.push({ r, c: c + k });
        runs.push({ dir: 'h', color: a.color, len, cells });
      }
      c += len;
    }
  }

  // Vertical runs
  for (let c = 0; c < GRID_SIZE; c++) {
    let r = 0;
    while (r < GRID_SIZE) {
      const a = game.grid[r][c];
      if (!a || a.color < 0) { r++; continue; }
      let len = 1;
      while (r + len < GRID_SIZE && game.grid[r + len][c] && game.grid[r + len][c].color === a.color) {
        len++;
      }
      if (len >= 3) {
        const cells = [];
        for (let k = 0; k < len; k++) cells.push({ r: r + k, c });
        runs.push({ dir: 'v', color: a.color, len, cells });
      }
      r += len;
    }
  }

  if (runs.length === 0) return [];

  // Merge intersecting runs of the same color into clusters (detects L & T shapes!)
  const used = new Array(runs.length).fill(false);
  const clusters = [];

  for (let i = 0; i < runs.length; i++) {
    if (used[i]) continue;
    used[i] = true;
    const queue = [runs[i]];
    const groupRuns = [runs[i]];
    const cellMap = new Map();
    runs[i].cells.forEach(p => cellMap.set(p.r + ',' + p.c, p));

    while (queue.length > 0) {
      const cur = queue.shift();
      for (let j = 0; j < runs.length; j++) {
        if (used[j] || runs[j].color !== cur.color) continue;
        const intersects = runs[j].cells.some(p => cellMap.has(p.r + ',' + p.c));
        if (intersects) {
          used[j] = true;
          groupRuns.push(runs[j]);
          queue.push(runs[j]);
          runs[j].cells.forEach(p => cellMap.set(p.r + ',' + p.c, p));
        }
      }
    }

    const cells = Array.from(cellMap.values());
    let maxH = 0, maxV = 0;
    let hasH = false, hasV = false;
    for (let k = 0; k < groupRuns.length; k++) {
      if (groupRuns[k].dir === 'h') { hasH = true; maxH = Math.max(maxH, groupRuns[k].len); }
      else { hasV = true; maxV = Math.max(maxV, groupRuns[k].len); }
    }

    let spawnSpecial = 'none';
    if (maxH >= 5 || maxV >= 5) {
      spawnSpecial = 'color-bomb';
    } else if (hasH && hasV) {
      spawnSpecial = 'wrapped';
    } else if (maxH === 4) {
      spawnSpecial = 'striped-v'; // Candy Crush convention: 4 horizontal -> vertical stripe (or H/V!)
    } else if (maxV === 4) {
      spawnSpecial = 'striped-h';
    }

    // Choose anchor cell for special spawn (prefer unlocked swapped cell, never locked!)
    let anchor = null;
    for (let s = 0; s < game.lastSwapCells.length; s++) {
      const sw = game.lastSwapCells[s];
      if (cellMap.has(sw.r + ',' + sw.c) && game.locked[sw.r][sw.c] === 0) {
        anchor = { r: sw.r, c: sw.c };
        break;
      }
    }
    if (!anchor) {
      const unlockedCells = cells.filter(p => game.locked[p.r][p.c] === 0);
      if (unlockedCells.length > 0) {
        anchor = unlockedCells[Math.floor(unlockedCells.length / 2)];
      } else {
        spawnSpecial = 'none';
        anchor = cells[0];
      }
    }

    clusters.push({
      color: runs[i].color,
      cells,
      spawnSpecial,
      anchor
    });
  }

  return clusters;
}

// =======================================================================
// PLAYER SWAP & SPECIAL + SPECIAL COMBO LOGIC
// =======================================================================
function attemptSwap(r1, c1, r2, c2) {
  if (game.mode !== 'playing' || game.phase !== 'idle') return;
  if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;
  if (!canSwapCell(r1, c1) || !canSwapCell(r2, c2)) return;

  game.selected = null;
  game.hintPair = null;
  game.idleTime = 0;
  game.lastSwapCells = [{ r: r1, c: c1 }, { r: r2, c: c2 }];

  audio.playSwap();
  game.swapAnim = { r1, c1, r2, c2, t: 0, dur: 0.16, reverse: false };
  game.phase = 'swapping';
}

function isSpecialComboPair(a, b) {
  if (!a || !b) return false;
  if (a.special === 'color-bomb' || b.special === 'color-bomb') return true;
  return a.special !== 'none' && b.special !== 'none';
}

function finalizeSwap() {
  const { r1, c1, r2, c2 } = game.swapAnim;
  const a = game.grid[r1][c1];
  const b = game.grid[r2][c2];

  // Perform grid swap
  game.grid[r1][c1] = b;
  game.grid[r2][c2] = a;
  if (a) { a.x = cellCenterX(c2); a.y = cellCenterY(r2); a.targetX = a.x; a.targetY = a.y; }
  if (b) { b.x = cellCenterX(c1); b.y = cellCenterY(r1); b.targetX = b.x; b.targetY = b.y; }

  // Case 1: Special + Special (or Color Bomb + Any!)
  if (isSpecialComboPair(a, b)) {
    game.movesLeft = Math.max(0, game.movesLeft - 1);
    game.turnActionTaken = true;
    game.chocoBrokenThisTurn = false;
    game.combo = 1;
    executeSpecialCombo(r1, c1, r2, c2);
    updateHUD(false);
    return;
  }

  // Case 2: Standard Match-3+ check
  const clusters = findMatchClusters();
  if (clusters.length > 0) {
    game.movesLeft = Math.max(0, game.movesLeft - 1);
    game.turnActionTaken = true;
    game.chocoBrokenThisTurn = false;
    game.combo = 0;
    resolveClusters(clusters);
    updateHUD(false);
  } else {
    // Invalid move -> swap back smoothly!
    game.grid[r1][c1] = a;
    game.grid[r2][c2] = b;
    audio.playInvalid();
    game.swapAnim = { r1, c1, r2, c2, t: 0, dur: 0.15, reverse: true };
    game.phase = 'reverting';
  }
}

function executeSpecialCombo(r1, c1, r2, c2) {
  const cA = game.grid[r1][c1];
  const cB = game.grid[r2][c2];
  const toClear = new Set();
  const key = (r, c) => r + ',' + c;
  toClear.add(key(r1, c1));
  toClear.add(key(r2, c2));

  const sA = cA.special;
  const sB = cB.special;
  const cx = cellCenterX(c2);
  const cy = cellCenterY(r2);

  if (sA === 'color-bomb' && sB === 'color-bomb') {
    // RAINBOW SUPERNOVA — CLEAR ENTIRE BOARD!!
    audio.playRainbowZap();
    audio.playBombBoom();
    triggerShake(10, 0.45);
    spawnShockwave(BOARD_LOGICAL * 0.5, BOARD_LOGICAL * 0.5, 360, '#fde047');
    spawnStarburst(BOARD_LOGICAL * 0.5, BOARD_LOGICAL * 0.5, 'SIÊU NỔ CẦU VỒNG!!', 1.35);
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (!game.blocked[r][c]) toClear.add(key(r, c));
      }
    }
  } else if (sA === 'color-bomb' || sB === 'color-bomb') {
    const bombPos = sA === 'color-bomb' ? { r: r1, c: c1 } : { r: r2, c: c2 };
    const other = sA === 'color-bomb' ? cB : cA;
    const targetCol = other.color >= 0 ? other.color : randomColor(STAGES[game.stageIdx].colors);
    const upgradeSpec = other.special; // 'none', 'striped-h'/'v', or 'wrapped'

    audio.playRainbowZap();
    triggerShake(6.5, 0.32);
    const bx = cellCenterX(bombPos.c);
    const by = cellCenterY(bombPos.r);
    spawnStarburst(bx, by, upgradeSpec !== 'none' ? 'COMBO CẦU VỒNG!!' : 'TỈA SẠCH MÀU!', 1.15);

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = game.grid[r][c];
        if (cell && cell.color === targetCol) {
          if (game.locked[r][c] === 0) {
            if (upgradeSpec === 'striped-h' || upgradeSpec === 'striped-v') {
              cell.special = ((r + c) % 2 === 0) ? 'striped-h' : 'striped-v';
            } else if (upgradeSpec === 'wrapped') {
              cell.special = 'wrapped';
            }
          }
          spawnBeam(bx, by, cellCenterX(c), cellCenterY(r), CANDIES[targetCol].fill, 7, 'lightning');
          toClear.add(key(r, c));
        }
      }
    }
  } else if ((sA === 'striped-h' || sA === 'striped-v') && (sB === 'striped-h' || sB === 'striped-v')) {
    // CROSS BLAST (FULL ROW + FULL COL)
    audio.playStripeBlast();
    triggerShake(6, 0.25);
    spawnBeam(BOARD_PAD, cy, BOARD_LOGICAL - BOARD_PAD, cy, '#fef08a', 26, 'laser');
    spawnBeam(cx, BOARD_PAD, cx, BOARD_LOGICAL - BOARD_PAD, '#38bdf8', 26, 'laser');
    spawnStarburst(cx, cy, 'CHÉO CHỚP!!', 1.1);
    for (let k = 0; k < GRID_SIZE; k++) {
      if (!game.blocked[r2][k]) toClear.add(key(r2, k));
      if (!game.blocked[k][c2]) toClear.add(key(k, c2));
    }
  } else if (sA === 'wrapped' && sB === 'wrapped') {
    // MASSIVE 5x5 BOMB!
    audio.playBombBoom();
    triggerShake(9, 0.38);
    spawnShockwave(cx, cy, 190, '#ff6b2b');
    spawnStarburst(cx, cy, 'ĐẠI BOM 5×5!!', 1.25);
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const nr = r2 + dr, nc = c2 + dc;
        if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE && !game.blocked[nr][nc]) {
          toClear.add(key(nr, nc));
        }
      }
    }
  } else {
    // STRIPED + WRAPPED = GIANT 3-ROW + 3-COL MEGA CROSS BLAST!
    audio.playStripeBlast();
    audio.playBombBoom();
    triggerShake(8.5, 0.35);
    spawnStarburst(cx, cy, 'SIÊU TIA 3×3!!', 1.25);
    for (let d = -1; d <= 1; d++) {
      const rr = r2 + d, cc = c2 + d;
      if (rr >= 0 && rr < GRID_SIZE) {
        spawnBeam(BOARD_PAD, cellCenterY(rr), BOARD_LOGICAL - BOARD_PAD, cellCenterY(rr), '#fde047', 24, 'laser');
        for (let k = 0; k < GRID_SIZE; k++) if (!game.blocked[rr][k]) toClear.add(key(rr, k));
      }
      if (cc >= 0 && cc < GRID_SIZE) {
        spawnBeam(cellCenterX(cc), BOARD_PAD, cellCenterX(cc), BOARD_LOGICAL - BOARD_PAD, '#f472b6', 24, 'laser');
        for (let k = 0; k < GRID_SIZE; k++) if (!game.blocked[k][cc]) toClear.add(key(k, cc));
      }
    }
  }

  // Trigger chain detonation for any additional specials inside toClear
  detonateCellSet(toClear, new Map());
}

function resolveClusters(clusters) {
  game.combo++;
  if (game.combo > game.maxCombo) game.maxCombo = game.combo;

  const toClear = new Set();
  const spawns = new Map(); // "r,c" -> { color, special }
  const key = (r, c) => r + ',' + c;

  let avgX = 0, avgY = 0, cnt = 0;

  for (let i = 0; i < clusters.length; i++) {
    const cl = clusters[i];
    for (let j = 0; j < cl.cells.length; j++) {
      const p = cl.cells[j];
      toClear.add(key(p.r, p.c));
      avgX += cellCenterX(p.c);
      avgY += cellCenterY(p.r);
      cnt++;
    }
    if (cl.spawnSpecial !== 'none') {
      spawns.set(key(cl.anchor.r, cl.anchor.c), {
        color: cl.spawnSpecial === 'color-bomb' ? -1 : cl.color,
        special: cl.spawnSpecial
      });
    }
  }

  if (cnt > 0 && game.combo >= 2) {
    const praise = COMBO_PRAISE[Math.min(COMBO_PRAISE.length - 1, game.combo)];
    spawnStarburst(avgX / cnt, avgY / cnt - 12, praise + ` x${game.combo}`, Math.min(1.3, 0.9 + game.combo * 0.09));
  }

  detonateCellSet(toClear, spawns);
}

// BFS Chain Detonation of all matched & triggered special candies
function detonateCellSet(initialKeys, spawnsMap) {
  const visited = new Set();
  const queue = Array.from(initialKeys);
  const key = (r, c) => r + ',' + c;
  const icingHit = new Set();
  const chocoHit = new Set();
  const lockHit = new Set();

  while (queue.length > 0) {
    const k = queue.shift();
    if (visited.has(k)) continue;
    visited.add(k);

    const [r, c] = k.split(',').map(Number);
    if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE || game.blocked[r][c]) continue;

    // Direct hit on icing cracker (e.g. from striped/bomb blast)
    if (game.icing[r][c] > 0) {
      icingHit.add(k);
      continue;
    }

    // Direct hit on spreading chocolate
    if (game.choco[r][c] > 0) {
      chocoHit.add(k);
      continue;
    }

    // Check adjacent icing crackers & spreading chocolate to crack/melt them!
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (let d = 0; d < 4; d++) {
      const nr = r + dirs[d][0], nc = c + dirs[d][1];
      if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
        if (game.icing[nr][nc] > 0) icingHit.add(key(nr, nc));
        if (game.choco[nr][nc] > 0) chocoHit.add(key(nr, nc));
      }
    }

    // Sugar cage lock absorbs 1 hit to unlock the candy inside!
    if (game.locked[r][c] > 0) {
      lockHit.add(k);
      continue;
    }

    const candy = game.grid[r][c];
    if (!candy) continue;

    // Trigger special candy effects unless this exact cell is just being spawned fresh
    if (!spawnsMap.has(k) && candy.special !== 'none') {
      const cx = cellCenterX(c);
      const cy = cellCenterY(r);
      const colHex = candy.color >= 0 ? CANDIES[candy.color].fill : '#fde047';

      if (candy.special === 'striped-h') {
        audio.playStripeBlast();
        triggerShake(4, 0.16);
        spawnBeam(BOARD_PAD, cy, BOARD_LOGICAL - BOARD_PAD, cy, colHex, 20, 'laser');
        for (let cc = 0; cc < GRID_SIZE; cc++) {
          if (!game.blocked[r][cc]) queue.push(key(r, cc));
        }
      } else if (candy.special === 'striped-v') {
        audio.playStripeBlast();
        triggerShake(4, 0.16);
        spawnBeam(cx, BOARD_PAD, cx, BOARD_LOGICAL - BOARD_PAD, colHex, 20, 'laser');
        for (let rr = 0; rr < GRID_SIZE; rr++) {
          if (!game.blocked[rr][c]) queue.push(key(rr, c));
        }
      } else if (candy.special === 'wrapped') {
        audio.playBombBoom();
        triggerShake(5.5, 0.22);
        spawnShockwave(cx, cy, 110, colHex);
        spawnStarburst(cx, cy, 'BÙM NGỌT!', 0.92);
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr, nc = c + dc;
            if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE && !game.blocked[nr][nc]) {
              queue.push(key(nr, nc));
            }
          }
        }
      } else if (candy.special === 'color-bomb') {
        audio.playRainbowZap();
        triggerShake(5.5, 0.24);
        const pickCol = randomColor(STAGES[game.stageIdx].colors);
        for (let rr = 0; rr < GRID_SIZE; rr++) {
          for (let cc = 0; cc < GRID_SIZE; cc++) {
            if (game.grid[rr][cc] && game.grid[rr][cc].color === pickCol) {
              spawnBeam(cx, cy, cellCenterX(cc), cellCenterY(rr), CANDIES[pickCol].fill, 6, 'lightning');
              queue.push(key(rr, cc));
            }
          }
        }
      }
    }
  }

  // Apply destruction, scoring, jelly stripping & special spawns
  let poppedCount = 0;
  let pointsEarned = 0;
  const comboMul = 1 + (Math.max(1, game.combo) - 1) * 0.45;

  visited.forEach(k => {
    const [r, c] = k.split(',').map(Number);
    if (game.blocked[r][c] || game.icing[r][c] > 0 || game.choco[r][c] > 0 || game.locked[r][c] > 0) return;

    // Strip 1 layer of jelly if present!
    if (game.jelly[r][c] > 0) {
      const prevLayer = game.jelly[r][c];
      game.jelly[r][c]--;
      if (game.jelly[r][c] === 0) game.totalJellyLeft = Math.max(0, game.totalJellyLeft - 1);
      pointsEarned += Math.round(120 * comboMul);
      const jColor = prevLayer >= 3 ? '#facc15' : (prevLayer === 2 ? '#f472b6' : '#38bdf8');
      spawnCandyBurst(cellCenterX(c), cellCenterY(r), jColor, 6);
    }

    const candy = game.grid[r][c];
    if (spawnsMap.has(k)) {
      const sp = spawnsMap.get(k);
      const created = makeCandy(r, c, sp.color, sp.special);
      created.scaleX = 1.4;
      created.scaleY = 1.4;
      game.grid[r][c] = created;
      audio.playSpecialCreate();
      spawnShockwave(cellCenterX(c), cellCenterY(r), 55, '#fde047');
      pointsEarned += Math.round(180 * comboMul);
    } else if (candy) {
      if (candy.color >= 0) {
        game.collected[candy.color] = (game.collected[candy.color] || 0) + 1;
      }
      const colHex = candy.color >= 0 ? CANDIES[candy.color].fill : '#fde047';
      spawnCandyBurst(cellCenterX(c), cellCenterY(r), colHex, 7);
      candy.popping = true;
      candy.popTimer = 0.17;
      poppedCount++;
      pointsEarned += Math.round(60 * comboMul);
    }
  });

  // Unlock hit sugar cages (Lồng Đường)
  lockHit.forEach(k => {
    const [r, c] = k.split(',').map(Number);
    if (game.locked[r][c] > 0) {
      game.locked[r][c]--;
      if (game.locked[r][c] === 0) {
        game.totalLockLeft = Math.max(0, game.totalLockLeft - 1);
      }
      pointsEarned += Math.round(140 * comboMul);
      poppedCount++;
      const cell = game.grid[r][c];
      if (cell) {
        cell.scaleX = 1.28;
        cell.scaleY = 0.8;
      }
      spawnCandyBurst(cellCenterX(c), cellCenterY(r), '#f59e0b', 10);
      spawnPopup(cellCenterX(c), cellCenterY(r), 'MỞ KHÓA!', '#fde047');
    }
  });

  // Melt hit spreading chocolate (Sô-cô-la Lan Rộng)
  chocoHit.forEach(k => {
    const [r, c] = k.split(',').map(Number);
    if (game.choco[r][c] > 0) {
      game.choco[r][c] = 0;
      game.totalChocoLeft = Math.max(0, game.totalChocoLeft - 1);
      game.chocoBrokenThisTurn = true;
      pointsEarned += Math.round(180 * comboMul);
      poppedCount++;
      spawnCandyBurst(cellCenterX(c), cellCenterY(r), '#7c2d12', 11);
      spawnPopup(cellCenterX(c), cellCenterY(r), 'TAN CHOCO!', '#f0abfc');
    }
  });

  // Smash hit icing crackers (1-HP Bánh Quy, 2-HP Sô-cô-la, 3-HP Bánh Băng!)
  icingHit.forEach(k => {
    const [r, c] = k.split(',').map(Number);
    if (game.icing[r][c] > 0) {
      game.icing[r][c]--;
      if (game.icing[r][c] === 0) {
        game.totalIcingLeft = Math.max(0, game.totalIcingLeft - 1);
        pointsEarned += 160;
        spawnCandyBurst(cellCenterX(c), cellCenterY(r), '#fde68a', 11);
        spawnPopup(cellCenterX(c), cellCenterY(r), 'VỠ BÁNH!', '#fde047');
      } else if (game.icing[r][c] === 2) {
        pointsEarned += 120;
        spawnCandyBurst(cellCenterX(c), cellCenterY(r), '#38bdf8', 10);
        spawnPopup(cellCenterX(c), cellCenterY(r), 'RẠN BĂNG!', '#bae6fd');
      } else {
        pointsEarned += 110;
        spawnCandyBurst(cellCenterX(c), cellCenterY(r), '#78350f', 9);
        spawnPopup(cellCenterX(c), cellCenterY(r), 'NỨT BÁNH!', '#fdba74');
      }
      poppedCount++;
    }
  });

  if (poppedCount > 0) {
    audio.playPop(game.combo);
  }

  if (pointsEarned > 0) {
    game.score += pointsEarned;
    // Show floating score popup near first cleared cell
    const first = Array.from(visited)[0];
    if (first) {
      const [fr, fc] = first.split(',').map(Number);
      spawnPopup(cellCenterX(fc), cellCenterY(fr) - 8, '+' + pointsEarned, game.combo >= 2 ? '#fde047' : '#ffffff');
    }
  }

  game.phase = 'popping';
  game.phaseTimer = 0.17;
  updateHUD(false);
}

// Hammer Booster (Smash any single cell!)
function toggleHammerMode() {
  if (game.mode !== 'playing' || game.hammersLeft <= 0) return;
  game.hammerMode = !game.hammerMode;
  audio.playClick();
  syncHammerUI();
}

function syncHammerUI() {
  btnHammer.classList.toggle('active-tool', game.hammerMode);
  hammerBanner.classList.toggle('hidden', !game.hammerMode);
}

function useHammerAt(r, c) {
  if (!game.hammerMode || game.hammersLeft <= 0 || game.phase !== 'idle') return;
  if (game.blocked[r][c]) return;
  if (!game.grid[r][c] && game.icing[r][c] === 0 && game.choco[r][c] === 0) return;

  game.hammersLeft--;
  game.hammerMode = false;
  syncHammerUI();
  game.turnActionTaken = true;
  game.chocoBrokenThisTurn = false;
  game.combo = 1;
  audio.playBombBoom();
  triggerShake(5, 0.2);
  spawnStarburst(cellCenterX(c), cellCenterY(r), 'BỐP!!', 0.95);

  // Hammer breaks sugar cage AND smashes the candy inside!
  if (game.locked[r][c] > 0) {
    game.locked[r][c] = 0;
    game.totalLockLeft = Math.max(0, game.totalLockLeft - 1);
    spawnCandyBurst(cellCenterX(c), cellCenterY(r), '#f59e0b', 10);
    spawnPopup(cellCenterX(c), cellCenterY(r) - 18, 'PHÁ LỒNG!', '#fde047');
  }

  const set = new Set([r + ',' + c]);
  detonateCellSet(set, new Map());
  updateHUD(false);
}

// =======================================================================
// GRAVITY FALL & REFILL
// =======================================================================
function applyGravityAndRefill() {
  const numColors = STAGES[game.stageIdx].colors;
  let moved = false;

  // Clear finished popping candies first
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (game.grid[r][c] && game.grid[r][c].popping) {
        game.grid[r][c] = null;
      }
    }
  }

  // Column by column gravity (flows cleanly past blocked 'X' or icing 'I' obstacles!)
  for (let c = 0; c < GRID_SIZE; c++) {
    for (let r = GRID_SIZE - 1; r >= 0; r--) {
      if (!isPlayableCell(r, c) || game.grid[r][c] !== null) continue;
      // Search upward for an existing unlocked candy to drop down
      let found = -1;
      for (let up = r - 1; up >= 0; up--) {
        if (game.grid[up][c] !== null && game.locked[up][c] === 0) {
          found = up;
          break;
        }
      }
      if (found >= 0) {
        const candy = game.grid[found][c];
        game.grid[r][c] = candy;
        game.grid[found][c] = null;
        candy.targetX = cellCenterX(c);
        candy.targetY = cellCenterY(r);
        moved = true;
      }
    }

    // Fill remaining empty playable cells in this column from above the top!
    let spawnIdx = 0;
    for (let r = GRID_SIZE - 1; r >= 0; r--) {
      if (!isPlayableCell(r, c) || game.grid[r][c] !== null) continue;
      spawnIdx++;
      const candy = makeCandy(r, c, randomColor(numColors), 'none');
      candy.y = BOARD_PAD - spawnIdx * CELL_SIZE - 12;
      candy.targetY = cellCenterY(r);
      game.grid[r][c] = candy;
      moved = true;
    }
  }

  game.phase = moved ? 'falling' : 'idle';
  if (!moved) afterBoardSettled();
}

// =======================================================================
// VALID MOVE FINDER (FOR AUTO-HINT & DEADLOCK SHUFFLE)
// =======================================================================
function findValidMove() {
  const dirs = [[0, 1], [1, 0]];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (!canSwapCell(r, c)) continue;
      for (let d = 0; d < dirs.length; d++) {
        const nr = r + dirs[d][0], nc = c + dirs[d][1];
        if (!canSwapCell(nr, nc)) continue;

        const a = game.grid[r][c];
        const b = game.grid[nr][nc];
        if (isSpecialComboPair(a, b)) return [{ r, c }, { r: nr, c: nc }];

        // Test temporary swap
        game.grid[r][c] = b;
        game.grid[nr][nc] = a;
        const ok = hasMatchAt(r, c) || hasMatchAt(nr, nc);
        game.grid[r][c] = a;
        game.grid[nr][nc] = b;
        if (ok) return [{ r, c }, { r: nr, c: nc }];
      }
    }
  }
  return null;
}

function hasMatchAt(r, c) {
  const cell = game.grid[r][c];
  if (!cell || cell.color < 0) return false;
  const col = cell.color;
  // Horizontal count
  let h = 1;
  for (let cc = c - 1; cc >= 0 && game.grid[r][cc] && game.grid[r][cc].color === col; cc--) h++;
  for (let cc = c + 1; cc < GRID_SIZE && game.grid[r][cc] && game.grid[r][cc].color === col; cc++) h++;
  if (h >= 3) return true;
  // Vertical count
  let v = 1;
  for (let rr = r - 1; rr >= 0 && game.grid[rr][c] && game.grid[rr][c].color === col; rr--) v++;
  for (let rr = r + 1; rr < GRID_SIZE && game.grid[rr][c] && game.grid[rr][c].color === col; rr++) v++;
  return v >= 3;
}

function ensureValidMoveOnBoard(numColors) {
  if (findValidMove()) return;
  // Plant a guaranteed swappable L-trio on unlocked normal cells without creating an instant match
  const patterns = [
    [[0, 0], [0, 1], [1, 2]],
    [[0, 0], [0, 1], [-1, 2]],
    [[0, 0], [1, 0], [2, 1]],
    [[0, 0], [1, 0], [2, -1]],
    [[0, 0], [0, 2], [1, 1]],
    [[0, 0], [2, 0], [1, 1]]
  ];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      for (let p = 0; p < patterns.length; p++) {
        const pts = patterns[p].map(([dr, dc]) => ({ r: r + dr, c: c + dc }));
        if (!pts.every(pt => canSwapCell(pt.r, pt.c) && game.grid[pt.r][pt.c].special === 'none')) continue;
        // Also ensure the cell being swapped into is swappable
        const target = p < 2 ? { r, c: c + 2 } : (p < 4 ? { r: r + 2, c } : (p === 4 ? { r, c: c + 1 } : { r: r + 1, c }));
        if (!canSwapCell(target.r, target.c)) continue;
        for (let col = 0; col < numColors; col++) {
          const saved = pts.map(pt => game.grid[pt.r][pt.c].color);
          pts.forEach(pt => { game.grid[pt.r][pt.c].color = col; });
          if (findMatchClusters().length === 0 && findValidMove()) return;
          pts.forEach((pt, idx) => { game.grid[pt.r][pt.c].color = saved[idx]; });
        }
      }
    }
  }
}

function shuffleBoard() {
  const coords = [];
  const colors = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const cell = game.grid[r][c];
      if (cell && cell.special === 'none' && game.locked[r][c] === 0) {
        coords.push({ r, c });
        colors.push(cell.color);
      }
    }
  }
  const numColors = STAGES[game.stageIdx].colors;
  for (let tries = 0; tries < 30; tries++) {
    for (let i = colors.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = colors[i]; colors[i] = colors[j]; colors[j] = tmp;
    }
    for (let i = 0; i < coords.length; i++) {
      const { r, c } = coords[i];
      game.grid[r][c].color = colors[i];
      game.grid[r][c].scaleX = 1.25;
      game.grid[r][c].scaleY = 0.78;
    }
    if (findMatchClusters().length === 0 && findValidMove()) break;
    // Fallback re-roll colors if needed
    if (tries > 15) {
      for (let i = 0; i < colors.length; i++) colors[i] = randomColor(numColors);
    }
  }
  if (!findValidMove()) {
    ensureValidMoveOnBoard(numColors);
  }
  spawnStarburst(BOARD_LOGICAL * 0.5, BOARD_LOGICAL * 0.5, 'XÁO BÀN KẸO!', 1.1);
  audio.playSpecialCreate();
}

// =======================================================================
// STAGE OBJECTIVE CHECK & END-OF-STAGE SUGAR CRUSH BONUS
// =======================================================================
function isStageGoalMet() {
  const stage = STAGES[game.stageIdx];
  if (stage.goalType === 'score') {
    return game.score >= stage.targetScore;
  }
  if (stage.goalType === 'jelly') {
    return game.totalJellyLeft === 0;
  }
  if (stage.goalType === 'icing') {
    return game.totalIcingLeft === 0;
  }
  if (stage.goalType === 'choco') {
    return game.totalChocoLeft === 0;
  }
  if (stage.goalType === 'collect') {
    for (const k in stage.collectTargets) {
      if ((game.collected[Number(k)] || 0) < stage.collectTargets[k]) return false;
    }
    return true;
  }
  if (stage.goalType === 'mixed') {
    if (game.initialJellyCount > 0 && game.totalJellyLeft > 0) return false;
    if (stage.requireIcing && game.totalIcingLeft > 0) return false;
    if (stage.requireChoco && game.totalChocoLeft > 0) return false;
    if (stage.collectTargets) {
      for (const k in stage.collectTargets) {
        if ((game.collected[Number(k)] || 0) < stage.collectTargets[k]) return false;
      }
    }
    return true;
  }
  return false;
}

// Spreading Chocolate: grows onto 1 adjacent candy if none was broken this turn!
function spreadChocolateOnce() {
  // Safety: never choke the board below 10 unlocked candies (prevents unplayable soft-locks)
  let unlockedCount = 0;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (canSwapCell(r, c)) unlockedCount++;
    }
  }
  if (unlockedCount <= 10) return false;

  const normalCandidates = [];
  const specialCandidates = [];
  const seen = new Set();
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (game.choco[r][c] === 0) continue;
      for (let d = 0; d < 4; d++) {
        const nr = r + dirs[d][0], nc = c + dirs[d][1];
        const key = nr + ',' + nc;
        if (seen.has(key)) continue;
        if (!isPlayableCell(nr, nc) || game.locked[nr][nc] > 0) continue;
        const target = game.grid[nr][nc];
        if (!target) continue;
        seen.add(key);
        if (target.special === 'none') normalCandidates.push({ r: nr, c: nc });
        else specialCandidates.push({ r: nr, c: nc });
      }
    }
  }

  const pool = normalCandidates.length > 0 ? normalCandidates : specialCandidates;
  if (pool.length === 0) return false;

  const pick = pool[Math.floor(Math.random() * pool.length)];
  game.grid[pick.r][pick.c] = null;
  game.choco[pick.r][pick.c] = 1;
  game.totalChocoLeft++;
  audio.playChocoSpread();
  triggerShake(3.2, 0.14);
  spawnCandyBurst(cellCenterX(pick.c), cellCenterY(pick.r), '#4c1d95', 9);
  spawnPopup(cellCenterX(pick.c), cellCenterY(pick.r), 'CHOCO LAN!', '#f472b6');
  updateHUD(false);
  return true;
}

function afterBoardSettled() {
  // Check cascading matches!
  const clusters = findMatchClusters();
  if (clusters.length > 0) {
    game.lastSwapCells = [];
    resolveClusters(clusters);
    return;
  }

  game.phase = 'idle';
  game.combo = 0;

  // Check Win Condition!
  if (game.mode === 'playing' && isStageGoalMet()) {
    game.turnActionTaken = false;
    game.mode = 'sugar_crush';
    game.hammerMode = false;
    syncHammerUI();
    game.crushTimer = 0.35;
    audio.playWin();
    spawnStarburst(BOARD_LOGICAL * 0.5, BOARD_LOGICAL * 0.45, 'TIỆC KẸO BÙNG NỔ!!', 1.25);
    return;
  }

  // Check Out of Moves!
  if (game.mode === 'playing' && game.movesLeft <= 0) {
    game.turnActionTaken = false;
    showResultModal(false);
    return;
  }

  // Chocolate spreads if player finished a turn without breaking any chocolate!
  if (game.mode === 'playing' && game.turnActionTaken) {
    game.turnActionTaken = false;
    if (game.totalChocoLeft > 0 && !game.chocoBrokenThisTurn) {
      spreadChocolateOnce();
    }
    game.chocoBrokenThisTurn = false;
  }

  // Ensure at least 1 valid move exists
  if (game.mode === 'playing' && !findValidMove()) {
    shuffleBoard();
  }
}

function showResultModal(won) {
  game.mode = 'result';
  game.hammerMode = false;
  syncHammerUI();

  const stage = STAGES[game.stageIdx];
  const stars = won ? Math.max(1, computeStars(stage, game.score)) : 0;

  if (won) {
    const prev = saveData.stages[stage.id] || { cleared: false, stars: 0, bestScore: 0 };
    saveData.stages[stage.id] = {
      cleared: true,
      stars: Math.max(prev.stars || 0, stars),
      bestScore: Math.max(prev.bestScore || 0, game.score)
    };
    writeSave(saveData);
  } else {
    audio.playLose();
  }

  const isFinal = game.stageIdx === STAGES.length - 1;
  if (won) {
    resultTag.textContent = isFinal ? `PHÁ ĐẢO TOÀN BỘ ${STAGES.length} MÀN!!` : `QUA MÀN ${stage.id} / ${STAGES.length} THÀNH CÔNG!`;
    resultHeading.textContent = isFinal ? '👑 DANH HIỆU THẦN KẸO BẤT BẠI!' : `🎉 NGỌT LỊM ${stage.name.toUpperCase()}!`;
    resultStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    resultSub.textContent = isFinal
      ? `Tuyệt đỉnh Match-3! Bạn đã chinh phục trọn vẹn ${STAGES.length} màn Kẹo Ngọt Xóm Trọ!`
      : 'Cú combo quá đã tay! Sẵn sàng bước vào màn thử thách tiếp theo chưa?';
    btnNextStage.style.display = isFinal ? 'none' : 'inline-flex';
  } else {
    resultTag.textContent = 'HẾT LƯỢT ĐI RỒI!';
    resultHeading.textContent = '😢 XÍU NỮA LÀ QUA MÀN!';
    resultStars.textContent = '☆☆☆';
    resultSub.textContent = 'Đừng nản! Thử ghép nhiều Kẹo Sọc + Bom Cầu Vồng và tận dụng Búa Kẹo 🔨 nhé!';
    btnNextStage.style.display = 'none';
  }

  statScore.textContent = game.score.toLocaleString('vi-VN');
  statCombo.textContent = 'x' + game.maxCombo;
  statLeft.textContent = String(game.movesLeft);
  resultOverlay.classList.remove('hidden');
}

// =======================================================================
// MAIN 60FPS UPDATE LOOP
// =======================================================================
function update(dt) {
  game.worldTime += dt;

  // Update particles, beams, popups, starbursts
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    if (p.kind === 'ring') {
      p.r += (p.maxR - p.r) * 11 * dt;
    } else {
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }
  for (let i = beams.length - 1; i >= 0; i--) {
    beams[i].life -= dt;
    if (beams[i].life <= 0) beams.splice(i, 1);
  }
  for (let i = popups.length - 1; i >= 0; i--) {
    popups[i].life -= dt;
    popups[i].y -= 36 * dt;
    if (popups[i].life <= 0) popups.splice(i, 1);
  }
  for (let i = starbursts.length - 1; i >= 0; i--) {
    starbursts[i].life -= dt;
    starbursts[i].y -= 18 * dt;
    if (starbursts[i].life <= 0) starbursts.splice(i, 1);
  }

  if (game.shakeTimer > 0) {
    game.shakeTimer = Math.max(0, game.shakeTimer - dt);
    if (game.shakeTimer === 0) game.shakeMag = 0;
  }

  if (game.mode === 'paused' || game.mode === 'menu' || game.mode === 'result') return;

  // Sugar Crush end-of-level celebration (convert leftover moves into bonus explosions!)
  if (game.mode === 'sugar_crush') {
    game.crushTimer -= dt;
    if (game.crushTimer <= 0) {
      if (game.movesLeft > 0) {
        game.movesLeft--;
        game.score += 350;
        const rx = BOARD_PAD + Math.random() * (BOARD_LOGICAL - BOARD_PAD * 2);
        const ry = BOARD_PAD + Math.random() * (BOARD_LOGICAL - BOARD_PAD * 2);
        const col = CANDIES[Math.floor(Math.random() * CANDIES.length)].fill;
        spawnCandyBurst(rx, ry, col, 12);
        spawnShockwave(rx, ry, 72, '#fde047');
        spawnPopup(rx, ry, '+350', '#fde047');
        audio.playPop(Math.min(7, 2 + (game.movesLeft % 5)));
        updateHUD(false);
        game.crushTimer = 0.14;
      } else {
        showResultModal(true);
      }
    }
    return;
  }

  // Smooth spring recovery on candy squash/stretch
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const cell = game.grid[r][c];
      if (!cell) continue;
      cell.scaleX += (1 - cell.scaleX) * Math.min(1, dt * 14);
      cell.scaleY += (1 - cell.scaleY) * Math.min(1, dt * 14);
      if (cell.popping) {
        cell.popTimer = Math.max(0, cell.popTimer - dt);
      }
    }
  }

  // Phase machine
  if (game.phase === 'swapping' || game.phase === 'reverting') {
    const sw = game.swapAnim;
    sw.t += dt;
    const u = Math.min(1, sw.t / sw.dur);
    const ease = 1 - Math.pow(1 - u, 3);
    const a = game.grid[sw.r1][sw.c1];
    const b = game.grid[sw.r2][sw.c2];
    const x1 = cellCenterX(sw.c1), y1 = cellCenterY(sw.r1);
    const x2 = cellCenterX(sw.c2), y2 = cellCenterY(sw.r2);

    if (sw.reverse) {
      if (a) { a.x = x2 + (x1 - x2) * ease; a.y = y2 + (y1 - y2) * ease; }
      if (b) { b.x = x1 + (x2 - x1) * ease; b.y = y1 + (y2 - y1) * ease; }
    } else {
      if (a) { a.x = x1 + (x2 - x1) * ease; a.y = y1 + (y2 - y1) * ease; }
      if (b) { b.x = x2 + (x1 - x2) * ease; b.y = y2 + (y1 - y2) * ease; }
    }

    if (u >= 1) {
      if (sw.reverse) {
        if (a) { a.x = x1; a.y = y1; }
        if (b) { b.x = x2; b.y = y2; }
        game.swapAnim = null;
        game.phase = 'idle';
      } else {
        finalizeSwap();
      }
    }
  } else if (game.phase === 'popping') {
    game.phaseTimer -= dt;
    if (game.phaseTimer <= 0) {
      applyGravityAndRefill();
    }
  } else if (game.phase === 'falling') {
    let anyMoving = false;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = game.grid[r][c];
        if (!cell) continue;
        if (cell.y < cell.targetY) {
          cell.vy = Math.min(1150, cell.vy + 2900 * dt);
          cell.y += cell.vy * dt;
          if (cell.y >= cell.targetY) {
            cell.y = cell.targetY;
            cell.vy = 0;
            // Juicy landing squash-and-stretch!
            cell.scaleX = 1.18;
            cell.scaleY = 0.84;
          } else {
            anyMoving = true;
          }
        } else {
          cell.y = cell.targetY;
          cell.x = cell.targetX;
        }
      }
    }
    if (!anyMoving) {
      afterBoardSettled();
    }
  } else if (game.phase === 'idle') {
    // Auto-hint after 4.5 seconds idle
    game.idleTime += dt;
    if (game.idleTime >= 4.5 && !game.hintPair) {
      game.hintPair = findValidMove();
    }
  }
}
