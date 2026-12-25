'use strict';

/* =========================================================================
   STATE & DOM MANAGEMENT — CHÚ KHỈ BUỒN XÓM TRỌ
   Dirty-checked HUD updates, localStorage save, inventory dock rendering.
   ========================================================================= */

const DOM = {
  topLevelSub:     document.getElementById('topLevelSub'),
  btnMap:          document.getElementById('btnMap'),
  btnDress:        document.getElementById('btnDress'),
  btnHint:         document.getElementById('btnHint'),
  btnRestart:      document.getElementById('btnRestart'),
  btnSound:        document.getElementById('btnSound'),
  soundIcon:       document.getElementById('soundIcon'),

  hudLevel:        document.getElementById('hudLevel'),
  hudMinis:        document.getElementById('hudMinis'),
  hudCleared:      document.getElementById('hudCleared'),
  hudStats:        document.getElementById('hudStats'),

  stageWrap:       document.getElementById('stageWrap'),
  canvas:          document.getElementById('gameCanvas'),
  storyBanner:     document.getElementById('storyBanner'),
  storyIcon:       document.getElementById('storyIcon'),
  storyText:       document.getElementById('storyText'),

  hintToast:       document.getElementById('hintToast'),
  hintToastBody:   document.getElementById('hintToastBody'),
  btnCloseHint:    document.getElementById('btnCloseHint'),

  startOverlay:    document.getElementById('startOverlay'),
  btnStartPlay:    document.getElementById('btnStartPlay'),
  btnStartDress:   document.getElementById('btnStartDress'),
  btnStartMap:     document.getElementById('btnStartMap'),

  puzzleOverlay:   document.getElementById('puzzleOverlay'),
  puzzleRibbon:    document.getElementById('puzzleRibbon'),
  puzzleTitle:     document.getElementById('puzzleTitle'),
  puzzleDesc:      document.getElementById('puzzleDesc'),
  puzzleStage:     document.getElementById('puzzleStage'),
  puzzleFeedback:  document.getElementById('puzzleFeedback'),
  btnClosePuzzle:  document.getElementById('btnClosePuzzle'),
  btnPuzzleConfirm:document.getElementById('btnPuzzleConfirm'),
  btnPuzzleBack:   document.getElementById('btnPuzzleBack'),

  winOverlay:      document.getElementById('winOverlay'),
  winRibbon:       document.getElementById('winRibbon'),
  winTitle:        document.getElementById('winTitle'),
  winPunchline:    document.getElementById('winPunchline'),
  winStarsBig:     document.getElementById('winStarsBig'),
  winMinis:        document.getElementById('winMinis'),
  winTime:         document.getElementById('winTime'),
  winClicks:       document.getElementById('winClicks'),
  winMiniTip:      document.getElementById('winMiniTip'),
  btnNextLevel:    document.getElementById('btnNextLevel'),
  btnReplayWin:    document.getElementById('btnReplayWin'),
  btnWinMap:       document.getElementById('btnWinMap'),

  mapOverlay:      document.getElementById('mapOverlay'),
  btnCloseMap:     document.getElementById('btnCloseMap'),
  mapClearedStat:  document.getElementById('mapClearedStat'),
  mapMinisStat:    document.getElementById('mapMinisStat'),
  btnUnlockAll:    document.getElementById('btnUnlockAll'),
  mapChaptersWrap: document.getElementById('mapChaptersWrap'),

  dressOverlay:    document.getElementById('dressOverlay'),
  btnCloseDress:   document.getElementById('btnCloseDress'),
  previewCanvas:   document.getElementById('previewCanvas'),
  dressPreviewName:document.getElementById('dressPreviewName'),
  monkeySkinGrid:  document.getElementById('monkeySkinGrid'),
  monkeyHatGrid:   document.getElementById('monkeyHatGrid'),
  btnDressDone:    document.getElementById('btnDressDone'),

  invStatus:       document.getElementById('invStatus'),
  invSlots:        document.getElementById('invSlots'),
  btnDeselect:     document.getElementById('btnDeselect')
};

function defaultProgress() {
  return {
    skin: 'classic',
    hat: 'nonla',
    unlockedMax: 1,
    unlockAll: false,
    lastLevel: 1,
    cleared: {}
  };
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProgress();
    const parsed = JSON.parse(raw);
    const base = defaultProgress();
    return {
      skin: MONKEY_SKINS.some(s => s.id === parsed.skin) ? parsed.skin : base.skin,
      hat: MONKEY_HATS.some(h => h.id === parsed.hat) ? parsed.hat : base.hat,
      unlockedMax: Math.max(1, Math.min(LEVELS.length, Number(parsed.unlockedMax) || 1)),
      unlockAll: Boolean(parsed.unlockAll),
      lastLevel: Math.max(1, Math.min(LEVELS.length, Number(parsed.lastLevel) || 1)),
      cleared: parsed.cleared && typeof parsed.cleared === 'object' ? parsed.cleared : {}
    };
  } catch (e) {
    return defaultProgress();
  }
}

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
  } catch (e) { /* storage blocked */ }
}

const state = {
  progress: loadProgress(),
  phase: 'start', // 'start' | 'playing' | 'won'
  levelIndex: 0,
  flags: {},
  inventory: [],
  selectedItem: null,
  foundMinis: {},
  elapsed: 0,
  clicks: 0,
  animTime: 0,
  monkeyHappy: false,
  monkeyReactTimer: 0,
  tearTimer: 0.4,
  winModalTimer: -1,
  fireworkTimer: 0,
  hintTarget: null, // { x, y, timer }
  pointer: { x: 480, y: 270, inside: false },
  hoveredHotspotId: null,
  hoveredMiniId: null,

  // Cached canvas layout for fast zero-layout-thrash pointer mapping
  layout: { cssW: 960, cssH: 540, scale: 1, ox: 0, oy: 0, dpr: 1 },

  // Active interactive close-up puzzle
  activePuzzle: null,

  // Visual FX arrays (strictly capped!)
  particles: [],
  starbursts: [],
  ripples: [],
  tears: [],

  // HUD dirty cache
  hudCache: {
    level: '',
    minis: '',
    cleared: '',
    stats: ''
  }
};

function getCurrentLevel() {
  return LEVELS[state.levelIndex] || LEVELS[0];
}

function getCurrentSkin() {
  return MONKEY_SKINS.find(s => s.id === state.progress.skin) || MONKEY_SKINS[0];
}

function getCurrentHat() {
  return MONKEY_HATS.find(h => h.id === state.progress.hat) || MONKEY_HATS[0];
}

function getFoundMiniCount() {
  let c = 0;
  for (const k in state.foundMinis) {
    if (state.foundMinis[k]) c++;
  }
  return c;
}

function getTotalClearedCount() {
  let c = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    if (state.progress.cleared[LEVELS[i].id]) c++;
  }
  return c;
}

function getTotalMinisFoundAll() {
  let sum = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    const rec = state.progress.cleared[LEVELS[i].id];
    if (rec && rec.minis) sum += Math.min(3, rec.minis);
  }
  return sum;
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
}

function updateHUD(force) {
  const lvl = getCurrentLevel();
  const levelStr = lvl.id + ' / ' + LEVELS.length;
  const miniCount = getFoundMiniCount();
  const minisStr = '🐒 ' + miniCount + ' / 3';
  const clearedStr = getTotalClearedCount() + ' / ' + LEVELS.length;
  const statsStr = formatTime(state.elapsed) + ' • ' + state.clicks;

  if (force || state.hudCache.level !== levelStr) {
    state.hudCache.level = levelStr;
    DOM.hudLevel.textContent = levelStr;
  }
  if (force || state.hudCache.minis !== minisStr) {
    state.hudCache.minis = minisStr;
    DOM.hudMinis.textContent = minisStr;
    DOM.hudMinis.classList.toggle('full', miniCount >= 3);
  }
  if (force || state.hudCache.cleared !== clearedStr) {
    state.hudCache.cleared = clearedStr;
    DOM.hudCleared.textContent = clearedStr;
  }
  if (force || state.hudCache.stats !== statsStr) {
    state.hudCache.stats = statsStr;
    DOM.hudStats.textContent = statsStr;
  }
}

let bannerPopTimer = null;
function setStoryBanner(msg, mood) {
  const iconMap = { good: '✨', warn: '⚠️', info: '💬' };
  DOM.storyIcon.textContent = iconMap[mood] || '💬';
  DOM.storyText.textContent = msg;
  DOM.storyBanner.classList.remove('good', 'warn', 'pop');
  if (mood === 'good' || mood === 'warn') {
    DOM.storyBanner.classList.add(mood);
  }
  // Subtle pop animation
  void DOM.storyBanner.offsetWidth;
  DOM.storyBanner.classList.add('pop');
  clearTimeout(bannerPopTimer);
  bannerPopTimer = setTimeout(() => {
    DOM.storyBanner.classList.remove('pop');
  }, 190);
}

function renderInventory() {
  const minSlots = 6;
  const totalSlots = Math.max(minSlots, state.inventory.length);
  let html = '';
  for (let i = 0; i < totalSlots; i++) {
    const id = state.inventory[i];
    if (id && ITEMS[id]) {
      const it = ITEMS[id];
      const sel = state.selectedItem === id ? ' selected' : '';
      html += `
        <button class="inv-slot filled${sel}" data-item-id="${id}" type="button" title="${it.name}: ${it.desc}">
          <span class="inv-slot-ico">${it.icon}</span>
          <span class="inv-slot-name">${it.name}</span>
        </button>
      `;
    } else {
      html += `<div class="inv-slot" aria-hidden="true">•</div>`;
    }
  }
  DOM.invSlots.innerHTML = html;

  if (state.selectedItem && ITEMS[state.selectedItem]) {
    const it = ITEMS[state.selectedItem];
    DOM.invStatus.textContent = 'Đang cầm: ' + it.name;
    DOM.btnDeselect.classList.remove('hidden');
  } else if (state.inventory.length > 0) {
    DOM.invStatus.textContent = 'Chọn đồ để dùng hoặc ghép!';
    DOM.btnDeselect.classList.add('hidden');
  } else {
    DOM.invStatus.textContent = 'Chạm đồ trong cảnh để nhặt';
    DOM.btnDeselect.classList.add('hidden');
  }
}

function isModalOpen() {
  return (
    !DOM.startOverlay.classList.contains('hidden') ||
    !DOM.puzzleOverlay.classList.contains('hidden') ||
    !DOM.winOverlay.classList.contains('hidden') ||
    !DOM.mapOverlay.classList.contains('hidden') ||
    !DOM.dressOverlay.classList.contains('hidden')
  );
}
