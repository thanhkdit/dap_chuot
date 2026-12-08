'use strict';

/* =======================================================================
   11. ELECTRIC LIGHTNING BOLT, SPARKS & COMIC POPUPS (CANVAS FX LOOP)
   ======================================================================= */
function spawnElectricBolt(points) {
  state.bolts.push({ points, life: 0.28, maxLife: 0.28 });
}

function spawnSparks(x, y, count) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 70 + Math.random() * 160;
    state.particles.push({
      x, y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      color: i % 2 === 0 ? '#fff04d' : '#38e8ff',
      size: 3 + Math.random() * 3.5,
      life: 0.34,
      maxLife: 0.34
    });
  }
}

function spawnPopup(x, y, text, color) {
  state.popups.push({ x, y, text, color, life: 0.72, maxLife: 0.72 });
}

function drawJaggedLine(x1, y1, x2, y2, color, width) {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const segs = Math.max(2, Math.floor(dist / 22));
  fxCtx.strokeStyle = color;
  fxCtx.lineWidth = width;
  fxCtx.lineCap = 'round';
  fxCtx.lineJoin = 'round';
  fxCtx.beginPath();
  fxCtx.moveTo(x1, y1);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const jx = (Math.random() - 0.5) * 10;
    const jy = (Math.random() - 0.5) * 10;
    fxCtx.lineTo(x1 + (x2 - x1) * t + jx, y1 + (y2 - y1) * t + jy);
  }
  fxCtx.lineTo(x2, y2);
  fxCtx.stroke();
}

let lastTs = 0;
function mainLoop(ts) {
  if (!lastTs) lastTs = ts;
  const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
  lastTs = ts;

  // Update countdown timer while playing
  if (state.phase === 'playing') {
    state.timeLeft -= dt;
    if (state.combo > 0 && performance.now() - state.lastMatchTime > 3500) {
      state.combo = 0;
    }
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      triggerGameOver();
    }
    updateHUD();
  }

  // Render FX overlay canvas
  const rect = boardStage.getBoundingClientRect();
  fxCtx.clearRect(0, 0, rect.width, rect.height);

  // Draw electric bolts
  for (let i = state.bolts.length - 1; i >= 0; i--) {
    const b = state.bolts[i];
    b.life -= dt;
    if (b.life <= 0) { state.bolts.splice(i, 1); continue; }
    fxCtx.save();
    fxCtx.globalAlpha = Math.max(0, b.life / b.maxLife);
    for (let j = 0; j < b.points.length - 1; j++) {
      const p1 = b.points[j], p2 = b.points[j + 1];
      drawJaggedLine(p1.x, p1.y, p2.x, p2.y, '#38e8ff', 7);
      drawJaggedLine(p1.x, p1.y, p2.x, p2.y, '#fff04d', 3.5);
    }
    fxCtx.restore();
  }

  // Draw spark particles
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt;
    if (p.life <= 0) { state.particles.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    fxCtx.save();
    fxCtx.globalAlpha = Math.max(0, p.life / p.maxLife);
    fxCtx.fillStyle = p.color;
    fxCtx.beginPath();
    fxCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    fxCtx.fill();
    fxCtx.restore();
  }

  // Draw borderless fat comic score popups
  for (let i = state.popups.length - 1; i >= 0; i--) {
    const pop = state.popups[i];
    pop.life -= dt;
    if (pop.life <= 0) { state.popups.splice(i, 1); continue; }
    pop.y -= 42 * dt;
    fxCtx.save();
    fxCtx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    fxCtx.font = '800 22px Coiny, "Baloo 2", sans-serif';
    fxCtx.textAlign = 'center';
    fxCtx.textBaseline = 'middle';
    fxCtx.shadowColor = 'rgba(10, 20, 40, 0.45)';
    fxCtx.shadowBlur = 6;
    fxCtx.shadowOffsetY = 3;
    fxCtx.fillStyle = pop.color;
    fxCtx.fillText(pop.text, pop.x, pop.y);
    fxCtx.restore();
  }

  requestAnimationFrame(mainLoop);
}
