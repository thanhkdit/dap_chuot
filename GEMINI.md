# GEMINI.md — Hướng Dẫn Định Hướng Dự Án KHO GAME 2000

Chào Agent! Đây là tài liệu định hướng trung tâm của dự án **KHO GAME 2000** — cổng web game tuổi thơ phong cách Flash thập niên 2000, hài hước đời thường Việt Nam, chạy thuần **HTML5 / CSS3 / Vanilla JavaScript / Canvas / SVG / Web Audio API** (không dùng framework hay bước build ngoài).

---

## 1. BẮT BUỘC ĐỌC TRƯỚC KHI CODE

Trước khi tạo game mới hoặc chỉnh sửa giao diện/logic, hãy đọc đầy đủ 3 tài liệu quy chuẩn trong thư mục [`docs/`](./docs/):

1. **[`docs/art-and-ui-guide.md`](./docs/art-and-ui-guide.md)** — Quy chuẩn font chữ béo (`Coiny` + `Baloo 2`, **không viền chữ cứng**), màu sắc khung cửa sổ Flash 2000, đồ họa hoạt hình kiểu `flappy-boy` / `bomberman` và hệ nhân vật/đạo cụ xóm trọ (Thanh Niên Tóc Dựng, giật lộ xương X-Ray, Dép Tông Lào màu vàng, Cục Shit bốc mùi...).
2. **[`docs/new-game-checklist.md`](./docs/new-game-checklist.md)** — Quy trình bắt buộc khi thêm game mới: cấu trúc thư mục, nhúng header chung (`shared/portal-header.*`), cập nhật thanh điều hướng và cập nhật menu chính `index.html` (kèm ảnh bìa SVG 16:10).
3. **[`docs/performance-guide.md`](./docs/performance-guide.md)** — Tiêu chuẩn tối ưu code 60FPS, chống giật lag, chống treo game (`requestAnimationFrame` an toàn, không mutate mảng giữa vòng lặp, giới hạn hạt/DOM update, tối ưu Web Audio API).

---

## 2. Cấu Trúc Dự Án Hiện Tại

Mỗi thư mục game và trang cổng game chính đều được tách module gọn gàng (`index.html`, `css/`, `js/`) chạy thuần không cần bước build (dùng `<script src="./js/...">` tuần tự để chạy ổn định trên cả `http://` lẫn mở trực tiếp `file://`):

```text
dap_chuot/
├── GEMINI.md                    # File định hướng cho AI agent (file này)
├── index.html                   # Trang Menu chính Cổng Game Tuổi Thơ (11 game, lọc, tìm kiếm, quay ngẫu nhiên)
├── css/
│   ├── portal.css               # CSS nền & giao diện cổng game chính
│   └── responsive.css           # CSS mở rộng desktop + tương thích màn hình điện thoại
├── js/
│   ├── audio.js                 # Âm thanh Web Audio của cổng game
│   ├── games-data.js            # Danh sách game & ảnh bìa inline SVG
│   └── portal.js                # Lọc, tìm kiếm, quay ngẫu nhiên & presence online
├── shared/
│   ├── portal-header.css        # CSS thanh Header chung & khung viewport 100dvh dùng chung
│   ├── portal-header.js         # Script tự gắn Header + chuyển nhanh giữa tất cả game
│   └── presence.js              # Báo danh người đang online giữa menu chính & các game
├── docs/
│   ├── art-and-ui-guide.md      # Chuẩn đồ họa 2000s, font chữ béo & phong cách hài hước
│   ├── new-game-checklist.md    # Checklist bắt buộc khi thêm game mới & sửa menu
│   └── performance-guide.md     # Quy chuẩn tối ưu hiệu năng 60FPS, không giật lag
├── images/                      # Ảnh cá nhân cho chế độ ảnh của game Pikachu
└── <ten-game>/                  # 11 game (ban-ga, bomberman, ca-lon-nuot-ca-be, co-caro, dao-vang,
    ├── index.html               #          dap-chuot, di-chua, do-min, do-nuoc, flappy-boy, pikachu)
    ├── css/
    │   ├── style.css            # CSS giao diện chính của game
    │   └── responsive.css       # CSS mở rộng màn hình máy tính + bố cục vừa màn hình điện thoại
    └── js/                      # Tách gọn theo chức năng: audio.js, config.js, state.js, game.js,
                                 # (online.js / ai.js / puzzle.js nếu có), renderer.js, main.js
```

---

## 3. Nguyên Tắc Vàng Khi Làm Việc Với Dự Án

- **Phong cách thống nhất**: Mọi game mới phải trông như cùng một bộ game Web 2000 với `flappy-boy`, `bomberman`, `dao-vang`, `ban-ga`, `do-min`. Dùng font béo `Coiny` + `Baloo 2`, bóng đổ mềm `.soft-shadow`, **tuyệt đối không thêm viền chữ cứng** (`text-stroke`, 4-way hard `text-shadow`, `ctx.strokeText`).
- **Hài hước đời thường Việt Nam**: Ưu tiên hình ảnh gần gũi vui nhộn (Thanh Niên Tóc Dựng, Dép Tông Lào màu vàng, Cục Shit bốc mùi, Ổ điện giật lộ xương X-Ray, Heo đất, Tạp hóa Bà Tư...) thay vì tạo hình công nghiệp chung chung.
- **Dùng chung Header Menu**: Mọi game con bắt buộc nhúng `../shared/portal-header.css` và `../shared/portal-header.js`. Khi thêm/đổi tên game, luôn cập nhật đồng bộ cả `shared/portal-header.js` và `index.html`.
- **Tối ưu mượt mà, không giật lag**: Luôn dùng delta-time kẹp `<= 0.05s`, không gọi `innerHTML` hay cấp phát rác trong vòng lặp 60FPS, không sửa mảng đang duyệt dở, kẹp DPR `<= 2`, throttle âm thanh Web Audio và dùng `e.code` cho phím điều khiển để không xung đột bộ gõ tiếng Việt.
- **Kiểm tra tự động trước khi báo xong**: Luôn chạy Node để kiểm tra cú pháp JS (`new Function`) của mọi file vừa tạo/sửa và xác minh toàn bộ `getElementById` đều khớp với HTML.

Lưu ý: game được deploy trên github web nên ưu tiên code tối ưu, game chạy mượt.