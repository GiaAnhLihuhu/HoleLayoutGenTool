// ui/ctx-menu.js — Bấm chuột phải lên map: bảng nhỏ thao tác nhanh với cụm (gộp, phóng, nhân bản, khoá, xoá…).
// Kéo chuột phải vẫn là pan; chỉ bấm-thả tại chỗ mới mở bảng.
import { $, esc } from '../core/dom.js';
import { clamp } from '../core/math.js';
import { S } from '../core/state.js';
import { act, selC } from './actions.js';
import { copySel, pasteAt } from './clipboard.js';
import { draw, cv } from './draw.js';
import { startDraw } from './draw-mode.js';
import { renderInsp } from './inspector.js';
import { openMenu } from './menu.js';
import { fixOverlaps } from './overlap-fix.js';

const unitOf = c => c.uid != null && c.uid >= 0 ? c.uid : 'c' + c.id;

/** Mở bảng tại vị trí chuột. c = cụm dưới con trỏ (có thể null). Bấm vào cụm chưa chọn thì chọn cụm đó (giữ nguyên nếu đã nằm trong vùng chọn). */
export function openCtxMenu(e, x, z, c) {
  if (!c && S.sel.size) { S.sel.clear(); S.obj = null; renderInsp(); draw(); }
  if (c && !S.sel.has(c.id)) { S.sel = new Set(S.L.clumps.filter(o => unitOf(o) === unitOf(c)).map(o => o.id)); S.focusId = c.id; renderInsp(); draw(); }
  const cs = selC(); const units = new Set(cs.map(unitOf)).size; const one = cs[0];
  const editable = cs.filter(o => !['bomb', 'haz'].includes(o.kind));
  const items = [];
  if (cs.length) {
    items.push(['h', units > 1 ? `${units} cụm đang chọn` : esc(one.name || one.pat || 'Cụm')]);
    if (units > 1) items.push(['merge', 'Gộp cụm', 'Ctrl/Cmd+G']);
    if (editable.length) items.push(['grow+', 'Phóng to 10%', '=']), items.push(['grow-', 'Thu nhỏ 10%', '−']);
    items.push(['dup', 'Nhân bản', 'Ctrl/Cmd+D'], ['copy', 'Copy', 'Ctrl/Cmd+C']);
    if (S.clip) items.push(['paste', 'Dán ở đây', 'Ctrl/Cmd+V']);
    items.push(['rot+', 'Xoay 15°', 'Q']);
    if (units === 1 && !['open', 'bomb', 'haz'].includes(one.kind)) { items.push(['redraw', 'Vẽ lại cụm']); if (one.pat !== 'poly') items.push(['P', 'Đổi pattern…', 'P']); items.push(['R', 'Đổi vai trò…', 'R']); }
    if (units === 1 && !['open', 'bomb', 'haz'].includes(one.kind) && !one.custom) items.push(['rr', 'Sinh lại cụm']);
    items.push(['lock', cs.every(o => o.locked) ? 'Mở khoá' : 'Khoá', 'L'], ['del', 'Xoá', 'Delete']);
  } else {
    items.push(['h', 'Map']);
    if (S.clip) items.push(['paste', 'Dán ở đây', 'Ctrl/Cmd+V']);
    items.push(['draw', 'Vẽ pattern…'], ['fix', 'Gỡ đè cả map']);
  }
  const m = $('#menu');
  m.innerHTML = items.map(([k, l, key]) => k === 'h' ? `<div class="h">${l}</div>` : `<button data-k="${k}"${k === 'del' ? ' class="danger"' : ''}><span>${l}</span>${key ? `<kbd>${esc(key)}</kbd>` : ''}</button>`).join('');
  const r = cv.getBoundingClientRect(); m.style.left = clamp(e.clientX - r.left + 4, 4, r.width - 210) + 'px'; m.hidden = false; m.style.top = clamp(e.clientY - r.top + 4, 4, Math.max(4, r.height - m.offsetHeight - 6)) + 'px';
  m.querySelectorAll('button').forEach(b => b.onclick = () => {
    const k = b.dataset.k; m.hidden = true;
    if (k === 'merge') act('merge'); else if (k === 'grow+') act('grow', 1.1); else if (k === 'grow-') act('grow', 1 / 1.1);
    else if (k === 'dup' || k === 'lock' || k === 'del' || k === 'rr') act(k);
    else if (k === 'rot+') act('rot', 15);
    else if (k === 'copy') copySel(); else if (k === 'paste') pasteAt(x, z);
    else if (k === 'redraw') startDraw({ editing: S.focusId ?? one.id });
    else if (k === 'P' || k === 'R') openMenu(k);
    else if (k === 'draw') startDraw(); else if (k === 'fix') fixOverlaps();
  });
}
