'use strict';

/* =======================================================================
   CỜ VUA CANVAS 2D RENDERER — THEMED 8x8 BOARD, GLOW EFFECTS & COMIC FX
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

  const maxSide = Math.min(w - 10, h - 6);
  const sq = Math.max(26, maxSide / 8.24);
  state.sq = sq;
  state.boardX = (w - sq * 8) * 0.5;
  state.boardY = (h - sq * 8) * 0.5;
}

function squareToScreen(r, c) {
  const vr = state.flipped ? (7 - r) : r;
  const vc = state.flipped ? (7 - c) : c;
  return {
    x: state.boardX + vc * state.sq,
    y: state.boardY + vr * state.sq,
    cx: state.boardX + (vc + 0.5) * state.sq,
    cy: state.boardY + (vr + 0.5) * state.sq
  };
}

function screenToSquare(sx, sy) {
  const vc = Math.floor((sx - state.boardX) / state.sq);
  const vr = Math.floor((sy - state.boardY) / state.sq);
  if (vr < 0 || vr >= 8 || vc < 0 || vc >= 8) return null;
  return {
    r: state.flipped ? (7 - vr) : vr,
    c: state.flipped ? (7 - vc) : vc
  };
}

function spawnFX(r, c, text, color = '#ffe600', textColor = '#dc2626') {
  const pt = squareToScreen(r, c);
  state.bursts.push({
    x: pt.cx,
    y: pt.cy,
    text,
    color,
    textColor,
    age: 0,
    dur: 0.78
  });
  if (state.bursts.length > 6) state.bursts.shift();

  const palette = ['#fde047', '#38bdf8', '#f43f5e', '#a855f7', '#ffffff'];
  for (let i = 0; i < 16; i++) {
    if (state.particles.length >= 80) break;
    const a = (Math.PI * 2 * i) / 16 + Math.random() * 0.3;
    const spd = 75 + Math.random() * 145;
    state.particles.push({
      x: pt.cx,
      y: pt.cy,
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

function drawComicStarburst(ctx, b) {
  const t = b.age / b.dur;
  const pop = t < 0.2 ? (t / 0.2) * 1.15 : (t < 0.35 ? 1.15 - ((t - 0.2) / 0.15) * 0.15 : 1);
  const alpha = t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) : 1;
  const rad = Math.max(26, state.sq * 0.56) * pop;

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

  ctx.font = `800 ${Math.max(10.5, Math.floor(state.sq * 0.22))}px "Coiny", "Baloo 2", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(10, 20, 42, 0.38)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = b.textColor;
  ctx.fillText(b.text, 0, 1);
  ctx.restore();
}

function renderChessBoard(now, dt) {
  const w = state.viewW;
  const h = state.viewH;
  const dpr = state.dpr;
  const sq = state.sq;
  const bx = state.boardX;
  const by = state.boardY;
  const bSize = sq * 8;
  const theme = BOARD_THEMES[state.skin] || BOARD_THEMES.cyber;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // 1. Atmospheric Tabletop Backdrop
  const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  bgGrad.addColorStop(0, theme.bgTop);
  bgGrad.addColorStop(1, theme.bgBot);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Chunky Outer Framed Board Rim (sleek margin maximizes chess board height!)
  const pad = Math.max(6, Math.round(sq * 0.12));
  const fx = bx - pad;
  const fy = by - pad;
  const fSize = bSize + pad * 2;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
  traceRoundedRect(ctx, fx + 5, fy + 8, fSize, fSize, 18);
  ctx.fill();

  const frameGrad = ctx.createLinearGradient(fx, fy, fx, fy + fSize);
  frameGrad.addColorStop(0, theme.frameInner);
  frameGrad.addColorStop(1, theme.frameOuter);
  ctx.fillStyle = frameGrad;
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 3.5;
  traceRoundedRect(ctx, fx, fy, fSize, fSize, 16);
  ctx.fill();
  ctx.stroke();

  // 3. 8x8 Checkered Squares + Clean Corner Coordinates
  const files = 'abcdefgh';
  const fontSize = Math.max(9, Math.floor(sq * 0.19));
  ctx.font = `800 ${fontSize}px "Baloo 2", sans-serif`;

  for (let vr = 0; vr < 8; vr++) {
    for (let vc = 0; vc < 8; vc++) {
      const r = state.flipped ? (7 - vr) : vr;
      const c = state.flipped ? (7 - vc) : vc;
      const isLight = ((r + c) & 1) === 0;
      const x = bx + vc * sq;
      const y = by + vr * sq;

      ctx.fillStyle = isLight ? theme.lightSq : theme.darkSq;
      ctx.fillRect(x, y, sq, sq);

      // Subtle cyber inner glow line on dark squares for cyber skin
      if (state.skin === 'cyber' && !isLight) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 1, y + 1, sq - 2, sq - 2);
      }

      // Rank numbers on left edge
      if (vc === 0) {
        ctx.fillStyle = isLight ? theme.coordLight : theme.coordDark;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(String(8 - r), x + 3, y + 2);
      }
      // File letters on bottom edge
      if (vr === 7) {
        ctx.fillStyle = isLight ? theme.coordLight : theme.coordDark;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText(files[c], x + sq - 3, y + sq - 2);
      }
    }
  }

  // 4. Last Move Highlight Squares
  if (state.lastMove) {
    const fPt = squareToScreen(state.lastMove.fr, state.lastMove.fc);
    const tPt = squareToScreen(state.lastMove.tr, state.lastMove.tc);
    ctx.fillStyle = theme.lastFrom;
    ctx.fillRect(fPt.x, fPt.y, sq, sq);
    ctx.fillStyle = theme.lastTo;
    ctx.fillRect(tPt.x, tPt.y, sq, sq);
  }

  // 5. Pulsing Red Danger Halo under King in Check!
  if (state.inCheckSide && !state.gameOver) {
    const kPos = ChessEngine.findKing(state.pos.board, state.inCheckSide);
    if (kPos) {
      const kPt = squareToScreen(kPos.r, kPos.c);
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.012);
      const radGrad = ctx.createRadialGradient(kPt.cx, kPt.cy, sq * 0.1, kPt.cx, kPt.cy, sq * 0.62);
      radGrad.addColorStop(0, `rgba(239, 68, 68, ${0.72 + pulse * 0.2})`);
      radGrad.addColorStop(1, 'rgba(239, 68, 68, 0.05)');
      ctx.fillStyle = radGrad;
      ctx.fillRect(kPt.x, kPt.y, sq, sq);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3.2;
      ctx.strokeRect(kPt.x + 2, kPt.y + 2, sq - 4, sq - 4);
    }
  }

  // 6. Selected Square Glow
  if (state.selected) {
    const sPt = squareToScreen(state.selected.r, state.selected.c);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.42)';
    ctx.fillRect(sPt.x, sPt.y, sq, sq);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(sPt.x + 1.5, sPt.y + 1.5, sq - 3, sq - 3);
  }

  // 7. Legal Move Target Hints (Under pieces for captures? Draw rings cleanly after!)
  // Deduplicate promotion moves sharing the same destination square
  const seenTargets = new Set();
  const uniqueTargets = [];
  if (state.selected && state.legalMoves.length > 0) {
    for (let i = 0; i < state.legalMoves.length; i++) {
      const mv = state.legalMoves[i];
      const key = mv.tr * 8 + mv.tc;
      if (!seenTargets.has(key)) {
        seenTargets.add(key);
        uniqueTargets.push(mv);
      }
    }
  }

  // Draw empty-square legal orbs beneath pieces
  for (let i = 0; i < uniqueTargets.length; i++) {
    const mv = uniqueTargets[i];
    if (mv.captured) continue;
    const pt = squareToScreen(mv.tr, mv.tc);
    ctx.save();
    ctx.fillStyle = mv.castle ? '#facc15' : 'rgba(34, 197, 94, 0.88)';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(pt.cx, pt.cy, Math.max(7, sq * 0.165), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 8. Draw All Stationary Chess Pieces
  const anim = state.animMove;
  const pieceSize = sq * 0.94;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.pos.board[r][c];
      if (!p) continue;
      if (anim && anim.tr === r && anim.tc === c) continue;
      const pt = squareToScreen(r, c);
      const isSel = state.selected && state.selected.r === r && state.selected.c === c;
      const liftY = isSel ? -4 - Math.sin(now * 0.008) * 2.2 : 0;
      ChessPieces.drawPiece(ctx, state.skin, p, pt.cx, pt.cy + liftY, pieceSize, 1, isSel ? 1.07 : 1);
    }
  }

  // 9. Draw Capture Target Rings ON TOP of enemy pieces so they pop cleanly
  const pulse = 0.5 + 0.5 * Math.sin(now * 0.01);
  for (let i = 0; i < uniqueTargets.length; i++) {
    const mv = uniqueTargets[i];
    if (!mv.captured) continue;
    const pt = squareToScreen(mv.tr, mv.tc);
    ctx.save();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(pt.cx, pt.cy, sq * (0.41 + pulse * 0.045), 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(pt.cx, pt.cy, sq * (0.45 + pulse * 0.045), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 10. Draw Smoothly Gliding Animated Piece
  if (anim) {
    const elapsed = (now - anim.start) / anim.dur;
    if (elapsed >= 1) {
      state.animMove = null;
      const pt = squareToScreen(anim.tr, anim.tc);
      ChessPieces.drawPiece(ctx, state.skin, anim.piece, pt.cx, pt.cy, pieceSize, 1, 1);
    } else {
      const ease = 1 - Math.pow(1 - elapsed, 3);
      const p1 = squareToScreen(anim.fr, anim.fc);
      const p2 = squareToScreen(anim.tr, anim.tc);
      const x = p1.cx + (p2.cx - p1.cx) * ease;
      const y = p1.cy + (p2.cy - p1.cy) * ease - Math.sin(elapsed * Math.PI) * sq * 0.25;
      const scale = 1 + Math.sin(elapsed * Math.PI) * 0.11;
      ChessPieces.drawPiece(ctx, state.skin, anim.piece, x, y, pieceSize, 1, scale);
    }
  }

  // Board inner crisp border
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 3;
  ctx.strokeRect(bx, by, bSize, bSize);

  // 11. Particles & Comic Starbursts (Reverse splice)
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
