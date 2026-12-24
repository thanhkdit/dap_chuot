'use strict';

/* =======================================================================
   CỜ VÂY CANVAS 2D RENDERER — KAYA GOBAN, HOSHI, KO, ATARI & TERRITORY MAP
   ======================================================================= */
const GO_COL_LETTERS = 'ABCDEFGHJKLMNOPQRST'; // Standard Go skips 'I'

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

  const N = state.boardSize;
  const maxSide = Math.min(w - 10, h - 8);
  // Exact float cell sizing so 19x19, 13x13, and 9x9 maximize vertical & horizontal height!
  const cell = Math.max(13, maxSide / (N + 0.68));
  state.cell = cell;
  const gridSpan = cell * (N - 1);
  state.boardX = (w - gridSpan) * 0.5;
  state.boardY = (h - gridSpan) * 0.5;
}

function gridToScreen(r, c) {
  return {
    x: state.boardX + c * state.cell,
    y: state.boardY + r * state.cell
  };
}

function screenToGrid(sx, sy) {
  const N = state.boardSize;
  const c = Math.round((sx - state.boardX) / state.cell);
  const r = Math.round((sy - state.boardY) / state.cell);
  if (r < 0 || r >= N || c < 0 || c >= N) return null;
  const pt = gridToScreen(r, c);
  if (Math.hypot(sx - pt.x, sy - pt.y) > state.cell * 0.52) return null;
  return { r, c };
}

function spawnGoFX(r, c, text, color = '#ffe600', textColor = '#dc2626') {
  const pt = gridToScreen(r, c);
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

  const palette = ['#fde047', '#38bdf8', '#f43f5e', '#4ade80', '#ffffff'];
  for (let i = 0; i < 14; i++) {
    if (state.particles.length >= 90) break;
    const a = (Math.PI * 2 * i) / 14 + Math.random() * 0.3;
    const spd = 65 + Math.random() * 130;
    state.particles.push({
      x: pt.x,
      y: pt.y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      r: 2.8 + Math.random() * 3.2,
      color: palette[i % palette.length],
      age: 0,
      dur: 0.4 + Math.random() * 0.24
    });
  }
}

function spawnStonePopParticles(indices, capturedColor) {
  const N = state.boardSize;
  const baseColor = capturedColor === GoEngine.BLACK ? '#38bdf8' : '#fde047';
  const maxSpawn = Math.min(indices.length, 10);
  for (let k = 0; k < maxSpawn; k++) {
    const pos = indices[k];
    const pt = gridToScreen((pos / N) | 0, pos % N);
    for (let i = 0; i < 5; i++) {
      if (state.particles.length >= 90) return;
      const a = Math.random() * Math.PI * 2;
      const spd = 55 + Math.random() * 95;
      state.particles.push({
        x: pt.x,
        y: pt.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        r: 2.5 + Math.random() * 2.5,
        color: i % 2 === 0 ? baseColor : '#ffffff',
        age: 0,
        dur: 0.38 + Math.random() * 0.22
      });
    }
  }
}

function drawComicStarburst(ctx, b) {
  const t = b.age / b.dur;
  const pop = t < 0.2 ? (t / 0.2) * 1.15 : (t < 0.35 ? 1.15 - ((t - 0.2) / 0.15) * 0.15 : 1);
  const alpha = t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) : 1;
  const rad = Math.max(24, Math.min(40, state.cell * 0.85)) * pop;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(b.x, b.y - t * 22);
  ctx.fillStyle = b.color;
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  const spikes = 12;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? rad : rad * 0.55;
    const a = (i * Math.PI) / spikes - Math.PI * 0.5;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.font = `800 ${Math.max(10.5, Math.min(14, Math.floor(rad * 0.36)))}px "Coiny", "Baloo 2", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(10, 20, 42, 0.38)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = b.textColor;
  ctx.fillText(b.text, 0, 1);
  ctx.restore();
}

function renderGoBoard(now, dt) {
  const w = state.viewW;
  const h = state.viewH;
  const dpr = state.dpr;
  const N = state.boardSize;
  const cell = state.cell;
  const bx = state.boardX;
  const by = state.boardY;
  const span = cell * (N - 1);
  const theme = BOARD_THEMES[state.skin] || BOARD_THEMES.gem;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // 1. Atmospheric Tabletop Backdrop
  const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  bgGrad.addColorStop(0, theme.bgTop);
  bgGrad.addColorStop(1, theme.bgBot);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Chunky Outer Framed Goban Rim (sleek margin maximizes playable grid!)
  const woodPad = Math.max(11, Math.round(cell * 0.66));
  const rimPad = Math.max(5, Math.round(cell * 0.16));
  const fx = bx - woodPad - rimPad;
  const fy = by - woodPad - rimPad;
  const fSize = span + (woodPad + rimPad) * 2;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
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

  // 3. Kaya Wood Playing Surface with subtle grain sheen
  const wx = bx - woodPad;
  const wy = by - woodPad;
  const wSize = span + woodPad * 2;
  const woodGrad = ctx.createLinearGradient(wx, wy, wx + wSize, wy + wSize);
  woodGrad.addColorStop(0, theme.woodTop);
  woodGrad.addColorStop(0.5, theme.woodMid);
  woodGrad.addColorStop(1, theme.woodBot);
  ctx.fillStyle = woodGrad;
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.6;
  traceRoundedRect(ctx, wx, wy, wSize, wSize, 10);
  ctx.fill();
  ctx.stroke();

  // Subtle woodgrain stripes
  ctx.save();
  traceRoundedRect(ctx, wx + 2, wy + 2, wSize - 4, wSize - 4, 8);
  ctx.clip();
  ctx.fillStyle = 'rgba(120, 53, 15, 0.045)';
  for (let gx = wx; gx < wx + wSize; gx += 18) {
    ctx.fillRect(gx, wy, 7, wSize);
  }
  ctx.restore();

  // 4. Grid Lines
  ctx.strokeStyle = theme.gridLine;
  ctx.lineWidth = Math.max(1.1, Math.min(2.1, cell * 0.04));
  ctx.beginPath();
  for (let i = 0; i < N; i++) {
    const pos = i * cell;
    ctx.moveTo(bx, by + pos);
    ctx.lineTo(bx + span, by + pos);
    ctx.moveTo(bx + pos, by);
    ctx.lineTo(bx + pos, by + span);
  }
  ctx.stroke();

  // Crisp outer perimeter grid border
  ctx.lineWidth = Math.max(1.8, Math.min(2.8, cell * 0.055));
  ctx.strokeRect(bx, by, span, span);

  // 5. Star Points (Hoshi)
  const boardCfg = getBoardConfig(N);
  const starR = Math.max(2.6, Math.min(5.2, cell * 0.11));
  ctx.fillStyle = theme.starDot;
  for (let i = 0; i < boardCfg.stars.length; i++) {
    const [sr, sc] = boardCfg.stars[i];
    const pt = gridToScreen(sr, sc);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, starR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle edge coordinate labels (crisp even on 19x19!)
  if (cell >= 15) {
    const coordSize = Math.max(7.5, Math.min(11.5, Math.floor(cell * 0.31)));
    ctx.font = `800 ${coordSize}px "Baloo 2", sans-serif`;
    ctx.fillStyle = 'rgba(69, 26, 3, 0.72)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const topY = by - woodPad * 0.58;
    const leftX = bx - woodPad * 0.58;
    for (let i = 0; i < N; i++) {
      ctx.fillText(GO_COL_LETTERS[i], bx + i * cell, topY);
      ctx.fillText(String(N - i), leftX, by + i * cell);
    }
  }

  // 6. Ko-Locked Point Indicator (Glowing Amber Forbidden Square)
  if (state.koIndex >= 0 && !state.gameOver) {
    const kr = (state.koIndex / N) | 0;
    const kc = state.koIndex % N;
    const kPt = gridToScreen(kr, kc);
    const sqR = Math.max(6, cell * 0.26);
    ctx.save();
    ctx.strokeStyle = '#dc2626';
    ctx.fillStyle = 'rgba(254, 226, 226, 0.72)';
    ctx.lineWidth = 2.4;
    ctx.fillRect(kPt.x - sqR, kPt.y - sqR, sqR * 2, sqR * 2);
    ctx.strokeRect(kPt.x - sqR, kPt.y - sqR, sqR * 2, sqR * 2);
    ctx.restore();
  }

  // 7. Territory Visual Map (On toggle `showTerritory` OR when Game Over!)
  if ((state.showTerritory || state.gameOver) && state.territoryMap) {
    const tMap = state.territoryMap;
    const markR = Math.max(4, cell * 0.24);
    for (let i = 0; i < N * N; i++) {
      const tv = tMap[i];
      if (!tv) continue;
      const pt = gridToScreen((i / N) | 0, i % N);
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(Math.PI * 0.25);
      if (tv === GoEngine.BLACK) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.76)';
        ctx.strokeStyle = '#38bdf8';
      } else {
        ctx.fillStyle = 'rgba(255, 254, 242, 0.88)';
        ctx.strokeStyle = '#d97706';
      }
      ctx.lineWidth = 1.8;
      ctx.fillRect(-markR, -markR, markR * 2, markR * 2);
      ctx.strokeRect(-markR, -markR, markR * 2, markR * 2);
      ctx.restore();
    }
  }

  // 8. Ghost Hover Stone Preview
  if (state.hoverCell && canLocalMoveNow()) {
    const { r, c } = state.hoverCell;
    const pos = r * N + c;
    if (state.board[pos] === GoEngine.EMPTY && pos !== state.koIndex) {
      const pt = gridToScreen(r, c);
      const previewSide = state.mode === 'p2p' ? state.myRole : state.turn;
      GoPieces.drawStone(ctx, state.skin, previewSide === 'B', pt.x, pt.y, cell * 0.45, 0.42, 1);
    }
  }

  // 9. Draw All Placed Stones (Blazing-fast HiDPI sprite blits!)
  const stoneR = cell * 0.47;
  const popElapsed = now - state.lastMoveTime;
  const atariMap = state.atariMap;
  const pulse = 0.5 + 0.5 * Math.sin(now * 0.011);

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const pos = r * N + c;
      const v = state.board[pos];
      if (v === GoEngine.EMPTY) continue;
      const pt = gridToScreen(r, c);

      let sc = 1;
      if (state.lastMove && state.lastMove.r === r && state.lastMove.c === c && popElapsed < 170) {
        const t = popElapsed / 170;
        sc = 0.65 + 0.35 * Math.sin(t * Math.PI * 0.72) / Math.sin(Math.PI * 0.72);
      }

      // Atari 1-liberty subtle pulsing danger halo behind stone!
      if (!state.gameOver && atariMap && atariMap[pos]) {
        ctx.save();
        ctx.strokeStyle = `rgba(239, 68, 68, ${0.55 + pulse * 0.4})`;
        ctx.lineWidth = Math.max(2.2, cell * 0.075);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, stoneR * (1.06 + pulse * 0.05), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      GoPieces.drawStone(ctx, state.skin, v === GoEngine.BLACK, pt.x, pt.y, stoneR, 1, sc);
    }
  }

  // 10. Glowing Last-Move Marker Ring
  if (state.lastMove && !state.lastMove.pass) {
    const pt = gridToScreen(state.lastMove.r, state.lastMove.c);
    const isB = state.lastMove.side === 'B';
    ctx.save();
    ctx.strokeStyle = isB ? '#38bdf8' : '#dc2626';
    ctx.lineWidth = Math.max(2.2, cell * 0.068);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, Math.max(4.5, cell * 0.19), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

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
    p.vy += 240 * dt;
    ctx.save();
    ctx.globalAlpha = 1 - p.age / p.dur;
    ctx.fillStyle = p.color;
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 1.2;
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
