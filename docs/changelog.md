# Changelog

Ghi lại mọi thay đổi trong thư mục này, mới nhất ở trên.

## 2026-12-07 (3) — Cập nhật phân loại đỡ / chứa theo collider Unity

- `support.json` (và artifact Object Catalog) sửa theo kết quả đo collider trong `docs/container-review.md`:
  - 504 object `none` → `flatTop` (mặt trên phẳng, đặt đồ lên được); 35 object `flatTop` → `none` (collider cong / hở).
  - Bỏ nhãn chứa sai: tart, đĩa trà, papaya, mancala, patient monitor, treasure chest → `flatTop`; pizza, pasta bowl → `lookConcave`; Z_Box_Fancy → `leaky` (collider chỉ có đáy).
  - Thêm 2 giỏ trái cây HEA_Fru_Z_Fruit_Basket_1_01 / 2_01 → `hollow`.
  - Vật chứa giữ nguyên: cập nhật chiều cao sàn / thành theo số đo.
  - Không nhận các object bảng B còn lại (ghế, kính, tai nghe, toilet, hộp nhẫn, xe cút kít, giỏ nho có quai…): collider có lõm nhưng không phải vật chứa thật.
- Sau cập nhật: none 1.227 · flatTop 870 · named 201 · lookConcave 78 · hollow 27 · divided 6 · leaky 3.

## 2026-12-07 (2) — Bảng sửa cụm thống nhất, kiểm tra vật chứa bằng Unity

### Thêm
- **Bảng sửa cụm dùng chung** cho vòng mở màn và mọi unit (`js/ui/layers.js`, `js/ui/inspector.js`), chia 3 phần:
  - **Cả cụm**: tên, khu, vùng, tổng object, hình vòng (vòng mở màn), Khoá / Nhân bản / Xoá / Sinh lại cụm / Copy.
  - **Các lớp** (trong → ngoài): mỗi lớp (hoặc mỗi vòng của vòng mở màn) đổi được pattern, object (bảng chọn có ảnh), vai trò, size, số lượng; ↑ ↓ đổi nội dung với lớp kề; × xoá lớp; **+ Lớp trong** / **+ Lớp ngoài**.
  - **Chi tiết lớp đang chọn**: k_pitch, xoay lớp, toán tử V.
  - Chọn object của brief cho một lớp thì lớp lấy đúng vai trò đó; chọn object khác thì lớp dùng object riêng (`objId` cho clump, `id` cho vòng mở màn), size theo catalog. Đổi lớp goal sang object khác có cảnh báo.
- **Kiểm tra vật chứa bằng collider Unity**: bắn lưới 11×11 tia lên collider của 2.412 prefab trong PropDatabase.
  - Kết quả đo: `data/shape-unity.json`.
  - So với phân loại cũ của catalog: `docs/container-review.md`, gồm 31 vật chứa hai bên khớp, 25 cần xác nhận, 9 đề xuất bỏ.
  - Code chưa dùng dữ liệu này: chờ duyệt bảng B / C rồi mới làm combo vật chứa.

### Bỏ
- Ô "Số vòng" riêng của vòng mở màn (thay bằng + Lớp trong / ngoài).

## 2026-12-07 — Xuất cho Unity, bomb, xen tier, thống kê size

### Thêm
- **Unity JSON** (`js/io/unity-level.js`): nút mới trong cụm Tải về, xuất `L{level}_unity.json` đúng định dạng `Watermelon.HoleEmAll.Level` (9 key, enum ghi bằng số, hố ở 0,0,0).
  - Hộp thoại trước khi tải: chọn `mapThemeID` (danh sách đọc từ `HEAProjectData/Resources/MapThemes`), xem categoryType, levelDifficulty, số goal, props, bomb, filler, cảnh báo.
  - Tag → `levelDifficulty`: Normal / Relief / Bonus = 0, Hard = 1, Super Hard / Extreme = 2.
  - Bomb ghi vào `specialProps` (`Bomb`, scale L 2.0 / M 1.5 / S 1.0).
  - Đã kiểm tra bằng Unity MCP: `JsonUtility.FromJsonOverwrite` vào một `Level` tạm, 681 prop, 0 ID lạ, goal đếm đúng, bomb có trong PropDatabase.
- **Nút đặt bomb L / M / S** trên toolbar: bấm nút rồi bấm lên map (Shift để đặt nhiều, Esc để thôi). Số bomb trong brief tự cập nhật theo map; chọn bomb + Delete để xoá. Gen lại xoá bomb đặt tay và đặt lại theo số trong brief.
- **Biểu đồ "Object theo size · tiến độ"** ở panel phải: số object mỗi size theo từng đoạn 10% tiến độ, kèm hàng chấm cho biết goal nằm ở đoạn nào.
- **Ký hiệu trên map**: số trên chấm là size; zoom sát hiện ảnh object kèm nhãn "vai trò · size"; rê chuột lên object hiện tên object, size, vai trò, tầng.
- `support.json`: dữ liệu vật chứa / bề mặt từ Object Catalog (hollow, divided, shallow, flatTop…, chiều cao sàn, kích thước lòng). Chưa dùng trong code, chuẩn bị cho tính năng chứa / xếp tầng.
- `fillerId()` trong `js/data/catalog.js`: chọn object cho slot filler (support cùng size → object cùng theme cùng size → support nhỏ nhất). Map, tooltip và Unity JSON dùng chung.

### Sửa
- **Xen tier (V5)** không còn thu nhỏ chính object của cụm. Slot xen dùng object khác nhỏ hơn 1 size: lấy support trong brief đúng size đó; brief không có thì hỏi người dùng và cho chọn object từ catalog (`js/ui/ops.js`, `interSrc()` trong `js/gen/patterns.js`). Không áp cho cụm goal và cụm size 1.
- Menu Pattern (P) không còn mục `undefined`: đặt tên tiếng Anh cho 10 pattern nội bộ (Ring (fixed radius), Polygon ring, Rays, Square frame, Diamond frame, Diamond fill, Lanes, Line, Bricks, Shape mask).
- Bảng chọn object: các ô không còn đè chữ lên nhau; nút Phóng to / Thu nhỏ đổi thành icon mở rộng / thu gọn.
- Tải file khi chạy ngoài Claude artifact (dev server) giờ tải trực tiếp, không bắt copy JSON.

### Bỏ
- Không hiển thị điểm bố cục, các phần điểm và danh sách Checks nữa (panel phải, thanh trạng thái, file xuất, ảnh PNG, gạch chéo cụm vi phạm). Điểm vẫn được tính bên trong để chọn ứng viên tốt nhất khi Gen.
- Hộp thoại "Còn lỗi đỏ" khi xuất Layout JSON.

## 2026-12-07 — Tách module

- Tách bản một-file thành 45 ES module (`js/`), 6 file CSS (`css/`), thêm `tests/run.mjs`, ESLint, README. Hành vi giữ nguyên (đã so trên 8 seed).
