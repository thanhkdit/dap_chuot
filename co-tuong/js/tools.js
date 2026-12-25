'use strict';

/* =======================================================================
   CỜ TƯỚNG — TACTICAL TOOLS: EVAL/TIME GRAPH, DRAWING/ARROWS & PREMOVE
   Event-driven Canvas graph (0% idle CPU cost), crisp Horse L-arrows!
   ======================================================================= */
const DRAW_COLORS = {
  green: { hex: '#22c55e', fill: 'rgba(34, 197, 94, 0.34)',  arrow: 'rgba(34, 197, 94, 0.9)',   label: 'Xanh lá' },
  red:   { hex: '#ef4444', fill: 'rgba(239, 68, 68, 0.36)',  arrow: 'rgba(239, 68, 68, 0.9)',   label: 'Đỏ' },
  blue:  { hex: '#38bdf8', fill: 'rgba(56, 189, 248, 0.36)', arrow: 'rgba(56, 189, 248, 0.9)',  label: 'Xanh dương' },
  amber: { hex: '#f59e0b', fill: 'rgba(245, 158, 11, 0.38)', arrow: 'rgba(245, 158, 11, 0.92)', label: 'Vàng cam' }
};

const XiangqiTools = (function () {
  function clampEval(cp) {
    return Math.max(-1400, Math.min(1400, cp));
  }

  function formatEvalText(cp, winnerSide) {
    if (winnerSide === 'R') return 'Đỏ thắng';
    if (winnerSide === 'B') return 'Đen thắng';
    if (Math.abs(cp) >= 1350) return cp > 0 ? '+Sát' : '-Sát';
    const pts = cp / 100;
    const sign = pts > 0.05 ? '+' : '';
    return sign + pts.toFixed(1);
  }

  function evalToRedPct(cp, winnerSide) {
    if (winnerSide === 'R') return 100;
    if (winnerSide === 'B') return 0;
    const s = 1 / (1 + Math.exp(-cp / 340));
    return Math.max(4, Math.min(96, Math.round(s * 100)));
  }

  function renderGraphCanvas(canvas, historyPoints, mode, activePly, hoverPly) {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(140, Math.floor(rect.width || 200));
    const h = Math.max(82, Math.floor(rect.height || 104));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }

    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, w, h);

    const padL = 8, padR = 8, padT = 10, padB = 12;
    const plotW = Math.max(20, w - padL - padR);
    const plotH = Math.max(20, h - padT - padB);
    const pts = historyPoints || [];

    if (mode === 'time') {
      const moves = pts.slice(1);
      g.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(padL, padT + plotH); g.lineTo(padL + plotW, padT + plotH);
      g.moveTo(padL, padT + plotH * 0.5); g.lineTo(padL + plotW, padT + plotH * 0.5);
      g.stroke();

      if (moves.length === 0) {
        drawEmptyLabel(g, w, h, 'Đi cờ để xem biểu đồ thời gian');
        return;
      }

      let maxT = 5;
      for (let i = 0; i < moves.length; i++) {
        if (moves[i].timeSec > maxT) maxT = moves[i].timeSec;
      }
      const barStep = plotW / Math.max(1, moves.length);
      const barW = Math.max(2.5, Math.min(14, barStep * 0.72));

      for (let i = 0; i < moves.length; i++) {
        const m = moves[i];
        const ratio = Math.min(1, m.timeSec / maxT);
        const bh = Math.max(3, ratio * plotH);
        const x = padL + i * barStep + (barStep - barW) * 0.5;
        const y = padT + plotH - bh;
        const plyIdx = i + 1;
        const isFocus = plyIdx === activePly || plyIdx === hoverPly;

        g.fillStyle = m.mover === 'R'
          ? (isFocus ? '#fef08a' : '#ef4444')
          : (isFocus ? '#67e8f9' : '#0ea5e9');
        g.fillRect(x, y, barW, bh);
        if (isFocus) {
          g.strokeStyle = '#ffffff';
          g.lineWidth = 1.4;
          g.strokeRect(x, y, barW, bh);
        }
      }

      g.fillStyle = '#94a3b8';
      g.font = '700 9.5px "Baloo 2", sans-serif';
      g.textAlign = 'right';
      g.textBaseline = 'top';
      g.fillText(`Max ${maxT.toFixed(1)}s`, w - 5, 2);
      return;
    }

    // EVAL AREA GRAPH (Red above midline, Black/Cyan below midline)
    const midY = padT + plotH * 0.5;
    g.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(padL, padT + plotH * 0.22); g.lineTo(padL + plotW, padT + plotH * 0.22);
    g.moveTo(padL, padT + plotH * 0.78); g.lineTo(padL + plotW, padT + plotH * 0.78);
    g.stroke();

    g.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    g.setLineDash([4, 3]);
    g.beginPath();
    g.moveTo(padL, midY); g.lineTo(padL + plotW, midY);
    g.stroke();
    g.setLineDash([]);

    if (pts.length <= 1) {
      drawEmptyLabel(g, w, h, 'Ưu thế 0.0 — Đi cờ để vẽ đồ thị');
      return;
    }

    const n = pts.length;
    const xOf = (i) => padL + (i / (n - 1)) * plotW;
    const yOf = (cp) => midY - Math.tanh(clampEval(cp) / 620) * (plotH * 0.46);

    // Red advantage fill (above midline)
    g.save();
    g.beginPath();
    g.rect(padL, padT, plotW, midY - padT);
    g.clip();
    g.beginPath();
    g.moveTo(xOf(0), midY);
    for (let i = 0; i < n; i++) g.lineTo(xOf(i), yOf(pts[i].cp));
    g.lineTo(xOf(n - 1), midY);
    g.closePath();
    const rGrad = g.createLinearGradient(0, padT, 0, midY);
    rGrad.addColorStop(0, 'rgba(239, 68, 68, 0.85)');
    rGrad.addColorStop(1, 'rgba(251, 146, 60, 0.22)');
    g.fillStyle = rGrad;
    g.fill();
    g.restore();

    // Black advantage fill (below midline)
    g.save();
    g.beginPath();
    g.rect(padL, midY, plotW, padT + plotH - midY);
    g.clip();
    g.beginPath();
    g.moveTo(xOf(0), midY);
    for (let i = 0; i < n; i++) g.lineTo(xOf(i), yOf(pts[i].cp));
    g.lineTo(xOf(n - 1), midY);
    g.closePath();
    const bGrad = g.createLinearGradient(0, midY, 0, padT + plotH);
    bGrad.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
    bGrad.addColorStop(1, 'rgba(14, 165, 233, 0.82)');
    g.fillStyle = bGrad;
    g.fill();
    g.restore();

    g.strokeStyle = '#ffffff';
    g.lineWidth = 2.1;
    g.lineJoin = 'round';
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const x = xOf(i), y = yOf(pts[i].cp);
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();

    const focusIdx = (hoverPly !== null && hoverPly >= 0 && hoverPly < n)
      ? hoverPly
      : ((activePly !== null && activePly >= 0 && activePly < n) ? activePly : n - 1);

    const fx = xOf(focusIdx);
    const fy = yOf(pts[focusIdx].cp);
    g.strokeStyle = 'rgba(253, 224, 71, 0.72)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(fx, padT); g.lineTo(fx, padT + plotH);
    g.stroke();

    g.fillStyle = '#fde047';
    g.strokeStyle = '#1b2234';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(fx, fy, 4.2, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }

  function drawEmptyLabel(g, w, h, msg) {
    g.fillStyle = 'rgba(226, 232, 240, 0.72)';
    g.font = '700 11px "Baloo 2", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(msg, w * 0.5, h * 0.5);
  }

  function hitTestGraphPly(canvas, clientX, ptsLength, mode) {
    if (!canvas || ptsLength <= 1) return 0;
    const rect = canvas.getBoundingClientRect();
    const padL = 8, padR = 8;
    const plotW = Math.max(20, rect.width - padL - padR);
    const rx = Math.max(0, Math.min(plotW, clientX - rect.left - padL));
    if (mode === 'time') {
      const moves = ptsLength - 1;
      return Math.max(1, Math.min(moves, Math.floor((rx / plotW) * moves) + 1));
    }
    return Math.max(0, Math.min(ptsLength - 1, Math.round((rx / plotW) * (ptsLength - 1))));
  }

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
      // Xiangqi Horse jumps 1 orthogonal step (leg) then 1 diagonal — or crisp L-bend!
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
      ctx.beginPath();
      ctx.moveTo(sx, sy); ctx.lineTo(tx, ty);
      ctx.stroke();

      ctx.strokeStyle = colorSpec;
      ctx.lineWidth = shaftW;
      ctx.beginPath();
      ctx.moveTo(sx, sy); ctx.lineTo(tx, ty);
      ctx.stroke();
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
    clampEval,
    formatEvalText,
    evalToRedPct,
    renderGraphCanvas,
    hitTestGraphPly,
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
