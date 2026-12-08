'use strict';

/* -------------------------------------------------------------------
   2. CẤU HÌNH 5 MỨC ĐỘ KHÓ & HẰNG SỐ GAMEPLAY
   ------------------------------------------------------------------- */
const NUM_LANES = 4;
const STORAGE_PREFIX = 'dapChuot2000_v2_high_';

// Tọa độ chuẩn hóa theo chiều cao Canvas (0.0 -> 1.0)
const HOLE_Y = 0.088;
const HIT_CENTER_Y = 0.825;
const MOUSE_ESCAPE_LINE_Y = 0.90;  // Vạch thoát ở mode Dùng Chuột
const KEY_ESCAPE_Y = 1.02;         // Thoát ở mode Bàn phím

const LANE_COLORS = ['#ff4d4d', '#ffae00', '#2ecc71', '#26a9ff'];
const KEY_LABELS = ['D', 'F', 'J', 'K'];
const COMIC_HITS = ['BỐP!', 'CHÁT!', 'ĐỈNH!', 'CHUẨN!', 'BỤP!'];

// 5 mức độ khó khác biệt rõ rệt và cân bằng cho cả 2 chế độ
const DIFFICULTIES = {
  easiest: {
    id: 'easiest',
    name: 'Dễ nhất',
    emoji: '🌱',
    badgeBg: 'linear-gradient(180deg,#5be85b,#1fa325)',
    hearts: 5,
    scoreMult: 1.0,
    baseSpeed: 0.27,          // Chạy chậm rãi dễ nhìn
    maxSpeedMult: 1.45,
    rampPerSec: 0.0045,
    baseInterval: 1.15,       // Khoảng cách thưa
    minInterval: 0.62,
    doubleChance: 0.0,        // Luôn chạy từng con một
    patternChance: 0.0,
    ninjaChance: 0.0,         // Chỉ chuột xám & chuột vàng
    bombChance: 0.0,          // Không có bom (cực hiếm 3% khi điểm > 350)
    lateBombThreshold: 350,
    lateBombChance: 0.03,
    goldChance: 0.12,
    hitWindowHalf: 0.165,     // Vùng đập cực rộng
    mouseHitboxMult: 1.48,    // Click chuột cực dễ trúng
    missStun: 0.0,            // Không bị khựng khi đập hụt
    desc: 'Chậm rãi thư giãn, chỉ Chuột Xám & Vàng, vùng đập siêu rộng!'
  },
  easy: {
    id: 'easy',
    name: 'Dễ',
    emoji: '🙂',
    badgeBg: 'linear-gradient(180deg,#40e0d0,#0c9490)',
    hearts: 5,
    scoreMult: 1.2,
    baseSpeed: 0.37,
    maxSpeedMult: 1.68,
    rampPerSec: 0.0065,
    baseInterval: 0.90,
    minInterval: 0.46,
    doubleChance: 0.06,       // Chủ yếu chạy từng con
    patternChance: 0.06,
    ninjaChance: 0.11,        // Thỉnh thoảng có Ninja
    bombChance: 0.06,         // Rất ít Bom
    lateBombThreshold: 0,
    lateBombChance: 0.06,
    goldChance: 0.10,
    hitWindowHalf: 0.15,
    mouseHitboxMult: 1.32,
    missStun: 0.06,           // Khựng hụt nhẹ 60ms
    desc: 'Tốc độ nhẹ nhàng, thỉnh thoảng xuất hiện Ninja & rất ít Bom.'
  },
  medium: {
    id: 'medium',
    name: 'Trung bình',
    emoji: '⚡',
    badgeBg: 'linear-gradient(180deg,#ffca28,#e68a00)',
    hearts: 4,
    scoreMult: 1.5,
    baseSpeed: 0.49,
    maxSpeedMult: 2.05,
    rampPerSec: 0.0095,
    baseInterval: 0.68,
    minInterval: 0.32,
    doubleChance: 0.18,       // Thỉnh thoảng 2 con so le / song song
    patternChance: 0.20,
    ninjaChance: 0.20,
    bombChance: 0.13,
    lateBombThreshold: 0,
    lateBombChance: 0.13,
    goldChance: 0.085,
    hitWindowHalf: 0.135,
    mouseHitboxMult: 1.16,
    missStun: 0.10,           // Khựng hụt 100ms
    desc: 'Nhịp độ arcade chuẩn, đủ 4 loại chuột, thỉnh thoảng chạy đôi.'
  },
  hard: {
    id: 'hard',
    name: 'Khó',
    emoji: '🔥',
    badgeBg: 'linear-gradient(180deg,#ff7b29,#d94300)',
    hearts: 3,
    scoreMult: 2.0,
    baseSpeed: 0.63,
    maxSpeedMult: 2.40,
    rampPerSec: 0.013,
    baseInterval: 0.52,
    minInterval: 0.22,
    doubleChance: 0.28,       // Hay ra song song, ziczac, nối đuôi
    patternChance: 0.35,
    ninjaChance: 0.27,
    bombChance: 0.17,
    lateBombThreshold: 0,
    lateBombChance: 0.17,
    goldChance: 0.075,
    hitWindowHalf: 0.122,
    mouseHitboxMult: 1.02,
    missStun: 0.14,           // Khựng hụt 140ms
    desc: 'Tốc độ nhanh, ra ziczac / song song liên tục kèm Bom gài bẫy!'
  },
  extreme: {
    id: 'extreme',
    name: 'Siêu khó',
    emoji: '💀',
    badgeBg: 'linear-gradient(180deg,#ff3b5c,#9e001f)',
    hearts: 3,
    scoreMult: 3.0,
    baseSpeed: 0.80,
    maxSpeedMult: 2.85,
    rampPerSec: 0.018,
    baseInterval: 0.39,
    minInterval: 0.155,
    doubleChance: 0.36,       // Dày đặc liên hoàn + bẫy bom sát
    patternChance: 0.48,
    ninjaChance: 0.34,
    bombChance: 0.22,
    lateBombThreshold: 0,
    lateBombChance: 0.22,
    goldChance: 0.065,
    hitWindowHalf: 0.106,     // Vùng đập siết chặt đòi hỏi chuẩn xác cao
    mouseHitboxMult: 0.90,    // Hitbox chuẩn xác sát thân chuột
    missStun: 0.17,           // Khựng hụt 170ms
    desc: 'Tốc độ điên cuồng, vùng đập siết chặt, bẫy bom sát nút — x3 điểm!'
  }
};

const sound = new RetroSound();
