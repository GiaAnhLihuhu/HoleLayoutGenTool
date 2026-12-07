// eval/evaluate.js — Chấm điểm bố cục và sinh danh sách check (đỏ / vàng).
import { DENS, INC } from '../core/constants.js';
import { PI, TAU, clamp, hyp } from '../core/math.js';
import { FP, S, cost, maxStageTbl } from '../core/state.js';
import { allowedKinds, bboxOf, inOutline, regionOf, slotIndex } from '../gen/layout-util.js';
import { radOf, slotsOf } from '../gen/patterns.js';
import { simGreedy } from '../sim/greedy.js';
import { groundSim } from '../sim/ground.js';
import { makeZones, progFn, zoneIdx } from '../sim/zones.js';

export function unitsOf(cl) {
  const M = new Map(); for (const c of cl) {
    if (c.kind === 'bomb' || c.kind === 'haz') continue; const k = c.uid ?? ('c' + c.id); let u = M.get(k); if (!u) M.set(k, u = { uid: k, type: c.utype || c.kind, cl: [], slots: [], roles: new Set(), lm: false }); u.cl.push(c); if (c.lm) u.lm = true;
    for (const s of slotsOf(c)) { u.slots.push(s); u.roles.add(s.r) }
  }
  for (const u of M.values()) {
    const n = u.slots.length || 1; u.x = u.slots.reduce((a, s) => a + s.x, 0) / n; u.z = u.slots.reduce((a, s) => a + s.z, 0) / n; u.r = Math.max(.6, ...u.slots.map(s => hyp(s.x - u.x, s.z - u.z) + FP(s.t) / 2));
    let sxx = 0, szz = 0, sxz = 0; u.slots.forEach(s => { const dx = s.x - u.x, dz = s.z - u.z; sxx += dx * dx; szz += dz * dz; sxz += dx * dz }); const tr = sxx + szz, det = sxx * szz - sxz * sxz; const l1 = tr / 2 + Math.sqrt(Math.max(0, tr * tr / 4 - det)), l2 = tr / 2 - Math.sqrt(Math.max(0, tr * tr / 4 - det)); u.aspect = Math.sqrt(l1 / Math.max(l2, 1e-3))
  }
  return [...M.values()]
}
export const HOLLOW = ['eye', 'cage', 'guard', 'sframe', 'fort', 'gift', 'boxL', 'dia2', 'open', 'firework', 'tguard', 'flower5'];
export const SMALLU = ['fence', 'stitch', 'solo', 'belt', 'open'];
export function evaluate() {
  const L = S.L, B = S.brief; if (!L || !B) return null; const cl = L.clumps; const ck = []; const add = (code, lvl, msg, ids = []) => ck.push({ code, lvl, msg, ids });
  const bb0 = bboxOf(cl); const O = L.outline || { cx: (bb0.x0 + bb0.x1) / 2, cz: (bb0.z0 + bb0.z1) / 2, w: bb0.x1 - bb0.x0 + 3, h: bb0.z1 - bb0.z0 + 3, rc: 3 };
  const all = []; cl.forEach(c => { if (c.kind === 'bomb' || c.kind === 'haz') return; slotsOf(c).forEach(s => all.push({ s, c })) });
  const cnt = {}; all.forEach(({ s }) => cnt[s.r] = (cnt[s.r] || 0) + 1); const U = unitsOf(cl); const uOf = new Map(); U.forEach(u => u.cl.forEach(c => uOf.set(c.id, u)));
  const idsOfU = u => u.cl.map(c => c.id);
  B.goals.forEach((g, i) => { const r = 'G' + (i + 1); if ((cnt[r] || 0) !== g.n) add('GOAL_COUNT', 'red', `${r}: map có ${cnt[r] || 0}, brief cần ${g.n}`, cl.filter(c => c.role === r).map(c => c.id)) });
  const miss = [...B.goals, ...B.sup].filter(o => o.id && !S.byId.has(o.id)).map(o => o.id); if (S.cat.length && miss.length) add('ID_MISSING', 'red', 'Không có trong catalog: ' + miss.join(', '));
  const diff = [...B.goals, ...B.sup].filter(o => S.byId.get(o.id) && o.sheet && S.byId.get(o.id).pts !== o.sheet); if (diff.length) add('SIZE_DIFF', 'yel', 'Size trong sheet khác catalog (tool dùng size catalog): ' + diff.map(o => `${o.id} sheet ${o.sheet}, catalog ${S.byId.get(o.id).pts}`).join('; '));
  B.sup.forEach((s, i) => { const r = 'S' + (i + 1); if ((cnt[r] || 0) !== s.n) add('SUP_COUNT', 'yel', `${r}: map có ${cnt[r] || 0}, brief ${s.n}`) });
  /* growth */
  const maxSt = clamp((B.maxHole || 8) - 1, 1, maxStageTbl()); const pf = progFn(L); L.districts = makeZones(B);
  cl.forEach(c => { if (c.kind === 'bomb' || c.kind === 'haz') { c.did = zoneIdx(L.districts, pf.at(c.cx, c.cz)); return } const f = pf.byU.get(c.uid ?? ('c' + c.id)); c.did = zoneIdx(L.districts, f == null ? pf.at(c.cx, c.cz) : f) });
  const gs = simGreedy(L, maxSt); const gU = simGreedy(L, maxStageTbl());
  const lastG = Math.max(0, ...B.goals.map(g => g.size)); const ratio = lastG ? (gU.s + 1) / lastG : 0;
  const tgt = { Relief: 1.4, Bonus: 1, Normal: (B.level || 0) <= 100 ? 1.3 : 1.25, Hard: 1.15, 'Super Hard': 1.1, Extreme: 1.05 }[B.tag] || 1.25;
  if (lastG && (ratio < 1 || gs.leftG)) add('GROWTH_FAIL', 'red', `Size ratio ${ratio.toFixed(2)}${gs.leftG ? `, còn ${gs.leftG} goal không ăn được` : ''}`);
  else if (lastG && ratio < tgt - .04) add('GROWTH_TIGHT', 'yel', `Size ratio ${ratio.toFixed(2)} < target ${tgt}`);
  /* opening */
  const op = cl.find(c => c.kind === 'open'); const oT = (B.maxHole || 8) >= 6 ? 3 : 2; let oR = 3;
  if (!op) add('OPENING_RING', 'red', 'Thiếu vòng mở màn'); else {
    const os = slotsOf(op); oR = radOf(op); const angs = os.map(s => Math.atan2(s.z - L.spawn.z, s.x - L.spawn.x)).sort((a, b) => a - b);
    let gapA = 0; const r0 = Math.min(...os.map(s => hyp(s.x - L.spawn.x, s.z - L.spawn.z))) || 1; const thr = FP(1) / r0;
    angs.forEach((a, i) => { const g = (i ? a - angs[i - 1] : a + TAU - angs[angs.length - 1]); if (g > thr * 1.6) gapA += g }); const cov = 360 - gapA * 180 / PI;
    const pts = os.reduce((a, s) => a + INC[s.t], 0); const mt = Math.max(...os.map(s => s.t));
    if (cov < 330 || mt > oT || pts < cost(1)) add('OPENING_RING', 'red', `Phủ ${cov.toFixed(0)}°, tier max ${mt}, ${pts} điểm (cần ≥ ${cost(1)})`, [op.id]); L._openInfo = { cov, pts, mt };
    const bad = cl.filter(c => ['bomb', 'haz'].includes(c.kind) || c.pat === 'tower').filter(c => hyp(c.cx - L.spawn.x, c.cz - L.spawn.z) < oR + 4); if (bad.length) add('OPENING_SAFE', 'red', 'Bomb / hazard / tower trong vòng mở màn + 4 m', bad.map(c => c.id))
  }
  /* bombs */
  const maxD = L.maxD || Math.max(...[[O.cx - O.w / 2, O.cz - O.h / 2], [O.cx + O.w / 2, O.cz - O.h / 2], [O.cx - O.w / 2, O.cz + O.h / 2], [O.cx + O.w / 2, O.cz + O.h / 2]].map(([x, z]) => hyp(x - L.spawn.x, z - L.spawn.z)));
  const bandOf = (x, z) => pf.at(x, z);
  B.goals.forEach((g, i) => { const r = 'G' + (i + 1); const d = gs.done[r]; if (d) { let zi = 0; (gs.zx || []).forEach((x, q) => { if (x != null && d.x >= x - 1e-9) zi = q }); const z = L.districts[Math.min(zi, L.districts.length - 1)]; (z.goals = z.goals || []).push(r) } });
  L._zx = gs.zx;
  const bombs = cl.filter(c => c.kind === 'bomb'); const bz = bombs.filter(b => (B.level || 0) < 8 || Math.abs(bandOf(b.cx, b.cz) - (B.place[b.size] || 50) / 100) > .22).map(b => b.id);
  if (bz.length) add('BOMB_ZONE', 'red', `${bz.length} bomb sai zone L/M/S${(B.level || 0) < 8 ? ' (level < 8 không có bomb)' : ''}`, bz);
  const bc = { L: 0, M: 0, S: 0 }; bombs.forEach(b => bc[b.size]++); const want = allowedKinds(B).length ? B.bomb : { L: 0, M: 0, S: 0 };
  if (['L', 'M', 'S'].some(k => (bc[k] | 0) !== (want[k] | 0))) add('BOMB_COUNT', 'yel', `Bomb trên map L${bc.L}/M${bc.M}/S${bc.S}, brief L${B.bomb.L}/M${B.bomb.M}/S${B.bomb.S}${allowedKinds(B).length ? '' : ' (tag/level không cho bomb)'}`);
  /* ground */
  const G = groundSim(all.map(({ s }) => [s.x, s.z]).concat(bombs.map(b => [b.cx, b.cz])), [L.spawn.x, L.spawn.z]);
  if (G.islands > 1) add('ISLAND', 'yel', `Ground ra ${G.islands} đảo, Unity sẽ tự nối cầu`);
  /* gaps between units */
  const idx = slotIndex(cl, c => c.kind === 'bomb' || c.kind === 'haz'); const close = new Set(), ovl = new Set(); const gapNN = new Map();
  for (const { s, c } of all) {
    const u = uOf.get(c.id); for (const [o, oc] of idx.near(s.x, s.z, FP(s.t) / 2 + 6.5)) {
      const v = uOf.get(oc.id); if (v === u) continue; const e = hyp(o.x - s.x, o.z - s.z) - FP(s.t) / 2 - FP(o.t) / 2;
      if (!gapNN.has(u) || e < gapNN.get(u)) gapNN.set(u, e); if (e < -.05) { ovl.add(c.id); ovl.add(oc.id) } else if (e < .75) { close.add(c.id); close.add(oc.id) }
    }
  }
  if (ovl.size || close.size) add('GAP', ovl.size ? 'red' : 'yel', `${ovl.size ? ovl.size + ' cụm chồng lên nhau' : ''}${ovl.size && close.size ? ' · ' : ''}${close.size ? close.size + ' cụm sát nhau < 0.75 m' : ''}`, [...ovl, ...close]);
  /* empty areas */
  const holesP = []; for (let x = O.cx - O.w / 2; x <= O.cx + O.w / 2; x += 1.5)for (let z = O.cz - O.h / 2; z <= O.cz + O.h / 2; z += 1.5) {
    if (!inOutline(O, x, z, 1)) continue; let m = 1e9; for (const [o] of idx.near(x, z, 5)) m = Math.min(m, hyp(o.x - x, o.z - z) - FP(o.t) / 2);
    if (m <= Math.max(1.6, 1.25 * FP(1))) continue; if (U.some(u => HOLLOW.includes(u.type) && hyp(u.x - x, u.z - z) < u.r * .8)) continue; holesP.push({ x, z, c: Math.min(m, 5) })
  }
  const holes = []; holesP.sort((a, b) => b.c - a.c).forEach(h => { if (!holes.some(o => hyp(o.x - h.x, o.z - h.z) < o.c + 2.5)) holes.push(h) }); S.holes = holes;
  const edgeE = holes.filter(h => !inOutline(O, h.x, h.z, FP(1) * 1.5 + 2)).length;
  if (holes.length) add('EMPTY_AREA', 'yel', `${holes.length} chỗ trống > 3 u${edgeE ? ` (${edgeE} ở sát mép)` : ''}`);
  /* outward lines */
  const outS = cl.filter(c => c.kind !== 'bomb' && c.kind !== 'haz' && slotsOf(c).some(s => !inOutline(O, s.x, s.z, -.4))); const longU = U.filter(u => !['belt', 'fence'].includes(u.type) && u.slots.length >= 7 && u.aspect > 4);
  if (outS.length || longU.length) add('OUTWARD_LINE', 'red', `${outS.length ? outS.length + ' cụm nhô ra ngoài outline' : ''}${outS.length && longU.length ? ' · ' : ''}${longU.length ? longU.length + ' unit dạng dải dài (dài/rộng > 4)' : ''}`, outS.map(c => c.id).concat(longU.flatMap(idsOfU)));
  /* goal dispersion */
  const disp = []; B.goals.forEach((g, i) => {
    const r = 'G' + (i + 1); const sl = all.filter(a => a.s.r === r); if (!sl.length) return; const reg = Array(9).fill(0); let lft = 0, rgt = 0, top = 0, bot = 0;
    sl.forEach(({ s }) => { reg[regionOf(O, s.x, s.z)]++; if (s.x < O.cx) lft++; else rgt++; if (s.z < O.cz) bot++; else top++ }); const gu = U.filter(u => u.roles.has(r)); const k = gu.length;
    const present = reg.filter(v => v > 0).length, need = Math.min(k, 5), share = Math.max(...reg) / sl.length; const halves = [lft, rgt, top, bot].filter(v => v > 0).length;
    let adj = 0; for (let a = 0; a < gu.length; a++)for (let b = a + 1; b < gu.length; b++) { if (gu[a].type === 'open' || gu[b].type === 'open') continue; if (hyp(gu[a].x - gu[b].x, gu[a].z - gu[b].z) - gu[a].r - gu[b].r < 1.5) adj++ }
    disp.push({ r, present, need, share, halves, k, adj });
    if (present < need || (k >= 2 && halves < 4)) add('GOAL_SPREAD', 'yel', `${r}: có mặt ${present}/9 vùng (cần ≥ ${need})${k >= 2 && halves < 4 ? ', thiếu ở một nửa map' : ''}`, gu.flatMap(idsOfU));
    if (share > .4 || adj) add('GOAL_CLUMPED', share > .5 ? 'red' : 'yel', `${r}: vùng nhiều nhất giữ ${(share * 100).toFixed(0)}% goal${adj ? `, ${adj} cặp cụm kề nhau không có unit xen` : ''}`, gu.flatMap(idsOfU))
  });
  L._disp = disp;
  /* mix role, landmark, variety */
  const big = U.filter(u => !SMALLU.includes(u.type) && u.slots.length >= 12); const mixed = big.filter(u => u.roles.size >= 2); const mixR = big.length ? mixed.length / big.length : 1;
  if (mixR < .6) add('MIX_ROLE', 'yel', `${(mixR * 100).toFixed(0)}% unit lớn trộn ≥ 2 vai trò (cần ≥ 60%)`, big.filter(u => u.roles.size < 2).flatMap(idsOfU));
  const lms = U.filter(u => u.lm); const lmT = {}; lms.forEach(u => lmT[u.type] = (lmT[u.type] || 0) + 1); const lmRep = Math.max(0, ...Object.values(lmT));
  if (lms.length < 3 || lmRep < 2) add('LANDMARK', 'yel', `${lms.length} landmark${lmRep < 2 ? ', không có landmark lặp lại' : ''} (cần ≥ 3, lặp ≥ 2)`);
  const pc = {}; cl.forEach(c => { if (!['open', 'bomb', 'haz', 'poly'].includes(c.pat)) pc[c.pat] = (pc[c.pat] || 0) + 1 }); const types = Object.keys(pc).length;
  const totObj = all.length; const need = totObj >= 1200 ? 10 : totObj >= 600 ? 8 : 6; const ut = {}; big.forEach(u => ut[u.type] = (ut[u.type] || 0) + 1); const combos = Object.keys(ut).length; const utM = {}; big.filter(u => !u.lm).forEach(u => utM[u.type] = (utM[u.type] || 0) + 1); const nM = big.filter(u => !u.lm).length; const maxShare = nM ? Math.max(...Object.values(utM)) / nM : 0;
  const multi = new Set(U.filter(u => u.cl.length >= 3).map(u => u.type)).size;
  const opsU = new Set(cl.flatMap(c => c.ops || []).concat(cl.some(c => c.kp && c.kp !== 1.05) ? ['V2'] : [], U.some(u => u.cl.length >= 2) ? ['V4'] : [], mixed.length ? ['V14'] : [], lmRep >= 2 ? ['V16'] : [], (L.mainRot || 0) ? ['V13'] : [], cl.some(c => c.alt) ? ['V5'] : [])).size;
  if (types < need || combos < 4 || maxShare > .3) add('VARIETY', 'yel', `${types} loại pattern (cần ≥ ${need}), ${combos} combo, combo nhiều nhất ${(maxShare * 100).toFixed(0)}%`);
  /* balance */
  let bw = 0, bx = 0, bz2 = 0; all.forEach(({ s }) => { const w = FP(s.t) ** 2; bw += w; bx += s.x * w; bz2 += s.z * w }); const off = Math.max(Math.abs(bx / bw - O.cx) / O.w, Math.abs(bz2 / bw - O.cz) / O.h);
  if (off > .1) add('BALANCE', 'yel', `Trọng tâm lệch ${(off * 100).toFixed(0)}% cạnh map`);
  const bigOnly = U.filter(u => u.type !== 'guard' && u.slots.length >= 4 && u.slots.every(s => s.t >= 4) && !['solo', 'stitch'].includes(u.type)); if (bigOnly.length) add('BIG_ONLY', 'yel', `${bigOnly.length} unit toàn size ≥ 4 không có lớp nhỏ`, bigOnly.flatMap(idsOfU));
  /* score */
  const near = all.filter(a => bandOf(a.s.x, a.s.z) < .3 && !/^G/.test(a.s.r)); const supAll = all.filter(a => !/^G/.test(a.s.r)); const mt = arr => arr.length ? arr.reduce((x, a) => x + a.s.t, 0) / arr.length : 1;
  const bigNear = all.some(a => a.s.t >= 4 && hyp(a.s.x - L.spawn.x, a.s.z - L.spawn.z) < oR + 6); const Flow = clamp(1 - Math.max(0, mt(near) - mt(supAll)) / 1.5, 0, 1) * (bigNear ? .7 : 1);
  const xlSlots = lms.reduce((a, u) => a + u.slots.length, 0) / Math.max(1, all.length); const Hier = (lms.length >= 3 && lms.length <= 5 ? .5 : lms.length >= 2 ? .25 : 0) + (xlSlots >= .2 && xlSlots <= .45 ? .5 : clamp(.5 - Math.abs(xlSlots - .3) * 1.5, 0, .5));
  const Bal = clamp(1 - (off - .05) / .15, 0, 1);
  const gv = [...gapNN.values()]; const Spac = clamp((gv.length ? gv.filter(e => e >= .6 && e <= 2.8).length / gv.length : 1), 0, 1);
  const vmiss = (types < need) + (combos < 4) + (multi < 2) + (maxShare > .3) + (opsU < 5); const Var = clamp(1 - vmiss / 3, 0, 1);
  const Mrep = Object.values(ut).some(v => v >= 2); const Rhy = (lmRep >= 2 ? .5 : lmRep ? .2 : 0) + (Mrep ? .5 : 0);
  const fpSum = all.reduce((a, { s }) => a + FP(s.t) ** 2 * .785, 0); const oArea = O.w * O.h - (4 - PI) * O.rc * O.rc; const dens = fpSum / oArea; const dT = DENS[B.tag] || .35;
  const Cov = clamp(1 - holes.length * .06 - edgeE * .04, 0, 1) * clamp(1 - Math.max(0, Math.abs(dens - dT) - .08) / .2, 0, 1);
  const rd = big.filter(u => u.slots.length >= 5).length / Math.max(1, big.length); const Read = .5 * rd + .5 * Math.min(1, mixR / .6);
  const Gr = ck.some(c => c.code === 'GROWTH_FAIL') ? 0 : ck.some(c => c.code === 'GROWTH_TIGHT') ? .7 : 1;
  const Disp = disp.length ? disp.reduce((a, d) => a + .4 * Math.min(1, d.present / Math.max(1, d.need)) + .4 * (d.share <= .35 ? 1 : clamp(1 - (d.share - .35) / .2, 0, 1)) + .2 * (d.k < 2 || d.halves === 4 ? 1 : d.halves / 4) - (d.adj ? .1 : 0), 0) / disp.length : 1;
  const parts = { Flow, Hierarchy: Hier, Balance: Bal, Spacing: Spac, Variety: Var, Rhythm: Rhy, Coverage: Cov, Readability: Read, Growth: Gr, Dispersion: clamp(Disp, 0, 1) };
  const Wt = { Flow: 10, Hierarchy: 10, Balance: 10, Spacing: 12, Variety: 12, Rhythm: 8, Coverage: 12, Readability: 6, Growth: 8, Dispersion: 12 };
  const Sc = Object.keys(Wt).reduce((a, k) => a + Wt[k] * parts[k], 0);
  return { checks: ck, score: Sc, parts, Wt, gs, ratio, tgt, ground: G, total: all.length, cnt, types, need, dens, off, combos, opsU, uncapped: gU.s, units: U, O, disp, mixR, lms: lms.length };
}
