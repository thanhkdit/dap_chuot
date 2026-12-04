# Hướng Dẫn Đồ Họa, Font Chữ & Phong Cách Web Game 2000

Tài liệu này quy định chuẩn thẩm mỹ chung của **KHO GAME 2000**. Mọi game mới và bản sửa giao diện phải tuân thủ thống nhất với các game chuẩn mẫu trong dự án: `flappy-boy`, `bomberman`, `dao-vang`, `ban-ga`, `do-min`.

---

## 1. Quy Tắc Font Chữ (BẮT BUỘC)

- **Font béo tròn, hỗ trợ đầy đủ dấu tiếng Việt** qua Google Fonts:
  ```html
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&family=Coiny&display=swap" rel="stylesheet">
  ```
- Khai báo biến CSS chuẩn:
  ```css
  :root {
    --font-fat: 'Coiny', 'Baloo 2', 'Arial Black', sans-serif;
    --font-body: 'Baloo 2', 'Trebuchet MS', sans-serif;
    --ink: #1b2234;
  }
  ```
- **KHÔNG dùng viền chữ cứng**:
  - Tuyệt đối **không dùng** `-webkit-text-stroke`, không dùng `text-shadow` 4 hướng tạo viền đen dày quanh chữ UI, và **không dùng** `ctx.strokeText()` trên Canvas.
  - Luôn đặt `-webkit-text-stroke: 0 transparent;` trong reset `*`.
  - Dùng bóng đổ mềm `.soft-shadow` để chữ nổi rõ trên nền sáng/màu:
    ```css
    .soft-shadow { text-shadow: 0 3px 6px rgba(10, 20, 42, 0.32); }
    ```
  - Trên Canvas popup chữ nổi: dùng `ctx.shadowColor = 'rgba(10, 20, 42, 0.55)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;` + `ctx.fillText(...)`.

---

## 2. Khung Giao Diện Web Game 2000 (UI Chrome)

Mỗi game nằm trong khung cửa sổ arcade bóng bẩy kiểu Flash Player / Windows XP thập niên 2000:

| Thành phần | Màu & Style chuẩn |
| --- | --- |
| **Nền trang (`body`)** | Caro 2 màu tươi (`repeating-conic-gradient(..., 44px 44px)`) + quầng sáng mặt trời nhẹ phía trên. |
| **Khung cửa sổ chính** (`.arcade-window` / `.arcade-frame` / `.flash-window`) | Viền `4px solid #1b2234`, `border-radius: 22px`, nền chuyển sắc vàng cam `linear-gradient(180deg, #ffda47 0%, #f59e0b 52%, #d97706 100%)`, bóng khối 3D phía dưới. |
| **Thanh tiêu đề game (`.topbar`)** | Xanh bóng XP `linear-gradient(180deg, #5ec8ff 0%, #1684eb 48%, #0b5ec2 52%, #1993f2 100%)`, viền dưới `3.5px solid #1b2234`. |
| **Thanh HUD (`.hud-bar`)** | Nền kem vàng `linear-gradient(180deg, #fff8dc 0%, #fde68a 100%)`, các ô thông số tối xanh navy `#17253d`, nhãn `Coiny` màu `#fde047`, giá trị sáng nổi (`#76ff03`, `#38bdf8`, `#fff176`). |
| **Nút bấm candy 3D** | Viền dày `2.5px–3.5px solid #1b2234`, có vệt bóng trắng nửa trên bằng pseudo-element `::before`, có gờ đáy 3D (`box-shadow: 0 4px 0 ...`) và lún xuống khi `:active { transform: translateY(2px..3px); }`. |
| **Hộp thoại Start / Pause / Game Over** | Nền kem ấm `linear-gradient(180deg, #fffef2 0%, #ffeba8 100%)`, `border-radius: 22px`, nhãn ribbon đỏ `#ff4757` chữ `#fff9c4`, tiêu đề `Coiny` màu cam đỏ `#e64a19`. |

---

## 3. Đồ Họa Hoạt Hình & Chất Hài Hước Đời Thường

Đồ họa trong sân chơi (Canvas / SVG) mang phong cách hoạt hình Flash 2000 tươi sáng, hài hước kiểu `flappy-boy` và `bomberman`:

- **Nét vẽ vector rõ nét**: Mọi nhân vật, vật phẩm, khối gạch đều có viền nét mực xanh tím đậm `#1b2234` dày `2.2px–3.5px`, đổ màu phẳng hoặc gradient đơn giản sáng rực để dễ nhìn ở mọi kích thước màn hình.
- **Bối cảnh đời thường Việt Nam**:
  - Trời xanh chuyển sắc (`#2ea8ff → #8ee0ff → #fff1b8`), mây trắng bồng bềnh, dãy **nhà ống xóm trọ**, **dây điện võng**, **cột điện bê tông** có biển báo tam giác vàng.
  - Mặt cỏ xanh sọc chéo (`#3ad63c` / `#24b026`) kèm **vỉa hè sọc vàng–đen** (`#facc15` / `#1b2234`).
- **Hệ sinh thái nhân vật & đạo cụ đặc trưng (ưu tiên tái sử dụng để tạo "vũ trụ xóm trọ")**:
  - **Thanh Niên Tóc Dựng** (`flappy-boy`, `dao-vang`, `ban-ga`, `do-min`): Tóc đen dựng nhọn, mắt trắng to biểu cảm, áo thun cam sọc vàng, quần đùi xanh, giày đỏ.
  - **Hiệu ứng Giật Điện Lộ Xương (X-Ray Flash)**: Khi trúng điện, nhân vật rung lắc mạnh, nhấp nháy khung xương trắng–xanh cyan trên nền tối `#09152b`, sau đó tóc xù bốc khói đen.
  - **Dép Tông Lào màu vàng**: Đế cong ôm dáng bàn chân màu vàng chuyển sắc (`#fef08a → #facc15 → #eab308`), quai kẹp chữ Y màu vàng cam `#f59e0b` viền `#1b2234` có vệt bóng sáng `#fef08a` và nút kẹp ngón. Dùng làm vũ khí ném, siêu bom hoặc cờ đánh dấu.
  - **Cục Shit bốc mùi**: Xoắn 3 tầng nâu (`#78350f / #854d0e / #92400e`), có mắt cười nham nhở, 3 làn khói xanh `#a3e635` và ruồi vo ve bay quanh.
  - **Vật phẩm đời thường hài hước khác**: Heo Đất béo ú, Cọc tiền 500k buộc dây chun đỏ, Hộp Túi Mù `?`, Gà Xóm Trọ (đeo kính râm, đội nồi cơm điện, cầm dùi cui trích điện), Tạp hóa Bà Tư...
- **Hiệu ứng truyện tranh (Comic FX)**: Sao nổ răng cưa vàng `#ffe600` chữ đỏ `#dc2626` (`BỐP!`, `CHÁT!!`, `OẶC!`, `TÊ TÁI!`, `GIẬT LỘ XƯƠNG!`).
- **Âm thanh Web Audio API**: Tự tổng hợp 100% bằng `AudioContext` (tiếng đập, tiếng dép vỗ "chát", tiếng giật điện, tiếng "tẹt" khi dẫm shit, tiếng ăn điểm, nhạc thắng/thua) — không phụ thuộc file âm thanh bên ngoài.
