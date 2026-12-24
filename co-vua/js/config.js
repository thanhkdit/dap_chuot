'use strict';

/* =======================================================================
   CỜ VUA XÓM TRỌ 2000 — CONFIG, 5 ONLINE ROOMS & 3 STYLISH PIECE SKINS
   ======================================================================= */
const CV_SIZE = 8;
const CV_NAME_KEY = 'covua_xom_tro_2000_name';
const CV_SKIN_KEY = 'covua_xom_tro_2000_skin';
const CV_DIFF_KEY = 'covua_xom_tro_2000_diff';

const SITE_NS = ((window.location.hostname || 'local') + (window.location.pathname || ''))
  .toLowerCase()
  .replace(/[^a-z0-9]/g, '')
  .slice(0, 18) || 'local';

const DEFAULT_ROOMS = [
  { id: 1, icon: '☕', name: 'Phòng 1: Quán Cà Phê Cờ',     sub: 'Khai cuộc thư giãn đầu ngày' },
  { id: 2, icon: '⚡', name: 'Phòng 2: Lôi Đài Cyber',      sub: 'Quân Cyberpunk Hoàng Gia đối đầu' },
  { id: 3, icon: '🏰', name: 'Phòng 3: Thành Trì Xóm Trọ',  sub: 'Nhập thành siêu chắc, công cực gắt' },
  { id: 4, icon: '🦄', name: 'Phòng 4: Kỵ Sĩ Chĩa Đôi',     sub: 'Bẫy Mã bắt Vua-Hậu khét lẹt' },
  { id: 5, icon: '👑', name: 'Phòng 5: Đại Kiện Tướng',     sub: 'Đỉnh cao chiến thuật 64 ô' }
];

const SKINS = [
  {
    id: 'cyber',
    short: 'Cyberpunk',
    label: '⚡ Cyberpunk Hoàng Gia',
    desc: 'Quân cờ Mecha Hoàng Gia phát sáng sắc nét cực phá cách'
  },
  {
    id: 'xomtro',
    short: 'Xóm Trọ',
    label: '👑 Vương Quốc Xóm Trọ',
    desc: 'Vua Tóc Dựng, Nữ Hoàng Trà Sữa, Pháp Sư Dép Vàng vs Đế Chế Boss Gà!'
  },
  {
    id: 'crystal',
    short: 'Ngọc 3D',
    label: '💎 Ngọc Lưu Ly 3D',
    desc: 'Tượng cờ Staunton điêu khắc đá ngọc & viền vàng sang trọng'
  }
];

const AI_LEVELS = {
  easy:   { id: 'easy',   label: '🐣 Gà Mờ',          depth: 1, noise: 55, qDepth: 2, timeMs: 180 },
  medium: { id: 'medium', label: '🔥 Cao Thủ Xóm',    depth: 2, noise: 12, qDepth: 3, timeMs: 300 },
  hard:   { id: 'hard',   label: '👑 Đại Kiện Tướng', depth: 3, noise: 0,  qDepth: 4, timeMs: 480 }
};

const PIECE_META = {
  K: { vi: 'Vua',   symW: '♔', symB: '♚', val: 20000 },
  Q: { vi: 'Hậu',   symW: '♕', symB: '♛', val: 900 },
  R: { vi: 'Xe',    symW: '♖', symB: '♜', val: 500 },
  B: { vi: 'Tượng', symW: '♗', symB: '♝', val: 330 },
  N: { vi: 'Mã',    symW: '♘', symB: '♞', val: 320 },
  P: { vi: 'Tốt',   symW: '♙', symB: '♟', val: 100 }
};

const BOARD_THEMES = {
  cyber: {
    bgTop: '#1e1b4b',
    bgBot: '#090d1f',
    frameInner: '#312e81',
    frameOuter: '#17153b',
    lightSq: '#e2f1ff',
    darkSq: '#3b6ea5',
    coordLight: '#1e3a5f',
    coordDark: '#e0f2fe',
    lastFrom: 'rgba(250, 204, 21, 0.45)',
    lastTo: 'rgba(250, 204, 21, 0.62)'
  },
  xomtro: {
    bgTop: '#0ea5e9',
    bgBot: '#1d4ed8',
    frameInner: '#b45309',
    frameOuter: '#78350f',
    lightSq: '#fef9c3',
    darkSq: '#4ead4a',
    coordLight: '#14532d',
    coordDark: '#fef9c3',
    lastFrom: 'rgba(251, 146, 60, 0.48)',
    lastTo: 'rgba(250, 204, 21, 0.72)'
  },
  crystal: {
    bgTop: '#451a03',
    bgBot: '#1c0a02',
    frameInner: '#78350f',
    frameOuter: '#3b1506',
    lightSq: '#f5e6cc',
    darkSq: '#8c5332',
    coordLight: '#5c2c12',
    coordDark: '#f5e6cc',
    lastFrom: 'rgba(250, 204, 21, 0.44)',
    lastTo: 'rgba(245, 158, 11, 0.62)'
  }
};

function getRoomPeerId(roomNum) {
  return `kg2000covua-${SITE_NS}-phong${roomNum}`;
}
