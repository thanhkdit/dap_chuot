'use strict';

/* =======================================================================
   2. DIFFICULTY PRESETS (HIGH DIFFICULTY BY DESIGN!) & CONSTANTS
   ======================================================================= */
const W = 900;
const H = 620;
const MAX_STAGES = 35;
const BEST_KEY = 'ban_ga_xom_tro_2000_best_v1';
const UNLOCKED_KEY = 'ban_ga_xom_tro_2000_unlocked_v2';

const CHAPTERS = [
  { id: 1, short: '🌙 C1: Xóm Trọ',  name: 'CHƯƠNG 1: XÓM TRỌ ĐÊM HÈ',             sky: ['#071430', '#102b63', '#1d4ed8'] },
  { id: 2, short: '⚡ C2: Cao Thế',  name: 'CHƯƠNG 2: TRẠM BIẾN ÁP CAO THẾ',       sky: ['#0c0829', '#1e3a8a', '#0284c7'] },
  { id: 3, short: '🏮 C3: Chợ Đêm',  name: 'CHƯƠNG 3: CHỢ ĐÊM TẠP HÓA BÀ TƯ',      sky: ['#2e1065', '#9d174d', '#ea580c'] },
  { id: 4, short: '🌌 C4: Vũ Trụ',   name: 'CHƯƠNG 4: VŨ TRỤ GÀ ĐỊA NGỤC',         sky: ['#050518', '#1e1b4b', '#581c87'] },
  { id: 5, short: '🌋 C5: Lò Nướng', name: 'CHƯƠNG 5: LÒ NƯỚNG THAN HOA QUÁN NHẬU', sky: ['#1c0904', '#7c2d12', '#ea580c'] },
  { id: 6, short: '❄️ C6: Tủ Lạnh',  name: 'CHƯƠNG 6: TỦ LẠNH ĐÔNG ĐÁ BÀ CHỦ TRỌ', sky: ['#04182b', '#0c4a6e', '#0284c7'] },
  { id: 7, short: '👑 C7: Thiên Hà', name: 'CHƯƠNG 7: THIÊN HÀ GÀ ĐẠI ĐẾ',         sky: ['#0b021d', '#3b0764', '#be185d'] }
];

function getChapterForStage(stageNum) {
  return Math.min(7, Math.max(1, Math.ceil(stageNum / 5)));
}

const STAGES_META = {
  1:  { tag: 'Đổ bộ',     title: 'MÀN 1: GÀ XÓM TRỌ ĐỔ BỘ',               sub: 'Coi chừng Gà Kính Râm & Gà Đau Bụng thả bom shit tách 3!' },
  2:  { tag: 'Ninja',     title: 'MÀN 2: GÀ NINJA & VUNG NỒI BAY',         sub: 'Né phi tiêu Gà Ninja, Gà Trích Điện & Nắp Vung bay ngang!' },
  3:  { tag: 'BOSS 1',    title: 'MÀN 3: BOSS — GÀ MÁY NỒI CƠM!',          sub: 'MINI-BOSS CHƯƠNG 1 — Né Ổ Điện Chập Cháy & tia sét dọc!', isBoss: true },
  4:  { tag: 'Mưa rác',   title: 'MÀN 4: GIÁP NỒI & MƯA BÊ TÔNG',          sub: 'Hàng rào Gà Giáp Nồi kèm Bê Tông & Thùng Phuy Rác rơi!' },
  5:  { tag: 'TRÙM C1',   title: 'MÀN 5: BOSS CHƯƠNG 1 — ĐẠI CA GÀ!',      sub: 'ĐẠI CA GÀ TRỐNG XÓM TRỌ 3 pha cực gắt!', isBoss: true },

  6:  { tag: 'Cao áp',    title: 'MÀN 6: TRẠM BIẾN ÁP NỔI DẬY',            sub: 'Đội hình chữ V Gà Trích Điện + Cyborg & mưa Ổ Điện!' },
  7:  { tag: 'Cắt chéo',  title: 'MÀN 7: ĐƯỜNG DÂY NINJA ĐỘT KÍCH',        sub: 'Gà Ninja, Gà Pháo Hoa Cảm Tử & Nắp Vung tốc độ cao!' },
  8:  { tag: 'BOSS 2',    title: 'MÀN 8: BOSS — GÀ CỘT ĐIỆN CAO THẾ!',     sub: 'MINI-BOSS CHƯƠNG 2 — Né Song Tia Sét & quạt 5 tia điện!', isBoss: true },
  9:  { tag: 'Vòng xoáy', title: 'MÀN 9: BÃO XOÁY CAO ÁP',                 sub: 'Vòng xoáy kép Gà Trích Điện, Cyborg & Giáp Nồi!' },
  10: { tag: 'TRÙM C2',   title: 'MÀN 10: BOSS CHƯƠNG 2 — TRÙM BIẾN ÁP!',  sub: 'MÁY PHÁT ĐIỆN GÀ KHỔNG LỒ — Lồng sét 3 tia siêu gắt!', isBoss: true },

  11: { tag: 'Chợ đêm',   title: 'MÀN 11: HỖN CHIẾN TẠP HÓA BÀ TƯ',        sub: 'Gà Đau Bụng & Giáp Nồi thả mưa bom shit + Thùng Phuy Rác!' },
  12: { tag: 'Pháo đài',  title: 'MÀN 12: TƯỜNG THÉP KHIÊN NỒI & CYBORG',  sub: 'Gà Khiên Nồi chắn phía trước cho Gà Cyborg bắn laser đỏ!' },
  13: { tag: 'BOSS 3',    title: 'MÀN 13: BOSS — NỒI LẨU GÀ BÀ TƯ!',       sub: 'MINI-BOSS CHƯƠNG 3 — Mưa Bom Shit tách 3 & phi tiêu chéo!', isBoss: true },
  14: { tag: 'Kim cương', title: 'MÀN 14: ĐỘI HÌNH KIM CƯƠNG ĐỦ MÓN',      sub: 'Hội tụ đủ mặt anh tài gà xóm trọ & đủ 4 chướng ngại!' },
  15: { tag: 'TRÙM C3',   title: 'MÀN 15: BOSS CHƯƠNG 3 — NHẪN GIẢ GÀ!',   sub: 'NHẪN GIẢ GÀ ĐỎ ĐẠI CA — Lao chém siêu tốc & bão phi tiêu!', isBoss: true },

  16: { tag: 'Vũ trụ',    title: 'MÀN 16: CỔNG KHÔNG GIAN GÀ ĐIÊN',        sub: 'Bão vòng xoáy 32 Gà Tinh Nhuệ ngoài vũ trụ!' },
  17: { tag: 'Gọng kìm',  title: 'MÀN 17: GỌNG KÌM CYBORG ĐỊA NGỤC',       sub: 'Hai cánh Gà Cyborg, Khiên Nồi & Phù Thủy ép góc!' },
  18: { tag: 'BOSS 4',    title: 'MÀN 18: BOSS — PHÁO ĐÀI TRỨNG THÉP!',    sub: 'MINI-BOSS CHƯƠNG 4 — Đại pháo đôi + Lồng sét 3 tia!', isBoss: true },
  19: { tag: 'Cửa ải',    title: 'MÀN 19: CẬN VỆ HOÀNG ĐẾ GÀ',             sub: '36 chiến binh tinh nhuệ trấn giữ cổng Hoàng Đế!' },
  20: { tag: 'TRÙM C4',   title: 'MÀN 20: BOSS CHƯƠNG 4 — HOÀNG ĐẾ GÀ!',   sub: 'ĐẠI CHIẾN 3 PHA — Lồng sét, Đại pháo đôi & Đòn Lao Tới!', isBoss: true },

  21: { tag: 'Than hồng', title: 'MÀN 21: QUÁN NHẬU ĐÊM BỐC LỬA',          sub: 'Ra mắt Gà Phun Lửa Ớt Hiểm ném cầu lửa rực trời!' },
  22: { tag: 'Băng lửa',  title: 'MÀN 22: BĂNG LỬA GIAO TRANH',            sub: 'Gà Phun Lửa kết hợp Gà Băng Giá bắn tinh thể tách 4 mảnh!' },
  23: { tag: 'BOSS 5',    title: 'MÀN 23: BOSS — LÒ NƯỚNG GÀ THAN HOA!',   sub: 'MINI-BOSS CHƯƠNG 5 — Quạt cầu lửa, mưa than & Gà Phun Lửa!', isBoss: true },
  24: { tag: 'Cảm tử',    title: 'MÀN 24: BÃO BẾP THAN & GÀ CẢM TỬ',       sub: 'Gà Pháo Hoa Cảm Tử lao xuống nổ 4 tia + Gà Khiên Nồi che chắn!' },
  25: { tag: 'TRÙM C5',   title: 'MÀN 25: BOSS CHƯƠNG 5 — VUA MUỐI ỚT!',   sub: 'VUA GÀ NƯỚNG MUỐI ỚT — Bão lửa xoáy, Lồng Sét & Lao Bốc Cháy!', isBoss: true },

  26: { tag: 'Đông đá',   title: 'MÀN 26: NGĂN ĐÁ TỦ LẠNH BUNG NẮP',       sub: 'Đội hình Bông Tuyết Gà Băng Giá & Gà Khiên Nồi phản quang!' },
  27: { tag: 'Khiên sắt', title: 'MÀN 27: ĐỘI QUÂN KHIÊN GƯƠNG & SÉT',     sub: 'Tường Gà Khiên Nồi bảo vệ Gà Cyborg & Gà Phù Thủy!' },
  28: { tag: 'BOSS 6',    title: 'MÀN 28: BOSS — TỦ LẠNH GÀ ĐÔNG ĐÁ!',     sub: 'MINI-BOSS CHƯƠNG 6 — Mưa tinh thể băng tách 4 & tia đông lạnh!', isBoss: true },
  29: { tag: 'Bão tuyết', title: 'MÀN 29: BÃO TUYẾT 36 GÀ NGĂN ĐÁ',        sub: 'Vòng xoáy kép Gà Băng Giá, Gà Cảm Tử & Gà Cyborg siêu tốc!' },
  30: { tag: 'TRÙM C6',   title: 'MÀN 30: BOSS CHƯƠNG 6 — NỮ HOÀNG KEM!',  sub: 'NỮ HOÀNG GÀ BĂNG GIÁ — Quạt băng 7 hướng & Lồng Sét Băng 3 tia!', isBoss: true },

  31: { tag: 'Thiên hà',  title: 'MÀN 31: CỔNG THIÊN HÀ 12 LOẠI GÀ',       sub: 'Đội hình Mũi Tên tổng hợp đủ 12 loại gà xóm trọ!' },
  32: { tag: 'Tổng lực',  title: 'MÀN 32: ĐẠI ĐỘI CẢM TỬ & PHÙ THỦY',      sub: 'Cẩn thận Gà Phù Thủy giảm đạn kèm Gà Cảm Tử & Gà Phun Lửa!' },
  33: { tag: 'BOSS 7',    title: 'MÀN 33: BOSS — CHIẾN HẠM NỒI CƠM!',      sub: 'MINI-BOSS CHƯƠNG 7 — Pháo 3 nòng, Lồng Sét & Hộ vệ Khiên Nồi!', isBoss: true },
  34: { tag: 'Thập diện', title: 'MÀN 34: THẬP DIỆN MAI PHỤC — 40 GÀ!',    sub: 'Cửa ải cuối cùng — Vòng xoáy 40 chiến binh tinh nhuệ nhất!' },
  35: { tag: 'ĐẠI ĐẾ',    title: 'MÀN 35: TRÙM CUỐI — GÀ ĐẠI ĐẾ VÔ CỰC!',  sub: 'TRẬN ĐẠI CHIẾN TỐI THƯỢNG — Bão Băng-Lửa-Laser & Lao Vô Cực!', isBoss: true }
};

const WEAPON_META = {
  spread:      { icon: '🔴', label: 'TỎA',      color: '#ef4444', boxBg: '#ef4444', sym: '★' },
  laser:       { icon: '🔵', label: 'LASER',    color: '#38bdf8', boxBg: '#0ea5e9', sym: '║' },
  plasma:      { icon: '🟣', label: 'PLASMA',   color: '#c084fc', boxBg: '#9333ea', sym: '◉' },
  homing:      { icon: '🟢', label: 'ĐUỔI',     color: '#4ade80', boxBg: '#16a34a', sym: '▲' },
  sandal_shot: { icon: '🟡', label: 'DÉP XOÁY', color: '#facc15', boxBg: '#eab308', sym: '🩴' },
  lightning:   { icon: '⚡', label: 'SÉT LAN',  color: '#67e8f9', boxBg: '#0891b2', sym: '⚡' },
  flame:       { icon: '🔥', label: 'CẦU LỬA',  color: '#fb923c', boxBg: '#ea580c', sym: '🔥' },
  boomerang:   { icon: '💿', label: 'ĐĨA VCD',  color: '#f472b6', boxBg: '#db2777', sym: '💿' }
};
const WEAPON_KEYS = ['spread', 'laser', 'plasma', 'homing', 'sandal_shot', 'lightning', 'flame', 'boomerang'];

const DIFFICULTIES = {
  easy: {
    label: 'VỪA',
    hpMult: 0.72,
    fireRateMult: 0.62,
    bulletSpeedMult: 0.76,
    diveFreq: 0.52,
    scoreMult: 1.0
  },
  hard: {
    label: 'GẮT',
    hpMult: 0.95,
    fireRateMult: 0.9,
    bulletSpeedMult: 0.92,
    diveFreq: 0.82,
    scoreMult: 1.3
  },
  insane: {
    label: 'SIÊU GẮT',
    hpMult: 1.25,
    fireRateMult: 1.22,
    bulletSpeedMult: 1.08,
    diveFreq: 1.2,
    scoreMult: 1.7
  }
};
