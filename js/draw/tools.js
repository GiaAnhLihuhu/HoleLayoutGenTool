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

/** Lưới trong khung p0–p1. kind: square | hex (so le) | checker (bàn cờ: k = i + j, chẵn/lẻ là 2 màu, lặp n mục theo đường chéo) | border (chỉ viền). */
export function gridStroke(p0, p1, { kind = 'square', pitch = 1, rot = 0 } = {}) {
  const cx = (p0[0] + p1[0]) / 2, cz = (p0[1] + p1[1]) / 2, w = Math.abs(p1[0] - p0[0]), h = Math.abs(p1[1] - p0[1]);
  const dz = kind === 'hex' ? pitch * .866 : pitch;
  const nx = Math.max(1, Math.floor(w / pitch) + 1), nz = Math.max(1, Math.floor(h / dz) + 1);
  const a = rot * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a); const out = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    if (kind === 'border' && i > 0 && j > 0 && i < nx - 1 && j < nz - 1) continue;
    const off = kind === 'hex' && j % 2 ? pitch / 2 : 0; if (off && i === nx - 1) continue;
    const lx = -((nx - 1) * pitch) / 2 + i * pitch + off, lz = -((nz - 1) * dz) / 2 + j * dz;
    out.push({ x: cx + lx * ca - lz * sa, z: cz + lx * sa + lz * ca, k: kind === 'checker' ? i + j : out.length });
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

/** Bút rải theo nét: rải object dọc đường bút đi qua, lệch ngang ngẫu nhiên trong ± width.
 *  count > 0: đúng số lượng (nếu còn chỗ); count = 0: tự tính theo mật độ. Cùng seed → cùng kết quả (vẽ lại / scale được). */
export function brushPath(path, { count = 0, width = 2, pitch = 1, density = 50, seed = 1, existing = [] } = {}) {
  if (!path.length) return [];
  let s0 = seed >>> 0 || 1; const rng = () => { s0 = (s0 + 0x6D2B79F5) >>> 0; let t = s0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const seg = []; let L = 0;
  for (let i = 0; i < path.length - 1; i++) { const l = hyp(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]); if (l > 1e-6) { seg.push([path[i], path[i + 1], L, l]); L += l; } }
  const at = d => { if (!seg.length) return [path[0][0], path[0][1], 1, 0]; const s = seg.find(q => d <= q[2] + q[3]) || seg[seg.length - 1]; const t = Math.min(1, (d - s[2]) / s[3]); const dx = (s[1][0] - s[0][0]) / s[3], dz = (s[1][1] - s[0][1]) / s[3]; return [s[0][0] + (s[1][0] - s[0][0]) * t, s[0][1] + (s[1][1] - s[0][1]) * t, dx, dz]; };
  const n = count > 0 ? count : Math.max(1, Math.round((Math.max(L, pitch) * Math.max(width * 2, pitch)) / (pitch * pitch) * .9 * density / 100));
  const out = []; const all = existing.slice();
  for (let i = 0; i < n; i++) {
    const d = L * (n === 1 ? .5 : i / (n - 1));
    for (let tr = 0; tr < 12; tr++) {
      const [x0, z0, dx, dz] = at(Math.max(0, Math.min(L, d + (tr ? (rng() - .5) * pitch * 1.5 : 0))));
      const off = (rng() * 2 - 1) * width; const x = x0 - dz * off, z = z0 + dx * off;
      if (all.some(p => hyp(p.x - x, p.z - z) < pitch * .98)) continue;
      const q = { x, z, k: out.length }; out.push(q); all.push(q); break;
    }
  }
  return out;
}

/** Bút vẽ tự do: object nối nhau dọc đường bút (như tool Đường nhưng vẽ tay), rows hàng song song, jitter = độ lộn xộn 0–1. */
export function freeStroke(path, { rows = 1, pitch = 1, jitter = 0, seed = 1 } = {}) {
  if (!path.length) return [];
  // làm mượt nét tay: bỏ điểm sát nhau, trung bình trượt 3 điểm
  const P = [path[0]]; for (const q of path) { const l = P[P.length - 1]; if (hyp(q[0] - l[0], q[1] - l[1]) >= pitch * .35) P.push(q); }
  if (P.length > 2) for (let k = 0; k < 2; k++) for (let i = 1; i < P.length - 1; i++) P[i] = [(P[i - 1][0] + P[i][0] * 2 + P[i + 1][0]) / 4, (P[i - 1][1] + P[i][1] * 2 + P[i + 1][1]) / 4];
  const out = lineStroke(P.length > 1 ? P : [P[0], [P[0][0] + .01, P[0][1]]], { pitch, rows: Math.max(1, rows | 0) });
  if (jitter > 0) { let s0 = seed >>> 0 || 1; const rng = () => { s0 = (Math.imul(s0, 1664525) + 1013904223) >>> 0; return s0 / 4294967296; };
    out.forEach(q => { q.x += (rng() - .5) * pitch * jitter * .6; q.z += (rng() - .5) * pitch * jitter * .6; }); }
  return out;
}

/** Khung chữ nhật / vuông từ 2 góc đối nhau: object rải đều trên 4 cạnh, luôn có object ở 4 góc, mỗi cạnh chia đều theo bước.
 *  rows > 1: thêm các khung lồng vào trong, cách nhau một bước. */
export function rectStroke(p0, p1, { rows = 1, pitch = 1 } = {}) {
  const out = []; let k = 0;
  for (let j = 0; j < rows; j++) {
    const ins = j * pitch; const x0 = Math.min(p0[0], p1[0]) + ins, x1 = Math.max(p0[0], p1[0]) - ins, z0 = Math.min(p0[1], p1[1]) + ins, z1 = Math.max(p0[1], p1[1]) - ins;
    if (x1 - x0 < pitch * .5 || z1 - z0 < pitch * .5) { if (x1 >= x0 && z1 >= z0) out.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, k: k++ }); break; }
    const C = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    for (let s = 0; s < 4; s++) { const a = C[s], b = C[(s + 1) % 4]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const n = Math.max(1, Math.round(L / pitch));
      for (let i = 0; i < n; i++) out.push({ x: a[0] + (b[0] - a[0]) * i / n, z: a[1] + (b[1] - a[1]) * i / n, k: k++ }); }
  }
  return out;
}

/** Khung tam giác trong hộp p0–p1 (đỉnh ở cạnh trên, đáy ở cạnh dưới): object rải đều 3 cạnh, luôn có object ở 3 đỉnh.
 *  rows > 1: thêm các tam giác lồng vào trong (thu về tâm nội tiếp, mỗi hàng cách nhau một bước). */
export function triStroke(p0, p1, { rows = 1, pitch = 1 } = {}) {
  const x0 = Math.min(p0[0], p1[0]), x1 = Math.max(p0[0], p1[0]), z0 = Math.min(p0[1], p1[1]), z1 = Math.max(p0[1], p1[1]);
  const A = [(x0 + x1) / 2, z1], B = [x0, z0], C = [x1, z0];
  const a = Math.hypot(B[0] - C[0], B[1] - C[1]), b = Math.hypot(A[0] - C[0], A[1] - C[1]), c = Math.hypot(A[0] - B[0], A[1] - B[1]); const per = a + b + c || 1;
  const I = [(a * A[0] + b * B[0] + c * C[0]) / per, (a * A[1] + b * B[1] + c * C[1]) / per]; const area = Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])) / 2; const rin = 2 * area / per;
  const out = []; let k = 0;
  for (let j = 0; j < rows; j++) {
    const f = rin > 0 ? (rin - j * pitch) / rin : 0; if (f <= 0) break;
    const P = [A, B, C].map(q => [I[0] + (q[0] - I[0]) * f, I[1] + (q[1] - I[1]) * f]);
    if (rin * f < pitch * .5) { out.push({ x: I[0], z: I[1], k: k++ }); break; }
    for (let s = 0; s < 3; s++) { const u = P[s], v = P[(s + 1) % 3]; const L = Math.hypot(v[0] - u[0], v[1] - u[1]); const n = Math.max(1, Math.round(L / pitch));
      for (let i = 0; i < n; i++) out.push({ x: u[0] + (v[0] - u[0]) * i / n, z: u[1] + (v[1] - u[1]) * i / n, k: k++ }); }
  }
  return out;
}
