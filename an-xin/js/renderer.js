'use strict';

/* =========================================================================
   2D VECTOR CARTOON RENDERER — THÁNH ĂN XIN XÓM TRỌ
   2000s Flash vector style (#1b2234 ink outlines, vibrant fills, NO strokeText).
   ========================================================================= */
const Renderer = (function () {
  const INK = '#1b2234';
  let ctx = null;

  function init(canvas) {
    ctx = canvas.getContext('2d');
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpColor(hexA, hexB, t) {
    const a = parseInt(hexA.slice(1), 16);
    const b = parseInt(hexB.slice(1), 16);
    const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, t));
    const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t));
    const bl = Math.round(lerp(a & 255, b & 255, t));
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }

  function drawRoundRect(x, y, w, h, r) {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  /* -----------------------------------------------------------------------
     SKY, SUN/MOON, CLOUDS & STREET BACKDROP
     ----------------------------------------------------------------------- */
  function drawSky(w, h) {
    const b = state.skyBlend; // 0..2
    let topC, midC, botC;
    if (b <= 1) {
      topC = lerpColor('#2ea8ff', '#4f46e5', b);
      midC = lerpColor('#8ee0ff', '#fb7185', b);
      botC = lerpColor('#fff1b8', '#fdba74', b);
    } else {
      const t = b - 1;
      topC = lerpColor('#4f46e5', '#09152b', t);
      midC = lerpColor('#fb7185', '#172554', t);
      botC = lerpColor('#fdba74', '#1e3a8a', t);
    }

    const grad = ctx.createLinearGradient(0, 0, 0, CFG.SIDEWALK_TOP);
    grad.addColorStop(0, topC);
    grad.addColorStop(0.65, midC);
    grad.addColorStop(1, botC);
    ctx.fillStyle = grad;
    ctx.fillRect(-400, -300, w + 800, CFG.SIDEWALK_TOP + 320);

    // Night stars
    if (b > 1.15) {
      const alpha = Math.min(1, (b - 1.15) / 0.85);
      ctx.save();
      ctx.fillStyle = '#fef9c3';
      const stars = [
        [80, 42], [190, 28], [285, 62], [380, 32], [510, 48],
        [615, 25], [715, 58], [860, 36], [945, 72], [445, 84]
      ];
      for (let i = 0; i < stars.length; i++) {
        const tw = 0.55 + 0.45 * Math.sin(state.time * 3.2 + i * 1.7);
        ctx.globalAlpha = alpha * tw;
        ctx.beginPath();
        ctx.arc(stars[i][0], stars[i][1], 1.8 + (i % 2), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Clickable Sun / Moon
    drawSunOrMoon();

    // Soft ambient clouds
    for (let i = 0; i < state.ambientClouds.length; i++) {
      const c = state.ambientClouds[i];
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.s, c.s);
      ctx.fillStyle = b > 1.3 ? 'rgba(148,163,184,0.28)' : 'rgba(255,255,255,0.88)';
      ctx.beginPath();
      ctx.arc(-22, 4, 17, 0, Math.PI * 2);
      ctx.arc(0, -6, 23, 0, Math.PI * 2);
      ctx.arc(24, 3, 18, 0, Math.PI * 2);
      ctx.arc(4, 10, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawSunOrMoon() {
    const sx = CFG.SUN_X;
    const sy = CFG.SUN_Y;
    const isNight = state.dayPhase === 2;
    const hover = state.hoverTarget === 'sun';

    ctx.save();
    ctx.translate(sx, sy);
    if (hover) ctx.scale(1.09, 1.09);

    if (!isNight) {
      // Rotating sun rays
      ctx.save();
      ctx.rotate(state.time * 0.35);
      ctx.strokeStyle = state.dayPhase === 1 ? '#fb923c' : '#fde047';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * 32, Math.sin(ang) * 32);
        ctx.lineTo(Math.cos(ang) * 42, Math.sin(ang) * 42);
        ctx.stroke();
      }
      ctx.restore();

      // Sun disc
      ctx.fillStyle = state.dayPhase === 1 ? '#fb923c' : '#fde047';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cheeky cute sun face
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(-8, -3, 2.8, 0, Math.PI * 2);
      ctx.arc(8, -3, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 3, 7, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else {
      // Glowing crescent moon
      ctx.fillStyle = 'rgba(254, 240, 138, 0.2)';
      ctx.beginPath();
      ctx.arc(0, 0, 38, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 25, 0.3, Math.PI * 1.75);
      ctx.quadraticCurveTo(10, 0, Math.cos(0.3) * 25, Math.sin(0.3) * 25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBuildings() {
    const nightLit = state.skyBlend > 1.1;
    const baseY = CFG.SIDEWALK_TOP;

    // 1. Left Building: TẠP HÓA BÀ TƯ
    ctx.save();
    ctx.fillStyle = '#fde68a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillRect(18, baseY - 224, 256, 224);
    ctx.strokeRect(18, baseY - 224, 256, 224);

    // Roof ledge
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(10, baseY - 238, 272, 18);
    ctx.strokeRect(10, baseY - 238, 272, 18);

    // Signboard: TẠP HÓA BÀ TƯ
    drawRoundRect(34, baseY - 210, 224, 38, 8);
    ctx.fillStyle = '#dc2626';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.font = '800 18px "Coiny", "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TẠP HÓA BÀ TƯ', 146, baseY - 190);

    // Striped shop awning
    const stripes = 8;
    const sw = 240 / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#ffffff';
      ctx.fillRect(26 + i * sw, baseY - 162, sw, 26);
      ctx.strokeRect(26 + i * sw, baseY - 162, sw, 26);
    }

    // Shop doorway & display window
    ctx.fillStyle = nightLit ? '#fef08a' : '#7dd3fc';
    ctx.fillRect(42, baseY - 122, 114, 72);
    ctx.strokeRect(42, baseY - 122, 114, 72);
    // Snacks hanging inside window
    const snackColors = ['#ef4444', '#facc15', '#22c55e', '#38bdf8'];
    for (let s = 0; s < 4; s++) {
      ctx.fillStyle = snackColors[s];
      ctx.fillRect(52 + s * 25, baseY - 110, 16, 24);
      ctx.strokeRect(52 + s * 25, baseY - 110, 16, 24);
    }
    // Shop door
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(174, baseY - 122, 76, 122);
    ctx.strokeRect(174, baseY - 122, 76, 122);
    ctx.fillStyle = nightLit ? '#fef9c3' : '#bae6fd';
    ctx.fillRect(184, baseY - 110, 56, 54);
    ctx.strokeRect(184, baseY - 110, 56, 54);
    ctx.restore();

    // 2. Center Building: NHÀ TRỌ XÓM MÌNH (behind the beggar!)
    ctx.save();
    ctx.fillStyle = '#d1fae5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillRect(284, baseY - 252, 376, 252);
    ctx.strokeRect(284, baseY - 252, 376, 252);

    // Top cornice
    ctx.fillStyle = '#10b981';
    ctx.fillRect(278, baseY - 266, 388, 16);
    ctx.strokeRect(278, baseY - 266, 388, 16);

    // Sign: XÓM TRỌ VUI VẺ
    drawRoundRect(390, baseY - 242, 164, 30, 8);
    ctx.fillStyle = '#0ea5e9';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 14px "Coiny", "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('XÓM TRỌ GIÁ RẺ', 472, baseY - 226);

    // Upper floor windows + AC outdoor unit
    for (let w = 0; w < 2; w++) {
      const wx = 316 + w * 230;
      ctx.fillStyle = nightLit ? '#fde047' : '#bae6fd';
      ctx.fillRect(wx, baseY - 202, 74, 58);
      ctx.strokeRect(wx, baseY - 202, 74, 58);
      ctx.beginPath();
      ctx.moveTo(wx + 37, baseY - 202);
      ctx.lineTo(wx + 37, baseY - 144);
      ctx.moveTo(wx, baseY - 173);
      ctx.lineTo(wx + 74, baseY - 173);
      ctx.stroke();
    }

    // Balcony railing + swaying drying t-shirt!
    ctx.fillStyle = '#a7f3d0';
    ctx.fillRect(408, baseY - 166, 128, 22);
    ctx.strokeRect(408, baseY - 166, 128, 22);
    // Swaying shirt on clothesline
    ctx.save();
    ctx.translate(472, baseY - 196);
    ctx.rotate(Math.sin(state.time * 2.2) * 0.08);
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(14, 0);
    ctx.lineTo(22, 12);
    ctx.lineTo(14, 16);
    ctx.lineTo(12, 28);
    ctx.lineTo(-12, 28);
    ctx.lineTo(-14, 16);
    ctx.lineTo(-22, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Lower wall brick base + funny wall graffiti ("CẤM ĐỔ RÁC", "KHOAN CẮT BÊ TÔNG")
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(284, baseY - 46, 376, 46);
    ctx.strokeRect(284, baseY - 46, 376, 46);

    // Classic Vietnamese concrete-cutting wall stencil!
    ctx.fillStyle = '#1e3a8a';
    ctx.font = '800 11px "Baloo 2", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('KHOAN CẮT BÊ TÔNG', 310, baseY - 82);
    ctx.fillStyle = '#dc2626';
    ctx.fillText('WIFI FREE: XOMTRO2000', 310, baseY - 64);

    // Closed rolling shutter door behind beggar
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(410, baseY - 118, 134, 118);
    ctx.strokeRect(410, baseY - 118, 134, 118);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    for (let y = baseY - 104; y < baseY; y += 14) {
      ctx.beginPath();
      ctx.moveTo(412, y);
      ctx.lineTo(542, y);
      ctx.stroke();
    }
    ctx.restore();

    // 3. Right Building: TRÀ ĐÁ VỈA HÈ
    ctx.save();
    ctx.fillStyle = '#fed7aa';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillRect(674, baseY - 210, 308, 210);
    ctx.strokeRect(674, baseY - 210, 308, 210);

    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(668, baseY - 224, 320, 16);
    ctx.strokeRect(668, baseY - 224, 320, 16);

    drawRoundRect(796, baseY - 196, 164, 34, 8);
    ctx.fillStyle = '#16a34a';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef9c3';
    ctx.font = '800 15px "Coiny", "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TRÀ ĐÁ • HƯỚNG DƯƠNG', 878, baseY - 178);

    // Window
    ctx.fillStyle = nightLit ? '#fde047' : '#bae6fd';
    ctx.fillRect(820, baseY - 144, 116, 62);
    ctx.strokeRect(820, baseY - 144, 116, 62);
    ctx.restore();
  }

  function drawUtilityPoleAndWires() {
    const px = CFG.BREAKER_X;
    const baseY = CFG.SIDEWALK_TOP + 12;

    // Power wires sagging across the street (with 3 pigeons sitting on them!)
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-60, 132);
    ctx.quadraticCurveTo(475, 198, px, 140);
    ctx.stroke();

    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-60, 146);
    ctx.quadraticCurveTo(475, 212, px, 154);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(px, 140);
    ctx.quadraticCurveTo(880, 166, CFG.STAGE_W + 60, 134);
    ctx.stroke();
    ctx.restore();

    // Concrete Utility Pole
    ctx.save();
    const poleGrad = ctx.createLinearGradient(px - 14, 0, px + 14, 0);
    poleGrad.addColorStop(0, '#94a3b8');
    poleGrad.addColorStop(0.45, '#e2e8f0');
    poleGrad.addColorStop(1, '#64748b');
    ctx.fillStyle = poleGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillRect(px - 13, 98, 26, baseY - 98);
    ctx.strokeRect(px - 13, 98, 26, baseY - 98);

    // Crossbar + ceramic insulators
    ctx.fillStyle = '#475569';
    ctx.fillRect(px - 44, 128, 88, 10);
    ctx.strokeRect(px - 44, 128, 88, 10);
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(px - 36, 118, 10, 10);
    ctx.strokeRect(px - 36, 118, 10, 10);
    ctx.fillRect(px + 26, 118, 10, 10);
    ctx.strokeRect(px + 26, 118, 10, 10);

    // Street lamp arm at top
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(px - 6, 108);
    ctx.quadraticCurveTo(px - 32, 86, px - 64, 96);
    ctx.stroke();
    // Lamp head
    ctx.fillStyle = '#64748b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(px - 64, 98, 15, 7, 0.15, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Warm night streetlight cone
    if (state.skyBlend > 0.7) {
      const a = Math.min(0.28, (state.skyBlend - 0.7) * 0.24);
      const cone = ctx.createRadialGradient(px - 64, 104, 6, px - 64, 240, 210);
      cone.addColorStop(0, 'rgba(254, 240, 138, ' + (a * 1.9) + ')');
      cone.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(px - 76, 102);
      ctx.lineTo(px - 220, CFG.CURB_Y + 40);
      ctx.lineTo(px + 95, CFG.CURB_Y + 40);
      ctx.lineTo(px - 52, 102);
      ctx.closePath();
      ctx.fill();
    }

    // Yellow-black danger triangle
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(px, 192);
    ctx.lineTo(px + 13, 214);
    ctx.lineTo(px - 13, 214);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Mini bolt inside triangle
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(px + 1, 198);
    ctx.lineTo(px - 4, 206);
    ctx.lineTo(px, 206);
    ctx.lineTo(px - 2, 212);
    ctx.lineTo(px + 5, 204);
    ctx.lineTo(px + 1, 204);
    ctx.closePath();
    ctx.fill();

    // INTERACTIVE BREAKER BOX ("CẦU DAO ĐIỆN")
    const hover = state.hoverTarget === 'breaker';
    ctx.save();
    ctx.translate(px, CFG.BREAKER_Y);
    if (hover) ctx.scale(1.1, 1.1);
    drawRoundRect(-20, -24, 40, 48, 7);
    ctx.fillStyle = state.breaker.pulled > 0 ? '#fee2e2' : '#e2e8f0';
    ctx.fill();
    ctx.stroke();

    // Lever arm
    const leverY = state.breaker.pulled > 0 ? 12 : -10;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(28, leverY);
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(28, leverY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Mini lightning icon + LED
    ctx.fillStyle = state.breaker.pulled > 0 ? '#ef4444' : '#22c55e';
    ctx.beginPath();
    ctx.arc(-8, -12, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.font = '800 16px "Coiny", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⚡', 2, 6);
    ctx.restore();

    ctx.restore();

    // Draw the 3 interactive pigeons perched on the wire
    drawPigeons();
  }

  function drawPigeons() {
    for (let i = 0; i < state.pigeons.length; i++) {
      const p = state.pigeons[i];
      const hover = state.hoverTarget === 'pigeon_' + i;
      const bobY = Math.sin(p.bob) * 2.2;
      const puff = p.strain > 0 ? 1.18 : (hover ? 1.12 : 1);

      ctx.save();
      ctx.translate(p.x, p.y + bobY);
      ctx.scale(p.dir * puff, puff);

      // Tiny feet gripping wire
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-4, 6);
      ctx.lineTo(-4, 14);
      ctx.moveTo(4, 6);
      ctx.lineTo(4, 14);
      ctx.stroke();

      // Tail
      ctx.fillStyle = '#64748b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-10, 2);
      ctx.lineTo(-22, 8);
      ctx.lineTo(-18, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Plump body
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 10, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Wing
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.ellipse(-2, 1, 9, 5.5, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Head + iridescent neck
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(10, -10, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Beak
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(16, -11);
      ctx.lineTo(23, -8);
      ctx.lineTo(16, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Eye (straining when dropping bomb!)
      ctx.fillStyle = p.strain > 0 ? '#ef4444' : '#ffffff';
      ctx.beginPath();
      ctx.arc(12, -11, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(12.8, -11, 1.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  function drawSidewalkAndRoad(w, h) {
    // Sidewalk stone surface
    const swGrad = ctx.createLinearGradient(0, CFG.SIDEWALK_TOP, 0, CFG.CURB_Y);
    swGrad.addColorStop(0, '#e7d8b1');
    swGrad.addColorStop(1, '#d4c192');
    ctx.fillStyle = swGrad;
    ctx.fillRect(-400, CFG.SIDEWALK_TOP, w + 800, CFG.CURB_Y - CFG.SIDEWALK_TOP);

    // Perspective sidewalk tiles
    ctx.strokeStyle = 'rgba(27, 34, 52, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-400, CFG.SIDEWALK_TOP);
    ctx.lineTo(w + 400, CFG.SIDEWALK_TOP);
    ctx.moveTo(-400, CFG.SIDEWALK_TOP + 34);
    ctx.lineTo(w + 400, CFG.SIDEWALK_TOP + 34);
    ctx.moveTo(-400, CFG.SIDEWALK_TOP + 68);
    ctx.lineTo(w + 400, CFG.SIDEWALK_TOP + 68);
    for (let x = -200; x <= w + 200; x += 72) {
      ctx.moveTo(x, CFG.SIDEWALK_TOP);
      ctx.lineTo(x - 24, CFG.CURB_Y);
    }
    ctx.stroke();

    // Top border line
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-400, CFG.SIDEWALK_TOP);
    ctx.lineTo(w + 400, CFG.SIDEWALK_TOP);
    ctx.stroke();

    // Iconic Vietnamese Yellow-Black Caution Curb!
    const curbH = CFG.ROAD_Y - CFG.CURB_Y;
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-400, CFG.CURB_Y, w + 800, curbH);
    ctx.fillStyle = INK;
    for (let x = -380; x < w + 420; x += 68) {
      ctx.fillRect(x, CFG.CURB_Y, 34, curbH);
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.strokeRect(-400, CFG.CURB_Y, w + 800, curbH);

    // Asphalt street below curb
    const roadGrad = ctx.createLinearGradient(0, CFG.ROAD_Y, 0, h + 120);
    roadGrad.addColorStop(0, '#475569');
    roadGrad.addColorStop(1, '#334155');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(-400, CFG.ROAD_Y, w + 800, h - CFG.ROAD_Y + 300);

    // Dashed white street lane line
    ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
    for (let x = -200; x < w + 260; x += 86) {
      drawRoundRect(x, CFG.ROAD_Y + 56, 48, 8, 4);
      ctx.fill();
    }
  }

  /* -----------------------------------------------------------------------
     INTERACTIVE STREET PROPS
     ----------------------------------------------------------------------- */
  function drawSpeaker() {
    const sp = state.speaker;
    const hover = state.hoverTarget === 'speaker';
    const bounce = sp.on ? 1 + sp.pulse * 0.08 : (hover ? 1.06 : 1);

    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.scale(bounce, 2 - bounce);

    // Ground shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 36, 30, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Trolley handle
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-12, -32);
    ctx.lineTo(-12, -52);
    ctx.lineTo(12, -52);
    ctx.lineTo(12, -32);
    ctx.stroke();

    // Speaker cabinet
    drawRoundRect(-25, -34, 50, 68, 9);
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fill();
    ctx.stroke();

    // Top tweeter
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(0, -16, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Big woofer with rainbow LED ring when ON!
    const ledColors = ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#c084fc'];
    const ledC = sp.on ? ledColors[sp.beatStep % ledColors.length] : '#475569';
    ctx.fillStyle = ledC;
    ctx.beginPath();
    ctx.arc(0, 12, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 12, 13 + (sp.on ? sp.pulse * 2 : 0), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, 12, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Status tag
    drawRoundRect(-26, -68, 52, 18, 9);
    ctx.fillStyle = sp.on ? '#22c55e' : '#fef08a';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = sp.on ? '#ffffff' : INK;
    ctx.font = '800 10px "Coiny", "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sp.on ? 'ĐANG QUẨY' : 'LOA KÉO', 0, -58.5);
    ctx.restore();
  }

  function drawTrashCan() {
    const tr = state.trash;
    const hover = state.hoverTarget === 'trash';
    const shakeRot = tr.shake > 0 ? Math.sin(state.time * 48) * 0.14 : 0;

    ctx.save();
    ctx.translate(tr.x, tr.y);
    ctx.rotate(shakeRot);
    if (hover) ctx.scale(1.07, 1.07);

    // Shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
    ctx.beginPath();
    ctx.ellipse(0, 38, 30, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Green bin body
    ctx.fillStyle = '#16a34a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-24, -24);
    ctx.lineTo(24, -24);
    ctx.lineTo(19, 36);
    ctx.lineTo(-19, 36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Vertical ribs
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-9, -16); ctx.lineTo(-7, 28);
    ctx.moveTo(0, -16); ctx.lineTo(0, 28);
    ctx.moveTo(9, -16); ctx.lineTo(7, 28);
    ctx.stroke();

    // Lid (hinges open when clicked!)
    ctx.save();
    ctx.translate(-24, -24);
    ctx.rotate(-tr.lidOpen * 1.15);
    ctx.fillStyle = '#22c55e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    drawRoundRect(-4, -10, 56, 12, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(18, -16, 12, 6);
    ctx.strokeRect(18, -16, 12, 6);
    ctx.restore();

    // Label
    ctx.fillStyle = '#fef9c3';
    ctx.font = '800 10px "Coiny", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RÁC', 0, 12);
    ctx.restore();
  }

  function drawMatAndBowl() {
    // Ragged, dirty, torn straw mat ("Chiếu cói rách tả tơi") under the beggar
    ctx.save();
    ctx.translate(CFG.BEGGAR_X, CFG.BEGGAR_Y + 14);
    ctx.fillStyle = '#ca8a04';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-102, -22);
    ctx.lineTo(78, -22);
    ctx.lineTo(86, -12);
    ctx.lineTo(74, -6);
    ctx.lineTo(94, 4);
    ctx.lineTo(106, 22);
    ctx.lineTo(-42, 22);
    ctx.lineTo(-50, 14);
    ctx.lineTo(-62, 22);
    ctx.lineTo(-124, 22);
    ctx.lineTo(-114, 4);
    ctx.lineTo(-122, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Frayed straw whiskers sticking out of torn edges
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-120, 12); ctx.lineTo(-132, 14);
    ctx.moveTo(-115, -2); ctx.lineTo(-127, -5);
    ctx.moveTo(96, 8); ctx.lineTo(109, 10);
    ctx.moveTo(86, -14); ctx.lineTo(98, -16);
    ctx.stroke();

    // Faded worn-out red mat stripes
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-98, -13); ctx.lineTo(76, -13);
    ctx.moveTo(-112, 13); ctx.lineTo(94, 13);
    ctx.stroke();

    // Dirt stains & torn hole on mat
    ctx.fillStyle = 'rgba(71, 45, 22, 0.32)';
    ctx.beginPath();
    ctx.ellipse(-68, 2, 18, 7, 0.15, 0, Math.PI * 2);
    ctx.ellipse(42, 6, 22, 8, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d4c192';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(52, -4, 11, 5.5, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crumpled empty noodle wrapper lying beside the mat
    ctx.save();
    ctx.translate(-92, -10);
    ctx.rotate(-0.35);
    ctx.fillStyle = '#f87171';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-10, -5); ctx.lineTo(9, -7); ctx.lineTo(11, 5); ctx.lineTo(-8, 6);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-5, -3, 10, 4);
    ctx.restore();

    ctx.restore();

    // Chipped & cracked red plastic begging bowl
    const bw = state.bowl;
    const jiggle = bw.shake > 0 ? Math.sin(state.time * 55) * 4 : 0;
    ctx.save();
    ctx.translate(bw.x + jiggle, bw.y);

    // Shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 30, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pile of coins & banknotes inside bowl
    if (bw.fill > 0.02 || state.money > 0) {
      const coinCount = Math.min(10, 2 + Math.floor(bw.fill * 9));
      for (let i = 0; i < coinCount; i++) {
        ctx.fillStyle = i % 3 === 0 ? '#4ade80' : '#facc15';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(-14 + (i % 5) * 7, -4 - Math.floor(i / 5) * 6, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Bowl body (worn faded red with chipped crack!)
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-27, -4);
    ctx.quadraticCurveTo(-22, 16, 0, 16);
    ctx.quadraticCurveTo(22, 16, 27, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crack zigzag on the bowl
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(8, -1); ctx.lineTo(5, 5); ctx.lineTo(10, 9); ctx.lineTo(7, 14);
    ctx.stroke();

    // Bowl rim
    ctx.fillStyle = '#fca5a5';
    ctx.beginPath();
    ctx.ellipse(0, -4, 27, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(0, -4, 21, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* -----------------------------------------------------------------------
     LARGE, CRISP, UNOBSTRUCTED CARDBOARD STANDEE WITH REAL VIETQR IMAGE!
     ----------------------------------------------------------------------- */
  function drawQRSign() {
    const qr = state.qrSign;
    const hover = state.hoverTarget === 'qrsign';
    const isDragged = state.dragging === 'qrsign';
    const waveRot = qr.waveTimer > 0 ? Math.sin(state.time * 24) * 0.08 : 0;

    ctx.save();
    ctx.translate(qr.x, qr.y);
    ctx.rotate(qr.rot + waveRot);
    const sc = isDragged ? 1.07 : (hover ? 1.04 : 1);
    ctx.scale(sc, sc);

    // Pulsing VietQR signal rings behind the standee when glowing or hovered!
    if (qr.glow > 0 || hover) {
      ctx.save();
      const pulse = (state.time * 2.2) % 1;
      ctx.strokeStyle = 'rgba(168, 85, 247, ' + ((1 - pulse) * 0.72) + ')';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, -64, 72 + pulse * 52, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(250, 204, 21, ' + ((1 - ((pulse + 0.5) % 1)) * 0.68) + ')';
      ctx.beginPath();
      ctx.arc(0, -64, 72 + ((pulse + 0.5) % 1) * 52, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Ground shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 38, 76, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Back cardboard easel stand leg
    ctx.fillStyle = '#92400e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(46, -92);
    ctx.lineTo(90, 34);
    ctx.lineTo(72, 34);
    ctx.lineTo(36, -92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Large corrugated cardboard display panel (166 x 198)
    drawRoundRect(-83, -162, 166, 198, 10);
    ctx.fillStyle = '#d99b52';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.fill();
    ctx.stroke();

    // Subtle cardboard edge highlight
    ctx.strokeStyle = 'rgba(255, 243, 196, 0.45)';
    ctx.lineWidth = 2;
    drawRoundRect(-79, -158, 158, 190, 8);
    ctx.stroke();

    // Bold handwritten marker header (cleanly ABOVE the QR sheet — never overlapping!)
    ctx.fillStyle = '#7f1d1d';
    ctx.font = '800 13px "Coiny", "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('XIN 5K ĂN MÌ • QUÉT QR', 0, -147);

    // Pure-white quiet-zone backing sheet (148 x 160) so phone cameras scan effortlessly!
    drawRoundRect(-74, -134, 148, 160, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Corner masking tape ONLY on outer cardboard corners (ZERO overlap over QR code!)
    ctx.fillStyle = 'rgba(254, 249, 195, 0.92)';
    ctx.strokeStyle = 'rgba(124, 45, 18, 0.35)';
    ctx.lineWidth = 1;
    ctx.fillRect(-79, -138, 14, 6);
    ctx.fillRect(65, -138, 14, 6);
    ctx.fillRect(-79, 23, 14, 6);
    ctx.fillRect(65, 23, 14, 6);

    if (qrImageReady) {
      // Exact 494:544 aspect ratio -> 134 x 148 razor-sharp!
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(qrImage, -67, -128, 134, 148);
      ctx.restore();
    } else {
      ctx.fillStyle = '#4c1d95';
      ctx.font = '800 16px "Coiny", sans-serif';
      ctx.fillText('VIETQR TPBANK', 0, -54);
    }

    // Small crisp top pill ONLY above the cardboard panel (never covering QR!)
    if (hover || qr.glow > 0) {
      drawRoundRect(-56, -188, 112, 22, 11);
      ctx.fillStyle = '#9333ea';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.font = '800 11px "Coiny", sans-serif';
      ctx.fillText('📱 PHÓNG TO QR', 0, -176.5);
    }

    ctx.restore();
  }

  /* -----------------------------------------------------------------------
     DRAGGABLE WATER BUCKET (WITH SWIMMING GOLDFISH!)
     ----------------------------------------------------------------------- */
  function drawBucket() {
    const bk = state.bucket;
    const hover = state.hoverTarget === 'bucket';
    const isDrag = state.dragging === 'bucket';

    ctx.save();
    ctx.translate(bk.x, bk.y);
    ctx.rotate(bk.tilt);
    if (isDrag) ctx.scale(1.12, 1.12);
    else if (hover) ctx.scale(1.07, 1.07);

    // Ground shadow only when resting
    if (!isDrag) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.beginPath();
      ctx.ellipse(0, 24, 28, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wire handle
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, -16, 22, Math.PI, Math.PI * 2);
    ctx.stroke();

    // Bucket body (bright 2000s glossy blue)
    const bGrad = ctx.createLinearGradient(-24, 0, 24, 0);
    bGrad.addColorStop(0, '#0284c7');
    bGrad.addColorStop(0.42, '#38bdf8');
    bGrad.addColorStop(1, '#0369a1');
    ctx.fillStyle = bGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-24, -18);
    ctx.lineTo(24, -18);
    ctx.lineTo(18, 22);
    ctx.lineTo(-18, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rim & water inside
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath();
    ctx.ellipse(0, -18, 24, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (bk.water > 0.05) {
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.ellipse(0, -17, 19 * Math.min(1, bk.water + 0.3), 4.8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cute peeking goldfish fin!
      const fx = Math.sin(state.time * 4) * 6;
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(fx, -18, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pouring water stream when tilted!
    if (bk.pouring) {
      const dir = bk.tilt > 0 ? 1 : -1;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.86)';
      ctx.beginPath();
      ctx.moveTo(dir * 18, -14);
      ctx.quadraticCurveTo(dir * 34, 18, dir * 24, 62);
      ctx.lineTo(dir * 10, 62);
      ctx.quadraticCurveTo(dir * 18, 18, dir * 8, -14);
      ctx.closePath();
      ctx.fill();
    }

    // Label badge when idle
    if (!isDrag) {
      drawRoundRect(-29, -52, 58, 17, 8);
      ctx.fillStyle = '#e0f2fe';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0369a1';
      ctx.font = '800 9.5px "Coiny", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('KÉO XÔ 🪣', 0, -43);
    }
    ctx.restore();
  }

  /* -----------------------------------------------------------------------
     DRAGGABLE CHEEKY CARTOON POOP
     ----------------------------------------------------------------------- */
  function drawPoopProp() {
    const pp = state.poop;
    if (pp.respawnTimer > 0) return;
    const hover = state.hoverTarget === 'poop';
    const isDrag = state.dragging === 'poop';

    ctx.save();
    ctx.translate(pp.x, pp.y);
    if (isDrag) ctx.scale(1.18, 1.18);
    else if (hover) ctx.scale(1.1, 1.1);

    // Green stink waves
    ctx.strokeStyle = '#a3e635';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    const wv = Math.sin(state.time * 6) * 2.5;
    for (let s = -1; s <= 1; s++) {
      ctx.beginPath();
      ctx.moveTo(s * 8, -22);
      ctx.quadraticCurveTo(s * 8 + wv, -29, s * 8 - wv, -35);
      ctx.stroke();
    }

    // 3-tier swirl body (matching do-min / dao-vang!)
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.ellipse(0, 8, 20, 9, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#854d0e';
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 8, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.moveTo(-9, -4);
    ctx.quadraticCurveTo(-5, -17, 3, -20);
    ctx.quadraticCurveTo(2, -11, 9, -4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Mischievous eyes
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-5, 0, 3.5, 0, Math.PI * 2);
    ctx.arc(5, 0, 3.5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-4.2, 0, 1.5, 0, Math.PI * 2);
    ctx.arc(5.8, 0, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // 2 orbiting flies
    ctx.fillStyle = INK;
    for (let f = 0; f < 2; f++) {
      const a = pp.fliesPhase + f * Math.PI;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 22, -12 + Math.sin(a * 1.4) * 8, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (hover && !isDrag && !pp.placedOnRoad) {
      drawRoundRect(-28, -56, 56, 17, 8);
      ctx.fillStyle = '#fef08a';
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#78350f';
      ctx.font = '800 9.5px "Coiny", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('KÉO MÌN 💩', 0, -47);
    }
    ctx.restore();
  }

  /* -----------------------------------------------------------------------
     DRAGGABLE STORM CLOUD & LIGHTNING BOLT
     ----------------------------------------------------------------------- */
  function drawStormCloud() {
    const cl = state.cloud;
    const hover = state.hoverTarget === 'cloud';
    const isDrag = state.dragging === 'cloud';

    // Lightning bolt from cloud to beggar!
    if (cl.lightningTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#38e8ff';
      ctx.lineWidth = 11;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cl.x, cl.y + 20);
      ctx.lineTo(cl.lightningX - 24, (cl.y + CFG.BEGGAR_Y) * 0.45);
      ctx.lineTo(cl.lightningX + 18, (cl.y + CFG.BEGGAR_Y) * 0.52);
      ctx.lineTo(cl.lightningX - 10, (cl.y + CFG.BEGGAR_Y) * 0.76);
      ctx.lineTo(cl.lightningX, CFG.BEGGAR_Y - 58);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(cl.x, cl.y + Math.sin(state.time * 2.5) * 3);
    if (isDrag) ctx.scale(1.12, 1.12);
    else if (hover) ctx.scale(1.07, 1.07);

    // Glow when charging lightning
    if (cl.charge > 0.1) {
      ctx.fillStyle = 'rgba(250, 204, 21, ' + (cl.charge * 0.45) + ')';
      ctx.beginPath();
      ctx.arc(0, 4, 52, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cloud puffs
    ctx.fillStyle = cl.raining ? '#475569' : '#64748b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-28, 6, 20, 0, Math.PI * 2);
    ctx.arc(-8, -10, 25, 0, Math.PI * 2);
    ctx.arc(18, -6, 23, 0, Math.PI * 2);
    ctx.arc(32, 8, 17, 0, Math.PI * 2);
    ctx.arc(2, 14, 21, 0, Math.PI * 2);
    ctx.fill();

    // Outer silhouette stroke
    ctx.beginPath();
    ctx.arc(-28, 6, 20, 0.4 * Math.PI, 1.55 * Math.PI);
    ctx.arc(-8, -10, 25, 1.05 * Math.PI, 1.95 * Math.PI);
    ctx.arc(18, -6, 23, 1.15 * Math.PI, 2.05 * Math.PI);
    ctx.arc(32, 8, 17, 1.65 * Math.PI, 0.55 * Math.PI);
    ctx.lineTo(-28, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Grumpy cartoon storm eyes!
    ctx.fillStyle = cl.charge > 0.3 ? '#fef08a' : '#ffffff';
    ctx.beginPath();
    ctx.arc(-10, 3, 5, 0, Math.PI * 2);
    ctx.arc(10, 3, 5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-9, 3, 2, 0, Math.PI * 2);
    ctx.arc(9, 3, 2, 0, Math.PI * 2);
    ctx.fill();
    // Angry eyebrows
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-17, -4); ctx.lineTo(-4, 0);
    ctx.moveTo(17, -4); ctx.lineTo(4, 0);
    ctx.stroke();

    if (!isDrag && !cl.raining) {
      drawRoundRect(-34, -48, 68, 17, 8);
      ctx.fillStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = '800 9px "Coiny", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('KÉO MÂY 🌩️', 0, -39);
    }
    ctx.restore();
  }

  /* -----------------------------------------------------------------------
     STAR OF THE SHOW: THÁNH ĂN XIN (RICH PROCEDURAL ANIMATION!)
     ----------------------------------------------------------------------- */
  function drawBeggar() {
    const b = state.beggar;
    const isXRay = b.xrayTimer > 0 && Math.floor(state.time * 24) % 2 === 0;
    const isDancing = b.mood === 'dancing';
    const isChased = b.mood === 'dog_chased';

    // Electric arc from breaker box when triggered!
    if (state.breaker.arcTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#38e8ff';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(CFG.BREAKER_X, CFG.BREAKER_Y);
      ctx.lineTo((CFG.BREAKER_X + b.x) * 0.55 + Math.sin(state.time * 60) * 18, 286);
      ctx.lineTo((CFG.BREAKER_X + b.x) * 0.45 - Math.sin(state.time * 55) * 16, 336);
      ctx.lineTo(b.x, b.y - 46);
      ctx.stroke();
      ctx.strokeStyle = '#fff04d';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    // Shiver when soaked or electrocuted
    let jitterX = 0;
    if (b.xrayTimer > 0) jitterX = Math.sin(state.time * 95) * 7;
    else if (b.mood === 'soaked') jitterX = Math.sin(state.time * 48) * 3;

    const danceBob = isDancing ? Math.abs(Math.sin(state.time * 11)) * -18 : 0;
    const danceSway = isDancing ? Math.sin(state.time * 5.5) * 0.14 : 0;
    const breathY = Math.sin(state.time * 3.4) * 1.6;

    // Disco spotlight when dancing!
    if (isDancing) {
      const cols = ['rgba(244,114,182,0.34)', 'rgba(56,189,248,0.34)', 'rgba(250,204,21,0.34)'];
      ctx.fillStyle = cols[state.speaker.beatStep % cols.length];
      ctx.beginPath();
      ctx.ellipse(b.x, CFG.BEGGAR_Y + 14, 72, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.translate(b.x + jitterX, b.y + danceBob);
    ctx.rotate(b.rot + danceSway);
    ctx.scale(b.scaleX, b.scaleY);

    // Character shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 10 - danceBob * 0.5, 36, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // --- X-RAY SKELETON FLASH MODE (Signature Art Guide FX!) ---
    if (isXRay) {
      drawBeggarXRay();
      ctx.restore();
      return;
    }

    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;

    // 1. LEGS (Ragged patched shorts + dirty dusty bare foot & worn flip-flop!)
    if (isDancing || isChased) {
      const legSwing = Math.sin(state.time * (isChased ? 24 : 11)) * 12;
      // Torn faded denim-slate shorts with ragged hem
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(-18, -22);
      ctx.lineTo(18, -22);
      ctx.lineTo(20, -4);
      ctx.lineTo(12, -8);
      ctx.lineTo(6, -3);
      ctx.lineTo(0, -9);
      ctx.lineTo(-7, -3);
      ctx.lineTo(-14, -8);
      ctx.lineTo(-20, -4);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Dusty legs & one missing shoe!
      ctx.strokeStyle = '#eab686';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-9, -6); ctx.lineTo(-12 - legSwing, 8);
      ctx.moveTo(9, -6); ctx.lineTo(12 + legSwing, 8);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      // Left worn-out yellow slipper, right dusty bare foot!
      ctx.fillStyle = '#ca8a04';
      ctx.beginPath();
      ctx.ellipse(-12 - legSwing, 10, 9, 5, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d4a373';
      ctx.beginPath();
      ctx.ellipse(12 + legSwing, 10, 8.5, 4.8, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else {
      // Cross-legged sitting ragged patched shorts
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.ellipse(-18, 2, 19, 10.5, 0.2, 0, Math.PI * 2);
      ctx.ellipse(18, 2, 19, 10.5, -0.2, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Sewn beige patch on left knee
      ctx.fillStyle = '#a8a29e';
      ctx.lineWidth = 1.8;
      ctx.fillRect(-25, -3, 11, 8);
      ctx.strokeRect(-25, -3, 11, 8);

      // One worn-out chipped flip-flop + one dusty bare foot with toes!
      ctx.lineWidth = 2.4;
      ctx.fillStyle = '#ca8a04';
      ctx.beginPath();
      ctx.ellipse(-27, 6, 9.5, 5.5, -0.3, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#d4a373';
      ctx.beginPath();
      ctx.ellipse(27, 6, 9, 5.5, 0.3, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Dirt smudge on bare foot
      ctx.fillStyle = 'rgba(71, 45, 22, 0.45)';
      ctx.beginPath();
      ctx.arc(29, 6, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. TORSO (Super Ragged, Torn, Patched & Dirt-Stained Beggar Shirt!)
    ctx.save();
    const hunchY = (b.mood === 'idle' || b.mood === 'begging' || b.mood === 'soaked') ? 3 : 0;
    ctx.translate(0, breathY + hunchY);

    // Jagged torn ragged t-shirt silhouette!
    ctx.fillStyle = b.charred > 0.35 ? '#334155' : '#c26d3a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-18, -46);
    ctx.quadraticCurveTo(0, -49, 18, -46);
    ctx.quadraticCurveTo(26, -42, 26, -24);
    ctx.lineTo(25, -2);
    // Jagged tattered bottom hem!
    ctx.lineTo(18, -8);
    ctx.lineTo(12, 1);
    ctx.lineTo(5, -7);
    ctx.lineTo(-2, 2);
    ctx.lineTo(-9, -7);
    ctx.lineTo(-16, 1);
    ctx.lineTo(-24, -4);
    ctx.lineTo(-25, -24);
    ctx.quadraticCurveTo(-26, -42, -18, -46);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Faded dirty yellow stripe (broken/torn in middle!)
    ctx.fillStyle = b.charred > 0.35 ? '#475569' : '#ca8a04';
    ctx.fillRect(-23, -27, 20, 8);
    ctx.fillRect(4, -27, 19, 8);

    // Mud & grime splatters on shirt!
    ctx.fillStyle = 'rgba(58, 36, 18, 0.38)';
    ctx.beginPath();
    ctx.ellipse(-11, -13, 8, 5, 0.3, 0, Math.PI * 2);
    ctx.ellipse(11, -34, 7, 4.5, -0.2, 0, Math.PI * 2);
    ctx.ellipse(2, -18, 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Torn hole in shirt showing tummy skin!
    ctx.fillStyle = '#e6b88a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-13, -34, 5.5, 4, -0.2, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Sewn Patch #1 (Olive green with cross stitches X)
    ctx.fillStyle = '#65a30d';
    ctx.fillRect(6, -41, 14, 12);
    ctx.strokeRect(6, -41, 14, 12);
    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(4, -38); ctx.lineTo(8, -38);
    ctx.moveTo(4, -32); ctx.lineTo(8, -32);
    ctx.moveTo(18, -35); ctx.lineTo(22, -35);
    ctx.moveTo(13, -43); ctx.lineTo(13, -39);
    ctx.stroke();

    // Sewn Patch #2 (Faded grey denim patch on lower left)
    ctx.fillStyle = '#64748b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.fillRect(-19, -22, 13, 11);
    ctx.strokeRect(-19, -22, 13, 11);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-15, -19); ctx.lineTo(-10, -14);
    ctx.moveTo(-10, -19); ctx.lineTo(-15, -14);
    ctx.stroke();

    // Loose collar rip
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -45); ctx.lineTo(-2, -38); ctx.lineTo(5, -45);
    ctx.stroke();

    // 3. ARMS (Context-sensitive animations!)
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    if (isDancing) {
      const pump = Math.sin(state.time * 11) * 14;
      drawArm(-22, -36, -42, -52 + pump);
      drawArm(22, -36, 42, -52 - pump);
    } else if (b.mood === 'eating') {
      drawArm(-22, -32, -10, -24);
      drawArm(22, -32, 12, -24);
      // Steaming red Hảo Hảo noodle cup in hands!
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(-14, -30); ctx.lineTo(14, -30);
      ctx.lineTo(10, -10); ctx.lineTo(-10, -10);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-11, -24, 22, 6);
    } else if (b.mood === 'rich_flex') {
      drawArm(-22, -34, -34, -18);
      drawArm(22, -34, 40, -52);
      drawRoundRect(34, -68, 16, 26, 4);
      ctx.fillStyle = '#0f172a';
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(37, -64, 10, 18);
    } else if (b.mood === 'punched' || b.mood === 'kicked') {
      drawArm(-22, -36, -44, -44);
      drawArm(22, -36, 44, -44);
    } else {
      // Shaking begging arm outstretched pitifully toward bowl!
      const shake = Math.sin(state.time * 10) * 4.5;
      drawArm(-22, -32, -44, -16 + shake);
      drawArm(22, -32, 34, -14 - shake * 0.5);
    }

    // 4. HEAD (Scruffy, dirty, pitifully hilarious face!)
    ctx.save();
    const headTilt = b.mood === 'sleeping' ? 0.24 : (b.mood === 'punched' ? -0.25 : Math.sin(state.time * 2.4) * 0.055);
    ctx.translate(0, -64);
    ctx.rotate(headTilt);

    // Skin slightly dustier/sun-tanned
    const baseSkin = b.charred > 0.35 ? '#64748b' : (b.stink > 0.3 ? '#bef264' : '#f1c294');
    ctx.fillStyle = baseSkin;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(-26, 2, 6.5, 0, Math.PI * 2);
    ctx.arc(26, 2, 6.5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Head circle
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Dirt & soot smudges on cheeks & forehead (looks genuinely grimy!)
    if (b.wetness < 0.4) {
      ctx.fillStyle = 'rgba(74, 52, 35, 0.34)';
      ctx.beginPath();
      ctx.ellipse(-15, 7, 7, 4, -0.3, 0, Math.PI * 2);
      ctx.ellipse(14, -10, 6, 3.2, 0.25, 0, Math.PI * 2);
      ctx.ellipse(15, 9, 5.5, 3, 0.3, 0, Math.PI * 2);
      ctx.fill();
      // Smudge scratch lines
      ctx.strokeStyle = 'rgba(74, 52, 35, 0.5)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-18, 6); ctx.lineTo(-11, 5);
      ctx.moveTo(-17, 9); ctx.lineTo(-12, 8);
      ctx.stroke();
    }

    // Crooked Urgo Band-Aid stuck on right cheek!
    ctx.save();
    ctx.translate(14, 7);
    ctx.rotate(-0.35);
    drawRoundRect(-7, -3.5, 14, 7, 2.5);
    ctx.fillStyle = '#fde68a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-2.5, -2.5, 5, 5);
    ctx.restore();

    // Scruffy patchy stubble beard & messy chin whiskers!
    ctx.fillStyle = 'rgba(30, 41, 59, 0.55)';
    const stubble = [
      [-12, 16], [-8, 19], [-4, 21], [0, 22], [5, 21], [9, 19], [13, 16],
      [-10, 12], [10, 12], [-5, 17], [5, 17], [0, 19]
    ];
    for (let st = 0; st < stubble.length; st++) {
      ctx.beginPath();
      ctx.arc(stubble[st][0], stubble[st][1], 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-7, 23); ctx.lineTo(-9, 28);
    ctx.moveTo(-1, 24); ctx.lineTo(-1, 29);
    ctx.moveTo(5, 23); ctx.lineTo(7, 28);
    ctx.stroke();

    // Chilly blue cheek tint when soaked
    if (b.wetness > 0.25) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.beginPath();
      ctx.arc(-13, 8, 6, 0, Math.PI * 2);
      ctx.arc(13, 8, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.mood === 'eating' || b.mood === 'dancing' || b.mood === 'rich_flex') {
      ctx.fillStyle = 'rgba(251, 113, 133, 0.48)';
      ctx.beginPath();
      ctx.arc(-14, 7, 5.5, 0, Math.PI * 2);
      ctx.arc(14, 7, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // --- HAIR (Messy Tangled Bird's-Nest Spiky Hair + Dry Leaf/Straw!) ---
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    if (b.charred > 0.35) {
      // Giant puffy Afro after electrocution!
      ctx.beginPath();
      ctx.arc(-18, -18, 16, 0, Math.PI * 2);
      ctx.arc(0, -26, 19, 0, Math.PI * 2);
      ctx.arc(18, -18, 16, 0, Math.PI * 2);
      ctx.arc(-24, -6, 12, 0, Math.PI * 2);
      ctx.arc(24, -6, 12, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (b.wetness > 0.25) {
      // Flat soggy dripping bangs!
      ctx.beginPath();
      ctx.arc(0, -4, 26, Math.PI, Math.PI * 2);
      ctx.lineTo(24, 4);
      ctx.lineTo(14, -4);
      ctx.lineTo(4, 6);
      ctx.lineTo(-6, -4);
      ctx.lineTo(-16, 5);
      ctx.lineTo(-24, -2);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else {
      // Super messy unkempt spiky hair ("Tóc bù xù lâu ngày chưa gội")
      ctx.beginPath();
      ctx.moveTo(-26, -3);
      ctx.lineTo(-33, -19);
      ctx.lineTo(-20, -18);
      ctx.lineTo(-24, -34);
      ctx.lineTo(-11, -22);
      ctx.lineTo(-6, -40);
      ctx.lineTo(2, -25);
      ctx.lineTo(12, -39);
      ctx.lineTo(17, -21);
      ctx.lineTo(31, -28);
      ctx.lineTo(24, -14);
      ctx.lineTo(31, -8);
      ctx.lineTo(24, -2);
      ctx.quadraticCurveTo(0, -14, -26, -3);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Stray frizzy hairs & a tiny dry leaf + straw twig stuck in his hair!
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-14, -24); ctx.lineTo(-24, -36);
      ctx.stroke();
      ctx.fillStyle = '#84cc16';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(18, -26, 6.5, 3.2, -0.5, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }

    // Swollen red cartoon head bumps (1..3)
    for (let bm = 0; bm < b.bumps; bm++) {
      const bx = (bm - 1) * 11;
      const by = -28 - (bm === 1 ? 6 : 0) + Math.sin(state.time * 14 + bm) * 1.5;
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fca5a5';
      ctx.beginPath();
      ctx.arc(bx - 2, by - 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // White bird poop splat on top of head!
    if (b.birdPoop > 0.1) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(2, -23, 13, 6, 0.1, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.arc(10, -14, 3.5, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }

    // Flopping Goldfish on top of head after bucket splash!
    if (b.fishOnHead > 0) {
      ctx.save();
      ctx.translate(4, -32);
      ctx.rotate(Math.sin(state.time * 26) * 0.45);
      ctx.fillStyle = '#f97316';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-10, 0); ctx.lineTo(-19, -7); ctx.lineTo(-19, 7);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(5, -2, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(5.8, -2, 1.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // --- EYES & EXPRESSION ---
    drawBeggarFace(b);

    // Dizzy spinning stars when punched/kicked!
    if (b.mood === 'punched' || b.mood === 'kicked') {
      for (let s = 0; s < 3; s++) {
        const a = state.time * 7 + (s * Math.PI * 2) / 3;
        const sx = Math.cos(a) * 28;
        const sy = -36 + Math.sin(a) * 8;
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      }
    }

    // Sleeping snot bubble!
    if (b.mood === 'sleeping') {
      const br = 6 + Math.sin(state.time * 3) * 4;
      ctx.fillStyle = 'rgba(125, 211, 252, 0.72)';
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(10, 10, br, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }

    ctx.restore(); // end head

    // 2 tiny comical flies lazily orbiting the dirty beggar (more when stinky!)
    if (b.wetness < 0.45 && b.mood !== 'rich_flex') {
      const flyCount = b.stink > 0.2 ? 4 : 2;
      ctx.fillStyle = INK;
      for (let f = 0; f < flyCount; f++) {
        const fa = state.time * 4.2 + f * 2.1;
        const fx = Math.cos(fa) * 34;
        const fy = -58 + Math.sin(fa * 1.7) * 18;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore(); // end breath
    ctx.restore(); // end beggar

    // Beggar Comic Speech Bubble (nudged slightly left so it NEVER overlaps the big QR sign!)
    if (b.speechTimer > 0 && b.speech) {
      drawSpeechBubble(b.x - 32, b.y - 126, b.speech, '#fffef2', INK);
    }
  }

  function drawArm(x1, y1, x2, y2) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = '#ffdbac';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Hand
    ctx.fillStyle = '#ffdbac';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(x2, y2, 6, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }

  function drawBeggarFace(b) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;

    // Look vector toward cursor
    const dx = state.pointer.x - b.x;
    const dy = state.pointer.y - (b.y - 64);
    const dist = Math.hypot(dx, dy) || 1;
    const lookX = (dx / dist) * 2.4;
    const lookY = (dy / dist) * 2.0;

    if (b.sunglasses > 0) {
      // Cool boss sunglasses!
      ctx.fillStyle = '#0f172a';
      drawRoundRect(-20, -7, 18, 12, 3);
      ctx.fill(); ctx.stroke();
      drawRoundRect(2, -7, 18, 12, 3);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-2, -2); ctx.lineTo(2, -2);
      ctx.stroke();
      // White glare
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillRect(-16, -4, 6, 3);
      ctx.fillRect(6, -4, 6, 3);
    } else if (b.mood === 'punched' || b.mood === 'kicked') {
      // Squeezed > < pain eyes
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-15, -6); ctx.lineTo(-7, -1); ctx.lineTo(-15, 4);
      ctx.moveTo(15, -6); ctx.lineTo(7, -1); ctx.lineTo(15, 4);
      ctx.stroke();
    } else if (b.mood === 'sleeping' || b.isBlinking) {
      // Closed peaceful eyes
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(-10, -1, 6, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(10, -1, 6, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else if (b.mood === 'bird_pooped') {
      // Deadpan dot eyes
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(-10, -1, 3, 0, Math.PI * 2);
      ctx.arc(10, -1, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Exhausted dark under-eye bags ("quầng thâm mắt mất ngủ")
      ctx.strokeStyle = 'rgba(71, 85, 105, 0.65)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(-10, 1, 8.2, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(10, 1, 8.2, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();

      // Expressive big cartoon eyes tracking pointer!
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(-10, -2, 7, 8, 0, 0, Math.PI * 2);
      ctx.ellipse(10, -2, 7, 8, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(-10 + lookX, -2 + lookY, 3.3, 0, Math.PI * 2);
      ctx.arc(10 + lookX, -2 + lookY, 3.3, 0, Math.PI * 2);
      ctx.fill();

      // Sparkling puppy-dog watery eye highlights
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-12 + lookX * 0.4, -5, 2.2, 0, Math.PI * 2);
      ctx.arc(8 + lookX * 0.4, -5, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Pitifully trembling eyebrows + rolling watery teardrops when idle/begging/soaked!
      if (b.mood === 'idle' || b.mood === 'begging' || b.mood === 'soaked') {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-18, -9); ctx.lineTo(-5, -14);
        ctx.moveTo(18, -9); ctx.lineTo(5, -14);
        ctx.stroke();

        // Shimmering tear pool & animated rolling tear drop!
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.ellipse(-10, 4.5, 5.5, 2.2, 0, 0, Math.PI * 2);
        ctx.ellipse(10, 4.5, 5.5, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
        const tearDropY = ((state.time * 20) % 12);
        ctx.beginPath();
        ctx.arc(-14, 6 + tearDropY, 2.2, 0, Math.PI * 2);
        ctx.arc(14, 9 + ((tearDropY + 6) % 12), 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Red sniffly nose + animated wobbling sniffle drop when pitiful!
    if (b.mood === 'idle' || b.mood === 'begging' || b.mood === 'soaked') {
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(0, 5, 3.2, 0, Math.PI * 2);
      ctx.fill();
      const sniff = Math.sin(state.time * 5) * 1.4;
      ctx.fillStyle = 'rgba(125, 211, 252, 0.85)';
      ctx.beginPath();
      ctx.ellipse(2, 9 + sniff * 0.5, 2, 3.2 + sniff * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // MOUTH
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    if (b.mood === 'dancing' || b.mood === 'rich_flex' || b.mood === 'eating') {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, 10, 8, 0, Math.PI);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (b.mood === 'punched' || b.mood === 'kicked' || b.mood === 'dog_chased' || b.mood === 'electrocuted') {
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.ellipse(0, 13, 7, 9, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (b.mood === 'stinky' || b.mood === 'soaked') {
      // Wavy shivering mouth
      ctx.beginPath();
      ctx.moveTo(-9, 13);
      ctx.quadraticCurveTo(-4, 9, 0, 13);
      ctx.quadraticCurveTo(4, 17, 9, 13);
      ctx.stroke();
    } else if (b.mood === 'bird_pooped') {
      ctx.beginPath();
      ctx.moveTo(-8, 13); ctx.lineTo(8, 13);
      ctx.stroke();
    } else {
      // Quivering puppy beggar pout
      const talk = b.mouthOpen > 0 ? Math.abs(Math.sin(state.time * 22)) * 4 : 0;
      ctx.beginPath();
      ctx.arc(0, 16 - talk * 0.5, 7, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  }

  function drawBeggarXRay() {
    // Signature X-Ray Electric Shock Skeleton (dark #09152b silhouette + glowing cyan-white bones!)
    ctx.fillStyle = '#09152b';
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 3;
    // Silhouette body + head
    ctx.beginPath();
    ctx.arc(0, -64, 29, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    drawRoundRect(-27, -46, 54, 52, 16);
    ctx.fill(); ctx.stroke();

    // Glowing white-cyan skull
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(0, -67, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-10, -54, 20, 10);
    ctx.fillStyle = '#09152b';
    ctx.beginPath();
    ctx.arc(-6, -68, 4.5, 0, Math.PI * 2);
    ctx.arc(6, -68, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Spine & ribcage
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -44); ctx.lineTo(0, -8);
    ctx.moveTo(-14, -36); ctx.lineTo(14, -36);
    ctx.moveTo(-16, -27); ctx.lineTo(16, -27);
    ctx.moveTo(-12, -18); ctx.lineTo(12, -18);
    ctx.stroke();
  }

  /* -----------------------------------------------------------------------
     ANIMATED NPCS (8 DISTINCT STREET CHARACTERS!)
     ----------------------------------------------------------------------- */
  function drawNPCs() {
    // Sort by y so closer NPCs draw in front cleanly (small array <= 7)
    const sorted = state.npcs.slice().sort((a, b) => a.y - b.y);
    for (let i = 0; i < sorted.length; i++) {
      const n = sorted[i];
      if (n.type.id === 'dog') {
        drawDogNPC(n);
      } else {
        drawHumanNPC(n);
      }
      if (n.speechTimer > 0 && n.speech) {
        drawSpeechBubble(n.x, n.y - (n.type.id === 'dog' ? 62 : 112), n.speech, '#ffffff', INK);
      }
    }
  }

  function drawHumanNPC(n) {
    const t = n.type;
    const walking = n.ai === 'walk' || n.ai === 'flee';
    const swing = walking ? Math.sin(n.walkPhase) * 12 : 0;
    const bob = walking ? Math.abs(Math.sin(n.walkPhase)) * -4 : 0;

    ctx.save();
    ctx.translate(n.x, n.y + bob);
    ctx.rotate(n.rot);

    // Ground shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 6 - bob, 22, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(n.dir, 1);

    // Legs
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-5, -24); ctx.lineTo(-5 + swing, 2);
    ctx.moveTo(5, -24); ctx.lineTo(5 - swing, 2);
    ctx.stroke();

    ctx.strokeStyle = t.pants;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(-5, -24); ctx.lineTo(-5 + swing, 2);
    ctx.moveTo(5, -24); ctx.lineTo(5 - swing, 2);
    ctx.stroke();

    // Backpack for Student / Delivery Box for Shipper
    if (t.id === 'student') {
      drawRoundRect(-22, -58, 14, 24, 5);
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.fill(); ctx.stroke();
    } else if (t.id === 'shipper') {
      drawRoundRect(-28, -62, 20, 26, 4);
      ctx.fillStyle = '#16a34a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-24, -52, 12, 6);
    }

    // Torso
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    drawRoundRect(-15, -60, 30, 38, 10);
    ctx.fillStyle = t.coat;
    ctx.fill(); ctx.stroke();

    // Special outfit details
    if (t.id === 'thief') {
      // Classic burglar horizontal stripes!
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-13, -52, 26, 5);
      ctx.fillRect(-13, -40, 26, 5);
      ctx.fillRect(-13, -29, 26, 5);
    } else if (t.id === 'rich_guy') {
      // White shirt V + red tie
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-6, -60); ctx.lineTo(6, -60); ctx.lineTo(0, -40);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-2, -56, 4, 16);
    } else if (t.id === 'officer') {
      // Gold badge & belt
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-14, -30, 28, 5);
      ctx.beginPath(); ctx.arc(6, -50, 3.5, 0, Math.PI * 2); ctx.fill();
    }

    // Swinging front arm + props (QR Phone, Selfie Stick, Market Basket!)
    const armX = (n.ai === 'scan_qr' || n.ai === 'film') ? 22 : (swing * 0.7);
    const armY = (n.ai === 'scan_qr' || n.ai === 'film') ? -54 : -34;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.moveTo(4, -52); ctx.lineTo(armX, armY);
    ctx.stroke();
    ctx.strokeStyle = t.skin;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(4, -52); ctx.lineTo(armX, armY);
    ctx.stroke();

    // Auntie's red market basket
    if (t.id === 'auntie') {
      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(armX - 9, armY + 4);
      ctx.lineTo(armX + 9, armY + 4);
      ctx.lineTo(armX + 6, armY + 18);
      ctx.lineTo(armX - 6, armY + 18);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    // Smartphone + Cyan QR Laser Scan Beam when scanning QR!
    if (n.ai === 'scan_qr') {
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      drawRoundRect(armX - 2, armY - 12, 11, 18, 3);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(armX, armY - 9, 7, 12);

      // Glowing laser scan cone
      ctx.fillStyle = 'rgba(56, 232, 255, 0.34)';
      ctx.beginPath();
      ctx.moveTo(armX + 9, armY - 4);
      ctx.lineTo(armX + 54, armY - 26);
      ctx.lineTo(armX + 54, armY + 18);
      ctx.closePath();
      ctx.fill();
    }

    // TikToker Selfie Stick + Blinking LIVE dot!
    if (t.id === 'tiktoker') {
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(armX, armY);
      ctx.lineTo(armX + 20, armY - 24);
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(armX + 16, armY - 34, 10, 14);
      if (n.ai === 'film' && Math.floor(state.time * 6) % 2 === 0) {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(armX + 21, armY - 38, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Head
    ctx.fillStyle = t.skin;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, -76, 17, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Hair / Hat by archetype
    if (t.id === 'shipper') {
      // Green motorbike helmet
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(0, -78, 19, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(6, -80, 14, 7);
    } else if (t.id === 'officer') {
      // Blue peaked cap
      ctx.fillStyle = '#1d4ed8';
      ctx.beginPath();
      ctx.arc(0, -82, 17, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(4, -84, 18, 5);
    } else if (t.id === 'thief') {
      // Dark beanie + robber eye mask
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(0, -82, 17, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillRect(-14, -81, 28, 7);
    } else if (t.id === 'auntie') {
      // Hair bun
      ctx.fillStyle = t.hair;
      ctx.beginPath();
      ctx.arc(-16, -82, 8, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -80, 17, Math.PI, Math.PI * 1.9);
      ctx.fill();
    } else {
      ctx.fillStyle = t.hair;
      ctx.beginPath();
      ctx.arc(0, -80, 17, Math.PI, Math.PI * 1.95);
      ctx.fill(); ctx.stroke();
    }

    // Face eyes (Sunglasses for Rich Guy!)
    if (t.id === 'rich_guy') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(2, -80, 13, 6);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(7, -77, 3.8, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(8.2, -77, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Thief warning icon above head!
    if (t.id === 'thief' && n.ai !== 'flee') {
      ctx.scale(n.dir, 1); // unflip text
      drawRoundRect(-14, -124, 28, 22, 11);
      ctx.fillStyle = '#ef4444';
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.font = '800 14px "Coiny", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, -112);
    }

    ctx.restore();
  }

  function drawDogNPC(n) {
    const trot = Math.sin(n.walkPhase * 1.6) * 7;
    const bob = Math.abs(Math.sin(n.walkPhase * 1.6)) * -3;

    ctx.save();
    ctx.translate(n.x, n.y + bob);
    ctx.scale(n.dir, 1);

    // Shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 6 - bob, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wagging tail
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    const wag = Math.sin(state.time * 18) * 6;
    ctx.beginPath();
    ctx.moveTo(-20, -18);
    ctx.quadraticCurveTo(-30, -32, -26 + wag, -36);
    ctx.stroke();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 4 cute trotting legs
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-12, -12); ctx.lineTo(-14 - trot, 2);
    ctx.moveTo(12, -12); ctx.lineTo(14 + trot, 2);
    ctx.stroke();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Plump golden body
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, -18, 22, 13, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Red collar
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(12, -26); ctx.lineTo(16, -12);
    ctx.stroke();

    // Head + floppy ear + snout
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(20, -28, 13, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Floppy ear
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.ellipse(13, -24, 5, 9, 0.3, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Snout & black nose
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.ellipse(31, -25, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(36, -26, 3, 0, Math.PI * 2);
    ctx.fill();

    // Eye & pink happy tongue
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(24, -30, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.ellipse(29, -19, 3, 4.5, 0.2, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    ctx.restore();
  }

  /* -----------------------------------------------------------------------
     GROUND TRAPS, PROJECTILES, PARTICLES, STARBURSTS & POPUPS
     ----------------------------------------------------------------------- */
  function drawGroundTraps() {
    for (let i = 0; i < state.groundTraps.length; i++) {
      const tr = state.groundTraps[i];
      ctx.save();
      ctx.translate(tr.x, tr.y);
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-16, 4);
      ctx.quadraticCurveTo(-4, -14, 0, -14);
      ctx.quadraticCurveTo(4, -14, 16, 4);
      ctx.quadraticCurveTo(4, 0, 0, -4);
      ctx.quadraticCurveTo(-4, 0, -16, 4);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }

  function drawProjectiles() {
    for (let i = 0; i < state.projectiles.length; i++) {
      const pr = state.projectiles[i];
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(pr.rot);

      if (pr.kind === 'slipper') {
        // Signature Yellow Dép Tông Lào (exact art-and-ui-guide.md palette!)
        const sGrad = ctx.createLinearGradient(0, -20, 0, 20);
        sGrad.addColorStop(0, '#fef08a');
        sGrad.addColorStop(0.5, '#facc15');
        sGrad.addColorStop(1, '#eab308');
        ctx.fillStyle = sGrad;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(0, -20);
        ctx.bezierCurveTo(12, -20, 14, -7, 11, 4);
        ctx.bezierCurveTo(9, 14, 8, 20, 0, 20);
        ctx.bezierCurveTo(-8, 20, -9, 14, -11, 4);
        ctx.bezierCurveTo(-14, -7, -12, -20, 0, -20);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Y-strap
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(-9, 3); ctx.quadraticCurveTo(-6, -6, 0, -10);
        ctx.quadraticCurveTo(6, -6, 9, 3);
        ctx.moveTo(0, -10); ctx.lineTo(0, -13);
        ctx.stroke();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 3.5;
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(0, -10, 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (pr.kind === 'punchglove') {
        // Red glossy boxing glove swooping in!
        ctx.scale(pr.vx >= 0 ? 1 : -1, 1);
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(6, 0, 20, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        drawRoundRect(-22, -12, 14, 24, 4);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.ellipse(10, -8, 8, 4.5, -0.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (pr.kind === 'kickboot') {
        // Giant cartoon sneaker kick!
        ctx.scale(pr.vx >= 0 ? 1 : -1, 1);
        ctx.fillStyle = '#2563eb';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        drawRoundRect(-22, -16, 44, 26, 10);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        drawRoundRect(-22, 4, 46, 9, 4);
        ctx.fill(); ctx.stroke();
      } else if (pr.kind === 'money') {
        // Crisp 50K/500K banknote
        ctx.fillStyle = '#4ade80';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        drawRoundRect(-17, -10, 34, 20, 4);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#14532d';
        ctx.font = '800 10px "Coiny", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(formatVND(pr.value), 0, 1);
      } else if (pr.kind === 'noodle') {
        // Hảo Hảo red noodle cup
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-14, -12); ctx.lineTo(14, -12);
        ctx.lineTo(10, 14); ctx.lineTo(-10, 14);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-12, -4, 24, 8);
      } else if (pr.kind === 'banana') {
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0.2, Math.PI * 1.2);
        ctx.fill(); ctx.stroke();
      } else if (pr.kind === 'birdbomb') {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.quadraticCurveTo(8, 2, 0, 8);
        ctx.quadraticCurveTo(-8, 2, 0, -10);
        ctx.fill(); ctx.stroke();
      }

      ctx.restore();
    }
  }

  function drawParticles() {
    for (let i = 0; i < state.particles.length; i++) {
      const p = state.particles[i];
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);

      if (p.shape === 'drop') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.55, p.size * 1.15, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'bill') {
        ctx.fillStyle = p.color;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.fillRect(-p.size * 1.3, -p.size * 0.75, p.size * 2.6, p.size * 1.5);
        ctx.strokeRect(-p.size * 1.3, -p.size * 0.75, p.size * 2.6, p.size * 1.5);
      } else if (p.shape === 'note') {
        ctx.fillStyle = p.color;
        ctx.font = '800 ' + Math.round(p.size) + 'px "Coiny", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('♪', 0, 0);
      } else if (p.shape === 'heart') {
        ctx.fillStyle = p.color;
        ctx.font = '800 ' + Math.round(p.size * 1.5) + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('❤', 0, 0);
      } else if (p.shape === 'spark') {
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 1.4, -2, p.size * 2.8, 4);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawStarbursts() {
    for (let i = 0; i < state.starbursts.length; i++) {
      const sb = state.starbursts[i];
      const t = 1 - sb.life / sb.maxLife;
      const pop = t < 0.2 ? (0.4 + t * 4.2) : (1.24 - t * 0.35);
      const alpha = sb.life < 0.18 ? sb.life / 0.18 : 1;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(sb.x, sb.y);
      ctx.rotate(sb.rot);
      ctx.scale(sb.scale * pop, sb.scale * pop);

      // Jagged yellow comic burst
      ctx.fillStyle = '#ffe600';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      const spikes = 10;
      for (let s = 0; s < spikes * 2; s++) {
        const ang = (s / (spikes * 2)) * Math.PI * 2;
        const rad = s % 2 === 0 ? 44 : 24;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad * 0.72;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Comic text (NO strokeText — pure bold fillText with soft shadow!)
      ctx.shadowColor = 'rgba(10, 20, 42, 0.35)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = '#dc2626';
      ctx.font = '800 15px "Coiny", "Baloo 2", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sb.text, 0, 1);
      ctx.restore();
    }
  }

  function drawPopups() {
    for (let i = 0; i < state.popups.length; i++) {
      const pop = state.popups[i];
      const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.6);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.shadowColor = 'rgba(10, 20, 42, 0.65)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 3;
      ctx.fillStyle = pop.color;
      ctx.font = '800 ' + pop.size + 'px "Coiny", "Baloo 2", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  function drawSpeechBubble(x, y, text, bg, ink) {
    ctx.save();
    ctx.font = '800 12.5px "Baloo 2", sans-serif';
    const maxW = 248;
    const tw = Math.min(maxW, ctx.measureText(text).width + 24);
    const bx = Math.max(12, Math.min(CFG.STAGE_W - tw - 12, x - tw * 0.5));
    const by = Math.max(46, y - 28);
    const bh = 30;

    drawRoundRect(bx, by, tw, bh, 12);
    ctx.fillStyle = bg || '#ffffff';
    ctx.strokeStyle = ink || INK;
    ctx.lineWidth = 2.4;
    ctx.fill();
    ctx.stroke();

    // Pointer tail
    const tipX = Math.max(bx + 14, Math.min(bx + tw - 14, x));
    ctx.beginPath();
    ctx.moveTo(tipX - 6, by + bh - 1);
    ctx.lineTo(tipX, by + bh + 9);
    ctx.lineTo(tipX + 6, by + bh - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cover seam
    ctx.fillRect(tipX - 5, by + bh - 3, 10, 4);

    // Bubble text
    ctx.fillStyle = ink || INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + tw * 0.5, by + bh * 0.5 + 1, tw - 16);
    ctx.restore();
  }

  /* -----------------------------------------------------------------------
     MAIN RENDER ENTRYPOINT
     ----------------------------------------------------------------------- */
  function render() {
    if (!ctx) return;
    const canvas = DOM.canvas;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, state.viewW, state.viewH);

    // Transform into centered 1000x560 virtual stage coordinates
    ctx.translate(state.offX + state.shakeX, state.offY + state.shakeY);
    ctx.scale(state.scale, state.scale);

    // 1. Background sky, buildings, utility pole, sidewalk & street
    drawSky(CFG.STAGE_W, CFG.STAGE_H);
    drawBuildings();
    drawUtilityPoleAndWires();
    drawSidewalkAndRoad(CFG.STAGE_W, CFG.STAGE_H);

    // 2. Stationary sidewalk props
    drawSpeaker();
    drawTrashCan();
    drawMatAndBowl();

    // 3. Ground traps (banana peels)
    drawGroundTraps();

    // 4. Beggar character
    drawBeggar();

    // 5. Passing NPCs (walk along road below QR standee)
    drawNPCs();

    // 6. Big Crisp VietQR Standee drawn cleanly UNOBSTRUCTED above NPC speech/heads!
    drawQRSign();

    // 7. Draggable props drawn on top so dragging feels super tactile!
    drawPoopProp();
    drawBucket();
    drawStormCloud();

    // 7. Projectiles, particles, comic starbursts & floating text
    drawProjectiles();
    drawParticles();
    drawStarbursts();
    drawPopups();

    // 8. Full-stage lightning / Ting Ting flash
    if (state.flashAlpha > 0.01) {
      ctx.fillStyle = state.flashColor;
      ctx.globalAlpha = state.flashAlpha;
      ctx.fillRect(-400, -300, CFG.STAGE_W + 800, CFG.STAGE_H + 600);
    }

    ctx.restore();
  }

  return {
    init,
    render
  };
})();
