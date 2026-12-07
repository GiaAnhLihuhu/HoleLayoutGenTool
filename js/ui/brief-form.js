// ui/brief-form.js — Form brief bên trái: hiển thị, sửa goal / support, báo ID sai và lệch size.
import { reeval } from '../app/generate.js';
import { GCOL, PN, TAGS } from '../core/constants.js';
import { $, esc } from '../core/dom.js';
import { S } from '../core/state.js';
import { store } from '../core/store.js';
import { num } from '../data/brief-parse.js';
import { normBrief, setThemeFP } from '../data/catalog.js';
import { fillThumbs, openPicker } from './picker.js';

export function setBrief(b) { normBrief(b); S.brief = b; setThemeFP(b.theme); store.set('brief', b); renderBrief() }
export function renderBrief() {
  const b = S.brief; const el = $('#briefForm');
  if (!b) { el.innerHTML = '<p class="note">Chưa có brief.</p>'; return }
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
    <label data-tip="Size hố tối đa trong level. Hố dừng ở stage = Max hole − 1. Từ 6 trở lên, vòng mở màn được dùng đồ size 3.">Max hole<input data-b="maxHole" type="number" value="${b.maxHole}"></label>
    <label data-tip="Pack trong sheet, chỉ để ghi chú vào file.">Pack<input data-b="pack" value="${esc(b.pack)}"></label>
  </div>
  <h2>Goal</h2>
  <table class="t bt"><thead><tr><th style="width:16px"></th><th data-tip="Object làm goal. Bấm để chọn từ Object Catalog (có ảnh).">Item</th><th style="width:46px" data-tip="Số lượng goal này phải có trên map.">SL</th><th style="width:36px" data-tip="Size (tier) của object, lấy cố định từ catalog.">Size</th><th style="width:78px" data-tip="Pattern của cụm goal, theo cột Map patterns. Auto: tool chọn theo motif của khu.">Pattern</th><th style="width:28px"></th></tr></thead><tbody>
  ${b.goals.map((g, i) => `<tr data-g="${i}"><td><span class="chip" style="background:${GCOL['G' + (i + 1)]}" data-tip="Màu của G${i + 1} trên map"></span></td><td>${itemCell(g, 'g' + i)}</td><td><input data-k="n" type="number" value="${g.n}"></td><td>${sizeCell(g)}</td><td><select data-k="pat">${patOpts(g.pat)}</select></td><td><button data-del="g${i}" aria-label="Xoá goal" data-tip="Xoá goal này" style="min-height:26px;padding:0 6px">×</button></td></tr>`).join('')}
  </tbody></table>
  ${b.goals.length < 4 ? '<button id="addGoal" class="sm" style="margin-top:4px;min-height:28px">+ Goal</button>' : ''}
  <h2>Support</h2>
  <table class="t bt"><thead><tr><th style="width:22px"></th><th data-tip="Object support (thức ăn giúp hố lớn lên). Bấm để chọn từ Object Catalog.">Item</th><th style="width:56px" data-tip="Số lượng object của pack này.">SL</th><th style="width:36px" data-tip="Size (tier) của object, lấy cố định từ catalog.">Size</th><th style="width:28px"></th></tr></thead><tbody>
  ${b.sup.map((s, i) => `<tr data-s="${i}"><td class="mu" data-tip="Pack support thứ ${i + 1}">S${i + 1}</td><td>${itemCell(s, 's' + i)}</td><td><input data-k="n" type="number" value="${s.n}"></td><td>${sizeCell(s)}</td><td><button data-del="s${i}" aria-label="Xoá support" data-tip="Xoá pack này" style="min-height:26px;padding:0 6px">×</button></td></tr>`).join('')}
  </tbody></table>
  <button id="addSup" class="sm" style="margin-top:4px;min-height:28px">+ Support</button>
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
  fillThumbs(el);
  el.querySelectorAll('[data-b]').forEach(i => i.onchange = () => { const k = i.dataset.b; b[k] = i.type === 'number' ? num(i.value) : k === 'level' && /^\d+$/.test(i.value.trim()) ? +i.value.trim() : i.value.trim(); if (k === 'theme') { setThemeFP(b.theme); } store.set('brief', b); if (k === 'theme') renderBrief(); reeval() });
  el.querySelectorAll('[data-bb]').forEach(i => i.onchange = () => { b.bomb[i.dataset.bb] = num(i.value); store.set('brief', b); reeval() });
  el.querySelectorAll('[data-bp]').forEach(i => i.onchange = () => { b.place[i.dataset.bp] = num(i.value); store.set('brief', b); reeval() });
  el.querySelectorAll('tr[data-g],tr[data-s]').forEach(tr => {
    const arr = tr.dataset.g != null ? b.goals : b.sup; const o = arr[+(tr.dataset.g ?? tr.dataset.s)];
    tr.querySelectorAll('[data-k]').forEach(i => i.onchange = () => { const k = i.dataset.k; o[k] = k === 'n' ? num(i.value) : i.value; store.set('brief', b); renderBrief(); reeval() });
  });
  el.querySelectorAll('[data-del]').forEach(x => x.onclick = () => { const v = x.dataset.del; (v[0] === 'g' ? b.goals : b.sup).splice(+v.slice(1), 1); renderBrief(); reeval() });
  el.querySelectorAll('[data-pick]').forEach(x => x.onclick = () => openPicker(x));
  const ag = $('#addGoal'); if (ag) ag.onclick = () => { b.goals.push({ id: '', n: 10, size: 2, sheet: 0, pat: '' }); renderBrief(); openPicker(el.querySelector(`[data-pick="g${b.goals.length - 1}"]`)) };
  $('#addSup').onclick = () => { b.sup.push({ id: '', n: 20, size: 1, sheet: 0 }); renderBrief(); openPicker(el.querySelector(`[data-pick="s${b.sup.length - 1}"]`)) };
}
