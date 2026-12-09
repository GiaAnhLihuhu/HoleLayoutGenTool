// ui/help.js — Hộp thoại hướng dẫn và cấu trúc file brief.
import { $, esc } from '../core/dom.js';
import { SAMPLE } from '../data/brief-parse.js';
import { xlsxLib } from '../io/brief-file.js';
import { save } from '../io/download.js';
import { ICDL } from './icons.js';
import { showModal } from './modal.js';
import { toast } from './toast.js';

export const FMT = [['Level', 'Bắt buộc', '101', 'Số level. Mỗi dòng dưới header là một level.'],
['Level theme', 'Bắt buộc', 'Fruits', 'Tên theme đúng như trong Object Catalog.'],
['Tag', 'Nên có', 'Normal', 'Relief, Bonus, Normal, Hard, Super Hard, Extreme.'],
['Time limit (s)', 'Nên có', '120', 'Ghi vào timer.'],
['Max hole size', 'Nên có', '7', 'Size hố tối đa.'],
['Goal 1 item … Goal 4 item', 'Ít nhất Goal 1', 'Cherry_Red', 'ID object trong catalog. Ô trống = không có goal đó.'],
['Goal 1 amount … Goal 4 amount', 'Ít nhất Goal 1', '40', 'Số lượng goal.'],
['Goal 1 hole size … Goal 4 hole size', 'Tuỳ chọn', '1', 'Chỉ để đối chiếu. Size thật lấy từ catalog; lệch thì tool cảnh báo.'],
['Map patterns (per goal)', 'Tuỳ chọn', 'Ring; Rows; Triangle / V; Spread singly', 'Pattern theo thứ tự goal. Nhận: Checkerboard, Rows, Diagonal lines, Triangle / V, Ring, Arc / wave, Double ring, Grid block, Border frame, Spiral, Clusters of 3-4, Spread singly.'],
['Support items (item x amount, size)', 'Nên có', 'Apricot x220 (1); Apple_Whole_3 x120 (2)', 'Mỗi pack dạng ID x số lượng, cách nhau bằng ; hoặc xuống dòng. Số trong ngoặc bỏ qua, size lấy từ catalog.'],
['Large bombs / Medium bombs / Small bombs', 'Tuỳ chọn', '1 / 1 / 2', 'Ba cột riêng, mỗi cột một số.'],
['Bomb placement (%)', 'Tuỳ chọn', 'S 33 / M 50 / L 70', 'Mốc tiến độ đặt từng loại bomb. Thiếu thì dùng 33 / 50 / 70.'],
['Hazards', 'Tuỳ chọn', 'Size down', 'Chỉ đặt marker ghi chú.'],
['Pack, Phase, Threat, Notes…', 'Tuỳ chọn', 'P11', 'Được lưu lại, không ảnh hưởng gen.']];

/** Gắn sự kiện DOM — main.js gọi sau khi mọi module đã nạp. */
export function init() {
  $('#fmtBtn').onclick = () => {
    showModal(`<h3>Cấu trúc file brief</h3>
  <p>Dùng đúng tab <b>V1 Plan (L1-300)</b> của sheet <code>Difficulty_Generator_2_Level_Map_L1000_v5</code>: một dòng header, mỗi dòng bên dưới là một level. Có thể dán trực tiếp từ Google Sheet, mở file <b>.xlsx</b> (tool ưu tiên sheet có tên chứa “V1 Plan”), hoặc <b>.csv</b>.</p>
  <ul class="sm" style="padding-left:18px;margin:6px 0 12px"><li>Tên cột không phân biệt hoa thường; tool nhận cột theo từ khoá nên các cột thừa không sao.</li><li>Header có thể nằm ở một trong 15 dòng đầu (dòng tiêu đề phía trên được bỏ qua).</li><li>Nhiều dòng level thì tool cho chọn level sau khi đọc.</li></ul>
  <div style="overflow:auto"><table class="t stack"><thead><tr><th>Cột</th><th>Bắt buộc</th><th>Ví dụ</th><th>Ghi chú</th></tr></thead><tbody>${FMT.map(r => `<tr>${r.map((c, i) => `<td${i === 0 ? ' style="font-weight:600"' : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <div class="row" style="margin-top:14px;gap:8px"><span class="gl sm" style="font-weight:600;color:var(--mu);display:inline-flex;gap:4px;align-items:center">${ICDL}Tải file mẫu</span><button id="tplX" class="pri" style="display:inline-flex;gap:5px;align-items:center">${ICDL}Mẫu .xlsx</button><button id="tplC" style="display:inline-flex;gap:5px;align-items:center">${ICDL}Mẫu .csv</button><button id="mNo">Đóng</button></div>`);
    $('#tplC').onclick = async () => { const csv = SAMPLE.split('\n').map(l => l.split('\t').map(c => /[",;\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c).join(',')).join('\n'); if (!(await save('brief_mau_V1Plan.csv', '\ufeff' + csv, 'text/csv'))) toast('Trình xem này không cho tải file. Dùng nút Mẫu để nạp brief mẫu.') };
    $('#tplX').onclick = async () => {
      try {
        const X = await xlsxLib(); const ws = X.utils.aoa_to_sheet(SAMPLE.split('\n').map(l => l.split('\t').map(c => /^\d+$/.test(c) ? +c : c))); const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, 'V1 Plan (L1-300)');
        const buf = X.write(wb, { type: 'array', bookType: 'xlsx' }); if (!(await save('brief_mau_V1Plan.xlsx', new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), ''))) toast('Trình xem này không cho tải file.')
      } catch (e) { toast('Không tạo được file .xlsx') }
    }
  };
  $('#helpBtn').onclick = () => showModal(`<h3>Cách dùng tab ① Layout</h3>
  <p class="sm mu">Bộ gen bản 4 dựng map kiểu khảm: outline kín, 3–5 landmark lặp lại theo template, unit combo nhiều lớp trộn goal + support, mỗi goal chia nhiều cụm rải 9 vùng, khe lỗ được khâu bằng hàng rào / mũi khâu. Luật đầy đủ trong PatternGuideline.md bản 3.</p>
  <table class="t"><tbody>
  <tr><td>1</td><td>Trong sheet V1 Plan, chọn dòng header + dòng level → Copy → <b>Dán brief</b> (hoặc Upload CSV). Nhiều dòng thì chọn level.</td></tr>
  <tr><td>2</td><td>Sửa ô đỏ trong form: ID không có trong catalog. Badge vàng: size sheet khác catalog.</td></tr>
  <tr><td>3</td><td>Chọn Spawn, Template (Auto tránh trùng level trước), Đối xứng, hình Vòng mở màn → <b>Gen</b> (phím G).</td></tr>
  <tr><td>4</td><td>Xem bảng <b>Rải goal</b> (bấm một goal để tô % theo vùng lên map), biểu đồ growth và <b>Object theo size</b>. Goal dồn một vùng thì kéo unit sang vùng khác hoặc Reroll unit.</td></tr>
  <tr><td>5</td><td>Thêm bomb bằng nút <b>L / M / S</b> rồi bấm lên map (số bomb trong brief tự cập nhật). Chọn bomb + Delete để xoá.</td></tr>
  <tr><td>6</td><td>Khoá cụm ưng ý (L), Reroll phần còn lại. Xong → <b>Unity JSON</b> (import vào Level asset) + <b>Layout (tool)</b> để mở lại sau.</td></tr>
  </tbody></table>
  <h3 style="margin-top:14px">Phím tắt</h3>
  <table class="t"><tbody>
  <tr><td>Chọn</td><td>Click chọn cả unit (mọi lớp); bảng bên phải có nút từng lớp để sửa riêng · Shift+click · kéo khung</td></tr><tr><td>Kéo map</td><td>Giữ Q (hoặc Space) + kéo chuột trái, hoặc chuột phải / giữa; cuộn để zoom</td></tr>
  <tr><td>Di chuyển</td><td>Kéo cụm (snap 0.5 m, giữ Alt tắt snap). Giữ W + kéo ở bất kỳ đâu để dời vùng đang chọn (bấm vào cụm chưa chọn thì chọn luôn). Kéo chấm đen = spawn, vòng mở màn đi theo</td></tr>
  <tr><td>Xoay</td><td>Nhấn nhả Q / E (45° với template lưới, 15° với template tròn). Q chỉ xoay khi nhả mà không kéo</td></tr><tr><td>Giãn</td><td>[ / ] đổi k_pitch 1.0–1.6</td></tr>
  <tr><td>Đổi</td><td>P pattern · R vai trò · V toán tử</td></tr><tr><td>Copy / dán</td><td>Chọn cụm → Ctrl/Cmd+C → di chuột tới chỗ cần → Ctrl/Cmd+V</td></tr><tr><td>Sửa object</td><td>Bấm đúp một object: kéo để dời, Delete để xoá, bảng bên phải để đổi vai trò / đổi object. Esc để thoát</td></tr><tr><td>Thêm</td><td>Thêm vào map → Thư viện…: bấm mục rồi bấm lên map, hoặc kéo thả</td></tr><tr><td>Khác</td><td>L khoá · Ctrl/Cmd+D nhân bản · Delete xoá · Ctrl/Cmd+Z / Shift+Z undo/redo</td></tr>
  <tr><td>Lớp</td><td>Z zone tiến độ · D khu (Mở màn → Finale) · U ground · T mốc · K ký hiệu · nút Vùng, Rải goal</td></tr></tbody></table>
  <p class="mu sm" style="margin-top:12px">Số còn tạm (⚠): bảng stage hố, hằng GroundGenerator, scale bomb L 2.0 / M 1.5 / S 1.0. Sửa trong mục gập ở cột trái. Tự review bằng ảnh (§10) chưa chạy trong tool: <code>meta.review</code> để trống.</p>
  <div class="row"><button id="mNo">Đóng</button></div>`);
}
