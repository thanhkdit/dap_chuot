'use strict';

/* =========================================================================
   SÀN NHẢY XÓM TRỌ — GAME CONFIGURATION, SONGS, CHARACTERS & CHOREOGRAPHY
   ========================================================================= */

const VIEW_W = 960;
const VIEW_H = 560;

// Logical directions for 4K and 8K Audition modes
const DIRS_4K = ['U', 'D', 'L', 'R'];
const DIRS_8K = ['U', 'D', 'L', 'R', 'UL', 'UR', 'DL', 'DR'];

// Direction rotation angle (radians, where 0 points RIGHT)
const DIR_ANGLE = {
  R:  0,
  DR: Math.PI * 0.25,
  D:  Math.PI * 0.5,
  DL: Math.PI * 0.75,
  L:  Math.PI,
  UL: -Math.PI * 0.75,
  U:  -Math.PI * 0.5,
  UR: -Math.PI * 0.25
};

// Opposite direction for Red Reverse (Chance Mode) arrows
const OPPOSITE_DIR = {
  U:  'D',
  D:  'U',
  L:  'R',
  R:  'L',
  UL: 'DR',
  DR: 'UL',
  UR: 'DL',
  DL: 'UR'
};

// Keyboard e.code -> direction mapping (works cleanly with Vietnamese IME / Unikey!)
const CODE_TO_DIR = {
  ArrowUp: 'U',    KeyW: 'U',  Numpad8: 'U',
  ArrowDown: 'D',  KeyS: 'D',  Numpad2: 'D',
  ArrowLeft: 'L',  KeyA: 'L',  Numpad4: 'L',
  ArrowRight: 'R', KeyD: 'R',  Numpad6: 'R',
  KeyQ: 'UL', Numpad7: 'UL',
  KeyE: 'UR', Numpad9: 'UR',
  KeyZ: 'DL', Numpad1: 'DL',
  KeyC: 'DR', Numpad3: 'DR'
};

// Timing judgement windows (in milliseconds around exact Beat 4 Sweet Spot)
const TIMING_WINDOWS = {
  PERFECT: 68,
  GREAT:   125,
  COOL:    185,
  BAD:     250
};

const JUDGE_META = {
  PERFECT: {
    label: 'PERFECT!!',
    color: '#ffe600',
    glow:  '#ff3d8b',
    baseScore: 1000,
    feverAdd: 18,
    accuracyWeight: 1.0
  },
  GREAT: {
    label: 'GREAT!',
    color: '#4ade80',
    glow:  '#22d3ee',
    baseScore: 700,
    feverAdd: 12,
    accuracyWeight: 0.8
  },
  COOL: {
    label: 'COOL',
    color: '#38bdf8',
    glow:  '#60a5fa',
    baseScore: 450,
    feverAdd: 6,
    accuracyWeight: 0.55
  },
  BAD: {
    label: 'BAD',
    color: '#fb923c',
    glow:  '#f97316',
    baseScore: 180,
    feverAdd: -10,
    accuracyWeight: 0.25
  },
  MISS: {
    label: 'MISS...',
    color: '#fb7185',
    glow:  '#dc2626',
    baseScore: 0,
    feverAdd: -22,
    accuracyWeight: 0
  }
};

// 9 Original Synthesized 2000s Songs (from Super Easy 76 BPM to Boss 158 BPM!)
const SONGS = [
  {
    id: 'ca-phe-sua',
    title: 'Cà Phê Sữa Sáng Sớm',
    subtitle: 'Lo-fi Nhẹ Nhàng • Thong Thả Bấm Phím Chuẩn Xác',
    icon: '☕',
    iconBg: 'linear-gradient(180deg, #bbf7d0, #22c55e)',
    bpm: 76,
    stars: '🌱 Siêu Dễ',
    diffLabel: 'Siêu Dễ',
    bpmClass: 'chill',
    stageTheme: 'rooftop',
    stageName: 'Sân Thượng Bình Minh',
    totalMeasures: 17, // Intro (0) + 16 gentle turns (~53s)
    startLevel: 1,
    maxLevel: 3,
    finishMeasures: [8, 16],
    timingPadMs: 14,
    aiSkill: 0.56
  },
  {
    id: 'banh-mi',
    title: 'Bánh Mì Sài Gòn 5K',
    subtitle: 'Pop Vui Tươi • Nhịp Chậm Rất Dễ Chơi',
    icon: '🥖',
    iconBg: 'linear-gradient(180deg, #a7f3d0, #10b981)',
    bpm: 84,
    stars: '🌱 Siêu Dễ',
    diffLabel: 'Siêu Dễ',
    bpmClass: 'chill',
    stageTheme: 'disco',
    stageName: 'Sàn Disco Tập Sự',
    totalMeasures: 19, // Intro (0) + 18 gentle turns (~54s)
    startLevel: 1,
    maxLevel: 4,
    finishMeasures: [9, 18],
    timingPadMs: 14,
    aiSkill: 0.62
  },
  {
    id: 'xe-dap',
    title: 'Xe Đạp Đón Hoàng Hôn',
    subtitle: 'V-Pop Acoustic 2006 • Du Dương Dễ Quẩy',
    icon: '🚲',
    iconBg: 'linear-gradient(180deg, #bae6fd, #38bdf8)',
    bpm: 92,
    stars: '★☆☆☆☆',
    diffLabel: 'Dễ',
    bpmClass: '',
    stageTheme: 'arena',
    stageName: 'Sân Khấu Hoàng Hôn',
    totalMeasures: 20, // Intro (0) + 19 easy turns (~52s)
    startLevel: 1,
    maxLevel: 5,
    finishMeasures: [10, 19],
    timingPadMs: 6,
    aiSkill: 0.68
  },
  {
    id: 'tra-da',
    title: 'Trà Đá Chiều Thu',
    subtitle: 'V-Pop R&B Xóm Trọ • Êm Ái Khởi Động',
    icon: '🧋',
    iconBg: 'linear-gradient(180deg, #fde68a, #f59e0b)',
    bpm: 98,
    stars: '★☆☆☆☆',
    diffLabel: 'Dễ',
    bpmClass: '',
    stageTheme: 'rooftop',
    stageName: 'Sân Thượng Xóm Trọ',
    totalMeasures: 21, // Intro (0) + 20 dance turns (~51s)
    startLevel: 1,
    maxLevel: 6,
    finishMeasures: [10, 20],
    timingPadMs: 6,
    aiSkill: 0.72
  },
  {
    id: 'xom-tro',
    title: 'Xóm Trọ Đêm Hè',
    subtitle: 'Teen Pop 2006 • Bắt Tai Cực Quẩy',
    icon: '🏮',
    iconBg: 'linear-gradient(180deg, #ff99cc, #ec4899)',
    bpm: 114,
    stars: '★★☆☆☆',
    diffLabel: 'Vừa',
    bpmClass: '',
    stageTheme: 'rooftop',
    stageName: 'Sân Thượng Đèn Lồng',
    totalMeasures: 23, // ~48s
    startLevel: 1,
    maxLevel: 7,
    finishMeasures: [11, 22],
    aiSkill: 0.78
  },
  {
    id: 'quan-net',
    title: 'Quán Net Huyền Thoại',
    subtitle: 'Audition Club House • Sàn Disco 2006',
    icon: '🪩',
    iconBg: 'linear-gradient(180deg, #7dd3fc, #0284c7)',
    bpm: 126,
    stars: '★★★☆☆',
    diffLabel: 'Sôi Động',
    bpmClass: 'fast',
    stageTheme: 'disco',
    stageName: 'Sàn Disco Quán Net',
    totalMeasures: 25, // ~48s
    startLevel: 2,
    maxLevel: 8,
    finishMeasures: [12, 24],
    aiSkill: 0.83
  },
  {
    id: 'dep-tong',
    title: 'Dép Tông Lào Disco',
    subtitle: 'Eurobeat Xóm Trọ • Quẩy Tung Nóc!',
    icon: '🩴',
    iconBg: 'linear-gradient(180deg, #fef08a, #eab308)',
    bpm: 136,
    stars: '★★★★☆',
    diffLabel: 'Khó',
    bpmClass: 'fast',
    stageTheme: 'disco',
    stageName: 'Sàn Disco Đèn Laser',
    totalMeasures: 27, // ~48s
    startLevel: 2,
    maxLevel: 8,
    finishMeasures: [13, 26],
    aiSkill: 0.87
  },
  {
    id: 'cot-dien',
    title: 'Cột Điện Cao Thế 220V',
    subtitle: 'Trance Rave Điện Giật • Tê Tái Nhịp Tim',
    icon: '⚡',
    iconBg: 'linear-gradient(180deg, #38e8ff, #2563eb)',
    bpm: 146,
    stars: '★★★★★',
    diffLabel: 'Siêu Gắt',
    bpmClass: 'insane',
    stageTheme: 'electric',
    stageName: 'Trạm Biến Áp 220V',
    totalMeasures: 29, // ~48s
    startLevel: 3,
    maxLevel: 9,
    finishMeasures: [14, 28],
    aiSkill: 0.90
  },
  {
    id: 'bao-san',
    title: 'Bão Sàn Xóm Trọ (BOSS)',
    subtitle: 'Happy Hardcore 158 BPM • Huyền Thoại Phá Phím!',
    icon: '🔥',
    iconBg: 'linear-gradient(180deg, #ff5e78, #dc2626)',
    bpm: 158,
    stars: '🔥🔥🔥',
    diffLabel: 'Huyền Thoại',
    bpmClass: 'insane',
    stageTheme: 'arena',
    stageName: 'Đại Nhạc Hội Hoàng Kim',
    totalMeasures: 31, // ~47s
    startLevel: 4,
    maxLevel: 9,
    finishMeasures: [10, 20, 30],
    aiSkill: 0.93
  }
];

// 4 Iconic Xóm Trọ Cartoon Dancers (with custom inline SVG avatars for lobby!)
const CHARACTERS = [
  {
    id: 'ty',
    name: 'Tý Tóc Dựng',
    shortName: 'Tý Tóc Dựng',
    role: 'Thủ Lĩnh Hip-Hop',
    skin: '#ffdbac',
    shirt: '#ff6b2b',
    shirtAccent: '#fde047',
    pants: '#2563eb',
    shoes: '#ef4444',
    hair: '#1e293b',
    glow: '#ff922b',
    accessory: 'headphones',
    avatarSVG: `
      <svg viewBox="0 0 64 64" class="char-avatar" xmlns="http://www.w3.org/2000/svg">
        <circle cx="32" cy="32" r="29" fill="#ffedd5" stroke="#1b2234" stroke-width="3"/>
        <path d="M14,30 C14,15 50,15 50,30" fill="none" stroke="#38bdf8" stroke-width="5" stroke-linecap="round"/>
        <rect x="10" y="27" width="8" height="14" rx="4" fill="#0ea5e9" stroke="#1b2234" stroke-width="2.4"/>
        <rect x="46" y="27" width="8" height="14" rx="4" fill="#0ea5e9" stroke="#1b2234" stroke-width="2.4"/>
        <rect x="20" y="46" width="24" height="14" rx="6" fill="#ff6b2b" stroke="#1b2234" stroke-width="2.6"/>
        <rect x="21" y="51" width="22" height="4" fill="#fde047"/>
        <circle cx="32" cy="33" r="15" fill="#ffdbac" stroke="#1b2234" stroke-width="2.8"/>
        <path d="M17,29 L15,17 L25,22 L32,11 L39,21 L49,17 L47,29 Q32,23 17,29 Z" fill="#1e293b" stroke="#1b2234" stroke-width="2.4"/>
        <circle cx="27" cy="33" r="3" fill="#1b2234"/><circle cx="38" cy="33" r="3" fill="#1b2234"/>
        <circle cx="26" cy="32" r="1" fill="#ffffff"/><circle cx="37" cy="32" r="1" fill="#ffffff"/>
        <path d="M27,40 Q32,45 38,40" fill="none" stroke="#1b2234" stroke-width="2.4" stroke-linecap="round"/>
      </svg>`
  },
  {
    id: 'na',
    name: 'Bé Na Hip-Hop',
    shortName: 'Bé Na Pop',
    role: 'Nữ Hoàng Sàn Disco',
    skin: '#ffe0c4',
    shirt: '#ec4899',
    shirtAccent: '#fef08a',
    pants: '#7c3aed',
    shoes: '#f472b6',
    hair: '#2e1065',
    glow: '#f472b6',
    accessory: 'buns',
    avatarSVG: `
      <svg viewBox="0 0 64 64" class="char-avatar" xmlns="http://www.w3.org/2000/svg">
        <circle cx="32" cy="32" r="29" fill="#fce7f3" stroke="#1b2234" stroke-width="3"/>
        <circle cx="15" cy="19" r="8.5" fill="#2e1065" stroke="#1b2234" stroke-width="2.6"/>
        <circle cx="49" cy="19" r="8.5" fill="#2e1065" stroke="#1b2234" stroke-width="2.6"/>
        <circle cx="19" cy="23" r="3.2" fill="#facc15" stroke="#1b2234" stroke-width="1.8"/>
        <circle cx="45" cy="23" r="3.2" fill="#facc15" stroke="#1b2234" stroke-width="1.8"/>
        <rect x="20" y="46" width="24" height="14" rx="6" fill="#ec4899" stroke="#1b2234" stroke-width="2.6"/>
        <rect x="21" y="51" width="22" height="4" fill="#fef08a"/>
        <circle cx="32" cy="34" r="15" fill="#ffe0c4" stroke="#1b2234" stroke-width="2.8"/>
        <path d="M17,31 A15,15 0 0 1 47,31 Q38,24 32,27 Q26,24 17,31 Z" fill="#2e1065" stroke="#1b2234" stroke-width="2.4"/>
        <circle cx="26.5" cy="34" r="3" fill="#1b2234"/><circle cx="37.5" cy="34" r="3" fill="#1b2234"/>
        <circle cx="25.5" cy="33" r="1.1" fill="#ffffff"/><circle cx="36.5" cy="33" r="1.1" fill="#ffffff"/>
        <circle cx="22" cy="38" r="2.6" fill="#fb7185" opacity="0.65"/>
        <circle cx="42" cy="38" r="2.6" fill="#fb7185" opacity="0.65"/>
        <path d="M28,41 Q32,45 36,41" fill="none" stroke="#be185d" stroke-width="2.4" stroke-linecap="round"/>
      </svg>`
  },
  {
    id: 'ba',
    name: 'Anh Ba Quán Net',
    shortName: 'Anh Ba Net',
    role: 'Tóc Sư Tử 2006',
    skin: '#ffdbac',
    shirt: '#7c3aed',
    shirtAccent: '#38e8ff',
    pants: '#1e293b',
    shoes: '#38bdf8',
    hair: '#facc15',
    glow: '#38e8ff',
    accessory: 'shades',
    avatarSVG: `
      <svg viewBox="0 0 64 64" class="char-avatar" xmlns="http://www.w3.org/2000/svg">
        <circle cx="32" cy="32" r="29" fill="#e0f2fe" stroke="#1b2234" stroke-width="3"/>
        <rect x="20" y="46" width="24" height="14" rx="6" fill="#7c3aed" stroke="#1b2234" stroke-width="2.6"/>
        <rect x="21" y="51" width="22" height="4" fill="#38e8ff"/>
        <circle cx="32" cy="34" r="14.5" fill="#ffdbac" stroke="#1b2234" stroke-width="2.8"/>
        <path d="M14,32 L12,18 L22,22 L28,10 L35,20 L45,11 L47,23 L54,21 L47,33 Q32,24 14,32 Z" fill="#facc15" stroke="#1b2234" stroke-width="2.4" stroke-linejoin="round"/>
        <rect x="19" y="29" width="12" height="7" rx="2.5" fill="#0f172a" stroke="#38e8ff" stroke-width="1.8"/>
        <rect x="33" y="29" width="12" height="7" rx="2.5" fill="#0f172a" stroke="#38e8ff" stroke-width="1.8"/>
        <line x1="31" y1="32" x2="33" y2="32" stroke="#38e8ff" stroke-width="2"/>
        <path d="M27,42 Q33,45 38,40" fill="none" stroke="#1b2234" stroke-width="2.4" stroke-linecap="round"/>
      </svg>`
  },
  {
    id: 'ga',
    name: 'Gà Xóm Trọ DJ',
    shortName: 'Gà DJ',
    role: 'Thánh Dép Tông Lào',
    skin: '#fef08a',
    shirt: '#22c55e',
    shirtAccent: '#facc15',
    pants: '#1d4ed8',
    shoes: '#facc15',
    hair: '#ef4444',
    glow: '#fde047',
    accessory: 'rooster',
    avatarSVG: `
      <svg viewBox="0 0 64 64" class="char-avatar" xmlns="http://www.w3.org/2000/svg">
        <circle cx="32" cy="32" r="29" fill="#fef9c3" stroke="#1b2234" stroke-width="3"/>
        <rect x="20" y="46" width="24" height="14" rx="6" fill="#22c55e" stroke="#1b2234" stroke-width="2.6"/>
        <path d="M24,47 Q32,55 40,47" fill="none" stroke="#facc15" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M23,20 C21,10 30,9 31,17 C33,8 43,10 40,20 Z" fill="#ef4444" stroke="#1b2234" stroke-width="2.4"/>
        <circle cx="32" cy="34" r="15" fill="#fef08a" stroke="#1b2234" stroke-width="2.8"/>
        <rect x="18" y="27" width="13" height="8" rx="2.5" fill="#0f172a" stroke="#1b2234" stroke-width="2"/>
        <rect x="33" y="27" width="13" height="8" rx="2.5" fill="#0f172a" stroke="#1b2234" stroke-width="2"/>
        <rect x="21" y="29" width="5" height="2.6" fill="#38bdf8"/>
        <rect x="36" y="29" width="5" height="2.6" fill="#38bdf8"/>
        <polygon points="27,37 37,37 32,45" fill="#f97316" stroke="#1b2234" stroke-width="2.2" stroke-linejoin="round"/>
      </svg>`
  }
];

// Named dance choreography moves per difficulty tier
const DANCE_TIERS = {
  groove: ['grooveStep', 'discoPoint', 'shoulderPop', 'sideSlide'],
  hiphop: ['moonwalk', 'waveArms', 'crissCross', 'spin360'],
  pro:    ['freezeKick', 'shuffleFast', 'windmill', 'splitBounce'],
  finish: ['backflip', 'headspin', 'starLevitate'],
  miss:   ['slipFall', 'electricZap', 'dropSlipper']
};

// Score grade thresholds (based on accuracy + completion)
function computeGrade(accuracyPct, missCount, totalTurns) {
  if (totalTurns <= 0) return 'C';
  if (accuracyPct >= 97 && missCount === 0) return 'SSS';
  if (accuracyPct >= 93 && missCount <= 1) return 'SS';
  if (accuracyPct >= 86) return 'S';
  if (accuracyPct >= 76) return 'A';
  if (accuracyPct >= 62) return 'B';
  if (accuracyPct >= 45) return 'C';
  return 'D';
}
