'use strict';

/* =======================================================================
   CỜ TƯỚNG — BOARD DRAWING HELPERS (ARROWS, HORSE L-ARROWS, HIGHLIGHTS, FREEHAND)
   ======================================================================= */
const DRAW_COLORS = {
  green: { hex: '#22c55e', fill: 'rgba(34, 197, 94, 0.34)',  arrow: 'rgba(34, 197, 94, 0.9)',   label: 'Xanh lá' },
  red:   { hex: '#ef4444', fill: 'rgba(239, 68, 68, 0.36)',  arrow: 'rgba(239, 68, 68, 0.9)',   label: 'Đỏ' },
  blue:  { hex: '#38bdf8', fill: 'rgba(56, 189, 248, 0.36)', arrow: 'rgba(56, 189, 248, 0.9)',  label: 'Xanh dương' },
  amber: { hex: '#f59e0b', fill: 'rgba(245, 158, 11, 0.38)', arrow: 'rgba(245, 158, 11, 0.92)', label: 'Vàng cam' }
};

const XiangqiTools = (function () {
  function createDrawStore() {
    return {
      highlights: [], // { r, c, color }
      arrows: [],     // { fr, fc, tr, tc, color }
      strokes: [],    // { color, pts: [{ u, v }] } in logical intersection space u:[0..8], v:[0..9]
      undoStack: []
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

  function drawTacticalArrow(ctx, x1, y1, x2, y2, cell, colorSpec, opts = {}) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < cell * 0.25) return;

    const headLen = Math.max(13, cell * 0.36);
    const headHalf = Math.max(9.5, cell * 0.25);
    const shaftW = Math.max(6, cell * 0.165);
    const isHorse = Boolean(opts.isHorse);
    const isDashed = Boolean(opts.dashed);

    ctx.save();
    if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;

    if (isHorse && !isDashed) {
      const horizLong = Math.abs(dx) > Math.abs(dy);
      const ex = horizLong ? (x1 + Math.sign(dx) * cell) : x1;
      const ey = horizLong ? y1 : (y1 + Math.sign(dy) * cell);
      const segDx = x2 - ex;
      const segDy = y2 - ey;
      const segLen = Math.hypot(segDx, segDy) || 1;
      const tipBackX = x2 - (segDx / segLen) * (headLen * 0.82);
      const tipBackY = y2 - (segDy / segLen) * (headLen * 0.82);

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(27, 34, 52, 0.72)';
      ctx.lineWidth = shaftW + 3.2;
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
      const sx = x1 + Math.cos(angle) * (cell * 0.14);
      const sy = y1 + Math.sin(angle) * (cell * 0.14);
      const tx = x2 - Math.cos(angle) * (headLen * 0.78);
      const ty = y2 - Math.sin(angle) * (headLen * 0.78);

      ctx.lineCap = 'round';
      if (isDashed) ctx.setLineDash([Math.max(7, cell * 0.16), Math.max(5, cell * 0.12)]);

      ctx.strokeStyle = 'rgba(27, 34, 52, 0.72)';
      ctx.lineWidth = shaftW + 3;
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
      const r = Math.max(9, cell * 0.185);
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#1b2234';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(mx, my, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1b2234';
      ctx.font = `800 ${Math.max(9.5, Math.floor(cell * 0.21))}px "Coiny", "Baloo 2", sans-serif`;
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
