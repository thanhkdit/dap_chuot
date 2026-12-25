'use strict';

/* =======================================================================
   CỜ VUA — BOARD DRAWING HELPERS (ARROWS, KNIGHT L-ARROWS, HIGHLIGHTS, FREEHAND)
   ======================================================================= */
const DRAW_COLORS = {
  green: { hex: '#22c55e', fill: 'rgba(34, 197, 94, 0.34)',  arrow: 'rgba(34, 197, 94, 0.88)',  label: 'Xanh lá' },
  red:   { hex: '#ef4444', fill: 'rgba(239, 68, 68, 0.36)',  arrow: 'rgba(239, 68, 68, 0.88)',  label: 'Đỏ' },
  blue:  { hex: '#38bdf8', fill: 'rgba(56, 189, 248, 0.36)', arrow: 'rgba(56, 189, 248, 0.88)', label: 'Xanh dương' },
  amber: { hex: '#f59e0b', fill: 'rgba(245, 158, 11, 0.36)', arrow: 'rgba(245, 158, 11, 0.9)',  label: 'Vàng cam' }
};

const ChessTools = (function () {
  function createDrawStore() {
    return {
      highlights: [], // { r, c, color }
      arrows: [],     // { fr, fc, tr, tc, color }
      strokes: [],    // { color, pts: [{ u, v }] } in logical board coords [0..8]
      undoStack: []   // { kind: 'highlight'|'arrow'|'stroke', item }
    };
  }

  function clearDrawings(store) {
    store.highlights.length = 0;
    store.arrows.length = 0;
    store.strokes.length = 0;
    store.undoStack.length = 0;
  }

  function toggleHighlight(store, r, c, colorKey) {
    const idx = store.highlights.findIndex(h => h.r === r && h.c === c);
    if (idx >= 0) {
      if (store.highlights[idx].color === colorKey) store.highlights.splice(idx, 1);
      else store.highlights[idx].color = colorKey;
      return;
    }
    const item = { r, c, color: colorKey };
    store.highlights.push(item);
    store.undoStack.push({ kind: 'highlight', item });
    if (store.highlights.length > 32) store.highlights.shift();
  }

  function toggleArrow(store, fr, fc, tr, tc, colorKey) {
    const idx = store.arrows.findIndex(a => a.fr === fr && a.fc === fc && a.tr === tr && a.tc === tc);
    if (idx >= 0) {
      if (store.arrows[idx].color === colorKey) store.arrows.splice(idx, 1);
      else store.arrows[idx].color = colorKey;
      return;
    }
    const item = { fr, fc, tr, tc, color: colorKey };
    store.arrows.push(item);
    store.undoStack.push({ kind: 'arrow', item });
    if (store.arrows.length > 24) store.arrows.shift();
  }

  function addStroke(store, stroke) {
    if (!stroke || stroke.pts.length < 2) return;
    store.strokes.push(stroke);
    store.undoStack.push({ kind: 'stroke', item: stroke });
    if (store.strokes.length > 24) store.strokes.shift();
  }

  function undoDrawing(store) {
    while (store.undoStack.length > 0) {
      const top = store.undoStack.pop();
      const arr = top.kind === 'highlight' ? store.highlights
        : (top.kind === 'arrow' ? store.arrows : store.strokes);
      const idx = arr.indexOf(top.item);
      if (idx >= 0) {
        arr.splice(idx, 1);
        return true;
      }
    }
    return false;
  }

  function eraseNear(store, u, v, r, c) {
    let removed = false;
    for (let i = store.highlights.length - 1; i >= 0; i--) {
      if (store.highlights[i].r === r && store.highlights[i].c === c) {
        store.highlights.splice(i, 1);
        removed = true;
      }
    }
    for (let i = store.arrows.length - 1; i >= 0; i--) {
      const a = store.arrows[i];
      if ((a.fr === r && a.fc === c) || (a.tr === r && a.tc === c)) {
        store.arrows.splice(i, 1);
        removed = true;
      }
    }
    for (let i = store.strokes.length - 1; i >= 0; i--) {
      const pts = store.strokes[i].pts;
      for (let j = 0; j < pts.length; j++) {
        if (Math.hypot(pts[j].u - u, pts[j].v - v) < 0.45) {
          store.strokes.splice(i, 1);
          removed = true;
          break;
        }
      }
    }
    return removed;
  }

  function drawTacticalArrow(ctx, x1, y1, x2, y2, sq, colorSpec, opts = {}) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < sq * 0.25) return;

    const headLen = Math.max(14, sq * 0.36);
    const headHalf = Math.max(10, sq * 0.26);
    const shaftW = Math.max(6.5, sq * 0.17);
    const isKnight = Boolean(opts.isKnight);
    const isDashed = Boolean(opts.dashed);

    ctx.save();
    if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;

    if (isKnight && !isDashed) {
      const horizLong = Math.abs(dx) > Math.abs(dy);
      const ex = horizLong ? x2 : x1;
      const ey = horizLong ? y1 : y2;
      const segDx = x2 - ex;
      const segDy = y2 - ey;
      const segLen = Math.hypot(segDx, segDy) || 1;
      const tipBackX = x2 - (segDx / segLen) * (headLen * 0.85);
      const tipBackY = y2 - (segDy / segLen) * (headLen * 0.85);

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(27, 34, 52, 0.72)';
      ctx.lineWidth = shaftW + 3.4;
      ctx.beginPath();
      ctx.moveTo(x1, y1); ctx.lineTo(ex, ey); ctx.lineTo(tipBackX, tipBackY);
      ctx.stroke();

      ctx.strokeStyle = colorSpec;
      ctx.lineWidth = shaftW;
      ctx.beginPath();
      ctx.moveTo(x1, y1); ctx.lineTo(ex, ey); ctx.lineTo(tipBackX, tipBackY);
      ctx.stroke();

      drawArrowHead(ctx, x2, y2, Math.atan2(segDy, segDx), headLen, headHalf, colorSpec);
    } else {
      const angle = Math.atan2(dy, dx);
      const sx = x1 + Math.cos(angle) * (sq * 0.14);
      const sy = y1 + Math.sin(angle) * (sq * 0.14);
      const tx = x2 - Math.cos(angle) * (headLen * 0.78);
      const ty = y2 - Math.sin(angle) * (headLen * 0.78);

      ctx.lineCap = 'round';
      if (isDashed) ctx.setLineDash([Math.max(7, sq * 0.16), Math.max(5, sq * 0.12)]);

      ctx.strokeStyle = 'rgba(27, 34, 52, 0.72)';
      ctx.lineWidth = shaftW + 3.2;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(tx, ty); ctx.stroke();

      ctx.strokeStyle = colorSpec;
      ctx.lineWidth = shaftW;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.setLineDash([]);

      drawArrowHead(ctx, x2, y2, angle, headLen, headHalf, colorSpec);
    }

    if (opts.badgeText) {
      const mx = (x1 + x2) * 0.5;
      const my = (y1 + y2) * 0.5;
      const r = Math.max(9.5, sq * 0.18);
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#1b2234';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(mx, my, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1b2234';
      ctx.font = `800 ${Math.max(10, Math.floor(sq * 0.2))}px "Coiny", "Baloo 2", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(opts.badgeText, mx, my + 0.5);
    }

    ctx.restore();
  }

  function drawArrowHead(ctx, tipX, tipY, angle, len, halfW, fillColor) {
    ctx.save();
    ctx.translate(tipX, tipY);
    ctx.rotate(angle);
    ctx.fillStyle = fillColor;
    ctx.strokeStyle = 'rgba(27, 34, 52, 0.8)';
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-len, -halfW);
    ctx.lineTo(-len * 0.78, 0);
    ctx.lineTo(-len, halfW);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  return {
    createDrawStore,
    clearDrawings,
    toggleHighlight,
    toggleArrow,
    addStroke,
    undoDrawing,
    eraseNear,
    drawTacticalArrow
  };
})();
