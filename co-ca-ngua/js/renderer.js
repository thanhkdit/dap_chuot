'use strict';

/* =======================================================================
   CỜ CÁ NGỰA 15x15 CANVAS RENDERER — STABLES, 52 TRACK, 1..6 LADDERS & FX
   ======================================================================= */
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

  const maxSide = Math.min(w - 10, h - 8);
  const cell = Math.max(16, maxSide / 15.42);
  state.cell = cell;
  state.boardX = (w - cell * 15) * 0.5;
  state.boardY = (h - cell * 15) * 0.5;
}

function gridCenter(r, c) {
  return {
    x: state.boardX + (c + 0.5) * state.cell,
    y: state.boardY + (r + 0.5) * state.cell
  };
}

function spawnLudoFX(r, c, text, color = '#ffe600', textColor = '#dc2626') {
  const pt = gridCenter(r, c);
  state.bursts.push({ x: pt.x, y: pt.y, text, color, textColor, age: 0, dur: 0.85 });
  if (state.bursts.length > 6) state.bursts.shift();

  const palette = ['#fde047', '#ef4444', '#22c55e', '#38bdf8', '#ffffff'];
  for (let i = 0; i < 16; i++) {
    if (state.particles.length >= 90) break;
    const a = (Math.PI * 2 * i) / 16 + Math.random() * 0.28;
    const spd = 70 + Math.random() * 140;
    state.particles.push({
      x: pt.x, y: pt.y,
      vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 35,
      r: 3 + Math.random() * 3.2,
      color: palette[i % palette.length],
      age: 0, dur: 0.45 + Math.random() * 0.25
    });
  }
}

function spawnDiceDust(worldX, worldY, strength = 0.7, isGold = false) {
  const cx = state.boardX + (7.5 + worldX) * state.cell;
  const cy = state.boardY + (7.5 - worldY) * state.cell;
  const count = isGold ? 14 : Math.max(4, Math.round(strength * 8));
  const palette = isGold
    ? ['#fef08a', '#facc15', '#fb923c', '#ffffff']
    : ['#ffffff', '#fef9c3', '#e2e8f0'];

  for (let i = 0; i < count; i++) {
    if (state.particles.length >= 95) break;
    const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const spd = (isGold ? 75 : 36) + Math.random() * (isGold ? 110 : 70 * strength);
    state.particles.push({
      x: cx + (Math.random() - 0.5) * state.cell * 0.35,
      y: cy + (Math.random() - 0.5) * state.cell * 0.35,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - (isGold ? 45 : 22),
      r: (isGold ? 2.8 : 2.1) + Math.random() * 2.2,
      color: palette[i % palette.length],
      age: 0,
      dur: (isGold ? 0.42 : 0.26) + Math.random() * 0.18
    });
  }
}

function drawComicStarburst(ctx, b) {
  const t = b.age / b.dur;
  const pop = t < 0.2 ? (t / 0.2) * 1.15 : (t < 0.35 ? 1.15 - ((t - 0.2) / 0.15) * 0.15 : 1);
  const alpha = t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) : 1;
  const rad = Math.max(26, state.cell * 1.05) * pop;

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
    const r = i % 2 === 0 ? rad : rad * 0.55;
    const a = (i * Math.PI) / spikes - Math.PI * 0.5;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  ctx.font = `800 ${Math.max(10.5, Math.min(15, Math.floor(rad * 0.34)))}px "Coiny", "Baloo 2", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(10, 20, 42, 0.38)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = b.textColor;
  ctx.fillText(b.text, 0, 1);
  ctx.restore();
}

function renderLudoBoard(now, dt) {
  const w = state.viewW;
  const h = state.viewH;
  const dpr = state.dpr;
  const cell = state.cell;
  const bx = state.boardX;
  const by = state.boardY;
  const bSize = cell * 15;
  const ink = '#1b2234';

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // 1. Rich Arcade Backdrop
  const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  if (state.skin === 'royal') {
    bgGrad.addColorStop(0, '#312e81');
    bgGrad.addColorStop(1, '#0f172a');
  } else if (state.skin === 'xomtro') {
    bgGrad.addColorStop(0, '#0284c7');
    bgGrad.addColorStop(1, '#1e3a8a');
  } else {
    bgGrad.addColorStop(0, '#065f46');
    bgGrad.addColorStop(1, '#022c22');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Outer Glossy Board Frame
  const pad = Math.max(6, Math.round(cell * 0.2));
  const fx = bx - pad;
  const fy = by - pad;
  const fSize = bSize + pad * 2;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  traceRoundedRect(ctx, fx + 5, fy + 8, fSize, fSize, 16);
  ctx.fill();

  const frameGrad = ctx.createLinearGradient(fx, fy, fx, fy + fSize);
  frameGrad.addColorStop(0, '#fde047');
  frameGrad.addColorStop(1, '#d97706');
  ctx.fillStyle = frameGrad;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.2;
  traceRoundedRect(ctx, fx, fy, fSize, fSize, 14);
  ctx.fill(); ctx.stroke();

  // Warm cream board base
  ctx.fillStyle = '#fffef4';
  ctx.fillRect(bx, by, bSize, bSize);

  // 3. Draw 4 Corner Stables (6x6 each)
  const pulse = 0.5 + 0.5 * Math.sin(now * 0.009);
  for (let p = 0; p < 4; p++) {
    const pm = PLAYERS_META[p];
    const isActiveSeat = state.activeSeats.includes(p);
    const isCurrentTurn = !state.gameOver && state.turnSeat === p;
    const sx = bx + pm.stableBox.c * cell;
    const sy = by + pm.stableBox.r * cell;
    const sSize = cell * 6;

    // Colored stable box
    const sg = ctx.createLinearGradient(sx, sy, sx, sy + sSize);
    sg.addColorStop(0, pm.color);
    sg.addColorStop(1, pm.dark);
    ctx.fillStyle = isActiveSeat ? sg : '#cbd5e1';
    ctx.fillRect(sx, sy, sSize, sSize);

    // Active turn golden border pulse around stable!
    if (isCurrentTurn) {
      ctx.save();
      ctx.strokeStyle = `rgba(254, 240, 138, ${0.65 + pulse * 0.35})`;
      ctx.lineWidth = Math.max(4, cell * 0.16);
      ctx.strokeRect(sx + 3, sy + 3, sSize - 6, sSize - 6);
      ctx.restore();
    }

    // Creamy inner yard
    const inset = cell * 0.68;
    ctx.fillStyle = isActiveSeat ? '#fffef5' : '#e2e8f0';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    traceRoundedRect(ctx, sx + inset, sy + inset, sSize - inset * 2, sSize - inset * 2, Math.max(8, cell * 0.32));
    ctx.fill(); ctx.stroke();

    // 4 Paddock Circles inside stable
    for (let hIdx = 0; hIdx < 4; hIdx++) {
      const padPos = pm.paddocks[hIdx];
      const pt = gridCenter(padPos[0], padPos[1]);
      ctx.fillStyle = isActiveSeat ? pm.light : '#f1f5f9';
      ctx.strokeStyle = isActiveSeat ? pm.color : '#94a3b8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, cell * 0.62, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }

    // Seat label banner at top edge of stable
    const slotInfo = state.seats[p];
    const lblText = isActiveSeat && slotInfo ? slotInfo.name : `${pm.name} (Trống)`;
    ctx.save();
    ctx.font = `800 ${Math.max(9.5, Math.min(13, Math.floor(cell * 0.3)))}px "Coiny", "Baloo 2", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isActiveSeat ? '#ffffff' : '#475569';
    ctx.shadowColor = 'rgba(10, 20, 42, 0.45)';
    ctx.shadowBlur = 3;
    ctx.fillText(lblText, sx + sSize * 0.5, sy + inset * 0.52);
    ctx.restore();

    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(sx, sy, sSize, sSize);
  }

  // 4. Draw 52 Outer Perimeter Track Cells
  const startArrows = { 0: '▲', 13: '▶', 26: '▼', 39: '◀' };
  const gateArrows  = { 51: '▲', 12: '▶', 25: '▼', 38: '◀' };
  for (let i = 0; i < TRACK_CELLS.length; i++) {
    const [r, c] = TRACK_CELLS[i];
    const x = bx + c * cell;
    const y = by + r * cell;

    // Check if Start square or Gate square
    let fill = (i % 2 === 0) ? '#ffffff' : '#fef3c7';
    let arrow = '';
    let arrowColor = '#64748b';
    for (let p = 0; p < 4; p++) {
      if (PLAYERS_META[p].startIdx === i) {
        fill = PLAYERS_META[p].color;
        arrow = startArrows[i];
        arrowColor = '#ffffff';
      } else if (PLAYERS_META[p].gateIdx === i) {
        fill = PLAYERS_META[p].soft;
        arrow = gateArrows[i];
        arrowColor = PLAYERS_META[p].dark;
      }
    }

    ctx.fillStyle = fill;
    ctx.fillRect(x, y, cell, cell);
    ctx.strokeStyle = 'rgba(27, 34, 52, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(x, y, cell, cell);

    if (arrow) {
      ctx.save();
      ctx.font = `800 ${Math.max(10, Math.floor(cell * 0.42))}px "Baloo 2", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = arrowColor;
      ctx.fillText(arrow, x + cell * 0.5, y + cell * 0.52);
      ctx.restore();
    }
  }

  // 5. Draw 4 Colored 6-Step Finish Ladders (1 -> 6)
  for (let p = 0; p < 4; p++) {
    const pm = PLAYERS_META[p];
    for (let step = 0; step < 6; step++) {
      const [r, c] = pm.ladder[step];
      const x = bx + c * cell;
      const y = by + r * cell;
      ctx.fillStyle = step >= 2 ? pm.color : pm.soft;
      ctx.fillRect(x, y, cell, cell);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x, y, cell, cell);

      // Step number (1..6)
      ctx.save();
      ctx.font = `800 ${Math.max(10, Math.floor(cell * 0.44))}px "Coiny", "Baloo 2", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = step >= 2 ? 'rgba(255, 255, 255, 0.92)' : pm.dark;
      ctx.fillText(String(step + 1), x + cell * 0.5, y + cell * 0.54);
      ctx.restore();
    }
  }

  // 6. Center Crown Trophy Hub at (7, 7) + 4 Corner Deco Cells of Center 3x3
  const hubX = bx + 7 * cell;
  const hubY = by + 7 * cell;
  const cxHub = hubX + cell * 0.5;
  const cyHub = hubY + cell * 0.5;
  // 4 colored triangles converging to center
  const tris = [
    [PLAYERS_META[0].color, hubX, hubY + cell, hubX + cell, hubY + cell], // Bottom (Red)
    [PLAYERS_META[1].color, hubX, hubY, hubX, hubY + cell],               // Left (Green)
    [PLAYERS_META[2].color, hubX, hubY, hubX + cell, hubY],               // Top (Yellow)
    [PLAYERS_META[3].color, hubX + cell, hubY, hubX + cell, hubY + cell]  // Right (Blue)
  ];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = tris[i][0];
    ctx.beginPath();
    ctx.moveTo(cxHub, cyHub);
    ctx.lineTo(tris[i][1], tris[i][2]);
    ctx.lineTo(tris[i][3], tris[i][4]);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(hubX, hubY, cell, cell);

  // Golden center star trophy emblem
  ctx.fillStyle = '#fde047';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cxHub, cyHub, cell * 0.34, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.font = `800 ${Math.max(10, Math.floor(cell * 0.38))}px "Baloo 2", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#b45309';
  ctx.fillText('★', cxHub, cyHub + 0.5);

  // Highlight Destination Preview when hovering a movable horse!
  if (state.hoverMove) {
    const destCoord = LudoEngine.gridCoordOf(state.hoverMove.p, state.hoverMove.h, state.hoverMove.to);
    const dPt = gridCenter(destCoord.r, destCoord.c);
    ctx.save();
    ctx.fillStyle = state.hoverMove.kick ? 'rgba(239, 68, 68, 0.35)' : 'rgba(34, 197, 94, 0.36)';
    ctx.strokeStyle = state.hoverMove.kick ? '#ef4444' : '#16a34a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(dPt.x, dPt.y, cell * (0.44 + pulse * 0.06), 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // 7. Draw All Active Horses (Skip horses currently mid-hop or mid-kick animation!)
  const anim = state.animHop;
  const kickAnim = state.animKick;
  const movableSet = new Set(state.legalMoves.map(m => `${m.p}-${m.h}`));
  const tokenSize = cell * 1.12;

  for (let idxSeat = 0; idxSeat < state.activeSeats.length; idxSeat++) {
    const p = state.activeSeats[idxSeat];
    const seat = state.seats[p];
    const avatarId = seat ? seat.avatarId : null;
    const list = state.horses[p];

    for (let hIdx = 0; hIdx < 4; hIdx++) {
      if (anim && anim.p === p && anim.h === hIdx) continue;
      if (kickAnim && kickAnim.p === p && kickAnim.h === hIdx) continue;

      const hs = list[hIdx];
      const coord = LudoEngine.gridCoordOf(p, hIdx, hs.progress);
      const pt = gridCenter(coord.r, coord.c);
      const isMovable = canHumanSelectHorseNow() && movableSet.has(`${p}-${hIdx}`);
      const bounceY = isMovable ? (-4 - Math.abs(Math.sin(now * 0.008 + hIdx)) * 6) : 0;

      // Glowing selectable halo beneath movable horses!
      if (isMovable) {
        ctx.save();
        ctx.fillStyle = `rgba(250, 204, 21, ${0.42 + pulse * 0.32})`;
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, cell * (0.5 + pulse * 0.08), 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }

      LudoPieces.drawToken(ctx, state.skin, p, avatarId, pt.x, pt.y + bounceY, tokenSize, 1, isMovable ? 1.12 : 1);

      // Tiny gold crown star on horses safely parked in top Finish Ladder slots (Steps 3..6)
      if (hs.progress >= 54) {
        ctx.save();
        ctx.font = `800 ${Math.max(10, Math.floor(cell * 0.36))}px "Baloo 2", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fde047';
        ctx.shadowColor = 'rgba(0,0,0,0.65)';
        ctx.shadowBlur = 3;
        ctx.fillText('★', pt.x + cell * 0.3, pt.y - cell * 0.34);
        ctx.restore();
      }
    }
  }

  // 8. Draw Animated Stepping Horse (Square-by-Square Parabolic Hops!)
  if (anim) {
    const elapsed = (now - anim.start) / anim.stepDur;
    const stepIdx = Math.floor(elapsed);
    if (stepIdx >= anim.path.length - 1) {
      const doneCb = anim.onDone;
      state.animHop = null;
      if (doneCb) doneCb();
    } else {
      if (stepIdx > anim.lastSoundStep) {
        anim.lastSoundStep = stepIdx;
        audio.playHop(stepIdx);
      }
      const frac = elapsed - stepIdx;
      const a = gridCenter(anim.path[stepIdx].r, anim.path[stepIdx].c);
      const b = gridCenter(anim.path[stepIdx + 1].r, anim.path[stepIdx + 1].c);
      const x = a.x + (b.x - a.x) * frac;
      const y = a.y + (b.y - a.y) * frac - Math.sin(frac * Math.PI) * cell * 0.55;
      const sc = 1 + Math.sin(frac * Math.PI) * 0.16;
      const avatarId = state.seats[anim.p] ? state.seats[anim.p].avatarId : null;
      LudoPieces.drawToken(ctx, state.skin, anim.p, avatarId, x, y, tokenSize, 1, sc);
    }
  }

  // 9. Draw Kicked Enemy Horse Flying Back to Stable!
  if (kickAnim) {
    const t = (now - kickAnim.start) / kickAnim.dur;
    if (t >= 1) {
      state.animKick = null;
    } else {
      const a = gridCenter(kickAnim.from.r, kickAnim.from.c);
      const b = gridCenter(kickAnim.to.r, kickAnim.to.c);
      const x = a.x + (b.x - a.x) * t;
      const y = a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * cell * 2.2;
      const avatarId = state.seats[kickAnim.p] ? state.seats[kickAnim.p].avatarId : null;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * Math.PI * 4);
      LudoPieces.drawToken(ctx, state.skin, kickAnim.p, avatarId, 0, 0, tokenSize, 1, 1);
      ctx.restore();
    }
  }

  // Crisp outer perimeter border of 15x15 board
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(bx, by, bSize, bSize);

  // 9.5. Draw Live Interactive Hold-and-Shake Hand OR 3D Physical Dice Roll + Sync Dock Cube
  if (state.handShake) {
    const shake = state.handShake;
    LudoDice3D.updateLiveShakeSession(shake, now, dt, {
      onShakeTick: (idx, pwr) => {
        audio.playDiceShakeTick(idx, pwr);
      },
      onSpark: (wx, wy, pwr) => {
        spawnDiceDust(wx, wy, pwr, true);
      }
    });
    LudoDice3D.renderLiveShakeOnCanvas(ctx, shake, now, dt, bx, by, cell, state.skin);
    LudoDice3D.updateDockCubeFromLiveShake(shake, now);
    updateHandShakeUI(shake);
  } else if (state.diceAnim) {
    const sim = state.diceAnim;
    LudoDice3D.updateDockCubeFromSim(sim, now);
    const alive = LudoDice3D.renderDieOnCanvas(
      ctx,
      sim,
      now,
      dt,
      bx,
      by,
      cell,
      state.skin,
      {
        onShakeTick: (idx) => {
          audio.playDiceShakeTick(idx, sim.power || 0.55);
        },
        onRelease: () => {
          audio.playDiceRelease(sim.power || 0.55);
        },
        onBounce: (bounce) => {
          audio.playDiceBounce(bounce.strength, !!bounce.isSettleTap);
          if (!bounce.isSettleTap && bounce.strength > 0.26) {
            spawnDiceDust(bounce.x, bounce.y, bounce.strength, false);
          }
        },
        onLand: (landedSim) => {
          if (landedSim.onLand) {
            const cb = landedSim.onLand;
            landedSim.onLand = null;
            cb(landedSim);
          }
        }
      }
    );
    if (!alive && state.diceAnim === sim) {
      state.diceAnim = null;
    }
  }

  // 10. Particles & Comic Starbursts
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.age += dt;
    if (p.age >= p.dur) { state.particles.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
    ctx.save();
    ctx.globalAlpha = 1 - p.age / p.dur;
    ctx.fillStyle = p.color;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  for (let i = state.bursts.length - 1; i >= 0; i--) {
    const b = state.bursts[i];
    b.age += dt;
    if (b.age >= b.dur) { state.bursts.splice(i, 1); continue; }
    drawComicStarburst(ctx, b);
  }
}
