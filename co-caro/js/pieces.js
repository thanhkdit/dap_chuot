'use strict';

/* =======================================================================
   1. VECTOR CANVAS PIECE RENDERERS (X/O & DÉP TÔNG LÀO / CỤC SHIT)
   ======================================================================= */
function drawXMark(ctx, cx, cy, r, alpha = 1) {
  const d = r * 0.62;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Subtle soft shadow
  ctx.strokeStyle = 'rgba(27, 34, 52, 0.22)';
  ctx.lineWidth = Math.max(3, r * 0.34);
  ctx.beginPath();
  ctx.moveTo(cx - d, cy - d + r * 0.08);
  ctx.lineTo(cx + d, cy + d + r * 0.08);
  ctx.moveTo(cx + d, cy - d + r * 0.08);
  ctx.lineTo(cx - d, cy + d + r * 0.08);
  ctx.stroke();

  // Dark cartoon ink outline
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = Math.max(3.6, r * 0.4);
  ctx.beginPath();
  ctx.moveTo(cx - d, cy - d);
  ctx.lineTo(cx + d, cy + d);
  ctx.moveTo(cx + d, cy - d);
  ctx.lineTo(cx - d, cy + d);
  ctx.stroke();

  // Bright red inner fill
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = Math.max(2, r * 0.24);
  ctx.beginPath();
  ctx.moveTo(cx - d, cy - d);
  ctx.lineTo(cx + d, cy + d);
  ctx.moveTo(cx + d, cy - d);
  ctx.lineTo(cx - d, cy + d);
  ctx.stroke();
  ctx.restore();
}

function drawOMark(ctx, cx, cy, r, alpha = 1) {
  const rad = r * 0.62;
  ctx.save();
  ctx.globalAlpha = alpha;
  // Soft shadow
  ctx.strokeStyle = 'rgba(27, 34, 52, 0.22)';
  ctx.lineWidth = Math.max(3, r * 0.34);
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.08, rad, 0, Math.PI * 2);
  ctx.stroke();

  // Dark cartoon ink outline
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = Math.max(3.6, r * 0.4);
  ctx.beginPath();
  ctx.arc(cx, cy, rad, 0, Math.PI * 2);
  ctx.stroke();

  // Glossy sky-blue inner ring
  ctx.strokeStyle = '#0ea5e9';
  ctx.lineWidth = Math.max(2, r * 0.24);
  ctx.beginPath();
  ctx.arc(cx, cy, rad, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawSandalMark(ctx, cx, cy, r, alpha = 1) {
  const s = r / 18;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(0.38);
  ctx.scale(s, s);
  // Yellow foam sole
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.bezierCurveTo(9, -15, 10, -5.5, 8, 3);
  ctx.bezierCurveTo(6.5, 10.5, 5.5, 15, 0, 15);
  ctx.bezierCurveTo(-5.5, 15, -6.5, 10.5, -7.8, 3);
  ctx.bezierCurveTo(-9.5, -5.5, -8, -15, 0, -15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // V-strap outline + orange fill
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 5.6;
  ctx.beginPath();
  ctx.moveTo(-7, 2.5);
  ctx.quadraticCurveTo(-4.8, -5, 0, -8.2);
  ctx.quadraticCurveTo(4.8, -5, 7, 2.5);
  ctx.moveTo(0, -8.2);
  ctx.lineTo(0, -10.5);
  ctx.stroke();

  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.8;
  ctx.stroke();

  ctx.fillStyle = '#fef08a';
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, -8.2, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawPoopMark(ctx, cx, cy, r, alpha = 1) {
  const s = r / 20;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy + 2 * s);
  ctx.scale(s, s);
  // Stink lines
  ctx.strokeStyle = '#84cc16';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-7, -13); ctx.quadraticCurveTo(-5, -17, -8, -19.5);
  ctx.moveTo(0, -14); ctx.quadraticCurveTo(2, -18, -1, -20.5);
  ctx.moveTo(7, -13); ctx.quadraticCurveTo(9, -17, 6, -19.5);
  ctx.stroke();

  // 3-tier swirl body
  ctx.strokeStyle = '#1b2234';
  ctx.lineWidth = 2.4;
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.ellipse(0, 9.5, 14.5, 6.8, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#854d0e';
  ctx.beginPath();
  ctx.ellipse(0, 2, 11, 6.2, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#92400e';
  ctx.beginPath();
  ctx.moveTo(-7.5, -1);
  ctx.quadraticCurveTo(-5.5, -10, 2, -13);
  ctx.quadraticCurveTo(1, -6.5, 7.5, -1.5);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Googly eyes
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(-4.2, 3, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(4.2, 3, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1b2234';
  ctx.beginPath(); ctx.arc(-3.5, 3, 1.35, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(4.9, 3, 1.35, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawPiece(ctx, side, cx, cy, r, alpha = 1) {
  if (state.skin === 'comedy') {
    if (side === 'X') drawSandalMark(ctx, cx, cy, r, alpha);
    else drawPoopMark(ctx, cx, cy, r, alpha);
  } else {
    if (side === 'X') drawXMark(ctx, cx, cy, r, alpha);
    else drawOMark(ctx, cx, cy, r, alpha);
  }
}
