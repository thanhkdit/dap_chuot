'use strict';

/* =========================================================================
   KHU VƯỜN TRÊN MÂY — ANIMATED 60FPS CANVAS 2D RENDERER
   Flash 2000s glossy vector style, soft shadows only (NO ctx.strokeText!),
   HiDPI clamped <= 2, dynamic weather, beanstalk, 5 clouds, 6 pots, 10 flowers
   ========================================================================= */
const GardenRenderer = (function () {
  const CFG = KVTM_CONFIG;
  const ST = GardenState;
  const GM = GardenGame;

  const INK = '#1b2234';
  const W = CFG.WORLD.W;
  const H = CFG.WORLD.H;

  let canvas = null;
  let ctx = null;
  let viewScale = 1;
  let viewOffsetX = 0;
  let viewOffsetY = 0;
  let cssWidth = W;
  let cssHeight = H;

  // Precomputed star positions for night/starfall sky (zero allocation in render)
  const BG_STARS = [];
  for (let i = 0; i < 46; i++) {
    BG_STARS.push({
      x: ((i * 197 + 43) % W),
      y: ((i * 113 + 29) % (H * 0.72)),
      r: 1.2 + (i % 3) * 0.8,
      phase: i * 0.9
    });
  }

  function init() {
    canvas = ST.DOM.canvas;
    ctx = canvas.getContext('2d', { alpha: false });
    resize();
  }

  function resize() {
    if (!canvas || !ST.DOM.stageWrap) return;
    const rect = ST.DOM.stageWrap.getBoundingClientRect();
    cssWidth = Math.max(300, Math.floor(rect.width));
    cssHeight = Math.max(200, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(cssWidth * dpr);
    canvas.height = Math.floor(cssHeight * dpr);

    // Uniform scale keeping virtual 1120x660 comfortably centered & visible
    const sx = cssWidth / W;
    const sy = cssHeight / H;
    viewScale = Math.min(sx, sy);
    viewOffsetX = (cssWidth - W * viewScale) * 0.5;
    viewOffsetY = (cssHeight - H * viewScale) * 0.5;
  }

  // Convert client pointer position to virtual 1120x660 world coords
  function clientToVirtual(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    return {
      x: (px - viewOffsetX) / viewScale,
      y: (py - viewOffsetY) / viewScale
    };
  }

  function drawRoundedRect(x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function drawSoftText(text, x, y, font, fill, align) {
    ctx.save();
    ctx.font = font;
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(10, 20, 42, 0.55)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2.5;
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  // =========================================================================
  // 1. SKY, WEATHER, PARALLAX CASTLE, XÓM TRỌ ROOFTOPS & CLOUDS
  // =========================================================================
  function drawSkyAndBackdrop(t, weather, camY) {
    // Full bleed sky gradient
    const grad = ctx.createLinearGradient(0, -120, 0, H + 120);
    grad.addColorStop(0, weather.skyTop);
    grad.addColorStop(0.58, weather.skyMid);
    grad.addColorStop(1, weather.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(-300, -200, W + 600, H + 400);

    // Sun or Moon & Stars
    if (weather.id === 'starfall') {
      // Twinkling night stars
      for (let i = 0; i < BG_STARS.length; i++) {
        const s = BG_STARS[i];
        const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 2.2 + s.phase));
        ctx.fillStyle = `rgba(254, 249, 195, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Crescent moon
      ctx.save();
      ctx.translate(330, 88);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = weather.skyTop;
      ctx.beginPath();
      ctx.arc(13, -7, 29, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Shooting stars
      for (let i = 0; i < GM.fx.shootingStars.length; i++) {
        const ss = GM.fx.shootingStars[i];
        const alpha = Math.max(0, ss.life / ss.maxLife);
        ctx.save();
        ctx.strokeStyle = `rgba(254, 240, 138, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ss.x, ss.y);
        ctx.lineTo(ss.x - ss.vx * 0.14, ss.y - ss.vy * 0.14);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ss.x, ss.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (weather.id !== 'rain') {
      // Glowing rotating sunbeams
      ctx.save();
      ctx.translate(335, 86);
      ctx.rotate(t * 0.12);
      ctx.fillStyle = 'rgba(255, 250, 195, 0.15)';
      for (let i = 0; i < 12; i++) {
        ctx.rotate((Math.PI * 2) / 12);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-18, -260);
        ctx.lineTo(18, -260);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Radiant sun
      ctx.save();
      ctx.translate(335, 86);
      const sg = ctx.createRadialGradient(0, 0, 10, 0, 0, 62);
      sg.addColorStop(0, '#fffef0');
      sg.addColorStop(0.55, '#fde047');
      sg.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Rainbow arc in rainbow weather
    if (weather.id === 'rainbow') {
      const bands = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#818cf8', '#e879f9'];
      ctx.save();
      ctx.globalAlpha = 0.46;
      for (let i = 0; i < bands.length; i++) {
        ctx.strokeStyle = bands[i];
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.arc(W * 0.5, H + 90, 560 - i * 11, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Distant Floating Sky Castle silhouette (visible more strongly on upper floors)
    const castleY = 165 - camY * 0.14;
    if (castleY > -140 && castleY < H + 120) {
      ctx.save();
      ctx.translate(775, castleY);
      ctx.globalAlpha = weather.id === 'starfall' ? 0.35 : 0.45;
      ctx.fillStyle = weather.id === 'starfall' ? '#6366f1' : '#ffffff';
      // Cloud base under castle
      ctx.beginPath();
      ctx.arc(-45, 28, 28, 0, Math.PI * 2);
      ctx.arc(-10, 22, 34, 0, Math.PI * 2);
      ctx.arc(32, 24, 30, 0, Math.PI * 2);
      ctx.arc(64, 30, 22, 0, Math.PI * 2);
      ctx.fill();
      // Spires
      ctx.fillRect(-34, -22, 18, 44);
      ctx.fillRect(-8, -42, 26, 64);
      ctx.fillRect(26, -26, 18, 48);
      ctx.fillStyle = weather.id === 'starfall' ? '#c084fc' : '#f9a8d4';
      ctx.beginPath();
      ctx.moveTo(-38, -22); ctx.lineTo(-25, -46); ctx.lineTo(-12, -22); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-12, -42); ctx.lineTo(5, -74); ctx.lineTo(22, -42); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(22, -26); ctx.lineTo(35, -50); ctx.lineTo(48, -26); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // Parallax drifting clouds
    const clColor = weather.id === 'rain' ? 'rgba(203, 213, 225, 0.72)'
      : weather.id === 'starfall' ? 'rgba(129, 140, 248, 0.28)'
      : 'rgba(255, 255, 255, 0.72)';
    ctx.fillStyle = clColor;
    for (let i = 0; i < GM.fx.ambientClouds.length; i++) {
      const cl = GM.fx.ambientClouds[i];
      const py = ((cl.y - camY * cl.depth) % (H + 200) + (H + 200)) % (H + 200) - 80;
      ctx.save();
      ctx.translate(cl.x, py);
      ctx.scale(cl.scale, cl.scale);
      ctx.beginPath();
      ctx.arc(-28, 6, 20, 0, Math.PI * 2);
      ctx.arc(-4, -4, 28, 0, Math.PI * 2);
      ctx.arc(24, 2, 22, 0, Math.PI * 2);
      ctx.arc(42, 10, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Distant swallows
    if (weather.id !== 'starfall') {
      ctx.strokeStyle = weather.id === 'rain' ? '#334155' : '#1e3a5f';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      for (let i = 0; i < GM.fx.ambientBirds.length; i++) {
        const b = GM.fx.ambientBirds[i];
        const flap = Math.sin(b.wingPhase) * 5;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.scale(b.scale, b.scale);
        ctx.beginPath();
        ctx.moveTo(-10, flap);
        ctx.quadraticCurveTo(-4, -5, 0, 1);
        ctx.quadraticCurveTo(4, -5, 10, flap);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Far below on Floor 1: Cute Vietnamese Xóm Trọ rooftops peeking under lower mist!
    const roofBaseY = 636 - camY * 0.48;
    if (roofBaseY < H + 120) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      const houses = [
        { x: 30, w: 66, h: 72, c: '#689cc9' },
        { x: 102, w: 54, h: 56, c: '#74a9d8' },
        { x: 162, w: 72, h: 86, c: '#5c8fbc' },
        { x: 878, w: 68, h: 82, c: '#689cc9' },
        { x: 952, w: 58, h: 64, c: '#74a9d8' },
        { x: 1016, w: 74, h: 78, c: '#5c8fbc' }
      ];
      houses.forEach(h => {
        ctx.fillStyle = h.c;
        ctx.fillRect(h.x, roofBaseY - h.h, h.w, h.h + 60);
        // Tiny warm lit windows
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(h.x + 12, roofBaseY - h.h + 14, 10, 12);
        ctx.fillRect(h.x + h.w - 22, roofBaseY - h.h + 14, 10, 12);
      });
      // Soft mist band blending rooftops into sky
      const mist = ctx.createLinearGradient(0, roofBaseY - 90, 0, roofBaseY + 25);
      mist.addColorStop(0, 'rgba(255,255,255,0)');
      mist.addColorStop(1, 'rgba(255,255,255,0.68)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, roofBaseY - 90, W, 120);
      ctx.restore();
    }
  }

  // =========================================================================
  // 2. GIANT TWISTING BEANSTALK (CENTER OF SKY GARDEN)
  // =========================================================================
  function drawBeanstalk(t, camY) {
    const cx = W * 0.5;
    const step = 28;
    const startY = -120;
    const endY = H + 120;

    // Back darker vine strand
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Draw two intertwined thick cartoon vines with dark ink outline
    const strands = [
      { phase: 0, amp: 14, col: '#15803d', hi: '#22c55e' },
      { phase: Math.PI, amp: 14, col: '#16a34a', hi: '#4ade80' }
    ];

    for (let st = 0; st < strands.length; st++) {
      const s = strands[st];
      ctx.beginPath();
      for (let y = startY; y <= endY; y += step) {
        const wy = y + camY;
        const x = cx + Math.sin(wy * 0.015 + s.phase) * s.amp;
        if (y === startY) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 34;
      ctx.stroke();

      ctx.strokeStyle = s.col;
      ctx.lineWidth = 27;
      ctx.stroke();

      ctx.strokeStyle = s.hi;
      ctx.lineWidth = 10;
      ctx.stroke();
    }

    // Lush swaying giant bean leaves along the stalk
    const topWorldY = Math.floor((camY - 220) / 110) * 110;
    const botWorldY = camY + H + 180;
    for (let wy = topWorldY; wy <= botWorldY; wy += 110) {
      const sy = wy - camY;
      const side = ((Math.round(wy / 110) % 2) === 0) ? -1 : 1;
      const sway = Math.sin(t * 2.1 + wy * 0.03) * 0.1;

      ctx.save();
      ctx.translate(cx + side * 16, sy);
      ctx.rotate(side * 0.25 + sway);
      ctx.scale(side, 1);

      // Leaf blade
      ctx.fillStyle = '#22c55e';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(22, -24, 58, -22, 74, -4);
      ctx.bezierCurveTo(54, 18, 22, 16, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Highlight vein
      ctx.strokeStyle = '#86efac';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.quadraticCurveTo(36, -6, 62, -4);
      ctx.stroke();

      // Cute curly tendril
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(2, -8);
      ctx.bezierCurveTo(18, -32, 34, -26, 26, -15);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  // =========================================================================
  // 3. CLOUD FLOORS, FLOOR SIGNPOST & LOCKED FLOOR BANNER
  // =========================================================================
  function drawCloudFloor(floorIdx, t) {
    const fl = ST.runtime.data.floors[floorIdx];
    const cfg = CFG.FLOORS[floorIdx];
    const sy = GM.getFloorScreenY(floorIdx);

    // Cull floors completely outside viewport
    if (sy < -190 || sy > H + 210) return;

    const bob = Math.sin(t * 1.4 + floorIdx * 1.3) * 3;
    const cy = sy + bob;

    ctx.save();
    if (!fl.unlocked) ctx.globalAlpha = 0.86;

    // Soft ground shadow under cloud deck
    ctx.fillStyle = 'rgba(12, 36, 74, 0.16)';
    ctx.beginPath();
    ctx.ellipse(W * 0.5, cy + 56, 488, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cloud body puff coordinates along wide deck (x = 95 .. 1025)
    const puffs = [
      { x: 112, y: 18, r: 42 },
      { x: 174, y: 12, r: 48 },
      { x: 248, y: 14, r: 46 },
      { x: 324, y: 12, r: 50 },
      { x: 404, y: 15, r: 47 },
      { x: 484, y: 13, r: 49 },
      { x: 560, y: 15, r: 52 },
      { x: 636, y: 13, r: 49 },
      { x: 716, y: 15, r: 47 },
      { x: 796, y: 12, r: 50 },
      { x: 872, y: 14, r: 46 },
      { x: 946, y: 12, r: 48 },
      { x: 1008, y: 18, r: 42 }
    ];

    // Dark comic outline silhouette behind cloud puffs
    ctx.fillStyle = INK;
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      ctx.beginPath();
      ctx.arc(p.x, cy + p.y + 4, p.r + 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cloud bottom shading layer
    ctx.fillStyle = fl.unlocked ? cfg.cloudBot : '#94a3b8';
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      ctx.beginPath();
      ctx.arc(p.x, cy + p.y + 5, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cloud mid gradient layer
    const cGrad = ctx.createLinearGradient(0, cy - 36, 0, cy + 48);
    cGrad.addColorStop(0, fl.unlocked ? cfg.cloudTop : '#e2e8f0');
    cGrad.addColorStop(0.65, fl.unlocked ? cfg.cloudMid : '#cbd5e1');
    cGrad.addColorStop(1, fl.unlocked ? cfg.cloudBot : '#94a3b8');
    ctx.fillStyle = cGrad;
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      ctx.beginPath();
      ctx.arc(p.x, cy + p.y - 2, p.r - 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Top flat deck strip so pots rest solidly on fluffy carpet
    ctx.fillStyle = fl.unlocked ? cfg.cloudTop : '#f1f5f9';
    drawRoundedRect(102, cy - 18, W - 204, 34, 17);
    ctx.fill();

    // Subtle rainbow/gold shimmer trim on higher floors
    if (fl.unlocked && floorIdx >= 1) {
      ctx.strokeStyle = cfg.accent;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(135, cy + 28);
      ctx.lineTo(W - 135, cy + 28);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Center Wooden-Cloud Floor Plaque on the Beanstalk
    ctx.save();
    ctx.translate(W * 0.5, cy + 16);
    drawRoundedRect(-76, -15, 152, 30, 12);
    ctx.fillStyle = fl.unlocked ? cfg.accent : '#64748b';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    // Top glossy shine
    drawRoundedRect(-70, -12, 140, 10, 5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fill();
    drawSoftText(`☁️ TẦNG ${floorIdx + 1}`, 0, 1, '800 13.5px "Coiny", "Baloo 2", sans-serif', '#ffffff');
    ctx.restore();

    ctx.restore();

    // If unlocked -> draw neighbor synergy beams behind pots, then all 6 pots + flowers!
    if (fl.unlocked) {
      drawSynergyBeams(floorIdx, t, bob);
      for (let s = 0; s < fl.slots.length; s++) {
        drawPotAndPlant(floorIdx, s, t, bob);
      }
    } else {
      // Locked floor interactive unlock banner
      drawLockedFloorBanner(floorIdx, cy - 48, t);
    }
  }

  function drawSynergyBeams(floorIdx, t, cloudBob) {
    const fl = ST.runtime.data.floors[floorIdx];
    if (!fl || !fl.unlocked) return;

    // Check adjacent pairs (0-1, 1-2 on left; 3-4, 4-5 on right)
    const pairs = [[0, 1], [1, 2], [3, 4], [4, 5]];
    for (let i = 0; i < pairs.length; i++) {
      const aIdx = pairs[i][0];
      const bIdx = pairs[i][1];
      const sa = fl.slots[aIdx];
      const sb = fl.slots[bIdx];
      if (!sa.plant || !sb.plant) continue;
      const hyb = CFG.findSynergy(sa.plant.flowerId, sb.plant.flowerId);
      if (!hyb) continue;

      const pa = GM.getSlotScreenPos(floorIdx, aIdx);
      const pb = GM.getSlotScreenPos(floorIdx, bIdx);
      const x1 = pa.x;
      const y1 = pa.y + cloudBob - 58;
      const x2 = pb.x;
      const y2 = pb.y + cloudBob - 58;
      const mx = (x1 + x2) * 0.5;
      const my = (y1 + y2) * 0.5 - 24 + Math.sin(t * 3.5 + i) * 5;

      ctx.save();
      // Glowing outer beam
      ctx.strokeStyle = hyb.beamColor;
      ctx.globalAlpha = 0.35 + Math.sin(t * 5 + i) * 0.12;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(mx, my, x2, y2);
      ctx.stroke();

      // Inner crisp sparkle arc
      ctx.strokeStyle = hyb.glowColor;
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      ctx.lineDashOffset = -t * 28;
      ctx.stroke();
      ctx.setLineDash([]);

      // Orbiting synergy badge at midpoint
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#17253d';
      ctx.strokeStyle = hyb.glowColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(mx, my + 8, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = '13px "Baloo 2", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(hyb.icon, mx, my + 8.5);
      ctx.restore();
    }
  }

  function drawLockedFloorBanner(floorIdx, cy, t) {
    const cfg = CFG.FLOORS[floorIdx];
    const d = ST.runtime.data;
    const canLv = d.level >= cfg.unlockLevel;
    const canGold = d.gold >= cfg.unlockCost;
    const isHover = GM.fx.hoverLandmark === ('unlock_' + floorIdx);

    ctx.save();
    ctx.translate(W * 0.5, cy + Math.sin(t * 2.8) * 3);
    if (isHover) ctx.scale(1.04, 1.04);

    // Card shell
    drawRoundedRect(-156, -48, 312, 96, 18);
    const bg = ctx.createLinearGradient(0, -48, 0, 48);
    if (canLv && canGold) {
      bg.addColorStop(0, '#fef08a');
      bg.addColorStop(1, '#f59e0b');
    } else {
      bg.addColorStop(0, '#fffef2');
      bg.addColorStop(1, '#e2e8f0');
    }
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.stroke();

    drawSoftText(
      `🔒 TẦNG ${floorIdx + 1}: ${cfg.name.toUpperCase()}`,
      0, -24,
      '800 14.5px "Coiny", "Baloo 2", sans-serif',
      canLv && canGold ? '#78350f' : '#1e293b'
    );

    ctx.font = '800 12.5px "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#334155';
    ctx.fillText(cfg.desc, 0, -2);

    // Unlock button pill inside banner
    drawRoundedRect(-112, 13, 224, 26, 11);
    ctx.fillStyle = canLv && canGold ? '#22c55e' : '#64748b';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    const btnTxt = canLv
      ? `🔓 MỞ NGAY • ${ST.formatNum(cfg.unlockCost)} 🪙`
      : `⭐ Cần Lv.${cfg.unlockLevel} • ${ST.formatNum(cfg.unlockCost)} 🪙`;
    drawSoftText(btnTxt, 0, 26.5, '800 12.5px "Coiny", "Baloo 2", sans-serif', '#ffffff');
    ctx.restore();
  }

  // =========================================================================
  // 4. POTS (+5 ENCHANTMENT AURA) & 10 CUSTOM FLOWERS (4 GROWTH STAGES)
  // =========================================================================
  function drawPotAndPlant(floorIdx, slotIdx, t, cloudBob) {
    const fl = ST.runtime.data.floors[floorIdx];
    const slot = fl.slots[slotIdx];
    const potCfg = CFG.POT_MAP[slot.potId] || CFG.POT_MAP.clay;
    const pos = GM.getSlotScreenPos(floorIdx, slotIdx);
    const x = pos.x;
    const y = pos.y + cloudBob;

    const isHover = GM.fx.hoverSlot
      && GM.fx.hoverSlot.floorIdx === floorIdx
      && GM.fx.hoverSlot.slotIdx === slotIdx;

    // Squash & stretch derived from slot.bounce
    const scaleY = 1 + slot.bounce * 0.045;
    const scaleX = 1 - slot.bounce * 0.032;

    ctx.save();
    ctx.translate(x, y);

    // Hover highlight aura under pot
    if (isHover) {
      ctx.fillStyle = 'rgba(254, 240, 138, 0.55)';
      ctx.beginPath();
      ctx.ellipse(0, 14, 48, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Pot shadow on cloud
    ctx.fillStyle = 'rgba(15, 42, 84, 0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 15, 36, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Enchantment magical aura ring behind pot (+1..+5)
    if (slot.enchant > 0) {
      const auraR = 42 + slot.enchant * 3;
      const ag = ctx.createRadialGradient(0, -14, 8, 0, -14, auraR);
      if (slot.enchant >= 4) {
        ag.addColorStop(0, 'rgba(253, 224, 71, 0.65)');
        ag.addColorStop(0.55, 'rgba(244, 114, 182, 0.35)');
        ag.addColorStop(1, 'rgba(56, 189, 248, 0)');
      } else {
        ag.addColorStop(0, 'rgba(253, 224, 71, 0.5)');
        ag.addColorStop(1, 'rgba(253, 224, 71, 0)');
      }
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.arc(0, -14, auraR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Apply spring squash & stretch anchored at pot base
    ctx.save();
    ctx.translate(0, 14);
    ctx.scale(scaleX, scaleY);
    ctx.translate(0, -14);

    // Draw the plant behind front pot rim so stems grow out of soil naturally
    if (slot.plant) {
      drawPlant(slot, t, floorIdx);
    }

    // Draw custom stylized pot body
    drawPotBody(potCfg, slot, t);

    // Action glow flash
    if (slot.glow > 0.02) {
      ctx.save();
      ctx.globalAlpha = slot.glow * 0.45;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, -10, 38, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore(); // end squash-stretch

    // Orbiting enchantment stars (+1..+5)
    if (slot.enchant > 0) {
      for (let i = 0; i < slot.enchant; i++) {
        const ang = t * 1.9 + (i * Math.PI * 2) / slot.enchant;
        const sx = Math.cos(ang) * 39;
        const sy = -10 + Math.sin(ang) * 14;
        drawMiniStar(sx, sy, 5.2, '#fde047', INK);
      }
      // Compact +N badge on bottom-right of pot
      drawRoundedRect(16, -2, 26, 16, 7);
      ctx.fillStyle = slot.enchant >= 4 ? '#ec4899' : '#7e22ce';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      drawSoftText(`+${slot.enchant}`, 29, 6.5, '800 10px "Coiny", sans-serif', '#fef08a');
    }

    // Growing progress bar / status indicator under pot
    if (slot.plant) {
      if (slot.plant.bug) {
        // Flashing red bug alert badge
        const pulse = 1 + Math.sin(t * 10) * 0.1;
        ctx.save();
        ctx.translate(0, -112);
        ctx.scale(pulse, pulse);
        drawRoundedRect(-32, -13, 64, 24, 10);
        ctx.fillStyle = '#ef4444';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        drawSoftText('🐛 ĐẬP!', 0, -0.5, '800 11.5px "Coiny", sans-serif', '#fff9c4');
        ctx.restore();
      } else if (slot.plant.ready) {
        // Golden Rhythm Harvest Pulse Ring around ready bloom!
        const pulse = Math.abs(Math.sin(t * 2.8 + slot.swayPhase));
        const isPeak = pulse < 0.34;
        ctx.save();
        ctx.strokeStyle = isPeak ? '#4ade80' : 'rgba(253, 224, 71, 0.72)';
        ctx.lineWidth = isPeak ? 3.4 : 2;
        ctx.beginPath();
        ctx.arc(0, -82, 18 + pulse * 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Bobbing harvest ready badge (special gold/purple badge for Hybrid Mutant!)
        const bobH = Math.sin(t * 4.5 + slotIdx) * 4;
        const hyb = slot.plant.hybridId ? CFG.HYBRID_MAP[slot.plant.hybridId] : null;
        ctx.save();
        ctx.translate(0, -126 + bobH);
        drawRoundedRect(hyb ? -36 : -26, -12, hyb ? 72 : 52, 22, 10);
        ctx.fillStyle = hyb ? '#a855f7' : (isPeak ? '#16a34a' : '#22c55e');
        ctx.fill();
        ctx.strokeStyle = hyb ? '#fde047' : INK;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        drawSoftText(
          hyb ? `${hyb.icon} ĐỘT BIẾN!` : (isPeak ? '★ HÁI ĐỈNH' : '🧺 GẶT'),
          0, -0.5,
          '800 10.5px "Coiny", sans-serif',
          hyb ? '#fef08a' : '#ffffff'
        );
        ctx.restore();
      } else {
        // Progress pill beneath pot
        const pct = Math.max(0.03, Math.min(1, slot.plant.progress));
        drawRoundedRect(-28, 20, 56, 9, 4.5);
        ctx.fillStyle = '#17253d';
        ctx.fill();
        ctx.strokeStyle = slot.waterQuality === 'perfect' ? '#4ade80' : INK;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        drawRoundedRect(-26, 22, 52 * pct, 5, 2.5);
        ctx.fillStyle = slot.waterQuality === 'perfect'
          ? '#4ade80'
          : (slot.waterQuality === 'over' ? '#f87171' : (slot.water > 0.05 ? '#38bdf8' : '#facc15'));
        ctx.fill();

        // Over-watered cute bubbles on soil
        if (slot.waterQuality === 'over') {
          ctx.fillStyle = 'rgba(147, 197, 253, 0.85)';
          ctx.strokeStyle = '#2563eb';
          ctx.lineWidth = 1.2;
          const bOff = (t * 16) % 14;
          ctx.beginPath();
          ctx.arc(-10, -32 - bOff, 3.2, 0, Math.PI * 2);
          ctx.arc(10, -28 - ((bOff + 7) % 14), 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Dry water droplet hint (prompts Hold-to-Water!)
        if (slot.water < 0.28) {
          const dropBob = Math.sin(t * 5 + slotIdx) * 3;
          ctx.save();
          ctx.translate(34, -48 + dropBob);
          ctx.fillStyle = '#38bdf8';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, -10);
          ctx.bezierCurveTo(9, 0, 9, 9, 0, 9);
          ctx.bezierCurveTo(-9, 9, -9, 0, 0, -10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
    } else if (isHover) {
      const hoverHint = ST.runtime.data.selectedTool === 'pot' ? '🪴 Đổi / Cường hóa ★' : '🌱 Gieo hạt';
      drawSoftText(hoverHint, 0, -54, '800 12.5px "Coiny", sans-serif', '#ffffff');
    }

    // Extra visual badge on pots when Pot tool is selected so player knows to tap any pot
    if (ST.runtime.data.selectedTool === 'pot') {
      const potBob = Math.sin(t * 5 + slotIdx) * 2.5;
      ctx.save();
      ctx.translate(0, -48 + potBob);
      drawRoundedRect(-26, -11, 52, 20, 9);
      ctx.fillStyle = isHover ? '#a855f7' : 'rgba(126, 34, 206, 0.9)';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.stroke();
      drawSoftText('🪴 SỬA ★', 0, -0.5, '800 10px "Coiny", sans-serif', '#fef08a');
      ctx.restore();
    }

    ctx.restore();
  }

  function drawPotBody(potCfg, slot, t) {
    // Back soil oval inside pot rim
    ctx.fillStyle = slot.water > 0.05 ? '#5c3317' : '#a96c38';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, -28, 30, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Moist sparkle dots when watered
    if (slot.water > 0.05) {
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.arc(-11, -28, 2.2, 0, Math.PI * 2);
      ctx.arc(8, -26, 1.8, 0, Math.PI * 2);
      ctx.arc(16, -29, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Special rainbow wings on top-tier pot
    if (potCfg.pattern === 'rainbow') {
      const wingFlap = Math.sin(t * 4.5 + slot.swayPhase) * 0.14;
      [-1, 1].forEach(side => {
        ctx.save();
        ctx.translate(side * 28, -10);
        ctx.scale(side, 1);
        ctx.rotate(wingFlap);
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(16, -16, 26, -8, 16, 3);
        ctx.bezierCurveTo(22, 8, 12, 16, 0, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
    }

    // Pot trapezoid body with smooth gradient
    const g = ctx.createLinearGradient(-28, -26, 28, 16);
    g.addColorStop(0, potCfg.bodyTop);
    g.addColorStop(1, potCfg.bodyBot);
    ctx.fillStyle = g;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;

    ctx.beginPath();
    ctx.moveTo(-29, -24);
    ctx.lineTo(29, -24);
    ctx.lineTo(21, 12);
    ctx.quadraticCurveTo(0, 19, -21, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pot unique decorative motifs
    if (potCfg.pattern === 'wave') {
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-22, -7);
      ctx.quadraticCurveTo(-11, -14, 0, -7);
      ctx.quadraticCurveTo(11, 0, 22, -7);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-19, 3);
      ctx.quadraticCurveTo(-9, -3, 0, 3);
      ctx.quadraticCurveTo(9, 9, 19, 3);
      ctx.stroke();
    } else if (potCfg.pattern === 'cat') {
      // Cute Lucky Cat face + ears + red collar & golden bell
      ctx.fillStyle = '#fff7ed';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(-24, -26); ctx.lineTo(-28, -40); ctx.lineTo(-14, -29); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(24, -26); ctx.lineTo(28, -40); ctx.lineTo(14, -29); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Smiling cat eyes
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(-9, -9, 4, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.arc(9, -9, 4, Math.PI, 0); ctx.stroke();
      // Pink cheeks & golden bell
      ctx.fillStyle = '#fda4af';
      ctx.beginPath(); ctx.arc(-16, -4, 3.2, 0, Math.PI * 2); ctx.arc(16, -4, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-18, 2, 36, 4.5);
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(0, 6, 4.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (potCfg.pattern === 'crystal') {
      // Diamond facets
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.moveTo(0, -21); ctx.lineTo(13, -5); ctx.lineTo(0, 11); ctx.lineTo(-13, -5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else if (potCfg.pattern === 'dragon') {
      // Red dragon pearl & golden trim
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, -5, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -5, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fecaca';
      ctx.beginPath();
      ctx.arc(-2, -7, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (potCfg.pattern === 'rainbow') {
      // Pastel rainbow stripes across pot
      const cols = ['#fda4af', '#fde047', '#86efac', '#7dd3fc'];
      for (let i = 0; i < cols.length; i++) {
        ctx.fillStyle = cols[i];
        ctx.fillRect(-20 + i * 10, -16, 10, 22);
      }
      drawMiniStar(0, -5, 6.5, '#fef08a', INK);
    } else {
      // Classic clay terracotta stripe
      ctx.fillStyle = 'rgba(255, 240, 210, 0.28)';
      ctx.fillRect(-24, -10, 48, 6);
    }

    // Front glossy pot rim
    drawRoundedRect(-34, -31, 68, 11, 5.5);
    ctx.fillStyle = potCfg.rim;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Rim specular shine
    drawRoundedRect(-27, -29, 34, 3.5, 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fill();
  }

  function drawPlant(slot, t, floorIdx) {
    const pl = slot.plant;
    const f = CFG.FLOWER_MAP[pl.flowerId];
    if (!f) return;

    const p = pl.progress;
    const wind = Math.sin(t * 2.5 + slot.swayPhase + floorIdx * 0.8) * (0.06 + p * 0.06);

    ctx.save();
    ctx.translate(0, -28);

    // Stage 1: Cute sprout (0 .. 0.25)
    if (p < 0.25) {
      const s = 0.55 + (p / 0.25) * 0.45;
      ctx.scale(s, s);
      ctx.rotate(wind);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -20); ctx.stroke();
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -20); ctx.stroke();

      drawLeaf(-1, -18, -0.7, 13, '#4ade80');
      drawLeaf(1, -18, 0.7, 13, '#22c55e');
      ctx.restore();
      return;
    }

    // Stem height grows smoothly from stage 2 -> stage 4
    const stemH = 24 + Math.min(1, (p - 0.25) / 0.75) * 44;
    const tipX = Math.sin(wind) * stemH * 1.4;
    const tipY = -stemH;

    // Stem with ink outline
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.quadraticCurveTo(tipX * 0.35, tipY * 0.5, tipX, tipY);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = f.stem;
    ctx.lineWidth = 4.6;
    ctx.stroke();

    // Side leaves along stem
    const leafScale = 0.75 + p * 0.4;
    drawLeaf(tipX * 0.32 - 2, tipY * 0.38, -0.8 + wind, 17 * leafScale, '#22c55e');
    drawLeaf(tipX * 0.45 + 2, tipY * 0.54, 0.75 + wind, 16 * leafScale, '#4ade80');

    // Stage 2: Growing leafy stem (0.25 .. 0.60)
    if (p < 0.60) {
      drawLeaf(tipX, tipY, -0.3 + wind, 13, '#86efac');
      drawLeaf(tipX, tipY, 0.35 + wind, 13, '#4ade80');
    } else if (!pl.ready) {
      // Stage 3: Swelling colored bud (0.60 .. 0.99)
      const budGrow = 0.72 + ((p - 0.6) / 0.4) * 0.4;
      ctx.save();
      ctx.translate(tipX, tipY);
      ctx.rotate(wind);
      ctx.scale(budGrow, budGrow);
      ctx.fillStyle = f.petal;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, -8, 10, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Green sepal cupping bud
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.moveTo(-10, -2); ctx.quadraticCurveTo(0, 8, 10, -2); ctx.lineTo(0, 4); ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      // Stage 4: FULL RADIANT BLOOM!
      const bobScale = 1 + Math.sin(t * 3.8 + slot.swayPhase) * 0.045;
      ctx.save();
      ctx.translate(tipX, tipY);
      ctx.rotate(wind * 0.9);
      ctx.scale(bobScale, bobScale);

      // Soft ready-to-harvest shimmer aura behind bloom (rainbow aura if Hybrid Mutant!)
      const hyb = pl.hybridId ? CFG.HYBRID_MAP[pl.hybridId] : null;
      const rg = ctx.createRadialGradient(0, -10, 4, 0, -10, hyb ? 44 : 36);
      if (hyb) {
        rg.addColorStop(0, hyb.glowColor);
        rg.addColorStop(0.55, hyb.beamColor);
        rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      } else {
        rg.addColorStop(0, 'rgba(255, 252, 200, 0.8)');
        rg.addColorStop(1, 'rgba(255, 252, 200, 0)');
      }
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, -10, hyb ? 44 : 36, 0, Math.PI * 2);
      ctx.fill();

      drawBloomByStyle(f, t, slot.swayPhase);

      // Orbiting sparkles around Hybrid Mutant Bloom
      if (hyb) {
        for (let k = 0; k < 3; k++) {
          const a = t * 3.2 + (k * Math.PI * 2) / 3;
          drawMiniStar(Math.cos(a) * 24, -12 + Math.sin(a) * 16, 5, '#fef08a', INK);
        }
      }
      ctx.restore();
    }

    // Caterpillar bug munching on the plant!
    if (pl.bug) {
      drawCaterpillar(tipX * 0.6 + 10, tipY * 0.65, t);
    }

    ctx.restore();
  }

  function drawLeaf(x, y, angle, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(size * 0.55, -size * 0.55, size, 0);
    ctx.quadraticCurveTo(size * 0.55, size * 0.45, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawBloomByStyle(f, t, phase) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;

    if (f.style === 'daisy') {
      // 10 cheerful petals + smiling orange center
      for (let i = 0; i < 10; i++) {
        ctx.save();
        ctx.translate(0, -10);
        ctx.rotate((Math.PI * 2 * i) / 10 + Math.sin(t * 2 + phase) * 0.04);
        ctx.fillStyle = i % 2 === 0 ? f.petal : '#fffef0';
        ctx.beginPath();
        ctx.ellipse(0, -15, 5.8, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = f.center;
      ctx.beginPath(); ctx.arc(0, -10, 10.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      drawCuteSmile(0, -10);
    } else if (f.style === 'rose') {
      // Classic layered spiral red rose
      ctx.fillStyle = '#be123c';
      ctx.beginPath(); ctx.arc(0, -12, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = f.petal;
      for (let i = 0; i < 5; i++) {
        const a = (Math.PI * 2 * i) / 5;
        ctx.beginPath(); ctx.arc(Math.cos(a) * 8, -12 + Math.sin(a) * 7, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = f.petal2;
      ctx.beginPath(); ctx.arc(0, -13, 9.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, -13, 4.5, 0, Math.PI * 1.65);
      ctx.stroke();
    } else if (f.style === 'sunflower') {
      // Big radiant sunflower
      for (let i = 0; i < 12; i++) {
        ctx.save();
        ctx.translate(0, -12);
        ctx.rotate((Math.PI * 2 * i) / 12);
        ctx.fillStyle = i % 2 === 0 ? f.petal : f.petal2;
        ctx.beginPath();
        ctx.ellipse(0, -18, 5.5, 11.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = f.center;
      ctx.beginPath(); ctx.arc(0, -12, 13.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      drawCuteSmile(0, -12, '#fef08a');
    } else if (f.style === 'tulip') {
      // Graceful 3-cupped purple tulip
      const drawCup = (ox, oy, rot, sc) => {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(rot);
        ctx.scale(sc, sc);
        ctx.fillStyle = f.petal2;
        ctx.beginPath();
        ctx.moveTo(-12, -16); ctx.quadraticCurveTo(-16, 4, 0, 8);
        ctx.quadraticCurveTo(16, 4, 12, -16);
        ctx.lineTo(5, -7); ctx.lineTo(0, -20); ctx.lineTo(-5, -7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = f.petal;
        ctx.beginPath(); ctx.ellipse(0, -6, 6.5, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      };
      drawCup(-14, -6, -0.35, 0.72);
      drawCup(14, -6, 0.35, 0.72);
      drawCup(0, -14, 0, 1.0);
    } else if (f.style === 'strawberry') {
      // Bushy green canopy + 3 glossy red strawberries
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.arc(-14, -8, 12, 0, Math.PI * 2); ctx.arc(14, -8, 12, 0, Math.PI * 2); ctx.arc(0, -16, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const berries = [{ x: -13, y: -4 }, { x: 13, y: -3 }, { x: 0, y: -15 }];
      berries.forEach(b => {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.moveTo(0, 11);
        ctx.bezierCurveTo(-11, 4, -10, -8, 0, -7);
        ctx.bezierCurveTo(10, -8, 11, 4, 0, 11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-4, -2, 2, 2); ctx.fillRect(2, -1, 2, 2); ctx.fillRect(-1, 4, 2, 2);
        ctx.restore();
      });
    } else if (f.style === 'lavender') {
      // Three fragrant purple lavender spikes
      const spikes = [{ x: -12, rot: -0.22 }, { x: 12, rot: 0.22 }, { x: 0, rot: 0 }];
      spikes.forEach(sp => {
        ctx.save();
        ctx.translate(sp.x, -4);
        ctx.rotate(sp.rot);
        for (let k = 0; k < 5; k++) {
          ctx.fillStyle = k % 2 === 0 ? f.petal : f.petal2;
          ctx.beginPath();
          ctx.ellipse(-4, -k * 6, 4.5, 4, -0.3, 0, Math.PI * 2);
          ctx.ellipse(4, -k * 6, 4.5, 4, 0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      });
    } else if (f.style === 'lotus') {
      // Vietnamese pink lotus blooming above round pads
      ctx.fillStyle = '#10b981';
      ctx.beginPath(); ctx.ellipse(-16, 2, 14, 6, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(16, 2, 14, 6, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const petals = [-0.85, -0.45, 0.45, 0.85, 0];
      petals.forEach((rot, i) => {
        ctx.save();
        ctx.translate(0, -4);
        ctx.rotate(rot);
        ctx.fillStyle = i === 4 ? f.petal2 : f.petal;
        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.bezierCurveTo(-11, -6, -9, -22, 0, -29);
        ctx.bezierCurveTo(9, -22, 11, -6, 0, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
      ctx.fillStyle = f.center;
      ctx.beginPath(); ctx.arc(0, -10, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (f.style === 'orange') {
      // Mini citrus tree canopy loaded with 3 juicy oranges
      ctx.fillStyle = '#16a34a';
      ctx.beginPath(); ctx.arc(-15, -14, 15, 0, Math.PI * 2); ctx.arc(15, -14, 15, 0, Math.PI * 2); ctx.arc(0, -24, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const fruits = [{ x: -13, y: -11 }, { x: 13, y: -12 }, { x: 0, y: -25 }];
      fruits.forEach(fr => {
        ctx.fillStyle = '#fb923c';
        ctx.beginPath(); ctx.arc(fr.x, fr.y, 9.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fed7aa';
        ctx.beginPath(); ctx.arc(fr.x - 3, fr.y - 3, 2.8, 0, Math.PI * 2); ctx.fill();
      });
    } else if (f.style === 'sakura') {
      // Cloud Sakura blossom cluster
      const blossoms = [{ x: -15, y: -12, s: 0.78 }, { x: 15, y: -10, s: 0.8 }, { x: 0, y: -22, s: 0.95 }];
      blossoms.forEach(bl => {
        ctx.save();
        ctx.translate(bl.x, bl.y);
        ctx.scale(bl.s, bl.s);
        for (let i = 0; i < 5; i++) {
          ctx.save();
          ctx.rotate((Math.PI * 2 * i) / 5);
          ctx.fillStyle = i % 2 === 0 ? f.petal : f.petal2;
          ctx.beginPath();
          ctx.ellipse(0, -10, 6, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = f.center;
        ctx.beginPath(); ctx.arc(0, 0, 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
    } else {
      // Mythical Moonflower (Tuyết Liên Trăng Vàng)
      ctx.save();
      ctx.translate(0, -16);
      ctx.rotate(t * 0.6);
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#fef08a';
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(-6, -15); ctx.lineTo(0, -27); ctx.lineTo(6, -15); ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, -16, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      drawMiniStar(0, -16, 6.5, '#facc15', INK);
    }
  }

  function drawCuteSmile(x, y, col) {
    ctx.fillStyle = col || INK;
    ctx.beginPath();
    ctx.arc(x - 3.5, y - 1.5, 1.6, 0, Math.PI * 2);
    ctx.arc(x + 3.5, y - 1.5, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = col || INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y + 1, 3.5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  function drawCaterpillar(x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    for (let i = 2; i >= 0; i--) {
      const wiggle = Math.sin(t * 9 + i * 1.1) * 2.5;
      ctx.fillStyle = i === 0 ? '#a3e635' : '#65a30d';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-i * 7, wiggle, i === 0 ? 7.5 : 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Googly eyes
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(2, -2, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(2.8, -2, 1.3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // =========================================================================
  // 5. FLOATING SKY LANDMARKS (WORKSHOP, BALLOON, TÝ TÓC DỰNG, HELPERS)
  // =========================================================================
  function drawLandmarks(t) {
    const d = ST.runtime.data;

    // A. FLOATING WORKSHOP HOUSE (Top-Left)
    const wk = GM.LANDMARKS.workshop;
    const wkBob = Math.sin(t * 1.8) * 5;
    const isWorking = d.machines.tea_machine.queue.some(q => !q.ready)
      || d.machines.perfume_machine.queue.some(q => !q.ready);
    const hasCraftReady = d.machines.tea_machine.queue.some(q => q.ready)
      || d.machines.perfume_machine.queue.some(q => q.ready);

    ctx.save();
    ctx.translate(wk.x, wk.y + wkBob);
    if (GM.fx.hoverLandmark === 'workshop') ctx.scale(1.06, 1.06);

    // Mini cloud pad
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-34, 24, 18, 0, Math.PI * 2);
    ctx.arc(0, 26, 24, 0, Math.PI * 2);
    ctx.arc(34, 24, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Chimney + rising aromatic puffs when crafting
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(14, -34, 12, 22);
    ctx.strokeRect(14, -34, 12, 22);
    if (isWorking) {
      for (let i = 0; i < 3; i++) {
        const pt = (t * 0.9 + i * 0.33) % 1;
        ctx.fillStyle = `rgba(255, 255, 255, ${(1 - pt) * 0.8})`;
        ctx.beginPath();
        ctx.arc(20 + Math.sin(pt * 6) * 5, -40 - pt * 26, 4 + pt * 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Cozy timber house body
    drawRoundedRect(-30, -14, 60, 36, 7);
    ctx.fillStyle = '#fef3c7';
    ctx.fill();
    ctx.stroke();
    // Pitched purple/blue roof
    ctx.fillStyle = '#a855f7';
    ctx.beginPath();
    ctx.moveTo(-38, -12); ctx.lineTo(0, -40); ctx.lineTo(38, -12); ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Door & glowing window
    drawRoundedRect(-8, 2, 16, 20, 6);
    ctx.fillStyle = '#b45309';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(-18, -1, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Label tag
    drawRoundedRect(-50, 34, 100, 21, 9);
    ctx.fillStyle = hasCraftReady ? '#22c55e' : '#7e22ce';
    ctx.fill();
    ctx.stroke();
    drawSoftText(hasCraftReady ? '✨ XƯỞNG XONG!' : '🏭 XƯỞNG MÂY', 0, 45, '800 11px "Coiny", sans-serif', '#ffffff');
    ctx.restore();

    // B. HOT AIR DELIVERY BALLOON (Top-Right)
    const bl = GM.LANDMARKS.balloon;
    const blY = bl.y + GM.fx.balloon.offsetY;
    let orderReady = false;
    for (let i = 0; i < d.orders.length; i++) {
      if (ST.isOrderFulfillable(d, d.orders[i])) { orderReady = true; break; }
    }

    ctx.save();
    ctx.translate(bl.x, blY);
    if (GM.fx.hoverLandmark === 'balloon') ctx.scale(1.06, 1.06);

    // Ropes & woven basket
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-12, 12); ctx.lineTo(-10, 30);
    ctx.moveTo(12, 12); ctx.lineTo(10, 30);
    ctx.stroke();

    drawRoundedRect(-14, 28, 28, 18, 5);
    ctx.fillStyle = '#d97706';
    ctx.fill();
    ctx.stroke();

    // Balloon envelope with colorful stripes
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, -18, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.ellipse(0, -18, 17, 33, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(0, -18, 6, 33, 0, 0, Math.PI * 2);
    ctx.fill();

    // Specular shine
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.ellipse(-15, -30, 6, 11, -0.4, 0, Math.PI * 2);
    ctx.fill();

    // Label pill
    drawRoundedRect(-52, 48, 104, 22, 9);
    ctx.fillStyle = orderReady ? '#22c55e' : '#ec4899';
    ctx.fill();
    ctx.stroke();
    drawSoftText(orderReady ? '🎈 GIAO ĐƠN!' : '🎈 ĐƠN HÀNG', 0, 59.5, '800 11px "Coiny", sans-serif', '#ffffff');
    ctx.restore();

    // C. MASCOT TÝ TÓC DỰNG (Farmer Helper on Left Mini Cloud)
    drawMascotTy(t);

    // D. HELPER BEES & AUTO RAIN CLOUD
    for (let i = 0; i < GM.fx.ambientBees.length; i++) {
      const b = GM.fx.ambientBees[i];
      drawCuteBee(b.x, b.y, t + i);
    }
    if (GM.fx.helperCloud.active) {
      drawHelperRainCloud(GM.fx.helperCloud.x, GM.fx.helperCloud.y, t);
    }
  }

  function drawMascotTy(t) {
    const m = GM.LANDMARKS.mascot;
    const hopY = Math.sin(GM.fx.mascot.hop * Math.PI) * 18;
    const bob = Math.sin(t * 2.4) * 4 - hopY;

    ctx.save();
    ctx.translate(m.x, m.y + bob);
    if (GM.fx.hoverLandmark === 'mascot') ctx.scale(1.07, 1.07);

    // Mini floating cloud under Tý
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-18, 28, 13, 0, Math.PI * 2);
    ctx.arc(0, 28, 17, 0, Math.PI * 2);
    ctx.arc(18, 28, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Signature blue shorts & orange shirt with yellow stripe
    drawRoundedRect(-12, 10, 24, 12, 4);
    ctx.fillStyle = '#2563eb';
    ctx.fill();
    ctx.stroke();

    drawRoundedRect(-14, -10, 28, 22, 8);
    ctx.fillStyle = '#ff6b2b';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-13, -1, 26, 5);

    // Head
    ctx.fillStyle = '#ffdbac';
    ctx.beginPath();
    ctx.arc(0, -23, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Signature spiky black hair
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(-13, -27);
    ctx.lineTo(-16, -38);
    ctx.lineTo(-6, -34);
    ctx.lineTo(0, -44);
    ctx.lineTo(6, -34);
    ctx.lineTo(15, -38);
    ctx.lineTo(13, -27);
    ctx.quadraticCurveTo(0, -32, -13, -27);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cute Vietnamese Nón Lá tilted on top
    ctx.save();
    ctx.translate(-3, -38);
    ctx.rotate(-0.22);
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-20, 6); ctx.lineTo(0, -11); ctx.lineTo(20, 6); ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Expressive eyes & mouth
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(-4.5, -23, 3.2, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(4.5, -23, 3.2, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(-3.8, -23, 1.5, 0, Math.PI * 2); ctx.arc(5.2, -23, 1.5, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    if (GM.fx.mascot.mood === 'alert') {
      ctx.arc(0.5, -14, 3.8, 0, Math.PI * 2);
    } else {
      ctx.arc(0.5, -16, 4.5, 0, Math.PI);
    }
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Speech bubble when Tý talks
    if (GM.fx.mascot.speech) {
      ctx.save();
      ctx.font = '800 12px "Baloo 2", sans-serif';
      const tw = Math.min(250, ctx.measureText(GM.fx.mascot.speech).width + 24);
      const bx = m.x + 36;
      const by = m.y - 72 + bob;
      drawRoundedRect(bx, by, tw, 30, 12);
      ctx.fillStyle = '#fffef2';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(GM.fx.mascot.speech, bx + 12, by + 15.5, tw - 20);
      ctx.restore();
    }
  }

  function drawCuteBee(x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    const flap = Math.sin(t * 28) * 4;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(-3, -8 + flap * 0.3, 5, 3.5, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(3, -8 - flap * 0.3, 5, 3.5, 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.ellipse(0, 0, 9, 6.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.fillRect(-3, -6, 2.5, 12);
    ctx.fillRect(2, -5.5, 2.5, 11);
    ctx.restore();
  }

  function drawHelperRainCloud(x, y, t) {
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 5) * 4);
    ctx.fillStyle = '#7dd3fc';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(-16, 4, 14, 0, Math.PI * 2);
    ctx.arc(0, -4, 18, 0, Math.PI * 2);
    ctx.arc(16, 4, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawCuteSmile(0, 1);
    ctx.restore();
  }

  // =========================================================================
  // 6. FOREGROUND FX: CRITTERS, WATER CANS, FLIP-FLOPS, PARTICLES, FLYERS
  // =========================================================================
  function drawCritters(t) {
    for (let i = 0; i < GM.fx.critters.length; i++) {
      const c = GM.fx.critters[i];
      ctx.save();
      ctx.translate(c.x, c.y);

      // Inviting golden catch aura
      const pulse = 1 + Math.sin(t * 7 + i) * 0.14;
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 26 * pulse);
      g.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
      g.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 26 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Drawn butterfly / ladybug vector
      const dir = c.vx >= 0 ? 1 : -1;
      ctx.scale(dir, 1);
      if (c.type.id === 'butterfly') {
        const wing = 0.55 + Math.abs(Math.sin(t * 16 + i)) * 0.55;
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(-6, -4, 11 * wing, 8, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f472b6';
        ctx.beginPath(); ctx.ellipse(-5, 6, 8 * wing, 6, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath(); ctx.ellipse(2, 0, 4, 10, 0.2, 0, Math.PI * 2); ctx.fill();
      } else if (c.type.id === 'ladybug') {
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(0, 0, 12, 9.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath(); ctx.arc(9, 0, 5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(-4, -3, 2.2, 0, Math.PI * 2); ctx.arc(-2, 4, 2.2, 0, Math.PI * 2); ctx.arc(3, -2, 2, 0, Math.PI * 2); ctx.fill();
      } else {
        drawCuteBee(0, 0, t);
      }

      ctx.restore();
    }
  }

  function drawWaterCans() {
    for (let i = 0; i < GM.fx.waterCans.length; i++) {
      const wc = GM.fx.waterCans[i];
      const pos = GM.getSlotScreenPos(wc.floorIdx, wc.slotIdx);
      const p = wc.t / wc.dur;
      const tilt = p < 0.2 ? (p / 0.2) * -0.62 : p > 0.8 ? ((1 - p) / 0.2) * -0.62 : -0.62;
      const alpha = p < 0.15 ? p / 0.15 : p > 0.82 ? (1 - p) / 0.18 : 1;
      drawCanSprite(pos.x + 36, pos.y - 98, tilt, alpha);
    }

    // Active Hold-to-Water Sweet Spot Gauge!
    const wh = GM.fx.wateringHold;
    if (!wh) return;
    const fl = ST.runtime.data.floors[wh.floorIdx];
    const slot = fl && fl.slots[wh.slotIdx];
    if (!slot) return;

    const pos = GM.getSlotScreenPos(wh.floorIdx, wh.slotIdx);
    const w = Math.max(0, Math.min(1, slot.water));
    const inSweet = w >= CFG.WATER_SWEET.min && w <= CFG.WATER_SWEET.max;
    const isOver = w >= CFG.WATER_SWEET.over;

    drawCanSprite(pos.x + 38, pos.y - 102, -0.64, 1);

    // Semicircle moisture arc gauge right around the pot
    ctx.save();
    ctx.translate(pos.x, pos.y - 34);
    const R = 54;
    const startA = Math.PI * 1.08;
    const sweep = Math.PI * 0.84;

    // Dark backing arc
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(0, 0, R, startA, startA + sweep);
    ctx.stroke();

    // Sweet spot green band (0.64 .. 0.88)
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, R, startA + sweep * CFG.WATER_SWEET.min, startA + sweep * CFG.WATER_SWEET.max);
    ctx.stroke();

    // Over-water danger tip (0.94 .. 1.0)
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, R, startA + sweep * 0.93, startA + sweep);
    ctx.stroke();

    // Current fill arc
    ctx.strokeStyle = isOver ? '#ef4444' : (inSweet ? '#4ade80' : '#38bdf8');
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.arc(0, 0, R, startA, startA + sweep * w);
    ctx.stroke();

    // Bright pointer dot at tip
    const ang = startA + sweep * w;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(Math.cos(ang) * R, Math.sin(ang) * R, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Instant coaching label above arc
    const lbl = isOver ? '💦 SẮP ÚNG!' : (inSweet ? '★ THẢ NGAY CHUẨN!' : '💧 GIỮ TỚI VÙNG XANH');
    drawSoftText(lbl, 0, -R - 18, '800 12.5px "Coiny", "Baloo 2", sans-serif', inSweet ? '#86efac' : (isOver ? '#fca5a5' : '#fff9c4'));
    ctx.restore();
  }

  function drawCanSprite(x, y, tilt, alpha) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(x, y);
    ctx.rotate(tilt);

    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-16, 4); ctx.lineTo(-38, -8); ctx.lineTo(-34, -15); ctx.lineTo(-14, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(-16, -14, 34, 28, 7);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(18, 0, 10, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();
    drawRoundedRect(-11, -10, 22, 6, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fill();
    ctx.restore();
  }

  function drawCrowThief(t) {
    const cr = GM.fx.crow;
    if (!cr) return;

    ctx.save();
    ctx.translate(cr.x, cr.y);
    const flap = Math.sin(t * 22) * 16;
    if (cr.hitFlash > 0) ctx.rotate((Math.random() - 0.5) * 0.3);

    // Flapping dark wings
    ctx.fillStyle = cr.hitFlash > 0 ? '#fca5a5' : '#1e293b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-10, -4); ctx.quadraticCurveTo(-36, -24 + flap, -44, 4 + flap * 0.5); ctx.quadraticCurveTo(-24, 10, -8, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(10, -4); ctx.quadraticCurveTo(36, -24 + flap, 44, 4 + flap * 0.5); ctx.quadraticCurveTo(24, 10, 8, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Chubby crow body & head
    ctx.fillStyle = cr.hitFlash > 0 ? '#fecaca' : '#0f172a';
    ctx.beginPath();
    ctx.ellipse(0, 4, 21, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -14, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cool neighborhood sunglasses!
    ctx.fillStyle = '#020617';
    drawRoundedRect(-13, -20, 11, 8, 2); ctx.fill();
    drawRoundedRect(2, -20, 11, 8, 2); ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-11, -18, 5, 3);
    ctx.fillRect(4, -18, 5, 3);

    // Sharp yellow beak
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-5, -10); ctx.lineTo(5, -10); ctx.lineTo(0, 1); ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // HP bar + Tap prompt above crow
    if (cr.state !== 'flee') {
      drawRoundedRect(-38, -48, 76, 20, 9);
      ctx.fillStyle = '#dc2626';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      drawSoftText(`🩴 ĐẬP! (${cr.hp}/${cr.maxHp})`, 0, -37.5, '800 10.5px "Coiny", sans-serif', '#fff9c4');

      // Steal countdown bar
      if (cr.state === 'stealing') {
        drawRoundedRect(-28, 25, 56, 7, 3.5);
        ctx.fillStyle = '#17253d';
        ctx.fill();
        ctx.fillStyle = '#facc15';
        drawRoundedRect(-26, 26.5, 52 * Math.min(1, cr.stealProg), 4, 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawFallingLoots(t) {
    for (let i = 0; i < GM.fx.loots.length; i++) {
      const l = GM.fx.loots[i];
      const blink = l.age > l.maxAge - 1.4 && Math.floor(t * 12) % 2 === 0;
      ctx.save();
      ctx.translate(l.x, l.y);
      if (blink) ctx.globalAlpha = 0.45;

      // Inviting magnetic glow halo
      const g = ctx.createRadialGradient(0, 0, 3, 0, 0, 24);
      g.addColorStop(0, l.kind === 'dust' ? 'rgba(249, 168, 212, 0.85)' : 'rgba(254, 240, 138, 0.85)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();

      // Mini pink-white parachute for falling sky gifts!
      if (l.parachute) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-12, -16); ctx.lineTo(-3, -2);
        ctx.moveTo(12, -16); ctx.lineTo(3, -2);
        ctx.stroke();

        ctx.fillStyle = l.kind === 'dust' ? '#f472b6' : '#38bdf8';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, -16, 15, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, -16, 7, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
      }

      // Glossy coin / fairy dust / fert badge
      const spinX = l.kind === 'gold' ? (0.65 + Math.abs(Math.cos(t * 5 + l.phase)) * 0.35) : 1;
      ctx.scale(spinX, 1);
      ctx.fillStyle = l.kind === 'dust' ? '#f472b6' : (l.kind === 'fert' ? '#4ade80' : '#facc15');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = '14px "Baloo 2", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(l.kind === 'dust' ? '✨' : (l.kind === 'fert' ? '🧪' : '🪙'), 0, 1);
      ctx.restore();
    }
  }

  function drawFeverAura(t) {
    const fTimer = ST.runtime.data.fever.activeTimer;
    if (fTimer <= 0) return;

    // Warm golden screen border shimmer + floating fever banner
    ctx.save();
    const alpha = 0.25 + Math.sin(t * 8) * 0.1;
    ctx.strokeStyle = `rgba(253, 224, 71, ${alpha.toFixed(2)})`;
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, W - 18, H - 18);

    drawRoundedRect(W * 0.5 - 210, 14, 420, 32, 16);
    ctx.fillStyle = 'rgba(234, 88, 12, 0.92)';
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    drawSoftText(
      `☀️ GIỜ NẮNG VÀNG x3 TỐC ĐỘ (${Math.ceil(fTimer)}s) • LƯỚT HỨNG XU!`,
      W * 0.5, 30.5,
      '800 13px "Coiny", "Baloo 2", sans-serif',
      '#fff9c4'
    );
    ctx.restore();
  }

  function drawFlipFlops() {
    for (let i = 0; i < GM.fx.flipFlops.length; i++) {
      const ff = GM.fx.flipFlops[i];
      const pos = GM.getSlotScreenPos(ff.floorIdx, ff.slotIdx);
      const p = Math.min(1, ff.t / ff.dur);
      const ease = 1 - Math.pow(1 - p, 3);
      const x = ff.startX + (pos.x - ff.startX) * ease;
      const y = ff.startY + (pos.y - 62 - ff.startY) * ease;

      // Iconic Yellow Dép Tông Lào (Vietnamese Neighborhood Artifact!)
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(p * Math.PI * 3.4);
      ctx.scale(1.15, 1.15);

      // Curved yellow sole
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.bezierCurveTo(13, -22, 14, -8, 12, 4);
      ctx.bezierCurveTo(10, 15, 8, 22, 0, 22);
      ctx.bezierCurveTo(-8, 22, -10, 15, -11, 4);
      ctx.bezierCurveTo(-14, -8, -12, -22, 0, -22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Y-strap in orange-amber with highlight toe-post
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7.2;
      ctx.beginPath();
      ctx.moveTo(-10, 4); ctx.quadraticCurveTo(-7, -7, 0, -11); ctx.quadraticCurveTo(7, -7, 10, 4);
      ctx.moveTo(0, -11); ctx.lineTo(0, -14);
      ctx.stroke();

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3.6;
      ctx.stroke();

      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, -11, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }

  function drawParticles() {
    for (let i = 0; i < GM.fx.particles.length; i++) {
      const p = GM.fx.particles[i];
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);

      if (p.shape === 'star') {
        drawMiniStar(0, 0, p.size * 1.1, p.color, INK);
      } else if (p.shape === 'petal') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 1.15, p.size * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'drop') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.6, p.size * 1.25, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawFlyers() {
    ctx.save();
    ctx.font = '22px "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < GM.fx.flyers.length; i++) {
      const f = GM.fx.flyers[i];
      const t = Math.max(0, Math.min(1, f.t));
      const inv = 1 - t;
      // Quadratic Bezier interpolation
      const x = inv * inv * f.x0 + 2 * inv * t * f.cx + t * t * f.x1;
      const y = inv * inv * f.y0 + 2 * inv * t * f.cy + t * t * f.y1;
      const sc = 0.85 + Math.sin(t * Math.PI) * 0.45;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      ctx.fillText(f.icon, 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawStarbursts() {
    for (let i = 0; i < GM.fx.starbursts.length; i++) {
      const sb = GM.fx.starbursts[i];
      const p = 1 - sb.life / sb.maxLife;
      const sc = p < 0.2 ? (p / 0.2) * 1.18 : p > 0.72 ? 1.18 * (1 - (p - 0.72) / 0.28) : 1.05;
      if (sc <= 0.05) continue;

      ctx.save();
      ctx.translate(sb.x, sb.y);
      ctx.scale(sc, sc);

      ctx.fillStyle = sb.bgColor;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      const spikes = 12;
      for (let k = 0; k < spikes * 2; k++) {
        const r = k % 2 === 0 ? 44 : 24;
        const a = (Math.PI * k) / spikes;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r * 0.78;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      drawSoftText(sb.text, 0, 1, '800 13px "Coiny", "Baloo 2", sans-serif', sb.textColor);
      ctx.restore();
    }
  }

  function drawPopups() {
    for (let i = 0; i < GM.fx.popups.length; i++) {
      const pop = GM.fx.popups[i];
      const alpha = Math.max(0, Math.min(1, pop.life / (pop.maxLife * 0.55)));
      ctx.save();
      ctx.globalAlpha = alpha;
      drawSoftText(
        pop.text,
        pop.x,
        pop.y,
        `800 ${pop.size}px "Coiny", "Baloo 2", sans-serif`,
        pop.color
      );
      ctx.restore();
    }
  }

  function drawRainOverlay() {
    ctx.save();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < GM.fx.rainDrops.length; i++) {
      const rd = GM.fx.rainDrops[i];
      ctx.moveTo(rd.x, rd.y);
      ctx.lineTo(rd.x - rd.len * 0.22, rd.y + rd.len);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawMiniStar(x, y, r, fill, stroke) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke || INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.45;
      const a = (Math.PI * i) / 5 - Math.PI * 0.5;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // =========================================================================
  // MAIN FRAME RENDER
  // =========================================================================
  function render() {
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const d = ST.runtime.data;
    const t = GM.fx.time;
    const weather = CFG.WEATHERS[d.weather.index] || CFG.WEATHERS[0];

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Apply uniform virtual transform + optional micro screen-shake
    let shX = 0;
    let shY = 0;
    if (GM.fx.shakeTime > 0 && GM.fx.shakeMag > 0) {
      shX = (Math.random() - 0.5) * GM.fx.shakeMag * 2;
      shY = (Math.random() - 0.5) * GM.fx.shakeMag * 2;
    }

    ctx.translate(viewOffsetX + shX, viewOffsetY + shY);
    ctx.scale(viewScale, viewScale);

    // 1. Dynamic sky, sun/moon, rainbow, distant castle, rooftops & parallax clouds
    drawSkyAndBackdrop(t, weather, GM.fx.cameraY);

    // 2. Giant central beanstalk
    drawBeanstalk(t, GM.fx.cameraY);

    // 3. All visible cloud floors (bottom to top so upper blossoms overlap cleanly)
    for (let f = 0; f < d.floors.length; f++) {
      drawCloudFloor(f, t);
    }

    // 4. Floating sky landmarks & mascot Tý Tóc Dựng
    drawLandmarks(t);

    // 5. Weather rain foreground
    if (weather.id === 'rain') {
      drawRainOverlay();
    }

    // 6. Interactive critters, Crow Thief, Falling Loots, animated watering cans & gauge, flying Dép Tông Lào, particles & popups
    drawCritters(t);
    drawCrowThief(t);
    drawFallingLoots(t);
    drawWaterCans();
    drawFlipFlops();
    drawParticles();
    drawFlyers();
    drawStarbursts();
    drawPopups();
    drawFeverAura(t);

    ctx.restore();
  }

  return {
    init,
    resize,
    clientToVirtual,
    render
  };
})();
