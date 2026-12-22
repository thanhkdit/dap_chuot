'use strict';

/* =========================================================================
   PICO XÓM TRỌ — 18 HANDCRAFTED CO-OP LEVELS (3 WORLDS x 6) + PICO HUB
   World space: 1280 x 640 (32x16 tiles of 40px).
   Verified jump math:
     - Solo jump height = 100.6 px (clears 80px ledge, CANNOT clear 120px)
     - 2P head-stack jump = 42 + 100.6 = 142.6 px (clears 120px ledge!)
     - 3P head-stack jump = 84 + 100.6 = 184.6 px (clears 152px ledge!)
     - Spring bounce = 213.5 px (clears 180-200px easily!)
   ========================================================================= */
const LEVELS_META = [
  // ===================== KHU 1: XÓM TRỌ KHỞI ĐỘNG (1-1 -> 1-6) =====================
  {
    id: 1, code: '1-1', world: 0,
    name: 'Sân Xóm Trọ', subtitle: 'Đứng đầu nhau & Đồng lòng đẩy két!',
    icon: '🏠', theme: 'morning', parTime: 45,
    hint: 'Đứng lên đầu nhau trèo tường 3 ô, bật công tắc nâng bậc cho bạn, rồi cùng nhau đẩy Két Sắt vào nút đỏ!'
  },
  {
    id: 2, code: '1-2', world: 0,
    name: 'Cầu Rút Bà Tư', subtitle: 'Người giữ nút — Kẻ qua mương!',
    icon: '🌊', theme: 'canal', parTime: 55,
    hint: 'Giữ nút Đỏ cho bạn qua trước, rồi bạn giữ nút Đỏ bên kia đón mình! Lên ban công mở cầu tầng trên lấy chìa khóa!'
  },
  {
    id: 3, code: '1-3', world: 0,
    name: 'Thang Máy Chung Cư', subtitle: 'Đủ người thang mới chạy!',
    icon: '🏗️', theme: 'tower', parTime: 60,
    hint: 'Cùng lên thang máy, đứng đầu lấy thùng gỗ đè nút mở cửa thép, rồi cả đội đi thang lên nóc né tia điện!'
  },
  {
    id: 4, code: '1-4', world: 0,
    name: 'Dây Thừng Trói Chung', subtitle: 'Dây nối liền — Kéo nhau sống sót!',
    icon: '🪢', theme: 'night', parTime: 60,
    hint: 'Cả nhóm bị trói chung dây! Giữ chắc trên bờ để bạn đu dây xuống khe lấy Chìa Khóa rồi kéo lên qua cầu xanh!'
  },
  {
    id: 5, code: '1-5', world: 0,
    name: 'Tiệm Net 2000', subtitle: 'Chia 2 tầng & Đạp nút đồng thanh!',
    icon: '🕹️', theme: 'arcade', parTime: 65,
    hint: 'Bật nệm lò xo tách 2 tầng: Tầng trên mở cửa cho tầng dưới và ngược lại! Cuối cùng đồng thanh đạp nút Hồng cùng lúc!'
  },
  {
    id: 6, code: '1-6', world: 0,
    name: 'Đỉnh Nóc Hoàng Hôn', subtitle: 'Tổng hợp kỹ năng Khu 1!',
    icon: '🌅', theme: 'sunset', parTime: 75,
    hint: 'Đẩy Két mở lò xo, né Gà Điện lên thang máy cả đội, qua cầu gạch vỡ & xây Tháp Người lấy Chìa Khóa!'
  },

  // ===================== KHU 2: PHỐ XÁ RẮC RỐI (2-1 -> 2-6) =====================
  {
    id: 7, code: '2-1', world: 1,
    name: 'Sàn Xà Bông Trơn', subtitle: 'Trượt như trượt băng — Chặn lưng cho bạn!',
    icon: '🧼', theme: 'canal', parTime: 50,
    hint: 'Sàn xà bông siêu trơn! Cùng đẩy Két Sắt trượt vào nút Đỏ mở cầu, rồi đứng đầu nhau trên sàn trơn lấy Chìa Khóa!'
  },
  {
    id: 8, code: '2-2', world: 1,
    name: 'Mật Mã Số 1-2-3', subtitle: 'Đạp đúng thứ tự ① → ② → ③!',
    icon: '🔢', theme: 'arcade', parTime: 60,
    hint: 'Đạp các nút theo ĐÚNG THỨ TỰ ① → ② → ③ (sai thứ tự sẽ reset)! Mở khóa kho Chìa Khóa trên tầng cao!'
  },
  {
    id: 9, code: '2-3', world: 1,
    name: 'Băng Chuyền Ngược', subtitle: 'Đảo chiều băng chuyền đẩy thùng!',
    icon: '🏭', theme: 'tower', parTime: 60,
    hint: 'Đứng đầu lên gác giữ nút Cam để ĐẢO CHIỀU băng chuyền, đưa thùng gỗ qua đè nút Đỏ mở lò xo lên lấy Chìa Khóa!'
  },
  {
    id: 10, code: '2-4', world: 1,
    name: 'Cân Thùng Lên Thang', subtitle: 'Thang nặng hơn cả đội — Đẩy thùng lên chung!',
    icon: '📦', theme: 'morning', parTime: 65,
    hint: 'Thang máy cần nhiều trọng lượng hơn số người! Có thể ĐỘI THÙNG LÊN ĐẦU (nhấn ↓/S để thả) hoặc đẩy thẳng thùng lên thang đi cùng cả đội!'
  },
  {
    id: 11, code: '2-5', world: 1,
    name: 'Cáp Treo Qua Hẻm', subtitle: 'Cùng đứng mới chạy cáp treo né điện!',
    icon: '🚡', theme: 'sunset', parTime: 65,
    hint: 'Cả đội đứng chung trên Cáp Treo để trượt qua hẻm điện! Đứng đầu ở trụ giữa lấy Chìa Khóa rồi đi tiếp Cáp Treo 2!'
  },
  {
    id: 12, code: '2-6', world: 1,
    name: 'Thang Dây Đêm Khuya', subtitle: 'Trói dây leo tháp điện cao thế!',
    icon: '🌙', theme: 'night', parTime: 65,
    hint: 'Cả đội bị trói dây chung leo bậc lên cao! Bật công tắc Xanh, hỗ trợ nhau sang gác trái lấy Khóa rồi về đích tầng trên!'
  },

  // ===================== KHU 3: ĐẠI CAO THỦ (3-1 -> 3-6 — NÂNG ĐỘ KHÓ!) =====================
  {
    id: 13, code: '3-1', world: 2,
    name: 'Công Tắc Đảo Pha', subtitle: 'Điều khiển cổng đảo ngược & Đua 7.5 giây!',
    icon: '⚖️', theme: 'arcade', parTime: 85,
    hint: 'Vượt gạch vỡ sang 2 lò xo: P1 bật/tắt nút Xanh mở luân phiên 2 cổng cho P2 qua sàn trượt, P2 đạp nút Cam 7.5s cho P1 leo lên mở lò xo rồi cùng đạp Hồng!'
  },
  {
    id: 14, code: '3-2', world: 2,
    name: 'Cầu Khỉ Đội Hòm', subtitle: 'Đội hòm chạy gạch vỡ & Đua cầu trời 7 giây!',
    icon: '🧱', theme: 'morning', parTime: 85,
    hint: 'Đứng đầu lấy hòm trên gác, ĐỘI HÒM LÊN ĐẦU chạy qua cầu gạch vỡ đặt vào nút Đỏ! Sau đó bạn qua bờ phải bấm nút Xanh 7s để người ở giữa bật lò xo lấy Khóa!'
  },
  {
    id: 15, code: '3-3', world: 2,
    name: 'Trạm Biến Áp Tử Thần', subtitle: 'Băng chuyền điện + Đẩy Két trên băng + Mật mã 1-2-3!',
    icon: '⚡', theme: 'night', parTime: 90,
    hint: 'Chạy ngược băng chuyền né tia điện bấm ①→② mở thang cả đội! Tầng trên đẩy Két trên sàn băng qua tia điện vào nút Đỏ, rồi xếp đầu bấm ③ mở Khóa!'
  },
  {
    id: 16, code: '3-4', world: 2,
    name: 'Kho Lạnh Tử Thần', subtitle: 'Hòm đôi sàn băng, sàn trượt nước & 2 Gà Điện!',
    icon: '❄️', theme: 'canal', parTime: 90,
    hint: 'Đẩy thùng gỗ vào Xanh mở cổng, đẩy Két trên băng né điện vào Đỏ chạy sàn trượt qua nước! 1 người giữ nút Xanh Ngọc ở gác trái cho bạn bật lò xo né 2 Gà Điện lấy Khóa!'
  },
  {
    id: 17, code: '3-5', world: 2,
    name: 'Vực Thẳm Cao Thế', subtitle: 'Trói dây + Cáp treo + Đu vực lấy Khóa + Mật mã ①②③!',
    icon: '🔌', theme: 'night', parTime: 95,
    hint: 'Đạp ① đi cáp treo sang trụ giữa, xếp đầu né điện bấm ②! Dùng dây thừng neo bờ cho bạn đu xuống vực gạch vỡ lấy Khóa rồi bấm ③ phá khiên về đích!'
  },
  {
    id: 18, code: '3-6', world: 2,
    name: 'Đại Tháp Tử Thần', subtitle: 'Chung kết hội tụ toàn bộ 18 thử thách cực gắt!',
    icon: '👑', theme: 'sunset', parTime: 110,
    hint: 'Vượt băng chuyền tia điện bấm ①→②, đẩy Két trên băng mở Cáp Treo né Gà Điện, bấm ③ lên Thang Cả Đội, băng 3 gạch vỡ né Boss Gà & xây Tháp Người cuối cùng!'
  }
];

/* =========================================================================
   PLAYABLE INTERACTIVE PICO PARK STAGE HUB (6 BIG DOORS PER WORLD!)
   ========================================================================= */
function buildHubData(worldIndex, playerCount) {
  const N = playerCount === 3 ? 3 : 2;
  const wIdx = Math.max(0, Math.min(WORLDS_META.length - 1, worldIndex | 0));
  const wMeta = WORLDS_META[wIdx];

  const spawns = N === 3
    ? [{ x: 560, y: 498 }, { x: 625, y: 498 }, { x: 690, y: 498 }]
    : [{ x: 585, y: 498 }, { x: 665, y: 498 }];

  // 6 large, evenly spaced Pico Park Doors on the flat Hub floor (y = 540)
  const hubDoors = [];
  const startStage = wIdx * 6;
  const doorW = 104;
  const doorH = 114;
  const firstX = 114;
  const gapX = 188;

  for (let i = 0; i < 6; i++) {
    const lvIdx = startStage + i;
    const lv = LEVELS_META[lvIdx];
    hubDoors.push({
      slot: i,
      levelIndex: lvIdx,
      code: lv.code,
      name: lv.name,
      icon: lv.icon,
      x: firstX + i * gapX,
      y: 540,
      w: doorW,
      h: doorH,
      readyCount: 0,
      charge: 0
    });
  }

  return {
    isHub: true,
    worldIndex: wIdx,
    worldMeta: wMeta,
    playerCount: N,
    theme: wIdx === 0 ? 'morning' : (wIdx === 1 ? 'arcade' : 'sunset'),
    ropeEnabled: false,
    spawns,
    solids: [
      { x: 0, y: 0, w: 36, h: 640, style: 'border' },
      { x: 1244, y: 0, w: 36, h: 640, style: 'border' },
      { x: 0, y: 0, w: 1280, h: 24, style: 'ceiling' },
      { x: 36, y: 540, w: 1208, h: 100, style: wIdx === 1 ? 'neon' : (wIdx === 2 ? 'gold' : 'grass') }
    ],
    hubDoors,
    // Side world-switching portals (walk into left/right edge or click top World tabs!)
    prevPortal: wIdx > 0 ? { x: 40, y: 446, w: 54, h: 94, targetWorld: wIdx - 1 } : null,
    nextPortal: wIdx < WORLDS_META.length - 1 ? { x: 1186, y: 446, w: 54, h: 94, targetWorld: wIdx + 1 } : null
  };
}

/* =========================================================================
   18 LEVELS BUILDER (ADAPTED FOR BOTH 2P AND 3P!)
   ========================================================================= */
function buildLevelData(levelIndex, playerCount) {
  const N = playerCount === 3 ? 3 : 2;
  const idx = Math.max(0, Math.min(LEVELS_META.length - 1, levelIndex | 0));
  const meta = LEVELS_META[idx];

  const walls = [
    { x: 0, y: 0, w: 40, h: 640, style: 'border' },
    { x: 1240, y: 0, w: 40, h: 640, style: 'border' },
    { x: 0, y: 0, w: 1280, h: 24, style: 'ceiling' }
  ];

  const data = {
    isHub: false,
    index: idx,
    meta,
    playerCount: N,
    theme: meta.theme,
    ropeEnabled: false,
    ropeLen: N === 3 ? ROPE_LEN_3P : ROPE_LEN_2P,
    spawns: [],
    solids: walls,
    conveyors: [],
    bridges: [],
    gates: [],
    buttons: [],
    syncGroups: [],
    seqGroups: [],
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
     MÀN 1 (1-1): SÂN XÓM TRỌ
     ===================================================================== */
  if (idx === 0) {
    data.spawns = N === 3
      ? [{ x: 74, y: 518 }, { x: 134, y: 518 }, { x: 194, y: 518 }]
      : [{ x: 84, y: 518 }, { x: 164, y: 518 }];

    data.solids.push(
      { x: 40, y: 560, w: 300, h: 80, style: 'grass' },
      { x: 340, y: 440, w: 340, h: 200, style: 'brick' },
      { x: 680, y: 520, w: 140, h: 120, style: 'concrete' },
      { x: 820, y: 440, w: 420, h: 200, style: 'grass' },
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
     MÀN 2 (1-2): CẦU RÚT BÀ TƯ
     ===================================================================== */
  else if (idx === 1) {
    data.spawns = N === 3
      ? [{ x: 60, y: 438 }, { x: 108, y: 438 }, { x: 156, y: 438 }]
      : [{ x: 74, y: 438 }, { x: 142, y: 438 }];

    data.solids.push(
      { x: 40, y: 480, w: 240, h: 160, style: 'grass' },
      { x: 450, y: 480, w: 240, h: 160, style: 'grass' },
      { x: 520, y: 360, w: 170, h: 24, style: 'brick' },
      { x: 890, y: 480, w: 350, h: 160, style: 'grass' },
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
      data.buttons.push({ id: 'o1', x: 1022, y: 468, w: 52, h: 12, color: 'orange', mode: 'hold', link: 'keyFence' });
      data.gates.push({ id: 'gtKey', x: 964, y: 245, w: 22, h: 115, color: 'orange', link: 'keyFence' });
    } else {
      data.gates.push({ id: 'gtKey', x: 964, y: 245, w: 22, h: 115, color: 'blue', link: 'bridge2High' });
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
     MÀN 3 (1-3): THANG MÁY CHUNG CƯ
     ===================================================================== */
  else if (idx === 2) {
    data.spawns = N === 3
      ? [{ x: 60, y: 518 }, { x: 108, y: 518 }, { x: 156, y: 518 }]
      : [{ x: 74, y: 518 }, { x: 138, y: 518 }];

    data.solids.push(
      { x: 40, y: 560, w: 740, h: 80, style: 'concrete' },
      { x: 360, y: 380, w: 260, h: 24, style: 'steel' },
      { x: 606, y: 354, w: 14, h: 26, style: 'steel' },
      { x: 360, y: 260, w: 140, h: 22, style: 'brick' },
      { x: 780, y: 290, w: 36, h: 270, style: 'steel' },
      { x: 780, y: 560, w: 460, h: 80, style: 'concrete' },
      { x: 780, y: 190, w: 350, h: 24, style: 'steel' },
      { x: 1140, y: 300, w: 100, h: 20, style: 'wood' },
      { x: 1045, y: 400, w: 110, h: 20, style: 'wood' },
      { x: 1140, y: 485, w: 100, h: 20, style: 'wood' }
    );
    data.elevators.push(
      { id: 'elA', x: 210, y: 536, w: 140, h: 24, bottomY: 536, topY: 380, required: 2, speed: 120, color: 'gold' },
      { id: 'elB', x: 630, y: 380, w: 140, h: 24, bottomY: 380, topY: 190, required: N, speed: 112, color: 'cyan', gateLink: 'shutter' }
    );
    data.crates.push({ id: 'box1', x: 404, y: 216, w: 46, h: 44, required: 1, kind: 'wood' });
    data.buttons.push({ id: 'r1', x: 540, y: 368, w: 58, h: 12, color: 'red', mode: 'hold', link: 'shutter' });
    data.gates.push({ id: 'gtShaft', x: 630, y: 274, w: 140, h: 24, color: 'red', link: 'shutter', horizontal: true });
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
     MÀN 4 (1-4): DÂY THỪNG TRÓI CHUNG
     ===================================================================== */
  else if (idx === 3) {
    data.ropeEnabled = true;
    data.spawns = N === 3
      ? [{ x: 64, y: 368 }, { x: 118, y: 368 }, { x: 172, y: 368 }]
      : [{ x: 82, y: 368 }, { x: 154, y: 368 }];

    data.solids.push(
      { x: 40, y: 410, w: 210, h: 180, style: 'concrete' },
      { x: 350, y: 380, w: 205, h: 210, style: 'concrete' },
      { x: 604, y: 446, w: 62, h: 18, style: 'wood' },
      { x: 715, y: 360, w: 200, h: 230, style: 'concrete' },
      { x: 1025, y: 320, w: 215, h: 270, style: 'brick' }
    );
    data.hazards.push({ x: 40, y: 590, w: 1200, h: 50, kind: 'electric' });
    data.buttons.push({ id: 'b1', x: 854, y: 348, w: 52, h: 12, color: 'blue', mode: 'hold', link: 'gap3' });
    data.bridges.push({ id: 'brGap3', x: 915, y: 342, w: 110, h: 18, color: 'blue', link: 'gap3' });
    data.movers.push({ id: 'drone1', x: 956, y: 220, w: 30, h: 30, kind: 'patrolZap', x1: 956, y1: 165, x2: 956, y2: 430, speed: 100, phase: 0 });
    data.key = { x: 635, y: 406 };
    data.door = { x: 1144, y: 320 };
    data.signs.push(
      { x: 145, y: 342, text: 'Bị trói dây chung!' },
      { x: 635, y: 308, text: 'Giữ bờ cho bạn đu lấy khóa!' },
      { x: 830, y: 292, text: 'Đạp Xanh bắc cầu!' }
    );
  }

  /* =====================================================================
     MÀN 5 (1-5): TIỆM NET 2000
     ===================================================================== */
  else if (idx === 4) {
    data.spawns = N === 3
      ? [{ x: 52, y: 498 }, { x: 94, y: 498 }, { x: 136, y: 498 }]
      : [{ x: 66, y: 498 }, { x: 122, y: 498 }];

    data.solids.push(
      { x: 40, y: 540, w: 600, h: 100, style: 'neon' },
      { x: 830, y: 540, w: 240, h: 100, style: 'neon' },
      { x: 220, y: 340, w: 240, h: 24, style: 'neon' },
      { x: 580, y: 340, w: 420, h: 24, style: 'neon' },
      { x: 880, y: 180, w: 170, h: 22, style: 'neon' },
      { x: 1080, y: 420, w: 160, h: 220, style: 'neon' }
    );
    data.hazards.push({ x: 640, y: 590, w: 190, h: 50, kind: 'electric' });
    data.crumbles.push(
      { id: 'cr1', x: 658, y: 540, w: 66, h: 20 },
      { id: 'cr2', x: 744, y: 540, w: 66, h: 20 }
    );
    data.springs.push(
      { id: 'sp1', x: 172, y: 524, w: 44, h: 16 },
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
      data.buttons.push({ id: 'p3', x: 746, y: 328, w: 48, h: 12, color: 'pink', mode: 'sync', syncGroup: 'pinkSync', link: 'pinkVault' });
    }
    data.syncGroups.push({ id: 'pinkSync', link: 'pinkVault', color: 'pink', required: N });
    data.bridges.push({ id: 'brO1', x: 460, y: 340, w: 120, h: 20, color: 'orange', link: 'laneOrange' });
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
     MÀN 6 (1-6): ĐỈNH NÓC HOÀNG HÔN
     ===================================================================== */
  else if (idx === 5) {
    data.spawns = N === 3
      ? [{ x: 56, y: 518 }, { x: 106, y: 518 }, { x: 156, y: 518 }]
      : [{ x: 70, y: 518 }, { x: 134, y: 518 }];

    data.solids.push(
      { x: 40, y: 560, w: 240, h: 80, style: 'brick' },
      { x: 280, y: 440, w: 370, h: 200, style: 'brick' },
      { x: 636, y: 400, w: 14, h: 40, style: 'steel' },
      { x: 650, y: 560, w: 104, h: 80, style: 'concrete' },
      { x: 760, y: 380, w: 330, h: 26, style: 'steel' },
      { x: 660, y: 240, w: 364, h: 24, style: 'gold' },
      { x: 140, y: 240, w: 330, h: 24, style: 'gold' },
      { x: 140, y: N === 3 ? 88 : 120, w: 132, h: 22, style: 'gold' }
    );
    data.hazards.push({ x: 754, y: 590, w: 486, h: 50, kind: 'electric' });
    data.buttons.push(
      { id: 'g1', x: 306, y: 428, w: 44, h: 12, color: 'green', mode: 'toggle', link: 'stair6' },
      { id: 'r1', x: 546, y: 428, w: 82, h: 12, color: 'red', mode: 'hold', link: 'springUnlock' },
      { id: 'c1', x: 904, y: 228, w: 44, h: 12, color: 'cyan', mode: 'toggle', link: 'returnSpring' }
    );
    data.bridges.push({ id: 'brStair6', x: 196, y: 500, w: 84, h: 18, color: 'green', link: 'stair6' });
    data.gates.push({ id: 'gtSpring', x: 656, y: 440, w: 22, h: 120, color: 'red', link: 'springUnlock' });
    data.crates.push({ id: 'safe6', x: 396, y: 388, w: 66, h: 52, required: N, kind: 'safe' });
    data.springs.push(
      { id: 'sp6', x: 696, y: 544, w: 44, h: 16 },
      { id: 'spRet', x: 1038, y: 364, w: 44, h: 16, link: 'returnSpring' }
    );
    data.elevators.push({ id: 'el6', x: 1100, y: 380, w: 132, h: 24, bottomY: 380, topY: 240, required: N, speed: 108, color: 'gold' });
    data.crumbles.push(
      { id: 'cr6a', x: 486, y: 240, w: 68, h: 20 },
      { id: 'cr6b', x: 576, y: 240, w: 68, h: 20 }
    );
    data.movers.push(
      { id: 'chicken1', x: 810, y: 468, w: 36, h: 30, kind: 'chickenDrone', x1: 775, y1: 468, x2: 915, y2: 468, speed: 95, phase: 0 },
      { id: 'zap6', x: 772, y: 170, w: 22, h: 70, kind: 'pulseZap', period: 2.9, onDur: 0.95, phase: 0.4 }
    );
    data.key = { x: 192, y: N === 3 ? 48 : 80 };
    data.door = { x: 948, y: 240 };
    data.signs.push(
      { x: 430, y: 344, text: `Đẩy Két (${N} người)!` },
      { x: 1166, y: 318, text: `Thang ${N} người!` },
      { x: 318, y: 184, text: `THÁP ${N} NGƯỜI!` }
    );
  }

  /* =====================================================================
     MÀN 7 (2-1): SÀN XÀ BÔNG TRƠN — Slippery Ice + Co-op Safe + Ice Stack
     ===================================================================== */
  else if (idx === 6) {
    data.spawns = N === 3
      ? [{ x: 64, y: 438 }, { x: 116, y: 438 }, { x: 168, y: 438 }]
      : [{ x: 80, y: 438 }, { x: 154, y: 438 }];

    data.solids.push(
      { x: 40, y: 480, w: 230, h: 160, style: 'grass' },
      // Giant Soapy Ice Deck 1
      { x: 340, y: 480, w: 420, h: 160, style: 'ice' },
      // Stopper lip at right end of Ice Deck 1 so Heavy Safe rests on Red Plate r1!
      { x: 746, y: 440, w: 14, h: 40, style: 'steel' },
      // Soapy Ice Island 2 (Exit + Key)
      { x: 910, y: 480, w: 330, h: 160, style: 'ice' },
      // Key Balcony 120px above Island 2 (open stacking space on left x=910..990!)
      { x: 990, y: 360, w: 170, h: 24, style: 'ice' }
    );
    data.hazards.push(
      { x: 270, y: 586, w: 70, h: 54, kind: 'water' },
      { x: 760, y: 586, w: 150, h: 54, kind: 'water' }
    );
    data.crates.push(
      { id: 'safe7', x: 480, y: 428, w: 66, h: 52, required: N, kind: 'safe' }
    );
    data.buttons.push(
      { id: 'r1', x: 656, y: 468, w: 84, h: 12, color: 'red', mode: 'hold', link: 'soapBr' }
    );
    data.bridges.push(
      { id: 'brSoap', x: 760, y: 480, w: 150, h: 20, color: 'red', link: 'soapBr' }
    );
    data.key = { x: 1090, y: 318 };
    data.door = { x: 1152, y: 480 };
    data.signs.push(
      { x: 455, y: 374, text: 'Coi chừng sàn xà bông!' },
      { x: 690, y: 404, text: `Đẩy Két (${N} người)!` },
      { x: 1075, y: 274, text: 'Xếp đầu trên băng!' }
    );
  }

  /* =====================================================================
     MÀN 8 (2-2): MẬT MÃ SỐ 1-2-3 — Ordered Sequence Buttons ① → ② → ③ (→ ④)
     ===================================================================== */
  else if (idx === 7) {
    data.spawns = N === 3
      ? [{ x: 56, y: 508 }, { x: 102, y: 508 }, { x: 148, y: 508 }]
      : [{ x: 68, y: 508 }, { x: 128, y: 508 }];

    data.solids.push(
      { x: 40, y: 550, w: 1200, h: 90, style: 'neon' },
      // Balcony ② (120px high -> 2P stack!)
      { x: 490, y: 430, w: 230, h: 24, style: 'neon' },
      // Step-up Mid-Left Platform (reached via Spring 1 at x=360!)
      { x: 240, y: 360, w: 130, h: 22, style: 'neon' },
      // Balcony ③ (80px above Mid-Left -> easy solo hop!)
      { x: 70, y: 280, w: 170, h: 24, style: 'neon' },
      // Right Balcony ④ (120px high -> 2P stack, holds Button ④ in 3P or step to Key!)
      { x: 860, y: 430, w: 190, h: 24, style: 'neon' },
      // Key Vault Top-Right (reached via Spring 2 at x=980 on floor -> 350, or Spring on Right Balcony!)
      { x: 1020, y: 270, w: 200, h: 24, style: 'gold' }
    );
    data.springs.push(
      { id: 'sp1', x: 374, y: 534, w: 44, h: 16 },
      { id: 'sp2', x: 960, y: 414, w: 44, h: 16 }
    );

    const seqTotal = N === 3 ? 4 : 3;
    data.seqGroups.push({ id: 'code123', link: 'vault8', color: 'cyan', total: seqTotal });
    data.buttons.push(
      { id: 's1', x: 210, y: 538, w: 48, h: 12, color: 'cyan', mode: 'seq', seqGroup: 'code123', seqOrder: 1, link: 'vault8' },
      { id: 's2', x: 580, y: 418, w: 48, h: 12, color: 'cyan', mode: 'seq', seqGroup: 'code123', seqOrder: 2, link: 'vault8' },
      { id: 's3', x: 130, y: 268, w: 48, h: 12, color: 'cyan', mode: 'seq', seqGroup: 'code123', seqOrder: 3, link: 'vault8' }
    );
    if (N === 3) {
      data.buttons.push(
        { id: 's4', x: 888, y: 418, w: 48, h: 12, color: 'cyan', mode: 'seq', seqGroup: 'code123', seqOrder: 4, link: 'vault8' }
      );
    }

    data.gates.push(
      { id: 'gtVault8', x: 1026, y: 158, w: 22, h: 112, color: 'cyan', link: 'vault8' }
    );
    data.movers.push(
      { id: 'orb8', x: 760, y: 495, w: 28, h: 28, kind: 'patrolZap', x1: 735, y1: 495, x2: 830, y2: 495, speed: 75, phase: 0 }
    );
    data.key = { x: 1130, y: 228 };
    data.door = { x: 1142, y: 550 };
    data.signs.push(
      { x: 234, y: 494, text: 'Bước 1: Đạp ①!' },
      { x: 604, y: 374, text: 'Bước 2: Đạp ②!' },
      { x: 156, y: 224, text: N === 3 ? 'Bước 3 → ④!' : 'Bước 3: Mở khóa!' }
    );
  }

  /* =====================================================================
     MÀN 9 (2-3): BĂNG CHUYỀN NGƯỢC — Reversible Conveyor Belts + Crate Push
     ===================================================================== */
  else if (idx === 8) {
    data.spawns = N === 3
      ? [{ x: 56, y: 508 }, { x: 106, y: 508 }, { x: 156, y: 508 }]
      : [{ x: 70, y: 508 }, { x: 136, y: 508 }];

    data.solids.push(
      { x: 40, y: 550, w: 270, h: 90, style: 'concrete' },
      { x: 310, y: 576, w: 450, h: 64, style: 'concrete' },
      // Control Mezzanine (120px high -> 2P stack at x=260!)
      { x: 70, y: 430, w: 180, h: 24, style: 'steel' },
      // Right Ground Floor
      { x: 760, y: 550, w: 480, h: 90, style: 'concrete' },
      // Stopper lip right after Red Plate r1 so crate lands squarely on r1!
      { x: 874, y: 522, w: 14, h: 28, style: 'steel' },
      // Upper Right Landing (reached via Spring sp1!)
      { x: 920, y: 350, w: 190, h: 24, style: 'steel' },
      // Upper Key Platform (left of Upper Conveyor 2!)
      { x: 340, y: 350, w: 180, h: 24, style: 'brick' }
    );
    // Lower Conveyor (normally pushes LEFT -135 -> reverse to RIGHT +135 with Orange Button!)
    // Upper Conveyor (normally pushes RIGHT +125 -> reverse to LEFT -125 with Orange Button!)
    data.conveyors.push(
      { id: 'cv1', x: 310, y: 550, w: 450, h: 26, speed: -135, reverseLink: 'revConv' },
      { id: 'cv2', x: 520, y: 350, w: 400, h: 24, speed: 125, reverseLink: 'revConv' }
    );
    // Crate [1] starts near left side of Lower Conveyor (Wait: starts on solid left ground x=240 so it doesn't drift off at spawn!)
    data.crates.push(
      { id: 'box9', x: 248, y: 506, w: 46, h: 44, required: 1, kind: 'wood' }
    );
    data.buttons.push(
      { id: 'o1', x: 134, y: 418, w: 56, h: 12, color: 'orange', mode: 'hold', link: 'revConv' },
      { id: 'r1', x: 792, y: 538, w: 76, h: 12, color: 'red', mode: 'hold', link: 'spring9' }
    );
    data.springs.push(
      { id: 'sp9', x: 1126, y: 534, w: 44, h: 16, link: 'spring9' }
    );
    data.gates.push(
      { id: 'gtKey9', x: 470, y: 240, w: 22, h: 110, color: 'red', link: 'spring9' }
    );
    data.key = { x: 400, y: 308 };
    data.door = { x: 1142, y: 550 };
    data.signs.push(
      { x: 160, y: 374, text: 'Giữ Cam đảo băng chuyền!' },
      { x: 535, y: 498, text: 'Đẩy thùng qua nút Đỏ!' },
      { x: 720, y: 306, text: 'Băng chuyền tầng 2!' }
    );
  }

  /* =====================================================================
     MÀN 10 (2-4): CÂN THÙNG LÊN THANG — Crate + All Players on (N+1) Elevator!
     ===================================================================== */
  else if (idx === 9) {
    data.spawns = N === 3
      ? [{ x: 260, y: 518 }, { x: 320, y: 518 }, { x: 380, y: 518 }]
      : [{ x: 280, y: 518 }, { x: 360, y: 518 }];

    data.solids.push(
      // Ground floor stops at x=616 so Elevator el10a sits 100% FLUSH at y=560 (easy smooth crate push!)
      { x: 40, y: 560, w: 576, h: 80, style: 'grass' },
      // Recessed elevator shaft floor under el10a
      { x: 616, y: 584, w: 164, h: 56, style: 'concrete' },
      // Left Mezzanine holding Wooden Crate [1] (120px high -> 2P stack at x=236!)
      { x: 60, y: 440, w: 160, h: 22, style: 'brick' },
      // Right Elevated Floor (y = 380, stops at x=1092 so el10b sits 100% FLUSH at y=380!)
      { x: 780, y: 380, w: 312, h: 260, style: 'brick' },
      // Recessed elevator shaft floor under el10b
      { x: 1092, y: 404, w: 148, h: 236, style: 'concrete' },
      // Stopper lip right after Red Plate r1 on y=380
      { x: 966, y: 354, w: 14, h: 26, style: 'steel' },
      // Attic Key Deck (y = 200, reached via Elevator 2!)
      { x: 760, y: 200, w: 320, h: 24, style: 'wood' }
    );
    data.crates.push(
      { id: 'box10', x: 112, y: 396, w: 46, h: 44, required: 1, kind: 'wood' }
    );
    // Elevator 1 sits 100% FLUSH with floor (y=560) & wide (160px) so Crate + ALL N players slide right on!
    data.elevators.push(
      { id: 'el10a', x: 618, y: 560, w: 160, h: 24, bottomY: 560, topY: 380, required: N + 1, speed: 115, color: 'gold' },
      { id: 'el10b', x: 1094, y: 380, w: 140, h: 24, bottomY: 380, topY: 200, required: N, speed: 110, color: 'cyan', gateLink: 'atticGate' }
    );
    data.buttons.push(
      { id: 'g1', x: 822, y: 368, w: 44, h: 12, color: 'green', mode: 'toggle', link: 'rescueSp10' },
      { id: 'r1', x: 900, y: 368, w: 60, h: 12, color: 'red', mode: 'hold', link: 'atticGate' }
    );
    data.springs.push(
      { id: 'sp10', x: 552, y: 544, w: 44, h: 16, link: 'rescueSp10' }
    );
    data.gates.push(
      { id: 'gt10', x: 1094, y: 268, w: 140, h: 22, color: 'red', link: 'atticGate', horizontal: true }
    );
    data.movers.push(
      { id: 'zap10', x: 924, y: 130, w: 22, h: 70, kind: 'pulseZap', period: 2.7, onDur: 0.95, phase: 0 }
    );
    data.key = { x: 812, y: 158 };
    data.door = { x: 1004, y: 380 };
    data.signs.push(
      { x: 140, y: 374, text: 'Đội thùng lên đầu / đẩy xuống!' },
      { x: 698, y: 492, text: `Thùng + ${N} người lên thang!` },
      { x: 930, y: 318, text: 'Nhấn ↓/S thả đè nút Đỏ!' }
    );
  }

  /* =====================================================================
     MÀN 11 (2-5): CÁP TREO QUA HẺM — Dual Horizontal Weight Shuttles!
     ===================================================================== */
  else if (idx === 10) {
    data.spawns = N === 3
      ? [{ x: 60, y: 418 }, { x: 112, y: 418 }, { x: 164, y: 418 }]
      : [{ x: 78, y: 418 }, { x: 148, y: 418 }];

    data.solids.push(
      { x: 40, y: 460, w: 230, h: 180, style: 'brick' },
      // Mid Tower (open stacking space on left x=540..610!)
      { x: 540, y: 460, w: 180, h: 180, style: 'brick' },
      // Key Ledge 120px above Mid Tower
      { x: 610, y: 340, w: 114, h: 24, style: 'gold' },
      // Right Exit Tower
      { x: 1020, y: 460, w: 220, h: 180, style: 'brick' }
    );
    data.hazards.push(
      { x: 270, y: 590, w: 270, h: 50, kind: 'electric' },
      { x: 720, y: 590, w: 300, h: 50, kind: 'electric' }
    );
    // Horizontal Shuttles requiring ALL N players!
    data.elevators.push(
      { id: 'sh11a', axis: 'x', x: 272, y: 460, w: 136, h: 24, startX: 272, endX: 402, required: N, speed: 120, color: 'cyan' },
      { id: 'sh11b', axis: 'x', x: 722, y: 460, w: 136, h: 24, startX: 722, endX: 882, required: N, speed: 120, color: 'gold' }
    );
    data.movers.push(
      { id: 'orb11', x: 418, y: 330, w: 28, h: 28, kind: 'patrolZap', x1: 418, y1: 270, x2: 418, y2: 432, speed: 90, phase: 0 },
      { id: 'chick11', x: 860, y: 350, w: 36, h: 30, kind: 'chickenDrone', x1: 860, y1: 260, x2: 860, y2: 425, speed: 95, phase: 1.5 }
    );
    data.key = { x: 668, y: 298 };
    data.door = { x: 1138, y: 460 };
    data.signs.push(
      { x: 340, y: 410, text: `Cáp treo ${N} người!` },
      { x: 664, y: 256, text: 'Xếp đầu lấy khóa!' },
      { x: 790, y: 410, text: 'Né Gà Điện!' }
    );
  }

  /* =====================================================================
     MÀN 12 (2-6): THANG DÂY ĐÊM KHUYA — Vertical Elastic Rope Ascent!
     ===================================================================== */
  else if (idx === 11) {
    data.ropeEnabled = true;
    data.spawns = N === 3
      ? [{ x: 60, y: 362 }, { x: 112, y: 362 }, { x: 164, y: 362 }]
      : [{ x: 76, y: 362 }, { x: 146, y: 362 }];

    data.solids.push(
      // Step 1 (y = 404 -> safely holds dangling teammate >20px above electric floor!)
      { x: 40, y: 404, w: 210, h: 186, style: 'concrete' },
      // Step 2 (up 60px to y=344, gap 80px)
      { x: 330, y: 344, w: 195, h: 246, style: 'concrete' },
      // Step 3 (up 62px to y=282, gap 80px)
      { x: 605, y: 282, w: 215, h: 308, style: 'concrete' },
      // Upper-Left Key Balcony (up 66px from Step 3 to y=216, gap 55px!)
      { x: 390, y: 216, w: 160, h: 24, style: 'brick' },
      // Top-Right Exit Deck (up 56px from Step 3 to y=226, gap 75px)
      { x: 895, y: 226, w: 345, h: 364, style: 'brick' }
    );
    data.hazards.push({ x: 40, y: 590, w: 1200, h: 50, kind: 'electric' });
    data.buttons.push(
      { id: 'g1', x: 740, y: 270, w: 50, h: 12, color: 'green', mode: 'toggle', link: 'key12' }
    );
    data.gates.push(
      { id: 'gt12', x: 520, y: 106, w: 22, h: 110, color: 'green', link: 'key12' }
    );
    data.movers.push(
      { id: 'zap12', x: 1020, y: 156, w: 22, h: 70, kind: 'pulseZap', period: 2.8, onDur: 0.9, phase: 0.4 }
    );
    data.key = { x: 452, y: 174 };
    data.door = { x: 1144, y: 226 };
    data.signs.push(
      { x: 145, y: 340, text: 'Leo bậc cùng dây!' },
      { x: 470, y: 136, text: 'Bật Xanh rồi lên lấy!' },
      { x: 960, y: 168, text: 'Nhảy qua tia điện!' }
    );
  }

  /* =====================================================================
     MÀN 13 (3-1): CÔNG TẮC ĐẢO PHA — Alternating Gates + 7.5s Timed Relay + Trenches!
     ===================================================================== */
  else if (idx === 12) {
    data.spawns = N === 3
      ? [{ x: 562, y: 508 }, { x: 625, y: 508 }, { x: 688, y: 508 }]
      : [{ x: 576, y: 508 }, { x: 672, y: 508 }];

    data.solids.push(
      // 3 Bottom Islands separated by High-Voltage Electric Trenches!
      { x: 40, y: 550, w: 190, h: 90, style: 'neon' },
      { x: 545, y: 550, w: 190, h: 90, style: 'neon' },
      { x: 1050, y: 550, w: 190, h: 90, style: 'neon' },
      // Central Upper Divider Wall anchored cleanly to ceiling
      { x: 626, y: 24, w: 28, h: 416, style: 'steel' },
      // Left Wing Mid & Top
      { x: 150, y: 390, w: 270, h: 24, style: 'neon' },
      { x: 110, y: 238, w: 340, h: 24, style: 'gold' },
      // Right Wing Outer Mid (open sky 1128..1240 above spR!), Inner Mid & Top (open sky 654..850 above spR2!)
      { x: 1010, y: 390, w: 118, h: 24, style: 'neon' },
      { x: 654, y: 390, w: 176, h: 24, style: 'neon' },
      { x: 850, y: 238, w: 260, h: 24, style: 'neon' }
    );
    data.hazards.push(
      { x: 230, y: 590, w: 315, h: 50, kind: 'electric' },
      { x: 735, y: 590, w: 315, h: 50, kind: 'electric' }
    );
    // Crumbly bridges crossing both lower electric trenches!
    data.crumbles.push(
      { id: 'c13_1', x: 252, y: 550, w: 70, h: 20 },
      { id: 'c13_2', x: 350, y: 550, w: 70, h: 20 },
      { id: 'c13_3', x: 448, y: 550, w: 70, h: 20 },
      { id: 'c13_4', x: 760, y: 550, w: 70, h: 20 },
      { id: 'c13_5', x: 858, y: 550, w: 70, h: 20 },
      { id: 'c13_6', x: 956, y: 550, w: 70, h: 20 }
    );
    // Auto-moving platform gliding across the Right Wing chasm!
    data.elevators.push(
      { id: 'auto13', axis: 'x', auto: true, x: 836, y: 390, w: 96, h: 22, startX: 836, endX: 908, speed: 78, color: 'cyan' }
    );
    data.springs.push(
      { id: 'spL', x: 74, y: 534, w: 44, h: 16 },
      { id: 'spR', x: 1162, y: 534, w: 44, h: 16 },
      { id: 'spR2', x: 774, y: 374, w: 44, h: 16, link: 'wingGreen' }
    );
    data.buttons.push(
      // Blue Phase Button toggles Gate A (normal) & Gate B (INVERTED!) on Right Wing!
      { id: 'b1', x: 256, y: 378, w: 50, h: 12, color: 'blue', mode: 'hold', link: 'phaseBlue' },
      // 7.5-second TIMED Orange Switch for intense escalator dash on Left Wing!
      { id: 'o1', x: 676, y: 378, w: 50, h: 12, color: 'orange', mode: 'timed', duration: 7.5, link: 'wingOrange' },
      // Green Toggle on Left Top unlocks Right Inner Spring spR2
      { id: 'g1', x: 396, y: 226, w: 44, h: 12, color: 'green', mode: 'toggle', link: 'wingGreen' },
      // Simultaneous Pink Sync Lock
      { id: 'p1', x: 306, y: 226, w: 50, h: 12, color: 'pink', mode: 'sync', syncGroup: 'sync13', link: 'vault13' },
      { id: 'p2', x: 958, y: 226, w: 50, h: 12, color: 'pink', mode: 'sync', syncGroup: 'sync13', link: 'vault13' }
    );
    if (N === 3) {
      data.buttons.push(
        { id: 'p3', x: 676, y: 538, w: 48, h: 12, color: 'pink', mode: 'sync', syncGroup: 'sync13', link: 'vault13' }
      );
    }
    data.syncGroups.push({ id: 'sync13', link: 'vault13', color: 'pink', required: N });
    data.bridges.push(
      { id: 'brL2', x: 436, y: 314, w: 144, h: 18, color: 'orange', link: 'wingOrange' }
    );
    data.gates.push(
      // Alternating Phase Gates: Press Blue to open A (closes B), Release Blue to open B!
      { id: 'gtR_A', x: 1012, y: 278, w: 22, h: 112, color: 'blue', link: 'phaseBlue', invert: false },
      { id: 'gtR_B', x: 742, y: 278, w: 22, h: 112, color: 'blue', link: 'phaseBlue', invert: true },
      { id: 'gtKey13', x: 238, y: 126, w: 22, h: 112, color: 'pink', link: 'vault13' }
    );
    data.movers.push(
      { id: 'orb13', x: 912, y: 275, w: 26, h: 26, kind: 'patrolZap', x1: 912, y1: 268, x2: 912, y2: 360, speed: 78, phase: 0 },
      { id: 'chick13', x: 268, y: 196, w: 36, h: 30, kind: 'chickenDrone', x1: 268, y1: 196, x2: 406, y2: 196, speed: 82, phase: 0 }
    );
    data.key = { x: 162, y: 196 };
    data.door = { x: 611, y: 550 };
    data.signs.push(
      { x: 280, y: 318, text: '1. Bật/Tắt Xanh đảo 2 cổng!' },
      { x: 752, y: 318, text: '2. Đạp Cam 7.5s!' },
      { x: 980, y: 158, text: `3. Đạp Hồng CÙNG LÚC (${N})!` }
    );
  }

  /* =====================================================================
     MÀN 14 (3-2): CẦU KHỈ ĐỘI HÒM — Head-Carry Crate Over Crumbly Tiles + 7s Sky Dash!
     ===================================================================== */
  else if (idx === 13) {
    data.spawns = N === 3
      ? [{ x: 54, y: 428 }, { x: 104, y: 428 }, { x: 154, y: 428 }]
      : [{ x: 70, y: 428 }, { x: 146, y: 428 }];

    data.solids.push(
      { x: 40, y: 470, w: 195, h: 170, style: 'grass' },
      // High Crate Shelf (120px above Start -> 2P head-stack at x=162..235; 58px room behind box14 to push right!)
      { x: 40, y: 350, w: 122, h: 22, style: 'brick' },
      // Mid Island (drop box14 onto Red Plate r1!)
      { x: 505, y: 470, w: 175, h: 170, style: 'grass' },
      // Right Bank
      { x: 970, y: 470, w: 270, h: 170, style: 'grass' }
    );
    data.hazards.push(
      { x: 235, y: 586, w: 270, h: 54, kind: 'water' },
      { x: 680, y: 586, w: 290, h: 54, kind: 'water' }
    );
    data.crates.push(
      { id: 'box14', x: 98, y: 306, w: 46, h: 44, required: 1, kind: 'wood' }
    );
    data.crumbles.push(
      { id: 'c14_1', x: 252, y: 470, w: 68, h: 20 },
      { id: 'c14_2', x: 337, y: 470, w: 68, h: 20 },
      { id: 'c14_3', x: 422, y: 470, w: 68, h: 20 },
      { id: 'c14_4', x: 700, y: 470, w: 70, h: 20 },
      { id: 'c14_5', x: 790, y: 470, w: 70, h: 20 },
      { id: 'c14_6', x: 880, y: 470, w: 70, h: 20 }
    );
    data.buttons.push(
      { id: 'r1', x: 522, y: 458, w: 64, h: 12, color: 'red', mode: 'hold', link: 'midCrate14' },
      // 7-second TIMED Green Switch opens High Sky Bridge for Key Dash!
      { id: 'g14', x: 1022, y: 458, w: 50, h: 12, color: 'green', mode: 'timed', duration: 7.0, link: 'skyBridge14' }
    );
    data.gates.push(
      { id: 'gt14', x: 978, y: 358, w: 22, h: 112, color: 'red', link: 'midCrate14' }
    );
    data.springs.push(
      { id: 'sp14', x: 616, y: 454, w: 44, h: 16, link: 'midCrate14' }
    );
    data.bridges.push(
      { id: 'brSky14', x: 685, y: 295, w: 280, h: 20, color: 'green', link: 'skyBridge14' }
    );
    data.movers.push(
      { id: 'orb14', x: 358, y: 335, w: 26, h: 26, kind: 'patrolZap', x1: 358, y1: 315, x2: 358, y2: 430, speed: 88, phase: 0 },
      { id: 'zap14', x: 814, y: 400, w: 22, h: 70, kind: 'pulseZap', period: 2.7, onDur: 0.9, phase: 0.3 },
      { id: 'chick14', x: 715, y: 250, w: 36, h: 30, kind: 'chickenDrone', x1: 710, y1: 250, x2: 915, y2: 250, speed: 102, phase: 0 }
    );
    data.key = { x: 825, y: 254 };
    data.door = { x: 1146, y: 470 };
    data.signs.push(
      { x: 138, y: 292, text: 'Đội hòm chạy qua gạch vỡ!' },
      { x: 575, y: 382, text: 'Thả hòm (↓) đè Đỏ!' },
      { x: 825, y: 178, text: 'Bật Xanh 7s đua lấy Khóa!' }
    );
  }

  /* =====================================================================
     MÀN 15 (3-3): TRẠM BIẾN ÁP TỬ THẦN — Reverse Conveyor + Ice Safe + ①②③!
     ===================================================================== */
  else if (idx === 14) {
    data.spawns = N === 3
      ? [{ x: 56, y: 508 }, { x: 106, y: 508 }, { x: 156, y: 508 }]
      : [{ x: 74, y: 508 }, { x: 144, y: 508 }];

    data.solids.push(
      { x: 40, y: 550, w: 180, h: 90, style: 'concrete' },
      { x: 220, y: 576, w: 660, h: 64, style: 'concrete' },
      { x: 880, y: 550, w: 210, h: 90, style: 'concrete' },
      // Recessed flush shaft floor under el15
      { x: 1090, y: 574, w: 150, h: 66, style: 'concrete' },
      // Upper Substation: Steel ends + SLIPPERY ICE MIDDLE for Safe Push!
      { x: 160, y: 360, w: 140, h: 24, style: 'steel' },
      { x: 164, y: 320, w: 14, h: 40, style: 'steel' },
      { x: 300, y: 360, w: 640, h: 24, style: 'ice' },
      { x: 940, y: 360, w: 146, h: 24, style: 'steel' },
      // Top Transformer Key Deck (120px up -> 2P stack at x=575!)
      { x: 210, y: 240, w: 340, h: 24, style: 'brick' }
    );
    data.conveyors.push(
      { id: 'cv15', x: 220, y: 550, w: 660, h: 26, speed: -130 }
    );
    data.elevators.push(
      { id: 'el15', x: 1094, y: 550, w: 140, h: 24, bottomY: 550, topY: 360, required: N, speed: 120, color: 'gold', gateLink: 'el15Open' }
    );
    data.crates.push(
      { id: 'safe15', x: 840, y: 308, w: 66, h: 52, required: N, kind: 'safe' }
    );
    // Two sequences: ①→② opens Lower Elevator, then ③ on Top Roof opens Key Shield!
    data.seqGroups.push({ id: 'seq15a', link: 'el15Open', color: 'cyan', total: 2 });
    data.buttons.push(
      { id: 's15_1', x: 430, y: 538, w: 46, h: 12, color: 'cyan', mode: 'seq', seqGroup: 'seq15a', seqOrder: 1, link: 'el15Open' },
      { id: 's15_2', x: 970, y: 538, w: 46, h: 12, color: 'cyan', mode: 'seq', seqGroup: 'seq15a', seqOrder: 2, link: 'el15Open' },
      { id: 'r1', x: 186, y: 348, w: 86, h: 12, color: 'red', mode: 'hold', link: 'vault15' },
      { id: 'g15', x: 446, y: 228, w: 46, h: 12, color: 'green', mode: 'toggle', link: 'keyShield15' }
    );
    data.gates.push(
      { id: 'gt15a', x: 516, y: 128, w: 22, h: 112, color: 'red', link: 'vault15' },
      { id: 'gt15b', x: 340, y: 128, w: 22, h: 112, color: 'green', link: 'keyShield15' }
    );
    data.movers.push(
      { id: 'z15_1', x: 325, y: 480, w: 22, h: 70, kind: 'pulseZap', period: 2.7, onDur: 0.95, phase: 0.0 },
      { id: 'z15_2', x: 540, y: 480, w: 22, h: 70, kind: 'pulseZap', period: 2.7, onDur: 0.95, phase: 0.9 },
      { id: 'z15_3', x: 750, y: 480, w: 22, h: 70, kind: 'pulseZap', period: 2.7, onDur: 0.95, phase: 1.8 },
      { id: 'z15_4', x: 690, y: 290, w: 22, h: 70, kind: 'pulseZap', period: 2.9, onDur: 0.9, phase: 0.4 },
      { id: 'z15_5', x: 470, y: 290, w: 22, h: 70, kind: 'pulseZap', period: 2.9, onDur: 0.9, phase: 1.8 },
      { id: 'orb15', x: 372, y: 200, w: 26, h: 26, kind: 'patrolZap', x1: 368, y1: 200, x2: 486, y2: 200, speed: 82, phase: 0 }
    );
    data.key = { x: 260, y: 198 };
    data.door = { x: 985, y: 360 };
    data.signs.push(
      { x: 455, y: 450, text: 'Ngược băng chuyền bấm ①→②!' },
      { x: 615, y: 266, text: `Đẩy Két trên BĂNG (${N} người)!` },
      { x: 360, y: 120, text: 'Xếp đầu bật Xanh lấy Khóa!' }
    );
  }

  /* =====================================================================
     MÀN 16 (3-4): KHO LẠNH TỬ THẦN — Double Ice Crates + Auto Shuttle + Split Key!
     ===================================================================== */
  else if (idx === 15) {
    data.spawns = N === 3
      ? [{ x: 60, y: 508 }, { x: 112, y: 508 }, { x: 164, y: 508 }]
      : [{ x: 78, y: 508 }, { x: 152, y: 508 }];

    data.solids.push(
      { x: 40, y: 550, w: 680, h: 90, style: 'ice' },
      { x: 706, y: 510, w: 14, h: 40, style: 'steel' },
      // Upper Ice Loft (open stacking space on left x=40..110!)
      { x: 110, y: 430, w: 450, h: 24, style: 'ice' },
      { x: 114, y: 396, w: 14, h: 34, style: 'steel' },
      // Right Ice Island
      { x: 990, y: 550, w: 250, h: 90, style: 'ice' },
      // Upper Key Ice Shelf (stops at x=1140 leaving 100px open sky above sp16 at x=1176!)
      { x: 950, y: 350, w: 190, h: 24, style: 'ice' }
    );
    data.hazards.push({ x: 720, y: 590, w: 270, h: 50, kind: 'water' });
    data.crates.push(
      { id: 'box16', x: 330, y: 386, w: 46, h: 44, required: 1, kind: 'wood' },
      { id: 'safe16', x: 350, y: 498, w: 66, h: 52, required: N, kind: 'safe' }
    );
    // Auto-moving Ice Shuttle gliding flush at y=550 across water once Red Plate r1 is held by Safe!
    data.elevators.push(
      { id: 'auto16', axis: 'x', auto: true, x: 726, y: 550, w: 112, h: 22, startX: 726, endX: 874, speed: 95, color: 'red', gateLink: 'shuttle16' }
    );
    data.buttons.push(
      { id: 'b1', x: 134, y: 418, w: 62, h: 12, color: 'blue', mode: 'hold', link: 'gateIce16' },
      { id: 'r1', x: 622, y: 538, w: 80, h: 12, color: 'red', mode: 'hold', link: 'shuttle16' },
      // Cyan Hold on Left Loft opens Cyan Key Gate on Right Shelf (split-team coop!)
      { id: 'c1', x: 492, y: 418, w: 48, h: 12, color: 'cyan', mode: 'hold', link: 'keyGate16' },
      // Green Toggle on Right Island permanently locks Express Bridge over water!
      { id: 'g16', x: 1006, y: 538, w: 48, h: 12, color: 'green', mode: 'toggle', link: 'expBr16' }
    );
    data.gates.push(
      { id: 'gt16', x: 564, y: 454, w: 22, h: 96, color: 'blue', link: 'gateIce16' },
      { id: 'gtKey16', x: 1076, y: 238, w: 22, h: 112, color: 'cyan', link: 'keyGate16' }
    );
    data.bridges.push(
      { id: 'brExp16', x: 720, y: 550, w: 270, h: 20, color: 'green', link: 'expBr16' }
    );
    data.springs.push(
      { id: 'sp16', x: 1176, y: 534, w: 44, h: 16 }
    );
    data.movers.push(
      { id: 'orb16', x: 260, y: 382, w: 26, h: 26, kind: 'patrolZap', x1: 210, y1: 382, x2: 455, y2: 382, speed: 88, phase: 0 },
      { id: 'zap16', x: 505, y: 480, w: 22, h: 70, kind: 'pulseZap', period: 2.8, onDur: 0.9, phase: 0.5 },
      { id: 'chick16a', x: 1015, y: 504, w: 36, h: 30, kind: 'chickenDrone', x1: 1005, y1: 504, x2: 1118, y2: 504, speed: 86, phase: 0 },
      { id: 'chick16b', x: 970, y: 302, w: 36, h: 30, kind: 'chickenDrone', x1: 960, y1: 302, x2: 1034, y2: 302, speed: 82, phase: 1.8 }
    );
    data.key = { x: 998, y: 308 };
    data.door = { x: 1086, y: 550 };
    data.signs.push(
      { x: 280, y: 342, text: '1. Thùng → Xanh • Giữ Ngọc cho bạn!' },
      { x: 430, y: 472, text: `2. Két né điện → Đỏ (${N} người)!` },
      { x: 1045, y: 214, text: '3. Né 2 Gà Điện lấy Khóa!' }
    );
  }

  /* =====================================================================
     MÀN 17 (3-5): VỰC THẲM CAO THẾ — Rope + Shuttle + Crumbly Canyon Key + ①②③!
     ===================================================================== */
  else if (idx === 16) {
    data.ropeEnabled = true;
    data.spawns = N === 3
      ? [{ x: 50, y: 362 }, { x: 98, y: 362 }, { x: 146, y: 362 }]
      : [{ x: 66, y: 362 }, { x: 132, y: 362 }];

    data.solids.push(
      { x: 40, y: 404, w: 180, h: 186, style: 'concrete' },
      // Tower 2 (open stacking headroom x=494..554!)
      { x: 494, y: 404, w: 192, h: 186, style: 'concrete' },
      // Upper Balcony ② above Tower 2 (120px high -> chained head-stack!)
      { x: 554, y: 284, w: 132, h: 22, style: 'brick' },
      // Tower 3 (Exit + Sequence ③)
      { x: 896, y: 380, w: 344, h: 210, style: 'brick' }
    );
    data.hazards.push({ x: 40, y: 590, w: 1200, h: 50, kind: 'electric' });
    data.elevators.push(
      { id: 'sh17', axis: 'x', x: 224, y: 404, w: 136, h: 24, startX: 224, endX: 356, required: N, speed: 118, color: 'cyan' }
    );
    // Single crumbly stone over the Hanging Key Canyon!
    data.crumbles.push(
      { id: 'c17_1', x: 758, y: 404, w: 68, h: 20 }
    );
    // 3-step ordered sequence ① → ② → ③ drops the Exit Laser Shield!
    data.seqGroups.push({ id: 'seq17', link: 'open17', color: 'cyan', total: 3 });
    data.buttons.push(
      { id: 's17_1', x: 164, y: 392, w: 46, h: 12, color: 'cyan', mode: 'seq', seqGroup: 'seq17', seqOrder: 1, link: 'open17' },
      { id: 's17_2', x: 626, y: 272, w: 46, h: 12, color: 'cyan', mode: 'seq', seqGroup: 'seq17', seqOrder: 2, link: 'open17' },
      { id: 's17_3', x: 924, y: 368, w: 46, h: 12, color: 'cyan', mode: 'seq', seqGroup: 'seq17', seqOrder: 3, link: 'open17' }
    );
    data.gates.push(
      { id: 'gt17', x: 1094, y: 268, w: 22, h: 112, color: 'cyan', link: 'open17' }
    );
    data.movers.push(
      { id: 'orb17', x: 340, y: 270, w: 26, h: 26, kind: 'patrolZap', x1: 340, y1: 240, x2: 340, y2: 380, speed: 92, phase: 0 },
      { id: 'zap17', x: 576, y: 214, w: 22, h: 70, kind: 'pulseZap', period: 2.7, onDur: 0.85, phase: 0.3 },
      { id: 'chick17', x: 970, y: 334, w: 36, h: 30, kind: 'chickenDrone', x1: 968, y1: 334, x2: 1054, y2: 334, speed: 84, phase: 0 }
    );
    // Signature Hanging Canyon Key! Anchor on Tower 2/3 while friend dangles to grab it!
    data.key = { x: 792, y: 468 };
    data.door = { x: 1152, y: 380 };
    data.signs.push(
      { x: 155, y: 334, text: '① → Cáp treo!' },
      { x: 620, y: 190, text: 'Xếp đầu né điện bấm ②!' },
      { x: 792, y: 336, text: 'Neo bờ đu vực lấy Khóa!' }
    );
  }

  /* =====================================================================
     MÀN 18 (3-6): ĐẠI THÁP TỬ THẦN — LEGENDARY 4-PHASE FINALE!
     ===================================================================== */
  else {
    data.spawns = N === 3
      ? [{ x: 48, y: 518 }, { x: 92, y: 518 }, { x: 136, y: 518 }]
      : [{ x: 60, y: 518 }, { x: 118, y: 518 }];

    data.solids.push(
      // Phase 1: Lower Conveyor Yard
      { x: 40, y: 560, w: 160, h: 80, style: 'brick' },
      { x: 200, y: 584, w: 420, h: 56, style: 'concrete' },
      { x: 620, y: 560, w: 220, h: 80, style: 'concrete' },
      // Phase 2: Mid-Right Steel Launch Lip + SLIPPERY ICE Safe Deck! (leaves 92px open sky 760..852 above sp18a!)
      { x: 852, y: 390, w: 68, h: 26, style: 'steel' },
      { x: 920, y: 390, w: 320, h: 26, style: 'ice' },
      { x: 854, y: 350, w: 14, h: 40, style: 'steel' },
      // Phase 3: Mid-Left Elevator Deck
      { x: 170, y: 390, w: 254, h: 26, style: 'steel' },
      // Phase 4: Grand Sunset Rooftop (stops at x=1158 leaving 82px open sky above sp18ret!)
      { x: 170, y: 236, w: 230, h: 24, style: 'gold' },
      { x: 672, y: 236, w: 486, h: 24, style: 'gold' },
      // Final Victory Crown Pedestal (2P: 120px high at y=116; 3P: 152px high at y=84!)
      { x: 896, y: N === 3 ? 84 : 116, w: 120, h: 22, style: 'gold' }
    );
    data.conveyors.push(
      { id: 'cv18', x: 200, y: 560, w: 420, h: 24, speed: -140 }
    );
    // Ordered Sequence ① → ② (opens Spring Gate) + Orange Toggle unlocks Top Elevator!
    data.seqGroups.push({ id: 'seq18', link: 'openSp18', color: 'cyan', total: 2 });
    data.buttons.push(
      { id: 's18_1', x: 144, y: 548, w: 44, h: 12, color: 'cyan', mode: 'seq', seqGroup: 'seq18', seqOrder: 1, link: 'openSp18' },
      { id: 's18_2', x: 650, y: 548, w: 44, h: 12, color: 'cyan', mode: 'seq', seqGroup: 'seq18', seqOrder: 2, link: 'openSp18' },
      { id: 'r18', x: 870, y: 378, w: 80, h: 12, color: 'red', mode: 'hold', link: 'shuttle18' },
      { id: 'o18', x: 256, y: 378, w: 48, h: 12, color: 'orange', mode: 'toggle', link: 'el18Unlock' },
      { id: 'g18', x: 202, y: 224, w: 46, h: 12, color: 'green', mode: 'toggle', link: 'retSp18' }
    );
    data.gates.push(
      { id: 'gtSp18', x: 740, y: 448, w: 22, h: 112, color: 'cyan', link: 'openSp18' },
      { id: 'gtEl18', x: 44, y: 294, w: 122, h: 22, color: 'orange', link: 'el18Unlock', horizontal: true }
    );
    data.springs.push(
      { id: 'sp18a', x: 778, y: 544, w: 44, h: 16 },
      { id: 'sp18ret', x: 1176, y: 374, w: 44, h: 16, link: 'retSp18' }
    );
    data.crates.push(
      { id: 'safe18', x: 1052, y: 338, w: 66, h: 52, required: N, kind: 'safe' }
    );
    data.elevators.push(
      { id: 'sh18', axis: 'x', x: 628, y: 390, w: 132, h: 24, startX: 628, endX: 426, required: N, speed: 125, color: 'red', gateLink: 'shuttle18' },
      { id: 'el18', x: 44, y: 390, w: 122, h: 24, bottomY: 390, topY: 236, required: N, speed: 115, color: 'gold', gateLink: 'el18Unlock' }
    );
    data.crumbles.push(
      { id: 'cr18a', x: 414, y: 236, w: 68, h: 20 },
      { id: 'cr18b', x: 502, y: 236, w: 68, h: 20 },
      { id: 'cr18c', x: 590, y: 236, w: 68, h: 20 }
    );
    data.movers.push(
      { id: 'z18_1', x: 320, y: 490, w: 22, h: 70, kind: 'pulseZap', period: 2.6, onDur: 0.9, phase: 0.0 },
      { id: 'z18_2', x: 492, y: 490, w: 22, h: 70, kind: 'pulseZap', period: 2.6, onDur: 0.9, phase: 1.3 },
      { id: 'orb18a', x: 710, y: 462, w: 26, h: 26, kind: 'patrolZap', x1: 705, y1: 462, x2: 850, y2: 462, speed: 78, phase: 0 },
      { id: 'z18_3', x: 985, y: 320, w: 22, h: 70, kind: 'pulseZap', period: 2.9, onDur: 0.85, phase: 0.4 },
      { id: 'chick18a', x: 556, y: 270, w: 36, h: 30, kind: 'chickenDrone', x1: 556, y1: 268, x2: 556, y2: 364, speed: 90, phase: 0 },
      { id: 'chick18b', x: 430, y: 188, w: 36, h: 30, kind: 'chickenDrone', x1: 425, y1: 188, x2: 635, y2: 188, speed: 108, phase: 0.7 },
      { id: 'z18_4', x: 758, y: 166, w: 22, h: 70, kind: 'pulseZap', period: 2.7, onDur: 0.85, phase: 0.2 }
    );
    data.key = { x: 956, y: N === 3 ? 46 : 78 };
    data.door = { x: 1082, y: 236 };
    data.signs.push(
      { x: 408, y: 460, text: '①→② né tia điện!' },
      { x: 1045, y: 294, text: `Đẩy Két BĂNG (${N}) → Cáp Treo!` },
      { x: 956, y: 176, text: `THÁP ${N} NGƯỜI CHUNG KẾT!` }
    );
  }

  return data;
}
