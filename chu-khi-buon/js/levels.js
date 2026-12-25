'use strict';

/* =========================================================================
   15 HANDCRAFTED LEVELS — CHÚ KHỈ BUỒN XÓM TRỌ
   Each level defines:
   - id, chapter, icon, title, subtitle, sceneId
   - monkeyPos { x, y, scale }, monkeyWish, winPunchline
   - initialFlags()
   - miniMonkeys: 3 sneaky hidden mini-monkeys
   - hotspots: interactive scene objects with generous hitboxes
   - getHint(f, inv): context-aware step-by-step hint + target highlight
   ========================================================================= */

const LEVELS = [
  /* =====================================================================
     MÀN 1: NẢI CHUỐI TRÊN CÂY CAO (Sân Vườn Xóm Trọ)
     Chuỗi giải:
       1. Nhặt Dép Tông Lào trên ghế đá -> ném Gà Kính Râm đang chắn nải chuối
       2. Vén bụi cỏ nhặt Gậy Tre Ngắn; mở thùng carton nhặt Móc Dây Thừng
       3. Ghép Gậy Tre + Móc Dây Thừng -> Gậy Móc Chuối
       4. Dùng Gậy Móc Chuối khều Nải Chuối Vàng trên ngọn cây -> đưa cho Chú Khỉ!
     ===================================================================== */
  {
    id: 1,
    chapter: 1,
    icon: '🍌',
    title: 'Nải Chuối Trên Cây',
    subtitle: 'Sân Vườn Xóm Trọ',
    sceneId: 'yard_banana',
    monkeyPos: { x: 175, y: 405, scale: 1.0 },
    monkeyWish: 'Huhu... nải chuối chín ngon quá mà cao tít, lại bị con Gà Kính Râm canh giữ!',
    winPunchline: 'Nải chuối chín ngọt lịm làm Chú Khỉ ăn lấy ăn để, cười tít cả mắt!',
    initialFlags() {
      return {
        gotDep: false,
        bushOpen: false,
        gotStick: false,
        boxOpen: false,
        gotRope: false,
        chickenGone: false,
        gotBanana: false
      };
    },
    miniMonkeys: [
      { id: 'm1_1', x: 118, y: 92,  r: 22, label: 'Khỉ Con trên mây' },
      { id: 'm1_2', x: 500, y: 295, r: 22, label: 'Khỉ Con hốc cây chuối' },
      { id: 'm1_3', x: 878, y: 392, r: 22, label: 'Khỉ Con sau chậu hoa' }
    ],
    hotspots: [
      {
        id: 'monkey',
        x: 110, y: 310, w: 130, h: 155,
        cursor: 'pointer',
        onClick(ctx) {
          if (ctx.held === 'nai_chuoi') {
            ctx.consume('nai_chuoi');
            ctx.win();
          } else if (ctx.held === 'dep_lao') {
            ctx.sfx('wrong');
            ctx.say('Ơ kìa! Đừng ném dép vào Chú Khỉ tội nghiệp, ném con Gà trên cây kìa!', 'warn');
          } else {
            ctx.sfx('click');
            ctx.say(LEVELS[0].monkeyWish, 'info');
          }
        }
      },
      {
        id: 'bench_dep',
        x: 270, y: 392, w: 130, h: 72,
        visible: f => !f.gotDep,
        onClick(ctx) {
          ctx.f.gotDep = true;
          ctx.take('dep_lao', '🩴 Nhặt được Dép Tông Lào màu vàng cực chất!');
        }
      },
      {
        id: 'bush',
        x: 645, y: 375, w: 135, h: 90,
        onClick(ctx) {
          if (!ctx.f.bushOpen) {
            ctx.f.bushOpen = true;
            ctx.sfx('click');
            ctx.burst(710, 415, 'SOẠT!', '#4ade80');
            ctx.say('🌿 Vén bụi cỏ ra thấy một đoạn Gậy Tre Ngắn nằm bên trong!', 'good');
          } else if (!ctx.f.gotStick) {
            ctx.f.gotStick = true;
            ctx.take('gay_tre', '🎋 Đã nhặt Gậy Tre Ngắn! Hơi ngắn, kiếm dây buộc thêm xem sao.');
          } else {
            ctx.sfx('click');
            ctx.say('Bụi cỏ sạch trơn rồi, chỉ còn vài chú sâu ngủ trưa.', 'info');
          }
        }
      },
      {
        id: 'cardboard_box',
        x: 785, y: 398, w: 92, h: 78,
        onClick(ctx) {
          if (!ctx.f.boxOpen) {
            ctx.f.boxOpen = true;
            ctx.sfx('unlock');
            ctx.burst(830, 430, 'BỤP!', '#fde047');
            ctx.say('📦 Mở thùng carton Bà Tư vứt ra thấy Cuộn Móc Dây Thừng!', 'good');
          } else if (!ctx.f.gotRope) {
            ctx.f.gotRope = true;
            ctx.take('day_thung', '🪢 Nhặt Móc Dây Thừng! Thử ghép với Gậy Tre trong Túi Đồ xem!');
          } else {
            ctx.sfx('click');
            ctx.say('Thùng carton giờ trống rỗng rồi.', 'info');
          }
        }
      },
      {
        id: 'chicken_banana',
        x: 470, y: 112, w: 145, h: 120,
        visible: f => !f.gotBanana,
        onClick(ctx) {
          if (!ctx.f.chickenGone) {
            if (ctx.held === 'dep_lao') {
              ctx.consume('dep_lao');
              ctx.f.chickenGone = true;
              ctx.sfx('slap');
              ctx.burst(545, 165, 'CHÁT!!', '#ffe600');
              ctx.monkeyReact();
              ctx.say('🐔 BỐP! Gà Kính Râm giật mình bay mất dép! Giờ khều nải chuối xuống thôi!', 'good');
            } else {
              ctx.sfx('wrong');
              ctx.say('🐔 Con Gà Kính Râm đang mổ chắn trước nải chuối! Cần vũ khí ném đuổi nó đi!', 'warn');
            }
          } else {
            if (ctx.held === 'gay_moc') {
              ctx.consume('gay_moc');
              ctx.f.gotBanana = true;
              ctx.burst(540, 175, 'RỤNG RỒI!', '#fde047');
              ctx.take('nai_chuoi', '🍌 Khều trúng phóc Nải Chuối Vàng! Mau đưa cho Chú Khỉ!');
            } else if (ctx.held === 'gay_tre') {
              ctx.sfx('wrong');
              ctx.say('🎋 Cây gậy tre hơi ngắn, với không tới! Hãy ghép thêm Móc Dây Thừng trong Túi Đồ!', 'warn');
            } else {
              ctx.sfx('click');
              ctx.say('🍌 Nải chuối ở cao quá, tay không với không tới đâu!', 'info');
            }
          }
        }
      }
    ],
    getHint(f, inv) {
      if (!f.chickenGone) {
        if (!f.gotDep) return { text: 'Nhặt chiếc Dép Tông Lào màu vàng trên ghế đá bên trái cây chuối.', target: { x: 335, y: 425 } };
        return { text: 'Chọn Dép Tông Lào trong Túi Đồ rồi bấm vào con Gà Kính Râm trên cây chuối để đuổi nó đi!', target: { x: 542, y: 170 } };
      }
      if (!f.gotBanana) {
        if (inv.includes('gay_moc')) return { text: 'Chọn Gậy Móc Chuối trong Túi Đồ rồi bấm vào Nải Chuối trên ngọn cây!', target: { x: 542, y: 170 } };
        if (!f.gotStick) return { text: 'Bấm vén bụi cỏ bên phải gốc cây chuối để tìm Gậy Tre Ngắn.', target: { x: 710, y: 418 } };
        if (!f.gotRope) return { text: 'Bấm mở thùng carton gần chậu hoa bên phải để lấy Móc Dây Thừng.', target: { x: 830, y: 435 } };
        return { text: 'Trong Túi Đồ bên dưới, bấm chọn Gậy Tre Ngắn rồi bấm tiếp vào Móc Dây Thừng để ghép thành Gậy Móc Chuối!', target: null };
      }
      return { text: 'Chọn Nải Chuối Vàng trong Túi Đồ rồi đưa cho Chú Khỉ đang khóc bên trái!', target: { x: 175, y: 390 } };
    }
  },

  /* =====================================================================
     MÀN 2: HÒM QUÀ MÃ SỐ BÀ TƯ (Trước Tạp Hóa Bà Tư)
     Manh mối mã 3 số Đỏ - Vàng - Xanh Dương = 4 - 2 - 7:
       - Mái hiên treo 4 lon nước màu ĐỎ -> Đỏ = 4
       - Tưới bình nước vào chậu hoa -> nở ra 2 bông hoa VÀNG -> Vàng = 2
       - Kéo rèm cửa sổ tầng trên -> lộ tấm bảng số 7 màu XANH DƯƠNG -> Xanh = 7
       - Mở rương đồ chơi -> lấy Chong Chóng Cầu Vồng đưa Chú Khỉ!
     ===================================================================== */
  {
    id: 2,
    chapter: 1,
    icon: '🔐',
    title: 'Hòm Quà Mã Số Bà Tư',
    subtitle: 'Tạp Hóa Bà Tư 2000',
    sceneId: 'batu_shop',
    monkeyPos: { x: 145, y: 405, scale: 0.98 },
    monkeyWish: 'Huhu... Chong chóng cầu vồng bị khóa trong rương rồi! Mã 3 màu ở đâu ta?',
    winPunchline: 'Chong chóng quay vù vù bảy sắc cầu vồng, Chú Khỉ cười khoái chí quá trời!',
    initialFlags() {
      return {
        gotCan: false,
        flowerWatered: false,
        curtainOpen: false,
        chestOpen: false,
        gotPinwheel: false
      };
    },
    miniMonkeys: [
      { id: 'm2_1', x: 245, y: 208, r: 22, label: 'Khỉ Con dưới mái hiên' },
      { id: 'm2_2', x: 78,  y: 448, r: 22, label: 'Khỉ Con trong sọt rau' },
      { id: 'm2_3', x: 882, y: 125, r: 22, label: 'Khỉ Con trên cột biển hiệu' }
    ],
    hotspots: [
      {
        id: 'monkey',
        x: 82, y: 315, w: 126, h: 150,
        onClick(ctx) {
          if (ctx.held === 'chong_chong') {
            ctx.consume('chong_chong');
            ctx.win();
          } else {
            ctx.sfx('click');
            ctx.say(LEVELS[1].monkeyWish, 'info');
          }
        }
      },
      {
        id: 'red_cans',
        x: 295, y: 192, w: 185, h: 66,
        onClick(ctx) {
          ctx.sfx('click');
          ctx.say('🔴 Mấy lon nước màu đỏ treo lủng lẳng dưới mái hiên Bà Tư — thử đếm xem!', 'info');
        }
      },
      {
        id: 'window_curtain',
        x: 565, y: 92, w: 148, h: 126,
        onClick(ctx) {
          if (!ctx.f.curtainOpen) {
            ctx.f.curtainOpen = true;
            ctx.sfx('unlock');
            ctx.burst(638, 155, 'XOẸT!', '#38bdf8');
            ctx.monkeyReact();
            ctx.say('🔵 Kéo rèm cửa sổ ra lộ ra một con số màu XANH DƯƠNG!', 'good');
          } else {
            ctx.sfx('click');
            ctx.say('🔵 Cửa sổ tầng trên đang hiện một con số màu XANH DƯƠNG.', 'info');
          }
        }
      },
      {
        id: 'watering_can',
        x: 280, y: 360, w: 86, h: 68,
        visible: f => !f.gotCan,
        onClick(ctx) {
          ctx.f.gotCan = true;
          ctx.take('binh_tuoi', '🚿 Nhặt được Bình Tưới Nước đầy ắp trên bàn Bà Tư!');
        }
      },
      {
        id: 'flower_pot',
        x: 735, y: 335, w: 118, h: 132,
        onClick(ctx) {
          if (!ctx.f.flowerWatered) {
            if (ctx.held === 'binh_tuoi') {
              ctx.consume('binh_tuoi');
              ctx.f.flowerWatered = true;
              ctx.sfx('unlock');
              ctx.burst(794, 372, 'NỞ HOA!', '#fde047');
              ctx.monkeyReact();
              ctx.say('🟡 Tưới nước mát rượi! Chậu hoa nở bung những bông hướng dương VÀNG rực rỡ!', 'good');
            } else {
              ctx.sfx('click');
              ctx.say('🌻 Chậu hoa đang héo rũ... Giá mà có chút nước tưới cho nó.', 'info');
            }
          } else {
            ctx.sfx('click');
            ctx.say('🟡 Những bông hướng dương màu VÀNG đang khoe sắc — nhớ đếm kỹ nhé!', 'info');
          }
        }
      },
      {
        id: 'locked_chest',
        x: 430, y: 358, w: 165, h: 112,
        onClick(ctx) {
          if (!ctx.f.chestOpen) {
            ctx.openPuzzle({
              type: 'digits',
              ribbon: 'RƯƠNG ĐỒ CHƠI BÀ TƯ',
              title: '🔐 Khóa 3 Màu (Đỏ • Vàng • Xanh)',
              desc: 'Quan sát kỹ sân tạp hóa để tìm 3 con số tương ứng Đỏ • Vàng • Xanh Dương!',
              colors: ['#ef4444', '#facc15', '#38bdf8'],
              answer: [4, 2, 7],
              onSolve() {
                ctx.f.chestOpen = true;
                ctx.sfx('unlock');
                ctx.burst(512, 405, 'CẠCH! MỞ RỒI!', '#76ff03');
                ctx.monkeyReact();
                ctx.say('🎉 Rương đồ chơi bật mở! Bấm vào rương để lấy Chong Chóng Cầu Vồng!', 'good');
              }
            });
          } else if (!ctx.f.gotPinwheel) {
            ctx.f.gotPinwheel = true;
            ctx.take('chong_chong', '🪅 Lấy được Chong Chóng Cầu Vồng! Mau đưa cho Chú Khỉ!');
          } else {
            ctx.sfx('click');
            ctx.say('Trong rương hết đồ chơi rồi.', 'info');
          }
        }
      }
    ],
    getHint(f) {
      if (!f.curtainOpen) return { text: 'Phía trên tầng hai có thứ gì đó đang bị che khuất sau cửa sổ.', target: null };
      if (!f.flowerWatered) {
        if (!f.gotCan) return { text: 'Chậu hoa bên phải đang khô héo — thử tìm đồ tưới quanh quán Bà Tư.', target: null };
        return { text: 'Dùng đồ vừa nhặt chăm sóc chậu hoa đang héo xem điều gì xảy ra!', target: null };
      }
      if (!f.chestOpen) return { text: 'Đếm số đồ vật tương ứng với 3 màu Đỏ • Vàng • Xanh trong sân để mở rương!', target: null };
      if (!f.gotPinwheel) return { text: 'Rương đã bật mở, kiểm tra xem bên trong có món quà nào cho Chú Khỉ!', target: null };
      return { text: 'Mang món đồ chơi cầu vồng đưa cho Chú Khỉ đang buồn!', target: null };
    }
  },

  /* =====================================================================
     MÀN 3: CUỘC GIẢI CỨU BÓNG BAY (Bờ Tường Rào Xóm Trọ)
     Chuỗi giải:
       1. Lật xô úp ngược nhặt Bóng Bay Xẹp
       2. Mở hộp cơm trên bậc thềm lấy Khúc Xúc Xích -> đưa Cậu Vàng -> lộ Chìa Khóa Đồng
       3. Dùng Chìa Khóa Đồng mở khóa xích cái Bơm Xe Đạp
       4. Gắn Bóng Bay Xẹp vào Bơm -> bấm bơm 4 nhịp phồng căng -> đưa Chú Khỉ!
     ===================================================================== */
  {
    id: 3,
    chapter: 1,
    icon: '🎈',
    title: 'Giải Cứu Bóng Bay',
    subtitle: 'Hàng Rào & Cậu Vàng',
    sceneId: 'fence_balloon',
    monkeyPos: { x: 148, y: 405, scale: 0.98 },
    monkeyWish: 'Huhu... quả bóng bay mặt cười của tớ xẹp lép rồi, bơm lại giúp tớ đi!',
    winPunchline: 'Quả bóng bay căng tròn kéo Chú Khỉ bay lửng lơ cười khanh khách!',
    initialFlags() {
      return {
        bucketFlipped: false,
        gotBalloon: false,
        lunchOpen: false,
        gotSausage: false,
        dogFed: false,
        gotKey: false,
        pumpUnlocked: false,
        balloonMounted: false,
        pumpCount: 0,
        gotFullBalloon: false
      };
    },
    miniMonkeys: [
      { id: 'm3_1', x: 465, y: 88,  r: 22, label: 'Khỉ Con trên dây điện' },
      { id: 'm3_2', x: 642, y: 266, r: 22, label: 'Khỉ Con sau hàng rào' },
      { id: 'm3_3', x: 874, y: 230, r: 22, label: 'Khỉ Con trong hộp thư' }
    ],
    hotspots: [
      {
        id: 'monkey',
        x: 85, y: 312, w: 126, h: 152,
        onClick(ctx) {
          if (ctx.held === 'bong_cang') {
            ctx.consume('bong_cang');
            ctx.win();
          } else if (ctx.held === 'bong_xep') {
            ctx.sfx('wrong');
            ctx.say('🎈 Bóng bay đang xẹp lép thế này sao bay được! Bơm căng lên đã nhé!', 'warn');
          } else {
            ctx.sfx('click');
            ctx.say(LEVELS[2].monkeyWish, 'info');
          }
        }
      },
      {
        id: 'bucket',
        x: 265, y: 402, w: 96, h: 74,
        onClick(ctx) {
          if (!ctx.f.bucketFlipped) {
            ctx.f.bucketFlipped = true;
            ctx.sfx('click');
            ctx.burst(312, 428, 'LẬT!', '#38bdf8');
            ctx.say('🪣 Lật cái xô nhựa lên thấy quả Bóng Bay Xẹp nằm bên dưới!', 'good');
          } else if (!ctx.f.gotBalloon) {
            ctx.f.gotBalloon = true;
            ctx.take('bong_xep', '🎈 Đã nhặt Bóng Bay Xẹp! Giờ tìm cách mở khóa cái bơm xe đạp nhé!');
          } else {
            ctx.sfx('click');
            ctx.say('Cái xô trống không rồi.', 'info');
          }
        }
      },
      {
        id: 'lunchbox',
        x: 525, y: 342, w: 98, h: 66,
        onClick(ctx) {
          if (!ctx.f.lunchOpen) {
            ctx.f.lunchOpen = true;
            ctx.sfx('unlock');
            ctx.say('🍱 Mở hộp cơm trưa thơm phức thấy Khúc Xúc Xích nóng hổi!', 'good');
          } else if (!ctx.f.gotSausage) {
            ctx.f.gotSausage = true;
            ctx.take('xuc_xich', '🌭 Nhặt được Khúc Xúc Xích! Chắc Cậu Vàng thèm món này lắm!');
          } else {
            ctx.sfx('click');
            ctx.say('Hộp cơm sạch bóng rồi.', 'info');
          }
        }
      },
      {
        id: 'cau_vang',
        x: 685, y: 350, w: 162, h: 122,
        onClick(ctx) {
          if (!ctx.f.dogFed) {
            if (ctx.held === 'xuc_xich') {
              ctx.consume('xuc_xich');
              ctx.f.dogFed = true;
              ctx.sfx('unlock');
              ctx.burst(765, 395, 'GÂU GÂU!', '#fde047');
              ctx.monkeyReact();
              ctx.say('🐕 Cậu Vàng mừng rỡ ngoạm xúc xích chạy ra góc ăn, để lộ Chìa Khóa Đồng!', 'good');
            } else {
              ctx.sfx('wrong');
              ctx.say('🐕 Cậu Vàng đang nằm lì giữ ổ rơm, bụng kêu ọt ọt thèm xúc xích!', 'warn');
            }
          } else if (!ctx.f.gotKey) {
            ctx.f.gotKey = true;
            ctx.take('chia_dong', '🔑 Nhặt được Chìa Khóa Đồng dưới ổ rơm Cậu Vàng!');
          } else {
            ctx.sfx('click');
            ctx.say('🐕 Cậu Vàng đang gặm xúc xích ngon lành bên góc sân.', 'info');
          }
        }
      },
      {
        id: 'bike_pump',
        x: 392, y: 315, w: 108, h: 155,
        onClick(ctx) {
          if (!ctx.f.pumpUnlocked) {
            if (ctx.held === 'chia_dong') {
              ctx.consume('chia_dong');
              ctx.f.pumpUnlocked = true;
              ctx.sfx('unlock');
              ctx.burst(446, 390, 'MỞ XÍCH!', '#76ff03');
              ctx.monkeyReact();
              ctx.say('🔓 Đã mở xích Bơm Xe Đạp! Giờ gắn Bóng Bay Xẹp vào đầu bơm nào!', 'good');
            } else {
              ctx.sfx('wrong');
              ctx.say('🔒 Cái bơm xe đạp đang bị xích khóa chặt! Cần Chìa Khóa Đồng để mở!', 'warn');
            }
          } else if (!ctx.f.balloonMounted) {
            if (ctx.held === 'bong_xep') {
              ctx.consume('bong_xep');
              ctx.f.balloonMounted = true;
              ctx.sfx('click');
              ctx.say('🎈 Đã gắn bóng lên vòi bơm! Bấm liên tục 4 cái vào bơm để thổi căng bóng!', 'good');
            } else {
              ctx.sfx('click');
              ctx.say('🚲 Bơm đã sẵn sàng! Hãy gắn Bóng Bay Xẹp vào vòi bơm!', 'info');
            }
          } else if (!ctx.f.gotFullBalloon) {
            ctx.f.pumpCount++;
            ctx.sfx('pump');
            if (ctx.f.pumpCount < 4) {
              ctx.burst(446, 330, 'PHÌ! ' + ctx.f.pumpCount + '/4', '#38bdf8');
              ctx.say('💨 PHÌ! Bóng đang phồng to lên rồi (' + ctx.f.pumpCount + '/4 nhát bơm)!', 'good');
            } else {
              ctx.f.gotFullBalloon = true;
              ctx.burst(446, 310, 'CĂNG ĐÉT!!', '#fde047');
              ctx.take('bong_cang', '🎈 Bóng bay mặt cười đã căng tròn! Đưa ngay cho Chú Khỉ!');
            }
          } else {
            ctx.sfx('click');
            ctx.say('🚲 Bơm xe đạp đã hoàn thành xuất sắc nhiệm vụ!', 'info');
          }
        }
      }
    ],
    getHint(f) {
      if (!f.gotBalloon && !f.balloonMounted && !f.gotFullBalloon) {
        return { text: 'Có vật gì đó đang bị úp ngược trên bãi cỏ gần Chú Khỉ...', target: null };
      }
      if (!f.pumpUnlocked) {
        if (!f.dogFed) {
          if (!f.gotSausage) return { text: 'Cậu Vàng đang đói bụng! Tìm xem quanh sân có đồ ăn nào không.', target: null };
          return { text: 'Thử chia sẻ đồ ăn thơm phức cho người bạn bốn chân bên phải!', target: null };
        }
        if (!f.gotKey) return { text: 'Kiểm tra lại chỗ ổ rơm nơi Cậu Vàng vừa nằm xem có gì lấp lánh!', target: null };
        return { text: 'Chiếc chìa khóa đồng hẳn dùng để mở ổ khóa xích nào đó trong sân.', target: null };
      }
      if (!f.balloonMounted) return { text: 'Bơm đã mở khóa rồi — gắn quả bóng xẹp vào thử xem!', target: null };
      if (!f.gotFullBalloon) return { text: 'Thử thao tác nhiều nhịp vào cái bơm để thổi căng bóng bay!', target: null };
      return { text: 'Đưa quả bóng bay căng tròn cho Chú Khỉ nhé!', target: null };
    }
  },

  /* =====================================================================
     MÀN 4: HEO ĐẤT TRỐN TÌM (Phòng Khách Nhà Ống 2000)
     Chuỗi giải: Tìm 3 đồng xu nhét vào Heo Đất Béo Ú!
       - Xu #1: Lật tờ lịch treo tường -> rơi Xu #1
       - Xu #2: Bật/xoay kênh TV CRT 3 lần -> Kênh 3 hiện mã thứ tự 3 nút màu (Xanh - Đỏ - Vàng) -> bấm mở hộc tủ lấy Xu #2
       - Xu #3: Nhặt miếng Phô Mai trên bàn -> đặt trước hang chuột -> chuột nhả Xu #3
       - Bỏ cả 3 Xu vào lưng Heo Đất -> Heo Đất nổ mưa kẹo & vé công viên -> THẮNG!
     ===================================================================== */
  {
    id: 4,
    chapter: 1,
    icon: '🐷',
    title: 'Heo Đất Trốn Tìm',
    subtitle: 'Phòng Khách Nhà Ống',
    sceneId: 'living_room',
    monkeyPos: { x: 145, y: 405, scale: 0.98 },
    monkeyWish: 'Huhu... Heo Đất cần đủ 3 Đồng Xu Vàng mới đổi được vé công viên cho tớ!',
    winPunchline: 'Heo Đất béo ú rung lắc phun ra Vé Công Viên & mưa kẹo, Chú Khỉ mừng phát khóc!',
    initialFlags() {
      return {
        calFlipped: false,
        gotXu1: false,
        tvChannel: 0, // 0 off, 1 gà news, 2 siêu nhân, 3 clue: Xanh-Đỏ-Vàng
        drawerOpen: false,
        gotXu2: false,
        gotCheese: false,
        mouseLured: false,
        gotXu3: false,
        pigCoins: 0
      };
    },
    miniMonkeys: [
      { id: 'm4_1', x: 452, y: 175, r: 22, label: 'Khỉ Con sau ăng-ten TV' },
      { id: 'm4_2', x: 752, y: 112, r: 22, label: 'Khỉ Con sau rèm cửa sổ' },
      { id: 'm4_3', x: 268, y: 468, r: 22, label: 'Khỉ Con dưới gầm bàn' }
    ],
    hotspots: [
      {
        id: 'monkey',
        x: 82, y: 312, w: 126, h: 152,
        onClick(ctx) {
          ctx.sfx('click');
          ctx.say('🐵 Chú Khỉ chỉ vào chú Heo Đất hồng: "Bỏ đủ 3 Đồng Xu Vàng vào lưng Heo Đất nha!"', 'info');
        }
      },
      {
        id: 'calendar',
        x: 245, y: 110, w: 96, h: 112,
        onClick(ctx) {
          if (!ctx.f.calFlipped) {
            ctx.f.calFlipped = true;
            ctx.sfx('click');
            ctx.burst(293, 165, 'XOẸT!', '#fde047');
            ctx.say('📅 Xé tờ lịch treo tường năm 2000... Ôi có Đồng Xu Vàng #1 giấu phía sau!', 'good');
          } else if (!ctx.f.gotXu1) {
            ctx.f.gotXu1 = true;
            ctx.take('xu_1', '🪙 Nhặt được Đồng Xu #1! Bỏ vào lưng chú Heo Đất đi!');
          } else {
            ctx.sfx('click');
            ctx.say('📅 Tờ lịch ghi: "Hôm nay là ngày Chú Khỉ sẽ cười tít mắt!"', 'info');
          }
        }
      },
      {
        id: 'crt_tv',
        x: 392, y: 205, w: 156, h: 126,
        onClick(ctx) {
          ctx.f.tvChannel = (ctx.f.tvChannel + 1) % 4;
          if (ctx.f.tvChannel === 0) ctx.f.tvChannel = 1;
          ctx.sfx('dial');
          if (ctx.f.tvChannel === 1) {
            ctx.say('📺 Kênh 1: Bản tin Gà Xóm Trọ đeo kính râm! Bấm TV để đổi kênh tiếp!', 'info');
          } else if (ctx.f.tvChannel === 2) {
            ctx.say('📺 Kênh 2: Siêu Nhân Dép Tông Lào đang cứu thế giới! Bấm đổi kênh tiếp!', 'info');
          } else {
            ctx.burst(470, 260, 'MANH MỐI!', '#38bdf8');
            ctx.monkeyReact();
            ctx.say('📺 Kênh 3 trên màn hình TV đang hiện dãy chấm màu bí mật!', 'good');
          }
        }
      },
      {
        id: 'tv_drawer',
        x: 382, y: 342, w: 176, h: 118,
        onClick(ctx) {
          if (!ctx.f.drawerOpen) {
            ctx.openPuzzle({
              type: 'sequence',
              ribbon: 'HỘC TỦ GỖ DƯỚI TV',
              title: '🎨 Khóa 3 Nút Màu Bí Mật',
              desc: 'Nhấn đúng thứ tự 3 nút màu hiển thị trên Kênh 3 chiếc TV CRT cổ điển!',
              buttons: [
                { id: 'blue',   label: 'XANH', color: '#2563eb' },
                { id: 'red',    label: 'ĐỎ',   color: '#dc2626' },
                { id: 'yellow', label: 'VÀNG', color: '#eab308' }
              ],
              answer: ['blue', 'red', 'yellow'],
              onSolve() {
                ctx.f.drawerOpen = true;
                ctx.sfx('unlock');
                ctx.burst(470, 395, 'MỞ TỦ!', '#76ff03');
                ctx.monkeyReact();
                ctx.say('🗄️ Hộc tủ bật mở! Bên trong có Đồng Xu Vàng #2 lấp lánh!', 'good');
              }
            });
          } else if (!ctx.f.gotXu2) {
            ctx.f.gotXu2 = true;
            ctx.take('xu_2', '🪙 Nhặt được Đồng Xu #2 từ hộc tủ gỗ!');
          } else {
            ctx.sfx('click');
            ctx.say('Hộc tủ trống rỗng rồi.', 'info');
          }
        }
      },
      {
        id: 'cheese_plate',
        x: 245, y: 345, w: 94, h: 58,
        visible: f => !f.gotCheese,
        onClick(ctx) {
          ctx.f.gotCheese = true;
          ctx.take('pho_mai', '🧀 Nhặt được Miếng Phô Mai thơm lừng trên bàn trà!');
        }
      },
      {
        id: 'mouse_hole',
        x: 785, y: 365, w: 115, h: 98,
        onClick(ctx) {
          if (!ctx.f.mouseLured) {
            if (ctx.held === 'pho_mai') {
              ctx.consume('pho_mai');
              ctx.f.mouseLured = true;
              ctx.sfx('unlock');
              ctx.burst(842, 405, 'CHÍT CHÍT!', '#fde047');
              ctx.monkeyReact();
              ctx.say('🐭 Chú chuột nhắt lao ra ôm phô mai chạy mất, đánh rơi Đồng Xu #3!', 'good');
            } else {
              ctx.sfx('wrong');
              ctx.say('🐭 Chú chuột trong hang ôm chặt đồng xu, nhất quyết không chịu nhả nếu không có Phô Mai!', 'warn');
            }
          } else if (!ctx.f.gotXu3) {
            ctx.f.gotXu3 = true;
            ctx.take('xu_3', '🪙 Nhặt được Đồng Xu #3 ngay trước cửa hang chuột!');
          } else {
            ctx.sfx('click');
            ctx.say('🐭 Chuột đang gặm phô mai trong hang kêu rộp rộp.', 'info');
          }
        }
      },
      {
        id: 'piggy_bank',
        x: 615, y: 345, w: 138, h: 115,
        onClick(ctx) {
          if (ctx.held === 'xu_1' || ctx.held === 'xu_2' || ctx.held === 'xu_3') {
            ctx.consume(ctx.held);
            ctx.f.pigCoins++;
            ctx.sfx('pickup');
            ctx.burst(684, 385, 'KENG! ' + ctx.f.pigCoins + '/3', '#fde047');
            ctx.monkeyReact();
            if (ctx.f.pigCoins >= 3) {
              ctx.win();
            } else {
              ctx.say('🐷 Keng! Heo Đất đã nuốt ' + ctx.f.pigCoins + '/3 đồng xu! Tìm tiếp nhé!', 'good');
            }
          } else {
            ctx.sfx('click');
            ctx.say('🐷 Heo Đất đang có ' + ctx.f.pigCoins + '/3 Đồng Xu Vàng. Nhét đủ 3 xu vào khe lưng nó nhé!', 'info');
          }
        }
      }
    ],
    getHint(f, inv) {
      if (inv.includes('xu_1') || inv.includes('xu_2') || inv.includes('xu_3')) {
        return { text: 'Bạn đang có đồng xu trong túi — thử bỏ vào chú Heo Đất xem!', target: null };
      }
      if (!f.gotXu1) return { text: 'Trên tường phòng khách có thứ gì đó treo lệch, thử kiểm tra phía sau nó.', target: null };
      if (!f.gotXu2) {
        if (f.tvChannel !== 3 && !f.drawerOpen) return { text: 'Chiếc TV cổ điển có nhiều kênh lắm — thử chuyển kênh xem có gợi ý màu sắc nào không!', target: null };
        if (!f.drawerOpen) return { text: 'Nhìn kỹ thứ tự 3 chấm màu trên màn hình TV để mở hộc tủ gỗ bên dưới!', target: null };
        return { text: 'Kiểm tra bên trong hộc tủ gỗ vừa bật mở!', target: null };
      }
      if (!f.gotXu3) {
        if (!f.mouseLured) {
          if (!f.gotCheese) return { text: 'Trong góc phòng có hang chuột nhỏ — tìm xem trên bàn có món chuột thích không.', target: null };
          return { text: 'Thử đặt món ăn khoái khẩu gần hang chuột để nhử nó chạy ra!', target: null };
        }
        return { text: 'Chú chuột vừa đánh rơi thứ gì đó lấp lánh trước cửa hang!', target: null };
      }
      return { text: 'Bỏ nốt đồng xu cuối vào chú Heo Đất!', target: null };
    }
  },

  /* =====================================================================
     MÀN 5: ĐÈN ÔNG SAO ĐÊM TRUNG THU (Sân Thượng Ngắm Trăng)
     Chuỗi giải:
       1. Xem dây cờ Trung Thu treo trên trời: 🌙 - ⭐ - 🏮 -> mở hộp bánh Trung Thu lấy Cây Nến Đỏ
       2. Vén chậu cây cảnh bên trái nhặt Hộp Diêm Khô -> ghép Nến Đỏ + Hộp Diêm = Nến Đang Cháy
       3. Xem tờ giấy dán cạnh trăng / bảng đèn: công tắc 1-2-3-4 gạt LÊN - XUỐNG - LÊN - LÊN -> bật sáng dàn đèn lồng!
       4. Đặt Nến Đang Cháy vào Đèn Ông Sao Khổng Lồ -> Đèn rực sáng, pháo hoa nở đầy trời!
     ===================================================================== */
  {
    id: 5,
    chapter: 1,
    icon: '🏮',
    title: 'Đèn Ông Sao Trung Thu',
    subtitle: 'Sân Thượng Trăng Rằm',
    sceneId: 'mid_autumn_roof',
    monkeyPos: { x: 148, y: 405, scale: 0.98 },
    monkeyWish: 'Huhu... Đèn Ông Sao tắt ngóm rồi, dây đèn lồng cũng tối thui sao rước đèn đây!',
    winPunchline: 'Đèn Ông Sao tỏa sáng lung linh dưới trăng rằm, Chú Khỉ múa lân cười vang cả xóm!',
    initialFlags() {
      return {
        moonboxOpen: false,
        gotCandle: false,
        plantSearched: false,
        gotMatches: false,
        lightsOn: false,
        starLit: false
      };
    },
    miniMonkeys: [
      { id: 'm5_1', x: 138, y: 95,  r: 22, label: 'Khỉ Con trên mặt trăng' },
      { id: 'm5_2', x: 672, y: 365, r: 22, label: 'Khỉ Con sau ấm trà' },
      { id: 'm5_3', x: 874, y: 298, r: 22, label: 'Khỉ Con sau lan can' }
    ],
    hotspots: [
      {
        id: 'monkey',
        x: 85, y: 312, w: 126, h: 152,
        onClick(ctx) {
          ctx.sfx('click');
          ctx.say(LEVELS[4].monkeyWish, 'info');
        }
      },
      {
        id: 'banner_clue',
        x: 300, y: 42, w: 360, h: 72,
        onClick(ctx) {
          ctx.sfx('click');
          ctx.say('🎏 Dây cờ Trung Thu treo phía trên mang 3 biểu tượng theo thứ tự rất rõ ràng!', 'info');
        }
      },
      {
        id: 'potted_plant',
        x: 255, y: 342, w: 100, h: 125,
        onClick(ctx) {
          if (!ctx.f.plantSearched) {
            ctx.f.plantSearched = true;
            ctx.sfx('click');
            ctx.burst(305, 390, 'SOẠT!', '#4ade80');
            ctx.say('🪴 Bới lá chậu cây cảnh phát hiện Hộp Diêm Khô ai để quên!', 'good');
          } else if (!ctx.f.gotMatches) {
            ctx.f.gotMatches = true;
            ctx.take('hop_diem', '🔥 Nhặt được Hộp Diêm Khô! Dùng để châm lửa cho Cây Nến Đỏ nhé!');
          } else {
            ctx.sfx('click');
            ctx.say('Chậu cây cảnh gió thổi mát rượi.', 'info');
          }
        }
      },
      {
        id: 'mooncake_box',
        x: 540, y: 358, w: 122, h: 86,
        onClick(ctx) {
          if (!ctx.f.moonboxOpen) {
            ctx.openPuzzle({
              type: 'symbols',
              ribbon: 'HỘP BÁNH TRUNG THU BÍ MẬT',
              title: '🥮 Khóa 3 Biểu Tượng Rằm Tháng 8',
              desc: 'Nhìn dây cờ treo phía trên bầu trời để xoay đúng 3 biểu tượng từ trái sang phải!',
              options: ['🌙', '⭐', '🏮', '🐇'],
              answer: [0, 1, 2],
              onSolve() {
                ctx.f.moonboxOpen = true;
                ctx.sfx('unlock');
                ctx.burst(600, 395, 'MỞ HỘP!', '#fde047');
                ctx.monkeyReact();
                ctx.say('🥮 Mở nắp hộp bánh Trung Thu thấy ngay Cây Nến Đỏ bên trong!', 'good');
              }
            });
          } else if (!ctx.f.gotCandle) {
            ctx.f.gotCandle = true;
            ctx.take('nen_do', '🕯️ Lấy được Cây Nến Đỏ! Hãy ghép với Hộp Diêm Khô trong Túi Đồ!');
          } else {
            ctx.sfx('click');
            ctx.say('Hộp bánh giờ chỉ còn mùi thơm bánh nướng thập cẩm.', 'info');
          }
        }
      },
      {
        id: 'switch_box',
        x: 745, y: 230, w: 108, h: 120,
        onClick(ctx) {
          if (!ctx.f.lightsOn) {
            ctx.openPuzzle({
              type: 'switches',
              ribbon: 'BẢNG CÔNG TẮC DÂY ĐÈN LỒNG',
              title: '💡 Bật Dàn Đèn Sân Thượng',
              desc: 'Quan sát tờ sơ đồ treo gần bảng công tắc để gạt đúng trạng thái từng công tắc!',
              answer: [true, false, true, true],
              onSolve() {
                ctx.f.lightsOn = true;
                ctx.sfx('unlock');
                ctx.burst(798, 285, 'SÁNG RỰC!', '#76ff03');
                ctx.monkeyReact();
                if (ctx.f.starLit) {
                  ctx.win();
                } else {
                  ctx.say('✨ Dàn đèn lồng sân thượng bật sáng lung linh! Còn thắp nến cho Đèn Ông Sao nữa thôi!', 'good');
                }
              }
            });
          } else {
            ctx.sfx('click');
            ctx.say('✨ Dàn đèn lồng đang sáng rực rỡ đẹp mê ly!', 'info');
          }
        }
      },
      {
        id: 'star_lantern',
        x: 382, y: 225, w: 150, h: 185,
        onClick(ctx) {
          if (!ctx.f.starLit) {
            if (ctx.held === 'nen_chay') {
              ctx.consume('nen_chay');
              ctx.f.starLit = true;
              ctx.sfx('unlock');
              ctx.burst(456, 300, 'RỰC SÁNG!!', '#fde047');
              ctx.monkeyReact();
              if (ctx.f.lightsOn) {
                ctx.win();
              } else {
                ctx.say('⭐ Đèn Ông Sao sáng rực rồi! Nhớ bật nốt Bảng Công Tắc dây đèn lồng bên phải nhé!', 'good');
              }
            } else if (ctx.held === 'nen_do') {
              ctx.sfx('wrong');
              ctx.say('🕯️ Nến chưa có lửa! Ghép Cây Nến Đỏ với Hộp Diêm Khô trong Túi Đồ trước đã!', 'warn');
            } else {
              ctx.sfx('click');
              ctx.say('⭐ Đèn Ông Sao khổng lồ bên trong tối om, cần một Cây Nến Đang Cháy!', 'info');
            }
          } else {
            ctx.sfx('click');
            ctx.say('⭐ Đèn Ông Sao đã tỏa sáng lung linh!', 'info');
          }
        }
      }
    ],
    getHint(f, inv) {
      if (!f.lightsOn) {
        return { text: 'Kiểm tra bảng công tắc và tờ sơ đồ mũi tên gắn trên tường bên phải để bật sáng sân thượng!', target: null };
      }
      if (!f.starLit) {
        if (inv.includes('nen_chay')) return { text: 'Đèn Ông Sao đang chờ nguồn sáng ấm áp ở giữa sân!', target: null };
        if (!f.gotMatches) return { text: 'Thử lục lọi quanh chậu cây cảnh trên sân thượng xem có đồ tạo lửa không.', target: null };
        if (!f.gotCandle) {
          if (!f.moonboxOpen) return { text: 'Hộp bánh có khóa 3 biểu tượng — ngước nhìn lên dây cờ Trung Thu phía trên!', target: null };
          return { text: 'Kiểm tra bên trong hộp bánh vừa mở xem có gì bên trong!', target: null };
        }
        return { text: 'Thử kết hợp hai món đồ liên quan trong Túi Đồ để tạo ra ngọn lửa!', target: null };
      }
      return { text: 'Thắp sáng chiếc Đèn Ông Sao ngay thôi!', target: null };
    }
  },

  /* =====================================================================
     MÀN 6: CÁNH CỔNG ĐỀN CỔ RỪNG CHUỐI (Chương 2)
     Chuỗi giải: Lắp 3 Viên Ngọc (Đỏ, Lục, Lam) vào Tượng Khỉ Đá!
       1. Nhặt Mảnh Đá Sắc dưới đất -> cắt dây leo bên trái -> lấy Ngọc Lửa Đỏ & lộ bia đá khắc mã (☀️ - 🍌 - 🍃 - 🐵)
       2. Lắc cây dừa góc phải rơi Quả Dừa -> ném lên chuông đá trên cao -> rơi Ngọc Lục Bảo
       3. Nhập mã bia đá (☀️ - 🍌 - 🍃 - 🐵) vào trụ đá bên phải -> mở lấy Ngọc Lam Biển
       4. Lắp cả 3 viên ngọc vào Tượng Khỉ Đá -> cửa đền mở ra Vương Miện Chuối -> đưa Chú Khỉ!
     ===================================================================== */
  {
    id: 6,
    chapter: 2,
    icon: '🗿',
    title: 'Đền Cổ Rừng Chuối',
    subtitle: 'Thánh Địa Tượng Khỉ Đá',
    sceneId: 'jungle_temple',
    monkeyPos: { x: 142, y: 412, scale: 0.96 },
    monkeyWish: 'Huhu... Vương Miện Chuối Vàng bị khóa sau Cánh Cổng Đền Cổ mất rồi!',
    winPunchline: 'Vương Miện Chuối Vàng sáng chói trên đầu, Chú Khỉ trở thành Vua Khỉ cười vang rừng!',
    initialFlags() {
      return {
        gotKnife: false,
        vinesCut: false,
        gotRedGem: false,
        gotCoconut: false,
        bellHit: false,
        gotGreenGem: false,
        pillarOpen: false,
        gotBlueGem: false,
        gemsPlaced: 0,
        placedRed: false,
        placedGreen: false,
        placedBlue: false,
        doorOpen: false,
        gotCrown: false
      };
    },
    miniMonkeys: [
      { id: 'm6_1', x: 255, y: 78,  r: 22, label: 'Khỉ Con đu dây leo' },
      { id: 'm6_2', x: 590, y: 162, r: 22, label: 'Khỉ Con đỉnh tượng đá' },
      { id: 'm6_3', x: 64,  y: 448, r: 22, label: 'Khỉ Con sau tảng đá rêu' }
    ],
    hotspots: [
      {
        id: 'monkey',
        x: 82, y: 320, w: 122, h: 150,
        onClick(ctx) {
          if (ctx.held === 'vuong_mien') {
            ctx.consume('vuong_mien');
            ctx.win();
          } else {
            ctx.sfx('click');
            ctx.say(LEVELS[5].monkeyWish, 'info');
          }
        }
      },
      {
        id: 'sharp_stone',
        x: 240, y: 425, w: 78, h: 52,
        visible: f => !f.gotKnife,
        onClick(ctx) {
          ctx.f.gotKnife = true;
          ctx.take('dao_da', '🪨 Nhặt được Mảnh Đá Sắc bén như dao! Cắt thử đám dây leo bên trái xem!');
        }
      },
      {
        id: 'vines_tablet',
        x: 218, y: 200, w: 132, h: 165,
        onClick(ctx) {
          if (!ctx.f.vinesCut) {
            if (ctx.held === 'dao_da') {
              ctx.consume('dao_da');
              ctx.f.vinesCut = true;
              ctx.sfx('slap');
              ctx.burst(284, 282, 'XOẸT!', '#4ade80');
              ctx.monkeyReact();
              ctx.say('🌿 Cắt phăng dây leo! Lộ ra Ngọc Lửa Đỏ và bia đá khắc mã: ☀️ - 🍌 - 🍃 - 🐵!', 'good');
            } else {
              ctx.sfx('wrong');
              ctx.say('🌿 Dây leo quấn chặt bia đá, cần vật sắc bén để cắt!', 'warn');
            }
          } else if (!ctx.f.gotRedGem) {
            ctx.f.gotRedGem = true;
            ctx.take('ngoc_do', '♦️ Nhặt được Ngọc Lửa Đỏ! Nhớ mã bia đá: ☀️ - 🍌 - 🍃 - 🐵 nhé!');
          } else {
            ctx.sfx('click');
            ctx.say('📜 Bia đá cổ khắc 4 ký hiệu theo thứ tự từ trên xuống dưới, trái sang phải!', 'info');
          }
        }
      },
      {
        id: 'coconut_pile',
        x: 805, y: 382, w: 108, h: 86,
        visible: f => !f.gotCoconut,
        onClick(ctx) {
          ctx.f.gotCoconut = true;
          ctx.take('qua_dua', '🥥 Nhặt được Quả Dừa Nặng trịch dưới gốc cây!');
        }
      },
      {
        id: 'stone_bell',
        x: 735, y: 72, w: 120, h: 110,
        onClick(ctx) {
          if (!ctx.f.bellHit) {
            if (ctx.held === 'qua_dua') {
              ctx.consume('qua_dua');
              ctx.f.bellHit = true;
              ctx.sfx('unlock');
              ctx.burst(795, 128, 'BOONG!!', '#fde047');
              ctx.monkeyReact();
              ctx.say('🔔 BOONG! Quả dừa đập trúng chuông đá làm rớt viên Ngọc Lục Bảo xuống ngay bên dưới!', 'good');
            } else {
              ctx.sfx('click');
              ctx.say('🔔 Chiếc chuông đá trên cao có viên ngọc xanh lá kẹt bên trong! Kiếm vật gì ném lên xem!', 'info');
            }
          } else if (!ctx.f.gotGreenGem) {
            ctx.f.gotGreenGem = true;
            ctx.take('ngoc_luc', '💚 Nhặt được Ngọc Lục Bảo vừa rớt từ chuông đá!');
          } else {
            ctx.sfx('click');
            ctx.say('🔔 Chuông đá vẫn còn rung nhẹ.', 'info');
          }
        }
      },
      {
        id: 'rune_pillar',
        x: 682, y: 245, w: 122, h: 185,
        onClick(ctx) {
          if (!ctx.f.pillarOpen) {
            ctx.openPuzzle({
              type: 'symbols',
              ribbon: 'TRỤ ĐÁ MẬT MÃ RỪNG CHUỐI',
              title: '🗿 Khóa 4 Cổ Ngữ Đền Chuối',
              desc: 'Xoay 4 bánh xe đá đúng theo thứ tự cổ ngữ khắc trên bia đá cổ trong đền!',
              options: ['☀️', '🍌', '🍃', '🐵'],
              answer: [0, 1, 2, 3],
              onSolve() {
                ctx.f.pillarOpen = true;
                ctx.sfx('unlock');
                ctx.burst(742, 330, 'RẦM! MỞ RỒI!', '#38bdf8');
                ctx.monkeyReact();
                ctx.say('💎 Trụ đá cổ mở hốc bí mật lộ ra viên Ngọc Lam Biển!', 'good');
              }
            });
          } else if (!ctx.f.gotBlueGem) {
            ctx.f.gotBlueGem = true;
            ctx.take('ngoc_lam', '💎 Nhặt được Ngọc Lam Biển từ trụ đá cổ!');
          } else {
            ctx.sfx('click');
            ctx.say('Trụ đá cổ đã mở hết kho báu rồi.', 'info');
          }
        }
      },
      {
        id: 'temple_door',
        x: 392, y: 155, w: 236, h: 295,
        onClick(ctx) {
          if (!ctx.f.doorOpen) {
            if (ctx.held === 'ngoc_do' || ctx.held === 'ngoc_luc' || ctx.held === 'ngoc_lam') {
              if (ctx.held === 'ngoc_do') ctx.f.placedRed = true;
              if (ctx.held === 'ngoc_luc') ctx.f.placedGreen = true;
              if (ctx.held === 'ngoc_lam') ctx.f.placedBlue = true;
              ctx.consume(ctx.held);
              ctx.f.gemsPlaced++;
              ctx.sfx('pickup');
              ctx.burst(510, 260, 'NGỌC ' + ctx.f.gemsPlaced + '/3!', '#fde047');
              ctx.monkeyReact();
              if (ctx.f.gemsPlaced >= 3) {
                ctx.f.doorOpen = true;
                ctx.sfx('unlock');
                ctx.burst(510, 315, 'CỬA ĐỀN MỞ!!', '#76ff03');
                ctx.say('🏛️ RẦM RẦM! Cánh cổng Đền Chuối trượt mở, lộ ra Vương Miện Chuối Vàng rực rỡ!', 'good');
              } else {
                ctx.say('✨ Đã lắp ' + ctx.f.gemsPlaced + '/3 viên ngọc vào Tượng Khỉ Đá! Tìm tiếp nhé!', 'good');
              }
            } else {
              ctx.sfx('click');
              ctx.say('🗿 Tượng Khỉ Đá có 3 hốc lắp Ngọc (Đỏ - Xanh Lá - Xanh Dương). Đã lắp ' + ctx.f.gemsPlaced + '/3!', 'info');
            }
          } else if (!ctx.f.gotCrown) {
            ctx.f.gotCrown = true;
            ctx.take('vuong_mien', '👑 Lấy được Vương Miện Chuối Vàng! Đưa ngay cho Chú Khỉ đội lên đầu!');
          } else {
            ctx.sfx('click');
            ctx.say('🏛️ Đền Cổ đã trao báu vật cho chủ nhân xứng đáng!', 'info');
          }
        }
      }
    ],
    getHint(f, inv) {
      if (inv.includes('vuong_mien')) return { text: 'Mang báu vật vừa lấy được trao cho Chú Khỉ!', target: null };
      if (f.doorOpen) return { text: 'Cánh cổng đền đã mở toang, kiểm tra báu vật bên trong!', target: null };
      if (inv.includes('ngoc_do') || inv.includes('ngoc_luc') || inv.includes('ngoc_lam')) {
        return { text: 'Tượng Khỉ Đá ở giữa có các hốc trống khớp với viên ngọc bạn đang giữ!', target: null };
      }
      if (!f.placedRed) {
        if (!f.vinesCut) {
          if (!f.gotKnife) return { text: 'Tìm một vật sắc nhọn dưới đất để phát quang đám dây leo rậm.', target: null };
          return { text: 'Dùng vật sắc trong túi cắt bỏ đám dây leo đang che phủ bia đá!', target: null };
        }
        return { text: 'Trên bia đá vừa dọn sạch có một viên ngọc phát sáng!', target: null };
      }
      if (!f.placedGreen) {
        if (!f.bellHit) {
          if (!f.gotCoconut) return { text: 'Chiếc chuông đá trên cao quá — tìm vật gì nặng dưới đất để ném rung nó!', target: null };
          return { text: 'Thử ném quả dừa lên chiếc chuông đá treo trên cao!', target: null };
        }
        return { text: 'Chiếc chuông đá vừa làm rơi ra một viên ngọc quý!', target: null };
      }
      if (!f.placedBlue) {
        if (!f.pillarOpen) return { text: 'Trụ đá bên phải có khóa 4 biểu tượng — đối chiếu với bia đá cổ bên trái!', target: null };
        return { text: 'Kiểm tra hốc trụ đá vừa mở để lấy viên ngọc cuối cùng!', target: null };
      }
      return { text: 'Lắp đủ 3 viên ngọc lên Tượng Khỉ Đá!', target: null };
    }
  },

  /* =====================================================================
     MÀN 7: TIỆM TRÀ SỮA MẤT CÔNG THỨC (Quầy Pha Chế Xóm Trọ)
     Chuỗi giải:
       1. Mở tủ lạnh mini bên trái lấy Bình Sữa Tươi & Kem Cheese Béo
       2. Nhìn 4 chiếc cốc màu trên kệ trên (Hồng - Vàng - Xanh - Tím) -> mở khóa ngăn kéo lấy Hũ Trân Châu Đen
       3. Bấm vòi bình Trà Đen rót vào ly trên quầy -> lần lượt cho Sữa Tươi, Trân Châu, Kem Cheese vào ly
       4. Bấm nút Máy Lắc (SHAKER) -> tạo Trà Sữa Full Topping đưa Chú Khỉ!
     ===================================================================== */
  {
    id: 7,
    chapter: 2,
    icon: '🧋',
    title: 'Tiệm Trà Sữa Bí Mật',
    subtitle: 'Quầy Pha Chế Full Topping',
    sceneId: 'boba_shop',
    monkeyPos: { x: 132, y: 405, scale: 0.96 },
    monkeyWish: 'Huhu... thèm một ly Trà Sữa Trân Châu Kem Cheese Full Topping quá trời ơi!',
    winPunchline: 'Chú Khỉ hút rột rột ly Trà Sữa béo ngậy, phê chữ ê kéo dài cười tít mắt!',
    initialFlags() {
      return {
        fridgeOpen: false,
        gotMilk: false,
        gotCheeseCream: false,
        drawerOpen: false,
        gotBoba: false,
        cupHasTea: false,
        cupHasMilk: false,
        cupHasBoba: false,
        cupHasCream: false,
        shaken: false,
        gotDrink: false
      };
    },
    miniMonkeys: [
      { id: 'm7_1', x: 785, y: 120, r: 22, label: 'Khỉ Con trên kệ topping' },
      { id: 'm7_2', x: 868, y: 280, r: 22, label: 'Khỉ Con sau máy ép nắp' },
      { id: 'm7_3', x: 300, y: 92,  r: 22, label: 'Khỉ Con trên bảng menu' }
    ],
    hotspots: [
      {
        id: 'monkey',
        x: 72, y: 312, w: 122, h: 152,
        onClick(ctx) {
          if (ctx.held === 'tra_sua_full') {
            ctx.consume('tra_sua_full');
            ctx.win();
          } else {
            ctx.sfx('click');
            ctx.say(LEVELS[6].monkeyWish, 'info');
          }
        }
      },
      {
        id: 'shelf_cups',
        x: 458, y: 95, w: 256, h: 86,
        onClick(ctx) {
          ctx.sfx('click');
          ctx.say('🥤 Kệ trên xếp 4 chiếc cốc đủ màu rất ngay ngắn — nhớ thứ tự màu từ trái sang phải nhé!', 'info');
        }
      },
      {
        id: 'mini_fridge',
        x: 235, y: 245, w: 126, h: 205,
        onClick(ctx) {
          if (!ctx.f.fridgeOpen) {
            ctx.f.fridgeOpen = true;
            ctx.sfx('unlock');
            ctx.burst(298, 345, 'MÁT LẠNH!', '#38bdf8');
            ctx.say('🧊 Mở tủ lạnh mini thấy Bình Sữa Tươi và Hộp Kem Cheese bên trong!', 'good');
          } else if (!ctx.f.gotMilk) {
            ctx.f.gotMilk = true;
            ctx.take('sua_tuoi', '🥛 Lấy được Bình Sữa Tươi mát lạnh! Bấm tiếp tủ lạnh lấy Kem Cheese nhé!');
          } else if (!ctx.f.gotCheeseCream) {
            ctx.f.gotCheeseCream = true;
            ctx.take('kem_cheese', '🧁 Lấy được Hộp Kem Cheese Béo ngậy!');
          } else {
            ctx.sfx('click');
            ctx.say('🧊 Tủ lạnh hết đồ pha chế rồi.', 'info');
          }
        }
      },
      {
        id: 'boba_drawer',
        x: 412, y: 368, w: 185, h: 98,
        onClick(ctx) {
          if (!ctx.f.drawerOpen) {
            ctx.openPuzzle({
              type: 'sequence',
              ribbon: 'NGĂN KÉO TRÂN CHÂU ĐƯỜNG ĐEN',
              title: '🔒 Khóa 4 Màu Theo Kệ Cốc',
              desc: 'Nhấn 4 nút màu theo đúng thứ tự 4 chiếc cốc xếp trên kệ trên từ trái sang phải!',
              buttons: [
                { id: 'pink',   label: 'HỒNG', color: '#ec4899' },
                { id: 'yellow', label: 'VÀNG', color: '#eab308' },
                { id: 'cyan',   label: 'XANH', color: '#0ea5e9' },
                { id: 'purple', label: 'TÍM',  color: '#9333ea' }
              ],
              answer: ['pink', 'yellow', 'cyan', 'purple'],
              onSolve() {
                ctx.f.drawerOpen = true;
                ctx.sfx('unlock');
                ctx.burst(504, 412, 'MỞ RỒI!', '#76ff03');
                ctx.monkeyReact();
                ctx.say('⚫ Ngăn kéo bật mở lộ ra Hũ Trân Châu Đen dẻo quánh!', 'good');
              }
            });
          } else if (!ctx.f.gotBoba) {
            ctx.f.gotBoba = true;
            ctx.take('tran_chau', '⚫ Đã lấy Hũ Trân Châu Đen!');
          } else {
            ctx.sfx('click');
            ctx.say('Ngăn kéo trống trơn rồi.', 'info');
          }
        }
      },
      {
        id: 'tea_dispenser',
        x: 392, y: 215, w: 115, h: 132,
        onClick(ctx) {
          if (!ctx.f.cupHasTea) {
            ctx.f.cupHasTea = true;
            ctx.sfx('pump');
            ctx.burst(555, 290, 'RÓT TRÀ!', '#d97706');
            ctx.monkeyReact();
            ctx.say('🍵 Đã rót cốt Trà Đen đậm đà vào ly thủy tinh! Giờ thêm Sữa, Trân Châu và Kem Cheese!', 'good');
          } else {
            ctx.sfx('click');
            ctx.say('🍵 Ly đã có đủ cốt Trà Đen rồi!', 'info');
          }
        }
      },
      {
        id: 'boba_cup',
        x: 525, y: 235, w: 112, h: 118,
        onClick(ctx) {
          if (ctx.f.shaken && !ctx.f.gotDrink) {
            ctx.f.gotDrink = true;
            ctx.take('tra_sua_full', '🧋 Ly Trà Sữa Full Topping lấp lánh đã xong! Đưa ngay cho Chú Khỉ!');
            return;
          }
          if (ctx.f.gotDrink) {
            ctx.sfx('click');
            ctx.say('🧋 Đưa ly Trà Sữa trong Túi Đồ cho Chú Khỉ nhé!', 'info');
            return;
          }
          if (ctx.held === 'sua_tuoi') {
            if (!ctx.f.cupHasTea) {
              ctx.sfx('wrong');
              ctx.say('🍵 Hãy bấm vòi Bình Trà Đen bên trái để rót cốt trà vào ly trước đã!', 'warn');
              return;
            }
            ctx.consume('sua_tuoi');
            ctx.f.cupHasMilk = true;
            ctx.sfx('pickup');
            ctx.burst(580, 285, '+SỮA TƯƠI!', '#fef9c3');
            ctx.say('🥛 Đã hòa Sữa Tươi béo mịn vào ly trà!', 'good');
          } else if (ctx.held === 'tran_chau') {
            ctx.consume('tran_chau');
            ctx.f.cupHasBoba = true;
            ctx.sfx('pickup');
            ctx.burst(580, 285, '+TRÂN CHÂU!', '#a855f7');
            ctx.say('⚫ Đã xúc đầy ụ Trân Châu Đường Đen vào ly!', 'good');
          } else if (ctx.held === 'kem_cheese') {
            ctx.consume('kem_cheese');
            ctx.f.cupHasCream = true;
            ctx.sfx('pickup');
            ctx.burst(580, 285, '+KEM CHEESE!', '#fde047');
            ctx.say('🧁 Đã phủ lớp Kem Cheese béo ngậy lên trên!', 'good');
          } else {
            const missing = [];
            if (!ctx.f.cupHasTea) missing.push('Trà Đen');
            if (!ctx.f.cupHasMilk) missing.push('Sữa Tươi');
            if (!ctx.f.cupHasBoba) missing.push('Trân Châu');
            if (!ctx.f.cupHasCream) missing.push('Kem Cheese');
            ctx.sfx('click');
            if (missing.length > 0) {
              ctx.say('🥤 Ly trà sữa còn thiếu: ' + missing.join(', ') + '!', 'info');
            } else {
              ctx.say('⚡ Đủ 4 nguyên liệu rồi! Bấm nút Máy Lắc SHAKER màu xanh bên phải để hoàn tất!', 'good');
            }
          }
        }
      },
      {
        id: 'shaker_machine',
        x: 662, y: 215, w: 130, h: 145,
        onClick(ctx) {
          if (ctx.f.shaken) {
            ctx.sfx('click');
            ctx.say('🧋 Ly trà sữa đã lắc xong tuyệt hảo!', 'info');
            return;
          }
          if (ctx.f.cupHasTea && ctx.f.cupHasMilk && ctx.f.cupHasBoba && ctx.f.cupHasCream) {
            ctx.f.shaken = true;
            ctx.sfx('combine');
            ctx.burst(725, 275, 'RÈÈÈ BING!!', '#76ff03');
            ctx.monkeyReact();
            ctx.say('🎉 Đỉnh cao! Máy lắc xong ly Trà Sữa Full Topping! Bấm vào ly để nhặt đưa Chú Khỉ!', 'good');
          } else {
            ctx.sfx('wrong');
            ctx.say('🥤 Cho đủ cả 4 thứ (Trà Đen, Sữa Tươi, Trân Châu, Kem Cheese) vào ly trước rồi mới bấm Máy Lắc!', 'warn');
          }
        }
      }
    ],
    getHint(f, inv) {
      if (inv.includes('tra_sua_full')) return { text: 'Mang ly trà sữa hoàn chỉnh đưa cho Chú Khỉ thưởng thức!', target: null };
      if (f.shaken) return { text: 'Ly trà sữa đã lắc đều thơm nức — nhặt lên thôi!', target: null };
      if (!f.cupHasTea) return { text: 'Xem công thức pha chế trên bảng và rót lớp nền đầu tiên vào ly!', target: null };
      if (!f.cupHasMilk) {
        if (inv.includes('sua_tuoi')) return { text: 'Đổ nguyên liệu thứ 2 trong túi vào ly thủy tinh!', target: null };
        return { text: 'Nguyên liệu lạnh thường được bảo quản trong tủ mát của quầy pha chế.', target: null };
      }
      if (!f.cupHasCream) {
        if (inv.includes('kem_cheese')) return { text: 'Phủ lớp kem béo trong túi lên ly trà sữa!', target: null };
        return { text: 'Kiểm tra lại tủ lạnh mini xem còn sót món topping nào không!', target: null };
      }
      if (!f.cupHasBoba) {
        if (inv.includes('tran_chau')) return { text: 'Cho trân châu đen vào ly trà sữa!', target: null };
        if (!f.drawerOpen) return { text: 'Ngăn kéo khóa 4 màu có liên quan đến dãy cốc xếp ngay ngắn trên kệ cao!', target: null };
        return { text: 'Lấy nguyên liệu bên trong ngăn kéo vừa mở khóa!', target: null };
      }
      return { text: 'Đủ nguyên liệu rồi — dùng máy lắc trên quầy để hoàn thiện ly trà sữa!', target: null };
    }
  },

  /* =====================================================================
     MÀN 8: Ổ ĐIỆN TÊ TÁI & THANH NIÊN TÓC DỰNG (Hẻm Cột Điện Xóm Trọ)
     Cameo Vũ Trụ Xóm Trọ: Thanh Niên Tóc Dựng bị giật X-Ray + Cục Shit + Dép Tông Lào!
     Chuỗi giải:
       1. Nhặt Dép Tông Lào bên bậc cửa -> đập bay Cục Shit Nhăn Nhở đang ngồi trên Túi Đồ Nghề -> lấy Tua-Vít Vàng
       2. Xem biển số nhà & cột điện (số 1 - 1 - 5 trên cột) -> mở hộp đồng hồ điện lấy Kìm Cách Điện
       3. Dùng Tua-Vít mở nắp Hộp Cầu Dao trên cột -> dùng Kìm cắt đúng thứ tự dây ghi trên biển báo (XANH → VÀNG → ĐỎ)
       4. Điện tắt! Thanh Niên Tóc Dựng tóc xù bốc khói tặng Xe Đua Điều Khiển -> Chú Khỉ cười nghiêng ngả!
     ===================================================================== */
  {
    id: 8,
    chapter: 2,
    icon: '⚡',
    title: 'Cứu Thanh Niên Cột Điện',
    subtitle: 'Hẻm Cao Thế Giật Lộ Xương',
    sceneId: 'electric_alley',
    monkeyPos: { x: 122, y: 415, scale: 0.94 },
    monkeyWish: 'Huhu... Anh Tóc Dựng bị cột điện giật lộ xương rồi, xe đua đồ chơi anh ôm không lấy được!',
    winPunchline: 'Cắt điện thành công! Anh Tóc Dựng đầu xù bốc khói tặng ngay Xe Đua Điều Khiển cho Chú Khỉ!',
    initialFlags() {
      return {
        gotDep: false,
        poopSlapped: false,
        gotScrewdriver: false,
        meterOpen: false,
        gotPliers: false,
        panelScrewedOff: false,
        powerCut: false
      };
    },
    miniMonkeys: [
      { id: 'm8_1', x: 842, y: 92,  r: 22, label: 'Khỉ Con trên đèn đường' },
      { id: 'm8_2', x: 64,  y: 462, r: 22, label: 'Khỉ Con trong ống cống' },
      { id: 'm8_3', x: 545, y: 128, r: 22, label: 'Khỉ Con sau biển cao thế' }
    ],
    hotspots: [
      {
        id: 'monkey',
        x: 65, y: 325, w: 118, h: 145,
        onClick(ctx) {
          ctx.sfx('click');
          ctx.say(LEVELS[7].monkeyWish, 'info');
        }
      },
      {
        id: 'dep_alley',
        x: 215, y: 422, w: 88, h: 52,
        visible: f => !f.gotDep,
        onClick(ctx) {
          ctx.f.gotDep = true;
          ctx.take('dep_lao', '🩴 Nhặt được Dép Tông Lào Vàng! Đủ sức trị Cục Shit nhăn nhở rồi!');
        }
      },
      {
        id: 'poop_toolbox',
        x: 720, y: 375, w: 135, h: 98,
        onClick(ctx) {
          if (!ctx.f.poopSlapped) {
            if (ctx.held === 'dep_lao') {
              ctx.consume('dep_lao');
              ctx.f.poopSlapped = true;
              ctx.sfx('slap');
              ctx.burst(788, 405, 'CHÁT!! OẶC!', '#a3e635');
              ctx.monkeyReact();
              ctx.say('💩 Dép Tông Lào vả bay Cục Shit bốc mùi! Lộ ra Túi Đồ Nghề có Tua-Vít Vàng!', 'good');
            } else {
              ctx.sfx('wrong');
              ctx.say('💩 Cục Shit cười nham nhở đang ngồi chễm chệ lên Túi Đồ Nghề! Tìm Dép Tông Lào đập nó!', 'warn');
            }
          } else if (!ctx.f.gotScrewdriver) {
            ctx.f.gotScrewdriver = true;
            ctx.take('tua_vit', '🪛 Lấy được Tua-Vít Vàng trong túi đồ nghề! Thử tháo nắp Hộp Cầu Dao trên cột điện!');
          } else {
            ctx.sfx('click');
            ctx.say('🧰 Túi đồ nghề sạch bong rồi.', 'info');
          }
        }
      },
      {
        id: 'sign_clue',
        x: 210, y: 158, w: 146, h: 118,
        onClick(ctx) {
          ctx.sfx('click');
          ctx.say('⚠️ Biển báo an toàn điện có ghi cả mã tủ công tơ lẫn thứ tự màu dây cần cắt — nhớ đọc kỹ nhé!', 'info');
        }
      },
      {
        id: 'meter_box',
        x: 222, y: 292, w: 115, h: 105,
        onClick(ctx) {
          if (!ctx.f.meterOpen) {
            ctx.openPuzzle({
              type: 'digits',
              ribbon: 'TỦ CÔNG TƠ ĐIỆN XÓM TRỌ',
              title: '🔢 Mã Khóa 3 Số Trên Biển Báo',
              desc: 'Xem mã số tủ công tơ in to đùng trên biển báo màu vàng ngay phía trên tủ!',
              colors: ['#facc15', '#facc15', '#facc15'],
              answer: [1, 1, 5],
              onSolve() {
                ctx.f.meterOpen = true;
                ctx.sfx('unlock');
                ctx.burst(280, 345, 'MỞ TỦ!', '#76ff03');
                ctx.monkeyReact();
                ctx.say('✂️ Mở tủ công tơ thấy ngay chiếc Kìm Cách Điện!', 'good');
              }
            });
          } else if (!ctx.f.gotPliers) {
            ctx.f.gotPliers = true;
            ctx.take('kim_dien', '✂️ Nhặt được Kìm Cách Điện xịn sò!');
          } else {
            ctx.sfx('click');
            ctx.say('Tủ công tơ đã lấy hết đồ.', 'info');
          }
        }
      },
      {
        id: 'breaker_box',
        x: 432, y: 255, w: 118, h: 122,
        onClick(ctx) {
          if (!ctx.f.panelScrewedOff) {
            if (ctx.held === 'tua_vit') {
              ctx.consume('tua_vit');
              ctx.f.panelScrewedOff = true;
              ctx.sfx('unlock');
              ctx.burst(490, 315, 'THÁO ỐC!', '#38bdf8');
              ctx.monkeyReact();
              ctx.say('🪛 Đã tháo nắp Hộp Cầu Dao lộ 3 sợi dây điện! Cần Kìm Cách Điện để cắt!', 'good');
            } else {
              ctx.sfx('wrong');
              ctx.say('🔩 Nắp Hộp Cầu Dao bắt chặt bằng ốc vít! Hãy tìm Tua-Vít Vàng để tháo nắp!', 'warn');
            }
          } else if (!ctx.f.powerCut) {
            if (ctx.held === 'kim_dien') {
              ctx.openPuzzle({
                type: 'wires',
                ribbon: 'HỘP CẦU DAO CAO THẾ',
                title: '⚡ Cắt Đúng Thứ Tự 3 Dây Điện!',
                desc: 'Cắt đúng thứ tự 3 sợi dây điện an toàn theo biển cảnh báo gắn trên tường!',
                wires: [
                  { id: 'red',    label: 'Dây ĐỎ (Cao thế)',      color: '#dc2626' },
                  { id: 'blue',   label: 'Dây XANH DƯƠNG (Mát)',  color: '#2563eb' },
                  { id: 'yellow', label: 'Dây VÀNG (Trung tính)', color: '#ca8a04' }
                ],
                answer: ['blue', 'yellow', 'red'],
                onSolve() {
                  ctx.consume('kim_dien');
                  ctx.f.powerCut = true;
                  ctx.sfx('unlock');
                  ctx.burst(590, 330, 'CẮT ĐIỆN RỒI!!', '#76ff03');
                  ctx.win();
                }
              });
            } else {
              ctx.sfx('zap');
              ctx.burst(490, 310, 'TÉTTT!!', '#38e8ff');
              ctx.say('⚡ Úi giật tê tay! Không được chạm tay trần, hãy dùng Kìm Cách Điện!', 'warn');
            }
          }
        }
      },
      {
        id: 'flappy_boy_npc',
        x: 565, y: 245, w: 122, h: 195,
        onClick(ctx) {
          ctx.sfx('zap');
          ctx.burst(626, 300, 'TÊ TÁI!!', '#38e8ff');
          ctx.say('⚡ Thanh Niên Tóc Dựng: "Á á á giật lộ xương rồi Khỉ ơi! Cắt hộp cầu dao bên cạnh cứu anh!"', 'warn');
        }
      }
    ],
    getHint(f, inv) {
      if (!f.panelScrewedOff) {
        if (inv.includes('tua_vit')) return { text: 'Dùng tua-vít tháo nắp hộp cầu dao đang khóa vít trên cột điện!', target: null };
        if (!f.poopSlapped) {
          if (!f.gotDep) return { text: 'Túi đồ nghề đang bị chặn — tìm món "vũ khí xóm trọ" quen thuộc gần mặt đất!', target: null };
          return { text: 'Dùng món đồ vừa nhặt dọn dẹp vật cản đang chắn trước túi đồ nghề!', target: null };
        }
        return { text: 'Kiểm tra túi đồ nghề vừa được thông thoáng bên phải!', target: null };
      }
      if (!f.gotPliers && !inv.includes('kim_dien')) {
        if (!f.meterOpen) return { text: 'Tủ công tơ điện cần mã 3 chữ số — quan sát kỹ biển báo màu vàng gần đó!', target: null };
        return { text: 'Lấy dụng cụ cách điện bên trong tủ công tơ vừa mở!', target: null };
      }
      return { text: 'Dùng kìm cách điện mở hộp cầu dao và cắt dây theo đúng thứ tự trên biển cảnh báo!', target: null };
    }
  },

  /* =====================================================================
     MÀN 9: CON TÀU CƯỚP BIỂN BÃI CÁT (Bãi Biển Hoàng Hôn)
     Chuỗi giải:
       1. Nhặt Chai Có Nút Bần trôi trên cát & Xẻng Đào Cát gần lâu đài cát
       2. Xem 3 mũi tên hướng gió/cờ trên tàu (Đông ➡, Bắc ⬆, Tây ⬅) -> mở Thùng Gỗ trên boong lấy Bánh Quy Bơ
       3. Đưa Bánh Quy cho Con Vẹt Cướp Biển -> nhả Đồ Khui Nút Bần
       4. Ghép Chai Có Nút Bần + Đồ Khui -> Bản Đồ Dấu X (hiện dấu X dưới cây dừa & mã rương ⚓-💀-👑)
       5. Dùng Xẻng đào dấu X 3 nhát -> lộ Rương Kho Báu -> nhập mã ⚓-💀-👑 -> Hộp Nhạc Vàng -> THẮNG!
     ===================================================================== */
  {
    id: 9,
    chapter: 2,
    icon: '🏴‍☠️',
    title: 'Kho Báu Cướp Biển',
    subtitle: 'Bãi Biển Hoàng Hôn',
    sceneId: 'pirate_beach',
    monkeyPos: { x: 118, y: 418, scale: 0.94 },
    monkeyWish: 'Huhu... Nghe đồn có Hộp Nhạc Chuối Vàng chôn dưới bãi cát này mà tớ tìm mãi không ra!',
    winPunchline: 'Rương kho báu bật ra Hộp Nhạc Chuối Vàng du dương, Chú Khỉ nhảy điệu hải tặc cực sung!',
    initialFlags() {
      return {
        gotBottle: false,
        gotShovel: false,
        barrelOpen: false,
        gotBiscuit: false,
        parrotFed: false,
        gotCorkscrew: false,
        mapRevealed: false,
        digCount: 0,
        chestUnearthed: false,
        chestOpen: false
      };
    },
    miniMonkeys: [
      { id: 'm9_1', x: 325, y: 98,  r: 22, label: 'Khỉ Con trên cột buồm' },
      { id: 'm9_2', x: 252, y: 454, r: 22, label: 'Khỉ Con trong lâu đài cát' },
      { id: 'm9_3', x: 422, y: 294, r: 22, label: 'Khỉ Con lỗ đại bác' }
    ],
    hotspots: [
      {
        id: 'monkey',
        x: 62, y: 328, w: 116, h: 145,
        onClick(ctx) {
          ctx.sfx('click');
          ctx.say(LEVELS[8].monkeyWish, 'info');
        }
      },
      {
        id: 'bottle_sand',
        x: 190, y: 432, w: 68, h: 52,
        visible: f => !f.gotBottle,
        onClick(ctx) {
          ctx.f.gotBottle = true;
          ctx.take('chai_nut', '🍾 Nhặt được Chai Thủy Tinh có cuộn giấy bên trong, nhưng nút bần kẹt cứng!');
        }
      },
      {
        id: 'shovel_sand',
        x: 520, y: 382, w: 74, h: 92,
        visible: f => !f.gotShovel,
        onClick(ctx) {
          ctx.f.gotShovel = true;
          ctx.take('xeng_go', '⛏️ Nhặt được Xẻng Đào Cát! Phải biết chính xác dấu X nằm đâu mới đào được!');
        }
      },
      {
        id: 'sail_clue',
        x: 265, y: 120, w: 165, h: 112,
        onClick(ctx) {
          ctx.sfx('click');
          ctx.say('🏴‍☠️ Cánh buồm rách có vẽ 3 mũi tên chỉ hướng la bàn cướp biển!', 'info');
        }
      },
      {
        id: 'ship_barrel',
        x: 245, y: 278, w: 116, h: 102,
        onClick(ctx) {
          if (!ctx.f.barrelOpen) {
            ctx.openPuzzle({
              type: 'symbols',
              ribbon: 'THÙNG LƯƠNG THỰC CƯỚP BIỂN',
              title: '🧭 Khóa 3 Mũi Tên La Bàn',
              desc: 'Nhìn 3 mũi tên hướng gió vẽ trên cánh buồm tàu để xoay đúng thứ tự!',
              options: ['⬆', '➡', '⬇', '⬅'],
              answer: [1, 0, 3],
              onSolve() {
                ctx.f.barrelOpen = true;
                ctx.sfx('unlock');
                ctx.burst(302, 328, 'MỞ THÙNG!', '#fde047');
                ctx.monkeyReact();
                ctx.say('🍪 Mở nắp thùng gỗ thấy Bánh Quy Bơ thơm phức!', 'good');
              }
            });
          } else if (!ctx.f.gotBiscuit) {
            ctx.f.gotBiscuit = true;
            ctx.take('banh_quy', '🍪 Nhặt được Bánh Quy Bơ! Đưa ngay cho Con Vẹt đang gào đói!');
          } else {
            ctx.sfx('click');
            ctx.say('Thùng gỗ trống không rồi.', 'info');
          }
        }
      },
      {
        id: 'pirate_parrot',
        x: 472, y: 192, w: 115, h: 118,
        onClick(ctx) {
          if (!ctx.f.parrotFed) {
            if (ctx.held === 'banh_quy') {
              ctx.consume('banh_quy');
              ctx.f.parrotFed = true;
              ctx.sfx('unlock');
              ctx.burst(530, 240, 'QUẠC NGON!', '#4ade80');
              ctx.monkeyReact();
              ctx.say('🦜 Con Vẹt ăn bánh quy ngon lành rồi thả Đồ Khui Nút Bần xuống!', 'good');
            } else {
              ctx.sfx('wrong');
              ctx.say('🦜 Vẹt Cướp Biển: "QUẠC! Đưa ta Bánh Quy Bơ rồi ta mới nhả Đồ Khui Nút Bần!"', 'warn');
            }
          } else if (!ctx.f.gotCorkscrew) {
            ctx.f.gotCorkscrew = true;
            ctx.take('do_khui', '🗜️ Nhặt được Đồ Khui Nút Bần! Ghép với Chai Thủy Tinh trong Túi Đồ ngay!');
          } else {
            ctx.sfx('click');
            ctx.say('🦜 Vẹt Cướp Biển đang no căng diều hát líu lo.', 'info');
          }
        }
      },
      {
        id: 'dig_spot',
        x: 705, y: 365, w: 170, h: 115,
        onClick(ctx) {
          // Check if player combined map
          const hasMap = ctx.has('ban_do') || ctx.f.mapRevealed;
          if (!hasMap) {
            ctx.sfx('click');
            ctx.say('🏝️ Bãi cát dưới 2 cây dừa trông hơi khả nghi... Cần mở Bản Đồ Kho Báu để xác định dấu X!', 'info');
            return;
          }
          ctx.f.mapRevealed = true;
          if (!ctx.f.chestUnearthed) {
            if (ctx.held === 'xeng_go') {
              ctx.f.digCount++;
              ctx.sfx('slap');
              if (ctx.f.digCount < 3) {
                ctx.burst(790, 415, 'XÚC CÁT ' + ctx.f.digCount + '/3!', '#fde047');
                ctx.say('⛏️ Xúc cát tung tóe! Cố lên, chạm tiếng gỗ rồi (' + ctx.f.digCount + '/3)!', 'good');
              } else {
                ctx.consume('xeng_go');
                ctx.f.chestUnearthed = true;
                ctx.sfx('unlock');
                ctx.burst(790, 405, 'KHO BÁU!!', '#76ff03');
                ctx.monkeyReact();
                ctx.say('💰 Đã đào được Rương Kho Báu! Dùng mật mã trên Bản Đồ Kho Báu để mở rương!', 'good');
              }
            } else {
              ctx.sfx('wrong');
              ctx.say('⛏️ Dấu X hiện rõ đây rồi! Hãy chọn Xẻng Đào Cát để đào lên!', 'warn');
            }
          } else if (!ctx.f.chestOpen) {
            ctx.openPuzzle({
              type: 'symbols',
              ribbon: 'RƯƠNG KHO BÁU ĐẢO DỪA',
              title: '🏴‍☠️ Khóa 3 Biểu Tượng Cướp Biển',
              desc: 'Xoay đúng 3 biểu tượng mật mã cướp biển theo manh mối trên Bản Đồ Kho Báu!',
              options: ['⚓', '💀', '👑', '🦜'],
              answer: [0, 1, 2],
              onSolve() {
                ctx.f.chestOpen = true;
                ctx.sfx('unlock');
                ctx.burst(790, 395, 'TRÚNG ĐẬM!!', '#fde047');
                ctx.win();
              }
            });
          }
        }
      }
    ],
    getHint(f, inv) {
      if (f.chestUnearthed) return { text: 'Rương kho báu đã hiện lên — mở khóa bằng 3 biểu tượng ghi trên Bản Đồ!', target: null };
      if (inv.includes('ban_do') || f.mapRevealed) {
        if (!f.gotShovel) return { text: 'Dấu X đã lộ diện — tìm dụng cụ đào cát cắm đâu đó trên bãi biển!', target: null };
        return { text: 'Dùng xẻng đào thật kỹ tại vị trí dấu X dưới gốc cây dừa!', target: null };
      }
      if (!f.gotBottle) return { text: 'Trên bãi cát có một chiếc chai thủy tinh trôi dạt...', target: null };
      if (!f.gotCorkscrew) {
        if (!f.parrotFed) {
          if (!f.gotBiscuit) {
            if (!f.barrelOpen) return { text: 'Thùng gỗ trên tàu có khóa mũi tên — ngước nhìn lên cánh buồm rách!', target: null };
            return { text: 'Lấy món ăn bên trong thùng gỗ vừa mở!', target: null };
          }
          return { text: 'Con vẹt trên thành tàu trông rất thích đồ ăn giòn thơm trong túi bạn!', target: null };
        }
        return { text: 'Nhặt món đồ con vẹt vừa thả rơi xuống!', target: null };
      }
      return { text: 'Thử kết hợp chiếc chai và đồ khui trong Túi Đồ để xem bên trong có gì!', target: null };
    }
  },

  /* =====================================================================
     MÀN 10: PHÒNG THÍ NGHIỆM PHÙ THỦY CHUỐI (Tháp Phép Thuật)
     Chuỗi giải: Điều chế Lọ Thuốc Cười từ 3 nguyên liệu + khuấy bằng Đũa Phép!
       1. Rung Chuông Đồng trên bàn -> Cú trên xà nhà rớt Lông Cú Vàng
       2. Kéo Rèm Cửa Sổ tối phòng lại -> Nấm Phát Sáng dưới gầm bàn phát quang lộ diện để nhặt!
       3. Nhìn 4 lọ thuốc trên kệ (Tím - Xanh - Vàng - Đỏ) -> mở Rương Phù Thủy lấy Pha Lê Trăng
       4. Nhặt Đũa Phép trên bàn -> thả đủ 3 nguyên liệu vào Vạc Phép -> dùng Đũa Phép khuấy -> Thuốc Cười -> đưa Chú Khỉ!
     ===================================================================== */
  {
    id: 10,
    chapter: 2,
    icon: '🧙',
    title: 'Vạc Thuốc Phù Thủy',
    subtitle: 'Tháp Phép Thuật Lung Linh',
    sceneId: 'wizard_lab',
    monkeyPos: { x: 132, y: 410, scale: 0.96 },
    monkeyWish: 'Huhu... Chỉ có Lọ Thuốc Cười của bác Phù Thủy Chuối mới chữa hết cơn buồn này thôi!',
    winPunchline: 'Uống một ngụm Thuốc Cười cầu vồng, Chú Khỉ cười lăn lộn bắn ra cả chùm sao phép thuật!',
    initialFlags() {
      return {
        owlWoke: false,
        gotFeather: false,
        roomDark: false,
        gotMushroom: false,
        chestOpen: false,
        gotCrystal: false,
        gotWand: false,
        cauldronFeather: false,
        cauldronMushroom: false,
        cauldronCrystal: false,
        potionBrewed: false,
        gotPotion: false
      };
    },
    miniMonkeys: [
      { id: 'm10_1', x: 318, y: 120, r: 22, label: 'Khỉ Con đội mũ phù thủy' },
      { id: 'm10_2', x: 745, y: 266, r: 22, label: 'Khỉ Con trong quả cầu tím' },
      { id: 'm10_3', x: 878, y: 382, r: 22, label: 'Khỉ Con trên chổi bay' }
    ],
    hotspots: [
      {
        id: 'monkey',
        x: 72, y: 318, w: 122, h: 150,
        onClick(ctx) {
          if (ctx.held === 'thuoc_cuoi') {
            ctx.consume('thuoc_cuoi');
            ctx.win();
          } else {
            ctx.sfx('click');
            ctx.say(LEVELS[9].monkeyWish, 'info');
          }
        }
      },
      {
        id: 'potion_shelf',
        x: 245, y: 148, w: 185, h: 98,
        onClick(ctx) {
          ctx.sfx('click');
          ctx.say('🧪 4 lọ thuốc phát sáng trên kệ gỗ xếp theo một thứ tự sắc màu rất đặc biệt!', 'info');
        }
      },
      {
        id: 'curtain_dark',
        x: 560, y: 82, w: 136, h: 138,
        onClick(ctx) {
          ctx.f.roomDark = !ctx.f.roomDark;
          ctx.sfx('click');
          if (ctx.f.roomDark) {
            ctx.burst(628, 150, 'TỐI THUI!', '#a855f7');
            ctx.say('🌙 Đã kéo rèm tối lại! Nhìn dưới gầm bàn bên phải kìa, cây Nấm Phát Sáng hiện rõ mồn một!', 'good');
          } else {
            ctx.say('☀️ Kéo rèm mở sáng phòng trở lại!', 'info');
          }
        }
      },
      {
        id: 'glow_mushroom',
        x: 702, y: 404, w: 98, h: 72,
        visible: f => !f.gotMushroom,
        onClick(ctx) {
          if (!ctx.f.roomDark) {
            ctx.sfx('click');
            ctx.say('🌑 Dưới gầm bàn tối mờ mờ chẳng thấy gì rõ... Thử kéo Rèm Cửa Sổ tối phòng lại để đồ phát quang lộ diện xem!', 'info');
          } else {
            ctx.f.gotMushroom = true;
            ctx.take('nam_sang', '🍄 Nhặt được Nấm Phát Sáng xanh biếc trong bóng tối!');
          }
        }
      },
      {
        id: 'owl_bell',
        x: 248, y: 310, w: 86, h: 72,
        onClick(ctx) {
          if (!ctx.f.owlWoke) {
            ctx.f.owlWoke = true;
            ctx.sfx('unlock');
            ctx.burst(795, 118, 'HÚ HÚ!!', '#fde047');
            ctx.monkeyReact();
            ctx.say('🔔 KENG KENG! Chú Cú trên xà nhà giật mình vỗ cánh làm rơi Lông Cú Vàng!', 'good');
          } else {
            ctx.sfx('note');
            ctx.say('🔔 Keng keng! Chú Cú đã tỉnh táo đứng ngắm vạc thuốc rồi.', 'info');
          }
        }
      },
      {
        id: 'owl_feather',
        x: 770, y: 158, w: 92, h: 78,
        visible: f => f.owlWoke && !f.gotFeather,
        onClick(ctx) {
          ctx.f.gotFeather = true;
          ctx.take('long_cu', '🪶 Nhặt được Lông Cú Vàng óng ánh!');
        }
      },
      {
        id: 'magic_wand',
        x: 342, y: 318, w: 88, h: 52,
        visible: f => !f.gotWand,
        onClick(ctx) {
          ctx.f.gotWand = true;
          ctx.take('dua_phep', '🪄 Nhặt được Đũa Phép Sao! Dùng để khuấy vạc sau khi thả đủ 3 nguyên liệu!');
        }
      },
      {
        id: 'wizard_chest',
        x: 245, y: 392, w: 145, h: 86,
        onClick(ctx) {
          if (!ctx.f.chestOpen) {
            ctx.openPuzzle({
              type: 'sequence',
              ribbon: 'RƯƠNG PHA LÊ PHÙ THỦY',
              title: '🔮 Khóa 4 Sắc Màu Lọ Thuốc',
              desc: 'Nhấn 4 viên ngọc màu đúng theo thứ tự 4 lọ thuốc phát sáng trên kệ gỗ phía trên!',
              buttons: [
                { id: 'purple', label: 'TÍM',  color: '#9333ea' },
                { id: 'cyan',   label: 'XANH', color: '#0ea5e9' },
                { id: 'yellow', label: 'VÀNG', color: '#eab308' },
                { id: 'red',    label: 'ĐỎ',   color: '#dc2626' }
              ],
              answer: ['purple', 'cyan', 'yellow', 'red'],
              onSolve() {
                ctx.f.chestOpen = true;
                ctx.sfx('unlock');
                ctx.burst(318, 430, 'MỞ RƯƠNG!', '#c084fc');
                ctx.monkeyReact();
                ctx.say('🔮 Rương phù thủy mở ra viên Pha Lê Mặt Trăng tỏa sáng dịu dàng!', 'good');
              }
            });
          } else if (!ctx.f.gotCrystal) {
            ctx.f.gotCrystal = true;
            ctx.take('pha_le', '🔮 Nhặt được Pha Lê Mặt Trăng!');
          } else {
            ctx.sfx('click');
            ctx.say('Rương phù thủy trống rỗng rồi.', 'info');
          }
        }
      },
      {
        id: 'cauldron',
        x: 455, y: 285, w: 185, h: 178,
        onClick(ctx) {
          if (ctx.f.potionBrewed && !ctx.f.gotPotion) {
            ctx.f.gotPotion = true;
            ctx.take('thuoc_cuoi', '🧪 Múc được Lọ Thuốc Cười cầu vồng! Mau đưa cho Chú Khỉ uống!');
            return;
          }
          if (ctx.held === 'long_cu') {
            ctx.consume('long_cu');
            ctx.f.cauldronFeather = true;
            ctx.sfx('pickup');
            ctx.burst(548, 345, '+LÔNG CÚ!', '#fde047');
            ctx.say('🪶 Đã thả Lông Cú Vàng vào vạc thuốc sôi sùng sục!', 'good');
          } else if (ctx.held === 'nam_sang') {
            ctx.consume('nam_sang');
            ctx.f.cauldronMushroom = true;
            ctx.sfx('pickup');
            ctx.burst(548, 345, '+NẤM SÁNG!', '#4ade80');
            ctx.say('🍄 Đã thả Nấm Phát Sáng vào vạc thuốc!', 'good');
          } else if (ctx.held === 'pha_le') {
            ctx.consume('pha_le');
            ctx.f.cauldronCrystal = true;
            ctx.sfx('pickup');
            ctx.burst(548, 345, '+PHA LÊ!', '#c084fc');
            ctx.say('🔮 Đã thả Pha Lê Mặt Trăng vào vạc thuốc!', 'good');
          } else if (ctx.held === 'dua_phep') {
            if (ctx.f.cauldronFeather && ctx.f.cauldronMushroom && ctx.f.cauldronCrystal) {
              ctx.consume('dua_phep');
              ctx.f.potionBrewed = true;
              ctx.sfx('combine');
              ctx.burst(548, 320, 'ÚM BA LA!!', '#f472b6');
              ctx.monkeyReact();
              ctx.say('✨ BÙM!! Thuốc Cười cầu vồng đã hoàn tất! Bấm vào vạc để lấy Lọ Thuốc Cười!', 'good');
            } else {
              ctx.sfx('wrong');
              ctx.say('🪄 Phải thả đủ 3 nguyên liệu (Lông Cú, Nấm Sáng, Pha Lê) vào vạc trước rồi mới khuấy Đũa Phép!', 'warn');
            }
          } else {
            const need = [];
            if (!ctx.f.cauldronFeather) need.push('Lông Cú');
            if (!ctx.f.cauldronMushroom) need.push('Nấm Sáng');
            if (!ctx.f.cauldronCrystal) need.push('Pha Lê');
            ctx.sfx('click');
            if (need.length > 0) {
              ctx.say('🍲 Vạc Phép Thuật còn thiếu: ' + need.join(', ') + ' (rồi khuấy bằng Đũa Phép)!', 'info');
            } else {
              ctx.say('🪄 Đủ 3 nguyên liệu rồi! Chọn Đũa Phép Sao khuấy vạc lên nào!', 'good');
            }
          }
        }
      }
    ],
    getHint(f, inv) {
      if (inv.includes('thuoc_cuoi')) return { text: 'Cho Chú Khỉ uống lọ thuốc phép vừa điều chế!', target: null };
      if (f.potionBrewed) return { text: 'Vạc thuốc đang sủi bọt cầu vồng — múc ngay lọ thuốc ra!', target: null };
      if (!f.cauldronFeather) {
        if (inv.includes('long_cu')) return { text: 'Thả nguyên liệu lông vũ vào vạc phép!', target: null };
        if (!f.owlWoke) return { text: 'Chú cú trên xà nhà đang ngủ say — thử tạo tiếng động lớn trong phòng!', target: null };
        return { text: 'Chú cú vừa đánh rơi một nguyên liệu quý phía dưới!', target: null };
      }
      if (!f.cauldronMushroom) {
        if (inv.includes('nam_sang')) return { text: 'Thả cây nấm đặc biệt vào vạc phép!', target: null };
        if (!f.roomDark) return { text: 'Có những loài nấm chỉ phát sáng khi căn phòng chìm trong bóng tối...', target: null };
        return { text: 'Trong bóng tối, hãy soi kỹ phía dưới gầm bàn bên phải!', target: null };
      }
      if (!f.cauldronCrystal) {
        if (inv.includes('pha_le')) return { text: 'Thả viên pha lê vào vạc phép!', target: null };
        if (!f.chestOpen) return { text: 'Rương khóa 4 màu lấy gợi ý từ dãy lọ thuốc phát sáng đặt trên kệ cao!', target: null };
        return { text: 'Lấy nguyên liệu bên trong rương phù thủy vừa mở!', target: null };
      }
      if (!inv.includes('dua_phep')) return { text: 'Đủ 3 nguyên liệu rồi — cần một chiếc đũa phép để khuấy vạc!', target: null };
      return { text: 'Dùng đũa phép khuấy đều vạc thuốc ở giữa phòng!', target: null };
    }
  },

  /* =====================================================================
     MÀN 11: TRẠM KHÔNG GIAN SAO HỎA (Chương 3 — Siêu Não!)
     Chuỗi giải:
       1. Nhặt Khăn Lau Kính trên ghế -> lau sạch Cửa Sổ Vũ Trụ -> thấy 4 hành tinh từ nhỏ tới lớn ghi số: 2 - 5 - 8 - 9
       2. Nhập mã 2589 mở Tủ Thiết Bị -> lấy Lõi Năng Lượng -> lắp vào Bảng Tên Lửa
       3. Bấm Máy Pha Chế bên trái pha màu XANH DƯƠNG + VÀNG = Nước Ép Xanh Lục -> đưa cho Người Ngoài Hành Tinh 3 Mắt -> nhận Thẻ Từ Phi Hành
       4. Quẹt Thẻ Từ vào Bảng Tên Lửa -> nhấn nút PHÓNG TÊN LỬA!
     ===================================================================== */
  {
    id: 11,
    chapter: 3,
    icon: '🚀',
    title: 'Trạm Vũ Trụ Sao Hỏa',
    subtitle: 'Phi Thuyền & Alien 3 Mắt',
    sceneId: 'space_station',
    monkeyPos: { x: 118, y: 410, scale: 0.94 },
    monkeyWish: 'Huhu... Tớ muốn phóng Tên Lửa Mini bay vòng quanh dải ngân hà mà tàu chưa đủ năng lượng!',
    winPunchline: 'Tên lửa mini phóng vù vù quanh trạm vũ trụ, Chú Khỉ phi hành gia cười rộn rã giữa ngàn sao!',
    initialFlags() {
      return {
        gotCloth: false,
        windowClean: false,
        lockerOpen: false,
        gotCore: false,
        gotJuice: false,
        alienHappy: false,
        gotCard: false,
        corePlaced: false,
        cardSwiped: false
      };
    },
    miniMonkeys: [
      { id: 'm11_1', x: 590, y: 126, r: 22, label: 'Khỉ Con bay ngoài vũ trụ' },
      { id: 'm11_2', x: 256, y: 432, r: 22, label: 'Khỉ Con trong mũ phi hành' },
      { id: 'm11_3', x: 874, y: 175, r: 22, label: 'Khỉ Con sau màn hình radar' }
    ],
    hotspots: [
      {
        id: 'monkey',
        x: 62, y: 318, w: 116, h: 148,
        onClick(ctx) {
          ctx.sfx('click');
          ctx.say(LEVELS[10].monkeyWish, 'info');
        }
      },
      {
        id: 'wipe_cloth',
        x: 220, y: 348, w: 86, h: 56,
        visible: f => !f.gotCloth,
        onClick(ctx) {
          ctx.f.gotCloth = true;
          ctx.take('khan_lau', '🧻 Nhặt được Khăn Lau Kính! Thử lau cửa sổ vũ trụ bị bám bụi mờ kìa!');
        }
      },
      {
        id: 'space_window',
        x: 348, y: 78, w: 292, h: 148,
        onClick(ctx) {
          if (!ctx.f.windowClean) {
            if (ctx.held === 'khan_lau') {
              ctx.consume('khan_lau');
              ctx.f.windowClean = true;
              ctx.sfx('unlock');
              ctx.burst(494, 152, 'SÁNG CHOANG!', '#38bdf8');
              ctx.monkeyReact();
              ctx.say('🪐 Cửa sổ vũ trụ sạch bong! Ngoài kia có 4 hành tinh lớn nhỏ khác nhau mang các con số!', 'good');
            } else {
              ctx.sfx('click');
              ctx.say('🌫️ Cửa sổ vũ trụ bám đầy bụi sao Hỏa mờ mịt! Cần Khăn Lau Kính để lau sạch!', 'info');
            }
          } else {
            ctx.sfx('click');
            ctx.say('🪐 Quan sát kỹ kích thước 4 hành tinh ngoài cửa sổ — từ nhỏ nhất đến lớn nhất nhé!', 'info');
          }
        }
      },
      {
        id: 'energy_locker',
        x: 675, y: 120, w: 142, h: 162,
        onClick(ctx) {
          if (!ctx.f.lockerOpen) {
            ctx.openPuzzle({
              type: 'digits',
              ribbon: 'TỦ LÕI NĂNG LƯỢNG',
              title: '🔐 Mật Mã 4 Hành Tinh (Nhỏ → Lớn)',
              desc: 'Đọc số trên 4 hành tinh ngoài cửa sổ vũ trụ theo thứ tự kích thước từ NHỎ NHẤT đến LỚN NHẤT!',
              colors: ['#38bdf8', '#4ade80', '#facc15', '#f97316'],
              answer: [2, 5, 8, 9],
              onSolve() {
                ctx.f.lockerOpen = true;
                ctx.sfx('unlock');
                ctx.burst(746, 200, 'MỞ TỦ!', '#76ff03');
                ctx.monkeyReact();
                ctx.say('🔋 Tủ thiết bị bật mở, lộ ra Lõi Năng Lượng phát sáng xanh!', 'good');
              }
            });
          } else if (!ctx.f.gotCore) {
            ctx.f.gotCore = true;
            ctx.take('loi_nang_luong', '🔋 Lấy được Lõi Năng Lượng! Lắp vào Bảng Điều Khiển ở giữa nhé!');
          } else {
            ctx.sfx('click');
            ctx.say('Tủ thiết bị đã trống.', 'info');
          }
        }
      },
      {
        id: 'drink_mixer',
        x: 196, y: 148, w: 122, h: 176,
        onClick(ctx) {
          if (!ctx.f.gotJuice) {
            ctx.openPuzzle({
              type: 'mixer',
              ribbon: 'MÁY PHA NƯỚC ÉP SAO BĂNG',
              title: '🧃 Pha Màu Nước Ép XANH LỤC!',
              desc: 'Anh Alien 3 mắt chỉ thích uống Nước Ép XANH LỤC! Chọn đúng 2 màu cơ bản pha lại với nhau nhé!',
              targetMix: ['blue', 'yellow'],
              onSolve() {
                ctx.f.gotJuice = true;
                ctx.take('nuoc_xanh', '🧃 Pha thành công Nước Ép Xanh Lục (Xanh Dương + Vàng)! Đưa cho anh Alien ngay!');
              }
            });
          } else {
            ctx.sfx('click');
            ctx.say('🧃 Đã pha xong ly Nước Ép Xanh Lục ngon tuyệt!', 'info');
          }
        }
      },
      {
        id: 'alien_npc',
        x: 705, y: 318, w: 165, h: 158,
        onClick(ctx) {
          if (!ctx.f.alienHappy) {
            if (ctx.held === 'nuoc_xanh') {
              ctx.consume('nuoc_xanh');
              ctx.f.alienHappy = true;
              ctx.sfx('unlock');
              ctx.burst(788, 372, 'BÍP BÍP NGON!!', '#4ade80');
              ctx.monkeyReact();
              ctx.say('👽 Anh Alien 3 mắt uống cạn ly cười tít, trao ngay Thẻ Từ Phi Hành Gia!', 'good');
            } else {
              ctx.sfx('wrong');
              ctx.say('👽 Alien 3 mắt: "Bíp bóp! Khát quá! Cho tôi Nước Ép XANH LỤC rồi tôi đưa Thẻ Từ!"', 'warn');
            }
          } else if (!ctx.f.gotCard) {
            ctx.f.gotCard = true;
            ctx.take('the_tu', '💳 Nhận được Thẻ Từ Phi Hành Gia! Quẹt vào Bảng Điều Khiển Tên Lửa!');
          } else {
            ctx.sfx('click');
            ctx.say('👽 Anh Alien đang nhảy điệu sao Hỏa siêu vui!', 'info');
          }
        }
      },
      {
        id: 'rocket_console',
        x: 372, y: 262, w: 245, h: 205,
        onClick(ctx) {
          if (ctx.held === 'loi_nang_luong') {
            ctx.consume('loi_nang_luong');
            ctx.f.corePlaced = true;
            ctx.sfx('pickup');
            ctx.burst(495, 345, 'NẠP ĐIỆN!', '#38bdf8');
            ctx.monkeyReact();
            ctx.say('🔋 Đã lắp Lõi Năng Lượng! ' + (ctx.f.cardSwiped ? 'Bấm lại Bảng Điều Khiển để PHÓNG TÊN LỬA!' : 'Còn thiếu quẹt Thẻ Từ Phi Hành Gia!'), 'good');
          } else if (ctx.held === 'the_tu') {
            ctx.consume('the_tu');
            ctx.f.cardSwiped = true;
            ctx.sfx('pickup');
            ctx.burst(495, 345, 'XÁC THỰC OK!', '#76ff03');
            ctx.monkeyReact();
            ctx.say('💳 Đã quẹt Thẻ Từ thành công! ' + (ctx.f.corePlaced ? 'Bấm lại Bảng Điều Khiển để PHÓNG TÊN LỬA!' : 'Còn thiếu lắp Lõi Năng Lượng!'), 'good');
          } else if (ctx.f.corePlaced && ctx.f.cardSwiped) {
            ctx.sfx('firework');
            ctx.burst(495, 290, 'PHÓNG!! 3-2-1!', '#fde047');
            ctx.win();
          } else {
            const need = [];
            if (!ctx.f.corePlaced) need.push('Lõi Năng Lượng');
            if (!ctx.f.cardSwiped) need.push('Thẻ Từ Phi Hành');
            ctx.sfx('click');
            ctx.say('🚀 Bảng Điều Khiển Tên Lửa cần: ' + need.join(' & ') + ' để phóng!', 'info');
          }
        }
      }
    ],
    getHint(f, inv) {
      if (f.corePlaced && f.cardSwiped) return { text: 'Tên lửa đã đủ năng lượng và thẻ xác thực — kích hoạt bảng điều khiển ngay!', target: null };
      if (!f.corePlaced) {
        if (inv.includes('loi_nang_luong')) return { text: 'Lắp lõi năng lượng vào khe nguồn trên bảng điều khiển!', target: null };
        if (!f.windowClean) {
          if (!f.gotCloth) return { text: 'Cửa sổ vũ trụ bám đầy bụi mờ — tìm khăn lau trong khoang tàu!', target: null };
          return { text: 'Dùng khăn lau sạch cửa sổ quan sát ngoài vũ trụ!', target: null };
        }
        if (!f.lockerOpen) return { text: 'Tủ lõi năng lượng cần mật mã 4 chữ số — so sánh kích thước 4 hành tinh từ nhỏ tới lớn!', target: null };
        return { text: 'Lấy lõi năng lượng trong tủ vừa mở!', target: null };
      }
      if (!f.cardSwiped) {
        if (inv.includes('the_tu')) return { text: 'Quẹt thẻ từ phi hành gia vào bảng điều khiển tên lửa!', target: null };
        if (!f.alienHappy) {
          if (!f.gotJuice) return { text: 'Anh Alien thèm nước màu Xanh Lục — thử pha 2 màu cơ bản tại máy pha nước!', target: null };
          return { text: 'Mời anh Alien 3 mắt ly nước ép xanh lục vừa pha!', target: null };
        }
        return { text: 'Nhận thẻ từ phi hành gia từ anh Alien vui tính!', target: null };
      }
      return { text: 'Khởi động bảng điều khiển để phóng tên lửa!', target: null };
    }
  },

  /* =====================================================================
     MÀN 12: CỖ MÁY BÁNH KEM SINH NHẬT (Nhà Máy Bánh Ngọt)
     Chuỗi giải:
       1. Lấy Găng Tay Bếp trên móc -> gắp Bánh Răng Vàng trong Lò Nướng nóng hổi -> lắp vào Cỗ Máy Bánh
       2. Lấy Kéo Cắt Dây trên bàn -> cắt dây Bao Tải Hạt Ngô -> cho Cô Gà Mái Đeo Nơ ăn -> đẻ Quả Trứng Vàng -> thả vào phễu máy!
       3. Xem bảng đen công thức áp suất (2 - 4 - 3) -> chỉnh 3 Van Áp Suất trên máy về 2 - 4 - 3!
       4. Kéo Cần Gạt Đỏ -> Cỗ máy ra Bánh Kem 3 Tầng sinh nhật bất ngờ cho Chú Khỉ!
     ===================================================================== */
  {
    id: 12,
    chapter: 3,
    icon: '🎂',
    title: 'Cỗ Máy Bánh Sinh Nhật',
    subtitle: 'Xưởng Bánh Ngọt 3 Tầng',
    sceneId: 'cake_factory',
    monkeyPos: { x: 118, y: 412, scale: 0.94 },
    monkeyWish: 'Huhu... Hôm nay sinh nhật tớ mà Cỗ Máy Bánh Kem hỏng mất rồi, chẳng có bánh thổi nến!',
    winPunchline: 'XÌNH XỊCH BING! Chiếc Bánh Kem 3 Tầng lung linh chạy ra, Chú Khỉ thổi nến cười tít mắt!',
    initialFlags() {
      return {
        gotGlove: false,
        gotGear: false,
        gotScissors: false,
        sackOpen: false,
        gotCorn: false,
        henFed: false,
        gotEgg: false,
        gearPlaced: false,
        eggPlaced: false,
        valvesSet: false
      };
    },
    miniMonkeys: [
      { id: 'm12_1', x: 266, y: 92,  r: 22, label: 'Khỉ Con trên ống khói lò' },
      { id: 'm12_2', x: 874, y: 428, r: 22, label: 'Khỉ Con sau hộp bánh' },
      { id: 'm12_3', x: 545, y: 96,  r: 22, label: 'Khỉ Con trên đồng hồ tường' }
    ],
    hotspots: [
      {
        id: 'monkey',
        x: 62, y: 320, w: 116, h: 148,
        onClick(ctx) {
          ctx.sfx('click');
          ctx.say(LEVELS[11].monkeyWish, 'info');
        }
      },
      {
        id: 'oven_glove',
        x: 345, y: 145, w: 72, h: 86,
        visible: f => !f.gotGlove,
        onClick(ctx) {
          ctx.f.gotGlove = true;
          ctx.take('gang_tay', '🧤 Lấy được Găng Tay Bếp chống nóng cực xịn!');
        }
      },
      {
        id: 'hot_oven',
        x: 205, y: 248, w: 132, h: 175,
        onClick(ctx) {
          if (!ctx.f.gotGear) {
            if (ctx.held === 'gang_tay') {
              ctx.consume('gang_tay');
              ctx.f.gotGear = true;
              ctx.burst(270, 325, 'GẮP GỌN!', '#fde047');
              ctx.take('banh_rang', '⚙️ Dùng Găng Tay gắp ngon ơ Bánh Răng Vàng nóng hổi ra khỏi lò!');
            } else {
              ctx.sfx('wrong');
              ctx.burst(270, 325, 'Á NÓNG!!', '#ef4444');
              ctx.say('🔥 Á phỏng tay! Bánh Răng Vàng trong lò đang nóng bỏng, hãy tìm Găng Tay Bếp!', 'warn');
            }
          } else {
            ctx.sfx('click');
            ctx.say('🔥 Lò nướng tỏa mùi bánh bông lan thơm nức mũi!', 'info');
          }
        }
      },
      {
        id: 'scissors_table',
        x: 745, y: 300, w: 78, h: 52,
        visible: f => !f.gotScissors,
        onClick(ctx) {
          ctx.f.gotScissors = true;
          ctx.take('keo_cat', '✂️ Nhặt được Kéo Cắt Dây trên bàn làm bánh!');
        }
      },
      {
        id: 'corn_sack',
        x: 725, y: 365, w: 112, h: 105,
        onClick(ctx) {
          if (!ctx.f.sackOpen) {
            if (ctx.held === 'keo_cat') {
              ctx.consume('keo_cat');
              ctx.f.sackOpen = true;
              ctx.sfx('slap');
              ctx.burst(780, 412, 'XOẸT!', '#fde047');
              ctx.say('🌽 Cắt dây buộc bao tải lộ ra đầy Hạt Ngô Vàng óng!', 'good');
            } else {
              ctx.sfx('wrong');
              ctx.say('🪢 Miệng bao tải hạt ngô buộc thắt nút chặt lắm! Kiếm Kéo Cắt Dây đi!', 'warn');
            }
          } else if (!ctx.f.gotCorn) {
            ctx.f.gotCorn = true;
            ctx.take('hat_ngo', '🌽 Đã lấy Hạt Ngô Vàng! Cho cô Gà Mái Đeo Nơ trên kệ ăn xem!');
          } else {
            ctx.sfx('click');
            ctx.say('Bao tải ngô đã lấy đủ dùng rồi.', 'info');
          }
        }
      },
      {
        id: 'hen_nest',
        x: 715, y: 122, w: 145, h: 122,
        onClick(ctx) {
          if (!ctx.f.henFed) {
            if (ctx.held === 'hat_ngo') {
              ctx.consume('hat_ngo');
              ctx.f.henFed = true;
              ctx.sfx('unlock');
              ctx.burst(788, 175, 'CỤC TÁC!!', '#fde047');
              ctx.monkeyReact();
              ctx.say('🐔 Cô Gà Mái ăn ngô ngon lành liền đẻ ngay 1 Quả Trứng Gà Vàng óng ánh!', 'good');
            } else {
              ctx.sfx('wrong');
              ctx.say('🐔 Cô Gà Mái Đeo Nơ: "Cục tác! Đói bụng quá, cho tôi Hạt Ngô Vàng đi!"', 'warn');
            }
          } else if (!ctx.f.gotEgg) {
            ctx.f.gotEgg = true;
            ctx.take('trung_vang', '🥚 Nhặt được Trứng Gà Vàng! Thả vào phễu Cỗ Máy Bánh Kem ngay!');
          } else {
            ctx.sfx('click');
            ctx.say('🐔 Cô Gà Mái đang nghỉ ngơi vui vẻ trên ổ rơm.', 'info');
          }
        }
      },
      {
        id: 'chalkboard_clue',
        x: 420, y: 112, w: 220, h: 86,
        onClick(ctx) {
          ctx.sfx('click');
          ctx.say('📋 Bảng công thức làm bánh ghi mức 3 Van Áp Suất: Tròn = 2 • Vuông = 4 • Tam Giác = 3!', 'info');
        }
      },
      {
        id: 'cake_machine',
        x: 382, y: 222, w: 288, h: 242,
        onClick(ctx) {
          if (ctx.held === 'banh_rang') {
            ctx.consume('banh_rang');
            ctx.f.gearPlaced = true;
            ctx.sfx('pickup');
            ctx.burst(470, 345, 'LẮP BÁNH RĂNG!', '#fde047');
            ctx.monkeyReact();
            ctx.say('⚙️ Đã lắp Bánh Răng Vàng khít rịt vào hộp số!', 'good');
            return;
          }
          if (ctx.held === 'trung_vang') {
            ctx.consume('trung_vang');
            ctx.f.eggPlaced = true;
            ctx.sfx('pickup');
            ctx.burst(540, 265, '+TRỨNG VÀNG!', '#fef08a');
            ctx.monkeyReact();
            ctx.say('🥚 Đã thả Trứng Gà Vàng vào phễu trộn bột!', 'good');
            return;
          }
          if (!ctx.f.valvesSet) {
            ctx.openPuzzle({
              type: 'sliders',
              ribbon: 'BẢNG 3 VAN ÁP SUẤT LÒ BÁNH',
              title: '🎛️ Chỉnh 3 Van Theo Công Thức',
              desc: 'Xem bảng đen phía trên cỗ máy để chỉnh độ cao 3 van (Tròn • Vuông • Tam Giác) từ mức 1 đến 4!',
              labels: ['● Tròn', '■ Vuông', '▲ Tam Giác'],
              maxLevel: 4,
              answer: [2, 4, 3],
              onSolve() {
                ctx.f.valvesSet = true;
                ctx.sfx('unlock');
                ctx.burst(526, 330, 'ÁP SUẤT CHUẨN!', '#76ff03');
                ctx.monkeyReact();
                if (ctx.f.gearPlaced && ctx.f.eggPlaced) {
                  ctx.win();
                } else {
                  ctx.say('✅ Đã cân chuẩn 3 Van Áp Suất (2-4-3)! Lắp nốt Bánh Răng & Trứng Vàng để chạy máy!', 'good');
                }
              }
            });
            return;
          }
          if (ctx.f.gearPlaced && ctx.f.eggPlaced && ctx.f.valvesSet) {
            ctx.sfx('combine');
            ctx.burst(526, 315, 'BÁNH KEM RA LÒ!!', '#f472b6');
            ctx.win();
          } else {
            const need = [];
            if (!ctx.f.gearPlaced) need.push('Bánh Răng Vàng');
            if (!ctx.f.eggPlaced) need.push('Trứng Gà Vàng');
            ctx.sfx('click');
            ctx.say('🎂 Cỗ Máy Bánh đã chuẩn áp suất, còn thiếu: ' + need.join(' & ') + '!', 'info');
          }
        }
      }
    ],
    getHint(f, inv) {
      if (f.gearPlaced && f.eggPlaced && f.valvesSet) return { text: 'Mọi bộ phận đã đủ — khởi động cỗ máy bánh kem ngay!', target: null };
      if (!f.gearPlaced) {
        if (inv.includes('banh_rang')) return { text: 'Lắp bánh răng vào thân cỗ máy làm bánh!', target: null };
        if (!f.gotGlove) return { text: 'Trong lò nướng nóng rực có linh kiện — cần đồ bảo hộ tay trước khi chạm vào!', target: null };
        return { text: 'Dùng găng tay chống nóng lấy linh kiện bên trong lò nướng!', target: null };
      }
      if (!f.eggPlaced) {
        if (inv.includes('trung_vang')) return { text: 'Cho nguyên liệu trứng vàng vào phễu cỗ máy!', target: null };
        if (!f.henFed) {
          if (!f.gotCorn) {
            if (!f.sackOpen) {
              if (!f.gotScissors) return { text: 'Bao tải hạt ngô đang bị buộc chặt — tìm dụng cụ cắt trong bếp!', target: null };
              return { text: 'Dùng kéo mở miệng bao tải hạt ngô!', target: null };
            }
            return { text: 'Lấy hạt ngô bên trong bao tải vừa cắt!', target: null };
          }
          return { text: 'Cho cô Gà Mái trên kệ ăn hạt ngô xem cô ấy tặng gì!', target: null };
        }
        return { text: 'Kiểm tra ổ của cô Gà Mái vừa ăn no!', target: null };
      }
      return { text: 'Chỉnh 3 van áp suất trên cỗ máy khớp với công thức ghi trên bảng đen!', target: null };
    }
  },

  /* =====================================================================
     MÀN 13: NGÔI NHÀ MA ÁM HÀI HƯỚC (Biệt Thự Kẹo Ngọt Halloween)
     Chuỗi giải:
       1. Nhặt Chổi Phù Thủy quét mạng nhện trên Bí Ngô #3; lấy Đuốc Lửa châm cả 3 quả Bí Ngô -> trên tường sáng lên mã 4 hình: 💀 - 🎃 - 🦇 - 👻!
       2. Click lật nghiêng Tranh Chân Dung -> lộ bản nhạc 4 nốt màu: ĐỎ → XANH → VÀNG → ĐỎ -> bấm Đàn Xương cho Bộ Xương nghe -> Bộ Xương nhảy hip-hop quăng Chìa Đầu Lâu!
       3. Dùng Chìa Đầu Lâu mở xích Quan Tài Kẹo Ngọt -> nhập mã 4 hình 💀 - 🎃 - 🦇 - 👻 -> Mưa Kẹo Sô-cô-la!
     ===================================================================== */
  {
    id: 13,
    chapter: 3,
    icon: '🎃',
    title: 'Biệt Thự Kẹo Ma Ám',
    subtitle: 'Halloween Nhây Không Sợ Ma',
    sceneId: 'haunted_candy',
    monkeyPos: { x: 118, y: 412, scale: 0.94 },
    monkeyWish: 'Huhu... Tớ muốn mở Quan Tài Kẹo Ngọt Halloween mà căn phòng tối om, Bộ Xương lại giữ chìa!',
    winPunchline: 'Quan Tài bật nắp bắn ra núi Kẹo Mút & Sô-cô-la, Chú Khỉ cùng Bộ Xương nhảy hip-hop tưng bừng!',
    initialFlags() {
      return {
        gotBroom: false,
        gotTorch: false,
        cobwebCleared: false,
        p1Lit: false,
        p2Lit: false,
        p3Lit: false,
        paintingTilted: false,
        skeletonHappy: false,
        gotSkullKey: false,
        coffinUnchained: false,
        coffinOpen: false
      };
    },
    miniMonkeys: [
      { id: 'm13_1', x: 525, y: 74,  r: 22, label: 'Khỉ Con trên đèn chùm' },
      { id: 'm13_2', x: 225, y: 454, r: 22, label: 'Khỉ Con đội vỏ bí ngô' },
      { id: 'm13_3', x: 872, y: 242, r: 22, label: 'Khỉ Con bên khung cửa sổ' }
    ],
    hotspots: [
      {
        id: 'monkey',
        x: 62, y: 320, w: 116, h: 148,
        onClick(ctx) {
          ctx.sfx('click');
          ctx.say(LEVELS[12].monkeyWish, 'info');
        }
      },
      {
        id: 'broom_item',
        x: 842, y: 312, w: 72, h: 150,
        visible: f => !f.gotBroom,
        onClick(ctx) {
          ctx.f.gotBroom = true;
          ctx.take('choi_bay', '🧹 Nhặt được Chổi Phù Thủy! Dùng quét sạch mạng nhện dày đặc kìa!');
        }
      },
      {
        id: 'wall_torch',
        x: 190, y: 175, w: 68, h: 115,
        visible: f => !f.gotTorch,
        onClick(ctx) {
          ctx.f.gotTorch = true;
          ctx.take('duoc_lua', '🔥 Lấy được Ngọn Đuốc Lửa ấm áp! Châm lửa cho cả 3 quả Bí Ngô nhé!');
        }
      },
      {
        id: 'pumpkin_1',
        x: 248, y: 356, w: 86, h: 82,
        onClick(ctx) {
          if (!ctx.f.p1Lit) {
            if (ctx.held === 'duoc_lua') {
              ctx.f.p1Lit = true;
              ctx.sfx('pickup');
              ctx.burst(290, 392, 'SÁNG #1!', '#f97316');
              if (ctx.f.p1Lit && ctx.f.p2Lit && ctx.f.p3Lit) {
                ctx.consume('duoc_lua');
                ctx.monkeyReact();
                ctx.say('🎃 Cả 3 Bí Ngô đều cháy rực! Bức tường phía sau vừa phát sáng một mật mã bí ẩn!', 'good');
              } else {
                ctx.say('🎃 Đã châm lửa Bí Ngô #1! Tìm châm tiếp các quả còn lại!', 'good');
              }
            } else {
              ctx.sfx('click');
              ctx.say('🎃 Quả Bí Ngô #1 đang tối om, cần Ngọn Đuốc Lửa để châm sáng!', 'info');
            }
          } else {
            ctx.sfx('click');
            ctx.say('🎃 Bí Ngô #1 đang cười toe toét rực lửa!', 'info');
          }
        }
      },
      {
        id: 'pumpkin_2',
        x: 615, y: 205, w: 86, h: 82,
        onClick(ctx) {
          if (!ctx.f.p2Lit) {
            if (ctx.held === 'duoc_lua') {
              ctx.f.p2Lit = true;
              ctx.sfx('pickup');
              ctx.burst(658, 244, 'SÁNG #2!', '#f97316');
              if (ctx.f.p1Lit && ctx.f.p2Lit && ctx.f.p3Lit) {
                ctx.consume('duoc_lua');
                ctx.monkeyReact();
                ctx.say('🎃 Cả 3 Bí Ngô đều cháy rực! Bức tường phía sau vừa phát sáng một mật mã bí ẩn!', 'good');
              } else {
                ctx.say('🎃 Đã châm lửa Bí Ngô #2 trên bậc cầu thang!', 'good');
              }
            } else {
              ctx.sfx('click');
              ctx.say('🎃 Quả Bí Ngô #2 trên bậc thang cần Ngọn Đuốc Lửa!', 'info');
            }
          } else {
            ctx.sfx('click');
            ctx.say('🎃 Bí Ngô #2 đang sáng lung linh!', 'info');
          }
        }
      },
      {
        id: 'pumpkin_3',
        x: 730, y: 360, w: 94, h: 88,
        onClick(ctx) {
          if (!ctx.f.cobwebCleared) {
            if (ctx.held === 'choi_bay') {
              ctx.consume('choi_bay');
              ctx.f.cobwebCleared = true;
              ctx.sfx('slap');
              ctx.burst(776, 400, 'QUÉT SẠCH!', '#38bdf8');
              ctx.say('🧹 Quét sạch mạng nhện dày cộm rồi! Giờ dùng Đuốc Lửa châm Bí Ngô #3 nhé!', 'good');
            } else {
              ctx.sfx('wrong');
              ctx.say('🕸️ Mạng nhện giăng kín quả Bí Ngô #3! Dùng Chổi Phù Thủy quét sạch trước đã!', 'warn');
            }
          } else if (!ctx.f.p3Lit) {
            if (ctx.held === 'duoc_lua') {
              ctx.f.p3Lit = true;
              ctx.sfx('pickup');
              ctx.burst(776, 400, 'SÁNG #3!', '#f97316');
              if (ctx.f.p1Lit && ctx.f.p2Lit && ctx.f.p3Lit) {
                ctx.consume('duoc_lua');
                ctx.monkeyReact();
                ctx.say('🎃 Cả 3 Bí Ngô đều cháy rực! Bức tường phía sau vừa phát sáng một mật mã bí ẩn!', 'good');
              } else {
                ctx.say('🎃 Đã châm lửa Bí Ngô #3!', 'good');
              }
            } else {
              ctx.sfx('click');
              ctx.say('🎃 Quả Bí Ngô #3 đã sạch mạng nhện, hãy dùng Đuốc Lửa châm sáng!', 'info');
            }
          } else {
            ctx.sfx('click');
            ctx.say('🎃 Bí Ngô #3 cháy rực rỡ!', 'info');
          }
        }
      },
      {
        id: 'painting_clue',
        x: 278, y: 122, w: 125, h: 138,
        onClick(ctx) {
          if (!ctx.f.paintingTilted) {
            ctx.f.paintingTilted = true;
            ctx.sfx('click');
            ctx.burst(340, 190, 'LỆCH KHUNG!', '#c084fc');
            ctx.say('🖼️ Lật nghiêng bức tranh chân dung lộ ra bản nhạc 4 nốt màu bí mật!', 'good');
          } else {
            ctx.sfx('click');
            ctx.say('🎼 Bản nhạc 4 nốt màu nằm ngay phía sau bức tranh!', 'info');
          }
        }
      },
      {
        id: 'skeleton_piano',
        x: 685, y: 170, w: 150, h: 170,
        onClick(ctx) {
          if (!ctx.f.skeletonHappy) {
            ctx.openPuzzle({
              type: 'sequence',
              ribbon: 'ĐÀN PHÍM XƯƠNG HIP-HOP',
              title: '🎹 Đánh Bản Nhạc Cho Bộ Xương',
              desc: 'Lật nghiêng Bức Tranh Chân Dung bên trái để xem bản nhạc 4 nốt màu và gõ đúng giai điệu!',
              buttons: [
                { id: 'red',    label: '🎵 ĐỎ',   color: '#dc2626' },
                { id: 'blue',   label: '🎵 XANH', color: '#2563eb' },
                { id: 'yellow', label: '🎵 VÀNG', color: '#eab308' }
              ],
              answer: ['red', 'blue', 'yellow', 'red'],
              onSolve() {
                ctx.f.skeletonHappy = true;
                ctx.sfx('unlock');
                ctx.burst(755, 245, 'YO YO HIPHOP!', '#fde047');
                ctx.monkeyReact();
                ctx.say('💀 Bộ Xương khoái chí nhảy hip-hop quăng luôn Chìa Khóa Đầu Lâu xuống sàn!', 'good');
              }
            });
          } else if (!ctx.f.gotSkullKey) {
            ctx.f.gotSkullKey = true;
            ctx.take('chia_dau_lau', '🗝️ Nhặt được Chìa Đầu Lâu! Dùng mở xích Quan Tài Kẹo Ngọt ở giữa phòng!');
          } else {
            ctx.sfx('note');
            ctx.say('💀 Bộ Xương đang nhảy múa cực xung!', 'info');
          }
        }
      },
      {
        id: 'candy_coffin',
        x: 382, y: 278, w: 205, h: 185,
        onClick(ctx) {
          if (!ctx.f.coffinUnchained) {
            if (ctx.held === 'chia_dau_lau') {
              ctx.consume('chia_dau_lau');
              ctx.f.coffinUnchained = true;
              ctx.sfx('unlock');
              ctx.burst(485, 365, 'MỞ XÍCH!', '#76ff03');
              ctx.monkeyReact();
              ctx.say('🔓 Đã mở sợi xích! Giờ bấm lại Quan Tài nhập mật mã 4 hình trên tường khi đủ 3 Bí Ngô sáng!', 'good');
            } else {
              ctx.sfx('wrong');
              ctx.say('⛓️ Quan Tài Kẹo Ngọt đang bị khóa xích sắt! Hãy lấy Chìa Đầu Lâu từ Bộ Xương!', 'warn');
            }
          } else if (!ctx.f.coffinOpen) {
            ctx.openPuzzle({
              type: 'symbols',
              ribbon: 'QUAN TÀI KẸO NGỌT HALLOWEEN',
              title: '🍬 Khóa 4 Hình Phát Quang',
              desc: 'Châm lửa cả 3 quả Bí Ngô để hiện mã 4 hình trên bức tường phía sau quan tài!',
              options: ['💀', '🎃', '🦇', '👻'],
              answer: [0, 1, 2, 3],
              onSolve() {
                ctx.f.coffinOpen = true;
                ctx.sfx('unlock');
                ctx.burst(485, 340, 'MƯA KẸO NGỌT!!', '#f472b6');
                ctx.win();
              }
            });
          }
        }
      }
    ],
    getHint(f, inv) {
      if (!f.coffinUnchained) {
        if (inv.includes('chia_dau_lau')) return { text: 'Dùng chiếc chìa khóa vừa có để mở dây xích trên quan tài kẹo!', target: null };
        if (!f.skeletonHappy) {
          if (!f.paintingTilted) return { text: 'Bộ xương rất mê âm nhạc — thử kiểm tra phía sau bức tranh treo tường!', target: null };
          return { text: 'Gõ đúng giai điệu 4 nốt màu phía sau bức tranh để làm Bộ Xương vui!', target: null };
        }
        return { text: 'Bộ Xương vừa đánh rơi chiếc chìa khóa xuống sàn!', target: null };
      }
      if (!(f.p1Lit && f.p2Lit && f.p3Lit)) {
        if (!f.gotTorch) return { text: 'Tìm nguồn lửa treo trong căn phòng để thắp sáng những quả bí ngô!', target: null };
        if (!f.cobwebCleared) {
          if (!f.gotBroom) return { text: 'Có một quả bí ngô bị mạng nhện phủ kín — tìm vật gì để quét sạch!', target: null };
          return { text: 'Dùng chổi quét sạch lớp mạng nhện dày đặc!', target: null };
        }
        return { text: 'Dùng ngọn đuốc thắp sáng đủ cả 3 quả bí ngô trong căn phòng!', target: null };
      }
      return { text: 'Quan sát 4 biểu tượng phát sáng trên tường để mở khóa Quan Tài Kẹo Ngọt!', target: null };
    }
  },

  /* =====================================================================
     MÀN 14: MẬT THẤT ĐỒNG HỒ CỔ (Bên Trong Tháp Đồng Hồ Cuckoo)
     Chuỗi giải:
       1. Xem độ cao 3 ống sáo đồng treo tường (Cao=4, Thấp=1, Vừa=3) -> mở tủ khóa thanh trượt lấy Thanh Quả Lắc
       2. Nhặt Bình Dầu Nhờn trên kệ -> tra vào Bánh Răng Rỉ Sét -> bánh răng quay nhả Đĩa Đồng Vàng
       3. Ghép Thanh Quả Lắc + Đĩa Đồng Vàng -> Quả Lắc Hoàn Chỉnh -> lắp vào Đồng Hồ Cuckoo!
       4. Đọc tờ giấy mật mã giờ (3 GIỜ 30 / III : VI) -> bấm mặt đồng hồ xoay kim đến 3:30 -> Chim Cuckoo hót vang!
     ===================================================================== */
  {
    id: 14,
    chapter: 3,
    icon: '🕰️',
    title: 'Mật Thất Đồng Hồ Cổ',
    subtitle: 'Tháp Bánh Răng & Chim Cuckoo',
    sceneId: 'clock_tower',
    monkeyPos: { x: 118, y: 412, scale: 0.94 },
    monkeyWish: 'Huhu... Đồng hồ cổ chết cứng mất rồi, Chú Chim Cuckoo Vàng không chịu chui ra hót!',
    winPunchline: 'BOONG! BOONG! CUCKOO!! Chú Chim Vàng nhảy ra hót líu lo thả bóng bay, Chú Khỉ vỗ tay cười ròn rã!',
    initialFlags() {
      return {
        pipesBoxOpen: false,
        gotRod: false,
        gotOil: false,
        gearOiled: false,
        gotDisc: false,
        pendulumPlaced: false,
        clockSet: false
      };
    },
    miniMonkeys: [
      { id: 'm14_1', x: 248, y: 172, r: 22, label: 'Khỉ Con trên bánh răng lớn' },
      { id: 'm14_2', x: 632, y: 438, r: 22, label: 'Khỉ Con sau quả cân đồng' },
      { id: 'm14_3', x: 842, y: 120, r: 22, label: 'Khỉ Con ngoài cửa sổ tròn' }
    ],
    hotspots: [
      {
        id: 'monkey',
        x: 62, y: 320, w: 116, h: 148,
        onClick(ctx) {
          ctx.sfx('click');
          ctx.say(LEVELS[13].monkeyWish, 'info');
        }
      },
      {
        id: 'organ_pipes',
        x: 690, y: 170, w: 148, h: 125,
        onClick(ctx) {
          ctx.sfx('note');
          ctx.say('🎺 3 Ống Sáo Đồng treo tường có chiều cao rõ rệt: Ống 1 = Mức 4 (Cao) • Ống 2 = Mức 1 (Thấp) • Ống 3 = Mức 3 (Vừa)!', 'info');
        }
      },
      {
        id: 'slider_cabinet',
        x: 698, y: 318, w: 158, h: 142,
        onClick(ctx) {
          if (!ctx.f.pipesBoxOpen) {
            ctx.openPuzzle({
              type: 'sliders',
              ribbon: 'TỦ LINH KIỆN THỢ ĐỒNG HỒ',
              title: '🎺 Chỉnh 3 Thanh Trượt Theo Ống Sáo',
              desc: 'Nhìn chiều cao của 3 Ống Sáo Đồng treo ngay trên tủ để đặt đúng mức (1 đến 4)!',
              labels: ['Ống 1', 'Ống 2', 'Ống 3'],
              maxLevel: 4,
              answer: [4, 1, 3],
              onSolve() {
                ctx.f.pipesBoxOpen = true;
                ctx.sfx('unlock');
                ctx.burst(776, 385, 'MỞ TỦ!', '#fde047');
                ctx.monkeyReact();
                ctx.say('📏 Tủ gỗ bật mở lộ ra Thanh Quả Lắc bằng đồng sáng bóng!', 'good');
              }
            });
          } else if (!ctx.f.gotRod) {
            ctx.f.gotRod = true;
            ctx.take('thanh_lac', '📏 Lấy được Thanh Quả Lắc! Cần ghép thêm Đĩa Đồng Vàng nữa!');
          } else {
            ctx.sfx('click');
            ctx.say('Tủ linh kiện đã lấy hết đồ.', 'info');
          }
        }
      },
      {
        id: 'oil_can',
        x: 230, y: 398, w: 86, h: 72,
        visible: f => !f.gotOil,
        onClick(ctx) {
          ctx.f.gotOil = true;
          ctx.take('binh_dau', '🛢️ Nhặt được Bình Dầu Nhờn! Tra vào Bánh Răng Rỉ Sét xem!');
        }
      },
      {
        id: 'rusty_gear',
        x: 210, y: 235, w: 145, h: 145,
        onClick(ctx) {
          if (!ctx.f.gearOiled) {
            if (ctx.held === 'binh_dau') {
              ctx.consume('binh_dau');
              ctx.f.gearOiled = true;
              ctx.sfx('unlock');
              ctx.burst(282, 305, 'TRƠN TRU!', '#76ff03');
              ctx.monkeyReact();
              ctx.say('⚙️ Tra dầu nhờn xong bánh răng quay rào rào, nhả ra Đĩa Đồng Vàng bị kẹt!', 'good');
            } else {
              ctx.sfx('wrong');
              ctx.say('⚙️ Bánh răng bị rỉ sét kẹt cứng, có cái Đĩa Đồng Vàng mắc bên trong! Tìm Bình Dầu Nhờn đi!', 'warn');
            }
          } else if (!ctx.f.gotDisc) {
            ctx.f.gotDisc = true;
            ctx.take('dia_vang', '🟡 Nhặt được Đĩa Đồng Vàng! Ghép với Thanh Quả Lắc trong Túi Đồ!');
          } else {
            ctx.sfx('click');
            ctx.say('⚙️ Bánh răng đang quay êm ru.', 'info');
          }
        }
      },
      {
        id: 'time_note',
        x: 365, y: 98, w: 96, h: 86,
        onClick(ctx) {
          ctx.sfx('click');
          ctx.say('📜 Tờ giấy nhắc giờ treo cạnh đồng hồ có ghi chính xác giờ chim Cuckoo hót!', 'info');
        }
      },
      {
        id: 'cuckoo_clock',
        x: 425, y: 120, w: 210, h: 330,
        onClick(ctx) {
          if (!ctx.f.pendulumPlaced) {
            if (ctx.held === 'qua_lac') {
              ctx.consume('qua_lac');
              ctx.f.pendulumPlaced = true;
              ctx.sfx('unlock');
              ctx.burst(530, 355, 'TÍCH TẮC!!', '#fde047');
              ctx.monkeyReact();
              ctx.say('🕰️ Đã lắp Quả Lắc Hoàn Chỉnh! Giờ bấm lại mặt đồng hồ chỉnh đúng 3 GIỜ 30 PHÚT nhé!', 'good');
            } else if (ctx.held === 'thanh_lac' || ctx.held === 'dia_vang') {
              ctx.sfx('wrong');
              ctx.say('🕰️ Quả lắc chưa hoàn chỉnh! Hãy ghép Thanh Quả Lắc + Đĩa Đồng Vàng trong Túi Đồ trước đã!', 'warn');
            } else {
              ctx.sfx('click');
              ctx.say('🕰️ Đồng hồ Cuckoo bị mất Quả Lắc bên dưới nên kim đứng im!', 'info');
            }
          } else if (!ctx.f.clockSet) {
            ctx.openPuzzle({
              type: 'clock',
              ribbon: 'MẶT ĐỒNG HỒ CUCKOO CỔ',
              title: '🕒 Chỉnh Kim Đúng Giờ Chim Hót',
              desc: 'Chỉnh kim giờ và kim phút đúng giờ chim Cuckoo hót theo tờ giấy ghi chú trong phòng!',
              targetHour: 3,
              targetMin: 30,
              onSolve() {
                ctx.f.clockSet = true;
                ctx.sfx('unlock');
                ctx.burst(530, 180, 'CUCKOO!! 🐦', '#fde047');
                ctx.win();
              }
            });
          }
        }
      }
    ],
    getHint(f, inv) {
      if (f.pendulumPlaced) return { text: 'Đồng hồ đã có quả lắc — chỉnh kim khớp với giờ ghi trên tờ giấy nhắc bên cạnh!', target: null };
      if (inv.includes('qua_lac')) return { text: 'Lắp quả lắc hoàn chỉnh vào hốc trống của đồng hồ cổ!', target: null };
      if (!f.gotRod) {
        if (!f.pipesBoxOpen) return { text: 'Đếm số đốt chiều cao của 3 Ống Sáo Đồng treo trên tường để chỉnh thanh trượt tủ linh kiện!', target: null };
        return { text: 'Kiểm tra món linh kiện nằm trong tủ vừa mở!', target: null };
      }
      if (!f.gotDisc) {
        if (!f.gearOiled) {
          if (!f.gotOil) return { text: 'Bánh răng lớn đang bị rỉ sét kẹt cứng — tìm chất bôi trơn quanh phòng!', target: null };
          return { text: 'Tra dầu nhờn vào bánh răng bị rỉ sét!', target: null };
        }
        return { text: 'Bánh răng vừa bung ra một chiếc đĩa đồng lấp lánh!', target: null };
      }
      return { text: 'Thử ghép hai bộ phận quả lắc lại với nhau trong Túi Đồ!', target: null };
    }
  },

  /* =====================================================================
     MÀN 15: ĐẠI TIỆC PHÁO HOA XÓM TRỌ (TRÙM CUỐI HOÀNH TRÁNG!)
     Chuỗi giải đa tầng kết tụ cả Vũ Trụ Xóm Trọ:
       1. Nhìn 4 lá cờ lễ hội trên cổng chào (🩴 - 🍌 - 🐔 - 🐷) -> mở Hộp Pháo Đỏ -> lấy Pháo Hoa Đỏ + Mảnh Mã "20"
       2. Nhặt Dép Hoàng Kim trên ghế VIP -> quăng bay Gà Kính Râm & Cục Shit đang ôm Pháo Xanh -> lấy Pháo Hoa Xanh + Mảnh Mã "00"
       3. Rung Chậu Mai Vàng bên phải rơi Kéo Vàng -> cắt ruy-băng Hộp Quà Khổng Lồ -> lấy Pháo Hoa Vàng + Pin Sấm Sét
       4. Ghép Mảnh Mã "20" + "00" = Tờ Mã "2000" (Kho Game 2000!)
       5. Lắp đủ 3 Quả Pháo (Đỏ, Xanh, Vàng) vào Bệ Phóng Trung Tâm -> mở Hộp Kích Nổ bằng mã 2-0-0-0 -> lắp Pin Sấm Sét -> KÍCH NỔ ĐẠI TIỆC PHÁO HOA!
     ===================================================================== */
  {
    id: 15,
    chapter: 3,
    icon: '🎆',
    title: 'Đại Tiệc Pháo Hoa 2000',
    subtitle: 'Quảng Trường Giao Thừa (Màn Cuối!)',
    sceneId: 'firework_finale',
    monkeyPos: { x: 112, y: 416, scale: 0.94 },
    monkeyWish: 'Huhu... Giao thừa tới nơi rồi mà Bệ Pháo Hoa chưa đủ 3 quả pháo & bộ kích nổ! Giúp tớ màn cuối nhé!',
    winPunchline: 'BÙM BÙM ĐOÀNG!! Cả bầu trời Xóm Trọ 2000 bừng sáng pháo hoa rực rỡ, Đại Gia Đình Khỉ nhảy múa tưng bừng! CHÚC MỪNG PHÁ ĐẢO 15 MÀN!!',
    initialFlags() {
      return {
        redBoxOpen: false,
        gotRedFw: false,
        gotVipDep: false,
        duoSlapped: false,
        gotBlueFw: false,
        treeShook: false,
        gotGoldScissors: false,
        giftCut: false,
        gotYellowFw: false,
        placedRed: false,
        placedBlue: false,
        placedYellow: false,
        detonatorOpen: false,
        batteryPlaced: false
      };
    },
    miniMonkeys: [
      { id: 'm15_1', x: 482, y: 72,  r: 22, label: 'Khỉ Con đỉnh cổng Kho Game 2000' },
      { id: 'm15_2', x: 215, y: 452, r: 22, label: 'Khỉ Con sau trống hội' },
      { id: 'm15_3', x: 892, y: 425, r: 22, label: 'Khỉ Con cạnh chậu mai vàng' }
    ],
    hotspots: [
      {
        id: 'monkey',
        x: 56, y: 325, w: 114, h: 145,
        onClick(ctx) {
          ctx.sfx('click');
          ctx.say(LEVELS[14].monkeyWish, 'info');
        }
      },
      {
        id: 'festival_flags',
        x: 248, y: 88, w: 468, h: 68,
        onClick(ctx) {
          ctx.sfx('click');
          ctx.say('🎊 4 lá cờ lễ hội giăng ngang Cổng Chào phía trên — nhớ thứ tự từ trái sang phải nhé!', 'info');
        }
      },
      {
        id: 'red_fw_box',
        x: 205, y: 295, w: 132, h: 112,
        onClick(ctx) {
          if (!ctx.f.redBoxOpen) {
            ctx.openPuzzle({
              type: 'symbols',
              ribbon: 'KÉT PHÁO HOA ĐỎ',
              title: '🧨 Khóa 4 Biểu Tượng Xóm Trọ',
              desc: 'Nhìn 4 lá cờ lễ hội giăng ngang Cổng Chào phía trên để xoay đúng thứ tự!',
              options: ['🩴', '🍌', '🐔', '🐷'],
              answer: [0, 1, 2, 3],
              onSolve() {
                ctx.f.redBoxOpen = true;
                ctx.sfx('unlock');
                ctx.burst(270, 348, 'MỞ KÉT!', '#ef4444');
                ctx.monkeyReact();
                ctx.say('🧨 Két bật mở lộ ra Pháo Hoa Đỏ và Mảnh Giấy Mã "20"!', 'good');
              }
            });
          } else if (!ctx.f.gotRedFw) {
            ctx.f.gotRedFw = true;
            ctx.take('phao_do', '🧨 Đã nhặt Pháo Hoa Đỏ và Mảnh Mã "20"!');
            ctx.addItemSilent('manh_ma_1');
          } else {
            ctx.sfx('click');
            ctx.say('Két pháo đỏ đã lấy sạch.', 'info');
          }
        }
      },
      {
        id: 'vip_dep',
        x: 342, y: 416, w: 86, h: 52,
        visible: f => !f.gotVipDep,
        onClick(ctx) {
          ctx.f.gotVipDep = true;
          ctx.take('dep_vang', '🩴 Nhặt được Dép Tông Lào Hoàng Kim bản giới hạn!');
        }
      },
      {
        id: 'chicken_poop_duo',
        x: 615, y: 222, w: 145, h: 120,
        onClick(ctx) {
          if (!ctx.f.duoSlapped) {
            if (ctx.held === 'dep_vang') {
              ctx.consume('dep_vang');
              ctx.f.duoSlapped = true;
              ctx.sfx('slap');
              ctx.burst(688, 275, 'SIÊU CHÁT!!', '#fde047');
              ctx.monkeyReact();
              ctx.say('🩴 Một phát Dép Hoàng Kim tiễn cả Gà Kính Râm lẫn Cục Shit chạy mất dép, rơi Pháo Hoa Xanh & Mảnh Mã "00"!', 'good');
            } else {
              ctx.sfx('wrong');
              ctx.say('🐔💩 Bộ đôi Gà Kính Râm & Cục Shit đang ôm khư khư Pháo Hoa Xanh! Kiếm Dép Hoàng Kim trị tụi nó!', 'warn');
            }
          } else if (!ctx.f.gotBlueFw) {
            ctx.f.gotBlueFw = true;
            ctx.take('phao_xanh', '🎆 Đã nhặt Pháo Hoa Xanh và Mảnh Mã "00"! (Thử ghép 2 mảnh mã trong Túi Đồ!)');
            ctx.addItemSilent('manh_ma_2');
          } else {
            ctx.sfx('click');
            ctx.say('Bộ đôi quậy phá đã cao chạy xa bay rồi!', 'info');
          }
        }
      },
      {
        id: 'apricot_tree',
        x: 785, y: 215, w: 128, h: 175,
        onClick(ctx) {
          if (!ctx.f.treeShook) {
            ctx.f.treeShook = true;
            ctx.sfx('click');
            ctx.burst(848, 285, 'RUNG CÂY!', '#facc15');
            ctx.say('🌼 Rung chậu Hoa Mai Vàng làm rơi ra chiếc Kéo Vàng lấp lánh!', 'good');
          } else if (!ctx.f.gotGoldScissors) {
            ctx.f.gotGoldScissors = true;
            ctx.take('keo_vang', '✂️ Nhặt được Kéo Vàng! Dùng cắt ruy-băng Hộp Quà Khổng Lồ đi!');
          } else {
            ctx.sfx('click');
            ctx.say('🌼 Chậu mai vàng nở rộ báo hiệu Tết về!', 'info');
          }
        }
      },
      {
        id: 'giant_gift',
        x: 685, y: 365, w: 145, h: 108,
        onClick(ctx) {
          if (!ctx.f.giftCut) {
            if (ctx.held === 'keo_vang') {
              ctx.consume('keo_vang');
              ctx.f.giftCut = true;
              ctx.sfx('slap');
              ctx.burst(758, 412, 'XOẸT! MỞ QUÀ!', '#f472b6');
              ctx.monkeyReact();
              ctx.say('🎁 Cắt ruy-băng mở Hộp Quà Khổng Lồ! Có Pháo Hoa Vàng & Pin Sấm Sét bên trong!', 'good');
            } else {
              ctx.sfx('wrong');
              ctx.say('🎁 Hộp Quà Khổng Lồ buộc ruy-băng chắc nịch! Tìm Kéo Vàng để cắt!', 'warn');
            }
          } else if (!ctx.f.gotYellowFw) {
            ctx.f.gotYellowFw = true;
            ctx.take('phao_vang', '✨ Đã nhặt Pháo Hoa Vàng và Pin Sấm Sét!');
            ctx.addItemSilent('pin_set');
          } else {
            ctx.sfx('click');
            ctx.say('Hộp quà khổng lồ đã mở xong!', 'info');
          }
        }
      },
      {
        id: 'firework_launcher',
        x: 405, y: 228, w: 180, h: 175,
        onClick(ctx) {
          if (ctx.held === 'phao_do') {
            ctx.consume('phao_do');
            ctx.f.placedRed = true;
            ctx.sfx('pickup');
            ctx.burst(452, 295, '+PHÁO ĐỎ!', '#ef4444');
            ctx.monkeyReact();
            ctx.say('🧨 Đã nạp Pháo Hoa Đỏ vào ống #1!', 'good');
          } else if (ctx.held === 'phao_xanh') {
            ctx.consume('phao_xanh');
            ctx.f.placedBlue = true;
            ctx.sfx('pickup');
            ctx.burst(495, 295, '+PHÁO XANH!', '#38bdf8');
            ctx.monkeyReact();
            ctx.say('🎆 Đã nạp Pháo Hoa Xanh vào ống #2!', 'good');
          } else if (ctx.held === 'phao_vang') {
            ctx.consume('phao_vang');
            ctx.f.placedYellow = true;
            ctx.sfx('pickup');
            ctx.burst(538, 295, '+PHÁO VÀNG!', '#fde047');
            ctx.monkeyReact();
            ctx.say('✨ Đã nạp Pháo Hoa Vàng vào ống #3!', 'good');
          } else {
            const c = (ctx.f.placedRed ? 1 : 0) + (ctx.f.placedBlue ? 1 : 0) + (ctx.f.placedYellow ? 1 : 0);
            ctx.sfx('click');
            if (c < 3) {
              ctx.say('🎆 Bệ Phóng Pháo Hoa mới nạp ' + c + '/3 quả (cần đủ Đỏ, Xanh, Vàng)!', 'info');
            } else {
              ctx.say('🔥 Đã nạp đủ 3/3 quả pháo! Giờ kích hoạt Hộp Kích Nổ ngay bên dưới bệ phóng!', 'good');
            }
          }
        }
      },
      {
        id: 'detonator_box',
        x: 448, y: 405, w: 155, h: 82,
        onClick(ctx) {
          if (!ctx.f.detonatorOpen) {
            ctx.openPuzzle({
              type: 'digits',
              ribbon: 'HỘP KÍCH NỔ KHO GAME 2000',
              title: '🔐 Mật Mã 4 Số Năm Huyền Thoại',
              desc: 'Tìm và ghép các mảnh mật mã ẩn trong quảng trường để mở Hộp Kích Nổ 4 số!',
              colors: ['#ef4444', '#facc15', '#38bdf8', '#4ade80'],
              answer: [2, 0, 0, 0],
              onSolve() {
                ctx.f.detonatorOpen = true;
                ctx.sfx('unlock');
                ctx.burst(525, 442, 'MỞ KÍCH NỔ!', '#76ff03');
                ctx.monkeyReact();
                ctx.say('⚡ Hộp Kích Nổ đã mở nắp! Hãy lắp Pin Sấm Sét vào rồi bấm kích nổ!', 'good');
              }
            });
          } else if (!ctx.f.batteryPlaced) {
            if (ctx.held === 'pin_set') {
              ctx.consume('pin_set');
              ctx.f.batteryPlaced = true;
              ctx.sfx('pickup');
              ctx.burst(525, 435, 'NẠP PIN FULL!', '#fde047');
              ctx.monkeyReact();
              if (ctx.f.placedRed && ctx.f.placedBlue && ctx.f.placedYellow) {
                ctx.sfx('firework');
                ctx.win();
              } else {
                ctx.say('⚡ Đã lắp Pin Sấm Sét! Nạp nốt đủ 3 Quả Pháo lên Bệ Phóng rồi bấm Hộp Kích Nổ nhé!', 'good');
              }
            } else {
              ctx.sfx('wrong');
              ctx.say('⚡ Hộp Kích Nổ đang thiếu Pin Sấm Sét (lấy trong Hộp Quà Khổng Lồ)!', 'warn');
            }
          } else {
            if (ctx.f.placedRed && ctx.f.placedBlue && ctx.f.placedYellow) {
              ctx.sfx('firework');
              ctx.win();
            } else {
              ctx.sfx('wrong');
              ctx.say('🎆 Pin đã sẵn sàng, hãy nạp đủ 3 Quả Pháo (Đỏ, Xanh, Vàng) vào Bệ Phóng phía trên trước!', 'warn');
            }
          }
        }
      }
    ],
    getHint(f, inv) {
      if (f.placedRed && f.placedBlue && f.placedYellow && f.detonatorOpen && f.batteryPlaced) {
        return { text: 'Mọi thứ đã sẵn sàng — bấm nút khai hỏa đại tiệc pháo hoa ngay thôi!', target: null };
      }
      if (!f.placedRed) {
        if (inv.includes('phao_do')) return { text: 'Nạp ống pháo hoa vừa tìm được vào bệ phóng ở giữa!', target: null };
        if (!f.redBoxOpen) return { text: 'Két pháo đỏ cần mật mã 4 biểu tượng — ngước nhìn lên hàng cờ trên cổng chào!', target: null };
        return { text: 'Kiểm tra bên trong két pháo đỏ vừa mở khóa!', target: null };
      }
      if (!f.placedBlue) {
        if (inv.includes('phao_xanh')) return { text: 'Nạp tiếp ống pháo hoa xanh vào bệ phóng!', target: null };
        if (!f.duoSlapped) {
          if (!f.gotVipDep) return { text: 'Bộ đôi siêu quậy trên bục cần một "cú tát huyền thoại" — tìm vũ khí vàng gần sân khấu!', target: null };
          return { text: 'Dùng vũ khí vàng trong túi dẹp gọn bộ đôi đang chắn trên bục!', target: null };
        }
        return { text: 'Nhặt chiến lợi phẩm trên bục vừa dọn sạch!', target: null };
      }
      if (!f.placedYellow) {
        if (inv.includes('phao_vang')) return { text: 'Nạp nốt ống pháo hoa vàng vào bệ phóng!', target: null };
        if (!f.giftCut) {
          if (!f.gotGoldScissors) {
            return { text: 'Cần kéo để cắt ruy-băng hộp quà — thử lay nhẹ chậu mai vàng xem có gì rơi ra không!', target: null };
          }
          return { text: 'Dùng kéo cắt dây ruy-băng trên hộp quà khổng lồ!', target: null };
        }
        return { text: 'Lấy toàn bộ đồ bên trong hộp quà vừa mở!', target: null };
      }
      if (!f.detonatorOpen) return { text: 'Ghép 2 mảnh giấy mật mã trong Túi Đồ để tìm mã 4 số mở Hộp Kích Nổ!', target: null };
      if (!f.batteryPlaced) return { text: 'Lắp nguồn pin mạnh mẽ trong túi vào Hộp Kích Nổ!', target: null };
      return { text: 'Khai hỏa pháo hoa thôi!', target: null };
    }
  }
];
