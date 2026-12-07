// ui/transform.js — Gộp cụm và phóng to / thu nhỏ cụm (số object tự tăng / giảm theo kích thước).
import { reeval } from '../app/generate.js';
import { pushUndo } from '../app/history.js';
import { TAU } from '../core/math.js';
import { FP, S } from '../core/state.js';
import { regenDrawn } from './draw-mode.js';
import { toast } from './toast.js';

const unitOf = c => c.uid != null && c.uid >= 0 ? c.uid : 'c' + c.id;
/** Các pattern rải trên đường viền (số object tỉ lệ với kích thước); còn lại là pattern lấp diện tích (tỉ lệ với bình phương). */
const PERIM = new Set(['ring', 'dring', 'ringR', 'polyR', 'frameR', 'diamondR', 'frame', 'arc', 'line', 'lanes', 'spiral', 'raysR', 'sunburst']);

/** Gộp các unit đang chọn thành một unit (chung uid). Các lớp giữ nguyên vị trí. */
export function mergeUnits(cs) {
  cs = cs.filter(c => !['open', 'bomb', 'haz'].includes(c.kind));
  const us = [...new Set(cs.map(unitOf))]; if (us.length < 2) { toast('Chọn ít nhất 2 cụm để gộp (Shift + bấm)'); return; }
  pushUndo(); const uid = Math.max(0, ...S.L.clumps.map(c => c.uid | 0)) + 1;
  S.L.clumps.forEach(c => { if (us.includes(unitOf(c))) { c.uid = uid; c.utype = c.utype || 'merged'; } });
  S.sel = new Set(S.L.clumps.filter(c => c.uid === uid).map(c => c.id)); reeval(true);
  toast(`Đã gộp ${us.length} cụm thành 1`);
}

/** Phóng to / thu nhỏ cả unit quanh tâm unit theo hệ số f. Khoảng cách giữa các object giữ nguyên, nên số object tăng / giảm theo. */
export function growUnits(cs, f) {
  const all = cs; cs = cs.filter(c => !c.locked && c.kind !== 'bomb' && c.kind !== 'haz'); if (!cs.length) { if (all.length) toast('Cụm đang khoá (L để mở khoá)'); return; }
  pushUndo(); const g = new Map(); cs.forEach(c => { const k = unitOf(c); if (!g.has(k)) g.set(k, S.L.clumps.filter(o => unitOf(o) === k && !o.locked)); });
  let before = 0, after = 0;
  for (const mem of g.values()) {
    const ux = mem.reduce((a, c) => a + c.cx, 0) / mem.length, uz = mem.reduce((a, c) => a + c.cz, 0) / mem.length;
    for (const c of mem) {
      before += c.n | 0;
      if (c.kind === 'open' && c.rings) {                                   // vòng mở màn: giữ tâm ở spawn, nới bán kính từng vòng
        c.rings.forEach(r => { r.r = +(r.r * f).toFixed(2); r.n = Math.max(3, Math.round(TAU * r.r / (FP(r.t) * 1.05))); }); c.n = c.rings.reduce((a, r) => a + r.n, 0);
      } else {
        c.cx = +(ux + (c.cx - ux) * f).toFixed(2); c.cz = +(uz + (c.cz - uz) * f).toFixed(2); c.ax = c.cx; c.az = c.cz;
        if (c.draw) {                                           // cụm vẽ tay: phóng điểm điều khiển rồi vẽ lại
          c.draw.ctrl = c.draw.ctrl.map(([x, z]) => [ux + (x - ux) * f, uz + (z - uz) * f]);
          regenDrawn(c);
        } else if (c.pat === 'poly') { c.pts = c.pts.map(([x, z]) => [+(x * f).toFixed(3), +(z * f).toFixed(3)]); c.ver = (c.ver || 0) + 1; }
        else {
          if (c.r) c.r = +(c.r * f).toFixed(2); if (c.hx) c.hx *= f; if (c.hz) c.hz *= f;
          const k = PERIM.has(c.pat) ? f : f * f; if (!(c.n === 1 && !c.r)) c.n = Math.max(1, Math.round(c.n * k));
        }
      }
      c._k = null; after += c.n | 0;
    }
  }
  reeval(true); toast(`${f > 1 ? 'Phóng to' : 'Thu nhỏ'} cụm: ${before} → ${after} object`);
}
