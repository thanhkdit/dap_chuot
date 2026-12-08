'use strict';

/* =======================================================================
   9. 2000s CARTOON CANVAS RENDERING
   ======================================================================= */
function render() {
  const w = state.width;
  const h = state.height;
  const playableH = h - GROUND_HEIGHT;

  ctx.save();

  // Screen shake during electrocution
  if (state.shakeTimer > 0) {
    const mag = state.shakePower * (state.shakeTimer / 0.8);
    ctx.translate((Math.random() - 0.5) * 2 * mag, (Math.random() - 0.5) * 2 * mag);
  }

  // 1) Bright 2000s Sky Gradient (blue to warm sunlit horizon)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, playableH);
  skyGrad.addColorStop(0, '#2ea8ff');
  skyGrad.addColorStop(0.65, '#8ee0ff');
  skyGrad.addColorStop(1, '#fff1b8');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, playableH);

  // 2) Fluffy Vector Clouds
  for (let i = 0; i < state.clouds.length; i++) {
    drawCloud(state.clouds[i]);
  }

  // 3) Distant Neighborhood Silhouettes & Sagging Background Power Lines
  drawNeighborhoodParallax(w, playableH);

  // 4) Top High-Voltage Warning Wire
  drawTopPowerWire(w);

  // 5) Electric Utility Poles (Cột điện)
  for (let i = 0; i < state.poles.length; i++) {
    drawElectricPole(state.poles[i], playableH);
  }

  // 6) Scrolling Ground Strip (Grass + Caution Curb + Asphalt)
  drawGround(w, h, playableH);

  // 7) Jump Motion Puffs & Smoke
  drawPuffsAndSmoke();

  // 8) Tied-up Cartoon Character (or X-Ray Skeleton during electrocution!)
  drawCharacter();

  // 9) Animated Lightning Bolts during Electrocution
  if (state.phase === 'shocking') {
    drawElectrocutionArcs();
  }

  // 10) Electric Sparks
  drawSparks();

  // 11) Cyan/Yellow Screen Flash Overlay
  if (state.flashAlpha > 0) {
    ctx.fillStyle = state.flashColor;
    ctx.globalAlpha = state.flashAlpha;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

function drawCloud(c) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.scale(c.scale, c.scale);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.arc(22, -6, 26, 0, Math.PI * 2);
  ctx.arc(46, 0, 20, 0, Math.PI * 2);
  ctx.arc(24, 8, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawNeighborhoodParallax(w, playableH) {
  // Distant sagging power lines across the horizon
  ctx.strokeStyle = 'rgba(42, 68, 102, 0.35)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 2; row++) {
    const baseY = playableH - 125 + row * 14;
    ctx.beginPath();
    for (let x = -120; x < w + 160; x += 140) {
      const sx = x - (state.houseOffset * 0.5) % 140;
      ctx.moveTo(sx, baseY);
      ctx.quadraticCurveTo(sx + 70, baseY + 20, sx + 140, baseY);
    }
    ctx.stroke();
  }

  // Scrolling silhouettes of neighborhood houses
  const totalSpan = state.houses.reduce((acc, hs) => acc + hs.w + 4, 0) || 600;
  const off = state.houseOffset % totalSpan;

  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < state.houses.length; i++) {
      const hs = state.houses[i];
      const x = hs.x - off + pass * totalSpan;
      if (x + hs.w < -10 || x > w + 10) continue;
      const y = playableH - hs.h;

      ctx.fillStyle = hs.color;
      ctx.fillRect(x, y, hs.w, hs.h);

      // Slanted tiled roof silhouette
      if (hs.slanted) {
        ctx.beginPath();
        ctx.moveTo(x - 3, y);
        ctx.lineTo(x + hs.w * 0.5, y - 14);
        ctx.lineTo(x + hs.w + 3, y);
        ctx.closePath();
        ctx.fill();
      }

      // Warm lit windows
      ctx.fillStyle = 'rgba(255, 244, 179, 0.5)';
      for (let wy = y + 10; wy < playableH - 14; wy += 18) {
        ctx.fillRect(x + 7, wy, 7, 9);
        if (hs.w > 46) ctx.fillRect(x + hs.w - 14, wy, 7, 9);
      }
    }
  }
}

function drawTopPowerWire(w) {
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.lineTo(w, 10);
  ctx.stroke();

  // Subtle periodic top spark
  const sx = ((state.time * 190) % (w + 60)) - 30;
  ctx.fillStyle = '#fff04d';
  ctx.beginPath();
  ctx.arc(sx, 10, 3.2, 0, Math.PI * 2);
  ctx.fill();
}

// Draw Vietnamese-style concrete electric utility poles (top & bottom)
function drawElectricPole(p, playableH) {
  drawSinglePoleShaft(p.x, 0, p.w, p.gapTop, true, p.sparkSeed);
  drawSinglePoleShaft(p.x, p.gapBottom, p.w, playableH - p.gapBottom, false, p.sparkSeed + 3);
}

function drawSinglePoleShaft(x, y, w, h, isTop, sparkSeed) {
  if (h <= 0) return;
  const shaftX = x + 12;
  const shaftW = w - 24;

  // Concrete pole shaft with 3D cylindrical shading
  const grad = ctx.createLinearGradient(shaftX, 0, shaftX + shaftW, 0);
  grad.addColorStop(0, '#7e8896');
  grad.addColorStop(0.32, '#cfd6df');
  grad.addColorStop(0.68, '#aeb7c4');
  grad.addColorStop(1, '#5d6673');

  ctx.fillStyle = grad;
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 3;
  ctx.fillRect(shaftX, y, shaftW, h);
  ctx.strokeRect(shaftX, y, shaftW, h);

  // Climbing rungs / concrete bolt recesses along the pole
  ctx.fillStyle = '#475569';
  const stepStart = isTop ? y + 18 : y + 36;
  const stepEnd = isTop ? y + h - 34 : y + h - 14;
  for (let ry = stepStart; ry < stepEnd; ry += 28) {
    ctx.fillRect(shaftX + shaftW * 0.5 - 6, ry, 12, 4);
  }

  // Yellow-and-black high-voltage warning sticker on shaft
  if (h > 85) {
    const sy = isTop ? y + h - 68 : y + 40;
    const sx = shaftX + shaftW * 0.5;
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + 13, sy + 22);
    ctx.lineTo(sx - 13, sy + 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tiny lightning bolt inside warning triangle
    ctx.fillStyle = '#1b2234';
    ctx.beginPath();
    ctx.moveTo(sx + 1, sy + 6);
    ctx.lineTo(sx - 4, sy + 14);
    ctx.lineTo(sx, sy + 14);
    ctx.lineTo(sx - 2, sy + 20);
    ctx.lineTo(sx + 4, sy + 12);
    ctx.lineTo(sx, sy + 12);
    ctx.closePath();
    ctx.fill();
  }

  // Steel Horizontal Cross-Arm (Xà ngang) near the gap edge
  const armY = isTop ? y + h - 22 : y + 10;
  const armH = 12;
  ctx.fillStyle = '#64748b';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.8;
  ctx.fillRect(x, armY, w, armH);
  ctx.strokeRect(x, armY, w, armH);

  // Ceramic Insulators (Sứ cách điện) on both ends of the cross-arm
  const insY = isTop ? armY + armH : armY - 12;
  [x + 7, x + w - 7].forEach((ix) => {
    // Ribbed brown ceramic insulator
    ctx.fillStyle = '#9a3412';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2;
    ctx.fillRect(ix - 5, insY, 10, 12);
    ctx.strokeRect(ix - 5, insY, 10, 12);

    // White porcelain top cap
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(ix - 6, isTop ? insY + 8 : insY, 12, 4);

    // Power wire stub sticking out
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(ix, isTop ? insY + 11 : insY + 1);
    ctx.lineTo(ix + (ix < x + w * 0.5 ? -8 : 8), isTop ? insY + 14 : insY - 2);
    ctx.stroke();
  });

  // Subtle animated electric hum sparks near the pole tip
  const tipY = isTop ? y + h : y;
  const pulse = Math.sin(state.time * 18 + sparkSeed);
  if (pulse > 0.55) {
    ctx.strokeStyle = pulse > 0.8 ? '#fff04d' : '#38e8ff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x + 7, tipY);
    ctx.lineTo(x + w * 0.35, tipY + (isTop ? 6 : -6));
    ctx.lineTo(x + w * 0.65, tipY + (isTop ? -3 : 3));
    ctx.lineTo(x + w - 7, tipY);
    ctx.stroke();
  }
}

function drawGround(w, h, playableH) {
  // Lush 2000s green grass top strip
  const grassH = 18;
  ctx.fillStyle = '#3ad63c';
  ctx.fillRect(0, playableH, w, grassH);

  // Animated diagonal grass stripes
  ctx.fillStyle = '#24b026';
  for (let gx = -48; gx < w + 48; gx += 48) {
    const sx = gx - state.groundOffset;
    ctx.beginPath();
    ctx.moveTo(sx, playableH);
    ctx.lineTo(sx + 20, playableH);
    ctx.lineTo(sx + 8, playableH + grassH);
    ctx.lineTo(sx - 12, playableH + grassH);
    ctx.closePath();
    ctx.fill();
  }

  // Yellow-and-black caution curb stripe
  const curbY = playableH + grassH;
  const curbH = 10;
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, curbY, w, curbH);
  ctx.fillStyle = '#1b2234';
  for (let cx = -48; cx < w + 48; cx += 48) {
    const sx = cx - state.groundOffset;
    ctx.fillRect(sx, curbY, 24, curbH);
  }

  // Street asphalt bottom
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, curbY + curbH, w, h - (curbY + curbH));

  // Crisp dark ground border line
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, playableH);
  ctx.lineTo(w, playableH);
  ctx.stroke();
}

function drawPuffsAndSmoke() {
  // Cartoon white hop puffs
  for (let i = 0; i < state.puffs.length; i++) {
    const p = state.puffs[i];
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Rising sooty gray smoke puffs after electrocution
  for (let i = 0; i < state.smoke.length; i++) {
    const sm = state.smoke[i];
    ctx.save();
    ctx.globalAlpha = Math.max(0, (sm.life / sm.maxLife) * 0.78);
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/* =======================================================================
   10. TIED-UP CARTOON PERSON & X-RAY SKELETON ELECTROCUTION RENDERER
   ======================================================================= */
function drawCharacter() {
  const pl = state.player;
  const isShocking = state.phase === 'shocking';

  // Violent jitter during electrocution
  const jx = isShocking ? (Math.random() - 0.5) * 14 : 0;
  const jy = isShocking ? (Math.random() - 0.5) * 14 : 0;

  // Rapid flicker between character and glowing X-ray skeleton
  const showSkeleton = isShocking && (Math.floor(state.time * 28) % 2 === 0);

  ctx.save();
  ctx.translate(pl.x + jx, pl.y + jy);
  ctx.rotate(isShocking ? (Math.random() - 0.5) * 0.45 : pl.rot);

  if (showSkeleton) {
    drawXRaySkeleton();
  } else {
    drawTiedUpPerson(pl.singed, pl.wiggleTimer > 0);
  }

  ctx.restore();
}

function drawTiedUpPerson(singed, wiggling) {
  const wiggle = wiggling ? Math.sin(state.time * 55) * 2.5 : 0;

  // 1) Kicking / wiggling legs & sneakers
  const legSwing = Math.sin(state.time * (wiggling ? 42 : 14)) * 4;
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.6;

  // Shorts
  ctx.fillStyle = singed ? '#27272a' : '#2563eb';
  ctx.beginPath();
  ctx.roundRect(-12, 8, 24, 11, 5);
  ctx.fill();
  ctx.stroke();

  // Two little legs + cartoon shoes
  [-6, 6].forEach((lx, idx) => {
    const swing = idx === 0 ? legSwing : -legSwing;
    ctx.fillStyle = singed ? '#3f3f46' : '#fed7aa';
    ctx.fillRect(lx - 3, 17, 6, 7 + swing * 0.3);
    ctx.strokeRect(lx - 3, 17, 6, 7 + swing * 0.3);

    ctx.fillStyle = singed ? '#18181b' : '#ef4444';
    ctx.beginPath();
    ctx.ellipse(lx + 2, 25 + swing * 0.3, 6.5, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // 2) Torso wearing colorful cartoon shirt (arms pinned to sides)
  ctx.fillStyle = singed ? '#334155' : '#ff6b2b';
  ctx.beginPath();
  ctx.roundRect(-14, -7 + wiggle * 0.3, 28, 19, 8);
  ctx.fill();
  ctx.stroke();

  // Shirt bright stripe
  if (!singed) {
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-13, 0 + wiggle * 0.3, 26, 4.5);
  }

  // 3) Thick Coiled Brown Rope wrapping torso & arms!
  ctx.strokeStyle = singed ? '#27272a' : '#b45309';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let ry = -3; ry <= 8; ry += 5.2) {
    ctx.beginPath();
    ctx.moveTo(-15, ry + wiggle * 0.3);
    ctx.quadraticCurveTo(0, ry + 3 + wiggle * 0.3, 15, ry - 1 + wiggle * 0.3);
    ctx.stroke();

    // Rope twist highlight
    ctx.strokeStyle = singed ? '#52525b' : '#f59e0b';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Dark cartoon outline for rope
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.strokeStyle = singed ? '#27272a' : '#b45309';
    ctx.lineWidth = 5;
  }

  // Big Cartoon Rope Knot on the back/left side
  ctx.fillStyle = singed ? '#3f3f46' : '#d97706';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(-15, 2, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 4) Cartoon Head
  const headY = -17 + wiggle * 0.4;
  ctx.fillStyle = singed ? '#475569' : '#ffdbac';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(1, headY, 13.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 5) Hair (Spiky/messy normally, poofy frizzy afro when singed!)
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.4;
  if (singed) {
    // Poofy frizzy electrocuted hair
    ctx.beginPath();
    for (let a = Math.PI * 0.85; a <= Math.PI * 2.15; a += 0.38) {
      const hx = 1 + Math.cos(a) * 16;
      const hy = headY - 2 + Math.sin(a) * 15;
      ctx.arc(hx, hy, 6.2, 0, Math.PI * 2);
    }
    ctx.fill();
  } else {
    // Classic 2000s spiky cartoon hair
    ctx.beginPath();
    ctx.moveTo(-12, headY - 3);
    ctx.lineTo(-14, headY - 14);
    ctx.lineTo(-5, headY - 11);
    ctx.lineTo(-2, headY - 20);
    ctx.lineTo(5, headY - 12);
    ctx.lineTo(12, headY - 17);
    ctx.lineTo(13, headY - 6);
    ctx.quadraticCurveTo(1, headY - 11, -12, headY - 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 6) Expressive Cartoon Eyes & Mouth
  if (singed) {
    // Dizzy X eyes when singed
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    [4, 10.5].forEach(ex => {
      ctx.beginPath();
      ctx.moveTo(ex - 2.5, headY - 3); ctx.lineTo(ex + 2.5, headY + 2);
      ctx.moveTo(ex + 2.5, headY - 3); ctx.lineTo(ex - 2.5, headY + 2);
      ctx.stroke();
    });
    // Wavy stunned mouth
    ctx.beginPath();
    ctx.arc(7, headY + 6.5, 3, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Big expressive white cartoon eyes
    [3.5, 10.5].forEach(ex => {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1b2234';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(ex, headY - 1.5, 3.8, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Pupils looking forward
      ctx.fillStyle = '#1b2234';
      ctx.beginPath();
      ctx.arc(ex + 1.3, headY - 1.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    });

    // Surprised "O" mouth when jumping, determined grin otherwise
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    if (wiggling) {
      ctx.ellipse(7, headY + 6.5, 3.2, 4, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(7, headY + 5.5, 3, 0, Math.PI);
    }
    ctx.fill();
    ctx.stroke();
  }
}

// Classic 2000s Cartoon Glowing X-Ray Skeleton Silhouette
function drawXRaySkeleton() {
  // Dark glowing electric-blue silhouette aura
  ctx.fillStyle = '#09152b';
  ctx.strokeStyle = '#38e8ff';
  ctx.lineWidth = 3.5;

  // Silhouette body + head
  ctx.beginPath();
  ctx.arc(1, -17, 15, 0, Math.PI * 2);
  ctx.roundRect(-15, -6, 30, 26, 9);
  ctx.fill();
  ctx.stroke();

  // Glowing white/cyan Skull
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(1, -18, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-3.5, -11, 9, 5);

  // Dark eye sockets
  ctx.fillStyle = '#09152b';
  ctx.beginPath();
  ctx.arc(-2, -18, 2.6, 0, Math.PI * 2);
  ctx.arc(5, -18, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Glowing Spine & Ribcage
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(0, 14);
  // Ribs
  for (let ry = -2; ry <= 8; ry += 4.5) {
    ctx.moveTo(-9, ry);
    ctx.lineTo(9, ry);
  }
  // Pelvis & leg bones
  ctx.moveTo(-7, 15); ctx.lineTo(7, 15);
  ctx.moveTo(-5, 16); ctx.lineTo(-6, 25);
  ctx.moveTo(5, 16);  ctx.lineTo(6, 25);
  ctx.stroke();
}

// Jagged animated yellow & electric-blue lightning bolts arcing from pole to player
function drawElectrocutionArcs() {
  const px = state.player.x;
  const py = state.player.y;
  const ox = state.shockOrigin.x;
  const oy = state.shockOrigin.y;

  // 3 Main jagged bolts from impact point to player
  for (let b = 0; b < 3; b++) {
    drawLightningBolt(ox, oy, px, py, b % 2 === 0 ? '#fff04d' : '#38e8ff', b === 0 ? 4.5 : 2.8);
  }

  // 4 Wild sparks radiating outward around the character
  for (let k = 0; k < 4; k++) {
    const ang = Math.random() * Math.PI * 2;
    const dist = 34 + Math.random() * 34;
    drawLightningBolt(
      px, py,
      px + Math.cos(ang) * dist,
      py + Math.sin(ang) * dist,
      k % 2 === 0 ? '#38e8ff' : '#fff04d',
      2.6
    );
  }
}

function drawLightningBolt(x1, y1, x2, y2, color, width) {
  const segs = 6;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const bx = x1 + (x2 - x1) * t + (Math.random() - 0.5) * 24;
    const by = y1 + (y2 - y1) * t + (Math.random() - 0.5) * 24;
    ctx.lineTo(bx, by);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function drawSparks() {
  for (let i = 0; i < state.sparks.length; i++) {
    const s = state.sparks[i];
    ctx.save();
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
