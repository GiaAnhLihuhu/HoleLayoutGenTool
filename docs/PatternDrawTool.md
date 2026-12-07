# PatternDrawTool.md — Chức năng vẽ pattern (kéo thả) cho Hole Layout Tool

Bản thiết kế, viết ngày 2026-12-07. **Đã làm bước 1–2 + Bút rải** (xem mục 7). Mục đích: cho level designer **vẽ trực tiếp một cụm** lên map (kéo đường, kéo vòng, kéo lưới, quét bút) thay vì chỉ chọn pattern có sẵn rồi chỉnh số.

Nguồn tham khảo: bộ **Prefab World Builder** (PluginMaster, `Assets/PluginMaster/DesignTools/Editor/PrefabWorldBuilder/`) mà team đang có trong Unity. Nó hiện 3 thanh công cụ trên Scene view:

- `PWB/Prop Placement Tools`
- `PWB/Selection Tools`
- `PWB/Grid Tools`

Tài liệu này tóm tắt các tool đó (đọc từ code), rồi chọn phần đáng làm lại trên canvas 2D của tool.

---

## 1. Prefab World Builder đang có gì

### 1.1 Prop Placement Tools

| Tool | File | Cách dùng | Tham số chính (field trong code) |
|---|---|---|---|
| **Pin** | `PinManager.cs` | Đặt từng object một tại con trỏ, xoay / scale trước khi thả | `repeat` (giữ tool để đặt tiếp), `avoidOverlapping`, `snapRotationToGrid` + `rotationSnapValue` |
| **Brush** | `BrushstrokeManager.cs`, `ToolBase.cs` (`BrushToolBase`) | Quét bút, rải object trong vùng bút | `BrushShape` POINT / CIRCLE / SQUARE, `radius`, `density` (0–100), `randomizePositions` + `randomness`, `SpacingType` AUTO / CUSTOM, `orientAlongBrushstroke` |
| **Gravity** | `GravityToolManager.cs` | Như Brush nhưng thả từ trên cao, chạy mô phỏng vật lý cho object tự rơi, tự chồng | `height`, `simData` (thời gian mô phỏng…), `createTempColliders` |
| **Line** | `LineManager.cs` | Bấm các điểm điều khiển để vẽ đường, object rải đều dọc đường | `SegmentType` STRAIGHT / CURVE (Bezier), `closed` (khép kín), `SpacingType` BOUNDS (theo kích thước object) / CONSTANT, `spacing`, `gapSize`, `objectsOrientedAlongTheLine` |
| **Shape** | `ShapeManager.cs` | Kéo tâm → bán kính, ra hình tròn hoặc đa giác, object rải trên viền | `ShapeType` CIRCLE / POLYGON, `sidesCount`, `arcAngle` (vẽ cung < 360°), kế thừa toàn bộ spacing của Line |
| **Tiling** | `TilingManager.cs` | Kéo một hình chữ nhật, lấp đầy bằng lưới object | `cellSizeType` SMALLEST_OBJECT / BIGGEST_OBJECT / CUSTOM, `cellSize`, `spacing` (x, z), `rotation` |
| **Replacer** | `ReplacerManager.cs` | Bút tròn quét qua object có sẵn, thay bằng object đang chọn | `keepTargetSize`, `PositionMode` CENTER / PIVOT / ON_SURFACE, bộ lọc modifier |
| **Eraser** | `EraserManager.cs` | Bút tròn quét để xoá object | bộ lọc modifier: chỉ xoá theo palette / brush / layer / tag, `allButSelected` |

**Brush dùng chung cho mọi tool** (`PaletteManager.cs`):
- Một brush có thể chứa nhiều prefab (**Multibrush**), mỗi prefab có `frequency` (trọng số).
- `FrequencyMode`:
  - RANDOM: bốc theo trọng số;
  - PATTERN: theo chuỗi lặp, ví dụ `"1,2,1,3"`.
- Mỗi prefab có tuỳ chọn xoay ngẫu nhiên (`addRandomRotation`, `rotationFactor`, `rotateInMultiples`), scale ngẫu nhiên, lật.

### 1.2 Selection Tools

| Tool | File | Cách dùng | Tham số chính |
|---|---|---|---|
| **Selection** | `SelectionToolManager.cs` | Chọn nhóm object, hiện handle di chuyển / xoay / scale cả nhóm theo hộp bao | `move`, `rotate`, `scale`, `handleSpace` / `boxSpace` (Self / World), lọc theo palette / brush / layer / tag |
| **Circle Select** | `CircleSelectManager.cs` | Quét bút tròn để chọn | `radius`, cùng bộ lọc |
| **Extrude** | `ExtrudeManager.cs` | Kéo handle của nhóm đang chọn để **nhân bản liên tiếp** theo một hướng | `SpacingType` BOX_SIZE (sát nhau) / CUSTOM, `spacing`, `multiplier`, `eulerOffset`, xoay ngẫu nhiên, `RotationAccordingTo` |
| **Mirror** | `MirrorManager.cs` | Lật nhóm đang chọn qua một mặt phẳng | `MirrorAction` TRANSFORM (lật tại chỗ) / CREATE (tạo bản sao đối xứng), `reflectRotation`, `invertScale` |

### 1.3 Grid Tools (`SnapManager.cs`, `SnapSettingsWindow.cs`)

- Bật / tắt **snap** theo từng trục, bật / tắt **hiện lưới**.
- `step` (bước lưới x, y, z), `origin` + `rotation` của lưới, `lockedGrid` (khoá gốc lưới).
- **Radial grid**: `radialStep` (bước bán kính), `radialSectors` (số múi), `snapToRadius`, `snapToCircunference`.
- `majorLinesGap` (đường lưới đậm mỗi N ô), `midpointSnapping` (snap cả điểm giữa ô).
- Nhiều gốc lưới đặt tên (`origins`), chọn gốc đang dùng.

---

## 2. Cái gì đáng đưa vào Hole Layout Tool

Tool của mình là **canvas 2D nhìn từ trên**: một object là một slot có size và vai trò (G / S / F). Vì vậy:

- Bỏ phần 3D: surface, projection, gravity mô phỏng thật, xoay theo mặt nghiêng.
- Giữ phần **hình học sinh vị trí** (line, shape, tiling, brush) và **thao tác nhóm** (select, extrude, mirror, snap).

| PWB | Trong Hole Layout Tool | Ưu tiên |
|---|---|---|
| Pin | Đã có (Thư viện → bấm lên map). Thêm: đặt **một object** bất kỳ, giữ Shift để đặt liên tục | Có sẵn, mở rộng nhẹ |
| Line | **Vẽ đường**: bấm từng điểm (hoặc kéo), Enter để xong; thẳng / cong; khép kín thành vòng | **P1** |
| Shape | **Vẽ vòng / đa giác**: kéo từ tâm ra; tròn hoặc N cạnh; cung < 360°; thêm số vòng đồng tâm | **P1** |
| Tiling | **Vẽ lưới**: kéo hình chữ nhật; ô = footprint của object; kiểu lưới vuông / so le (hex) / bàn cờ | **P1** |
| Brush | **Bút rải**: quét qua map, rải object theo mật độ; dùng cho pile / spread / lấp chỗ trống | P2 |
| Gravity | Không làm (không có vật lý). Thay bằng "rải dày, không chồng" của Brush | — |
| Eraser | **Tẩy**: bút tròn xoá slot | **P1** |
| Replacer | **Thay**: bút tròn đổi object / vai trò của slot | P2 |
| Selection | Đã có (click, Shift+click, kéo khung, kéo cụm, Q / E xoay, [ ] giãn) | Có sẵn |
| Circle Select | Bút tròn chọn **từng object** (không phải cả cụm) để sửa / xoá | P3 |
| Extrude | **Kéo nhân bản**: chọn cụm, kéo handle → lặp cụm theo hướng, khoảng cách tự sát hoặc tuỳ chỉnh | P2 |
| Mirror | **Đối xứng**: tạo bản sao qua trục dọc / ngang / chéo đi qua spawn hoặc qua tâm cụm | P2 |
| Grid / Snap | Lưới vuông bước 0.5 m hoặc theo footprint; **lưới tròn quanh spawn** (bước bán kính, số múi); khoá gốc | **P1** |
| Multibrush + PATTERN | **Brush nhiều object**: chọn 1 hay nhiều mục (G1, S2, object catalog), trộn theo trọng số hoặc theo chuỗi lặp `1,2,1…`. Dùng luôn cho xen tier | **P1** |

---

## 3. Thiết kế chức năng "Vẽ pattern"

### 3.1 Giao diện

- Thêm nhóm **Vẽ** trên toolbar: Đường · Vòng · Lưới · Bút · Tẩy · Thay · Đối xứng · Lưới snap. Phím tắt gợi ý:

  | Phím | Tool |
  |---|---|
  | 1 | Đường |
  | 2 | Vòng |
  | 3 | Lưới |
  | 4 | Bút |
  | X | Tẩy |
  | M | Đối xứng |
  | # | Bật / tắt snap |

  Esc để thoát tool.
- Khi một tool vẽ đang bật, panel phải hiện **Thuộc tính tool**, thay cho phần Cụm đang chọn:
  - **Brush**: danh sách mục đang vẽ (ảnh + vai trò + size), trọng số hoặc chuỗi lặp. Mặc định lấy từ brief: các goal và support pack, kèm **số còn lại** so với brief.
  - **Khoảng cách**: theo footprint (sát, k_pitch 1.0–1.6) hoặc hằng số (m).
  - Tham số riêng tool (bảng 3.2).
- Trong lúc kéo: **preview mờ** các slot sẽ tạo, đếm số object; slot đè lên slot có sẵn tô đỏ. Tuỳ chọn "Tránh đè" bỏ các slot đó (giống `avoidOverlapping`).
- Thả chuột / Enter: tạo **một unit mới** (các lớp có trong bảng sửa cụm). Undo một bước.

### 3.2 Tham số từng tool

| Tool | Thao tác chuột | Tham số |
|---|---|---|
| Đường | Bấm các điểm; kéo giữa hai điểm để uốn cong; bấm điểm đầu để khép kín; Enter xong | thẳng / cong, khép kín, khoảng cách, bỏ khe (`gapSize`), số hàng song song (1–3) |
| Vòng | Kéo từ tâm ra bán kính; lăn chuột đổi số cạnh | tròn / N cạnh (3–12), cung (90–360°), số vòng đồng tâm, xoay |
| Lưới | Kéo khung chữ nhật; Shift để ra hình vuông | kiểu: vuông / so le (hex) / bàn cờ 2 object / chỉ viền; khoảng cách x, z; xoay 0 / 45° |
| Bút | Giữ chuột và quét | hình bút tròn / vuông, bán kính, mật độ 0–100, độ lộn xộn |
| Tẩy | Giữ và quét | bán kính; chỉ xoá vai trò đang chọn (lọc giống modifier của PWB) |
| Thay | Giữ và quét | bán kính; đổi sang mục brush đang chọn; giữ size hay theo object mới |
| Đối xứng | Chọn cụm → chọn trục | trục dọc / ngang / chéo, qua spawn hay qua tâm cụm, tạo bản sao hay lật tại chỗ |
| Kéo nhân bản | Chọn cụm → kéo handle mũi tên | khoảng cách sát (theo hộp bao) / tuỳ chỉnh, số bản sao |

### 3.3 Lưới snap

- **Vuông**: bước 0.5 m mặc định, hoặc "theo footprint" của mục brush đầu tiên. Gốc ở spawn, có thể khoá.
- **Tròn quanh spawn**: bước bán kính = footprint × k_pitch, số múi 6 / 8 / 12. Hợp với tư duy "vòng" của level hố đen.
- Vẽ lưới mờ trên canvas khi bật; đường đậm mỗi 5 ô.

---

## 4. Dữ liệu và cách nối vào code hiện tại

- Mỗi nét vẽ sinh ra một danh sách điểm `{x, z, t, r, oid}`. Lưu thành **unit tuỳ chỉnh** dùng kiểu sẵn có `pat: 'poly'` (mảng `pts / sr / st / sl / sid`, như khi sửa từng object). Không cần pattern mới trong `gen/patterns.js`.
- Mỗi nét = một lớp. Vẽ thêm nét khi đang chọn một unit thì **thêm lớp vào unit đó**, có tuỳ chọn.
- Lưu **tham số của nét** (`draw: { tool, params, controlPoints }`) trong clump. Nhờ vậy chọn lại nét đó có thể **sửa tham số** (đổi khoảng cách, số cạnh…) và sinh lại điểm, thay vì chỉ còn đống điểm chết.
- Unity JSON, Layout JSON, undo / redo, copy / paste, bảng sửa cụm dùng được ngay vì vẫn là clump.
- Module mới:

  | Module | Vai trò |
  |---|---|
  | `js/draw/tools.js` | Hình học thuần: line, bezier, shape, tiling, brush. Không đụng DOM, test được bằng Node |
  | `js/draw/brush.js` | Chọn mục theo trọng số / chuỗi lặp |
  | `js/draw/snap.js` | Lưới vuông / tròn |
  | `js/ui/draw-mode.js` | Chuột, preview, panel thuộc tính |

---

## 5. Lộ trình đề xuất

| Bước | Nội dung | Xong khi |
|---|---|---|
| 1 | Snap (vuông + tròn), brush nhiều mục từ brief, preview + đếm còn lại | Bật tool, thấy preview đúng footprint |
| 2 | **Đường, Vòng, Lưới, Tẩy** | Vẽ được 3 kiểu cụm cơ bản, xoá được từng slot |
| 3 | Sửa lại tham số nét đã vẽ, tránh đè | Chọn nét cũ, đổi khoảng cách, cụm cập nhật |
| 4 | Bút, Thay, Đối xứng, Kéo nhân bản | Đủ bộ như PWB, phần 2D |

## 6. Đã chốt (2026-12-07)

1. **Vẽ tự do.**
   - Số trên map cứ theo nét vẽ.
   - Khi một goal / support vượt số trong brief, góc trên phải map hiện bảng nhỏ "Vượt số lượng đề xuất" (vai trò, số trên map / số brief, +chênh).
   - Bấm **Chấp thuận** để ghi số trên map vào brief.
2. **Nét vẽ mới luôn là cụm riêng.**
   - Chọn một cụm → **Vẽ lại** để vẽ lại cụm đó (tương đương edit).
   - Cụm vẽ tay hiện lại các điểm điều khiển: kéo một điểm là cụm cập nhật ngay.
   - Cụm sinh tự động: vào chế độ vẽ với đúng các object của cụm, nét mới thay cho cụm cũ.
3. **Snap tối ưu**: không bật / tắt lưới riêng. Điểm tự hút vào spawn, tâm cụm, điểm điều khiển gần (trong khoảng 12 px); còn lại làm tròn 0.25 m. Giữ **Alt** để tắt.
4. Chưa cần lưu nét thành mẫu.

## 7. Đã làm

| Phần | Module |
|---|---|
| Hình học đường (thẳng / cong Catmull-Rom, khép kín, nhiều hàng), vòng (tròn / N cạnh, cung, nhiều vòng), lưới (vuông / so le / bàn cờ / viền), bút rải, lọc đè | `js/draw/tools.js` |
| Chế độ vẽ: 5 tool Đường · Vòng · Lưới · Bút rải · Tẩy (phím 1 2 3 4 X), preview mờ + đếm object, điểm đè tô đỏ, brush nhiều mục (theo tỉ lệ hoặc lặp theo chuỗi `1,2,1`), khoảng cách theo footprint, Vẽ lại | `js/ui/draw-mode.js` |
| Bảng vượt số lượng + Chấp thuận | `js/ui/count-badge.js` |
| Cụm vẽ lưu `draw: { tool, p, ctrl, items }` cạnh dữ liệu `poly` | |

Chưa làm: Thay (Replacer), Đối xứng (Mirror), Kéo nhân bản (Extrude).
