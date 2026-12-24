'use strict';

/* =========================================================================
   KHU VƯỜN TRÊN MÂY — INPUT CONTROLLER, MODAL UI RENDERING & 60FPS LOOP
   Event delegation, drag-swipe gardening, e.code shortcuts, anti-freeze rAF
   ========================================================================= */
(function () {
  const CFG = KVTM_CONFIG;
  const ST = GardenState;
  const AU = GardenAudio;
  const GM = GardenGame;
  const RN = GardenRenderer;
  const D = ST.DOM;

  let lastTime = 0;
  let isDragging = false;
  let dragStartY = 0;
  let dragActed = false;
  let dragVisited = new Set();
  let wheelLockUntil = 0;
  let craftRefreshTimer = 0;
  let enchantMeterPhase = 0;
  let enchantNeedlePos = 50; // 0..100%

  // =========================================================================
  // MODAL MANAGEMENT
  // =========================================================================
  const ALL_MODALS = [
    'welcomeOverlay',
    'shopOverlay',
    'hybridOverlay',
    'barnOverlay',
    'craftOverlay',
    'orderOverlay',
    'potOverlay',
    'questOverlay',
    'guideOverlay',
    'levelUpOverlay',
    'resetOverlay'
  ];

  function openModal(id) {
    closeAllModals(true);
    const el = D[id];
    if (!el) return;
    el.classList.remove('hidden');
    ST.runtime.activeModal = id;
    refreshActiveModal();
  }

  function closeAllModals(silent) {
    ALL_MODALS.forEach(m => {
      if (D[m]) D[m].classList.add('hidden');
    });
    ST.runtime.activeModal = null;
    if (!silent) AU.playClick();
  }

  function refreshActiveModal() {
    const id = ST.runtime.activeModal;
    if (!id) return;
    if (id === 'shopOverlay') renderShopModal();
    else if (id === 'hybridOverlay') renderHybridModal();
    else if (id === 'barnOverlay') renderBarnModal();
    else if (id === 'craftOverlay') renderCraftModal();
    else if (id === 'orderOverlay') renderOrderModal();
    else if (id === 'potOverlay') renderPotModal();
    else if (id === 'questOverlay') renderQuestModal();
  }

  function renderHybridModal() {
    const d = ST.runtime.data;
    let foundCnt = 0;
    let html = '';

    CFG.HYBRIDS.forEach(h => {
      const fA = CFG.FLOWER_MAP[h.pair[0]];
      const fB = CFG.FLOWER_MAP[h.pair[1]];
      const count = (d.hybridsFound && d.hybridsFound[h.id]) || 0;
      const discovered = count > 0;
      if (discovered) foundCnt++;
      const reqLv = Math.max(fA.unlockLevel, fB.unlockLevel);
      const unlocked = d.level >= reqLv;

      html += `
        <div class="shop-item hybrid-card${discovered ? ' discovered' : ''}${!unlocked ? ' locked-item' : ''}">
          <div class="si-top">
            <div class="si-ico">${discovered ? h.icon : '❓'}</div>
            <div class="si-info">
              <div class="si-name">${discovered ? h.name : (unlocked ? 'Hoa Đột Biến Chưa Mở' : `🔒 Mở ở Cấp ${reqLv}`)}</div>
              <div class="si-meta">💰 Giá bán x${h.mult} • Thưởng lần đầu: +${ST.formatNum(h.discoveryGold)}🪙 +${h.discoveryDust}✨</div>
              <div class="si-desc">${h.desc}</div>
            </div>
          </div>
          <div class="si-actions">
            <span class="hybrid-pair-pill">${fA.icon} ${fA.name.replace('Hoa ', '')} + ${fB.icon} ${fB.name.replace('Hoa ', '')}</span>
            <span class="si-owned">${discovered ? `🌟 Đã nở: x${count}` : '🔍 Chưa tìm thấy'}</span>
          </div>
        </div>
      `;
    });

    D.hybridCountVal.textContent = `${foundCnt} / ${CFG.HYBRIDS.length}`;
    D.hybridGrid.innerHTML = html;
  }

  // =========================================================================
  // TOOL DOCK & SEED QUICK BAR
  // =========================================================================
  function selectTool(tool) {
    const d = ST.runtime.data;
    d.selectedTool = tool;
    const btns = D.actionDock.querySelectorAll('.dock-btn');
    btns.forEach(b => b.classList.toggle('active', b.dataset.tool === tool));

    if (tool === 'plant') {
      D.seedQuickBar.classList.remove('hidden');
      renderSeedQuickBar();
    } else {
      D.seedQuickBar.classList.add('hidden');
    }

    ST.syncHUD(false);
    ST.scheduleSave();
  }

  function renderSeedQuickBar() {
    const d = ST.runtime.data;
    let html = '';
    CFG.FLOWERS.forEach(f => {
      if (d.level < f.unlockLevel) return;
      const qty = d.seeds[f.id] || 0;
      const active = d.selectedSeed === f.id ? ' active' : '';
      html += `
        <button class="sqb-chip${active}" data-quick-seed="${f.id}" type="button" title="${f.name} (${f.growTime}s • Giá hạt ${f.seedCost}🪙)">
          <span>${f.icon} ${f.name.replace('Hoa ', '')}</span>
          <span class="sqb-qty">x${qty}</span>
        </button>
      `;
    });
    html += `<button class="sqb-chip buy-more" data-quick-buy="1" type="button">➕ Mua Hạt</button>`;
    D.seedQuickList.innerHTML = html;
  }

  // =========================================================================
  // MODAL RENDERERS (SHOP, BARN, CRAFT, ORDERS, POT/ENCHANT, QUEST, LEVELUP)
  // =========================================================================
  function renderShopModal() {
    const d = ST.runtime.data;
    D.shopGoldVal.textContent = ST.formatNum(d.gold);
    D.shopDustVal.textContent = ST.formatNum(d.dust);

    const tabs = D.shopTabs.querySelectorAll('.mtab-btn');
    tabs.forEach(t => t.classList.toggle('active', t.dataset.shopTab === ST.runtime.shopTab));

    let html = '';
    if (ST.runtime.shopTab === 'seeds') {
      CFG.FLOWERS.forEach(f => {
        const locked = d.level < f.unlockLevel;
        const owned = d.seeds[f.id] || 0;
        html += `
          <div class="shop-item${locked ? ' locked-item' : ''}">
            <div class="si-top">
              <div class="si-ico">${f.icon}</div>
              <div class="si-info">
                <div class="si-name">${f.name}</div>
                <div class="si-meta">⏱ ${f.growTime}s • Thu ${f.yieldBase} • Bán ${f.sellPrice}🪙 • +${f.exp} EXP</div>
                <div class="si-desc">${f.desc}</div>
              </div>
            </div>
            <div class="si-actions">
              <span class="si-owned">Trong túi: x${owned}</span>
              <div class="si-btn-group">
                ${locked
                  ? `<button class="candy-btn candy-blue candy-xs" disabled type="button">🔒 Cấp ${f.unlockLevel}</button>`
                  : `
                    <button class="candy-btn candy-green candy-xs soft-shadow" data-buy-seed="${f.id}" data-qty="1" type="button">Mua 1 (${f.seedCost}🪙)</button>
                    <button class="candy-btn candy-orange candy-xs" data-buy-seed="${f.id}" data-qty="5" type="button">x5 (${ST.formatNum(f.seedCost * 5)}🪙)</button>
                  `}
              </div>
            </div>
          </div>
        `;
      });
    } else if (ST.runtime.shopTab === 'pots') {
      CFG.POTS.forEach(p => {
        const locked = d.level < p.unlockLevel;
        const stock = d.potStock[p.id] || 0;
        html += `
          <div class="shop-item${locked ? ' locked-item' : ''}">
            <div class="si-top">
              <div class="si-ico">${p.icon}</div>
              <div class="si-info">
                <div class="si-name">${p.name}</div>
                <div class="si-meta">⚡ +${Math.round(p.speedBonus * 100)}% tốc độ • 🪙 +${Math.round(p.goldBonus * 100)}% vàng${p.doubleChance ? ` • 🎁 ${Math.round(p.doubleChance * 100)}% x2` : ''}</div>
                <div class="si-desc">${p.desc}</div>
              </div>
            </div>
            <div class="si-actions">
              <span class="si-owned">Dự trữ: x${stock}</span>
              <div class="si-btn-group">
                ${locked
                  ? `<button class="candy-btn candy-blue candy-xs" disabled type="button">🔒 Cấp ${p.unlockLevel}</button>`
                  : `<button class="candy-btn candy-purple candy-xs soft-shadow" data-buy-pot="${p.id}" type="button">Mua (${ST.formatNum(p.cost)}🪙)</button>`}
              </div>
            </div>
          </div>
        `;
      });
    } else {
      // Boosters + Permanent Helpers
      CFG.BOOSTERS.forEach(b => {
        const curQty = b.id === 'fert_pack' ? d.fertilizer : d.dust;
        html += `
          <div class="shop-item">
            <div class="si-top">
              <div class="si-ico">${b.icon}</div>
              <div class="si-info">
                <div class="si-name">${b.name}</div>
                <div class="si-meta">Vật phẩm tiêu hao • Đang có: ${ST.formatNum(curQty)}</div>
                <div class="si-desc">${b.desc}</div>
              </div>
            </div>
            <div class="si-actions">
              <div class="si-btn-group">
                <button class="candy-btn candy-green candy-xs soft-shadow" data-buy-booster="${b.id}" type="button">Mua (${ST.formatNum(b.cost)}🪙)</button>
              </div>
            </div>
          </div>
        `;
      });

      CFG.HELPERS.forEach(h => {
        const lv = d.helpers[h.id] || 0;
        const maxed = lv >= h.maxLevel;
        const cost = maxed ? 0 : h.costs[lv];
        html += `
          <div class="shop-item">
            <div class="si-top">
              <div class="si-ico">${h.icon}</div>
              <div class="si-info">
                <div class="si-name">${h.name}</div>
                <div class="si-meta">Trợ thủ vĩnh viễn • Cấp ${lv}/${h.maxLevel}</div>
                <div class="si-desc">${h.desc}</div>
              </div>
            </div>
            <div class="si-actions">
              <span class="si-owned">${maxed ? '⭐ Tối Đa' : `Hiện tại: Lv.${lv}`}</span>
              <div class="si-btn-group">
                ${maxed
                  ? `<button class="candy-btn candy-blue candy-xs" disabled type="button">✅ Đã Max</button>`
                  : `<button class="candy-btn candy-pink candy-xs soft-shadow" data-upgrade-helper="${h.id}" type="button">Nâng Lv.${lv + 1} (${ST.formatNum(cost)}🪙)</button>`}
              </div>
            </div>
          </div>
        `;
      });
    }

    D.shopGrid.innerHTML = html;
  }

  function renderBarnModal() {
    const d = ST.runtime.data;
    D.barnGoldVal.textContent = ST.formatNum(d.gold);

    const tabs = D.barnTabs.querySelectorAll('.mtab-btn');
    tabs.forEach(t => t.classList.toggle('active', t.dataset.barnTab === ST.runtime.barnTab));

    let html = '';
    if (ST.runtime.barnTab === 'flowers') {
      CFG.FLOWERS.forEach(f => {
        const qty = d.flowers[f.id] || 0;
        if (qty <= 0) return;
        html += `
          <div class="shop-item">
            <div class="si-top">
              <div class="si-ico">${f.icon}</div>
              <div class="si-info">
                <div class="si-name">${f.name}</div>
                <div class="si-meta">Giá bán: ${f.sellPrice}🪙 / bông</div>
              </div>
            </div>
            <div class="si-actions">
              <span class="si-owned">Có: x${qty}</span>
              <div class="si-btn-group">
                <button class="candy-btn candy-orange candy-xs" data-sell-kind="flower" data-sell-id="${f.id}" data-sell-qty="1" type="button">Bán 1</button>
                <button class="candy-btn candy-green candy-xs soft-shadow" data-sell-kind="flower" data-sell-id="${f.id}" data-sell-qty="${qty}" type="button">Bán Hết (+${ST.formatNum(qty * f.sellPrice)}🪙)</button>
              </div>
            </div>
          </div>
        `;
      });
      if (!html) html = '<div class="empty-box">💐 Kho hoa đang trống — hãy thu hoạch hoa trên mây nhé!</div>';
    } else if (ST.runtime.barnTab === 'products') {
      CFG.RECIPES.forEach(r => {
        const qty = d.products[r.id] || 0;
        if (qty <= 0) return;
        html += `
          <div class="shop-item">
            <div class="si-top">
              <div class="si-ico">${r.icon}</div>
              <div class="si-info">
                <div class="si-name">${r.name}</div>
                <div class="si-meta">Thành phẩm Xưởng Mây • ${ST.formatNum(r.sellPrice)}🪙 / món</div>
              </div>
            </div>
            <div class="si-actions">
              <span class="si-owned">Có: x${qty}</span>
              <div class="si-btn-group">
                <button class="candy-btn candy-orange candy-xs" data-sell-kind="product" data-sell-id="${r.id}" data-sell-qty="1" type="button">Bán 1</button>
                <button class="candy-btn candy-green candy-xs soft-shadow" data-sell-kind="product" data-sell-id="${r.id}" data-sell-qty="${qty}" type="button">Bán Hết (+${ST.formatNum(qty * r.sellPrice)}🪙)</button>
              </div>
            </div>
          </div>
        `;
      });
      if (!html) html = '<div class="empty-box">🧴 Chưa có thành phẩm chế biến — mở Xưởng Mây từ Cấp 2 để pha trà &amp; nước hoa!</div>';
    } else {
      CFG.POTS.forEach(p => {
        const qty = d.potStock[p.id] || 0;
        if (qty <= 0) return;
        html += `
          <div class="shop-item">
            <div class="si-top">
              <div class="si-ico">${p.icon}</div>
              <div class="si-info">
                <div class="si-name">${p.name}</div>
                <div class="si-meta">⚡ +${Math.round(p.speedBonus * 100)}% tốc độ • 🪙 +${Math.round(p.goldBonus * 100)}% vàng</div>
                <div class="si-desc">Chọn công cụ 🪴 Chậu ★ dưới đáy rồi bấm chậu bất kỳ để lắp!</div>
              </div>
            </div>
            <div class="si-actions">
              <span class="si-owned">Dự trữ: x${qty}</span>
            </div>
          </div>
        `;
      });
      if (!html) html = '<div class="empty-box">🪴 Chưa có chậu dự trữ — ghé Cửa Hàng > Chậu Hoa để tậu chậu xịn nhé!</div>';
    }

    D.barnGrid.innerHTML = html;
  }

  function renderCraftModal() {
    const d = ST.runtime.data;
    D.craftGoldVal.textContent = ST.formatNum(d.gold);

    let html = '';
    CFG.MACHINES.forEach(m => {
      const unlocked = d.level >= m.unlockLevel;
      const queue = d.machines[m.id].queue;
      const recipes = CFG.RECIPES.filter(r => r.machineId === m.id);

      let qHtml = '';
      if (!unlocked) {
        qHtml = `<span style="color:#fde047;font-size:13px;font-weight:800;">🔒 Đạt Cấp ${m.unlockLevel} để tự động mở khóa máy này!</span>`;
      } else if (queue.length === 0) {
        qHtml = `<span style="color:#bae6fd;font-size:12.5px;font-weight:700;">✨ Máy đang rảnh (0/${m.maxQueue}) — chọn công thức bên dưới để chế biến!</span>`;
      } else {
        queue.forEach((item, idx) => {
          const rec = CFG.RECIPE_MAP[item.recipeId];
          if (item.ready) {
            qHtml += `
              <button class="queue-slot is-ready" data-collect-machine="${m.id}" data-collect-idx="${idx}" type="button">
                ${rec.icon} ${rec.name} • ✅ LẤY NGAY!
              </button>
            `;
          } else {
            const left = Math.max(1, Math.ceil(rec.craftTime - (item.elapsed || 0)));
            qHtml += `<span class="queue-slot">${rec.icon} ${rec.name} • ⏱ ${left}s</span>`;
          }
        });
      }

      let rHtml = '';
      if (unlocked) {
        recipes.forEach(r => {
          const rLocked = d.level < r.unlockLevel;
          let canMake = !rLocked && queue.length < m.maxQueue;
          let ingHtml = '';
          Object.keys(r.ingredients).forEach(fid => {
            const need = r.ingredients[fid];
            const have = d.flowers[fid] || 0;
            if (have < need) canMake = false;
            const fl = CFG.FLOWER_MAP[fid];
            ingHtml += `<span class="ing-pill${have < need ? ' missing' : ''}">${fl.icon} ${have}/${need}</span>`;
          });
          rHtml += `
            <div class="recipe-item">
              <div class="si-top">
                <div class="si-ico" style="width:36px;height:36px;font-size:20px;">${r.icon}</div>
                <div class="si-info">
                  <div class="si-name">${r.name}</div>
                  <div class="si-meta">⏱ ${r.craftTime}s • Bán ${ST.formatNum(r.sellPrice)}🪙 • +${r.exp} EXP</div>
                </div>
              </div>
              <div class="ing-row">${ingHtml}</div>
              <div class="si-actions">
                <span class="si-owned">Kho: x${d.products[r.id] || 0}</span>
                ${rLocked
                  ? `<button class="candy-btn candy-blue candy-xs" disabled type="button">🔒 Lv.${r.unlockLevel}</button>`
                  : `<button class="candy-btn candy-purple candy-xs soft-shadow" data-start-craft="${r.id}" ${canMake ? '' : 'disabled'} type="button">🔥 Chế Biến</button>`}
              </div>
            </div>
          `;
        });
      }

      html += `
        <div class="machine-panel">
          <div class="mp-head">
            <div class="mp-title">${m.name}</div>
            <span class="si-meta">${m.desc}</span>
          </div>
          <div class="mp-queue">${qHtml}</div>
          ${unlocked ? `<div class="craft-recipe-grid">${rHtml}</div>` : ''}
        </div>
      `;
    });

    D.craftMachinesWrap.innerHTML = html;
  }

  function renderOrderModal() {
    const d = ST.runtime.data;
    GM.ensureOrdersFilled();
    D.orderDeliveredCount.textContent = ST.formatNum(d.stats.ordersDone);

    let html = '';
    d.orders.forEach((o, idx) => {
      const ok = ST.isOrderFulfillable(d, o);
      let reqHtml = '';
      o.reqs.forEach(r => {
        const cfg = r.kind === 'product' ? CFG.RECIPE_MAP[r.id] : CFG.FLOWER_MAP[r.id];
        const have = r.kind === 'product' ? (d.products[r.id] || 0) : (d.flowers[r.id] || 0);
        const met = have >= r.qty;
        reqHtml += `
          <div class="oc-req-row ${met ? 'ok' : 'short'}">
            <span>${cfg ? cfg.icon : '📦'} ${cfg ? cfg.name : r.id}</span>
            <span>${have} / ${r.qty} ${met ? '✅' : ''}</span>
          </div>
        `;
      });

      html += `
        <div class="order-card${ok ? ' order-ready' : ''}">
          <div class="oc-customer">
            <div class="oc-avatar">${o.avatar}</div>
            <div>
              <div class="oc-name">${o.customer}</div>
              <div class="oc-quote">"${o.quote}"</div>
            </div>
          </div>
          <div class="oc-reqs">${reqHtml}</div>
          <div class="oc-rewards">
            <span class="rew-tag">+${ST.formatNum(o.rewardGold)} 🪙</span>
            <span class="rew-tag exp">+${o.rewardExp} EXP</span>
            <span class="rew-tag dust">+${o.rewardDust} ✨</span>
          </div>
          <div class="oc-actions">
            <button class="candy-btn candy-green candy-sm soft-shadow" style="flex:1;" data-deliver-order="${idx}" ${ok ? '' : 'disabled'} type="button">
              🎈 Giao Đơn Ngay!
            </button>
            <button class="candy-btn candy-orange candy-xs" data-reroll-order="${idx}" type="button" title="Đổi sang đơn hàng khác">
              🔄 Đổi
            </button>
          </div>
        </div>
      `;
    });

    D.ordersList.innerHTML = html;
  }

  function renderPotModal(flashOrb) {
    const d = ST.runtime.data;
    const { floorIdx, slotIdx } = ST.runtime.potTarget;
    const fl = d.floors[floorIdx];
    const slot = fl && fl.slots[slotIdx];
    if (!slot) return;

    const potCfg = CFG.POT_MAP[slot.potId] || CFG.POT_MAP.clay;
    const enchCfg = slot.enchant > 0 ? CFG.ENCHANT_LEVELS[slot.enchant] : null;
    const nextEnch = slot.enchant < 5 ? CFG.ENCHANT_LEVELS[slot.enchant + 1] : null;

    D.potModalTag.textContent = `TẦNG ${floorIdx + 1} (${CFG.FLOORS[floorIdx].name.toUpperCase()}) • Ô CHẬU #${slotIdx + 1}`;
    D.potGoldVal.textContent = ST.formatNum(d.gold);
    D.potDustVal.textContent = ST.formatNum(d.dust);

    const starsStr = slot.enchant > 0 ? '★'.repeat(slot.enchant) + '☆'.repeat(5 - slot.enchant) : '☆☆☆☆☆';
    const totSpeed = Math.round((potCfg.speedBonus + (enchCfg ? enchCfg.speedBonus : 0)) * 100);
    const totGold = Math.round((potCfg.goldBonus + (enchCfg ? enchCfg.goldBonus : 0)) * 100);
    const totExp = Math.round((potCfg.expBonus + (enchCfg ? enchCfg.expBonus : 0)) * 100);
    const totDouble = Math.round((potCfg.doubleChance + slot.enchant * 0.03) * 100);

    let enchantHtml = '';
    if (nextEnch) {
      const rate = Math.min(100, Math.round((nextEnch.baseChance + slot.pity * nextEnch.pityStep) * 100));
      const canAfford = d.gold >= nextEnch.goldCost && d.dust >= nextEnch.dustCost;
      enchantHtml = `
        <div class="enchant-panel">
          <div class="enchant-head">
            <div style="font-family:var(--font-fat);font-size:15px;color:#581c87;">
              ⚡ CƯỜNG HÓA LÊN ★ +${nextEnch.level}
            </div>
            <div class="enchant-rate">🎯 Gốc: ${rate}%${slot.pity > 0 ? ` (+${slot.pity * Math.round(nextEnch.pityStep * 100)}% May Mắn)` : ''} • Canh Vạch +25%~40%!</div>
          </div>
          <div style="font-size:12.5px;font-weight:700;color:#4c1d95;margin-bottom:6px;">
            Hiệu quả khi đạt +${nextEnch.level}: <strong>+${Math.round(nextEnch.speedBonus * 100)}% Tốc Độ</strong>, <strong>+${Math.round(nextEnch.goldBonus * 100)}% Vàng</strong>, <strong>+${Math.round(nextEnch.expBonus * 100)}% EXP</strong> &amp; phát sao xoay!
          </div>
          <div class="enchant-meter-box">
            <div class="em-label">🎯 CANH KIM TRÚNG VẠCH VÀNG GIỮA ĐỂ TĂNG TỶ LỆ &amp; TIẾT KIỆM BỤI TIÊN!</div>
            <div class="em-track">
              <div class="em-sweet"></div>
              <div class="em-bullseye"></div>
              <div id="enchantNeedle" class="em-needle" style="left:${enchantNeedlePos.toFixed(1)}%;"></div>
            </div>
            <div class="em-legend">
              <span>Ngoài vạch: Gốc</span>
              <span style="color:#86efac;">Vùng Xanh: +25%</span>
              <span style="color:#fde047;">★ Hồng Tâm: +40% &amp; -20% ✨</span>
            </div>
          </div>
          <div class="si-actions">
            <div class="oc-rewards">
              <span class="rew-tag">Cần: ${ST.formatNum(nextEnch.goldCost)} 🪙</span>
              <span class="rew-tag dust">${nextEnch.dustCost} ✨ Bụi Tiên</span>
            </div>
            <button class="candy-btn candy-purple candy-sm soft-shadow" data-do-enchant="1" ${canAfford ? '' : 'disabled'} type="button">
              🔨 ĐẬP NGAY (Space)!
            </button>
          </div>
        </div>
      `;
    } else {
      enchantHtml = `
        <div class="enchant-panel" style="text-align:center;">
          <div style="font-family:var(--font-fat);font-size:16px;color:#7e22ce;">👑 CHẬU ĐÃ ĐẠT CƯỜNG HÓA TỐI ĐA ★ +5!</div>
          <div style="font-size:12.5px;font-weight:800;color:#581c87;margin-top:4px;">Hào quang thần tiên rực rỡ nhất tầng mây!</div>
        </div>
      `;
    }

    // Available replacement pots in stock
    let stockHtml = '';
    CFG.POTS.forEach(p => {
      const qty = d.potStock[p.id] || 0;
      if (qty <= 0 || p.id === slot.potId) return;
      stockHtml += `
        <div class="shop-item">
          <div class="si-top">
            <div class="si-ico" style="width:36px;height:36px;font-size:20px;">${p.icon}</div>
            <div class="si-info">
              <div class="si-name">${p.name} (x${qty})</div>
              <div class="si-meta">⚡ +${Math.round(p.speedBonus * 100)}% tốc độ • 🪙 +${Math.round(p.goldBonus * 100)}% vàng</div>
            </div>
          </div>
          <div class="si-actions">
            <button class="candy-btn candy-green candy-xs soft-shadow" data-equip-pot="${p.id}" type="button">🔄 Thay Chậu Này (Giữ ★)</button>
          </div>
        </div>
      `;
    });

    D.potDetailStage.innerHTML = `
      <div class="pot-hero-box">
        <div class="pot-orb${flashOrb ? ' enchant-flash' : ''}">${potCfg.icon}</div>
        <div style="flex:1;">
          <div style="font-family:var(--font-fat);font-size:18px;color:#fef08a;">
            ${potCfg.name} ${slot.enchant > 0 ? `+${slot.enchant}` : ''}
          </div>
          <div class="pot-stars-row">${starsStr}</div>
          <div class="pot-stats-chips">
            <span class="ps-chip">⚡ +${totSpeed}% Lớn Nhanh</span>
            <span class="ps-chip">🪙 +${totGold}% Vàng</span>
            <span class="ps-chip">⭐ +${totExp}% EXP</span>
            <span class="ps-chip">🎁 ${totDouble}% Bội Thu x2</span>
          </div>
        </div>
      </div>

      ${enchantHtml}

      <div class="swap-pots-section">
        <h3>🪴 Thay Chậu Xịn Từ Kho Dự Trữ (tự giữ nguyên cấp ★ cường hóa!)</h3>
        <div class="item-grid">
          ${stockHtml || '<div class="empty-box">Chưa có chậu khác trong kho. Ghé <strong>🏪 Cửa Hàng &gt; Chậu Hoa</strong> để mua thêm chậu mới!</div>'}
        </div>
      </div>
    `;
  }

  function renderQuestModal() {
    const d = ST.runtime.data;
    let doneCount = 0;
    let html = '';

    CFG.QUESTS.forEach(q => {
      const prog = ST.getQuestProgress(d, q);
      const claimed = !!d.questsClaimed[q.id];
      const canClaim = !claimed && prog >= q.target;
      if (claimed) doneCount++;
      const pct = Math.min(100, Math.round((prog / q.target) * 100));

      html += `
        <div class="quest-row${canClaim ? ' q-done' : claimed ? ' q-claimed' : ''}">
          <div class="qr-left">
            <div class="qr-title">${claimed ? '✅' : canClaim ? '🎁' : '🎯'} ${q.title}</div>
            <div style="font-size:11.8px;font-weight:800;color:#475569;margin-top:2px;">
              Tiến độ: ${prog} / ${q.target} • Thưởng: 🪙${ST.formatNum(q.rewardGold)} • ⭐${q.rewardExp} EXP • ✨${q.rewardDust}
            </div>
            <div class="qr-prog-bar"><div class="qr-prog-fill" style="width:${pct}%"></div></div>
          </div>
          <div>
            ${claimed
              ? `<button class="candy-btn candy-blue candy-xs" disabled type="button">Đã Nhận</button>`
              : canClaim
                ? `<button class="candy-btn candy-green candy-sm soft-shadow" data-claim-quest="${q.id}" type="button">🎁 Nhận Quà!</button>`
                : `<span class="si-owned">${pct}%</span>`}
          </div>
        </div>
      `;
    });

    D.questDoneCount.textContent = `${doneCount}/${CFG.QUESTS.length}`;
    D.questList.innerHTML = html;
  }

  function showLevelUpModal(info) {
    D.levelUpTitle.textContent = `🌟 LÊN CẤP ${info.level}!`;
    D.levelUpRewards.innerHTML = `
      <span class="lu-chip">🪙 +${ST.formatNum(info.gold)} Vàng</span>
      <span class="lu-chip">✨ +${info.dust} Bụi Tiên</span>
      <span class="lu-chip">🧪 +${info.fert} Phân Thần</span>
    `;
    D.levelUpUnlocks.innerHTML = info.unlocks.length > 0
      ? info.unlocks.map(u => `<span class="lu-chip lu-unlock">${u}</span>`).join('')
      : '<span class="lu-chip lu-unlock">☁️ Tiếp tục mở rộng Khu Vườn Trên Mây của bạn!</span>';
    openModal('levelUpOverlay');
  }

  // =========================================================================
  // CANVAS POINTER & WHEEL INTERACTIONS (CLICK + DRAG-SWIPE GARDENING)
  // =========================================================================
  function handlePointerAction(vx, vy, isDrag) {
    // 1. Always allow hitting Crow Thief & catching sky critters/falling loot first!
    if (!isDrag && GM.tryHitCrow(vx, vy)) return true;
    if (GM.collectLootNear(vx, vy, 56)) {
      if (!isDrag) return true;
    }
    if (!isDrag && GM.tryCatchCritter(vx, vy)) return true;

    const hit = GM.hitTest(vx, vy);
    if (!hit) return false;

    if (hit.kind === 'landmark') {
      if (isDrag) return false;
      AU.playClick();
      if (hit.id === 'workshop') openModal('craftOverlay');
      else if (hit.id === 'balloon') openModal('orderOverlay');
      else if (hit.id === 'mascot') GM.tapMascot();
      return true;
    }

    if (hit.kind === 'unlockFloor') {
      if (!isDrag) GM.unlockFloor(hit.floorIdx);
      return true;
    }

    if (hit.kind === 'slot') {
      // On initial press, trigger interactive Hold-to-Water Sweet Spot if applicable!
      if (!isDrag && GM.canHoldWaterSlot(hit.floorIdx, hit.slotIdx)) {
        dragVisited.add(`${hit.floorIdx}:${hit.slotIdx}`);
        return GM.startHoldWater(hit.floorIdx, hit.slotIdx);
      }

      const key = `${hit.floorIdx}:${hit.slotIdx}`;
      if (isDrag && dragVisited.has(key)) return false;
      dragVisited.add(key);
      return GM.interactSlot(hit.floorIdx, hit.slotIdx, isDrag);
    }

    return false;
  }

  function executeSkillEnchant() {
    const { floorIdx, slotIdx } = ST.runtime.potTarget;
    let skillBonus = 0;
    let saveDust = false;
    if (enchantNeedlePos >= 46 && enchantNeedlePos <= 54) {
      skillBonus = 0.40;
      saveDust = true;
    } else if (enchantNeedlePos >= 36 && enchantNeedlePos <= 64) {
      skillBonus = 0.25;
    }
    const res = GM.enchantSlotPot(floorIdx, slotIdx, skillBonus, saveDust);
    if (res.ok) renderPotModal(true);
  }

  function bindCanvasEvents() {
    D.canvas.addEventListener('pointerdown', (e) => {
      AU.unlock();
      if (ST.runtime.activeModal) return;
      e.preventDefault();
      if (D.canvas.setPointerCapture) {
        try { D.canvas.setPointerCapture(e.pointerId); } catch (err) {}
      }
      isDragging = true;
      dragStartY = e.clientY;
      dragVisited.clear();
      const pt = RN.clientToVirtual(e.clientX, e.clientY);
      dragActed = handlePointerAction(pt.x, pt.y, false);
    });

    D.canvas.addEventListener('pointermove', (e) => {
      if (ST.runtime.activeModal) return;
      const pt = RN.clientToVirtual(e.clientX, e.clientY);

      // Sweeping cursor/finger effortlessly collects falling coins & fairy dust!
      GM.collectLootNear(pt.x, pt.y, 54);

      // Update hover highlight
      const hit = GM.hitTest(pt.x, pt.y);
      GM.fx.hoverSlot = hit && hit.kind === 'slot' ? { floorIdx: hit.floorIdx, slotIdx: hit.slotIdx } : null;
      GM.fx.hoverLandmark = hit && hit.kind === 'landmark'
        ? hit.id
        : (hit && hit.kind === 'unlockFloor' ? 'unlock_' + hit.floorIdx : null);

      if (!isDragging) return;

      // If holding to water a specific pot, keep filling while staying on that pot; release if swiped off
      if (GM.fx.wateringHold) {
        const wh = GM.fx.wateringHold;
        if (!hit || hit.kind !== 'slot' || hit.floorIdx !== wh.floorIdx || hit.slotIdx !== wh.slotIdx) {
          GM.releaseHoldWater();
        } else {
          return;
        }
      }

      // Paint/swipe across multiple pots smoothly!
      const acted = handlePointerAction(pt.x, pt.y, true);
      if (acted) dragActed = true;

      // Vertical swipe on empty sky to switch cloud floor on touchscreens
      if (!dragActed && Math.abs(e.clientY - dragStartY) > 68) {
        const dir = e.clientY - dragStartY > 0 ? 1 : -1;
        GM.stepFloor(dir);
        dragStartY = e.clientY;
        dragActed = true;
      }
    });

    const endDrag = () => {
      if (GM.fx.wateringHold) GM.releaseHoldWater();
      isDragging = false;
      dragVisited.clear();
    };
    D.canvas.addEventListener('pointerup', endDrag);
    D.canvas.addEventListener('pointercancel', endDrag);
    D.canvas.addEventListener('pointerleave', () => {
      GM.fx.hoverSlot = null;
      GM.fx.hoverLandmark = null;
      endDrag();
    });

    // Mouse wheel scrolls cleanly between the 5 Cloud Floors
    D.canvas.addEventListener('wheel', (e) => {
      if (ST.runtime.activeModal) return;
      e.preventDefault();
      const now = performance.now();
      if (now < wheelLockUntil) return;
      wheelLockUntil = now + 220;
      if (e.deltaY < -4) GM.stepFloor(1);
      else if (e.deltaY > 4) GM.stepFloor(-1);
    }, { passive: false });
  }

  // =========================================================================
  // UI BUTTONS, DELEGATION & KEYBOARD SHORTCUTS (e.code)
  // =========================================================================
  function bindUIEvents() {
    // Welcome screen
    D.btnEnterGarden.addEventListener('click', () => {
      AU.unlock();
      AU.playUnlockFloor();
      ST.runtime.started = true;
      closeAllModals(true);
      GM.tapMascot();
    });
    D.btnWelcomeGuide.addEventListener('click', () => {
      AU.unlock();
      AU.playClick();
      openModal('guideOverlay');
    });

    // Topbar buttons
    D.btnShopTop.addEventListener('click', () => { AU.unlock(); AU.playClick(); openModal('shopOverlay'); });
    D.btnHybridTop.addEventListener('click', () => { AU.unlock(); AU.playClick(); openModal('hybridOverlay'); });
    D.btnCraftTop.addEventListener('click', () => { AU.unlock(); AU.playClick(); openModal('craftOverlay'); });
    D.btnOrderTop.addEventListener('click', () => { AU.unlock(); AU.playClick(); openModal('orderOverlay'); });
    D.btnBarnTop.addEventListener('click', () => { AU.unlock(); AU.playClick(); openModal('barnOverlay'); });
    D.btnQuestTop.addEventListener('click', () => { AU.unlock(); AU.playClick(); openModal('questOverlay'); });
    D.btnGuideTop.addEventListener('click', () => { AU.unlock(); AU.playClick(); openModal('guideOverlay'); });
    D.btnResetTop.addEventListener('click', () => { AU.unlock(); AU.playClick(); openModal('resetOverlay'); });
    D.feverPill.addEventListener('click', () => { AU.unlock(); GM.activateFever(); });

    D.btnBgm.addEventListener('click', () => {
      AU.unlock();
      const next = !AU.isBgmEnabled();
      AU.setBgm(next);
      D.btnBgm.classList.toggle('muted', !next);
      D.btnBgm.textContent = next ? '🎵' : '🔇';
      AU.playClick();
    });

    D.btnSound.addEventListener('click', () => {
      AU.unlock();
      const next = !AU.isSfxEnabled();
      AU.setSfx(next);
      D.btnSound.classList.toggle('muted', !next);
      D.btnSound.textContent = next ? '🔊' : '🔈';
      if (next) AU.playClick();
    });

    // Mini quest pill -> claim immediately if ready, else open quests modal
    D.questMiniPill.addEventListener('click', () => {
      AU.unlock();
      const mq = ST.getActiveMiniQuest(ST.runtime.data);
      if (mq && mq.claimable) {
        GM.claimQuest(mq.quest.id);
      } else {
        AU.playClick();
        openModal('questOverlay');
      }
    });

    // Floor elevator buttons (delegated)
    D.btnFloorUp.addEventListener('click', () => { AU.unlock(); GM.stepFloor(1); });
    D.btnFloorDown.addEventListener('click', () => { AU.unlock(); GM.stepFloor(-1); });
    D.elevList.addEventListener('click', (e) => {
      const btn = e.target.closest('.elev-btn');
      if (!btn) return;
      AU.unlock();
      GM.setActiveFloor(Number(btn.dataset.floor));
    });

    // Bottom Action Dock
    D.actionDock.addEventListener('click', (e) => {
      const btn = e.target.closest('.dock-btn');
      if (!btn) return;
      AU.unlock();
      AU.playClick();
      selectTool(btn.dataset.tool);
    });
    D.btnHarvestFloor.addEventListener('click', () => {
      AU.unlock();
      GM.harvestCurrentFloor();
    });

    // Floating Seed Quick Picker
    D.seedQuickList.addEventListener('click', (e) => {
      const buyBtn = e.target.closest('[data-quick-buy]');
      if (buyBtn) {
        AU.unlock();
        AU.playClick();
        ST.runtime.shopTab = 'seeds';
        openModal('shopOverlay');
        return;
      }
      const chip = e.target.closest('[data-quick-seed]');
      if (!chip) return;
      AU.unlock();
      AU.playClick();
      ST.runtime.data.selectedSeed = chip.dataset.quickSeed;
      renderSeedQuickBar();
      ST.syncHUD(false);
      ST.scheduleSave();
    });

    // Generic modal close buttons & backdrop click
    document.addEventListener('click', (e) => {
      const closeBtn = e.target.closest('[data-close-modal]');
      if (closeBtn) {
        closeAllModals(false);
        return;
      }
      if (e.target.classList && e.target.classList.contains('overlay') && e.target.id !== 'welcomeOverlay') {
        closeAllModals(false);
      }
    });

    D.btnLevelUpOk.addEventListener('click', () => closeAllModals(false));
    D.btnConfirmReset.addEventListener('click', () => {
      ST.resetAll();
      GM.initAmbientWorld();
      selectTool('smart');
      closeAllModals(true);
      ST.syncHUD(true);
      ST.showToast('🌱 Đã tạo mới Khu Vườn Trên Mây từ Cấp 1!', 'good');
      AU.playUnlockFloor();
    });

    // Shop tabs & buy buttons (delegated)
    D.shopTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-shop-tab]');
      if (!btn) return;
      AU.playClick();
      ST.runtime.shopTab = btn.dataset.shopTab;
      renderShopModal();
    });
    D.shopGrid.addEventListener('click', (e) => {
      const seedBtn = e.target.closest('[data-buy-seed]');
      if (seedBtn) {
        GM.buySeed(seedBtn.dataset.buySeed, Number(seedBtn.dataset.qty));
        return;
      }
      const potBtn = e.target.closest('[data-buy-pot]');
      if (potBtn) {
        GM.buyPot(potBtn.dataset.buyPot);
        return;
      }
      const boostBtn = e.target.closest('[data-buy-booster]');
      if (boostBtn) {
        GM.buyBooster(boostBtn.dataset.buyBooster);
        return;
      }
      const helpBtn = e.target.closest('[data-upgrade-helper]');
      if (helpBtn) {
        GM.upgradeHelper(helpBtn.dataset.upgradeHelper);
      }
    });

    // Barn tabs & sell buttons (delegated)
    D.barnTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-barn-tab]');
      if (!btn) return;
      AU.playClick();
      ST.runtime.barnTab = btn.dataset.barnTab;
      renderBarnModal();
    });
    D.barnGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-sell-id]');
      if (!btn) return;
      GM.sellItem(btn.dataset.sellKind, btn.dataset.sellId, Number(btn.dataset.sellQty));
    });
    D.btnSellAllExcess.addEventListener('click', () => GM.sellAllExcessFlowers());

    // Craft machine actions (delegated)
    D.craftMachinesWrap.addEventListener('click', (e) => {
      const col = e.target.closest('[data-collect-machine]');
      if (col) {
        GM.collectCraft(col.dataset.collectMachine, Number(col.dataset.collectIdx));
        return;
      }
      const start = e.target.closest('[data-start-craft]');
      if (start) {
        GM.startCraft(start.dataset.startCraft);
      }
    });

    // Order actions (delegated)
    D.ordersList.addEventListener('click', (e) => {
      const del = e.target.closest('[data-deliver-order]');
      if (del) {
        GM.deliverOrder(Number(del.dataset.deliverOrder));
        return;
      }
      const rer = e.target.closest('[data-reroll-order]');
      if (rer) {
        GM.rerollOrder(Number(rer.dataset.rerollOrder));
      }
    });

    // Pot equip & enchantment actions (delegated)
    D.potDetailStage.addEventListener('click', (e) => {
      const ench = e.target.closest('[data-do-enchant]');
      if (ench) {
        executeSkillEnchant();
        return;
      }
      const eq = e.target.closest('[data-equip-pot]');
      if (eq) {
        const { floorIdx, slotIdx } = ST.runtime.potTarget;
        GM.equipPot(floorIdx, slotIdx, eq.dataset.equipPot);
        renderPotModal(true);
      }
    });

    // Quest claiming (delegated)
    D.questList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-claim-quest]');
      if (!btn) return;
      GM.claimQuest(btn.dataset.claimQuest);
    });

    // Keyboard shortcuts using e.code (Unikey/Telex safe!)
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

      if (e.code === 'Escape') {
        if (ST.runtime.activeModal && ST.runtime.activeModal !== 'welcomeOverlay') {
          closeAllModals(false);
        }
        return;
      }

      if (ST.runtime.activeModal === 'welcomeOverlay') {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          D.btnEnterGarden.click();
        }
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (ST.runtime.activeModal === 'potOverlay') {
          AU.unlock();
          executeSkillEnchant();
        } else if (!ST.runtime.activeModal) {
          AU.unlock();
          GM.harvestCurrentFloor();
        }
        return;
      }

      if (ST.runtime.activeModal) return;

      const toolKeys = {
        Digit1: 'smart',
        Digit2: 'plant',
        Digit3: 'water',
        Digit4: 'fertilize',
        Digit5: 'bug',
        Digit6: 'harvest',
        Digit7: 'pot'
      };
      if (toolKeys[e.code]) {
        AU.unlock();
        AU.playClick();
        selectTool(toolKeys[e.code]);
        return;
      }

      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        AU.unlock();
        GM.stepFloor(1);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        AU.unlock();
        GM.stepFloor(-1);
      } else if (e.code === 'KeyF') {
        AU.unlock(); GM.activateFever();
      } else if (e.code === 'KeyL') {
        AU.unlock(); AU.playClick(); openModal('hybridOverlay');
      } else if (e.code === 'KeyE') {
        AU.unlock(); AU.playClick(); openModal('shopOverlay');
      } else if (e.code === 'KeyC') {
        AU.unlock(); AU.playClick(); openModal('craftOverlay');
      } else if (e.code === 'KeyO') {
        AU.unlock(); AU.playClick(); openModal('orderOverlay');
      } else if (e.code === 'KeyK') {
        AU.unlock(); AU.playClick(); openModal('barnOverlay');
      } else if (e.code === 'KeyQ') {
        AU.unlock(); AU.playClick(); openModal('questOverlay');
      } else if (e.code === 'KeyH') {
        AU.unlock(); AU.playClick(); openModal('guideOverlay');
      } else if (e.code === 'KeyB') {
        D.btnBgm.click();
      } else if (e.code === 'KeyM') {
        D.btnSound.click();
      }
    });

    window.addEventListener('resize', () => RN.resize());
    window.addEventListener('beforeunload', () => ST.saveNow());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) ST.saveNow();
    });
  }

  // =========================================================================
  // SAFE 60FPS ANIMATION LOOP (ANTI-FREEZE + CLAMPED DELTA-TIME)
  // =========================================================================
  function loop(now) {
    requestAnimationFrame(loop);
    if (!lastTime) lastTime = now;
    const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
    lastTime = now;

    try {
      GM.update(dt);
      RN.render();

      // Gentle 2Hz countdown refresh while Craft modal is open (never 60Hz DOM spam)
      if (ST.runtime.activeModal === 'craftOverlay') {
        craftRefreshTimer += dt;
        if (craftRefreshTimer >= 0.5) {
          craftRefreshTimer = 0;
          renderCraftModal();
        }
      }

      // Smooth oscillating skill needle while Pot Enchantment modal is open
      if (ST.runtime.activeModal === 'potOverlay') {
        const needle = document.getElementById('enchantNeedle');
        if (needle) {
          enchantMeterPhase += dt * 3.1;
          enchantNeedlePos = 50 + Math.sin(enchantMeterPhase) * 47;
          needle.style.left = `${enchantNeedlePos.toFixed(1)}%`;
        }
      }
    } catch (err) {
      console.error('[KVTM Loop Error]', err);
    }
  }

  // =========================================================================
  // BOOTSTRAP
  // =========================================================================
  function init() {
    const hadSave = ST.loadFromStorage();
    GM.initAmbientWorld();
    RN.init();

    GM.setCallbacks({
      onLevelUp: (info) => showLevelUpModal(info),
      onOpenPotModal: (floorIdx, slotIdx) => {
        ST.runtime.potTarget = { floorIdx, slotIdx };
        openModal('potOverlay');
      },
      onDataChanged: () => {
        if (ST.runtime.data.selectedTool === 'plant') renderSeedQuickBar();
        refreshActiveModal();
      }
    });

    bindCanvasEvents();
    bindUIEvents();

    selectTool(ST.runtime.data.selectedTool || 'smart');
    ST.syncHUD(true);

    // Populate offline catch-up notice on welcome modal if returning player
    if (hadSave) {
      const d = ST.runtime.data;
      D.btnEnterGarden.textContent = `☁️ TIẾP TỤC VƯỜN (Lv.${d.level})`;
      if (ST.runtime.offlineSummary) {
        const s = ST.runtime.offlineSummary;
        const mins = Math.max(1, Math.round(s.elapsedSec / 60));
        const parts = [];
        if (s.bloomed > 0) parts.push(`🌸 ${s.bloomed} chậu hoa đã nở rực rỡ`);
        if (s.craftedDone > 0) parts.push(`🏭 ${s.craftedDone} món chế biến đã xong`);
        D.welcomeOfflineBox.textContent = parts.length > 0
          ? `✨ Trong ${mins} phút bạn vắng mặt: ${parts.join(' • ')}!`
          : `☁️ Khu vườn của bạn đã sẵn sàng đón nắng mới sau ${mins} phút nghỉ ngơi!`;
        D.welcomeOfflineBox.classList.remove('hidden');
      }
    }

    ST.runtime.activeModal = 'welcomeOverlay';
    requestAnimationFrame(loop);
  }

  init();
})();
