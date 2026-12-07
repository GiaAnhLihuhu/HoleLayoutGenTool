// ui/edit-object.js — Sửa từng object trong cụm (biến cụm thành custom) và hit-test slot.
import { reeval } from '../app/generate.js';
import { pushUndo, snap } from '../app/history.js';
import { hyp, rad } from '../core/math.js';
import { FP, S } from '../core/state.js';
import { fillerId } from '../data/catalog.js';
import { slotsOf } from '../gen/patterns.js';
import { dimsOf, reach } from '../sim/overlap.js';

export function roleItem(r, t) { const b = S.brief; if (!b || !r) return null; if (r === 'F') return t ? fillerId(b, t) : null; const o = r[0] === 'G' ? b.goals[+r.slice(1) - 1] : r[0] === 'S' ? b.sup[+r.slice(1) - 1] : null; return o ? o.id : null }
export function customize(c) {
  if (c.custom) return; const ss = slotsOf(c); const r = -rad(c.rot || 0), ca = Math.cos(r), sa = Math.sin(r); c.orig = snap(c);
  c.pts = ss.map(s => { const x = s.x - c.cx, z = s.z - c.cz; return [+(x * ca - z * sa).toFixed(3), +(x * sa + z * ca).toFixed(3)] }); c.sr = ss.map(s => s.r); c.st = ss.map(s => s.t); c.sl = ss.map(s => s.l || 0); c.sid = ss.map(s => s.oid || null);
  c.origPat = c.pat; c.pat = 'poly'; c.n = c.pts.length; c.custom = true; delete c.wrap; delete c.alt; delete c.rings; c.ops = []; c.ver = (c.ver || 0) + 1; c._k = null
}
export function uncustomize(c) { if (!c.custom || !c.orig) return; const keep = { cx: c.cx, cz: c.cz, rot: c.rot, uid: c.uid, lm: c.lm, did: c.did, locked: c.locked }; const o = JSON.parse(c.orig); Object.keys(c).forEach(k => delete c[k]); Object.assign(c, o, keep); c.ver = (c.ver || 0) + 1 }
/** Object dưới con trỏ: theo hình elip thật (kích thước + hướng). Nằm trong nhiều object thì lấy cái mà con trỏ gần tâm nhất (tính theo tỉ lệ),
 *  ưu tiên tầng trên cùng của chồng. */
export function hitSlot(x, z) {
  const L = S.L; if (!L) return null; let best = null, bd = 1e9;
  for (const c of L.clumps) { if (c.kind === 'bomb' || c.kind === 'haz') continue;
    for (const s of slotsOf(c)) { const dx = x - s.x, dz = z - s.z, d = hyp(dx, dz); if (d > 8) continue;
      const id = s.oid || roleItem(s.r, s.t); const [sx, sz] = id ? dimsOf(id) : [FP(s.t), FP(s.t)];
      const r = d < 1e-6 ? 0 : d / reach({ sx, sz, ya: s.ya }, dx / d, dz / d); const k = r - (s.l || 0) * 1e-3;
      if (r < 1.15 && k < bd) { bd = k; best = { c, i: s.i } } } }
  return best;
}
export const objC = () => S.obj && S.L ? S.L.clumps.find(c => c.id === S.obj.id) : null;
/* Chọn nhiều object (giống Unity): S.objs = Set "id:i", S.obj = object chính {id, i}. Mọi cụm có object được chọn đều đã customize. */
export const okey = (id, i) => id + ':' + i;
export function objList() {
  if (!S.obj || !S.L) return []; if (!S.objs || !S.objs.has(okey(S.obj.id, S.obj.i))) S.objs = new Set([okey(S.obj.id, S.obj.i)]);
  const by = new Map(S.L.clumps.map(c => [c.id, c])); const out = [];
  for (const k of S.objs) { const [id, i] = k.split(':').map(Number); const c = by.get(id); if (c && c.custom && i < c.n) out.push({ c, i }); }
  return out;
}
export const objHas = (id, i) => !!S.obj && (S.objs?.has(okey(S.obj.id, S.obj.i)) ? S.objs.has(okey(id, i)) : S.obj.id === id && S.obj.i === i);
/** Thêm / bỏ / chọn mới một object. mode: 'set' | 'add' | 'rem'. Trả false nếu cụm khoá. */
export function objPick(c, i, mode) {
  if (c.locked) return false; if (mode !== 'rem' && !c.custom) { pushUndo(); customize(c); }
  if (mode === 'set' || !S.obj) { S.objs = new Set(); }
  else objList();
  const k = okey(c.id, i);
  if (mode === 'rem') { S.objs.delete(k); if (!S.objs.size) { S.obj = null; return true; } if (S.obj.id === c.id && S.obj.i === i) { const [a, b] = [...S.objs][0].split(':').map(Number); S.obj = { id: a, i: b }; } return true; }
  S.objs.add(k); S.obj = { id: c.id, i }; S.focusId = c.id; return true;
}
export function objClear() { S.obj = null; S.objs = null; }
/** Xoá mọi object đang chọn (xoá từ chỉ số lớn xuống để không lệch). */
export function objDelete() {
  const ls = objList(); if (!ls.length) return; pushUndo();
  const by = new Map(); ls.forEach(({ c, i }) => { if (!by.has(c)) by.set(c, []); by.get(c).push(i); });
  for (const [c, is] of by) { is.sort((a, b) => b - a).forEach(i => ['pts', 'sr', 'st', 'sl', 'sid', 'sya'].forEach(k => c[k] && c[k].splice(i, 1))); c.n = c.pts.length; c.ver++; if (!c.n) S.L.clumps = S.L.clumps.filter(o => o !== c); }
  objClear(); reeval(true);
}
/** Áp một thay đổi lên mọi object đang chọn. fn(c, i). */
export function objEach(fn) { const ls = objList(); if (!ls.length) return; pushUndo(); const cs = new Set(); ls.forEach(({ c, i }) => { fn(c, i); cs.add(c); }); cs.forEach(c => c.ver++); reeval(true); }

/* Xếp tầng tại một điểm: các phần tử của cụm custom có cùng toạ độ pts là các tầng (sl = 0, 1, …). */
export function stackIdx(c, i) { const [x, z] = c.pts[i]; const out = []; c.pts.forEach((p, j) => { if (p[0] === x && p[1] === z) out.push(j) }); return out; }
/** Đặt số tầng tại điểm của phần tử i thành m. Thêm: chép tầng trên cùng lên trên. Bớt: bỏ các tầng trên cùng (giữ i nếu được).
 *  Trả chỉ số mới của i. Không tự pushUndo. */
export function setStack(c, i, m) {
  m = Math.max(1, Math.min(8, m | 0)); const g = stackIdx(c, i); c.sl = c.sl || c.pts.map(() => 0);
  if (m > g.length) {
    const top = g.reduce((a, j) => (c.sl[j] || 0) >= (c.sl[a] || 0) ? j : a, g[0]); let lv = (c.sl[top] || 0);
    for (let k = g.length; k < m; k++) { c.pts.push(c.pts[top].slice()); c.sr.push(c.sr[top]); c.st.push(c.st[top]); c.sl.push(++lv); c.sid.push(c.sid[top] ?? null); if (c.sya) c.sya.push(c.sya[top] || 0); }
  } else if (m < g.length) {
    const rm = g.filter(j => j !== i).sort((a, b) => (c.sl[b] || 0) - (c.sl[a] || 0)).slice(0, g.length - m).sort((a, b) => b - a);
    rm.forEach(j => { ['pts', 'sr', 'st', 'sl', 'sid', 'sya'].forEach(k => c[k] && c[k].splice(j, 1)); if (j < i) i--; });
    // đánh lại tầng 0..m-1 theo thứ tự cũ
    stackIdx(c, i).sort((a, b) => (c.sl[a] || 0) - (c.sl[b] || 0)).forEach((j, k) => { c.sl[j] = k; });
  }
  c.n = c.pts.length; c.ver = (c.ver || 0) + 1; c._k = null; return i;
}

/* Hướng object (độ, như rotation Y trong Unity, chiều kim đồng hồ nhìn từ trên). Hướng của một object = oya (chung cả lớp) + sya[i] (riêng). */
export const norm360 = a => +(((a % 360) + 360) % 360).toFixed(1);
export const yawOf = (c, i) => norm360((c.oya || 0) + (c.sya?.[i] || 0));
/** Xoay hướng object của cả lớp/cụm: v = { d: độ cộng thêm } hoặc { set: độ }. Không tự pushUndo. */
export function yawClumps(cs, v) { cs.forEach(c => { c.oya = norm360(v.set != null ? v.set : (c.oya || 0) + v.d); c.ver = (c.ver || 0) + 1; c._k = null; }); }
/** Xoay hướng các object đang chọn (tự pushUndo + reeval). */
export function yawObjs(v) { objEach((c, j) => { c.sya = c.sya || c.pts.map(() => 0); const t = v.set != null ? v.set : yawOf(c, j) + v.d; c.sya[j] = norm360(t - (c.oya || 0)); }); }
/** Hàng nút xoay hướng dùng chung trong inspector. */
export const yawRow = (cur, tip, sc = 'o') => `<div class="row yawRow" data-ys="${sc}" style="margin-top:6px;align-items:center" data-tip="${tip}"><span class="sm" style="color:var(--ink)">Hướng object${cur != null ? ' <b>' + cur + '°</b>' : ''}</span><button data-yw="-15" aria-label="Xoay trái 15 độ">↺ 15°</button><button data-yw="15" aria-label="Xoay phải 15 độ">↻ 15°</button><button data-yw="90" aria-label="Xoay phải 90 độ">↻ 90°</button><button data-yw="=0" aria-label="Về 0 độ">0°</button></div>`;
export const bindYaw = (el, fn, sc = 'o') => el.querySelectorAll(`.yawRow[data-ys="${sc}"] [data-yw]`).forEach(b => b.onclick = () => { const v = b.dataset.yw; fn(v[0] === '=' ? { set: +v.slice(1) } : { d: +v }); });

/* Lớp đã sửa tay (pat 'poly'): map đọc vai trò / object / size theo TỪNG ĐIỂM (sr / sid / st), không theo c.role.
 * Mọi thao tác "đổi cả lớp" phải đi qua hai hàm dưới, nếu không map sẽ không đổi (hoặc đổi trễ). */
export function setClumpRole(c, r, t) {
  c.role = r; if (t) c.tier = t; delete c.objId;
  if (c.pat === 'poly' && c.pts) { const n = c.pts.length; c.sr = Array(n).fill(r); c.sid = Array(n).fill(null); c.st = Array(n).fill(c.tier); }
  c.ver = (c.ver || 0) + 1; c._k = null;
}
/** Đổi pattern: lớp sửa tay thì bỏ điểm tự do, dựng lại pattern mới với cùng số object và vai trò chung. */
export function setClumpPat(c, p) {
  if (c.draw) return false;
  if (c.pat === 'poly' && c.pts) { c.n = c.pts.length; ['custom', 'pts', 'sr', 'st', 'sl', 'sid', 'sya', 'orig', 'origPat', 'autoFix'].forEach(k => delete c[k]); }
  c.pat = p; c.ver = (c.ver || 0) + 1; c._k = null; return true;
}

/* ---------- Xếp tầng theo loại object trong cụm ---------- */
const idOfSlot = s => s.oid || roleItem(s.r, s.t);
/** Thống kê loại object (tầng 0) trong các lớp cs: [{ id, n (số điểm), lv (số tầng lớn nhất hiện có) }]. */
export function stackTypes(cs) {
  const m = new Map();
  for (const c of cs) { if (c.kind === 'bomb' || c.kind === 'haz' || c.kind === 'open') continue; const ss = slotsOf(c);
    const at = new Map(); ss.forEach(s => { const k = s.x.toFixed(2) + ',' + s.z.toFixed(2); at.set(k, (at.get(k) || 0) + 1); });
    ss.forEach(s => { if (s.l) return; const id = idOfSlot(s); if (!id) return; const o = m.get(id) || { id, n: 0, lv: 1 }; o.n++; o.lv = Math.max(o.lv, at.get(s.x.toFixed(2) + ',' + s.z.toFixed(2)) || 1); m.set(id, o); }); }
  return [...m.values()].sort((a, b) => b.n - a.n);
}
/** Đặt số tầng m cho mọi điểm (tầng 0) đang là object id trong các lớp cs. Lớp chưa sửa tay sẽ chuyển sang dạng điểm tự do. Không tự pushUndo. */
export function stackByType(cs, id, m) {
  let k = 0;
  for (const c of cs) { if (c.locked || c.kind === 'bomb' || c.kind === 'haz' || c.kind === 'open') continue;
    if (!slotsOf(c).some(s => !s.l && idOfSlot(s) === id)) continue; if (!c.custom) customize(c);
    const keys = slotsOf(c).filter(s => !s.l && idOfSlot(s) === id).map(s => [s.x, s.z]);
    for (const [x, z] of keys) { const i = slotsOf(c).findIndex(s => !s.l && Math.abs(s.x - x) < 1e-3 && Math.abs(s.z - z) < 1e-3); if (i >= 0) { setStack(c, slotsOf(c)[i].i, m); k++; } }
  }
  return k;
}
