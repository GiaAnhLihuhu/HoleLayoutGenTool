// sim/overlap.js — Kiểm tra object đè nhau như khi import vào Unity (mỗi object một hình elip theo kích thước collider thật, xoay theo hướng ya).
// Kích thước lấy từ data/shape-unity.json (sx, sz đo trong Unity); thiếu thì dùng fp của catalog. Không đụng DOM.
import { S } from '../core/state.js';
import { slotsOf } from '../gen/patterns.js';
import { fillerId } from '../data/catalog.js';

export const TOL = .97;
export const MIN_DEPTH = .05;  // lấn < 5 cm coi như vừa chạm, không tính là đè  // cho phép lấn mép 3%; đã đối chiếu Physics.ComputePenetration trong Unity
const roleId = (r, t) => { const B = S.brief; if (!B) return null; if (r === 'F') return fillerId(B, t); const o = r[0] === 'G' ? B.goals[+r.slice(1) - 1] : r[0] === 'S' ? B.sup[+r.slice(1) - 1] : null; return o?.id || null; };
export function dimsOf(id) { const sh = S.shape?.[id]; if (sh && sh.sx) return [sh.sx, sh.sz]; const o = S.byId.get(id); const f = o?.fp || 1; return [f, f]; }

/** Mọi object trên map kèm kích thước: {x, z, l, sx, sz, c, i, id} */
export function objectsOf(L) {
  const out = [];
  for (const c of L.clumps) { if (c.kind === 'bomb' || c.kind === 'haz') continue;
    for (const s of slotsOf(c)) { const id = s.oid || roleId(s.r, s.t); const [sx, sz] = dimsOf(id); out.push({ x: s.x, z: s.z, l: s.l || 0, sx, sz, ya: s.ya || 0, c, i: s.i, id }); } }
  return out;
}
/** Bán kính elip của object o theo hướng (ux, uz) trên mặt đất, có tính hướng xoay ya (Unity: theo chiều kim đồng hồ). */
export function reach(o, ux, uz) { const t = (o.ya || 0) * Math.PI / 180, ax = Math.cos(t), az = -Math.sin(t); const p = ux * ax + uz * az, q = -ux * az + uz * ax; return 1 / Math.hypot(p / (o.sx / 2), q / (o.sz / 2)); }
/** Khoảng cách tâm cần có để a, b vừa chạm theo hướng (ux, uz). */
export const needAlong = (a, b, ux, uz) => (reach(a, ux, uz) + reach(b, ux, uz)) * TOL;
/** Mức đè của cặp a, b: < 1 là đè (1 = vừa chạm, theo elip có tính dung sai TOL). */
export const sepOf = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d < 1e-6) return 0; return d / needAlong(a, b, dx / d, dz / d); };
/** Danh sách cặp đè nhau (cùng tầng). Dùng lưới băm 8 m cho nhanh. */
export function findOverlaps(objs) {
  const cs = 8, H = new Map(), key = (i, j) => i + ',' + j; const pairs = [];
  objs.forEach((o, k) => { const kk = key(Math.floor(o.x / cs), Math.floor(o.z / cs)); (H.get(kk) || H.set(kk, []).get(kk)).push(k); });
  objs.forEach((a, ka) => { const gi = Math.floor(a.x / cs), gj = Math.floor(a.z / cs);
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) for (const kb of H.get(key(gi + di, gj + dj)) || []) {
      if (kb <= ka) continue; const b = objs[kb]; if (a.l !== b.l) continue; const s = sepOf(a, b); if (s >= 1) continue; const d = Math.hypot(a.x - b.x, a.z - b.z); if (s > 0 && d / s - d < MIN_DEPTH) continue; pairs.push([ka, kb, s]); } });
  return pairs;
}
export function overlapCount(L) { return L ? findOverlaps(objectsOf(L)).length : 0; }
