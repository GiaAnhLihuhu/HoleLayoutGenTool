// io/download.js — Lưu file (File System Access API nếu có, không thì tải về).
import { toast } from '../ui/toast.js';

export let dl=null,dlTried=false;
export async function save(filename,data,mime){
  if(!dlTried&&window.claude){dlTried=true;try{dl=await Promise.race([window.claude.use('downloads'),new Promise(r=>setTimeout(()=>r(null),3000))])}catch(e){dl=null}}
  if(dl){try{await dl.save({filename,data:typeof data==='string'?new Blob([data],{type:mime||'text/plain'}):data});toast('Đã lưu '+filename);return true}catch(e){toast('Không lưu được: '+(e.message||e))}}
  return false}
