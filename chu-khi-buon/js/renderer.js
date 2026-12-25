'use strict';

/* =========================================================================
   2000s FLASH VECTOR CANVAS RENDERER — CHÚ KHỈ BUỒN XÓM TRỌ
   960×540 logical space, DPR <= 2, crisp #1b2234 ink outlines,
   strictly NO ctx.strokeText(), 15 handcrafted interactive scenes!
   ========================================================================= */

const renderer = (function () {
  const INK = '#1b2234';
  const mainCtx = DOM.canvas.getContext('2d');
  const prevCtx = DOM.previewCanvas ? DOM.previewCanvas.getContext('2d') : null;

  /* ---------------------------------------------------------------------
     PRIMITIVE VECTOR HELPERS
     --------------------------------------------------------------------- */
  function rrect(ctx, x, y, w, h, r, fill, stroke, lw) {
    const rad = Math.min(r || 0, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke !== false) {
      ctx.strokeStyle = stroke || INK;
      ctx.lineWidth = lw || 3;
      ctx.stroke();
    }
  }

  function circle(ctx, x, y, r, fill, stroke, lw) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke !== false) {
      ctx.strokeStyle = stroke || INK;
      ctx.lineWidth = lw || 2.8;
      ctx.stroke();
    }
  }

  function ellipse(ctx, x, y, rx, ry, fill, stroke, lw) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke !== false) {
      ctx.strokeStyle = stroke || INK;
      ctx.lineWidth = lw || 2.8;
      ctx.stroke();
    }
  }

  function softText(ctx, text, x, y, size, color, align, fontFamily) {
    ctx.save();
    ctx.font = '800 ' + size + 'px ' + (fontFamily || "'Coiny', 'Baloo 2', sans-serif");
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(10, 20, 42, 0.45)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = color || '#ffffff';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawCloud(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s || 1, s || 1);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.arc(-26, 4, 18, 0, Math.PI * 2);
    ctx.arc(-4, -6, 24, 0, Math.PI * 2);
    ctx.arc(22, 2, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSkyAndGround(ctx, skyTop, skyMid, skyBot, groundTop, groundBot, groundY) {
    const gy = groundY || 418;
    const sky = ctx.createLinearGradient(0, 0, 0, gy);
    sky.addColorStop(0, skyTop);
    sky.addColorStop(0.68, skyMid);
    sky.addColorStop(1, skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, STAGE_W, gy);

    const g = ctx.createLinearGradient(0, gy, 0, STAGE_H);
    g.addColorStop(0, groundTop);
    g.addColorStop(1, groundBot);
    ctx.fillStyle = g;
    ctx.fillRect(0, gy, STAGE_W, STAGE_H - gy);

    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(STAGE_W, gy);
    ctx.stroke();
  }

  function drawCurb(ctx, y) {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, y, STAGE_W, 12);
    ctx.fillStyle = INK;
    for (let x = 18; x < STAGE_W; x += 64) {
      ctx.fillRect(x, y, 26, 12);
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.strokeRect(0, y, STAGE_W, 12);
  }

  function drawTubeHousesBg(ctx, yBase, tint) {
    const houses = [
      { x: 18, w: 66, h: 112, c: tint || '#7cb2dc' },
      { x: 88, w: 54, h: 86,  c: tint || '#8ec0e6' },
      { x: 765, w: 62, h: 105, c: tint || '#7cb2dc' },
      { x: 832, w: 72, h: 128, c: tint || '#6da3cf' },
      { x: 908, w: 48, h: 92,  c: tint || '#8ec0e6' }
    ];
    houses.forEach(h => {
      ctx.fillStyle = h.c;
      ctx.fillRect(h.x, yBase - h.h, h.w, h.h);
      ctx.strokeStyle = 'rgba(27,34,52,0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(h.x, yBase - h.h, h.w, h.h);
      ctx.fillStyle = 'rgba(255,248,196,0.68)';
      for (let wy = yBase - h.h + 16; wy < yBase - 22; wy += 24) {
        ctx.fillRect(h.x + 12, wy, 14, 14);
        if (h.w > 58) ctx.fillRect(h.x + h.w - 26, wy, 14, 14);
      }
    });
  }

  /* ---------------------------------------------------------------------
     SHARED XÓM TRỌ 2000s PROPS & CHARACTERS
     --------------------------------------------------------------------- */
  function drawDepLao(ctx, x, y, rot, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.scale(scale || 1, scale || 1);
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.bezierCurveTo(15, -24, 16, -9, 13, 4);
    ctx.bezierCurveTo(11, 16, 9, 24, 0, 24);
    ctx.bezierCurveTo(-9, 24, -11, 16, -13, 4);
    ctx.bezierCurveTo(-16, -9, -15, -24, 0, -24);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, -24, 0, 24);
    g.addColorStop(0, '#fef08a');
    g.addColorStop(0.55, '#facc15');
    g.addColorStop(1, '#eab308');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.stroke();

    // Y-strap
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, 4);
    ctx.quadraticCurveTo(-7, -8, 0, -13);
    ctx.quadraticCurveTo(7, -8, 11, 4);
    ctx.moveTo(0, -13);
    ctx.lineTo(0, -16);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3.6;
    ctx.stroke();
    circle(ctx, 0, -12.5, 3, '#fef08a', INK, 1.8);
    ctx.restore();
  }

  function drawPoop(ctx, x, y, scale, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale || 1, scale || 1);
    const wave = Math.sin(t * 4) * 3;
    // Green stink lines
    ctx.strokeStyle = '#a3e635';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    [-12, 0, 12].forEach((ox, i) => {
      ctx.beginPath();
      ctx.moveTo(ox, -28);
      ctx.quadraticCurveTo(ox + wave * (i % 2 ? 1 : -1), -38, ox - 3, -46);
      ctx.stroke();
    });
    // Swirls
    ellipse(ctx, 0, 12, 28, 12, '#78350f', INK, 3);
    ellipse(ctx, 0, 0, 21, 11, '#854d0e', INK, 2.8);
    ctx.beginPath();
    ctx.moveTo(-13, -5);
    ctx.quadraticCurveTo(-9, -22, 4, -27);
    ctx.quadraticCurveTo(3, -15, 13, -6);
    ctx.closePath();
    ctx.fillStyle = '#92400e';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.stroke();
    // Cheeky eyes & grin
    circle(ctx, -7, 1, 5, '#ffffff', INK, 2);
    circle(ctx, 7, 1, 5, '#ffffff', INK, 2);
    circle(ctx, -6, 1, 2.2, INK, false);
    circle(ctx, 8, 1, 2.2, INK, false);
    ctx.beginPath();
    ctx.arc(0, 8, 6, 0.1, Math.PI - 0.1);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    // Buzzing fly
    const fx = Math.cos(t * 5) * 32;
    const fy = -24 + Math.sin(t * 7) * 9;
    circle(ctx, fx, fy, 3, INK, false);
    ctx.restore();
  }

  function drawSunglassesChicken(ctx, x, y, scale, t) {
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 5) * 3);
    ctx.scale(scale || 1, scale || 1);
    // Wings
    const flap = Math.sin(t * 9) * 0.2;
    ctx.save(); ctx.rotate(-flap);
    ellipse(ctx, -22, 4, 11, 7, '#f1f5f9', INK, 2.6);
    ctx.restore();
    ctx.save(); ctx.rotate(flap);
    ellipse(ctx, 22, 4, 11, 7, '#f1f5f9', INK, 2.6);
    ctx.restore();
    // Red comb
    circle(ctx, -5, -24, 5.5, '#ef4444', INK, 2.2);
    circle(ctx, 2, -26, 6.5, '#ef4444', INK, 2.2);
    circle(ctx, 9, -23, 5, '#ef4444', INK, 2.2);
    // Chubby body
    ellipse(ctx, 0, 2, 22, 23, '#fef08a', INK, 3);
    // Cool shades
    rrect(ctx, -16, -9, 14, 9, 3, '#0f172a', INK, 2);
    rrect(ctx, 2, -9, 14, 9, 3, '#0f172a', INK, 2);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-13, -7, 6, 3);
    ctx.fillRect(5, -7, 6, 3);
    // Beak
    ctx.beginPath();
    ctx.moveTo(-6, 3); ctx.lineTo(6, 3); ctx.lineTo(0, 14); ctx.closePath();
    ctx.fillStyle = '#f97316'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.restore();
  }

  function drawFlappyBoy(ctx, x, y, scale, t, zapped) {
    ctx.save();
    const shakeX = zapped ? (Math.sin(t * 58) * 5) : 0;
    const shakeY = zapped ? (Math.cos(t * 46) * 3) : 0;
    ctx.translate(x + shakeX, y + shakeY);
    ctx.scale(scale || 1, scale || 1);

    const xray = zapped && (Math.floor(t * 14) % 2 === 0);

    if (xray) {
      // X-Ray skeleton flash!
      circle(ctx, 0, -40, 26, '#09152b', '#38e8ff', 3);
      rrect(ctx, -20, -14, 40, 48, 12, '#09152b', '#38e8ff', 3);
      // Glowing skull & ribs
      circle(ctx, 0, -42, 16, '#e0f2fe', '#38e8ff', 2);
      circle(ctx, -6, -44, 4.5, '#09152b', false);
      circle(ctx, 6, -44, 4.5, '#09152b', false);
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -12); ctx.lineTo(0, 26);
      ctx.moveTo(-12, -2); ctx.lineTo(12, -2);
      ctx.moveTo(-12, 8); ctx.lineTo(12, 8);
      ctx.moveTo(-10, 18); ctx.lineTo(10, 18);
      ctx.stroke();
    } else {
      // Shoes & shorts
      ellipse(ctx, -10, 48, 11, 6, '#ef4444', INK, 2.5);
      ellipse(ctx, 10, 48, 11, 6, '#ef4444', INK, 2.5);
      rrect(ctx, -18, 22, 36, 20, 6, '#2563eb', INK, 2.8);
      // Orange tee with yellow stripe
      rrect(ctx, -20, -12, 40, 36, 10, '#ff6b2b', INK, 2.8);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-18, 2, 36, 8);
      // Head
      circle(ctx, 0, -34, 22, '#ffdbac', INK, 3);
      // Spiky black hair
      ctx.beginPath();
      ctx.moveTo(-20, -38);
      ctx.lineTo(-24, -58); ctx.lineTo(-9, -50);
      ctx.lineTo(0, -66); ctx.lineTo(10, -50);
      ctx.lineTo(23, -57); ctx.lineTo(20, -38);
      ctx.quadraticCurveTo(0, -45, -20, -38);
      ctx.closePath();
      ctx.fillStyle = '#1e293b'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
      // Eyes & mouth
      circle(ctx, -7, -34, 5.5, '#ffffff', INK, 2);
      circle(ctx, 7, -34, 5.5, '#ffffff', INK, 2);
      circle(ctx, -7, -34, 2.3, INK, false);
      circle(ctx, 7, -34, 2.3, INK, false);
      if (zapped) {
        ellipse(ctx, 0, -21, 7, 5, '#dc2626', INK, 2);
      } else {
        ctx.beginPath();
        ctx.arc(0, -24, 8, 0.15, Math.PI - 0.15);
        ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
      }
    }

    // Electric arcs around him when zapped
    if (zapped) {
      ctx.strokeStyle = '#38e8ff';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-36, -50); ctx.lineTo(-24, -36); ctx.lineTo(-32, -20); ctx.lineTo(-20, -8);
      ctx.moveTo(34, -44); ctx.lineTo(22, -28); ctx.lineTo(32, -12); ctx.lineTo(20, 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------------------------------------------------------------------
     THE STAR OF THE SHOW: EXPRESSIVE SAD / HOPEFUL / HAPPY MONKEY!
     --------------------------------------------------------------------- */
  function drawMonkey(ctx, x, y, scale, skin, hat, opts) {
    const t = opts.t || 0;
    const happy = Boolean(opts.happy);
    const react = Boolean(opts.react);
    const lookX = opts.lookX != null ? opts.lookX : x;
    const lookY = opts.lookY != null ? opts.lookY : y;

    const bounce = happy ? Math.abs(Math.sin(t * 10)) * -26 : (react ? -6 : Math.sin(t * 3.2) * 2.5);
    const tilt = happy ? Math.sin(t * 10) * 0.11 : (react ? 0 : Math.sin(t * 2.2) * 0.03);

    ctx.save();
    ctx.translate(x, y + bounce);
    ctx.rotate(tilt);
    ctx.scale(scale || 1, scale || 1);

    // Ground shadow
    ctx.save();
    ctx.translate(0, -bounce);
    ellipse(ctx, 0, 52, happy ? 34 : 42, 10, 'rgba(15, 23, 42, 0.25)', false);
    ctx.restore();

    // Hero cape behind body
    if (skin.accent === 'cape') {
      ctx.beginPath();
      ctx.moveTo(-18, -6);
      ctx.quadraticCurveTo(-48, 16 + Math.sin(t * 8) * 5, -42, 46);
      ctx.lineTo(28, 44);
      ctx.quadraticCurveTo(38, 14, 18, -6);
      ctx.closePath();
      ctx.fillStyle = '#ef4444';
      ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    }

    // Curled tail
    ctx.beginPath();
    ctx.moveTo(22, 32);
    ctx.bezierCurveTo(56, 32, 62, -6 + Math.sin(t * 4) * 6, 42, -10);
    ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.stroke();
    ctx.strokeStyle = skin.fur; ctx.lineWidth = 5; ctx.stroke();

    // Feet
    ellipse(ctx, -16, 46, 13, 8, skin.belly, INK, 2.8);
    ellipse(ctx, 16, 46, 13, 8, skin.belly, INK, 2.8);

    // Chubby body
    ellipse(ctx, 0, 18, 30, 32, skin.fur, INK, 3.2);
    ellipse(ctx, 0, 22, 18, 22, skin.belly, INK, 2.2);

    // Arms (raised cheering if happy, drooping/wiping tears if sad!)
    if (happy) {
      ctx.save();
      ctx.translate(-26, 4); ctx.rotate(-0.9 + Math.sin(t * 12) * 0.25);
      rrect(ctx, -8, -32, 14, 34, 7, skin.fur, INK, 2.8);
      circle(ctx, -1, -33, 7, skin.belly, INK, 2.4);
      ctx.restore();
      ctx.save();
      ctx.translate(26, 4); ctx.rotate(0.9 - Math.sin(t * 12) * 0.25);
      rrect(ctx, -6, -32, 14, 34, 7, skin.fur, INK, 2.8);
      circle(ctx, 1, -33, 7, skin.belly, INK, 2.4);
      ctx.restore();
    } else {
      ellipse(ctx, -29, 18, 9, 19, skin.fur, INK, 2.8);
      ellipse(ctx, 29, 18, 9, 19, skin.fur, INK, 2.8);
    }

    // Ears
    circle(ctx, -37, -34, 15, skin.fur, INK, 3);
    circle(ctx, -37, -34, 8, skin.belly, INK, 2);
    circle(ctx, 37, -34, 15, skin.fur, INK, 3);
    circle(ctx, 37, -34, 8, skin.belly, INK, 2);

    // Head
    circle(ctx, 0, -34, 36, skin.fur, INK, 3.4);
    // Cute monkey face mask
    ellipse(ctx, 0, -24, 27, 21, skin.belly, false);
    circle(ctx, -12, -41, 13, skin.belly, false);
    circle(ctx, 12, -41, 13, skin.belly, false);

    // Rosy cheeks
    ellipse(ctx, -20, -24, 6, 3.8, skin.blush, false);
    ellipse(ctx, 20, -24, 6, 3.8, skin.blush, false);

    // Elder white beard
    if (skin.accent === 'beard') {
      ctx.beginPath();
      ctx.moveTo(-20, -16);
      ctx.quadraticCurveTo(0, 12, 20, -16);
      ctx.quadraticCurveTo(0, -8, -20, -16);
      ctx.fillStyle = '#f8fafc'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
    }

    // Eyes!
    const dx = lookX - x;
    const dy = lookY - (y - 36);
    const dist = Math.hypot(dx, dy) || 1;
    const px = (dx / dist) * Math.min(2.6, dist * 0.02);
    const py = (dy / dist) * Math.min(2.2, dist * 0.02);

    if (happy) {
      // Giant happy laughing crescent eyes (^ ^)
      ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(-13, -36, 8, Math.PI + 0.3, -0.3); ctx.stroke();
      ctx.beginPath(); ctx.arc(13, -36, 8, Math.PI + 0.3, -0.3); ctx.stroke();
      // Big beaming open smile
      ctx.beginPath();
      ctx.arc(0, -22, 13, 0.1, Math.PI - 0.1);
      ctx.closePath();
      ctx.fillStyle = '#ef4444'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke();
      ellipse(ctx, 0, -14, 7, 4, '#fda4af', false);
    } else {
      // Big expressive watery eyes
      ellipse(ctx, -13, -37, 8, 9.5, '#ffffff', INK, 2.6);
      ellipse(ctx, 13, -37, 8, 9.5, '#ffffff', INK, 2.6);
      circle(ctx, -13 + px, -36 + py, 4.2, INK, false);
      circle(ctx, 13 + px, -36 + py, 4.2, INK, false);
      circle(ctx, -15 + px * 0.4, -39, 2.2, '#ffffff', false);
      circle(ctx, 11 + px * 0.4, -39, 2.2, '#ffffff', false);

      if (react) {
        // Hopeful surprised "O" mouth!
        circle(ctx, 0, -18, 6, '#dc2626', INK, 2.4);
      } else {
        // Watery shine pool in lower eyes
        ellipse(ctx, -13, -30, 5.5, 2.2, '#38bdf8', false);
        ellipse(ctx, 13, -30, 5.5, 2.2, '#38bdf8', false);
        // Sad upturned eyebrows
        ctx.strokeStyle = skin.accent === 'beard' ? '#f8fafc' : INK;
        ctx.lineWidth = 3.4; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-22, -47); ctx.lineTo(-8, -44);
        ctx.moveTo(22, -47); ctx.lineTo(8, -44);
        ctx.stroke();
        // Quivering sad frown
        const quiv = Math.sin(t * 22) * 1.1;
        ctx.beginPath();
        ctx.moveTo(-11, -14 + quiv);
        ctx.quadraticCurveTo(0, -24 + quiv, 11, -14 + quiv);
        ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      }
    }

    // Pink bow accent (under hat)
    if (skin.accent === 'bow') {
      ctx.save();
      ctx.translate(22, -62); ctx.rotate(0.35);
      ellipse(ctx, -9, 0, 9, 6, '#f43f5e', INK, 2.2);
      ellipse(ctx, 9, 0, 9, 6, '#f43f5e', INK, 2.2);
      circle(ctx, 0, 0, 4.5, '#fde047', INK, 2);
      ctx.restore();
    }

    // Hats!
    if (hat && hat.id !== 'none') {
      drawMonkeyHat(ctx, hat.id);
    }

    ctx.restore();
  }

  function drawMonkeyHat(ctx, hatId) {
    ctx.save();
    if (hatId === 'nonla') {
      ctx.beginPath();
      ctx.moveTo(0, -96); ctx.lineTo(-42, -60); ctx.lineTo(42, -60); ctx.closePath();
      ctx.fillStyle = '#fde047'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = '#b45309'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-26, -72); ctx.lineTo(26, -72); ctx.stroke();
    } else if (hatId === 'mucoi') {
      ctx.beginPath();
      ctx.arc(0, -60, 30, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = '#4d7c0f'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      ellipse(ctx, 0, -60, 38, 7, '#65a30d', INK, 2.8);
      circle(ctx, 0, -74, 5, '#fde047', INK, 1.8);
    } else if (hatId === 'crown') {
      ctx.beginPath();
      ctx.moveTo(-22, -64); ctx.lineTo(-26, -88); ctx.lineTo(-10, -76);
      ctx.lineTo(0, -94); ctx.lineTo(10, -76); ctx.lineTo(26, -88); ctx.lineTo(22, -64);
      ctx.closePath();
      ctx.fillStyle = '#facc15'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke();
      circle(ctx, 0, -73, 4.5, '#ef4444', INK, 1.6);
    } else if (hatId === 'helmet') {
      ctx.beginPath();
      ctx.arc(0, -58, 34, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = '#facc15'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      rrect(ctx, -37, -62, 74, 9, 4, '#eab308', INK, 2.6);
      circle(ctx, 0, -75, 6, '#ef4444', INK, 2);
    } else if (hatId === 'shades') {
      rrect(ctx, -25, -44, 22, 13, 4, '#0f172a', INK, 2.4);
      rrect(ctx, 3, -44, 22, 13, 4, '#0f172a', INK, 2.4);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-21, -41, 9, 4);
      ctx.fillRect(7, -41, 9, 4);
      ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-3, -38); ctx.lineTo(3, -38); ctx.stroke();
    }
    ctx.restore();
  }

  /* Cute sneaky Hidden Mini-Monkey */
  function drawMiniMonkey(ctx, x, y, t, hovered) {
    ctx.save();
    const peek = Math.sin(t * 3.5 + x * 0.02) * 2.2;
    ctx.translate(x, y + peek);
    const sc = hovered ? 1.16 : 1.0;
    ctx.scale(sc, sc);
    if (hovered) {
      circle(ctx, 0, 0, 22, 'rgba(254, 240, 138, 0.45)', false);
    }
    circle(ctx, -14, -2, 6, '#92400e', INK, 2.2);
    circle(ctx, 14, -2, 6, '#92400e', INK, 2.2);
    circle(ctx, 0, 0, 14, '#92400e', INK, 2.4);
    ellipse(ctx, 0, 3, 10, 8, '#fde68a', false);
    // Blinking cheeky eyes
    const blink = (Math.floor(t * 2 + x) % 7 === 0) && (t % 0.5 < 0.12);
    if (blink) {
      ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-7, -1); ctx.lineTo(-2, -1); ctx.moveTo(2, -1); ctx.lineTo(7, -1); ctx.stroke();
    } else {
      circle(ctx, -4.5, -1, 3, '#ffffff', INK, 1.5);
      circle(ctx, 4.5, -1, 3, '#ffffff', INK, 1.5);
      circle(ctx, -4.5, -1, 1.4, INK, false);
      circle(ctx, 4.5, -1, 1.4, INK, false);
    }
    ctx.beginPath();
    ctx.arc(0, 4, 3.8, 0.15, Math.PI - 0.15);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.restore();
  }

  /* ---------------------------------------------------------------------
     15 BESPOKE HAND-ILLUSTRATED SCENES
     --------------------------------------------------------------------- */
  const SCENE_DRAWERS = {
    /* MÀN 1: Sân vườn xóm trọ & Cây chuối */
    yard_banana(ctx, f, t) {
      drawSkyAndGround(ctx, '#2ea8ff', '#8ee0ff', '#fff1b8', '#48d64a', '#219e25', 420);
      drawCloud(ctx, 120 + Math.sin(t * 0.4) * 8, 92, 1.1);
      drawCloud(ctx, 760 + Math.cos(t * 0.35) * 10, 82, 0.95);
      drawTubeHousesBg(ctx, 420);
      drawCurb(ctx, 412);

      // Wooden park bench (left-center)
      rrect(ctx, 260, 405, 148, 16, 6, '#d97706', INK, 3);
      rrect(ctx, 272, 421, 14, 36, 4, '#92400e', INK, 2.6);
      rrect(ctx, 382, 421, 14, 36, 4, '#92400e', INK, 2.6);
      if (!f.gotDep) {
        drawDepLao(ctx, 336, 402, 0.42, 0.85);
      }

      // Giant Cartoon Banana Tree (center)
      ctx.beginPath();
      ctx.moveTo(474, 425);
      ctx.quadraticCurveTo(486, 290, 502, 168);
      ctx.lineTo(536, 168);
      ctx.quadraticCurveTo(526, 290, 540, 425);
      ctx.closePath();
      ctx.fillStyle = '#92400e'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.stroke();
      // Hollow knot in trunk
      ellipse(ctx, 504, 298, 15, 20, '#3b1c0a', INK, 2.5);

      // Big lush banana leaves
      const leaves = [
        [-110, -25, -0.35], [-75, -62, -0.75], [0, -72, 0], [82, -58, 0.65], [116, -18, 0.32]
      ];
      leaves.forEach(l => {
        ctx.save();
        ctx.translate(520 + l[0] * 0.45, 150 + l[1] * 0.4);
        ctx.rotate(l[2] + Math.sin(t * 2 + l[0]) * 0.03);
        ellipse(ctx, l[0] * 0.45, 0, 74, 24, '#22c55e', INK, 3);
        ctx.restore();
      });

      // Golden Banana Bunch!
      if (!f.gotBanana) {
        ctx.save();
        ctx.translate(544, 178 + Math.sin(t * 3) * 3);
        [-14, 0, 14].forEach(bx => {
          ctx.beginPath();
          ctx.arc(bx, 0, 22, 0.2, Math.PI - 0.1);
          ctx.quadraticCurveTo(bx - 4, 8, bx - 16, 4);
          ctx.fillStyle = '#fde047'; ctx.fill();
          ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke();
        });
        ctx.restore();
      }
      // Cheeky Sunglasses Chicken guarding bananas!
      if (!f.chickenGone) {
        drawSunglassesChicken(ctx, 542, 162, 1.08, t);
      }

      // Bush on right (hides Bamboo Stick)
      ctx.save();
      const bx = 710, by = 418;
      if (!f.bushOpen) {
        circle(ctx, bx - 32, by + 4, 34, '#16a34a', INK, 3);
        circle(ctx, bx + 32, by + 6, 32, '#16a34a', INK, 3);
        circle(ctx, bx, by - 14, 42, '#22c55e', INK, 3);
        softText(ctx, 'Vén lá?', bx, by + 6, 13, '#fef08a');
      } else {
        circle(ctx, bx - 46, by + 10, 26, '#15803d', INK, 2.8);
        circle(ctx, bx + 46, by + 10, 26, '#15803d', INK, 2.8);
        if (!f.gotStick) {
          ctx.save();
          ctx.translate(bx, by + 10); ctx.rotate(-0.25);
          rrect(ctx, -38, -7, 76, 14, 5, '#84cc16', INK, 2.8);
          ctx.restore();
        }
      }
      ctx.restore();

      // Cardboard box (hides Rope Hook)
      if (!f.boxOpen) {
        rrect(ctx, 792, 408, 76, 62, 6, '#d97706', INK, 3);
        ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(792, 428); ctx.lineTo(868, 428); ctx.stroke();
        softText(ctx, '📦', 830, 448, 22, '#fff');
      } else {
        rrect(ctx, 792, 420, 76, 50, 6, '#b45309', INK, 3);
        rrect(ctx, 784, 400, 92, 20, 5, '#f59e0b', INK, 2.6);
        if (!f.gotRope) {
          softText(ctx, '🪢', 830, 434, 30, '#fff');
        }
      }

      // Decorative flower pot far right
      rrect(ctx, 882, 412, 54, 48, 8, '#ea580c', INK, 2.8);
      circle(ctx, 909, 396, 18, '#f472b6', INK, 2.6);
      circle(ctx, 909, 396, 7, '#fde047', INK, 2);
    },

    /* MÀN 2: Tạp hóa Bà Tư */
    batu_shop(ctx, f, t) {
      drawSkyAndGround(ctx, '#38bdf8', '#a5f3fc', '#fef9c3', '#e2e8f0', '#94a3b8', 422);
      drawCloud(ctx, 130, 74, 0.9);
      drawCurb(ctx, 415);

      // Shop Building
      rrect(ctx, 215, 58, 535, 360, 10, '#fef3c7', INK, 3.5);
      // Shop Signboard
      rrect(ctx, 232, 26, 300, 56, 12, '#dc2626', INK, 3.2);
      softText(ctx, 'TẠP HÓA BÀ TƯ 2000', 382, 54, 21, '#fef08a');

      // Striped Red-White Awning
      for (let i = 0; i < 8; i++) {
        rrect(ctx, 208 + i * 68, 152, 68, 42, 6, i % 2 === 0 ? '#ef4444' : '#ffffff', INK, 2.6);
      }

      // 4 RED soda cans hanging under awning (CLUE #1 = 4 Red!)
      for (let i = 0; i < 4; i++) {
        const cx = 320 + i * 44;
        ctx.strokeStyle = INK; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx, 194); ctx.lineTo(cx, 212); ctx.stroke();
        rrect(ctx, cx - 12, 210, 24, 34, 5, '#ef4444', INK, 2.5);
        ctx.fillStyle = '#fecaca';
        ctx.fillRect(cx - 8, 222, 16, 7);
      }

      // Upstairs Window + Curtain (CLUE #3 = 7 Blue!)
      rrect(ctx, 570, 96, 138, 118, 10, '#1e3a8a', INK, 3.2);
      if (!f.curtainOpen) {
        rrect(ctx, 574, 100, 65, 110, 4, '#f43f5e', INK, 2.4);
        rrect(ctx, 640, 100, 64, 110, 4, '#fb7185', INK, 2.4);
      } else {
        rrect(ctx, 574, 100, 20, 110, 4, '#f43f5e', INK, 2.2);
        rrect(ctx, 684, 100, 20, 110, 4, '#f43f5e', INK, 2.2);
        softText(ctx, '7', 639, 156, 62, '#38bdf8');
      }

      // Shop wooden table + Watering Can
      rrect(ctx, 258, 412, 135, 18, 5, '#b45309', INK, 2.8);
      rrect(ctx, 272, 430, 14, 36, 3, '#78350f', INK, 2.5);
      rrect(ctx, 366, 430, 14, 36, 3, '#78350f', INK, 2.5);
      if (!f.gotCan) {
        rrect(ctx, 294, 370, 48, 40, 10, '#0ea5e9', INK, 2.8);
        ctx.strokeStyle = INK; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(342, 392); ctx.lineTo(364, 372); ctx.stroke();
        softText(ctx, '🚿', 318, 391, 22, '#fff');
      }

      // Locked Toy Chest (center)
      rrect(ctx, 436, 368, 152, 96, 12, f.chestOpen ? '#92400e' : '#d97706', INK, 3.4);
      if (!f.chestOpen) {
        rrect(ctx, 430, 362, 164, 28, 8, '#f59e0b', INK, 3.2);
        // 3 color padlock plate
        rrect(ctx, 466, 402, 92, 42, 9, '#1e293b', INK, 2.8);
        circle(ctx, 485, 423, 9, '#ef4444', '#fff', 2);
        circle(ctx, 512, 423, 9, '#facc15', '#fff', 2);
        circle(ctx, 539, 423, 9, '#38bdf8', '#fff', 2);
      } else {
        rrect(ctx, 432, 330, 160, 38, 8, '#f59e0b', INK, 3);
        if (!f.gotPinwheel) {
          ctx.save();
          ctx.translate(512, 372); ctx.rotate(t * 3);
          ['#ef4444', '#facc15', '#22c55e', '#38bdf8'].forEach((c, i) => {
            ctx.rotate(Math.PI * 0.5);
            ellipse(ctx, 14, 0, 14, 8, c, INK, 2.2);
          });
          circle(ctx, 0, 0, 6, '#fff', INK, 2);
          ctx.restore();
        }
      }

      // Flower Pot right (CLUE #2 = 2 Yellow Sunflowers after watering!)
      rrect(ctx, 760, 410, 68, 56, 8, '#ea580c', INK, 3);
      ctx.strokeStyle = '#15803d'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(780, 410); ctx.lineTo(772, 366); ctx.stroke();
      circle(ctx, 772, 358, 18, '#facc15', INK, 2.6);
      circle(ctx, 772, 358, 8, '#92400e', INK, 2);
      if (f.flowerWatered) {
        ctx.beginPath(); ctx.moveTo(806, 410); ctx.lineTo(818, 356); ctx.stroke();
        circle(ctx, 818, 348, 19, '#facc15', INK, 2.6);
        circle(ctx, 818, 348, 8, '#92400e', INK, 2);
      } else {
        ctx.beginPath(); ctx.moveTo(806, 410); ctx.quadraticCurveTo(824, 386, 834, 398); ctx.stroke();
        circle(ctx, 836, 400, 9, '#a3e635', INK, 2.2);
      }

      // Signpost far right & vegetable basket far left
      rrect(ctx, 868, 145, 22, 285, 4, '#64748b', INK, 2.8);
      rrect(ctx, 830, 145, 98, 42, 8, '#2563eb', INK, 2.8);
      softText(ctx, 'XÓM TRỌ', 879, 166, 13, '#fff');
      rrect(ctx, 48, 446, 60, 46, 10, '#d97706', INK, 2.6);
    },

    /* MÀN 3: Hàng rào & Cậu Vàng & Bơm bóng bay */
    fence_balloon(ctx, f, t) {
      drawSkyAndGround(ctx, '#38bdf8', '#93c5fd', '#fef08a', '#4ade80', '#16a34a', 418);
      drawCloud(ctx, 180, 74, 1.0);
      drawCloud(ctx, 740, 68, 0.9);
      // Power lines across top
      ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 88); ctx.quadraticCurveTo(480, 134, 960, 84); ctx.stroke();

      // Wooden fence
      for (let x = 220; x < 840; x += 48) {
        rrect(ctx, x, 268, 36, 152, 6, '#e5a95c', INK, 2.8);
      }
      rrect(ctx, 210, 310, 635, 16, 5, '#c27829', INK, 2.8);
      rrect(ctx, 210, 376, 635, 16, 5, '#c27829', INK, 2.8);

      // Mailbox right
      rrect(ctx, 854, 240, 56, 44, 10, '#ef4444', INK, 3);
      rrect(ctx, 874, 284, 16, 138, 4, '#78350f', INK, 2.6);

      // Upside-down blue bucket (left)
      if (!f.bucketFlipped) {
        rrect(ctx, 274, 410, 74, 60, 10, '#0284c7', INK, 3);
        rrect(ctx, 268, 462, 86, 12, 5, '#38bdf8', INK, 2.6);
      } else {
        rrect(ctx, 246, 422, 68, 52, 10, '#0284c7', INK, 3);
        if (!f.gotBalloon) {
          ellipse(ctx, 336, 460, 18, 9, '#ef4444', INK, 2.4);
        }
      }

      // Bike Pump (center)
      rrect(ctx, 428, 346, 36, 118, 8, '#ef4444', INK, 3);
      rrect(ctx, 410, 456, 72, 14, 6, '#334155', INK, 2.8);
      const handleY = 324 + (f.pumpCount % 2) * 14;
      rrect(ctx, 441, handleY, 10, 36, 3, '#cbd5e1', INK, 2.4);
      rrect(ctx, 414, handleY - 8, 64, 14, 6, '#1e293b', INK, 2.8);
      if (!f.pumpUnlocked) {
        // Chain & bronze lock
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(416, 400); ctx.lineTo(476, 424); ctx.stroke();
        rrect(ctx, 434, 400, 26, 28, 6, '#d97706', INK, 2.6);
        circle(ctx, 447, 414, 4, INK, false);
      }
      // Balloon inflating on pump!
      if (f.balloonMounted && !f.gotFullBalloon) {
        const br = 14 + f.pumpCount * 10;
        circle(ctx, 488, 365 - br * 0.5, br, '#ff4757', INK, 3);
        circle(ctx, 488 - br * 0.3, 365 - br * 0.75, br * 0.22, 'rgba(255,255,255,0.6)', false);
      }

      // Lunchbox on step
      rrect(ctx, 532, 366, 84, 44, 10, '#facc15', INK, 3);
      if (f.lunchOpen) {
        rrect(ctx, 532, 344, 84, 22, 8, '#eab308', INK, 2.8);
        if (!f.gotSausage) {
          rrect(ctx, 548, 376, 52, 16, 8, '#dc2626', INK, 2.4);
        }
      } else {
        softText(ctx, '🍱', 574, 388, 22, '#fff');
      }

      // Straw bed + Cậu Vàng!
      ellipse(ctx, 765, 448, 72, 22, '#facc15', INK, 2.8);
      if (!f.dogFed) {
        // Grumpy hungry Cậu Vàng lying on straw
        ellipse(ctx, 765, 414, 52, 32, '#f59e0b', INK, 3);
        circle(ctx, 724, 386, 26, '#f59e0b', INK, 3);
        ellipse(ctx, 706, 392, 12, 18, '#b45309', INK, 2.5);
        circle(ctx, 718, 380, 4.5, '#fff', INK, 2);
        circle(ctx, 734, 380, 4.5, '#fff', INK, 2);
        circle(ctx, 718, 380, 2, INK, false);
        circle(ctx, 734, 380, 2, INK, false);
        ellipse(ctx, 726, 394, 6, 4, INK, false);
        // Thought bubble wanting sausage
        rrect(ctx, 760, 336, 64, 36, 14, '#ffffff', INK, 2.5);
        softText(ctx, '🌭?', 792, 355, 20, INK);
      } else {
        if (!f.gotKey) {
          softText(ctx, '🔑', 765, 442, 32, '#fde047');
        }
        // Happy Cậu Vàng wagging far right
        ellipse(ctx, 886, 422, 34, 24, '#f59e0b', INK, 2.8);
        circle(ctx, 868, 398, 19, '#f59e0b', INK, 2.8);
        softText(ctx, '🌭', 846, 414, 18, '#fff');
      }
    },

    /* MÀN 4: Phòng khách nhà ống 2000 */
    living_room(ctx, f, t) {
      // Warm cream living room wallpaper + tile floor
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(0, 0, STAGE_W, 400);
      ctx.fillStyle = '#fde68a';
      for (let x = 0; x < STAGE_W; x += 60) ctx.fillRect(x, 0, 22, 400);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(0, 400, STAGE_W, 140);
      ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(0, 400); ctx.lineTo(STAGE_W, 400); ctx.stroke();

      // Window right background
      rrect(ctx, 715, 76, 152, 138, 10, '#7dd3fc', INK, 3.2);
      rrect(ctx, 710, 72, 34, 146, 6, '#f43f5e', INK, 2.6);
      rrect(ctx, 838, 72, 34, 146, 6, '#f43f5e', INK, 2.6);

      // Wall Calendar (left) -> Xu #1
      rrect(ctx, 250, 114, 86, 102, 8, '#ffffff', INK, 3);
      rrect(ctx, 250, 114, 86, 28, 6, '#dc2626', INK, 2.8);
      softText(ctx, '2000', 293, 128, 16, '#fef08a');
      if (!f.calFlipped) {
        softText(ctx, '25', 293, 174, 34, '#dc2626');
      } else if (!f.gotXu1) {
        circle(ctx, 293, 174, 22, '#facc15', INK, 2.8);
        softText(ctx, '🪙', 293, 175, 24, '#fff');
      } else {
        softText(ctx, '😊', 293, 174, 28, '#16a34a');
      }

      // Coffee table left + cheese
      rrect(ctx, 232, 382, 126, 18, 6, '#92400e', INK, 3);
      rrect(ctx, 246, 400, 14, 72, 4, '#78350f', INK, 2.6);
      rrect(ctx, 330, 400, 14, 72, 4, '#78350f', INK, 2.6);
      if (!f.gotCheese) {
        ellipse(ctx, 292, 380, 34, 10, '#ffffff', INK, 2.4);
        ctx.beginPath(); ctx.moveTo(270, 378); ctx.lineTo(314, 378); ctx.lineTo(298, 352); ctx.closePath();
        ctx.fillStyle = '#facc15'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
      }

      // TV Cabinet & Drawer (center)
      rrect(ctx, 388, 346, 164, 112, 10, '#b45309', INK, 3.2);
      if (!f.drawerOpen) {
        rrect(ctx, 404, 366, 132, 72, 8, '#d97706', INK, 2.8);
        circle(ctx, 444, 402, 10, '#2563eb', INK, 2.2);
        circle(ctx, 470, 402, 10, '#dc2626', INK, 2.2);
        circle(ctx, 496, 402, 10, '#eab308', INK, 2.2);
      } else {
        rrect(ctx, 400, 376, 140, 70, 8, '#78350f', INK, 2.8);
        if (!f.gotXu2) {
          circle(ctx, 470, 410, 22, '#facc15', INK, 2.8);
          softText(ctx, '🪙', 470, 411, 24, '#fff');
        }
      }

      // Vintage CRT TV with rabbit-ear antennas!
      ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(455, 210); ctx.lineTo(426, 158); ctx.moveTo(485, 210); ctx.lineTo(516, 160); ctx.stroke();
      rrect(ctx, 396, 210, 148, 120, 14, '#475569', INK, 3.4);
      const screenCol = f.tvChannel === 0 ? '#1e293b' : (f.tvChannel === 3 ? '#0f172a' : '#38bdf8');
      rrect(ctx, 408, 222, 104, 94, 10, screenCol, INK, 2.8);
      // Channel dial knob
      circle(ctx, 528, 248, 10, '#cbd5e1', INK, 2.2);
      circle(ctx, 528, 282, 8, '#ef4444', INK, 2.2);
      if (f.tvChannel === 0) {
        softText(ctx, 'BẬT TV', 460, 268, 14, '#94a3b8');
      } else if (f.tvChannel === 1) {
        softText(ctx, '🐔 TIN GÀ', 460, 268, 16, '#fef08a');
      } else if (f.tvChannel === 2) {
        softText(ctx, '🩴 SIÊU NHÂN', 460, 268, 14, '#fef08a');
      } else {
        // Kênh 3 CLUE: Xanh - Đỏ - Vàng!
        softText(ctx, 'MÃ TỦ:', 460, 244, 13, '#fde047');
        circle(ctx, 430, 280, 13, '#2563eb', '#fff', 2.4);
        circle(ctx, 460, 280, 13, '#dc2626', '#fff', 2.4);
        circle(ctx, 490, 280, 13, '#eab308', '#fff', 2.4);
      }

      // Giant Pink Piggy Bank (center-right)
      ctx.save();
      ctx.translate(682, 406 + Math.sin(t * 3) * 2);
      ellipse(ctx, 0, 0, 56, 44, '#f472b6', INK, 3.2);
      ellipse(ctx, -44, 4, 15, 12, '#f9a8d4', INK, 2.8);
      circle(ctx, -48, 4, 2.6, '#831843', false);
      circle(ctx, -40, 4, 2.6, '#831843', false);
      circle(ctx, -20, -10, 5, INK, false);
      rrect(ctx, -14, -38, 28, 7, 3, '#1e293b', INK, 2);
      softText(ctx, f.pigCoins + '/3 🪙', 10, 8, 17, '#fff9c4');
      ctx.restore();

      // Mouse Hole (bottom right)
      ctx.beginPath();
      ctx.arc(845, 424, 34, Math.PI, 0);
      ctx.lineTo(879, 456); ctx.lineTo(811, 456); ctx.closePath();
      ctx.fillStyle = '#1e1b4b'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      if (!f.mouseLured) {
        circle(ctx, 845, 434, 16, '#94a3b8', INK, 2.5);
        circle(ctx, 833, 418, 7, '#cbd5e1', INK, 2);
        circle(ctx, 857, 418, 7, '#cbd5e1', INK, 2);
        circle(ctx, 845, 444, 10, '#facc15', INK, 2);
      } else if (!f.gotXu3) {
        circle(ctx, 838, 446, 16, '#facc15', INK, 2.6);
        softText(ctx, '🪙', 838, 447, 19, '#fff');
      }
    },

    /* MÀN 5: Sân thượng Trung Thu */
    mid_autumn_roof(ctx, f, t) {
      drawSkyAndGround(ctx, '#091538', '#1e3a8a', '#312e81', '#475569', '#1e293b', 418);
      // Twinkling stars
      ctx.fillStyle = '#fef9c3';
      [[60, 50], [260, 42], [440, 35], [640, 48], [840, 62], [900, 120]].forEach((s, i) => {
        const r = 2.5 + Math.sin(t * 4 + i) * 1.2;
        circle(ctx, s[0], s[1], r, '#fef08a', false);
      });
      // Giant Glowing Full Moon!
      circle(ctx, 138, 98, 52, '#fef08a', '#f59e0b', 3.5);

      // Rooftop railing
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, 335); ctx.lineTo(960, 335); ctx.stroke();
      for (let x = 20; x < 960; x += 65) {
        ctx.beginPath(); ctx.moveTo(x, 335); ctx.lineTo(x, 418); ctx.stroke();
      }

      // Festival Banner with 3 CLUE SYMBOLS: 🌙 - ⭐ - 🏮
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(270, 52); ctx.quadraticCurveTo(480, 96, 690, 52); ctx.stroke();
      const flags = [
        { x: 365, y: 78, sym: '🌙', c: '#3b82f6' },
        { x: 480, y: 88, sym: '⭐', c: '#eab308' },
        { x: 595, y: 78, sym: '🏮', c: '#ef4444' }
      ];
      flags.forEach(fl => {
        rrect(ctx, fl.x - 30, fl.y - 26, 60, 52, 10, fl.c, INK, 2.8);
        softText(ctx, fl.sym, fl.x, fl.y + 1, 28, '#fff');
      });

      // String of Rooftop Lanterns (lit when f.lightsOn)
      ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(190, 165); ctx.quadraticCurveTo(480, 206, 770, 165); ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const lx = 240 + i * 95;
        const ly = 186 + Math.sin(i * 0.6) * 8;
        if (f.lightsOn) {
          circle(ctx, lx, ly, 26, 'rgba(254, 240, 138, 0.32)', false);
        }
        ellipse(ctx, lx, ly, 16, 20, f.lightsOn ? '#f97316' : '#475569', INK, 2.6);
      }

      // Potted plant left (hides Matches)
      rrect(ctx, 274, 412, 62, 54, 8, '#c2410c', INK, 3);
      circle(ctx, 286, 386, 24, '#16a34a', INK, 2.6);
      circle(ctx, 322, 388, 22, '#22c55e', INK, 2.6);
      circle(ctx, 305, 366, 26, '#15803d', INK, 2.6);
      if (f.plantSearched && !f.gotMatches) {
        rrect(ctx, 290, 392, 32, 22, 4, '#ef4444', INK, 2.4);
        softText(ctx, '🔥', 306, 403, 15, '#fff');
      }

      // Giant Star Lantern (center!)
      ctx.save();
      ctx.translate(456, 315);
      if (f.starLit) {
        circle(ctx, 0, 0, 82, 'rgba(254, 240, 138, 0.38)', false);
      }
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 74 : 30;
        const a = -Math.PI / 2 + i * (Math.PI / 5);
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = f.starLit ? '#ef4444' : '#64748b';
      ctx.fill();
      ctx.strokeStyle = f.starLit ? '#fde047' : INK;
      ctx.lineWidth = 4;
      ctx.stroke();
      circle(ctx, 0, 0, 22, f.starLit ? '#fef08a' : '#334155', INK, 2.6);
      if (f.starLit) softText(ctx, '🕯️', 0, 2, 26, '#fff');
      ctx.restore();

      // Mooncake Table + Box + Tea Pot
      rrect(ctx, 534, 412, 178, 18, 6, '#92400e', INK, 3);
      rrect(ctx, 548, 430, 14, 42, 4, '#78350f', INK, 2.5);
      rrect(ctx, 682, 430, 14, 42, 4, '#78350f', INK, 2.5);
      // Mooncake box
      rrect(ctx, 548, 366, 108, 48, 10, '#dc2626', INK, 3);
      if (!f.moonboxOpen) {
        rrect(ctx, 566, 378, 72, 24, 6, '#facc15', INK, 2.2);
        softText(ctx, '🔐 ???', 602, 391, 12.5, INK);
      } else if (!f.gotCandle) {
        softText(ctx, '🕯️', 602, 386, 30, '#fff');
      }
      // Teapot right of table
      circle(ctx, 680, 392, 20, '#e2e8f0', INK, 2.6);

      // Wall Switch Box (right) + Clue note ↑↓↑↑
      rrect(ctx, 750, 232, 98, 114, 10, '#cbd5e1', INK, 3);
      rrect(ctx, 760, 242, 78, 28, 6, '#fef08a', INK, 2);
      softText(ctx, '↑ ↓ ↑ ↑', 799, 256, 15, '#b91c1c');
      for (let i = 0; i < 4; i++) {
        rrect(ctx, 760 + i * 20, 282, 16, 46, 5, f.lightsOn ? '#22c55e' : '#475569', INK, 2);
      }
    },

    /* MÀN 6: Đền Cổ Rừng Chuối */
    jungle_temple(ctx, f, t) {
      drawSkyAndGround(ctx, '#166534', '#22c55e', '#bef264', '#65a30d', '#3f6212', 426);
      // Jungle foliage backdrop
      for (let x = 0; x <= STAGE_W; x += 110) {
        circle(ctx, x, 46, 68, '#14532d', INK, 2.8);
      }

      // Giant Stone Monkey Temple Door (center)
      rrect(ctx, 392, 145, 236, 286, 18, '#64748b', INK, 4);
      rrect(ctx, 412, 165, 196, 256, 12, f.doorOpen ? '#0f172a' : '#94a3b8', INK, 3);
      if (!f.doorOpen) {
        // Carved Stone Monkey Face + 3 Gem Sockets
        circle(ctx, 510, 245, 58, '#cbd5e1', INK, 3);
        circle(ctx, 468, 344, 20, f.placedRed ? '#ef4444' : '#334155', INK, 3);
        circle(ctx, 510, 344, 20, f.placedGreen ? '#22c55e' : '#334155', INK, 3);
        circle(ctx, 552, 344, 20, f.placedBlue ? '#38bdf8' : '#334155', INK, 3);
        softText(ctx, '♦️', 468, 345, 18, f.placedRed ? '#fff' : '#64748b');
        softText(ctx, '💚', 510, 345, 18, f.placedGreen ? '#fff' : '#64748b');
        softText(ctx, '💎', 552, 345, 18, f.placedBlue ? '#fff' : '#64748b');
      } else {
        // Glowing Golden Treasure Pedestal inside open temple!
        circle(ctx, 510, 310, 62, 'rgba(254, 240, 138, 0.35)', false);
        rrect(ctx, 470, 355, 80, 62, 8, '#78350f', INK, 3);
        if (!f.gotCrown) {
          softText(ctx, '👑', 510, 320 + Math.sin(t * 4) * 5, 52, '#fde047');
        }
      }

      // Left Vine-Covered Clue Tablet
      rrect(ctx, 224, 206, 118, 152, 12, '#94a3b8', INK, 3.2);
      if (!f.vinesCut) {
        ctx.strokeStyle = '#15803d'; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(222, 224); ctx.lineTo(344, 272);
        ctx.moveTo(344, 228); ctx.lineTo(222, 305);
        ctx.moveTo(222, 295); ctx.lineTo(344, 346);
        ctx.stroke();
      } else {
        softText(ctx, '☀️ 🍌', 283, 250, 26, '#fff');
        softText(ctx, '🍃 🐵', 283, 294, 26, '#fff');
        if (!f.gotRedGem) {
          circle(ctx, 283, 336, 18, '#ef4444', INK, 2.6);
          softText(ctx, '♦️', 283, 337, 20, '#fff');
        }
      }

      // Sharp stone on floor left
      if (!f.gotKnife) {
        ctx.beginPath();
        ctx.moveTo(250, 456); ctx.lineTo(286, 430); ctx.lineTo(310, 460); ctx.closePath();
        ctx.fillStyle = '#cbd5e1'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke();
      }

      // Hanging Stone Bell top right (drops Green Gem)
      ctx.strokeStyle = '#78350f'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(795, 40); ctx.lineTo(795, 92); ctx.stroke();
      ctx.beginPath();
      ctx.arc(795, 130, 34, Math.PI, 0);
      ctx.lineTo(836, 156); ctx.lineTo(754, 156); ctx.closePath();
      ctx.fillStyle = '#d97706'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      if (f.bellHit && !f.gotGreenGem) {
        circle(ctx, 795, 162, 16, '#22c55e', INK, 2.5);
        softText(ctx, '💚', 795, 163, 18, '#fff');
      }

      // Rune Pillar right (holds Blue Gem)
      rrect(ctx, 688, 252, 108, 174, 12, '#64748b', INK, 3.2);
      if (!f.pillarOpen) {
        rrect(ctx, 704, 286, 76, 98, 8, '#1e293b', INK, 2.6);
        softText(ctx, '🔐 4 HÌNH', 742, 335, 13, '#fde047');
      } else if (!f.gotBlueGem) {
        circle(ctx, 742, 335, 22, '#38bdf8', INK, 2.8);
        softText(ctx, '💎', 742, 336, 24, '#fff');
      }

      // Coconut pile bottom right & moss rock far left
      if (!f.gotCoconut) {
        circle(ctx, 855, 424, 22, '#78350f', INK, 3);
        circle(ctx, 848, 418, 3, INK, false);
        circle(ctx, 858, 418, 3, INK, false);
      }
      ellipse(ctx, 64, 468, 44, 22, '#475569', INK, 2.8);
    },

    /* MÀN 7: Tiệm Trà Sữa Xóm Trọ */
    boba_shop(ctx, f, t) {
      // Pastel pink & cream boba shop interior
      ctx.fillStyle = '#fff1f2';
      ctx.fillRect(0, 0, STAGE_W, 430);
      ctx.fillStyle = '#fecdd3';
      for (let x = 0; x < STAGE_W; x += 64) ctx.fillRect(x, 0, 32, 430);
      ctx.fillStyle = '#fda4af';
      ctx.fillRect(0, 430, STAGE_W, 110);

      // Menu Board top left
      rrect(ctx, 224, 62, 180, 104, 12, '#1e293b', INK, 3.2);
      softText(ctx, 'TRÀ SỮA 2000', 314, 90, 16, '#fde047');
      softText(ctx, '1.Trà 2.Sữa', 314, 116, 13, '#ffffff');
      softText(ctx, '3.Trân Châu 4.Kem', 314, 140, 13, '#76ff03');

      // Shelf with 4 Colored Clue Cups: PINK - YELLOW - CYAN - PURPLE!
      rrect(ctx, 448, 166, 286, 14, 5, '#b45309', INK, 2.8);
      const cupCols = ['#ec4899', '#eab308', '#0ea5e9', '#9333ea'];
      cupCols.forEach((col, i) => {
        const cx = 488 + i * 64;
        rrect(ctx, cx - 20, 114, 40, 52, 8, col, INK, 2.8);
        rrect(ctx, cx - 24, 108, 48, 10, 4, '#ffffff', INK, 2.2);
      });

      // Counter desk
      rrect(ctx, 370, 344, 540, 120, 12, '#f59e0b', INK, 3.5);
      rrect(ctx, 362, 336, 556, 22, 8, '#fde68a', INK, 3);

      // Mini Fridge left (Milk & Cream Cheese)
      rrect(ctx, 238, 248, 118, 200, 14, '#e0f2fe', INK, 3.4);
      if (!f.fridgeOpen) {
        rrect(ctx, 332, 315, 10, 54, 5, '#64748b', INK, 2.4);
        softText(ctx, '❄️ TỦ LẠNH', 296, 340, 14, '#0284c7');
      } else {
        rrect(ctx, 248, 260, 98, 176, 8, '#bae6fd', INK, 2.4);
        if (!f.gotMilk) softText(ctx, '🥛 Sữa', 296, 315, 22, INK);
        if (!f.gotCheeseCream) softText(ctx, '🧁 Kem', 296, 385, 22, INK);
      }

      // Locked Boba Drawer inside counter
      rrect(ctx, 420, 376, 168, 74, 10, f.drawerOpen ? '#78350f' : '#d97706', INK, 3);
      if (!f.drawerOpen) {
        softText(ctx, '🔒 KHÓA 4 MÀU', 504, 412, 14, '#fef08a');
      } else if (!f.gotBoba) {
        softText(ctx, '⚫ Trân Châu', 504, 414, 20, '#fff');
      }

      // Tea Dispenser on counter
      rrect(ctx, 402, 222, 92, 114, 12, '#92400e', INK, 3);
      rrect(ctx, 494, 286, 22, 12, 4, '#cbd5e1', INK, 2.4);
      softText(ctx, '🍵 TRÀ ĐEN', 448, 272, 13, '#fef08a');

      // Glass Boba Cup (live visual layers!)
      ctx.save();
      const cx = 580, cy = 296;
      if (f.shaken && !f.gotDrink) {
        circle(ctx, cx, cy, 52, 'rgba(254, 240, 138, 0.45)', false);
      }
      if (!f.gotDrink) {
        rrect(ctx, cx - 32, cy - 42, 64, 84, 12, 'rgba(255,255,255,0.65)', INK, 3);
        if (f.cupHasTea) {
          ctx.fillStyle = f.cupHasMilk ? '#d99a5b' : '#78350f';
          ctx.fillRect(cx - 28, cy - 16, 56, 54);
        }
        if (f.cupHasBoba) {
          for (let b = 0; b < 6; b++) circle(ctx, cx - 18 + (b % 3) * 18, cy + 28 - Math.floor(b / 3) * 12, 5.5, '#1e1b4b', false);
        }
        if (f.cupHasCream) {
          rrect(ctx, cx - 30, cy - 36, 60, 22, 8, '#fffbeb', INK, 2);
        }
        if (f.shaken) {
          softText(ctx, '✨ XONG!', cx, cy - 56, 15, '#16a34a');
        }
      }
      ctx.restore();

      // Shaker Machine right of cup
      rrect(ctx, 672, 224, 108, 112, 14, '#0ea5e9', INK, 3.2);
      circle(ctx, 726, 278, 24, f.shaken ? '#4ade80' : '#ef4444', INK, 2.8);
      softText(ctx, 'LẮC!', 726, 279, 14, '#fff');

      // Sealing machine far right
      rrect(ctx, 834, 248, 72, 88, 10, '#f472b6', INK, 2.8);
    },

    /* MÀN 8: Hẻm Cột Điện & Thanh Niên Tóc Dựng */
    electric_alley(ctx, f, t) {
      drawSkyAndGround(ctx, '#1e3a8a', '#3b82f6', '#bae6fd', '#64748b', '#334155', 424);
      drawTubeHousesBg(ctx, 424, '#475569');
      drawCurb(ctx, 416);

      // Alley wall left with Warning Sign & Meter Box
      rrect(ctx, 185, 118, 186, 304, 8, '#e2e8f0', INK, 3.2);
      // Yellow Electric Clue Sign!
      rrect(ctx, 214, 162, 138, 108, 10, '#facc15', INK, 3);
      softText(ctx, 'MÃ TỦ: 115', 283, 188, 16, '#b91c1c');
      softText(ctx, 'CẮT DÂY:', 283, 214, 13, INK);
      softText(ctx, '🔵 → 🟡 → 🔴', 283, 244, 17, INK);

      // Meter Box (code 115 -> Pliers)
      rrect(ctx, 226, 296, 108, 96, 8, f.meterOpen ? '#1e293b' : '#94a3b8', INK, 3);
      if (!f.meterOpen) {
        rrect(ctx, 246, 326, 68, 34, 6, '#1e293b', INK, 2.4);
        softText(ctx, '🔐 ???', 280, 344, 14, '#fde047');
      } else if (!f.gotPliers) {
        softText(ctx, '✂️ Kìm', 280, 345, 22, '#38bdf8');
      }

      // Dép Tông Lào on pavement left
      if (!f.gotDep) {
        drawDepLao(ctx, 256, 444, -0.35, 0.85);
      }

      // Utility Pole (center)
      rrect(ctx, 466, 18, 52, 414, 6, '#94a3b8', INK, 3.4);
      rrect(ctx, 412, 86, 160, 16, 4, '#475569', INK, 2.8);
      // Breaker Box on pole
      rrect(ctx, 438, 258, 106, 114, 10, '#cbd5e1', INK, 3.2);
      if (!f.panelScrewedOff) {
        circle(ctx, 450, 270, 5, '#475569', INK, 2);
        circle(ctx, 532, 270, 5, '#475569', INK, 2);
        circle(ctx, 450, 360, 5, '#475569', INK, 2);
        circle(ctx, 532, 360, 5, '#475569', INK, 2);
        softText(ctx, '⚡ CẦU DAO', 491, 315, 13, '#b91c1c');
      } else {
        rrect(ctx, 448, 268, 86, 94, 6, '#0f172a', INK, 2.4);
        ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.strokeStyle = '#dc2626'; ctx.beginPath(); ctx.moveTo(458, 290); ctx.lineTo(524, 290); ctx.stroke();
        ctx.strokeStyle = '#2563eb'; ctx.beginPath(); ctx.moveTo(458, 316); ctx.lineTo(524, 316); ctx.stroke();
        ctx.strokeStyle = '#eab308'; ctx.beginPath(); ctx.moveTo(458, 342); ctx.lineTo(524, 342); ctx.stroke();
      }

      // Thanh Niên Tóc Dựng getting X-Ray zapped!
      drawFlappyBoy(ctx, 626, 368, 1.15, t, !f.powerCut);

      // Toolbox & Poop right
      rrect(ctx, 738, 405, 98, 60, 10, '#dc2626', INK, 3);
      rrect(ctx, 764, 392, 46, 14, 5, '#991b1b', INK, 2.6);
      if (!f.poopSlapped) {
        drawPoop(ctx, 788, 398, 1.05, t);
      } else if (!f.gotScrewdriver) {
        softText(ctx, '🪛 Tua-Vít', 788, 434, 18, '#fef08a');
      }

      // Street lamp far right & sewer pipe bottom left
      rrect(ctx, 848, 112, 16, 312, 4, '#334155', INK, 2.6);
      ellipse(ctx, 842, 110, 32, 14, '#fef08a', INK, 2.6);
      circle(ctx, 64, 462, 26, '#1e293b', INK, 3);
    },

    /* MÀN 9: Bãi biển cướp biển */
    pirate_beach(ctx, f, t) {
      drawSkyAndGround(ctx, '#f97316', '#fb923c', '#fde047', '#fcd34d', '#f59e0b', 376);
      // Ocean strip
      const sea = ctx.createLinearGradient(0, 290, 0, 382);
      sea.addColorStop(0, '#0284c7'); sea.addColorStop(1, '#38bdf8');
      ctx.fillStyle = sea;
      ctx.fillRect(0, 290, STAGE_W, 92);
      // Setting sun
      circle(ctx, 650, 275, 58, '#fef08a', false);

      // Pirate Ship Hull (left-center)
      ctx.beginPath();
      ctx.moveTo(190, 286); ctx.lineTo(548, 286); ctx.lineTo(506, 378); ctx.lineTo(232, 378); ctx.closePath();
      ctx.fillStyle = '#78350f'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.stroke();
      // Mast & Sail with CLUE ARROWS (➡ ⬆ ⬅)
      rrect(ctx, 324, 96, 16, 194, 4, '#92400e', INK, 2.8);
      rrect(ctx, 268, 122, 158, 108, 10, '#fffbeb', INK, 3);
      softText(ctx, '🏴‍☠️ LA BÀN', 347, 148, 15, '#b91c1c');
      softText(ctx, '➡  ⬆  ⬅', 347, 190, 28, INK);

      // Ship Barrel (holds Biscuit)
      rrect(ctx, 256, 286, 94, 88, 16, f.barrelOpen ? '#451a03' : '#b45309', INK, 3);
      if (!f.barrelOpen) {
        softText(ctx, '🧭 KHÓA', 303, 330, 15, '#fde047');
      } else if (!f.gotBiscuit) {
        softText(ctx, '🍪', 303, 332, 34, '#fff');
      }

      // Cannon port (for mini-monkey)
      circle(ctx, 422, 304, 18, '#1e293b', INK, 2.8);

      // Pirate Parrot on railing!
      ctx.save();
      ctx.translate(528, 250 + Math.sin(t * 4) * 3);
      ellipse(ctx, 0, 14, 24, 30, '#ef4444', INK, 3);
      circle(ctx, 0, -16, 18, '#22c55e', INK, 2.8);
      circle(ctx, -6, -18, 4.5, '#fff', INK, 1.8);
      circle(ctx, -6, -18, 2, INK, false);
      ctx.beginPath(); ctx.moveTo(-16, -16); ctx.lineTo(-30, -10); ctx.lineTo(-16, -4); ctx.closePath();
      ctx.fillStyle = '#facc15'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
      if (!f.parrotFed) {
        rrect(ctx, 18, -42, 64, 34, 12, '#ffffff', INK, 2.4);
        softText(ctx, '🍪?', 50, -24, 18, INK);
      } else if (!f.gotCorkscrew) {
        softText(ctx, '🗜️', 0, 44, 28, '#fff');
      }
      ctx.restore();

      // Bottle in sand & Sandcastle & Shovel
      if (!f.gotBottle) {
        softText(ctx, '🍾', 222, 458, 32, '#fff');
      }
      rrect(ctx, 224, 466, 62, 42, 6, '#eab308', INK, 2.6);
      if (!f.gotShovel) {
        ctx.save(); ctx.translate(556, 426); ctx.rotate(0.25);
        rrect(ctx, -5, -40, 10, 58, 4, '#92400e', INK, 2.4);
        rrect(ctx, -18, 12, 36, 28, 6, '#94a3b8', INK, 2.6);
        ctx.restore();
      }

      // Twin Palm Trees right + Dig Spot X!
      ctx.strokeStyle = '#92400e'; ctx.lineWidth = 16; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(720, 405); ctx.quadraticCurveTo(705, 290, 738, 185); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(862, 405); ctx.quadraticCurveTo(875, 290, 845, 195); ctx.stroke();
      [738, 845].forEach(px => {
        ellipse(ctx, px - 42, 188, 46, 16, '#16a34a', INK, 2.6);
        ellipse(ctx, px + 42, 188, 46, 16, '#22c55e', INK, 2.6);
        ellipse(ctx, px, 164, 38, 16, '#15803d', INK, 2.6);
      });

      // X Marks the Spot / Unearthed Treasure Chest
      if (!f.chestUnearthed) {
        const showX = f.mapRevealed || state.inventory.includes('ban_do');
        ellipse(ctx, 790, 434, 62, 22, '#eab308', INK, 2.5);
        if (showX) {
          ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 8; ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(766, 418); ctx.lineTo(814, 448);
          ctx.moveTo(814, 418); ctx.lineTo(766, 448);
          ctx.stroke();
        }
      } else {
        rrect(ctx, 728, 378, 124, 82, 12, '#b45309', INK, 3.4);
        rrect(ctx, 722, 370, 136, 26, 8, '#facc15', INK, 3);
        softText(ctx, '🔐 ???', 790, 424, 16, '#fef08a');
      }
    },

    /* MÀN 10: Phòng thí nghiệm Phù Thủy Chuối */
    wizard_lab(ctx, f, t) {
      // Stone wizard tower
      ctx.fillStyle = f.roomDark ? '#0f0a24' : '#312e81';
      ctx.fillRect(0, 0, STAGE_W, 424);
      ctx.fillStyle = f.roomDark ? '#1e1b4b' : '#4c1d95';
      ctx.fillRect(0, 424, STAGE_W, 116);

      // Potion Shelf left (CLUE: Purple - Cyan - Yellow - Red)
      rrect(ctx, 240, 226, 198, 16, 5, '#78350f', INK, 2.8);
      const pots = ['#9333ea', '#0ea5e9', '#eab308', '#dc2626'];
      pots.forEach((c, i) => {
        const px = 270 + i * 46;
        circle(ctx, px, 204, 17, c, INK, 2.6);
        rrect(ctx, px - 6, 178, 12, 14, 3, '#cbd5e1', INK, 2);
      });
      // Wizard hat on top of shelf (hides mini-monkey)
      ctx.beginPath(); ctx.moveTo(318, 86); ctx.lineTo(286, 148); ctx.lineTo(350, 148); ctx.closePath();
      ctx.fillStyle = '#581c87'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke();

      // Window + Curtain (click to toggle DARK room!)
      rrect(ctx, 566, 86, 124, 130, 14, f.roomDark ? '#1e1b4b' : '#7dd3fc', INK, 3.2);
      if (f.roomDark) {
        rrect(ctx, 568, 88, 120, 126, 10, '#581c87', INK, 2.6);
        softText(ctx, '🌙 TỐI', 628, 152, 18, '#fde047');
      } else {
        rrect(ctx, 568, 88, 26, 126, 6, '#7e22ce', INK, 2.4);
        rrect(ctx, 662, 88, 26, 126, 6, '#7e22ce', INK, 2.4);
      }

      // Sleeping / Awake Owl on rafter right
      rrect(ctx, 738, 134, 155, 16, 5, '#78350f', INK, 2.8);
      ellipse(ctx, 814, 102, 26, 32, '#92400e', INK, 3);
      circle(ctx, 804, 92, 8, '#fef08a', INK, 2.2);
      circle(ctx, 824, 92, 8, '#fef08a', INK, 2.2);
      if (f.owlWoke) {
        circle(ctx, 804, 92, 3.5, INK, false);
        circle(ctx, 824, 92, 3.5, INK, false);
        if (!f.gotFeather) {
          softText(ctx, '🪶', 816, 196 + Math.sin(t * 4) * 5, 34, '#fde047');
        }
      } else {
        softText(ctx, 'Zzz', 852, 74, 15, '#cbd5e1');
      }

      // Left Table (Bell + Wand) + Wizard Chest underneath
      rrect(ctx, 238, 368, 196, 18, 6, '#92400e', INK, 3);
      softText(ctx, '🔔', 290, 344, 34, '#fde047');
      if (!f.gotWand) {
        softText(ctx, '🪄', 386, 346, 32, '#fff');
      }
      rrect(ctx, 254, 398, 128, 74, 10, f.chestOpen ? '#4c1d95' : '#7e22ce', INK, 3);
      if (!f.chestOpen) {
        softText(ctx, '🔒 4 MÀU', 318, 434, 15, '#fde047');
      } else if (!f.gotCrystal) {
        softText(ctx, '🔮', 318, 434, 34, '#fff');
      }

      // Bubbling Magic Cauldron (center!)
      ctx.save();
      ctx.translate(548, 385);
      // Fire underneath
      ellipse(ctx, 0, 56, 48, 16, '#f97316', INK, 2.6);
      ellipse(ctx, 0, 56, 26, 10, '#fde047', false);
      // Pot body
      circle(ctx, 0, 4, 64, '#1e293b', INK, 3.6);
      ellipse(ctx, 0, -46, 60, 18, f.potionBrewed ? '#f472b6' : '#22c55e', INK, 3);
      // Bubbles
      for (let i = 0; i < 4; i++) {
        const by = -58 - ((t * 36 + i * 24) % 58);
        circle(ctx, -26 + i * 18, by, 7, f.potionBrewed ? '#fde047' : '#86efac', INK, 1.8);
      }
      if (f.potionBrewed && !f.gotPotion) {
        softText(ctx, '🧪 XONG!', 0, -82, 18, '#fef08a');
      }
      ctx.restore();

      // Right Table + Crystal Ball + Glowing Mushroom underneath!
      rrect(ctx, 682, 340, 156, 18, 6, '#92400e', INK, 3);
      rrect(ctx, 696, 358, 14, 100, 4, '#78350f', INK, 2.5);
      rrect(ctx, 812, 358, 14, 100, 4, '#78350f', INK, 2.5);
      circle(ctx, 745, 294, 34, 'rgba(192, 132, 252, 0.55)', INK, 3);

      // Glowing Mushroom under right table (glows brightly when f.roomDark!)
      if (!f.gotMushroom) {
        if (f.roomDark) {
          circle(ctx, 750, 436, 38, 'rgba(74, 222, 128, 0.42)', false);
          softText(ctx, '🍄', 750, 438, 36, '#4ade80');
        } else {
          ctx.globalAlpha = 0.25;
          softText(ctx, '🍄', 750, 438, 22, '#94a3b8');
          ctx.globalAlpha = 1;
        }
      }
    },

    /* MÀN 11: Trạm Không Gian Sao Hỏa */
    space_station(ctx, f, t) {
      // Sci-fi spaceship cabin
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, STAGE_W, 422);
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 422, STAGE_W, 118);
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 422); ctx.lineTo(STAGE_W, 422); ctx.stroke();

      // Big Space Viewport Window (Clue: 4 Planets Small -> Large: 2, 5, 8, 9!)
      rrect(ctx, 350, 80, 288, 144, 22, '#020617', '#94a3b8', 5);
      // Planets drawn out of left-to-right order so player sorts Small -> Large!
      const planets = [
        { x: 400, y: 152, r: 22, c: '#facc15', n: '8' },
        { x: 458, y: 128, r: 13, c: '#38bdf8', n: '2' },
        { x: 518, y: 162, r: 29, c: '#f97316', n: '9' },
        { x: 584, y: 138, r: 17, c: '#4ade80', n: '5' }
      ];
      planets.forEach(p => {
        circle(ctx, p.x, p.y, p.r, p.c, INK, 2.4);
        softText(ctx, p.n, p.x, p.y + 1, p.r > 20 ? 20 : 14, INK);
      });
      if (!f.windowClean) {
        rrect(ctx, 354, 84, 280, 136, 18, 'rgba(203, 213, 225, 0.88)', false);
        softText(ctx, '🌫️ KÍNH BỤI MỜ', 494, 152, 22, '#475569');
      }

      // Drink Mixer Machine left
      rrect(ctx, 200, 154, 114, 166, 14, '#0284c7', INK, 3.2);
      rrect(ctx, 214, 170, 86, 62, 8, '#0f172a', INK, 2.4);
      softText(ctx, '🧃 PHA MÀU', 257, 200, 13, '#76ff03');
      circle(ctx, 228, 274, 11, '#ef4444', INK, 2);
      circle(ctx, 257, 274, 11, '#eab308', INK, 2);
      circle(ctx, 286, 274, 11, '#2563eb', INK, 2);

      // Chair & Wipe Cloth left
      rrect(ctx, 220, 368, 84, 48, 8, '#475569', INK, 2.8);
      if (!f.gotCloth) {
        rrect(ctx, 236, 354, 52, 26, 6, '#f8fafc', INK, 2.4);
        softText(ctx, '🧻', 262, 368, 20, INK);
      }

      // Energy Locker right (code 2589)
      rrect(ctx, 680, 124, 132, 154, 12, f.lockerOpen ? '#0f172a' : '#64748b', INK, 3.2);
      if (!f.lockerOpen) {
        rrect(ctx, 696, 174, 100, 44, 8, '#0f172a', '#38bdf8', 2.4);
        softText(ctx, '🔐 4 SỐ', 746, 196, 16, '#fde047');
      } else if (!f.gotCore) {
        softText(ctx, '🔋', 746, 202, 42, '#76ff03');
      }

      // Central Rocket Launch Console
      rrect(ctx, 378, 268, 234, 192, 16, '#475569', INK, 3.5);
      rrect(ctx, 396, 284, 198, 76, 10, '#0f172a', '#38bdf8', 2.6);
      softText(ctx, '🚀 TÊN LỬA MINI', 495, 308, 16, '#fde047');
      softText(ctx, (f.corePlaced ? '🔋OK ' : '🔋-- ') + (f.cardSwiped ? '💳OK' : '💳--'), 495, 338, 15, '#76ff03');
      circle(ctx, 495, 412, 32, (f.corePlaced && f.cardSwiped) ? '#22c55e' : '#dc2626', INK, 3.2);
      softText(ctx, 'PHÓNG!', 495, 413, 14, '#fff');

      // Friendly 3-Eyed Green Alien bottom right!
      ctx.save();
      ctx.translate(788, 398 + Math.sin(t * 4) * 3);
      ellipse(ctx, 0, 26, 36, 32, '#16a34a', INK, 3);
      circle(ctx, 0, -14, 30, '#4ade80', INK, 3.2);
      // 3 Alien Eyes!
      [-12, 0, 12].forEach((ex, i) => {
        circle(ctx, ex, i === 1 ? -24 : -14, 6.5, '#ffffff', INK, 2);
        circle(ctx, ex, i === 1 ? -24 : -14, 2.8, INK, false);
      });
      if (!f.alienHappy) {
        rrect(ctx, -46, -78, 92, 34, 12, '#ffffff', INK, 2.4);
        softText(ctx, '🧃 XANH?', 0, -60, 14, '#15803d');
      } else if (!f.gotCard) {
        softText(ctx, '💳', 0, 24, 32, '#fde047');
      }
      ctx.restore();
    },

    /* MÀN 12: Cỗ Máy Bánh Kem Sinh Nhật */
    cake_factory(ctx, f, t) {
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(0, 0, STAGE_W, 424);
      ctx.fillStyle = '#fed7aa';
      ctx.fillRect(0, 424, STAGE_W, 116);

      // Chalkboard Clue top center: 2 - 4 - 3
      rrect(ctx, 424, 114, 212, 82, 10, '#14532d', '#b45309', 4);
      softText(ctx, 'ÁP SUẤT BÁNH:', 530, 138, 13, '#fef08a');
      softText(ctx, '● 2   ■ 4   ▲ 3', 530, 168, 21, '#ffffff');

      // Hot Brick Oven left + Chimney
      rrect(ctx, 250, 95, 36, 155, 4, '#b91c1c', INK, 2.8);
      rrect(ctx, 208, 250, 126, 172, 14, '#ea580c', INK, 3.4);
      rrect(ctx, 224, 276, 94, 96, 12, '#7f1d1d', INK, 3);
      // Flickering fire inside oven
      ellipse(ctx, 271, 352, 34, 16, '#f97316', false);
      if (!f.gotGear) {
        softText(ctx, '⚙️', 271, 324, 34, '#fde047');
      }
      // Oven Glove on hook
      if (!f.gotGlove) {
        softText(ctx, '🧤', 380, 188, 38, '#fff');
      }

      // Giant Birthday Cake Machine (center!)
      rrect(ctx, 388, 232, 276, 228, 18, '#ec4899', INK, 3.6);
      // Hopper on top
      ctx.beginPath(); ctx.moveTo(492, 198); ctx.lineTo(568, 198); ctx.lineTo(552, 234); ctx.lineTo(508, 234); ctx.closePath();
      ctx.fillStyle = '#94a3b8'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      // Status panel
      rrect(ctx, 412, 252, 228, 86, 12, '#1e293b', INK, 2.8);
      softText(ctx, '🎂 MÁY BÁNH 3 TẦNG', 526, 276, 15, '#fde047');
      softText(
        ctx,
        (f.gearPlaced ? '⚙️OK ' : '⚙️-- ') + (f.eggPlaced ? '🥚OK ' : '🥚-- ') + (f.valvesSet ? '🎛️OK' : '🎛️--'),
        526, 310, 15, '#76ff03'
      );
      // Conveyor output window
      rrect(ctx, 434, 358, 184, 82, 12, '#0f172a', INK, 3);
      if (state.monkeyHappy) {
        softText(ctx, '🎂🕯️🎉', 526, 400, 38, '#fff');
      } else {
        softText(ctx, 'CHỈNH VAN / BẬT', 526, 400, 13, '#94a3b8');
      }

      // Hen with Ribbon on top-right shelf
      rrect(ctx, 706, 226, 168, 16, 5, '#92400e', INK, 2.8);
      ellipse(ctx, 788, 214, 52, 18, '#eab308', INK, 2.6);
      ellipse(ctx, 788, 184, 34, 28, '#ffffff', INK, 3);
      circle(ctx, 766, 160, 16, '#ffffff', INK, 2.8);
      circle(ctx, 768, 142, 7, '#f43f5e', INK, 2);
      if (!f.henFed) {
        rrect(ctx, 818, 136, 56, 32, 10, '#fff', INK, 2.2);
        softText(ctx, '🌽?', 846, 152, 16, INK);
      } else if (!f.gotEgg) {
        softText(ctx, '🥚', 822, 204, 30, '#fde047');
      }

      // Table with Scissors + Corn Sack underneath
      rrect(ctx, 718, 336, 136, 16, 5, '#b45309', INK, 2.8);
      if (!f.gotScissors) softText(ctx, '✂️', 782, 320, 30, '#fff');
      rrect(ctx, 734, 372, 92, 92, 22, '#d97706', INK, 3);
      if (!f.sackOpen) {
        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(746, 396); ctx.lineTo(814, 396); ctx.stroke();
        softText(ctx, 'NGÔ', 780, 430, 18, '#fef08a');
      } else if (!f.gotCorn) {
        softText(ctx, '🌽', 780, 422, 36, '#fde047');
      }
      // Clock & cake boxes decor
      circle(ctx, 545, 96, 24, '#ffffff', INK, 2.6);
      rrect(ctx, 856, 422, 62, 46, 8, '#f472b6', INK, 2.6);
    },

    /* MÀN 13: Ngôi Nhà Ma Ám Hài Hước */
    haunted_candy(ctx, f, t) {
      const litCount = (f.p1Lit ? 1 : 0) + (f.p2Lit ? 1 : 0) + (f.p3Lit ? 1 : 0);
      ctx.fillStyle = litCount === 3 ? '#3b0764' : '#1e1b4b';
      ctx.fillRect(0, 0, STAGE_W, 424);
      ctx.fillStyle = '#312e81';
      ctx.fillRect(0, 424, STAGE_W, 116);

      // Chandelier top center
      rrect(ctx, 470, 52, 110, 14, 6, '#f59e0b', INK, 2.6);
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(525, 0); ctx.lineTo(525, 52); ctx.stroke();

      // Glowing Wall Clue (appears when ALL 3 pumpkins are lit!)
      if (litCount === 3) {
        rrect(ctx, 378, 124, 214, 58, 12, 'rgba(250, 204, 21, 0.2)', '#fde047', 2.8);
        softText(ctx, '💀  🎃  🦇  👻', 485, 154, 26, '#fde047');
      }

      // Portrait Painting (click to tilt -> reveals musical notes!)
      if (f.paintingTilted) {
        rrect(ctx, 286, 130, 110, 116, 8, '#fef3c7', INK, 2.6);
        softText(ctx, 'NHẠC:', 341, 158, 14, INK);
        softText(ctx, '🔴🔵🟡🔴', 341, 198, 19, INK);
      }
      ctx.save();
      ctx.translate(341, 188);
      if (f.paintingTilted) ctx.translate(-22, 18), ctx.rotate(-0.48);
      rrect(ctx, -56, -62, 112, 124, 10, '#78350f', INK, 3.2);
      rrect(ctx, -44, -50, 88, 100, 6, '#334155', INK, 2.2);
      softText(ctx, '👻', 0, 0, 42, '#fff');
      ctx.restore();

      // Wall Torch left
      if (!f.gotTorch) {
        rrect(ctx, 214, 218, 16, 62, 4, '#78350f', INK, 2.6);
        softText(ctx, '🔥', 222, 204 + Math.sin(t * 9) * 2, 34, '#f97316');
      }

      // Candy Coffin center!
      rrect(ctx, 398, 286, 174, 168, 22, '#581c87', INK, 3.6);
      rrect(ctx, 416, 304, 138, 132, 14, '#7e22ce', INK, 2.8);
      softText(ctx, '🍬 KẸO NGỌT 🍬', 485, 340, 15, '#fde047');
      if (!f.coffinUnchained) {
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(400, 372); ctx.lineTo(570, 372); ctx.stroke();
        softText(ctx, '🗝️ XÍCH KHÓA', 485, 398, 14, '#fca5a5');
      } else {
        softText(ctx, '🔐 4 HÌNH', 485, 396, 18, '#76ff03');
      }

      // 3 Pumpkins!
      const pks = [
        { x: 290, y: 396, lit: f.p1Lit, web: false },
        { x: 658, y: 245, lit: f.p2Lit, web: false },
        { x: 776, y: 400, lit: f.p3Lit, web: !f.cobwebCleared }
      ];
      pks.forEach(p => {
        if (p.lit) circle(ctx, p.x, p.y, 44, 'rgba(251, 146, 60, 0.35)', false);
        ellipse(ctx, p.x, p.y, 34, 28, p.lit ? '#f97316' : '#9a3412', INK, 3);
        softText(ctx, p.lit ? '😁' : '😴', p.x, p.y + 3, 24, '#fef08a');
        if (p.web) {
          ctx.strokeStyle = 'rgba(255,255,255,0.82)'; ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(p.x - 36, p.y - 28); ctx.lineTo(p.x + 36, p.y + 28);
          ctx.moveTo(p.x + 36, p.y - 28); ctx.lineTo(p.x - 36, p.y + 28);
          ctx.moveTo(p.x, p.y - 32); ctx.lineTo(p.x, p.y + 32);
          ctx.stroke();
          softText(ctx, '🕸️', p.x, p.y - 10, 26, '#fff');
        }
      });

      // Dancing Skeleton + Bone Piano right!
      ctx.save();
      ctx.translate(756, 258 + (f.skeletonHappy ? Math.sin(t * 12) * 8 : 0));
      circle(ctx, 0, -44, 22, '#f8fafc', INK, 2.8);
      circle(ctx, -7, -46, 4.5, INK, false);
      circle(ctx, 7, -46, 4.5, INK, false);
      rrect(ctx, -18, -20, 36, 46, 8, '#f8fafc', INK, 2.6);
      // Bone piano keyboard
      rrect(ctx, -56, 26, 112, 36, 8, '#1e293b', INK, 2.8);
      rrect(ctx, -46, 32, 28, 24, 4, '#dc2626', INK, 1.8);
      rrect(ctx, -14, 32, 28, 24, 4, '#2563eb', INK, 1.8);
      rrect(ctx, 18, 32, 28, 24, 4, '#eab308', INK, 1.8);
      if (f.skeletonHappy && !f.gotSkullKey) {
        softText(ctx, '🗝️', 0, 74, 32, '#fde047');
      }
      ctx.restore();

      // Broomstick far right
      if (!f.gotBroom) {
        softText(ctx, '🧹', 878, 386, 48, '#fff');
      }
    },

    /* MÀN 14: Mật Thất Đồng Hồ Cổ */
    clock_tower(ctx, f, t) {
      ctx.fillStyle = '#451a03';
      ctx.fillRect(0, 0, STAGE_W, 424);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(0, 424, STAGE_W, 116);
      // Round tower window top right
      circle(ctx, 842, 120, 44, '#38bdf8', '#f59e0b', 5);

      // Large Decorative Gear + Rusty Stuck Gear left
      ctx.save();
      ctx.translate(282, 305);
      if (f.gearOiled) ctx.rotate(t * 1.4);
      circle(ctx, 0, 0, 56, f.gearOiled ? '#f59e0b' : '#78716c', INK, 3.5);
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        rrect(ctx, Math.cos(a) * 52 - 10, Math.sin(a) * 52 - 10, 20, 20, 4, f.gearOiled ? '#f59e0b' : '#78716c', INK, 2.6);
      }
      circle(ctx, 0, 0, 20, '#451a03', INK, 2.8);
      ctx.restore();
      if (f.gearOiled && !f.gotDisc) {
        circle(ctx, 282, 305, 22, '#fde047', INK, 2.8);
        softText(ctx, '🟡', 282, 306, 22, '#fff');
      }
      if (!f.gotOil) {
        softText(ctx, '🛢️', 272, 434, 38, '#fff');
      }

      // Time Clue Note left of clock (03:30)
      rrect(ctx, 368, 102, 88, 78, 8, '#fef3c7', INK, 2.8);
      softText(ctx, 'GIỜ HÓT:', 412, 126, 12, '#b91c1c');
      softText(ctx, '03:30', 412, 154, 22, INK);

      // Giant Wooden Cuckoo Clock (center!)
      ctx.beginPath(); ctx.moveTo(530, 88); ctx.lineTo(426, 162); ctx.lineTo(634, 162); ctx.closePath();
      ctx.fillStyle = '#b45309'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke();
      rrect(ctx, 438, 160, 184, 286, 12, '#92400e', INK, 3.6);
      // Cuckoo bird door
      rrect(ctx, 502, 174, 56, 42, 10, '#1e293b', INK, 2.8);
      if (state.monkeyHappy) softText(ctx, '🐦', 530, 195, 28, '#fde047');
      // Clock face
      circle(ctx, 530, 276, 56, '#fffbeb', '#f59e0b', 5);
      softText(ctx, '12', 530, 236, 13, INK);
      softText(ctx, '3', 572, 278, 13, INK);
      softText(ctx, '6', 530, 318, 13, INK);
      softText(ctx, '9', 488, 278, 13, INK);
      // Clock hands (stuck at 12:00 until solved to 03:30!)
      ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(530, 276);
      if (f.clockSet) { ctx.lineTo(558, 282); } else { ctx.lineTo(530, 250); }
      ctx.stroke();
      ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(530, 276);
      if (f.clockSet) { ctx.lineTo(530, 312); } else { ctx.lineTo(548, 256); }
      ctx.stroke();
      circle(ctx, 530, 276, 5, '#f59e0b', INK, 2);
      // Pendulum cavity
      rrect(ctx, 492, 344, 76, 86, 10, '#2b1407', INK, 2.8);
      if (f.pendulumPlaced) {
        ctx.save();
        ctx.translate(530, 348);
        ctx.rotate(Math.sin(t * 4) * 0.25);
        rrect(ctx, -4, 0, 8, 56, 3, '#fde047', INK, 2);
        circle(ctx, 0, 58, 18, '#facc15', INK, 2.6);
        ctx.restore();
      } else {
        softText(ctx, 'THIẾU LẮC', 530, 388, 11, '#94a3b8');
      }

      // 3 Bronze Organ Pipes right (visual segment heights: 4 - 1 - 3, no printed digits!)
      const pipeLevels = [4, 1, 3];
      pipeLevels.forEach((lv, i) => {
        const ph = lv * 24;
        const px = 710 + i * 48;
        rrect(ctx, px, 286 - ph, 32, ph, 6, '#f59e0b', INK, 2.8);
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 2;
        for (let s = 1; s < lv; s++) {
          const sy = 286 - s * 24;
          ctx.beginPath();
          ctx.moveTo(px + 3, sy);
          ctx.lineTo(px + 29, sy);
          ctx.stroke();
        }
      });

      // Slider Cabinet underneath pipes
      rrect(ctx, 704, 322, 146, 132, 12, f.pipesBoxOpen ? '#2b1407' : '#b45309', INK, 3.2);
      if (!f.pipesBoxOpen) {
        softText(ctx, '🎛️ KHÓA ỐNG', 777, 386, 15, '#fde047');
      } else if (!f.gotRod) {
        softText(ctx, '📏 Thanh Lắc', 777, 388, 18, '#fde047');
      }
    },

    /* MÀN 15: Đại Tiệc Pháo Hoa Kho Game 2000 (FINAL!) */
    firework_finale(ctx, f, t) {
      drawSkyAndGround(ctx, '#060c24', '#172554', '#3b0764', '#334155', '#1e293b', 420);
      // Sparkling festival stars
      for (let i = 0; i < 12; i++) {
        circle(ctx, 40 + i * 82, 34 + (i % 3) * 26, 2.2 + Math.sin(t * 5 + i), '#fef08a', false);
      }

      // Grand Archway "KHO GAME 2000" + 4 Clue Flags: 🩴 🍌 🐔 🐷
      rrect(ctx, 210, 44, 540, 46, 14, '#dc2626', '#facc15', 4);
      softText(ctx, '🎆 ĐẠI TIỆC KHO GAME 2000 🎆', 480, 68, 22, '#fef08a');
      const fls = ['🩴', '🍌', '🐔', '🐷'];
      fls.forEach((sym, i) => {
        const fx = 290 + i * 126;
        rrect(ctx, fx - 32, 96, 64, 54, 10, '#facc15', INK, 2.8);
        softText(ctx, sym, fx, 124, 28, INK);
      });

      // Red Firework Safe Box left (4 symbol lock)
      rrect(ctx, 210, 302, 122, 102, 12, f.redBoxOpen ? '#450a0a' : '#dc2626', INK, 3.2);
      if (!f.redBoxOpen) {
        softText(ctx, '🔐 4 CỜ', 271, 352, 18, '#fef08a');
      } else if (!f.gotRedFw) {
        softText(ctx, '🧨📄', 271, 354, 30, '#fff');
      }

      // Festival Drum bottom left (hides mini-monkey)
      ellipse(ctx, 215, 456, 32, 22, '#b91c1c', INK, 2.8);

      // VIP Gold Dép Tông Lào on stage
      if (!f.gotVipDep) {
        drawDepLao(ctx, 384, 440, 0.3, 0.92);
      }

      // Central 3-Tube Firework Launcher!
      rrect(ctx, 412, 348, 166, 54, 10, '#475569', INK, 3.4);
      const tubes = [
        { x: 452, placed: f.placedRed, col: '#ef4444', ico: '🧨' },
        { x: 495, placed: f.placedBlue, col: '#38bdf8', ico: '🎆' },
        { x: 538, placed: f.placedYellow, col: '#facc15', ico: '✨' }
      ];
      tubes.forEach(tb => {
        rrect(ctx, tb.x - 16, 250, 32, 102, 8, tb.placed ? tb.col : '#1e293b', INK, 3);
        if (tb.placed) softText(ctx, tb.ico, tb.x, 240, 22, '#fff');
      });

      // Detonator Box under launcher (Code 2000 + Pin Sấm Sét!)
      rrect(ctx, 452, 410, 146, 72, 12, f.detonatorOpen ? '#15803d' : '#f59e0b', INK, 3.2);
      if (!f.detonatorOpen) {
        softText(ctx, '🔐 MÃ 4 SỐ', 525, 446, 15, '#1b2234');
      } else if (!f.batteryPlaced) {
        softText(ctx, '⚡', 525, 446, 22, '#fef08a');
      } else {
        softText(ctx, '🔥 KHAI HỎA!', 525, 446, 16, '#fef08a');
      }

      // Stage podium right: Sunglasses Chicken & Poop guarding Blue Firework!
      rrect(ctx, 616, 306, 142, 24, 6, '#92400e', INK, 2.8);
      if (!f.duoSlapped) {
        drawSunglassesChicken(ctx, 658, 274, 0.92, t);
        drawPoop(ctx, 722, 286, 0.88, t);
      } else if (!f.gotBlueFw) {
        softText(ctx, '🎆📄', 688, 284, 32, '#38bdf8');
      }

      // Giant Ribbon Gift Box bottom right
      rrect(ctx, 692, 376, 130, 92, 12, '#ec4899', INK, 3.2);
      if (!f.giftCut) {
        ctx.fillStyle = '#fde047';
        ctx.fillRect(748, 376, 18, 92);
        ctx.fillRect(692, 414, 130, 18);
        softText(ctx, '🎀', 757, 374, 28, '#fff');
      } else if (!f.gotYellowFw) {
        softText(ctx, '✨⚡', 757, 424, 30, '#fde047');
      }

      // Yellow Apricot Blossom Tree (Chậu Mai Vàng) far right
      rrect(ctx, 828, 344, 52, 44, 8, '#dc2626', INK, 2.8);
      ctx.strokeStyle = '#78350f'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(854, 344); ctx.lineTo(854, 248); ctx.stroke();
      [[830, 260], [876, 256], [854, 232], [826, 294], [882, 292]].forEach(b => {
        circle(ctx, b[0], b[1], 18, '#facc15', INK, 2.4);
      });
      if (f.treeShook && !f.gotGoldScissors) {
        softText(ctx, '✂️', 854, 326, 28, '#fff');
      }
    }
  };

  /* ---------------------------------------------------------------------
     MAIN STAGE RENDER + FX + HELD CURSOR
     --------------------------------------------------------------------- */
  function resize() {
    const rect = DOM.stageWrap.getBoundingClientRect();
    const cssW = Math.max(240, rect.width);
    const cssH = Math.max(160, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    DOM.canvas.width = Math.round(cssW * dpr);
    DOM.canvas.height = Math.round(cssH * dpr);

    const scale = Math.min(cssW / STAGE_W, cssH / STAGE_H);
    const ox = (cssW - STAGE_W * scale) * 0.5;
    const oy = (cssH - STAGE_H * scale) * 0.5;

    state.layout.cssW = cssW;
    state.layout.cssH = cssH;
    state.layout.scale = scale;
    state.layout.ox = ox;
    state.layout.oy = oy;
    state.layout.dpr = dpr;
  }

  function render() {
    const ctx = mainCtx;
    const L = state.layout;
    const lvl = getCurrentLevel();
    const t = state.animTime;

    ctx.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
    ctx.fillStyle = '#0c162c';
    ctx.fillRect(0, 0, L.cssW, L.cssH);

    // Transform into logical 960×540 stage space
    ctx.save();
    ctx.translate(L.ox, L.oy);
    ctx.scale(L.scale, L.scale);

    // Clip to logical 960×540 stage
    ctx.beginPath();
    ctx.rect(0, 0, STAGE_W, STAGE_H);
    ctx.clip();

    // 1. Draw bespoke scene background & props
    const drawer = SCENE_DRAWERS[lvl.sceneId];
    if (drawer) {
      drawer(ctx, state.flags, t);
    }

    // 2. Hover hitbox highlight ONLY on Tutorial Level 1!
    const showTutorialHitbox = lvl.id === 1;
    if (showTutorialHitbox && state.hoveredHotspotId && state.phase === 'playing') {
      const hs = lvl.hotspots.find(h => h.id === state.hoveredHotspotId);
      if (hs && (!hs.visible || hs.visible(state.flags))) {
        ctx.save();
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
        ctx.lineWidth = 3.5;
        ctx.setLineDash([8, 6]);
        rrect(ctx, hs.x + 2, hs.y + 2, hs.w - 4, hs.h - 4, 14, 'rgba(254, 240, 138, 0.12)', 'rgba(254, 240, 138, 0.85)', 3);
        ctx.restore();
      }
    }

    // 3. Draw 3 sneaky Hidden Mini-Monkeys (hover glow ONLY on Level 1!)
    for (let i = 0; i < lvl.miniMonkeys.length; i++) {
      const m = lvl.miniMonkeys[i];
      if (state.foundMinis[m.id]) continue;
      if (m.visible && !m.visible(state.flags)) continue;
      drawMiniMonkey(ctx, m.x, m.y, t, showTutorialHitbox && state.hoveredMiniId === m.id);
    }

    // 4. Draw Expressive Main Monkey!
    const mp = lvl.monkeyPos;
    drawMonkey(ctx, mp.x, mp.y, mp.scale || 1, getCurrentSkin(), getCurrentHat(), {
      t,
      happy: state.monkeyHappy,
      react: state.monkeyReactTimer > 0,
      lookX: state.pointer.x,
      lookY: state.pointer.y
    });

    // 5. Draw Comic Teardrops
    for (let i = 0; i < state.tears.length; i++) {
      const tr = state.tears[i];
      const alpha = Math.max(0, tr.life / tr.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      circle(ctx, tr.x, tr.y, tr.size, '#38bdf8', INK, 1.8);
      ctx.restore();
    }

    // 6. Smart Hint Golden Pulse Target Ring (ONLY on Tutorial Level 1!)
    if (showTutorialHitbox && state.hintTarget && state.phase === 'playing') {
      const ht = state.hintTarget;
      const pulse = 1 + Math.sin(t * 9) * 0.16;
      ctx.save();
      ctx.translate(ht.x, ht.y);
      ctx.scale(pulse, pulse);
      circle(ctx, 0, 0, 42, 'rgba(254, 240, 138, 0.22)', '#fde047', 4.5);
      circle(ctx, 0, 0, 26, false, '#ef4444', 3);
      ctx.restore();
    }

    // 7. Click ripples
    for (let i = 0; i < state.ripples.length; i++) {
      const r = state.ripples[i];
      const prog = 1 - r.life / r.maxLife;
      ctx.save();
      ctx.globalAlpha = 1 - prog;
      circle(ctx, r.x, r.y, 10 + prog * 30, false, r.color, 3);
      ctx.restore();
    }

    // 8. Confetti & Sparkle Particles
    for (let i = 0; i < state.particles.length; i++) {
      const p = state.particles[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.4));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size * 0.5, -p.size * 0.5, p.size, p.size * 0.72);
      ctx.restore();
    }

    // 9. Comic Starbursts ("CHÁT!!", "BỐP!", "VUI RỒI!!")
    for (let i = 0; i < state.starbursts.length; i++) {
      const b = state.starbursts[i];
      const prog = 1 - b.life / b.maxLife;
      const sc = prog < 0.18 ? (0.5 + prog * 3) : 1.0;
      const alpha = b.life < 0.25 ? b.life / 0.25 : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(b.x, b.y);
      ctx.scale(sc, sc);
      ctx.beginPath();
      const spikes = 12;
      for (let k = 0; k < spikes * 2; k++) {
        const rad = k % 2 === 0 ? 52 : 29;
        const ang = (k * Math.PI) / spikes;
        const sx = Math.cos(ang) * rad;
        const sy = Math.sin(ang) * rad * 0.62;
        if (k === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fillStyle = b.color;
      ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      softText(ctx, b.text, 0, 2, 16, '#dc2626');
      ctx.restore();
    }

    // 10. Floating Held Item following cursor on desktop!
    if (state.selectedItem && state.pointer.inside && state.phase === 'playing' && !isModalOpen()) {
      const it = ITEMS[state.selectedItem];
      if (it) {
        const cx = Math.max(36, Math.min(STAGE_W - 36, state.pointer.x + 22));
        const cy = Math.max(36, Math.min(STAGE_H - 36, state.pointer.y - 22));
        circle(ctx, cx, cy, 24, '#fef08a', INK, 3);
        softText(ctx, it.icon, cx, cy + 2, 24, '#fff');
      }
    }

    ctx.restore();
  }

  /* Preview Monkey in Customizer Modal */
  function renderDressPreview() {
    if (!prevCtx) return;
    prevCtx.clearRect(0, 0, 220, 220);
    drawMonkey(prevCtx, 110, 140, 1.35, getCurrentSkin(), getCurrentHat(), {
      t: state.animTime,
      happy: true,
      react: false,
      lookX: 110,
      lookY: 100
    });
  }

  return {
    resize,
    render,
    renderDressPreview
  };
})();
