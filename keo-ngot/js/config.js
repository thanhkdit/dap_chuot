'use strict';

/* =======================================================================
   CANDY PALETTES, 24 PROGRESSIVE STAGES & CONSTANTS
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
 *  - jelly: clear all jelly cells on board (jelly[r][c] = 1, 2 or 3 layers)
 *  - icing: break all icing cracker cells on board (icing[r][c] = 1, 2 or 3 HP)
 *  - collect: collect specific candy counts (e.g. { 0: 20, 1: 20 })
 *  - mixed: clear all jelly (if any), choco (if requireChoco), icing (if requireIcing) & collect targets
 * Layout cells:
 *  '.' = normal cell
 *  '1' = 1-layer jelly (Thạch Dừa xanh ngọc)
 *  '2' = 2-layer thick jelly (Thạch Đôi hồng tím)
 *  '3' = 3-layer golden jelly (Thạch Hoàng Kim vàng rực — nổ 3 lần!)
 *  'X' = blocked wall / cut corner
 *  'I' = icing cracker blocker (Bánh Quy Giòn 1 HP — vỡ khi nổ kế bên/tia/bom)
 *  'B' = double choco biscuit blocker (Bánh Quy Sô-cô-la 2 HP — cần nổ 2 lần!)
 *  'T' = triple ice-wafer fortress (Bánh Quy Băng 3 HP — cần nổ 3 lần!)
 *  'J' = 1-HP Bánh Quy hiding 1-layer Thạch underneath
 *  'D' = 2-HP Bánh Quy Sô-cô-la hiding 2-layer Thạch underneath
 *  'E' = 3-HP Bánh Quy Băng hiding 2-layer Thạch underneath
 *  'F' = 2-HP Bánh Quy Sô-cô-la hiding 3-layer Thạch Hoàng Kim underneath
 *  'L' = Lồng Đường (khóa viên kẹo bên trong — ghép cùng màu hoặc nổ tia/bom để mở!)
 *  'K' = Lồng Đường trên Thạch Dừa 1 lớp
 *  'Q' = Lồng Đường trên Thạch Đôi 2 lớp
 *  'W' = Lồng Đường trên Thạch Hoàng Kim 3 lớp
 *  'C' = Sô-cô-la Lan Rộng (tự lan sang 1 ô kẹo kề nếu lượt đó không phá sô-cô-la!)
 *  'H' = Sô-cô-la Lan Rộng phủ trên Thạch Dừa 1 lớp
 *  'V' = Sô-cô-la Lan Rộng phủ trên Thạch Đôi 2 lớp
 */
const STAGES = [
  {
    id: 1,
    tier: 1,
    diff: 'Dễ',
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
    tier: 1,
    diff: 'Dễ',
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
    tier: 1,
    diff: 'Dễ +',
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
    tier: 1,
    diff: 'Vừa',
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
    tier: 2,
    diff: 'Vừa',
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
    tier: 2,
    diff: 'Vừa +',
    name: 'Đại Tiệc Vua Kẹo 2000',
    moves: 30,
    colors: 6,
    hammers: 3,
    goalType: 'mixed',
    collectTargets: { 4: 24 },
    targetScore: 7000,
    starScores: [8500, 13000, 18500],
    desc: 'Thử thách kép đậm vị! Phá sạch toàn bộ thạch VÀ gom đủ 24 Kẹo Nho 🍇 để mở đường vào chặng cao cấp!',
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
  },
  {
    id: 7,
    tier: 2,
    diff: 'Khó',
    name: 'Lồng Đường Ngõ Nhỏ',
    moves: 23,
    colors: 6,
    hammers: 2,
    goalType: 'jelly',
    targetScore: 6500,
    starScores: [7500, 11500, 16000],
    desc: 'Xuất hiện Lồng Đường khóa kẹo 🔒! Kẹo bị khóa không thể kéo đi — hãy ghép kẹo cùng màu sát cạnh hoặc bắn Tia/Bom để mở khóa và phá sạch 24 ô thạch!',
    layout: [
      'X......X',
      '..1KK1..',
      '.12..21.',
      '.K.22.K.',
      '.K.22.K.',
      '.12..21.',
      '..1KK1..',
      'X......X'
    ]
  },
  {
    id: 8,
    tier: 2,
    diff: 'Khó',
    name: 'Lò Bánh Quy Sô-cô-la',
    moves: 18,
    colors: 6,
    hammers: 2,
    goalType: 'icing',
    targetScore: 7000,
    starScores: [7500, 11000, 15000],
    desc: 'Ra mắt Bánh Quy Sô-cô-la 2 lớp 🍪 (cần nổ 2 lần mới vỡ)! Đập tan sạch toàn bộ 16 ô bánh quy chỉ trong 18 lượt!',
    layout: [
      '........',
      '.BB..BB.',
      '.BI..IB.',
      '........',
      '........',
      '.BI..IB.',
      '.BB..BB.',
      '........'
    ]
  },
  {
    id: 9,
    tier: 3,
    diff: 'Khó +',
    name: 'Tam Bảo Chanh • Bạc Hà • Biển',
    moves: 26,
    colors: 6,
    hammers: 2,
    goalType: 'collect',
    collectTargets: { 2: 20, 3: 20, 5: 20 },
    targetScore: 8000,
    starScores: [8500, 12500, 17500],
    desc: 'Bàn cờ đồng hồ cát thắt eo! Phá bánh sô-cô-la & lồng đường ở giữa để gom đủ 20 Chanh 🍋, 20 Bạc Hà 🍏 và 20 Biển 🫐!',
    layout: [
      '........',
      '........',
      'X.L..L.X',
      'XXB..BXX',
      'XXB..BXX',
      'X.L..L.X',
      '........',
      '........'
    ]
  },
  {
    id: 10,
    tier: 3,
    diff: 'Rất Khó',
    name: 'Kho Báu Dưới Lớp Bánh Quy',
    moves: 20,
    colors: 6,
    hammers: 2,
    goalType: 'jelly',
    targetScore: 9000,
    starScores: [10000, 14500, 20000],
    desc: 'Thạch ẩn ngay bên dưới lớp Bánh Quy giòn & Sô-cô-la 2 lớp! Phá vỏ bánh trước rồi quét sạch 28 ô thạch bên dưới trong 20 lượt!',
    layout: [
      '........',
      '..1JJ1..',
      '.1JDDJ1.',
      '.12..21.',
      '.12..21.',
      '.1JDDJ1.',
      '..1JJ1..',
      '........'
    ]
  },
  {
    id: 11,
    tier: 3,
    diff: 'Rất Khó',
    name: 'Mê Cung Cột Điện Xóm Trọ',
    moves: 28,
    colors: 6,
    hammers: 2,
    goalType: 'mixed',
    collectTargets: { 0: 24 },
    targetScore: 10000,
    starScores: [11000, 17000, 23500],
    desc: 'Cột chắn hai đầu & Lồng Đường phủ Thạch Đôi! Vừa phá sạch 28 ô thạch vừa gom đủ 24 Kẹo Dâu 🍓 — canh Tia Dọc cực đã!',
    layout: [
      '.1.XX.1.',
      '12.QQ.21',
      '.B.22.B.',
      '..1221..',
      '..1221..',
      '.B.22.B.',
      '12.QQ.21',
      '.1.XX.1.'
    ]
  },
  {
    id: 12,
    tier: 3,
    diff: 'Rất Khó +',
    name: 'Cơn Bão Điểm Số',
    moves: 22,
    colors: 6,
    hammers: 2,
    goalType: 'score',
    targetScore: 15000,
    starScores: [15000, 17500, 21000],
    desc: 'Chỉ có 22 lượt với 6 màu kẹo! Phá lõi Bánh Sô-cô-la & kích hoạt Siêu Combo Sọc + Bom / Cầu Vồng để bứt phá 15.000 điểm!',
    layout: [
      '........',
      '..L..L..',
      '.L.BB.L.',
      '..B22B..',
      '..B22B..',
      '.L.BB.L.',
      '..L..L..',
      '........'
    ]
  },
  {
    id: 13,
    tier: 4,
    diff: 'Siêu Khó',
    name: 'Thạch Hoàng Kim Cổ Tự',
    moves: 25,
    colors: 6,
    hammers: 2,
    goalType: 'jelly',
    targetScore: 12000,
    starScores: [13000, 19500, 27000],
    desc: 'Ra mắt Thạch Hoàng Kim 3 lớp vàng rực ✨ (cần nổ 3 lần mới tan)! Tận dụng vòng ngoài tạo Bom Cầu Vồng để công phá lõi cổ tự!',
    layout: [
      'X......X',
      '.1K22K1.',
      '.K2332K.',
      '.23BB32.',
      '.23BB32.',
      '.K2332K.',
      '.1K22K1.',
      'X......X'
    ]
  },
  {
    id: 14,
    tier: 4,
    diff: 'Siêu Khó',
    name: 'Pháo Đài Tạp Hóa Bà Tư',
    moves: 30,
    colors: 6,
    hammers: 2,
    goalType: 'mixed',
    collectTargets: { 4: 24, 5: 24 },
    targetScore: 13500,
    starScores: [15000, 23000, 32000],
    desc: 'Tường thành bánh quy hai lớp che chắn Thạch Hoàng Kim! Phá sạch 32 ô thạch VÀ gom đủ 24 Kẹo Nho 🍇 + 24 Kẹo Biển 🫐!',
    layout: [
      '..1221..',
      '.JDBBDJ.',
      '1B3..3B1',
      '2..QQ..2',
      '2..QQ..2',
      '1B3..3B1',
      '.JDBBDJ.',
      '..1221..'
    ]
  },
  {
    id: 15,
    tier: 4,
    diff: 'Ác Mộng',
    name: 'Ngã Tư Đèn Đỏ Cấm Dừng',
    moves: 34,
    colors: 6,
    hammers: 3,
    goalType: 'jelly',
    targetScore: 15000,
    starScores: [18000, 27000, 36000],
    desc: 'Bẫy tứ phương siêu gắt! 44 ô thạch gồm 12 Thạch Hoàng Kim 3 lớp, 8 Lồng Đường & 8 Bánh Kép giấu thạch — buộc phải nối Siêu Combo!',
    layout: [
      'X.2332.X',
      '.1QDDQ1.',
      '2Q3..3Q2',
      '3D.22.D3',
      '3D.22.D3',
      '2Q3..3Q2',
      '.1QDDQ1.',
      'X.2332.X'
    ]
  },
  {
    id: 16,
    tier: 4,
    diff: '👑 Huyền Thoại',
    name: 'Hoàng Đế Kẹo 2000',
    moves: 36,
    colors: 6,
    hammers: 3,
    goalType: 'mixed',
    collectTargets: { 0: 28, 2: 28 },
    targetScore: 18000,
    starScores: [22000, 33000, 44000],
    desc: 'Cửa ải trùm Khu 4! Quét sạch 56 ô thạch (16 Thạch Hoàng Kim 3 lớp + Lồng Đường + Bánh Kép) VÀ gom 28 Dâu 🍓 + 28 Chanh 🍋 để bước vào Chặng Địa Ngục!',
    layout: [
      '21322312',
      '1Q3DD3Q1',
      '332..233',
      '2D.QQ.D2',
      '2D.QQ.D2',
      '332..233',
      '1Q3DD3Q1',
      '21322312'
    ]
  },
  {
    id: 17,
    tier: 5,
    diff: 'Địa Ngục I',
    name: 'Sô-cô-la Nóng Chảy',
    moves: 32,
    colors: 6,
    hammers: 2,
    goalType: 'mixed',
    requireChoco: true,
    targetScore: 19000,
    starScores: [21000, 30000, 40000],
    desc: 'Ra mắt Sô-cô-la Lan Rộng 🍫! Lượt nào không phá được sô-cô-la, nó sẽ tự lan nuốt thêm 1 ô kẹo! Diệt sạch 12 ổ sô-cô-la VÀ 36 ô thạch!',
    layout: [
      'X.2332.X',
      '.2Q11Q2.',
      '2Q.CC.Q2',
      '31CCCC13',
      '31CCCC13',
      '2Q.CC.Q2',
      '.2Q11Q2.',
      'X.2332.X'
    ]
  },
  {
    id: 18,
    tier: 5,
    diff: 'Địa Ngục II',
    name: 'Tường Băng Bánh Quy 3 Lớp',
    moves: 22,
    colors: 6,
    hammers: 2,
    goalType: 'mixed',
    requireIcing: true,
    requireChoco: true,
    targetScore: 17000,
    starScores: [17000, 22500, 29000],
    desc: 'Ra mắt Bánh Quy Băng 3 lớp ❄️ (cần nổ 3 lần mới vỡ)! Đập tan sạch 20 khối bánh VÀ diệt sạch 4 ổ Sô-cô-la ở 4 góc trước khi hết 22 lượt!',
    layout: [
      'C......C',
      '.BT..TB.',
      '.TI..IT.',
      '..B..B..',
      '..B..B..',
      '.TI..IT.',
      '.BT..TB.',
      'C......C'
    ]
  },
  {
    id: 19,
    tier: 5,
    diff: 'Địa Ngục III',
    name: 'Chảo Lửa Tam Sắc',
    moves: 25,
    colors: 6,
    hammers: 2,
    goalType: 'collect',
    collectTargets: { 0: 30, 1: 30, 4: 30 },
    targetScore: 18500,
    starScores: [18500, 24000, 31000],
    desc: 'Thu hoạch siêu nặng trong 25 lượt: 30 Dâu 🍓 + 30 Cam 🍊 + 30 Nho 🍇 giữa 8 ổ Sô-cô-la lan rộng, tường bánh 3 lớp & 8 Lồng Đường khóa cánh!',
    layout: [
      'C..LL..C',
      '..BTTB..',
      '.L....L.',
      'X.C..C.X',
      'X.C..C.X',
      '.L....L.',
      '..BTTB..',
      'C..LL..C'
    ]
  },
  {
    id: 20,
    tier: 5,
    diff: 'Cực Hạn',
    name: 'Lăng Mộ Thạch Hoàng Kim',
    moves: 38,
    colors: 6,
    hammers: 2,
    goalType: 'jelly',
    targetScore: 22000,
    starScores: [26000, 37000, 48000],
    desc: 'Lồng Đường & Bánh Sô-cô-la Kép nay che phủ trực tiếp Thạch Hoàng Kim 3 lớp ✨! Quét sạch 40 ô thạch trước khi Sô-cô-la giữa sân bít lối!',
    layout: [
      'X.3FF3.X',
      '.2W33W2.',
      '3W.CC.W3',
      'F3.22.3F',
      'F3.22.3F',
      '3W.CC.W3',
      '.2W33W2.',
      'X.3FF3.X'
    ]
  },
  {
    id: 21,
    tier: 6,
    diff: 'Tối Thượng I',
    name: 'Siêu Bão Điểm Số',
    moves: 24,
    colors: 6,
    hammers: 2,
    goalType: 'score',
    targetScore: 33000,
    starScores: [33000, 35500, 39000],
    desc: 'Chỉ 24 lượt bứt phá 33.000 điểm! Phải săn Bom Cầu Vồng & Siêu Combo Sọc + Bom phá lõi Bánh Băng 3 lớp trước khi Sô-cô-la 4 góc tràn vào!',
    layout: [
      'C......C',
      '..W33W..',
      '.W.EE.W.',
      '..E33E..',
      '..E33E..',
      '.W.EE.W.',
      '..W33W..',
      'C......C'
    ]
  },
  {
    id: 22,
    tier: 6,
    diff: 'Tối Thượng II',
    name: 'Ngục Tối Sô-cô-la Kép',
    moves: 38,
    colors: 6,
    hammers: 2,
    goalType: 'mixed',
    requireChoco: true,
    collectTargets: { 5: 28 },
    targetScore: 25000,
    starScores: [32000, 44000, 56000],
    desc: 'Sô-cô-la phủ thẳng trên Thạch Đôi kèm 8 Bánh Băng 3 lớp & 8 Lồng Hoàng Kim! Diệt sạch Sô-cô-la, quét sạch 48 ô thạch VÀ gom 28 Kẹo Biển 🫐!',
    layout: [
      '.23WW32.',
      '2H.EE.H2',
      '3.V33V.3',
      'WE3..3EW',
      'WE3..3EW',
      '3.V33V.3',
      '2H.EE.H2',
      '.23WW32.'
    ]
  },
  {
    id: 23,
    tier: 6,
    diff: 'Tối Thượng III',
    name: 'Tứ Đại Thiên Vương',
    moves: 44,
    colors: 6,
    hammers: 2,
    goalType: 'mixed',
    collectTargets: { 3: 30, 4: 30 },
    targetScore: 27000,
    starScores: [34000, 47000, 62000],
    desc: '4 pháo đài góc bọc kín Thạch Hoàng Kim, Bánh Băng 3 lớp & Sô-cô-la lan rộng! Phá sạch 44 ô thạch VÀ gom 30 Bạc Hà 🍏 + 30 Nho 🍇!',
    layout: [
      '3F2XX2F3',
      '2W3VV3W2',
      '23E..E32',
      'X.2..2.X',
      'X.2..2.X',
      '23E..E32',
      '2W3VV3W2',
      '3F2XX2F3'
    ]
  },
  {
    id: 24,
    tier: 6,
    diff: '💀 THẦN THOẠI',
    name: 'Thần Kẹo Bất Bại',
    moves: 44,
    colors: 6,
    hammers: 2,
    goalType: 'mixed',
    requireChoco: true,
    collectTargets: { 0: 32, 2: 32 },
    targetScore: 34000,
    starScores: [42000, 56000, 72000],
    desc: 'Đỉnh cao tối thượng Màn 24! Diệt sạch toàn bộ Sô-cô-la Lan Rộng, phá sạch 60 ô thạch đầy Bánh 3 lớp + Lồng Hoàng Kim VÀ gom 32 Dâu 🍓 + 32 Chanh 🍋!',
    layout: [
      '3F2WW2F3',
      '2W3VV3W2',
      '23E22E32',
      'WV2..2VW',
      'WV2..2VW',
      '23E22E32',
      '2W3VV3W2',
      '3F2WW2F3'
    ]
  }
];
