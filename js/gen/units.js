// gen/units.js — Unit builder (UB): cage, eye, fort, flower… và dựng unit nhiều lớp tại một điểm.
import { PI, TAU, clamp, hyp, rad } from '../core/math.js';
import { FP } from '../core/state.js';
import { pw, ringCap, take } from './layout-util.js';
import { PAT, slotsOf } from './patterns.js';

export const UB = {
  solo(x, tok) { return [{ pat: 'ringR', n: 1, r: 0, t: tok.t, role: tok.role }] },
  cage(x, tok) {
    const L = []; let tc, r;
    if (tok && tok.n === 1) { L.push({ pat: 'ringR', n: 1, r: 0, t: tok.t, role: tok.role }); tc = tok.t }
    else { const c = take(x.P, Math.max(3, x.tp + 2), 1, { min: 1, minT: 3, ex: [] }); if (c) { L.push({ pat: 'ringR', n: 1, r: 0, t: c.t, role: c.role }); tc = c.t } else { const tw = take(x.P, 2, 3, { F: x.F }); if (tw) { L.push({ pat: 'tower', n: tw.n, t: tw.t, role: tw.role }); tc = tw.t } else tc = 1 } }
    const t1 = clamp(Math.round(x.tp) + 1, 2, 4); r = FP(tc) / 2 + pw(t1) / 2 + .35; const ring = x.pick([0, 0, 1]) ? 'polyR' : 'ringR';
    const g1 = take(x.P, t1, ringCap(r, t1), { ex: [], F: x.F }); if (g1) L.push({ pat: ring, n: g1.n, r, m: 8, t: g1.t, role: g1.role }); const t1r = g1 ? g1.t : tc;
    const rays = tok && tok.n > 1 ? tok : null; const t2 = rays ? rays.t : 1; const r2 = r + FP(t1r) / 2 + FP(t2) * .9;
    let m = clamp(Math.floor(TAU * r2 / (FP(t2) * 1.6) / 4) * 4, 8, 24), n;
    if (rays) { n = rays.n; m = clamp(Math.round(n / 2 / 4) * 4 || 8, 8, 24); L.push({ pat: 'raysR', n, m, r: r2, t: t2, role: rays.role, a0: x.pick([0, PI / m]) }) }
    else { const g2 = take(x.P, 1, m * 2, { ex: g1 ? [g1.role] : [], F: x.F, maxT: 2 }); if (g2) L.push({ pat: 'raysR', n: g2.n, m, r: r2, t: g2.t, role: g2.role, a0: x.pick([0, PI / m]) }) }
    return L
  },
  dia2(x, tok) {
    const core = tok || take(x.P, x.tp, x.pick([20, 28, 36]), { F: null }); if (!core) return null; const L = [{ pat: 'dfill', n: core.n, t: core.t, role: core.role }];
    const R = dfillR(core.n, pw(core.t)) + pw(core.t) / 2; const tb = clamp(core.t === 1 ? 2 : 1, 1, 2); const Rb = R + pw(tb) * .75; const nb = Math.max(8, Math.round(4 * Math.SQRT2 * Rb / pw(tb, 1.1)));
    const b = take(x.P, tb, nb, { ex: [core.role], F: x.F, maxT: 3 }); if (b) L.push({ pat: 'diamondR', n: b.n, r: Rb, t: b.t, role: b.role }); return L
  },
  eye(x, tok) {
    const g = tok || take(x.P, x.tp, x.pick([18, 24, 30]), {}); if (!g) return null; const p = pw(g.t); const r = Math.max(p * 1.6, g.n * p / TAU); const L = [{ pat: 'ringR', n: g.n, r, t: g.t, role: g.role }];
    const tc = 1; const pc = pw(tc); const cap = Math.floor(((r - FP(g.t) / 2 - pc * .75) / (pc * .58)) ** 2); if (cap >= 4) { const c = take(x.P, tc, Math.min(cap, 30), { ex: [g.role], F: x.F, maxT: 2 }); if (c) L.push({ pat: 'pile', n: c.n, t: c.t, role: c.role }) }
    if (r > 4 && g.n > 16) { const o = take(x.P, 1, ringCap(r + FP(g.t) / 2 + pw(1) * .8, 1), { ex: [g.role], maxT: 2 }); if (o) L.push({ pat: 'ringR', n: o.n, r: r + FP(g.t) / 2 + pw(o.t) * .8, t: o.t, role: o.role }) } return L
  },
  boxL(x, tok) {
    const a = tok || take(x.P, x.tp, x.pick([16, 20, 24]), {}); if (!a) return null; const k = a.n >= 30 ? 3 : a.n >= 6 ? 2 : 1; const m = Math.ceil(a.n / k); const pa = pw(a.t); const len = m * pa;
    const L = [{ pat: 'lanes', n: a.n, k, t: a.t, role: a.role, oz: 0 }]; const hA = k * pa * 1.15;
    const tb = clamp(a.t === 1 ? 2 : 1, 1, 3); const pb = pw(tb); const mb = Math.max(2, Math.floor(len / pb)); const b = take(x.P, tb, mb * 2, { ex: [a.role], maxT: 3 }); let hB = 0;
    if (b) { hB = 2 * pb * 1.15; L.push({ pat: 'lanes', n: b.n, k: 2, t: b.t, role: b.role, oz: -(hA / 2 + hB / 2 + .25) }) }
    const tf = 1; const pf = pw(tf, 1.15); const hx = len / 2 + pf * .9, hz = (hA + hB + .25) / 2 + pf * .9; const zc = -(hB ? (hB + .25) / 2 : 0);
    const f = take(x.P, tf, Math.round(4 * (hx + hz) / pf), { ex: [a.role, b ? b.role : ''], F: x.F, maxT: 2 }); if (f) L.push({ pat: 'frameR', n: f.n, hx, hz, t: f.t, role: f.role, oz: zc });
    L.forEach(l => { if (l.pat === 'lanes') l.oz -= zc }); if (f) f && (L[L.length - 1].oz = 0); return L
  },
  checker(x, tok) {
    const a = tok || take(x.P, x.tp, x.pick([12, 18, 24]), {}); if (!a) return null; const b = take(x.P, a.t === 1 ? 1 : Math.max(1, a.t - 1), a.n, { ex: [a.role], F: x.F, maxT: Math.max(2, a.t) });
    if (!b) return [{ pat: 'grid', n: a.n, t: a.t, role: a.role }]; return [{ pat: 'bricks', n: a.n, altN: b.n, t: a.t, role: a.role, alt: { role: b.role, t: b.t }, cols: clamp(Math.round(Math.sqrt((a.n + b.n) * 1.2)), 4, 10), mode: 'checker' }]
  },
  bars(x, tok) {
    const a = tok || take(x.P, Math.max(1, x.tp), x.pick([18, 24, 30]), {}); if (!a) return null; const b = take(x.P, a.t, a.n, { ex: [a.role], F: x.F });
    return [{ pat: 'bricks', n: a.n, altN: b ? b.n : 0, t: a.t, role: a.role, alt: b ? { role: b.role, t: b.t } : null, cols: clamp(Math.round(Math.sqrt((a.n + (b ? b.n : 0)) * 1.6)), 4, 10), mode: 'bars' }]
  },
  fort(x, tok) {
    const a = tok || take(x.P, x.tp, x.pick([16, 25]), {}); if (!a) return null; const L = [{ pat: 'grid', n: a.n, t: a.t, role: a.role }]; const pa = pw(a.t); const cols = Math.max(2, Math.ceil(Math.sqrt(a.n) * 1.15)), rows = Math.ceil(a.n / cols);
    const tf = a.t === 1 ? 2 : 1; const pf = pw(tf, 1.1); const hx = (cols - 1) * pa / 2 + FP(a.t) / 2 + pf * .85, hz = (rows - 1) * pa / 2 + FP(a.t) / 2 + pf * .85; const f = take(x.P, tf, Math.round(4 * (hx + hz) / pf), { ex: [a.role], F: x.F, maxT: 2 });
    if (f) L.push({ pat: 'frameR', n: f.n, hx, hz, t: f.t, role: f.role }); return L
  },
  sframe(x, tok) {
    let c, border; if (tok && tok.n <= 2) { c = tok } else { c = take(x.P, Math.max(2, x.tp + 1), 1, { min: 1, minT: 2 }) } border = tok && tok.n > 2 ? tok : null;
    const L = []; const tc = c ? c.t : 1; if (c) L.push({ pat: 'ringR', n: 1, r: 0, t: c.t, role: c.role }); const tb = border ? border.t : 1; const r = FP(tc) / 2 + pw(tb) * .85; const nb = border ? border.n : Math.max(8, Math.round(8 * r / pw(tb)));
    const b = border || take(x.P, tb, nb, { ex: c ? [c.role] : [], F: x.F, maxT: 2 }); if (!b) return L.length ? L : null; const h = Math.max(r, b.n * pw(b.t) / 8); L.push({ pat: 'frameR', n: b.n, hx: h, hz: h, t: b.t, role: b.role }); return L
  },
  flower5(x, tok) {
    let pet = tok && tok.n >= 3 && tok.n <= 8 ? tok : null; let ctr = tok && tok.n <= 2 ? tok : null;
    if (!pet) pet = take(x.P, clamp(x.tp + 1, 2, 4), 5, { min: 5, ex: ctr ? [ctr.role] : [] }); if (!pet) return null; if (!ctr) ctr = take(x.P, Math.max(1, pet.t - 1), 1, { min: 1, ex: [pet.role] });
    const tc = ctr ? ctr.t : pet.t; const r = Math.max(FP(tc) / 2 + FP(pet.t) / 2 + .3, pet.n * pw(pet.t) / TAU); const L = [{ pat: 'ringR', n: pet.n, r, t: pet.t, role: pet.role, a0: PI / 2 }]; if (ctr) L.push({ pat: 'ringR', n: 1, r: 0, t: ctr.t, role: ctr.role }); return L
  },
  firework(x, tok) {
    const tw = take(x.P, 2, x.pick([3, 4]), { min: 3, maxT: 3 }); const L = []; let tc = 1; if (tw) { L.push({ pat: 'tower', n: tw.n, t: tw.t, role: tw.role }); tc = tw.t }
    const ray = tok || take(x.P, 1, x.pick([12, 16, 18]), { ex: tw ? [tw.role] : [], F: x.F, maxT: 2 }); if (!ray) return L.length ? L : null; const m = ray.n >= 16 ? 8 : 6; L.push({ pat: 'raysR', n: ray.n, m, r: FP(tc) / 2 + pw(ray.t) * .9, t: ray.t, role: ray.role, kp2: 1.15, a0: x.pick([0, PI / m]) }); return L
  },
  tguard(x, tok) {
    const tw = take(x.P, 2, 4, { min: 3, maxT: 3 }); if (!tw) return null; const g = tok || take(x.P, clamp(x.tp, 2, 3), x.pick([6, 8]), { min: 6, ex: [tw.role] }); const L = [{ pat: 'tower', n: tw.n, t: tw.t, role: tw.role }];
    if (g) { const r = Math.max(FP(tw.t) / 2 + FP(g.t) / 2 + .5, g.n * pw(g.t, 1.25) / TAU); L.push({ pat: 'ringR', n: g.n, r, t: g.t, role: g.role }) } return L
  },
  guard(x, tok) {
    const L = []; const tws = []; for (let i = 0; i < 4; i++) { const tw = take(x.P, 2, 3, { min: 2, maxT: 2 }); if (tw) tws.push(tw) }
    const rt = tws.length ? FP(tws[0].t) * .85 : 0; tws.forEach((tw, i) => { const a = TAU * i / tws.length + PI / 4; L.push({ pat: 'tower', n: tw.n, t: tw.t, role: tw.role, ox: rt * Math.cos(a), oz: rt * Math.sin(a) }) });
    const ts = 1; const r1 = rt + (tws.length ? FP(tws[0].t) / 2 : 0) + pw(ts) * .9; const s1 = tok && tok.t <= 2 && tok.n > 4 ? tok : take(x.P, ts, ringCap(r1, ts), { F: x.F, maxT: 2 }); if (s1) L.push({ pat: 'ringR', n: s1.n, r: Math.max(r1, s1.n * pw(s1.t) / TAU), t: s1.t, role: s1.role });
    const r1b = s1 ? Math.max(r1, s1.n * pw(s1.t) / TAU) + FP(s1.t) / 2 : r1; const big = take(x.P, Math.max(4, x.tp + 2), 8, { min: 6, minT: 3, ex: s1 ? [s1.role] : [] });
    if (big) { const r2 = Math.max(r1b + FP(big.t) / 2 + .5, big.n * pw(big.t, 1.12) / TAU); L.push({ pat: 'ringR', n: big.n, r: r2, t: big.t, role: big.role }) } return L.length ? L : null
  },
  gift(x, tok) {
    const minis = [];
    const f5 = UB.flower5(x, null); if (f5) minis.push(f5);
    const ln = tok && tok.n <= 14 ? tok : take(x.P, 1, x.pick([6, 8]), { min: 5, F: x.F, maxT: 2 }); if (ln) minis.push([{ pat: 'lanes', n: ln.n, k: ln.n > 8 ? 2 : 1, t: ln.t, role: ln.role }]);
    const r6 = take(x.P, x.tp, 6, { min: 5 }); if (r6) { const c = take(x.P, Math.max(1, r6.t), 1, { min: 1, ex: [r6.role] }); const tc = c ? c.t : 1; const r = Math.max(FP(tc) / 2 + FP(r6.t) / 2 + .3, r6.n * pw(r6.t) / TAU); minis.push([{ pat: 'ringR', n: r6.n, r, t: r6.t, role: r6.role }].concat(c ? [{ pat: 'ringR', n: 1, r: 0, t: c.t, role: c.role }] : [])) }
    if (minis.length < 2) return minis.length ? minis[0] : null;
    const ext = minis.map(m => layersExtent(m)); let tot = ext.reduce((a, e) => a + e.w, 0) + (minis.length - 1) * 1.1; let xo = -tot / 2; const L = [];
    minis.forEach((m, i) => { const e = ext[i]; const cx = xo + e.w / 2 - e.cx; m.forEach(l => { L.push(Object.assign({}, l, { ox: (l.ox || 0) + cx, oz: (l.oz || 0) - e.cz })) }); xo += e.w + 1.1 });
    const hz = Math.max(...ext.map(e => e.h)) / 2; const tf = 1; const pf = pw(tf, 1.1); const hx = tot / 2 + pf * .9, hzz = hz + pf * .9; const roles = new Set(L.map(l => l.role));
    const fr = take(x.P, tf, Math.round(4 * (hx + hzz) / pf), { F: x.F, maxT: 2, ex: [...roles] }) || take(x.P, tf, Math.round(4 * (hx + hzz) / pf), { F: x.F, maxT: 2 }); if (fr) L.push({ pat: 'frameR', n: fr.n, hx, hz: hzz, t: fr.t, role: fr.role }); return L
  },
  mask(x, tok) {
    const a = tok || take(x.P, 1, x.pick([36, 48, 60]), { min: 20, maxT: 2 }); if (!a) return null; const shape = x.pick(['heart', 'star', 'note']);
    if (a.n >= 44 && x.rng() < .6) { const n1 = Math.ceil(a.n / 2), n2 = a.n - n1; const w = maskExtent(shape, n1, pw(a.t)); return [{ pat: 'mask', shape, n: n1, t: a.t, role: a.role, ox: -(w / 2 + .6) }, { pat: 'mask', shape, n: n2, t: a.t, role: a.role, ox: w / 2 + .6 }] }
    return [{ pat: 'mask', shape, n: a.n, t: a.t, role: a.role }]
  },
  fence(x, tok) { const a = tok || take(x.P, clamp(x.tp, 1, 3), x.pick([4, 5, 6]), { min: 3, F: x.F }); if (!a) return null; return [{ pat: 'line', n: a.n, t: a.t, role: a.role, ops: ['inter'] }] },
  stitch(x, tok) { const a = tok || take(x.P, 1, x.pick([3, 4, 5, 6]), { min: 3, F: x.F, maxT: 2 }); if (!a) return null; return [{ pat: a.n <= 3 ? 'tri' : 'pile', n: a.n, t: a.t, role: a.role }] },
};
export const GOAL_UNITS = ['dia2', 'eye', 'boxL', 'checker', 'bars', 'fort', 'sframe', 'firework', 'mask', 'gift', 'guard'];
export const SUP_UNITS = ['guard', 'tguard', 'gift', 'mask', 'bars', 'eye', 'flower5', 'dia2', 'boxL', 'fort', 'firework', 'checker'];
export function dfillR(n, p) { const pts = PAT.dfill(n, p); return Math.max(p, ...pts.map(q => Math.abs(q.x) + Math.abs(q.z))) / Math.SQRT2 * 1.0 }
export function maskExtent(shape, n, p) { const pts = PAT.mask(n, p, { shape }); let a = 1e9, b = -1e9; pts.forEach(q => { a = Math.min(a, q.x); b = Math.max(b, q.x) }); return b - a + p }
export function layersExtent(L) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; L.forEach(l => { const c = layerClump(l, 0, 0, 0, 0); slotsOf(c).forEach(s => { const r = FP(s.t) / 2; x0 = Math.min(x0, s.x - r); x1 = Math.max(x1, s.x + r); z0 = Math.min(z0, s.z - r); z1 = Math.max(z1, s.z + r) }) }); return { w: x1 - x0, h: z1 - z0, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2 } }
export function layerClump(l, ux, uz, urot, id) {
  const a = rad(urot || 0), ca = Math.cos(a), sa = Math.sin(a); const ox = l.ox || 0, oz = l.oz || 0;
  return {
    id, pat: l.pat, n: l.n, tier: l.t, role: l.role, r: l.r, m: l.m, hx: l.hx, hz: l.hz, k: l.k, a0: l.a0, kp2: l.kp2, cols: l.cols, mode: l.mode, altN: l.altN, alt: l.alt || undefined, shape: l.shape, ops: (l.ops || []).slice(), kp: l.kp || 1.05,
    rot: Math.round((urot || 0) + (l.rot || 0)), cx: +(ux + ox * ca - oz * sa).toFixed(2), cz: +(uz + ox * sa + oz * ca).toFixed(2), locked: false, sd: id
  }
}
export function buildUnitAt(type, layers, ux, uz, urot, ids) { return layers.map(l => Object.assign(layerClump(l, ux, uz, urot, ids()), { kind: 'unit', utype: type })) }
export function unitLocal(type, layers, urot) {
  const cl = layers.map((l, i) => layerClump(l, 0, 0, urot, -1 - i)); const pts = []; let r = 0; const roles = new Set();
  cl.forEach(c => { slotsOf(c).forEach(s => { pts.push([s.x, s.z, FP(s.t) / 2, s.t]); r = Math.max(r, hyp(s.x, s.z) + FP(s.t) / 2); roles.add(s.r) }) }); return { pts, r: Math.max(r, .6), roles, hasTower: layers.some(l => l.pat === 'tower') }
}
