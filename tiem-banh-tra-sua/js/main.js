'use strict';

/* =========================================================================
   TIỆM BÁNH & TRÀ SỮA XÓM TRỌ — INPUTS, OVERLAYS, HIDPI CANVAS & 60FPS LOOP
   ========================================================================= */

let viewScale = 1;
let viewOffX = 0;
let viewOffY = 0;

/* ---- RESPONSIVE HIDPI CANVAS SIZING (DPR clamped <= 2) ---- */
function resizeCanvas() {
  const rect = DOM.stageWrap.getBoundingClientRect();
  const cssW = Math.max(260, Math.floor(rect.width));
  const cssH = Math.max(180, Math.floor(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  DOM.canvas.width = Math.round(cssW * dpr);
  DOM.canvas.height = Math.round(cssH * dpr);

  viewScale = Math.min(DOM.canvas.width / VIEW_W, DOM.canvas.height / VIEW_H);
  viewOffX = Math.floor((DOM.canvas.width - VIEW_W * viewScale) * 0.5);
  viewOffY = Math.floor((DOM.canvas.height - VIEW_H * viewScale) * 0.5);
}

function clientToWorld(clientX, clientY) {
  const rect = DOM.canvas.getBoundingClientRect();
  const dprX = DOM.canvas.width / Math.max(1, rect.width);
  const dprY = DOM.canvas.height / Math.max(1, rect.height);
  const px = (clientX - rect.left) * dprX;
  const py = (clientY - rect.top) * dprY;
  return {
    x: (px - viewOffX) / Math.max(0.001, viewScale),
    y: (py - viewOffY) / Math.max(0.001, viewScale)
  };
}

function renderFittedFrame() {
  const cw = DOM.canvas.width;
  const ch = DOM.canvas.height;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // Cozy bakery warm wood frame padding behind fitted 1200x720 canvas
  const bg = ctx.createLinearGradient(0, 0, 0, ch);
  bg.addColorStop(0, '#7c2d12');
  bg.addColorStop(1, '#451a03');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cw, ch);

  ctx.translate(viewOffX, viewOffY);
  ctx.scale(viewScale, viewScale);
  ctx.beginPath();
  ctx.rect(0, 0, VIEW_W, VIEW_H);
  ctx.clip();

  renderGame();
  ctx.restore();
}

/* =========================================================================
   OVERLAYS: MENU (7 DAYS + ENDLESS), UPGRADE SHOP, RECIPE BOOK, PAUSE, RESULT
   ========================================================================= */
function hideAllOverlays() {
  DOM.menuOverlay.classList.add('hidden');
  DOM.shopOverlay.classList.add('hidden');
  DOM.recipeOverlay.classList.add('hidden');
  DOM.pauseOverlay.classList.add('hidden');
  DOM.resultOverlay.classList.add('hidden');
}

function countTotalStars() {
  let sum = 0;
  for (let d = 1; d <= 7; d++) {
    sum += Number(saveData.dayStars[String(d)] || 0);
  }
  return sum;
}

function renderMenuModal() {
  DOM.menuBankVal.textContent = saveData.bank + 'k';
  DOM.menuStarsVal.textContent = countTotalStars() + ' / 21 ★';
  DOM.menuEndlessVal.textContent = saveData.endlessBest + 'k';

  let gridHtml = '';
  for (let i = 0; i < DAYS.length; i++) {
    const d = DAYS[i];
    const isLocked = !d.isEndless && d.day > saveData.unlockedDay;
    const isSel = d.day === saveData.selectedDay;
    const st = Number(saveData.dayStars[String(d.day)] || 0);
    const starsStr = d.isEndless
      ? (saveData.endlessBest > 0 ? ('🏆 ' + saveData.endlessBest + 'k') : 'Mở sẵn!')
      : (isLocked ? '🔒 Khóa' : ('★'.repeat(st) + '☆'.repeat(3 - st)));

    const cls = ['day-btn'];
    if (d.isEndless) cls.push('is-endless');
    else if (st > 0) cls.push('cleared');
    if (isLocked) cls.push('locked');
    if (isSel) cls.push('selected');

    gridHtml +=
      '<button type="button" class="' + cls.join(' ') + '" data-day="' + d.day + '"' + (isLocked ? ' disabled' : '') + '>' +
        '<span class="day-num">' + (d.isEndless ? '♾️ Vô Tận' : ('Ngày ' + d.day)) + '</span>' +
        '<span class="day-sub">' + d.shortSub + '</span>' +
        '<span class="day-stars">' + starsStr + '</span>' +
      '</button>';
  }
  DOM.dayGrid.innerHTML = gridHtml;

  const selCfg = DAYS[Math.max(0, Math.min(DAYS.length - 1, saveData.selectedDay - 1))];
  DOM.previewTitle.textContent = selCfg.title;
  DOM.previewTarget.textContent = selCfg.isEndless
    ? 'Không giới hạn giờ • Mất 5 khách kết thúc'
    : ('Mục tiêu: ' + selCfg.target1 + 'k (★★★ ' + selCfg.target3 + 'k) • ' + selCfg.duration + 's');
  DOM.previewDesc.textContent = selCfg.desc;

  // Preview unlocked item chips
  const effDay = selCfg.isEndless ? 7 : selCfg.day;
  const chips = [];
  for (let i = 0; i < TEA_FLAVORS.length; i++) {
    if (TEA_FLAVORS[i].unlockDay <= effDay) {
      const isNew = !selCfg.isEndless && TEA_FLAVORS[i].unlockDay === selCfg.day && selCfg.day > 1;
      chips.push('<span class="dp-chip' + (isNew ? ' chip-new' : '') + '">🧋 ' + TEA_FLAVORS[i].name + (isNew ? ' (MỚI)' : '') + '</span>');
    }
  }
  for (let i = 0; i < CAKE_TYPES.length; i++) {
    if (CAKE_TYPES[i].unlockDay <= effDay) {
      const isNew = !selCfg.isEndless && CAKE_TYPES[i].unlockDay === selCfg.day && selCfg.day > 1;
      chips.push('<span class="dp-chip' + (isNew ? ' chip-new' : '') + '">🧁 ' + CAKE_TYPES[i].name + (isNew ? ' (MỚI)' : '') + '</span>');
    }
  }
  DOM.previewMenuChips.innerHTML = chips.join('');
}

function openMenuModal() {
  audio.stopBgm();
  state.phase = 'menu';
  state.drag.active = false;
  hideAllOverlays();
  renderMenuModal();
  DOM.menuOverlay.classList.remove('hidden');
}

function renderShopModal() {
  DOM.shopBankVal.textContent = saveData.bank + 'k';
  let html = '';
  for (let i = 0; i < UPGRADES.length; i++) {
    const up = UPGRADES[i];
    const lv = saveData.upgrades[up.id] || 1;
    const isMax = lv >= up.maxLv;
    const cost = isMax ? 0 : up.costs[lv - 1];
    const canAfford = !isMax && saveData.bank >= cost;
    const nextDesc = isMax ? up.descs[up.maxLv - 1] : up.descs[lv];

    html +=
      '<div class="shop-item">' +
        '<div>' +
          '<div class="si-top">' +
            '<span class="si-name">' + up.icon + ' ' + up.name + '</span>' +
            '<span class="si-lv' + (isMax ? ' maxed' : '') + '">Lv.' + lv + '/' + up.maxLv + '</span>' +
          '</div>' +
          '<div class="si-desc">' + nextDesc + '</div>' +
        '</div>' +
        '<button type="button" class="si-buy-btn' + (isMax ? ' is-max' : '') + '" data-upg="' + up.id + '"' + ((!canAfford || isMax) ? ' disabled' : '') + '>' +
          (isMax ? '★ ĐÃ TỐI ĐA!' : ('💰 Nâng Cấp • ' + cost + 'k')) +
        '</button>' +
      '</div>';
  }
  DOM.shopGrid.innerHTML = html;
}

function openShopModal() {
  if (state.phase === 'playing') {
    state.modalReturnPhase = 'playing';
    state.phase = 'paused';
    audio.stopBgm();
  } else if (state.phase === 'result') {
    state.modalReturnPhase = 'result';
  } else {
    state.modalReturnPhase = 'menu';
  }
  hideAllOverlays();
  renderShopModal();
  DOM.shopOverlay.classList.remove('hidden');
}

function closeShopModal() {
  hideAllOverlays();
  if (state.modalReturnPhase === 'playing') {
    // Sync newly purchased oven/plate slots cleanly into active kitchen!
    const targetOvens = saveData.upgrades.ovenSpeed >= 2 ? 3 : 2;
    while (state.ovens.length < targetOvens) state.ovens.push(makeEmptyOven());
    const targetPlates = saveData.upgrades.plates >= 2 ? 3 : 2;
    while (state.plates.length < targetPlates) state.plates.push(makeEmptyPlate());
    state.phase = 'playing';
    audio.startBgm(state.feverActive);
  } else if (state.modalReturnPhase === 'result') {
    DOM.resultOverlay.classList.remove('hidden');
  } else {
    renderMenuModal();
    DOM.menuOverlay.classList.remove('hidden');
  }
  updateHUD(true);
}

function openRecipeModal() {
  if (state.phase === 'playing') {
    state.modalReturnPhase = 'playing';
    state.phase = 'paused';
    audio.stopBgm();
  } else {
    state.modalReturnPhase = state.phase;
  }
  hideAllOverlays();
  DOM.recipeOverlay.classList.remove('hidden');
}

function closeRecipeModal() {
  hideAllOverlays();
  if (state.modalReturnPhase === 'playing') {
    state.phase = 'playing';
    audio.startBgm(state.feverActive);
  } else if (state.modalReturnPhase === 'result') {
    DOM.resultOverlay.classList.remove('hidden');
  } else {
    renderMenuModal();
    DOM.menuOverlay.classList.remove('hidden');
  }
}

function togglePause() {
  if (state.phase === 'playing') {
    state.phase = 'paused';
    state.drag.active = false;
    audio.stopBgm();
    DOM.pauseSubInfo.textContent = 'Đang bán: ' + state.dayCfg.title + ' • Doanh thu hiện tại: ' + state.revenue + 'k';
    hideAllOverlays();
    DOM.pauseOverlay.classList.remove('hidden');
  } else if (state.phase === 'paused' && !DOM.pauseOverlay.classList.contains('hidden')) {
    hideAllOverlays();
    state.phase = 'playing';
    audio.startBgm(state.feverActive);
  }
}

window.showResultModal = function (won, stars, unlockedMsg) {
  hideAllOverlays();
  const cfg = state.dayCfg;

  if (state.isEndless) {
    DOM.resultTag.textContent = 'KẾT THÚC CA VÔ TẬN!';
    DOM.resultHeading.textContent = '🏆 CHỐT SỔ DOANH THU KHỦNG!';
    DOM.resultStars.textContent = '★'.repeat(Math.max(1, stars)) + '☆'.repeat(3 - Math.max(1, stars));
    DOM.resultSub.textContent = 'Bạn đã trụ vững ' + formatClock(state.elapsed) + ' và kiếm thêm +' + state.revenue + 'k vào Quỹ Tiệm!';
    DOM.btnNextDay.classList.add('hidden');
  } else if (won) {
    DOM.resultTag.textContent = 'HOÀN THÀNH ' + cfg.title.toUpperCase() + '!';
    DOM.resultHeading.textContent = stars === 3 ? '👑 ĐẠI THẮNG 3 SAO!!' : '🎉 BÁN ĐẮT NHƯ TÔM TƯƠI!';
    DOM.resultStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    DOM.resultSub.textContent = 'Doanh thu +' + state.revenue + 'k đã cộng thẳng vào Quỹ Tiệm (Tổng ví: ' + saveData.bank + 'k)!';
    DOM.btnNextDay.classList.toggle('hidden', state.dayNum >= 8);
    DOM.btnNextDay.textContent = state.dayNum === 7 ? '♾️ Sang Chế Độ Vô Tận' : ('➡️ Sang Ngày ' + (state.dayNum + 1));
  } else {
    DOM.resultTag.textContent = 'CHƯA ĐẠT CHỈ TIÊU NGÀY ' + state.dayNum;
    DOM.resultHeading.textContent = '😅 THIẾU CHÚT XÍU NỮA THÔI!';
    DOM.resultStars.textContent = '☆☆☆';
    DOM.resultSub.textContent = 'Cần đạt ' + cfg.target1 + 'k (Bạn đạt ' + state.revenue + 'k). Tiền lãi vẫn được cộng vào ví để bạn Nâng Cấp Tiệm!';
    DOM.btnNextDay.classList.add('hidden');
  }

  DOM.statRevenue.textContent = state.revenue + 'k';
  DOM.statTips.textContent = state.tips + 'k';
  DOM.statServed.textContent = String(state.servedCount);
  DOM.statCombo.textContent = 'x' + state.maxCombo;

  if (unlockedMsg) {
    DOM.resultUnlockBanner.textContent = unlockedMsg;
    DOM.resultUnlockBanner.classList.remove('hidden');
  } else {
    DOM.resultUnlockBanner.classList.add('hidden');
  }

  DOM.resultOverlay.classList.remove('hidden');
};

/* =========================================================================
   CANVAS POINTER EVENTS (TAP, SWEET-SPOT STOP & SMOOTH DRAG-AND-DROP)
   ========================================================================= */
function handlePointerDown(e) {
  if (state.phase !== 'playing') return;
  e.preventDefault();
  audio.unlock();

  const pt = clientToWorld(e.clientX, e.clientY);
  state.pointer.x = pt.x;
  state.pointer.y = pt.y;
  state.pointer.down = true;

  // 1. Check Right Counter Props (Candy Jar & Service Bell)
  if (pointInRect(pt.x, pt.y, LAYOUT.candyBtn)) {
    clickCandyJar();
    return;
  }
  if (pointInRect(pt.x, pt.y, LAYOUT.bellBtn)) {
    clickServiceBell();
    return;
  }

  // 2. Check Tea Taps
  for (let i = 0; i < LAYOUT.teaTaps.length; i++) {
    if (pointInRect(pt.x, pt.y, LAYOUT.teaTaps[i])) {
      clickTeaTap(i);
      return;
    }
  }

  // 3. Check Tea Toppings
  for (let i = 0; i < LAYOUT.teaTopBtns.length; i++) {
    if (pointInRect(pt.x, pt.y, LAYOUT.teaTopBtns[i])) {
      clickDrinkTopping(i);
      return;
    }
  }

  // 4. Check Sealer & Drink Trash
  if (pointInRect(pt.x, pt.y, LAYOUT.sealBtn)) {
    clickSealButton();
    return;
  }
  if (pointInRect(pt.x, pt.y, LAYOUT.teaTrashBtn)) {
    trashDrinkSlot(-1);
    return;
  }

  // 5. Check Drink Slots (Start potential drag if Ready, or instant tap if pouring/open)
  for (let i = 0; i < LAYOUT.drinkSlots.length; i++) {
    if (pointInRect(pt.x, pt.y, LAYOUT.drinkSlots[i])) {
      const d = state.drinks[i];
      if (d.status === 'ready') {
        state.selectedDrinkIdx = i;
        state.drag = { active: true, kind: 'drink', idx: i, x: pt.x, y: pt.y, startX: pt.x, startY: pt.y, moved: false };
      } else {
        clickDrinkSlot(i);
      }
      return;
    }
  }

  // 6. Check Dough Trays
  for (let i = 0; i < LAYOUT.doughBtns.length; i++) {
    if (pointInRect(pt.x, pt.y, LAYOUT.doughBtns[i])) {
      clickDoughTray(i);
      return;
    }
  }

  // 7. Check Oven Slots
  const ovenRects = getOvenSlotRects(state.ovens.length);
  for (let i = 0; i < ovenRects.length; i++) {
    if (pointInRect(pt.x, pt.y, ovenRects[i])) {
      clickOvenSlot(i);
      return;
    }
  }

  // 8. Check Cake Trash Button (before plates so header button always wins!)
  if (pointInRect(pt.x, pt.y, LAYOUT.cakeTrashBtn)) {
    trashPlateSlot(-1);
    return;
  }

  // 9. Check Decorating Plates (Start potential drag if has cake)
  const plateRects = getPlateSlotRects(state.plates.length);
  for (let i = 0; i < plateRects.length; i++) {
    if (pointInRect(pt.x, pt.y, plateRects[i])) {
      const pl = state.plates[i];
      if (pl && pl.cakeId) {
        state.selectedPlateIdx = i;
        state.drag = { active: true, kind: 'plate', idx: i, x: pt.x, y: pt.y, startX: pt.x, startY: pt.y, moved: false };
      }
      return;
    }
  }

  // 10. Check Cake Toppings
  for (let i = 0; i < LAYOUT.cakeTopBtns.length; i++) {
    if (pointInRect(pt.x, pt.y, LAYOUT.cakeTopBtns[i])) {
      clickCakeTopping(i);
      return;
    }
  }

  // 11. Clicking directly on a Customer tries to serve matching ready drink or plate!
  for (let s = 0; s < LAYOUT.seats.length; s++) {
    if (pointInRect(pt.x, pt.y, LAYOUT.seats[s].dropRect)) {
      const c = state.seats[s];
      if (!c) return;
      for (let i = 0; i < state.drinks.length; i++) {
        if (state.drinks[i].status === 'ready') {
          for (let k = 0; k < c.items.length; k++) {
            if (drinkMatchesOrderItem(state.drinks[i], c.items[k])) {
              serveDrinkToCustomer(i, s, k);
              return;
            }
          }
        }
      }
      for (let i = 0; i < state.plates.length; i++) {
        if (state.plates[i].cakeId) {
          for (let k = 0; k < c.items.length; k++) {
            if (plateMatchesOrderItem(state.plates[i], c.items[k])) {
              servePlateToCustomer(i, s, k);
              return;
            }
          }
        }
      }
      return;
    }
  }
}

function handlePointerMove(e) {
  const pt = clientToWorld(e.clientX, e.clientY);
  state.pointer.x = pt.x;
  state.pointer.y = pt.y;

  if (state.drag.active) {
    state.drag.x = pt.x;
    state.drag.y = pt.y;
    const dist = Math.hypot(pt.x - state.drag.startX, pt.y - state.drag.startY);
    if (dist > 14) state.drag.moved = true;
  }
}

function handlePointerUp(e) {
  state.pointer.down = false;
  if (!state.drag.active) return;

  const pt = clientToWorld(e.clientX, e.clientY);
  const drag = state.drag;
  drag.x = pt.x;
  drag.y = pt.y;

  if (!drag.moved) {
    // Treat as crisp 1-tap click!
    const kind = drag.kind;
    const idx = drag.idx;
    state.drag.active = false;
    if (kind === 'drink') clickDrinkSlot(idx);
    else if (kind === 'plate') clickPlateSlot(idx);
    return;
  }

  // Dropped after dragging: check trash buttons first, then customer drop zones!
  if (drag.kind === 'drink' && pointInRect(pt.x, pt.y, LAYOUT.teaTrashBtn)) {
    trashDrinkSlot(drag.idx);
    state.drag.active = false;
    return;
  }
  if (drag.kind === 'plate' && (pointInRect(pt.x, pt.y, LAYOUT.cakeTrashBtn) || pointInRect(pt.x, pt.y, LAYOUT.teaTrashBtn))) {
    trashPlateSlot(drag.idx);
    state.drag.active = false;
    return;
  }

  for (let s = 0; s < LAYOUT.seats.length; s++) {
    if (pointInRect(pt.x, pt.y, LAYOUT.seats[s].dropRect)) {
      tryDropOnCustomer(drag.kind, drag.idx, s);
      state.drag.active = false;
      return;
    }
  }

  state.drag.active = false;
}

DOM.canvas.addEventListener('pointerdown', handlePointerDown);
window.addEventListener('pointermove', handlePointerMove);
window.addEventListener('pointerup', handlePointerUp);
window.addEventListener('pointercancel', function () { state.drag.active = false; });
DOM.canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

/* =========================================================================
   KEYBOARD SHORTCUTS (Uses e.code — 100% Vietnamese Unikey/Telex Safe!)
   ========================================================================= */
window.addEventListener('keydown', function (e) {
  if (e.repeat) return;
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'ArrowDown') {
    e.preventDefault();
  }
  audio.unlock();

  if (e.code === 'KeyM') {
    const on = audio.toggleSfx();
    DOM.btnSound.textContent = on ? '🔊' : '🔇';
    DOM.btnSound.classList.toggle('muted', !on);
    return;
  }
  if (e.code === 'KeyB') {
    const on = audio.toggleBgm();
    DOM.btnBgm.classList.toggle('muted', !on);
    return;
  }
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (!DOM.shopOverlay.classList.contains('hidden')) { closeShopModal(); return; }
    if (!DOM.recipeOverlay.classList.contains('hidden')) { closeRecipeModal(); return; }
    togglePause();
    return;
  }

  if (state.phase !== 'playing') {
    if (e.code === 'KeyR' && (state.phase === 'paused' || state.phase === 'result')) {
      hideAllOverlays();
      startDay(state.dayNum);
    }
    return;
  }

  if (e.code === 'Space') { triggerQuickSpaceAction(); return; }
  if (e.code === 'KeyT') { clickCandyJar(); return; }
  if (e.code === 'KeyN') { clickServiceBell(); return; }
  if (e.code === 'Enter') { clickSealButton(); return; }

  // Tea taps (1-4)
  for (let i = 0; i < TEA_FLAVORS.length; i++) {
    if (e.code === TEA_FLAVORS[i].code) { clickTeaTap(i); return; }
  }
  // Tea toppings (Q W E R)
  for (let i = 0; i < TEA_TOPPINGS.length; i++) {
    if (e.code === TEA_TOPPINGS[i].code) { clickDrinkTopping(i); return; }
  }
  // Dough trays (A S D F G)
  for (let i = 0; i < CAKE_TYPES.length; i++) {
    if (e.code === CAKE_TYPES[i].code) { clickDoughTray(i); return; }
  }
  // Cake toppings (Z X C V)
  for (let i = 0; i < CAKE_TOPPINGS.length; i++) {
    if (e.code === CAKE_TOPPINGS[i].code) { clickCakeTopping(i); return; }
  }
});

/* =========================================================================
   DOM BUTTON LISTENERS (EVENT DELEGATION FOR GRIDS)
   ========================================================================= */
DOM.dayGrid.addEventListener('click', function (e) {
  const btn = e.target.closest('.day-btn');
  if (!btn || btn.disabled) return;
  audio.unlock();
  audio.playClick();
  saveData.selectedDay = Number(btn.dataset.day) || 1;
  persistSaveData();
  renderMenuModal();
});

DOM.shopGrid.addEventListener('click', function (e) {
  const btn = e.target.closest('.si-buy-btn');
  if (!btn || btn.disabled) return;
  const upgId = btn.dataset.upg;
  let upg = null;
  for (let i = 0; i < UPGRADES.length; i++) {
    if (UPGRADES[i].id === upgId) { upg = UPGRADES[i]; break; }
  }
  if (!upg) return;
  const lv = saveData.upgrades[upgId] || 1;
  if (lv >= upg.maxLv) return;
  const cost = upg.costs[lv - 1];
  if (saveData.bank < cost) return;

  audio.unlock();
  saveData.bank -= cost;
  saveData.upgrades[upgId] = lv + 1;
  persistSaveData();
  audio.playUpgrade();
  renderShopModal();
  updateHUD(true);
});

DOM.btnPlayDay.addEventListener('click', function () {
  audio.unlock();
  audio.playClick();
  hideAllOverlays();
  startDay(saveData.selectedDay);
});
DOM.btnMenuShop.addEventListener('click', function () { audio.unlock(); audio.playClick(); openShopModal(); });
DOM.btnMenuRecipe.addEventListener('click', function () { audio.unlock(); audio.playClick(); openRecipeModal(); });

DOM.btnShopTop.addEventListener('click', function (e) { e.currentTarget.blur(); audio.unlock(); audio.playClick(); openShopModal(); });
DOM.btnShopClose.addEventListener('click', function () { audio.playClick(); closeShopModal(); });

DOM.btnRecipeTop.addEventListener('click', function (e) { e.currentTarget.blur(); audio.unlock(); audio.playClick(); openRecipeModal(); });
DOM.btnRecipeClose.addEventListener('click', function () { audio.playClick(); closeRecipeModal(); });

DOM.btnDaysTop.addEventListener('click', function (e) { e.currentTarget.blur(); audio.unlock(); audio.playClick(); openMenuModal(); });
DOM.btnRestart.addEventListener('click', function (e) {
  e.currentTarget.blur();
  audio.unlock();
  audio.playClick();
  hideAllOverlays();
  startDay(state.dayNum || saveData.selectedDay);
});
DOM.btnPause.addEventListener('click', function (e) { e.currentTarget.blur(); audio.unlock(); audio.playClick(); togglePause(); });
DOM.btnResume.addEventListener('click', function () { audio.playClick(); togglePause(); });
DOM.btnPauseRestart.addEventListener('click', function () { audio.playClick(); hideAllOverlays(); startDay(state.dayNum); });
DOM.btnPauseMenu.addEventListener('click', function () { audio.playClick(); openMenuModal(); });

DOM.btnBgm.addEventListener('click', function (e) {
  e.currentTarget.blur();
  audio.unlock();
  const on = audio.toggleBgm();
  DOM.btnBgm.classList.toggle('muted', !on);
});
DOM.btnSound.addEventListener('click', function (e) {
  e.currentTarget.blur();
  audio.unlock();
  const on = audio.toggleSfx();
  DOM.btnSound.textContent = on ? '🔊' : '🔇';
  DOM.btnSound.classList.toggle('muted', !on);
});

DOM.btnNextDay.addEventListener('click', function () {
  audio.unlock();
  audio.playClick();
  const nextD = Math.min(8, state.dayNum + 1);
  saveData.selectedDay = nextD;
  persistSaveData();
  hideAllOverlays();
  startDay(nextD);
});
DOM.btnResultShop.addEventListener('click', function () { audio.playClick(); openShopModal(); });
DOM.btnReplayDay.addEventListener('click', function () { audio.playClick(); hideAllOverlays(); startDay(state.dayNum); });
DOM.btnResultMenu.addEventListener('click', function () { audio.playClick(); openMenuModal(); });

/* =========================================================================
   SAFE 60FPS ANTI-FREEZE GAME LOOP
   ========================================================================= */
window.addEventListener('resize', resizeCanvas);

// Initialize kitchen preview cleanly for backdrop behind menu!
state.drinks = [makeEmptyDrink(), makeEmptyDrink()];
state.ovens = [makeEmptyOven(), makeEmptyOven()];
state.plates = [makeEmptyPlate(), makeEmptyPlate()];
resizeCanvas();
openMenuModal();
updateHUD(true);

let lastTime = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  try {
    const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
    lastTime = now;
    updateGame(dt);
    renderFittedFrame();
  } catch (err) {
    console.error(err);
  }
}
requestAnimationFrame(loop);
