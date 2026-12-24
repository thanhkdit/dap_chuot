'use strict';

/* =========================================================================
   KHU VƯỜN TRÊN MÂY — CORE GAMEPLAY LOGIC, ANIMATION SYSTEMS & SIMULATION
   Capped particle/FX pools, spring camera, Bezier flying rewards, weather,
   bugs/critters, crafting queues, balloon orders, pot enchanting & quests
   ========================================================================= */
const GardenGame = (function () {
  const CFG = KVTM_CONFIG;
  const ST = GardenState;
  const AU = GardenAudio;

  // Layout constants in virtual canvas space (1120 x 660)
  // 6 pots arranged symmetrically around the central Giant Beanstalk (x=560)
  const SLOT_XS = [165, 305, 445, 675, 815, 955];
  const FOCUS_FLOOR_SCREEN_Y = 472;

  // Interactive sky landmark hitboxes (screen-space virtual coords)
  const LANDMARKS = {
    workshop: { x: 136, y: 108, r: 68 },
    balloon:  { x: 966, y: 112, r: 72 },
    mascot:   { x: 58,  y: 446, r: 44 }
  };

  // Visual & animated world entities (strictly capped for rock-solid 60FPS)
  const fx = {
    time: 0,
    cameraY: 0,
    targetCameraY: 0,
    cameraVel: 0,
    shakeTime: 0,
    shakeMag: 0,
    harvestCombo: 0,
    comboTimer: 0,
    plantCombo: 0,
    waterCombo: 0,

    // Capped pools
    particles: [],       // max 150
    flyers: [],          // max 48 (Quadratic Bezier items flying to HUD)
    popups: [],          // max 28
    starbursts: [],      // max 10
    waterCans: [],       // max 8
    flipFlops: [],       // max 6
    critters: [],        // max 9 (interactive glowing bugs/butterflies)
    loots: [],           // max 26 (falling coins, fairy dust parachutes & dew drops!)
    lootCombo: 0,
    lootComboTimer: 0,
    wateringHold: null,  // { floorIdx, slotIdx, startWater, holdTime }
    crow: null,          // active Crow Thief mini-boss event
    crowSpawnTimer: 18,
    feverLootTimer: 0,
    rainDrops: [],       // max 70
    shootingStars: [],   // max 5
    ambientClouds: [],   // 9 parallax background clouds
    ambientBirds: [],    // 4 distant swallows
    ambientBees: [],     // up to 6 helper bees

    // Helper rain cloud actor
    helperCloud: {
      active: false,
      x: 160,
      y: 260,
      targetX: 160,
      targetFloor: 0,
      targetSlot: -1,
      wateringTime: 0,
      cooldown: 6
    },

    // Mascot Tý Tóc Dựng state
    mascot: {
      mood: 'happy',    // happy | cheer | alert | slap
      moodTimer: 0,
      speech: '',
      speechTimer: 0,
      hop: 0
    },

    // Balloon animation state
    balloon: {
      departTimer: 0,   // > 0 when flying up after order delivery
      offsetY: 0,
      bobPhase: 0
    },

    // Spawners
    bugSpawnTimer: 5.5,
    critterSpawnTimer: 3.5,
    starSpawnTimer: 2.0,
    hoverSlot: null,    // { floorIdx, slotIdx }
    hoverLandmark: null // 'workshop' | 'balloon' | 'mascot' | 'unlockFloor'
  };

  const MASCOT_QUOTES = [
    'Tưới ẩm là hoa lớn vù vù luôn nha!',
    'Thấy sâu là quất Dép Tông Lào liền!',
    'Cường hóa chậu lên +5 phát sáng siêu đỉnh!',
    'Kéo quẹt 1 đường gặt cả hàng cực đã!',
    'Chế trà hoa giao Khinh Khí Cầu lời gấp đôi!',
    'Bắt bướm pha lê lụm Bụi Tiên nâng chậu nè!'
  ];

  // Floor world Y: Floor 0 at y = 0, Floor 1 at y = -320, ..., Floor 4 at y = -1280
  function getFloorWorldY(floorIdx) {
    return -floorIdx * CFG.WORLD.FLOOR_SPACING;
  }

  function getFloorScreenY(floorIdx) {
    return FOCUS_FLOOR_SCREEN_Y + (getFloorWorldY(floorIdx) - fx.cameraY);
  }

  function getSlotScreenPos(floorIdx, slotIdx) {
    const sy = getFloorScreenY(floorIdx);
    const sx = SLOT_XS[slotIdx];
    // Slight graceful arc along the cloud deck
    const arcOffset = Math.abs(slotIdx - 2.5) * 4.5;
    return { x: sx, y: sy + arcOffset };
  }

  function initAmbientWorld() {
    fx.ambientClouds.length = 0;
    for (let i = 0; i < 9; i++) {
      fx.ambientClouds.push({
        x: Math.random() * CFG.WORLD.W,
        y: 65 + (i % 5) * 115 + Math.random() * 35,
        scale: 0.55 + Math.random() * 0.75,
        speed: 8 + Math.random() * 14,
        depth: 0.18 + (i % 3) * 0.12
      });
    }

    fx.ambientBirds.length = 0;
    for (let i = 0; i < 4; i++) {
      fx.ambientBirds.push({
        x: Math.random() * CFG.WORLD.W,
        y: 80 + Math.random() * 180,
        vx: 26 + Math.random() * 24,
        wingPhase: Math.random() * Math.PI * 2,
        scale: 0.75 + Math.random() * 0.45
      });
    }

    fx.rainDrops.length = 0;
    for (let i = 0; i < 65; i++) {
      fx.rainDrops.push({
        x: Math.random() * CFG.WORLD.W,
        y: Math.random() * CFG.WORLD.H,
        len: 10 + Math.random() * 12,
        speed: 440 + Math.random() * 180
      });
    }

    syncAmbientBees();
    const d = ST.runtime.data;
    fx.cameraY = getFloorWorldY(d.activeFloor);
    fx.targetCameraY = fx.cameraY;
    ensureOrdersFilled();
  }

  function syncAmbientBees() {
    const beeLv = ST.runtime.data.helpers.bees || 0;
    const desired = beeLv * 2;
    while (fx.ambientBees.length < desired) {
      fx.ambientBees.push({
        x: 200 + Math.random() * 720,
        y: 260 + Math.random() * 180,
        phase: Math.random() * Math.PI * 2,
        orbitX: 220 + Math.random() * 680,
        orbitY: 280 + Math.random() * 120,
        rx: 45 + Math.random() * 70,
        ry: 18 + Math.random() * 28,
        speed: 1.4 + Math.random() * 0.9
      });
    }
    if (fx.ambientBees.length > desired) {
      fx.ambientBees.length = desired;
    }
  }

  // ---- CAPPED PARTICLE & FX SPAWNERS ----
  function spawnParticle(p) {
    if (fx.particles.length >= 150) fx.particles.shift();
    fx.particles.push(p);
  }

  function spawnBurst(x, y, color, count, speed, gravity, shape) {
    const n = count || 10;
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.5;
      const spd = (speed || 130) * (0.55 + Math.random() * 0.75);
      spawnParticle({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        size: 3.5 + Math.random() * 4.5,
        color: Array.isArray(color) ? color[i % color.length] : color,
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9,
        gravity: gravity !== undefined ? gravity : 280,
        shape: shape || 'circle',
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 8
      });
    }
  }

  function spawnPopup(x, y, text, color, size) {
    if (fx.popups.length >= 28) fx.popups.shift();
    fx.popups.push({
      x, y,
      vy: -56,
      text,
      color: color || '#fff176',
      size: size || 18,
      life: 1.15,
      maxLife: 1.15
    });
  }

  function spawnStarburst(x, y, text, bgColor, textColor) {
    if (fx.starbursts.length >= 10) fx.starbursts.shift();
    fx.starbursts.push({
      x, y,
      text,
      bgColor: bgColor || '#ffe600',
      textColor: textColor || '#dc2626',
      life: 0.85,
      maxLife: 0.85
    });
  }

  function spawnFlyer(x, y, targetType, icon) {
    if (fx.flyers.length >= 48) fx.flyers.shift();
    // Destinations aligned along top HUD positions in virtual coords
    const targets = {
      gold: { x: 340, y: 16 },
      exp:  { x: 165, y: 16 },
      dust: { x: 485, y: 16 },
      barn: { x: 840, y: 16 }
    };
    const dst = targets[targetType] || targets.gold;
    const cx = (x + dst.x) * 0.5 + (Math.random() - 0.5) * 180;
    const cy = Math.min(y, dst.y) - 60 - Math.random() * 90;
    fx.flyers.push({
      x0: x, y0: y,
      cx, cy,
      x1: dst.x, y1: dst.y,
      t: 0,
      dur: 0.62 + Math.random() * 0.22,
      icon: icon || '🪙'
    });
  }

  function spawnWaterCan(floorIdx, slotIdx) {
    if (fx.waterCans.length >= 8) fx.waterCans.shift();
    fx.waterCans.push({
      floorIdx,
      slotIdx,
      t: 0,
      dur: 0.72,
      dropTimer: 0
    });
  }

  function spawnFlipFlop(floorIdx, slotIdx) {
    if (fx.flipFlops.length >= 6) fx.flipFlops.shift();
    const pos = getSlotScreenPos(floorIdx, slotIdx);
    fx.flipFlops.push({
      startX: pos.x - 160,
      startY: pos.y - 165,
      floorIdx,
      slotIdx,
      t: 0,
      dur: 0.36,
      hitDone: false
    });
  }

  function triggerShake(mag, dur) {
    fx.shakeMag = Math.max(fx.shakeMag, mag || 4);
    fx.shakeTime = Math.max(fx.shakeTime, dur || 0.18);
  }

  function setMascotMood(mood, speech) {
    fx.mascot.mood = mood;
    fx.mascot.moodTimer = 2.2;
    fx.mascot.hop = 1;
    if (speech) {
      fx.mascot.speech = speech;
      fx.mascot.speechTimer = 3.2;
    }
  }

  // ---- FLOOR NAVIGATION ----
  function setActiveFloor(floorIdx, silent) {
    const clamped = Math.max(0, Math.min(CFG.FLOORS.length - 1, floorIdx));
    const d = ST.runtime.data;
    if (d.activeFloor !== clamped) {
      d.activeFloor = clamped;
      fx.targetCameraY = getFloorWorldY(clamped);
      if (!silent) AU.playFloorWhoosh();
      ST.scheduleSave();
      ST.syncHUD();
    } else {
      fx.targetCameraY = getFloorWorldY(clamped);
    }
  }

  function stepFloor(delta) {
    setActiveFloor(ST.runtime.data.activeFloor + delta);
  }

  function unlockFloor(floorIdx) {
    const d = ST.runtime.data;
    const fl = d.floors[floorIdx];
    const cfg = CFG.FLOORS[floorIdx];
    if (!fl || !cfg || fl.unlocked) return false;

    if (d.level < cfg.unlockLevel) {
      AU.playError();
      ST.showToast(`🔒 Cần đạt Cấp ${cfg.unlockLevel} để mở ${cfg.name}!`, 'warn');
      return false;
    }
    if (d.gold < cfg.unlockCost) {
      AU.playError();
      ST.showToast(`🪙 Thiếu Vàng! Cần ${ST.formatNum(cfg.unlockCost)} Vàng để mở ${cfg.name}.`, 'warn');
      return false;
    }

    d.gold -= cfg.unlockCost;
    fl.unlocked = true;
    d.stats.floorsOpen = d.floors.filter(f => f.unlocked).length;

    AU.playUnlockFloor();
    triggerShake(6, 0.25);
    const sy = getFloorScreenY(floorIdx);
    spawnBurst(CFG.WORLD.W * 0.5, sy - 20, ['#fde047', '#38bdf8', '#f472b6', '#4ade80'], 32, 240, 180, 'star');
    spawnStarburst(CFG.WORLD.W * 0.5, sy - 60, `MỞ TẦNG ${floorIdx + 1}!`, '#ffe600', '#dc2626');
    setMascotMood('cheer', `Tuyệt vời! Tầng ${floorIdx + 1} ${cfg.name} đã mở!`);
    ST.showToast(`☁️ Đã mở khóa Tầng ${floorIdx + 1}: ${cfg.name}! Tặng sẵn 6 chậu đất!`, 'good');
    setActiveFloor(floorIdx, true);
    ST.syncHUD();
    ST.scheduleSave();
    return true;
  }

  // ---- LEVEL & EXP ----
  function addExp(amount, onLevelUpCb) {
    const d = ST.runtime.data;
    const gain = Math.max(1, Math.round(amount));
    d.exp += gain;

    let leveledUp = false;
    const unlockedItems = [];
    let rewardGoldTotal = 0;
    let rewardDustTotal = 0;
    let rewardFertTotal = 0;

    while (d.exp >= CFG.expForLevel(d.level)) {
      d.exp -= CFG.expForLevel(d.level);
      d.level += 1;
      leveledUp = true;

      const bonusGold = 120 + d.level * 90;
      const bonusDust = 5 + Math.floor(d.level * 1.5);
      const bonusFert = 2 + Math.floor(d.level / 3);
      d.gold += bonusGold;
      d.dust += bonusDust;
      d.fertilizer += bonusFert;
      rewardGoldTotal += bonusGold;
      rewardDustTotal += bonusDust;
      rewardFertTotal += bonusFert;

      // Collect newly unlocked items for this level
      CFG.FLOWERS.forEach(f => {
        if (f.unlockLevel === d.level) unlockedItems.push(`${f.icon} Hoa mới: ${f.name}`);
      });
      CFG.POTS.forEach(p => {
        if (p.unlockLevel === d.level) unlockedItems.push(`${p.icon} Chậu mới: ${p.name}`);
      });
      CFG.FLOORS.forEach(fl => {
        if (fl.unlockLevel === d.level) unlockedItems.push(`☁️ Mở khóa quyền mua Tầng ${fl.index + 1}: ${fl.name}`);
      });
      CFG.MACHINES.forEach(m => {
        if (m.unlockLevel === d.level) unlockedItems.push(`🏭 Mở khóa: ${m.name}`);
      });
    }

    if (leveledUp) {
      AU.playLevelUp();
      triggerShake(7, 0.3);
      spawnBurst(CFG.WORLD.W * 0.5, 220, ['#fde047', '#f472b6', '#38bdf8', '#4ade80', '#fb923c'], 40, 260, 150, 'star');
      spawnStarburst(CFG.WORLD.W * 0.5, 210, `LÊN CẤP ${d.level}!`, '#ffe600', '#dc2626');
      setMascotMood('cheer', `Chúc mừng lên Cấp ${d.level}! Giàu to rồi!`);
      ensureOrdersFilled();
      if (typeof onLevelUpCb === 'function') {
        onLevelUpCb({
          level: d.level,
          gold: rewardGoldTotal,
          dust: rewardDustTotal,
          fert: rewardFertTotal,
          unlocks: unlockedItems
        });
      }
    }
  }

  // Callback hook set by main.js so Game doesn't tightly couple to modal DOM rendering
  let onLevelUpHandler = null;
  let onOpenPotModalHandler = null;
  let onDataChangedHandler = null;

  function setCallbacks(cbs) {
    onLevelUpHandler = cbs.onLevelUp || null;
    onOpenPotModalHandler = cbs.onOpenPotModal || null;
    onDataChangedHandler = cbs.onDataChanged || null;
  }

  function notifyDataChanged() {
    ST.syncHUD();
    ST.scheduleSave();
    if (onDataChangedHandler) onDataChangedHandler();
  }

  function addFeverEnergy(amount) {
    const d = ST.runtime.data;
    if (d.fever.activeTimer > 0) return;
    const prev = d.fever.energy;
    d.fever.energy = Math.min(100, d.fever.energy + amount);
    if (prev < 100 && d.fever.energy >= 100) {
      AU.playCatchBug();
      ST.showToast('☀️ Năng lượng Nắng Vàng đã đầy 100%! Bấm thanh ☀️ hoặc phím F bật Giờ Vàng x3!', 'good');
      setMascotMood('cheer', 'Nắng Vàng 100% rồi! Bấm F quẩy Giờ Vàng x3 ngay!');
    }
  }

  function activateFever() {
    const d = ST.runtime.data;
    if (d.fever.activeTimer > 0) {
      ST.showToast(`☀️ Giờ Nắng Vàng đang cháy rực (${Math.ceil(d.fever.activeTimer)}s)!`);
      return false;
    }
    if (d.fever.energy < 100) {
      AU.playClick();
      ST.showToast(`☀️ Cần đầy 100% Nắng Vàng (hiện ${Math.round(d.fever.energy)}%) — Tưới chuẩn & đuổi Quạ để nạp nhanh!`);
      return false;
    }
    d.fever.energy = 0;
    d.fever.activeTimer = CFG.FEVER.duration;
    d.stats.feversUsed = (d.stats.feversUsed || 0) + 1;
    fx.feverLootTimer = 0.25;

    AU.playFeverStart();
    triggerShake(7, 0.3);
    spawnBurst(CFG.WORLD.W * 0.5, 220, ['#fde047', '#f59e0b', '#f472b6', '#38bdf8', '#ffffff'], 38, 250, 140, 'star');
    spawnStarburst(CFG.WORLD.W * 0.5, 210, '☀️ GIỜ VÀNG x3!', '#ffe600', '#dc2626');
    setMascotMood('cheer', 'GIỜ NẮNG VÀNG x3 TỐC ĐỘ! Lướt chuột hứng mưa báu vật!');
    ST.showToast('☀️ GIỜ NẮNG VÀNG 16s: Cây lớn x3 Tốc Độ — Lướt chuột hứng Mưa Xu & Bụi Tiên!', 'good');
    notifyDataChanged();
    return true;
  }

  // ---- FALLING INTERACTIVE LOOT (SWEEP CURSOR TO CATCH!) ----
  function spawnLoot(x, y, kind, value, parachute) {
    if (fx.loots.length >= 26) fx.loots.shift();
    fx.loots.push({
      x, y,
      vx: parachute ? (Math.random() - 0.5) * 32 : (Math.random() - 0.5) * 150,
      vy: parachute ? 42 + Math.random() * 24 : -130 - Math.random() * 90,
      kind: kind || 'gold', // 'gold' | 'dust' | 'fert'
      value: value || 25,
      parachute: !!parachute,
      age: 0,
      maxAge: parachute ? 8.5 : 6.2,
      phase: Math.random() * Math.PI * 2
    });
  }

  function collectLootNear(vx, vy, radius) {
    const r = radius || 50;
    const r2 = r * r;
    let picked = 0;
    const d = ST.runtime.data;

    for (let i = fx.loots.length - 1; i >= 0; i--) {
      const l = fx.loots[i];
      if (l.age < 0.16 && !l.parachute) continue; // brief pop grace so loot spreads nicely
      const dx = vx - l.x;
      const dy = vy - l.y;
      if (dx * dx + dy * dy <= r2) {
        fx.lootCombo = Math.min(12, fx.lootCombo + 1);
        fx.lootComboTimer = 2.0;
        const comboBonus = 1 + Math.min(0.5, fx.lootCombo * 0.05);

        if (l.kind === 'dust') {
          d.dust += l.value;
          spawnFlyer(l.x, l.y, 'dust', '✨');
          spawnPopup(l.x, l.y - 16, `+${l.value} ✨`, '#f9a8d4', 16);
        } else if (l.kind === 'fert') {
          d.fertilizer += l.value;
          spawnPopup(l.x, l.y - 16, `+${l.value} 🧪`, '#86efac', 16);
        } else {
          const val = Math.round(l.value * comboBonus);
          d.gold += val;
          d.stats.totalGoldEarned += val;
          spawnFlyer(l.x, l.y, 'gold', '🪙');
          spawnPopup(l.x, l.y - 16, `+${val} 🪙`, '#fde047', 16);
        }

        addFeverEnergy(2.5);
        AU.playLootPickup(fx.lootCombo);
        spawnBurst(l.x, l.y, ['#fde047', '#ffffff', '#f9a8d4'], 6, 85, 130, 'star');
        fx.loots.splice(i, 1);
        picked++;
      }
    }

    if (picked > 0) notifyDataChanged();
    return picked > 0;
  }

  // ---- CROW THIEF DYNAMIC SKY EVENT (MINI-BOSS!) ----
  function spawnCrowEvent() {
    if (fx.crow) return;
    const d = ST.runtime.data;
    const fl = d.floors[d.activeFloor];
    if (!fl || !fl.unlocked) return;

    const targets = [];
    for (let s = 0; s < fl.slots.length; s++) {
      if (fl.slots[s].plant) targets.push(s);
    }
    if (targets.length === 0) return;

    const slotIdx = targets[Math.floor(Math.random() * targets.length)];
    const pos = getSlotScreenPos(d.activeFloor, slotIdx);
    const fromLeft = Math.random() < 0.5;

    fx.crow = {
      floorIdx: d.activeFloor,
      slotIdx,
      x: fromLeft ? -60 : CFG.WORLD.W + 60,
      y: 70,
      targetX: pos.x,
      targetY: pos.y - 110,
      hp: 3,
      maxHp: 3,
      stealProg: 0,
      stealDur: 9.5,
      hitFlash: 0,
      state: 'approach', // 'approach' | 'stealing' | 'flee'
      vx: 0,
      vy: 0
    };

    AU.playCrowAlert();
    setMascotMood('alert', 'BÁO ĐỘNG!! Quạ Đen kính râm xuống trộm hoa — bấm quất 3 phát dép!');
    ST.showToast('🦅 QUẠ ĐEN KÍNH RÂM xuất hiện! Nhanh tay bấm 3 phát ném Dép Tông Lào đuổi nó!', 'warn');
  }

  function tryHitCrow(vx, vy) {
    const cr = fx.crow;
    if (!cr || cr.state === 'flee') return false;
    const dx = vx - cr.x;
    const dy = vy - cr.y;
    if (dx * dx + dy * dy > 56 * 56) return false;

    cr.hp -= 1;
    cr.hitFlash = 0.28;
    cr.y -= 22;
    cr.x += (Math.random() - 0.5) * 32;

    // Throw yellow Dép Tông Lào straight at the crow!
    spawnFlipFlop(cr.floorIdx, cr.slotIdx);
    AU.playCrowHit();
    triggerShake(5.5, 0.16);
    spawnBurst(cr.x, cr.y, ['#1e293b', '#facc15', '#ffffff'], 12, 160, 220, 'star');

    if (cr.hp > 0) {
      spawnStarburst(cr.x, cr.y - 34, `BỐP! (${cr.hp} HP)`, '#ffe600', '#dc2626');
      return true;
    }

    // Crow defeated! Explode treasure loot bag!
    const d = ST.runtime.data;
    d.stats.crowsBeaten = (d.stats.crowsBeaten || 0) + 1;
    cr.state = 'flee';
    cr.vx = cr.x < CFG.WORLD.W * 0.5 ? -360 : 360;
    cr.vy = -240;

    AU.playOrderDeliver();
    triggerShake(7, 0.25);
    spawnStarburst(cr.x, cr.y - 25, 'CÚT NGAY!!', '#ffe600', '#dc2626');
    spawnBurst(cr.x, cr.y, ['#fde047', '#f472b6', '#38bdf8', '#4ade80'], 24, 210, 180, 'star');

    const baseCoin = 35 + d.level * 14;
    for (let k = 0; k < 4; k++) spawnLoot(cr.x, cr.y, 'gold', baseCoin, false);
    spawnLoot(cr.x - 20, cr.y - 10, 'dust', 3, true);
    spawnLoot(cr.x + 20, cr.y - 10, 'fert', 1, true);

    addFeverEnergy(24);
    addExp(28 + d.level * 6, onLevelUpHandler);
    setMascotMood('cheer', 'Đuổi bay Quạ Đen rồi! Lướt chuột hứng Túi Báu Vật mau!');
    ST.showToast('🩴 Đuổi bay Quạ Đen! Lướt chuột hứng đồng xu & Bụi Tiên rơi!', 'good');
    notifyDataChanged();
    return true;
  }

  // ---- HOLD-TO-WATER SKILL SWEET SPOT ----
  function canHoldWaterSlot(floorIdx, slotIdx) {
    const d = ST.runtime.data;
    const fl = d.floors[floorIdx];
    if (!fl || !fl.unlocked) return false;
    const slot = fl.slots[slotIdx];
    if (!slot || slot.water >= 0.9) return false;
    if (d.selectedTool === 'water') return true;
    // In smart mode, hold-water activates on a growing dry plant without bug
    if (d.selectedTool === 'smart' && slot.plant && !slot.plant.ready && !slot.plant.bug && slot.water < 0.65) {
      return true;
    }
    return false;
  }

  function startHoldWater(floorIdx, slotIdx) {
    const fl = ST.runtime.data.floors[floorIdx];
    if (!fl || !fl.unlocked) return false;
    const slot = fl.slots[slotIdx];
    if (!slot) return false;
    fx.wateringHold = {
      floorIdx,
      slotIdx,
      startWater: slot.water,
      holdTime: 0,
      dropTick: 0
    };
    AU.playWater(1);
    return true;
  }

  function releaseHoldWater() {
    const wh = fx.wateringHold;
    if (!wh) return false;
    fx.wateringHold = null;

    const d = ST.runtime.data;
    const fl = d.floors[wh.floorIdx];
    const slot = fl && fl.slots[wh.slotIdx];
    if (!slot) return false;

    const pos = getSlotScreenPos(wh.floorIdx, wh.slotIdx);
    // Quick tap (< 0.16s): convenient quick-water to 0.50 (normal)
    if (wh.holdTime < 0.16 && slot.water < 0.5) {
      slot.water = 0.52;
      slot.waterQuality = 'normal';
      slot.bounceVel = -5;
      slot.glow = 0.7;
      d.stats.watered += 1;
      spawnWaterCan(wh.floorIdx, wh.slotIdx);
      spawnBurst(pos.x, pos.y - 38, ['#38bdf8', '#7dd3fc'], 8, 95, 290, 'drop');
      spawnPopup(pos.x, pos.y - 74, '💧 Ẩm thường (Giữ lâu để canh Xanh!)', '#bae6fd', 13.5);
      notifyDataChanged();
      return true;
    }

    d.stats.watered += 1;
    slot.bounceVel = -7.5;
    slot.glow = 1.0;

    const w = slot.water;
    if (w >= CFG.WATER_SWEET.min && w <= CFG.WATER_SWEET.max) {
      // PERFECT WATERING SWEET SPOT!
      slot.waterQuality = 'perfect';
      d.stats.perfectWaters = (d.stats.perfectWaters || 0) + 1;
      if (slot.plant && !slot.plant.ready) {
        slot.plant.progress = Math.min(0.99, slot.plant.progress + 0.11);
      }
      addFeverEnergy(14);
      addExp(8, onLevelUpHandler);
      AU.playPerfectWater();
      spawnBurst(pos.x, pos.y - 45, ['#38bdf8', '#4ade80', '#fde047', '#ffffff'], 18, 155, 190, 'star');
      spawnStarburst(pos.x, pos.y - 88, '★ TƯỚI CHUẨN!', '#38bdf8', '#fffef0');
      spawnPopup(pos.x, pos.y - 114, '+65% Tốc Độ • +14% ☀️', '#86efac', 15);
      setMascotMood('cheer', 'Canh độ ẩm chuẩn từng giọt luôn!');
    } else if (w >= CFG.WATER_SWEET.over) {
      // OVER-WATERED!
      slot.waterQuality = 'over';
      AU.playOverWater();
      spawnBurst(pos.x, pos.y - 36, ['#60a5fa', '#93c5fd', '#dbeafe'], 12, 80, 120, 'circle');
      spawnPopup(pos.x, pos.y - 78, '💦 Hơi úng nước (-15% xíu!)', '#fca5a5', 14.5);
    } else {
      slot.waterQuality = 'normal';
      addFeverEnergy(4);
      AU.playWater(2);
      spawnBurst(pos.x, pos.y - 38, ['#38bdf8', '#7dd3fc'], 10, 105, 290, 'drop');
      spawnPopup(pos.x, pos.y - 74, '💧 +30% Tốc Độ', '#7dd3fc', 15);
    }

    notifyDataChanged();
    return true;
  }

  // ---- SLOT ACTIONS (PLANT, WATER, FERTILIZE, SLAP BUG, HARVEST, POT) ----
  function pickAvailableSeed() {
    const d = ST.runtime.data;
    if ((d.seeds[d.selectedSeed] || 0) > 0) return d.selectedSeed;
    for (let i = 0; i < CFG.FLOWERS.length; i++) {
      const f = CFG.FLOWERS[i];
      if ((d.seeds[f.id] || 0) > 0) {
        d.selectedSeed = f.id;
        return f.id;
      }
    }
    return null;
  }

  function plantSlot(floorIdx, slotIdx, isDrag) {
    const d = ST.runtime.data;
    const fl = d.floors[floorIdx];
    if (!fl || !fl.unlocked) return false;
    const slot = fl.slots[slotIdx];
    if (slot.plant) return false;

    let seedId = d.selectedSeed;
    if ((d.seeds[seedId] || 0) <= 0) {
      // Auto quick-buy 1 seed if player is tapping/dragging and has enough gold for currently selected unlocked seed!
      const curCfg = CFG.FLOWER_MAP[seedId];
      if (curCfg && d.level >= curCfg.unlockLevel && d.gold >= curCfg.seedCost) {
        d.gold -= curCfg.seedCost;
        d.seeds[seedId] = (d.seeds[seedId] || 0) + 1;
      } else {
        seedId = pickAvailableSeed();
      }
    }

    if (!seedId || (d.seeds[seedId] || 0) <= 0) {
      if (!isDrag) {
        AU.playError();
        ST.showToast('🌱 Hết hạt giống! Mở Cửa Hàng hoặc bấm thanh chọn hạt để mua thêm.', 'warn');
      }
      return false;
    }

    const flower = CFG.FLOWER_MAP[seedId];
    d.seeds[seedId] -= 1;

    // Crop Rotation check! Changing species refreshes soil fertility (+20% speed)
    if (slot.lastFlowerId && slot.lastFlowerId === seedId) {
      slot.sameStreak = (slot.sameStreak || 0) + 1;
    } else {
      slot.sameStreak = 0;
    }
    const isFreshRotation = !!(slot.lastFlowerId && slot.lastFlowerId !== seedId);
    slot.lastFlowerId = seedId;

    slot.plant = {
      flowerId: seedId,
      progress: 0.04,
      ready: false,
      bug: false,
      hybridId: null
    };
    slot.bounceVel = -7.5;
    slot.glow = 0.85;
    d.stats.planted += 1;

    fx.plantCombo = Math.min(8, fx.plantCombo + 1);
    AU.playPlant(fx.plantCombo);

    const pos = getSlotScreenPos(floorIdx, slotIdx);
    spawnBurst(pos.x, pos.y - 34, ['#92400e', '#4ade80', '#fde047'], 8, 95, 290, 'circle');

    // Check immediate Neighbor Synergy!
    const syn = ST.getSlotSynergy(d, floorIdx, slotIdx);
    if (syn) {
      spawnBurst(pos.x, pos.y - 54, [syn.beamColor, syn.glowColor, '#ffffff'], 14, 130, 160, 'star');
      spawnPopup(pos.x, pos.y - 84, `🧬 CỘNG HƯỞNG ${syn.icon} (+25%!)`, '#fde047', 15.5);
    } else if (isFreshRotation) {
      spawnPopup(pos.x, pos.y - 74, `🌿 Luân canh +20%!`, '#86efac', 15);
    } else if (slot.sameStreak >= 3) {
      spawnPopup(pos.x, pos.y - 74, `⚠️ Đất hơi mệt! Đổi loài nhé`, '#fca5a5', 14);
    } else {
      spawnPopup(pos.x, pos.y - 68, `${flower.icon} Gieo hạt`, '#bef264', 15);
    }

    notifyDataChanged();
    return true;
  }

  function waterSlot(floorIdx, slotIdx, isDrag) {
    const d = ST.runtime.data;
    const fl = d.floors[floorIdx];
    if (!fl || !fl.unlocked) return false;
    const slot = fl.slots[slotIdx];
    if (slot.water >= 0.88) {
      if (!isDrag && d.selectedTool === 'water') {
        ST.showToast('💧 Chậu này đất đang đủ ẩm rồi!');
      }
      return false;
    }

    slot.water = 0.72;
    slot.waterQuality = 'normal';
    slot.bounceVel = -5.5;
    slot.glow = 0.9;
    d.stats.watered += 1;
    addFeverEnergy(4);

    fx.waterCombo = Math.min(6, fx.waterCombo + 1);
    AU.playWater(fx.waterCombo);
    spawnWaterCan(floorIdx, slotIdx);

    const pos = getSlotScreenPos(floorIdx, slotIdx);
    spawnBurst(pos.x, pos.y - 38, ['#38bdf8', '#7dd3fc', '#e0f2fe'], 11, 110, 310, 'drop');
    spawnPopup(pos.x, pos.y - 72, '💧 +30% Tốc Độ!', '#7dd3fc', 15);
    notifyDataChanged();
    return true;
  }

  function fertilizeSlot(floorIdx, slotIdx, isDrag) {
    const d = ST.runtime.data;
    const fl = d.floors[floorIdx];
    if (!fl || !fl.unlocked) return false;
    const slot = fl.slots[slotIdx];
    if (!slot.plant || slot.plant.ready) return false;

    if (d.fertilizer <= 0) {
      if (!isDrag) {
        AU.playError();
        ST.showToast('🧪 Đã hết Phân Thần! Mua thêm trong Cửa Hàng > Vật Tư nhé.', 'warn');
      }
      return false;
    }

    d.fertilizer -= 1;
    slot.sameStreak = 0; // Fertilizer refreshes tired soil!
    slot.plant.progress = Math.min(1, slot.plant.progress + 0.42);
    if (slot.plant.progress >= 1) {
      finishPlantBloom(floorIdx, slotIdx);
    }
    slot.bounceVel = -9.5;
    slot.glow = 1;

    AU.playFertilize();
    const pos = getSlotScreenPos(floorIdx, slotIdx);
    spawnBurst(pos.x, pos.y - 48, ['#4ade80', '#fde047', '#ffffff', '#38bdf8'], 16, 145, 160, 'star');
    spawnPopup(pos.x, pos.y - 84, slot.plant.ready ? '✨ NỞ RỘ NGAY!' : '🧪 +42% Lớn Nhanh!', '#86efac', 17);
    notifyDataChanged();
    return true;
  }

  function slapBugSlot(floorIdx, slotIdx) {
    const d = ST.runtime.data;
    const fl = d.floors[floorIdx];
    if (!fl || !fl.unlocked) return false;
    const slot = fl.slots[slotIdx];
    if (!slot.plant || !slot.plant.bug) return false;

    slot.plant.bug = false;
    slot.bounceVel = -8.5;
    d.stats.bugsCaught += 1;

    const magLv = d.helpers.magnet || 0;
    const goldGain = 22 + d.level * 6;
    const expGain = 12 + d.level * 2;
    const dustGain = 1 + (Math.random() < 0.45 + magLv * 0.2 ? 1 : 0);

    d.gold += goldGain;
    d.dust += dustGain;
    d.stats.totalGoldEarned += goldGain;

    spawnFlipFlop(floorIdx, slotIdx);
    AU.playSlap();
    triggerShake(4.5, 0.16);
    setMascotMood('slap', 'CHÁT!! Dép Tông Lào diệt sâu bách phát bách trúng!');

    const pos = getSlotScreenPos(floorIdx, slotIdx);
    spawnStarburst(pos.x, pos.y - 78, 'CHÁT!!', '#ffe600', '#dc2626');
    spawnBurst(pos.x, pos.y - 62, ['#84cc16', '#facc15', '#ffffff'], 14, 150, 260, 'star');
    spawnPopup(pos.x, pos.y - 98, `+${goldGain}🪙  +${dustGain}✨`, '#fde047', 16);
    spawnFlyer(pos.x, pos.y - 62, 'gold', '🪙');
    spawnFlyer(pos.x, pos.y - 62, 'dust', '✨');

    addFeverEnergy(8);
    addExp(expGain, onLevelUpHandler);
    notifyDataChanged();
    return true;
  }

  function finishPlantBloom(floorIdx, slotIdx) {
    const d = ST.runtime.data;
    const fl = d.floors[floorIdx];
    const slot = fl && fl.slots[slotIdx];
    if (!slot || !slot.plant) return;

    slot.plant.progress = 1;
    slot.plant.ready = true;
    slot.plant.bug = false;
    slot.bounceVel = -8.5;
    slot.glow = 1;

    // Check Neighbor Cross-Breed Hybrid Mutation!
    const syn = ST.getSlotSynergy(d, floorIdx, slotIdx);
    let hybridRollChance = 0;
    if (syn) {
      hybridRollChance = 0.42
        + (slot.waterQuality === 'perfect' ? 0.16 : 0)
        + slot.enchant * 0.04
        + (d.fever.activeTimer > 0 ? 0.15 : 0);
      if (Math.random() < Math.min(0.88, hybridRollChance)) {
        slot.plant.hybridId = syn.id;
      }
    }

    if (floorIdx === d.activeFloor) {
      const pos = getSlotScreenPos(floorIdx, slotIdx);
      const flower = CFG.FLOWER_MAP[slot.plant.flowerId];
      if (slot.plant.hybridId) {
        const hyb = CFG.HYBRID_MAP[slot.plant.hybridId];
        AU.playHybridBloom();
        spawnBurst(pos.x, pos.y - 68, [hyb.beamColor, hyb.glowColor, '#ffffff', '#fde047'], 20, 165, 130, 'star');
        spawnStarburst(pos.x, pos.y - 102, '🧬 ĐỘT BIẾN!', '#ffe600', '#7e22ce');
      } else if (flower) {
        spawnBurst(pos.x, pos.y - 68, [flower.petal, '#fde047', '#ffffff'], 10, 110, 130, 'petal');
      }
    }
  }

  function harvestSlot(floorIdx, slotIdx, isAutoBatch) {
    const d = ST.runtime.data;
    const fl = d.floors[floorIdx];
    if (!fl || !fl.unlocked) return false;
    const slot = fl.slots[slotIdx];
    if (!slot.plant || !slot.plant.ready) return false;

    const flower = CFG.FLOWER_MAP[slot.plant.flowerId];
    if (!flower) return false;

    const floorCfg = CFG.FLOORS[floorIdx];
    const potCfg = CFG.POT_MAP[slot.potId] || CFG.POT_MAP.clay;
    const enchCfg = slot.enchant > 0 ? CFG.ENCHANT_LEVELS[slot.enchant] : null;
    const hyb = slot.plant.hybridId ? CFG.HYBRID_MAP[slot.plant.hybridId] : null;

    // Rhythm Harvest Sweet-Spot check (clicking when Golden Pulse Ring tightens onto the bloom!)
    const pulseVal = Math.abs(Math.sin(fx.time * 2.8 + slot.swayPhase));
    const isPeakHarvest = !isAutoBatch && pulseVal < 0.34;

    const doubleChance = Math.min(0.68, floorCfg.doubleChance + potCfg.doubleChance + slot.enchant * 0.03);
    const isDouble = Math.random() < doubleChance;
    const qty = flower.yieldBase * (isDouble ? 2 : 1);

    const goldBonusMult = 1
      + floorCfg.goldBonus
      + potCfg.goldBonus
      + (enchCfg ? enchCfg.goldBonus : 0)
      + (isPeakHarvest ? 0.35 : 0);
    const expBonusMult = 1 + floorCfg.expBonus + potCfg.expBonus + (enchCfg ? enchCfg.expBonus : 0);

    let directGold = Math.round(flower.seedCost * 0.68 * goldBonusMult * (isDouble ? 1.5 : 1));
    let expGain = Math.round(flower.exp * expBonusMult * (hyb ? 1.8 : 1));
    let dustDrop = Math.random() < (0.28 + (d.helpers.magnet || 0) * 0.12 + slot.enchant * 0.04) ? 1 : 0;

    const pos = getSlotScreenPos(floorIdx, slotIdx);

    // Hybrid Mutant Jackpot + First-Time Discovery Reward + Falling Loot!
    if (hyb) {
      directGold = Math.round(flower.sellPrice * hyb.mult * goldBonusMult);
      dustDrop += 2;
      d.stats.hybrids = (d.stats.hybrids || 0) + 1;
      const prevFound = d.hybridsFound[hyb.id] || 0;
      d.hybridsFound[hyb.id] = prevFound + 1;

      // Drop interactive catchable coins & fairy dust!
      for (let k = 0; k < 3; k++) {
        spawnLoot(pos.x, pos.y - 72, 'gold', Math.max(25, Math.round(directGold * 0.25)), false);
      }
      spawnLoot(pos.x, pos.y - 84, 'dust', 2, true);
      addFeverEnergy(18);

      if (prevFound === 0) {
        d.gold += hyb.discoveryGold;
        d.dust += hyb.discoveryDust;
        d.stats.totalGoldEarned += hyb.discoveryGold;
        spawnStarburst(pos.x, pos.y - 108, '🧬 KHÁM PHÁ MỚI!', '#ffe600', '#be185d');
        ST.showToast(`🧬 Khám phá Hoa Đột Biến mới: ${hyb.icon} ${hyb.name}! Thưởng +${ST.formatNum(hyb.discoveryGold)}🪙 +${hyb.discoveryDust}✨!`, 'good');
      } else {
        spawnStarburst(pos.x, pos.y - 96, `${hyb.icon} ĐỘT BIẾN x${hyb.mult}!`, '#ffe600', '#7e22ce');
      }
    }

    d.flowers[flower.id] = (d.flowers[flower.id] || 0) + qty;
    d.gold += directGold;
    d.stats.totalGoldEarned += directGold;
    if (dustDrop > 0) d.dust += dustDrop;
    d.stats.harvested += 1;

    // Clear plant & trigger spring bounce
    slot.plant = null;
    slot.water = Math.max(0, slot.water - 0.38);
    if (slot.water < 0.05) slot.waterQuality = 'none';
    slot.bounceVel = -10.5;
    slot.glow = 1.0;

    // Harvest combo chain & Sun Fever charge
    fx.harvestCombo = Math.min(12, fx.harvestCombo + 1);
    fx.comboTimer = 2.6;
    addFeverEnergy(isPeakHarvest ? 11 : 5);
    if (hyb) AU.playHybridBloom();
    else AU.playHarvest(fx.harvestCombo);

    spawnBurst(pos.x, pos.y - 60, [hyb ? hyb.glowColor : flower.petal, flower.petal2, '#fde047', '#ffffff'], (isDouble || hyb) ? 24 : 14, (isDouble || hyb) ? 195 : 145, 210, 'petal');
    spawnFlyer(pos.x, pos.y - 64, 'barn', hyb ? hyb.icon : flower.icon);
    spawnFlyer(pos.x, pos.y - 54, 'gold', '🪙');
    spawnFlyer(pos.x, pos.y - 54, 'exp', '⭐');
    if (dustDrop > 0) spawnFlyer(pos.x, pos.y - 68, 'dust', '✨');

    if (!hyb && isDouble) {
      spawnStarburst(pos.x, pos.y - 92, 'BỘI THU x2!', '#ffe600', '#dc2626');
      triggerShake(4, 0.14);
    } else if (!hyb && isPeakHarvest) {
      spawnPopup(pos.x, pos.y - 108, '★ HÁI ĐỈNH +35%!', '#38bdf8', 15.5);
    } else if (fx.harvestCombo >= 4) {
      spawnPopup(pos.x, pos.y - 110, `🔥 COMBO x${fx.harvestCombo}!`, '#fb7185', 16);
    }

    spawnPopup(
      pos.x,
      pos.y - 78,
      `+${qty}${flower.icon}  +${directGold}🪙${dustDrop ? ` +${dustDrop}✨` : ''}`,
      '#fef08a',
      17
    );

    if (fx.harvestCombo >= 3) {
      setMascotMood('cheer', `Gặt combo x${fx.harvestCombo} quá mượt luôn!`);
    }

    addExp(expGain, onLevelUpHandler);
    notifyDataChanged();
    return true;
  }

  function harvestCurrentFloor() {
    const d = ST.runtime.data;
    const fl = d.floors[d.activeFloor];
    if (!fl || !fl.unlocked) return 0;

    let count = 0;
    for (let s = 0; s < fl.slots.length; s++) {
      if (fl.slots[s].plant && fl.slots[s].plant.ready) {
        if (harvestSlot(d.activeFloor, s, true)) count++;
      }
    }
    if (count === 0) {
      AU.playClick();
      ST.showToast('🌸 Tầng này chưa có hoa chín — chờ vài giây hoặc bón Phân Thần nhé!');
    }
    return count;
  }

  function interactSlot(floorIdx, slotIdx, isDrag) {
    const d = ST.runtime.data;
    const fl = d.floors[floorIdx];
    if (!fl) return false;

    if (!fl.unlocked) {
      if (!isDrag) unlockFloor(floorIdx);
      return false;
    }

    const slot = fl.slots[slotIdx];
    const tool = d.selectedTool;

    if (tool === 'pot') {
      if (!isDrag && onOpenPotModalHandler) {
        AU.playClick();
        onOpenPotModalHandler(floorIdx, slotIdx);
      }
      return true;
    }

    if (tool === 'plant') return plantSlot(floorIdx, slotIdx, isDrag);
    if (tool === 'water') return waterSlot(floorIdx, slotIdx, isDrag);
    if (tool === 'fertilize') return fertilizeSlot(floorIdx, slotIdx, isDrag);
    if (tool === 'bug') return slapBugSlot(floorIdx, slotIdx);
    if (tool === 'harvest') return harvestSlot(floorIdx, slotIdx);

    // SMART HAND (auto-picks best action!)
    if (slot.plant && slot.plant.bug) return slapBugSlot(floorIdx, slotIdx);
    if (slot.plant && slot.plant.ready) return harvestSlot(floorIdx, slotIdx);
    if (!slot.plant) return plantSlot(floorIdx, slotIdx, isDrag);
    if (slot.water < 0.7) return waterSlot(floorIdx, slotIdx, isDrag);

    // If plant is growing & already watered, clicking (not dragging) opens pot info or shows progress
    if (!isDrag) {
      const flower = CFG.FLOWER_MAP[slot.plant.flowerId];
      const remSec = Math.max(1, Math.ceil(((1 - slot.plant.progress) * flower.growTime) / ST.computeSlotSpeed(d, floorIdx, slot, slotIdx)));
      AU.playClick();
      slot.bounceVel = -3.8;
      const pos = getSlotScreenPos(floorIdx, slotIdx);
      spawnPopup(pos.x, pos.y - 78, `${flower.icon} Còn ~${remSec}s`, '#e0f2fe', 15);
    }
    return false;
  }

  // ---- INTERACTIVE SKY CRITTERS (LADYBUG / CRYSTAL BUTTERFLY / GOLDEN BEE) ----
  function spawnCritter() {
    if (fx.critters.length >= 7) return;
    const d = ST.runtime.data;
    const fl = d.floors[d.activeFloor];
    if (!fl || !fl.unlocked) return;

    const types = [
      { id: 'ladybug', icon: '🐞', name: 'Bọ Rùa May Mắn', color: '#ef4444', dust: 2, gold: 35, exp: 16 },
      { id: 'butterfly', icon: '🦋', name: 'Bướm Pha Lê', color: '#38bdf8', dust: 3, gold: 52, exp: 24 },
      { id: 'goldbee', icon: '🐝', name: 'Ong Hoàng Kim', color: '#facc15', dust: 2, gold: 68, exp: 20 }
    ];
    const roll = Math.random();
    const t = roll < 0.45 ? types[0] : roll < 0.8 ? types[1] : types[2];

    const fromLeft = Math.random() < 0.5;
    const startX = fromLeft ? -25 : CFG.WORLD.W + 25;
    const sy = getFloorScreenY(d.activeFloor) - 70 - Math.random() * 115;

    fx.critters.push({
      type: t,
      x: startX,
      y: sy,
      vx: (fromLeft ? 1 : -1) * (44 + Math.random() * 34),
      baseY: sy,
      phase: Math.random() * Math.PI * 2,
      life: 16,
      floorIdx: d.activeFloor
    });
  }

  function tryCatchCritter(vx, vy) {
    for (let i = fx.critters.length - 1; i >= 0; i--) {
      const c = fx.critters[i];
      const dx = vx - c.x;
      const dy = vy - c.y;
      if (dx * dx + dy * dy <= 38 * 38) {
        const d = ST.runtime.data;
        const magLv = d.helpers.magnet || 0;
        const bonusDust = c.type.dust + magLv;
        const bonusGold = Math.round(c.type.gold * (1 + d.level * 0.14));
        const bonusExp = c.type.exp + d.level * 3;

        d.dust += bonusDust;
        d.gold += bonusGold;
        d.stats.totalGoldEarned += bonusGold;
        d.stats.bugsCaught += 1;

        AU.playCatchBug();
        spawnBurst(c.x, c.y, [c.type.color, '#fde047', '#ffffff', '#f9a8d4'], 18, 165, 130, 'star');
        spawnStarburst(c.x, c.y - 26, 'BẮT ĐƯỢC!', '#ffe600', '#be185d');
        spawnPopup(c.x, c.y - 54, `+${bonusDust}✨  +${bonusGold}🪙`, '#f9a8d4', 17);
        spawnFlyer(c.x, c.y, 'dust', '✨');
        spawnFlyer(c.x, c.y, 'gold', '🪙');
        setMascotMood('cheer', `Bắt được ${c.type.name}! Lụm ngay +${bonusDust} Bụi Tiên!`);

        fx.critters.splice(i, 1);
        addFeverEnergy(12);
        addExp(bonusExp, onLevelUpHandler);
        notifyDataChanged();
        return true;
      }
    }
    return false;
  }

  // ---- SHOP, BARN, POT ENCHANTING, CRAFTING, ORDERS & QUESTS ----
  function buySeed(flowerId, qty) {
    const d = ST.runtime.data;
    const f = CFG.FLOWER_MAP[flowerId];
    if (!f) return false;
    const count = Math.max(1, qty || 1);
    const total = f.seedCost * count;
    if (d.level < f.unlockLevel) {
      AU.playError();
      ST.showToast(`🔒 Cần Cấp ${f.unlockLevel} để mở khóa ${f.name}!`, 'warn');
      return false;
    }
    if (d.gold < total) {
      AU.playError();
      ST.showToast(`🪙 Không đủ Vàng (cần ${ST.formatNum(total)} Vàng)!`, 'warn');
      return false;
    }
    d.gold -= total;
    d.seeds[flowerId] = (d.seeds[flowerId] || 0) + count;
    d.selectedSeed = flowerId;
    AU.playCoin();
    ST.showToast(`🌱 Đã mua ${count} hạt ${f.name}!`, 'good');
    notifyDataChanged();
    return true;
  }

  function buyPot(potId) {
    const d = ST.runtime.data;
    const p = CFG.POT_MAP[potId];
    if (!p) return false;
    if (d.level < p.unlockLevel) {
      AU.playError();
      ST.showToast(`🔒 Cần Cấp ${p.unlockLevel} để mua ${p.name}!`, 'warn');
      return false;
    }
    if (d.gold < p.cost) {
      AU.playError();
      ST.showToast(`🪙 Không đủ Vàng (cần ${ST.formatNum(p.cost)} Vàng)!`, 'warn');
      return false;
    }
    d.gold -= p.cost;
    d.potStock[potId] = (d.potStock[potId] || 0) + 1;
    AU.playCoin();
    ST.showToast(`🪴 Đã mua ${p.name}! Chọn công cụ Chậu ★ để lắp đặt nhé.`, 'good');
    notifyDataChanged();
    return true;
  }

  function buyBooster(boosterId) {
    const d = ST.runtime.data;
    const b = CFG.BOOSTERS.find(x => x.id === boosterId);
    if (!b) return false;
    if (d.gold < b.cost) {
      AU.playError();
      ST.showToast(`🪙 Thiếu Vàng (cần ${ST.formatNum(b.cost)} Vàng)!`, 'warn');
      return false;
    }
    d.gold -= b.cost;
    if (boosterId === 'fert_pack') {
      d.fertilizer += 5;
      ST.showToast('🧪 +5 Phân Bón Thần đã vào túi!', 'good');
    } else if (boosterId === 'dust_pack') {
      d.dust += 10;
      ST.showToast('✨ +10 Bụi Tiên lấp lánh đã vào túi!', 'good');
    }
    AU.playCoin();
    notifyDataChanged();
    return true;
  }

  function upgradeHelper(helperId) {
    const d = ST.runtime.data;
    const h = CFG.HELPERS.find(x => x.id === helperId);
    if (!h) return false;
    const curLv = d.helpers[helperId] || 0;
    if (curLv >= h.maxLevel) return false;
    const cost = h.costs[curLv];
    if (d.gold < cost) {
      AU.playError();
      ST.showToast(`🪙 Cần ${ST.formatNum(cost)} Vàng để nâng cấp ${h.name}!`, 'warn');
      return false;
    }
    d.gold -= cost;
    d.helpers[helperId] = curLv + 1;
    syncAmbientBees();
    AU.playUnlockFloor();
    ST.showToast(`${h.icon} Nâng cấp ${h.name} lên Cấp ${curLv + 1} thành công!`, 'good');
    notifyDataChanged();
    return true;
  }

  function equipPot(floorIdx, slotIdx, newPotId) {
    const d = ST.runtime.data;
    const fl = d.floors[floorIdx];
    if (!fl || !fl.unlocked) return false;
    const slot = fl.slots[slotIdx];
    if (!slot || slot.potId === newPotId) return false;
    if ((d.potStock[newPotId] || 0) <= 0) return false;

    const oldPotId = slot.potId;
    d.potStock[newPotId] -= 1;
    if (oldPotId && oldPotId !== 'clay') {
      d.potStock[oldPotId] = (d.potStock[oldPotId] || 0) + 1;
    }
    slot.potId = newPotId;
    // Keep enchantment stars & pity when upgrading to a better pot — super player-friendly!
    slot.bounceVel = -9;
    slot.glow = 1;

    AU.playUnlockFloor();
    const pos = getSlotScreenPos(floorIdx, slotIdx);
    spawnBurst(pos.x, pos.y - 24, ['#fde047', '#38bdf8', '#f9a8d4'], 18, 150, 180, 'star');
    ST.showToast(`🪴 Đã thay ${CFG.POT_MAP[newPotId].name} (giữ nguyên cấp sao ★)!`, 'good');
    notifyDataChanged();
    return true;
  }

  function enchantSlotPot(floorIdx, slotIdx, skillBonus, saveDust) {
    const d = ST.runtime.data;
    const fl = d.floors[floorIdx];
    if (!fl || !fl.unlocked) return { ok: false };
    const slot = fl.slots[slotIdx];
    if (!slot || slot.enchant >= 5) return { ok: false };

    const nextLv = slot.enchant + 1;
    const eCfg = CFG.ENCHANT_LEVELS[nextLv];
    const dustNeeded = saveDust ? Math.max(1, Math.round(eCfg.dustCost * 0.8)) : eCfg.dustCost;

    if (d.gold < eCfg.goldCost) {
      AU.playError();
      ST.showToast(`🪙 Thiếu Vàng (cần ${ST.formatNum(eCfg.goldCost)} Vàng)!`, 'warn');
      return { ok: false };
    }
    if (d.dust < dustNeeded) {
      AU.playError();
      ST.showToast(`✨ Thiếu Bụi Tiên (cần ${dustNeeded} ✨)! Bắt bọ vàng & đuổi Quạ để kiếm nhé.`, 'warn');
      return { ok: false };
    }

    d.gold -= eCfg.goldCost;
    d.dust -= dustNeeded;

    const bonus = Math.max(0, Number(skillBonus) || 0);
    const chance = Math.min(1, eCfg.baseChance + slot.pity * eCfg.pityStep + bonus);
    const success = Math.random() < chance;
    const pos = getSlotScreenPos(floorIdx, slotIdx);

    if (success) {
      slot.enchant = nextLv;
      slot.pity = 0;
      slot.bounceVel = -11;
      slot.glow = 1.2;
      d.stats.enchants += 1;

      AU.playEnchantWin();
      triggerShake(5, 0.2);
      spawnBurst(pos.x, pos.y - 30, ['#fde047', '#f472b6', '#38bdf8', '#ffffff'], 26, 200, 150, 'star');
      spawnStarburst(pos.x, pos.y - 80, `★ +${nextLv} THÀNH CÔNG!`, '#ffe600', '#7e22ce');
      setMascotMood('cheer', `Canh vạch siêu đỉnh! Chậu lên ★+${nextLv} phát sáng quá đẹp!`);
      ST.showToast(`🌟 Cường hóa thành công! Chậu đạt cấp ★+${nextLv}${bonus > 0 ? ` (+${Math.round(bonus * 100)}% Kỹ Năng!)` : ''}!`, 'good');
      addExp(20 + nextLv * 15, onLevelUpHandler);
    } else {
      slot.pity += 1;
      slot.bounceVel = -5;
      AU.playEnchantFail();
      ST.showToast(`💨 Xém chút nữa! +${Math.round(eCfg.pityStep * 100)}% May Mắn cho lần đập kế (không vỡ chậu)!`, 'warn');
    }

    notifyDataChanged();
    return { ok: true, success, level: slot.enchant };
  }

  function sellItem(kind, itemId, qty) {
    const d = ST.runtime.data;
    const bag = kind === 'product' ? d.products : d.flowers;
    const have = bag[itemId] || 0;
    const sellQty = Math.min(have, Math.max(1, qty || 1));
    if (sellQty <= 0) return false;

    const cfg = kind === 'product' ? CFG.RECIPE_MAP[itemId] : CFG.FLOWER_MAP[itemId];
    if (!cfg) return false;

    bag[itemId] = have - sellQty;
    const gain = cfg.sellPrice * sellQty;
    d.gold += gain;
    d.stats.totalGoldEarned += gain;

    AU.playCoin();
    ST.showToast(`💰 Đã bán ${sellQty} ${cfg.name} thu về +${ST.formatNum(gain)} Vàng!`, 'good');
    notifyDataChanged();
    return true;
  }

  function sellAllExcessFlowers() {
    const d = ST.runtime.data;
    // Compute flowers reserved by active balloon orders
    const reserved = Object.create(null);
    d.orders.forEach(o => {
      o.reqs.forEach(r => {
        if (r.kind === 'flower') reserved[r.id] = (reserved[r.id] || 0) + r.qty;
      });
    });

    let totalGain = 0;
    let totalSold = 0;
    CFG.FLOWERS.forEach(f => {
      const have = d.flowers[f.id] || 0;
      const keep = Math.max(2, reserved[f.id] || 0);
      if (have > keep) {
        const sellQty = have - keep;
        d.flowers[f.id] = keep;
        totalGain += sellQty * f.sellPrice;
        totalSold += sellQty;
      }
    });

    if (totalSold === 0) {
      AU.playClick();
      ST.showToast('🎒 Không có hoa dư (đã giữ lại hoa cho đơn hàng & chế biến)!');
      return false;
    }

    d.gold += totalGain;
    d.stats.totalGoldEarned += totalGain;
    AU.playCoin();
    ST.showToast(`💰 Đã bán ${totalSold} hoa dư, thu về +${ST.formatNum(totalGain)} Vàng!`, 'good');
    notifyDataChanged();
    return true;
  }

  // ---- CRAFTING MACHINES ----
  function startCraft(recipeId) {
    const d = ST.runtime.data;
    const rec = CFG.RECIPE_MAP[recipeId];
    if (!rec) return false;
    const mCfg = CFG.MACHINE_MAP[rec.machineId];
    if (!mCfg || d.level < mCfg.unlockLevel || d.level < rec.unlockLevel) {
      AU.playError();
      ST.showToast(`🔒 Cần Cấp ${Math.max(mCfg.unlockLevel, rec.unlockLevel)} để chế biến món này!`, 'warn');
      return false;
    }
    const machine = d.machines[rec.machineId];
    if (machine.queue.length >= mCfg.maxQueue) {
      AU.playError();
      ST.showToast('🏭 Hàng đợi máy đang đầy (tối đa 3 món)!', 'warn');
      return false;
    }

    // Check ingredients
    const keys = Object.keys(rec.ingredients);
    for (let i = 0; i < keys.length; i++) {
      const fid = keys[i];
      if ((d.flowers[fid] || 0) < rec.ingredients[fid]) {
        AU.playError();
        ST.showToast(`💐 Thiếu ${CFG.FLOWER_MAP[fid].name} trong Kho Mây!`, 'warn');
        return false;
      }
    }

    // Deduct ingredients
    for (let i = 0; i < keys.length; i++) {
      const fid = keys[i];
      d.flowers[fid] -= rec.ingredients[fid];
    }

    machine.queue.push({
      recipeId: rec.id,
      elapsed: 0,
      ready: false
    });
    AU.playCraftStart();
    ST.showToast(`${rec.icon} Bắt đầu chế biến ${rec.name} (${rec.craftTime}s)!`, 'good');
    notifyDataChanged();
    return true;
  }

  function collectCraft(machineId, queueIdx) {
    const d = ST.runtime.data;
    const machine = d.machines[machineId];
    if (!machine || !machine.queue[queueIdx] || !machine.queue[queueIdx].ready) return false;

    const item = machine.queue[queueIdx];
    const rec = CFG.RECIPE_MAP[item.recipeId];
    machine.queue.splice(queueIdx, 1);

    d.products[rec.id] = (d.products[rec.id] || 0) + 1;
    d.stats.crafted += 1;

    AU.playCraftDone();
    spawnBurst(LANDMARKS.workshop.x, LANDMARKS.workshop.y, ['#fde047', '#f472b6', '#38bdf8'], 16, 140, 140, 'star');
    spawnPopup(LANDMARKS.workshop.x, LANDMARKS.workshop.y - 30, `+1 ${rec.icon} ${rec.name}`, '#fef08a', 15);
    ST.showToast(`✨ Thu hoạch +1 ${rec.name} vào Kho Mây!`, 'good');
    addExp(rec.exp, onLevelUpHandler);
    notifyDataChanged();
    return true;
  }

  // ---- BALLOON ORDERS ----
  function generateOrder() {
    const d = ST.runtime.data;
    const unlockedFlowers = CFG.FLOWERS.filter(f => f.unlockLevel <= d.level);
    const unlockedRecipes = CFG.RECIPES.filter(r => r.unlockLevel <= d.level);
    const cust = CFG.CUSTOMERS[Math.floor(Math.random() * CFG.CUSTOMERS.length)];

    const reqs = [];
    let baseVal = 0;

    // 1 or 2 flower requirements
    const fCount = d.level >= 2 && Math.random() < 0.65 ? 2 : 1;
    const usedIds = Object.create(null);
    for (let i = 0; i < fCount; i++) {
      const f = unlockedFlowers[Math.floor(Math.random() * unlockedFlowers.length)];
      if (usedIds[f.id]) continue;
      usedIds[f.id] = true;
      const qty = 2 + Math.floor(Math.random() * (d.level >= 4 ? 4 : 3));
      reqs.push({ kind: 'flower', id: f.id, qty });
      baseVal += f.sellPrice * qty;
    }

    // Add 1 crafted product if level >= 2 and unlocked recipes exist
    if (unlockedRecipes.length > 0 && Math.random() < 0.55) {
      const r = unlockedRecipes[Math.floor(Math.random() * unlockedRecipes.length)];
      const qty = Math.random() < 0.25 ? 2 : 1;
      reqs.push({ kind: 'product', id: r.id, qty });
      baseVal += r.sellPrice * qty;
    }

    const rewardGold = Math.round(baseVal * 1.45 + 35);
    const rewardExp = Math.round(24 + baseVal * 0.12 + d.level * 8);
    const rewardDust = 2 + Math.min(8, Math.floor(baseVal / 180));

    return {
      id: 'ord_' + Date.now() + '_' + Math.floor(Math.random() * 9999),
      customer: cust.name,
      avatar: cust.avatar,
      quote: cust.quote,
      reqs,
      rewardGold,
      rewardExp,
      rewardDust
    };
  }

  function ensureOrdersFilled() {
    const d = ST.runtime.data;
    while (d.orders.length < 3) {
      d.orders.push(generateOrder());
    }
  }

  function deliverOrder(orderIdx) {
    const d = ST.runtime.data;
    const order = d.orders[orderIdx];
    if (!order || !ST.isOrderFulfillable(d, order)) {
      AU.playError();
      ST.showToast('📦 Chưa đủ hoa hoặc thành phẩm để giao đơn này!', 'warn');
      return false;
    }

    // Consume required items
    order.reqs.forEach(r => {
      if (r.kind === 'product') d.products[r.id] -= r.qty;
      else d.flowers[r.id] -= r.qty;
    });

    d.gold += order.rewardGold;
    d.dust += order.rewardDust;
    d.stats.totalGoldEarned += order.rewardGold;
    d.stats.ordersDone += 1;

    // Replace with fresh order
    d.orders.splice(orderIdx, 1, generateOrder());

    // Balloon launch animation!
    fx.balloon.departTimer = 2.4;
    AU.playOrderDeliver();
    triggerShake(5, 0.2);
    spawnBurst(LANDMARKS.balloon.x, LANDMARKS.balloon.y, ['#fde047', '#f472b6', '#38bdf8', '#4ade80'], 28, 210, 140, 'star');
    spawnStarburst(LANDMARKS.balloon.x - 30, LANDMARKS.balloon.y + 10, 'CHỐT ĐƠN!', '#ffe600', '#dc2626');
    spawnFlyer(LANDMARKS.balloon.x, LANDMARKS.balloon.y, 'gold', '🪙');
    spawnFlyer(LANDMARKS.balloon.x, LANDMARKS.balloon.y, 'dust', '✨');
    spawnFlyer(LANDMARKS.balloon.x, LANDMARKS.balloon.y, 'exp', '⭐');
    setMascotMood('cheer', `Khinh khí cầu cất cánh! +${ST.formatNum(order.rewardGold)} Vàng!`);
    ST.showToast(`🎈 Giao đơn thành công! +${ST.formatNum(order.rewardGold)}🪙  +${order.rewardExp} EXP  +${order.rewardDust}✨`, 'good');

    addExp(order.rewardExp, onLevelUpHandler);
    notifyDataChanged();
    return true;
  }

  function rerollOrder(orderIdx) {
    const d = ST.runtime.data;
    if (!d.orders[orderIdx]) return false;
    d.orders[orderIdx] = generateOrder();
    AU.playClick();
    ST.showToast('🔄 Đã đổi sang đơn hàng Khinh Khí Cầu mới!');
    notifyDataChanged();
    return true;
  }

  // ---- QUEST CLAIMING ----
  function claimQuest(questId) {
    const d = ST.runtime.data;
    const q = CFG.QUESTS.find(x => x.id === questId);
    if (!q || d.questsClaimed[q.id]) return false;
    if (ST.getQuestProgress(d, q) < q.target) return false;

    d.questsClaimed[q.id] = true;
    d.gold += q.rewardGold;
    d.dust += q.rewardDust;
    d.stats.totalGoldEarned += q.rewardGold;

    AU.playOrderDeliver();
    spawnBurst(CFG.WORLD.W * 0.5, 160, ['#fde047', '#4ade80', '#f472b6', '#38bdf8'], 24, 190, 140, 'star');
    ST.showToast(`🏆 Hoàn thành nhiệm vụ! +${ST.formatNum(q.rewardGold)}🪙  +${q.rewardDust}✨  +${q.rewardExp} EXP`, 'good');
    addExp(q.rewardExp, onLevelUpHandler);
    notifyDataChanged();
    return true;
  }

  function tapMascot() {
    const q = MASCOT_QUOTES[Math.floor(Math.random() * MASCOT_QUOTES.length)];
    AU.playClick();
    setMascotMood('cheer', q);
    spawnBurst(LANDMARKS.mascot.x, LANDMARKS.mascot.y - 25, ['#fde047', '#38bdf8', '#fb7185'], 8, 95, 180, 'star');
  }

  // ---- MAIN 60FPS SIMULATION UPDATE (delta-time clamped <= 0.05s) ----
  function update(dt) {
    const d = ST.runtime.data;
    fx.time += dt;

    // 1. Damped spring camera for smooth floor scrolling
    const camErr = fx.targetCameraY - fx.cameraY;
    fx.cameraVel += camErr * 72 * dt;
    fx.cameraVel *= Math.exp(-12 * dt);
    fx.cameraY += fx.cameraVel * dt;
    if (Math.abs(camErr) < 0.25 && Math.abs(fx.cameraVel) < 0.5) {
      fx.cameraY = fx.targetCameraY;
      fx.cameraVel = 0;
    }

    // 2. Screen shake & combo timers
    if (fx.shakeTime > 0) {
      fx.shakeTime = Math.max(0, fx.shakeTime - dt);
      if (fx.shakeTime === 0) fx.shakeMag = 0;
    }
    if (fx.comboTimer > 0) {
      fx.comboTimer -= dt;
      if (fx.comboTimer <= 0) {
        fx.harvestCombo = 0;
        fx.plantCombo = 0;
        fx.waterCombo = 0;
      }
    }

    if (fx.lootComboTimer > 0) {
      fx.lootComboTimer -= dt;
      if (fx.lootComboTimer <= 0) fx.lootCombo = 0;
    }

    // 2b. Hold-to-Water Sweet Spot continuous filling
    if (fx.wateringHold) {
      const wh = fx.wateringHold;
      const fl = d.floors[wh.floorIdx];
      const sl = fl && fl.slots[wh.slotIdx];
      if (!sl) {
        fx.wateringHold = null;
      } else {
        wh.holdTime += dt;
        sl.water = Math.min(1.0, sl.water + CFG.WATER_SWEET.fillRate * dt);
        wh.dropTick -= dt;
        if (wh.dropTick <= 0) {
          wh.dropTick = 0.06;
          const pos = getSlotScreenPos(wh.floorIdx, wh.slotIdx);
          spawnParticle({
            x: pos.x + (Math.random() - 0.5) * 18,
            y: pos.y - 84,
            vx: -14 + (Math.random() - 0.5) * 20,
            vy: 135,
            size: 3.8,
            color: (sl.water >= CFG.WATER_SWEET.min && sl.water <= CFG.WATER_SWEET.max) ? '#4ade80' : '#38bdf8',
            life: 0.42,
            maxLife: 0.42,
            gravity: 270,
            shape: 'drop',
            rot: 0,
            vrot: 0
          });
        }
        if (sl.water >= 1.0) releaseHoldWater();
      }
    }

    // 2c. Sun Fever active countdown + Sky Treasure Rain!
    if (d.fever.activeTimer > 0) {
      d.fever.activeTimer = Math.max(0, d.fever.activeTimer - dt);
      fx.feverLootTimer -= dt;
      if (fx.feverLootTimer <= 0) {
        fx.feverLootTimer = 0.68;
        const rx = 140 + Math.random() * (CFG.WORLD.W - 280);
        const isDust = Math.random() < 0.3;
        spawnLoot(rx, 24, isDust ? 'dust' : 'gold', isDust ? 1 : (22 + d.level * 10), true);
      }
      if (d.fever.activeTimer === 0) {
        ST.showToast('☀️ Giờ Nắng Vàng đã kết thúc — tiếp tục chăm vườn tích năng lượng nhé!');
      }
    }

    // 2d. Crow Thief dynamic event update
    if (!fx.crow) {
      fx.crowSpawnTimer -= dt;
      if (fx.crowSpawnTimer <= 0) {
        fx.crowSpawnTimer = 28 + Math.random() * 16;
        spawnCrowEvent();
      }
    } else {
      const cr = fx.crow;
      if (cr.hitFlash > 0) cr.hitFlash = Math.max(0, cr.hitFlash - dt);
      const pos = getSlotScreenPos(cr.floorIdx, cr.slotIdx);
      cr.targetX = pos.x;
      cr.targetY = pos.y - 108;

      if (cr.state === 'approach') {
        cr.x += (cr.targetX - cr.x) * Math.min(1, dt * 4.2);
        cr.y += (cr.targetY - cr.y) * Math.min(1, dt * 4.2);
        if (Math.hypot(cr.targetX - cr.x, cr.targetY - cr.y) < 14) {
          cr.state = 'stealing';
        }
      } else if (cr.state === 'stealing') {
        cr.x = cr.targetX + Math.sin(fx.time * 7) * 5;
        cr.y = cr.targetY + Math.cos(fx.time * 9) * 4;
        cr.stealProg += dt / cr.stealDur;
        const slot = d.floors[cr.floorIdx] && d.floors[cr.floorIdx].slots[cr.slotIdx];
        if (!slot || !slot.plant) {
          cr.state = 'flee';
          cr.vx = 320;
          cr.vy = -210;
        } else if (cr.stealProg >= 1) {
          // Crow nibbles 15% growth and flies away laughing
          if (slot.plant && !slot.plant.ready) {
            slot.plant.progress = Math.max(0.05, slot.plant.progress - 0.15);
          }
          cr.state = 'flee';
          cr.vx = 340;
          cr.vy = -230;
          AU.playCrowAlert();
          spawnPopup(cr.x, cr.y - 24, '🦅 QUẠ QUẠ! (-15%)', '#fca5a5', 15);
        }
      } else {
        cr.x += cr.vx * dt;
        cr.y += cr.vy * dt;
        if (cr.x < -120 || cr.x > CFG.WORLD.W + 120 || cr.y < -140) {
          fx.crow = null;
        }
      }
    }

    // 2e. Interactive falling loots physics & auto-collect fallback
    const floorDeckY = FOCUS_FLOOR_SCREEN_Y + 6;
    for (let i = fx.loots.length - 1; i >= 0; i--) {
      const l = fx.loots[i];
      l.age += dt;
      if (l.parachute) {
        l.x += Math.sin(fx.time * 2.6 + l.phase) * 28 * dt;
        l.y += l.vy * dt;
        if (l.y > floorDeckY - 12) l.y = floorDeckY - 12;
      } else {
        l.vy += 320 * dt;
        l.x += l.vx * dt;
        l.y += l.vy * dt;
        if (l.y > floorDeckY) {
          l.y = floorDeckY;
          l.vy = -Math.abs(l.vy) * 0.42;
          l.vx *= 0.72;
        }
      }
      l.x = Math.max(60, Math.min(CFG.WORLD.W - 60, l.x));

      if (l.age >= l.maxAge) {
        // Auto-salvage 60% if player missed sweeping it
        if (l.kind === 'dust') d.dust += Math.max(1, Math.floor(l.value * 0.6));
        else if (l.kind === 'fert') d.fertilizer += l.value;
        else {
          const val = Math.max(5, Math.round(l.value * 0.6));
          d.gold += val;
          d.stats.totalGoldEarned += val;
        }
        fx.loots.splice(i, 1);
      }
    }

    // 3. Weather cycle
    d.weather.timer -= dt;
    if (d.weather.timer <= 0) {
      const nextIdx = (d.weather.index + 1) % CFG.WEATHERS.length;
      d.weather.index = nextIdx;
      const w = CFG.WEATHERS[nextIdx];
      d.weather.timer = w.duration;
      ST.showToast(`${w.icon} Thời tiết chuyển sang: ${w.name}!`, w.id === 'rainbow' || w.id === 'rain' ? 'good' : '');
      if (w.autoWater) {
        // Rain automatically hydrates all unlocked pots!
        for (let f = 0; f < d.floors.length; f++) {
          if (!d.floors[f].unlocked) continue;
          for (let s = 0; s < d.floors[f].slots.length; s++) {
            d.floors[f].slots[s].water = 1.0;
          }
        }
      }
    }
    const curWeather = CFG.WEATHERS[d.weather.index] || CFG.WEATHERS[0];

    // 4. Plants growth, moisture decay & pot spring physics
    for (let f = 0; f < d.floors.length; f++) {
      const fl = d.floors[f];
      if (!fl.unlocked) continue;
      for (let s = 0; s < fl.slots.length; s++) {
        const slot = fl.slots[s];
        // Pot squash-stretch spring
        if (Math.abs(slot.bounce) > 0.001 || Math.abs(slot.bounceVel) > 0.001) {
          slot.bounceVel += -slot.bounce * 220 * dt;
          slot.bounceVel *= Math.exp(-13 * dt);
          slot.bounce += slot.bounceVel * dt;
        }
        if (slot.glow > 0) {
          slot.glow = Math.max(0, slot.glow - dt * 1.9);
        }

        // Moisture
        if (curWeather.autoWater) {
          slot.water = Math.min(0.82, slot.water + dt * 0.25);
          if (slot.water >= 0.64) slot.waterQuality = 'perfect';
        } else if (slot.water > 0 && !(fx.wateringHold && fx.wateringHold.floorIdx === f && fx.wateringHold.slotIdx === s)) {
          slot.water = Math.max(0, slot.water - dt * 0.016);
          if (slot.waterQuality === 'over' && slot.water <= 0.86) slot.waterQuality = 'perfect';
          if (slot.water <= 0.02) slot.waterQuality = 'none';
        }

        // Plant growth
        if (slot.plant && !slot.plant.ready) {
          const flower = CFG.FLOWER_MAP[slot.plant.flowerId];
          if (flower) {
            const speed = ST.computeSlotSpeed(d, f, slot, s);
            slot.plant.progress += (dt * speed) / flower.growTime;
            if (slot.plant.progress >= 1) {
              finishPlantBloom(f, s);
            }
          }
        }
      }
    }

    // 5. Crafting machines progress
    let craftJustFinished = false;
    ['tea_machine', 'perfume_machine'].forEach(mId => {
      const q = d.machines[mId].queue;
      for (let i = 0; i < q.length; i++) {
        if (q[i].ready) continue;
        const rec = CFG.RECIPE_MAP[q[i].recipeId];
        if (!rec) continue;
        q[i].elapsed = (q[i].elapsed || 0) + dt;
        if (q[i].elapsed >= rec.craftTime) {
          q[i].elapsed = rec.craftTime;
          q[i].ready = true;
          craftJustFinished = true;
        }
        break; // process 1 item at a time per machine
      }
    });
    if (craftJustFinished) {
      AU.playCraftDone();
      spawnBurst(LANDMARKS.workshop.x, LANDMARKS.workshop.y - 10, ['#fde047', '#4ade80', '#ffffff'], 14, 120, 120, 'star');
      if (onDataChangedHandler && ST.runtime.activeModal === 'craftOverlay') {
        onDataChangedHandler();
      }
    }

    // 6. Occasional caterpillar bug spawn on growing plants
    fx.bugSpawnTimer -= dt;
    if (fx.bugSpawnTimer <= 0) {
      fx.bugSpawnTimer = 11 + Math.random() * 9;
      const candidates = [];
      for (let f = 0; f < d.floors.length; f++) {
        if (!d.floors[f].unlocked) continue;
        for (let s = 0; s < d.floors[f].slots.length; s++) {
          const pl = d.floors[f].slots[s].plant;
          if (pl && !pl.ready && !pl.bug && pl.progress > 0.18 && pl.progress < 0.92) {
            candidates.push({ f, s });
          }
        }
      }
      if (candidates.length > 0) {
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        d.floors[pick.f].slots[pick.s].plant.bug = true;
        if (pick.f === d.activeFloor) {
          setMascotMood('alert', 'Ối! Có sâu xanh gặm lá kìa, quất dép ngay!');
        }
      }
    }

    // 7. Interactive glowing sky critters (ladybugs / crystal butterflies)
    const magLv = d.helpers.magnet || 0;
    const critterMult = curWeather.bugMult * (1 + (magLv > 0 ? CFG.HELPERS[2].bonuses[magLv - 1] : 0));
    fx.critterSpawnTimer -= dt * critterMult;
    if (fx.critterSpawnTimer <= 0) {
      fx.critterSpawnTimer = 8.5 + Math.random() * 6.5;
      spawnCritter();
    }

    for (let i = fx.critters.length - 1; i >= 0; i--) {
      const c = fx.critters[i];
      c.phase += dt * 4.2;
      c.x += c.vx * dt;
      c.y = c.baseY + Math.sin(c.phase) * 18;
      c.life -= dt;
      if (c.life <= 0 || c.x < -60 || c.x > CFG.WORLD.W + 60) {
        fx.critters.splice(i, 1);
      }
    }

    // 8. Helper Rain Cloud auto-waterer
    const rcLv = d.helpers.raincloud || 0;
    if (rcLv > 0) {
      const hc = fx.helperCloud;
      const interval = CFG.HELPERS[1].intervals[rcLv - 1];
      if (!hc.active) {
        hc.cooldown -= dt;
        if (hc.cooldown <= 0) {
          // Find a dry slot with a growing plant (prefer active floor)
          let found = null;
          for (let pass = 0; pass < 2 && !found; pass++) {
            for (let f = 0; f < d.floors.length && !found; f++) {
              if (!d.floors[f].unlocked) continue;
              if (pass === 0 && f !== d.activeFloor) continue;
              for (let s = 0; s < d.floors[f].slots.length; s++) {
                const sl = d.floors[f].slots[s];
                if (sl.plant && !sl.plant.ready && sl.water < 0.35) {
                  found = { f, s };
                  break;
                }
              }
            }
          }
          if (found) {
            hc.active = true;
            hc.targetFloor = found.f;
            hc.targetSlot = found.s;
            hc.targetX = SLOT_XS[found.s];
            hc.wateringTime = 1.1;
          } else {
            hc.cooldown = 3;
          }
        }
      } else {
        const dx = hc.targetX - hc.x;
        hc.x += dx * Math.min(1, dt * 5.2);
        const targetY = getFloorScreenY(hc.targetFloor) - 148;
        hc.y += (targetY - hc.y) * Math.min(1, dt * 5.2);
        if (Math.abs(dx) < 12) {
          hc.wateringTime -= dt;
          if (Math.random() < dt * 14 && hc.targetFloor === d.activeFloor) {
            spawnParticle({
              x: hc.x + (Math.random() - 0.5) * 26,
              y: hc.y + 14,
              vx: (Math.random() - 0.5) * 14,
              vy: 140,
              size: 3.5,
              color: '#38bdf8',
              life: 0.45,
              maxLife: 0.45,
              gravity: 220,
              shape: 'drop',
              rot: 0,
              vrot: 0
            });
          }
          if (hc.wateringTime <= 0) {
            const sl = d.floors[hc.targetFloor].slots[hc.targetSlot];
            if (sl) {
              sl.water = 1.0;
              sl.bounceVel = -4.5;
              d.stats.watered += 1;
            }
            hc.active = false;
            hc.cooldown = interval;
          }
        }
      }
    }

    // 9. Ambient bees, clouds, birds, rain & shooting stars
    for (let i = 0; i < fx.ambientBees.length; i++) {
      const b = fx.ambientBees[i];
      b.phase += dt * b.speed;
      b.x = b.orbitX + Math.cos(b.phase) * b.rx;
      b.y = b.orbitY + Math.sin(b.phase * 2) * b.ry;
    }

    for (let i = 0; i < fx.ambientClouds.length; i++) {
      const cl = fx.ambientClouds[i];
      cl.x += cl.speed * dt;
      if (cl.x > CFG.WORLD.W + 140) cl.x = -140;
    }

    for (let i = 0; i < fx.ambientBirds.length; i++) {
      const br = fx.ambientBirds[i];
      br.x += br.vx * dt;
      br.wingPhase += dt * 7.5;
      if (br.x > CFG.WORLD.W + 60) {
        br.x = -50;
        br.y = 65 + Math.random() * 190;
      }
    }

    if (curWeather.id === 'rain') {
      for (let i = 0; i < fx.rainDrops.length; i++) {
        const rd = fx.rainDrops[i];
        rd.x -= rd.speed * 0.22 * dt;
        rd.y += rd.speed * dt;
        if (rd.y > CFG.WORLD.H + 20) {
          rd.y = -20;
          rd.x = Math.random() * (CFG.WORLD.W + 180);
        }
      }
    }

    if (curWeather.id === 'starfall') {
      fx.starSpawnTimer -= dt;
      if (fx.starSpawnTimer <= 0 && fx.shootingStars.length < 5) {
        fx.starSpawnTimer = 1.3 + Math.random() * 2.2;
        fx.shootingStars.push({
          x: 150 + Math.random() * (CFG.WORLD.W - 100),
          y: 10 + Math.random() * 140,
          vx: -340 - Math.random() * 140,
          vy: 150 + Math.random() * 90,
          life: 0.9,
          maxLife: 0.9
        });
      }
    }
    for (let i = fx.shootingStars.length - 1; i >= 0; i--) {
      const st = fx.shootingStars[i];
      st.x += st.vx * dt;
      st.y += st.vy * dt;
      st.life -= dt;
      if (st.life <= 0) fx.shootingStars.splice(i, 1);
    }

    // 10. Animated water cans, flip-flops, Bezier flyers, particles, starbursts, popups
    for (let i = fx.waterCans.length - 1; i >= 0; i--) {
      const wc = fx.waterCans[i];
      wc.t += dt;
      wc.dropTimer -= dt;
      if (wc.dropTimer <= 0 && wc.t > 0.12 && wc.t < wc.dur - 0.14) {
        wc.dropTimer = 0.055;
        const pos = getSlotScreenPos(wc.floorIdx, wc.slotIdx);
        spawnParticle({
          x: pos.x + (Math.random() - 0.5) * 20,
          y: pos.y - 78,
          vx: -18 + (Math.random() - 0.5) * 24,
          vy: 120 + Math.random() * 45,
          size: 4,
          color: '#38bdf8',
          life: 0.42,
          maxLife: 0.42,
          gravity: 280,
          shape: 'drop',
          rot: 0,
          vrot: 0
        });
      }
      if (wc.t >= wc.dur) fx.waterCans.splice(i, 1);
    }

    for (let i = fx.flipFlops.length - 1; i >= 0; i--) {
      const ff = fx.flipFlops[i];
      ff.t += dt;
      if (ff.t >= ff.dur) fx.flipFlops.splice(i, 1);
    }

    for (let i = fx.flyers.length - 1; i >= 0; i--) {
      const fl = fx.flyers[i];
      fl.t += dt / fl.dur;
      if (fl.t >= 1) fx.flyers.splice(i, 1);
    }

    for (let i = fx.particles.length - 1; i >= 0; i--) {
      const p = fx.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        fx.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
    }

    for (let i = fx.popups.length - 1; i >= 0; i--) {
      const pop = fx.popups[i];
      pop.life -= dt;
      pop.y += pop.vy * dt;
      pop.vy *= Math.exp(-2.2 * dt);
      if (pop.life <= 0) fx.popups.splice(i, 1);
    }

    for (let i = fx.starbursts.length - 1; i >= 0; i--) {
      fx.starbursts[i].life -= dt;
      if (fx.starbursts[i].life <= 0) fx.starbursts.splice(i, 1);
    }

    // 11. Mascot & Balloon animations
    if (fx.mascot.moodTimer > 0) {
      fx.mascot.moodTimer -= dt;
      if (fx.mascot.moodTimer <= 0) fx.mascot.mood = 'happy';
    }
    if (fx.mascot.speechTimer > 0) {
      fx.mascot.speechTimer -= dt;
      if (fx.mascot.speechTimer <= 0) fx.mascot.speech = '';
    }
    if (fx.mascot.hop > 0) {
      fx.mascot.hop = Math.max(0, fx.mascot.hop - dt * 3.2);
    }

    fx.balloon.bobPhase += dt * 1.9;
    if (fx.balloon.departTimer > 0) {
      fx.balloon.departTimer = Math.max(0, fx.balloon.departTimer - dt);
      const p = 1 - fx.balloon.departTimer / 2.4;
      // Fly smoothly up and return gently from top
      fx.balloon.offsetY = p < 0.55 ? -(p / 0.55) * 260 : -((1 - p) / 0.45) * 260;
    } else {
      fx.balloon.offsetY = Math.sin(fx.balloon.bobPhase) * 9;
    }

    // 12. Dirty-checked HUD sync
    ST.syncHUD(false);
  }

  // ---- HIT TESTING IN VIRTUAL CANVAS COORDS ----
  function hitTest(vx, vy) {
    // 1. Check floating landmarks first
    const dWork = Math.hypot(vx - LANDMARKS.workshop.x, vy - LANDMARKS.workshop.y);
    if (dWork <= LANDMARKS.workshop.r) return { kind: 'landmark', id: 'workshop' };

    const bY = LANDMARKS.balloon.y + fx.balloon.offsetY;
    const dBall = Math.hypot(vx - LANDMARKS.balloon.x, vy - bY);
    if (dBall <= LANDMARKS.balloon.r) return { kind: 'landmark', id: 'balloon' };

    const mY = LANDMARKS.mascot.y;
    if (Math.hypot(vx - LANDMARKS.mascot.x, vy - mY) <= LANDMARKS.mascot.r) {
      return { kind: 'landmark', id: 'mascot' };
    }

    // 2. Check visible floors (active floor first, then neighbors)
    const d = ST.runtime.data;
    const order = [d.activeFloor];
    if (d.activeFloor + 1 < d.floors.length) order.push(d.activeFloor + 1);
    if (d.activeFloor - 1 >= 0) order.push(d.activeFloor - 1);

    for (let oi = 0; oi < order.length; oi++) {
      const fIdx = order[oi];
      const fl = d.floors[fIdx];
      const sy = getFloorScreenY(fIdx);
      if (sy < -60 || sy > CFG.WORLD.H + 140) continue;

      if (!fl.unlocked) {
        // Big unlock padlock card in center of locked cloud
        if (Math.abs(vx - CFG.WORLD.W * 0.5) <= 155 && Math.abs(vy - (sy - 46)) <= 56) {
          return { kind: 'unlockFloor', floorIdx: fIdx };
        }
        continue;
      }

      // Check 6 pot slots on this cloud floor
      for (let s = 0; s < fl.slots.length; s++) {
        const pos = getSlotScreenPos(fIdx, s);
        // Generous vertical bounding box covering both pot body and full-grown flower!
        if (Math.abs(vx - pos.x) <= 58 && vy >= pos.y - 148 && vy <= pos.y + 38) {
          return { kind: 'slot', floorIdx: fIdx, slotIdx: s };
        }
      }
    }

    return null;
  }

  return {
    SLOT_XS,
    LANDMARKS,
    fx,
    getFloorWorldY,
    getFloorScreenY,
    getSlotScreenPos,
    initAmbientWorld,
    setCallbacks,
    setActiveFloor,
    stepFloor,
    unlockFloor,
    interactSlot,
    canHoldWaterSlot,
    startHoldWater,
    releaseHoldWater,
    harvestCurrentFloor,
    tryCatchCritter,
    tryHitCrow,
    collectLootNear,
    activateFever,
    buySeed,
    buyPot,
    buyBooster,
    upgradeHelper,
    equipPot,
    enchantSlotPot,
    sellItem,
    sellAllExcessFlowers,
    startCraft,
    collectCraft,
    ensureOrdersFilled,
    deliverOrder,
    rerollOrder,
    claimQuest,
    tapMascot,
    hitTest,
    update
  };
})();
