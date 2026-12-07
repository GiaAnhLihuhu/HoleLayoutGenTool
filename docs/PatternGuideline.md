# PatternGuideline.md — Luật sinh pattern và bố cục (Claude đọc để gen)

Bản 3, ngày 2026-12-04. **Thay đổi lớn so với bản 2**: bỏ mô hình "chuỗi khu tách nhau bằng phố", chuyển sang **map khảm (mosaic)**: các unit combo lấp kín một khung map, pattern lồng và ghép với nhau, goal rải khắp map. Lý do và số liệu ở mục 0A (phân tích mẫu Level_Hard_2).

**Người đọc chính là Claude** (và code gen của HoleLayoutTool). Designer cũng đọc được.

Mục tiêu theo thứ tự ưu tiên:

1. **Bố cục tổng thể đẹp và kín**: nhìn cả map như một tấm khảm có trật tự, có điểm nhấn lặp lại, không lỗ trống, không dải dài vô nghĩa.
2. **Unit đặc sắc**: mỗi unit là combo 2–4 pattern lồng / ghép, trộn vai trò (goal + support + filler), không phải một pattern đơn lẻ một màu.
3. **Goal rải có chủ đích**: mỗi goal chia nhiều cụm nằm ở nhiều vùng, buộc người chơi đi qua các cụm khác.
4. **Đa dạng** giữa các unit và giữa các level.
5. **Đặt được về mặt vật lý**: không chồng, không chìm, không lơ lửng, chồng thì vững.

Đọc kèm:

- `HoleLayoutTool.md`: khung map, vùng, tích điểm, luật vật lý khi fill, checks, schema JSON.
- `JSON.md`: format level.

Mọi con số có nguồn ghi ở mục 1 và 0A. Số nào chưa đo được thì đánh dấu **⚠**.

---

## 0. Claude dùng file này thế nào

```
Brief (V1 Plan row)
  → [HoleLayoutTool §3.2] khung map: outline + spawn + template (bộ khung mốc landmark)
  → [Guideline §8.4]  kế hoạch RẢI GOAL: chia mỗi goal thành nhiều cụm, gán vùng
  → [Guideline §5]    đặt UNIT LANDMARK (combo lồng nhiều lớp) ở các mốc
  → [Guideline §4.1]  vòng mở màn quanh spawn
  → [Guideline §8.1]  KHẢM: lấp phần còn lại bằng unit M, rồi khâu khe bằng unit S / belt mép
  → [Guideline §5.1]  trộn vai trò trong từng unit (lõi / vòng / tia / viền)
  → [Guideline §4]    sinh slot cho từng pattern bằng công thức tham số
  → [Guideline §6]    áp 2–4 toán tử biến thể
  → [Guideline §3, §3A]  độ cao / chồng / vật chứa
  → [Guideline §7]    đặt BOMB
  → [Guideline §8.5]  chấm điểm, sinh K ứng viên, chọn tốt nhất
  → [Guideline §10]   tự review bằng ảnh render
  → Layout JSON
```

**Nguyên tắc vàng:**

- Không đặt slot nào **ngoài** một unit có tên (ngoại lệ: goal Spread singly đặt ở mốc).
- Map **kín từ mép tới mép** của outline. Khe giữa unit nhỏ và đều (≈ 1 object). Không có "phố" rộng, không có lỗ trống lớn.
- Không có dải (line / arc / path) **chĩa ra ngoài** hoặc kéo dài lạc lõng. Dải dài chỉ được ôm mép outline (belt) hoặc nối hai unit gần nhau.
- **Mỗi goal phải có mặt ở nhiều vùng.** Không dồn hết một goal vào một chỗ.
- Không chọn ngẫu nhiên khi một luật đã quyết định được. Ngẫu nhiên (theo seed) chỉ dùng để **chọn giữa các phương án đều hợp lệ**.

---

## 0A. Phân tích mẫu Level_Hard_2 (ảnh designer gửi, 2026-12-04)

Level Hard, theme bánh ngọt. Goal: **91 bánh cuộn** (nhỏ, dài), **205 macaron tím** (nhỏ), **7 lát bánh kem** (to). Hai bomb TNT. Số dưới đây **ước từ ảnh** (⚠ chưa đo bằng tool).

### 0A.1 Bố cục tổng thể

| Quan sát | Bài học thành luật |
|---|---|
| Map là **một khối vuông bo góc**, đồ phủ đều **từ mép tới mép**, không có vùng trống lớn | Gen theo **outline** trước, rồi lấp kín (§8.1). Bỏ "khu tách rời + phố" |
| Khoảng **25–30 unit**, khe giữa unit ≈ **1 object nhỏ** (≈ 1–1.5 u) | Khe giữa unit 0.6–1.2 × FP[tier nhỏ ở mép] (§8.1) |
| **3 unit landmark giống nhau** (lát bánh giữa vòng bánh sừng, ngoài là tia kẹo) ở trái-trên, trái-dưới, giữa-phải, tạo **một tam giác lớn** trải khắp map | Landmark lặp 2–4 lần có biến thể, đặt theo bộ khung mốc của template (§8.2) |
| Các khối hình chữ nhật lớn (vạch kẻ hồng–xanh, hộp dài vàng) **xoay chéo** cùng một hướng | Hướng xoay chủ đạo của level: 1–2 góc, lặp lại cho khối lớn (§8.2) |
| Hố (spawn) ở **dưới, lệch trái**, cách mép khoảng 1/5 map, không ở tâm | Spawn lệch tâm là bình thường. Vòng mở màn vẫn bao kín hố |
| Dải dài duy nhất là **hai cung bánh cuộn ôm mép trên và mép dưới** | Dải dài chỉ làm **belt ôm mép** (§4.8). Không có dải chĩa ra ngoài |
| Hàng rào ngắn 4–5 cupcake đủ màu nằm **giữa các unit**, như mũi khâu | Unit S "hàng rào" để khâu khe (§4.8) |

### 0A.2 Unit và cách trộn

| Unit trong mẫu | Cấu trúc (trong → ngoài) | Vai trò | Tên combo (§5) |
|---|---|---|---|
| Lát bánh trong vòng | lát bánh (goal 3, to) → vòng bánh sừng (support vừa) → tia que kẹo nhiều màu (support nhỏ) | goal + 2 support | **Bánh trong lồng** |
| Kim cương hai lớp | viền thoi bánh quy trắng (support) → lõi thoi macaron tím (goal 2) | support + goal | **Kim cương hai lớp** |
| Vòng donut | 8 donut to (support) bao → vòng bánh vàng nhỏ → 4 tháp đĩa ở trong | support to + support nhỏ + tower | **Vòng canh** |
| Hộp quà | khung chữ nhật bánh quy trắng chứa: hoa bánh sừng quanh 1 bánh xanh + hàng macaron nhỏ + hoa 5 macaron to | khung support + 3 mini pattern bên trong, có goal | **Hộp quà** |
| Hộp dài | khung chữ nhật vàng chứa 2 làn: làn trắng + làn tím | khung support + lõi goal | **Hộp dài** |
| Tháp có lính | 1 tháp cao ở giữa + 6–8 kem ốc quế đứng quanh | tower + vòng đồ cao | **Tháp có lính** |
| Hoa 5 | 5 bánh trái tim / 5 macaron to quanh 1 chấm | support hoặc goal | **Hoa 5** |
| Sunburst cuộn | tháp ở giữa + 6 bánh cuộn tia ra | goal 1 làm tia | **Pháo hoa** |
| Nốt nhạc | hai hình nốt nhạc dày đặc kẹo hồng nhỏ | support | **Hình vẽ dày** |
| Vạch kẻ | thanh hồng / xanh so le, xoay chéo | support 2 màu | **Vạch kẻ** |
| Hàng rào | 4–5 cupcake khác màu xếp hàng | filler / support | **Hàng rào** (khâu) |
| Khung nhỏ | khung vuông macaron nhỏ quanh 1 bánh xanh | goal làm viền | **Khung nhỏ** |
| Quanh hố | sao xen macaron tím (goal 2) và bánh vàng | goal nhỏ + support | Vòng mở màn kiểu **Sao xen** |

Kết luận: **gần như mọi unit trộn ≥ 2 vai trò** và **≥ 2 pattern lồng nhau**. Không có unit "một pattern một màu" cỡ lớn.

### 0A.3 Goal rải thế nào

| Goal | Số | Chia thành | Nằm ở |
|---|---|---|---|
| G1 bánh cuộn (nhỏ, dài) | 91 | ~6 cụm: 2 belt cung ôm mép trên / dưới, 1 pháo hoa giữa map, 2 cụm chữ thập nhỏ, vài cái lẻ trong vạch kẻ | Ít nhất 5/9 vùng |
| G2 macaron (nhỏ) | 205 | ~12 cụm: lõi kim cương, 2 làn hộp dài, 3 khung nhỏ, 2 hoa 5 to, sao quanh hố, hàng trong hộp quà | Gần như mọi vùng; vùng nhiều nhất (giữa-phải) chỉ ~30% |
| G3 lát bánh (to) | 7 | 7 cái đơn: 3 ở tâm landmark, 4 đứng riêng sát mép trái / phải / góc | 6/9 vùng, mỗi nửa map đều có |

Bài học:

- Goal nhỏ số lượng lớn **làm lõi hoặc viền của nhiều unit khác nhau**, không thành một khối duy nhất.
- Goal to ít cái làm **mốc đơn** hoặc **tâm landmark**, rải khắp map, kể cả gần mép.
- Có "dồn một phần": một vùng chứa phần lớn hơn (điểm nhấn), nhưng không quá ~35–40%.
- Hai cụm của cùng goal luôn có unit khác ở giữa, nên người chơi phải đi qua cụm khác.

---

## 1. Dữ liệu nền (đã đo)

### 1.1 Kích thước object theo tier

Nguồn: Object Catalog, 2.412 object, đo từ `size = [rộng, cao, sâu]` theo đơn vị Unity (u). fp = max(rộng, sâu).

| Tier | n | fp p10 | **fp p50** | fp p90 | h p50 | % Dẹt | % Cao | % Dài |
|---|---|---|---|---|---|---|---|---|
| 1 | 393 | 0.80 | **1.13** | 1.72 | 0.95 | 12 | 13 | 10 |
| 2 | 337 | 1.93 | **2.31** | 3.03 | 1.91 | 24 | 15 | 15 |
| 3 | 320 | 2.15 | **2.91** | 4.44 | 2.63 | 23 | 21 | 11 |
| 4 | 281 | 2.94 | **3.78** | 5.06 | 3.17 | 21 | 16 | 19 |
| 5 | 277 | 3.54 | **4.40** | 6.12 | 4.08 | 10 | 7 | 15 |
| 6 | 228 | 4.71 | **5.49** | 9.79 | 4.76 | 21 | 17 | 21 |
| 7 | 204 | 5.84 | **6.58** | 8.90 | 5.93 | 22 | 5 | 15 |
| 8 | 154 | 6.02 | **7.57** | 9.74 | 8.18 | 8 | 18 | 14 |
| 9 | 117 | 6.54 | **8.69** | 11.54 | 8.08 | 13 | 17 | 11 |
| 10 | 65 | 8.07 | **9.84** | 11.43 | 8.54 | 18 | 6 | 11 |
| 11 | 34 | 8.60 | **11.41** | 14.46 | 8.41 | 15 | 15 | 15 |

Quy ước:

- **`FP[t]`** = fp p50 của tier t, tính **theo theme của level** nếu theme có ≥ 5 object ở tier đó, nếu không thì lấy cột p50 ở trên.
- **Mọi khoảng cách trong file này viết theo bội số của `FP[t]`**, không viết theo mét cố định.
- Phân loại hình: **Dẹt** nếu h < 0.35 fp; **Cao** nếu h > 1.6 fp; **Dài** nếu fp > 2 × cạnh ngắn; còn lại là **Cân đối**.
- **Size của object lấy cố định từ catalog.** Sheet chỉ để đối chiếu.

### 1.2 Theme bị thiếu tier (phải dự phòng)

| Theme | Thiếu tier (trong 1–8) |
|---|---|
| Drinks | 4 |
| Desserts | 6, 8 |
| Fruits | 8 (Fruits2 có) |
| Cakes | 8 |
| Beach | 6, 7, 8 |
| TreeFlower | 8 |
| Word | gần như chỉ có tier 2 (không dùng làm theme chính) |

**Dự phòng:** lấy từ theme phụ được phép (tab Theme Packs); nếu vẫn thiếu, dùng tier liền dưới với số lượng ×(t/(t−1))².

### 1.3 Mẫu thật của team

**CGA (12 level, `CGALevels_report_1.html`)**

| Chỉ số | Giá trị đo được | Dùng làm target |
|---|---|---|
| Khoảng cách tới object gần nhất (median) | 0.74–2.04 u, phần lớn ~1.0 u | **Trong unit: pitch ≈ 1.00–1.10 × fp** |
| Số cụm ≥ 5 object / level | 7–23, phần lớn 9–15 | — |
| Cỡ cụm median | 25–45 object | Unit M 20–60 |
| Cụm lớn nhất | 100–300 object, hay đi thành cặp bằng nhau | Landmark 60–150 |
| Object lẻ | 0–40% | ≤ 10%, trừ goal Spread singly |
| Map | 37×51 tới 78×146 u, ~600–1.200 object | Mật độ tương đương |
| Tỉ lệ tier ≤ 3 | 89–100% | 85–100% |

**Level_Hard_2 (ảnh, ⚠ ước lượng)**: ~25–30 unit; khe giữa unit ≈ 1 object nhỏ; map gần vuông, đồ phủ tới sát mép (viền trống ≈ 1–2 object); ≥ 85% unit trộn ≥ 2 vai trò; 3 landmark lặp; mỗi goal xuất hiện ở ≥ 5 vùng trên 9.

AIH / SIU (400 + 400 màn) dùng nhiều: ring, frame vuông, grid nhỏ 2×2, pile, path, tower ×N. Map SIU vuông 42–57 u.

### 1.4 Camera (code: `GameplayCameraSettings.followOffset = (0, 33.5, −20.5)`)

- Camera ở **phía −z**, cao 33.5, lùi 20.5, chúc xuống khoảng **58°**. Hố to thì thấy rộng hơn.
- Vật cao h che khoảng **0.6 × h** phía +z sau nó.
- **⚠ Chưa có FOV.** Tạm giả định ở stage 0 thấy khoảng 30 × 40 u.

---

## 2. Object: hình, vai trò, độ cao

### 2.1 Hình và vai trò

| Hình | Vật lý khi hố tới | Vai trò tốt nhất trong pattern | Cấm |
|---|---|---|---|
| Round (tròn) | Lăn nhanh | Viền ring, hoa, pile, điểm nhấn | Đế tower; mép vật khác |
| Compact (khối) | Trượt, vững | **Đế tower**, grid, checkerboard, khung | — |
| Cylinder (trụ) | Đứng thì trượt; đổ thì lăn | Rows, hàng rào, cột | Nằm ngang trên cao |
| Flat (dẹt) | Đứng yên | **Đế bàn tiệc**, lát checkerboard, vảy | Dựng đứng; đỡ vật to hơn mặt nó |
| Long (dài) | Đứng yên, phải canh trục | **Tia** sunburst, nan hoa, chevron, belt ôm mép | Vòng cong có bán kính < 2 × dài |
| Tall (cao) | Dễ đổ, che tầm nhìn | Lính quanh tháp, cổng, tâm combo lớn | Đặt ở −z của goal nhỏ |
| Irregular (phức tạp) | Khó ăn | Hero đơn / goal cuối / tâm landmark | Grid dày |

**Luật đồng nhất**: trong một pattern, các slot cùng vai trò dùng **cùng một hình**. Không trộn tròn với dài trong cùng một ring. Các **lớp khác nhau** của một unit thì nên **khác hình** (mẫu: lõi lát bánh, vòng bánh sừng, tia que kẹo).

### 2.2 Băng độ cao

| Băng | h | Dùng |
|---|---|---|
| Thấp | h < 0.5 u, hoặc là vật Dẹt | Nền, viền, belt |
| Vừa | Phần còn lại | Thân pattern |
| Cao | h > 1.6 fp, hoặc chồng ≥ 3 tầng | Mốc, cổng, tâm, lính |

Luật:

- Trong một unit, độ cao **đều**, hoặc **dốc một chiều** (ngoài thấp → trong cao kiểu "núi"; hoặc ngược lại kiểu "bát").
- Mỗi vùng (1/9 map) có ≤ 2 điểm Cao.
- Vật Cao không đứng ở phía −z cách goal nhỏ < 0.6 h.

---

## 3. Chồng và đặt vật lên nhau

Unity đặt prop đúng toạ độ JSON. Prop kinematic cho tới khi hố cách pivot < ~1.12 R, và **không tự hạ xuống đất** (`HoleLayoutTool.md` §6). Vì vậy mọi kiểu chồng phải tính y đúng.

| Kiểu | Cấu trúc | Ý đồ | Tham số |
|---|---|---|---|
| Tower ×N | N vật chồng thẳng | Mốc, kho điểm, tâm "Tháp có lính" | Đế Compact/Flat. N ≤ 3 (Normal), ≤ 5 (Hard+). fp tầng trên ≤ fp tầng dưới |
| Pyramid | n×n → (n−1)×(n−1) đặt vào khe | Khối đặc đẹp | Compact / Cylinder đứng. Tầng trên nằm ở tâm 4 vật dưới |
| Bàn tiệc | 1 Flat lớn + đồ nhỏ trên mặt | "Món ăn" theo theme | Đồ trên nằm trong mặt khay, lề ≥ 0.05 u, phủ ≤ 70% mặt. Kiểm tra collider, xem §3A |
| Chồng đĩa | Nhiều Flat chồng | Cột thấp (mẫu: tháp đĩa trong Vòng canh) | Lệch tâm ≤ 10% fp |
| Nắp (topper) | Vật + vật nhỏ trên đỉnh | Điểm nhấn | Đỡ ≥ 70% |
| Kệ / cầu | — | **Không dùng** (sập khi mất 1 chân) | — |

```
y[k] = top(y[k-1]) - minY(obj_k)       // minY: pivot→đáy collider, từ prop_bounds.json
top(y) = y + maxY(obj)
support_ratio = area(fp_top ∩ top_face_below) / area(fp_top) ≥ 0.70
center_offset ≤ 0.15 × cạnh của vật dưới
Round chỉ đặt lên mặt lõm (đĩa, bát) hoặc khe pyramid
```

**Vị trí và mật độ:** chồng ≥ 3 tầng cách spawn ≥ 3 × FP[2]; ≤ 1 chồng ≥ 3 tầng trên mỗi 6 unit; chồng luôn ở **tâm unit** hoặc anchor nổi bật.

**Ý đồ được phép:** kho điểm đặt trước goal cần size đó; tâm combo (Tháp có lính, Pháo hoa, Vòng canh); mốc định hướng; bẫy (bomb B6).

---

## 3A. Vật đỡ và vật chứa (giỏ, thùng, khay, hộp…)

**Nguồn số liệu:** quét collider + mesh của **toàn bộ 2.632 prefab prop** trong Unity (2026-12-04, chỉ đọc).

- Cách quét: dựng từng prefab trong preview scene riêng ở rotation 0, bắn tia từ trên xuống, lưới ~0.12 u → lưới độ cao collider; đồng thời lưới độ cao mesh.
- Một vật **chứa được** khi lưới độ cao collider có **vùng trũng được thành bao kín**.
- File: `ClaudeOutputs/prop_support_scan.tsv` (số đo thô), `ClaudeOutputs/catalog_support.json` (đã phân loại theo `id`).
- Xem trong Object Catalog (artifact): lọc **"Mọi kiểu đỡ / chứa"**, sắp xếp **"Sức chứa lớn→nhỏ"**.

**Hình dạng mesh không quyết định vật có chứa được đồ hay không. Collider mới quyết định.**

### 3A.1 Các nhóm (2.412 object của catalog)

| Nhóm (`k`) | Số lượng | Nghĩa | Đặt đồ thế nào |
|---|---|---|---|
| `hollow`: **Chứa được (rỗng)** | 27 | Collider có sàn + thành bao kín, lòng trống | Đặt **bên trong**, trên sàn |
| `divided`: **Chứa được, có ngăn** | 6 | Như trên, có vách chia ô | Mỗi ngăn một loại / một màu |
| `leaky`: **Rỗng nhưng collider có khe** | 4 | `HEA_Fru_Z_Fruit_Basket_1/2_01`, `HEA_Fru_Z_Cardboard_Box_4_01`, `HEA_Rtg_Ludoboard_01` | Dùng đồ to hơn khe, hoặc kiểm tra trong Unity |
| `shallow`: **Lõm nông** | 7 | Vành < 0.6 (tart, pizza, nửa đu đủ, bát mì, mancala…) | Như khay / đĩa |
| `flatTop`: **Mặt trên phẳng, đỡ được** | 395 | Mặt trên collider phẳng (≥ 2.5 u²) | Đặt **lên trên**: bàn tiệc, nắp tower, đế pyramid |
| `lookConcave`: **Lõm ở hình, collider đặc** | 76 | Trông lõm nhưng collider lấp kín lòng | **Không đặt vào lòng** |
| `named`: **Tên là đồ đựng nhưng đặc** | 201 | Tên chứa basket / bowl / cup / box… | Coi như vật đặc |
| `none` | 1.696 | — | — |

Theme có vật chứa thật nhiều nhất: **Fruits / Fruits2 (21/44)**. Breads, FastFood, Cakes, Sport, Film, Cosmetic, Retrogames có nhiều **mặt phẳng đỡ** để làm "bàn tiệc".

### 3A.2 Danh sách vật chứa được (44 object, xếp theo diện tích lòng)

Đơn vị u. **y đặt trên đất** = `position.y` để đáy collider chạm đất khi rotation = 0. **Sức chứa** = 1 lớp, 80% diện tích lòng, FP size 1 = 1.13 u, size 2 = 2.31 u.

| ID | Theme | Tier | Loại | y đặt trên đất | Sàn trong | Thành cao | Lòng trong | Diện tích lòng | Sức chứa ~s1 / ~s2 | Level đang dùng |
|---|---|---|---|---|---|---|---|---|---|---|
| `HEA_Fru_Z_WoodCrate_Large_01` | Fruits2 | 11 | Rỗng | +0.00 | 0.32 | 2.45 | 10.7 × 7.2 | 72.5 | 45 / 10 | 9 |
| `Z_WoodCrate_Large` | Fruits | 11 | Rỗng | +0.00 | 0.35 | 2.38 | 10.5 × 6.8 | 65.8 | 41 / 9 | 5 |
| `HEA_Fru_Basket_grape_1_01` | Fruits2 | 11 | Có ngăn (2) | +0.38 | 0.72 | 8.07 | 12.4 × 6.7 | 64.3 | 40 / 9 | 2 |
| `JF_Box_Cardboard_Small_003` | JapaneseFood | 10 | Rỗng | -0.01 | 0.20 | 0.94 | 11.9 × 5.5 | 63.7 | 39 / 9 | 7 |
| `Z_Box_Fancy` | Fruits | 10 | Rỗng | +0.00 | 0.00 | 2.18 | 7.7 × 7.7 | 56.1 | 35 / 8 | 129 |
| `tray_4` | Breads | 9 | Rỗng | +0.00 | 0.29 | 1.52 | 9.7 × 5.7 | 53.0 | 33 / 7 | 230 |
| `Z_Cardboard_Box_2` | Fruits | 9 | Rỗng | +0.00 | 0.28 | 2.16 | 9.0 × 6.0 | 51.9 | 32 / 7 | 149 |
| `HEA_Fru_Z_Box_Fancy_01` | Fruits2 | 10 | Rỗng | +0.00 | 0.32 | 2.15 | 7.5 × 7.4 | 51.6 | 32 / 7 | 17 |
| `HEA_Fru_Z_Cardboard_Box_4_01` | Fruits2 | 9 | Rỗng, có khe | +0.02 | 1.12 | 2.80 | 7.1 × 7.1 | 50.5 | 31 / 7 | 26 |
| `HEA_Fru_Z_Cardboard_Box_2_01` | Fruits2 | 9 | Rỗng | +0.00 | 0.30 | 2.05 | 8.8 × 5.8 | 48.4 | 30 / 7 | 31 |
| `tray_5` | Breads | 9 | Rỗng | +0.00 | 0.51 | 1.05 | 6.4 × 6.4 | 39.5 | 24 / 5 | 147 |
| `HEA_Fru_Z_Cardboard_Box_1_01` | Fruits2 | 8 | Rỗng | +0.00 | 0.28 | 2.03 | 6.7 × 5.0 | 31.3 | 19 / 4 | 19 |
| `HEA_Fas_Shoppingcart_01` | Fashion | 11 | Rỗng | -0.04 | 3.72 | 5.64 | 6.5 × 4.9 | 30.0 | 18 / 4 | 11 |
| `Cardboard_Box_3` | Vegetables | 8 | Rỗng | -0.19 | 0.28 | 1.55 | 6.7 × 4.7 | 29.3 | 18 / 4 | 62 |
| `HEA_Fas_Basket_01` | Fashion | 10 | Có ngăn (2) | +0.00 | 0.64 | 6.59 | 8.2 × 5.2 | 27.6 | 17 / 4 | 12 |
| `HEA_Fru_Z_Cardboard_Box_3_01` | Fruits2 | 8 | Có ngăn (4) | +0.00 | 0.28 | 2.03 | 6.9 × 5.3 | 26.8 | 16 / 4 | 6 |
| `HEA_Spo_Tennisbasket_02` | Sport | 9 | Rỗng | +0.00 | 4.66 | 4.25 | 5.1 × 4.7 | 21.9 | 13 / 3 | 10 |
| `HEA_Spo_Tennisbasket_01` | Sport | 9 | Rỗng | +0.00 | 4.66 | 4.25 | 5.1 × 4.7 | 21.9 | 13 / 3 | 10 |
| `HEA_Cmt_Makeupbox_02` | Cosmetic | 7 | Có ngăn (5) | +0.00 | 0.87 | 1.29 | 6.8 × 4.6 | 20.7 | 12 / 3 | 0 |
| `HEA_Cmt_Makeupbox_01` | Cosmetic | 7 | Có ngăn (5) | +0.00 | 0.87 | 1.29 | 6.7 × 4.5 | 20.6 | 12 / 3 | 0 |
| `479_trashbin` | Toys | 8 | Rỗng | -0.08 | 1.52 | 5.07 | 4.3 × 4.3 | 16.5 | 10 / 2 | 126 |
| `HEA_Hsp_Patientmonitor_01` | Hospital | 6 | Lõm nông | +0.00 | 1.47 | 0.45 | 3.7 × 3.7 | 13.4 | 8 / 2 | 10 |
| `ToGo_Tray_1` | Drinks | 9 | Có ngăn (4) | +0.05 | 0.14 | 1.45 | 6.3 × 6.0 | 12.7 | 7 / 1 | 73 |
| `wood_basket` | Vegetables | 5 | Rỗng | -0.13 | 0.09 | 1.50 | 4.7 × 2.9 | 12.3 | 7 / 1 | 182 |
| `WoodCrate_Small` | Vegetables | 6 | Rỗng | -0.04 | 0.21 | 1.24 | 3.5 × 3.5 | 10.8 | 6 / 1 | 137 |
| `HEA_Rtg_Ludoboard_01` | Retrogames | 6 | Rỗng, có khe | +0.00 | 0.34 | 0.75 | 3.2 × 3.2 | 10.0 | 6 / 1 | 62 |
| `Z_Fruit_Basket_2` | Fruits | 6 | Rỗng | -0.01 | 0.09 | 1.80 | 3.3 × 3.2 | 9.6 | 5 / 1 | 221 |
| `HEA_Fru_Z_Fruit_Basket_1_01` | Fruits2 | 6 | Rỗng, có khe | +0.00 | 0.28 | 5.54 | 3.1 × 3.1 | 9.6 | 5 / 1 | 16 |
| `HEA_Fru_Z_Fruit_Basket_2_01` | Fruits2 | 6 | Rỗng, có khe | +0.00 | 0.28 | 5.54 | 3.1 × 3.1 | 9.6 | 5 / 1 | 3 |
| `Z_Fruit_Basket_1` | Fruits | 6 | Rỗng | -0.01 | 0.09 | 1.80 | 3.3 × 3.2 | 9.6 | 5 / 1 | 183 |
| `HEA_Rtg_Mancalagame_01` | Retrogames | 7 | Lõm nông | +0.00 | 0.31 | 0.32 | 2.9 × 2.9 | 8.2 | 5 / 1 | 28 |
| `HEA_Fim_Mug_01` | Film | 7 | Rỗng | +0.00 | 0.24 | 4.16 | 2.9 × 2.7 | 6.8 | 4 / 1 | 14 |
| `HEA_Uds_Treasurechest_01` | Undersea | 10 | Rỗng | -0.01 | 1.47 | 7.38 | 6.2 × 1.3 | 6.4 | 4 / 0 | 22 |
| `Z_Berrry_Box_3` | Fruits | 5 | Rỗng | +0.00 | 0.04 | 2.14 | 2.6 × 2.5 | 5.5 | 3 / 0 | 305 |
| `Z_Berrry_Box_2` | Fruits | 5 | Rỗng | +0.00 | 0.18 | 1.99 | 2.6 × 2.5 | 5.5 | 3 / 0 | 131 |
| `Z_Berrry_Box_1` | Fruits | 5 | Rỗng | +0.00 | 0.18 | 1.99 | 2.6 × 2.5 | 5.5 | 3 / 0 | 86 |
| `HEA_Fru_Z_Berrry_Box_2_01` | Fruits2 | 5 | Rỗng | +0.00 | 0.38 | 1.85 | 2.5 × 2.5 | 5.1 | 3 / 0 | 23 |
| `HEA_Fru_Z_Berrry_Box_3_01` | Fruits2 | 5 | Rỗng | +0.00 | 0.26 | 1.98 | 2.5 × 2.4 | 4.8 | 3 / 0 | 22 |
| `HEA_Fru_Z_Berrry_Box_1_01` | Fruits2 | 5 | Rỗng | -0.01 | 0.25 | 1.98 | 2.5 × 2.4 | 4.8 | 3 / 0 | 19 |
| `1216_tart_03` | Cakes | 3 | Lõm nông | +0.02 | 0.89 | 0.28 | 1.9 × 1.9 | 3.8 | 2 / 0 | 220 |
| `HEA_Brf_Pastabowl_01` | Breakfast | 3 | Lõm nông | -0.03 | 1.16 | 0.47 | 1.4 × 1.4 | 2.0 | 1 / 0 | 170 |
| `Papaya_Green_Half` | Fruits | 4 | Lõm nông | -0.06 | 1.11 | 0.31 | 1.2 × 1.2 | 1.5 | 0 / 0 | 271 |
| `FF_Pizza_7` | FastFood | 7 | Lõm nông | +0.00 | 0.69 | 0.54 | 1.0 × 1.0 | 1.1 | 0 / 0 | 11 |
| `CeremonySet_2` | Drinks | 1 | Lõm nông | +0.00 | 0.81 | 0.26 | 0.8 × 0.8 | 0.7 | 0 / 0 | 264 |

Ghi chú:

- Hầu hết vật chứa có pivot ở đáy (y ≈ 0); vài cái lệch vài cm (`Cardboard_Box_3` −0.19, `wood_basket` −0.13). **Luôn đặt y theo dữ liệu quét.**
- ⚠ `Z_Box_Fancy`: sàn collider dày 0, đồ có thể lọt sàn. ⚠ `JF_Box_Cardboard_Small_003`: prefab nằm nghiêng, số đo lòng chưa tin được. ⚠ `HEA_Uds_Treasurechest_01`: nắp mở chiếm một phần lòng.
- `HEA_Spo_Tennisbasket_01/02`, `HEA_Fas_Shoppingcart_01` có **sàn treo cao** (4.7 u, 3.7 u).
- Bộ **Obstacles** (`TableTop`, `Column_*`, `Arch`, `WoodenCrate_Big`) là bộ dựng kệ / bàn / cột. ⚠ Xem cờ `IsObstacles` trước khi dùng làm đế.
- **Lõm ở hình mà dùng nhiều**: `Coconut_Half`, `645_duboat`, `Cantaloupe_Half`, `743_SetofBrushes`, `v_cup_variant_*`. **Không** đặt đồ vào lòng.

**Dữ liệu cho tool:** `prop_bounds.json` lấy từ `catalog_support.json` (`k, py, h, fl, wl, in, a, c1, c2, n, ta, col`). Cần thêm `container.inner` khi xếp đồ theo lưới trong lòng.

### 3A.3 Luật đặt đồ vào vật chứa

| Luật | Giá trị |
|---|---|
| Vị trí | Footprint OBB của đồ nằm **trong lòng trong**, cách thành ≥ 0.05 u |
| y | `y = y_container + floorTop − minY(đồ)` |
| Cỡ đồ | fp đồ ≤ 0.45 × cạnh ngắn của lòng; hero đơn ≤ 0.9 × cạnh ngắn |
| Xếp trong lòng | Grid khít (pitch 1.0–1.05 fp), Pile, hoặc pattern mini |
| Độ đầy | **Đầy**: đỉnh đồ ≤ thành. **Đầy ắp**: lớp 2 thưa (≤ 40% lớp 1), đỉnh ≤ thành + 0.5 h, mỗi món lớp 2 nằm trên ≥ 2 món lớp 1 |
| Hình đồ | Round rất hợp. Long xếp song song cạnh dài. Tall không dùng nếu vượt thành > 50% |
| Có ngăn | Mỗi ô 1 loại hoặc 1 màu |
| Vật chứa | Chỉ xoay Y. Không chồng vật chứa lên vật chứa (trừ hộp lồng). Đứng trên đất |
| Khoảng cách | Như unit thường (§8.1) |

### 3A.4 Ý nghĩa gameplay: đồ trong vật chứa bị "khoá"

Đồ trên sàn vật chứa **không chạm đất**; hố phải đủ to để nuốt vật chứa hoặc làm nó nghiêng.

- **Mô phỏng growth**: đồ trong vật chứa có thành cao ≥ 0.5 × fp đồ chỉ ăn được khi hố đạt tier vật chứa − 1 (**⚠ cần playtest**).
- Sheet *Map Rules* §9 (Containers): L1 trần 4; L186 trần 8 (thùng đóng); L276 trần 10 (thùng lồng). Do đó: < L186 chỉ khay / giỏ thấp chứa support; L186+ goal trong thùng; L276+ hộp lồng.
- Ý đồ tốt: vật chứa là **phần thưởng đóng gói** đặt trước goal cần size đó; **goal trong giỏ** là món cuối của bữa tiệc.

### 3A.5 Combo dùng vật chứa

| Combo | Cấu trúc | Ý đồ | Theme hợp |
|---|---|---|---|
| **Sạp chợ** | 3–6 thùng / giỏ thành hàng hoặc cung, mỗi thùng 1 loại / 1 màu | Khu chợ | Fruits, Vegetables |
| **Giỏ quà** | 1 giỏ lớn + ring đồ nhỏ dưới đất quanh giỏ | Landmark | Fruits, Easter, Valentine |
| **Kho hàng** | Lưới 2×2 / 2×3 thùng, khe 1 FP | Dồn điểm | Fruits2, Garage, Farm |
| **Khay chia ngăn** | Khay 4 ô, mỗi ô 1 màu, xung quanh Rows ly / cốc | Thực đơn | Drinks |
| **Hộp lồng** (L276+) | Thùng lớn → hộp nhỏ → goal | Goal khoá 2 lớp | Fruits, Fruits2 |
| **Bàn tiệc** | Khay / bàn + đồ trên mặt | Món ăn bày | Breads, Drinks, Camping |
| **Kho báu** | Rương mở + coin bên trong + ring quanh | Landmark | Undersea, Egypt |
| **Sọt bóng** | Sọt tennis đầy bóng + bóng rải quanh | — | Sport |

### 3A.6 Bomb và vật chứa

- **B6b "bomb trong giỏ"**: chỉ Super Hard+, bomb phải thấy được từ camera.
- Không đặt bomb trong vật chứa có ngăn mà không còn ô trống khác.

### 3A.7 Checks

| Mã | Điều kiện | Mức |
|---|---|---|
| `INSIDE_SOLID` | Đồ đặt dưới mặt trên của vật đặc | Đỏ |
| `CONTAINER_FIT` | Đồ chạm / xuyên thành, hoặc lệch ra ngoài lòng | Đỏ |
| `CONTAINER_OVERFLOW` | Đỉnh đồ vượt thành + 0.5 h, hoặc lớp 2 không được đỡ | Vàng |
| `LOCKED_GOAL_EARLY` | Goal trong vật chứa thành cao ở level < 186 | Vàng |
| `LOCKED_GROWTH` | Growth thiếu vì support nằm trong vật chứa bị khoá | Vàng |

---

## 4. Thư viện pattern: công thức tham số

### 4.0 Quy ước chung

```
Pattern(n, tier, role, params) -> [Slot{x, z, layer, tier, role, rotY, group}]
pitch = FP[tier] × k_pitch          // mặc định 1.05 (1.00–1.15); "thưa" 1.3–1.6
Tâm pattern ở (0,0). Pattern gắn vào unit (lớp lõi / vòng / tia / viền), unit gắn vào ô khảm.
rotY của slot: "outward", "tangent", "fixed", "random90" (chỉ Compact)
```

**Luật đẹp:**

- **P1 Đều**: độ lệch chuẩn khoảng cách slot kề nhau ≤ 8% pitch (trừ Pile).
- **P2 Kín**: hình khép kín thì khe đóng ≤ 1.2 pitch.
- **P3 Số đẹp**: số cánh / tia / đỉnh ∈ {3, 4, 5, 6, 8, 12}. Grid a×b có a, b ≥ 2 và a:b ≤ 3.
- **P4 Viền nhỏ**: lớp có tier ≥ 4 phải có lớp tier ≤ 2 quanh hoặc trong cùng unit.
- **P5 Một hình một lớp**: slot cùng lớp dùng cùng một hình.
- **P6 Nhịp màu**: ≤ 3 nhóm màu / unit, nhịp cố định (1-1, 2-1, 2-2, ombre).
- **P7 Tỉ lệ dài / rộng của unit ≤ 4**, trừ belt ôm mép (§4.8). Không pattern nào nhô ra khỏi outline map.

### 4.1 Vòng mở màn (bắt buộc, tâm = spawn)

| Pattern | Công thức | Tham số |
|---|---|---|
| RingN | `r_k = r0 + k·pitch2`, `n_k = round(2π r_k / pitch)` | r0 = R_stage0 + 0.5 FP[1] (⚠ tạm r0 = 1.6 FP[1]) |
| Polygon (vuông, thoi, lục giác, bát giác) | Slot đều trên chu vi đa giác m cạnh | m ∈ {4, 6, 8} |
| Star | Vòng r0 + m tia ngắn 2–3 slot | m ∈ {5, 6, 8} |
| **Sao xen** (mẫu Level_Hard_2) | Vòng r0 + m tia 2 slot; tia xen 2 vai trò (goal nhỏ / support) | m ∈ {8, 12} |
| Flower | m mini-ring (5–7 slot) trên vòng r0 + 1.5 FP[1] | m ∈ {5, 6, 8} |
| Sunburst | m tia, dài / ngắn xen | m ∈ {8, 12} |
| Swirl | 1–2 nhánh xoắn `r = r0 + bθ` | b = pitch / π |

Ràng buộc: tier ≤ 2 (≤ 3 nếu Max hole size ≥ 6); phủ ≥ 330°; điểm engine ≥ điểm lên stage 1 × 1.2; không bomb / tower / Cao trong vòng + 4 FP[1]. **Goal nhỏ (size 1) được phép vào vòng mở màn** nếu goal đó có ≥ 3 cụm khác ở xa.

### 4.2 Pattern goal (đúng tên trong sheet)

| Pattern | Công thức slot | Biến thể | Hình hợp |
|---|---|---|---|
| Ring | `θ_i = 2πi/n`, `r = n·pitch/2π`. n > 40 → Double ring | lõi support; cung 300°; xen 2 màu | Round, Cylinder |
| Double ring | Vòng trong n1, ngoài n2, `r2 = r1 + pitch`, lệch nửa bước | trong goal / ngoài support | Round, Compact |
| Grid block | a×b ≈ n, a:b ≤ 3 | bo góc; khoét tâm; brick; xoay 45° | Compact, Flat |
| Checkerboard | Lưới a×b, ô chẵn goal, lẻ support | ô 2×2; caro chéo | Flat, Compact |
| Rows | k hàng × m, khoảng hàng 1.5–2 pitch | bậc thang; 2 tier xen | Cylinder, Long |
| Diagonal lines | k đoạn 45°, khoảng 2 pitch | chữ X; bậc | Long, Cylinder |
| Triangle / V | Tam giác đặc hoặc chữ V | chevron đôi; tam giác rỗng | Mọi hình |
| Arc / wave | Cung 60–180°; hoặc sóng λ ≥ 6 pitch | sóng đôi; **belt ôm mép** (§4.8) | Round, Long |
| Border frame | Chữ nhật rỗng | khung đôi; cổng; **làm khung chứa** (§5 Hộp quà) | Compact, Cylinder |
| Spiral | `r = a + bθ`, `b = 1.2·pitch/2π` | xoắn kép | Round |
| Clusters 3-4 | 3–4 slot sát nhau × số cụm | trên khay; **mỗi cụm ở một unit khác** | Mọi hình |
| Spread singly | 1 slot / mốc | tâm landmark; đứng riêng sát mép | Irregular, Tall |

**Một pattern trong sheet không có nghĩa là một cụm.** Pattern goal là **hình chủ đạo** của các cụm goal đó; mỗi goal vẫn chia thành nhiều cụm rải theo §8.4. Ví dụ "Ring" cho 91 goal → 3 unit có vòng goal ở các vùng khác nhau + 1 belt.

### 4.3 Họ tròn

| Pattern | Công thức | Biến thể |
|---|---|---|
| Concentric | 2–4 ring, `r_k = r0 + k·1.2 pitch` | xen màu theo vòng; tier tăng vào tâm |
| Flower | Lõi + m cánh (mini-ring hoặc ellipse) | cánh 2 lớp; lõi tower |
| **Hoa 5** | 5 vật vừa / to quanh 1 vật tâm, khoảng cánh ≈ 1.05 pitch | cánh là trái tim / macaron to; có khung quanh |
| Sunburst | m tia, mỗi tia L slot | tia dài ngắn xen; pinwheel |
| Pile | Poisson-disk trong hình tròn | lớp 2 thưa |
| Bubble | Nhiều ring nhỏ 1 : 1.4 : 2 | trong khung |

### 4.4 Họ góc cạnh

| Pattern | Công thức | Biến thể |
|---|---|---|
| Frame + core | Khung vuông + lõi cách khung 1 pitch | lõi xoay 45°; lõi tower |
| Diamond | Vuông xoay 45° (viền hoặc đặc) | **2 lớp: viền support + lõi goal**; tâm bomb |
| Cross / Plus / X | 2 dải vuông góc rộng 1–3 slot | tâm tower |
| Hexagon / Honeycomb | Lưới hex | hex rỗng; tổ ong 7 hex |
| Striped bars / **Vạch kẻ** | k thanh song song; vạch kẻ: thanh ngắn so le 2 màu như gạch | xoay 45°; equalizer |
| 2×2 wrapped | 4 vật tier ≥ 4, mỗi vật có viền ring tier ≤ 2 | 3×3 wrapped |
| Stairs | Hàng tier tăng dần | bậc 2 chiều |

### 4.5 Họ hình vẽ (≤ 2 / level)

Heart, Star, Smiley, Arrow, **nốt nhạc**, chữ / số, biểu tượng theo theme.

- Sinh từ **bitmap mask** (lưới 1 pitch). Cỡ ≥ 8 × 8 pitch. **Lấp dày** (mẫu: nốt nhạc kẹo hồng), không chỉ viền.
- Hai hình giống nhau đặt cạnh nhau (cặp) đọc tốt hơn một hình.
- Không dùng logo hay nhân vật có bản quyền.

### 4.6 Dẫn đường

| Pattern | Công thức | Ghi chú |
|---|---|---|
| Path | Polyline / Bezier nối 2 unit, bước = pitch | **Chỉ dùng khi 2 unit cách nhau ≤ 2 bề rộng unit.** Không dùng để nối khu xa |
| Chevron | `>` 2 đoạn 30–45°, lặp 2–3 | Nằm **trong** khe giữa unit |
| Gate | 2 mốc Cao hai bên | — |

### 4.7 Filler

Mini-ring 5–6, square 4–8, bar 3–5, triangle 3, mini-pile 4–7. Tier và palette theo vùng; tâm snap lưới 0.5 FP[1].

### 4.8 Belt (ôm mép) và Hàng rào (khâu) — mới

| Pattern | Công thức | Luật |
|---|---|---|
| **Belt mép** | Slot đều trên một đoạn của **outline thu vào 1–1.5 FP** (cung hoặc cạnh thẳng), bước 1.05–1.3 pitch | Dài 0.3–0.7 cạnh map. **Song song với mép**, không vượt outline. Tối đa 2–3 belt / level, không đặt cạnh nhau. Hợp với goal / support Long (bánh cuộn, que kẹo) |
| **Hàng rào** | 4–6 object vừa, khác màu hoặc khác loại cùng tier, xếp một hàng pitch 1.05 | Unit S để khâu khe giữa unit M. Hướng song song cạnh unit kề. Lặp 3–8 lần / level |
| **Mũi khâu** | 3–5 object nhỏ thành cụm (tam giác, chấm 2×2) | Lấp khe hở ≥ 2 × gap chuẩn |

**Cấm:** dải (line, row 1 hàng, arc, path) có độ dài > 3 × bề rộng unit kề mà **không** ôm mép và **không** nối 2 unit; dải có một đầu chĩa ra ngoài outline hoặc vào vùng trống.

---

## 5. Unit combo (lồng và ghép pattern)

Unit là đơn vị của tấm khảm. **Mỗi unit gồm 2–4 lớp pattern**, mỗi lớp một vai trò / một hình. Unit chia 3 cỡ:

| Cỡ | Đường kính | Số slot | Dùng | Số lượng / level |
|---|---|---|---|---|
| **XL landmark** | 9–16 u | 40–150 | Mốc của template, lặp 2–4 lần | 3–5 |
| **M** | 5–9 u | 15–60 | Thân tấm khảm | 50–70% số unit |
| **S** | 2–5 u | 3–12 | Khâu khe, hàng rào, hoa 5 nhỏ | lấp phần còn lại |

### 5.1 Trộn vai trò trong một unit

Gán vai trò theo **lớp**, từ trong ra ngoài:

| Lớp | Vai trò thường gặp | Ghi chú |
|---|---|---|
| Tâm | goal to (Spread singly / goal cuối), tower, bomb (B2) | 1–5 slot |
| Lõi | goal nhỏ số lượng lớn, hoặc support | Dày, pitch 1.0–1.05 |
| Vòng / viền | support khác loại (khác hình, khác màu với lõi) | Tương phản với lõi |
| Tia / vòng ngoài | support nhỏ hoặc goal Long | Thưa hơn (1.2–1.5 pitch) |

Luật:

- **≥ 60% unit (M và XL) trộn ≥ 2 vai trò.** Unit một vai trò chỉ dùng cho S, belt, hình vẽ dày.
- Goal và support trong cùng unit phải **khác màu chính** hoặc **khác hình** để goal nổi lên.
- Lớp ngoài cùng của unit có tier ≥ 4 phải là tier ≤ 2 (luật P4), trừ "Vòng canh" (vật to bao ngoài có chủ ý, bên trong là đồ nhỏ).

### 5.2 Thư viện combo

| Combo | Cỡ | Công thức (trong → ngoài) | Vai trò | Biến thể |
|---|---|---|---|---|
| **Bánh trong lồng** | XL | 1 vật to (goal to) → Ring vật vừa → Sunburst que nhỏ 12–24 tia | goal + 2 support | ring là đa giác; tia 2 màu xen; lặp 3 lần làm landmark |
| **Kim cương hai lớp** | M–XL | Diamond viền support → Diamond đặc goal nhỏ | support + goal | lõi caro 2 màu; xoay 0 / 45 |
| **Vòng canh** | XL | 3–5 tower thấp → Ring đồ nhỏ → Ring 8 vật to | tower + support nhỏ + support to | vật to là donut, phao, bánh xe |
| **Hộp quà** | XL | Frame chữ nhật support chứa 2–3 mini pattern (Hoa 5, row ngắn, Flower) | khung support + bên trong có goal | khung đôi; 1 góc khung hở |
| **Hộp dài** | M–XL | Frame chữ nhật dài (a:b 1:3) chứa 2–3 làn Rows khác vai trò | khung + làn goal + làn support | xoay 45°; làn xen màu |
| **Tháp có lính** | M | Tower ×3–5 ở tâm → 6–8 vật Cao đứng quanh | tower + support cao | lính 2 màu xen |
| **Hoa 5** | S–M | 5 vật vừa / to quanh 1 vật tâm | goal hoặc support | có khung vuông quanh |
| **Pháo hoa** | M | Tower ở tâm → 6–8 tia ngắn (2–3 slot) | tower + goal Long | tia xen dài ngắn |
| **Khung nhỏ** | S–M | Frame vuông 12–20 slot quanh 1 vật tâm khác loại | viền goal / support + tâm | khung tròn |
| **Vạch kẻ** | M–XL | Striped bars ngắn so le 2 màu thành khối chữ nhật | 2 support / support + goal | xoay 45° |
| **Hình vẽ dày** | M–XL | Mask (nốt nhạc, tim, sao) lấp kín đồ nhỏ | 1 vai trò | đi thành cặp |
| **Mắt bão** | M–XL | tâm (bomb / tower) → Ring support → Ring goal | goal + support | ring đôi |
| **Bàn tiệc** | M | Flat lớn + Clusters goal trên mặt → Ring nhỏ dưới đất | goal + support | 2–3 bàn |
| **Pháo đài** | XL | Lõi grid → Border frame có cổng → 4 tower ở góc | goal + support + tower | cổng 2 phía |
| **Vườn** | XL | Lưới 3×3 mini-pile / Hoa 5, ô giữa là hero | nhiều vai trò | lưới so le |
| **Thiên hà** | M–XL | Spiral goal → Bubble dọc nhánh | goal + support | xoắn kép |
| **Bia bắn** | M | Concentric, tier tăng vào tâm | support + goal tâm | bia vuông |
| **Tổ ong** | M | 7 hex, hex tâm là goal | goal + 2 palette | thiếu 1 hex = bomb |
| **Băng chuyền** | M | Striped bars + Chevron chĩa về goal | support + goal | — |
| **Hàng rào / Mũi khâu** | S | §4.8 | filler / support | — |
| **Vật chứa** (Sạp chợ, Giỏ quà, Kho hàng…) | M–XL | §3A.5 | — | — |

**Landmark lặp lại**: chọn 1 combo XL, đặt 2–4 bản ở các mốc của template. Mỗi bản đổi ≥ 1 yếu tố (màu tia, số tia, hình vòng, goal ở tâm hay support ở tâm). Mẫu Level_Hard_2: 3 bản "Bánh trong lồng".

---

## 6. Toán tử biến thể

Mỗi unit áp **2–4 toán tử**, mỗi toán tử có miền tham số cố định.

| Mã | Toán tử | Tham số | Áp cho | Cấm |
|---|---|---|---|---|
| V1 | Scale | ×0.7–1.3 số slot / bán kính | Mọi | — |
| V2 | Density | k_pitch 1.0–1.6, cố định trong lớp | Mọi | Trộn 2 mật độ trong 1 lớp |
| V3 | Cut | Giữ cung 180–300° / khung → U, L | Ring, Frame, Arc | Phần hở quay ra ngoài map |
| V4 | Nest | Lồng pattern khác vào trong, ≤ 4 lớp | Ring, Frame, Diamond | — |
| V5 | Interleave | Xen tier / màu / **vai trò** theo nhịp 1-1 / 2-1 / 2-2 | Mọi | Nhịp ngẫu nhiên |
| V6 | Gradient | Tier / màu / độ cao tăng dần một chiều | Rows, Spiral, Concentric, Stairs | Đảo chiều |
| V7 | Morph | Ring ↔ đa giác ↔ sao | Ring, Polygon | — |
| V8 | Negative space | Khoét hình trong khối đặc ≥ 2 pitch | Grid, Checkerboard | — |
| V9 | Raise | Nâng một phần lên layer 1 | Grid, Pile, Flower lõi | Vòng mở màn |
| V10 | Local mirror | Đối xứng trong unit | Mọi | — |
| V11 | Jitter | ±0.15 pitch, xoay ±10° | **Chỉ** Pile, Bubble | Rows, Grid, Ring |
| V12 | Swap | Đổi object cùng tier, cùng hình, khác màu | Mọi | Đổi hình trong 1 lớp |
| V13 | Rotate | Theo hướng chủ đạo của level (0/45/90 hoặc tangent) | Mọi | Góc lẻ |
| **V14** | **Mix role** | Gán lớp / nhịp cho goal và support trong cùng unit (§5.1) | Mọi unit M, XL | — |
| **V15** | **Container** | Biến Frame / Ring thành khung chứa 2–3 mini pattern | Frame, Ring lớn | > 3 mini pattern |
| **V16** | **Repeat landmark** | Nhân bản unit XL tới các mốc, mỗi bản đổi ≥ 1 yếu tố | XL | Bản sao y hệt |

**Ngân sách đa dạng mỗi level:**

- số **loại pattern** ≥ 6 (< 600 obj) / 8 (< 1.200) / 10 (≥ 1.200);
- ≥ 4 combo khác nhau, trong đó ≥ 2 combo nhiều lớp (≥ 3 lớp);
- ≥ 5 toán tử khác nhau, **bắt buộc có V14**;
- không loại pattern nào > 30% số unit (trừ S);
- 2 unit kề nhau khác ít nhất **2 trong 4**: combo, toán tử chính, palette, băng độ cao.

**Giữa các level (bulk):** 2 level liên tiếp không trùng template; không trùng combo landmark trong 5 level gần nhất; trong 10 level, mỗi combo ≤ 3 lần làm landmark.

---

## 7. Bomb

### 7.1 Cơ chế (code)

- `specialProps` id `Bomb`, pivot ở đáy, rotation X = Z = 0, scale qua `scaleSize`.
- **Chỉ giết khi rơi vào hố**: L nguy hiểm ~65–75% tiến độ; M ~50%; S ~30–35%. Mapping scale ↔ stage **⚠ cần chốt** (tạm L 2.0, M 1.5, S 1.0).
- Có khiên đầu game. Bomb runtime (Debuffs) rơi ngẫu nhiên; bomb trong layout là phần có chủ đích.

### 7.2 Kiểu đặt

Với map khảm, "tiến độ" của một điểm = **khoảng cách đi từ spawn / khoảng cách xa nhất**, chia 3–4 dải (`HoleLayoutTool.md` §3.3).

| Mã | Kiểu | Công thức vị trí | Tag |
|---|---|---|---|
| B1 | Khe giữa unit | Khe ≥ 2 FP[2] giữa 2–3 unit, không vật Cao ở −z trong 0.6 h (mẫu: 2 TNT nằm ở khe giữa các unit lớn) | Từ L8 |
| B2 | Mắt bão | Tâm Diamond / Ring support | Normal+ |
| B3 | Gác cổng | Cạnh belt / khe dẫn vào unit goal | Normal+ |
| B4 | Cạnh goal | Cách mép cụm goal 0.5–1.5 FP[goal] | Normal (L) / Hard+ (M, S) |
| B5 | Trong cụm | Thay 1 slot trong Grid / Pile / Checkerboard | Hard+, S |
| B6 | Trên đỉnh | Trên tower / bàn tiệc | Hard+ |
| B7 | Sau vật cao | Phía +z của vật Cao | Super Hard+, chỉ L |
| B8 | Bãi mìn | 2–4 bomb S trong unit goal to | Super Hard / Extreme |
| B6b | Trong giỏ | §3A.6 | Super Hard+ |

| Tag | Kiểu cho phép |
|---|---|
| Relief / Bonus | — |
| Normal L8–40 | B1 (L) |
| Normal L41+ | B1–B4 |
| Hard | B1–B6 (≤ 1 bomb kiểu B5 hoặc B6) |
| Super Hard | B3–B7 |
| Extreme | B4–B8 |

### 7.3 Luật

- Không có bomb trong vòng mở màn + 4 FP[1]. Đúng dải L/M/S.
- **Bomb rải như goal**: các bomb nằm ở vùng khác nhau, không 2 bomb trong cùng 1/9 map (trừ B8).
- Thấy được khi hố còn cách ≥ 4 FP[1] (trừ B7). Màu quanh bomb không phải Đen / Xám.
- **Lối thoát**: mọi goal cạnh bomb ăn được từ ≥ 1 hướng, hành lang ≥ 2R. Mỗi unit ≤ 1 bomb (trừ B8).

---

## 8. Bố cục tổng thể (rất quan trọng)

### 8.1 Khảm kín (mosaic)

| Luật | Giá trị |
|---|---|
| Khung | Map có **outline** (chữ nhật bo góc 1:1 – 1:1.4, hoặc theo template). Mọi slot nằm trong outline |
| Phủ | Mọi điểm trong outline cách slot gần nhất ≤ **3 u** (trừ lòng ring / frame / khung chứa có chủ đích). Viền trống sát mép outline ≤ 1.5 FP[1] |
| Khe giữa unit | **0.6–1.2 × FP[tier nhỏ nhất ở 2 mép kề]**, tối thiểu 1.0 u. Đều trên toàn map |
| Khoảng trống | Không có đường tròn trống đường kính > max(3 u, 2.5 FP[1]) trong outline. Khe lớn hơn thì khâu bằng unit S |
| Mật độ phủ | Σ footprint / diện tích outline = 0.30 (Relief) … 0.45 (Super Hard), đo trên **toàn outline** |
| Không dải lạc | Luật P7 + §4.8 |
| Một đảo | Mô phỏng ground ra 1 đảo |

### 8.2 Bộ khung mốc và nhịp

- **Template quyết định bộ khung mốc landmark** (vị trí 3–5 unit XL) và **hướng xoay chủ đạo**:
  - Tam giác: 3 mốc trải rộng, ≥ 0.45 cạnh map giữa 2 mốc.
  - Tứ giác: 4 mốc gần 4 góc (cách mép ~0.2 cạnh).
  - Trục chéo: 3–4 mốc dọc một đường chéo, khối M xoay 45°.
  - Mandala: 4–6 mốc trên vòng quanh tâm map.
  - Lưới (City blocks): unit xếp lưới hàng–cột thẳng, mốc ở ô góc.
  - Sông S: dải unit M theo đường cong S chia map, mốc ở hai bờ.
  - Khung + lõi: belt chạy quanh ≥ 60% chu vi outline, mốc ở lõi.
  - Quần đảo: chỉ cho Relief / Bonus ít object; 3–5 nhóm unit có khe lớn có chủ đích, nối bằng hàng rào.
- **Nhịp**: landmark lặp 2–4 lần (V16). Unit M lặp combo 2–3 lần ở các vùng khác nhau, có biến thể.
- **Phân cấp**: XL : M : S theo số slot ≈ 35 : 50 : 15.
- **Hướng**: khối chữ nhật lớn (Hộp dài, Vạch kẻ, Kim cương) dùng chung 1–2 góc xoay trong level.

### 8.3 Gestalt quy ra số đo

| Nguyên lý | Nghĩa | Đo bằng |
|---|---|---|
| Gần nhau | Slot trong unit sát nhau, unit cách nhau đều | Khe trong unit ≈ 0.05 × fp. Khe giữa unit 0.6–1.2 FP |
| Giống nhau | Landmark lặp, unit M lặp combo | ≥ 1 combo xuất hiện ≥ 2 lần |
| Liên tục | Người chơi luôn có đồ để đi tiếp | Không vùng trống > 3 u trong outline |
| Khép kín | Hình kín đọc tốt | Ring, khung đạt P2 |
| Hình–nền | Khe nhỏ đều làm nền | Mật độ 0.30–0.45 |
| Tiêu điểm | Landmark nổi bật | Landmark là unit lớn nhất, cách nhau ≥ 0.35 cạnh map |
| Phân cấp | XL, M, S rõ | 35 : 50 : 15 |
| Cân bằng | Không lệch một phía | Trọng tâm (theo fp²) cách tâm outline ≤ 10% cạnh |

### 8.4 Rải goal (rất quan trọng)

Chia outline thành **9 vùng** (lưới 3×3; map dẹt thì 2×3 hoặc 3×4).

**Bước 1. Chia mỗi goal thành cụm:**

| Goal | Số cụm k | Mỗi cụm | Đặt vào |
|---|---|---|---|
| Nhỏ (tier ≤ 2), n ≥ 60 | 5–12 | 8–40 slot | Lõi / viền của unit M, belt mép, vòng mở màn (nếu size 1) |
| Nhỏ / vừa, 20 ≤ n < 60 | 3–6 | 5–20 | Lõi unit M, Khung nhỏ, Hoa 5 |
| n < 20, hoặc tier ≥ 5 | n (hoặc n/2 thành cặp) | 1–2 | Tâm landmark + đứng riêng ở mốc sát mép |

**Bước 2. Gán vùng:**

- Mỗi goal có mặt ở **≥ min(k, 5) vùng**.
- **Dồn một phần**: một vùng được giữ phần lớn nhất của goal (điểm nhấn), nhưng **≤ 35% (tối đa 40%)** số slot của goal đó.
- Hai cụm cùng goal cách nhau ≥ 0.2 cạnh map, trừ cặp đối xứng có chủ đích.
- Giữa hai cụm gần nhất của cùng goal phải có **≥ 1 unit khác** (support hoặc goal khác).
- Mỗi nửa map (trái / phải, trên / dưới) đều có mỗi goal.
- Không vùng nào chứa > 50% slot goal của toàn level.

**Bước 3. Thứ tự với growth:**

- Goal tier lớn vẫn rải khắp map (người chơi gặp sớm, quay lại ăn sau), nhưng ≥ 1 cụm của mỗi goal tier ≥ 3 nằm ở dải tiến độ xa spawn.
- Support tier thấp có mặt ở **mọi vùng** (≥ 25% slot mỗi vùng là tier 1–2), nên hố đi hướng nào cũng lớn được.
- Mô phỏng growth theo kiểu **"ăn cụm gần nhất ăn được"** (`HoleLayoutTool.md` §4.2).

### 8.5 Hàm chấm điểm layout (0–100)

```
S = 10·Flow + 10·Hierarchy + 10·Balance + 12·Spacing + 12·Variety
  + 8·Rhythm + 12·Coverage + 6·Readability + 8·Growth + 12·Dispersion
mỗi thành phần ∈ [0,1]
```

| Thành phần | = 1 khi | = 0 khi |
|---|---|---|
| Flow | Đồ nhỏ quanh spawn, tier support tăng dần theo khoảng cách, không vùng trống chắn đường | Đồ to sát spawn, đồ nhỏ chỉ ở một góc xa |
| Hierarchy | 3–5 landmark rõ, XL : M : S ≈ 35 : 50 : 15 | Mọi unit cùng cỡ |
| Balance | Trọng tâm lệch ≤ 5% | Lệch ≥ 20% |
| Spacing | ≥ 85% khe giữa unit trong 0.6–1.2 FP, không khe > 3 u | > 30% khe sai |
| Variety | Đạt ngân sách §6 | Thiếu ≥ 3 tiêu chí |
| Rhythm | Landmark lặp 2–4 lần có biến thể; combo M lặp ở vùng khác nhau | Không lặp, hoặc lặp y hệt |
| Coverage | Phủ kín outline, mật độ đúng tag | Có vùng trống > 3 u, hoặc mép trống |
| Readability | Unit ≥ 5 slot hoặc ≥ 5 u; ≥ 60% unit trộn vai trò | Nhiều unit một vai trò một màu |
| Growth | Tới mọi goal đều đủ stage | Có goal tới sớm |
| Dispersion | Mỗi goal đạt §8.4 (số vùng, ≤ 35% / vùng, có unit xen) | Một goal dồn hết một chỗ |

**Cách chọn:** sinh **K = 8 ứng viên** → loại ứng viên có lỗi đỏ → chọn S cao nhất. Ngưỡng **S ≥ 75**.

### 8.6 Những thứ làm layout xấu (cấm)

| Dấu hiệu | Phát hiện | Sửa |
|---|---|---|
| **Dải dài vô nghĩa kéo ra ngoài** | Unit có tỉ lệ dài/rộng > 4 không phải belt; dải có đầu nằm ngoài outline hoặc ở vùng trống | Bẻ thành 2–3 unit S, hoặc chuyển thành belt ôm mép |
| **Khu tách rời có phố rộng** | Khe giữa nhóm unit > 3 u | Kéo lại, khâu bằng unit S |
| **Goal dồn một chỗ** | Một vùng > 40% slot của một goal | Tách cụm, chuyển sang vùng khác |
| Unit một pattern một màu cỡ lớn | Unit M / XL chỉ 1 vai trò, 1 lớp | Áp V14 / V4 |
| Cụm rắc đều khắp map không có mốc | Không landmark, mọi unit cùng cỡ | Đặt landmark XL theo template |
| Góc xoay lẻ tứ tung | rotY ngoài tập hướng chủ đạo | Snap góc |
| Object lẻ rải rác | > 10% slot không thuộc unit ≥ 3 | Gom thành unit S |
| Mép map trống | Dải dọc mép rộng > 1.5 FP[1] không có đồ | Belt mép hoặc unit S |

---

## 9. Size và màu

**Size:** một lớp dùng 1 tier (hoặc 2 tier có nhịp); pitch theo fp thật khi fill; tier support tăng mềm theo khoảng cách từ spawn; tier ≥ 4 có lớp tier ≤ 2; object fp > 0.9 × 2R (stage lúc tới) đưa ra xa hơn.

**Màu:**

- ≤ 3 nhóm màu / unit, ≤ 4 nhóm / vùng. Các lớp trong unit tương phản nhau.
- Unit kề nhau khác bộ màu.
- Goal không trùng (màu chính + tier) với object không phải goal trong cùng unit.
- Palette dựa trên màu phổ biến trong catalog: Cam 357, Xanh lá 298, Đỏ 273, Xanh dương 235, Trắng 191, Vàng 181, Nâu 174, Tím 174, Be 144, Hồng 134, Xám 91, Đen 91, Xanh ngọc 67. Tránh Đen / Xám quanh bomb.

---

## 10. Tự review (Claude bắt buộc làm trước khi trả layout)

1. **Render PNG** top-down (màu theo vai trò, outline, vùng 3×3) và một ảnh theo góc camera nếu có 3D.
2. **Tự chấm 8 câu**, mỗi câu 1–5:

   | # | Câu hỏi |
   |---|---|
   | 1 | Nhìn 3 giây có thấy bộ khung mốc (landmark) và hướng chủ đạo không? |
   | 2 | Map có kín từ mép tới mép, khe đều, không lỗ trống không? |
   | 3 | Có dải nào dài lạc lõng, chĩa ra ngoài không? (5 = không có) |
   | 4 | Mỗi unit có phải combo lồng / trộn vai trò, đẹp, gọn không? |
   | 5 | Mỗi goal có rải ở nhiều vùng, có dồn một phần nhưng không dồn hết không? |
   | 6 | Có đủ đa dạng (≥ 6 kiểu nhìn khác nhau) mà vẫn hài hoà không? |
   | 7 | Landmark có lặp lại có biến thể không? |
   | 8 | Bomb, tower, vật cao đặt có lý do không? |

3. Câu nào **< 4** thì sửa đúng phần đó, lặp tối đa 3 vòng, sau đó báo designer.
4. Ghi vào Layout JSON: `meta.score`, `meta.review`, cảnh báo còn lại.

---

## 11. Checklist nhanh

1. Outline + spawn + bộ khung mốc theo template. Map kín, khe giữa unit 0.6–1.2 FP, không lỗ > 3 u, mép không trống.
2. 3–5 landmark XL lặp có biến thể; unit M lấp thân; unit S khâu khe.
3. ≥ 60% unit trộn vai trò (V14); ≥ 2 combo nhiều lớp.
4. Không dải lạc: dải dài chỉ là belt ôm mép hoặc nối 2 unit gần.
5. Mỗi goal chia cụm, có mặt ở ≥ min(k, 5) vùng, ≤ 35% / vùng, có unit xen giữa.
6. Vòng mở màn kín, tier 1–2, đủ điểm lên stage 1, không bomb gần.
7. Độ cao: ≤ 2 điểm Cao / vùng, chồng vững.
8. Vật chứa đúng §3A.
9. Bomb đúng kiểu, đúng dải, rải vùng khác nhau, có lối thoát.
10. Growth đủ stage, size ratio đạt target. Một đảo. S ≥ 75. Tự review mọi câu ≥ 4.
