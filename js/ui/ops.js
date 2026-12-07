// ui/ops.js — Bật / tắt toán tử đa dạng (V) cho cụm. Riêng Xen tier hỏi xác nhận khi brief không có object nhỏ hơn.
import { reeval } from '../app/generate.js';
import { pushUndo } from '../app/history.js';
import { $, esc } from '../core/dom.js';
import { S } from '../core/state.js';
import { showModal } from './modal.js';
import { objPicker } from './picker.js';
import { toast } from './toast.js';

const add = (c, o) => { c.ops = [...new Set([...(c.ops || []), o])]; };
const del = (c, o) => { c.ops = (c.ops || []).filter(x => x !== o); if (o === 'inter') delete c.interId; };

/** Bật (on=true) / tắt toán tử o cho danh sách cụm cs. Gọi reeval sau khi xong. */
export function setOp(cs, o, on) {
  cs = cs.filter(c => !c.locked);
  if (!cs.length) return;
  if (!on || o !== 'inter') { pushUndo(); cs.forEach(c => on ? add(c, o) : del(c, o)); reeval(true); return; }
  pickInter(cs);
}
/** Xen kẽ: chọn object xen — trong All objects / Goal (cùng size xếp trước) hoặc từ catalog. Cùng size hay khác size đều được. */
export function pickInter(cs) {
  const B = S.brief; const t0 = cs[0].tier | 0; const cur = new Set(cs.map(c => c.interId).filter(Boolean));
  const rows = [...B.goals.map((g, i) => ({ id: g.id, lab: 'G' + (i + 1), t: g.size })), ...B.sup.filter(x => !x.goal).map((x) => ({ id: x.id, lab: 'S' + (B.sup.indexOf(x) + 1), t: x.size }))]
    .filter(r => r.id && S.byId.has(r.id)).sort((a, b) => Math.abs(a.t - t0) - Math.abs(b.t - t0));
  const apply = id => { $('#modal').hidden = true; pushUndo(); cs.forEach(c => { c.interId = id; add(c, 'inter'); c.ver = (c.ver || 0) + 1; c._k = null; }); reeval(true); toast(`Xen kẽ ${esc(id)} cho ${cs.length} lớp`); };
  showModal(`<h3>Xen kẽ — chọn object xen</h3>
    <p class="mu sm">Một nửa số object của lớp (xen từng cái dọc mỗi đường và xen giữa các đường kề nhau) sẽ dùng object này. Cùng size hay khác size đều được.</p>
    <div class="row" style="flex-wrap:wrap;gap:6px">${rows.map(r => `<button data-iid="${esc(r.id)}" class="${cur.has(r.id) ? 'pri' : ''}" data-tip="${esc(r.id)} · size ${r.t}">${r.lab} · ${esc(r.id)} <span class="mu">(${r.t})</span></button>`).join('') || '<span class="mu sm">All objects đang trống.</span>'}</div>
    <div class="row" style="margin-top:10px"><button id="mCat">Chọn từ catalog…</button><button id="mNo">Huỷ</button></div>`);
  document.querySelectorAll('[data-iid]').forEach(b => b.onclick = () => apply(b.dataset.iid));
  $('#mCat').onclick = () => { $('#modal').hidden = true; objPicker({ title: 'Object xen kẽ', onPick: apply }); };
  $('#mNo').onclick = () => { $('#modal').hidden = true; };
}
