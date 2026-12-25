'use strict';

/* =========================================================================
   STATE & DOM MANAGEMENT — THÁNH ĂN XIN XÓM TRỌ
   Dirty-checked HUD updates, persistent progress, and full scene state.
   ========================================================================= */
const DOM = {
  stageWrap:      document.getElementById('stageWrap'),
  canvas:         document.getElementById('gameCanvas'),
  topRankSub:     document.getElementById('topRankSub'),
  hudMoney:       document.getElementById('hudMoney'),
  hudChaos:       document.getElementById('hudChaos'),
  hudGags:        document.getElementById('hudGags'),
  hudRank:        document.getElementById('hudRank'),
  storyBanner:    document.getElementById('storyBanner'),
  storyIcon:      document.getElementById('storyIcon'),
  storyText:      document.getElementById('storyText'),
  gagToast:       document.getElementById('gagToast'),
  gagToastTitle:  document.getElementById('gagToastTitle'),
  gagToastDesc:   document.getElementById('gagToastDesc'),
  toolSlots:      document.getElementById('toolSlots'),
  toolHint:       document.getElementById('toolHint'),

  // Topbar buttons
  btnQRModal:     document.getElementById('btnQRModal'),
  btnGags:        document.getElementById('btnGags'),
  btnPause:       document.getElementById('btnPause'),
  pauseIcon:      document.getElementById('pauseIcon'),
  pauseText:      document.getElementById('pauseText'),
  btnReset:       document.getElementById('btnReset'),
  btnSound:       document.getElementById('btnSound'),
  soundIcon:      document.getElementById('soundIcon'),

  // Modals
  startOverlay:   document.getElementById('startOverlay'),
  btnStartPlay:   document.getElementById('btnStartPlay'),
  btnStartQR:     document.getElementById('btnStartQR'),

  pauseOverlay:   document.getElementById('pauseOverlay'),
  btnResume:      document.getElementById('btnResume'),
  btnPauseQR:     document.getElementById('btnPauseQR'),
  btnPauseReset:  document.getElementById('btnPauseReset'),

  qrOverlay:      document.getElementById('qrOverlay'),
  btnCloseQR:     document.getElementById('btnCloseQR'),
  btnFakeDonate:  document.getElementById('btnFakeDonate'),
  btnQRBack:      document.getElementById('btnQRBack'),

  gagsOverlay:    document.getElementById('gagsOverlay'),
  gagsModalCount: document.getElementById('gagsModalCount'),
  gagsGrid:       document.getElementById('gagsGrid'),
  btnCloseGags:   document.getElementById('btnCloseGags'),
  btnGagsDone:    document.getElementById('btnGagsDone')
};

// Preload the real VietQR image ONCE outside render loop
const qrImage = new Image();
let qrImageReady = false;
qrImage.onload = function () {
  qrImageReady = true;
};
qrImage.src = './assets/vietqr.jpg';

const state = {
  mode: 'menu', // 'menu' | 'playing' | 'paused'
  tool: 'hand',
  time: 0,
  dayPhase: 0, // 0: Day, 1: Sunset, 2: Night
  skyBlend: 0,

  money: 0,
  chaos: 0,
  combo: 0,
  comboTimer: 0,
  hitStreak: 0,
  hitStreakTimer: 0,
  unlockedGags: Object.create(null),

  // Screen shake & flash
  shakeMag: 0,
  shakeX: 0,
  shakeY: 0,
  flashAlpha: 0,
  flashColor: '#ffffff',

  // Viewport transform (canvas CSS pixels -> 1000x560 virtual world)
  viewW: 1000,
  viewH: 560,
  scale: 1,
  offX: 0,
  offY: 0,

  // Pointer & dragging
  pointer: { x: 500, y: 300, down: false, downX: 0, downY: 0, downTime: 0, moved: false },
  dragging: null, // 'bucket' | 'cloud' | 'poop' | 'qrsign' | null
  dragOffX: 0,
  dragOffY: 0,
  hoverTarget: null,

  // Beggar character detailed animated state
  beggar: {
    x: CFG.BEGGAR_X,
    y: CFG.BEGGAR_Y,
    vx: 0,
    vy: 0,
    rot: 0,
    vrot: 0,
    scaleX: 1,
    scaleY: 1,
    mood: 'idle', // idle, begging, punched, kicked, soaked, electrocuted, stinky, dancing, rich_flex, bird_pooped, eating, dog_chased, sleeping
    moodTimer: 0,
    idleTime: 0,
    blinkTimer: 2.4,
    isBlinking: false,
    wetness: 0,       // 0..1 drips water, hair flat
    charred: 0,       // 0..1 burnt face + afro hair after zap
    stink: 0,         // 0..1 green stink clouds + flies
    birdPoop: 0,      // 0..1 white splat on head
    bumps: 0,         // red cartoon head bumps 0..3
    bumpDecay: 0,
    xrayTimer: 0,     // X-Ray skeleton flash duration
    sunglasses: 0,    // rich flex glasses timer
    bowlShake: 0,
    hitFlash: 0,
    mouthOpen: 0,
    armWave: 0,
    speech: '',
    speechTimer: 0,
    quipCooldown: 4.5,
    fishOnHead: 0,    // flopping goldfish timer after water bucket!
    dogChaseDir: 1
  },

  // Bowl coins visual level
  bowl: {
    x: CFG.BOWL_X,
    y: CFG.BOWL_Y,
    shake: 0,
    fill: 0
  },

  // QR Cardboard Standee
  qrSign: {
    x: CFG.QR_SIGN_X,
    y: CFG.QR_SIGN_Y,
    vx: 0,
    vy: 0,
    rot: 0,
    glow: 0,
    waveTimer: 0
  },

  // Draggable Water Bucket
  bucket: {
    x: CFG.BUCKET_HOME_X,
    y: CFG.BUCKET_HOME_Y,
    vx: 0,
    vy: 0,
    tilt: 0,
    water: 1,        // 0..1
    pouring: false,
    pourTick: 0,
    refillTimer: 0
  },

  // Draggable Poop Prop
  poop: {
    x: CFG.POOP_HOME_X,
    y: CFG.POOP_HOME_Y,
    vx: 0,
    vy: 0,
    placedOnRoad: false,
    respawnTimer: 0,
    fliesPhase: 0
  },

  // Draggable Storm Cloud
  cloud: {
    x: CFG.STORM_CLOUD_HOME_X,
    y: CFG.STORM_CLOUD_HOME_Y,
    charge: 0,       // 0..1 storm charge over beggar -> lightning!
    raining: false,
    lightningTimer: 0,
    lightningX: 486
  },

  // Interactive Scene Props
  speaker: {
    x: CFG.SPEAKER_X,
    y: CFG.SPEAKER_Y,
    on: false,
    beatTimer: 0,
    beatStep: 0,
    pulse: 0
  },
  breaker: {
    x: CFG.BREAKER_X,
    y: CFG.BREAKER_Y,
    pulled: 0,       // animation timer
    cooldown: 0,
    arcTimer: 0
  },
  trash: {
    x: CFG.TRASH_X,
    y: CFG.TRASH_Y,
    lidOpen: 0,
    shake: 0,
    cooldown: 0
  },

  // 3 Pigeons perched on the power wire
  pigeons: [
    { x: 350, y: 158, bob: 0.2, strain: 0, cooldown: 0, dir: 1 },
    { x: 488, y: 164, bob: 1.7, strain: 0, cooldown: 0, dir: -1 },
    { x: 642, y: 156, bob: 3.1, strain: 0, cooldown: 0, dir: -1 }
  ],

  // Ambient clouds
  ambientClouds: [
    { x: 180, y: 74, s: 0.9, spd: 9 },
    { x: 470, y: 58, s: 1.15, spd: 7 },
    { x: 890, y: 112, s: 0.78, spd: 11 }
  ],

  // Dynamic entities
  npcs: [],
  npcSpawnTimer: 1.0,
  projectiles: [],   // flying slippers, coins, noodles, bird bombs, banana peels, punch gloves
  groundTraps: [],   // banana peels on the sidewalk/road
  particles: [],
  popups: [],
  starbursts: [],

  // Cached HUD dirty values
  _hud: { money: -1, chaos: -1, gags: -1, rank: '' },
  _toastTimer: null,
  _bannerTimer: null
};

function formatVND(amount) {
  if (amount >= 1000000) {
    const tr = (amount / 1000000).toFixed(amount % 1000000 === 0 ? 0 : 2).replace(/\.?0+$/, '');
    return tr + 'Tr';
  }
  if (amount >= 1000) {
    return Math.floor(amount / 1000).toLocaleString('vi-VN') + 'K';
  }
  return amount + 'đ';
}

function getCurrentRank() {
  let rank = CFG.RANKS[0];
  for (let i = 0; i < CFG.RANKS.length; i++) {
    const r = CFG.RANKS[i];
    if (state.money >= r.minMoney || state.chaos >= r.minChaos) {
      rank = r;
    }
  }
  return rank;
}

function getUnlockedCount() {
  let count = 0;
  for (let i = 0; i < CFG.GAGS.length; i++) {
    if (state.unlockedGags[CFG.GAGS[i].id]) count++;
  }
  return count;
}

function saveProgress() {
  try {
    const payload = {
      money: state.money,
      chaos: state.chaos,
      unlockedGags: state.unlockedGags
    };
    localStorage.setItem(CFG.STORAGE_KEY, JSON.stringify(payload));
  } catch (e) {}
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(CFG.STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (typeof data.money === 'number' && isFinite(data.money)) state.money = Math.max(0, Math.floor(data.money));
    if (typeof data.chaos === 'number' && isFinite(data.chaos)) state.chaos = Math.max(0, Math.floor(data.chaos));
    if (data.unlockedGags && typeof data.unlockedGags === 'object') {
      for (let i = 0; i < CFG.GAGS.length; i++) {
        const id = CFG.GAGS[i].id;
        if (data.unlockedGags[id]) state.unlockedGags[id] = true;
      }
    }
  } catch (e) {}
}

function updateHUD(force) {
  const rank = getCurrentRank();
  const gagsCount = getUnlockedCount();

  if (force || state._hud.money !== state.money) {
    state._hud.money = state.money;
    DOM.hudMoney.textContent = formatVND(state.money);
  }
  if (force || state._hud.chaos !== state.chaos) {
    state._hud.chaos = state.chaos;
    DOM.hudChaos.textContent = state.chaos.toLocaleString('vi-VN') + ' pts';
  }
  if (force || state._hud.gags !== gagsCount) {
    state._hud.gags = gagsCount;
    DOM.hudGags.textContent = gagsCount + ' / ' + CFG.GAGS.length;
  }
  if (force || state._hud.rank !== rank.short) {
    state._hud.rank = rank.short;
    DOM.hudRank.textContent = rank.short;
    DOM.topRankSub.textContent = 'Danh hiệu: ' + rank.full + ' • Quét VietQR TPBank 4.0!';
  }
}

function setBanner(icon, text, tone) {
  DOM.storyIcon.textContent = icon || '🥣';
  DOM.storyText.textContent = text;
  DOM.storyBanner.className = 'story-banner' + (tone ? ' ' + tone : '') + ' pop';
  clearTimeout(state._bannerTimer);
  state._bannerTimer = setTimeout(() => {
    DOM.storyBanner.classList.remove('pop');
  }, 180);
}

function unlockGag(id) {
  if (state.unlockedGags[id]) return false;
  let gag = null;
  for (let i = 0; i < CFG.GAGS.length; i++) {
    if (CFG.GAGS[i].id === id) {
      gag = CFG.GAGS[i];
      break;
    }
  }
  if (!gag) return false;
  state.unlockedGags[id] = true;
  state.chaos += 60;
  SFX.gagUnlock();
  updateHUD();
  saveProgress();

  DOM.gagToastTitle.textContent = gag.icon + ' ' + gag.title;
  DOM.gagToastDesc.textContent = gag.desc;
  DOM.gagToast.classList.remove('hidden');
  clearTimeout(state._toastTimer);
  state._toastTimer = setTimeout(() => {
    DOM.gagToast.classList.add('hidden');
  }, 3600);
  return true;
}

function renderGagsModal() {
  const count = getUnlockedCount();
  DOM.gagsModalCount.textContent = count + '/' + CFG.GAGS.length;
  const html = CFG.GAGS.map((g) => {
    const ok = !!state.unlockedGags[g.id];
    return (
      '<div class="gag-card' + (ok ? ' unlocked' : '') + '">' +
        '<div class="gag-card-top">' +
          '<span class="gag-card-ico">' + g.icon + '</span>' +
          '<span class="gag-card-status">' + (ok ? 'ĐÃ MỞ ✓' : 'CHƯA MỞ') + '</span>' +
        '</div>' +
        '<div class="gag-card-title">' + g.title + '</div>' +
        '<div class="gag-card-desc">' + g.desc + '</div>' +
      '</div>'
    );
  }).join('');
  DOM.gagsGrid.innerHTML = html;
}

function selectTool(toolId) {
  if (!CFG.TOOLS[toolId]) return;
  state.tool = toolId;
  DOM.toolHint.textContent = CFG.TOOLS[toolId].hint;
  const btns = DOM.toolSlots.querySelectorAll('.tool-btn');
  for (let i = 0; i < btns.length; i++) {
    btns[i].classList.toggle('active', btns[i].dataset.tool === toolId);
  }
}
