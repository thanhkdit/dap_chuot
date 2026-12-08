'use strict';

/* =======================================================================
   3. DOM REFERENCES & GUEST SESSION STATE (FR-01, FR-02, FR-06)
   ======================================================================= */
const canvas = document.getElementById('templeCanvas');
const ctx = canvas.getContext('2d');
const stageWrap = document.getElementById('stageWrap');

const hallPillsWrap = document.getElementById('hallPills');
const btnProfile = document.getElementById('btnProfile');
const btnInvite = document.getElementById('btnInvite');
const btnNpcToggle = document.getElementById('btnNpcToggle');
const npcStateTxt = document.getElementById('npcStateTxt');
const btnSound = document.getElementById('btnSound');
const soundIcon = document.getElementById('soundIcon');

const hudNickname = document.getElementById('hudNickname');
const hudMerit = document.getElementById('hudMerit');
const hudOnline = document.getElementById('hudOnline');
const hudArea = document.getElementById('hudArea');

const liveFeed = document.getElementById('liveFeed');
const netDot = document.getElementById('netDot');
const netLabel = document.getElementById('netLabel');
const statusToast = document.getElementById('statusToast');

// Modals
const profileOverlay = document.getElementById('profileOverlay');
const profileTitle = document.getElementById('profileTitle');
const btnCloseProfile = document.getElementById('btnCloseProfile');
const avatarGrid = document.getElementById('avatarGrid');
const nicknameInput = document.getElementById('nicknameInput');
const btnRandomProfile = document.getElementById('btnRandomProfile');
const btnEnterTemple = document.getElementById('btnEnterTemple');

const prayerOverlay = document.getElementById('prayerOverlay');
const btnClosePrayer = document.getElementById('btnClosePrayer');
const prayerAreaBadge = document.getElementById('prayerAreaBadge');
const prayerGrid = document.getElementById('prayerGrid');
const prayerGuide = document.getElementById('prayerGuide');
const prayerInput = document.getElementById('prayerInput');
const btnConfirmPrayer = document.getElementById('btnConfirmPrayer');

const offeringOverlay = document.getElementById('offeringOverlay');
const btnCloseOffering = document.getElementById('btnCloseOffering');
const offeringAreaBadge = document.getElementById('offeringAreaBadge');
const offeringGrid = document.getElementById('offeringGrid');
const offeringGuide = document.getElementById('offeringGuide');
const btnConfirmOffering = document.getElementById('btnConfirmOffering');

const fortuneOverlay = document.getElementById('fortuneOverlay');
const btnCloseFortune = document.getElementById('btnCloseFortune');
const fortuneRank = document.getElementById('fortuneRank');
const fortunePoem = document.getElementById('fortunePoem');
const btnDrawFortune = document.getElementById('btnDrawFortune');
const btnDoneFortune = document.getElementById('btnDoneFortune');

const historyOverlay = document.getElementById('historyOverlay');
const btnCloseHistory = document.getElementById('btnCloseHistory');
const btnCloseHistory2 = document.getElementById('btnCloseHistory2');
const historySessionMeta = document.getElementById('historySessionMeta');
const historyList = document.getElementById('historyList');
const btnResetSession = document.getElementById('btnResetSession');

// Bottom buttons
const btnOpenPrayer = document.getElementById('btnOpenPrayer');
const btnOpenOffering = document.getElementById('btnOpenOffering');
const btnWoodfish = document.getElementById('btnWoodfish');
const woodfishBadge = document.getElementById('woodfishBadge');
const btnBell = document.getElementById('btnBell');
const btnFortune = document.getElementById('btnFortune');
const btnHistory = document.getElementById('btnHistory');
const historyCount = document.getElementById('historyCount');

function generateRandomNickname() {
  const prefix = RANDOM_NAME_PREFIXES[Math.floor(Math.random() * RANDOM_NAME_PREFIXES.length)];
  const num = String(Math.floor(100 + Math.random() * 900));
  return `${prefix} ${num}`;
}

function generateRandomAvatarId() {
  return AVATARS[Math.floor(Math.random() * AVATARS.length)].id;
}

function createFreshSession() {
  return {
    sessionId: 'GS-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
    nickname: generateRandomNickname(),
    avatarId: generateRandomAvatarId(),
    createdAt: Date.now(),
    merit: 0,
    woodfishTaps: 0,
    activities: []
  };
}

function loadOrInitSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.sessionId && parsed.nickname) {
        if (!AVATARS.some(a => a.id === parsed.avatarId)) {
          parsed.avatarId = generateRandomAvatarId();
        }
        if (!Array.isArray(parsed.activities)) parsed.activities = [];
        return parsed;
      }
    }
  } catch (e) { /* ignore */ }
  return createFreshSession();
}

function saveSession() {
  try {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(state.session));
  } catch (e) { /* ignore */ }
}

// Check ?chua= query param for invite links
function getInitialTempleId() {
  try {
    const params = new URLSearchParams(window.location.search);
    const req = params.get('chua');
    if (req && TEMPLES.some(t => t.id === req)) return req;
  } catch (e) { /* ignore */ }
  return TEMPLES[0].id;
}

const state = {
  entered: false,
  templeId: getInitialTempleId(),
  session: loadOrInitSession(),
  draftAvatarId: '',

  // Local player courtyard state (normalized 0..1)
  player: {
    nx: 0.50,
    ny: 0.78,
    targetNx: 0.50,
    targetNy: 0.78,
    facing: 1,
    walkPhase: 0,
    bowTimer: 0,
    bubbleText: '',
    bubbleTimer: 0
  },

  // Remote real online pilgrims (unlimited Map<peerId, RemotePilgrim>)
  remotePeers: new Map(),

  // Optional ambient NPC pilgrims when hall is quiet
  showNpcs: true,
  npcs: [],

  // Visible altar offerings per areaId: { incense: n, flower: bool, fruit: bool, water: bool, candle: bool }
  altarState: {},

  // Active modal selection
  activeAreaId: 'tam-bao',
  selectedPrayerId: PRAYER_ACTIVITIES[3].id, // Cầu Bình An default
  selectedOfferingId: OFFERING_RITUALS[0].id, // Thắp Hương default

  // Keyboard movement state (e.code)
  keys: {},

  // Visual FX pools (capped per performance-guide.md)
  particles: [],
  smoke: [],
  petals: [],
  bellRings: [],
  popups: [],

  // Canvas metrics
  width: 860,
  height: 480,
  dpr: 1,
  hoverAreaId: null,
  hoverPropId: null,
  time: 0,
  bellSwing: 0,
  woodfishPop: 0,
  dogExcited: 0,
  catExcited: 0,
  pondSplash: 0,
  signIdx: 0,
  pigeons: [
    { nx: 0.40, ny: 0.76, vx: 0, vy: 0, hop: 0, facing: 1 },
    { nx: 0.58, ny: 0.73, vx: 0, vy: 0, hop: 0, facing: -1 }
  ],
  toastTimer: 0,
  lastHudKey: ''
};

function resetAltarState() {
  state.altarState = {};
  for (let i = 0; i < TEMPLE_AREAS.length; i++) {
    state.altarState[TEMPLE_AREAS[i].id] = {
      incense: 2,
      flower: i === 0 || i === 1,
      fruit: i === 0 || i === 2,
      water: i === 0,
      candle: true
    };
  }
}
resetAltarState();

// Pre-populate ambient drifting blossoms
for (let i = 0; i < 24; i++) {
  state.petals.push({
    nx: Math.random(),
    ny: Math.random(),
    vx: 0.012 + Math.random() * 0.018,
    vy: 0.02 + Math.random() * 0.025,
    size: 3 + Math.random() * 3.5,
    phase: Math.random() * Math.PI * 2
  });
}

// Create 4 gentle ambient NPC pilgrims for quiet halls
function initNpcs() {
  const npcSamples = [
    { name: 'Thiện Tâm (NPC)', avatarId: 'ao-dai-pink', nx: 0.34, ny: 0.64 },
    { name: 'An Lạc (NPC)', avatarId: 'ao-lam-boy', nx: 0.66, ny: 0.63 },
    { name: 'Cô Tư (NPC)', avatarId: 'ba-tu', nx: 0.38, ny: 0.80 },
    { name: 'Chú Tiểu (NPC)', avatarId: 'chu-tieu', nx: 0.60, ny: 0.54 }
  ];
  state.npcs = npcSamples.map((n, idx) => ({
    id: 'npc-' + idx,
    nickname: n.name,
    avatarId: n.avatarId,
    nx: n.nx,
    ny: n.ny,
    targetNx: n.nx,
    targetNy: n.ny,
    facing: 1,
    walkPhase: Math.random() * 6,
    waitTimer: 2 + Math.random() * 4,
    bowTimer: 0,
    bubbleText: '',
    bubbleTimer: 0
  }));
}
initNpcs();
