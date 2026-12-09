// ui/canvas-input.js — Chuột / phím trên canvas: chọn, kéo, khung chọn, pan, zoom, phím tắt.
import { genSoon, reeval } from '../app/generate.js';
import { pushUndo, redo, undo } from '../app/history.js';
import { $ } from '../core/dom.js';
import { clamp, hyp, rad } from '../core/math.js';
import { FP, S } from '../core/state.js';
import { radOf, slotsOf } from '../gen/patterns.js';
import { act, selC } from './actions.js';
import { copySel, pasteAt } from './clipboard.js';
import { W2S, cv, draw } from './draw.js';
import { bboxOf } from '../gen/layout-util.js';
import { hitSlot, norm360, objC, objClear, objDelete, objHas, objList, objPick, roleItem, yawClumps, yawObjs } from './edit-object.js';
import { dimsOf } from '../sim/overlap.js';
import { renderInsp } from './inspector.js';
import { stretchUnits } from './transform.js';
import { closeMenu, openMenu } from './menu.js';
import { addItemAt } from './palette.js';
import { closePicker } from './picker.js';
import { renderRight } from './right-panel.js';
import { toast } from './toast.js';
import { openCtxMenu } from './ctx-menu.js';

export let drag = null, box = null, spaceDown = false;
/* Phím công cụ kiểu Unity: giữ Q = Hand (kéo chuột trái để pan), giữ W = Move (kéo chuột trái ở đâu cũng dời vùng chọn). Nhấn nhả Q nhanh không kéo = xoay như cũ. */
export let qDown = false, qUsed = false, wDown = false;
function rotKey(k, e) {
  const q = k.toLowerCase() === 'q';
  if (S.obj || e.shiftKey) { const d = (q ? -1 : 1) * (S.obj && e.shiftKey ? 90 : 15); if (S.obj) yawObjs({ d }); else if (S.sel.size) { pushUndo(); yawClumps(S.L.clumps.filter(c => S.sel.has(c.id) && !c.locked), { d }); reeval(true) } return }
  const big = S.L && ['city', 'frame', 'avenue'].includes(S.L.tpl); act('rot', q ? (big ? 45 : 15) : (big ? -45 : -15));
}
/** Giữ W + kéo chuột trái: bấm vào cụm / object chưa chọn thì chọn nó, rồi dời toàn bộ vùng chọn (bấm vào chỗ trống cũng kéo được). */
function wGrab(e, x, z) {
  if (S.obj) {
    const h = hitSlot(x, z);
    if (h && !objHas(h.c.id, h.i) && !objPick(h.c, h.i, e.shiftKey ? 'add' : 'set')) { toast('Cụm đang khoá. Mở khoá (L) trước khi sửa từng object.'); return true }
    if (!objList().length) return false;
    drag = { mode: 'obj', x, z, moved: false }; renderInsp(); draw(); return true;
  }
  const c = hit(x, z);
  if (c && !S.sel.has(c.id)) { const grp = c.uid != null && c.uid >= 0 ? S.L.clumps.filter(o => o.uid === c.uid).map(o => o.id) : [c.id]; if (e.shiftKey) grp.forEach(i => S.sel.add(i)); else S.sel = new Set(grp); S.focusId = c.id }
  if (!S.sel.size) return false;
  drag = { mode: 'move', x, z, moved: false }; renderInsp(); draw(); return true;
}
export const s2w = (sx, sy) => { const r = cv.getBoundingClientRect(); return [(sx - r.left - r.width / 2) / S.view.sc + S.view.x, -(sy - r.top - r.height / 2) / S.view.sc + S.view.z] };
export function hit(x, z) {
  const L = S.L; if (!L) return null; let best = null, bd = 1e9;
  for (const c of L.clumps) {
    if (c.kind === 'bomb' || c.kind === 'haz' || c.kind === 'tower') { const d = hyp(c.cx - x, c.cz - z); if (d < Math.max(1.4, 10 / S.view.sc) && d < bd) { bd = d; best = c } continue }
    for (const s of slotsOf(c)) { const d = hyp(s.x - x, s.z - z) - FP(s.t) / 2; if (d < .5 && d < bd) { bd = d; best = c } }
  }
  if (best) return best; let br = 1e9; for (const c of L.clumps) { const r = radOf(c); if (hyp(c.cx - x, c.cz - z) < r && r < br && c.kind !== 'open') { br = r; best = c } } return best
}

/** Rê chuột lên một object trên map: hiện tên object, size, vai trò. */
let tipEl2 = null;
function slotTip(e, x, z) {
  if (!tipEl2) { tipEl2 = document.createElement('div'); tipEl2.id = 'slotTip'; document.body.append(tipEl2) }
  const h = e && S.L ? hitSlot(x, z) : null; if (!h) { tipEl2.hidden = true; return }
  const s = slotsOf(h.c).find(q => q.i === h.i); if (!s) { tipEl2.hidden = true; return }
  const id = s.oid || roleItem(s.r, s.t); const o = id && S.byId.get(id);
  tipEl2.textContent = `${id || '(chưa gắn object)'} · size ${s.t}${o && o.pts !== s.t ? ' (catalog ' + o.pts + ')' : ''} · ${s.r === 'F' ? 'filler' : s.r}${s.l ? ' · tầng ' + (s.l + 1) : ''}`;
  tipEl2.hidden = false; tipEl2.style.left = (e.clientX + 14) + 'px'; tipEl2.style.top = (e.clientY + 14) + 'px'
}


let rc = null;   // vị trí bấm chuột phải: thả tại chỗ = mở bảng thao tác nhanh, kéo = pan
/* ---------- nút scale: chọn cụm → kéo biểu tượng ở góc khung để phóng to / thu nhỏ (số object tự tăng / giảm) ---------- */
function selBoxW() { const cs = selC().filter(c => c.kind !== 'bomb' && c.kind !== 'haz'); if (!cs.length || !S.L) return null; const b = bboxOf(cs); return { ...b, cx: (b.x0 + b.x1) / 2, cz: (b.z0 + b.z1) / 2 }; }
/* Tay cầm cạnh (giữa 4 cạnh khung chọn): kéo để giãn / co cụm theo một chiều. */
function edgePos(v, w, h) { const b = selBoxW(); if (!b) return null; const P = (x, z) => W2S(x, z, v, w, h);
  return { b, list: [['L', ...P(b.x0, b.cz)], ['R', ...P(b.x1, b.cz)], ['T', ...P(b.cx, b.z1)], ['B', ...P(b.cx, b.z0)]] }; }
function hitEdge(e) { if (S.obj) return null; const r = cv.getBoundingClientRect(); const ep = edgePos(S.view, r.width, r.height); if (!ep) return null;
  const mx = e.clientX - r.left, my = e.clientY - r.top; const k = ep.list.find(([, x, y]) => Math.abs(mx - x) < 9 && Math.abs(my - y) < 9); return k ? { side: k[0], b: ep.b } : null; }
function handlePos(v, w, h) { const b = selBoxW(); if (!b) return null; const [x, y] = W2S(b.x1, b.z1, v, w, h); const [x0] = W2S(b.x0, b.z1, v, w, h); return { x: x + 12, y: y - 12, rx: x0 - 12, ry: y - 12, b }; }
/** Tay cầm xoay object (khi đang sửa object): đặt ở góc trên phải object chính. */
function objHandle(v, w, h) {
  const c = objC(); if (!c || !S.obj) return null; const s = slotsOf(c).find(q => q.i === S.obj.i); if (!s) return null;
  const id = s.oid || roleItem(s.r, s.t); const [a, b2] = id ? dimsOf(id) : [FP(s.t), FP(s.t)]; const r = Math.max(a, b2) / 2 * v.sc;
  const [x, y] = W2S(s.x, s.z, v, w, h); return { x: x + r * .75 + 12, y: y - r * .75 - 12, cx: s.x, cz: s.z, sx: x, sy: y };
}
function hitObjRot(e) { const r = cv.getBoundingClientRect(); const hp = objHandle(S.view, r.width, r.height); if (!hp) return null; return Math.hypot(e.clientX - r.left - hp.x, e.clientY - r.top - hp.y) < 13 ? hp : null; }
function rotIcon(g, x, y, col) { g.save(); g.fillStyle = '#fff'; g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.stroke();
  g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, 4.8, -2.6, 1.9); g.stroke(); const ex = x + 4.8 * Math.cos(1.9), ey = y + 4.8 * Math.sin(1.9); g.beginPath(); g.moveTo(ex - 3.2, ey - .4); g.lineTo(ex, ey); g.lineTo(ex + .6, ey - 3.4); g.stroke(); g.restore(); }
function selOverlay(g, w, h, v) {
  if (S.obj) {                                        // chế độ sửa object: chỉ có tay cầm xoay object
    const oh = objHandle(v, w, h); if (!oh) return;
    if (drag && drag.mode === 'objRot') { g.save(); g.strokeStyle = '#ff7a00'; g.setLineDash([4, 3]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(oh.sx, oh.sy); g.lineTo(oh.x, oh.y); g.stroke(); g.setLineDash([]); g.fillStyle = '#ff7a00'; g.font = '700 13px "Be Vietnam Pro",sans-serif'; const dv = -drag.deg; g.fillText((dv > 0 ? '↻ +' : dv < 0 ? '↺ ' : '') + dv + '°', oh.x + 14, oh.y - 8); g.restore(); }
    rotIcon(g, oh.x, oh.y, '#ff7a00'); return;
  }
  const hp = handlePos(v, w, h); if (!hp) return; const b = hp.b;
  if (drag && drag.mode === 'edgeH') {                // xem trước khung mới khi kéo cạnh
    const n = drag.nb; const [x0, y0] = W2S(n.x0, n.z1, v, w, h), [x1, y1] = W2S(n.x1, n.z0, v, w, h);
    g.save(); g.setLineDash([6, 4]); g.strokeStyle = '#ff7a00'; g.lineWidth = 2; g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.setLineDash([]);
    g.fillStyle = '#ff7a00'; g.font = '700 13px "Be Vietnam Pro",sans-serif'; g.fillText(`${(n.x1 - n.x0).toFixed(1)} × ${(n.z1 - n.z0).toFixed(1)} m`, x1 + 8, y0 - 6); g.restore(); return;
  }
  { const ep = edgePos(v, w, h); g.save(); g.fillStyle = '#fff'; g.strokeStyle = '#ff7a00'; g.lineWidth = 2;
    ep.list.forEach(([s, x, y]) => { const horiz = s === 'T' || s === 'B'; g.beginPath(); g.rect(x - (horiz ? 9 : 4), y - (horiz ? 4 : 9), horiz ? 18 : 8, horiz ? 8 : 18); g.fill(); g.stroke(); }); g.restore(); }
  if (drag && drag.mode === 'scaleH') {
    const f = drag.f || 1; const [x0, y0] = W2S(b.cx - (b.cx - b.x0) * f, b.cz + (b.z1 - b.cz) * f, v, w, h), [x1, y1] = W2S(b.cx + (b.x1 - b.cx) * f, b.cz - (b.cz - b.z0) * f, v, w, h);
    g.save(); g.setLineDash([6, 4]); g.strokeStyle = '#ff7a00'; g.lineWidth = 2; g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.setLineDash([]);
    g.fillStyle = '#ff7a00'; g.font = '700 13px "Be Vietnam Pro",sans-serif'; g.fillText('×' + f.toFixed(2), x1 + 8, y0 - 6); g.restore(); return;
  }
  if (drag && drag.mode === 'rotH') {               // xem trước: khung xoay quanh tâm vùng chọn + góc
    const a = rad(drag.deg || 0), ca = Math.cos(a), sa = Math.sin(a); const cs = [[b.x0, b.z0], [b.x1, b.z0], [b.x1, b.z1], [b.x0, b.z1]].map(([x, z]) => { const dx = x - b.cx, dz = z - b.cz; return W2S(b.cx + dx * ca - dz * sa, b.cz + dx * sa + dz * ca, v, w, h) });
    const [cx, cy] = W2S(b.cx, b.cz, v, w, h); g.save(); g.setLineDash([6, 4]); g.strokeStyle = '#ff7a00'; g.lineWidth = 2; g.beginPath(); cs.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cs[3][0], cs[3][1]); g.stroke(); g.fillStyle = '#ff7a00'; g.font = '700 13px "Be Vietnam Pro",sans-serif'; g.fillText((drag.deg > 0 ? '+' : '') + drag.deg + '°', cx + 8, cy - 8); g.restore(); return;
  }
  { const x = hp.rx, y = hp.ry; g.save(); g.fillStyle = '#fff'; g.strokeStyle = '#3a5bd9'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.stroke();
    g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, 4.8, -2.6, 1.9); g.stroke(); const ex = x + 4.8 * Math.cos(1.9), ey = y + 4.8 * Math.sin(1.9); g.beginPath(); g.moveTo(ex - 3.2, ey - .4); g.lineTo(ex, ey); g.lineTo(ex + .6, ey - 3.4); g.stroke(); g.restore(); }
  g.save(); g.fillStyle = '#fff'; g.strokeStyle = '#3a5bd9'; g.lineWidth = 2; g.beginPath(); g.arc(hp.x, hp.y, 10, 0, 7); g.fill(); g.stroke();
  g.strokeStyle = '#3a5bd9'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(hp.x - 4.5, hp.y + 4.5); g.lineTo(hp.x + 4.5, hp.y - 4.5); g.moveTo(hp.x + 1, hp.y - 4.5); g.lineTo(hp.x + 4.5, hp.y - 4.5); g.lineTo(hp.x + 4.5, hp.y - 1); g.moveTo(hp.x - 1, hp.y + 4.5); g.lineTo(hp.x - 4.5, hp.y + 4.5); g.lineTo(hp.x - 4.5, hp.y + 1); g.stroke(); g.restore();
}
function hitHandle(e) { const r = cv.getBoundingClientRect(); const hp = handlePos(S.view, r.width, r.height); if (!hp) return null; return Math.hypot(e.clientX - r.left - hp.x, e.clientY - r.top - hp.y) < 13 ? hp.b : null; }
function hitRot(e) { const r = cv.getBoundingClientRect(); const hp = handlePos(S.view, r.width, r.height); if (!hp) return null; return Math.hypot(e.clientX - r.left - hp.rx, e.clientY - r.top - hp.ry) < 13 ? hp.b : null; }

/** Gắn sự kiện DOM — main.js gọi sau khi mọi module đã nạp. */
export function init() {
  S.selOverlay = selOverlay;
  cv.addEventListener('pointerleave', () => slotTip(null));
  cv.addEventListener('pointerdown', e => {
    if (!S.L) return; cv.setPointerCapture(e.pointerId); closeMenu(); const [x, z] = s2w(e.clientX, e.clientY);
    const pan = e.button === 1 || e.button === 2 || spaceDown || (qDown && e.button === 0);
    if (qDown) qUsed = true;
    if (wDown && !pan && !S.drawH && e.button === 0 && wGrab(e, x, z)) return;
    rc = e.button === 2 ? [e.clientX, e.clientY, x, z] : null;
    if (S.drawH && !pan) { S.drawH.down(e, x, z); return }
    { const ho = !pan && S.obj && hitObjRot(e); if (ho) { pushUndo(); drag = { mode: 'objRot', cx: ho.cx, cz: ho.cz, a0: Math.atan2(z - ho.cz, x - ho.cx), deg: 0, base: objList().map(o => [o.c, o.i, o.c.sya?.[o.i] || 0]) }; draw(); return } }
    { const hr = !pan && !S.obj && hitRot(e); if (hr) { drag = { mode: 'rotH', cx: hr.cx, cz: hr.cz, a0: Math.atan2(z - hr.cz, x - hr.cx), deg: 0 }; draw(); return } }
    { const he = !pan && hitEdge(e); if (he) { drag = { mode: 'edgeH', side: he.side, b: he.b, nb: { ...he.b } }; draw(); return } }
    { const hb = !pan && hitHandle(e); if (hb) { drag = { mode: 'scaleH', cx: hb.cx, cz: hb.cz, d0: Math.max(.5, Math.hypot(x - hb.cx, z - hb.cz)), f: 1 }; draw(); return } }
    if (S.placing && !pan) { addItemAt(S.placing, +x.toFixed(2), +z.toFixed(2)); if (!e.shiftKey) { S.placing = null; cv.style.cursor = '' } return }
    if (S.obj && !pan && e.button === 0) {           // đang sửa object: Shift thêm, Ctrl/Cmd bỏ, kéo vùng trống để chọn vùng
      const h = hitSlot(x, z); const rem = e.metaKey || e.ctrlKey;
      if (h) {
        const mode = e.shiftKey ? 'add' : rem ? 'rem' : objHas(h.c.id, h.i) ? 'keep' : 'set';
        if (mode === 'keep') S.obj = { id: h.c.id, i: h.i }; else if (!objPick(h.c, h.i, mode)) { toast('Cụm đang khoá. Mở khoá (L) trước khi sửa từng object.'); return }
        if (mode !== 'rem') drag = { mode: 'obj', x, z, moved: false }; renderInsp(); draw(); return
      }
      const r = cv.getBoundingClientRect(); drag = { mode: 'objbox', add: e.shiftKey, rem, bx: e.clientX - r.left, by: e.clientY - r.top }; box = [drag.bx, drag.by, drag.bx, drag.by]; return
    }
    if (!pan && hyp(x - S.L.spawn.x, z - S.L.spawn.z) < Math.max(1, 9 / S.view.sc)) { drag = { mode: 'spawn', x, z, moved: false }; return }
    const c = pan ? null : hit(x, z);
    if (c) {
      const grp = c.uid != null && c.uid >= 0 ? S.L.clumps.filter(o => o.uid === c.uid).map(o => o.id) : [c.id]; S.focusId = c.id;
      /* như Unity: Shift = thêm vào chọn, Ctrl/Cmd = bỏ khỏi chọn, bấm thường = chọn mới */
      if (e.metaKey || e.ctrlKey) { grp.forEach(i => S.sel.delete(i)); if (S.focusId === c.id) S.focusId = [...S.sel][0] ?? null; renderInsp(); draw(); return }
      if (e.shiftKey) grp.forEach(i => S.sel.add(i)); else if (!S.sel.has(c.id)) S.sel = new Set(grp); drag = { mode: 'move', x, z, moved: false }; renderInsp(); draw(); return
    }
    if (pan || e.pointerType === 'touch') { drag = { mode: 'pan', sx: e.clientX, sy: e.clientY, vx: S.view.x, vz: S.view.z }; return }
    const rem = e.metaKey || e.ctrlKey; if (!e.shiftKey && !rem) S.sel.clear(); const r = cv.getBoundingClientRect(); drag = { mode: 'box', rem, bx: e.clientX - r.left, by: e.clientY - r.top }; box = [drag.bx, drag.by, drag.bx, drag.by]; renderInsp(); draw()
  });
  cv.addEventListener('pointermove', e => {
    const [x, z] = s2w(e.clientX, e.clientY); S.mouse = [x, z]; if (S.drawH && !(drag && drag.mode === 'pan')) { S.drawH.move(e, x, z); return } if (!drag) { slotTip(e, x, z); if (qDown || wDown) { cv.style.cursor = qDown ? 'grab' : 'move'; return } cv.style.cursor = (() => { const he = hitEdge(e); return he ? (he.side === 'L' || he.side === 'R' ? 'ew-resize' : 'ns-resize') : '' })() || (hitObjRot(e) || hitRot(e) ? 'grab' : hitHandle(e) ? 'nesw-resize' : (S.placing ? 'crosshair' : '')); return }
    if (drag.mode === 'edgeH') { const b = drag.b, n = { ...b }, m = .8;
      if (drag.side === 'L') n.x0 = Math.min(x, b.x1 - m); else if (drag.side === 'R') n.x1 = Math.max(x, b.x0 + m); else if (drag.side === 'T') n.z1 = Math.max(z, b.z0 + m); else n.z0 = Math.min(z, b.z1 - m);
      drag.nb = n; draw(); return }
    if (drag.mode === 'objRot') { let d = (Math.atan2(z - drag.cz, x - drag.cx) - drag.a0) * 180 / Math.PI; d = ((d + 540) % 360) - 180; d = e.altKey ? Math.round(d) : Math.round(d / 15) * 15; drag.deg = d;
      // kéo ngược chiều kim đồng hồ trên màn hình = góc toán học dương = yaw Unity âm
      drag.base.forEach(([c, i, y0]) => { c.sya = c.sya || c.pts.map(() => 0); c.sya[i] = norm360(y0 - d); c.ver = (c.ver || 0) + 1; c._k = null; }); slotTip(null); draw(); return }
    if (drag.mode === 'rotH') { let d = (Math.atan2(z - drag.cz, x - drag.cx) - drag.a0) * 180 / Math.PI; d = ((d + 540) % 360) - 180; drag.deg = e.altKey ? Math.round(d) : Math.round(d / 15) * 15; slotTip(null); draw(); return }
    if (drag.mode === 'scaleH') { drag.f = Math.max(.3, Math.min(4, Math.hypot(x - drag.cx, z - drag.cz) / drag.d0)); draw(); return } slotTip(null);
    if (drag.mode === 'obj') {
      const c = objC(); if (!c) return; let dx = x - drag.x, dz = z - drag.z; if (!e.altKey) { dx = Math.round(dx / .25) * .25; dz = Math.round(dz / .25) * .25 } if (!dx && !dz) return; if (!drag.moved) { pushUndo(); drag.moved = true }
      for (const o of objList()) { const r = -rad(o.c.rot || 0), ca = Math.cos(r), sa = Math.sin(r); const p = o.c.pts[o.i]; p[0] = +(p[0] + dx * ca - dz * sa).toFixed(3); p[1] = +(p[1] + dx * sa + dz * ca).toFixed(3); o.c.ver++; } drag.x += dx; drag.z += dz; draw(); return
    }
    if (drag.mode === 'pan') { if (qDown) cv.style.cursor = 'grabbing'; S.view.x = drag.vx - (e.clientX - drag.sx) / S.view.sc; S.view.z = drag.vz + (e.clientY - drag.sy) / S.view.sc; draw(); return }
    if (drag.mode === 'box' || drag.mode === 'objbox') { const r = cv.getBoundingClientRect(); box = [drag.bx, drag.by, e.clientX - r.left, e.clientY - r.top]; draw(); return }
    let dx = x - drag.x, dz = z - drag.z; if (!e.altKey) { dx = Math.round(dx / .5) * .5; dz = Math.round(dz / .5) * .5 } if (!dx && !dz) return;
    if (!drag.moved) { pushUndo(); drag.moved = true }
    if (drag.mode === 'spawn') { S.L.spawn.x += dx; S.L.spawn.z += dz; S.L.clumps.forEach(c => { if (c.kind === 'open') { c.cx += dx; c.cz += dz; c.ax = c.cx; c.az = c.cz } }) }
    else selC().forEach(c => { if (!c.locked && c.kind !== 'open') { c.cx = +(c.cx + dx).toFixed(2); c.cz = +(c.cz + dz).toFixed(2) } });
    drag.x += dx; drag.z += dz; draw()
  });
  cv.addEventListener('pointerup', e => {
    if (e.button === 2 && rc && Math.hypot(e.clientX - rc[0], e.clientY - rc[1]) < 5 && !S.draw) { drag = null; const [x, z] = [rc[2], rc[3]]; rc = null; openCtxMenu(e, x, z, hit(x, z)); return }
    if (S.drawH && !(drag && drag.mode === 'pan')) { S.drawH.up(e); return } if (!drag) return; if (drag.mode === 'edgeH') { const { b, nb, side } = drag; drag = null; const fx = (nb.x1 - nb.x0) / (b.x1 - b.x0), fz = (nb.z1 - nb.z0) / (b.z1 - b.z0);
      if (Math.abs(fx - 1) < .02 && Math.abs(fz - 1) < .02) { draw(); return }
      stretchUnits(selC(), fx, fz, side === 'L' ? b.x1 : b.x0, side === 'T' ? b.z0 : b.z1); return }
    if (drag.mode === 'objRot') { const d = drag.deg; drag = null; if (!d) S.undo.pop(); reeval(true); return } if (drag.mode === 'rotH') { const d = drag.deg; drag = null; if (d) act('rot', d); else draw(); return } if (drag.mode === 'scaleH') { const f = drag.f; drag = null; if (Math.abs(f - 1) > .02) act('grow', f); else draw(); return }
    if (drag.mode === 'objbox') {
      const cr = cv.getBoundingClientRect(); const bx = box || [0, 0, 0, 0]; box = null; const m = drag; drag = null;
      if (Math.abs(bx[2] - bx[0]) < 5 && Math.abs(bx[3] - bx[1]) < 5) { if (!m.add && !m.rem) objClear(); renderInsp(); draw(); return }
      const [a, b] = s2w(Math.min(bx[0], bx[2]) + cr.left, Math.min(bx[1], bx[3]) + cr.top), [c2, d2] = s2w(Math.max(bx[0], bx[2]) + cr.left, Math.max(bx[1], bx[3]) + cr.top);
      let first = !m.add && !m.rem;
      for (const c of S.L.clumps.slice()) { if (c.kind === 'bomb' || c.kind === 'haz' || c.locked) continue; for (const s of slotsOf(c)) if (s.x >= a && s.x <= c2 && s.z <= b && s.z >= d2) { objPick(c, s.i, m.rem ? 'rem' : first ? 'set' : 'add'); first = false } }
      if (S.obj) S.sel = new Set(objList().map(o => o.c.id)); renderInsp(); draw(); return
    }
    if (drag.mode === 'box' && box) {
      const [a, b] = s2w(Math.min(box[0], box[2]) + cv.getBoundingClientRect().left, Math.min(box[1], box[3]) + cv.getBoundingClientRect().top), [c2, d2] = s2w(Math.max(box[0], box[2]) + cv.getBoundingClientRect().left, Math.max(box[1], box[3]) + cv.getBoundingClientRect().top);
      if (Math.abs(box[2] - box[0]) > 4) S.L.clumps.forEach(c => { if (c.cx >= a && c.cx <= c2 && c.cz <= b && c.cz >= d2 && c.kind !== 'open') { const grp = c.uid != null && c.uid >= 0 ? S.L.clumps.filter(o => o.uid === c.uid) : [c]; grp.forEach(o => drag.rem ? S.sel.delete(o.id) : S.sel.add(o.id)) } }); box = null; renderInsp(); draw()
    }
    if (drag.mode === 'move' && drag.moved) reeval();
    if (drag.mode === 'spawn' && drag.moved) reeval(); if (drag && drag.mode === 'obj' && drag.moved) reeval(); drag = null
  });
  cv.addEventListener('dblclick', e => {
    if (!S.L) return; if (S.drawH) { S.drawH.dbl(e); return } const [x, z] = s2w(e.clientX, e.clientY); const h = hitSlot(x, z); if (!h) { S.obj = null; renderInsp(); draw(); return }
    const c = h.c; if (S.obj && (e.shiftKey || e.metaKey || e.ctrlKey || objHas(c.id, h.i))) { renderInsp(); draw(); return } if (!objPick(c, h.i, 'set')) { toast('Cụm đang khoá. Mở khoá (L) trước khi sửa từng object.'); return }
    S.sel = new Set(c.uid != null && c.uid >= 0 ? S.L.clumps.filter(o => o.uid === c.uid).map(o => o.id) : [c.id]); reeval(true)
  });
  cv.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('application/x-hlt')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy' } });
  cv.addEventListener('drop', e => { const v = e.dataTransfer.getData('application/x-hlt'); if (!v) return; e.preventDefault(); e.stopPropagation(); const [x, z] = s2w(e.clientX, e.clientY); addItemAt(v, +x.toFixed(2), +z.toFixed(2)) });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { e.preventDefault(); const [x, z] = s2w(e.clientX, e.clientY); const k = Math.exp(-e.deltaY * .0015); S.view.sc = clamp(S.view.sc * k, .5, 80); const [x2, z2] = s2w(e.clientX, e.clientY); S.view.x += x - x2; S.view.z += z - z2; draw() }, { passive: false });
  addEventListener('keydown', e => {
    if (S.drawH) { const tg = e.target.tagName; if (tg !== 'INPUT' && tg !== 'TEXTAREA' && tg !== 'SELECT' && S.drawH.key(e)) { e.preventDefault(); return } } if (e.key === 'Escape') { closeMenu(); closePicker(); $('#modal').hidden = true; if (S.placing) { S.placing = null; cv.style.cursor = '' } if (S.obj) { objClear(); renderInsp(); draw() } return } const tg = e.target.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT') return; const k = e.key; const mod = e.ctrlKey || e.metaKey;
    if (k === ' ') { spaceDown = true; return }
    if (!mod && (k === 'q' || k === 'Q')) { e.preventDefault(); if (!qDown) { qDown = true; qUsed = false; if (!drag) cv.style.cursor = 'grab' } return }
    if (!mod && (k === 'w' || k === 'W')) { e.preventDefault(); if (!wDown) { wDown = true; if (!drag) cv.style.cursor = 'move' } return }
    if (mod && k.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return }
    if (mod && k.toLowerCase() === 'd') { e.preventDefault(); act('dup'); return }
    if (mod && k.toLowerCase() === 'c') { e.preventDefault(); copySel(); return }
    if (mod && k.toLowerCase() === 'g') { e.preventDefault(); act('merge'); return }
    if (!mod && (k === '=' || k === '+' || k === '-') && S.sel.size) { e.preventDefault(); act('grow', k === '-' ? 1 / 1.1 : 1.1); return }
    if (mod && k.toLowerCase() === 'v') { e.preventDefault(); pasteAt(); return }
    if (mod) return;
    if (k === 'Escape') { closeMenu(); $('#modal').hidden = true; return }
    if (k === 'g' || k === 'G') { genSoon(); return }
    if ('ZDUTK'.includes(k.toUpperCase()) && k.length === 1 && !['q', 'e', 'l', 'p', 'r', 'v'].includes(k.toLowerCase())) { const L = k.toUpperCase(); if (L in S.lay) { S.lay[L] ^= 1; renderRight(); draw(); return } }
    if (k === 'e' || k === 'E') rotKey(k, e);
    else if (k === '[') act('scale', 1 / 1.08); else if (k === ']') act('scale', 1.08);
    else if (k === 'l' || k === 'L') act('lock'); else if ((k === 'Delete' || k === 'Backspace') && S.obj) objDelete(); else if (k === 'Delete' || k === 'Backspace') act('del');
    else if ('pPrRvV'.includes(k)) openMenu(k.toUpperCase());
    else if (k === '3') toast('Preview 3D thuộc tab ② Fill Objects (chưa build).');
  });
  addEventListener('keyup', e => {
    const k = (e.key || '').toLowerCase(); if (e.key === ' ') spaceDown = false;
    if (k === 'q' && qDown) { qDown = false; if (!drag) cv.style.cursor = wDown ? 'move' : ''; if (!qUsed && S.L) rotKey('q', e) }
    if (k === 'w' && wDown) { wDown = false; if (!drag) cv.style.cursor = qDown ? 'grab' : '' }
  });
  addEventListener('blur', () => { spaceDown = false; qDown = false; wDown = false; cv.style.cursor = '' });
}
