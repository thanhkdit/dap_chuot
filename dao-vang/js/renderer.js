'use strict';

/* =======================================================================
   9. FLAPPY-BOY & BOMBERMAN 2000s CARTOON RENDERER
   ======================================================================= */
function drawJaggedArc(x1, y1, x2, y2, color, width, jitter) {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const segs = Math.max(4, Math.floor(dist / 16));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    ctx.lineTo(
      x1 + (x2 - x1) * t + (Math.random() - 0.5) * jitter,
      y1 + (y2 - y1) * t + (Math.random() - 0.5) * jitter
    );
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawBackground() {
  // 1) Exact Flappy-Boy 2000s Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  skyGrad.addColorStop(0, '#2ea8ff');
  skyGrad.addColorStop(0.65, '#8ee0ff');
  skyGrad.addColorStop(1, '#fff1b8');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, W, GROUND_Y);

  // Fluffy Cartoon Clouds
  for (const c of state.clouds) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(c.s, c.s);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.beginPath();
    ctx.arc(-18, 4, 15, 0, Math.PI * 2);
    ctx.arc(0, -4, 20, 0, Math.PI * 2);
    ctx.arc(20, 4, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Distant Vietnamese Tube Houses (Nhà ống) & Sagging Power Lines!
  ctx.strokeStyle = 'rgba(42, 68, 102, 0.35)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 2; row++) {
    const wy = GROUND_Y - 76 + row * 12;
    ctx.beginPath();
    for (let x = 0; x < W; x += 150) {
      ctx.moveTo(x, wy);
      ctx.quadraticCurveTo(x + 75, wy + 18, x + 150, wy);
    }
    ctx.stroke();
  }
  for (const hs of state.houses) {
    const y = GROUND_Y - hs.h;
    ctx.fillStyle = hs.color;
    ctx.fillRect(hs.x, y, hs.w, hs.h);
    if (hs.slanted) {
      ctx.beginPath();
      ctx.moveTo(hs.x - 3, y);
      ctx.lineTo(hs.x + hs.w * 0.5, y - 12);
      ctx.lineTo(hs.x + hs.w + 3, y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255, 244, 179, 0.55)';
    for (let wy = y + 9; wy < GROUND_Y - 12; wy += 16) {
      ctx.fillRect(hs.x + 6, wy, 6, 8);
      if (hs.w > 46) ctx.fillRect(hs.x + hs.w - 13, wy, 6, 8);
    }
  }

  // Tiny classic Electric Utility Pole silhouette on far left & right for xóm trọ vibe!
  [46, W - 46].forEach(px => {
    ctx.fillStyle = '#94a3b8';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.2;
    ctx.fillRect(px - 7, 26, 14, GROUND_Y - 26);
    ctx.strokeRect(px - 7, 26, 14, GROUND_Y - 26);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(px - 22, 36, 44, 7);
    ctx.strokeRect(px - 22, 36, 44, 7);
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(px - 19, 28, 6, 8);
    ctx.fillRect(px + 13, 28, 6, 8);
  });

  // 2) Vibrant Underground Neighborhood Cross-Section (warm readable comic earth)
  const earthGrad = ctx.createLinearGradient(0, GROUND_Y + 26, 0, H);
  earthGrad.addColorStop(0, '#d9934c');
  earthGrad.addColorStop(0.32, '#c27435');
  earthGrad.addColorStop(0.75, '#925124');
  earthGrad.addColorStop(1, '#693717');
  ctx.fillStyle = earthGrad;
  ctx.fillRect(0, GROUND_Y + 26, W, H - GROUND_Y - 26);

  // Subtle wavy strata bands for 2000s Flash cartoon depth
  ctx.fillStyle = 'rgba(255, 224, 160, 0.14)';
  ctx.beginPath();
  ctx.moveTo(0, 275);
  ctx.quadraticCurveTo(220, 255, 450, 282);
  ctx.quadraticCurveTo(680, 305, W, 270);
  ctx.lineTo(W, 330);
  ctx.quadraticCurveTo(680, 360, 450, 335);
  ctx.quadraticCurveTo(220, 310, 0, 332);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(40, 18, 5, 0.14)';
  ctx.beginPath();
  ctx.moveTo(0, 445);
  ctx.quadraticCurveTo(260, 472, 520, 440);
  ctx.quadraticCurveTo(730, 418, W, 452);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  // Subtle cartoon pebbles in soil
  for (const pb of state.pebbles) {
    ctx.save();
    ctx.translate(pb.x, pb.y);
    ctx.rotate(pb.rot);
    ctx.fillStyle = `rgba(45, 22, 8, ${pb.alpha})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, pb.rx, pb.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3) Exact Flappy-Boy Green Striped Grass + Yellow/Black Caution Curb!
  const grassH = 16;
  ctx.fillStyle = '#3ad63c';
  ctx.fillRect(0, GROUND_Y, W, grassH);
  ctx.fillStyle = '#24b026';
  for (let gx = -24; gx < W + 48; gx += 44) {
    ctx.beginPath();
    ctx.moveTo(gx, GROUND_Y);
    ctx.lineTo(gx + 18, GROUND_Y);
    ctx.lineTo(gx + 7, GROUND_Y + grassH);
    ctx.lineTo(gx - 11, GROUND_Y + grassH);
    ctx.closePath();
    ctx.fill();
  }

  // Caution curb stripe
  const curbY = GROUND_Y + grassH;
  const curbH = 10;
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, curbY, W, curbH);
  ctx.fillStyle = '#1b2234';
  for (let cx = 0; cx < W; cx += 44) {
    ctx.fillRect(cx, curbY, 22, curbH);
  }

  // Crisp dark ground borders
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y); ctx.lineTo(W, GROUND_Y);
  ctx.moveTo(0, curbY + curbH); ctx.lineTo(W, curbY + curbH);
  ctx.stroke();

  // Dark Excavation Pit cutout right under the winch
  ctx.fillStyle = '#3b1f0e';
  ctx.beginPath();
  ctx.roundRect(ANCHOR_X - 42, GROUND_Y + 4, 84, 28, [6, 6, 18, 18]);
  ctx.fill();
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 3;
  ctx.stroke();
}

/* =======================================================================
   10. SPIKY-HAIRED FLAPPY-BOY HERO & HOMEMADE CRANE WINCH!
   ======================================================================= */
function drawHeroAndWinch() {
  const isShocked = state.shockTimer > 0;
  const showXRay = isShocked && (Math.floor(state.elapsed * 28) % 2 === 0);
  const singed = state.singedTimer > 0;

  // --- HOMEMADE YELLOW-BLACK CONSTRUCTION WINCH FRAME ---
  ctx.save();
  ctx.translate(ANCHOR_X, GROUND_Y);
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 3;

  // Wooden plank platform
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.roundRect(-84, -8, 168, 12, 4);
  ctx.fill(); ctx.stroke();

  // Yellow-black caution crane stand legs
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.roundRect(-24, -36, 10, 30, 3);
  ctx.roundRect(14, -36, 10, 30, 3);
  ctx.fill(); ctx.stroke();

  // Spinning steel winch drum
  ctx.save();
  ctx.translate(0, -18);
  ctx.rotate(state.claw.winchRot);
  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-12, 0); ctx.lineTo(12, 0);
  ctx.moveTo(0, -12); ctx.lineTo(0, 12);
  ctx.stroke();
  ctx.restore();

  // --- STACK OF SPARE DÉP TỔ ONG BESIDE HERO (Visual Ammo!) ---
  for (let i = 0; i < Math.min(5, state.sandals); i++) {
    ctx.save();
    ctx.translate(44 + i * 7, -14 - (i % 2) * 3);
    ctx.rotate(0.25);
    drawMiniSandal(0, 0, 0.58);
    ctx.restore();
  }
  ctx.restore();

  // --- FLAPPY-BOY STYLE HERO CHARACTER (Standing left of winch) ---
  const jx = isShocked ? (Math.random() - 0.5) * 10 : 0;
  const jy = isShocked ? (Math.random() - 0.5) * 10 : 0;
  const bob = isShocked ? 0 : Math.sin(state.elapsed * (state.heroMood === 'strain' ? 22 : 5)) * 1.5;

  ctx.save();
  ctx.translate(ANCHOR_X - 44 + jx, GROUND_Y - 26 + bob + jy);

  // Power aura when Trà sữa is active
  if (state.buffs.redbull && !isShocked) {
    ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
    ctx.beginPath();
    ctx.arc(0, -10, 36 + Math.sin(state.elapsed * 12) * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // X-RAY SKELETON FLASH (Signature flappy-boy / bomberman gag!)
  if (showXRay) {
    ctx.fillStyle = '#09152b';
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, -24, 17, 0, Math.PI * 2);
    ctx.roundRect(-16, -9, 32, 30, 8);
    ctx.fill(); ctx.stroke();

    // Glowing skull
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -25, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-5, -16, 10, 5);
    ctx.fillStyle = '#09152b';
    ctx.beginPath();
    ctx.arc(-3.5, -25, 3, 0, Math.PI * 2);
    ctx.arc(3.5, -25, 3, 0, Math.PI * 2);
    ctx.fill();

    // Spine & ribs
    ctx.strokeStyle = '#7df9ff';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -9); ctx.lineTo(0, 16);
    [-4, 2, 8].forEach(ry => { ctx.moveTo(-10, ry); ctx.lineTo(10, ry); });
    ctx.stroke();

    drawJaggedArc(-26, -30, 26, -24, '#fff04d', 2.4, 8);
    drawJaggedArc(-24, 6, 26, 2, '#38e8ff', 2.4, 8);
    ctx.restore();
    return;
  }

  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.8;

  // Blue Shorts + Red Sneakers (Exact flappy-boy outfit!)
  ctx.fillStyle = singed ? '#334155' : '#2563eb';
  ctx.beginPath();
  ctx.roundRect(-13, 6, 26, 11, 4);
  ctx.fill(); ctx.stroke();

  [-7, 7].forEach(lx => {
    ctx.fillStyle = singed ? '#1e293b' : '#ef4444';
    ctx.beginPath();
    ctx.ellipse(lx, 19, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  });

  // Orange T-shirt with bright yellow stripe
  ctx.fillStyle = singed ? '#475569' : '#ff6b2b';
  ctx.beginPath();
  ctx.roundRect(-15, -11, 30, 20, 7);
  ctx.fill(); ctx.stroke();
  if (!singed) {
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-14, -3, 28, 5);
  }

  // Crank Arm reaching to the winch!
  const crankX = 44 + Math.cos(state.claw.winchRot) * 8;
  const crankY = 8 + Math.sin(state.claw.winchRot) * 8;
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 8.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(12, -2); ctx.lineTo(crankX, crankY);
  ctx.stroke();
  ctx.strokeStyle = singed ? '#64748b' : '#ffdbac';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // Cartoon Head
  ctx.fillStyle = singed ? '#64748b' : (state.heroMood === 'strain' ? '#fca5a5' : (state.heroMood === 'gross' ? '#bef264' : '#ffdbac'));
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(0, -25, 16, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Signature Flappy-Boy Hair (Spiky normally, poofy frizzy afro when singed!)
  ctx.fillStyle = '#1e293b';
  if (singed) {
    ctx.beginPath();
    for (let a = Math.PI * 0.82; a <= Math.PI * 2.18; a += 0.36) {
      ctx.arc(Math.cos(a) * 18, -28 + Math.sin(a) * 16, 6.8, 0, Math.PI * 2);
    }
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-15, -28);
    ctx.lineTo(-18, -42);
    ctx.lineTo(-7, -38);
    ctx.lineTo(-2, -49);
    ctx.lineTo(6, -39);
    ctx.lineTo(15, -45);
    ctx.lineTo(16, -31);
    ctx.quadraticCurveTo(0, -37, -15, -28);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  // Expressive Cartoon Eyes & Mouth
  if (state.heroMood === 'strain') {
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-8, -29); ctx.lineTo(-1, -25); ctx.lineTo(-8, -22);
    ctx.moveTo(11, -29); ctx.lineTo(4, -25); ctx.lineTo(11, -22);
    ctx.stroke();
    // Gritted teeth
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-3, -19, 12, 6, 2);
    ctx.fill(); ctx.stroke();
    // Flying sweat drop
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(-20, -30 + Math.sin(state.elapsed * 18) * 3, 4.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (state.heroMood === 'gross') {
    // Disgusted dizzy eyes when pulling poop!
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.4;
    [-2, 8].forEach(ex => {
      ctx.beginPath();
      ctx.moveTo(ex - 3, -29); ctx.lineTo(ex + 3, -23);
      ctx.moveTo(ex + 3, -29); ctx.lineTo(ex - 3, -23);
      ctx.stroke();
    });
    // Wavy disgusted mouth
    ctx.beginPath();
    ctx.moveTo(-2, -16); ctx.quadraticCurveTo(3, -20, 9, -16);
    ctx.stroke();
  } else {
    // Big expressive white flappy-boy cartoon eyes!
    [1, 9.5].forEach(ex => {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1b2234';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(ex, -26, 4.2, 5.2, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1b2234';
      ctx.beginPath();
      ctx.arc(ex + 1.4, -25.5, 2, 0, Math.PI * 2);
      ctx.fill();
    });
    // Cheeky grin
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    if (state.heroMood === 'happy') {
      ctx.arc(5, -18, 5, 0, Math.PI);
    } else {
      ctx.arc(5, -18, 3.2, 0, Math.PI);
    }
    ctx.fill(); ctx.stroke();
  }

  ctx.restore();
}

// Reusable Cartoon Yellow Dép Tông Lào (Iconic Yellow Flip-Flop!)
function drawMiniSandal(x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // 1) Foot-shaped ergonomic rubber sole (wider rounded toe, gently tapered heel)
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
  ctx.fill();
  ctx.stroke();

  // Inner footbed rim at heel
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(0, 10, 6.2, 7.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  // 2) Iconic Y-shaped flip-flop thong strap (quai chữ Y tông Lào màu vàng đậm)
  const drawYStrapPath = () => {
    ctx.beginPath();
    ctx.moveTo(-10.5, 4);
    ctx.quadraticCurveTo(-7.5, -7, 0, -11.5);
    ctx.quadraticCurveTo(7.5, -7, 10.5, 4);
    ctx.moveTo(0, -11.5);
    ctx.lineTo(0, -14.5);
  };

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Bold dark comic outline
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 8.4;
  drawYStrapPath();
  ctx.stroke();

  // Vivid golden-yellow strap body
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 4.4;
  drawYStrapPath();
  ctx.stroke();

  // Bright glossy yellow sheen along strap
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 1.6;
  drawYStrapPath();
  ctx.stroke();

  // Toe-post center button
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, -12, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/* =======================================================================
   11. CLAW, LASER SIGHTLINE & SPINNING DÉP TỔ ONG RENDERER
   ======================================================================= */
function drawClawAndRope() {
  const claw = state.claw;
  const tip = getClawTip();

  // Aim Laser / Guide
  if (claw.mode === 'swing' && state.phase === 'playing') {
    const sightLen = state.buffs.laser ? 440 : (state.stage === 1 ? 115 : 65);
    ctx.save();
    ctx.strokeStyle = state.buffs.laser ? 'rgba(255, 59, 48, 0.9)' : 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = state.buffs.laser ? 3.2 : 2.2;
    ctx.setLineDash([9, 7]);
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(
      ANCHOR_X + Math.sin(claw.angle) * (claw.length + sightLen),
      ANCHOR_Y + Math.cos(claw.angle) * (claw.length + sightLen)
    );
    ctx.stroke();
    ctx.restore();
  }

  // Steel Cable
  ctx.save();
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ANCHOR_X, ANCHOR_Y);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2.6;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(ANCHOR_X, ANCHOR_Y);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  ctx.restore();

  // Spinning Dép Tổ Ong flying down the cable to slap poop/concrete!
  if (state.sandalThrow) {
    const frac = Math.min(1, state.sandalThrow.t / state.sandalThrow.duration);
    const sx = ANCHOR_X - 30 + (tip.x - (ANCHOR_X - 30)) * frac;
    const sy = GROUND_Y - 30 + (tip.y - (GROUND_Y - 30)) * frac;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(state.elapsed * 32);
    drawMiniSandal(0, 0, 1.05);
    ctx.restore();
  }

  // Steel Grabber Claw
  ctx.save();
  ctx.translate(tip.x, tip.y);
  ctx.rotate(-claw.angle);
  const openAng = claw.caught ? 0.24 : 0.62;
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 3;
  ctx.fillStyle = '#facc15';

  [-1, 1].forEach(side => {
    ctx.save();
    ctx.rotate(-side * openAng);
    ctx.beginPath();
    ctx.moveTo(side * 4, 0);
    ctx.quadraticCurveTo(side * 18, 12, side * 8, 25);
    ctx.lineTo(side * 2, 19);
    ctx.quadraticCurveTo(side * 9, 12, side * 1, 4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  });

  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Electrocution arcs racing up the cable during shock!
  if (state.shockTimer > 0 && state.shockSource) {
    drawJaggedArc(state.shockSource.x, state.shockSource.y, ANCHOR_X - 42, GROUND_Y - 32, '#38e8ff', 6, 18);
    drawJaggedArc(state.shockSource.x, state.shockSource.y, ANCHOR_X - 42, GROUND_Y - 32, '#fff04d', 3, 14);
  }
}

/* =======================================================================
   12. HILARIOUS EVERYDAY ITEMS RENDERER
   ======================================================================= */
function drawItem(it) {
  ctx.save();
  const wobble = it.mobile ? Math.sin(state.elapsed * 14 + it.phase) * 2.2 : 0;
  ctx.translate(it.x, it.y + (state.claw.caught === it ? 0 : wobble));
  if (!it.mobile) ctx.rotate(it.rot);

  const r = it.radius;
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 3;

  switch (it.type) {
    case 'piggyBig': {
      // Chubby Pink Cartoon Piggy Bank (Heo Đất Béo Ú!)
      // Little legs
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(-16, 16, 9, 12); ctx.strokeRect(-16, 16, 9, 12);
      ctx.fillRect(8, 16, 9, 12); ctx.strokeRect(8, 16, 9, 12);
      // Ears
      ctx.beginPath();
      ctx.moveTo(-18, -16); ctx.lineTo(-24, -30); ctx.lineTo(-6, -24); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(14, -18); ctx.lineTo(22, -30); ctx.lineTo(4, -24); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Round chubby body
      const pg = ctx.createRadialGradient(-8, -8, 4, 0, 0, r * 1.05);
      pg.addColorStop(0, '#fbcfe8');
      pg.addColorStop(0.65, '#f472b6');
      pg.addColorStop(1, '#db2777');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.02, r * 0.84, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Coin slot on back with sticking gold coin!
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, -r * 0.82, 8.5, Math.PI, 0);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1b2234';
      ctx.fillRect(-9, -r * 0.84, 18, 4);
      // Cute snout
      ctx.fillStyle = '#f9a8d4';
      ctx.beginPath();
      ctx.ellipse(-20, 4, 9.5, 7.5, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#831843';
      ctx.beginPath();
      ctx.arc(-23, 4, 2, 0, Math.PI * 2);
      ctx.arc(-17, 4, 2, 0, Math.PI * 2);
      ctx.fill();
      // Happy cartoon eyes
      ctx.fillStyle = '#1b2234';
      ctx.beginPath();
      ctx.arc(-10, -7, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-11, -8.5, 1.3, 0, Math.PI * 2);
      ctx.fill();
      // "$" printed on tummy
      ctx.fillStyle = '#fef08a';
      ctx.font = '800 18px Coiny, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('500k', 9, 4);
      break;
    }

    case 'cashStack': {
      // Thick Stack of 500k Polymer Banknotes with Red Rubber Band!
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.roundRect(-r * 1.08, -r * 0.52 + 6, r * 2.16, r * 1.08, 6);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.roundRect(-r * 1.08, -r * 0.65, r * 2.16, r * 1.08, 6);
      ctx.fill(); ctx.stroke();
      // Inner crisp note frame
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2;
      ctx.strokeRect(-r * 0.9, -r * 0.5, r * 1.8, r * 0.78);
      // Red rubber band
      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = '#1b2234';
      ctx.lineWidth = 2.4;
      ctx.fillRect(-7, -r * 0.68, 14, r * 1.38);
      ctx.strokeRect(-7, -r * 0.68, 14, r * 1.38);
      // "500" label
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 13px Coiny, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('500k', 0, -3);
      break;
    }

    case 'coin5k': {
      const cg = ctx.createRadialGradient(-4, -4, 2, 0, 0, r);
      cg.addColorStop(0, '#fff799');
      cg.addColorStop(0.55, '#facc15');
      cg.addColorStop(1, '#ca8a04');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#92400e';
      ctx.font = '800 13px Coiny, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('5K', 0, 1);
      break;
    }

    case 'goldRing': {
      // Bling 9999 Gold Ring with Huge Sparkling Diamond!
      ctx.strokeStyle = '#1b2234';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(0, 4, r * 0.7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 5;
      ctx.stroke();
      // Sparkling cyan gem on top
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#1b2234';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.05);
      ctx.lineTo(10, -r * 0.35);
      ctx.lineTo(0, -r * 0.05);
      ctx.lineTo(-10, -r * 0.35);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      drawSparkle(0, -r * 0.95, 7, state.elapsed * 5 + it.phase);
      break;
    }

    case 'watchLux': {
      // Golden Luxury Watch
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(-7, -r * 1.15, 14, r * 2.3);
      ctx.strokeRect(-7, -r * 1.15, 14, r * 2.3);
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.54, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(0, -6);
      ctx.moveTo(0, 0); ctx.lineTo(5, 2);
      ctx.stroke();
      drawSparkle(8, -10, 6.5, state.elapsed * 5.2 + it.phase);
      break;
    }

    case 'mysteryBox': {
      // Shopee-style Cardboard Mystery Parcel "?"
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.roundRect(-r * 0.95, -r * 0.85, r * 1.9, r * 1.7, 6);
      ctx.fill(); ctx.stroke();
      // Packing tape strip
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-r * 0.95, -5, r * 1.9, 10);
      ctx.strokeRect(-r * 0.95, -5, r * 1.9, 10);
      ctx.fillStyle = '#dc2626';
      ctx.font = '800 24px Coiny, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, 2);
      break;
    }

    case 'ratGold': {
      // Cheeky Sewer Rat scurrying with a shiny Gold Ring!
      ctx.scale(it.dir, 1);
      // Tail
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-r * 0.8, 4);
      ctx.quadraticCurveTo(-r * 1.4, -4 + Math.sin(state.elapsed * 16) * 5, -r * 1.5, 6);
      ctx.stroke();
      // Ears
      ctx.fillStyle = '#94a3b8';
      ctx.strokeStyle = '#1b2234';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(5, -13, 7, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Body
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.ellipse(0, 2, r * 0.95, r * 0.62, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Cute pink nose & sneaky eye
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(r * 0.92, 0, 3.8, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1b2234';
      ctx.beginPath();
      ctx.arc(10, -3, 2.8, 0, Math.PI * 2);
      ctx.fill();
      // Gold ring carried on back!
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(-4, -12, 8, 0, Math.PI * 2);
      ctx.stroke();
      drawSparkle(-4, -20, 5.5, state.elapsed * 6);
      break;
    }

    case 'chicken': {
      // Panicking Fat Chicken running horizontally!
      ctx.scale(it.dir, 1);
      // Red comb on head
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(8, -16, 5.5, 0, Math.PI * 2);
      ctx.arc(13, -13, 4.5, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Plump white body
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, 2, r * 0.9, r * 0.72, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Golden beak
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(15, -4); ctx.lineTo(25, 0); ctx.lineTo(15, 4); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Wide cartoon eye
      ctx.fillStyle = '#1b2234';
      ctx.beginPath();
      ctx.arc(10, -4, 3, 0, Math.PI * 2);
      ctx.fill();
      // Little yellow egg on back
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.ellipse(-6, -10, 6.5, 8, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      break;
    }

    case 'poopBig':
    case 'poopMed': {
      // HILARIOUS CARTOON POOP WITH GOOFY EYES, GREEN STINK WAVES & BUZZING FLIES!!
      const s = r / 26;
      ctx.save();
      ctx.scale(s, s);

      // Animated green stink waves rising above poop
      ctx.strokeStyle = '#a3e635';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      [-10, 0, 10].forEach((sx, idx) => {
        const wave = Math.sin(state.elapsed * 6 + idx + it.phase) * 3.5;
        ctx.beginPath();
        ctx.moveTo(sx, -24);
        ctx.quadraticCurveTo(sx + wave, -31, sx - wave, -38);
        ctx.stroke();
      });

      // 3-tier classic cartoon poop swirl
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#1b2234';
      ctx.lineWidth = 3;
      // Bottom tier
      ctx.beginPath();
      ctx.ellipse(0, 12, 24, 11, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Middle tier
      ctx.fillStyle = '#854d0e';
      ctx.beginPath();
      ctx.ellipse(0, 1, 18, 9.5, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Top swirl tip
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.moveTo(-11, -4);
      ctx.quadraticCurveTo(-8, -18, 3, -23);
      ctx.quadraticCurveTo(2, -13, 11, -5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Cheeky cartoon eyes & goofy grin on the poop!
      [-6, 6].forEach(ex => {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex, 2, 4.4, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1b2234';
        ctx.beginPath();
        ctx.arc(ex + 1, 2, 2, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.strokeStyle = '#1b2234';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 10, 5.5, 0, Math.PI);
      ctx.stroke();

      // 2 Tiny buzzing flies orbiting!
      for (let f = 0; f < 2; f++) {
        const fa = state.elapsed * (4.5 + f * 1.4) + it.phase + f * Math.PI;
        const fx = Math.cos(fa) * 26;
        const fy = -12 + Math.sin(fa * 1.7) * 10;
        ctx.fillStyle = '#1b2234';
        ctx.beginPath();
        ctx.arc(fx, fy, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      break;
    }

    case 'concrete': {
      // Chunky Neighborhood Concrete Block with rebar poking out
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(-r * 0.9, r * 0.4);
      ctx.lineTo(-r * 0.72, -r * 0.75);
      ctx.lineTo(r * 0.25, -r * 0.88);
      ctx.lineTo(r * 0.9, -r * 0.25);
      ctx.lineTo(r * 0.78, r * 0.75);
      ctx.lineTo(-r * 0.35, r * 0.82);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Poking rusty rebar rods
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(r * 0.5, -r * 0.5); ctx.lineTo(r * 1.1, -r * 0.95);
      ctx.moveTo(-r * 0.5, -r * 0.55); ctx.lineTo(-r * 1.05, -r * 0.85);
      ctx.stroke();
      break;
    }

    case 'oldSandal': {
      drawMiniSandal(0, 0, 0.88);
      break;
    }

    case 'voltBox': {
      // High-Voltage Exposed Electrical Box (Ổ Điện Cao Áp — exact flappy-boy vibe!)
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.roundRect(-r * 0.92, -r * 0.92, r * 1.84, r * 1.84, 7);
      ctx.fill(); ctx.stroke();

      // Red-black danger stripes
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-r * 0.92, -r * 0.92, r * 1.84, 8);
      ctx.strokeRect(-r * 0.92, -r * 0.92, r * 1.84, 8);

      // Bold lightning icon in center
      ctx.fillStyle = '#1b2234';
      ctx.beginPath();
      ctx.moveTo(3, -10);
      ctx.lineTo(-8, 3);
      ctx.lineTo(0, 3);
      ctx.lineTo(-4, 15);
      ctx.lineTo(9, 0);
      ctx.lineTo(1, 0);
      ctx.closePath();
      ctx.fill();

      // Crackling live cyan spark around the box!
      if (Math.sin(state.elapsed * 18 + it.phase) > 0.25) {
        drawJaggedArc(-r, -r * 0.3, r, -r * 0.5, '#38e8ff', 2.8, 7);
      }
      break;
    }
  }

  ctx.restore();
}

function drawSparkle(x, y, size, phase) {
  const s = size * (0.55 + 0.45 * Math.sin(phase));
  if (s < 1.5) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -s); ctx.lineTo(s * 0.28, -s * 0.28);
  ctx.lineTo(s, 0); ctx.lineTo(s * 0.28, s * 0.28);
  ctx.lineTo(0, s); ctx.lineTo(-s * 0.28, s * 0.28);
  ctx.lineTo(-s, 0); ctx.lineTo(-s * 0.28, -s * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawEffects() {
  // Sooty smoke puffs from hero's electrocuted hair
  for (const sm of state.smoke) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, (sm.life / sm.maxLife) * 0.78);
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Particles
  for (const p of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // Comic Starbursts ("CHÁT!!", "BỐP!!", "TÊ TÁI!")
  for (const sb of state.starbursts) {
    const frac = sb.life / sb.maxLife;
    const sc = 0.75 + (1 - frac) * 0.55;
    ctx.save();
    ctx.globalAlpha = Math.min(1, frac * 1.8);
    ctx.translate(sb.x, sb.y);
    ctx.scale(sc, sc);
    ctx.fillStyle = sb.fill;
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    const spikes = 10;
    for (let i = 0; i < spikes * 2; i++) {
      const rad = i % 2 === 0 ? 44 : 24;
      const a = (i * Math.PI) / spikes;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = sb.textCol;
    ctx.font = '800 18px Coiny, "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sb.text, 0, 2);
    ctx.restore();
  }

  // Borderless Fat Score Popups (soft shadow only, NO strokeText!)
  for (const pp of state.popups) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (pp.life / pp.maxLife) * 1.4);
    ctx.font = `800 ${pp.big ? 27 : 22}px Coiny, "Baloo 2", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(10, 20, 42, 0.58)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = pp.color;
    ctx.fillText(pp.text, pp.x, pp.y);
    ctx.restore();
  }

  // Cyan/yellow shock strobe overlay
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
    ctx.translate(
      (Math.random() - 0.5) * 2 * state.shakeMag,
      (Math.random() - 0.5) * 2 * state.shakeMag
    );
  }

  drawBackground();
  for (const it of state.items) {
    if (it.alive) drawItem(it);
  }
  drawClawAndRope();
  drawHeroAndWinch();
  drawEffects();

  ctx.restore();
}
