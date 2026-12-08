'use strict';

/* -------------------------------------------------------------------
   6. BỘ SINH CHUỘT & NHỊP ĐỘ WAVE THEO 5 MỨC ĐỘ KHÓ
   ------------------------------------------------------------------- */
function pickMouseType(allowBomb = true) {
  const cfg = DIFFICULTIES[state.difficulty];
  const r = Math.random();
  let acc = 0;

  // Xử lý tỷ lệ Bom (ở Dễ nhất chỉ xuất hiện cực hiếm khi điểm cao)
  let bombRate = cfg.bombChance;
  if (cfg.lateBombThreshold > 0 && state.score >= cfg.lateBombThreshold) {
    bombRate = cfg.lateBombChance;
  }
  if (allowBomb && bombRate > 0) {
    acc += bombRate;
    if (r < acc) return 'bomb';
  }

  acc += cfg.goldChance;
  if (r < acc) return 'gold';

  acc += cfg.ninjaChance;
  if (r < acc) return 'ninja';

  return 'normal';
}

function isLaneSafeToSpawn(lane, type) {
  const minGap = type === 'bomb' ? 0.28 : 0.21;
  for (let i = 0; i < state.mice.length; i++) {
    const m = state.mice[i];
    if (m.lane !== lane) continue;
    const dist = m.y - HOLE_Y;
    const req = (m.type === 'bomb' || type === 'bomb') ? 0.29 : minGap;
    if (dist < req) return false;
    // Tránh chuột Ninja đè lên chuột Bom ngay vùng đập
    if (type === 'ninja' && m.type === 'bomb' && m.y < 0.62) return false;
    if (type === 'bomb' && m.type === 'normal' && m.y < 0.25) return false;
  }
  return true;
}

function spawnMouse(lane, type) {
  if (!isLaneSafeToSpawn(lane, type)) return false;
  const cfg = DIFFICULTIES[state.difficulty];

  // Mode Dùng chuột tốc độ giảm nhẹ 6% ở mức rất cao để di chuyển tay hợp lý nhưng vẫn siêu gay cấn
  const modeSpeedAdjust = state.controlMode === 'mouse' ? 0.94 : 1.0;

  let typeSpeed = 1.0;
  let radiusScale = 1.0;
  if (type === 'ninja') {
    typeSpeed = 1.45 + Math.random() * 0.14; // 1.45x - 1.59x
  } else if (type === 'gold') {
    typeSpeed = 1.22;
    radiusScale = 0.88;
  } else if (type === 'bomb') {
    typeSpeed = 0.96;
  }

  const jitter = 0.96 + Math.random() * 0.08;
  state.mice.push({
    lane,
    type,
    y: HOLE_Y + 0.015,
    speed: cfg.baseSpeed * modeSpeedAdjust * typeSpeed * jitter,
    radiusScale,
    animPhase: Math.random() * Math.PI * 2,
    wobbleAmp: type === 'gold' ? 0.11 : (type === 'ninja' ? 0.035 : 0.022),
    wobbleFreq: type === 'gold' ? 13 : 8.5,
    age: 0
  });

  // Hiệu ứng bụi cỏ bắn ra từ hang khi chuột chui ra (có cap chống lag)
  if (state.holePuffs.length >= MAX_HOLE_PUFFS) state.holePuffs.shift();
  state.holePuffs.push({
    lane,
    life: 0.24,
    maxLife: 0.24,
    isBomb: type === 'bomb'
  });
  return true;
}

function enqueueWave() {
  const cfg = DIFFICULTIES[state.difficulty];
  const roll = Math.random();

  // 1) Chuỗi ziczac / cầu thang 3-4 con (Trung bình trở lên)
  if (roll < cfg.patternChance * 0.55) {
    const dir = Math.random() < 0.5 ? 1 : -1;
    const startLane = dir === 1 ? 0 : 3;
    const count = (state.difficulty === 'extreme' || state.speedMult > 1.4) && Math.random() < 0.5 ? 4 : 3;
    const stepDelay = Math.max(0.115, 0.22 / state.speedMult);

    for (let i = 0; i < count; i++) {
      const lane = (startLane + i * dir + NUM_LANES) % NUM_LANES;
      const t = (i === count - 1 && cfg.ninjaChance > 0 && Math.random() < 0.35) ? 'ninja' : pickMouseType(i > 0);
      state.spawnQueue.push({ delay: i * stepDelay, lane, type: t });
    }
    return stepDelay * count + 0.15;
  }

  // 2) Nhịp đánh luân phiên 2 làn (ví dụ D-J-D hoặc F-K-F)
  if (roll < cfg.patternChance) {
    const l1 = Math.floor(Math.random() * 2);
    const l2 = 2 + Math.floor(Math.random() * 2);
    const stepDelay = Math.max(0.125, 0.23 / state.speedMult);
    const len = Math.random() < 0.45 ? 4 : 3;
    const seq = [l1, l2, l1, l2];

    for (let i = 0; i < len; i++) {
      state.spawnQueue.push({ delay: i * stepDelay, lane: seq[i], type: pickMouseType(false) });
    }
    return stepDelay * len + 0.14;
  }

  // 3) Ra 2 chuột song song (hoặc hơi so le nhẹ ở mode Dùng Chuột)
  if (roll < cfg.patternChance + cfg.doubleChance) {
    const pool = [0, 1, 2, 3];
    const l1 = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    const l2 = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    const t1 = pickMouseType(true);
    // Không ra 2 bom cùng lúc; 1 bom + 1 thường là bẫy cực hay!
    const t2 = t1 === 'bomb' ? (Math.random() < cfg.ninjaChance ? 'ninja' : 'normal') : pickMouseType(true);

    spawnMouse(l1, t1);
    if (state.controlMode === 'mouse') {
      state.spawnQueue.push({ delay: 0.08, lane: l2, type: t2 });
    } else {
      spawnMouse(l2, t2);
    }
    return 0.12;
  }

  // 4) Ra 1 chuột đơn
  const lane = Math.floor(Math.random() * NUM_LANES);
  const type = pickMouseType(true);
  if (!spawnMouse(lane, type)) {
    for (let alt = 1; alt < NUM_LANES; alt++) {
      if (spawnMouse((lane + alt) % NUM_LANES, type)) break;
    }
  }
  return 0;
}

/* -------------------------------------------------------------------
   7. XỬ LÝ ĐẬP CHUỘT CHO CẢ 2 CHẾ ĐỘ (BÀN PHÍM & DÙNG CHUỘT)
   ------------------------------------------------------------------- */
// Xử lý chung khi đập trúng 1 con chuột
function resolveMouseHit(target, impactX, impactY, laneIdxForFlash = -1) {
  const cfg = DIFFICULTIES[state.difficulty];
  const idx = state.mice.indexOf(target);
  if (idx !== -1) state.mice.splice(idx, 1);

  // Sóng xung kích ngay điểm đập (có cap)
  if (state.shockwaves.length >= MAX_SHOCKWAVES) state.shockwaves.shift();
  state.shockwaves.push({
    x: impactX, y: impactY,
    radius: 10, maxRadius: target.type === 'bomb' ? 92 : 52,
    color: target.type === 'bomb' ? '#ff3b30' : '#ffea00',
    life: 0.26, maxLife: 0.26
  });

  // --- TRƯỜNG HỢP ĐẬP TRÚNG BOM TNT ---
  if (target.type === 'bomb') {
    if (laneIdxForFlash >= 0) state.lanes[laneIdxForFlash].hitFlash = -0.45;
    state.combo = 0;
    state.prevComboTier = 1;
    state.damageFlash = 0.5;
    addShake(0.42, 14);
    sound.playBomb();

    spawnExplosion(impactX, impactY, 32);
    addPopup(impactX, impactY - 18, 'BÙM!! -1 ❤️', '#ff2e4c', 30, true, '#ff9800');
    damagePlayer('Bạn đập trúng Chuột Bom TNT nổ tung sân!');
    updateHUD();
    return;
  }

  // --- TRƯỜNG HỢP ĐẬP TRÚNG CHUỘT HỢP LỆ ---
  state.validHits++;
  state.whacked++;
  state.combo++;
  if (state.combo > state.maxCombo) state.maxCombo = state.combo;

  const cMult = getComboMultiplier(state.combo);
  if (cMult > state.prevComboTier) {
    state.prevComboTier = cMult;
    sound.playComboUp();
    addPopup(state.width * 0.5, state.height * 0.42, `🔥 COMBO x${cMult}! 🔥`, '#fff700', 32, true, '#ff2e63');
  }

  // Điểm gốc theo đề bài: Xám +10, Ninja +25, Vàng +50
  let basePts = 10;
  let popColor = '#ffe600';
  let burstBg = '#ff8800';
  let hitWord = COMIC_HITS[Math.floor(Math.random() * COMIC_HITS.length)];

  if (target.type === 'ninja') {
    basePts = 25;
    popColor = '#ff7b7b';
    burstBg = '#ffea00';
  } else if (target.type === 'gold') {
    basePts = 50;
    popColor = '#fff466';
    burstBg = '#22c55e';
    hitWord = 'VÀNG!';
  }

  const earned = Math.round(basePts * cfg.scoreMult * cMult);
  state.score += earned;

  if (state.score > state.highScore) {
    state.highScore = state.score;
    saveHighScore(state.highScore);
  }

  // Chuột Vàng hồi +1 tim nếu chưa đầy máu
  let healed = false;
  if (target.type === 'gold' && state.hearts < state.maxHearts) {
    state.hearts++;
    healed = true;
    state.healFlash = 0.36;
    renderHearts(state.hearts - 1);
  }

  const isSandal = state.weapon === 'sandal';
  if (target.type === 'gold') sound.playGolden(isSandal);
  else sound.playWhack(state.combo, target.type === 'ninja', isSandal);

  if (laneIdxForFlash >= 0) state.lanes[laneIdxForFlash].hitFlash = 0.22;
  addShake(0.11, target.type === 'ninja' ? 6.5 : 4.2);

  // Chuột bị đập bẹp dúm tại chỗ với mắt xoắn ốc & sao quay (có cap)
  if (state.squashed.length >= MAX_SQUASHED) state.squashed.shift();
  state.squashed.push({
    x: impactX,
    y: impactY,
    type: target.type,
    life: 0.46,
    maxLife: 0.46,
    starAngle: Math.random() * Math.PI * 2
  });

  spawnStarParticles(impactX, impactY, burstBg, target.type === 'gold' ? 16 : 10);

  if (healed) {
    addPopup(impactX, impactY - 46, '+1 ❤️ HỒI MÁU!', '#4ade80', 20, true, '#15803d');
  }
  const finalWord = isSandal && target.type !== 'gold' ? 'CHÁT!' : hitWord;
  addPopup(impactX, impactY - 16, `${finalWord} +${earned}`, popColor, target.type === 'normal' ? 22 : 25, true, burstBg);

  updateHUD();
}

// CHẾ ĐỘ 1: Đập theo cột bằng phím D - F - J - K
function triggerKeyboardLane(laneIndex) {
  if (state.screen !== 'playing' || state.controlMode !== 'keyboard') return;
  const laneObj = state.lanes[laneIndex];
  if (laneObj.stunTimer > 0) return;

  sound.unlock();
  const cfg = DIFFICULTIES[state.difficulty];
  state.totalSwings++;
  laneObj.swingTimer = laneObj.swingDur;

  const minY = HIT_CENTER_Y - cfg.hitWindowHalf;
  const maxY = HIT_CENTER_Y + cfg.hitWindowHalf;

  const candidates = state.mice.filter(m => m.lane === laneIndex && m.y >= minY && m.y <= maxY);
  const cx = getLaneCenter(laneIndex);
  const hitY = HIT_CENTER_Y * state.height;

  if (candidates.length === 0) {
    // ĐẬP HỤT!
    laneObj.stunTimer = cfg.missStun;
    laneObj.hitFlash = -0.22;
    state.combo = 0;
    state.prevComboTier = 1;
    sound.playMiss();
    addPopup(cx, hitY - 24, 'HỤT!', '#e5e7eb', 21, false, '#475569');
    spawnDust(cx, hitY, '#d9b382', 7);
    if (cfg.missStun > 0) flashKeyStun(laneIndex);
    updateHUD();
    return;
  }

  // Chọn con gần tâm Hit Zone nhất
  candidates.sort((a, b) => Math.abs(a.y - HIT_CENTER_Y) - Math.abs(b.y - HIT_CENTER_Y));
  const target = candidates[0];
  const pos = getMouseScreenPos(target);
  resolveMouseHit(target, pos.x, pos.y, laneIndex);
}

// CHẾ ĐỘ 2: Click chuột đập trực tiếp tại tọa độ (x, y)
function triggerMouseClickWhack(x, y) {
  if (state.screen !== 'playing' || state.controlMode !== 'mouse') return;
  if (state.cursor.stunTimer > 0) return;

  sound.unlock();
  const cfg = DIFFICULTIES[state.difficulty];
  state.cursor.x = x;
  state.cursor.y = y;
  state.cursor.visible = true;
  state.cursor.swingTimer = state.cursor.swingDur;
  state.totalSwings++;

  // Tìm con chuột nằm trong hitbox gần điểm click nhất
  let bestTarget = null;
  let bestDist = Infinity;

  for (let i = 0; i < state.mice.length; i++) {
    const m = state.mice[i];
    const pos = getMouseScreenPos(m);
    // Hitbox ưu ái hơn một chút cho chuột thường/vàng/ninja, chặt vừa phải cho bom để tránh oan
    const hitMult = m.type === 'bomb' ? Math.min(1.0, cfg.mouseHitboxMult * 0.85) : cfg.mouseHitboxMult;
    const hitRadius = pos.radius * 1.18 * hitMult + 8;
    const dx = x - pos.x;
    const dy = y - pos.y;
    const dist = Math.hypot(dx, dy);

    if (dist <= hitRadius && dist < bestDist) {
      bestDist = dist;
      bestTarget = m;
    }
  }

  if (!bestTarget) {
    // CLICK HỤT VÀO KHOẢNG TRỐNG!
    state.cursor.stunTimer = cfg.missStun;
    state.combo = 0;
    state.prevComboTier = 1;
    sound.playMiss();
    state.shockwaves.push({
      x, y, radius: 6, maxRadius: 34,
      color: 'rgba(255,255,255,0.7)', life: 0.18, maxLife: 0.18
    });
    addPopup(x, y - 22, 'HỤT!', '#e5e7eb', 21, false, '#475569');
    spawnDust(x, y, '#d9b382', 8);
    updateHUD();
    return;
  }

  const pos = getMouseScreenPos(bestTarget);
  resolveMouseHit(bestTarget, pos.x, pos.y, bestTarget.lane);
}

function damagePlayer(reason) {
  state.hearts = Math.max(0, state.hearts - 1);
  state.lastDamageReason = reason;
  renderHearts();
  if (state.hearts <= 0) {
    triggerGameOver();
  }
}

/* -------------------------------------------------------------------
   8. HIỆU ỨNG HẠT, CHỮ COMIC & RUNG MÀN HÌNH
   ------------------------------------------------------------------- */
function addShake(duration, power) {
  state.shakeTime = Math.max(state.shakeTime, duration);
  state.shakePower = Math.max(state.shakePower, power);
}

function addPopup(x, y, text, color, size, hasStar, starColor) {
  if (state.popups.length >= MAX_POPUPS) state.popups.shift();
  const clampedX = Math.max(70, Math.min(state.width - 70, x));
  const clampedY = Math.max(46, Math.min(state.height - 34, y));
  state.popups.push({
    x: clampedX,
    y: clampedY,
    vy: -65,
    text,
    color,
    size,
    hasStar,
    starColor: starColor || '#ff8800',
    life: 0.66,
    maxLife: 0.66,
    rot: (Math.random() - 0.5) * 0.22
  });
}

function pushParticle(pt) {
  if (state.particles.length >= MAX_PARTICLES) state.particles.shift();
  state.particles.push(pt);
}

function spawnStarParticles(x, y, mainColor, count) {
  const colors = [mainColor, '#ffffff', '#ffea00', '#ff5722'];
  for (let i = 0; i < count; i++) {
    const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
    const spd = 90 + Math.random() * 185;
    pushParticle({
      x, y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 35,
      size: 5 + Math.random() * 6,
      color: colors[i % colors.length],
      shape: i % 2 === 0 ? 'star' : 'circle',
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 14,
      life: 0.35 + Math.random() * 0.18,
      maxLife: 0.53,
      gravity: 340
    });
  }
}

function spawnExplosion(x, y, count) {
  const colors = ['#ff2e4c', '#ff7b00', '#ffea00', '#3f3f46', '#fb923c', '#ffffff'];
  const capped = Math.min(count, 24);
  for (let i = 0; i < capped; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 65 + Math.random() * 290;
    pushParticle({
      x, y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 40,
      size: 8 + Math.random() * 12,
      color: colors[i % colors.length],
      shape: i % 4 === 0 ? 'star' : 'smoke',
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 10,
      life: 0.45 + Math.random() * 0.30,
      maxLife: 0.75,
      gravity: 160
    });
  }
}

function spawnDust(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 40 + Math.random() * 95;
    pushParticle({
      x: x + (Math.random() - 0.5) * 16,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 30,
      size: 4 + Math.random() * 5,
      color,
      shape: 'circle',
      rot: 0, vRot: 0,
      life: 0.24 + Math.random() * 0.12,
      maxLife: 0.36,
      gravity: 120
    });
  }
}

/* -------------------------------------------------------------------
   9. VÒNG ĐỜI TRÒ CHƠI (BẮT ĐẦU, TẠM DỪNG, KẾT THÚC)
   ------------------------------------------------------------------- */
function startGame() {
  sound.unlock();
  sound.playUI();

  const cfg = DIFFICULTIES[state.difficulty];
  state.screen = 'playing';
  state.score = 0;
  state.highScore = loadHighScore();
  state.maxHearts = cfg.hearts;
  state.hearts = cfg.hearts;
  state.combo = 0;
  state.maxCombo = 0;
  state.prevComboTier = 1;
  state.whacked = 0;
  state.totalSwings = 0;
  state.validHits = 0;
  state.elapsed = 0;
  state.speedMult = 1.0;
  state.lastDamageReason = '';

  state.mice = [];
  state.squashed = [];
  state.popups = [];
  state.particles = [];
  state.shockwaves = [];
  state.holePuffs = [];
  state.spawnQueue = [];
  state.spawnTimer = 0.32;

  state.shakeTime = 0;
  state.damageFlash = 0;
  state.healFlash = 0;

  state.lanes.forEach((l, i) => {
    l.swingTimer = 0;
    l.stunTimer = 0;
    l.hitFlash = 0;
    l.held = false;
    keyButtons[i].classList.remove('pressed', 'stunned');
  });

  state.cursor.swingTimer = 0;
  state.cursor.stunTimer = 0;
  state.cursor.hoverTarget = null;

  startOverlay.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  gameOverOverlay.classList.add('hidden');
  btnPause.style.display = 'inline-flex';

  updateCanvasCursorClass();
  renderHearts();
  updateHUD();
  resizeCanvas();
}

function pauseGame() {
  if (state.screen !== 'playing') return;
  sound.playUI();
  state.screen = 'paused';
  pauseOverlay.classList.remove('hidden');
  updateCanvasCursorClass();
}

function resumeGame() {
  if (state.screen !== 'paused') return;
  sound.playUI();
  state.screen = 'playing';
  pauseOverlay.classList.add('hidden');
  updateCanvasCursorClass();
}

function openMenu() {
  sound.playUI();
  state.screen = 'menu';
  pauseOverlay.classList.add('hidden');
  gameOverOverlay.classList.add('hidden');
  startOverlay.classList.remove('hidden');
  btnPause.style.display = 'none';
  refreshConfigUI();
}

function triggerGameOver() {
  state.screen = 'gameover';
  state.gameOverStamp = performance.now();
  btnPause.style.display = 'none';
  updateCanvasCursorClass();
  sound.playGameOver();

  const prevBest = loadHighScore();
  const isNewRecord = state.score > 0 && state.score >= prevBest;
  if (state.score > prevBest) {
    saveHighScore(state.score);
    state.highScore = state.score;
  }

  const acc = state.totalSwings > 0
    ? Math.round((state.validHits / state.totalSwings) * 100)
    : 0;

  goScore.textContent = state.score.toLocaleString('vi-VN');
  goHigh.textContent = state.highScore.toLocaleString('vi-VN');
  goWhacked.textContent = state.whacked.toLocaleString('vi-VN');
  goMaxCombo.textContent = state.maxCombo;
  goAccuracy.textContent = acc + '%';
  goReason.textContent = state.lastDamageReason || 'Trò chơi kết thúc!';

  newRecordBanner.classList.toggle('hidden', !isNewRecord);
  refreshConfigUI();
  gameOverOverlay.classList.remove('hidden');
}

/* -------------------------------------------------------------------
   10. CẬP NHẬT LOGIC MỖI KHUNG HÌNH (60FPS DELTA TIME)
   ------------------------------------------------------------------- */
function update(dt) {
  if (state.screen !== 'playing') return;

  const cfg = DIFFICULTIES[state.difficulty];
  state.elapsed += dt;

  // Tăng tốc mượt dần theo thời gian sống sót & điểm số (dirty-check tránh ghi DOM 60 lần/giây!)
  const timeBoost = state.elapsed * cfg.rampPerSec;
  const scoreBoost = (state.score / 2500) * 0.14;
  state.speedMult = Math.min(cfg.maxSpeedMult, 1.0 + timeBoost + scoreBoost);
  const speedLabel = state.speedMult.toFixed(1) + 'x';
  if (speedLabel !== state.lastSpeedLabel) {
    state.lastSpeedLabel = speedLabel;
    hudSpeedText.textContent = speedLabel;
  }

  // Xử lý hàng đợi sinh chuột theo mẫu (ziczac, song song, nhịp)
  for (let i = state.spawnQueue.length - 1; i >= 0; i--) {
    const q = state.spawnQueue[i];
    q.delay -= dt;
    if (q.delay <= 0) {
      spawnMouse(q.lane, q.type);
      state.spawnQueue.splice(i, 1);
    }
  }

  // Bộ đếm sinh đợt chuột mới
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    const extraWait = enqueueWave();
    const scaledInt = Math.max(
      cfg.minInterval,
      cfg.baseInterval / Math.pow(state.speedMult, 0.85)
    );
    state.spawnTimer = scaledInt * (0.85 + Math.random() * 0.3) + extraWait;
  }

  // Vạch chạy thoát tùy thuộc chế độ điều khiển
  const escapeLimitY = state.controlMode === 'mouse' ? MOUSE_ESCAPE_LINE_Y + 0.035 : KEY_ESCAPE_Y;

  // Di chuyển chuột chạy từ trên xuống
  for (let i = state.mice.length - 1; i >= 0; i--) {
    const m = state.mice[i];
    m.age += dt;
    m.y += m.speed * state.speedMult * dt;
    m.animPhase += dt * (15 * state.speedMult);

    if (m.y >= escapeLimitY) {
      state.mice.splice(i, 1);
      // Chuột Xám & Chuột Ninja chạy thoát -> Mất 1 tim! (Bom & Vàng đi qua thì an toàn)
      if (m.type === 'normal' || m.type === 'ninja') {
        state.combo = 0;
        state.prevComboTier = 1;
        state.damageFlash = 0.36;
        state.lanes[m.lane].hitFlash = -0.35;
        addShake(0.24, 8);
        sound.playEscape();

        const lx = getLaneCenter(m.lane);
        addPopup(lx, state.height * 0.86, 'CHẠY MẤT! -1 ❤️', '#ff4757', 19, false, '#1a120b');
        damagePlayer(m.type === 'ninja'
          ? 'Chuột Ninja Đỏ lao quá nhanh đã tẩu thoát!'
          : 'Bạn đã để Chuột Xám chạy vượt qua vạch!');
        updateHUD();
        if (state.screen !== 'playing') return;
      }
    }
  }

  // Cập nhật trạng thái 4 làn búa
  for (let i = 0; i < NUM_LANES; i++) {
    const l = state.lanes[i];
    if (l.swingTimer > 0) l.swingTimer = Math.max(0, l.swingTimer - dt);
    if (l.stunTimer > 0) l.stunTimer = Math.max(0, l.stunTimer - dt);
    if (l.hitFlash > 0) l.hitFlash = Math.max(0, l.hitFlash - dt);
    else if (l.hitFlash < 0) l.hitFlash = Math.min(0, l.hitFlash + dt);
  }

  // Cập nhật búa con trỏ chuột & kiểm tra hover target (Mode Dùng Chuột)
  if (state.cursor.swingTimer > 0) state.cursor.swingTimer = Math.max(0, state.cursor.swingTimer - dt);
  if (state.cursor.stunTimer > 0) state.cursor.stunTimer = Math.max(0, state.cursor.stunTimer - dt);

  if (state.controlMode === 'mouse' && state.cursor.visible) {
    let hovered = null;
    let minD = Infinity;
    for (let i = 0; i < state.mice.length; i++) {
      const m = state.mice[i];
      const pos = getMouseScreenPos(m);
      const hitMult = m.type === 'bomb' ? Math.min(1.0, cfg.mouseHitboxMult * 0.85) : cfg.mouseHitboxMult;
      const d = Math.hypot(state.cursor.x - pos.x, state.cursor.y - pos.y);
      if (d <= pos.radius * 1.18 * hitMult + 8 && d < minD) {
        minD = d;
        hovered = m;
      }
    }
    state.cursor.hoverTarget = hovered;
  } else {
    state.cursor.hoverTarget = null;
  }

  // Cập nhật chuột bị đập bẹp, bụi hang, sóng xung kích, hạt & chữ comic
  for (let i = state.squashed.length - 1; i >= 0; i--) {
    const s = state.squashed[i];
    s.life -= dt;
    s.starAngle += dt * 11;
    if (s.life <= 0) state.squashed.splice(i, 1);
  }

  for (let i = state.holePuffs.length - 1; i >= 0; i--) {
    state.holePuffs[i].life -= dt;
    if (state.holePuffs[i].life <= 0) state.holePuffs.splice(i, 1);
  }

  for (let i = state.shockwaves.length - 1; i >= 0; i--) {
    const sw = state.shockwaves[i];
    sw.life -= dt;
    const p = 1 - sw.life / sw.maxLife;
    sw.radius = 8 + (sw.maxRadius - 8) * p;
    if (sw.life <= 0) state.shockwaves.splice(i, 1);
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += pt.gravity * dt;
    pt.rot += pt.vRot * dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }

  for (let i = state.popups.length - 1; i >= 0; i--) {
    const p = state.popups[i];
    p.life -= dt;
    p.y += p.vy * dt;
    p.vy *= 0.93;
    if (p.life <= 0) state.popups.splice(i, 1);
  }

  if (state.shakeTime > 0) {
    state.shakeTime = Math.max(0, state.shakeTime - dt);
    if (state.shakeTime === 0) state.shakePower = 0;
  }
  if (state.damageFlash > 0) state.damageFlash = Math.max(0, state.damageFlash - dt);
  if (state.healFlash > 0) state.healFlash = Math.max(0, state.healFlash - dt);
}
