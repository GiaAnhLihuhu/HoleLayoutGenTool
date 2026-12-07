// io/download.js — Lưu file: trong Claude artifact dùng capability downloads; chạy ngoài artifact (dev server) thì tải bằng thẻ <a download>.
import { toast } from '../ui/toast.js';

export let dl=null,dlTried=false;
export async function save(filename,data,mime){
  if(!dlTried&&window.claude){dlTried=true;try{dl=await Promise.race([window.claude.use('downloads'),new Promise(r=>setTimeout(()=>r(null),3000))])}catch(e){dl=null}}
  if(dl){try{await dl.save({filename,data:typeof data==='string'?new Blob([data],{type:mime||'text/plain'}):data});toast('Đã lưu '+filename);return true}catch(e){toast('Không lưu được: '+(e.message||e))}}
  if(!window.claude){try{const blob=typeof data==='string'?new Blob([data],{type:mime||'text/plain'}):data;const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);toast('Đã tải '+filename);return true}catch(e){}}
  return false}
