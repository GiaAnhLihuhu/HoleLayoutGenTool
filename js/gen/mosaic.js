// gen/mosaic.js — Bộ gen kiểu khảm: outline, landmark theo template, rải goal, đóng gói slot, khâu lỗ, belt.
import { COMPAT, DENS, INC, OPENS, TPL } from '../core/constants.js';
import { TAU, clamp, hyp } from '../core/math.js';
import { mulberry } from '../core/rng.js';
import { FP, R, cost } from '../core/state.js';
import { store } from '../core/store.js';
import { addBombsM } from './bombs.js';
import { bboxOf, inOutline, pw, regionCenter, regionOf, slotIndex, spawnFam, take } from './layout-util.js';
import { radOf, slotsOf } from './patterns.js';
import { UB, buildUnitAt, unitLocal } from './units.js';
import { makeZones, progFn, zoneIdx } from '../sim/zones.js';

export function buildMosaic(B, cfg, seed, sf) {
  const rng = mulberry(seed); const pick = a => a[Math.floor(rng() * a.length)]; let nid = 1; const ids = () => nid++;
  const tag = B.tag || 'Normal'; const sp = cfg.spawn; const fam = spawnFam(sp);
  let tpl = cfg.tpl; if (!TPL[tpl]) tpl = 'auto'; if (tpl === 'auto') { const prev = store.get('tplBy', {})[B.level - 1]; let o = (tag === 'Relief' || tag === 'Bonus') ? COMPAT[fam].concat(['archi']) : COMPAT[fam]; o = o.filter(t => t !== prev); tpl = pick(o.length ? o : COMPAT[fam]) }
  const mainRot = tpl === 'diag' ? 45 : ['city', 'quad', 'frame'].includes(tpl) ? 0 : pick([0, 0, 45]);
  const goals = B.goals.map((g, i) => ({ ...g, role: 'G' + (i + 1) })).filter(g => g.n > 0);
  const P = B.sup.map((s, i) => ({ role: 'S' + (i + 1), t: s.size, left: s.goal ? 0 : s.n })).filter(p => p.left > 0);
  const tot = goals.reduce((a, g) => a + g.n, 0) + P.reduce((a, p) => a + p.left, 0); const F = { left: Math.round(tot * .12) };
  const area = (goals.reduce((a, g) => a + g.n * FP(g.size) ** 2, 0) + P.reduce((a, p) => a + p.left * FP(p.t) ** 2, 0)) * .785 * 1.08 / (DENS[tag] || .35) * sf;
  const asp = pick([1, 1.1, 1.2]); const W = Math.sqrt(area * asp), H = area / W; const O = { cx: 0, cz: 0, w: W, h: H, rc: .12 * Math.min(W, H) };
  const SPO = { center: [0, 0], free: [0, 0], offset: [-.15, -.2], edgeS: [0, -.3], edgeN: [0, .3], edgeW: [-.3, 0], edgeE: [.3, 0], cornerSW: [-.28, -.28], cornerSE: [.28, -.28], cornerNW: [-.28, .28], cornerNE: [.28, .28] }[sp] || [0, 0];
  const spawn = { x: SPO[0] * W, z: SPO[1] * H };
  const maxD = Math.max(...[[-W / 2, -H / 2], [W / 2, -H / 2], [-W / 2, H / 2], [W / 2, H / 2]].map(([x, z]) => hyp(x - spawn.x, z - spawn.z)));
  const bandOf = (x, z) => clamp(hyp(x - spawn.x, z - spawn.z) / maxD, 0, 1);
  const tiers = P.map(p => p.t); const tmin = Math.min(1, ...tiers), tmax = Math.max(2, ...tiers); const tPrefAt = (x, z) => tmin + (tmax - tmin) * clamp(bandOf(x, z) * 1.15 - .1, 0, 1);
  /* opening */
  const oT = (B.maxHole || 8) >= 6 ? 3 : 2; const lowT = P.filter(p => p.t <= oT).map(p => p.t).sort((a, b) => a - b); const t0 = lowT.includes(1) ? 1 : (lowT[0] || 1), t1 = lowT.includes(2) ? 2 : t0;
  let shape = cfg.open === 'auto' ? pick(['star', 'flower', 'sunburst', 'ring', 'dring', 'hex', 'square', 'swirl']) : cfg.open;
  const r0 = Math.max(1.6 * FP(1), R(0) + .5 * FP(1)); const rings = []; let rr = r0; const nR = shape === 'dring' ? 3 : 2;
  for (let k = 0; k < nR; k++) { const t = k === 0 ? t0 : t1; if (k > 0) rr += (FP(rings[k - 1].t) + FP(t)) / 2 * 1.05; rings.push({ r: +rr.toFixed(2), t, n: Math.max(6, Math.round(TAU * rr / (FP(t) * 1.05))), role: 'F' }) }
  while (rings.reduce((a, g) => a + g.n * INC[g.t], 0) < cost(1) * 1.2 && rings.length < 5) { rr += FP(t1) * 1.05; rings.push({ r: +rr.toFixed(2), t: t1, n: Math.round(TAU * rr / (FP(t1) * 1.05)), role: 'F' }) }
  /* goal plan */
  const tokens = [];
  for (const g of goals) {
    const n = g.n, t = g.size; let sizes;
    if (n <= 10 && t >= 3) sizes = Array(n).fill(1);
    else if (t >= 3 && n <= 30) { const k = clamp(Math.round(n / 3.5), 3, 8); sizes = splitN(n, k, rng, false) }
    else if (t >= 5) { const k = clamp(Math.round(n / 3), 3, 8); sizes = splitN(n, k, rng, false) }
    else { const k = n >= 60 ? clamp(Math.round(n / 22), 5, 12) : n >= 20 ? clamp(Math.round(n / 12), 3, 6) : clamp(Math.round(n / 6), 2, 4); sizes = splitN(n, k, rng, true) }
    sizes.forEach(s => tokens.push({ role: g.role, t, n: s, g }))
  }
  /* goal size-1 into opening outer ring */
  const og = goals.find(g => g.size === 1 && tokens.filter(k => k.role === g.role).length >= 4);
  if (og) { const ring = rings[rings.length - 1]; if (ring.t === 1) { const big = tokens.filter(k => k.role === og.role).sort((a, b) => b.n - a.n)[0]; if (big && big.n > ring.n + 4) { big.n -= ring.n; ring.role = og.role } } }
  for (const g of rings) if (g.role === 'F') { const p = P.filter(p => p.t === g.t && p.left >= g.n)[0]; if (p) { g.role = p.role; p.left -= g.n } }
  /* region assignment */
  const regCnt = {}; const regGoal = Array(9).fill(0); const spR = regionOf(O, spawn.x, spawn.z);
  const byGoal = {}; tokens.forEach(k => (byGoal[k.role] = byGoal[k.role] || []).push(k));
  Object.values(byGoal).forEach(list => {
    list.sort((a, b) => b.n - a.n); const tot = list.reduce((a, k) => a + k.n, 0); const cnt = Array(9).fill(0);
    list.forEach((k, i) => {
      const order = [...Array(9).keys()].sort((a, b) => (cnt[a] > 0) - (cnt[b] > 0) || (cnt[a] + k.n > tot * .35) - (cnt[b] + k.n > tot * .35) || regGoal[a] - regGoal[b] || (a === spR && k.t > 2) - (b === spR && k.t > 2) || rng() - .5);
      const r = order[0]; k.reg = r; cnt[r] += k.n; regGoal[r] += k.n
    })
  });
  /* belts: reserve */
  let beltTok = []; const longGoal = goals.filter(g => g.size <= 2 && tokens.filter(k => k.role === g.role).length >= 5);
  if (longGoal.length && rng() < .7) { const g = pick(longGoal); const k = tokens.filter(k => k.role === g.role && k.n >= 10 && k.n <= 40).sort((a, b) => b.n - a.n)[0]; if (k) { k.belt = 1; beltTok.push(k) } }
  /* landmarks */
  const nLM = tot < 350 ? 3 : tot < 800 ? 4 : 5; let anchors = anchorSet(tpl, O, spawn, rng).slice(0, tpl === 'archi' ? 3 : nLM);
  if (cfg.sym === 'q4') anchors = [[-.3 * W, .3 * H], [.3 * W, .3 * H], [-.3 * W, -.3 * H], [.3 * W, -.3 * H]].filter(([x, z]) => hyp(x - spawn.x, z - spawn.z) > Math.min(W, H) * .22);
  else if (cfg.sym === 'lr') { const half = anchors.filter(([x]) => x > W * .08).slice(0, 2); anchors = half.concat(half.map(([x, z]) => [-x, z])); if (anchors.length < 3) anchors.push([0, spawn.z > 0 ? -.3 * H : .3 * H]) }
  const oRad = rings[rings.length - 1].r + FP(rings[rings.length - 1].t) / 2;
  /* placement state */
  const placed = []; const HM = new Map(), cs = 3; const addPts = (pts, ux, uz) => pts.forEach(([x, z, r]) => { const X = x + ux, Z = z + uz; const k = Math.floor(X / cs) + ',' + Math.floor(Z / cs); let a = HM.get(k); if (!a) HM.set(k, a = []); a.push([X, Z, r]) });
  const gapFor = t => clamp(.8 * FP(t), 1, 2.2);
  const free = (X, Z, r, gap) => { const n = Math.ceil((r + gap + 6.2) / cs), ix = Math.floor(X / cs), iz = Math.floor(Z / cs); for (let i = -n; i <= n; i++)for (let j = -n; j <= n; j++) { const a = HM.get((ix + i) + ',' + (iz + j)); if (a) for (const q of a) if (hyp(q[0] - X, q[1] - Z) < r + q[2] + gap) return false } return true };
  const clumps = [];
  const commit = (type, layers, ux, uz, urot, U, extra) => { const uid = nid++; const cl = buildUnitAt(type, layers, ux, uz, urot, ids); cl.forEach(c => { c.uid = uid; Object.assign(c, extra || {}) }); clumps.push(...cl); addPts(U.pts, ux, uz); placed.push({ x: ux, z: uz, r: U.r, uid, type, pts: U.pts, fixed: !!(extra && extra.lm) }); return cl };
  const tryPlace = (U, target, opt = {}) => {
    const tmin2 = Math.min(...U.pts.map(p => p[3])); const gap = gapFor(tmin2); const cands = [];
    if (opt.exact) cands.push([target[0], target[1], 0]);
    for (const Pp of placed) { const base = Pp.r + U.r + gap; for (const f of [.7, .85, 1, 1.12]) for (let k = 0; k < 20; k++) { const a = k * TAU / 20 + rng() * .15; cands.push([Pp.x + base * f * Math.cos(a), Pp.z + base * f * Math.sin(a), 1]) } }
    const st = Math.max(2, Math.min(W, H) / 14); for (let x = -W / 2; x <= W / 2; x += st)for (let z = -H / 2; z <= H / 2; z += st)cands.push([x + (rng() - .5) * st * .5, z + (rng() - .5) * st * .5, 2]);
    const edge = (x, z) => { let m = 1e9; for (const Pp of placed) m = Math.min(m, hyp(Pp.x - x, Pp.z - z) - Pp.r - U.r); return Math.max(0, m - gap) };
    const sc = cands.map(([x, z, k]) => { let s = hyp(x - target[0], z - target[1]) + (opt.touch ?? 1) * edge(x, z); if (opt.reg != null && regionOf(O, x, z) !== opt.reg) s += opt.regPen ?? 12; return [s, x, z] }).sort((a, b) => a[0] - b[0]);
    let tests = 0; for (const [, x, z] of sc) {
      if (++tests > 450) break;
      if (U.hasTower && hyp(x - spawn.x, z - spawn.z) < oRad + 4 + U.r) continue;
      if (opt.notNearSpawn && hyp(x - spawn.x, z - spawn.z) < oRad + 3 + U.r) continue;
      let ok = true; for (const p of U.pts) { if (!inOutline(O, x + p[0], z + p[1], p[2] + .3) || !free(x + p[0], z + p[1], p[2], gap)) { ok = false; break } }
      if (ok) return [x, z]
    } return null
  };
  /* 1. opening */
  {
    const oc = { id: ids(), kind: 'open', pat: 'open', shape, rings, n: rings.reduce((a, g) => a + g.n, 0), tier: t0, role: 'F', cx: spawn.x, cz: spawn.z, rot: 0, ops: [], kp: 1.05, locked: false, name: 'Vòng mở màn · ' + OPENS[shape] };
    const uid = nid++; oc.uid = uid; oc.utype = 'open'; clumps.push(oc); const pts = slotsOf(oc).map(s => [s.x - spawn.x, s.z - spawn.z, FP(s.t) / 2, s.t]); addPts(pts, spawn.x, spawn.z); placed.push({ x: spawn.x, z: spawn.z, r: radOf(oc), uid, type: 'open', pts, fixed: true })
  }
  const failed = []; const x0 = { P, F, rng, pick, tp: 1 };
  /* 2. landmarks */
  const bigSingles = tokens.filter(k => k.n === 1 && k.t >= 3 && !k.belt); const lmType = pick(bigSingles.length ? ['cage', 'cage', 'sframe', 'guard'] : ['cage', 'guard', 'gift', 'fort']);
  let lmUsed = 0;
  for (const a of anchors) {
    const tok = bigSingles.length ? bigSingles.shift() : null; if (tok) { tok.used = 1; tok.reg = regionOf(O, a[0], a[1]) }
    const ctx = Object.assign({}, x0, { tp: tPrefAt(a[0], a[1]) }); let type = lmType === 'sframe' ? 'cage' : lmType; let layers = UB[type](ctx, tok); if (tok && layers && !layers.some(l => l.role === tok.role)) { refund(P, F, layers, tok); type = 'cage'; layers = UB.cage(ctx, tok) } if (!layers && tok) { layers = UB.solo(ctx, tok); type = 'solo' } if (!layers) continue;
    const U = unitLocal(type, layers, type === 'fort' || type === 'gift' ? mainRot : 0); const pos = tryPlace(U, a, { exact: true, touch: .2 });
    if (!pos) { if (tok) failed.push(tok); continue } commit(type, layers, pos[0], pos[1], type === 'fort' || type === 'gift' ? mainRot : 0, U, { lm: 1 }); lmUsed++
  }
  /* 3. goal tokens: interleave goals */
  const queue = []; const rem = tokens.filter(k => !k.used && !k.belt); const groups = Object.values(rem.reduce((m, k) => ((m[k.role] = m[k.role] || []).push(k), m), {}));
  while (groups.some(g => g.length)) for (const g of groups) if (g.length) queue.push(g.shift());
  const used = {}; const lastT = [];
  for (const tok of queue) {
    const tg = regionCenter(O, tok.reg); const tgt = [tg[0] + (rng() - .5) * W / 7, tg[1] + (rng() - .5) * H / 7]; const ctx = Object.assign({}, x0, { tp: tPrefAt(tgt[0], tgt[1]) });
    let opts; if (tok.n === 1) opts = ['solo', 'solo', 'sframe', 'flower5']; else if (tok.n <= 8) opts = ['flower5', 'flower5', 'sframe', 'firework']; else if (tok.n <= 24) opts = ['dia2', 'eye', 'sframe', 'firework', 'checker', 'fort', 'boxL', 'bars', 'gift']; else opts = ['dia2', 'eye', 'boxL', 'checker', 'bars', 'fort', 'mask', 'guard'];
    opts = opts.filter(o => !lastT.slice(-2).includes(o) && (used[o] || 0) < Math.max(2, queue.length * .3)); if (!opts.length) opts = ['dia2', 'eye', 'boxL'];
    let type = pick(opts), layers = null; for (let t = 0; t < 4 && !layers; t++) { layers = UB[type](ctx, tok); if (!layers || !layers.some(l => l.role === tok.role)) { if (layers) refund(P, F, layers, tok); layers = null; type = pick(['dia2', 'eye', 'boxL', 'fort', 'sframe', 'solo'].filter(o => o !== 'solo' || tok.n === 1)) } }
    if (!layers) { layers = [{ pat: tok.n === 1 ? 'ringR' : 'pile', n: tok.n, r: 0, t: tok.t, role: tok.role }]; type = tok.n === 1 ? 'solo' : 'stitch' }
    const rot = ['boxL', 'bars', 'checker', 'fort', 'dia2', 'sframe'].includes(type) ? mainRot : 0; const U = unitLocal(type, layers, rot);
    const pos = tryPlace(U, tgt, { reg: tok.reg, notNearSpawn: tok.t > 2 }); if (!pos) { failed.push(tok); refund(P, F, layers, tok); continue }
    commit(type, layers, pos[0], pos[1], rot, U); used[type] = (used[type] || 0) + 1; lastT.push(type)
  }
  /* 4. support units */
  let guard = 0; while (P.reduce((a, p) => a + p.left, 0) > 14 && guard++ < 70) {
    const bigP = P.filter(p => p.t >= 4 && p.left >= 3).sort((a, b) => b.t - a.t)[0];
    const p = bigP || P.filter(p => p.left > 0).sort((a, b) => b.left - a.left)[0]; const bt = (p.t - tmin) / Math.max(1, tmax - tmin);
    let best = null; for (let i = 0; i < 30; i++) { const x = (rng() - .5) * W, z = (rng() - .5) * H; if (!inOutline(O, x, z, 2)) continue; const d = Math.abs(bandOf(x, z) - bt); const reg = regionOf(O, x, z); const load = placed.filter(q => regionOf(O, q.x, q.z) === reg).length; const s = d * 3 + load * .25 + rng() * .3; if (!best || s < best.s) best = { x, z, s } }
    if (!best) break; const ctx = Object.assign({}, x0, { tp: p.t });
    let type, layers;
    if (bigP) {
      type = pick(bigP.left >= 8 ? ['guard', 'flower5', 'fort'] : ['flower5', 'fort']);
      if (type === 'guard') { ctx.tp = bigP.t - 2; layers = UB.guard(ctx, null) } else { const tk = take(P, bigP.t, type === 'flower5' ? Math.min(5, bigP.left) : Math.min(bigP.left, pick([4, 6])), { min: 3, minT: bigP.t, maxT: bigP.t }); ctx.tp = 1; layers = tk ? UB[type](ctx, tk) : null; if (!layers && tk) P.find(q => q.role === tk.role).left += tk.n }
    }
    else {
      const cls = p.t >= 3 ? ['tguard', 'flower5', 'dia2', 'eye', 'fort', 'bars', 'firework'] : ['mask', 'bars', 'gift', 'checker', 'eye', 'dia2', 'boxL', 'fort', 'firework', 'guard'];
      let opts = cls.filter(o => !lastT.slice(-2).includes(o) && (used[o] || 0) < 6); if (!opts.length) opts = cls; type = pick(opts); layers = UB[type](ctx, null)
    }
    if (!layers || !layers.length) continue; const rot = ['boxL', 'bars', 'checker', 'fort', 'dia2', 'gift'].includes(type) ? mainRot : 0; const U = unitLocal(type, layers, rot);
    const pos = tryPlace(U, [best.x, best.z], {}); if (!pos) { refund(P, F, layers, null); if (guard > 40) break; continue } commit(type, layers, pos[0], pos[1], rot, U); used[type] = (used[type] || 0) + 1; lastT.push(type)
  }
  /* 4b. nén: kéo từng unit sát hàng xóm (va chạm mức slot) */
  compactUnits(placed, clumps, HM, cs, gapFor, O, spawn, oRad, rng);
  /* 5. belts */
  let belts = 0; for (const tok of beltTok) { const ok = placeBelt(O, tok, free, clumps, commit, rng, ids, gapFor); if (ok) belts++; else failed.push(tok) }
  /* 6. stitch holes with leftovers + filler; failed goal tokens retried as small units */
  const left = failed.slice(); failed.length = 0;
  for (const tok of left) { let ok = false; const parts = tok.n > 8 ? splitN(tok.n, Math.ceil(tok.n / 6), rng, false) : [tok.n]; for (const n of parts) { const t2 = { ...tok, n }; const ly = n === 1 ? UB.solo(x0, t2) : UB.fence(x0, t2); const rt = pick([0, 45, 90]); const U = unitLocal(n === 1 ? 'solo' : 'fence', ly, rt); const pos = tryPlace(U, regionCenter(O, tok.reg), { touch: .3 }); if (pos) { commit(n === 1 ? 'solo' : 'fence', ly, pos[0], pos[1], rt, U); ok = true } else failed.push(t2) } }
  F.left += Math.round(tot * .12); stitchHoles(O, spawn, P, F, free, clumps, commit, rng, gapFor, placed);
  let unplacedGoal = failed.reduce((a, k) => a + k.n, 0); { const cntG = {}; clumps.forEach(c => slotsOf(c).forEach(s => { if (/^G/.test(s.r)) cntG[s.r] = (cntG[s.r] || 0) + 1 })); goals.forEach(g => { const d = g.n - (cntG[g.role] || 0); if (d) unplacedGoal += Math.abs(d) }) } const leftSup = P.reduce((a, p) => a + p.left, 0);
  { const bb = bboxOf(clumps); const m = .9; const nx0 = Math.max(-W / 2, bb.x0 - m), nx1 = Math.min(W / 2, bb.x1 + m), nz0 = Math.max(-H / 2, bb.z0 - m), nz1 = Math.min(H / 2, bb.z1 + m); O.cx = (nx0 + nx1) / 2; O.cz = (nz0 + nz1) / 2; O.w = nx1 - nx0; O.h = nz1 - nz0; O.rc = Math.min(O.rc, .12 * Math.min(O.w, O.h)) }
  const bands = [0, .25, .5, .75, 1];
  const L = {
    v: 4, mode: 'mosaic', level: B.level, seed, tpl, mainRot, spawnPreset: sp, sym: cfg.sym, spawn, outline: { cx: +O.cx.toFixed(2), cz: +O.cz.toFixed(2), w: +O.w.toFixed(2), h: +O.h.toFixed(2), rc: +O.rc.toFixed(2) }, maxD: +maxD.toFixed(2),
    districts: [], anchors, clumps, guides: [{ type: 'anchors', pts: anchors }]
  };
  clumps.forEach(c => { c.ax = c.cx; c.az = c.cz });
  { const pf = progFn(L); L.districts = makeZones(B); clumps.forEach(c => { const f = pf.byU.get(c.uid); c.did = zoneIdx(L.districts, f == null ? pf.at(c.cx, c.cz) : f) }); addBombsM(L, clumps, B, rng, ids, free, O, oRad, (x, z) => pf.at(x, z)) }
  if (B.haz && !/^(none|không|-|0)$/i.test(B.haz.trim())) { const p = freeGap(O, clumps, rng, .5, () => true, spawn, oRad); if (p) clumps.push({ id: ids(), uid: nid++, kind: 'haz', pat: 'haz', n: 1, tier: 1, role: 'H', cx: p[0], cz: p[1], rot: 0, ops: [], kp: 1, did: 1, name: 'Hazard: ' + B.haz }) }
  L._fail = { goal: unplacedGoal, sup: leftSup }; return L;
}
export function compactUnits(placed, clumps, HM, cs, gapFor, O, spawn, oRad, rng) {
  const rebuild = ex => { HM.clear(); for (const q of placed) { if (q === ex) continue; q.pts.forEach(([x, z, r]) => { const X = x + q.x, Z = z + q.z; const k = Math.floor(X / cs) + ',' + Math.floor(Z / cs); let a = HM.get(k); if (!a) HM.set(k, a = []); a.push([X, Z, r]) }) } };
  const ok = (q, x, z) => {
    const g = gapFor(Math.min(...q.pts.map(p => p[3]))); for (const [px, pz, r] of q.pts) {
      const X = px + x, Z = pz + z; if (!inOutline(O, X, Z, r + .3)) return false; const n = Math.ceil((r + g + 6.2) / cs), ix = Math.floor(X / cs), iz = Math.floor(Z / cs);
      for (let i = -n; i <= n; i++)for (let j = -n; j <= n; j++) { const a = HM.get((ix + i) + ',' + (iz + j)); if (a) for (const s of a) if (hyp(s[0] - X, s[1] - Z) < r + s[2] + g) return false }
    } return true
  };
  const cx = placed.reduce((a, q) => a + q.x, 0) / placed.length, cz = placed.reduce((a, q) => a + q.z, 0) / placed.length;
  for (let pass = 0; pass < 3; pass++) {
    const order = placed.filter(q => !q.fixed).sort((a, b) => hyp(a.x - cx, a.z - cz) - hyp(b.x - cx, b.z - cz));
    for (const q of order) {
      rebuild(q); let nb = null, bd = 1e9; for (const o of placed) { if (o === q) continue; const d = hyp(o.x - q.x, o.z - q.z) - o.r - q.r; if (d < bd) { bd = d; nb = o } }
      const dirs = []; if (nb) dirs.push([nb.x - q.x, nb.z - q.z]); dirs.push([cx - q.x, cz - q.z]);
      for (const [dx0, dz0] of dirs) {
        const L0 = hyp(dx0, dz0); if (L0 < .5) continue; const ux = dx0 / L0, uz = dz0 / L0; let lo = 0, hi = Math.min(L0, 8); for (let it = 0; it < 9; it++) { const m = (lo + hi) / 2; if (ok(q, q.x + ux * m, q.z + uz * m)) lo = m; else hi = m }
        if (lo > .15) {
          const nx = q.x + ux * lo, nz = q.z + uz * lo; if (q.pts.length && hyp(nx - spawn.x, nz - spawn.z) < oRad + 4 + q.r && clumps.some(c => c.uid === q.uid && c.pat === 'tower')) continue;
          const dx = nx - q.x, dz = nz - q.z; q.x = nx; q.z = nz; clumps.forEach(c => { if (c.uid === q.uid) { c.cx = +(c.cx + dx).toFixed(2); c.cz = +(c.cz + dz).toFixed(2) } })
        }
      }
    }
  }
  rebuild(null)
}
export function refund(P, F, layers, tok) {
  layers.forEach(l => {
    if (tok && l.role === tok.role) return; const n = l.pat === 'bricks' ? l.n : l.n; const p = P.find(p => p.role === l.role); if (p) p.left += n; else if (l.role === 'F') F.left += n;
    if (l.alt && l.altN) { const q = P.find(p => p.role === l.alt.role); if (q) q.left += l.altN; else if (l.alt.role === 'F') F.left += l.altN }
  })
}
export function splitN(n, k, rng, lead) { k = Math.max(1, Math.min(k, n)); const out = []; let rest = n; if (lead && k > 2) { const a = Math.round(n * (.24 + rng() * .08)); out.push(a); rest -= a; k-- } const b = Math.floor(rest / k); for (let i = 0; i < k; i++)out.push(b + (i < rest - b * k ? 1 : 0)); return out.filter(x => x > 0) }
export function anchorSet(tpl, O, sp, rng) {
  const W = O.w, H = O.h; let A;
  const flip = rng() < .5 ? -1 : 1, flipz = rng() < .5 ? -1 : 1;
  if (tpl === 'quad') A = [[-.3, .3], [.3, .3], [-.3, -.3], [.3, -.3]];
  else if (tpl === 'diag') { const d = (sp.x < 0) === (sp.z < 0) ? 1 : -1; A = [[-.3, .3 * d], [0.02, 0.02 * d], [.3, -.3 * d], [-.12, -.05]] }
  else if (tpl === 'mandala') { const a0 = rng() * TAU; A = Array.from({ length: 5 }, (_, i) => [.32 * Math.cos(a0 + TAU * i / 5), .32 * Math.sin(a0 + TAU * i / 5)]) }
  else if (tpl === 'city') A = [[-.33, .33], [.33, .33], [.33, -.33], [-.33, -.33], [0, 0]];
  else if (tpl === 'river') A = [[-.3, .28], [.06, .12], [-.04, -.14], [.3, -.3], [.3, .3]];
  else if (tpl === 'frame') A = [[-.22, .2], [.24, .16], [-.18, -.24], [.22, -.22]];
  else A = [[-.28, .26], [.29, .1], [-.1, -.28], [.3, -.3], [-.3, -.02]];
  A = A.map(([u, v]) => [u * flip * W, v * flipz * H]);
  const oR = Math.min(W, H) * .22; A = A.map(([x, z]) => { const d = hyp(x - sp.x, z - sp.z); if (d < oR) { const k = (oR + 1) / Math.max(d, .1); return [sp.x + (x - sp.x) * k, sp.z + (z - sp.z) * k] } return [x, z] });
  return A
}
export function placeBelt(O, tok, free, clumps, commit, rng, ids, gapFor) {
  const p = pw(tok.t, 1.15); const inset = FP(tok.t) / 2 + .8; const hx = O.w / 2 - inset, hz = O.h / 2 - inset;
  const edges = [[[-hx, hz], [hx, hz]], [[-hx, -hz], [hx, -hz]], [[-hx, -hz], [-hx, hz]], [[hx, -hz], [hx, hz]]].sort(() => rng() - .5);
  for (const [a, b] of edges) {
    const len = hyp(b[0] - a[0], b[1] - a[1]); const n = Math.round(len / p); const pts = []; for (let i = 0; i <= n; i++) { const f = i / n; pts.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]) }
    const ok = pts.map(([x, z]) => inOutline(O, x, z, FP(tok.t) / 2) && free(x, z, FP(tok.t) / 2, gapFor(tok.t))); let best = null, run = 0, st = 0;
    ok.forEach((v, i) => { if (v) { if (!run) st = i; run++; if (!best || run > best.len) best = { st, len: run } } else run = 0 });
    if (!best || best.len < tok.n) continue; const off = best.st + Math.floor((best.len - tok.n) / 2); const seg = pts.slice(off, off + tok.n);
    const cx = seg.reduce((s, q) => s + q[0], 0) / seg.length, cz = seg.reduce((s, q) => s + q[1], 0) / seg.length;
    const layers = [{ pat: 'poly', n: seg.length, t: tok.t, role: tok.role, pts: seg.map(([x, z]) => [+(x - cx).toFixed(2), +(z - cz).toFixed(2)]) }];
    const U = { pts: seg.map(([x, z]) => [x - cx, z - cz, FP(tok.t) / 2, tok.t]), r: Math.max(...seg.map(([x, z]) => hyp(x - cx, z - cz))) }; const cl = commit('belt', layers, cx, cz, 0, U); cl.forEach(c => c.pts = layers[0].pts); return true
  }
  return false
}
export function stitchHoles(O, spawn, P, F, free, clumps, commit, rng, gapFor, placed) {
  /* đồ to còn dư: đặt đơn / cặp vào lỗ lớn nhất trước */
  for (const p of P.filter(p => p.t >= 3 && p.left > 0).sort((a, b) => b.t - a.t)) {
    let tries = 0; while (p.left > 0 && tries++ < 40) {
      let best = null; for (let k = 0; k < 160; k++) {
        const x = (rng() - .5) * O.w, z = (rng() - .5) * O.h; if (!inOutline(O, x, z, FP(p.t) / 2 + .5)) continue; if (hyp(x - spawn.x, z - spawn.z) < 6 + FP(p.t)) continue;
        const need = (p.left >= 3 ? FP(p.t) * 1.25 : FP(p.t) / 2); if (free(x, z, need, gapFor(1))) { let m = need; for (let r = need; r < need + 3; r += .5) { if (free(x, z, r, gapFor(1))) m = r; else break } if (!best || m < best.m) best = { x, z, m } }
      }
      if (!best) break; const n = Math.min(p.left, p.left >= 3 ? 3 : 1); p.left -= n; const ly = n === 1 ? [{ pat: 'ringR', n: 1, r: 0, t: p.t, role: p.role }] : [{ pat: 'tri', n, t: p.t, role: p.role }]; const U = unitLocal(n === 1 ? 'solo' : 'stitch', ly, 0); commit(n === 1 ? 'solo' : 'stitch', ly, best.x, best.z, 0, U)
    }
  }
  for (let pass = 0; pass < 3; pass++) {
    const step = 1.4; const holes = [];
    for (let x = -O.w / 2; x <= O.w / 2; x += step)for (let z = -O.h / 2; z <= O.h / 2; z += step) {
      if (!inOutline(O, x, z, 1)) continue; if (!free(x, z, 1.5, 0)) continue;
      if (placed.some(q => q.type !== 'open' && hyp(q.x - x, q.z - z) < q.r * .75 && ['eye', 'cage', 'guard', 'sframe', 'fort', 'gift', 'boxL', 'dia2'].includes(q.type))) continue; holes.push([x, z])
    }
    holes.sort(() => rng() - .5);
    for (const [x, z] of holes) {
      if (!free(x, z, 1.5, 0)) continue; const typ = rng() < .5 ? 'fence' : 'stitch'; const ctx = { P, F, rng, pick: a => a[Math.floor(rng() * a.length)], tp: 1 };
      const layers = UB[typ](ctx, null); if (!layers) return; const rot = [0, 45, 90, 135][Math.floor(rng() * 4)]; const U = unitLocal(typ, layers, rot);
      let ok = true; for (const p of U.pts) { if (!inOutline(O, x + p[0], z + p[1], p[2] + .2) || !free(x + p[0], z + p[1], p[2], gapFor(p[3]) * .85)) { ok = false; break } }
      if (!ok) { refund(P, F, layers, null); continue } commit(typ, layers, x, z, rot, U)
    }
  }
}
export function freeGap(O, clumps, rng, minC, acc, spawn, oRad) {
  const idx = slotIndex(clumps, c => c.kind === 'bomb' || c.kind === 'haz'); let best = null;
  for (let t = 0; t < 500; t++) {
    const x = (rng() - .5) * O.w, z = (rng() - .5) * O.h; if (!inOutline(O, x, z, 1.5) || hyp(x - spawn.x, z - spawn.z) < oRad + 4) continue; if (!acc(x, z)) continue;
    let cl = 1e9; for (const [s] of idx.near(x, z, 6)) cl = Math.min(cl, hyp(s.x - x, s.z - z) - FP(s.t) / 2); if (cl < minC || cl > 4) continue; if (clumps.some(c => c.kind === 'bomb' && hyp(c.cx - x, c.cz - z) < O.w / 4)) continue;
    const e = Math.abs(cl - minC - .4); if (!best || e < best.e) best = { x, z, e }
  } return best ? [+best.x.toFixed(2), +best.z.toFixed(2)] : null
}
