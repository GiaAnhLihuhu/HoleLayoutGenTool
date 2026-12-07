// ui/inspector.js — Inspector cụm / object đang chọn.
import { reeval } from '../app/generate.js';
import { pushUndo } from '../app/history.js';
import { GCOL, OPENS, OPS, OPTIP, PN } from '../core/constants.js';
import { $, esc } from '../core/dom.js';
import { TAU, clamp } from '../core/math.js';
import { FP, S } from '../core/state.js';
import { num } from '../data/brief-parse.js';
import { comboName } from '../gen/combo-name.js';
import { UN, regionOf } from '../gen/layout-util.js';
import { PAT, slotsOf } from '../gen/patterns.js';
import { act, selC } from './actions.js';
import { draw, supCol } from './draw.js';
import { objC, objDelete, roleItem, uncustomize } from './edit-object.js';
import { fillThumbs, objPicker } from './picker.js';
import { setOp } from './ops.js';

export function renderInsp(){
  const el=$('#insp');const ids=[...S.sel];const L=S.L;
  const selU=new Set(selC().map(c=>c.uid!=null&&c.uid>=0?c.uid:'c'+c.id));
  $('#sSel').textContent=ids.length?`${selU.size} unit đang chọn`:'';
  if(!L||!ids.length){el.innerHTML='<span class="mu">Click một unit trên map. Shift+click để chọn nhiều, kéo khung trên nền trống.</span>';return}
  if(selU.size>1){el.innerHTML=`<p>${selU.size} unit. Q/E xoay, L khoá, Delete xoá, Ctrl/Cmd+D nhân bản.</p>`;return}
  let c=L.clumps.find(c=>c.id===S.focusId&&ids.includes(c.id))||L.clumps.find(c=>c.id===ids[0]);if(!c){el.innerHTML='';return}const ss=slotsOf(c);
  const mem=c.uid!=null&&c.uid>=0?L.clumps.filter(o=>o.uid===c.uid):[c];
  const oc=objC();let objH='';
  if(oc&&S.obj.i<oc.n){c=oc;const i=S.obj.i;const role=oc.sr[i]||oc.role;const oid=oc.sid[i]||roleItem(role,oc.st[i]);const cat=S.byId.get(oid);const rs=roleSize(role);
    const roles2=['F',...S.brief.goals.map((g,k)=>'G'+(k+1)),...S.brief.sup.map((x,k)=>'S'+(k+1))];
    objH=`<div style="border:2px solid #ff7a00;border-radius:10px;padding:8px;margin-bottom:10px"><div class="row" style="gap:8px;align-items:center"><span class="th" style="width:52px;height:52px" data-img="${cat&&cat.ic>=0?cat.ic+':'+cat.ip:''}"></span>
      <div><b>Object ${i+1}/${oc.n}</b><div class="mu">${esc(oid||'filler (chọn ở bước Fill)')} · size ${oc.st[i]||oc.tier}${oc.sid[i]?' · object riêng':''}</div></div></div>
      ${cat&&rs&&cat.pts!==rs&&role!=='F'?`<p class="note" style="color:var(--yel)">Object này size ${cat.pts}, khác size của ${role} (${rs}).</p>`:''}
      <div class="g2" style="margin-top:6px"><label data-tip="Đổi vai trò riêng object này: goal nào, pack support nào, hay filler.">Vai trò<select id="obR">${roles2.map(r=>`<option ${r===role?'selected':''}>${r}</option>`).join('')}</select></label>
      <label data-tip="Kéo object trên map để di chuyển (snap 0.25 m, giữ Alt để tắt snap).">Vị trí<span class="mu" style="display:block;margin-top:6px">kéo trên map</span></label></div>
      <div class="row" style="margin-top:8px"><button id="obP" data-tip="Chọn object khác từ catalog cho riêng điểm này.">Đổi object…</button>${oc.sid[i]?'<button id="obC" data-tip="Bỏ object riêng, dùng lại object của vai trò.">Bỏ object riêng</button>':''}<button id="obD" data-tip="Xoá object này khỏi cụm (phím Delete).">Xoá object</button><button id="obX" data-tip="Thoát chế độ sửa object (Esc).">Xong</button></div></div>`}
  const uHead=mem.length>1||c.utype?`<div class="kv" style="margin-bottom:6px"><span class="mu">Unit</span><b>${esc(UN[c.utype]||c.name||PN[c.pat])}${c.lm?' · landmark':''}</b><span class="mu">Khu</span><span>${esc(L.districts?.[c.did]?.name||'—')}</span><span class="mu">Vùng</span><span>${L.outline?'ABC'[regionOf(L.outline,c.cx,c.cz)%3]+(3-Math.floor(regionOf(L.outline,c.cx,c.cz)/3)):'—'}</span></div>
    ${mem.length>1?`<div class="row" style="margin-bottom:8px" data-tip="Các lớp của unit (trong → ngoài). Bấm để sửa lớp đó.">${mem.map(m=>`<button data-ly="${m.id}" class="${m.id===c.id?'on':''}" style="min-height:30px;padding:3px 8px;font-size:12px"><span class="chip" style="background:${/^G/.test(m.role)?GCOL[m.role]:m.role==='F'?'#ece6d8':supCol(m.tier)};margin-right:4px"></span>${esc(PN[m.pat]||m.pat)} · ${m.role}</button>`).join('')}</div>`:''}`:'';
  const roles=['F',...S.brief.goals.map((g,i)=>'G'+(i+1)),...S.brief.sup.map((s,i)=>'S'+(i+1))];
  const pats=Object.keys(PAT).filter(p=>!['open','bomb','haz','poly','tower'].includes(p)&&(PN[p]||1));
  const fixed=['open','bomb','haz','path'].includes(c.kind);
  el.innerHTML=objH+uHead+(c.custom?`<p class="note" style="color:#c25e00;margin:0 0 6px">Lớp này đã sửa tay từng object. Sinh lại cụm sẽ mất các chỉnh sửa. <button id="unC" style="min-height:28px;padding:2px 8px;font-size:12px" data-tip="Bỏ mọi chỉnh sửa từng object, về lại hình như lúc gen.">Huỷ sửa tay</button></p>`:'')+`<div class="kv" style="margin-bottom:8px"><span class="mu">Lớp</span><b>${esc(c.kind==='bomb'||c.kind==='haz'||c.kind==='open'?c.name:PN[c.pat]||c.pat)}</b><span class="mu">Slot</span><span>${ss.length}${c.alt&&c.altN?` (xen ${c.altN} ${c.alt.role})`:''}</span></div>
  ${c.kind==='bomb'?`<div class="g2"><label>Size<select data-f="size">${['L','M','S'].map(x=>`<option ${x===c.size?'selected':''}>${x}</option>`).join('')}</select></label><label>Kiểu<select data-f="bk">${['B1','B2','B3','B4','B5','B6','B7','B8'].map(x=>`<option ${x===c.bk?'selected':''}>${x}</option>`).join('')}</select></label></div>`:''}
  ${fixed?'':`<div class="g2">
   <label data-tip="Hình của cụm (phím P). Đổi pattern giữ nguyên số slot và vai trò.">Pattern (P)<select data-f="pat">${pats.map(p=>`<option value="${p}" ${p===c.pat?'selected':''}>${PN[p]}</option>`).join('')}</select></label>
   <label data-tip="Cụm này là goal nào (G), pack support nào (S) hay filler (F). Size đi theo object của vai trò đó (phím R).">Vai trò (R)<select data-f="role">${roles.map(r=>`<option ${r===c.role?'selected':''}>${r}</option>`).join('')}</select></label>
   <label data-tip="Số object trong cụm (không tính viền).">Số slot<input data-f="n" type="number" value="${c.n}"></label>
   ${c.role==='F'?`<label data-tip="Size của filler. Filler là object thêm ngoài brief, bước Fill sẽ chọn object cùng size.">Size filler<input data-f="tier" type="number" min="1" max="11" value="${c.tier}"></label>`:`<label data-tip="Size lấy từ object của ${esc(c.role)} trong catalog, không sửa ở đây. Muốn khác thì đổi object trong brief.">Size<span class="tierb" style="margin-top:4px;display:flex;width:44px">${c.tier}</span></label>`}
   <label data-tip="Khoảng cách giữa các object trong cụm, tính theo bội số footprint. 1.0–1.15 là sát, 1.3–1.6 là thưa (phím [ ]).">Mật độ k_pitch<input data-f="kp" type="number" step="0.05" min="1" max="1.6" value="${c.kp}"></label>
   <label data-tip="Góc xoay của cả cụm (phím Q / E).">Xoay (°)<input data-f="rot" type="number" step="15" value="${c.rot}"></label></div>
   <div class="row" style="margin-top:8px">${Object.keys(OPS).map(o=>`<label class="sm" style="display:flex;gap:4px;align-items:center;color:var(--ink)" data-tip="${OPTIP[o]}"><input type="checkbox" data-op="${o}" ${c.ops.includes(o)?'checked':''}>${OPS[o]}</label>`).join('')}</div>`}
  ${c.kind==='open'?`<label>Hình vòng<select data-f="shape">${Object.keys(OPENS).map(k=>`<option value="${k}" ${k===c.shape?'selected':''}>${OPENS[k]}</option>`).join('')}</select></label><label>Số vòng<input data-f="nr" type="number" min="1" max="5" value="${c.rings.length}"></label>`:''}
  <div class="row" style="margin-top:8px"><button data-a="lock">${c.locked?'Mở khoá':'Khoá'} (L)</button>${c.kind==='open'?'':'<button data-a="dup">Nhân bản</button><button data-a="del">Xoá</button>'}<button data-a="rr" data-tip="Đổi sang combo khác, giữ số lượng từng vai trò của unit.">Sinh lại cụm</button><button data-a="copy" data-tip="Copy cụm (Ctrl/Cmd+C), rồi di chuột tới chỗ cần và Ctrl/Cmd+V.">Copy</button></div>
  <p class="note">Bấm đúp vào một object trên map để sửa riêng object đó.</p>`;
  fillThumbs(el);
  if($('#unC'))$('#unC').onclick=()=>{pushUndo();uncustomize(c);S.obj=null;reeval(true)};
  if(objH){const oc2=objC(),i=S.obj.i;$('#obR').onchange=e=>{pushUndo();oc2.sr[i]=e.target.value;const t=oc2.sid[i]?S.byId.get(oc2.sid[i])?.pts:roleSize(e.target.value);oc2.st[i]=t||oc2.st[i];oc2.ver++;reeval(true)};
    $('#obD').onclick=objDelete;$('#obX').onclick=()=>{S.obj=null;renderInsp();draw()};if($('#obC'))$('#obC').onclick=()=>{pushUndo();oc2.sid[i]=null;oc2.st[i]=roleSize(oc2.sr[i])||oc2.st[i];oc2.ver++;reeval(true)};
    $('#obP').onclick=()=>objPicker({anchor:$('#obP'),cur:oc2.sid[i]||roleItem(oc2.sr[i],oc2.st[i]),title:'Chọn object cho điểm '+(i+1),onPick:id=>{pushUndo();oc2.sid[i]=id;oc2.st[i]=S.byId.get(id).pts;oc2.ver++;reeval(true)}})}
  el.querySelectorAll('[data-ly]').forEach(b=>b.onclick=()=>{S.focusId=+b.dataset.ly;renderInsp();draw()});
  el.querySelectorAll('[data-f]').forEach(i=>i.onchange=()=>{pushUndo();const f=i.dataset.f;const v=i.value;
    if(f==='nr'){setRings(c,clamp(num(v)|0,1,5))}else if(f==='role'){c.role=v;const sz=roleSize(v);if(sz)c.tier=sz}else if(['n','tier','kp','rot'].includes(f))c[f]=f==='tier'?clamp(num(v)|0,1,11):f==='kp'?clamp(num(v),1,1.6):f==='n'?Math.max(1,num(v)|0):num(v);else c[f]=v;
    if(f==='size'||f==='bk')c.name='Bomb '+c.size+' · '+c.bk;if(f==='pat'&&c.kind==='hero')c.name=comboName(c);c._k=null;reeval(true)});
  el.querySelectorAll('[data-op]').forEach(i=>i.onchange=()=>{const on=i.checked;if(i.dataset.op==='inter'&&on)i.checked=false;setOp([c],i.dataset.op,on)});
  el.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>act(b.dataset.a));
}
export function roleSize(r){const b=S.brief;if(!b)return 0;const o=r[0]==='G'?b.goals[+r.slice(1)-1]:r[0]==='S'?b.sup[+r.slice(1)-1]:null;return o?o.size:0}
export function setRings(c,k){const rs=c.rings;while(rs.length>k)rs.pop();while(rs.length<k){const l=rs[rs.length-1];const t=l.t;const r=+(l.r+FP(t)*1.05).toFixed(2);rs.push({r,t,n:Math.round(TAU*r/(FP(t)*1.05)),role:l.role})}c.n=rs.reduce((a,g)=>a+g.n,0)}
