// ui/actions.js — Thao tác trên cụm: khoá, xoá, nhân bản, xoay, reroll.
import { growUnits, mergeUnits } from './transform.js';
import { reeval, runGen } from '../app/generate.js';
import { pushUndo, snap } from '../app/history.js';
import { TAU, clamp, hyp, rad } from '../core/math.js';
import { hash, mulberry } from '../core/rng.js';
import { FP, S } from '../core/state.js';
import { unitsOf } from '../eval/evaluate.js';
import { bboxOf, pw } from '../gen/layout-util.js';
import { stitchHoles } from '../gen/mosaic.js';
import { slotsOf } from '../gen/patterns.js';
import { GOAL_UNITS, SUP_UNITS, UB, buildUnitAt, unitLocal } from '../gen/units.js';
import { copySel } from './clipboard.js';
import { toast } from './toast.js';

export const newId = () => Math.max(0, ...S.L.clumps.map(c => c.id | 0)) + 1;
export const selC = () => S.L ? S.L.clumps.filter(c => S.sel.has(c.id)) : [];
export function act(a, arg) {
  const L = S.L; if (!L) return; const cs = selC();
  if (a === 'lock') { pushUndo(); const v = !cs.every(c => c.locked); cs.forEach(c => c.locked = v) }
  else if (a === 'del') { const d = cs; if (!d.length) return; pushUndo(); L.clumps = L.clumps.filter(c => !d.includes(c)); S.sel.clear() }
  else if (a === 'dup') {
    const d = cs.filter(c => c.kind !== 'open'); if (!d.length) return; pushUndo(); S.sel.clear(); const b = bboxOf(d); const dx = b.x1 - b.x0 + 2; const um = {};
    d.forEach(c => { const n = JSON.parse(snap(c)); n.id = newId(); if (c.uid != null && c.uid >= 0) { if (!um[c.uid]) um[c.uid] = Math.max(0, ...L.clumps.map(o => o.uid | 0)) + 1; n.uid = um[c.uid] } n.lm = false; n.cx = +(n.cx + dx).toFixed(2); n.ax = n.cx; n.az = n.cz; n.locked = false; L.clumps.push(n); S.sel.add(n.id) })
  }
  else if (a === 'rot') {
    pushUndo(); const g = {}; cs.forEach(c => { const k = c.uid != null && c.uid >= 0 ? c.uid : 'c' + c.id; (g[k] = g[k] || []).push(c) });
    Object.values(g).forEach(m => {
      if (m.some(c => c.locked || c.kind === 'open')) return; const cx = m.reduce((a, c) => a + c.cx, 0) / m.length, cz = m.reduce((a, c) => a + c.cz, 0) / m.length; const r = rad(arg), ca = Math.cos(r), sa = Math.sin(r);
      m.forEach(c => { const x = c.cx - cx, z = c.cz - cz; c.cx = +(cx + x * ca - z * sa).toFixed(2); c.cz = +(cz + x * sa + z * ca).toFixed(2); c.rot = ((c.rot || 0) + arg + 360) % 360; c.oya = (((c.oya || 0) - arg) % 360 + 360) % 360 })   // object quay theo cụm (như xoay parent trong Unity)
    })
  }
  else if (a === 'scale') { pushUndo(); cs.forEach(c => { if (!c.locked) c.kp = +clamp((c.kp || 1.05) * arg, 1, 1.6).toFixed(3) }) }
  else if (a === 'merge') { mergeUnits(cs); return }
  else if (a === 'grow') { growUnits(cs, arg); return }
  else if (a === 'rr') { reroll('clump'); return }
  else if (a === 'copy') { copySel(); return }
  reeval(true)
}
export function reroll(scope) {
  const L = S.L, B = S.brief; if (!B) return; if (!L || scope === 'level') { runGen((S.cfg.seed * 7919 + 13) % 999983); return }
  const rng = mulberry(hash(Date.now())); const pick = a => a[Math.floor(rng() * a.length)]; pushUndo(); let nid = newId(); const ids = () => nid++;
  if (scope === 'clump') {
    const us = new Set(selC().filter(c => !c.locked && c.uid != null && c.uid >= 0 && !['open', 'bomb', 'haz'].includes(c.kind)).map(c => c.uid)); if (!us.size) { toast('Chọn unit chưa khoá trước'); S.undo.pop(); return }
    for (const uid of us) {
      const mem = L.clumps.filter(c => c.uid === uid); const cnt = {}; mem.forEach(c => slotsOf(c).forEach(s => { const k = s.r; cnt[k] = cnt[k] || { t: s.t, n: 0 }; cnt[k].n++ }));
      const cx = mem.reduce((a, c) => a + c.cx, 0) / mem.length, cz = mem.reduce((a, c) => a + c.cz, 0) / mem.length; const gk = Object.keys(cnt).find(r => /^G/.test(r)); const tok = gk ? { role: gk, t: cnt[gk].t, n: cnt[gk].n } : null;
      let built = null, type; for (let t = 0; t < 8 && !built; t++) {
        const P = Object.entries(cnt).filter(([r]) => r !== gk && r !== 'F').map(([r, v]) => ({ role: r, t: v.t, left: v.n })); const F = { left: cnt.F ? cnt.F.n : 0 };
        const opts = (tok ? (tok.n === 1 ? ['solo', 'sframe', 'flower5', 'cage'] : GOAL_UNITS) : SUP_UNITS).filter(o => o !== mem[0].utype); type = pick(opts); const ly = UB[type]({ P, F, rng, pick, tp: 2 }, tok);
        if (!ly || (tok && !ly.some(l => l.role === tok.role))) continue;
        const loc = unitLocal(type, ly, L.mainRot || 0); let R0 = loc.r; P.forEach(p => { if (p.left > 0) { const r = Math.max(R0 + FP(p.t) * .9, p.left * pw(p.t) / TAU); ly.push({ pat: 'ringR', n: p.left, r, t: p.t, role: p.role }); R0 = r + FP(p.t) / 2; p.left = 0 } });
        if (F.left > 0) { const r = Math.max(R0 + FP(1) * .9, F.left * pw(1) / TAU); ly.push({ pat: 'ringR', n: F.left, r, t: cnt.F.t, role: 'F' }) } built = ly
      }
      if (!built) continue; const rot = ['boxL', 'bars', 'checker', 'fort', 'dia2', 'gift', 'sframe'].includes(type) ? (L.mainRot || 0) : 0; const cl = buildUnitAt(type, built, cx, cz, rot, ids); const lm = mem.some(c => c.lm);
      cl.forEach(c => { c.uid = uid; c.lm = lm; c.did = mem[0].did; c.ax = c.cx; c.az = c.cz }); L.clumps = L.clumps.filter(c => c.uid !== uid).concat(cl); S.sel = new Set(cl.map(c => c.id))
    }
  }
  else if (scope === 'filler') {
    const st = L.clumps.filter(c => ['fence', 'stitch'].includes(c.utype) && !c.locked); const cnt = {}; st.forEach(c => slotsOf(c).forEach(s => { cnt[s.r] = cnt[s.r] || { t: s.t, n: 0 }; cnt[s.r].n++ }));
    L.clumps = L.clumps.filter(c => !st.includes(c)); const P = Object.entries(cnt).filter(([r]) => r !== 'F' && !/^G/.test(r)).map(([r, v]) => ({ role: r, t: v.t, left: v.n })); const F = { left: (cnt.F ? cnt.F.n : 0) + 4 };
    const goalsLeft = Object.entries(cnt).filter(([r]) => /^G/.test(r));
    const O = L.outline; const H = new Map(), cs = 3; const add = (x, z, r) => { const k = Math.floor(x / cs) + ',' + Math.floor(z / cs); let a = H.get(k); if (!a) H.set(k, a = []); a.push([x, z, r]) }; L.clumps.forEach(c => { if (c.kind === 'bomb' || c.kind === 'haz') return; slotsOf(c).forEach(s => add(s.x, s.z, FP(s.t) / 2)) });
    const free = (X, Z, r, gap) => { const n = Math.ceil((r + gap + 6.2) / cs), ix = Math.floor(X / cs), iz = Math.floor(Z / cs); for (let i = -n; i <= n; i++)for (let j = -n; j <= n; j++) { const a = H.get((ix + i) + ',' + (iz + j)); if (a) for (const q of a) if (hyp(q[0] - X, q[1] - Z) < r + q[2] + gap) return false } return true };
    let uidN = Math.max(0, ...L.clumps.map(c => c.uid | 0)) + 1; const placed = unitsOf(L.clumps).map(u => ({ x: u.x, z: u.z, r: u.r, type: u.type }));
    const commit = (type, layers, ux, uz, urot, U) => { const cl = buildUnitAt(type, layers, ux, uz, urot, ids); const uid = uidN++; cl.forEach(c => { c.uid = uid; c.did = 0; c.ax = c.cx; c.az = c.cz }); L.clumps.push(...cl); U.pts.forEach(([x, z, r]) => add(x + ux, z + uz, r)); placed.push({ x: ux, z: uz, r: U.r, type }); return cl };
    for (const [r, v] of goalsLeft) { let left = v.n; while (left > 0) { const n = Math.min(6, left); left -= n; P.push({ role: r, t: v.t, left: n }) } }
    if (O) stitchHoles(O, L.spawn, P, F, free, L.clumps, commit, rng, t => clamp(.8 * FP(t), 1, 2.2), placed);
    const rest = P.reduce((a, p) => a + p.left, 0); if (rest) toast(`Còn ${rest} object chưa đặt lại được. Undo nếu cần.`)
  }
  reeval(true)
}
