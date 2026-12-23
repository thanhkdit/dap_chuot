'use strict';

/* =======================================================================
   GLOSSY 2000s CANDY VECTOR RENDERER (STRICTLY NO ctx.strokeText!)
   Draws 6 distinct candy silhouettes + Striped / Wrapped / Color Bomb,
   Jelly layers, Icing Crackers, Laser Beams, Lightning Bolts & FX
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

function drawBoardTiles() {
  // Decorative outer candy frame
  ctx.save();
  roundRectPath(ctx, BOARD_PAD - 10, BOARD_PAD - 10, GRID_SIZE * CELL_SIZE + 20, GRID_SIZE * CELL_SIZE + 20, 18);
  const frameGrad = ctx.createLinearGradient(0, BOARD_PAD - 10, 0, BOARD_LOGICAL - BOARD_PAD + 10);
  frameGrad.addColorStop(0, '#581c87');
  frameGrad.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = frameGrad;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#fde047';
  ctx.stroke();

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const x = BOARD_PAD + c * CELL_SIZE;
      const y = BOARD_PAD + r * CELL_SIZE;

      if (game.blocked[r][c]) continue;

      // Alternating glossy purple/indigo board tiles
      const isAlt = (r + c) % 2 === 0;
      roundRectPath(ctx, x + 2, y + 2, CELL_SIZE - 4, CELL_SIZE - 4, 10);
      ctx.fillStyle = isAlt ? 'rgba(255, 255, 255, 0.14)' : 'rgba(15, 23, 42, 0.34)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.stroke();

      // Jelly Layers (Thạch Dừa 1 lớp xanh / Thạch Đôi 2 lớp hồng / Thạch Hoàng Kim 3 lớp vàng!)
      const j = game.jelly[r][c];
      if (j > 0) {
        roundRectPath(ctx, x + 3, y + 3, CELL_SIZE - 6, CELL_SIZE - 6, 10);
        const jg = ctx.createLinearGradient(x, y, x, y + CELL_SIZE);
        if (j === 1) {
          jg.addColorStop(0, 'rgba(125, 211, 252, 0.72)');
          jg.addColorStop(1, 'rgba(2, 132, 199, 0.65)');
        } else if (j === 2) {
          jg.addColorStop(0, 'rgba(249, 168, 212, 0.86)');
          jg.addColorStop(1, 'rgba(190, 24, 93, 0.84)');
        } else {
          jg.addColorStop(0, 'rgba(254, 240, 138, 0.94)');
          jg.addColorStop(0.5, 'rgba(245, 158, 11, 0.90)');
          jg.addColorStop(1, 'rgba(180, 83, 9, 0.92)');
        }
        ctx.fillStyle = jg;
        ctx.fill();
        ctx.lineWidth = j >= 3 ? 3.2 : 2.6;
        ctx.strokeStyle = j === 1 ? '#e0f2fe' : (j === 2 ? '#fef08a' : '#ffffff');
        ctx.stroke();
        // Glossy jelly highlight
        ctx.fillStyle = j >= 3 ? 'rgba(255, 255, 255, 0.62)' : 'rgba(255, 255, 255, 0.45)';
        roundRectPath(ctx, x + 8, y + 7, CELL_SIZE - 16, 8, 4);
        ctx.fill();
        // Extra golden crystal corner glints for 3-layer jelly
        if (j >= 3) {
          ctx.fillStyle = '#fef9c3';
          ctx.beginPath();
          ctx.arc(x + 11, y + CELL_SIZE - 11, 2.8, 0, Math.PI * 2);
          ctx.arc(x + CELL_SIZE - 11, y + CELL_SIZE - 11, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Icing Cracker Blocker (1-HP Bánh Quy / 2-HP Sô-cô-la / 3-HP Bánh Quy Băng!)
      const ic = game.icing[r][c];
      if (ic > 0) {
        const pad = j > 0 ? 7 : 5; // Slightly inset when hiding jelly so jelly rim peeks out!
        roundRectPath(ctx, x + pad, y + pad, CELL_SIZE - pad * 2, CELL_SIZE - pad * 2, 11);
        const ig = ctx.createLinearGradient(x, y + pad, x, y + CELL_SIZE - pad);
        if (ic >= 3) {
          ig.addColorStop(0, '#e0f2fe');
          ig.addColorStop(0.45, '#38bdf8');
          ig.addColorStop(1, '#1e3a8a');
        } else if (ic === 2) {
          ig.addColorStop(0, '#92400e');
          ig.addColorStop(0.52, '#5c2408');
          ig.addColorStop(1, '#2d1103');
        } else {
          ig.addColorStop(0, '#fef3c7');
          ig.addColorStop(0.55, '#f59e0b');
          ig.addColorStop(1, '#b45309');
        }
        ctx.fillStyle = ig;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#1b2234';
        ctx.stroke();

        if (ic >= 3) {
          // Icy crystal facets + frost gleam + "3" HP pill
          ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
          roundRectPath(ctx, x + 11, y + 11, CELL_SIZE - 22, 12, 6);
          ctx.fill();
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(x + 17, y + 32); ctx.lineTo(x + 31, y + 25); ctx.lineTo(x + 27, y + 43); ctx.closePath();
          ctx.stroke();
          // Crisp "3" HP pill in bottom-right corner
          ctx.fillStyle = '#e0f2fe';
          ctx.beginPath();
          ctx.arc(x + CELL_SIZE - 15, y + CELL_SIZE - 15, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#1b2234';
          ctx.stroke();
          drawSoftText('3', x + CELL_SIZE - 15, y + CELL_SIZE - 14.5, '800 11px "Coiny", "Baloo 2", sans-serif', '#1e3a8a', 'center');
        } else if (ic === 2) {
          // Thick choco glaze + colorful sprinkles + x2 badge
          ctx.fillStyle = '#fde68a';
          roundRectPath(ctx, x + 11, y + 11, CELL_SIZE - 22, 13, 6);
          ctx.fill();
          const sprs = [
            [18, 17, '#ef4444'], [28, 15, '#38bdf8'], [38, 18, '#22c55e'], [46, 16, '#f472b6'],
            [20, 35, '#facc15'], [32, 32, '#f97316'], [43, 35, '#a855f7']
          ];
          for (let k = 0; k < sprs.length; k++) {
            ctx.fillStyle = sprs[k][2];
            ctx.beginPath();
            ctx.arc(x + sprs[k][0], y + sprs[k][1], 2.7, 0, Math.PI * 2);
            ctx.fill();
          }
          // Crisp "2" HP pill in bottom-right corner
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(x + CELL_SIZE - 15, y + CELL_SIZE - 15, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#1b2234';
          ctx.stroke();
          drawSoftText('2', x + CELL_SIZE - 15, y + CELL_SIZE - 14.5, '800 11px "Coiny", "Baloo 2", sans-serif', '#9a3412', 'center');
        } else {
          // White frosting drizzle + cracker dots
          ctx.fillStyle = '#fffef5';
          roundRectPath(ctx, x + 11, y + 11, CELL_SIZE - 22, 13, 6);
          ctx.fill();
          ctx.fillStyle = '#92400e';
          const pts = [[20, 33], [44, 33], [32, 44], [20, 44], [44, 44]];
          for (let k = 0; k < pts.length; k++) {
            ctx.beginPath(); ctx.arc(x + pts[k][0], y + pts[k][1], 2.5, 0, Math.PI * 2); ctx.fill();
          }
        }
      }

      // Spreading Chocolate Hazard (Sô-cô-la Lan Rộng — dark glossy living chocolate!)
      if (game.choco[r][c] > 0) {
        const pad = j > 0 ? 7 : 4.5;
        const pulse = Math.sin(game.worldTime * 4.2 + r * 0.9 + c * 0.7) * 1.1;
        roundRectPath(ctx, x + pad - pulse * 0.4, y + pad - pulse * 0.4, CELL_SIZE - pad * 2 + pulse * 0.8, CELL_SIZE - pad * 2 + pulse * 0.8, 13);
        const chg = ctx.createRadialGradient(x + CELL_SIZE * 0.36, y + CELL_SIZE * 0.34, 4, x + CELL_SIZE * 0.5, y + CELL_SIZE * 0.5, CELL_SIZE * 0.52);
        chg.addColorStop(0, '#7c2d12');
        chg.addColorStop(0.55, '#3b1506');
        chg.addColorStop(1, '#1a0702');
        ctx.fillStyle = chg;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#f472b6';
        ctx.stroke();

        // Chocolate bar bevel + glossy melted swirl
        roundRectPath(ctx, x + 14, y + 14, CELL_SIZE - 28, CELL_SIZE - 28, 7);
        ctx.fillStyle = 'rgba(124, 45, 18, 0.72)';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = '#1b2234';
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 237, 213, 0.55)';
        ctx.beginPath();
        ctx.ellipse(x + 24, y + 22, 8, 3.6, -0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.arc(x + CELL_SIZE - 18, y + CELL_SIZE - 18, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Selected Cell Glow
  if (game.selected) {
    const sx = BOARD_PAD + game.selected.c * CELL_SIZE;
    const sy = BOARD_PAD + game.selected.r * CELL_SIZE;
    const pulse = 0.65 + 0.35 * Math.sin(game.worldTime * 10);
    roundRectPath(ctx, sx + 2, sy + 2, CELL_SIZE - 4, CELL_SIZE - 4, 12);
    ctx.strokeStyle = `rgba(254, 240, 138, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 4.5;
    ctx.stroke();
  }

  // Hint Glow Pair
  if (game.hintPair && game.phase === 'idle') {
    const pulse = 0.55 + 0.45 * Math.sin(game.worldTime * 8);
    ctx.strokeStyle = `rgba(118, 255, 3, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 4;
    for (let i = 0; i < game.hintPair.length; i++) {
      const h = game.hintPair[i];
      roundRectPath(ctx, BOARD_PAD + h.c * CELL_SIZE + 3, BOARD_PAD + h.r * CELL_SIZE + 3, CELL_SIZE - 6, CELL_SIZE - 6, 12);
      ctx.stroke();
    }
  }

  ctx.restore();
}

// Draw 1 Glossy Vector Candy!
function drawCandySprite(candy, isHinted) {
  const t = game.worldTime;
  const r = CELL_SIZE * 0.38;

  ctx.save();
  ctx.translate(candy.x, candy.y);

  let sx = candy.scaleX;
  let sy = candy.scaleY;

  if (candy.popping) {
    const prog = 1 - Math.max(0, candy.popTimer / 0.17);
    const popScale = prog < 0.45 ? (1 + prog * 0.65) : Math.max(0.01, 1.3 - (prog - 0.45) * 2.3);
    sx *= popScale;
    sy *= popScale;
    ctx.globalAlpha = Math.max(0, 1 - prog * 0.9);
  } else if (isHinted) {
    const b = 1 + Math.sin(t * 9) * 0.08;
    sx *= b;
    sy *= b;
  }

  ctx.scale(sx, sy);

  // Soft drop shadow beneath candy
  ctx.fillStyle = 'rgba(10, 14, 34, 0.32)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.72, r * 0.78, r * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();

  // SPECIAL: COLOR BOMB (Dark Chocolate Truffle + Rainbow Sprinkles + Sparkle Aura!)
  if (candy.special === 'color-bomb') {
    const glow = 0.45 + 0.35 * Math.sin(t * 7);
    ctx.fillStyle = `rgba(253, 224, 71, ${glow.toFixed(2)})`;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2); ctx.fill();

    const cg = ctx.createRadialGradient(-6, -7, 3, 0, 0, r);
    cg.addColorStop(0, '#78350f');
    cg.addColorStop(0.65, '#451a03');
    cg.addColorStop(1, '#1c0a00');
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = cg;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1b2234';
    ctx.stroke();

    // Glowing rainbow sprinkles rotating gently!
    const sprCols = ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#f472b6', '#fb923c', '#ffffff'];
    for (let i = 0; i < 10; i++) {
      const ang = (Math.PI * 2 * i) / 10 + t * 0.8;
      const dist = i % 2 === 0 ? r * 0.56 : r * 0.32;
      ctx.fillStyle = sprCols[i % sprCols.length];
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * dist, Math.sin(ang) * dist, 3.3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Center rainbow gem
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-4, -5, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }

  const info = CANDIES[candy.color] || CANDIES[0];

  // SPECIAL: WRAPPED BOMB CRINKLED WRAPPER BEHIND CANDY
  if (candy.special === 'wrapped') {
    const pulse = 1 + Math.sin(t * 10) * 0.06;
    ctx.save();
    ctx.scale(pulse, pulse);
    roundRectPath(ctx, -r * 1.12, -r * 1.12, r * 2.24, r * 2.24, 11);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fef08a';
    ctx.stroke();
    ctx.restore();
  }

  // Build shape path according to candy type
  ctx.beginPath();
  if (info.shape === 'berry') {
    // Heart-berry red strawberry jelly
    ctx.moveTo(0, r * 0.96);
    ctx.bezierCurveTo(-r * 1.25, r * 0.3, -r * 1.1, -r * 0.95, 0, -r * 0.82);
    ctx.bezierCurveTo(r * 1.1, -r * 0.95, r * 1.25, r * 0.3, 0, r * 0.96);
    ctx.closePath();
  } else if (info.shape === 'lozenge') {
    // Rounded juicy orange oval
    ctx.ellipse(0, 0, r * 1.05, r * 0.78, -0.25, 0, Math.PI * 2);
  } else if (info.shape === 'drop') {
    // Sunny yellow lemon drop
    ctx.moveTo(0, -r * 1.05);
    ctx.quadraticCurveTo(r * 1.15, -r * 0.1, r * 0.82, r * 0.65);
    ctx.quadraticCurveTo(0, r * 1.18, -r * 0.82, r * 0.65);
    ctx.quadraticCurveTo(-r * 1.15, -r * 0.1, 0, -r * 1.05);
    ctx.closePath();
  } else if (info.shape === 'square') {
    // Glossy green square mint
    roundRectPath(ctx, -r * 0.88, -r * 0.88, r * 1.76, r * 1.76, 9);
  } else if (info.shape === 'diamond') {
    // Royal purple rounded diamond / gem
    ctx.moveTo(0, -r * 1.05);
    ctx.quadraticCurveTo(r * 0.95, -r * 0.25, r * 1.02, 0);
    ctx.quadraticCurveTo(r * 0.95, r * 0.25, 0, r * 1.05);
    ctx.quadraticCurveTo(-r * 0.95, r * 0.25, -r * 1.02, 0);
    ctx.quadraticCurveTo(-r * 0.95, -r * 0.25, 0, -r * 1.05);
    ctx.closePath();
  } else {
    // Sky-blue glossy sphere
    ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
  }

  // Vibrant glossy candy gradient fill
  const cg = ctx.createRadialGradient(-r * 0.32, -r * 0.35, 2, 0, 0, r * 1.15);
  cg.addColorStop(0, info.light);
  cg.addColorStop(0.5, info.fill);
  cg.addColorStop(1, info.dark);
  ctx.fillStyle = cg;
  ctx.fill();

  // SPECIAL: STRIPED HORIZONTAL / VERTICAL WHITE CANDY STRIPES!
  if (candy.special === 'striped-h' || candy.special === 'striped-v') {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    const offset = (t * 24) % 14;
    if (candy.special === 'striped-h') {
      for (let sy = -r * 1.4 + offset - 7; sy <= r * 1.4; sy += 14) {
        ctx.fillRect(-r * 1.4, sy, r * 2.8, 5.5);
      }
    } else {
      for (let sx = -r * 1.4 + offset - 7; sx <= r * 1.4; sx += 14) {
        ctx.fillRect(sx, -r * 1.4, 5.5, r * 2.8);
      }
    }
    ctx.restore();
  }

  // Crisp 2000s dark ink outline
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = '#1b2234';
  ctx.stroke();

  // Glossy specular highlight shine
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.3, -r * 0.34, r * 0.34, r * 0.17, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.arc(r * 0.25, r * 0.32, r * 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Subtle green leaf on strawberry (id 0)
  if (info.shape === 'berry') {
    ctx.fillStyle = '#4ade80';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-4, -r * 0.86, 6, 3, -0.35, 0, Math.PI * 2);
    ctx.ellipse(4, -r * 0.86, 6, 3, 0.35, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }

  // Direction chevrons badge on Striped Candies for crystal clarity!
  if (candy.special === 'striped-h' || candy.special === 'striped-v') {
    ctx.fillStyle = '#1b2234';
    if (candy.special === 'striped-h') {
      ctx.beginPath();
      ctx.moveTo(-r * 0.92, 0); ctx.lineTo(-r * 0.55, -5); ctx.lineTo(-r * 0.55, 5); ctx.closePath();
      ctx.moveTo(r * 0.92, 0);  ctx.lineTo(r * 0.55, -5);  ctx.lineTo(r * 0.55, 5);  ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.92); ctx.lineTo(-5, -r * 0.55); ctx.lineTo(5, -r * 0.55); ctx.closePath();
      ctx.moveTo(0, r * 0.92);  ctx.lineTo(-5, r * 0.55);  ctx.lineTo(5, r * 0.55);  ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();
}

// Draw Sugar Lattice Cage (Lồng Đường khóa kẹo!) over locked cells
function drawSugarLockOverlay(r, c) {
  const x = BOARD_PAD + c * CELL_SIZE;
  const y = BOARD_PAD + r * CELL_SIZE;
  const pad = 6;
  const w = CELL_SIZE - pad * 2;
  const h = CELL_SIZE - pad * 2;

  ctx.save();
  // Diagonal crisscross caramel-gold sugar bars
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.moveTo(x + pad + 4, y + pad + 4); ctx.lineTo(x + CELL_SIZE - pad - 4, y + CELL_SIZE - pad - 4);
  ctx.moveTo(x + CELL_SIZE - pad - 4, y + pad + 4); ctx.lineTo(x + pad + 4, y + CELL_SIZE - pad - 4);
  ctx.stroke();

  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(x + pad + 4, y + pad + 4); ctx.lineTo(x + CELL_SIZE - pad - 4, y + CELL_SIZE - pad - 4);
  ctx.moveTo(x + CELL_SIZE - pad - 4, y + pad + 4); ctx.lineTo(x + pad + 4, y + CELL_SIZE - pad - 4);
  ctx.stroke();

  // Outer lattice frame
  roundRectPath(ctx, x + pad, y + pad, w, h, 10);
  ctx.lineWidth = 5.5;
  ctx.strokeStyle = '#1b2234';
  ctx.stroke();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#fef08a';
  ctx.stroke();

  // Mini golden padlock badge at bottom-right
  const lx = x + CELL_SIZE - 14;
  const ly = y + CELL_SIZE - 14;
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(lx, ly - 5, 4.5, Math.PI, 0);
  ctx.stroke();
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(lx, ly - 5, 4.5, Math.PI, 0);
  ctx.stroke();

  roundRectPath(ctx, lx - 6.5, ly - 4.5, 13, 10.5, 3);
  ctx.fillStyle = '#facc15';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#1b2234';
  ctx.stroke();

  ctx.fillStyle = '#1b2234';
  ctx.beginPath();
  ctx.arc(lx, ly + 0.5, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFX() {
  // Laser stripe beams & rainbow lightning bolts
  for (let i = 0; i < beams.length; i++) {
    const b = beams[i];
    const alpha = Math.max(0, b.life / b.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    if (b.kind === 'lightning') {
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      const segs = 5;
      for (let s = 1; s < segs; s++) {
        const u = s / segs;
        const jx = (Math.random() - 0.5) * 18;
        const jy = (Math.random() - 0.5) * 18;
        ctx.lineTo(b.x1 + (b.x2 - b.x1) * u + jx, b.y1 + (b.y2 - b.y1) * u + jy);
      }
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = b.width * 0.42;
      ctx.stroke();
    } else {
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width * alpha;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = b.width * 0.4 * alpha;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Particles
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.kind === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 4.5 * alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'star') {
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      ctx.rotate(game.worldTime * 8);
      ctx.fillRect(-p.r, -p.r * 0.35, p.r * 2, p.r * 0.7);
      ctx.fillRect(-p.r * 0.35, -p.r, p.r * 0.7, p.r * 2);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Floating score popups
  for (let i = 0; i < popups.length; i++) {
    const pop = popups[i];
    ctx.save();
    ctx.globalAlpha = Math.min(1, (pop.life / pop.maxLife) * 1.8);
    drawSoftText(pop.text, pop.x, pop.y, '800 18px "Coiny", "Baloo 2", sans-serif', pop.color, 'center');
    ctx.restore();
  }

  // Comic starbursts ("NGỌT LỊM!", "SIÊU THẦN KẸO!!")
  for (let i = 0; i < starbursts.length; i++) {
    const s = starbursts[i];
    const alpha = Math.min(1, (s.life / s.maxLife) * 2.1);
    const pop = 1 + Math.sin(Math.min(1, (1 - s.life / s.maxLife) * 4) * Math.PI) * 0.2;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot);
    ctx.scale(s.scale * pop, s.scale * pop);

    ctx.beginPath();
    const spikes = 12;
    for (let k = 0; k < spikes * 2; k++) {
      const rad = k % 2 === 0 ? 34 : 21;
      const ang = (Math.PI * k) / spikes;
      const px = Math.cos(ang) * rad * 1.9;
      const py = Math.sin(ang) * rad * 0.85;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = '#ffe600';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1b2234';
    ctx.stroke();

    drawSoftText(s.text, 0, 1, '800 15px "Coiny", "Baloo 2", sans-serif', '#dc2626', 'center');
    ctx.restore();
  }
}

function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const bg = ctx.createRadialGradient(canvas.width * 0.5, canvas.height * 0.35, 20, canvas.width * 0.5, canvas.height * 0.5, Math.max(canvas.width, canvas.height) * 0.7);
  bg.addColorStop(0, '#581c87');
  bg.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.translate(renderOffX, renderOffY);
  ctx.scale(renderScale, renderScale);

  if (game.shakeTimer > 0 && game.shakeMag > 0) {
    ctx.translate((Math.random() - 0.5) * game.shakeMag * 2, (Math.random() - 0.5) * game.shakeMag * 2);
  }

  drawBoardTiles();

  // Clip candy fall neatly inside board frame
  ctx.save();
  roundRectPath(ctx, BOARD_PAD - 4, BOARD_PAD - 4, GRID_SIZE * CELL_SIZE + 8, GRID_SIZE * CELL_SIZE + 8, 14);
  ctx.clip();

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const cell = game.grid[r][c];
      if (!cell) continue;
      const isHinted = game.hintPair && ((game.hintPair[0].r === r && game.hintPair[0].c === c) || (game.hintPair[1].r === r && game.hintPair[1].c === c));
      drawCandySprite(cell, isHinted);
      if (game.locked[r][c] > 0) {
        drawSugarLockOverlay(r, c);
      }
    }
  }
  ctx.restore();

  drawFX();
  ctx.restore();
}
