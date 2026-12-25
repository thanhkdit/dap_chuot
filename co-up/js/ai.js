'use strict';

/* =======================================================================
   CỜ ÚP AI ENGINE — ALPHA-BETA + QUIESCENCE + FAIR HIDDEN MASKING
   Hidden pieces are ALWAYS masked before search so AI NEVER cheats!
   ======================================================================= */
const CoUpAI = (function () {
  const VAL = { K: 10000, R: 920, C: 460, H: 420, E: 275, A: 285, P: 100 };
  const HIDDEN_AVG_VAL = 275; // Matches masked blind-search piece value so flipping has zero artificial penalty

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
    [0,0,0, 0,0,0, 0,0,0],[0,0,0, 0,0,0, 0,0,0],[0,0,0, 0,0,0, 0,0,0],
    [0,0,0, 0,0,0, 0,0,0],[0,0,0, 0,0,0, 0,0,0],[0,0,0, 0,0,0, 0,0,0],
    [0,0,0, 0,0,0, 0,0,0],
    [0,0,0, -4, -2, -4, 0,0,0],
    [0,0,0,  0,  2,  0, 0,0,0],
    [0,0,0,  4, 10,  4, 0,0,0]
  ];

  const PST = { K: PST_K, H: PST_H, R: PST_R, C: PST_C, P: PST_P };

  function pieceVal(p) {
    if (!p) return 0;
    if (CoUpEngine.isHidden(p)) return HIDDEN_AVG_VAL;
    return VAL[p[1]] || 100;
  }

  function evaluate(board, sideToMove) {
    let scoreRed = 0;
    for (let r = 0; r < 10; r++) {
      const row = board[r];
      for (let c = 0; c < 9; c++) {
        const p = row[c];
        if (!p) continue;
        const hidden = CoUpEngine.isHidden(p);
        const t = p[1];
        const v = pieceVal(p);
        const pstRow = p[0] === 'r' ? r : (9 - r);
        let posBonus = 0;
        if (!hidden) {
          if (t === 'A' || t === 'E') {
            posBonus = (4 - Math.abs(4 - c)) * 3 + (9 - pstRow) * 2;
          } else {
            posBonus = PST[t][pstRow][c];
          }
        }
        if (p[0] === 'r') scoreRed += v + posBonus;
        else scoreRed -= v + posBonus;
      }
    }
    return sideToMove === 'R' ? scoreRed : -scoreRed;
  }

  function scoreMoveOrder(mv) {
    let s = 0;
    if (mv.captured) {
      s += 10000 + pieceVal(mv.captured) * 10 - pieceVal(mv.piece);
    }
    if (CoUpEngine.isHidden(mv.piece)) {
      s += 45;
    }
    const centerBonus = 4 - Math.abs(4 - mv.tc);
    s += centerBonus * 4;
    return s;
  }

  // Mask real identity of hidden pieces so AI plays 100% fair Cờ Úp (zero X-ray peeking!)
  function maskHiddenBoard(board) {
    return board.map(row => row.map(p => {
      if (!p || !CoUpEngine.isHidden(p)) return p;
      return `${p[0]}${p[1]}?E`;
    }));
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

    const caps = CoUpEngine.getLegalMoves(board, side, true);
    if (caps.length === 0) return alpha;
    caps.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

    const next = CoUpEngine.oppSide(side);
    for (let i = 0; i < caps.length; i++) {
      const mv = caps[i];
      const undo = CoUpEngine.makeMoveInPlace(board, mv);
      const val = -quiesce(board, -beta, -alpha, next, qDepth - 1);
      CoUpEngine.unmakeMoveInPlace(board, mv, undo);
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

    const moves = CoUpEngine.getLegalMoves(board, side, false);
    if (moves.length === 0) {
      return -20000 + ply * 10;
    }
    if (depth <= 0) {
      return quiesce(board, alpha, beta, side, qDepth);
    }

    moves.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));
    const next = CoUpEngine.oppSide(side);

    for (let i = 0; i < moves.length; i++) {
      const mv = moves[i];
      const undo = CoUpEngine.makeMoveInPlace(board, mv);
      const score = -negamax(board, depth - 1, -beta, -alpha, next, ply + 1, qDepth);
      CoUpEngine.unmakeMoveInPlace(board, mv, undo);
      if (timedOut) return alpha;
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }
    return alpha;
  }

  function chooseBestMove(board, side, levelKey = 'medium') {
    const cfg = AI_LEVELS[levelKey] || AI_LEVELS.medium;
    const copy = maskHiddenBoard(board);
    const moves = CoUpEngine.getLegalMoves(copy, side, false);
    if (moves.length === 0) return null;
    if (moves.length === 1) return moves[0];

    moves.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

    deadline = performance.now() + cfg.timeMs;
    nodes = 0;
    timedOut = false;

    const next = CoUpEngine.oppSide(side);
    let bestMove = moves[0];
    let bestScore = -Infinity;

    for (let d = 1; d <= cfg.depth; d++) {
      let curBest = moves[0];
      let curBestScore = -Infinity;
      let alpha = -30000;
      const beta = 30000;
      let completed = true;

      for (let i = 0; i < moves.length; i++) {
        const mv = moves[i];
        const isFlip = CoUpEngine.isHidden(mv.piece);
        const undo = CoUpEngine.makeMoveInPlace(copy, mv);
        let score = -negamax(copy, d - 1, -beta, -alpha, next, 1, cfg.qDepth);
        CoUpEngine.unmakeMoveInPlace(copy, mv, undo);

        if (timedOut && d > 1) {
          completed = false;
          break;
        }

        if (isFlip) score += 28;

        if (d === cfg.depth && cfg.noise > 0) {
          score += (Math.random() - 0.5) * cfg.noise;
        } else {
          score += (Math.random() - 0.5) * 3;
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
        const idx = moves.indexOf(curBest);
        if (idx > 0) {
          moves.splice(idx, 1);
          moves.unshift(curBest);
        }
      } else {
        break;
      }
      if (bestScore > 18000) break;
    }

    return bestMove;
  }

  return { chooseBestMove, evaluate };
})();
