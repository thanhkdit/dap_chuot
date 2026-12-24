'use strict';

/* =======================================================================
   CỜ VÂY — 3 STYLISH & UNCONVENTIONAL STONE SKINS WITH 2x HIDPI CACHE
   1. 'gem'    : Âm Dương Ngọc Quang (Obsidian Galaxy-Cyan & Pearl Sun-Gold)
   2. 'xomtro' : Xóm Trọ Kỳ Đạo (Trân Châu Đường Đen vs Bánh Bao Trắng)
   3. 'kaya'   : Sò Biển & Đá Phiến (Luxury Nachi Slate & Hyuga Clamshell)
   Note: Zero strokeText calls anywhere.
   ======================================================================= */
const GoPieces = (function () {
  const spriteCache = new Map();
  const MAX_CACHE = 48;

  function clearCache() {
    spriteCache.clear();
  }

  function renderGemStone(ctx, size, isBlack) {
    const cx = size * 0.5;
    const cy = size * 0.5;
    const s = size / 100;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    // 1. Soft drop shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
    ctx.beginPath();
    ctx.arc(2.5, 5.5, 43.5, 0, Math.PI * 2);
    ctx.fill();

    // 2. Main faceted gem sphere
    const dome = ctx.createRadialGradient(-14, -16, 4, 0, 0, 46);
    if (isBlack) {
      dome.addColorStop(0, '#4f46e5');
      dome.addColorStop(0.35, '#1e1b4b');
      dome.addColorStop(0.78, '#0b1124');
      dome.addColorStop(1, '#050712');
    } else {
      dome.addColorStop(0, '#ffffff');
      dome.addColorStop(0.5, '#fefce8');
      dome.addColorStop(0.84, '#e2e8f0');
      dome.addColorStop(1, '#94a3b8');
    }

    ctx.fillStyle = dome;
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, 43.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 3. Luminous energy crescent rim (Electric Cyan for Black, Radiant Sun-Gold for White)
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, 41, 0, Math.PI * 2);
    ctx.clip();

    ctx.strokeStyle = isBlack ? 'rgba(56, 189, 248, 0.78)' : 'rgba(245, 158, 11, 0.65)';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(0, 0, 36.5, -0.35, Math.PI * 0.92);
    ctx.stroke();

    // Inner mystic facet ring
    ctx.strokeStyle = isBlack ? 'rgba(129, 140, 248, 0.45)' : 'rgba(250, 204, 21, 0.58)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.stroke();

    // Top-left glossy gem highlight
    ctx.fillStyle = isBlack ? 'rgba(186, 230, 253, 0.52)' : 'rgba(255, 255, 255, 0.92)';
    ctx.beginPath();
    ctx.ellipse(-14, -17, 15, 8.5, -0.55, 0, Math.PI * 2);
    ctx.fill();

    // 4-point star sparkle inside gem
    ctx.fillStyle = isBlack ? '#67e8f9' : '#f59e0b';
    ctx.beginPath();
    const sx = isBlack ? 11 : 12;
    const sy = isBlack ? 10 : 11;
    ctx.moveTo(sx, sy - 8);
    ctx.quadraticCurveTo(sx, sy, sx + 8, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy + 8);
    ctx.quadraticCurveTo(sx, sy, sx - 8, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy - 8);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
    ctx.restore();
  }

  function renderXomTroStone(ctx, size, isBlack) {
    const cx = size * 0.5;
    const cy = size * 0.5;
    const s = size / 100;
    const ink = '#1b2234';

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
    ctx.beginPath();
    ctx.arc(2, 5.5, 43.5, 0, Math.PI * 2);
    ctx.fill();

    if (isBlack) {
      // Hạt Trân Châu Đường Đen tinh nghịch!
      const boba = ctx.createRadialGradient(-14, -16, 4, 0, 0, 46);
      boba.addColorStop(0, '#5c2d16');
      boba.addColorStop(0.42, '#2a120a');
      boba.addColorStop(1, '#0d0707');
      ctx.fillStyle = boba;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(0, 0, 43.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Caramel gloss
      ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
      ctx.beginPath(); ctx.ellipse(-15, -18, 13, 6.5, -0.5, 0, Math.PI * 2); ctx.fill();

      // Cheeky white eyes + sly smile
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-13, -2, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(13, -2, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(-11, -2, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(15, -2, 3.6, 0, Math.PI * 2); ctx.fill();

      // Mischievous eyebrow slant
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-21, -13); ctx.lineTo(-7, -9);
      ctx.moveTo(21, -13); ctx.lineTo(7, -9);
      ctx.stroke();

      // Grin
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 10, 10, 0.15, Math.PI - 0.15); ctx.stroke();
    } else {
      // Bánh Bao Trắng Xinh Xắn!
      const bao = ctx.createRadialGradient(-12, -16, 4, 0, 0, 46);
      bao.addColorStop(0, '#ffffff');
      bao.addColorStop(0.68, '#fffbeb');
      bao.addColorStop(1, '#f3d7a3');
      ctx.fillStyle = bao;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(0, 0, 43.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Cute bun pleats at top
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-9, -36); ctx.quadraticCurveTo(-4, -27, 0, -25);
      ctx.moveTo(9, -36); ctx.quadraticCurveTo(4, -27, 0, -25);
      ctx.moveTo(0, -39); ctx.lineTo(0, -25);
      ctx.stroke();

      // Rosy cheeks
      ctx.fillStyle = 'rgba(244, 114, 182, 0.55)';
      ctx.beginPath(); ctx.ellipse(-22, 8, 7.5, 4.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(22, 8, 7.5, 4.5, 0, 0, Math.PI * 2); ctx.fill();

      // Sparkly eyes & sweet smile
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.arc(-13, -1, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(13, -1, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(-14.5, -3, 2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(11.5, -3, 2, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.arc(0, 8, 7.5, 0.15, Math.PI - 0.15); ctx.stroke();
    }

    ctx.restore();
  }

  function renderKayaStone(ctx, size, isBlack) {
    const cx = size * 0.5;
    const cy = size * 0.5;
    const s = size / 100;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    // Soft natural shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.beginPath();
    ctx.arc(3, 5.5, 43.5, 0, Math.PI * 2);
    ctx.fill();

    if (isBlack) {
      // Nachi Black Slate
      const g = ctx.createRadialGradient(-15, -16, 3, 0, 0, 46);
      g.addColorStop(0, '#525b6e');
      g.addColorStop(0.35, '#222836');
      g.addColorStop(0.85, '#0f131c');
      g.addColorStop(1, '#07090f');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#07090f';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, 43.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.beginPath(); ctx.ellipse(-14, -17, 13, 7, -0.5, 0, Math.PI * 2); ctx.fill();
    } else {
      // Hyuga White Clamshell with delicate pearlescent striations
      const g = ctx.createRadialGradient(-14, -16, 4, 0, 0, 46);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.65, '#f8f5ec');
      g.addColorStop(1, '#d6cfc0');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#78716c';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, 43.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.save();
      ctx.beginPath(); ctx.arc(0, 0, 41, 0, Math.PI * 2); ctx.clip();
      ctx.strokeStyle = 'rgba(180, 170, 152, 0.32)';
      ctx.lineWidth = 2.2;
      for (let y = -32; y <= 34; y += 11) {
        ctx.beginPath();
        ctx.moveTo(-45, y);
        ctx.quadraticCurveTo(0, y + 7, 45, y - 2);
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath(); ctx.ellipse(-14, -17, 14, 7.5, -0.5, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }

  function getSprite(skin, isBlack, targetPx) {
    const bucket = Math.max(36, Math.min(200, Math.ceil(targetPx / 8) * 8));
    const key = `${skin}|${isBlack ? 'B' : 'W'}|${bucket}`;
    const existing = spriteCache.get(key);
    if (existing) return existing;

    if (spriteCache.size >= MAX_CACHE) spriteCache.clear();

    const canvas = document.createElement('canvas');
    canvas.width = bucket;
    canvas.height = bucket;
    const c = canvas.getContext('2d');

    if (skin === 'xomtro') renderXomTroStone(c, bucket, isBlack);
    else if (skin === 'kaya') renderKayaStone(c, bucket, isBlack);
    else renderGemStone(c, bucket, isBlack);

    spriteCache.set(key, canvas);
    return canvas;
  }

  function drawStone(ctx, skin, isBlack, cx, cy, radius, alpha = 1, scale = 1) {
    const drawSize = radius * 2.12 * scale;
    const sprite = getSprite(skin, isBlack, drawSize * Math.min(window.devicePixelRatio || 1, 2));
    ctx.save();
    if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.drawImage(sprite, cx - drawSize * 0.5, cy - drawSize * 0.5, drawSize, drawSize);
    ctx.restore();
  }

  return { drawStone, clearCache };
})();
