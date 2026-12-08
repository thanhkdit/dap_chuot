'use strict';

/* -------------------------------------------------------------------
   11. ĐỒ HỌA VECTOR CANVAS 2D HOẠT HÌNH XÓM TRỌ 2000 (TỐI ƯU 60FPS)
   ------------------------------------------------------------------- */
function render() {
  const w = state.width;
  const h = state.height;
  const { marginX, dividerW, laneW, wallH, laneLefts, laneCenters } = state.layout;

  ctx.save();

  // Rung sân chơi khi đập trúng hoặc nổ bom
  if (state.shakeTime > 0) {
    ctx.translate(
      (Math.random() - 0.5) * 2 * state.shakePower,
      (Math.random() - 0.5) * 2 * state.shakePower
    );
  }

  // 1) Dán toàn bộ sân nền tĩnh từ Offscreen Canvas trong 1 lệnh drawImage duy nhất!
  if (bgCache.width > 0 && bgCache.height > 0) {
    ctx.drawImage(bgCache, 0, 0, w, h);
  }

  // 2) Sọc tốc độ trôi nhẹ dọc 4 làn (batch fillRect nhẹ, không tạo gradient)
  const scrollOff = (state.elapsed * 135 * state.speedMult) % 48;
  const lineEndY = h * (state.controlMode === 'mouse' ? MOUSE_ESCAPE_LINE_Y - 0.02 : 0.72);
  ctx.fillStyle = 'rgba(180, 83, 9, 0.10)';
  for (let i = 0; i < NUM_LANES; i++) {
    const lx = laneLefts[i] + 8;
    const lw = laneW - 16;
    for (let y = wallH + scrollOff; y < h; y += 48) {
      ctx.fillRect(lx, y, lw, 5);
    }
  }
  // Vạch kẻ trắng mờ giữa làn (1 path batch cho cả 4 làn)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 14]);
  ctx.beginPath();
  for (let i = 0; i < NUM_LANES; i++) {
    const cx = laneCenters[i];
    ctx.moveTo(cx, wallH + 10);
    ctx.lineTo(cx, lineEndY);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // 3) Vẽ Vùng đích (Mode Bàn phím) HOẶC Vạch Thoát đỏ (Mode Dùng Chuột)
  if (state.controlMode === 'keyboard') {
    drawKeyboardHitZones(h, laneW);
  } else {
    drawMouseEscapeLine(w, h, marginX, dividerW, laneW);
  }

  // 4) Khói bụi từ hang chuột
  for (let i = 0; i < state.holePuffs.length; i++) {
    const p = state.holePuffs[i];
    const prog = 1 - p.life / p.maxLife;
    const cx = laneCenters[p.lane];
    ctx.save();
    ctx.globalAlpha = 1 - prog;
    ctx.fillStyle = p.isBomb ? '#ff5252' : '#fff8dc';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2;
    const r = 7 + prog * 15;
    ctx.beginPath();
    ctx.arc(cx - 10 * prog, wallH + 6, r * 0.65, 0, Math.PI * 2);
    ctx.arc(cx + 10 * prog, wallH + 6, r * 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 5) Vẽ chuột bị đập bẹp dúm (mắt xoắn ốc + lè lưỡi + sao quay)
  for (let i = 0; i < state.squashed.length; i++) {
    drawSquashedMouse(state.squashed[i], laneW);
  }

  // 6) Vẽ đàn chuột đang chạy (sắp xếp từ trên xuống dưới)
  if (state.mice.length > 1) state.mice.sort((a, b) => a.y - b.y);
  for (let i = 0; i < state.mice.length; i++) {
    const m = state.mice[i];
    const isHovered = state.controlMode === 'mouse' && state.cursor.hoverTarget === m;
    drawRunningMouse(m, laneW, isHovered);
  }

  // 7) Vẽ sóng xung kích khi đập
  for (let i = 0; i < state.shockwaves.length; i++) {
    const sw = state.shockwaves[i];
    ctx.save();
    ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
    ctx.strokeStyle = sw.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 8) Vẽ Vũ khí hoạt hình (4 Búa/Dép ở đáy cho Mode Phím)
  if (state.controlMode === 'keyboard') {
    for (let i = 0; i < NUM_LANES; i++) {
      drawLaneMallet(i, laneW);
    }
  }

  // 9) Hạt nổ sao & khói cam đỏ
  drawParticles();

  // 10) Chữ Comic nổ gai ('BỐP!', 'CHÁT!', 'HỤT!', 'BÙM!')
  drawPopups();

  // 11) Vẽ Vũ khí con trỏ chuột lên trên cùng (Mode Dùng Chuột)
  if (state.controlMode === 'mouse' && state.screen === 'playing' && state.cursor.visible) {
    drawCursorMallet();
  }

  // 12) Nháy viền đỏ khi mất tim / xanh khi hồi máu
  if (state.damageFlash > 0) {
    ctx.fillStyle = `rgba(255, 25, 45, ${state.damageFlash * 0.58})`;
    ctx.fillRect(0, 0, w, h);
  }
  if (state.healFlash > 0) {
    ctx.fillStyle = `rgba(56, 230, 80, ${state.healFlash * 0.40})`;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.restore();
}

function drawKeyboardHitZones(h, laneW) {
  const cfg = DIFFICULTIES[state.difficulty];
  const halfVisual = Math.min(0.115, cfg.hitWindowHalf * 0.82);
  const topY = h * (HIT_CENTER_Y - halfVisual);
  const botY = h * (HIT_CENTER_Y + halfVisual);
  const zoneH = botY - topY;
  const centerY = h * HIT_CENTER_Y;

  const minY = HIT_CENTER_Y - cfg.hitWindowHalf;
  const maxY = HIT_CENTER_Y + cfg.hitWindowHalf;

  for (let i = 0; i < NUM_LANES; i++) {
    const lx = getLaneLeft(i);
    const cx = lx + laneW * 0.5;
    const laneObj = state.lanes[i];

    let goodReady = false;
    let bombReady = false;
    for (let j = 0; j < state.mice.length; j++) {
      const m = state.mice[j];
      if (m.lane === i && m.y >= minY && m.y <= maxY) {
        if (m.type === 'bomb') bombReady = true;
        else goodReady = true;
      }
    }

    let bg = 'rgba(255, 248, 196, 0.42)';
    if (laneObj.hitFlash > 0) bg = 'rgba(100, 255, 110, 0.66)';
    else if (laneObj.hitFlash < 0) bg = 'rgba(255, 65, 85, 0.64)';
    else if (bombReady && !goodReady) bg = 'rgba(255, 45, 70, 0.42)';
    else if (goodReady) bg = 'rgba(255, 236, 64, 0.62)';

    ctx.fillStyle = bg;
    ctx.fillRect(lx + 1.5, topY, laneW - 3, zoneH);

    // Thanh viền màu trên & dưới vùng đích
    ctx.fillStyle = LANE_COLORS[i];
    ctx.fillRect(lx + 1.5, topY, laneW - 3, 5);
    ctx.fillRect(lx + 1.5, botY - 5, laneW - 3, 5);

    ctx.strokeStyle = '#1a120b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(lx, topY); ctx.lineTo(lx + laneW, topY);
    ctx.moveTo(lx, botY); ctx.lineTo(lx + laneW, botY);
    ctx.stroke();

    // Đích ngắm tròn bóng loáng + chữ phím D/F/J/K nổi rõ
    const rx = Math.min(laneW * 0.36, 40);
    const ry = Math.min(zoneH * 0.34, 24);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, centerY, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = laneObj.held ? LANE_COLORS[i] : 'rgba(255, 255, 255, 0.72)';
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#1a120b';
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx, centerY, rx * 0.64, ry * 0.64, 0, 0, Math.PI * 2);
    ctx.strokeStyle = LANE_COLORS[i];
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = laneObj.held ? '#ffffff' : 'rgba(27, 34, 52, 0.55)';
    ctx.font = `800 ${Math.max(14, Math.floor(laneW * 0.23))}px Coiny, "Baloo 2", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(KEY_LABELS[i], cx, centerY + 1);
    ctx.restore();
  }
}

// Vạch đỏ cảnh báo "VẠCH THOÁT" cho Chế độ Dùng Chuột
function drawMouseEscapeLine(w, h, marginX, dividerW, laneW) {
  const lineY = h * MOUSE_ESCAPE_LINE_Y;
  const zoneH = h - lineY;

  // Vùng nguy hiểm sọc chéo đỏ vàng phía dưới vạch thoát
  ctx.save();
  ctx.fillStyle = 'rgba(220, 38, 38, 0.30)';
  ctx.fillRect(marginX, lineY, w - marginX * 2, zoneH);

  // Thanh sọc đỏ-vàng cảnh báo
  const stripeH = 11;
  ctx.beginPath();
  ctx.rect(marginX, lineY - stripeH / 2, w - marginX * 2, stripeH);
  ctx.clip();

  ctx.fillStyle = '#ef4444';
  ctx.fillRect(marginX, lineY - stripeH / 2, w - marginX * 2, stripeH);

  ctx.fillStyle = '#fde047';
  const shift = (state.elapsed * 40) % 28;
  for (let x = marginX - 28 + shift; x < w; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, lineY - stripeH / 2);
    ctx.lineTo(x + 14, lineY - stripeH / 2);
    ctx.lineTo(x + 6, lineY + stripeH / 2);
    ctx.lineTo(x - 8, lineY + stripeH / 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Viền đen trên/dưới vạch cảnh báo
  ctx.strokeStyle = '#1a120b';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(marginX, lineY - 5.5, w - marginX * 2, 11);

  // Nhãn nổi "⚠️ VẠCH THOÁT — KHÔNG ĐỂ CHUỘT VƯỢT QUA!"
  const pillW = Math.min(w - 50, 260);
  const pillX = (w - pillW) * 0.5;
  const pillY = lineY + (zoneH - 22) * 0.5 + 3;

  ctx.fillStyle = '#dc2626';
  ctx.strokeStyle = '#1a120b';
  ctx.lineWidth = 2.5;
  roundRectPath(ctx, pillX, pillY, pillW, 22, 11);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fff59d';
  ctx.font = '800 12px Coiny, "Baloo 2", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('⚠️ VẠCH THOÁT (BOM QUA AN TOÀN) ⚠️', w * 0.5, pillY + 11.5);
}

/* -------------------------------------------------------------------
   VẼ 4 LOẠI CHUỘT HOẠT HÌNH XÓM TRỌ 2000 (2-TONE VECTOR — KHÔNG GRADIENT / CLIP)
   ------------------------------------------------------------------- */
function drawRunningMouse(m, laneW, isHovered) {
  const pos = getMouseScreenPos(m);
  const cx = pos.x;
  const cy = pos.y;
  const s = pos.radius;
  const runSin = Math.sin(m.animPhase);
  const runCos = Math.cos(m.animPhase);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(runSin * 0.08);

  // Vòng sáng ngắm khi đưa vũ khí chuột lên trên (Mode Dùng Chuột)
  if (isHovered) {
    ctx.beginPath();
    ctx.arc(0, 0, s * 1.32, 0, Math.PI * 2);
    ctx.fillStyle = m.type === 'bomb' ? 'rgba(255, 40, 40, 0.34)' : 'rgba(255, 240, 60, 0.36)';
    ctx.fill();
    ctx.strokeStyle = m.type === 'bomb' ? '#ef4444' : '#facc15';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Hiệu ứng đặc trưng phía sau từng loại chuột
  if (m.type === 'ninja') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let k = -1; k <= 1; k++) {
      const sx = k * s * 0.52;
      const len = s * (1.2 + (k === 0 ? 0.5 : 0.15));
      ctx.moveTo(sx, -s * 0.82);
      ctx.lineTo(sx, -s * 0.82 - len);
    }
    ctx.stroke();
  } else if (m.type === 'bomb') {
    const pulse = 0.5 + 0.5 * Math.sin(m.age * 24);
    ctx.beginPath();
    ctx.arc(0, 0, s * (1.24 + pulse * 0.14), 0, Math.PI * 2);
    ctx.fillStyle = `rgba(239, 68, 68, ${0.18 + pulse * 0.22})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(239, 68, 68, ${0.65 + pulse * 0.35})`;
    ctx.lineWidth = 2.8;
    ctx.stroke();
  } else if (m.type === 'gold') {
    ctx.beginPath();
    ctx.arc(0, 0, s * 1.24, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.34)';
    ctx.fill();
  }

  // Bóng đổ trên nền sân
  ctx.fillStyle = 'rgba(27, 34, 52, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.15, s * 0.82, s * 0.96, 0, 0, Math.PI * 2);
  ctx.fill();

  // Đuôi ngoe nguẩy phía trên
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 5.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.84);
  ctx.quadraticCurveTo(runSin * s * 0.72, -s * 1.35, -runSin * s * 0.45, -s * 1.72);
  ctx.stroke();
  ctx.strokeStyle = m.type === 'gold' ? '#fbbf24' : (m.type === 'bomb' ? '#475569' : '#f472b6');
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // 4 Bàn chân guồng nhanh
  const pawCol = m.type === 'gold' ? '#f59e0b' : (m.type === 'bomb' ? '#334155' : '#fda4af');
  drawPaw(-s * 0.68, -s * 0.34 + runSin * 6, s * 0.22, pawCol);
  drawPaw( s * 0.68, -s * 0.34 - runSin * 6, s * 0.22, pawCol);
  drawPaw(-s * 0.64,  s * 0.42 - runSin * 6, s * 0.22, pawCol);
  drawPaw( s * 0.64,  s * 0.42 + runSin * 6, s * 0.22, pawCol);

  // Màu thân phẳng 2-tông sáng rực kiểu flappy-boy / bomberman (ZERO createRadialGradient!)
  let bodyCol = '#cbd5e1', shadeCol = '#94a3b8', hiCol = '#f1f5f9', earIn = '#fda4af';
  if (m.type === 'ninja') { bodyCol = '#ef4444'; shadeCol = '#dc2626'; hiCol = '#fca5a5'; earIn = '#fecaca'; }
  else if (m.type === 'gold') { bodyCol = '#facc15'; shadeCol = '#eab308'; hiCol = '#fef9c3'; earIn = '#fffbeb'; }
  else if (m.type === 'bomb') { bodyCol = '#1e293b'; shadeCol = '#0f172a'; hiCol = '#475569'; earIn = '#ef4444'; }

  ctx.fillStyle = bodyCol;
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.78, s * 0.98, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Mảng sáng cartoon trên lưng
  ctx.fillStyle = hiCol;
  ctx.beginPath();
  ctx.ellipse(-s * 0.16, -s * 0.22, s * 0.30, s * 0.42, -0.22, 0, Math.PI * 2);
  ctx.fill();

  // Đôi tai tròn lớn
  for (let side = -1; side <= 1; side += 2) {
    ctx.fillStyle = shadeCol;
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(side * s * 0.62, s * 0.10, s * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = earIn;
    ctx.beginPath();
    ctx.arc(side * s * 0.62, s * 0.11, s * 0.19, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- PHỤ KIỆN ĐẶC TRƯNG CỦA TỪNG LOẠI CHUỘT ---
  if (m.type === 'ninja') {
    // Dây băng đô vàng-đỏ bay phấp phới
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-s * 0.12, -s * 0.12);
    ctx.quadraticCurveTo(-s * 0.55, -s * 0.95, -s * 0.35 + runCos * 7, -s * 1.46);
    ctx.moveTo(s * 0.12, -s * 0.12);
    ctx.quadraticCurveTo(s * 0.55, -s * 0.95, s * 0.38 + runSin * 7, -s * 1.36);
    ctx.stroke();

    // Băng đô vàng + tấm kim loại ninja
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.2;
    roundRectPath(ctx, -s * 0.68, s * 0.14, s * 1.36, s * 0.26, 4);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    roundRectPath(ctx, -s * 0.28, s * 0.16, s * 0.56, s * 0.22, 3);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(0, s * 0.27, s * 0.08, 0, Math.PI * 2);
    ctx.fill();
  } else if (m.type === 'gold') {
    // Vương miện vàng gắn ngọc ruby
    ctx.fillStyle = '#ffae00';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-s * 0.38, 0);
    ctx.lineTo(-s * 0.44, -s * 0.42);
    ctx.lineTo(-s * 0.16, -s * 0.20);
    ctx.lineTo(0, -s * 0.50);
    ctx.lineTo(s * 0.16, -s * 0.20);
    ctx.lineTo(s * 0.44, -s * 0.42);
    ctx.lineTo(s * 0.38, 0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, -s * 0.13, s * 0.09, 0, Math.PI * 2);
    ctx.fill();

    const glint = 0.5 + 0.5 * Math.sin(m.age * 16);
    drawMiniStar(s * 0.66, -s * 0.56, 4.5 + glint * 4, '#ffffff', '#d97706');
    drawMiniStar(-s * 0.62, s * 0.55, 3 + (1 - glint) * 3, '#fff9c4', '#d97706');
  } else if (m.type === 'bomb') {
    // Quả bom TNT đen trên lưng (flat 2-tone + highlight, ZERO radialGradient & ZERO ctx.clip)
    const br = s * 0.54;
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, -s * 0.30, br, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(-br * 0.28, -s * 0.42, br * 0.26, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ff3b3b';
    ctx.font = `800 ${Math.max(9, Math.floor(s * 0.38))}px Coiny, "Baloo 2", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TNT', 0, -s * 0.28);

    // Dây cháy xèo xèo + tia lửa
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.30 - br);
    ctx.quadraticCurveTo(s * 0.34, -s * 1.18, s * 0.55, -s * 0.96);
    ctx.stroke();

    const sparkR = 4.4 + Math.sin(m.age * 42) * 2.2;
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(s * 0.55, -s * 0.96, sparkR + 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(s * 0.55, -s * 0.96, sparkR * 0.72, 0, Math.PI * 2);
    ctx.fill();

    // Mũ bảo hộ vàng có sọc cảnh báo đen (vẽ trực tiếp, không dùng ctx.clip!)
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, s * 0.28, s * 0.62, s * 0.32, 0, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = Math.max(2.6, s * 0.11);
    ctx.beginPath();
    ctx.moveTo(-s * 0.28, s * 0.02); ctx.lineTo(-s * 0.38, s * 0.26);
    ctx.moveTo(0, -s * 0.02);        ctx.lineTo(-s * 0.10, s * 0.26);
    ctx.moveTo(s * 0.28, s * 0.02);  ctx.lineTo(s * 0.18, s * 0.26);
    ctx.stroke();
  }

  // Đôi mắt hoạt hình trắng to biểu cảm hướng xuống dưới
  const eyeY = s * 0.54;
  const eyeX = s * 0.27;
  for (let side = -1; side <= 1; side += 2) {
    ctx.fillStyle = m.type === 'bomb' ? '#ff2e4c' : '#ffffff';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(side * eyeX, eyeY, s * 0.17, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = m.type === 'bomb' ? '#fef08a' : '#1b2234';
    ctx.beginPath();
    ctx.arc(side * eyeX, eyeY + s * 0.04, s * 0.085, 0, Math.PI * 2);
    ctx.fill();
  }

  // Lông mày sắc lẹm cho Chuột Ninja
  if (m.type === 'ninja') {
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-eyeX - 5, eyeY - 7); ctx.lineTo(-eyeX + 4, eyeY - 2);
    ctx.moveTo(eyeX + 5, eyeY - 7);  ctx.lineTo(eyeX - 4, eyeY - 2);
    ctx.stroke();
  }

  // Hai chiếc răng thỏ nhô ra cực dễ thương (cho Chuột Xám & Chuột Vàng)
  if (m.type === 'normal' || m.type === 'gold') {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 1.6;
    ctx.fillRect(-s * 0.14, s * 0.88, s * 0.13, s * 0.20);
    ctx.strokeRect(-s * 0.14, s * 0.88, s * 0.13, s * 0.20);
    ctx.fillRect(s * 0.01, s * 0.88, s * 0.13, s * 0.20);
    ctx.strokeRect(s * 0.01, s * 0.88, s * 0.13, s * 0.20);
  }

  // Râu vểnh rung theo nhịp chạy
  const wVib = Math.sin(m.age * 32) * 2.4;
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let side = -1; side <= 1; side += 2) {
    ctx.moveTo(side * s * 0.24, s * 0.78);
    ctx.lineTo(side * s * 0.86, s * 0.72 + wVib);
    ctx.moveTo(side * s * 0.24, s * 0.86);
    ctx.lineTo(side * s * 0.84, s * 0.96 - wVib);
  }
  ctx.stroke();

  // Mũi đỏ bóng loáng
  ctx.fillStyle = m.type === 'gold' ? '#f97316' : '#ef4444';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, s * 0.90, s * 0.18, s * 0.13, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  ctx.restore();
}

function drawPaw(x, y, r, color) {
  ctx.fillStyle = color;
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
}

// Chuột bị đập bẹp dúm với mắt chữ X / xoắn ốc, lè lưỡi hồng & sao quay!
function drawSquashedMouse(s, laneW) {
  const alpha = Math.min(1, (s.life / s.maxLife) * 1.35);
  const r = Math.min(laneW * 0.36, 36);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(s.x, s.y);

  let fill = '#cbd5e1';
  if (s.type === 'ninja') fill = '#ef4444';
  else if (s.type === 'gold') fill = '#facc15';

  // Thân bẹp dí như bánh kếp
  ctx.fillStyle = fill;
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 4, r * 1.18, r * 0.48, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Đôi tai bẹp hai bên
  for (let side = -1; side <= 1; side += 2) {
    ctx.beginPath();
    ctx.ellipse(side * r * 0.95, 2, r * 0.25, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }

  // Lè lưỡi hồng hài hước
  ctx.fillStyle = '#fb7185';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(4, 15, 5.5, 6.5, 0.2, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Đôi mắt xoắn chữ X hoạt hình siêu nhẹ
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let side = -1; side <= 1; side += 2) {
    const ex = side * 11;
    ctx.moveTo(ex - 4.5, 0); ctx.lineTo(ex + 4.5, 8);
    ctx.moveTo(ex + 4.5, 0); ctx.lineTo(ex - 4.5, 8);
  }
  ctx.stroke();

  // 3 Ngôi sao vàng quay tròn trên đầu
  for (let k = 0; k < 3; k++) {
    const ang = s.starAngle + (k * Math.PI * 2) / 3;
    const sx = Math.cos(ang) * (r * 0.74);
    const sy = -15 + Math.sin(ang) * 7;
    drawMiniStar(sx, sy, 6.5, '#ffea00', '#1b2234');
  }

  ctx.restore();
}

/* -------------------------------------------------------------------
   VẼ VŨ KHÍ TỪ OFFSCREEN SPRITE CACHE (1 LỆNH drawImage — SIÊU MƯỢT!)
   ------------------------------------------------------------------- */
function drawMalletGraphic(scale, stunned) {
  const sprite = state.weapon === 'sandal' ? weaponSprites.sandal : weaponSprites.mallet;
  if (!sprite) return;
  ctx.save();
  ctx.scale(scale, scale);
  if (stunned) ctx.globalAlpha = 0.62;
  // Pivot gốc của sprite là (64, 128) với kích thước logic 128x148
  ctx.drawImage(sprite, -64, -128, 128, 148);
  ctx.restore();
}

// Vũ khí ở đáy 4 cột (Mode Bàn phím)
function drawLaneMallet(laneIndex, laneW) {
  const laneObj = state.lanes[laneIndex];
  const cx = state.layout.laneCenters[laneIndex];
  const cy = state.height * HIT_CENTER_Y;
  const scale = Math.min(laneW / 122, 1.02);

  const pivotX = cx + laneW * 0.34;
  const pivotY = cy + 25 * scale;

  let angle = 0.62 + Math.sin(state.elapsed * 4.2 + laneIndex) * 0.04;
  let smear = 0;

  if (laneObj.swingTimer > 0) {
    const p = 1 - laneObj.swingTimer / laneObj.swingDur;
    if (p < 0.28) {
      const t = p / 0.28;
      angle = 0.62 - t * 1.44;
      smear = t;
    } else if (p < 0.55) {
      angle = -0.82;
      smear = 1 - (p - 0.28) / 0.27;
    } else {
      angle = -0.82 + ((p - 0.55) / 0.45) * 1.44;
    }
  }

  ctx.save();
  if (smear > 0.15) {
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.strokeStyle = `rgba(255, 255, 255, ${smear * 0.72})`;
    ctx.lineWidth = 14 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 56 * scale, -Math.PI * 0.92, -Math.PI * 0.42);
    ctx.stroke();
    ctx.restore();
  }

  const jitter = laneObj.stunTimer > 0 ? Math.sin(state.elapsed * 90) * 4 : 0;
  ctx.translate(pivotX + jitter, pivotY);
  ctx.rotate(angle);
  drawMalletGraphic(scale, laneObj.stunTimer > 0);
  ctx.restore();

  if (laneObj.stunTimer > 0) {
    ctx.font = '800 18px Coiny, "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
    ctx.fillText('✖', cx, cy - 20);
    ctx.fillStyle = '#ef4444';
    ctx.fillText('✖', cx, cy - 22);
  }
}

// Vũ khí cỡ lớn đi theo con trỏ chuột (Mode Dùng Chuột)
function drawCursorMallet() {
  const cur = state.cursor;
  const scale = 1.08;
  const pivotX = cur.x + 42 * scale;
  const pivotY = cur.y + 34 * scale;

  let angle = 0.48;
  let smear = 0;

  if (cur.swingTimer > 0) {
    const p = 1 - cur.swingTimer / cur.swingDur;
    if (p < 0.26) {
      const t = p / 0.26;
      angle = 0.48 - t * 1.38;
      smear = t;
    } else if (p < 0.52) {
      angle = -0.90;
      smear = 1 - (p - 0.26) / 0.26;
    } else {
      angle = -0.90 + ((p - 0.52) / 0.48) * 1.38;
    }
  }

  ctx.save();
  ctx.beginPath();
  ctx.arc(cur.x, cur.y, cur.hoverTarget ? 7 : 5, 0, Math.PI * 2);
  ctx.fillStyle = cur.hoverTarget
    ? (cur.hoverTarget.type === 'bomb' ? 'rgba(255, 40, 40, 0.85)' : 'rgba(255, 234, 0, 0.9)')
    : 'rgba(255, 255, 255, 0.72)';
  ctx.fill();
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (smear > 0.15) {
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.strokeStyle = `rgba(255, 255, 255, ${smear * 0.75})`;
    ctx.lineWidth = 15 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 58 * scale, -Math.PI * 0.92, -Math.PI * 0.45);
    ctx.stroke();
    ctx.restore();
  }

  const jitter = cur.stunTimer > 0 ? Math.sin(state.elapsed * 95) * 4 : 0;
  ctx.translate(pivotX + jitter, pivotY);
  ctx.rotate(angle);
  drawMalletGraphic(scale, cur.stunTimer > 0);
  ctx.restore();

  if (cur.stunTimer > 0) {
    ctx.font = '800 19px Coiny, "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
    ctx.fillText('✖', cur.x, cur.y - 14);
    ctx.fillStyle = '#ef4444';
    ctx.fillText('✖', cur.x, cur.y - 16);
  }
}

/* -------------------------------------------------------------------
   TIỆN ÍCH VẼ SAO, NỔ COMIC, HẠT & BO GÓC
   ------------------------------------------------------------------- */
function roundRectPath(c, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + rad, y);
  c.arcTo(x + w, y, x + w, y + h, rad);
  c.arcTo(x + w, y + h, x, y + h, rad);
  c.arcTo(x, y + h, x, y, rad);
  c.arcTo(x, y, x + w, y, rad);
  c.closePath();
}

function drawMiniStar(x, y, radius, fill, stroke) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.46;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
  ctx.restore();
}

function drawComicStarburst(x, y, radius, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  const spikes = 10;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.56;
    const a = (i * Math.PI) / spikes;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = '#1a120b';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();
}

function drawParticles() {
  for (let i = 0; i < state.particles.length; i++) {
    const pt = state.particles[i];
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rot);
    if (pt.shape === 'star') {
      drawMiniStar(0, 0, pt.size, pt.color, '#1a120b');
    } else if (pt.shape === 'smoke') {
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = '#1a120b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, pt.size * (1.2 - alpha * 0.4), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = '#1a120b';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, pt.size * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawPopups() {
  for (let i = 0; i < state.popups.length; i++) {
    const p = state.popups[i];
    const prog = 1 - p.life / p.maxLife;
    const scale = prog < 0.16 ? 0.5 + (prog / 0.16) * 0.65 : 1.15 - (prog - 0.16) * 0.2;
    const alpha = prog > 0.72 ? 1 - (prog - 0.72) / 0.28 : 1;

    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.scale(scale, scale);

    if (p.hasStar) {
      drawComicStarburst(0, 0, p.size * 1.2, p.starColor);
    }

    ctx.font = `800 ${p.size}px Coiny, "Baloo 2", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Bóng đổ mềm siêu nhẹ thay cho shadowBlur nặng GPU
    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.fillText(p.text, 0, 3);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, 0, 0);
    ctx.restore();
  }
}
