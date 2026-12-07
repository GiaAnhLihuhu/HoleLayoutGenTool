// draw/tools.js — Hình học của chức năng vẽ pattern: đường, vòng, lưới, bút rải. Không đụng DOM.
// Mọi hàm trả về mảng điểm {x, z, k} trong toạ độ map; k là chỉ số dùng để chọn mục brush (xen kẽ / bàn cờ).
import { TAU, hyp } from '../core/math.js';

/** Điểm trên đường gấp khúc / cong (Catmull-Rom) qua các điểm điều khiển, cách đều pitch. */
export function lineStroke(ctrl, { closed = false, curved = false, pitch = 1, rows = 1, gap = 0 } = {}) {
  if (ctrl.length < 2) return ctrl.length ? [{ x: ctrl[0][0], z: ctrl[0][1], k: 0 }] : [];
  const P = closed ? ctrl.concat([ctrl[0]]) : ctrl;
  // lấy mẫu dày đường đi
  const path = [];
  const at = i => closed ? ctrl[(i + ctrl.length) % ctrl.length] : ctrl[Math.max(0, Math.min(ctrl.length - 1, i))];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = at(i - 1), p1 = P[i], p2 = P[i + 1], p3 = at(i + 2);
    const steps = curved ? 24 : 1;
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      if (!curved) { path.push(p1); continue; }
      const t2 = t * t, t3 = t2 * t;
      path.push([0, 1].map(d => .5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3)));
    }
  }
  path.push(P[P.length - 1]);
  // rải cách đều
  const step = pitch + gap; const out = []; let carry = 0, k = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const [x0, z0] = path[i], [x1, z1] = path[i + 1]; const L = hyp(x1 - x0, z1 - z0); if (L < 1e-6) continue;
    let d = carry; const nx = -(z1 - z0) / L, nz = (x1 - x0) / L;
    while (d <= L + 1e-6) {
      const x = x0 + (x1 - x0) * d / L, z = z0 + (z1 - z0) * d / L;
      for (let r = 0; r < rows; r++) { const o = (r - (rows - 1) / 2) * pitch; out.push({ x: x + nx * o, z: z + nz * o, k: k + r }); }
      k++; d += step;
    }
    carry = d - L;
  }
  if (closed && out.length > rows) { const f = out[0], l = out[out.length - rows]; if (hyp(f.x - l.x, f.z - l.z) < step * .6) out.splice(out.length - rows, rows); }
  return out;
}

/** Vòng tròn / đa giác đều quanh tâm; nhiều vòng đồng tâm đi ra ngoài; cung < 360° thì hở. */
export function ringStroke(c, radius, { sides = 0, arc = 360, rings = 1, pitch = 1, rot = 0 } = {}) {
  const out = []; let k = 0;
  for (let j = 0; j < rings; j++) {
    const r = radius + j * pitch; if (r < pitch * .3) { out.push({ x: c[0], z: c[1], k: k++ }); continue; }
    const a0 = rot * Math.PI / 180, span = Math.min(360, arc) * Math.PI / 180; const full = arc >= 359.9;
    let pts = [];
    if (!sides) { const n = Math.max(3, Math.floor(r * span / pitch) + (full ? 0 : 1)); for (let i = 0; i < n; i++) { const a = a0 + span * i / (full ? n : Math.max(1, n - 1)); pts.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); } }
    else {
      const vs = Array.from({ length: sides + 1 }, (_, i) => { const a = a0 + TAU * i / sides; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; });
      const per = lineStroke(vs.slice(0, sides), { closed: true, pitch });
      pts = per.map(p => [p.x, p.z]);
      if (!full) pts = pts.filter(([x, z]) => { let a = Math.atan2(z - c[1], x - c[0]) - a0; a = ((a % TAU) + TAU) % TAU; return a <= span + 1e-6; });
    }
    pts.forEach(([x, z]) => out.push({ x, z, k: k++ }));
  }
  return out;
}

/** Lưới trong khung p0–p1. kind: square | hex (so le) | checker (bàn cờ, k chẵn/lẻ) | border (chỉ viền). */
export function gridStroke(p0, p1, { kind = 'square', pitch = 1, rot = 0 } = {}) {
  const cx = (p0[0] + p1[0]) / 2, cz = (p0[1] + p1[1]) / 2, w = Math.abs(p1[0] - p0[0]), h = Math.abs(p1[1] - p0[1]);
  const dz = kind === 'hex' ? pitch * .866 : pitch;
  const nx = Math.max(1, Math.floor(w / pitch) + 1), nz = Math.max(1, Math.floor(h / dz) + 1);
  const a = rot * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a); const out = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    if (kind === 'border' && i > 0 && j > 0 && i < nx - 1 && j < nz - 1) continue;
    const off = kind === 'hex' && j % 2 ? pitch / 2 : 0; if (off && i === nx - 1) continue;
    const lx = -((nx - 1) * pitch) / 2 + i * pitch + off, lz = -((nz - 1) * dz) / 2 + j * dz;
    out.push({ x: cx + lx * ca - lz * sa, z: cz + lx * sa + lz * ca, k: kind === 'checker' ? (i + j) % 2 : out.length });
  }
  return out;
}

/** Bút rải: thêm điểm ngẫu nhiên trong bán kính, không đè lên điểm đã có (khoảng cách ≥ pitch). */
export function brushDab(c, radius, existing, { pitch = 1, density = 50, rng = Math.random } = {}) {
  const tries = Math.ceil((radius * radius) / (pitch * pitch) * 3 * density / 100) + 1; const out = [];
  const near = (x, z, arr) => arr.some(p => hyp(p.x - x, p.z - z) < pitch * .98);
  for (let i = 0; i < tries; i++) {
    const a = rng() * TAU, r = Math.sqrt(rng()) * radius; const x = c[0] + r * Math.cos(a), z = c[1] + r * Math.sin(a);
    if (near(x, z, existing) || near(x, z, out)) continue; out.push({ x, z, k: existing.length + out.length });
  }
  return out;
}

/** Bỏ điểm đè lên slot đang có trên map. slots: [{x, z, rad}] */
export function avoidOverlap(pts, slots, myRad) { return pts.filter(p => !slots.some(s => hyp(s.x - p.x, s.z - p.z) < (s.rad + myRad) * .92)); }
