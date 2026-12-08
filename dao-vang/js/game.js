'use strict';

/* =======================================================================
   4. STAGE GENERATOR
   ======================================================================= */
function computeTargetForStage(stageNum, prevTarget) {
  if (stageNum === 1) return 650;
  return prevTarget + 700 + (stageNum - 1) * 260;
}

function spawnItemNonOverlapping(type, minY, maxY, minX = 56, maxX = W - 56) {
  const def = ITEM_DEFS[type];
  for (let attempt = 0; attempt < 65; attempt++) {
    const x = minX + Math.random() * (maxX - minX);
    const y = minY + Math.random() * (maxY - minY);
    if (Math.hypot(x - ANCHOR_X, y - ANCHOR_Y) < 120) continue;

    let overlap = false;
    for (const it of state.items) {
      if (Math.hypot(x - it.x, y - it.y) < it.radius + def.radius + 14) {
        overlap = true;
        break;
      }
    }
    if (!overlap) {
      const item = {
        type,
        x,
        y,
        radius: def.radius,
        value: def.value,
        weight: def.weight,
        valuable: !!def.valuable,
        isJewelry: !!def.isJewelry,
        isMystery: !!def.isMystery,
        isShock: !!def.isShock,
        isJunk: !!def.isJunk,
        isPoop: !!def.isPoop,
        mobile: !!def.mobile,
        speed: def.speed ? def.speed * (1 + Math.min(0.45, (state.stage - 1) * 0.05)) : 0,
        dir: Math.random() < 0.5 ? 1 : -1,
        minX: Math.max(50, x - 145),
        maxX: Math.min(W - 50, x + 145),
        rot: (Math.random() - 0.5) * 0.25,
        phase: Math.random() * Math.PI * 2,
        alive: true
      };
      state.items.push(item);
      return item;
    }
  }
  return null;
}

function generateStage(stageNum) {
  state.items = [];
  state.particles = [];
  state.starbursts = [];
  state.popups = [];
  state.smoke = [];
  state.sandalThrow = null;
  state.shockTimer = 0;
  state.singedTimer = 0;
  state.stageClearDelay = 0;
  state.timeLeft = stageNum === 1 ? 65 : 60;
  state.lastWholeSecond = Math.ceil(state.timeLeft);
  state.claw = {
    mode: 'swing',
    angle: 0,
    swingDir: 1,
    swingSpeed: Math.min(2.05, 1.48 + (stageNum - 1) * 0.06),
    length: CLAW_BASE_LEN,
    caught: null,
    winchRot: 0
  };
  state.heroMood = state.buffs.redbull ? 'power' : 'normal';
  state.heroMoodTimer = 0;

  const pool = [];
  if (stageNum === 1) {
    pool.push(
      ['piggyBig', 385, 545],
      ['piggyBig', 385, 545],
      ['cashStack', 275, 455],
      ['cashStack', 275, 455],
      ['cashStack', 255, 430],
      ['goldRing', 360, 545],
      ['coin5k', 210, 345],
      ['coin5k', 210, 345],
      ['coin5k', 225, 360],
      ['mysteryBox', 270, 465],
      ['poopBig', 330, 505],
      ['poopMed', 235, 385],
      ['oldSandal', 215, 345]
    );
  } else {
    const piggies = Math.min(4, 2 + Math.floor(stageNum / 2));
    const cash = 3 + (stageNum % 2);
    const coins = 3;
    const rings = Math.min(3, 1 + Math.floor(stageNum / 2));
    const watches = stageNum >= 3 ? Math.min(3, Math.floor((stageNum - 1) / 2)) : 0;
    const rats = Math.min(3, 1 + Math.floor(stageNum / 3));
    const chickens = stageNum >= 2 ? Math.min(2, Math.floor(stageNum / 2)) : 0;
    const boxes = Math.min(3, 1 + (stageNum >= 4 ? 1 : 0));
    const volts = stageNum >= 2 ? Math.min(3, 1 + Math.floor(stageNum / 3)) : 0;
    const poopBigs = Math.min(3, 1 + Math.floor(stageNum / 2));
    const poopMeds = 2;
    const concretes = stageNum >= 2 ? Math.min(2, Math.floor(stageNum / 2)) : 0;
    const sandalsJunk = 1;

    for (let i = 0; i < watches; i++) pool.push(['watchLux', 415, 555]);
    for (let i = 0; i < rings; i++) pool.push(['goldRing', 345, 545]);
    for (let i = 0; i < piggies; i++) pool.push(['piggyBig', 375, 545]);
    for (let i = 0; i < rats; i++) pool.push(['ratGold', 275 + i * 75, 335 + i * 75]);
    for (let i = 0; i < chickens; i++) pool.push(['chicken', 210 + i * 70, 265 + i * 70]);
    for (let i = 0; i < cash; i++) pool.push(['cashStack', 255, 465]);
    for (let i = 0; i < boxes; i++) pool.push(['mysteryBox', 255, 470]);
    for (let i = 0; i < coins; i++) pool.push(['coin5k', 205, 355]);
    for (let i = 0; i < volts; i++) pool.push(['voltBox', 270, 465]);
    for (let i = 0; i < poopBigs; i++) pool.push(['poopBig', 305, 520]);
    for (let i = 0; i < concretes; i++) pool.push(['concrete', 320, 520]);
    for (let i = 0; i < poopMeds; i++) pool.push(['poopMed', 220, 395]);
    for (let i = 0; i < sandalsJunk; i++) pool.push(['oldSandal', 215, 345]);
  }

  for (const [type, minY, maxY] of pool) {
    spawnItemNonOverlapping(type, minY, maxY);
  }

  const needed = Math.max(400, state.target - state.money);
  let totalVal = state.items.reduce((s, it) => s + (it.isMystery ? 300 : it.value), 0);
  let guard = 0;
  while (totalVal < needed * 1.95 && guard < 8) {
    const extra = spawnItemNonOverlapping(guard % 2 === 0 ? 'goldRing' : 'piggyBig', 345, 545);
    if (extra) totalVal += extra.value;
    guard++;
  }

  updateHUD();
  renderBuffChips();
}

/* =======================================================================
   5. HUD & EFFECT HELPERS
   ======================================================================= */
function formatMoney(n) {
  return Math.floor(n).toLocaleString('en-US') + 'k';
}

function updateHUD() {
  stagePill.textContent = 'MÀN ' + state.stage;
  hudMoney.textContent = formatMoney(state.money);
  hudTarget.textContent = formatMoney(state.target);
  hudTarget.classList.toggle('reached', state.money >= state.target);

  const sec = Math.max(0, Math.ceil(state.timeLeft));
  hudTime.textContent = sec + 's';
  hudTime.classList.toggle('danger', sec <= 10 && state.phase === 'playing');

  hudSandal.textContent = state.sandals;
  hudBest.textContent = formatMoney(state.best);

  const canThrowSandal =
    state.phase === 'playing' &&
    state.sandals > 0 &&
    state.claw.mode === 'retract' &&
    state.claw.caught !== null &&
    !state.sandalThrow &&
    state.shockTimer <= 0;
  btnSandal.disabled = !canThrowSandal;
  btnSandal.classList.toggle('ready-glow', canThrowSandal && state.claw.caught.isJunk);
}

function renderBuffChips() {
  const chips = [];
  if (state.buffs.redbull) chips.push('🧋 Trà sữa x2');
  if (state.buffs.loupe) chips.push('🔍 Vàng +60%');
  if (state.buffs.luckyEnv) chips.push('🧧 Lì Xì Hên');
  if (state.buffs.laser) chips.push('🔴 Đèn Laser');
  buffsStrip.innerHTML = chips.map(c => `<div class="buff-chip">${c}</div>`).join('');
}

function hideAllOverlays() {
  overlayMenu.classList.add('hidden');
  overlayPause.classList.add('hidden');
  overlayShop.classList.add('hidden');
  overlayGameOver.classList.add('hidden');
}

function addPopup(x, y, text, color = '#fff04d', big = false) {
  state.popups.push({ x, y, text, color, big, life: 1.35, maxLife: 1.35 });
}

function addStarburst(x, y, text, fill = '#ffe600', textCol = '#dc2626') {
  state.starbursts.push({ x, y, text, fill, textCol, life: 0.62, maxLife: 0.62 });
}

function spawnParticles(x, y, color, count = 14, speed = 165) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = speed * (0.35 + Math.random() * 0.85);
    state.particles.push({
      x, y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 45,
      r: 3 + Math.random() * 5,
      color,
      life: 0.45 + Math.random() * 0.4,
      maxLife: 0.85
    });
  }
}

function triggerShake(duration = 0.3, mag = 8) {
  state.shakeTime = Math.max(state.shakeTime, duration);
  state.shakeMag = Math.max(state.shakeMag, mag);
}

/* =======================================================================
   6. GAMEPLAY ACTIONS (SHOOT, THROW DÉP TỔ ONG, ELECTROCUTE, COLLECT)
   ======================================================================= */
function startNewGame() {
  audio.unlock();
  audio.playBuy();
  state.stage = 1;
  state.money = 0;
  state.target = computeTargetForStage(1, 0);
  state.sandals = 2;
  state.buffs = { redbull: false, luckyEnv: false, loupe: false, laser: false };
  state.phase = 'playing';
  hideAllOverlays();
  generateStage(1);
}

function shootClaw() {
  if (state.phase !== 'playing' || state.shockTimer > 0) return;
  if (state.claw.mode !== 'swing') return;
  audio.playShoot();
  state.claw.mode = 'extend';
}

function throwSandal() {
  if (state.phase !== 'playing' || state.shockTimer > 0) return;
  if (state.sandals <= 0) return;
  if (state.claw.mode !== 'retract' || !state.claw.caught || state.sandalThrow) return;

  state.sandals--;
  state.sandalThrow = { t: 0, duration: 0.21 };
  audio.playSandalThrow();
  updateHUD();
}

function triggerVoltShock(voltBox) {
  if (!voltBox.alive) return;
  voltBox.alive = false;
  audio.playElectrocute();
  triggerShake(0.62, 11);
  state.shockTimer = 0.68;
  state.singedTimer = 2.4;
  state.shockSource = { x: voltBox.x, y: voltBox.y };
  state.flashAlpha = 0.55;
  state.flashColor = '#7df9ff';

  spawnParticles(voltBox.x, voltBox.y, '#38e8ff', 22, 230);
  spawnParticles(voltBox.x, voltBox.y, '#fff04d', 18, 190);
  addStarburst(voltBox.x, voltBox.y, 'TÊ TÁI!', '#38e8ff', '#1b2234');
  addPopup(ANCHOR_X - 40, GROUND_Y - 58, '⚡ GIẬT LỘ XƯƠNG!', '#fff04d', true);

  // Zap nearby items in a 132px electric radius
  const blastR = 132;
  for (const other of state.items) {
    if (!other.alive || other === voltBox) continue;
    if (Math.hypot(other.x - voltBox.x, other.y - voltBox.y) <= blastR + other.radius) {
      other.alive = false;
      spawnParticles(other.x, other.y, '#fff04d', 8, 130);
    }
  }
}

function collectCaughtItem(item) {
  if (!item) return;

  if (item.isMystery) {
    const luck = state.buffs.luckyEnv;
    const roll = Math.random();
    if (roll < 0.25 && !state.buffs.redbull) {
      state.buffs.redbull = true;
      state.heroMood = 'power';
      state.heroMoodTimer = 2.0;
      renderBuffChips();
      audio.playCollect(600);
      addPopup(ANCHOR_X, GROUND_Y - 46, '🧋 Trà sữa TỨC THÌ!', '#38bdf8', true);
    } else if (roll < 0.48 && state.sandals < 5) {
      state.sandals++;
      const bonus = luck ? 260 : 140;
      state.money += bonus;
      state.heroMood = 'happy';
      state.heroMoodTimer = 1.4;
      audio.playCollect(550);
      addPopup(ANCHOR_X, GROUND_Y - 46, `🩴 +1 DÉP & +${bonus}k!`, '#fbbf24', true);
    } else {
      const minCash = luck ? 420 : 180;
      const maxCash = luck ? 950 : 720;
      const cash = Math.round((minCash + Math.random() * (maxCash - minCash)) / 10) * 10;
      state.money += cash;
      state.heroMood = 'happy';
      state.heroMoodTimer = 1.4;
      audio.playCollect(cash);
      addPopup(ANCHOR_X, GROUND_Y - 46, `📦 TÚI MÙ: +${cash}k!`, '#76ff03', true);
    }
  } else if (item.isPoop) {
    state.money += item.value;
    audio.playCollect(item.value);
    state.heroMood = 'gross';
    state.heroMoodTimer = 1.6;
    spawnParticles(ANCHOR_X, GROUND_Y - 12, '#84cc16', 10, 110);
    addPopup(ANCHOR_X, GROUND_Y - 46, `💩 EO ÔI THỐI QUÁ! (+${item.value}k)`, '#bef264', true);
  } else {
    let earned = item.value;
    if (item.isJewelry && state.buffs.loupe) {
      earned = Math.round(earned * 1.6);
    }
    state.money += earned;
    audio.playCollect(earned);
    if (earned >= 200) {
      state.heroMood = 'happy';
      state.heroMoodTimer = 1.3;
      spawnParticles(ANCHOR_X, GROUND_Y - 15, '#ffe600', 14, 140);
    }
    addPopup(
      ANCHOR_X,
      GROUND_Y - 42,
      `+${earned}k`,
      earned >= 500 ? '#ffeb3b' : earned >= 100 ? '#76ff03' : '#e2e8f0',
      earned >= 400
    );
  }

  if (state.money > state.best) {
    state.best = state.money;
    saveBest(state.best);
  }
  updateHUD();

  const hasValuablesLeft = state.items.some(it => it.alive && it.valuable);
  if (!hasValuablesLeft && state.money >= state.target) {
    const timeBonus = Math.ceil(state.timeLeft) * 8;
    if (timeBonus > 0) {
      state.money += timeBonus;
      if (state.money > state.best) {
        state.best = state.money;
        saveBest(state.best);
      }
      addPopup(ANCHOR_X, 230, `🔥 DỌN SẠCH NGÕ! +${timeBonus}k`, '#38bdf8', true);
    }
    state.stageClearDelay = 0.85;
  }
}

function finishStageCheck() {
  if (state.money >= state.target) openShop();
  else triggerGameOver();
}

function triggerGameOver() {
  state.phase = 'gameover';
  audio.playGameOver();
  const deficit = Math.max(0, state.target - state.money);
  gameOverReason.textContent =
    `Còn thiếu ${formatMoney(deficit)} nữa mới đủ qua Màn ${state.stage}! Đừng gắp cục shit nữa nha!`;
  endStage.textContent = state.stage;
  endMoney.textContent = formatMoney(state.money);
  endBest.textContent = formatMoney(state.best);
  hideAllOverlays();
  overlayGameOver.classList.remove('hidden');
  updateHUD();
}

/* =======================================================================
   7. TẠP HÓA BÀ TƯ (SHOP BETWEEN STAGES)
   ======================================================================= */
function openShop() {
  state.phase = 'shop';
  audio.playStageClear();

  const nextStageNum = state.stage + 1;
  const nextTarget = computeTargetForStage(nextStageNum, state.target);
  state.buffs = { redbull: false, luckyEnv: false, loupe: false, laser: false };
  renderBuffChips();

  const scale = 1 + (state.stage - 1) * 0.14;
  const r10 = v => Math.round(v / 10) * 10;

  state.shopItems = [
    {
      id: 'sandal',
      icon: '🩴',
      name: 'Dép Tông Lào Vàng',
      desc: 'Ném đập nát Cục Shit / Bê Tông nặng khi đang kéo! (Tối đa 5)',
      price: r10(110 * scale),
      bought: false
    },
    {
      id: 'redbull',
      icon: '🧋',
      name: 'Trà sữa Tăng Lực',
      desc: 'Kéo Heo Đất & đồ nặng nhanh gấp 2 lần suốt màn sau!',
      price: r10(210 * scale),
      bought: false
    },
    {
      id: 'loupe',
      icon: '🔍',
      name: 'Kính Lúp Tiệm Vàng',
      desc: 'Nhẫn Vàng, Đồng Hồ & Chuột Ôm Vàng bán đắt hơn +60%!',
      price: r10(240 * scale),
      bought: false
    },
    {
      id: 'luckyEnv',
      icon: '🧧',
      name: 'Bao Lì Xì Hên Xui',
      desc: 'Khui Hộp Túi Mù (?) màn sau toàn trúng tiền khủng!',
      price: r10(150 * scale),
      bought: false
    },
    {
      id: 'laser',
      icon: '🔴',
      name: 'Đèn Laser Ngắm Chuẩn',
      desc: 'Chiếu tia laser đỏ dài giúp gắp chuẩn không trượt phát nào!',
      price: r10(170 * scale),
      bought: false
    }
  ];

  shopStageBanner.textContent = `🎉 QUA MÀN ${state.stage} NGON Ơ!`;
  merchantSpeech.textContent =
    '"Mới trúng đậm hả cháu? Sắm đôi Dép Tông Lào vàng phòng gắp trúng cục shit màn sau nha!"';
  shopNextTarget.textContent = `Chỉ tiêu Màn ${nextStageNum}: ${formatMoney(nextTarget)}`;
  renderShop();

  hideAllOverlays();
  overlayShop.classList.remove('hidden');
  updateHUD();
}

function renderShop() {
  shopMoney.textContent = formatMoney(state.money);
  shopGrid.innerHTML = '';

  state.shopItems.forEach((item, idx) => {
    const isMaxSandal = item.id === 'sandal' && state.sandals >= 5;
    const disabled = item.bought || isMaxSandal || state.money < item.price;

    const card = document.createElement('div');
    card.className = 'shop-item' + (item.bought || isMaxSandal ? ' sold' : '');
    card.innerHTML = `
      <div class="shop-ico">${item.icon}</div>
      <div class="shop-name">${item.name}</div>
      <div class="shop-desc">${item.desc}</div>
      <button class="shop-buy-btn soft-shadow" data-idx="${idx}" ${disabled ? 'disabled' : ''}>
        ${item.bought ? 'ĐÃ MUA ✓' : isMaxSandal ? 'ĐẦY TÚI (5)' : formatMoney(item.price)}
      </button>
    `;
    shopGrid.appendChild(card);
  });

  shopGrid.querySelectorAll('.shop-buy-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      buyShopItem(state.shopItems[parseInt(btn.dataset.idx, 10)]);
    });
  });
}

function buyShopItem(item) {
  if (!item || item.bought) return;
  if (item.id === 'sandal' && state.sandals >= 5) return;
  if (state.money < item.price) {
    audio.playError();
    merchantSpeech.textContent = '"Cháu ơi thiếu tiền rồi! Mua món khác hoặc đi gắp tiếp nha!"';
    return;
  }

  state.money -= item.price;
  audio.playBuy();

  if (item.id === 'sandal') {
    state.sandals++;
    merchantSpeech.textContent = `"Dép Tông Lào vàng chính hãng đây! Cháu đang có ${state.sandals} chiếc sẵn sàng ném!"`;
  } else {
    item.bought = true;
    state.buffs[item.id] = true;
    const quotes = {
      redbull: '"Làm lon Trà sữa này là tay khỏe như lực sĩ, kéo heo đất vù vù!"',
      loupe: '"Có kính lúp tiệm vàng rồi, nhẫn với đồng hồ màn sau bán hời lắm!"',
      luckyEnv: '"Bà chúc cháu mở Hộp Túi Mù toàn trúng cọc 500k nha!"',
      laser: '"Đèn laser gắn cần cẩu xịn chưa kìa, ngắm phát nào dính phát đó!"'
    };
    merchantSpeech.textContent = quotes[item.id] || '"Cảm ơn cháu mở hàng nha!"';
  }

  renderShop();
  updateHUD();
  renderBuffChips();
}

function startNextStage() {
  audio.unlock();
  audio.playShoot();
  state.stage++;
  state.target = computeTargetForStage(state.stage, state.target);
  state.phase = 'playing';
  hideAllOverlays();
  generateStage(state.stage);
}

/* =======================================================================
   8. PHYSICS & UPDATE LOOP
   ======================================================================= */
function getClawTip() {
  return {
    x: ANCHOR_X + Math.sin(state.claw.angle) * state.claw.length,
    y: ANCHOR_Y + Math.cos(state.claw.angle) * state.claw.length
  };
}

function update(dt) {
  state.elapsed += dt;

  // Clouds drift continuously
  for (const c of state.clouds) {
    c.x += c.v * dt;
    if (c.x > W + 85) c.x = -85;
  }

  if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
  if (state.flashAlpha > 0) state.flashAlpha = Math.max(0, state.flashAlpha - dt * 2.4);

  // Particles, comic starbursts, smoke & popups
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt;
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.starbursts.length - 1; i >= 0; i--) {
    state.starbursts[i].life -= dt;
    if (state.starbursts[i].life <= 0) state.starbursts.splice(i, 1);
  }
  for (let i = state.popups.length - 1; i >= 0; i--) {
    state.popups[i].y -= 42 * dt;
    state.popups[i].life -= dt;
    if (state.popups[i].life <= 0) state.popups.splice(i, 1);
  }
  for (let i = state.smoke.length - 1; i >= 0; i--) {
    const sm = state.smoke[i];
    sm.x += sm.vx * dt; sm.y += sm.vy * dt; sm.r += 10 * dt; sm.life -= dt;
    if (sm.life <= 0) state.smoke.splice(i, 1);
  }

  if (state.phase !== 'playing') return;

  if (state.stageClearDelay > 0) {
    state.stageClearDelay -= dt;
    if (state.stageClearDelay <= 0) openShop();
    return;
  }

  // Countdown timer
  state.timeLeft -= dt;
  const wholeSec = Math.ceil(state.timeLeft);
  if (wholeSec !== state.lastWholeSecond) {
    state.lastWholeSecond = wholeSec;
    if (wholeSec <= 10 && wholeSec > 0) audio.playTickUrgent();
    updateHUD();
  }
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    updateHUD();
    finishStageCheck();
    return;
  }

  // Electrocution freeze flicker (flappy-boy X-ray shock!)
  if (state.shockTimer > 0) {
    state.shockTimer -= dt;
    if (Math.random() < 0.35) {
      state.flashAlpha = 0.22;
      state.flashColor = Math.random() < 0.5 ? '#fff04d' : '#38e8ff';
    }
    if (state.shockTimer <= 0) {
      state.shockSource = null;
    }
    return;
  }

  // Rising smoke from singed afro hair after shock
  if (state.singedTimer > 0) {
    state.singedTimer -= dt;
    if (Math.random() < 0.32) {
      state.smoke.push({
        x: ANCHOR_X - 42 + (Math.random() - 0.5) * 16,
        y: GROUND_Y - 58,
        vx: (Math.random() - 0.5) * 20,
        vy: -42 - Math.random() * 25,
        r: 5 + Math.random() * 5,
        life: 0.6,
        maxLife: 0.6
      });
    }
  }

  if (state.heroMoodTimer > 0) {
    state.heroMoodTimer -= dt;
    if (state.heroMoodTimer <= 0) {
      state.heroMood = state.buffs.redbull ? 'power' : 'normal';
    }
  }

  // Update moving rats & chickens
  for (const it of state.items) {
    if (!it.alive || !it.mobile || state.claw.caught === it) continue;
    it.x += it.dir * it.speed * dt;
    if (it.x < it.minX) { it.x = it.minX; it.dir = 1; }
    else if (it.x > it.maxX) { it.x = it.maxX; it.dir = -1; }
  }

  // Flying spinning Dép Tổ Ong animation!
  if (state.sandalThrow) {
    state.sandalThrow.t += dt;
    if (state.sandalThrow.t >= state.sandalThrow.duration) {
      state.sandalThrow = null;
      const tip = getClawTip();
      const wasPoop = state.claw.caught && state.claw.caught.isPoop;
      if (state.claw.caught) {
        state.claw.caught.alive = false;
        state.claw.caught = null;
      }
      audio.playSandalSlap();
      triggerShake(0.28, 8);
      spawnParticles(tip.x, tip.y, wasPoop ? '#854d0e' : '#94a3b8', 22, 220);
      spawnParticles(tip.x, tip.y, '#fef08a', 14, 170);
      addStarburst(tip.x, tip.y, wasPoop ? 'CHÁT!!' : 'BỐP!!', '#ffe600', '#dc2626');
      state.heroMood = state.buffs.redbull ? 'power' : 'normal';
      updateHUD();
    }
    return;
  }

  // Claw state machine
  const claw = state.claw;
  if (claw.mode === 'swing') {
    claw.angle += claw.swingDir * claw.swingSpeed * dt;
    if (claw.angle > MAX_SWING_ANGLE) { claw.angle = MAX_SWING_ANGLE; claw.swingDir = -1; }
    else if (claw.angle < -MAX_SWING_ANGLE) { claw.angle = -MAX_SWING_ANGLE; claw.swingDir = 1; }
  } else if (claw.mode === 'extend') {
    claw.length += 565 * dt;
    claw.winchRot += 12 * dt;
    const tip = getClawTip();

    for (const it of state.items) {
      if (!it.alive) continue;
      if (Math.hypot(tip.x - it.x, tip.y - it.y) <= it.radius + 11) {
        if (it.isShock) {
          triggerVoltShock(it);
          claw.mode = 'retract';
          claw.caught = null;
        } else {
          claw.caught = it;
          claw.mode = 'retract';
          audio.playGrab(it);
          spawnParticles(it.x, it.y, it.isPoop ? '#a3e635' : '#ffffff', 8, 95);
          if (it.isPoop) {
            state.heroMood = 'gross';
            state.heroMoodTimer = 99;
          } else if (it.weight >= 3.0 && !state.buffs.redbull) {
            state.heroMood = 'strain';
            state.heroMoodTimer = 99;
          }
          updateHUD();
        }
        break;
      }
    }

    if (claw.mode === 'extend' && (tip.x < 18 || tip.x > W - 18 || tip.y > H - 14)) {
      claw.mode = 'retract';
      audio.playTone(230, 170, 0.08, 'triangle', 0.08);
    }
  } else if (claw.mode === 'retract') {
    let pullSpeed = 630;
    let isHeavy = false;
    if (claw.caught) {
      const boost = state.buffs.redbull ? 2.15 : 1.0;
      pullSpeed = Math.min(545, Math.max(76, (560 / claw.caught.weight) * boost));
      isHeavy = claw.caught.weight >= 3.0 && !state.buffs.redbull;
      audio.playReelTick(isHeavy);
    }

    claw.length -= pullSpeed * dt;
    claw.winchRot -= (pullSpeed / 40) * dt;

    if (claw.caught) {
      const tip = getClawTip();
      claw.caught.x = tip.x + Math.sin(claw.angle) * (claw.caught.radius * 0.55);
      claw.caught.y = tip.y + Math.cos(claw.angle) * (claw.caught.radius * 0.55);
    }

    if (claw.length <= CLAW_BASE_LEN) {
      claw.length = CLAW_BASE_LEN;
      claw.mode = 'swing';
      if (claw.caught) {
        const item = claw.caught;
        item.alive = false;
        claw.caught = null;
        if (state.heroMood === 'strain' || state.heroMood === 'gross') {
          state.heroMood = state.buffs.redbull ? 'power' : 'normal';
          state.heroMoodTimer = 0;
        }
        collectCaughtItem(item);
      }
      updateHUD();
    }
  }
}
