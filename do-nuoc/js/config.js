'use strict';

/* =======================================================================
   1. COLOR PALETTE & DIFFICULTY CONFIG
   Vibrant luminous liquid colors inspired by classic Water Sort tubes,
   each with funny Vietnamese xóm trọ drink names + optional symbols.
   ======================================================================= */
const CAPACITY = 4;

const LIQUID_COLORS = [
  { id: 0,  name: 'Bạc Hà',     base: '#1cc5ff', light: '#7ee6ff', dark: '#0284c7', symbol: '💧' },
  { id: 1,  name: 'Chanh Muối', base: '#ffe119', light: '#fff480', dark: '#d4a000', symbol: '★' },
  { id: 2,  name: 'Đậu Biếc',   base: '#2b63ff', light: '#739dff', dark: '#1538b5', symbol: '◆' },
  { id: 3,  name: 'Sting Dâu',  base: '#ff1e6e', light: '#ff70a4', dark: '#be0c4d', symbol: '♥' },
  { id: 4,  name: 'Sữa Dâu',    base: '#ff92f4', light: '#ffd1fa', dark: '#d64bc7', symbol: '✿' },
  { id: 5,  name: 'Khoai Môn',  base: '#a824ff', light: '#d082ff', dark: '#6f0ec2', symbol: '▲' },
  { id: 6,  name: 'Cam Ép',     base: '#ff7b00', light: '#ffb85c', dark: '#c94f00', symbol: '●' },
  { id: 7,  name: 'Trà Xanh',   base: '#1ce02e', light: '#7cf785', dark: '#0c9c1a', symbol: '♣' },
  { id: 8,  name: 'Rồng Đỏ',    base: '#e81c34', light: '#ff697a', dark: '#a30b1d', symbol: '✚' },
  { id: 9,  name: 'Trà Đá',     base: '#00d9b8', light: '#72fae4', dark: '#008c76', symbol: '◐' },
  { id: 10, name: 'Trà Sữa',    base: '#b87333', light: '#e3a86b', dark: '#7c4514', symbol: '■' },
  { id: 11, name: 'Sữa Dừa',    base: '#dce6f5', light: '#ffffff', dark: '#94a8c4', symbol: '○' }
];

const DIFFICULTIES = {
  easy:   { id: 'easy',   label: 'Dễ',       colors: 5,  empty: 2, parMoves: 18 },
  medium: { id: 'medium', label: 'Vừa',      colors: 8,  empty: 2, parMoves: 30 },
  hard:   { id: 'hard',   label: 'Khó',      colors: 10, empty: 2, parMoves: 40 },
  insane: { id: 'insane', label: 'Siêu Gắt', colors: 12, empty: 2, parMoves: 52 }
};

const WIN_JOKES = [
  'Bà Tư tạp hóa gật gù khen tay nghề rót nước không rớt giọt nào!',
  'Chuẩn chỉnh pha chế xóm trọ — mở quán trà đá vỉa hè được rồi đó!',
  'Đỉnh nóc kịch trần! Mấy ống nghiệm sáng bóng như mới rửa xong!',
  'Thanh niên tóc dựng vỗ tay rần rần vì pha tách màu quá mượt!',
  'Hàng xóm sang xin công thức pha Sting trộn trà đá mà không chịu chia!'
];

const TUBE_DONE_WORDS = ['ĐẦY BÌNH!', 'CHUẨN ĐÉT!', 'NGỌT LỊM!', 'MƯỢT QUÁ!', 'TUYỆT ĐỈNH!'];

const STORAGE_KEY = 'kg2000_donuoc_stats_v1';
