'use strict';

/* =========================================================================
   KHU VƯỜN TRÊN MÂY — GAME CONFIGURATION & BALANCED DATA
   10 Flowers, 6 Pots (+5 Enchant), 5 Cloud Floors, 2 Craft Machines,
   10 Recipes, Dynamic Weather, Sky Critters, Balloon Orders & 12 Quests
   ========================================================================= */
const KVTM_CONFIG = (function () {
  const SAVE_KEY = 'kvtm_xom_tro_save_v1';

  // Virtual canvas coordinate space (scales cleanly with HiDPI clamp <= 2)
  const WORLD = {
    W: 1120,
    H: 660,
    FLOOR_SPACING: 320,  // vertical world distance between adjacent cloud floors
    SLOTS_PER_FLOOR: 6
  };

  // EXP thresholds to level up (Lv1 -> Lv15+)
  const LEVEL_EXP = [
    0,    // index 0 unused
    80,   // Lv 1 -> 2
    150,  // Lv 2 -> 3
    240,  // Lv 3 -> 4
    360,  // Lv 4 -> 5
    520,  // Lv 5 -> 6
    720,  // Lv 6 -> 7
    960,  // Lv 7 -> 8
    1250, // Lv 8 -> 9
    1600, // Lv 9 -> 10
    2050, // Lv 10 -> 11
    2600, // Lv 11 -> 12
    3300, // Lv 12 -> 13
    4100, // Lv 13 -> 14
    5000  // Lv 14 -> 15
  ];

  // 5 Cloud Floors along the Giant Beanstalk
  const FLOORS = [
    {
      index: 0,
      name: 'Mây Bông Gòn',
      unlockLevel: 1,
      unlockCost: 0,
      speedBonus: 0,
      goldBonus: 0,
      expBonus: 0,
      doubleChance: 0,
      cloudTop: '#ffffff',
      cloudMid: '#e8f6ff',
      cloudBot: '#b6dbf7',
      accent: '#38bdf8',
      desc: 'Tầng mây khởi đầu ấm áp, bồng bềnh như kẹo bông.'
    },
    {
      index: 1,
      name: 'Mây Cầu Vồng',
      unlockLevel: 2,
      unlockCost: 420,
      speedBonus: 0.08,
      goldBonus: 0.05,
      expBonus: 0.05,
      doubleChance: 0.04,
      cloudTop: '#fff7fb',
      cloudMid: '#fde7f3',
      cloudBot: '#d8b4fe',
      accent: '#ec4899',
      desc: '+8% tốc độ lớn & +5% Vàng/EXP cho mọi chậu tầng 2.'
    },
    {
      index: 2,
      name: 'Mây Hoàng Kim',
      unlockLevel: 4,
      unlockCost: 1150,
      speedBonus: 0.12,
      goldBonus: 0.14,
      expBonus: 0.08,
      doubleChance: 0.08,
      cloudTop: '#fffef0',
      cloudMid: '#fef08a',
      cloudBot: '#f59e0b',
      accent: '#f59e0b',
      desc: '+12% tốc độ lớn & +14% giá trị hoa tầng 3.'
    },
    {
      index: 3,
      name: 'Mây Ngân Hà',
      unlockLevel: 6,
      unlockCost: 2600,
      speedBonus: 0.16,
      goldBonus: 0.2,
      expBonus: 0.18,
      doubleChance: 0.12,
      cloudTop: '#f5f3ff',
      cloudMid: '#c4b5fd',
      cloudBot: '#6366f1',
      accent: '#8b5cf6',
      desc: '+16% tốc độ, +20% Vàng & +18% EXP lấp lánh ánh sao.'
    },
    {
      index: 4,
      name: 'Mây Thần Tiên',
      unlockLevel: 8,
      unlockCost: 5200,
      speedBonus: 0.24,
      goldBonus: 0.3,
      expBonus: 0.25,
      doubleChance: 0.2,
      cloudTop: '#ecfeff',
      cloudMid: '#a5f3fc',
      cloudBot: '#14b8a6',
      accent: '#14b8a6',
      desc: 'Đỉnh cao trên mây: +24% tốc độ, +30% Vàng & 20% Bội Thu x2!'
    }
  ];

  // 10 Distinct Cloud Flowers & Fruits (each custom-drawn across 4 growth stages)
  const FLOWERS = [
    {
      id: 'daisy',
      name: 'Hoa Cúc Vàng',
      icon: '🌼',
      unlockLevel: 1,
      seedCost: 15,
      growTime: 12,
      yieldBase: 2,
      sellPrice: 20,
      exp: 10,
      petal: '#fde047',
      petal2: '#facc15',
      center: '#ea580c',
      stem: '#22c55e',
      style: 'daisy',
      desc: 'Nở nhanh chỉ 12 giây, rất hay cần cho Trà Cúc & đơn hàng đầu.'
    },
    {
      id: 'rose',
      name: 'Hoa Hồng Đỏ',
      icon: '🌹',
      unlockLevel: 1,
      seedCost: 30,
      growTime: 18,
      yieldBase: 2,
      sellPrice: 34,
      exp: 16,
      petal: '#ef4444',
      petal2: '#fb7185',
      center: '#991b1b',
      stem: '#16a34a',
      style: 'rose',
      desc: 'Biểu tượng kinh điển của Khu Vườn Trên Mây, thơm nồng nàn.'
    },
    {
      id: 'sunflower',
      name: 'Hướng Dương',
      icon: '🌻',
      unlockLevel: 2,
      seedCost: 55,
      growTime: 24,
      yieldBase: 2,
      sellPrice: 56,
      exp: 24,
      petal: '#fbbf24',
      petal2: '#f59e0b',
      center: '#713f12',
      stem: '#15803d',
      style: 'sunflower',
      desc: 'Bông lớn rực rỡ hướng theo mặt trời, nhiều Vàng & EXP.'
    },
    {
      id: 'tulip',
      name: 'Tulip Tím Mộng',
      icon: '🌷',
      unlockLevel: 2,
      seedCost: 80,
      growTime: 28,
      yieldBase: 2,
      sellPrice: 78,
      exp: 32,
      petal: '#c084fc',
      petal2: '#a855f7',
      center: '#fef08a',
      stem: '#22c55e',
      style: 'tulip',
      desc: 'Cánh hoa chụm kiêu sa, nguyên liệu vàng cho Nước Hoa Tulip.'
    },
    {
      id: 'strawberry',
      name: 'Dâu Tây Mây',
      icon: '🍓',
      unlockLevel: 3,
      seedCost: 110,
      growTime: 32,
      yieldBase: 3,
      sellPrice: 72,
      exp: 40,
      petal: '#f43f5e',
      petal2: '#fda4af',
      center: '#fef08a',
      stem: '#16a34a',
      style: 'strawberry',
      desc: 'Trĩu 3 trái chín mọng ngọt lịm, chế Mứt Dâu siêu lời!'
    },
    {
      id: 'lavender',
      name: 'Oải Hương Tím',
      icon: '🪻',
      unlockLevel: 4,
      seedCost: 155,
      growTime: 38,
      yieldBase: 2,
      sellPrice: 145,
      exp: 52,
      petal: '#818cf8',
      petal2: '#6366f1',
      center: '#e0e7ff',
      stem: '#15803d',
      style: 'lavender',
      desc: 'Tỏa hương thơm thư giãn xua tan căng thẳng, ép Túi Thơm cực đắt.'
    },
    {
      id: 'lotus',
      name: 'Hoa Sen Hồng',
      icon: '🪷',
      unlockLevel: 5,
      seedCost: 215,
      growTime: 44,
      yieldBase: 2,
      sellPrice: 198,
      exp: 68,
      petal: '#f472b6',
      petal2: '#fbcfe8',
      center: '#facc15',
      stem: '#10b981',
      style: 'lotus',
      desc: 'Quốc hoa thanh khiết tỏa sáng trên mây, làm Trà Sen Hoàng Cung.'
    },
    {
      id: 'orange',
      name: 'Cam Mật Xóm Trọ',
      icon: '🍊',
      unlockLevel: 6,
      seedCost: 290,
      growTime: 50,
      yieldBase: 3,
      sellPrice: 185,
      exp: 84,
      petal: '#fb923c',
      petal2: '#fdba74',
      center: '#ea580c',
      stem: '#15803d',
      style: 'orange',
      desc: 'Cây cam lùn sai trĩu 3 quả vàng ươm mọng nước!'
    },
    {
      id: 'sakura',
      name: 'Anh Đào Trên Mây',
      icon: '🌸',
      unlockLevel: 7,
      seedCost: 400,
      growTime: 58,
      yieldBase: 3,
      sellPrice: 255,
      exp: 108,
      petal: '#f9a8d4',
      petal2: '#fce7f3',
      center: '#be185d',
      stem: '#78350f',
      style: 'sakura',
      desc: 'Tán anh đào rụng cánh hồng bay phấp phới đầy thơ mộng.'
    },
    {
      id: 'moonflower',
      name: 'Tuyết Liên Trăng Vàng',
      icon: '🌟',
      unlockLevel: 9,
      seedCost: 620,
      growTime: 68,
      yieldBase: 3,
      sellPrice: 410,
      exp: 155,
      petal: '#38bdf8',
      petal2: '#fef08a',
      center: '#ffffff',
      stem: '#0ea5e9',
      style: 'moonflower',
      desc: 'Loài hoa thần thoại phát sáng cầu vồng, giá trị bạc triệu!'
    }
  ];

  // 6 Pot Tiers (custom vector artwork + aura when enchanted +1..+5)
  const POTS = [
    {
      id: 'clay',
      name: 'Chậu Đất Nung',
      icon: '🪴',
      unlockLevel: 1,
      cost: 80,
      speedBonus: 0,
      goldBonus: 0,
      expBonus: 0,
      doubleChance: 0,
      bodyTop: '#e07a47',
      bodyBot: '#a84b24',
      rim: '#f59e6c',
      pattern: 'classic',
      desc: 'Chậu đất mộc mạc bền bỉ, tặng sẵn khi mở tầng mây.'
    },
    {
      id: 'porcelain',
      name: 'Chậu Sứ Xanh',
      icon: '🏺',
      unlockLevel: 1,
      cost: 220,
      speedBonus: 0.12,
      goldBonus: 0.12,
      expBonus: 0.08,
      doubleChance: 0.04,
      bodyTop: '#e0f2fe',
      bodyBot: '#7dd3fc',
      rim: '#38bdf8',
      pattern: 'wave',
      desc: '-12% thời gian lớn, +12% Vàng & +8% EXP hoa.'
    },
    {
      id: 'luckycat',
      name: 'Chậu Mèo Thần Tài',
      icon: '🐱',
      unlockLevel: 2,
      cost: 550,
      speedBonus: 0.2,
      goldBonus: 0.25,
      expBonus: 0.15,
      doubleChance: 0.08,
      bodyTop: '#fff7ed',
      bodyBot: '#fed7aa',
      rim: '#ef4444',
      pattern: 'cat',
      desc: 'Mèo vẫy tay hút lộc: +20% tốc độ, +25% Vàng, 8% Bội Thu x2!'
    },
    {
      id: 'crystal',
      name: 'Chậu Pha Lê Tuyết',
      icon: '💎',
      unlockLevel: 4,
      cost: 1350,
      speedBonus: 0.28,
      goldBonus: 0.4,
      expBonus: 0.25,
      doubleChance: 0.14,
      bodyTop: '#cffafe',
      bodyBot: '#22d3ee',
      rim: '#a5f3fc',
      pattern: 'crystal',
      desc: 'Lấp lánh tinh thể băng: +28% tốc độ, +40% Vàng, +25% EXP.'
    },
    {
      id: 'dragon',
      name: 'Chậu Hoàng Kim Rồng',
      icon: '🐉',
      unlockLevel: 6,
      cost: 3200,
      speedBonus: 0.36,
      goldBonus: 0.62,
      expBonus: 0.4,
      doubleChance: 0.22,
      bodyTop: '#fef08a',
      bodyBot: '#d97706',
      rim: '#fbbf24',
      pattern: 'dragon',
      desc: 'Chậu vàng ròng chạm rồng: +36% tốc độ, +62% Vàng, 22% Bội Thu!'
    },
    {
      id: 'rainbow',
      name: 'Chậu Mây Cầu Vồng',
      icon: '🌈',
      unlockLevel: 8,
      cost: 6800,
      speedBonus: 0.46,
      goldBonus: 0.9,
      expBonus: 0.6,
      doubleChance: 0.34,
      bodyTop: '#f9a8d4',
      bodyBot: '#818cf8',
      rim: '#fde047',
      pattern: 'rainbow',
      desc: 'Tuyệt phẩm thần tiên: +46% tốc độ, +90% Vàng & 34% Bội Thu x2!'
    }
  ];

  // Pot Enchantment (+1 -> +5) with pity bonus so it stays thrilling & fair
  const ENCHANT_LEVELS = [
    null, // index 0
    { level: 1, dustCost: 5,  goldCost: 120,  baseChance: 0.90, pityStep: 0.15, speedBonus: 0.06, goldBonus: 0.10, expBonus: 0.08 },
    { level: 2, dustCost: 9,  goldCost: 280,  baseChance: 0.76, pityStep: 0.15, speedBonus: 0.12, goldBonus: 0.22, expBonus: 0.16 },
    { level: 3, dustCost: 14, goldCost: 560,  baseChance: 0.62, pityStep: 0.15, speedBonus: 0.20, goldBonus: 0.36, expBonus: 0.26 },
    { level: 4, dustCost: 22, goldCost: 1100, baseChance: 0.48, pityStep: 0.15, speedBonus: 0.28, goldBonus: 0.54, expBonus: 0.38 },
    { level: 5, dustCost: 34, goldCost: 2100, baseChance: 0.36, pityStep: 0.18, speedBonus: 0.38, goldBonus: 0.78, expBonus: 0.55 }
  ];

  // 2 Cloud Crafting Machines & 10 Recipes
  const MACHINES = [
    {
      id: 'tea_machine',
      name: '🫖 Máy Pha Trà & Mứt Mây',
      unlockLevel: 2,
      maxQueue: 3,
      desc: 'Ủ hoa quả tươi thành trà hoa & mứt ngọt bán siêu lời!'
    },
    {
      id: 'perfume_machine',
      name: '🧴 Xưởng Tinh Dầu & Nước Hoa',
      unlockLevel: 3,
      maxQueue: 3,
      desc: 'Chưng cất hương hoa quý thành nước hoa thượng hạng!'
    }
  ];

  const RECIPES = [
    {
      id: 'daisy_tea',
      machineId: 'tea_machine',
      name: 'Trà Cúc Mật Ong',
      icon: '🍵',
      unlockLevel: 2,
      craftTime: 12,
      sellPrice: 135,
      exp: 26,
      ingredients: { daisy: 3 }
    },
    {
      id: 'rose_tea',
      machineId: 'tea_machine',
      name: 'Trà Hoa Hồng Mây',
      icon: '🫖',
      unlockLevel: 2,
      craftTime: 16,
      sellPrice: 225,
      exp: 38,
      ingredients: { rose: 3 }
    },
    {
      id: 'berry_jam',
      machineId: 'tea_machine',
      name: 'Mứt Dâu Tây Mây',
      icon: '🍓',
      unlockLevel: 3,
      craftTime: 20,
      sellPrice: 440,
      exp: 56,
      ingredients: { strawberry: 3, daisy: 1 }
    },
    {
      id: 'lotus_tea',
      machineId: 'tea_machine',
      name: 'Trà Sen Hoàng Cung',
      icon: '🪷',
      unlockLevel: 5,
      craftTime: 25,
      sellPrice: 920,
      exp: 94,
      ingredients: { lotus: 2, sunflower: 2 }
    },
    {
      id: 'orange_syrup',
      machineId: 'tea_machine',
      name: 'Siro Cam Mật Xóm Trọ',
      icon: '🧃',
      unlockLevel: 6,
      craftTime: 28,
      sellPrice: 1220,
      exp: 118,
      ingredients: { orange: 3, strawberry: 2 }
    },
    {
      id: 'sun_oil',
      machineId: 'perfume_machine',
      name: 'Tinh Dầu Hướng Dương',
      icon: '🫙',
      unlockLevel: 3,
      craftTime: 18,
      sellPrice: 410,
      exp: 52,
      ingredients: { sunflower: 3, rose: 1 }
    },
    {
      id: 'tulip_perfume',
      machineId: 'perfume_machine',
      name: 'Nước Hoa Tulip Tím',
      icon: '🧴',
      unlockLevel: 3,
      craftTime: 22,
      sellPrice: 590,
      exp: 68,
      ingredients: { tulip: 3, rose: 2 }
    },
    {
      id: 'lavender_sachet',
      machineId: 'perfume_machine',
      name: 'Túi Thơm Oải Hương',
      icon: '💜',
      unlockLevel: 4,
      craftTime: 26,
      sellPrice: 1080,
      exp: 102,
      ingredients: { lavender: 3, tulip: 2 }
    },
    {
      id: 'sakura_perfume',
      machineId: 'perfume_machine',
      name: 'Nước Hoa Anh Đào',
      icon: '🌸',
      unlockLevel: 7,
      craftTime: 32,
      sellPrice: 1980,
      exp: 165,
      ingredients: { sakura: 3, lavender: 2 }
    },
    {
      id: 'moon_elixir',
      machineId: 'perfume_machine',
      name: 'Tinh Chất Trăng Vàng',
      icon: '✨',
      unlockLevel: 9,
      craftTime: 40,
      sellPrice: 3450,
      exp: 260,
      ingredients: { moonflower: 2, lotus: 2, sakura: 2 }
    }
  ];

  // Shop Consumables & Permanent Garden Helpers
  const BOOSTERS = [
    {
      id: 'fert_pack',
      name: 'Túi Phân Bón Thần (x5)',
      icon: '🧪',
      cost: 120,
      desc: 'Rút ngắn ngay 40% thời gian sinh trưởng của 1 chậu hoa.'
    },
    {
      id: 'dust_pack',
      name: 'Lọ Bụi Tiên Lấp Lánh (x10)',
      icon: '✨',
      cost: 340,
      desc: 'Nguyên liệu quý để cường hóa chậu lên +5 phát hào quang!'
    }
  ];

  const HELPERS = [
    {
      id: 'bees',
      name: '🐝 Đàn Ong Thợ Chăm Chỉ',
      icon: '🐝',
      maxLevel: 3,
      costs: [380, 1200, 3200],
      bonuses: [0.12, 0.24, 0.38],
      desc: 'Bay thụ phấn khắp các tầng mây, tăng vĩnh viễn tốc độ lớn toàn vườn.'
    },
    {
      id: 'raincloud',
      name: '🌦️ Mây Tưới Tự Động',
      icon: '🌦️',
      maxLevel: 3,
      costs: [520, 1650, 4200],
      intervals: [14, 8, 4.5],
      desc: 'Đám mây tinh nghịch tự bay đi tưới ẩm các chậu khô cho bạn!'
    },
    {
      id: 'magnet',
      name: '🧲 Bùa Hút Bọ Vàng',
      icon: '🧲',
      maxLevel: 3,
      costs: [450, 1400, 3600],
      bonuses: [0.35, 0.75, 1.25],
      desc: 'Tăng mạnh tần suất Bọ Rùa & Bướm Pha Lê và +Bụi Tiên khi bắt!'
    }
  ];

  // Dynamic Sky Weather Cycle
  const WEATHERS = [
    {
      id: 'sunny',
      name: 'Nắng Đẹp',
      icon: '☀️',
      duration: 50,
      speedMult: 1.0,
      bugMult: 1.0,
      autoWater: false,
      skyTop: '#2499ff',
      skyMid: '#7cd8ff',
      skyBot: '#fff3c4'
    },
    {
      id: 'rainbow',
      name: 'Cầu Vồng +40%',
      icon: '🌈',
      duration: 38,
      speedMult: 1.4,
      bugMult: 1.35,
      autoWater: false,
      skyTop: '#38bdf8',
      skyMid: '#bae6fd',
      skyBot: '#fce7f3'
    },
    {
      id: 'rain',
      name: 'Mưa Tưới Mây',
      icon: '🌧️',
      duration: 32,
      speedMult: 1.2,
      bugMult: 0.8,
      autoWater: true,
      skyTop: '#3b6ea5',
      skyMid: '#75a3cf',
      skyBot: '#cbd5e1'
    },
    {
      id: 'starfall',
      name: 'Đêm Sao Băng x2 Bọ',
      icon: '✨',
      duration: 36,
      speedMult: 1.15,
      bugMult: 2.1,
      autoWater: false,
      skyTop: '#0b1437',
      skyMid: '#1e2c6b',
      skyBot: '#4c3b8e'
    }
  ];

  // Funny Neighborhood Balloon Customers
  const CUSTOMERS = [
    { name: 'Bà Tư Tạp Hóa', avatar: '👵', quote: 'Gói đẹp giùm cô nha con, cô bo thêm Bụi Tiên!' },
    { name: 'Tý Tóc Dựng', avatar: '🧑‍🌾', quote: 'Mua hoa tặng crush tầng trên, giao gấp nhé!' },
    { name: 'Anh Shipper Xóm Trọ', avatar: '🛵', quote: 'Đơn hỏa tốc bay thẳng lên mây 5 sao luôn!' },
    { name: 'Cô Chủ Trọ Sành Điệu', avatar: '💃', quote: 'Đủ trà hoa ngon là tháng này giảm tiền phòng!' },
    { name: 'Công Chúa Tầng Mây', avatar: '👸', quote: 'Cung điện trên mây đang mở tiệc hoa rực rỡ!' },
    { name: 'Cụ Rùa Lão Làng', avatar: '🐢', quote: 'Trà sen thơm ngát, thưởng đậm tay cho cháu!' }
  ];

  // 12 Progressive Quests
  const QUESTS = [
    { id: 'q_plant3',     title: 'Gieo 3 hạt giống lên mây',             stat: 'planted',    target: 3,   rewardGold: 120,  rewardExp: 30,  rewardDust: 4 },
    { id: 'q_water4',     title: 'Tưới ẩm cho 4 chậu hoa',               stat: 'watered',    target: 4,   rewardGold: 140,  rewardExp: 35,  rewardDust: 4 },
    { id: 'q_harvest5',   title: 'Thu hoạch 5 lượt hoa nở rộ',           stat: 'harvested',  target: 5,   rewardGold: 180,  rewardExp: 45,  rewardDust: 6 },
    { id: 'q_bug2',       title: 'Đập sâu hoặc bắt bọ 2 lần',            stat: 'bugsCaught', target: 2,   rewardGold: 220,  rewardExp: 55,  rewardDust: 8 },
    { id: 'q_order1',     title: 'Giao thành công 1 đơn Khinh Khí Cầu',  stat: 'ordersDone', target: 1,   rewardGold: 280,  rewardExp: 70,  rewardDust: 8 },
    { id: 'q_floor2',     title: 'Mở khóa Tầng Mây 2 (Mây Cầu Vồng)',    stat: 'floorsOpen', target: 2,   rewardGold: 360,  rewardExp: 90,  rewardDust: 10 },
    { id: 'q_enchant1',   title: 'Cường hóa thành công 1 chậu lên +1',   stat: 'enchants',   target: 1,   rewardGold: 420,  rewardExp: 110, rewardDust: 12 },
    { id: 'q_craft3',     title: 'Chế biến 3 sản phẩm tại Xưởng Mây',    stat: 'crafted',    target: 3,   rewardGold: 540,  rewardExp: 140, rewardDust: 14 },
    { id: 'q_order5',     title: 'Giao thành công 5 đơn Khinh Khí Cầu',  stat: 'ordersDone', target: 5,   rewardGold: 780,  rewardExp: 190, rewardDust: 18 },
    { id: 'q_floor3',     title: 'Mở khóa Tầng Mây 3 (Mây Hoàng Kim)',   stat: 'floorsOpen', target: 3,   rewardGold: 1100, rewardExp: 260, rewardDust: 22 },
    { id: 'q_harvest40',  title: 'Thu hoạch 40 lượt hoa trên mây',       stat: 'harvested',  target: 40,  rewardGold: 1600, rewardExp: 340, rewardDust: 28 },
    { id: 'q_floor5',     title: 'Chinh phục Đỉnh Tầng Mây 5 Thần Tiên', stat: 'floorsOpen', target: 5,   rewardGold: 3500, rewardExp: 650, rewardDust: 50 },
    { id: 'q_hybrid1',    title: 'Lai tạo thành công 1 Hoa Đột Biến',     stat: 'hybrids',    target: 1,   rewardGold: 320,  rewardExp: 90,  rewardDust: 10 },
    { id: 'q_crow1',      title: 'Dùng Dép Tông Lào đuổi 1 Quạ Đen',      stat: 'crowsBeaten',target: 1,   rewardGold: 260,  rewardExp: 75,  rewardDust: 8 },
    { id: 'q_fever1',     title: 'Kích hoạt 1 lần Giờ Nắng Vàng x3',      stat: 'feversUsed', target: 1,   rewardGold: 380,  rewardExp: 100, rewardDust: 10 }
  ];

  // 8 Cross-Breed Hybrid Flowers (created when compatible flowers grow side-by-side!)
  const HYBRIDS = [
    {
      id: 'hyb_canary_rose',
      name: 'Hồng Hoàng Yến',
      icon: '🌺',
      pair: ['daisy', 'rose'],
      mult: 3.0,
      discoveryGold: 240,
      discoveryDust: 6,
      beamColor: '#fb7185',
      glowColor: '#fde047',
      desc: 'Đặt Hoa Cúc Vàng cạnh Hoa Hồng Đỏ — cánh hồng viền vàng rực rỡ!'
    },
    {
      id: 'hyb_solar_rose',
      name: 'Hồng Nhật Quang',
      icon: '🔥',
      pair: ['rose', 'sunflower'],
      mult: 3.2,
      discoveryGold: 340,
      discoveryDust: 8,
      beamColor: '#f97316',
      glowColor: '#facc15',
      desc: 'Đặt Hoa Hồng Đỏ cạnh Hướng Dương — tỏa ánh nắng chói chang!'
    },
    {
      id: 'hyb_royal_tulip',
      name: 'Tulip Hoàng Gia',
      icon: '👑',
      pair: ['sunflower', 'tulip'],
      mult: 3.3,
      discoveryGold: 420,
      discoveryDust: 9,
      beamColor: '#c084fc',
      glowColor: '#fde047',
      desc: 'Đặt Hướng Dương cạnh Tulip Tím — vương miện vàng quý tộc!'
    },
    {
      id: 'hyb_cream_berry',
      name: 'Dâu Kem Mây',
      icon: '🍰',
      pair: ['strawberry', 'daisy'],
      mult: 3.2,
      discoveryGold: 480,
      discoveryDust: 10,
      beamColor: '#f472b6',
      glowColor: '#fffbeb',
      desc: 'Đặt Dâu Tây Mây cạnh Hoa Cúc Vàng — thơm béo như bánh kem!'
    },
    {
      id: 'hyb_mystic_violet',
      name: 'Oải Hương Huyền Bí',
      icon: '🔮',
      pair: ['lavender', 'tulip'],
      mult: 3.5,
      discoveryGold: 620,
      discoveryDust: 12,
      beamColor: '#818cf8',
      glowColor: '#e879f9',
      desc: 'Đặt Oải Hương cạnh Tulip Tím — phát sáng tím pha lê kỳ ảo!'
    },
    {
      id: 'hyb_gold_lotus',
      name: 'Sen Vàng Phú Quý',
      icon: '🏮',
      pair: ['lotus', 'orange'],
      mult: 3.6,
      discoveryGold: 860,
      discoveryDust: 15,
      beamColor: '#fb923c',
      glowColor: '#fef08a',
      desc: 'Đặt Hoa Sen Hồng cạnh Cam Mật — sen vàng lấp lánh xóm trọ!'
    },
    {
      id: 'hyb_snow_sakura',
      name: 'Anh Đào Tuyết Ngọc',
      icon: '🎐',
      pair: ['sakura', 'lotus'],
      mult: 3.8,
      discoveryGold: 1180,
      discoveryDust: 18,
      beamColor: '#f9a8d4',
      glowColor: '#7dd3fc',
      desc: 'Đặt Anh Đào Trên Mây cạnh Hoa Sen Hồng — cánh ngọc bồng bềnh!'
    },
    {
      id: 'hyb_galaxy_bloom',
      name: 'Ngân Hà Vĩnh Cửu',
      icon: '🌌',
      pair: ['moonflower', 'sakura'],
      mult: 4.5,
      discoveryGold: 2200,
      discoveryDust: 30,
      beamColor: '#38bdf8',
      glowColor: '#e879f9',
      desc: 'Đặt Tuyết Liên Trăng Vàng cạnh Anh Đào — tuyệt tác huyền thoại x4.5!'
    }
  ];

  // Fast pair lookup for neighbor synergy
  const SYNERGY_MAP = Object.create(null);
  const HYBRID_MAP = Object.create(null);
  HYBRIDS.forEach(h => {
    HYBRID_MAP[h.id] = h;
    SYNERGY_MAP[h.pair[0] + '|' + h.pair[1]] = h;
    SYNERGY_MAP[h.pair[1] + '|' + h.pair[0]] = h;
  });

  function findSynergy(flowerA, flowerB) {
    if (!flowerA || !flowerB || flowerA === flowerB) return null;
    return SYNERGY_MAP[flowerA + '|' + flowerB] || null;
  }

  // Skill mechanic constants
  const WATER_SWEET = {
    min: 0.64,
    max: 0.88,
    over: 0.96,
    fillRate: 0.78 // full 0->1 in ~1.28 seconds while holding pointer
  };

  const FEVER = {
    duration: 16,
    speedMult: 3.0
  };

  // Fast lookup maps
  const FLOWER_MAP = Object.create(null);
  FLOWERS.forEach(f => { FLOWER_MAP[f.id] = f; });

  const POT_MAP = Object.create(null);
  POTS.forEach(p => { POT_MAP[p.id] = p; });

  const RECIPE_MAP = Object.create(null);
  RECIPES.forEach(r => { RECIPE_MAP[r.id] = r; });

  const MACHINE_MAP = Object.create(null);
  MACHINES.forEach(m => { MACHINE_MAP[m.id] = m; });

  const WEATHER_MAP = Object.create(null);
  WEATHERS.forEach(w => { WEATHER_MAP[w.id] = w; });

  function expForLevel(lv) {
    if (lv < LEVEL_EXP.length) return LEVEL_EXP[lv];
    return Math.round(5000 + (lv - 14) * 1100);
  }

  return {
    SAVE_KEY,
    WORLD,
    FLOORS,
    FLOWERS,
    FLOWER_MAP,
    POTS,
    POT_MAP,
    ENCHANT_LEVELS,
    MACHINES,
    MACHINE_MAP,
    RECIPES,
    RECIPE_MAP,
    BOOSTERS,
    HELPERS,
    WEATHERS,
    WEATHER_MAP,
    CUSTOMERS,
    QUESTS,
    HYBRIDS,
    HYBRID_MAP,
    findSynergy,
    WATER_SWEET,
    FEVER,
    expForLevel
  };
})();
