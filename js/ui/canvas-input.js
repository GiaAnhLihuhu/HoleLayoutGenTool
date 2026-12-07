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
import { customize, hitSlot, objC, objDelete, roleItem } from './edit-object.js';
import { renderInsp } from './inspector.js';
import { closeMenu, openMenu } from './menu.js';
import { addItemAt } from './palette.js';
import { closePicker } from './picker.js';
import { renderRight } from './right-panel.js';
import { toast } from './toast.js';

export let drag = null, box = null, spaceDown = false;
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


/* ---------- nút scale: chọn cụm → kéo biểu tượng ở góc khung để phóng to / thu nhỏ (số object tự tăng / giảm) ---------- */
function selBoxW() { const cs = selC().filter(c => c.kind !== 'bomb' && c.kind !== 'haz'); if (!cs.length || !S.L) return null; const b = bboxOf(cs); return { ...b, cx: (b.x0 + b.x1) / 2, cz: (b.z0 + b.z1) / 2 }; }
function handlePos(v, w, h) { const b = selBoxW(); if (!b) return null; const [x, y] = W2S(b.x1, b.z1, v, w, h); return { x: x + 12, y: y - 12, b }; }
function selOverlay(g, w, h, v) {
  const hp = handlePos(v, w, h); if (!hp) return; const b = hp.b;
  if (drag && drag.mode === 'scaleH') {
    const f = drag.f || 1; const [x0, y0] = W2S(b.cx - (b.cx - b.x0) * f, b.cz + (b.z1 - b.cz) * f, v, w, h), [x1, y1] = W2S(b.cx + (b.x1 - b.cx) * f, b.cz - (b.cz - b.z0) * f, v, w, h);
    g.save(); g.setLineDash([6, 4]); g.strokeStyle = '#ff7a00'; g.lineWidth = 2; g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.setLineDash([]);
    g.fillStyle = '#ff7a00'; g.font = '700 13px "Be Vietnam Pro",sans-serif'; g.fillText('×' + f.toFixed(2), x1 + 8, y0 - 6); g.restore(); return;
  }
  g.save(); g.fillStyle = '#fff'; g.strokeStyle = '#3a5bd9'; g.lineWidth = 2; g.beginPath(); g.arc(hp.x, hp.y, 10, 0, 7); g.fill(); g.stroke();
  g.strokeStyle = '#3a5bd9'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(hp.x - 4.5, hp.y + 4.5); g.lineTo(hp.x + 4.5, hp.y - 4.5); g.moveTo(hp.x + 1, hp.y - 4.5); g.lineTo(hp.x + 4.5, hp.y - 4.5); g.lineTo(hp.x + 4.5, hp.y - 1); g.moveTo(hp.x - 1, hp.y + 4.5); g.lineTo(hp.x - 4.5, hp.y + 4.5); g.lineTo(hp.x - 4.5, hp.y + 1); g.stroke(); g.restore();
}
function hitHandle(e) { const r = cv.getBoundingClientRect(); const hp = handlePos(S.view, r.width, r.height); if (!hp) return null; return Math.hypot(e.clientX - r.left - hp.x, e.clientY - r.top - hp.y) < 13 ? hp.b : null; }

/** Gắn sự kiện DOM — main.js gọi sau khi mọi module đã nạp. */
export function init() {
  S.selOverlay = selOverlay;
  cv.addEventListener('pointerleave', () => slotTip(null));
  cv.addEventListener('pointerdown', e => {
    if (!S.L) return; cv.setPointerCapture(e.pointerId); closeMenu(); const [x, z] = s2w(e.clientX, e.clientY);
    const pan = e.button === 1 || e.button === 2 || spaceDown;
    if (S.drawH && !pan) { S.drawH.down(e, x, z); return }
    { const hb = !pan && hitHandle(e); if (hb) { drag = { mode: 'scaleH', cx: hb.cx, cz: hb.cz, d0: Math.max(.5, Math.hypot(x - hb.cx, z - hb.cz)), f: 1 }; draw(); return } }
    if (S.placing && !pan) { addItemAt(S.placing, +x.toFixed(2), +z.toFixed(2)); if (!e.shiftKey) { S.placing = null; cv.style.cursor = '' } return }
    if (S.obj && !pan) { const h = hitSlot(x, z); if (h && h.c.id === S.obj.id) { S.obj.i = h.i; drag = { mode: 'obj', x, z, moved: false }; renderInsp(); draw(); return } S.obj = null }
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
    const [x, z] = s2w(e.clientX, e.clientY); S.mouse = [x, z]; if (S.drawH && !(drag && drag.mode === 'pan')) { S.drawH.move(e, x, z); return } if (!drag) { slotTip(e, x, z); cv.style.cursor = hitHandle(e) ? 'nesw-resize' : (S.placing ? 'crosshair' : ''); return }
    if (drag.mode === 'scaleH') { drag.f = Math.max(.3, Math.min(4, Math.hypot(x - drag.cx, z - drag.cz) / drag.d0)); draw(); return } slotTip(null);
    if (drag.mode === 'obj') {
      const c = objC(); if (!c) return; let dx = x - drag.x, dz = z - drag.z; if (!e.altKey) { dx = Math.round(dx / .25) * .25; dz = Math.round(dz / .25) * .25 } if (!dx && !dz) return; if (!drag.moved) { pushUndo(); drag.moved = true }
      const r = -rad(c.rot || 0), ca = Math.cos(r), sa = Math.sin(r); const p = c.pts[S.obj.i]; p[0] = +(p[0] + dx * ca - dz * sa).toFixed(3); p[1] = +(p[1] + dx * sa + dz * ca).toFixed(3); c.ver++; drag.x += dx; drag.z += dz; draw(); return
    }
    if (drag.mode === 'pan') { S.view.x = drag.vx - (e.clientX - drag.sx) / S.view.sc; S.view.z = drag.vz + (e.clientY - drag.sy) / S.view.sc; draw(); return }
    if (drag.mode === 'box') { const r = cv.getBoundingClientRect(); box = [drag.bx, drag.by, e.clientX - r.left, e.clientY - r.top]; draw(); return }
    let dx = x - drag.x, dz = z - drag.z; if (!e.altKey) { dx = Math.round(dx / .5) * .5; dz = Math.round(dz / .5) * .5 } if (!dx && !dz) return;
    if (!drag.moved) { pushUndo(); drag.moved = true }
    if (drag.mode === 'spawn') { S.L.spawn.x += dx; S.L.spawn.z += dz; S.L.clumps.forEach(c => { if (c.kind === 'open') { c.cx += dx; c.cz += dz; c.ax = c.cx; c.az = c.cz } }) }
    else selC().forEach(c => { if (!c.locked && c.kind !== 'open') { c.cx = +(c.cx + dx).toFixed(2); c.cz = +(c.cz + dz).toFixed(2) } });
    drag.x += dx; drag.z += dz; draw()
  });
  cv.addEventListener('pointerup', e => {
    if (S.drawH && !(drag && drag.mode === 'pan')) { S.drawH.up(e); return } if (!drag) return; if (drag.mode === 'scaleH') { const f = drag.f; drag = null; if (Math.abs(f - 1) > .02) act('grow', f); else draw(); return }
    if (drag.mode === 'box' && box) {
      const [a, b] = s2w(Math.min(box[0], box[2]) + cv.getBoundingClientRect().left, Math.min(box[1], box[3]) + cv.getBoundingClientRect().top), [c2, d2] = s2w(Math.max(box[0], box[2]) + cv.getBoundingClientRect().left, Math.max(box[1], box[3]) + cv.getBoundingClientRect().top);
      if (Math.abs(box[2] - box[0]) > 4) S.L.clumps.forEach(c => { if (c.cx >= a && c.cx <= c2 && c.cz <= b && c.cz >= d2 && c.kind !== 'open') { const grp = c.uid != null && c.uid >= 0 ? S.L.clumps.filter(o => o.uid === c.uid) : [c]; grp.forEach(o => drag.rem ? S.sel.delete(o.id) : S.sel.add(o.id)) } }); box = null; renderInsp(); draw()
    }
    if (drag.mode === 'move' && drag.moved) reeval();
    if (drag.mode === 'spawn' && drag.moved) reeval(); if (drag.mode === 'obj' && drag.moved) reeval(); drag = null
  });
  cv.addEventListener('dblclick', e => {
    if (!S.L) return; if (S.drawH) { S.drawH.dbl(e); return } const [x, z] = s2w(e.clientX, e.clientY); const h = hitSlot(x, z); if (!h) { S.obj = null; renderInsp(); draw(); return }
    const c = h.c; if (c.locked) { toast('Cụm đang khoá. Mở khoá (L) trước khi sửa từng object.'); return } if (!c.custom) { pushUndo(); customize(c) } S.obj = { id: c.id, i: h.i }; S.focusId = c.id;
    S.sel = new Set(c.uid != null && c.uid >= 0 ? S.L.clumps.filter(o => o.uid === c.uid).map(o => o.id) : [c.id]); reeval(true)
  });
  cv.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('application/x-hlt')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy' } });
  cv.addEventListener('drop', e => { const v = e.dataTransfer.getData('application/x-hlt'); if (!v) return; e.preventDefault(); e.stopPropagation(); const [x, z] = s2w(e.clientX, e.clientY); addItemAt(v, +x.toFixed(2), +z.toFixed(2)) });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { e.preventDefault(); const [x, z] = s2w(e.clientX, e.clientY); const k = Math.exp(-e.deltaY * .0015); S.view.sc = clamp(S.view.sc * k, .5, 80); const [x2, z2] = s2w(e.clientX, e.clientY); S.view.x += x - x2; S.view.z += z - z2; draw() }, { passive: false });
  addEventListener('keydown', e => {
    if (S.drawH) { const tg = e.target.tagName; if (tg !== 'INPUT' && tg !== 'TEXTAREA' && tg !== 'SELECT' && S.drawH.key(e)) { e.preventDefault(); return } } if (e.key === 'Escape') { closeMenu(); closePicker(); $('#modal').hidden = true; if (S.placing) { S.placing = null; cv.style.cursor = '' } if (S.obj) { S.obj = null; renderInsp(); draw() } return } const tg = e.target.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT') return; const k = e.key; const mod = e.ctrlKey || e.metaKey;
    if (k === ' ') { spaceDown = true; return }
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
    if (k === 'q' || k === 'Q') act('rot', S.L && ['city', 'frame', 'avenue'].includes(S.L.tpl) ? 45 : 15);
    else if (k === 'e' || k === 'E') act('rot', S.L && ['city', 'frame', 'avenue'].includes(S.L.tpl) ? -45 : -15);
    else if (k === '[') act('scale', 1 / 1.08); else if (k === ']') act('scale', 1.08);
    else if (k === 'l' || k === 'L') act('lock'); else if ((k === 'Delete' || k === 'Backspace') && S.obj) objDelete(); else if (k === 'Delete' || k === 'Backspace') act('del');
    else if ('pPrRvV'.includes(k)) openMenu(k.toUpperCase());
    else if (k === '3') toast('Preview 3D thuộc tab ② Fill Objects (chưa build).');
  });
  addEventListener('keyup', e => { if (e.key === ' ') spaceDown = false });
}
