// ui/brief-form.js — Form brief bên trái: hiển thị, sửa goal / support, báo ID sai và lệch size.
import { reeval } from '../app/generate.js';
import { pushUndo } from '../app/history.js';
import { GCOL, INC, PN, TAGS } from '../core/constants.js';
import { $, esc } from '../core/dom.js';
import { S, cost, maxStageTbl } from '../core/state.js';
import { clamp } from '../core/math.js';
import { store } from '../core/store.js';
import { num } from '../data/brief-parse.js';
import { normBrief, setThemeFP } from '../data/catalog.js';
import { realCounts } from './count-badge.js';
import { MAXG, fillThumbs, goalPicker, openPicker, setGoal } from './picker.js';

export function setBrief(b) { normBrief(b); S.brief = b; setThemeFP(b.theme); store.set('brief', b); renderBrief() }
export function renderBrief() {
  const b = S.brief; const el = $('#briefForm');
  if (!b) { el.innerHTML = '<p class="note">Chưa có brief.</p>'; return }
  syncGoalRows(b); calcHole(b);
  const itemCell = (o, key) => {
    const c = S.byId.get(o.id);
    return `<button class="item ${c || !o.id ? '' : 'bad'}" data-pick="${key}" data-tip="${c ? esc(c.id + ' · ' + c.theme + ' · size ' + c.pts + '. Bấm để đổi object.') : o.id ? 'ID ' + esc(o.id) + ' không có trong Object Catalog. Bấm để chọn object khác.' : 'Bấm để chọn object.'}"><span class="th" data-img="${c && c.ic >= 0 ? c.ic + ':' + c.ip : ''}"></span><span class="nm">${esc(o.id || 'Chọn item…')}</span></button>`
  };
  const sizeCell = o => {
    const c = S.byId.get(o.id); const w = c && o.sheet && o.sheet !== c.pts;
    return `<span class="tierb" data-tip="Size lấy cố định từ Object Catalog, không sửa được. Muốn size khác thì đổi object.${w ? ' Sheet ghi size ' + o.sheet + ', khác catalog.' : ''}">${c ? c.pts : '?'}${w ? '<i>!</i>' : ''}</span>`
  };
  const patOpts = v => ['', ...Object.keys(PN).filter(k => ['ring', 'dring', 'checker', 'rows', 'diag', 'tri', 'arc', 'grid', 'frame', 'spiral', 'clusters', 'spread'].includes(k))].map(k => `<option value="${k}" ${k === v ? 'selected' : ''}>${k ? PN[k] : 'Auto'}</option>`).join('');
  el.innerHTML = `<p class="note" style="margin:8px 0">${S.isSample ? 'Brief mẫu (số liệu bịa để thử tool, ID có thật trong catalog).' : 'Brief từ sheet. Viền đỏ: ID không có trong catalog. Dấu ! vàng: size trong sheet khác catalog.'}</p>
  <div class="g3">
    <label data-tip="Số level. Dùng đặt tên file L{level}_layout.json và để Auto tránh lặp template của level trước.">Level<input data-b="level" value="${esc(String(b.level ?? ''))}"></label>
    <label data-tip="Độ khó. Quyết định mật độ map (Relief 0.30 → Super Hard 0.45), kiểu bomb được phép và target size ratio.">Tag<select data-b="tag">${TAGS.map(t => `<option ${t === b.tag ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label data-tip="Time limit (giây). Ghi vào trường timer khi xuất.">Timer (s)<input data-b="timer" type="number" value="${b.timer}"></label>
    <label data-tip="Theme của level. Bộ chọn item ưu tiên object theme này; footprint chuẩn theo tier cũng tính theo theme.">Theme<select data-b="theme">${S.themes.map(t => `<option ${t === b.theme ? 'selected' : ''}>${esc(t)}</option>`).join('')}${S.themes.includes(b.theme) ? '' : `<option selected>${esc(b.theme)}</option>`}</select></label>
    <label data-tip="Tự tính: ăn hết mọi object trong All objects (goal + support, theo bảng stage) thì hố lên được size này. Không nhập tay.${b._left ? ' Còn ' + b._left + ' object to hơn hố, không ăn được.' : ''}">Max hole size<output class="calc">${b.maxHole}${b._left ? ' <i>!</i>' : ''}</output></label>
    <label data-tip="Tự tính: size lớn nhất trong các goal đã chọn. Hố phải đạt size này mới ăn được goal đó.">Max goal size<output class="calc ${b.reqHole > b.maxHole ? 'bad' : ''}">${b.reqHole || '—'}</output></label>
    <label data-tip="Pack trong sheet, chỉ để ghi chú vào file.">Pack<input data-b="pack" value="${esc(b.pack)}"></label>
  </div>
  <p class="note" style="margin:10px 0 4px">Bước 1: thêm mọi object của level vào All objects. Bước 2: bấm ★ để chọn object nào làm goal.</p>
  <h2>All objects</h2>
  <table class="t bt"><thead><tr><th style="width:22px"></th><th data-tip="Mọi object có trên map: goal (tô màu, tag Gk) và support. Bấm để chọn từ Object Catalog.">Item</th><th style="width:56px" data-tip="Số lượng theo brief (mục tiêu).">SL</th><th style="width:40px" data-tip="Số object này đang có trên map (đếm như file Unity, gồm cả filler dùng object này). Đỏ: nhiều hơn SL · vàng: ít hơn.">Map</th><th style="width:36px" data-tip="Size (tier) của object, lấy cố định từ catalog.">Size</th><th style="width:28px"></th><th style="width:28px"></th></tr></thead><tbody>
  ${b.sup.map((s, i) => { const gk = s.id ? b.goals.findIndex(g => g.id === s.id) : -1; return `<tr data-s="${i}"${gk >= 0 ? ` class="asgoal" style="--gc:${GCOL['G' + (gk + 1)]}"` : ''}><td class="mu" data-tip="${gk >= 0 ? `Object này đang được chọn làm goal G${gk + 1}. Xoá ở đây hoặc ở Goal là xoá cả hai.` : `Pack support thứ ${i + 1}`}">S${i + 1}${gk >= 0 ? `<b class="gtag">G${gk + 1}</b>` : ''}</td><td>${itemCell(s, 's' + i)}</td><td><input data-k="n" type="number" value="${s.n}"></td><td class="mapn" data-mid="${esc(s.id || '')}"></td><td>${sizeCell(s)}</td><td>${gk >= 0 ? '' : `<button data-mkgoal="${i}" aria-label="Làm goal" data-tip="${b.goals.length >= MAXG ? 'Đã đủ ' + MAXG + ' goal' : 'Chọn object này làm goal'}" ${b.goals.length >= MAXG || !s.id ? 'disabled' : ''} style="min-height:26px;padding:0 5px">★</button>`}</td><td><button data-del="s${i}" aria-label="Xoá object" data-tip="Xoá hẳn object (cả goal nếu có); trên map các object này thành filler" style="min-height:26px;padding:0 6px">×</button></td></tr>`; }).join('')}
  </tbody></table>
  <button id="addSup" class="sm" style="margin-top:4px;min-height:28px" data-tip="Thêm object từ Object Catalog">+ Object</button>
  <h2>Goal <span class="mu sm" style="font-weight:400">· chọn từ All objects</span></h2>
  <table class="t bt"><thead><tr><th style="width:16px"></th><th data-tip="Object làm goal. Chỉ chọn được trong All objects ở trên.">Item</th><th style="width:46px" data-tip="Số lượng goal này phải có trên map.">SL</th><th style="width:36px" data-tip="Size (tier) của object, lấy cố định từ catalog.">Size</th><th style="width:78px" data-tip="Pattern của cụm goal, theo cột Map patterns. Auto: tool chọn theo motif của khu.">Pattern</th><th style="width:28px"></th></tr></thead><tbody>
  ${b.goals.length ? '' : '<tr><td colspan="6" class="mu sm" style="padding:6px">Chưa có goal. Bấm ★ ở một object bên trên, hoặc + Goal.</td></tr>'}${b.goals.map((g, i) => `<tr data-g="${i}"><td><span class="chip" style="background:${GCOL['G' + (i + 1)]}" data-tip="Màu của G${i + 1} trên map"></span></td><td>${itemCell(g, 'g' + i)}</td><td><input data-k="n" type="number" value="${g.n}"></td><td>${sizeCell(g)}</td><td><select data-k="pat">${patOpts(g.pat)}</select></td><td><button data-del="g${i}" aria-label="Bỏ goal" data-tip="Bỏ vai trò goal: object vẫn ở All objects (trên map chuyển thành support)" style="min-height:26px;padding:0 6px">×</button></td></tr>`).join('')}
  </tbody></table>
  ${b.goals.length < MAXG ? '<button id="addGoal" data-tip="Chọn một object trong All objects làm goal" class="sm" style="margin-top:4px;min-height:28px">+ Goal</button>' : ''}
  <h2>Bomb</h2>
  <div class="g3">
    <label data-tip="Số bomb cỡ lớn. Bomb L chỉ nguy hiểm khi hố đã to (khoảng 65–75% route).">L (số)<input data-bb="L" type="number" value="${b.bomb.L}"></label>
    <label data-tip="Số bomb cỡ vừa (nguy hiểm quanh 50% route).">M<input data-bb="M" type="number" value="${b.bomb.M}"></label>
    <label data-tip="Số bomb cỡ nhỏ (nguy hiểm từ khoảng 30% route).">S<input data-bb="S" type="number" value="${b.bomb.S}"></label>
    <label data-tip="Bomb L được đặt vào khu chứa mốc tiến độ này (% của route).">Zone L %<input data-bp="L" type="number" value="${b.place.L}"></label>
    <label data-tip="Mốc tiến độ (%) để đặt bomb M.">Zone M %<input data-bp="M" type="number" value="${b.place.M}"></label>
    <label data-tip="Mốc tiến độ (%) để đặt bomb S.">Zone S %<input data-bp="S" type="number" value="${b.place.S}"></label>
  </div>
  <label style="margin-top:6px" data-tip="Chỉ đặt một marker tím để ghi chú vị trí. Không sinh vật cản thật; debuff chạy runtime trong Unity.">Hazards (marker)<input data-b="haz" value="${esc(b.haz)}"></label>
  <label style="margin-top:6px" data-tip="Ghi chú, được lưu vào file layout.">Notes<input data-b="notes" value="${esc(b.notes)}"></label>`;
  fillThumbs(el); updateMapCol();
  el.querySelectorAll('[data-b]').forEach(i => i.onchange = () => { const k = i.dataset.b; b[k] = i.type === 'number' ? num(i.value) : k === 'level' && /^\d+$/.test(i.value.trim()) ? +i.value.trim() : i.value.trim(); if (k === 'theme') { setThemeFP(b.theme); } store.set('brief', b); if (k === 'theme') renderBrief(); reeval() });
  el.querySelectorAll('[data-bb]').forEach(i => i.onchange = () => { b.bomb[i.dataset.bb] = num(i.value); store.set('brief', b); reeval() });
  el.querySelectorAll('[data-bp]').forEach(i => i.onchange = () => { b.place[i.dataset.bp] = num(i.value); store.set('brief', b); reeval() });
  el.querySelectorAll('tr[data-g],tr[data-s]').forEach(tr => {
    const arr = tr.dataset.g != null ? b.goals : b.sup; const o = arr[+(tr.dataset.g ?? tr.dataset.s)];
    tr.querySelectorAll('[data-k]').forEach(i => i.onchange = () => { const k = i.dataset.k; if (S.L) pushUndo(); o[k] = k === 'n' ? num(i.value) : i.value;
      if (k === 'n' && o.id) b.goals.concat(b.sup).forEach(x => { if (x.id === o.id) x.n = o.n; }); store.set('brief', b); renderBrief(); reeval() });
  });
  el.querySelectorAll('[data-del]').forEach(x => x.onclick = () => {
    // × ở Goal: chỉ bỏ vai trò goal — object trở về All objects (map đổi G → S của dòng đó, giữ nguyên object).
    // × ở All objects: xoá hẳn object (cả goal nếu có); trên map các object đó thành filler.
    if (S.L) pushUndo(); const v = x.dataset.del; const id = (v[0] === 'g' ? b.goals : b.sup)[+v.slice(1)]?.id;
    if (v[0] === 'g') {
      const gk = +v.slice(1); const row = b.sup.findIndex(o => o.id === id); const map = {}; let gi = 0;
      b.goals.forEach((g, i) => { const r = 'G' + (i + 1); map[r] = i === gk ? (row >= 0 ? 'S' + (row + 1) : 'F') : 'G' + (++gi); });
      if (row >= 0) delete b.sup[row].goal; b.goals.splice(gk, 1); remapRoles(map); renderBrief(); reeval(); return;
    }
    const gone = new Set([v[0] === 'g' ? 'G' + (+v.slice(1) + 1) : 'S' + (+v.slice(1) + 1)]);
    if (id) { b.goals.forEach((g, i) => g.id === id && gone.add('G' + (i + 1))); b.sup.forEach((o, i) => o.id === id && gone.add('S' + (i + 1))); }
    const map = {}; let gi = 0, si = 0;
    b.goals.forEach((g, i) => { const r = 'G' + (i + 1); map[r] = gone.has(r) ? 'F' : 'G' + (++gi); });
    b.sup.forEach((o, i) => { const r = 'S' + (i + 1); map[r] = gone.has(r) ? 'F' : 'S' + (++si); });
    b.goals = b.goals.filter((g, i) => !gone.has('G' + (i + 1))); b.sup = b.sup.filter((o, i) => !gone.has('S' + (i + 1)));
    remapRoles(map); renderBrief(); reeval();
  });
  el.querySelectorAll('[data-pick]').forEach(x => x.onclick = () => openPicker(x));
  const ag = $('#addGoal'); if (ag) ag.onclick = () => goalPicker(ag, -1);
  el.querySelectorAll('[data-mkgoal]').forEach(x => x.onclick = () => setGoal(-1, b.sup[+x.dataset.mkgoal].id));
  $('#addSup').onclick = () => { b.sup.push({ id: '', n: 20, size: 1, sheet: 0 }); renderBrief(); openPicker(el.querySelector(`[data-pick="s${b.sup.length - 1}"]`)) };
}

/** Goal ↔ All objects: goal luôn là một object trong All objects (cờ goal, số lượng = goal).
 *  Dòng có cờ goal Gen không rải thêm (đã tính ở goal). */
export function syncGoalRows(b) {
  const gid = new Map(); b.goals.forEach(g => g.id && !gid.has(g.id) && gid.set(g.id, g));
  b.sup.forEach(o => { const g = o.id && gid.get(o.id); if (g) { o.goal = true; o.n = g.n; } else delete o.goal; });
  // Brief cũ (goal không có trong All objects): thêm dòng tương ứng.
  const have = new Set(b.sup.map(o => o.id));
  gid.forEach((g, id) => { if (!have.has(id)) b.sup.push({ id, n: g.n, size: g.size, sheet: g.sheet, goal: true }); });
  store.set('brief', b);
}

/** Max hole size: cho hố ăn hết object trong All objects (object nào vừa size hố thì ăn, lớn lên rồi ăn tiếp),
 *  điểm theo INC, lên stage theo bảng stage. Hố size = stage + 1. Max goal size = size lớn nhất trong goal. */
export function calcHole(b) {
  // Có map: tính trên object thật của map (gồm filler). Chưa có map: tính theo SL trong All objects.
  let items; if (S.L) { const m = {}; realCounts().sizes.forEach(t => { m[t] = (m[t] || 0) + 1 }); items = Object.entries(m).map(([t, n]) => [+t, n]); }
  else items = b.sup.filter(o => o.id && o.n > 0).map(o => [o.size || 1, o.n]);
  items.sort((x, y) => x[0] - y[0]);
  let s = 0, col = 0, i = 0; const top = maxStageTbl();
  while (i < items.length && items[i][0] <= s + 1) {
    col += INC[clamp(items[i][0], 1, 11)] * items[i][1]; i++;
    while (s < top && col >= cost(s + 1)) { col -= cost(s + 1); s++; }
  }
  b._left = items.slice(i).reduce((a, x) => a + x[1], 0);
  b.maxHole = s + 1; b.reqHole = b.goals.reduce((a, g) => Math.max(a, g.id ? g.size || 0 : 0), 0);
}

/** Cột Map ở All objects + ô Max hole / Max goal: cập nhật mỗi lần map đổi (renderRight gọi). */
export function updateMapCol() {
  const b = S.brief, el = $('#briefForm'); if (!b || !el) return; const { n, f } = realCounts();
  el.querySelectorAll('td.mapn').forEach(td => { const id = td.dataset.mid; const o = b.sup.find(x => x.id === id); if (!S.L || !id || !o) { td.textContent = '—'; td.className = 'mapn'; return }
    const m = n[id] || 0; td.textContent = m; td.className = 'mapn ' + (m > o.n ? 'over' : m < o.n ? 'under' : '');
    td.dataset.tip = `Trên map: ${m}${f[id] ? ` (trong đó ${f[id]} là filler dùng object này)` : ''} · SL brief: ${o.n}`; });
  calcHole(b); const out = el.querySelectorAll('output.calc');
  if (out[0]) out[0].innerHTML = b.maxHole + (b._left ? ' <i>!</i>' : ''); if (out[1]) { out[1].textContent = b.reqHole || '—'; out[1].classList.toggle('bad', b.reqHole > b.maxHole) }
}

/** Đổi tên vai trò trên map sau khi xoá goal / support (G3 → G2, vai trò bị xoá → filler F). */
export function remapRoles(map) {
  const L = S.L; if (!L) return; const m = r => (r && map[r]) || r;
  for (const c of L.clumps) {
    c.role = m(c.role); if (c.alt) c.alt.role = m(c.alt.role);
    if (c.sr) c.sr = c.sr.map(m);
    if (c.rings) c.rings.forEach(g => { g.role = m(g.role); });
    if (c.draw?.items) c.draw.items = c.draw.items.filter(it => m(it.key) !== 'F' || it.key === 'F').map(it => ({ ...it, key: m(it.key) }));
    c.ver = (c.ver || 0) + 1; c._k = null;   // ver đổi để slotsOf không dùng cache vai trò cũ
  }
  if (S.draw?.items) S.draw.items = S.draw.items.filter(it => m(it.key) !== 'F').map(it => ({ ...it, key: m(it.key) }));
}
