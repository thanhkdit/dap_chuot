'use strict';

/* =========================================================================
   PICO XÓM TRỌ — 6 HANDCRAFTED CO-OP LEVELS (VERIFIED FOR BOTH 2P & 3P!)
   World space: 1280 x 640 (32x16 tiles of 40px).
   Jump math:
     - Solo jump height = 105.2 px (clears 80px ledge, CANNOT clear 120px)
     - 2P head-stack jump = 42 + 105.2 = 147.2 px (clears 120px ledge easily!)
     - 3P head-stack jump = 84 + 105.2 = 189.2 px (clears 152px ledge easily!)
     - Spring bounce = 213.5 px (clears 200px easily!)
   ========================================================================= */
const LEVELS_META = [
  {
    id: 1,
    name: 'Sân Xóm Trọ',
    subtitle: 'Đứng đầu nhau & Đồng lòng đẩy két!',
    icon: '🏠',
    theme: 'morning',
    parTime: 45,
    hint: 'Đứng lên đầu nhau trèo tường 3 ô, bật công tắc nâng bậc cho bạn, rồi cùng nhau đẩy Két Sắt vào nút đỏ!'
  },
  {
    id: 2,
    name: 'Cầu Rút Bà Tư',
    subtitle: 'Người giữ nút — Kẻ qua mương!',
    icon: '🌊',
    theme: 'canal',
    parTime: 55,
    hint: 'Giữ nút Đỏ cho bạn qua trước, rồi bạn giữ nút Đỏ bên kia đón mình! Lên ban công mở cầu tầng trên lấy chìa khóa!'
  },
  {
    id: 3,
    name: 'Thang Máy Chung Cư',
    subtitle: 'Đủ người thang mới chạy!',
    icon: '🏗️',
    theme: 'tower',
    parTime: 60,
    hint: 'Cùng lên thang máy, đứng đầu lấy thùng gỗ đè nút mở cửa thép, rồi cả đội đi thang lên nóc né tia điện!'
  },
  {
    id: 4,
    name: 'Dây Thừng Trói Chung',
    subtitle: 'Dây nối liền — Kéo nhau sống sót!',
    icon: '🪢',
    theme: 'night',
    parTime: 60,
    hint: 'Cả nhóm bị trói chung dây! Giữ chắc trên bờ để bạn đu dây xuống khe lấy Chìa Khóa rồi kéo lên qua cầu xanh!'
  },
  {
    id: 5,
    name: 'Tiệm Net 2000',
    subtitle: 'Chia 2 tầng & Đạp nút đồng thanh!',
    icon: '🕹️',
    theme: 'arcade',
    parTime: 65,
    hint: 'Bật nệm lò xo tách 2 tầng: Tầng trên mở cửa cho tầng dưới và ngược lại! Cuối cùng đồng thanh đạp nút Hồng cùng lúc!'
  },
  {
    id: 6,
    name: 'Đỉnh Nóc Hoàng Hôn',
    subtitle: 'Đại thử thách hội tụ mọi kỹ năng!',
    icon: '🌅',
    theme: 'sunset',
    parTime: 75,
    hint: 'Đẩy Két mở lò xo, né Gà Điện lên thang máy cả đội, qua cầu gạch vỡ & xây Tháp Người cuối cùng lấy Chìa Khóa!'
  }
];

function buildLevelData(levelIndex, playerCount) {
  const N = playerCount === 3 ? 3 : 2;
  const meta = LEVELS_META[levelIndex] || LEVELS_META[0];

  const walls = [
    { x: 0, y: 0, w: 40, h: 640, style: 'border' },
    { x: 1240, y: 0, w: 40, h: 640, style: 'border' },
    { x: 0, y: 0, w: 1280, h: 24, style: 'ceiling' }
  ];

  const data = {
    index: levelIndex,
    meta,
    playerCount: N,
    theme: meta.theme,
    ropeEnabled: false,
    ropeLen: N === 3 ? ROPE_LEN_3P : ROPE_LEN_2P,
    spawns: [],
    solids: walls,
    bridges: [],
    gates: [],
    buttons: [],
    syncGroups: [],
    crates: [],
    elevators: [],
    springs: [],
    crumbles: [],
    hazards: [],
    movers: [],
    signs: [],
    key: { x: 960, y: 300 },
    door: { x: 1140, y: 440 }
  };

  /* =====================================================================
     MÀN 1: SÂN XÓM TRỌ — Head-Stacking + Toggle Stair + Heavy Safe Push
     ===================================================================== */
  if (levelIndex === 0) {
    data.spawns = N === 3
      ? [{ x: 74, y: 518 }, { x: 134, y: 518 }, { x: 194, y: 518 }]
      : [{ x: 84, y: 518 }, { x: 164, y: 518 }];

    data.solids.push(
      // Left yard floor
      { x: 40, y: 560, w: 300, h: 80, style: 'grass' },
      // Mid deck (120px wall at x=340 -> requires 2P head-stack!)
      { x: 340, y: 440, w: 340, h: 200, style: 'brick' },
      // Safe pit floor (80px deep = solo jumpable out! Zero softlock, clean fall for Heavy Safe)
      { x: 680, y: 520, w: 140, h: 120, style: 'concrete' },
      // Right yard deck
      { x: 820, y: 440, w: 420, h: 200, style: 'grass' },
      // High Key Balcony (120px above right deck -> requires head-stack!)
      { x: 870, y: 320, w: 200, h: 24, style: 'brick' }
    );

    data.buttons.push(
      { id: 'g1', x: 374, y: 428, w: 46, h: 12, color: 'green', mode: 'toggle', link: 'stair1' },
      { id: 'r1', x: 702, y: 508, w: 102, h: 12, color: 'red', mode: 'hold', link: 'pitSafe' }
    );

    data.bridges.push(
      { id: 'brStair', x: 256, y: 500, w: 84, h: 18, color: 'green', link: 'stair1' },
      { id: 'brPit', x: 680, y: 440, w: 140, h: 18, color: 'red', link: 'pitSafe' }
    );

    data.gates.push(
      { id: 'gtKey', x: 874, y: 210, w: 22, h: 110, color: 'red', link: 'pitSafe' }
    );

    // Heavy Iron Safe requiring ALL N players to push right into pit onto r1!
    data.crates.push(
      { id: 'safe1', x: 515, y: 388, w: 66, h: 52, required: N, kind: 'safe' }
    );

    data.key = { x: 1004, y: 278 };
    data.door = { x: 1142, y: 440 };

    data.signs.push(
      { x: 248, y: 462, text: 'Đứng đầu nhau!' },
      { x: 548, y: 342, text: `Cùng đẩy (${N} người)` },
      { x: 966, y: 196, text: 'Lên đầu lấy khóa!' }
    );
  }

  /* =====================================================================
     MÀN 2: CẦU RÚT BÀ TƯ — Relay Bridges + Upper Sky Bridge + Water Canal
     ===================================================================== */
  else if (levelIndex === 1) {
    data.spawns = N === 3
      ? [{ x: 60, y: 438 }, { x: 108, y: 438 }, { x: 156, y: 438 }]
      : [{ x: 74, y: 438 }, { x: 142, y: 438 }];

    data.solids.push(
      // Island 1 (Start)
      { x: 40, y: 480, w: 240, h: 160, style: 'grass' },
      // Island 2 (Middle — 70px open headroom on left x=450..520 for clean 2P stack up to Balcony 2!)
      { x: 450, y: 480, w: 240, h: 160, style: 'grass' },
      // Balcony 2 above Island 2 (120px high -> 2P head-stack!)
      { x: 520, y: 360, w: 170, h: 24, style: 'brick' },
      // Island 3 (Right — Tạp Hóa Bà Tư & Exit)
      { x: 890, y: 480, w: 350, h: 160, style: 'grass' },
      // Key Balcony above Island 3 (same y=360, open drop at right x=1120..1240!)
      { x: 890, y: 360, w: 230, h: 24, style: 'brick' }
    );

    data.hazards.push(
      { x: 280, y: 586, w: 170, h: 54, kind: 'water' },
      { x: 690, y: 586, w: 200, h: 54, kind: 'water' }
    );

    data.buttons.push(
      { id: 'r1', x: 210, y: 468, w: 50, h: 12, color: 'red', mode: 'hold', link: 'bridge1' },
      { id: 'r2', x: 468, y: 468, w: 50, h: 12, color: 'red', mode: 'hold', link: 'bridge1' },
      { id: 'g1', x: 582, y: 348, w: 52, h: 12, color: 'green', mode: 'hold', link: 'bridge2Low' },
      { id: 'b1', x: 924, y: 468, w: 52, h: 12, color: 'blue', mode: 'hold', link: 'bridge2High' }
    );

    if (N === 3) {
      data.buttons.push(
        { id: 'o1', x: 1022, y: 468, w: 52, h: 12, color: 'orange', mode: 'hold', link: 'keyFence' }
      );
      data.gates.push(
        { id: 'gtKey', x: 964, y: 245, w: 22, h: 115, color: 'orange', link: 'keyFence' }
      );
    } else {
      data.gates.push(
        { id: 'gtKey', x: 964, y: 245, w: 22, h: 115, color: 'blue', link: 'bridge2High' }
      );
    }

    data.bridges.push(
      { id: 'br1', x: 280, y: 480, w: 170, h: 20, color: 'red', link: 'bridge1' },
      { id: 'br2Low', x: 690, y: 480, w: 200, h: 20, color: 'green', link: 'bridge2Low' },
      { id: 'br2High', x: 690, y: 360, w: 200, h: 20, color: 'blue', link: 'bridge2High' }
    );

    data.key = { x: 1048, y: 318 };
    data.door = { x: 1150, y: 480 };

    data.signs.push(
      { x: 165, y: 405, text: '1 người giữ Đỏ!' },
      { x: 604, y: 294, text: 'Đứng đầu lên đây!' },
      { x: 992, y: 405, text: N === 3 ? 'Giữ Xanh + Cam!' : 'Giữ Xanh mở cầu trên!' }
    );
  }

  /* =====================================================================
     MÀN 3: THANG MÁY CHUNG CƯ — Weight Elevators + Crate Shutter + Zappers
     ===================================================================== */
  else if (levelIndex === 2) {
    data.spawns = N === 3
      ? [{ x: 60, y: 518 }, { x: 108, y: 518 }, { x: 156, y: 518 }]
      : [{ x: 74, y: 518 }, { x: 138, y: 518 }];

    data.solids.push(
      // Ground floor left
      { x: 40, y: 560, w: 740, h: 80, style: 'concrete' },
      // Mid Deck (x=360..620, y=380)
      { x: 360, y: 380, w: 260, h: 24, style: 'steel' },
      // Small 26px crate stopper lip at right edge of Mid Deck so box stops cleanly on Red Button r1!
      { x: 606, y: 354, w: 14, h: 26, style: 'steel' },
      // Mini Shelf above Mid Deck (120px high at y=260; 120px open headroom at x=500..620!)
      { x: 360, y: 260, w: 140, h: 22, style: 'brick' },
      // Central Dividing Wall separating Left Ground from Right Exit Room
      { x: 780, y: 290, w: 36, h: 270, style: 'steel' },
      // Right Exit Room floor
      { x: 780, y: 560, w: 460, h: 80, style: 'concrete' },
      // Rooftop Deck (y=190, x=780..1130)
      { x: 780, y: 190, w: 350, h: 24, style: 'steel' },
      // Right staircase down to Exit Room (and climbable back up!)
      { x: 1140, y: 300, w: 100, h: 20, style: 'wood' },
      { x: 1045, y: 400, w: 110, h: 20, style: 'wood' },
      { x: 1140, y: 485, w: 100, h: 20, style: 'wood' }
    );

    data.elevators.push(
      { id: 'elA', x: 210, y: 536, w: 140, h: 24, bottomY: 536, topY: 380, required: 2, speed: 120, color: 'gold' },
      { id: 'elB', x: 630, y: 380, w: 140, h: 24, bottomY: 380, topY: 190, required: N, speed: 112, color: 'cyan', gateLink: 'shutter' }
    );

    data.crates.push(
      { id: 'box1', x: 404, y: 216, w: 46, h: 44, required: 1, kind: 'wood' }
    );

    data.buttons.push(
      { id: 'r1', x: 540, y: 368, w: 58, h: 12, color: 'red', mode: 'hold', link: 'shutter' }
    );

    data.gates.push(
      { id: 'gtShaft', x: 630, y: 274, w: 140, h: 24, color: 'red', link: 'shutter', horizontal: true }
    );

    data.movers.push(
      { id: 'zap1', x: 876, y: 120, w: 22, h: 70, kind: 'pulseZap', period: 2.8, onDur: 1.0, phase: 0.0 },
      { id: 'zap2', x: 996, y: 120, w: 22, h: 70, kind: 'pulseZap', period: 2.8, onDur: 1.0, phase: 1.4 }
    );

    data.key = { x: 1082, y: 148 };
    data.door = { x: 900, y: 560 };

    data.signs.push(
      { x: 280, y: 472, text: 'Lên chung thang!' },
      { x: 430, y: 194, text: 'Đẩy thùng đè nút Đỏ!' },
      { x: 700, y: 238, text: `Đủ ${N} người mới lên!` }
    );
  }

  /* =====================================================================
     MÀN 4: DÂY THỪNG TRÓI CHUNG — Iconic Elastic Rope Co-op!
     ===================================================================== */
  else if (levelIndex === 3) {
    data.ropeEnabled = true;
    data.spawns = N === 3
      ? [{ x: 64, y: 368 }, { x: 118, y: 368 }, { x: 172, y: 368 }]
      : [{ x: 82, y: 368 }, { x: 154, y: 368 }];

    data.solids.push(
      // Platform 1 (Start — elevated so anchored dangling ALWAYS stays safely above electric wires!)
      { x: 40, y: 410, w: 210, h: 180, style: 'concrete' },
      // Platform 2 (Mid-Left) — gap 100px
      { x: 350, y: 380, w: 205, h: 210, style: 'concrete' },
      // Safe Canyon Step (66px below P2, 86px below P3 -> easy jump both ways + awesome rope swing!)
      { x: 604, y: 446, w: 62, h: 18, style: 'wood' },
      // Platform 3 (Mid-Right)
      { x: 715, y: 360, w: 200, h: 230, style: 'concrete' },
      // Platform 4 (Exit Rooftop — 110px gap from P3, easily within rope length from b1 at x=854!)
      { x: 1025, y: 320, w: 215, h: 270, style: 'brick' }
    );

    data.hazards.push(
      { x: 40, y: 590, w: 1200, h: 50, kind: 'electric' }
    );

    data.buttons.push(
      { id: 'b1', x: 854, y: 348, w: 52, h: 12, color: 'blue', mode: 'hold', link: 'gap3' }
    );
    data.bridges.push(
      { id: 'brGap3', x: 915, y: 342, w: 110, h: 18, color: 'blue', link: 'gap3' }
    );

    data.movers.push(
      { id: 'drone1', x: 956, y: 220, w: 30, h: 30, kind: 'patrolZap', x1: 956, y1: 165, x2: 956, y2: 430, speed: 100, phase: 0 }
    );

    data.key = { x: 635, y: 406 };
    data.door = { x: 1144, y: 320 };

    data.signs.push(
      { x: 145, y: 342, text: 'Bị trói dây chung!' },
      { x: 635, y: 308, text: 'Giữ bờ cho bạn đu lấy khóa!' },
      { x: 830, y: 292, text: 'Đạp Xanh bắc cầu!' }
    );
  }

  /* =====================================================================
     MÀN 5: TIỆM NET 2000 — Split 2-Lane Symbiosis + Crumbly Tiles + Sync Lock
     ===================================================================== */
  else if (levelIndex === 4) {
    data.spawns = N === 3
      ? [{ x: 52, y: 498 }, { x: 94, y: 498 }, { x: 136, y: 498 }]
      : [{ x: 66, y: 498 }, { x: 122, y: 498 }];

    data.solids.push(
      // Lower Start Floor
      { x: 40, y: 540, w: 600, h: 100, style: 'neon' },
      // Lower Right Floor after crumbly electric pit
      { x: 830, y: 540, w: 240, h: 100, style: 'neon' },
      // Upper Track Left (reached via Spring 1)
      { x: 220, y: 340, w: 240, h: 24, style: 'neon' },
      // Upper Track Right (Orange bridge spans 460..580)
      { x: 580, y: 340, w: 470, h: 24, style: 'neon' },
      // Key Vault Platform (reached via Spring 2)
      { x: 880, y: 180, w: 170, h: 22, style: 'neon' },
      // Exit Room Platform
      { x: 1080, y: 420, w: 160, h: 220, style: 'neon' }
    );

    data.hazards.push(
      { x: 640, y: 590, w: 190, h: 50, kind: 'electric' }
    );
    data.crumbles.push(
      { id: 'cr1', x: 658, y: 540, w: 66, h: 20 },
      { id: 'cr2', x: 744, y: 540, w: 66, h: 20 }
    );

    data.springs.push(
      { id: 'sp1', x: 184, y: 524, w: 44, h: 16 },
      { id: 'sp2', x: 820, y: 324, w: 44, h: 16 },
      { id: 'sp3', x: 1012, y: 524, w: 44, h: 16 }
    );

    data.buttons.push(
      { id: 'b1', x: 320, y: 328, w: 48, h: 12, color: 'blue', mode: 'hold', link: 'laneBlue' },
      { id: 'o1', x: 470, y: 528, w: 48, h: 12, color: 'orange', mode: 'hold', link: 'laneOrange' },
      { id: 'g1', x: 660, y: 328, w: 48, h: 12, color: 'green', mode: 'hold', link: 'laneGreen' },
      { id: 'p1', x: 912, y: 328, w: 48, h: 12, color: 'pink', mode: 'sync', syncGroup: 'pinkSync', link: 'pinkVault' },
      { id: 'p2', x: 924, y: 528, w: 48, h: 12, color: 'pink', mode: 'sync', syncGroup: 'pinkSync', link: 'pinkVault' }
    );
    if (N === 3) {
      data.buttons.push(
        { id: 'p3', x: 746, y: 328, w: 48, h: 12, color: 'pink', mode: 'sync', syncGroup: 'pinkSync', link: 'pinkVault' }
      );
    }

    data.syncGroups.push({
      id: 'pinkSync',
      link: 'pinkVault',
      color: 'pink',
      required: N
    });

    data.bridges.push(
      { id: 'brO1', x: 460, y: 340, w: 120, h: 20, color: 'orange', link: 'laneOrange' }
    );

    data.gates.push(
      { id: 'gtB1', x: 390, y: 428, w: 22, h: 112, color: 'blue', link: 'laneBlue' },
      { id: 'gtO1', x: 585, y: 228, w: 22, h: 112, color: 'orange', link: 'laneOrange' },
      { id: 'gtG1', x: 876, y: 428, w: 22, h: 112, color: 'green', link: 'laneGreen' },
      { id: 'gtVault', x: 890, y: 74, w: 22, h: 106, color: 'pink', link: 'pinkVault' },
      { id: 'gtExit', x: 1080, y: 300, w: 22, h: 120, color: 'pink', link: 'pinkVault' }
    );

    data.key = { x: 990, y: 138 };
    data.door = { x: 1164, y: 420 };

    data.signs.push(
      { x: 194, y: 470, text: 'Lò xo lên tầng 2!' },
      { x: 520, y: 280, text: 'Tầng dưới đạp Cam!' },
      { x: 938, y: 274, text: `Đạp Hồng CÙNG LÚC (${N})!` }
    );
  }

  /* =====================================================================
     MÀN 6: ĐỈNH NÓC HOÀNG HÔN — GRAND FINALE (ALL SKILLS COMBINED!)
     ===================================================================== */
  else {
    data.spawns = N === 3
      ? [{ x: 56, y: 518 }, { x: 106, y: 518 }, { x: 156, y: 518 }]
      : [{ x: 70, y: 518 }, { x: 134, y: 518 }];

    data.solids.push(
      // Phase 1 Lower Yard
      { x: 40, y: 560, w: 240, h: 80, style: 'brick' },
      // Phase 2 Safe Deck (120px wall -> 2P head-stack!)
      { x: 280, y: 440, w: 370, h: 200, style: 'brick' },
      // Stopper lip at right edge of Safe Deck so Heavy Safe rests dead-center on Red Plate r1!
      { x: 636, y: 400, w: 14, h: 40, style: 'steel' },
      // Phase 2->3 Spring Floor
      { x: 650, y: 560, w: 104, h: 80, style: 'concrete' },
      // Phase 3 Mid Sky Platform (x=760..1090, y=380) — reached via Spring Pad!
      { x: 760, y: 380, w: 330, h: 26, style: 'steel' },
      // Phase 4 Crown Terrace Right+Mid (continuous from Elevator at far right to crumbly gap!)
      { x: 660, y: 240, w: 432, h: 24, style: 'gold' },
      // Phase 4 Crown Terrace Left (Final Victory Tower zone!)
      { x: 140, y: 240, w: 330, h: 24, style: 'gold' },
      // Final Victory Pyramid Pedestal (2P: 120px high at y=120; 3P: 152px high at y=88!)
      { x: 140, y: N === 3 ? 88 : 120, w: 132, h: 22, style: 'gold' }
    );

    // Electric pit on far right floor
    data.hazards.push(
      { x: 754, y: 590, w: 486, h: 50, kind: 'electric' }
    );

    data.buttons.push(
      { id: 'g1', x: 306, y: 428, w: 44, h: 12, color: 'green', mode: 'toggle', link: 'stair6' },
      { id: 'r1', x: 546, y: 428, w: 82, h: 12, color: 'red', mode: 'hold', link: 'springUnlock' },
      // Cyan Toggle Button on Crown Terrace activates Return Spring on Mid Sky Platform so solo fallers bounce right back up!
      { id: 'c1', x: 904, y: 228, w: 44, h: 12, color: 'cyan', mode: 'toggle', link: 'returnSpring' }
    );

    data.bridges.push(
      { id: 'brStair6', x: 196, y: 500, w: 84, h: 18, color: 'green', link: 'stair6' }
    );

    data.gates.push(
      { id: 'gtSpring', x: 656, y: 440, w: 22, h: 120, color: 'red', link: 'springUnlock' }
    );

    // Heavy Golden Safe requiring ALL N players!
    data.crates.push(
      { id: 'safe6', x: 396, y: 388, w: 66, h: 52, required: N, kind: 'safe' }
    );

    // Main Spring Pad + Cyan-unlocked Return Spring on Mid Sky Platform!
    data.springs.push(
      { id: 'sp6', x: 696, y: 544, w: 44, h: 16 },
      { id: 'spRet', x: 1020, y: 364, w: 44, h: 16, link: 'returnSpring' }
    );

    // Team Elevator on Far Right (x=1100..1232): rises from y=380 to Crown Terrace y=240 when ALL N players ride!
    data.elevators.push(
      { id: 'el6', x: 1100, y: 380, w: 132, h: 24, bottomY: 380, topY: 240, required: N, speed: 108, color: 'gold' }
    );

    // Two Crumbly Tiles spanning Crown Terrace gap (x=470..660, y=240)
    data.crumbles.push(
      { id: 'cr6a', x: 486, y: 240, w: 68, h: 20 },
      { id: 'cr6b', x: 576, y: 240, w: 68, h: 20 }
    );

    // Patrolling Sunglasses Gà Điện Drone + Rhythmic Rooftop Zapper!
    data.movers.push(
      { id: 'chicken1', x: 810, y: 468, w: 36, h: 30, kind: 'chickenDrone', x1: 775, y1: 468, x2: 915, y2: 468, speed: 95, phase: 0 },
      { id: 'zap6', x: 772, y: 170, w: 22, h: 70, kind: 'pulseZap', period: 2.9, onDur: 0.95, phase: 0.4 }
    );

    data.key = { x: 192, y: N === 3 ? 48 : 80 };
    data.door = { x: 1004, y: 240 };

    data.signs.push(
      { x: 430, y: 344, text: `Đẩy Két (${N} người)!` },
      { x: 1166, y: 318, text: `Thang ${N} người!` },
      { x: 318, y: 184, text: `THÁP ${N} NGƯỜI!` }
    );
  }

  return data;
}
