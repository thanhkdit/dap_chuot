'use strict';

/* =======================================================================
   XIANGQI & CỜ ÚP (MYSTERY XIANGQI) COMPLETE OFFICIAL RULES ENGINE
   Board: 10 rows (0..9) x 9 cols (0..8)
   Piece encoding:
     - Revealed piece: 2 chars, e.g. 'rK', 'rR', 'bC', 'rA', 'bE'
     - Hidden Cờ Úp piece: 4 chars, e.g. 'rR?P'
         [0] = side ('r'|'b')
         [1] = slotType (initial position movement type for 1st move!)
         [2] = '?'
         [3] = realType (true piece identity revealed after 1st move!)
   Cờ Úp official Vietnamese rules:
     - Both Generals ('rK','bK') start face-up.
     - Remaining 15 pieces per side are shuffled randomly face-down into the 15 slots.
     - First move of a hidden piece uses its slotType; upon moving it flips face-up to realType!
     - Revealed Advisor ('A') moves 1 diagonal ANYWHERE on the board (can leave palace & cross river!).
     - Revealed Elephant ('E') moves 2 diagonals (with eye-block) ANYWHERE on the board (can cross river!).
     - Revealed Advisor & Elephant CAN deliver Check to the enemy General!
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

  const POOL_15 = ['R', 'R', 'H', 'H', 'E', 'E', 'A', 'A', 'C', 'C', 'P', 'P', 'P', 'P', 'P'];

  function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function createInitialBoard(variant = 'classic') {
    if (variant !== 'coup') {
      return INITIAL_LAYOUT.map(row => row.slice());
    }
    const redPool = shuffleArray(POOL_15);
    const blkPool = shuffleArray(POOL_15);
    let ri = 0;
    let bi = 0;

    return INITIAL_LAYOUT.map(row => row.map(cell => {
      if (!cell) return null;
      if (cell[1] === 'K') return cell; // Generals always start face-up!
      if (cell[0] === 'r') return `r${cell[1]}?${redPool[ri++]}`;
      return `b${cell[1]}?${blkPool[bi++]}`;
    }));
  }

  function cloneBoard(board) {
    return board.map(row => row.slice());
  }

  function sideOf(piece) {
    if (!piece) return null;
    return piece[0] === 'r' ? 'R' : 'B';
  }

  function isHidden(piece) {
    return Boolean(piece && piece.length === 4 && piece[2] === '?');
  }

  // Active movement type right now (slotType if hidden, realType if revealed)
  function typeOf(piece) {
    return piece ? piece[1] : null;
  }

  function realTypeOf(piece) {
    if (!piece) return null;
    return isHidden(piece) ? piece[3] : piece[1];
  }

  function revealPiece(piece) {
    if (!piece || !isHidden(piece)) return piece;
    return piece[0] + piece[3];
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

  // Direct attack detection supporting BOTH classic Xiangqi AND Cờ Úp!
  function isSquareAttacked(board, kr, kc, attackerSide, variant = 'classic') {
    const ap = attackerSide === 'R' ? 'r' : 'b';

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
            if (p[0] === ap && (p[1] === 'R' || (dc === 0 && p[1] === 'K'))) return true;
            screenSeen = true;
          } else {
            if (p[0] === ap && p[1] === 'C') return true;
            break;
          }
        }
        r += dr;
        c += dc;
      }
    }

    // 2. Horse attacks (reverse-check hobbling leg!)
    const horseJumps = [
      [-2, -1], [-2, 1], [2, -1], [2, 1],
      [-1, -2], [1, -2], [-1, 2], [1, 2]
    ];
    for (let i = 0; i < 8; i++) {
      const hr = kr + horseJumps[i][0];
      const hc = kc + horseJumps[i][1];
      if (!inBounds(hr, hc)) continue;
      const p = board[hr][hc];
      if (!p || p[0] !== ap || p[1] !== 'H') continue;
      const dr = kr - hr;
      const dc = kc - hc;
      const legR = hr + (Math.abs(dr) === 2 ? Math.sign(dr) : 0);
      const legC = hc + (Math.abs(dc) === 2 ? Math.sign(dc) : 0);
      if (!board[legR][legC]) return true;
    }

    // 3. Pawn attacks
    const pawnBackR = attackerSide === 'R' ? kr + 1 : kr - 1;
    if (inBounds(pawnBackR, kc)) {
      const bp = board[pawnBackR][kc];
      if (bp && bp[0] === ap && bp[1] === 'P') return true;
    }
    if (hasCrossedRiver(kr, attackerSide)) {
      if (kc - 1 >= 0) {
        const lp = board[kr][kc - 1];
        if (lp && lp[0] === ap && lp[1] === 'P') return true;
      }
      if (kc + 1 < COLS) {
        const rp = board[kr][kc + 1];
        if (rp && rp[0] === ap && rp[1] === 'P') return true;
      }
    }

    // 4. Cờ Úp special checks: Revealed Advisor (1 diagonal) & Revealed Elephant (2 diagonals, eye unblocked) can cross river & check the General!
    if (variant === 'coup') {
      const diag1 = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
      for (let i = 0; i < 4; i++) {
        const ar = kr + diag1[i][0];
        const ac = kc + diag1[i][1];
        if (inBounds(ar, ac)) {
          const p = board[ar][ac];
          if (p && p[0] === ap && p[1] === 'A' && !isHidden(p)) return true;
        }
        const er = kr + diag1[i][0] * 2;
        const ec = kc + diag1[i][1] * 2;
        if (inBounds(er, ec)) {
          const p = board[er][ec];
          if (p && p[0] === ap && p[1] === 'E' && !isHidden(p)) {
            const eyeR = kr + diag1[i][0];
            const eyeC = kc + diag1[i][1];
            if (!board[eyeR][eyeC]) return true;
          }
        }
      }
    }

    return false;
  }

  function isInCheck(board, side, variant = 'classic') {
    const k = findKing(board, side);
    if (!k) return true;
    return isSquareAttacked(board, k.r, k.c, oppSide(side), variant);
  }

  function generatePseudoMovesForPiece(board, r, c, out, variant = 'classic') {
    const piece = board[r][c];
    if (!piece) return;
    const side = sideOf(piece);
    const type = typeOf(piece);
    const hidden = isHidden(piece);

    const pushIfValid = (nr, nc) => {
      if (!inBounds(nr, nc)) return false;
      const target = board[nr][nc];
      if (target && sideOf(target) === side) return false;
      out.push({
        fr: r, fc: c, tr: nr, tc: nc,
        piece,
        captured: target || null,
        revealed: hidden ? revealPiece(piece) : null
      });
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
      // In Cờ Úp: a REVEALED Advisor moves freely anywhere on the board (leaves palace & crosses river!)
      // While still hidden in initial slot (or in classic Xiangqi), Advisor stays inside palace.
      const freeAdvisor = variant === 'coup' && !hidden;
      for (let i = 0; i < 4; i++) {
        const nr = r + dirs[i][0];
        const nc = c + dirs[i][1];
        if (freeAdvisor ? inBounds(nr, nc) : inPalace(nr, nc, side)) {
          pushIfValid(nr, nc);
        }
      }
    } else if (type === 'E') {
      const dirs = [[-2, -2], [-2, 2], [2, -2], [2, 2]];
      // In Cờ Úp: a REVEALED Elephant can cross the river freely (still obeys eye-blocking!)
      const freeElephant = variant === 'coup' && !hidden;
      for (let i = 0; i < 4; i++) {
        const nr = r + dirs[i][0];
        const nc = c + dirs[i][1];
        if (!inBounds(nr, nc)) continue;
        if (!freeElephant && !isOwnHalf(nr, side)) continue;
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
            out.push({ fr: r, fc: c, tr: nr, tc: nc, piece, captured: null, revealed: hidden ? revealPiece(piece) : null });
          } else {
            if (sideOf(target) !== side) {
              out.push({ fr: r, fc: c, tr: nr, tc: nc, piece, captured: target, revealed: hidden ? revealPiece(piece) : null });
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
              out.push({ fr: r, fc: c, tr: nr, tc: nc, piece, captured: null, revealed: hidden ? revealPiece(piece) : null });
            } else {
              jumped = true;
            }
          } else if (target) {
            if (sideOf(target) !== side) {
              out.push({ fr: r, fc: c, tr: nr, tc: nc, piece, captured: target, revealed: hidden ? revealPiece(piece) : null });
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
    const moving = board[mv.fr][mv.fc];
    board[mv.tr][mv.tc] = isHidden(moving) ? revealPiece(moving) : moving;
    board[mv.fr][mv.fc] = null;
    return { prevCaptured, prevPiece: moving };
  }

  function unmakeMoveInPlace(board, mv, undo) {
    board[mv.fr][mv.fc] = undo.prevPiece;
    board[mv.tr][mv.tc] = undo.prevCaptured;
  }

  function getLegalMoves(board, side, onlyCaptures = false, variant = 'classic') {
    const pseudo = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const p = board[r][c];
        if (p && sideOf(p) === side) {
          generatePseudoMovesForPiece(board, r, c, pseudo, variant);
        }
      }
    }
    const legal = [];
    for (let i = 0; i < pseudo.length; i++) {
      const mv = pseudo[i];
      if (onlyCaptures && !mv.captured) continue;
      const undo = makeMoveInPlace(board, mv);
      const illegal = isInCheck(board, side, variant) || kingsFacing(board);
      unmakeMoveInPlace(board, mv, undo);
      if (!illegal) legal.push(mv);
    }
    return legal;
  }

  function getLegalMovesFrom(board, r, c, variant = 'classic') {
    const p = board[r][c];
    if (!p) return [];
    const side = sideOf(p);
    const pseudo = [];
    generatePseudoMovesForPiece(board, r, c, pseudo, variant);
    const legal = [];
    for (let i = 0; i < pseudo.length; i++) {
      const mv = pseudo[i];
      const undo = makeMoveInPlace(board, mv);
      const illegal = isInCheck(board, side, variant) || kingsFacing(board);
      unmakeMoveInPlace(board, mv, undo);
      if (!illegal) legal.push(mv);
    }
    return legal;
  }

  function hasOnlyDefensivePieces(board, variant = 'classic') {
    // In Cờ Úp, even revealed Advisors & Elephants can cross the river & attack, and hidden pieces could be anything!
    if (variant === 'coup') {
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const p = board[r][c];
          if (p && p[1] !== 'K') return false;
        }
      }
      return true;
    }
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
        const p = board[r][c];
        s += p ? (isHidden(p) ? p.slice(0, 3) : p) : '..';
      }
    }
    return s;
  }

  function evaluateGameStatus(board, nextTurn, halfMoveNoCapture, repCount, variant = 'classic') {
    const legal = getLegalMoves(board, nextTurn, false, variant);
    const inCheck = isInCheck(board, nextTurn, variant);

    if (legal.length === 0) {
      return {
        over: true,
        winner: oppSide(nextTurn),
        reason: inCheck ? 'checkmate' : 'stalemate',
        inCheck
      };
    }

    if (hasOnlyDefensivePieces(board, variant)) {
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

  function getPremoveTargetsFrom(board, r, c) {
    const p = board[r][c];
    if (!p) return [];
    const side = sideOf(p);
    const type = typeOf(p);
    const targets = [];

    if (type === 'K') {
      const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (let i = 0; i < 4; i++) {
        const nr = r + dirs[i][0], nc = c + dirs[i][1];
        if (inPalace(nr, nc, side)) targets.push({ r: nr, c: nc });
      }
      return targets;
    }
    if (type === 'A') {
      const dirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
      for (let i = 0; i < 4; i++) {
        const nr = r + dirs[i][0], nc = c + dirs[i][1];
        if (inPalace(nr, nc, side)) targets.push({ r: nr, c: nc });
      }
      return targets;
    }
    if (type === 'E') {
      const dirs = [[-2, -2], [-2, 2], [2, -2], [2, 2]];
      for (let i = 0; i < 4; i++) {
        const nr = r + dirs[i][0], nc = c + dirs[i][1];
        if (inBounds(nr, nc) && isOwnHalf(nr, side)) targets.push({ r: nr, c: nc });
      }
      return targets;
    }
    if (type === 'H') {
      const jumps = [[-2, -1], [-2, 1], [2, -1], [2, 1], [-1, -2], [1, -2], [-1, 2], [1, 2]];
      for (let i = 0; i < 8; i++) {
        const nr = r + jumps[i][0], nc = c + jumps[i][1];
        if (inBounds(nr, nc)) targets.push({ r: nr, c: nc });
      }
      return targets;
    }
    if (type === 'R' || type === 'C') {
      for (let nr = 0; nr < ROWS; nr++) {
        if (nr !== r) targets.push({ r: nr, c });
      }
      for (let nc = 0; nc < COLS; nc++) {
        if (nc !== c) targets.push({ r, c: nc });
      }
      return targets;
    }
    if (type === 'P') {
      const fwd = side === 'R' ? -1 : 1;
      if (inBounds(r + fwd, c)) targets.push({ r: r + fwd, c });
      if (hasCrossedRiver(r, side)) {
        if (inBounds(r, c - 1)) targets.push({ r, c: c - 1 });
        if (inBounds(r, c + 1)) targets.push({ r, c: c + 1 });
      }
      return targets;
    }
    return targets;
  }

  function formatMoveNotation(mv, isCheck) {
    const rev = revealPiece(mv.piece);
    const side = sideOf(rev);
    const t = rev[1];
    const pCode = { K: 'Tg', A: 'S', E: 'T', H: 'M', R: 'X', C: 'P', P: 'B' }[t] || t;
    const fCol = side === 'R' ? (9 - mv.fc) : (mv.fc + 1);
    const tCol = side === 'R' ? (9 - mv.tc) : (mv.tc + 1);
    const suffix = isCheck ? '+' : '';

    if (mv.fr === mv.tr) {
      return `${pCode}${fCol}-${tCol}${suffix}`;
    }
    const isForward = side === 'R' ? (mv.tr < mv.fr) : (mv.tr > mv.fr);
    const dirSym = isForward ? '.' : '/';
    const isDiag = t === 'H' || t === 'A' || t === 'E';
    const dest = isDiag ? tCol : Math.abs(mv.tr - mv.fr);
    return `${pCode}${fCol}${dirSym}${dest}${suffix}`;
  }

  return {
    ROWS,
    COLS,
    createInitialBoard,
    cloneBoard,
    sideOf,
    isHidden,
    typeOf,
    realTypeOf,
    revealPiece,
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
    getPremoveTargetsFrom,
    formatMoveNotation,
    positionKey,
    evaluateGameStatus
  };
})();
