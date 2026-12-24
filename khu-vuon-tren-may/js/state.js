'use strict';

/* =========================================================================
   KHU VƯỜN TRÊN MÂY — STATE MANAGEMENT, SAVE/LOAD & DIRTY-CHECKED HUD
   Zero innerHTML inside 60FPS loop; safe localStorage + offline catch-up
   ========================================================================= */
const GardenState = (function () {
  const CFG = KVTM_CONFIG;

  const DOM = {
    canvas: document.getElementById('gameCanvas'),
    stageWrap: document.getElementById('stageWrap'),
    topFloorBadge: document.getElementById('topFloorBadge'),
    // Topbar buttons & badges
    btnShopTop: document.getElementById('btnShopTop'),
    btnHybridTop: document.getElementById('btnHybridTop'),
    btnCraftTop: document.getElementById('btnCraftTop'),
    btnOrderTop: document.getElementById('btnOrderTop'),
    btnBarnTop: document.getElementById('btnBarnTop'),
    btnQuestTop: document.getElementById('btnQuestTop'),
    btnGuideTop: document.getElementById('btnGuideTop'),
    btnBgm: document.getElementById('btnBgm'),
    btnSound: document.getElementById('btnSound'),
    btnResetTop: document.getElementById('btnResetTop'),
    badgeHybridCount: document.getElementById('badgeHybridCount'),
    badgeCraftReady: document.getElementById('badgeCraftReady'),
    badgeOrderReady: document.getElementById('badgeOrderReady'),
    badgeQuestReady: document.getElementById('badgeQuestReady'),
    // HUD
    hudLevelBox: document.getElementById('hudLevelBox'),
    hudLevel: document.getElementById('hudLevel'),
    hudExpFill: document.getElementById('hudExpFill'),
    hudExpText: document.getElementById('hudExpText'),
    hudGoldPill: document.getElementById('hudGoldPill'),
    hudGold: document.getElementById('hudGold'),
    hudDustPill: document.getElementById('hudDustPill'),
    hudDust: document.getElementById('hudDust'),
    hudFertPill: document.getElementById('hudFertPill'),
    hudFert: document.getElementById('hudFert'),
    feverPill: document.getElementById('feverPill'),
    hudFeverFill: document.getElementById('hudFeverFill'),
    hudFeverText: document.getElementById('hudFeverText'),
    weatherPill: document.getElementById('weatherPill'),
    hudWeatherIcon: document.getElementById('hudWeatherIcon'),
    hudWeatherName: document.getElementById('hudWeatherName'),
    hudWeatherTimer: document.getElementById('hudWeatherTimer'),
    questMiniPill: document.getElementById('questMiniPill'),
    questMiniIcon: document.getElementById('questMiniIcon'),
    questMiniText: document.getElementById('questMiniText'),
    // Stage overlays & controls
    floorElevator: document.getElementById('floorElevator'),
    elevList: document.getElementById('elevList'),
    btnFloorUp: document.getElementById('btnFloorUp'),
    btnFloorDown: document.getElementById('btnFloorDown'),
    seedQuickBar: document.getElementById('seedQuickBar'),
    seedQuickList: document.getElementById('seedQuickList'),
    stageToast: document.getElementById('stageToast'),
    // Dock
    actionDock: document.getElementById('actionDock'),
    dockSeedIcon: document.getElementById('dockSeedIcon'),
    dockSeedBadge: document.getElementById('dockSeedBadge'),
    dockFertBadge: document.getElementById('dockFertBadge'),
    btnHarvestFloor: document.getElementById('btnHarvestFloor'),
    // Modals
    welcomeOverlay: document.getElementById('welcomeOverlay'),
    welcomeSub: document.getElementById('welcomeSub'),
    welcomeOfflineBox: document.getElementById('welcomeOfflineBox'),
    btnEnterGarden: document.getElementById('btnEnterGarden'),
    btnWelcomeGuide: document.getElementById('btnWelcomeGuide'),
    shopOverlay: document.getElementById('shopOverlay'),
    shopTabs: document.getElementById('shopTabs'),
    shopGrid: document.getElementById('shopGrid'),
    shopGoldVal: document.getElementById('shopGoldVal'),
    shopDustVal: document.getElementById('shopDustVal'),
    barnOverlay: document.getElementById('barnOverlay'),
    barnTabs: document.getElementById('barnTabs'),
    barnGrid: document.getElementById('barnGrid'),
    barnGoldVal: document.getElementById('barnGoldVal'),
    btnSellAllExcess: document.getElementById('btnSellAllExcess'),
    craftOverlay: document.getElementById('craftOverlay'),
    craftMachinesWrap: document.getElementById('craftMachinesWrap'),
    craftGoldVal: document.getElementById('craftGoldVal'),
    orderOverlay: document.getElementById('orderOverlay'),
    ordersList: document.getElementById('ordersList'),
    orderDeliveredCount: document.getElementById('orderDeliveredCount'),
    potOverlay: document.getElementById('potOverlay'),
    potModalTag: document.getElementById('potModalTag'),
    potGoldVal: document.getElementById('potGoldVal'),
    potDustVal: document.getElementById('potDustVal'),
    potDetailStage: document.getElementById('potDetailStage'),
    questOverlay: document.getElementById('questOverlay'),
    questList: document.getElementById('questList'),
    questDoneCount: document.getElementById('questDoneCount'),
    hybridOverlay: document.getElementById('hybridOverlay'),
    hybridGrid: document.getElementById('hybridGrid'),
    hybridCountVal: document.getElementById('hybridCountVal'),
    guideOverlay: document.getElementById('guideOverlay'),
    levelUpOverlay: document.getElementById('levelUpOverlay'),
    levelUpTitle: document.getElementById('levelUpTitle'),
    levelUpRewards: document.getElementById('levelUpRewards'),
    levelUpUnlocks: document.getElementById('levelUpUnlocks'),
    btnLevelUpOk: document.getElementById('btnLevelUpOk'),
    resetOverlay: document.getElementById('resetOverlay'),
    btnConfirmReset: document.getElementById('btnConfirmReset')
  };

  function makeEmptySlot(potId) {
    return {
      potId: potId || 'clay',
      enchant: 0,
      pity: 0,
      plant: null,          // { flowerId, progress (0..1), ready, bug, hybridId }
      water: 0,             // 0..1 soil moisture
      waterQuality: 'none', // 'none' | 'normal' | 'perfect' | 'over'
      lastFlowerId: null,   // crop rotation memory
      sameStreak: 0,        // consecutive same-species count
      bounce: 0,            // squash/stretch visual offset
      bounceVel: 0,
      glow: 0,              // highlight flash 0..1
      swayPhase: Math.random() * Math.PI * 2
    };
  }

  function createDefaultData() {
    const floors = CFG.FLOORS.map((f, idx) => {
      const slots = [];
      for (let s = 0; s < CFG.WORLD.SLOTS_PER_FLOOR; s++) {
        slots.push(makeEmptySlot('clay'));
      }
      return {
        index: idx,
        unlocked: idx === 0,
        slots
      };
    });

    // Starter lively pots on Floor 1: Daisy + Rose side-by-side so player immediately sees Synergy Beam!
    floors[0].slots[0].plant = { flowerId: 'daisy', progress: 1, ready: true, bug: false, hybridId: null };
    floors[0].slots[0].water = 0.78;
    floors[0].slots[0].waterQuality = 'perfect';
    floors[0].slots[1].plant = { flowerId: 'rose', progress: 0.58, ready: false, bug: false, hybridId: null };
    floors[0].slots[1].water = 0.15; // dry so player can test Hold-to-Water Sweet Spot immediately!
    floors[0].slots[1].waterQuality = 'none';
    floors[0].slots[2].plant = { flowerId: 'daisy', progress: 0.85, ready: false, bug: false, hybridId: null };
    floors[0].slots[2].water = 0.75;
    floors[0].slots[2].waterQuality = 'perfect';

    return {
      version: 2,
      level: 1,
      exp: 0,
      gold: 380,
      dust: 12,
      fertilizer: 6,
      seeds: { daisy: 6, rose: 4 },
      flowers: { daisy: 2 },
      products: {},
      potStock: { porcelain: 1 },
      hybridsFound: {},
      fever: { energy: 35, activeTimer: 0 },
      helpers: { bees: 0, raincloud: 0, magnet: 0 },
      floors,
      machines: {
        tea_machine: { queue: [] },
        perfume_machine: { queue: [] }
      },
      orders: [],
      questsClaimed: {},
      stats: {
        planted: 0,
        watered: 0,
        harvested: 0,
        bugsCaught: 0,
        ordersDone: 0,
        enchants: 0,
        crafted: 0,
        floorsOpen: 1,
        totalGoldEarned: 0,
        hybrids: 0,
        crowsBeaten: 0,
        feversUsed: 0,
        perfectWaters: 0
      },
      weather: { index: 0, timer: CFG.WEATHERS[0].duration },
      selectedTool: 'smart',
      selectedSeed: 'daisy',
      activeFloor: 0,
      lastSavedAt: Date.now()
    };
  }

  // Runtime mutable state container
  const runtime = {
    data: createDefaultData(),
    started: false,
    activeModal: null,
    shopTab: 'seeds',
    barnTab: 'flowers',
    potTarget: { floorIdx: 0, slotIdx: 0 },
    offlineSummary: null,
    saveTimer: null,
    toastTimer: null,
    // HUD dirty-check cache
    hudCache: {
      level: -1,
      exp: -1,
      gold: -1,
      dust: -1,
      fert: -1,
      weatherIdx: -1,
      weatherSec: -1,
      floorIdx: -1,
      craftReady: -1,
      orderReady: -1,
      questReady: -1,
      miniQuestKey: '',
      seedKey: '',
      elevKey: '',
      feverKey: '',
      hybridCount: -1
    }
  };

  function sanitizeSave(raw) {
    const def = createDefaultData();
    if (!raw || typeof raw !== 'object') return def;

    const merged = Object.assign({}, def, raw);
    merged.level = Math.max(1, Math.floor(Number(merged.level) || 1));
    merged.exp = Math.max(0, Math.floor(Number(merged.exp) || 0));
    merged.gold = Math.max(0, Math.floor(Number(merged.gold) || 0));
    merged.dust = Math.max(0, Math.floor(Number(merged.dust) || 0));
    merged.fertilizer = Math.max(0, Math.floor(Number(merged.fertilizer) || 0));
    merged.seeds = Object.assign({}, raw.seeds || {});
    merged.flowers = Object.assign({}, raw.flowers || {});
    merged.products = Object.assign({}, raw.products || {});
    merged.potStock = Object.assign({}, raw.potStock || {});
    merged.hybridsFound = Object.assign({}, raw.hybridsFound || {});
    merged.fever = raw.fever && typeof raw.fever === 'object'
      ? {
          energy: Math.max(0, Math.min(100, Number(raw.fever.energy) || 0)),
          activeTimer: Math.max(0, Number(raw.fever.activeTimer) || 0)
        }
      : { energy: 0, activeTimer: 0 };
    merged.helpers = Object.assign({ bees: 0, raincloud: 0, magnet: 0 }, raw.helpers || {});
    merged.questsClaimed = Object.assign({}, raw.questsClaimed || {});
    merged.stats = Object.assign({}, def.stats, raw.stats || {});

    // Rebuild floors safely
    merged.floors = CFG.FLOORS.map((f, fIdx) => {
      const rf = Array.isArray(raw.floors) && raw.floors[fIdx] ? raw.floors[fIdx] : null;
      const unlocked = fIdx === 0 ? true : !!(rf && rf.unlocked);
      const slots = [];
      for (let s = 0; s < CFG.WORLD.SLOTS_PER_FLOOR; s++) {
        const rs = rf && Array.isArray(rf.slots) && rf.slots[s] ? rf.slots[s] : null;
        const slot = makeEmptySlot(rs && CFG.POT_MAP[rs.potId] ? rs.potId : 'clay');
        if (rs) {
          slot.enchant = Math.max(0, Math.min(5, Math.floor(Number(rs.enchant) || 0)));
          slot.pity = Math.max(0, Math.floor(Number(rs.pity) || 0));
          slot.water = Math.max(0, Math.min(1, Number(rs.water) || 0));
          slot.waterQuality = ['none', 'normal', 'perfect', 'over'].includes(rs.waterQuality) ? rs.waterQuality : (slot.water > 0.05 ? 'normal' : 'none');
          slot.lastFlowerId = rs.lastFlowerId && CFG.FLOWER_MAP[rs.lastFlowerId] ? rs.lastFlowerId : null;
          slot.sameStreak = Math.max(0, Math.floor(Number(rs.sameStreak) || 0));
          if (rs.plant && CFG.FLOWER_MAP[rs.plant.flowerId]) {
            const p = Math.max(0, Math.min(1, Number(rs.plant.progress) || 0));
            slot.plant = {
              flowerId: rs.plant.flowerId,
              progress: p,
              ready: p >= 1 || !!rs.plant.ready,
              bug: !!rs.plant.bug,
              hybridId: rs.plant.hybridId && CFG.HYBRID_MAP[rs.plant.hybridId] ? rs.plant.hybridId : null
            };
          }
        }
        slots.push(slot);
      }
      return { index: fIdx, unlocked, slots };
    });

    // Ensure machines structure
    merged.machines = {
      tea_machine: {
        queue: Array.isArray(raw.machines && raw.machines.tea_machine && raw.machines.tea_machine.queue)
          ? raw.machines.tea_machine.queue.filter(q => q && CFG.RECIPE_MAP[q.recipeId])
          : []
      },
      perfume_machine: {
        queue: Array.isArray(raw.machines && raw.machines.perfume_machine && raw.machines.perfume_machine.queue)
          ? raw.machines.perfume_machine.queue.filter(q => q && CFG.RECIPE_MAP[q.recipeId])
          : []
      }
    };

    merged.orders = Array.isArray(raw.orders) ? raw.orders.slice(0, 3) : [];
    merged.weather = raw.weather && typeof raw.weather.index === 'number'
      ? {
          index: Math.max(0, Math.min(CFG.WEATHERS.length - 1, Math.floor(raw.weather.index))),
          timer: Math.max(5, Number(raw.weather.timer) || 30)
        }
      : { index: 0, timer: CFG.WEATHERS[0].duration };

    if (!CFG.FLOWER_MAP[merged.selectedSeed]) merged.selectedSeed = 'daisy';
    merged.activeFloor = Math.max(0, Math.min(CFG.FLOORS.length - 1, Math.floor(Number(merged.activeFloor) || 0)));
    merged.stats.floorsOpen = merged.floors.filter(f => f.unlocked).length;
    merged.lastSavedAt = Number(raw.lastSavedAt) || Date.now();
    return merged;
  }

  function applyOfflineProgress(data) {
    const now = Date.now();
    const elapsedSec = Math.max(0, Math.min(86400, (now - (data.lastSavedAt || now)) / 1000));
    if (elapsedSec < 8) return null;

    let bloomed = 0;
    let craftedDone = 0;

    // Advance growing plants
    for (let f = 0; f < data.floors.length; f++) {
      const fl = data.floors[f];
      if (!fl.unlocked) continue;
      for (let s = 0; s < fl.slots.length; s++) {
        const slot = fl.slots[s];
        if (!slot.plant || slot.plant.ready) continue;
        const flower = CFG.FLOWER_MAP[slot.plant.flowerId];
        if (!flower) continue;
        const speed = computeSlotSpeed(data, f, slot, s);
        const delta = (elapsedSec * speed) / flower.growTime;
        slot.plant.progress = Math.min(1, slot.plant.progress + delta);
        if (slot.plant.progress >= 1) {
          slot.plant.ready = true;
          slot.plant.bug = false;
          bloomed++;
        }
        slot.water = Math.max(0, slot.water - elapsedSec * 0.015);
      }
    }

    // Advance crafting queues
    ['tea_machine', 'perfume_machine'].forEach(mId => {
      const q = data.machines[mId].queue;
      let rem = elapsedSec;
      for (let i = 0; i < q.length; i++) {
        if (q[i].ready) continue;
        const rec = CFG.RECIPE_MAP[q[i].recipeId];
        if (!rec) continue;
        const left = Math.max(0, rec.craftTime - (q[i].elapsed || 0));
        if (rem >= left) {
          q[i].elapsed = rec.craftTime;
          q[i].ready = true;
          rem -= left;
          craftedDone++;
        } else {
          q[i].elapsed = (q[i].elapsed || 0) + rem;
          rem = 0;
          break;
        }
      }
    });

    if (bloomed === 0 && craftedDone === 0 && elapsedSec < 30) return null;
    return { elapsedSec: Math.round(elapsedSec), bloomed, craftedDone };
  }

  function getSlotSynergy(data, floorIdx, slotIdx) {
    const fl = data.floors[floorIdx];
    if (!fl || !fl.unlocked) return null;
    const slot = fl.slots[slotIdx];
    if (!slot || !slot.plant) return null;
    const fid = slot.plant.flowerId;
    const neighbors = [slotIdx - 1, slotIdx + 1];
    for (let i = 0; i < neighbors.length; i++) {
      const ni = neighbors[i];
      if (ni < 0 || ni >= fl.slots.length) continue;
      // Do not connect across the central beanstalk gap (between slot 2 and slot 3)
      if ((slotIdx === 2 && ni === 3) || (slotIdx === 3 && ni === 2)) continue;
      const nb = fl.slots[ni];
      if (nb && nb.plant) {
        const hyb = CFG.findSynergy(fid, nb.plant.flowerId);
        if (hyb) return hyb;
      }
    }
    return null;
  }

  function computeSlotSpeed(data, floorIdx, slot, slotIdx) {
    const floorCfg = CFG.FLOORS[floorIdx];
    const potCfg = CFG.POT_MAP[slot.potId] || CFG.POT_MAP.clay;
    const enchCfg = slot.enchant > 0 ? CFG.ENCHANT_LEVELS[slot.enchant] : null;
    const weather = CFG.WEATHERS[data.weather.index] || CFG.WEATHERS[0];
    const beeLv = data.helpers.bees || 0;
    const beeBonus = beeLv > 0 ? CFG.HELPERS[0].bonuses[beeLv - 1] : 0;

    let mult = 1
      + floorCfg.speedBonus
      + potCfg.speedBonus
      + (enchCfg ? enchCfg.speedBonus : 0)
      + beeBonus;

    // Neighbor Synergy bonus (+25%)
    if (typeof slotIdx === 'number' && getSlotSynergy(data, floorIdx, slotIdx)) {
      mult += 0.25;
    }

    // Soil crop rotation bonus/penalty
    if (slot.plant) {
      if (slot.sameStreak === 0 && slot.lastFlowerId) mult += 0.2;
      else if (slot.sameStreak >= 3) mult -= 0.1;
    }

    // Water quality multiplier (Perfect Hold-Water = +65%!)
    if (slot.water > 0.02) {
      if (slot.waterQuality === 'perfect') mult *= 1.65;
      else if (slot.waterQuality === 'over') mult *= 0.85;
      else mult *= 1.3;
    }

    mult *= weather.speedMult;
    if (data.fever && data.fever.activeTimer > 0) mult *= CFG.FEVER.speedMult;
    if (slot.plant && slot.plant.bug) mult *= 0.45;
    return Math.max(0.25, mult);
  }

  function loadFromStorage() {
    let loaded = null;
    try {
      const str = localStorage.getItem(CFG.SAVE_KEY);
      if (str) loaded = JSON.parse(str);
    } catch (e) {
      loaded = null;
    }

    if (loaded) {
      runtime.data = sanitizeSave(loaded);
      runtime.offlineSummary = applyOfflineProgress(runtime.data);
      return true;
    } else {
      runtime.data = createDefaultData();
      runtime.offlineSummary = null;
      return false;
    }
  }

  function saveNow() {
    try {
      const d = runtime.data;
      d.lastSavedAt = Date.now();
      // Strip purely transient physics fields from slots
      const compact = {
        version: d.version,
        level: d.level,
        exp: d.exp,
        gold: d.gold,
        dust: d.dust,
        fertilizer: d.fertilizer,
        seeds: d.seeds,
        flowers: d.flowers,
        products: d.products,
        potStock: d.potStock,
        hybridsFound: d.hybridsFound,
        fever: {
          energy: Math.round(d.fever.energy || 0),
          activeTimer: Math.round(d.fever.activeTimer || 0)
        },
        helpers: d.helpers,
        floors: d.floors.map(f => ({
          index: f.index,
          unlocked: f.unlocked,
          slots: f.slots.map(s => ({
            potId: s.potId,
            enchant: s.enchant,
            pity: s.pity,
            water: Number(s.water.toFixed(2)),
            waterQuality: s.waterQuality || 'none',
            lastFlowerId: s.lastFlowerId || null,
            sameStreak: s.sameStreak || 0,
            plant: s.plant ? {
              flowerId: s.plant.flowerId,
              progress: Number(s.plant.progress.toFixed(3)),
              ready: !!s.plant.ready,
              bug: !!s.plant.bug,
              hybridId: s.plant.hybridId || null
            } : null
          }))
        })),
        machines: d.machines,
        orders: d.orders,
        questsClaimed: d.questsClaimed,
        stats: d.stats,
        weather: {
          index: d.weather.index,
          timer: Math.round(d.weather.timer)
        },
        selectedTool: d.selectedTool,
        selectedSeed: d.selectedSeed,
        activeFloor: d.activeFloor,
        lastSavedAt: d.lastSavedAt
      };
      localStorage.setItem(CFG.SAVE_KEY, JSON.stringify(compact));
    } catch (e) {}
  }

  function scheduleSave() {
    if (runtime.saveTimer) return;
    runtime.saveTimer = setTimeout(() => {
      runtime.saveTimer = null;
      saveNow();
    }, 600);
  }

  function resetAll() {
    try {
      localStorage.removeItem(CFG.SAVE_KEY);
    } catch (e) {}
    runtime.data = createDefaultData();
    runtime.offlineSummary = null;
    invalidateHudCache();
    saveNow();
  }

  function invalidateHudCache() {
    const c = runtime.hudCache;
    c.level = -1; c.exp = -1; c.gold = -1; c.dust = -1; c.fert = -1;
    c.weatherIdx = -1; c.weatherSec = -1; c.floorIdx = -1;
    c.craftReady = -1; c.orderReady = -1; c.questReady = -1;
    c.miniQuestKey = ''; c.seedKey = ''; c.elevKey = ''; c.feverKey = ''; c.hybridCount = -1;
  }

  function formatNum(n) {
    return Math.floor(n || 0).toLocaleString('vi-VN');
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function bumpElement(el) {
    if (!el) return;
    el.classList.remove('pulse-bump');
    // Trigger reflow only on discrete reward events, never per-frame
    void el.offsetWidth;
    el.classList.add('pulse-bump');
    setTimeout(() => el.classList.remove('pulse-bump'), 170);
  }

  function showToast(msg, kind) {
    if (!DOM.stageToast) return;
    DOM.stageToast.textContent = msg;
    DOM.stageToast.className = 'stage-toast' + (kind === 'warn' ? ' toast-warn' : kind === 'good' ? ' toast-good' : '');
    clearTimeout(runtime.toastTimer);
    runtime.toastTimer = setTimeout(() => {
      DOM.stageToast.classList.add('hidden');
    }, 2400);
  }

  function countCraftReady(d) {
    let count = 0;
    ['tea_machine', 'perfume_machine'].forEach(mId => {
      const q = d.machines[mId].queue;
      for (let i = 0; i < q.length; i++) {
        if (q[i].ready) count++;
      }
    });
    return count;
  }

  function isOrderFulfillable(d, order) {
    if (!order || !Array.isArray(order.reqs)) return false;
    for (let i = 0; i < order.reqs.length; i++) {
      const req = order.reqs[i];
      const have = req.kind === 'product' ? (d.products[req.id] || 0) : (d.flowers[req.id] || 0);
      if (have < req.qty) return false;
    }
    return true;
  }

  function countOrdersReady(d) {
    let count = 0;
    for (let i = 0; i < d.orders.length; i++) {
      if (isOrderFulfillable(d, d.orders[i])) count++;
    }
    return count;
  }

  function getQuestProgress(d, quest) {
    return Math.min(quest.target, d.stats[quest.stat] || 0);
  }

  function countQuestsClaimable(d) {
    let count = 0;
    for (let i = 0; i < CFG.QUESTS.length; i++) {
      const q = CFG.QUESTS[i];
      if (!d.questsClaimed[q.id] && getQuestProgress(d, q) >= q.target) count++;
    }
    return count;
  }

  function getActiveMiniQuest(d) {
    // Prioritize first claimable quest, then first unclaimed quest
    for (let i = 0; i < CFG.QUESTS.length; i++) {
      const q = CFG.QUESTS[i];
      if (!d.questsClaimed[q.id] && getQuestProgress(d, q) >= q.target) {
        return { quest: q, prog: q.target, claimable: true };
      }
    }
    for (let i = 0; i < CFG.QUESTS.length; i++) {
      const q = CFG.QUESTS[i];
      if (!d.questsClaimed[q.id]) {
        return { quest: q, prog: getQuestProgress(d, q), claimable: false };
      }
    }
    return null;
  }

  function setBadge(el, count) {
    if (!el) return;
    if (count > 0) {
      el.textContent = String(count);
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  }

  function syncHUD(force) {
    const d = runtime.data;
    const c = runtime.hudCache;
    const needExp = CFG.expForLevel(d.level);

    if (force || c.level !== d.level || c.exp !== d.exp) {
      c.level = d.level;
      c.exp = d.exp;
      DOM.hudLevel.textContent = `Lv.${d.level}`;
      const pct = Math.max(0, Math.min(100, (d.exp / needExp) * 100));
      DOM.hudExpFill.style.width = `${pct.toFixed(1)}%`;
      DOM.hudExpText.textContent = `${d.exp}/${needExp}`;
    }

    if (force || c.gold !== d.gold) {
      if (!force && c.gold >= 0 && d.gold > c.gold) bumpElement(DOM.hudGoldPill);
      c.gold = d.gold;
      DOM.hudGold.textContent = formatNum(d.gold);
    }

    if (force || c.dust !== d.dust) {
      if (!force && c.dust >= 0 && d.dust > c.dust) bumpElement(DOM.hudDustPill);
      c.dust = d.dust;
      DOM.hudDust.textContent = formatNum(d.dust);
    }

    if (force || c.fert !== d.fertilizer) {
      c.fert = d.fertilizer;
      DOM.hudFert.textContent = formatNum(d.fertilizer);
      DOM.dockFertBadge.textContent = String(d.fertilizer);
    }

    const wIdx = d.weather.index;
    const wSec = Math.ceil(d.weather.timer);
    if (force || c.weatherIdx !== wIdx || c.weatherSec !== wSec) {
      const w = CFG.WEATHERS[wIdx] || CFG.WEATHERS[0];
      if (force || c.weatherIdx !== wIdx) {
        DOM.hudWeatherIcon.textContent = w.icon;
        DOM.hudWeatherName.textContent = w.name;
        DOM.weatherPill.className = 'weather-pill' + (w.id === 'rain' ? ' is-rain' : w.id === 'rainbow' ? ' is-rainbow' : w.id === 'starfall' ? ' is-starfall' : '');
      }
      c.weatherIdx = wIdx;
      c.weatherSec = wSec;
      DOM.hudWeatherTimer.textContent = formatTime(wSec);
    }

    if (force || c.floorIdx !== d.activeFloor) {
      c.floorIdx = d.activeFloor;
      const flCfg = CFG.FLOORS[d.activeFloor];
      DOM.topFloorBadge.textContent = `Tầng ${d.activeFloor + 1} • ${flCfg.name} • Cây Đậu Thần`;
    }

    const cr = countCraftReady(d);
    if (force || c.craftReady !== cr) {
      c.craftReady = cr;
      setBadge(DOM.badgeCraftReady, cr);
    }

    const or = countOrdersReady(d);
    if (force || c.orderReady !== or) {
      c.orderReady = or;
      setBadge(DOM.badgeOrderReady, or);
    }

    const qr = countQuestsClaimable(d);
    if (force || c.questReady !== qr) {
      c.questReady = qr;
      setBadge(DOM.badgeQuestReady, qr);
    }

    const hybCount = Object.keys(d.hybridsFound || {}).filter(k => d.hybridsFound[k] > 0).length;
    if (force || c.hybridCount !== hybCount) {
      c.hybridCount = hybCount;
      if (DOM.badgeHybridCount) DOM.badgeHybridCount.textContent = `${hybCount}/${CFG.HYBRIDS.length}`;
    }

    const fvActive = d.fever.activeTimer > 0;
    const fvPct = fvActive
      ? Math.round((d.fever.activeTimer / CFG.FEVER.duration) * 100)
      : Math.round(d.fever.energy || 0);
    const fvKey = `${fvActive ? 'A' : (fvPct >= 100 ? 'R' : 'N')}:${fvPct}:${Math.ceil(d.fever.activeTimer)}`;
    if (force || c.feverKey !== fvKey) {
      c.feverKey = fvKey;
      DOM.hudFeverFill.style.width = `${Math.max(0, Math.min(100, fvPct))}%`;
      DOM.feverPill.classList.toggle('is-ready', !fvActive && fvPct >= 100);
      DOM.feverPill.classList.toggle('is-active', fvActive);
      DOM.hudFeverText.textContent = fvActive
        ? `x3 ${Math.ceil(d.fever.activeTimer)}s!`
        : (fvPct >= 100 ? 'BẬT x3!' : `${fvPct}%`);
    }

    const mq = getActiveMiniQuest(d);
    const mqKey = mq ? `${mq.quest.id}:${mq.prog}:${mq.claimable ? 1 : 0}` : 'ALL_DONE';
    if (force || c.miniQuestKey !== mqKey) {
      c.miniQuestKey = mqKey;
      if (mq) {
        DOM.questMiniPill.classList.toggle('claimable', mq.claimable);
        DOM.questMiniIcon.textContent = mq.claimable ? '🎁' : '🎯';
        DOM.questMiniText.textContent = mq.claimable
          ? `Nhận thưởng: ${mq.quest.title}!`
          : `${mq.quest.title} (${mq.prog}/${mq.quest.target})`;
      } else {
        DOM.questMiniPill.classList.remove('claimable');
        DOM.questMiniIcon.textContent = '👑';
        DOM.questMiniText.textContent = 'Đại Gia Trên Mây (12/12)';
      }
    }

    const seedCfg = CFG.FLOWER_MAP[d.selectedSeed] || CFG.FLOWERS[0];
    const seedQty = d.seeds[seedCfg.id] || 0;
    const seedKey = `${seedCfg.id}:${seedQty}:${d.selectedTool}`;
    if (force || c.seedKey !== seedKey) {
      c.seedKey = seedKey;
      DOM.dockSeedIcon.textContent = seedCfg.icon;
      DOM.dockSeedBadge.textContent = `x${seedQty}`;
    }

    // Floor elevator indicator cache (floor active / unlocked / ready / bug)
    let elevKey = `${d.activeFloor}|`;
    for (let i = 0; i < d.floors.length; i++) {
      const fl = d.floors[i];
      let hasReady = 0;
      let hasBug = 0;
      if (fl.unlocked) {
        for (let s = 0; s < fl.slots.length; s++) {
          const pl = fl.slots[s].plant;
          if (pl && pl.ready) hasReady = 1;
          if (pl && pl.bug) hasBug = 1;
        }
      }
      elevKey += `${fl.unlocked ? 1 : 0}${hasReady}${hasBug},`;
    }
    if (force || c.elevKey !== elevKey) {
      c.elevKey = elevKey;
      renderFloorElevator();
    }
  }

  function renderFloorElevator() {
    const d = runtime.data;
    let html = '';
    for (let i = d.floors.length - 1; i >= 0; i--) {
      const fl = d.floors[i];
      let hasReady = false;
      let hasBug = false;
      if (fl.unlocked) {
        for (let s = 0; s < fl.slots.length; s++) {
          const pl = fl.slots[s].plant;
          if (pl && pl.ready) hasReady = true;
          if (pl && pl.bug) hasBug = true;
        }
      }
      const cls = `elev-btn${d.activeFloor === i ? ' active' : ''}${fl.unlocked ? '' : ' locked'}`;
      const dotHtml = hasBug
        ? '<span class="elev-dot bug" title="Có sâu ăn lá!"></span>'
        : hasReady
          ? '<span class="elev-dot ready" title="Có hoa nở chín!"></span>'
          : '';
      html += `<button class="${cls}" data-floor="${i}" type="button" title="Tầng ${i + 1}: ${CFG.FLOORS[i].name}">${fl.unlocked ? '☁' + (i + 1) : '🔒'}${dotHtml}</button>`;
    }
    DOM.elevList.innerHTML = html;
  }

  return {
    DOM,
    runtime,
    makeEmptySlot,
    getSlotSynergy,
    computeSlotSpeed,
    loadFromStorage,
    saveNow,
    scheduleSave,
    resetAll,
    invalidateHudCache,
    formatNum,
    formatTime,
    showToast,
    isOrderFulfillable,
    getQuestProgress,
    getActiveMiniQuest,
    syncHUD
  };
})();
