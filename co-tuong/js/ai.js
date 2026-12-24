'use strict';

/* =======================================================================
   XIANGQI AI ENGINE — ALPHA-BETA + QUIESCENCE + PIECE-SQUARE TABLES
   Fast & non-blocking (<450ms) with 3 difficulty levels.
   ======================================================================= */
const XiangqiAI = (function () {
  const VAL = { K: 10000, R: 920, C: 460, H: 420, E: 215, A: 210, P: 100 };

  // Piece-Square Tables from RED's perspective (row 0 = top enemy base, row 9 = Red base)
  // For BLACK, mirror vertically: row -> 9 - row
  const PST_P = [
    [ 0,  3,  6,  9, 12,  9,  6,  3,  0],
    [18, 36, 56, 78, 86, 78, 56, 36, 18],
    [14, 28, 46, 64, 72, 64, 46, 28, 14],
    [10, 22, 34, 48, 54, 48, 34, 22, 10],
    [ 6, 14, 22, 30, 34, 30, 22, 14,  6],
    [ 2,  0,  6,  0, 12,  0,  6,  0,  2],
    [ 0,  0, -2,  0,  4,  0, -2,  0,  0],
    [ 0,  0,  0,  0,  0,  0,  0,  0,  0],
    [ 0,  0,  0,  0,  0,  0,  0,  0,  0],
    [ 0,  0,  0,  0,  0,  0,  0,  0,  0]
  ];

  const PST_H = [
    [ 4,  8, 16, 12,  4, 12, 16,  8,  4],
    [ 4, 10, 28, 16,  8, 16, 28, 10,  4],
    [12, 16, 24, 32, 24, 32, 24, 16, 12],
    [ 8, 22, 24, 28, 34, 28, 24, 22,  8],
    [ 6, 16, 20, 24, 24, 24, 20, 16,  6],
    [ 4, 12, 18, 18, 22, 18, 18, 12,  4],
    [ 4,  8, 14, 14, 14, 14, 14,  8,  4],
    [ 2,  6, 10,  8, 12,  8, 10,  6,  2],
    [ 0,  2,  4,  4, -4,  4,  4,  2,  0],
    [-4, -2,  0,  2,  0,  2,  0, -2, -4]
  ];

  const PST_C = [
    [ 6,  4,  0, -8, -10, -8,  0,  4,  6],
    [ 2,  2,  0, -4,  -8, -4,  0,  2,  2],
    [ 2,  4,  6,  6,  10,  6,  6,  4,  2],
    [ 0,  4,  6,  8,  14,  8,  6,  4,  0],
    [ 0,  2,  4,  6,  12,  6,  4,  2,  0],
    [ 0,  2,  4,  6,  10,  6,  4,  2,  0],
    [ 0,  2,  4,  4,  10,  4,  4,  2,  0],
    [ 4,  6,  4,  8,  22,  8,  4,  6,  4],
    [ 0,  2,  2,  4,   6,  4,  2,  2,  0],
    [ 0,  0,  2,  6,   6,  6,  2,  0,  0]
  ];

  const PST_R = [
    [14, 16, 14, 18, 16, 18, 14, 16, 14],
    [14, 20, 18, 24, 26, 24, 18, 20, 14],
    [12, 16, 16, 20, 20, 20, 16, 16, 12],
    [12, 14, 14, 18, 18, 18, 14, 14, 12],
    [10, 14, 14, 16, 16, 16, 14, 14, 10],
    [ 8, 12, 12, 14, 14, 14, 12, 12,  8],
    [ 6, 10, 10, 14, 12, 14, 10, 10,  6],
    [ 4,  8,  8, 12, 12, 12,  8,  8,  4],
    [ 4,  8,  6, 10,  6, 10,  6,  8,  4],
    [-4,  6,  4, 10,  4, 10,  4,  6, -4]
  ];

  const PST_K = [
    [0,0,0, 0,0,0, 0,0,0],
    [0,0,0, 0,0,0, 0,0,0],
    [0,0,0, 0,0,0, 0,0,0],
    [0,0,0, 0,0,0, 0,0,0],
    [0,0,0, 0,0,0, 0,0,0],
    [0,0,0, 0,0,0, 0,0,0],
    [0,0,0, 0,0,0, 0,0,0],
    [0,0,0, -4, -2, -4, 0,0,0],
    [0,0,0,  0,  2,  0, 0,0,0],
    [0,0,0,  4, 10,  4, 0,0,0]
  ];

  const PST_A = [
    [0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],
    [0,0,0, 0,0,0, 0,0,0],
    [0,0,0, 0,14,0, 0,0,0],
    [0,0,0, 6,0,6, 0,0,0]
  ];

  const PST_E = [
    [0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],
    [0,0, 2,0,0,0, 2,0,0],
    [0,0,0,0,0,0,0,0,0],
    [4,0,0,0,14,0,0,0,4],
    [0,0,0,0,0,0,0,0,0],
    [0,0, 6,0,0,0, 6,0,0]
  ];

  const PST = { K: PST_K, A: PST_A, E: PST_E, H: PST_H, R: PST_R, C: PST_C, P: PST_P };

  function evaluate(board, sideToMove) {
    let scoreRed = 0;
    for (let r = 0; r < 10; r++) {
      const row = board[r];
      for (let c = 0; c < 9; c++) {
        const p = row[c];
        if (!p) continue;
        const t = p[1];
        if (p[0] === 'r') {
          scoreRed += VAL[t] + PST[t][r][c];
        } else {
          scoreRed -= VAL[t] + PST[t][9 - r][c];
        }
      }
    }
    return sideToMove === 'R' ? scoreRed : -scoreRed;
  }

  function scoreMoveOrder(mv) {
    let s = 0;
    if (mv.captured) {
      s += 10000 + VAL[mv.captured[1]] * 10 - VAL[mv.piece[1]];
    }
    // Slight preference for advancing toward enemy side / central file
    const centerBonus = 4 - Math.abs(4 - mv.tc);
    s += centerBonus * 4;
    return s;
  }

  let deadline = 0;
  let nodes = 0;
  let timedOut = false;

  function quiesce(board, alpha, beta, side, qDepth) {
    nodes++;
    if ((nodes & 255) === 0 && performance.now() > deadline) {
      timedOut = true;
      return alpha;
    }

    const standPat = evaluate(board, side);
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
    if (qDepth <= 0) return alpha;

    const caps = XiangqiEngine.getLegalMoves(board, side, true);
    if (caps.length === 0) return alpha;
    caps.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

    const next = XiangqiEngine.oppSide(side);
    for (let i = 0; i < caps.length; i++) {
      const mv = caps[i];
      const cap = XiangqiEngine.makeMoveInPlace(board, mv);
      const val = -quiesce(board, -beta, -alpha, next, qDepth - 1);
      XiangqiEngine.unmakeMoveInPlace(board, mv, cap);
      if (timedOut) return alpha;
      if (val >= beta) return beta;
      if (val > alpha) alpha = val;
    }
    return alpha;
  }

  function negamax(board, depth, alpha, beta, side, ply, qDepth) {
    nodes++;
    if ((nodes & 255) === 0 && performance.now() > deadline) {
      timedOut = true;
      return alpha;
    }

    const moves = XiangqiEngine.getLegalMoves(board, side, false);
    if (moves.length === 0) {
      return -20000 + ply * 10; // Faster mate is better
    }
    if (depth <= 0) {
      return quiesce(board, alpha, beta, side, qDepth);
    }

    moves.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));
    const next = XiangqiEngine.oppSide(side);

    for (let i = 0; i < moves.length; i++) {
      const mv = moves[i];
      const cap = XiangqiEngine.makeMoveInPlace(board, mv);
      const score = -negamax(board, depth - 1, -beta, -alpha, next, ply + 1, qDepth);
      XiangqiEngine.unmakeMoveInPlace(board, mv, cap);
      if (timedOut) return alpha;
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }
    return alpha;
  }

  function chooseBestMove(board, side, levelKey = 'medium') {
    const cfg = AI_LEVELS[levelKey] || AI_LEVELS.medium;
    const copy = XiangqiEngine.cloneBoard(board);
    const moves = XiangqiEngine.getLegalMoves(copy, side, false);
    if (moves.length === 0) return null;
    if (moves.length === 1) return moves[0];

    moves.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

    deadline = performance.now() + cfg.timeMs;
    nodes = 0;
    timedOut = false;

    const next = XiangqiEngine.oppSide(side);
    let bestMove = moves[0];
    let bestScore = -Infinity;

    // Iterative deepening up to cfg.depth so even if timeout hits on depth 3 we keep depth 2 best!
    for (let d = 1; d <= cfg.depth; d++) {
      let curBest = moves[0];
      let curBestScore = -Infinity;
      let alpha = -30000;
      const beta = 30000;
      let completed = true;

      for (let i = 0; i < moves.length; i++) {
        const mv = moves[i];
        const cap = XiangqiEngine.makeMoveInPlace(copy, mv);
        let score = -negamax(copy, d - 1, -beta, -alpha, next, 1, cfg.qDepth);
        XiangqiEngine.unmakeMoveInPlace(copy, mv, cap);

        if (timedOut && d > 1) {
          completed = false;
          break;
        }

        // Add subtle controlled variety / noise on easy & medium
        if (d === cfg.depth && cfg.noise > 0) {
          score += (Math.random() - 0.5) * cfg.noise;
        } else {
          score += (Math.random() - 0.5) * 2.5;
        }

        if (score > curBestScore) {
          curBestScore = score;
          curBest = mv;
        }
        if (score > alpha) alpha = score;
      }

      if (completed) {
        bestMove = curBest;
        bestScore = curBestScore;
        // Put PV move first for next deeper iteration
        const idx = moves.indexOf(curBest);
        if (idx > 0) {
          moves.splice(idx, 1);
          moves.unshift(curBest);
        }
      } else {
        break;
      }
      if (bestScore > 18000) break; // Found forced checkmate!
    }

    return bestMove;
  }

  return { chooseBestMove, evaluate };
})();
