'use strict';

/* =======================================================================
   VUA NHẢY XÓM TRỌ — PHYSICS CONSTANTS & 5 LIVING STORY STAGES
   Coordinate system: Ground top is y = 0; climbing UP goes negative y.
   Platform physics types: 'normal', 'ice', 'slopeL', 'slopeR', 'goal'
   Platform visual props:
     awning, ac_unit, balcony, clothes, tank, pole_beam, billboard,
     transformer, scaffold, antenna, soap_ice, tin_slope, ice_fridge,
     neon_sign, crane_beam, glass_ice, pagoda_roof, stone_lantern,
     crystal_ice, floating_rock, cloud_plat, golden_pillar, ground, goal
   ======================================================================= */
const WORLD_W = 640;
const VIEW_H = 480;
const WALL_L = 22;
const WALL_R = WORLD_W - 22; // 618

// Player hitbox
const PW = 24;
const PH = 36;

// Jump King tuned physics
const GRAVITY = 1550;
const MAX_FALL_VY = 980;
const WALK_SPEED = 148;
const ICE_ACCEL = 420;
const ICE_DRAG = 135;

const MIN_CHARGE_TIME = 0.05;
const MAX_CHARGE_TIME = 0.68;
const MIN_JUMP_VY = 250;
const MAX_JUMP_VY = 820;   // Max vertical height = 216.9 px
const MIN_JUMP_VX = 135;
const MAX_JUMP_VX = 350;   // Max horizontal span = 370 px

const WALL_BOUNCE_FACTOR = 0.56;
const CEIL_BOUNCE_FACTOR = 0.24;

// Fall thresholds (vertical px dropped from apex / ledge)
const HEAVY_FALL_DIST = 145;
const SPLAT_FALL_DIST = 280;
const PANIC_FALL_DIST = 160;
const TUMBLE_FALL_DIST = 335;

const SAVE_KEY = 'vua_nhay_xom_tro_save_v2';

const MAX_PARTICLES = 160;
const MAX_STARBURSTS = 12;

const SPLAT_WORDS = ['OẶC!!', 'SẤP MẶT!!', 'ĐAU QUÁ!!', 'BẸP DÍ!!', 'TỤT TẦNG!!'];
const BONK_WORDS = ['CỐP!', 'BỐP!', 'CHÁT!'];
const CEIL_WORDS = ['U ĐẦU!', 'ÁI!!', 'CỘC!'];
const SPLAT_QUIPS = [
  'Hụt có 1 ly!!',
  'Trời ơi đất hỡi...',
  'Ê ẩm cái mông!',
  'Thôi leo lại vậy...',
  'Quên giữ nhẹ tay!',
  'Sao đất cứng thế?!'
];

const STAGES = [
  {
    id: 1,
    name: 'Xóm Trọ Bình Minh',
    shortName: 'Xóm Trọ',
    diffLabel: '★☆☆☆☆ • Khởi Động',
    meters: 35,
    heightPx: 1320,
    goalLabel: 'MÁI TÔN BÌNH MINH',
    goalIcon: '🐈',
    groundScene: 'taphoa',
    desc: 'Leo từ sân Tạp Hóa Bà Tư qua mái hiên kẻ sọc, cục nóng điều hòa, ban công hoa giấy & bồn nước inox lên gặp Mèo Cam trên mái tôn!',
    theme: 'morning',
    starTargets: { jumps3: 18, splats3: 0, jumps2: 32, splats2: 2 },
    windZones: [],
    collectibles: [
      { x: 180, y: -275 },
      { x: 535, y: -525 },
      { x: 325, y: -895 }
    ],
    platforms: [
      { x: WALL_L, y: 0, w: WALL_R - WALL_L, h: 54, type: 'normal', prop: 'ground' },
      { x: 365, y: -115, w: 175, h: 24, type: 'normal', prop: 'awning', tint: '#ef4444' },
      { x: 95,  y: -235, w: 170, h: 24, type: 'normal', prop: 'balcony', hasCat: true },
      { x: 350, y: -360, w: 155, h: 24, type: 'normal', prop: 'ac_unit', label: 'COOL 2000' },
      { x: 472, y: -485, w: 128, h: 24, type: 'normal', prop: 'awning', tint: '#0ea5e9' },
      { x: 205, y: -605, w: 160, h: 24, type: 'normal', prop: 'clothes' },
      { x: 36,  y: -730, w: 138, h: 24, type: 'normal', prop: 'balcony' },
      { x: 255, y: -855, w: 145, h: 24, type: 'normal', prop: 'tank', label: 'INOX 2000' },
      { x: 458, y: -980, w: 135, h: 24, type: 'normal', prop: 'ac_unit', label: 'MÁT LẠNH' },
      { x: 135, y: -1105, w: 145, h: 24, type: 'normal', prop: 'awning', tint: '#22c55e' },
      // Safety catches
      { x: 28,  y: -415, w: 72,  h: 22, type: 'normal', prop: 'ac_unit', label: 'MINI' },
      { x: 492, y: -760, w: 96,  h: 22, type: 'normal', prop: 'clothes' },
      // Summit Goal
      { x: 245, y: -1240, w: 150, h: 28, type: 'goal', prop: 'goal_cat' }
    ]
  },
  {
    id: 2,
    name: 'Phố Cột Điện Hoàng Hôn',
    shortName: 'Cột Điện',
    diffLabel: '★★☆☆☆ • Trung Bình',
    meters: 55,
    heightPx: 1940,
    goalLabel: 'CÚP DÉP TÔNG VÀNG',
    goalIcon: '⚡',
    groundScene: 'banhmi',
    desc: 'Vượt rừng biển quảng cáo quán Net, trà đá, xà ngang cột điện, giàn giáo công trình & ăng-ten tivi giữa chiều hoàng hôn!',
    theme: 'sunset',
    starTargets: { jumps3: 28, splats3: 1, jumps2: 48, splats2: 4 },
    windZones: [],
    collectibles: [
      { x: 545, y: -460 },
      { x: 270, y: -875 },
      { x: 495, y: -1595 }
    ],
    platforms: [
      { x: WALL_L, y: 0, w: WALL_R - WALL_L, h: 54, type: 'normal', prop: 'ground' },
      { x: 100, y: -135, w: 132, h: 24, type: 'normal', prop: 'billboard', label: 'TRÀ ĐÁ 2K', tint: '#0ea5e9' },
      { x: 365, y: -275, w: 126, h: 24, type: 'normal', prop: 'pole_beam' },
      { x: 490, y: -420, w: 108, h: 24, type: 'normal', prop: 'scaffold' },
      { x: 225, y: -545, w: 124, h: 24, type: 'normal', prop: 'billboard', label: 'NET 3K/H', tint: '#ec4899' },
      { x: 270, y: -725, w: 130, h: 24, type: 'normal', prop: 'pole_beam', isOverhang: true },
      { x: 40,  y: -675, w: 112, h: 24, type: 'normal', prop: 'transformer' },
      { x: 215, y: -835, w: 116, h: 24, type: 'normal', prop: 'antenna' },
      { x: 425, y: -975, w: 114, h: 24, type: 'normal', prop: 'billboard', label: 'PHỞ BÒ', tint: '#f97316' },
      { x: 564, y: -1210, w: 54, h: 170, type: 'normal', prop: 'pole_pillar' },
      { x: 245, y: -1120, w: 110, h: 24, type: 'normal', prop: 'scaffold' },
      { x: 46,  y: -1265, w: 104, h: 24, type: 'normal', prop: 'pole_beam' },
      { x: 240, y: -1410, w: 108, h: 24, type: 'normal', prop: 'billboard', label: 'SỬA XE 24H', tint: '#22c55e' },
      { x: 445, y: -1555, w: 106, h: 24, type: 'normal', prop: 'transformer' },
      { x: 410, y: -1755, w: 96,  h: 22, type: 'normal', prop: 'pole_beam', isOverhang: true },
      { x: 255, y: -1695, w: 102, h: 24, type: 'normal', prop: 'antenna' },
      { x: 75,  y: -1785, w: 100, h: 24, type: 'normal', prop: 'scaffold' },
      { x: 245, y: -1870, w: 148, h: 28, type: 'goal', prop: 'goal_sandal' }
    ]
  },
  {
    id: 3,
    name: 'Mái Tôn Trơn & Sân Xà Phòng',
    shortName: 'Băng & Dốc',
    diffLabel: '★★★☆☆ • Khó',
    meters: 80,
    heightPx: 2540,
    goalLabel: 'NỒI LẨU SÂN THƯỢNG',
    goalIcon: '🍲',
    groundScene: 'carwash',
    desc: 'Mưa bong bóng xà phòng! Trượt đà trên Tấm Kính Bọt Xà Phòng, né Mái Tôn Đỏ nghiêng ướt & leo tới Nồi Lẩu Nghi Ngút Khói!',
    theme: 'rain',
    starTargets: { jumps3: 38, splats3: 2, jumps2: 65, splats2: 6 },
    windZones: [],
    collectibles: [
      { x: 180, y: -315 },
      { x: 482, y: -1040 },
      { x: 315, y: -1780 },
      { x: 480, y: -2375 }
    ],
    platforms: [
      { x: WALL_L, y: 0, w: WALL_R - WALL_L, h: 54, type: 'normal', prop: 'ground' },
      { x: 350, y: -135, w: 175, h: 24, type: 'ice', prop: 'soap_ice' },
      { x: 105, y: -275, w: 155, h: 24, type: 'ice', prop: 'soap_ice' },
      { x: 365, y: -420, w: 140, h: 24, type: 'normal', prop: 'tank', label: 'NƯỚC MƯA' },
      { x: 185, y: -560, w: 118, h: 24, type: 'normal', prop: 'balcony' },
      { x: 120, y: -560, w: 65,  h: 44, type: 'slopeL', prop: 'tin_slope' },
      { x: 34,  y: -705, w: 112, h: 24, type: 'ice', prop: 'ice_fridge' },
      { x: 235, y: -855, w: 122, h: 24, type: 'ice', prop: 'soap_ice' },
      { x: 430, y: -1000, w: 108, h: 24, type: 'normal', prop: 'ac_unit', label: 'LẠNH RUN' },
      { x: 538, y: -1000, w: 62,  h: 44, type: 'slopeR', prop: 'tin_slope' },
      { x: 245, y: -1150, w: 112, h: 24, type: 'ice', prop: 'soap_ice' },
      { x: 55,  y: -1300, w: 108, h: 24, type: 'normal', prop: 'clothes' },
      { x: 185, y: -1515, w: 92,  h: 22, type: 'normal', prop: 'pole_beam', isOverhang: true },
      { x: 245, y: -1445, w: 112, h: 24, type: 'ice', prop: 'ice_fridge' },
      { x: 455, y: -1590, w: 108, h: 24, type: 'ice', prop: 'soap_ice' },
      { x: 265, y: -1740, w: 102, h: 24, type: 'normal', prop: 'awning', tint: '#3b82f6' },
      { x: 205, y: -1740, w: 60,  h: 42, type: 'slopeL', prop: 'tin_slope' },
      { x: 367, y: -1740, w: 60,  h: 42, type: 'slopeR', prop: 'tin_slope' },
      { x: 60,  y: -1890, w: 106, h: 24, type: 'ice', prop: 'soap_ice' },
      { x: 255, y: -2040, w: 104, h: 24, type: 'ice', prop: 'ice_fridge' },
      { x: 460, y: -2185, w: 102, h: 24, type: 'normal', prop: 'tank', label: 'SÂN THƯỢNG' },
      { x: 430, y: -2335, w: 104, h: 24, type: 'ice', prop: 'soap_ice' },
      { x: 220, y: -2465, w: 156, h: 28, type: 'goal', prop: 'goal_hotpot' }
    ]
  },
  {
    id: 4,
    name: 'Tháp Neon Đêm Bão Gió Lào',
    shortName: 'Đêm Bão',
    diffLabel: '★★★★☆ • Rất Khó',
    meters: 110,
    heightPx: 3140,
    goalLabel: 'TRẠM WI-FI 5G ĐỈNH THÁP',
    goalIcon: '📡',
    groundScene: 'nightcafe',
    desc: 'Phố đêm rực sáng bảng hiệu Karaoke, Cần Cẩu Tháp & Ống Đo Gió phấp phới giữa bão đêm! Căn đúng nhịp gió để chạm trạm Wi-Fi 5G!',
    theme: 'storm',
    starTargets: { jumps3: 52, splats3: 3, jumps2: 85, splats2: 8 },
    windZones: [
      { yTop: -2150, yBottom: -920,  maxForce: 235, period: 6.4, phase: 0 },
      { yTop: -3140, yBottom: -2150, maxForce: 310, period: 5.4, phase: 1.8 }
    ],
    collectibles: [
      { x: 540, y: -485 },
      { x: 505, y: -1085 },
      { x: 105, y: -1985 },
      { x: 305, y: -2735 }
    ],
    platforms: [
      { x: WALL_L, y: 0, w: WALL_R - WALL_L, h: 54, type: 'normal', prop: 'ground' },
      { x: 115, y: -145, w: 116, h: 24, type: 'normal', prop: 'neon_sign', label: 'CÀ PHÊ ĐÊM', tint: '#f43f5e' },
      { x: 360, y: -295, w: 110, h: 24, type: 'normal', prop: 'crane_beam' },
      { x: 495, y: -445, w: 96,  h: 24, type: 'ice', prop: 'glass_ice' },
      { x: 255, y: -595, w: 102, h: 24, type: 'normal', prop: 'neon_sign', label: 'KARAOKE 99', tint: '#ec4899' },
      { x: 65,  y: -745, w: 96,  h: 24, type: 'normal', prop: 'scaffold' },
      { x: 260, y: -895, w: 108, h: 24, type: 'normal', prop: 'crane_beam', hasWindsock: true },
      { x: 455, y: -1045, w: 102, h: 24, type: 'normal', prop: 'neon_sign', label: 'HỦ TIẾU GÕ', tint: '#fbbf24' },
      { x: 240, y: -1195, w: 98,  h: 24, type: 'ice', prop: 'glass_ice' },
      { x: 52,  y: -1345, w: 96,  h: 24, type: 'normal', prop: 'crane_beam', hasWindsock: true },
      { x: 148, y: -1345, w: 54,  h: 40, type: 'slopeR', prop: 'tin_slope' },
      { x: 265, y: -1495, w: 98,  h: 24, type: 'normal', prop: 'neon_sign', label: 'BI-A 24/7', tint: '#22d3ee' },
      { x: 472, y: -1645, w: 96,  h: 24, type: 'ice', prop: 'glass_ice' },
      { x: 265, y: -1795, w: 94,  h: 24, type: 'normal', prop: 'crane_beam' },
      { x: 225, y: -2030, w: 92,  h: 22, type: 'normal', prop: 'pole_beam', isOverhang: true },
      { x: 58,  y: -1945, w: 94,  h: 24, type: 'normal', prop: 'neon_sign', label: 'GAME 2000', tint: '#a855f7' },
      { x: 258, y: -2095, w: 104, h: 24, type: 'normal', prop: 'crane_beam', hasWindsock: true },
      { x: 468, y: -2245, w: 96,  h: 24, type: 'ice', prop: 'glass_ice' },
      { x: 265, y: -2395, w: 94,  h: 24, type: 'normal', prop: 'neon_sign', label: 'WI-FI 5G', tint: '#38bdf8' },
      { x: 208, y: -2395, w: 57,  h: 40, type: 'slopeL', prop: 'tin_slope' },
      { x: 56,  y: -2545, w: 94,  h: 24, type: 'ice', prop: 'glass_ice' },
      { x: 255, y: -2695, w: 94,  h: 24, type: 'normal', prop: 'crane_beam', hasWindsock: true },
      { x: 462, y: -2845, w: 94,  h: 24, type: 'normal', prop: 'antenna' },
      { x: 432, y: -2975, w: 94,  h: 24, type: 'ice', prop: 'glass_ice' },
      { x: 210, y: -3070, w: 150, h: 28, type: 'goal', prop: 'goal_wifi' }
    ]
  },
  {
    id: 5,
    name: 'Đỉnh Thiên Đàng Vua Nhảy',
    shortName: 'Thiên Đàng',
    diffLabel: '★★★★★ • Huyền Thoại',
    meters: 150,
    heightPx: 3840,
    goalLabel: 'NGAI VÀNG CỔNG TRỜI',
    goalIcon: '👑',
    groundScene: 'temple',
    desc: 'Hành trình huyền thoại 150m xuyên 3 tầng trời: Mái Chùa Lồng Đèn → Pha Lê Cực Quang → Đám Mây Vàng Thiên Đình lên Ngai Vàng!',
    theme: 'heaven',
    starTargets: { jumps3: 68, splats3: 4, jumps2: 110, splats2: 10 },
    windZones: [
      { yTop: -2500, yBottom: -1250, maxForce: 260, period: 5.8, phase: 0.7 },
      { yTop: -3840, yBottom: -2500, maxForce: 345, period: 5.0, phase: 2.3 }
    ],
    collectibles: [
      { x: 548, y: -655 },
      { x: 515, y: -1270 },
      { x: 512, y: -1890 },
      { x: 318, y: -2975 },
      { x: 510, y: -3710 }
    ],
    platforms: [
      { x: WALL_L, y: 0, w: WALL_R - WALL_L, h: 54, type: 'normal', prop: 'ground' },
      // Zone 1: Cổ Tự Đêm Sao & Lồng Đèn Đỏ (0 -> -1250)
      { x: 375, y: -150, w: 104, h: 24, type: 'normal', prop: 'pagoda_roof', hasLantern: true },
      { x: 150, y: -305, w: 96,  h: 24, type: 'normal', prop: 'stone_lantern' },
      { x: 390, y: -460, w: 92,  h: 24, type: 'ice', prop: 'crystal_ice' },
      { x: 505, y: -615, w: 88,  h: 24, type: 'normal', prop: 'pagoda_roof', hasLantern: true },
      { x: 285, y: -765, w: 92,  h: 24, type: 'normal', prop: 'stone_lantern' },
      { x: 228, y: -765, w: 57,  h: 40, type: 'slopeL', prop: 'tin_slope' },
      { x: 64,  y: -920, w: 90,  h: 24, type: 'ice', prop: 'crystal_ice' },
      { x: 270, y: -1075, w: 92, h: 24, type: 'normal', prop: 'pagoda_roof', hasLantern: true },
      { x: 472, y: -1230, w: 94, h: 24, type: 'normal', prop: 'floating_rock', hasWindsock: true },
      // Zone 2: Đền Băng Cực Quang (-1250 -> -2500)
      { x: 260, y: -1385, w: 92, h: 24, type: 'ice', prop: 'crystal_ice' },
      { x: 58,  y: -1540, w: 88, h: 24, type: 'ice', prop: 'crystal_ice' },
      { x: 35,  y: -1755, w: 95, h: 22, type: 'normal', prop: 'floating_rock', isOverhang: true },
      { x: 265, y: -1695, w: 90, h: 24, type: 'normal', prop: 'floating_rock' },
      { x: 470, y: -1850, w: 88, h: 24, type: 'ice', prop: 'crystal_ice' },
      { x: 268, y: -2005, w: 88, h: 24, type: 'normal', prop: 'floating_rock', hasWindsock: true },
      { x: 356, y: -2005, w: 58, h: 42, type: 'slopeR', prop: 'tin_slope' },
      { x: 62,  y: -2160, w: 88, h: 24, type: 'normal', prop: 'pagoda_roof', hasLantern: true },
      { x: 272, y: -2315, w: 90, h: 24, type: 'ice', prop: 'crystal_ice' },
      { x: 474, y: -2470, w: 92, h: 24, type: 'normal', prop: 'cloud_plat', hasWindsock: true },
      // Zone 3: Cung Điện Mây Vàng Thiên Đình (-2500 -> -3765)
      { x: 270, y: -2625, w: 88, h: 24, type: 'normal', prop: 'cloud_plat' },
      { x: 66,  y: -2780, w: 86, h: 24, type: 'ice', prop: 'crystal_ice' },
      { x: 274, y: -2935, w: 86, h: 24, type: 'normal', prop: 'golden_pillar' },
      { x: 218, y: -2935, w: 56, h: 40, type: 'slopeL', prop: 'tin_slope' },
      { x: 478, y: -3090, w: 86, h: 24, type: 'ice', prop: 'crystal_ice' },
      { x: 280, y: -3245, w: 86, h: 24, type: 'normal', prop: 'cloud_plat', hasWindsock: true },
      { x: 82,  y: -3400, w: 86, h: 24, type: 'normal', prop: 'golden_pillar' },
      { x: 284, y: -3555, w: 84, h: 24, type: 'ice', prop: 'crystal_ice' },
      { x: 468, y: -3670, w: 86, h: 24, type: 'normal', prop: 'cloud_plat' },
      { x: 240, y: -3765, w: 160, h: 30, type: 'goal', prop: 'goal_throne' }
    ]
  }
];
