// ui/count-badge.js — Góc trên phải của map: số lượng goal / support trên map so với brief.
// Vẽ tự do: số trên map có thể vượt đề xuất; bấm "Chấp thuận" để ghi số trên map vào brief.
import { $, esc } from '../core/dom.js';
import { S } from '../core/state.js';
import { store } from '../core/store.js';
import { slotsOf } from '../gen/patterns.js';
import { fillerId } from '../data/catalog.js';

/** Đếm theo vai trò G/S; object riêng trùng ID của brief cũng tính vào vai trò đó. */
export function mapCounts() {
  const B = S.brief; const n = {}; if (!S.L || !B) return n;
  const byId = new Map(); B.goals.forEach((g, i) => g.id && byId.set(g.id, 'G' + (i + 1))); B.sup.forEach((o, i) => o.id && !byId.has(o.id) && byId.set(o.id, 'S' + (i + 1)));
  for (const c of S.L.clumps) { if (c.kind === 'bomb' || c.kind === 'haz') continue; for (const s of slotsOf(c)) { const r = s.oid ? byId.get(s.oid) : (s.r !== 'F' ? s.r : null); if (r) n[r] = (n[r] || 0) + 1; } }
  return n;
}
/** Đếm thật trên map theo object ID (giống file Unity): object riêng → vai trò → filler. f = phần đến từ filler. */
export function realCounts() {
  const B = S.brief; const n = {}, f = {}, sizes = []; if (!S.L || !B) return { n, f, sizes };
  const rid = r => r && r[0] === 'G' ? B.goals[+r.slice(1) - 1]?.id : r && r[0] === 'S' ? B.sup[+r.slice(1) - 1]?.id : null;
  for (const c of S.L.clumps) { if (c.kind === 'bomb' || c.kind === 'haz') continue; for (const s of slotsOf(c)) {
    let id = s.oid || rid(s.r); if (!id) { id = fillerId(B, s.t); if (id) f[id] = (f[id] || 0) + 1; }
    if (id) n[id] = (n[id] || 0) + 1; sizes.push(S.byId.get(id)?.pts || s.t || 1);
  } }
  return { n, f, sizes };
}
export function renderCountBadge() {
  let el = $('#cntBadge'); const st = $('#stage'); if (!st) return;
  if (!el) { el = document.createElement('div'); el.id = 'cntBadge'; st.append(el); }
  const B = S.brief; if (!S.L || !B) { el.hidden = true; return; }
  const n = mapCounts(); const over = [];
  B.goals.forEach((g, i) => { const r = 'G' + (i + 1); if ((n[r] || 0) > (g.n | 0)) over.push([r, g, n[r]]); });
  B.sup.forEach((o, i) => { const r = 'S' + (i + 1); if ((n[r] || 0) > (o.n | 0)) over.push([r, o, n[r]]); });
  if (!over.length) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = `<b>Vượt số lượng đề xuất</b>${over.map(([r, o, m]) => `<div>${r} · ${esc(o.id || '')}: <b>${m}</b> / ${o.n | 0} <span class="up">+${m - (o.n | 0)}</span></div>`).join('')}
    <button id="cntOk" data-tip="Ghi số trên map vào brief (vẽ tự do). Undo được bằng cách sửa lại số trong brief.">Chấp thuận</button>`;
  $('#cntOk').onclick = async () => {
    over.forEach(([, o, m]) => { o.n = m; }); store.set('brief', B);
    const { renderBrief } = await import('./brief-form.js'); renderBrief(); renderCountBadge();
  };
}
