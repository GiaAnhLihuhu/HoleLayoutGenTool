// ui/right-panel.js — Panel phải: growth, bảng rải goal, inspector, thanh trạng thái.
// Điểm bố cục và checks vẫn được tính (eval/evaluate.js) để chọn ứng viên khi Gen, nhưng không hiển thị.
import { GCOL, TPL } from '../core/constants.js';
import { $, esc } from '../core/dom.js';
import { overlapCount } from '../sim/overlap.js';
import { fixOverlaps } from './overlap-fix.js';
import { S } from '../core/state.js';
import { draw, renderLegend } from './draw.js';
import { drawGrowth } from './growth-chart.js';
import { renderInsp } from './inspector.js';
import { renderCountBadge } from './count-badge.js';
import { syncDrawnToBrief } from './brief-sync.js';
import { evaluate } from '../eval/evaluate.js';

export function renderRight() {
  if (S.L && syncDrawnToBrief()) { import('./brief-form.js').then(m => m.renderBrief()); S.ev = evaluate(); }
  const ev = S.ev; renderLegend();
  document.querySelectorAll('#tb [data-l]').forEach(b => b.classList.toggle('on', !!S.lay[b.dataset.l]));
  if (!ev) { $('#sInfo').textContent = '—'; return }
  $('#dispT').innerHTML = (ev.disp || []).length ? `<table class="t"><thead><tr><th>Goal</th><th data-tip="Số vùng có goal này / số vùng tối thiểu cần có">Vùng</th><th data-tip="Phần trăm goal nằm ở vùng giữ nhiều nhất. Nên ≤ 35%.">Dồn</th><th data-tip="Số unit chứa goal này">Cụm</th></tr></thead><tbody>${ev.disp.map(d => `<tr data-g="${d.r}" style="cursor:pointer;${S.gFocus === d.r && S.lay.G ? 'background:var(--acb)' : ''}"><td><span class="chip" style="background:${GCOL[d.r]}"></span> ${d.r}</td><td style="color:${d.present >= d.need ? 'inherit' : 'var(--yel)'}">${d.present}/9 <span class="mu">(≥${d.need})</span></td><td style="color:${d.share > .5 ? 'var(--red)' : d.share > .4 ? 'var(--yel)' : 'inherit'}">${Math.round(d.share * 100)}%</td><td>${d.k}</td></tr>`).join('')}</tbody></table>` : '—';
  document.querySelectorAll('#dispT tr[data-g]').forEach(tr => tr.onclick = () => { const r = tr.dataset.g; if (S.gFocus === r && S.lay.G) { S.lay.G = 0 } else { S.gFocus = r; S.lay.G = 1 } renderRight(); draw() });
  const ov = overlapCount(S.L);
  $('#sInfo').innerHTML = `${ev.total.toLocaleString('vi-VN')} slot · ${ev.units.length} unit (${ev.lms} landmark) · template ${esc(TPL[S.L.tpl] || S.L.tpl)} · seed ${S.L.seed}` +
    (ov ? ` · <a href="#" id="ovFix" style="color:var(--red);font-weight:600" data-tip="Object đè nhau khi import Unity (theo kích thước collider thật). Bấm để gỡ đè.">${ov} cặp đè · Gỡ đè</a>` : ' · không đè');
  const of = $('#ovFix'); if (of) of.onclick = e => { e.preventDefault(); fixOverlaps(); };
  drawGrowth(); renderInsp(); renderCountBadge(); import('./brief-form.js').then(m => m.updateMapCol());
}
