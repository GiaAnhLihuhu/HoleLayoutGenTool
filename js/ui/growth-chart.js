// ui/growth-chart.js — Biểu đồ growth của hố theo tiến độ, và số object theo size dọc tiến độ (kèm vị trí goal).
import { GCOL } from '../core/constants.js';
import { $ } from '../core/dom.js';
import { clamp } from '../core/math.js';
import { S, cost, maxStageTbl } from '../core/state.js';
import { slotsOf } from '../gen/patterns.js';
import { zoneMap } from '../sim/zones.js';

export function drawGrowth() {
  drawMix();
  const svg = $('#gSvg'); const ev = S.ev; if (!ev) { svg.innerHTML = ''; return } const W = svg.clientWidth || 300, H = svg.clientHeight || 190; const pl = 26, pr = 8, pt = 10, pb = 22;
  const ms = Math.max(4, ev.gs.s + 1, ...S.brief.goals.map(g => g.size)); const X = x => pl + x * (W - pl - pr), Y = s => H - pb - s / ms * (H - pt - pb);
  let o = ''; for (let s = 0; s <= ms; s += Math.max(1, Math.ceil(ms / 6))) { o += `<line x1="${pl}" x2="${W - pr}" y1="${Y(s)}" y2="${Y(s)}" stroke="currentColor" opacity=".12"/><text x="${pl - 5}" y="${Y(s) + 4}" font-size="10" text-anchor="end" fill="currentColor" opacity=".6">${s}</text>` }
  S.brief.goals.forEach((g, i) => {
    const r = 'G' + (i + 1); const need = g.size - 1; const d = ev.gs.done[r]; const col = GCOL[r];
    o += `<line x1="${pl}" x2="${W - pr}" y1="${Y(need)}" y2="${Y(need)}" stroke="${col}" stroke-dasharray="3 4" opacity=".55"/>`;
    if (d) o += `<circle cx="${X(d.x)}" cy="${Y(d.s)}" r="4.5" fill="${col}" stroke="#111"/><text x="${X(d.x)}" y="${Y(d.s) - 8}" font-size="10" text-anchor="middle" fill="${col}" font-weight="700">${r}</text>`;
    else o += `<text x="${W - pr - 4}" y="${Y(need) - 4}" font-size="10" text-anchor="end" fill="#d62f2f" font-weight="700">${r} chưa ăn được</text>`
  });
  {
    const zx = (S.L._zx || []).slice(); const D = S.L.districts || []; D.forEach((d, j) => {
      const x0 = zx[j] ?? (j ? null : 0); if (x0 == null) return; let x1 = 1; for (let q = j + 1; q < D.length; q++)if (zx[q] != null) { x1 = zx[q]; break }
      o += `<line x1="${X(x0)}" x2="${X(x0)}" y1="${pt}" y2="${H - pb}" stroke="currentColor" opacity=".18"/><text x="${(X(x0) + X(x1)) / 2}" y="${H - 7}" font-size="9.5" text-anchor="middle" fill="currentColor" opacity=".65">${j === 0 ? 'Mở' : j === D.length - 1 ? 'Fin' : 'K' + j}</text>`
    })
  }
  const tl = ev.gs.tl; const step = Math.max(1, Math.floor(tl.length / 400)); let path = ''; for (let i = 0; i < tl.length; i += step)path += (i ? 'L' : 'M') + X(tl[i][0]).toFixed(1) + ',' + Y(tl[i][1]).toFixed(1); path += 'L' + X(1) + ',' + Y(tl[tl.length - 1][1]);
  o += `<path d="${path}" fill="none" stroke="var(--ac)" stroke-width="2"/>`; svg.innerHTML = o;
  const oi = S.L._openInfo || {}; const sheetSt = (() => { let pts = 0; Object.entries(ev.cnt).forEach(([r, n]) => { const t = r[0] === 'G' ? S.brief.goals[+r.slice(1) - 1]?.size : r[0] === 'S' ? S.brief.sup[+r.slice(1) - 1]?.size : 1; pts += n * (t || 1) ** 2 }); let k = 0, c = 0; while (c + 20 * (k + 1) ** 2 <= pts && k < 20) { k++; c += 20 * k * k } return k })();
  $('#gKv').innerHTML = `<span class="mu">Size ratio</span><b style="color:${ev.ratio >= ev.tgt - .04 ? 'var(--ok)' : ev.ratio >= 1 ? 'var(--yel)' : 'var(--red)'}">${ev.ratio.toFixed(2)} <span class="mu" style="font-weight:400">(target ${ev.tgt})</span></b>
  <span class="mu">Stage cuối</span><span>${ev.gs.s} (trần ${clamp((S.brief.maxHole || 8) - 1, 1, maxStageTbl())}) · không trần ${ev.uncapped}</span>
  <span class="mu">Vòng mở màn</span><span>${oi.pts ?? '—'} điểm · phủ ${oi.cov ? oi.cov.toFixed(0) : '—'}° · cần ≥ ${cost(1)}</span>
  <span class="mu">Model sheet</span><span>stage ≈ ${sheetSt} (t² điểm, 20k² để lên)</span>`;
}

/** Màu theo size 1 → 11: thang viridis (vàng → tím), phân biệt rõ và vẫn đọc được thứ tự. */
const VIR = ['#fde725', '#bddf26', '#7ad151', '#44bf70', '#22a884', '#21918c', '#2a788e', '#355f8d', '#414487', '#482475', '#440154'];
export const sizeCol = t => VIR[Math.max(0, Math.min(10, (t | 0) - 1))];
const BINS = 10;
/** Cột chồng: số object mỗi size trong từng đoạn 10% tiến độ (tiến độ = thứ tự cụm theo khoảng cách từ spawn, như cách chia khu).
 *  Hàng dưới: mỗi goal một dòng chấm, chấm to = nhiều goal ở đoạn đó. */
export function drawMix() {
  const svg = $('#mixSvg'); if (!svg) return; if (!S.L || !S.brief) { svg.innerHTML = ''; $('#mixLeg').innerHTML = ''; return }
  const zm = zoneMap(S.L); const cnt = Array.from({ length: BINS }, () => ({})); const gcnt = {}; const sizes = new Set();
  for (const c of S.L.clumps) {
    if (c.kind === 'bomb' || c.kind === 'haz') continue; const p = zm.byU.get(c.uid ?? ('c' + c.id)) ?? 1; const b = Math.min(BINS - 1, Math.floor(p * BINS));
    for (const s of slotsOf(c)) { cnt[b][s.t] = (cnt[b][s.t] || 0) + 1; sizes.add(s.t); if (/^G/.test(s.r)) { (gcnt[s.r] = gcnt[s.r] || Array(BINS).fill(0))[b]++ } }
  }
  const gs = S.brief.goals.map((g, i) => 'G' + (i + 1)).filter(r => gcnt[r]);
  const W = svg.clientWidth || 300, rowH = 14, H = 150 + gs.length * rowH; svg.setAttribute('height', H); svg.style.height = H + 'px';
  const pl = 30, pr = 8, pt = 8, ch = 110; const bw = (W - pl - pr) / BINS; const tot = cnt.map(o => Object.values(o).reduce((a, b) => a + b, 0)); const mx = Math.max(1, ...tot);
  const Y = v => pt + ch - v / mx * ch; let o = '';
  for (let k = 0; k <= 4; k++) { const v = Math.round(mx * k / 4); o += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" opacity=".1"/><text x="${pl - 4}" y="${Y(v) + 3.5}" font-size="9.5" text-anchor="end" fill="currentColor" opacity=".6">${v}</text>` }
  const ss = [...sizes].sort((a, b) => a - b);
  cnt.forEach((c, b) => { let acc = 0; const x = pl + b * bw + 1.5; ss.forEach(t => { const n = c[t] || 0; if (!n) return; const y1 = Y(acc), y0 = Y(acc + n); o += `<rect x="${x}" y="${y0}" width="${bw - 3}" height="${Math.max(.5, y1 - y0)}" fill="${sizeCol(t)}"><title>${b * 10}–${b * 10 + 10}% · size ${t}: ${n} object</title></rect>`; acc += n }) });
  for (let b = 0; b <= BINS; b += 2)o += `<text x="${pl + b * bw}" y="${pt + ch + 12}" font-size="9.5" text-anchor="${b === BINS ? 'end' : 'middle'}" fill="currentColor" opacity=".6">${b * 10}%</text>`;
  gs.forEach((r, i) => {
    const y = pt + ch + 28 + i * rowH; const arr = gcnt[r]; const m = Math.max(...arr); o += `<text x="${pl - 4}" y="${y + 3.5}" font-size="9.5" text-anchor="end" fill="${GCOL[r]}" font-weight="700">${r}</text>`;
    arr.forEach((n, b) => { if (!n) return; o += `<circle cx="${pl + b * bw + bw / 2}" cy="${y}" r="${(2 + 4.5 * Math.sqrt(n / m)).toFixed(1)}" fill="${GCOL[r]}" opacity=".85"><title>${r}: ${n} ở đoạn ${b * 10}–${b * 10 + 10}%</title></circle>` })
  });
  svg.innerHTML = o;
  $('#mixLeg').innerHTML = ss.map(t => `<span style="display:inline-flex;align-items:center;gap:4px"><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${sizeCol(t)}"></i>size ${t} · ${cnt.reduce((a, c) => a + (c[t] || 0), 0)}</span>`).join('')
}
