// app/history.js — Undo / redo bằng snapshot JSON.
import { reeval } from './generate.js';
import { S } from '../core/state.js';

export const snap = L => JSON.stringify(L, (k, v) => k[0] === '_' ? undefined : v);
export function pushUndo(L) { S.undo.push(snap(L || S.L)); if (S.undo.length > 80) S.undo.shift(); S.redo = [] }
export function undo() { if (!S.undo.length) return; S.redo.push(snap(S.L)); S.L = JSON.parse(S.undo.pop()); reeval(true) }
export function redo() { if (!S.redo.length) return; S.undo.push(snap(S.L)); S.L = JSON.parse(S.redo.pop()); reeval(true) }
