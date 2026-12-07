// ui/brief-sync.js — Object vẽ tay hiện lên brief bên trái.
// Object lấy từ catalog (không có trong brief) khi vẽ xong được thêm thành một pack Support mới (đánh dấu drawn);
// slot vẽ chuyển sang vai trò của pack đó. Object đổi riêng (sid / objId / id của vòng) cũng được thêm.
// Số lượng của pack "drawn" luôn bằng số trên map; về 0 thì dòng bị bỏ.
import { S } from '../core/state.js';
import { store } from '../core/store.js';
import { slotsOf } from '../gen/patterns.js';
import { remapRoles } from './brief-form.js';

export function syncDrawnToBrief() {
  const B = S.brief, L = S.L; if (!B || !L) return false;
  const idx = new Map(); B.goals.forEach((g, i) => g.id && idx.set(g.id, 'G' + (i + 1))); B.sup.forEach((o, i) => o.id && !idx.has(o.id) && idx.set(o.id, 'S' + (i + 1)));
  let changed = false;
  // Vai trò S của dòng đã làm goal (cờ goal) → đổi sang vai trò G tương ứng, để map, badge và file Unity khớp nhau.
  const fix = {}; B.sup.forEach((o, i) => { if (o.goal) { const g = B.goals.findIndex(x => x.id === o.id); if (g >= 0) fix['S' + (i + 1)] = 'G' + (g + 1); } });
  if (Object.keys(fix).length && L.clumps.some(c => [c.role, c.alt?.role, ...(c.sr || []), ...(c.rings || []).map(g => g.role)].some(r => r in fix))) { remapRoles(fix); changed = true; }
  const roleFor = id => { let r = idx.get(id); if (!r) { const o = S.byId.get(id); B.sup.push({ id, n: 0, size: o?.pts || 1, sheet: o?.pts || 1, drawn: true }); r = 'S' + B.sup.length; idx.set(id, r); changed = true; } return r; };
  /* Quy tắc: object quyết định vai trò. Điểm / lớp / vòng đặt object riêng thì vai trò phải là vai trò của chính object đó
   * (dòng của nó trong Goal / All objects; chưa có thì thêm dòng). Tránh trường hợp object Kiwi mà mang nhãn G1 của Cherry
   * (đếm goal sai, và khi ★ / đổi goal thì "dính" theo cụm khác). Không đổi object nào trên map, chỉ sửa nhãn. */
  for (const c of L.clumps) {
    if (c.kind === 'bomb' || c.kind === 'haz') continue; let touched = false;
    if (c.pat === 'poly' && c.sid) c.sid.forEach((id, i) => { if (!id) return; const r = roleFor(id); c.sr[i] = r; c.sid[i] = null; touched = true; });
    if (c.objId && c.pat !== 'poly') { const r = roleFor(c.objId); c.role = r; delete c.objId; touched = true; }
    (c.rings || []).forEach(g => { if (g.id) { g.role = roleFor(g.id); delete g.id; touched = true; } });
    if (c.draw?.items) c.draw.items.forEach(it => { if (it.key.startsWith('id:')) { it.key = roleFor(it.key.slice(3)); touched = true; } });
    if (touched) { if (c.draw && c.sr?.length) c.role = c.sr[0]; c.ver = (c.ver || 0) + 1; c._k = null; changed = true; }
  }
  if (S.draw?.items) S.draw.items.forEach(it => { if (it.key.startsWith('id:') && idx.has(it.key.slice(3))) it.key = idx.get(it.key.slice(3)); });
  // Object riêng (đổi object trong cụm / lớp / vòng) chưa có trong brief → thêm dòng All objects (drawn).
  const slots = []; for (const c of L.clumps) { if (c.kind === 'bomb' || c.kind === 'haz') continue; for (const s of slotsOf(c)) slots.push(s); }
  for (const s of slots) if (s.oid && !idx.has(s.oid) && S.byId.has(s.oid)) roleFor(s.oid);
  // pack drawn: số lượng = số object đó trên map (theo object thật của từng slot); về 0 thì bỏ dòng.
  if (B.sup.some(o => o.drawn)) {
    const rid = r => r && r[0] === 'G' ? B.goals[+r.slice(1) - 1]?.id : r && r[0] === 'S' ? B.sup[+r.slice(1) - 1]?.id : null;
    const n = {}; for (const s of slots) { const id = s.oid || rid(s.r); if (id) n[id] = (n[id] || 0) + 1; }
    const gone = new Set(); B.sup.forEach((o, i) => { if (!o.drawn || o.goal) return; const m = n[o.id] || 0; if (!m && !o.goal) gone.add(i); else if (o.n !== m) { o.n = m; changed = true; } });
    if (gone.size) {
      const map = {}; let si = 0; B.sup.forEach((o, i) => { map['S' + (i + 1)] = gone.has(i) ? 'F' : 'S' + (++si); });
      B.sup = B.sup.filter((o, i) => !gone.has(i)); remapRoles(map); changed = true;
    }
  }
  if (changed) store.set('brief', B);
  return changed;
}
