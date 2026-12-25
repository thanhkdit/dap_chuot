'use strict';

/* =========================================================================
   CONFIGURATION — CHÚ KHỈ BUỒN XÓM TRỌ (MONKEY GO HAPPY)
   Logical canvas 960×540, Monkey Skins, Hats, Chapters, Items & Recipes.
   ========================================================================= */

const STAGE_W = 960;
const STAGE_H = 540;
const STORAGE_KEY = 'kg2000_chu_khi_buon_v1';

const CHAPTERS = [
  { id: 1, title: 'Chương 1: Xóm Trọ Tuổi Thơ (Màn 1–5)',   badge: '🏘️ Nhập Môn Vui Nhộn' },
  { id: 2, title: 'Chương 2: Phiêu Lưu Kỳ Thú (Màn 6–10)',  badge: '🗺️ Giải Mật Mã' },
  { id: 3, title: 'Chương 3: Thử Thách Siêu Não (Màn 11–15)', badge: '🧠 Đa Tầng Cực Cuốn' }
];

const MONKEY_SKINS = [
  { id: 'classic', name: 'Khỉ Nâu Xóm Trọ', icon: '🐵', fur: '#92400e', furDark: '#6c2d09', belly: '#fde68a', blush: '#fb7185', accent: null },
  { id: 'pink',    name: 'Khỉ Nơ Hồng',     icon: '🎀', fur: '#b45309', furDark: '#78350f', belly: '#fef3c7', blush: '#f472b6', accent: 'bow' },
  { id: 'elder',   name: 'Khỉ Cụ Râu Bạc',  icon: '🧔', fur: '#57534e', furDark: '#292524', belly: '#e7e5e4', blush: '#fca5a5', accent: 'beard' },
  { id: 'hero',    name: 'Khỉ Siêu Nhân',   icon: '🦸', fur: '#d97706', furDark: '#92400e', belly: '#fef08a', blush: '#fb7185', accent: 'cape' }
];

const MONKEY_HATS = [
  { id: 'nonla',  name: 'Nón Lá VN',      icon: '👒' },
  { id: 'mucoi',  name: 'Mũ Cối Xóm Trọ', icon: '🪖' },
  { id: 'crown',  name: 'Vương Miện',     icon: '👑' },
  { id: 'helmet', name: 'Mũ Bảo Hiểm',    icon: '⛑️' },
  { id: 'shades', name: 'Kính Râm Ngầu',  icon: '🕶️' },
  { id: 'none',   name: 'Đầu Trần',       icon: '✨' }
];

/* Complete catalog of collectible & crafted inventory items across all 15 levels */
const ITEMS = {
  // Màn 1: Nải Chuối Trên Cây
  dep_lao:       { id: 'dep_lao',       name: 'Dép Tông Lào',     icon: '🩴', desc: 'Vũ khí tối thượng xóm trọ!' },
  gay_tre:       { id: 'gay_tre',       name: 'Gậy Tre Ngắn',     icon: '🎋', desc: 'Hơi ngắn, cần nối thêm dây móc.' },
  day_thung:     { id: 'day_thung',     name: 'Móc Dây Thừng',    icon: '🪢', desc: 'Buộc vào gậy tre là thành gậy khều!' },
  gay_moc:       { id: 'gay_moc',       name: 'Gậy Móc Chuối',    icon: '🪝', desc: 'Dài miên man, khều chuối chuẩn đét!' },
  nai_chuoi:     { id: 'nai_chuoi',     name: 'Nải Chuối Vàng',   icon: '🍌', desc: 'Thơm lừng chín mọng, đưa cho Chú Khỉ ngay!' },

  // Màn 2: Hòm Quà Bà Tư
  binh_tuoi:     { id: 'binh_tuoi',     name: 'Bình Tưới Nước',   icon: '🚿', desc: 'Tưới cho chậu hoa héo bên cạnh.' },
  chong_chong:   { id: 'chong_chong',   name: 'Chong Chóng Màu',  icon: '🪅', desc: 'Quay vù vù cầu vồng, đưa cho Chú Khỉ!' },

  // Màn 3: Cuộc Giải Cứu Bóng Bay
  bong_xep:      { id: 'bong_xep',      name: 'Bóng Bay Xẹp',     icon: '🎈', desc: 'Cần tìm bơm xe đạp để thổi căng lên.' },
  xuc_xich:      { id: 'xuc_xich',      name: 'Khúc Xúc Xích',    icon: '🌭', desc: 'Thơm phức! Cậu Vàng mê món này lắm.' },
  chia_dong:     { id: 'chia_dong',     name: 'Chìa Khóa Đồng',   icon: '🔑', desc: 'Mở dây xích khóa cái bơm xe đạp.' },
  bong_cang:     { id: 'bong_cang',     name: 'Bóng Bay Cười',    icon: '🎈', desc: 'Căng tròn bay phấp phới, đưa cho Chú Khỉ!' },

  // Màn 4: Heo Đất Trốn Tìm
  pho_mai:       { id: 'pho_mai',       name: 'Miếng Phô Mai',    icon: '🧀', desc: 'Nhử chú chuột nhắt ra khỏi hang.' },
  xu_1:          { id: 'xu_1',          name: 'Đồng Xu #1',       icon: '🪙', desc: 'Bỏ vào lưng chú Heo Đất béo ú!' },
  xu_2:          { id: 'xu_2',          name: 'Đồng Xu #2',       icon: '🪙', desc: 'Bỏ vào lưng chú Heo Đất béo ú!' },
  xu_3:          { id: 'xu_3',          name: 'Đồng Xu #3',       icon: '🪙', desc: 'Bỏ vào lưng chú Heo Đất béo ú!' },

  // Màn 5: Đèn Ông Sao Trung Thu
  nen_do:        { id: 'nen_do',        name: 'Cây Nến Đỏ',       icon: '🕯️', desc: 'Chưa châm lửa, cần tìm hộp diêm.' },
  hop_diem:      { id: 'hop_diem',      name: 'Hộp Diêm Khô',     icon: '🔥', desc: 'Quẹt châm lửa cho cây nến đỏ!' },
  nen_chay:      { id: 'nen_chay',      name: 'Nến Đang Cháy',    icon: '🕯️', desc: 'Đặt vào trong Đèn Ông Sao ngay!' },

  // Màn 6: Cánh Cổng Đền Cổ Rừng Chuối
  dao_da:        { id: 'dao_da',        name: 'Mảnh Đá Sắc',      icon: '🪨', desc: 'Cắt đám dây leo rậm bên trái.' },
  qua_dua:       { id: 'qua_dua',       name: 'Quả Dừa Nặng',     icon: '🥥', desc: 'Ném rung cái chuông đá trên cao!' },
  ngoc_do:       { id: 'ngoc_do',       name: 'Ngọc Lửa Đỏ',      icon: '♦️', desc: 'Lắp vào hốc Đỏ trên Tượng Khỉ Đá.' },
  ngoc_luc:      { id: 'ngoc_luc',      name: 'Ngọc Lục Bảo',     icon: '💚', desc: 'Lắp vào hốc Xanh Lá trên Tượng Khỉ Đá.' },
  ngoc_lam:      { id: 'ngoc_lam',      name: 'Ngọc Lam Biển',    icon: '💎', desc: 'Lắp vào hốc Xanh Dương trên Tượng Khỉ Đá.' },
  vuong_mien:    { id: 'vuong_mien',    name: 'Vương Miện Chuối', icon: '👑', desc: 'Báu vật Đền Chuối! Đưa cho Chú Khỉ đội!' },

  // Màn 7: Tiệm Trà Sữa Mất Công Thức
  sua_tuoi:      { id: 'sua_tuoi',      name: 'Bình Sữa Tươi',    icon: '🥛', desc: 'Rót vào ly trà sữa sau lớp trà đen.' },
  tran_chau:     { id: 'tran_chau',     name: 'Hũ Trân Châu Đen', icon: '⚫', desc: 'Topping dẻo dai cho ly trà sữa!' },
  kem_cheese:    { id: 'kem_cheese',    name: 'Kem Cheese Béo',   icon: '🧁', desc: 'Lớp kem béo mặn phủ trên cùng ly.' },
  tra_sua_full:  { id: 'tra_sua_full',  name: 'Trà Sữa Full Top', icon: '🧋', desc: 'Thơm béo cực phẩm! Đưa cho Chú Khỉ!' },

  // Màn 8: Ổ Điện Tê Tái & Thanh Niên Tóc Dựng
  tua_vit:       { id: 'tua_vit',       name: 'Tua-Vít Vàng',     icon: '🪛', desc: 'Tháo ốc nắp hộp cầu dao trên cột điện.' },
  kim_dien:      { id: 'kim_dien',      name: 'Kìm Cách Điện',    icon: '✂️', desc: 'Dùng cắt dây bên trong hộp cầu dao!' },

  // Màn 9: Con Tàu Cướp Biển Bãi Cát
  chai_nut:      { id: 'chai_nut',      name: 'Chai Có Nút Bần',  icon: '🍾', desc: 'Bên trong có cuộn giấy! Cần đồ khui.' },
  banh_quy:      { id: 'banh_quy',      name: 'Bánh Quy Bơ',      icon: '🍪', desc: 'Món khoái khẩu của con Vẹt Cướp Biển!' },
  do_khui:       { id: 'do_khui',       name: 'Đồ Khui Nút Bần',  icon: '🗜️', desc: 'Ghép với chai thủy tinh để mở nút!' },
  ban_do:        { id: 'ban_do',        name: 'Bản Đồ Dấu X',     icon: '🗺️', desc: 'Chỉ rõ dấu X dưới cây dừa & mã rương ⚓-💀-👑!' },
  xeng_go:       { id: 'xeng_go',       name: 'Xẻng Đào Cát',     icon: '⛏️', desc: 'Đào chỗ dấu X trên bãi cát!' },

  // Màn 10: Phòng Thí Nghiệm Phù Thủy
  long_cu:       { id: 'long_cu',       name: 'Lông Cú Vàng',     icon: '🪶', desc: 'Nguyên liệu #1 thả vào vạc phép.' },
  nam_sang:      { id: 'nam_sang',      name: 'Nấm Phát Sáng',    icon: '🍄', desc: 'Nguyên liệu #2 thả vào vạc phép.' },
  pha_le:        { id: 'pha_le',        name: 'Pha Lê Trăng',     icon: '🔮', desc: 'Nguyên liệu #3 thả vào vạc phép.' },
  dua_phep:      { id: 'dua_phep',      name: 'Đũa Phép Sao',     icon: '🪄', desc: 'Khuấy vạc sau khi đủ 3 nguyên liệu!' },
  thuoc_cuoi:    { id: 'thuoc_cuoi',    name: 'Lọ Thuốc Cười',    icon: '🧪', desc: 'Đưa Chú Khỉ uống là cười lăn lộn!' },

  // Màn 11: Trạm Không Gian Sao Hỏa
  khan_lau:      { id: 'khan_lau',      name: 'Khăn Lau Kính',    icon: '🧻', desc: 'Lau sạch lớp bụi mù trên cửa sổ tàu vũ trụ.' },
  loi_nang_luong:{ id: 'loi_nang_luong',name: 'Lõi Năng Lượng',   icon: '🔋', desc: 'Lắp vào khe nguồn bảng điều khiển tên lửa.' },
  nuoc_xanh:     { id: 'nuoc_xanh',     name: 'Nước Ép Xanh Lục', icon: '🧃', desc: 'Đưa cho anh Người Ngoài Hành Tinh 3 mắt!' },
  the_tu:        { id: 'the_tu',        name: 'Thẻ Từ Phi Hành',  icon: '💳', desc: 'Quẹt vào khe thẻ của bảng điều khiển tên lửa!' },

  // Màn 12: Cỗ Máy Bánh Kem Sinh Nhật
  gang_tay:      { id: 'gang_tay',      name: 'Găng Tay Bếp',     icon: '🧤', desc: 'Chống nóng! Gắp bánh răng trong lò nướng.' },
  banh_rang:     { id: 'banh_rang',     name: 'Bánh Răng Vàng',   icon: '⚙️', desc: 'Lắp vào hộp số bên hông máy làm bánh.' },
  keo_cat:       { id: 'keo_cat',       name: 'Kéo Cắt Dây',      icon: '✂️', desc: 'Cắt dây buộc bao tải hạt ngô.' },
  hat_ngo:       { id: 'hat_ngo',       name: 'Hạt Ngô Vàng',     icon: '🌽', desc: 'Cho cô Gà Mái Đeo Nơ ăn!' },
  trung_vang:    { id: 'trung_vang',    name: 'Trứng Gà Vàng',    icon: '🥚', desc: 'Thả vào phễu nguyên liệu máy làm bánh!' },

  // Màn 13: Ngôi Nhà Ma Ám Hài Hước
  choi_bay:      { id: 'choi_bay',      name: 'Chổi Phù Thủy',    icon: '🧹', desc: 'Quét sạch mạng nhện che quả bí ngô #3.' },
  duoc_lua:      { id: 'duoc_lua',      name: 'Ngọn Đuốc Lửa',    icon: '🔥', desc: 'Châm lửa thắp sáng cả 3 quả bí ngô!' },
  chia_dau_lau:  { id: 'chia_dau_lau',  name: 'Chìa Đầu Lâu',     icon: '🗝️', desc: 'Mở ổ khóa xích trên Quan Tài Kẹo Ngọt!' },

  // Màn 14: Mật Thất Đồng Hồ Cổ
  binh_dau:      { id: 'binh_dau',      name: 'Bình Dầu Nhờn',    icon: '🛢️', desc: 'Tra dầu vào bánh răng rỉ sét bị kẹt.' },
  thanh_lac:     { id: 'thanh_lac',     name: 'Thanh Quả Lắc',    icon: '📏', desc: 'Ghép với Đĩa Đồng Vàng để thành quả lắc!' },
  dia_vang:      { id: 'dia_vang',      name: 'Đĩa Đồng Vàng',    icon: '🟡', desc: 'Ghép với Thanh Quả Lắc trong túi đồ!' },
  qua_lac:       { id: 'qua_lac',       name: 'Quả Lắc Hoàn Chỉnh',icon: '🕰️', desc: 'Lắp vào thân đồng hồ cổ Cuckoo!' },

  // Màn 15: Đại Tiệc Pháo Hoa Xóm Trọ (Final!)
  dep_vang:      { id: 'dep_vang',      name: 'Dép Hoàng Kim',    icon: '🩴', desc: 'Huyền thoại Dép Tông Lào bản VIP! Ném Gà & Shit!' },
  keo_vang:      { id: 'keo_vang',      name: 'Kéo Cắt Ruy-Băng', icon: '✂️', desc: 'Cắt ruy-băng mở Hộp Quà Khổng Lồ!' },
  phao_do:       { id: 'phao_do',       name: 'Pháo Hoa Đỏ',      icon: '🧨', desc: 'Lắp vào ống #1 của Bệ Phóng Pháo Hoa!' },
  phao_xanh:     { id: 'phao_xanh',     name: 'Pháo Hoa Xanh',    icon: '🎆', desc: 'Lắp vào ống #2 của Bệ Phóng Pháo Hoa!' },
  phao_vang:     { id: 'phao_vang',     name: 'Pháo Hoa Vàng',    icon: '✨', desc: 'Lắp vào ống #3 của Bệ Phóng Pháo Hoa!' },
  pin_set:       { id: 'pin_set',       name: 'Pin Sấm Sét',      icon: '⚡', desc: 'Lắp vào Hộp Kích Nổ sau khi mở mã 2000!' },
  manh_ma_1:     { id: 'manh_ma_1',     name: 'Mảnh Mã "20"',     icon: '📄', desc: '2 số đầu mật mã: 20__' },
  manh_ma_2:     { id: 'manh_ma_2',     name: 'Mảnh Mã "00"',     icon: '📄', desc: '2 số cuối mật mã: __00 (Ghép thành 2000!)' },
  ma_2000:       { id: 'ma_2000',       name: 'Tờ Mã "2000"',     icon: '📜', desc: 'Mật mã mở Hộp Kích Nổ: 2 - 0 - 0 - 0!' }
};

/* Inventory item combine recipes (order-independent) */
const COMBINE_RECIPES = [
  { a: 'gay_tre',   b: 'day_thung', result: 'gay_moc',  msg: '🪝 Tuyệt đỉnh! Đã buộc thành Gậy Móc Chuối siêu dài!' },
  { a: 'nen_do',    b: 'hop_diem',  result: 'nen_chay', msg: '🕯️ Xoẹt! Đã châm lửa cho Cây Nến Đỏ sáng rực!' },
  { a: 'chai_nut',  b: 'do_khui',   result: 'ban_do',   msg: '🗺️ BỤP! Mở chai lấy được Bản Đồ Dấu X & mã rương (⚓-💀-👑)!' },
  { a: 'thanh_lac', b: 'dia_vang',  result: 'qua_lac',  msg: '🕰️ Cạch! Đã lắp ráp thành Quả Lắc Hoàn Chỉnh!' },
  { a: 'manh_ma_1', b: 'manh_ma_2', result: 'ma_2000',  msg: '📜 Ghép khớp hoàn hảo! Mật mã Kho Game là: 2 - 0 - 0 - 0!' }
];

function findCombineRecipe(idA, idB) {
  for (let i = 0; i < COMBINE_RECIPES.length; i++) {
    const r = COMBINE_RECIPES[i];
    if ((r.a === idA && r.b === idB) || (r.a === idB && r.b === idA)) {
      return r;
    }
  }
  return null;
}
