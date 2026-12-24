'use strict';

/* =======================================================================
   CỜ VÂY XÓM TRỌ 2000 — CONFIG, 5 ONLINE ROOMS, BOARD SIZES & 3 SKINS
   ======================================================================= */
const CVAY_NAME_KEY = 'covay_xom_tro_2000_name';
const CVAY_SKIN_KEY = 'covay_xom_tro_2000_skin';
const CVAY_DIFF_KEY = 'covay_xom_tro_2000_diff';
const CVAY_SIZE_KEY = 'covay_xom_tro_2000_size_v2';

const SITE_NS = ((window.location.hostname || 'local') + (window.location.pathname || ''))
  .toLowerCase()
  .replace(/[^a-z0-9]/g, '')
  .slice(0, 18) || 'local';

const DEFAULT_ROOMS = [
  { id: 1, icon: '🍵', name: 'Phòng 1: Trà Đạo Kỳ Viện',   sub: 'Bàn chuẩn 19×19 (đổi 13×13 / 9×9 tùy thích)' },
  { id: 2, icon: '⚡', name: 'Phòng 2: Lôi Đài Cướp Cờ',   sub: 'Đánh Kiếp (Ko) căng não từng khí' },
  { id: 3, icon: '🌌', name: 'Phòng 3: Âm Dương Ngọc Đạo', sub: 'Quân đá phát quang cực phá cách' },
  { id: 4, icon: '🎋', name: 'Phòng 4: Rừng Trúc Xóm Trọ', sub: 'Vây đất, tạo 2 mắt sống vững chắc' },
  { id: 5, icon: '👑', name: 'Phòng 5: Kỳ Thánh Hội Tụ',   sub: 'Đỉnh cao chiến thuật 9×9 / 13×13 / 19×19' }
];

const BOARD_SIZES = [
  { size: 19, label: '19×19 Chuẩn',    komi: 6.5, stars: [[3,3],[3,9],[3,15],[9,3],[9,9],[9,15],[15,3],[15,9],[15,15]] },
  { size: 13, label: '13×13 Trung',    komi: 6.5, stars: [[3,3],[3,9],[6,6],[9,3],[9,9]] },
  { size: 9,  label: '9×9 Siêu Tốc',   komi: 5.5, stars: [[2,2],[2,6],[4,4],[6,2],[6,6]] }
];

const SKINS = [
  {
    id: 'gem',
    short: 'Ngọc Quang',
    label: '⚡ Âm Dương Ngọc Quang',
    desc: 'Quân Hắc Diệu Thạch ánh xanh & Bạch Ngọc Dương ánh vàng cực phá cách'
  },
  {
    id: 'xomtro',
    short: 'Xóm Trọ',
    label: '🧋 Xóm Trọ Kỳ Đạo',
    desc: 'Trân Châu Đường Đen tinh nghịch đấu Bánh Bao Dép Vàng siêu hài hước'
  },
  {
    id: 'kaya',
    short: 'Sò & Đá',
    label: '🐚 Sò Biển & Đá Phiến',
    desc: 'Phong cách Nhật Bản cao cấp trên bàn gỗ Kaya vàng óng sang trọng'
  }
];

const AI_LEVELS = {
  easy:   { id: 'easy',   label: '🐣 Gà Mờ',      noise: 52, lookahead: false, topK: 6 },
  medium: { id: 'medium', label: '🔥 Cao Thủ Xóm', noise: 14, lookahead: true,  topK: 5 },
  hard:   { id: 'hard',   label: '👑 Kỳ Thánh',   noise: 2,  lookahead: true,  topK: 10 }
};

const BOARD_THEMES = {
  gem: {
    bgTop: '#1e1b4b',
    bgBot: '#090d1f',
    frameInner: '#4338ca',
    frameOuter: '#1e1b4b',
    woodTop: '#f6d58c',
    woodMid: '#e6b562',
    woodBot: '#cf953e',
    gridLine: '#3f220e',
    starDot: '#1b2234',
    coordColor: 'rgba(255, 248, 220, 0.85)'
  },
  xomtro: {
    bgTop: '#0284c7',
    bgBot: '#1e3a8a',
    frameInner: '#b45309',
    frameOuter: '#78350f',
    woodTop: '#fef3c7',
    woodMid: '#fde08a',
    woodBot: '#f5be4f',
    gridLine: '#451a03',
    starDot: '#9a3412',
    coordColor: '#fef08a'
  },
  kaya: {
    bgTop: '#451a03',
    bgBot: '#1c0a02',
    frameInner: '#78350f',
    frameOuter: '#3b1506',
    woodTop: '#f2c977',
    woodMid: '#dfa84c',
    woodBot: '#c4892e',
    gridLine: '#2b1608',
    starDot: '#1b1109',
    coordColor: '#fde68a'
  }
};

function getBoardConfig(size) {
  return BOARD_SIZES.find(b => b.size === size) || BOARD_SIZES[0];
}

function getRoomPeerId(roomNum) {
  return `kg2000covay-${SITE_NS}-phong${roomNum}`;
}
