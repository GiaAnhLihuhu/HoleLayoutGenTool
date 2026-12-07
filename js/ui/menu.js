// ui/menu.js — Menu ngữ cảnh.
import { reeval } from '../app/generate.js';
import { pushUndo } from '../app/history.js';
import { OPS, PN } from '../core/constants.js';
import { $, esc } from '../core/dom.js';
import { clamp } from '../core/math.js';
import { S } from '../core/state.js';
import { comboName } from '../gen/combo-name.js';
import { PAT } from '../gen/patterns.js';
import { selC } from './actions.js';
import { setOp } from './ops.js';
import { W2S, cv } from './draw.js';
import { roleSize } from './inspector.js';
import { toast } from './toast.js';
import { setClumpPat, setClumpRole } from './edit-object.js';

export function openMenu(kind) {
  const f = S.L && S.L.clumps.find(c => c.id === S.focusId && S.sel.has(c.id)); const cs = (f ? [f] : selC()).filter(c => !['open', 'bomb', 'haz', 'path'].includes(c.kind)); if (!cs.length) { toast('Chọn cụm trước'); return }
  const m = $('#menu'); let items = [];
  if (kind === 'P') items = Object.keys(PAT).filter(p => !['open', 'bomb', 'haz', 'poly', 'tower'].includes(p)).map(p => [p, PN[p], cs[0].pat === p]);
  if (kind === 'R') items = ['F', ...S.brief.goals.map((g, i) => 'G' + (i + 1)), ...S.brief.sup.map((s, i) => 'S' + (i + 1))].map(r => [r, r === 'F' ? 'Filler' : r[0] === 'G' ? r + ' · ' + S.brief.goals[+r[1] - 1].id : r + ' · ' + S.brief.sup[+r.slice(1) - 1].id, cs[0].role === r]);
  if (kind === 'V') items = Object.keys(OPS).map(o => [o, OPS[o], cs[0].ops.includes(o)]);
  m.innerHTML = `<div class="h">${{ P: 'Đổi pattern (giữ số slot, vai trò)', R: 'Đổi vai trò', V: 'Toán tử đa dạng' }[kind]}</div>` + items.map(([k, l, on]) => `<button data-k="${esc(k)}" class="${on ? 'on' : ''}">${esc(l)}</button>`).join('');
  const c = cs[0]; const r = cv.getBoundingClientRect(); const [sx, sy] = W2S(c.cx, c.cz, S.view, r.width, r.height); m.style.left = clamp(sx + 20, 4, r.width - 190) + 'px'; m.style.top = clamp(sy - 20, 4, r.height - 200) + 'px'; m.hidden = false;
  m.querySelectorAll('button').forEach(b => b.onclick = () => { const k = b.dataset.k; if (kind === 'V') { closeMenu(); setOp(cs, k, !cs[0].ops.includes(k)); return } pushUndo(); cs.forEach(c => { if (c.locked) return; if (kind === 'P') { setClumpPat(c, k); if (c.kind === 'hero') c.name = comboName(c) } if (kind === 'R') setClumpRole(c, k, roleSize(k)) }); closeMenu(); reeval(true) });
  m.querySelector('button')?.focus()
}
export function closeMenu() { $('#menu').hidden = true }
