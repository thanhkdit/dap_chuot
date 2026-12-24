'use strict';

/* =======================================================================
   GO (CỜ VÂY) COMPLETE RULES ENGINE
   Supports 9x9, 13x13, and 19x19 boards.
   Cell values: 0 = empty, 1 = Black ('B'), 2 = White ('W')
   Rules: Liberties (khí), Multi-group Captures, No Suicide (cấm tự sát),
   Ko & Positional Superko (luật cướp cờ), Two-Pass End, Chinese Area Scoring + Komi.
   ======================================================================= */
const GoEngine = (function () {
  const EMPTY = 0;
  const BLACK = 1;
  const WHITE = 2;
  const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

  function sideToVal(side) {
    return side === 'B' ? BLACK : WHITE;
  }

  function valToSide(val) {
    return val === BLACK ? 'B' : (val === WHITE ? 'W' : null);
  }

  function oppVal(val) {
    return val === BLACK ? WHITE : BLACK;
  }

  function oppSide(side) {
    return side === 'B' ? 'W' : 'B';
  }

  function createBoard(size) {
    return new Uint8Array(size * size);
  }

  function cloneBoard(board) {
    return new Uint8Array(board);
  }

  function boardHash(board) {
    let s = '';
    for (let i = 0; i < board.length; i++) {
      s += board[i];
    }
    return s;
  }

  function idx(size, r, c) {
    return r * size + c;
  }

  // BFS flood-fill to retrieve connected stone group & its unique empty liberties
  function getGroup(board, size, startR, startC) {
    const startIdx = startR * size + startC;
    const color = board[startIdx];
    if (color === EMPTY) return { stones: [], liberties: [], color: EMPTY };

    const visited = new Uint8Array(size * size);
    const libSeen = new Uint8Array(size * size);
    const queue = [startIdx];
    const stones = [];
    const liberties = [];
    visited[startIdx] = 1;

    let head = 0;
    while (head < queue.length) {
      const cur = queue[head++];
      stones.push(cur);
      const r = (cur / size) | 0;
      const c = cur % size;

      for (let d = 0; d < 4; d++) {
        const nr = r + DIRS[d][0];
        const nc = c + DIRS[d][1];
        if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
        const ni = nr * size + nc;
        const v = board[ni];
        if (v === EMPTY) {
          if (!libSeen[ni]) {
            libSeen[ni] = 1;
            liberties.push(ni);
          }
        } else if (v === color && !visited[ni]) {
          visited[ni] = 1;
          queue.push(ni);
        }
      }
    }

    return { stones, liberties, color };
  }

  // Try playing at (r, c) for `side` ('B'|'W').
  // Checks bounds, empty, capture, suicide, simple Ko, and optional superko set.
  function tryPlay(board, size, r, c, side, koIndex = -1, prevHashes = null) {
    if (r < 0 || r >= size || c < 0 || c >= size) {
      return { ok: false, reason: 'bounds' };
    }
    const pos = r * size + c;
    if (board[pos] !== EMPTY) {
      return { ok: false, reason: 'occupied' };
    }
    if (pos === koIndex) {
      return { ok: false, reason: 'ko' };
    }

    const me = sideToVal(side);
    const enemy = oppVal(me);
    const nextBoard = cloneBoard(board);
    nextBoard[pos] = me;

    // 1. Check adjacent enemy groups for capture
    const captured = [];
    const checkedEnemy = new Uint8Array(size * size);

    for (let d = 0; d < 4; d++) {
      const nr = r + DIRS[d][0];
      const nc = c + DIRS[d][1];
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      const ni = nr * size + nc;
      if (nextBoard[ni] === enemy && !checkedEnemy[ni]) {
        const grp = getGroup(nextBoard, size, nr, nc);
        for (let i = 0; i < grp.stones.length; i++) checkedEnemy[grp.stones[i]] = 1;
        if (grp.liberties.length === 0) {
          for (let i = 0; i < grp.stones.length; i++) {
            const si = grp.stones[i];
            nextBoard[si] = EMPTY;
            captured.push(si);
          }
        }
      }
    }

    // 2. Check own group liberties -> Suicide rule!
    const myGroup = getGroup(nextBoard, size, r, c);
    if (myGroup.liberties.length === 0) {
      return { ok: false, reason: 'suicide' };
    }

    // 3. Check Positional Superko if history hashes are provided
    const hash = boardHash(nextBoard);
    if (prevHashes && prevHashes.has(hash)) {
      return { ok: false, reason: 'ko' };
    }

    // 4. Detect Simple Ko point for next turn:
    // Exactly 1 stone captured AND our placed stone is a single-stone group with exactly 1 liberty (the captured point)
    let nextKo = -1;
    if (captured.length === 1 && myGroup.stones.length === 1 && myGroup.liberties.length === 1) {
      nextKo = captured[0];
    }

    // 5. Detect if any remaining adjacent enemy group was just put into Atari (1 liberty)
    let atariCount = 0;
    const checkedAtari = new Uint8Array(size * size);
    for (let d = 0; d < 4; d++) {
      const nr = r + DIRS[d][0];
      const nc = c + DIRS[d][1];
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      const ni = nr * size + nc;
      if (nextBoard[ni] === enemy && !checkedAtari[ni]) {
        const grp = getGroup(nextBoard, size, nr, nc);
        for (let i = 0; i < grp.stones.length; i++) checkedAtari[grp.stones[i]] = 1;
        if (grp.liberties.length === 1) atariCount += grp.stones.length;
      }
    }

    return {
      ok: true,
      board: nextBoard,
      captured,
      nextKo,
      hash,
      myLiberties: myGroup.liberties.length,
      atariCount
    };
  }

  // Scan all groups on board and return list of groups currently in Atari (1 liberty)
  function findAtariStones(board, size) {
    const visited = new Uint8Array(size * size);
    const inAtari = new Uint8Array(size * size);
    for (let i = 0; i < size * size; i++) {
      if (board[i] === EMPTY || visited[i]) continue;
      const r = (i / size) | 0;
      const c = i % size;
      const grp = getGroup(board, size, r, c);
      for (let k = 0; k < grp.stones.length; k++) visited[grp.stones[k]] = 1;
      if (grp.liberties.length === 1) {
        for (let k = 0; k < grp.stones.length; k++) inAtari[grp.stones[k]] = 1;
      }
    }
    return inAtari;
  }

  // Exact Chinese Area Scoring + Visual Territory Map
  // Each empty connected region bordered ONLY by Black -> Black territory; ONLY by White -> White territory; both/none -> Neutral (Dame)
  function scoreBoard(board, size, komi = 5.5) {
    const visited = new Uint8Array(size * size);
    const territoryMap = new Uint8Array(size * size); // 0=neutral/stone, 1=Black terr, 2=White terr
    let blackStones = 0;
    let whiteStones = 0;
    let blackTerr = 0;
    let whiteTerr = 0;

    for (let i = 0; i < size * size; i++) {
      if (board[i] === BLACK) blackStones++;
      else if (board[i] === WHITE) whiteStones++;
    }

    for (let i = 0; i < size * size; i++) {
      if (board[i] !== EMPTY || visited[i]) continue;
      const queue = [i];
      const region = [];
      visited[i] = 1;
      let touchesB = false;
      let touchesW = false;

      let head = 0;
      while (head < queue.length) {
        const cur = queue[head++];
        region.push(cur);
        const r = (cur / size) | 0;
        const c = cur % size;
        for (let d = 0; d < 4; d++) {
          const nr = r + DIRS[d][0];
          const nc = c + DIRS[d][1];
          if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
          const ni = nr * size + nc;
          const v = board[ni];
          if (v === BLACK) touchesB = true;
          else if (v === WHITE) touchesW = true;
          else if (!visited[ni]) {
            visited[ni] = 1;
            queue.push(ni);
          }
        }
      }

      if (touchesB && !touchesW) {
        blackTerr += region.length;
        for (let k = 0; k < region.length; k++) territoryMap[region[k]] = BLACK;
      } else if (touchesW && !touchesB) {
        whiteTerr += region.length;
        for (let k = 0; k < region.length; k++) territoryMap[region[k]] = WHITE;
      }
    }

    const blackTotal = blackStones + blackTerr;
    const whiteTotal = whiteStones + whiteTerr + komi;
    const winner = blackTotal > whiteTotal ? 'B' : 'W';
    const margin = Math.abs(blackTotal - whiteTotal);

    return {
      blackStones,
      whiteStones,
      blackTerr,
      whiteTerr,
      komi,
      blackTotal,
      whiteTotal,
      winner,
      margin,
      territoryMap
    };
  }

  // Helper: Check if empty point (r, c) is a true eye of `color` (avoid filling own eye!)
  function isOwnEye(board, size, r, c, color) {
    if (board[r * size + c] !== EMPTY) return false;
    // All orthogonal neighbors must be friendly
    for (let d = 0; d < 4; d++) {
      const nr = r + DIRS[d][0];
      const nc = c + DIRS[d][1];
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      if (board[nr * size + nc] !== color) return false;
    }
    // Diagonal check: on edge/corner all diagonals must be friendly; in center at most 1 enemy diagonal allowed
    const diags = [[-1,-1],[-1,1],[1,-1],[1,1]];
    let diagCount = 0;
    let enemyDiag = 0;
    const enemy = oppVal(color);
    for (let d = 0; d < 4; d++) {
      const nr = r + diags[d][0];
      const nc = c + diags[d][1];
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      diagCount++;
      if (board[nr * size + nc] === enemy) enemyDiag++;
    }
    if (diagCount < 4) return enemyDiag === 0;
    return enemyDiag <= 1;
  }

  return {
    EMPTY,
    BLACK,
    WHITE,
    DIRS,
    sideToVal,
    valToSide,
    oppVal,
    oppSide,
    createBoard,
    cloneBoard,
    boardHash,
    idx,
    getGroup,
    tryPlay,
    findAtariStones,
    scoreBoard,
    isOwnEye
  };
})();
