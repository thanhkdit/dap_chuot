'use strict';

/* -------------------------------------------------------------------
   3. THAM CHIẾU DOM & TRẠNG THÁI GAME
   ------------------------------------------------------------------- */
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const stageWrap = document.getElementById('stageWrap');

const hudScore = document.getElementById('hudScore');
const hudHigh = document.getElementById('hudHigh');
const hudCombo = document.getElementById('hudCombo');
const hudMultChip = document.getElementById('hudMultChip');
const hudHearts = document.getElementById('hudHearts');
const hudSpeedText = document.getElementById('hudSpeedText');
const hudModeDiffBadge = document.getElementById('hudModeDiffBadge');

const startOverlay = document.getElementById('startOverlay');
const pauseOverlay = document.getElementById('pauseOverlay');
const gameOverOverlay = document.getElementById('gameOverOverlay');

const btnStart = document.getElementById('btnStart');
const btnWeapon = document.getElementById('btnWeapon');
const weaponIcon = document.getElementById('weaponIcon');
const weaponText = document.getElementById('weaponText');
const btnPause = document.getElementById('btnPause');
const btnResume = document.getElementById('btnResume');
const btnPauseRestart = document.getElementById('btnPauseRestart');
const btnPauseMenu = document.getElementById('btnPauseMenu');
const btnPlayAgain = document.getElementById('btnPlayAgain');
const btnGoMenu = document.getElementById('btnGoMenu');
const btnSound = document.getElementById('btnSound');
const soundIcon = document.getElementById('soundIcon');
const soundText = document.getElementById('soundText');

const diffDescText = document.getElementById('diffDescText');
const diffSpecsWrap = document.getElementById('diffSpecsWrap');
const startHighPreview = document.getElementById('startHighPreview');
const startModeTip = document.getElementById('startModeTip');

const goScore = document.getElementById('goScore');
const goHigh = document.getElementById('goHigh');
const goWhacked = document.getElementById('goWhacked');
const goMaxCombo = document.getElementById('goMaxCombo');
const goAccuracy = document.getElementById('goAccuracy');
const goReason = document.getElementById('goReason');
const goCurrentTag = document.getElementById('goCurrentTag');
const newRecordBanner = document.getElementById('newRecordBanner');

const keyRow = document.getElementById('keyRow');
const mouseDock = document.getElementById('mouseDock');
const keyButtons = Array.from(document.querySelectorAll('.arcade-key'));
const modeButtons = Array.from(document.querySelectorAll('[data-mode]'));
const goModeButtons = Array.from(document.querySelectorAll('[data-go-mode]'));
const diffButtons = Array.from(document.querySelectorAll('[data-diff]'));

const state = {
  screen: 'menu',         // 'menu' | 'playing' | 'paused' | 'gameover'
  controlMode: 'keyboard',// 'keyboard' | 'mouse'
  difficulty: 'hard',     // 'easiest' | 'easy' | 'medium' | 'hard' | 'extreme'
  weapon: 'mallet',       // 'mallet' (🔨 Búa) | 'sandal' (🩴 Dép Tông Lào)

  score: 0,
  highScore: 0,
  hearts: 3,
  maxHearts: 3,
  combo: 0,
  maxCombo: 0,
  prevComboTier: 1,
  whacked: 0,
  totalSwings: 0,
  validHits: 0,
  elapsed: 0,
  speedMult: 1.0,
  lastSpeedLabel: '1.0x',
  gameOverStamp: 0,
  lastDamageReason: '',
  needsRender: true,

  // Thực thể trong sân chơi (có giới hạn số lượng chống lag GC)
  mice: [],
  squashed: [],
  popups: [],
  particles: [],
  shockwaves: [],
  holePuffs: [],
  spawnQueue: [],
  spawnTimer: 0.35,

  // Trạng thái 4 làn (Mode Bàn phím)
  lanes: Array.from({ length: NUM_LANES }, () => ({
    swingTimer: 0,
    swingDur: 0.145,
    stunTimer: 0,
    hitFlash: 0,
    held: false
  })),

  // Trạng thái búa con trỏ (Mode Dùng Chuột)
  cursor: {
    x: 260,
    y: 280,
    visible: false,
    swingTimer: 0,
    swingDur: 0.15,
    stunTimer: 0,
    hoverTarget: null
  },

  // Hiệu ứng rung & nháy màn hình
  shakeTime: 0,
  shakePower: 0,
  damageFlash: 0,
  healFlash: 0,

  // Kích thước Canvas, cached layout & cached rect (không gọi getBoundingClientRect mỗi pointermove!)
  width: 600,
  height: 520,
  dpr: 1,
  canvasRect: { left: 0, top: 0, width: 600, height: 520 },
  layout: { fenceW: 16, grassSide: 8, marginX: 24, dividerW: 12, laneW: 129, wallH: 62, laneLefts: [24, 165, 306, 447], laneCenters: [88.5, 229.5, 370.5, 511.5] }
};

// Offscreen caches để 1 frame chỉ cần 1 lệnh drawImage thay vì vẽ lại hàng chục gradient/đường nét!
const bgCache = document.createElement('canvas');
const bgCtx = bgCache.getContext('2d');
const weaponSprites = { mallet: null, sandal: null };
const MAX_PARTICLES = 90;
const MAX_POPUPS = 14;
const MAX_SHOCKWAVES = 10;
const MAX_SQUASHED = 8;
const MAX_HOLE_PUFFS = 8;

/* -------------------------------------------------------------------
   4. LƯU KỶ LỤC RIÊNG THEO TỪNG CHẾ ĐỘ + ĐỘ KHÓ & CẬP NHẬT GIAO DIỆN
   ------------------------------------------------------------------- */
function getRecordKey(mode = state.controlMode, diff = state.difficulty) {
  return `${STORAGE_PREFIX}${mode}_${diff}`;
}

function loadHighScore(mode = state.controlMode, diff = state.difficulty) {
  try {
    const val = parseInt(localStorage.getItem(getRecordKey(mode, diff)) || '0', 10);
    return Number.isFinite(val) ? val : 0;
  } catch (e) {
    return 0;
  }
}

function saveHighScore(val, mode = state.controlMode, diff = state.difficulty) {
  try {
    localStorage.setItem(getRecordKey(mode, diff), String(val));
  } catch (e) { /* Bỏ qua */ }
}

function getComboMultiplier(combo) {
  if (combo >= 30) return 4;
  if (combo >= 15) return 3;
  if (combo >= 5) return 2;
  return 1;
}

function renderHearts(popIndex = -1) {
  let html = '';
  for (let i = 0; i < state.maxHearts; i++) {
    const alive = i < state.hearts;
    const popCls = i === popIndex ? 'heart-pop' : '';
    html += `
      <svg class="heart-svg ${popCls}" viewBox="0 0 36 36">
        <defs>
          <linearGradient id="htG${i}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${alive ? '#ff7086' : '#52525b'}"/>
            <stop offset="52%" stop-color="${alive ? '#ee1834' : '#3f3f46'}"/>
            <stop offset="100%" stop-color="${alive ? '#9e091f' : '#27272a'}"/>
          </linearGradient>
        </defs>
        <path d="M18 31.5 C18 31.5 4 22.8 4 12.6 C4 7.8 7.7 4.2 12.2 4.2 C14.9 4.2 17.1 5.6 18 7.6 C18.9 5.6 21.1 4.2 23.8 4.2 C28.3 4.2 32 7.8 32 12.6 C32 22.8 18 31.5 18 31.5 Z"
              fill="url(#htG${i})" stroke="#1a120b" stroke-width="2.9" stroke-linejoin="round"/>
        ${alive ? '<ellipse cx="11.5" cy="10.4" rx="3.2" ry="2" transform="rotate(-26 11.5 10.4)" fill="rgba(255,255,255,0.75)"/>' : ''}
      </svg>
    `;
  }
  hudHearts.innerHTML = html;
}

function updateHUD() {
  hudScore.textContent = state.score.toLocaleString('vi-VN');
  hudHigh.textContent = state.highScore.toLocaleString('vi-VN');
  hudCombo.textContent = state.combo;
  hudSpeedText.textContent = state.speedMult.toFixed(1) + 'x';

  const cMult = getComboMultiplier(state.combo);
  hudMultChip.textContent = 'x' + cMult;

  hudCombo.className = 'hud-value val-combo stroke-sm';
  if (cMult === 4) {
    hudCombo.classList.add('fire-4');
    hudMultChip.style.background = 'linear-gradient(180deg,#ff66ff,#aa00ff)';
  } else if (cMult === 3) {
    hudCombo.classList.add('fire-3');
    hudMultChip.style.background = 'linear-gradient(180deg,#ffea00,#ff5500)';
  } else if (cMult === 2) {
    hudCombo.classList.add('fire-2');
    hudMultChip.style.background = 'linear-gradient(180deg,#ff9100,#e64a19)';
  } else if (state.combo > 0) {
    hudCombo.classList.add('fire-1');
    hudMultChip.style.background = 'linear-gradient(180deg,#64748b,#334155)';
  } else {
    hudMultChip.style.background = 'linear-gradient(180deg,#475569,#1e293b)';
  }
}

function refreshConfigUI() {
  const cfg = DIFFICULTIES[state.difficulty];
  const isMouse = state.controlMode === 'mouse';
  state.highScore = loadHighScore();
  if (state.screen === 'menu') {
    state.maxHearts = cfg.hearts;
    state.hearts = cfg.hearts;
  }

  // Huy hiệu trên thanh tiêu đề
  const modeTxt = isMouse ? '🖱️ Chuột' : '⌨️ Phím';
  hudModeDiffBadge.textContent = `${modeTxt} • ${cfg.emoji} ${cfg.name}`;
  hudModeDiffBadge.style.background = cfg.badgeBg;

  // Cập nhật nút chế độ trên Start & Game Over
  modeButtons.forEach(b => b.classList.toggle('active', b.dataset.mode === state.controlMode));
  goModeButtons.forEach(b => b.classList.toggle('active', b.dataset.goMode === state.controlMode));
  diffButtons.forEach(b => b.classList.toggle('active', b.dataset.diff === state.difficulty));

  startModeTip.textContent = isMouse
    ? 'Di chuyển búa theo chuột & click đập trực tiếp'
    : 'Gõ phím D - F - J - K cực nhạy (hỗ trợ bấm kép)';

  // Mô tả thông số độ khó
  diffDescText.textContent = cfg.desc;
  const stunLabel = cfg.missStun === 0 ? 'Không khựng' : `Khựng ${Math.round(cfg.missStun * 1000)}ms`;
  diffSpecsWrap.innerHTML = `
    <span class="spec-tag">❤️ ${cfg.hearts} Tim</span>
    <span class="spec-tag">⭐ Điểm x${cfg.scoreMult}</span>
    <span class="spec-tag">⏱️ ${stunLabel}</span>
  `;
  startHighPreview.textContent = `🏆 Kỷ lục: ${state.highScore.toLocaleString('vi-VN')}`;
  goCurrentTag.textContent = `${modeTxt} • ${cfg.emoji} ${cfg.name}`;

  // Chuyển đổi thanh dưới (4 phím D-F-J-K hoặc thanh gợi ý Mode Chuột)
  keyRow.classList.toggle('hidden', isMouse);
  mouseDock.classList.toggle('hidden', !isMouse);

  // Con trỏ chuột trên Canvas
  updateCanvasCursorClass();

  renderHearts();
  updateHUD();
  // Resize nhẹ vì chiều cao thanh dưới có thể đổi giữa 2 mode
  requestAnimationFrame(resizeCanvas);
}

function updateCanvasCursorClass() {
  if (state.screen === 'playing' && state.controlMode === 'mouse') {
    canvas.classList.add('hide-cursor');
  } else {
    canvas.classList.remove('hide-cursor');
  }
}

/* -------------------------------------------------------------------
   5. KÍCH THƯỚC CANVAS, CACHED LAYOUT & OFFSCREEN SPRITE/BG CACHE
   ------------------------------------------------------------------- */
function refreshCanvasRect() {
  const r = canvas.getBoundingClientRect();
  state.canvasRect = { left: r.left, top: r.top, width: r.width || state.width, height: r.height || state.height };
}

function buildWeaponSprites() {
  // Pre-render 2x HiDPI sprites cho Búa Đồ Chơi & Dép Tông Lào -> vẽ 4 búa chỉ tốn 4 lệnh drawImage()!
  const sw = 128, sh = 148, sc = 2;

  // 1) Búa Đồ Chơi 2000 bóng bẩy (pivot ở (64, 128))
  const mc = document.createElement('canvas');
  mc.width = sw * sc; mc.height = sh * sc;
  const mctx = mc.getContext('2d');
  mctx.scale(sc, sc);
  mctx.translate(64, 128);

  // Cán gỗ ấm 2 tông sáng
  mctx.fillStyle = '#d97706';
  mctx.strokeStyle = '#1b2234';
  mctx.lineWidth = 3.2;
  roundRectPath(mctx, -7, -64, 14, 70, 6);
  mctx.fill(); mctx.stroke();
  mctx.fillStyle = '#fbbf24';
  roundRectPath(mctx, -4, -60, 4.5, 62, 2.5);
  mctx.fill();

  // Đầu búa đỏ hoạt hình
  const hw = 56, hh = 32, hy = -76;
  mctx.fillStyle = '#ef4444';
  mctx.strokeStyle = '#1b2234';
  mctx.lineWidth = 3.4;
  roundRectPath(mctx, -hw / 2, hy, hw, hh, 10);
  mctx.fill(); mctx.stroke();

  // Đáy đỏ đậm tạo khối 3D
  mctx.fillStyle = '#b91c1c';
  roundRectPath(mctx, -hw / 2 + 3, hy + hh - 10, hw - 6, 7.5, 4);
  mctx.fill();

  // 2 Đầu đệm vàng chanh
  mctx.fillStyle = '#facc15';
  mctx.lineWidth = 3.2;
  roundRectPath(mctx, -hw / 2 - 4, hy - 2, 12, hh + 4, 5);
  mctx.fill(); mctx.stroke();
  roundRectPath(mctx, hw / 2 - 8, hy - 2, 12, hh + 4, 5);
  mctx.fill(); mctx.stroke();

  // Vệt sáng trắng Flash 2000
  mctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  roundRectPath(mctx, -hw / 2 + 11, hy + 4.5, hw - 22, 7.5, 4);
  mctx.fill();
  weaponSprites.mallet = mc;

  // 2) Dép Tông Lào Màu Vàng Huyền Thoại (pivot ở (64, 128))
  const scCan = document.createElement('canvas');
  scCan.width = sw * sc; scCan.height = sh * sc;
  const sctx = scCan.getContext('2d');
  sctx.scale(sc, sc);
  sctx.translate(64, 128);

  // Đế dép cong ôm dáng bàn chân màu vàng rực
  sctx.fillStyle = '#facc15';
  sctx.strokeStyle = '#1b2234';
  sctx.lineWidth = 3.4;
  sctx.beginPath();
  sctx.moveTo(0, -86);
  sctx.bezierCurveTo(26, -86, 28, -56, 22, -26);
  sctx.bezierCurveTo(18, -2, 15, 10, 0, 10);
  sctx.bezierCurveTo(-15, 10, -18, -2, -22, -26);
  sctx.bezierCurveTo(-28, -56, -24, -86, 0, -86);
  sctx.closePath();
  sctx.fill(); sctx.stroke();

  // Lòng dép sáng
  sctx.fillStyle = '#fef08a';
  sctx.beginPath();
  sctx.ellipse(0, -40, 14, 34, 0, 0, Math.PI * 2);
  sctx.fill();

  // Quai kẹp chữ Y màu vàng cam đặc trưng
  sctx.lineCap = 'round';
  sctx.lineJoin = 'round';
  sctx.strokeStyle = '#1b2234';
  sctx.lineWidth = 12;
  sctx.beginPath();
  sctx.moveTo(-19, -30);
  sctx.quadraticCurveTo(-12, -55, 0, -64);
  sctx.quadraticCurveTo(12, -55, 19, -30);
  sctx.moveTo(0, -64);
  sctx.lineTo(0, -70);
  sctx.stroke();

  sctx.strokeStyle = '#f59e0b';
  sctx.lineWidth = 6.5;
  sctx.stroke();

  // Nút kẹp ngón sáng
  sctx.fillStyle = '#fef08a';
  sctx.strokeStyle = '#1b2234';
  sctx.lineWidth = 2.2;
  sctx.beginPath();
  sctx.arc(0, -64, 4.5, 0, Math.PI * 2);
  sctx.fill(); sctx.stroke();
  weaponSprites.sandal = scCan;
}

function buildBackgroundCache() {
  const w = state.width;
  const h = state.height;
  const dpr = state.dpr;
  bgCache.width = Math.floor(w * dpr);
  bgCache.height = Math.floor(h * dpr);
  bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const { fenceW, marginX, dividerW, laneW, wallH, laneLefts, laneCenters } = state.layout;

  // 1) Sân cỏ xanh sọc ngang hai tông tươi sáng kiểu flappy-boy / do-min
  const stripeH = 38;
  for (let y = 0; y < h; y += stripeH) {
    bgCtx.fillStyle = (Math.floor(y / stripeH) % 2 === 0) ? '#4ade80' : '#22c55e';
    bgCtx.fillRect(0, y, w, stripeH);
  }

  // 2) Hoa dại & bụi cỏ nhỏ trên dải phân cách giữa 4 làn
  for (let i = 0; i < NUM_LANES - 1; i++) {
    const dx = laneLefts[i] + laneW + dividerW * 0.5;
    for (let y = wallH + 34; y < h - 22; y += 58) {
      bgCtx.strokeStyle = '#15803d';
      bgCtx.lineWidth = 2.2;
      bgCtx.lineCap = 'round';
      bgCtx.beginPath();
      bgCtx.moveTo(dx, y); bgCtx.lineTo(dx - 3.5, y - 7);
      bgCtx.moveTo(dx, y); bgCtx.lineTo(dx + 3.5, y - 6);
      bgCtx.stroke();

      if (Math.floor(y + i * 19) % 2 === 0) {
        bgCtx.fillStyle = (i % 2 === 0) ? '#ffffff' : '#fef08a';
        bgCtx.beginPath();
        bgCtx.arc(dx, y - 9, 2.6, 0, Math.PI * 2);
        bgCtx.fill();
      }
    }
  }

  // 3) Hàng rào vỉa hè / gỗ xóm trọ 2 bên trái & phải
  const fenceXs = [0, w - fenceW];
  for (let fi = 0; fi < 2; fi++) {
    const fx = fenceXs[fi];
    bgCtx.fillStyle = '#f59e0b';
    bgCtx.fillRect(fx, 0, fenceW, h);
    bgCtx.fillStyle = '#fde68a';
    bgCtx.fillRect(fx + 2, 0, fenceW * 0.35, h);

    bgCtx.strokeStyle = '#1b2234';
    bgCtx.lineWidth = 2.4;
    for (let y = wallH + 14; y < h; y += 48) {
      bgCtx.fillStyle = '#b45309';
      bgCtx.fillRect(fx + 1, y, fenceW - 2, 9);
      bgCtx.strokeRect(fx + 1, y, fenceW - 2, 9);
    }

    const edgeX = fi === 0 ? fenceW : fx;
    bgCtx.beginPath();
    bgCtx.moveTo(edgeX, 0);
    bgCtx.lineTo(edgeX, h);
    bgCtx.stroke();
  }

  // 4) 4 Làn đường ngõ cát vàng sáng độ tương phản cao (chuột nào chạy cũng nổi bật!)
  for (let i = 0; i < NUM_LANES; i++) {
    const lx = laneLefts[i];
    const laneGrad = bgCtx.createLinearGradient(lx, 0, lx + laneW, 0);
    laneGrad.addColorStop(0, '#eab308');
    laneGrad.addColorStop(0.10, '#fde68a');
    laneGrad.addColorStop(0.50, '#fef9c3');
    laneGrad.addColorStop(0.90, '#fde68a');
    laneGrad.addColorStop(1, '#eab308');
    bgCtx.fillStyle = laneGrad;
    bgCtx.fillRect(lx, wallH, laneW, h - wallH);

    // Đá sỏi nhỏ trang trí tĩnh trên làn
    bgCtx.fillStyle = 'rgba(180, 83, 9, 0.14)';
    for (let py = wallH + 26; py < h - 40; py += 52) {
      const px = lx + 12 + ((i * 29 + py * 13) % Math.max(20, Math.floor(laneW - 24)));
      bgCtx.beginPath();
      bgCtx.ellipse(px, py, 4.5, 2.5, 0.2, 0, Math.PI * 2);
      bgCtx.fill();
    }

    // Viền nét mực #1b2234 hai bên làn
    bgCtx.strokeStyle = '#1b2234';
    bgCtx.lineWidth = 3;
    bgCtx.beginPath();
    bgCtx.moveTo(lx, wallH); bgCtx.lineTo(lx, h);
    bgCtx.moveTo(lx + laneW, wallH); bgCtx.lineTo(lx + laneW, h);
    bgCtx.stroke();
  }

  // 5) Tường gạch xóm trọ + mái hiên sọc đỏ-vàng phía trên chứa 4 hang chuột
  const awningH = Math.max(12, wallH * 0.28);
  bgCtx.fillStyle = '#fb923c';
  bgCtx.fillRect(0, 0, w, wallH);

  // Nét gạch xây so le kiểu hoạt hình
  bgCtx.strokeStyle = 'rgba(124, 45, 18, 0.34)';
  bgCtx.lineWidth = 1.8;
  const brickRows = 3;
  const rowH = (wallH - awningH) / brickRows;
  for (let r = 0; r < brickRows; r++) {
    const by = awningH + r * rowH;
    bgCtx.beginPath();
    bgCtx.moveTo(0, by); bgCtx.lineTo(w, by);
    bgCtx.stroke();
    const offset = (r % 2) * 18;
    for (let bx = offset; bx < w; bx += 36) {
      bgCtx.beginPath();
      bgCtx.moveTo(bx, by); bgCtx.lineTo(bx, by + rowH);
      bgCtx.stroke();
    }
  }

  // Mái hiên tạp hóa Bà Tư sọc đỏ - vàng phía trên cùng
  const stripeW = 26;
  for (let sx = 0; sx < w; sx += stripeW) {
    bgCtx.fillStyle = (Math.floor(sx / stripeW) % 2 === 0) ? '#ef4444' : '#fef08a';
    bgCtx.fillRect(sx, 0, stripeW, awningH);
  }
  bgCtx.strokeStyle = '#1b2234';
  bgCtx.lineWidth = 2.6;
  bgCtx.beginPath();
  bgCtx.moveTo(0, awningH); bgCtx.lineTo(w, awningH);
  bgCtx.stroke();

  // Viền chân tường đậm
  bgCtx.strokeStyle = '#1b2234';
  bgCtx.lineWidth = 3.2;
  bgCtx.beginPath();
  bgCtx.moveTo(0, wallH); bgCtx.lineTo(w, wallH);
  bgCtx.stroke();

  // 6) 4 Hang chuột vòm gạch ống cống + bụi cỏ xanh
  for (let i = 0; i < NUM_LANES; i++) {
    const cx = laneCenters[i];
    const holeW = Math.min(laneW * 0.66, 76);

    // Vòm gạch viền hang
    bgCtx.fillStyle = '#92400e';
    bgCtx.strokeStyle = '#1b2234';
    bgCtx.lineWidth = 3;
    bgCtx.beginPath();
    bgCtx.arc(cx, wallH, holeW * 0.55, Math.PI, 0, false);
    bgCtx.closePath();
    bgCtx.fill();
    bgCtx.stroke();

    // Lòng hang tối sâu
    bgCtx.fillStyle = '#0f172a';
    bgCtx.beginPath();
    bgCtx.arc(cx, wallH, holeW * 0.43, Math.PI, 0, false);
    bgCtx.closePath();
    bgCtx.fill();

    // Bụi cỏ 2 bên cửa hang
    for (let s = -1; s <= 1; s += 2) {
      const gx = cx + s * holeW * 0.52;
      bgCtx.fillStyle = '#4ade80';
      bgCtx.strokeStyle = '#1b2234';
      bgCtx.lineWidth = 2.2;
      bgCtx.beginPath();
      bgCtx.moveTo(gx - 6, wallH + 2);
      bgCtx.lineTo(gx - 2, wallH - 10);
      bgCtx.lineTo(gx + 2, wallH - 3);
      bgCtx.lineTo(gx + 6, wallH - 11);
      bgCtx.lineTo(gx + 9, wallH + 2);
      bgCtx.closePath();
      bgCtx.fill();
      bgCtx.stroke();
    }
  }
}

function resizeCanvas() {
  const rect = stageWrap.getBoundingClientRect();
  const w = Math.max(260, Math.floor(rect.width));
  const h = Math.max(280, Math.floor(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  state.width = w;
  state.height = h;
  state.dpr = dpr;

  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const fenceW = Math.max(12, Math.min(20, w * 0.028));
  const grassSide = Math.max(6, w * 0.012);
  const dividerW = Math.max(9, w * 0.02);
  const marginX = fenceW + grassSide;
  const laneW = (w - marginX * 2 - dividerW * (NUM_LANES - 1)) / NUM_LANES;
  const wallH = h * (HOLE_Y + 0.032);
  const laneLefts = [];
  const laneCenters = [];
  for (let i = 0; i < NUM_LANES; i++) {
    const lx = marginX + i * (laneW + dividerW);
    laneLefts.push(lx);
    laneCenters.push(lx + laneW * 0.5);
  }
  state.layout = { fenceW, grassSide, marginX, dividerW, laneW, wallH, laneLefts, laneCenters };

  refreshCanvasRect();
  buildBackgroundCache();
  state.needsRender = true;
}

function getLayout() {
  return state.layout;
}

function getLaneLeft(lane) {
  return state.layout.laneLefts[lane];
}

function getLaneCenter(lane) {
  return state.layout.laneCenters[lane];
}

function getMouseScreenPos(m) {
  const laneW = state.layout.laneW;
  const wobbleX = Math.sin(m.age * m.wobbleFreq) * laneW * m.wobbleAmp;
  return {
    x: state.layout.laneCenters[m.lane] + wobbleX,
    y: m.y * state.height,
    radius: Math.min(laneW * 0.34, 34) * m.radiusScale
  };
}
