// gen/patterns.js — Bộ sinh pattern (PAT) và chuyển pattern thành slot (slotsOf, radOf).
import { PI, TAU, clamp, hyp, rad } from '../core/math.js';
import { hash, mulberry } from '../core/rng.js';
import { FP, S } from '../core/state.js';
import { circ, gridPts, heartPoly, polyLen, regPoly, sampleP, scaleP, starPoly } from './geom.js';

export const PAT = {
  ring(n, p, c) {
    const cut = c.ops.includes('cut');
    if (c.ops.includes('morph')) { const r = Math.max(p, n * p / 6); const P = regPoly(6, r); return cut ? sampleP(P.slice(0, 5), n, false) : sampleP(P, n, true) }
    const arc = cut ? 1.5 * PI : TAU; const r = Math.max(p * .8, n * p / arc); return circ(r, n, cut ? PI * 1.25 : 0, arc, !cut)
  },
  dring(n, p, c) {
    const n1 = Math.round(n * .42), n2 = n - n1; const r1 = Math.max(p * .8, n1 * p / TAU), r2 = Math.max(r1 + p, n2 * p / TAU);
    if (c.ops.includes('morph')) { return sampleP(regPoly(6, r1 * 1.1), n1, true).concat(sampleP(regPoly(6, r2 * 1.1, PI / 2 + PI / 6), n2, true)) }
    return circ(r1, n1).concat(circ(r2, n2, PI / n2))
  },
  conc(n, p) {
    const k = n < 30 ? 2 : n < 80 ? 3 : 4; const r = []; for (let i = 0; i < k; i++)r.push(p * 1.2 + i * 1.2 * p); const tot = r.reduce((a, b) => a + b, 0);
    let left = n, out = []; r.forEach((ri, i) => { const m = i === k - 1 ? left : Math.round(n * ri / tot); left -= m; out = out.concat(circ(ri, Math.max(0, m), i * .3)) }); return out
  },
  grid(n, p, c) { return gridPts(n, p, 0, c.ops.includes('cut')) },
  checker(n, p) {
    const cols = Math.max(3, Math.ceil(Math.sqrt(2 * n * 1.2))); const out = []; let a = 0, b = 0;
    for (let i = 0; a < n || b < n; i++) { for (let j = 0; j < cols; j++) { const ev = (i + j) % 2 === 0; if (ev && a < n) { out.push({ x: j * p, z: -i * p }); a++ } else if (!ev && b < n) { out.push({ x: j * p, z: -i * p, a: 1 }); b++ } } if (i > 400) break }
    const mx = Math.max(...out.map(q => q.x)) / 2, mz = Math.min(...out.map(q => q.z)) / 2; return out.map(q => ({ ...q, x: q.x - mx, z: q.z - mz }))
  },
  rows(n, p) {
    const k = clamp(Math.round(Math.sqrt(n / 5)), 2, 6); const m = Math.ceil(n / k); const out = []; let left = n;
    for (let i = 0; i < k && left > 0; i++) { const c = Math.min(m, left); for (let j = 0; j < c; j++)out.push({ x: (j - (c - 1) / 2) * p, z: ((k - 1) / 2 - i) * 1.7 * p }); left -= c } return out
  },
  diag(n, p) {
    const k = n < 20 ? 2 : n < 50 ? 3 : 4; const per = Math.ceil(n / k); const out = []; let left = n; const u = [Math.SQRT1_2, Math.SQRT1_2], v = [-Math.SQRT1_2, Math.SQRT1_2];
    for (let i = 0; i < k && left > 0; i++) { const c = Math.min(per, left); const o = (i - (k - 1) / 2) * 2 * p; for (let j = 0; j < c; j++) { const t = (j - (c - 1) / 2) * p; out.push({ x: u[0] * t + v[0] * o, z: u[1] * t + v[1] * o }) } left -= c } return out
  },
  tri(n, p, c) {
    const out = [];
    if (c.ops.includes('morph')) { const h = Math.ceil((n + 1) / 2); for (let i = 0; i < n; i++) { const k = Math.ceil(i / 2) * (i % 2 ? 1 : -1); out.push({ x: k * p * .7, z: -Math.abs(k) * p * .8 + h * p * .4 }) } return out }
    let left = n; for (let i = 1; left > 0; i++) { const c2 = Math.min(i, left); for (let j = 0; j < c2; j++)out.push({ x: (j - (c2 - 1) / 2) * p, z: -i * p * .87 }); left -= c2 }
    const cz = out.reduce((a, q) => a + q.z, 0) / out.length; return out.map(q => ({ x: q.x, z: q.z - cz }))
  },
  arc(n, p) {
    if (n <= 40) { const A = rad(150); const r = Math.max(p * 1.5, n * p / A); return circ(r, n, PI / 2 - A / 2, A, false).map(q => ({ x: q.x, z: q.z - r * .8 })) }
    const L = n * p * .85, lam = Math.max(6 * p, L / 2); return Array.from({ length: n }, (_, i) => { const x = -L / 2 + L * i / (n - 1); return { x, z: 1.5 * p * Math.sin(TAU * x / lam) } })
  },
  frame(n, p, c) {
    const gate = c.ops.includes('cut') ? 3 : 0; const per = (n + gate) * p; const H = per / (2 * 2.4), W = 1.4 * H;
    const P = [[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]]; let pts = sampleP(P, n + gate, true);
    if (gate) { pts.sort((a, b) => (b.z - a.z) || Math.abs(a.x) - Math.abs(b.x)); const top = pts.filter(q => q.z > H / 2 - 1e-6).sort((a, b) => Math.abs(a.x) - Math.abs(b.x)).slice(0, gate); pts = pts.filter(q => !top.includes(q)) }
    return pts.slice(0, n)
  },
  spiral(n, p) { const b = 1.2 * p / TAU; let th = 0; const out = []; for (let i = 0; i < n; i++) { const r = p + b * th; out.push({ x: r * Math.cos(th), z: r * Math.sin(th) }); th += p / r } return out },
  clusters(n, p) {
    const g = Math.max(1, Math.round(n / 3.5)); const sizes = Array(g).fill(Math.floor(n / g)); for (let i = 0; i < n - sizes.reduce((a, b) => a + b, 0); i++)sizes[i % g]++;
    const Rr = Math.max(3 * p, g * 4.4 * p / TAU); const out = [];
    sizes.forEach((s, i) => {
      const a = TAU * i / g + PI / 2; const cx = Rr * Math.cos(a), cz = Rr * Math.sin(a);
      const loc = s <= 3 ? [[0, .58], [-.5, -.29], [.5, -.29]] : s === 4 ? [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]] : circ(.6 * s / TAU * TAU / PI, s).map(q => [q.x, q.z]);
      loc.slice(0, s).forEach(([x, z]) => { const ca = Math.cos(a), sa = Math.sin(a); out.push({ x: cx + (x * ca - z * sa) * p, z: cz + (x * sa + z * ca) * p }) })
    }); return out
  },
  spread(n, p) { const Rr = Math.max(1.6 * p, n * 2.4 * p / TAU); return circ(Rr, n, PI / 2) },
  flower(n, p) {
    const m = n < 30 ? 5 : n < 60 ? 6 : 8; const k = Math.floor(n / m); const rem = n - k * m; const rp = Math.max(p * .8, k * p / TAU);
    const Rr = Math.max(rp * 1.05 / Math.sin(PI / m), rp + p * 1.4 + (rem ? p : 0)); let out = [];
    for (let i = 0; i < m; i++) { const a = TAU * i / m + PI / 2; out = out.concat(circ(rp, k, a).map(q => ({ x: q.x + Rr * Math.cos(a), z: q.z + Rr * Math.sin(a) }))) }
    if (rem) out = out.concat(rem === 1 ? [{ x: 0, z: 0 }] : circ(Math.max(p * .6, rem * p / TAU), rem)); return out
  },
  sunburst(n, p) {
    const m = n < 40 ? 8 : 12; const base = Math.floor(n / m); let left = n - base * m; const out = [];
    for (let i = 0; i < m; i++) { let L = base + (i % 2 === 0 ? 1 : -1); if (i === m - 1) { } L = Math.max(1, L); const a = TAU * i / m; for (let j = 0; j < L; j++) { const r = 1.6 * p + j * p; out.push({ x: r * Math.cos(a), z: r * Math.sin(a) }) } }
    while (out.length > n) out.pop(); let i = 0; while (out.length < n) { const a = TAU * (i % m) / m; const L = out.filter(q => Math.abs(Math.atan2(q.z, q.x) - Math.atan2(Math.sin(a), Math.cos(a))) < 1e-6).length; const r = 1.6 * p + L * p; out.push({ x: r * Math.cos(a), z: r * Math.sin(a) }); i += 2 }
    return out
  },
  pile(n, p, c, rng) { const k = p * .58; const j = c.ops.includes('jitter'); return Array.from({ length: n }, (_, i) => { const r = k * Math.sqrt(i + .5), a = i * 2.39996; return { x: r * Math.cos(a) + (j ? (rng() - .5) * .3 * p : 0), z: r * Math.sin(a) + (j ? (rng() - .5) * .3 * p : 0) } }) },
  bubble(n, p, c, rng) {
    const w = [1, 1.4, 2]; const tot = 4.4; const ns = w.map(x => Math.max(3, Math.round(n * x / tot))); ns[2] = n - ns[0] - ns[1]; const rs = ns.map(m => Math.max(p * .7, m * p / TAU));
    const centers = [[0, 0], [rs[2] + rs[1] + p, 0], [0, 0]]; const a = PI * .72; centers[0] = [(rs[2] + rs[0] + p) * Math.cos(a), (rs[2] + rs[0] + p) * Math.sin(a)];
    const j = c.ops.includes('jitter'); let out = [];[0, 1, 2].forEach(i => { out = out.concat(circ(rs[i], ns[i], i).map(q => ({ x: q.x + centers[i][0] + (j ? (rng() - .5) * .3 * p : 0), z: q.z + centers[i][1] + (j ? (rng() - .5) * .3 * p : 0) }))) });
    const mx = out.reduce((s, q) => s + q.x, 0) / out.length, mz = out.reduce((s, q) => s + q.z, 0) / out.length; return out.map(q => ({ x: q.x - mx, z: q.z - mz }))
  },
  diamond(n, p) {
    if (n <= 40) { const Rr = n * p / (4 * Math.SQRT2); return sampleP([[Rr, 0], [0, Rr], [-Rr, 0], [0, -Rr]], n, true) }
    const pts = []; const L = Math.ceil(Math.sqrt(n)) + 2; for (let i = -L; i <= L; i++)for (let j = -L; j <= L; j++)pts.push({ x: (i + j) * p * Math.SQRT1_2, z: (i - j) * p * Math.SQRT1_2, d: Math.max(Math.abs(i), Math.abs(j)) + (Math.abs(i) + Math.abs(j)) * .01 });
    return pts.sort((a, b) => a.d - b.d).slice(0, n)
  },
  cross(n, p) {
    const w = n < 40 ? 1 : 2; const pts = []; const L = Math.ceil(n / (4 * w)) + 2; const band = k => w === 1 ? k === 0 : (k === 0 || k === 1);
    for (let i = -L; i <= L; i++)for (let j = -L; j <= L + 1; j++)if (band(j) || band(i)) pts.push({ x: (i - (w - 1) / 2) * p, z: (j - (w - 1) / 2) * p, d: Math.max(Math.abs(i), Math.abs(j)) });
    return pts.sort((a, b) => a.d - b.d || a.x - b.x).slice(0, n)
  },
  hex(n, p) {
    const pts = []; const L = Math.ceil(Math.sqrt(n)) + 2; for (let i = -L; i <= L; i++)for (let j = -L; j <= L; j++) { const x = (j + (i & 1) * .5) * p, z = i * p * .866; pts.push({ x, z, d: hyp(x, z) }) }
    return pts.sort((a, b) => a.d - b.d).slice(0, n)
  },
  striped(n, p) {
    const k = n < 30 ? 3 : n < 70 ? 5 : 7; const w = Array.from({ length: k }, (_, i) => .6 + .4 * Math.sin(PI * (i + .5) / k)); const tw = w.reduce((a, b) => a + b, 0);
    let left = n; const out = []; w.forEach((wi, i) => { const m = i === k - 1 ? left : Math.max(1, Math.round(n * wi / tw)); left -= m; for (let j = 0; j < m; j++)out.push({ x: (i - (k - 1) / 2) * 1.8 * p, z: (j - (m - 1) / 2) * p }) }); return out
  },
  star(n, p) { const P = starPoly(1, .45); const L = polyLen(P, true); return sampleP(scaleP(P, n * p / L), n, true) },
  heart(n, p) { const P = heartPoly(); const L = polyLen(P, true); return sampleP(scaleP(P, n * p / L), n, true) },
  tower(n) { return Array.from({ length: n }, (_, i) => ({ x: 0, z: 0, l: i })) },
  poly(n, p, c) { return (c.pts || []).map(([x, z], i) => ({ x, z, t: c.st ? c.st[i] : undefined, r: c.sr ? c.sr[i] : undefined, l: c.sl ? c.sl[i] : 0, oid: c.sid ? c.sid[i] : null, ya: c.sya ? c.sya[i] || 0 : 0 })) },
  bomb() { return [{ x: 0, z: 0 }] }, haz() { return [{ x: 0, z: 0 }] },
  ringR(n, p, c) { if (n === 1 && !c.r) return [{ x: 0, z: 0 }]; const r = c.r || Math.max(p * .8, n * p / TAU); return circ(r, n, c.a0 || 0) },
  polyR(n, p, c) { const r = c.r || Math.max(p, n * p / 6); return sampleP(regPoly(c.m || 8, r * 1.04, c.a0 ?? PI / 8), n, true) },
  raysR(n, p, c) {
    const m = Math.max(1, c.m || 8); const base = Math.floor(n / m), ex = n - base * m; const ord = [...Array(m).keys()].filter(i => i % 2 === 0).concat([...Array(m).keys()].filter(i => i % 2)); const plus = new Set(ord.slice(0, ex));
    const st = p * (c.kp2 || 1.05); const r0 = c.r || p * 1.5; const out = []; for (let i = 0; i < m; i++) { const L = base + (plus.has(i) ? 1 : 0); const a = TAU * i / m + (c.a0 || 0); for (let j = 0; j < L; j++)out.push({ x: (r0 + j * st) * Math.cos(a), z: (r0 + j * st) * Math.sin(a) }) } return out
  },
  frameR(n, p, c) { const hx = c.hx || n * p / 8, hz = c.hz || n * p / 8; return sampleP([[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]], n, true) },
  /** Khung tam giác đều (đỉnh hướng lên), c.r = bán kính ngoại tiếp. */
  triR(n, p, c) { const R = c.r || n * p / (3 * Math.sqrt(3)); return sampleP(regPoly(3, R, PI / 2), n, true) },
  /** Bát quái: Thái cực ở giữa (vòng + đường chữ S + 2 chấm) và 8 quẻ quanh tâm, mỗi quẻ 3 hào
   *  (hào liền 3 object, hào đứt 2 object chừa khe giữa). Thứ tự Tiên thiên theo chiều kim đồng hồ từ trên: Càn, Đoài, Ly, Chấn, Khôn, Cấn, Khảm, Tốn.
   *  Số object cố định theo hình (~76), không theo n. */
  bagua(n, p) {
    const out = []; const R0 = 2.6 * p, h = R0 / 2; circ(R0, Math.max(10, Math.round(TAU * R0 / p)), PI / 2).forEach(q => out.push(q));
    // đường chữ S: nửa vòng phải quanh (0, h) và nửa vòng trái quanh (0, -h); tâm (0,0) một lần
    const k = Math.max(2, Math.round(PI * h / p)); out.push({ x: 0, z: 0 });
    for (let i = 1; i < k; i++) { const a = PI / 2 - PI * i / k; if (a > PI / 6) continue;   // bỏ đoạn sát vòng ngoài cho thoáng
      out.push({ x: h * Math.cos(a), z: h + h * Math.sin(a) }, { x: -h * Math.cos(a), z: -h - h * Math.sin(a) }); }
    out.push({ x: 0, z: h }, { x: 0, z: -h });                              // 2 chấm âm dương ở tâm 2 nửa
    const TRI = ['111', '110', '101', '100', '000', '001', '010', '011']; const R1 = R0 + 2.2 * p;
    TRI.forEach((bits, k) => { const a = PI / 2 - k * PI / 4, ux = Math.cos(a), uz = Math.sin(a), tx = -uz, tz = ux;
      [...bits].forEach((b, j) => { const r = R1 + j * p; const offs = b === '1' ? [-p, 0, p] : [-p, p]; offs.forEach(o => out.push({ x: ux * r + tx * o, z: uz * r + tz * o })); }); });
    return out;
  },
  diamondR(n, p, c) { const D = c.r || n * p / (4 * Math.SQRT2); return sampleP([[D, 0], [0, D], [-D, 0], [0, -D]], n, true) },
  dfill(n, p) {
    const pts = []; const L = Math.ceil(Math.sqrt(n)) + 2; for (let i = -L; i <= L; i++)for (let j = -L; j <= L; j++)pts.push({ x: (i + j) * p * Math.SQRT1_2, z: (i - j) * p * Math.SQRT1_2, d: Math.max(Math.abs(i), Math.abs(j)) + (Math.abs(i) + Math.abs(j)) * .01 });
    return pts.sort((a, b) => a.d - b.d).slice(0, n).map(q => ({ x: q.x, z: q.z }))
  },
  lanes(n, p, c) { const k = Math.max(1, c.k || 2); const m = Math.ceil(n / k); const out = []; let left = n; for (let i = 0; i < k && left > 0; i++) { const cnt = Math.min(m, left); for (let j = 0; j < cnt; j++)out.push({ x: (j - (m - 1) / 2) * p, z: ((k - 1) / 2 - i) * p * 1.15 }); left -= cnt } return out },
  line(n, p) { return Array.from({ length: n }, (_, i) => ({ x: (i - (n - 1) / 2) * p, z: 0 })) },
  bricks(n, p, c) {
    const na = c.altN || 0; const cols = c.cols || 8; const out = []; let a = 0, b = 0;
    for (let i = 0; (a < n || b < na) && i < 300; i++)for (let j = 0; j < cols; j++) {
      const ty = na ? (c.mode === 'checker' ? (i + j) % 2 : Math.floor((j + (i % 2)) / 2) % 2) : 0;
      if (ty === 0 && a < n) { out.push({ x: j * p, z: -i * p * 1.05 }); a++ } else if (ty === 1 && b < na) { out.push({ x: j * p, z: -i * p * 1.05, a: 1 }); b++ }
    }
    const xs = out.map(q => q.x), zs = out.map(q => q.z); const mx = (Math.min(...xs) + Math.max(...xs)) / 2, mz = (Math.min(...zs) + Math.max(...zs)) / 2; return out.map(q => ({ ...q, x: q.x - mx, z: q.z - mz }))
  },
  mask(n, p, c) {
    const sh = c.shape || 'heart'; const sp = starPoly(1, .45);
    const inside = (x, z) => {
      if (sh === 'heart') { const X = x * 1.15, Y = z * 1.15 + .12; return (X * X + Y * Y - 1) ** 3 - X * X * Y ** 3 <= 0 }
      if (sh === 'star') { let o = false; for (let i = 0, j = sp.length - 1; i < sp.length; j = i++) { const [xi, zi] = sp[i], [xj, zj] = sp[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) o = !o } return o }
      const hx = (x + .3) / .42, hz = (z + .55) / .3; if (hx * hx + hz * hz <= 1) return true; if (x >= -.02 && x <= .16 && z >= -.55 && z <= .85) return true; if (x > .16 && x <= .62) { const top = .85 - (x - .16) * 1.1; return z <= top && z >= top - .3 } return false
    };
    let s = Math.sqrt(n * p * p / 1.6), pts = []; for (let it = 0; it < 14; it++) { pts = []; const k = Math.ceil(s / p) + 1; for (let i = -k; i <= k; i++)for (let j = -k; j <= k; j++) { const x = i * p, z = j * p; if (inside(x / s, z / s)) pts.push({ x, z }) } if (pts.length >= n && pts.length < n * 1.12) break; s *= pts.length < n ? 1.06 : .97 }
    const cx = pts.reduce((a, q) => a + q.x, 0) / pts.length, cz = pts.reduce((a, q) => a + q.z, 0) / pts.length; return pts.sort((a, b) => hyp(a.x - cx, a.z - cz) - hyp(b.x - cx, b.z - cz)).slice(0, n).map(q => ({ x: q.x - cx, z: q.z - cz }))
  },
  open(n, p, c) {
    let out = []; const rings = c.rings || []; const sh = c.shape || 'ring';
    if (sh === 'swirl') { const r0 = rings[0]?.r || 2; let th = 0; rings.forEach(rg => { const pp = FP(rg.t) * 1.05; const b = (pp * 1.15) / TAU; for (let i = 0; i < rg.n; i++) { const r = r0 + b * th; out.push({ x: r * Math.cos(th), z: r * Math.sin(th), t: rg.t, r: rg.role, oid: rg.id || null }); th += pp / r } }); return out }
    rings.forEach((rg, k) => {
      let pts; const r = rg.r;
      if (sh === 'square') pts = sampleP([[-r, -r], [r, -r], [r, r], [-r, r]], rg.n, true);
      else if (sh === 'diamond') pts = sampleP([[r * 1.3, 0], [0, r * 1.3], [-r * 1.3, 0], [0, -r * 1.3]], rg.n, true);
      else if (sh === 'hex') pts = sampleP(regPoly(6, r * 1.08, PI / 6), rg.n, true);
      else if (sh === 'star') pts = sampleP(k === rings.length - 1 ? starPoly(r * 1.35, r, 6) : regPoly(12, r), rg.n, true);
      else if (sh === 'flower') pts = sampleP(Array.from({ length: 96 }, (_, i) => { const a = TAU * i / 96, q = r * (1 + .13 * Math.cos(6 * a)); return [q * Math.cos(a), q * Math.sin(a)] }), rg.n, true);
      else if (sh === 'sunburst' && k > 0) { const m = 12; pts = []; for (let i = 0; i < rg.n; i++) { const a = TAU * (i % m) / m + PI / 12, j = Math.floor(i / m); const q = r + j * FP(rg.t) * 1.05; pts.push({ x: q * Math.cos(a), z: q * Math.sin(a) }) } }
      else pts = circ(r, rg.n, k * .4);
      out = out.concat(pts.map(q => ({ x: q.x, z: q.z, t: rg.t, r: rg.role, oid: rg.id || null })))
    }); return out
  },
};
export function wrapRings(main, ctier, w) {
  const pw = FP(w.t) * 1.05; const out = [];
  if (w.shape === 'core') { return [] }
  if (w.shape === 'frame') {
    let mx = 0, mz = 0; for (const q of main) { mx = Math.max(mx, Math.abs(q.x)); mz = Math.max(mz, Math.abs(q.z)) }
    let off = FP(ctier) / 2 + pw * .9; for (let k = 0; k < 6; k++) { const hx = mx + off, hz = mz + off; out.push({ frame: [hx, hz], cap: Math.max(4, Math.floor(4 * (hx + hz) / pw)) }); off += pw } return out
  }
  let rMain = 0; for (const q of main) rMain = Math.max(rMain, hyp(q.x, q.z) + FP(q.t || ctier) / 2);
  let r = rMain + pw * .75; for (let k = 0; k < 6; k++) { out.push({ r, cap: Math.max(3, Math.floor(TAU * r / pw)) }); r += pw } return out
}
export function wrapPts(main, c) {
  const w = c.wrap; const out = []; let left = w.n;
  if (w.shape === 'core') {
    const pw = FP(w.t) * 1.05; let rMin = 1e9; for (const q of main) rMin = Math.min(rMin, hyp(q.x, q.z) - FP(q.t || c.tier) / 2);
    const k = pw * .58; for (let i = 0; i < w.n; i++) { const r = k * Math.sqrt(i + .5), a = i * 2.39996; out.push({ x: r * Math.cos(a), z: r * Math.sin(a), t: w.t, r: w.role, b: 1 }) } return out
  }
  for (const rg of wrapRings(main, c.tier, w)) {
    if (left <= 0) break; const m = Math.min(left, rg.cap);
    const pts = rg.frame ? sampleP([[-rg.frame[0], -rg.frame[1]], [rg.frame[0], -rg.frame[1]], [rg.frame[0], rg.frame[1]], [-rg.frame[0], rg.frame[1]]], m, true) : circ(rg.r, m, .2);
    pts.forEach(q => out.push({ x: q.x, z: q.z, t: w.t, r: w.role, b: 1 })); left -= m
  }
  return out;
}
export function chooseWrap(c, t, shape, avail, want) {
  if (avail < 4) return 0; const main = (PAT[c.pat] || PAT.ring)(c.n, FP(c.tier) * (c.kp || 1.05), Object.assign({ ops: [] }, c), mulberry(1));
  if (shape === 'core') { const pw = FP(t) * 1.05; let rIn = 1e9; for (const q of main) rIn = Math.min(rIn, hyp(q.x, q.z) - FP(c.tier) / 2); const cap = Math.floor(((rIn - pw * .8) / (pw * .58)) ** 2); const n = Math.min(avail, Math.max(0, want), Math.max(0, cap)); return n >= 5 ? n : 0 }
  const caps = wrapRings(main, c.tier, { t, shape }).map(r => r.cap); let sum = 0, best = 0;
  for (const cp of caps) { if (sum + cp <= Math.min(avail, Math.max(want * 1.5, caps[0]))) sum += cp, best = sum; else break }
  if (!best && avail >= .6 * caps[0] && want > 0) best = Math.min(avail, caps[0]);
  return best;
}
export const shapeKey = c => [c.ver || 0, c.pat, c.n, c.tier, c.kp, c.role, c.r, c.m, c.hx, c.hz, c.k, c.a0, c.kp2, c.cols, c.mode, c.altN, (c.ops || []).join(), JSON.stringify(c.wrap || 0), JSON.stringify(c.alt || 0), c.rings ? JSON.stringify(c.rings) : '', c.shape || '', c.pts ? c.pts.length + ':' + (c.pts[0] || []).join() : '', c.interId || '', interSrc(c) || '', c.interId ? idRole(c.interId) || '' : '', c.objId || '', S.fpKey].join('|');
export const keyOf = c => shapeKey(c) + '|' + c.rot + '|' + c.cx + '|' + c.cz + '|' + (c.oya || 0);
/** Xen kẽ (V5): một nửa số điểm dùng object khác — cùng size hay khác size đều được.
 *  Nguồn: c.interId (người dùng chọn, trong All objects hoặc catalog). Layout cũ chưa chọn thì dùng support nhỏ hơn 1 size như trước.
 *  Trả 'id:<ID>' hoặc vai trò 'S{k}'. */
export function interSrc(c) {
  if (!(c.ops || []).includes('inter')) return null;
  if (c.interId) return 'id:' + c.interId;
  if (/^G/.test(c.role || '') || (c.tier | 0) <= 1) return null;
  const tt = c.tier - 1; const k = (S.brief?.sup || []).findIndex(o => o.size === tt && o.id && !o.goal);
  return k >= 0 ? 'S' + (k + 1) : null;
}
/** Vai trò của object id trong brief (goal trước, rồi All objects); không có thì null. Object quyết định vai trò. */
export function idRole(id) { const B = S.brief; if (!B || !id) return null; const g = B.goals.findIndex(o => o.id === id); if (g >= 0) return 'G' + (g + 1); const k = B.sup.findIndex(o => o.id === id); return k >= 0 ? 'S' + (k + 1) : null; }
/** Pattern dạng đường (vòng, xoắn, cung, khung…): xen theo thứ tự dọc từng đường; mỗi đường mới (điểm kế tiếp cách xa) đổi màu bắt đầu
 *  để các đường kề nhau lệch nhau. */
const SEQ = new Set(['ring', 'dring', 'conc', 'spiral', 'arc', 'line', 'frame', 'star', 'heart', 'sunburst', 'flower', 'polyR', 'ringR', 'frameR', 'diamondR', 'triR', 'raysR']);
export function paritySeq(pts, p) {
  const out = new Int8Array(pts.length); let start = 0, k = 0;
  for (let i = 0; i < pts.length; i++) { if (i && Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z) > p * 1.6) { start ^= 1; k = 0; } out[i] = (start + k++) & 1; }
  return out;
}
/** Tô 2 màu theo lân cận (BFS): hai điểm sát nhau (≤ 1.25 bước) khác màu. Lưới vuông → bàn cờ, vòng / đường → xen từng cái,
 *  nhiều vòng đồng tâm hay nhiều hàng → xen cả giữa các đường. Trả mảng 0/1. */
export function parity2(pts, p) {
  const n = pts.length, col = new Int8Array(n).fill(-1), lim = (p * 1.25) ** 2;
  for (let s0 = 0; s0 < n; s0++) { if (col[s0] >= 0) continue; col[s0] = 0; const q = [s0];
    while (q.length) { const i = q.shift(); for (let j = 0; j < n; j++) { if (col[j] >= 0) continue; const dx = pts[i].x - pts[j].x, dz = pts[i].z - pts[j].z; if (dx * dx + dz * dz <= lim) { col[j] = 1 - col[i]; q.push(j); } } } }
  return col;
}
export function slotsOf(c) {
  const k = keyOf(c); if (c._k === k) return c._s;
  c.ops = c.ops || []; const p = FP(c.tier) * (c.kp || 1.05); const rng = mulberry(hash(c.id, c.sd || 0));
  let pts = (PAT[c.pat] || PAT.ring)(Math.max(0, c.n | 0), p, c, rng);
  if (c.wrap && c.wrap.n > 0) pts = pts.concat(wrapPts(pts, c));
  const cr = Math.cos(rad(c.rot || 0)), sr = Math.sin(rad(c.rot || 0)); let rr = 0; const isrc = interSrc(c); let par = null;
  if (isrc) {   // chỉ tô trên các điểm được xen (bỏ điểm đã có object / vai trò riêng, điểm 'alt' của checker…), bước = khoảng cách lân cận thật của chúng
    // lớp sửa tay / nét vẽ: điểm chưa đặt object riêng và đang mang vai trò chính của lớp thì xen được (nét vẽ 2 mục → đan thêm mục thứ 3)
    const free = q => !q.a && !q.oid && (!q.t || (c.pat === 'poly' && (!q.r || q.r === c.role)));
    const E = []; pts.forEach((q, i) => { if (free(q)) E.push(i) }); const sub = E.map(i => pts[i]);
    const nn = sub.map((a, i) => { let d = 1e9; for (let j = 0; j < sub.length; j++) if (j !== i) d = Math.min(d, hyp(a.x - sub[j].x, a.z - sub[j].z)); return d }).filter(d => d < 1e8).sort((a, b) => a - b);
    const step = Math.max(p, nn.length ? nn[nn.length >> 1] : p); const col = SEQ.has(c.pat) ? paritySeq(sub, step) : parity2(sub, step);
    par = new Int8Array(pts.length); E.forEach((i, k) => { par[i] = col[k] });
  }
  const out = pts.map((q, i) => {
    let t = q.t || (q.a ? (c.alt?.t || c.tier) : c.tier); let r = q.r || (q.a ? (c.alt?.role || 'F') : c.role); let oid = q.oid || (q.a ? null : c.objId) || null;
    if (isrc && par && par[i] && !q.a && !q.oid && (!q.t || (c.pat === 'poly' && (!q.r || q.r === c.role)))) { if (isrc.startsWith('id:')) { const id = isrc.slice(3); t = S.byId.get(id)?.pts || t; const rr2 = idRole(id); if (rr2) { r = rr2; oid = null } else oid = id } else { r = isrc; t = c.tier - 1 } }
    rr = Math.max(rr, hyp(q.x, q.z) + FP(t) / 2);
    // ya: hướng object (độ, quay quanh trục Y như Unity, chiều kim đồng hồ nhìn từ trên) = hướng chung của cụm (oya) + hướng riêng (sya)
    return { x: c.cx + q.x * cr - q.z * sr, z: c.cz + q.x * sr + q.z * cr, t, r, l: q.l || 0, oid, i, ya: (((c.oya || 0) + (q.ya || 0)) % 360 + 360) % 360 }
  });
  c._s = out; c._k = k; c._r = Math.max(rr, .6); c._rk = shapeKey(c); return out;
}
export const radOf = c => { if (c._rk !== undefined && c._rk === shapeKey(c)) return c._r; slotsOf(c); return c._r };
