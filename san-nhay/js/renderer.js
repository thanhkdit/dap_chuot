'use strict';

/* =========================================================================
   SÀN NHẢY XÓM TRỌ — HIGH-CRAFT 2000s AUDITION 2D CANVAS RENDERER
   - Strictly NO ctx.strokeText (soft drop shadows + fat Coiny typography)
   - 4 rich beat-reactive stages (Rooftop, Disco Club, Electric 220V, Arena)
   - Articulated multi-joint cartoon dancers with 16+ smooth dance routines
   - Glossy Audition Beat Bar, Sweet Spot crystal rings & 3D arrow tray
   ========================================================================= */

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

function drawSoftText(text, x, y, font, fill, align, shadowCol, blur) {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = shadowCol || 'rgba(10, 18, 40, 0.62)';
  ctx.shadowBlur = blur !== undefined ? blur : 6;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawStarShape(c, x, y, outerR, innerR, points, rot) {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (Math.PI * i) / points + (rot || -Math.PI * 0.5);
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
}

/* -------------------------------------------------------------------------
   1. STAGE BACKGROUNDS (4 BEAT-REACTIVE 2000s DANCE VENUES)
   ------------------------------------------------------------------------- */
function drawStageBackground() {
  const theme = (game.song && game.song.stageTheme) ? game.song.stageTheme : 'rooftop';
  const t = game.worldTime;
  const beat = game.songBeat;
  const pulse = game.beatPulse;
  const fever = game.feverActive;

  // Sky / Club Backdrop Gradient
  const sky = ctx.createLinearGradient(0, 0, 0, 290);
  if (theme === 'rooftop') {
    sky.addColorStop(0, fever ? '#2e1065' : '#0b1844');
    sky.addColorStop(0.55, fever ? '#701a75' : '#1d3b80');
    sky.addColorStop(1, fever ? '#db2777' : '#3b6cb7');
  } else if (theme === 'disco') {
    sky.addColorStop(0, '#14052e');
    sky.addColorStop(0.5, fever ? '#581c87' : '#2e1065');
    sky.addColorStop(1, fever ? '#be185d' : '#5b21b6');
  } else if (theme === 'electric') {
    sky.addColorStop(0, '#040b24');
    sky.addColorStop(0.55, '#0b2559');
    sky.addColorStop(1, fever ? '#0e7490' : '#1d4ed8');
  } else {
    // Arena
    sky.addColorStop(0, '#090724');
    sky.addColorStop(0.5, fever ? '#7c2d12' : '#31105c');
    sky.addColorStop(1, fever ? '#ea580c' : '#9d174d');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, 292);

  // Subtle Twinkling Stars / Club Bokeh
  for (let i = 0; i < 26; i++) {
    const sx = ((i * 137.5) % (VIEW_W - 40)) + 20;
    const sy = ((i * 53.7) % 165) + 12;
    const tw = 0.35 + 0.65 * Math.sin(t * 3.1 + i * 1.4);
    ctx.fillStyle = fever
      ? (i % 2 === 0 ? `rgba(255,230,0,${(tw * 0.85).toFixed(2)})` : `rgba(244,114,182,${(tw * 0.85).toFixed(2)})`)
      : `rgba(255,250,220,${(tw * 0.72).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, (i % 3 === 0 ? 2.4 : 1.5), 0, Math.PI * 2);
    ctx.fill();
  }

  // Sweeping Volumetric Stage Spotlights
  drawSpotlights(theme, t, pulse, fever);

  // Venue-specific architecture & landmarks
  if (theme === 'rooftop') {
    drawRooftopScenery(t, pulse, fever);
  } else if (theme === 'disco') {
    drawDiscoScenery(t, beat, pulse, fever);
  } else if (theme === 'electric') {
    drawElectricScenery(t, pulse, fever);
  } else {
    drawArenaScenery(t, beat, pulse, fever);
  }

  // Twin Booming Speaker Towers flanking the stage
  drawSpeakerTower(62, 266, pulse, theme, false);
  drawSpeakerTower(VIEW_W - 62, 266, pulse, theme, true);

  // Cheering Xóm Trọ Crowd along back barrier
  drawCrowd(t, beat, pulse, fever);

  // Perspective Illuminated LED Dance Floor
  drawDanceFloor(theme, beat, pulse, fever);
}

function drawSpotlights(theme, t, pulse, fever) {
  ctx.save();
  const beams = [
    { ox: 120, ang: 0.42 + Math.sin(t * 1.35) * 0.28, col: fever ? 'rgba(255,230,0,0.22)' : 'rgba(56,232,255,0.18)' },
    { ox: 340, ang: 0.14 + Math.cos(t * 1.15) * 0.24, col: fever ? 'rgba(255,61,139,0.22)' : 'rgba(244,114,182,0.17)' },
    { ox: VIEW_W - 340, ang: -0.14 - Math.cos(t * 1.25) * 0.24, col: fever ? 'rgba(74,222,128,0.21)' : 'rgba(253,224,71,0.16)' },
    { ox: VIEW_W - 120, ang: -0.42 - Math.sin(t * 1.45) * 0.28, col: fever ? 'rgba(56,232,255,0.23)' : 'rgba(167,139,250,0.18)' }
  ];
  for (let i = 0; i < beams.length; i++) {
    const b = beams[i];
    ctx.save();
    ctx.translate(b.ox, -10);
    ctx.rotate(b.ang);
    const spread = 66 + pulse * 14;
    const grad = ctx.createLinearGradient(0, 0, 0, 380);
    grad.addColorStop(0, b.col);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(10, 0);
    ctx.lineTo(spread, 380);
    ctx.lineTo(-spread, 380);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawRooftopScenery(t, pulse, fever) {
  // Glowing Crescent Moon
  ctx.save();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(820, 62, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = fever ? '#3b0764' : '#102458';
  ctx.beginPath();
  ctx.arc(831, 55, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Silhouette Vietnamese Tube Houses & Water Tank
  const buildings = [
    { x: 0, w: 72, h: 118, col: '#13244a' },
    { x: 68, w: 58, h: 92, col: '#1a2f5e' },
    { x: 122, w: 66, h: 132, col: '#101f40' },
    { x: 186, w: 52, h: 86, col: '#1e3a6e' },
    { x: 700, w: 64, h: 108, col: '#1a2f5e' },
    { x: 760, w: 74, h: 136, col: '#101f40' },
    { x: 830, w: 60, h: 98, col: '#1e3a6e' },
    { x: 888, w: 74, h: 120, col: '#13244a' }
  ];
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    ctx.fillStyle = b.col;
    ctx.fillRect(b.x, 268 - b.h, b.w, b.h);
    // Warm lit apartment windows
    ctx.fillStyle = '#fde68a';
    for (let wy = 268 - b.h + 14; wy < 245; wy += 24) {
      for (let wx = b.x + 10; wx < b.x + b.w - 16; wx += 18) {
        if ((wx + wy) % 3 !== 0) {
          ctx.fillRect(wx, wy, 9, 12);
        }
      }
    }
  }

  // Iconic Stainless Water Tank on Left Rooftop
  ctx.save();
  ctx.fillStyle = '#94a3b8';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.4;
  ctx.fillRect(140, 124, 34, 16);
  ctx.strokeRect(140, 124, 34, 16);
  ctx.beginPath();
  ctx.moveTo(145, 140); ctx.lineTo(142, 152);
  ctx.moveTo(169, 140); ctx.lineTo(172, 152);
  ctx.stroke();
  ctx.restore();

  // Center Neon Backboard Sign ("XÓM TRỌ CLUB") + Equalizer Bars
  drawBackEqualizer(VIEW_W * 0.5, 242, 340, 96, pulse, ['#38bdf8', '#f472b6', '#ffe600']);
  ctx.save();
  roundRectPath(ctx, VIEW_W * 0.5 - 154, 72, 308, 46, 16);
  ctx.fillStyle = '#121c38';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = pulse > 0.45 ? '#ffe600' : '#ff6b9d';
  ctx.stroke();
  drawSoftText('★ XÓM TRỌ CLUB ★', VIEW_W * 0.5, 95, "700 22px 'Coiny', 'Baloo 2', sans-serif",
    pulse > 0.45 ? '#fff9c4' : '#ff99cc', 'center', 'rgba(255,61,139,0.75)', 10);
  ctx.restore();

  // Hanging Glowing Fairy Lights cleanly arched ABOVE the neon sign
  ctx.save();
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, 18);
  ctx.quadraticCurveTo(VIEW_W * 0.5, 62, VIEW_W, 18);
  ctx.stroke();

  const bulbCols = ['#ffe600', '#ff5e78', '#38e8ff', '#4ade80', '#fb923c'];
  for (let i = 1; i <= 15; i++) {
    const u = i / 16;
    const bx = u * VIEW_W;
    const by = (1 - u) * (1 - u) * 18 + 2 * (1 - u) * u * 62 + u * u * 18;
    const col = bulbCols[(i + Math.floor(game.songBeat)) % bulbCols.length];
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(bx, by + 4, 5 + pulse * 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#1b2234';
    ctx.stroke();
  }
  ctx.restore();
}

function drawDiscoScenery(t, beat, pulse, fever) {
  // Giant Glowing Back Equalizer Wall
  drawBackEqualizer(VIEW_W * 0.5, 256, 540, 128, pulse, ['#ff3d8b', '#ffe600', '#38e8ff', '#a855f7']);

  // Neon Archway Frame
  ctx.save();
  ctx.strokeStyle = fever ? '#ffe600' : '#ff3d8b';
  ctx.lineWidth = 6 + pulse * 3;
  ctx.beginPath();
  ctx.arc(VIEW_W * 0.5, 252, 232, Math.PI, 0);
  ctx.stroke();
  ctx.strokeStyle = '#38e8ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(VIEW_W * 0.5, 252, 214, Math.PI, 0);
  ctx.stroke();
  ctx.restore();

  // Rotating 3D Mirror Disco Ball Hanging from Top Center
  const bx = VIEW_W * 0.5;
  const by = 58;
  const r = 34 + pulse * 2.5;
  ctx.save();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(bx, 0);
  ctx.lineTo(bx, by - r);
  ctx.stroke();

  const ballGrad = ctx.createRadialGradient(bx - 10, by - 10, 4, bx, by, r);
  ballGrad.addColorStop(0, '#ffffff');
  ballGrad.addColorStop(0.5, '#cbd5e1');
  ballGrad.addColorStop(1, '#475569');
  ctx.fillStyle = ballGrad;
  ctx.beginPath();
  ctx.arc(bx, by, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = '#1b2234';
  ctx.stroke();

  // Faceted Mirror Grid Tiles
  ctx.save();
  ctx.beginPath();
  ctx.arc(bx, by, r - 1.5, 0, Math.PI * 2);
  ctx.clip();
  const spinOff = (t * 28) % 12;
  for (let row = -3; row <= 3; row++) {
    for (let col = -4; col <= 4; col++) {
      const fx = bx + col * 11 + spinOff - 6;
      const fy = by + row * 10;
      const bright = ((Math.floor(col + row + beat * 2)) % 3 === 0);
      ctx.fillStyle = bright ? 'rgba(255,255,255,0.75)' : 'rgba(56,189,248,0.22)';
      ctx.fillRect(fx, fy, 8, 7);
    }
  }
  ctx.restore();

  // Glittering Starburst Sparkles Around Disco Ball
  for (let i = 0; i < 6; i++) {
    const ang = t * 0.9 + (i * Math.PI) / 3;
    const dist = r + 14 + Math.sin(t * 5 + i) * 7;
    const sx = bx + Math.cos(ang) * dist;
    const sy = by + Math.sin(ang) * (dist * 0.65);
    ctx.fillStyle = i % 2 === 0 ? '#ffe600' : '#38e8ff';
    drawStarShape(ctx, sx, sy, 5 + pulse * 3, 2, 4, t * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawElectricScenery(t, pulse, fever) {
  drawBackEqualizer(VIEW_W * 0.5, 252, 420, 110, pulse, ['#38e8ff', '#ffe600', '#3b82f6']);

  // Twin High-Voltage Concrete Utility Poles (Flappy-Boy Throwback!)
  const poles = [228, VIEW_W - 228];
  ctx.save();
  for (let i = 0; i < poles.length; i++) {
    const px = poles[i];
    ctx.fillStyle = '#64748b';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 3;
    ctx.fillRect(px - 14, 24, 28, 242);
    ctx.strokeRect(px - 14, 24, 28, 242);
    // Crossbars
    ctx.fillStyle = '#475569';
    ctx.fillRect(px - 44, 62, 88, 12);
    ctx.strokeRect(px - 44, 62, 88, 12);
    ctx.fillRect(px - 36, 108, 72, 10);
    ctx.strokeRect(px - 36, 108, 72, 10);
    // Yellow Caution Triangle
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(px, 148);
    ctx.lineTo(px + 15, 174);
    ctx.lineTo(px - 15, 174);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Crackling Electric Arcs Between Poles on Beat/Snare!
  if (pulse > 0.25 || game.snarePulse > 0.2 || fever) {
    const bolts = fever ? 2 : 1;
    for (let b = 0; b < bolts; b++) {
      const yBase = b === 0 ? 68 : 113;
      ctx.strokeStyle = b === 0 ? '#38e8ff' : '#ffe600';
      ctx.lineWidth = 3.5 + pulse * 2.5;
      ctx.beginPath();
      ctx.moveTo(272, yBase);
      const segs = 10;
      for (let s = 1; s < segs; s++) {
        const bx = 272 + ((VIEW_W - 544) * s) / segs;
        const jitter = Math.sin(t * 48 + s * 2.7 + b * 5) * (14 + pulse * 12);
        ctx.lineTo(bx, yBase + jitter);
      }
      ctx.lineTo(VIEW_W - 272, yBase);
      ctx.stroke();
    }
  }

  // Retro Vietnamese Neon Alley Signs
  roundRectPath(ctx, VIEW_W * 0.5 - 118, 134, 236, 40, 12);
  ctx.fillStyle = '#09152b';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#38e8ff';
  ctx.stroke();
  drawSoftText('⚡ CAO THẾ 220V ⚡', VIEW_W * 0.5, 154, "700 20px 'Coiny', 'Baloo 2', sans-serif", '#fff04d', 'center');
  ctx.restore();
}

function drawArenaScenery(t, beat, pulse, fever) {
  // Giant Curved Festival LED Jumbotron
  ctx.save();
  roundRectPath(ctx, VIEW_W * 0.5 - 230, 32, 460, 146, 20);
  const jGrad = ctx.createLinearGradient(0, 32, 0, 178);
  jGrad.addColorStop(0, fever ? '#701a75' : '#1e1b4b');
  jGrad.addColorStop(1, fever ? '#be123c' : '#312e81');
  ctx.fillStyle = jGrad;
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = fever ? '#ffe600' : '#f59e0b';
  ctx.stroke();

  // Animated Equalizer Inside Jumbotron
  drawBackEqualizer(VIEW_W * 0.5, 166, 420, 74, pulse, ['#ffe600', '#ff3d8b', '#38e8ff']);

  // Live Jumbotron Message
  const jumboTxt = fever
    ? '🔥 SIÊU QUẨY x2!! 🔥'
    : (game.combo >= 5 ? ('COMBO x' + game.combo + '!!') : '★ ĐẠI NHẠC HỘI XÓM TRỌ ★');
  drawSoftText(
    jumboTxt,
    VIEW_W * 0.5,
    82,
    "700 24px 'Coiny', 'Baloo 2', sans-serif",
    pulse > 0.5 ? '#ffffff' : '#ffe600',
    'center',
    'rgba(255,61,139,0.75)',
    10
  );

  // Pyrotechnic Stage Flame Jets on Beats!
  if (pulse > 0.28 || fever) {
    const flameXs = [215, 315, VIEW_W - 315, VIEW_W - 215];
    const fh = (fever ? 74 : 44) * (0.45 + pulse * 0.75);
    for (let i = 0; i < flameXs.length; i++) {
      const fx = flameXs[i];
      const fg = ctx.createLinearGradient(fx, 256, fx, 256 - fh);
      fg.addColorStop(0, '#ef4444');
      fg.addColorStop(0.55, '#f97316');
      fg.addColorStop(1, '#fef08a');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(fx - 13, 258);
      ctx.quadraticCurveTo(fx - 4, 258 - fh * 0.6, fx, 258 - fh);
      ctx.quadraticCurveTo(fx + 4, 258 - fh * 0.6, fx + 13, 258);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBackEqualizer(cx, bottomY, totalW, maxH, pulse, palette) {
  const bars = 18;
  const gap = 4;
  const bw = (totalW - (bars - 1) * gap) / bars;
  const left = cx - totalW * 0.5;
  ctx.save();
  for (let i = 0; i < bars; i++) {
    const distCenter = Math.abs((i + 0.5) / bars - 0.5) * 2;
    const wave = 0.35 + 0.65 * Math.abs(Math.sin(game.worldTime * 6.5 + i * 0.75));
    const h = Math.max(10, maxH * wave * (1 - distCenter * 0.38) * (0.62 + pulse * 0.52));
    ctx.fillStyle = palette[i % palette.length];
    ctx.globalAlpha = 0.58;
    roundRectPath(ctx, left + i * (bw + gap), bottomY - h, bw, h, 4);
    ctx.fill();
  }
  ctx.restore();
}

function drawSpeakerTower(cx, bottomY, pulse, theme, flip) {
  ctx.save();
  ctx.translate(cx, bottomY);
  const w = 78;
  const h = 148;
  const bounce = 1 + pulse * 0.045;
  ctx.scale(bounce, bounce);

  // Speaker Cabinet
  roundRectPath(ctx, -w * 0.5, -h, w, h, 14);
  ctx.fillStyle = '#1e293b';
  ctx.fill();
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = '#1b2234';
  ctx.stroke();

  // Neon Trim
  roundRectPath(ctx, -w * 0.5 + 6, -h + 6, w - 12, h - 12, 9);
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = theme === 'electric' ? '#38e8ff' : (game.feverActive ? '#ffe600' : '#f472b6');
  ctx.stroke();

  // Top & Bottom Woofer Cones (Thumping on Beat!)
  const woofers = [
    { y: -h + 40, r: 21 },
    { y: -44, r: 27 }
  ];
  for (let i = 0; i < woofers.length; i++) {
    const wf = woofers[i];
    const r = wf.r + pulse * 3.8;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, wf.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#64748b';
    ctx.stroke();

    // Inner Cone & Center Cap
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(0, wf.y, r * 0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pulse > 0.45 ? '#fde047' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, wf.y, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sound Wave Rings pulsing inward toward dancers
  if (pulse > 0.35) {
    const dir = flip ? -1 : 1;
    ctx.strokeStyle = `rgba(253,224,71,${(pulse * 0.7).toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(dir * 26, -68, 22 + (1 - pulse) * 26, dir > 0 ? -0.65 : Math.PI - 0.65, dir > 0 ? 0.65 : Math.PI + 0.65);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCrowd(t, beat, pulse, fever) {
  ctx.save();
  // Stage railing behind dancers
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 260, VIEW_W, 12);

  const bobBase = Math.abs(Math.sin(beat * Math.PI));
  for (let i = 0; i < game.crowd.length; i++) {
    const c = game.crowd[i];
    const hop = Math.abs(Math.sin(beat * Math.PI + c.phase)) * (fever ? 14 : 8) + pulse * 4;
    const cx = c.x;
    const cy = c.y - hop;
    const sc = c.size;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);

    if (c.isDog) {
      // Cute Cậu Vàng cheering in the crowd!
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#1b2234';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, -14, 13, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Pointy ears
      ctx.beginPath();
      ctx.moveTo(-11, -22); ctx.lineTo(-15, -34); ctx.lineTo(-3, -25); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(11, -22); ctx.lineTo(15, -34); ctx.lineTo(3, -25); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Happy eyes & tongue
      ctx.fillStyle = '#1b2234';
      ctx.beginPath(); ctx.arc(-4.5, -15, 2.2, 0, Math.PI * 2); ctx.arc(4.5, -15, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fb7185';
      ctx.beginPath(); ctx.ellipse(0, -8, 3, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      // Cheering Xóm Trọ Fan
      ctx.fillStyle = c.color;
      ctx.strokeStyle = '#1b2234';
      ctx.lineWidth = 2.4;
      roundRectPath(ctx, -13, -6, 26, 24, 9);
      ctx.fill(); ctx.stroke();

      // Head
      ctx.fillStyle = '#ffdbac';
      ctx.beginPath();
      ctx.arc(0, -18, 11.5, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Hair cap / Auntie bun
      ctx.fillStyle = c.isAuntie ? '#475569' : '#1e293b';
      ctx.beginPath();
      ctx.arc(0, -21, 11, Math.PI, 0);
      ctx.fill();
      if (c.isAuntie) {
        ctx.beginPath();
        ctx.arc(0, -33, 5.5, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      }

      // Waving Glowstick!
      if (c.hasStick || fever) {
        const wave = Math.sin(t * 9 + c.phase) * 0.55;
        ctx.save();
        ctx.translate(12, -8);
        ctx.rotate(-0.4 + wave);
        ctx.strokeStyle = c.glowColor;
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -22 - bobBase * 4);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawDanceFloor(theme, beat, pulse, fever) {
  const floorTop = 266;
  const floorH = VIEW_H - floorTop;

  // Base Floor Gradient
  const fGrad = ctx.createLinearGradient(0, floorTop, 0, VIEW_H);
  if (fever) {
    fGrad.addColorStop(0, '#3b0764');
    fGrad.addColorStop(0.55, '#1e1b4b');
    fGrad.addColorStop(1, '#090d22');
  } else if (theme === 'electric') {
    fGrad.addColorStop(0, '#0a254d');
    fGrad.addColorStop(0.6, '#07142e');
    fGrad.addColorStop(1, '#030817');
  } else {
    fGrad.addColorStop(0, '#22154d');
    fGrad.addColorStop(0.55, '#121936');
    fGrad.addColorStop(1, '#070b1a');
  }
  ctx.fillStyle = fGrad;
  ctx.fillRect(0, floorTop, VIEW_W, floorH);

  // Perspective Glowing LED Checkerboard Tiles!
  const rows = 6;
  const cols = 10;
  const beatStep = Math.floor(beat);

  const pal = fever
    ? ['#ff3d8b', '#ffe600', '#38e8ff', '#4ade80']
    : (theme === 'electric'
        ? ['#0284c7', '#38e8ff', '#2563eb', '#fde047']
        : ['#ec4899', '#8b5cf6', '#0ea5e9', '#f59e0b']);

  for (let r = 0; r < rows; r++) {
    const t0 = Math.pow(r / rows, 1.35);
    const t1 = Math.pow((r + 1) / rows, 1.35);
    const y0 = floorTop + t0 * (floorH - 80);
    const y1 = floorTop + t1 * (floorH - 80);
    const spread0 = 0.64 + t0 * 0.56;
    const spread1 = 0.64 + t1 * 0.56;

    for (let c = 0; c < cols; c++) {
      const f0 = c / cols - 0.5;
      const f1 = (c + 1) / cols - 0.5;
      const x00 = VIEW_W * 0.5 + f0 * VIEW_W * spread0;
      const x10 = VIEW_W * 0.5 + f1 * VIEW_W * spread0;
      const x11 = VIEW_W * 0.5 + f1 * VIEW_W * spread1;
      const x01 = VIEW_W * 0.5 + f0 * VIEW_W * spread1;

      const lit = ((r + c + beatStep) % 2 === 0);
      const col = pal[(c + r + beatStep) % pal.length];
      ctx.beginPath();
      ctx.moveTo(x00, y0);
      ctx.lineTo(x10, y0);
      ctx.lineTo(x11, y1);
      ctx.lineTo(x01, y1);
      ctx.closePath();

      ctx.fillStyle = col;
      ctx.globalAlpha = lit ? (0.14 + pulse * 0.16 + (fever ? 0.08 : 0)) : 0.05;
      ctx.fill();
      ctx.globalAlpha = 0.24;
      ctx.strokeStyle = '#93c5fd';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  // Stage Front Neon Edge Bar
  ctx.fillStyle = fever ? '#ffe600' : '#38e8ff';
  ctx.fillRect(0, floorTop - 2, VIEW_W, 4);
}

/* -------------------------------------------------------------------------
   2. ARTICULATED MULTI-JOINT CARTOON DANCER RIG & 16+ DANCE CHOREOGRAPHIES
   ------------------------------------------------------------------------- */
function computeDancerPose(dancer) {
  const beat = game.songBeat;
  const bp = beat % 1;
  const bounce = Math.sin(bp * Math.PI); // 0 -> 1 -> 0 each beat
  const sway = Math.sin(beat * Math.PI); // -1 .. +1 every 2 beats
  const fastSway = Math.sin(beat * Math.PI * 2);
  const p = Math.min(1, dancer.moveTimer / Math.max(0.25, dancer.moveDur));

  // Default relaxed groove pose (relative to feet origin at 0,0)
  const pose = {
    offX: 0,
    offY: 0,
    bodyRot: 0,
    scaleX: 1,
    scaleY: 1,
    hipY: -44 + bounce * 6,
    torsoLean: sway * 0.08,
    headTilt: -sway * 0.1,
    headBob: bounce * 3,
    // Arm angles from shoulders (0 = down, + = outward right, - = outward left)
    lUpper: -0.45 - bounce * 0.22,
    lLower: -0.55 + sway * 0.3,
    rUpper: 0.45 + bounce * 0.22,
    rLower: 0.55 + sway * 0.3,
    // Foot targets relative to origin
    lFootX: -14,
    lFootY: 0,
    rFootX: 14,
    rFootY: 0,
    xRay: false,
    wings: false,
    dizzy: false
  };

  const mv = dancer.move;

  if (mv === 'grooveStep') {
    pose.offX = sway * 24;
    pose.hipY = -44 + Math.abs(sway) * 7;
    pose.torsoLean = sway * 0.16;
    pose.lUpper = -1.1 + sway * 0.5;
    pose.lLower = -0.7;
    pose.rUpper = 1.1 + sway * 0.5;
    pose.rLower = 0.7;
    pose.lFootX = -18 + Math.max(0, -sway) * 10;
    pose.lFootY = Math.max(0, -sway) * -10;
    pose.rFootX = 18 - Math.max(0, sway) * 10;
    pose.rFootY = Math.max(0, sway) * -10;
  } else if (mv === 'discoPoint') {
    const side = sway >= 0 ? 1 : -1;
    pose.offX = side * 14;
    pose.torsoLean = side * 0.22;
    pose.hipY = -44 + bounce * 8;
    if (side > 0) {
      pose.rUpper = 2.45;
      pose.rLower = 0.2;
      pose.lUpper = -0.7;
      pose.lLower = 1.1;
    } else {
      pose.lUpper = -2.45;
      pose.lLower = -0.2;
      pose.rUpper = 0.7;
      pose.rLower = -1.1;
    }
    pose.lFootX = -20;
    pose.rFootX = 20;
  } else if (mv === 'shoulderPop') {
    pose.torsoLean = fastSway * 0.15;
    pose.headTilt = -fastSway * 0.2;
    pose.hipY = -40 + bounce * 9;
    pose.lUpper = -1.45 - fastSway * 0.5;
    pose.lLower = 1.25;
    pose.rUpper = 1.45 - fastSway * 0.5;
    pose.rLower = -1.25;
    pose.lFootX = -19;
    pose.rFootX = 19;
  } else if (mv === 'sideSlide') {
    pose.offX = Math.sin(p * Math.PI * 2) * 38;
    pose.torsoLean = Math.cos(p * Math.PI * 2) * 0.22;
    pose.lUpper = -1.75;
    pose.lLower = -0.25;
    pose.rUpper = 1.75;
    pose.rLower = 0.25;
    pose.lFootX = -22;
    pose.rFootX = 14;
  } else if (mv === 'moonwalk') {
    pose.offX = Math.sin(p * Math.PI * 2) * 34;
    pose.torsoLean = -0.24;
    pose.headTilt = 0.18;
    pose.hipY = -45 + bounce * 4;
    pose.lUpper = -0.9;
    pose.lLower = 1.3;
    pose.rUpper = 1.6;
    pose.rLower = 0.35;
    pose.lFootX = -16 + fastSway * 16;
    pose.lFootY = Math.max(0, fastSway) * -8;
    pose.rFootX = 16 - fastSway * 16;
    pose.rFootY = Math.max(0, -fastSway) * -8;
  } else if (mv === 'waveArms') {
    const w1 = Math.sin(game.worldTime * 11);
    const w2 = Math.sin(game.worldTime * 11 - 1.0);
    const w3 = Math.sin(game.worldTime * 11 - 2.0);
    pose.torsoLean = w2 * 0.14;
    pose.lUpper = -1.6 + w1 * 0.65;
    pose.lLower = -0.3 + w2 * 0.85;
    pose.rUpper = 1.6 + w2 * 0.65;
    pose.rLower = 0.3 + w3 * 0.85;
    pose.lFootX = -18;
    pose.rFootX = 18;
  } else if (mv === 'crissCross') {
    const hop = Math.abs(Math.sin(beat * Math.PI * 2));
    pose.offY = -hop * 26;
    const cross = sway > 0;
    pose.lFootX = cross ? 10 : -22;
    pose.rFootX = cross ? -10 : 22;
    pose.lUpper = cross ? 0.55 : -2.1;
    pose.rUpper = cross ? -0.55 : 2.1;
    pose.lLower = cross ? 0.8 : -0.3;
    pose.rLower = cross ? -0.8 : 0.3;
  } else if (mv === 'spin360') {
    const spin = Math.cos(p * Math.PI * 4);
    pose.scaleX = (spin >= 0 ? 1 : -1) * Math.max(0.22, Math.abs(spin));
    pose.offY = -Math.sin(p * Math.PI) * 24;
    pose.lUpper = -2.2;
    pose.rUpper = 2.2;
    pose.lLower = -0.2;
    pose.rLower = 0.2;
    pose.lFootX = -8;
    pose.rFootX = 16;
    pose.rFootY = -14;
  } else if (mv === 'freezeKick') {
    pose.torsoLean = -0.52;
    pose.hipY = -36;
    pose.lUpper = -0.25;
    pose.lLower = 0.1;
    pose.rUpper = 2.55;
    pose.rLower = 0.2;
    pose.lFootX = -16;
    pose.rFootX = 36;
    pose.rFootY = -28 - bounce * 8;
  } else if (mv === 'shuffleFast') {
    const sf = Math.sin(beat * Math.PI * 4);
    pose.offX = sway * 26;
    pose.offY = -Math.abs(sf) * 14;
    pose.torsoLean = sf * 0.16;
    pose.lFootX = -16 + sf * 18;
    pose.lFootY = Math.max(0, sf) * -14;
    pose.rFootX = 16 - sf * 18;
    pose.rFootY = Math.max(0, -sf) * -14;
    pose.lUpper = -1.3 - sf * 0.6;
    pose.rUpper = 1.3 - sf * 0.6;
    pose.lLower = 0.9;
    pose.rLower = -0.9;
  } else if (mv === 'windmill') {
    const ang = game.worldTime * 12;
    pose.hipY = -36 + bounce * 6;
    pose.torsoLean = Math.sin(ang) * 0.25;
    pose.lUpper = -1.5 + Math.cos(ang) * 1.4;
    pose.rUpper = 1.5 - Math.cos(ang) * 1.4;
    pose.lLower = Math.sin(ang) * 0.6;
    pose.rLower = -Math.sin(ang) * 0.6;
    pose.lFootX = -24;
    pose.rFootX = 24;
  } else if (mv === 'splitBounce') {
    const air = Math.sin(Math.min(1, p * 1.4) * Math.PI);
    pose.offY = -air * 44;
    pose.hipY = -42 + (1 - air) * 10;
    pose.lFootX = -16 - air * 22;
    pose.lFootY = -air * 16;
    pose.rFootX = 16 + air * 22;
    pose.rFootY = -air * 16;
    pose.lUpper = -2.45;
    pose.rUpper = 2.45;
  } else if (mv === 'backflip') {
    // Epic Finish Move #1: Full Aerial Somersault!
    const air = Math.sin(Math.min(1, p * 1.25) * Math.PI);
    pose.offY = -air * 92;
    pose.bodyRot = -Math.min(1, p * 1.25) * Math.PI * 2;
    pose.lUpper = -2.4;
    pose.rUpper = 2.4;
    pose.lFootX = -12;
    pose.lFootY = -12 * air;
    pose.rFootX = 12;
    pose.rFootY = -12 * air;
    pose.wings = air > 0.25;
  } else if (mv === 'headspin') {
    // Epic Finish Move #2: Breakdance Upside-Down Headspin!
    const active = p < 0.82;
    if (active) {
      pose.bodyRot = Math.PI;
      pose.offY = -62;
      const spin = Math.cos(game.worldTime * 18);
      pose.scaleX = (spin >= 0 ? 1 : -1) * Math.max(0.28, Math.abs(spin));
      pose.lUpper = -2.1;
      pose.rUpper = 2.1;
      pose.lFootX = -28;
      pose.lFootY = -10;
      pose.rFootX = 26;
      pose.rFootY = -22;
    } else {
      pose.offY = -Math.sin((p - 0.82) / 0.18 * Math.PI) * 28;
      pose.lUpper = -2.5;
      pose.rUpper = 2.5;
    }
  } else if (mv === 'starLevitate') {
    // Epic Finish Move #3: Golden Winged Star Levitation!
    const hover = Math.sin(Math.min(1, p * 1.15) * Math.PI);
    pose.offY = -hover * 56 - Math.sin(game.worldTime * 10) * 5;
    pose.lUpper = -2.55;
    pose.rUpper = 2.55;
    pose.lLower = -0.15;
    pose.rLower = 0.15;
    pose.lFootX = -20;
    pose.rFootX = 20;
    pose.wings = true;
  } else if (mv === 'slipFall') {
    // Comic Miss #1: Flat on Butt + Dizzy Stars!
    const fall = Math.min(1, p * 3.5);
    const recover = p > 0.72 ? (p - 0.72) / 0.28 : 0;
    const amt = fall * (1 - recover);
    pose.hipY = -44 + amt * 34;
    pose.torsoLean = -amt * 0.75;
    pose.lUpper = -1.9 * amt - 0.4;
    pose.rUpper = 1.9 * amt + 0.4;
    pose.lFootX = -16 - amt * 12;
    pose.lFootY = -amt * 16;
    pose.rFootX = 16 + amt * 18;
    pose.rFootY = -amt * 20;
    pose.dizzy = amt > 0.4;
  } else if (mv === 'electricZap') {
    // Comic Miss #2: Flappy-Boy X-Ray Electric Shock!
    const shock = p < 0.72;
    pose.offX = shock ? (Math.sin(game.worldTime * 85) * 6) : 0;
    pose.hipY = -46;
    pose.lUpper = -2.2 + Math.sin(game.worldTime * 55) * 0.35;
    pose.rUpper = 2.2 - Math.sin(game.worldTime * 55) * 0.35;
    pose.lFootX = -18;
    pose.rFootX = 18;
    pose.xRay = shock && (Math.floor(game.worldTime * 22) % 2 === 0);
    pose.dizzy = !shock;
  } else if (mv === 'dropSlipper') {
    // Comic Miss #3: Hops shocked on one foot as Yellow Dép Tông Lào flies!
    pose.offY = -Math.abs(Math.sin(game.worldTime * 14)) * 16;
    pose.torsoLean = -0.25;
    pose.lUpper = -2.3;
    pose.rUpper = 1.2;
    pose.lFootX = -10;
    pose.rFootX = 24;
    pose.rFootY = -22;
    pose.dizzy = true;
  }

  return pose;
}

function drawLimb(x1, y1, x2, y2, thickness, fillCol, outlineCol) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = outlineCol || '#1b2234';
  ctx.lineWidth = thickness + 5.2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.strokeStyle = fillCol;
  ctx.lineWidth = thickness;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function drawYellowSlipper(x, y, rot, sc) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot || 0);
  ctx.scale(sc || 1, sc || 1);
  // Iconic Yellow Dép Tông Lào!
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 7.5, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-6, -5); ctx.quadraticCurveTo(3, 0, 8, 0);
  ctx.moveTo(-6, 5); ctx.quadraticCurveTo(3, 0, 8, 0);
  ctx.stroke();
  ctx.restore();
}

function drawDancer(dancer) {
  const ch = dancer.charDef;
  const pose = computeDancerPose(dancer);
  const pulse = game.beatPulse;
  const fever = game.feverActive && dancer.isPlayer;

  const baseX = dancer.baseX + pose.offX;
  const baseY = dancer.baseY;

  ctx.save();

  // Floor Spotlight Disc & Shadow beneath dancer
  const shadowScale = Math.max(0.45, 1 + pose.offY / 140);
  ctx.save();
  ctx.translate(baseX, baseY + 6);
  const discGrad = ctx.createRadialGradient(0, 0, 6, 0, 0, (dancer.isPlayer ? 62 : 46) * shadowScale);
  discGrad.addColorStop(0, fever ? 'rgba(255,230,0,0.62)' : (dancer.isPlayer ? 'rgba(56,232,255,0.45)' : 'rgba(244,114,182,0.28)'));
  discGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = discGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, (dancer.isPlayer ? 64 : 46) * shadowScale, 16 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(5, 10, 24, 0.48)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 32 * dancer.scale * shadowScale, 9 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Pulsing Aura Ring on Perfect / Fever / Finish
  if (dancer.auraAlpha > 0.05 || fever) {
    ctx.save();
    ctx.translate(baseX, baseY + 6);
    const ringR = (38 + pulse * 14) * dancer.scale;
    ctx.strokeStyle = fever ? '#ffe600' : ch.glow;
    ctx.globalAlpha = Math.min(0.85, Math.max(dancer.auraAlpha, fever ? 0.65 : 0));
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, ringR, ringR * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Transform into dancer local space
  ctx.translate(baseX, baseY + pose.offY);
  ctx.scale(dancer.scale * pose.scaleX, dancer.scale * pose.scaleY);

  // Rotate around torso center for Backflip / Headspin
  const pivotY = -58;
  ctx.translate(0, pivotY);
  ctx.rotate(pose.bodyRot);
  ctx.translate(0, -pivotY);

  // Golden Wings for Star Levitate / Backflip Finish Move!
  if (pose.wings || fever) {
    ctx.save();
    ctx.translate(0, pose.hipY - 20);
    const flap = Math.sin(game.worldTime * 14) * 0.16;
    for (let side = -1; side <= 1; side += 2) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.rotate(flap);
      ctx.fillStyle = fever ? 'rgba(255,230,0,0.72)' : 'rgba(254,240,138,0.85)';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.quadraticCurveTo(44, -34, 54, -8);
      ctx.quadraticCurveTo(46, 8, 34, 6);
      ctx.quadraticCurveTo(40, 18, 12, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // Core joint geometry
  const hipX = 0;
  const hipY = pose.hipY;
  const torsoLen = 34;
  const shX = hipX + Math.sin(pose.torsoLean) * torsoLen;
  const shY = hipY - Math.cos(pose.torsoLean) * torsoLen;

  const skinCol = pose.xRay ? '#0b1936' : ch.skin;
  const shirtCol = pose.xRay ? '#0b1936' : ch.shirt;
  const pantsCol = pose.xRay ? '#0b1936' : ch.pants;
  const outlineCol = pose.xRay ? '#38e8ff' : '#1b2234';

  // --- LEGS (2-segment with bent knee) ---
  const lHipX = hipX - 8;
  const rHipX = hipX + 8;
  const lKneeX = (lHipX + pose.lFootX) * 0.5 - 4;
  const lKneeY = (hipY + pose.lFootY) * 0.5 + 3;
  const rKneeX = (rHipX + pose.rFootX) * 0.5 + 4;
  const rKneeY = (hipY + pose.rFootY) * 0.5 + 3;

  drawLimb(lHipX, hipY, lKneeX, lKneeY, 10, pantsCol, outlineCol);
  drawLimb(lKneeX, lKneeY, pose.lFootX, pose.lFootY - 5, 9, pantsCol, outlineCol);
  drawLimb(rHipX, hipY, rKneeX, rKneeY, 10, pantsCol, outlineCol);
  drawLimb(rKneeX, rKneeY, pose.rFootX, pose.rFootY - 5, 9, pantsCol, outlineCol);

  // Shoes (or Yellow Dép Tông Lào for Gà DJ!)
  drawDancerShoe(pose.lFootX, pose.lFootY - 3, ch.shoes, outlineCol, ch.id === 'ga');
  if (!(dancer.move === 'dropSlipper' && dancer.slipperFlying)) {
    drawDancerShoe(pose.rFootX, pose.rFootY - 3, ch.shoes, outlineCol, ch.id === 'ga');
  }

  // --- BACK ARM (Left) ---
  const lShX = shX - 13;
  const lShY = shY + 4;
  const lElX = lShX + Math.sin(pose.lUpper) * 19;
  const lElY = lShY + Math.cos(pose.lUpper) * 19;
  const lHaX = lElX + Math.sin(pose.lUpper + pose.lLower) * 18;
  const lHaY = lElY + Math.cos(pose.lUpper + pose.lLower) * 18;
  drawLimb(lShX, lShY, lElX, lElY, 9, shirtCol, outlineCol);
  drawLimb(lElX, lElY, lHaX, lHaY, 7.5, skinCol, outlineCol);
  ctx.fillStyle = skinCol;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(lHaX, lHaY, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // --- TORSO / OUTFIT ---
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(pose.torsoLean);
  // Shorts / Skirt waist
  ctx.fillStyle = pantsCol;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 2.8;
  if (ch.id === 'na') {
    // Pleated Hip-Hop Skirt
    ctx.beginPath();
    ctx.moveTo(-13, -4);
    ctx.lineTo(13, -4);
    ctx.lineTo(20, 12);
    ctx.lineTo(-20, 12);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else {
    roundRectPath(ctx, -14, -5, 28, 14, 6);
    ctx.fill(); ctx.stroke();
  }
  // Shirt / Hoodie body
  roundRectPath(ctx, -15, -36, 30, 34, 10);
  ctx.fillStyle = shirtCol;
  ctx.fill();
  ctx.stroke();

  if (pose.xRay) {
    // Classic Flappy-Boy X-Ray Skeleton Ribs!
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -32); ctx.lineTo(0, -6);
    ctx.moveTo(-9, -26); ctx.lineTo(9, -26);
    ctx.moveTo(-8, -19); ctx.lineTo(8, -19);
    ctx.moveTo(-6, -12); ctx.lineTo(6, -12);
    ctx.stroke();
  } else {
    // Outfit Stripe / Gold Chain Accent
    if (ch.id === 'ga') {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, -30, 10, 0.2, Math.PI - 0.2);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(0, -19, 3.6, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = ch.shirtAccent;
      ctx.fillRect(-13.5, -22, 27, 7);
      // Glossy highlight strip
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      roundRectPath(ctx, -11, -33, 22, 7, 3);
      ctx.fill();
    }
  }
  ctx.restore();

  // --- FRONT ARM (Right) ---
  const rShX = shX + 13;
  const rShY = shY + 4;
  const rElX = rShX + Math.sin(pose.rUpper) * 19;
  const rElY = rShY + Math.cos(pose.rUpper) * 19;
  const rHaX = rElX + Math.sin(pose.rUpper + pose.rLower) * 18;
  const rHaY = rElY + Math.cos(pose.rUpper + pose.rLower) * 18;
  drawLimb(rShX, rShY, rElX, rElY, 9, shirtCol, outlineCol);
  drawLimb(rElX, rElY, rHaX, rHaY, 7.5, skinCol, outlineCol);
  ctx.fillStyle = skinCol;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(rHaX, rHaY, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // --- HEAD & EXPRESSIVE FACE ---
  const headX = shX + Math.sin(pose.torsoLean) * 16;
  const headY = shY - Math.cos(pose.torsoLean) * 16 - 4 + pose.headBob;
  drawDancerHead(headX, headY, pose.torsoLean + pose.headTilt, dancer, pose);

  // Dizzy orbiting stars on Miss!
  if (pose.dizzy) {
    for (let s = 0; s < 3; s++) {
      const a = game.worldTime * 6 + (s * Math.PI * 2) / 3;
      const sx = headX + Math.cos(a) * 24;
      const sy = headY - 24 + Math.sin(a) * 6;
      ctx.fillStyle = '#ffe600';
      ctx.strokeStyle = '#1b2234';
      ctx.lineWidth = 1.6;
      drawStarShape(ctx, sx, sy, 6.5, 3, 5, a);
      ctx.fill(); ctx.stroke();
    }
  }

  // Crackling lightning around body on Electric Zap miss!
  if (dancer.move === 'electricZap' && dancer.moveTimer < dancer.moveDur * 0.7) {
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-26, -86); ctx.lineTo(-10, -72); ctx.lineTo(-22, -55); ctx.lineTo(-6, -34);
    ctx.moveTo(26, -82); ctx.lineTo(12, -64); ctx.lineTo(24, -46); ctx.lineTo(10, -24);
    ctx.stroke();
  }

  // Flying Dép Tông Lào on comic miss!
  if (dancer.slipperFlying) {
    drawYellowSlipper(dancer.slipperFlying.x, dancer.slipperFlying.y, dancer.slipperFlying.rot, 1.05);
  }

  ctx.restore();

  // --- NAMEPLATE & FLOATING MINI JUDGEMENT ---
  drawDancerBadge(dancer, baseX, baseY + 25);
}

function drawDancerShoe(x, y, col, outlineCol, isSlipper) {
  if (isSlipper) {
    drawYellowSlipper(x, y, 0, 0.85);
    return;
  }
  ctx.save();
  ctx.fillStyle = col;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(x, y, 10.5, 6, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  // White sneaker sole
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 8, y + 2, 16, 2.8);
  ctx.restore();
}

function drawDancerHead(hx, hy, tilt, dancer, pose) {
  const ch = dancer.charDef;
  const outlineCol = pose.xRay ? '#38e8ff' : '#1b2234';

  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(tilt);

  // Back hair accessories (Headphones / Buns)
  if (!pose.xRay && ch.accessory === 'headphones') {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, -4, 21, Math.PI * 1.05, -0.05);
    ctx.stroke();
    ctx.fillStyle = '#0ea5e9';
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 2.4;
    roundRectPath(ctx, -24, -8, 8, 15, 4); ctx.fill(); ctx.stroke();
    roundRectPath(ctx, 16, -8, 8, 15, 4); ctx.fill(); ctx.stroke();
  } else if (!pose.xRay && ch.accessory === 'buns') {
    ctx.fillStyle = ch.hair;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(-18, -16, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(18, -16, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(-13, -12, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(13, -12, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // Head circle
  ctx.fillStyle = pose.xRay ? '#0b1936' : ch.skin;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (pose.xRay) {
    // Glowing Cartoon Skull inside X-Ray!
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath(); ctx.arc(0, -1, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0b1936';
    ctx.beginPath(); ctx.arc(-5, -2, 3.8, 0, Math.PI * 2); ctx.arc(5, -2, 3.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-5, 6, 10, 4);
    ctx.restore();
    return;
  }

  // Hair & Top Style per Character
  if (ch.id === 'ty') {
    // Iconic Spiky Black Hair (Flappy-Boy style!)
    ctx.fillStyle = ch.hair;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-18, -4);
    ctx.lineTo(-21, -18);
    ctx.lineTo(-9, -13);
    ctx.lineTo(0, -27);
    ctx.lineTo(9, -14);
    ctx.lineTo(20, -19);
    ctx.lineTo(18, -4);
    ctx.quadraticCurveTo(0, -11, -18, -4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else if (ch.id === 'na') {
    ctx.fillStyle = ch.hair;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -3, 18, Math.PI, 0);
    ctx.quadraticCurveTo(8, -10, 0, -6);
    ctx.quadraticCurveTo(-8, -10, -18, -3);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else if (ch.id === 'ba') {
    // 2006 Audition Spiky Golden Lion Hair!
    ctx.fillStyle = ch.hair;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-20, -2);
    ctx.lineTo(-24, -16);
    ctx.lineTo(-12, -13);
    ctx.lineTo(-6, -27);
    ctx.lineTo(3, -16);
    ctx.lineTo(14, -26);
    ctx.lineTo(18, -13);
    ctx.lineTo(25, -14);
    ctx.lineTo(19, -1);
    ctx.quadraticCurveTo(0, -11, -20, -2);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else if (ch.id === 'ga') {
    // Iconic Red Rooster Comb!
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-10, -15);
    ctx.quadraticCurveTo(-12, -29, -2, -22);
    ctx.quadraticCurveTo(2, -32, 8, -22);
    ctx.quadraticCurveTo(16, -26, 12, -14);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  // Eyes / Sunglasses & Mouth Expressions
  if (ch.accessory === 'shades' || ch.accessory === 'rooster') {
    // Cool 2000s Sunglasses
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = ch.id === 'ba' ? '#38e8ff' : '#1b2234';
    ctx.lineWidth = 2;
    roundRectPath(ctx, -14, -6, 12, 8, 2.5); ctx.fill(); ctx.stroke();
    roundRectPath(ctx, 2, -6, 12, 8, 2.5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-11, -4, 5, 2.5);
    ctx.fillRect(5, -4, 5, 2.5);
  } else if (dancer.mood === 'dizzy') {
    // X_X Dizzy Eyes!
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-9, -4); ctx.lineTo(-3, 2); ctx.moveTo(-3, -4); ctx.lineTo(-9, 2);
    ctx.moveTo(3, -4); ctx.lineTo(9, 2); ctx.moveTo(9, -4); ctx.lineTo(3, 2);
    ctx.stroke();
  } else if (dancer.blinking) {
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-9, -1); ctx.lineTo(-3, -1);
    ctx.moveTo(3, -1); ctx.lineTo(9, -1);
    ctx.stroke();
  } else if (dancer.mood === 'fever') {
    // Sparkling Star / Joyful Arc Eyes
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(-6, 0, 4, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(6, 0, 4, Math.PI, 0);
    ctx.stroke();
  } else {
    // Crisp Expressive Cartoon Eyes
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(-6, -1, 4.2, 4.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(6, -1, 4.2, 4.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1b2234';
    ctx.beginPath(); ctx.arc(-5.3, -1, 2.2, 0, Math.PI * 2); ctx.arc(6.7, -1, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-6.4, -2.5, 1, 0, Math.PI * 2); ctx.arc(5.6, -2.5, 1, 0, Math.PI * 2); ctx.fill();
  }

  // Blush cheeks
  ctx.fillStyle = 'rgba(251, 113, 133, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-11, 5, 3.2, 2, 0, 0, Math.PI * 2);
  ctx.ellipse(11, 5, 3.2, 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Beak or Expressive Mouth
  if (ch.id === 'ga') {
    ctx.fillStyle = '#f97316';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, 4); ctx.lineTo(6, 4); ctx.lineTo(0, 12); ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else if (dancer.mood === 'dizzy') {
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 10, 4, Math.PI, 0);
    ctx.stroke();
  } else if (dancer.mood === 'fever' || dancer.mood === 'hype') {
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 6, 5.5, 0, Math.PI);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else {
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 5.5, 5, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawDancerBadge(dancer, x, y) {
  // Compact Name Pill below feet
  ctx.save();
  const baseName = dancer.displayName || dancer.charDef.shortName;
  const label = dancer.isPlayer ? ('★ ' + baseName) : baseName;
  ctx.font = "700 11.5px 'Coiny', 'Baloo 2', sans-serif";
  const tw = ctx.measureText(label).width;
  const pw = tw + 18;
  roundRectPath(ctx, x - pw * 0.5, y - 10, pw, 20, 10);
  ctx.fillStyle = dancer.isPlayer ? 'rgba(250, 204, 21, 0.92)' : 'rgba(15, 23, 42, 0.72)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = dancer.isPlayer ? '#1b2234' : 'rgba(255,255,255,0.4)';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = dancer.isPlayer ? '#1b2234' : '#e2e8f0';
  ctx.fillText(label, x, y + 0.5);

  // Floating Mini Judgement above rival dancer heads
  if (!dancer.isPlayer && dancer.miniJudge.timer > 0) {
    const a = Math.min(1, dancer.miniJudge.timer * 2.2);
    const lift = (0.9 - dancer.miniJudge.timer) * 26;
    ctx.globalAlpha = a;
    drawSoftText(
      dancer.miniJudge.text,
      x,
      dancer.baseY - 122 - lift,
      "700 16px 'Coiny', 'Baloo 2', sans-serif",
      dancer.miniJudge.color,
      'center'
    );
  }
  ctx.restore();
}

/* -------------------------------------------------------------------------
   3. LIVE BATTLE MINI-LEADERBOARD (TOP-LEFT OF STAGE)
   ------------------------------------------------------------------------- */
function drawBattleLeaderboard() {
  if (game.phase === 'lobby' || game.phase === 'room' || game.dancers.length <= 1) return;
  if (!game.isOnline && game.battleMode !== 'battle') return;

  const sorted = game.dancers.slice().sort(function (a, b) { return b.score - a.score; });
  const x = (typeof visibleLeftX === 'number' ? visibleLeftX : 0) + 14;
  const y = 14;
  const w = 204;
  const rowH = 26;
  const h = 24 + sorted.length * rowH;

  ctx.save();
  roundRectPath(ctx, x, y, w, h, 14);
  ctx.fillStyle = 'rgba(11, 20, 44, 0.78)';
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = game.isOnline ? '#76ff03' : '#38bdf8';
  ctx.stroke();

  const boardTitle = game.isOnline
    ? ('🌐 SOLO ONLINE (' + sorted.length + '/3)')
    : '🏆 BẢNG ĐẤU SÀN';
  drawSoftText(boardTitle, x + w * 0.5, y + 13, "700 11.5px 'Coiny', 'Baloo 2', sans-serif", '#fde047', 'center');

  const rankColors = ['#fde047', '#e2e8f0', '#fdba74'];
  for (let i = 0; i < sorted.length; i++) {
    const d = sorted[i];
    const ry = y + 25 + i * rowH;
    if (d.isPlayer) {
      roundRectPath(ctx, x + 5, ry, w - 10, rowH - 3, 8);
      ctx.fillStyle = 'rgba(14, 165, 233, 0.36)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#fde047';
      ctx.stroke();
    }
    ctx.font = "700 11.5px 'Coiny', 'Baloo 2', sans-serif";
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = d.isPlayer ? '#fffbeb' : (rankColors[i] || '#ffffff');
    const nm = (d.displayName || d.charDef.shortName).slice(0, 11);
    ctx.fillText((i === 0 ? '👑' : ('#' + (i + 1))) + ' ' + nm, x + 12, ry + 11);

    ctx.textAlign = 'right';
    ctx.fillStyle = d.isPlayer ? '#76ff03' : '#bae6fd';
    ctx.fillText(d.score.toLocaleString('vi-VN'), x + w - 12, ry + 11);
  }
  ctx.restore();
}

/* -------------------------------------------------------------------------
   4. ICONIC AUDITION BEAT BAR & GLOSSY 3D ARROW TRAY (BOTTOM CENTER)
   ------------------------------------------------------------------------- */
function drawAuditionControlsHUD() {
  if (game.phase === 'lobby' || game.phase === 'room') return;

  const turn = game.activeTurnIdx >= 0 ? game.turns[game.activeTurnIdx] : null;
  const isFinish = !!(turn && turn.isFinish);
  const allEntered = !!(turn && !turn.resolved && turn.cursor >= turn.arrows.length);

  // Horizontal spring-shake on wrong key
  const shakeX = game.barShake > 0 ? Math.sin(game.worldTime * 68) * game.barShake * 11 : 0;
  const slideY = game.barSlideIn > 0 ? game.barSlideIn * 18 : 0;

  ctx.save();
  ctx.translate(shakeX, 0);

  // ==================== BEAT BAR (Top Strip) ====================
  const barW = 540;
  const barH = 38;
  const barX = VIEW_W * 0.5 - barW * 0.5;
  const barY = 416;

  // Outer Glossy Frame
  roundRectPath(ctx, barX - 6, barY - 6, barW + 12, barH + 12, 24);
  const frameGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
  if (isFinish || game.feverActive) {
    frameGrad.addColorStop(0, '#ff3d8b');
    frameGrad.addColorStop(0.5, '#ffe600');
    frameGrad.addColorStop(1, '#38e8ff');
  } else {
    frameGrad.addColorStop(0, '#0ea5e9');
    frameGrad.addColorStop(0.5, '#38bdf8');
    frameGrad.addColorStop(1, '#818cf8');
  }
  ctx.fillStyle = frameGrad;
  ctx.fill();
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = '#1b2234';
  ctx.stroke();

  // Inner Dark Track
  roundRectPath(ctx, barX, barY, barW, barH, 19);
  ctx.fillStyle = '#091229';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.stroke();

  // Glossy glass sheen along top of beat track
  roundRectPath(ctx, barX + 10, barY + 3, barW - 20, 11, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();

  // 4 Beat Ruler Ticks (Beat 1 = 0.06, Beat 2 = 0.30, Beat 3 = 0.54, Beat 4 ★ = 0.78)
  const trackLeft = barX + 20;
  const trackW = barW - 40;
  const sweetFrac = 0.78;
  const sweetX = trackLeft + trackW * sweetFrac;
  const barMidY = barY + barH * 0.5;

  // Track guide line
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(trackLeft, barMidY);
  ctx.lineTo(trackLeft + trackW, barMidY);
  ctx.stroke();

  for (let b = 0; b < 4; b++) {
    const fx = 0.06 + (b / 4) * 0.96;
    const tx = trackLeft + trackW * fx;
    if (b < 3) {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
      ctx.beginPath();
      ctx.arc(tx, barMidY, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Luminous Sweet Spot Target Zone (at exact Beat 4 = 78%!)
  const beatInBar = ((game.songBeat % 4) + 4) % 4;
  const distToSweet = Math.abs(beatInBar - 3.0);
  const nearSweet = Math.max(0, 1 - distToSweet * 1.4);

  // Sweet Spot Halo Bar
  const swW = 54;
  roundRectPath(ctx, sweetX - swW * 0.5, barY + 4, swW, barH - 8, 15);
  const swGrad = ctx.createLinearGradient(sweetX - swW * 0.5, 0, sweetX + swW * 0.5, 0);
  swGrad.addColorStop(0, 'rgba(56, 232, 255, 0.12)');
  swGrad.addColorStop(0.5, allEntered ? 'rgba(255, 230, 0, 0.78)' : 'rgba(56, 232, 255, 0.55)');
  swGrad.addColorStop(1, 'rgba(56, 232, 255, 0.12)');
  ctx.fillStyle = swGrad;
  ctx.fill();

  // Sweet Spot Center Crystal Ring
  const ringR = 13 + nearSweet * 4 + (allEntered ? game.beatPulse * 3 : 0);
  ctx.beginPath();
  ctx.arc(sweetX, barMidY, ringR, 0, Math.PI * 2);
  ctx.fillStyle = allEntered ? 'rgba(255, 240, 120, 0.35)' : 'rgba(255, 255, 255, 0.18)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = allEntered ? '#ffe600' : '#ffffff';
  ctx.stroke();

  // Crisp Star inside Sweet Spot
  ctx.fillStyle = allEntered ? '#ffffff' : '#fde047';
  drawStarShape(ctx, sweetX, barMidY, 7 + nearSweet * 2, 3.2, 5, -Math.PI * 0.5);
  ctx.fill();

  // Shockwave Ripple on Space Hit!
  if (game.spaceHitRipple > 0) {
    ctx.save();
    ctx.globalAlpha = game.spaceHitRipple;
    ctx.strokeStyle = game.spaceHitColor;
    ctx.lineWidth = 4 * game.spaceHitRipple;
    ctx.beginPath();
    ctx.arc(sweetX, barMidY, 14 + (1 - game.spaceHitRipple) * 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Glowing Crystal Beat Ball with Smooth Comet Trail!
  const ballFrac = Math.max(0.02, Math.min(0.99, 0.06 + (beatInBar / 4) * 0.96));
  const ballX = trackLeft + trackW * ballFrac;
  const ballAlpha = beatInBar > 3.72 ? Math.max(0, (4.0 - beatInBar) / 0.28)
                  : (beatInBar < 0.14 ? beatInBar / 0.14 : 1);

  ctx.save();
  ctx.globalAlpha = ballAlpha;
  // Comet Trail
  const trailLen = 68;
  const trGrad = ctx.createLinearGradient(ballX - trailLen, barMidY, ballX, barMidY);
  trGrad.addColorStop(0, 'rgba(56, 232, 255, 0)');
  trGrad.addColorStop(1, nearSweet > 0.35 ? 'rgba(255, 230, 0, 0.72)' : 'rgba(56, 232, 255, 0.62)');
  ctx.fillStyle = trGrad;
  roundRectPath(ctx, Math.max(trackLeft, ballX - trailLen), barMidY - 7, Math.min(trailLen, ballX - trackLeft), 14, 7);
  ctx.fill();

  // Glowing Outer Aura
  const bRad = 12 + nearSweet * 3.5;
  const orbGrad = ctx.createRadialGradient(ballX - 3, barMidY - 3, 2, ballX, barMidY, bRad + 5);
  orbGrad.addColorStop(0, '#ffffff');
  orbGrad.addColorStop(0.45, nearSweet > 0.4 ? '#ffe600' : '#38e8ff');
  orbGrad.addColorStop(1, 'rgba(56, 232, 255, 0)');
  ctx.fillStyle = orbGrad;
  ctx.beginPath();
  ctx.arc(ballX, barMidY, bRad + 5, 0, Math.PI * 2);
  ctx.fill();

  // Solid Crystal Core
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = nearSweet > 0.4 ? '#f59e0b' : '#0284c7';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(ballX, barMidY, 9.5 + nearSweet * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Left Level Pill & Right BPM Pulse Pill on Beat Bar
  const lvLabel = turn ? (turn.isFinish ? '★ FINISH!' : ('LV.' + turn.level)) : 'INTRO';
  roundRectPath(ctx, barX - 88, barY + 3, 76, 32, 12);
  ctx.fillStyle = isFinish ? '#e11d48' : '#17253d';
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = isFinish ? '#fde047' : '#1b2234';
  ctx.stroke();
  drawSoftText(lvLabel, barX - 50, barMidY + 1, "700 13px 'Coiny', 'Baloo 2', sans-serif", '#ffe600', 'center');

  // Right BPM Pill
  roundRectPath(ctx, barX + barW + 12, barY + 3, 84, 32, 12);
  ctx.fillStyle = '#17253d';
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#1b2234';
  ctx.stroke();
  const heartSc = 1 + game.beatPulse * 0.25;
  ctx.save();
  ctx.translate(barX + barW + 27, barMidY);
  ctx.scale(heartSc, heartSc);
  ctx.fillStyle = '#ff3d8b';
  ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  drawSoftText(game.song.bpm + ' BPM', barX + barW + 63, barMidY + 1, "700 11.5px 'Coiny', 'Baloo 2', sans-serif", '#38bdf8', 'center');

  // Floating "[ SPACE! ]" Prompt right over Sweet Spot when all arrows are entered!
  if (allEntered) {
    const bounceY = Math.sin(game.worldTime * 18) * 3;
    roundRectPath(ctx, sweetX - 44, barY - 34 + bounceY, 88, 24, 10);
    ctx.fillStyle = nearSweet > 0.35 ? '#22c55e' : '#f59e0b';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#1b2234';
    ctx.stroke();
    drawSoftText('SPACE ★', sweetX, barY - 21.5 + bounceY, "700 12.5px 'Coiny', 'Baloo 2', sans-serif", '#ffffff', 'center');
  }

  // ==================== ARROW KEY TRAY (Bottom Strip) ====================
  ctx.save();
  ctx.translate(0, slideY);
  drawArrowTray(turn, allEntered);
  ctx.restore();

  ctx.restore();
}

function drawArrowTray(turn, allEntered) {
  const trayY = 466;
  const trayH = 60;

  if (!turn) {
    // Measure 0 Intro Prompt Tray
    const tw = 380;
    roundRectPath(ctx, VIEW_W * 0.5 - tw * 0.5, trayY, tw, trayH, 18);
    ctx.fillStyle = 'rgba(11, 20, 44, 0.84)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#38bdf8';
    ctx.stroke();
    drawSoftText('♪ NGHE NHỊP & CHUẨN BỊ BẤM MŨI TÊN! ♪', VIEW_W * 0.5, trayY + trayH * 0.5,
      "700 15px 'Coiny', 'Baloo 2', sans-serif", '#fef08a', 'center');
    return;
  }

  const n = turn.arrows.length;
  const firstPos = getArrowScreenPos(turn, 0);
  const lastPos = getArrowScreenPos(turn, n - 1);
  const tileSize = firstPos.size;
  const trayW = (lastPos.x - firstPos.x) + tileSize + 34;
  const trayX = VIEW_W * 0.5 - trayW * 0.5;

  // Tray Background Deck
  roundRectPath(ctx, trayX, trayY, trayW, trayH, 18);
  ctx.fillStyle = game.barWrongFlash > 0.1
    ? `rgba(185, 28, 28, ${(0.55 + game.barWrongFlash * 0.35).toFixed(2)})`
    : 'rgba(9, 17, 38, 0.86)';
  ctx.fill();
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = allEntered
    ? '#4ade80'
    : (turn.isFinish ? '#ffe600' : (game.barWrongFlash > 0.1 ? '#ff5e78' : '#38bdf8'));
  ctx.stroke();

  // Draw Each Glossy 3D Arrow Tile!
  for (let i = 0; i < n; i++) {
    const ar = turn.arrows[i];
    const pos = getArrowScreenPos(turn, i);
    const isNext = !turn.resolved && i === turn.cursor;
    const popScale = ar.popAnim > 0 ? (1 + Math.sin(ar.popAnim * Math.PI) * 0.28) : (isNext ? 1.07 : 1);
    const liftY = isNext ? -4 : (ar.popAnim > 0 ? -Math.sin(ar.popAnim * Math.PI) * 7 : 0);

    drawGlossyArrowTile(pos.x, pos.y + liftY, tileSize, ar, isNext, popScale, turn.resolved);
  }
}

function drawGlossyArrowTile(cx, cy, size, arrow, isNext, scale, turnResolved) {
  const half = size * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Active Halo Behind Current Target Arrow
  if (isNext) {
    ctx.fillStyle = arrow.isReverse ? 'rgba(255, 61, 139, 0.45)' : 'rgba(253, 224, 71, 0.42)';
    roundRectPath(ctx, -half - 4, -half - 4, size + 8, size + 8, 15);
    ctx.fill();
  }

  // 3D Bottom Extrusion Lip
  roundRectPath(ctx, -half, -half + 3.5, size, size, 12);
  if (arrow.done) {
    ctx.fillStyle = '#15803d';
  } else if (arrow.isReverse) {
    ctx.fillStyle = '#881337';
  } else {
    ctx.fillStyle = '#075985';
  }
  ctx.fill();

  // Glossy Main Tile Face
  roundRectPath(ctx, -half, -half, size, size, 12);
  const g = ctx.createLinearGradient(0, -half, 0, half);
  if (arrow.done) {
    g.addColorStop(0, '#86efac');
    g.addColorStop(0.55, '#22c55e');
    g.addColorStop(1, '#16a34a');
  } else if (arrow.isReverse) {
    g.addColorStop(0, '#ff7aa8');
    g.addColorStop(0.55, '#f43f5e');
    g.addColorStop(1, '#be123c');
  } else if (turnResolved) {
    g.addColorStop(0, '#64748b');
    g.addColorStop(1, '#334155');
  } else {
    g.addColorStop(0, '#7dd3fc');
    g.addColorStop(0.55, '#0ea5e9');
    g.addColorStop(1, '#0284c7');
  }
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = isNext ? 3 : 2.4;
  ctx.strokeStyle = isNext ? '#fef08a' : '#1b2234';
  ctx.stroke();

  // Candy Top Glass Sheen
  roundRectPath(ctx, -half + 4, -half + 3, size - 8, size * 0.4, 7);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.fill();

  // Crisp Bold Vector Arrow Icon
  ctx.save();
  ctx.rotate(DIR_ANGLE[arrow.dir] || 0);
  const s = size * 0.31;
  ctx.beginPath();
  ctx.moveTo(s, 0);
  ctx.lineTo(-s * 0.05, -s * 0.88);
  ctx.lineTo(-s * 0.05, -s * 0.36);
  ctx.lineTo(-s * 0.95, -s * 0.36);
  ctx.lineTo(-s * 0.95, s * 0.36);
  ctx.lineTo(-s * 0.05, s * 0.36);
  ctx.lineTo(-s * 0.05, s * 0.88);
  ctx.closePath();
  ctx.fillStyle = arrow.done ? '#fffbeb' : '#ffffff';
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#1b2234';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();

  // Reverse (Chance) Warning Micro-Badge on top-right corner
  if (arrow.isReverse && !arrow.done) {
    ctx.fillStyle = '#ffe600';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(half - 6, -half + 6, 7.5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#be123c';
    ctx.font = "800 10px 'Baloo 2', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('↺', half - 6, -half + 6.5);
  }

  ctx.restore();
}

/* -------------------------------------------------------------------------
   5. JUDGEMENT BANNER, HYPE COUNT-IN, COMIC STARBURSTS & CONFETTI
   ------------------------------------------------------------------------- */
function drawParticlesAndFX() {
  // Particles
  for (let i = 0; i < game.particles.length; i++) {
    const p = game.particles[i];
    const alpha = Math.max(0, 1 - p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    if (p.star) {
      drawStarShape(ctx, p.x, p.y, p.size * 1.4, p.size * 0.55, 5, p.life * 6);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Confetti Ribbons
  for (let i = 0; i < game.confetti.length; i++) {
    const cf = game.confetti[i];
    const alpha = Math.max(0, 1 - cf.life / cf.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cf.x, cf.y);
    ctx.rotate(cf.rot);
    ctx.fillStyle = cf.color;
    ctx.fillRect(-cf.w * 0.5, -cf.h * 0.5, cf.w, cf.h);
    ctx.restore();
  }

  // Comic 2000s Starbursts ("CHÁY x3!", "FINISH!!", "OẶC!!")
  for (let i = 0; i < game.starbursts.length; i++) {
    const sb = game.starbursts[i];
    const u = sb.life / sb.maxLife;
    const sc = u < 0.2 ? (0.4 + (u / 0.2) * 0.78) : (1.18 - (u - 0.2) * 0.24);
    const alpha = u > 0.68 ? Math.max(0, (1 - u) / 0.32) : 1;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(sb.x, sb.y - u * 16);
    ctx.rotate(sb.rot);
    ctx.scale(sc, sc);
    drawStarShape(ctx, 0, 0, 48, 28, 11, 0);
    ctx.fillStyle = sb.fill;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1b2234';
    ctx.lineJoin = 'round';
    ctx.stroke();
    drawSoftText(sb.text, 0, 1, "700 15px 'Coiny', 'Baloo 2', sans-serif", sb.color, 'center', 'rgba(0,0,0,0.2)', 2);
    ctx.restore();
  }

  // Score Popups
  for (let i = 0; i < game.popups.length; i++) {
    const pp = game.popups[i];
    const alpha = Math.max(0, 1 - pp.life / pp.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    drawSoftText(
      pp.text,
      pp.x,
      pp.y,
      "700 " + Math.round(19 * pp.scale) + "px 'Coiny', 'Baloo 2', sans-serif",
      pp.color,
      'center'
    );
    ctx.restore();
  }
}

function drawBanners() {
  // Big Center Judgement Banner (PERFECT!! / GREAT! / MISS...)
  const jb = game.judgeBanner;
  if (jb.active) {
    const u = 1 - jb.timer / jb.maxTimer;
    const pop = u < 0.14 ? (0.55 + (u / 0.14) * 0.65) : (1.2 - Math.min(1, (u - 0.14) * 3.5) * 0.2);
    const alpha = u > 0.7 ? Math.max(0, (1 - u) / 0.3) : 1;
    const shakeX = jb.kind === 'MISS' ? Math.sin(game.worldTime * 64) * 6 * (1 - u) : 0;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(VIEW_W * 0.5 + shakeX, 134 - u * 12);
    ctx.scale(pop, pop);

    // Radiant Glow Backdrop for PERFECT
    if (jb.kind === 'PERFECT') {
      const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 115);
      g.addColorStop(0, 'rgba(255, 230, 0, 0.45)');
      g.addColorStop(0.6, 'rgba(255, 61, 139, 0.22)');
      g.addColorStop(1, 'rgba(255, 61, 139, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 115, 0, Math.PI * 2);
      ctx.fill();
    }

    drawSoftText(
      jb.label,
      0,
      0,
      "700 44px 'Coiny', 'Baloo 2', sans-serif",
      jb.color,
      'center',
      jb.glow,
      14
    );

    if (jb.chain >= 2) {
      drawSoftText(
        '★ PERFECT x' + jb.chain + ' ★',
        0,
        34,
        "700 20px 'Coiny', 'Baloo 2', sans-serif",
        '#fff9c4',
        'center',
        'rgba(255,61,139,0.85)',
        8
      );
    } else if (jb.subLabel) {
      drawSoftText(
        jb.subLabel,
        0,
        32,
        "800 15px 'Baloo 2', sans-serif",
        '#f8fafc',
        'center',
        'rgba(10,18,40,0.8)',
        5
      );
    }
    ctx.restore();
  }

  // Hype / Count-in / Finish / Fever Upper Stage Banner (kept high above dancers' heads!)
  const hb = game.hypeBanner;
  if (hb.timer > 0) {
    const u = 1 - hb.timer / hb.maxTimer;
    const sc = u < 0.16 ? (0.5 + (u / 0.16) * 0.65) : 1.15 - Math.min(1, (u - 0.16) * 2.5) * 0.15;
    const alpha = u > 0.72 ? Math.max(0, (1 - u) / 0.28) : 1;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(VIEW_W * 0.5, 84);
    ctx.scale(sc, sc);
    // Pill backdrop so banner pops crisply over any stage background without blocking dancers
    const pillW = Math.min(540, Math.max(220, hb.text.length * 20 + 64));
    roundRectPath(ctx, -pillW * 0.5, -24, pillW, hb.sub ? 64 : 46, 18);
    ctx.fillStyle = 'rgba(9, 17, 38, 0.72)';
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = hb.color;
    ctx.stroke();

    drawSoftText(
      hb.text,
      0,
      hb.sub ? -2 : 0,
      "700 30px 'Coiny', 'Baloo 2', sans-serif",
      hb.color,
      'center',
      'rgba(10, 18, 40, 0.75)',
      8
    );
    if (hb.sub) {
      drawSoftText(
        hb.sub,
        0,
        25,
        "800 14px 'Baloo 2', sans-serif",
        '#ffffff',
        'center',
        'rgba(10, 18, 40, 0.85)',
        5
      );
    }
    ctx.restore();
  }
}

/* -------------------------------------------------------------------------
   MASTER RENDER ENTRY POINT
   ------------------------------------------------------------------------- */
function renderGame() {
  ctx.save();

  // Dynamic Camera Zoom & Shake (around center stage)
  const shX = game.cameraShake > 0 ? (Math.random() - 0.5) * game.cameraShake * 1.4 : 0;
  const shY = game.cameraShake > 0 ? (Math.random() - 0.5) * game.cameraShake * 1.1 : 0;
  ctx.translate(VIEW_W * 0.5 + shX, VIEW_H * 0.5 + shY);
  ctx.scale(game.cameraZoom, game.cameraZoom);
  ctx.translate(-VIEW_W * 0.5, -VIEW_H * 0.5);

  // 1. Stage, Lights, Speakers, Crowd & LED Floor
  drawStageBackground();

  // 2. Dancers (Draw back rivals first, then center player in front!)
  for (let i = game.dancers.length - 1; i >= 0; i--) {
    drawDancer(game.dancers[i]);
  }

  // 3. Stage Particles, Confetti & Comic FX
  drawParticlesAndFX();

  ctx.restore();

  // 4. Screen Edge Flash Overlay (Crisp non-zoomed)
  if (game.screenFlash > 0.01) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.38, game.screenFlash * 0.45);
    ctx.fillStyle = game.screenFlashColor;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.restore();
  }

  // 5. Crisp Un-shaken UI Overlays (Leaderboard, Banners & Audition Beat Bar)
  drawBattleLeaderboard();
  drawBanners();
  drawAuditionControlsHUD();
}
