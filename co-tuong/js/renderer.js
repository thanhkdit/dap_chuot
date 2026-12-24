'use strict';

/* =======================================================================
   CỜ TƯỚNG CANVAS 2D RENDERER — CARVED BOARD, SHIMMERING RIVER & COMIC FX
   ======================================================================= */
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

  // Maximize playable board height cleanly with sleek carved wooden frame
  const cellW = (w - 10) / 9.08;
  const cellH = (h - 6) / 10.02;
  const cell = Math.max(22, Math.min(cellW, cellH));
  state.cell = cell;
  state.boardX = (w - cell * 8) * 0.5;
  state.boardY = (h - cell * 9) * 0.5;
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

function spawnCaptureFX(r, c, text, color = '#ffe600', textColor = '#dc2626') {
  const pt = boardToScreen(r, c);
  // Comic starburst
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

  // Sparkle particles (capped <= 80)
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
    // Top-left
    ctx.moveTo(x - g - len, y - g); ctx.lineTo(x - g, y - g); ctx.lineTo(x - g, y - g - len);
    // Bottom-left
    ctx.moveTo(x - g - len, y + g); ctx.lineTo(x - g, y + g); ctx.lineTo(x - g, y + g + len);
  }
  if (sideMode !== 'leftOnly') {
    // Top-right
    ctx.moveTo(x + g + len, y - g); ctx.lineTo(x + g, y - g); ctx.lineTo(x + g, y - g - len);
    // Bottom-right
    ctx.moveTo(x + g + len, y + g); ctx.lineTo(x + g, y + g); ctx.lineTo(x + g, y + g + len);
  }
  ctx.stroke();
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

function renderXiangqiBoard(now, dt) {
  const w = state.viewW;
  const h = state.viewH;
  const dpr = state.dpr;
  const cell = state.cell;
  const bx = state.boardX;
  const by = state.boardY;
  const bw = cell * 8;
  const bh = cell * 9;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // 1. Rich Atmospheric Tabletop Backdrop
  const theme = BOARD_THEMES[state.skin] || BOARD_THEMES.classic;
  const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  bgGrad.addColorStop(0, theme.bgTop);
  bgGrad.addColorStop(1, theme.bgBot);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Decorative Outer Carved Wooden Frame (sleek rim maximizes board height!)
  const pad = Math.round(cell * 0.49);
  const fx = bx - pad;
  const fy = by - pad;
  const fw = bw + pad * 2;
  const fh = bh + pad * 2;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  traceRoundedRect(ctx, fx + 5, fy + 8, fw, fh, 18);
  ctx.fill();

  const frameGrad = ctx.createLinearGradient(fx, fy, fx, fy + fh);
  frameGrad.addColorStop(0, theme.frameInner);
  frameGrad.addColorStop(1, theme.frameOuter);
  ctx.fillStyle = frameGrad;
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 3.5;
  traceRoundedRect(ctx, fx, fy, fw, fh, 16);
  ctx.fill();
  ctx.stroke();

  // Corner brass rivets
  const rivetInset = Math.max(8, pad * 0.34);
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 1.6;
  [
    [fx + rivetInset, fy + rivetInset],
    [fx + fw - rivetInset, fy + rivetInset],
    [fx + rivetInset, fy + fh - rivetInset],
    [fx + fw - rivetInset, fy + fh - rivetInset]
  ].forEach(([rx, ry]) => {
    ctx.beginPath(); ctx.arc(rx, ry, Math.max(3, cell * 0.075), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  });

  // 3. Inner Playable Wood Surface
  const innerPad = Math.round(cell * 0.27);
  const woodGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
  woodGrad.addColorStop(0, theme.woodTop);
  woodGrad.addColorStop(1, theme.woodBot);
  ctx.fillStyle = woodGrad;
  ctx.strokeStyle = theme.gridLine;
  ctx.lineWidth = 2.6;
  traceRoundedRect(ctx, bx - innerPad, by - innerPad, bw + innerPad * 2, bh + innerPad * 2, 10);
  ctx.fill();
  ctx.stroke();

  // 4. Flowing River ("楚河 · SỞ HÀ" — "HÁN GIỚI · 漢界") between row 4 & row 5
  const ry = by + cell * 4;
  const riverGrad = ctx.createLinearGradient(bx, ry, bx, ry + cell);
  riverGrad.addColorStop(0, theme.riverTop);
  riverGrad.addColorStop(0.55, theme.riverMid);
  riverGrad.addColorStop(1, theme.riverBot || theme.riverMid);
  ctx.fillStyle = riverGrad;
  ctx.fillRect(bx, ry, bw, cell);

  // Subtle sunlit shore edges + animated flowing water ripples
  ctx.save();
  ctx.beginPath();
  ctx.rect(bx, ry, bw, cell);
  ctx.clip();

  ctx.fillStyle = 'rgba(255, 248, 220, 0.22)';
  ctx.fillRect(bx, ry, bw, Math.max(2, cell * 0.06));
  ctx.fillStyle = 'rgba(10, 20, 42, 0.2)';
  ctx.fillRect(bx, ry + cell - Math.max(2, cell * 0.06), bw, Math.max(2, cell * 0.06));

  ctx.strokeStyle = theme.riverWave || 'rgba(255, 255, 255, 0.26)';
  ctx.lineWidth = Math.max(1.5, cell * 0.036);
  ctx.lineCap = 'round';
  const waveSpan = Math.max(28, cell * 0.8);
  const waveShift = (now * 0.022) % waveSpan;
  for (let rowW = 0; rowW < 2; rowW++) {
    const wy = ry + cell * (0.28 + rowW * 0.44);
    ctx.beginPath();
    for (let x = bx - waveSpan; x <= bx + bw + waveSpan; x += waveSpan) {
      const wx = x + (rowW === 0 ? waveShift : -waveShift);
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + waveSpan * 0.25, wy - cell * 0.08, wx + waveSpan * 0.5, wy);
      ctx.quadraticCurveTo(wx + waveSpan * 0.75, wy + cell * 0.08, wx + waveSpan, wy);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Ornamental center diamond wave divider on the river
  const rMidX = bx + bw * 0.5;
  const rMidY = ry + cell * 0.5;
  const dSz = Math.max(4, cell * 0.12);
  ctx.save();
  ctx.fillStyle = 'rgba(254, 240, 138, 0.72)';
  ctx.beginPath();
  ctx.moveTo(rMidX, rMidY - dSz);
  ctx.lineTo(rMidX + dSz * 1.35, rMidY);
  ctx.lineTo(rMidX, rMidY + dSz);
  ctx.lineTo(rMidX - dSz * 1.35, rMidY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // River calligraphy banner (NO strokeText!)
  ctx.save();
  const wideRiver = cell >= 38;
  const fontPx = Math.max(12, Math.floor(cell * (wideRiver ? 0.34 : 0.36)));
  ctx.font = `800 ${fontPx}px "Coiny", "Baloo 2", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = theme.riverText;
  ctx.shadowColor = 'rgba(10, 20, 42, 0.58)';
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 2;
  const leftLabel = wideRiver ? '楚河 · SỞ HÀ' : 'SỞ HÀ';
  const rightLabel = wideRiver ? 'HÁN GIỚI · 漢界' : 'HÁN GIỚI';
  ctx.fillText(leftLabel, bx + bw * 0.24, ry + cell * 0.52);
  ctx.fillText(rightLabel, bx + bw * 0.76, ry + cell * 0.52);
  ctx.restore();

  // 5. Grid Lines
  ctx.strokeStyle = theme.gridLine;
  ctx.lineWidth = Math.max(1.6, cell * 0.036);
  ctx.beginPath();
  // Horizontal lines (0..9)
  for (let r = 0; r < 10; r++) {
    const y = by + r * cell;
    ctx.moveTo(bx, y);
    ctx.lineTo(bx + bw, y);
  }
  // Vertical lines (outer full, inner split by river)
  for (let c = 0; c < 9; c++) {
    const x = bx + c * cell;
    if (c === 0 || c === 8) {
      ctx.moveTo(x, by);
      ctx.lineTo(x, by + bh);
    } else {
      ctx.moveTo(x, by);
      ctx.lineTo(x, by + 4 * cell);
      ctx.moveTo(x, by + 5 * cell);
      ctx.lineTo(x, by + 9 * cell);
    }
  }
  ctx.stroke();

  // Palace Diagonal Crosses (Top & Bottom)
  ctx.strokeStyle = theme.palaceLine;
  ctx.lineWidth = Math.max(1.8, cell * 0.04);
  ctx.beginPath();
  // Top palace (c 3..5, r 0..2)
  ctx.moveTo(bx + 3 * cell, by); ctx.lineTo(bx + 5 * cell, by + 2 * cell);
  ctx.moveTo(bx + 5 * cell, by); ctx.lineTo(bx + 3 * cell, by + 2 * cell);
  // Bottom palace (c 3..5, r 7..9)
  ctx.moveTo(bx + 3 * cell, by + 7 * cell); ctx.lineTo(bx + 5 * cell, by + 9 * cell);
  ctx.moveTo(bx + 5 * cell, by + 7 * cell); ctx.lineTo(bx + 3 * cell, by + 9 * cell);
  ctx.stroke();

  // Cannon & Pawn Star-Point Crosshairs
  ctx.strokeStyle = theme.starColor;
  ctx.lineWidth = Math.max(1.5, cell * 0.035);
  const starPoints = [
    [2, 1, 'both'], [2, 7, 'both'], [7, 1, 'both'], [7, 7, 'both'],
    [3, 0, 'rightOnly'], [3, 2, 'both'], [3, 4, 'both'], [3, 6, 'both'], [3, 8, 'leftOnly'],
    [6, 0, 'rightOnly'], [6, 2, 'both'], [6, 4, 'both'], [6, 6, 'both'], [6, 8, 'leftOnly']
  ];
  for (let i = 0; i < starPoints.length; i++) {
    const [sr, sc, mode] = starPoints[i];
    drawStarCorner(ctx, bx + sc * cell, by + sr * cell, cell, mode);
  }

  // 6. Last Move Highlight Markers
  if (state.lastMove) {
    const fromPt = boardToScreen(state.lastMove.fr, state.lastMove.fc);
    const toPt = boardToScreen(state.lastMove.tr, state.lastMove.tc);
    ctx.save();
    ctx.fillStyle = 'rgba(250, 204, 21, 0.38)';
    ctx.beginPath(); ctx.arc(fromPt.x, fromPt.y, cell * 0.24, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(toPt.x, toPt.y, cell * 0.48, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // 7. Pulsing Danger Halo under King in Check!
  if (state.inCheckSide && !state.gameOver) {
    const kingPos = XiangqiEngine.findKing(state.board, state.inCheckSide);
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

  // 8. Selected Piece Glowing Aura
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
  }

  // 9. Draw All Stationary Pieces (Skip animating destination piece until glide completes)
  const anim = state.animMove;
  const pieceRadius = cell * 0.455;
  for (let r = 0; r < CT_ROWS; r++) {
    for (let c = 0; c < CT_COLS; c++) {
      const p = state.board[r][c];
      if (!p) continue;
      if (anim && anim.tr === r && anim.tc === c) continue;
      const pt = boardToScreen(r, c);
      const isSel = state.selected && state.selected.r === r && state.selected.c === c;
      const liftY = isSel ? -4 - Math.sin(now * 0.008) * 2.2 : 0;
      const crossed = !XiangqiEngine.isHidden(p) && p[1] === 'P' && XiangqiEngine.hasCrossedRiver(r, p[0] === 'r' ? 'R' : 'B');
      XiangqiPieces.drawPiece(ctx, state.skin, p, pt.x, pt.y + liftY, pieceRadius, crossed, 1, isSel ? 1.07 : 1);
    }
  }

  // 10. Draw Legal Move Indicators ON TOP so capture bullseyes are super clear!
  if (state.selected && state.legalMoves.length > 0) {
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.01);
    for (let i = 0; i < state.legalMoves.length; i++) {
      const mv = state.legalMoves[i];
      const pt = boardToScreen(mv.tr, mv.tc);
      if (mv.captured) {
        ctx.save();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, cell * (0.45 + pulse * 0.05), 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, cell * (0.49 + pulse * 0.05), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.save();
        ctx.fillStyle = '#22c55e';
        ctx.strokeStyle = '#1b2234';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, Math.max(6, cell * 0.16), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // 11. Draw Smoothly Gliding Animated Piece (with 3D Flip Reveal for Cờ Úp!)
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
      const y = p1.y + (p2.y - p1.y) * ease - Math.sin(elapsed * Math.PI) * cell * 0.3;
      const scale = 1 + Math.sin(elapsed * Math.PI) * 0.13;

      if (anim.flipFrom) {
        // 3D horizontal flip around mid-flight!
        const flipPhase = Math.max(0, Math.min(1, (elapsed - 0.15) / 0.78));
        const showRevealed = flipPhase >= 0.5;
        const scaleX = Math.max(0.08, Math.abs(Math.cos(flipPhase * Math.PI)));
        const drawToken = showRevealed ? anim.piece : anim.flipFrom;
        XiangqiPieces.drawPiece(ctx, state.skin, drawToken, x, y, pieceRadius, anim.crossed, 1, scale, scaleX);
      } else {
        XiangqiPieces.drawPiece(ctx, state.skin, anim.piece, x, y, pieceRadius, anim.crossed, 1, scale, 1);
      }
    }
  }

  // 12. Update & Draw Particles + Comic Starbursts (Reverse loop splice for zero GC churn!)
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
    const alpha = 1 - p.age / p.dur;
    ctx.save();
    ctx.globalAlpha = alpha;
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
