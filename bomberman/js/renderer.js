'use strict';

/* =======================================================================
   12. 2000s CARTOON CANVAS 2D RENDERER
   ======================================================================= */
function render() {
  const ts = state.tileSize;
  const vsActive = isVsMode();
  const theme = vsActive
    ? ONLINE_MAPS[(vs.round - 1) % ONLINE_MAPS.length]
    : THEMES[(state.stage - 1) % THEMES.length];

  ctx.save();
  ctx.fillStyle = '#14261c';
  ctx.fillRect(0, 0, state.width, state.height);

  if (state.shakeTime > 0) {
    ctx.translate(
      (Math.random() - 0.5) * 2 * state.shakePower,
      (Math.random() - 0.5) * 2 * state.shakePower
    );
  }

  ctx.translate(state.offsetX, state.offsetY);

  // 1) Checkered Arena Floor + Walls + Wooden Crates
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = c * ts;
      const y = r * ts;

      // Floor tile
      ctx.fillStyle = (r + c) % 2 === 0 ? theme.floorA : theme.floorB;
      ctx.fillRect(x, y, ts, ts);

      const cell = state.grid[r] ? state.grid[r][c] : TILE_EMPTY;
      if (cell === TILE_WALL) {
        drawSteelBlock(x, y, ts, theme);
      } else if (cell === TILE_CRATE) {
        drawWoodenCrate(x, y, ts, theme);
      }
    }
  }

  // 2) Revealed Exit Portal (Solo only)
  if (!vsActive && state.portal.revealed) {
    drawPortal(state.portal.c * ts + ts * 0.5, state.portal.r * ts + ts * 0.5, ts);
  }

  // 3) Revealed Power-ups
  for (let i = 0; i < state.powerups.length; i++) {
    drawPowerup(state.powerups[i], ts);
  }

  // 4) Pulsing Bombs
  for (let i = 0; i < state.bombs.length; i++) {
    drawBomb(state.bombs[i], ts);
  }

  // 5) Fiery Explosion Cross Flames
  for (let i = 0; i < state.flames.length; i++) {
    drawFlame(state.flames[i], ts);
  }

  if (vsActive) {
    // 6) Quân Lính Xanh & Lính Đỏ
    for (let i = 0; i < vs.troopers.length; i++) {
      drawVsTrooper(vs.troopers[i], ts);
    }
    // 7) 2 Bomberman Xanh & Đỏ (kèm thanh HP 100 & hiệu ứng giật điện 1.5s)
    if (vs.bombers.blue) drawVsBomber(vs.bombers.blue, ts);
    if (vs.bombers.red) drawVsBomber(vs.bombers.red, ts);
  } else {
    // 6) Cartoon Taser Enemies ("Người Trích Điện")
    for (let i = 0; i < state.enemies.length; i++) {
      drawEnemy(state.enemies[i], ts);
    }
    // 7) Bomberman Player Character (with X-ray electrocution state!)
    drawPlayer(ts);
  }

  // 7.5) High-voltage Taser Lightning Arcs connecting Enemy -> Player
  for (let i = 0; i < state.shocks.length; i++) {
    const sh = state.shocks[i];
    const alpha = Math.max(0, sh.life / sh.maxLife);
    const tx2 = vsActive ? sh.x2 : state.player.x;
    const ty2 = vsActive ? sh.y2 : state.player.y;
    ctx.save();
    ctx.globalAlpha = alpha;
    drawJaggedArc(sh.x1 * ts, sh.y1 * ts, tx2 * ts, ty2 * ts, '#38e8ff', 6.5, 11);
    drawJaggedArc(sh.x1 * ts, sh.y1 * ts, tx2 * ts, ty2 * ts, '#fff04d', 3.0, 9);
    ctx.restore();
  }

  // 8) Crate Debris Particles
  for (let i = 0; i < state.particles.length; i++) {
    const pt = state.particles[i];
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x * ts - pt.size * 0.5, pt.y * ts - pt.size * 0.5, pt.size, pt.size);
    ctx.restore();
  }

  // 9) Borderless Fat Comic Popups (NO strokeText!)
  for (let i = 0; i < state.popups.length; i++) {
    const p = state.popups[i];
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.font = `800 ${p.size}px Coiny, "Baloo 2", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(10, 18, 36, 0.55)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x * ts, p.y * ts);
    ctx.restore();
  }

  ctx.restore();
}

function drawSteelBlock(x, y, ts, theme) {
  const pad = 1.5;
  ctx.fillStyle = theme.wallFront;
  ctx.fillRect(x + pad, y + pad, ts - pad * 2, ts - pad * 2);

  ctx.fillStyle = theme.wallTop;
  ctx.fillRect(x + pad + 2, y + pad + 2, ts - pad * 2 - 4, ts * 0.72);

  // 4 corner rivets
  ctx.fillStyle = '#1e293b';
  const r = Math.max(1.8, ts * 0.055);
  [x + ts * 0.22, x + ts * 0.78].forEach(rx => {
    [y + ts * 0.22, y + ts * 0.62].forEach(ry => {
      ctx.beginPath();
      ctx.arc(rx, ry, r, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  ctx.strokeStyle = '#1a2238';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(x + pad, y + pad, ts - pad * 2, ts - pad * 2);
}

function drawWoodenCrate(x, y, ts, theme) {
  const pad = 2;
  ctx.fillStyle = theme.crateDark;
  ctx.fillRect(x + pad, y + pad, ts - pad * 2, ts - pad * 2);

  ctx.fillStyle = theme.crateLight;
  ctx.fillRect(x + pad + 3, y + pad + 3, ts - pad * 2 - 6, ts - pad * 2 - 8);

  // Plank lines
  ctx.strokeStyle = '#6b3410';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + pad + 3, y + ts * 0.36); ctx.lineTo(x + ts - pad - 3, y + ts * 0.36);
  ctx.moveTo(x + pad + 3, y + ts * 0.64); ctx.lineTo(x + ts - pad - 3, y + ts * 0.64);
  ctx.stroke();

  ctx.strokeStyle = '#1a2238';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(x + pad, y + pad, ts - pad * 2, ts - pad * 2);
}

function drawPortal(cx, cy, ts) {
  const open = state.portal.open;
  const r = ts * 0.38;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.time * (open ? 4.5 : 1.2));

  ctx.fillStyle = open ? '#22d3ee' : '#64748b';
  ctx.strokeStyle = '#1a2238';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = open ? '#fef08a' : '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, 0, Math.PI * 1.4);
  ctx.stroke();
  ctx.restore();
}

function drawPowerup(pu, ts) {
  const cx = pu.c * ts + ts * 0.5;
  const cy = pu.r * ts + ts * 0.5 + Math.sin(state.time * 6 + pu.r) * 3;
  const sz = ts * 0.66;

  const colors = {
    bomb: '#38bdf8',
    fire: '#fb923c',
    speed: '#facc15',
    shield: '#4ade80',
    life: '#fb7185',
    heal: '#4ade80'
  };
  const icons = { bomb: '💣', fire: '🔥', speed: '⚡', shield: '🛡️', life: '❤️', heal: '💚' };

  ctx.save();
  ctx.fillStyle = colors[pu.type] || '#fff';
  ctx.strokeStyle = '#1a2238';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(cx - sz * 0.5, cy - sz * 0.5, sz, sz, 8);
  ctx.fill();
  ctx.stroke();

  ctx.font = `${Math.floor(ts * 0.44)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(icons[pu.type], cx, cy + 1);
  ctx.restore();
}

function drawBomb(b, ts) {
  const cx = b.c * ts + ts * 0.5;
  const cy = b.r * ts + ts * 0.52;
  const urgency = 1 - b.fuse / b.maxFuse;
  const pulse = 1 + Math.sin(state.time * (10 + urgency * 18)) * 0.1;
  const r = ts * 0.34 * pulse;

  ctx.save();
  ctx.translate(cx, cy);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.78, r * 0.85, r * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();

  // Vòng màu phe (Xanh / Đỏ) trong chế độ Đấu Online 5 Ván
  if (b.owner) {
    ctx.strokeStyle = b.owner === 'blue' ? '#38bdf8' : '#fb7185';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Glossy black/red-flashing bomb body
  ctx.fillStyle = urgency > 0.72 && Math.floor(state.time * 18) % 2 === 0 ? '#dc2626' : '#1e293b';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Specular shine
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(-r * 0.32, -r * 0.32, r * 0.22, 0, Math.PI * 2);
  ctx.fill();

  // Fuse & crackling yellow-red spark
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(r * 0.4, -r * 1.45, r * 0.65, -r * 1.15);
  ctx.stroke();

  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.arc(r * 0.65, -r * 1.15, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(r * 0.65, -r * 1.15, 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawFlame(f, ts) {
  const x = f.c * ts;
  const y = f.r * ts;
  const alpha = Math.min(1, (f.life / f.maxLife) * 1.4);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#ff5722';
  ctx.fillRect(x + 3, y + 3, ts - 6, ts - 6);
  ctx.fillStyle = '#ffeb3b';
  ctx.fillRect(x + ts * 0.2, y + ts * 0.2, ts * 0.6, ts * 0.6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + ts * 0.35, y + ts * 0.35, ts * 0.3, ts * 0.3);
  ctx.restore();
}

function drawJaggedArc(x1, y1, x2, y2, color, width, jitter) {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const segs = Math.max(3, Math.floor(dist / 12));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    ctx.lineTo(
      x1 + (x2 - x1) * t + (Math.random() - 0.5) * jitter,
      y1 + (y2 - y1) * t + (Math.random() - 0.5) * jitter
    );
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawPlayer(ts) {
  const pl = state.player;
  const isShocked = pl.shockTimer > 0;

  if (!isShocked && pl.invulnTimer > 0 && Math.floor(state.time * 16) % 2 === 0) return;

  // Violent cartoon vibration when electrocuted
  const jx = isShocked ? (Math.random() - 0.5) * ts * 0.16 : 0;
  const jy = isShocked ? (Math.random() - 0.5) * ts * 0.16 : 0;
  const cx = pl.x * ts + jx;
  const cy = pl.y * ts + jy;
  const r = ts * 0.36;
  const bounce = isShocked ? 0 : Math.abs(Math.sin(pl.walkCycle)) * 3;

  ctx.save();
  ctx.translate(cx, cy - bounce);

  // 2000s Cartoon X-Ray Skeleton Flash when electrocuted ("bị giật lộ xương"!)
  if (isShocked && Math.floor(state.time * 28) % 2 === 0) {
    ctx.fillStyle = '#091526';
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -r * 0.08, r * 1.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing X-ray chibi skull
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -r * 0.34, r * 0.66, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-r * 0.34, r * 0.12, r * 0.68, r * 0.28);

    // Dark eye sockets
    ctx.fillStyle = '#091526';
    ctx.beginPath();
    ctx.arc(-r * 0.24, -r * 0.36, r * 0.18, 0, Math.PI * 2);
    ctx.arc(r * 0.24, -r * 0.36, r * 0.18, 0, Math.PI * 2);
    ctx.fill();

    // Glowing spine & 3 chibi rib bones
    ctx.strokeStyle = '#7df9ff';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.38); ctx.lineTo(0, r * 0.96);
    ctx.moveTo(-r * 0.44, r * 0.52); ctx.lineTo(r * 0.44, r * 0.52);
    ctx.moveTo(-r * 0.38, r * 0.72); ctx.lineTo(r * 0.38, r * 0.72);
    ctx.moveTo(-r * 0.30, r * 0.90); ctx.lineTo(r * 0.30, r * 0.90);
    ctx.stroke();

    // Crackling arcs around electrocuted body
    drawJaggedArc(-r * 1.15, -r * 0.6, r * 1.15, -r * 0.8, '#fff04d', 2.4, 7);
    drawJaggedArc(-r * 1.1, r * 0.7, r * 1.1, r * 0.5, '#38e8ff', 2.4, 7);
    ctx.restore();
    return;
  }

  // Glowing shield aura
  if (pl.shield) {
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(74, 222, 128, 0.26)';
    ctx.fill();
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 2.8;
    ctx.stroke();
  }

  // Blue outfit body (flashes bright yellow when shocked)
  ctx.fillStyle = isShocked ? '#facc15' : '#2563eb';
  ctx.strokeStyle = isShocked ? '#38e8ff' : '#1a2238';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-r * 0.72, 0, r * 1.44, r * 0.95, 6);
  ctx.fill();
  ctx.stroke();

  // Classic white Bomberman helmet head
  ctx.fillStyle = isShocked ? '#fef08a' : '#ffffff';
  ctx.beginPath();
  ctx.arc(0, -r * 0.28, r * 0.82, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pink antenna pom-pom on top
  ctx.fillStyle = isShocked ? '#38e8ff' : '#f43f5e';
  ctx.beginPath();
  ctx.arc(0, -r * 1.18, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Peach face visor + expressive eyes (X_X shocked eyes when electrocuted!)
  ctx.fillStyle = '#ffdbac';
  ctx.beginPath();
  ctx.roundRect(-r * 0.56, -r * 0.58, r * 1.12, r * 0.62, 5);
  ctx.fill();
  ctx.stroke();

  if (isShocked) {
    ctx.strokeStyle = '#1a2238';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.36, -r * 0.42); ctx.lineTo(-r * 0.14, -r * 0.16);
    ctx.moveTo(-r * 0.14, -r * 0.42); ctx.lineTo(-r * 0.36, -r * 0.16);
    ctx.moveTo(r * 0.14, -r * 0.42); ctx.lineTo(r * 0.36, -r * 0.16);
    ctx.moveTo(r * 0.36, -r * 0.42); ctx.lineTo(r * 0.14, -r * 0.16);
    ctx.stroke();
    drawJaggedArc(-r * 1.1, -r * 0.2, r * 1.1, r * 0.2, '#38e8ff', 2.5, 8);
  } else {
    ctx.fillStyle = '#1a2238';
    ctx.fillRect(-r * 0.28, -r * 0.42, r * 0.16, r * 0.3);
    ctx.fillRect(r * 0.12, -r * 0.42, r * 0.16, r * 0.3);
  }

  ctx.restore();
}

// Chibi 2000s "Người Trích Điện" (Taser Villain) with live crackling stun baton!
function drawEnemy(en, ts) {
  const cx = en.x * ts;
  const bobOffset = Math.sin(en.bob) * 2.2;
  const cy = en.y * ts + bobOffset;
  const r = ts * 0.34;

  if (en.dir === 'left') en.faceLeft = true;
  else if (en.dir === 'right') en.faceLeft = false;
  else if (en.faceLeft === undefined) en.faceLeft = false;

  ctx.save();
  ctx.translate(cx, cy);
  if (en.type === 'ghost') ctx.globalAlpha = 0.84;

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
  ctx.beginPath();
  ctx.ellipse(0, r * 1.02 - bobOffset * 0.5, r * 0.86, r * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flip horizontally so character & stun baton point in walking direction
  if (en.faceLeft) ctx.scale(-1, 1);

  const suitColor = en.type === 'goblin' ? '#dc2626' : (en.type === 'ghost' ? '#7e22ce' : '#1e293b');
  const visorGlow = en.type === 'goblin' ? '#fef08a' : (en.type === 'ghost' ? '#67e8f9' : '#38bdf8');
  const arcCore   = en.type === 'goblin' ? '#ffeb3b' : '#fff04d';
  const arcOuter  = en.type === 'goblin' ? '#fb7185' : '#38e8ff';

  ctx.strokeStyle = '#1a2238';
  ctx.lineWidth = 2.3;

  // 1) Torso / Tactical Jacket
  ctx.fillStyle = suitColor;
  ctx.beginPath();
  ctx.roundRect(-r * 0.68, -r * 0.05, r * 1.24, r * 0.96, 6);
  ctx.fill();
  ctx.stroke();

  // Yellow lightning badge on chest
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(-r * 0.05, r * 0.12);
  ctx.lineTo(-r * 0.24, r * 0.46);
  ctx.lineTo(-r * 0.04, r * 0.46);
  ctx.lineTo(-r * 0.14, r * 0.78);
  ctx.lineTo(r * 0.14, r * 0.38);
  ctx.lineTo(-r * 0.04, r * 0.38);
  ctx.closePath();
  ctx.fill();

  // 2) Head + Spiky Electric Hair / Cap
  ctx.fillStyle = en.type === 'ghost' ? '#e9d5ff' : '#fed7aa';
  ctx.beginPath();
  ctx.arc(-r * 0.06, -r * 0.36, r * 0.68, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Spiky hair / helmet top
  ctx.fillStyle = en.type === 'goblin' ? '#991b1b' : (en.type === 'ghost' ? '#581c87' : '#0f172a');
  ctx.beginPath();
  ctx.moveTo(-r * 0.74, -r * 0.46);
  ctx.lineTo(-r * 0.58, -r * 1.05);
  ctx.lineTo(-r * 0.22, -r * 0.82);
  ctx.lineTo(r * 0.08, -r * 1.14);
  ctx.lineTo(r * 0.28, -r * 0.80);
  ctx.lineTo(r * 0.62, -r * 0.96);
  ctx.lineTo(r * 0.58, -r * 0.44);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cool villain sunglasses / glowing visor + mischievous grin
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(-r * 0.38, -r * 0.54, r * 0.94, r * 0.30, 4);
  ctx.fill();
  ctx.fillStyle = visorGlow;
  ctx.fillRect(-r * 0.26, -r * 0.46, r * 0.26, r * 0.12);
  ctx.fillRect(r * 0.16, -r * 0.46, r * 0.26, r * 0.12);

  // Cheeky smirk
  ctx.strokeStyle = '#1a2238';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(-r * 0.12, -r * 0.08);
  ctx.quadraticCurveTo(r * 0.12, r * 0.04, r * 0.30, -r * 0.12);
  ctx.stroke();

  // 3) Outstretched Hand + 2-Prong Electric Stun Baton ("Dùi Cui Trích Điện")
  ctx.save();
  ctx.translate(r * 0.42, r * 0.22);
  ctx.rotate(-0.18 + Math.sin(state.time * 14 + en.bob) * 0.08);

  // Baton grip & body
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-r * 0.12, -r * 0.18, r * 0.72, r * 0.34, 4);
  ctx.fill();
  ctx.stroke();

  // Yellow high-voltage stripe on stun gun
  ctx.fillStyle = '#facc15';
  ctx.fillRect(r * 0.18, -r * 0.12, r * 0.22, r * 0.22);

  // Two metallic taser prongs
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(r * 0.58, -r * 0.22, r * 0.26, r * 0.10);
  ctx.fillRect(r * 0.58, r * 0.10, r * 0.26, r * 0.10);

  // Live crackling electric arc jumping between the two prongs!
  const tipX = r * 0.84;
  drawJaggedArc(tipX, -r * 0.20, tipX + r * 0.14, r * 0.18, arcOuter, 3.6, 5.5);
  drawJaggedArc(tipX, -r * 0.18, tipX + r * 0.10, r * 0.16, arcCore, 1.8, 4.0);

  // Occasional spark glint at tip
  if (Math.floor(state.time * 16 + en.bob * 3) % 2 === 0) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(tipX + r * 0.06, 0, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}

// Vẽ Bomberman Xanh / Đỏ trong chế độ Online 5 Ván (100 HP + X-Ray giật điện đứng im 1.5s)
function drawVsBomber(pl, ts) {
  if (pl.hp <= 0) return;
  const isBlue = pl.team === 'blue';
  const isShocked = pl.shockTimer > 0 || pl.stunTimer > 0;
  const isBombBlink = !isShocked && pl.bombInvuln > 0 && Math.floor(state.time * 18) % 2 === 0;

  const jx = isShocked ? (Math.random() - 0.5) * ts * 0.16 : 0;
  const jy = isShocked ? (Math.random() - 0.5) * ts * 0.16 : 0;
  const cx = pl.x * ts + jx;
  const cy = pl.y * ts + jy;
  const r = ts * 0.36;
  const bounce = isShocked ? 0 : Math.abs(Math.sin(pl.walkCycle)) * 2.8;

  ctx.save();
  ctx.translate(cx, cy - bounce);

  // Vòng hào quang chân nhận diện phe Xanh / Đỏ rõ ràng
  ctx.fillStyle = isBlue ? 'rgba(56, 189, 248, 0.28)' : 'rgba(251, 113, 133, 0.28)';
  ctx.strokeStyle = isBlue ? '#38bdf8' : '#fb7185';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, r * 0.88, r * 0.96, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hiệu ứng giật điện lộ xương X-Ray + vòng đếm ngược đứng im 1.5s
  if (isShocked && Math.floor(state.time * 26) % 2 === 0) {
    ctx.fillStyle = '#091526';
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -r * 0.08, r * 1.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -r * 0.34, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-r * 0.32, r * 0.12, r * 0.64, r * 0.25);

    ctx.fillStyle = '#091526';
    ctx.beginPath();
    ctx.arc(-r * 0.22, -r * 0.36, r * 0.16, 0, Math.PI * 2);
    ctx.arc(r * 0.22, -r * 0.36, r * 0.16, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#7df9ff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.36); ctx.lineTo(0, r * 0.92);
    ctx.moveTo(-r * 0.42, r * 0.50); ctx.lineTo(r * 0.42, r * 0.50);
    ctx.moveTo(-r * 0.34, r * 0.72); ctx.lineTo(r * 0.34, r * 0.72);
    ctx.stroke();

    drawJaggedArc(-r * 1.1, -r * 0.5, r * 1.1, -r * 0.7, '#fff04d', 2.4, 7);
  } else if (!isBombBlink) {
    // Áo giáp Bomberman Xanh hoặc Đỏ
    ctx.fillStyle = isShocked ? '#facc15' : (isBlue ? '#2563eb' : '#dc2626');
    ctx.strokeStyle = isShocked ? '#38e8ff' : '#1a2238';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-r * 0.72, 0, r * 1.44, r * 0.94, 6);
    ctx.fill();
    ctx.stroke();

    // Mũ Bomberman trắng
    ctx.fillStyle = isShocked ? '#fef08a' : '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -r * 0.28, r * 0.80, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cục bông đỉnh mũ phân biệt phe
    ctx.fillStyle = isShocked ? '#38e8ff' : (isBlue ? '#38bdf8' : '#facc15');
    ctx.beginPath();
    ctx.arc(0, -r * 1.15, r * 0.27, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Mặt & mắt
    ctx.fillStyle = '#ffdbac';
    ctx.beginPath();
    ctx.roundRect(-r * 0.55, -r * 0.56, r * 1.1, r * 0.60, 5);
    ctx.fill();
    ctx.stroke();

    if (isShocked) {
      ctx.strokeStyle = '#1a2238';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.34, -r * 0.40); ctx.lineTo(-r * 0.14, -r * 0.16);
      ctx.moveTo(-r * 0.14, -r * 0.40); ctx.lineTo(-r * 0.34, -r * 0.16);
      ctx.moveTo(r * 0.14, -r * 0.40); ctx.lineTo(r * 0.34, -r * 0.16);
      ctx.moveTo(r * 0.34, -r * 0.40); ctx.lineTo(r * 0.14, -r * 0.16);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#1a2238';
      ctx.fillRect(-r * 0.27, -r * 0.40, r * 0.15, r * 0.28);
      ctx.fillRect(r * 0.12, -r * 0.40, r * 0.15, r * 0.28);
    }
  }

  // Thanh máu 100 HP + nhãn BẠN / ĐỊCH nổi rõ trên đầu
  const barW = ts * 0.92;
  const barH = 6;
  const barY = -r * 1.72;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-barW * 0.5 - 1, barY - 1, barW + 2, barH + 2);
  ctx.fillStyle = isBlue ? '#38bdf8' : '#fb7185';
  ctx.fillRect(-barW * 0.5, barY, barW * (pl.hp / VS_MAX_HP), barH);

  const isMe = pl.team === vs.myTeam;
  ctx.font = `800 ${Math.max(9, Math.floor(ts * 0.22))}px Coiny, "Baloo 2", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = isShocked ? '#fff04d' : (isMe ? '#fef08a' : '#ffffff');
  const tag = isShocked
    ? `⚡ ${pl.stunTimer.toFixed(1)}s`
    : (isMe ? '▼ BẠN' : (isBlue ? 'XANH' : 'ĐỎ'));
  ctx.fillText(tag, 0, barY - 2);

  ctx.restore();
}

// Vẽ Quân Lính Xanh & Lính Đỏ cầm dùi cui trích điện
function drawVsTrooper(tr, ts) {
  const isBlue = tr.team === 'blue';
  const cx = tr.x * ts;
  const bobOffset = Math.sin(tr.bob) * 2.0;
  const cy = tr.y * ts + bobOffset;
  const r = ts * 0.31;

  if (tr.dir === 'left') tr.faceLeft = true;
  else if (tr.dir === 'right') tr.faceLeft = false;

  ctx.save();
  ctx.translate(cx, cy);

  // Vòng tròn màu phe dưới chân
  ctx.fillStyle = isBlue ? 'rgba(37, 99, 235, 0.34)' : 'rgba(220, 38, 38, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, r * 1.0 - bobOffset * 0.5, r * 0.88, r * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  if (tr.faceLeft) ctx.scale(-1, 1);

  const suitColor = isBlue ? '#1d4ed8' : '#dc2626';
  const hairColor = isBlue ? '#0c4a6e' : '#7f1d1d';
  const visorGlow = isBlue ? '#67e8f9' : '#fef08a';
  const arcOuter  = isBlue ? '#38e8ff' : '#fb7185';

  ctx.strokeStyle = '#1a2238';
  ctx.lineWidth = 2.2;

  // Thân áo giáp phe Xanh / Đỏ
  ctx.fillStyle = suitColor;
  ctx.beginPath();
  ctx.roundRect(-r * 0.65, -r * 0.05, r * 1.2, r * 0.92, 5);
  ctx.fill();
  ctx.stroke();

  // Tia sét vàng trên ngực
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(-r * 0.04, r * 0.12);
  ctx.lineTo(-r * 0.22, r * 0.44);
  ctx.lineTo(-r * 0.02, r * 0.44);
  ctx.lineTo(-r * 0.12, r * 0.74);
  ctx.lineTo(r * 0.14, r * 0.36);
  ctx.lineTo(-r * 0.03, r * 0.36);
  ctx.closePath();
  ctx.fill();

  // Đầu & tóc dựng kiểu xóm trọ
  ctx.fillStyle = '#fed7aa';
  ctx.beginPath();
  ctx.arc(-r * 0.05, -r * 0.34, r * 0.64, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = hairColor;
  ctx.beginPath();
  ctx.moveTo(-r * 0.68, -r * 0.44);
  ctx.lineTo(-r * 0.50, -r * 1.0);
  ctx.lineTo(-r * 0.16, -r * 0.78);
  ctx.lineTo(r * 0.10, -r * 1.08);
  ctx.lineTo(r * 0.30, -r * 0.76);
  ctx.lineTo(r * 0.58, -r * 0.90);
  ctx.lineTo(r * 0.54, -r * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Kính râm phát sáng
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(-r * 0.34, -r * 0.50, r * 0.88, r * 0.28, 3);
  ctx.fill();
  ctx.fillStyle = visorGlow;
  ctx.fillRect(-r * 0.22, -r * 0.42, r * 0.24, r * 0.11);
  ctx.fillRect(r * 0.16, -r * 0.42, r * 0.24, r * 0.11);

  // Dùi cui trích điện mini
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(r * 0.34, r * 0.06, r * 0.62, r * 0.28, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.fillRect(r * 0.56, r * 0.11, r * 0.18, r * 0.18);

  // Tia lửa điện ở đầu dùi cui
  const tipX = r * 0.98;
  drawJaggedArc(tipX, r * 0.04, tipX + r * 0.12, r * 0.34, arcOuter, 3.0, 4.5);
  drawJaggedArc(tipX, r * 0.06, tipX + r * 0.08, r * 0.32, '#fff04d', 1.5, 3.2);

  ctx.restore();
}
