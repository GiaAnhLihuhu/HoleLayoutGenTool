// ui/picker.js — Bảng chọn object có ảnh (thumbnail lấy từ img/cNN.json).
import { reeval } from '../app/generate.js';
import { pushUndo } from '../app/history.js';
import { $, esc } from '../core/dom.js';
import { clamp } from '../core/math.js';
import { S } from '../core/state.js';
import { store } from '../core/store.js';
import { fillerId } from '../data/catalog.js';
import { remapRoles, renderBrief } from './brief-form.js';
import { ICEXPAND, ICSHRINK } from './icons.js';
import { toast } from './toast.js';
import { hideTip } from './tooltip.js';

export const chunks = new Map();
export function chunk(i) { if (!chunks.has(i)) chunks.set(i, fetch(`img/c${String(i).padStart(2, '0')}.json`).then(r => r.ok ? r.json() : []).catch(() => [])); return chunks.get(i) }
export function fillThumbs(root) {
  root.querySelectorAll('[data-img]').forEach(el => {
    const v = el.dataset.img; if (!v) return; const [ic, ip] = v.split(':').map(Number);
    chunk(ic).then(a => { const b64 = a[ip]; if (b64 && /^[A-Za-z0-9+/=]+$/.test(b64)) el.style.backgroundImage = `url(data:image/webp;base64,${b64})` })
  })
}
export let pk = null;
export function objPicker(o) {
  closePicker(); const b = S.brief || {}; const cur = S.byId.get(o.cur); const pref = store.get('pick', { big: false, th: 72 });
  const d = document.createElement('div'); d.id = 'pick'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Chọn object'); if (pref.big) d.classList.add('big'); d.style.setProperty('--th', pref.th + 'px');
  d.innerHTML = `<div class="hd"><b>${esc(o.title || 'Chọn object')}</b><button id="pkB" class="ib" aria-label="${pref.big ? 'Thu gọn' : 'Mở rộng'}" data-tip="${pref.big ? 'Thu gọn bảng chọn' : 'Mở rộng bảng chọn gần full màn hình'}">${pref.big ? ICSHRINK : ICEXPAND}</button><button id="pkX" class="ib" aria-label="Đóng">×</button>
    <div class="row2"><input id="pkQ" placeholder="Tìm ID…" aria-label="Tìm ID" data-tip="Gõ một phần ID, ví dụ apple, cherry.">
    <select id="pkT" aria-label="Theme" data-tip="Lọc theo theme. Mặc định Mọi theme; object cùng theme level xếp trước. Tool nhớ lựa chọn."><option value="">Mọi theme</option>${S.themes.map(t => `<option ${t === (o.only ? '' : pref.theme) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
    <select id="pkS" aria-label="Size" data-tip="Lọc theo size. Mặc định giữ size của object đang chọn."><option value="">Mọi size</option>${Array.from({ length: 11 }, (_, i) => `<option value="${i + 1}" ${!o.only && (o.size || cur?.pts) === i + 1 ? 'selected' : ''}>Size ${i + 1}</option>`).join('')}</select>
    <input id="pkZ" type="range" min="48" max="160" step="8" value="${pref.th}" aria-label="Cỡ ảnh" data-tip="Kéo để đổi cỡ ảnh. Tool nhớ cỡ bạn chọn."></div></div>
    <div class="gr" id="pkG"></div><div class="ft" id="pkF"></div>`;
  document.body.append(d); if (!pref.big) {
    const r = (o.anchor || d).getBoundingClientRect(); const W = Math.min(580, innerWidth - 16), H = Math.min(620, innerHeight * .86);
    d.style.left = clamp(o.anchor ? r.left : (innerWidth - W) / 2, 8, innerWidth - W - 8) + 'px'; d.style.top = clamp(o.anchor ? (r.bottom + 6 + H < innerHeight ? r.bottom + 6 : r.top - H - 6) : (innerHeight - H) / 2, 8, innerHeight - H - 8) + 'px'
  }
  const draw = () => {
    const q = $('#pkQ').value.trim().toLowerCase(), t = $('#pkT').value, z = +$('#pkS').value || 0; const lim = d.classList.contains('big') ? 300 : 120;
    let a = S.cat.filter(c => (!o.only || o.only.includes(c.id)) && (!t || c.theme === t) && (!z || c.pts === z) && (!q || c.id.toLowerCase().includes(q))); const n = a.length;
    a.sort((x, y) => (x.theme === b.theme ? 0 : 1) - (y.theme === b.theme ? 0 : 1) || x.pts - y.pts || y.lv - x.lv || x.id.localeCompare(y.id)); a = a.slice(0, lim);
    $('#pkG').innerHTML = a.length ? a.map(c => `<button data-id="${esc(c.id)}" class="${cur && c.id === cur.id ? 'on' : ''}" data-tip="${esc(c.id)} · ${esc(c.theme)} · size ${c.pts} · màu ${esc(c.col)}"><span class="th" data-img="${c.ic >= 0 ? c.ic + ':' + c.ip : ''}"></span><span>${esc(c.id)}</span><span class="mu">size ${c.pts} · ${esc(c.theme)}</span></button>`).join('') : '<p class="mu sm" style="grid-column:1/-1">Không có object khớp bộ lọc.</p>';
    $('#pkF').textContent = n > lim ? `${n} kết quả, hiện ${lim} đầu tiên. Gõ thêm để lọc.` : `${n} kết quả`; fillThumbs($('#pkG'));
    $('#pkG').querySelectorAll('button').forEach(x => x.onclick = () => { o.onPick(x.dataset.id); closePicker() })
  };
  $('#pkQ').oninput = draw; $('#pkT').onchange = () => { if (!o.only) { pref.theme = $('#pkT').value; store.set('pick', pref) } draw() }; $('#pkS').onchange = draw; $('#pkX').onclick = closePicker;
  $('#pkZ').oninput = () => { pref.th = +$('#pkZ').value; d.style.setProperty('--th', pref.th + 'px'); store.set('pick', pref) };
  $('#pkB').onclick = () => { pref.big = !pref.big; store.set('pick', pref); const a = o.anchor; closePicker(); objPicker(o) }; draw(); $('#pkQ').focus();
  pk = e => { if (!d.contains(e.target) && !(o.anchor && o.anchor.contains(e.target))) closePicker() }; setTimeout(() => addEventListener('pointerdown', pk), 0)
}
export function openPicker(btn) {
  if (!btn) return; const key = btn.dataset.pick; const b = S.brief; const o = (key[0] === 'g' ? b.goals : b.sup)[+key.slice(1)]; const role = (key[0] === 'g' ? 'G' : 'S') + (+key.slice(1) + 1);
  if (key[0] === 'g') return goalPicker(btn, +key.slice(1));
  objPicker({ anchor: btn, cur: o.id, title: 'Chọn object cho ' + role, onPick: id => pickItem(key, id) })
}
/** Goal chỉ được chọn trong All objects (object chưa làm goal). i = chỉ số goal cần đổi, -1 = thêm goal mới. */
/** Số goal tối đa trong một level. */
export const MAXG = 5;
export function goalPicker(btn, i) {
  const b = S.brief; const cur = i >= 0 ? b.goals[i]?.id : null; const used = new Set(b.goals.map(g => g.id).filter(x => x && x !== cur));
  const only = [...new Set(b.sup.map(o => o.id).filter(x => x && !used.has(x) && S.byId.has(x)))];
  if (!only.length) { toast('Chưa có object nào để chọn làm goal. Thêm object vào All objects trước.'); return }
  objPicker({ anchor: btn, cur, only, title: i >= 0 ? 'Đổi goal G' + (i + 1) + ' (chọn trong All objects)' : 'Chọn goal từ All objects', onPick: id => setGoal(i, id) })
}
export function setGoal(i, id) {
  const b = S.brief; const c = S.byId.get(id); const src = b.sup.find(o => o.id === id); if (!c || !src) return;
  pushUndo(); const k = 'S' + (b.sup.indexOf(src) + 1);
  // Object trên map đang là support của dòng này → chuyển sang vai trò goal (Unity tính mọi prop cùng ID là goal).
  if (i < 0) { if (b.goals.length >= MAXG) return; b.goals.push({ id, n: src.n || 10, size: c.pts, sheet: src.sheet || c.pts, pat: '' }); remapRoles({ [k]: 'G' + b.goals.length }); }
  else { const g = b.goals[i]; const old = g.size; const role = 'G' + (i + 1); const oldRow = b.sup.findIndex(o => o.id === g.id);
    remapRoles({ [k]: role, [role]: oldRow >= 0 ? 'S' + (oldRow + 1) : 'F' }); g.id = id; g.size = c.pts; g.n = src.n || g.n;
    if (S.L && old !== c.pts) { S.L.clumps.forEach(k => { if (k.role === role) k.tier = c.pts; if (k.wrap && k.wrap.role === role) k.wrap.t = c.pts; if (k.alt && k.alt.role === role) k.alt.t = c.pts; (k.rings || []).forEach(r => { if (r.role === role) r.t = c.pts }) }); } }
  store.set('brief', b); renderBrief(); reeval(true)
}
export function closePicker() { const d = $('#pick'); if (d) d.remove(); const pl = $('#pal'); if (pl) pl.remove(); if (pk) { removeEventListener('pointerdown', pk); pk = null } hideTip() }
/** Đổi mọi chỗ trên map đang chỉ thẳng tới object oldId (object riêng, object của lớp/vòng, xen tier, mục vẽ) sang newId, size t.
 *  Object theo vai trò thì tự đổi vì vai trò trỏ về dòng brief. Trả số object đã đổi. */
export function replaceObjId(oldId, newId, t) {
  if (!S.L) return 0; let n = 0;
  for (const k of S.L.clumps) {
    let hit = false;
    if (k.sid) k.sid.forEach((v, j) => { if (v === oldId) { k.sid[j] = newId; if (k.st) k.st[j] = t; n++; hit = true; } });
    if (k.objId === oldId) { k.objId = newId; k.tier = t; n += k.n | 0; hit = true; }
    (k.rings || []).forEach(g => { if (g.id === oldId) { g.id = newId; g.t = t; n += g.n | 0; hit = true; } });
    if (k.interId === oldId) { k.interId = newId; hit = true; }
    if (k.draw?.items) k.draw.items.forEach(it => { if (it.key === 'id:' + oldId) it.key = 'id:' + newId; });
    if (hit) { k.ver = (k.ver || 0) + 1; k._k = null; }
  }
  if (S.draw?.items) S.draw.items.forEach(it => { if (it.key === 'id:' + oldId) it.key = 'id:' + newId; });
  return n;
}
/** Slot filler (vai trò F) đang hiện object oldId (vì oldId là support cùng size) → nhận vai trò role của dòng đó,
 *  để khi đổi object ở All objects thì mọi object đang hiện là oldId trên map đều đổi theo. Gọi TRƯỚC khi đổi brief. Trả số object. */
function claimFillers(oldId, role) {
  const B = S.brief; if (!S.L || !B) return 0; const isOld = t => fillerId(B, t) === oldId; let n = 0;
  for (const k of S.L.clumps) {
    if (k.kind === 'bomb' || k.kind === 'haz') continue; let hit = false;
    if (k.pat === 'poly' && k.sr) k.sr.forEach((r, j) => { if ((r || k.role) === 'F' && !k.sid?.[j] && isOld(k.st?.[j] ?? k.tier)) { k.sr[j] = role; n++; hit = true; } });
    if (k.pat !== 'poly' && k.role === 'F' && !k.objId && isOld(k.tier)) { k.role = role; n += k.n | 0; hit = true; }
    if (k.alt && (k.alt.role || 'F') === 'F' && isOld(k.alt.t || k.tier)) { k.alt.role = role; n += k.altN | 0; hit = true; }
    if (k.wrap && k.wrap.role === 'F' && isOld(k.wrap.t)) { k.wrap.role = role; n += k.wrap.n | 0; hit = true; }
    (k.rings || []).forEach(g => { if (g.role === 'F' && !g.id && isOld(g.t)) { g.role = role; n += g.n | 0; hit = true; } });
    if (hit) { k.ver = (k.ver || 0) + 1; k._k = null; }
  }
  return n;
}
/** Đổi size mọi chỗ trên map mang một trong các vai trò roles: cả lớp, wrap, alt, vòng, và từng điểm của lớp sửa tay / nét vẽ. */
function resizeRoles(roles, t) {
  for (const k of S.L.clumps) {
    let hit = false;
    if (roles.has(k.role)) { k.tier = t; hit = true; }
    if (k.wrap && roles.has(k.wrap.role)) { k.wrap.t = t; hit = true; }
    if (k.alt && roles.has(k.alt.role)) { k.alt.t = t; hit = true; }
    (k.rings || []).forEach(g => { if (roles.has(g.role) && !g.id) { g.t = t; hit = true; } });
    if (k.pat === 'poly' && k.sr && k.st) k.sr.forEach((r, j) => { if (roles.has(r || k.role) && !k.sid?.[j]) { k.st[j] = t; hit = true; } });
    if (hit) { k.ver = (k.ver || 0) + 1; k._k = null; }
  }
}
export function pickItem(key, id) {
  const b = S.brief; const i = +key.slice(1); const o = (key[0] === 'g' ? b.goals : b.sup)[i]; const c = S.byId.get(id); if (!c) return;
  if (key[0] === 's' && id !== o.id && b.sup.some(x => x.id === id)) { toast(id + ' đã có trong All objects. Sửa SL ở dòng đó thay vì thêm dòng trùng.'); return }
  if (S.L) pushUndo();
  const old = o.size; const oldId = o.id;
  const gk = oldId ? b.goals.findIndex(g => g.id === oldId) : -1; const roles = new Set([(key[0] === 'g' ? 'G' : 'S') + (i + 1)]); if (gk >= 0) roles.add('G' + (gk + 1));
  const nF = oldId && oldId !== id && key[0] === 's' && !o.goal ? claimFillers(oldId, 'S' + (i + 1)) : 0;
  o.id = id; o.size = c.pts;
  // Goal và dòng All objects cùng ID là một: đổi bên này thì bên kia đổi theo.
  if (oldId && key[0] === 's' && o.goal) b.goals.concat(b.sup).forEach(x => { if (x.id === oldId) { x.id = id; x.size = c.pts; } }); const role = (key[0] === 'g' ? 'G' : 'S') + (i + 1);
  const nRep = oldId && oldId !== id ? replaceObjId(oldId, id, c.pts) : 0;
  if (S.L && old !== c.pts) resizeRoles(roles, c.pts);
  const msg = [];
  if (nRep) msg.push(`${nRep} object đặt riêng`);
  if (nF) msg.push(`${nF} object filler đang dùng ${oldId} (nay mang vai trò ${role})`);
  if (msg.length) toast(`Đã đổi sang ${id}: ${msg.join(' + ')}.`);
  if (S.L && old !== c.pts) toast(`${role} đổi size ${old} → ${c.pts}. Mọi object ${role} trên map đã cập nhật; nên Gen lại để bố cục chuẩn.`);
  store.set('brief', b); renderBrief(); reeval(true)
}
