'use strict';

/* =======================================================================
   CỜ TƯỚNG CANVAS 2D RENDERER — OFFSCREEN STATIC CARVED BOARD CACHE,
   SUBTLE FLOWING RIVER, ARROWS/DRAWINGS, PREMOVE, DRAG & COMIC FX (60FPS)
   ======================================================================= */
const boardBgCache = {
  canvas: null,
  key: ''
};

function invalidateBoardCache() {
  boardBgCache.key = '';
}

function resizeBoardCanvas() {
  if (playView.classList.contains('hidden')) return;
  const hostEl = canvasWrap || boardStage;
  const rect = hostEl.getBoundingClientRect();
  const w = Math.max(240, Math.floor(rect.width));
  const h = Math.max(240, Math.floor(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  state.viewW = w;
  state.viewH = h;
  state.dpr = dpr;

  if (boardCanvas.width !== Math.floor(w * dpr) || boardCanvas.height !== Math.floor(h * dpr)) {
    boardCanvas.width = Math.floor(w * dpr);
    boardCanvas.height = Math.floor(h * dpr);
  }

  const cellW = (w - 10) / 9.08;
  const cellH = (h - 6) / 10.02;
  const cell = Math.max(22, Math.min(cellW, cellH));
  state.cell = cell;
  state.boardX = (w - cell * 8) * 0.5;
  state.boardY = (h - cell * 9) * 0.5;
  invalidateBoardCache();

  if (typeof redrawGraphIfVisible === 'function') redrawGraphIfVisible();
}

function boardToScreen(r, c) {
  const vr = state.flipped ? (9 - r) : r;
  const vc = state.flipped ? (8 - c) : c;
  return {
    x: state.boardX + vc * state.cell,
    y: state.boardY + vr * state.cell
  };
}

function screenToBoard(sx, sy) {
  const vc = Math.round((sx - state.boardX) / state.cell);
  const vr = Math.round((sy - state.boardY) / state.cell);
  if (vr < 0 || vr >= CT_ROWS || vc < 0 || vc >= CT_COLS) return null;
  const ptX = state.boardX + vc * state.cell;
  const ptY = state.boardY + vr * state.cell;
  if (Math.hypot(sx - ptX, sy - ptY) > state.cell * 0.52) return null;
  return {
    r: state.flipped ? (9 - vr) : vr,
    c: state.flipped ? (8 - vc) : vc
  };
}

function screenToBoardFloat(sx, sy) {
  let vc = (sx - state.boardX) / state.cell;
  let vr = (sy - state.boardY) / state.cell;
  if (state.flipped) {
    vc = 8 - vc;
    vr = 9 - vr;
  }
  return { u: vc, v: vr };
}

function boardFloatToScreen(u, v) {
  const vc = state.flipped ? (8 - u) : u;
  const vr = state.flipped ? (9 - v) : v;
  return {
    x: state.boardX + vc * state.cell,
    y: state.boardY + vr * state.cell
  };
}

function spawnCaptureFX(r, c, text, color = '#ffe600', textColor = '#dc2626') {
  const pt = boardToScreen(r, c);
  state.bursts.push({
    x: pt.x,
    y: pt.y,
    text,
    color,
    textColor,
    age: 0,
    dur: 0.78
  });
  if (state.bursts.length > 6) state.bursts.shift();

  const palette = ['#fde047', '#fb923c', '#38bdf8', '#f43f5e', '#ffffff'];
  for (let i = 0; i < 16; i++) {
    if (state.particles.length >= 80) break;
    const a = (Math.PI * 2 * i) / 16 + Math.random() * 0.3;
    const spd = 75 + Math.random() * 140;
    state.particles.push({
      x: pt.x,
      y: pt.y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      r: 3 + Math.random() * 3.5,
      color: palette[i % palette.length],
      age: 0,
      dur: 0.42 + Math.random() * 0.25
    });
  }
}

function traceRoundedRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawStarCorner(ctx, x, y, cell, sideMode) {
  const g = Math.max(3, cell * 0.095);
  const len = Math.max(5, cell * 0.19);
  ctx.beginPath();
  if (sideMode !== 'rightOnly') {
    ctx.moveTo(x - g - len, y - g); ctx.lineTo(x - g, y - g); ctx.lineTo(x - g, y - g - len);
    ctx.moveTo(x - g - len, y + g); ctx.lineTo(x - g, y + g); ctx.lineTo(x - g, y + g + len);
  }
  if (sideMode !== 'leftOnly') {
    ctx.moveTo(x + g + len, y - g); ctx.lineTo(x + g, y - g); ctx.lineTo(x + g, y - g - len);
    ctx.moveTo(x + g + len, y + g); ctx.lineTo(x + g, y + g); ctx.lineTo(x + g, y + g + len);
  }
  ctx.stroke();
}

function ensureStaticBoardCache() {
  const w = state.viewW;
  const h = state.viewH;
  const dpr = state.dpr;
  const key = `${w}|${h}|${dpr}|${state.skin}|${state.flipped ? 1 : 0}`;
  if (boardBgCache.canvas && boardBgCache.key === key) return boardBgCache.canvas;

  if (!boardBgCache.canvas) boardBgCache.canvas = document.createElement('canvas');
  const off = boardBgCache.canvas;
  off.width = Math.floor(w * dpr);
  off.height = Math.floor(h * dpr);
  const o = off.getContext('2d');
  o.setTransform(dpr, 0, 0, dpr, 0, 0);

  const cell = state.cell;
  const bx = state.boardX;
  const by = state.boardY;
  const bw = cell * 8;
  const bh = cell * 9;
  const theme = BOARD_THEMES[state.skin] || BOARD_THEMES.classic;

  // 1. Atmospheric Tabletop Backdrop
  const bgGrad = o.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  bgGrad.addColorStop(0, theme.bgTop);
  bgGrad.addColorStop(1, theme.bgBot);
  o.fillStyle = bgGrad;
  o.fillRect(0, 0, w, h);

  // 2. Decorative Outer Carved Frame
  const pad = Math.round(cell * 0.49);
  const fx = bx - pad;
  const fy = by - pad;
  const fw = bw + pad * 2;
  const fh = bh + pad * 2;

  o.fillStyle = 'rgba(0, 0, 0, 0.42)';
  traceRoundedRect(o, fx + 5, fy + 8, fw, fh, 18);
  o.fill();

  const frameGrad = o.createLinearGradient(fx, fy, fx, fy + fh);
  frameGrad.addColorStop(0, theme.frameInner);
  frameGrad.addColorStop(1, theme.frameOuter);
  o.fillStyle = frameGrad;
  o.strokeStyle = '#1b2234';
  o.lineWidth = 3.5;
  traceRoundedRect(o, fx, fy, fw, fh, 16);
  o.fill();
  o.stroke();

  const rivetInset = Math.max(8, pad * 0.34);
  o.fillStyle = '#facc15';
  o.strokeStyle = '#1b2234';
  o.lineWidth = 1.6;
  [
    [fx + rivetInset, fy + rivetInset],
    [fx + fw - rivetInset, fy + rivetInset],
    [fx + rivetInset, fy + fh - rivetInset],
    [fx + fw - rivetInset, fy + fh - rivetInset]
  ].forEach(([rx, ry]) => {
    o.beginPath(); o.arc(rx, ry, Math.max(3, cell * 0.075), 0, Math.PI * 2); o.fill(); o.stroke();
  });

  // 3. Inner Playable Wood Surface
  const innerPad = Math.round(cell * 0.27);
  const woodGrad = o.createLinearGradient(bx, by, bx, by + bh);
  woodGrad.addColorStop(0, theme.woodTop);
  woodGrad.addColorStop(1, theme.woodBot);
  o.fillStyle = woodGrad;
  o.strokeStyle = theme.gridLine;
  o.lineWidth = 2.6;
  traceRoundedRect(o, bx - innerPad, by - innerPad, bw + innerPad * 2, bh + innerPad * 2, 10);
  o.fill();
  o.stroke();

  // 4. River base gradient + banner text (pre-cached! Zero shadowBlur work per frame!)
  const ry = by + cell * 4;
  const riverGrad = o.createLinearGradient(bx, ry, bx, ry + cell);
  riverGrad.addColorStop(0, theme.riverTop);
  riverGrad.addColorStop(0.55, theme.riverMid);
  riverGrad.addColorStop(1, theme.riverBot || theme.riverMid);
  o.fillStyle = riverGrad;
  o.fillRect(bx, ry, bw, cell);

  o.fillStyle = 'rgba(255, 248, 220, 0.22)';
  o.fillRect(bx, ry, bw, Math.max(2, cell * 0.06));
  o.fillStyle = 'rgba(10, 20, 42, 0.2)';
  o.fillRect(bx, ry + cell - Math.max(2, cell * 0.06), bw, Math.max(2, cell * 0.06));

  const rMidX = bx + bw * 0.5;
  const rMidY = ry + cell * 0.5;
  const dSz = Math.max(4, cell * 0.12);
  o.fillStyle = 'rgba(254, 240, 138, 0.72)';
  o.beginPath();
  o.moveTo(rMidX, rMidY - dSz);
  o.lineTo(rMidX + dSz * 1.35, rMidY);
  o.lineTo(rMidX, rMidY + dSz);
  o.lineTo(rMidX - dSz * 1.35, rMidY);
  o.closePath();
  o.fill();

  o.save();
  const wideRiver = cell >= 38;
  const fontPx = Math.max(12, Math.floor(cell * (wideRiver ? 0.34 : 0.36)));
  o.font = `800 ${fontPx}px "Coiny", "Baloo 2", sans-serif`;
  o.textAlign = 'center';
  o.textBaseline = 'middle';
  o.fillStyle = theme.riverText;
  o.shadowColor = 'rgba(10, 20, 42, 0.58)';
  o.shadowBlur = 5;
  o.shadowOffsetY = 2;
  o.fillText(wideRiver ? '楚河 · SỞ HÀ' : 'SỞ HÀ', bx + bw * 0.24, ry + cell * 0.52);
  o.fillText(wideRiver ? 'HÁN GIỚI · 漢界' : 'HÁN GIỚI', bx + bw * 0.76, ry + cell * 0.52);
  o.restore();

  // 5. Grid Lines
  o.strokeStyle = theme.gridLine;
  o.lineWidth = Math.max(1.6, cell * 0.036);
  o.beginPath();
  for (let r = 0; r < 10; r++) {
    const y = by + r * cell;
    o.moveTo(bx, y);
    o.lineTo(bx + bw, y);
  }
  for (let c = 0; c < 9; c++) {
    const x = bx + c * cell;
    if (c === 0 || c === 8) {
      o.moveTo(x, by);
      o.lineTo(x, by + bh);
    } else {
      o.moveTo(x, by);
      o.lineTo(x, by + 4 * cell);
      o.moveTo(x, by + 5 * cell);
      o.lineTo(x, by + 9 * cell);
    }
  }
  o.stroke();

  // Palace Diagonal Crosses
  o.strokeStyle = theme.palaceLine;
  o.lineWidth = Math.max(1.8, cell * 0.04);
  o.beginPath();
  o.moveTo(bx + 3 * cell, by); o.lineTo(bx + 5 * cell, by + 2 * cell);
  o.moveTo(bx + 5 * cell, by); o.lineTo(bx + 3 * cell, by + 2 * cell);
  o.moveTo(bx + 3 * cell, by + 7 * cell); o.lineTo(bx + 5 * cell, by + 9 * cell);
  o.moveTo(bx + 5 * cell, by + 7 * cell); o.lineTo(bx + 3 * cell, by + 9 * cell);
  o.stroke();

  // Cannon & Pawn Star-Points
  o.strokeStyle = theme.starColor;
  o.lineWidth = Math.max(1.5, cell * 0.035);
  const starPoints = [
    [2, 1, 'both'], [2, 7, 'both'], [7, 1, 'both'], [7, 7, 'both'],
    [3, 0, 'rightOnly'], [3, 2, 'both'], [3, 4, 'both'], [3, 6, 'both'], [3, 8, 'leftOnly'],
    [6, 0, 'rightOnly'], [6, 2, 'both'], [6, 4, 'both'], [6, 6, 'both'], [6, 8, 'leftOnly']
  ];
  for (let i = 0; i < starPoints.length; i++) {
    const [sr, sc, mode] = starPoints[i];
    drawStarCorner(o, bx + sc * cell, by + sr * cell, cell, mode);
  }

  boardBgCache.key = key;
  return off;
}

function drawComicStarburst(ctx, b) {
  const t = b.age / b.dur;
  const pop = t < 0.2 ? (t / 0.2) * 1.15 : (t < 0.35 ? 1.15 - ((t - 0.2) / 0.15) * 0.15 : 1);
  const alpha = t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) : 1;
  const rad = Math.max(24, state.cell * 0.62) * pop;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(b.x, b.y - t * 24);
  ctx.fillStyle = b.color;
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  const spikes = 12;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? rad : rad * 0.54;
    const a = (i * Math.PI) / spikes - Math.PI * 0.5;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.font = `800 ${Math.max(11, Math.floor(state.cell * 0.25))}px "Coiny", "Baloo 2", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(10, 20, 42, 0.38)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = b.textColor;
  ctx.fillText(b.text, 0, 1);
  ctx.restore();
}

function drawFreehandStroke(ctx, stroke, cell) {
  const pts = stroke.pts;
  if (!pts || pts.length < 2) return;
  const spec = DRAW_COLORS[stroke.color] || DRAW_COLORS.green;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.strokeStyle = 'rgba(27, 34, 52, 0.55)';
  ctx.lineWidth = Math.max(5.5, cell * 0.12) + 2.4;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const p = boardFloatToScreen(pts[i].u, pts[i].v);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();

  ctx.strokeStyle = spec.arrow;
  ctx.lineWidth = Math.max(5.5, cell * 0.12);
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const p = boardFloatToScreen(pts[i].u, pts[i].v);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.restore();
}

function renderXiangqiBoard(now, dt) {
  const w = state.viewW;
  const h = state.viewH;
  const dpr = state.dpr;
  const cell = state.cell;
  const bx = state.boardX;
  const by = state.boardY;
  const bw = cell * 8;
  const bh = cell * 9;
  const theme = BOARD_THEMES[state.skin] || BOARD_THEMES.classic;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // 1. Single GPU blit of cached static carved board
  const staticCanvas = ensureStaticBoardCache();
  ctx.drawImage(staticCanvas, 0, 0, w, h);

  // Lightweight animated shimmer lines across river (zero allocations!)
  const ry = by + cell * 4;
  ctx.save();
  ctx.beginPath();
  ctx.rect(bx + 1, ry + 2, bw - 2, cell - 4);
  ctx.clip();
  ctx.strokeStyle = theme.riverWave || 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = Math.max(1.4, cell * 0.032);
  ctx.lineCap = 'round';
  const waveSpan = Math.max(28, cell * 0.85);
  const waveShift = (now * 0.018) % waveSpan;
  ctx.beginPath();
  for (let rowW = 0; rowW < 2; rowW++) {
    const wy = ry + cell * (0.24 + rowW * 0.52);
    for (let x = bx - waveSpan; x <= bx + bw + waveSpan; x += waveSpan) {
      const wx = x + (rowW === 0 ? waveShift : -waveShift);
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + waveSpan * 0.25, wy - cell * 0.06, wx + waveSpan * 0.5, wy);
      ctx.quadraticCurveTo(wx + waveSpan * 0.75, wy + cell * 0.06, wx + waveSpan, wy);
    }
  }
  ctx.stroke();
  ctx.restore();

  // Displayed board (live or historical replay inspection)
  const isReview = state.reviewPly !== null && state.plySnapshots && state.plySnapshots[state.reviewPly];
  const dispBoard = isReview ? state.plySnapshots[state.reviewPly].board : state.board;
  const dispLastMove = isReview ? state.plySnapshots[state.reviewPly].lastMove : state.lastMove;

  // 2. Last Move Highlight Markers
  if (dispLastMove) {
    const fromPt = boardToScreen(dispLastMove.fr, dispLastMove.fc);
    const toPt = boardToScreen(dispLastMove.tr, dispLastMove.tc);
    ctx.save();
    ctx.fillStyle = 'rgba(250, 204, 21, 0.42)';
    ctx.beginPath(); ctx.arc(fromPt.x, fromPt.y, cell * 0.24, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(toPt.x, toPt.y, cell * 0.48, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // 3. User-Drawn Intersection Highlights
  const highlights = state.drawStore.highlights;
  for (let i = 0; i < highlights.length; i++) {
    const hl = highlights[i];
    const spec = DRAW_COLORS[hl.color] || DRAW_COLORS.green;
    const pt = boardToScreen(hl.r, hl.c);
    ctx.save();
    ctx.fillStyle = spec.fill;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, cell * 0.48, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = spec.hex;
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, cell * 0.48, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // 4. Queued Premove Highlights (Vibrant Purple!)
  if (!isReview && !state.setupMode && state.premoveQueue.length > 0) {
    for (let i = 0; i < state.premoveQueue.length; i++) {
      const pm = state.premoveQueue[i];
      const p1 = boardToScreen(pm.fr, pm.fc);
      const p2 = boardToScreen(pm.tr, pm.tc);
      ctx.save();
      ctx.fillStyle = 'rgba(168, 85, 247, 0.36)';
      ctx.beginPath(); ctx.arc(p1.x, p1.y, cell * 0.46, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(192, 132, 252, 0.56)';
      ctx.beginPath(); ctx.arc(p2.x, p2.y, cell * 0.46, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.arc(p2.x, p2.y, cell * 0.47, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }

  // 5. Pulsing Danger Halo under King in Check!
  if (!isReview && !state.setupMode && state.inCheckSide && !state.gameOver) {
    const kingPos = XiangqiEngine.findKing(dispBoard, state.inCheckSide);
    if (kingPos) {
      const kPt = boardToScreen(kingPos.r, kingPos.c);
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.012);
      ctx.save();
      ctx.fillStyle = `rgba(239, 68, 68, ${0.28 + pulse * 0.35})`;
      ctx.beginPath(); ctx.arc(kPt.x, kPt.y, cell * (0.52 + pulse * 0.09), 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(kPt.x, kPt.y, cell * (0.5 + pulse * 0.05), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }

  // 6. Selected Piece Aura (Blue for normal, Purple for premove)
  if (!isReview && !state.setupMode) {
    if (state.selected) {
      const sPt = boardToScreen(state.selected.r, state.selected.c);
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.009);
      ctx.save();
      ctx.fillStyle = `rgba(56, 189, 248, ${0.32 + pulse * 0.2})`;
      ctx.beginPath(); ctx.arc(sPt.x, sPt.y, cell * 0.52, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(sPt.x, sPt.y, cell * 0.49, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    } else if (state.premoveSel) {
      const sPt = boardToScreen(state.premoveSel.r, state.premoveSel.c);
      ctx.save();
      ctx.fillStyle = 'rgba(168, 85, 247, 0.42)';
      ctx.beginPath(); ctx.arc(sPt.x, sPt.y, cell * 0.52, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(sPt.x, sPt.y, cell * 0.49, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }

  // 7. Stationary Pieces
  const anim = isReview ? null : state.animMove;
  const drag = (!isReview && state.drag && state.drag.active) ? state.drag : null;
  const pieceRadius = cell * 0.455;
  for (let r = 0; r < CT_ROWS; r++) {
    for (let c = 0; c < CT_COLS; c++) {
      const p = dispBoard[r][c];
      if (!p) continue;
      if (anim && anim.tr === r && anim.tc === c) continue;
      if (drag && drag.fr === r && drag.fc === c) continue;
      const pt = boardToScreen(r, c);
      const isSel = !isReview && (
        (state.selected && state.selected.r === r && state.selected.c === c) ||
        (state.premoveSel && state.premoveSel.r === r && state.premoveSel.c === c)
      );
      const liftY = isSel ? -4 - Math.sin(now * 0.008) * 2.2 : 0;
      const crossed = !XiangqiEngine.isHidden(p) && p[1] === 'P' && XiangqiEngine.hasCrossedRiver(r, p[0] === 'r' ? 'R' : 'B');
      XiangqiPieces.drawPiece(ctx, state.skin, p, pt.x, pt.y + liftY, pieceRadius, crossed, 1, isSel ? 1.07 : 1);
    }
  }

  // 8. Legal Move Indicators & Premove Dots ON TOP
  if (!isReview && !state.setupMode && state.selected && state.legalMoves.length > 0) {
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.01);
    for (let i = 0; i < state.legalMoves.length; i++) {
      const mv = state.legalMoves[i];
      const pt = boardToScreen(mv.tr, mv.tc);
      if (mv.captured) {
        ctx.save();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3.6;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, cell * (0.45 + pulse * 0.05), 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, cell * (0.49 + pulse * 0.05), 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      } else {
        ctx.save();
        ctx.fillStyle = '#22c55e';
        ctx.strokeStyle = '#1b2234';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, Math.max(6, cell * 0.16), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    }
  }

  if (!isReview && !state.setupMode && state.premoveSel && state.premoveTargets.length > 0) {
    for (let i = 0; i < state.premoveTargets.length; i++) {
      const t = state.premoveTargets[i];
      const pt = boardToScreen(t.r, t.c);
      ctx.save();
      ctx.fillStyle = 'rgba(168, 85, 247, 0.74)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, Math.max(5.5, cell * 0.14), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }

  // 9. Smoothly Gliding Animated Piece
  if (anim) {
    const elapsed = (now - anim.start) / anim.dur;
    if (elapsed >= 1) {
      state.animMove = null;
      const pt = boardToScreen(anim.tr, anim.tc);
      XiangqiPieces.drawPiece(ctx, state.skin, anim.piece, pt.x, pt.y, pieceRadius, anim.crossed, 1, 1, 1);
    } else {
      const ease = 1 - Math.pow(1 - elapsed, 3);
      const p1 = boardToScreen(anim.fr, anim.fc);
      const p2 = boardToScreen(anim.tr, anim.tc);
      const x = p1.x + (p2.x - p1.x) * ease;
      const y = p1.y + (p2.y - p1.y) * ease - Math.sin(elapsed * Math.PI) * cell * 0.28;
      const scale = 1 + Math.sin(elapsed * Math.PI) * 0.12;
      XiangqiPieces.drawPiece(ctx, state.skin, anim.piece, x, y, pieceRadius, anim.crossed, 1, scale, 1);
    }
  }

  // 10. Premove Queue Arrows (Purple Dashed!)
  if (!isReview && !state.setupMode && state.premoveQueue.length > 0) {
    for (let i = 0; i < state.premoveQueue.length; i++) {
      const pm = state.premoveQueue[i];
      const p1 = boardToScreen(pm.fr, pm.fc);
      const p2 = boardToScreen(pm.tr, pm.tc);
      const badge = state.premoveQueue.length > 1 ? String(i + 1) : '';
      XiangqiTools.drawTacticalArrow(ctx, p1.x, p1.y, p2.x, p2.y, cell, 'rgba(168, 85, 247, 0.92)', {
        dashed: true,
        badgeText: badge
      });
    }
  }

  // 11. Tactical Arrows, Draft Arrow & Freehand Strokes
  const arrows = state.drawStore.arrows;
  for (let i = 0; i < arrows.length; i++) {
    const a = arrows[i];
    const p1 = boardToScreen(a.fr, a.fc);
    const p2 = boardToScreen(a.tr, a.tc);
    const spec = DRAW_COLORS[a.color] || DRAW_COLORS.green;
    const dr = Math.abs(a.tr - a.fr);
    const dc = Math.abs(a.tc - a.fc);
    const isHorse = (dr === 2 && dc === 1) || (dr === 1 && dc === 2);
    XiangqiTools.drawTacticalArrow(ctx, p1.x, p1.y, p2.x, p2.y, cell, spec.arrow, { isHorse });
  }

  if (state.drawDraft && state.drawDraft.kind === 'arrow' && state.drawDraft.to) {
    const d = state.drawDraft;
    if (d.from.r !== d.to.r || d.from.c !== d.to.c) {
      const p1 = boardToScreen(d.from.r, d.from.c);
      const p2 = boardToScreen(d.to.r, d.to.c);
      const spec = DRAW_COLORS[d.color] || DRAW_COLORS.green;
      const dr = Math.abs(d.to.r - d.from.r);
      const dc = Math.abs(d.to.c - d.from.c);
      const isHorse = (dr === 2 && dc === 1) || (dr === 1 && dc === 2);
      XiangqiTools.drawTacticalArrow(ctx, p1.x, p1.y, p2.x, p2.y, cell, spec.arrow, { isHorse, alpha: 0.72 });
    }
  }

  const strokes = state.drawStore.strokes;
  for (let i = 0; i < strokes.length; i++) {
    drawFreehandStroke(ctx, strokes[i], cell);
  }
  if (state.drawDraft && state.drawDraft.kind === 'stroke') {
    drawFreehandStroke(ctx, state.drawDraft.stroke, cell);
  }

  // 12. Setup Mode Rim Highlight
  if (state.setupMode) {
    const innerPad = Math.round(cell * 0.27);
    ctx.save();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 6]);
    traceRoundedRect(ctx, bx - innerPad, by - innerPad, bw + innerPad * 2, bh + innerPad * 2, 10);
    ctx.stroke();
    ctx.restore();
  }

  // 13. Dragged Piece On Top
  if (drag) {
    const crossed = drag.piece[1] === 'P' && XiangqiEngine.hasCrossedRiver(drag.fr, drag.piece[0] === 'r' ? 'R' : 'B');
    XiangqiPieces.drawPiece(ctx, state.skin, drag.piece, drag.x, drag.y - cell * 0.14, pieceRadius, crossed, 0.96, 1.12);
  }

  // 14. Particles & Comic Starbursts
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.age += dt;
    if (p.age >= p.dur) {
      state.particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    ctx.save();
    ctx.globalAlpha = 1 - p.age / p.dur;
    ctx.fillStyle = p.color;
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  for (let i = state.bursts.length - 1; i >= 0; i--) {
    const b = state.bursts[i];
    b.age += dt;
    if (b.age >= b.dur) {
      state.bursts.splice(i, 1);
      continue;
    }
    drawComicStarburst(ctx, b);
  }
}
