'use strict';

/* =======================================================================
   CỜ CÁ NGỰA XÓM TRỌ 2000 — CONFIG, 15x15 BOARD GEOMETRY, 5 ROOMS & 3 SKINS
   ======================================================================= */
const CCN_NAME_KEY = 'cocangua_xom_tro_2000_name';
const CCN_SKIN_KEY = 'cocangua_xom_tro_2000_skin';

const SITE_NS = ((window.location.hostname || 'local') + (window.location.pathname || ''))
  .toLowerCase()
  .replace(/[^a-z0-9]/g, '')
  .slice(0, 18) || 'local';

const DEFAULT_ROOMS = [
  { id: 1, icon: '🐴', name: 'Phòng 1: Chuồng Ngựa Đầu Ngõ', sub: '2–4 người P2P • Bấm chung phòng là đua!' },
  { id: 2, icon: '🎲', name: 'Phòng 2: Bàn Xúc Xắc Xóm Trọ', sub: 'Đổ 1 & 6 xuất quân, đá bay đối thủ!' },
  { id: 3, icon: '⚡', name: 'Phòng 3: Đường Đua Cao Tốc',    sub: 'Cản đường, đá ngựa cực gắt 2–4P' },
  { id: 4, icon: '🖼️', name: 'Phòng 4: Sàn Đấu Avatar Ảnh',   sub: 'Chọn nhanh avatar ảnh đẹp trước khi chạy!' },
  { id: 5, icon: '🏆', name: 'Phòng 5: Cúp Vàng Kỳ Mã',       sub: 'Bốn ngựa lên chuồng 6-5-4-3 vô địch!' }
];

const SKINS = [
  {
    id: 'classic',
    short: 'Cổ Điển',
    label: '🐎 Cổ Điển 3D',
    desc: 'Quân cá ngựa nhựa bóng tuổi thơ 2000'
  },
  {
    id: 'royal',
    short: 'Hoàng Kim',
    label: '👑 Chiến Mã Hoàng Kim',
    desc: 'Chiến mã đội vương miện vàng ánh kim cực ngầu'
  },
  {
    id: 'xomtro',
    short: 'Xóm Trọ',
    label: '🩴 Xóm Trọ 2000',
    desc: 'Tóc Dựng, Cậu Vàng, Dép Vàng, Gà Nồi Cơm siêu hài'
  }
];

// 4 Classic Vietnamese Cờ Cá Ngựa Colors (Clockwise starting Bottom-Left)
const PLAYERS_META = [
  {
    id: 0, key: 'red', name: 'Đỏ', emoji: '🔴',
    color: '#ef4444', dark: '#991b1b', light: '#fee2e2', soft: '#fecaca', accent: '#fde047',
    startIdx: 0, gateIdx: 51,
    stableBox: { r: 9, c: 0 },
    paddocks: [[10.5, 1.5], [10.5, 3.5], [12.5, 1.5], [12.5, 3.5]],
    ladder: [[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]]
  },
  {
    id: 1, key: 'green', name: 'Xanh Lá', emoji: '🟢',
    color: '#22c55e', dark: '#15803d', light: '#dcfce7', soft: '#bbf7d0', accent: '#fef08a',
    startIdx: 13, gateIdx: 12,
    stableBox: { r: 0, c: 0 },
    paddocks: [[1.5, 1.5], [1.5, 3.5], [3.5, 1.5], [3.5, 3.5]],
    ladder: [[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]]
  },
  {
    id: 2, key: 'yellow', name: 'Vàng', emoji: '🟡',
    color: '#eab308', dark: '#a16207', light: '#fef9c3', soft: '#fde047', accent: '#fffbeb',
    startIdx: 26, gateIdx: 25,
    stableBox: { r: 0, c: 9 },
    paddocks: [[1.5, 10.5], [1.5, 12.5], [3.5, 10.5], [3.5, 12.5]],
    ladder: [[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]]
  },
  {
    id: 3, key: 'blue', name: 'Xanh Dương', emoji: '🔵',
    color: '#0ea5e9', dark: '#0369a1', light: '#e0f2fe', soft: '#bae6fd', accent: '#fef08a',
    startIdx: 39, gateIdx: 38,
    stableBox: { r: 9, c: 9 },
    paddocks: [[10.5, 10.5], [10.5, 12.5], [12.5, 10.5], [12.5, 12.5]],
    ladder: [[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]]
  }
];

// Exact 52-cell outer perimeter track on a 15x15 board (clockwise, 13 cells per arm)
const TRACK_CELLS = [
  // Quadrant 0: Red Start (14,6) -> up -> left -> Green Gate (7,0)
  [14,6],[13,6],[12,6],[11,6],[10,6],[9,6],
  [8,5],[8,4],[8,3],[8,2],[8,1],[8,0],
  [7,0],
  // Quadrant 1: Green Start (6,0) -> right -> up -> Yellow Gate (0,7)
  [6,0],[6,1],[6,2],[6,3],[6,4],[6,5],
  [5,6],[4,6],[3,6],[2,6],[1,6],[0,6],
  [0,7],
  // Quadrant 2: Yellow Start (0,8) -> down -> right -> Blue Gate (7,14)
  [0,8],[1,8],[2,8],[3,8],[4,8],[5,8],
  [6,9],[6,10],[6,11],[6,12],[6,13],[6,14],
  [7,14],
  // Quadrant 3: Blue Start (8,14) -> left -> down -> Red Gate (14,7)
  [8,14],[8,13],[8,12],[8,11],[8,10],[8,9],
  [9,8],[10,8],[11,8],[12,8],[13,8],[14,8],
  [14,7]
];

function getRoomPeerId(roomNum) {
  return `kg2000cngua-${SITE_NS}-phong${roomNum}`;
}
