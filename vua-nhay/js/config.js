'use strict';

/* =======================================================================
   JUMP KING PHYSICS CONSTANTS & 5 VERIFIED STAGES
   Coordinate system: Ground top is y = 0; climbing UP goes negative y.
   Platform types: 'normal', 'ice', 'slopeL', 'slopeR', 'goal'
   ======================================================================= */
const WORLD_W = 640;
const VIEW_H = 480;
const WALL_L = 18;
const WALL_R = WORLD_W - 18; // 622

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
const MAX_JUMP_VY = 820;   // Max vertical height = 820^2 / (2*1550) = 216.9 px
const MIN_JUMP_VX = 135;
const MAX_JUMP_VX = 350;   // Max horizontal span = 370 px (flat), ~275 px (+160px)

const WALL_BOUNCE_FACTOR = 0.56;
const CEIL_BOUNCE_FACTOR = 0.24;

// Fall thresholds (vertical px dropped from apex / ledge)
const HEAVY_FALL_DIST = 150;
const SPLAT_FALL_DIST = 285;
const PANIC_FALL_DIST = 165;
const TUMBLE_FALL_DIST = 340;

const SAVE_KEY = 'vua_nhay_xom_tro_save_v1';

const MAX_PARTICLES = 150;
const MAX_STARBURSTS = 12;

const SPLAT_WORDS = ['OẶC!!', 'SẤP MẶT!!', 'ĐAU QUÁ!!', 'BẸP DÍ!!', 'TỤT TẦNG!!'];
const BONK_WORDS = ['CỐP!', 'BỐP!', 'CHÁT!'];
const CEIL_WORDS = ['U ĐẦU!', 'ÁI!!', 'CỘC!'];

const STAGES = [
  {
    id: 1,
    name: 'Xóm Trọ Bình Minh',
    shortName: 'Xóm Trọ',
    diffLabel: '★☆☆☆☆ • Khởi Động',
    meters: 35,
    heightPx: 1320,
    goalLabel: 'MÁI TÔN BÌNH MINH',
    goalIcon: '🚩',
    desc: 'Sáng sớm yên bình! Bệ gạch rộng rãi dễ làm quen nhịp gồng lực ngắn — vừa — hết cỡ.',
    theme: 'morning',
    starTargets: { jumps3: 18, splats3: 0, jumps2: 32, splats2: 2 },
    windZones: [],
    platforms: [
      { x: WALL_L, y: 0, w: WALL_R - WALL_L, h: 52, type: 'normal', style: 'ground' },
      { x: 365, y: -115, w: 175, h: 24, type: 'normal' },
      { x: 95,  y: -235, w: 170, h: 24, type: 'normal' },
      { x: 350, y: -360, w: 155, h: 24, type: 'normal' },
      { x: 475, y: -485, w: 128, h: 24, type: 'normal' },
      { x: 205, y: -605, w: 160, h: 24, type: 'normal' },
      { x: 34,  y: -730, w: 138, h: 24, type: 'normal' },
      { x: 255, y: -855, w: 145, h: 24, type: 'normal' },
      { x: 460, y: -980, w: 135, h: 24, type: 'normal' },
      { x: 135, y: -1105, w: 145, h: 24, type: 'normal' },
      { x: 26,  y: -415, w: 72,  h: 20, type: 'normal' },
      { x: 495, y: -760, w: 96,  h: 20, type: 'normal' },
      { x: 245, y: -1240, w: 150, h: 28, type: 'goal' }
    ]
  },
  {
    id: 2,
    name: 'Rừng Cột Điện Hoàng Hôn',
    shortName: 'Cột Điện',
    diffLabel: '★★☆☆☆ • Trung Bình',
    meters: 55,
    heightPx: 1940,
    goalLabel: 'TRẠM BIẾN ÁP VÀNG',
    goalIcon: '⚡',
    desc: 'Chiều tà xóm trọ! Bệ hẹp hơn, xuất hiện dầm trần chống nhảy quá đà & góc tường bật ngược!',
    theme: 'sunset',
    starTargets: { jumps3: 28, splats3: 1, jumps2: 48, splats2: 4 },
    windZones: [],
    platforms: [
      { x: WALL_L, y: 0, w: WALL_R - WALL_L, h: 52, type: 'normal', style: 'ground' },
      { x: 100, y: -135, w: 130, h: 24, type: 'normal' },
      { x: 365, y: -275, w: 125, h: 24, type: 'normal' },
      { x: 492, y: -420, w: 108, h: 24, type: 'normal' },
      { x: 225, y: -545, w: 122, h: 24, type: 'normal' },
      { x: 270, y: -725, w: 130, h: 24, type: 'normal', style: 'beam' },
      { x: 40,  y: -675, w: 112, h: 24, type: 'normal' },
      { x: 215, y: -835, w: 115, h: 24, type: 'normal' },
      { x: 425, y: -975, w: 112, h: 24, type: 'normal' },
      { x: 568, y: -1210, w: 54, h: 170, type: 'normal', style: 'pillar' },
      { x: 245, y: -1120, w: 108, h: 24, type: 'normal' },
      { x: 46,  y: -1265, w: 102, h: 24, type: 'normal' },
      { x: 240, y: -1410, w: 106, h: 24, type: 'normal' },
      { x: 445, y: -1555, w: 104, h: 24, type: 'normal' },
      { x: 410, y: -1755, w: 96,  h: 22, type: 'normal', style: 'beam' },
      { x: 255, y: -1695, w: 100, h: 24, type: 'normal' },
      { x: 75,  y: -1785, w: 98,  h: 24, type: 'normal' },
      { x: 245, y: -1870, w: 148, h: 28, type: 'goal' }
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
    desc: 'Trời mưa xà phòng! Xuất hiện Bệ Băng Trơn (đáp trượt đà) và Mái Tôn Nghiêng trượt tuột xuống!',
    theme: 'rain',
    starTargets: { jumps3: 38, splats3: 2, jumps2: 65, splats2: 6 },
    windZones: [],
    platforms: [
      { x: WALL_L, y: 0, w: WALL_R - WALL_L, h: 52, type: 'normal', style: 'ground' },
      { x: 350, y: -135, w: 175, h: 24, type: 'ice' },
      { x: 105, y: -275, w: 155, h: 24, type: 'ice' },
      { x: 365, y: -420, w: 140, h: 24, type: 'normal' },
      { x: 185, y: -560, w: 118, h: 24, type: 'normal' },
      { x: 120, y: -560, w: 65,  h: 44, type: 'slopeL' },
      { x: 32,  y: -705, w: 112, h: 24, type: 'ice' },
      { x: 235, y: -855, w: 122, h: 24, type: 'ice' },
      { x: 430, y: -1000, w: 108, h: 24, type: 'normal' },
      { x: 538, y: -1000, w: 62,  h: 44, type: 'slopeR' },
      { x: 245, y: -1150, w: 112, h: 24, type: 'ice' },
      { x: 55,  y: -1300, w: 108, h: 24, type: 'normal' },
      { x: 185, y: -1515, w: 92,  h: 22, type: 'normal', style: 'beam' },
      { x: 245, y: -1445, w: 112, h: 24, type: 'ice' },
      { x: 455, y: -1590, w: 108, h: 24, type: 'ice' },
      { x: 265, y: -1740, w: 102, h: 24, type: 'normal' },
      { x: 205, y: -1740, w: 60,  h: 42, type: 'slopeL' },
      { x: 367, y: -1740, w: 60,  h: 42, type: 'slopeR' },
      { x: 60,  y: -1890, w: 106, h: 24, type: 'ice' },
      { x: 255, y: -2040, w: 104, h: 24, type: 'ice' },
      { x: 460, y: -2185, w: 102, h: 24, type: 'normal' },
      { x: 430, y: -2335, w: 104, h: 24, type: 'ice' },
      { x: 220, y: -2465, w: 156, h: 28, type: 'goal' }
    ]
  },
  {
    id: 4,
    name: 'Tháp Gió Lào Đêm Mưa Bão',
    shortName: 'Đêm Bão',
    diffLabel: '★★★★☆ • Rất Khó',
    meters: 110,
    heightPx: 3140,
    goalLabel: 'TRẠM WI-FI 5G ĐỈNH THÁP',
    goalIcon: '📡',
    desc: 'Bão đêm giật mạnh! Các tầng trên có Gió Lào đổi chiều liên tục thổi lệch quỹ đạo bay — căn nhịp gió chuẩn mới qua được!',
    theme: 'storm',
    starTargets: { jumps3: 52, splats3: 3, jumps2: 85, splats2: 8 },
    windZones: [
      { yTop: -2150, yBottom: -920,  maxForce: 235, period: 6.4, phase: 0 },
      { yTop: -3140, yBottom: -2150, maxForce: 310, period: 5.4, phase: 1.8 }
    ],
    platforms: [
      { x: WALL_L, y: 0, w: WALL_R - WALL_L, h: 52, type: 'normal', style: 'ground' },
      { x: 115, y: -145, w: 116, h: 24, type: 'normal' },
      { x: 360, y: -295, w: 110, h: 24, type: 'normal' },
      { x: 495, y: -445, w: 96,  h: 24, type: 'ice' },
      { x: 255, y: -595, w: 102, h: 24, type: 'normal' },
      { x: 65,  y: -745, w: 96,  h: 24, type: 'normal' },
      { x: 260, y: -895, w: 108, h: 24, type: 'normal' },
      { x: 455, y: -1045, w: 102, h: 24, type: 'normal' },
      { x: 240, y: -1195, w: 98,  h: 24, type: 'ice' },
      { x: 52,  y: -1345, w: 96,  h: 24, type: 'normal' },
      { x: 148, y: -1345, w: 54,  h: 40, type: 'slopeR' },
      { x: 265, y: -1495, w: 98,  h: 24, type: 'normal' },
      { x: 472, y: -1645, w: 96,  h: 24, type: 'ice' },
      { x: 265, y: -1795, w: 94,  h: 24, type: 'normal' },
      { x: 225, y: -2030, w: 92,  h: 22, type: 'normal', style: 'beam' },
      { x: 58,  y: -1945, w: 94,  h: 24, type: 'normal' },
      { x: 258, y: -2095, w: 104, h: 24, type: 'normal' },
      { x: 468, y: -2245, w: 96,  h: 24, type: 'ice' },
      { x: 265, y: -2395, w: 94,  h: 24, type: 'normal' },
      { x: 208, y: -2395, w: 57,  h: 40, type: 'slopeL' },
      { x: 56,  y: -2545, w: 94,  h: 24, type: 'ice' },
      { x: 255, y: -2695, w: 94,  h: 24, type: 'normal' },
      { x: 462, y: -2845, w: 94,  h: 24, type: 'normal' },
      { x: 432, y: -2975, w: 94,  h: 24, type: 'ice' },
      { x: 210, y: -3070, w: 150, h: 28, type: 'goal' }
    ]
  },
  {
    id: 5,
    name: 'Đỉnh Thiên Đàng Vua Nhảy',
    shortName: 'Thiên Đàng',
    diffLabel: '★★★★★ • Huyền Thoại',
    meters: 150,
    heightPx: 3840,
    goalLabel: 'NGAI VÀNG VUA NHẢY',
    goalIcon: '👑',
    desc: 'Thử thách tối thượng 150m! Xuyên từ phế tích đêm sao qua cực quang băng giá lên tầng mây gió bão. Hụt 1 bước là bay mấy tầng!',
    theme: 'heaven',
    starTargets: { jumps3: 68, splats3: 4, jumps2: 110, splats2: 10 },
    windZones: [
      { yTop: -2500, yBottom: -1250, maxForce: 260, period: 5.8, phase: 0.7 },
      { yTop: -3840, yBottom: -2500, maxForce: 345, period: 5.0, phase: 2.3 }
    ],
    platforms: [
      { x: WALL_L, y: 0, w: WALL_R - WALL_L, h: 52, type: 'normal', style: 'ground' },
      { x: 375, y: -150, w: 104, h: 24, type: 'normal' },
      { x: 150, y: -305, w: 96,  h: 24, type: 'normal' },
      { x: 390, y: -460, w: 92,  h: 24, type: 'ice' },
      { x: 505, y: -615, w: 88,  h: 24, type: 'normal' },
      { x: 285, y: -765, w: 92,  h: 24, type: 'normal' },
      { x: 228, y: -765, w: 57,  h: 40, type: 'slopeL' },
      { x: 64,  y: -920, w: 90,  h: 24, type: 'ice' },
      { x: 270, y: -1075, w: 92, h: 24, type: 'normal' },
      { x: 472, y: -1230, w: 94, h: 24, type: 'normal' },
      { x: 260, y: -1385, w: 92, h: 24, type: 'ice' },
      { x: 58,  y: -1540, w: 88, h: 24, type: 'ice' },
      { x: 35,  y: -1755, w: 95, h: 22, type: 'normal', style: 'beam' },
      { x: 265, y: -1695, w: 90, h: 24, type: 'normal' },
      { x: 470, y: -1850, w: 88, h: 24, type: 'ice' },
      { x: 268, y: -2005, w: 88, h: 24, type: 'normal' },
      { x: 356, y: -2005, w: 58, h: 42, type: 'slopeR' },
      { x: 62,  y: -2160, w: 88, h: 24, type: 'normal' },
      { x: 272, y: -2315, w: 90, h: 24, type: 'ice' },
      { x: 474, y: -2470, w: 92, h: 24, type: 'normal' },
      { x: 270, y: -2625, w: 88, h: 24, type: 'normal' },
      { x: 66,  y: -2780, w: 86, h: 24, type: 'ice' },
      { x: 274, y: -2935, w: 86, h: 24, type: 'normal' },
      { x: 218, y: -2935, w: 56, h: 40, type: 'slopeL' },
      { x: 478, y: -3090, w: 86, h: 24, type: 'ice' },
      { x: 280, y: -3245, w: 86, h: 24, type: 'normal' },
      { x: 82,  y: -3400, w: 86, h: 24, type: 'normal' },
      { x: 284, y: -3555, w: 84, h: 24, type: 'ice' },
      { x: 468, y: -3670, w: 86, h: 24, type: 'normal' },
      { x: 240, y: -3765, w: 160, h: 30, type: 'goal' }
    ]
  }
];
