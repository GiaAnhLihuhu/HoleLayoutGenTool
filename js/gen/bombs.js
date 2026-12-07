// gen/bombs.js — Đặt bomb theo mốc tiến độ.
import { hyp } from '../core/math.js';
import { FP } from '../core/state.js';
import { BSCALE, allowedKinds } from './layout-util.js';
import { freeGap } from './mosaic.js';
import { radOf } from './patterns.js';
import { zoneIdx } from '../sim/zones.js';

export function addBombsM(L, clumps, B, rng, ids, free, O, oRad, bandOf) {
  const kinds = allowedKinds(B); if (!kinds.length) return;
  for (const sz of ['S', 'M', 'L']) for (let i = 0; i < (B.bomb[sz] | 0); i++) {
    const zone = (B.place[sz] || 50) / 100; const br = .6 * BSCALE[sz]; const inZ = (x, z) => Math.abs(bandOf(x, z) - zone) < .14; let pos = null, kind = 'B1';
    for (const k of kinds.slice().sort(() => rng() - .5)) {
      if (k === 'B2') { const c = clumps.find(c => c.utype === 'eye' && c.pat === 'ringR' && c.n > 8 && inZ(c.cx, c.cz) && !clumps.some(o => o.uid === c.uid && o.pat === 'pile') && !clumps.some(b => b.kind === 'bomb' && b.uid === c.uid)); if (c) { pos = [c.cx, c.cz]; kind = k; break } }
      else if (k === 'B6') { const c = clumps.find(c => c.pat === 'tower' && inZ(c.cx, c.cz) && !clumps.some(b => b.kind === 'bomb' && hyp(b.cx - c.cx, b.cz - c.cz) < .5)); if (c) { pos = [c.cx, c.cz]; kind = k; break } }
      else if (k === 'B4') { const gs = clumps.filter(c => /^G/.test(c.role) && c.kind === 'unit' && inZ(c.cx, c.cz)); if (gs.length) { const g = gs[Math.floor(rng() * gs.length)]; const p = freeGap(O, clumps, rng, br + .4, (x, z) => hyp(x - g.cx, z - g.cz) < radOf(g) + FP(g.tier) * 2.5, L.spawn, oRad); if (p) { pos = p; kind = k; break } } }
      else { const p = freeGap(O, clumps, rng, br + .5, inZ, L.spawn, oRad); if (p) { pos = p; kind = 'B1'; break } }
    }
    if (!pos) { pos = freeGap(O, clumps, rng, br + .3, (x, z) => Math.abs(bandOf(x, z) - zone) < .3, L.spawn, oRad); kind = 'B1' } if (!pos) continue;
    clumps.push({ id: ids(), uid: -1, kind: 'bomb', pat: 'bomb', n: 1, tier: 1, role: 'B', size: sz, bk: kind, cx: pos[0], cz: pos[1], rot: 0, ops: [], kp: 1, did: zoneIdx(L.districts, bandOf(pos[0], pos[1])), name: 'Bomb ' + sz + ' · ' + kind })
  }
}
