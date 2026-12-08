'use strict';

/* =======================================================================
   8. 2000s FLASH CARTOON RENDERER (ELECTRO-FISHER BOAT + 11 CREATURES!)
   ======================================================================= */
function drawJaggedArc(x1, y1, x2, y2, color, width, jitter) {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const segs = Math.max(4, Math.floor(dist / 16));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    ctx.lineTo(x1 + (x2 - x1) * t + (Math.random() - 0.5) * jitter, y1 + (y2 - y1) * t + (Math.random() - 0.5) * jitter);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawYellowFlipFlop(x, y, scale = 1, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  const soleGrad = ctx.createLinearGradient(0, -22, 0, 22);
  soleGrad.addColorStop(0, '#fef08a');
  soleGrad.addColorStop(0.5, '#facc15');
  soleGrad.addColorStop(1, '#eab308');
  ctx.fillStyle = soleGrad;
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.bezierCurveTo(13, -22, 15, -9, 12, 4);
  ctx.bezierCurveTo(10, 15, 9, 22, 0, 22);
  ctx.bezierCurveTo(-9, 22, -10, 15, -11, 4);
  ctx.bezierCurveTo(-14, -9, -12, -22, 0, -22);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  const yPath = () => {
    ctx.beginPath();
    ctx.moveTo(-10.5, 4);
    ctx.quadraticCurveTo(-7.5, -7, 0, -11.5);
    ctx.quadraticCurveTo(7.5, -7, 10.5, 4);
    ctx.moveTo(0, -11.5); ctx.lineTo(0, -14.5);
  };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 8; yPath(); ctx.stroke();
  ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 4; yPath(); ctx.stroke();
  ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.5; yPath(); ctx.stroke();
  ctx.restore();
}

function drawBackground() {
  // 1) Sunny 2000s Sky + Clouds + Neighborhood Tube Houses above the pond!
  const sky = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  sky.addColorStop(0, '#2ea8ff');
  sky.addColorStop(0.65, '#8ee0ff');
  sky.addColorStop(1, '#fef9c3');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, SURFACE_Y);

  for (let i = 0; i < state.clouds.length; i++) {
    const c = state.clouds[i];
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(c.s, c.s);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.beginPath();
    ctx.arc(-16, 4, 13, 0, Math.PI * 2);
    ctx.arc(0, -3, 18, 0, Math.PI * 2);
    ctx.arc(18, 4, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (let i = 0; i < state.houses.length; i++) {
    const hs = state.houses[i];
    const y = SURFACE_Y - hs.h;
    ctx.fillStyle = '#74a9d8';
    ctx.fillRect(hs.x, y, hs.w, hs.h);
    if (hs.slanted) {
      ctx.beginPath();
      ctx.moveTo(hs.x - 2, y); ctx.lineTo(hs.x + hs.w * 0.5, y - 10); ctx.lineTo(hs.x + hs.w + 2, y);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255, 244, 179, 0.5)';
    for (let wy = y + 8; wy < SURFACE_Y - 10; wy += 14) {
      ctx.fillRect(hs.x + 6, wy, 5, 6);
    }
  }

  // 2) Vibrant Pond Water Gradient
  const water = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  water.addColorStop(0, '#22b8cf');
  water.addColorStop(0.28, '#0c8599');
  water.addColorStop(0.76, '#0b5375');
  water.addColorStop(1, '#08334d');
  ctx.fillStyle = water;
  ctx.fillRect(0, SURFACE_Y, W, H - SURFACE_Y);

  // Sunbeams
  for (let i = 0; i < 5; i++) {
    const rx = 110 + i * 175 + Math.sin(state.time * 0.8 + i) * 18;
    ctx.fillStyle = 'rgba(207, 250, 254, 0.11)';
    ctx.beginPath();
    ctx.moveTo(rx - 20, SURFACE_Y);
    ctx.lineTo(rx + 26, SURFACE_Y);
    ctx.lineTo(rx + 72, H);
    ctx.lineTo(rx - 68, H);
    ctx.closePath();
    ctx.fill();
  }

  // Swaying pondweed
  for (let i = 0; i < state.seaweeds.length; i++) {
    const sw = state.seaweeds[i];
    const bend = Math.sin(state.time * 2.2 + sw.phase) * 13;
    ctx.strokeStyle = sw.color;
    ctx.lineWidth = 8.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sw.x, H - 10);
    ctx.quadraticCurveTo(sw.x + bend, H - 10 - sw.h * 0.55, sw.x + bend * 1.25, H - 10 - sw.h);
    ctx.stroke();
  }

  // Golden sandy pond floor
  ctx.fillStyle = '#eab308';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, H - 20);
  ctx.quadraticCurveTo(240, H - 36, 460, H - 18);
  ctx.quadraticCurveTo(700, H - 6, W, H - 24);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Bubbles
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
  ctx.fillStyle = 'rgba(186, 230, 253, 0.16)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < state.bubbles.length; i++) {
    const b = state.bubbles[i];
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}

// Draw Electro-Fisher Boat on Surface + Telegraph Warning + Electrified Mesh Net!
function drawElectroFisherAndNet() {
  const fi = state.fisher;
  const bob = Math.sin(state.time * 3.5) * 2.5;

  // 1) Underwater Electric Net Warning Zone OR Live Electrified Mesh Net!
  if (fi.state === 'warn') {
    const pulse = 0.2 + 0.16 * Math.sin(state.time * 26);
    const left = fi.netX - fi.netW * 0.5;
    ctx.save();
    ctx.fillStyle = `rgba(255, 59, 48, ${pulse})`;
    ctx.fillRect(left, SURFACE_Y, fi.netW, fi.netMaxDepth);
    ctx.strokeStyle = '#fff04d';
    ctx.lineWidth = 3.2;
    ctx.setLineDash([10, 8]);
    ctx.strokeRect(left, SURFACE_Y, fi.netW, fi.netMaxDepth);

    // Bold flashing warning icon + sweep direction arrow in center of danger zone
    const arrow = fi.dragDir > 0 ? '➡️' : '⬅️';
    ctx.fillStyle = '#fff04d';
    ctx.font = '800 20px Coiny, "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(10, 20, 42, 0.6)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
    ctx.fillText(`⚡ LƯỚI QUÉT ${arrow}`, fi.netX, SURFACE_Y + 58);
    ctx.restore();
  } else if (fi.netDepth > 4) {
    const left = fi.netX - fi.netW * 0.5;
    const right = fi.netX + fi.netW * 0.5;
    const bot = SURFACE_Y + fi.netDepth;
    const isLive = fi.state === 'drop' || fi.state === 'active';

    ctx.save();
    // Glowing cyan electric field inside net
    ctx.fillStyle = isLive ? 'rgba(56, 232, 255, 0.24)' : 'rgba(148, 163, 184, 0.18)';
    ctx.beginPath();
    ctx.roundRect(left, SURFACE_Y, fi.netW, fi.netDepth, [0, 0, 24, 24]);
    ctx.fill();

    // Diamond cross-hatch fishing net mesh!
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(left, SURFACE_Y, fi.netW, fi.netDepth, [0, 0, 24, 24]);
    ctx.clip();
    ctx.strokeStyle = isLive ? '#7df9ff' : '#cbd5e1';
    ctx.lineWidth = 2;
    const step = 22;
    for (let d = -fi.netDepth; d < fi.netW + fi.netDepth; d += step) {
      ctx.beginPath();
      ctx.moveTo(left + d, SURFACE_Y);
      ctx.lineTo(left + d - fi.netDepth * 0.6, bot);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(left + d, SURFACE_Y);
      ctx.lineTo(left + d + fi.netDepth * 0.6, bot);
      ctx.stroke();
    }
    ctx.restore();

    // Thick outer net rope frame + sinker weights at bottom
    ctx.strokeStyle = isLive ? '#fff04d' : '#475569';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(left, SURFACE_Y, fi.netW, fi.netDepth, [0, 0, 24, 24]);
    ctx.stroke();

    // Live crackling lightning bolts coursing through the net!
    if (isLive) {
      drawJaggedArc(left + 8, SURFACE_Y + 10, right - 8, bot - 14, '#fff04d', 3.4, 16);
      drawJaggedArc(right - 8, SURFACE_Y + 12, left + 8, bot - 14, '#38e8ff', 2.8, 16);
    }
    ctx.restore();
  }

  // 2) Electro-Fisher Guy in Wooden Boat above water surface!
  ctx.save();
  ctx.translate(fi.x, SURFACE_Y - 8 + bob);
  ctx.scale(fi.facing, 1);
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.6;

  // Battery pack on boat back with yellow lightning sticker!
  ctx.fillStyle = '#334155';
  ctx.beginPath(); ctx.roundRect(-36, -24, 18, 18, 3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.fillRect(-31, -20, 8, 10);

  // Guy Torso (Red-striped shirt)
  ctx.fillStyle = '#dc2626';
  ctx.beginPath(); ctx.roundRect(-12, -32, 24, 22, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(-11, -24, 22, 4.5);

  // Head + Cool Sunglasses + Vietnamese Conical Hat (Nón Lá)!
  ctx.fillStyle = '#ffdbac';
  ctx.beginPath(); ctx.arc(0, -42, 11.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-3, -45, 13, 5.5);
  // Classic Nón Lá!
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.moveTo(-22, -46); ctx.lineTo(0, -64); ctx.lineTo(22, -46);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Outstretched Arm holding Crackling Electric Net Rod!
  const casting = fi.state !== 'patrol';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(10, -26);
  ctx.lineTo(casting ? 32 : 26, casting ? -38 : -20);
  ctx.stroke();
  if (casting) {
    ctx.fillStyle = '#38e8ff';
    ctx.beginPath(); ctx.arc(32, -38, 6 + Math.sin(state.time * 28) * 2, 0, Math.PI * 2); ctx.fill();
  }

  // Wooden Boat Hull
  ctx.fillStyle = '#b45309';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-48, -10); ctx.lineTo(48, -10);
  ctx.quadraticCurveTo(38, 10, 24, 10);
  ctx.lineTo(-24, 10);
  ctx.quadraticCurveTo(-38, 10, -48, -10);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(-50, -13, 100, 6);
  ctx.strokeRect(-50, -13, 100, 6);

  // Animated Rowing Oar (Mái chèo) dipping into water as boat moves!
  const oarAng = Math.sin(state.time * 7.5) * 0.45;
  ctx.save();
  ctx.translate(-6, -12);
  ctx.rotate(oarAng);
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(-14, 24); ctx.stroke();
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();

  // White water wake ripples trailing behind the moving boat!
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-52, 8); ctx.lineTo(-68 - Math.sin(state.time * 12) * 5, 8);
  ctx.moveTo(-56, 13); ctx.lineTo(-76 - Math.cos(state.time * 12) * 5, 13);
  ctx.stroke();
  ctx.restore();

  // 3) Glossy White Surface Wave Foam over boat bottom
  ctx.beginPath();
  for (let x = 0; x <= W; x += 20) {
    const y = SURFACE_Y + Math.sin(x * 0.03 + state.time * 3.2) * 3.5;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = 3.5;
  ctx.stroke();
}

// Draw Hero Fish ("Cá Tóc Dựng Xóm Trọ" with spiky flappy-boy hair & X-ray shock!)
function drawPlayer() {
  const pl = state.player;
  const isShocked = pl.shockTimer > 0;
  if (!isShocked && pl.invuln > 0 && Math.floor(state.time * 18) % 2 === 0) return;

  const r = pl.r;
  const wag = Math.sin(state.time * (pl.dashing ? 26 : 12)) * 6;
  const chompScale = pl.chompTimer > 0 ? 1.16 : 1.0;
  const showXRay = isShocked && Math.floor(state.time * 28) % 2 === 0;

  ctx.save();
  ctx.translate(pl.x + (isShocked ? (Math.random() - 0.5) * 9 : 0), pl.y + (isShocked ? (Math.random() - 0.5) * 9 : 0));
  ctx.scale(pl.facing * chompScale, chompScale);

  if (pl.sandalBoost > 0) {
    ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.48 + Math.sin(state.time * 14) * 3, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }

  if (showXRay) {
    ctx.fillStyle = '#09152b';
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.15, r * 0.82, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, 0); ctx.lineTo(r * 0.65, 0);
    for (let rx = -r * 0.45; rx <= r * 0.35; rx += r * 0.25) {
      ctx.moveTo(rx, -r * 0.48); ctx.lineTo(rx, r * 0.48);
    }
    ctx.stroke();
    ctx.fillStyle = '#38e8ff';
    ctx.beginPath(); ctx.arc(r * 0.55, -r * 0.15, r * 0.18, 0, Math.PI * 2); ctx.fill();
    drawJaggedArc(-r * 1.2, -r * 0.7, r * 1.2, r * 0.7, '#fff04d', 2.4, 8);
    ctx.restore();
    return;
  }

  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = Math.max(2.4, r * 0.09);

  // Tail
  ctx.fillStyle = pl.stinkTimer > 0 ? '#84cc16' : '#f97316';
  ctx.beginPath();
  ctx.moveTo(-r * 0.85, 0);
  ctx.lineTo(-r * 1.55, -r * 0.58 + wag * 0.45);
  ctx.quadraticCurveTo(-r * 1.3, 0, -r * 1.55, r * 0.58 + wag * 0.45);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Body
  const bodyGrad = ctx.createRadialGradient(r * 0.2, -r * 0.25, 2, 0, 0, r * 1.2);
  if (pl.stinkTimer > 0) {
    bodyGrad.addColorStop(0, '#d9f99d');
    bodyGrad.addColorStop(1, '#65a30d');
  } else {
    bodyGrad.addColorStop(0, '#fef08a');
    bodyGrad.addColorStop(0.45, '#ff8c2b');
    bodyGrad.addColorStop(1, '#ea580c');
  }
  ctx.fillStyle = bodyGrad;
  ctx.beginPath(); ctx.ellipse(0, 0, r * 1.08, r * 0.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Yellow Flappy-Boy stripe
  ctx.fillStyle = '#fde047';
  ctx.fillRect(-r * 0.25, -r * 0.68, r * 0.26, r * 1.36);
  ctx.strokeRect(-r * 0.25, -r * 0.68, r * 0.26, r * 1.36);

  // Spiky black hair
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(-r * 0.35, -r * 0.7);
  ctx.lineTo(-r * 0.45, -r * 1.22);
  ctx.lineTo(-r * 0.08, -r * 0.98);
  ctx.lineTo(r * 0.12, -r * 1.32);
  ctx.lineTo(r * 0.36, -r * 0.96);
  ctx.lineTo(r * 0.62, -r * 1.12);
  ctx.lineTo(r * 0.55, -r * 0.65);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Tier 5 Crown
  if (pl.tierIdx >= 4) {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-r * 0.22, -r * 1.15);
    ctx.lineTo(-r * 0.14, -r * 1.52);
    ctx.lineTo(r * 0.05, -r * 1.32);
    ctx.lineTo(r * 0.22, -r * 1.54);
    ctx.lineTo(r * 0.35, -r * 1.12);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  // Big Cartoon Eye
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(r * 0.44, -r * 0.18, r * 0.28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1b2234';
  ctx.beginPath(); ctx.arc(r * 0.52, -r * 0.18, r * 0.13, 0, Math.PI * 2); ctx.fill();

  // Chomping Mouth
  if (pl.chompTimer > 0) {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(r * 0.55, r * 0.15);
    ctx.lineTo(r * 1.08, -r * 0.04);
    ctx.lineTo(r * 1.02, r * 0.44);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else {
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(r * 0.68, r * 0.2, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }

  ctx.restore();
}

// Draw All 11 Hilarious Creature Species (Tôm, Cua, Gà Đeo Phao, Cậu Vàng Lặn, Cá Sấu, Cá Mập...)!
function drawCreature(f) {
  const r = f.r;
  const wag = Math.sin(state.time * 12 + f.phase) * 5;
  const isPred = f.tier > PLAYER_TIERS[state.player.tierIdx].tier;

  ctx.save();
  ctx.translate(f.x, f.y);

  if (f.dangerAlert && f.zappedTimer <= 0) {
    ctx.fillStyle = '#ff3b30';
    ctx.font = '800 22px Coiny, "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, -r - 10);
  }

  ctx.scale(f.facing, 1);
  ctx.strokeStyle = f.zappedTimer > 0 ? '#38e8ff' : '#1b2234';
  ctx.lineWidth = Math.max(2.1, r * 0.08);

  if (f.kind === 'shrimp') {
    // Cute Curved Pink Shrimp (Tôm Sú Đỏ) with long twitchy whiskers!
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(-2, 3, r * 0.95, Math.PI * 1.05, Math.PI * 2.05);
    ctx.quadraticCurveTo(r * 0.4, r * 0.5, -r * 0.95, r * 0.4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Whiskers
    ctx.strokeStyle = '#ffe4e6';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(r * 0.85, -1); ctx.quadraticCurveTo(r * 1.6, -8 + wag * 0.4, r * 1.9, -4);
    ctx.moveTo(r * 0.85, 2); ctx.quadraticCurveTo(r * 1.5, 6 - wag * 0.4, r * 1.85, 4);
    ctx.stroke();
    ctx.fillStyle = '#1b2234';
    ctx.beginPath(); ctx.arc(r * 0.55, -2, 2.2, 0, Math.PI * 2); ctx.fill();
  } else if (f.kind === 'crab') {
    // Snappy Red Crab (Cua Đồng) with waving pincers!
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.4;
    [-8, 0, 8].forEach((lx, idx) => {
      ctx.beginPath();
      ctx.moveTo(lx, 5); ctx.lineTo(lx * 1.4, 13 + (idx % 2 === 0 ? wag * 0.4 : -wag * 0.4));
      ctx.stroke();
    });
    // Two raised claws
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(-r * 0.95, -6 + wag * 0.3, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(r * 0.95, -6 - wag * 0.3, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Shell
    ctx.beginPath(); ctx.ellipse(0, 2, r * 0.96, r * 0.68, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Stalk eyes
    [-5, 5].forEach(ex => {
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex, -8, 3.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1b2234'; ctx.beginPath(); ctx.arc(ex + 0.8, -8, 1.6, 0, Math.PI * 2); ctx.fill();
    });
  } else if (f.kind === 'chicken') {
    // Hilarious Swimming Chicken wearing a Yellow Rubber Floatie (Gà Đeo Phao)!
    // Red comb
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(4, -r * 0.95, 5, 0, Math.PI * 2); ctx.arc(10, -r * 0.85, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Plump white body
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, -1, r * 0.88, r * 0.78, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Yellow inflatable swim floatie ring around waist!
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.ellipse(0, 7, r * 1.12, r * 0.36, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Beak & goofy eye
    ctx.fillStyle = '#f97316';
    ctx.beginPath(); ctx.moveTo(r * 0.7, -5); ctx.lineTo(r * 1.15, -1); ctx.lineTo(r * 0.7, 3); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(8, -7, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1b2234'; ctx.beginPath(); ctx.arc(9.5, -7, 2, 0, Math.PI * 2); ctx.fill();
  } else if (f.kind === 'dog') {
    // Hilarious Golden Dog ("Cậu Vàng") with Blue Diving Goggles & Snorkel!
    // Wagging tail & paddling paws
    ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-r * 0.85, -4); ctx.lineTo(-r * 1.3, -12 + wag * 0.5); ctx.stroke();
    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2.6;
    // Paws
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.ellipse(-10, r * 0.65 + wag * 0.35, 6, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(10, r * 0.65 - wag * 0.35, 6, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Plump golden body & head
    ctx.beginPath(); ctx.ellipse(-3, 4, r * 0.88, r * 0.58, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(r * 0.45, -6, r * 0.52, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Floppy dog ear
    ctx.fillStyle = '#b45309';
    ctx.beginPath(); ctx.ellipse(r * 0.12, -2, 6, 10, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Snorkel tube sticking up!
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(r * 0.62, -2); ctx.lineTo(r * 0.62, -r * 1.15); ctx.lineTo(r * 0.82, -r * 1.15); ctx.stroke();
    // Diving goggles & nose
    ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2.2;
    ctx.fillStyle = '#38e8ff';
    ctx.beginPath(); ctx.roundRect(r * 0.4, -14, 13, 9, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1b2234';
    ctx.beginPath(); ctx.arc(r * 0.96, -5, 3.5, 0, Math.PI * 2); ctx.fill();
  } else if (f.kind === 'croc') {
    // Snappy Green Pond Crocodile (Cá Sấu Ao Làng)!
    ctx.fillStyle = '#16a34a';
    // Spiky tail
    ctx.beginPath();
    ctx.moveTo(-r * 0.7, 0); ctx.lineTo(-r * 1.55, -8 + wag * 0.4); ctx.lineTo(-r * 1.55, 8 + wag * 0.4);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // Long body & snout
    ctx.beginPath(); ctx.ellipse(-2, 2, r * 0.92, r * 0.52, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(r * 0.35, -10, r * 0.72, 22, 7); ctx.fill(); ctx.stroke();
    // White jagged croc teeth!
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(r * 0.48, 8); ctx.lineTo(r * 0.58, 16); ctx.lineTo(r * 0.68, 8);
    ctx.lineTo(r * 0.78, 16); ctx.lineTo(r * 0.88, 8);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // Bulging croc eye
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(r * 0.38, -14, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1b2234';
    ctx.beginPath(); ctx.arc(r * 0.42, -14, 3, 0, Math.PI * 2); ctx.fill();
  } else {
    // Standard Fish Family (Tadpole, Guppy, Goldfish, Catfish, Piranha, Boss Shark)
    ctx.fillStyle = f.fin;
    ctx.beginPath();
    ctx.moveTo(-r * 0.8, 0);
    ctx.lineTo(-r * 1.48, -r * 0.52 + wag * 0.4);
    ctx.lineTo(-r * 1.48, r * 0.52 + wag * 0.4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    if (f.kind !== 'tadpole') {
      ctx.beginPath();
      ctx.moveTo(-r * 0.3, -r * 0.68);
      ctx.lineTo(r * 0.1, -r * 1.14);
      ctx.lineTo(r * 0.42, -r * 0.65);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    ctx.fillStyle = f.body;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.05, r * 0.76, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.fillStyle = f.belly;
    ctx.beginPath(); ctx.ellipse(r * 0.1, r * 0.28, r * 0.65, r * 0.34, 0, 0, Math.PI); ctx.fill();

    if (f.kind === 'catfish') {
      // Long catfish whiskers
      ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(r * 0.85, 4); ctx.quadraticCurveTo(r * 1.3, 12, r * 1.45, 6);
      ctx.moveTo(r * 0.85, 8); ctx.quadraticCurveTo(r * 1.25, 18, r * 1.38, 15);
      ctx.stroke();
    }

    if (f.kind === 'shark') {
      // Giant Boss Shark with Sunglasses & Jagged Teeth
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(r * 0.18, -r * 0.36, r * 0.5, r * 0.24);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(r * 0.24, -r * 0.32, r * 0.18, r * 0.1);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(r * 0.42, r * 0.22); ctx.lineTo(r * 0.54, r * 0.42);
      ctx.lineTo(r * 0.66, r * 0.22); ctx.lineTo(r * 0.78, r * 0.4); ctx.lineTo(r * 0.9, r * 0.2);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(r * 0.45, -r * 0.16, Math.max(3, r * 0.24), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1b2234';
      ctx.beginPath(); ctx.arc(r * 0.52, -r * 0.16, Math.max(1.5, r * 0.11), 0, Math.PI * 2); ctx.fill();
      if (isPred) {
        ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(r * 0.2, -r * 0.46); ctx.lineTo(r * 0.72, -r * 0.28); ctx.stroke();
      }
    }
  }

  // Electric sparks when NPC creature gets zapped by the net!
  if (f.zappedTimer > 0) {
    drawJaggedArc(-r, -r * 0.5, r, r * 0.5, '#fff04d', 2.4, 7);
  }

  ctx.restore();
}

function drawHazardsAndPickups() {
  for (let i = 0; i < state.hazards.length; i++) {
    const hz = state.hazards[i];
    ctx.save();

    if (hz.kind === 'hook') {
      // Fishing line from surface down to shiny metal hook + wiggling pink worm!
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(hz.x, SURFACE_Y); ctx.lineTo(hz.x, hz.y - 10); ctx.stroke();

      ctx.translate(hz.x, hz.y);
      ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 6); ctx.arc(-7, 6, 7, 0, Math.PI); ctx.stroke();
      ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2.6; ctx.stroke();
      // Wiggling pink bait worm
      ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-10, 4); ctx.quadraticCurveTo(-18, 12 + Math.sin(state.time * 12) * 4, -8, 18);
      ctx.stroke();
    } else if (hz.kind === 'puffer') {
      ctx.translate(hz.x, hz.y);
      ctx.scale(hz.facing, 1);
      const r = hz.r;
      ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2.6;
      // Spikes when puffed up!
      if (hz.puffed) {
        ctx.fillStyle = '#fde047';
        for (let a = 0; a < 10; a++) {
          const ang = (a / 10) * Math.PI * 2;
          ctx.save(); ctx.rotate(ang);
          ctx.beginPath(); ctx.moveTo(-4, -r * 0.8); ctx.lineTo(0, -r * 1.32); ctx.lineTo(4, -r * 0.8);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore();
        }
      }
      ctx.fillStyle = hz.puffed ? '#fb923c' : '#fde047';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(r * 0.35, -r * 0.2, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1b2234'; ctx.beginPath(); ctx.arc(r * 0.42, -r * 0.2, 2.2, 0, Math.PI * 2); ctx.fill();
    } else if (hz.kind === 'battery') {
      // Sinking Leaky High-Voltage Car Battery!
      ctx.translate(hz.x, hz.y);
      ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2.8;
      ctx.fillStyle = '#1e293b';
      ctx.beginPath(); ctx.roundRect(-20, -16, 40, 32, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#dc2626'; ctx.fillRect(-14, -22, 8, 6); ctx.strokeRect(-14, -22, 8, 6);
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(6, -22, 8, 6); ctx.strokeRect(6, -22, 8, 6);
      // Yellow lightning icon
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.moveTo(2, -10); ctx.lineTo(-7, 2); ctx.lineTo(0, 2); ctx.lineTo(-3, 12); ctx.lineTo(8, -1); ctx.lineTo(1, -1); ctx.closePath(); ctx.fill();
      if (Math.sin(state.time * 20 + hz.phase) > 0) {
        drawJaggedArc(-22, -18, 22, -18, '#38e8ff', 2.5, 7);
      }
    } else if (hz.kind === 'poop') {
      ctx.translate(hz.x, hz.y);
      ctx.strokeStyle = '#a3e635'; ctx.lineWidth = 2.4;
      [-8, 0, 8].forEach((sx, idx) => {
        const wv = Math.sin(state.time * 6 + idx + hz.phase) * 3;
        ctx.beginPath(); ctx.moveTo(sx, -18); ctx.quadraticCurveTo(sx + wv, -25, sx - wv, -31); ctx.stroke();
      });
      ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2.6;
      ctx.fillStyle = '#78350f';
      ctx.beginPath(); ctx.ellipse(0, 9, 18, 8.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#854d0e';
      ctx.beginPath(); ctx.ellipse(0, 0, 13.5, 7.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#92400e';
      ctx.beginPath(); ctx.moveTo(-8, -3); ctx.quadraticCurveTo(-6, -15, 2, -18); ctx.quadraticCurveTo(2, -10, 8, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
      [-4.5, 4.5].forEach(ex => {
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex, 1, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1b2234'; ctx.beginPath(); ctx.arc(ex + 0.8, 1, 1.4, 0, Math.PI * 2); ctx.fill();
      });
    } else {
      // Crackling Electric Eel
      ctx.translate(hz.x, hz.y);
      ctx.scale(hz.facing, 1);
      ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 15; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-34, Math.sin(state.time * 12 + hz.phase) * 8);
      ctx.quadraticCurveTo(-12, -10, 8, 6);
      ctx.quadraticCurveTo(20, 12, 30, 0);
      ctx.stroke();
      ctx.strokeStyle = '#0ea5e9'; ctx.lineWidth = 10; ctx.stroke();
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(24, -2, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1b2234'; ctx.beginPath(); ctx.arc(25, -2, 2, 0, Math.PI * 2); ctx.fill();
      if (Math.sin(state.time * 22 + hz.phase) > 0) {
        drawJaggedArc(-30, -14, 30, 14, '#38e8ff', 2.4, 8);
      }
    }
    ctx.restore();
  }

  // Pickups
  for (let i = 0; i < state.pickups.length; i++) {
    const pk = state.pickups[i];
    ctx.save();
    ctx.translate(pk.x, pk.y);
    if (pk.kind === 'sandal') {
      ctx.fillStyle = 'rgba(254, 240, 138, 0.38)';
      ctx.beginPath(); ctx.arc(0, 0, 24 + Math.sin(state.time * 8) * 3, 0, Math.PI * 2); ctx.fill();
      drawYellowFlipFlop(0, 0, 0.84, Math.sin(state.time * 5 + pk.phase) * 0.35);
    } else {
      ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2.6;
      ctx.fillStyle = '#fefce8'; ctx.fillRect(-15, -3.5, 13, 7); ctx.strokeRect(-15, -3.5, 13, 7);
      ctx.fillStyle = '#d97706'; ctx.beginPath(); ctx.ellipse(5, 0, 13, 9.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
}

function drawEffects() {
  for (let i = 0; i < state.particles.length; i++) {
    const p = state.particles[i];
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  for (let i = 0; i < state.starbursts.length; i++) {
    const sb = state.starbursts[i];
    const frac = sb.life / sb.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.min(1, frac * 1.9);
    ctx.translate(sb.x, sb.y);
    ctx.scale(0.8 + (1 - frac) * 0.45, 0.8 + (1 - frac) * 0.45);
    ctx.fillStyle = sb.fill;
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let k = 0; k < 20; k++) {
      const rad = k % 2 === 0 ? 52 : 30;
      const a = (k * Math.PI) / 10;
      if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = sb.textCol;
    ctx.font = '800 15.5px Coiny, "Baloo 2", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(sb.text, 0, 2);
    ctx.restore();
  }

  for (let i = 0; i < state.popups.length; i++) {
    const pp = state.popups[i];
    ctx.save();
    ctx.globalAlpha = Math.min(1, (pp.life / pp.maxLife) * 1.4);
    ctx.font = `800 ${pp.big ? 22 : 18}px Coiny, "Baloo 2", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(10, 20, 42, 0.6)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
    ctx.fillStyle = pp.color;
    ctx.fillText(pp.text, pp.x, pp.y);
    ctx.restore();
  }

  if (state.flashAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = state.flashAlpha;
    ctx.fillStyle = state.flashColor;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

function render() {
  ctx.save();
  if (state.shakeTime > 0) {
    ctx.translate((Math.random() - 0.5) * 2 * state.shakeMag, (Math.random() - 0.5) * 2 * state.shakeMag);
  }

  drawBackground();
  drawHazardsAndPickups();
  for (let i = 0; i < state.fishes.length; i++) {
    drawCreature(state.fishes[i]);
  }
  if (state.phase !== 'menu') {
    drawPlayer();
  }
  drawElectroFisherAndNet();
  drawEffects();

  ctx.restore();
}
