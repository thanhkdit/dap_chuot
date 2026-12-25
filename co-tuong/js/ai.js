'use strict';

/* =======================================================================
   XIANGQI & CỜ ÚP AI ENGINE — ALPHA-BETA + QUIESCENCE + FAIR HIDDEN MASKING
   In Cờ Úp mode, hidden pieces are masked before search so AI NEVER cheats!
   ======================================================================= */
const XiangqiAI = (function () {
  const VAL = { K: 10000, R: 920, C: 460, H: 420, E: 215, A: 210, P: 100 };
  const VAL_COUP_A = 285; // Revealed Advisor in Cờ Úp can attack anywhere!
  const VAL_COUP_E = 275; // Revealed Elephant in Cờ Úp can cross river!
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

  function pieceVal(p, variant) {
    if (!p) return 0;
    if (XiangqiEngine.isHidden(p)) return HIDDEN_AVG_VAL;
    const t = p[1];
    if (variant === 'coup') {
      if (t === 'A') return VAL_COUP_A;
      if (t === 'E') return VAL_COUP_E;
    }
    return VAL[t] || 100;
  }

  function evaluate(board, sideToMove, variant) {
    let scoreRed = 0;
    for (let r = 0; r < 10; r++) {
      const row = board[r];
      for (let c = 0; c < 9; c++) {
        const p = row[c];
        if (!p) continue;
        const hidden = XiangqiEngine.isHidden(p);
        const t = p[1];
        const v = pieceVal(p, variant);
        const pstRow = p[0] === 'r' ? r : (9 - r);
        let posBonus = 0;
        if (hidden) {
          posBonus = 0;
        } else if (variant === 'coup' && (t === 'A' || t === 'E')) {
          // Encourage revealed Advisors & Elephants to stay active near center/front
          posBonus = (4 - Math.abs(4 - c)) * 3 + (9 - pstRow) * 2;
        } else {
          posBonus = PST[t][pstRow][c];
        }
        if (p[0] === 'r') scoreRed += v + posBonus;
        else scoreRed -= v + posBonus;
      }
    }
    return sideToMove === 'R' ? scoreRed : -scoreRed;
  }

  function scoreMoveOrder(mv, variant) {
    let s = 0;
    if (mv.captured) {
      s += 10000 + pieceVal(mv.captured, variant) * 10 - pieceVal(mv.piece, variant);
    }
    // In Cờ Úp, flipping/developing hidden pieces early is strategically strong!
    if (variant === 'coup' && XiangqiEngine.isHidden(mv.piece)) {
      s += 45;
    }
    const centerBonus = 4 - Math.abs(4 - mv.tc);
    s += centerBonus * 4;
    return s;
  }

  // Mask real identity of hidden pieces so AI plays 100% fair Cờ Úp (no X-ray cheating!)
  function maskHiddenBoard(board) {
    return board.map(row => row.map(p => {
      if (!p || !XiangqiEngine.isHidden(p)) return p;
      return `${p[0]}${p[1]}?E`; // Masked to neutral average piece value (275) during search
    }));
  }

  let deadline = 0;
  let nodes = 0;
  let timedOut = false;

  function quiesce(board, alpha, beta, side, qDepth, variant) {
    nodes++;
    if ((nodes & 255) === 0 && performance.now() > deadline) {
      timedOut = true;
      return alpha;
    }

    const standPat = evaluate(board, side, variant);
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
    if (qDepth <= 0) return alpha;

    const caps = XiangqiEngine.getLegalMoves(board, side, true, variant);
    if (caps.length === 0) return alpha;
    caps.sort((a, b) => scoreMoveOrder(b, variant) - scoreMoveOrder(a, variant));

    const next = XiangqiEngine.oppSide(side);
    for (let i = 0; i < caps.length; i++) {
      const mv = caps[i];
      const undo = XiangqiEngine.makeMoveInPlace(board, mv);
      const val = -quiesce(board, -beta, -alpha, next, qDepth - 1, variant);
      XiangqiEngine.unmakeMoveInPlace(board, mv, undo);
      if (timedOut) return alpha;
      if (val >= beta) return beta;
      if (val > alpha) alpha = val;
    }
    return alpha;
  }

  function negamax(board, depth, alpha, beta, side, ply, qDepth, variant) {
    nodes++;
    if ((nodes & 255) === 0 && performance.now() > deadline) {
      timedOut = true;
      return alpha;
    }

    const moves = XiangqiEngine.getLegalMoves(board, side, false, variant);
    if (moves.length === 0) {
      return -20000 + ply * 10;
    }
    if (depth <= 0) {
      return quiesce(board, alpha, beta, side, qDepth, variant);
    }

    moves.sort((a, b) => scoreMoveOrder(b, variant) - scoreMoveOrder(a, variant));
    const next = XiangqiEngine.oppSide(side);

    for (let i = 0; i < moves.length; i++) {
      const mv = moves[i];
      const undo = XiangqiEngine.makeMoveInPlace(board, mv);
      const score = -negamax(board, depth - 1, -beta, -alpha, next, ply + 1, qDepth, variant);
      XiangqiEngine.unmakeMoveInPlace(board, mv, undo);
      if (timedOut) return alpha;
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }
    return alpha;
  }

  function chooseBestMove(board, side, levelKey = 'medium', variant = 'classic') {
    const cfg = AI_LEVELS[levelKey] || AI_LEVELS.medium;
    const copy = variant === 'coup' ? maskHiddenBoard(board) : XiangqiEngine.cloneBoard(board);
    const moves = XiangqiEngine.getLegalMoves(copy, side, false, variant);
    if (moves.length === 0) return null;
    if (moves.length === 1) return moves[0];

    moves.sort((a, b) => scoreMoveOrder(b, variant) - scoreMoveOrder(a, variant));

    deadline = performance.now() + cfg.timeMs;
    nodes = 0;
    timedOut = false;

    const next = XiangqiEngine.oppSide(side);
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
        const isFlip = variant === 'coup' && XiangqiEngine.isHidden(mv.piece);
        const undo = XiangqiEngine.makeMoveInPlace(copy, mv);
        let score = -negamax(copy, d - 1, -beta, -alpha, next, 1, cfg.qDepth, variant);
        XiangqiEngine.unmakeMoveInPlace(copy, mv, undo);

        if (timedOut && d > 1) {
          completed = false;
          break;
        }

        // Encourage opening/flipping unknown pieces safely in Cờ Úp!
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

  // Smooth non-blocking time-sliced async search (<= 9ms per slice -> locked 60FPS!)
  function chooseBestMoveAsync(board, side, levelKey = 'medium', variant = 'classic', onDone) {
    const cfg = AI_LEVELS[levelKey] || AI_LEVELS.medium;
    const copy = variant === 'coup' ? maskHiddenBoard(board) : XiangqiEngine.cloneBoard(board);
    const moves = XiangqiEngine.getLegalMoves(copy, side, false, variant);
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

    moves.sort((a, b) => scoreMoveOrder(b, variant) - scoreMoveOrder(a, variant));

    const next = XiangqiEngine.oppSide(side);
    const hardDeadline = performance.now() + cfg.timeMs + 220;
    let depth = 1;
    let moveIdx = 0;
    let curBest = moves[0];
    let curBestScore = -Infinity;
    let alpha = -30000;
    const beta = 30000;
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
          if (bestScore > 18000 || depth >= cfg.depth || performance.now() > hardDeadline) {
            finish();
            return;
          }
          depth++;
          moveIdx = 0;
          curBest = moves[0];
          curBestScore = -Infinity;
          alpha = -30000;
        }

        const mv = moves[moveIdx];
        const isFlip = variant === 'coup' && XiangqiEngine.isHidden(mv.piece);
        nodes = 0;
        timedOut = false;
        deadline = Math.min(hardDeadline, performance.now() + 14);

        const undo = XiangqiEngine.makeMoveInPlace(copy, mv);
        let score = -negamax(copy, depth - 1, -beta, -alpha, next, 1, cfg.qDepth, variant);
        XiangqiEngine.unmakeMoveInPlace(copy, mv, undo);

        if (timedOut && depth > 1) {
          finish();
          return;
        }

        if (isFlip) score += 28;
        if (depth === cfg.depth && cfg.noise > 0) {
          score += (Math.random() - 0.5) * cfg.noise;
        } else {
          score += (Math.random() - 0.5) * 3;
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

    timerId = setTimeout(stepSlice, 160);
    return () => {
      cancelled = true;
      clearTimeout(timerId);
    };
  }

  return { chooseBestMove, chooseBestMoveAsync, evaluate };
})();
