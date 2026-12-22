'use strict';

/* =========================================================================
   PICO XÓM TRỌ — CONFIG, PHYSICS CONSTANTS, SKINS, EMOTES & ROOMS
   ========================================================================= */
const WORLD_W = 1280;
const WORLD_H = 640;
const TILE = 40;

// Physics constants (tuned & mathematically verified for all 18 levels)
const FIXED_DT = 1 / 60;
const PW = 30;               // Player hitbox width
const PH = 42;               // Player hitbox height
const MOVE_SPEED = 240;      // px/s horizontal walk
const PUSH_SPEED = 112;      // px/s heavy crate push
const GRAVITY = 1480;        // px/s^2
const JUMP_VEL = -558;       // Max solo jump = 100.6px (clears 80px, blocks 120px)
const SPRING_VEL = -795;     // Max spring bounce = 213.5 px
const MAX_FALL = 880;
const COYOTE_TIME = 0.095;
const JUMP_BUFFER = 0.115;

// Soapy ice floor physics (low friction comedy!)
const ICE_ACCEL = 620;
const ICE_DECEL = 230;

// 3 Worlds (6 stages each = 18 total stages!)
const WORLDS_META = [
  { id: 0, code: 'KHU 1', name: 'Xóm Trọ Khởi Động', icon: '🏠', color: '#22c55e', accent: '#dcfce7', desc: 'Màn 1–6 • Làm quen đứng đầu, đẩy két, thang máy & dây thừng!' },
  { id: 1, code: 'KHU 2', name: 'Phố Xá Rắc Rối',    icon: '⚡', color: '#0ea5e9', accent: '#e0f2fe', desc: 'Màn 7–12 • Sàn xà bông, mật mã 1-2-3, băng chuyền & cáp treo!' },
  { id: 2, code: 'KHU 3', name: 'Đại Cao Thủ',       icon: '👑', color: '#f59e0b', accent: '#fef3c7', desc: 'Màn 13–18 • Phòng đôi, cầu gạch vỡ, kho lạnh & Chung Kết Đại Tháp!' }
];

// Elastic rope settings (Level 4)
const ROPE_LEN_2P = 176;
const ROPE_LEN_3P = 168;

// Character skins (distinct high-contrast silhouettes & Xóm Trọ vibe)
const PLAYER_SKINS = [
  {
    id: 'orange',
    name: 'Tóc Dựng Cam',
    shirt: '#ff6b2b',
    stripe: '#fde047',
    pants: '#2563eb',
    shoe: '#ef4444',
    skin: '#ffdbac',
    hair: '#1e293b',
    style: 'spiky',
    badgeBg: '#f97316',
    badgeBorder: '#7c2d12'
  },
  {
    id: 'sky',
    name: 'Xanh Sành Điệu',
    shirt: '#0ea5e9',
    stripe: '#ffffff',
    pants: '#1e3a8a',
    shoe: '#facc15',
    skin: '#ffe0bd',
    hair: '#0f172a',
    style: 'band',
    bandColor: '#ef4444',
    badgeBg: '#0284c7',
    badgeBorder: '#0c4a6e'
  },
  {
    id: 'pink',
    name: 'Hồng Siêu Quậy',
    shirt: '#ec4899',
    stripe: '#fef08a',
    pants: '#7e22ce',
    shoe: '#fbbf24',
    skin: '#ffe4c4',
    hair: '#1e1b4b',
    style: 'bun',
    badgeBg: '#db2777',
    badgeBorder: '#831843'
  },
  {
    id: 'lime',
    name: 'Xanh Lá Lầy',
    shirt: '#22c55e',
    stripe: '#fef9c3',
    pants: '#166534',
    shoe: '#f97316',
    skin: '#ffdbac',
    hair: '#3f2a1d',
    style: 'cap',
    capColor: '#facc15',
    badgeBg: '#16a34a',
    badgeBorder: '#14532d'
  },
  {
    id: 'gold',
    name: 'Vàng Dép Lào',
    shirt: '#eab308',
    stripe: '#ffffff',
    pants: '#92400e',
    shoe: '#ef4444',
    skin: '#ffdbac',
    hair: '#1e293b',
    style: 'spiky',
    badgeBg: '#ca8a04',
    badgeBorder: '#713f12'
  },
  {
    id: 'violet',
    name: 'Tím Tiệm Net',
    shirt: '#8b5cf6',
    stripe: '#38bdf8',
    pants: '#312e81',
    shoe: '#f472b6',
    skin: '#ffe0bd',
    hair: '#0f172a',
    style: 'headset',
    badgeBg: '#7c3aed',
    badgeBorder: '#4c1d95'
  }
];

// Quick co-op emotes (keys 1..5 + clickable buttons)
const QUICK_EMOTES = [
  { key: '1', icon: '👆', text: 'Lên đầu tui!' },
  { key: '2', icon: '💪', text: 'Đẩy phụ với!' },
  { key: '3', icon: '🔴', text: 'Giữ nút nha!' },
  { key: '4', icon: '🏃', text: 'Chạy qua đi!' },
  { key: '5', icon: '😂', text: 'Ối dồi ôi!' }
];

// 6 Default zero-setup online rooms (PeerJS WebRTC)
const PEER_ROOM_PREFIX = 'khogame2000-pico-xom-tro-v1-';
const DEFAULT_ROOMS = [
  { id: '1', name: 'Phòng Trọ 1', icon: '🏠', desc: 'Phòng chính xóm trọ' },
  { id: '2', name: 'Phòng Trọ 2', icon: '🩴', desc: 'Hội dép tông Lào' },
  { id: '3', name: 'Phòng Trọ 3', icon: '⚡', desc: 'Team cột điện cao thế' },
  { id: '4', name: 'Phòng Trọ 4', icon: '🎮', desc: 'Tiệm net cỏ 2000' },
  { id: '5', name: 'Phòng Trọ 5', icon: '🐔', desc: 'Biệt đội gà xóm trọ' },
  { id: '6', name: 'Phòng Trọ 6', icon: '👑', desc: 'Hội pro phá đảo 6 màn' }
];

const LINK_COLORS = {
  red:    { fill: '#ef4444', light: '#fca5a5', dark: '#991b1b', glow: 'rgba(239, 68, 68, 0.45)' },
  blue:   { fill: '#3b82f6', light: '#93c5fd', dark: '#1e40af', glow: 'rgba(59, 130, 246, 0.45)' },
  green:  { fill: '#22c55e', light: '#86efac', dark: '#166534', glow: 'rgba(34, 197, 94, 0.45)' },
  orange: { fill: '#f97316', light: '#fdba74', dark: '#9a3412', glow: 'rgba(249, 115, 22, 0.45)' },
  pink:   { fill: '#ec4899', light: '#f9a8d4', dark: '#9d174d', glow: 'rgba(236, 72, 153, 0.5)' },
  cyan:   { fill: '#06b6d4', light: '#67e8f9', dark: '#155e75', glow: 'rgba(6, 182, 212, 0.45)' },
  gold:   { fill: '#eab308', light: '#fef08a', dark: '#854d0e', glow: 'rgba(234, 179, 8, 0.5)' }
};

function getRoomPeerId(roomKey) {
  const clean = String(roomKey || '1').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 14) || '1';
  return PEER_ROOM_PREFIX + clean;
}
