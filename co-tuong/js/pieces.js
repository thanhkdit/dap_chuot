'use strict';

/* =======================================================================
   CỜ TƯỚNG — 3 CHARACTER-PRESERVING PIECE SKINS WITH 2x HIDPI SPRITE CACHE
   1. 'classic' : Cổ Điển — Quân tròn gỗ truyền thống (Mặc định!)
   2. 'octagon' : Ngọc Bát Giác — Hình bát giác cắt ngọc Ruby & Cyan Neon, chữ lớn nổi bật
   3. 'seal'    : Ấn Triện 3D — Hình ấn vuông bo góc Đỏ Cam & Lục Bảo ánh kim, chữ lớn nổi bật
   Note: Zero ctx.strokeText calls per project typography rules.
   ======================================================================= */
const XiangqiPieces = (function () {
  const spriteCache = new Map();
  const MAX_CACHE = 96;

  function clearCache() {
    spriteCache.clear();
  }

  function traceOctagon(ctx, cx, cy, r) {
    const k = r * 0.4142;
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
     SKIN 1 (MẶC ĐỊNH): CỔ ĐIỂN — QUÂN TRÒN GỖ TRUYỀN THỐNG
     --------------------------------------------------------------------- */
  function renderClassicToken(ctx, size, piece, crossed) {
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
    ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
    ctx.beginPath(); ctx.arc(1.5, 6, 43.5, 0, Math.PI * 2); ctx.fill();

    // 3D Carved Wood Rim Base
    ctx.fillStyle = '#8b5320';
    ctx.strokeStyle = '#2c1406';
    ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.arc(0, 3.8, 43.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Warm Natural Ivory-Wood Surface
    const discGrad = ctx.createRadialGradient(-12, -16, 4, 0, -1, 45);
    discGrad.addColorStop(0, '#fffef7');
    discGrad.addColorStop(0.65, '#f9e3b4');
    discGrad.addColorStop(1, '#d49d51');
    ctx.fillStyle = discGrad;
    ctx.beginPath(); ctx.arc(0, -1, 43.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Traditional Double Engraved Ring
    const inkColor = isRed ? '#c81e1e' : '#142430';
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.arc(0, -1, 36.2, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(0, -1, 32.2, 0, Math.PI * 2); ctx.stroke();

    // Subtle varnish highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.beginPath(); ctx.ellipse(-10, -21, 18, 8.5, -0.35, 0, Math.PI * 2); ctx.fill();

    // Subtle river-crossed indicator dot for Pawns
    if (crossed) {
      ctx.fillStyle = '#d97706';
      ctx.beginPath(); ctx.arc(0, -34, 3, 0, Math.PI * 2); ctx.fill();
    }

    // Big Classic Engraved Han Character (Pure fillText + subtle emboss)
    ctx.font = '800 42px "Baloo 2", "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fillText(han, 1, 2.5);
    ctx.fillStyle = inkColor;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.2)';
    ctx.shadowBlur = 2;
    ctx.shadowOffsetY = 1.5;
    ctx.fillText(han, 0, 1);

    ctx.restore();
  }

  /* ---------------------------------------------------------------------
     SKIN 2: NGỌC BÁT GIÁC — HÌNH BÁT GIÁC CẮT NGỌC RUBY & CYAN NEON (GIỮ CHỮ!)
     --------------------------------------------------------------------- */
  function renderOctagonToken(ctx, size, piece, crossed) {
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

    // 1. Soft shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
    traceOctagon(ctx, 1, 6.5, 43.5);
    ctx.fill();

    // 2. 3D Extruded Gem Base
    ctx.fillStyle = isRed ? '#7f1d1d' : '#082f49';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 3.2;
    traceOctagon(ctx, 0, 4.5, 43.5);
    ctx.fill();
    ctx.stroke();

    // 3. Faceted Octagonal Outer Rim (Ruby Crimson vs Obsidian Indigo)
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
    traceOctagon(ctx, 0, -1, 43.5);
    ctx.fill();
    ctx.stroke();

    // 4. Luminous Metallic Bevel Octagon (Gold for Red, Neon Cyan for Black)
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
    ctx.lineWidth = crossed ? 4.4 : 3.4;
    traceOctagon(ctx, 0, -1, 36.2);
    ctx.stroke();

    // 5. Inner Glowing Core Face
    const coreGrad = ctx.createRadialGradient(-8, -14, 4, 0, -1, 36);
    if (isRed) {
      coreGrad.addColorStop(0, '#fffef7');
      coreGrad.addColorStop(0.75, '#fef3c7');
      coreGrad.addColorStop(1, '#fcd34d');
    } else {
      coreGrad.addColorStop(0, '#1e3a5f');
      coreGrad.addColorStop(0.72, '#0f213d');
      coreGrad.addColorStop(1, '#071124');
    }
    ctx.fillStyle = coreGrad;
    traceOctagon(ctx, 0, -1, 33.8);
    ctx.fill();

    // Inner filigree line + glossy arc
    ctx.save();
    traceOctagon(ctx, 0, -1, 33);
    ctx.clip();
    ctx.fillStyle = isRed ? 'rgba(255,255,255,0.48)' : 'rgba(186,230,253,0.16)';
    ctx.beginPath();
    ctx.ellipse(0, -24, 36, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = isRed ? 'rgba(220, 38, 38, 0.35)' : 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.4;
    traceOctagon(ctx, 0, -1, 29.5);
    ctx.stroke();

    // River-crossed subtle star dot on top facet
    if (crossed) {
      ctx.fillStyle = isRed ? '#ef4444' : '#38bdf8';
      ctx.beginPath(); ctx.arc(0, -31, 3.2, 0, Math.PI * 2); ctx.fill();
    }

    // 6. BIG CRISP XIANGQI CHARACTER (Pure fillText + soft depth shadow!)
    ctx.font = '800 41px "Baloo 2", "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = isRed ? 'rgba(153, 27, 27, 0.25)' : 'rgba(34, 211, 238, 0.65)';
    ctx.shadowBlur = isRed ? 3 : 8;
    ctx.shadowOffsetY = isRed ? 2 : 0;
    ctx.fillStyle = isRed ? '#b91c1c' : '#e0f2fe';
    ctx.fillText(han, 0, 1);

    ctx.restore();
  }

  /* ---------------------------------------------------------------------
     SKIN 3: ẤN TRIỆN HOÀNG KIM — HÌNH ẤN VUÔNG BO GÓC ĐỎ CAM & LỤC BẢO (GIỮ CHỮ!)
     --------------------------------------------------------------------- */
  function renderSealToken(ctx, size, piece, crossed) {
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

    // 1. Soft shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
    traceRoundedRect(ctx, -40, -35, 80, 80, 20);
    ctx.fill();

    // 2. 3D Extruded Seal Base
    ctx.fillStyle = isRed ? '#9a3412' : '#064e3b';
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 3.2;
    traceRoundedRect(ctx, -40, -36, 80, 80, 20);
    ctx.fill();
    ctx.stroke();

    // 3. Enamel Seal Body (Imperial Sunset Gold-Orange vs Emerald Jade-Mint)
    const bodyGrad = ctx.createLinearGradient(-38, -42, 38, 38);
    if (isRed) {
      bodyGrad.addColorStop(0, '#fef08a');
      bodyGrad.addColorStop(0.5, '#f97316');
      bodyGrad.addColorStop(1, '#dc2626');
    } else {
      bodyGrad.addColorStop(0, '#6ee7b7');
      bodyGrad.addColorStop(0.5, '#059669');
      bodyGrad.addColorStop(1, '#064e3b');
    }
    ctx.fillStyle = bodyGrad;
    traceRoundedRect(ctx, -40, -41, 80, 80, 20);
    ctx.fill();
    ctx.stroke();

    // 4. Inner Recessed Carved Seal Square
    const innerGrad = ctx.createRadialGradient(-8, -12, 4, 0, -1, 36);
    if (isRed) {
      innerGrad.addColorStop(0, '#fffef7');
      innerGrad.addColorStop(0.8, '#ffedd5');
      innerGrad.addColorStop(1, '#fed7aa');
    } else {
      innerGrad.addColorStop(0, '#ecfdf5');
      innerGrad.addColorStop(0.8, '#d1fae5');
      innerGrad.addColorStop(1, '#a7f3d0');
    }
    ctx.fillStyle = innerGrad;
    ctx.strokeStyle = isRed ? '#c2410c' : '#047857';
    ctx.lineWidth = crossed ? 3.8 : 2.8;
    traceRoundedRect(ctx, -32.5, -33.5, 65, 65, 14);
    ctx.fill();
    ctx.stroke();

    // Corner ornamental brass studs on the 4 rounded corners
    const studColor = isRed ? '#facc15' : '#34d399';
    ctx.fillStyle = studColor;
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 1.4;
    [[-26, -27], [26, -27], [-26, 25], [26, 25]].forEach(([sx, sy]) => {
      ctx.beginPath(); ctx.arc(sx, sy, 2.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });

    // Glossy top sheen
    ctx.save();
    traceRoundedRect(ctx, -31, -32, 62, 62, 13);
    ctx.clip();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.beginPath(); ctx.ellipse(0, -24, 34, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // 5. BIG CRISP XIANGQI CHARACTER (Pure fillText + clean shadow!)
    ctx.font = '800 41px "Baloo 2", "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = isRed ? '#c81e1e' : '#065f46';
    ctx.fillText(han, 0, 0.5);

    ctx.restore();
  }

  /* ---------------------------------------------------------------------
     FACE-DOWN MYSTERY BACKS FOR CỜ ÚP (MATCHING ALL 3 PIECE SHAPES!)
     --------------------------------------------------------------------- */
  function renderHiddenToken(ctx, size, skin, isRed) {
    const cx = size * 0.5;
    const cy = size * 0.5;
    const s = size / 100;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    if (skin === 'octagon') {
      // Octagonal Gem Back
      ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
      traceOctagon(ctx, 1, 6.5, 43.5); ctx.fill();
      ctx.fillStyle = isRed ? '#7f1d1d' : '#082f49';
      ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 3.2;
      traceOctagon(ctx, 0, 4.5, 43.5); ctx.fill(); ctx.stroke();

      const g = ctx.createRadialGradient(-10, -14, 4, 0, -1, 44);
      if (isRed) {
        g.addColorStop(0, '#f87171'); g.addColorStop(0.55, '#b91c1c'); g.addColorStop(1, '#7f1d1d');
      } else {
        g.addColorStop(0, '#334155'); g.addColorStop(0.55, '#1e293b'); g.addColorStop(1, '#091124');
      }
      ctx.fillStyle = g;
      traceOctagon(ctx, 0, -1, 43.5); ctx.fill(); ctx.stroke();

      ctx.strokeStyle = isRed ? '#fde047' : '#38bdf8';
      ctx.lineWidth = 3.2;
      traceOctagon(ctx, 0, -1, 35); ctx.stroke();

      // Mystic diamond crest
      ctx.strokeStyle = isRed ? 'rgba(254, 240, 138, 0.45)' : 'rgba(103, 232, 249, 0.42)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -29); ctx.lineTo(29, -1); ctx.lineTo(0, 27); ctx.lineTo(-29, -1); ctx.closePath();
      ctx.stroke();

      ctx.font = '800 36px "Coiny", "Baloo 2", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = isRed ? '#fef08a' : '#67e8f9';
      ctx.shadowColor = isRed ? 'rgba(0,0,0,0.4)' : 'rgba(56,189,248,0.6)';
      ctx.shadowBlur = 6;
      ctx.fillText('?', 0, 1);
    } else if (skin === 'seal') {
      // Rounded-Square Seal Back
      ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
      traceRoundedRect(ctx, -40, -35, 80, 80, 20); ctx.fill();
      ctx.fillStyle = isRed ? '#9a3412' : '#064e3b';
      ctx.strokeStyle = '#1b2234'; ctx.lineWidth = 3.2;
      traceRoundedRect(ctx, -40, -36, 80, 80, 20); ctx.fill(); ctx.stroke();

      const g = ctx.createLinearGradient(-38, -42, 38, 38);
      if (isRed) {
        g.addColorStop(0, '#fb923c'); g.addColorStop(0.55, '#dc2626'); g.addColorStop(1, '#9a3412');
      } else {
        g.addColorStop(0, '#10b981'); g.addColorStop(0.55, '#047857'); g.addColorStop(1, '#064e3b');
      }
      ctx.fillStyle = g;
      traceRoundedRect(ctx, -40, -41, 80, 80, 20); ctx.fill(); ctx.stroke();

      ctx.strokeStyle = isRed ? '#fde047' : '#a7f3d0';
      ctx.lineWidth = 2.6;
      traceRoundedRect(ctx, -31, -32, 62, 62, 13); ctx.stroke();

      ctx.fillStyle = isRed ? '#facc15' : '#6ee7b7';
      [[-24, -25], [24, -25], [-24, 23], [24, 23]].forEach(([sx, sy]) => {
        ctx.beginPath(); ctx.arc(sx, sy, 2.5, 0, Math.PI * 2); ctx.fill();
      });

      ctx.font = '800 36px "Coiny", "Baloo 2", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fffbeb';
      ctx.shadowColor = 'rgba(0,0,0,0.35)';
      ctx.shadowBlur = 4;
      ctx.fillText('?', 0, 1);
    } else {
      // Classic Round Carved Wood Upside-Down Back
      ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
      ctx.beginPath(); ctx.arc(1.5, 6, 43.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = isRed ? '#7f1d1d' : '#0f172a';
      ctx.strokeStyle = '#2c1406'; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.arc(0, 3.8, 43.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      const g = ctx.createRadialGradient(-12, -16, 4, 0, -1, 45);
      if (isRed) {
        g.addColorStop(0, '#ef4444'); g.addColorStop(0.62, '#b91c1c'); g.addColorStop(1, '#7f1d1d');
      } else {
        g.addColorStop(0, '#334155'); g.addColorStop(0.62, '#1e293b'); g.addColorStop(1, '#0f172a');
      }
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, -1, 43.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Engraved gold rings on upturned wooden disc
      const ringClr = isRed ? '#fde68a' : '#94a3b8';
      ctx.strokeStyle = ringClr;
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(0, -1, 35.5, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(0, -1, 31, 0, Math.PI * 2); ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.beginPath(); ctx.ellipse(-10, -21, 17, 8, -0.35, 0, Math.PI * 2); ctx.fill();

      ctx.font = '800 36px "Coiny", "Baloo 2", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = isRed ? '#fef3c7' : '#e2e8f0';
      ctx.shadowColor = 'rgba(0,0,0,0.35)';
      ctx.shadowBlur = 3;
      ctx.shadowOffsetY = 1.5;
      ctx.fillText('?', 0, 1);
    }

    ctx.restore();
  }

  function getSprite(skin, piece, crossed, targetPx) {
    const hidden = XiangqiEngine.isHidden(piece);
    const bucket = Math.max(48, Math.min(220, Math.ceil(targetPx / 8) * 8));
    const key = hidden
      ? `${skin}|${piece[0]}HIDDEN|${bucket}`
      : `${skin}|${piece}|${crossed ? 1 : 0}|${bucket}`;
    const existing = spriteCache.get(key);
    if (existing) return existing;

    if (spriteCache.size >= MAX_CACHE) spriteCache.clear();

    const canvas = document.createElement('canvas');
    canvas.width = bucket;
    canvas.height = bucket;
    const c = canvas.getContext('2d');

    if (hidden) {
      renderHiddenToken(c, bucket, skin, piece[0] === 'r');
    } else if (skin === 'octagon') {
      renderOctagonToken(c, bucket, piece, crossed);
    } else if (skin === 'seal') {
      renderSealToken(c, bucket, piece, crossed);
    } else {
      renderClassicToken(c, bucket, piece, crossed);
    }

    spriteCache.set(key, canvas);
    return canvas;
  }

  function drawPiece(ctx, skin, piece, cx, cy, radius, crossed = false, alpha = 1, scale = 1, scaleX = 1) {
    const drawSize = radius * 2.18 * scale;
    const sprite = getSprite(skin, piece, crossed, drawSize * Math.min(window.devicePixelRatio || 1, 2));
    ctx.save();
    if (alpha < 1) ctx.globalAlpha = alpha;
    if (scaleX !== 1) {
      ctx.translate(cx, cy);
      ctx.scale(scaleX, 1);
      ctx.drawImage(sprite, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
    } else {
      ctx.drawImage(sprite, cx - drawSize * 0.5, cy - drawSize * 0.5, drawSize, drawSize);
    }
    ctx.restore();
  }

  function getDataURL(skin, piece, px = 72) {
    return getSprite(skin, piece, false, px).toDataURL();
  }

  return { drawPiece, getDataURL, clearCache };
})();
