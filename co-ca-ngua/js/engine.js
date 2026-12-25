'use strict';

/* =======================================================================
   VIETNAMESE CỜ CÁ NGỰA (LUDO / HORSE RACE) OFFICIAL RULES & AI ENGINE
   Horse state:
     progress = -1       : Inside Stable (Chuồng)
     progress = 0..51    : On outer 52-cell track (0 = Start, 51 = Home Gate!)
     progress = 52..57   : On 6-step Finish Ladder (52 = Step 1 .. 57 = Step 6)
   Rules:
     - Roll 1 or 6 to deploy from Stable onto Start (progress = 0) & get Bonus Roll!
     - Cannot jump over ANY horse (friend or enemy) on outer track or ladder!
     - Landing on enemy horse on outer track KICKS enemy back to Stable (-1)!
     - Must land EXACTLY on Home Gate (51) before climbing the Finish Ladder (52..57).
     - From Home Gate (51): rolling k (1..6) jumps directly onto Step k (51 + k) if steps 1..k are clear.
     - From Ladder Step s (52..57): rolling d advances to s + d (<= 57) if path clear.
     - Victory: All 4 horses parked inside the Finish Ladder on top 4 slots (Steps 6, 5, 4, 3 -> progress 54..57)!
   ======================================================================= */
const LudoEngine = (function () {
  const TRACK_LEN = 52;
  const GATE_PROG = 51;
  const LADDER_START = 52; // Step 1
  const LADDER_TOP = 57;   // Step 6

  function createHorses(activeSeats) {
    // Array of 4 players, each has 4 horses: { p, h, progress: -1 }
    const horses = [];
    for (let p = 0; p < 4; p++) {
      const list = [];
      for (let h = 0; h < 4; h++) {
        list.push({ p, h, progress: -1 });
      }
      horses.push(list);
    }
    return horses;
  }

  function cloneHorses(horses) {
    return horses.map(list => list.map(hs => ({ p: hs.p, h: hs.h, progress: hs.progress })));
  }

  function trackIndexOf(playerIdx, progress) {
    if (progress < 0 || progress > GATE_PROG) return -1;
    const start = PLAYERS_META[playerIdx].startIdx;
    return (start + progress) % TRACK_LEN;
  }

  function gridCoordOf(playerIdx, horseIdx, progress) {
    const meta = PLAYERS_META[playerIdx];
    if (progress < 0) {
      const pad = meta.paddocks[horseIdx];
      return { r: pad[0], c: pad[1] };
    }
    if (progress <= GATE_PROG) {
      const ti = trackIndexOf(playerIdx, progress);
      const cell = TRACK_CELLS[ti];
      return { r: cell[0], c: cell[1] };
    }
    const stepIdx = progress - LADDER_START; // 0..5
    const cell = meta.ladder[Math.max(0, Math.min(5, stepIdx))];
    return { r: cell[0], c: cell[1] };
  }

  // Find any horse occupying global outer track index `ti` (among activeSeats)
  function findHorseAtTrack(horses, activeSeats, ti) {
    for (let i = 0; i < activeSeats.length; i++) {
      const p = activeSeats[i];
      const list = horses[p];
      for (let h = 0; h < 4; h++) {
        const hs = list[h];
        if (hs.progress >= 0 && hs.progress <= GATE_PROG) {
          if (trackIndexOf(p, hs.progress) === ti) return hs;
        }
      }
    }
    return null;
  }

  // Find own horse occupying ladder step `prog` (52..57)
  function findOwnHorseAtLadder(horses, playerIdx, prog) {
    const list = horses[playerIdx];
    for (let h = 0; h < 4; h++) {
      if (list[h].progress === prog) return list[h];
    }
    return null;
  }

  function isPlayerWinner(horses, playerIdx) {
    const list = horses[playerIdx];
    const occupied = new Set();
    for (let h = 0; h < 4; h++) {
      const pr = list[h].progress;
      if (pr < 54 || pr > 57) return false; // Must fill Steps 3, 4, 5, 6 (progress 54, 55, 56, 57)
      occupied.add(pr);
    }
    return occupied.size === 4;
  }

  function countFinishedHorses(horses, playerIdx) {
    let cnt = 0;
    const list = horses[playerIdx];
    for (let h = 0; h < 4; h++) {
      if (list[h].progress >= LADDER_START) cnt++;
    }
    return cnt;
  }

  // Generate all legal moves for `playerIdx` given `dice` (1..6)
  function getLegalMoves(horses, activeSeats, playerIdx, dice) {
    const moves = [];
    const list = horses[playerIdx];

    for (let h = 0; h < 4; h++) {
      const hs = list[h];
      const pr = hs.progress;

      // Case 1: Horse in Stable -> Deploy on 1 or 6!
      if (pr === -1) {
        if (dice !== 1 && dice !== 6) continue;
        const startTi = trackIndexOf(playerIdx, 0);
        const occ = findHorseAtTrack(horses, activeSeats, startTi);
        if (occ && occ.p === playerIdx) continue; // Own horse blocking start square
        moves.push({
          p: playerIdx,
          h,
          kind: 'deploy',
          from: -1,
          to: 0,
          kick: occ ? { p: occ.p, h: occ.h } : null
        });
        continue;
      }

      // Case 2: Horse on Outer Track (0..50) -> Move forward up to Gate (51)
      if (pr >= 0 && pr < GATE_PROG) {
        const dest = pr + dice;
        if (dest > GATE_PROG) continue; // Must land on Gate (51) cleanly before climbing ladder!

        // Check strictly intermediate squares (pr+1 .. dest-1) for ANY blocking horse!
        let blocked = false;
        for (let step = pr + 1; step < dest; step++) {
          const ti = trackIndexOf(playerIdx, step);
          if (findHorseAtTrack(horses, activeSeats, ti)) {
            blocked = true;
            break;
          }
        }
        if (blocked) continue;

        const destTi = trackIndexOf(playerIdx, dest);
        const occ = findHorseAtTrack(horses, activeSeats, destTi);
        if (occ && occ.p === playerIdx) continue; // Cannot stack onto own horse

        moves.push({
          p: playerIdx,
          h,
          kind: dest === GATE_PROG ? 'gate' : 'track',
          from: pr,
          to: dest,
          kick: occ ? { p: occ.p, h: occ.h } : null
        });
        continue;
      }

      // Case 3: Horse at Home Gate (51) -> Climb directly onto Ladder Step `dice` (51 + dice)
      if (pr === GATE_PROG) {
        const dest = GATE_PROG + dice; // 52..57 (Steps 1..6)
        let blocked = false;
        for (let step = LADDER_START; step <= dest; step++) {
          if (findOwnHorseAtLadder(horses, playerIdx, step)) {
            blocked = true;
            break;
          }
        }
        if (blocked) continue;

        moves.push({
          p: playerIdx,
          h,
          kind: 'ladder',
          from: GATE_PROG,
          to: dest,
          kick: null
        });
        continue;
      }

      // Case 4: Horse already inside Finish Ladder (52..56) -> Advance up ladder (cannot jump own horses)
      if (pr >= LADDER_START && pr < LADDER_TOP) {
        const dest = pr + dice;
        if (dest > LADDER_TOP) continue;
        let blocked = false;
        for (let step = pr + 1; step <= dest; step++) {
          if (findOwnHorseAtLadder(horses, playerIdx, step)) {
            blocked = true;
            break;
          }
        }
        if (blocked) continue;

        moves.push({
          p: playerIdx,
          h,
          kind: 'climb',
          from: pr,
          to: dest,
          kick: null
        });
      }
    }

    return moves;
  }

  function applyMove(horses, mv) {
    const hs = horses[mv.p][mv.h];
    hs.progress = mv.to;
    if (mv.kick) {
      horses[mv.kick.p][mv.kick.h].progress = -1;
    }
    return isPlayerWinner(horses, mv.p);
  }

  // Smart Tactical AI for Cờ Cá Ngựa Bots
  function chooseAIMove(horses, activeSeats, playerIdx, dice) {
    const moves = getLegalMoves(horses, activeSeats, playerIdx, dice);
    if (moves.length === 0) return null;
    if (moves.length === 1) return moves[0];

    let best = moves[0];
    let bestScore = -Infinity;

    for (let i = 0; i < moves.length; i++) {
      const mv = moves[i];
      let sc = 0;

      // 1. Kicking an enemy horse (huge bonus, especially if enemy was far along!)
      if (mv.kick) {
        const enemyProg = horses[mv.kick.p][mv.kick.h].progress;
        sc += 280 + enemyProg * 4;
      }

      // 2. Entering Finish Ladder & climbing to Step 6/5/4/3
      if (mv.kind === 'ladder') {
        sc += 220 + (mv.to - LADDER_START) * 28;
      } else if (mv.kind === 'climb') {
        sc += 160 + (mv.to - LADDER_START) * 25;
      } else if (mv.kind === 'gate') {
        sc += 190;
      } else if (mv.kind === 'deploy') {
        sc += 155;
      } else {
        // Advancing further horses is strong, plus check danger behind!
        sc += 40 + mv.to * 2.2;
      }

      // 3. Avoid stopping 1..6 steps ahead of an enemy horse on outer track!
      if (mv.to >= 0 && mv.to <= GATE_PROG) {
        const myTi = trackIndexOf(playerIdx, mv.to);
        for (let back = 1; back <= 6; back++) {
          const checkTi = (myTi - back + TRACK_LEN) % TRACK_LEN;
          const threat = findHorseAtTrack(horses, activeSeats, checkTi);
          if (threat && threat.p !== playerIdx) {
            sc -= 55 - back * 5;
          }
        }
        // Escape bonus if our current square was in danger!
        if (mv.from >= 0) {
          const oldTi = trackIndexOf(playerIdx, mv.from);
          for (let back = 1; back <= 6; back++) {
            const checkTi = (oldTi - back + TRACK_LEN) % TRACK_LEN;
            const threat = findHorseAtTrack(horses, activeSeats, checkTi);
            if (threat && threat.p !== playerIdx) {
              sc += 65;
              break;
            }
          }
        }
      }

      // Small variety
      sc += Math.random() * 8;
      if (sc > bestScore) {
        bestScore = sc;
        best = mv;
      }
    }

    return best;
  }

  return {
    TRACK_LEN,
    GATE_PROG,
    LADDER_START,
    LADDER_TOP,
    createHorses,
    cloneHorses,
    trackIndexOf,
    gridCoordOf,
    findHorseAtTrack,
    isPlayerWinner,
    countFinishedHorses,
    getLegalMoves,
    applyMove,
    chooseAIMove
  };
})();
