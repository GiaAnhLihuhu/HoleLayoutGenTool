// ui/transform.js — Gộp cụm và phóng to / thu nhỏ cụm (số object tự tăng / giảm theo kích thước).
import { reeval } from '../app/generate.js';
import { pushUndo } from '../app/history.js';
import { TAU } from '../core/math.js';
import { FP, S } from '../core/state.js';
import { slotsOf } from '../gen/patterns.js';
import { regenDrawn } from './draw-mode.js';
import { toast } from './toast.js';

const unitOf = c => c.uid != null && c.uid >= 0 ? c.uid : 'c' + c.id;
/** Các pattern rải trên đường viền (số object tỉ lệ với kích thước); còn lại là pattern lấp diện tích (tỉ lệ với bình phương). */
const PERIM = new Set(['ring', 'dring', 'ringR', 'polyR', 'frameR', 'diamondR', 'triR', 'frame', 'arc', 'line', 'lanes', 'spiral', 'raysR', 'sunburst']);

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

/* ---------- Kéo giãn theo một chiều (kéo cạnh khung chọn) ----------
 * Mọi pattern: lấy object thật của lớp (toạ độ thế giới), co giãn quanh điểm neo (cạnh đối diện) theo fx, fz rồi rải lại
 * với đúng khoảng cách cũ, nên số object tự tăng / giảm theo kích thước mới.
 *  - Pattern viền (vòng, khung, đường…): kéo giãn đường viền rồi rải lại dọc đường.
 *  - Pattern lấp diện tích: hình được kéo giãn làm khuôn, lấp lưới lục giác cùng bước.
 * Vai trò / object riêng / tầng / hướng của mỗi điểm mới lấy theo điểm gốc gần nhất. Lớp chuyển sang dạng điểm tự do. */
const CLOSED = new Set(['ring', 'ringR', 'polyR', 'frameR', 'diamondR', 'triR', 'frame', 'star', 'heart']);
const PATH = new Set([...CLOSED, 'arc', 'line', 'spiral']);
const SQUARE = new Set(['grid', 'rows', 'bricks', 'lanes', 'striped', 'checker', 'cross']);
const med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 1; };
export function stretchUnits(cs, fx, fz, ax, az) {
  cs = cs.filter(c => !c.locked && !['bomb', 'haz', 'open'].includes(c.kind)); if (!cs.length) { toast('Không có cụm nào kéo giãn được (cụm khoá / vòng mở màn)'); return; }
  pushUndo(); let before = 0, after = 0;
  for (const c of cs) {
    before += c.n | 0;
    if (c.draw) {                                           // cụm vẽ tay: giãn điểm điều khiển rồi vẽ lại
      c.draw.ctrl = c.draw.ctrl.map(([x, z]) => [ax + (x - ax) * fx, az + (z - az) * fz]); c.cx = ax + (c.cx - ax) * fx; c.cz = az + (c.cz - az) * fz; regenDrawn(c); after += c.n | 0; continue;
    }
    const ss = slotsOf(c); if (!ss.length) continue;
    const base = ss.filter(s => !s.l);                                // tầng 0 làm khung; tầng trên chép theo điểm gần nhất
    const M = (x, z) => [ax + (x - ax) * fx, az + (z - az) * fz];
    const inv = (x, z) => [ax + (x - ax) / fx, az + (z - az) / fz];
    const nn = base.map((s, i) => { let d = 1e9; base.forEach((o, j) => { if (j !== i) d = Math.min(d, Math.hypot(o.x - s.x, o.z - s.z)); }); return d; });
    const p = Math.max(.3, med(nn.filter(d => d < 1e8)) || FP(c.tier));
    const nearest = (x, z) => { let b = base[0], bd = 1e9; for (const s of base) { const d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < bd) { bd = d; b = s; } } return [b, Math.sqrt(bd)]; };
    let out = [];
    const isPath = PATH.has(c.origPat || c.pat) && base.length > 2;
    if (isPath) {
      const closed = CLOSED.has(c.origPat || c.pat); const P = base.map(s => M(s.x, s.z)); if (closed) P.push(P[0]);
      let L = 0; const seg = []; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); seg.push(d); L += d; }
      const k = Math.max(2, Math.round(L / p) + (closed ? 0 : 1)); const step = closed ? L / k : L / (k - 1);
      for (let j = 0; j < k; j++) { let t = j * step, i = 0; while (i < seg.length - 1 && t > seg[i]) { t -= seg[i]; i++; } const u = seg[i] ? Math.min(1, t / seg[i]) : 0;
        out.push([P[i][0] + (P[i + 1][0] - P[i][0]) * u, P[i][1] + (P[i + 1][1] - P[i][1]) * u]); }
    } else {
      const xs = base.map(s => M(s.x, s.z)); const x0 = Math.min(...xs.map(q => q[0])) - p, x1 = Math.max(...xs.map(q => q[0])) + p, z0 = Math.min(...xs.map(q => q[1])) - p, z1 = Math.max(...xs.map(q => q[1])) + p;
      const sq = SQUARE.has(c.origPat || c.pat); const hz = sq ? p : p * .866; let row = 0;   // lưới vuông cho pattern lưới / hàng, lục giác cho còn lại
      const o0 = M(base[0].x, base[0].z); const sx0 = x0 + ((o0[0] - x0) % p), sz0 = z0 + ((o0[1] - z0) % hz);
      for (let z = sz0; z <= z1; z += hz, row++) for (let x = sx0 + (sq ? 0 : (row & 1) * p / 2); x <= x1; x += p) {
        const [ix, iz] = inv(x, z); const [, d] = nearest(ix, iz); if (d <= p * .62) out.push([x, z]);
      }
      if (!out.length) out = xs;
    }
    // dựng lại lớp dạng điểm tự do, giữ vai trò / object / tầng / hướng theo điểm gốc gần nhất
    const ncx = ax + (c.cx - ax) * fx, ncz = az + (c.cz - az) * fz; const r = -(c.rot || 0) * Math.PI / 180, ca = Math.cos(r), sa = Math.sin(r);
    const pts = [], sr = [], st = [], sl = [], sid = [], sya = [];
    for (const [x, z] of out) {
      const [ix, iz] = inv(x, z); const [b0] = nearest(ix, iz); const stack = ss.filter(s => Math.abs(s.x - b0.x) < 1e-3 && Math.abs(s.z - b0.z) < 1e-3);
      const lx = x - ncx, lz = z - ncz; const px = +(lx * ca - lz * sa).toFixed(3), pz = +(lx * sa + lz * ca).toFixed(3);
      for (const s of stack) { pts.push([px, pz]); sr.push(s.r); st.push(s.t); sl.push(s.l || 0); sid.push(s.oid || null); sya.push(((s.ya || 0) - (c.oya || 0) + 360) % 360); }
    }
    if (!c.custom) { c.orig = JSON.stringify(c); c.origPat = c.pat; }
    Object.assign(c, { cx: +ncx.toFixed(2), cz: +ncz.toFixed(2), ax: +ncx.toFixed(2), az: +ncz.toFixed(2), pat: 'poly', pts, sr, st, sl, sid, sya, n: pts.length, custom: true, autoFix: true, ops: [] });
    delete c.wrap; delete c.alt; delete c.rings; c.ver = (c.ver || 0) + 1; c._k = null; after += c.n;
  }
  reeval(true); toast(`Kéo giãn ${fx !== 1 ? 'ngang ×' + fx.toFixed(2) : ''}${fz !== 1 ? ' dọc ×' + fz.toFixed(2) : ''}: ${before} → ${after} object`);
}
