// ui/hi-filter.js — Bộ lọc "con mắt": bật một hay nhiều nhóm object đặc biệt để làm nổi bật trên map,
// các object còn lại bị làm mờ (vẫn thấy, không ẩn hẳn). Lựa chọn được nhớ trong store.
import { $, esc } from '../core/dom.js';
import { S } from '../core/state.js';
import { store } from '../core/store.js';
import { objHas } from './edit-object.js';

export const HI = [
  ['stack', 'Xếp tầng', 'Điểm có từ 2 object chồng lên nhau (tower, tower trong combo, object sửa tay có tầng).'],
  ['goal', 'Goal', 'Mọi object goal (G1…G5).'],
  ['sup', 'Support', 'Object support trong All objects.'],
  ['fill', 'Filler', 'Filler / path ngoài brief.'],
  ['own', 'Object riêng', 'Điểm đã đổi sang object khác với object của vai trò.'],
  ['sel', 'Đang chọn', 'Cụm và object đang chọn.'],
  ['bomb', 'Bomb / hazard', 'Bomb L/M/S và marker hazard.']
];
S.hi = new Set(store.get('hi', []));
export const hiOn = () => S.hi.size > 0;
/** Slot s (của cụm c, n = số tầng tại điểm đó) có thuộc nhóm đang bật không. */
export function hiMatch(s, c, n) {
  const h = S.hi;
  return (h.has('stack') && n > 1) || (h.has('goal') && /^G/.test(s.r || '')) || (h.has('sup') && /^S/.test(s.r || '')) ||
    (h.has('fill') && (s.r === 'F' || c.kind === 'path')) || (h.has('own') && !!s.oid) ||
    (h.has('sel') && (S.sel.has(c.id) || objHas(c.id, s.i)));
}
export const hiBomb = c => S.hi.has('bomb') || (S.hi.has('sel') && S.sel.has(c.id));

export function openHiMenu(btn, redraw) {
  const old = $('#hiPop'); if (old) { old.remove(); return }
  const d = document.createElement('div'); d.id = 'hiPop'; d.className = 'ctxm'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Lọc object');
  const paint = () => {
    d.innerHTML = `<div class="h">Làm nổi bật (còn lại làm mờ)</div>${HI.map(([k, l, tip]) => `<label class="hiRow" data-tip="${esc(tip)}"><input type="checkbox" data-hi="${k}" ${S.hi.has(k) ? 'checked' : ''}> ${esc(l)}</label>`).join('')}
      <button data-hiclr ${S.hi.size ? '' : 'disabled'}>Tắt lọc</button>`;
    d.querySelectorAll('[data-hi]').forEach(i => i.onchange = () => { i.checked ? S.hi.add(i.dataset.hi) : S.hi.delete(i.dataset.hi); sync(); });
    d.querySelector('[data-hiclr]').onclick = () => { S.hi.clear(); sync(); paint(); };
  };
  const sync = () => { store.set('hi', [...S.hi]); btn.classList.toggle('on', hiOn()); btn.querySelector('b').textContent = S.hi.size ? ' ' + S.hi.size : ''; redraw(); };
  paint(); document.body.append(d); const r = btn.getBoundingClientRect(); d.style.left = r.left + 'px'; d.style.top = (r.bottom + 4) + 'px';
  const off = e => { if (!d.contains(e.target) && !btn.contains(e.target)) { d.remove(); removeEventListener('pointerdown', off) } }; setTimeout(() => addEventListener('pointerdown', off), 0);
}
