'use strict';

/* =======================================================================
   7. 2000s FLASH VECTOR CANVAS RENDERING
   Sunny Vietnamese temple courtyard, bold #1b2234 ink outlines, NO strokeText!
   ======================================================================= */
function resizeCanvas() {
  const rect = stageWrap.getBoundingClientRect();
  const w = Math.max(300, Math.floor(rect.width));
  const h = Math.max(220, Math.floor(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
  }
  state.width = w;
  state.height = h;
  state.dpr = dpr;
}

function getWorldScale() {
  return Math.max(0.92, Math.min(1.22, Math.min(state.width / 760, state.height / 435)));
}

function drawCurvedRoof(cx, topY, halfW, height, roofColor) {
  ctx.save();
  // Curved Vietnamese pagoda roof body with upturned dragon eaves
  ctx.beginPath();
  ctx.moveTo(cx, topY);
  ctx.quadraticCurveTo(cx + halfW * 0.56, topY + height * 0.62, cx + halfW + 15, topY + height - 9);
  ctx.quadraticCurveTo(cx + halfW + 7, topY + height + 5, cx + halfW - 6, topY + height);
  ctx.lineTo(cx - halfW + 6, topY + height);
  ctx.quadraticCurveTo(cx - halfW - 7, topY + height + 5, cx - halfW - 15, topY + height - 9);
  ctx.quadraticCurveTo(cx - halfW * 0.56, topY + height * 0.62, cx, topY);
  ctx.closePath();

  const rGrad = ctx.createLinearGradient(0, topY, 0, topY + height);
  rGrad.addColorStop(0, '#ff6b4a');
  rGrad.addColorStop(0.35, roofColor);
  rGrad.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = rGrad;
  ctx.fill();
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Cartoon scalloped tile rib lines
  ctx.strokeStyle = 'rgba(255, 237, 179, 0.35)';
  ctx.lineWidth = 1.8;
  const ribs = Math.max(4, Math.floor(halfW / 18));
  for (let r = -ribs; r <= ribs; r++) {
    const t = r / (ribs + 0.5);
    ctx.beginPath();
    ctx.moveTo(cx + t * halfW * 0.36, topY + 6);
    ctx.lineTo(cx + t * halfW * 0.92, topY + height - 2);
    ctx.stroke();
  }

  // Golden trim along bottom eaves
  ctx.beginPath();
  ctx.moveTo(cx - halfW + 4, topY + height - 2);
  ctx.lineTo(cx + halfW - 4, topY + height - 2);
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 3.2;
  ctx.stroke();

  // Golden roof ridge & lotus finial
  ctx.beginPath();
  ctx.moveTo(cx - halfW * 0.40, topY + 3);
  ctx.lineTo(cx + halfW * 0.40, topY + 3);
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Curled gold finials at ridge ends
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx - halfW * 0.40, topY + 1, 4, 0, Math.PI * 2);
  ctx.arc(cx + halfW * 0.40, topY + 1, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Center golden lotus orb
  ctx.beginPath();
  ctx.arc(cx, topY - 6, 7.5, 0, Math.PI * 2);
  ctx.fillStyle = '#facc15';
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff9c4';
  ctx.beginPath();
  ctx.arc(cx - 2, topY - 8, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLantern(x, y, phase, sc) {
  const s = sc || 1;
  const sway = Math.sin(state.time * 2.2 + phase) * 0.12;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.rotate(sway);

  // Soft warm festive glow
  ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
  ctx.beginPath();
  ctx.arc(0, 18, 19, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 8);
  ctx.stroke();

  const lGrad = ctx.createRadialGradient(-3, 14, 2, 0, 18, 13);
  lGrad.addColorStop(0, '#ff8a65');
  lGrad.addColorStop(0.55, '#ef4444');
  lGrad.addColorStop(1, '#991b1b');
  ctx.beginPath();
  ctx.ellipse(0, 18, 11.5, 12.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = lGrad;
  ctx.fill();
  ctx.stroke();

  // Gold vertical lantern ribs
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, 18, 5, 11.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#fde047';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 1.8;
  ctx.fillRect(-5.5, 5.5, 11, 4);
  ctx.strokeRect(-5.5, 5.5, 11, 4);
  ctx.fillRect(-4.5, 28, 9, 3.5);
  ctx.strokeRect(-4.5, 28, 9, 3.5);
  ctx.beginPath();
  ctx.moveTo(0, 31.5);
  ctx.lineTo(0, 40);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();
}

function drawMarigoldPot(x, y, sc) {
  const s = sc || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // Terracotta pot
  ctx.fillStyle = '#c2410c';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.lineTo(12, 0);
  ctx.lineTo(9, 13);
  ctx.lineTo(-9, 13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Green leaves mound
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.ellipse(0, -3, 15, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Bright yellow marigold pom-poms (Cúc mâm xôi Tết!)
  const blooms = [[-7, -7], [0, -10], [7, -7], [-4, -2], [4, -2]];
  for (let i = 0; i < blooms.length; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#facc15';
    ctx.beginPath();
    ctx.arc(blooms[i][0], blooms[i][1], 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawAltarOfferings(ax, ay, areaId, sc) {
  const aState = state.altarState[areaId];
  if (!aState) return;
  const s = sc || 1;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.scale(s, s);

  // Candles (Left & Right) with warm glowing halo
  if (aState.candle) {
    const flick = Math.sin(state.time * 14 + ax) * 1.2;
    for (const dx of [-34, 34]) {
      ctx.fillStyle = 'rgba(253, 224, 71, 0.28)';
      ctx.beginPath();
      ctx.arc(dx, -17, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = '#1b2234';
      ctx.lineWidth = 2;
      ctx.fillRect(dx - 4, -14, 8, 15);
      ctx.strokeRect(dx - 4, -14, 8, 15);
      ctx.beginPath();
      ctx.ellipse(dx, -18 + flick * 0.3, 3.6, 6, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#fde047';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(dx, -17, 1.8, 3.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
  }

  // Flower vase (Left)
  if (aState.flower) {
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-26, -12, 10, 13, 3);
    ctx.fill();
    ctx.stroke();
    // Multi-petal pink lotus
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(-24, -16, 4.5, 0, Math.PI * 2);
    ctx.arc(-18, -16, 4.5, 0, Math.PI * 2);
    ctx.arc(-21, -19, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(-21, -17, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fruit plate (Right)
  if (aState.fruit) {
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(21, -2, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(17, -7, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(25, -7, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(21, -12, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Tea cup (Center-front)
  if (aState.water) {
    ctx.fillStyle = '#e0f2fe';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-13, 1, 8, 7, 2);
    ctx.fill();
    ctx.stroke();
  }

  // Ornate Bronze Incense Burner + Live Joss Sticks (Center)
  const brGrad = ctx.createLinearGradient(-14, 0, 14, 0);
  brGrad.addColorStop(0, '#92400e');
  brGrad.addColorStop(0.45, '#facc15');
  brGrad.addColorStop(1, '#78350f');
  ctx.fillStyle = brGrad;
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, -1, 14, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(-9, -6, 18, 3.5);

  const sticks = Math.min(7, aState.incense || 0);
  for (let i = 0; i < sticks; i++) {
    const offset = (i - (sticks - 1) * 0.5) * 3.1;
    ctx.strokeStyle = '#9a3412';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(offset * 0.6, -5);
    ctx.lineTo(offset, -20);
    ctx.stroke();
    ctx.fillStyle = '#ff5722';
    ctx.beginPath();
    ctx.arc(offset, -20, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Draw Funny, Wholesome 2000s Cartoon Courtyard Scenery Props!
function drawFunnySceneryProps(sc) {
  const w = state.width;
  const h = state.height;
  const hovP = state.hoverPropId;

  // 1. 🪧 BẢNG NỘI QUY CHÙA XÓM TRỌ (Left courtyard edge)
  const sx = w * 0.065;
  const sy = h * 0.64;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(sc, sc);
  if (hovP === 'sign') {
    ctx.shadowColor = 'rgba(250, 204, 21, 0.9)';
    ctx.shadowBlur = 12;
  }
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 20, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wooden post
  ctx.fillStyle = '#92400e';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.4;
  ctx.fillRect(-4, -4, 8, 24);
  ctx.strokeRect(-4, -4, 8, 24);
  // Signboard plank
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.roundRect(-24, -30, 48, 28, 6);
  ctx.fill();
  ctx.stroke();
  // Red header strip
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.roundRect(-22, -28, 44, 9, 4);
  ctx.fill();
  ctx.font = '800 8.5px "Coiny", "Baloo 2", sans-serif';
  ctx.fillStyle = '#fff9c4';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NỘI QUY', 0, -23.2);
  ctx.fillStyle = '#78350f';
  ctx.font = '800 8px "Baloo 2", sans-serif';
  ctx.fillText('Bấm đọc!', 0, -9);
  ctx.restore();

  // 2. 🐟 HỒ CÁ KOI MINI + CỤ RÙA ĐEO KÍNH RÂM (Bottom-right corner)
  const px = w * 0.86;
  const py = h * 0.84;
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(sc, sc);
  if (hovP === 'pond') {
    ctx.shadowColor = 'rgba(56, 189, 248, 0.9)';
    ctx.shadowBlur = 14;
  }
  // Stone border pebbles
  const stones = [[-46, 0, 12], [-34, -18, 11], [-10, -24, 12], [18, -22, 11], [42, -12, 12], [48, 8, 12], [30, 22, 11], [0, 26, 13], [-30, 20, 12]];
  ctx.fillStyle = '#94a3b8';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < stones.length; i++) {
    ctx.beginPath();
    ctx.ellipse(stones[i][0], stones[i][1], stones[i][2], stones[i][2] * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Sparkling blue pond water
  const pondGrad = ctx.createRadialGradient(-8, -6, 6, 0, 0, 48);
  pondGrad.addColorStop(0, '#7dd3fc');
  pondGrad.addColorStop(0.6, '#0ea5e9');
  pondGrad.addColorStop(1, '#0369a1');
  ctx.fillStyle = pondGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 44, 23, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Animated water ripple ring on splash
  if (state.pondSplash > 0) {
    ctx.strokeStyle = `rgba(255, 255, 255, ${state.pondSplash.toFixed(2)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12 + (1 - state.pondSplash) * 28, 6 + (1 - state.pondSplash) * 14, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 2 Bright Orange & White Koi fish swimming in circles
  for (let f = 0; f < 2; f++) {
    const ang = state.time * (1.2 + f * 0.4) + f * Math.PI;
    const fx = Math.cos(ang) * 20;
    const fy = Math.sin(ang) * 9;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(ang + Math.PI * 0.5);
    ctx.fillStyle = f === 0 ? '#ff6b2b' : '#ffffff';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (f === 1) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(2, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(-12, -3.5);
    ctx.lineTo(-12, 3.5);
    ctx.closePath();
    ctx.fillStyle = '#fb923c';
    ctx.fill();
    ctx.restore();
  }

  // Green lily pad + pink lotus flower
  ctx.fillStyle = '#22c55e';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(-22, 6, 9, 0.25, Math.PI * 1.9);
  ctx.lineTo(-22, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f472b6';
  ctx.beginPath();
  ctx.arc(-22, 2, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Chill little Turtle wearing cool black sunglasses on top stone!
  ctx.save();
  ctx.translate(22, -16);
  ctx.fillStyle = '#16a34a';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#86efac';
  ctx.beginPath();
  ctx.arc(-10, -1, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Tiny sunglasses!
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-14, -3, 6, 2.6);
  ctx.restore();
  ctx.restore();

  // 3. 🐶 CHÚ CHÓ CẬU VÀNG NẰM PHƠI NẮNG (Bottom-right-center)
  const gx = w * 0.68;
  const gy = h * 0.86;
  const dogJump = state.dogExcited > 0 ? Math.abs(Math.sin(state.dogExcited * 18)) * 9 : 0;
  const tailWag = Math.sin(state.time * (state.dogExcited > 0 ? 22 : 7)) * 0.45;
  ctx.save();
  ctx.translate(gx, gy);
  ctx.scale(sc, sc);
  if (hovP === 'dog') {
    ctx.shadowColor = 'rgba(250, 204, 21, 0.9)';
    ctx.shadowBlur = 12;
  }
  ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 19, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -dogJump);
  // Wagging golden tail
  ctx.save();
  ctx.translate(14, -2);
  ctx.rotate(-0.6 + tailWag);
  ctx.fillStyle = '#f59e0b';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-2, -12, 6, 14, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Plump golden body
  ctx.fillStyle = '#fbbf24';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(2, -1, 16, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Red collar + gold bell
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(-11, -7, 6, 10);
  ctx.strokeRect(-11, -7, 6, 10);
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(-9, 3, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Chubby dog head & floppy ears
  ctx.fillStyle = '#fcd34d';
  ctx.beginPath();
  ctx.arc(-13, -8, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.ellipse(-6, -15, 4.5, 7, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Cute nose & happy eyes
  ctx.fillStyle = '#1b2234';
  ctx.beginPath();
  ctx.arc(-20, -6, 2.4, 0, Math.PI * 2);
  ctx.fill();
  if (state.dogExcited > 0) {
    ctx.beginPath();
    ctx.arc(-15, -10, 2, 0, Math.PI * 2);
    ctx.fill();
    // Happy pink tongue!
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.ellipse(-19, -1, 2.8, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Chill closed sleepy happy eyes
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-15, -10, 2.6, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
    // Floating "Zzz"
    ctx.font = '800 10px "Coiny", sans-serif';
    ctx.fillStyle = '#fef08a';
    const zOff = (state.time * 12) % 14;
    ctx.fillText('z', -22, -22 - zOff * 0.6);
  }
  ctx.restore();

  // 4. 🐱 MÈO THẦN TÀI VẪY TAY + HÒM CÔNG ĐỨC (Right courtyard side)
  const cx = w * 0.915;
  const cy = h * 0.65;
  const pawWave = Math.sin(state.time * (state.catExcited > 0 ? 18 : 5.5)) * 0.42;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);
  if (hovP === 'cat') {
    ctx.shadowColor = 'rgba(250, 204, 21, 0.9)';
    ctx.shadowBlur = 12;
  }
  // Wooden Donation Box (Hòm Công Đức)
  ctx.fillStyle = '#b45309';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-22, -8, 44, 28, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(-16, -2, 32, 16);
  ctx.strokeRect(-16, -2, 32, 16);
  ctx.font = '800 7.5px "Coiny", sans-serif';
  ctx.fillStyle = '#fde047';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TÙY TÂM', 0, 6);

  // Chubby Lucky Cat sitting on top waving paw!
  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.ellipse(0, -18, 12, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Ears
  ctx.beginPath();
  ctx.moveTo(-10, -25); ctx.lineTo(-12, -35); ctx.lineTo(-3, -28);
  ctx.moveTo(10, -25);  ctx.lineTo(12, -35);  ctx.lineTo(3, -28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Calico orange patch
  ctx.fillStyle = '#fb923c';
  ctx.beginPath();
  ctx.arc(6, -24, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // Waving lucky paw
  ctx.save();
  ctx.translate(-11, -18);
  ctx.rotate(-0.4 + pawWave);
  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.ellipse(0, -6, 3.8, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  // Red collar + gold coin on belly
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(-9, -14, 18, 3.5);
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(0, -11, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Cute happy cat face (^ ω ^)
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(-4.5, -20, 2.2, Math.PI, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(4.5, -20, 2.2, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#fb7185';
  ctx.beginPath();
  ctx.arc(0, -17.5, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 5. 🕊️ CHUBBY CARTOON PIGEONS PECKING IN COURTYARD
  for (let i = 0; i < state.pigeons.length; i++) {
    const pg = state.pigeons[i];
    const gx2 = pg.nx * w;
    const gy2 = pg.ny * h;
    const hopY = pg.hop > 0 ? Math.sin(pg.hop * Math.PI) * 18 : Math.abs(Math.sin(state.time * 4 + i * 2)) * 2;
    ctx.save();
    ctx.translate(gx2, gy2);
    ctx.scale(sc * 0.9 * pg.facing, sc * 0.9);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 3, 9, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(0, -hopY);
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -3, 9.5, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(6.5, -9, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Wing flap when startled
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.ellipse(-1, -4 - (pg.hop > 0 ? 5 : 0), 5.5, 3.5, pg.hop > 0 ? -0.6 : 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Orange beak & cute dot eye
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(11, -9);
    ctx.lineTo(15, -7.5);
    ctx.lineTo(11, -6.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1b2234';
    ctx.beginPath();
    ctx.arc(8, -10, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawTempleBackground() {
  const w = state.width;
  const h = state.height;
  const sc = getWorldScale();
  const temple = getCurrentTemple();
  const horizonY = h * 0.36;

  // 1. 2000s Sunny Sky Gradient + Smiling Retro Sun!
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 34);
  sky.addColorStop(0, temple.skyTop);
  sky.addColorStop(0.65, temple.skyMid);
  sky.addColorStop(1, temple.skyBot);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizonY + 34);

  // Rotating cartoon sunrays + cheerful 2000s sun in upper-left
  ctx.save();
  ctx.translate(w * 0.12, h * 0.12);
  ctx.rotate(state.time * 0.22);
  ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
  for (let r = 0; r < 8; r++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(-4, -22);
    ctx.lineTo(0, -36);
    ctx.lineTo(4, -22);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.fillStyle = '#fde047';
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();

  // Fluffy cartoon clouds drifting
  ctx.fillStyle = 'rgba(255, 255, 255, 0.90)';
  for (let i = 0; i < 3; i++) {
    const cx = ((state.time * (10 + i * 4) + i * w * 0.36) % (w + 150)) - 75;
    const cy = 24 + i * 18;
    ctx.beginPath();
    ctx.arc(cx, cy, 17, 0, Math.PI * 2);
    ctx.arc(cx + 19, cy - 6, 22, 0, Math.PI * 2);
    ctx.arc(cx + 40, cy, 17, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant soft hills + classic KHO GAME 2000 xóm trọ neighborhood silhouette!
  ctx.fillStyle = '#689cc9';
  const houses = [[0.03, 28, 30], [0.08, 22, 22], [0.89, 26, 32], [0.94, 24, 24]];
  for (let i = 0; i < houses.length; i++) {
    const hx = w * houses[i][0];
    const hw = houses[i][1];
    const hh = houses[i][2];
    ctx.fillRect(hx, horizonY - hh + 4, hw, hh);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(hx + 6, horizonY - hh + 10, 5, 6);
    ctx.fillRect(hx + hw - 11, horizonY - hh + 10, 5, 6);
    ctx.fillStyle = '#689cc9';
  }

  ctx.fillStyle = '#4ade80';
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 14);
  ctx.quadraticCurveTo(w * 0.24, horizonY - 28, w * 0.50, horizonY + 8);
  ctx.quadraticCurveTo(w * 0.77, horizonY - 24, w, horizonY + 10);
  ctx.lineTo(w, horizonY + 34);
  ctx.lineTo(0, horizonY + 34);
  ctx.closePath();
  ctx.fill();

  // 2. Warm Terracotta Brick Temple Courtyard Floor
  const floorGrad = ctx.createLinearGradient(0, horizonY, 0, h);
  floorGrad.addColorStop(0, '#f7d5b0');
  floorGrad.addColorStop(0.55, '#eab782');
  floorGrad.addColorStop(1, '#d6975c');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // Striped 2000s bright green grass border + stone curb
  ctx.fillStyle = '#3ad63c';
  ctx.fillRect(0, horizonY - 5, w, 12);
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 7);
  ctx.lineTo(w, horizonY + 7);
  ctx.stroke();

  // Courtyard perspective brick tile lines
  ctx.strokeStyle = 'rgba(120, 53, 15, 0.16)';
  ctx.lineWidth = 1.6;
  for (let r = 1; r <= 6; r++) {
    const y = horizonY + (h - horizonY) * (r / 6.2);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  for (let c = 1; c < 10; c++) {
    const tx = w * (c / 10);
    ctx.beginPath();
    ctx.moveTo(tx, horizonY + 8);
    ctx.lineTo(tx + (tx - w * 0.5) * 0.25, h);
    ctx.stroke();
  }

  // Grand cream-stone central walkway leading up to Main Hall
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(w * 0.42, horizonY + 26);
  ctx.lineTo(w * 0.58, horizonY + 26);
  ctx.lineTo(w * 0.65, h);
  ctx.lineTo(w * 0.35, h);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Decorative marigold pots flanking the walkway!
  drawMarigoldPot(w * 0.36, h * 0.57, sc * 0.9);
  drawMarigoldPot(w * 0.64, h * 0.57, sc * 0.9);

  // 3. Draw the 4 Grand Scaled-Up Interactive Temple Areas
  const hovered = state.hoverAreaId;

  // --- BAN TAM BẢO (Grand Main Central Pagoda — +30% Bigger & Richer!) ---
  const mainArea = getAreaById('tam-bao');
  const mx = mainArea.nx * w;
  const my = mainArea.ny * h;
  ctx.save();
  ctx.translate(mx, my);
  ctx.scale(sc, sc);
  if (hovered === 'tam-bao') {
    ctx.shadowColor = 'rgba(250, 204, 21, 0.9)';
    ctx.shadowBlur = 22;
  }

  // Stone stairs (Tam cấp) leading into the hall
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-72, 24, 144, 18, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(-62, 24, 124, 6);
  ctx.fillRect(-54, 32, 108, 6);

  // Main pagoda hall base & walls
  ctx.fillStyle = '#991b1b';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(-114, -56, 228, 84, 10);
  ctx.fill();
  ctx.stroke();

  // Warm golden inner sanctuary + rotating radiant sunburst halo
  const sanGrad = ctx.createRadialGradient(0, -22, 6, 0, -22, 62);
  sanGrad.addColorStop(0, '#fff9c4');
  sanGrad.addColorStop(0.52, '#f59e0b');
  sanGrad.addColorStop(1, '#7c2d12');
  ctx.fillStyle = sanGrad;
  ctx.fillRect(-68, -48, 136, 62);
  ctx.strokeRect(-68, -48, 136, 62);

  // Gentle rotating halo rays inside sanctuary
  ctx.save();
  ctx.translate(0, -24);
  ctx.rotate(state.time * 0.35);
  ctx.strokeStyle = 'rgba(255, 250, 205, 0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(0, -24);
    ctx.stroke();
  }
  ctx.restore();

  // Golden Halo & Serene Meditating Silhouette on Multi-Petal Lotus Throne
  ctx.beginPath();
  ctx.arc(0, -24, 21, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 253, 210, 0.9)';
  ctx.fill();
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, -30, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-13, -10);
  ctx.quadraticCurveTo(0, -27, 13, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Pink lotus petals base
  ctx.fillStyle = '#f472b6';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, -7, 28, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fbcfe8';
  ctx.beginPath();
  ctx.ellipse(0, -9, 18, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 4 Glossy Red Pillars with Gold Bands + Vertical Couplets (Câu đối)
  const pillars = [-104, -76, 62, 90];
  for (let i = 0; i < pillars.length; i++) {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(pillars[i], -52, 14, 78);
    ctx.strokeRect(pillars[i], -52, 14, 78);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(pillars[i], -42, 14, 4);
    ctx.fillRect(pillars[i], 14, 14, 4);
  }
  // Vertical Red Couplets on outer columns
  for (const cx2 of [-97, 97]) {
    ctx.fillStyle = '#fef08a';
    ctx.font = '800 8px "Coiny", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AN', cx2, -22);
    ctx.fillText('LẠC', cx2, -8);
  }

  // Grand Double-Tier Curved Roofs + Horizontal Golden Hoành Phi ("TÂM AN")
  drawCurvedRoof(0, -96, 132, 42, temple.roofColor);
  drawCurvedRoof(0, -126, 86, 33, temple.roofColor);

  // Hoành phi plaque under top roof
  ctx.fillStyle = '#7f1d1d';
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-40, -64, 80, 18, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.font = '800 11px "Coiny", "Baloo 2", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TÂM AN', 0, -54.5);

  // Grand Front Altar Table
  ctx.fillStyle = '#b45309';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(-64, 10, 128, 28, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fde047';
  ctx.fillRect(-52, 19, 104, 6);
  ctx.restore();

  drawLantern(mx - 108 * sc, my - 54 * sc, 0.2, sc);
  drawLantern(mx + 108 * sc, my - 54 * sc, 2.0, sc);
  drawAltarOfferings(mx, my + 12 * sc, 'tam-bao', sc);

  // --- BAN DUYÊN LÀNH (Left Peach Blossom Shrine — +28% Bigger!) ---
  const duyenArea = getAreaById('cau-duyen');
  const dx = duyenArea.nx * w;
  const dy = duyenArea.ny * h;
  ctx.save();
  ctx.translate(dx, dy);
  ctx.scale(sc, sc);
  if (hovered === 'cau-duyen') {
    ctx.shadowColor = 'rgba(244, 114, 182, 0.95)';
    ctx.shadowBlur = 18;
  }
  // Lush Blossoming Peach Tree with Swaying Red Wish Ribbons
  ctx.fillStyle = '#78350f';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.8;
  ctx.fillRect(-66, -48, 16, 68);
  ctx.strokeRect(-66, -48, 16, 68);
  ctx.fillStyle = '#f9a8d4';
  ctx.beginPath();
  ctx.arc(-62, -64, 32, 0, Math.PI * 2);
  ctx.arc(-36, -58, 26, 0, Math.PI * 2);
  ctx.arc(-50, -82, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Red wish ribbons fluttering from peach branches!
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 3;
  for (let r = 0; r < 3; r++) {
    const sw = Math.sin(state.time * 3 + r) * 3;
    ctx.beginPath();
    ctx.moveTo(-72 + r * 14, -44);
    ctx.lineTo(-72 + r * 14 + sw, -29);
    ctx.stroke();
  }

  // Shrine body & ornate roof
  ctx.fillStyle = '#be185d';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(-54, -34, 108, 60, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fbcfe8';
  ctx.fillRect(-34, -26, 68, 34);
  ctx.strokeRect(-34, -26, 68, 34);
  ctx.font = '800 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('💕', 0, -9);

  drawCurvedRoof(0, -68, 70, 35, '#e11d48');

  // Altar table
  ctx.fillStyle = '#9f1239';
  ctx.beginPath();
  ctx.roundRect(-50, 10, 100, 24, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fbcfe8';
  ctx.fillRect(-40, 18, 80, 4.5);
  ctx.restore();
  drawLantern(dx + 58 * sc, dy - 34 * sc, 1.1, sc * 0.8);
  drawAltarOfferings(dx, dy + 12 * sc, 'cau-duyen', sc * 0.92);

  // --- BAN TÀI LỘC (Right Golden Prosperity Shrine — +28% Bigger!) ---
  const locArea = getAreaById('tai-loc');
  const lx = locArea.nx * w;
  const ly = locArea.ny * h;
  ctx.save();
  ctx.translate(lx, ly);
  ctx.scale(sc, sc);
  if (hovered === 'tai-loc') {
    ctx.shadowColor = 'rgba(250, 204, 21, 0.95)';
    ctx.shadowBlur = 18;
  }
  // Lush Golden Apricot Tree (Cây Mai Vàng) with Red Lucky Envelopes (Lì xì)!
  ctx.fillStyle = '#78350f';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.8;
  ctx.fillRect(50, -48, 16, 68);
  ctx.strokeRect(50, -48, 16, 68);
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(62, -64, 32, 0, Math.PI * 2);
  ctx.arc(36, -58, 26, 0, Math.PI * 2);
  ctx.arc(50, -82, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Tiny red lucky envelopes hanging!
  ctx.fillStyle = '#ef4444';
  ctx.lineWidth = 1.6;
  for (let r = 0; r < 3; r++) {
    const sw = Math.sin(state.time * 2.8 + r) * 2;
    ctx.fillRect(42 + r * 14 + sw, -46, 6, 9);
    ctx.strokeRect(42 + r * 14 + sw, -46, 6, 9);
  }

  ctx.fillStyle = '#b45309';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(-54, -34, 108, 60, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(-34, -26, 68, 34);
  ctx.strokeRect(-34, -26, 68, 34);
  ctx.font = '800 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🪙', 0, -9);

  drawCurvedRoof(0, -68, 70, 35, '#ea580c');

  // Altar table
  ctx.fillStyle = '#92400e';
  ctx.beginPath();
  ctx.roundRect(-50, 10, 100, 24, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fde047';
  ctx.fillRect(-40, 18, 80, 4.5);
  ctx.restore();
  drawLantern(lx - 58 * sc, ly - 34 * sc, 2.5, sc * 0.8);
  drawAltarOfferings(lx, ly + 12 * sc, 'tai-loc', sc * 0.92);

  // --- LẦU CHUÔNG & MÕ (Bottom-Left Bell Pavilion — Bigger & Animated Swing/Pop!) ---
  const bellArea = getAreaById('sam-hoi');
  const bx = bellArea.nx * w;
  const by = bellArea.ny * h;
  ctx.save();
  ctx.translate(bx, by);
  ctx.scale(sc, sc);
  if (hovered === 'sam-hoi') {
    ctx.shadowColor = 'rgba(56, 189, 248, 0.95)';
    ctx.shadowBlur = 18;
  }
  // Stone platform
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-50, 6, 126, 14, 6);
  ctx.fill();
  ctx.stroke();

  // Wooden bell stand pillars
  ctx.fillStyle = '#7c2d12';
  ctx.fillRect(-42, -52, 10, 60);
  ctx.strokeRect(-42, -52, 10, 60);
  ctx.fillRect(32, -52, 10, 60);
  ctx.strokeRect(32, -52, 10, 60);
  drawCurvedRoof(0, -80, 58, 28, temple.roofColor);

  // Physically swinging bronze temple bell!
  const bAng = state.bellSwing > 0 ? Math.sin(state.bellSwing * 22) * 0.28 * state.bellSwing : Math.sin(state.time * 1.4) * 0.03;
  ctx.save();
  ctx.translate(0, -44);
  ctx.rotate(bAng);
  const bellGrad = ctx.createLinearGradient(-20, 0, 20, 0);
  bellGrad.addColorStop(0, '#a16207');
  bellGrad.addColorStop(0.4, '#fde047');
  bellGrad.addColorStop(1, '#854d0e');
  ctx.fillStyle = bellGrad;
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.lineTo(14, 0);
  ctx.lineTo(22, 32);
  ctx.lineTo(-22, 32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff9c4';
  ctx.fillRect(-10, 7, 4.5, 17);
  ctx.restore();

  // Chunky Bouncing Wooden Fish (Mõ) on embroidered red cushion!
  const wfScale = 1 + state.woodfishPop * 0.22;
  ctx.save();
  ctx.translate(54, 0);
  ctx.scale(wfScale, wfScale);
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.ellipse(0, 7, 17, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.ellipse(0, -3, 16, 12.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-12, -3);
  ctx.lineTo(7, -3);
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.8;
  ctx.stroke();
  // Cute cartoon highlight dot on wooden fish
  ctx.fillStyle = 'rgba(255, 245, 200, 0.55)';
  ctx.beginPath();
  ctx.ellipse(-4, -9, 5, 2.5, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();

  // 4. Funny Interactive Courtyard Scenery Props (Dog, Cat, Koi Pond, Sign, Pigeons!)
  drawFunnySceneryProps(sc);

  // 5. Floating Interactive Area Name Plaques
  for (let i = 0; i < TEMPLE_AREAS.length; i++) {
    const a = TEMPLE_AREAS[i];
    const px = a.nx * w;
    const py = a.ny * h + (a.id === 'sam-hoi' ? 30 * sc : 48 * sc);
    const isHov = hovered === a.id;

    ctx.save();
    ctx.font = '800 12px "Coiny", "Baloo 2", sans-serif';
    const txt = `${a.icon} ${a.name}`;
    const tw = ctx.measureText(txt).width + 20;
    ctx.fillStyle = isHov ? '#fde047' : 'rgba(23, 37, 61, 0.90)';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(px - tw * 0.5, py - 12, tw, 24, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isHov ? '#7c2d12' : '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, px, py + 0.5);
    ctx.restore();
  }
}

// Draw a Bigger, Richer 2000s Flash Cartoon Pilgrim Character (~1.35x Scaled Up!)
function drawPilgrim(p, isSelf, isNpc) {
  const av = AVATARS.find(a => a.id === p.avatarId) || AVATARS[0];
  const sc = getWorldScale() * 1.28;
  const x = p.nx * state.width;
  const y = p.ny * state.height;
  const moving = Math.hypot(p.targetNx - p.nx, p.targetNy - p.ny) > 0.008;
  const bob = moving ? Math.abs(Math.sin(p.walkPhase)) * 6 : Math.sin(state.time * 3 + x) * 1.4;
  const bowTilt = p.bowTimer > 0 ? Math.sin(Math.min(1, p.bowTimer) * Math.PI) * 0.25 * p.facing : 0;
  const isBlinking = ((state.time + x * 0.03) % 4.2) > 4.05;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);

  // Ground shadow + Self golden pulse ring
  if (isSelf) {
    const pulse = 1 + Math.sin(state.time * 5) * 0.06;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 2, 19 * pulse, 7.5 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(15, 23, 42, 0.30)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 15, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -bob);
  ctx.rotate(bowTilt);

  // Legs & Cartoon Sneakers/Shoes
  const legSwing = moving ? Math.sin(p.walkPhase) * 4.5 : 0;
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.2;
  ctx.fillStyle = av.pants;
  ctx.beginPath();
  ctx.roundRect(-8.5, -13 + legSwing * 0.4, 7.5, 11, 3);
  ctx.roundRect(1, -13 - legSwing * 0.4, 7.5, 11, 3);
  ctx.fill();
  ctx.stroke();
  // Cute shoes
  ctx.fillStyle = av.id === 'spiky-boy' ? '#ef4444' : '#334155';
  ctx.beginPath();
  ctx.ellipse(-4.5, -1 + legSwing * 0.4, 5, 2.8, 0, 0, Math.PI * 2);
  ctx.ellipse(4.8, -1 - legSwing * 0.4, 5, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Swinging Cartoon Arms (behind/beside torso)
  const armSwing = moving ? Math.sin(p.walkPhase) * 0.45 : 0;
  if (p.bowTimer <= 0) {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 12, -25);
      ctx.rotate(side * 0.25 + armSwing * side);
      ctx.fillStyle = av.shirt;
      ctx.beginPath();
      ctx.roundRect(-3.2, 0, 6.4, 11, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = av.skin;
      ctx.beginPath();
      ctx.arc(0, 12, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Body / Robe / Áo Dài / Shirt
  ctx.fillStyle = av.shirt;
  ctx.beginPath();
  ctx.roundRect(-13, -31, 26, 20, 8);
  ctx.fill();
  ctx.stroke();

  // Flowing Áo Dài front flap for ao-dai-pink
  if (av.id === 'ao-dai-pink') {
    ctx.fillStyle = av.shirt;
    ctx.beginPath();
    ctx.roundRect(-9, -15, 18, 12, 4);
    ctx.fill();
    ctx.stroke();
  }

  // Sash / Stripe / Prayer Beads Accent
  ctx.fillStyle = av.accent;
  ctx.fillRect(-11, -22, 22, 4.2);
  if (av.id === 'chu-tieu') {
    // Cute wooden prayer beads around monk's neck!
    ctx.fillStyle = '#78350f';
    for (let b = -3; b <= 3; b++) {
      ctx.beginPath();
      ctx.arc(b * 2.6, -27 + Math.abs(b) * 0.8, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Clasped hands & gentle lotus sparkle when bowing!
  if (p.bowTimer > 0) {
    ctx.fillStyle = av.skin;
    ctx.beginPath();
    ctx.arc(p.facing * 9.5, -23, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Big Expressive 2000s Cartoon Head
  ctx.fillStyle = av.skin;
  ctx.beginPath();
  ctx.arc(0, -42, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cute Rosy Cheeks (Má hồng!)
  const ex = p.facing * 2.6;
  ctx.fillStyle = 'rgba(251, 113, 133, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-7.5 + ex * 0.7, -38.5, 3.2, 2, 0, 0, Math.PI * 2);
  ctx.ellipse(7.5 + ex * 0.7, -38.5, 3.2, 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes (Peaceful smiling ^ ^ when bowing or blinking, big glossy cartoon eyes otherwise!)
  if (p.bowTimer > 0 || isBlinking) {
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-4.5 + ex, -42, 2.8, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(4.5 + ex, -42, 2.8, Math.PI, 0);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-4.5 + ex, -42.5, 3.6, 0, Math.PI * 2);
    ctx.arc(4.5 + ex, -42.5, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 1.7;
    ctx.stroke();

    ctx.fillStyle = '#1b2234';
    ctx.beginPath();
    ctx.arc(-4 + ex * 1.2, -42.5, 1.8, 0, Math.PI * 2);
    ctx.arc(5 + ex * 1.2, -42.5, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Glossy white eye catchlight
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-4.8 + ex * 1.2, -43.5, 0.8, 0, Math.PI * 2);
    ctx.arc(4.2 + ex * 1.2, -43.5, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cheerful Smile
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(ex * 0.6, -37.5, 3.4, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.stroke();

  // Hair / Hat per avatar style (Bigger & sharper!)
  ctx.lineWidth = 2.3;
  if (av.hairStyle === 'spiky') {
    ctx.fillStyle = av.hairColor;
    ctx.beginPath();
    ctx.moveTo(-13.5, -45);
    ctx.lineTo(-16, -57);
    ctx.lineTo(-6, -52);
    ctx.lineTo(0, -63);
    ctx.lineTo(7, -53);
    ctx.lineTo(15, -58);
    ctx.lineTo(13.5, -45);
    ctx.quadraticCurveTo(0, -50, -13.5, -45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (av.hairStyle === 'bun-bow') {
    ctx.fillStyle = av.hairColor;
    ctx.beginPath();
    ctx.arc(0, -57, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -45, 14, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(0, -53, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (av.hairStyle === 'neat-glasses') {
    ctx.fillStyle = av.hairColor;
    ctx.beginPath();
    ctx.arc(0, -45, 14, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 1.8;
    ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
    ctx.fillRect(-8.5 + ex, -45.5, 7.2, 6);
    ctx.strokeRect(-8.5 + ex, -45.5, 7.2, 6);
    ctx.fillRect(1.2 + ex, -45.5, 7.2, 6);
    ctx.strokeRect(1.2 + ex, -45.5, 7.2, 6);
  } else if (av.hairStyle === 'non-la') {
    // Iconic Vietnamese Nón Lá with pink chin ribbon!
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-11, -46);
    ctx.quadraticCurveTo(0, -30, 11, -46);
    ctx.stroke();
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.3;
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(0, -66);
    ctx.lineTo(22, -46);
    ctx.lineTo(-22, -46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-14, -52);
    ctx.lineTo(14, -52);
    ctx.stroke();
  } else if (av.hairStyle === 'granny-bun') {
    ctx.fillStyle = av.hairColor;
    ctx.beginPath();
    ctx.arc(0, -57, 5.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -45, 13.8, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    // Gold hairpin
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-7, -59);
    ctx.lineTo(8, -55);
    ctx.stroke();
  } else if (av.hairStyle === 'monk') {
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.arc(-3.5, -50, 1.3, 0, Math.PI * 2);
    ctx.arc(0, -51, 1.3, 0, Math.PI * 2);
    ctx.arc(3.5, -50, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Speech / Ritual Bubble above character (adjusted for bigger scale)
  if (p.bubbleTimer > 0 && p.bubbleText) {
    ctx.save();
    ctx.font = '800 12px "Baloo 2", sans-serif';
    const bw = ctx.measureText(p.bubbleText).width + 16;
    const by = y - (78 * sc) - bob;
    ctx.fillStyle = '#fffef2';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(x - bw * 0.5, by, bw, 22, 11);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b91c1c';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.bubbleText, x, by + 11);
    ctx.restore();
  }

  // Crisp Nickname Tag Pill underneath
  ctx.save();
  ctx.font = '800 11.5px "Baloo 2", sans-serif';
  const label = isSelf ? `★ ${p.nickname}` : p.nickname;
  const nw = ctx.measureText(label).width + 14;
  const ny = y + 10;
  ctx.fillStyle = isSelf
    ? 'rgba(250, 204, 21, 0.96)'
    : (isNpc ? 'rgba(51, 65, 85, 0.80)' : 'rgba(14, 165, 233, 0.94)');
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x - nw * 0.5, ny, nw, 19, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = isSelf ? '#451a03' : '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, ny + 9.5);
  ctx.restore();
}

function render() {
  const w = state.width;
  const h = state.height;
  const temple = getCurrentTemple();

  ctx.save();
  ctx.scale(state.dpr, state.dpr);
  ctx.clearRect(0, 0, w, h);

  // 1. Temple Courtyard & 4 Altars
  drawTempleBackground();

  // 2. Incense Smoke Wisps rising from altars
  for (let i = 0; i < state.smoke.length; i++) {
    const sm = state.smoke[i];
    const alpha = Math.max(0, 1 - sm.life / sm.maxLife) * 0.42;
    ctx.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Expanding Golden Bell Soundwaves
  for (let i = 0; i < state.bellRings.length; i++) {
    const br = state.bellRings[i];
    const alpha = Math.max(0, 1 - br.life / br.maxLife) * 0.72;
    ctx.strokeStyle = `rgba(253, 224, 71, ${alpha.toFixed(2)})`;
    ctx.lineWidth = 4 * (1 - br.life / br.maxLife) + 1;
    ctx.beginPath();
    ctx.arc(br.x, br.y, br.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 4. Depth-Sorted Pilgrims (Y-sorted so walking in front/behind looks natural!)
  const drawList = [];
  drawList.push({
    obj: Object.assign({}, state.player, {
      nickname: state.session.nickname,
      avatarId: state.session.avatarId
    }),
    isSelf: true,
    isNpc: false
  });

  state.remotePeers.forEach(rp => {
    drawList.push({ obj: rp, isSelf: false, isNpc: false });
  });

  if (state.showNpcs) {
    // Gently step back NPCs as real online users fill the hall
    const npcVisible = Math.max(0, 4 - Math.max(0, state.remotePeers.size - 1));
    for (let i = 0; i < npcVisible && i < state.npcs.length; i++) {
      drawList.push({ obj: state.npcs[i], isSelf: false, isNpc: true });
    }
  }

  drawList.sort((a, b) => a.obj.ny - b.obj.ny);
  for (let i = 0; i < drawList.length; i++) {
    drawPilgrim(drawList[i].obj, drawList[i].isSelf, drawList[i].isNpc);
  }

  // 5. Drifting Blossom Petals
  ctx.fillStyle = temple.petalColor;
  for (let i = 0; i < state.petals.length; i++) {
    const pt = state.petals[i];
    const px = pt.nx * w;
    const py = pt.ny * h;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(state.time * 1.5 + pt.phase);
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.ellipse(0, 0, pt.size, pt.size * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // 6. Celebration Particles
  for (let i = 0; i < state.particles.length; i++) {
    const p = state.particles[i];
    const alpha = Math.max(0, 1 - p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 7. Comic Popups (Soft shadow only, NO ctx.strokeText per art-and-ui-guide.md!)
  for (let i = 0; i < state.popups.length; i++) {
    const pop = state.popups[i];
    const prog = pop.life / pop.maxLife;
    const alpha = prog < 0.72 ? 1 : Math.max(0, 1 - (prog - 0.72) / 0.28);
    const scale = prog < 0.16 ? 0.65 + (prog / 0.16) * 0.45 : 1.05;
    ctx.save();
    ctx.translate(pop.x, pop.y - prog * 36);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;
    ctx.font = '800 18px "Coiny", "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(10, 20, 42, 0.62)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, 0, 0);
    ctx.restore();
  }

  ctx.restore();
}
