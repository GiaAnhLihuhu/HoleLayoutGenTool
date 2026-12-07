// app/generate.js — Nút Gen: đọc cấu hình, gọi gen/run, cập nhật màn hình; reeval khi sửa.
import { pushUndo } from './history.js';
import { $ } from '../core/dom.js';
import { clamp } from '../core/math.js';
import { S } from '../core/state.js';
import { store } from '../core/store.js';
import { num } from '../data/brief-parse.js';
import { evaluate } from '../eval/evaluate.js';
import { genBest } from '../gen/run.js';
import { draw, fit } from '../ui/draw.js';
import { renderRight } from '../ui/right-panel.js';
import { toast } from '../ui/toast.js';

export function runGen(seed) {
  const B = S.brief; if (!B) { toast('Chưa có brief'); return }
  if (!B.goals.some(g => g.id && g.n > 0) && !B.sup.some(o => o.id && o.n > 0)) { toast('Brief chưa có goal / support nào để Gen. Thêm item, hoặc vẽ tay trên layout trống.'); return }
  readCfg(); if (seed != null) S.cfg.seed = seed; $('#cSeed').value = S.cfg.seed; store.set('cfg', S.cfg);
  const K = clamp(S.cfg.K | 0, 1, 16); const prevL = S.L; const t0 = performance.now();
  const best = genBest(B, S.cfg, K);
  if (!best) { S.L = prevL; toast('Gen lỗi'); return }
  S.genMs = Math.round(performance.now() - t0);
  if (prevL) pushUndo(prevL); S.L = best.L; S.L.childK = K; S.sel.clear();
  const m = store.get('tplBy', {}); m[B.level] = S.L.tpl; store.set('tplBy', m);
  S._bombSig = bombSig(); reeval(true); fit();
}
export { build } from '../gen/run.js';
export function genSoon(seed) { $('#genBtn').textContent = 'Đang gen…'; setTimeout(() => { runGen(seed); $('#genBtn').textContent = 'Gen (G)' }, 30) }
export function readCfg() { S.cfg.spawn = $('#cSpawn').value; S.cfg.tpl = $('#cTpl').value; S.cfg.sym = $('#cSym').value; S.cfg.open = $('#cOpen').value; S.cfg.seed = num($('#cSeed').value) | 0; S.cfg.K = num($('#cK').value) | 0 || 8 }
export let evT = 0;
export function reeval(now) { clearTimeout(evT); const f = () => { syncBombCounts(); S.ev = evaluate(); renderRight(); draw() }; if (now) f(); else evT = setTimeout(f, 120) }

/** Chữ ký bộ bomb trên map (vị trí + size). Đổi khi người dùng thêm / xoá / dán / undo bomb. */
export const bombSig = () => S.L ? S.L.clumps.filter(c => c.kind === 'bomb').map(c => c.id + c.size).sort().join(',') : '';
/** Bomb trên map đổi so với lần trước → cập nhật số bomb L/M/S trong brief theo map.
 *  Gõ số trong brief không bị ghi đè (map không đổi); Gen lại xoá bomb cũ, đặt lại theo số trong brief. */
export function syncBombCounts() {
  if (!S.L || !S.brief) return; const sig = bombSig(); if (sig === S._bombSig) return; S._bombSig = sig;
  const n = { L: 0, M: 0, S: 0 }; S.L.clumps.forEach(c => { if (c.kind === 'bomb' && c.size in n) n[c.size]++ });
  S.brief.bomb = { ...S.brief.bomb, ...n }; store.set('brief', S.brief);
  document.querySelectorAll('[data-bb]').forEach(i => { if (i.dataset.bb in n) i.value = n[i.dataset.bb] })
}
