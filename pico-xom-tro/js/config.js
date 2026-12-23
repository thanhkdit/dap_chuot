'use strict';

/* =========================================================================
   PICO XÓM TRỌ — CONFIG, PHYSICS CONSTANTS, SKINS, EMOTES & ROOMS
   ========================================================================= */
const WORLD_W = 1280;
const WORLD_H = 640;
const TILE = 40;

// Physics constants (HARDCORE TUNED — razor-sharp timing, zero hand-holding!)
const FIXED_DT = 1 / 60;
const PW = 30;               // Player hitbox width
const PH = 42;               // Player hitbox height
const MOVE_SPEED = 240;      // px/s horizontal walk
const PUSH_SPEED = 104;      // px/s heavy crate push (heavier & tensely paced!)
const GRAVITY = 1480;        // px/s^2
const JUMP_VEL = -558;       // Max solo jump = 100.6px (clears 80px, blocks 120px)
const SPRING_VEL = -795;     // Max spring bounce = 213.5 px
const MAX_FALL = 880;
const COYOTE_TIME = 0.055;   // Tight hardcore coyote window!
const JUMP_BUFFER = 0.075;   // Tight hardcore jump buffer!

// Ultra-slippery soapy ice floor physics!
const ICE_ACCEL = 430;
const ICE_DECEL = 88;

// Global Hardcore Hazard Multipliers
const CRUMBLE_BREAK_SEC = 0.52;   // Crumbles fast — zero hesitation!
const CRUMBLE_RESPAWN_SEC = 2.85;
const ZAP_TELEGRAPH_SEC = 0.28;   // Split-second warning!
const MOVER_SPEED_MULT = 1.38;    // Faster patrol orbs & electric chickens!
const ZAP_CYCLE_MULT = 0.78;      // Faster pulse-zap cadence!
const ZAP_ON_MULT = 1.12;         // Longer active electric arc!
const CONVEYOR_MULT = 1.32;       // Stronger opposing conveyor belts!
const ELEVATOR_DOCK_SEC = 0.75;   // Shorter wait before dropping/returning!

// 3 Worlds (6 stages each = 18 total stages!)
const WORLDS_META = [
  { id: 0, code: 'KHU 1', name: 'Xóm Trọ Khắc Nghiệt', icon: '🏠', color: '#22c55e', accent: '#dcfce7', desc: 'Màn 1–6' },
  { id: 1, code: 'KHU 2', name: 'Phố Xá Tử Thần',    icon: '⚡', color: '#0ea5e9', accent: '#e0f2fe', desc: 'Màn 7–12' },
  { id: 2, code: 'KHU 3', name: 'Địa Ngục Cao Thủ',    icon: '👑', color: '#f59e0b', accent: '#fef3c7', desc: 'Màn 13–18' }
];

// Tighter elastic rope settings (Levels 4, 12, 17)
const ROPE_LEN_2P = 164;
const ROPE_LEN_3P = 156;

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

// Quick co-op emotes (no puzzle spoilers!)
const QUICK_EMOTES = [
  { key: '1', icon: '⚡', text: 'Nhanh lên!' },
  { key: '2', icon: '💀', text: 'Coi chừng!' },
  { key: '3', icon: '🏃', text: 'Đợi với!' },
  { key: '4', icon: '🔥', text: 'Gắt quá!' },
  { key: '5', icon: '😂', text: 'Oẳng rồi!' }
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
