// ui/tooltip.js — Tooltip cho mọi phần tử có data-tip.
import { clamp } from '../core/math.js';

export const tipEl=document.createElement('div');
export let tipT=0,tipFor=null;
export function showTip(el){const t=el.dataset.tip;if(!t)return;tipEl.textContent=t;tipEl.hidden=false;const r=el.getBoundingClientRect();const w=tipEl.offsetWidth,h=tipEl.offsetHeight;
  let x=clamp(r.left+r.width/2-w/2,8,innerWidth-w-8),y=r.bottom+8;if(y+h>innerHeight-8)y=r.top-h-8;tipEl.style.left=x+'px';tipEl.style.top=y+'px'}
export function hideTip(){clearTimeout(tipT);tipEl.hidden=true;tipFor=null}

/** Gắn sự kiện DOM — main.js gọi sau khi mọi module đã nạp. */
export function init(){
  tipEl.id='tip';
  tipEl.hidden=true;
  tipEl.setAttribute('role','tooltip');
  document.body.append(tipEl);
  document.addEventListener('mouseover',e=>{const el=e.target.closest&&e.target.closest('[data-tip]');if(el===tipFor)return;hideTip();if(!el)return;tipFor=el;tipT=setTimeout(()=>showTip(el),280)});
  document.addEventListener('focusin',e=>{const el=e.target.closest&&e.target.closest('[data-tip]');hideTip();if(el&&e.target.matches(':focus-visible')){tipFor=el;showTip(el)}});
  document.addEventListener('focusout',hideTip);
  document.addEventListener('pointerdown',hideTip,true);
  addEventListener('scroll',hideTip,true);
}
