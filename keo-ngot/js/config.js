'use strict';

/* =======================================================================
   CANDY PALETTES, 6 PROGRESSIVE STAGES & CONSTANTS
   ======================================================================= */
const GRID_SIZE = 8;
const BOARD_LOGICAL = 560; // 560x560 crisp logical board viewport
const BOARD_PAD = 24;
const CELL_SIZE = (BOARD_LOGICAL - BOARD_PAD * 2) / GRID_SIZE; // 64px per cell

const SAVE_KEY = 'keo_ngot_xom_tro_save_v1';

const MAX_PARTICLES = 160;
const MAX_BEAMS = 24;
const MAX_STARBURSTS = 12;

// 6 distinct vibrant glossy candy types (color + unique silhouette!)
const CANDIES = [
  { id: 0, name: 'Kẹo Dâu',    icon: '🍓', fill: '#ef4444', light: '#fca5a5', dark: '#991b1b', shape: 'berry' },
  { id: 1, name: 'Kẹo Cam',    icon: '🍊', fill: '#f97316', light: '#fdba74', dark: '#9a3412', shape: 'lozenge' },
  { id: 2, name: 'Kẹo Chanh',  icon: '🍋', fill: '#facc15', light: '#fef08a', dark: '#a16207', shape: 'drop' },
  { id: 3, name: 'Kẹo Bạc Hà', icon: '🍏', fill: '#22c55e', light: '#86efac', dark: '#166534', shape: 'square' },
  { id: 4, name: 'Kẹo Nho',    icon: '🍇', fill: '#a855f7', light: '#d8b4fe', dark: '#6b21a8', shape: 'diamond' },
  { id: 5, name: 'Kẹo Biển',   icon: '🫐', fill: '#0ea5e9', light: '#7dd3fc', dark: '#075985', shape: 'sphere' }
];

const COMBO_PRAISE = [
  '',
  '',
  'NGỌT LỊM!',
  'NGON XỈU!!',
  'QUÁ ĐỈNH!!',
  'SIÊU THẦN KẸO!!'
];

/*
 * Stage Goal types:
 *  - score: reach targetScore
 *  - jelly: clear all jelly cells on board (jelly[r][c] = 1 or 2 layers)
 *  - collect: collect specific candy counts (e.g. { 0: 20, 1: 20 })
 *  - mixed: clear all jelly AND reach score / collect
 * Layout cells:
 *  '.' = normal cell
 *  '1' = 1-layer jelly (Thạch Dừa)
 *  '2' = 2-layer thick jelly (Thạch Đôi)
 *  'X' = blocked wall / cut corner
 *  'I' = icing cracker blocker (Bánh Quy 1 HP — breaks when adjacent match explodes!)
 */
const STAGES = [
  {
    id: 1,
    name: 'Tiệm Kẹo Bà Tư',
    moves: 20,
    colors: 5,
    hammers: 2,
    goalType: 'score',
    targetScore: 2500,
    starScores: [2500, 4200, 6200],
    desc: 'Khởi động nhẹ nhàng với 5 loại kẹo! Ghép 4–5 viên để tạo Kẹo Sọc & Bom Cầu Vồng ghi điểm siêu tốc.',
    layout: [
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........'
    ]
  },
  {
    id: 2,
    name: 'Phá Thạch Dừa Mát Lạnh',
    moves: 22,
    colors: 5,
    hammers: 2,
    goalType: 'jelly',
    targetScore: 2200,
    starScores: [3000, 5000, 7500],
    desc: 'Ghép kẹo ngay trên các ô Thạch Dừa xanh bóng ở giữa bàn để phá sạch 16 ô thạch!',
    layout: [
      '........',
      '........',
      '..1111..',
      '..1111..',
      '..1111..',
      '..1111..',
      '........',
      '........'
    ]
  },
  {
    id: 3,
    name: 'Thu Hoạch Dâu & Cam',
    moves: 24,
    colors: 6,
    hammers: 2,
    goalType: 'collect',
    collectTargets: { 0: 18, 1: 18 },
    targetScore: 3000,
    starScores: [4000, 6800, 9500],
    desc: 'Đủ 6 màu kẹo rực rỡ! Gom đủ 18 Kẹo Dâu 🍓 và 18 Kẹo Cam 🍊 — dùng Bom Cầu Vồng gom cực đã!',
    layout: [
      'X......X',
      '........',
      '........',
      '...II...',
      '...II...',
      '........',
      '........',
      'X......X'
    ]
  },
  {
    id: 4,
    name: 'Pháo Đài Bánh Quy Thạch Đôi',
    moves: 26,
    colors: 6,
    hammers: 2,
    goalType: 'jelly',
    targetScore: 3500,
    starScores: [5000, 8200, 11500],
    desc: 'Bánh Quy giòn cản đường (nổ kẹo kế bên để phá) và ô Thạch Đôi tím cần nổ 2 lần mới sạch!',
    layout: [
      '........',
      '.11II11.',
      '.122221.',
      '.I2222I.',
      '.I2222I.',
      '.122221.',
      '.11II11.',
      '........'
    ]
  },
  {
    id: 5,
    name: 'Vòng Xoáy Cầu Vồng',
    moves: 26,
    colors: 6,
    hammers: 2,
    goalType: 'jelly',
    targetScore: 4500,
    starScores: [6500, 10000, 14000],
    desc: 'Bàn cờ kim cương cắt góc đầy thử thách! Hãy ghép Sọc + Bom để quét sạch 24 ô thạch cực gọn.',
    layout: [
      'XX....XX',
      'X..11..X',
      '..1221..',
      '.12II21.',
      '.12II21.',
      '..1221..',
      'X..11..X',
      'XX....XX'
    ]
  },
  {
    id: 6,
    name: 'Đại Tiệc Vua Kẹo 2000',
    moves: 30,
    colors: 6,
    hammers: 3,
    goalType: 'mixed',
    collectTargets: { 4: 24 },
    targetScore: 7000,
    starScores: [8500, 13000, 18500],
    desc: 'Màn cuối đỉnh cao! Phá sạch toàn bộ 28 ô Thạch 2 lớp VÀ gom đủ 24 Kẹo Nho 🍇 để đăng quang Vua Kẹo!',
    layout: [
      'X.1111.X',
      '.122221.',
      '12I22I21',
      '12222221',
      '12222221',
      '12I22I21',
      '.122221.',
      'X.1111.X'
    ]
  }
];
