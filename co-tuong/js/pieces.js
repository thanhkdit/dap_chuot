'use strict';

/* =======================================================================
   CỜ TƯỚNG — 3 STYLISH & UNCONVENTIONAL PIECE SETS WITH 2x HIDPI CACHE
   1. 'neon'    : Chiến Tướng Ngọc-Ruby Bát Giác (Phá Cách mặc định!)
   2. 'xomtro'  : Giang Hồ Xóm Trọ 2000 (Thanh Niên Tóc Dựng, Dép Vàng, Boss Gà, Shit...)
   3. 'lacquer' : Sơn Mài Cổ Điển 3D Ánh Kim
   Note: Zero ctx.strokeText() per project typography rules.
   ======================================================================= */
const XiangqiPieces = (function () {
  const spriteCache = new Map();
  const MAX_CACHE = 96;

  function clearCache() {
    spriteCache.clear();
  }

  function traceOctagon(ctx, cx, cy, r) {
    const k = r * 0.4142; // tan(22.5 deg)
    ctx.beginPath();
    ctx.moveTo(cx - k, cy - r);
    ctx.lineTo(cx + k, cy - r);
    ctx.lineTo(cx + r, cy - k);
    ctx.lineTo(cx + r, cy + k);
    ctx.lineTo(cx + k, cy + r);
    ctx.lineTo(cx - k, cy + r);
    ctx.lineTo(cx - r, cy + k);
    ctx.lineTo(cx - r, cy - k);
    ctx.closePath();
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
     SKIN 1: CHIẾN TƯỚNG NEON-NGỌC (OCTAGONAL GEM-ENAMEL EMBLEMS)
     --------------------------------------------------------------------- */
  function drawNeonEmblemIcon(ctx, type, isRed, crossed) {
    const ink = '#1b2234';
    const primary = isRed ? '#dc2626' : '#0891b2';
    const bright = isRed ? '#f97316' : '#22d3ee';
    const gold = isRed ? '#facc15' : '#67e8f9';
    const light = isRed ? '#fffbeb' : '#ecfeff';

    ctx.save();
    ctx.translate(0, -4);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (type === 'K') {
      // Imperial Dragon Crown / Sovereign Crest
      // Aura halo behind crown
      ctx.fillStyle = isRed ? 'rgba(250, 204, 21, 0.35)' : 'rgba(34, 211, 238, 0.32)';
      ctx.beginPath();
      ctx.arc(0, -1, 17, 0, Math.PI * 2);
      ctx.fill();

      // Crown spires
      ctx.fillStyle = gold;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-15, 9);
      ctx.lineTo(-18, -7);
      ctx.lineTo(-8, -1);
      ctx.lineTo(0, -15);
      ctx.lineTo(8, -1);
      ctx.lineTo(18, -7);
      ctx.lineTo(15, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crown base band
      ctx.fillStyle = primary;
      traceRoundedRect(ctx, -15, 5, 30, 7, 3);
      ctx.fill();
      ctx.stroke();

      // Central radiant gem
      ctx.fillStyle = isRed ? '#ef4444' : '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(5, 0);
      ctx.lineTo(0, 5);
      ctx.lineTo(-5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tiny top orbs
      ctx.fillStyle = light;
      ctx.beginPath(); ctx.arc(0, -15.5, 2.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(-18, -8, 2.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(18, -8, 2.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (type === 'A') {
      // Crossed Guard Halberds + Royal Diamond Shield
      ctx.strokeStyle = ink;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-14, 12); ctx.lineTo(14, -12);
      ctx.moveTo(14, 12); ctx.lineTo(-14, -12);
      ctx.stroke();
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Shield in center
      ctx.fillStyle = primary;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(12, -7);
      ctx.lineTo(10, 5);
      ctx.lineTo(0, 14);
      ctx.lineTo(-10, 5);
      ctx.lineTo(-12, -7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner shield emblem
      ctx.fillStyle = gold;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(5.5, 0);
      ctx.lineTo(0, 7.5);
      ctx.lineTo(-5.5, 0);
      ctx.closePath();
      ctx.fill();
    } else if (type === 'E') {
      // Armored War Elephant Head with Tusks & Forehead Jewel
      // Big stylized ears
      ctx.fillStyle = primary;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(-13, -1, 7, 10, -0.25, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(13, -1, 7, 10, 0.25, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Head dome
      ctx.fillStyle = isRed ? '#f87171' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, -3, 12, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Curled trunk
      ctx.fillStyle = isRed ? '#ef4444' : '#0284c7';
      ctx.beginPath();
      ctx.moveTo(-4, 2);
      ctx.quadraticCurveTo(-5, 13, 3, 14);
      ctx.quadraticCurveTo(9, 13, 7, 8);
      ctx.quadraticCurveTo(4, 10, 2, 7);
      ctx.quadraticCurveTo(4, 3, 4, 2);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Gleaming Ivory Tusks
      ctx.fillStyle = '#fffef5';
      ctx.beginPath();
      ctx.moveTo(-7, 4); ctx.quadraticCurveTo(-15, 8, -11, 13); ctx.quadraticCurveTo(-8, 9, -4, 7); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(7, 4); ctx.quadraticCurveTo(15, 8, 11, 13); ctx.quadraticCurveTo(8, 9, 4, 7); ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Eyes & Forehead War-Crest
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(-4.8, -3, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(4.8, -3, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.arc(-4.5, -3, 1.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(4.5, -3, 1.3, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = gold;
      ctx.beginPath();
      ctx.moveTo(0, -13); ctx.lineTo(4, -8); ctx.lineTo(0, -5); ctx.lineTo(-4, -8); ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (type === 'H') {
      // Dynamic Armored Warhorse with Flame / Lightning Mane
      // Spiky energy mane
      ctx.fillStyle = gold;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.moveTo(-4, -14);
      ctx.lineTo(-15, -10);
      ctx.lineTo(-10, -4);
      ctx.lineTo(-17, 2);
      ctx.lineTo(-10, 7);
      ctx.lineTo(-14, 13);
      ctx.lineTo(-3, 11);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Horse head + arched neck
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(-9, 13);
      ctx.lineTo(-7, -3);
      ctx.lineTo(-4, -13);
      ctx.lineTo(2, -16);
      ctx.lineTo(5, -10);
      ctx.lineTo(16, -2);
      ctx.lineTo(13, 4);
      ctx.lineTo(5, 3);
      ctx.lineTo(8, 13);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Armor cheek plate & fierce glowing eye
      ctx.fillStyle = bright;
      ctx.beginPath();
      ctx.moveTo(-2, -8); ctx.lineTo(8, -2); ctx.lineTo(4, 1); ctx.lineTo(-4, -2); ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(1, -6); ctx.lineTo(6.5, -5); ctx.lineTo(4, -2.5); ctx.closePath();
      ctx.fill();
    } else if (type === 'R') {
      // Heavy Spiked War Chariot Wheel + Steel Blades
      ctx.fillStyle = gold;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      // 8 outer spikes
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(-3.2, -12);
        ctx.lineTo(0, -17.5);
        ctx.lineTo(3.2, -12);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      // Armored outer wheel ring
      ctx.fillStyle = primary;
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(0, 0, 13.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Inner recessed wheel
      ctx.fillStyle = isRed ? '#7f1d1d' : '#0f172a';
      ctx.beginPath(); ctx.arc(0, 0, 8.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Cross spokes
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-8, 0); ctx.lineTo(8, 0);
      ctx.moveTo(0, -8); ctx.lineTo(0, 8);
      ctx.stroke();

      // Glowing axle hub
      ctx.fillStyle = light;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (type === 'C') {
      // Stylized Brass/Cyber Dragon-Cannon with Sparking Fuse!
      // Glowing muzzle blast spark
      ctx.fillStyle = gold;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(12, -14); ctx.lineTo(15, -9); ctx.lineTo(20, -10); ctx.lineTo(15, -5);
      ctx.lineTo(17, 0); ctx.lineTo(11, -4); ctx.lineTo(7, -1); ctx.lineTo(9, -7);
      ctx.closePath();
      ctx.fill();

      // Cannon barrel angled up-right
      ctx.save();
      ctx.rotate(-0.48);
      ctx.fillStyle = primary;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-14, -4);
      ctx.lineTo(12, -7.5);
      ctx.lineTo(14, -9);
      ctx.lineTo(16, 9);
      ctx.lineTo(12, 7.5);
      ctx.lineTo(-14, 5);
      ctx.arc(-14, 0.5, 4.5, Math.PI * 0.5, Math.PI * 1.5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Gold barrel bands
      ctx.fillStyle = gold;
      ctx.fillRect(-5, -5.5, 4, 11.5);
      ctx.fillRect(6, -7, 3.5, 14);
      ctx.restore();

      // Chunky carriage wheel at base
      ctx.fillStyle = gold;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(-4, 8, 7.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.arc(-4, 8, 2.3, 0, Math.PI * 2); ctx.fill();
    } else if (type === 'P') {
      // Vanguard Spear & Helmet (Extra blazing wings if crossed the river!)
      if (crossed) {
        ctx.fillStyle = gold;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-8, 0); ctx.lineTo(-19, -7); ctx.lineTo(-15, 2); ctx.lineTo(-18, 7); ctx.lineTo(-7, 5); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(8, 0); ctx.lineTo(19, -7); ctx.lineTo(15, 2); ctx.lineTo(18, 7); ctx.lineTo(7, 5); ctx.closePath();
        ctx.fill(); ctx.stroke();
      }

      // Spearhead peak
      ctx.fillStyle = gold;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(7, -5);
      ctx.lineTo(0, -7);
      ctx.lineTo(-7, -5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Helmet dome
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.arc(0, 3, 11, Math.PI, 0);
      ctx.lineTo(13, 9);
      ctx.lineTo(-13, 9);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Glowing visor slit
      ctx.fillStyle = light;
      traceRoundedRect(ctx, -7, 1, 14, 4.2, 2);
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    ctx.restore();
  }

  function renderNeonToken(ctx, size, piece, crossed) {
    const isRed = piece[0] === 'r';
    const type = piece[1];
    const meta = PIECE_META[type];
    const han = isRed ? meta.hanR : meta.hanB;
    const cx = size * 0.5;
    const cy = size * 0.5;
    const s = size / 100;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    // 1. Soft ground shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
    traceOctagon(ctx, 0, 6.5, 43);
    ctx.fill();

    // 2. 3D Extruded Bottom Rim
    ctx.fillStyle = isRed ? '#7f1d1d' : '#082f49';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 3.2;
    traceOctagon(ctx, 0, 4.5, 43);
    ctx.fill();
    ctx.stroke();

    // 3. Main Octagonal Outer Gem Body
    const outerGrad = ctx.createLinearGradient(0, -44, 0, 42);
    if (isRed) {
      outerGrad.addColorStop(0, '#ff6b6b');
      outerGrad.addColorStop(0.5, '#dc2626');
      outerGrad.addColorStop(1, '#991b1b');
    } else {
      outerGrad.addColorStop(0, '#334155');
      outerGrad.addColorStop(0.5, '#1e293b');
      outerGrad.addColorStop(1, '#091124');
    }
    ctx.fillStyle = outerGrad;
    traceOctagon(ctx, 0, -1, 43);
    ctx.fill();
    ctx.stroke();

    // 4. Metallic Bevel Ring (Gold for Red, Neon Cyan for Black)
    const rimGrad = ctx.createLinearGradient(-34, -34, 34, 34);
    if (isRed) {
      rimGrad.addColorStop(0, '#fef08a');
      rimGrad.addColorStop(0.5, '#f59e0b');
      rimGrad.addColorStop(1, '#fde047');
    } else {
      rimGrad.addColorStop(0, '#a5f3fc');
      rimGrad.addColorStop(0.5, '#06b6d4');
      rimGrad.addColorStop(1, '#67e8f9');
    }
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = crossed ? 4.2 : 3.2;
    traceOctagon(ctx, 0, -1, 36.5);
    ctx.stroke();

    // 5. Inner Core Face
    const coreGrad = ctx.createRadialGradient(-8, -14, 4, 0, -2, 36);
    if (isRed) {
      coreGrad.addColorStop(0, '#fffef7');
      coreGrad.addColorStop(0.7, '#fde68a');
      coreGrad.addColorStop(1, '#f59e0b');
    } else {
      coreGrad.addColorStop(0, '#1e3a5f');
      coreGrad.addColorStop(0.7, '#0f213d');
      coreGrad.addColorStop(1, '#071124');
    }
    ctx.fillStyle = coreGrad;
    traceOctagon(ctx, 0, -1, 34.5);
    ctx.fill();

    // Glossy top-half highlight glass arc
    ctx.save();
    traceOctagon(ctx, 0, -1, 33.5);
    ctx.clip();
    ctx.fillStyle = isRed ? 'rgba(255,255,255,0.45)' : 'rgba(186,230,253,0.16)';
    ctx.beginPath();
    ctx.ellipse(0, -24, 36, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 6. Center Illustrated Emblem
    drawNeonEmblemIcon(ctx, type, isRed, crossed);

    // 7. Crisp Seal Pill at Bottom with Han Character (NO strokeText!)
    ctx.fillStyle = isRed ? '#b91c1c' : '#083344';
    ctx.strokeStyle = isRed ? '#fef08a' : '#67e8f9';
    ctx.lineWidth = 2;
    traceRoundedRect(ctx, -17, 17, 34, 18, 9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isRed ? '#fffbeb' : '#ecfeff';
    ctx.font = '800 13.5px "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 1;
    ctx.fillText(han, 0, 26.5);

    ctx.restore();
  }

  /* ---------------------------------------------------------------------
     SKIN 2: GIANG HỒ XÓM TRỌ 2000 (COMEDY CARTOON UNIVERSE)
     --------------------------------------------------------------------- */
  function drawXomTroPortrait(ctx, type, isRed, crossed) {
    const ink = '#1b2234';
    ctx.save();
    ctx.translate(0, -5);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (isRed) {
      if (type === 'K') {
        // Thanh Niên Tóc Dựng đội Vương Miện Vàng!
        ctx.fillStyle = '#ffdbac';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(0, 2, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Spiky black hair
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.moveTo(-13, -1); ctx.lineTo(-15, -11); ctx.lineTo(-5, -7);
        ctx.lineTo(0, -16); ctx.lineTo(6, -7); ctx.lineTo(15, -11); ctx.lineTo(13, -1);
        ctx.quadraticCurveTo(0, -5, -13, -1);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Gold Crown atop spikes
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(-9, -12); ctx.lineTo(-10, -20); ctx.lineTo(-3, -16); ctx.lineTo(0, -23);
        ctx.lineTo(3, -16); ctx.lineTo(10, -20); ctx.lineTo(9, -12); ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Big expressive eyes & grin
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(-4.5, 2, 3.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(4.5, 2, 3.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.arc(-3.8, 2, 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(5.2, 2, 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(0, 7, 4.5, 0.1, Math.PI - 0.1); ctx.stroke();
      } else if (type === 'A') {
        // Bà Tư Tạp Hóa đeo kính tròn!
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.3;
        ctx.beginPath(); ctx.arc(0, -12, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fde6c4';
        ctx.beginPath(); ctx.arc(0, 2, 12.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Round gold glasses
        ctx.fillStyle = '#bae6fd';
        ctx.beginPath(); ctx.arc(-5, 1, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(5, 1, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-0.5, 1); ctx.lineTo(0.5, 1); ctx.stroke();
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.arc(-5, 1, 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(5, 1, 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#dc2626';
        ctx.beginPath(); ctx.arc(0, 8, 3.5, 0.1, Math.PI - 0.1); ctx.stroke();
      } else if (type === 'E') {
        // Heo Đất Hồng Béo Ú
        ctx.fillStyle = '#f472b6';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(-11, -9, 5, 6, -0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(11, -9, 5, 6, 0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, 2, 16, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fbcfe8';
        ctx.beginPath(); ctx.ellipse(0, 5, 6.5, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#831843';
        ctx.beginPath(); ctx.arc(-2.3, 5, 1.4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(2.3, 5, 1.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.arc(-6.5, -2, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(6.5, -2, 2.2, 0, Math.PI * 2); ctx.fill();
        // Coin slot
        ctx.fillRect(-5, -9.5, 10, 2.5);
      } else if (type === 'H') {
        // Cậu Vàng Đeo Kính Râm
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.3;
        ctx.beginPath(); ctx.moveTo(-11, -5); ctx.lineTo(-14, -17); ctx.lineTo(-3, -10); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(11, -5); ctx.lineTo(14, -17); ctx.lineTo(3, -10); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(0, 2, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Cool shades
        ctx.fillStyle = '#0f172a';
        traceRoundedRect(ctx, -11.5, -4, 10, 6.5, 2); ctx.fill();
        traceRoundedRect(ctx, 1.5, -4, 10, 6.5, 2); ctx.fill();
        ctx.fillRect(-2, -2, 4, 2);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-9.5, -2.5, 4.5, 2); ctx.fillRect(3.5, -2.5, 4.5, 2);
        // Snout & tongue
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath(); ctx.ellipse(0, 7, 6.5, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.ellipse(0, 5.2, 2.8, 1.8, 0, 0, Math.PI * 2); ctx.fill();
      } else if (type === 'R') {
        // Đầu Xe Wave Chiến Đỏ Rực!
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.4;
        // Handlebars
        ctx.beginPath(); ctx.moveTo(-18, -7); ctx.lineTo(18, -7); ctx.stroke();
        // Fairing body
        ctx.beginPath();
        ctx.moveTo(-13, -10); ctx.lineTo(13, -10); ctx.lineTo(10, 9); ctx.lineTo(-10, 9); ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Headlight
        ctx.fillStyle = '#fef08a';
        traceRoundedRect(ctx, -7, -7, 14, 7, 3); ctx.fill(); ctx.stroke();
        // Front wheel
        ctx.fillStyle = '#1e293b';
        traceRoundedRect(ctx, -4.5, 8, 9, 8, 3); ctx.fill(); ctx.stroke();
      } else if (type === 'C') {
        // Siêu Dép Tông Lào Màu Vàng Bốc Lửa!
        ctx.save();
        ctx.rotate(0.42);
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.bezierCurveTo(10, -16, 11, -5, 8.5, 4);
        ctx.bezierCurveTo(7, 12, 6, 16, 0, 16);
        ctx.bezierCurveTo(-6, 16, -7, 12, -8.5, 4);
        ctx.bezierCurveTo(-11, -5, -10, -16, 0, -16);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = ink; ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.moveTo(-7.5, 3); ctx.quadraticCurveTo(-5, -5.5, 0, -9); ctx.quadraticCurveTo(5, -5.5, 7.5, 3);
        ctx.moveTo(0, -9); ctx.lineTo(0, -11.5);
        ctx.stroke();
        ctx.strokeStyle = '#f97316'; ctx.lineWidth = 2.8; ctx.stroke();
        ctx.restore();
      } else {
        // Gà Xóm Trọ Đội Nồi Cơm Điện!
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(0, 3, 12.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Rice cooker helmet
        ctx.fillStyle = crossed ? '#f59e0b' : '#e2e8f0';
        ctx.beginPath(); ctx.arc(0, -1, 13, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(0, -14, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Eyes & orange beak
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.arc(-4.5, 2, 2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(4.5, 2, 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f97316';
        ctx.beginPath(); ctx.moveTo(-4, 5); ctx.lineTo(4, 5); ctx.lineTo(0, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    } else {
      // BLACK TEAM: BIỆT ĐỘI CỘT ĐIỆN & BOSS GÀ!
      if (type === 'K') {
        // Boss Gà Trống Mũ Bảo Hiểm Vàng Kính Laser!
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 3, 13.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Yellow helmet
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(0, -1, 14, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(0, -15, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Laser shades
        ctx.fillStyle = '#0f172a';
        traceRoundedRect(ctx, -11, -1, 9.5, 5.5, 2); ctx.fill();
        traceRoundedRect(ctx, 1.5, -1, 9.5, 5.5, 2); ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-9, 0.5, 5, 2); ctx.fillRect(3.5, 0.5, 5, 2);
        // Beak
        ctx.fillStyle = '#f97316';
        ctx.beginPath(); ctx.moveTo(-4.5, 6); ctx.lineTo(4.5, 6); ctx.lineTo(0, 13); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (type === 'A') {
        // Ổ Điện Cao Thế Bắn Tia Sét
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.5;
        traceRoundedRect(ctx, -13, -12, 26, 24, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.arc(-5, -2, 2.8, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(5, -2, 2.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(2, -16); ctx.lineTo(-4, -3); ctx.lineTo(1, -3); ctx.lineTo(-3, 9); ctx.lineTo(6, -4); ctx.lineTo(1, -4); ctx.closePath();
        ctx.fill(); ctx.stroke();
      } else if (type === 'E') {
        // Cột Điện Bê Tông Biển Cảnh Báo Sét
        ctx.fillStyle = '#94a3b8';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.4;
        ctx.fillRect(-6, -15, 12, 30); ctx.strokeRect(-6, -15, 12, 30);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(-15, -10, 30, 5); ctx.strokeRect(-15, -10, 30, 5);
        // Yellow triangle warning
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(9, 11); ctx.lineTo(-9, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.moveTo(1, 0); ctx.lineTo(-2, 5.5); ctx.lineTo(0.5, 5.5); ctx.lineTo(-1, 9.5); ctx.lineTo(3, 4.5); ctx.lineTo(0.5, 4.5); ctx.closePath(); ctx.fill();
      } else if (type === 'H') {
        // Chuột Chũi Ninja Băng Đô Đỏ
        ctx.fillStyle = '#94a3b8';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.3;
        ctx.beginPath(); ctx.arc(-11, -8, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(11, -8, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath(); ctx.arc(0, 2, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Ninja red headband
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-12, -5, 24, 4.5); ctx.strokeRect(-12, -5, 24, 4.5);
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.arc(-4.5, 3, 2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(4.5, 3, 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath(); ctx.arc(0, 7.5, 2.5, 0, Math.PI * 2); ctx.fill();
      } else if (type === 'R') {
        // Bom Đen TNT Rực Lửa
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(2, -11); ctx.quadraticCurveTo(9, -18, 14, -14); ctx.stroke();
        ctx.fillStyle = '#f97316';
        ctx.beginPath(); ctx.arc(14, -14, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = ink; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 3, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-10, -0.5, 20, 7);
        ctx.fillStyle = '#fef08a';
        ctx.font = '800 8px "Coiny", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('TNT', 0, 3.5);
      } else if (type === 'C') {
        // Pháo Cục Shit Phun Khói Xanh
        ctx.strokeStyle = '#a3e635'; ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(8, -12); ctx.quadraticCurveTo(14, -16, 17, -10);
        ctx.moveTo(11, -6); ctx.quadraticCurveTo(17, -9, 19, -3);
        ctx.stroke();
        ctx.fillStyle = '#334155'; ctx.strokeStyle = ink; ctx.lineWidth = 2.5;
        ctx.save(); ctx.rotate(-0.4);
        traceRoundedRect(ctx, -14, -5, 24, 12, 4); ctx.fill(); ctx.stroke();
        ctx.restore();
        ctx.fillStyle = '#854d0e';
        ctx.beginPath(); ctx.arc(11, -7, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else {
        // Cục Shit Nhí Cười Nham Nhở
        ctx.strokeStyle = '#a3e635'; ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-6, -12); ctx.quadraticCurveTo(-4, -16, -7, -19);
        ctx.moveTo(6, -12); ctx.quadraticCurveTo(8, -16, 5, -19);
        ctx.stroke();
        ctx.strokeStyle = ink; ctx.lineWidth = 2.3;
        ctx.fillStyle = '#78350f';
        ctx.beginPath(); ctx.ellipse(0, 10, 14, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#854d0e';
        ctx.beginPath(); ctx.ellipse(0, 3, 10.5, 5.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#92400e';
        ctx.beginPath(); ctx.moveTo(-7, 0); ctx.quadraticCurveTo(-5, -10, 2, -13); ctx.quadraticCurveTo(1, -5, 7, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(-4, 3.5, 2.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(4, 3.5, 2.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.arc(-3.5, 3.5, 1.3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(4.5, 3.5, 1.3, 0, Math.PI * 2); ctx.fill();
      }
    }

    ctx.restore();
  }

  function renderXomTroToken(ctx, size, piece, crossed) {
    const isRed = piece[0] === 'r';
    const type = piece[1];
    const meta = PIECE_META[type];
    const label = (isRed ? meta.viR : meta.viB).toUpperCase();
    const cx = size * 0.5;
    const cy = size * 0.5;
    const s = size / 100;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    // Shadow + 3D chunky badge base
    ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
    traceRoundedRect(ctx, -42, -37, 84, 84, 24);
    ctx.fill();

    ctx.fillStyle = isRed ? '#b45309' : '#1e1b4b';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 3.2;
    traceRoundedRect(ctx, -42, -38, 84, 83, 24);
    ctx.fill(); ctx.stroke();

    // Top face
    const grad = ctx.createLinearGradient(0, -44, 0, 40);
    if (isRed) {
      grad.addColorStop(0, '#fff7cc');
      grad.addColorStop(0.55, '#fde047');
      grad.addColorStop(1, '#f97316');
    } else {
      grad.addColorStop(0, '#c084fc');
      grad.addColorStop(0.55, '#6366f1');
      grad.addColorStop(1, '#1e1b4b');
    }
    ctx.fillStyle = grad;
    traceRoundedRect(ctx, -42, -43, 84, 83, 24);
    ctx.fill(); ctx.stroke();

    // Inner creamy circle
    ctx.fillStyle = isRed ? '#fffef5' : '#0f172a';
    ctx.strokeStyle = crossed ? '#22c55e' : (isRed ? '#ef4444' : '#38bdf8');
    ctx.lineWidth = crossed ? 3.8 : 2.8;
    ctx.beginPath(); ctx.arc(0, -3, 33, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    drawXomTroPortrait(ctx, type, isRed, crossed);

    // Clear Vietnamese role pill at bottom so gameplay is 100% readable!
    ctx.fillStyle = isRed ? '#dc2626' : '#0284c7';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.2;
    traceRoundedRect(ctx, -27, 19, 54, 17, 8.5);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 10.5px "Coiny", "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 28);

    ctx.restore();
  }

  /* ---------------------------------------------------------------------
     SKIN 3: SƠN MÀI CỔ ĐIỂN 3D ÁNH KIM (LUXURY CARVED LACQUER)
     --------------------------------------------------------------------- */
  function renderLacquerToken(ctx, size, piece, crossed) {
    const isRed = piece[0] === 'r';
    const type = piece[1];
    const meta = PIECE_META[type];
    const han = isRed ? meta.hanR : meta.hanB;
    const cx = size * 0.5;
    const cy = size * 0.5;
    const s = size / 100;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    // Drop shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
    ctx.beginPath(); ctx.arc(0, 6.5, 43.5, 0, Math.PI * 2); ctx.fill();

    // 3D Carved Rosewood Rim
    ctx.fillStyle = isRed ? '#7c2d12' : '#1e293b';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 4, 43.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Main Warm Carved Wood Surface
    const discGrad = ctx.createRadialGradient(-12, -16, 4, 0, -1, 45);
    discGrad.addColorStop(0, '#fffef4');
    discGrad.addColorStop(0.62, '#fae2b0');
    discGrad.addColorStop(1, '#cc8e3d');
    ctx.fillStyle = discGrad;
    ctx.beginPath(); ctx.arc(0, -1, 43.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Double engraved rings
    const accent = isRed ? '#b91c1c' : '#0f3d3e';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.arc(0, -1, 36, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(0, -1, 32, 0, Math.PI * 2); ctx.stroke();

    // Crossed-river subtle gold star dots for Pawns
    if (crossed) {
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.arc(0, -34, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 32, 3.2, 0, Math.PI * 2); ctx.fill();
    }

    // Specular varnish sheen
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.beginPath(); ctx.ellipse(-10, -21, 18, 9, -0.35, 0, Math.PI * 2); ctx.fill();

    // Bold engraved Han character (pure fillText + emboss drop shadow)
    ctx.font = '800 41px "Baloo 2", "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.fillText(han, 1, 2.5);
    ctx.fillStyle = accent;
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 2;
    ctx.shadowOffsetY = 1.5;
    ctx.fillText(han, 0, 1);

    ctx.restore();
  }

  function getSprite(skin, piece, crossed, targetPx) {
    // Quantize cache size to multiples of 8px for high hit rate
    const bucket = Math.max(48, Math.min(220, Math.ceil(targetPx / 8) * 8));
    const key = `${skin}|${piece}|${crossed ? 1 : 0}|${bucket}`;
    const existing = spriteCache.get(key);
    if (existing) return existing;

    if (spriteCache.size >= MAX_CACHE) {
      spriteCache.clear();
    }

    const canvas = document.createElement('canvas');
    canvas.width = bucket;
    canvas.height = bucket;
    const c = canvas.getContext('2d');

    if (skin === 'xomtro') renderXomTroToken(c, bucket, piece, crossed);
    else if (skin === 'lacquer') renderLacquerToken(c, bucket, piece, crossed);
    else renderNeonToken(c, bucket, piece, crossed);

    spriteCache.set(key, canvas);
    return canvas;
  }

  function drawPiece(ctx, skin, piece, cx, cy, radius, crossed = false, alpha = 1, scale = 1) {
    const drawSize = radius * 2.18 * scale;
    const sprite = getSprite(skin, piece, crossed, drawSize * Math.min(window.devicePixelRatio || 1, 2));
    ctx.save();
    if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.drawImage(sprite, cx - drawSize * 0.5, cy - drawSize * 0.5, drawSize, drawSize);
    ctx.restore();
  }

  return { drawPiece, clearCache };
})();
