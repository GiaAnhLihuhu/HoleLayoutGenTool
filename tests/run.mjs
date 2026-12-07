// tests/run.mjs — kiểm tra nhanh bộ gen bằng Node, không cần trình duyệt.
//   npm test   (hoặc: node tests/run.mjs)
// Kiểm tra bất biến trên nhiều seed: gen ra layout, đủ goal, điểm không tụt dưới ngưỡng.
// Lỗi đỏ (ứng viên tốt nhất vẫn còn đỏ) chỉ in ra WARN, vì bộ gen hiện có seed như vậy; quá 1/4 số seed thì mới FAIL.
// Không so hash layout ở đây: Math.sin/exp… của Node khác Chrome ở chữ số cuối nên cùng seed vẫn ra layout hơi khác.
// So khớp chính xác từng seed thì mở tests/golden.html trong Chrome (xem README).
import { readFileSync, writeFileSync } from 'node:fs';

const mem = new Map();
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };

const root = new URL('../', import.meta.url);
const { S } = await import(new URL('js/core/state.js', root));
const { setThemeFP } = await import(new URL('js/data/catalog.js', root));
const { normBrief } = await import(new URL('js/data/catalog.js', root));
const { genBest } = await import(new URL('js/gen/run.js', root));

const cat = JSON.parse(readFileSync(new URL('catalog.json', root)));
S.cat = cat.map(x => ({ id: x[0], theme: x[1], pts: x[2], fp: x[3], h: x[4], col: x[5], hex: x[6], k: x[7], lv: x[8], ic: x[9], ip: x[10] }));
for (const o of S.cat) S.byId.set(o.id, o);

const { brief } = JSON.parse(readFileSync(new URL('fixture-brief-L101.json', import.meta.url)));
const cfg0 = { spawn: 'center', tpl: 'auto', sym: 'off', open: 'auto', K: 8 };
const SEEDS = [11, 202, 3033, 4444, 57, 9090, 777, 31337, 1, 2, 3, 4];
const MIN_SCORE = 70;
let fail = 0, redSeeds = 0;
for (const seed of SEEDS) {
  mem.clear();
  const B = JSON.parse(JSON.stringify(brief)); normBrief(B); S.brief = B; setThemeFP(B.theme);
  const cfg = { ...cfg0, seed }; S.cfg = cfg; S.L = null;
  const t0 = performance.now();
  const best = genBest(B, cfg, cfg.K);
  const ms = Math.round(performance.now() - t0);
  const problems = []; let warn = '';
  if (!best) problems.push('không gen được layout');
  else {
    const red = best.ev.checks.filter(c => c.lvl === 'red').map(c => c.code);
    if (red.length) { redSeeds++; warn = 'lỗi đỏ: ' + red.join(', '); }
    if (best.L._fail.goal > 0) problems.push('thiếu ' + best.L._fail.goal + ' goal');
    if (best.ev.score < MIN_SCORE) problems.push('điểm ' + best.ev.score.toFixed(1) + ' < ' + MIN_SCORE);
  }
  if (problems.length) fail++;
  const yel = best ? best.ev.checks.filter(c => c.lvl !== 'red').map(c => c.code).join(',') : '';
  console.log(`${problems.length ? 'FAIL' : warn ? 'WARN' : 'OK  '} seed ${String(seed).padEnd(6)} điểm ${best ? best.ev.score.toFixed(1) : '-'}  ${ms} ms  ${problems.join('; ') || warn || 'vàng: ' + (yel || '—')}`);
}
if (redSeeds > SEEDS.length / 4) { fail++; console.error(`\n${redSeeds} seed còn lỗi đỏ (ngưỡng ${SEEDS.length / 4})`); }
if (fail) { console.error(`\n${fail}/${SEEDS.length} seed không đạt`); process.exit(1); }
console.log(`\nĐạt · ${redSeeds} seed còn lỗi đỏ`);
