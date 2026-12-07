// ui/overlap-fix.js — "Gỡ đè": đẩy các object đè nhau ra cho vừa chạm, giữ vị trí gần nhất có thể.
// Cụm có object bị dời chuyển sang dạng sửa tay (custom). Vòng mở màn đứng yên, object kia dời thay.
import { reeval } from '../app/generate.js';
import { pushUndo } from '../app/history.js';
import { rad } from '../core/math.js';
import { S } from '../core/state.js';
import { TOL, findOverlaps, objectsOf } from '../sim/overlap.js';
import { customize } from './edit-object.js';
import { toast } from './toast.js';

export function fixOverlaps({ silent = false } = {}) {
  const L = S.L; if (!L) return 0; const objs = objectsOf(L); const before = findOverlaps(objs).length;
  if (!before) { if (!silent) toast('Không có object nào đè nhau'); return 0; }
  pushUndo(); const fixed = o => o.c.kind === 'open'; const moved = new Set();
  for (let it = 0; it < 150; it++) {
    const pairs = findOverlaps(objs); if (!pairs.length) break;
    for (const [ka, kb] of pairs) {
      const a = objs[ka], b = objs[kb]; let dx = b.x - a.x, dz = b.z - a.z; let d = Math.hypot(dx, dz);
      if (d < 1e-4) { const ang = (ka * 7 + kb * 13) % 360 * Math.PI / 180; dx = Math.cos(ang); dz = Math.sin(ang); d = 1e-4; }
      const ux = dx / d, uz = dz / d; const A = (a.sx + b.sx) / 2 * TOL, B = (a.sz + b.sz) / 2 * TOL;
      const need = 1 / Math.hypot(ux / A, uz / B) * 1.01; const gap = need - d; if (gap <= 0) continue;
      const fa = fixed(a), fb = fixed(b); if (fa && fb) continue;
      const wa = fa ? 0 : fb ? 1 : .5, wb = 1 - wa;
      a.x -= ux * gap * wa; a.z -= uz * gap * wa; b.x += ux * gap * wb; b.z += uz * gap * wb;
      if (wa) moved.add(ka); if (wb) moved.add(kb);
    }
  }
  const byC = new Map(); moved.forEach(k => { const o = objs[k]; (byC.get(o.c) || byC.set(o.c, []).get(o.c)).push(o); });
  for (const [c, os] of byC) {
    const was = c.custom; customize(c); if (!was) c.autoFix = true; const r = -rad(c.rot || 0), ca = Math.cos(r), sa = Math.sin(r);
    for (const o of os) { const dx = o.x - c.cx, dz = o.z - c.cz; if (c.pts[o.i]) c.pts[o.i] = [+(dx * ca - dz * sa).toFixed(3), +(dx * sa + dz * ca).toFixed(3)]; }
    c.ver = (c.ver || 0) + 1; c._k = null;
  }
  const after = findOverlaps(objectsOf(L)).length; reeval(true);
  if (!silent) toast(`Gỡ đè: ${before} → ${after} cặp đè · dời ${moved.size} object trong ${byC.size} cụm`);
  return after;
}
