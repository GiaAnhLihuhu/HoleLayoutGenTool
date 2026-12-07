// app/blank.js — Tạo layout trống để vẽ tay, không cần Gen. Chưa có brief thì dùng brief mặc định.
import { pushUndo } from './history.js';
import { reeval } from './generate.js';
import { S } from '../core/state.js';
import { store } from '../core/store.js';
import { makeZones } from '../sim/zones.js';
import { setBrief } from '../ui/brief-form.js';
import { draw } from '../ui/draw.js';
import { toast } from '../ui/toast.js';

/** Brief mặc định cho layout trống: sửa lại được trong form bên trái. */
export function defaultBrief() {
  const theme = S.themes.includes('Fruits') ? 'Fruits' : (S.themes[0] || 'Fruits');
  return {
    level: 'Level_Temp', pack: '', theme, phase: '', tag: 'Normal', threat: '', tNeed: 0, timer: 120, maxHole: 7, reqHole: 0,
    goals: [], sup: [], bomb: { L: 0, M: 0, S: 0 }, kill: { L: 6, M: 4, S: 2 }, place: { S: 33, M: 50, L: 70 },
    shapes: '', haz: '', near: '', notes: 'Layout trống tạo bằng tay',
  };
}

/** Layout trống: spawn ở (0,0), không cụm nào. Đang dùng brief mẫu hoặc chưa có brief thì thay bằng brief mặc định; brief thật thì giữ. */
export function newBlankLayout() {
  if (!S.cat.length) { toast('Catalog chưa tải xong'); return; }
  if (!S.brief || S.isSample) { S.isSample = false; store.set('isSample', false); setBrief(defaultBrief()); }
  if (S.L) pushUndo(S.L);
  const B = S.brief;
  S.L = { v: 4, mode: 'blank', level: B.level, seed: 0, tpl: 'blank', mainRot: 0, spawnPreset: 'center', sym: 'off', spawn: { x: 0, z: 0 },
    outline: null, maxD: 0, districts: makeZones(B), anchors: [], clumps: [], guides: [] };
  S.sel.clear(); S.focusId = null; S.obj = null;
  S.view.x = 0; S.view.z = 0; S.view.sc = 8;
  reeval(true); draw();
  toast('Đã tạo layout trống. Bấm ✎ Vẽ để vẽ, hoặc Thư viện để thêm cụm.');
}
