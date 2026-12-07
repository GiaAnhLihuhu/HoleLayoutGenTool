// ui/toast.js — Thông báo ngắn.
import { $ } from '../core/dom.js';

export let tt;
export function toast(m){let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#1b1f27;color:#fff;padding:10px 16px;border-radius:10px;z-index:30;font-size:13.5px;max-width:90vw';document.body.append(t)}t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,3200)}
