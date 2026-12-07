// io/export.js — Xuất layout JSON và PNG.
import { snap } from '../app/history.js';
import { TPL } from '../core/constants.js';
import { $, esc } from '../core/dom.js';
import { TAU, clamp, rad } from '../core/math.js';
import { S } from '../core/state.js';
import { num } from '../data/brief-parse.js';
import { BSCALE, UN, bboxOf } from '../gen/layout-util.js';
import { slotsOf } from '../gen/patterns.js';
import { save } from './download.js';
import { drawMap, supCol } from '../ui/draw.js';
import { showModal } from '../ui/modal.js';

export function layoutJSON(){
  const L=S.L,B=S.brief,ev=S.ev;const rot=num($('#expRot').value)|0;const a=rad(rot),ca=Math.cos(a),sa=Math.sin(a);
  const T=(x,z)=>{const dx=x-L.spawn.x,dz=z-L.spawn.z;return[+(dx*ca-dz*sa).toFixed(3),+(dx*sa+dz*ca).toFixed(3)]};
  const slots=[];L.clumps.forEach(c=>{if(c.kind==='bomb'||c.kind==='haz')return;slotsOf(c).forEach(s=>{const[x,z]=T(s.x,s.z);slots.push({x,z,layer:s.l,tier:s.t,role:s.r,id:s.oid||(s.r[0]==='G'?B.goals[+s.r.slice(1)-1]?.id:s.r[0]==='S'?B.sup[+s.r.slice(1)-1]?.id:null),objectOverride:!!s.oid,customized:!!c.custom,clump:c.id,unit:c.uid,combo:c.utype,pattern:c.pat,band:c.did})})});
  return{schema:'HoleLayout/1',meta:{level:B.level,pack:B.pack,theme:B.theme,tag:B.tag,timer:B.timer,seed:L.seed,template:L.tpl,spawnPreset:L.spawnPreset,symmetry:L.sym,exportRotation:rot,created:new Date().toLocaleString('sv'),
    score:{S:+ev.score.toFixed(1),parts:Object.fromEntries(Object.entries(ev.parts).map(([k,v])=>[k,+v.toFixed(3)]))},review:null,
    warnings:ev.checks.map(c=>({code:c.code,level:c.lvl==='red'?'red':'yellow',msg:c.msg})),sizeRatio:+ev.ratio.toFixed(3),stageTable:S.stage,ground:S.ground},
    brief:B,outline:L.outline?(()=>{const[x,z]=T(L.outline.cx,L.outline.cz);return{center:[x,z],w:L.outline.w,h:L.outline.h,corner:L.outline.rc,note:'Khung thiết kế, không xuất vào Level JSON'}})():null,
    units:(S.ev&&S.ev.units||[]).map(u=>{const[x,z]=T(u.x,u.z);return{uid:u.uid,combo:u.type,name:UN[u.type]||u.type,landmark:u.lm,center:[x,z],r:+u.r.toFixed(2),roles:[...u.roles],slots:u.slots.length}}),
    goalSpread:S.ev&&S.ev.disp,districts:(L.districts||[]).map(d=>({i:d.i,name:d.name,progress:[d.p0,d.p1],goalsDone:d.goals||[]})),
    slots,bombs:L.clumps.filter(c=>c.kind==='bomb').map(c=>{const[x,z]=T(c.cx,c.cz);return{x,z,size:c.size,kind:c.bk,scaleSize:BSCALE[c.size]}}),
    hazards:L.clumps.filter(c=>c.kind==='haz').map(c=>{const[x,z]=T(c.cx,c.cz);return{x,z,note:c.name}}),
    edit:JSON.parse(snap(L))}}
export async function exportLayout(){if(!S.L||!S.ev)return;const red=S.ev.checks.filter(c=>c.lvl==='red');
  if(red.length&&!$('#modal').dataset.ok){showModal(`<h3>Còn ${red.length} lỗi đỏ</h3><p>${red.map(c=>`<code>${c.code}</code> ${esc(c.msg)}`).join('<br>')}</p><p class="mu">Spec yêu cầu hết lỗi đỏ trước khi chốt. Vẫn xuất bản nháp?</p><div class="row"><button class="pri" id="mGo">Vẫn xuất</button><button id="mNo">Quay lại sửa</button></div>`);
    $('#mGo').onclick=()=>{$('#modal').dataset.ok=1;$('#modal').hidden=true;exportLayout().then(()=>delete $('#modal').dataset.ok)};$('#mNo').onclick=()=>$('#modal').hidden=true;return}
  const js=JSON.stringify(layoutJSON(),null,1);const fn=`L${S.brief.level}_layout.json`;
  if(!(await save(fn,js,'application/json')))showModal(`<h3>${esc(fn)}</h3><p class="mu">Trình xem này không cho tải file. Copy JSON bên dưới.</p><textarea style="min-height:300px" readonly>${esc(js)}</textarea><div class="row" style="margin-top:8px"><button class="pri" id="mCopy">Copy</button><button id="mNo">Đóng</button></div>`,js)}
export function renderPNG(){const b=bboxOf(S.L.clumps);const pad=30;const sc=clamp(1800/(b.x1-b.x0+2*pad),4,20);const w=Math.round((b.x1-b.x0+2*pad)*sc),hh=Math.round((b.z1-b.z0+2*pad)*sc)+110;
  const c=document.createElement('canvas');c.width=w;c.height=hh;const g=c.getContext('2d');const v={x:(b.x0+b.x1)/2,z:(b.z0+b.z1)/2-55/sc,sc};
  const L0=S.lay.U;drawMap(g,w,hh,v,{bg:'#dfe9ec',sel:false,holes:false});S.lay.U=L0;
  g.fillStyle='#fff';g.fillRect(0,hh-110,w,110);g.fillStyle='#1b1f27';g.font='700 26px "Be Vietnam Pro",sans-serif';g.textAlign='left';
  g.fillText(`L${S.brief.level} · ${S.brief.theme} · ${S.brief.tag} · ${TPL[S.L.tpl]} · seed ${S.L.seed}`,24,hh-72);
  g.font='16px "Be Vietnam Pro",sans-serif';const ev=S.ev;g.fillText(`S ${ev.score.toFixed(0)} · ${ev.total} slot · size ratio ${ev.ratio.toFixed(2)} · ${ev.checks.filter(c=>c.lvl==='red').length} đỏ / ${ev.checks.filter(c=>c.lvl!=='red').length} vàng`,24,hh-44);
  const lg=[['#e5383b','G1'],['#f48c06','G2'],['#2a9d47','G3'],['#1f6feb','G4'],[supCol(2),'Support'],['#ece6d8','Filler/path'],['#111','Spawn']];let x=24;g.font='14px "Be Vietnam Pro",sans-serif';
  lg.forEach(([col,t])=>{g.fillStyle=col;g.beginPath();g.arc(x+7,hh-22,7,0,TAU);g.fill();g.fillStyle='#333';g.fillText(t,x+18,hh-17);x+=g.measureText(t).width+44});
  g.strokeStyle='#d62f2f';g.lineWidth=3;g.beginPath();g.moveTo(x,hh-29);g.lineTo(x+12,hh-15);g.moveTo(x+12,hh-29);g.lineTo(x,hh-15);g.stroke();g.fillStyle='#333';g.fillText('Bomb L/M/S',x+18,hh-17);
  return c}
export async function exportPNG(){if(!S.L)return;const c=renderPNG();const fn=`L${S.brief.level}_layout.png`;const blob=await new Promise(r=>c.toBlob(r,'image/png'));
  if(!(await save(fn,blob,'image/png')))showModal(`<h3>${esc(fn)}</h3><p class="mu">Trình xem này không cho tải file. Nhấn giữ / chuột phải vào ảnh để lưu.</p><img alt="Ảnh layout" src="${c.toDataURL('image/png')}"><div class="row" style="margin-top:8px"><button id="mNo">Đóng</button></div>`)}
