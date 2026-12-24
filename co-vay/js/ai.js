'use strict';

/* =======================================================================
   GO (CỜ VÂY) TACTICAL + TERRITORY INFLUENCE AI (9x9, 13x13, 19x19)
   Fast (<300ms), never fills own eyes, saves Atari, punishes cuts,
   builds star-point frameworks, and passes smartly when board is settled!
   ======================================================================= */
const GoAI = (function () {
  const DIRS = GoEngine.DIRS;

  function computeInfluence(board, size, me) {
    const enemy = GoEngine.oppVal(me);
    const inf = new Float32Array(size * size);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const v = board[r * size + c];
        if (v === GoEngine.EMPTY) continue;
        const sign = v === me ? 1 : -1;
        const rMin = Math.max(0, r - 3);
        const rMax = Math.min(size - 1, r + 3);
        const cMin = Math.max(0, c - 3);
        const cMax = Math.min(size - 1, c + 3);
        for (let nr = rMin; nr <= rMax; nr++) {
          const dr = Math.abs(nr - r);
          for (let nc = cMin; nc <= cMax; nc++) {
            const dist = dr + Math.abs(nc - c);
            if (dist === 0 || dist > 4) continue;
            inf[nr * size + nc] += sign * (5 - dist);
          }
        }
      }
    }
    return inf;
  }

  // Build snapshot of all groups & their liberty counts once per turn for O(1) tactical lookup
  function analyzeGroups(board, size) {
    const groupId = new Int16Array(size * size).fill(-1);
    const groups = [];
    for (let i = 0; i < size * size; i++) {
      if (board[i] === GoEngine.EMPTY || groupId[i] !== -1) continue;
      const r = (i / size) | 0;
      const c = i % size;
      const g = GoEngine.getGroup(board, size, r, c);
      const id = groups.length;
      groups.push(g);
      for (let k = 0; k < g.stones.length; k++) groupId[g.stones[k]] = id;
    }
    return { groupId, groups };
  }

  function chooseMove(board, size, side, koIndex, prevHashes, levelKey = 'medium', moveCount = 0, oppPassed = false) {
    const cfg = AI_LEVELS[levelKey] || AI_LEVELS.medium;
    const me = GoEngine.sideToVal(side);
    const enemy = GoEngine.oppVal(me);
    const boardCfg = getBoardConfig(size);
    const starSet = new Set(boardCfg.stars.map(([sr, sc]) => sr * size + sc));

    const { groupId, groups } = analyzeGroups(board, size);
    const inf = computeInfluence(board, size, me);
    const scoreNow = GoEngine.scoreBoard(board, size, boardCfg.komi);

    const candidates = [];
    const stoneCount = scoreNow.blackStones + scoreNow.whiteStones;
    const openingPhase = stoneCount < Math.floor(size * size * 0.22);

    // First move opening: pick a classic star point cleanly!
    if (stoneCount === 0) {
      const pick = boardCfg.stars[Math.floor(Math.random() * boardCfg.stars.length)];
      return { pass: false, r: pick[0], c: pick[1] };
    }

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const pos = r * size + c;
        if (board[pos] !== GoEngine.EMPTY || pos === koIndex) continue;

        // NEVER fill our own true eye!
        if (GoEngine.isOwnEye(board, size, r, c, me)) continue;

        // Skip moves deep inside already solidly enclosed territory late game unless tactical
        let adjMe = 0;
        let adjEnemy = 0;
        let adjEmpty = 0;
        const adjMyGroups = new Set();
        const adjEnemyGroups = new Set();

        for (let d = 0; d < 4; d++) {
          const nr = r + DIRS[d][0];
          const nc = c + DIRS[d][1];
          if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
          const ni = nr * size + nc;
          const v = board[ni];
          if (v === me) {
            adjMe++;
            adjMyGroups.add(groupId[ni]);
          } else if (v === enemy) {
            adjEnemy++;
            adjEnemyGroups.add(groupId[ni]);
          } else {
            adjEmpty++;
          }
        }

        // Fast skip for distant empty spots in deep mid/late game on 19x19
        const isStar = starSet.has(pos);
        if (size >= 13 && adjMe === 0 && adjEnemy === 0 && !isStar && Math.abs(inf[pos]) < 0.8 && !openingPhase) {
          continue;
        }

        // Check legality + immediate tactical consequences
        const res = GoEngine.tryPlay(board, size, r, c, side, koIndex, prevHashes);
        if (!res.ok) continue;

        let score = 0;

        // 1. IMMEDIATE CAPTURES (Huge tactical priority!)
        if (res.captured.length > 0) {
          score += 220 + res.captured.length * 135;
        }

        // 2. SAVING OWN GROUPS IN ATARI (1 liberty) -> Extending to >=2 liberties!
        let savedAtariStones = 0;
        adjMyGroups.forEach(gid => {
          const g = groups[gid];
          if (g.liberties.length === 1) {
            savedAtariStones += g.stones.length;
          }
        });
        if (savedAtariStones > 0) {
          if (res.myLiberties >= 2) {
            score += 185 + savedAtariStones * 95;
          } else {
            // Extending into another 1-liberty dead end is bad unless capturing!
            if (res.captured.length === 0) score -= 110;
          }
        }

        // 3. PUTTING ENEMY GROUPS INTO ATARI OR SQUEEZING 2-LIBERTY GROUPS!
        if (res.atariCount > 0) {
          score += 78 + res.atariCount * 36;
        }
        adjEnemyGroups.forEach(gid => {
          const g = groups[gid];
          if (g.liberties.length === 2) score += 34 + g.stones.length * 8;
          else if (g.liberties.length === 3) score += 14;
        });

        // 4. AVOID SELF-ATARI (Throwing stones away to be captured on next turn!)
        if (res.myLiberties === 1 && res.captured.length === 0) {
          // Only allow throw-in if it puts a large enemy group in atari
          score -= res.atariCount >= 3 ? 25 : 165;
        } else if (res.myLiberties === 2 && adjMe === 0 && adjEnemy >= 2 && res.captured.length === 0) {
          score -= 18;
        }

        // 5. CONNECTING SEPARATE OWN GROUPS / CUTTING ENEMY GROUPS
        if (adjMyGroups.size >= 2) score += 36;
        if (adjEnemyGroups.size >= 2) score += 32;

        // 6. DIAGONAL CONTACT / TIGER'S MOUTH / HANE SHAPE BONUS
        const diags = [[-1,-1],[-1,1],[1,-1],[1,1]];
        let diagMe = 0, diagEnemy = 0;
        for (let d = 0; d < 4; d++) {
          const nr = r + diags[d][0];
          const nc = c + diags[d][1];
          if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
            const v = board[nr * size + nc];
            if (v === me) diagMe++;
            else if (v === enemy) diagEnemy++;
          }
        }
        if (adjEnemy >= 1 && diagMe >= 1) score += 20; // Hane / solid fight shape
        if (adjMe === 0 && diagMe === 2 && adjEmpty >= 2) score += 16; // Tiger's mouth

        // 7. OPENING & TERRITORY POSITIONING (3rd/4th lines + Star Points)
        const edgeDist = Math.min(r, c, size - 1 - r, size - 1 - c);
        if (openingPhase) {
          if (isStar) score += 46;
          if (edgeDist === 2 || edgeDist === 3) score += 26;
          else if (edgeDist === 1) score += 6;
          else if (edgeDist === 0) score -= 24;
        } else {
          if (edgeDist === 0 && adjEnemy === 0 && res.captured.length === 0) score -= 22;
          if (edgeDist >= 1 && edgeDist <= 3) score += 8;
        }

        // 8. BOUNDARY CONTESTATION (Play where influence is balanced — the frontier!)
        const infVal = inf[pos];
        if (Math.abs(infVal) <= 3.5 && (adjMe > 0 || adjEnemy > 0 || Math.abs(infVal) > 0.5)) {
          score += 24 - Math.abs(infVal) * 3;
        } else if (infVal > 7.5 && adjEnemy === 0 && res.captured.length === 0) {
          // Strongly inside our own settled territory -> don't waste moves!
          score -= 65;
        } else if (infVal < -9.5 && res.captured.length === 0 && res.atariCount === 0) {
          // Hopeless kamikaze deep inside huge enemy territory
          score -= 55;
        }

        // 9. Prevent useless fill when point is already strictly our own territory with no threat
        if (scoreNow.territoryMap[pos] === me && adjEnemy === 0 && savedAtariStones === 0 && res.captured.length === 0) {
          score -= 58;
        }

        // Slight randomness for natural play variety
        score += (Math.random() - 0.5) * (cfg.noise || 2);

        candidates.push({ r, c, score, res });
      }
    }

    if (candidates.length === 0) {
      return { pass: true };
    }

    candidates.sort((a, b) => b.score - a.score);

    // Smart Pass condition: if opponent just passed and we are ahead (or best move is negative/useless)
    const bestRaw = candidates[0];
    if (oppPassed) {
      const amAhead = scoreNow.winner === side;
      if ((amAhead && bestRaw.score < 32) || bestRaw.score < 8) {
        return { pass: true };
      }
    }
    if (bestRaw.score < -15 && moveCount > size * 2) {
      return { pass: true };
    }

    // 2-Ply Tactical Lookahead for Medium & Hard: check if enemy immediately captures our played stone!
    if (cfg.lookahead) {
      const topN = Math.min(cfg.topK, candidates.length);
      const opp = GoEngine.oppSide(side);
      const deadline = performance.now() + 260;

      for (let i = 0; i < topN; i++) {
        if (performance.now() > deadline) break;
        const cand = candidates[i];
        const nextB = cand.res.board;
        const myGrp = GoEngine.getGroup(nextB, size, cand.r, cand.c);

        // If our group only has 1 liberty after playing, enemy can immediately capture it!
        if (myGrp.liberties.length === 1) {
          const lib = myGrp.liberties[0];
          const lr = (lib / size) | 0;
          const lc = lib % size;
          const oppReply = GoEngine.tryPlay(nextB, size, lr, lc, opp, cand.res.nextKo, null);
          if (oppReply.ok && oppReply.captured.length > 0) {
            cand.score -= 140 + oppReply.captured.length * 60;
          }
        }

        // Bonus for actual territory delta on Hard!
        if (levelKey === 'hard') {
          const afterScore = GoEngine.scoreBoard(nextB, size, boardCfg.komi);
          const beforeDiff = side === 'B'
            ? (scoreNow.blackTotal - scoreNow.whiteTotal)
            : (scoreNow.whiteTotal - scoreNow.blackTotal);
          const afterDiff = side === 'B'
            ? (afterScore.blackTotal - afterScore.whiteTotal)
            : (afterScore.whiteTotal - afterScore.blackTotal);
          cand.score += (afterDiff - beforeDiff) * 5.5;
        }
      }

      candidates.sort((a, b) => b.score - a.score);
    }

    const winner = candidates[0];
    if (winner.score < -20 && moveCount > size * 2) {
      return { pass: true };
    }
    return { pass: false, r: winner.r, c: winner.c };
  }

  return { chooseMove };
})();
