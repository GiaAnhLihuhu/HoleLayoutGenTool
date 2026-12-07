# Hole Layout Tool

Web tool giúp level designer của **Hunt It All / Hole Em All** sinh và chỉnh layout level (chức năng ① Layout). Tool chạy hoàn toàn trên trình duyệt, không cần build, và được host dưới dạng Claude artifact.

Tài liệu thiết kế: [`docs/HoleLayoutTool.md`](docs/HoleLayoutTool.md) và [`docs/PatternGuideline.md`](docs/PatternGuideline.md).

## Chạy trên máy

Trình duyệt chặn ES module khi mở file trực tiếp (`file://`), nên cần chạy một web server tĩnh từ thư mục gốc:

```bash
npm run dev                  # http-server ở cổng 8080, không cache
# hoặc
python3 -m http.server 8080
```

Sau đó mở http://localhost:8080.

## Cấu trúc

```
index.html            khung trang: HTML tĩnh, nạp css/*.css và js/main.js
css/                  base · header · layout · canvas · panels · modal
js/
  main.js             điểm vào: gắn sự kiện (init.js), nạp catalog, khôi phục brief đã lưu
  init.js             gọi init() của các module UI theo đúng thứ tự
  core/               dom, math, constants, rng, store (localStorage), state (S, FP, R, cost)
  data/               catalog (Object Catalog, normBrief), brief-parse (đọc sheet / CSV)
  gen/                geom, patterns, layout-util, units, mosaic, bombs, combo-name, run (K ứng viên)
  sim/                overlap (kiểm tra đè theo collider thật), zones (Mở màn → Finale), greedy (người chơi ăn tham), ground (GroundGenerator)
  eval/               evaluate (điểm + check đỏ / vàng)
  draw/               tools (hình học vẽ: đường, vòng, lưới, bút rải; không đụng DOM)
  app/                generate (nút Gen, reeval), history (undo / redo)
  ui/                 draw, canvas-input, menu, inspector, right-panel, growth-chart, actions,
                      edit-object, clipboard, palette, picker, brief-form, settings, toolbar,
                      help, tooltip, modal, toast, icons, ops (toán tử V, xen tier), layers (các lớp của cụm),
                      draw-mode (chế độ vẽ pattern), count-badge (vượt số lượng),
                      transform (gộp / phóng cụm), overlap-fix (gỡ đè),
                      ctx-menu (bảng chuột phải), brief-sync (object vẽ lên brief)
  io/                 unity-level (Level JSON cho Unity), export (Layout JSON, PNG), import-json,
                      brief-file (CSV / Excel), download
catalog.json          Object Catalog rút gọn: [id, theme, pts, fp, h, màu, hex, loại support, lv, ic, ip]
img/c00–c12.json      thumbnail object theo khối (picker tự tải khi cần)
support.json          phân loại đỡ / chứa (đã đối chiếu collider Unity), giống artifact Object Catalog
data/shape-unity.json đo collider trong Unity: hollow / divided / shallow / flatTop / curved / leaky, sàn, thành, kích thước lòng
tests/                run.mjs + brief mẫu L101
docs/                 tài liệu thiết kế, changelog.md (ghi mọi thay đổi)
```

### Quy tắc phụ thuộc

- `core/`, `data/catalog.js`, `gen/`, `sim/`, `eval/` **không đụng DOM**. Nhờ vậy có thể chạy bộ gen trong Node để test. Giữ nguyên quy tắc này khi sửa.
- `ui/`, `app/` và `io/` được dùng DOM. Code gắn sự kiện lúc khởi động nằm trong hàm `init()` của từng module; `main.js` gọi các hàm này sau khi mọi module đã nạp, để tránh lỗi thứ tự khi các module import vòng tròn.
- Biến `let` ở cấp module chỉ được gán lại ngay trong module khai báo nó, vì ES module không cho phép gán vào biến import. Trạng thái dùng chung đặt trong object `S` (`core/state.js`) và sửa qua thuộc tính.

## Kiểm tra

```bash
npm install     # lần đầu: cài eslint
npm run lint    # bắt biến chưa khai báo, gán vào import, biến không dùng
npm test        # chạy bộ gen trên 12 seed: đủ goal, điểm ≥ 70, lỗi đỏ không quá 1/4 số seed
```

`npm test` chỉ cần Node 18 trở lên, không cần trình duyệt.

## Đưa lên Claude artifact

Artifact là trang nhiều file, phục vụ đúng cấu trúc thư mục này. Khi sửa xong, nhờ Claude publish lại, chỉ gửi những file đã đổi (`index.html`, `css/`, `js/`, `catalog.json`). Thư mục `img/` đã có sẵn trên artifact nên không cần gửi lại. Không đưa `node_modules/`, `tests/`, `docs/` lên artifact. Mỗi lần sửa nhớ ghi vào `docs/changelog.md`.

## Xuất sang Unity

Nút **Unity JSON** tải `L{level}_unity.json` đúng định dạng `Level` (9 key). Trong Unity: chọn Level asset → **Import from JSON**, hoặc **Tools › Batch Level JSON Importer**. Nút **Layout (tool)** là bản riêng của tool để mở lại và sửa tiếp, Unity không đọc được.

## Lưu ý đã biết

- **Cùng seed chưa chắc ra cùng layout.** Bộ gen dùng `Math.sin`, `Math.cos`… và các hàm này lệch nhau ở chữ số cuối giữa các engine (Node khác Chrome). Ngay trong một tab Chrome, khi engine tối ưu code sau vài lần chạy, layout của cùng một seed cũng có thể đổi. Bản một-file cũ cũng bị như vậy. Cách khắc phục dự kiến: làm tròn toạ độ sau mỗi bước gen, hoặc dùng bảng sin/cos riêng.
- Bảng stage hố, các hằng GroundGenerator và scale bomb vẫn là số tạm (⚠ trong tool).
