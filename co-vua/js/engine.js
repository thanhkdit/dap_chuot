'use strict';

/* =======================================================================
   FIDE CHESS (CỜ VUA) COMPLETE OFFICIAL RULES ENGINE
   Board: 8 rows (0..7) x 8 cols (0..7)
   Side 'W' (White) starts bottom (rows 6..7), moves first.
   Side 'B' (Black) starts top (rows 0..1).
   Full rules: Castling, En Passant, Promotion (Q/R/B/N), Check, Checkmate,
   Stalemate (Hòa Pat), Insufficient Material, 50-move, 3-fold repetition.
   ======================================================================= */
const ChessEngine = (function () {
  const SIZE = 8;

  const INITIAL_LAYOUT = [
    ['bR', 'bN', 'bB', 'bQ', 'bK', 'bB', 'bN', 'bR'],
    ['bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP'],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    ['wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP'],
    ['wR', 'wN', 'wB', 'wQ', 'wK', 'wB', 'wN', 'wR']
  ];

  function createInitialPosition() {
    return {
      board: INITIAL_LAYOUT.map(row => row.slice()),
      castling: { wK: true, wQ: true, bK: true, bQ: true },
      enPassant: null
    };
  }

  function clonePosition(pos) {
    return {
      board: pos.board.map(row => row.slice()),
      castling: { ...pos.castling },
      enPassant: pos.enPassant ? { r: pos.enPassant.r, c: pos.enPassant.c } : null
    };
  }

  function sideOf(piece) {
    if (!piece) return null;
    return piece[0] === 'w' ? 'W' : 'B';
  }

  function typeOf(piece) {
    return piece ? piece[1] : null;
  }

  function oppSide(side) {
    return side === 'W' ? 'B' : 'W';
  }

  function inBounds(r, c) {
    return r >= 0 && r < SIZE && c >= 0 && c < SIZE;
  }

  function findKing(board, side) {
    const target = (side === 'W' ? 'w' : 'b') + 'K';
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (board[r][c] === target) return { r, c };
      }
    }
    return null;
  }

  function isSquareAttacked(board, r, c, attackerSide) {
    const ap = attackerSide === 'W' ? 'w' : 'b';

    // 1. Pawn attacks
    // White pawns attack upwards (from r+1, c±1); Black pawns attack downwards (from r-1, c±1)
    const pawnR = attackerSide === 'W' ? r + 1 : r - 1;
    if (pawnR >= 0 && pawnR < SIZE) {
      if (c - 1 >= 0 && board[pawnR][c - 1] === ap + 'P') return true;
      if (c + 1 < SIZE && board[pawnR][c + 1] === ap + 'P') return true;
    }

    // 2. Knight attacks
    const kn = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
    for (let i = 0; i < 8; i++) {
      const nr = r + kn[i][0], nc = c + kn[i][1];
      if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && board[nr][nc] === ap + 'N') return true;
    }

    // 3. King attacks (adjacent)
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && board[nr][nc] === ap + 'K') return true;
      }
    }

    // 4. Orthogonal rays (Rook / Queen)
    const ortho = [[-1,0],[1,0],[0,-1],[0,1]];
    for (let d = 0; d < 4; d++) {
      let nr = r + ortho[d][0], nc = c + ortho[d][1];
      while (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) {
        const p = board[nr][nc];
        if (p) {
          if (p === ap + 'R' || p === ap + 'Q') return true;
          break;
        }
        nr += ortho[d][0];
        nc += ortho[d][1];
      }
    }

    // 5. Diagonal rays (Bishop / Queen)
    const diag = [[-1,-1],[-1,1],[1,-1],[1,1]];
    for (let d = 0; d < 4; d++) {
      let nr = r + diag[d][0], nc = c + diag[d][1];
      while (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) {
        const p = board[nr][nc];
        if (p) {
          if (p === ap + 'B' || p === ap + 'Q') return true;
          break;
        }
        nr += diag[d][0];
        nc += diag[d][1];
      }
    }

    return false;
  }

  function isInCheck(board, side) {
    const k = findKing(board, side);
    if (!k) return true;
    return isSquareAttacked(board, k.r, k.c, oppSide(side));
  }

  function generatePseudoMovesForPiece(pos, r, c, out) {
    const board = pos.board;
    const piece = board[r][c];
    if (!piece) return;
    const side = sideOf(piece);
    const type = typeOf(piece);
    const opp = oppSide(side);

    if (type === 'P') {
      const dir = side === 'W' ? -1 : 1;
      const startRow = side === 'W' ? 6 : 1;
      const promoRow = side === 'W' ? 0 : 7;

      const pushPawnMove = (tr, tc, captured, extra) => {
        if (tr === promoRow) {
          const promos = ['Q', 'R', 'B', 'N'];
          for (let i = 0; i < 4; i++) {
            out.push({ fr: r, fc: c, tr, tc, piece, captured, promo: promos[i], ...extra });
          }
        } else {
          out.push({ fr: r, fc: c, tr, tc, piece, captured, promo: null, ...extra });
        }
      };

      // 1 step forward
      const r1 = r + dir;
      if (inBounds(r1, c) && !board[r1][c]) {
        pushPawnMove(r1, c, null, {});
        // 2 steps forward from start row
        const r2 = r + dir * 2;
        if (r === startRow && !board[r2][c]) {
          out.push({ fr: r, fc: c, tr: r2, tc: c, piece, captured: null, promo: null, doublePawn: true });
        }
      }

      // Diagonal captures + En Passant
      const caps = [c - 1, c + 1];
      for (let i = 0; i < 2; i++) {
        const nc = caps[i];
        if (!inBounds(r1, nc)) continue;
        const target = board[r1][nc];
        if (target && sideOf(target) === opp) {
          pushPawnMove(r1, nc, target, {});
        } else if (pos.enPassant && pos.enPassant.r === r1 && pos.enPassant.c === nc) {
          const epCaptured = board[r][nc];
          if (epCaptured && sideOf(epCaptured) === opp && typeOf(epCaptured) === 'P') {
            out.push({
              fr: r, fc: c, tr: r1, tc: nc,
              piece,
              captured: epCaptured,
              promo: null,
              enPassant: true,
              epCapR: r,
              epCapC: nc
            });
          }
        }
      }
      return;
    }

    if (type === 'N') {
      const jumps = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
      for (let i = 0; i < 8; i++) {
        const nr = r + jumps[i][0], nc = c + jumps[i][1];
        if (!inBounds(nr, nc)) continue;
        const t = board[nr][nc];
        if (!t || sideOf(t) === opp) {
          out.push({ fr: r, fc: c, tr: nr, tc: nc, piece, captured: t || null, promo: null });
        }
      }
      return;
    }

    if (type === 'K') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr, nc = c + dc;
          if (!inBounds(nr, nc)) continue;
          const t = board[nr][nc];
          if (!t || sideOf(t) === opp) {
            out.push({ fr: r, fc: c, tr: nr, tc: nc, piece, captured: t || null, promo: null });
          }
        }
      }

      // Castling
      const homeRow = side === 'W' ? 7 : 0;
      const rookPiece = (side === 'W' ? 'w' : 'b') + 'R';
      if (r === homeRow && c === 4 && !isSquareAttacked(board, homeRow, 4, opp)) {
        // Kingside
        if (
          pos.castling[side === 'W' ? 'wK' : 'bK'] &&
          board[homeRow][7] === rookPiece &&
          !board[homeRow][5] && !board[homeRow][6] &&
          !isSquareAttacked(board, homeRow, 5, opp) &&
          !isSquareAttacked(board, homeRow, 6, opp)
        ) {
          out.push({ fr: homeRow, fc: 4, tr: homeRow, tc: 6, piece, captured: null, promo: null, castle: 'K' });
        }
        // Queenside
        if (
          pos.castling[side === 'W' ? 'wQ' : 'bQ'] &&
          board[homeRow][0] === rookPiece &&
          !board[homeRow][1] && !board[homeRow][2] && !board[homeRow][3] &&
          !isSquareAttacked(board, homeRow, 3, opp) &&
          !isSquareAttacked(board, homeRow, 2, opp)
        ) {
          out.push({ fr: homeRow, fc: 4, tr: homeRow, tc: 2, piece, captured: null, promo: null, castle: 'Q' });
        }
      }
      return;
    }

    // Sliding pieces: B, R, Q
    const dirs = [];
    if (type === 'B' || type === 'Q') dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
    if (type === 'R' || type === 'Q') dirs.push([-1,0],[1,0],[0,-1],[0,1]);

    for (let d = 0; d < dirs.length; d++) {
      const dr = dirs[d][0], dc = dirs[d][1];
      let nr = r + dr, nc = c + dc;
      while (inBounds(nr, nc)) {
        const t = board[nr][nc];
        if (!t) {
          out.push({ fr: r, fc: c, tr: nr, tc: nc, piece, captured: null, promo: null });
        } else {
          if (sideOf(t) === opp) {
            out.push({ fr: r, fc: c, tr: nr, tc: nc, piece, captured: t, promo: null });
          }
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  }

  function makeMoveInPlace(pos, mv) {
    const undo = {
      captured: pos.board[mv.tr][mv.tc],
      castling: { ...pos.castling },
      enPassant: pos.enPassant ? { r: pos.enPassant.r, c: pos.enPassant.c } : null,
      epRemoved: null
    };

    const board = pos.board;
    const movingPiece = mv.promo ? (mv.piece[0] + mv.promo) : mv.piece;

    board[mv.tr][mv.tc] = movingPiece;
    board[mv.fr][mv.fc] = null;

    if (mv.enPassant) {
      undo.epRemoved = board[mv.epCapR][mv.epCapC];
      board[mv.epCapR][mv.epCapC] = null;
    }

    if (mv.castle === 'K') {
      board[mv.fr][5] = board[mv.fr][7];
      board[mv.fr][7] = null;
    } else if (mv.castle === 'Q') {
      board[mv.fr][3] = board[mv.fr][0];
      board[mv.fr][0] = null;
    }

    // Update castling rights
    if (mv.piece === 'wK') { pos.castling.wK = false; pos.castling.wQ = false; }
    if (mv.piece === 'bK') { pos.castling.bK = false; pos.castling.bQ = false; }
    if ((mv.fr === 7 && mv.fc === 0) || (mv.tr === 7 && mv.tc === 0)) pos.castling.wQ = false;
    if ((mv.fr === 7 && mv.fc === 7) || (mv.tr === 7 && mv.tc === 7)) pos.castling.wK = false;
    if ((mv.fr === 0 && mv.fc === 0) || (mv.tr === 0 && mv.tc === 0)) pos.castling.bQ = false;
    if ((mv.fr === 0 && mv.fc === 7) || (mv.tr === 0 && mv.tc === 7)) pos.castling.bK = false;

    // Update en passant square
    if (mv.doublePawn) {
      pos.enPassant = { r: (mv.fr + mv.tr) / 2, c: mv.fc };
    } else {
      pos.enPassant = null;
    }

    return undo;
  }

  function unmakeMoveInPlace(pos, mv, undo) {
    const board = pos.board;
    board[mv.fr][mv.fc] = mv.piece;
    board[mv.tr][mv.tc] = undo.captured;

    if (mv.enPassant) {
      board[mv.epCapR][mv.epCapC] = undo.epRemoved;
    }
    if (mv.castle === 'K') {
      board[mv.fr][7] = board[mv.fr][5];
      board[mv.fr][5] = null;
    } else if (mv.castle === 'Q') {
      board[mv.fr][0] = board[mv.fr][3];
      board[mv.fr][3] = null;
    }

    pos.castling = undo.castling;
    pos.enPassant = undo.enPassant;
  }

  function getLegalMoves(pos, side, onlyTactical = false) {
    const pseudo = [];
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const p = pos.board[r][c];
        if (p && sideOf(p) === side) {
          generatePseudoMovesForPiece(pos, r, c, pseudo);
        }
      }
    }
    const legal = [];
    for (let i = 0; i < pseudo.length; i++) {
      const mv = pseudo[i];
      if (onlyTactical && !mv.captured && !mv.promo) continue;
      const undo = makeMoveInPlace(pos, mv);
      const illegal = isInCheck(pos.board, side);
      unmakeMoveInPlace(pos, mv, undo);
      if (!illegal) legal.push(mv);
    }
    return legal;
  }

  function getLegalMovesFrom(pos, r, c) {
    const p = pos.board[r][c];
    if (!p) return [];
    const side = sideOf(p);
    const pseudo = [];
    generatePseudoMovesForPiece(pos, r, c, pseudo);
    const legal = [];
    for (let i = 0; i < pseudo.length; i++) {
      const mv = pseudo[i];
      const undo = makeMoveInPlace(pos, mv);
      const illegal = isInCheck(pos.board, side);
      unmakeMoveInPlace(pos, mv, undo);
      if (!illegal) legal.push(mv);
    }
    return legal;
  }

  function isInsufficientMaterial(board) {
    const minors = [];
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const p = board[r][c];
        if (!p || p[1] === 'K') continue;
        const t = p[1];
        if (t === 'P' || t === 'R' || t === 'Q') return false;
        minors.push({ p, sqColor: (r + c) & 1 });
      }
    }
    if (minors.length <= 1) return true; // K vs K, K+B vs K, K+N vs K
    if (
      minors.length === 2 &&
      minors[0].p[1] === 'B' &&
      minors[1].p[1] === 'B' &&
      minors[0].sqColor === minors[1].sqColor
    ) {
      return true;
    }
    return false;
  }

  function positionKey(pos, turn) {
    let s = turn + ':';
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        s += pos.board[r][c] || '..';
      }
    }
    s += `|${pos.castling.wK ? 1 : 0}${pos.castling.wQ ? 1 : 0}${pos.castling.bK ? 1 : 0}${pos.castling.bQ ? 1 : 0}`;
    if (pos.enPassant) s += `|${pos.enPassant.r},${pos.enPassant.c}`;
    return s;
  }

  function evaluateGameStatus(pos, nextTurn, halfMoveClock, repCount) {
    const legal = getLegalMoves(pos, nextTurn, false);
    const inCheck = isInCheck(pos.board, nextTurn);

    if (legal.length === 0) {
      if (inCheck) {
        return { over: true, winner: oppSide(nextTurn), reason: 'checkmate', inCheck: true };
      }
      // Official FIDE Stalemate (Hòa Pat)!
      return { over: true, winner: null, reason: 'stalemate', inCheck: false };
    }

    if (isInsufficientMaterial(pos.board)) {
      return { over: true, winner: null, reason: 'insufficient', inCheck: false };
    }
    if (halfMoveClock >= 100) {
      return { over: true, winner: null, reason: 'fifty-move', inCheck: false };
    }
    if (repCount >= 3) {
      return { over: true, winner: null, reason: 'repetition', inCheck: false };
    }

    return { over: false, winner: null, reason: null, inCheck };
  }

  function getPremoveTargetsFrom(pos, r, c) {
    const p = pos.board[r][c];
    if (!p) return [];
    const side = sideOf(p);
    const type = typeOf(p);
    const targets = [];

    if (type === 'P') {
      const dir = side === 'W' ? -1 : 1;
      const startRow = side === 'W' ? 6 : 1;
      const r1 = r + dir;
      if (inBounds(r1, c)) {
        targets.push({ r: r1, c });
        if (r === startRow && inBounds(r + dir * 2, c)) targets.push({ r: r + dir * 2, c });
      }
      if (inBounds(r1, c - 1)) targets.push({ r: r1, c: c - 1 });
      if (inBounds(r1, c + 1)) targets.push({ r: r1, c: c + 1 });
      return targets;
    }

    if (type === 'N') {
      const jumps = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
      for (let i = 0; i < 8; i++) {
        const nr = r + jumps[i][0], nc = c + jumps[i][1];
        if (inBounds(nr, nc)) targets.push({ r: nr, c: nc });
      }
      return targets;
    }

    if (type === 'K') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr, nc = c + dc;
          if (inBounds(nr, nc)) targets.push({ r: nr, c: nc });
        }
      }
      const homeRow = side === 'W' ? 7 : 0;
      if (r === homeRow && c === 4) {
        if (pos.castling[side === 'W' ? 'wK' : 'bK']) targets.push({ r: homeRow, c: 6 });
        if (pos.castling[side === 'W' ? 'wQ' : 'bQ']) targets.push({ r: homeRow, c: 2 });
      }
      return targets;
    }

    const dirs = [];
    if (type === 'B' || type === 'Q') dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
    if (type === 'R' || type === 'Q') dirs.push([-1,0],[1,0],[0,-1],[0,1]);
    for (let d = 0; d < dirs.length; d++) {
      let nr = r + dirs[d][0], nc = c + dirs[d][1];
      while (inBounds(nr, nc)) {
        targets.push({ r: nr, c: nc });
        nr += dirs[d][0];
        nc += dirs[d][1];
      }
    }
    return targets;
  }

  function formatMoveSAN(mv, isCheck, isMate) {
    const files = 'abcdefgh';
    const suffix = isMate ? '#' : (isCheck ? '+' : '');
    if (mv.castle === 'K') return 'O-O' + suffix;
    if (mv.castle === 'Q') return 'O-O-O' + suffix;
    const type = mv.piece[1];
    const dest = files[mv.tc] + String(8 - mv.tr);
    let txt = '';
    if (type === 'P') {
      txt = mv.captured ? (files[mv.fc] + 'x' + dest) : dest;
      if (mv.promo) txt += '=' + mv.promo;
    } else {
      const sym = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘' }[type] || type;
      txt = sym + (mv.captured ? 'x' : '') + dest;
    }
    return txt + suffix;
  }

  return {
    SIZE,
    createInitialPosition,
    clonePosition,
    sideOf,
    typeOf,
    oppSide,
    inBounds,
    findKing,
    isSquareAttacked,
    isInCheck,
    makeMoveInPlace,
    unmakeMoveInPlace,
    getLegalMoves,
    getLegalMovesFrom,
    getPremoveTargetsFrom,
    formatMoveSAN,
    isInsufficientMaterial,
    positionKey,
    evaluateGameStatus
  };
})();
