// ui/settings.js — Đồng bộ cấu hình Gen / bảng stage / thông số ground với form.
import { genSoon, readCfg, reeval } from '../app/generate.js';
import { OPENS, SPAWNS, TPL } from '../core/constants.js';
import { $ } from '../core/dom.js';
import { S } from '../core/state.js';
import { store } from '../core/store.js';
import { SAMPLE, loadText, num } from '../data/brief-parse.js';
import { openBriefFile } from '../io/brief-file.js';
import { toast } from './toast.js';

export function syncCfg(){$('#cSpawn').value=S.cfg.spawn;$('#cTpl').value=S.cfg.tpl;$('#cSym').value=S.cfg.sym;$('#cOpen').value=S.cfg.open;$('#cSeed').value=S.cfg.seed;$('#cK').value=S.cfg.K}
export function syncAdv(){$('#stageTa').value=S.stage.map(s=>`${s.s}, ${s.price}, ${s.R}`).join('\n');$('#gCell').value=S.ground.cell;$('#gBound').value=S.ground.bound;$('#gInfl').value=S.ground.infl;$('#gSea').value=S.ground.sea}

/** Gắn sự kiện DOM — main.js gọi sau khi mọi module đã nạp. */
export function init(){
  $('#cSpawn').innerHTML=SPAWNS.map(([k,l])=>`<option value="${k}">${l}</option>`).join('');
  $('#cTpl').innerHTML='<option value="auto">Auto</option>'+Object.entries(TPL).map(([k,l])=>`<option value="${k}">${l}</option>`).join('');
  $('#cOpen').innerHTML='<option value="auto">Auto (theo motif khu 1)</option>'+Object.entries(OPENS).map(([k,l])=>`<option value="${k}">${l}</option>`).join('');
  syncCfg();
  syncAdv();
  ['#cSpawn','#cTpl','#cSym','#cOpen','#cSeed','#cK'].forEach(s=>$(s).onchange=()=>{readCfg();store.set('cfg',S.cfg)});
  $('#genBtn').onclick=()=>genSoon();
  $('#diceBtn').onclick=()=>{$('#cSeed').value=Math.floor(Math.random()*99999);readCfg();genSoon()};
  $('#pasteBtn').onclick=()=>{$('#pasteBox').hidden=false;$('#pasteTa').focus()};
  $('#pasteClose').onclick=()=>$('#pasteBox').hidden=true;
  $('#parseBtn').onclick=()=>{S.isSample=false;loadText($('#pasteTa').value)};
  $('#csvLbl').onclick=()=>$('#csvIn').click();
  $('#csvIn').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(f)openBriefFile(f)};
  $('#sampleBtn').onclick=()=>{S.isSample=true;loadText(SAMPLE);store.set('isSample',true)};
  $('#stageApply').onclick=()=>{const rows=$('#stageTa').value.split(/\n/).map(l=>l.split(/[,\t;]/).map(num)).filter(r=>r.length>=3);if(rows.length<2){toast('Cần ít nhất 2 dòng');return}
    S.stage=rows.map(([s,price,Rr])=>({s:s|0,price,R:Rr})).sort((a,b)=>a.s-b.s);store.set('stage',S.stage);reeval(true);toast('Đã áp bảng stage')};
  ['#gCell','#gBound','#gInfl','#gSea'].forEach(s=>$(s).onchange=()=>{S.ground={cell:num($('#gCell').value)||16,bound:num($('#gBound').value)||20,infl:num($('#gInfl').value)||16,sea:num($('#gSea').value)|0};store.set('ground',S.ground);reeval(true)});
}
