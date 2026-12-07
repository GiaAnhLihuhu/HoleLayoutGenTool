// ui/right-panel.js — Panel phải: điểm, các phần điểm, check, bảng rải goal.
import { GCOL, TPL } from '../core/constants.js';
import { $, esc } from '../core/dom.js';
import { S } from '../core/state.js';
import { draw, renderLegend } from './draw.js';
import { drawGrowth } from './growth-chart.js';
import { renderInsp } from './inspector.js';
import { CK_TIP, PART_TIP } from './tooltip.js';

export function renderRight(){
  const ev=S.ev;renderLegend();
  document.querySelectorAll('#tb [data-l]').forEach(b=>b.classList.toggle('on',!!S.lay[b.dataset.l]));
  if(!ev){$('#sBig').textContent='—';return}
  $('#sBig').textContent=Math.round(ev.score);$('#sBig').style.color=ev.score>=75?'var(--ok)':ev.score>=60?'var(--yel)':'var(--red)';
  $('#sNote').innerHTML=`ngưỡng S ≥ 75 · template <b>${esc(TPL[S.L.tpl]||S.L.tpl)}</b> · seed ${S.L.seed}`;
  $('#dispT').innerHTML=(ev.disp||[]).length?`<table class="t"><thead><tr><th>Goal</th><th data-tip="Số vùng có goal này / số vùng tối thiểu cần có">Vùng</th><th data-tip="Phần trăm goal nằm ở vùng giữ nhiều nhất. Nên ≤ 35%.">Dồn</th><th data-tip="Số unit chứa goal này">Cụm</th></tr></thead><tbody>${ev.disp.map(d=>`<tr data-g="${d.r}" style="cursor:pointer;${S.gFocus===d.r&&S.lay.G?'background:var(--acb)':''}"><td><span class="chip" style="background:${GCOL[d.r]}"></span> ${d.r}</td><td style="color:${d.present>=d.need?'inherit':'var(--yel)'}">${d.present}/9 <span class="mu">(≥${d.need})</span></td><td style="color:${d.share>.5?'var(--red)':d.share>.4?'var(--yel)':'inherit'}">${Math.round(d.share*100)}%</td><td>${d.k}</td></tr>`).join('')}</tbody></table>`:'—';
  document.querySelectorAll('#dispT tr[data-g]').forEach(tr=>tr.onclick=()=>{const r=tr.dataset.g;if(S.gFocus===r&&S.lay.G){S.lay.G=0}else{S.gFocus=r;S.lay.G=1}renderRight();draw()});
  $('#sBars').innerHTML=Object.keys(ev.parts).map(k=>`<span data-tip="${PART_TIP[k]||''}">${k}</span><span class="bar"><i style="width:${(ev.parts[k]*100).toFixed(0)}%"></i></span><span class="mu" style="text-align:right">${(ev.parts[k]*ev.Wt[k]).toFixed(0)}/${ev.Wt[k]}</span>`).join('');
  const red=ev.checks.filter(c=>c.lvl==='red'),yel=ev.checks.filter(c=>c.lvl!=='red');
  $('#ckList').innerHTML=ev.checks.length?ev.checks.map((c,i)=>`<div class="ck" data-i="${i}"><span class="chip" style="background:${c.lvl==='red'?'var(--red)':'var(--yel)'}"></span><div><code data-tip="${CK_TIP[c.code]||''}">${c.code}</code> <span>${esc(c.msg)}</span></div></div>`).join(''):'<p style="color:var(--ok);font-weight:600">Không có lỗi.</p>';
  document.querySelectorAll('.ck').forEach(el=>el.onclick=()=>{const c=ev.checks[+el.dataset.i];S.focus=S.focus===c.code?null:c.code;if(c.ids.length)S.sel=new Set(c.ids);renderInsp();draw();document.querySelectorAll('.ck').forEach(x=>x.style.background=ev.checks[+x.dataset.i].code===S.focus?'var(--acb)':'')});
  $('#sErr').innerHTML=`<b style="color:var(--red)">● ${red.length} đỏ</b> · <b style="color:var(--yel)">● ${yel.length} vàng</b>`;
  $('#sInfo').textContent=`${ev.total.toLocaleString('vi-VN')} slot · ${ev.units.length} unit (${ev.lms} landmark) · ${ev.types} loại pattern · ${Math.round(ev.mixR*100)}% unit trộn vai trò · mật độ ${ev.dens.toFixed(2)}`;
  $('#expLbl').textContent=red.length?'Layout JSON · còn lỗi đỏ':'Layout JSON';
  drawGrowth();renderInsp();
}
