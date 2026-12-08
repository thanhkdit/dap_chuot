# Quy Trình & Checklist Khi Thêm Game Mới

Mọi game mới thêm vào **KHO GAME 2000** cần thực hiện đầy đủ các bước dưới đây để đồng bộ 100% với cổng game.

---

## 1. Cấu Trúc Thư Mục & File

- Tạo thư mục mới ngay tại root dự án với tên **chữ thường không dấu, nối bằng dấu gạch ngang** (`kebab-case`) theo cấu trúc module gọn gàng, dễ bảo trì:
  ```text
  <ten-game>/
    ├── index.html          # Chỉ chứa markup HTML sạch, nhúng css/ và js/
    ├── css/
    │   ├── style.css       # CSS chính của game
    │   └── responsive.css  # CSS mở rộng màn hình máy tính + bố cục vừa màn hình điện thoại
    └── js/
        ├── audio.js        # Bộ tổng hợp âm thanh Web Audio API
        ├── config.js       # Hằng số, cấu hình độ khó, dữ liệu màn chơi
        ├── state.js        # Tham chiếu DOM, trạng thái game & hàm cập nhật HUD
        ├── game.js         # Logic gameplay, va chạm, vật lý, vòng update
        ├── renderer.js     # Vẽ Canvas 2D / SVG
        └── main.js         # Lắng nghe sự kiện, nút bấm & khởi chạy vòng lặp 60FPS
  ```
- Nhúng các file JS theo đúng thứ tự phụ thuộc bằng thẻ `<script src="./js/..."></script>` (không dùng `type="module"` để chạy trực tiếp được trên cả HTTP server lẫn mở file `file://` mà không bị lỗi CORS, không cần bước build).
- 100% giao diện, nút bấm, hướng dẫn và thông báo bằng **tiếng Việt** tự nhiên, vui nhộn.

---

## 2. Bắt Buộc Tích Hợp Header & Nút Menu Dùng Chung

Để người chơi luôn có thể quay về menu chính hoặc chuyển nhanh sang game khác chỉ với 1 click, **bắt buộc** nhúng bộ header chung vào mọi game mới:

1. Trong thẻ `<head>` (sau thẻ load Google Fonts):
   ```html
   <link rel="stylesheet" href="../shared/portal-header.css">
   ```
2. Ngay dòng đầu tiên bên trong thẻ `<body>` (trước khung cửa sổ game và trước `<script>` chính của game để tính đúng chiều cao viewport ngay từ đầu):
   ```html
   <body>
     <script src="../shared/portal-header.js"></script>
     <div class="arcade-window">
       ...
     </div>
   </body>
   ```
3. Khung ngoài cùng của game phải dùng một trong các class chuẩn `.arcade-window`, `.arcade-frame`, hoặc `.flash-window` để `shared/portal-header.css` tự động co giãn `flex: 1 1 0; min-height: 0;` vừa khít `100vh` mà không tạo thanh cuộn ngoài ý muốn.
4. **Không** tạo thêm nút "Về Kho Game" thừa bên trong `.topbar` của game (vì thanh header chung đã có nút **⬅️ Menu Chính** nổi bật ở góc trên bên trái).

---

## 3. Cập Nhật Thanh Điều Hướng Chung (`shared/portal-header.js`)

Mở `shared/portal-header.js` và thêm mục của game mới vào mảng `GAMES`:

```js
{ id: '<ten-game>', icon: '<emoji>', label: '<Tên ngắn>', path: '../<ten-game>/index.html' }
```

- `id` phải trùng khớp chính xác với tên thư mục `<ten-game>` để header tự nhận diện và tô vàng trạng thái `.active`.
- Luôn trỏ đường dẫn đầy đủ tới `/index.html` để hoạt động ổn định trên cả `http://` và `file://`.

---

## 4. Cập Nhật Trang Menu Chính (`index.html`)

Khi thêm game mới, **bắt buộc** cập nhật đầy đủ 5 vị trí trong `index.html`:

1. **Số lượng game trên Header**: Cập nhật `<span id="totalGamesCount">N</span>`.
2. **Thanh chữ chạy (`.marquee-track`)**: Đưa tên game mới lên đầu thông báo ra mắt.
3. **Tab lọc thể loại (`#filterTabs`)**: Cập nhật chữ `Tất cả (N)` và gán `category` phù hợp cho game mới (`phan-xa`, `hai-huoc`, `tri-tue`, hoặc `hanh-dong`).
4. **Mảng `GAMES` trong `<script>`**:
   - Đổi badge `MỚI!` (`ribbon-new`) của game trước đó sang `HOT` / `SIÊU VUI` / `SIÊU GẮT` (`ribbon-hot` hoặc `ribbon-fire`).
   - Thêm object game mới với badge `{ text: 'MỚI!', className: 'ribbon-new' }`, `url: './<ten-game>/'`, mô tả ngắn hấp dẫn, phím điều khiển và **ảnh bìa vector inline SVG `viewBox="0 0 320 200"`** (tỉ lệ 16:10) vẽ riêng theo đúng phong cách 2000s.
5. **Footer `.pixel-badge`**: Thêm `/<ten-game>/` vào danh sách đường dẫn ở cuối trang.

---

## 5. Tiêu Chuẩn Trải Nghiệm Người Chơi (UX & Gameplay)

- **Nhịp chơi gọn cho web**: Vòng chơi dễ hiểu trong 5 giây, số màn/vật phẩm tinh gọn không rườm rà, độ khó cân bằng và có tùy chọn mức độ khó nếu phù hợp.
- **Điều khiển thân thiện & chống lỗi bộ gõ tiếng Việt**:
  - Hỗ trợ cả **bàn phím** lẫn **chuột / cảm ứng**.
  - Bắt phím bằng `e.code` (`Space`, `KeyW`, `KeyA`, `KeyS`, `KeyD`, `ArrowUp`, ...) thay vì `e.key` để không bị kẹt khi người chơi bật Unikey/Telex.
  - Chặn cuộn trang (`e.preventDefault()`) với `Space` và các phím mũi tên khi đang chơi.
- **Tiện ích chuẩn**:
  - Nút **Tạm dừng (`P` / `Esc`)** (với game thời gian thực), **Chơi lại (`R`)**, **Bật/Tắt âm thanh (`M`)**.
  - Lưu kỷ lục tự động vào `localStorage` với key riêng biệt có prefix tên game (bọc `try/catch` phòng trường hợp trình duyệt chặn storage).
- **Responsive**: Chơi đẹp trên cả màn hình desktop rộng, laptop 720p lẫn màn hình nhỏ/mobile, không bị cắt mất HUD hay nút bấm quan trọng.

---

## 6. Kiểm Tra Trước Khi Hoàn Tất

1. Kiểm tra cú pháp JS của game mới, `shared/portal-header.js` và `index.html` (không lỗi syntax).
2. Đối chiếu mọi `document.getElementById(...)` đều có thẻ `id="..."` tương ứng trong HTML.
3. Kiểm tra không còn tên thư mục cũ hoặc liên kết chết.
4. Kiểm tra vòng lặp game, điều kiện thắng/thua, chơi lại và chuyển màn hoạt động ổn định.
