'use strict';

/* =========================================================================
   GAME CONFIGURATION — THÁNH ĂN XIN XÓM TRỌ
   Virtual stage coordinate system (1000x560), tools, 12 gags, ranks & NPCs.
   ========================================================================= */
const CFG = {
  STAGE_W: 1000,
  STAGE_H: 560,
  SIDEWALK_TOP: 332,
  CURB_Y: 432,
  ROAD_Y: 446,

  // Beggar home spot
  BEGGAR_X: 462,
  BEGGAR_Y: 392,

  // Begging bowl & large clear QR cardboard sign home positions
  BOWL_X: 374,
  BOWL_Y: 410,
  QR_SIGN_X: 646,
  QR_SIGN_Y: 344,

  // Interactive scene objects home coordinates
  BUCKET_HOME_X: 148,
  BUCKET_HOME_Y: 402,
  POOP_HOME_X: 850,
  POOP_HOME_Y: 414,
  TRASH_X: 912,
  TRASH_Y: 356,
  SPEAKER_X: 248,
  SPEAKER_Y: 350,
  BREAKER_X: 786,
  BREAKER_Y: 256,
  SUN_X: 118,
  SUN_Y: 82,
  STORM_CLOUD_HOME_X: 830,
  STORM_CLOUD_HOME_Y: 88,

  MAX_PARTICLES: 140,
  MAX_POPUPS: 32,
  MAX_STARBURSTS: 10,
  MAX_PROJECTILES: 18,
  MAX_NPCS: 7,
  STORAGE_KEY: 'an_xin_xom_tro_v1',

  TOOLS: {
    hand:    { id: 'hand',    icon: '✋', name: 'Kéo / Chạm', hint: 'Kéo Xô Nước, Mây, Shit hoặc chạm mọi đồ vật!' },
    punch:   { id: 'punch',   icon: '🥊', name: 'Đấm Bốc',   hint: 'Click/chạm vào Thánh Ăn Xin hoặc NPC để tung cú đấm!' },
    kick:    { id: 'kick',    icon: '🦶', name: 'Đá Bay',    hint: 'Tung cú đá xoay văng cực lực — đá bay tên trộm!' },
    slipper: { id: 'slipper', icon: '🩴', name: 'Phi Dép',   hint: 'Ném Dép Tông Lào màu vàng xoay vù vù!' },
    money:   { id: 'money',   icon: '💸', name: 'Thả Tiền',  hint: 'Click bất kỳ đâu để rải tiền cho Thánh Ăn Xin nhào chụp!' },
    noodle:  { id: 'noodle',  icon: '🍜', name: 'Mì Tôm',    hint: 'Quăng hộp Mì Tôm Hảo Hảo hồi sức sung mãn!' },
    qrwave:  { id: 'qrwave',  icon: '📱', name: 'Vẫy QR',    hint: 'Click sân để vẫy mã VietQR dụ đại gia chuyển khoản!' }
  },

  RANKS: [
    { minMoney: 0,       minChaos: 0,    short: 'Ngồi Bệt',     full: 'Tập Sự Ngồi Bệt' },
    { minMoney: 100000,  minChaos: 120,  short: 'Xin 4.0',      full: 'Ăn Xin Thời 4.0' },
    { minMoney: 400000,  minChaos: 350,  short: 'Idol Vỉa Hè',  full: 'Idol Vỉa Hè Triệu View' },
    { minMoney: 1000000, minChaos: 700,  short: 'Chủ Tịch Ẩn',  full: 'Chủ Tịch Giả Nghèo Thử Lòng' },
    { minMoney: 2500000, minChaos: 1300, short: 'Thánh VietQR', full: 'Huyền Thoại Quét VietQR' }
  ],

  GAGS: [
    {
      id: 'bucket_pour',
      icon: '🪣',
      title: 'Tắm Mát Mùa Hè',
      desc: 'Kéo xô nước đá dội ướt nhẹp Thánh Ăn Xin (kèm cá vàng!).'
    },
    {
      id: 'punch_combo',
      icon: '🥊',
      title: 'Ăn Hành Liên Hoàn',
      desc: 'Dùng Đấm Bốc hoặc Đá Bay giã liên tiếp 5 cú vào Thánh Ăn Xin.'
    },
    {
      id: 'xray_breaker',
      icon: '⚡',
      title: 'Giật Lộ Xương X-Ray',
      desc: 'Gạt hộp cầu dao trên cột điện cho Thánh Ăn Xin sáng rực khung xương!'
    },
    {
      id: 'storm_strike',
      icon: '🌩️',
      title: 'Trời Đánh Tránh Bữa Ăn',
      desc: 'Kéo đám mây dông đen lại đúng trên đầu Thánh Ăn Xin gọi sét!'
    },
    {
      id: 'pigeon_bomb',
      icon: '🐦',
      title: 'Quà Từ Bầu Trời',
      desc: 'Chạm chim bồ câu đậu trên dây điện thả "bom trắng" trúng đầu!'
    },
    {
      id: 'qr_scan',
      icon: '📱',
      title: 'Ting Ting TPBank!',
      desc: 'Để đại gia quét tấm bìa VietQR (hoặc bấm Soi QR Giả Bộ Chuyển Khoản).'
    },
    {
      id: 'speaker_dance',
      icon: '📻',
      title: 'Quẩy Loa Kẹo Kéo',
      desc: 'Bật loa kẹo kéo cho Thánh Ăn Xin bật dậy nhảy vinahouse hút tiền!'
    },
    {
      id: 'thief_busted',
      icon: '🥷',
      title: 'Bắt Sống Tên Trộm',
      desc: 'Đấm, đá, phi dép hoặc dội nước cản tên trộm định cuỗm bát tiền!'
    },
    {
      id: 'poop_trap',
      icon: '💩',
      title: 'Cạm Bẫy Mùi Hương',
      desc: 'Kéo Cục Shit bốc mùi thả lên đầu Thánh Ăn Xin hoặc gài NPC trượt té!'
    },
    {
      id: 'noodle_feast',
      icon: '🍜',
      title: 'Cứu Đói Hảo Hảo',
      desc: 'Quăng hộp mì tôm cho Thánh Ăn Xin chén sạch bách hồi sinh!'
    },
    {
      id: 'dog_chaos',
      icon: '🐕',
      title: 'Cậu Vàng Nổi Quạu',
      desc: 'Chọc Cậu Vàng đang đi ngang khiến nó rượt Thánh Ăn Xin chạy té khói!'
    },
    {
      id: 'viral_livestream',
      icon: '🤳',
      title: 'Hotgirl Triệu View',
      desc: 'Khiến Hotgirl TikToker dừng lại livestream cảnh tấu hài của Thánh Ăn Xin!'
    }
  ],

  BEGGAR_QUIPS: {
    idle: [
      'Cô bác ơi cho 5k ăn gói mì tôm...',
      'Cuối tháng rồi, lương chưa về hu hu!',
      'Không có tiền mặt thì quét QR TPBank ạ!',
      'Ai tốt bụng em chúc sớm trúng Vietlott!',
      'Mới mùng 5 mà ví em đã thủng đáy...',
      'Bụng kêu ọc ọc từ sáng tới giờ huhu!'
    ],
    punched: [
      'Á Á!! Sao tự nhiên đấm em?!',
      'Bố ơi cứu con!! Bay mất răng cửa rồi!',
      'Trời ơi ăn xin cũng không yên thân!',
      'Đừng đánh mặt, còn để quay TikTok!',
      'Hự!! Đấm nhẹ thôi em xin lỗi!'
    ],
    kicked: [
      'Á ĐÙ!! Đá bay khỏi tấm chiếu luôn!',
      'Ơ kìa anh ơi giày anh dính đất!',
      'Bay như siêu nhân vậy trời ơi!!'
    ],
    soaked: [
      'LẠNH QUÁ!! Ai dội nước đá vậy trời?!',
      'Ôi con cá vàng nó chui vào cổ áo em!!',
      'Ướt hết cả tấm bìa QR rồi huhu!',
      'Hắt xì!! Mai nghỉ ăn xin 1 hôm cảm lạnh!'
    ],
    electrocuted: [
      'TÊ TÁI CẢ TÂM HỒN!! 220V!!',
      'Tóc em thành kiểu Afro luôn rồi!!',
      'Khét lẹt mùi thịt nướng... khụ khụ!'
    ],
    stinky: [
      'OẶC!! MÙI GÌ THÚI QUẮC VẬY TRỜI?!',
      'Tránh xa em ra mấy con ruồi kia!!',
      'Thôi xong khách chạy hết rồi huhu!'
    ],
    dancing: [
      'LÊN NHẠC!! Quẩy lên cô bác ơi!!',
      'Nhảy hay nhớ quét QR ủng hộ em nha!',
      'Vinahouse xóm trọ đỉnh chóp!!'
    ],
    rich_flex: [
      'TING TING!! +500K TPBank về ví rồi!!',
      'Tối nay ăn phở 2 trứng trần luôn!!',
      'Cảm ơn đại gia! Mãi yêu mãi đỉnh!!'
    ],
    bird_pooped: [
      'Ơ... nước gì ấm ấm trên đầu thế?!',
      'Con bồ câu kia!! Tới số với tao!!',
      'Hôm nay chắc trúng số... xui!!'
    ],
    eating: [
      'Ngon quá!! Hảo Hảo tôm chua cay!!',
      'Húp sạch nước cốt luôn, ợ... đã quá!',
      'Cảm ơn hảo tâm! Em có sức xin tiếp rồi!'
    ],
    dog_chased: [
      'Á Á CẬU VÀNG!! Tha cho cái quần em!!',
      'Chạy thôi!! Đừng cắn mông tao!!'
    ],
    sleeping: [
      'Khò... khò... mơ thấy Ting Ting 10 triệu...',
      'Zzz... bát đầy vàng... zzz...'
    ]
  },

  NPC_TYPES: [
    {
      id: 'rich_guy',
      name: 'Đại Gia 4.0',
      weight: 22,
      speed: [76, 98],
      coat: '#1e293b',
      shirt: '#ffffff',
      pants: '#0f172a',
      hair: '#1e293b',
      skin: '#ffdbac',
      donateChance: 0.72,
      qrChance: 0.85,
      amounts: [50000, 100000, 200000, 500000],
      lines: ['Để anh quét QR TPBank cho nhanh!', 'Ting ting nhé chú em!', 'Nhìn tội quá, bắn cho vài trăm k!']
    },
    {
      id: 'auntie',
      name: 'Cô Ba Hàng Xóm',
      weight: 20,
      speed: [62, 80],
      coat: '#ec4899',
      shirt: '#fbcfe8',
      pants: '#3b0764',
      hair: '#292524',
      skin: '#fed7aa',
      donateChance: 0.55,
      qrChance: 0.12,
      amounts: [5000, 10000, 20000],
      lines: ['Thanh niên trai tráng chịu khó đi làm đi cháu!', 'Cầm 10k mua ổ bánh mì đi con!', 'Cái xóm này ồn ào ghê!']
    },
    {
      id: 'student',
      name: 'Sinh Viên Cuối Tháng',
      weight: 18,
      speed: [82, 108],
      coat: '#38bdf8',
      shirt: '#f8fafc',
      pants: '#1e3a8a',
      hair: '#1e293b',
      skin: '#ffdbac',
      donateChance: 0.35,
      qrChance: 0.25,
      amounts: [2000, 5000],
      lines: ['Em cũng còn đúng 15k ăn tới cuối tuần anh ơi!', 'Thôi góp anh 2k lấy hên qua môn!', 'Ủa anh có QR TPBank luôn xịn dữ!']
    },
    {
      id: 'tiktoker',
      name: 'Hotgirl TikToker',
      weight: 14,
      speed: [72, 92],
      coat: '#a855f7',
      shirt: '#fef08a',
      pants: '#1e1b4b',
      hair: '#7c2d12',
      skin: '#ffe4c4',
      donateChance: 0.65,
      qrChance: 0.75,
      amounts: [50000, 100000],
      lines: ['Hello cả nhà yêu! Xem anh ăn xin xóm trọ nè!', 'OMG viral triệu view luôn mọi người ơi!!', 'Donate 100k qua QR nha idol!']
    },
    {
      id: 'shipper',
      name: 'Anh Shipper Công Nghệ',
      weight: 14,
      speed: [115, 145],
      coat: '#22c55e',
      shirt: '#16a34a',
      pants: '#1e293b',
      hair: '#0f172a',
      skin: '#f5cba7',
      donateChance: 0.48,
      qrChance: 0.3,
      amounts: [10000, 20000],
      lines: ['Khách bom hàng, cho anh ly trà đá luôn nè!', 'Chúc chú em đông khách nha!', 'Đang vội giao đơn, gửi 20k!']
    },
    {
      id: 'thief',
      name: 'Tên Trộm Bát Tiền',
      weight: 12,
      speed: [88, 112],
      coat: '#334155',
      shirt: '#f8fafc',
      pants: '#0f172a',
      hair: '#0f172a',
      skin: '#f3d1b0',
      donateChance: 0,
      qrChance: 0,
      amounts: [0],
      lines: ['Hehe bát nhiều tiền thế, xin nhẹ cái!', 'Nhanh tay lẹ mắt không ai thấy đâu!']
    },
    {
      id: 'officer',
      name: 'Chú Dân Phòng',
      weight: 9,
      speed: [68, 84],
      coat: '#2563eb',
      shirt: '#93c5fd',
      pants: '#172554',
      hair: '#1e293b',
      skin: '#f5cba7',
      donateChance: 0.15,
      qrChance: 0,
      amounts: [5000],
      lines: ['TOÉT TOÉT! Tắt loa kẹo kéo đi nhé!', 'Ngồi gọn vào lề đường không tắc phố!']
    },
    {
      id: 'dog',
      name: 'Cậu Vàng Xóm Trọ',
      weight: 10,
      speed: [98, 128],
      coat: '#f59e0b',
      shirt: '#fde68a',
      pants: '#d97706',
      hair: '#92400e',
      skin: '#f59e0b',
      donateChance: 0,
      qrChance: 0,
      amounts: [0],
      lines: ['Gâu gâu!! 🦴', 'Ẳng ẳng!!']
    }
  ]
};
