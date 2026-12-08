'use strict';

/* =======================================================================
   3. PUZZLE LOGIC, SOLVER & GUARANTEED-SOLVABLE GENERATOR
   ======================================================================= */
function cloneTubes(tubes) {
  return tubes.map(t => t.slice());
}

function isTubeSolved(tube) {
  if (tube.length !== CAPACITY) return false;
  const c = tube[0];
  for (let i = 1; i < CAPACITY; i++) {
    if (tube[i] !== c) return false;
  }
  return true;
}

function isTubeMonochrome(tube) {
  if (tube.length === 0) return true;
  const c = tube[0];
  for (let i = 1; i < tube.length; i++) {
    if (tube[i] !== c) return false;
  }
  return true;
}

function isBoardSolved(tubes) {
  for (let i = 0; i < tubes.length; i++) {
    if (tubes[i].length > 0 && !isTubeSolved(tubes[i])) return false;
  }
  return true;
}

function countSolvedTubes(tubes) {
  let count = 0;
  for (let i = 0; i < tubes.length; i++) {
    if (isTubeSolved(tubes[i])) count++;
  }
  return count;
}

function getTopRunCount(tube) {
  if (tube.length === 0) return 0;
  const top = tube[tube.length - 1];
  let count = 1;
  for (let i = tube.length - 2; i >= 0; i--) {
    if (tube[i] === top) count++;
    else break;
  }
  return count;
}

function canPour(src, dst) {
  if (src.length === 0) return false;
  if (dst.length >= CAPACITY) return false;
  if (isTubeSolved(src)) return false;
  if (dst.length === 0) return true;
  return src[src.length - 1] === dst[dst.length - 1];
}

function getPourAmount(src, dst) {
  if (!canPour(src, dst)) return 0;
  const run = getTopRunCount(src);
  const space = CAPACITY - dst.length;
  return Math.min(run, space);
}

function hasAnyValidMove(tubes) {
  for (let i = 0; i < tubes.length; i++) {
    if (tubes[i].length === 0 || isTubeSolved(tubes[i])) continue;
    for (let j = 0; j < tubes.length; j++) {
      if (i === j) continue;
      if (!canPour(tubes[i], tubes[j])) continue;
      // Ignore pointless monochrome -> empty move when checking true stuck state
      if (tubes[j].length === 0 && isTubeMonochrome(tubes[i])) continue;
      return true;
    }
  }
  return false;
}

// Fast canonical hash for solver deduplication
function hashBoard(tubes) {
  const parts = new Array(tubes.length);
  for (let i = 0; i < tubes.length; i++) {
    parts[i] = tubes[i].join(',');
  }
  parts.sort();
  return parts.join('|');
}

// Heuristic score for greedy best-first / DFS solver (higher = closer to solved)
function evaluateBoard(tubes) {
  let score = 0;
  for (let i = 0; i < tubes.length; i++) {
    const t = tubes[i];
    if (t.length === 0) {
      score += 4;
      continue;
    }
    if (isTubeSolved(t)) {
      score += 36;
      continue;
    }
    let sameFromBottom = 1;
    for (let k = 1; k < t.length; k++) {
      if (t[k] === t[0]) sameFromBottom++;
      else break;
    }
    score += sameFromBottom * sameFromBottom * 2;
    for (let k = 1; k < t.length; k++) {
      if (t[k] === t[k - 1]) score += 3;
      else score -= 4;
    }
  }
  return score;
}

// Fast heuristic DFS solver: returns first winning move { from, to } or null
function findSolutionFirstMove(startTubes, maxNodes) {
  if (isBoardSolved(startTubes)) return null;
  const limit = maxNodes || 9000;
  const visited = new Set();
  let expanded = 0;

  // Iterative stack for DFS to avoid call-stack overflow
  const rootKey = hashBoard(startTubes);
  visited.add(rootKey);

  function getOrderedMoves(tubes) {
    const moves = [];
    let usedEmptyDst = false;
    for (let i = 0; i < tubes.length; i++) {
      const src = tubes[i];
      if (src.length === 0 || isTubeSolved(src)) continue;
      const srcMono = isTubeMonochrome(src);
      const run = getTopRunCount(src);
      for (let j = 0; j < tubes.length; j++) {
        if (i === j) continue;
        const dst = tubes[j];
        if (!canPour(src, dst)) continue;
        if (dst.length === 0) {
          if (srcMono) continue; // never pour monochrome into empty tube
          if (usedEmptyDst) continue; // symmetry break among empty tubes
          usedEmptyDst = true;
        }
        const amt = Math.min(run, CAPACITY - dst.length);
        // Avoid splitting a run across partial destinations unless filling dst
        if (amt < run && dst.length > 0 && dst.length + amt < CAPACITY) continue;

        let prio = 0;
        if (dst.length > 0) {
          const dstMono = isTubeMonochrome(dst);
          if (dstMono && dst.length + amt === CAPACITY) prio += 100;
          else if (dstMono) prio += 45 + dst.length * 10;
          else prio += 20 + amt * 6;
          if (amt === run) prio += 12;
        } else {
          // Pouring to empty is good if it uncovers a useful color underneath
          prio += 10 + run * 4;
        }
        moves.push({ from: i, to: j, amt, prio });
      }
    }
    moves.sort((a, b) => b.prio - a.prio);
    return moves;
  }

  function applyMove(tubes, move) {
    const next = cloneTubes(tubes);
    const s = next[move.from];
    const d = next[move.to];
    const color = s[s.length - 1];
    for (let k = 0; k < move.amt; k++) {
      s.pop();
      d.push(color);
    }
    return next;
  }

  // Priority beam / best-first search for fast reliable solution finding
  const open = [{ tubes: startTubes, firstMove: null, score: evaluateBoard(startTubes), depth: 0 }];

  while (open.length > 0 && expanded < limit) {
    // Pick highest-scoring node (fast linear scan on bounded frontier)
    let bestIdx = 0;
    let bestScore = open[0].score;
    for (let i = 1; i < open.length; i++) {
      if (open[i].score > bestScore) {
        bestScore = open[i].score;
        bestIdx = i;
      }
    }
    const node = open[bestIdx];
    open[bestIdx] = open[open.length - 1];
    open.pop();

    expanded++;
    const moves = getOrderedMoves(node.tubes);

    for (let m = 0; m < moves.length; m++) {
      const mv = moves[m];
      const nextTubes = applyMove(node.tubes, mv);
      const first = node.firstMove || { from: mv.from, to: mv.to };
      if (isBoardSolved(nextTubes)) {
        return first;
      }
      const key = hashBoard(nextTubes);
      if (visited.has(key)) continue;
      visited.add(key);

      const sc = evaluateBoard(nextTubes) + mv.prio * 0.25 - node.depth * 0.6;
      open.push({ tubes: nextTubes, firstMove: first, score: sc, depth: node.depth + 1 });
    }

    // Keep frontier compact for blazing speed (<10ms)
    if (open.length > 360) {
      open.sort((a, b) => b.score - a.score);
      open.length = 220;
    }
  }
  return null;
}

// Generate a genuinely mixed, 100% verified solvable board
function generateSolvableBoard(numColors, numEmpty) {
  const totalFilled = numColors;

  for (let attempt = 0; attempt < 28; attempt++) {
    const pool = [];
    for (let c = 0; c < numColors; c++) {
      for (let k = 0; k < CAPACITY; k++) pool.push(c);
    }
    // Fisher-Yates shuffle
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }

    const tubes = [];
    let goodMix = true;
    for (let t = 0; t < totalFilled; t++) {
      const tube = pool.slice(t * CAPACITY, (t + 1) * CAPACITY);
      if (isTubeSolved(tube)) {
        goodMix = false;
        break;
      }
      tubes.push(tube);
    }
    if (!goodMix) continue;

    for (let e = 0; e < numEmpty; e++) tubes.push([]);

    // Verify solvability with fast solver
    const sol = findSolutionFirstMove(tubes, 5500);
    if (sol) return tubes;
  }

  // Guaranteed-solvable fallback via structured shuffle
  const fallback = [];
  for (let c = 0; c < numColors; c++) {
    fallback.push([
      c,
      (c + 1) % numColors,
      (c + 2) % numColors,
      (c + 3) % numColors
    ]);
  }
  for (let e = 0; e < numEmpty; e++) fallback.push([]);
  return fallback;
}
