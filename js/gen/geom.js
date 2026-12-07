// gen/geom.js — Hình học cơ bản: polyline, lấy mẫu điểm, đa giác đều, sao, tim, lưới.
import { PI, TAU, clamp, hyp } from '../core/math.js';

export function polyLen(P, closed) { let L = 0; for (let i = 0; i < P.length - (closed ? 0 : 1); i++) { const a = P[i], b = P[(i + 1) % P.length]; L += hyp(b[0] - a[0], b[1] - a[1]) } return L }
export function sampleP(P, n, closed) {
  if (n <= 0) return []; const L = polyLen(P, closed); const step = closed ? L / n : (n > 1 ? L / (n - 1) : 0); const out = [];
  let seg = 0, acc = 0, segL = 0; const segs = [];
  for (let i = 0; i < P.length - (closed ? 0 : 1); i++) { const a = P[i], b = P[(i + 1) % P.length]; segs.push([a, b, hyp(b[0] - a[0], b[1] - a[1])]) }
  for (let k = 0; k < n; k++) {
    let d = k * step; seg = 0; acc = 0;
    while (seg < segs.length - 1 && acc + segs[seg][2] < d) { acc += segs[seg][2]; seg++ }
    const [a, b, l] = segs[seg]; const f = l ? clamp((d - acc) / l, 0, 1) : 0; out.push({ x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f })
  }
  return out;
}
export const circ = (r, n, a0 = 0, arc = TAU, closed = true) => Array.from({ length: n }, (_, i) => { const a = a0 + arc * (closed ? i / n : (n > 1 ? i / (n - 1) : 0)); return { x: r * Math.cos(a), z: r * Math.sin(a) } });
export const regPoly = (m, r, a0 = PI / 2) => Array.from({ length: m }, (_, i) => [r * Math.cos(a0 + TAU * i / m), r * Math.sin(a0 + TAU * i / m)]);
export function starPoly(R, r, m = 5) { const P = []; for (let i = 0; i < 2 * m; i++) { const a = PI / 2 + PI * i / m, q = i % 2 ? r : R; P.push([q * Math.cos(a), q * Math.sin(a)]) } return P }
export function heartPoly() { const P = []; for (let i = 0; i < 120; i++) { const t = TAU * i / 120; P.push([16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)]) } return P }
export const scaleP = (P, k) => P.map(([x, z]) => [x * k, z * k]);
export function gridPts(n, p, cols, cut) {
  cols = cols || Math.max(2, Math.ceil(Math.sqrt(n) * 1.15)); let rows = Math.ceil(n / cols);
  const out = []; let need = n;
  const hole = (i, j, R2, C2) => cut && R2 >= 4 && C2 >= 4 && Math.abs(i - (R2 - 1) / 2) < 1 && Math.abs(j - (C2 - 1) / 2) < 1;
  if (cut) { while (true) { let c = 0; for (let i = 0; i < rows; i++)for (let j = 0; j < cols; j++)if (!hole(i, j, rows, cols)) c++; if (c >= n) break; rows++ } }
  for (let i = 0; i < rows && need > 0; i++) {
    const inRow = []; for (let j = 0; j < cols; j++)if (!hole(i, j, rows, cols)) inRow.push(j);
    const take = Math.min(need, inRow.length); const off = (cols - 1) / 2, shift = take < inRow.length ? (inRow.length - take) / 2 : 0;
    for (let q = 0; q < take; q++)out.push({ x: (inRow[q] + shift - off) * p, z: ((rows - 1) / 2 - i) * p }); need -= take
  }
  return out;
}
