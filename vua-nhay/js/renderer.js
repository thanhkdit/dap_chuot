'use strict';

/* =======================================================================
   2000s FLASH CARTOON RENDERER (STRICTLY NO ctx.strokeText!)
   Includes articulated jump/fall/splat/recover character rig & minimap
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
  c.lineWidth = 1.6;
  c.strokeStyle = '#1b2234';
  c.stroke();
  c.restore();
}

function drawBackground(stage) {
  const progress = Math.max(0, Math.min(1, -game.cameraY / Math.max(1, stage.heightPx)));
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);

  if (stage.theme === 'morning') {
    grad.addColorStop(0, '#1f98f5');
    grad.addColorStop(0.62, '#82dcff');
    grad.addColorStop(1, '#fff2bc');
  } else if (stage.theme === 'sunset') {
    grad.addColorStop(0, '#4c1d95');
    grad.addColorStop(0.45, '#db2777');
    grad.addColorStop(0.78, '#fb923c');
    grad.addColorStop(1, '#fde68a');
  } else if (stage.theme === 'rain') {
    grad.addColorStop(0, '#1e3a5f');
    grad.addColorStop(0.55, '#3b749e');
    grad.addColorStop(1, '#9bd0e8');
  } else if (stage.theme === 'storm') {
    grad.addColorStop(0, '#070e26');
    grad.addColorStop(0.55, '#122b54');
    grad.addColorStop(1, '#1f4978');
  } else {
    if (progress < 0.35) {
      grad.addColorStop(0, '#090d28');
      grad.addColorStop(0.6, '#1e1b4b');
      grad.addColorStop(1, '#312e81');
    } else if (progress < 0.72) {
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(0.45, '#134e4a');
      grad.addColorStop(1, '#6d28d9');
    } else {
      grad.addColorStop(0, '#1d4ed8');
      grad.addColorStop(0.52, '#f59e0b');
      grad.addColorStop(1, '#fef08a');
    }
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD_W, VIEW_H);

  if (stage.theme === 'storm' || (stage.theme === 'heaven' && progress < 0.8)) {
    const starAlpha = stage.theme === 'heaven' ? Math.max(0, 1 - progress * 1.15) : 0.75;
    for (let i = 0; i < game.bgStars.length; i++) {
      const st = game.bgStars[i];
      const tw = 0.45 + 0.55 * Math.sin(game.worldTime * 3 + st.tw);
      ctx.fillStyle = `rgba(255, 250, 220, ${(tw * starAlpha).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (stage.theme === 'heaven' && progress > 0.25 && progress < 0.82) {
    const aAlpha = Math.sin(((progress - 0.25) / 0.57) * Math.PI) * 0.28;
    ctx.save();
    ctx.globalAlpha = Math.max(0, aAlpha);
    for (let b = 0; b < 3; b++) {
      const ay = 95 + b * 62;
      ctx.beginPath();
      ctx.moveTo(0, ay);
      for (let x = 0; x <= WORLD_W; x += 40) {
        ctx.lineTo(x, ay + Math.sin(x * 0.012 + game.worldTime * 1.3 + b) * 24);
      }
      ctx.lineWidth = 26;
      ctx.strokeStyle = b === 1 ? '#38bdf8' : '#4ade80';
      ctx.stroke();
    }
    ctx.restore();
  }

  if (stage.theme === 'morning' || stage.theme === 'sunset') {
    const sy = stage.theme === 'morning' ? 76 : 145;
    const sx = stage.theme === 'morning' ? 515 : 320;
    ctx.save();
    ctx.fillStyle = stage.theme === 'morning' ? 'rgba(255, 250, 180, 0.32)' : 'rgba(255, 210, 110, 0.28)';
    ctx.beginPath(); ctx.arc(sx, sy, 52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = stage.theme === 'morning' ? '#fff59d' : '#fde047';
    ctx.beginPath(); ctx.arc(sx, sy, 32, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } else if (stage.theme === 'storm') {
    ctx.save();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath(); ctx.arc(520, 72, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#091533';
    ctx.beginPath(); ctx.arc(530, 66, 22, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Parallax Vietnamese xóm trọ tube houses near ground
  const groundScreenY = 0 - game.cameraY;
  if (groundScreenY > -160 && groundScreenY < VIEW_H + 220) {
    const baseY = groundScreenY;
    const houseCol1 = stage.theme === 'storm' || stage.theme === 'heaven' ? '#1e293b' : '#6ea4d4';
    const houseCol2 = stage.theme === 'storm' || stage.theme === 'heaven' ? '#273549' : '#85b8e3';
    const winCol = stage.theme === 'storm' || stage.theme === 'heaven' ? '#fde047' : '#e0f2fe';
    const houses = [
      [24, 62, 118], [94, 48, 86], [150, 58, 134], [220, 50, 96],
      [365, 56, 128], [430, 48, 92], [488, 62, 140], [558, 52, 102]
    ];
    for (let i = 0; i < houses.length; i++) {
      const [hx, hw, hh] = houses[i];
      ctx.fillStyle = i % 2 === 0 ? houseCol1 : houseCol2;
      ctx.fillRect(hx, baseY - hh, hw, hh);
      ctx.fillStyle = winCol;
      for (let wy = baseY - hh + 14; wy < baseY - 20; wy += 24) {
        ctx.fillRect(hx + 10, wy, 10, 12);
        if (hw > 52) ctx.fillRect(hx + hw - 20, wy, 10, 12);
      }
    }
    ctx.strokeStyle = 'rgba(27, 34, 52, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(18, baseY - 125);
    ctx.quadraticCurveTo(320, baseY - 90, 622, baseY - 130);
    ctx.stroke();
  }

  // Parallax Clouds
  ctx.save();
  for (let i = 0; i < game.bgClouds.length; i++) {
    const c = game.bgClouds[i];
    const cy = c.y - game.cameraY * 0.55;
    if (cy < -70 || cy > VIEW_H + 70) continue;
    ctx.fillStyle = stage.theme === 'storm'
      ? 'rgba(148, 163, 184, 0.22)'
      : stage.theme === 'sunset'
        ? 'rgba(255, 224, 178, 0.58)'
        : 'rgba(255, 255, 255, 0.72)';
    const r = 18 * c.s;
    ctx.beginPath();
    ctx.arc(c.x, cy, r, 0, Math.PI * 2);
    ctx.arc(c.x + r * 0.9, cy - r * 0.3, r * 1.15, 0, Math.PI * 2);
    ctx.arc(c.x + r * 1.9, cy, r * 0.92, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Altitude marker lines
  ctx.save();
  const goalPlat = stage.platforms[stage.platforms.length - 1];
  const goalAltPx = Math.max(1, -goalPlat.y);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.setLineDash([7, 7]);
  ctx.lineWidth = 1.5;
  for (let ay = -400; ay > -stage.heightPx; ay -= 400) {
    const sy = ay - game.cameraY;
    if (sy < -20 || sy > VIEW_H + 20) continue;
    ctx.beginPath();
    ctx.moveTo(WALL_L + 4, sy);
    ctx.lineTo(WALL_R - 4, sy);
    ctx.stroke();
    const mLabel = Math.round((-ay / goalAltPx) * stage.meters) + 'm';
    drawSoftText(mLabel, WALL_L + 26, sy - 9, '800 11px "Baloo 2", sans-serif', 'rgba(255,255,255,0.62)', 'left');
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
        ctx.beginPath();
        ctx.rect(WALL_L, clipTop, WALL_R - WALL_L, clipBot - clipTop);
        ctx.clip();
        ctx.strokeStyle = `rgba(224, 242, 254, ${Math.min(0.6, Math.abs(wForce) / 420).toFixed(2)})`;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        for (let j = 0; j < game.bgWindStreaks.length; j++) {
          const ws = game.bgWindStreaks[j];
          const wy = ws.y;
          if (wy < clipTop || wy > clipBot) continue;
          const dir = Math.sign(wForce);
          ctx.beginPath();
          ctx.moveTo(ws.x, wy);
          ctx.quadraticCurveTo(
            ws.x + dir * ws.len * 0.5,
            wy + Math.sin(game.worldTime * 8 + ws.phase) * 7,
            ws.x + dir * ws.len,
            wy
          );
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }
}

function drawSideWalls(stage) {
  const brickH = 26;
  const startY = Math.floor(game.cameraY / brickH) * brickH;
  const wallFill = stage.theme === 'storm' ? '#334155' : stage.theme === 'heaven' ? '#475569' : '#b45309';
  const wallHi   = stage.theme === 'storm' ? '#475569' : stage.theme === 'heaven' ? '#64748b' : '#d97706';

  ctx.save();
  ctx.fillStyle = wallFill;
  ctx.fillRect(0, 0, WALL_L, VIEW_H);
  ctx.fillRect(WALL_R, 0, WORLD_W - WALL_R, VIEW_H);

  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2;
  for (let wy = startY; wy < game.cameraY + VIEW_H + brickH; wy += brickH) {
    const sy = wy - game.cameraY;
    ctx.fillStyle = wallHi;
    ctx.fillRect(2, sy + 2, WALL_L - 6, 7);
    ctx.fillRect(WALL_R + 3, sy + 2, WORLD_W - WALL_R - 6, 7);
    ctx.beginPath();
    ctx.moveTo(0, sy); ctx.lineTo(WALL_L, sy);
    ctx.moveTo(WALL_R, sy); ctx.lineTo(WORLD_W, sy);
    ctx.stroke();
  }

  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(WALL_L, 0); ctx.lineTo(WALL_L, VIEW_H);
  ctx.moveTo(WALL_R, 0); ctx.lineTo(WALL_R, VIEW_H);
  ctx.stroke();
  ctx.restore();
}

function drawPlatforms(stage) {
  const plats = stage.platforms;
  for (let i = 0; i < plats.length; i++) {
    const p = plats[i];
    const sy = p.y - game.cameraY;
    if (sy > VIEW_H + 60 || sy + p.h < -100) continue;

    ctx.save();
    if (p.type === 'slopeL' || p.type === 'slopeR') {
      ctx.beginPath();
      if (p.type === 'slopeL') {
        ctx.moveTo(p.x, sy + p.h);
        ctx.lineTo(p.x + p.w, sy);
        ctx.lineTo(p.x + p.w, sy + p.h);
      } else {
        ctx.moveTo(p.x, sy);
        ctx.lineTo(p.x + p.w, sy + p.h);
        ctx.lineTo(p.x, sy + p.h);
      }
      ctx.closePath();
      const sg = ctx.createLinearGradient(p.x, sy, p.x, sy + p.h);
      sg.addColorStop(0, '#f87171');
      sg.addColorStop(0.5, '#dc2626');
      sg.addColorStop(1, '#991b1b');
      ctx.fillStyle = sg;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#1b2234';
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 2;
      const x1 = p.type === 'slopeL' ? p.x + 6 : p.x + 4;
      const y1 = p.type === 'slopeL' ? sy + p.h - 4 : sy + 4;
      const x2 = p.type === 'slopeL' ? p.x + p.w - 4 : p.x + p.w - 6;
      const y2 = p.type === 'slopeL' ? sy + 4 : sy + p.h - 4;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    } else if (p.style === 'ground') {
      ctx.fillStyle = '#a85c28';
      ctx.fillRect(p.x, sy + 14, p.w, p.h);
      ctx.fillStyle = '#3ad63c';
      ctx.fillRect(p.x, sy, p.w, 10);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(p.x, sy + 10, p.w, 8);
      ctx.fillStyle = '#1b2234';
      for (let cx = p.x + 12; cx < p.x + p.w - 14; cx += 36) {
        ctx.fillRect(cx, sy + 10, 16, 8);
      }
      ctx.strokeStyle = '#1b2234';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x, sy); ctx.lineTo(p.x + p.w, sy);
      ctx.moveTo(p.x, sy + 10); ctx.lineTo(p.x + p.w, sy + 10);
      ctx.moveTo(p.x, sy + 18); ctx.lineTo(p.x + p.w, sy + 18);
      ctx.stroke();
    } else if (p.type === 'ice') {
      const ig = ctx.createLinearGradient(p.x, sy, p.x, sy + p.h);
      ig.addColorStop(0, '#e0f2fe');
      ig.addColorStop(0.45, '#38bdf8');
      ig.addColorStop(1, '#0284c7');
      roundRectPath(ctx, p.x, sy, p.w, p.h, 7);
      ctx.fillStyle = ig;
      ctx.fill();
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = '#1b2234';
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      roundRectPath(ctx, p.x + 6, sy + 3, p.w - 12, 5, 3);
      ctx.fill();
      ctx.fillStyle = '#bae6fd';
      ctx.strokeStyle = '#1b2234';
      ctx.lineWidth = 1.6;
      for (let ix = p.x + 14; ix < p.x + p.w - 12; ix += 24) {
        ctx.beginPath();
        ctx.moveTo(ix - 4, sy + p.h);
        ctx.lineTo(ix, sy + p.h + 7 + (ix % 5));
        ctx.lineTo(ix + 4, sy + p.h);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (p.type === 'goal') {
      const gg = ctx.createLinearGradient(p.x, sy, p.x, sy + p.h);
      gg.addColorStop(0, '#fef08a');
      gg.addColorStop(0.55, '#f59e0b');
      gg.addColorStop(1, '#b45309');
      roundRectPath(ctx, p.x, sy, p.w, p.h, 8);
      ctx.fillStyle = gg;
      ctx.fill();
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = '#1b2234';
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      roundRectPath(ctx, p.x + 8, sy + 4, p.w - 16, 6, 3);
      ctx.fill();

      const cx = p.x + p.w * 0.5;
      const beam = ctx.createLinearGradient(cx, sy - 120, cx, sy);
      beam.addColorStop(0, 'rgba(254, 240, 138, 0)');
      beam.addColorStop(1, 'rgba(254, 240, 138, 0.36)');
      ctx.fillStyle = beam;
      ctx.fillRect(p.x + 10, sy - 120, p.w - 20, 120);

      const poleX = cx + 38;
      ctx.strokeStyle = '#1b2234';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(poleX, sy); ctx.lineTo(poleX, sy - 66); ctx.stroke();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(poleX, sy); ctx.lineTo(poleX, sy - 66); ctx.stroke();

      const wave = Math.sin(game.worldTime * 6) * 5;
      ctx.beginPath();
      ctx.moveTo(poleX, sy - 64);
      ctx.quadraticCurveTo(poleX + 18, sy - 69 + wave, poleX + 36, sy - 54 + wave);
      ctx.quadraticCurveTo(poleX + 18, sy - 43 + wave, poleX, sy - 44);
      ctx.closePath();
      ctx.fillStyle = '#ef4444';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#1b2234';
      ctx.stroke();

      const bob = Math.sin(game.worldTime * 4) * 5;
      ctx.save();
      ctx.translate(cx - 8, sy - 32 + bob);
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#1b2234';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-16, 10);
      ctx.lineTo(-19, -8);
      ctx.lineTo(-8, 0);
      ctx.lineTo(0, -14);
      ctx.lineTo(8, 0);
      ctx.lineTo(19, -8);
      ctx.lineTo(16, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(0, 3, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(-9, 4, 2.3, 0, Math.PI * 2); ctx.arc(9, 4, 2.3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      drawSoftText('ĐÍCH: ' + stage.goalLabel, cx, sy - 76, '800 13px "Coiny", "Baloo 2", sans-serif', '#fff799', 'center');
    } else {
      let topC = '#4ade80', bodyC = '#d97706', darkC = '#92400e';
      if (p.style === 'beam' || p.style === 'pillar') {
        topC = '#94a3b8'; bodyC = '#64748b'; darkC = '#334155';
      } else if (stage.theme === 'sunset') {
        topC = '#fbbf24'; bodyC = '#c2410c'; darkC = '#7c2d12';
      } else if (stage.theme === 'rain') {
        topC = '#60a5fa'; bodyC = '#475569'; darkC = '#1e293b';
      } else if (stage.theme === 'storm') {
        topC = '#38bdf8'; bodyC = '#334155'; darkC = '#0f172a';
      } else if (stage.theme === 'heaven') {
        topC = '#fef08a'; bodyC = '#7c3aed'; darkC = '#4c1d95';
      }

      const bg = ctx.createLinearGradient(p.x, sy, p.x, sy + p.h);
      bg.addColorStop(0, bodyC);
      bg.addColorStop(1, darkC);
      roundRectPath(ctx, p.x, sy, p.w, p.h, 6);
      ctx.fillStyle = bg;
      ctx.fill();

      if (p.h <= 32) {
        ctx.fillStyle = topC;
        roundRectPath(ctx, p.x + 1, sy + 1, p.w - 2, 7, 5);
        ctx.fill();
      }

      ctx.strokeStyle = 'rgba(27, 34, 52, 0.35)';
      ctx.lineWidth = 1.6;
      if (p.h <= 32) {
        for (let bx = p.x + 24; bx < p.x + p.w - 10; bx += 24) {
          ctx.beginPath(); ctx.moveTo(bx, sy + 8); ctx.lineTo(bx, sy + p.h - 2); ctx.stroke();
        }
      } else {
        for (let by = sy + 20; by < sy + p.h - 4; by += 22) {
          ctx.beginPath(); ctx.moveTo(p.x + 2, by); ctx.lineTo(p.x + p.w - 2, by); ctx.stroke();
        }
      }

      roundRectPath(ctx, p.x, sy, p.w, p.h, 6);
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = '#1b2234';
      ctx.stroke();
    }
    ctx.restore();
  }
}

// Articulated Hero Rig
function drawLimbLeg(c, ox, oy, ang, pantsCol, shoeCol) {
  c.save();
  c.translate(ox, oy);
  c.rotate(ang);
  roundRectPath(c, -3.5, 0, 7, 9, 3);
  c.fillStyle = pantsCol;
  c.fill();
  c.lineWidth = 2.2;
  c.strokeStyle = '#1b2234';
  c.stroke();
  c.beginPath();
  c.ellipse(2, 10.5, 6.8, 3.8, 0, 0, Math.PI * 2);
  c.fillStyle = shoeCol;
  c.fill();
  c.lineWidth = 2.2;
  c.strokeStyle = '#1b2234';
  c.stroke();
  c.fillStyle = '#ffffff';
  c.fillRect(-3.5, 11.8, 10.5, 2);
  c.restore();
}

function drawLimbArm(c, ox, oy, ang, sleeveCol, skinCol) {
  c.save();
  c.translate(ox, oy);
  c.rotate(ang);
  roundRectPath(c, -3, -1, 6, 10.5, 3);
  c.fillStyle = sleeveCol;
  c.fill();
  c.lineWidth = 2.1;
  c.strokeStyle = '#1b2234';
  c.stroke();
  c.beginPath();
  c.arc(0, 10.5, 3.6, 0, Math.PI * 2);
  c.fillStyle = skinCol;
  c.fill();
  c.lineWidth = 2.1;
  c.strokeStyle = '#1b2234';
  c.stroke();
  c.restore();
}

function drawHeroFace(c, st, chargeR) {
  c.lineWidth = 1.8;
  c.strokeStyle = '#1b2234';

  if (st === 'wall_bonk') {
    c.beginPath();
    c.moveTo(0.5, -3.5); c.lineTo(4.5, 0.5);
    c.moveTo(4.5, -3.5); c.lineTo(0.5, 0.5);
    c.moveTo(6.5, -3.5); c.lineTo(10, 0.5);
    c.moveTo(10, -3.5); c.lineTo(6.5, 0.5);
    c.stroke();
    c.beginPath(); c.arc(5.5, 5.2, 2.8, Math.PI, 0); c.stroke();
    return;
  }

  if (st === 'charge') {
    c.beginPath();
    c.moveTo(0.5, -3.2); c.lineTo(4.2, -1.2); c.lineTo(0.5, 0.8);
    c.moveTo(9.8, -3.2); c.lineTo(6.5, -1.2); c.lineTo(9.8, 0.8);
    c.stroke();
    roundRectPath(c, 1.8, 3.2, 7.2, 3.8 + chargeR * 1.2, 1.8);
    c.fillStyle = '#ffffff';
    c.fill();
    c.lineWidth = 1.6;
    c.stroke();
    c.beginPath();
    c.moveTo(4.2, 3.4); c.lineTo(4.2, 7);
    c.moveTo(6.6, 3.4); c.lineTo(6.6, 7);
    c.stroke();
    return;
  }

  if (st === 'fall_panic' || st === 'fall_tumble') {
    c.fillStyle = '#ffffff';
    c.beginPath(); c.ellipse(2.5, -1.5, 3.8, 4.6, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(8.2, -1.5, 3.5, 4.4, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    const jx = (Math.random() - 0.5) * 1.4;
    const jy = (Math.random() - 0.5) * 1.4;
    c.fillStyle = '#1b2234';
    c.beginPath(); c.arc(2.8 + jx, -1.2 + jy, 1.2, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(8.5 + jx, -1.2 + jy, 1.2, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ef4444';
    c.beginPath(); c.ellipse(5.6, 5.5, 3.5, 4.2, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    return;
  }

  if (st === 'victory') {
    c.beginPath();
    c.arc(2.5, -1, 2.8, Math.PI, 0);
    c.arc(8.2, -1, 2.6, Math.PI, 0);
    c.stroke();
    c.fillStyle = '#ef4444';
    c.beginPath(); c.arc(5.5, 3.5, 4, 0, Math.PI); c.closePath(); c.fill(); c.stroke();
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

  ctx.fillStyle = '#dc2626';
  ctx.beginPath(); ctx.ellipse(-22, -6, 5.5, 7, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(-24, -6, 2.2, 4.5, -0.35, 0, Math.PI * 2); ctx.fill();

  roundRectPath(ctx, -19, -11, 14, 10, 5);
  ctx.fillStyle = '#2563eb';
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#ef4444';
  ctx.beginPath(); ctx.ellipse(-18, -3.5, 6.2, 4.2, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  roundRectPath(ctx, -9, -10.5, 19, 10, 5);
  ctx.fillStyle = '#ff6b2b';
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fde047';
  ctx.fillRect(-3, -9.5, 4.5, 8);

  roundRectPath(ctx, 2, -4.5, 13, 4.5, 2.2);
  ctx.fillStyle = '#ffdbac';
  ctx.fill(); ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(14, -7.5, 10.5, 8.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#ffdbac';
  ctx.fill(); ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(5, -11);
  ctx.lineTo(3, -18);
  ctx.lineTo(10, -14);
  ctx.lineTo(14, -19.5);
  ctx.lineTo(18, -14);
  ctx.lineTo(23, -15);
  ctx.lineTo(22, -9);
  ctx.closePath();
  ctx.fillStyle = '#1e293b';
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#ef4444';
  ctx.beginPath(); ctx.arc(14, -15, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(17.5, -6.5, 3, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(17.5, -6.5, 1.3, 0, Math.PI * 1.5); ctx.stroke();

  ctx.restore();

  // 3D Orbiting Golden Dizzy Stars
  const headWorldX = cx + f * 13;
  const headWorldY = footY - 26;
  for (let i = 0; i < 3; i++) {
    const ang = t * 6.5 + (i * Math.PI * 2) / 3;
    const sx = headWorldX + Math.cos(ang) * 16;
    const sy = headWorldY + Math.sin(ang) * 5.2;
    const sc = 0.72 + 0.35 * ((Math.sin(ang) + 1) * 0.5);
    drawMiniStar(ctx, sx, sy, 5.5 * sc, '#fde047');
  }

  // Loose Bouncing Golden Crown
  if (player.crownLoose) {
    ctx.save();
    ctx.translate(player.crownX, player.crownY - game.cameraY);
    ctx.rotate(player.crownAngle);
    ctx.beginPath();
    ctx.moveTo(-6.5, 2);
    ctx.lineTo(-7.5, -5);
    ctx.lineTo(-3, -1.5);
    ctx.lineTo(0, -7);
    ctx.lineTo(3, -1.5);
    ctx.lineTo(7.5, -5);
    ctx.lineTo(6.5, 2);
    ctx.closePath();
    ctx.fillStyle = '#fde047';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#1b2234';
    ctx.stroke();
    ctx.restore();
  }
}

function drawHeroRecover(cx, footY, f, t) {
  const prog = 1 - Math.max(0, Math.min(1, player.stunTimer / 0.28));
  ctx.save();
  ctx.translate(cx, footY);
  ctx.scale(f, 1);

  const lift = prog * 13;
  const tremble = Math.sin(t * 48) * (1 - prog) * 1.6;

  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#1b2234';

  roundRectPath(ctx, -14, -8, 15, 8, 4);
  ctx.fillStyle = '#2563eb';
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath(); ctx.ellipse(-13, -3.5, 5.5, 3.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  ctx.save();
  ctx.translate(tremble, -8 - lift * 0.5);
  ctx.rotate((1 - prog) * 0.75);
  roundRectPath(ctx, -9, -14, 18, 14, 5);
  ctx.fillStyle = '#ff6b2b';
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fde047';
  ctx.fillRect(-8, -8, 16, 3.5);

  roundRectPath(ctx, 5, -5, 5, 13, 2.5);
  ctx.fillStyle = '#ffdbac';
  ctx.fill(); ctx.stroke();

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
    ctx.lineTo(0, -7); ctx.lineTo(3, -1.5); ctx.lineTo(7.5, -5); ctx.lineTo(6.5, 2);
    ctx.closePath();
    ctx.fillStyle = '#fde047'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#1b2234'; ctx.stroke();
    ctx.restore();
  }
}

function drawChargeIndicator(cx, footY) {
  const ratio = Math.min(1, player.chargeTime / MAX_CHARGE_TIME);
  const dir = player.chargeDir;

  ctx.save();
  const bw = 46, bh = 8;
  const bx = cx - bw * 0.5;
  const by = footY + 6;
  roundRectPath(ctx, bx, by, bw, bh, 4);
  ctx.fillStyle = '#17253d';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#1b2234';
  ctx.stroke();

  let fillCol = '#4ade80';
  if (ratio > 0.82) fillCol = (Math.floor(game.worldTime * 20) % 2 === 0) ? '#ff2a55' : '#fde047';
  else if (ratio > 0.52) fillCol = '#fb923c';
  else if (ratio > 0.25) fillCol = '#facc15';

  const fillW = Math.max(3, (bw - 4) * ratio);
  roundRectPath(ctx, bx + 2, by + 2, fillW, bh - 4, 2.5);
  ctx.fillStyle = fillCol;
  ctx.fill();

  const aimAngle = dir === 0 ? -Math.PI * 0.5 : (dir > 0 ? -Math.PI * 0.30 : -Math.PI * 0.70);
  const dist = 34 + ratio * 12;
  const ax = cx + Math.cos(aimAngle) * dist;
  const ay = (footY - 22) + Math.sin(aimAngle) * dist;

  ctx.translate(ax, ay);
  ctx.rotate(aimAngle + Math.PI * 0.5);
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(6.5, 4);
  ctx.lineTo(2.4, 4);
  ctx.lineTo(2.4, 9);
  ctx.lineTo(-2.4, 9);
  ctx.lineTo(-2.4, 4);
  ctx.lineTo(-6.5, 4);
  ctx.closePath();
  ctx.fillStyle = fillCol;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#1b2234';
  ctx.stroke();
  ctx.restore();
}

function drawHero() {
  const cx = player.x + PW * 0.5;
  const footY = player.y - game.cameraY;
  const f = player.facing;
  const st = player.animState;
  const t = game.worldTime;

  if (player.grounded || player.onSlope) {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.30)';
    const sw = st === 'splat' ? 26 : (st === 'charge' ? 18 : 14);
    ctx.beginPath();
    ctx.ellipse(cx, footY - 1, sw, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Flowing Red Hero Scarf
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(player.scarf[0].x, player.scarf[0].y - game.cameraY);
  for (let i = 1; i < player.scarf.length; i++) {
    ctx.lineTo(player.scarf[i].x, player.scarf[i].y - game.cameraY);
  }
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 9.5;
  ctx.stroke();
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 5.2;
  ctx.stroke();
  const sEnd = player.scarf[player.scarf.length - 1];
  const sPrev = player.scarf[player.scarf.length - 2];
  ctx.beginPath();
  ctx.moveTo(sPrev.x, sPrev.y - game.cameraY);
  ctx.lineTo(sEnd.x, sEnd.y - game.cameraY);
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 3.2;
  ctx.stroke();
  ctx.restore();

  if (st === 'charge') drawChargeIndicator(cx, footY);
  if (st === 'splat') { drawHeroSplat(cx, footY, f, t); return; }
  if (st === 'recover') { drawHeroRecover(cx, footY, f, t); return; }

  ctx.save();
  let jitterX = 0, jitterY = 0;
  if (st === 'charge') {
    const r = Math.min(1, player.chargeTime / MAX_CHARGE_TIME);
    if (r > 0.65) {
      const amp = (r - 0.65) * 6.5;
      jitterX = (Math.random() - 0.5) * amp;
      jitterY = (Math.random() - 0.5) * amp * 0.5;
    }
  }

  ctx.translate(cx + jitterX, footY + jitterY);

  let bodyRot = 0;
  if (st === 'fall_tumble') {
    ctx.translate(0, -18);
    ctx.rotate(player.tumbleAngle);
    ctx.translate(0, 18);
  } else if (st === 'jump_rise' || st === 'takeoff') {
    bodyRot = Math.max(-0.24, Math.min(0.24, player.vx * 0.00055));
  } else if (st === 'slope_slide') {
    bodyRot = -f * 0.42;
  } else if (st === 'wall_bonk') {
    bodyRot = player.bonkDir === 2 ? 0 : -f * 0.25;
  } else if (st === 'walk') {
    bodyRot = f * 0.09;
  } else if (st === 'fall_panic') {
    bodyRot = Math.sin(t * 28) * 0.14;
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
    hipY = -12 + breathe * 0.8;
    headBob = breathe * 1.1;
    armLAng = 0.25 + breathe * 0.06;
    armRAng = -0.25 - breathe * 0.06;
  } else if (st === 'walk') {
    const w = Math.sin(player.walkPhase);
    hipY = -12 - Math.abs(w) * 2.2;
    legLAng = w * 0.65;
    legRAng = -w * 0.65;
    armLAng = -w * 0.75;
    armRAng = w * 0.75;
    headBob = -Math.abs(w) * 1.4;
  } else if (st === 'charge') {
    hipY = -12 + chargeR * 4.5;
    torsoLean = 0.18 + chargeR * 0.26;
    legLAng = -0.35 - chargeR * 0.35;
    legRAng = 0.35 + chargeR * 0.35;
    armLAng = -0.9 - chargeR * 0.65;
    armRAng = -0.7 - chargeR * 0.65;
    headBob = 1.5 + chargeR * 2.2;
  } else if (st === 'takeoff' || st === 'jump_rise') {
    hipY = -14;
    torsoLean = -0.08;
    legRAng = -0.68; legRY = -4;
    legLAng = 0.42;  legLY = 2;
    armRAng = -2.55;
    armLAng = 0.85;
    hairLift = -0.25;
  } else if (st === 'apex') {
    hipY = -15;
    legLAng = -0.42; legLY = -2.5;
    legRAng = -0.52; legRY = -3;
    armLAng = -1.45;
    armRAng = -1.75;
    hairLift = 0.15;
  } else if (st === 'fall_normal') {
    hipY = -13;
    legLAng = 0.22 + Math.sin(t * 14) * 0.12;
    legRAng = -0.18 - Math.sin(t * 14) * 0.12;
    armLAng = -2.1 + Math.sin(t * 12) * 0.18;
    armRAng = -1.9 - Math.sin(t * 12) * 0.18;
    hairLift = 0.45;
  } else if (st === 'fall_panic' || st === 'fall_tumble') {
    hipY = -13;
    legLAng = Math.sin(t * 34) * 0.88;
    legRAng = -Math.sin(t * 34) * 0.88;
    armLAng = -2.35 + Math.sin(t * 38) * 0.95;
    armRAng = -2.35 + Math.cos(t * 38) * 0.95;
    hairLift = 1.0;
  } else if (st === 'wall_bonk') {
    hipY = -12;
    torsoLean = -0.28;
    legLAng = -0.4;
    legRAng = 0.35;
    armLAng = -1.1;
    armRAng = -2.0;
    hairLift = 0.4;
  } else if (st === 'slope_slide') {
    hipY = -9;
    torsoLean = -0.22;
    legLAng = -0.85; legLY = -1;
    legRAng = -0.62; legRY = 1;
    armLAng = -2.2 + Math.sin(t * 24) * 0.55;
    armRAng = -1.5 - Math.sin(t * 24) * 0.55;
    hairLift = 0.35;
  } else if (st === 'land_soft' || st === 'land_heavy') {
    const heavy = st === 'land_heavy';
    hipY = heavy ? -7.5 : -10;
    torsoLean = heavy ? 0.34 : 0.14;
    legLAng = heavy ? -0.55 : -0.25;
    legRAng = heavy ? 0.55 : 0.25;
    armLAng = heavy ? 0.65 : -0.45;
    armRAng = heavy ? -0.85 : 0.35;
    headBob = heavy ? 3 : 1.5;
  } else if (st === 'victory') {
    const hop = Math.abs(Math.sin(t * 9)) * 10;
    hipY = -12 - hop;
    legLAng = -0.28;
    legRAng = 0.28;
    armLAng = -2.65 + Math.sin(t * 14) * 0.22;
    armRAng = -2.65 - Math.sin(t * 14) * 0.22;
    headBob = -hop * 0.15;
  }

  drawLimbArm(ctx, -4, hipY - 10, armLAng, '#ea580c', '#ffdbac');
  drawLimbLeg(ctx, -4, hipY + legLY, legLAng, '#1d4ed8', '#dc2626');

  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(torsoLean);

  roundRectPath(ctx, -9.5, -3, 19, 8.5, 3.5);
  ctx.fillStyle = '#2563eb';
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#1b2234';
  ctx.stroke();

  roundRectPath(ctx, -10.5, -16, 21, 15.5, 6);
  ctx.fillStyle = '#ff6b2b';
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.fillRect(-9.2, -9.5, 18.4, 4);
  roundRectPath(ctx, -10.5, -16, 21, 15.5, 6);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#1b2234';
  ctx.stroke();

  ctx.save();
  ctx.translate(1, -25.5 + headBob);
  if (st === 'charge') ctx.rotate(player.chargeDir === 0 ? -0.16 : 0.08);

  ctx.beginPath();
  ctx.arc(0, 0, 11.2, 0, Math.PI * 2);
  ctx.fillStyle = '#ffdbac';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#1b2234';
  ctx.stroke();

  if (st === 'charge' && chargeR > 0.5) {
    ctx.fillStyle = `rgba(239, 68, 68, ${(chargeR - 0.45) * 0.7})`;
    ctx.beginPath(); ctx.ellipse(5.5, 3.5, 3.4, 2.2, 0, 0, Math.PI * 2); ctx.fill();
  }

  if (player.bumpTimer > 0) {
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(5.5, -10.5, 3.8, Math.PI * 0.9, Math.PI * 2.1); ctx.fill(); ctx.stroke();
  }

  const hUp = hairLift * 6.5;
  ctx.beginPath();
  ctx.moveTo(-10.5, -2.5);
  ctx.lineTo(-13.5, -11.5 - hUp * 0.6);
  ctx.lineTo(-5.5, -8.5 - hUp * 0.4);
  ctx.lineTo(-2.5, -17.5 - hUp);
  ctx.lineTo(3.5, -10.5 - hUp * 0.6);
  ctx.lineTo(9.5, -15.5 - hUp * 0.8);
  ctx.lineTo(10.5, -5.5);
  ctx.quadraticCurveTo(0, -9.5, -10.5, -2.5);
  ctx.closePath();
  ctx.fillStyle = '#1e293b';
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#1b2234';
  ctx.stroke();

  if (!player.crownLoose) {
    ctx.save();
    ctx.translate(-1, -13.5 - hUp * 0.55);
    ctx.rotate(-0.12);
    ctx.beginPath();
    ctx.moveTo(-6.5, 2);
    ctx.lineTo(-7.5, -5);
    ctx.lineTo(-3, -1.5);
    ctx.lineTo(0, -7);
    ctx.lineTo(3, -1.5);
    ctx.lineTo(7.5, -5);
    ctx.lineTo(6.5, 2);
    ctx.closePath();
    ctx.fillStyle = '#fde047';
    ctx.fill();
    ctx.lineWidth = 1.9;
    ctx.strokeStyle = '#1b2234';
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(0, -0.5, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  drawHeroFace(ctx, st, chargeR);

  ctx.restore();
  ctx.restore();

  drawLimbLeg(ctx, 4, hipY + legRY, legRAng, '#2563eb', '#ef4444');
  drawLimbArm(ctx, 4.5, hipY - 10, armRAng, '#ff6b2b', '#ffdbac');
  ctx.restore();
}

function drawParticlesAndFX() {
  if (player.animState === 'fall_panic' || player.animState === 'fall_tumble') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 10; i++) {
      const lx = WALL_L + 18 + ((i * 63 + Math.floor(game.worldTime * 120)) % (WALL_R - WALL_L - 36));
      const ly = ((i * 77 - game.worldTime * 880) % VIEW_H + VIEW_H) % VIEW_H;
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx, ly + 42); ctx.stroke();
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
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3.5 * alpha;
      ctx.beginPath();
      ctx.ellipse(p.x, sy, p.r, p.r * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'sweat') {
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#1b2234';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(p.x, sy, p.r * 0.75, p.r * 1.2, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (p.kind === 'confetti') {
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.r, sy - p.r * 0.6, p.r * 2, p.r * 1.2);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, sy, p.r * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
      ctx.fill();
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
    ctx.translate(s.x, sy);
    ctx.rotate(s.rot);
    ctx.scale(s.scale * pop, s.scale * pop);

    ctx.beginPath();
    const spikes = 10;
    for (let k = 0; k < spikes * 2; k++) {
      const rad = k % 2 === 0 ? 28 : 16;
      const ang = (Math.PI * k) / spikes;
      const px = Math.cos(ang) * rad * 1.35;
      const py = Math.sin(ang) * rad * 0.85;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = '#ffe600';
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1b2234';
    ctx.stroke();

    drawSoftText(s.text, 0, 1, '800 13px "Coiny", "Baloo 2", sans-serif', '#dc2626', 'center');
    ctx.restore();
  }
}

function drawAltitudeMinimap(stage) {
  const barW = 14;
  const barH = VIEW_H - 64;
  const bx = WALL_R - barW - 8;
  const by = 32;
  const goalPlat = stage.platforms[stage.platforms.length - 1];
  const topY = -goalPlat.y;

  ctx.save();
  roundRectPath(ctx, bx, by, barW, barH, 7);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.58)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.stroke();

  const curRatio = Math.max(0, Math.min(1, -player.y / Math.max(1, topY)));
  const fillH = Math.max(4, curRatio * (barH - 6));
  roundRectPath(ctx, bx + 3, by + barH - 3 - fillH, barW - 6, fillH, 4);
  ctx.fillStyle = '#4ade80';
  ctx.fill();

  const bestRatio = Math.max(0, Math.min(1, game.bestAltPx / Math.max(1, topY)));
  const bestPy = by + barH - 3 - bestRatio * (barH - 6);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(bx - 2, bestPy - 1.5, barW + 4, 3);

  const pPy = by + barH - 3 - curRatio * (barH - 6);
  ctx.fillStyle = '#ff6b2b';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(bx + barW * 0.5, pPy, 5.5, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  drawMiniStar(ctx, bx + barW * 0.5, by - 4, 7.5, '#fde047');

  if (stage.windZones.length > 0 && Math.abs(game.currentWind) > 25) {
    const dir = game.currentWind > 0 ? 1 : -1;
    const strong = Math.abs(game.currentWind) > 190;
    const label = dir > 0
      ? (strong ? '💨 GIÓ MẠNH ▶▶▶' : '💨 Gió thổi ▶')
      : (strong ? '◀◀◀ GIÓ MẠNH 💨' : '◀ Gió thổi 💨');
    roundRectPath(ctx, WORLD_W * 0.5 - 88, 12, 176, 26, 13);
    ctx.fillStyle = strong ? 'rgba(220, 38, 38, 0.85)' : 'rgba(2, 132, 199, 0.82)';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#1b2234';
    ctx.stroke();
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

  ctx.beginPath();
  ctx.rect(0, 0, WORLD_W, VIEW_H);
  ctx.clip();

  if (game.shakeTimer > 0 && game.shakeMag > 0) {
    const sx = (Math.random() - 0.5) * game.shakeMag * 2;
    const sy = (Math.random() - 0.5) * game.shakeMag * 2;
    ctx.translate(sx, sy);
  }

  drawBackground(stage);
  drawPlatforms(stage);
  drawHero();
  drawParticlesAndFX();
  drawSideWalls(stage);
  drawAltitudeMinimap(stage);

  ctx.restore();
}
