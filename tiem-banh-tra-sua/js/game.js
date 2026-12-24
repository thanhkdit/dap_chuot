'use strict';

/* =========================================================================
   TIỆM BÁNH & TRÀ SỮA XÓM TRỌ — CORE GAMEPLAY, INTERACTION & SIMULATION
   Capped particles/popups, safe reverse loops, zero per-frame allocations.
   ========================================================================= */

const MAX_PARTICLES = 140;
const MAX_POPUPS = 22;
const MAX_STARBURSTS = 8;
const MAX_FLY_ITEMS = 24;

function getEffectiveDay() {
  return state.isEndless ? 7 : state.dayNum;
}

function isUnlocked(unlockDay) {
  return unlockDay <= getEffectiveDay();
}

function sameToppingSet(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (b.indexOf(a[i]) === -1) return false;
  }
  return true;
}

function pointInRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

/* ---- VISUAL FX SPAWNERS (STRICTLY CAPPED) ---- */
function spawnParticles(x, y, color, count, opts) {
  const o = opts || {};
  const shape = o.shape || 'circle';
  const spdMin = o.spdMin || 45;
  const spdMax = o.spdMax || 155;
  const grav = o.grav !== undefined ? o.grav : 280;
  const sizeMin = o.sizeMin || 3.5;
  const sizeMax = o.sizeMax || 7.5;
  const lifeMin = o.lifeMin || 0.35;
  const lifeMax = o.lifeMax || 0.72;

  for (let i = 0; i < count; i++) {
    if (state.particles.length >= MAX_PARTICLES) {
      state.particles.shift();
    }
    const ang = o.upward
      ? (-Math.PI * 0.85 + Math.random() * Math.PI * 0.7)
      : (Math.random() * Math.PI * 2);
    const spd = spdMin + Math.random() * (spdMax - spdMin);
    const col = Array.isArray(color) ? color[i % color.length] : color;
    state.particles.push({
      x: x + (Math.random() - 0.5) * (o.spread || 12),
      y: y + (Math.random() - 0.5) * (o.spread || 12),
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - (o.upBias || 0),
      grav: grav,
      size: sizeMin + Math.random() * (sizeMax - sizeMin),
      color: col,
      shape: shape,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 8,
      life: lifeMin + Math.random() * (lifeMax - lifeMin),
      maxLife: lifeMax
    });
  }
}

function spawnPopup(x, y, text, color, size) {
  if (state.popups.length >= MAX_POPUPS) state.popups.shift();
  state.popups.push({
    x: x,
    y: y,
    vy: -56,
    text: text,
    color: color || '#fff176',
    size: size || 20,
    life: 1.05,
    maxLife: 1.05
  });
}

function spawnStarburst(x, y, text, fillColor, textColor) {
  if (state.starbursts.length >= MAX_STARBURSTS) state.starbursts.shift();
  state.starbursts.push({
    x: x,
    y: y,
    text: text,
    fill: fillColor || '#ffe600',
    textColor: textColor || '#dc2626',
    life: 0.92,
    maxLife: 0.92,
    rot: (Math.random() - 0.5) * 0.24
  });
}

function spawnFlyItem(item) {
  if (state.flyItems.length >= MAX_FLY_ITEMS) state.flyItems.shift();
  item.t = 0;
  item.dur = item.dur || 0.28;
  item.arc = item.arc !== undefined ? item.arc : 75;
  state.flyItems.push(item);
}

/* ---- START / RESET DAY ---- */
function startDay(dayNum) {
  const idx = Math.max(0, Math.min(DAYS.length - 1, dayNum - 1));
  const cfg = DAYS[idx];

  state.dayNum = cfg.day;
  state.dayCfg = cfg;
  state.isEndless = !!cfg.isEndless;
  state.phase = 'playing';

  state.timeLeft = cfg.duration;
  state.elapsed = 0;
  state.revenue = 0;
  state.tips = 0;
  state.servedCount = 0;
  state.perfectCount = 0;
  state.lostCount = 0;

  state.combo = 0;
  state.maxCombo = 1;
  state.comboTimer = 0;

  state.feverMeter = 0;
  state.feverActive = false;
  state.feverTimer = 0;

  const candyLv = saveData.upgrades.candyJar || 1;
  state.candiesLeft = candyLv >= 3 ? 6 : (candyLv === 2 ? 4 : 2);
  state.bellCooldown = 0;
  state.spawnTimer = 0.55;
  state.totalSpawned = 0;
  state.criticSpawned = false;

  state.seats = [null, null, null];
  state.drinks = [makeEmptyDrink(), makeEmptyDrink()];

  const ovenCount = saveData.upgrades.ovenSpeed >= 2 ? 3 : 2;
  state.ovens = [];
  for (let i = 0; i < ovenCount; i++) state.ovens.push(makeEmptyOven());

  const plateCount = saveData.upgrades.plates >= 2 ? 3 : 2;
  state.plates = [];
  for (let i = 0; i < plateCount; i++) state.plates.push(makeEmptyPlate());

  state.selectedDrinkIdx = 0;
  state.selectedPlateIdx = 0;
  state.drag.active = false;
  state.flyItems.length = 0;
  state.particles.length = 0;
  state.popups.length = 0;
  state.starbursts.length = 0;
  state.shakeAmt = 0;

  DOM.topDayBadge.textContent = cfg.title;
  showStageToast('🔔 ' + cfg.title + ' — Mở cửa đón khách!', 2.6);
  audio.startBgm(false);
  updateHUD(true);
}

/* ---- ORDER GENERATION (AUTHENTIC VIETNAMESE MENU PAIRINGS) ---- */
function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateDrinkOrder() {
  const effDay = getEffectiveDay();
  const availFlavors = [];
  for (let i = 0; i < TEA_FLAVORS.length; i++) {
    if (TEA_FLAVORS[i].unlockDay <= effDay) availFlavors.push(TEA_FLAVORS[i]);
  }
  const availTops = [];
  for (let i = 0; i < TEA_TOPPINGS.length; i++) {
    if (TEA_TOPPINGS[i].unlockDay <= effDay) availTops.push(TEA_TOPPINGS[i]);
  }

  const flavor = pickRandom(availFlavors);
  const maxTops = Math.min(state.dayCfg.maxTeaTops, availTops.length);
  let topCount = 1;
  if (effDay === 1) {
    topCount = Math.random() < 0.78 ? 1 : 0;
  } else if (maxTops >= 2) {
    const r = Math.random();
    if (maxTops >= 3 && r < 0.22) topCount = 3;
    else if (r < 0.68) topCount = 2;
    else topCount = 1;
  }

  const chosen = [];
  // Signature pairings taste & look awesome
  if (topCount > 0 && Math.random() < 0.65) {
    if (flavor.id === 'brown_sugar' && effDay >= 1) chosen.push('boba');
    else if (flavor.id === 'peach' && effDay >= 2) chosen.push('peach_jelly');
    else if (flavor.id === 'matcha' && effDay >= 1) chosen.push('cheese');
    else if (flavor.id === 'strawberry' && effDay >= 1) chosen.push(Math.random() < 0.55 ? 'cheese' : 'boba');
  }

  let guard = 0;
  while (chosen.length < topCount && guard < 20) {
    guard++;
    const cand = pickRandom(availTops).id;
    if (chosen.indexOf(cand) === -1) chosen.push(cand);
  }

  return {
    kind: 'drink',
    flavor: flavor.id,
    toppings: chosen,
    served: false,
    incoming: false
  };
}

function generateCakeOrder() {
  const effDay = getEffectiveDay();
  const availCakes = [];
  for (let i = 0; i < CAKE_TYPES.length; i++) {
    if (CAKE_TYPES[i].unlockDay <= effDay) availCakes.push(CAKE_TYPES[i]);
  }
  const availTops = [];
  for (let i = 0; i < CAKE_TOPPINGS.length; i++) {
    if (CAKE_TOPPINGS[i].unlockDay <= effDay) availTops.push(CAKE_TOPPINGS[i]);
  }

  const cake = pickRandom(availCakes);
  const maxTops = Math.min(state.dayCfg.maxCakeTops, availTops.length);
  let topCount = 1;
  if (effDay === 1) {
    topCount = Math.random() < 0.68 ? 1 : 0;
  } else if (cake.id === 'egg_tart') {
    topCount = Math.random() < 0.52 ? 0 : 1; // Egg tarts are iconic plain OR cheese-topped
  } else if (maxTops >= 2) {
    const r = Math.random();
    if (r < 0.42) topCount = 2;
    else if (r < 0.88) topCount = 1;
    else topCount = 0;
  }

  const chosen = [];
  // Iconic Vietnamese Bakery pairings
  if (topCount > 0 && Math.random() < 0.72) {
    if (cake.id === 'bong_lan' && effDay >= 3) {
      chosen.push('salted_egg');
      if (topCount >= 2 && effDay >= 2) chosen.push('cheese_sauce');
    } else if (cake.id === 'cupcake') {
      chosen.push('strawberry_cream');
    } else if (cake.id === 'donut') {
      chosen.push('choco');
    } else if (cake.id === 'croissant' && effDay >= 2) {
      chosen.push(Math.random() < 0.6 ? 'cheese_sauce' : 'choco');
    } else if (cake.id === 'egg_tart' && effDay >= 2) {
      chosen.push('cheese_sauce');
    }
  }

  let guard = 0;
  while (chosen.length < topCount && guard < 20) {
    guard++;
    const cand = pickRandom(availTops).id;
    if (chosen.indexOf(cand) === -1) chosen.push(cand);
  }

  return {
    kind: 'cake',
    cakeId: cake.id,
    toppings: chosen,
    served: false,
    incoming: false
  };
}

function spawnCustomer(forceSeatIdx) {
  const emptySeats = [];
  for (let i = 0; i < state.seats.length; i++) {
    if (!state.seats[i]) emptySeats.push(i);
  }
  if (emptySeats.length === 0) return false;

  const seatIdx = (forceSeatIdx !== undefined && !state.seats[forceSeatIdx])
    ? forceSeatIdx
    : pickRandom(emptySeats);

  const effDay = getEffectiveDay();
  let persona = null;

  // Guarantee Thánh Review 5★ appears mid-day on Day 4+ or every ~10 customers in Endless!
  const shouldSpawnCritic =
    effDay >= 4 &&
    ((!state.isEndless && !state.criticSpawned && state.totalSpawned >= 5 && state.timeLeft < state.dayCfg.duration * 0.68) ||
     (state.isEndless && state.totalSpawned > 0 && state.totalSpawned % 10 === 0));

  if (shouldSpawnCritic) {
    persona = getCustomerType('reviewer');
    state.criticSpawned = true;
  } else {
    const pool = [];
    for (let i = 0; i < CUSTOMER_TYPES.length; i++) {
      const c = CUSTOMER_TYPES[i];
      if (c.minDay <= effDay && !c.isCritic) {
        pool.push(c);
        // Slightly higher weight for normal locals so VIPs feel special
        if (!c.isVip) pool.push(c);
      }
    }
    persona = pickRandom(pool);
  }

  // Build order items (alternate single drink / cake for first 2 customers on Day 1 for gentle learning)
  const items = [];
  const comboProb = Math.min(0.88, state.dayCfg.comboChance * 0.65 + persona.preferCombo * 0.45);
  const wantCombo = state.totalSpawned >= 2 && Math.random() < comboProb;

  if (wantCombo) {
    items.push(generateDrinkOrder());
    items.push(generateCakeOrder());
  } else {
    let wantDrink;
    if (state.totalSpawned === 0) wantDrink = true;
    else if (state.totalSpawned === 1) wantDrink = false;
    else wantDrink = Math.random() < 0.5;
    items.push(wantDrink ? generateDrinkOrder() : generateCakeOrder());
  }

  const vibeLv = saveData.upgrades.cafeVibe || 1;
  const vibePatience = 1 + (vibeLv - 1) * 0.2;
  const endlessScale = state.isEndless ? Math.max(0.68, 1 - state.elapsed * 0.0011) : 1;
  const comboExtra = items.length > 1 ? 1.24 : 1.0;
  const maxPatience = state.dayCfg.basePatience * persona.patienceMul * vibePatience * endlessScale * comboExtra;

  state.seats[seatIdx] = {
    seatIdx: seatIdx,
    persona: persona,
    items: items,
    maxPatience: maxPatience,
    patience: maxPatience,
    status: 'entering',  // 'entering' | 'waiting' | 'happy' | 'angry'
    animProg: 0,
    bobPhase: Math.random() * Math.PI * 2,
    blinkTimer: 1.4 + Math.random() * 2.5,
    blinkDur: 0,
    reactTimer: 0,
    reactMood: '',       // 'smile' | 'wrong' | 'candy'
    hadPerfectDish: false
  };

  state.totalSpawned++;
  audio.playCustomerIn(persona.isVip || persona.isCritic);
  if (persona.isCritic) {
    showStageToast('📸 THÁNH REVIEW 5★ GHÉ QUÁN! Phục vụ hoàn hảo để bật GIỜ VÀNG x2!', 3.2);
    const s = LAYOUT.seats[seatIdx];
    spawnStarburst(s.charX, s.charY - 125, 'VIP 5★!', '#fde047', '#be123c');
  }
  return true;
}

/* ---- MATCHING HELPERS ---- */
function drinkMatchesOrderItem(drink, item) {
  if (!drink || drink.status !== 'ready') return false;
  if (!item || item.kind !== 'drink' || item.served || item.incoming) return false;
  return drink.flavor === item.flavor && sameToppingSet(drink.toppings, item.toppings);
}

function openDrinkWouldMatchOrderItem(drink, item) {
  if (!drink || (drink.status !== 'open' && drink.status !== 'ready')) return false;
  if (!item || item.kind !== 'drink' || item.served || item.incoming) return false;
  return drink.flavor === item.flavor && sameToppingSet(drink.toppings, item.toppings);
}

function plateMatchesOrderItem(plate, item) {
  if (!plate || !plate.cakeId) return false;
  if (!item || item.kind !== 'cake' || item.served || item.incoming) return false;
  return plate.cakeId === item.cakeId && sameToppingSet(plate.toppings, item.toppings);
}

function findBestCustomerForDrink(drink, allowOpen) {
  let bestSeat = -1;
  let bestItem = -1;
  let lowestRatio = 99;
  for (let s = 0; s < state.seats.length; s++) {
    const cust = state.seats[s];
    if (!cust || (cust.status !== 'waiting' && cust.status !== 'entering')) continue;
    for (let i = 0; i < cust.items.length; i++) {
      const ok = allowOpen
        ? openDrinkWouldMatchOrderItem(drink, cust.items[i])
        : drinkMatchesOrderItem(drink, cust.items[i]);
      if (ok) {
        const ratio = cust.patience / cust.maxPatience;
        if (ratio < lowestRatio) {
          lowestRatio = ratio;
          bestSeat = s;
          bestItem = i;
        }
      }
    }
  }
  return bestSeat >= 0 ? { seatIdx: bestSeat, itemIdx: bestItem } : null;
}

function findBestCustomerForPlate(plate) {
  let bestSeat = -1;
  let bestItem = -1;
  let lowestRatio = 99;
  for (let s = 0; s < state.seats.length; s++) {
    const cust = state.seats[s];
    if (!cust || (cust.status !== 'waiting' && cust.status !== 'entering')) continue;
    for (let i = 0; i < cust.items.length; i++) {
      if (plateMatchesOrderItem(plate, cust.items[i])) {
        const ratio = cust.patience / cust.maxPatience;
        if (ratio < lowestRatio) {
          lowestRatio = ratio;
          bestSeat = s;
          bestItem = i;
        }
      }
    }
  }
  return bestSeat >= 0 ? { seatIdx: bestSeat, itemIdx: bestItem } : null;
}

/* ---- FEVER MODE ---- */
function activateFever(reasonText) {
  state.feverActive = true;
  state.feverTimer = state.feverDuration;
  state.feverMeter = 100;
  audio.playFeverStart();
  audio.setFeverBgm(true);
  state.shakeAmt = Math.max(state.shakeAmt, 7);

  // Boost patience of all waiting customers slightly!
  for (let i = 0; i < state.seats.length; i++) {
    const c = state.seats[i];
    if (c && c.status === 'waiting') {
      c.patience = Math.min(c.maxPatience, c.patience + c.maxPatience * 0.16);
      c.reactMood = 'smile';
      c.reactTimer = 0.8;
    }
  }

  spawnStarburst(600, 170, reasonText || 'GIỜ VÀNG x2!', '#fde047', '#be123c');
  spawnParticles(600, 180, ['#fde047', '#ec4899', '#38bdf8', '#4ade80'], 28, { spdMin: 110, spdMax: 320, grav: 160, shape: 'star' });
  showStageToast('🔥 GIỜ VÀNG SIÊU SALE (12s): Doanh thu x2 • Nướng & Rót siêu tốc • Khách siêu kiên nhẫn!', 3.2);
}

/* ---- MILK TEA BAR ACTIONS ---- */
function clickTeaTap(tapIdx) {
  if (state.phase !== 'playing') return;
  const tea = TEA_FLAVORS[tapIdx];
  if (!tea) return;
  if (!isUnlocked(tea.unlockDay)) {
    audio.playWrong();
    showStageToast('🔒 ' + tea.name + ' mở khóa ở Ngày ' + tea.unlockDay + '!', 1.8);
    return;
  }

  // Choose an empty drink slot (prefer selected if empty)
  let slotIdx = -1;
  if (state.drinks[state.selectedDrinkIdx] && state.drinks[state.selectedDrinkIdx].status === 'empty') {
    slotIdx = state.selectedDrinkIdx;
  } else {
    for (let i = 0; i < state.drinks.length; i++) {
      if (state.drinks[i].status === 'empty') { slotIdx = i; break; }
    }
  }

  if (slotIdx === -1) {
    audio.playWrong();
    showStageToast('🧋 Khay ly đang đầy! Giao hoặc đổ bớt ly nha!', 1.7);
    return;
  }

  const turboLv = saveData.upgrades.teaTurbo || 1;
  const sweetMin = turboLv >= 3 ? 0.64 : (turboLv === 2 ? 0.70 : 0.75);
  const sweetMax = turboLv >= 3 ? 0.95 : (turboLv === 2 ? 0.94 : 0.92);

  const d = state.drinks[slotIdx];
  d.status = 'pouring';
  d.flavor = tea.id;
  d.toppings = [];
  d.fill = 0.04;
  d.sweetMin = sweetMin;
  d.sweetMax = sweetMax;
  d.perfectPour = false;
  d.sealProg = 0;
  d.wobble = 0.35;
  d.popAnim = 1;

  state.selectedDrinkIdx = slotIdx;
  state.tapAnims[tapIdx] = 1;
  audio.playClick();

  const slotR = LAYOUT.drinkSlots[slotIdx];
  spawnParticles(slotR.cx, slotR.cy - 20, [tea.liquidTop, tea.foamColor], 8, { spdMin: 35, spdMax: 90, upward: true });
}

function stopPourAtSlot(slotIdx, allowEarly) {
  const d = state.drinks[slotIdx];
  if (!d || d.status !== 'pouring') return false;
  const slotR = LAYOUT.drinkSlots[slotIdx];

  if (d.fill >= d.sweetMin && d.fill <= d.sweetMax) {
    d.perfectPour = true;
    d.fill = 0.91;
    d.status = 'open';
    d.popAnim = 1;
    audio.playSweetSpot();
    spawnPopup(slotR.cx, slotR.cy - 44, '★ CHUẨN VỊ!', '#fef08a', 20);
    spawnParticles(slotR.cx, slotR.cy - 14, ['#fde047', '#ffffff', '#fb923c'], 16, { shape: 'star', spdMin: 70, spdMax: 185 });
    return true;
  } else if (allowEarly && d.fill >= 0.45) {
    d.fill = Math.max(0.76, d.fill);
    d.status = 'open';
    d.popAnim = 0.6;
    audio.playClick();
    return true;
  }
  return false;
}

function clickDrinkTopping(topIdx) {
  if (state.phase !== 'playing') return;
  const top = TEA_TOPPINGS[topIdx];
  if (!top) return;
  if (!isUnlocked(top.unlockDay)) {
    audio.playWrong();
    showStageToast('🔒 ' + top.name + ' mở khóa ở Ngày ' + top.unlockDay + '!', 1.8);
    return;
  }

  // Pick selected open/pouring cup first, else any other open/pouring cup
  let slotIdx = -1;
  const sel = state.drinks[state.selectedDrinkIdx];
  if (sel && (sel.status === 'open' || sel.status === 'pouring')) {
    slotIdx = state.selectedDrinkIdx;
  } else {
    for (let i = 0; i < state.drinks.length; i++) {
      if (state.drinks[i].status === 'open' || state.drinks[i].status === 'pouring') {
        slotIdx = i;
        break;
      }
    }
  }

  if (slotIdx === -1) {
    audio.playWrong();
    showStageToast('🧋 Rót trà sữa vào ly trước rồi hãy thêm topping nhé!', 1.8);
    return;
  }

  const d = state.drinks[slotIdx];
  // If pouring and past halfway, cleanly finish pour (even granting sweet spot if inside!)
  if (d.status === 'pouring') {
    if (d.fill >= 0.45) {
      stopPourAtSlot(slotIdx, true);
    } else {
      d.fill = 0.82;
      d.status = 'open';
    }
  }

  if (d.toppings.indexOf(top.id) !== -1) {
    audio.playWrong();
    showStageToast('✨ Ly này đã có ' + top.name + ' rồi!', 1.3);
    return;
  }

  d.toppings.push(top.id);
  d.wobble = 0.55;
  d.popAnim = 0.7;
  state.selectedDrinkIdx = slotIdx;
  state.teaTopAnims[topIdx] = 1;
  audio.playTopping(top.id);

  const slotR = LAYOUT.drinkSlots[slotIdx];
  spawnParticles(slotR.cx, slotR.cy - 22, [top.color, '#ffffff', '#fde047'], 10, { spdMin: 40, spdMax: 110, upward: true });
}

function sealDrinkAt(slotIdx) {
  const d = state.drinks[slotIdx];
  if (!d) return false;
  if (d.status === 'pouring') {
    if (d.fill >= 0.45) stopPourAtSlot(slotIdx, true);
    else { d.fill = 0.82; d.status = 'open'; }
  }
  if (d.status !== 'open') return false;

  d.status = 'sealing';
  d.sealProg = 0;
  state.selectedDrinkIdx = slotIdx;
  state.sealPressAnim = 1;
  audio.playSealShake();

  const slotR = LAYOUT.drinkSlots[slotIdx];
  spawnParticles(slotR.cx, slotR.cy - 28, ['#ffffff', '#38bdf8', '#fde047'], 12, { spdMin: 55, spdMax: 145 });
  return true;
}

function clickSealButton() {
  if (state.phase !== 'playing') return;
  const sel = state.drinks[state.selectedDrinkIdx];
  if (sel && (sel.status === 'open' || sel.status === 'pouring')) {
    sealDrinkAt(state.selectedDrinkIdx);
    return;
  }
  for (let i = 0; i < state.drinks.length; i++) {
    if (state.drinks[i].status === 'open' || state.drinks[i].status === 'pouring') {
      sealDrinkAt(i);
      return;
    }
  }
  audio.playWrong();
  showStageToast('🧋 Rót trà sữa xong mới bấm Lắc & Dập Nắp nhé!', 1.6);
}

function clickDrinkSlot(slotIdx) {
  if (state.phase !== 'playing') return;
  const d = state.drinks[slotIdx];
  if (!d || d.status === 'empty') return;

  state.selectedDrinkIdx = slotIdx;

  if (d.status === 'pouring') {
    stopPourAtSlot(slotIdx, true);
    return;
  }

  if (d.status === 'open') {
    // Smart convenience: if this open cup already matches a customer order, tapping it seals & shakes!
    if (findBestCustomerForDrink(d, true)) {
      sealDrinkAt(slotIdx);
    } else {
      d.popAnim = 0.5;
      audio.playClick();
    }
    return;
  }

  if (d.status === 'ready') {
    const match = findBestCustomerForDrink(d, false);
    if (match) {
      serveDrinkToCustomer(slotIdx, match.seatIdx, match.itemIdx);
    } else {
      d.wobble = 0.5;
      audio.playWrong();
      showStageToast('😅 Chưa có khách đặt ly này! Kéo ra 🗑️ để đổ bỏ.', 1.7);
    }
  }
}

function trashDrinkSlot(slotIdx) {
  if (state.phase !== 'playing') return;
  let target = slotIdx;
  if (target === undefined || target < 0 || state.drinks[target].status === 'empty') {
    if (state.drinks[state.selectedDrinkIdx] && state.drinks[state.selectedDrinkIdx].status !== 'empty') {
      target = state.selectedDrinkIdx;
    } else {
      target = -1;
      for (let i = 0; i < state.drinks.length; i++) {
        if (state.drinks[i].status !== 'empty') { target = i; break; }
      }
    }
  }
  if (target < 0) return;

  const slotR = LAYOUT.drinkSlots[target];
  state.drinks[target] = makeEmptyDrink();
  audio.playTrash();
  spawnParticles(slotR.cx, slotR.cy, ['#cbd5e1', '#94a3b8'], 10, { spdMin: 40, spdMax: 120 });
}

/* ---- BAKERY OVEN & DECORATING ACTIONS ---- */
function isOvenSlotReservedByFly(ovenIdx) {
  for (let i = 0; i < state.flyItems.length; i++) {
    const f = state.flyItems[i];
    if (f.type === 'dough_to_oven' && f.targetIdx === ovenIdx) return true;
  }
  return false;
}

function isPlateReservedByFly(plateIdx) {
  for (let i = 0; i < state.flyItems.length; i++) {
    const f = state.flyItems[i];
    if (f.type === 'cake_to_plate' && f.targetIdx === plateIdx) return true;
  }
  return false;
}

function clickDoughTray(cakeIdx) {
  if (state.phase !== 'playing') return;
  const cake = CAKE_TYPES[cakeIdx];
  if (!cake) return;
  if (!isUnlocked(cake.unlockDay)) {
    audio.playWrong();
    showStageToast('🔒 Bánh ' + cake.name + ' mở khóa ở Ngày ' + cake.unlockDay + '!', 1.8);
    return;
  }

  let emptyIdx = -1;
  for (let i = 0; i < state.ovens.length; i++) {
    if (state.ovens[i].status === 'empty' && !isOvenSlotReservedByFly(i)) {
      emptyIdx = i;
      break;
    }
  }
  if (emptyIdx === -1) {
    audio.playWrong();
    showStageToast('🔥 Lò nướng đang đầy bánh! Chờ lấy bánh ra nhé!', 1.7);
    return;
  }

  state.doughAnims[cakeIdx] = 1;
  audio.playDoughHop();

  const fromR = LAYOUT.doughBtns[cakeIdx];
  const ovenRects = getOvenSlotRects(state.ovens.length);
  const toR = ovenRects[emptyIdx];

  spawnFlyItem({
    type: 'dough_to_oven',
    cakeId: cake.id,
    targetIdx: emptyIdx,
    x0: fromR.x + fromR.w * 0.5,
    y0: fromR.y + fromR.h * 0.45,
    x1: toR.cx,
    y1: toR.cy,
    dur: 0.22,
    arc: 55
  });
}

function clickOvenSlot(ovenIdx) {
  if (state.phase !== 'playing') return;
  const ov = state.ovens[ovenIdx];
  if (!ov || ov.status === 'empty') return;

  const ovenRects = getOvenSlotRects(state.ovens.length);
  const fromR = ovenRects[ovenIdx];

  if (ov.status === 'burnt') {
    state.ovens[ovenIdx] = makeEmptyOven();
    audio.playTrash();
    spawnParticles(fromR.cx, fromR.cy, ['#334155', '#64748b', '#1e293b'], 14, { spdMin: 50, spdMax: 140 });
    spawnPopup(fromR.cx, fromR.cy - 20, '🗑️ Đã vứt khét!', '#fca5a5', 16);
    return;
  }

  if (ov.status === 'baking') {
    ov.bounce = 0.5;
    audio.playWrong();
    showStageToast('⏳ Bánh đang nở trong lò, chờ vòng VÀNG RUỘM nhé!', 1.5);
    return;
  }

  // Status is 'golden' or 'warning' -> move to an empty plate!
  let plateIdx = -1;
  for (let i = 0; i < state.plates.length; i++) {
    if (!state.plates[i].cakeId && !isPlateReservedByFly(i)) {
      plateIdx = i;
      break;
    }
  }
  if (plateIdx === -1) {
    audio.playWrong();
    showStageToast('🍽️ Hết đĩa trống! Giao bánh hoặc dọn đĩa trước nhé!', 1.7);
    return;
  }

  const isPerfect = ov.status === 'golden';
  const cakeId = ov.cakeId;
  state.ovens[ovenIdx] = makeEmptyOven();

  const plateRects = getPlateSlotRects(state.plates.length);
  const toR = plateRects[plateIdx];

  if (isPerfect) {
    audio.playSweetSpot();
    spawnPopup(fromR.cx, fromR.cy - 30, '★ VÀNG RUỘM!', '#fef08a', 19);
    spawnParticles(fromR.cx, fromR.cy, ['#fde047', '#fb923c', '#ffffff'], 15, { shape: 'star', spdMin: 60, spdMax: 165 });
  } else {
    audio.playClick();
  }

  spawnFlyItem({
    type: 'cake_to_plate',
    cakeId: cakeId,
    perfectBake: isPerfect,
    targetIdx: plateIdx,
    x0: fromR.cx,
    y0: fromR.cy,
    x1: toR.cx,
    y1: toR.cy,
    dur: 0.24,
    arc: 68
  });
}

function clickCakeTopping(topIdx) {
  if (state.phase !== 'playing') return;
  const top = CAKE_TOPPINGS[topIdx];
  if (!top) return;
  if (!isUnlocked(top.unlockDay)) {
    audio.playWrong();
    showStageToast('🔒 ' + top.name + ' mở khóa ở Ngày ' + top.unlockDay + '!', 1.8);
    return;
  }

  let plateIdx = -1;
  if (state.plates[state.selectedPlateIdx] && state.plates[state.selectedPlateIdx].cakeId) {
    plateIdx = state.selectedPlateIdx;
  } else {
    for (let i = 0; i < state.plates.length; i++) {
      if (state.plates[i].cakeId) { plateIdx = i; break; }
    }
  }

  if (plateIdx === -1) {
    audio.playWrong();
    showStageToast('🧁 Nướng bánh và lấy ra đĩa trước khi phủ kem nhé!', 1.8);
    return;
  }

  const plate = state.plates[plateIdx];
  if (plate.toppings.indexOf(top.id) !== -1) {
    audio.playWrong();
    showStageToast('✨ Bánh này đã phủ ' + top.shortName + ' rồi!', 1.3);
    return;
  }

  plate.toppings.push(top.id);
  plate.bounce = 0.7;
  plate.drizzleAnim = 1;
  plate.drizzleColor = top.color;
  state.selectedPlateIdx = plateIdx;
  state.cakeTopAnims[topIdx] = 1;
  audio.playTopping(top.id);

  const plateRects = getPlateSlotRects(state.plates.length);
  const pr = plateRects[plateIdx];
  spawnParticles(pr.cx, pr.cy - 10, [top.color, top.accent, '#ffffff', '#fde047'], 12, { spdMin: 45, spdMax: 125, upward: true });
}

function clickPlateSlot(plateIdx) {
  if (state.phase !== 'playing') return;
  const plate = state.plates[plateIdx];
  if (!plate || !plate.cakeId) return;

  state.selectedPlateIdx = plateIdx;
  const match = findBestCustomerForPlate(plate);
  if (match) {
    servePlateToCustomer(plateIdx, match.seatIdx, match.itemIdx);
  } else {
    plate.bounce = 0.55;
    audio.playClick();
  }
}

function trashPlateSlot(plateIdx) {
  if (state.phase !== 'playing') return;
  let target = plateIdx;
  if (target === undefined || target < 0 || !state.plates[target] || !state.plates[target].cakeId) {
    if (state.plates[state.selectedPlateIdx] && state.plates[state.selectedPlateIdx].cakeId) {
      target = state.selectedPlateIdx;
    } else {
      target = -1;
      for (let i = 0; i < state.plates.length; i++) {
        if (state.plates[i].cakeId) { target = i; break; }
      }
    }
  }
  if (target < 0) return;

  const plateRects = getPlateSlotRects(state.plates.length);
  const pr = plateRects[target];
  state.plates[target] = makeEmptyPlate();
  audio.playTrash();
  spawnParticles(pr.cx, pr.cy, ['#cbd5e1', '#94a3b8'], 10, { spdMin: 40, spdMax: 120 });
}

/* ---- SERVING TO CUSTOMERS (BOTH TAP & DRAG-AND-DROP) ---- */
function serveDrinkToCustomer(slotIdx, seatIdx, itemIdx) {
  const drink = state.drinks[slotIdx];
  const cust = state.seats[seatIdx];
  if (!drink || drink.status !== 'ready' || !cust) return false;
  const item = cust.items[itemIdx];
  if (!item || item.served || item.incoming) return false;

  item.incoming = true;
  const snapshot = {
    kind: 'drink',
    flavor: drink.flavor,
    toppings: drink.toppings.slice(),
    perfect: !!drink.perfectPour
  };
  state.drinks[slotIdx] = makeEmptyDrink();

  const fromR = LAYOUT.drinkSlots[slotIdx];
  const seatL = LAYOUT.seats[seatIdx];

  spawnFlyItem({
    type: 'serve_item',
    dish: snapshot,
    seatIdx: seatIdx,
    itemIdx: itemIdx,
    x0: state.drag.active ? state.drag.x : fromR.cx,
    y0: state.drag.active ? state.drag.y : fromR.cy,
    x1: seatL.charX + 26,
    y1: seatL.charY - 68,
    dur: 0.26,
    arc: 85
  });
  audio.playClick();
  return true;
}

function servePlateToCustomer(plateIdx, seatIdx, itemIdx) {
  const plate = state.plates[plateIdx];
  const cust = state.seats[seatIdx];
  if (!plate || !plate.cakeId || !cust) return false;
  const item = cust.items[itemIdx];
  if (!item || item.served || item.incoming) return false;

  item.incoming = true;
  const snapshot = {
    kind: 'cake',
    cakeId: plate.cakeId,
    toppings: plate.toppings.slice(),
    perfect: !!plate.perfectBake
  };
  state.plates[plateIdx] = makeEmptyPlate();

  const plateRects = getPlateSlotRects(state.plates.length);
  const fromR = plateRects[plateIdx];
  const seatL = LAYOUT.seats[seatIdx];

  spawnFlyItem({
    type: 'serve_item',
    dish: snapshot,
    seatIdx: seatIdx,
    itemIdx: itemIdx,
    x0: state.drag.active ? state.drag.x : fromR.cx,
    y0: state.drag.active ? state.drag.y : fromR.cy,
    x1: seatL.charX + 26,
    y1: seatL.charY - 68,
    dur: 0.26,
    arc: 85
  });
  audio.playClick();
  return true;
}

function tryDropOnCustomer(kind, idx, seatIdx) {
  const cust = state.seats[seatIdx];
  if (!cust || (cust.status !== 'waiting' && cust.status !== 'entering')) return false;

  if (kind === 'drink') {
    const drink = state.drinks[idx];
    if (!drink || drink.status !== 'ready') return false;
    for (let i = 0; i < cust.items.length; i++) {
      if (drinkMatchesOrderItem(drink, cust.items[i])) {
        return serveDrinkToCustomer(idx, seatIdx, i);
      }
    }
  } else if (kind === 'plate') {
    const plate = state.plates[idx];
    if (!plate || !plate.cakeId) return false;
    for (let i = 0; i < cust.items.length; i++) {
      if (plateMatchesOrderItem(plate, cust.items[i])) {
        return servePlateToCustomer(idx, seatIdx, i);
      }
    }
  }

  // Wrong recipe for this customer -> humorous shake, don't destroy player's dish!
  cust.reactMood = 'wrong';
  cust.reactTimer = 0.7;
  audio.playWrong();
  const seatL = LAYOUT.seats[seatIdx];
  spawnPopup(seatL.charX, seatL.charY - 125, 'Nhầm món rồi! 😅', '#fca5a5', 18);
  return false;
}

function completeServeArrival(seatIdx, itemIdx, dish) {
  const cust = state.seats[seatIdx];
  if (!cust || cust.status === 'angry') return;
  const item = cust.items[itemIdx];
  if (!item || item.served) return;

  item.served = true;
  item.incoming = false;
  if (dish.perfect) {
    cust.hadPerfectDish = true;
    state.perfectCount++;
  }

  // Compute item base price
  let basePrice = 0;
  if (dish.kind === 'drink') {
    basePrice += getTeaById(dish.flavor).price;
    for (let i = 0; i < dish.toppings.length; i++) basePrice += getTeaTopById(dish.toppings[i]).price;
  } else {
    basePrice += getCakeById(dish.cakeId).price;
    for (let i = 0; i < dish.toppings.length; i++) basePrice += getCakeTopById(dish.toppings[i]).price;
  }

  const patRatio = cust.patience / Math.max(1, cust.maxPatience);
  const vibeLv = saveData.upgrades.cafeVibe || 1;
  const vibeTipMul = 1 + (vibeLv - 1) * 0.18;

  let tipRatio = 0;
  if (dish.perfect) tipRatio += 0.32;
  if (patRatio >= 0.6) tipRatio += 0.22;
  else if (patRatio >= 0.35) tipRatio += 0.1;

  // Check if all items in this customer's order are now served
  let allDone = true;
  for (let i = 0; i < cust.items.length; i++) {
    if (!cust.items[i].served) { allDone = false; break; }
  }

  const nextCombo = allDone ? (state.combo + 1) : Math.max(1, state.combo);
  const comboMul = 1 + Math.min(0.65, Math.max(0, nextCombo - 1) * 0.11);
  const feverMul = state.feverActive ? 2 : 1;

  let tipAmount = Math.round(basePrice * tipRatio * cust.persona.tipMul * vibeTipMul);
  if (allDone && cust.items.length > 1) tipAmount += 18; // Combo 2-item bonus!
  if (allDone && cust.persona.isCritic && cust.hadPerfectDish) tipAmount += 55;

  const totalEarned = Math.round((basePrice + tipAmount) * comboMul * feverMul);
  state.revenue += totalEarned;
  state.tips += Math.round(tipAmount * comboMul * feverMul);

  const seatL = LAYOUT.seats[seatIdx];

  // Fly golden coin to cash register!
  spawnFlyItem({
    type: 'coin',
    x0: seatL.charX + 20,
    y0: seatL.charY - 75,
    x1: LAYOUT.registerCenter.x,
    y1: LAYOUT.registerCenter.y + 18,
    dur: 0.42,
    arc: 70
  });

  if (allDone) {
    state.combo = nextCombo;
    if (state.combo > state.maxCombo) state.maxCombo = state.combo;
    state.comboTimer = 9.0;
    state.servedCount++;

    cust.status = 'happy';
    cust.animProg = 0;
    audio.playServe(state.combo, dish.perfect || cust.hadPerfectDish);

    // Build Fever gauge
    if (!state.feverActive) {
      let gain = dish.perfect || cust.hadPerfectDish ? 25 : 17;
      if (cust.items.length > 1) gain += 8;
      if (cust.persona.isCritic && cust.hadPerfectDish && patRatio >= 0.35) {
        gain = 100;
      }
      state.feverMeter = Math.min(100, state.feverMeter + gain);
      if (state.feverMeter >= 100) {
        activateFever(cust.persona.isCritic ? '5 SAO!! x2!' : 'GIỜ VÀNG x2!');
      }
    }

    // Juicy comic starbursts & popups
    const praise = cust.persona.isCritic
      ? '5 SAO!!'
      : (state.combo >= 4 ? ('COMBO x' + state.combo + '!') : (cust.hadPerfectDish ? 'NGON XỈU!' : 'CHỐT ĐƠN!'));
    spawnStarburst(seatL.charX + 36, seatL.charY - 122, praise, '#ffe600', '#dc2626');
    spawnPopup(seatL.charX, seatL.charY - 154, '+' + totalEarned + 'k' + (state.feverActive ? ' 🔥x2' : ''), '#76ff03', 24);
    spawnParticles(seatL.charX, seatL.charY - 75, ['#f43f5e', '#fde047', '#38bdf8', '#4ade80'], 18, { shape: 'heart', spdMin: 60, spdMax: 185, upward: true });
  } else {
    // Partial combo served: boost patience & smile!
    cust.patience = Math.min(cust.maxPatience, cust.patience + cust.maxPatience * 0.22);
    cust.reactMood = 'smile';
    cust.reactTimer = 0.85;
    audio.playServe(1, dish.perfect);
    spawnPopup(seatL.charX, seatL.charY - 132, '+' + totalEarned + 'k • Còn 1 món!', '#fff176', 20);
    spawnParticles(seatL.charX, seatL.charY - 70, ['#fde047', '#4ade80', '#ffffff'], 12, { shape: 'star', spdMin: 50, spdMax: 130, upward: true });
  }

  updateHUD();
}

/* ---- INTERACTIVE CANDY JAR & SERVICE BELL ---- */
function clickCandyJar() {
  if (state.phase !== 'playing') return;
  if (state.candiesLeft <= 0) {
    audio.playWrong();
    showStageToast('🍭 Hết Kẹo Dỗ hôm nay! Nâng cấp Hũ Kẹo ở Shop nhé!', 1.9);
    return;
  }

  // Find waiting customer with lowest patience ratio
  let targetIdx = -1;
  let lowest = 1.01;
  for (let i = 0; i < state.seats.length; i++) {
    const c = state.seats[i];
    if (c && c.status === 'waiting') {
      const r = c.patience / c.maxPatience;
      if (r < lowest) { lowest = r; targetIdx = i; }
    }
  }

  if (targetIdx === -1) {
    audio.playWrong();
    showStageToast('🍭 Chưa có khách đang chờ để tặng kẹo!', 1.5);
    return;
  }

  state.candiesLeft--;
  audio.playCandy();
  const from = LAYOUT.candyBtn;
  const to = LAYOUT.seats[targetIdx];
  spawnFlyItem({
    type: 'candy',
    seatIdx: targetIdx,
    x0: from.x + from.w * 0.5,
    y0: from.y + from.h * 0.45,
    x1: to.charX,
    y1: to.charY - 78,
    dur: 0.32,
    arc: 95
  });
}

function clickServiceBell() {
  if (state.phase !== 'playing') return;
  if (state.bellCooldown > 0) return;

  let emptyCount = 0;
  for (let i = 0; i < state.seats.length; i++) if (!state.seats[i]) emptyCount++;
  if (emptyCount === 0) {
    audio.playClick();
    showStageToast('🔔 Bàn đang kín khách rồi bếp ơi!', 1.3);
    return;
  }

  state.bellCooldown = 2.4;
  state.manekiBounce = 1;
  audio.playOvenDing();
  spawnCustomer();
  if (emptyCount === 3) {
    state.revenue += 10;
    spawnPopup(LAYOUT.bellBtn.x + 50, LAYOUT.bellBtn.y, '+10k Gọi nhanh!', '#fef08a', 17);
    updateHUD();
  }
}

/* ---- QUICK SPACEBAR ACTION (PRECISION STOP / SEAL / QUICK SERVE) ---- */
function triggerQuickSpaceAction() {
  if (state.phase !== 'playing') return;

  // Priority 1: If a cup is currently pouring inside sweet spot -> hit Sweet Spot!
  for (let i = 0; i < state.drinks.length; i++) {
    const d = state.drinks[i];
    if (d.status === 'pouring' && d.fill >= d.sweetMin && d.fill <= d.sweetMax) {
      stopPourAtSlot(i, true);
      return;
    }
  }

  // Priority 2: If an oven has a Golden Perfect cake & a free plate -> pull it!
  let hasFreePlate = false;
  for (let i = 0; i < state.plates.length; i++) {
    if (!state.plates[i].cakeId && !isPlateReservedByFly(i)) { hasFreePlate = true; break; }
  }
  if (hasFreePlate) {
    for (let i = 0; i < state.ovens.length; i++) {
      if (state.ovens[i].status === 'golden' || state.ovens[i].status === 'warning') {
        clickOvenSlot(i);
        return;
      }
    }
  }

  // Priority 3: Serve any READY drink that matches a customer
  for (let i = 0; i < state.drinks.length; i++) {
    const d = state.drinks[i];
    if (d.status === 'ready') {
      const m = findBestCustomerForDrink(d, false);
      if (m) { serveDrinkToCustomer(i, m.seatIdx, m.itemIdx); return; }
    }
  }

  // Priority 4: Serve any PLATE that matches a customer
  for (let i = 0; i < state.plates.length; i++) {
    const p = state.plates[i];
    if (p.cakeId) {
      const m = findBestCustomerForPlate(p);
      if (m) { servePlateToCustomer(i, m.seatIdx, m.itemIdx); return; }
    }
  }

  // Priority 5: Seal any OPEN drink that matches a customer
  for (let i = 0; i < state.drinks.length; i++) {
    const d = state.drinks[i];
    if (d.status === 'open' && findBestCustomerForDrink(d, true)) {
      sealDrinkAt(i);
      return;
    }
  }
}

/* ---- END OF DAY & PERSISTENCE ---- */
function finishDay() {
  state.phase = 'result';
  state.drag.active = false;
  audio.stopBgm();

  const cfg = state.dayCfg;
  let stars = 0;
  if (state.revenue >= cfg.target3) stars = 3;
  else if (state.revenue >= cfg.target2) stars = 2;
  else if (state.revenue >= cfg.target1) stars = 1;

  const won = state.isEndless ? (state.revenue > 0) : (stars >= 1);
  audio.playDayEnd(won);

  // Add earned revenue into Shop Bank!
  saveData.bank += state.revenue;

  let unlockedMsg = '';
  if (state.isEndless) {
    if (state.revenue > saveData.endlessBest) {
      saveData.endlessBest = state.revenue;
      unlockedMsg = '🏆 KỶ LỤC VÔ TẬN MỚI: ' + state.revenue + 'k!';
    }
  } else {
    const key = String(state.dayNum);
    if (!saveData.dayBest[key] || state.revenue > saveData.dayBest[key]) {
      saveData.dayBest[key] = state.revenue;
    }
    if (stars > (saveData.dayStars[key] || 0)) {
      saveData.dayStars[key] = stars;
    }
    if (won && state.dayNum >= saveData.unlockedDay && state.dayNum < 8) {
      saveData.unlockedDay = state.dayNum + 1;
      const nextCfg = DAYS[saveData.unlockedDay - 1];
      unlockedMsg = '🎉 MỞ KHÓA ' + nextCfg.title.toUpperCase() + '!';
    }
  }

  persistSaveData();
  updateHUD(true);

  if (typeof window.showResultModal === 'function') {
    window.showResultModal(won, stars, unlockedMsg);
  }
}

/* ---- MAIN 60FPS SIMULATION UPDATE ---- */
function updateGame(dt) {
  state.animTime += dt;

  // Ambient clouds drift gently in all phases
  for (let i = 0; i < state.clouds.length; i++) {
    const cl = state.clouds[i];
    cl.x += cl.spd * dt;
    if (cl.x > VIEW_W + 70) cl.x = -70;
  }

  // Toast timer
  if (state.toastTimer > 0) {
    state.toastTimer -= dt;
    if (state.toastTimer <= 0) {
      DOM.stageToast.classList.add('hidden');
    }
  }

  // Button bounce decays
  if (state.shakeAmt > 0) state.shakeAmt = Math.max(0, state.shakeAmt - dt * 26);
  if (state.manekiBounce > 0) state.manekiBounce = Math.max(0, state.manekiBounce - dt * 3.5);
  if (state.registerBounce > 0) state.registerBounce = Math.max(0, state.registerBounce - dt * 4);
  if (state.sealPressAnim > 0) state.sealPressAnim = Math.max(0, state.sealPressAnim - dt * 3.2);
  for (let i = 0; i < state.tapAnims.length; i++) if (state.tapAnims[i] > 0) state.tapAnims[i] = Math.max(0, state.tapAnims[i] - dt * 4.5);
  for (let i = 0; i < state.doughAnims.length; i++) if (state.doughAnims[i] > 0) state.doughAnims[i] = Math.max(0, state.doughAnims[i] - dt * 4.5);
  for (let i = 0; i < state.teaTopAnims.length; i++) if (state.teaTopAnims[i] > 0) state.teaTopAnims[i] = Math.max(0, state.teaTopAnims[i] - dt * 4.5);
  for (let i = 0; i < state.cakeTopAnims.length; i++) if (state.cakeTopAnims[i] > 0) state.cakeTopAnims[i] = Math.max(0, state.cakeTopAnims[i] - dt * 4.5);

  // Update visual FX even during result celebration
  updateFX(dt);

  if (state.phase !== 'playing') return;

  state.elapsed += dt;
  if (state.bellCooldown > 0) state.bellCooldown = Math.max(0, state.bellCooldown - dt);

  // Combo decay timer
  if (state.combo > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) {
      state.combo = 0;
    }
  }

  // Fever timer
  if (state.feverActive) {
    state.feverTimer -= dt;
    if (state.feverTimer <= 0) {
      state.feverActive = false;
      state.feverTimer = 0;
      state.feverMeter = 0;
      audio.setFeverBgm(false);
    }
  }

  // Day clock
  if (!state.isEndless) {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      finishDay();
      return;
    }
  }

  // Customer spawning
  let emptySeats = 0;
  for (let i = 0; i < state.seats.length; i++) if (!state.seats[i]) emptySeats++;

  if (emptySeats > 0) {
    const canSpawnMore = state.isEndless || state.timeLeft > 7.5;
    if (canSpawnMore) {
      state.spawnTimer -= dt * (emptySeats === 3 ? 1.75 : 1.0);
      if (state.spawnTimer <= 0) {
        spawnCustomer();
        const endlessFaster = state.isEndless ? Math.max(0.55, 1 - state.elapsed * 0.0018) : 1;
        state.spawnTimer = state.dayCfg.spawnInterval * endlessFaster * (0.85 + Math.random() * 0.3);
      }
    }
  }

  // Update customers
  for (let i = 0; i < state.seats.length; i++) {
    const c = state.seats[i];
    if (!c) continue;
    c.bobPhase += dt * (state.feverActive ? 6.5 : 3.8);

    // Blink animation
    c.blinkTimer -= dt;
    if (c.blinkTimer <= 0) {
      c.blinkDur = 0.13;
      c.blinkTimer = 2.0 + Math.random() * 3.2;
    }
    if (c.blinkDur > 0) c.blinkDur -= dt;
    if (c.reactTimer > 0) c.reactTimer -= dt;

    if (c.status === 'entering') {
      c.animProg += dt / 0.42;
      if (c.animProg >= 1) {
        c.animProg = 1;
        c.status = 'waiting';
      }
    } else if (c.status === 'waiting') {
      if (!state.feverActive) {
        c.patience -= dt;
      }
      if (c.patience <= 0) {
        c.patience = 0;
        c.status = 'angry';
        c.animProg = 0;
        state.combo = 0;
        state.lostCount++;
        state.feverMeter = Math.max(0, state.feverMeter - 18);
        state.shakeAmt = 6;
        audio.playCustomerAngry();

        const seatL = LAYOUT.seats[i];
        spawnStarburst(seatL.charX + 20, seatL.charY - 125, 'LÂU QUÁ!!', '#fecaca', '#b91c1c');
        spawnParticles(seatL.charX, seatL.charY - 95, ['#ef4444', '#94a3b8'], 12, { spdMin: 50, spdMax: 130, upward: true });

        if (state.isEndless && state.lostCount >= state.maxEndlessLost) {
          finishDay();
          return;
        }
      }
    } else if (c.status === 'happy') {
      c.animProg += dt / 0.82;
      if (c.animProg >= 1) {
        state.seats[i] = null;
      }
    } else if (c.status === 'angry') {
      c.animProg += dt / 0.65;
      if (c.animProg >= 1) {
        state.seats[i] = null;
      }
    }
  }

  // Update Milk Tea Drinks
  const turboLv = saveData.upgrades.teaTurbo || 1;
  const pourSpeed = (0.46 + (turboLv - 1) * 0.13) * (state.feverActive ? 1.38 : 1.0);
  const sealSpeed = (2.6 + (turboLv - 1) * 0.65) * (state.feverActive ? 1.3 : 1.0);

  for (let i = 0; i < state.drinks.length; i++) {
    const d = state.drinks[i];
    if (d.wobble > 0) d.wobble = Math.max(0, d.wobble - dt * 2.8);
    if (d.popAnim > 0) d.popAnim = Math.max(0, d.popAnim - dt * 3.8);

    if (d.status === 'pouring') {
      d.fill += pourSpeed * dt;
      audio.playPourTick(d.fill);
      if (d.fill >= 1.0) {
        d.fill = 1.0;
        d.status = 'open';
        d.popAnim = 0.5;
      }
    } else if (d.status === 'sealing') {
      d.sealProg += sealSpeed * dt;
      d.wobble = 0.65;
      if (d.sealProg >= 1.0) {
        d.sealProg = 1.0;
        d.status = 'ready';
        d.popAnim = 1.0;
        const slotR = LAYOUT.drinkSlots[i];
        spawnParticles(slotR.cx, slotR.cy - 28, ['#fde047', '#38bdf8', '#ffffff'], 12, { shape: 'star', spdMin: 55, spdMax: 145 });
      }
    }
  }

  // Update Bakery Ovens
  const ovenLv = saveData.upgrades.ovenSpeed || 1;
  const antiBurnLv = saveData.upgrades.antiBurn || 1;
  const bakeSpeedMul = (1 + (ovenLv - 1) * 0.22) * (state.feverActive ? 1.55 : 1.0);
  const burnExtendMul = 1 + (antiBurnLv - 1) * 0.48;

  for (let i = 0; i < state.ovens.length; i++) {
    const ov = state.ovens[i];
    if (ov.bounce > 0) ov.bounce = Math.max(0, ov.bounce - dt * 4);
    if (ov.status === 'empty' || ov.status === 'burnt') continue;

    // Slow down burn countdown during Fever!
    const rate = (ov.status === 'baking') ? bakeSpeedMul : (state.feverActive ? 0.25 : 1 / burnExtendMul);
    ov.elapsed += dt * rate;
    const ratio = ov.elapsed / ov.bakeTime;

    if (ratio < 1.0) {
      ov.status = 'baking';
    } else if (ratio < 1.58) {
      if (ov.status !== 'golden') {
        ov.status = 'golden';
        ov.bounce = 0.9;
        if (!ov.dinged) {
          ov.dinged = true;
          audio.playOvenDing();
          const ovenRects = getOvenSlotRects(state.ovens.length);
          const or = ovenRects[i];
          spawnParticles(or.cx, or.cy - 10, ['#fde047', '#ffffff', '#fb923c'], 10, { shape: 'star', spdMin: 40, spdMax: 110 });
        }
      }
    } else if (ratio < 2.25) {
      ov.status = 'warning';
      ov.warnTimer -= dt;
      if (ov.warnTimer <= 0) {
        ov.warnTimer = 0.55;
        audio.playOvenWarn();
        const ovenRects = getOvenSlotRects(state.ovens.length);
        const or = ovenRects[i];
        spawnParticles(or.cx, or.cy - 18, ['#cbd5e1', '#94a3b8'], 3, { spdMin: 20, spdMax: 55, grav: -60, upward: true });
      }
    } else {
      ov.status = 'burnt';
      ov.bounce = 1;
      audio.playBurn();
      const ovenRects = getOvenSlotRects(state.ovens.length);
      const or = ovenRects[i];
      spawnStarburst(or.cx, or.cy - 26, 'CHÁY KHÉT!', '#fecaca', '#991b1b');
      spawnParticles(or.cx, or.cy - 10, ['#1e293b', '#475569', '#ef4444'], 16, { spdMin: 40, spdMax: 135, grav: -40, upward: true });
    }
  }

  // Update Decorating Plates
  for (let i = 0; i < state.plates.length; i++) {
    const p = state.plates[i];
    if (p.bounce > 0) p.bounce = Math.max(0, p.bounce - dt * 4);
    if (p.drizzleAnim > 0) p.drizzleAnim = Math.max(0, p.drizzleAnim - dt * 2.8);
  }

  // Update Flying Items (reverse loop!)
  for (let i = state.flyItems.length - 1; i >= 0; i--) {
    const f = state.flyItems[i];
    f.t += dt / f.dur;
    if (f.t >= 1) {
      state.flyItems.splice(i, 1);
      handleFlyArrival(f);
    }
  }

  updateHUD();
}

function handleFlyArrival(f) {
  if (f.type === 'dough_to_oven') {
    const ov = state.ovens[f.targetIdx];
    const cake = getCakeById(f.cakeId);
    if (ov && ov.status === 'empty') {
      ov.status = 'baking';
      ov.cakeId = cake.id;
      ov.elapsed = 0;
      ov.bakeTime = cake.bakeTime;
      ov.perfectBake = false;
      ov.dinged = false;
      ov.warnTimer = 0;
      ov.bounce = 0.85;
    }
  } else if (f.type === 'cake_to_plate') {
    const pl = state.plates[f.targetIdx];
    if (pl && !pl.cakeId) {
      pl.cakeId = f.cakeId;
      pl.toppings = [];
      pl.perfectBake = !!f.perfectBake;
      pl.bounce = 0.95;
      pl.drizzleAnim = 0;
      state.selectedPlateIdx = f.targetIdx;
    }
  } else if (f.type === 'serve_item') {
    completeServeArrival(f.seatIdx, f.itemIdx, f.dish);
  } else if (f.type === 'candy') {
    const c = state.seats[f.seatIdx];
    if (c && c.status === 'waiting') {
      const lv = saveData.upgrades.candyJar || 1;
      const healPct = lv >= 3 ? 0.75 : (lv === 2 ? 0.55 : 0.45);
      c.patience = Math.min(c.maxPatience, c.patience + c.maxPatience * healPct);
      c.reactMood = 'candy';
      c.reactTimer = 1.0;
      if (lv >= 3 && !state.feverActive) {
        state.feverMeter = Math.min(100, state.feverMeter + 12);
      }
      const seatL = LAYOUT.seats[f.seatIdx];
      spawnPopup(seatL.charX, seatL.charY - 125, '+KIÊN NHẪN 🍭', '#f472b6', 19);
      spawnParticles(seatL.charX, seatL.charY - 80, ['#f472b6', '#fde047', '#ffffff'], 14, { shape: 'heart', spdMin: 55, spdMax: 145, upward: true });
    }
  } else if (f.type === 'coin') {
    state.registerBounce = 1;
    state.manekiBounce = 1;
    audio.playCoin();
    spawnParticles(LAYOUT.registerCenter.x, LAYOUT.registerCenter.y + 16, ['#fde047', '#f59e0b', '#ffffff'], 8, { shape: 'star', spdMin: 40, spdMax: 110, upward: true });
  }
}

function updateFX(dt) {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      state.particles.splice(i, 1);
      continue;
    }
    p.vy += p.grav * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vrot * dt;
  }

  for (let i = state.popups.length - 1; i >= 0; i--) {
    const pop = state.popups[i];
    pop.life -= dt;
    if (pop.life <= 0) {
      state.popups.splice(i, 1);
      continue;
    }
    pop.y += pop.vy * dt;
    pop.vy *= 0.96;
  }

  for (let i = state.starbursts.length - 1; i >= 0; i--) {
    const sb = state.starbursts[i];
    sb.life -= dt;
    if (sb.life <= 0) {
      state.starbursts.splice(i, 1);
    }
  }
}
