'use strict';

/* =======================================================================
   VUA NHẢY XÓM TRỌ — RICH 2000s FLASH CARTOON RENDERER
   Strictly NO ctx.strokeText! Crisp vector art, real-world Vietnamese props,
   animated critters, live windsocks, and ultra-expressive hero animations.
   ======================================================================= */
function roundRectPath(c, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  c.beginPath();
  c.moveTo(x + rr, y);
  c.arcTo(x + w, y, x + w, y + h, rr);
  c.arcTo(x + w, y + h, x, y + h, rr);
  c.arcTo(x, y + h, x, y, rr);
  c.arcTo(x, y, x + w, y, rr);
  c.closePath();
}

function drawSoftText(text, x, y, font, fill, align) {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(10, 20, 42, 0.58)';
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 2.5;
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawMiniStar(c, x, y, r, col) {
  c.save();
  c.translate(x, y);
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (Math.PI * i) / 5 - Math.PI * 0.5;
    if (i === 0) c.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  c.closePath();
  c.fillStyle = col;
  c.fill();
  c.lineWidth = 1.7;
  c.strokeStyle = '#1b2234';
  c.stroke();
  c.restore();
}

/* =======================================================================
   1. SKY, PARALLAX ARCHITECTURE, GROUND LANDMARKS & CRITTERS
   ======================================================================= */
function drawBackground(stage) {
  const progress = Math.max(0, Math.min(1, -game.cameraY / Math.max(1, stage.heightPx)));
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);

  if (stage.theme === 'morning') {
    grad.addColorStop(0, '#1e96f2');
    grad.addColorStop(0.58, '#80dbff');
    grad.addColorStop(1, '#fff3bf');
  } else if (stage.theme === 'sunset') {
    grad.addColorStop(0, '#3b1578');
    grad.addColorStop(0.42, '#db2777');
    grad.addColorStop(0.76, '#fb923c');
    grad.addColorStop(1, '#fde68a');
  } else if (stage.theme === 'rain') {
    grad.addColorStop(0, '#1b3556');
    grad.addColorStop(0.55, '#3b749e');
    grad.addColorStop(1, '#9bd0e8');
  } else if (stage.theme === 'storm') {
    grad.addColorStop(0, '#050b20');
    grad.addColorStop(0.52, '#102850');
    grad.addColorStop(1, '#1e4270');
  } else {
    if (progress < 0.34) {
      grad.addColorStop(0, '#080c24');
      grad.addColorStop(0.6, '#1e1b4b');
      grad.addColorStop(1, '#3730a3');
    } else if (progress < 0.70) {
      grad.addColorStop(0, '#0c162c');
      grad.addColorStop(0.45, '#115e59');
      grad.addColorStop(1, '#6d28d9');
    } else {
      grad.addColorStop(0, '#1d4ed8');
      grad.addColorStop(0.5, '#f59e0b');
      grad.addColorStop(1, '#fef08a');
    }
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD_W, VIEW_H);

  // Storm lightning flash illumination
  if (stage.theme === 'storm' && game.lightningFlash > 0.02) {
    ctx.fillStyle = `rgba(224, 242, 254, ${(game.lightningFlash * 0.36).toFixed(2)})`;
    ctx.fillRect(0, 0, WORLD_W, VIEW_H);
    if (game.lightningFlash > 0.42) {
      ctx.save();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(470, 0); ctx.lineTo(448, 62); ctx.lineTo(466, 70); ctx.lineTo(432, 155);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Twinkling stars
  if (stage.theme === 'storm' || (stage.theme === 'heaven' && progress < 0.82)) {
    const starAlpha = stage.theme === 'heaven' ? Math.max(0, 1 - progress * 1.15) : 0.8;
    for (let i = 0; i < game.bgStars.length; i++) {
      const st = game.bgStars[i];
      const tw = 0.4 + 0.6 * Math.sin(game.worldTime * 3.2 + st.tw);
      ctx.fillStyle = `rgba(255, 250, 220, ${(tw * starAlpha).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Aurora Borealis + Rainbow in Stage 5!
  if (stage.theme === 'heaven' && progress > 0.22 && progress < 0.78) {
    const aAlpha = Math.sin(((progress - 0.22) / 0.56) * Math.PI) * 0.32;
    ctx.save();
    ctx.globalAlpha = Math.max(0, aAlpha);
    for (let b = 0; b < 3; b++) {
      const ay = 90 + b * 60;
      ctx.beginPath();
      ctx.moveTo(0, ay);
      for (let x = 0; x <= WORLD_W; x += 36) {
        ctx.lineTo(x, ay + Math.sin(x * 0.012 + game.worldTime * 1.4 + b) * 26);
      }
      ctx.lineWidth = 28;
      ctx.strokeStyle = b === 1 ? '#38bdf8' : (b === 2 ? '#e879f9' : '#4ade80');
      ctx.stroke();
    }
    ctx.restore();
  }
  if (stage.theme === 'heaven' && progress > 0.68) {
    const rAlpha = Math.min(0.45, (progress - 0.68) * 1.8);
    const rCols = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#a855f7'];
    ctx.save();
    ctx.globalAlpha = rAlpha;
    for (let i = 0; i < rCols.length; i++) {
      ctx.strokeStyle = rCols[i];
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(WORLD_W * 0.5, VIEW_H + 60, 290 - i * 7, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Sun / Sunset / Crescent Moon
  if (stage.theme === 'morning') {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 250, 175, 0.32)';
    ctx.beginPath(); ctx.arc(520, 74, 54, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff59d';
    ctx.beginPath(); ctx.arc(520, 74, 32, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } else if (stage.theme === 'sunset') {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 200, 100, 0.25)';
    ctx.beginPath(); ctx.arc(320, 155, 72, 0, Math.PI * 2); ctx.fill();
    const sg = ctx.createLinearGradient(320, 105, 320, 205);
    sg.addColorStop(0, '#fef08a'); sg.addColorStop(1, '#f97316');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(320, 155, 48, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } else if (stage.theme === 'storm') {
    ctx.save();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath(); ctx.arc(515, 72, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#091533';
    ctx.beginPath(); ctx.arc(526, 65, 22, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Distant multi-story city / neighborhood parallax silhouettes!
  drawParallaxSkyline(stage);

  // Parallax Fluffy Clouds
  ctx.save();
  for (let i = 0; i < game.bgClouds.length; i++) {
    const c = game.bgClouds[i];
    const cy = c.y - game.cameraY * 0.55;
    if (cy < -70 || cy > VIEW_H + 70) continue;
    ctx.fillStyle = stage.theme === 'storm'
      ? 'rgba(148, 163, 184, 0.22)'
      : stage.theme === 'sunset'
        ? 'rgba(255, 224, 178, 0.62)'
        : 'rgba(255, 255, 255, 0.78)';
    const r = 18 * c.s;
    ctx.beginPath();
    ctx.arc(c.x, cy, r, 0, Math.PI * 2);
    ctx.arc(c.x + r * 0.9, cy - r * 0.3, r * 1.15, 0, Math.PI * 2);
    ctx.arc(c.x + r * 1.9, cy, r * 0.92, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Animated Living Critters (birds, swallows, paper planes, balloons, bubbles, UFO, cranes, fireflies!)
  drawCritters();

  // Ground Landmark Scenery (Tạp Hóa Bà Tư, Xe Bánh Mì, Xô Xà Phòng & Ếch, Cà Phê Cóc, Cổng Chùa!)
  drawGroundLandmark(stage);

  // Altitude Guide Lines
  ctx.save();
  const goalPlat = stage.platforms[stage.platforms.length - 1];
  const goalAltPx = Math.max(1, -goalPlat.y);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.setLineDash([7, 7]);
  ctx.lineWidth = 1.5;
  for (let ay = -400; ay > -stage.heightPx; ay -= 400) {
    const sy = ay - game.cameraY;
    if (sy < -20 || sy > VIEW_H + 20) continue;
    ctx.beginPath(); ctx.moveTo(WALL_L + 4, sy); ctx.lineTo(WALL_R - 4, sy); ctx.stroke();
    const mLabel = Math.round((-ay / goalAltPx) * stage.meters) + 'm';
    drawSoftText(mLabel, WALL_L + 28, sy - 9, '800 11px "Baloo 2", sans-serif', 'rgba(255,255,255,0.65)', 'left');
  }
  ctx.restore();

  // Wind Zone Tint & Ribbons
  if (stage.windZones.length > 0) {
    for (let i = 0; i < stage.windZones.length; i++) {
      const z = stage.windZones[i];
      const syTop = z.yTop - game.cameraY;
      const syBot = z.yBottom - game.cameraY;
      if (syBot < 0 || syTop > VIEW_H) continue;
      const clipTop = Math.max(0, syTop);
      const clipBot = Math.min(VIEW_H, syBot);
      const wForce = getWindAt((z.yTop + z.yBottom) * 0.5, game.worldTime);
      const wAlpha = Math.min(0.18, Math.abs(wForce) / 1800);
      if (wAlpha > 0.01) {
        ctx.fillStyle = `rgba(125, 211, 252, ${wAlpha.toFixed(3)})`;
        ctx.fillRect(WALL_L, clipTop, WALL_R - WALL_L, clipBot - clipTop);

        ctx.save();
        ctx.beginPath(); ctx.rect(WALL_L, clipTop, WALL_R - WALL_L, clipBot - clipTop); ctx.clip();
        ctx.strokeStyle = `rgba(224, 242, 254, ${Math.min(0.62, Math.abs(wForce) / 420).toFixed(2)})`;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        for (let j = 0; j < game.bgWindStreaks.length; j++) {
          const ws = game.bgWindStreaks[j];
          if (ws.y < clipTop || ws.y > clipBot) continue;
          const dir = Math.sign(wForce);
          ctx.beginPath();
          ctx.moveTo(ws.x, ws.y);
          ctx.quadraticCurveTo(ws.x + dir * ws.len * 0.5, ws.y + Math.sin(game.worldTime * 8 + ws.phase) * 7, ws.x + dir * ws.len, ws.y);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }
}

function drawParallaxSkyline(stage) {
  const baseY = 0 - game.cameraY * 0.35 + VIEW_H * 0.52;
  if (baseY < -100 || baseY > VIEW_H + 380) return;

  ctx.save();
  const isNight = stage.theme === 'storm' || stage.theme === 'heaven';
  const colA = isNight ? '#15223d' : (stage.theme === 'sunset' ? '#6d2858' : '#6ea4d4');
  const colB = isNight ? '#1e2f52' : (stage.theme === 'sunset' ? '#883463' : '#85b8e3');
  const winC = isNight ? '#fde047' : (stage.theme === 'sunset' ? '#fef08a' : '#e0f2fe');
  const bldgs = [
    [24, 62, 160], [92, 48, 120], [148, 66, 210], [220, 52, 145],
    [280, 60, 175], [350, 54, 150], [412, 68, 225], [488, 56, 165], [552, 62, 140]
  ];
  for (let i = 0; i < bldgs.length; i++) {
    const [bx, bw, bh] = bldgs[i];
    ctx.fillStyle = i % 2 === 0 ? colA : colB;
    ctx.fillRect(bx, baseY - bh, bw, bh + 180);
    // Tiny rooftop water tank silhouette or spire
    if (i % 3 === 1) {
      ctx.fillRect(bx + bw * 0.5 - 8, baseY - bh - 14, 16, 10);
      ctx.fillRect(bx + bw * 0.5 - 5, baseY - bh - 4, 2, 4);
      ctx.fillRect(bx + bw * 0.5 + 3, baseY - bh - 4, 2, 4);
    }
    ctx.fillStyle = winC;
    ctx.globalAlpha = isNight ? 0.65 : 0.42;
    for (let wy = baseY - bh + 16; wy < baseY + 80; wy += 24) {
      if ((i + Math.floor(wy)) % 5 !== 0) ctx.fillRect(bx + 10, wy, 9, 11);
      if (bw > 52 && (i + Math.floor(wy)) % 4 !== 0) ctx.fillRect(bx + bw - 19, wy, 9, 11);
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawGroundLandmark(stage) {
  const gy = 0 - game.cameraY;
  if (gy < -40 || gy > VIEW_H + 160) return;

  ctx.save();
  const t = game.worldTime;

  if (stage.groundScene === 'taphoa') {
    // QUÁN TẠP HÓA BÀ TƯ + CHÚ CHÓ VÀNG VẪY ĐUÔI!
    const sx = 54;
    roundRectPath(ctx, sx, gy - 88, 126, 88, 6);
    ctx.fillStyle = '#fef3c7';
    ctx.fill(); ctx.lineWidth = 2.8; ctx.strokeStyle = '#1b2234'; ctx.stroke();
    // Signboard
    roundRectPath(ctx, sx - 4, gy - 104, 134, 22, 6);
    ctx.fillStyle = '#dc2626'; ctx.fill(); ctx.stroke();
    drawSoftText('TẠP HÓA BÀ TƯ', sx + 63, gy - 93, '800 11px "Coiny", "Baloo 2", sans-serif', '#fef08a', 'center');
    // Striped shop awning
    for (let k = 0; k < 6; k++) {
      ctx.fillStyle = k % 2 === 0 ? '#ef4444' : '#ffffff';
      ctx.fillRect(sx - 6 + k * 23, gy - 82, 23, 18);
    }
    ctx.strokeRect(sx - 6, gy - 82, 138, 18);
    // Display window & colorful snack jars
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(sx + 12, gy - 54, 62, 34); ctx.strokeRect(sx + 12, gy - 54, 62, 34);
    ctx.fillStyle = '#f97316'; ctx.fillRect(sx + 18, gy - 38, 12, 16);
    ctx.fillStyle = '#22c55e'; ctx.fillRect(sx + 36, gy - 42, 12, 20);
    ctx.fillStyle = '#ec4899'; ctx.fillRect(sx + 54, gy - 36, 12, 14);
    // Door
    ctx.fillStyle = '#92400e';
    ctx.fillRect(sx + 84, gy - 56, 32, 56); ctx.strokeRect(sx + 84, gy - 56, 32, 56);

    // Cute cheering Yellow Dog (Chú Chó Vàng) wagging tail!
    const dx = 198;
    ctx.save();
    ctx.translate(dx, gy);
    // Wagging tail
    ctx.strokeStyle = '#d97706'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, -10);
    ctx.quadraticCurveTo(-18, -16 + Math.sin(t * 14) * 5, -16, -23 + Math.sin(t * 14) * 4);
    ctx.stroke();
    // Body & Head
    ctx.fillStyle = '#fbbf24'; ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(0, -10, 12, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(9, -20, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Floppy ear & eyes looking UP at player!
    ctx.fillStyle = '#d97706';
    ctx.beginPath(); ctx.ellipse(4, -20, 3.2, 5.5, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1b2234';
    ctx.beginPath(); ctx.arc(12, -22, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(17, -19, 2.1, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } else if (stage.groundScene === 'banhmi') {
    // XE BÁNH MÌ SÀI GÒN + ĐÈN GIAO THÔNG!
    const bx = 460;
    roundRectPath(ctx, bx, gy - 72, 92, 62, 7);
    ctx.fillStyle = '#facc15'; ctx.fill(); ctx.lineWidth = 2.6; ctx.strokeStyle = '#1b2234'; ctx.stroke();
    ctx.fillStyle = '#e0f2fe'; ctx.fillRect(bx + 8, gy - 64, 76, 30); ctx.strokeRect(bx + 8, gy - 64, 76, 30);
    // Little baguettes inside glass!
    ctx.fillStyle = '#d97706';
    for (let k = 0; k < 4; k++) {
      ctx.beginPath(); ctx.ellipse(bx + 20 + k * 17, gy - 45, 7, 4, -0.4, 0, Math.PI * 2); ctx.fill();
    }
    drawSoftText('BÁNH MÌ', bx + 46, gy - 20, '800 11px "Coiny", sans-serif', '#b91c1c', 'center');
    // Wheels
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.arc(bx + 18, gy - 8, 9, 0, Math.PI * 2); ctx.arc(bx + 74, gy - 8, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Traffic light on left
    ctx.fillStyle = '#475569'; ctx.fillRect(62, gy - 95, 7, 95); ctx.strokeRect(62, gy - 95, 7, 95);
    roundRectPath(ctx, 54, gy - 122, 23, 46, 6);
    ctx.fillStyle = '#1e293b'; ctx.fill(); ctx.stroke();
    const sig = Math.floor(t * 0.8) % 3;
    ctx.fillStyle = sig === 0 ? '#ef4444' : '#450a0a'; ctx.beginPath(); ctx.arc(65.5, gy - 111, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sig === 1 ? '#facc15' : '#422006'; ctx.beginPath(); ctx.arc(65.5, gy - 99, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sig === 2 ? '#22c55e' : '#052e16'; ctx.beginPath(); ctx.arc(65.5, gy - 87, 5, 0, Math.PI * 2); ctx.fill();
  } else if (stage.groundScene === 'carwash') {
    // XÔ XÀ PHÒNG BỌT TRẮNG + CHÚ ẾCH ĐỘI LÁ SEN!
    const fx = 115;
    // Foam bucket
    ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(fx - 18, gy); ctx.lineTo(fx - 22, gy - 32); ctx.lineTo(fx + 22, gy - 32); ctx.lineTo(fx + 18, gy); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (let k = -16; k <= 16; k += 8) {
      ctx.beginPath(); ctx.arc(fx + k, gy - 34 + Math.sin(t * 4 + k) * 2, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // Cute Green Frog with Lotus Leaf Umbrella!
    const ex = 490;
    const hop = Math.abs(Math.sin(t * 3.5)) * 4;
    ctx.save();
    ctx.translate(ex, gy - hop);
    ctx.fillStyle = '#22c55e'; ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(0, -12, 16, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-6, -22, 5, 0, Math.PI * 2); ctx.arc(6, -22, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1b2234';
    ctx.beginPath(); ctx.arc(-6, -23, 2, 0, Math.PI * 2); ctx.arc(6, -23, 2, 0, Math.PI * 2); ctx.fill();
    // Lotus leaf hat
    ctx.fillStyle = '#15803d';
    ctx.beginPath(); ctx.ellipse(0, -30, 22, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  } else if (stage.groundScene === 'nightcafe') {
    // QUÁN CÀ PHÊ CÓC ĐÊM + DÙ CHE!
    const cx = 485;
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx, gy); ctx.lineTo(cx, gy - 72); ctx.stroke();
    ctx.fillStyle = '#ec4899'; ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(cx - 46, gy - 64); ctx.quadraticCurveTo(cx, gy - 96, cx + 46, gy - 64); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Little plastic stools & table
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(cx - 24, gy - 16, 14, 16); ctx.strokeRect(cx - 24, gy - 16, 14, 16);
    ctx.fillRect(cx + 10, gy - 16, 14, 16); ctx.strokeRect(cx + 10, gy - 16, 14, 16);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(cx - 8, gy - 24, 16, 24); ctx.strokeRect(cx - 8, gy - 24, 16, 24);
  } else if (stage.groundScene === 'temple') {
    // CỔNG CHÙA CỔ LỒNG ĐÈN ĐỎ!
    const tx = 110;
    ctx.fillStyle = '#991b1b'; ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2.8;
    ctx.fillRect(tx - 46, gy - 82, 14, 82); ctx.strokeRect(tx - 46, gy - 82, 14, 82);
    ctx.fillRect(tx + 32, gy - 82, 14, 82); ctx.strokeRect(tx + 32, gy - 82, 14, 82);
    // Curved temple roof
    ctx.beginPath();
    ctx.moveTo(tx - 62, gy - 78); ctx.quadraticCurveTo(tx, gy - 116, tx + 62, gy - 78);
    ctx.lineTo(tx + 52, gy - 70); ctx.lineTo(tx - 52, gy - 70); ctx.closePath();
    ctx.fillStyle = '#dc2626'; ctx.fill(); ctx.stroke();
    // Swinging red lantern
    const sw = Math.sin(t * 2.5) * 3;
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.ellipse(tx + sw, gy - 54, 9, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(tx + sw, gy - 54, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawCritters() {
  const t = game.worldTime;
  ctx.save();
  for (let i = 0; i < game.bgCritters.length; i++) {
    const cr = game.bgCritters[i];
    const sy = cr.y - game.cameraY;
    if (sy < -60 || sy > VIEW_H + 60) continue;

    if (cr.kind === 'bird' || cr.kind === 'swallow' || cr.kind === 'crane') {
      const flap = Math.sin(t * 11 + cr.phase) * 6;
      ctx.save();
      ctx.translate(cr.x, sy);
      ctx.scale(cr.dir, 1);
      ctx.strokeStyle = cr.kind === 'crane' ? '#ffffff' : (cr.kind === 'swallow' ? '#1e293b' : '#78350f');
      ctx.lineWidth = cr.kind === 'crane' ? 3 : 2.2;
      ctx.lineCap = 'round';
      const span = cr.kind === 'crane' ? 14 : 8;
      ctx.beginPath();
      ctx.moveTo(-span, flap);
      ctx.quadraticCurveTo(-span * 0.4, -5 - flap * 0.4, 0, 0);
      ctx.quadraticCurveTo(span * 0.4, -5 - flap * 0.4, span, flap);
      ctx.stroke();
      ctx.restore();
    } else if (cr.kind === 'plane') {
      ctx.save();
      ctx.translate(cr.x, sy + Math.sin(t * 3 + cr.phase) * 6);
      ctx.scale(cr.dir, 1);
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(14, 0); ctx.lineTo(-10, -7); ctx.lineTo(-6, 0); ctx.lineTo(-10, 6); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (cr.kind === 'balloon') {
      ctx.save();
      ctx.translate(cr.x, sy);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(0, 12); ctx.quadraticCurveTo(4, 22, -2, 30); ctx.stroke();
      ctx.fillStyle = cr.col; ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 0, 10, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.ellipse(-3, -4, 3, 4.5, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (cr.kind === 'bubble') {
      ctx.save();
      ctx.translate(cr.x, sy);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.34)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, 0, cr.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(-cr.r * 0.35, -cr.r * 0.35, cr.r * 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (cr.kind === 'ufo') {
      ctx.save();
      ctx.translate(cr.x, sy + Math.sin(t * 4) * 5);
      // Glowing tractor beam
      ctx.fillStyle = 'rgba(74, 222, 128, 0.18)';
      ctx.beginPath(); ctx.moveTo(-10, 6); ctx.lineTo(-24, 48); ctx.lineTo(24, 48); ctx.lineTo(10, 6); ctx.closePath(); ctx.fill();
      // Dome & saucer
      ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, -3, 10, Math.PI, 0); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath(); ctx.ellipse(0, 2, 22, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = (Math.floor(t * 8) % 2 === 0) ? '#fde047' : '#f43f5e';
      ctx.beginPath(); ctx.arc(-11, 2, 2.2, 0, Math.PI * 2); ctx.arc(0, 4, 2.2, 0, Math.PI * 2); ctx.arc(11, 2, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (cr.kind === 'leaf') {
      ctx.save();
      ctx.translate(cr.x, sy);
      ctx.rotate(t * 4 + cr.phase);
      ctx.fillStyle = '#4ade80'; ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(0, 0, 6, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (cr.kind === 'snow') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath(); ctx.arc(cr.x, sy, cr.r, 0, Math.PI * 2); ctx.fill();
    } else if (cr.kind === 'firefly') {
      const g = 0.4 + 0.6 * Math.sin(t * 5 + cr.phase);
      ctx.fillStyle = `rgba(253, 224, 71, ${g.toFixed(2)})`;
      ctx.beginPath(); ctx.arc(cr.x, sy, 3.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

/* =======================================================================
   2. THEMED SIDE WALLS (NO MORE BORING PLAIN BRICKS!)
   ======================================================================= */
function drawSideWalls(stage) {
  const segH = 44;
  const startY = Math.floor(game.cameraY / segH) * segH;
  const progress = Math.max(0, Math.min(1, -game.cameraY / Math.max(1, stage.heightPx)));

  ctx.save();
  let mainC = '#d97706', trimC = '#fef3c7', detailC = '#92400e';
  if (stage.theme === 'morning') {
    mainC = '#e2a35b'; trimC = '#fff3d1'; detailC = '#64748b';
  } else if (stage.theme === 'sunset') {
    mainC = '#64748b'; trimC = '#cbd5e1'; detailC = '#f59e0b';
  } else if (stage.theme === 'rain') {
    mainC = '#475569'; trimC = '#94a3b8'; detailC = '#22c55e';
  } else if (stage.theme === 'storm') {
    mainC = '#1e293b'; trimC = '#38bdf8'; detailC = '#ef4444';
  } else {
    mainC = progress < 0.35 ? '#7c2d12' : (progress < 0.70 ? '#0369a1' : '#f59e0b');
    trimC = progress < 0.35 ? '#fbbf24' : (progress < 0.70 ? '#bae6fd' : '#fef9c3');
    detailC = '#ffffff';
  }

  ctx.fillStyle = mainC;
  ctx.fillRect(0, 0, WALL_L, VIEW_H);
  ctx.fillRect(WALL_R, 0, WORLD_W - WALL_R, VIEW_H);

  // Stage-specific structural accents along walls!
  for (let wy = startY; wy < game.cameraY + VIEW_H + segH; wy += segH) {
    const sy = wy - game.cameraY;
    const idx = Math.abs(Math.floor(wy / segH));

    if (stage.theme === 'morning') {
      // PVC drain pipe on left wall + electric meter boxes
      ctx.fillStyle = '#cbd5e1'; ctx.fillRect(4, sy, 7, segH);
      ctx.fillStyle = '#94a3b8'; ctx.fillRect(2, sy + 18, 11, 5);
      // Tiny window shutters on right wall
      ctx.fillStyle = idx % 2 === 0 ? '#15803d' : '#fef3c7';
      ctx.fillRect(WALL_R + 4, sy + 8, 14, 24);
    } else if (stage.theme === 'sunset') {
      // Steel truss diagonal bars
      ctx.strokeStyle = trimC; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(2, sy); ctx.lineTo(WALL_L - 2, sy + segH);
      ctx.moveTo(WALL_R + 2, sy); ctx.lineTo(WORLD_W - 2, sy + segH);
      ctx.stroke();
    } else if (stage.theme === 'rain') {
      // Gutter pipes & green ivy leaves!
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(6, sy, 6, segH);
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.ellipse(WALL_R + 10, sy + 20, 7, 4, 0.4, 0, Math.PI * 2); ctx.fill();
    } else if (stage.theme === 'storm') {
      // Tower steel frame + blinking red aviation beacons!
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(2, sy); ctx.lineTo(WALL_L - 2, sy + segH);
      ctx.moveTo(WALL_R + 2, sy); ctx.lineTo(WORLD_W - 2, sy + segH);
      ctx.stroke();
      if (idx % 4 === 0) {
        const blink = Math.sin(game.worldTime * 5 + idx) > 0;
        ctx.fillStyle = blink ? '#ef4444' : '#450a0a';
        ctx.beginPath(); ctx.arc(11, sy + 22, 4.5, 0, Math.PI * 2); ctx.arc(WALL_R + 11, sy + 22, 4.5, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      // Decorative gold/crystal column bands
      ctx.fillStyle = trimC;
      ctx.fillRect(2, sy + 4, WALL_L - 4, 7);
      ctx.fillRect(WALL_R + 2, sy + 4, WORLD_W - WALL_R - 4, 7);
    }
  }

  // Bold comic inner frame borders
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(WALL_L, 0); ctx.lineTo(WALL_L, VIEW_H);
  ctx.moveTo(WALL_R, 0); ctx.lineTo(WALL_R, VIEW_H);
  ctx.stroke();
  ctx.restore();
}

/* =======================================================================
   3. REAL-WORLD VIETNAMESE PROPS FOR EVERY PLATFORM + BONUS STARS!
   ======================================================================= */
function drawCollectibles() {
  const t = game.worldTime;
  for (let i = 0; i < game.stageCollectibles.length; i++) {
    const col = game.stageCollectibles[i];
    if (col.got) continue;
    const sy = col.y - game.cameraY + Math.sin(t * 4.5 + i) * 5;
    if (sy < -30 || sy > VIEW_H + 30) continue;

    ctx.save();
    // Glowing halo
    const pulse = 0.35 + 0.25 * Math.sin(t * 6 + i);
    ctx.fillStyle = `rgba(253, 224, 71, ${pulse.toFixed(2)})`;
    ctx.beginPath(); ctx.arc(col.x, sy, 18, 0, Math.PI * 2); ctx.fill();
    drawMiniStar(ctx, col.x, sy, 12, '#fde047');
    ctx.restore();
  }
}

function drawWindsock(x, y) {
  const w = game.currentWind;
  const dir = w >= 0 ? 1 : -1;
  const mag = Math.min(1, Math.abs(w) / 310);
  const t = game.worldTime;

  ctx.save();
  ctx.translate(x, y);
  // Pole
  ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke();
  ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke();

  // Billowing striped windsock cone pointing with actual wind!
  const reach = 10 + mag * 26;
  const droop = (1 - mag) * 16 + Math.sin(t * (7 + mag * 14)) * (2 + mag * 4);
  ctx.translate(0, -32);
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(dir * reach, droop - 2.5);
  ctx.lineTo(dir * reach, droop + 3.5);
  ctx.lineTo(0, 5);
  ctx.closePath();
  ctx.fillStyle = '#f97316';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#1b2234';
  ctx.stroke();
  // White stripe in middle
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(dir * reach * 0.45, droop * 0.45 - 3);
  ctx.lineTo(dir * reach * 0.45, droop * 0.45 + 3);
  ctx.stroke();
  ctx.restore();
}

function drawPlatforms(stage) {
  const plats = stage.platforms;
  const t = game.worldTime;

  for (let i = 0; i < plats.length; i++) {
    const p = plats[i];
    const bounceY = game.platBounce[i] ? game.platBounce[i].y : 0;
    const sy = p.y - game.cameraY + bounceY;
    if (sy > VIEW_H + 90 || sy + p.h < -130) continue;

    ctx.save();
    const prop = p.prop || 'normal';

    if (p.type === 'slopeL' || p.type === 'slopeR') {
      drawPropTinSlope(p, sy);
    } else if (prop === 'ground') {
      // Classic Vietnamese sidewalk: green grass + yellow-black curb + tiled paving!
      ctx.fillStyle = '#9a5b2c'; ctx.fillRect(p.x, sy + 14, p.w, p.h);
      ctx.fillStyle = '#3ad63c'; ctx.fillRect(p.x, sy, p.w, 10);
      ctx.fillStyle = '#facc15'; ctx.fillRect(p.x, sy + 10, p.w, 8);
      ctx.fillStyle = '#1b2234';
      for (let cx = p.x + 10; cx < p.x + p.w - 14; cx += 34) ctx.fillRect(cx, sy + 10, 16, 8);
      ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x, sy); ctx.lineTo(p.x + p.w, sy);
      ctx.moveTo(p.x, sy + 10); ctx.lineTo(p.x + p.w, sy + 10);
      ctx.moveTo(p.x, sy + 18); ctx.lineTo(p.x + p.w, sy + 18);
      ctx.stroke();
    } else if (prop === 'awning') {
      // Mái hiên di động kẻ sọc + tua rua!
      const stripeW = 16;
      const cnt = Math.ceil(p.w / stripeW);
      ctx.save();
      roundRectPath(ctx, p.x, sy, p.w, p.h, 6);
      ctx.clip();
      for (let k = 0; k < cnt; k++) {
        ctx.fillStyle = k % 2 === 0 ? (p.tint || '#ef4444') : '#fffef5';
        ctx.fillRect(p.x + k * stripeW, sy, stripeW, p.h);
      }
      ctx.restore();
      roundRectPath(ctx, p.x, sy, p.w, p.h, 6);
      ctx.lineWidth = 2.8; ctx.strokeStyle = '#1b2234'; ctx.stroke();
      // Wavy scalloped fringe underneath
      for (let fx = p.x + 8; fx <= p.x + p.w - 8; fx += 16) {
        ctx.fillStyle = ((Math.floor((fx - p.x) / 16)) % 2 === 0) ? (p.tint || '#ef4444') : '#fffef5';
        ctx.beginPath(); ctx.arc(fx, sy + p.h, 7, 0, Math.PI); ctx.fill(); ctx.stroke();
      }
    } else if (prop === 'ac_unit') {
      // Cục Nóng Điều Hòa với cánh quạt quay vù vù!
      const ag = ctx.createLinearGradient(p.x, sy, p.x, sy + p.h + 10);
      ag.addColorStop(0, '#f8fafc'); ag.addColorStop(1, '#cbd5e1');
      roundRectPath(ctx, p.x, sy, p.w, p.h + 6, 5);
      ctx.fillStyle = ag; ctx.fill();
      ctx.lineWidth = 2.8; ctx.strokeStyle = '#1b2234'; ctx.stroke();
      // Spinning fan grille on left side
      const fanX = p.x + 22, fanY = sy + 15;
      ctx.fillStyle = '#334155';
      ctx.beginPath(); ctx.arc(fanX, fanY, 10.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.save();
      ctx.translate(fanX, fanY);
      ctx.rotate(t * 11);
      ctx.fillStyle = '#94a3b8';
      for (let b = 0; b < 3; b++) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.beginPath(); ctx.ellipse(4.5, 0, 4.5, 2.2, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      if (p.w > 85) {
        drawSoftText(p.label || 'COOL', p.x + p.w * 0.62, sy + 15, '800 10px "Coiny", sans-serif', '#0369a1', 'center');
      }
    } else if (prop === 'balcony') {
      // Ban Công Chung Cư Cũ + Lan Can Sắt + Chậu Hoa Giấy + Mèo Ngủ Gật!
      // Iron railings behind player feet
      ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(p.x + 6, sy - 16); ctx.lineTo(p.x + p.w - 6, sy - 16);
      for (let rx = p.x + 12; rx < p.x + p.w - 8; rx += 16) {
        ctx.moveTo(rx, sy - 16); ctx.lineTo(rx, sy);
      }
      ctx.stroke();
      // Concrete balcony slab
      roundRectPath(ctx, p.x, sy, p.w, p.h, 5);
      ctx.fillStyle = '#eab308'; ctx.fill();
      ctx.fillStyle = '#fef08a'; ctx.fillRect(p.x + 2, sy + 2, p.w - 4, 6);
      ctx.lineWidth = 2.8; ctx.strokeStyle = '#1b2234'; ctx.stroke();
      // Potted flower on corner
      const px = p.x + 18;
      ctx.fillStyle = '#b45309'; ctx.fillRect(px - 7, sy - 10, 14, 10); ctx.strokeRect(px - 7, sy - 10, 14, 10);
      ctx.fillStyle = '#ec4899';
      ctx.beginPath(); ctx.arc(px - 4, sy - 15, 5, 0, Math.PI * 2); ctx.arc(px + 4, sy - 16, 5, 0, Math.PI * 2); ctx.arc(px, sy - 20, 5, 0, Math.PI * 2); ctx.fill();

      // Cute Napping Cat on Stage 1 balcony!
      if (p.hasCat) {
        const cx = p.x + p.w - 26;
        const near = Math.hypot((player.x + PW * 0.5) - cx, player.y - p.y) < 70;
        ctx.save();
        ctx.translate(cx, sy);
        ctx.fillStyle = '#fb923c'; ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(0, -6, 11, 6.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(-8, -11, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Perked tail when hero is near!
        ctx.strokeStyle = '#ea580c'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(10, -6);
        ctx.quadraticCurveTo(16, near ? -20 : -10, 14 + Math.sin(t * (near ? 14 : 3)) * 3, near ? -24 : -12);
        ctx.stroke();
        ctx.restore();
      }
    } else if (prop === 'clothes') {
      // Bậu cửa sổ + dây phơi quần áo bay phấp phới!
      roundRectPath(ctx, p.x, sy, p.w, p.h, 5);
      ctx.fillStyle = '#d97706'; ctx.fill();
      ctx.fillStyle = '#fde68a'; ctx.fillRect(p.x + 2, sy + 2, p.w - 4, 6);
      ctx.lineWidth = 2.8; ctx.strokeStyle = '#1b2234'; ctx.stroke();
      // Hanging shirt & shorts swaying below!
      const sw = Math.sin(t * 4.5 + i) * 4;
      ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(p.x + 18, sy + p.h); ctx.lineTo(p.x + 38, sy + p.h); ctx.lineTo(p.x + 38 + sw, sy + p.h + 18); ctx.lineTo(p.x + 18 + sw, sy + p.h + 18); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (p.w > 110) {
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath(); ctx.moveTo(p.x + p.w - 42, sy + p.h); ctx.lineTo(p.x + p.w - 20, sy + p.h); ctx.lineTo(p.x + p.w - 20 + sw, sy + p.h + 16); ctx.lineTo(p.x + p.w - 42 + sw, sy + p.h + 16); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    } else if (prop === 'tank') {
      // Bồn Nước Inox Sơn Hà sáng loáng!
      const tg = ctx.createLinearGradient(p.x, sy, p.x, sy + p.h);
      tg.addColorStop(0, '#f8fafc'); tg.addColorStop(0.45, '#cbd5e1'); tg.addColorStop(1, '#64748b');
      roundRectPath(ctx, p.x, sy, p.w, p.h, 11);
      ctx.fillStyle = tg; ctx.fill();
      ctx.lineWidth = 2.8; ctx.strokeStyle = '#1b2234'; ctx.stroke();
      // Steel ribs
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x + 24, sy + 2); ctx.lineTo(p.x + 24, sy + p.h - 2);
      ctx.moveTo(p.x + p.w - 24, sy + 2); ctx.lineTo(p.x + p.w - 24, sy + p.h - 2);
      ctx.stroke();
      drawSoftText(p.label || 'INOX', p.x + p.w * 0.5, sy + p.h * 0.52, '800 10.5px "Coiny", sans-serif', '#1d4ed8', 'center');
    } else if (prop === 'billboard' || prop === 'neon_sign') {
      // Biển Quảng Cáo 2000s / Bảng Neon Đêm nhấp nháy!
      const isNeon = prop === 'neon_sign';
      if (isNeon) {
        ctx.shadowColor = p.tint || '#ec4899';
        ctx.shadowBlur = 14;
      }
      roundRectPath(ctx, p.x, sy, p.w, p.h + 4, 7);
      ctx.fillStyle = isNeon ? '#0f172a' : (p.tint || '#0ea5e9');
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 3;
      ctx.strokeStyle = isNeon ? (p.tint || '#38bdf8') : '#1b2234';
      ctx.stroke();
      // Chasing marquee bulbs along top/bottom!
      const step = 16;
      const blinkIdx = Math.floor(t * 7);
      for (let bx = p.x + 8; bx <= p.x + p.w - 8; bx += step) {
        const lit = ((Math.floor((bx - p.x) / step) + blinkIdx) % 2) === 0;
        ctx.fillStyle = lit ? '#fef08a' : '#475569';
        ctx.beginPath(); ctx.arc(bx, sy + 3.5, 2.2, 0, Math.PI * 2); ctx.fill();
      }
      drawSoftText(p.label || '2000', p.x + p.w * 0.5, sy + p.h * 0.58, '800 11px "Coiny", "Baloo 2", sans-serif', isNeon ? '#fef08a' : '#ffffff', 'center');
    } else if (prop === 'pole_beam' || prop === 'pole_pillar') {
      // Cột Điện Bê Tông + Bát Sứ Nâu + Biển Báo Điện Giật!
      const pg = ctx.createLinearGradient(p.x, sy, p.x, sy + p.h);
      pg.addColorStop(0, '#cbd5e1'); pg.addColorStop(1, '#64748b');
      roundRectPath(ctx, p.x, sy, p.w, p.h, 4);
      ctx.fillStyle = pg; ctx.fill();
      ctx.lineWidth = 2.8; ctx.strokeStyle = '#1b2234'; ctx.stroke();
      if (prop === 'pole_beam') {
        // Ceramic insulators hanging underneath
        ctx.fillStyle = '#9a3412';
        ctx.fillRect(p.x + 10, sy + p.h, 8, 8); ctx.strokeRect(p.x + 10, sy + p.h, 8, 8);
        ctx.fillRect(p.x + p.w - 18, sy + p.h, 8, 8); ctx.strokeRect(p.x + p.w - 18, sy + p.h, 8, 8);
      } else {
        // High voltage warning triangle on pillar!
        const cx = p.x + p.w * 0.5, cy = sy + p.h * 0.5;
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.moveTo(cx, cy - 14); ctx.lineTo(cx + 13, cy + 10); ctx.lineTo(cx - 13, cy + 10); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    } else if (prop === 'transformer') {
      // Hộp Biến Áp Sắt
      roundRectPath(ctx, p.x, sy, p.w, p.h + 4, 5);
      ctx.fillStyle = '#475569'; ctx.fill();
      ctx.lineWidth = 2.8; ctx.strokeStyle = '#1b2234'; ctx.stroke();
      ctx.fillStyle = '#facc15'; ctx.fillRect(p.x + 4, sy + 4, p.w - 8, 6);
      // Gauge dial
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p.x + 22, sy + 18, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(p.x + 22, sy + 18); ctx.lineTo(p.x + 22 + Math.cos(t * 9) * 4, sy + 18 + Math.sin(t * 9) * 4); ctx.stroke();
    } else if (prop === 'scaffold' || prop === 'crane_beam') {
      // Giàn Giáo / Cần Cẩu Tháp Thép Vàng-Đen
      const isCrane = prop === 'crane_beam';
      roundRectPath(ctx, p.x, sy, p.w, p.h, 4);
      ctx.fillStyle = isCrane ? '#facc15' : '#fb923c';
      ctx.fill();
      ctx.lineWidth = 2.6; ctx.strokeStyle = '#1b2234'; ctx.stroke();
      // X-truss diagonal struts
      ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2.2;
      for (let sx = p.x + 4; sx < p.x + p.w - 14; sx += 22) {
        ctx.beginPath();
        ctx.moveTo(sx, sy + 2); ctx.lineTo(sx + 18, sy + p.h - 2);
        ctx.moveTo(sx + 18, sy + 2); ctx.lineTo(sx, sy + p.h - 2);
        ctx.stroke();
      }
      if (isCrane) {
        // Blinking red aviation lamp on right tip
        const lit = Math.sin(t * 6 + i) > 0;
        ctx.fillStyle = lit ? '#ef4444' : '#7f1d1d';
        ctx.beginPath(); ctx.arc(p.x + p.w - 6, sy - 4, 4, 0, Math.PI * 2); ctx.fill();
      }
    } else if (prop === 'antenna') {
      // Dàn Ăng-ten Xương Cá Tivi 2000s!
      ctx.fillStyle = '#94a3b8';
      roundRectPath(ctx, p.x, sy, p.w, p.h * 0.72, 4);
      ctx.fill(); ctx.lineWidth = 2.6; ctx.strokeStyle = '#1b2234'; ctx.stroke();
      ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2.4;
      for (let ax = p.x + 14; ax < p.x + p.w - 10; ax += 18) {
        ctx.beginPath(); ctx.moveTo(ax, sy - 10); ctx.lineTo(ax, sy + p.h + 5); ctx.stroke();
      }
    } else if (prop === 'soap_ice' || prop === 'ice_fridge' || prop === 'glass_ice' || prop === 'crystal_ice') {
      drawPropIce(p, sy, t);
    } else if (prop === 'pagoda_roof') {
      // Mái Chùa Ngói Đỏ Cong Vút + Đèn Lồng Đỏ Đung Đưa!
      ctx.beginPath();
      ctx.moveTo(p.x - 8, sy + p.h);
      ctx.quadraticCurveTo(p.x + 4, sy, p.x + 12, sy);
      ctx.lineTo(p.x + p.w - 12, sy);
      ctx.quadraticCurveTo(p.x + p.w - 4, sy, p.x + p.w + 8, sy + p.h);
      ctx.closePath();
      const rg = ctx.createLinearGradient(p.x, sy, p.x, sy + p.h);
      rg.addColorStop(0, '#ef4444'); rg.addColorStop(1, '#991b1b');
      ctx.fillStyle = rg; ctx.fill();
      ctx.lineWidth = 2.8; ctx.strokeStyle = '#1b2234'; ctx.stroke();
      // Golden eave trim
      ctx.fillStyle = '#fde047'; ctx.fillRect(p.x + 8, sy + 2, p.w - 16, 4);
      // Hanging swinging red lantern
      if (p.hasLantern) {
        const lx = p.x + p.w * 0.5 + Math.sin(t * 3 + i) * 3;
        ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
        ctx.beginPath(); ctx.arc(lx, sy + p.h + 13, 15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(lx, sy + p.h + 12, 7.5, 9.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fde047'; ctx.fillRect(lx - 4, sy + p.h + 2, 8, 3);
      }
    } else if (prop === 'stone_lantern' || prop === 'floating_rock') {
      const rockCol = prop === 'floating_rock' ? '#4c1d95' : '#64748b';
      const topCol = prop === 'floating_rock' ? '#38bdf8' : '#4ade80';
      roundRectPath(ctx, p.x, sy, p.w, p.h, 7);
      ctx.fillStyle = rockCol; ctx.fill();
      ctx.fillStyle = topCol; roundRectPath(ctx, p.x + 2, sy + 1, p.w - 4, 7, 4); ctx.fill();
      ctx.lineWidth = 2.8; ctx.strokeStyle = '#1b2234'; ctx.stroke();
      // Hanging rocky underside / vines
      if (prop === 'floating_rock') {
        ctx.fillStyle = '#312e81';
        ctx.beginPath();
        ctx.moveTo(p.x + 12, sy + p.h); ctx.lineTo(p.x + p.w * 0.35, sy + p.h + 16);
        ctx.lineTo(p.x + p.w * 0.55, sy + p.h + 9); ctx.lineTo(p.x + p.w * 0.72, sy + p.h + 18);
        ctx.lineTo(p.x + p.w - 10, sy + p.h); ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
    } else if (prop === 'cloud_plat') {
      // Đám Mây Vàng Thiên Đình Bồng Bềnh!
      ctx.fillStyle = '#fffef5';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3;
      const puffs = Math.max(3, Math.floor(p.w / 24));
      ctx.beginPath();
      for (let k = 0; k < puffs; k++) {
        const px = p.x + 14 + (k * (p.w - 28)) / Math.max(1, puffs - 1);
        ctx.arc(px, sy + 12, 14, 0, Math.PI * 2);
      }
      ctx.fill();
      // Flat crisp landing surface highlight on top of cloud
      roundRectPath(ctx, p.x, sy, p.w, p.h, 11);
      ctx.fillStyle = '#fffbeb'; ctx.fill();
      ctx.lineWidth = 2.8; ctx.strokeStyle = '#d97706'; ctx.stroke();
      ctx.fillStyle = '#fef08a';
      roundRectPath(ctx, p.x + 8, sy + 3, p.w - 16, 5, 3); ctx.fill();
    } else if (prop === 'golden_pillar') {
      const gg = ctx.createLinearGradient(p.x, sy, p.x, sy + p.h);
      gg.addColorStop(0, '#fef08a'); gg.addColorStop(0.5, '#f59e0b'); gg.addColorStop(1, '#b45309');
      roundRectPath(ctx, p.x, sy, p.w, p.h, 6);
      ctx.fillStyle = gg; ctx.fill();
      ctx.lineWidth = 2.8; ctx.strokeStyle = '#1b2234'; ctx.stroke();
    } else if (p.type === 'goal') {
      drawGoalSummit(stage, p, sy, t);
    }

    // Live Windsock attached to windy platforms!
    if (p.hasWindsock) {
      drawWindsock(p.x + p.w - 12, sy);
    }

    ctx.restore();
  }
}

function drawPropTinSlope(p, sy) {
  ctx.beginPath();
  if (p.type === 'slopeL') {
    ctx.moveTo(p.x, sy + p.h); ctx.lineTo(p.x + p.w, sy); ctx.lineTo(p.x + p.w, sy + p.h);
  } else {
    ctx.moveTo(p.x, sy); ctx.lineTo(p.x + p.w, sy + p.h); ctx.lineTo(p.x, sy + p.h);
  }
  ctx.closePath();
  const sg = ctx.createLinearGradient(p.x, sy, p.x, sy + p.h);
  sg.addColorStop(0, '#f87171'); sg.addColorStop(0.55, '#dc2626'); sg.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = sg; ctx.fill();
  ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1b2234'; ctx.stroke();

  // Corrugated tin sheen + warning slip arrow
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'; ctx.lineWidth = 2.2;
  const x1 = p.type === 'slopeL' ? p.x + 8 : p.x + 5;
  const y1 = p.type === 'slopeL' ? sy + p.h - 5 : sy + 5;
  const x2 = p.type === 'slopeL' ? p.x + p.w - 5 : p.x + p.w - 8;
  const y2 = p.type === 'slopeL' ? sy + 5 : sy + p.h - 5;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

function drawPropIce(p, sy, t) {
  const isCrystal = p.prop === 'crystal_ice';
  const isSoap = p.prop === 'soap_ice';
  const ig = ctx.createLinearGradient(p.x, sy, p.x, sy + p.h);
  if (isCrystal) {
    ig.addColorStop(0, '#f0abfc'); ig.addColorStop(0.5, '#38bdf8'); ig.addColorStop(1, '#4f46e5');
  } else if (isSoap) {
    ig.addColorStop(0, '#ffffff'); ig.addColorStop(0.45, '#7dd3fc'); ig.addColorStop(1, '#0284c7');
  } else {
    ig.addColorStop(0, '#e0f2fe'); ig.addColorStop(0.5, '#38bdf8'); ig.addColorStop(1, '#0369a1');
  }
  roundRectPath(ctx, p.x, sy, p.w, p.h, 8);
  ctx.fillStyle = ig; ctx.fill();
  ctx.lineWidth = 2.8; ctx.strokeStyle = '#1b2234'; ctx.stroke();

  // Top gloss sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  roundRectPath(ctx, p.x + 6, sy + 3, p.w - 12, 5, 3); ctx.fill();

  if (isSoap) {
    // Soap bubbles fizzing along edge!
    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    for (let bx = p.x + 12; bx < p.x + p.w - 10; bx += 22) {
      const by = sy - 2 - ((t * 14 + bx) % 10);
      ctx.beginPath(); ctx.arc(bx, by, 3.2, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // Icicles underneath
    ctx.fillStyle = isCrystal ? '#e879f9' : '#bae6fd';
    ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 1.6;
    for (let ix = p.x + 14; ix < p.x + p.w - 12; ix += 22) {
      ctx.beginPath();
      ctx.moveTo(ix - 4, sy + p.h);
      ctx.lineTo(ix, sy + p.h + 7 + (ix % 5));
      ctx.lineTo(ix + 4, sy + p.h);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
}

function drawGoalSummit(stage, p, sy, t) {
  const cx = p.x + p.w * 0.5;
  const gg = ctx.createLinearGradient(p.x, sy, p.x, sy + p.h);
  gg.addColorStop(0, '#fef08a'); gg.addColorStop(0.55, '#f59e0b'); gg.addColorStop(1, '#b45309');
  roundRectPath(ctx, p.x, sy, p.w, p.h, 8);
  ctx.fillStyle = gg; ctx.fill();
  ctx.lineWidth = 3.2; ctx.strokeStyle = '#1b2234'; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  roundRectPath(ctx, p.x + 8, sy + 4, p.w - 16, 6, 3); ctx.fill();

  // Golden victory light beam
  const beam = ctx.createLinearGradient(cx, sy - 130, cx, sy);
  beam.addColorStop(0, 'rgba(254, 240, 138, 0)');
  beam.addColorStop(1, 'rgba(254, 240, 138, 0.42)');
  ctx.fillStyle = beam;
  ctx.fillRect(p.x + 8, sy - 130, p.w - 16, 130);

  // Flagpole + waving banner on right side
  const poleX = cx + 44;
  ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(poleX, sy); ctx.lineTo(poleX, sy - 66); ctx.stroke();
  ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(poleX, sy); ctx.lineTo(poleX, sy - 66); ctx.stroke();
  const wave = Math.sin(t * 6) * 5;
  ctx.beginPath();
  ctx.moveTo(poleX, sy - 64);
  ctx.quadraticCurveTo(poleX + 18, sy - 69 + wave, poleX + 34, sy - 54 + wave);
  ctx.quadraticCurveTo(poleX + 18, sy - 43 + wave, poleX, sy - 44);
  ctx.closePath();
  ctx.fillStyle = '#ef4444'; ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = '#1b2234'; ctx.stroke();

  // Unique Trophy Prop per Stage!!
  const bob = Math.sin(t * 4) * 4;
  ctx.save();
  ctx.translate(cx - 8, sy);

  if (p.prop === 'goal_cat') {
    // Mèo Cam đội Vương Miện ngồi chờ trên đỉnh!
    ctx.fillStyle = '#fb923c'; ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(0, -14, 15, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -29, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Ears
    ctx.beginPath(); ctx.moveTo(-9, -35); ctx.lineTo(-11, -45); ctx.lineTo(-3, -38); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(9, -35); ctx.lineTo(11, -45); ctx.lineTo(3, -38); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Happy ^ ^ eyes
    ctx.beginPath(); ctx.arc(-4, -30, 2.5, Math.PI, 0); ctx.arc(4, -30, 2.5, Math.PI, 0); ctx.stroke();
    // Tiny crown
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.moveTo(-6, -40); ctx.lineTo(-7, -48); ctx.lineTo(0, -45); ctx.lineTo(7, -48); ctx.lineTo(6, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (p.prop === 'goal_sandal') {
    // Floating Golden Dép Tông Lào Trophy!!
    ctx.translate(0, -28 + bob);
    ctx.rotate(-0.22);
    ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, -18); ctx.bezierCurveTo(12, -18, 12, -6, 10, 4);
    ctx.bezierCurveTo(8, 13, 7, 18, 0, 18); ctx.bezierCurveTo(-7, 18, -8, 13, -10, 4);
    ctx.bezierCurveTo(-12, -6, -12, -18, 0, -18); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-8, 3); ctx.quadraticCurveTo(0, -11, 8, 3); ctx.stroke();
  } else if (p.prop === 'goal_hotpot') {
    // Nồi Lẩu Sân Thượng Sôi Sùng Sục!
    // Rising fragrant steam
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (let s = -10; s <= 10; s += 10) {
      ctx.beginPath();
      ctx.moveTo(s, -26);
      ctx.quadraticCurveTo(s + Math.sin(t * 5 + s) * 5, -38, s, -48);
      ctx.stroke();
    }
    ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2.6;
    roundRectPath(ctx, -20, -22, 40, 22, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f97316';
    ctx.beginPath(); ctx.ellipse(0, -22, 19, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(-6, -22, 3, 0, Math.PI * 2); ctx.arc(7, -21, 3, 0, Math.PI * 2); ctx.fill();
  } else if (p.prop === 'goal_wifi') {
    // Trạm Anten Wi-Fi 5G Phát Sóng!
    ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(0, -34); ctx.lineTo(12, 0); ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(0, -36, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Expanding Wi-Fi arcs
    for (let r = 0; r < 3; r++) {
      const rad = 12 + ((t * 28 + r * 14) % 42);
      const a = 1 - rad / 54;
      ctx.strokeStyle = `rgba(56, 189, 248, ${a.toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, -36, rad, Math.PI * 1.18, Math.PI * 1.82); ctx.stroke();
    }
  } else {
    // NGAI VÀNG VUA NHẢY TRÊN CỔNG TRỜI!
    ctx.translate(0, -26 + bob);
    ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-18, 12); ctx.lineTo(-22, -10); ctx.lineTo(-9, 0); ctx.lineTo(0, -18);
    ctx.lineTo(9, 0); ctx.lineTo(22, -10); ctx.lineTo(18, 12); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(0, 3, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(-10, 4, 2.8, 0, Math.PI * 2); ctx.arc(10, 4, 2.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  drawSoftText('ĐÍCH: ' + stage.goalLabel, cx, sy - 76, '800 13px "Coiny", "Baloo 2", sans-serif', '#fff799', 'center');
}

/* =======================================================================
   4. ULTRA-EXPRESSIVE ARTICULATED HERO RENDERER (JUMP & FALL OVERHAUL!)
   ======================================================================= */
function drawLimbLeg(c, ox, oy, ang, pantsCol, shoeCol) {
  c.save();
  c.translate(ox, oy);
  c.rotate(ang);
  roundRectPath(c, -3.5, 0, 7, 9, 3);
  c.fillStyle = pantsCol; c.fill();
  c.lineWidth = 2.2; c.strokeStyle = '#1b2234'; c.stroke();
  c.beginPath(); c.ellipse(2, 10.5, 6.8, 3.8, 0, 0, Math.PI * 2);
  c.fillStyle = shoeCol; c.fill(); c.stroke();
  c.fillStyle = '#ffffff'; c.fillRect(-3.5, 11.8, 10.5, 2);
  c.restore();
}

function drawLimbArm(c, ox, oy, ang, sleeveCol, skinCol) {
  c.save();
  c.translate(ox, oy);
  c.rotate(ang);
  roundRectPath(c, -3, -1, 6, 10.5, 3);
  c.fillStyle = sleeveCol; c.fill();
  c.lineWidth = 2.1; c.strokeStyle = '#1b2234'; c.stroke();
  c.beginPath(); c.arc(0, 10.5, 3.6, 0, Math.PI * 2);
  c.fillStyle = skinCol; c.fill(); c.stroke();
  c.restore();
}

function drawHeroFace(c, st, chargeR) {
  c.lineWidth = 1.8;
  c.strokeStyle = '#1b2234';

  if (st === 'wall_bonk') {
    c.beginPath();
    c.moveTo(0.5, -3.5); c.lineTo(4.5, 0.5); c.moveTo(4.5, -3.5); c.lineTo(0.5, 0.5);
    c.moveTo(6.5, -3.5); c.lineTo(10, 0.5);  c.moveTo(10, -3.5);  c.lineTo(6.5, 0.5);
    c.stroke();
    c.beginPath(); c.arc(5.5, 5.2, 2.8, Math.PI, 0); c.stroke();
    return;
  }

  if (st === 'charge') {
    c.beginPath();
    c.moveTo(0.5, -3.2); c.lineTo(4.2, -1.2); c.lineTo(0.5, 0.8);
    c.moveTo(9.8, -3.2); c.lineTo(6.5, -1.2); c.lineTo(9.8, 0.8);
    c.stroke();
    roundRectPath(c, 1.8, 3.2, 7.2, 3.8 + chargeR * 1.4, 1.8);
    c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 1.6; c.stroke();
    c.beginPath();
    c.moveTo(4.2, 3.4); c.lineTo(4.2, 7.2);
    c.moveTo(6.6, 3.4); c.lineTo(6.6, 7.2);
    c.stroke();
    // Anime strain forehead vein near max charge!
    if (chargeR > 0.72) {
      c.strokeStyle = '#ef4444'; c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(-4, -5); c.lineTo(-2.5, -3.5); c.lineTo(-4, -2);
      c.moveTo(-1, -5); c.lineTo(-2.5, -3.5); c.lineTo(-1, -2);
      c.stroke();
    }
    return;
  }

  if (st === 'fall_panic' || st === 'fall_tumble') {
    c.fillStyle = '#ffffff';
    c.beginPath(); c.ellipse(2.5, -1.5, 4.1, 4.9, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(8.3, -1.5, 3.8, 4.7, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    const jx = (Math.random() - 0.5) * 1.6;
    const jy = (Math.random() - 0.5) * 1.6;
    c.fillStyle = '#1b2234';
    c.beginPath(); c.arc(2.8 + jx, -1.2 + jy, 1.25, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(8.5 + jx, -1.2 + jy, 1.25, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ef4444';
    c.beginPath(); c.ellipse(5.6, 5.6, 3.8, 4.5, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    return;
  }

  if (st === 'victory') {
    c.beginPath();
    c.arc(2.5, -1, 2.8, Math.PI, 0);
    c.arc(8.2, -1, 2.6, Math.PI, 0);
    c.stroke();
    c.fillStyle = '#ef4444';
    c.beginPath(); c.arc(5.5, 3.5, 4.2, 0, Math.PI); c.closePath(); c.fill(); c.stroke();
    return;
  }

  if (st === 'slope_slide') {
    c.beginPath();
    c.moveTo(0.8, -3); c.lineTo(4.2, -1); c.lineTo(0.8, 1);
    c.moveTo(9.5, -3); c.lineTo(6.5, -1); c.lineTo(9.5, 1);
    c.stroke();
    c.fillStyle = '#ef4444';
    c.beginPath(); c.ellipse(5.5, 5.2, 2.8, 2.4, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    return;
  }

  if (player.blinking && st === 'idle') {
    c.beginPath();
    c.moveTo(0.5, -1.2); c.lineTo(4.5, -1.2);
    c.moveTo(6.2, -1.2); c.lineTo(9.8, -1.2);
    c.stroke();
  } else {
    c.fillStyle = '#ffffff';
    c.beginPath(); c.ellipse(2.6, -1.5, 2.9, 3.7, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(8.0, -1.5, 2.7, 3.5, 0, 0, Math.PI * 2); c.fill(); c.stroke();

    let py = -1.5;
    if (st === 'jump_rise' || st === 'takeoff') py = -2.8;
    else if (st === 'fall_normal') py = 0.2;
    c.fillStyle = '#1b2234';
    c.beginPath(); c.arc(3.5, py, 1.4, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(8.8, py, 1.4, 0, Math.PI * 2); c.fill();
  }

  if (st === 'fall_normal') {
    c.beginPath(); c.arc(5.5, 5.2, 2.1, 0, Math.PI * 2); c.stroke();
  } else if (st === 'land_heavy') {
    c.beginPath(); c.moveTo(2.5, 5); c.lineTo(8.5, 5); c.stroke();
  } else {
    c.beginPath(); c.arc(5.4, 3.8, 3.1, 0.15, Math.PI - 0.15); c.stroke();
  }
}

function drawHeroSplat(cx, footY, f, t) {
  ctx.save();
  ctx.translate(cx, footY);
  ctx.scale(player.sx * f, player.sy);

  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#1b2234';

  // Kicked-up red sneaker soles!
  const kick = Math.sin(t * 26) * Math.max(0, player.stunTimer - 0.45) * 4;
  ctx.fillStyle = '#dc2626';
  ctx.beginPath(); ctx.ellipse(-22, -6 - kick, 5.5, 7, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(-24, -6 - kick, 2.2, 4.5, -0.35, 0, Math.PI * 2); ctx.fill();

  roundRectPath(ctx, -19, -11, 14, 10, 5);
  ctx.fillStyle = '#2563eb'; ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#ef4444';
  ctx.beginPath(); ctx.ellipse(-18, -3.5, 6.2, 4.2, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  roundRectPath(ctx, -9, -10.5, 19, 10, 5);
  ctx.fillStyle = '#ff6b2b'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fde047'; ctx.fillRect(-3, -9.5, 4.5, 8);

  roundRectPath(ctx, 2, -4.5, 13, 4.5, 2.2);
  ctx.fillStyle = '#ffdbac'; ctx.fill(); ctx.stroke();

  ctx.beginPath(); ctx.ellipse(14, -7.5, 10.5, 8.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#ffdbac'; ctx.fill(); ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(5, -11); ctx.lineTo(3, -18); ctx.lineTo(10, -14); ctx.lineTo(14, -19.5);
  ctx.lineTo(18, -14); ctx.lineTo(23, -15); ctx.lineTo(22, -9); ctx.closePath();
  ctx.fillStyle = '#1e293b'; ctx.fill(); ctx.stroke();

  // Swelling red head bump!
  const bumpR = 3.2 + Math.min(2.2, (player.splatDuration - player.stunTimer) * 6);
  ctx.fillStyle = '#ef4444';
  ctx.beginPath(); ctx.arc(14, -15.5, bumpR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Spiral dizzy eye (@)
  ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(17.5, -6.5, 3, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(17.5, -6.5, 1.3, 0, Math.PI * 1.5); ctx.stroke();
  ctx.restore();

  // 3D Orbiting Golden Stars + 2 Little Chirping Yellow Birds!
  const headWorldX = cx + f * 13;
  const headWorldY = footY - 28;
  for (let i = 0; i < 3; i++) {
    const ang = t * 6.8 + (i * Math.PI * 2) / 3;
    const sx = headWorldX + Math.cos(ang) * 18;
    const sy = headWorldY + Math.sin(ang) * 5.8;
    const sc = 0.72 + 0.35 * ((Math.sin(ang) + 1) * 0.5);
    if (i === 0) {
      // Cute tiny dizzy yellow bird!
      ctx.save();
      ctx.translate(sx, sy);
      ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, 0, 4.2 * sc, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.moveTo(4 * sc, -1); ctx.lineTo(7.5 * sc, 0.5); ctx.lineTo(4 * sc, 2); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else {
      drawMiniStar(ctx, sx, sy, 5.5 * sc, '#fde047');
    }
  }

  // Hilarious translucent mini Ghost Soul drifting up briefly on huge splat!!
  if (player.soulTimer > 0) {
    const sa = Math.min(0.82, player.soulTimer * 1.4);
    ctx.save();
    ctx.globalAlpha = sa;
    ctx.translate(cx + Math.sin(t * 7) * 5, footY - 22 - player.soulY);
    ctx.fillStyle = '#e0f2fe'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -6, 8, Math.PI, 0);
    ctx.lineTo(8, 6); ctx.quadraticCurveTo(4, 2, 0, 6); ctx.quadraticCurveTo(-4, 2, -8, 6);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(-2.5, -6, 1.5, 0, Math.PI * 2); ctx.arc(2.5, -6, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Loose Bouncing Golden Crown
  if (player.crownLoose) {
    ctx.save();
    ctx.translate(player.crownX, player.crownY - game.cameraY);
    ctx.rotate(player.crownAngle);
    ctx.beginPath();
    ctx.moveTo(-6.5, 2); ctx.lineTo(-7.5, -5); ctx.lineTo(-3, -1.5);
    ctx.lineTo(0, -7); ctx.lineTo(3, -1.5); ctx.lineTo(7.5, -5); ctx.lineTo(6.5, 2); ctx.closePath();
    ctx.fillStyle = '#fde047'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#1b2234'; ctx.stroke();
    ctx.restore();
  }
}

function drawHeroRecover(cx, footY, f, t) {
  const prog = 1 - Math.max(0, Math.min(1, player.stunTimer / 0.30));
  ctx.save();
  ctx.translate(cx, footY);
  ctx.scale(f, 1);

  const lift = prog * 13;
  const tremble = Math.sin(t * 48) * (1 - prog) * 1.8;

  ctx.lineWidth = 2.4; ctx.strokeStyle = '#1b2234';

  roundRectPath(ctx, -14, -8, 15, 8, 4);
  ctx.fillStyle = '#2563eb'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath(); ctx.ellipse(-13, -3.5, 5.5, 3.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  ctx.save();
  ctx.translate(tremble, -8 - lift * 0.5);
  ctx.rotate((1 - prog) * 0.75);
  roundRectPath(ctx, -9, -14, 18, 14, 5);
  ctx.fillStyle = '#ff6b2b'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fde047'; ctx.fillRect(-8, -8, 16, 3.5);

  roundRectPath(ctx, 5, -5, 5, 13, 2.5);
  ctx.fillStyle = '#ffdbac'; ctx.fill(); ctx.stroke();

  ctx.translate(3, -21);
  ctx.beginPath(); ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
  ctx.fillStyle = '#ffdbac'; ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-10, -2); ctx.lineTo(-12, -11); ctx.lineTo(-4, -8);
  ctx.lineTo(-1, -16); ctx.lineTo(4, -9); ctx.lineTo(9, -14); ctx.lineTo(10, -4);
  ctx.closePath();
  ctx.fillStyle = '#1e293b'; ctx.fill(); ctx.stroke();
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(1, -2.5); ctx.lineTo(4.2, -1); ctx.lineTo(1, 0.8);
  ctx.moveTo(9, -2.5); ctx.lineTo(6.2, -1); ctx.lineTo(9, 0.8);
  ctx.stroke();

  ctx.restore();
  ctx.restore();

  if (player.crownLoose) {
    ctx.save();
    ctx.translate(player.crownX, player.crownY - game.cameraY);
    ctx.rotate(player.crownAngle);
    ctx.beginPath();
    ctx.moveTo(-6.5, 2); ctx.lineTo(-7.5, -5); ctx.lineTo(-3, -1.5);
    ctx.lineTo(0, -7); ctx.lineTo(3, -1.5); ctx.lineTo(7.5, -5); ctx.lineTo(6.5, 2); ctx.closePath();
    ctx.fillStyle = '#fde047'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#1b2234'; ctx.stroke();
    ctx.restore();
  }
}

function drawChargeIndicator(cx, footY) {
  const ratio = Math.min(1, player.chargeTime / MAX_CHARGE_TIME);
  const dir = player.chargeDir;

  ctx.save();
  // Swirling golden charge aura lines gathering around hero!
  if (ratio > 0.25) {
    ctx.strokeStyle = ratio > 0.82 ? 'rgba(255, 42, 85, 0.65)' : 'rgba(253, 224, 71, 0.65)';
    ctx.lineWidth = 2.2;
    for (let k = 0; k < 4; k++) {
      const a = game.worldTime * 8 + (k * Math.PI * 0.5);
      const rad = 28 - ratio * 10;
      ctx.beginPath();
      ctx.arc(cx, footY - 14, rad, a, a + 0.8);
      ctx.stroke();
    }
  }

  const bw = 48, bh = 8.5;
  const bx = cx - bw * 0.5, by = footY + 6;
  roundRectPath(ctx, bx, by, bw, bh, 4);
  ctx.fillStyle = '#17253d'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#1b2234'; ctx.stroke();

  let fillCol = '#4ade80';
  if (ratio > 0.82) fillCol = (Math.floor(game.worldTime * 20) % 2 === 0) ? '#ff2a55' : '#fde047';
  else if (ratio > 0.52) fillCol = '#fb923c';
  else if (ratio > 0.25) fillCol = '#facc15';

  roundRectPath(ctx, bx + 2, by + 2, Math.max(3, (bw - 4) * ratio), bh - 4, 2.5);
  ctx.fillStyle = fillCol; ctx.fill();

  const aimAngle = dir === 0 ? -Math.PI * 0.5 : (dir > 0 ? -Math.PI * 0.30 : -Math.PI * 0.70);
  const dist = 36 + ratio * 12;
  const ax = cx + Math.cos(aimAngle) * dist;
  const ay = (footY - 22) + Math.sin(aimAngle) * dist;

  ctx.translate(ax, ay);
  ctx.rotate(aimAngle + Math.PI * 0.5);
  ctx.beginPath();
  ctx.moveTo(0, -8); ctx.lineTo(6.5, 4); ctx.lineTo(2.4, 4); ctx.lineTo(2.4, 9);
  ctx.lineTo(-2.4, 9); ctx.lineTo(-2.4, 4); ctx.lineTo(-6.5, 4); ctx.closePath();
  ctx.fillStyle = fillCol; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#1b2234'; ctx.stroke();
  ctx.restore();
}

function drawSpeechBubble(cx, footY) {
  if (player.quipTimer <= 0 || !player.quipText) return;
  const alpha = Math.min(1, player.quipTimer * 2.2);
  const bx = Math.max(85, Math.min(WORLD_W - 85, cx));
  const by = footY - (player.animState === 'splat' ? 54 : 62);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '800 11.5px "Baloo 2", sans-serif';
  const tw = ctx.measureText(player.quipText).width;
  const w = Math.max(76, tw + 20), h = 24;
  roundRectPath(ctx, bx - w * 0.5, by - h * 0.5, w, h, 11);
  ctx.fillStyle = '#fffef5'; ctx.fill();
  ctx.lineWidth = 2.2; ctx.strokeStyle = '#1b2234'; ctx.stroke();
  ctx.fillStyle = '#1b2234'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(player.quipText, bx, by + 0.5);
  ctx.restore();
}

function drawHero() {
  const cx = player.x + PW * 0.5;
  const bounceOff = (player.grounded && game.platBounce[player.groundIdx]) ? game.platBounce[player.groundIdx].y : 0;
  const footY = player.y - game.cameraY + bounceOff;
  const f = player.facing;
  const st = player.animState;
  const t = game.worldTime;

  // High-speed motion afterimages!
  for (let i = 0; i < player.trails.length; i++) {
    const tr = player.trails[i];
    const a = (tr.life / tr.maxLife) * 0.7;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = tr.col;
    ctx.beginPath();
    ctx.ellipse(tr.x, tr.y - game.cameraY, 10, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (player.grounded || player.onSlope) {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.30)';
    const sw = st === 'splat' ? 27 : (st === 'charge' ? 19 : 14);
    ctx.beginPath(); ctx.ellipse(cx, footY - 1, sw, 4.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Flowing Red Hero Scarf
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(player.scarf[0].x, player.scarf[0].y - game.cameraY + bounceOff);
  for (let i = 1; i < player.scarf.length; i++) {
    ctx.lineTo(player.scarf[i].x, player.scarf[i].y - game.cameraY);
  }
  ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 9.5; ctx.stroke();
  ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 5.2; ctx.stroke();
  const sEnd = player.scarf[player.scarf.length - 1];
  const sPrev = player.scarf[player.scarf.length - 2];
  ctx.beginPath();
  ctx.moveTo(sPrev.x, sPrev.y - game.cameraY);
  ctx.lineTo(sEnd.x, sEnd.y - game.cameraY);
  ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3.2; ctx.stroke();
  ctx.restore();

  if (st === 'charge') drawChargeIndicator(cx, footY);

  if (st === 'splat') {
    drawHeroSplat(cx, footY, f, t);
    drawSpeechBubble(cx, footY);
    return;
  }
  if (st === 'recover') {
    drawHeroRecover(cx, footY, f, t);
    drawSpeechBubble(cx, footY);
    return;
  }

  ctx.save();
  let jitterX = 0, jitterY = 0;
  if (st === 'charge') {
    const r = Math.min(1, player.chargeTime / MAX_CHARGE_TIME);
    if (r > 0.62) {
      const amp = (r - 0.62) * 7;
      jitterX = (Math.random() - 0.5) * amp;
      jitterY = (Math.random() - 0.5) * amp * 0.5;
    }
  }

  ctx.translate(cx + jitterX, footY + jitterY);

  let bodyRot = 0;
  if (st === 'fall_tumble') {
    ctx.translate(0, -18); ctx.rotate(player.tumbleAngle); ctx.translate(0, 18);
  } else if (st === 'jump_rise' || st === 'takeoff') {
    bodyRot = Math.max(-0.26, Math.min(0.26, player.vx * 0.00058));
  } else if (st === 'slope_slide') {
    bodyRot = -f * 0.44;
  } else if (st === 'wall_bonk') {
    bodyRot = player.bonkDir === 2 ? 0 : -f * 0.28;
  } else if (st === 'walk') {
    bodyRot = f * 0.09;
  } else if (st === 'fall_panic') {
    bodyRot = Math.sin(t * 28) * 0.16;
  }
  ctx.rotate(bodyRot);
  ctx.scale(player.sx * f, player.sy);

  const chargeR = st === 'charge' ? Math.min(1, player.chargeTime / MAX_CHARGE_TIME) : 0;
  let hipY = -12, torsoLean = 0;
  let legLAng = 0, legRAng = 0, legLY = 0, legRY = 0;
  let armLAng = 0.2, armRAng = -0.2;
  let headBob = 0, hairLift = 0;

  if (st === 'idle') {
    const breathe = Math.sin(t * 4.2);
    hipY = -12 + breathe * 0.8; headBob = breathe * 1.1;
    armLAng = 0.25 + breathe * 0.06; armRAng = -0.25 - breathe * 0.06;
  } else if (st === 'walk') {
    const w = Math.sin(player.walkPhase);
    hipY = -12 - Math.abs(w) * 2.2;
    legLAng = w * 0.65; legRAng = -w * 0.65;
    armLAng = -w * 0.75; armRAng = w * 0.75;
    headBob = -Math.abs(w) * 1.4;
  } else if (st === 'charge') {
    hipY = -12 + chargeR * 4.8;
    torsoLean = 0.20 + chargeR * 0.28;
    legLAng = -0.38 - chargeR * 0.36; legRAng = 0.38 + chargeR * 0.36;
    armLAng = -0.95 - chargeR * 0.68; armRAng = -0.75 - chargeR * 0.68;
    headBob = 1.6 + chargeR * 2.4;
  } else if (st === 'takeoff' || st === 'jump_rise') {
    hipY = -14; torsoLean = -0.09;
    legRAng = -0.72; legRY = -4.2; legLAng = 0.45; legLY = 2;
    armRAng = -2.62; armLAng = 0.88; hairLift = -0.25;
  } else if (st === 'apex') {
    hipY = -15;
    legLAng = -0.45; legLY = -2.5; legRAng = -0.55; legRY = -3;
    armLAng = -1.45; armRAng = -1.78; hairLift = 0.18;
  } else if (st === 'fall_normal') {
    hipY = -13;
    legLAng = 0.22 + Math.sin(t * 14) * 0.14; legRAng = -0.18 - Math.sin(t * 14) * 0.14;
    armLAng = -2.1 + Math.sin(t * 12) * 0.2; armRAng = -1.9 - Math.sin(t * 12) * 0.2;
    hairLift = 0.48;
  } else if (st === 'fall_panic' || st === 'fall_tumble') {
    hipY = -13;
    legLAng = Math.sin(t * 36) * 0.94; legRAng = -Math.sin(t * 36) * 0.94;
    armLAng = -2.38 + Math.sin(t * 40) * 1.0; armRAng = -2.38 + Math.cos(t * 40) * 1.0;
    hairLift = 1.15;
  } else if (st === 'wall_bonk') {
    hipY = -12; torsoLean = -0.3;
    legLAng = -0.42; legRAng = 0.38; armLAng = -1.1; armRAng = -2.0; hairLift = 0.45;
  } else if (st === 'slope_slide') {
    hipY = -9; torsoLean = -0.24;
    legLAng = -0.88; legLY = -1; legRAng = -0.65; legRY = 1;
    armLAng = -2.25 + Math.sin(t * 25) * 0.58; armRAng = -1.5 - Math.sin(t * 25) * 0.58;
    hairLift = 0.38;
  } else if (st === 'land_soft' || st === 'land_heavy') {
    const heavy = st === 'land_heavy';
    hipY = heavy ? -7.5 : -10; torsoLean = heavy ? 0.36 : 0.14;
    legLAng = heavy ? -0.58 : -0.25; legRAng = heavy ? 0.58 : 0.25;
    armLAng = heavy ? 0.68 : -0.45; armRAng = heavy ? -0.88 : 0.35;
    headBob = heavy ? 3 : 1.5;
  } else if (st === 'victory') {
    const hop = Math.abs(Math.sin(t * 9)) * 11;
    hipY = -12 - hop;
    legLAng = -0.28; legRAng = 0.28;
    armLAng = -2.68 + Math.sin(t * 14) * 0.22; armRAng = -2.68 - Math.sin(t * 14) * 0.22;
    headBob = -hop * 0.15;
  }

  drawLimbArm(ctx, -4, hipY - 10, armLAng, '#ea580c', '#ffdbac');
  drawLimbLeg(ctx, -4, hipY + legLY, legLAng, '#1d4ed8', '#dc2626');

  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(torsoLean);

  roundRectPath(ctx, -9.5, -3, 19, 8.5, 3.5);
  ctx.fillStyle = '#2563eb'; ctx.fill(); ctx.lineWidth = 2.4; ctx.strokeStyle = '#1b2234'; ctx.stroke();

  roundRectPath(ctx, -10.5, -16, 21, 15.5, 6);
  ctx.fillStyle = '#ff6b2b'; ctx.fill();
  ctx.fillStyle = '#fde047'; ctx.fillRect(-9.2, -9.5, 18.4, 4);
  roundRectPath(ctx, -10.5, -16, 21, 15.5, 6);
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#1b2234'; ctx.stroke();

  ctx.save();
  ctx.translate(1, -25.5 + headBob);
  if (st === 'charge') ctx.rotate(player.chargeDir === 0 ? -0.16 : 0.08);

  ctx.beginPath(); ctx.arc(0, 0, 11.2, 0, Math.PI * 2);
  ctx.fillStyle = '#ffdbac'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#1b2234'; ctx.stroke();

  if (st === 'charge' && chargeR > 0.48) {
    ctx.fillStyle = `rgba(239, 68, 68, ${(chargeR - 0.42) * 0.75})`;
    ctx.beginPath(); ctx.ellipse(5.5, 3.5, 3.6, 2.3, 0, 0, Math.PI * 2); ctx.fill();
  }

  if (player.bumpTimer > 0) {
    ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(5.5, -10.5, 3.8, Math.PI * 0.9, Math.PI * 2.1); ctx.fill(); ctx.stroke();
  }

  const hUp = hairLift * 6.8;
  ctx.beginPath();
  ctx.moveTo(-10.5, -2.5); ctx.lineTo(-13.5, -11.5 - hUp * 0.6); ctx.lineTo(-5.5, -8.5 - hUp * 0.4);
  ctx.lineTo(-2.5, -17.5 - hUp); ctx.lineTo(3.5, -10.5 - hUp * 0.6); ctx.lineTo(9.5, -15.5 - hUp * 0.8);
  ctx.lineTo(10.5, -5.5); ctx.quadraticCurveTo(0, -9.5, -10.5, -2.5); ctx.closePath();
  ctx.fillStyle = '#1e293b'; ctx.fill(); ctx.lineWidth = 2.2; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1b2234'; ctx.stroke();

  if (!player.crownLoose) {
    ctx.save();
    ctx.translate(-1, -13.5 - hUp * 0.55); ctx.rotate(-0.12);
    ctx.beginPath();
    ctx.moveTo(-6.5, 2); ctx.lineTo(-7.5, -5); ctx.lineTo(-3, -1.5);
    ctx.lineTo(0, -7); ctx.lineTo(3, -1.5); ctx.lineTo(7.5, -5); ctx.lineTo(6.5, 2); ctx.closePath();
    ctx.fillStyle = '#fde047'; ctx.fill(); ctx.lineWidth = 1.9; ctx.strokeStyle = '#1b2234'; ctx.stroke();
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(0, -0.5, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  drawHeroFace(ctx, st, chargeR);

  ctx.restore();
  ctx.restore();

  drawLimbLeg(ctx, 4, hipY + legRY, legRAng, '#2563eb', '#ef4444');
  drawLimbArm(ctx, 4.5, hipY - 10, armRAng, '#ff6b2b', '#ffdbac');
  ctx.restore();

  // Screaming text trailing above hero during panic freefall!
  if (st === 'fall_panic' || st === 'fall_tumble') {
    drawSoftText('Á Á Á!!', cx + Math.sin(t * 20) * 6, footY - 54, '800 13px "Coiny", sans-serif', '#fef08a', 'center');
  }
  drawSpeechBubble(cx, footY);
}

/* =======================================================================
   5. PARTICLES, COMIC STARBURSTS & MINIMAP
   ======================================================================= */
function drawParticlesAndFX() {
  if (player.animState === 'fall_panic' || player.animState === 'fall_tumble') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const lx = WALL_L + 18 + ((i * 59 + Math.floor(game.worldTime * 120)) % (WALL_R - WALL_L - 36));
      const ly = ((i * 77 - game.worldTime * 900) % VIEW_H + VIEW_H) % VIEW_H;
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx, ly + 44); ctx.stroke();
    }
    ctx.restore();
  }

  const stage = STAGES[game.stageIdx];
  if (stage.theme === 'rain' || stage.theme === 'storm') {
    ctx.save();
    ctx.strokeStyle = stage.theme === 'storm' ? 'rgba(186, 230, 253, 0.36)' : 'rgba(224, 242, 254, 0.42)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < game.bgRain.length; i++) {
      const r = game.bgRain[i];
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x + (game.currentWind * 0.03 - 3), r.y + r.len);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const sy = p.y - game.cameraY;
    if (sy < -40 || sy > VIEW_H + 40) continue;
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.kind === 'ring') {
      ctx.strokeStyle = p.color; ctx.lineWidth = 3.5 * alpha;
      ctx.beginPath(); ctx.ellipse(p.x, sy, p.r, p.r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (p.kind === 'sweat') {
      ctx.fillStyle = p.color; ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(p.x, sy, p.r * 0.75, p.r * 1.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (p.kind === 'confetti') {
      ctx.fillStyle = p.color; ctx.fillRect(p.x - p.r, sy - p.r * 0.6, p.r * 2, p.r * 1.2);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, sy, p.r * (0.4 + 0.6 * alpha), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  for (let i = 0; i < starbursts.length; i++) {
    const s = starbursts[i];
    const sy = s.y - game.cameraY;
    const alpha = Math.min(1, (s.life / s.maxLife) * 2.2);
    const pop = 1 + Math.sin(Math.min(1, (1 - s.life / s.maxLife) * 4) * Math.PI) * 0.22;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(s.x, sy); ctx.rotate(s.rot); ctx.scale(s.scale * pop, s.scale * pop);
    ctx.beginPath();
    const spikes = 10;
    for (let k = 0; k < spikes * 2; k++) {
      const rad = k % 2 === 0 ? 28 : 16;
      const ang = (Math.PI * k) / spikes;
      const px = Math.cos(ang) * rad * 1.38;
      const py = Math.sin(ang) * rad * 0.85;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = '#ffe600'; ctx.fill();
    ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1b2234'; ctx.stroke();
    drawSoftText(s.text, 0, 1, '800 13px "Coiny", "Baloo 2", sans-serif', '#dc2626', 'center');
    ctx.restore();
  }
}

function drawAltitudeMinimap(stage) {
  const barW = 14, barH = VIEW_H - 64;
  const bx = WALL_R - barW - 8, by = 32;
  const goalPlat = stage.platforms[stage.platforms.length - 1];
  const topY = -goalPlat.y;

  ctx.save();
  roundRectPath(ctx, bx, by, barW, barH, 7);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.58)'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'; ctx.stroke();

  const curRatio = Math.max(0, Math.min(1, -player.y / Math.max(1, topY)));
  const fillH = Math.max(4, curRatio * (barH - 6));
  roundRectPath(ctx, bx + 3, by + barH - 3 - fillH, barW - 6, fillH, 4);
  ctx.fillStyle = '#4ade80'; ctx.fill();

  const bestRatio = Math.max(0, Math.min(1, game.bestAltPx / Math.max(1, topY)));
  const bestPy = by + barH - 3 - bestRatio * (barH - 6);
  ctx.fillStyle = '#fde047'; ctx.fillRect(bx - 2, bestPy - 1.5, barW + 4, 3);

  const pPy = by + barH - 3 - curRatio * (barH - 6);
  ctx.fillStyle = '#ff6b2b'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(bx + barW * 0.5, pPy, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  drawMiniStar(ctx, bx + barW * 0.5, by - 4, 7.5, '#fde047');

  // Collectible star progress chip (top-left)
  if (game.stageCollectibles.length > 0) {
    roundRectPath(ctx, WALL_L + 8, 10, 74, 24, 12);
    ctx.fillStyle = 'rgba(23, 37, 61, 0.78)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#1b2234'; ctx.stroke();
    drawSoftText(`★ ${game.starsGot}/${game.stageCollectibles.length}`, WALL_L + 45, 22, '800 12px "Coiny", sans-serif', '#fde047', 'center');
  }

  if (stage.windZones.length > 0 && Math.abs(game.currentWind) > 25) {
    const dir = game.currentWind > 0 ? 1 : -1;
    const strong = Math.abs(game.currentWind) > 190;
    const label = dir > 0
      ? (strong ? '💨 GIÓ MẠNH ▶▶▶' : '💨 Gió thổi ▶')
      : (strong ? '◀◀◀ GIÓ MẠNH 💨' : '◀ Gió thổi 💨');
    roundRectPath(ctx, WORLD_W * 0.5 - 88, 12, 176, 26, 13);
    ctx.fillStyle = strong ? 'rgba(220, 38, 38, 0.85)' : 'rgba(2, 132, 199, 0.82)';
    ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = '#1b2234'; ctx.stroke();
    drawSoftText(label, WORLD_W * 0.5, 25, '800 12.5px "Coiny", "Baloo 2", sans-serif', '#fffbeb', 'center');
  }
  ctx.restore();
}

function render() {
  const stage = STAGES[game.stageIdx];

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.translate(renderOffX, renderOffY);
  ctx.scale(renderScale, renderScale);

  ctx.beginPath(); ctx.rect(0, 0, WORLD_W, VIEW_H); ctx.clip();

  if (game.shakeTimer > 0 && game.shakeMag > 0) {
    ctx.translate((Math.random() - 0.5) * game.shakeMag * 2, (Math.random() - 0.5) * game.shakeMag * 2);
  }

  drawBackground(stage);
  drawPlatforms(stage);
  drawCollectibles();
  drawHero();
  drawParticlesAndFX();
  drawSideWalls(stage);
  drawAltitudeMinimap(stage);

  ctx.restore();
}
