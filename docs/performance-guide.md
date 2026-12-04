# Tiêu Chuẩn Tối Ưu Hiệu Năng & Trải Nghiệm Mượt Mà 60FPS

Tài liệu này quy định các nguyên tắc bắt buộc khi viết code game HTML5 (Canvas / DOM / Web Audio) để đảm bảo mọi game trong **KHO GAME 2000** chạy mượt 60FPS, phản hồi tức thì, không giật lag và không bao giờ bị treo/đơ màn hình.

---

## 1. Vòng Lặp Game An Toàn & Delta-Time Chuẩn

- **Luôn dùng `requestAnimationFrame`** kết hợp `delta-time` (`dt`), tuyệt đối không dựa vào tốc độ khung hình cố định (tránh máy 120Hz/144Hz chạy nhanh gấp đôi máy 60Hz).
- **Kẹp `dt` an toàn**:
  ```js
  const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
  ```
  Giúp tránh vật thể "dịch chuyển xuyên tường" khi người chơi chuyển tab rồi quay lại.
- **Chống chết vòng lặp (Anti-Freeze)**:
  - Gọi `requestAnimationFrame(loop)` ở **đầu hàm `loop(now)`** và bọc `update(dt); render();` trong `try { ... } catch (err) { console.error(err); }` để một lỗi bất ngờ không bao giờ làm đứng hình vĩnh viễn.
- **Tự động dừng/không cộng dồn timer** khi ở trạng thái `menu`, `paused`, `shop`, `gameover`.

---

## 2. Quản Lý Mảng & Bộ Nhớ (Tránh GC Lag & Crash Giữa Vòng Lặp)

- **Cấm gán lại hoặc lọc mảng ngay khi đang duyệt mảng đó**:
  - *Lỗi thực tế từng gặp ở `ban-ga`*: gọi `state.eBullets = state.eBullets.filter(...)` bên trong `hitPlayer()` khi đang ở giữa vòng lặp `for (let i = state.eBullets.length - 1; i >= 0; i--)` làm `state.eBullets[i]` trở thành `undefined` và làm treo game.
  - **Cách làm đúng**: Tách riêng bước cập nhật vị trí và bước xử lý va chạm, hoặc `break` ngay khi trạng thái thay đổi làm biến đổi mảng; luôn dùng cờ `alive = false` rồi dọn ở cuối bước update.
- **Giới hạn số lượng hạt & hiệu ứng (Cap Entities)**:
  - Giới hạn tối đa số lượng `particles` (~120–160 hạt), `smoke`, `popups`, `starbursts` để các pha nổ lớn / mưa đạn không bao giờ gây tụt FPS.
  - Xóa phần tử chết bằng vòng lặp duyệt ngược `for (let i = arr.length - 1; i >= 0; i--)` với `arr.splice(i, 1)` (hoặc swap-pop nếu không cần thứ tự) thay vì tạo mảng mới liên tục bằng `.filter()` mỗi frame.
- **Không cấp phát tài nguyên nặng trong `render()`**:
  - Tránh tạo `new Image()`, `document.createElement(...)`, đọc `getBoundingClientRect()` hay tính toán layout DOM bên trong vòng lặp 60FPS.
  - Chỉ tính lại kích thước Canvas / tile khi khởi tạo và trong sự kiện `resize`.

---

## 3. Tối Ưu Vẽ Canvas & DOM

- **Giới hạn mật độ điểm ảnh HiDPI**:
  - Khi scale Canvas theo `devicePixelRatio`, luôn kẹp tối đa `Math.min(window.devicePixelRatio || 1, 2)` để màn hình Retina 3x/4K không phải vẽ quá số pixel cần thiết gây nóng máy/tụt FPS.
- **Cập nhật DOM theo sự kiện (Dirty Check), không spam 60 lần/giây**:
  - Tuyệt đối không ghi `element.innerHTML = ...` trong vòng lặp `requestAnimationFrame`.
  - Chỉ gọi `updateHUD()` khi điểm số, số mạng, số giây nguyên (`Math.ceil(timeLeft)`), cấp vũ khí hoặc số bom thực sự thay đổi.
  - Với thanh tiến trình liên tục (như thanh nhiệt súng), chỉ cập nhật thuộc tính nhẹ `style.width` khi giá trị đổi.
- **Event Delegation cho game dạng lưới ô (như `do-min`, `pikachu`)**:
  - Gắn 1 bộ listener trên container cha (`mineGrid`, `boardGrid`) dùng `e.target.closest('.cell')` thay vì gắn hàng trăm listener lên từng ô.
- **Tối ưu CSS Animation**:
  - Chỉ animate các thuộc tính GPU-friendly: `transform` và `opacity`. Tránh animate `width`, `height`, `top`, `left`, `box-shadow` phức tạp trên nhiều phần tử cùng lúc.
  - Hạn chế `backdrop-filter: blur(...)` trong lúc đang chơi (chỉ dùng cho modal overlay khi tạm dừng/kết thúc).
  - Bật `touch-action: none` hoặc `touch-action: manipulation` trên Canvas/nút bấm để loại bỏ độ trễ click 300ms trên mobile.

---

## 4. Tối Ưu Web Audio API

- Dùng **duy nhất 1 `AudioContext`** cho toàn bộ game, chỉ khởi tạo/resume sau thao tác đầu tiên của người chơi (`unlock()`).
- **Throttle âm thanh lặp nhanh** (ví dụ tiếng quay tời kéo vàng, tiếng bắn liên thanh, tiếng va chạm nhiều viên đạn cùng frame) bằng khoảng nghỉ tối thiểu (`40ms–120ms`) để tránh rè tiếng và quá tải node âm thanh.
- Luôn gọi `osc.stop(endTime)` / `src.stop(endTime)` với thời lượng ngắn rõ ràng để trình duyệt tự giải phóng AudioNode ngay sau khi phát xong.
- Bọc toàn bộ hàm phát âm thanh trong `try/catch` để trình duyệt chặn autoplay không làm gián đoạn gameplay.

---

## 5. Phản Hồi Điều Khiển Sắc Nét (Input Feel)

- Giảm cảm giác trễ khi di chuột/cảm ứng bằng `pointerdown` / `pointermove` thay cho `mousedown` / `click` ở các game cần phản xạ nhanh.
- Với game né đạn (`ban-ga`, `flappy-boy`), giữ **hitbox người chơi nhỏ hơn hình vẽ một chút** (fair hitbox) để người chơi có cảm giác lách đạn mượt và công bằng.
- Khi trúng đạn/va chạm, luôn có khoảng bất tử ngắn (`invuln`) kèm xóa đạn quá sát để tránh mất 2–3 mạng trong cùng một khoảnh khắc.
