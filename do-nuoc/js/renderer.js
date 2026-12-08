'use strict';

/* =======================================================================
   7. CANVAS RENDERING (Crisp Glossy Glass Tubes & Gravity-Level Pour)
   ======================================================================= */
function easeInOutQuad(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function traceTubeInnerPath(context, w, h) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const r = hw;
  const topY = -hh;
  const arcCenterY = hh - r;
  context.beginPath();
  context.moveTo(-hw, topY);
  context.lineTo(-hw, arcCenterY);
  context.arc(0, arcCenterY, r, Math.PI, 0, true);
  context.lineTo(hw, topY);
  context.closePath();
}

function drawTube(cx, cy, angle, layers, opts) {
  const w = state.tubeW;
  const h = state.tubeH;
  const innerW = w - 6;
  const innerH = h - 6;
  const hw = w * 0.5;
  const hh = h * 0.5;
  const liquidMaxH = innerH * 0.88;
  const segH = liquidMaxH / CAPACITY;
  const innerBotY = innerH * 0.5;

  const isSelected = opts && opts.selected;
  const isHovered = opts && opts.hovered;
  const isCursor = opts && opts.cursor;
  const isHintFrom = opts && opts.hintFrom;
  const isHintTo = opts && opts.hintTo;
  const isSolved = opts && opts.solved;
  const corkPop = (opts && opts.corkPop) || 0;
  const waveAmp = (opts && opts.waveAmp) || 0;
  const topOverrideAmt = opts && typeof opts.topFillFloat === 'number' ? opts.topFillFloat : null;
  const tubeNumber = opts && opts.number;

  ctx.save();
  ctx.translate(cx, cy);

  // Selection / Hint / Solved Outer Aura
  if (isSelected || isHintFrom || isHintTo || isCursor) {
    ctx.save();
    ctx.rotate(angle);
    let glowCol = 'rgba(56, 189, 248, 0.45)';
    if (isSelected) glowCol = 'rgba(250, 204, 21, 0.58)';
    if (isHintFrom) glowCol = 'rgba(74, 222, 128, 0.72)';
    if (isHintTo)   glowCol = 'rgba(56, 189, 248, 0.75)';
    ctx.shadowColor = glowCol;
    ctx.shadowBlur = 18;
    traceTubeInnerPath(ctx, w + 4, h + 4);
    ctx.strokeStyle = isSelected ? '#fde047' : (isHintFrom ? '#4ade80' : '#38bdf8');
    ctx.lineWidth = isSelected || isHintFrom || isHintTo ? 3 : 2;
    ctx.stroke();
    ctx.restore();
  }

  ctx.rotate(angle);

  // 1. Dark glass tube interior backdrop
  traceTubeInnerPath(ctx, w, h);
  const bgGrad = ctx.createLinearGradient(-hw, 0, hw, 0);
  bgGrad.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
  bgGrad.addColorStop(0.25, 'rgba(18, 28, 58, 0.72)');
  bgGrad.addColorStop(0.8, 'rgba(10, 16, 38, 0.85)');
  bgGrad.addColorStop(1, 'rgba(255, 255, 255, 0.18)');
  ctx.fillStyle = bgGrad;
  ctx.fill();

  // 2. Clipped Liquid Layers inside Tube
  if (layers.length > 0) {
    ctx.save();
    traceTubeInnerPath(ctx, innerW, innerH);
    ctx.clip();

    // Compute effective float height of each layer (supports smooth draining/filling!)
    const totalUnits = topOverrideAmt !== null ? topOverrideAmt : layers.length;

    // If tilted significantly while pouring, keep surface visually shifted horizontally
    const tiltShift = Math.sin(angle) * innerW * 0.45;
    const wavePhase = state.time * 4.2 + (tubeNumber || 0) * 1.1;
    const dynamicWave = 2.2 + waveAmp * 4.5;

    let accUnits = 0;
    for (let i = 0; i < layers.length; i++) {
      const colorObj = LIQUID_COLORS[layers[i]] || LIQUID_COLORS[0];
      const isTopLayer = (i === layers.length - 1);
      const segUnits = isTopLayer ? Math.max(0, totalUnits - accUnits) : 1;
      if (segUnits <= 0.001) continue;

      const yBot = innerBotY - accUnits * segH + 1.5;
      const yTop = innerBotY - (accUnits + segUnits) * segH;

      // Cylindrical luminous shading across the tube width
      const liqGrad = ctx.createLinearGradient(-innerW * 0.5, 0, innerW * 0.5, 0);
      liqGrad.addColorStop(0, colorObj.dark);
      liqGrad.addColorStop(0.26, colorObj.light);
      liqGrad.addColorStop(0.56, colorObj.base);
      liqGrad.addColorStop(1, colorObj.dark);

      // Back wave shadow on the very top liquid surface (gives 3D meniscus like screenshot!)
      if (isTopLayer) {
        ctx.beginPath();
        ctx.moveTo(-innerW, yBot);
        ctx.lineTo(-innerW, yTop - tiltShift);
        ctx.bezierCurveTo(
          -innerW * 0.25, yTop - dynamicWave * 1.3 - tiltShift * 0.4,
          innerW * 0.25, yTop + dynamicWave * 1.4 + tiltShift * 0.4,
          innerW, yTop + tiltShift
        );
        ctx.lineTo(innerW, yBot);
        ctx.closePath();
        ctx.fillStyle = colorObj.dark;
        ctx.fill();
      }

      // Main liquid body with smooth front wave on top
      ctx.beginPath();
      ctx.moveTo(-innerW, yBot);
      if (isTopLayer) {
        const wOff = Math.sin(wavePhase) * dynamicWave;
        ctx.lineTo(-innerW, yTop + wOff * 0.35 - tiltShift);
        ctx.bezierCurveTo(
          -innerW * 0.22, yTop + dynamicWave + wOff * 0.5 - tiltShift * 0.35,
          innerW * 0.22, yTop - dynamicWave - wOff * 0.5 + tiltShift * 0.35,
          innerW, yTop - wOff * 0.35 + tiltShift
        );
      } else {
        // Subtle slight curve between layers like in the reference image
        ctx.lineTo(-innerW, yTop);
        ctx.quadraticCurveTo(0, yTop + 2.4, innerW, yTop);
      }
      ctx.lineTo(innerW, yBot);
      ctx.closePath();
      ctx.fillStyle = liqGrad;
      ctx.fill();

      // Subtle bright top rim highlight on the top meniscus
      if (isTopLayer) {
        const wOff = Math.sin(wavePhase) * dynamicWave;
        ctx.beginPath();
        ctx.moveTo(-innerW * 0.5, yTop + wOff * 0.25 - tiltShift * 0.5);
        ctx.bezierCurveTo(
          -innerW * 0.18, yTop + dynamicWave + wOff * 0.45,
          innerW * 0.18, yTop - dynamicWave - wOff * 0.45,
          innerW * 0.5, yTop - wOff * 0.25 + tiltShift * 0.5
        );
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // Optional Colorblind / Fun Symbol badge centered in segment
      if (state.showSymbols && segUnits >= 0.55) {
        ctx.save();
        ctx.font = `800 ${Math.max(11, Math.round(innerW * 0.34))}px "Baloo 2", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.fillText(colorObj.symbol, 0, (yTop + yBot) * 0.5 + 1);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
        ctx.fillText(colorObj.symbol, 0, (yTop + yBot) * 0.5);
        ctx.restore();
      }

      accUnits += segUnits;
    }
    ctx.restore();
  }

  // 3. Glass Tube Specular Reflections (Left glossy bar + subtle right edge)
  ctx.save();
  traceTubeInnerPath(ctx, innerW, innerH);
  ctx.clip();
  const reflGrad = ctx.createLinearGradient(-hw + 5, 0, -hw + 14, 0);
  reflGrad.addColorStop(0, 'rgba(255, 255, 255, 0.38)');
  reflGrad.addColorStop(1, 'rgba(255, 255, 255, 0.02)');
  ctx.fillStyle = reflGrad;
  ctx.fillRect(-hw + 5, -hh + 8, Math.max(5, w * 0.17), h - 18);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fillRect(hw - 8, -hh + 10, 3, h - 24);
  ctx.restore();

  // 4. Crisp Glass Tube Outline
  traceTubeInnerPath(ctx, w, h);
  ctx.strokeStyle = isSolved
    ? '#fde047'
    : (isSelected ? '#fff59d' : (isHovered ? '#e0f2fe' : 'rgba(235, 245, 255, 0.88)'));
  ctx.lineWidth = isSolved || isSelected ? 3.2 : 2.5;
  ctx.stroke();

  // 5. Flared Glass Rim Lip at Top (Signature test tube look from screenshot!)
  const lipW = w + 12;
  const lipH = Math.max(7, w * 0.145);
  const lipY = -hh - lipH * 0.35;
  const lipGrad = ctx.createLinearGradient(0, lipY, 0, lipY + lipH);
  lipGrad.addColorStop(0, '#ffffff');
  lipGrad.addColorStop(0.5, '#cbd5e1');
  lipGrad.addColorStop(1, '#94a3b8');

  ctx.beginPath();
  ctx.roundRect(-lipW * 0.5, lipY, lipW, lipH, lipH * 0.5);
  ctx.fillStyle = lipGrad;
  ctx.fill();
  ctx.strokeStyle = isSolved ? '#facc15' : '#1b2234';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Highlight inside lip
  ctx.beginPath();
  ctx.roundRect(-lipW * 0.42, lipY + 1.4, lipW * 0.84, lipH * 0.32, 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.fill();

  // 6. Cute Golden Star Cork Stopper when Tube is Completed!
  if (isSolved && corkPop > 0) {
    const s = Math.min(1, corkPop);
    const bounceY = (1 - s) * -26;
    ctx.save();
    ctx.translate(0, -hh - 6 + bounceY);
    ctx.scale(0.85 + 0.15 * s, 0.85 + 0.15 * s);
    // Cork trapezoid
    ctx.beginPath();
    ctx.moveTo(-w * 0.36, -12);
    ctx.lineTo(w * 0.36, -12);
    ctx.lineTo(w * 0.28, 3);
    ctx.lineTo(-w * 0.28, 3);
    ctx.closePath();
    ctx.fillStyle = '#f59e0b';
    ctx.fill();
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Tiny golden star emblem on cork
    ctx.font = '800 11px "Coiny", "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff9c4';
    ctx.fillText('★', 0, -4.5);
    ctx.restore();
  }

  ctx.restore();

  // Subtle Tube Index Number underneath (helps keyboard players & hints)
  if (tubeNumber && angle === 0) {
    ctx.save();
    ctx.font = '800 11.5px "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = isSelected || isHintFrom || isHintTo
      ? '#fde047'
      : 'rgba(148, 163, 184, 0.72)';
    ctx.fillText(String(tubeNumber), cx, cy + hh + 6);
    ctx.restore();
  }
}

function drawHintArrow() {
  if (!state.hintPair) return;
  const a = state.slots[state.hintPair.from];
  const b = state.slots[state.hintPair.to];
  if (!a || !b) return;

  const pulse = 0.5 + 0.5 * Math.sin(state.time * 7);
  const startX = a.cx;
  const startY = a.cy - state.tubeH * 0.58;
  const endX = b.cx;
  const endY = b.cy - state.tubeH * 0.58;
  const midX = (startX + endX) * 0.5;
  const midY = Math.min(startY, endY) - 34 - pulse * 8;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.quadraticCurveTo(midX, midY, endX, endY);
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.setLineDash([8, 6]);
  ctx.lineDashOffset = -state.time * 40;
  ctx.shadowColor = 'rgba(250, 204, 21, 0.75)';
  ctx.shadowBlur = 10;
  ctx.stroke();

  // Arrowhead at target
  ctx.setLineDash([]);
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.moveTo(endX, endY + 5);
  ctx.lineTo(endX - 8, endY - 8);
  ctx.lineTo(endX + 8, endY - 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function render() {
  const w = state.width;
  const h = state.height;
  ctx.save();
  ctx.scale(state.dpr, state.dpr);

  ctx.clearRect(0, 0, w, h);

  // 1. Twinkling Cosmic Lab Backdrop Stars & Soft Floor Glow
  for (let i = 0; i < state.starsBg.length; i++) {
    const s = state.starsBg[i];
    const alpha = 0.18 + 0.35 * (0.5 + 0.5 * Math.sin(state.time * s.speed + s.phase));
    ctx.fillStyle = `rgba(186, 230, 253, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(s.nx * w, s.ny * h, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle shelf shadows under each tube slot
  for (let i = 0; i < state.slots.length; i++) {
    const sl = state.slots[i];
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(sl.cx, sl.cy + state.tubeH * 0.54, state.tubeW * 0.46, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Draw all non-pouring tubes first
  const activePour = state.pour;
  for (let i = 0; i < state.slots.length; i++) {
    if (activePour && i === activePour.fromIdx) continue;
    const sl = state.slots[i];
    const vis = state.tubeVis[i] || { lift: 0, shake: 0, waveAmp: 0, corkPop: 0 };
    const shakeX = vis.shake > 0 ? Math.sin(vis.shake * 52) * 6.5 * (vis.shake / 0.34) : 0;

    let layersToDraw = state.tubes[i];
    let topFillFloat = null;

    // If this tube is receiving poured liquid right now, animate smooth rising fill
    if (activePour && i === activePour.toIdx && activePour.phase === 'pouring' && !activePour.committed) {
      layersToDraw = state.tubes[i].slice();
      const risingUnits = activePour.pouredFloat;
      const addedSegs = Math.ceil(risingUnits);
      for (let k = 0; k < addedSegs; k++) {
        layersToDraw.push(activePour.colorId);
      }
      topFillFloat = activePour.dstStartCount + risingUnits;
    }

    drawTube(sl.cx + shakeX, sl.cy - vis.lift, 0, layersToDraw, {
      selected: state.selectedIdx === i,
      hovered: state.hoverIdx === i && !activePour,
      cursor: state.cursorIdx === i && !activePour,
      hintFrom: state.hintPair && state.hintPair.from === i,
      hintTo: state.hintPair && state.hintPair.to === i,
      solved: isTubeSolved(state.tubes[i]),
      corkPop: vis.corkPop,
      waveAmp: vis.waveAmp,
      topFillFloat,
      number: i + 1
    });
  }

  // 3. Draw Liquid Pouring Stream & Active Tilted Source Tube on Top
  if (activePour) {
    const p = activePour;
    const dstSlot = state.slots[p.toIdx];
    const srcSlot = state.slots[p.fromIdx];
    const colObj = LIQUID_COLORS[p.colorId] || LIQUID_COLORS[0];

    let drawX = p.srcStartX;
    let drawY = p.srcStartY;
    let drawAngle = 0;
    let srcLayers = state.tubes[p.fromIdx];
    let srcFillFloat = null;

    if (p.phase === 'move') {
      const k = easeInOutQuad(Math.min(1, p.t / p.moveDur));
      drawX = p.srcStartX + (p.pourX - p.srcStartX) * k;
      drawY = p.srcStartY + (p.pourY - p.srcStartY) * k - Math.sin(k * Math.PI) * 26;
      drawAngle = p.dir * 0.25 * k;
    } else if (p.phase === 'pouring') {
      const k = Math.min(1, p.t / p.pourDur);
      drawX = p.pourX;
      drawY = p.pourY;
      // Smooth tilt deeper as liquid drains
      const tiltIn = Math.min(1, k * 5.2);
      const targetTilt = p.dir * (1.06 + k * 0.16);
      drawAngle = p.dir * 0.25 + (targetTilt - p.dir * 0.25) * easeInOutQuad(tiltIn);

      if (!p.committed) {
        const remFloat = Math.max(0, p.srcStartCount - p.pouredFloat);
        const keepCount = Math.ceil(remFloat);
        srcLayers = state.tubes[p.fromIdx].slice(0, keepCount);
        srcFillFloat = remFloat;
      }

      // Draw glowing liquid stream from spout down to target liquid surface!
      const spoutLocalX = p.dir * (state.tubeW * 0.52);
      const spoutLocalY = -state.tubeH * 0.5;
      const cosA = Math.cos(drawAngle);
      const sinA = Math.sin(drawAngle);
      const spoutX = drawX + spoutLocalX * cosA - spoutLocalY * sinA;
      const spoutY = drawY + spoutLocalX * sinA + spoutLocalY * cosA;

      const innerH = state.tubeH - 6;
      const liquidMaxH = innerH * 0.88;
      const dstLevel = (p.dstStartCount + p.pouredFloat) / CAPACITY;
      const targetSurfaceY = dstSlot.cy + innerH * 0.5 - dstLevel * liquidMaxH;

      ctx.save();
      // Outer glow stream
      ctx.beginPath();
      ctx.moveTo(spoutX, spoutY);
      ctx.quadraticCurveTo(dstSlot.cx, spoutY + 12, dstSlot.cx, targetSurfaceY + 4);
      ctx.strokeStyle = colObj.base;
      ctx.lineWidth = Math.max(6.5, state.tubeW * 0.16);
      ctx.lineCap = 'round';
      ctx.shadowColor = colObj.light;
      ctx.shadowBlur = 10;
      ctx.stroke();

      // Inner bright specular core in stream
      ctx.beginPath();
      ctx.moveTo(spoutX, spoutY);
      ctx.quadraticCurveTo(dstSlot.cx, spoutY + 12, dstSlot.cx, targetSurfaceY + 2);
      ctx.strokeStyle = colObj.light;
      ctx.lineWidth = Math.max(2.4, state.tubeW * 0.06);
      ctx.shadowBlur = 0;
      ctx.stroke();
      ctx.restore();
    } else if (p.phase === 'return') {
      const k = easeInOutQuad(Math.min(1, p.t / p.returnDur));
      drawX = p.pourX + (srcSlot.cx - p.pourX) * k;
      drawY = p.pourY + (srcSlot.cy - p.pourY) * k - Math.sin(k * Math.PI) * 18;
      drawAngle = p.dir * 1.18 * (1 - k);
    }

    drawTube(drawX, drawY, drawAngle, srcLayers, {
      selected: false,
      waveAmp: p.phase === 'pouring' ? 1 : 0.25,
      topFillFloat: srcFillFloat
    });
  }

  // 4. Hint Curved Animated Arrow
  drawHintArrow();

  // 5. Rising Bubbles inside Tubes
  for (let i = 0; i < state.bubbles.length; i++) {
    const b = state.bubbles[i];
    const alpha = Math.max(0, 1 - b.life / b.maxLife) * 0.72;
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 6. Splash & Celebration Particles
  for (let i = 0; i < state.particles.length; i++) {
    const pt = state.particles[i];
    const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 7. Comic Popups (Soft shadow only, NO ctx.strokeText per art guide!)
  for (let i = 0; i < state.popups.length; i++) {
    const pop = state.popups[i];
    const prog = pop.life / pop.maxLife;
    const alpha = prog < 0.7 ? 1 : Math.max(0, 1 - (prog - 0.7) / 0.3);
    const scale = prog < 0.18 ? (0.65 + (prog / 0.18) * 0.45) : 1.05;
    ctx.save();
    ctx.translate(pop.x, pop.y - prog * 34);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;
    ctx.font = '800 18px "Coiny", "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(10, 20, 42, 0.65)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, 0, 0);
    ctx.restore();
  }

  ctx.restore();
}
