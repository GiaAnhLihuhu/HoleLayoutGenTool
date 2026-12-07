// io/import-json.js — Mở lại layout JSON đã xuất.
import { reeval } from '../app/generate.js';
import { pushUndo } from '../app/history.js';
import { S } from '../core/state.js';
import { setBrief } from '../ui/brief-form.js';
import { fit } from '../ui/draw.js';
import { syncAdv, syncCfg } from '../ui/settings.js';
import { toast } from '../ui/toast.js';

export function openJSON(txt){try{const d=JSON.parse(txt);if(!d.edit||!d.brief)throw new Error('Không phải Layout JSON của tool');
  if(S.L)pushUndo();S.isSample=false;setBrief(d.brief);if(d.meta?.stageTable)S.stage=d.meta.stageTable;if(d.meta?.ground)Object.assign(S.ground,d.meta.ground);syncAdv();
  S.L=d.edit;S.cfg.seed=d.meta.seed;S.cfg.spawn=d.meta.spawnPreset||S.cfg.spawn;S.cfg.tpl=d.meta.template||'auto';syncCfg();S.sel.clear();reeval(true);fit();toast('Đã mở layout '+(/^\d+$/.test(String(d.brief.level))?'L':'')+d.brief.level)}catch(e){toast('Lỗi: '+e.message)}}
