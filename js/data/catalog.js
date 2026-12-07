// data/catalog.js — Nạp Object Catalog (catalog.json) và tính footprint trung vị theo theme.
import { $ } from '../core/dom.js';
import { S } from '../core/state.js';

export async function loadCatalog(){
  try{
    const r=await fetch('catalog.json');const a=await r.json();
    S.cat=a.map(x=>({id:x[0],theme:x[1],pts:x[2],fp:x[3],h:x[4],col:x[5],hex:x[6],k:x[7],lv:x[8],ic:x[9],ip:x[10]}));
    for(const o of S.cat)S.byId.set(o.id,o);
    S.themes=[...new Set(S.cat.map(o=>o.theme))].sort();
  }catch(e){S.catErr=true}
  updStatus();
}
export function updStatus(){
  const n=S.cat.length;
  $('#status').innerHTML=S.catErr?'<b style="color:var(--red)">Không tải được catalog</b>':
   `Catalog: <b>${n.toLocaleString('vi-VN')}</b> object · Bounds: <b>y quét OK, x/z thiếu</b> · Stage table: <b style="color:var(--yel)">tạm ⚠</b>`;
}
export function setThemeFP(theme){
  S.fpT={};
  for(let t=1;t<=11;t++){
    const a=S.cat.filter(o=>o.theme===theme&&o.pts===t).map(o=>o.fp).sort((x,y)=>x-y);
    if(a.length>=5)S.fpT[t]=a[Math.floor(a.length/2)];
  }
  S.fpKey=theme+Object.values(S.fpT).join(',');
}
/** Lấy size thật của goal / support từ catalog; giữ size trong sheet ở o.sheet để đối chiếu. */
export function normBrief(b){if(!b)return;[...b.goals,...b.sup].forEach(o=>{if(o.sheet==null)o.sheet=o.size||0;const c=S.byId.get(o.id);o.size=c?c.pts:(o.sheet||o.size||1)})}
