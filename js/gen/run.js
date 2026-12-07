// gen/run.js — Sinh K ứng viên theo seed và giữ ứng viên tốt nhất (ít lỗi đỏ, điểm cao).
// Không đụng DOM: dùng được cả trong trình duyệt lẫn Node (tests/run.mjs).
import { hash } from '../core/rng.js';
import { S } from '../core/state.js';
import { evaluate } from '../eval/evaluate.js';
import { buildMosaic } from './mosaic.js';

export const build = (B, cfg, seed, sf) => buildMosaic(B, cfg, seed, sf || 1);

/** Thử K ứng viên (seed con = hash(seed, k)); mỗi ứng viên nới outline tối đa 5 lần nếu thiếu goal / support.
 *  Trả về {L, key, ev} của ứng viên tốt nhất, hoặc null. Ghi S.L tạm thời để evaluate(). */
export function genBest(B, cfg, K) {
  let best = null;
  for (let k = 0; k < K; k++) {
    const sd = hash(cfg.seed, k); let sf = 1, L = null;
    for (let at = 0; at < 5; at++) {
      try { L = build(B, cfg, sd, sf) } catch (e) { console.error(e); L = null; break }
      if (L._fail.goal > 0 || L._fail.sup > Math.max(10, .06 * B.sup.reduce((a, x) => a + x.n, 0))) { sf *= 1.1; continue } break
    }
    if (!L) continue; S.L = L; const ev = evaluate(); const red = ev.checks.filter(c => c.lvl === 'red').length; const key = -red * 1000 + ev.score; if (!best || key > best.key) best = { L, key, ev }
  }
  return best
}
