'use strict';

/* =======================================================================
   7. ROCK-SOLID BFS PATHFINDING (MAX 2 TURNS / 3 STRAIGHT SEGMENTS)
   Operates on padded (rows + 2) x (cols + 2) grid where border is 0.
   Returns array of corner waypoints [{r,c}, ...] or null if invalid.
   ======================================================================= */
function findPath(r1, c1, r2, c2) {
  if (r1 === r2 && c1 === c2) return null;
  if (state.board[r1][c1] === 0 || state.board[r1][c1] !== state.board[r2][c2]) return null;

  const R = state.rows + 2;
  const C = state.cols + 2;
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];

  // Track minimum turns needed to reach each cell
  const visited = Array.from({ length: R }, () => new Int8Array(C).fill(99));
  visited[r1][c1] = -1;

  // Turn-layered BFS: layer 0 = 1 segment, layer 1 = 2 segments, layer 2 = 3 segments
  let frontier = [{ r: r1, c: c1, path: [{ r: r1, c: c1 }] }];

  for (let turns = 0; turns <= 2; turns++) {
    const nextFrontier = [];
    for (let i = 0; i < frontier.length; i++) {
      const cur = frontier[i];
      for (let d = 0; d < 4; d++) {
        const dr = dirs[d][0];
        const dc = dirs[d][1];
        let nr = cur.r + dr;
        let nc = cur.c + dc;

        while (nr >= 0 && nr < R && nc >= 0 && nc < C) {
          if (nr === r2 && nc === c2) {
            return cur.path.concat([{ r: r2, c: c2 }]);
          }
          if (state.board[nr][nc] !== 0) break;
          if (visited[nr][nc] > turns) {
            visited[nr][nc] = turns;
            nextFrontier.push({
              r: nr,
              c: nc,
              path: cur.path.concat([{ r: nr, c: nc }])
            });
          }
          nr += dr;
          nc += dc;
        }
      }
    }
    frontier = nextFrontier;
    if (frontier.length === 0) break;
  }
  return null;
}

// Scan board for any valid matching pair (used for Hints and Deadlock Detection)
function findAnyValidPair() {
  const positionsByType = {};
  for (let r = 1; r <= state.rows; r++) {
    for (let c = 1; c <= state.cols; c++) {
      const val = state.board[r][c];
      if (val !== 0) {
        if (!positionsByType[val]) positionsByType[val] = [];
        positionsByType[val].push({ r, c });
      }
    }
  }

  const types = Object.keys(positionsByType);
  for (let t = 0; t < types.length; t++) {
    const list = positionsByType[types[t]];
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const path = findPath(list[i].r, list[i].c, list[j].r, list[j].c);
        if (path) return { a: list[i], b: list[j], path };
      }
    }
  }
  return null;
}

/* =======================================================================
   8. BOARD GENERATION, SHUFFLING & 9-LEVEL SHIFTING MECHANICS
   ======================================================================= */
// Take ALL discovered user photos first; only fill remaining shortfall with Pokemon interleaved
function pickLevelIconIds(typeCount) {
  const userPool = USER_ICON_IDS.slice();
  const pokePool = POKEMON_ICON_IDS.slice();
  shuffleArray(userPool);
  shuffleArray(pokePool);

  const userCount = Math.min(userPool.length, typeCount);
  const pokeCount = Math.min(pokePool.length, Math.max(0, typeCount - userCount));

  const chosenUsers = userPool.slice(0, userCount);
  const chosenPokes = pokePool.slice(0, pokeCount);

  if (chosenPokes.length === 0) return chosenUsers;

  // Interleave Pokemon evenly among user photos when user photos < typeCount
  const result = [];
  let u = 0, p = 0;
  while (u < chosenUsers.length || p < chosenPokes.length) {
    const remU = chosenUsers.length - u;
    const remP = chosenPokes.length - p;
    const stepU = remP > 0 ? Math.max(1, Math.ceil(remU / (remP + 1))) : remU;
    for (let k = 0; k < stepU && u < chosenUsers.length; k++) {
      result.push(chosenUsers[u++]);
    }
    if (p < chosenPokes.length) {
      result.push(chosenPokes[p++]);
    }
  }
  return result;
}

function buildLevelBoard() {
  const cfg = DIFFICULTIES[state.difficulty];
  state.rows = cfg.rows;
  state.cols = cfg.cols;
  const total = state.rows * state.cols;
  state.remaining = total;

  // Create balanced pairs from interleaved user photos + Pokemon icons
  const levelIconIds = pickLevelIconIds(cfg.types);
  const pool = [];
  for (let i = 0; i < total / 2; i++) {
    const iconId = levelIconIds[i % levelIconIds.length];
    pool.push(iconId, iconId);
  }
  shuffleArray(pool);

  // Allocate padded (rows + 2) x (cols + 2) grid
  state.board = Array.from({ length: state.rows + 2 }, () => new Int16Array(state.cols + 2));
  let idx = 0;
  for (let r = 1; r <= state.rows; r++) {
    for (let c = 1; c <= state.cols; c++) {
      state.board[r][c] = pool[idx++];
    }
  }

  // Guarantee at least one playable move on start
  let safety = 0;
  while (!findAnyValidPair() && safety < 20) {
    shuffleRemainingTiles(false);
    safety++;
  }

  state.selected = null;
  state.hintPair = null;
  resizeBoard();
  renderBoardDOM();
}

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
}

function shuffleRemainingTiles(playSound = true) {
  const vals = [];
  const coords = [];
  for (let r = 1; r <= state.rows; r++) {
    for (let c = 1; c <= state.cols; c++) {
      if (state.board[r][c] !== 0) {
        vals.push(state.board[r][c]);
        coords.push({ r, c });
      }
    }
  }
  if (vals.length < 2) return;

  let attempts = 0;
  do {
    shuffleArray(vals);
    for (let i = 0; i < coords.length; i++) {
      state.board[coords[i].r][coords[i].c] = vals[i];
    }
    attempts++;
  } while (!findAnyValidPair() && attempts < 25);

  state.selected = null;
  state.hintPair = null;
  if (playSound) audio.playShuffle();
  renderBoardDOM();
}

// Apply the active level's shifting rule after a match
function applyLevelShift() {
  const rule = LEVEL_RULES[(state.level - 1) % LEVEL_RULES.length].fn;
  if (rule === 'static') return;

  const R = state.rows;
  const C = state.cols;
  const midR = Math.floor(R / 2);
  const midC = Math.floor(C / 2);

  if (rule === 'down') {
    for (let c = 1; c <= C; c++) {
      const col = [];
      for (let r = R; r >= 1; r--) if (state.board[r][c] !== 0) col.push(state.board[r][c]);
      for (let r = R, i = 0; r >= 1; r--, i++) state.board[r][c] = col[i] || 0;
    }
  } else if (rule === 'up') {
    for (let c = 1; c <= C; c++) {
      const col = [];
      for (let r = 1; r <= R; r++) if (state.board[r][c] !== 0) col.push(state.board[r][c]);
      for (let r = 1, i = 0; r <= R; r++, i++) state.board[r][c] = col[i] || 0;
    }
  } else if (rule === 'left') {
    for (let r = 1; r <= R; r++) {
      const row = [];
      for (let c = 1; c <= C; c++) if (state.board[r][c] !== 0) row.push(state.board[r][c]);
      for (let c = 1, i = 0; c <= C; c++, i++) state.board[r][c] = row[i] || 0;
    }
  } else if (rule === 'right') {
    for (let r = 1; r <= R; r++) {
      const row = [];
      for (let c = C; c >= 1; c--) if (state.board[r][c] !== 0) row.push(state.board[r][c]);
      for (let c = C, i = 0; c >= 1; c--, i++) state.board[r][c] = row[i] || 0;
    }
  } else if (rule === 'splitH') {
    for (let r = 1; r <= R; r++) {
      const left = [], right = [];
      for (let c = 1; c <= midC; c++) if (state.board[r][c] !== 0) left.push(state.board[r][c]);
      for (let c = C; c > midC; c--) if (state.board[r][c] !== 0) right.push(state.board[r][c]);
      for (let c = 1, i = 0; c <= midC; c++, i++) state.board[r][c] = left[i] || 0;
      for (let c = C, i = 0; c > midC; c--, i++) state.board[r][c] = right[i] || 0;
    }
  } else if (rule === 'splitV') {
    for (let c = 1; c <= C; c++) {
      const top = [], bot = [];
      for (let r = 1; r <= midR; r++) if (state.board[r][c] !== 0) top.push(state.board[r][c]);
      for (let r = R; r > midR; r--) if (state.board[r][c] !== 0) bot.push(state.board[r][c]);
      for (let r = 1, i = 0; r <= midR; r++, i++) state.board[r][c] = top[i] || 0;
      for (let r = R, i = 0; r > midR; r--, i++) state.board[r][c] = bot[i] || 0;
    }
  } else if (rule === 'centerH') {
    for (let r = 1; r <= R; r++) {
      const left = [], right = [];
      for (let c = midC; c >= 1; c--) if (state.board[r][c] !== 0) left.push(state.board[r][c]);
      for (let c = midC + 1; c <= C; c++) if (state.board[r][c] !== 0) right.push(state.board[r][c]);
      for (let c = midC, i = 0; c >= 1; c--, i++) state.board[r][c] = left[i] || 0;
      for (let c = midC + 1, i = 0; c <= C; c++, i++) state.board[r][c] = right[i] || 0;
    }
  } else if (rule === 'centerV') {
    for (let c = 1; c <= C; c++) {
      const top = [], bot = [];
      for (let r = midR; r >= 1; r--) if (state.board[r][c] !== 0) top.push(state.board[r][c]);
      for (let r = midR + 1; r <= R; r++) if (state.board[r][c] !== 0) bot.push(state.board[r][c]);
      for (let r = midR, i = 0; r >= 1; r--, i++) state.board[r][c] = top[i] || 0;
      for (let r = midR + 1, i = 0; r <= R; r++, i++) state.board[r][c] = bot[i] || 0;
    }
  }
}

/* =======================================================================
   9. RENDER BOARD DOM & HANDLE TILE INTERACTIONS
   ======================================================================= */
function createCellElement(r, c, val) {
  if (val === 0) {
    const empty = document.createElement('div');
    empty.className = 'tile-empty';
    empty.dataset.iconId = '0';
    return empty;
  }
  const icon = ICONS[val - 1];
  const tile = document.createElement('div');
  tile.className = icon.img ? 'tile tile-photo' : 'tile';
  tile.dataset.r = r;
  tile.dataset.c = c;
  tile.dataset.iconId = String(val);
  if (icon.img) {
    const posStyle = icon.pos ? `object-position:${icon.pos};` : '';
    tile.innerHTML = `<div class="tile-inner is-photo" style="background:${icon.bg};border-color:${icon.border};"><img src="${icon.img}" alt="${icon.alt || ''}" decoding="async" draggable="false" style="${posStyle}"></div>`;
  } else {
    tile.innerHTML = `<div class="tile-inner" style="background:${icon.bg};">${icon.svg}</div>`;
  }
  return tile;
}

function applyCellClasses(el, r, c, val) {
  if (val === 0) return;
  const isSel = !!(state.selected && state.selected.r === r && state.selected.c === c);
  const isHint = !!(state.hintPair && (
    (state.hintPair[0].r === r && state.hintPair[0].c === c) ||
    (state.hintPair[1].r === r && state.hintPair[1].c === c)
  ));
  el.classList.toggle('selected', isSel);
  el.classList.toggle('hinted', isHint);
  el.classList.remove('mismatch');
}

// In-place diffing prevents recreating unchanged <img> elements (zero flicker)
function renderBoardDOM() {
  const total = state.rows * state.cols;
  const children = boardGrid.children;

  if (children.length !== total) {
    const frag = document.createDocumentFragment();
    for (let r = 1; r <= state.rows; r++) {
      for (let c = 1; c <= state.cols; c++) {
        const val = state.board[r][c];
        const el = createCellElement(r, c, val);
        applyCellClasses(el, r, c, val);
        frag.appendChild(el);
      }
    }
    boardGrid.innerHTML = '';
    boardGrid.appendChild(frag);
    return;
  }

  let idx = 0;
  for (let r = 1; r <= state.rows; r++) {
    for (let c = 1; c <= state.cols; c++) {
      const val = state.board[r][c];
      let el = children[idx];
      if (el.dataset.iconId !== String(val)) {
        const nextEl = createCellElement(r, c, val);
        boardGrid.replaceChild(nextEl, el);
        el = nextEl;
      } else if (val !== 0) {
        el.dataset.r = r;
        el.dataset.c = c;
      }
      applyCellClasses(el, r, c, val);
      idx++;
    }
  }
}

function onTileClick(r, c) {
  if (state.phase !== 'playing') return;
  if (state.board[r][c] === 0) return;

  audio.unlock();

  // Deselect if clicking the same tile
  if (state.selected && state.selected.r === r && state.selected.c === c) {
    state.selected = null;
    audio.playSelect();
    renderBoardDOM();
    return;
  }

  // First tile selection
  if (!state.selected) {
    state.selected = { r, c };
    audio.playSelect();
    renderBoardDOM();
    return;
  }

  // Second tile selection: check valid path
  const a = state.selected;
  const b = { r, c };
  const path = findPath(a.r, a.c, b.r, b.c);

  if (path) {
    handleValidMatch(a, b, path);
  } else {
    // Mismatch feedback
    audio.playMismatch();
    const elA = boardGrid.querySelector(`.tile[data-r="${a.r}"][data-c="${a.c}"]`);
    const elB = boardGrid.querySelector(`.tile[data-r="${b.r}"][data-c="${b.c}"]`);
    if (elA) elA.classList.add('mismatch');
    if (elB) elB.classList.add('mismatch');
    state.selected = null;
    setTimeout(() => {
      if (state.phase === 'playing') renderBoardDOM();
    }, 220);
  }
}

function handleValidMatch(a, b, path) {
  const cfg = DIFFICULTIES[state.difficulty];
  const now = performance.now();

  // Combo within 3.5 seconds
  if (now - state.lastMatchTime <= 3500) {
    state.combo++;
  } else {
    state.combo = 1;
  }
  state.lastMatchTime = now;

  const earned = Math.round(100 * cfg.mult * state.combo);
  state.score += earned;
  if (state.score > getCurrentHigh()) {
    state.highScores[state.difficulty] = state.score;
    saveHighScores();
  }

  // Small time bonus on combo (+1.5s to +3s)
  if (state.combo >= 2) {
    const bonusSec = Math.min(3.0, 1.0 + state.combo * 0.5);
    state.timeLeft = Math.min(state.maxTime, state.timeLeft + bonusSec);
  }

  // Spawn electric lightning bolt & sparks along the exact matched path
  const pts = path.map(p => getCellCenterPx(p.r, p.c));
  spawnElectricBolt(pts);
  spawnSparks(pts[0].x, pts[0].y, 10);
  spawnSparks(pts[pts.length - 1].x, pts[pts.length - 1].y, 10);

  const midPt = pts[Math.floor(pts.length / 2)];
  const label = state.combo >= 2 ? `COMBO x${state.combo}! +${earned}` : `+${earned}`;
  spawnPopup(midPt.x, midPt.y, label, state.combo >= 3 ? '#ffeb3b' : '#76ff03');

  audio.playMatch(state.combo);

  // Remove matched tiles and apply level shift
  state.board[a.r][a.c] = 0;
  state.board[b.r][b.c] = 0;
  state.remaining -= 2;
  state.selected = null;
  state.hintPair = null;

  applyLevelShift();
  renderBoardDOM();
  updateHUD();

  // Check level clear
  if (state.remaining <= 0) {
    triggerLevelClear();
    return;
  }

  // Automatic deadlock detection & free shuffle
  if (!findAnyValidPair()) {
    shuffleRemainingTiles(true);
    showBanner('HẾT NƯỚC ĐI — TỰ ĐỘNG ĐẢO Ô!');
  }
}

/* =======================================================================
   10. GAME LIFECYCLE (START, PAUSE, LEVEL CLEAR, GAME OVER)
   ======================================================================= */
async function startGame(resetScore = true) {
  audio.unlock();
  audio.playSelect();

  if (!imagesDiscoveryDone) {
    btnStart.disabled = true;
    const prevLabel = btnStart.textContent;
    btnStart.textContent = '⏳ ĐANG TẢI ẢNH...';
    await imagesReadyPromise;
    btnStart.disabled = false;
    btnStart.textContent = prevLabel;
  }

  const cfg = DIFFICULTIES[state.difficulty];

  if (resetScore) {
    state.level = 1;
    state.score = 0;
    state.hints = cfg.hints;
    state.shuffles = cfg.shuffles;
  } else {
    // Grant +1 hint and +1 shuffle on advancing level
    state.hints = Math.min(cfg.hints + 2, state.hints + 1);
    state.shuffles = Math.min(cfg.shuffles + 2, state.shuffles + 1);
  }

  state.maxTime = cfg.time;
  state.timeLeft = cfg.time;
  state.combo = 0;
  state.lastMatchTime = 0;
  state.phase = 'playing';

  boardGrid.classList.remove('obscured');
  startOverlay.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  levelClearOverlay.classList.add('hidden');
  gameOverOverlay.classList.add('hidden');

  buildLevelBoard();
  updateHUD();
}

function togglePause() {
  if (state.phase === 'playing') {
    state.phase = 'paused';
    boardGrid.classList.add('obscured');
    pauseOverlay.classList.remove('hidden');
    audio.playSelect();
    updateHUD();
  } else if (state.phase === 'paused') {
    state.phase = 'playing';
    boardGrid.classList.remove('obscured');
    pauseOverlay.classList.add('hidden');
    audio.playSelect();
    updateHUD();
  }
}

function triggerLevelClear() {
  state.phase = 'levelclear';
  audio.playLevelClear();

  const cfg = DIFFICULTIES[state.difficulty];
  const timeBonus = Math.round(state.timeLeft * 15 * cfg.mult);
  state.score += timeBonus;
  if (state.score > getCurrentHigh()) {
    state.highScores[state.difficulty] = state.score;
    saveHighScores();
  }

  lcTitle.textContent = `QUA MÀN ${state.level}!`;
  const nextRule = LEVEL_RULES[state.level % LEVEL_RULES.length];
  lcSub.textContent = `Màn tiếp theo: Màn ${state.level + 1} — ${nextRule.name} ${nextRule.icon}`;
  lcBonus.textContent = '+' + timeBonus.toLocaleString('vi-VN');
  lcScore.textContent = state.score.toLocaleString('vi-VN');

  updateHUD();
  levelClearOverlay.classList.remove('hidden');
}

function triggerGameOver() {
  state.phase = 'gameover';
  audio.playGameOver();

  const prevBest = getCurrentHigh();
  const isNew = state.score > 0 && state.score >= prevBest;
  goNewRecord.classList.toggle('hidden', !isNew);
  goSub.textContent = `Bạn đã chinh phục đến Màn ${state.level}. Thử sức lại nào!`;
  goScore.textContent = state.score.toLocaleString('vi-VN');
  goHigh.textContent = prevBest.toLocaleString('vi-VN');

  syncDifficultyUI();
  updateHUD();
  gameOverOverlay.classList.remove('hidden');
}

function openMenu() {
  state.phase = 'menu';
  audio.playSelect();
  boardGrid.classList.remove('obscured');
  pauseOverlay.classList.add('hidden');
  levelClearOverlay.classList.add('hidden');
  gameOverOverlay.classList.add('hidden');
  startOverlay.classList.remove('hidden');
  syncDifficultyUI();
  updateHUD();
}

function useHint() {
  if (state.phase !== 'playing' || state.hints <= 0) return;
  const pair = findAnyValidPair();
  if (!pair) return;
  state.hints--;
  state.hintPair = [pair.a, pair.b];
  audio.playHint();
  renderBoardDOM();
  updateHUD();
}

function useShuffle() {
  if (state.phase !== 'playing' || state.shuffles <= 0) return;
  state.shuffles--;
  shuffleRemainingTiles(true);
  updateHUD();
}
