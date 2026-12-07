// ui/growth-chart.js — Biểu đồ growth của hố theo tiến độ.
import { GCOL } from '../core/constants.js';
import { $ } from '../core/dom.js';
import { clamp } from '../core/math.js';
import { S, cost, maxStageTbl } from '../core/state.js';

export function drawGrowth(){
  const svg=$('#gSvg');const ev=S.ev;if(!ev){svg.innerHTML='';return}const W=svg.clientWidth||300,H=svg.clientHeight||190;const pl=26,pr=8,pt=10,pb=22;
  const ms=Math.max(4,ev.gs.s+1,...S.brief.goals.map(g=>g.size));const X=x=>pl+x*(W-pl-pr),Y=s=>H-pb-s/ms*(H-pt-pb);
  let o='';for(let s=0;s<=ms;s+=Math.max(1,Math.ceil(ms/6))){o+=`<line x1="${pl}" x2="${W-pr}" y1="${Y(s)}" y2="${Y(s)}" stroke="currentColor" opacity=".12"/><text x="${pl-5}" y="${Y(s)+4}" font-size="10" text-anchor="end" fill="currentColor" opacity=".6">${s}</text>`}
  S.brief.goals.forEach((g,i)=>{const r='G'+(i+1);const need=g.size-1;const d=ev.gs.done[r];const col=GCOL[r];
    o+=`<line x1="${pl}" x2="${W-pr}" y1="${Y(need)}" y2="${Y(need)}" stroke="${col}" stroke-dasharray="3 4" opacity=".55"/>`;
    if(d)o+=`<circle cx="${X(d.x)}" cy="${Y(d.s)}" r="4.5" fill="${col}" stroke="#111"/><text x="${X(d.x)}" y="${Y(d.s)-8}" font-size="10" text-anchor="middle" fill="${col}" font-weight="700">${r}</text>`;
    else o+=`<text x="${W-pr-4}" y="${Y(need)-4}" font-size="10" text-anchor="end" fill="#d62f2f" font-weight="700">${r} chưa ăn được</text>`});
  {const zx=(S.L._zx||[]).slice();const D=S.L.districts||[];D.forEach((d,j)=>{const x0=zx[j]??(j?null:0);if(x0==null)return;let x1=1;for(let q=j+1;q<D.length;q++)if(zx[q]!=null){x1=zx[q];break}
    o+=`<line x1="${X(x0)}" x2="${X(x0)}" y1="${pt}" y2="${H-pb}" stroke="currentColor" opacity=".18"/><text x="${(X(x0)+X(x1))/2}" y="${H-7}" font-size="9.5" text-anchor="middle" fill="currentColor" opacity=".65">${j===0?'Mở':j===D.length-1?'Fin':'K'+j}</text>`})}
  const tl=ev.gs.tl;const step=Math.max(1,Math.floor(tl.length/400));let path='';for(let i=0;i<tl.length;i+=step)path+=(i?'L':'M')+X(tl[i][0]).toFixed(1)+','+Y(tl[i][1]).toFixed(1);path+='L'+X(1)+','+Y(tl[tl.length-1][1]);
  o+=`<path d="${path}" fill="none" stroke="var(--ac)" stroke-width="2"/>`;svg.innerHTML=o;
  const oi=S.L._openInfo||{};const sheetSt=(()=>{let pts=0;Object.entries(ev.cnt).forEach(([r,n])=>{const t=r[0]==='G'?S.brief.goals[+r.slice(1)-1]?.size:r[0]==='S'?S.brief.sup[+r.slice(1)-1]?.size:1;pts+=n*(t||1)**2});let k=0,c=0;while(c+20*(k+1)**2<=pts&&k<20){k++;c+=20*k*k}return k})();
  $('#gKv').innerHTML=`<span class="mu">Size ratio</span><b style="color:${ev.ratio>=ev.tgt-.04?'var(--ok)':ev.ratio>=1?'var(--yel)':'var(--red)'}">${ev.ratio.toFixed(2)} <span class="mu" style="font-weight:400">(target ${ev.tgt})</span></b>
  <span class="mu">Stage cuối</span><span>${ev.gs.s} (trần ${clamp((S.brief.maxHole||8)-1,1,maxStageTbl())}) · không trần ${ev.uncapped}</span>
  <span class="mu">Vòng mở màn</span><span>${oi.pts??'—'} điểm · phủ ${oi.cov?oi.cov.toFixed(0):'—'}° · cần ≥ ${cost(1)}</span>
  <span class="mu">Model sheet</span><span>stage ≈ ${sheetSt} (t² điểm, 20k² để lên)</span>`;
}
