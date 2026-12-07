// gen/layout-util.js — Tiện ích bố cục: hull, bbox, chỉ mục slot, outline, vùng 3x3, chọn toán tử.
import { OPSFOR } from '../core/constants.js';
import { TAU, clamp, hyp } from '../core/math.js';
import { FP } from '../core/state.js';
import { slotsOf } from './patterns.js';

export const spawnFam = sp => sp.startsWith('edge') ? 'e' : sp.startsWith('corner') ? 'k' : 'c';
export function pickOps(pat, rng) { const o = OPSFOR[pat] || []; const out = []; for (const x of o) if (rng() < .35 && out.length < 2) out.push(x); return out }
export function hull(P) {
  if (P.length < 3) return P; P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = [];
  for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p) } for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p) } up.pop(); lo.pop(); return lo.concat(up)
}
export function bboxOf(cl) { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const c of cl) { if (c.kind === 'bomb' || c.kind === 'haz') { x0 = Math.min(x0, c.cx); x1 = Math.max(x1, c.cx); z0 = Math.min(z0, c.cz); z1 = Math.max(z1, c.cz); continue } for (const s of slotsOf(c)) { const r = FP(s.t) / 2; x0 = Math.min(x0, s.x - r); z0 = Math.min(z0, s.z - r); x1 = Math.max(x1, s.x + r); z1 = Math.max(z1, s.z + r) } } if (x0 > x1) return { x0: -10, z0: -10, x1: 10, z1: 10 }; return { x0, z0, x1, z1 } }
export function slotIndex(clumps, skip) {
  const H = new Map(), cs = 4; const add = (s, c) => { const k = Math.floor(s.x / cs) + ',' + Math.floor(s.z / cs); let a = H.get(k); if (!a) H.set(k, a = []); a.push([s, c]) };
  for (const c of clumps) { if (skip && skip(c)) continue; for (const s of slotsOf(c)) add(s, c) }
  return { near(x, z, r) { const out = []; const n = Math.ceil(r / cs); const ix = Math.floor(x / cs), iz = Math.floor(z / cs); for (let i = -n; i <= n; i++)for (let j = -n; j <= n; j++) { const a = H.get((ix + i) + ',' + (iz + j)); if (a) for (const e of a) if (hyp(e[0].x - x, e[0].z - z) <= r) out.push(e) } return out }, add }
}
export const BSCALE = { L: 2, M: 1.5, S: 1 };
export function allowedKinds(B) {
  const lv = B.level || 0, t = B.tag; if (lv < 8 || t === 'Relief' || t === 'Bonus') return [];
  if (t === 'Normal') return lv <= 40 ? ['B1'] : ['B1', 'B2', 'B4']; if (t === 'Hard') return ['B1', 'B2', 'B4', 'B6']; if (t === 'Super Hard') return ['B2', 'B4', 'B6']; return ['B4', 'B6']
}
export const UN = { cage: 'Bánh trong lồng', dia2: 'Kim cương hai lớp', guard: 'Vòng canh', gift: 'Hộp quà', boxL: 'Hộp dài', tguard: 'Tháp có lính', flower5: 'Hoa 5', firework: 'Pháo hoa', sframe: 'Khung nhỏ', bars: 'Vạch kẻ', mask: 'Hình vẽ dày', eye: 'Mắt bão', checker: 'Bàn cờ', fort: 'Pháo đài', solo: 'Mốc đơn', fence: 'Hàng rào', stitch: 'Mũi khâu', belt: 'Belt mép', open: 'Vòng mở màn' };
export const XLSET = ['cage', 'guard', 'gift', 'fort'];
export function inOutline(O, x, z, inset = 0) { const hx = O.w / 2 - inset, hz = O.h / 2 - inset; const dx = Math.abs(x - O.cx), dz = Math.abs(z - O.cz); if (dx > hx || dz > hz) return false; const rc = Math.max(0, O.rc - inset); if (dx > hx - rc && dz > hz - rc) return hyp(dx - (hx - rc), dz - (hz - rc)) <= rc; return true }
export function regionOf(O, x, z) { const i = clamp(Math.floor((x - (O.cx - O.w / 2)) / (O.w / 3)), 0, 2), j = clamp(Math.floor((z - (O.cz - O.h / 2)) / (O.h / 3)), 0, 2); return j * 3 + i }
export function regionCenter(O, r) { const i = r % 3, j = Math.floor(r / 3); return [O.cx - O.w / 2 + (i + .5) * O.w / 3, O.cz - O.h / 2 + (j + .5) * O.h / 3] }
export function take(P, tPref, want, opt = {}) {
  const min = Math.min(opt.min ?? 3, want);
  const c = P.filter(p => p.left >= min && p.left > 0 && !(opt.ex || []).includes(p.role) && (opt.maxT == null || p.t <= opt.maxT) && (opt.minT == null || p.t >= opt.minT));
  if (!c.length) { if (opt.F && opt.F.left >= want && opt.allowF !== false) { opt.F.left -= want; return { role: 'F', t: clamp(Math.round(tPref), 1, 2), n: want } } return null }
  c.sort((a, b) => Math.abs(a.t - tPref) - Math.abs(b.t - tPref) || a.t - b.t || b.left - a.left); const p = c[0]; const n = Math.min(want, p.left); p.left -= n; return { role: p.role, t: p.t, n }
}
export const pw = (t, kp = 1.05) => FP(t) * kp;
export const ringCap = (r, t, kp = 1.05) => Math.max(3, Math.floor(TAU * r / pw(t, kp)));
