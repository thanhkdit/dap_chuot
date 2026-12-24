'use strict';

/* =========================================================================
   TIỆM BÁNH & TRÀ SỮA XÓM TRỌ — GAME CONFIGURATION, RECIPES, DAYS & LAYOUT
   ========================================================================= */

const VIEW_W = 1200;
const VIEW_H = 720;

const SAVE_KEY = 'kg2000_tiem_banh_v1';

/* ---- 4 MILK TEA FLAVORS ---- */
const TEA_FLAVORS = [
  {
    id: 'brown_sugar',
    name: 'Đường Đen',
    shortName: 'Đường Đen',
    key: '1',
    code: 'Digit1',
    unlockDay: 1,
    price: 26,
    liquidTop: '#e7b57c',
    liquidBot: '#a8642b',
    stripeColor: '#4e260c',
    foamColor: '#fff5e4',
    accent: '#92400e'
  },
  {
    id: 'strawberry',
    name: 'Sữa Dâu',
    shortName: 'Sữa Dâu',
    key: '2',
    code: 'Digit2',
    unlockDay: 1,
    price: 28,
    liquidTop: '#ffb3c6',
    liquidBot: '#ff5c8a',
    stripeColor: '#e11d48',
    foamColor: '#fff0f5',
    accent: '#be185d'
  },
  {
    id: 'matcha',
    name: 'Matcha',
    shortName: 'Matcha',
    key: '3',
    code: 'Digit3',
    unlockDay: 2,
    price: 32,
    liquidTop: '#95d5b2',
    liquidBot: '#2d6a4f',
    stripeColor: '#1b4332',
    foamColor: '#e9f7ef',
    accent: '#15803d'
  },
  {
    id: 'peach',
    name: 'Trà Đào',
    shortName: 'Trà Đào',
    key: '4',
    code: 'Digit4',
    unlockDay: 4,
    price: 34,
    liquidTop: '#fde047',
    liquidBot: '#ea580c',
    stripeColor: '#c2410c',
    foamColor: '#fffbeb',
    accent: '#d97706'
  }
];

/* ---- 4 BOBA / TEA TOPPINGS ---- */
const TEA_TOPPINGS = [
  {
    id: 'boba',
    name: 'Trân Châu',
    shortName: 'Trân Châu',
    key: 'Q',
    code: 'KeyQ',
    unlockDay: 1,
    price: 8,
    color: '#231815',
    badgeBg: '#fde68a'
  },
  {
    id: 'cheese',
    name: 'Kem Cheese',
    shortName: 'Kem Cheese',
    key: 'W',
    code: 'KeyW',
    unlockDay: 1,
    price: 10,
    color: '#fffbeb',
    badgeBg: '#fef08a'
  },
  {
    id: 'peach_jelly',
    name: 'Thạch Đào',
    shortName: 'Thạch Đào',
    key: 'E',
    code: 'KeyE',
    unlockDay: 2,
    price: 9,
    color: '#fb7185',
    badgeBg: '#fecdd3'
  },
  {
    id: 'pudding',
    name: 'Pudding',
    shortName: 'Pudding',
    key: 'R',
    code: 'KeyR',
    unlockDay: 3,
    price: 12,
    color: '#facc15',
    badgeBg: '#fef9c3'
  }
];

/* ---- 5 BAKERY PASTRY TYPES ---- */
const CAKE_TYPES = [
  {
    id: 'cupcake',
    name: 'Cupcake',
    shortName: 'Cupcake',
    key: 'A',
    code: 'KeyA',
    unlockDay: 1,
    price: 26,
    bakeTime: 4.3,
    rawColor: '#fef3c7',
    bakedColor: '#f59e0b',
    crustColor: '#d97706',
    linerColor: '#f472b6'
  },
  {
    id: 'donut',
    name: 'Donut',
    shortName: 'Donut',
    key: 'S',
    code: 'KeyS',
    unlockDay: 1,
    price: 28,
    bakeTime: 4.6,
    rawColor: '#fef0c7',
    bakedColor: '#eab308',
    crustColor: '#b45309',
    linerColor: '#38bdf8'
  },
  {
    id: 'croissant',
    name: 'Sừng Bò',
    shortName: 'Sừng Bò',
    key: 'D',
    code: 'KeyD',
    unlockDay: 2,
    price: 34,
    bakeTime: 5.0,
    rawColor: '#fffbeb',
    bakedColor: '#f59e0b',
    crustColor: '#c2410c',
    linerColor: '#fde047'
  },
  {
    id: 'bong_lan',
    name: 'Bông Lan',
    shortName: 'Bông Lan',
    key: 'F',
    code: 'KeyF',
    unlockDay: 3,
    price: 38,
    bakeTime: 5.4,
    rawColor: '#fef9c3',
    bakedColor: '#fbbf24',
    crustColor: '#d97706',
    linerColor: '#86efac'
  },
  {
    id: 'egg_tart',
    name: 'Tart Trứng',
    shortName: 'Tart Trứng',
    key: 'G',
    code: 'KeyG',
    unlockDay: 4,
    price: 40,
    bakeTime: 4.8,
    rawColor: '#fef3c7',
    bakedColor: '#facc15',
    crustColor: '#b45309',
    linerColor: '#fdba74'
  }
];

/* ---- 4 CAKE GLAZES & TOPPINGS ---- */
const CAKE_TOPPINGS = [
  {
    id: 'choco',
    name: 'Sô-cô-la Cốm',
    shortName: 'Sô-cô-la',
    key: 'Z',
    code: 'KeyZ',
    unlockDay: 1,
    price: 9,
    color: '#5c2d16',
    accent: '#f472b6'
  },
  {
    id: 'strawberry_cream',
    name: 'Kem Dâu Tươi',
    shortName: 'Kem Dâu',
    key: 'X',
    code: 'KeyX',
    unlockDay: 1,
    price: 10,
    color: '#f472b6',
    accent: '#ef4444'
  },
  {
    id: 'cheese_sauce',
    name: 'Phô Mai Chảy',
    shortName: 'Phô Mai',
    key: 'C',
    code: 'KeyC',
    unlockDay: 2,
    price: 11,
    color: '#facc15',
    accent: '#f59e0b'
  },
  {
    id: 'salted_egg',
    name: 'Trứng Muối',
    shortName: 'Trứng Muối',
    key: 'V',
    code: 'KeyV',
    unlockDay: 3,
    price: 14,
    color: '#ea580c',
    accent: '#f97316'
  }
];

/* ---- 6 NEIGHBORHOOD XÓM TRỌ CUSTOMERS ---- */
const CUSTOMER_TYPES = [
  {
    id: 'ty',
    name: 'Tý Tóc Dựng',
    role: 'Khách quen xóm trọ',
    patienceMul: 1.0,
    tipMul: 1.0,
    preferCombo: 0.25,
    isVip: false,
    isCritic: false,
    minDay: 1,
    shirt: '#ff6b2b',
    stripe: '#fde047'
  },
  {
    id: 'be_bong',
    name: 'Bé Bông',
    role: 'Fan cứng Trà Sữa Dâu',
    patienceMul: 1.05,
    tipMul: 1.05,
    preferCombo: 0.3,
    isVip: false,
    isCritic: false,
    minDay: 1,
    shirt: '#ec4899',
    stripe: '#fef08a'
  },
  {
    id: 'ba_tu',
    name: 'Bà Tư Tạp Hóa',
    role: 'Hàng xóm rộng rãi',
    patienceMul: 1.25,
    tipMul: 1.25,
    preferCombo: 0.4,
    isVip: false,
    isCritic: false,
    minDay: 1,
    shirt: '#8b5cf6',
    stripe: '#fde68a'
  },
  {
    id: 'ga_kinh_ram',
    name: 'Gà Kính Râm',
    role: 'Khách VIP vội vã',
    patienceMul: 0.78,
    tipMul: 1.5,
    preferCombo: 0.35,
    isVip: true,
    isCritic: false,
    minDay: 2,
    shirt: '#0f172a',
    stripe: '#38bdf8'
  },
  {
    id: 'shipper',
    name: 'Anh Shipper Xanh',
    role: 'Chốt đơn Combo lớn!',
    patienceMul: 1.12,
    tipMul: 1.38,
    preferCombo: 0.92,
    isVip: true,
    isCritic: false,
    minDay: 3,
    shirt: '#16a34a',
    stripe: '#fef08a'
  },
  {
    id: 'reviewer',
    name: 'Thánh Review 5★',
    role: 'Phục vụ chuẩn = Bật Giờ Vàng!',
    patienceMul: 0.92,
    tipMul: 1.85,
    preferCombo: 0.85,
    isVip: true,
    isCritic: true,
    minDay: 4,
    shirt: '#be123c',
    stripe: '#fde047'
  }
];

/* ---- 7 CAMPAIGN DAYS + DAY 8 ENDLESS ---- */
const DAYS = [
  {
    day: 1,
    title: 'Ngày 1: Khai Trương Xe Trà Sữa',
    shortSub: 'Khai trương',
    duration: 90,
    target1: 150,
    target2: 230,
    target3: 320,
    spawnInterval: 5.8,
    basePatience: 36,
    comboChance: 0.15,
    maxTeaTops: 1,
    maxCakeTops: 1,
    desc: 'Làm quen với vòi rót Trà Sữa (canh Vạch Vàng) và lò nướng Cupcake, Donut nóng hổi!',
    unlocksText: 'Đường Đen • Sữa Dâu • Trân Châu • Kem Cheese • Cupcake • Donut'
  },
  {
    day: 2,
    title: 'Ngày 2: Giờ Tan Tầm Xóm Trọ',
    shortSub: 'Mở Matcha',
    duration: 95,
    target1: 240,
    target2: 340,
    target3: 460,
    spawnInterval: 5.1,
    basePatience: 34,
    comboChance: 0.32,
    maxTeaTops: 2,
    maxCakeTops: 1,
    desc: 'Mở khóa Trà Sữa Matcha, Thạch Đào, Bánh Sừng Bò & Sốt Phô Mai Chảy! Gà Kính Râm ghé quán!',
    unlocksText: 'MỚI: Matcha • Thạch Đào • Bánh Sừng Bò • Phô Mai Chảy'
  },
  {
    day: 3,
    title: 'Ngày 3: Cơn Sốt Trứng Muối',
    shortSub: 'Bông Lan TM',
    duration: 100,
    target1: 340,
    target2: 470,
    target3: 620,
    spawnInterval: 4.6,
    basePatience: 32,
    comboChance: 0.45,
    maxTeaTops: 2,
    maxCakeTops: 2,
    desc: 'Siêu phẩm Bánh Bông Lan Trứng Muối Chà Bông & Pudding Trứng ra lò! Anh Shipper Xanh đặt combo!',
    unlocksText: 'MỚI: Bông Lan • Trứng Muối Chà Bông • Pudding • Anh Shipper'
  },
  {
    day: 4,
    title: 'Ngày 4: Mùa Hè Rực Rỡ',
    shortSub: 'Trà Đào & Tart',
    duration: 105,
    target1: 440,
    target2: 600,
    target3: 780,
    spawnInterval: 4.2,
    basePatience: 31,
    comboChance: 0.52,
    maxTeaTops: 2,
    maxCakeTops: 2,
    desc: 'Mở khóa toàn bộ Thực Đơn: Trà Đào Cam Sả & Tart Trứng Nướng! Thánh Review 5★ bắt đầu ghé thăm!',
    unlocksText: 'MỚI: Trà Đào • Tart Trứng • Thánh Review 5★'
  },
  {
    day: 5,
    title: 'Ngày 5: Giờ Cao Điểm Học Sinh',
    shortSub: 'Full Menu',
    duration: 110,
    target1: 560,
    target2: 740,
    target3: 940,
    spawnInterval: 3.8,
    basePatience: 29.5,
    comboChance: 0.6,
    maxTeaTops: 2,
    maxCakeTops: 2,
    desc: 'Quán kín bàn liên tục! Hãy nâng cấp Lò Nướng 3 ngăn & Máy Lắc Turbo để kịp chốt đơn!',
    unlocksText: 'Đủ 4 Trà • 4 Topping • 5 Bánh • 4 Phủ • Khách VIP đông'
  },
  {
    day: 6,
    title: 'Ngày 6: Thứ Bảy Cháy Đơn',
    shortSub: 'Cháy đơn VIP',
    duration: 115,
    target1: 690,
    target2: 910,
    target3: 1160,
    spawnInterval: 3.4,
    basePatience: 28,
    comboChance: 0.68,
    maxTeaTops: 3,
    maxCakeTops: 2,
    desc: 'Cuối tuần bùng nổ! Trà sữa Full 3 Topping & Bánh Phô Mai Trứng Muối cháy hàng từng phút!',
    unlocksText: 'Trà Sữa Full 3 Topping • Giờ Vàng bùng nổ!'
  },
  {
    day: 7,
    title: 'Ngày 7: Đại Lễ Hội Ẩm Thực',
    shortSub: 'Trùm Cuối ★',
    duration: 120,
    target1: 840,
    target2: 1100,
    target3: 1400,
    spawnInterval: 3.1,
    basePatience: 26.5,
    comboChance: 0.74,
    maxTeaTops: 3,
    maxCakeTops: 2,
    desc: 'Đêm hội lớn nhất xóm trọ! Chinh phục mục tiêu khủng để lên danh hiệu Bếp Trưởng Huyền Thoại!',
    unlocksText: 'Màn Chung Kết • Thử thách tốc độ tay 60FPS!'
  },
  {
    day: 8,
    isEndless: true,
    title: '♾️ Chế Độ Vô Tận (Đua Top)',
    shortSub: '5 Tim • Vô Tận',
    duration: 9999,
    target1: 400,
    target2: 900,
    target3: 1500,
    spawnInterval: 4.3,
    basePatience: 31,
    comboChance: 0.58,
    maxTeaTops: 3,
    maxCakeTops: 2,
    desc: 'Mở sẵn toàn bộ 4 vị Trà Sữa & 5 loại Bánh! Bán không giới hạn thời gian cho tới khi để mất 5 vị khách!',
    unlocksText: '♾️ Mở Full Thực Đơn • Tốc độ tăng dần • Lưu kỷ lục cao nhất'
  }
];

/* ---- 6 UPGRADE SHOP ITEMS ---- */
const UPGRADES = [
  {
    id: 'ovenSpeed',
    icon: '🔥',
    name: 'Lò Nướng Siêu Tốc',
    maxLv: 3,
    costs: [140, 320],
    descs: [
      'Cấp 1: 2 ngăn lò nướng tiêu chuẩn.',
      'Cấp 2: Mở NGĂN LÒ THỨ 3 + nướng nhanh hơn 22%!',
      'Cấp 3: 3 ngăn lò nướng siêu tốc (+44% tốc độ)!'
    ]
  },
  {
    id: 'teaTurbo',
    icon: '🧋',
    name: 'Máy Rót & Lắc Turbo',
    maxLv: 3,
    costs: [130, 300],
    descs: [
      'Cấp 1: Vòi rót chuẩn + 2 khay ly trà sữa.',
      'Cấp 2: Rót nhanh +30%, mở rộng Vạch Vàng cực dễ canh!',
      'Cấp 3: Rót & Lắc siêu nhanh +55%, Vạch Vàng siêu rộng!'
    ]
  },
  {
    id: 'plates',
    icon: '🍽️',
    name: 'Đĩa Trưng Bày Rộng',
    maxLv: 2,
    costs: [160],
    descs: [
      'Cấp 1: 2 đĩa trang trí bánh ngọt.',
      'Cấp 2: Mở ĐĨA BÁNH THỨ 3 để chuẩn bị sẵn nhiều bánh!'
    ]
  },
  {
    id: 'antiBurn',
    icon: '🛡️',
    name: 'Lò Chống Khét Thông Minh',
    maxLv: 3,
    costs: [120, 260],
    descs: [
      'Cấp 1: Thời gian giữ nóng trước khi cháy ở mức chuẩn.',
      'Cấp 2: Vùng Vàng Ruộm & chống khét lâu hơn +45%!',
      'Cấp 3: Chống khét siêu bền +95%, nướng nhàn tênh!'
    ]
  },
  {
    id: 'cafeVibe',
    icon: '🎶',
    name: 'Loa Chill & Quạt Mát',
    maxLv: 3,
    costs: [150, 340],
    descs: [
      'Cấp 1: Không gian quán ấm cúng cơ bản.',
      'Cấp 2: Khách kiên nhẫn +20%, tiền Tip +18%!',
      'Cấp 3: Khách siêu vui tính (+40% kiên nhẫn, +38% Tip)!'
    ]
  },
  {
    id: 'candyJar',
    icon: '🍭',
    name: 'Hũ Kẹo Dỗ Khách VIP',
    maxLv: 3,
    costs: [110, 240],
    descs: [
      'Cấp 1: 2 viên Kẹo Dỗ miễn phí mỗi ca bán hàng.',
      'Cấp 2: 4 viên Kẹo Dỗ/ca + hồi 55% kiên nhẫn!',
      'Cấp 3: 6 viên Kẹo Dỗ/ca + hồi 75% kiên nhẫn + tăng Giờ Vàng!'
    ]
  }
];

/* ---- SINGLE SOURCE OF TRUTH: INTERACTIVE HITBOX LAYOUT (1200 x 720) ---- */
const LAYOUT = {
  counterY: 256,
  counterH: 40,
  workbenchY: 296,

  // 3 Customer seats along top counter
  seats: [
    { idx: 0, charX: 152, charY: 256, bubbleX: 288, bubbleY: 146, dropRect: { x: 64, y: 58, w: 306, h: 224 } },
    { idx: 1, charX: 494, charY: 256, bubbleX: 630, bubbleY: 146, dropRect: { x: 406, y: 58, w: 306, h: 224 } },
    { idx: 2, charX: 836, charY: 256, bubbleX: 972, bubbleY: 146, dropRect: { x: 748, y: 58, w: 306, h: 224 } }
  ],

  // Right counter register, Maneki-Neko & Candy Jar
  registerCenter: { x: 1134, y: 120 },
  candyBtn: { x: 1086, y: 174, w: 100, h: 80 },
  bellBtn:  { x: 1086, y: 96,  w: 100, h: 68 },

  // LEFT STATION: MILK TEA BAR (x: 16..584)
  teaPanel: { x: 16, y: 304, w: 568, h: 408 },
  teaTaps: [
    { x: 28,  y: 342, w: 128, h: 102 },
    { x: 166, y: 342, w: 128, h: 102 },
    { x: 304, y: 342, w: 128, h: 102 },
    { x: 442, y: 342, w: 128, h: 102 }
  ],
  drinkSlots: [
    { x: 34,  y: 458, w: 186, h: 148, cx: 127, cy: 534 },
    { x: 230, y: 458, w: 186, h: 148, cx: 323, cy: 534 }
  ],
  sealBtn:      { x: 428, y: 460, w: 144, h: 84 },
  teaTrashBtn:  { x: 428, y: 552, w: 144, h: 52 },
  teaTopBtns: [
    { x: 28,  y: 618, w: 128, h: 84 },
    { x: 166, y: 618, w: 128, h: 84 },
    { x: 304, y: 618, w: 128, h: 84 },
    { x: 442, y: 618, w: 128, h: 84 }
  ],

  // RIGHT STATION: BAKERY OVEN & DECORATING COUNTER (x: 600..1184)
  cakePanel: { x: 600, y: 304, w: 584, h: 408 },
  doughBtns: [
    { x: 612,  y: 342, w: 106, h: 98 },
    { x: 726,  y: 342, w: 106, h: 98 },
    { x: 840,  y: 342, w: 106, h: 98 },
    { x: 954,  y: 342, w: 106, h: 98 },
    { x: 1068, y: 342, w: 106, h: 98 }
  ],
  ovenBox:      { x: 612, y: 452, w: 266, h: 156 },
  plateBox:     { x: 888, y: 452, w: 286, h: 156 },
  cakeTrashBtn: { x: 1118, y: 558, w: 52,  h: 44 },
  cakeTopBtns: [
    { x: 612,  y: 618, w: 134, h: 84 },
    { x: 754,  y: 618, w: 134, h: 84 },
    { x: 896,  y: 618, w: 134, h: 84 },
    { x: 1038, y: 618, w: 134, h: 84 }
  ]
};

function getTeaById(id) {
  for (let i = 0; i < TEA_FLAVORS.length; i++) if (TEA_FLAVORS[i].id === id) return TEA_FLAVORS[i];
  return TEA_FLAVORS[0];
}
function getTeaTopById(id) {
  for (let i = 0; i < TEA_TOPPINGS.length; i++) if (TEA_TOPPINGS[i].id === id) return TEA_TOPPINGS[i];
  return TEA_TOPPINGS[0];
}
function getCakeById(id) {
  for (let i = 0; i < CAKE_TYPES.length; i++) if (CAKE_TYPES[i].id === id) return CAKE_TYPES[i];
  return CAKE_TYPES[0];
}
function getCakeTopById(id) {
  for (let i = 0; i < CAKE_TOPPINGS.length; i++) if (CAKE_TOPPINGS[i].id === id) return CAKE_TOPPINGS[i];
  return CAKE_TOPPINGS[0];
}
function getCustomerType(id) {
  for (let i = 0; i < CUSTOMER_TYPES.length; i++) if (CUSTOMER_TYPES[i].id === id) return CUSTOMER_TYPES[i];
  return CUSTOMER_TYPES[0];
}

function getOvenSlotRects(slotCount) {
  const box = LAYOUT.ovenBox;
  const padX = 12;
  const gap = slotCount === 3 ? 6 : 12;
  const innerY = box.y + 30;
  const innerH = box.h - 40;
  const slotW = Math.floor((box.w - padX * 2 - gap * (slotCount - 1)) / slotCount);
  const rects = [];
  for (let i = 0; i < slotCount; i++) {
    const x = box.x + padX + i * (slotW + gap);
    rects.push({ x: x, y: innerY, w: slotW, h: innerH, cx: x + slotW * 0.5, cy: innerY + innerH * 0.5 });
  }
  return rects;
}

function getPlateSlotRects(plateCount) {
  const box = LAYOUT.plateBox;
  const padX = 10;
  const usableW = box.w - 60; // keep right-bottom corner tidy for trash icon or full width on top
  const gap = plateCount === 3 ? 6 : 12;
  const innerY = box.y + 32;
  const innerH = box.h - 44;
  // Use full width for plates, place compact trash button at top-right header of plateBox!
  const fullW = box.w - padX * 2;
  const slotW = Math.floor((fullW - gap * (plateCount - 1)) / plateCount);
  const rects = [];
  for (let i = 0; i < plateCount; i++) {
    const x = box.x + padX + i * (slotW + gap);
    rects.push({ x: x, y: innerY, w: slotW, h: innerH, cx: x + slotW * 0.5, cy: innerY + innerH * 0.52 });
  }
  return rects;
}

// Re-anchor compact Cake Trash button cleanly in the Plate header bar so it never blocks 3rd plate!
LAYOUT.cakeTrashBtn = { x: 1110, y: 455, w: 58, h: 24 };
