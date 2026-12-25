'use strict';

/* =======================================================================
   7. CARO BOT AI:
      - 'local'  : AI Xóm Trọ (nhanh, vui, chơi hoàn toàn offline)
      - 'gemini' : Kỳ Thủ Gemini (VCF + Alpha-Beta độ sâu 4 kết hợp
                   Cloudflare Pages Function /api/caro-move + tự fallback)
   ======================================================================= */
const GEMINI_API_ENDPOINT = '/api/caro-move';
const GEMINI_TIMEOUT_MS = 20000;
const AB_TIME_BUDGET_MS = 140;
const CARO_DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];

const GRANDMASTER_OPEN_TAUNTS = [
  'Mở bát giữa bàn lấy phong thủy nhé! ☕',
  'Khai cuộc nhẹ nhàng, mời bạn đi tiếp! 👑',
  'Tâm bàn là của Kỳ Thủ rồi nhé! 😎'
];

const GRANDMASTER_WIN_TAUNTS = [
  '5 ô sáng loáng, mời bạn trả tiền trà đá! ☕🏆',
  'Đòn này hết đỡ rồi nha bạn ơi! 👑',
  'Chiếu tướng... à nhầm, đủ 5 ô rồi! 😂'
];

const GRANDMASTER_VCF_TAUNTS = [
  'Vào thế ép liên hoàn rồi, bạn đỡ sao nổi! 🔥',
  'Kỳ Thủ đã nhìn thấy đường thắng trước 3 nước! 👑',
  'Chuỗi 4 liên hoàn — chuẩn bị trả tiền trà đá nhé! ☕'
];

function cancelPendingBotMove() {
  state.botRequestId++;
  if (state.botTimer) {
    clearTimeout(state.botTimer);
    state.botTimer = null;
  }
  if (state.botAbortCtrl) {
    try { state.botAbortCtrl.abort(); } catch (e) {}
    state.botAbortCtrl = null;
  }
  state.botThinking = false;
}

function scheduleBotMove(delayMs = 240) {
  cancelPendingBotMove();
  if (state.mode !== 'bot' || state.gameOver || state.turn !== 'O') return;

  const reqId = state.botRequestId;
  state.botThinking = true;
  syncPlayersHUD();

  state.botTimer = setTimeout(() => {
    state.botTimer = null;
    runBotMove(reqId);
  }, delayMs);
}

// Kiểm tra nhanh nếu đặt quân `side` tại (r, c) có thắng ngay theo luật chặn 2 đầu không
function isWinningMoveOnBoard(r, c, side) {
  const opp = side === 'X' ? 'O' : 'X';
  for (let d = 0; d < CARO_DIRS.length; d++) {
    const dr = CARO_DIRS[d][0];
    const dc = CARO_DIRS[d][1];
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

    if (count >= 5) {
      const blockedFwd = inBounds(endFR, endFC) && state.board[endFR][endFC] === opp;
      const blockedBwd = inBounds(endBR, endBC) && state.board[endBR][endBC] === opp;
      if (!(blockedFwd && blockedBwd)) return true;
    }
  }
  return false;
}

// Đánh giá cơ bản cho AI Xóm Trọ (đủ luật chặn 2 đầu)
function evalPoint(r, c, side) {
  const opp = side === 'X' ? 'O' : 'X';
  let total = 0;
  for (let d = 0; d < CARO_DIRS.length; d++) {
    const dr = CARO_DIRS[d][0];
    const dc = CARO_DIRS[d][1];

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
      if (oppBlocked < 2) total += 120000;
    } else if (count === 4) {
      if (openEnds === 2) {
        total += 22000;
      } else if (openEnds === 1) {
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

// Đánh giá nâng cao cho Kỳ Thủ: nhận diện thêm thế cờ cách 1 ô (X X . X, X . X) và thế đôi (fork)
function evalPointPro(r, c, side) {
  const opp = side === 'X' ? 'O' : 'X';
  let total = 0;
  let strongThreats = 0;
  let topTag = '';

  for (let d = 0; d < CARO_DIRS.length; d++) {
    const dr = CARO_DIRS[d][0];
    const dc = CARO_DIRS[d][1];

    let fCont = 0;
    while (true) {
      const nr = r + dr * (fCont + 1), nc = c + dc * (fCont + 1);
      if (!inBounds(nr, nc) || state.board[nr][nc] !== side) break;
      fCont++;
    }
    const endFR = r + dr * (fCont + 1), endFC = c + dc * (fCont + 1);

    let bCont = 0;
    while (true) {
      const nr = r - dr * (bCont + 1), nc = c - dc * (bCont + 1);
      if (!inBounds(nr, nc) || state.board[nr][nc] !== side) break;
      bCont++;
    }
    const endBR = r - dr * (bCont + 1), endBC = c - dc * (bCont + 1);

    const count = 1 + fCont + bCont;
    const blockedFwd = inBounds(endFR, endFC) && state.board[endFR][endFC] === opp;
    const blockedBwd = inBounds(endBR, endBC) && state.board[endBR][endBC] === opp;
    const openFwd = inBounds(endFR, endFC) && state.board[endFR][endFC] === '';
    const openBwd = inBounds(endBR, endBC) && state.board[endBR][endBC] === '';
    const oppBlocked = (blockedFwd ? 1 : 0) + (blockedBwd ? 1 : 0);
    const openEnds = (openFwd ? 1 : 0) + (openBwd ? 1 : 0);

    let dirScore = 0;
    let dirThreat = false;

    if (count >= 5) {
      if (oppBlocked < 2) {
        dirScore = 150000;
        topTag = 'WIN_5';
      }
    } else if (count === 4) {
      if (openEnds === 2) {
        dirScore = 30000;
        if (!topTag) topTag = 'OPEN_4';
      } else if (openEnds === 1) {
        const nextR = openFwd ? endFR + dr : endBR - dr;
        const nextC = openFwd ? endFC + dc : endBC - dc;
        const wouldBeDoubleBlocked = oppBlocked === 1 && inBounds(nextR, nextC) && state.board[nextR][nextC] === opp;
        dirScore = wouldBeDoubleBlocked ? 20 : 4800;
        if (!wouldBeDoubleBlocked) {
          dirThreat = true;
          if (!topTag) topTag = 'HALF_4';
        }
      }
    } else if (count === 3) {
      if (openEnds === 2) {
        dirScore = 3800;
        dirThreat = true;
        if (!topTag) topTag = 'OPEN_3';
      } else if (openEnds === 1) {
        dirScore = oppBlocked === 0 ? 450 : 300;
      }
    } else if (count === 2) {
      if (openEnds === 2) dirScore = 240;
      else if (openEnds === 1) dirScore = 45;
    }

    // Phát hiện thế cờ cách đúng 1 ô trống (O O . O hoặc O . O O)
    if (count < 5) {
      let gapBest = 0;

      if (openFwd) {
        let fAfter = 0;
        while (true) {
          const nr = endFR + dr * (fAfter + 1), nc = endFC + dc * (fAfter + 1);
          if (!inBounds(nr, nc) || state.board[nr][nc] !== side) break;
          fAfter++;
        }
        if (fAfter > 0) {
          const farR = endFR + dr * (fAfter + 1), farC = endFC + dc * (fAfter + 1);
          const farOpp = inBounds(farR, farC) && state.board[farR][farC] === opp;
          const farOpen = inBounds(farR, farC) && state.board[farR][farC] === '';
          const totalGap = count + fAfter;
          if (totalGap >= 4 && !(blockedBwd && farOpp)) {
            gapBest = Math.max(gapBest, 4200);
          } else if (totalGap === 3 && openBwd && farOpen) {
            gapBest = Math.max(gapBest, 2400);
          }
        }
      }

      if (openBwd) {
        let bAfter = 0;
        while (true) {
          const nr = endBR - dr * (bAfter + 1), nc = endBC - dc * (bAfter + 1);
          if (!inBounds(nr, nc) || state.board[nr][nc] !== side) break;
          bAfter++;
        }
        if (bAfter > 0) {
          const farR = endBR - dr * (bAfter + 1), farC = endBC - dc * (bAfter + 1);
          const farOpp = inBounds(farR, farC) && state.board[farR][farC] === opp;
          const farOpen = inBounds(farR, farC) && state.board[farR][farC] === '';
          const totalGap = count + bAfter;
          if (totalGap >= 4 && !(blockedFwd && farOpp)) {
            gapBest = Math.max(gapBest, 4200);
          } else if (totalGap === 3 && openFwd && farOpen) {
            gapBest = Math.max(gapBest, 2400);
          }
        }
      }

      if (gapBest > dirScore) {
        dirScore = gapBest;
        if (gapBest >= 4200) {
          dirThreat = true;
          if (!topTag || topTag === 'OPEN_3') topTag = 'GAP_4';
        } else if (gapBest >= 2400) {
          dirThreat = true;
          if (!topTag) topTag = 'GAP_3';
        }
      }
    }

    if (dirThreat) strongThreats++;
    total += dirScore;
  }

  if (strongThreats >= 2 && total < 100000) {
    total += 16000;
    if (topTag !== 'WIN_5' && topTag !== 'OPEN_4') {
      topTag = 'FORK';
    }
  }

  return { score: total, tag: topTag || 'TACTICAL' };
}

function collectBotCandidates(usePro, radius = 2, activeSide = 'O') {
  const oppSide = activeSide === 'O' ? 'X' : 'O';
  const candidates = new Set();
  for (let i = 0; i < state.occupied.length; i++) {
    const { r, c } = state.occupied[i];
    for (let dr = -radius; dr <= radius; dr++) {
      const nr = r + dr;
      if (nr < 0 || nr >= BOARD_SIZE) continue;
      for (let dc = -radius; dc <= radius; dc++) {
        const nc = c + dc;
        if (nc < 0 || nc >= BOARD_SIZE) continue;
        if (state.board[nr][nc] === '') {
          candidates.add(nr * BOARD_SIZE + nc);
        }
      }
    }
  }

  const refR = state.lastMove ? state.lastMove.r : BOARD_CENTER;
  const refC = state.lastMove ? state.lastMove.c : BOARD_CENTER;
  const list = [];

  candidates.forEach((key) => {
    const r = Math.floor(key / BOARD_SIZE);
    const c = key % BOARD_SIZE;
    const proximityBias = Math.max(0, 16 - (Math.abs(r - refR) + Math.abs(c - refC)));

    if (usePro) {
      const atkInfo = evalPointPro(r, c, activeSide);
      const defInfo = evalPointPro(r, c, oppSide);
      const combined = atkInfo.score * 1.12 + defInfo.score * 1.04 + proximityBias;
      let tag = atkInfo.tag;
      if (defInfo.score > atkInfo.score && defInfo.score >= 2400) {
        tag = 'BLOCK_' + defInfo.tag;
      }
      list.push({
        r,
        c,
        atk: atkInfo.score,
        def: defInfo.score,
        tag,
        score: combined
      });
    } else {
      const atk = evalPoint(r, c, activeSide);
      const def = evalPoint(r, c, oppSide);
      const combined = atk * 1.08 + def * 1.02 + proximityBias + Math.random() * 6;
      list.push({ r, c, atk, def, tag: '', score: combined });
    }
  });

  list.sort((a, b) => b.score - a.score);
  return list;
}

/* =======================================================================
   7B. GRANDMASTER ENGINE: VCF (ÉP THẮNG 4 LIÊN HOÀN) + ALPHA-BETA ĐỘ SÂU 4
   ======================================================================= */
function findImmediateWins(side) {
  const wins = [];
  const seen = new Set();
  for (let i = 0; i < state.occupied.length; i++) {
    const { r, c } = state.occupied[i];
    if (state.board[r][c] !== side) continue;
    for (let dr = -1; dr <= 1; dr++) {
      const nr = r + dr;
      if (nr < 0 || nr >= BOARD_SIZE) continue;
      for (let dc = -1; dc <= 1; dc++) {
        const nc = c + dc;
        if (nc < 0 || nc >= BOARD_SIZE || state.board[nr][nc] !== '') continue;
        const key = nr * BOARD_SIZE + nc;
        if (seen.has(key)) continue;
        seen.add(key);
        if (isWinningMoveOnBoard(nr, nc, side)) {
          wins.push({ r: nr, c: nc });
        }
      }
    }
  }
  return wins;
}

// Tìm chuỗi ép thắng liên hoàn bằng các nước tạo 4 (VCF) trong tối đa `maxPlies` lượt
function findVCFMove(side, maxPlies, deadline) {
  if (maxPlies <= 0 || performance.now() > deadline) return null;
  const opp = side === 'O' ? 'X' : 'O';

  // Nếu có nước ăn 5 ngay -> thắng!
  const directWins = findImmediateWins(side);
  if (directWins.length > 0) return directWins[0];

  // Nếu đối thủ đang có nước ăn 5 ngay -> chỉ được xét nếu mình thắng ngay (đã kiểm ở trên)
  if (findImmediateWins(opp).length > 0) return null;

  // Gom các ô trống tạo được thế 4 (OPEN_4, HALF_4, GAP_4) cho `side`
  const cands = collectBotCandidates(true, 2, side);
  const fourMoves = [];
  for (let i = 0; i < cands.length && fourMoves.length < 6; i++) {
    if (cands[i].atk >= 4200) fourMoves.push(cands[i]);
  }

  for (let i = 0; i < fourMoves.length; i++) {
    if (performance.now() > deadline) break;
    const mv = fourMoves[i];
    state.board[mv.r][mv.c] = side;
    state.occupied.push({ r: mv.r, c: mv.c });

    const followWins = findImmediateWins(side);
    let won = false;

    if (followWins.length >= 2) {
      // Tạo cùng lúc >= 2 điểm ăn 5 (4 mở 2 đầu hoặc 4x4) -> đối thủ không thể đỡ!
      won = true;
    } else if (followWins.length === 1 && maxPlies >= 3) {
      // Đối thủ BẮT BUỘC phải chặn đúng ô followWins[0]
      const blk = followWins[0];
      if (!isWinningMoveOnBoard(blk.r, blk.c, opp)) {
        state.board[blk.r][blk.c] = opp;
        state.occupied.push({ r: blk.r, c: blk.c });
        if (findVCFMove(side, maxPlies - 2, deadline)) {
          won = true;
        }
        state.occupied.pop();
        state.board[blk.r][blk.c] = '';
      }
    }

    state.occupied.pop();
    state.board[mv.r][mv.c] = '';

    if (won) return { r: mv.r, c: mv.c };
  }

  return null;
}

// Đánh giá tĩnh bàn cờ từ góc nhìn của `O` (dương = lợi cho O, âm = lợi cho X)
function evaluateBoardStatic() {
  const cands = collectBotCandidates(true, 1, 'O');
  let bestO = 0, secondO = 0;
  let bestX = 0, secondX = 0;
  const limit = Math.min(cands.length, 10);

  for (let i = 0; i < limit; i++) {
    const a = cands[i].atk;
    const d = cands[i].def;
    if (a > bestO) { secondO = bestO; bestO = a; }
    else if (a > secondO) { secondO = a; }
    if (d > bestX) { secondX = bestX; bestX = d; }
    else if (d > secondX) { secondX = d; }
  }
  return (bestO + secondO * 0.35) - (bestX + secondX * 0.35) * 1.05;
}

function alphaBetaSearch(depth, alpha, beta, side, deadline) {
  if (depth <= 0 || performance.now() > deadline) {
    return evaluateBoardStatic();
  }

  const opp = side === 'O' ? 'X' : 'O';
  const isMax = side === 'O';
  const branchLimit = depth >= 3 ? 7 : 5;
  const cands = collectBotCandidates(true, 1, side).slice(0, branchLimit);
  if (cands.length === 0) return 0;

  if (isMax) {
    let best = -Infinity;
    for (let i = 0; i < cands.length; i++) {
      const mv = cands[i];
      if (mv.atk >= 120000) return 900000 + depth * 1000;

      state.board[mv.r][mv.c] = side;
      state.occupied.push({ r: mv.r, c: mv.c });
      const val = alphaBetaSearch(depth - 1, alpha, beta, opp, deadline);
      state.occupied.pop();
      state.board[mv.r][mv.c] = '';

      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha || performance.now() > deadline) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (let i = 0; i < cands.length; i++) {
      const mv = cands[i];
      if (mv.atk >= 120000) return -900000 - depth * 1000;

      state.board[mv.r][mv.c] = side;
      state.occupied.push({ r: mv.r, c: mv.c });
      const val = alphaBetaSearch(depth - 1, alpha, beta, opp, deadline);
      state.occupied.pop();
      state.board[mv.r][mv.c] = '';

      if (val < best) best = val;
      if (val < beta) beta = val;
      if (beta <= alpha || performance.now() > deadline) break;
    }
    return best;
  }
}

// Bộ não Kỳ Thủ cục bộ: VCF + Alpha-Beta độ sâu 4 (giới hạn <= 140ms)
function rankGrandmasterCandidates() {
  const start = performance.now();
  const cands = collectBotCandidates(true, 2, 'O');
  if (cands.length === 0) return { list: [], forcedMove: null, forcedType: '' };

  // 1. Thắng ngay lập tức
  if (cands[0].atk >= 120000) {
    return { list: cands.slice(0, 12), forcedMove: cands[0], forcedType: 'WIN_5' };
  }

  // 2. Nếu X sắp ăn 5 ngay lượt sau -> bắt buộc chặn!
  const urgentBlocks = cands.filter((c) => c.def >= 120000);
  if (urgentBlocks.length > 0) {
    urgentBlocks[0].tag = 'BLOCK_WIN_5';
    return { list: urgentBlocks.concat(cands.slice(0, 6)).slice(0, 12), forcedMove: null, forcedType: '' };
  }

  // 3. Dò chuỗi ép thắng 4 liên hoàn (VCF) cho O trong tối đa 55ms
  const vcfMove = findVCFMove('O', 6, start + 55);
  if (vcfMove) {
    return {
      list: [{ r: vcfMove.r, c: vcfMove.c, atk: 140000, def: 0, tag: 'VCF_WIN', score: 950000 }],
      forcedMove: { r: vcfMove.r, c: vcfMove.c },
      forcedType: 'VCF_WIN'
    };
  }

  // 4. Alpha-Beta độ sâu 4 (3 ply tiếp theo sau nước gốc) trên top 8 ứng viên
  const abDeadline = start + AB_TIME_BUDGET_MS;
  const topN = cands.slice(0, 8);
  let alpha = -Infinity;

  for (let i = 0; i < topN.length; i++) {
    const mv = topN[i];
    state.board[mv.r][mv.c] = 'O';
    state.occupied.push({ r: mv.r, c: mv.c });
    const val = alphaBetaSearch(3, alpha, Infinity, 'X', abDeadline);
    state.occupied.pop();
    state.board[mv.r][mv.c] = '';

    mv.abScore = Math.round(val);
    if (val > alpha) alpha = val;
    if (performance.now() > abDeadline) {
      // Các ứng viên chưa kịp duyệt giữ điểm heuristic dự phòng
      for (let j = i + 1; j < topN.length; j++) {
        topN[j].abScore = Math.round(topN[j].score * 0.5);
      }
      break;
    }
  }

  topN.sort((a, b) => (b.abScore - a.abScore) || (b.score - a.score));
  const merged = topN.concat(cands.slice(8, 12));
  return { list: merged, forcedMove: null, forcedType: '' };
}

// Cắt khung bàn cờ thu gọn (tối đa 17x17) quanh khu vực giao tranh để tiết kiệm token Gemini
function buildCompactBoardText() {
  if (state.occupied.length === 0) return '';

  let minR = BOARD_SIZE - 1, maxR = 0;
  let minC = BOARD_SIZE - 1, maxC = 0;
  for (let i = 0; i < state.occupied.length; i++) {
    const pt = state.occupied[i];
    if (pt.r < minR) minR = pt.r;
    if (pt.r > maxR) maxR = pt.r;
    if (pt.c < minC) minC = pt.c;
    if (pt.c > maxC) maxC = pt.c;
  }

  minR = Math.max(0, minR - 2);
  maxR = Math.min(BOARD_SIZE - 1, maxR + 2);
  minC = Math.max(0, minC - 2);
  maxC = Math.min(BOARD_SIZE - 1, maxC + 2);

  const MAX_SPAN = 17;
  const focusR = state.lastMove ? state.lastMove.r : Math.floor((minR + maxR) / 2);
  const focusC = state.lastMove ? state.lastMove.c : Math.floor((minC + maxC) / 2);

  if (maxR - minR + 1 > MAX_SPAN) {
    minR = Math.max(0, Math.min(BOARD_SIZE - MAX_SPAN, focusR - Math.floor(MAX_SPAN / 2)));
    maxR = minR + MAX_SPAN - 1;
  }
  if (maxC - minC + 1 > MAX_SPAN) {
    minC = Math.max(0, Math.min(BOARD_SIZE - MAX_SPAN, focusC - Math.floor(MAX_SPAN / 2)));
    maxC = minC + MAX_SPAN - 1;
  }

  const lines = [];
  let header = '    ';
  for (let c = minC; c <= maxC; c++) {
    header += String(c).padStart(2, ' ') + ' ';
  }
  lines.push(header.trimEnd());

  for (let r = minR; r <= maxR; r++) {
    let rowStr = String(r).padStart(2, ' ') + ': ';
    for (let c = minC; c <= maxC; c++) {
      const ch = state.board[r][c] || '.';
      rowStr += ' ' + ch + ' ';
    }
    lines.push(rowStr.trimEnd());
  }

  return lines.join('\n');
}

function announceGrandmasterTaunt(taunt) {
  if (!taunt) return;
  showToast(`👑 Kỳ Thủ: ${taunt}`);
  if (typeof appendCaroChat === 'function') {
    appendCaroChat({
      sender: '👑 Kỳ Thủ Gemini (O)',
      side: 'O',
      text: taunt,
      isMe: false
    });
  }
}

function notifyGeminiFallbackOnce(reason) {
  if (state.geminiFallbackNotified) return;
  state.geminiFallbackNotified = true;
  let msg = '⚡ Kỳ Thủ Gemini tạm bận — chuyển sang tính Alpha-Beta cục bộ!';
  if (reason === 'file_protocol') {
    msg = '💡 Đang mở file cục bộ (file://) — Kỳ Thủ đang dùng Alpha-Beta + VCF cục bộ!';
  } else if (reason === 'missing_api_key') {
    msg = '⚠️ Chưa cài GEMINI_API_KEY trên Cloudflare Pages — Kỳ Thủ tạm dùng Alpha-Beta cục bộ!';
  } else if (reason === 'quota_exceeded') {
    msg = '⏳ Gemini API chạm hạn mức miễn phí — Kỳ Thủ tạm chuyển sang Alpha-Beta cục bộ!';
  }
  showToast(msg);
  if (typeof appendCaroChat === 'function') {
    appendCaroChat({ isSys: true, text: msg });
  }
}

async function runGeminiGrandmasterMove(reqId) {
  const { list: candidates, forcedMove, forcedType } = rankGrandmasterCandidates();
  if (candidates.length === 0) {
    state.botThinking = false;
    applyMove(BOARD_CENTER, BOARD_CENTER, 'O', false);
    return;
  }

  // 1. Nước ăn 5 ngay hoặc chuỗi VCF ép thắng chắc chắn -> đánh luôn!
  if (forcedMove) {
    state.botThinking = false;
    const pool = forcedType === 'VCF_WIN' ? GRANDMASTER_VCF_TAUNTS : GRANDMASTER_WIN_TAUNTS;
    announceGrandmasterTaunt(pool[Math.floor(Math.random() * pool.length)]);
    applyMove(forcedMove.r, forcedMove.c, 'O', false);
    return;
  }

  const bestLocal = candidates[0];

  // 2. Nếu mở trực tiếp file:// hoặc mất mạng -> đánh ngay bằng kết quả Alpha-Beta độ sâu 4
  if (window.location.protocol === 'file:' || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    notifyGeminiFallbackOnce('file_protocol');
    state.botThinking = false;
    applyMove(bestLocal.r, bestLocal.c, 'O', false);
    return;
  }

  // 3. Gửi top nước đã được Alpha-Beta xếp hạng lên Cloudflare Pages Function (/api/caro-move)
  const ctrl = new AbortController();
  state.botAbortCtrl = ctrl;
  const timeoutId = setTimeout(() => {
    try { ctrl.abort(); } catch (e) {}
  }, GEMINI_TIMEOUT_MS);

  let chosen = null;
  let taunt = '';
  let fallbackReason = '';

  try {
    const payload = {
      boardText: buildCompactBoardText(),
      candidates: candidates.slice(0, 10).map((pt) => ({
        r: pt.r,
        c: pt.c,
        tag: pt.tag,
        atk: Math.round(pt.atk),
        def: Math.round(pt.def),
        abScore: typeof pt.abScore === 'number' ? pt.abScore : Math.round(pt.score)
      })),
      lastMove: state.lastMove,
      moveCount: state.moveCount,
      playerName: state.myName
    };

    const res = await fetch(GEMINI_API_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl.signal
    });

    const data = await res.json().catch(() => null);
    if (res.ok && data && data.ok) {
      const r = Number(data.r);
      const c = Number(data.c);
      if (Number.isInteger(r) && Number.isInteger(c) && inBounds(r, c) && state.board[r][c] === '') {
        chosen = { r, c };
        taunt = String(data.taunt || '').trim();
      } else {
        fallbackReason = 'invalid_move';
      }
    } else {
      fallbackReason = (data && data.error) || (res.status === 429 ? 'quota_exceeded' : 'api_error');
    }
  } catch (err) {
    fallbackReason = 'network_or_timeout';
  } finally {
    clearTimeout(timeoutId);
    if (state.botAbortCtrl === ctrl) state.botAbortCtrl = null;
  }

  if (reqId !== state.botRequestId || state.mode !== 'bot' || state.gameOver || state.turn !== 'O') {
    state.botThinking = false;
    return;
  }

  state.botThinking = false;
  if (chosen) {
    if (taunt) announceGrandmasterTaunt(taunt);
    applyMove(chosen.r, chosen.c, 'O', false);
  } else {
    notifyGeminiFallbackOnce(fallbackReason);
    applyMove(bestLocal.r, bestLocal.c, 'O', false);
  }
}

function runBotMove(reqId = state.botRequestId) {
  if (reqId !== state.botRequestId) return;
  if (state.mode !== 'bot' || state.gameOver || state.turn !== 'O') {
    state.botThinking = false;
    return;
  }

  if (state.occupied.length === 0) {
    state.botThinking = false;
    if (state.botTier === 'gemini') {
      const openTaunt = GRANDMASTER_OPEN_TAUNTS[Math.floor(Math.random() * GRANDMASTER_OPEN_TAUNTS.length)];
      announceGrandmasterTaunt(openTaunt);
    }
    applyMove(BOARD_CENTER, BOARD_CENTER, 'O', false);
    return;
  }

  if (state.botTier === 'gemini') {
    runGeminiGrandmasterMove(reqId);
    return;
  }

  const candidates = collectBotCandidates(false, 2, 'O');
  const bestCell = candidates.length > 0 ? candidates[0] : { r: BOARD_CENTER, c: BOARD_CENTER };
  state.botThinking = false;
  applyMove(bestCell.r, bestCell.c, 'O', false);
}
