// sim/greedy.js — Mô phỏng người chơi ăn tham lam theo khu để đo thứ tự hoàn thành goal.
import { INC } from '../core/constants.js';
import { clamp, hyp } from '../core/math.js';
import { cost } from '../core/state.js';
import { slotsOf } from '../gen/patterns.js';

export function simGreedy(L, maxSt) {
  const units = new Map(); for (const c of L.clumps) {
    if (c.kind === 'bomb' || c.kind === 'haz') continue; const k = c.uid ?? ('c' + c.id); let u = units.get(k); if (!u) units.set(k, u = { x: 0, z: 0, n: 0, items: [], uid: k, zone: c.did });
    for (const s of slotsOf(c)) { u.items.push({ t: s.t, g: /^G/.test(s.r) ? s.r : null }); u.x += s.x; u.z += s.z; u.n++ }
  }
  const U = [...units.values()].filter(u => u.n); U.forEach(u => { u.x /= u.n; u.z /= u.n; u.items.sort((a, b) => a.t - b.t) });
  const total = U.reduce((a, u) => a + u.n, 0) || 1; let s = 0, col = 0, eaten = 0, px = L.spawn.x, pz = L.spawn.z; const tl = [[0, 0]]; const done = {}; const gLeft = {}; U.forEach(u => u.items.forEach(i => { if (i.g) gLeft[i.g] = (gLeft[i.g] || 0) + 1 }));
  const zx = []; let curZ = -1; for (let it = 0; it < 5000; it++) {
    let best = null, bd = 1e9, bz = 1e9; for (const u of U) { if (!u.items.length || u.items[0].t > s + 1) continue; const zz = u.zone ?? 0; const d = hyp(u.x - px, u.z - pz); if (zz < bz || (zz === bz && d < bd)) { bz = zz; bd = d; best = u } } if (!best) break; if (bz > curZ) { for (let q = curZ + 1; q <= bz; q++)zx[q] = eaten / total; curZ = bz }
    if (best.first == null) best.first = eaten / total; while (best.items.length && best.items[0].t <= s + 1) {
      const i = best.items.shift(); col += INC[clamp(i.t, 1, 11)]; eaten++; if (s < maxSt && col >= cost(s + 1)) { col -= cost(s + 1); s++ }
      if (i.g) { gLeft[i.g]--; if (!gLeft[i.g]) done[i.g] = { x: eaten / total, s } } if (eaten % 3 === 0 || !best.items.length) tl.push([eaten / total, s])
    }
    if (best.first == null) best.first = Math.max(0, (eaten - 1) / total); px = best.x; pz = best.z
  }
  const left = U.reduce((a, u) => a + u.items.length, 0); const leftG = U.reduce((a, u) => a + u.items.filter(i => i.g).length, 0); tl.push([eaten / total, s]);
  return { s, tl, done, left, leftG, total, zx, units: U.map(u => ({ uid: u.uid, x: u.x, z: u.z, first: u.first == null ? 1 : u.first })) }
}
