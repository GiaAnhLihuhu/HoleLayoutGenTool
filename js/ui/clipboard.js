// ui/clipboard.js — Copy / dán tại vị trí con trỏ: cả cụm, hoặc một object khi đang sửa từng object.
import { reeval } from '../app/generate.js';
import { pushUndo, snap } from '../app/history.js';
import { S } from '../core/state.js';
import { bboxOf } from '../gen/layout-util.js';
import { newId, selC } from './actions.js';
import { customize, objC } from './edit-object.js';
import { radOf, slotsOf } from '../gen/patterns.js';
import { rad } from '../core/math.js';
import { toast } from './toast.js';

export function copySel() {
  const oc = objC();
  if (oc && S.obj) {                                                   // đang chọn một object → copy riêng object đó
    const s = slotsOf(oc).find(q => q.i === S.obj.i); if (!s) return;
    S.clip = { obj: { r: s.r, t: s.t, oid: s.oid || null, l: 0 }, from: oc.id };
    toast('Đã copy 1 object. Di chuột tới chỗ cần rồi Ctrl/Cmd+V.'); return;
  }
  const cs = selC().filter(c => c.kind !== 'open'); if (!cs.length) { toast('Chọn cụm cần copy trước'); return } const b = bboxOf(cs); S.clip = { items: JSON.parse(snap(cs)), cx: (b.x0 + b.x1) / 2, cz: (b.z0 + b.z1) / 2 };
  const nu = new Set(cs.map(c => c.uid)).size; toast(`Đã copy ${nu} cụm. Di chuột tới chỗ cần rồi Ctrl/Cmd+V (hoặc nút Dán).`)
}
export function pasteAt(x, z) {
  const L = S.L; if (!L || !S.clip) { toast('Chưa copy cụm nào (chọn cụm rồi Ctrl/Cmd+C)'); return } if (x == null) { [x, z] = S.mouse || [S.view.x, S.view.z] }
  if (S.clip.obj) return pasteObj(x, z);
  pushUndo(); let id = newId(); let uidN = Math.max(0, ...L.clumps.map(c => c.uid | 0)) + 1; const um = {}; const dx = x - S.clip.cx, dz = z - S.clip.cz; S.sel.clear();
  S.clip.items.forEach(o => { const n = JSON.parse(JSON.stringify(o)); n.id = id++; if (o.uid != null && o.uid >= 0) { if (um[o.uid] == null) um[o.uid] = uidN++; n.uid = um[o.uid] } n.cx = +(n.cx + dx).toFixed(2); n.cz = +(n.cz + dz).toFixed(2); n.ax = n.cx; n.az = n.cz; n.lm = false; n.locked = false; L.clumps.push(n); S.sel.add(n.id) });
  reeval(true); toast(`Đã dán ${Object.keys(um).length || S.clip.items.length} cụm. Nếu cụm có goal / support, số lượng sẽ vượt brief.`)
}

/** Dán một object: vào cụm đang sửa (hoặc cụm gốc), không còn thì tạo cụm 1 object. */
function pasteObj(x, z) {
  const L = S.L; const o = S.clip.obj; pushUndo();
  let c = objC() || L.clumps.find(q => q.id === S.clip.from);
  // dán gần cụm gốc (trong bán kính cụm + 3 m) thì vào cụm đó; dán xa thì thành cụm 1 object riêng
  if (c && Math.hypot(x - c.cx, z - c.cz) > radOf(c) + 3) c = null;
  if (!c) {
    c = { id: newId(), uid: Math.max(0, ...L.clumps.map(q => q.uid | 0)) + 1, kind: 'unit', utype: 'drawn', pat: 'poly', custom: true, cx: +x.toFixed(2), cz: +z.toFixed(2), ax: x, az: z, rot: 0, ops: [], kp: 1.05,
      pts: [], sr: [], st: [], sl: [], sid: [], n: 0, role: o.r, tier: o.t, name: 'Object dán', locked: false, did: 0, ver: 0 };
    L.clumps.push(c);
  } else customize(c);
  const r = -rad(c.rot || 0), ca = Math.cos(r), sa = Math.sin(r); const dx = x - c.cx, dz = z - c.cz;
  c.pts.push([+(dx * ca - dz * sa).toFixed(3), +(dx * sa + dz * ca).toFixed(3)]); c.sr.push(o.r); c.st.push(o.t); (c.sl = c.sl || []).push(0); (c.sid = c.sid || []).push(o.oid);
  c.n = c.pts.length; c.ver = (c.ver || 0) + 1; c._k = null;
  S.sel = new Set([c.id]); S.focusId = c.id; S.obj = { id: c.id, i: c.n - 1 };
  reeval(true); toast('Đã dán 1 object vào cụm #' + c.id);
}
