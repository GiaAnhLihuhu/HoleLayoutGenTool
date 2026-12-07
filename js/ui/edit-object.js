// ui/edit-object.js — Sửa từng object trong cụm (biến cụm thành custom) và hit-test slot.
import { reeval } from '../app/generate.js';
import { pushUndo, snap } from '../app/history.js';
import { hyp, rad } from '../core/math.js';
import { FP, S } from '../core/state.js';
import { fillerId } from '../data/catalog.js';
import { slotsOf } from '../gen/patterns.js';

export function roleItem(r, t) { const b = S.brief; if (!b || !r) return null; if (r === 'F') return t ? fillerId(b, t) : null; const o = r[0] === 'G' ? b.goals[+r.slice(1) - 1] : r[0] === 'S' ? b.sup[+r.slice(1) - 1] : null; return o ? o.id : null }
export function customize(c) {
  if (c.custom) return; const ss = slotsOf(c); const r = -rad(c.rot || 0), ca = Math.cos(r), sa = Math.sin(r); c.orig = snap(c);
  c.pts = ss.map(s => { const x = s.x - c.cx, z = s.z - c.cz; return [+(x * ca - z * sa).toFixed(3), +(x * sa + z * ca).toFixed(3)] }); c.sr = ss.map(s => s.r); c.st = ss.map(s => s.t); c.sl = ss.map(s => s.l || 0); c.sid = ss.map(s => s.oid || null);
  c.origPat = c.pat; c.pat = 'poly'; c.n = c.pts.length; c.custom = true; delete c.wrap; delete c.alt; delete c.rings; c.ops = []; c.ver = (c.ver || 0) + 1; c._k = null
}
export function uncustomize(c) { if (!c.custom || !c.orig) return; const keep = { cx: c.cx, cz: c.cz, rot: c.rot, uid: c.uid, lm: c.lm, did: c.did, locked: c.locked }; const o = JSON.parse(c.orig); Object.keys(c).forEach(k => delete c[k]); Object.assign(c, o, keep); c.ver = (c.ver || 0) + 1 }
export function hitSlot(x, z) { const L = S.L; if (!L) return null; let best = null, bd = 1e9; for (const c of L.clumps) { if (c.kind === 'bomb' || c.kind === 'haz') continue; for (const s of slotsOf(c)) { const d = hyp(s.x - x, s.z - z) - FP(s.t) / 2; if (d < .4 && d < bd) { bd = d; best = { c, i: s.i } } } } return best }
export const objC = () => S.obj && S.L ? S.L.clumps.find(c => c.id === S.obj.id) : null;
export function objDelete() { const c = objC(); if (!c) return; pushUndo(); const i = S.obj.i;['pts', 'sr', 'st', 'sl', 'sid'].forEach(k => c[k] && c[k].splice(i, 1)); c.n = c.pts.length; c.ver++; if (!c.n) { S.L.clumps = S.L.clumps.filter(o => o !== c); S.obj = null } else S.obj.i = Math.min(i, c.n - 1); reeval(true) }
