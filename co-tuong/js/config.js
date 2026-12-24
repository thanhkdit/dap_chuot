'use strict';

/* =======================================================================
   CỜ TƯỚNG XÓM TRỌ 2000 — CONFIG, 5 ONLINE ROOMS & 3 STYLISH PIECE SKINS
   ======================================================================= */
const CT_ROWS = 10;
const CT_COLS = 9;
const CT_NAME_KEY = 'cotuong_xom_tro_2000_name';
const CT_SKIN_KEY = 'cotuong_xom_tro_2000_skin';
const CT_DIFF_KEY = 'cotuong_xom_tro_2000_diff';

const SITE_NS = ((window.location.hostname || 'local') + (window.location.pathname || ''))
  .toLowerCase()
  .replace(/[^a-z0-9]/g, '')
  .slice(0, 18) || 'local';

const DEFAULT_ROOMS = [
  { id: 1, icon: '🍵', name: 'Phòng 1: Chiếu Cói Đầu Ngõ',  sub: 'Trà đá vỉa hè, pháo đầu khai cuộc' },
  { id: 2, icon: '🏮', name: 'Phòng 2: Đèn Lồng Quán Cóc',  sub: 'Đánh thua khao trà chanh hướng dương' },
  { id: 3, icon: '⚡', name: 'Phòng 3: Lôi Đài Cột Điện',   sub: 'Mã ngọa tào chiếu giật tê người' },
  { id: 4, icon: '🐉', name: 'Phòng 4: Long Hổ Tranh Hùng', sub: 'Xe Pháo Mã phối hợp liên hoàn' },
  { id: 5, icon: '👑', name: 'Phòng 5: Kỳ Tiên Ao Làng',    sub: 'Đỉnh cao chiến thuật Cờ Tướng' }
];

const SKINS = [
  {
    id: 'neon',
    short: 'Chiến Tướng',
    label: '⚔️ Chiến Tướng',
    desc: 'Huy hiệu bát giác ngọc ruby & huyền ngọc phát sáng phá cách'
  },
  {
    id: 'xomtro',
    short: 'Xóm Trọ',
    label: '🩴 Xóm Trọ',
    desc: 'Vũ trụ Xóm Trọ 2000: Tóc Dựng, Dép Tông Lào vs Boss Gà, Cục Shit'
  },
  {
    id: 'lacquer',
    short: 'Sơn Mài',
    label: '🏮 Sơn Mài',
    desc: 'Quân gỗ son khắc chữ Hán-Việt ánh kim sang trọng cổ điển'
  }
];

const AI_LEVELS = {
  easy:   { id: 'easy',   label: '🐣 Gà Mờ',      depth: 1, noise: 48, qDepth: 2, timeMs: 180 },
  medium: { id: 'medium', label: '🔥 Cao Thủ Xóm', depth: 2, noise: 10, qDepth: 3, timeMs: 300 },
  hard:   { id: 'hard',   label: '👑 Kỳ Tiên',     depth: 3, noise: 0,  qDepth: 4, timeMs: 480 }
};

const PIECE_META = {
  K: { viR: 'Soái',  viB: 'Tướng', hanR: '帥', hanB: '將', val: 10000 },
  A: { viR: 'Sĩ',    viB: 'Sĩ',    hanR: '仕', hanB: '士', val: 210 },
  E: { viR: 'Tượng', viB: 'Tịnh',  hanR: '相', hanB: '象', val: 220 },
  H: { viR: 'Mã',    viB: 'Mã',    hanR: '傌', hanB: '馬', val: 420 },
  R: { viR: 'Xe',    viB: 'Xe',    hanR: '俥', hanB: '車', val: 920 },
  C: { viR: 'Pháo',  viB: 'Pháo',  hanR: '炮', hanB: '砲', val: 460 },
  P: { viR: 'Binh',  viB: 'Tốt',   hanR: '兵', hanB: '卒', val: 105 }
};

const BOARD_THEMES = {
  neon: {
    frameOuter: '#27153b',
    frameInner: '#432366',
    woodTop: '#fdf2d6',
    woodBot: '#e8c488',
    gridLine: '#4c2614',
    palaceLine: 'rgba(153, 27, 27, 0.52)',
    riverTop: '#0ea5e9',
    riverMid: '#0369a1',
    riverText: '#fef08a',
    starColor: '#b45309'
  },
  xomtro: {
    frameOuter: '#7c2d12',
    frameInner: '#b45309',
    woodTop: '#fef9c3',
    woodBot: '#fde08a',
    gridLine: '#3b2412',
    palaceLine: 'rgba(220, 38, 38, 0.55)',
    riverTop: '#38bdf8',
    riverMid: '#0284c7',
    riverText: '#fffef2',
    starColor: '#ea580c'
  },
  lacquer: {
    frameOuter: '#3f150a',
    frameInner: '#6b230f',
    woodTop: '#f5d293',
    woodBot: '#d1974e',
    gridLine: '#3a1a08',
    palaceLine: 'rgba(120, 30, 12, 0.55)',
    riverTop: '#7c4a1d',
    riverMid: '#593312',
    riverText: '#fde68a',
    starColor: '#78350f'
  }
};

function getRoomPeerId(roomNum) {
  return `kg2000cotuong-${SITE_NS}-phong${roomNum}`;
}
