// ui/clipboard.js — Copy cụm và dán tại vị trí con trỏ.
import { reeval } from '../app/generate.js';
import { pushUndo, snap } from '../app/history.js';
import { S } from '../core/state.js';
import { bboxOf } from '../gen/layout-util.js';
import { newId, selC } from './actions.js';
import { toast } from './toast.js';

export function copySel() {
  const cs = selC().filter(c => c.kind !== 'open'); if (!cs.length) { toast('Chọn cụm cần copy trước'); return } const b = bboxOf(cs); S.clip = { items: JSON.parse(snap(cs)), cx: (b.x0 + b.x1) / 2, cz: (b.z0 + b.z1) / 2 };
  const nu = new Set(cs.map(c => c.uid)).size; toast(`Đã copy ${nu} cụm. Di chuột tới chỗ cần rồi Ctrl/Cmd+V (hoặc nút Dán).`)
}
export function pasteAt(x, z) {
  const L = S.L; if (!L || !S.clip) { toast('Chưa copy cụm nào (chọn cụm rồi Ctrl/Cmd+C)'); return } if (x == null) { [x, z] = S.mouse || [S.view.x, S.view.z] }
  pushUndo(); let id = newId(); let uidN = Math.max(0, ...L.clumps.map(c => c.uid | 0)) + 1; const um = {}; const dx = x - S.clip.cx, dz = z - S.clip.cz; S.sel.clear();
  S.clip.items.forEach(o => { const n = JSON.parse(JSON.stringify(o)); n.id = id++; if (o.uid != null && o.uid >= 0) { if (um[o.uid] == null) um[o.uid] = uidN++; n.uid = um[o.uid] } n.cx = +(n.cx + dx).toFixed(2); n.cz = +(n.cz + dz).toFixed(2); n.ax = n.cx; n.az = n.cz; n.lm = false; n.locked = false; L.clumps.push(n); S.sel.add(n.id) });
  reeval(true); toast(`Đã dán ${Object.keys(um).length || S.clip.items.length} cụm. Nếu cụm có goal / support, số lượng sẽ vượt brief.`)
}
