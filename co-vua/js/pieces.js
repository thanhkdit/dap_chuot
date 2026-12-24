'use strict';

/* =======================================================================
   CỜ VUA — 3 STYLISH & UNCONVENTIONAL PIECE SETS WITH 2x HIDPI CACHE
   1. 'cyber'   : Cyberpunk Hoàng Gia (Mecha Neo-Royal Vector Figurines — mặc định!)
   2. 'xomtro'  : Vương Quốc Xóm Trọ 2000 (Tóc Dựng, Trà Sữa, Dép Vàng, Boss Gà, Shit...)
   3. 'crystal' : Ngọc Lưu Ly 3D (Sculptural Luxury Modern Staunton)
   Note: Zero ctx.strokeText() per project typography rules.
   ======================================================================= */
const ChessPieces = (function () {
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

  /* ---------------------------------------------------------------------
     SKIN 1: CYBERPUNK HOÀNG GIA (NEO-ROYAL MECHA VECTOR SCULPTURES)
     --------------------------------------------------------------------- */
  function drawCyberPedestal(ctx, isWhite, width = 34) {
    const ink = '#1b2234';
    const hw = width;
    // Ground drop shadow
    ctx.fillStyle = 'rgba(10, 15, 32, 0.38)';
    ctx.beginPath();
    ctx.ellipse(0, 41, hw + 3, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lower hexagonal plinth
    const baseGrad = ctx.createLinearGradient(-hw, 28, hw, 40);
    if (isWhite) {
      baseGrad.addColorStop(0, '#f8fafc');
      baseGrad.addColorStop(0.5, '#cbd5e1');
      baseGrad.addColorStop(1, '#94a3b8');
    } else {
      baseGrad.addColorStop(0, '#334155');
      baseGrad.addColorStop(0.5, '#1e293b');
      baseGrad.addColorStop(1, '#090d1f');
    }
    ctx.fillStyle = baseGrad;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-hw, 37);
    ctx.lineTo(-hw + 4, 29);
    ctx.lineTo(hw - 4, 29);
    ctx.lineTo(hw, 37);
    ctx.lineTo(hw - 6, 41);
    ctx.lineTo(-hw + 6, 41);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing neon trim bar on plinth
    ctx.fillStyle = isWhite ? '#facc15' : '#f43f5e';
    traceRoundedRect(ctx, -hw + 9, 32.5, (hw - 9) * 2, 4.2, 2);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  function renderCyberPiece(ctx, size, piece) {
    const isWhite = piece[0] === 'w';
    const type = piece[1];
    const ink = '#1b2234';
    const cx = size * 0.5;
    const cy = size * 0.5;
    const s = size / 100;

    // Color palettes
    const bodyGrad = ctx.createLinearGradient(-28, -42, 28, 34);
    if (isWhite) {
      bodyGrad.addColorStop(0, '#ffffff');
      bodyGrad.addColorStop(0.5, '#e2e8f0');
      bodyGrad.addColorStop(1, '#94a3b8');
    } else {
      bodyGrad.addColorStop(0, '#4338ca');
      bodyGrad.addColorStop(0.45, '#1e1b4b');
      bodyGrad.addColorStop(1, '#090b1a');
    }

    const accent = isWhite ? '#facc15' : '#f43f5e';
    const glow = isWhite ? '#38bdf8' : '#e879f9';
    const spec = isWhite ? 'rgba(255,255,255,0.85)' : 'rgba(192,132,252,0.42)';

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (type === 'K') {
      drawCyberPedestal(ctx, isWhite, 34);
      // Radiant halo behind cross
      ctx.fillStyle = isWhite ? 'rgba(56, 189, 248, 0.28)' : 'rgba(244, 63, 94, 0.28)';
      ctx.beginPath(); ctx.arc(0, -32, 14, 0, Math.PI * 2); ctx.fill();

      // Floating Cyber Imperial Cross Finial
      ctx.fillStyle = accent;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-4, -45); ctx.lineTo(4, -45); ctx.lineTo(4, -37);
      ctx.lineTo(11, -37); ctx.lineTo(11, -29); ctx.lineTo(4, -29);
      ctx.lineTo(4, -22); ctx.lineTo(-4, -22); ctx.lineTo(-4, -29);
      ctx.lineTo(-11, -29); ctx.lineTo(-11, -37); ctx.lineTo(-4, -37);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Armored Sovereign Torso + Crown Shoulders
      ctx.fillStyle = bodyGrad;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-25, 29);
      ctx.lineTo(-18, 2);
      ctx.lineTo(-27, -14);
      ctx.lineTo(-12, -23);
      ctx.lineTo(0, -17);
      ctx.lineTo(12, -23);
      ctx.lineTo(27, -14);
      ctx.lineTo(18, 2);
      ctx.lineTo(25, 29);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Gold/Neon Royal Collar
      ctx.fillStyle = accent;
      traceRoundedRect(ctx, -21, 0, 42, 7.5, 3.5);
      ctx.fill(); ctx.stroke();

      // Glowing Diamond Reactor Core
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.moveTo(0, -12); ctx.lineTo(8, -4); ctx.lineTo(0, 4); ctx.lineTo(-8, -4);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Lower armor chevron
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.moveTo(0, 12); ctx.lineTo(11, 18); ctx.lineTo(0, 24); ctx.lineTo(-11, 18);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (type === 'Q') {
      drawCyberPedestal(ctx, isWhite, 33);

      // Sweeping 5-Spire Empress Crown Silhouette
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-24, 29);
      ctx.lineTo(-17, 4);
      ctx.lineTo(-30, -24);
      ctx.lineTo(-15, -10);
      ctx.lineTo(-12, -33);
      ctx.lineTo(-3, -13);
      ctx.lineTo(0, -37);
      ctx.lineTo(3, -13);
      ctx.lineTo(12, -33);
      ctx.lineTo(15, -10);
      ctx.lineTo(30, -24);
      ctx.lineTo(17, 4);
      ctx.lineTo(24, 29);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Crown Band
      ctx.fillStyle = accent;
      traceRoundedRect(ctx, -20, 1, 40, 7.5, 3.5);
      ctx.fill(); ctx.stroke();

      // Glowing Orb Pearls on all 5 spires!
      const pearls = [[-30, -26, 4.2], [-12, -35, 4.4], [0, -39.5, 5], [12, -35, 4.4], [30, -26, 4.2]];
      ctx.lineWidth = 2.2;
      for (let i = 0; i < pearls.length; i++) {
        ctx.fillStyle = i === 2 ? glow : accent;
        ctx.beginPath();
        ctx.arc(pearls[i][0], pearls[i][1], pearls[i][2], 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      }

      // Empress Star Gem on chest
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.moveTo(0, 11); ctx.lineTo(7, 19); ctx.lineTo(0, 26); ctx.lineTo(-7, 19);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (type === 'R') {
      drawCyberPedestal(ctx, isWhite, 32);

      // Heavy Neo-Fortress Bastion Tower
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-24, 29);
      ctx.lineTo(-19, -8);
      ctx.lineTo(-26, -13);
      ctx.lineTo(-26, -34);
      ctx.lineTo(-14, -34);
      ctx.lineTo(-14, -24);
      ctx.lineTo(-6, -24);
      ctx.lineTo(-6, -34);
      ctx.lineTo(6, -34);
      ctx.lineTo(6, -24);
      ctx.lineTo(14, -24);
      ctx.lineTo(14, -34);
      ctx.lineTo(26, -34);
      ctx.lineTo(26, -13);
      ctx.lineTo(19, -8);
      ctx.lineTo(24, 29);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Metallic Neck Trim
      ctx.fillStyle = accent;
      traceRoundedRect(ctx, -21, -12, 42, 7, 3);
      ctx.fill(); ctx.stroke();

      // Glowing Vertical Cyber Energy Slits
      ctx.fillStyle = glow;
      traceRoundedRect(ctx, -11, 1, 7, 21, 3); ctx.fill(); ctx.stroke();
      traceRoundedRect(ctx, 4, 1, 7, 21, 3); ctx.fill(); ctx.stroke();

      // Specular edge
      ctx.fillStyle = spec;
      ctx.fillRect(-22, -31, 4, 15);
    } else if (type === 'B') {
      drawCyberPedestal(ctx, isWhite, 31);

      // Levitating Arcane Orb Finial
      ctx.fillStyle = glow;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(0, -37, 6.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Faceted Crystal Mitre Body
      ctx.fillStyle = bodyGrad;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-22, 29);
      ctx.lineTo(-14, 4);
      ctx.lineTo(-21, -8);
      ctx.quadraticCurveTo(-18, -24, 0, -32);
      ctx.quadraticCurveTo(18, -24, 21, -8);
      ctx.lineTo(14, 4);
      ctx.lineTo(22, 29);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Signature Diagonal Neon Mitre Slash!
      ctx.strokeStyle = ink;
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(-3, -18); ctx.lineTo(13, -4); ctx.stroke();
      ctx.strokeStyle = glow;
      ctx.lineWidth = 4.2;
      ctx.beginPath(); ctx.moveTo(-3, -18); ctx.lineTo(13, -4); ctx.stroke();

      // Collar Ring
      ctx.fillStyle = accent;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.6;
      traceRoundedRect(ctx, -18, 2, 36, 7.5, 3.5);
      ctx.fill(); ctx.stroke();

      // Lower crystal chevron
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(0, 13); ctx.lineTo(8, 22); ctx.lineTo(-8, 22); ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (type === 'N') {
      drawCyberPedestal(ctx, isWhite, 32);

      // Blazing Jagged Plasma Mane (Behind horse neck)
      ctx.fillStyle = accent;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(4, -36);
      ctx.lineTo(24, -27);
      ctx.lineTo(16, -17);
      ctx.lineTo(29, -8);
      ctx.lineTo(19, 2);
      ctx.lineTo(27, 13);
      ctx.lineTo(16, 28);
      ctx.lineTo(4, 24);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Fierce Angular Cyber-Steed Stallion Head & Neck
      ctx.fillStyle = bodyGrad;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-21, 29);
      ctx.lineTo(-14, 8);
      ctx.lineTo(-3, 2);
      ctx.lineTo(-14, 4);
      ctx.lineTo(-27, -2);
      ctx.lineTo(-29, -11);
      ctx.lineTo(-15, -24);
      ctx.lineTo(-10, -39);
      ctx.lineTo(1, -30);
      ctx.lineTo(14, -24);
      ctx.lineTo(17, -4);
      ctx.lineTo(12, 12);
      ctx.lineTo(20, 29);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Glowing Cyber Laser Eye
      ctx.fillStyle = glow;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-16, -16); ctx.lineTo(-4, -19); ctx.lineTo(-7, -12); ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Armored cheek stripe
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(-19, -5); ctx.lineTo(5, -8); ctx.stroke();
    } else {
      // PAWN: Sleek Mini-Sentinel Cyber-Knight Helmet
      drawCyberPedestal(ctx, isWhite, 28);

      // Armored torso
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-20, 29);
      ctx.lineTo(-12, 4);
      ctx.lineTo(12, 4);
      ctx.lineTo(20, 29);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Shoulder collar
      ctx.fillStyle = accent;
      traceRoundedRect(ctx, -16, 1, 32, 7, 3.5);
      ctx.fill(); ctx.stroke();

      // Sentinel Helmet Dome
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.arc(0, -14, 16, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Glowing Horizontal Cyber-Visor!
      ctx.fillStyle = glow;
      traceRoundedRect(ctx, -12, -18, 24, 7, 3.5);
      ctx.fill(); ctx.stroke();

      // Specular gleam
      ctx.fillStyle = spec;
      ctx.beginPath(); ctx.ellipse(-5, -23, 6, 3, -0.4, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }

  /* ---------------------------------------------------------------------
     SKIN 2: VƯƠNG QUỐC XÓM TRỌ 2000 (CARTOON UNIVERSE FIGURINES)
     --------------------------------------------------------------------- */
  function renderXomTroChessPiece(ctx, size, piece) {
    const isWhite = piece[0] === 'w';
    const type = piece[1];
    const ink = '#1b2234';
    const cx = size * 0.5;
    const cy = size * 0.5;
    const s = size / 100;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Chunky Pedestal with Role Letter Etched Clearly (K/Q/R/B/N/P)
    ctx.fillStyle = 'rgba(10, 15, 32, 0.36)';
    ctx.beginPath(); ctx.ellipse(0, 41, 33, 7, 0, 0, Math.PI * 2); ctx.fill();

    const pGrad = ctx.createLinearGradient(0, 21, 0, 41);
    if (isWhite) {
      pGrad.addColorStop(0, '#fff7cc');
      pGrad.addColorStop(0.55, '#fde047');
      pGrad.addColorStop(1, '#f59e0b');
    } else {
      pGrad.addColorStop(0, '#6366f1');
      pGrad.addColorStop(0.55, '#312e81');
      pGrad.addColorStop(1, '#1e1b4b');
    }
    ctx.fillStyle = pGrad;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    traceRoundedRect(ctx, -31, 22, 62, 18, 9);
    ctx.fill(); ctx.stroke();

    // Subtle role tag pill on pedestal
    const roleVi = PIECE_META[type].vi.toUpperCase();
    ctx.fillStyle = isWhite ? '#b45309' : '#f43f5e';
    ctx.font = '800 10.5px "Coiny", "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isWhite ? '#7c2d12' : '#fef08a';
    ctx.fillText(roleVi, 0, 31.5);

    ctx.save();
    ctx.translate(0, -3);

    if (isWhite) {
      if (type === 'K') {
        // Vua Thanh Niên Tóc Dựng Đội Đại Vương Miện Vàng!
        ctx.fillStyle = '#ff6b2b'; ctx.strokeStyle = ink; ctx.lineWidth = 2.8;
        traceRoundedRect(ctx, -18, 6, 36, 19, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fde047'; ctx.fillRect(-16, 13, 32, 5);
        ctx.fillStyle = '#ffdbac';
        ctx.beginPath(); ctx.arc(0, -6, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.moveTo(-16, -9); ctx.lineTo(-19, -22); ctx.lineTo(-7, -17); ctx.lineTo(0, -28);
        ctx.lineTo(7, -17); ctx.lineTo(19, -22); ctx.lineTo(16, -9); ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Giant Golden Crown
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(-13, -21); ctx.lineTo(-16, -36); ctx.lineTo(-6, -28); ctx.lineTo(0, -40);
        ctx.lineTo(6, -28); ctx.lineTo(16, -36); ctx.lineTo(13, -21); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(-5.5, -6, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(5.5, -6, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.arc(-4.5, -6, 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(6.5, -6, 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(0, 1, 5, 0.1, Math.PI - 0.1); ctx.stroke();
      } else if (type === 'Q') {
        // Nữ Hoàng Trà Sữa Vương Miện Trân Châu!
        ctx.fillStyle = '#f472b6'; ctx.strokeStyle = ink; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.moveTo(-19, -12); ctx.lineTo(19, -12); ctx.lineTo(14, 24); ctx.lineTo(-14, 24); ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Straw
        ctx.fillStyle = '#38bdf8';
        traceRoundedRect(ctx, 4, -36, 7, 24, 3); ctx.fill(); ctx.stroke();
        // Cream foam & Boba pearls
        ctx.fillStyle = '#fffef2';
        ctx.beginPath(); ctx.arc(0, -12, 19, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.moveTo(-11, -24); ctx.lineTo(-13, -36); ctx.lineTo(-4, -29); ctx.lineTo(0, -39); ctx.lineTo(4, -29); ctx.lineTo(13, -36); ctx.lineTo(11, -24); ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Cute face + pearls
        ctx.fillStyle = '#1e293b';
        ctx.beginPath(); ctx.arc(-6, 0, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(6, 0, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(-8, 17, 3.6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(0, 18, 3.6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(8, 17, 3.6, 0, Math.PI * 2); ctx.fill();
      } else if (type === 'R') {
        // Lâu Đài Nồi Cơm Điện Bọc Thép
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = ink; ctx.lineWidth = 2.8;
        traceRoundedRect(ctx, -20, -14, 40, 38, 10); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ff6b2b'; ctx.fillRect(-19, 3, 38, 9);
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath(); ctx.arc(0, -14, 20, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ef4444';
        traceRoundedRect(ctx, -7, -38, 14, 8, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath(); ctx.arc(0, 16, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (type === 'B') {
        // Pháp Sư Dép Tông Lào Đội Mũ Nhọn!
        ctx.save(); ctx.rotate(0.22);
        ctx.fillStyle = '#facc15'; ctx.strokeStyle = ink; ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(0, -24); ctx.bezierCurveTo(15, -24, 17, -6, 13, 8);
        ctx.bezierCurveTo(11, 20, 9, 25, 0, 25); ctx.bezierCurveTo(-9, 25, -11, 20, -13, 8);
        ctx.bezierCurveTo(-17, -6, -15, -24, 0, -24); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = ink; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(-11, 5); ctx.quadraticCurveTo(-7, -8, 0, -13); ctx.quadraticCurveTo(7, -8, 11, 5); ctx.moveTo(0, -13); ctx.lineTo(0, -17); ctx.stroke();
        ctx.strokeStyle = '#f97316'; ctx.lineWidth = 3.5; ctx.stroke();
        ctx.restore();
        // Wizard hat
        ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = ink; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(-18, -19); ctx.lineTo(0, -40); ctx.lineTo(18, -19); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (type === 'N') {
        // Chiến Mã Cậu Vàng Đeo Kính Râm
        ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = ink; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.moveTo(-15, -8); ctx.lineTo(-19, -29); ctx.lineTo(-4, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(15, -8); ctx.lineTo(19, -29); ctx.lineTo(4, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(0, 2, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#0f172a';
        traceRoundedRect(ctx, -16, -6, 14, 9, 3); ctx.fill();
        traceRoundedRect(ctx, 2, -6, 14, 9, 3); ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-13, -4, 6, 3); ctx.fillRect(5, -4, 6, 3);
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath(); ctx.ellipse(0, 11, 9, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.ellipse(0, 8.5, 4, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        // Lính Nhí Heo Đất Đội Nón Sắt
        ctx.fillStyle = '#f472b6'; ctx.strokeStyle = ink; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.arc(0, 6, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(0, -1, 18, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fbcfe8';
        ctx.beginPath(); ctx.ellipse(0, 10, 7, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.arc(-6, 3, 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(6, 3, 2.4, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      // BLACK TEAM: ĐẾ CHẾ BOSS GÀ & BIỆT ĐỘI CỘT ĐIỆN!
      if (type === 'K') {
        // Hoàng Đế Boss Gà Mũ Bảo Hiểm Vàng + Vương Miện
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = ink; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.arc(0, 3, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(0, -2, 20, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.moveTo(-11, -20); ctx.lineTo(-14, -35); ctx.lineTo(-4, -27); ctx.lineTo(0, -39); ctx.lineTo(4, -27); ctx.lineTo(14, -35); ctx.lineTo(11, -20); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#0f172a';
        traceRoundedRect(ctx, -15, -2, 13, 8, 2); ctx.fill();
        traceRoundedRect(ctx, 2, -2, 13, 8, 2); ctx.fill();
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(-12, 0, 6, 3); ctx.fillRect(5, 0, 6, 3);
        ctx.fillStyle = '#f97316';
        ctx.beginPath(); ctx.moveTo(-6, 9); ctx.lineTo(6, 9); ctx.lineTo(0, 19); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (type === 'Q') {
        // Nữ Hoàng Sấm Sét Tia Chớp
        ctx.fillStyle = '#4c1d95'; ctx.strokeStyle = ink; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.moveTo(-20, 24); ctx.lineTo(-14, -12); ctx.lineTo(14, -12); ctx.lineTo(20, 24); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(4, -38); ctx.lineTo(-14, -10); ctx.lineTo(-1, -10); ctx.lineTo(-7, 16); ctx.lineTo(15, -14); ctx.lineTo(2, -14);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (type === 'R') {
        // Tháp Cột Điện Cao Thế
        ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = ink; ctx.lineWidth = 2.8;
        ctx.fillRect(-9, -31, 18, 55); ctx.strokeRect(-9, -31, 18, 55);
        ctx.fillStyle = '#475569';
        ctx.fillRect(-23, -24, 46, 8); ctx.strokeRect(-23, -24, 46, 8);
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(13, 12); ctx.lineTo(-13, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.moveTo(1, -6); ctx.lineTo(-4, 3); ctx.lineTo(0, 3); ctx.lineTo(-2, 10); ctx.lineTo(5, 1); ctx.lineTo(1, 1); ctx.closePath(); ctx.fill();
      } else if (type === 'B') {
        // Pháp Sư Cục Shit Đội Mũ Phù Thủy
        ctx.strokeStyle = '#a3e635'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(-16, -2); ctx.quadraticCurveTo(-22, -10, -17, -18); ctx.moveTo(16, -2); ctx.quadraticCurveTo(22, -10, 17, -18); ctx.stroke();
        ctx.strokeStyle = ink; ctx.lineWidth = 2.6;
        ctx.fillStyle = '#78350f';
        ctx.beginPath(); ctx.ellipse(0, 17, 20, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#854d0e';
        ctx.beginPath(); ctx.ellipse(0, 7, 15, 7.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#92400e';
        ctx.beginPath(); ctx.ellipse(0, -2, 11, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Wizard hat
        ctx.fillStyle = '#7e22ce';
        ctx.beginPath(); ctx.moveTo(-18, -7); ctx.lineTo(0, -37); ctx.lineTo(18, -7); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(-5, 6, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(5, 6, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.arc(-4.5, 6, 1.6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(5.5, 6, 1.6, 0, Math.PI * 2); ctx.fill();
      } else if (type === 'N') {
        // Hắc Mã Gà Chiến Kính Râm
        ctx.fillStyle = '#ef4444'; ctx.strokeStyle = ink; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(0, -20, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#334155';
        ctx.beginPath(); ctx.arc(0, 3, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#0f172a';
        traceRoundedRect(ctx, -15, -4, 13, 8, 2); ctx.fill();
        traceRoundedRect(ctx, 2, -4, 13, 8, 2); ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-12, -2, 5, 3); ctx.fillRect(5, -2, 5, 3);
        ctx.fillStyle = '#f97316';
        ctx.beginPath(); ctx.moveTo(-6, 7); ctx.lineTo(6, 7); ctx.lineTo(0, 17); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else {
        // Lính Nhí Bom Đen TNT Mắt Lườm!
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(2, -16); ctx.quadraticCurveTo(10, -26, 17, -21); ctx.stroke();
        ctx.fillStyle = '#f97316';
        ctx.beginPath(); ctx.arc(17, -21, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1e293b'; ctx.strokeStyle = ink; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.arc(0, 4, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(-6, 2, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(6, 2, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(-5, 2, 2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(7, 2, 2, 0, Math.PI * 2); ctx.fill();
      }
    }

    ctx.restore();
    ctx.restore();
  }

  /* ---------------------------------------------------------------------
     SKIN 3: NGỌC LƯU LY 3D (LUXURY SCULPTURAL MODERN STAUNTON)
     --------------------------------------------------------------------- */
  function renderCrystalPiece(ctx, size, piece) {
    const isWhite = piece[0] === 'w';
    const type = piece[1];
    const ink = '#1b2234';
    const cx = size * 0.5;
    const cy = size * 0.5;
    const s = size / 100;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const grad = ctx.createLinearGradient(-26, -38, 28, 38);
    if (isWhite) {
      grad.addColorStop(0, '#fffef7');
      grad.addColorStop(0.45, '#fde68a');
      grad.addColorStop(1, '#d97706');
    } else {
      grad.addColorStop(0, '#38bdf8');
      grad.addColorStop(0.35, '#1e3a8a');
      grad.addColorStop(1, '#091124');
    }
    const trim = isWhite ? '#b45309' : '#fbbf24';

    // Ground shadow
    ctx.fillStyle = 'rgba(10, 15, 32, 0.35)';
    ctx.beginPath(); ctx.ellipse(0, 41, 31, 6.5, 0, 0, Math.PI * 2); ctx.fill();

    // Base plinth
    ctx.fillStyle = grad;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    traceRoundedRect(ctx, -29, 28, 58, 12, 6);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = trim;
    ctx.fillRect(-23, 25, 46, 4.5);
    ctx.strokeRect(-23, 25, 46, 4.5);

    ctx.fillStyle = grad;
    ctx.lineWidth = 3;
    if (type === 'K') {
      // Cross
      ctx.fillStyle = trim;
      ctx.fillRect(-3.5, -43, 7, 18); ctx.strokeRect(-3.5, -43, 7, 18);
      ctx.fillRect(-10, -37, 20, 6); ctx.strokeRect(-10, -37, 20, 6);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-20, 25); ctx.quadraticCurveTo(-15, 2, -23, -15);
      ctx.quadraticCurveTo(-10, -27, 0, -24); ctx.quadraticCurveTo(10, -27, 23, -15);
      ctx.quadraticCurveTo(15, 2, 20, 25); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = trim;
      traceRoundedRect(ctx, -17, -4, 34, 6, 3); ctx.fill(); ctx.stroke();
    } else if (type === 'Q') {
      ctx.beginPath();
      ctx.moveTo(-20, 25); ctx.lineTo(-14, 0); ctx.lineTo(-27, -23);
      ctx.lineTo(-12, -10); ctx.lineTo(-9, -31); ctx.lineTo(-2, -12);
      ctx.lineTo(0, -34); ctx.lineTo(2, -12); ctx.lineTo(9, -31);
      ctx.lineTo(12, -10); ctx.lineTo(27, -23); ctx.lineTo(14, 0); ctx.lineTo(20, 25);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = trim;
      [[-27,-25],[-9,-33],[0,-36],[9,-33],[27,-25]].forEach(([x,y]) => {
        ctx.beginPath(); ctx.arc(x, y, 3.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
    } else if (type === 'R') {
      ctx.beginPath();
      ctx.moveTo(-20, 25); ctx.lineTo(-16, -12); ctx.lineTo(-23, -16);
      ctx.lineTo(-23, -32); ctx.lineTo(-12, -32); ctx.lineTo(-12, -23);
      ctx.lineTo(-5, -23); ctx.lineTo(-5, -32); ctx.lineTo(5, -32);
      ctx.lineTo(5, -23); ctx.lineTo(12, -23); ctx.lineTo(12, -32);
      ctx.lineTo(23, -32); ctx.lineTo(23, -16); ctx.lineTo(16, -12); ctx.lineTo(20, 25);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (type === 'B') {
      ctx.beginPath();
      ctx.moveTo(-19, 25); ctx.quadraticCurveTo(-13, 2, -18, -10);
      ctx.quadraticCurveTo(-16, -26, 0, -34); ctx.quadraticCurveTo(16, -26, 18, -10);
      ctx.quadraticCurveTo(13, 2, 19, 25); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = trim;
      ctx.beginPath(); ctx.arc(0, -37, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = trim; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-2, -18); ctx.lineTo(11, -5); ctx.stroke();
    } else if (type === 'N') {
      ctx.beginPath();
      ctx.moveTo(-19, 25); ctx.quadraticCurveTo(-15, 6, -4, 0);
      ctx.lineTo(-22, 4); ctx.lineTo(-27, -6); ctx.quadraticCurveTo(-18, -22, -9, -36);
      ctx.lineTo(2, -28); ctx.quadraticCurveTo(22, -22, 22, 4); ctx.lineTo(18, 25);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = trim;
      ctx.beginPath(); ctx.arc(-10, -14, 3.2, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(-17, 25); ctx.quadraticCurveTo(-11, 4, -8, -4);
      ctx.lineTo(8, -4); ctx.quadraticCurveTo(11, 4, 17, 25); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -16, 14.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = trim;
      traceRoundedRect(ctx, -13, -5, 26, 5.5, 2.5); ctx.fill(); ctx.stroke();
    }

    // Specular glassy highlight
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.beginPath(); ctx.ellipse(-7, -14, 5, 11, -0.25, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }

  function getSprite(skin, piece, targetPx) {
    const bucket = Math.max(48, Math.min(220, Math.ceil(targetPx / 8) * 8));
    const key = `${skin}|${piece}|${bucket}`;
    const existing = spriteCache.get(key);
    if (existing) return existing;

    if (spriteCache.size >= MAX_CACHE) spriteCache.clear();

    const canvas = document.createElement('canvas');
    canvas.width = bucket;
    canvas.height = bucket;
    const c = canvas.getContext('2d');

    if (skin === 'xomtro') renderXomTroChessPiece(c, bucket, piece);
    else if (skin === 'crystal') renderCrystalPiece(c, bucket, piece);
    else renderCyberPiece(c, bucket, piece);

    spriteCache.set(key, canvas);
    return canvas;
  }

  function drawPiece(ctx, skin, piece, cx, cy, size, alpha = 1, scale = 1) {
    const drawSize = size * scale;
    const sprite = getSprite(skin, piece, drawSize * Math.min(window.devicePixelRatio || 1, 2));
    ctx.save();
    if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.drawImage(sprite, cx - drawSize * 0.5, cy - drawSize * 0.5, drawSize, drawSize);
    ctx.restore();
  }

  function getDataURL(skin, piece, px = 96) {
    return getSprite(skin, piece, px).toDataURL();
  }

  return { drawPiece, getDataURL, clearCache };
})();
