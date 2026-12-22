'use strict';

/* =========================================================================
   PICO XÓM TRỌ — 60FPS 2000s CARTOON VECTOR CANVAS RENDERER (HUB + 18 LEVELS)
   Strictly no hard text outlines; uses Coiny / Baloo 2 with soft shadows.
   ========================================================================= */
const ctx = dom.canvas ? dom.canvas.getContext('2d') : null;
let renderScale = 1;
let renderOffX = 0;
let renderOffY = 0;

function resizeCanvas() {
  if (!dom.canvas || !dom.stageWrap) return;
  const rect = dom.stageWrap.getBoundingClientRect();
  const cssW = Math.max(240, Math.floor(rect.width));
  const cssH = Math.max(160, Math.floor(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  dom.canvas.width = Math.round(cssW * dpr);
  dom.canvas.height = Math.round(cssH * dpr);

  const scaleX = cssW / WORLD_W;
  const scaleY = cssH / WORLD_H;
  renderScale = Math.min(scaleX, scaleY);
  renderOffX = (cssW - WORLD_W * renderScale) * 0.5;
  renderOffY = (cssH - WORLD_H * renderScale) * 0.5;
}

function clientToWorld(clientX, clientY) {
  if (!dom.canvas) return { x: -1, y: -1 };
  const rect = dom.canvas.getBoundingClientRect();
  const lx = clientX - rect.left;
  const ly = clientY - rect.top;
  return {
    x: (lx - renderOffX) / renderScale,
    y: (ly - renderOffY) / renderScale
  };
}

function drawRoundRect(c, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  c.beginPath();
  c.moveTo(x + rad, y);
  c.arcTo(x + w, y, x + w, y + h, rad);
  c.arcTo(x + w, y + h, x, y + h, rad);
  c.arcTo(x, y + h, x, y, rad);
  c.arcTo(x, y, x + w, y, rad);
  c.closePath();
}

function fillSoftText(c, text, x, y, font, color, align) {
  c.save();
  c.font = font;
  c.textAlign = align || 'center';
  c.textBaseline = 'middle';
  c.shadowColor = 'rgba(10, 20, 42, 0.52)';
  c.shadowBlur = 5;
  c.shadowOffsetX = 0;
  c.shadowOffsetY = 2;
  c.fillStyle = color || '#ffffff';
  c.fillText(text, x, y);
  c.restore();
}

/* -------------------------------------------------------------------------
   THEMED 2000s BACKGROUNDS
   ------------------------------------------------------------------------- */
function drawBackground(c, theme, t) {
  if (theme === 'morning') {
    const grad = c.createLinearGradient(0, 0, 0, WORLD_H);
    grad.addColorStop(0, '#2ea8ff');
    grad.addColorStop(0.65, '#93e4ff');
    grad.addColorStop(1, '#fff3bf');
    c.fillStyle = grad;
    c.fillRect(0, 0, WORLD_W, WORLD_H);

    c.fillStyle = 'rgba(255, 249, 196, 0.45)';
    c.beginPath(); c.arc(1080, 110, 68, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fef08a';
    c.beginPath(); c.arc(1080, 110, 40, 0, Math.PI * 2); c.fill();

    drawClouds(c, t, 'rgba(255,255,255,0.88)');
    drawTubeHouses(c, '#6ea4d4', '#86b8e3', 440);
    if (!state.level.isHub) drawClothesline(c, t);
  } else if (theme === 'canal') {
    const grad = c.createLinearGradient(0, 0, 0, WORLD_H);
    grad.addColorStop(0, '#1d9bf0');
    grad.addColorStop(0.6, '#7dd3fc');
    grad.addColorStop(1, '#e0f2fe');
    c.fillStyle = grad;
    c.fillRect(0, 0, WORLD_W, WORLD_H);

    drawClouds(c, t * 1.2, 'rgba(255,255,255,0.9)');
    drawTubeHouses(c, '#5d98c9', '#75aedb', 420);

    if (state.levelIndex === 1) {
      c.save();
      c.fillStyle = '#fef3c7';
      c.strokeStyle = '#1b2234';
      c.lineWidth = 3;
      drawRoundRect(c, 960, 260, 250, 220, 10);
      c.fill(); c.stroke();
      for (let i = 0; i < 6; i++) {
        c.fillStyle = i % 2 === 0 ? '#ef4444' : '#ffffff';
        c.fillRect(954 + i * 44, 252, 44, 26);
      }
      c.strokeRect(954, 252, 264, 26);
      c.fillStyle = '#dc2626';
      drawRoundRect(c, 982, 214, 206, 36, 8);
      c.fill(); c.stroke();
      fillSoftText(c, 'TẠP HÓA BÀ TƯ', 1085, 232, '800 17px Coiny, "Baloo 2", sans-serif', '#fef08a');
      c.restore();
    }
  } else if (theme === 'tower') {
    const grad = c.createLinearGradient(0, 0, 0, WORLD_H);
    grad.addColorStop(0, '#38bdf8');
    grad.addColorStop(0.58, '#bae6fd');
    grad.addColorStop(1, '#fde68a');
    c.fillStyle = grad;
    c.fillRect(0, 0, WORLD_W, WORLD_H);

    drawClouds(c, t * 0.8, 'rgba(255,255,255,0.82)');
    c.save();
    const blocks = [[110, 190, 190, 390], [430, 150, 220, 430], [870, 170, 240, 410]];
    for (let i = 0; i < blocks.length; i++) {
      const [bx, by, bw, bh] = blocks[i];
      c.fillStyle = i % 2 === 0 ? '#e5c17b' : '#d6b068';
      c.fillRect(bx, by, bw, bh);
      c.fillStyle = '#15803d';
      for (let wy = by + 26; wy < 510; wy += 52) {
        for (let wx = bx + 20; wx < bx + bw - 26; wx += 42) c.fillRect(wx, wy, 22, 30);
      }
    }
    c.restore();
  } else if (theme === 'night') {
    const grad = c.createLinearGradient(0, 0, 0, WORLD_H);
    grad.addColorStop(0, '#09142e');
    grad.addColorStop(0.62, '#172d5e');
    grad.addColorStop(1, '#1e3a8a');
    c.fillStyle = grad;
    c.fillRect(0, 0, WORLD_W, WORLD_H);

    c.fillStyle = '#fef9c3';
    for (let i = 0; i < 36; i++) {
      const sx = (i * 197 + 43) % WORLD_W;
      const sy = (i * 89 + 30) % 290;
      c.globalAlpha = 0.45 + 0.55 * Math.sin(t * 2.4 + i);
      c.beginPath(); c.arc(sx, sy, (i % 3) * 0.7 + 1.2, 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 1;

    c.fillStyle = '#fef08a';
    c.beginPath(); c.arc(1070, 108, 36, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#0e1d42';
    c.beginPath(); c.arc(1086, 98, 32, 0, Math.PI * 2); c.fill();

    c.save();
    const poleXs = [210, 620, 1010];
    for (let i = 0; i < poleXs.length; i++) {
      const px = poleXs[i];
      c.fillStyle = '#334155';
      c.fillRect(px - 10, 90, 20, 510);
      c.fillStyle = '#475569';
      c.fillRect(px - 42, 130, 84, 10);
      c.fillRect(px - 36, 165, 72, 8);
    }
    c.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(0, 145); c.quadraticCurveTo(105, 195, 210, 135);
    c.quadraticCurveTo(415, 205, 620, 135);
    c.quadraticCurveTo(815, 205, 1010, 135);
    c.quadraticCurveTo(1145, 185, 1280, 145);
    c.stroke();
    c.restore();
  } else if (theme === 'arcade') {
    const grad = c.createLinearGradient(0, 0, 0, WORLD_H);
    grad.addColorStop(0, '#130b2e');
    grad.addColorStop(0.55, '#1e1b4b');
    grad.addColorStop(1, '#311052');
    c.fillStyle = grad;
    c.fillRect(0, 0, WORLD_W, WORLD_H);

    c.save();
    c.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    c.lineWidth = 1.5;
    for (let x = 40; x < WORLD_W; x += 40) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, WORLD_H); c.stroke(); }
    for (let y = 40; y < WORLD_H; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(WORLD_W, y); c.stroke(); }
    if (!state.level.isHub && state.levelIndex === 4) {
      c.fillStyle = 'rgba(15, 23, 42, 0.72)';
      c.strokeStyle = '#ec4899';
      c.lineWidth = 3;
      drawRoundRect(c, 450, 52, 340, 52, 14);
      c.fill(); c.stroke();
      fillSoftText(c, 'TIỆM NET CỎ 2000', 620, 79, '800 22px Coiny, "Baloo 2", sans-serif', '#38bdf8');
    }
    c.restore();
  } else {
    const grad = c.createLinearGradient(0, 0, 0, WORLD_H);
    grad.addColorStop(0, '#3b1566');
    grad.addColorStop(0.32, '#c2410c');
    grad.addColorStop(0.68, '#fb923c');
    grad.addColorStop(1, '#fef08a');
    c.fillStyle = grad;
    c.fillRect(0, 0, WORLD_W, WORLD_H);

    c.fillStyle = 'rgba(254, 240, 138, 0.28)';
    c.beginPath(); c.arc(640, 260, 145, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fef08a';
    c.beginPath(); c.arc(640, 260, 92, 0, Math.PI * 2); c.fill();

    drawClouds(c, t * 0.9, 'rgba(255, 228, 196, 0.65)');
    drawTubeHouses(c, '#7c2d12', '#9a3412', 455);
  }
}

function drawClouds(c, t, color) {
  c.fillStyle = color;
  const seeds = [[140, 95, 1.0], [470, 74, 0.85], [820, 108, 1.1], [1160, 80, 0.9]];
  for (let i = 0; i < seeds.length; i++) {
    const x = ((seeds[i][0] + t * (10 + i * 3)) % (WORLD_W + 180)) - 90;
    const y = seeds[i][1];
    const s = seeds[i][2];
    c.beginPath();
    c.arc(x, y, 22 * s, 0, Math.PI * 2);
    c.arc(x + 24 * s, y - 8 * s, 28 * s, 0, Math.PI * 2);
    c.arc(x + 50 * s, y, 21 * s, 0, Math.PI * 2);
    c.fill();
  }
}

function drawTubeHouses(c, c1, c2, baseY) {
  const widths = [74, 58, 86, 62, 78, 56, 92, 66, 80, 60, 84, 72, 64, 90, 68, 76, 88];
  let x = 40;
  for (let i = 0; i < widths.length && x < WORLD_W - 40; i++) {
    const w = widths[i];
    const h = 95 + ((i * 47) % 105);
    c.fillStyle = i % 2 === 0 ? c1 : c2;
    c.fillRect(x, baseY - h + 150, w - 4, h + 120);
    c.fillStyle = 'rgba(255, 248, 200, 0.35)';
    for (let wy = baseY - h + 170; wy < baseY + 120; wy += 28) {
      c.fillRect(x + 12, wy, 12, 16);
      if (w > 66) c.fillRect(x + w - 28, wy, 12, 16);
    }
    x += w;
  }
}

function drawClothesline(c, t) {
  c.save();
  c.strokeStyle = '#334155';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(40, 155);
  c.quadraticCurveTo(320, 200, 620, 148);
  c.stroke();
  const colors = ['#ef4444', '#38bdf8', '#fde047', '#ec4899'];
  for (let i = 0; i < 4; i++) {
    const u = 0.2 + i * 0.2;
    const x = 40 + (620 - 40) * u;
    const y = (1 - u) * (1 - u) * 155 + 2 * (1 - u) * u * 200 + u * u * 148;
    c.save();
    c.translate(x, y);
    c.rotate(Math.sin(t * 2.5 + i) * 0.08);
    c.fillStyle = colors[i];
    c.strokeStyle = '#1b2234';
    c.lineWidth = 2;
    c.fillRect(-10, 0, 20, 24);
    c.strokeRect(-10, 0, 20, 24);
    c.restore();
  }
  c.restore();
}

/* -------------------------------------------------------------------------
   PICO PARK INTERACTIVE STAGE HUB RENDERING (6 BIG DOORS PER WORLD!)
   ------------------------------------------------------------------------- */
function drawHubScene(c, t) {
  const hub = state.level;
  const wm = hub.worldMeta;

  // Big glossy World Title Arch Banner at top center
  c.save();
  c.fillStyle = '#fffef2';
  c.strokeStyle = '#1b2234';
  c.lineWidth = 4;
  drawRoundRect(c, 260, 48, 760, 106, 24);
  c.fill(); c.stroke();

  c.fillStyle = wm.color;
  drawRoundRect(c, 272, 58, 736, 52, 16);
  c.fill(); c.stroke();

  fillSoftText(c, `${wm.icon}  ${wm.code}: ${wm.name.toUpperCase()}  ${wm.icon}`, 640, 86, '800 28px Coiny, "Baloo 2", sans-serif', '#ffffff');
  c.fillStyle = '#334155';
  c.font = '800 15px "Baloo 2", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('Cả đội đứng chung trước CỬA MÀN rồi bấm phím ENTER (hoặc Click vào cửa) để vào chơi!', 640, 132);
  c.restore();

  // Left & Right World Switch Portals
  drawHubSidePortal(c, hub.prevPortal, '◀', `KHU ${hub.worldIndex}`, t);
  drawHubSidePortal(c, hub.nextPortal, '▶', `KHU ${hub.worldIndex + 2}`, t);

  // 6 Giant Glossy Pico Park Stage Doors!
  const canClick = state.mode !== 'online' || state.net.isHost;
  for (let i = 0; i < state.hubDoors.length; i++) {
    const d = state.hubDoors[i];
    const rec = state.records[String(d.levelIndex)];
    const cleared = !!(rec && rec.stars > 0);
    const hovered = canClick && state.hoveredHubDoor === i;
    const x = d.x;
    const y = d.y - d.h;
    const cx = x + d.w * 0.5;

    c.save();
    // Door outer arch
    c.fillStyle = hovered ? '#fde047' : (cleared ? '#f59e0b' : '#d97706');
    c.strokeStyle = '#1b2234';
    c.lineWidth = hovered ? 4.5 : 3.5;
    drawRoundRect(c, x - 6, y - 6, d.w + 12, d.h + 6, 18);
    c.fill(); c.stroke();

    // Door interior
    if (d.readyCount > 0 || hovered) {
      const glow = c.createRadialGradient(cx, y + d.h * 0.55, 8, cx, y + d.h * 0.55, 64);
      glow.addColorStop(0, '#fef08a');
      glow.addColorStop(0.55, '#38bdf8');
      glow.addColorStop(1, '#1d4ed8');
      c.fillStyle = glow;
    } else {
      const dg = c.createLinearGradient(0, y, 0, d.y);
      dg.addColorStop(0, cleared ? '#fef3c7' : '#fff7ed');
      dg.addColorStop(1, cleared ? '#fde68a' : '#fed7aa');
      c.fillStyle = dg;
    }
    drawRoundRect(c, x, y, d.w, d.h, 14);
    c.fill(); c.stroke();

    // Big iconic stage code & emoji inside door
    fillSoftText(c, d.icon, cx, y + 34, '800 30px "Baloo 2", sans-serif', '#ffffff');
    fillSoftText(c, d.code, cx, y + 72, '800 24px Coiny, "Baloo 2", sans-serif', d.readyCount > 0 || hovered ? '#fef08a' : '#1b2234');

    // Cleared Golden Key & Stars stamp
    if (cleared) {
      const starsStr = '★'.repeat(rec.stars) + '☆'.repeat(3 - rec.stars);
      fillSoftText(c, starsStr, cx, y + 98, '800 16px "Baloo 2", sans-serif', '#f59e0b');
      // Crown badge at top-right corner
      c.fillStyle = '#22c55e';
      c.strokeStyle = '#1b2234';
      c.lineWidth = 2.4;
      c.beginPath(); c.arc(x + d.w + 2, y - 2, 14, 0, Math.PI * 2); c.fill(); c.stroke();
      fillSoftText(c, '✓', x + d.w + 2, y - 1, '800 15px Coiny, sans-serif', '#ffffff');
    } else {
      fillSoftText(c, 'CHƯA QUA', cx, y + 98, '800 10.5px "Baloo 2", sans-serif', d.readyCount > 0 || hovered ? '#e0f2fe' : '#9a3412');
    }

    // Floating Stage Name Signboard right above each Door!
    const signW = 154;
    c.fillStyle = d.readyCount > 0 || hovered ? '#17253d' : 'rgba(255, 254, 242, 0.95)';
    c.strokeStyle = d.readyCount > 0 || hovered ? '#fde047' : '#1b2234';
    c.lineWidth = 2.8;
    drawRoundRect(c, cx - signW * 0.5, y - 60, signW, 42, 12);
    c.fill(); c.stroke();

    c.fillStyle = d.readyCount > 0 || hovered ? '#fef08a' : '#1b2234';
    c.font = '800 12.5px "Baloo 2", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(d.name, cx, y - 45);

    const allReady = d.readyCount >= state.players.length;
    const subTxt = allReady
      ? '⏎ BẤM ENTER ĐỂ VÀO!'
      : (d.readyCount > 0
        ? `👥 ${d.readyCount}/${state.players.length} đang đứng cửa`
        : (hovered ? '👆 Click để vào!' : `Màn ${d.levelIndex + 1}/18`));
    c.fillStyle = allReady ? '#4ade80' : (d.readyCount > 0 ? '#38bdf8' : '#64748b');
    c.font = '800 11px "Baloo 2", sans-serif';
    c.fillText(subTxt, cx, y - 28);

    // Bouncing "⏎ ENTER" callout badge right above the Door when ALL players gather!
    if (allReady) {
      const bob = Math.sin(t * 7) * 3.5;
      const bw = 114;
      c.fillStyle = '#16a34a';
      c.strokeStyle = '#1b2234';
      c.lineWidth = 2.6;
      drawRoundRect(c, cx - bw * 0.5, y - 92 + bob, bw, 26, 11);
      c.fill(); c.stroke();
      fillSoftText(c, '⏎ BẤM ENTER!', cx, y - 78 + bob, '800 12.5px Coiny, "Baloo 2", sans-serif', '#fef08a');
    }

    c.restore();
  }
}

function drawHubSidePortal(c, portal, arrow, label, t) {
  if (!portal) return;
  const bob = Math.sin(t * 5) * 4;
  c.save();
  c.fillStyle = 'rgba(14, 165, 233, 0.85)';
  c.strokeStyle = '#1b2234';
  c.lineWidth = 3;
  drawRoundRect(c, portal.x, portal.y, portal.w, portal.h, 14);
  c.fill(); c.stroke();
  fillSoftText(c, arrow, portal.x + portal.w * 0.5 + bob * 0.5, portal.y + 34, '800 24px Coiny, sans-serif', '#fef08a');
  fillSoftText(c, label, portal.x + portal.w * 0.5, portal.y + 68, '800 11px Coiny, sans-serif', '#ffffff');
  c.restore();
}

/* -------------------------------------------------------------------------
   SOLID PLATFORMS (INCLUDING SOAPY ICE!), CONVEYORS, BRIDGES, GATES, ETC.
   ------------------------------------------------------------------------- */
function drawSolids(c, t) {
  const solids = state.level.solids;
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    c.save();
    if (s.style === 'border' || s.style === 'ceiling') {
      c.fillStyle = '#334155';
      c.fillRect(s.x, s.y, s.w, s.h);
      c.strokeStyle = '#1b2234';
      c.lineWidth = 3;
      c.strokeRect(s.x, s.y, s.w, s.h);
    } else if (s.style === 'grass') {
      c.fillStyle = '#c47a37';
      c.fillRect(s.x, s.y, s.w, s.h);
      c.fillStyle = 'rgba(120, 53, 15, 0.28)';
      for (let gx = s.x + 14; gx < s.x + s.w - 14; gx += 36) {
        for (let gy = s.y + 34; gy < s.y + s.h - 14; gy += 30) c.fillRect(gx, gy, 14, 9);
      }
      c.fillStyle = '#facc15';
      c.fillRect(s.x, s.y + 13, s.w, 8);
      c.fillStyle = '#1b2234';
      for (let cx = s.x + 6; cx < s.x + s.w - 12; cx += 28) c.fillRect(cx, s.y + 13, 12, 8);
      c.fillStyle = '#3ad63c';
      c.fillRect(s.x, s.y, s.w, 14);
      c.fillStyle = '#86efac';
      c.fillRect(s.x + 3, s.y + 2, s.w - 6, 4);
      c.strokeStyle = '#1b2234';
      c.lineWidth = 3;
      c.strokeRect(s.x, s.y, s.w, s.h);
    } else if (s.style === 'ice') {
      // Glossy Soapy Ice Block with bubbles!
      const ig = c.createLinearGradient(0, s.y, 0, s.y + s.h);
      ig.addColorStop(0, '#e0f2fe');
      ig.addColorStop(0.28, '#7dd3fc');
      ig.addColorStop(1, '#0284c7');
      c.fillStyle = ig;
      c.fillRect(s.x, s.y, s.w, s.h);
      // Shimmer streaks
      c.fillStyle = 'rgba(255, 255, 255, 0.55)';
      c.fillRect(s.x + 3, s.y + 2, s.w - 6, 6);
      for (let bx = s.x + 22; bx < s.x + s.w - 18; bx += 48) {
        c.beginPath();
        c.arc(bx, s.y + 16 + Math.sin(t * 2 + bx) * 2, 4.5, 0, Math.PI * 2);
        c.fill();
      }
      c.strokeStyle = '#1b2234';
      c.lineWidth = 3;
      c.strokeRect(s.x, s.y, s.w, s.h);
    } else if (s.style === 'brick') {
      c.fillStyle = '#d97706';
      c.fillRect(s.x, s.y, s.w, s.h);
      c.strokeStyle = '#92400e';
      c.lineWidth = 2;
      for (let by = s.y + 18; by < s.y + s.h; by += 18) {
        c.beginPath(); c.moveTo(s.x, by); c.lineTo(s.x + s.w, by); c.stroke();
      }
      for (let row = 0, by = s.y; by < s.y + s.h; row++, by += 18) {
        const off = (row % 2) * 18;
        for (let bx = s.x + off; bx < s.x + s.w; bx += 36) {
          c.beginPath(); c.moveTo(bx, by); c.lineTo(bx, Math.min(s.y + s.h, by + 18)); c.stroke();
        }
      }
      c.fillStyle = 'rgba(255, 255, 255, 0.25)';
      c.fillRect(s.x + 2, s.y + 2, s.w - 4, 5);
      c.strokeStyle = '#1b2234';
      c.lineWidth = 3;
      c.strokeRect(s.x, s.y, s.w, s.h);
    } else if (s.style === 'concrete' || s.style === 'steel') {
      c.fillStyle = s.style === 'steel' ? '#64748b' : '#94a3b8';
      c.fillRect(s.x, s.y, s.w, s.h);
      c.fillStyle = 'rgba(255, 255, 255, 0.26)';
      c.fillRect(s.x + 2, s.y + 2, s.w - 4, 6);
      c.fillStyle = '#334155';
      for (let rx = s.x + 12; rx < s.x + s.w - 8; rx += 32) {
        c.beginPath(); c.arc(rx, s.y + 11, 2.5, 0, Math.PI * 2); c.fill();
      }
      c.strokeStyle = '#1b2234';
      c.lineWidth = 3;
      c.strokeRect(s.x, s.y, s.w, s.h);
    } else if (s.style === 'neon') {
      c.fillStyle = '#1e293b';
      c.fillRect(s.x, s.y, s.w, s.h);
      c.fillStyle = '#38bdf8';
      c.fillRect(s.x, s.y, s.w, 6);
      c.strokeStyle = '#0ea5e9';
      c.lineWidth = 2.5;
      c.strokeRect(s.x + 1, s.y + 1, s.w - 2, s.h - 2);
    } else if (s.style === 'gold') {
      const gg = c.createLinearGradient(0, s.y, 0, s.y + s.h);
      gg.addColorStop(0, '#fef08a');
      gg.addColorStop(0.5, '#f59e0b');
      gg.addColorStop(1, '#b45309');
      c.fillStyle = gg;
      c.fillRect(s.x, s.y, s.w, s.h);
      c.strokeStyle = '#1b2234';
      c.lineWidth = 3;
      c.strokeRect(s.x, s.y, s.w, s.h);
    } else {
      c.fillStyle = '#b45309';
      c.fillRect(s.x, s.y, s.w, s.h);
      c.fillStyle = '#f59e0b';
      c.fillRect(s.x + 2, s.y + 2, s.w - 4, 5);
      c.strokeStyle = '#1b2234';
      c.lineWidth = 2.8;
      c.strokeRect(s.x, s.y, s.w, s.h);
    }
    c.restore();
  }
}

function drawConveyors(c) {
  for (let i = 0; i < state.conveyors.length; i++) {
    const cv = state.conveyors[i];
    const dir = (cv.speed * (cv.reversed ? -1 : 1)) >= 0 ? 1 : -1;
    c.save();
    c.fillStyle = '#1e293b';
    drawRoundRect(c, cv.x, cv.y, cv.w, cv.h, 10);
    c.fill();

    // Animated directional chevrons!
    c.save();
    c.beginPath();
    drawRoundRect(c, cv.x + 4, cv.y + 3, cv.w - 8, cv.h - 6, 7);
    c.clip();
    c.strokeStyle = cv.reversed ? '#4ade80' : '#f97316';
    c.lineWidth = 3.2;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const step = 28;
    const off = ((cv.scroll % step) + step) % step;
    const cy = cv.y + cv.h * 0.5;
    for (let x = cv.x - step + off; x < cv.x + cv.w + step; x += step) {
      c.beginPath();
      c.moveTo(x - dir * 5, cy - 6);
      c.lineTo(x + dir * 4, cy);
      c.lineTo(x - dir * 5, cy + 6);
      c.stroke();
    }
    c.restore();

    c.strokeStyle = '#1b2234';
    c.lineWidth = 3;
    drawRoundRect(c, cv.x, cv.y, cv.w, cv.h, 10);
    c.stroke();
    c.restore();
  }
}

function drawBridges(c) {
  for (let i = 0; i < state.bridges.length; i++) {
    const br = state.bridges[i];
    const col = LINK_COLORS[br.color] || LINK_COLORS.red;
    c.save();
    if (br.anim < 0.98) {
      c.strokeStyle = col.light;
      c.globalAlpha = 0.55;
      c.setLineDash([7, 6]);
      c.lineWidth = 2.5;
      c.strokeRect(br.x + 2, br.y + 2, br.w - 4, br.h - 4);
      c.setLineDash([]);
      c.globalAlpha = 1;
    }
    if (br.anim > 0.04) {
      const curW = br.w * br.anim;
      c.fillStyle = col.fill;
      drawRoundRect(c, br.x, br.y, curW, br.h, 5);
      c.fill();
      c.fillStyle = col.light;
      c.fillRect(br.x + 4, br.y + 3, Math.max(0, curW - 8), 4);
      c.strokeStyle = '#1b2234';
      c.lineWidth = 2.8;
      drawRoundRect(c, br.x, br.y, curW, br.h, 5);
      c.stroke();
    }
    c.restore();
  }
}

function drawGates(c, t) {
  for (let i = 0; i < state.gates.length; i++) {
    const g = state.gates[i];
    const col = LINK_COLORS[g.color] || LINK_COLORS.red;
    if (g.openProgress >= 0.99) {
      c.save();
      c.fillStyle = col.dark;
      c.strokeStyle = '#1b2234';
      c.lineWidth = 2.5;
      if (g.horizontal) { c.fillRect(g.x, g.y, 12, g.h); c.strokeRect(g.x, g.y, 12, g.h); }
      else { c.fillRect(g.x, g.y, g.w, 12); c.strokeRect(g.x, g.y, g.w, 12); }
      c.restore();
      continue;
    }
    c.save();
    const w = g.horizontal ? g.w * (1 - g.openProgress) : g.w;
    const h = g.horizontal ? g.h : g.h * (1 - g.openProgress);
    c.fillStyle = col.fill;
    drawRoundRect(c, g.x, g.y, Math.max(6, w), Math.max(6, h), 5);
    c.fill();
    c.fillStyle = col.light;
    c.globalAlpha = 0.55 + 0.35 * Math.sin(t * 8);
    if (g.horizontal) c.fillRect(g.x + 4, g.y + h * 0.35, Math.max(0, w - 8), h * 0.3);
    else c.fillRect(g.x + w * 0.3, g.y + 4, w * 0.4, Math.max(0, h - 8));
    c.globalAlpha = 1;
    c.strokeStyle = '#1b2234';
    c.lineWidth = 2.8;
    drawRoundRect(c, g.x, g.y, Math.max(6, w), Math.max(6, h), 5);
    c.stroke();
    if (g.invert && h > 36) {
      fillSoftText(c, '⇄', g.x + w * 0.5, g.y + h * 0.5, '800 13px Coiny, "Baloo 2", sans-serif', '#fef08a');
    }
    c.restore();
  }
}

function drawButtons(c) {
  for (let i = 0; i < state.buttons.length; i++) {
    const b = state.buttons[i];
    const col = LINK_COLORS[b.color] || LINK_COLORS.red;
    const active = b.pressed || b.latched || b.timer > 0;
    c.save();
    c.fillStyle = '#1e293b';
    c.strokeStyle = '#1b2234';
    c.lineWidth = 2.5;
    drawRoundRect(c, b.x - 4, b.y + 6, b.w + 8, 8, 4);
    c.fill(); c.stroke();

    const capH = active ? 4 : 11;
    const capY = b.y + (12 - capH);
    c.fillStyle = active ? (b.latched ? '#4ade80' : col.light) : col.fill;
    drawRoundRect(c, b.x, capY, b.w, capH, 4);
    c.fill(); c.stroke();

    const cx = b.x + b.w * 0.5;
    if (b.mode === 'timed') {
      if (b.timer > 0) {
        const pct = Math.max(0, Math.min(1, b.timer / (b.duration || 6)));
        const bw = 58;
        c.fillStyle = '#0f172a';
        c.strokeStyle = '#1b2234';
        c.lineWidth = 2;
        drawRoundRect(c, cx - bw * 0.5, b.y - 24, bw, 15, 6);
        c.fill(); c.stroke();
        c.fillStyle = pct < 0.3 ? '#ef4444' : '#facc15';
        drawRoundRect(c, cx - bw * 0.5 + 2, b.y - 22, Math.max(3, (bw - 4) * pct), 11, 4);
        c.fill();
        fillSoftText(c, `${b.timer.toFixed(1)}s`, cx, b.y - 34, '800 12px Coiny, "Baloo 2", sans-serif', pct < 0.3 ? '#fb7185' : '#fef08a');
      } else {
        fillSoftText(c, '⏱', cx, b.y - 13, '800 13px "Baloo 2", sans-serif', '#fde047');
      }
    } else if (b.mode === 'seq') {
      // Bold numbered sequence badge (① ② ③ ④)!
      c.fillStyle = b.latched ? '#22c55e' : '#0f172a';
      c.strokeStyle = b.latched ? '#fef08a' : '#38bdf8';
      c.lineWidth = 2.4;
      c.beginPath(); c.arc(cx, b.y - 16, 12, 0, Math.PI * 2); c.fill(); c.stroke();
      fillSoftText(c, b.latched ? '✓' : String(b.seqOrder), cx, b.y - 15, '800 13px Coiny, sans-serif', '#ffffff');
    } else if (b.mode === 'sync') {
      fillSoftText(c, b.latched ? '✓' : '★', cx, b.y - 12, '800 13px Coiny, sans-serif', b.latched ? '#4ade80' : '#f472b6');
    } else if (b.mode === 'toggle' && b.latched) {
      fillSoftText(c, '✓', cx, b.y - 11, '800 13px Coiny, sans-serif', '#4ade80');
    }
    c.restore();
  }
}

function drawElevators(c) {
  for (let i = 0; i < state.elevators.length; i++) {
    const el = state.elevators[i];
    const x = el.rx;
    const y = el.ry;
    const col = LINK_COLORS[el.color] || LINK_COLORS.gold;
    const ready = el.auto
      ? (!el.gateLink || isLinkActive(el.gateLink))
      : (el.weight >= el.required && (!el.gateLink || isLinkActive(el.gateLink)));

    c.save();
    // Guide rail (vertical OR horizontal cable car track!)
    c.strokeStyle = 'rgba(30, 41, 59, 0.58)';
    c.lineWidth = 4;
    c.setLineDash([7, 5]);
    c.beginPath();
    if (el.axis === 'x') {
      const minX = Math.min(el.startX, el.endX) + 12;
      const maxX = Math.max(el.startX, el.endX) + el.w - 12;
      c.moveTo(minX, y + el.h * 0.5);
      c.lineTo(maxX, y + el.h * 0.5);
    } else {
      c.moveTo(x + 18, el.topY);
      c.lineTo(x + 18, el.bottomY + el.h);
      c.moveTo(x + el.w - 18, el.topY);
      c.lineTo(x + el.w - 18, el.bottomY + el.h);
    }
    c.stroke();
    c.setLineDash([]);

    // Platform body
    c.fillStyle = ready ? '#22c55e' : col.fill;
    drawRoundRect(c, x, y, el.w, el.h, 7);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.42)';
    c.fillRect(x + 5, y + 3, el.w - 10, 5);
    c.strokeStyle = '#1b2234';
    c.lineWidth = 3;
    drawRoundRect(c, x, y, el.w, el.h, 7);
    c.stroke();

    // Digital counter badge
    const pillW = 72, pillH = 22;
    const px = x + (el.w - pillW) * 0.5;
    const py = y + el.h + 4;
    c.fillStyle = '#0f172a';
    drawRoundRect(c, px, py, pillW, pillH, 7);
    c.fill();
    c.strokeStyle = ready ? '#4ade80' : '#facc15';
    c.lineWidth = 2.2;
    c.stroke();
    const arrowIcon = el.axis === 'x' ? (el.endX > el.startX ? '▶ ' : '◀ ') : '▲ ';
    const counterTxt = el.auto ? (ready ? '◀ ▶' : '🔒') : `${ready ? arrowIcon : ''}${el.weight}/${el.required}`;
    fillSoftText(
      c,
      counterTxt,
      x + el.w * 0.5,
      py + pillH * 0.5 + 1,
      '800 13px Coiny, "Baloo 2", sans-serif',
      ready ? '#4ade80' : '#fef08a'
    );
    c.restore();
  }
}

function drawCrates(c, t) {
  for (let i = 0; i < state.crates.length; i++) {
    const cr = state.crates[i];
    const shakeX = cr.strainTimer > 0.05 ? Math.sin(t * 48) * 2.5 : 0;
    const x = cr.rx + shakeX;
    const y = cr.ry;
    const ready = cr.pushingCount >= cr.required;

    c.save();
    if (cr.kind === 'safe') {
      const grad = c.createLinearGradient(x, y, x, y + cr.h);
      grad.addColorStop(0, '#64748b');
      grad.addColorStop(1, '#334155');
      c.fillStyle = grad;
      drawRoundRect(c, x, y, cr.w, cr.h, 8);
      c.fill();
      c.strokeStyle = '#1b2234';
      c.lineWidth = 3.2;
      c.stroke();
      c.strokeStyle = '#facc15';
      c.lineWidth = 2;
      drawRoundRect(c, x + 6, y + 6, cr.w - 12, cr.h - 12, 4);
      c.stroke();
    } else {
      c.fillStyle = '#d97706';
      drawRoundRect(c, x, y, cr.w, cr.h, 7);
      c.fill();
      c.strokeStyle = '#78350f';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(x + 6, y + 6); c.lineTo(x + cr.w - 6, y + cr.h - 6);
      c.moveTo(x + cr.w - 6, y + 6); c.lineTo(x + 6, y + cr.h - 6);
      c.stroke();
      c.strokeStyle = '#1b2234';
      c.lineWidth = 3;
      drawRoundRect(c, x, y, cr.w, cr.h, 7);
      c.stroke();
    }

    const cx = x + cr.w * 0.5;
    const cy = y + cr.h * 0.5;
    c.fillStyle = ready ? '#22c55e' : (cr.strainTimer > 0.05 ? '#ef4444' : '#0f172a');
    c.beginPath(); c.arc(cx, cy, 15, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2.2;
    c.stroke();
    fillSoftText(
      c,
      cr.pushingCount > 0 && !ready ? `${cr.pushingCount}/${cr.required}` : String(cr.required),
      cx, cy + 1,
      cr.pushingCount > 0 && !ready ? '800 12px Coiny, sans-serif' : '800 16px Coiny, sans-serif',
      '#fef08a'
    );

    // Cute "↓ Thả hòm" helper badge when carried on a player's head!
    if (cr.carriedBy >= 0) {
      c.fillStyle = 'rgba(15, 23, 42, 0.86)';
      c.strokeStyle = '#fde047';
      c.lineWidth = 2;
      drawRoundRect(c, cx - 32, y - 24, 64, 18, 7);
      c.fill(); c.stroke();
      fillSoftText(c, '↓ Thả hòm', cx, y - 14, '800 10.5px "Baloo 2", sans-serif', '#fef08a');
    }
    c.restore();
  }
}

function drawSprings(c) {
  for (let i = 0; i < state.springs.length; i++) {
    const sp = state.springs[i];
    c.save();
    if (!sp.active) c.globalAlpha = 0.32;
    const lift = sp.bounceTimer > 0 ? Math.sin((sp.bounceTimer / 0.28) * Math.PI) * 14 : 0;
    c.strokeStyle = '#cbd5e1';
    c.lineWidth = 3.5;
    c.beginPath();
    c.moveTo(sp.x + 8, sp.y + sp.h);
    c.lineTo(sp.x + sp.w - 8, sp.y + sp.h * 0.65 - lift * 0.4);
    c.lineTo(sp.x + 8, sp.y + sp.h * 0.35 - lift * 0.7);
    c.lineTo(sp.x + sp.w - 8, sp.y + 4 - lift);
    c.stroke();
    c.fillStyle = sp.link ? '#06b6d4' : '#ef4444';
    c.strokeStyle = '#1b2234';
    c.lineWidth = 2.6;
    drawRoundRect(c, sp.x - 2, sp.y - lift, sp.w + 4, 10, 4);
    c.fill(); c.stroke();
    c.fillStyle = '#fde047';
    c.fillRect(sp.x + 6, sp.y + 2 - lift, sp.w - 12, 3);
    c.restore();
  }
}

function drawCrumbles(c, t) {
  for (let i = 0; i < state.crumbles.length; i++) {
    const cm = state.crumbles[i];
    c.save();
    if (cm.state === 'gone') {
      c.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      c.setLineDash([5, 5]);
      c.lineWidth = 2;
      c.strokeRect(cm.x + 2, cm.y + 2, cm.w - 4, cm.h - 4);
      c.setLineDash([]);
      c.restore();
      continue;
    }
    const jx = cm.state === 'shaking' ? Math.sin(t * 60) * 3 : 0;
    const jy = cm.state === 'shaking' ? Math.cos(t * 50) * 1.5 : 0;
    c.fillStyle = cm.state === 'shaking' ? '#fb923c' : '#cbd5e1';
    drawRoundRect(c, cm.x + jx, cm.y + jy, cm.w, cm.h, 5);
    c.fill();
    c.strokeStyle = '#475569';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(cm.x + jx + cm.w * 0.32, cm.y + jy);
    c.lineTo(cm.x + jx + cm.w * 0.42, cm.y + jy + cm.h * 0.55);
    c.lineTo(cm.x + jx + cm.w * 0.28, cm.y + jy + cm.h);
    c.moveTo(cm.x + jx + cm.w * 0.68, cm.y + jy);
    c.lineTo(cm.x + jx + cm.w * 0.60, cm.y + jy + cm.h);
    c.stroke();
    c.strokeStyle = '#1b2234';
    c.lineWidth = 2.8;
    drawRoundRect(c, cm.x + jx, cm.y + jy, cm.w, cm.h, 5);
    c.stroke();
    c.restore();
  }
}

/* -------------------------------------------------------------------------
   HAZARDS, SIGNS, KEY, EXIT DOOR, ROPE, PLAYERS & FX
   ------------------------------------------------------------------------- */
function drawHazards(c, t) {
  const hzList = state.level.hazards;
  for (let i = 0; i < hzList.length; i++) {
    const hz = hzList[i];
    c.save();
    if (hz.kind === 'water') {
      const wg = c.createLinearGradient(0, hz.y, 0, hz.y + hz.h);
      wg.addColorStop(0, '#38bdf8');
      wg.addColorStop(1, '#0369a1');
      c.fillStyle = wg;
      c.beginPath();
      c.moveTo(hz.x, hz.y + 12);
      for (let x = hz.x; x <= hz.x + hz.w; x += 14) c.lineTo(x, hz.y + 7 + Math.sin(x * 0.08 + t * 5) * 4);
      c.lineTo(hz.x + hz.w, hz.y + hz.h);
      c.lineTo(hz.x, hz.y + hz.h);
      c.closePath();
      c.fill();
      c.strokeStyle = '#e0f2fe';
      c.lineWidth = 3;
      c.beginPath();
      for (let x = hz.x; x <= hz.x + hz.w; x += 14) {
        const wy = hz.y + 7 + Math.sin(x * 0.08 + t * 5) * 4;
        if (x === hz.x) c.moveTo(x, wy); else c.lineTo(x, wy);
      }
      c.stroke();
    } else {
      c.fillStyle = '#09152b';
      c.fillRect(hz.x, hz.y + 6, hz.w, hz.h);
      c.strokeStyle = '#38e8ff';
      c.lineWidth = 4;
      c.beginPath();
      for (let x = hz.x; x <= hz.x + hz.w; x += 18) {
        const jy = hz.y + 12 + Math.sin(x * 0.25 + t * 28) * 6;
        if (x === hz.x) c.moveTo(x, jy); else c.lineTo(x, jy);
      }
      c.stroke();
      c.strokeStyle = '#fef08a';
      c.lineWidth = 2;
      c.beginPath();
      for (let x = hz.x; x <= hz.x + hz.w; x += 18) {
        const jy = hz.y + 13 + Math.cos(x * 0.3 - t * 34) * 5;
        if (x === hz.x) c.moveTo(x, jy); else c.lineTo(x, jy);
      }
      c.stroke();
    }
    c.restore();
  }

  for (let i = 0; i < state.movers.length; i++) {
    const m = state.movers[i];
    c.save();
    if (m.kind === 'pulseZap') {
      c.fillStyle = '#475569';
      c.strokeStyle = '#1b2234';
      c.lineWidth = 2.5;
      drawRoundRect(c, m.x - 4, m.y - 6, m.w + 8, 12, 4); c.fill(); c.stroke();
      drawRoundRect(c, m.x - 4, m.y + m.h - 6, m.w + 8, 12, 4); c.fill(); c.stroke();

      if (m.active) {
        c.strokeStyle = '#38e8ff';
        c.lineWidth = 9;
        c.beginPath(); c.moveTo(m.x + m.w * 0.5, m.y + 6); c.lineTo(m.x + m.w * 0.5, m.y + m.h - 6); c.stroke();
        c.strokeStyle = '#fef08a';
        c.lineWidth = 3.5;
        c.beginPath(); c.moveTo(m.x + m.w * 0.5, m.y + 6);
        for (let py = m.y + 14; py < m.y + m.h - 8; py += 12) {
          c.lineTo(m.x + m.w * 0.5 + Math.sin(py * 0.5 + t * 40) * 6, py);
        }
        c.lineTo(m.x + m.w * 0.5, m.y + m.h - 6);
        c.stroke();
      } else if (m.telegraph > 0) {
        c.strokeStyle = `rgba(250, 204, 21, ${0.35 + 0.55 * m.telegraph})`;
        c.lineWidth = 3;
        c.setLineDash([5, 5]);
        c.beginPath(); c.moveTo(m.x + m.w * 0.5, m.y + 6); c.lineTo(m.x + m.w * 0.5, m.y + m.h - 6); c.stroke();
        c.setLineDash([]);
      }
    } else if (m.kind === 'patrolZap') {
      const cx = m.rx + m.w * 0.5, cy = m.ry + m.h * 0.5;
      c.fillStyle = 'rgba(56, 232, 255, 0.35)';
      c.beginPath(); c.arc(cx, cy, 22 + Math.sin(t * 14) * 3, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#0ea5e9';
      c.strokeStyle = '#1b2234';
      c.lineWidth = 2.8;
      c.beginPath(); c.arc(cx, cy, 14, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#fef08a';
      c.beginPath();
      c.moveTo(cx + 2, cy - 8); c.lineTo(cx - 5, cy + 1); c.lineTo(cx, cy + 1);
      c.lineTo(cx - 2, cy + 8); c.lineTo(cx + 5, cy - 1); c.lineTo(cx, cy - 1);
      c.closePath(); c.fill();
    } else if (m.kind === 'chickenDrone') {
      const cx = m.rx + m.w * 0.5, cy = m.ry + m.h * 0.5 + Math.sin(t * 10) * 3;
      const flap = Math.sin(t * 22) * 5;
      c.fillStyle = '#fef08a';
      c.strokeStyle = '#1b2234';
      c.lineWidth = 2.4;
      c.beginPath(); c.ellipse(cx - 19, cy + flap, 9, 5, -0.2, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(cx + 19, cy + flap, 9, 5, 0.2, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#ef4444';
      c.beginPath(); c.arc(cx, cy - 17, 5, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#ffffff';
      c.beginPath(); c.ellipse(cx, cy, 17, 15, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#0f172a';
      c.fillRect(cx - 12, cy - 6, 10, 6); c.fillRect(cx + 2, cy - 6, 10, 6);
      c.fillStyle = '#38bdf8';
      c.fillRect(cx - 10, cy - 4, 4, 2); c.fillRect(cx + 4, cy - 4, 4, 2);
      c.fillStyle = '#f97316';
      c.beginPath(); c.moveTo(cx - 5, cy + 2); c.lineTo(cx + 5, cy + 2); c.lineTo(cx, cy + 10); c.closePath(); c.fill(); c.stroke();
    }
    c.restore();
  }
}

function drawSigns(c) {
  const signs = state.level.signs;
  for (let i = 0; i < signs.length; i++) {
    const sg = signs[i];
    c.save();
    c.font = '800 13px "Baloo 2", sans-serif';
    const tw = c.measureText(sg.text).width + 20;
    c.fillStyle = 'rgba(255, 251, 235, 0.9)';
    c.strokeStyle = '#1b2234';
    c.lineWidth = 2.2;
    drawRoundRect(c, sg.x - tw * 0.5, sg.y - 14, tw, 26, 9);
    c.fill(); c.stroke();
    c.fillStyle = '#1b2234';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(sg.text, sg.x, sg.y - 1);
    c.restore();
  }
}

function drawDoor(c, t) {
  const dr = state.door;
  if (!dr) return;
  const x = dr.x, y = dr.y - dr.h, cx = x + dr.w * 0.5;
  c.save();
  c.fillStyle = dr.locked ? '#92400e' : '#f59e0b';
  c.strokeStyle = '#1b2234';
  c.lineWidth = 3.5;
  drawRoundRect(c, x - 5, y - 5, dr.w + 10, dr.h + 5, 14);
  c.fill(); c.stroke();

  if (dr.locked) {
    c.fillStyle = '#d97706';
    drawRoundRect(c, x, y, dr.w, dr.h, 10);
    c.fill(); c.stroke();
    c.strokeStyle = '#78350f';
    c.lineWidth = 2.2;
    c.strokeRect(x + 8, y + 10, dr.w - 16, 22);
    c.strokeRect(x + 8, y + 38, dr.w - 16, 26);
    c.fillStyle = '#fde047';
    c.strokeStyle = '#1b2234';
    c.lineWidth = 2.5;
    c.beginPath(); c.arc(cx, y + 30, 8, Math.PI, 0); c.stroke();
    drawRoundRect(c, cx - 11, y + 30, 22, 18, 4);
    c.fill(); c.stroke();
    c.fillStyle = '#1b2234';
    c.beginPath(); c.arc(cx, y + 39, 3, 0, Math.PI * 2); c.fill();
  } else {
    const glow = c.createRadialGradient(cx, y + dr.h * 0.5, 6, cx, y + dr.h * 0.5, 42);
    glow.addColorStop(0, '#fef08a');
    glow.addColorStop(0.55, '#38bdf8');
    glow.addColorStop(1, '#0f172a');
    c.fillStyle = glow;
    drawRoundRect(c, x, y, dr.w, dr.h, 10);
    c.fill(); c.stroke();

    const bob = Math.sin(t * 5) * 3;
    c.fillStyle = '#16a34a';
    c.strokeStyle = '#1b2234';
    c.lineWidth = 2.5;
    drawRoundRect(c, cx - 34, y - 34 + bob, 68, 24, 10);
    c.fill(); c.stroke();
    fillSoftText(c, `${dr.inCount}/${state.players.length}`, cx, y - 21 + bob, '800 14px Coiny, sans-serif', '#fef08a');
    if (dr.inCount > 0 && dr.inCount < state.players.length) {
      fillSoftText(c, '↓ Để ra', cx, y - 46 + bob, '800 11px "Baloo 2", sans-serif', '#ffffff');
    }
  }
  c.restore();
}

function drawKey(c, t) {
  const k = state.key;
  if (!k || k.used) return;
  const bob = k.holderId === -1 ? Math.sin(t * 4.5) * 6 : Math.sin(t * 7) * 3;
  const kx = k.rx, ky = k.ry + bob;
  c.save();
  c.fillStyle = 'rgba(253, 224, 71, 0.35)';
  c.beginPath(); c.arc(kx, ky, 21 + Math.sin(t * 8) * 3, 0, Math.PI * 2); c.fill();
  c.translate(kx, ky);
  c.rotate(Math.sin(t * 3.2) * 0.14);
  c.fillStyle = '#facc15';
  c.strokeStyle = '#1b2234';
  c.lineWidth = 2.8;
  drawRoundRect(c, -2, -4, 20, 8, 3);
  c.fill(); c.stroke();
  c.fillRect(10, 4, 4, 7); c.strokeRect(10, 4, 4, 7);
  c.fillRect(15, 4, 4, 5); c.strokeRect(15, 4, 4, 5);
  c.beginPath(); c.arc(-9, 0, 10, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = '#78350f';
  c.beginPath(); c.arc(-9, 0, 4, 0, Math.PI * 2); c.fill();
  c.restore();
}

function drawRope(c) {
  if (!state.level.ropeEnabled) return;
  const maxLen = state.level.ropeLen;
  for (let i = 0; i < state.players.length - 1; i++) {
    const a = state.players[i], b = state.players[i + 1];
    if (!a.alive || !b.alive || a.inDoor || b.inDoor) continue;
    const ax = a.rx + PW * 0.5, ay = a.ry + PH * 0.56;
    const bx = b.rx + PW * 0.5, by = b.ry + PH * 0.56;
    const dist = Math.hypot(bx - ax, by - ay);
    const ratio = Math.min(1, dist / maxLen);
    const sag = Math.max(0, (1 - ratio) * 44);
    const mx = (ax + bx) * 0.5, my = (ay + by) * 0.5 + sag;

    c.save();
    c.strokeStyle = '#1b2234';
    c.lineWidth = 8.5;
    c.lineCap = 'round';
    c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(mx, my, bx, by); c.stroke();
    c.strokeStyle = ratio > 0.92 ? '#ef4444' : (ratio > 0.78 ? '#f97316' : '#facc15');
    c.lineWidth = 4.5;
    c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(mx, my, bx, by); c.stroke();
    c.fillStyle = '#d97706';
    c.strokeStyle = '#1b2234';
    c.lineWidth = 2;
    c.beginPath(); c.arc(ax, ay, 4.5, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.arc(bx, by, 4.5, 0, Math.PI * 2); c.fill(); c.stroke();
    c.restore();
  }
}

function drawPlayers(c, t) {
  for (let i = 0; i < state.players.length; i++) {
    const p = state.players[i];
    if (p.inDoor) continue;
    drawSinglePlayer(c, p, t);
  }
}

function drawSinglePlayer(c, p, t) {
  const sk = PLAYER_SKINS[p.skinIdx] || PLAYER_SKINS[0];
  const cx = p.rx + PW * 0.5;
  const bottomY = p.ry + PH;

  c.save();
  c.translate(cx, bottomY);

  if (!p.alive && p.deathKind === 'electric') {
    c.translate(Math.sin(t * 85) * 4, Math.cos(t * 72) * 3);
    if (Math.floor(t * 22) % 2 === 0) {
      c.fillStyle = '#09152b';
      c.strokeStyle = '#38e8ff';
      c.lineWidth = 2.5;
      c.beginPath(); c.arc(0, -30, 12, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#ffffff';
      c.beginPath(); c.arc(-4, -31, 3, 0, Math.PI * 2); c.arc(4, -31, 3, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#ffffff';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(0, -18); c.lineTo(0, -4);
      c.moveTo(-7, -14); c.lineTo(7, -14);
      c.moveTo(-6, -9); c.lineTo(6, -9);
      c.moveTo(-7, -4); c.lineTo(-9, 0);
      c.moveTo(7, -4); c.lineTo(9, 0);
      c.stroke();
      c.restore();
      return;
    }
  }

  let sx = 1, sy = 1;
  if (p.squishTimer > 0) {
    const k = p.squishTimer / 0.16;
    sx = 1 + 0.22 * k;
    sy = 1 - 0.2 * k;
  } else if (!p.onGround) {
    sx = 0.94; sy = 1.07;
  }
  c.scale(sx * p.facing, sy);
  if (p.pushing !== 0) c.rotate(0.14);

  const walk = p.onGround && Math.abs(p.vx) > 20 ? Math.sin(p.walkPhase * 1.4) : 0;

  c.fillStyle = sk.shoe;
  c.strokeStyle = '#1b2234';
  c.lineWidth = 2.4;
  c.beginPath(); c.ellipse(-6 + walk * 5, -3.5, 6.5, 4, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(6 - walk * 5, -3.5, 6.5, 4, 0, 0, Math.PI * 2); c.fill(); c.stroke();

  c.fillStyle = sk.pants;
  drawRoundRect(c, -11, -14, 22, 9, 4); c.fill(); c.stroke();

  c.fillStyle = sk.shirt;
  drawRoundRect(c, -12, -28, 24, 17, 7); c.fill(); c.stroke();
  c.fillStyle = sk.stripe;
  c.fillRect(-10, -21, 20, 4);

  c.fillStyle = sk.skin;
  if (p.pushing !== 0) {
    c.beginPath(); c.arc(14, -21, 4.5, 0, Math.PI * 2); c.fill(); c.stroke();
  } else if (!p.onGround) {
    c.beginPath(); c.arc(11, -30, 4.2, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.arc(-11, -28, 4.2, 0, Math.PI * 2); c.fill(); c.stroke();
  }

  c.fillStyle = sk.skin;
  c.beginPath(); c.arc(0, -35, 11.5, 0, Math.PI * 2); c.fill(); c.stroke();

  c.fillStyle = sk.hair;
  if (sk.style === 'spiky') {
    c.beginPath();
    c.moveTo(-11, -37); c.lineTo(-13, -47); c.lineTo(-4, -43); c.lineTo(0, -51);
    c.lineTo(5, -43); c.lineTo(12, -46); c.lineTo(11, -37);
    c.quadraticCurveTo(0, -41, -11, -37);
    c.closePath(); c.fill(); c.stroke();
  } else if (sk.style === 'band') {
    c.beginPath(); c.arc(0, -37, 11.5, Math.PI, 0); c.fill(); c.stroke();
    c.fillStyle = sk.bandColor || '#ef4444';
    c.fillRect(-11.5, -41, 23, 4.5); c.strokeRect(-11.5, -41, 23, 4.5);
  } else if (sk.style === 'bun') {
    c.beginPath(); c.arc(0, -37, 11.5, Math.PI, 0); c.fill(); c.stroke();
    c.beginPath(); c.arc(-9, -46, 5.2, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.arc(9, -46, 5.2, 0, Math.PI * 2); c.fill(); c.stroke();
  } else if (sk.style === 'cap') {
    c.fillStyle = sk.capColor || '#facc15';
    c.beginPath(); c.arc(0, -38, 11.5, Math.PI, 0); c.fill(); c.stroke();
    c.fillRect(-2, -40, 16, 4.5); c.strokeRect(-2, -40, 16, 4.5);
  } else {
    c.beginPath(); c.arc(0, -37, 11.5, Math.PI, 0); c.fill(); c.stroke();
    c.strokeStyle = '#38bdf8'; c.lineWidth = 3.2;
    c.beginPath(); c.arc(0, -36, 13, Math.PI * 1.1, -Math.PI * 0.1); c.stroke();
    c.fillStyle = '#38bdf8'; c.strokeStyle = '#1b2234'; c.lineWidth = 1.8;
    c.beginPath(); c.arc(-11, -35, 4, 0, Math.PI * 2); c.fill(); c.stroke();
  }

  c.fillStyle = '#ffffff';
  c.strokeStyle = '#1b2234';
  c.lineWidth = 1.6;
  c.beginPath(); c.ellipse(2.5, -34.5, 3, 3.6, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(8.2, -34.5, 2.7, 3.4, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = '#1b2234';
  c.beginPath(); c.arc(3.5, -34.5, 1.4, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(9.1, -34.5, 1.4, 0, Math.PI * 2); c.fill();

  c.strokeStyle = '#1b2234';
  c.lineWidth = 1.8;
  c.beginPath();
  if (p.pushing !== 0) { c.moveTo(2, -28.5); c.lineTo(8, -28.5); }
  else { c.arc(5, -29.5, 3.2, 0.15, Math.PI - 0.15); }
  c.stroke();
  c.restore();

  const isMe = (state.mode === 'online' && p.id === state.net.mySlot) ||
               (state.mode === 'solo' && p.id === state.activeSoloSlot);
  const tagY = p.ry - 22;

  c.save();
  const label = `P${p.id + 1}`;
  c.font = '800 11px Coiny, "Baloo 2", sans-serif';
  const pw = Math.max(26, c.measureText(label).width + 12);
  c.fillStyle = sk.badgeBg;
  c.strokeStyle = isMe ? '#fef08a' : '#1b2234';
  c.lineWidth = isMe ? 2.4 : 2;
  drawRoundRect(c, cx - pw * 0.5, tagY - 9, pw, 17, 7);
  c.fill(); c.stroke();
  fillSoftText(c, label, cx, tagY, '800 10.5px Coiny, sans-serif', '#ffffff');

  if (isMe) {
    const ab = Math.sin(t * 7) * 3;
    c.fillStyle = '#fde047';
    c.strokeStyle = '#1b2234';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(cx, tagY - 12 + ab);
    c.lineTo(cx - 6, tagY - 21 + ab);
    c.lineTo(cx + 6, tagY - 21 + ab);
    c.closePath();
    c.fill(); c.stroke();
  }

  if (state.mode === 'solo' && state.soloPushLock[p.id]) {
    fillSoftText(c, state.soloPushLock[p.id] === 1 ? '➡🔒' : '⬅🔒', cx, tagY - 18, '800 12px "Baloo 2", sans-serif', '#fde047');
  }

  const bubbleTxt = (p.chatBubbleTimer > 0 && p.chatBubble)
    ? `💬 ${p.chatBubble}`
    : ((p.emoteTimer > 0 && p.emoteId >= 0 && QUICK_EMOTES[p.emoteId])
      ? `${QUICK_EMOTES[p.emoteId].icon} ${QUICK_EMOTES[p.emoteId].text}`
      : '');

  if (bubbleTxt) {
    c.font = '800 13px "Baloo 2", sans-serif';
    const bw = Math.min(280, c.measureText(bubbleTxt).width + 22);
    const bx = Math.max(14, Math.min(WORLD_W - bw - 14, cx - bw * 0.5));
    const by = Math.max(28, tagY - 46);
    c.fillStyle = p.chatBubbleTimer > 0 ? '#e0f2fe' : '#fffef2';
    c.strokeStyle = p.chatBubbleTimer > 0 ? '#0284c7' : '#1b2234';
    c.lineWidth = 2.5;
    drawRoundRect(c, bx, by, bw, 28, 12);
    c.fill(); c.stroke();
    c.fillStyle = '#1b2234';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(bubbleTxt, bx + bw * 0.5, by + 14);
  }
  c.restore();
}

function drawFX(c) {
  for (let i = 0; i < state.particles.length; i++) {
    const pt = state.particles[i];
    const alpha = Math.max(0, pt.life / pt.maxLife);
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = pt.color;
    c.strokeStyle = '#1b2234';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(pt.x, pt.y, pt.size * (0.5 + 0.5 * alpha), 0, Math.PI * 2);
    c.fill(); c.stroke();
    c.restore();
  }
  for (let i = 0; i < state.popups.length; i++) {
    const pop = state.popups[i];
    c.save();
    c.globalAlpha = Math.min(1, pop.life * 2);
    fillSoftText(c, pop.text, pop.x, pop.y, '800 18px Coiny, "Baloo 2", sans-serif', pop.color);
    c.restore();
  }
  for (let i = 0; i < state.starbursts.length; i++) {
    const sb = state.starbursts[i];
    const p = 1 - sb.life / sb.maxLife;
    const scale = p < 0.16 ? 0.5 + (p / 0.16) * 0.65 : (1.15 - p * 0.12);
    c.save();
    c.globalAlpha = sb.life < 0.25 ? sb.life / 0.25 : 1;
    c.translate(sb.x, sb.y);
    c.scale(scale, scale);
    const spikes = 12, outerR = 54, innerR = 32;
    c.beginPath();
    for (let k = 0; k < spikes * 2; k++) {
      const r = k % 2 === 0 ? outerR : innerR;
      const a = (k * Math.PI) / spikes;
      const px = Math.cos(a) * r * 1.45, py = Math.sin(a) * r * 0.72;
      if (k === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
    c.fillStyle = '#ffe600'; c.fill();
    c.strokeStyle = '#1b2234'; c.lineWidth = 3.2; c.stroke();
    fillSoftText(c, sb.text, 0, 2, '800 17px Coiny, "Baloo 2", sans-serif', sb.color);
    c.restore();
  }
}

function renderGame() {
  if (!ctx || !dom.canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = dom.canvas.width, h = dom.canvas.height;

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, w, h);

  if (!state.level) {
    ctx.restore();
    return;
  }

  let sx = 0, sy = 0;
  if (state.shakeTimer > 0) {
    const m = state.shakeMag * (state.shakeTimer / 0.34);
    sx = (Math.random() - 0.5) * m * 2;
    sy = (Math.random() - 0.5) * m * 2;
  }

  ctx.setTransform(
    renderScale * dpr, 0,
    0, renderScale * dpr,
    (renderOffX + sx) * dpr,
    (renderOffY + sy) * dpr
  );

  ctx.beginPath();
  ctx.rect(0, 0, WORLD_W, WORLD_H);
  ctx.clip();

  const t = state.elapsed;
  drawBackground(ctx, state.level.theme, t);

  if (state.level.isHub) {
    drawSolids(ctx, t);
    drawHubScene(ctx, t);
    drawPlayers(ctx, t);
    drawFX(ctx);
  } else {
    drawSigns(ctx);
    drawDoor(ctx, t);
    drawSolids(ctx, t);
    drawConveyors(ctx);
    drawBridges(ctx);
    drawGates(ctx, t);
    drawCrumbles(ctx, t);
    drawElevators(ctx);
    drawButtons(ctx);
    drawSprings(ctx);
    drawCrates(ctx, t);
    drawHazards(ctx, t);
    drawRope(ctx);
    drawPlayers(ctx, t);
    drawKey(ctx, t);
    drawFX(ctx);
  }

  ctx.restore();
}
