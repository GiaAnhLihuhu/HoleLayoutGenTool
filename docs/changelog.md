# Changelog

Ghi lại mọi thay đổi trong thư mục này, mới nhất ở trên.

## 2026-12-07 (9) — Bảng chuột phải, object vẽ lên brief

- **Bấm chuột phải lên map** (`js/ui/ctx-menu.js`): mở bảng thao tác nhanh tại con trỏ.
  - Trên cụm: Gộp cụm (khi chọn ≥ 2), Phóng to / Thu nhỏ 10%, Nhân bản, Copy, Dán ở đây, Xoay 15°, Vẽ lại cụm, Đổi pattern / vai trò, Sinh lại cụm, Khoá, Xoá; có ghi phím tắt.
  - Bấm phải vào cụm chưa chọn thì chọn cụm đó; đang chọn nhiều cụm thì giữ nguyên để gộp.
  - Chỗ trống: Dán ở đây, Vẽ pattern, Gỡ đè cả map.
  - Kéo chuột phải vẫn là pan.
- **Object vẽ hiện lên brief bên trái** (`js/ui/brief-sync.js`): vẽ bằng object lấy từ catalog (không có trong brief) thì object đó tự thêm thành một Support mới; slot vẽ chuyển sang vai trò của Support đó. Số lượng của Support thêm theo cách này luôn bằng số trên map (vẽ thêm, tẩy, phóng to đều cập nhật).

## 2026-12-07 (8) — Nút scale kéo được, bút vẽ tự do

- **Nút scale trên map**: chọn cụm → góc trên phải khung chọn có biểu tượng ⤢; nắm kéo ra / vào để phóng to / thu nhỏ (khung cam xem trước + hệ số ×), thả tay là áp dụng, số object tự tăng / giảm. Nút − / + và phím `-` / `=` vẫn dùng được.
- **Bút rải → vẽ tự do**: giống tool Đường nhưng vẽ tay; object nối nhau dọc nét bút. Thông số: **Số hàng** (1 = một đường object) và **Độ lộn xộn** (0 = thẳng hàng theo nét). Nét được làm mượt (`freeStroke` trong `js/draw/tools.js`).
- **Đường**: "Khép kín" mặc định là Không; bấm lại điểm đầu chỉ khép kín nét đang vẽ, nét sau trở về Không.

## 2026-12-07 (7) — Gộp / phóng cụm, chọn kiểu Unity, bút rải theo nét, gỡ đè

### Thêm
- **Chọn như Unity**: Shift + bấm (hoặc kéo khung) = thêm vào chọn; Ctrl/Cmd + bấm (hoặc kéo khung) = bỏ khỏi chọn.
- **Gộp cụm**: chọn nhiều cụm → nút Gộp cụm hoặc Ctrl/Cmd+G; các lớp giữ vị trí, thành một unit.
- **Phóng to / thu nhỏ cụm** (nút − / + trong Cả cụm, phím `-` / `=`): khoảng cách giữ nguyên nên số object tự tăng / giảm (pattern viền theo tỉ lệ, pattern lấp diện tích theo bình phương; cụm vẽ tay thì phóng điểm điều khiển rồi vẽ lại; vòng mở màn nới bán kính từng vòng) (`js/ui/transform.js`).
- **Bút rải theo nét**: vẽ một đường, object rải dọc đường bút, lệch ngang trong "Độ rộng dải"; ô **Số lượng** (0 = theo mật độ). Nét lưu seed nên vẽ lại / phóng to ra đúng hình (`brushPath` trong `js/draw/tools.js`).
- **Kiểm tra đè theo collider thật** (`js/sim/overlap.js`): mỗi object là elip theo kích thước collider đo trong Unity (`data/shape-unity.json`, nạp cùng catalog). Thanh trạng thái hiện số cặp đè; hộp thoại Unity JSON có dòng "Đè nhau".
- **Gỡ đè** (`js/ui/overlap-fix.js`): đẩy các object đè nhau ra cho vừa chạm; vòng mở màn đứng yên. Đã kiểm tra bằng `Physics.ComputePenetration` trong Unity trên level mẫu: cặp đè > 25 cm giảm từ **209 → 4**, đè sâu nhất từ 2,20 m → 0,44 m.

### Sửa
- Ctrl/Cmd+C khi đang sửa một object chỉ copy object đó; Ctrl/Cmd+V dán object tại con trỏ (gần cụm gốc thì vào cụm đó, xa thì thành cụm 1 object).

## 2026-12-07 (6) — Layout trống

- Nút **Layout trống** (cạnh Mẫu): tạo layout không cụm nào, spawn ở (0,0), để vẽ tay hoặc thêm từ Thư viện mà không cần Gen (`js/app/blank.js`).
- Chưa có brief, hoặc đang dùng brief mẫu: điền brief mặc định: Level `Level_Temp`, tag Normal, timer 120 s, theme Fruits, max hole 7, bomb 0 / 0 / 0, không goal / support (vẽ xong bấm Chấp thuận để ghi số vào brief). Brief thật đang có thì giữ nguyên.
- Ô Level nhận cả chữ; tên file xuất dùng `levelName()`: số → `L101_…`, chữ → `Level_Temp_…`.
- Gen báo rõ khi brief chưa có goal / support. Chế độ vẽ nhắc chọn object khi brush trống.

## 2026-12-07 (5) — Vẽ pattern bằng chuột

### Thêm
- Nút **✎ Vẽ** (nhóm Thêm vào map) mở chế độ vẽ, có 5 tool:
  - **Đường**: bấm điểm, Enter / bấm đúp để xong, bấm lại điểm đầu để khép kín; thẳng hoặc cong; 1–4 hàng.
  - **Vòng**: kéo từ tâm; tròn hoặc 3–12 cạnh; cung; nhiều vòng đồng tâm.
  - **Lưới**: kéo khung; vuông / so le / bàn cờ / chỉ viền; xoay.
  - **Bút rải**: quét bút, theo bán kính và mật độ.
  - **Tẩy**: quét để xoá object.
- Brush nhiều mục: goal / support trong brief hoặc object bất kỳ trong catalog; trộn theo tỉ lệ hoặc lặp theo chuỗi (`1,2` = xen kẽ). Khoảng cách theo footprint. Tuỳ chọn tránh đè (preview tô đỏ điểm đè).
- Bắt điểm tự động: hút vào spawn / tâm cụm / điểm điều khiển gần, còn lại làm tròn 0.25 m; Alt để tắt.
- Mỗi nét là một cụm riêng (lưu tham số nét). Chọn cụm → **Vẽ lại**: kéo điểm điều khiển là cụm cập nhật; cụm sinh tự động thì vẽ nét mới thay thế.
- Bảng **Vượt số lượng đề xuất** ở góc map + nút **Chấp thuận** ghi số trên map vào brief.
- Module mới: `js/draw/tools.js`, `js/ui/draw-mode.js`, `js/ui/count-badge.js`.

## 2026-12-07 (4) — Thiết kế chức năng vẽ pattern

- Thêm `docs/PatternDrawTool.md`: tổng hợp Prop Placement / Selection / Grid Tools của Prefab World Builder trong Unity và thiết kế chức năng vẽ pattern bằng kéo thả cho tool (chưa code).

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

## 2026-12-07 (10) — Goal lấy từ support: tô sáng + xoá liên kết
- Brief › Support: dòng có cùng object với một Goal được tô màu của goal đó + tag `Gk`.
- Xoá một bên (Goal hoặc Support) sẽ xoá object đó ở cả hai bên.
- Role trên map được đánh số lại (`remapRoles`); cụm của role bị xoá chuyển thành filler (F).
- Files: `js/ui/brief-form.js`, `css/panels.css`.

## 2026-12-07 (11) — Goal ↔ All objects hai chiều, đồng bộ số lượng
- Đổi tên mục "Support" thành "All objects"; nút "+ Support" → "+ Object".
- Mỗi goal luôn có một dòng cùng ID trong All objects (cờ `goal`, tô màu + tag `Gk`). Thêm goal mới → tự thêm dòng; chọn goal trùng object đã có → dòng đó được đánh dấu.
- Số lượng (SL) đồng bộ: sửa ở Goal hay All objects đều cập nhật bên kia. Đổi object ở một bên thì bên kia đổi theo.
- Dòng cờ `goal` không được Gen rải thêm (tránh nhân đôi số goal), không dùng làm filler / xen tier / palette.
- Files: `js/ui/brief-form.js` (syncGoalRows), `js/ui/picker.js`, `js/gen/mosaic.js`, `js/data/catalog.js`, `js/ui/ops.js`, `js/gen/patterns.js`, `js/ui/palette.js`.

## 2026-12-07 (12) — Goal chỉ chọn từ All objects
- Thứ tự brief: All objects trước, Goal sau, kèm dòng hướng dẫn "Bước 1 / Bước 2".
- Nút ★ trên mỗi object chưa là goal: chọn object đó làm goal (tối đa 4).
- "+ Goal" và bấm vào item của goal mở bảng chọn chỉ gồm các object trong All objects chưa làm goal; All objects trống thì báo thêm object trước.
- Goal lấy SL theo object nguồn; vẫn đồng bộ SL hai chiều và xoá một bên là xoá hai bên.
- `syncGoalRows` chỉ gắn/bỏ cờ goal (không tự xoá dòng); đổi item ở goal không còn đổi tên object nguồn.
- Files: `js/ui/brief-form.js`, `js/ui/picker.js` (goalPicker, setGoal, tham số `only` của objPicker).

## 2026-12-07 (13) — Max hole size / Max goal size tự tính
- Bỏ ô nhập "Max hole". Thay bằng 2 ô chỉ đọc:
  - **Max hole size**: cho hố ăn hết object trong All objects (ăn object vừa size hố, lớn lên rồi ăn tiếp; điểm theo INC, lên stage theo bảng stage), size hố = stage cuối + 1. Có dấu ! nếu còn object to hơn hố không ăn được.
  - **Max goal size**: size lớn nhất trong các goal đã chọn; chữ đỏ nếu lớn hơn Max hole size.
- Giá trị tính lại mỗi lần đổi brief (`calcHole` trong `js/ui/brief-form.js`); `b.maxHole` / `b.reqHole` vẫn dùng cho eval và vòng mở màn như cũ, số từ sheet bị ghi đè.
- Files: `js/ui/brief-form.js`, `css/panels.css`.

## 2026-12-07 (14) — Tối đa 5 goal
- Giới hạn goal từ 4 → 5 (`MAXG` trong `js/ui/picker.js`): nút ★ / + Goal, đọc brief từ sheet (Goal 1–5).
- Thêm màu G5 (tím #8e44ad) vào `GCOL`, chú thích map và ảnh PNG xuất.
- Files: `js/core/constants.js`, `js/ui/picker.js`, `js/ui/brief-form.js`, `js/data/brief-parse.js`, `js/ui/draw.js`, `js/io/export.js`.

## 2026-12-07 (15) — Cho xoá object / cả cụm vòng mở màn
- Delete / menu Xoá giờ xoá được cả cụm vòng mở màn (trước bị lọc bỏ). Xoá hết thì eval báo đỏ "Thiếu vòng mở màn".
- Bấm đúp một object trong vòng mở màn rồi Delete để xoá riêng object đó (cụm chuyển thành custom như cụm thường, vẫn là vòng mở màn, vẫn đi theo spawn).
- Chặn lỗi khi vòng mở màn đã custom: layers, transform (scale), inspector chỉ dùng `rings` khi còn rings.
- Files: `js/ui/actions.js`, `js/ui/layers.js`, `js/ui/transform.js`, `js/ui/inspector.js`.

## 2026-12-07 (16) — Chọn nhiều object khi sửa từng object
- Đang sửa object (bấm đúp vào một object): Shift + bấm thêm object, Ctrl/Cmd + bấm bỏ bớt, kéo trên vùng trống để chọn vùng (Shift/Ctrl khi kéo để thêm/bớt). Chọn được object ở nhiều cụm cùng lúc; cụm khoá bị bỏ qua.
- Kéo một object đã chọn thì di chuyển cả nhóm. Bấm vùng trống (không kéo) hoặc Esc để thoát.
- Inspector khi chọn ≥ 2 object: đổi vai trò, đổi object (catalog), bỏ object riêng, xoá hàng loạt (Delete).
- Files: `js/ui/edit-object.js` (S.objs, objList/objPick/objEach/objClear, objDelete nhiều object), `js/ui/canvas-input.js`, `js/ui/inspector.js`, `js/ui/draw.js`.

## 2026-12-07 (17) — Ký hiệu xếp tầng trên map + bộ lọc con mắt
- Điểm có nhiều object chồng nhau (tower trong combo Firework / T-guard, object sửa tay có tầng) giờ chỉ vẽ tầng trên cùng kèm badge đen **×N** ở góc. Cụm Tower đứng riêng vẫn là ▲×N. Thêm dòng vào bảng Ký hiệu.
- Nút **Lọc** (con mắt) trên toolbar: chọn một hay nhiều nhóm — Xếp tầng, Goal, Support, Filler, Object riêng, Đang chọn, Bomb/hazard. Object thuộc nhóm bật giữ nguyên, phần còn lại làm mờ (không ẩn). Nút hiện số nhóm đang bật; "Tắt lọc" để bỏ. Lựa chọn được nhớ. Ảnh PNG xuất không bị làm mờ.
- Files: `js/ui/hi-filter.js` (mới), `js/ui/draw.js`, `js/ui/toolbar.js`, `index.html`, `css/canvas.css`.

## 2026-12-07 (18) — Đổi object trong cụm → tự thêm vào All objects
- Object được đổi riêng (Đổi object… của 1 hay nhiều object, đổi object của lớp, của vòng mở màn) mà chưa có trong brief sẽ tự thêm thành một dòng All objects (cờ drawn), SL = số object đó đang có trên map.
- SL của dòng drawn đếm theo object thật của từng slot; về 0 (đổi lại / xoá / Undo) thì dòng tự bỏ, vai trò trên map được đánh số lại.
- Files: `js/ui/brief-sync.js`.

## 2026-12-07 (19) — Tay cầm xoay cụm
- Chọn cụm: ngoài nút scale ở góc trên phải, có thêm nút xoay (mũi tên vòng) ở góc trên trái khung chọn. Nắm kéo quanh tâm để xoay; snap 15°, giữ Alt để xoay từng 1°. Xem trước khung xoay + số độ, thả chuột mới áp dụng (Undo được). Vòng mở màn và cụm khoá không xoay.
- Files: `js/ui/canvas-input.js`.

## 2026-12-07 (20) — Soát đồng bộ brief ↔ map ↔ Unity
Chạy bộ kiểm tra bất biến (`tests/sync-invariants.js`) qua 25 thao tác (★, đổi/xoá goal, xoá dòng, đổi object, undo/redo, sinh lại, palette, bomb, copy/paste, vẽ, sửa object, layout trống). Lỗi tìm thấy và đã sửa:
- **Undo/redo chỉ lưu map, không lưu brief** → undo sau khi xoá goal / ★ / đổi object làm vai trò trên map trỏ sai dòng. Giờ mỗi bước undo lưu cả map + brief (`js/app/history.js`); các thao tác ở All objects / Goal (★, đổi goal, xoá, đổi object, sửa SL) đều Undo được.
- **★ một object đang là support**: các object đó trên map vẫn mang vai trò S → badge đếm 0 goal nhưng file Unity tính hết là goal. Giờ đổi vai trò S → G trên map; đổi goal sang object khác thì hai vai trò đổi chỗ (`setGoal`).
- **Palette / vẽ mặc định dùng S1** kể cả khi S1 đã là goal → thêm object mang vai trò dòng goal. Giờ lấy dòng support đầu tiên không phải goal. Thêm lưới an toàn trong `brief-sync.js`: vai trò S của dòng goal tự chuyển về G.
- **Đổi object ở All objects sang ID đã có** tạo hai dòng trùng ID. Giờ báo và chặn.
- **Cột Map mới** ở All objects: số object thật trên map (đếm giống file Unity, gồm filler dùng object đó), đỏ = nhiều hơn SL, vàng = ít hơn; tự cập nhật mỗi lần map đổi.
- **Max hole size** khi đã có map: tính trên object thật của map (gồm filler); chưa có map thì theo SL. Cập nhật cùng cột Map.
- Files: `js/app/history.js`, `js/ui/picker.js`, `js/ui/brief-form.js`, `js/ui/count-badge.js` (realCounts), `js/ui/right-panel.js`, `js/ui/brief-sync.js`, `js/ui/palette.js`, `js/ui/draw-mode.js`, `css/panels.css`, `tests/sync-invariants.js` (mới).

## 2026-12-07 (21) — Bảng chọn object không khoá theo theme
- Bảng chọn object mặc định "Mọi theme" (object cùng theme level vẫn xếp trước); đổi lọc theme thì tool nhớ cho lần sau. Bảng chọn goal (chỉ trong All objects) không lọc theme.
- Files: `js/ui/picker.js`.

## 2026-12-07 (22) — Xếp tầng khi vẽ và khi sửa object
- Chế độ vẽ: thêm thông số chung **Số tầng** (1–6) cho mọi công cụ vẽ; mỗi điểm của nét được xếp chồng N object (sl = 0…N-1), map hiện badge ×N. Lưu trong tham số nét nên Vẽ lại / scale giữ số tầng.
- Sửa object lẻ (bấm đúp): ô **Số tầng** — tăng thì chép object lên trên tại cùng điểm, giảm thì bỏ tầng trên cùng. Chọn nhiều object: ô Số tầng đặt cùng số tầng cho mọi điểm đang chọn. Undo được; cột Map / Unity đếm đủ các tầng.
- Files: `js/ui/draw-mode.js`, `js/ui/edit-object.js` (stackIdx, setStack), `js/ui/inspector.js`.

## 2026-12-07 (23) — Badge ×N luôn nằm trên cùng
- Badge số tầng ×N được vẽ sau khi vẽ hết các cụm (trước bomb), nên không còn bị object của cụm khác đè lên; thêm viền trắng cho dễ thấy. Vẫn mờ theo bộ lọc con mắt.
- Files: `js/ui/draw.js`.

## 2026-12-07 (24) — Gỡ đè giữ nguyên hình dạng cụm
- Cách cũ đẩy từng object một ra khỏi chỗ đè → cụm méo, tầng xếp chồng bị tách. Cách mới (`js/ui/overlap-fix.js`):
  1. Đè bên trong một unit: giãn đều cả unit quanh tâm (hệ số nhỏ nhất đủ hết đè, tối đa ×1.6); vòng mở màn thì nới bán kính từng vòng, tâm giữ ở spawn.
  2. Đè giữa các unit: dời nguyên khối từng unit; unit khoá và vòng mở màn đứng yên.
- Đo trên 3 seed: hình cụm méo < 1% (trước đây vỡ hình), số cặp đè 320→84, 212→86, 130→29. Phần còn lại là chỗ map quá chật (cụm kẹt giữa các cụm đứng yên) — toast báo số còn lại.

## 2026-12-07 (25) — Vẽ khi chưa chọn object: báo rõ
- Chế độ vẽ mà chưa có object (hoặc mọi mục tỉ lệ 0): bấm lên map hiện toast hướng dẫn, panel cuộn tới mục "Object vẽ" và nháy viền đỏ; mục này hiện dòng cảnh báo đỏ khi trống. Trước đây bấm vẽ không có phản hồi.
- Files: `js/ui/draw-mode.js`, `css/panels.css`.

## 2026-12-07 (26) — Gỡ đè bớt giãn
- Giãn trong cụm tối đa ×1.2 (trước ×1.6); dời cụm theo trung bình lực đẩy, nửa bước, mỗi cụm dời tối đa 2 m (trước không giới hạn, có cú đẩy thêm). Thà còn sót một ít cặp đè hơn là cụm chạy xa.
- Đo: cụm dời trung bình ~0.5–0.65 m, xa nhất 2 m (trước tới 4 m); số cặp đè 111→68, 130→26. Hai giới hạn nằm ở `FIX` đầu file `js/ui/overlap-fix.js` nếu cần chỉnh.

## 2026-12-07 (27) — Map vẽ đúng kích thước thật; bỏ báo đè "vừa chạm"
- Nguyên nhân báo đè mà nhìn không thấy: map vẽ mọi object bằng vòng tròn footprint trung bình theo size (vd Apple_Whole_3 vẽ 2.44 m nhưng collider thật 3.0 m; Banana_3 vẽ tròn 3.5 m nhưng thật 1.3 × 6.5 m), còn kiểm tra đè dùng kích thước collider thật trong Unity.
- Giờ map vẽ mỗi object bằng elip theo kích thước collider thật (`data/shape-unity.json`, cùng hệ số TOL với kiểm tra đè); thiếu số đo thì dùng footprint như cũ. Object đè nhau trên map giờ nhìn thấy đúng như khi vào Unity.
- Cặp lấn nhau dưới 5 cm (`MIN_DEPTH`) coi là vừa chạm, không tính đè (sample: 47/320 cặp thuộc loại này).
- Files: `js/ui/draw.js`, `js/sim/overlap.js`.

## 2026-12-08 (28) — Hướng object: xoay cụm / xoay object, Gỡ đè có xoay
- **Dữ liệu**: mỗi object có hướng `ya` (độ, như rotation Y trong Unity, chiều kim đồng hồ nhìn từ trên) = `c.oya` (chung cả lớp) + `c.sya[i]` (riêng, cụm custom). Xuất Unity ghi `rotation.y` (trừ góc xoay xuất map). Map vẽ elip + ảnh xoay theo hướng; kiểm tra đè tính elip đã xoay (`reach`, `needAlong` trong `js/sim/overlap.js`).
- **Xoay cụm**: Q / E và tay cầm xoay giờ quay cả hướng object theo cụm (như xoay parent). Shift+Q / Shift+E hoặc hàng nút "Hướng object" (↺15° ↻15° ↻90° 0°) chỉ xoay hướng object, vị trí giữ nguyên — có ở inspector cụm và khi chọn nhiều cụm.
- **Xoay object**: khi sửa object (bấm đúp), hàng "Hướng object" hiện góc hiện tại; Q / E xoay ±15°, Shift+Q/E ±90°. Chọn nhiều object thì xoay tất cả tại chỗ.
- **Gỡ đè** thêm bước 0 trước khi giãn/dời: object dài (tỉ lệ ≥ 1.35, vd chuối) đang đè thì thử xoay cả lớp (45/90/135°), rồi xoay riêng từng object (bước 15°), giữ hướng ít lấn nhất. Đo: 119→13, 189→102, 273→221 cặp; cụm dời TB 0.1–0.6 m. Phần còn lại chủ yếu là lớp Gen xếp quá dày (vd fort Apple_Whole_3 cần giãn ×1.5 > giới hạn ×1.2).
- Files: `js/gen/patterns.js`, `js/sim/overlap.js`, `js/ui/edit-object.js`, `js/ui/draw-mode.js`, `js/io/unity-level.js`, `js/ui/draw.js`, `js/ui/actions.js`, `js/ui/inspector.js`, `js/ui/canvas-input.js`, `js/ui/overlap-fix.js`.

## 2026-12-08 (29) — Đổi object ở All objects / Goal → đổi hết object đó trên map
- Trước: chỉ object theo vai trò đổi theo; object đặt riêng (đổi object từng điểm, object của lớp/vòng mở màn, xen tier, mục vẽ) vẫn giữ ID cũ.
- Giờ `replaceObjId` đổi mọi chỗ chỉ thẳng tới ID cũ sang ID mới (kèm size), toast báo số object riêng đã đổi. Filler dùng object đó cũng theo luôn. Undo được.
- Files: `js/ui/picker.js`.

## 2026-12-08 (30) — Combo trong thư viện luôn dựng được
- Trước: combo cần support đúng tỉ lệ size (vd lõi to + viền nhỏ); brief thiếu size đó (hay layout trống) thì báo "Không dựng được combo này" — 8/15 combo hỏng với brief trống.
- Giờ `comboSure`: thử với support trong brief; thiếu thì bù các size còn thiếu bằng object gợi ý (`suggestId`: theme của level, không phải container → theme khác cùng size). Lớp bù được gán object cụ thể nên tự vào All objects (SL theo map); đổi ở All objects là thay hết. Toast báo object nào được dùng tạm. Preview thư viện cũng dùng cách này. Thử với layout trống: 15/15 combo dựng được.
- Files: `js/ui/palette.js`.

## 2026-12-08 (31) — Tay cầm xoay riêng cho object
- Khi đang sửa object (bấm đúp): object chính có nút xoay (vòng cam) ở góc trên phải; nắm kéo vòng quanh để xoay mọi object đang chọn tại chỗ (snap 15°, giữ Alt để xoay từng 1°), hiện số độ (↻ = theo chiều kim đồng hồ như Unity). Undo được.
- Object đang chọn có mũi tên cam chỉ hướng (trục Z của object) — thấy được xoay cả với object tròn.
- Files: `js/ui/canvas-input.js`, `js/ui/draw.js`.

## 2026-12-08 (32) — Kéo cạnh khung để giãn / co cụm theo một chiều
- Khung chọn cụm có 4 tay cầm ở giữa 4 cạnh. Kéo cạnh trái / phải để đổi chiều ngang, trên / dưới để đổi chiều dọc; cạnh đối diện đứng yên. Xem trước khung mới + kích thước (m); thả chuột mới áp dụng, Undo được.
- Số object tự tăng / giảm, khoảng cách giữa object giữ như cũ, hình được kéo giãn theo chiều đó (`stretchUnits` trong `js/ui/transform.js`):
  - pattern viền (vòng, khung, đường, sao, tim…): kéo giãn đường viền rồi rải lại dọc đường (vòng thành elip);
  - pattern lấp diện tích: lấy hình kéo giãn làm khuôn, lấp lưới cùng bước (lưới vuông cho grid/rows/bricks…, lục giác cho còn lại);
  - cụm vẽ tay: giãn điểm điều khiển rồi vẽ lại.
- Vai trò, object riêng, số tầng, hướng của mỗi điểm mới lấy theo điểm gốc gần nhất. Lớp chuyển sang dạng điểm tự do (không hiện nhãn "đã sửa tay"). Cụm khoá, vòng mở màn, bomb không giãn.
- Files: `js/ui/transform.js`, `js/ui/canvas-input.js`.

## 2026-12-08 (33) — Sửa lỗi object "nhảy" sang loại khác khi sửa cụm gần nhau
Nguyên nhân và cách sửa:
- **Đồng bộ brief đổi nhầm cụm sửa tay**: bước gắn object vẽ vào All objects chạy cho mọi lớp dạng điểm tự do (kể cả lớp vừa bấm đúp sửa), đổi vai trò từng điểm và ghi đè vai trò cả lớp bằng vai trò điểm đầu tiên → cụm Cherry thành Kiwi. Giờ chỉ chạy cho cụm vẽ tay (`js/ui/brief-sync.js`).
- **Đổi vai trò không làm mới bộ nhớ đệm**: `remapRoles` đổi vai trò từng điểm nhưng không tăng `ver`, map vẫn vẽ vai trò cũ rồi "nhảy" khi có thao tác khác. Giờ tăng `ver` (`js/ui/brief-form.js`).
- **Bảng lớp với lớp đã sửa tay**: đổi vai trò / object ở bảng lớp chỉ đổi thông tin chung của lớp, còn map đọc theo từng điểm → chọn lại không ăn. Giờ ghi cho mọi điểm của lớp; bảng hiện vai trò / object chiếm đa số thật trên map, báo "lẫn nhiều loại" nếu có (`js/ui/layers.js`).
- **Bấm trúng object của cụm bên cạnh**: chọn object theo hình elip thật (kích thước + hướng), nằm trong nhiều object thì lấy cái con trỏ gần tâm nhất, ưu tiên tầng trên (`hitSlot` trong `js/ui/edit-object.js`).

## 2026-12-08 (34) — Soát các thao tác làm object "nhảy"
- Rà mọi chỗ đổi vai trò / object / size của cụm. Lỗi cùng loại với mục 33 còn ở: menu nhanh "Đổi vai trò" / "Đổi pattern", ô Vai trò trong chi tiết lớp, ô Size của lớp — với lớp đã sửa tay chỉ đổi thông tin chung, map không đổi. Giờ đi qua `setClumpRole` / `setClumpPat` (`js/ui/edit-object.js`): ghi cho mọi điểm; đổi pattern của lớp sửa tay thì dựng lại pattern mới cùng số object.
- Kiểm tra ổn định (`tests/stability-snap.js`): chụp object thật của từng cụm trước/sau 20 thao tác (bấm đúp, kéo, xoay object/cụm, tầng, phóng to, kéo giãn, đổi vai trò, đổi pattern, gỡ đè, ★, sửa SL, undo/redo, lọc, copy/paste, thêm combo, vẽ lại panel) — cụm không bị đụng tới không đổi object nào; ★ chỉ đổi nhãn S→G của đúng object đó.
- Files: `js/ui/edit-object.js`, `js/ui/menu.js`, `js/ui/layers.js`, `js/ui/inspector.js`, `tests/stability-snap.js` (mới).

## 2026-12-08 (35) — Object quyết định vai trò (hết "dính" goal giữa hai cụm)
- Lỗi: một điểm / lớp / vòng có object riêng (vd Kiwi) nhưng vẫn mang vai trò cũ (vd S1 của Cherry). Khi ★ Cherry làm goal, S1 → G1 nên Kiwi cũng thành "G1" (nhãn G1 trên map, badge đếm sai), nhìn như cụm bên cạnh dính theo.
- Sửa (`js/ui/brief-sync.js`, chạy mỗi lần vẽ lại panel): object riêng ở điểm (`sid`), lớp (`objId`), vòng mở màn (`id`), mục vẽ (`id:`) đều được chuyển thành vai trò của chính object đó (dòng Goal / All objects của nó; chưa có thì thêm dòng). Không đổi object nào trên map, chỉ sửa nhãn / vai trò; file Unity giữ nguyên (đã đối chiếu 2 seed). Layout đã bị lỗi sẽ tự đúng lại khi mở.

## 2026-12-08 (36) — "Xen tier" → "Xen kẽ": cùng hoặc khác size, xen theo từng đường
- Đổi tên toán tử thành **Xen kẽ**. Bật lên thì hỏi object xen: chọn trong Goal / All objects (cùng size xếp trước) hoặc từ catalog — cùng size hay khác size đều được; bỏ giới hạn "phải nhỏ hơn 1 size", không còn chặn cụm goal / size 1.
- Cách xen: pattern dạng đường (vòng, vòng đồng tâm, xoắn, cung, khung, sao, tim, tia…) xen từng cái dọc mỗi đường, đường kế tiếp lệch một nhịp; pattern lưới / lấp diện tích tô 2 màu theo lân cận → lưới vuông thành bàn cờ.
- Object xen nằm trong brief thì mang đúng vai trò của nó (G/S), không thì là object riêng (tự vào All objects).
- Layout cũ bật Xen tier mà chưa chọn object vẫn dùng support nhỏ hơn 1 size như trước.
- Files: `js/gen/patterns.js` (interSrc, idRole, paritySeq, parity2), `js/ui/ops.js` (pickInter), `js/core/constants.js`.

## 2026-12-08 (37) — Xen kẽ chạy cả với cụm lưới caro (checker / bricks)
- Lỗi: cụm lưới caro đã có sẵn điểm xen (ô 'alt'). Cách tô 2 màu tính trên mọi điểm nên các điểm còn trống rơi hết vào cùng một màu → chọn object xen (kể cả từ catalog) không có tác dụng.
- Sửa: chỉ tô trên các điểm được phép xen (chưa có object / vai trò riêng, không phải ô 'alt'), bước lân cận lấy theo khoảng cách thật giữa chúng (lưới chéo cũng xen được). Đo trên layout mẫu: cụm caro 0 → 6/14 điểm được xen.
- Files: `js/gen/patterns.js`.

## 2026-12-08 (38) — Bỏ goal ≠ xoá object; pattern thư viện đẹp + không dính; bút Vuông
- **× ở Goal** giờ chỉ bỏ vai trò goal: object ở lại All objects, trên map các object đó chuyển G → S của dòng đó (không mất, không đổi object). **× ở All objects** mới xoá hẳn (cả goal nếu có), các object đó trên map thành filler.
- **Pattern đơn từ thư viện**: trước luôn dựng 12 object size 1 bất kể object thật → object to hơn bước rải nên dính, hình vỡ. Giờ size theo object của vai trò, số lượng theo bảng `BESTN` (đã soát hình: vòng 12, lưới 16, lục giác 19, tam giác 15, sao 25, tim 16, chữ thập 13…). Preview thư viện dùng cùng thông số.
- Cụm mới thả từ thư viện (pattern và combo) tự dời tới chỗ trống gần nhất (tối đa 24 m) nếu chạm cụm có sẵn, giữ nguyên hình; toast báo đã dời bao xa (`placeFree`).
- **Chế độ vẽ: công cụ Vuông** (phím 5): kéo chéo ra khung chữ nhật, object rải đều 4 cạnh, luôn có object ở 4 góc; "Số hàng viền" để lồng nhiều khung; "Giữ vuông" hoặc giữ Shift khi kéo để ra hình vuông. Kéo góc để chỉnh như Lưới.
- Files: `js/ui/brief-form.js`, `js/ui/palette.js`, `js/ui/draw-mode.js`, `js/draw/tools.js` (rectStroke).

## 2026-12-08 (39) — Lớp nhiều loại object hiện đủ; Xen kẽ cho cụm sửa tay / nét vẽ
- Bảng lớp: lớp có nhiều loại object (nét vẽ nhiều mục như lưới bàn cờ, xen kẽ, sửa từng object) hiện thêm dòng thành phần "S1 · Apricot ×15  S4 · Banana_3 ×15…" — trước chỉ hiện loại chiếm đa số nên trông như cụm không nhận object đan.
- Xen kẽ giờ áp được cho lớp đã sửa tay và nét vẽ: xen trên các điểm đang mang vai trò chính của lớp (chưa đặt object riêng), nên lưới bàn cờ 2 mục sẽ đan thêm mục thứ 3 thay vì thay hẳn một mục.
- Files: `js/gen/patterns.js`, `js/ui/layers.js`, `css/panels.css`.

## 2026-12-08 (40) — Xếp tầng theo loại object trong cụm
- Inspector cụm có mục **Xếp tầng theo loại**: liệt kê từng loại object trong cụm (ảnh, tên, số điểm) kèm ô số tầng. Đổi số → mọi điểm của loại đó trong cụm (mọi lớp) chồng đúng số tầng đó (1 = không chồng); loại khác giữ nguyên. Undo được; lớp chưa sửa tay sẽ chuyển sang dạng điểm tự do.
- Files: `js/ui/edit-object.js` (stackTypes, stackByType), `js/ui/inspector.js`, `css/panels.css`.

## 2026-12-08 (41) — Vẽ "Lặp theo thứ tự" với hơn 2 object
- Lỗi: ô Chuỗi mặc định là "1,2" nên chọn 3–4 object thì chỉ 2 mục đầu được vẽ; lưới Bàn cờ cũng cứng 2 mục.
- Sửa: Chuỗi để trống = lần lượt mọi mục (gợi ý "1,2,3…" theo số mục hiện có); giá trị cũ "1,2" khi có hơn 2 mục cũng hiểu là mọi mục. Vẫn nhập được chuỗi riêng (vd 1,1,2,3). Lưới Bàn cờ lặp n mục theo đường chéo (2 mục vẫn là bàn cờ như cũ). Áp cho mọi công cụ vẽ (đã thử lưới vuông / bàn cờ / so le, đường, vòng, vuông với 3–4 mục).
- Files: `js/ui/draw-mode.js`, `js/draw/tools.js`.

## 2026-12-08 (42) — Chọn hình khi thêm lớp trong / ngoài
- Cạnh nút "+ Lớp trong / + Lớp ngoài" có ô **Hình**: Tròn (như cũ), Chữ nhật (ôm sát cụm hiện tại), Vuông, Thoi. Lớp ngoài bao quanh mọi object của cụm cách một bước; lớp trong lấy khoảng trống còn lại ở tâm. Tool nhớ lựa chọn. Vòng mở màn vẫn chỉ thêm vòng tròn.
- Files: `js/ui/layers.js`.

## 2026-12-08 (43) — Tam giác (vẽ + lớp), pattern Bát quái
- **Vẽ: công cụ Tam giác** (phím 6): kéo chéo ra hộp, tam giác đỉnh ở cạnh trên, đáy ở cạnh dưới; object rải đều 3 cạnh, luôn có object ở 3 đỉnh; "Số hàng viền" lồng tam giác vào trong (thu về tâm nội tiếp); "Tam giác đều" hoặc giữ Shift để ra tam giác đều.
- **+ Lớp trong / ngoài**: ô Hình thêm **Tam giác** (pattern mới `triR`, khung tam giác đều đỉnh hướng lên). Lớp ngoài ôm mọi object của cụm theo 3 cạnh, cách một bước.
- **Thư viện pattern: Bát quái** (`bagua`): Thái cực ở giữa (vòng + đường chữ S + 2 chấm âm dương) và 8 quẻ Tiên thiên quanh tâm (Càn, Đoài, Ly, Chấn, Khôn, Cấn, Khảm, Tốn), mỗi quẻ 3 hào — hào liền 3 object, hào đứt 2 object chừa khe. Khoảng 83 object, size theo object của vai trò.
- Files: `js/gen/patterns.js` (triR, bagua), `js/core/constants.js`, `js/ui/palette.js`, `js/ui/draw-mode.js`, `js/draw/tools.js` (triStroke), `js/ui/layers.js`, `js/ui/transform.js`.

## 2026-12-09 (44) — Đồng bộ code repo với artifact (sửa từ phiên khác)
Một phiên khác đã sửa thẳng trên artifact mà chưa ghi vào repo. Đã đối chiếu sha256 toàn bộ file artifact ↔ repo: khác ở 5 file JS, nay chép vào repo (`catalog.json` chỉ khác định dạng, nội dung trùng — giữ bản repo). Nội dung các thay đổi đó:
- **Phím kiểu Unity** (`js/ui/canvas-input.js`, `js/ui/help.js`): giữ **Q** + kéo chuột trái = kéo map (Hand); nhấn nhả Q không kéo = xoay như cũ. Giữ **W** + kéo ở bất kỳ đâu = dời vùng đang chọn (bấm vào cụm chưa chọn thì chọn luôn; đang sửa object thì dời object). Nhả phím / rời cửa sổ thì trả lại con trỏ.
- **Đổi object ở All objects** (`js/ui/picker.js`): filler đang hiện object cũ (vì là support cùng size) cũng nhận vai trò dòng đó nên đổi theo (`claimFillers`); đổi size thì cập nhật mọi chỗ mang vai trò đó kể cả wrap / alt / vòng / từng điểm lớp sửa tay (`resizeRoles`). Toast gộp số object riêng + filler đã đổi.
- **Tránh đè cho cụm có sẵn** (`js/ui/inspector.js`): hàng "Tránh đè Có / Không" trong inspector cụm (và khi chọn nhiều cụm). Có: bỏ các object của cụm đang đè lên cụm khác, lưu lại để trả; Không: trả lại. Cụm vẽ tay thì đổi tham số tránh đè của nét rồi vẽ lại. Bấm Có lần nữa sau khi dời cụm để kiểm tra lại.
- **Mặc định vẽ** (`js/ui/draw-mode.js`): Tránh đè = Không; Trộn = Lặp theo thứ tự.

## 2026-12-09 (45) — Tránh đè cụm theo kích thước thật
- Nút "Tránh đè" ở inspector cụm trước kiểm tra bằng vòng tròn size trung bình; giờ dùng elip collider thật + hướng object (cùng chuẩn với Gỡ đè / file Unity), lấn < 5 cm coi như vừa chạm. Mặc định cụm vẫn là Không (chỉ bật khi bấm Có).
- Files: `js/ui/inspector.js`.
