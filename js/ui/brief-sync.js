// ui/brief-sync.js — Object vẽ tay hiện lên brief bên trái.
// Object lấy từ catalog (không có trong brief) khi vẽ xong được thêm thành một pack Support mới (đánh dấu drawn);
// slot vẽ chuyển sang vai trò của pack đó. Số lượng của pack "drawn" luôn bằng số trên map.
import { S } from '../core/state.js';
import { store } from '../core/store.js';
import { slotsOf } from '../gen/patterns.js';

export function syncDrawnToBrief() {
  const B = S.brief, L = S.L; if (!B || !L) return false;
  const idx = new Map(); B.goals.forEach((g, i) => g.id && idx.set(g.id, 'G' + (i + 1))); B.sup.forEach((o, i) => o.id && !idx.has(o.id) && idx.set(o.id, 'S' + (i + 1)));
  let changed = false;
  const roleFor = id => { let r = idx.get(id); if (!r) { const o = S.byId.get(id); B.sup.push({ id, n: 0, size: o?.pts || 1, sheet: o?.pts || 1, drawn: true }); r = 'S' + B.sup.length; idx.set(id, r); changed = true; } return r; };
  for (const c of L.clumps) {
    if (c.pat !== 'poly' || !c.sid) continue; let touched = false;
    c.sid.forEach((id, i) => { if (id && (!c.sr[i] || c.sr[i] === 'F')) { c.sr[i] = roleFor(id); c.sid[i] = null; touched = true; } });
    if (c.draw?.items) c.draw.items.forEach(it => { if (it.key.startsWith('id:')) { it.key = roleFor(it.key.slice(3)); touched = true; } });
    if (touched) { c.role = c.sr[0] || c.role; c.ver = (c.ver || 0) + 1; c._k = null; changed = true; }
  }
  if (S.draw?.items) S.draw.items.forEach(it => { if (it.key.startsWith('id:') && idx.has(it.key.slice(3))) it.key = idx.get(it.key.slice(3)); });
  // pack vẽ tay: số lượng = số trên map
  if (B.sup.some(o => o.drawn)) {
    const n = {}; for (const c of L.clumps) { if (c.kind === 'bomb' || c.kind === 'haz') continue; for (const s of slotsOf(c)) if (/^S/.test(s.r)) n[s.r] = (n[s.r] || 0) + 1; }
    B.sup.forEach((o, i) => { if (o.drawn) { const m = n['S' + (i + 1)] || 0; if (o.n !== m) { o.n = m; changed = true; } } });
  }
  if (changed) store.set('brief', B);
  return changed;
}
