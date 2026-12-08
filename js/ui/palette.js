// ui/palette.js — Nhóm Thêm vào map: palette có preview, click đặt hoặc kéo thả.
import { reeval } from '../app/generate.js';
import { pushUndo } from '../app/history.js';
import { MINN, PN } from '../core/constants.js';
import { $, esc } from '../core/dom.js';
import { clamp } from '../core/math.js';
import { mulberry } from '../core/rng.js';
import { FP, S } from '../core/state.js';
import { UN } from '../gen/layout-util.js';
import { slotsOf } from '../gen/patterns.js';
import { UB, buildUnitAt, unitLocal } from '../gen/units.js';
import { newId } from './actions.js';
import { cv, supCol } from './draw.js';
import { closePicker } from './picker.js';
import { toast } from './toast.js';
import { findOverlaps, objectsOf } from '../sim/overlap.js';

export const PAL = { combo: ['flower5', 'sframe', 'dia2', 'eye', 'boxL', 'bars', 'fort', 'firework', 'tguard', 'guard', 'gift', 'mask', 'cage', 'fence', 'stitch'], pat: ['ring', 'dring', 'conc', 'grid', 'rows', 'diag', 'tri', 'arc', 'frame', 'spiral', 'flower', 'sunburst', 'pile', 'bubble', 'diamond', 'cross', 'hex', 'striped', 'star', 'heart', 'bagua'], other: ['tower', 'bomb-L', 'bomb-M', 'bomb-S', 'haz'] };
/** Vai trò support thứ k (bỏ qua dòng đã làm goal); không có thì filler. */
const supRole = k => { const r = (S.brief?.sup || []).map((o, i) => o.goal ? null : 'S' + (i + 1)).filter(Boolean); return r[k] || r[0] || 'F' };
/** Số object cho từng pattern đơn để hình ra đẹp nhất (đủ cạnh / đủ vòng, không hở không dính): đã soát bằng mắt ở size 2–3. */
export const BESTN = { ring: 12, dring: 20, conc: 19, grid: 16, rows: 12, diag: 16, tri: 15, arc: 9, frame: 16, spiral: 16, flower: 20, sunburst: 24, pile: 19, bubble: 18, diamond: 16, cross: 13, hex: 19, striped: 15, star: 25, heart: 16, bagua: 1 };
const roleT = r => { const B = S.brief; if (!B || !r) return 0; const o = r[0] === 'G' ? B.goals[+r.slice(1) - 1] : r[0] === 'S' ? B.sup[+r.slice(1) - 1] : null; return o?.size || 0; };
/** Dời cụm mới (giữ hình) tới chỗ trống gần điểm thả nhất để không dính vào cụm có sẵn: thử các vòng quanh điểm thả, bước 1 m, tới 24 m. */
export function placeFree(cl) {
  const others = objectsOf({ clumps: S.L.clumps });
  const hit = (dx, dz) => { const mine = objectsOf({ clumps: cl.map(c => ({ ...c, cx: c.cx + dx, cz: c.cz + dz, _k: null })) }); return findOverlaps(others.concat(mine)).some(([a, b]) => (a < others.length) !== (b < others.length)); };
  for (let r = 0; r <= 24; r += 1) { const k = r ? Math.max(6, Math.round(r * 2 * Math.PI / 1.5)) : 1;
    for (let j = 0; j < k; j++) { const a = j / k * Math.PI * 2, dx = r * Math.cos(a), dz = r * Math.sin(a); if (!hit(dx, dz)) { if (r) { cl.forEach(c => { c.cx = +(c.cx + dx).toFixed(2); c.cz = +(c.cz + dz).toFixed(2); }); toast(`Đã dời ${r} m để không dính cụm bên cạnh`); } return; } } }
}
export function palPools() { return { P: (S.brief?.sup || []).map((s, i) => ({ role: 'S' + (i + 1), t: s.size, left: s.goal ? 0 : 9999 })).filter(p => p.left), F: { left: 9999 } } }
export function comboLayers(v, seed, extra) { const { P, F } = palPools(); const rng = mulberry(seed || 7); const pick = a => a[Math.floor(rng() * a.length)]; return UB[v]({ P: extra ? P.concat(extra) : P, F, rng, pick, tp: 2 }, null) }
/** Object gợi ý cho size t: object theme của level (không phải container) → bất kỳ theme nào cùng size. */
export function suggestId(t) { const B = S.brief; const th = B?.theme; const ok = o => o.pts === t && o.k === 'none';
  return (S.cat.find(o => ok(o) && o.theme === th) || S.cat.find(ok) || S.cat.find(o => o.pts === t))?.id || null; }
/** Dựng combo luôn được: thử với support trong brief; thiếu size nào thì bù bằng object gợi ý (theme level trước), đánh dấu để thêm vào All objects. */
export function comboSure(v, seed) {
  const ly = comboLayers(v, seed); if (ly) return { ly, fill: null };
  const have = new Set(palPools().P.map(p => p.t)); const extra = [];
  for (let t = 1; t <= 9; t++) if (!have.has(t) && suggestId(t)) extra.push({ role: 'F', t, left: 9999, sug: true });
  for (let k = 0; k < 6; k++) { const l2 = comboLayers(v, (seed || 7) + k, extra); if (l2) return { ly: l2, fill: true }; }
  return { ly: null, fill: null };
}
export const PREV = new Map();
export function previewSVG(v) {
  if (PREV.has(v)) return PREV.get(v); let pts = [];
  try {
    if (PAL.combo.includes(v)) { const { ly } = comboSure(v, 3); if (ly) pts = unitLocal(v, ly, 0).pts }
    else if (PAL.pat.includes(v)) { const c = { id: -9, pat: v, n: BESTN[v] || Math.max(MINN[v] || 6, 16), tier: 2, role: 'S1', cx: 0, cz: 0, rot: 0, ops: [], kp: 1.05 }; pts = slotsOf(c).map(s => [s.x, s.z, FP(s.t) / 2, s.t]) }
  } catch (e) { }
  let svg; if (v.startsWith('bomb')) svg = `<svg viewBox="0 0 56 56" aria-hidden="true"><path d="M16 16L40 40M40 16L16 40" stroke="#d62f2f" stroke-width="5" stroke-linecap="round"/><text x="46" y="18" fill="#d62f2f" font-size="12" font-weight="700">${v.slice(5)}</text></svg>`;
  else if (v === 'haz') svg = `<svg viewBox="0 0 56 56" aria-hidden="true"><polygon points="28,8 45,18 45,38 28,48 11,38 11,18" fill="#8e44ad"/></svg>`;
  else if (v === 'tower') svg = `<svg viewBox="0 0 56 56" aria-hidden="true"><path d="M28 10L46 44H10Z" fill="#9b9588" stroke="#222" stroke-width="2"/><text x="40" y="20" font-size="12" font-weight="700" fill="currentColor">×3</text></svg>`;
  else { let m = 1; pts.forEach(p => m = Math.max(m, Math.abs(p[0]) + p[2], Math.abs(p[1]) + p[2])); const k = 25 / m; svg = `<svg viewBox="0 0 56 56" aria-hidden="true">${pts.map(p => `<circle cx="${(28 + p[0] * k).toFixed(1)}" cy="${(28 - p[1] * k).toFixed(1)}" r="${Math.max(.8, p[2] * k * .9).toFixed(1)}" fill="${supCol(p[3])}" stroke="#555" stroke-width=".4"/>`).join('')}</svg>` }
  PREV.set(v, svg); return svg
}
export function openPalette(btn) {
  if ($('#pal')) { $('#pal').remove(); return } closePicker(); const d = document.createElement('div'); d.id = 'pal'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Thư viện thêm vào map');
  const sec = (t, arr, lab) => `<h4>${t}</h4><div class="pg">${arr.map(v => `<button draggable="true" data-v="${v}" data-tip="Bấm rồi bấm lên map để đặt, hoặc kéo thả vào map.${PAL.combo.includes(v) ? ' Combo dùng support của brief, thêm ngoài số lượng brief.' : ''}">${previewSVG(v)}<span>${esc(lab(v))}</span></button>`).join('')}</div>`;
  d.innerHTML = `<div class="row" style="justify-content:space-between"><b>Thêm vào map</b><button id="palX" aria-label="Đóng" style="min-height:30px;padding:0 9px">×</button></div><p class="note" style="margin:2px 2px 4px">Bấm một mục rồi bấm lên map để đặt (giữ Shift khi bấm để đặt nhiều lần, Esc để thôi), hoặc kéo thả vào map.</p>` +
    sec('Combo (nhiều lớp, trộn vai trò)', PAL.combo, v => UN[v]) + sec('Pattern đơn', PAL.pat, v => PN[v]) + sec('Khác', PAL.other, v => v === 'tower' ? 'Tower ×3' : v === 'haz' ? 'Hazard' : 'Bomb ' + v.slice(5));
  document.body.append(d); const r = btn.getBoundingClientRect(); d.style.left = clamp(r.left, 8, innerWidth - Math.min(560, innerWidth - 16) - 8) + 'px'; d.style.top = (r.bottom + 6) + 'px';
  d.querySelectorAll('[data-v]').forEach(b => {
    b.onclick = () => { S.placing = b.dataset.v; cv.style.cursor = 'crosshair'; d.remove(); toast('Bấm lên map để đặt ' + (UN[S.placing] || PN[S.placing] || S.placing) + ' · Esc để thôi') };
    b.ondragstart = e => { e.dataTransfer.setData('application/x-hlt', b.dataset.v); e.dataTransfer.effectAllowed = 'copy' }
  });
  $('#palX').onclick = () => d.remove(); const out = e => { if (!d.isConnected) { removeEventListener('pointerdown', out); return } if (!d.contains(e.target) && !btn.contains(e.target)) { d.remove(); removeEventListener('pointerdown', out) } }; setTimeout(() => addEventListener('pointerdown', out), 0)
}
export function addItemAt(v, x, z) {
  const L = S.L; if (!L) return; if (PAL.combo.includes(v)) {
    const { ly, fill } = comboSure(v, Date.now() % 1e6); if (!ly) { toast('Catalog không có object phù hợp để dựng combo này'); return } pushUndo();
    let id = newId(); const rot = ['boxL', 'bars', 'checker', 'fort', 'dia2', 'gift', 'sframe'].includes(v) ? (L.mainRot || 0) : 0; const cl = buildUnitAt(v, ly, x, z, rot, () => id++); const uid = Math.max(0, ...L.clumps.map(c => c.uid | 0)) + 1;
    cl.forEach(c => { c.uid = uid; c.did = 0 }); placeFree(cl); cl.forEach(c => { c.ax = c.cx; c.az = c.cz });
    // Lớp bù (thiếu support đúng size): gán object gợi ý cụ thể → tự vào All objects (SL theo map), đổi ở đó là đổi hết.
    if (fill) { const add = new Set(); cl.forEach(c => { if (c.role === 'F' && c.kind !== 'path') { const id = suggestId(c.tier); if (id) { c.objId = id; add.add(id); } } (c.rings || []).forEach(g => { if (g.role === 'F') { const id = suggestId(g.t); if (id) { g.id = id; add.add(id); } } }); });
      if (add.size) toast(`Brief thiếu support đúng size cho combo này → dùng tạm ${[...add].join(', ')} (theme ${S.brief.theme || '—'}). Đã thêm vào All objects; đổi ở đó để thay hết.`); } L.clumps.push(...cl); S.sel = new Set(cl.map(c => c.id)); S.focusId = cl[0].id; reeval(true); return
  }
  addItem(v, x, z)
}
export function addItem(v, x, z) {
  const L = S.L; if (!L) return; pushUndo(); const id = newId(); if (x == null) { x = S.view.x; z = S.view.z } const base = { id, ops: [], kp: 1.05, rot: 0, locked: false, sd: id, cx: +x.toFixed(2), cz: +z.toFixed(2), did: 0, uid: Math.max(0, ...L.clumps.map(c => c.uid | 0)) + 1, utype: 'added' };
  let c; if (v.startsWith('bomb')) { const sz = v.slice(5); c = { ...base, kind: 'bomb', pat: 'bomb', n: 1, tier: 1, role: 'B', size: sz, bk: 'B1', name: 'Bomb ' + sz + ' · B1' } }
  else if (v === 'tower') c = { ...base, kind: 'unit', pat: 'tower', n: 3, tier: 2, role: supRole(1), name: 'Tower ×3' };
  else if (v === 'haz') c = { ...base, kind: 'haz', pat: 'haz', n: 1, tier: 1, role: 'H', name: 'Hazard' };
  else { const role = supRole(0); const t = roleT(role) || 2; c = { ...base, kind: 'unit', pat: v, n: BESTN[v] || Math.max(MINN[v] || 6, 12), tier: t, role, name: PN[v] }; }
  if (c.kind === 'unit') { c.n = slotsOf(c).length; placeFree([c]); }
  c.ax = c.cx; c.az = c.cz; L.clumps.push(c); S.sel = new Set([c.id]); reeval(true)
}
