'use strict';

/* =======================================================================
   CỜ CÁ NGỰA — 3 PIECE SKINS + PHOTO AVATAR TOKEN RENDERER (2x HIDPI CACHE)
   Skins:
     1. 'classic' : Cổ Điển 3D (Quân cá ngựa nhựa bóng / huy hiệu tròn)
     2. 'royal'   : Chiến Mã Hoàng Kim (Vương miện vàng ánh kim sang trọng)
     3. 'xomtro'  : Xóm Trọ 2000 (Tóc Dựng, Cậu Vàng, Dép Vàng, Gà Nồi Cơm / sao comic)
   Supports BOTH normal stylized horses AND circular photo avatars from ../images/!
   ======================================================================= */
const LudoPieces = (function () {
  const spriteCache = new Map();
  const MAX_CACHE = 96;

  function clearCache() {
    spriteCache.clear();
  }

  function traceRoundedRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawCoverImageCircle(ctx, img, cx, cy, r) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    const iw = img.naturalWidth || img.width || 1;
    const ih = img.naturalHeight || img.height || 1;
    const scale = Math.max((r * 2) / iw, (r * 2) / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(img, cx - dw * 0.5, cy - dh * 0.5, dw, dh);
    ctx.restore();
  }

  function drawMiniCrown(ctx, cx, cy, scale = 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, 7);
    ctx.lineTo(-17, -7);
    ctx.lineTo(-6, -1);
    ctx.lineTo(0, -13);
    ctx.lineTo(6, -1);
    ctx.lineTo(17, -7);
    ctx.lineTo(14, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(0, 1.5, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /* ---------------------------------------------------------------------
     AVATAR TOKEN RENDERER (FRAMED BY THE ACTIVE PIECE SKIN!)
     --------------------------------------------------------------------- */
  function renderAvatarToken(ctx, size, skin, playerIdx, avatarEntry) {
    const pm = PLAYERS_META[playerIdx] || PLAYERS_META[0];
    const cx = size * 0.5;
    const cy = size * 0.5;
    const s = size / 100;
    const ink = '#1b2234';

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Ground shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
    ctx.beginPath(); ctx.arc(2, 7, 42, 0, Math.PI * 2); ctx.fill();

    if (skin === 'xomtro') {
      // Comic 2000s Starburst Frame in player's team color!
      ctx.fillStyle = pm.dark;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      const spikes = 12;
      for (let i = 0; i < spikes * 2; i++) {
        const rad = i % 2 === 0 ? 45 : 37;
        const a = (i * Math.PI) / spikes;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad + 2);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad + 2);
      }
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = pm.color;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const rad = i % 2 === 0 ? 44 : 36;
        const a = (i * Math.PI) / spikes;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad - 2);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad - 2);
      }
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // White inner frame + avatar photo
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, -2, 32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (avatarEntry && avatarEntry.loaded && avatarEntry.img) {
        drawCoverImageCircle(ctx, avatarEntry.img, 0, -2, 29.5);
      }
      ctx.strokeStyle = ink; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, -2, 29.5, 0, Math.PI * 2); ctx.stroke();
    } else if (skin === 'royal') {
      // Royal Gold-Beveled Medallion + Gleaming Crown!
      ctx.fillStyle = pm.dark;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(0, 6, 39, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      const rimG = ctx.createLinearGradient(-38, -38, 38, 38);
      rimG.addColorStop(0, '#fef08a');
      rimG.addColorStop(0.45, pm.color);
      rimG.addColorStop(1, '#f59e0b');
      ctx.fillStyle = rimG;
      ctx.beginPath(); ctx.arc(0, 1, 39, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, 1, 31.5, 0, Math.PI * 2); ctx.fill();
      if (avatarEntry && avatarEntry.loaded && avatarEntry.img) {
        drawCoverImageCircle(ctx, avatarEntry.img, 0, 1, 30);
      }
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 1, 30.5, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = ink; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 1, 32, 0, Math.PI * 2); ctx.stroke();

      drawMiniCrown(ctx, 0, -35, 0.95);
    } else {
      // Classic Glossy 3D Medallion Token!
      ctx.fillStyle = pm.dark;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(0, 5, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      const discG = ctx.createLinearGradient(0, -43, 0, 41);
      discG.addColorStop(0, pm.soft);
      discG.addColorStop(0.45, pm.color);
      discG.addColorStop(1, pm.dark);
      ctx.fillStyle = discG;
      ctx.beginPath(); ctx.arc(0, -1, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, -1, 33, 0, Math.PI * 2); ctx.fill();
      if (avatarEntry && avatarEntry.loaded && avatarEntry.img) {
        drawCoverImageCircle(ctx, avatarEntry.img, 0, -1, 31);
      }
      ctx.strokeStyle = ink; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, -1, 31, 0, Math.PI * 2); ctx.stroke();

      // Subtle glossy dome arc
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath(); ctx.ellipse(-7, -18, 17, 7, -0.35, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }

  /* ---------------------------------------------------------------------
     NORMAL PIECE SKINS (3 DISTINCT STYLES WHEN NO PHOTO AVATAR IS USED)
     --------------------------------------------------------------------- */
  function renderClassicHorse(ctx, size, playerIdx) {
    const pm = PLAYERS_META[playerIdx] || PLAYERS_META[0];
    const cx = size * 0.5;
    const cy = size * 0.5;
    const s = size / 100;
    const ink = '#1b2234';

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Shadow + 3D glossy plastic base
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.beginPath(); ctx.ellipse(0, 41, 32, 8, 0, 0, Math.PI * 2); ctx.fill();

    const baseG = ctx.createLinearGradient(-30, 26, 30, 40);
    baseG.addColorStop(0, pm.soft);
    baseG.addColorStop(0.5, pm.color);
    baseG.addColorStop(1, pm.dark);
    ctx.fillStyle = baseG;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.2;
    traceRoundedRect(ctx, -30, 26, 60, 14, 7);
    ctx.fill(); ctx.stroke();

    // Sculpted Vietnamese Cá Ngựa horse silhouette!
    const bodyG = ctx.createLinearGradient(-22, -38, 24, 28);
    bodyG.addColorStop(0, pm.soft);
    bodyG.addColorStop(0.45, pm.color);
    bodyG.addColorStop(1, pm.dark);
    ctx.fillStyle = bodyG;
    ctx.beginPath();
    ctx.moveTo(-20, 26);
    ctx.quadraticCurveTo(-15, 4, -5, -2);
    ctx.lineTo(-22, 2);
    ctx.quadraticCurveTo(-29, -4, -25, -13);
    ctx.quadraticCurveTo(-16, -24, -7, -37);
    ctx.lineTo(3, -29);
    ctx.quadraticCurveTo(23, -24, 22, 4);
    ctx.lineTo(18, 26);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Crisp white specular highlight + cute bright eye
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath(); ctx.ellipse(7, -14, 4.5, 11, -0.25, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(-9, -15, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ink;
    ctx.beginPath(); ctx.arc(-10, -15, 2, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }

  function renderRoyalHorse(ctx, size, playerIdx) {
    const pm = PLAYERS_META[playerIdx] || PLAYERS_META[0];
    const cx = size * 0.5;
    const cy = size * 0.5;
    const s = size / 100;
    const ink = '#1b2234';

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
    ctx.beginPath(); ctx.ellipse(0, 41, 33, 8, 0, 0, Math.PI * 2); ctx.fill();

    // Golden beveled plinth
    ctx.fillStyle = pm.dark;
    ctx.strokeStyle = ink; ctx.lineWidth = 3;
    traceRoundedRect(ctx, -31, 27, 62, 13, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15';
    traceRoundedRect(ctx, -26, 23, 52, 7, 3.5); ctx.fill(); ctx.stroke();

    // Blazing golden spiked mane
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(4, -27); ctx.lineTo(24, -20); ctx.lineTo(16, -10);
    ctx.lineTo(28, 0); ctx.lineTo(18, 10); ctx.lineTo(23, 22); ctx.lineTo(8, 22);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Armored War-Steed body
    const g = ctx.createLinearGradient(-24, -30, 20, 24);
    g.addColorStop(0, pm.soft);
    g.addColorStop(0.5, pm.color);
    g.addColorStop(1, pm.dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-20, 23);
    ctx.lineTo(-14, 4);
    ctx.lineTo(-4, -1);
    ctx.lineTo(-24, 1);
    ctx.lineTo(-28, -9);
    ctx.lineTo(-14, -22);
    ctx.lineTo(-6, -32);
    ctx.lineTo(6, -24);
    ctx.lineTo(17, -6);
    ctx.lineTo(15, 23);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Glowing eye + gold armor cheek stripe
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.moveTo(-16, -13); ctx.lineTo(-5, -16); ctx.lineTo(-8, -9); ctx.closePath(); ctx.fill(); ctx.stroke();

    drawMiniCrown(ctx, -5, -35, 0.85);
    ctx.restore();
  }

  function renderXomTroPiece(ctx, size, playerIdx) {
    const pm = PLAYERS_META[playerIdx] || PLAYERS_META[0];
    const cx = size * 0.5;
    const cy = size * 0.5;
    const s = size / 100;
    const ink = '#1b2234';

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Chunky colored racing token badge
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.beginPath(); ctx.arc(2, 6, 41, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = pm.dark;
    ctx.strokeStyle = ink; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(0, 4.5, 41, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.fillStyle = pm.color;
    ctx.beginPath(); ctx.arc(0, -1, 41, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#fffef5';
    ctx.beginPath(); ctx.arc(0, -1, 31.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    if (playerIdx === 0) {
      // Red: Thanh Niên Tóc Dựng!
      ctx.fillStyle = '#ffdbac';
      ctx.beginPath(); ctx.arc(0, 3, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(-18, -1); ctx.lineTo(-21, -15); ctx.lineTo(-8, -10); ctx.lineTo(0, -23);
      ctx.lineTo(8, -10); ctx.lineTo(21, -15); ctx.lineTo(18, -1); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-6, 3, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(6, 3, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.arc(-5, 3, 2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(7, 3, 2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 11, 5.5, 0.1, Math.PI - 0.1); ctx.stroke();
    } else if (playerIdx === 1) {
      // Green: Chó Cậu Vàng kính râm!
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.moveTo(-14, -7); ctx.lineTo(-18, -24); ctx.lineTo(-4, -15); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(14, -7); ctx.lineTo(18, -24); ctx.lineTo(4, -15); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.arc(0, 3, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0f172a';
      traceRoundedRect(ctx, -15, -5, 13, 8.5, 2.5); ctx.fill();
      traceRoundedRect(ctx, 2, -5, 13, 8.5, 2.5); ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-12, -3, 5.5, 2.8); ctx.fillRect(5, -3, 5.5, 2.8);
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath(); ctx.ellipse(0, 10, 8, 5.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.ellipse(0, 8, 3.5, 2.2, 0, 0, Math.PI * 2); ctx.fill();
    } else if (playerIdx === 2) {
      // Yellow: Siêu Dép Tông Lào!
      ctx.save(); ctx.rotate(0.42);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(0, -23); ctx.bezierCurveTo(14, -23, 16, -6, 12, 7);
      ctx.bezierCurveTo(10, 18, 8, 23, 0, 23); ctx.bezierCurveTo(-8, 23, -10, 18, -12, 7);
      ctx.bezierCurveTo(-16, -6, -14, -23, 0, -23); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = ink; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(-10, 5); ctx.quadraticCurveTo(-7, -8, 0, -13); ctx.quadraticCurveTo(7, -8, 10, 5); ctx.moveTo(0, -13); ctx.lineTo(0, -16); ctx.stroke();
      ctx.strokeStyle = '#f97316'; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.restore();
    } else {
      // Blue: Gà Nồi Cơm Điện!
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(0, 4, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(0, -2, 19, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(0, -21, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.arc(-6, 3, 2.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(6, 3, 2.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.moveTo(-6, 8); ctx.lineTo(6, 8); ctx.lineTo(0, 17); ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    ctx.restore();
  }

  function getSprite(skin, playerIdx, avatarId, targetPx) {
    const bucket = Math.max(44, Math.min(200, Math.ceil(targetPx / 8) * 8));
    const entry = avatarId ? AvatarCatalog.getById(avatarId) : null;
    const loadedFlag = entry && entry.loaded ? '1' : '0';
    const key = `${skin}|${playerIdx}|${avatarId || 'normal'}|${loadedFlag}|${bucket}`;
    const existing = spriteCache.get(key);
    if (existing) return existing;

    if (spriteCache.size >= MAX_CACHE) spriteCache.clear();

    const canvas = document.createElement('canvas');
    canvas.width = bucket;
    canvas.height = bucket;
    const c = canvas.getContext('2d');

    if (entry && entry.loaded) {
      renderAvatarToken(c, bucket, skin, playerIdx, entry);
    } else if (skin === 'royal') {
      renderRoyalHorse(c, bucket, playerIdx);
    } else if (skin === 'xomtro') {
      renderXomTroPiece(c, bucket, playerIdx);
    } else {
      renderClassicHorse(c, bucket, playerIdx);
    }

    spriteCache.set(key, canvas);
    return canvas;
  }

  function drawToken(ctx, skin, playerIdx, avatarId, cx, cy, size, alpha = 1, scale = 1) {
    const drawSize = size * scale;
    const sprite = getSprite(skin, playerIdx, avatarId, drawSize * Math.min(window.devicePixelRatio || 1, 2));
    ctx.save();
    if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.drawImage(sprite, cx - drawSize * 0.5, cy - drawSize * 0.5, drawSize, drawSize);
    ctx.restore();
  }

  return { drawToken, clearCache };
})();
