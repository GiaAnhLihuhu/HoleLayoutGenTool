# HoleLayoutTool.md — Tool gen layout cho Hole Em All / Hunt It All

Spec để build tool. Bản 4, ngày 2026-12-04. Liên quan:

- `JSON.md`: format Level JSON mà Unity import.
- `GEN_LEVEL_TOOL.md`, `PROP_ARRANGEMENT_TOOL.md`: các tool trong Unity Editor hiện có.
- `CLAUDE-hole-em-all-codebase.md`: codebase.
- **`PatternGuideline.md` (bản 3)**: phân tích mẫu Level_Hard_2, unit combo lồng / trộn vai trò, belt và hàng rào, luật khảm, luật rải goal, hàm điểm. Mục 3 dưới đây là phần tool phải làm; chi tiết hình học ở file đó.
- **Hướng dẫn sử dụng tool**: mục 12.

**Thay đổi bản 4 (sau feedback 2026-12-04):**

1. Bỏ mô hình "khu tách rời nối bằng phố". Map là **một tấm khảm kín** trong một outline; khu (district) chỉ còn là **dải tiến độ mềm** theo khoảng cách từ spawn.
2. Unit là **combo 2–4 pattern lồng / ghép, trộn vai trò**, không phải một pattern đơn.
3. **Goal rải khắp map** theo kế hoạch vùng 3×3 (mục 3.7).
4. **Cấm dải dài vô nghĩa kéo ra ngoài**; dải dài chỉ là belt ôm mép.
5. Item trong brief: **size cố định theo Object Catalog**, chọn object bằng ảnh.

Các phần đối chiếu với code Unity đều ghi rõ file nguồn. Phần nào chưa đọc được giá trị thật thì đánh dấu **⚠ cần chốt**.

---

## 0. Mục tiêu và những gì đã chốt

Một **web tool chạy trong trình duyệt**, publish thành artifact để chia sẻ link cho team.

| Chức năng | Việc của nó | Output |
|---|---|---|
| **1. Layout Generator** | Brief level → sinh layout khảm gồm unit và slot → designer chỉnh, kéo thả, duyệt | **Layout JSON** (chưa gắn object) + PNG |
| **2. Object Fill** | Layout JSON → gắn object thật từ Object Catalog → preview 2D + 3D | **Level JSON** import thẳng vào Unity + PNG |
| **Phụ: Bulk + Thống kê** | Nhiều brief / nhiều layout → gen hàng loạt | **ZIP** + **Excel thống kê** |

**Đã chốt:**

- Input: dán từ Google Sheet, hoặc upload **.xlsx / .csv** tab *V1 Plan (L1-300)*, kèm form sửa tay. Tool có nút **Cấu trúc file** mô tả cột và tải file mẫu.
- **Item goal / support chọn từ Object Catalog bằng ảnh. Size là của object, không sửa tay.** Size trong sheet chỉ để đối chiếu (lệch thì cảnh báo).
- Chỉ tải file về máy, không có kho chung. Các nút tải gom thành một cụm **"Tải về"** có icon.
- Mọi ô nhập, nút, mã lỗi có **tooltip** giải thích.
- Preview 2D và 3D xoay được (vẽ khối, không dùng mesh thật).
- **Spawn đa dạng**: giữa, mép, góc, lệch tâm, tự do. Khi export, dời layout để spawn về `(0,0,0)`.
- **Viền map mô phỏng đúng `GroundGenerator`** của Unity.
- **Bắt buộc có vòng đồ nhỏ bao quanh hố** (Opening ring).
- **Bố cục tổng thể là ưu tiên số 1**: kín, có landmark lặp lại, không lỗ, không dải lạc (mục 3).
- **Goal rải nhiều vùng**, có dồn một phần nhưng không dồn hết (mục 3.7).
- Ghi rõ cơ chế tích điểm để lớn hố (mục 4).
- Khi fill object phải tránh: quá gần, overlap, chìm, lơ lửng (mục 6).

**Claude tự giả định** (sửa nếu sai): auto-gen theo seed rồi chỉnh tay; mặc định không mirror, có toggle Trái–Phải / 4 góc.

---

## 1. Nguồn dữ liệu

### 1.1 Brief: Google Sheet `Difficulty_Generator_2_Level_Map_L1000_v5`, tab V1 Plan

| Nhóm | Cột | Tool dùng để |
|---|---|---|
| Level | `Level`, `Pack`, `Level theme`, `Phase`, `Tag`, `Threat` | Tên file, theme lọc catalog, mật độ, kiểu bomb |
| Thời gian | `Time needed (s)`, `Time limit (s)` | `timer` = Time limit |
| Hố | `Max hole size`, `Required hole size (biggest goal)` | Trần stage, kiểm tra growth |
| Goal 1–4 | `item`, `amount`, `hole size` | ID + số lượng. **Size lấy từ catalog**, `hole size` chỉ đối chiếu |
| Pattern goal | `Map patterns (per goal)` | **Hình chủ đạo** của các cụm goal đó (không phải một cụm duy nhất) |
| Bomb | `Large / Medium / Small bombs`, `… kills from hole size`, `Bomb placement (%)` | Số bomb, scale, dải |
| Support | `Support items (item x amount, size)` | Các pack. Size trong ngoặc bỏ qua, lấy catalog |
| Khác | `Goal shapes allowed`, `Hazards`, `Near-miss design`, `Notes` | Ràng buộc, marker, ghi chú |

Header có thể nằm ở một trong 15 dòng đầu. Tên cột nhận theo từ khoá, không phân biệt hoa thường. File .xlsx: ưu tiên sheet tên chứa "V1 Plan", không có thì hỏi người dùng chọn sheet.

Từ vựng pattern goal tool phải hiểu: Checkerboard, Rows, Diagonal lines, Triangle / V, Ring, Arc / wave, Double ring, Grid block, Border frame, Spiral, Clusters of 3-4, Spread singly.

### 1.2 Object Catalog (artifact *Hole Eat Bird – Object Catalog*)

`data.json` có 2.412 object: `id` (= `Prop.UniqueID`), `theme`, `pts` (= `Prop.Cost`, size tier 1–11), `size = [rộng, cao, sâu]`, `colors`, `pack`, `prefab`, `lv`, ảnh `ic`/`ip` (chunk ảnh `img/cNN.json`, mảng WebP base64).

Tool nhúng bản rút gọn (`catalog.json`) và copy 13 chunk ảnh, tải lười khi cần hiện thumbnail.

**⚠ Thiếu dữ liệu cho fill vật lý.** Cần `prop_bounds.json`: bounds collider gộp tương đối pivot (`min`, `max`), `hasMeshCollider`, `isConvex`, khối `container` / `top` (`PatternGuideline.md` §3A.2).

**Đã có một phần**: `ClaudeOutputs/prop_support_scan.tsv` và `ClaudeOutputs/catalog_support.json` (y đặt trên đất, phân loại đỡ / chứa). Còn thiếu bounds x/z và toạ độ lòng trong (thêm cột vào script quét). Luôn dùng `y` từ dữ liệu quét, không giả định.

### 1.3 Tham khảo bố cục

Rules artifact "Fruit Orchard", mẫu CGA (`ClaudeOutputs/CGALevels_report_1.html`), AIH 400 màn, SIU 400 màn (`SIU_HIA_LAYOUT/`), và **mẫu Level_Hard_2** (ảnh designer gửi 2026-12-04, phân tích ở `PatternGuideline.md` §0A). Bài học đã gộp vào mục 3.

---

## 2. Kiến trúc tool

- Một artifact HTML, 3 tab: `① Layout`, `② Fill Objects`, `③ Bulk & Stats`. Không có backend.
- File đi kèm: `catalog.json`, `img/cNN.json`, `prop_bounds.json`, `patterns.json`, `templates.json`.
- Thư viện: three.js (3D), JSZip, SheetJS (xlsx, tải khi cần), PapaParse (CSV, tuỳ chọn).
- Tải file qua capability `downloads` của artifact. Nếu trình xem chặn tải, hiện JSON để copy / ảnh để lưu.
- Mọi thứ ngẫu nhiên đều đi theo **seed** ghi trong file.

---

## 3. RULES GEN LAYOUT (mô hình khảm)

Mục tiêu: người xem nhìn map thấy **một tấm khảm có trật tự**: khung mốc rõ (landmark lặp lại), thân lấp kín bằng các unit đặc sắc, khe nhỏ đều, goal xuất hiện ở khắp nơi. Không trông random, không có lỗ, không có dải lạc.

### 3.1 Bốn tầng thiết kế

```
LEVEL ─ Khung map: outline + spawn + template (khung mốc landmark, hướng chủ đạo)
  ├─ VÙNG (Region) = lưới 3×3 trên outline     → để rải goal, cân bằng, đo đa dạng
  ├─ DẢI TIẾN ĐỘ = khoảng cách đi từ spawn, 3–4 dải → để tier support tăng mềm, đặt bomb
  └─ UNIT (combo XL / M / S) = 2–4 pattern lồng / ghép, trộn vai trò
        └─ SLOT = 1 object (size tier + vai trò)
```

Gen đi từ trên xuống: outline → khung mốc → kế hoạch rải goal → landmark → vòng mở màn → khảm unit M → khâu bằng unit S / belt → bomb. **Không rải unit tự do; không dựng khu tách rời.**

### 3.2 Tầng 1: Khung map và template

**Outline:**

- Chữ nhật bo góc, tỉ lệ 1:1 – 1:1.4 (mặc định gần vuông như mẫu Level_Hard_2).
- Diện tích = Σ footprint slot / mật độ phủ theo tag (Relief 0.30 / Normal 0.35 / Hard 0.40 / Super Hard 0.45).
- Mọi slot nằm trong outline. Đồ phủ **từ mép tới mép**; viền trống sát mép ≤ 1.5 FP[1].

**Spawn:** preset Giữa, Mép ×4, Góc ×4, Lệch tâm, Tự do. Mép / góc nghĩa là cách mép ~0.18–0.25 cạnh (đủ chỗ cho vòng mở màn), không sát mép.

**Template = bộ khung mốc landmark + hướng xoay chủ đạo:**

| Template | Mốc landmark (3–5 unit XL) | Hướng khối lớn | Hợp với spawn |
|---|---|---|---|
| **Tam giác** | 3 mốc trải rộng, cách nhau ≥ 0.45 cạnh | 0° hoặc 45° | Mọi |
| **Tứ giác** | 4 mốc gần 4 góc (cách mép ~0.2) | 0° | Giữa, lệch tâm |
| **Trục chéo** | 3–4 mốc trên một đường chéo | 45° | Góc |
| **Mandala** | 4–6 mốc trên vòng quanh tâm map | tiếp tuyến | Giữa |
| **Khu phố** | Unit xếp lưới hàng–cột thẳng, mốc ở các ô góc | 0° / 90° | Mọi |
| **Sông chữ S** | Dải unit M theo đường cong S; mốc hai bờ | theo đường cong | Mép, góc |
| **Khung + lõi** | Belt quanh ≥ 60% chu vi; mốc ở lõi | 0° | Giữa |
| **Quần đảo** | 3–5 nhóm unit có khe lớn có chủ đích, nối bằng hàng rào. **Chỉ cho Relief / Bonus ít object** | tự do | Mọi |

Luật chọn: theo spawn preset, tag, số object. Trong bulk, không cùng template cho 2 level liên tiếp, một template ≤ 30% trong một pack.

### 3.3 Tầng 2: Vùng và dải tiến độ

- **Vùng**: chia outline 3×3 (map dẹt: 2×3 / 3×4). Dùng cho rải goal (3.7), cân bằng, đa dạng (mỗi vùng ≤ 4 nhóm màu, ≤ 2 điểm Cao).
- **Khu tiến độ (zone) Mở màn → Khu 1 … → Finale** (giữ như bản 3, tính lại cho map khảm):
  - Số khu: Mở màn + 1 khu / goal (1 goal → 2 khu; không goal → 3 khu). Khu cuối tên **Finale**.
  - Khoảng tiến độ: Mở màn 0–10%, phần còn lại chia đều cho các khu (ví dụ 4 goal: 10–33–55–78–100%).
  - **Cách gán**: xếp các unit theo khoảng cách từ spawn; tiến độ của unit = % số object tính dồn từ spawn ra tới unit đó. Unit rơi vào khu nào theo % đó. Nhờ vậy Mở màn sát hố, Finale xa nhất, các khu liền khối, mỗi khu một phần số object đúng với %.
  - Support tier tăng **mềm** theo khu; **mọi vùng 3×3 vẫn có ≥ 25% slot tier 1–2**.
  - Bomb S / M / L đặt vào khu chứa mốc `Bomb placement (%)`.
  - Mô phỏng growth đi lần lượt từng khu (trong khu: ăn unit gần nhất ăn được). Biểu đồ growth có vạch Mở / K1 … / Fin; nhãn khu trên map ghi goal nào ăn xong ở khu đó. Vì goal rải khắp map, goal thường xong ở khu sau, đây là điều mong muốn.
  - Canvas: lớp **Khu** (D) tô màu theo khu + nhãn tên; lớp **Zone** (Z) tô màu tiến độ + % + zone bomb; lớp **Vùng** là lưới 3×3 riêng.

### 3.4 Tầng 3: Unit

Thư viện combo ở `PatternGuideline.md` §5.2. Ba cỡ:

| Cỡ | Đường kính | Slot | Số lượng |
|---|---|---|---|
| XL landmark | 9–16 u | 40–150 | 3–5, lặp cùng combo có biến thể |
| M | 5–9 u | 15–60 | 50–70% số unit |
| S (khâu) | 2–5 u | 3–12 | lấp khe, hàng rào, hoa 5 nhỏ |

Trộn vai trò theo lớp (tâm / lõi / vòng / tia), `PatternGuideline.md` §5.1. **≥ 60% unit M và XL có ≥ 2 vai trò.**

### 3.5 Luật khảm (xếp unit)

| Luật | Giá trị |
|---|---|
| **Khe giữa 2 unit** | 0.6–1.2 × FP[tier nhỏ nhất ở 2 mép kề], tối thiểu 1.0 u. Đo mép slot tới mép slot |
| **Không lỗ trống** | Không đường tròn trống đường kính > max(3 u, 2.5 FP[1]) trong outline, trừ lòng ring / frame / khung chứa |
| **Mép** | Viền trống sát outline ≤ 1.5 FP[1]; chỗ dài trống thì đặt belt hoặc unit S |
| **Không dải lạc** | Tỉ lệ dài / rộng unit ≤ 4, trừ belt. Belt song song mép, dài 0.3–0.7 cạnh, ≤ 3 belt / level. Path chỉ nối 2 unit cách nhau ≤ 2 bề rộng unit. Không slot nào ra ngoài outline |
| **Góc xoay** | Theo hướng chủ đạo của template (1–2 góc cho khối lớn) hoặc tiếp tuyến. Không góc lẻ |
| **Nhịp** | Landmark lặp 2–4 lần (V16); combo M lặp 2–3 lần ở vùng khác nhau, có biến thể |
| **Phân cấp** | Slot XL : M : S ≈ 35 : 50 : 15 |
| **Cân bằng** | Trọng tâm khối lượng (theo fp²) cách tâm outline ≤ 10% cạnh |
| **Gradient size** | Tier support tăng theo dải tiến độ; unit có tier ≥ 4 phải có lớp tier ≤ 2 (trừ "Vòng canh") |
| **Một đảo** | Mô phỏng ground ra 1 đảo (outline kín nên gần như luôn đạt) |

### 3.6 Luật đa dạng

- Loại pattern tối thiểu: **6** (< 600 object) / **8** (≥ 600) / **10** (≥ 1.200). Không loại nào > 30% số unit (trừ S).
- ≥ 4 combo khác nhau, ≥ 2 combo nhiều lớp (≥ 3 lớp). ≥ 5 toán tử khác nhau, **bắt buộc có V14 Mix role**.
- 2 unit kề nhau khác ≥ 2 trong 4 yếu tố: combo, toán tử chính, palette, băng độ cao.
- Bulk: không trùng combo landmark trong 5 level gần nhất.

### 3.7 Đặt goal (rất quan trọng)

**Kế hoạch rải** (`PatternGuideline.md` §8.4):

| Goal | Số cụm k | Mỗi cụm | Vai trò trong unit |
|---|---|---|---|
| Nhỏ (tier ≤ 2), n ≥ 60 | 5–12 | 8–40 | Lõi / viền của unit M, belt mép, vòng mở màn (size 1) |
| 20 ≤ n < 60 | 3–6 | 5–20 | Lõi unit M, khung nhỏ, hoa 5 |
| n < 20 hoặc tier ≥ 5 | n hoặc n/2 | 1–2 | Tâm landmark, đứng riêng ở mốc sát mép |

Ràng buộc:

| Luật | Giá trị |
|---|---|
| Số vùng có mặt | ≥ min(k, 5) trên 9 vùng |
| Dồn một phần | Một vùng được giữ phần lớn nhất, **≤ 35%** slot của goal đó (cảnh báo vàng tới 40%, đỏ > 50%) |
| Khoảng cách | 2 cụm cùng goal cách nhau ≥ 0.2 cạnh map (trừ cặp đối xứng có chủ đích) |
| Xen | Giữa 2 cụm gần nhất của cùng goal có ≥ 1 unit khác |
| Hai nửa | Mỗi nửa map (trái/phải, trên/dưới) đều có mỗi goal |
| Tổng | Không vùng nào chứa > 50% tổng slot goal |
| Growth | Mỗi goal tier ≥ 3 có ≥ 1 cụm ở dải tiến độ xa; goal phải ăn được theo mô phỏng (mục 4) |
| Pattern sheet | `Map patterns` là hình chủ đạo cho các cụm của goal đó; tool dùng hình đó cho ≥ 50% cụm, còn lại là lõi / viền của combo |

### 3.8 Vòng mở màn (bắt buộc)

| Thuộc tính | Quy định |
|---|---|
| Vị trí | Tâm = spawn. Bao kín ≥ 330° quanh hố, khe hở < 1 footprint |
| Hình | Tròn, vuông, thoi, lục giác, sao, **sao xen**, hoa, sunburst, xoắn, vòng đôi/ba |
| Size | Tier 1 → 2 từ trong ra ngoài (tier 3 nếu Max hole size ≥ 6) |
| Bán kính trong | **⚠ cần chốt** theo bán kính hố stage 0. Tạm 1.5–2.5 m |
| Số lượng | Đủ điểm engine để lên ít nhất stage 1, mặc định ×1.2 |
| Object | Pack support nhỏ nhất. **Goal size 1 được vào** (xen với support) nếu goal đó còn ≥ 3 cụm ở xa |
| Cấm | Bomb, hazard, tower, object tier lớn trong bán kính vòng ngoài + 4 m |
| Liền khối | Vòng mở màn là một unit của tấm khảm: khe tới unit kề theo 3.5 |

### 3.9 Thuật toán gen

0. Tính tổng footprint → **outline** (diện tích theo mật độ tag, tỉ lệ theo template). Đặt **spawn** theo preset. Chọn **template** → toạ độ mốc landmark + hướng chủ đạo.
1. Tính **đường cong growth** (mục 4) và ngân sách slot theo vai trò.
2. **Kế hoạch rải goal** (3.7): chia mỗi goal thành cụm, gán vùng mục tiêu (ưu tiên vùng chưa có goal đó, tránh vùng đã > 35%).
3. Đặt **landmark XL** ở mốc: chọn 1 combo, nhân bản có biến thể (V16); gán goal to vào tâm, goal nhỏ vào lõi / tia theo kế hoạch.
4. Đặt **vòng mở màn**.
5. **Khảm**: lấy mẫu điểm neo Poisson-disk trong outline (bán kính theo cỡ unit M), loại điểm trùng landmark / vòng mở màn, nới Lloyd 1–2 vòng → mỗi điểm = 1 ô. Mỗi ô chọn combo M vừa bán kính nội tiếp; gán vai trò: cụm goal theo kế hoạch vùng, support theo dải tiến độ; trộn vai trò theo lớp (V14). Đặt bằng va chạm mức slot với khe 0.6–1.2 FP.
6. **Khâu**: tìm khe trống > max(3 u, 2.5 FP[1]) và mép trống → unit S (hàng rào, hoa 5, mũi khâu) hoặc belt ôm mép (≤ 3 belt).
7. **Cân lại số lượng**: phần goal / support còn dư thêm vào unit S hoặc tăng slot của unit cùng vai trò ở vùng thiếu; phần thừa thì bớt ở unit filler. Số slot goal phải đúng brief.
8. **Tower, bomb** (bomb rải vùng khác nhau, đúng dải).
9. **Mô phỏng ground**; chạy **checks** (mục 8); chấm **S** (`PatternGuideline.md` §8.5). Sinh K = 8 ứng viên, loại ứng viên có lỗi đỏ, chọn S cao nhất (ngưỡng S ≥ 75).
10. **Tự review bằng ảnh** (`PatternGuideline.md` §10, 8 câu).

### 3.10 Chỉnh tay trên canvas

- Kéo, xoay (snap theo hướng chủ đạo), co giãn, đổi pattern (giữ số slot và vai trò), đổi vai trò, xoá, nhân bản, khoá.
- **Copy / dán**: chọn cụm → Ctrl/Cmd+C → di chuột → Ctrl/Cmd+V, dán tại vị trí con trỏ.
- **Sửa từng object**: bấm đúp một object → cụm thành "đã sửa tay" (không lưu riêng). Kéo để dời, Delete để xoá, đổi vai trò, đổi sang object khác trong catalog. Nút "Huỷ sửa tay" về lại hình lúc gen; sinh lại cụm / level cũng bỏ các chỉnh sửa.
- **Hiển thị**: zoom gần hiện tên vai trò (G1, S2…) trong từng chấm; zoom sát hiện ảnh object thật.
- **Thanh công cụ** tách 3 khối: "Thêm vào map" (thư viện có hình, bấm rồi bấm lên map hoặc kéo thả; nút Dán), "Sinh lại" (Cả level / Cụm đang chọn / Cụm khâu), "Tải về".
- Bảng chọn object có nút **Phóng to** gần full màn hình và thanh chỉnh cỡ ảnh (tool nhớ lựa chọn).
- Reroll: cả level, theo vùng, theo unit chưa khoá, hoặc chỉ unit khâu.
- Undo/Redo, snap lưới 0.5 m, bật/tắt lớp (outline, vùng 3×3, dải tiến độ, Unity ground, khung mốc, ký hiệu).
- Lớp **"Rải goal"**: tô vùng theo % slot của goal đang chọn, để thấy goal có dồn không.

### 3.11 Bảng ký hiệu (luôn hiện, có trong ảnh export)

| Ký hiệu | Nghĩa |
|---|---|
| ● viền đậm, G1 đỏ / G2 cam / G3 xanh lá / G4 xanh dương | Slot goal. Cỡ chấm theo footprint |
| ● xám, đậm dần theo tier | Slot support |
| ● be nhạt viền nét đứt | Filler / khâu (ngoài brief) |
| ▲ + `×N` | Tower N tầng |
| ✕ đỏ + L / M / S | Bomb |
| ⬢ tím | Marker hazard |
| Chấm đen to (kéo được) | Spawn |
| Viền xanh lá + "OPEN" | Vòng mở màn |
| Đường nét đứt bo góc | Outline map |
| Lưới mảnh 3×3 | Vùng |
| Ô 16 m be / xanh, ô cầu nối cam | Mô phỏng đất / biển Unity |
| Viền nét đứt + khoá | Unit đã khoá |
| Gạch chéo đỏ | Đang vi phạm rule |

---

## 4. Tích điểm để lớn hố (đối chiếu code Unity)

### 4.1 Engine làm gì

Nguồn: `Level/LevelBehavior.cs` (`ProcessEatenPropsInUpdate`), `Player/PlayerBehavior.cs` (`OnScoreAmountChanged`, `TryExpandHole`), `Upgrades/HoleSizeUpgrade*.cs`.

1. Prop bị ăn → `income = Constant.PropIncomeValue[prop.Cost]` → `ScoreController.Add(income)`.

   | Cost (tier) | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
   |---|---|---|---|---|---|---|---|---|---|---|---|
   | Điểm | 1 | 3 | 3 | 9 | 9 | 15 | 15 | 20 | 20 | 25 | 25 |

2. `TryExpandHole(income)`: `collectedCost += income`; nếu `≥ expandCost` thì lên 1 stage (`collectedCost -= expandCost`, bán kính tween tới `stage.HoleRadius`, tốc độ `stage.MaxSpeed`, camera lùi). `expandCost = Price(stage kế tiếp) / 2`. Mỗi lần ăn lên tối đa 1 stage, điểm dư giữ lại.
3. Hố bắt đầu ở stage 0. Hazard Size down reset `collectedCost = 0`.
4. Goal cộng điểm như object thường; bomb thì không.
5. **Ăn được hay không là do vật lý**: prop bật physics khi pivot trong ~1.12 × R; "bị ăn" khi rơi dưới `EatenYThreshold`. Object footprint lớn hơn đường kính hố sẽ kẹt trên miệng hố.

### 4.2 Tool dùng thế nào

- **Bảng stage** `[stage, Price, HoleRadius]` từ `HoleSizeUpgradeDatabase`. **⚠ cần chốt** (Unity MCP timeout). Tool có ô dán bảng thật.
- **Mô phỏng route (bản 4)**: vì goal và support rải khắp map, route không còn là "đi lần lượt từng khu". Tool mô phỏng **"ăn unit gần nhất ăn được"**: từ spawn, lặp: chọn unit gần vị trí hiện tại nhất có object tier ≤ stage + 1, ăn mọi object ăn được của unit đó, cập nhật stage, di chuyển tới unit đó. Hết unit ăn được mà còn goal → lỗi growth.
- **Biểu đồ growth**: trục x là % object đã ăn theo route mô phỏng, trục y là stage; đánh dấu thời điểm mỗi goal ăn xong và size cần.
- **Đồ khoá trong vật chứa**: chỉ ăn được khi hố đạt tier vật chứa − 1 (`PatternGuideline.md` §3A.4, ⚠ playtest).
- **Kiểm tra ăn được**: `max(rộng, sâu) > 2R × 0.9` ở stage lúc tới → cảnh báo.
- **Hai model điểm**: Engine (`PropIncomeValue`, `Price/2`) dùng cho mọi check; Sheet (t² điểm, 20k² để lên) hiện song song để so.
- **Chỉ số**: Size ratio (target Relief 1.4, Normal 1.3 / 1.25 từ L101, Hard 1.15, Super Hard 1.1, Extreme 1.05), Share to swallow, điểm vòng mở màn ≥ điểm lên stage 1.

---

## 5. Unity sinh map, spawn và viền đất

Nguồn: `Level/LevelBehavior.cs` (`LoadLevelAsync`), `Level/GroundGenerator.cs`, `Level/GroundBehavior.cs`.

1. `PlayerSpawnPosition = Vector3.zero`.
2. Bounds = min/max pivot của props + specialProps + spawn.
3. Nới bounds mỗi phía `boundOffset` (**20**). Tạo lưới **điểm** cách nhau `cellSize` (**16**): `gridWidth = ceil(rộng / cellSize)`, điểm (gx, gy) = (minX + gx·16, minZ + gy·16).
4. **Điểm** là đất nếu cách pivot / spawn gần nhất ≤ `propInfluenceRadius` (**16**).
5. Tìm đảo (4 hướng, quét gx ngoài, gy trong). Đại diện mỗi đảo = điểm đầu tiên tìm thấy. Nối đảo i với đảo i+1 bằng đường BFS từ đại diện tới đại diện, đi qua mọi điểm (`FindBridgePath`).
6. **Dual-grid** (`InstantiateTilesDualGridWithMargin`): tile đặt giữa 4 điểm lưới, chọn hình theo 4 góc (đất / biển). Nghĩa là **mỗi điểm đất phủ một ô 16 m lấy chính điểm đó làm tâm**, góc lồi bo tròn. Thêm `seaMargin` (**3** ô) biển quanh, quad biển ở y = −7.5.
   - Đã đọc lại `Assets/HEAProjectData/Game/Scripts/Level/GroundGenerator.cs` (2026-12-04). Bản trước tool vẽ mỗi ô từ góc dưới-trái kéo lên trên-phải nên đất lệch về một phía; đã sửa theo dual-grid.
7. Bomb runtime: ngẫu nhiên trong bounds, cách hố ≥ 1.5 × scale.

**⚠ cần chốt**: 20 / 16 / 16 / 3 là default trong code.

Tool: lớp "Unity ground" chạy lại đúng các bước trên; spawn kéo thả được; export xoay 0/90/180/270° rồi dời `−spawn`. Với outline kín, đất Unity bao trùm outline; outline chỉ là khung thiết kế, không xuất ra JSON.

---

## 6. Chức năng 2: Object Fill, luật đặt vật lý

### 6.1 Unity xử lý prop lúc load

Nguồn: `Level/PropBehavior.cs`, `Level/PropUpdateJob.cs`, `Level/GroundBehavior.cs`, `Caching/PropCacheManager.cs`.

| Bước | Hành vi | Hệ quả nếu đặt sai |
|---|---|---|
| Load | position / eulerAngles = đúng JSON, scale 1 (bomb dùng `scaleSize`), Kinematic + Sleep. **Không tự đặt xuống đất** | Sai y thì nằm sai y |
| Staging floor | Box collider mỏng ở y = 0 lúc load, gỡ sau vài bước | Chỉ chống rơi lúc load |
| Kích hoạt | Dynamic khi hố tới gần (~1.12 R) | Lỗi chỉ lộ khi hố tới |
| Lơ lửng | Rơi xuống, va hàng xóm | Đổ, lăn, vỡ hình |
| Chìm | Collider trong mesh đất → bật lên / rơi xuyên | Bay lên hoặc mất object |
| Overlap | Prop dynamic bị đẩy, hàng xóm kinematic như tường | Văng / bay ra biển |
| Ngủ lại | Đứng yên 0.2 s → kinematic | — |

Unity `Prop Arrangement Tool` Verify: Overlap AABB ngưỡng mặc định **90%** (quá lỏng); Sink so `bounds.min.y` với 0.

### 6.2 Luật đặt của tool

| Luật | Cách tính | Mặc định |
|---|---|---|
| Y đặt trên đất | `y = −minY` từ `prop_bounds.json` | ±0.01 m |
| Không chìm | Đáy collider ≥ −0.01 | Đỏ |
| Không lơ lửng | Đáy ≤ +0.02 hoặc đặt lên vật dưới (tower) | Đỏ |
| Khoảng hở 2D | OBB footprint 2 object cùng tầng cách ≥ gap | 0.05 m (0–0.3) |
| Không overlap 3D | AABB sau xoay không giao | Đỏ |
| Xoay | Chỉ Y; bomb X = Z = 0 | — |
| Tower | Tầng trên đỡ ≥ 70%, lệch tâm ≤ 15% | Vàng |
| Cỡ object vs slot | Footprint > pitch → giãn pattern hoặc đổi object cùng tier | — |
| Gần mép biển | Pivot cách biển ≥ 2 m | Vàng |
| Gần spawn | Không collider trong bán kính trong của vòng mở màn | Đỏ |

Chạy liên tục khi fill và chỉnh tay; có nút **Tự sửa**.

### 6.3 Luồng fill

1. Mở Layout JSON. 2. **Auto-fill**: goal / support đúng ID brief; filler cùng theme, cùng tier, footprint ±25%, khác màu goal gần đó, ưu tiên `lv` thấp. 3. Áp luật 6.2. 4. Chỉnh tay bằng bảng chọn object có ảnh. 5. Preview 2D / 3D. 6. Xuất Level JSON + PNG sau khi chạy lại toàn bộ check.

### 6.4 Sau khi import vào Unity

Level Editor → load level → `Prop Arrangement Tool` Verify với **Overlap 1–5%** → Fix sink → chơi thử các tower.

---

## 7. Map sang Level JSON

| Level JSON | Lấy từ |
|---|---|
| `categoryType` | Enum theo theme (Fruits 12, Fruits2 33, Desserts 8, Drinks 9…) |
| `timer` | Time limit |
| `levelDifficulty` | Normal / Relief / Bonus → 0, Hard → 1, Super Hard / Extreme → 2 |
| `gameMode` | 0 |
| `mapThemeID` | Dropdown ID asset theme |
| `goalsUniqueIDs` / `goalMechanicTypes` | G1..Gn / mảng 0 cùng độ dài |
| `props[]` | `position = (x − spawn.x, y_tính_theo_6.2, z − spawn.z)` sau xoay export, `rotation = (0, rotY, 0)` |
| `specialProps[]` | Bomb, rotation 0, `scaleSize` theo L/M/S (**⚠** tạm 2.0 / 1.5 / 1.0). Luôn ghi `[]` khi không có |

---

## 8. Checks

| Mã | Điều kiện | Mức |
|---|---|---|
| `GOAL_COUNT` | Số slot G n ≠ amount | Đỏ |
| `ID_MISSING` | ID không có trong catalog | Đỏ |
| `SIZE_DIFF` | Size trong sheet khác catalog (tool dùng catalog) | Vàng |
| `SUP_COUNT` | Số slot support ≠ brief | Vàng |
| `GROWTH_FAIL` | Size ratio < 1.0, hoặc còn goal không ăn được | Đỏ |
| `GROWTH_TIGHT` | Size ratio < target − 0.04 | Vàng |
| `GOAL_TOO_EARLY` | Route mô phỏng tới goal khi hố chưa đủ stage | Vàng |
| `NOT_EATABLE` | Footprint > 0.9 × 2R ở stage dự kiến | Vàng |
| **`GOAL_SPREAD`** | Goal có mặt ở < min(k, 5) vùng, hoặc thiếu ở một nửa map | Vàng |
| **`GOAL_CLUMPED`** | Một vùng giữ > 40% slot của một goal (đỏ nếu > 50%), hoặc 2 cụm cùng goal kề nhau không có unit xen | Vàng / Đỏ |
| **`OUTWARD_LINE`** | Unit tỉ lệ dài / rộng > 4 không phải belt; slot nằm ngoài outline | Đỏ |
| **`EMPTY_AREA`** | Lỗ trống > max(3 u, 2.5 FP[1]) trong outline, hoặc mép trống > 1.5 FP[1] | Vàng |
| **`MIX_ROLE`** | < 60% unit M / XL trộn ≥ 2 vai trò | Vàng |
| **`LANDMARK`** | < 3 landmark XL, hoặc landmark không lặp | Vàng |
| `OPENING_RING` | Thiếu vòng mở màn, phủ < 330°, tier vượt giới hạn, không đủ điểm lên stage 1 | Đỏ |
| `OPENING_SAFE` | Bomb / hazard / tower trong vòng mở màn + 4 m | Đỏ |
| `BOMB_ZONE` | Bomb sai dải L/M/S, hoặc có bomb trước L8 | Đỏ |
| `BOMB_COUNT` | Số bomb khác brief | Vàng |
| `ISLAND` | Ground ra > 1 đảo | Vàng |
| `GAP` | Khe giữa unit < 0.6 FP hoặc < 1.0 u (đỏ nếu overlap) | Vàng |
| `VARIETY` | Không đủ loại pattern, một loại > 30%, 2 unit kề giống hệt | Vàng |
| `BALANCE` | Trọng tâm lệch > 10% | Vàng |
| `BIG_ONLY` | Unit toàn tier ≥ 4 không có lớp nhỏ (trừ Vòng canh) | Vàng |
| `GOAL_CONTRAST` | Object không phải goal cùng màu + cùng tier với goal trong unit | Vàng |
| `SINK` / `FLOAT` / `OVERLAP` / `TOO_CLOSE` / `TOWER_UNSTABLE` / `EDGE_SEA` | Luật vật lý 6.2 (chức năng 2) | Đỏ / Vàng |
| `INSIDE_SOLID` / `CONTAINER_FIT` / `CONTAINER_OVERFLOW` / `LOCKED_GOAL_EARLY` / `LOCKED_GROWTH` | Vật chứa (`PatternGuideline.md` §3A.7) | Đỏ / Vàng |

Bỏ `OFF_GUIDE` (thay bằng `LANDMARK`) và `LONELY` (luôn đạt theo cấu trúc unit).

---

## 9. Bulk và Thống kê

- **Bulk gen**: Excel / CSV V1 Plan → chọn khoảng level → gen hàng loạt (luật đa dạng giữa level ở 3.2, 3.6) → lưới thumbnail → bấm để sửa.
- **Bulk fill**: nhiều Layout JSON → auto-fill → Level JSON.
- **ZIP**: `summary.csv` + mỗi level một thư mục `_layout.json`, `_layout.png`, `_level.json`, `_preview.png`.
- **Excel** `HoleLayout_Stats.xlsx`: Summary; Goals (kèm số vùng, % vùng lớn nhất); Support; SizeMix; Growth; Patterns & Combos & Templates; Checks; Objects.

---

## 10. Điểm còn mở (⚠ cần chốt)

1. **Bảng `HoleSizeUpgradeDatabase`** (Price, HoleRadius từng stage).
2. **Giá trị serialize của `GroundGenerator`**.
3. **`prop_bounds.json`**: thiếu bounds x/z và toạ độ lòng trong.
4. **Scale bomb L / M / S**.
5. Hazard chỉ là marker; debuff runtime qua `ExpandFieldJson`.
6. Bonus level: chỉ support / filler.
7. **Số đo mẫu Level_Hard_2** đang ước từ ảnh; cần layout JSON thật của level này để đo khe, mật độ, số unit chính xác.

---

## 11. Lộ trình build

| Bước | Nội dung | Trạng thái / Xong khi |
|---|---|---|
| 1 | Dữ liệu: catalog rút gọn + ảnh, bảng stage, parser V1 Plan (dán / .xlsx / .csv), enum theme | **Đã có** (2026-12-04) |
| 2 | Gen + growth + ground + canvas + ký hiệu | Bản chuỗi khu đã có; **đang chuyển sang mô hình khảm (bản 4)** |
| 3 | Chỉnh tay + export Layout | **Đã có** |
| 4 | Fill + luật vật lý + preview 2D/3D + export Level JSON | Chưa |
| 5 | Bulk + ZIP + Excel | Chưa |
| 6 | Publish + hướng dẫn | Artifact đã publish, cập nhật theo từng bước |

---

## 12. Hướng dẫn sử dụng

Tool hiện bản rút gọn trong nút **?**, và tooltip khi rê chuột vào từng ô.

### 12.1 Chuẩn bị

1. Mở link artifact **Hole Layout Tool**.
2. Góc trên phải: "Catalog: 2.412 object · Bounds · Stage table". Mục nào báo thiếu thì báo người giữ tool.
3. Mở sheet `Difficulty_Generator_2_Level_Map_L1000_v5`, tab **V1 Plan (L1-300)**.

### 12.2 Tab ① Layout

| Bước | Thao tác | Ghi chú |
|---|---|---|
| 1 | Copy dòng header + dòng level → **Dán brief**; hoặc **Excel / CSV**; bấm **Cấu trúc file** để xem cột cần có và tải file mẫu | Nhiều dòng thì chọn level |
| 2 | Kiểm tra item: mỗi item có ảnh + size từ catalog. Bấm item để đổi object (tìm ID, lọc theme / size) | Viền đỏ = ID không có trong catalog; "!" vàng = size sheet lệch catalog |
| 3 | Chọn Spawn, Template, Đối xứng, Vòng mở màn → **Gen** (phím G) | |
| 4 | Xem biểu đồ growth và lớp **Rải goal**: goal nào dồn một vùng thì tách / kéo cụm | |
| 5 | Bật Ground (U) để xem đất Unity | |
| 6 | Khoá unit ưng ý (L), Reroll phần còn lại | |
| 7 | Hết lỗi đỏ → cụm **Tải về**: **Layout JSON** + **Ảnh PNG** | |

### 12.3 Tab ② Fill Objects

Kéo thả `L{level}_layout.json` → Auto-fill → xử lý lỗi vật lý (Tự sửa) → đổi object bằng bảng chọn có ảnh → xem 2D / 3D → chọn `mapThemeID` → Xuất Level JSON.

### 12.4 Thao tác trên canvas

| Thao tác | Chuột / phím |
|---|---|
| Chọn | Click / kéo khung / Shift+click |
| Kéo map | Giữ Space, chuột phải hoặc giữa; cuộn để zoom |
| Di chuyển | Kéo (snap 0.5 m; giữ Alt tắt snap) |
| Xoay | Q / E |
| Co giãn | [ / ] |
| Đổi pattern / vai trò / toán tử | P / R / V |
| Thêm unit / tower / bomb | Thanh Thêm |
| Khoá | L |
| Nhân bản / xoá | Ctrl/Cmd+D / Delete (vòng mở màn không xoá được) |
| Undo / Redo | Ctrl/Cmd+Z / Ctrl/Cmd+Shift+Z |
| Bật/tắt lớp | Z dải tiến độ · D vùng · U ground · T khung mốc · K ký hiệu |
| Kéo spawn | Kéo chấm đen; vòng mở màn đi theo |

### 12.5 Tab ③ Bulk & Stats

Upload Excel / CSV cả tab → chọn khoảng level → Gen hàng loạt → sửa ô viền đỏ → Fill hàng loạt → Tải ZIP → Xuất thống kê Excel.

### 12.6 Đưa vào Unity

1. Level asset → Inspector → **Import from JSON** (nhiều file: `Tools > Batch Level JSON Importer`).
2. `Tools > Level Editor` → load level.
3. `Tools > Prop Arrangement Tool` → **Verify Level**, Overlap 1–5%.
4. Save level → thêm `LevelUID` vào ConfigLevel → `Tools/Verify All Levels`.
5. Chơi thử.

### 12.7 Mẹo và lỗi thường gặp

- **Goal dồn một chỗ (`GOAL_CLUMPED`)**: bật lớp Rải goal, kéo 1–2 unit có goal đó sang vùng trống goal, hoặc Reroll vùng.
- **Lỗ trống (`EMPTY_AREA`)**: Reroll "unit khâu", hoặc thêm Hàng rào / Hoa 5 vào chỗ trống.
- **Dải lạc (`OUTWARD_LINE`)**: đổi pattern unit đó (P) sang hình gọn hơn, hoặc kéo nó sát mép thành belt.
- **Biểu đồ growth đỏ**: thêm support nhỏ quanh spawn, hoặc đổi vai trò một unit gần spawn.
- **Nhiều `TOO_CLOSE` sau fill**: object thật to hơn footprint chuẩn; Tự sửa hoặc chọn object nhỏ hơn cùng tier.
