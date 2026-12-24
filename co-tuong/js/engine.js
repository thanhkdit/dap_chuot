'use strict';

/* =======================================================================
   XIANGQI (CỜ TƯỚNG) COMPLETE OFFICIAL RULES ENGINE
   Board: 10 rows (0..9) x 9 cols (0..8)
   Side 'R' (Red) starts bottom (rows 5..9), moves first.
   Side 'B' (Black) starts top (rows 0..4).
   Cell value: null or string like 'rK', 'rR', 'bC', 'bP'
   ======================================================================= */
const XiangqiEngine = (function () {
  const ROWS = 10;
  const COLS = 9;

  const INITIAL_LAYOUT = [
    ['bR', 'bH', 'bE', 'bA', 'bK', 'bA', 'bE', 'bH', 'bR'],
    [null, null, null, null, null, null, null, null, null],
    [null, 'bC', null, null, null, null, null, 'bC', null],
    ['bP', null, 'bP', null, 'bP', null, 'bP', null, 'bP'],
    [null, null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null, null],
    ['rP', null, 'rP', null, 'rP', null, 'rP', null, 'rP'],
    [null, 'rC', null, null, null, null, null, 'rC', null],
    [null, null, null, null, null, null, null, null, null],
    ['rR', 'rH', 'rE', 'rA', 'rK', 'rA', 'rE', 'rH', 'rR']
  ];

  function createInitialBoard() {
    return INITIAL_LAYOUT.map(row => row.slice());
  }

  function cloneBoard(board) {
    return board.map(row => row.slice());
  }

  function sideOf(piece) {
    if (!piece) return null;
    return piece[0] === 'r' ? 'R' : 'B';
  }

  function typeOf(piece) {
    return piece ? piece[1] : null;
  }

  function oppSide(side) {
    return side === 'R' ? 'B' : 'R';
  }

  function inBounds(r, c) {
    return r >= 0 && r < ROWS && c >= 0 && c < COLS;
  }

  function inPalace(r, c, side) {
    if (c < 3 || c > 5) return false;
    return side === 'R' ? (r >= 7 && r <= 9) : (r >= 0 && r <= 2);
  }

  function isOwnHalf(r, side) {
    return side === 'R' ? r >= 5 : r <= 4;
  }

  function hasCrossedRiver(r, side) {
    return side === 'R' ? r <= 4 : r >= 5;
  }

  function findKing(board, side) {
    const target = (side === 'R' ? 'r' : 'b') + 'K';
    const rStart = side === 'R' ? 7 : 0;
    const rEnd = side === 'R' ? 9 : 2;
    for (let r = rStart; r <= rEnd; r++) {
      for (let c = 3; c <= 5; c++) {
        if (board[r][c] === target) return { r, c };
      }
    }
    return null;
  }

  function kingsFacing(board) {
    const rK = findKing(board, 'R');
    const bK = findKing(board, 'B');
    if (!rK || !bK) return false;
    if (rK.c !== bK.c) return false;
    const col = rK.c;
    for (let r = bK.r + 1; r < rK.r; r++) {
      if (board[r][col]) return false;
    }
    return true;
  }

  // Fast direct attack detection on square (kr, kc) by attackerSide
  function isSquareAttacked(board, kr, kc, attackerSide) {
    const ap = attackerSide === 'R' ? 'r' : 'b';
    const enemyR = ap + 'R';
    const enemyC = ap + 'C';
    const enemyK = ap + 'K';
    const enemyH = ap + 'H';
    const enemyP = ap + 'P';

    // 1. Orthogonal rays: Rook, Cannon, and Flying General
    const ortho = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (let d = 0; d < 4; d++) {
      const dr = ortho[d][0];
      const dc = ortho[d][1];
      let r = kr + dr;
      let c = kc + dc;
      let screenSeen = false;
      while (r >= 0 && r < ROWS && c >= 0 && c < COLS) {
        const p = board[r][c];
        if (p) {
          if (!screenSeen) {
            if (p === enemyR || (dc === 0 && p === enemyK)) return true;
            screenSeen = true;
          } else {
            if (p === enemyC) return true;
            break;
          }
        }
        r += dr;
        c += dc;
      }
    }

    // 2. Horse attacks (reverse-check hobbling leg!)
    // From horse at (hr, hc) moving to (kr, kc), the leg is adjacent to (hr, hc) along the 2-step axis.
    const horseJumps = [
      [-2, -1, -1, -1], [-2, 1, -1, 1],
      [2, -1, 1, -1],   [2, 1, 1, 1],
      [-1, -2, -1, -1], [1, -2, 1, -1],
      [-1, 2, -1, 1],   [1, 2, 1, 1]
    ];
    for (let i = 0; i < 8; i++) {
      const hr = kr + horseJumps[i][0];
      const hc = kc + horseJumps[i][1];
      if (!inBounds(hr, hc) || board[hr][hc] !== enemyH) continue;
      // The horse leg is 1 step from (hr, hc) toward (kr, kc) along the longer axis
      const dr = kr - hr;
      const dc = kc - hc;
      const legR = hr + (Math.abs(dr) === 2 ? Math.sign(dr) : 0);
      const legC = hc + (Math.abs(dc) === 2 ? Math.sign(dc) : 0);
      if (!board[legR][legC]) return true;
    }

    // 3. Pawn attacks
    // Red pawn moves up (dr = -1), so an attacking Red pawn sits at (kr + 1, kc), or sideways if crossed river (r <= 4)
    // Black pawn moves down (dr = +1), so an attacking Black pawn sits at (kr - 1, kc), or sideways if crossed river (r >= 5)
    const pawnBackR = attackerSide === 'R' ? kr + 1 : kr - 1;
    if (inBounds(pawnBackR, kc) && board[pawnBackR][kc] === enemyP) return true;
    if (hasCrossedRiver(kr, attackerSide)) {
      if (kc - 1 >= 0 && board[kr][kc - 1] === enemyP) return true;
      if (kc + 1 < COLS && board[kr][kc + 1] === enemyP) return true;
    }

    return false;
  }

  function isInCheck(board, side) {
    const k = findKing(board, side);
    if (!k) return true;
    return isSquareAttacked(board, k.r, k.c, oppSide(side));
  }

  function generatePseudoMovesForPiece(board, r, c, out) {
    const piece = board[r][c];
    if (!piece) return;
    const side = sideOf(piece);
    const type = typeOf(piece);

    const pushIfValid = (nr, nc) => {
      if (!inBounds(nr, nc)) return false;
      const target = board[nr][nc];
      if (target && sideOf(target) === side) return false;
      out.push({ fr: r, fc: c, tr: nr, tc: nc, piece, captured: target || null });
      return !target;
    };

    if (type === 'K') {
      const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (let i = 0; i < 4; i++) {
        const nr = r + dirs[i][0];
        const nc = c + dirs[i][1];
        if (inPalace(nr, nc, side)) pushIfValid(nr, nc);
      }
    } else if (type === 'A') {
      const dirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
      for (let i = 0; i < 4; i++) {
        const nr = r + dirs[i][0];
        const nc = c + dirs[i][1];
        if (inPalace(nr, nc, side)) pushIfValid(nr, nc);
      }
    } else if (type === 'E') {
      const dirs = [[-2, -2], [-2, 2], [2, -2], [2, 2]];
      for (let i = 0; i < 4; i++) {
        const nr = r + dirs[i][0];
        const nc = c + dirs[i][1];
        if (!inBounds(nr, nc) || !isOwnHalf(nr, side)) continue;
        const eyeR = r + dirs[i][0] / 2;
        const eyeC = c + dirs[i][1] / 2;
        if (!board[eyeR][eyeC]) pushIfValid(nr, nc);
      }
    } else if (type === 'H') {
      const moves = [
        [-2, -1, -1, 0], [-2, 1, -1, 0],
        [2, -1, 1, 0],   [2, 1, 1, 0],
        [-1, -2, 0, -1], [1, -2, 0, -1],
        [-1, 2, 0, 1],   [1, 2, 0, 1]
      ];
      for (let i = 0; i < 8; i++) {
        const legR = r + moves[i][2];
        const legC = c + moves[i][3];
        if (!inBounds(legR, legC) || board[legR][legC]) continue;
        pushIfValid(r + moves[i][0], c + moves[i][1]);
      }
    } else if (type === 'R') {
      const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (let d = 0; d < 4; d++) {
        const dr = dirs[d][0];
        const dc = dirs[d][1];
        let nr = r + dr;
        let nc = c + dc;
        while (inBounds(nr, nc)) {
          const target = board[nr][nc];
          if (!target) {
            out.push({ fr: r, fc: c, tr: nr, tc: nc, piece, captured: null });
          } else {
            if (sideOf(target) !== side) {
              out.push({ fr: r, fc: c, tr: nr, tc: nc, piece, captured: target });
            }
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
    } else if (type === 'C') {
      const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (let d = 0; d < 4; d++) {
        const dr = dirs[d][0];
        const dc = dirs[d][1];
        let nr = r + dr;
        let nc = c + dc;
        let jumped = false;
        while (inBounds(nr, nc)) {
          const target = board[nr][nc];
          if (!jumped) {
            if (!target) {
              out.push({ fr: r, fc: c, tr: nr, tc: nc, piece, captured: null });
            } else {
              jumped = true;
            }
          } else if (target) {
            if (sideOf(target) !== side) {
              out.push({ fr: r, fc: c, tr: nr, tc: nc, piece, captured: target });
            }
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
    } else if (type === 'P') {
      const fwd = side === 'R' ? -1 : 1;
      pushIfValid(r + fwd, c);
      if (hasCrossedRiver(r, side)) {
        pushIfValid(r, c - 1);
        pushIfValid(r, c + 1);
      }
    }
  }

  function makeMoveInPlace(board, mv) {
    const prevCaptured = board[mv.tr][mv.tc];
    board[mv.tr][mv.tc] = board[mv.fr][mv.fc];
    board[mv.fr][mv.fc] = null;
    return prevCaptured;
  }

  function unmakeMoveInPlace(board, mv, prevCaptured) {
    board[mv.fr][mv.fc] = board[mv.tr][mv.tc];
    board[mv.tr][mv.tc] = prevCaptured;
  }

  function getLegalMoves(board, side, onlyCaptures = false) {
    const pseudo = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const p = board[r][c];
        if (p && sideOf(p) === side) {
          generatePseudoMovesForPiece(board, r, c, pseudo);
        }
      }
    }
    const legal = [];
    for (let i = 0; i < pseudo.length; i++) {
      const mv = pseudo[i];
      if (onlyCaptures && !mv.captured) continue;
      const cap = makeMoveInPlace(board, mv);
      const illegal = isInCheck(board, side) || kingsFacing(board);
      unmakeMoveInPlace(board, mv, cap);
      if (!illegal) legal.push(mv);
    }
    return legal;
  }

  function getLegalMovesFrom(board, r, c) {
    const p = board[r][c];
    if (!p) return [];
    const side = sideOf(p);
    const pseudo = [];
    generatePseudoMovesForPiece(board, r, c, pseudo);
    const legal = [];
    for (let i = 0; i < pseudo.length; i++) {
      const mv = pseudo[i];
      const cap = makeMoveInPlace(board, mv);
      const illegal = isInCheck(board, side) || kingsFacing(board);
      unmakeMoveInPlace(board, mv, cap);
      if (!illegal) legal.push(mv);
    }
    return legal;
  }

  function hasOnlyDefensivePieces(board) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const p = board[r][c];
        if (!p) continue;
        const t = p[1];
        if (t === 'R' || t === 'H' || t === 'C' || t === 'P') return false;
      }
    }
    return true;
  }

  function positionKey(board, turn) {
    let s = turn + ':';
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        s += board[r][c] || '..';
      }
    }
    return s;
  }

  function evaluateGameStatus(board, nextTurn, halfMoveNoCapture, repCount) {
    const legal = getLegalMoves(board, nextTurn);
    const inCheck = isInCheck(board, nextTurn);

    if (legal.length === 0) {
      // In Xiangqi, BOTH checkmate AND stalemate (khốn bí) are a LOSS for the player with no moves!
      return {
        over: true,
        winner: oppSide(nextTurn),
        reason: inCheck ? 'checkmate' : 'stalemate',
        inCheck
      };
    }

    if (hasOnlyDefensivePieces(board)) {
      return { over: true, winner: null, reason: 'insufficient', inCheck: false };
    }
    if (halfMoveNoCapture >= 120) {
      return { over: true, winner: null, reason: 'sixty-move', inCheck: false };
    }
    if (repCount >= 3) {
      return { over: true, winner: null, reason: 'repetition', inCheck: false };
    }

    return { over: false, winner: null, reason: null, inCheck };
  }

  return {
    ROWS,
    COLS,
    createInitialBoard,
    cloneBoard,
    sideOf,
    typeOf,
    oppSide,
    inBounds,
    inPalace,
    hasCrossedRiver,
    findKing,
    kingsFacing,
    isInCheck,
    makeMoveInPlace,
    unmakeMoveInPlace,
    getLegalMoves,
    getLegalMovesFrom,
    positionKey,
    evaluateGameStatus
  };
})();
