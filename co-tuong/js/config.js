'use strict';

/* =======================================================================
   CỜ TƯỚNG XÓM TRỌ 2000 — CONFIG, 5 ONLINE ROOMS & 3 PIECE SKINS
   Default: Classic normal wooden board & round pieces.
   Other skins: Keep big crisp Xiangqi characters, change piece shape & colors!
   ======================================================================= */
const CT_ROWS = 10;
const CT_COLS = 9;
const CT_NAME_KEY = 'cotuong_xom_tro_2000_name';
const CT_SKIN_KEY = 'cotuong_xom_tro_2000_skin_v2';
const CT_DIFF_KEY = 'cotuong_xom_tro_2000_diff';
const CT_VARIANT_KEY = 'cotuong_xom_tro_2000_variant';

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

const VARIANTS = [
  { id: 'classic', short: 'Thường', label: '🏮 Cờ Tướng Thường', desc: 'Quân mở sẵn chuẩn truyền thống' },
  { id: 'coup',    short: 'Cờ Úp',  label: '🎭 Cờ Úp (Lật Quân)', desc: '15 quân úp ngẫu nhiên — đi là lật, Sĩ & Tượng qua sông!' }
];

const SKINS = [
  {
    id: 'classic',
    short: 'Cổ Điển',
    label: '🏮 Cổ Điển (Bàn Thường)',
    desc: 'Bàn cờ gỗ truyền thống & quân tròn khắc chữ chuẩn mực'
  },
  {
    id: 'octagon',
    short: 'Ngọc Bát Giác',
    label: '💎 Ngọc Bát Giác',
    desc: 'Quân hình bát giác cắt ngọc Ruby – Cyan Neon nổi bật, chữ Hán sắc nét'
  },
  {
    id: 'seal',
    short: 'Ấn Triện 3D',
    label: '🛡️ Ấn Triện Hoàng Kim',
    desc: 'Quân hình ấn vuông bo góc Lục Bảo – Đỏ Cam ánh kim phá cách'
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
  classic: {
    bgTop: '#6b3410',
    bgBot: '#2e1506',
    frameOuter: '#4a2109',
    frameInner: '#7c3a14',
    woodTop: '#f5d79b',
    woodBot: '#dfae62',
    gridLine: '#381a08',
    palaceLine: '#381a08',
    riverTop: '#3da2c7',
    riverMid: '#1f6e91',
    riverBot: '#185473',
    riverWave: 'rgba(224, 247, 255, 0.28)',
    riverText: '#fff8dc',
    starColor: '#4a2109'
  },
  octagon: {
    bgTop: '#312e81',
    bgBot: '#0f172a',
    frameOuter: '#1e1b4b',
    frameInner: '#4338ca',
    woodTop: '#fdf2d6',
    woodBot: '#e8c488',
    gridLine: '#4c2614',
    palaceLine: 'rgba(153, 27, 27, 0.52)',
    riverTop: '#22c1f1',
    riverMid: '#0284c7',
    riverBot: '#075985',
    riverWave: 'rgba(255, 255, 255, 0.3)',
    riverText: '#fef08a',
    starColor: '#b45309'
  },
  seal: {
    bgTop: '#065f46',
    bgBot: '#042f2e',
    frameOuter: '#134e4a',
    frameInner: '#0f766e',
    woodTop: '#fef9d7',
    woodBot: '#e8d08e',
    gridLine: '#1f2937',
    palaceLine: 'rgba(180, 83, 9, 0.55)',
    riverTop: '#14b8a6',
    riverMid: '#0f766e',
    riverBot: '#115e59',
    riverWave: 'rgba(204, 251, 241, 0.28)',
    riverText: '#fef3c7',
    starColor: '#0f766e'
  }
};

function getRoomPeerId(roomNum) {
  return `kg2000cotuong-${SITE_NS}-phong${roomNum}`;
}
