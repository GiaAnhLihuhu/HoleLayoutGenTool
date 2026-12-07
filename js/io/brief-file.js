// io/brief-file.js — Mở file brief CSV / Excel (nạp SheetJS khi cần).
import { $, esc } from '../core/dom.js';
import { S } from '../core/state.js';
import { loadRows, loadText } from '../data/brief-parse.js';
import { showModal } from '../ui/modal.js';
import { toast } from '../ui/toast.js';

export async function openBriefFile(f){S.isSample=false;
  if(/\.xlsx?$/i.test(f.name)){let X;try{X=await xlsxLib()}catch(err){toast('Không tải được thư viện đọc Excel. Lưu file thành CSV rồi thử lại.');return}
    const wb=X.read(await f.arrayBuffer(),{type:'array'});const names=wb.SheetNames;
    const useSheet=n=>loadRows(X.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:false,defval:''}));
    const pref=names.find(n=>/v1\s*plan/i.test(n));
    if(pref||names.length===1){useSheet(pref||names[0]);toast('Đã đọc sheet “'+(pref||names[0])+'”');return}
    showModal(`<h3>Chọn sheet trong ${esc(f.name)}</h3><p class="mu">Không thấy sheet tên “V1 Plan”. Chọn sheet chứa brief:</p><div class="row">${names.map((n,i)=>`<button data-sh="${i}">${esc(n)}</button>`).join('')}</div>`);
    document.querySelectorAll('[data-sh]').forEach(x=>x.onclick=()=>{$('#modal').hidden=true;useSheet(names[+x.dataset.sh])});return}
  loadText(await f.text())}
export let xlP=null;
export function xlsxLib(){if(window.XLSX)return Promise.resolve(window.XLSX);if(!xlP)xlP=new Promise((ok,no)=>{const sc=document.createElement('script');sc.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';sc.onload=()=>ok(window.XLSX);sc.onerror=e=>{xlP=null;no(e)};document.head.append(sc)});return xlP}
