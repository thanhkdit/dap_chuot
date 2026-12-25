'use strict';

/* =======================================================================
   CỜ VUA CANVAS 2D RENDERER — OFFSCREEN STATIC BOARD CACHE, ARROWS,
   FREEHAND DRAWINGS, PREMOVE OVERLAYS, DRAG-AND-DROP & COMIC FX (60FPS)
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

  const maxSide = Math.min(w - 10, h - 6);
  const sq = Math.max(26, maxSide / 8.24);
  state.sq = sq;
  state.boardX = (w - sq * 8) * 0.5;
  state.boardY = (h - sq * 8) * 0.5;
  invalidateBoardCache();

  if (typeof redrawGraphIfVisible === 'function') redrawGraphIfVisible();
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

// Logical normalized board coordinates [0..8] for freehand drawings (flip & resize resilient!)
function screenToBoardFloat(sx, sy) {
  let vc = (sx - state.boardX) / state.sq;
  let vr = (sy - state.boardY) / state.sq;
  if (state.flipped) {
    vc = 8 - vc;
    vr = 8 - vr;
  }
  return { u: vc, v: vr };
}

function boardFloatToScreen(u, v) {
  const vc = state.flipped ? (8 - u) : u;
  const vr = state.flipped ? (8 - v) : v;
  return {
    x: state.boardX + vc * state.sq,
    y: state.boardY + vr * state.sq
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

  const sq = state.sq;
  const bx = state.boardX;
  const by = state.boardY;
  const bSize = sq * 8;
  const theme = BOARD_THEMES[state.skin] || BOARD_THEMES.cyber;

  // 1. Atmospheric Tabletop Backdrop
  const bgGrad = o.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  bgGrad.addColorStop(0, theme.bgTop);
  bgGrad.addColorStop(1, theme.bgBot);
  o.fillStyle = bgGrad;
  o.fillRect(0, 0, w, h);

  // 2. Chunky Outer Framed Board Rim
  const pad = Math.max(6, Math.round(sq * 0.12));
  const fx = bx - pad;
  const fy = by - pad;
  const fSize = bSize + pad * 2;

  o.fillStyle = 'rgba(0, 0, 0, 0.44)';
  traceRoundedRect(o, fx + 5, fy + 8, fSize, fSize, 18);
  o.fill();

  const frameGrad = o.createLinearGradient(fx, fy, fx, fy + fSize);
  frameGrad.addColorStop(0, theme.frameInner);
  frameGrad.addColorStop(1, theme.frameOuter);
  o.fillStyle = frameGrad;
  o.strokeStyle = '#1b2234';
  o.lineWidth = 3.5;
  traceRoundedRect(o, fx, fy, fSize, fSize, 16);
  o.fill();
  o.stroke();

  // 3. 8x8 Checkered Squares + Corner Coordinates
  const files = 'abcdefgh';
  const fontSize = Math.max(9, Math.floor(sq * 0.19));
  o.font = `800 ${fontSize}px "Baloo 2", sans-serif`;

  for (let vr = 0; vr < 8; vr++) {
    for (let vc = 0; vc < 8; vc++) {
      const r = state.flipped ? (7 - vr) : vr;
      const c = state.flipped ? (7 - vc) : vc;
      const isLight = ((r + c) & 1) === 0;
      const x = bx + vc * sq;
      const y = by + vr * sq;

      o.fillStyle = isLight ? theme.lightSq : theme.darkSq;
      o.fillRect(x, y, sq, sq);

      if (state.skin === 'cyber' && !isLight) {
        o.strokeStyle = 'rgba(56, 189, 248, 0.12)';
        o.lineWidth = 1;
        o.strokeRect(x + 1, y + 1, sq - 2, sq - 2);
      }

      if (vc === 0) {
        o.fillStyle = isLight ? theme.coordLight : theme.coordDark;
        o.textAlign = 'left';
        o.textBaseline = 'top';
        o.fillText(String(8 - r), x + 3, y + 2);
      }
      if (vr === 7) {
        o.fillStyle = isLight ? theme.coordLight : theme.coordDark;
        o.textAlign = 'right';
        o.textBaseline = 'bottom';
        o.fillText(files[c], x + sq - 3, y + sq - 2);
      }
    }
  }

  boardBgCache.key = key;
  return off;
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

function drawFreehandStroke(ctx, stroke, sq) {
  const pts = stroke.pts;
  if (!pts || pts.length < 2) return;
  const spec = DRAW_COLORS[stroke.color] || DRAW_COLORS.green;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Subtle dark casing for crisp legibility on any tile
  ctx.strokeStyle = 'rgba(27, 34, 52, 0.55)';
  ctx.lineWidth = Math.max(5.5, sq * 0.115) + 2.4;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const p = boardFloatToScreen(pts[i].u, pts[i].v);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();

  ctx.strokeStyle = spec.arrow;
  ctx.lineWidth = Math.max(5.5, sq * 0.115);
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const p = boardFloatToScreen(pts[i].u, pts[i].v);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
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

  // 1. Single GPU blit of cached static board (zero per-frame gradient/grid/text work!)
  const staticCanvas = ensureStaticBoardCache();
  ctx.drawImage(staticCanvas, 0, 0, w, h);

  // Determine displayed board (live or historical replay inspection)
  const isReview = state.reviewPly !== null && state.plySnapshots && state.plySnapshots[state.reviewPly];
  const dispBoard = isReview ? state.plySnapshots[state.reviewPly].board : state.pos.board;
  const dispLastMove = isReview ? state.plySnapshots[state.reviewPly].lastMove : state.lastMove;

  // 2. Last Move Highlight Squares
  if (dispLastMove) {
    const fPt = squareToScreen(dispLastMove.fr, dispLastMove.fc);
    const tPt = squareToScreen(dispLastMove.tr, dispLastMove.tc);
    ctx.fillStyle = theme.lastFrom;
    ctx.fillRect(fPt.x, fPt.y, sq, sq);
    ctx.fillStyle = theme.lastTo;
    ctx.fillRect(tPt.x, tPt.y, sq, sq);
  }

  // 3. User-Drawn Square Highlights
  const highlights = state.drawStore.highlights;
  for (let i = 0; i < highlights.length; i++) {
    const hl = highlights[i];
    const spec = DRAW_COLORS[hl.color] || DRAW_COLORS.green;
    const pt = squareToScreen(hl.r, hl.c);
    ctx.fillStyle = spec.fill;
    ctx.fillRect(pt.x, pt.y, sq, sq);
    ctx.strokeStyle = spec.hex;
    ctx.lineWidth = 3.2;
    ctx.strokeRect(pt.x + 2, pt.y + 2, sq - 4, sq - 4);
  }

  // 4. Queued Premove Square Highlights (Vibrant Purple!)
  if (!isReview && !state.setupMode && state.premoveQueue.length > 0) {
    for (let i = 0; i < state.premoveQueue.length; i++) {
      const pm = state.premoveQueue[i];
      const p1 = squareToScreen(pm.fr, pm.fc);
      const p2 = squareToScreen(pm.tr, pm.tc);
      ctx.fillStyle = 'rgba(168, 85, 247, 0.36)';
      ctx.fillRect(p1.x, p1.y, sq, sq);
      ctx.fillStyle = 'rgba(192, 132, 252, 0.56)';
      ctx.fillRect(p2.x, p2.y, sq, sq);
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2.6;
      ctx.strokeRect(p2.x + 1.5, p2.y + 1.5, sq - 3, sq - 3);
    }
  }

  // 5. Pulsing Red Danger Halo under King in Check!
  if (!isReview && !state.setupMode && state.inCheckSide && !state.gameOver) {
    const kPos = ChessEngine.findKing(dispBoard, state.inCheckSide);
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

  // 6. Selected Square Glow (Blue for normal move, Purple for premove selection)
  if (!isReview && !state.setupMode) {
    if (state.selected) {
      const sPt = squareToScreen(state.selected.r, state.selected.c);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.42)';
      ctx.fillRect(sPt.x, sPt.y, sq, sq);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.strokeRect(sPt.x + 1.5, sPt.y + 1.5, sq - 3, sq - 3);
    } else if (state.premoveSel) {
      const sPt = squareToScreen(state.premoveSel.r, state.premoveSel.c);
      ctx.fillStyle = 'rgba(168, 85, 247, 0.44)';
      ctx.fillRect(sPt.x, sPt.y, sq, sq);
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 3;
      ctx.strokeRect(sPt.x + 1.5, sPt.y + 1.5, sq - 3, sq - 3);
    }
  }

  // 7. Legal Move Target Hints (or Premove Target Hints!)
  const uniqueTargets = [];
  if (!isReview && !state.setupMode && state.selected && state.legalMoves.length > 0) {
    const seenTargets = new Set();
    for (let i = 0; i < state.legalMoves.length; i++) {
      const mv = state.legalMoves[i];
      const key = mv.tr * 8 + mv.tc;
      if (!seenTargets.has(key)) {
        seenTargets.add(key);
        uniqueTargets.push(mv);
      }
    }
  }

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

  // Premove target dots
  if (!isReview && !state.setupMode && state.premoveSel && state.premoveTargets.length > 0) {
    for (let i = 0; i < state.premoveTargets.length; i++) {
      const t = state.premoveTargets[i];
      const pt = squareToScreen(t.r, t.c);
      ctx.save();
      ctx.fillStyle = 'rgba(168, 85, 247, 0.72)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(pt.cx, pt.cy, Math.max(5.5, sq * 0.135), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // 8. Draw All Stationary Chess Pieces
  const anim = isReview ? null : state.animMove;
  const drag = (!isReview && state.drag && state.drag.active) ? state.drag : null;
  const pieceSize = sq * 0.94;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = dispBoard[r][c];
      if (!p) continue;
      if (anim && anim.tr === r && anim.tc === c) continue;
      if (drag && drag.fr === r && drag.fc === c) continue;
      const pt = squareToScreen(r, c);
      const isSel = !isReview && (
        (state.selected && state.selected.r === r && state.selected.c === c) ||
        (state.premoveSel && state.premoveSel.r === r && state.premoveSel.c === c)
      );
      const liftY = isSel ? -4 - Math.sin(now * 0.008) * 2.2 : 0;
      ChessPieces.drawPiece(ctx, state.skin, p, pt.cx, pt.cy + liftY, pieceSize, 1, isSel ? 1.07 : 1);
    }
  }

  // 9. Capture Target Rings ON TOP of enemy pieces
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

  // 10. Smoothly Gliding Animated Piece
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

  // 11. Premove Queue Arrows (Purple Dashed!)
  if (!isReview && !state.setupMode && state.premoveQueue.length > 0) {
    for (let i = 0; i < state.premoveQueue.length; i++) {
      const pm = state.premoveQueue[i];
      const p1 = squareToScreen(pm.fr, pm.fc);
      const p2 = squareToScreen(pm.tr, pm.tc);
      const badge = state.premoveQueue.length > 1 ? String(i + 1) : '';
      ChessTools.drawTacticalArrow(ctx, p1.cx, p1.cy, p2.cx, p2.cy, sq, 'rgba(168, 85, 247, 0.92)', {
        dashed: true,
        badgeText: badge
      });
    }
  }

  // 12. Tactical Arrows & Live Arrow Preview + Freehand Strokes
  const arrows = state.drawStore.arrows;
  for (let i = 0; i < arrows.length; i++) {
    const a = arrows[i];
    const p1 = squareToScreen(a.fr, a.fc);
    const p2 = squareToScreen(a.tr, a.tc);
    const spec = DRAW_COLORS[a.color] || DRAW_COLORS.green;
    const dr = Math.abs(a.tr - a.fr);
    const dc = Math.abs(a.tc - a.fc);
    const isKnight = (dr === 2 && dc === 1) || (dr === 1 && dc === 2);
    ChessTools.drawTacticalArrow(ctx, p1.cx, p1.cy, p2.cx, p2.cy, sq, spec.arrow, { isKnight });
  }

  if (state.drawDraft && state.drawDraft.kind === 'arrow' && state.drawDraft.to) {
    const d = state.drawDraft;
    if (d.from.r !== d.to.r || d.from.c !== d.to.c) {
      const p1 = squareToScreen(d.from.r, d.from.c);
      const p2 = squareToScreen(d.to.r, d.to.c);
      const spec = DRAW_COLORS[d.color] || DRAW_COLORS.green;
      const dr = Math.abs(d.to.r - d.from.r);
      const dc = Math.abs(d.to.c - d.from.c);
      const isKnight = (dr === 2 && dc === 1) || (dr === 1 && dc === 2);
      ChessTools.drawTacticalArrow(ctx, p1.cx, p1.cy, p2.cx, p2.cy, sq, spec.arrow, { isKnight, alpha: 0.72 });
    }
  }

  const strokes = state.drawStore.strokes;
  for (let i = 0; i < strokes.length; i++) {
    drawFreehandStroke(ctx, strokes[i], sq);
  }
  if (state.drawDraft && state.drawDraft.kind === 'stroke') {
    drawFreehandStroke(ctx, state.drawDraft.stroke, sq);
  }

  // 13. Setup Mode Dashed Rim Indicator
  if (state.setupMode) {
    ctx.save();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 6]);
    ctx.strokeRect(bx + 2, by + 2, bSize - 4, bSize - 4);
    ctx.restore();
  }

  // Board inner crisp border
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 3;
  ctx.strokeRect(bx, by, bSize, bSize);

  // 14. Smoothly Dragged Piece On Top
  if (drag) {
    ChessPieces.drawPiece(ctx, state.skin, drag.piece, drag.x, drag.y - sq * 0.12, pieceSize, 0.96, 1.12);
  }

  // 15. Particles & Comic Starbursts (Reverse splice)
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
