'use strict';

/* =========================================================================
   TIỆM BÁNH & TRÀ SỮA XÓM TRỌ — POLISHED 2000s CARTOON 2D CANVAS RENDERER
   Strictly NO ctx.strokeText(). Uses soft drop shadows & crisp ink outlines.
   ========================================================================= */

const INK = '#1b2234';
const FONT_FAT = "'Coiny', 'Baloo 2', sans-serif";
const FONT_BODY = "'Baloo 2', 'Trebuchet MS', sans-serif";

/* ---- VECTOR UTILITY HELPERS ---- */
function roundRectPath(x, y, w, h, r) {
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

function drawSoftText(text, x, y, font, fill, align, shadowAlpha) {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fill;
  if (shadowAlpha !== 0) {
    ctx.shadowColor = 'rgba(10, 20, 42, ' + (shadowAlpha || 0.45) + ')';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2.5;
  }
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawGlossyPanel(x, y, w, h, r, topCol, botCol, strokeW) {
  roundRectPath(x, y, w, h, r);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, topCol);
  g.addColorStop(1, botCol);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = strokeW || 3;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Top inner candy highlight
  ctx.save();
  roundRectPath(x + 4, y + 3, w - 8, Math.min(18, h * 0.25), Math.max(3, r - 4));
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.fill();
  ctx.restore();
}

function drawKeyCap(x, y, keyStr) {
  roundRectPath(x - 11, y - 10, 22, 20, 6);
  ctx.fillStyle = '#fffef5';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  drawSoftText(keyStr, x, y + 1, '800 11px ' + FONT_FAT, INK, 'center', 0);
}

function lerpColorHex(hexA, hexB, t) {
  const k = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
  const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
  const r = Math.round(ar + (br - ar) * k);
  const g = Math.round(ag + (bg - ag) * k);
  const bl = Math.round(ab + (bb - ab) * k);
  return 'rgb(' + r + ',' + g + ',' + bl + ')';
}

/* =========================================================================
   1. REUSABLE VECTOR ART: MILK TEA CUP & 5 BAKERY CAKES + TOPPINGS
   ========================================================================= */
function drawMilkTeaCup(cx, cy, scale, opts) {
  // opts: { flavor, toppings:[], fill(0..1), sealed, perfect, shakePhase, pouring }
  const tea = getTeaById(opts.flavor || 'brown_sugar');
  const fill = opts.fill !== undefined ? Math.max(0.05, Math.min(1, opts.fill)) : 0.9;
  const tops = opts.toppings || [];
  const sealed = !!opts.sealed;

  ctx.save();
  ctx.translate(cx, cy);
  if (opts.shakePhase) {
    ctx.rotate(Math.sin(opts.shakePhase) * 0.14);
  }
  ctx.scale(scale, scale);

  // Soft shadow beneath cup
  ctx.fillStyle = 'rgba(27, 34, 52, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 44, 28, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Fat striped boba straw (drawn behind front rim when sealed!)
  if (sealed) {
    ctx.save();
    ctx.translate(8, -42);
    ctx.rotate(0.18);
    roundRectPath(-5.5, -30, 11, 52, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#f43f5e';
    for (let sy = -28; sy < 24; sy += 11) {
      ctx.beginPath();
      ctx.moveTo(-7, sy);
      ctx.lineTo(7, sy - 4);
      ctx.lineTo(7, sy + 2);
      ctx.lineTo(-7, sy + 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    roundRectPath(-5.5, -30, 11, 52, 4);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();
  }

  // Cup outer glass trapezoid path
  function cupPath() {
    ctx.beginPath();
    ctx.moveTo(-28, -36);
    ctx.lineTo(28, -36);
    ctx.lineTo(20, 40);
    ctx.quadraticCurveTo(0, 45, -20, 40);
    ctx.closePath();
  }

  // Cup translucent back glass
  cupPath();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.fill();

  // Clip interior for liquid + toppings!
  ctx.save();
  cupPath();
  ctx.clip();

  const liqTopY = 38 - fill * 68;
  const wave = Math.sin(state.animTime * 8 + cx) * (opts.pouring ? 3.5 : 1.6);

  // Main tea gradient fill
  const lg = ctx.createLinearGradient(0, liqTopY, 0, 44);
  lg.addColorStop(0, tea.liquidTop);
  lg.addColorStop(1, tea.liquidBot);
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.moveTo(-32, liqTopY);
  ctx.quadraticCurveTo(-12, liqTopY - wave, 0, liqTopY);
  ctx.quadraticCurveTo(14, liqTopY + wave, 32, liqTopY);
  ctx.lineTo(32, 48);
  ctx.lineTo(-32, 48);
  ctx.closePath();
  ctx.fill();

  // Flavor signature inner details!
  if (tea.id === 'brown_sugar') {
    // Tiger-stripe brown sugar syrup swirls along cup wall
    ctx.strokeStyle = 'rgba(78, 38, 12, 0.55)';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, liqTopY + 12);
    ctx.quadraticCurveTo(-10, liqTopY + 24, -18, 32);
    ctx.moveTo(19, liqTopY + 10);
    ctx.quadraticCurveTo(7, liqTopY + 22, 16, 30);
    ctx.stroke();
  } else if (tea.id === 'strawberry') {
    // Cute berry flecks
    ctx.fillStyle = 'rgba(225, 29, 72, 0.42)';
    ctx.beginPath();
    ctx.arc(-11, liqTopY + 18, 3.5, 0, Math.PI * 2);
    ctx.arc(10, liqTopY + 26, 3, 0, Math.PI * 2);
    ctx.arc(2, liqTopY + 14, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (tea.id === 'matcha') {
    // Milk bottom layer + rich green matcha top layer
    ctx.fillStyle = 'rgba(255, 252, 238, 0.48)';
    ctx.fillRect(-30, 14, 60, 32);
  } else if (tea.id === 'peach') {
    // Floating citrus/peach half-moon slice
    ctx.fillStyle = '#fed7aa';
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-6, liqTopY + 22, 9, 0.2, Math.PI + 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Translucent ice cubes bobbing near top
  ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.lineWidth = 1.2;
  ctx.save();
  ctx.translate(-9, liqTopY + 10);
  ctx.rotate(-0.2);
  roundRectPath(-5, -5, 10, 10, 2.5);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.translate(10, liqTopY + 12);
  ctx.rotate(0.24);
  roundRectPath(-5, -5, 10, 10, 2.5);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // TOPPING 1: BOBA PEARLS (Bottom layer)
  if (tops.indexOf('boba') !== -1) {
    const pearls = [
      [-14, 36], [-6, 38], [3, 37], [12, 36],
      [-11, 29], [-2, 30], [8, 29], [14, 28], [-15, 24]
    ];
    for (let i = 0; i < pearls.length; i++) {
      const px = pearls[i][0];
      const py = pearls[i][1];
      ctx.fillStyle = '#231815';
      ctx.beginPath();
      ctx.arc(px, py, 4.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(px - 1.3, py - 1.3, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // TOPPING 2: PEACH JELLY CUBES (Mid-bottom translucent ruby-peach gems)
  if (tops.indexOf('peach_jelly') !== -1) {
    const cubes = [[-13, 16, -0.25], [2, 20, 0.2], [13, 14, -0.15], [-4, 9, 0.3]];
    for (let i = 0; i < cubes.length; i++) {
      ctx.save();
      ctx.translate(cubes[i][0], cubes[i][1]);
      ctx.rotate(cubes[i][2]);
      roundRectPath(-5.5, -4.5, 11, 9, 2.5);
      ctx.fillStyle = '#fb7185';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = '#9f1239';
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(-3.5, -2.8, 4, 2);
      ctx.restore();
    }
  }

  // TOPPING 3: EGG PUDDING (Silky golden custard slice)
  if (tops.indexOf('pudding') !== -1) {
    ctx.save();
    ctx.translate(0, 14);
    ctx.beginPath();
    ctx.moveTo(-16, 8);
    ctx.lineTo(-11, -7);
    ctx.quadraticCurveTo(0, -10, 11, -7);
    ctx.lineTo(16, 8);
    ctx.quadraticCurveTo(0, 12, -16, 8);
    ctx.closePath();
    ctx.fillStyle = '#fde047';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#b45309';
    ctx.stroke();
    // Caramel cap
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.ellipse(0, -7, 10, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // TOPPING 4: SALTED CHEESE FOAM (Snowy thick cream crown at top!)
  if (tops.indexOf('cheese') !== -1) {
    ctx.fillStyle = '#fffdf0';
    ctx.beginPath();
    ctx.moveTo(-30, liqTopY - 6);
    ctx.lineTo(30, liqTopY - 6);
    ctx.lineTo(30, liqTopY + 12);
    ctx.quadraticCurveTo(18, liqTopY + 19, 8, liqTopY + 10);
    ctx.quadraticCurveTo(-2, liqTopY + 18, -12, liqTopY + 10);
    ctx.quadraticCurveTo(-22, liqTopY + 17, -30, liqTopY + 11);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Tiny cocoa/cheese dust dots
    ctx.fillStyle = '#d97706';
    ctx.fillRect(-10, liqTopY + 1, 2.5, 2.5);
    ctx.fillRect(4, liqTopY + 3, 2.5, 2.5);
    ctx.fillRect(14, liqTopY, 2.2, 2.2);
  }

  // Glossy left glass specular streak
  ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.beginPath();
  ctx.moveTo(-22, -30);
  ctx.lineTo(-15, -30);
  ctx.lineTo(-10, 32);
  ctx.lineTo(-16, 32);
  ctx.closePath();
  ctx.fill();

  ctx.restore(); // end interior clip

  // Crisp cup outline
  cupPath();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Cute cup sleeve emblem (smiling boba mascot dot)
  if (scale >= 0.72) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(0, 6, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-3, 5, 1.3, 0, Math.PI * 2);
    ctx.arc(3, 5, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 7, 2.5, 0.15, Math.PI - 0.15);
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // Cup Rim / Heat-Sealed Dome Lid
  if (sealed) {
    // Glossy Dome Lid
    ctx.beginPath();
    ctx.arc(0, -35, 27, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    // Lid specular crescent
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -35, 20, Math.PI * 1.15, Math.PI * 1.45);
    ctx.stroke();
  }

  // Top Rim band
  roundRectPath(-31, -40, 62, 8, 4);
  ctx.fillStyle = sealed ? '#fef08a' : '#f8fafc';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Perfect Golden Star Badge
  if (opts.perfect) {
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-24, -36, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawSoftText('★', -24, -35.5, '800 13px ' + FONT_FAT, '#b45309', 'center', 0);
  }

  ctx.restore();
}

function drawCakeVector(cx, cy, scale, opts) {
  // opts: { cakeId, toppings:[], bakeProg(0..1, default 1), burnt, perfect, onPlate }
  const cake = getCakeById(opts.cakeId || 'cupcake');
  const bakeT = opts.bakeProg !== undefined ? Math.max(0, Math.min(1, opts.bakeProg)) : 1;
  const burnt = !!opts.burnt;
  const tops = opts.toppings || [];

  const bodyCol = burnt ? '#292524' : lerpColorHex(cake.rawColor, cake.bakedColor, bakeT);
  const crustCol = burnt ? '#171717' : lerpColorHex('#fde68a', cake.crustColor, bakeT);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Ceramic plate underneath when onPlate
  if (opts.onPlate) {
    ctx.fillStyle = 'rgba(27, 34, 52, 0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 26, 44, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 20, 44, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 20, 32, 9.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Puff-up scale while baking
  const rise = 0.8 + 0.2 * bakeT;
  ctx.save();
  ctx.scale(rise, rise);

  if (cake.id === 'cupcake') {
    // Pleated paper cup
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.lineTo(22, 0);
    ctx.lineTo(16, 22);
    ctx.quadraticCurveTo(0, 26, -16, 22);
    ctx.closePath();
    ctx.fillStyle = burnt ? '#44403c' : cake.linerColor;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    // Pleat lines
    ctx.strokeStyle = 'rgba(27, 34, 52, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-9, 2); ctx.lineTo(-7, 22);
    ctx.moveTo(0, 2); ctx.lineTo(0, 23);
    ctx.moveTo(9, 2); ctx.lineTo(7, 22);
    ctx.stroke();
    // Fluffy sponge muffin dome
    ctx.beginPath();
    ctx.arc(0, -1, 24, Math.PI, 0);
    ctx.quadraticCurveTo(26, 7, 16, 6);
    ctx.quadraticCurveTo(0, 10, -16, 6);
    ctx.quadraticCurveTo(-26, 7, -24, -1);
    ctx.closePath();
    ctx.fillStyle = bodyCol;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
  } else if (cake.id === 'donut') {
    // Plump fried ring donut
    ctx.beginPath();
    ctx.ellipse(0, 4, 30, 22, 0, 0, Math.PI * 2);
    ctx.fillStyle = bodyCol;
    ctx.fill();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = INK;
    ctx.stroke();
    // Lower golden shade
    ctx.beginPath();
    ctx.arc(0, 4, 24, 0.2, Math.PI - 0.2);
    ctx.strokeStyle = crustCol;
    ctx.lineWidth = 4;
    ctx.stroke();
    // Center hole
    ctx.beginPath();
    ctx.ellipse(0, 3, 10, 6.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = opts.onPlate ? '#ffffff' : '#fef3c7';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = INK;
    ctx.stroke();
  } else if (cake.id === 'croissant') {
    // Crescent flaky butter croissant
    ctx.beginPath();
    ctx.moveTo(-30, 14);
    ctx.quadraticCurveTo(-24, -18, 0, -20);
    ctx.quadraticCurveTo(24, -18, 30, 14);
    ctx.quadraticCurveTo(18, 22, 12, 12);
    ctx.quadraticCurveTo(0, 4, -12, 12);
    ctx.quadraticCurveTo(-18, 22, -30, 14);
    ctx.closePath();
    ctx.fillStyle = bodyCol;
    ctx.fill();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = INK;
    ctx.stroke();
    // Flaky croissant ridges
    ctx.strokeStyle = crustCol;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-14, -13); ctx.quadraticCurveTo(-8, 0, -14, 12);
    ctx.moveTo(14, -13); ctx.quadraticCurveTo(8, 0, 14, 12);
    ctx.moveTo(-4, -18); ctx.quadraticCurveTo(0, -4, -3, 6);
    ctx.stroke();
  } else if (cake.id === 'bong_lan') {
    // Classic round Vietnamese tall sponge cake!
    ctx.beginPath();
    ctx.moveTo(-27, -6);
    ctx.lineTo(-27, 15);
    ctx.quadraticCurveTo(0, 25, 27, 15);
    ctx.lineTo(27, -6);
    ctx.closePath();
    ctx.fillStyle = crustCol;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = INK;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, -6, 27, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = bodyCol;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
  } else if (cake.id === 'egg_tart') {
    // Fluted golden puff crust + glossy custard center with caramel dots!
    ctx.beginPath();
    ctx.moveTo(-28, -2);
    ctx.lineTo(-21, 18);
    ctx.quadraticCurveTo(0, 24, 21, 18);
    ctx.lineTo(28, -2);
    ctx.closePath();
    ctx.fillStyle = crustCol;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    // Scalloped pastry rim
    ctx.beginPath();
    ctx.ellipse(0, -2, 28, 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = burnt ? '#44403c' : '#fde68a';
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    // Custard center
    ctx.beginPath();
    ctx.ellipse(0, -2, 21, 8.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = burnt ? '#1c1917' : lerpColorHex('#fef9c3', '#facc15', bakeT);
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#b45309';
    ctx.stroke();
    // Caramelized blister spots when baked!
    if (bakeT > 0.7 && !burnt) {
      ctx.fillStyle = '#9a3412';
      ctx.beginPath();
      ctx.ellipse(-7, -3, 4, 2.2, -0.2, 0, Math.PI * 2);
      ctx.ellipse(8, -1, 3.2, 1.8, 0.3, 0, Math.PI * 2);
      ctx.ellipse(0, -5, 2.6, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Comical dizzy burnt eyes when burnt!
  if (burnt) {
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-10, -4); ctx.lineTo(-4, 2); ctx.moveTo(-4, -4); ctx.lineTo(-10, 2);
    ctx.moveTo(4, -4); ctx.lineTo(10, 2); ctx.moveTo(10, -4); ctx.lineTo(4, 2);
    ctx.stroke();
  }

  /* ---- CAKE TOPPINGS LAYER ---- */
  if (!burnt) {
    // 1. Molten Cheese Sauce (rich golden glaze)
    if (tops.indexOf('cheese_sauce') !== -1) {
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-22, -6);
      ctx.quadraticCurveTo(0, -20, 22, -6);
      ctx.quadraticCurveTo(22, 6, 14, 1);
      ctx.quadraticCurveTo(7, 10, 0, 2);
      ctx.quadraticCurveTo(-8, 10, -14, 1);
      ctx.quadraticCurveTo(-22, 5, -22, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glossy highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.beginPath();
      ctx.ellipse(-7, -10, 6, 2.4, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Chocolate Glaze + Rainbow Sprinkles
    if (tops.indexOf('choco') !== -1) {
      ctx.fillStyle = '#5c2d16';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-21, -8);
      ctx.quadraticCurveTo(0, -22, 21, -8);
      ctx.quadraticCurveTo(18, 2, 10, -3);
      ctx.quadraticCurveTo(3, 5, -3, -3);
      ctx.quadraticCurveTo(-12, 4, -21, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Colorful sprinkles!
      const spr = [
        [-11, -11, '#fde047', 0.4], [-2, -14, '#f472b6', -0.5],
        [8, -11, '#38bdf8', 0.3], [14, -7, '#4ade80', -0.3], [-6, -7, '#ffffff', 0.2]
      ];
      for (let i = 0; i < spr.length; i++) {
        ctx.save();
        ctx.translate(spr[i][0], spr[i][1]);
        ctx.rotate(spr[i][3]);
        ctx.fillStyle = spr[i][2];
        roundRectPath(-3.2, -1.3, 6.4, 2.6, 1.2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 3. Pink Strawberry Cream Swirl + Plump Fresh Strawberry!
    if (tops.indexOf('strawberry_cream') !== -1) {
      ctx.fillStyle = '#f9a8d4';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      // Swirl base + top puff
      ctx.beginPath();
      ctx.ellipse(0, -10, 17, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -17, 11, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Fresh red strawberry on crown
      ctx.beginPath();
      ctx.moveTo(0, -31);
      ctx.quadraticCurveTo(8, -28, 6, -21);
      ctx.quadraticCurveTo(0, -16, -6, -21);
      ctx.quadraticCurveTo(-8, -28, 0, -31);
      ctx.closePath();
      ctx.fillStyle = '#ef4444';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
      // Green berry crown
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.ellipse(0, -30, 5, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Salted Egg Yolk + Golden Chà Bông (Pork Floss) + Scallions!
    if (tops.indexOf('salted_egg') !== -1) {
      // Fluffy golden chà bông nest
      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, -10, 18, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Floss texture wisps
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-12, -10); ctx.lineTo(-6, -13);
      ctx.moveTo(4, -12); ctx.lineTo(11, -8);
      ctx.moveTo(-4, -7); ctx.lineTo(3, -8);
      ctx.stroke();
      // Glistening Orange-Gold Salted Egg Yolk!
      ctx.fillStyle = '#f97316';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.arc(0, -15, 8.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(-2.6, -17.4, 2.5, 0, Math.PI * 2);
      ctx.fill();
      // Tiny green scallion specks
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(-13, -10, 3.5, 2.4);
      ctx.fillRect(10, -11, 3.5, 2.4);
    }
  }

  ctx.restore(); // end rise scale

  // Perfect Golden Star badge
  if (opts.perfect && !burnt) {
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-26, -18, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawSoftText('★', -26, -17.5, '800 13px ' + FONT_FAT, '#b45309', 'center', 0);
  }

  ctx.restore();
}

/* =========================================================================
   2. BACKDROP: VIETNAMESE NEIGHBORHOOD WINDOW, AWNING & COUNTER
   ========================================================================= */
function drawBackdrop() {
  // Street sky behind panoramic shop window
  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  if (state.feverActive) {
    sky.addColorStop(0, '#ec4899');
    sky.addColorStop(0.55, '#fb923c');
    sky.addColorStop(1, '#fef08a');
  } else {
    sky.addColorStop(0, '#38bdf8');
    sky.addColorStop(0.62, '#bae6fd');
    sky.addColorStop(1, '#fff3c4');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, 256);

  // Rotating celebratory sunbeams during FEVER MODE!
  if (state.feverActive) {
    ctx.save();
    ctx.translate(600, 140);
    ctx.rotate(state.animTime * 0.65);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-42, -520);
      ctx.lineTo(42, -520);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Drifting fluffy cartoon clouds
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  for (let i = 0; i < state.clouds.length; i++) {
    const cl = state.clouds[i];
    ctx.beginPath();
    ctx.arc(cl.x, cl.y, cl.r * 0.78, 0, Math.PI * 2);
    ctx.arc(cl.x + cl.r * 0.72, cl.y - cl.r * 0.25, cl.r, 0, Math.PI * 2);
    ctx.arc(cl.x + cl.r * 1.48, cl.y, cl.r * 0.74, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cozy Vietnamese Xóm Trọ Tube Houses outside window
  const houses = [
    { x: 18,  w: 84,  h: 118, c: '#fcd34d', r: '#ef4444' },
    { x: 108, w: 68,  h: 96,  c: '#93c5fd', r: '#2563eb' },
    { x: 255, w: 78,  h: 110, c: '#fbcfe8', r: '#db2777' },
    { x: 342, w: 64,  h: 88,  c: '#bbf7d0', r: '#16a34a' },
    { x: 690, w: 82,  h: 114, c: '#fed7aa', r: '#ea580c' },
    { x: 780, w: 72,  h: 92,  c: '#e9d5ff', r: '#9333ea' },
    { x: 1020, w: 84, h: 120, c: '#fde68a', r: '#dc2626' },
    { x: 1110, w: 76, h: 98,  c: '#bae6fd', r: '#0284c7' }
  ];
  for (let i = 0; i < houses.length; i++) {
    const h = houses[i];
    const topY = 236 - h.h;
    ctx.fillStyle = h.c;
    ctx.fillRect(h.x, topY, h.w, h.h);
    ctx.fillStyle = h.r;
    ctx.beginPath();
    ctx.moveTo(h.x - 5, topY);
    ctx.lineTo(h.x + h.w * 0.5, topY - 18);
    ctx.lineTo(h.x + h.w + 5, topY);
    ctx.closePath();
    ctx.fill();
    // Tiny sunny windows
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fillRect(h.x + 14, topY + 18, 16, 20);
    ctx.fillRect(h.x + h.w - 30, topY + 18, 16, 20);
  }

  // Green neighborhood hedge & sidewalk sill
  ctx.fillStyle = '#4ade80';
  ctx.fillRect(0, 224, VIEW_W, 34);
  ctx.strokeStyle = '#15803d';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 224);
  ctx.lineTo(VIEW_W, 224);
  ctx.stroke();

  // Shop interior wooden frame pillars
  ctx.fillStyle = '#9a5b32';
  ctx.fillRect(0, 0, 14, 260);
  ctx.fillRect(VIEW_W - 14, 0, 14, 260);

  // Hanging Fairy Lights bunting under awning
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let gx = 14; gx < VIEW_W - 14; gx += 196) {
    ctx.moveTo(gx, 36);
    ctx.quadraticCurveTo(gx + 98, 62, gx + 196, 36);
  }
  ctx.stroke();

  const bulbCols = ['#fef08a', '#f472b6', '#38bdf8', '#4ade80'];
  for (let bx = 48; bx < VIEW_W - 40; bx += 49) {
    const seg = ((bx - 14) % 196) / 196;
    const by = 36 + Math.sin(seg * Math.PI) * 14;
    const pulse = 0.72 + 0.28 * Math.sin(state.animTime * 4 + bx * 0.08);
    ctx.fillStyle = bulbCols[Math.floor(bx / 49) % bulbCols.length];
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.arc(bx, by + 3, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Striped Red & Cream Scalloped Café Awning across top
  const stripeW = 48;
  const count = Math.ceil(VIEW_W / stripeW);
  for (let i = 0; i < count; i++) {
    const sx = i * stripeW;
    const isRed = i % 2 === 0;
    ctx.fillStyle = isRed ? '#ef4444' : '#fffbeb';
    ctx.fillRect(sx, 0, stripeW, 24);
    ctx.beginPath();
    ctx.arc(sx + stripeW * 0.5, 24, stripeW * 0.5, 0, Math.PI);
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, 24);
    ctx.arc(sx + stripeW * 0.5, 24, stripeW * 0.5, Math.PI, 0, true);
    ctx.stroke();
  }

  // Cute Center Café Wooden Signboard
  roundRectPath(452, 6, 296, 32, 14);
  ctx.fillStyle = state.feverActive ? '#be185d' : '#7c2d12';
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = '#fde047';
  ctx.stroke();
  drawSoftText(
    state.feverActive ? '🔥 GIỜ VÀNG SIÊU SALE x2! 🔥' : '🧋 TIỆM BÁNH & TRÀ SỮA XÓM TRỌ 🧁',
    600, 23, '800 13.5px ' + FONT_FAT, '#fef08a', 'center', 0.45
  );
}

function drawServingCounter() {
  const cy = LAYOUT.counterY;
  const ch = LAYOUT.counterH;

  // Glossy honey-oak serving counter
  const cg = ctx.createLinearGradient(0, cy, 0, cy + ch);
  cg.addColorStop(0, '#fcd34d');
  cg.addColorStop(0.28, '#f59e0b');
  cg.addColorStop(0.88, '#b45309');
  cg.addColorStop(1, '#78350f');
  ctx.fillStyle = cg;
  ctx.fillRect(0, cy, VIEW_W, ch);

  // Top gloss sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fillRect(0, cy + 3, VIEW_W, 6);

  // Dark borders
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(0, cy); ctx.lineTo(VIEW_W, cy);
  ctx.moveTo(0, cy + ch); ctx.lineTo(VIEW_W, cy + ch);
  ctx.stroke();

  // Warm kitchen tile backsplash behind workbench
  const bg = ctx.createLinearGradient(0, LAYOUT.workbenchY, 0, VIEW_H);
  bg.addColorStop(0, '#fffbeb');
  bg.addColorStop(1, '#fed7aa');
  ctx.fillStyle = bg;
  ctx.fillRect(0, LAYOUT.workbenchY, VIEW_W, VIEW_H - LAYOUT.workbenchY);

  // Subtle tile grid lines
  ctx.strokeStyle = 'rgba(180, 83, 9, 0.1)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let gx = 0; gx <= VIEW_W; gx += 48) {
    ctx.moveTo(gx, LAYOUT.workbenchY);
    ctx.lineTo(gx, VIEW_H);
  }
  for (let gy = LAYOUT.workbenchY; gy <= VIEW_H; gy += 48) {
    ctx.moveTo(0, gy);
    ctx.lineTo(VIEW_W, gy);
  }
  ctx.stroke();

  // Coaster Drop Zones in front of active customers while dragging!
  if (state.drag.active && state.drag.moved) {
    for (let i = 0; i < state.seats.length; i++) {
      const c = state.seats[i];
      if (!c || (c.status !== 'waiting' && c.status !== 'entering')) continue;
      let matches = false;
      if (state.drag.kind === 'drink') {
        const d = state.drinks[state.drag.idx];
        for (let k = 0; k < c.items.length; k++) if (drinkMatchesOrderItem(d, c.items[k])) matches = true;
      } else if (state.drag.kind === 'plate') {
        const p = state.plates[state.drag.idx];
        for (let k = 0; k < c.items.length; k++) if (plateMatchesOrderItem(p, c.items[k])) matches = true;
      }
      const seatL = LAYOUT.seats[i];
      if (matches) {
        const pulse = 0.65 + 0.35 * Math.sin(state.animTime * 10);
        ctx.save();
        ctx.fillStyle = 'rgba(74, 222, 128, ' + (0.28 * pulse) + ')';
        ctx.strokeStyle = '#16a34a';
        ctx.lineWidth = 3.5;
        ctx.setLineDash([8, 5]);
        roundRectPath(seatL.dropRect.x, seatL.dropRect.y, seatL.dropRect.w, seatL.dropRect.h, 18);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  }
}

/* =========================================================================
   3. EXPRESSIVE CUSTOMERS & ILLUSTRATED SPEECH BUBBLES
   ========================================================================= */
function drawCustomers() {
  for (let i = 0; i < state.seats.length; i++) {
    const c = state.seats[i];
    if (!c) continue;
    drawSingleCustomer(c, LAYOUT.seats[i]);
  }
}

function drawSingleCustomer(c, seatL) {
  let x = seatL.charX;
  let y = seatL.charY;
  let alpha = 1;
  let scale = 1;

  if (c.status === 'entering') {
    const ease = 1 - Math.pow(1 - c.animProg, 3);
    y = seatL.charY + (1 - ease) * 70 - Math.sin(c.animProg * Math.PI) * 26;
    alpha = Math.min(1, c.animProg * 1.8);
  } else if (c.status === 'happy') {
    const jump = Math.abs(Math.sin(c.animProg * Math.PI * 3)) * 22 * (1 - c.animProg * 0.4);
    y = seatL.charY - jump + (c.animProg > 0.65 ? (c.animProg - 0.65) * 180 : 0);
    alpha = c.animProg > 0.65 ? Math.max(0, 1 - (c.animProg - 0.65) / 0.35) : 1;
  } else if (c.status === 'angry') {
    x += Math.sin(c.animProg * 45) * 7;
    y += c.animProg * 95;
    alpha = Math.max(0, 1 - c.animProg);
  }

  const patRatio = c.patience / Math.max(1, c.maxPatience);
  const isImpatient = c.status === 'waiting' && patRatio < 0.28;
  const bob = Math.sin(c.bobPhase) * (isImpatient ? 4.5 : 2.5);
  const wrongShake = (c.reactTimer > 0 && c.reactMood === 'wrong') ? Math.sin(state.animTime * 42) * 7 : 0;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x + wrongShake, y + bob);
  ctx.scale(scale, scale);

  // Red impatient aura behind character
  if (isImpatient) {
    const pulse = 0.25 + 0.18 * Math.sin(state.animTime * 12);
    ctx.fillStyle = 'rgba(239, 68, 68, ' + pulse + ')';
    ctx.beginPath();
    ctx.arc(0, -64, 54, 0, Math.PI * 2);
    ctx.fill();
  }

  const p = c.persona;
  const blinking = c.blinkDur > 0 && c.status === 'waiting';

  // ---- TORSO & ARMS ----
  roundRectPath(-30, -50, 60, 54, 18);
  ctx.fillStyle = p.shirt;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Shirt chest stripe / detail
  ctx.fillStyle = p.stripe;
  ctx.fillRect(-28, -28, 56, 10);
  if (p.isCritic) {
    // 5★ Golden Critic Badge!
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(14, -36, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawSoftText('5★', 14, -35.5, '800 8.5px ' + FONT_FAT, '#b91c1c', 'center', 0);
  }

  // Waving hand when happy or eager
  const waveAng = c.status === 'happy'
    ? Math.sin(state.animTime * 22) * 0.55 - 0.8
    : (isImpatient ? Math.sin(state.animTime * 16) * 0.2 : Math.sin(c.bobPhase) * 0.1);
  ctx.save();
  ctx.translate(-30, -34);
  ctx.rotate(waveAng);
  roundRectPath(-9, -6, 16, 26, 7);
  ctx.fillStyle = p.id === 'ga_kinh_ram' ? '#fef08a' : p.shirt;
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.restore();

  // ---- HEAD & PERSONA FEATURES ----
  if (p.id === 'ga_kinh_ram') {
    // Cool Rooster with Sunglasses!
    // Red comb
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-8, -108, 8, 0, Math.PI * 2);
    ctx.arc(2, -112, 9, 0, Math.PI * 2);
    ctx.arc(11, -106, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rooster head
    ctx.beginPath();
    ctx.ellipse(0, -76, 30, 31, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fef08a';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Sleek reflective sunglasses
    roundRectPath(-24, -89, 22, 14, 4);
    roundRectPath(2, -89, 22, 14, 4);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.fillRect(-3, -84, 6, 4);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-19, -86, 8, 4);
    ctx.fillRect(7, -86, 8, 4);

    // Orange beak
    ctx.beginPath();
    ctx.moveTo(-10, -70);
    ctx.lineTo(10, -70);
    ctx.lineTo(0, -56);
    ctx.closePath();
    ctx.fillStyle = '#f97316';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = INK;
    ctx.stroke();
  } else {
    // Humanoid Xóm Trọ Characters (Tý, Bé Bông, Bà Tư, Shipper, Reviewer)
    const skin = p.id === 'be_bong' ? '#ffe4c9' : '#ffdbac';

    // Hair buns behind head for Bé Bông / Bà Tư
    if (p.id === 'be_bong') {
      ctx.fillStyle = '#1e1b4b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(-28, -96, 12, 0, Math.PI * 2);
      ctx.arc(28, -96, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(-22, -91, 4.5, 0, Math.PI * 2);
      ctx.arc(22, -91, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.id === 'ba_tu') {
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, -108, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Hairpin
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-16, -110); ctx.lineTo(16, -106);
      ctx.stroke();
    }

    // Head circle
    ctx.beginPath();
    ctx.arc(0, -76, 28, 0, Math.PI * 2);
    ctx.fillStyle = skin;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Rosy cheeks
    ctx.fillStyle = 'rgba(244, 114, 182, 0.42)';
    ctx.beginPath();
    ctx.ellipse(-15, -69, 6, 3.5, 0, 0, Math.PI * 2);
    ctx.ellipse(15, -69, 6, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hair / Hat per persona
    if (p.id === 'ty') {
      // Iconic spiky hair!
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-27, -82);
      ctx.lineTo(-32, -103);
      ctx.lineTo(-14, -96);
      ctx.lineTo(-4, -118);
      ctx.lineTo(8, -99);
      ctx.lineTo(24, -108);
      ctx.lineTo(27, -82);
      ctx.quadraticCurveTo(0, -93, -27, -82);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.id === 'be_bong') {
      ctx.fillStyle = '#1e1b4b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -80, 27, Math.PI * 1.05, Math.PI * 1.95);
      ctx.quadraticCurveTo(8, -90, 0, -84);
      ctx.quadraticCurveTo(-8, -90, -26, -84);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.id === 'ba_tu') {
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -80, 27, Math.PI * 1.05, Math.PI * 1.95);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.id === 'shipper') {
      // Iconic Green Delivery Helmet!
      ctx.fillStyle = '#16a34a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, -82, 31, Math.PI, 0);
      ctx.lineTo(35, -80);
      ctx.lineTo(-31, -80);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Yellow stripe + visor sheen
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-16, -108, 32, 6);
      roundRectPath(-18, -89, 36, 9, 4);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
    } else if (p.id === 'reviewer') {
      // Stylish Red French Beret + dark curls!
      ctx.fillStyle = '#be123c';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(-2, -102, 32, 13, -0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-4, -114); ctx.lineTo(-8, -120);
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // ---- EYES & EXPRESSIONS ----
    if (c.status === 'happy' || (c.reactTimer > 0 && (c.reactMood === 'smile' || c.reactMood === 'candy'))) {
      // Joyful curved happy eyes (^ ^)
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-10, -76, 6, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(10, -76, 6, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (blinking) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-15, -76); ctx.lineTo(-5, -76);
      ctx.moveTo(5, -76); ctx.lineTo(15, -76);
      ctx.stroke();
    } else {
      // Big expressive cartoon eyes
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(-10, -76, 6, 7.2, 0, 0, Math.PI * 2);
      ctx.ellipse(10, -76, 6, 7.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(-8.5, -75.5, 3, 0, Math.PI * 2);
      ctx.arc(11.5, -75.5, 3, 0, Math.PI * 2);
      ctx.fill();

      // Angry brows if impatient
      if (isImpatient || c.status === 'angry') {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-17, -87); ctx.lineTo(-4, -82);
        ctx.moveTo(17, -87); ctx.lineTo(4, -82);
        ctx.stroke();
      }
    }

    // Round glasses for Bà Tư
    if (p.id === 'ba_tu') {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(-10, -76, 9, 0, Math.PI * 2);
      ctx.arc(10, -76, 9, 0, Math.PI * 2);
      ctx.moveTo(-1, -76); ctx.lineTo(1, -76);
      ctx.stroke();
    }

    // Mouth
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    if (c.status === 'happy' || (c.reactTimer > 0 && c.reactMood === 'candy')) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, -64, 8, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (isImpatient || c.status === 'angry') {
      ctx.beginPath();
      ctx.arc(0, -58, 7, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      // Comic anger vein pop!
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(18, -94); ctx.lineTo(22, -90); ctx.lineTo(26, -94);
      ctx.moveTo(18, -86); ctx.lineTo(22, -90); ctx.lineTo(26, -86);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, -64, 6.5, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }

    // Cute Critic Mustache
    if (p.id === 'reviewer') {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(-5, -65, 6.5, 2.8, -0.25, 0, Math.PI * 2);
      ctx.ellipse(5, -65, 6.5, 2.8, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();

  // Draw Order Speech Bubble when waiting or entering!
  if (c.status === 'waiting' || c.status === 'entering') {
    drawOrderBubble(c, seatL, alpha);
  }
}

function drawCustomerNameBadges() {
  for (let i = 0; i < state.seats.length; i++) {
    const c = state.seats[i];
    if (!c) continue;
    const seatL = LAYOUT.seats[i];
    let alpha = 1;
    if (c.status === 'entering') alpha = Math.min(1, c.animProg * 1.8);
    else if (c.status === 'happy') alpha = c.animProg > 0.65 ? Math.max(0, 1 - (c.animProg - 0.65) / 0.35) : 1;
    else if (c.status === 'angry') alpha = Math.max(0, 1 - c.animProg);

    const p = c.persona;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(seatL.charX, LAYOUT.counterY + 18);
    roundRectPath(-50, -11, 100, 22, 10);
    ctx.fillStyle = p.isCritic ? '#be123c' : (p.isVip ? '#0f172a' : '#fffef2');
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = p.isCritic ? '#fde047' : INK;
    ctx.stroke();
    drawSoftText(p.name, 0, 0.5, '800 10.5px ' + FONT_FAT, p.isCritic || p.isVip ? '#fde047' : INK, 'center', 0);
    ctx.restore();
  }
}

function drawOrderBubble(c, seatL, alpha) {
  const isCombo = c.items.length > 1;
  const bw = isCombo ? 174 : 118;
  const bh = 132;
  const bx = seatL.bubbleX - bw * 0.5 + (isCombo ? 14 : -10);
  const by = seatL.bubbleY - bh * 0.5 - 6;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Speech bubble drop shadow
  roundRectPath(bx + 3, by + 5, bw, bh, 18);
  ctx.fillStyle = 'rgba(27, 34, 52, 0.22)';
  ctx.fill();

  // Speech bubble body
  roundRectPath(bx, by, bw, bh, 18);
  ctx.fillStyle = c.persona.isCritic ? '#fffbeb' : '#ffffff';
  ctx.fill();
  ctx.lineWidth = c.persona.isCritic ? 3.4 : 2.8;
  ctx.strokeStyle = c.persona.isCritic ? '#d97706' : INK;
  ctx.stroke();

  // Tail pointing left toward customer head
  ctx.beginPath();
  ctx.moveTo(bx + 1, by + 48);
  ctx.lineTo(bx - 13, by + 56);
  ctx.lineTo(bx + 1, by + 66);
  ctx.closePath();
  ctx.fillStyle = c.persona.isCritic ? '#fffbeb' : '#ffffff';
  ctx.fill();
  ctx.strokeStyle = c.persona.isCritic ? '#d97706' : INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(bx, by + 48);
  ctx.lineTo(bx - 13, by + 56);
  ctx.lineTo(bx, by + 66);
  ctx.stroke();

  // Render each ordered item inside the bubble
  const colW = bw / c.items.length;
  for (let i = 0; i < c.items.length; i++) {
    const it = c.items[i];
    const icx = bx + colW * (i + 0.5);
    const icy = by + 47;

    if (it.kind === 'drink') {
      drawMilkTeaCup(icx, icy + 2, 0.68, {
        flavor: it.flavor,
        toppings: it.toppings,
        fill: 0.92,
        sealed: true
      });
      const tea = getTeaById(it.flavor);
      drawSoftText(tea.shortName, icx, by + 89, '800 10.5px ' + FONT_FAT, tea.accent, 'center', 0);
      // Clear topping pills underneath!
      if (it.toppings.length > 0) {
        const names = [];
        for (let t = 0; t < it.toppings.length; t++) names.push(getTeaTopById(it.toppings[t]).shortName);
        drawSoftText(names.join('+'), icx, by + 103, '800 9.2px ' + FONT_BODY, '#475569', 'center', 0);
      } else {
        drawSoftText('Nguyên vị', icx, by + 103, '800 9.2px ' + FONT_BODY, '#64748b', 'center', 0);
      }
    } else {
      drawCakeVector(icx, icy + 8, 0.72, {
        cakeId: it.cakeId,
        toppings: it.toppings,
        bakeProg: 1,
        onPlate: true
      });
      const cake = getCakeById(it.cakeId);
      drawSoftText(cake.shortName, icx, by + 89, '800 10.5px ' + FONT_FAT, '#9a3412', 'center', 0);
      if (it.toppings.length > 0) {
        const names = [];
        for (let t = 0; t < it.toppings.length; t++) names.push(getCakeTopById(it.toppings[t]).shortName);
        drawSoftText(names.join('+'), icx, by + 103, '800 9.2px ' + FONT_BODY, '#475569', 'center', 0);
      } else {
        drawSoftText('Nướng vàng', icx, by + 103, '800 9.2px ' + FONT_BODY, '#64748b', 'center', 0);
      }
    }

    // Served green stamp checkmark
    if (it.served) {
      ctx.fillStyle = 'rgba(34, 197, 94, 0.92)';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(icx, icy + 4, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawSoftText('✓', icx, icy + 6, '800 26px ' + FONT_FAT, '#ffffff', 'center', 0.35);
    }

    // Divider line for combo
    if (isCombo && i === 0) {
      ctx.strokeStyle = 'rgba(27, 34, 52, 0.16)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(bx + colW, by + 10);
      ctx.lineTo(bx + colW, by + 108);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Patience Bar along bottom of bubble
  const barX = bx + 10;
  const barY = by + bh - 16;
  const barW = bw - 20;
  const barH = 9;
  const ratio = Math.max(0, Math.min(1, c.patience / Math.max(1, c.maxPatience)));

  roundRectPath(barX, barY, barW, barH, 5);
  ctx.fillStyle = '#e2e8f0';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = INK;
  ctx.stroke();

  if (ratio > 0) {
    const fillCol = state.feverActive ? '#ec4899' : (ratio > 0.55 ? '#22c55e' : (ratio > 0.28 ? '#facc15' : '#ef4444'));
    roundRectPath(barX + 1, barY + 1, Math.max(4, (barW - 2) * ratio), barH - 2, 4);
    ctx.fillStyle = fillCol;
    ctx.fill();
  }

  ctx.restore();
}

/* =========================================================================
   4. RIGHT COUNTER: MANEKI-NEKO BELL & LOLLIPOP CANDY JAR
   ========================================================================= */
function drawCounterProps() {
  // 1. Waving Maneki-Neko + Call Customer Bell!
  const b = LAYOUT.bellBtn;
  const bounce = Math.sin(state.manekiBounce * Math.PI) * 7 + Math.sin(state.registerBounce * Math.PI) * 5;
  let emptySeats = 0;
  for (let i = 0; i < state.seats.length; i++) if (!state.seats[i]) emptySeats++;

  ctx.save();
  ctx.translate(b.x + b.w * 0.5, b.y + b.h * 0.5 - bounce);

  drawGlossyPanel(-b.w * 0.5, -b.h * 0.5, b.w, b.h, 14,
    emptySeats > 0 && state.bellCooldown <= 0 ? '#fef08a' : '#fef9c3',
    emptySeats > 0 && state.bellCooldown <= 0 ? '#f59e0b' : '#fde68a', 2.6);

  // Cute Golden Maneki-Neko (Lucky Cat) waving paw!
  const pawWave = Math.sin(state.animTime * (state.feverActive ? 14 : 6)) * 0.35;
  ctx.save();
  ctx.translate(-22, 4);
  // Body & Head
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, 6, 15, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Ears
  ctx.beginPath();
  ctx.moveTo(-12, -7); ctx.lineTo(-15, -18); ctx.lineTo(-4, -12); ctx.closePath();
  ctx.moveTo(12, -7); ctx.lineTo(15, -18); ctx.lineTo(4, -12); ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Waving paw
  ctx.save();
  ctx.translate(12, -2);
  ctx.rotate(-0.5 + pawWave);
  roundRectPath(-4, -13, 8, 14, 4);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  // Eyes & Red Collar Bell
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-5, -3, 1.8, 0, Math.PI * 2);
  ctx.arc(5, -3, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-10, 6); ctx.lineTo(10, 6);
  ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(0, 8, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawSoftText('🔔 GỌI', 20, -8, '800 11.5px ' + FONT_FAT, '#7c2d12', 'center', 0);
  drawSoftText(emptySeats > 0 ? 'KHÁCH!' : 'ĐẦY BÀN', 20, 10, '800 10.5px ' + FONT_FAT, emptySeats > 0 ? '#b91c1c' : '#64748b', 'center', 0);
  ctx.restore();

  // 2. Candy Jar (Hũ Kẹo Dỗ Khách!)
  const cj = LAYOUT.candyBtn;
  let needCandy = false;
  for (let i = 0; i < state.seats.length; i++) {
    const c = state.seats[i];
    if (c && c.status === 'waiting' && c.patience / c.maxPatience < 0.42) needCandy = true;
  }
  const cPulse = (needCandy && state.candiesLeft > 0) ? (1 + 0.05 * Math.sin(state.animTime * 11)) : 1;

  ctx.save();
  ctx.translate(cj.x + cj.w * 0.5, cj.y + cj.h * 0.5);
  ctx.scale(cPulse, cPulse);

  drawGlossyPanel(-cj.w * 0.5, -cj.h * 0.5, cj.w, cj.h, 15,
    state.candiesLeft > 0 ? '#fbcfe8' : '#e2e8f0',
    state.candiesLeft > 0 ? '#ec4899' : '#cbd5e1', 2.6);

  // Cute Lollipop Vector inside Candy Button
  ctx.save();
  ctx.translate(-22, -2);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 4); ctx.lineTo(0, 26);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -4, 14, 0, Math.PI * 2);
  ctx.fillStyle = state.candiesLeft > 0 ? '#f43f5e' : '#94a3b8';
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // Swirl spiral
  ctx.strokeStyle = '#fff9c4';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, -4, 8, 0, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();

  drawSoftText('KẸO DỖ', 18, -14, '800 11.5px ' + FONT_FAT, '#ffffff', 'center', 0.45);
  drawSoftText('x' + state.candiesLeft, 18, 9, '800 20px ' + FONT_FAT, '#fef08a', 'center', 0.45);
  ctx.restore();
}

/* =========================================================================
   5. LEFT STATION: INTERACTIVE MILK TEA & BOBA BAR
   ========================================================================= */
function drawTeaStation() {
  const p = LAYOUT.teaPanel;
  // Station Frame
  roundRectPath(p.x, p.y, p.w, p.h, 18);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Header Banner
  drawGlossyPanel(p.x + 8, p.y + 6, p.w - 16, 26, 11, '#38bdf8', '#0284c7', 2.4);
  drawSoftText('🧋 QUẦY TRÀ SỮA • Rót Vạch Vàng → Topping → Lắc Nắp!', p.x + p.w * 0.5, p.y + 20, '800 12.5px ' + FONT_FAT, '#ffffff', 'center', 0.4);

  // ---- ROW 1: 4 TEA DISPENSER TAPS ----
  for (let i = 0; i < TEA_FLAVORS.length; i++) {
    const tea = TEA_FLAVORS[i];
    const r = LAYOUT.teaTaps[i];
    const unlocked = isUnlocked(tea.unlockDay);
    const press = state.tapAnims[i];

    ctx.save();
    ctx.translate(r.x + r.w * 0.5, r.y + r.h * 0.5 + press * 3);

    drawGlossyPanel(-r.w * 0.5, -r.h * 0.5, r.w, r.h, 14,
      unlocked ? '#ffffff' : '#e2e8f0',
      unlocked ? '#fef3c7' : '#cbd5e1', 2.5);

    if (unlocked) {
      // Transparent Glass Dispenser Tank filled with tea flavor!
      roundRectPath(-30, -34, 60, 46, 10);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.save();
      ctx.clip();
      const g = ctx.createLinearGradient(0, -24, 0, 14);
      g.addColorStop(0, tea.liquidTop);
      g.addColorStop(1, tea.liquidBot);
      ctx.fillStyle = g;
      const slosh = Math.sin(state.animTime * 4 + i) * 2.2;
      ctx.beginPath();
      ctx.moveTo(-34, -20 + slosh);
      ctx.quadraticCurveTo(0, -24 - slosh, 34, -20 + slosh);
      ctx.lineTo(34, 16);
      ctx.lineTo(-34, 16);
      ctx.closePath();
      ctx.fill();
      // Glass reflection
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(-25, -31, 8, 40);
      ctx.restore();

      roundRectPath(-30, -34, 60, 46, 10);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // Chrome dispenser lid & tap spigot
      roundRectPath(-34, -39, 68, 8, 4);
      ctx.fillStyle = '#94a3b8';
      ctx.fill();
      ctx.stroke();

      roundRectPath(-6, 12, 12, 10, 3);
      ctx.fillStyle = '#475569';
      ctx.fill();
      ctx.stroke();

      drawSoftText(tea.shortName, 0, 36, '800 13px ' + FONT_FAT, tea.accent, 'center', 0);
      drawKeyCap(r.w * 0.5 - 14, -r.h * 0.5 + 14, tea.key);
    } else {
      drawSoftText('🔒', 0, -10, '800 24px ' + FONT_FAT, '#64748b', 'center', 0);
      drawSoftText('Ngày ' + tea.unlockDay, 0, 18, '800 12.5px ' + FONT_FAT, '#475569', 'center', 0);
      drawSoftText(tea.shortName, 0, 35, '800 11px ' + FONT_BODY, '#64748b', 'center', 0);
    }
    ctx.restore();
  }

  // ---- ROW 2: 2 INTERACTIVE DRINK COASTERS ----
  for (let i = 0; i < state.drinks.length; i++) {
    const d = state.drinks[i];
    const r = LAYOUT.drinkSlots[i];
    const isSel = state.selectedDrinkIdx === i && d.status !== 'empty';
    const isDraggingThis = state.drag.active && state.drag.moved && state.drag.kind === 'drink' && state.drag.idx === i;
    const readyMatch = d.status === 'ready' && findBestCustomerForDrink(d, false);
    const openMatch = d.status === 'open' && findBestCustomerForDrink(d, true);

    // Coaster mat background
    drawGlossyPanel(r.x, r.y, r.w, r.h, 15,
      isSel ? '#fef9c3' : '#f8fafc',
      isSel ? '#fde68a' : '#e2e8f0',
      isSel ? 3.2 : 2.4);

    if (readyMatch) {
      roundRectPath(r.x + 2, r.y + 2, r.w - 4, r.h - 4, 13);
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 3.2;
      ctx.stroke();
    }

    // Wooden coaster ellipse
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(r.cx - 12, r.y + r.h - 24, 42, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (d.status === 'empty') {
      drawSoftText('Khay Ly #' + (i + 1), r.cx, r.cy - 8, '800 13px ' + FONT_FAT, '#94a3b8', 'center', 0);
      drawSoftText('Bấm vòi trà trên ↑', r.cx, r.cy + 12, '700 11px ' + FONT_BODY, '#94a3b8', 'center', 0);
      continue;
    }

    if (!isDraggingThis) {
      const pop = 1 + Math.sin(d.popAnim * Math.PI) * 0.14;
      const cupX = r.cx - 12;
      const cupY = r.cy + 6;

      // Animated pouring stream from above!
      if (d.status === 'pouring') {
        const tea = getTeaById(d.flavor);
        ctx.save();
        ctx.fillStyle = tea.liquidTop;
        ctx.fillRect(cupX - 5, r.y + 4, 10, 68);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.fillRect(cupX - 2, r.y + 4, 3, 68);
        ctx.restore();
      }

      drawMilkTeaCup(cupX, cupY, 0.96 * pop, {
        flavor: d.flavor,
        toppings: d.toppings,
        fill: d.fill,
        sealed: d.status === 'ready' || (d.status === 'sealing' && d.sealProg > 0.45),
        perfect: d.perfectPour,
        shakePhase: d.status === 'sealing' ? state.animTime * 42 : (d.wobble > 0 ? state.animTime * 28 : 0),
        pouring: d.status === 'pouring'
      });

      // Vertical Golden Sweet-Spot Gauge beside pouring cup!
      if (d.status === 'pouring') {
        const gx = r.x + r.w - 42;
        const gy = r.y + 18;
        const gw = 22;
        const gh = 110;

        roundRectPath(gx, gy, gw, gh, 9);
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Glowing Golden Sweet Zone!
        const syTop = gy + gh * (1 - d.sweetMax);
        const syBot = gy + gh * (1 - d.sweetMin);
        const inZone = d.fill >= d.sweetMin && d.fill <= d.sweetMax;
        ctx.fillStyle = inZone ? '#76ff03' : '#facc15';
        ctx.fillRect(gx + 3, syTop, gw - 6, syBot - syTop);

        // Current fill bar
        const fillH = Math.max(3, gh * d.fill);
        ctx.fillStyle = inZone ? '#ffffff' : '#38bdf8';
        ctx.fillRect(gx + 6, gy + gh - fillH, gw - 12, fillH);

        // Indicator pointer
        const py = gy + gh - fillH;
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(gx - 2, py);
        ctx.lineTo(gx - 10, py - 5);
        ctx.lineTo(gx - 10, py + 5);
        ctx.closePath();
        ctx.fill();

        if (inZone) {
          roundRectPath(r.x + 8, r.y + 6, 128, 22, 9);
          ctx.fillStyle = '#16a34a';
          ctx.fill();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2;
          ctx.stroke();
          drawSoftText('★ BẤM NGAY!', r.x + 72, r.y + 17.5, '800 11.5px ' + FONT_FAT, '#fef08a', 'center', 0.3);
        }
      } else if (d.status === 'open') {
        // Right mini status badge
        const badgeText = openMatch ? '⚡ LẮC NẮP!' : '+ Topping';
        const badgeCol = openMatch ? '#0ea5e9' : '#f59e0b';
        roundRectPath(r.x + r.w - 78, r.y + 8, 72, 22, 9);
        ctx.fillStyle = badgeCol;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        drawSoftText(badgeText, r.x + r.w - 42, r.y + 19.5, '800 10px ' + FONT_FAT, '#ffffff', 'center', 0.3);
      } else if (d.status === 'ready') {
        const pillBg = readyMatch ? '#16a34a' : '#64748b';
        roundRectPath(r.x + r.w - 78, r.y + 8, 72, 23, 9);
        ctx.fillStyle = pillBg;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = readyMatch ? '#fde047' : INK;
        ctx.stroke();
        drawSoftText(readyMatch ? '✓ GIAO!' : 'Sẵn sàng', r.x + r.w - 42, r.y + 20, '800 11px ' + FONT_FAT, '#ffffff', 'center', 0.3);
      }
    }
  }

  // ---- INTERACTIVE CUP SEALER / SHAKER MACHINE BUTTON ----
  const sb = LAYOUT.sealBtn;
  let hasOpenCup = false;
  for (let i = 0; i < state.drinks.length; i++) {
    if (state.drinks[i].status === 'open' || state.drinks[i].status === 'pouring') hasOpenCup = true;
  }
  const pressY = Math.sin(state.sealPressAnim * Math.PI) * 6;

  ctx.save();
  ctx.translate(0, pressY);
  drawGlossyPanel(sb.x, sb.y, sb.w, sb.h, 15,
    hasOpenCup ? '#67e8f9' : '#e2e8f0',
    hasOpenCup ? '#0284c7' : '#94a3b8',
    hasOpenCup ? 3 : 2.4);
  if (hasOpenCup) {
    const glow = 0.55 + 0.45 * Math.sin(state.animTime * 9);
    ctx.strokeStyle = 'rgba(253, 224, 71, ' + glow + ')';
    ctx.lineWidth = 3;
    roundRectPath(sb.x - 2, sb.y - 2, sb.w + 4, sb.h + 4, 17);
    ctx.stroke();
  }
  drawSoftText('⚡ LẮC &', sb.x + sb.w * 0.5, sb.y + 28, '800 15px ' + FONT_FAT, hasOpenCup ? '#ffffff' : '#475569', 'center', hasOpenCup ? 0.45 : 0);
  drawSoftText('DẬP NẮP!', sb.x + sb.w * 0.5, sb.y + 50, '800 15px ' + FONT_FAT, hasOpenCup ? '#fef08a' : '#475569', 'center', hasOpenCup ? 0.45 : 0);
  drawSoftText('Cắm ống hút 🧋', sb.x + sb.w * 0.5, sb.y + 70, '800 10.5px ' + FONT_BODY, hasOpenCup ? '#e0f2fe' : '#64748b', 'center', 0);
  ctx.restore();

  // ---- DRINK TRASH BUTTON ----
  const tb = LAYOUT.teaTrashBtn;
  const hoverTrash = state.drag.active && state.drag.kind === 'drink' && pointInRect(state.drag.x, state.drag.y, tb);
  drawGlossyPanel(tb.x, tb.y, tb.w, tb.h, 13,
    hoverTrash ? '#fca5a5' : '#fee2e2',
    hoverTrash ? '#dc2626' : '#f87171',
    2.4);
  drawSoftText('🗑️ ĐỔ BỎ LY', tb.x + tb.w * 0.5, tb.y + tb.h * 0.5 + 1, '800 12.5px ' + FONT_FAT, '#ffffff', 'center', 0.4);

  // ---- ROW 3: 4 BOBA / TEA TOPPING JARS ----
  for (let i = 0; i < TEA_TOPPINGS.length; i++) {
    const top = TEA_TOPPINGS[i];
    const r = LAYOUT.teaTopBtns[i];
    const unlocked = isUnlocked(top.unlockDay);
    const bounce = state.teaTopAnims[i] * 4;

    ctx.save();
    ctx.translate(r.x + r.w * 0.5, r.y + r.h * 0.5 + bounce);
    drawGlossyPanel(-r.w * 0.5, -r.h * 0.5, r.w, r.h, 14,
      unlocked ? '#ffffff' : '#e2e8f0',
      unlocked ? top.badgeBg : '#cbd5e1', 2.4);

    if (unlocked) {
      drawTeaToppingIcon(0, -10, top.id);
      drawSoftText(top.shortName, 0, 26, '800 12.5px ' + FONT_FAT, INK, 'center', 0);
      drawKeyCap(r.w * 0.5 - 16, -r.h * 0.5 + 14, top.key);
    } else {
      drawSoftText('🔒 Ngày ' + top.unlockDay, 0, 0, '800 12px ' + FONT_FAT, '#64748b', 'center', 0);
      drawSoftText(top.shortName, 0, 22, '800 10.5px ' + FONT_BODY, '#64748b', 'center', 0);
    }
    ctx.restore();
  }
}

function drawTeaToppingIcon(x, y, id) {
  ctx.save();
  ctx.translate(x, y);
  // Bowl / jar outline
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 2, 22, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (id === 'boba') {
    const pts = [[-11, -1], [-3, -3], [6, -2], [12, 0], [-7, -8], [2, -9], [9, -7]];
    for (let i = 0; i < pts.length; i++) {
      ctx.fillStyle = '#231815';
      ctx.beginPath();
      ctx.arc(pts[i][0], pts[i][1], 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.arc(pts[i][0] - 1.5, pts[i][1] - 1.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'cheese') {
    ctx.fillStyle = '#fffdf0';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -3, 20, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -10, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (id === 'peach_jelly') {
    const cubes = [[-10, -4, -0.2], [1, -6, 0.25], [10, -3, -0.15], [-3, -12, 0.1]];
    for (let i = 0; i < cubes.length; i++) {
      ctx.save();
      ctx.translate(cubes[i][0], cubes[i][1]);
      ctx.rotate(cubes[i][2]);
      roundRectPath(-6, -5, 12, 10, 3);
      ctx.fillStyle = '#fb7185';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.restore();
    }
  } else if (id === 'pudding') {
    ctx.beginPath();
    ctx.moveTo(-16, 2);
    ctx.lineTo(-10, -12);
    ctx.lineTo(10, -12);
    ctx.lineTo(16, 2);
    ctx.closePath();
    ctx.fillStyle = '#fde047';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.ellipse(0, -12, 10, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/* =========================================================================
   6. RIGHT STATION: BAKERY OVEN, PLATES & CAKE GLAZING BAR
   ========================================================================= */
function drawCakeStation() {
  const p = LAYOUT.cakePanel;
  roundRectPath(p.x, p.y, p.w, p.h, 18);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Header Banner
  drawGlossyPanel(p.x + 8, p.y + 6, p.w - 16, 26, 11, '#fb923c', '#ea580c', 2.4);
  drawSoftText('🧁 LÒ BÁNH NGỌT • Chọn Bột → Nướng Vàng Ruộm → Phủ Kem & Sốt!', p.x + p.w * 0.5, p.y + 20, '800 12.5px ' + FONT_FAT, '#ffffff', 'center', 0.4);

  // ---- ROW 1: 5 RAW PASTRY DOUGH TRAYS ----
  for (let i = 0; i < CAKE_TYPES.length; i++) {
    const cake = CAKE_TYPES[i];
    const r = LAYOUT.doughBtns[i];
    const unlocked = isUnlocked(cake.unlockDay);
    const press = state.doughAnims[i] * 3;

    ctx.save();
    ctx.translate(r.x + r.w * 0.5, r.y + r.h * 0.5 + press);
    drawGlossyPanel(-r.w * 0.5, -r.h * 0.5, r.w, r.h, 13,
      unlocked ? '#ffffff' : '#e2e8f0',
      unlocked ? '#ffedd5' : '#cbd5e1', 2.4);

    if (unlocked) {
      // Baking pan mini tray
      roundRectPath(-34, -22, 68, 40, 8);
      ctx.fillStyle = '#e2e8f0';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#64748b';
      ctx.stroke();

      drawCakeVector(0, -4, 0.72, { cakeId: cake.id, bakeProg: 0.35, onPlate: false });
      drawSoftText(cake.shortName, 0, 34, '800 12px ' + FONT_FAT, '#9a3412', 'center', 0);
      drawKeyCap(r.w * 0.5 - 14, -r.h * 0.5 + 14, cake.key);
    } else {
      drawSoftText('🔒', 0, -10, '800 22px ' + FONT_FAT, '#64748b', 'center', 0);
      drawSoftText('Ngày ' + cake.unlockDay, 0, 14, '800 11.5px ' + FONT_FAT, '#475569', 'center', 0);
      drawSoftText(cake.shortName, 0, 32, '800 10.5px ' + FONT_BODY, '#64748b', 'center', 0);
    }
    ctx.restore();
  }

  // ---- ROW 2 LEFT: GLOWING RETRO BAKERY OVEN ----
  const ob = LAYOUT.ovenBox;
  drawGlossyPanel(ob.x, ob.y, ob.w, ob.h, 15, '#ef4444', '#b91c1c', 2.8);
  drawSoftText('🔥 LÒ NƯỚNG KÍNH (' + state.ovens.length + ' NGĂN)', ob.x + ob.w * 0.5, ob.y + 15, '800 11.5px ' + FONT_FAT, '#fef08a', 'center', 0.4);

  const ovenRects = getOvenSlotRects(state.ovens.length);
  for (let i = 0; i < state.ovens.length; i++) {
    const ov = state.ovens[i];
    const r = ovenRects[i];
    const isHot = ov.status !== 'empty' && ov.status !== 'burnt';

    // Oven glass door interior
    roundRectPath(r.x, r.y, r.w, r.h, 11);
    const og = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    if (ov.status === 'burnt') {
      og.addColorStop(0, '#1e293b');
      og.addColorStop(1, '#0f172a');
    } else if (isHot) {
      const heatPulse = 0.85 + 0.15 * Math.sin(state.animTime * 8 + i);
      og.addColorStop(0, 'rgba(251, 146, 60, ' + heatPulse + ')');
      og.addColorStop(1, '#7c2d12');
    } else {
      og.addColorStop(0, '#475569');
      og.addColorStop(1, '#1e293b');
    }
    ctx.fillStyle = og;
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = ov.status === 'golden' ? '#fde047' : (ov.status === 'warning' ? '#ef4444' : INK);
    ctx.stroke();

    // Glowing top/bottom heat coils
    if (isHot) {
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.75)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(r.x + 8, r.y + 7); ctx.lineTo(r.x + r.w - 8, r.y + 7);
      ctx.moveTo(r.x + 8, r.y + r.h - 7); ctx.lineTo(r.x + r.w - 8, r.y + r.h - 7);
      ctx.stroke();
    }

    if (ov.status === 'empty') {
      drawSoftText('Trống', r.cx, r.cy, '800 11.5px ' + FONT_FAT, '#94a3b8', 'center', 0);
      continue;
    }

    const ratio = ov.elapsed / Math.max(0.1, ov.bakeTime);
    const bakeT = Math.min(1, ratio);
    const pop = 1 + Math.sin(ov.bounce * Math.PI) * 0.14;
    const cakeScale = (state.ovens.length === 3 ? 0.72 : 0.88) * pop;

    drawCakeVector(r.cx, r.cy + 4, cakeScale, {
      cakeId: ov.cakeId,
      bakeProg: bakeT,
      burnt: ov.status === 'burnt',
      perfect: ov.status === 'golden',
      onPlate: false
    });

    // Circular Bake Gauge Ring
    const rad = state.ovens.length === 3 ? 31 : 38;
    ctx.save();
    ctx.beginPath();
    ctx.arc(r.cx, r.cy, rad, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * Math.min(1, ratio));
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    if (ov.status === 'baking') ctx.strokeStyle = '#38bdf8';
    else if (ov.status === 'golden') ctx.strokeStyle = '#76ff03';
    else if (ov.status === 'warning') ctx.strokeStyle = Math.sin(state.animTime * 18) > 0 ? '#ef4444' : '#fde047';
    else ctx.strokeStyle = '#64748b';
    ctx.stroke();
    ctx.restore();

    // Oven status label pill
    const labelText = ov.status === 'baking'
      ? Math.round(bakeT * 100) + '%'
      : (ov.status === 'golden' ? '★ LẤY!' : (ov.status === 'warning' ? '⚠️ KHÉT!' : '🔥 VỨT!'));
    const labelCol = ov.status === 'golden' ? '#16a34a' : (ov.status === 'warning' || ov.status === 'burnt' ? '#dc2626' : '#0f172a');
    roundRectPath(r.x + 4, r.y + r.h - 23, r.w - 8, 19, 7);
    ctx.fillStyle = labelCol;
    ctx.fill();
    drawSoftText(labelText, r.cx, r.y + r.h - 13, '800 10.5px ' + FONT_FAT, '#ffffff', 'center', 0.25);
  }

  // ---- ROW 2 RIGHT: CERAMIC DECORATING PLATES ----
  const pb = LAYOUT.plateBox;
  drawGlossyPanel(pb.x, pb.y, pb.w, pb.h, 15, '#fffbeb', '#fde68a', 2.8);
  roundRectPath(pb.x + 8, pb.y + 5, 198, 22, 8);
  ctx.fillStyle = '#9a3412';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = INK;
  ctx.stroke();
  drawSoftText('🍽️ ĐĨA TRANG TRÍ (' + state.plates.length + ')', pb.x + 107, pb.y + 16.5, '800 11px ' + FONT_FAT, '#fef08a', 'center', 0.35);

  // Compact Trash Cake Button in top-right of Plate box
  const ctb = LAYOUT.cakeTrashBtn;
  const hoverCTrash = state.drag.active && state.drag.kind === 'plate' && pointInRect(state.drag.x, state.drag.y, ctb);
  drawGlossyPanel(ctb.x, ctb.y, ctb.w, ctb.h, 8,
    hoverCTrash ? '#fca5a5' : '#fee2e2',
    hoverCTrash ? '#dc2626' : '#ef4444', 2);
  drawSoftText('🗑️ Bỏ', ctb.x + ctb.w * 0.5, ctb.y + ctb.h * 0.5 + 1, '800 10.5px ' + FONT_FAT, '#ffffff', 'center', 0.35);

  const plateRects = getPlateSlotRects(state.plates.length);
  for (let i = 0; i < state.plates.length; i++) {
    const pl = state.plates[i];
    const r = plateRects[i];
    const isSel = state.selectedPlateIdx === i && !!pl.cakeId;
    const isDraggingThis = state.drag.active && state.drag.moved && state.drag.kind === 'plate' && state.drag.idx === i;
    const match = pl.cakeId && findBestCustomerForPlate(pl);

    roundRectPath(r.x, r.y, r.w, r.h, 12);
    ctx.fillStyle = isSel ? '#fef9c3' : '#ffffff';
    ctx.fill();
    ctx.lineWidth = match ? 3.2 : (isSel ? 2.8 : 2);
    ctx.strokeStyle = match ? '#16a34a' : (isSel ? '#ea580c' : 'rgba(27, 34, 52, 0.25)');
    ctx.stroke();

    if (!pl.cakeId) {
      // Empty ceramic plate outline
      ctx.fillStyle = '#f1f5f9';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(r.cx, r.cy + 14, Math.min(34, r.w * 0.38), 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawSoftText('Đĩa #' + (i + 1), r.cx, r.cy - 10, '800 11px ' + FONT_FAT, '#94a3b8', 'center', 0);
      continue;
    }

    if (!isDraggingThis) {
      const pop = 1 + Math.sin(pl.bounce * Math.PI) * 0.14;
      const sc = (state.plates.length === 3 ? 0.76 : 0.96) * pop;

      // Subtle rising warm steam curls
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      for (let s = -1; s <= 1; s += 2) {
        const sy = r.cy - 22 - ((state.animTime * 18 + i * 7) % 18);
        ctx.beginPath();
        ctx.moveTo(r.cx + s * 10, sy + 12);
        ctx.quadraticCurveTo(r.cx + s * 14, sy + 5, r.cx + s * 8, sy);
        ctx.stroke();
      }
      ctx.restore();

      drawCakeVector(r.cx, r.cy + 6, sc, {
        cakeId: pl.cakeId,
        toppings: pl.toppings,
        bakeProg: 1,
        perfect: pl.perfectBake,
        onPlate: true
      });

      // Live glaze drizzle ring animation when topping just added
      if (pl.drizzleAnim > 0) {
        ctx.save();
        ctx.strokeStyle = pl.drizzleColor || '#fde047';
        ctx.globalAlpha = pl.drizzleAnim;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(r.cx, r.cy, 22 + (1 - pl.drizzleAnim) * 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (match) {
        roundRectPath(r.x + 6, r.y + 4, r.w - 12, 20, 8);
        ctx.fillStyle = '#16a34a';
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        drawSoftText('✓ GIAO!', r.cx, r.y + 14.5, '800 10.5px ' + FONT_FAT, '#ffffff', 'center', 0.25);
      }
    }
  }

  // ---- ROW 3: 4 CAKE GLAZE & TOPPING STATIONS ----
  for (let i = 0; i < CAKE_TOPPINGS.length; i++) {
    const top = CAKE_TOPPINGS[i];
    const r = LAYOUT.cakeTopBtns[i];
    const unlocked = isUnlocked(top.unlockDay);
    const bounce = state.cakeTopAnims[i] * 4;

    ctx.save();
    ctx.translate(r.x + r.w * 0.5, r.y + r.h * 0.5 + bounce);
    drawGlossyPanel(-r.w * 0.5, -r.h * 0.5, r.w, r.h, 14,
      unlocked ? '#ffffff' : '#e2e8f0',
      unlocked ? '#fef3c7' : '#cbd5e1', 2.4);

    if (unlocked) {
      drawCakeToppingIcon(0, -10, top.id);
      drawSoftText(top.shortName, 0, 26, '800 12.5px ' + FONT_FAT, INK, 'center', 0);
      drawKeyCap(r.w * 0.5 - 16, -r.h * 0.5 + 14, top.key);
    } else {
      drawSoftText('🔒 Ngày ' + top.unlockDay, 0, 0, '800 12px ' + FONT_FAT, '#64748b', 'center', 0);
      drawSoftText(top.shortName, 0, 22, '800 10.5px ' + FONT_BODY, '#64748b', 'center', 0);
    }
    ctx.restore();
  }
}

function drawCakeToppingIcon(x, y, id) {
  ctx.save();
  ctx.translate(x, y);
  if (id === 'choco') {
    // Chocolate pot + colorful sprinkles
    roundRectPath(-20, -10, 40, 20, 8);
    ctx.fillStyle = '#5c2d16';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = '#fde047'; ctx.fillRect(-11, -5, 5, 2.5);
    ctx.fillStyle = '#f472b6'; ctx.fillRect(0, -7, 5, 2.5);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(8, -3, 5, 2.5);
    ctx.fillStyle = '#4ade80'; ctx.fillRect(-4, 1, 5, 2.5);
  } else if (id === 'strawberry_cream') {
    // Swirled pink cream + strawberry
    ctx.fillStyle = '#f9a8d4';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 3, 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -4, 13, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, -12, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(-4, -20, 8, 3.5);
  } else if (id === 'cheese_sauce') {
    // Golden molten cheese bowl
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.ellipse(-7, -3, 6, 2.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'salted_egg') {
    // Salted egg yolk + fluffy golden floss
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 3, 21, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(0, -4, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(-3, -7, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/* =========================================================================
   7. FLYING ITEMS, DRAGGED PREVIEW, PARTICLES, STARBURSTS & POPUPS
   ========================================================================= */
function drawFlyItems() {
  for (let i = 0; i < state.flyItems.length; i++) {
    const f = state.flyItems[i];
    const t = Math.max(0, Math.min(1, f.t));
    const x = f.x0 + (f.x1 - f.x0) * t;
    const y = f.y0 + (f.y1 - f.y0) * t - Math.sin(t * Math.PI) * f.arc;

    if (f.type === 'dough_to_oven') {
      drawCakeVector(x, y, 0.78, { cakeId: f.cakeId, bakeProg: 0.15, onPlate: false });
    } else if (f.type === 'cake_to_plate') {
      drawCakeVector(x, y, 0.88, { cakeId: f.cakeId, bakeProg: 1, perfect: f.perfectBake, onPlate: false });
    } else if (f.type === 'serve_item') {
      if (f.dish.kind === 'drink') {
        drawMilkTeaCup(x, y, 0.9, { flavor: f.dish.flavor, toppings: f.dish.toppings, fill: 0.92, sealed: true, perfect: f.dish.perfect });
      } else {
        drawCakeVector(x, y, 0.92, { cakeId: f.dish.cakeId, toppings: f.dish.toppings, bakeProg: 1, perfect: f.dish.perfect, onPlate: true });
      }
    } else if (f.type === 'candy') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * Math.PI * 3);
      ctx.fillStyle = '#f43f5e';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 1.5);
      ctx.stroke();
      ctx.restore();
    } else if (f.type === 'coin') {
      ctx.save();
      ctx.translate(x, y);
      const squash = Math.abs(Math.cos(t * Math.PI * 4));
      ctx.scale(Math.max(0.25, squash), 1);
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawSoftText('₫', 0, 1, '800 13px ' + FONT_FAT, '#92400e', 'center', 0);
      ctx.restore();
    }
  }
}

function drawDraggedItem() {
  if (!state.drag.active || !state.drag.moved) return;
  const dx = state.drag.x;
  const dy = state.drag.y;

  // Elastic guide line from origin
  ctx.save();
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
  ctx.lineWidth = 4;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(state.drag.startX, state.drag.startY);
  ctx.lineTo(dx, dy);
  ctx.stroke();
  ctx.restore();

  if (state.drag.kind === 'drink') {
    const d = state.drinks[state.drag.idx];
    if (d && d.status !== 'empty') {
      drawMilkTeaCup(dx, dy - 8, 1.08, {
        flavor: d.flavor,
        toppings: d.toppings,
        fill: d.fill,
        sealed: d.status === 'ready',
        perfect: d.perfectPour
      });
    }
  } else if (state.drag.kind === 'plate') {
    const p = state.plates[state.drag.idx];
    if (p && p.cakeId) {
      drawCakeVector(dx, dy - 6, 1.08, {
        cakeId: p.cakeId,
        toppings: p.toppings,
        bakeProg: 1,
        perfect: p.perfectBake,
        onPlate: true
      });
    }
  }
}

function drawFX() {
  // Particles
  for (let i = 0; i < state.particles.length; i++) {
    const p = state.particles[i];
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;

    if (p.shape === 'star') {
      const r = p.size;
      ctx.beginPath();
      for (let k = 0; k < 5; k++) {
        const a1 = (k * 2 * Math.PI) / 5 - Math.PI * 0.5;
        const a2 = a1 + Math.PI / 5;
        if (k === 0) ctx.moveTo(Math.cos(a1) * r, Math.sin(a1) * r);
        else ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
        ctx.lineTo(Math.cos(a2) * r * 0.45, Math.sin(a2) * r * 0.45);
      }
      ctx.closePath();
      ctx.fill();
    } else if (p.shape === 'heart') {
      const s = p.size * 0.85;
      ctx.beginPath();
      ctx.moveTo(0, s);
      ctx.bezierCurveTo(-s * 1.4, 0, -s * 1.1, -s * 1.1, 0, -s * 0.35);
      ctx.bezierCurveTo(s * 1.1, -s * 1.1, s * 1.4, 0, 0, s);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Comic 2000s Starbursts
  for (let i = 0; i < state.starbursts.length; i++) {
    const sb = state.starbursts[i];
    const prog = 1 - sb.life / sb.maxLife;
    const popScale = prog < 0.2 ? (0.4 + prog * 3.8) : (1.16 - (prog - 0.2) * 0.25);
    const alpha = sb.life < 0.25 ? sb.life / 0.25 : 1;

    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.translate(sb.x, sb.y);
    ctx.rotate(sb.rot);
    ctx.scale(popScale, popScale);

    ctx.beginPath();
    const spikes = 12;
    for (let k = 0; k < spikes * 2; k++) {
      const rad = k % 2 === 0 ? 48 : 27;
      const ang = (k * Math.PI) / spikes;
      const sx = Math.cos(ang) * rad;
      const sy = Math.sin(ang) * rad * 0.72;
      if (k === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fillStyle = sb.fill;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();

    drawSoftText(sb.text, 0, 2, '800 14.5px ' + FONT_FAT, sb.textColor, 'center', 0.2);
    ctx.restore();
  }

  // Floating Score / Status Popups
  for (let i = 0; i < state.popups.length; i++) {
    const pop = state.popups[i];
    const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.6);
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    drawSoftText(pop.text, pop.x, pop.y, '800 ' + pop.size + 'px ' + FONT_FAT, pop.color, 'center', 0.65);
    ctx.restore();
  }
}

/* =========================================================================
   8. MASTER RENDER ENTRY
   ========================================================================= */
function renderGame() {
  ctx.save();
  if (state.shakeAmt > 0.1) {
    const sx = (Math.random() - 0.5) * state.shakeAmt * 1.4;
    const sy = (Math.random() - 0.5) * state.shakeAmt * 1.4;
    ctx.translate(sx, sy);
  }

  drawBackdrop();
  drawCustomers();
  drawServingCounter();
  drawCustomerNameBadges();
  drawCounterProps();
  drawTeaStation();
  drawCakeStation();
  drawFlyItems();
  drawDraggedItem();
  drawFX();

  ctx.restore();
}
