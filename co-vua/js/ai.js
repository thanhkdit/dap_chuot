'use strict';

/* =======================================================================
   CHESS AI ENGINE — ITERATIVE ALPHA-BETA + QUIESCENCE + PST (3 LEVELS)
   ======================================================================= */
const ChessAI = (function () {
  const VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 };

  // Classic Piece-Square Tables from WHITE's perspective (row 0 = rank 8, row 7 = rank 1)
  const PST_P = [
    [ 0,  0,  0,  0,  0,  0,  0,  0],
    [50, 50, 50, 50, 50, 50, 50, 50],
    [10, 10, 20, 30, 30, 20, 10, 10],
    [ 5,  5, 10, 27, 27, 10,  5,  5],
    [ 0,  0,  0, 24, 24,  0,  0,  0],
    [ 5, -5,-10,  0,  0,-10, -5,  5],
    [ 5, 10, 10,-22,-22, 10, 10,  5],
    [ 0,  0,  0,  0,  0,  0,  0,  0]
  ];

  const PST_N = [
    [-50,-40,-30,-30,-30,-30,-40,-50],
    [-40,-20,  0,  0,  0,  0,-20,-40],
    [-30,  0, 10, 15, 15, 10,  0,-30],
    [-30,  5, 15, 20, 20, 15,  5,-30],
    [-30,  0, 15, 20, 20, 15,  0,-30],
    [-30,  5, 10, 15, 15, 10,  5,-30],
    [-40,-20,  0,  5,  5,  0,-20,-40],
    [-50,-40,-30,-30,-30,-30,-40,-50]
  ];

  const PST_B = [
    [-20,-10,-10,-10,-10,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  6, 10, 10,  6,  0,-10],
    [-10,  6,  6, 10, 10,  6,  6,-10],
    [-10,  0, 10, 10, 10, 10,  0,-10],
    [-10, 10, 10, 10, 10, 10, 10,-10],
    [-10,  5,  0,  0,  0,  0,  5,-10],
    [-20,-10,-10,-10,-10,-10,-10,-20]
  ];

  const PST_R = [
    [ 0,  0,  0,  0,  0,  0,  0,  0],
    [ 6, 12, 12, 12, 12, 12, 12,  6],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [ 0,  0,  2,  6,  6,  2,  0,  0]
  ];

  const PST_Q = [
    [-20,-10,-10, -5, -5,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  5,  5,  5,  5,  0,-10],
    [ -5,  0,  5,  5,  5,  5,  0, -5],
    [  0,  0,  5,  5,  5,  5,  0, -5],
    [-10,  5,  5,  5,  5,  5,  0,-10],
    [-10,  0,  5,  0,  0,  0,  0,-10],
    [-20,-10,-10, -5, -5,-10,-10,-20]
  ];

  const PST_K_MID = [
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-20,-30,-30,-40,-40,-30,-30,-20],
    [-10,-20,-20,-20,-20,-20,-20,-10],
    [ 20, 20,  0,  0,  0,  0, 20, 20],
    [ 20, 32, 12,  0,  0, 12, 32, 20]
  ];

  const PST = { P: PST_P, N: PST_N, B: PST_B, R: PST_R, Q: PST_Q, K: PST_K_MID };

  function evaluate(pos, sideToMove) {
    let scoreW = 0;
    const board = pos.board;
    for (let r = 0; r < 8; r++) {
      const row = board[r];
      for (let c = 0; c < 8; c++) {
        const p = row[c];
        if (!p) continue;
        const t = p[1];
        if (p[0] === 'w') {
          scoreW += VAL[t] + PST[t][r][c];
        } else {
          scoreW -= VAL[t] + PST[t][7 - r][c];
        }
      }
    }
    return sideToMove === 'W' ? scoreW : -scoreW;
  }

  function scoreMoveOrder(mv) {
    let s = 0;
    if (mv.captured) s += 10000 + VAL[mv.captured[1]] * 10 - VAL[mv.piece[1]];
    if (mv.promo) s += 8000 + VAL[mv.promo];
    if (mv.castle) s += 60;
    const center = 3.5 - Math.abs(3.5 - mv.tc) + (3.5 - Math.abs(3.5 - mv.tr));
    s += center * 2;
    return s;
  }

  let deadline = 0;
  let nodes = 0;
  let timedOut = false;

  function quiesce(pos, alpha, beta, side, qDepth) {
    nodes++;
    if ((nodes & 255) === 0 && performance.now() > deadline) {
      timedOut = true;
      return alpha;
    }

    const standPat = evaluate(pos, side);
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
    if (qDepth <= 0) return alpha;

    const tactical = ChessEngine.getLegalMoves(pos, side, true);
    if (tactical.length === 0) return alpha;
    tactical.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

    const next = ChessEngine.oppSide(side);
    for (let i = 0; i < tactical.length; i++) {
      const mv = tactical[i];
      const undo = ChessEngine.makeMoveInPlace(pos, mv);
      const val = -quiesce(pos, -beta, -alpha, next, qDepth - 1);
      ChessEngine.unmakeMoveInPlace(pos, mv, undo);
      if (timedOut) return alpha;
      if (val >= beta) return beta;
      if (val > alpha) alpha = val;
    }
    return alpha;
  }

  function negamax(pos, depth, alpha, beta, side, ply, qDepth) {
    nodes++;
    if ((nodes & 255) === 0 && performance.now() > deadline) {
      timedOut = true;
      return alpha;
    }

    const moves = ChessEngine.getLegalMoves(pos, side, false);
    if (moves.length === 0) {
      return ChessEngine.isInCheck(pos.board, side) ? (-25000 + ply * 20) : 0;
    }
    if (depth <= 0) {
      return quiesce(pos, alpha, beta, side, qDepth);
    }

    moves.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));
    const next = ChessEngine.oppSide(side);

    for (let i = 0; i < moves.length; i++) {
      const mv = moves[i];
      const undo = ChessEngine.makeMoveInPlace(pos, mv);
      const score = -negamax(pos, depth - 1, -beta, -alpha, next, ply + 1, qDepth);
      ChessEngine.unmakeMoveInPlace(pos, mv, undo);
      if (timedOut) return alpha;
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }
    return alpha;
  }

  function chooseBestMove(pos, side, levelKey = 'medium') {
    const cfg = AI_LEVELS[levelKey] || AI_LEVELS.medium;
    const copy = ChessEngine.clonePosition(pos);
    const moves = ChessEngine.getLegalMoves(copy, side, false);
    if (moves.length === 0) return null;
    if (moves.length === 1) return moves[0];

    moves.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

    deadline = performance.now() + cfg.timeMs;
    nodes = 0;
    timedOut = false;

    const next = ChessEngine.oppSide(side);
    let bestMove = moves[0];
    let bestScore = -Infinity;

    for (let d = 1; d <= cfg.depth; d++) {
      let curBest = moves[0];
      let curBestScore = -Infinity;
      let alpha = -35000;
      const beta = 35000;
      let completed = true;

      for (let i = 0; i < moves.length; i++) {
        const mv = moves[i];
        const undo = ChessEngine.makeMoveInPlace(copy, mv);
        let score = -negamax(copy, d - 1, -beta, -alpha, next, 1, cfg.qDepth);
        ChessEngine.unmakeMoveInPlace(copy, mv, undo);

        if (timedOut && d > 1) {
          completed = false;
          break;
        }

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
        const idx = moves.indexOf(curBest);
        if (idx > 0) {
          moves.splice(idx, 1);
          moves.unshift(curBest);
        }
      } else {
        break;
      }
      if (bestScore > 20000) break;
    }

    return bestMove;
  }

  // Smooth, non-blocking time-sliced async search (<= 9ms per frame slice -> locked 60FPS!)
  function chooseBestMoveAsync(pos, side, levelKey = 'medium', onDone) {
    const cfg = AI_LEVELS[levelKey] || AI_LEVELS.medium;
    const copy = ChessEngine.clonePosition(pos);
    const moves = ChessEngine.getLegalMoves(copy, side, false);
    let cancelled = false;
    let timerId = null;

    if (moves.length === 0) {
      timerId = setTimeout(() => { if (!cancelled && onDone) onDone(null); }, 40);
      return () => { cancelled = true; clearTimeout(timerId); };
    }
    if (moves.length === 1) {
      timerId = setTimeout(() => { if (!cancelled && onDone) onDone(moves[0]); }, 120);
      return () => { cancelled = true; clearTimeout(timerId); };
    }

    moves.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

    const next = ChessEngine.oppSide(side);
    const hardDeadline = performance.now() + cfg.timeMs + 220;
    let depth = 1;
    let moveIdx = 0;
    let curBest = moves[0];
    let curBestScore = -Infinity;
    let alpha = -35000;
    const beta = 35000;
    let bestMove = moves[0];
    let bestScore = -Infinity;

    function finish() {
      if (cancelled) return;
      if (onDone) onDone(bestMove);
    }

    function stepSlice() {
      if (cancelled) return;
      const sliceEnd = performance.now() + 8.5;

      while (depth <= cfg.depth) {
        if (moveIdx >= moves.length) {
          bestMove = curBest;
          bestScore = curBestScore;
          const idx = moves.indexOf(curBest);
          if (idx > 0) {
            moves.splice(idx, 1);
            moves.unshift(curBest);
          }
          if (bestScore > 20000 || depth >= cfg.depth || performance.now() > hardDeadline) {
            finish();
            return;
          }
          depth++;
          moveIdx = 0;
          curBest = moves[0];
          curBestScore = -Infinity;
          alpha = -35000;
        }

        const mv = moves[moveIdx];
        nodes = 0;
        timedOut = false;
        deadline = Math.min(hardDeadline, performance.now() + 14);

        const undo = ChessEngine.makeMoveInPlace(copy, mv);
        let score = -negamax(copy, depth - 1, -beta, -alpha, next, 1, cfg.qDepth);
        ChessEngine.unmakeMoveInPlace(copy, mv, undo);

        if (timedOut && depth > 1) {
          finish();
          return;
        }

        if (depth === cfg.depth && cfg.noise > 0) {
          score += (Math.random() - 0.5) * cfg.noise;
        } else {
          score += (Math.random() - 0.5) * 2.5;
        }

        if (score > curBestScore) {
          curBestScore = score;
          curBest = mv;
        }
        if (score > alpha) alpha = score;
        moveIdx++;

        if (performance.now() >= sliceEnd) {
          timerId = setTimeout(stepSlice, 0);
          return;
        }
      }
      finish();
    }

    // Small initial pause so player sees smooth glide + has comfortable premove window
    timerId = setTimeout(stepSlice, 160);
    return () => {
      cancelled = true;
      clearTimeout(timerId);
    };
  }

  return { chooseBestMove, chooseBestMoveAsync, evaluate };
})();
