// ui/overlap-fix.js — "Gỡ đè" giữ hình dạng cụm.
// Bước 1 — đè bên trong một unit (các lớp của cùng cụm): giãn đều cả unit quanh tâm (×f nhỏ nhất đủ hết đè, tối đa ×1.2),
//          nên hình giữ nguyên, chỉ thưa ra. Tầng xếp chồng đi cùng nhau. Vòng mở màn: nới bán kính từng vòng, tâm giữ ở spawn.
// Bước 2 — đè giữa các unit: dời nguyên khối từng unit (không bóp méo), tối đa 2 m; vòng mở màn, unit khoá đứng yên.
import { reeval } from '../app/generate.js';
import { pushUndo } from '../app/history.js';
import { S } from '../core/state.js';
import { TOL, findOverlaps, objectsOf } from '../sim/overlap.js';
import { customize } from './edit-object.js';
import { toast } from './toast.js';

export const FIX = { maxf: 1.2, move: 2 };   // giãn tối đa ×1.2, mỗi unit dời tối đa 2 m
const unitKey = c => c.uid != null && c.uid >= 0 ? 'u' + c.uid : 'c' + c.id;
/** Khoảng cách cần giữa a và b theo hướng (ux, uz) để vừa chạm. */
const needAlong = (a, b, ux, uz) => { const A = (a.sx + b.sx) / 2 * TOL, B = (a.sz + b.sz) / 2 * TOL; return 1 / Math.hypot(ux / A, uz / B) * 1.01; };

/** Giãn cả unit (mọi clump) quanh tâm unit một hệ số f. Clump chuyển sang dạng custom (giữ hình). */
function scaleUnit(cs, f) {
  const ux = cs.reduce((a, c) => a + c.cx, 0) / cs.length, uz = cs.reduce((a, c) => a + c.cz, 0) / cs.length;
  for (const c of cs) {
    if (c.kind === 'open' && c.rings) { c.rings.forEach(g => { g.r = +(g.r * f).toFixed(2); }); c.ver = (c.ver || 0) + 1; c._k = null; continue; }   // vòng mở màn: nới bán kính, tâm giữ ở spawn
    const was = c.custom; customize(c); if (!was) c.autoFix = true;
    c.pts = c.pts.map(([x, z]) => [+(x * f).toFixed(3), +(z * f).toFixed(3)]);
    c.cx = +(ux + (c.cx - ux) * f).toFixed(2); c.cz = +(uz + (c.cz - uz) * f).toFixed(2); c.ver = (c.ver || 0) + 1; c._k = null;
  }
}

export function fixOverlaps({ silent = false } = {}) {
  const MAXF = FIX.maxf, MAXMOVE = FIX.move;
  const L = S.L; if (!L) return 0; const before = findOverlaps(objectsOf(L)).length;
  if (!before) { if (!silent) toast('Không có object nào đè nhau'); return 0; }
  pushUndo();
  const units = new Map(); for (const c of L.clumps) { if (c.kind === 'bomb' || c.kind === 'haz') continue; const k = unitKey(c); (units.get(k) || units.set(k, []).get(k)).push(c); }
  const fixedU = k => units.get(k).some(c => c.kind === 'open' || c.locked);

  /* Bước 1: đè trong cùng unit → giãn đều */
  let scaled = 0;
  for (let pass = 0; pass < 3; pass++) {
    const objs = objectsOf(L); const fU = new Map();
    for (const [ka, kb] of findOverlaps(objs)) {
      const a = objs[ka], b = objs[kb]; const k = unitKey(a.c); if (k !== unitKey(b.c) || units.get(k).some(c => c.locked)) continue;
      const cs = units.get(k); const ux = cs.reduce((s, c) => s + c.cx, 0) / cs.length, uz = cs.reduce((s, c) => s + c.cz, 0) / cs.length;
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d < 1e-3) continue;        // trùng điểm: không giãn được
      if (Math.hypot(a.x - ux, a.z - uz) < 1e-3 && Math.hypot(b.x - ux, b.z - uz) < 1e-3) continue;
      fU.set(k, Math.max(fU.get(k) || 1, Math.min(MAXF, needAlong(a, b, dx / d, dz / d) / d)));
    }
    if (!fU.size) break;
    for (const [k, f] of fU) if (f > 1.001) { scaleUnit(units.get(k), f); scaled++; }
  }

  /* Bước 2: đè giữa các unit → dời nguyên khối */
  const objs = objectsOf(L); const keys = [...units.keys()]; const idx = new Map(keys.map((k, i) => [k, i]));
  const u = objs.map(o => idx.get(unitKey(o.c))); const bx = objs.map(o => o.x), bz = objs.map(o => o.z);
  const ox = new Float64Array(keys.length), oz = new Float64Array(keys.length); const fx = keys.map(fixedU);
  for (let it = 0; it < 400; it++) {
    objs.forEach((o, k) => { o.x = bx[k] + ox[u[k]]; o.z = bz[k] + oz[u[k]]; });
    const pairs = findOverlaps(objs).filter(([a, b]) => u[a] !== u[b]); if (!pairs.length) break;
    const mx = new Float64Array(keys.length), mz = new Float64Array(keys.length), mn = new Float64Array(keys.length);
    for (const [ka, kb] of pairs) {
      const a = objs[ka], b = objs[kb]; const ua = u[ka], ub = u[kb]; if (fx[ua] && fx[ub]) continue;
      let dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d < 1e-4) { dx = 1; dz = 0; d = 1e-4; }
      const gx = dx / d, gz = dz / d; const gap = needAlong(a, b, gx, gz) - d; if (gap <= 0) continue;
      const wa = fx[ua] ? 0 : fx[ub] ? 1 : .5, wb = 1 - wa;
      mx[ua] -= gx * gap * wa; mz[ua] -= gz * gap * wa; mn[ua]++; mx[ub] += gx * gap * wb; mz[ub] += gz * gap * wb; mn[ub]++;
    }
    // mỗi unit đi theo trung bình các lực đẩy (một khối), nhân .6 cho êm
    // mỗi unit dời theo trung bình lực đẩy, nửa bước cho êm; tổng quãng dời mỗi unit không quá MAXMOVE (thà còn đè ít hơn là chạy xa)
    for (let i = 0; i < keys.length; i++) if (mn[i]) { ox[i] += mx[i] / mn[i] * .5; oz[i] += mz[i] / mn[i] * .5; const m = Math.hypot(ox[i], oz[i]); if (m > MAXMOVE) { ox[i] *= MAXMOVE / m; oz[i] *= MAXMOVE / m; } }
  }
  let movedU = 0;
  keys.forEach((k, i) => { if (Math.abs(ox[i]) < .005 && Math.abs(oz[i]) < .005) return; movedU++;
    for (const c of units.get(k)) { c.cx = +(c.cx + ox[i]).toFixed(2); c.cz = +(c.cz + oz[i]).toFixed(2); c.ax = c.cx; c.az = c.cz; } });

  const after = findOverlaps(objectsOf(L)).length; reeval(true);
  if (!silent) toast(`Gỡ đè: ${before} → ${after} cặp đè · giãn ${scaled} cụm, dời ${movedU} cụm (giữ nguyên hình)`);
  return after;
}
