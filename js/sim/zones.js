// sim/zones.js — Chia khu Mở màn → Khu n → Finale và tra tiến độ theo khoảng cách từ spawn.
import { hyp } from '../core/math.js';
import { slotsOf } from '../gen/patterns.js';

export function zoneMap(L) {
  const U = new Map(); for (const c of L.clumps) { if (c.kind === 'bomb' || c.kind === 'haz') continue; const k = c.uid ?? ('c' + c.id); let u = U.get(k); if (!u) U.set(k, u = { k, x: 0, z: 0, n: 0, open: c.kind === 'open' }); for (const s of slotsOf(c)) { u.x += s.x; u.z += s.z; u.n++ } }
  const us = [...U.values()].filter(u => u.n); us.forEach(u => { u.x /= u.n; u.z /= u.n; u.d = u.open ? -1 : hyp(u.x - L.spawn.x, u.z - L.spawn.z) }); us.sort((a, b) => a.d - b.d); const tot = us.reduce((a, u) => a + u.n, 0) || 1; let cum = 0;
  us.forEach(u => { u.p = (cum + u.n / 2) / tot; cum += u.n }); const byU = new Map(us.map(u => [u.k, u.p])); const at = (x, z) => { let b = 1, bd = 1e9; for (const u of us) { const d = hyp(u.x - x, u.z - z); if (d < bd) { bd = d; b = u.p } } return b }; return { byU, at, us }
}
export function progFn(L) { return zoneMap(L) }
export function makeZones(B) {
  const nd = B.goals.filter(g => g.n > 0).length; const m = nd >= 2 ? nd : nd === 1 ? 2 : 3; const D = [{ i: 0, name: 'Mở màn', p0: 0, p1: .1 }];
  for (let i = 1; i <= m; i++)D.push({ i, name: i === m ? 'Finale' : 'Khu ' + i, p0: +(.1 + .9 * (i - 1) / m).toFixed(3), p1: +(.1 + .9 * i / m).toFixed(3) }); return D
}
export const zoneIdx = (D, p) => { for (let i = D.length - 1; i >= 0; i--)if (p >= D[i].p0 - 1e-9) return i; return 0 };
