// ui/toolbar.js — Nút trên toolbar canvas.
import { redo, undo } from '../app/history.js';
import { $ } from '../core/dom.js';
import { S } from '../core/state.js';
import { openBriefFile } from '../io/brief-file.js';
import { exportLayout, exportPNG } from '../io/export.js';
import { openJSON } from '../io/import-json.js';
import { reroll } from './actions.js';
import { pasteAt } from './clipboard.js';
import { draw, fit } from './draw.js';
import { openPalette } from './palette.js';
import { renderRight } from './right-panel.js';


/** Gắn sự kiện DOM — main.js gọi sau khi mọi module đã nạp. */
export function init(){
  document.querySelectorAll('#tb [data-l]').forEach(b=>b.onclick=()=>{S.lay[b.dataset.l]^=1;renderRight();draw()});
  document.querySelectorAll('[data-rr]').forEach(b=>b.onclick=()=>reroll(b.dataset.rr));
  $('#palBtn').onclick=()=>openPalette($('#palBtn'));
  $('#pasteMap').onclick=()=>pasteAt();
  $('#undoBtn').onclick=undo;
  $('#redoBtn').onclick=redo;
  $('#fitBtn').onclick=fit;
  $('#expBtn').onclick=exportLayout;
  $('#pngBtn').onclick=exportPNG;
  $('#openBtn').onclick=()=>$('#jsonIn').click();
  $('#jsonIn').onchange=async e=>{const f=e.target.files[0];if(f)openJSON(await f.text());e.target.value=''};
  $('#stage').addEventListener('dragover',e=>e.preventDefault());
  $('#stage').addEventListener('drop',async e=>{e.preventDefault();const f=e.dataTransfer.files[0];if(!f)return;f.name.endsWith('.json')?openJSON(await f.text()):openBriefFile(f)});
}
