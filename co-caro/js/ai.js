'use strict';

/* =======================================================================
   7. FAST 60x60 CARO BOT AI (SPARSE CANDIDATE NEIGHBORHOOD SCAN)
   ======================================================================= */
function evalPoint(r, c, side) {
  const opp = side === 'X' ? 'O' : 'X';
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  let total = 0;
  for (const [dr, dc] of dirs) {
    let count = 1;
    let sF = 1;
    while (true) {
      const nr = r + dr * sF, nc = c + dc * sF;
      if (!inBounds(nr, nc) || state.board[nr][nc] !== side) break;
      count++;
      sF++;
    }
    const endFR = r + dr * sF, endFC = c + dc * sF;

    let sB = 1;
    while (true) {
      const nr = r - dr * sB, nc = c - dc * sB;
      if (!inBounds(nr, nc) || state.board[nr][nc] !== side) break;
      count++;
      sB++;
    }
    const endBR = r - dr * sB, endBC = c - dc * sB;

    const blockedFwd = inBounds(endFR, endFC) && state.board[endFR][endFC] === opp;
    const blockedBwd = inBounds(endBR, endBC) && state.board[endBR][endBC] === opp;
    const openFwd = inBounds(endFR, endFC) && state.board[endFR][endFC] === '';
    const openBwd = inBounds(endBR, endBC) && state.board[endBR][endBC] === '';
    const oppBlocked = (blockedFwd ? 1 : 0) + (blockedBwd ? 1 : 0);
    const openEnds = (openFwd ? 1 : 0) + (openBwd ? 1 : 0);

    if (count >= 5) {
      // Luật chặn 2 đầu: bị chặn cả 2 đầu bởi quân đối thủ thì không thắng
      if (oppBlocked < 2) total += 120000;
    } else if (count === 4) {
      if (openEnds === 2) {
        total += 22000;
      } else if (openEnds === 1) {
        // Kiểm tra xem nếu nối thành 5 ở đầu trống còn lại có bị chặn 2 đầu ngay không
        const nextR = openFwd ? endFR + dr : endBR - dr;
        const nextC = openFwd ? endFC + dc : endBC - dc;
        const wouldBeDoubleBlocked = oppBlocked === 1 && inBounds(nextR, nextC) && state.board[nextR][nextC] === opp;
        total += wouldBeDoubleBlocked ? 15 : 3400;
      }
    } else if (count === 3) {
      if (openEnds === 2) total += 2600;
      else if (openEnds === 1) total += oppBlocked === 0 ? 350 : 240;
    } else if (count === 2) {
      if (openEnds === 2) total += 180;
      else if (openEnds === 1) total += 35;
    }
  }
  return total;
}

function runBotMove() {
  if (state.mode !== 'bot' || state.gameOver || state.turn !== 'O') return;
  if (state.occupied.length === 0) {
    applyMove(BOARD_CENTER, BOARD_CENTER, 'O', false);
    return;
  }

  // Collect unique empty cells within radius 2 of already placed stones (O(occupied) instead of O(3600))
  const candidates = new Set();
  for (let i = 0; i < state.occupied.length; i++) {
    const { r, c } = state.occupied[i];
    for (let dr = -2; dr <= 2; dr++) {
      const nr = r + dr;
      if (nr < 0 || nr >= BOARD_SIZE) continue;
      for (let dc = -2; dc <= 2; dc++) {
        const nc = c + dc;
        if (nc < 0 || nc >= BOARD_SIZE) continue;
        if (state.board[nr][nc] === '') {
          candidates.add(nr * BOARD_SIZE + nc);
        }
      }
    }
  }

  let bestScore = -1;
  let bestCell = { r: BOARD_CENTER, c: BOARD_CENTER };
  const refR = state.lastMove ? state.lastMove.r : BOARD_CENTER;
  const refC = state.lastMove ? state.lastMove.c : BOARD_CENTER;

  candidates.forEach((key) => {
    const r = Math.floor(key / BOARD_SIZE);
    const c = key % BOARD_SIZE;
    const atk = evalPoint(r, c, 'O');
    const def = evalPoint(r, c, 'X');
    const proximityBias = Math.max(0, 16 - (Math.abs(r - refR) + Math.abs(c - refC)));
    const score = atk * 1.08 + def * 1.02 + proximityBias + Math.random() * 6;
    if (score > bestScore) {
      bestScore = score;
      bestCell = { r, c };
    }
  });

  applyMove(bestCell.r, bestCell.c, 'O', false);
}
