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
  const skip = [], need = [];
  for (const c of cs) {
    if (/^G/.test(c.role || '')) { skip.push(`#${c.id}: cụm goal`); continue; }
    if ((c.tier | 0) <= 1) { skip.push(`#${c.id}: đã là size 1`); continue; }
    const tt = c.tier - 1;
    if ((S.brief?.sup || []).some(o2 => o2.size === tt && o2.id && !o2.goal)) continue;
    need.push(c);
  }
  const ok = cs.filter(c => !skip.some(x => x.startsWith(`#${c.id}:`)));
  const apply = list => { if (!list.length) return; pushUndo(); list.forEach(c => add(c, 'inter')); reeval(true); };
  if (skip.length) toast('Không bật Xen tier cho ' + skip.join(', '));
  apply(ok.filter(c => !need.includes(c)));
  if (!need.length) return;
  // Brief không có support nhỏ hơn: hỏi trước, cho chọn object từ catalog.
  const sizes = [...new Set(need.map(c => c.tier - 1))].sort((a, b) => a - b);
  showModal(`<h3>Xen tier cần object nhỏ hơn</h3>
    <p>Brief không có support size ${sizes.join(', ')} cho ${need.length} cụm đang chọn. Xen tier sẽ dùng một object khác nhỏ hơn 1 size (không thu nhỏ object hiện tại).</p>
    <p class="mu sm">Chọn object từ catalog để dùng cho slot xen, hoặc huỷ để giữ cụm như cũ.</p>
    <div class="row">${sizes.map(t => `<button class="pri" data-isz="${t}">Chọn object size ${t}…</button>`).join('')}<button id="mNo">Huỷ</button></div>`);
  document.querySelectorAll('[data-isz]').forEach(b => b.onclick = () => {
    const t = +b.dataset.isz; $('#modal').hidden = true;
    objPicker({
      title: `Object size ${t} cho slot xen`, size: t, onPick: id => {
        const list = need.filter(c => c.tier - 1 === t);
        pushUndo(); list.forEach(c => { c.interId = id; add(c, 'inter'); }); reeval(true);
        toast(`Xen tier dùng ${esc(id)} cho ${list.length} cụm`);
      }
    });
  });
}
