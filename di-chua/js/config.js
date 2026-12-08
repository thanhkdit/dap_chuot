'use strict';

/* =======================================================================
   1. EXTENSIBLE TEMPLE DATA CONFIG (Cách A — NFR-07 Clean Data Model)
   Easy to add temples, areas, prayers, offerings, avatars & fortunes.
   ======================================================================= */
const TEMPLES = [
  {
    id: 'chua-binh-an',
    name: 'Chùa Bình An',
    short: '🏯 Sảnh Chính',
    skyTop: '#2ea8ff',
    skyMid: '#8ee0ff',
    skyBot: '#fff1b8',
    petalColor: '#f472b6',
    roofColor: '#d9381e',
    description: 'Sảnh chính rộng rãi với đầy đủ 4 ban thờ linh thiêng.'
  },
  {
    id: 'chua-duyen-lanh',
    name: 'Chùa Duyên Lành',
    short: '🌸 Cầu Duyên',
    skyTop: '#ff7eb3',
    skyMid: '#ffc2d9',
    skyBot: '#fff5d6',
    petalColor: '#fb7185',
    roofColor: '#be123c',
    description: 'Sân chùa hoa đào nở rộ, chuyên cầu nhân duyên tốt đẹp.'
  },
  {
    id: 'chua-khai-loc',
    name: 'Chùa Khai Lộc',
    short: '🪙 Tài Lộc',
    skyTop: '#f59e0b',
    skyMid: '#fde047',
    skyBot: '#fef9c3',
    petalColor: '#facc15',
    roofColor: '#b91c1c',
    description: 'Đèn lồng vàng rực rỡ, cầu tài lộc & công danh hanh thông.'
  }
];

// Normalized coordinates (nx, ny) inside courtyard world (0..1)
const TEMPLE_AREAS = [
  {
    id: 'tam-bao',
    name: 'Ban Tam Bảo',
    icon: '🏯',
    nx: 0.50,
    ny: 0.36,
    standNx: 0.50,
    standNy: 0.60,
    color: '#facc15',
    desc: 'Chính điện trang nghiêm — lễ Phật, cầu bình an, sức khỏe & phát nguyện.'
  },
  {
    id: 'cau-duyen',
    name: 'Ban Duyên Lành',
    icon: '🌸',
    nx: 0.17,
    ny: 0.46,
    standNx: 0.23,
    standNy: 0.65,
    color: '#f472b6',
    desc: 'Gốc đào đỏ thắm — cầu nhân duyên tốt đẹp, dâng hoa & thắp nến.'
  },
  {
    id: 'tai-loc',
    name: 'Ban Tài Lộc',
    icon: '🪙',
    nx: 0.83,
    ny: 0.46,
    standNx: 0.77,
    standNy: 0.65,
    color: '#fb923c',
    desc: 'Điện Khai Lộc — cầu tài, cầu lộc, công danh & dâng mâm ngũ quả.'
  },
  {
    id: 'sam-hoi',
    name: 'Lầu Chuông & Mõ',
    icon: '🔔',
    nx: 0.15,
    ny: 0.80,
    standNx: 0.29,
    standNy: 0.82,
    color: '#38bdf8',
    desc: 'Góc tĩnh tâm — đánh chuông, gõ mõ, sám hối & xin quẻ may mắn.'
  }
];

// Funny interactive 2000s courtyard props (clickable for comic reactions!)
const FUNNY_SIGN_TIPS = [
  '🪧 Nội quy #1: Gõ mõ nhẹ tay kẻo chú tiểu giật mình rơi kẹo!',
  '🪧 Nội quy #2: Cầu duyên nhớ hay ra ngoài giao lưu, ở lì trong phòng Tơ Hồng cũng chịu!',
  '🪧 Nội quy #3: Giữ dép cẩn thận ngoài cổng — không đổi dép mới lấy dép tổ ong!',
  '🪧 Nội quy #4: Cậu Vàng chỉ thích xúc xích, xin đừng cho ăn nhang!',
  '🪧 Nội quy #5: Cầu giàu xong nhớ bớt chốt đơn 0h nhé thí chủ!'
];

// All 8 Prayer Activities (FR-04.1 -> FR-04.8)
const PRAYER_ACTIVITIES = [
  {
    id: 'cau-duyen',
    name: 'Cầu Duyên',
    icon: '💕',
    areaId: 'cau-duyen',
    desc: 'Nhân duyên tốt đẹp, tình cảm thuận lợi',
    guide: 'Chắp tay hướng về Ban Duyên Lành, giữ lòng chân thành nghĩ về người thương hoặc nhân duyên tốt đẹp phía trước.',
    placeholder: 'Ví dụ: Cầu năm nay gặp được người hợp gu, thương nhau bền lâu...',
    comic: 'DUYÊN LÀNH!',
    fxColor: '#f472b6',
    blessings: [
      'Hoa đào khẽ rung! Chúc bạn sớm gặp người đồng điệu (nhớ hay ra ngoài giao lưu nha!).',
      'Tơ hồng đã kết! Chúc tình cảm ấm áp, vui vẻ và chân thành bên nhau.'
    ]
  },
  {
    id: 'cau-tai',
    name: 'Cầu Tài',
    icon: '💰',
    areaId: 'tai-loc',
    desc: 'Tài chính, công việc và kinh doanh thuận lợi',
    guide: 'Đứng trang nghiêm trước Ban Tài Lộc, tâm niệm làm ăn chân chính, chăm chỉ và sáng suốt.',
    placeholder: 'Ví dụ: Cầu công việc suôn sẻ, dự án hoàn thành tốt, tăng thu nhập...',
    comic: 'TÀI VÔ!',
    fxColor: '#facc15',
    blessings: [
      'Lộc vàng rạng rỡ! Chúc công việc hanh thông, ví dày vững chắc (nhớ bớt săn sale 0h!).',
      'Ánh đèn lộc tỏa sáng! Chúc kinh doanh thuận buồm xuôi gió, khách quý tìm đến.'
    ]
  },
  {
    id: 'cau-loc',
    name: 'Cầu Lộc',
    icon: '🍀',
    areaId: 'tai-loc',
    desc: 'May mắn, tài lộc và cơ hội tốt',
    guide: 'Hít sâu một hơi, mở lòng đón nhận những cơ hội mới và biết ơn những điều tốt đẹp đang có.',
    placeholder: 'Ví dụ: Cầu gặp nhiều may mắn, quý nhân phù trợ...',
    comic: 'LỘC TỚI!',
    fxColor: '#4ade80',
    blessings: [
      'Cỏ bốn lá bay phấp phới! Chúc cơ hội tốt tự tìm đến và mọi việc trơn tru.',
      'Lộc xuân gõ cửa! Chúc đi đâu cũng gặp người hiền, làm gì cũng thuận tay.'
    ]
  },
  {
    id: 'cau-binh-an',
    name: 'Cầu Bình An',
    icon: '🕊️',
    areaId: 'tam-bao',
    desc: 'Bình an cho bản thân và gia đình',
    guide: 'Hướng về Ban Tam Bảo, thả lỏng vai và gửi lời chúc bình an tới cha mẹ, gia đình và chính mình.',
    placeholder: 'Ví dụ: Cầu cả nhà luôn mạnh khỏe, đi đường bình an, tâm luôn nhẹ nhàng...',
    comic: 'BÌNH AN!',
    fxColor: '#38bdf8',
    blessings: [
      'Hào quang sen vàng dịu nhẹ! Chúc bạn và gia đình luôn bình an, êm ấm mỗi ngày.',
      'Gió mát sân chùa thổi qua! Mong mọi lo âu tan biến, lòng luôn an nhiên.'
    ]
  },
  {
    id: 'cau-suc-khoe',
    name: 'Cầu Sức Khỏe',
    icon: '🌿',
    areaId: 'tam-bao',
    desc: 'Sức khỏe dồi dào cho bản thân và người thân',
    guide: 'Gửi tâm niệm trân trọng cơ thể, chúc ông bà, cha mẹ và bản thân luôn khỏe mạnh, ăn ngon ngủ yên.',
    placeholder: 'Ví dụ: Cầu gia đình khỏe mạnh, ngủ đủ giấc, bớt thức khuya...',
    comic: 'KHỎE RE!',
    fxColor: '#34d399',
    blessings: [
      'Lá xanh căng tràn sức sống! Chúc cả nhà khỏe mạnh dẻo dai (nhớ uống đủ nước & ngủ sớm nha!).',
      'Năng lượng an lành lan tỏa! Chúc tinh thần sảng khoái, thân tâm khang kiện.'
    ]
  },
  {
    id: 'cau-cong-danh',
    name: 'Cầu Công Danh',
    icon: '🎓',
    areaId: 'tai-loc',
    desc: 'Học tập, thi cử và sự nghiệp thăng tiến',
    guide: 'Tĩnh tâm xác định mục tiêu học tập/sự nghiệp rõ ràng, kết hợp giữa nỗ lực bền bỉ và tâm trí sáng suốt.',
    placeholder: 'Ví dụ: Cầu kỳ thi đạt điểm cao, sự nghiệp vững bước tiến xa...',
    comic: 'ĐỖ ĐẠT!',
    fxColor: '#a78bfa',
    blessings: [
      'Trí tuệ khai mở! Chúc học đâu nhớ đó, thi cử tự tin, công danh rạng rỡ.',
      'Đèn sách tỏa sáng! Chúc mọi kế hoạch sự nghiệp đều bứt phá thành công.'
    ]
  },
  {
    id: 'sam-hoi',
    name: 'Sám Hối',
    icon: '🔔',
    areaId: 'sam-hoi',
    desc: 'Buông bỏ lỗi lầm, hướng thiện nhẹ lòng',
    guide: 'Nghe tiếng chuông chùa ngân vang, nhìn lại những điều chưa khéo trong quá khứ để sửa mình tốt hơn mỗi ngày.',
    placeholder: 'Ví dụ: Xin buông bỏ nóng giận, sống bao dung và tử tế hơn...',
    comic: 'NHẸ LÒNG!',
    fxColor: '#60a5fa',
    blessings: [
      'Tiếng chuông ngân sâu lắng! Biết nhận lỗi để sửa mình là bước đầu của sự an vui.',
      'Lòng nhẹ như mây trời! Chúc bạn luôn sáng suốt, hiền hòa và vững tâm.'
    ]
  },
  {
    id: 'phat-nguyen',
    name: 'Phát Nguyện',
    icon: '🪷',
    areaId: 'tam-bao',
    desc: 'Gửi lời phát nguyện sống thiện lành',
    guide: 'Khởi tâm làm một việc tử tế nhỏ hôm nay: giúp đỡ người xung quanh, nói lời ái ngữ hoặc giữ gìn môi trường.',
    placeholder: 'Ví dụ: Nguyện mỗi ngày nói lời tử tế và giúp đỡ ít nhất một người...',
    comic: 'THIỆN TÂM!',
    fxColor: '#fb7185',
    blessings: [
      'Hoa sen nở rộ giữa sân chùa! Một niệm lành khởi lên, phúc đức theo đó lớn dần.',
      'Lời phát nguyện đã được ghi nhận! Chúc bạn luôn giữ được ngọn lửa tử tế.'
    ]
  }
];

// All 6 Offering Rituals (FR-05)
const OFFERING_RITUALS = [
  {
    id: 'thap-huong',
    name: 'Thắp Hương',
    icon: '🪔',
    desc: 'Dâng 3 nén hương thơm lên lư đồng',
    guide: 'Châm hương nhẹ nhàng, cắm ngay ngắn vào lư hương và cúi đầu tưởng niệm.',
    comic: 'HƯƠNG THƠM!',
    fxColor: '#c084fc',
    merit: 5
  },
  {
    id: 'dang-hoa',
    name: 'Dâng Hoa',
    icon: '🪷',
    desc: 'Dâng bình hoa sen & hoa cúc tươi thắm',
    guide: 'Đặt lọ hoa tươi lên ban thờ với tấm lòng thanh khiết, thơm ngát.',
    comic: 'HOA TƯƠI!',
    fxColor: '#f472b6',
    merit: 5
  },
  {
    id: 'dang-trai-cay',
    name: 'Dâng Trái Cây',
    icon: '🍊',
    desc: 'Dâng mâm ngũ quả tròn đầy sung túc',
    guide: 'Đặt mâm trái cây tươi ngon lên ban thờ, bày tỏ lòng biết ơn.',
    comic: 'NGŨ QUẢ!',
    fxColor: '#fb923c',
    merit: 5
  },
  {
    id: 'dang-nuoc',
    name: 'Dâng Nước',
    icon: '🍵',
    desc: 'Dâng chén nước thanh tịnh mát lành',
    guide: 'Rót chén nước trong lành đặt lên ban thờ, mong tâm trí luôn trong trẻo.',
    comic: 'THANH TỊNH!',
    fxColor: '#38bdf8',
    merit: 4
  },
  {
    id: 'thap-nen',
    name: 'Thắp Nến',
    icon: '🕯️',
    desc: 'Thắp cặp nến đỏ soi sáng trí tuệ',
    guide: 'Thắp sáng đôi nến đỏ ấm áp, nguyện trí tuệ và niềm tin luôn rạng ngời.',
    comic: 'SÁNG RỰC!',
    fxColor: '#facc15',
    merit: 5
  },
  {
    id: 'le-phat',
    name: 'Lễ Phật',
    icon: '🙏',
    desc: 'Chắp tay cúi lạy thành kính',
    guide: 'Chắp tay ngang ngực, cúi đầu thành kính giữ hơi thở chậm rãi và an yên.',
    comic: 'THÀNH KÍNH!',
    fxColor: '#fde047',
    merit: 6
  }
];

// 6 Selectable 2000s Cartoon Pilgrim Avatars
const AVATARS = [
  {
    id: 'spiky-boy',
    name: 'Tóc Dựng',
    shirt: '#ff6b2b',
    accent: '#fde047',
    pants: '#2563eb',
    hairStyle: 'spiky',
    hairColor: '#1e293b',
    skin: '#ffdbac'
  },
  {
    id: 'ao-dai-pink',
    name: 'Áo Dài Hồng',
    shirt: '#f472b6',
    accent: '#fef08a',
    pants: '#ffffff',
    hairStyle: 'bun-bow',
    hairColor: '#1e293b',
    skin: '#ffe0bd'
  },
  {
    id: 'ao-lam-boy',
    name: 'Áo Lam Cận',
    shirt: '#64748b',
    accent: '#cbd5e1',
    pants: '#334155',
    hairStyle: 'neat-glasses',
    hairColor: '#1e293b',
    skin: '#ffdbac'
  },
  {
    id: 'non-la-kid',
    name: 'Bé Nón Lá',
    shirt: '#22c55e',
    accent: '#fef08a',
    pants: '#1e40af',
    hairStyle: 'non-la',
    hairColor: '#3b2416',
    skin: '#ffe0bd'
  },
  {
    id: 'ba-tu',
    name: 'Bà Tư',
    shirt: '#a855f7',
    accent: '#fde68a',
    pants: '#1e293b',
    hairStyle: 'granny-bun',
    hairColor: '#64748b',
    skin: '#f8cfa0'
  },
  {
    id: 'chu-tieu',
    name: 'Chú Tiểu',
    shirt: '#b45309',
    accent: '#fde68a',
    pants: '#78350f',
    hairStyle: 'monk',
    hairColor: '#1e293b',
    skin: '#ffe0bd'
  }
];

const RANDOM_NAME_PREFIXES = [
  'Khách hành hương', 'Tâm An', 'Thiện Duyên', 'Bình Yên',
  'Phúc Lộc', 'An Nhiên', 'Minh Tâm', 'Thanh Tịnh',
  'Hữu Duyên', 'Cát Tường', 'Xuân Phúc', 'Tịnh Tâm'
];

const FORTUNES = [
  { rank: '🌟 QUẺ SỐ 01 — THƯỢNG THƯỢNG', poem: 'Mây tan nắng rạng giữa sân đình,\nChăm làm giữ thiện ắt hiển vinh.\nViệc khó mấy hôm rồi cũng gỡ,\nQuý nhân ngay cạnh chẳng đâu xa!' },
  { rank: '🌸 QUẺ SỐ 08 — ĐẠI CÁT DUYÊN LÀNH', poem: 'Đào hồng hé nụ đón xuân sang,\nGặp gỡ người hiền dạ hân hoan.\nCứ cười thật tươi bước ra ngõ,\nNhân duyên tốt đẹp tự tìm tới!' },
  { rank: '🪙 QUẺ SỐ 16 — TÀI LỘC HANH THÔNG', poem: 'Nước chảy chỗ trũng lộc về nhà,\nLàm ăn ngay thẳng phúc nở hoa.\nNhớ giữ túi tiền đừng vung vãi,\nCuối tháng nhìn số vẫn cười khà!' },
  { rank: '🌿 QUẺ SỐ 24 — THÂN TÂM AN LẠC', poem: 'Chuông chùa ngân nhẹ gió đưa hương,\nNgủ sớm ăn ngon khỏe mọi đường.\nChuyện cũ cho qua lòng nhẹ tênh,\nMỗi ngày thức dậy thấy yêu đời!' },
  { rank: '🎓 QUẺ SỐ 33 — TRÍ TUỆ KHAI SÁNG', poem: 'Đèn sáng canh khuya chữ khắc sâu,\nKiên trì bền chí chẳng lo âu.\nThi cử công danh đều vững bước,\nBứt phá ngoạn mục đón tin vui!' },
  { rank: '🍀 QUẺ SỐ 68 — PHÚC LỘC SONG TOÀN', poem: 'Chim hót đầu cành báo tin lành,\nViệc tưởng dở dang hóa trọn thành.\nGiữ lòng tử tế trao đi trước,\nMay mắn quay về gấp bội phần!' },
  { rank: '🔔 QUẺ SỐ 79 — TRUNG CÁT BỀN LÂU', poem: 'Chậm mà chắc chắn khỏi vội vàng,\nTừng bước an yên mới vững vàng.\nHôm nay thong thả làm điều tốt,\nNgày mai trái ngọt tự đầy tay!' }
];

const SESSION_STORAGE_KEY = 'kg2000_dichua_session_v1';
const PEER_PREFIX = 'kg2000-dichua-v1-';
