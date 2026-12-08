'use strict';

/* =======================================================================
   8. 2000s FLASH CARTOON RENDERER (FLAPPY-BOY & BOMBERMAN COMEDY STYLE)
   ======================================================================= */
function drawJaggedArc(x1, y1, x2, y2, color, width, jitter) {
  const dx = x2 - x1, dy = y2 - y1;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const segs = Math.min(14, Math.max(4, Math.floor(dist / 22)));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    ctx.lineTo(x1 + dx * t + (Math.random() - 0.5) * jitter, y1 + dy * t + (Math.random() - 0.5) * jitter);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// Ultra-fast cached 12V Battery Sprite (1 drawImage instead of 15 paths!)
function drawBatteryIcon(x, y, scale = 1, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.drawImage(batterySprite, -28, -30, 56, 56);
  ctx.restore();
}

function rebuildBgCache(chapIdx) {
  cachedBgChapter = chapIdx;
  const chap = CHAPTERS[chapIdx - 1] || CHAPTERS[0];
  const bctx = bgCtx;

  const bg = bctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, chap.sky[0]);
  bg.addColorStop(0.58, chap.sky[1]);
  bg.addColorStop(1, chap.sky[2]);
  bctx.fillStyle = bg;
  bctx.fillRect(0, 0, W, H);

  // Upper-right Celestial Landmark per Chapter (7 Chapters, cached once!)
  bctx.save();
  bctx.translate(W - 96, 76);
  if (chapIdx === 7) {
    // Golden Cosmic Crown Planet!
    bctx.strokeStyle = 'rgba(244, 114, 182, 0.6)';
    bctx.lineWidth = 6;
    bctx.beginPath(); bctx.ellipse(0, 0, 58, 16, -0.28, 0, Math.PI * 2); bctx.stroke();
    bctx.fillStyle = '#fde047';
    bctx.beginPath(); bctx.arc(0, 0, 26, 0, Math.PI * 2); bctx.fill();
    bctx.fillStyle = '#f472b6';
    bctx.beginPath(); bctx.arc(-8, -7, 7, 0, Math.PI * 2); bctx.fill();
  } else if (chapIdx === 6) {
    // Frosted Ice Snowflake Moon!
    bctx.fillStyle = 'rgba(186, 230, 253, 0.24)';
    bctx.beginPath(); bctx.arc(0, 0, 48, 0, Math.PI * 2); bctx.fill();
    bctx.fillStyle = '#e0f2fe';
    bctx.beginPath(); bctx.arc(0, 0, 26, 0, Math.PI * 2); bctx.fill();
    bctx.strokeStyle = '#38bdf8'; bctx.lineWidth = 2.5;
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI) / 3;
      bctx.beginPath();
      bctx.moveTo(Math.cos(a) * -18, Math.sin(a) * -18);
      bctx.lineTo(Math.cos(a) * 18, Math.sin(a) * 18);
      bctx.stroke();
    }
  } else if (chapIdx === 5) {
    // Glowing Charcoal Ember Sun!
    bctx.fillStyle = 'rgba(251, 146, 60, 0.28)';
    bctx.beginPath(); bctx.arc(0, 0, 52, 0, Math.PI * 2); bctx.fill();
    bctx.fillStyle = '#fb923c';
    bctx.beginPath(); bctx.arc(0, 0, 30, 0, Math.PI * 2); bctx.fill();
    bctx.fillStyle = '#fef08a';
    bctx.beginPath(); bctx.arc(0, 0, 18, 0, Math.PI * 2); bctx.fill();
  } else if (chapIdx === 4) {
    bctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    bctx.lineWidth = 5;
    bctx.beginPath(); bctx.ellipse(0, 0, 52, 14, -0.25, 0, Math.PI * 2); bctx.stroke();
    bctx.fillStyle = '#fef08a';
    bctx.beginPath(); bctx.ellipse(0, 0, 22, 27, 0, 0, Math.PI * 2); bctx.fill();
    bctx.fillStyle = '#f97316';
    bctx.beginPath(); bctx.arc(-6, -6, 6, 0, Math.PI * 2); bctx.fill();
  } else if (chapIdx === 3) {
    bctx.fillStyle = 'rgba(251, 146, 60, 0.25)';
    bctx.beginPath(); bctx.arc(0, 0, 48, 0, Math.PI * 2); bctx.fill();
    bctx.fillStyle = '#fde047';
    bctx.beginPath(); bctx.arc(0, 0, 28, 0, Math.PI * 2); bctx.fill();
  } else {
    bctx.fillStyle = chapIdx === 2 ? 'rgba(56, 232, 255, 0.2)' : 'rgba(254, 240, 138, 0.16)';
    bctx.beginPath(); bctx.arc(0, 0, 44, 0, Math.PI * 2); bctx.fill();
    bctx.fillStyle = chapIdx === 2 ? '#bae6fd' : '#fef08a';
    bctx.beginPath(); bctx.arc(0, 0, 25, 0, Math.PI * 2); bctx.fill();
    bctx.fillStyle = chap.sky[0];
    bctx.beginPath(); bctx.arc(10, -5, 22, 0, Math.PI * 2); bctx.fill();
  }
  bctx.restore();

  // Bottom Chapter Skyline (7 Chapters, cached once!)
  if (chapIdx === 2) {
    bctx.strokeStyle = '#0f172a';
    bctx.lineWidth = 3;
    for (let px = 110; px < W; px += 220) {
      bctx.beginPath();
      bctx.moveTo(px - 18, H); bctx.lineTo(px, H - 82); bctx.lineTo(px + 18, H);
      bctx.moveTo(px - 26, H - 56); bctx.lineTo(px + 26, H - 56);
      bctx.moveTo(px - 20, H - 36); bctx.lineTo(px + 20, H - 36);
      bctx.stroke();
    }
    bctx.strokeStyle = 'rgba(56, 232, 255, 0.35)';
    bctx.lineWidth = 2;
    bctx.beginPath();
    for (let px = 0; px < W; px += 220) {
      bctx.moveTo(px, H - 56);
      bctx.quadraticCurveTo(px + 110, H - 32, px + 220, H - 56);
    }
    bctx.stroke();
  } else if (chapIdx === 3) {
    for (let i = 0; i < state.houses.length; i++) {
      const hs = state.houses[i];
      const y = H - hs.h * 0.85;
      bctx.fillStyle = '#3b0764';
      bctx.fillRect(hs.x, y, hs.w, hs.h);
    }
    bctx.strokeStyle = 'rgba(254, 240, 138, 0.45)';
    bctx.lineWidth = 2;
    bctx.beginPath();
    bctx.moveTo(0, H - 48); bctx.quadraticCurveTo(W / 2, H - 24, W, H - 48);
    bctx.stroke();
    for (let lx = 50; lx < W; lx += 90) {
      bctx.fillStyle = lx % 180 === 50 ? '#ef4444' : '#facc15';
      bctx.beginPath(); bctx.ellipse(lx, H - 38 + Math.sin(lx) * 5, 7, 10, 0, 0, Math.PI * 2); bctx.fill();
    }
  } else if (chapIdx === 4) {
    bctx.fillStyle = '#0f0a2e';
    bctx.beginPath();
    bctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 60) {
      bctx.lineTo(x, H - 22 - Math.abs(Math.sin(x * 0.02)) * 28);
    }
    bctx.lineTo(W, H);
    bctx.closePath();
    bctx.fill();
  } else if (chapIdx === 5) {
    // Lò Nướng Than Hoa: mái tôn quán nhậu + ống khói + ánh than đỏ rực!
    for (let i = 0; i < state.houses.length; i++) {
      const hs = state.houses[i];
      const y = H - hs.h * 0.9;
      bctx.fillStyle = '#431407';
      bctx.fillRect(hs.x, y, hs.w, hs.h);
      if (i % 3 === 0) {
        bctx.fillStyle = '#290d05';
        bctx.fillRect(hs.x + 10, y - 16, 10, 16);
        bctx.fillStyle = 'rgba(251, 146, 60, 0.35)';
        bctx.beginPath(); bctx.arc(hs.x + 15, y - 22, 9, 0, Math.PI * 2); bctx.fill();
      }
    }
    bctx.fillStyle = 'rgba(251, 146, 60, 0.25)';
    bctx.fillRect(0, H - 18, W, 18);
  } else if (chapIdx === 6) {
    // Tủ Lạnh Đông Đá: núi băng nhọn & nhũ đá lấp lánh!
    bctx.fillStyle = '#082f49';
    bctx.beginPath();
    bctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 45) {
      bctx.lineTo(x, H - 20 - ((x % 90 === 0) ? 42 : 16));
    }
    bctx.lineTo(W, H);
    bctx.closePath();
    bctx.fill();
    bctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
    bctx.lineWidth = 2;
    bctx.stroke();
  } else if (chapIdx === 7) {
    // Thiên Hà Gà Đại Đế: dãy núi pha lê neon tím hồng!
    bctx.fillStyle = '#1e0638';
    bctx.beginPath();
    bctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 50) {
      bctx.lineTo(x, H - 24 - Math.abs(Math.sin(x * 0.032)) * 38);
    }
    bctx.lineTo(W, H);
    bctx.closePath();
    bctx.fill();
    bctx.strokeStyle = 'rgba(244, 114, 182, 0.5)';
    bctx.lineWidth = 2.5;
    bctx.stroke();
  } else {
    for (let i = 0; i < state.houses.length; i++) {
      const hs = state.houses[i];
      const y = H - hs.h;
      bctx.fillStyle = '#0f2247';
      bctx.fillRect(hs.x, y, hs.w, hs.h);
      if (hs.slanted) {
        bctx.beginPath();
        bctx.moveTo(hs.x - 2, y); bctx.lineTo(hs.x + hs.w * 0.5, y - 10); bctx.lineTo(hs.x + hs.w + 2, y);
        bctx.closePath(); bctx.fill();
      }
      bctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
      for (let wy = y + 8; wy < H - 10; wy += 15) {
        bctx.fillRect(hs.x + 7, wy, 5, 7);
        if (hs.w > 46) bctx.fillRect(hs.x + hs.w - 13, wy, 5, 7);
      }
    }
  }
}

function drawBackground() {
  const chapIdx = getChapterForStage(state.stage);
  if (cachedBgChapter !== chapIdx) rebuildBgCache(chapIdx);

  ctx.drawImage(bgCache, 0, 0);

  // Twinkling Stars (fast fillRect batch — zero arc/path overhead!)
  ctx.fillStyle = chapIdx === 7 ? 'rgba(245, 208, 254, 0.85)'
    : chapIdx === 6 ? 'rgba(186, 230, 253, 0.85)'
    : chapIdx === 5 ? 'rgba(254, 215, 170, 0.82)'
    : chapIdx === 4 ? 'rgba(216, 180, 254, 0.8)'
    : 'rgba(255, 250, 210, 0.8)';
  for (let i = 0; i < state.stars.length; i++) {
    const s = state.stars[i];
    const sz = s.r * (1.2 + 0.45 * Math.sin(state.time * 4 + s.twinkle));
    ctx.fillRect(s.x, s.y, sz, sz);
  }
}

// Ultra-fast cached Yellow Dép Tông Lào Sprite (ZERO per-frame gradient!)
function drawYellowFlipFlop(x, y, scale = 1, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.drawImage(sandalSprite, -22.5, -32.5, 45, 65);
  ctx.restore();
}

// Hero: Spiky-Haired Flappy-Boy riding a Homemade Rice-Cooker Rocket Craft!
function drawPlayer() {
  const pl = state.player;
  const isShocked = pl.shockTimer > 0;
  if (!isShocked && pl.invuln > 0 && Math.floor(state.time * 18) % 2 === 0) return;

  const jx = isShocked ? (Math.random() - 0.5) * 10 : 0;
  const jy = isShocked ? (Math.random() - 0.5) * 10 : 0;
  const showXRay = isShocked && Math.floor(state.time * 28) % 2 === 0;

  ctx.save();
  ctx.translate(pl.x + jx, pl.y + jy);

  const flameH = 14 + Math.sin(state.time * 36) * 6;
  ctx.fillStyle = '#ff5722';
  ctx.beginPath();
  ctx.moveTo(-12, 18); ctx.lineTo(0, 18 + flameH); ctx.lineTo(12, 18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffeb3b';
  ctx.beginPath();
  ctx.moveTo(-6, 18); ctx.lineTo(0, 16 + flameH * 0.65); ctx.lineTo(6, 18); ctx.closePath(); ctx.fill();

  if (showXRay) {
    ctx.fillStyle = '#09152b';
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -4, 24, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, -10, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#09152b';
    ctx.beginPath(); ctx.arc(-3.5, -10, 2.5, 0, Math.PI * 2); ctx.arc(3.5, -10, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7df9ff'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(0, 14);
    ctx.moveTo(-9, 4); ctx.lineTo(9, 4);
    ctx.moveTo(-7, 10); ctx.lineTo(7, 10);
    ctx.stroke();
    drawJaggedArc(-26, -16, 26, 14, '#fff04d', 2.5, 8);
    ctx.restore();
    return;
  }

  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.8;

  ctx.fillStyle = (WEAPON_META[pl.weaponType] || WEAPON_META.spread).color;
  ctx.beginPath();
  ctx.moveTo(-14, 0); ctx.lineTo(-32, 16); ctx.lineTo(-14, 16); ctx.closePath();
  ctx.moveTo(14, 0); ctx.lineTo(32, 16); ctx.lineTo(14, 16); ctx.closePath();
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(-26, 2, 5, 12); ctx.strokeRect(-26, 2, 5, 12);
  ctx.fillRect(21, 2, 5, 12); ctx.strokeRect(21, 2, 5, 12);

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(-18, -6, 36, 26, 10);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ff6b2b';
  ctx.fillRect(-17, 4, 34, 7);
  ctx.strokeRect(-17, 4, 34, 7);

  ctx.fillStyle = '#ffdbac';
  ctx.beginPath();
  ctx.arc(0, -14, 13, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(-12, -16); ctx.lineTo(-15, -27); ctx.lineTo(-5, -23);
  ctx.lineTo(0, -32); ctx.lineTo(6, -23); ctx.lineTo(14, -27); ctx.lineTo(13, -16);
  ctx.quadraticCurveTo(0, -21, -12, -16);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.roundRect(-9, -18, 8, 6, 2);
  ctx.roundRect(1, -18, 8, 6, 2);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.arc(0, 7, 3.5, 0, Math.PI * 2);
  ctx.fill();

  if (pl.hp < pl.maxHp) {
    const frac = Math.max(0, pl.hp / pl.maxHp);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-20, 26, 40, 6);
    ctx.fillStyle = frac <= 0.3 ? '#ff3b30' : frac <= 0.6 ? '#facc15' : '#22c55e';
    ctx.fillRect(-19, 27, 38 * frac, 4);
  }

  ctx.restore();
}

// Ally Wingman Bot Drones (Mini Rice-Cooker Auto-Turret!)
function drawDrones() {
  for (let i = 0; i < state.drones.length; i++) {
    const dr = state.drones[i];
    ctx.save();
    ctx.translate(dr.x, dr.y);
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.2;

    ctx.fillStyle = '#38e8ff';
    ctx.beginPath();
    ctx.moveTo(-5, 11); ctx.lineTo(0, 18 + Math.sin(state.time * 32) * 3); ctx.lineTo(5, 11);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath(); ctx.roundRect(-8, -5, 16, 7, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(-3.5, -1.5, 2, 0, Math.PI * 2); ctx.arc(3.5, -1.5, 2, 0, Math.PI * 2); ctx.fill();

    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, -17); ctx.stroke();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath(); ctx.arc(0, -18, 2.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    const frac = Math.max(0, dr.life / dr.maxLife);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-11, 14, 22, 4);
    ctx.fillStyle = frac < 0.25 ? '#ef4444' : '#38e8ff';
    ctx.fillRect(-10, 15, 20 * frac, 2);
    ctx.restore();
  }
}

// Hilarious 2000s Cartoon Chickens (12 distinct types + Electrocuted X-Ray!)
function drawChicken(en) {
  const flap = Math.sin(state.time * 16 + en.phase) * 7;
  const shocked = en.shockTimer > 0;
  ctx.save();
  ctx.translate(
    en.x + (shocked ? (Math.random() - 0.5) * 9 : 0),
    en.y + (shocked ? (Math.random() - 0.5) * 7 : 0)
  );
  if (en.diveState === 'dive') ctx.rotate(Math.atan2(en.vy, en.vx) - Math.PI / 2);

  const r = en.r;
  const flash = en.hitFlash > 0;

  if (shocked && Math.floor(state.time * 28) % 2 === 0) {
    ctx.fillStyle = 'rgba(56, 232, 255, 0.35)';
    ctx.beginPath(); ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#09152b';
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(-r * 0.95, flap * 0.6, 11, 7, -0.45, 0, Math.PI * 2);
    ctx.ellipse(r * 0.95, flap * 0.6, 11, 7, 0.45, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.88, r * 0.92, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath(); ctx.arc(0, -6, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#09152b';
    ctx.beginPath(); ctx.arc(-3.5, -6, 2.4, 0, Math.PI * 2); ctx.arc(3.5, -6, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 3); ctx.lineTo(0, 14);
    ctx.moveTo(-7, 6); ctx.lineTo(7, 6);
    ctx.moveTo(-6, 10.5); ctx.lineTo(6, 10.5);
    ctx.stroke();
    drawJaggedArc(-r * 1.1, -r * 0.6, r * 1.1, r * 0.6, '#fff04d', 2.4, 9);
    ctx.restore();
    return;
  }

  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.6;

  if (en.diveState === 'warn') {
    ctx.fillStyle = '#ff3b30';
    ctx.font = '800 22px Coiny, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, -r - 12);
  }

  const t = en.type;
  const wingCol = flash ? '#ffffff'
    : t === 'taser' ? '#60a5fa'
    : t === 'armored' ? '#f59e0b'
    : t === 'ninja' ? '#dc2626'
    : t === 'poop' ? '#a3e635'
    : t === 'cyborg' ? '#94a3b8'
    : t === 'toxic' ? '#9333ea'
    : t === 'pyro' ? '#ea580c'
    : t === 'frost' ? '#38bdf8'
    : t === 'shield' ? '#14b8a6'
    : t === 'bomber' ? '#f43f5e'
    : '#f1f5f9';
  ctx.fillStyle = wingCol;
  ctx.beginPath();
  ctx.ellipse(-r * 0.95, flap * 0.4, 11, 7, -0.35, 0, Math.PI * 2);
  ctx.ellipse(r * 0.95, flap * 0.4, 11, 7, 0.35, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Comb / Crest on head
  ctx.fillStyle = t === 'cyborg' || t === 'frost' ? '#38bdf8'
    : t === 'toxic' ? '#84cc16'
    : t === 'pyro' || t === 'bomber' ? '#facc15'
    : t === 'shield' ? '#2dd4bf'
    : '#ef4444';
  ctx.beginPath();
  ctx.arc(-5, -r * 0.95, 5, 0, Math.PI * 2);
  ctx.arc(1, -r * 1.05, 5.5, 0, Math.PI * 2);
  ctx.arc(7, -r * 0.92, 4.5, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Plump Body
  const bodyCol = flash ? '#ffffff'
    : t === 'taser' ? '#1e293b'
    : t === 'shades' ? '#fef08a'
    : t === 'armored' ? '#fed7aa'
    : t === 'ninja' ? '#fca5a5'
    : t === 'poop' ? '#d9f99d'
    : t === 'cyborg' ? '#cbd5e1'
    : t === 'toxic' ? '#d8b4fe'
    : t === 'pyro' ? '#fb923c'
    : t === 'frost' ? '#bae6fd'
    : t === 'shield' ? '#fef3c7'
    : t === 'bomber' ? '#ef4444'
    : '#ffffff';
  ctx.fillStyle = bodyCol;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.88, r * 0.92, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Special Variant Props (12 Chicken Types!)
  if (t === 'armored') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(0, -6, r * 0.92, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-5, -r - 4, 10, 6); ctx.strokeRect(-5, -r - 4, 10, 6);
  } else if (t === 'shades') {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.roundRect(-14, -9, 12, 8, 2); ctx.roundRect(2, -9, 12, 8, 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-11, -7, 4, 3); ctx.fillRect(5, -7, 4, 3);
  } else if (t === 'taser') {
    ctx.fillStyle = '#38e8ff';
    ctx.fillRect(-11, -8, 8, 5); ctx.fillRect(3, -8, 8, 5);
    if (Math.sin(state.time * 22 + en.phase) > 0) {
      drawJaggedArc(-r, 12, r, 12, '#38e8ff', 2.4, 6);
    }
  } else if (t === 'ninja') {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.roundRect(-r * 0.86, -13, r * 1.72, 7, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-6, -12, 12, 5); ctx.strokeRect(-6, -12, 12, 5);
    ctx.fillStyle = '#1b2234';
    ctx.beginPath(); ctx.arc(-6, -2, 2.8, 0, Math.PI * 2); ctx.arc(6, -2, 2.8, 0, Math.PI * 2); ctx.fill();
  } else if (t === 'poop') {
    ctx.strokeStyle = '#65a30d'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, -r - 6); ctx.quadraticCurveTo(-6, -r - 13, -11, -r - 18);
    ctx.moveTo(10, -r - 6);  ctx.quadraticCurveTo(14, -r - 13, 9, -r - 18);
    ctx.stroke();
    ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2.4;
    for (let ex = -7; ex <= 7; ex += 14) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(ex, -5, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1b2234';
      ctx.beginPath(); ctx.arc(ex + Math.sin(state.time * 12) * 1.6, -5, 2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (t === 'cyborg') {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.roundRect(-16, -10, 32, 9, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ef4444';
    const scanX = Math.sin(state.time * 10 + en.phase) * 8;
    ctx.fillRect(-13, -8, 26, 5);
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(scanX, -5.5, 2.6, 0, Math.PI * 2); ctx.fill();
  } else if (t === 'toxic') {
    ctx.fillStyle = '#581c87';
    ctx.beginPath(); ctx.ellipse(0, -14, r * 0.95, 5.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-14, -14); ctx.lineTo(2, -37); ctx.lineTo(14, -14); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#84cc16';
    ctx.fillRect(-12, -19, 24, 5); ctx.strokeRect(-12, -19, 24, 5);
    ctx.fillStyle = '#a3e635';
    ctx.beginPath(); ctx.arc(-7, -4, 4.5, 0, Math.PI * 2); ctx.arc(7, -4, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1b2234';
    ctx.beginPath(); ctx.arc(-7, -4, 1.8, 0, Math.PI * 2); ctx.arc(7, -4, 1.8, 0, Math.PI * 2); ctx.fill();
  } else if (t === 'pyro') {
    // MỚI 1: Gà Phun Lửa Ớt Hiểm — mào lửa rực & lông mày giận dữ!
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(-11, -15); ctx.lineTo(-5, -34); ctx.lineTo(0, -22);
    ctx.lineTo(5, -36); ctx.lineTo(11, -15); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(-7, -4, 4.6, 0, Math.PI * 2); ctx.arc(7, -4, 4.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath(); ctx.arc(-7, -4, 2, 0, Math.PI * 2); ctx.arc(7, -4, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-12, -10); ctx.lineTo(-2, -7); ctx.moveTo(12, -10); ctx.lineTo(2, -7); ctx.stroke();
  } else if (t === 'frost') {
    // MỚI 2: Gà Băng Giá — vương miện băng nhọn & đôi mắt xanh lạnh!
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.moveTo(-14, -14); ctx.lineTo(-9, -30); ctx.lineTo(-3, -18);
    ctx.lineTo(0, -33); ctx.lineTo(4, -18); ctx.lineTo(10, -30); ctx.lineTo(14, -14);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath(); ctx.arc(-7, -4, 4.6, 0, Math.PI * 2); ctx.arc(7, -4, 4.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-7, -4, 1.8, 0, Math.PI * 2); ctx.arc(7, -4, 1.8, 0, Math.PI * 2); ctx.fill();
  } else if (t === 'shield') {
    // MỚI 3: Gà Khiên Nồi — mũ hiệp sĩ + vung khiên năng lượng sáng phía trước!
    ctx.fillStyle = '#0d9488';
    ctx.beginPath(); ctx.arc(0, -6, r * 0.88, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-7, -4, 4.5, 0, Math.PI * 2); ctx.arc(7, -4, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1b2234';
    ctx.beginPath(); ctx.arc(-7, -4, 2, 0, Math.PI * 2); ctx.arc(7, -4, 2, 0, Math.PI * 2); ctx.fill();
    if (en.shieldHp > 0) {
      ctx.strokeStyle = '#38e8ff';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 3, r + 5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 3, r + 5, 0.22 * Math.PI, 0.78 * Math.PI); ctx.stroke();
      ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 2.6;
    }
  } else if (t === 'bomber') {
    // MỚI 4: Gà Pháo Hoa Cảm Tử — đai pháo Tết & ngòi nổ xẹt tia lửa trên đầu!
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-r * 0.8, 0, r * 1.6, 8); ctx.strokeRect(-r * 0.8, 0, r * 1.6, 8);
    ctx.beginPath(); ctx.moveTo(0, -r); ctx.quadraticCurveTo(8, -r - 10, 12, -r - 14); ctx.stroke();
    ctx.fillStyle = Math.floor(state.time * 24) % 2 === 0 ? '#fef08a' : '#ff5722';
    ctx.beginPath(); ctx.arc(13, -r - 14, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-7, -6, 5.2, 0, Math.PI * 2); ctx.arc(7, -6, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1b2234';
    ctx.beginPath(); ctx.arc(-7, -6, 2.2, 0, Math.PI * 2); ctx.arc(7, -6, 2.2, 0, Math.PI * 2); ctx.fill();
  } else {
    for (let ex = -7; ex <= 7; ex += 14) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(ex, -5, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1b2234';
      ctx.beginPath(); ctx.arc(ex, -4, 2.3, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Golden Beak
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.moveTo(-6, 4); ctx.lineTo(6, 4); ctx.lineTo(0, 13); ctx.closePath();
  ctx.fill(); ctx.stroke();

  if (shocked) {
    drawJaggedArc(-r, -6, r, 8, '#38e8ff', 2.5, 8);
  }

  // Tiny HP / Shield bar
  if (en.shieldHp > 0 && en.shieldHp < en.maxShieldHp) {
    const bw = 34;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-bw / 2, r + 9, bw, 5);
    ctx.fillStyle = '#38e8ff';
    ctx.fillRect(-bw / 2 + 1, r + 10, (bw - 2) * Math.max(0, en.shieldHp / en.maxShieldHp), 3);
  } else if (en.hp < en.maxHp) {
    const bw = 32;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-bw / 2, r + 5, bw, 5);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(-bw / 2 + 1, r + 6, (bw - 2) * Math.max(0, en.hp / en.maxHp), 3);
  }

  ctx.restore();
}

// BOSS RENDERER (14 Distinct Bosses across 7 Chapters!)
function drawBoss() {
  const b = state.boss;
  if (!b || !b.alive) return;

  const bk = b.kind;
  const beams = b.laserXs || [b.x];
  if (b.laserWarn > 0) {
    ctx.save();
    const warnCol = (bk === 'grill_boss' || bk === 'chili_boss') ? '251, 146, 60'
      : (bk === 'fridge_boss' || bk === 'frost_boss') ? '186, 230, 253'
      : '56, 232, 255';
    for (let i = 0; i < beams.length; i++) {
      const lx = beams[i];
      ctx.fillStyle = `rgba(${warnCol}, ${0.18 + Math.sin(state.time * 30) * 0.12})`;
      ctx.fillRect(lx - 26, b.y, 52, H - b.y);
      ctx.strokeStyle = '#fff04d';
      ctx.setLineDash([10, 8]);
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(lx, b.y); ctx.lineTo(lx, H); ctx.stroke();
    }
    ctx.restore();
  } else if (b.laserActive > 0) {
    ctx.save();
    const beamCol = (bk === 'emperor' || bk === 'chili_boss' || bk === 'grill_boss') ? 'rgba(255, 59, 48, 0.72)'
      : (bk === 'omega_boss') ? 'rgba(244, 114, 182, 0.76)'
      : (bk === 'frost_boss' || bk === 'fridge_boss') ? 'rgba(125, 211, 252, 0.78)'
      : 'rgba(56, 232, 255, 0.72)';
    for (let i = 0; i < beams.length; i++) {
      const lx = beams[i];
      ctx.fillStyle = beamCol;
      ctx.fillRect(lx - 26, b.y, 52, H - b.y);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(lx - 9, b.y, 18, H - b.y);
      drawJaggedArc(lx, b.y, lx, H, '#fff04d', 4.2, 20);
    }
    ctx.restore();
  }

  const hpPct = b.hp / b.maxHp;
  const enraged = hpPct < 0.32;
  const flap = Math.sin(state.time * (enraged ? 24 : 13)) * 14;

  const bossShocked = b.shockTimer > 0;
  ctx.save();
  ctx.translate(
    b.x + (bossShocked ? (Math.random() - 0.5) * 11 : 0),
    b.y + (bossShocked ? (Math.random() - 0.5) * 9 : 0)
  );
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 3.6;

  if (bk === 'miniboss') {
    ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : '#64748b';
    ctx.beginPath();
    ctx.ellipse(-62, flap * 0.4, 26, 16, -0.3, 0, Math.PI * 2);
    ctx.ellipse(62, flap * 0.4, 26, 16, 0.3, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : (enraged ? '#f97316' : '#cbd5e1');
    ctx.beginPath(); ctx.roundRect(-54, -48, 108, 96, 28); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(0, -34, 48, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -82); ctx.lineTo(0, -96); ctx.stroke();
    ctx.fillStyle = enraged ? '#ff3b30' : '#fef08a';
    ctx.beginPath(); ctx.arc(0, -98, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.roundRect(-36, -12, 72, 20, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = enraged ? '#ff3b30' : '#38e8ff';
    ctx.beginPath(); ctx.arc(Math.sin(state.time * 7) * 18, -2, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.moveTo(-14, 16); ctx.lineTo(14, 16); ctx.lineTo(0, 36); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (bk === 'volt_boss') {
    ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(-70, flap * 0.5, 30, 18, -0.35, 0, Math.PI * 2);
    ctx.ellipse(70, flap * 0.5, 30, 18, 0.35, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-58, -32, 16, 48); ctx.strokeRect(-58, -32, 16, 48);
    ctx.fillRect(42, -32, 16, 48); ctx.strokeRect(42, -32, 16, 48);
    ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : (enraged ? '#312e81' : '#1e293b');
    ctx.beginPath(); ctx.ellipse(0, 0, 58, 62, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.moveTo(0, -64); ctx.lineTo(-22, -28); ctx.lineTo(22, -28); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1b2234';
    ctx.font = '800 18px Coiny, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('⚡', 0, -40);
    ctx.fillStyle = enraged ? '#ff3b30' : '#38e8ff';
    ctx.fillRect(-26, -12, 18, 10); ctx.strokeRect(-26, -12, 18, 10);
    ctx.fillRect(8, -12, 18, 10); ctx.strokeRect(8, -12, 18, 10);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.moveTo(-14, 12); ctx.lineTo(14, 12); ctx.lineTo(0, 34); ctx.closePath(); ctx.fill(); ctx.stroke();
    drawJaggedArc(-64, -10, 64, -10, '#38e8ff', 2.8, 10);
  } else if (bk === 'tesla_boss') {
    ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : '#0284c7';
    ctx.beginPath(); ctx.roundRect(-64, -44, 128, 88, 18); ctx.fill(); ctx.stroke();
    for (let tx = -46; tx <= 46; tx += 92) {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(tx - 8, -74, 16, 32); ctx.strokeRect(tx - 8, -74, 16, 32);
      ctx.fillStyle = '#38e8ff';
      ctx.beginPath(); ctx.arc(tx, -80, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    drawJaggedArc(-46, -80, 46, -80, '#fef08a', 3.4, 12);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.roundRect(-38, -14, 76, 22, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = enraged ? '#ff3b30' : '#fef08a';
    ctx.fillRect(-26, -8, 16, 10); ctx.fillRect(10, -8, 16, 10);
    ctx.fillStyle = '#f97316';
    ctx.beginPath(); ctx.moveTo(-16, 16); ctx.lineTo(16, 16); ctx.lineTo(0, 40); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (bk === 'hotpot_boss') {
    ctx.fillStyle = '#65a30d';
    ctx.beginPath(); ctx.ellipse(0, -34, 56, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : '#ea580c';
    ctx.beginPath(); ctx.arc(0, -10, 62, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-64, -18, 128, 14); ctx.strokeRect(-64, -18, 128, 14);
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath(); ctx.arc(0, -44, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1b2234';
    ctx.beginPath(); ctx.arc(-9, -46, 4.5, 0, Math.PI * 2); ctx.arc(9, -46, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.beginPath(); ctx.moveTo(-8, -38); ctx.lineTo(8, -38); ctx.lineTo(0, -26); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (bk === 'shogun_boss') {
    ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : '#991b1b';
    ctx.beginPath();
    ctx.ellipse(-74, flap * 0.5, 32, 18, -0.35, 0, Math.PI * 2);
    ctx.ellipse(74, flap * 0.5, 32, 18, 0.35, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : '#dc2626';
    ctx.beginPath(); ctx.ellipse(0, 2, 62, 60, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(0, -44); ctx.lineTo(-48, -86); ctx.lineTo(-24, -44);
    ctx.lineTo(0, -56); ctx.lineTo(24, -44); ctx.lineTo(48, -86); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.arc(0, -22, 56, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.moveTo(-34, -14); ctx.lineTo(-8, -4); ctx.lineTo(-30, 4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(34, -14); ctx.lineTo(8, -4); ctx.lineTo(30, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.beginPath(); ctx.moveTo(-16, 12); ctx.lineTo(16, 12); ctx.lineTo(0, 36); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (bk === 'fortress_boss') {
    for (let ox = -66; ox <= 66; ox += 132) {
      ctx.fillStyle = '#334155';
      ctx.beginPath(); ctx.roundRect(ox - 14, -18, 28, 50, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#38e8ff';
      ctx.beginPath(); ctx.arc(ox, 28, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : '#64748b';
    ctx.beginPath(); ctx.ellipse(0, 0, 62, 74, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-58, -14, 116, 22); ctx.strokeRect(-58, -14, 116, 22);
    ctx.fillStyle = enraged ? '#ff3b30' : '#38e8ff';
    ctx.beginPath(); ctx.arc(0, -3, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(0, -3, 6, 0, Math.PI * 2); ctx.fill();
  } else if (bk === 'emperor') {
    for (let ox = -64; ox <= 64; ox += 128) {
      ctx.fillStyle = '#475569';
      ctx.beginPath(); ctx.roundRect(ox - 16, -24, 32, 54, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(ox, 26, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : (enraged ? '#ff3b30' : '#facc15');
    ctx.beginPath();
    ctx.ellipse(-92, flap * 0.45, 36, 22, -0.25, 0, Math.PI * 2);
    ctx.ellipse(92, flap * 0.45, 36, 22, 0.25, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : (enraged ? '#991b1b' : '#dc2626');
    ctx.beginPath(); ctx.ellipse(0, 0, 74, 68, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.ellipse(0, 14, 46, 36, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-48, -46); ctx.lineTo(-56, -86); ctx.lineTo(-22, -62);
    ctx.lineTo(0, -96); ctx.lineTo(22, -62); ctx.lineTo(56, -86); ctx.lineTo(48, -46);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#38e8ff';
    ctx.beginPath(); ctx.arc(0, -64, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-46, -24); ctx.lineTo(-4, -14); ctx.lineTo(-6, 4); ctx.lineTo(-44, 0); ctx.closePath();
    ctx.moveTo(46, -24);  ctx.lineTo(4, -14);  ctx.lineTo(6, 4);  ctx.lineTo(44, 0);  ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = enraged ? '#fef08a' : '#ff3b30';
    ctx.beginPath(); ctx.arc(-22, -10, 6, 0, Math.PI * 2); ctx.arc(22, -10, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.beginPath(); ctx.moveTo(-20, 12); ctx.lineTo(20, 12); ctx.lineTo(0, 42); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (enraged) drawJaggedArc(-78, 0, 78, 0, '#fef08a', 3, 14);
  } else if (bk === 'grill_boss') {
    // BOSS CHƯƠNG 5A: LÒ NƯỚNG GÀ THAN HOA!
    ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : '#334155';
    ctx.beginPath(); ctx.roundRect(-72, -32, 144, 72, 18); ctx.fill(); ctx.stroke();
    // Glowing charcoal grill grate!
    ctx.fillStyle = enraged ? '#ff3b30' : '#ea580c';
    ctx.beginPath(); ctx.roundRect(-60, -20, 120, 46, 10); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 3;
    for (let gx = -44; gx <= 44; gx += 22) {
      ctx.beginPath(); ctx.moveTo(gx, -20); ctx.lineTo(gx, 26); ctx.stroke();
    }
    // Angry roasted chicken head poking out top
    ctx.fillStyle = '#fb923c';
    ctx.beginPath(); ctx.arc(0, -48, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(-11, -50, 6, 0, Math.PI * 2); ctx.arc(11, -50, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.arc(-11, -50, 2.5, 0, Math.PI * 2); ctx.arc(11, -50, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.moveTo(-12, -38); ctx.lineTo(12, -38); ctx.lineTo(0, -22); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (bk === 'chili_boss') {
    // BOSS CHƯƠNG 5B: VUA GÀ NƯỚNG MUỐI ỚT (BỐC LỬA!)
    ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : '#f97316';
    ctx.beginPath();
    ctx.ellipse(-80, flap * 0.5, 34, 20, -0.3, 0, Math.PI * 2);
    ctx.ellipse(80, flap * 0.5, 34, 20, 0.3, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : (enraged ? '#b91c1c' : '#ea580c');
    ctx.beginPath(); ctx.ellipse(0, 0, 68, 64, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Giant Chili Crown Flame!
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(-40, -44); ctx.lineTo(-32, -88); ctx.lineTo(-10, -58);
    ctx.lineTo(0, -96); ctx.lineTo(12, -58); ctx.lineTo(34, -88); ctx.lineTo(40, -44);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.moveTo(-36, -18); ctx.lineTo(-8, -8); ctx.lineTo(-32, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(36, -18); ctx.lineTo(8, -8); ctx.lineTo(32, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.moveTo(-18, 14); ctx.lineTo(18, 14); ctx.lineTo(0, 42); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (bk === 'fridge_boss') {
    // BOSS CHƯƠNG 6A: TỦ LẠNH GÀ ĐÔNG ĐÁ!
    ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : '#e0f2fe';
    ctx.beginPath(); ctx.roundRect(-64, -66, 128, 124, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-62, -16, 124, 10); ctx.strokeRect(-62, -16, 124, 10);
    // Freezer handle & frost badge
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(42, -52, 8, 26); ctx.strokeRect(42, -52, 8, 26);
    ctx.fillRect(42, 6, 8, 34); ctx.strokeRect(42, 6, 8, 34);
    // Glowing icy eyes
    ctx.fillStyle = '#0c4a6e';
    ctx.beginPath(); ctx.roundRect(-42, -48, 72, 22, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = enraged ? '#ff3b30' : '#67e8f9';
    ctx.fillRect(-30, -42, 18, 10); ctx.fillRect(2, -42, 18, 10);
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath(); ctx.moveTo(-16, 12); ctx.lineTo(16, 12); ctx.lineTo(0, 38); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (bk === 'frost_boss') {
    // BOSS CHƯƠNG 6B: NỮ HOÀNG GÀ KEM ĐÁ!
    ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : '#7dd3fc';
    ctx.beginPath();
    ctx.ellipse(-82, flap * 0.45, 36, 20, -0.25, 0, Math.PI * 2);
    ctx.ellipse(82, flap * 0.45, 36, 20, 0.25, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : '#bae6fd';
    ctx.beginPath(); ctx.ellipse(0, 0, 68, 66, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Ice Crystal Tiara
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(-44, -44); ctx.lineTo(-34, -84); ctx.lineTo(-14, -56);
    ctx.lineTo(0, -96); ctx.lineTo(14, -56); ctx.lineTo(34, -84); ctx.lineTo(44, -44);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0c4a6e';
    ctx.beginPath(); ctx.arc(-20, -10, 10, 0, Math.PI * 2); ctx.arc(20, -10, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = enraged ? '#ff3b30' : '#e0f2fe';
    ctx.beginPath(); ctx.arc(-20, -10, 4.5, 0, Math.PI * 2); ctx.arc(20, -10, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.moveTo(-16, 12); ctx.lineTo(16, 12); ctx.lineTo(0, 38); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (bk === 'titan_boss') {
    // BOSS CHƯƠNG 7A: CHIẾN HẠM NỒI CƠM TITAN!
    for (let ox = -72; ox <= 72; ox += 144) {
      ctx.fillStyle = '#312e81';
      ctx.beginPath(); ctx.roundRect(ox - 16, -24, 32, 56, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f472b6';
      ctx.beginPath(); ctx.arc(ox, 28, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : '#4c1d95';
    ctx.beginPath(); ctx.roundRect(-64, -52, 128, 104, 30); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(0, -34, 56, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.roundRect(-44, -14, 88, 22, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = enraged ? '#ff3b30' : '#f472b6';
    ctx.beginPath(); ctx.arc(Math.sin(state.time * 9) * 24, -3, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#38e8ff';
    ctx.beginPath(); ctx.moveTo(-18, 18); ctx.lineTo(18, 18); ctx.lineTo(0, 42); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (bk === 'omega_boss') {
    // BOSS CUỐI MÀN 35: GÀ ĐẠI ĐẾ VÔ CỰC!
    // Glowing halo ring
    ctx.strokeStyle = enraged ? '#ff3b30' : '#f472b6';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(0, -6, 98, 28, Math.sin(state.time * 2) * 0.14, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 3.6;

    for (let ox = -70; ox <= 70; ox += 140) {
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath(); ctx.roundRect(ox - 16, -26, 32, 58, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(ox, 28, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : (enraged ? '#f43f5e' : '#fde047');
    ctx.beginPath();
    ctx.ellipse(-98, flap * 0.45, 38, 24, -0.25, 0, Math.PI * 2);
    ctx.ellipse(98, flap * 0.45, 38, 24, 0.25, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : (enraged ? '#701a75' : '#581c87');
    ctx.beginPath(); ctx.ellipse(0, 0, 78, 72, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.ellipse(0, 14, 48, 36, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Supreme Infinity Crown!
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(-54, -48); ctx.lineTo(-64, -92); ctx.lineTo(-26, -64);
    ctx.lineTo(0, -104); ctx.lineTo(26, -64); ctx.lineTo(64, -92); ctx.lineTo(54, -48);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f472b6';
    ctx.beginPath(); ctx.arc(0, -68, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Glowing cosmic visor
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-50, -24); ctx.lineTo(-4, -14); ctx.lineTo(-6, 6); ctx.lineTo(-48, 2); ctx.closePath();
    ctx.moveTo(50, -24);  ctx.lineTo(4, -14);  ctx.lineTo(6, 6);  ctx.lineTo(48, 2);  ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = enraged ? '#fef08a' : '#38e8ff';
    ctx.beginPath(); ctx.arc(-24, -9, 7, 0, Math.PI * 2); ctx.arc(24, -9, 7, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#fb923c';
    ctx.beginPath(); ctx.moveTo(-22, 12); ctx.lineTo(22, 12); ctx.lineTo(0, 44); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (enraged) drawJaggedArc(-86, 0, 86, 0, '#f472b6', 3.4, 16);
  } else {
    // BOSS CHƯƠNG 1B: ĐẠI CA GÀ TRỐNG KHỔNG LỒ!
    ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : (enraged ? '#fca5a5' : '#fef08a');
    ctx.beginPath();
    ctx.ellipse(-74, flap * 0.5, 32, 20, -0.3, 0, Math.PI * 2);
    ctx.ellipse(74, flap * 0.5, 32, 20, 0.3, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : (enraged ? '#ef4444' : '#ffffff');
    ctx.beginPath(); ctx.ellipse(0, 0, 68, 66, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(0, -18, 64, Math.PI * 1.04, Math.PI * 1.96); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(0, -54, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.roundRect(-42, -16, 36, 20, 5); ctx.roundRect(6, -16, 36, 20, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = enraged ? '#ff3b30' : '#38bdf8';
    ctx.fillRect(-35, -11, 14, 7); ctx.fillRect(13, -11, 14, 7);
    ctx.fillStyle = '#f97316';
    ctx.beginPath(); ctx.moveTo(-18, 12); ctx.lineTo(18, 12); ctx.lineTo(0, 38); ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  if (bossShocked) {
    ctx.fillStyle = 'rgba(56, 232, 255, 0.25)';
    ctx.beginPath(); ctx.arc(0, 0, b.r * 1.05, 0, Math.PI * 2); ctx.fill();
    drawJaggedArc(-b.r, -24, b.r, 24, '#38e8ff', 3.8, 16);
    drawJaggedArc(-b.r * 0.7, 32, b.r * 0.7, -32, '#fff04d', 2.6, 14);
  }

  ctx.restore();

  // Top Boss HP Bar
  const barW = 440;
  const bx = (W - barW) / 2;
  ctx.save();
  ctx.fillStyle = '#1b2234';
  ctx.beginPath(); ctx.roundRect(bx - 4, 12, barW + 8, 22, 999); ctx.fill();
  ctx.fillStyle = enraged ? '#ff3b30'
    : bk === 'omega_boss' ? '#ec4899'
    : bk === 'frost_boss' || bk === 'fridge_boss' ? '#38bdf8'
    : bk === 'emperor' ? '#eab308'
    : bk === 'volt_boss' || bk === 'titan_boss' ? '#6366f1'
    : bk === 'miniboss' ? '#0ea5e9'
    : '#f97316';
  ctx.beginPath(); ctx.roundRect(bx, 16, barW * Math.max(0, hpPct), 14, 999); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 12px Coiny, "Baloo 2", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${b.name || '🐔 ĐẠI CA GÀ TRỐNG'}: ${Math.ceil(hpPct * 100)}%`, W / 2, 23);
  ctx.restore();
}

function drawBulletsDropsAndRocks() {
  // 4 Xóm Trọ Obstacle Types
  for (let i = 0; i < state.rocks.length; i++) {
    const rk = state.rocks[i];
    ctx.save();
    ctx.translate(rk.x, rk.y);
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.6;
    ctx.rotate(rk.rot);
    if (rk.kind === 'electric_pole') {
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.roundRect(-18, -18, 36, 36, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1b2234';
      ctx.beginPath(); ctx.arc(-6, -4, 3.2, 0, Math.PI * 2); ctx.arc(6, -4, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-5, 6, 10, 5);
      if (Math.sin(state.time * 26 + rk.x) > -0.2) {
        drawJaggedArc(-24, -14, 24, 14, '#38e8ff', 2.4, 8);
      }
    } else if (rk.kind === 'ufo_pot') {
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.roundRect(-6, -6, 12, 12, 4); ctx.fill(); ctx.stroke();
    } else if (rk.kind === 'trash_barrel') {
      ctx.fillStyle = '#2563eb';
      ctx.beginPath(); ctx.roundRect(-20, -24, 40, 48, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-20, -7, 40, 14); ctx.strokeRect(-20, -7, 40, 14);
      ctx.fillStyle = '#1b2234';
      ctx.font = '800 10px Coiny, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('RÁC', 0, 1);
    } else {
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(-20, 8); ctx.lineTo(-16, -18); ctx.lineTo(6, -22);
      ctx.lineTo(22, -6); ctx.lineTo(18, 18); ctx.lineTo(-8, 20);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  // Player Bullets (8 weapons + Ally Bot bolts — ZERO ctx.save/restore on non-rotated bullets!)
  for (let i = 0; i < state.pBullets.length; i++) {
    const b = state.pBullets[i];
    const k = b.kind;
    if (k === 'spread') {
      ctx.fillStyle = '#ffeb3b';
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (k === 'laser') {
      ctx.fillStyle = '#38e8ff';
      ctx.strokeStyle = '#0369a1';
      ctx.lineWidth = 2;
      ctx.fillRect(b.x - 3.5, b.y - 13, 7, 25);
      ctx.strokeRect(b.x - 3.5, b.y - 13, 7, 25);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(b.x - 1.5, b.y - 10, 3, 18);
    } else if (k === 'plasma') {
      ctx.fillStyle = '#c084fc';
      ctx.strokeStyle = '#581c87';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(b.x - 2, b.y - 2, b.r * 0.42, 0, Math.PI * 2); ctx.fill();
    } else if (k === 'lightning') {
      // MỚI 1: Tia Sét Lan hình tia chớp zig-zag gọn nhẹ!
      ctx.strokeStyle = '#0891b2';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(b.x + 2, b.y - 13); ctx.lineTo(b.x - 4, b.y - 2);
      ctx.lineTo(b.x + 4, b.y + 1); ctx.lineTo(b.x - 2, b.y + 13);
      ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    } else if (k === 'flame') {
      // MỚI 2: Cầu Lửa Bếp Gas rực cháy!
      ctx.fillStyle = '#ea580c';
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(b.x, b.y - 1, b.r * 0.56, 0, Math.PI * 2); ctx.fill();
    } else if (k === 'boomerang') {
      // MỚI 3: Đĩa VCD 2000 xoay tít (1 lệnh drawImage từ offscreen sprite!)
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      ctx.drawImage(vcdSprite, -12, -12, 24, 24);
      ctx.restore();
    } else if (k === 'homing') {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI / 2);
      ctx.fillStyle = '#4ade80';
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -11); ctx.lineTo(5.5, 4); ctx.lineTo(0, 9); ctx.lineTo(-5.5, 4);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(0, 8, 3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (k === 'sandal_shot') {
      drawYellowFlipFlop(b.x, b.y, 0.44, state.time * 22 + (b.phase || 0));
    } else {
      // bot_bolt
      ctx.fillStyle = '#7df9ff';
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }

  // Enemy Bullets (optimized: direct draw for simple shapes, save/restore only when rotated!)
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < state.eBullets.length; i++) {
    const eb = state.eBullets[i];
    const k = eb.kind;
    if (k === 'egg') {
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath(); ctx.ellipse(eb.x, eb.y, 7, 9.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(eb.x - 2, eb.y - 3, 2, 0, Math.PI * 2); ctx.fill();
    } else if (k === 'volt') {
      ctx.fillStyle = '#38e8ff';
      ctx.beginPath(); ctx.arc(eb.x, eb.y, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff04d';
      ctx.beginPath(); ctx.arc(eb.x, eb.y, 4.2, 0, Math.PI * 2); ctx.fill();
    } else if (k === 'fire_orb') {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(eb.x, eb.y, eb.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(eb.x, eb.y, eb.r * 0.52, 0, Math.PI * 2); ctx.fill();
    } else if (k === 'ice_shard') {
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.moveTo(eb.x, eb.y - 9); ctx.lineTo(eb.x + 6, eb.y);
      ctx.lineTo(eb.x, eb.y + 9); ctx.lineTo(eb.x - 6, eb.y);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (k === 'ring_e') {
      ctx.fillStyle = '#f472b6';
      ctx.beginPath(); ctx.arc(eb.x, eb.y, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(eb.x, eb.y, 3.6, 0, Math.PI * 2); ctx.fill();
    } else if (k === 'spark_e') {
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(eb.x, eb.y, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(eb.x, eb.y, 3, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.save();
      ctx.translate(eb.x, eb.y);
      ctx.strokeStyle = '#1b2234';
      ctx.lineWidth = 2.2;
      if (k === 'poop' || k === 'poop_bomb') {
        if (k === 'poop_bomb') ctx.scale(1.35, 1.35);
        ctx.fillStyle = k === 'poop_bomb' ? '#65a30d' : '#854d0e';
        ctx.beginPath(); ctx.ellipse(0, 4, 9.5, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, -1, 6.5, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -6, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (k === 'shuriken') {
        ctx.rotate(eb.rot || 0);
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        for (let j = 0; j < 8; j++) {
          const rad = j % 2 === 0 ? 10 : 4;
          const a = (j * Math.PI) / 4;
          if (j === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (k === 'ice_crystal') {
        ctx.rotate(eb.rot || 0);
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        for (let j = 0; j < 12; j++) {
          const rad = j % 2 === 0 ? 12 : 5.5;
          const a = (j * Math.PI) / 6;
          if (j === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (k === 'poison_vial') {
        ctx.rotate(Math.sin(state.time * 8 + eb.x) * 0.22);
        ctx.fillStyle = 'rgba(132, 204, 22, 0.32)';
        ctx.beginPath(); ctx.arc(0, 2, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#b45309';
        ctx.fillRect(-3.5, -14, 7, 5); ctx.strokeRect(-3.5, -14, 7, 5);
        ctx.fillStyle = '#dcfce7';
        ctx.beginPath();
        ctx.moveTo(-4, -9); ctx.lineTo(-4, -5);
        ctx.arc(0, 3, 9.5, -Math.PI * 0.65, Math.PI * 1.65);
        ctx.lineTo(4, -5); ctx.lineTo(4, -9);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#84cc16';
        ctx.beginPath(); ctx.arc(0, 4, 7.5, 0, Math.PI); ctx.closePath(); ctx.fill();
        ctx.fillRect(-7.2, 1, 14.4, 3.5);
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.arc(-2.5, 4, 1.8, 0, Math.PI * 2); ctx.arc(2.8, 2, 1.4, 0, Math.PI * 2); ctx.fill();
      } else {
        // laser_e
        ctx.rotate(Math.atan2(eb.vy, eb.vx) - Math.PI / 2);
        ctx.fillStyle = '#ff3b30';
        ctx.beginPath(); ctx.roundRect(-3.5, -10, 7, 20, 3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-1.5, -7, 3, 14);
      }
      ctx.restore();
      ctx.strokeStyle = '#1b2234';
      ctx.lineWidth = 2.2;
    }
  }

  // Pickups (Drumstick, Battery, Medkit, Powerup, x2, Drone, 8 Weapon Boxes!)
  for (let i = 0; i < state.drops.length; i++) {
    const dr = state.drops[i];
    ctx.save();
    ctx.translate(dr.x, dr.y + Math.sin(state.time * 7 + dr.x) * 3);
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.5;
    if (dr.kind === 'drumstick') {
      ctx.fillStyle = '#fefce8';
      ctx.fillRect(-13, -3, 12, 6); ctx.strokeRect(-13, -3, 12, 6);
      ctx.fillStyle = '#d97706';
      ctx.beginPath(); ctx.ellipse(5, 0, 11, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (dr.kind === 'battery') {
      ctx.fillStyle = 'rgba(56, 232, 255, 0.34)';
      ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
      drawBatteryIcon(0, 2, 0.86, Math.sin(state.time * 6) * 0.16);
    } else if (dr.kind === 'medkit') {
      ctx.fillStyle = 'rgba(74, 222, 128, 0.35)';
      ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.roundRect(-15, -14, 30, 28, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-3.5, -9, 7, 18);
      ctx.fillRect(-9, -3.5, 18, 7);
    } else if (dr.kind === 'powerup') {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.36)';
      ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.roundRect(-16, -15, 32, 30, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.font = '800 15px Coiny, "Baloo 2", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('+1', 0, 1);
    } else if (dr.kind === 'double_shot') {
      ctx.fillStyle = 'rgba(255, 115, 0, 0.38)';
      ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff5722';
      ctx.beginPath(); ctx.roundRect(-16, -15, 32, 30, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.font = '800 15px Coiny, "Baloo 2", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('x2', 0, 1);
    } else if (dr.kind === 'drone') {
      ctx.fillStyle = '#06b6d4';
      ctx.beginPath(); ctx.roundRect(-15, -15, 30, 30, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#cffafe';
      ctx.beginPath(); ctx.roundRect(-11, -11, 22, 22, 5); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = '800 14px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🤖', 0, 1);
    } else {
      const wm = WEAPON_META[dr.kind] || WEAPON_META.spread;
      ctx.fillStyle = wm.boxBg;
      ctx.beginPath(); ctx.roundRect(-14, -14, 28, 28, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-14, -3, 28, 6); ctx.strokeRect(-14, -3, 28, 6);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 13px Coiny, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(wm.sym, 0, 1);
    }
    ctx.restore();
  }
}

function drawEffectsAndBanners() {
  // Chain-Lightning weapon arcs (Sét Lan!)
  if (state.fxArcs.length > 0) {
    ctx.save();
    for (let i = 0; i < state.fxArcs.length; i++) {
      const a = state.fxArcs[i];
      ctx.globalAlpha = Math.max(0, a.life / a.maxLife);
      drawJaggedArc(a.x1, a.y1, a.x2, a.y2, '#38e8ff', 4, 14);
      drawJaggedArc(a.x1, a.y1, a.x2, a.y2, '#fef08a', 1.8, 9);
    }
    ctx.restore();
  }

  // Flame AoE impact rings (Cầu Lửa!)
  if (state.fxRings.length > 0) {
    ctx.save();
    for (let i = 0; i < state.fxRings.length; i++) {
      const rg = state.fxRings[i];
      const al = Math.max(0, rg.life / rg.maxLife);
      ctx.globalAlpha = al * 0.78;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = 4 * al + 1.5;
      ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  // Thrown 12V Battery & High-Voltage Chain-Lightning Electrocution!
  if (state.batteryBomb) {
    const bb = state.batteryBomb;
    ctx.save();
    if (bb.phase === 'fly') {
      ctx.fillStyle = 'rgba(56, 232, 255, 0.32)';
      ctx.beginPath(); ctx.arc(bb.x, bb.y, 28, 0, Math.PI * 2); ctx.fill();
      drawBatteryIcon(bb.x, bb.y, 1.15, bb.rot);
      drawJaggedArc(bb.x - 16, bb.y - 16, bb.x + 16, bb.y - 16, '#fff04d', 2.4, 7);
    } else {
      const alpha = Math.max(0, bb.zapTimer / bb.zapDur);
      ctx.globalAlpha = Math.min(1, alpha * 1.35);

      ctx.strokeStyle = '#38e8ff';
      ctx.lineWidth = 9 * alpha + 2;
      ctx.beginPath(); ctx.arc(bb.x, bb.y, bb.ringR, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 4 * alpha + 1;
      ctx.beginPath(); ctx.arc(bb.x, bb.y, Math.max(10, bb.ringR * 0.78), 0, Math.PI * 2); ctx.stroke();

      if (bb.targets.length > 0) {
        const limit = Math.min(bb.targets.length, 24);
        for (let i = 0; i < limit; i++) {
          const tg = bb.targets[i];
          drawJaggedArc(bb.x, bb.y, tg.x, tg.y, '#38e8ff', 4.4, 20);
          drawJaggedArc(bb.x, bb.y, tg.x, tg.y, '#fef08a', 2.0, 12);
          ctx.fillStyle = '#e0f2fe';
          ctx.beginPath(); ctx.arc(tg.x, tg.y, 9 * alpha + 4, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        const arcR = Math.min(340, bb.ringR);
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2 + state.time * 4;
          const ex = bb.x + Math.cos(a) * arcR;
          const ey = bb.y + Math.sin(a) * arcR;
          drawJaggedArc(bb.x, bb.y, ex, ey, '#38e8ff', 4, 18);
          drawJaggedArc(bb.x, bb.y, ex, ey, '#fef08a', 1.8, 12);
        }
      }

      ctx.fillStyle = 'rgba(56, 232, 255, 0.5)';
      ctx.beginPath(); ctx.arc(bb.x, bb.y, 44 * alpha + 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(bb.x, bb.y, 20 * alpha + 8, 0, Math.PI * 2); ctx.fill();
      drawBatteryIcon(
        bb.x + (Math.random() - 0.5) * 9,
        bb.y + (Math.random() - 0.5) * 9,
        1.35 + (1 - alpha) * 0.35,
        Math.sin(state.time * 42) * 0.35
      );
    }
    ctx.restore();
  }

  // Particles (single save/restore — fast fillRect/arc!)
  if (state.particles.length > 0) {
    ctx.save();
    for (let i = 0; i < state.particles.length; i++) {
      const p = state.particles[i];
      const al = p.life / p.maxLife;
      if (al <= 0.04) continue;
      ctx.globalAlpha = al;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Comic Starbursts
  for (let sbi = 0; sbi < state.starbursts.length; sbi++) {
    const sb = state.starbursts[sbi];
    const frac = sb.life / sb.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.min(1, frac * 1.9);
    ctx.translate(sb.x, sb.y);
    ctx.scale(0.8 + (1 - frac) * 0.45, 0.8 + (1 - frac) * 0.45);
    ctx.fillStyle = sb.fill;
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 20; i++) {
      const rad = i % 2 === 0 ? 52 : 30;
      const a = (i * Math.PI) / 10;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = sb.textCol;
    ctx.font = '800 16px Coiny, "Baloo 2", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(sb.text, 0, 2);
    ctx.restore();
  }

  // Borderless Fat Popups (fast offset drop shadow — ZERO slow shadowBlur!)
  if (state.popups.length > 0) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < state.popups.length; i++) {
      const pp = state.popups[i];
      ctx.globalAlpha = Math.min(1, (pp.life / pp.maxLife) * 1.4);
      ctx.font = `800 ${pp.big ? 23 : 17}px Coiny, "Baloo 2", sans-serif`;
      ctx.fillStyle = 'rgba(10, 20, 42, 0.48)';
      ctx.fillText(pp.text, pp.x, pp.y + 3);
      ctx.fillStyle = pp.color;
      ctx.fillText(pp.text, pp.x, pp.y);
    }
    ctx.restore();
  }

  // Compact Wave Announcement Banner (ẩn hẳn đi rồi gà mới bay ra — KHÔNG BAO GIỜ che đạn!)
  if (state.waveBanner.timer > 0) {
    ctx.save();
    const t = state.waveBanner.timer;
    const fadeIn = Math.min(1, (state.waveBanner.maxTimer - t) * 5.5);
    const fadeOut = Math.min(1, t * 3.0);
    ctx.globalAlpha = Math.min(fadeIn, fadeOut);
    const bw = 560, bh = 74;
    const bx = (W - bw) * 0.5;
    const by = H * 0.36 - bh * 0.5;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 16); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.font = '800 18px Coiny, "Baloo 2", sans-serif';
    ctx.fillText(state.waveBanner.text, W * 0.5, by + 26);
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '800 13.5px "Baloo 2", sans-serif';
    ctx.fillText(state.waveBanner.sub, W * 0.5, by + 51);
    ctx.restore();
  }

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
    ctx.translate((Math.random() - 0.5) * 2 * state.shakeMag, (Math.random() - 0.5) * 2 * state.shakeMag);
  }

  drawBackground();
  drawBulletsDropsAndRocks();
  for (let i = 0; i < state.enemies.length; i++) {
    if (state.enemies[i].alive) drawChicken(state.enemies[i]);
  }
  drawBoss();
  if (state.phase === 'playing' || state.phase === 'paused') {
    drawDrones();
    drawPlayer();
  }
  drawEffectsAndBanners();

  ctx.restore();
}
