// app/history.js — Undo / redo bằng snapshot JSON.
import { reeval } from './generate.js';
import { S } from '../core/state.js';

export const snap = L => JSON.stringify(L, (k, v) => k[0] === '_' ? undefined : v);
/* Mỗi bước undo lưu cả map lẫn brief: thao tác ở All objects / Goal đổi vai trò trên map, nên phải quay lại cùng nhau. */
const both = L => JSON.stringify({ L: JSON.parse(snap(L === undefined ? S.L : L)), B: S.brief });
export function pushUndo(L) { S.undo.push(both(L)); if (S.undo.length > 80) S.undo.shift(); S.redo = [] }
function restore(str) {
  const o = JSON.parse(str); const st = o && 'L' in o && 'B' in o ? o : { L: o, B: null };
  S.L = st.L; if (st.B) { S.brief = st.B; import('../core/store.js').then(m => m.store.set('brief', S.brief)); import('../ui/brief-form.js').then(m => m.renderBrief()); }
  S.obj = null; S.objs = null; reeval(true);
}
export function undo() { if (!S.undo.length) return; S.redo.push(both()); restore(S.undo.pop()) }
export function redo() { if (!S.redo.length) return; S.undo.push(both()); restore(S.redo.pop()) }
