'use strict';

/* =======================================================================
   4. BOARD CREATION, SAFE FIRST CLICK & DYNAMIC SIZING
   ======================================================================= */
function setHeroMood(mood) {
  heroFaceSlot.innerHTML = getHeroFaceSVG(mood);
}

function showToast(text, bg = 'linear-gradient(180deg, #ffe600 0%, #f59e0b 100%)', color = '#dc2626') {
  comicToast.textContent = text;
  comicToast.style.background = bg;
  comicToast.style.color = color;
  comicToast.classList.add('show');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => comicToast.classList.remove('show'), 1450);
}

function computeTileSize() {
  const rect = boardStage.getBoundingClientRect();
  const availW = Math.max(220, rect.width - 34);
  const availH = Math.max(200, rect.height - 34);
  const raw = Math.floor(Math.min(
    (availW - (state.cols - 1) * 2) / state.cols,
    (availH - (state.rows - 1) * 2) / state.rows
  ));
  const ts = Math.max(24, Math.min(50, raw));
  document.documentElement.style.setProperty('--tile-size', ts + 'px');
}

function stopTimer() {
  if (state.timerId) {
    clearInterval(state.timerId);
    state.timerId = null;
  }
}

function startTimer() {
  stopTimer();
  state.timerId = setInterval(() => {
    if (state.phase === 'playing') {
      state.elapsed++;
      hudTime.textContent = state.elapsed + 's';
    }
  }, 1000);
}

function initGame(diffKey = state.diff) {
  stopTimer();
  state.diff = diffKey;
  const cfg = DIFFS[diffKey];
  state.cols = cfg.cols;
  state.rows = cfg.rows;
  state.minesTotal = cfg.mines;
  state.phase = 'ready';
  state.flagsPlaced = 0;
  state.revealedCount = 0;
  state.hintsLeft = cfg.hints;
  state.elapsed = 0;
  state.grid = [];
  state.cellsEl = [];

  overlayResult.classList.add('hidden');
  boardStage.classList.remove('shake');
  comicToast.classList.remove('show');

  diffButtons.forEach(b => b.classList.toggle('active', b.dataset.diff === diffKey));
  setHeroMood('normal');
  updateHUD();

  // Build empty grid
  mineGrid.style.gridTemplateColumns = `repeat(${state.cols}, var(--tile-size))`;
  mineGrid.innerHTML = '';

  for (let r = 0; r < state.rows; r++) {
    const rowData = [];
    const rowEls = [];
    for (let c = 0; c < state.cols; c++) {
      rowData.push({
        r, c,
        mine: false,
        open: false,
        flag: false,
        adj: 0,
        hit: false,
        wrongFlag: false
      });

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cell closed' + ((r + c) % 2 === 1 ? ' alt' : '');
      btn.dataset.r = r;
      btn.dataset.c = c;
      btn.setAttribute('aria-label', `Ô hàng ${r + 1} cột ${c + 1}`);
      mineGrid.appendChild(btn);
      rowEls.push(btn);
    }
    state.grid.push(rowData);
    state.cellsEl.push(rowEls);
  }

  computeTileSize();
}

function getNeighbors(r, c) {
  const list = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < state.rows && nc >= 0 && nc < state.cols) {
        list.push(state.grid[nr][nc]);
      }
    }
  }
  return list;
}

// Place mines AFTER first click so first click & its 8 neighbors are 100% safe!
function placeMinesSafe(safeR, safeC) {
  const candidates = [];
  for (let r = 0; r < state.rows; r++) {
    for (let c = 0; c < state.cols; c++) {
      if (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1) continue;
      candidates.push(state.grid[r][c]);
    }
  }

  // Fisher-Yates shuffle
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = candidates[i];
    candidates[i] = candidates[j];
    candidates[j] = tmp;
  }

  const count = Math.min(state.minesTotal, candidates.length);
  for (let i = 0; i < count; i++) {
    candidates[i].mine = true;
  }

  // Compute adjacent mine numbers
  for (let r = 0; r < state.rows; r++) {
    for (let c = 0; c < state.cols; c++) {
      const cell = state.grid[r][c];
      if (cell.mine) continue;
      cell.adj = getNeighbors(r, c).filter(n => n.mine).length;
    }
  }
}

/* =======================================================================
   5. CELL RENDERING & HUD SYNC
   ======================================================================= */
function renderCell(cell) {
  const el = state.cellsEl[cell.r][cell.c];
  const alt = (cell.r + cell.c) % 2 === 1 ? ' alt' : '';
  el.classList.remove('hint-glow');

  if (!cell.open) {
    if (cell.wrongFlag) {
      el.className = 'cell open mine-wrong' + alt;
      el.innerHTML = SVG_WRONG_FLAG;
    } else {
      el.className = 'cell closed' + alt;
      el.innerHTML = cell.flag ? SVG_SANDAL_FLAG : '';
    }
    return;
  }

  if (cell.mine) {
    el.className = 'cell open' + (cell.hit ? ' mine-hit' : alt);
    el.innerHTML = SVG_POOP_MINE;
    return;
  }

  el.className = 'cell open' + alt + (cell.adj > 0 ? ` has-num n${cell.adj}` : '');
  el.textContent = cell.adj > 0 ? String(cell.adj) : '';
}

function updateHUD() {
  const rem = state.minesTotal - state.flagsPlaced;
  hudMines.textContent = rem;
  hudTime.textContent = state.elapsed + 's';
  const best = loadBest();
  hudBest.textContent = best !== null ? best + 's' : '--';
  hintLeftEl.textContent = state.hintsLeft;
  btnHint.disabled = state.hintsLeft <= 0 || state.phase === 'won' || state.phase === 'lost';
}

function syncModeUI() {
  btnMode.classList.toggle('flag-mode', state.flagMode);
  if (state.flagMode) {
    modeTitle.textContent = '🩴 CẮM DÉP VÀNG';
    modeSub.textContent = 'Click để đánh dấu bãi shit';
  } else {
    modeTitle.textContent = '⛏️ ĐANG MỞ Ô';
    modeSub.textContent = 'Chuột phải / F cắm dép';
  }
}

/* =======================================================================
   6. GAMEPLAY ACTIONS (OPEN, FLOOD FILL, FLAG, CHORD, HINT, WIN/LOSE)
   ======================================================================= */
function toggleFlag(r, c) {
  if (state.phase === 'won' || state.phase === 'lost') return;
  const cell = state.grid[r][c];
  if (cell.open) return;

  cell.flag = !cell.flag;
  state.flagsPlaced += cell.flag ? 1 : -1;
  audio.playFlag(cell.flag);
  renderCell(cell);
  updateHUD();
}

function openCell(r, c) {
  if (state.phase === 'won' || state.phase === 'lost') return;
  const cell = state.grid[r][c];
  if (cell.flag) return;

  // If clicking an already open numbered cell -> perform Chording!
  if (cell.open) {
    if (cell.adj > 0) chordCell(cell);
    return;
  }

  // First click generates safe mines & starts clock
  if (state.phase === 'ready') {
    placeMinesSafe(r, c);
    state.phase = 'playing';
    startTimer();
  }

  if (cell.mine) {
    cell.open = true;
    cell.hit = true;
    renderCell(cell);
    triggerLose();
    return;
  }

  const opened = floodOpen(cell);
  if (opened > 1) audio.playCascade();
  else audio.playDig();

  checkWin();
  updateHUD();
}

function floodOpen(startCell) {
  const queue = [startCell];
  let count = 0;

  while (queue.length > 0) {
    const cur = queue.shift();
    if (cur.open || cur.flag || cur.mine) continue;
    cur.open = true;
    state.revealedCount++;
    count++;
    renderCell(cur);

    if (cur.adj === 0) {
      for (const n of getNeighbors(cur.r, cur.c)) {
        if (!n.open && !n.flag && !n.mine) {
          queue.push(n);
        }
      }
    }
  }
  return count;
}

function chordCell(cell) {
  const neighbors = getNeighbors(cell.r, cell.c);
  const flagCount = neighbors.filter(n => n.flag).length;
  if (flagCount !== cell.adj) return;

  let hitMine = false;
  let openedAny = 0;
  for (const n of neighbors) {
    if (n.open || n.flag) continue;
    if (n.mine) {
      n.open = true;
      n.hit = true;
      renderCell(n);
      hitMine = true;
    } else {
      openedAny += floodOpen(n);
    }
  }

  if (hitMine) {
    triggerLose();
  } else if (openedAny > 0) {
    audio.playCascade();
    checkWin();
    updateHUD();
  }
}

function useHint() {
  if (state.hintsLeft <= 0 || state.phase === 'won' || state.phase === 'lost') return;
  if (state.phase === 'ready') {
    // Open center tile cleanly on fresh board
    openCell(Math.floor(state.rows / 2), Math.floor(state.cols / 2));
    state.hintsLeft--;
    audio.playHint();
    updateHUD();
    return;
  }

  // Find a safe closed unflagged cell (preferring frontier cells adjacent to revealed numbers)
  const frontier = [];
  const allSafe = [];
  for (let r = 0; r < state.rows; r++) {
    for (let c = 0; c < state.cols; c++) {
      const cell = state.grid[r][c];
      if (!cell.open && !cell.mine && !cell.flag) {
        allSafe.push(cell);
        if (getNeighbors(r, c).some(n => n.open)) frontier.push(cell);
      }
    }
  }
  const pool = frontier.length > 0 ? frontier : allSafe;
  if (pool.length === 0) return;

  const pick = pool[Math.floor(Math.random() * pool.length)];
  state.hintsLeft--;
  audio.playHint();
  openCell(pick.r, pick.c);
  const el = state.cellsEl[pick.r][pick.c];
  el.classList.add('hint-glow');
  setTimeout(() => el.classList.remove('hint-glow'), 1100);
  updateHUD();
}

function triggerLose() {
  state.phase = 'lost';
  stopTimer();
  audio.playSplat();
  setHeroMood('lose');

  boardStage.classList.remove('shake');
  void boardStage.offsetWidth;
  boardStage.classList.add('shake');

  // Reveal all remaining poop mines & mark wrong flags
  for (let r = 0; r < state.rows; r++) {
    for (let c = 0; c < state.cols; c++) {
      const cell = state.grid[r][c];
      if (cell.mine && !cell.flag) {
        cell.open = true;
        renderCell(cell);
      } else if (!cell.mine && cell.flag) {
        cell.wrongFlag = true;
        renderCell(cell);
      }
    }
  }

  showToast('DẪM PHẢI SHIT!! 💩');
  updateHUD();

  setTimeout(() => {
    if (state.phase !== 'lost') return;
    resBanner.textContent = '💩 DẪM PHẢI BÃI SHIT RỒI!';
    resBanner.style.background = '#ff4757';
    resTitle.textContent = 'KHÉT LẸT ĐÔI DÉP!';
    resSub.textContent = 'Ôi thôi dính chưởng! Nhìn kỹ các con số rồi cắm Dép Tông Lào vàng đánh dấu nha!';
    resDiff.textContent = DIFFS[state.diff].label.split(' ')[0];
    resTime.textContent = state.elapsed + 's';
    const b = loadBest();
    resBest.textContent = b !== null ? b + 's' : '--';
    overlayResult.classList.remove('hidden');
  }, 780);
}

function checkWin() {
  const totalSafe = state.cols * state.rows - state.minesTotal;
  if (state.revealedCount < totalSafe) return;

  state.phase = 'won';
  stopTimer();
  audio.playWin();
  setHeroMood('win');

  // Auto-plant yellow flip-flops on all remaining mines!
  for (let r = 0; r < state.rows; r++) {
    for (let c = 0; c < state.cols; c++) {
      const cell = state.grid[r][c];
      if (cell.mine && !cell.flag) {
        cell.flag = true;
        state.flagsPlaced++;
        renderCell(cell);
      }
    }
  }

  const prevBest = loadBest();
  const isNewBest = prevBest === null || state.elapsed < prevBest;
  if (isNewBest) saveBest(state.diff, Math.max(1, state.elapsed));

  showToast('SẠCH BÃI CỎ!! 😎', 'linear-gradient(180deg, #74f745 0%, #16a34a 100%)', '#ffffff');
  updateHUD();

  setTimeout(() => {
    if (state.phase !== 'won') return;
    resBanner.textContent = isNewBest ? '🏆 PHÁ KỶ LỤC XÓM TRỌ!' : '🎉 DỌN SẠCH BÃI CỎ!';
    resBanner.style.background = 'linear-gradient(180deg, #22c55e, #15803d)';
    resTitle.textContent = 'THÁNH DÒ MÌN ĐỈNH CAO!';
    resSub.textContent = `Bạn đã đánh dấu toàn bộ ${state.minesTotal} bãi shit mà không hề bẩn đôi dép!`;
    resDiff.textContent = DIFFS[state.diff].label.split(' ')[0];
    resTime.textContent = state.elapsed + 's';
    resBest.textContent = loadBest() + 's';
    overlayResult.classList.remove('hidden');
  }, 720);
}
