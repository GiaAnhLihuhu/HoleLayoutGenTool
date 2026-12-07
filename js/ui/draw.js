// ui/draw.js — Vẽ canvas: đất, biển, khu, slot, nhãn, ảnh object; fit khung nhìn; chú giải.
import { DCOL, GCOL } from '../core/constants.js';
import { $ } from '../core/dom.js';
import { PI, TAU, clamp, rad } from '../core/math.js';
import { FP, R, S } from '../core/state.js';
import { regPoly } from '../gen/geom.js';
import { BSCALE, bboxOf, hull, regionOf } from '../gen/layout-util.js';
import { radOf, slotsOf } from '../gen/patterns.js';
import { box } from './canvas-input.js';
import { objHas, roleItem } from './edit-object.js';
import { hiBomb, hiMatch, hiOn } from './hi-filter.js';
import { TOL, dimsOf } from '../sim/overlap.js';
import { chunk } from './picker.js';

export const cv = $('#cv');
export const ctx = cv.getContext('2d');
export function resize() { const r = cv.getBoundingClientRect(); const d = devicePixelRatio || 1; cv.width = Math.max(1, r.width * d); cv.height = Math.max(1, r.height * d); draw() }
export const W2S = (x, z, v, w, h) => [(x - v.x) * v.sc + w / 2, -(z - v.z) * v.sc + h / 2];
export function supCol(t) { const v = Math.round(196 - t * 12); return `rgb(${v},${v - 2},${v - 8})` }
export function hatch(g) { const c = document.createElement('canvas'); c.width = c.height = 8; const x = c.getContext('2d'); x.strokeStyle = 'rgba(214,47,47,.75)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, 8); x.lineTo(8, 0); x.stroke(); return g.createPattern(c, 'repeat') }
export function drawMap(g, w, h, v, opt = {}) {
  const L = S.L; g.save(); g.clearRect(0, 0, w, h); g.fillStyle = opt.bg || getComputedStyle($('#stage')).backgroundColor; g.fillRect(0, 0, w, h);
  if (!L) { g.restore(); return } const ev = S.ev; const T = (x, z) => W2S(x, z, v, w, h); const sc = v.sc; const dark = matchMedia('(prefers-color-scheme: dark)').matches && document.documentElement.dataset.theme !== 'light' || document.documentElement.dataset.theme === 'dark';
  /* ground: dual-grid như Unity. Mỗi điểm đất phủ ô cs quanh điểm; góc lồi bo tròn */
  if (S.lay.U && ev && ev.ground && ev.ground.nx) {
    const G = ev.ground; const m = S.ground.sea; const cs = G.cs, h2 = cs / 2;
    const [a, b] = T(G.x0 - m * cs, G.z0 + (G.nz + m) * cs); g.fillStyle = dark ? '#173847' : '#a9d3e3'; g.fillRect(a, b, (G.nx + 2 * m) * cs * sc, (G.nz + 2 * m) * cs * sc);
    const occ = (i, j) => i >= 0 && j >= 0 && i < G.nx && j < G.nz && (G.land[j * G.nx + i] || G.bridge[j * G.nx + i]);
    for (let i = 0; i < G.nx; i++)for (let j = 0; j < G.nz; j++) {
      if (!occ(i, j)) continue; const br = G.bridge[j * G.nx + i] && !G.land[j * G.nx + i]; const px = G.x0 + i * cs, pz = G.z0 + j * cs;
      g.fillStyle = br ? (dark ? '#5a3d22' : '#f3c08a') : (dark ? '#3a3a30' : '#efe4c8');
      for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const round = !occ(i + sx, j) && !occ(i, j + sz); const [cx, cy] = T(px, pz);
        if (round) { const angs = [sx > 0 ? 0 : PI, sz > 0 ? -PI / 2 : PI / 2]; let s0 = angs[0], s1 = angs[1]; g.beginPath(); g.moveTo(cx, cy); let d = s1 - s0; while (d > PI) d -= TAU; while (d < -PI) d += TAU; g.arc(cx, cy, h2 * sc + .5, s0, s0 + d, d < 0); g.closePath(); g.fill() }
        else { const [qx, qy] = T(sx > 0 ? px : px - h2, sz > 0 ? pz + h2 : pz); g.fillRect(qx - .5, qy - .5, h2 * sc + 1, h2 * sc + 1) }
      }
    }
    g.strokeStyle = dark ? 'rgba(255,255,255,.06)' : 'rgba(120,100,60,.12)'; g.lineWidth = 1; for (let i = 0; i < G.nx; i++) { const [x, y0] = T(G.x0 + i * cs, G.z0 - h2), [, y1] = T(G.x0 + i * cs, G.z0 + (G.nz - 1) * cs + h2); g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke() }
    for (let j = 0; j < G.nz; j++) { const [x0, y] = T(G.x0 - h2, G.z0 + j * cs), [x1] = T(G.x0 + (G.nx - 1) * cs + h2, 0); g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke() }
  }
  else { g.fillStyle = dark ? '#2a2b27' : '#f1ead8'; const b = bboxOf(L.clumps); const [a, c] = T(b.x0 - 6, b.z1 + 6); g.fillRect(a, c, (b.x1 - b.x0 + 12) * sc, (b.z1 - b.z0 + 12) * sc) }
  /* outline, regions, bands */
  const O = L.outline; if (O) {
    const rr = O.rc * sc; const [ox, oy] = T(O.cx - O.w / 2, O.cz + O.h / 2); const ow = O.w * sc, oh = O.h * sc;
    g.save(); g.beginPath(); g.roundRect ? g.roundRect(ox, oy, ow, oh, rr) : g.rect(ox, oy, ow, oh);
    if (!S.lay.U) { g.fillStyle = dark ? '#2a2b27' : '#f1ead8'; g.fill() } g.setLineDash([7, 5]); g.strokeStyle = dark ? 'rgba(255,255,255,.45)' : 'rgba(70,60,40,.55)'; g.lineWidth = 1.5; g.stroke(); g.clip();
    if (S.lay.A) {
      g.setLineDash([3, 6]); g.strokeStyle = dark ? 'rgba(255,255,255,.3)' : 'rgba(60,60,60,.3)'; g.lineWidth = 1; for (let i = 1; i < 3; i++) { const [x] = T(O.cx - O.w / 2 + i * O.w / 3, 0); g.beginPath(); g.moveTo(x, oy); g.lineTo(x, oy + oh); g.stroke(); const [, y] = T(0, O.cz - O.h / 2 + i * O.h / 3); g.beginPath(); g.moveTo(ox, y); g.lineTo(ox + ow, y); g.stroke() }
      g.setLineDash([]); g.fillStyle = dark ? 'rgba(255,255,255,.55)' : 'rgba(40,40,40,.5)'; g.font = '600 11px "Be Vietnam Pro",sans-serif'; g.textAlign = 'left'; for (let r = 0; r < 9; r++) { const [x, y] = T(O.cx - O.w / 2 + (r % 3) * O.w / 3, O.cz - O.h / 2 + (Math.floor(r / 3) + 1) * O.h / 3); g.fillText('ABC'[r % 3] + (3 - Math.floor(r / 3)), x + 5, y + 14) }
    }
    g.restore()
  }
  /* khu tiến độ (Mở màn → Finale): tô theo từng unit, nhãn đặt sau cùng */
  let zoneLabels = null;
  if ((S.lay.D || S.lay.Z) && L.districts) {
    const zc = L.districts.map(() => ({ x: 0, z: 0, n: 0, top: 1e9 })); const groups = new Map();
    L.clumps.forEach(c => { if (['bomb', 'haz'].includes(c.kind)) return; const k = c.uid ?? ('c' + c.id); let g2 = groups.get(k); if (!g2) groups.set(k, g2 = { d: c.did, pts: [] }); slotsOf(c).forEach(s => { const rr = FP(s.t) / 2 + .35; g2.pts.push([s.x - rr, s.z], [s.x + rr, s.z], [s.x, s.z - rr], [s.x, s.z + rr]) }) });
    g.save(); g.lineJoin = 'round';
    for (const g2 of groups.values()) {
      const d = L.districts[g2.d]; if (!d) continue; const hl = hull(g2.pts); if (hl.length < 3) continue; const sp = hl.map(([a, b]) => T(a, b));
      g.beginPath(); sp.forEach(([a, b], k) => k ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath();
      if (S.lay.Z) { const mid = (d.p0 + d.p1) / 2; g.fillStyle = `hsla(${120 - mid * 120},70%,50%,.30)`; g.fill() } else { g.fillStyle = DCOL[g2.d % DCOL.length] + '66'; g.fill(); g.strokeStyle = DCOL[g2.d % DCOL.length]; g.lineWidth = 1; g.stroke() }
      const z = zc[g2.d]; let ux = 0, uz = 0; g2.pts.forEach(([x, y]) => { ux += x; uz += y }); ux /= g2.pts.length; uz /= g2.pts.length; const sc2 = (uz - L.spawn.z) - .6 * Math.abs(ux - L.spawn.x); if (!z.n || sc2 > z.s) { z.s = sc2; z.x = ux; z.z = uz } z.n = 1
    }
    g.restore(); zoneLabels = () => {
      g.save(); g.font = `700 ${clamp(sc * 1.4, 11, 15)}px "Be Vietnam Pro",sans-serif`; g.textAlign = 'center';
      L.districts.forEach((d, i) => {
        const z = zc[i]; if (!z.n) return; const [x, y] = T(z.x, z.z);
        const zs = ['S', 'M', 'L'].filter(k => { const q = (S.brief?.place[k] || 0) / 100; return S.brief?.bomb[k] > 0 && q >= d.p0 && q < d.p1 });
        const t1 = d.name + (d.goals ? ' · xong ' + d.goals.join(', ') : ''), t2 = S.lay.Z ? `${Math.round(d.p0 * 100)}–${Math.round(d.p1 * 100)}%${zs.length ? ' · bomb ' + zs.join('') : ''}` : '';
        const w = Math.max(g.measureText(t1).width, t2 ? g.measureText(t2).width : 0) + 14; g.fillStyle = dark ? 'rgba(20,23,28,.85)' : 'rgba(255,255,255,.9)'; g.strokeStyle = DCOL[i % DCOL.length]; g.lineWidth = 2;
        const hgt = t2 ? 38 : 22; g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y - hgt / 2, w, hgt, 8) : g.rect(x - w / 2, y - hgt / 2, w, hgt); g.fill(); g.stroke();
        g.fillStyle = dark ? '#e8e9ec' : '#1b1f27'; g.fillText(t1, x, y + (t2 ? -3 : 5)); if (t2) { g.font = '600 11.5px "Be Vietnam Pro",sans-serif'; g.fillText(t2, x, y + 13); g.font = `700 ${clamp(sc * 1.4, 11, 15)}px "Be Vietnam Pro",sans-serif` }
      });
      g.restore()
    }
  }
  if (S.lay.G && S.gFocus && ev && ev.O) {
    const r = S.gFocus; const reg = Array(9).fill(0); let tot = 0; L.clumps.forEach(c => { if (c.kind === 'bomb' || c.kind === 'haz') return; slotsOf(c).forEach(s => { if (s.r === r) { reg[regionOf(ev.O, s.x, s.z)]++; tot++ } }) });
    if (tot) for (let k = 0; k < 9; k++) {
      const sh = reg[k] / tot; const [x, y] = T(ev.O.cx - ev.O.w / 2 + (k % 3) * ev.O.w / 3, ev.O.cz - ev.O.h / 2 + (Math.floor(k / 3) + 1) * ev.O.h / 3); g.fillStyle = sh > .4 ? `rgba(214,47,47,${.12 + sh * .4})` : `rgba(51,65,196,${sh * .6})`; g.fillRect(x, y, ev.O.w / 3 * sc, ev.O.h / 3 * sc);
      g.fillStyle = dark ? '#fff' : '#111'; g.font = '700 14px "Be Vietnam Pro",sans-serif'; g.textAlign = 'center'; g.fillText(Math.round(sh * 100) + '%', x + ev.O.w / 6 * sc, y + ev.O.h / 6 * sc)
    }
  }
  if (S.lay.T) {
    g.save(); g.strokeStyle = dark ? 'rgba(160,170,255,.7)' : 'rgba(51,65,196,.55)'; g.setLineDash([6, 5]); g.lineWidth = 1.3;
    for (const G of L.guides || []) {
      if (G.type === 'circle') { const [x, y] = T(G.cx, G.cz); g.beginPath(); g.arc(x, y, G.r * sc, 0, TAU); g.stroke() }
      else if (G.type === 'poly') { g.beginPath(); G.pts.forEach((p, i) => { const [x, y] = T(p[0], p[1]); i ? g.lineTo(x, y) : g.moveTo(x, y) }); if (G.closed) g.closePath(); g.stroke() }
      else if (G.type === 'anchors') { g.setLineDash([]); G.pts.forEach(p => { const [x, y] = T(p[0], p[1]); g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 6, y); g.moveTo(x, y - 6); g.lineTo(x, y + 6); g.stroke() }); g.setLineDash([6, 5]) }
    } g.restore()
  }
  /* clumps */
  const badges = []; /* badge ×N xếp tầng: vẽ sau cùng để không bị object cụm khác đè */
  const bad = new Set();/* checks không còn hiển thị: không gạch chéo cụm vi phạm */const hp = hatch(g);
  for (const c of L.clumps) {
    if (c.kind === 'bomb' || c.kind === 'haz') continue; const ss = slotsOf(c);
    if (c.kind === 'path' && ss.length > 1 && c.name !== 'Breadcrumb') { g.strokeStyle = dark ? 'rgba(255,255,255,.35)' : 'rgba(60,60,60,.45)'; g.lineWidth = 1; g.beginPath(); ss.forEach((s, i) => { const [x, y] = T(s.x, s.z); i ? g.lineTo(x, y) : g.moveTo(x, y) }); g.stroke() }
    const hion = opt.sel !== false && hiOn();
    if (c.kind === 'tower') {
      const s = ss[0]; g.globalAlpha = hion && !hiMatch(s, c, c.n | 0) ? .18 : 1; const [x, y] = T(s.x, s.z); const rr = Math.max(6, FP(s.t) / 2 * sc); g.fillStyle = /^G/.test(c.role) ? GCOL[c.role] : supCol(s.t); g.strokeStyle = '#1b1b1b'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x, y - rr); g.lineTo(x + rr, y + rr * .8); g.lineTo(x - rr, y + rr * .8); g.closePath(); g.fill(); g.stroke(); g.fillStyle = dark ? '#fff' : '#111'; g.font = '700 12px "Be Vietnam Pro",sans-serif'; g.textAlign = 'left'; g.fillText('×' + c.n, x + rr + 3, y + 4); g.globalAlpha = 1; continue
    }
    /* Xếp tầng: các slot trùng vị trí chỉ vẽ tầng trên cùng + badge ×N. */
    const stk = new Map(); for (const s of ss) { const k = s.x.toFixed(2) + ',' + s.z.toFixed(2); const o = stk.get(k); if (o) { o.n++; if (s.l > o.top) o.top = s.l } else stk.set(k, { n: 1, top: s.l || 0 }) }
    for (const s of ss) {
      const st = stk.get(s.x.toFixed(2) + ',' + s.z.toFixed(2)); if (st.n > 1 && (s.l || 0) < st.top) continue;
      g.globalAlpha = hion && !hiMatch(s, c, st.n) ? .18 : 1;
      /* Kích thước thật (collider Unity, elip sx × sz) để nhìn trên map khớp với kiểm tra đè; thiếu số đo thì dùng footprint theo size. */
      const oid = s.oid || roleItem(s.r, s.t); const [dx0, dz0] = oid ? dimsOf(oid) : [FP(s.t), FP(s.t)];
      const [x, y] = T(s.x, s.z); const rx = Math.max(1.2, dx0 / 2 * sc * TOL), ry = Math.max(1.2, dz0 / 2 * sc * TOL); const rr = Math.min(rx, ry), rM = Math.max(rx, ry);
      const yr = rad(s.ya || 0); const shp = (k = 0) => { g.beginPath(); g.ellipse(x, y, Math.max(.5, rx + k), Math.max(.5, ry + k), yr, 0, TAU) };
      if (/^G/.test(s.r)) { g.fillStyle = GCOL[s.r] || '#e5383b'; g.strokeStyle = '#1b1b1b'; g.lineWidth = Math.max(1, Math.min(2, sc * .18)) }
      else if (s.r === 'F') { g.fillStyle = dark ? '#55544f' : '#ece6d8'; g.strokeStyle = dark ? '#8a887e' : '#a59d89'; g.lineWidth = 1 }
      else { g.fillStyle = supCol(s.t); g.strokeStyle = dark ? '#24262b' : '#7d7768'; g.lineWidth = .8 }
      shp(); g.fill(); if (rr > 2.5) { if (s.r === 'F') g.setLineDash([2, 2]); g.stroke(); if (s.r === 'F') g.setLineDash([]) }
      let shown = false;
      if (rr >= 15 && oid && opt.img !== false) {
        const im = imgFor(oid); if (im) {
          g.save(); shp(-1); g.clip(); g.fillStyle = '#fff'; g.fill(); g.translate(x, y); g.rotate(yr); g.drawImage(im, -rM, -rM, 2 * rM, 2 * rM); g.restore();
          g.strokeStyle = /^G/.test(s.r) ? GCOL[s.r] : s.r === 'F' ? '#a59d89' : '#6c6658'; g.lineWidth = 2.5; shp(-1); g.stroke(); shown = true
        }
      }
      if (rr >= 6) {/* ký hiệu: số size; gần thì ảnh object + nhãn "G1 · 3" (vai trò · size). Rê chuột để xem tên object. */
        const fs = Math.round(clamp(rr * .62, 9, 12)); g.font = `700 ${fs}px "Be Vietnam Pro",sans-serif`; g.textAlign = 'center';
        if (shown) { const lab = (s.r === 'F' ? '' : s.r + ' · ') + s.t; const w = g.measureText(lab).width + 6; g.fillStyle = /^G/.test(s.r) ? GCOL[s.r] : '#3d3a33'; g.fillRect(x - w / 2, y + ry - fs - 1, w, fs + 2); g.fillStyle = '#fff'; g.fillText(lab, x, y + ry - 2) }
        else { g.fillStyle = /^G/.test(s.r) ? '#fff' : (s.t >= 5 ? '#fff' : '#222'); g.fillText(String(s.t), x, y + fs * .36) }
      }
      if (st.n > 1 && rr >= 3) badges.push([x, y, Math.max(rx, ry) * .8 + rr * .2, st.n, g.globalAlpha]);
      if (S.obj && objHas(c.id, s.i)) { g.strokeStyle = '#ff7a00'; g.lineWidth = S.obj.id === c.id && S.obj.i === s.i ? 3.5 : 2.5; shp(4); g.stroke();
        /* mũi tên hướng (trục Z của object trong Unity) để thấy xoay cả với object tròn */ const fx = Math.sin(yr), fy = -Math.cos(yr), L2 = rM + 9; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + fx * L2, y + fy * L2); g.stroke(); g.beginPath(); g.moveTo(x + fx * L2, y + fy * L2); g.lineTo(x + fx * (L2 - 6) - fy * 4, y + fy * (L2 - 6) + fx * 4); g.lineTo(x + fx * (L2 - 6) + fy * 4, y + fy * (L2 - 6) - fx * 4); g.closePath(); g.fillStyle = '#ff7a00'; g.fill() }
    }
    g.globalAlpha = 1;
    if (c.custom && !c.draw && !c.autoFix) { const b0 = bboxOf([c]); const [a1, b1] = T(b0.x0, b0.z1); g.save(); g.fillStyle = '#ff7a00'; g.font = '700 10px "Be Vietnam Pro",sans-serif'; g.textAlign = 'left'; g.fillText('đã sửa tay', a1, b1 - 4); g.restore() }
    if (c.pat === 'pile' && c.kind !== 'fill') { const [x, y] = T(c.cx, c.cz); g.save(); g.setLineDash([4, 4]); g.strokeStyle = dark ? '#ccc' : '#555'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, radOf(c) * sc + 4, 0, TAU); g.stroke(); g.restore() }
    if (c.kind === 'open') { const [x, y] = T(c.cx, c.cz); g.strokeStyle = '#1f8a3b'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, radOf(c) * sc + 5, 0, TAU); g.stroke(); g.fillStyle = '#1f8a3b'; g.font = '700 12px "Be Vietnam Pro",sans-serif'; g.textAlign = 'center'; g.fillText('OPEN', x, y - radOf(c) * sc - 10) }
    if (c.locked) {
      const [x, y] = T(c.cx, c.cz); const rr = radOf(c) * sc + 8; g.save(); g.setLineDash([5, 4]); g.strokeStyle = dark ? '#ddd' : '#333'; g.lineWidth = 1.4; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.stroke(); g.restore();
      const lx = x + rr * .71, ly = y - rr * .71; g.fillStyle = dark ? '#ddd' : '#333'; g.fillRect(lx - 5, ly - 2, 10, 8); g.strokeStyle = g.fillStyle; g.lineWidth = 1.6; g.beginPath(); g.arc(lx, ly - 2, 3.4, PI, 0); g.stroke()
    }
    if (bad.has(c.id) && opt.hatch !== false) { const [x, y] = T(c.cx, c.cz); g.fillStyle = hp; g.globalAlpha = .55; g.beginPath(); g.arc(x, y, radOf(c) * sc + 3, 0, TAU); g.fill(); g.globalAlpha = 1 }
  }
  for (const [x, y, rr, n, al] of badges) { const lab = '×' + n; const fs = Math.round(clamp(rr * .55, 10, 12)); g.globalAlpha = al; g.font = `700 ${fs}px "Be Vietnam Pro",sans-serif`; const bw = g.measureText(lab).width + 6, bx = x + rr * .7, by = y - rr * .7 - fs; g.fillStyle = '#1b1b1b'; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.roundRect ? g.roundRect(bx - 2, by, bw, fs + 3, 4) : g.rect(bx - 2, by, bw, fs + 3); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(lab, bx + 1, by + fs) }
  g.globalAlpha = 1;
  for (const c of L.clumps) {
    g.globalAlpha = (c.kind === 'bomb' || c.kind === 'haz') && opt.sel !== false && hiOn() && !hiBomb(c) ? .18 : 1;
    if (c.kind === 'bomb') {
      const [x, y] = T(c.cx, c.cz); const rr = Math.max(7, .6 * BSCALE[c.size] * sc); g.strokeStyle = '#d62f2f'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - rr, y - rr); g.lineTo(x + rr, y + rr); g.moveTo(x + rr, y - rr); g.lineTo(x - rr, y + rr); g.stroke();
      g.fillStyle = '#d62f2f'; g.font = '700 12px "Be Vietnam Pro",sans-serif'; g.textAlign = 'left'; g.fillText(c.size, x + rr + 2, y - rr + 4); if (bad.has(c.id)) { g.beginPath(); g.arc(x, y, rr + 4, 0, TAU); g.stroke() }
    }
    if (c.kind === 'haz') { const [x, y] = T(c.cx, c.cz); g.fillStyle = '#8e44ad'; g.beginPath(); regPoly(6, Math.max(8, 1.2 * sc), 0).forEach(([a, b], i) => i ? g.lineTo(x + a, y + b) : g.moveTo(x + a, y + b)); g.closePath(); g.fill() }
  }
  g.globalAlpha = 1;
  /* holes */
  if (ev && S.holes && S.holes.length && opt.holes !== false && S.focus === 'EMPTY_AREA') { g.strokeStyle = 'rgba(214,47,47,.6)'; g.setLineDash([3, 3]); g.lineWidth = 1; S.holes.forEach(h => { const [x, y] = T(h.x, h.z); g.beginPath(); g.arc(x, y, h.c * sc, 0, TAU); g.stroke() }); g.setLineDash([]) }
  /* selection */
  if (opt.sel !== false && S.sel.size) {
    const seen = new Set(); for (const id of S.sel) {
      const c = L.clumps.find(c => c.id === id); if (!c) continue; const k = c.uid != null && c.uid >= 0 ? c.uid : 'c' + c.id; if (seen.has(k)) continue; seen.add(k);
      const mem = c.uid != null && c.uid >= 0 ? L.clumps.filter(o => o.uid === c.uid) : [c]; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; mem.forEach(m => { if (m.kind === 'bomb' || m.kind === 'haz') { x0 = Math.min(x0, m.cx - 1); x1 = Math.max(x1, m.cx + 1); z0 = Math.min(z0, m.cz - 1); z1 = Math.max(z1, m.cz + 1); return } slotsOf(m).forEach(s => { const r = FP(s.t) / 2; x0 = Math.min(x0, s.x - r); x1 = Math.max(x1, s.x + r); z0 = Math.min(z0, s.z - r); z1 = Math.max(z1, s.z + r) }) });
      const [a, b] = T(x0, z1), [c2, d2] = T(x1, z0); g.strokeStyle = '#3341c4'; g.lineWidth = 2.5; g.strokeRect(a - 5, b - 5, c2 - a + 10, d2 - b + 10); if (S.focusId) { const f = L.clumps.find(o => o.id === S.focusId); if (f && mem.includes(f) && mem.length > 1) { const [fx, fy] = T(f.cx, f.cz); g.setLineDash([4, 3]); g.beginPath(); g.arc(fx, fy, radOf(f) * sc + 3, 0, TAU); g.stroke(); g.setLineDash([]) } }
    }
  }
  /* spawn */
  { const [x, y] = T(L.spawn.x, L.spawn.z); g.fillStyle = '#111'; g.beginPath(); g.arc(x, y, Math.max(7, R(0) * sc), 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke() }
  if (zoneLabels) zoneLabels();
  if (box) { g.strokeStyle = '#3341c4'; g.setLineDash([4, 3]); g.strokeRect(box[0], box[1], box[2] - box[0], box[3] - box[1]); g.setLineDash([]) }
  g.restore();
}
export function draw() { const d = devicePixelRatio || 1; ctx.setTransform(d, 0, 0, d, 0, 0); drawMap(ctx, cv.width / d, cv.height / d, S.view); if (S.overlay) S.overlay(ctx, cv.width / d, cv.height / d, S.view); if (S.selOverlay && !S.draw) S.selOverlay(ctx, cv.width / d, cv.height / d, S.view); $('#empty').hidden = !!S.L }
export function fit() { if (!S.L) return; const b = bboxOf(S.L.clumps); const r = cv.getBoundingClientRect(); S.view.x = (b.x0 + b.x1) / 2; S.view.z = (b.z0 + b.z1) / 2; S.view.sc = Math.min(r.width / (b.x1 - b.x0 + 30), r.height / (b.z1 - b.z0 + 40)); draw() }
export function renderLegend() {
  const L = [['<span class="chip" style="background:#e5383b;outline:1.5px solid #111"></span>', 'Goal G1'], ['<span class="chip" style="background:#f48c06;outline:1.5px solid #111"></span>', 'G2'], ['<span class="chip" style="background:#2a9d47;outline:1.5px solid #111"></span>', 'G3'], ['<span class="chip" style="background:#1f6feb;outline:1.5px solid #111"></span>', 'G4'], ['<span class="chip" style="background:#8e44ad;outline:1.5px solid #111"></span>', 'G5'],
  ['<span class="chip" style="background:' + supCol(1) + ';outline:1px solid #888"></span>', 'Support (đậm dần theo tier)'], ['<span class="chip" style="background:#ece6d8;outline:1px dashed #a59d89"></span>', 'Filler / path (ngoài brief)'],
  ['<b>▲×N</b>', 'Tower N tầng'], ['<b style="background:#1b1b1b;color:#fff;border-radius:4px;padding:0 3px">×N</b>', 'Xếp N tầng (thấy tầng trên cùng)'], ['<b style="color:#d62f2f">✕ L/M/S</b>', 'Bomb'], ['<span class="chip" style="background:#8e44ad;border-radius:2px"></span>', 'Hazard (marker)'],
  ['<span class="chip" style="background:#111"></span>', 'Spawn (xuất ra 0,0,0)'], ['<span class="chip" style="border:3px solid #1f8a3b;background:none"></span>', 'Vòng mở màn'],
  ['<span class="chip" style="background:#efe4c8;border-radius:2px;outline:1px solid #bbb"></span>', 'Đất Unity 16 m'], ['<span class="chip" style="background:#f3c08a;border-radius:2px"></span>', 'Cầu nối'], ['<b style="font-size:10px">S1</b>', 'Số trên chấm = size · zoom sát: ảnh object · rê chuột: tên object']];
  $('#legend').innerHTML = L.map(([a, b]) => `<div>${a}<span>${b}</span></div>`).join(''); $('#legend').hidden = !S.lay.K
}
export const IMG = new Map();
export let drawQ = 0;
export const redrawSoon = () => { if (drawQ) return; drawQ = requestAnimationFrame(() => { drawQ = 0; draw() }) };
export function imgFor(id) {
  let e = IMG.get(id); if (e) return e.ok ? e.im : null; const c = S.byId.get(id); if (!c || c.ic < 0) { IMG.set(id, { ok: false }); return null } e = { ok: false }; IMG.set(id, e);
  chunk(c.ic).then(a => { const b64 = a[c.ip]; if (!b64 || !/^[A-Za-z0-9+/=]+$/.test(b64)) return; const im = new Image(); im.onload = () => { e.ok = true; e.im = im; redrawSoon() }; im.src = 'data:image/webp;base64,' + b64 }); return null
}
