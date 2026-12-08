// ui/layers.js — Phần "Các lớp" của bảng sửa cụm: dùng chung cho vòng mở màn và mọi unit.
// Một unit = nhiều lớp xếp trong → ngoài. Với vòng mở màn, mỗi vòng (c.rings[k]) là một lớp;
// với unit thường, mỗi clump cùng uid là một lớp. Mỗi lớp sửa được: object, vai trò, size, số lượng;
// thêm lớp trong cùng / ngoài cùng; xoá; ↑ ↓ đổi nội dung với lớp kề (giữ nguyên hình).
import { reeval } from '../app/generate.js';
import { pushUndo } from '../app/history.js';
import { GCOL, PN } from '../core/constants.js';
import { esc } from '../core/dom.js';
import { PI, TAU, clamp, hyp } from '../core/math.js';
import { FP, R, S } from '../core/state.js';
import { num } from '../data/brief-parse.js';
import { fillerId } from '../data/catalog.js';
import { PAT, radOf, slotsOf } from '../gen/patterns.js';
import { newId } from './actions.js';
import { supCol } from './draw.js';
import { objPicker } from './picker.js';
import { toast } from './toast.js';
import { store } from '../core/store.js';
import { setClumpPat } from './edit-object.js';

const PITCH = 1.05;
const roleList = () => ['F', ...S.brief.goals.map((g, i) => 'G' + (i + 1)), ...S.brief.sup.map((s, i) => 'S' + (i + 1))];
const roleObj = r => r[0] === 'G' ? S.brief.goals[+r.slice(1) - 1] : r[0] === 'S' ? S.brief.sup[+r.slice(1) - 1] : null;
const roleSize = r => roleObj(r)?.size || 0;
const chipCol = (role, t) => /^G/.test(role) ? GCOL[role] : role === 'F' ? '#ece6d8' : supCol(t);
const PATS = () => Object.keys(PAT).filter(p => !['open', 'bomb', 'haz', 'poly', 'tower'].includes(p) && PN[p]);

/** Danh sách lớp của unit chứa clump c, trong → ngoài. */
export function layersOf(c) {
  if (c.kind === 'open' && c.rings) return c.rings.map((g, k) => ({ ring: true, k, role: g.role, t: g.t, n: g.n, id: g.id || null, c }));
  const L = S.L; const mem = c.uid != null && c.uid >= 0 ? L.clumps.filter(o => o.uid === c.uid) : [c];
  const cx = mem.reduce((a, m) => a + m.cx, 0) / mem.length, cz = mem.reduce((a, m) => a + m.cz, 0) / mem.length;
  const inner = m => { const ss = slotsOf(m); return ss.length ? Math.min(...ss.map(s => hyp(s.x - cx, s.z - cz))) : 0; };
  // Lớp đã sửa tay (điểm tự do): vai trò / object / size hiển thị = giá trị chiếm đa số trong các điểm thật của lớp.
  const major = a => { const m = new Map(); a.forEach(v => m.set(v, (m.get(v) || 0) + 1)); let b = null, n = -1; m.forEach((k, v) => { if (k > n) { n = k; b = v; } }); return b; };
  return mem.map(m => { if (m.pat === 'poly' && m.pts) { const ss = slotsOf(m); const cnt = new Map(); ss.forEach(s => { const k = s.oid ? s.oid : s.r; cnt.set(k, (cnt.get(k) || 0) + 1); });
      return { ring: false, c: m, role: major(ss.map(s => s.r)) || m.role, t: major(ss.map(s => s.t)) || m.tier, n: ss.length, id: major(ss.map(s => s.oid || null)), d: inner(m), mixed: cnt.size > 1, mix: [...cnt].sort((a, b) => b[1] - a[1]) }; }
    return { ring: false, c: m, role: m.role, t: m.tier, n: m.n, id: m.objId || null, d: inner(m) }; }).sort((a, b) => a.d - b.d);
}

/** Object đang dùng cho lớp (để hiện ảnh). */
const layerObj = l => l.id || (l.role === 'F' ? fillerId(S.brief, l.t) : roleObj(l.role)?.id) || null;

export function layersHTML(c) {
  const ls = layersOf(c); const roles = roleList();
  const rows = ls.map((l, i) => {
    const oid = layerObj(l); const cat = oid && S.byId.get(oid);
    const fixedSize = !l.id && l.role !== 'F';
    const focus = !l.ring && l.c.id === S.focusId;
    return `<div class="ly${focus ? ' on' : ''}" data-li="${i}">
      <div class="lyh"><span class="chip" style="background:${chipCol(l.role, l.t)}"></span>
        <b>${l.ring ? 'Vòng ' + (i + 1) : 'Lớp ' + (i + 1)}</b>
        ${l.ring ? '' : l.c.pat === 'poly' ? `<span class="mu sm" style="flex:1">${l.c.draw ? 'Nét vẽ · bấm Vẽ lại để sửa' : 'Đã sửa tay' + (l.mixed ? ' · lẫn nhiều loại (đổi object / vai trò ở đây sẽ đặt cho cả lớp)' : '')}</span>` : `<select data-lf="pat" aria-label="Pattern lớp ${i + 1}" data-tip="Hình của lớp này.">${PATS().map(p => `<option value="${p}" ${p === l.c.pat ? 'selected' : ''}>${esc(PN[p])}</option>`).join('')}</select>`}
        <span class="sp"></span>
        <button class="ib" data-lm="-1" ${i === 0 ? 'disabled' : ''} aria-label="Lên" data-tip="Đổi nội dung (object, vai trò, size) với lớp bên trong. Hình giữ nguyên.">↑</button>
        <button class="ib" data-lm="1" ${i === ls.length - 1 ? 'disabled' : ''} aria-label="Xuống" data-tip="Đổi nội dung với lớp bên ngoài.">↓</button>
        <button class="ib" data-ld aria-label="Xoá lớp" data-tip="Xoá lớp này.">×</button></div>
      <div class="lyb">
        <button class="lyo" data-lo data-tip="${esc(oid || 'Chưa có object')} · bấm để đổi object cho cả lớp."><span class="th" data-img="${cat && cat.ic >= 0 ? cat.ic + ':' + cat.ip : ''}"></span><span>${esc(oid || '—')}</span></button>
        <label data-tip="Goal nào (G), pack support nào (S) hay filler (F). Đổi vai trò thì object và size đi theo vai trò.">Vai trò<select data-lf="role">${roles.map(r => `<option ${r === l.role && !l.id ? 'selected' : ''}>${r}</option>`).join('')}${l.id ? '<option selected value="">riêng</option>' : ''}</select></label>
        <label data-tip="${fixedSize ? 'Size theo object của vai trò (catalog).' : 'Size của filler / object riêng.'}">Size<input data-lf="t" type="number" min="1" max="11" value="${l.t}" ${fixedSize || l.id ? 'disabled' : ''}></label>
        <label data-tip="Số object trong lớp.">SL<input data-lf="n" type="number" min="1" value="${l.n}" ${!l.ring && l.c.pat === 'poly' ? 'disabled' : ''}></label>
      </div>${l.mix && l.mix.length > 1 ? `<div class="lymix" data-tip="Lớp này có nhiều loại object (nét vẽ nhiều mục / xen kẽ / sửa từng object). Đổi object hay vai trò ở trên sẽ đặt chung cho cả lớp.">${l.mix.slice(0, 5).map(([k, n]) => { const id = /^[GSF]\d*$/.test(k) ? (k === 'F' ? 'filler' : roleObj(k)?.id || k) : k; const r = /^[GS]\d+$/.test(k) ? k : (/^[GSF]\d*$/.test(k) ? 'F' : 'riêng'); return `<span class="chip" style="background:${chipCol(r === 'riêng' ? 'S' : r, 1)}"></span>${esc(r)} · ${esc(id)} ×${n}`; }).join(' &nbsp; ')}</div>` : ''}</div>`;
  }).join('');
  return `<h3 class="sec">Các lớp <span class="mu sm">trong → ngoài</span></h3>${rows}
    <div class="row" style="margin-top:6px;align-items:center"><label class="sm" style="display:flex;gap:6px;align-items:center;margin:0;color:var(--ink)" data-tip="Hình của lớp sẽ thêm. Chữ nhật: ôm sát cụm hiện tại. Tool nhớ lựa chọn.">Hình<select id="layShape">${[['ring', 'Tròn'], ['rect', 'Chữ nhật'], ['square', 'Vuông'], ['diamond', 'Thoi'], ['tri', 'Tam giác']].map(([k, l]) => `<option value="${k}" ${store.get('layShape', 'ring') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label><button data-la="in" data-tip="Thêm một lớp vào trong cùng (nếu còn chỗ).">+ Lớp trong</button><button data-la="out" data-tip="Thêm một lớp bao ngoài cùng, cùng object với lớp ngoài cùng hiện tại.">+ Lớp ngoài</button></div>`;
}

/* ---------- thao tác ---------- */
function relayoutRings(c) {
  const rs = c.rings; for (let k = 1; k < rs.length; k++) rs[k].r = +(rs[k - 1].r + (FP(rs[k - 1].t) + FP(rs[k].t)) / 2 * PITCH).toFixed(2);
  rs.forEach(g => { g.n = Math.max(3, Math.round(TAU * g.r / (FP(g.t) * PITCH))); });
  c.n = rs.reduce((a, g) => a + g.n, 0);
}
/** Lớp đã sửa tay: ghi vai trò / object / size cho mọi điểm của lớp (slotsOf đọc theo từng điểm, không theo c.role). */
function writeAll(c, role, id, t) { if (c.pat !== 'poly' || !c.pts) return; const n = c.pts.length; c.sr = Array(n).fill(role); c.sid = Array(n).fill(id || null); c.st = Array(n).fill(t); c.ver = (c.ver || 0) + 1; c._k = null; }
function setRole(l, r) {
  const sz = roleSize(r) || l.t;
  if (l.ring) { const g = l.c.rings[l.k]; g.role = r; delete g.id; g.t = sz; relayoutRings(l.c); }
  else { l.c.role = r; delete l.c.objId; l.c.tier = sz; writeAll(l.c, r, null, sz); }
}
function setObj(l, id) {
  const o = S.byId.get(id); if (!o) return;
  const r = roleList().find(x => roleObj(x)?.id === id);           // object của brief → dùng đúng vai trò đó
  if (r) return setRole(l, r);
  if (/^G/.test(l.role)) toast(`Lớp này là goal ${l.role}; đổi sang ${id} thì số ${l.role} trên map giảm ${l.n}.`);
  if (l.ring) { const g = l.c.rings[l.k]; g.id = id; g.t = o.pts; relayoutRings(l.c); }
  else { l.c.objId = id; l.c.tier = o.pts; writeAll(l.c, l.role, id, o.pts); }
}
function swap(a, b) {
  const pick = l => l.ring ? { ...l.c.rings[l.k] } : { role: l.role, tier: l.t, objId: l.id };
  const put = (l, v) => {
    if (l.ring) { const g = l.c.rings[l.k]; g.role = v.role; g.t = v.t; if (v.id) g.id = v.id; else delete g.id; }
    else { l.c.role = v.role; l.c.tier = v.tier; if (v.objId) l.c.objId = v.objId; else delete l.c.objId; writeAll(l.c, v.role, v.objId, v.tier); }
  };
  const va = pick(a), vb = pick(b);
  if (a.ring) { put(a, vb); put(b, va); relayoutRings(a.c); }
  else { put(a, vb); put(b, va); }
}
function addLayer(c, where) {
  const ls = layersOf(c);
  if (c.kind === 'open' && c.rings) {
    const rs = c.rings;
    if (where === 'out') { const l = rs[rs.length - 1]; rs.push({ r: +(l.r + FP(l.t) * PITCH).toFixed(2), t: l.t, n: 0, role: l.role, ...(l.id ? { id: l.id } : {}) }); }
    else {
      const f = rs[0]; const r = +(f.r - (FP(f.t) * 2) / 2 * PITCH).toFixed(2);
      if (r < R(0) + FP(f.t) / 2) { toast('Không còn chỗ bên trong: vòng trong cùng đã sát hố.'); return false; }
      rs.unshift({ r, t: f.t, n: 0, role: f.role, ...(f.id ? { id: f.id } : {}) });
    }
    relayoutRings(c); return true;
  }
  const L = S.L; let uid = c.uid;
  if (uid == null || uid < 0) { uid = Math.max(0, ...L.clumps.map(o => o.uid | 0)) + 1; c.uid = uid; }
  const mem = ls.map(l => l.c); const cx = mem.reduce((a, m) => a + m.cx, 0) / mem.length, cz = mem.reduce((a, m) => a + m.cz, 0) / mem.length;
  const ref = where === 'out' ? ls[ls.length - 1] : ls[0]; const t = ref.t; const p = FP(t) * PITCH;
  // Hình lớp mới: tròn / chữ nhật ôm cụm / vuông / thoi (chọn ở ô "Hình" cạnh nút).
  const shape = store.get('layShape', 'ring'); const g = FP(t) / 2 + p / 2;
  const pts = mem.flatMap(m => slotsOf(m).map(s => [s.x - cx, s.z - cz, FP(s.t) / 2]));
  let geo;
  if (where === 'out') {
    if (shape === 'rect' || shape === 'square') { let hx = Math.max(...pts.map(q => Math.abs(q[0]) + q[2])) + g, hz = Math.max(...pts.map(q => Math.abs(q[1]) + q[2])) + g; if (shape === 'square') hx = hz = Math.max(hx, hz);
      geo = { pat: 'frameR', hx: +hx.toFixed(2), hz: +hz.toFixed(2), n: Math.max(8, Math.round(4 * (hx + hz) / p)) }; }
    else if (shape === 'tri') { const N = [[0, -1], [Math.cos(PI / 6), Math.sin(PI / 6)], [-Math.cos(PI / 6), Math.sin(PI / 6)]];   // pháp tuyến 3 cạnh (đỉnh hướng lên)
      const ri = Math.max(...pts.flatMap(q => N.map(([a, b]) => q[0] * a + q[1] * b + q[2]))) + g; const R = 2 * ri; geo = { pat: 'triR', r: +R.toFixed(2), n: Math.max(6, Math.round(3 * Math.sqrt(3) * R / p)) }; }
    else if (shape === 'diamond') { const D = Math.max(...pts.map(q => Math.abs(q[0]) + Math.abs(q[1]) + q[2] * Math.SQRT2)) + g * Math.SQRT2; geo = { pat: 'diamondR', r: +D.toFixed(2), n: Math.max(8, Math.round(4 * D * Math.SQRT2 / p)) }; }
    else { const r = Math.max(...mem.map(m => hyp(m.cx - cx, m.cz - cz) + radOf(m))) + p / 2 + FP(t) / 2; geo = { pat: 'ringR', r: +r.toFixed(2), n: Math.max(6, Math.round(TAU * r / p)) }; }
  } else {
    const free = ls[0].d - FP(ls[0].t) / 2;                          // khoảng trống từ tâm tới lớp trong cùng
    if (free < FP(t) * .55) { toast('Không còn chỗ bên trong. Giảm số object hoặc giãn lớp trong cùng trước.'); return false; }
    const r = free - FP(t) / 2 - .1;
    if (r < p * .6) geo = { pat: 'ringR', r: 0, n: 1 };
    else if (shape === 'rect' || shape === 'square') { const h = r / Math.SQRT2; geo = { pat: 'frameR', hx: +h.toFixed(2), hz: +h.toFixed(2), n: Math.max(4, Math.round(8 * h / p)) }; }
    else if (shape === 'tri') geo = { pat: 'triR', r: +r.toFixed(2), n: Math.max(3, Math.round(3 * Math.sqrt(3) * r / p)) };
    else if (shape === 'diamond') geo = { pat: 'diamondR', r: +r.toFixed(2), n: Math.max(4, Math.round(4 * r * Math.SQRT2 / p)) };
    else geo = { pat: 'ringR', r: +r.toFixed(2), n: Math.max(3, Math.floor(TAU * r / p)) };
  }
  const nc = {
    id: newId(), uid, kind: 'unit', utype: c.utype || 'added', ...geo, tier: t, role: ref.role, ...(ref.id ? { objId: ref.id } : {}),
    cx: +cx.toFixed(2), cz: +cz.toFixed(2), ax: cx, az: cz, rot: 0, ops: [], kp: PITCH, sd: newId(), locked: false, did: c.did || 0, name: 'Lớp ' + (where === 'out' ? 'ngoài' : 'trong')
  };
  L.clumps.push(nc); S.focusId = nc.id; S.sel.add(nc.id); return true;
}
function delLayer(l) {
  if (l.ring) { if (l.c.rings.length <= 1) { toast('Vòng mở màn cần ít nhất 1 vòng.'); return false; } l.c.rings.splice(l.k, 1); l.c.rings[0].r = +Math.max(l.c.rings[0].r, R(0) + FP(l.c.rings[0].t)).toFixed(2); relayoutRings(l.c); return true; }
  S.L.clumps = S.L.clumps.filter(o => o !== l.c); S.sel.delete(l.c.id); if (S.focusId === l.c.id) S.focusId = null; return true;
}

export function bindLayers(el, c) {
  const ls = layersOf(c); const at = n => ls[+n.closest('[data-li]').dataset.li];
  const done = () => { c._k = null; ls.forEach(l => { l.c._k = null; }); reeval(true); };
  el.querySelectorAll('.ly').forEach(d => d.addEventListener('click', e => {
    const l = at(d); if (l.ring || e.target.closest('button,select,input')) return; S.focusId = l.c.id; S.sel.add(l.c.id); reeval(true);
  }));
  el.querySelectorAll('[data-lf]').forEach(i => i.onchange = () => {
    const l = at(i); const f = i.dataset.lf; const v = i.value; pushUndo();
    if (f === 'role') { if (v) setRole(l, v); }
    else if (f === 'pat') { setClumpPat(l.c, v); }
    else if (f === 't') { const t = clamp(num(v) | 0, 1, 11); if (l.ring) { l.c.rings[l.k].t = t; relayoutRings(l.c); } else if (l.c.pat === 'poly' && l.c.pts) { l.c.tier = t; l.c.st = l.c.pts.map(() => t); l.c.ver = (l.c.ver || 0) + 1; l.c._k = null; } else l.c.tier = t; }
    else if (f === 'n') { const n = Math.max(1, num(v) | 0); if (l.ring) { l.c.rings[l.k].n = n; l.c.n = l.c.rings.reduce((a, g) => a + g.n, 0); } else l.c.n = n; }
    done();
  });
  el.querySelectorAll('[data-lo]').forEach(b => b.onclick = () => {
    const l = at(b); objPicker({
      anchor: b, cur: layerObj(l), size: l.t, title: 'Object cho ' + (l.ring ? 'vòng ' : 'lớp ') + (ls.indexOf(l) + 1),
      onPick: id => { pushUndo(); setObj(l, id); done(); }
    });
  });
  el.querySelectorAll('[data-lm]').forEach(b => b.onclick = () => { const l = at(b); const j = ls.indexOf(l) + +b.dataset.lm; if (!ls[j]) return; pushUndo(); swap(l, ls[j]); done(); });
  el.querySelectorAll('[data-ld]').forEach(b => b.onclick = () => { pushUndo(); if (!delLayer(at(b))) { S.undo.pop(); return; } done(); });
  { const sh = el.querySelector('#layShape'); if (sh) sh.onchange = () => store.set('layShape', sh.value); }
  el.querySelectorAll('[data-la]').forEach(b => b.onclick = () => { pushUndo(); if (!addLayer(c, b.dataset.la)) { S.undo.pop(); return; } done(); });
}
