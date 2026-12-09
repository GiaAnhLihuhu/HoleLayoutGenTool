// ui/draw-mode.js — Chế độ vẽ pattern bằng chuột: Đường, Vòng, Lưới, Bút rải, Tẩy (docs/PatternDrawTool.md).
// Mỗi nét vẽ xong là một cụm riêng (pat 'poly', custom) có lưu tham số nét (c.draw) để chọn lại và vẽ lại / kéo điểm.
import { reeval } from '../app/generate.js';
import { pushUndo } from '../app/history.js';
import { GCOL } from '../core/constants.js';
import { $, esc } from '../core/dom.js';
import { clamp, hyp } from '../core/math.js';
import { hash, mulberry } from '../core/rng.js';
import { FP, S } from '../core/state.js';
import { num } from '../data/brief-parse.js';
import { avoidOverlap, freeStroke, gridStroke, lineStroke, rectStroke, ringStroke, triStroke } from '../draw/tools.js';
import { slotsOf } from '../gen/patterns.js';
import { newId } from './actions.js';
import { W2S, cv, draw, supCol } from './draw.js';
import { customize } from './edit-object.js';
import { renderInsp } from './inspector.js';
import { objPicker } from './picker.js';
import { toast } from './toast.js';

export const DTOOLS = { line: ['Đường', '1'], ring: ['Vòng', '2'], rect: ['Vuông', '5'], tri: ['Tam giác', '6'], grid: ['Lưới', '3'], brush: ['Bút rải', '4'], erase: ['Tẩy', 'X'] };
const HINT = {
  line: 'Bấm từng điểm · bấm lại điểm đầu để khép kín · Enter hoặc bấm đúp để xong · Backspace bỏ điểm cuối · kéo một điểm để chỉnh.',
  ring: 'Bấm giữ ở tâm rồi kéo ra bán kính. Tâm tự hút vào spawn / tâm cụm gần đó. Kéo chấm tâm hoặc chấm bán kính để chỉnh.',
  grid: 'Kéo một khung chữ nhật. Kéo chấm góc để chỉnh.',
  tri: 'Kéo chéo một khung: tam giác đỉnh ở cạnh trên, đáy ở cạnh dưới, object rải đều 3 cạnh, luôn có object ở 3 đỉnh. Giữ Shift (hoặc bật Tam giác đều) để ra tam giác đều. Kéo chấm góc để chỉnh.',
  rect: 'Kéo chéo một khung: object rải đều trên 4 cạnh, luôn có object ở 4 góc. Giữ Shift (hoặc bật Giữ vuông) để ra hình vuông. Kéo chấm góc để chỉnh.',
  brush: 'Giữ chuột và vẽ tự do: object nối nhau dọc theo nét bút (như Đường nhưng vẽ tay). Thả chuột là xong một nét.',
  erase: 'Giữ chuột và quét qua các object để xoá.',
};
const DEF = { stack: 1, jitter: 0, seed: 1, kp: 1.05, avoid: false, closed: false, curved: false, rows: 1, sides: 0, arc: 360, rings: 1, rot: 0, kind: 'square', radius: 3, density: 50, mode: 'seq', seq: '' };

/* ---------- mục brush ---------- */
const roleObj = r => r[0] === 'G' ? S.brief.goals[+r.slice(1) - 1] : r[0] === 'S' ? S.brief.sup[+r.slice(1) - 1] : null;
function resolve(key) {
  if (key.startsWith('id:')) { const id = key.slice(3); const o = S.byId.get(id); return { r: 'F', t: o?.pts || 1, oid: id, label: id }; }
  const o = roleObj(key); return { r: key, t: o?.size || 1, oid: null, label: key + ' · ' + (o?.id || '?') };
}
const itemCol = it => /^G/.test(it.r) ? GCOL[it.r] : supCol(it.t);
function picker(D) {
  const its = D.items.map(x => ({ ...resolve(x.key), w: Math.max(0, +x.w || 0) }));
  if (!its.length) return () => null;
  if (D.p.mode === 'seq') {
    // Chuỗi trống (hoặc giá trị mặc định cũ "1,2" khi có hơn 2 mục) = lần lượt mọi mục theo thứ tự.
    const raw = String(D.p.seq || '').trim(); const auto = !raw || (raw === '1,2' && its.length > 2);
    let seq = auto ? its.map((_, i) => i) : raw.split(/[,\s]+/).map(x => (x | 0) - 1).filter(i => i >= 0 && i < its.length); if (!seq.length) seq = its.map((_, i) => i);
    return k => its[seq[((k % seq.length) + seq.length) % seq.length]];
  }
  if (D.tool === 'grid' && D.p.kind === 'checker' && its.length >= 2) return k => its[k % 2];   // bàn cờ trộn tỉ lệ: 2 mục đầu
  const tot = its.reduce((a, b) => a + b.w, 0) || 1;
  return k => { const r = mulberry(hash(k, 7919))() * tot; let acc = 0; for (const it of its) { acc += it.w; if (r < acc) return it; } return its[its.length - 1]; };
}
const pitchOf = D => { const ts = D.items.map(x => resolve(x.key).t); return FP(Math.max(1, ...ts)) * clamp(+D.p.kp || 1.05, 1, 1.8); };

/* ---------- bắt điểm (snap) ---------- */
// Snap tối ưu cho map hố đen: hút vào spawn, tâm cụm, điểm điều khiển gần (trong ~12 px); còn lại làm tròn 0.25 m. Giữ Alt để tắt.
function snapPt(x, z, e, extra = []) {
  if (e && e.altKey) return [x, z, null];
  const lim = 12 / S.view.sc; let best = null, bd = lim;
  const cand = [[S.L.spawn.x, S.L.spawn.z, 'spawn'], ...extra.map(p => [p[0], p[1], 'điểm']), ...centers().map(c => [c[0], c[1], 'tâm cụm'])];
  for (const [cx, cz, lab] of cand) { const d = hyp(cx - x, cz - z); if (d < bd) { bd = d; best = [cx, cz, lab]; } }
  if (best) return best;
  return [Math.round(x * 4) / 4, Math.round(z * 4) / 4, null];
}
function centers() {
  const g = new Map(); for (const c of S.L.clumps) { if (c.kind === 'bomb' || c.kind === 'haz') continue; const k = c.uid ?? 'c' + c.id; const a = g.get(k) || { x: 0, z: 0, n: 0 }; a.x += c.cx; a.z += c.cz; a.n++; g.set(k, a); }
  return [...g.values()].map(a => [a.x / a.n, a.z / a.n]);
}

/* ---------- điểm của nét hiện tại ---------- */
function strokePts(D) {
  const p = D.p, pitch = pitchOf(D), ctrl = D.ctrl.concat(D.ghost ? [D.ghost] : []);
  if (D.tool === 'line') return lineStroke(ctrl, { closed: p.closed, curved: p.curved, pitch, rows: p.rows | 0 || 1 });
  if (D.tool === 'ring' && ctrl.length >= 2) return ringStroke(ctrl[0], hyp(ctrl[1][0] - ctrl[0][0], ctrl[1][1] - ctrl[0][1]), { sides: p.sides | 0, arc: +p.arc || 360, rings: p.rings | 0 || 1, pitch, rot: +p.rot || 0 });
  if (D.tool === 'tri' && ctrl.length >= 2) return triStroke(ctrl[0], ctrl[1], { rows: p.rows | 0 || 1, pitch });
  if (D.tool === 'rect' && ctrl.length >= 2) return rectStroke(ctrl[0], ctrl[1], { rows: p.rows | 0 || 1, pitch });
  if (D.tool === 'grid' && ctrl.length >= 2) return gridStroke(ctrl[0], ctrl[1], { kind: p.kind, pitch, rot: +p.rot || 0 });
  if (D.tool === 'brush') return freeStroke(D.ctrl, { rows: p.rows | 0 || 1, pitch, jitter: (+p.jitter || 0) / 100, seed: p.seed | 0 });
  return [];
}
function existingSlots(exceptId) {
  const out = []; for (const c of S.L.clumps) { if (c.kind === 'bomb' || c.kind === 'haz' || c.id === exceptId) continue; for (const s of slotsOf(c)) out.push({ x: s.x, z: s.z, rad: FP(s.t) / 2 }); } return out;
}
function finalPts(D) {
  const pick = picker(D); let pts = strokePts(D).map(q => ({ ...q, it: pick(q.k) }));
  if (D.p.avoid) { const ex = existingSlots(D.editing); pts = pts.filter(q => avoidOverlap([q], ex, FP(q.it.t) / 2).length); }
  return pts;
}

/* ---------- bắt đầu / kết thúc ---------- */
export function startDraw(opt = {}) {
  if (!S.L || !S.brief) { toast('Gen layout trước rồi mới vẽ'); return; }
  const prev = S.draw;
  const ed = opt.editing != null ? S.L.clumps.find(c => c.id === opt.editing) : null;
  const s0 = S.brief.sup.findIndex(o => !o.goal); let items = prev?.items || (s0 >= 0 ? [{ key: 'S' + (s0 + 1), w: 1 }] : S.brief.goals[0] ? [{ key: 'G1', w: 1 }] : []);
  let tool = opt.tool || prev?.tool || 'line', p = { ...DEF, ...(prev?.p || {}) }, ctrl = [];
  if (ed) {
    const keys = new Map(); slotsOf(ed).forEach(s => { const k = s.oid ? 'id:' + s.oid : s.r === 'F' ? null : s.r; if (k) keys.set(k, (keys.get(k) || 0) + 1); });
    if (keys.size) items = [...keys].map(([key, w]) => ({ key, w }));
    if (ed.draw) { tool = ed.draw.tool; p = { ...DEF, ...ed.draw.p }; ctrl = ed.draw.ctrl.map(q => q.slice()); items = ed.draw.items || items; }
  }
  if (!ed) p.closed = false;
  S.draw = { tool, p, items, ctrl, ghost: null, editing: ed ? ed.id : null, dabs: [] };
  cv.style.cursor = 'crosshair'; S.overlay = overlay; S.drawH = handlers; renderDrawPanel(); draw(); $('#insp').scrollIntoView({ block: 'start', behavior: 'smooth' });
}
/** Chưa có object để vẽ: báo rõ + nháy khung chọn object ở panel. */
function needItems() {
  toast('Chưa chọn object để vẽ. Ở panel bên phải, mục "Object vẽ": chọn Goal / support hoặc bấm + Object… rồi vẽ.');
  const sec = document.querySelector('#dItems'); if (sec) { sec.scrollIntoView({ block: 'center', behavior: 'smooth' }); sec.classList.remove('flash'); void sec.offsetWidth; sec.classList.add('flash'); }
}
export function stopDraw() { S.draw = null; S.overlay = null; S.drawH = null; cv.style.cursor = ''; renderInsp(); draw(); syncBtn(); }
function syncBtn() { const b = $('#drawBtn'); if (b) b.classList.toggle('on', !!S.draw); }

/** Ghi điểm của nét vào cụm c (pat 'poly'), lưu tham số nét để vẽ lại / scale. */
function applyPts(c, pts, D) {
  const k = Math.max(1, Math.min(6, D.p.stack | 0 || 1)); if (k > 1) pts = pts.flatMap(q => Array.from({ length: k }, (_, l) => ({ ...q, l })));
  const cx = pts.reduce((a, q) => a + q.x, 0) / pts.length, cz = pts.reduce((a, q) => a + q.z, 0) / pts.length;
  Object.assign(c, {
    pat: 'poly', custom: true, cx: +cx.toFixed(2), cz: +cz.toFixed(2), ax: cx, az: cz, rot: 0, n: pts.length,
    pts: pts.map(q => [+(q.x - cx).toFixed(3), +(q.z - cz).toFixed(3)]), sr: pts.map(q => q.it.r), st: pts.map(q => q.it.t), sl: pts.map(q => q.l || 0), sid: pts.map(q => q.it.oid),
    role: pts[0].it.r, tier: pts[0].it.t, name: 'Nét vẽ · ' + DTOOLS[D.tool][0], ver: (c.ver || 0) + 1, _k: null,
    draw: { tool: D.tool, p: { ...D.p }, ctrl: D.ctrl.map(q => q.slice()), items: D.items.map(x => ({ ...x })) },
  });
  delete c.orig;
}
/** Sinh lại điểm của cụm vẽ tay từ tham số nét (sau khi scale / sửa tham số). Trả false nếu không còn điểm nào. */
export function regenDrawn(c) {
  if (!c.draw) return false;
  const D = { tool: c.draw.tool, p: { ...DEF, ...c.draw.p }, items: c.draw.items, ctrl: c.draw.ctrl.map(q => q.slice()), ghost: null, editing: c.id };
  const pts = finalPts(D); if (!pts.length) return false; applyPts(c, pts, D); return true;
}
function commit() {
  const D = S.draw; if (!D) return;
  if (!D.items.some(it => (it.w ?? 1) > 0)) { needItems(); return; }
  const pts = finalPts(D);
  if (!pts.length) { toast(D.p.avoid ? 'Nét vẽ chưa có object nào (mọi điểm đều đè lên object có sẵn; tắt “Tránh đè” nếu muốn vẽ đè)' : 'Nét vẽ chưa có object nào'); return; }
  pushUndo();
  const L = S.L; let c = D.editing != null ? L.clumps.find(o => o.id === D.editing) : null;
  if (!c) { c = { id: newId(), uid: Math.max(0, ...L.clumps.map(o => o.uid | 0)) + 1, kind: 'unit', utype: 'drawn', locked: false, did: 0, kp: 1.05, rot: 0, ops: [] }; L.clumps.push(c); }
  else if (!c.custom) customize(c);
  applyPts(c, pts, D);
  S.sel = new Set([c.id]); S.focusId = c.id;
  // tiếp tục ở chế độ vẽ cho nét mới; cụm vừa vẽ được chọn để "Vẽ lại" nếu cần
  D.ctrl = []; D.ghost = null; D.dabs = []; D.editing = null; D.p.closed = false;   // khép kín chỉ áp cho nét vừa vẽ
  reeval(true); renderDrawPanel();
}

/* ---------- chuột / phím ---------- */
let drag = null;
const handlers = {
  down(e, x, z) {
    const D = S.draw; const tol = 10 / S.view.sc;
    if (D.tool === 'erase') { pushUndo(); drag = { erase: true }; erase(x, z); return true; }
    if (!D.items.some(it => (it.w ?? 1) > 0)) { needItems(); return true; }
    if (D.tool === 'brush') { D.p.seed = (Math.random() * 1e9) | 0; D.ctrl = [[x, z]]; drag = { brush: true }; draw(); return true; }
    const hi = D.ctrl.findIndex(q => hyp(q[0] - x, q[1] - z) < tol);
    if (hi >= 0) {
      if (D.tool === 'line' && hi === 0 && D.ctrl.length >= 3 && !D.p.closed && D.ghost) { D.p.closed = true; D.ghost = null; commit(); return true; }
      drag = { handle: hi }; return true;
    }
    const [sx, sz] = snapPt(x, z, e, D.ctrl);
    if (D.tool === 'line') { D.ctrl.push([sx, sz]); D.ghost = null; }
    else if (D.tool === 'ring' || D.tool === 'grid' || D.tool === 'rect' || D.tool === 'tri') { D.ctrl = [[sx, sz], [sx, sz]]; drag = { handle: 1, fresh: true }; }
    draw(); return true;
  },
  move(e, x, z) {
    const D = S.draw; D.mouse = [x, z];
    if (drag?.erase) { erase(x, z); return true; }
    if (drag?.brush) { const l = D.ctrl[D.ctrl.length - 1]; if (hyp(l[0] - x, l[1] - z) > .25) D.ctrl.push([x, z]); draw(); return true; }
    if (drag && drag.handle != null) { const sn = snapPt(x, z, e, D.ctrl.filter((_, i) => i !== drag.handle)); D.ctrl[drag.handle] = [sn[0], sn[1]]; D.snapLab = sn[2];
      if ((D.tool === 'rect' || D.tool === 'tri') && (e.shiftKey || D.p.square) && D.ctrl.length >= 2) { const o = D.ctrl[1 - drag.handle], q = D.ctrl[drag.handle]; const hr = D.tool === 'tri' ? Math.sqrt(3) / 2 : 1;   // tam giác đều: cao = rộng × √3/2
        const w = Math.max(Math.abs(q[0] - o[0]), Math.abs(q[1] - o[1]) / hr); D.ctrl[drag.handle] = [o[0] + Math.sign(q[0] - o[0] || 1) * w, o[1] + Math.sign(q[1] - o[1] || 1) * w * hr]; }
      draw(); return true; }
    if (D.tool === 'line' && D.ctrl.length && !D.p.closed) { const sn = snapPt(x, z, e, D.ctrl); D.ghost = [sn[0], sn[1]]; D.snapLab = sn[2]; }
    draw(); return true;
  },
  up() {
    const D = S.draw; const d = drag; drag = null; if (!d) return true;
    if (d.erase) { reeval(true); return true; }
    if (d.brush) { if (D.ctrl.length === 1) D.ctrl.push([D.ctrl[0][0] + .01, D.ctrl[0][1]]); commit(); return true; }
    if (d.fresh) { const [a, b] = D.ctrl; if (hyp(a[0] - b[0], a[1] - b[1]) < .3) { D.ctrl = []; toast('Kéo rộng hơn một chút'); draw(); return true; } commit(); return true; }
    if (D.editing != null && D.ctrl.length >= 2) { commit(); return true; }
    draw(); return true;
  },
  dbl() { const D = S.draw; if (D.tool === 'line' && D.ctrl.length >= 2) { D.ghost = null; commit(); } return true; },
  key(e) {
    const D = S.draw; const k = e.key;
    if (k === 'Escape') { if (D.ctrl.length) { D.ctrl = []; D.ghost = null; D.editing = null; D.p.closed = false; draw(); renderDrawPanel(); } else stopDraw(); return true; }
    if (k === 'Enter') { D.ghost = null; if (D.ctrl.length >= 2 || (D.tool === 'line' && D.ctrl.length >= 1)) commit(); return true; }
    if (k === 'Backspace' && D.tool === 'line' && D.ctrl.length) { D.ctrl.pop(); draw(); return true; }
    const t = Object.keys(DTOOLS).find(x => DTOOLS[x][1].toLowerCase() === k.toLowerCase());
    if (t && !e.ctrlKey && !e.metaKey) { D.tool = t; D.ctrl = []; D.ghost = null; renderDrawPanel(); draw(); return true; }
    return false;
  },
};
function erase(x, z) {
  const r = +S.draw.p.radius || 3;
  for (const c of S.L.clumps.slice()) {
    if (c.kind === 'bomb' || c.kind === 'haz' || c.kind === 'open' || c.locked) continue;
    const ss = slotsOf(c); const hit = ss.filter(s => hyp(s.x - x, s.z - z) < r);
    if (!hit.length) continue;
    customize(c); const del = new Set(hit.map(s => s.i));
    ['pts', 'sr', 'st', 'sl', 'sid', 'sya'].forEach(f => { if (c[f]) c[f] = c[f].filter((_, i) => !del.has(i)); });
    c.n = c.pts.length; c.ver = (c.ver || 0) + 1; c._k = null;
    if (!c.n) S.L.clumps = S.L.clumps.filter(o => o !== c);
  }
  draw();
}

/* ---------- vẽ preview ---------- */
function overlay(g, w, h, v) {
  const D = S.draw; if (!D) return;
  const T = (x, z) => W2S(x, z, v, w, h);
  if (D.tool === 'erase' || D.tool === 'brush') {
    if (D.mouse) { const [x, y] = T(...D.mouse); g.save(); g.setLineDash([5, 4]); g.strokeStyle = D.tool === 'erase' ? '#d62f2f' : '#3a5bd9'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, (+D.p.radius || 3) * v.sc, 0, 7); g.stroke(); g.restore(); }
    if (D.tool === 'erase') return;
  }
  const pick = picker(D); const ex = D.p.avoid ? existingSlots(D.editing) : [];
  const ctrl = D.ctrl.concat(D.ghost ? [D.ghost] : []);
  for (const q of strokePts(D)) {
    const it = pick(q.k); const rr = FP(it.t) / 2; const bad = D.p.avoid && ex.some(s => hyp(s.x - q.x, s.z - q.z) < (s.rad + rr) * .92);
    const [x, y] = T(q.x, q.z); g.globalAlpha = bad ? .35 : .75; g.fillStyle = bad ? '#d62f2f' : itemCol(it);
    g.beginPath(); g.arc(x, y, Math.max(2, rr * v.sc - 1), 0, 7); g.fill(); g.globalAlpha = 1;
    if (bad) { g.strokeStyle = '#d62f2f'; g.lineWidth = 1.5; g.stroke(); }
  }
  if (ctrl.length) {
    g.save(); g.strokeStyle = '#3a5bd9'; g.lineWidth = 1.2; g.setLineDash([4, 4]); g.beginPath();
    if (D.tool === 'line' || D.tool === 'brush') { ctrl.forEach((q, i) => { const [x, y] = T(...q); i ? g.lineTo(x, y) : g.moveTo(x, y); }); if (D.p.closed && D.tool === 'line') g.closePath(); }
    else if (D.tool === 'ring' && ctrl.length >= 2) { const [x0, y0] = T(...ctrl[0]); const [x1, y1] = T(...ctrl[1]); g.moveTo(x0, y0); g.lineTo(x1, y1); }
    else if ((D.tool === 'grid' || D.tool === 'rect' || D.tool === 'tri') && ctrl.length >= 2) { const [x0, y0] = T(...ctrl[0]); const [x1, y1] = T(...ctrl[1]); g.rect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)); }
    g.stroke(); g.setLineDash([]);
    if (D.tool !== 'brush') D.ctrl.forEach(q => { const [x, y] = T(...q); g.fillStyle = '#fff'; g.strokeStyle = '#3a5bd9'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.stroke(); });
    if (D.snapLab) { const q = drag && drag.handle != null ? D.ctrl[drag.handle] : D.ghost; if (q) { const [x, y] = T(...q); g.fillStyle = '#3a5bd9'; g.font = '600 11px "Be Vietnam Pro",sans-serif'; g.fillText('↳ ' + D.snapLab, x + 8, y - 8); } }
    g.restore();
  }
  const n = finalPts(D).length; if (n && D.mouse) { const [x, y] = T(...D.mouse); g.fillStyle = '#1b1f27'; g.font = '700 12px "Be Vietnam Pro",sans-serif'; g.fillText(n + ' object', x + 12, y + 18); }
}

/* ---------- panel thuộc tính ---------- */
const field = (k, label, html, tip) => `<label data-tip="${esc(tip || '')}">${label}${html}</label>`;
const inp = (k, v, attr = '') => `<input data-dp="${k}" value="${esc(String(v))}" ${attr}>`;
export function renderDrawPanel() {
  const D = S.draw; const el = $('#insp'); if (!D || !el) return; syncBtn();
  const p = D.p; const roles = ['G', 'S'].flatMap(x => (x === 'G' ? S.brief.goals : S.brief.sup).map((o, i) => x + (i + 1)));
  const toolP = {
    line: `${field('closed', 'Khép kín', `<select data-dp="closed"><option value="">Không</option><option value="1" ${p.closed ? 'selected' : ''}>Có</option></select>`, 'Nối điểm cuối về điểm đầu thành vòng.')}
      ${field('curved', 'Dạng', `<select data-dp="curved"><option value="">Thẳng</option><option value="1" ${p.curved ? 'selected' : ''}>Cong</option></select>`, 'Thẳng: gấp khúc qua các điểm. Cong: đường mượt đi qua các điểm.')}
      ${field('rows', 'Số hàng', inp('rows', p.rows, 'type="number" min="1" max="4"'), 'Số hàng song song dọc theo đường.')}`,
    ring: `${field('sides', 'Số cạnh', inp('sides', p.sides, 'type="number" min="0" max="12"'), '0 = tròn; 3–12 = đa giác đều.')}
      ${field('arc', 'Cung (°)', inp('arc', p.arc, 'type="number" min="30" max="360" step="15"'), '360 = vòng kín; nhỏ hơn = cung hở.')}
      ${field('rings', 'Số vòng', inp('rings', p.rings, 'type="number" min="1" max="6"'), 'Số vòng đồng tâm, đi ra ngoài.')}
      ${field('rot', 'Xoay (°)', inp('rot', p.rot, 'type="number" step="15"'), 'Xoay điểm bắt đầu / đa giác.')}`,
    tri: `${field('rows', 'Số hàng viền', inp('rows', p.rows, 'type="number" min="1" max="4"'), 'Số tam giác lồng vào trong, cách nhau một bước.')}
      ${field('square', 'Tam giác đều', `<select data-dp="square"><option value="">Không</option><option value="1" ${p.square ? 'selected' : ''}>Có</option></select>`, 'Luôn ra tam giác đều (hoặc giữ Shift khi kéo).')}`,
    rect: `${field('rows', 'Số hàng viền', inp('rows', p.rows, 'type="number" min="1" max="4"'), 'Số khung lồng vào trong, cách nhau một bước.')}
      ${field('square', 'Giữ vuông', `<select data-dp="square"><option value="">Không</option><option value="1" ${p.square ? 'selected' : ''}>Có</option></select>`, 'Luôn ra hình vuông (hoặc giữ Shift khi kéo).')}`,
    grid: `${field('kind', 'Kiểu', `<select data-dp="kind">${[['square', 'Vuông'], ['hex', 'So le'], ['checker', 'Bàn cờ'], ['border', 'Chỉ viền']].map(([k, l]) => `<option value="${k}" ${p.kind === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`, 'Bàn cờ: ô xen kẽ dùng mục 1 và mục 2 của brush.')}
      ${field('rot', 'Xoay (°)', inp('rot', p.rot, 'type="number" step="15"'), 'Xoay cả lưới.')}`,
    brush: `${field('rows', 'Số hàng', inp('rows', p.rows || 1, 'type="number" min="1" max="6"'), 'Số hàng object chạy song song theo nét bút. 1 = một đường object nối nhau.')}
      ${field('jitter', 'Độ lộn xộn (%)', inp('jitter', p.jitter || 0, 'type="number" min="0" max="100" step="10"'), '0 = thẳng hàng theo nét; cao hơn = lệch ngẫu nhiên quanh nét.')}`,
    erase: `${field('radius', 'Bán kính (m)', inp('radius', p.radius, 'type="number" min="0.5" max="15" step="0.5"'), 'Bán kính tẩy.')}`,
  }[D.tool];
  const items = D.items.map((x, i) => {
    const it = resolve(x.key); const o = S.byId.get(it.oid || roleObj(it.r)?.id);
    return `<div class="dit"><span class="num">${i + 1}</span><span class="th" data-img="${o && o.ic >= 0 ? o.ic + ':' + o.ip : ''}"></span><span class="chip" style="background:${itemCol(it)}"></span><span class="lab" title="${esc(it.label)}">${esc(it.label)} · ${it.t}</span>
      ${p.mode === 'mix' ? `<input data-iw="${i}" type="number" min="0" value="${x.w}" aria-label="Tỉ lệ" data-tip="Tỉ lệ của mục này trong nét.">` : ''}<button class="ib" data-ix="${i}" aria-label="Bỏ mục">×</button></div>`;
  }).join('');
  el.innerHTML = `<h3 class="sec">Vẽ pattern ${D.editing != null ? '<span class="mu sm">· đang vẽ lại cụm #' + D.editing + '</span>' : ''}</h3>
    <div class="row dtools">${Object.entries(DTOOLS).map(([k, [l, key]]) => `<button data-dt="${k}" class="${D.tool === k ? 'on' : ''}" data-tip="${esc(HINT[k])} (phím ${key})">${l}</button>`).join('')}</div>
    <p class="note">${esc(HINT[D.tool])} Giữ Alt để tắt bắt điểm.</p>
    ${D.tool === 'erase' ? '' : `<div id="dItems"><h3 class="sec">Object vẽ</h3>${items || '<p class="note" style="color:var(--red,#c0392b);font-weight:600">⚠ Chưa có object để vẽ. Chọn Goal / support hoặc bấm + Object… bên dưới.</p>'}
    <div class="row" style="margin-top:6px"><select id="dAddR" aria-label="Thêm vai trò"><option value="">+ Goal / support…</option>${roles.map(r => `<option>${r} · ${esc(roleObj(r)?.id || '')}</option>`).join('')}</select><button id="dAddO" data-tip="Thêm một object bất kỳ trong catalog (tính là filler).">+ Object…</button></div></div>
    <div class="g2" style="margin-top:6px">${field('mode', 'Trộn', `<select data-dp="mode"><option value="mix" ${p.mode === 'mix' ? 'selected' : ''}>Theo tỉ lệ</option><option value="seq" ${p.mode === 'seq' ? 'selected' : ''}>Lặp theo thứ tự</option></select>`, 'Theo tỉ lệ: bốc ngẫu nhiên theo số ở mỗi mục. Lặp theo thứ tự: theo chuỗi số mục, ví dụ 1,2,1,3.')}
      ${p.mode === 'seq' ? field('seq', 'Chuỗi', inp('seq', p.seq, `placeholder="${D.items.map((_, i) => i + 1).join(',') || '1,2'}"`), 'Số thứ tự mục, cách nhau dấu phẩy, vd 1,2,3 hoặc 1,1,2. Để trống = lần lượt mọi mục. Lưới bàn cờ: lặp theo đường chéo.') : ''}
      ${field('kp', 'Khoảng cách', inp('kp', p.kp, 'type="number" min="1" max="1.8" step="0.05"'), 'Bội số footprint của object lớn nhất: 1.0 sát nhau, 1.3–1.6 thưa.')}
      ${field('avoid', 'Tránh đè', `<select data-dp="avoid"><option value="1" ${p.avoid ? 'selected' : ''}>Có</option><option value="" ${p.avoid ? '' : 'selected'}>Không</option></select>`, 'Bỏ các điểm đè lên object đang có (preview tô đỏ).')}
      ${field('stack', 'Số tầng', inp('stack', p.stack || 1, 'type="number" min="1" max="6"'), 'Mỗi điểm xếp chồng bao nhiêu object (1 = không chồng). Trên map hiện badge ×N.')}</div>`}
    <h3 class="sec">Thông số ${esc(DTOOLS[D.tool][0].toLowerCase())}</h3><div class="g2">${toolP}</div>
    <div class="row" style="margin-top:10px">${D.tool !== 'erase' && D.tool !== 'brush' ? '<button class="pri" id="dOk" data-tip="Tạo cụm từ nét đang vẽ (Enter).">Xong nét (Enter)</button>' : ''}<button id="dEnd" data-tip="Thoát chế độ vẽ (Esc khi không có nét dở).">Thoát vẽ</button></div>`;
  import('./picker.js').then(m => m.fillThumbs(el));
  el.querySelectorAll('[data-dt]').forEach(b => b.onclick = () => { D.tool = b.dataset.dt; D.ctrl = []; D.ghost = null; renderDrawPanel(); draw(); });
  el.querySelectorAll('[data-dp]').forEach(i => i.onchange = () => { const k = i.dataset.dp; let v = i.value; if (['closed', 'curved', 'avoid', 'square'].includes(k)) v = !!v; else if (!['kind', 'mode', 'seq'].includes(k)) v = num(v); D.p[k] = v; if (k === 'mode') renderDrawPanel(); draw(); });
  el.querySelectorAll('[data-iw]').forEach(i => i.onchange = () => { D.items[+i.dataset.iw].w = Math.max(0, num(i.value)); draw(); });
  el.querySelectorAll('[data-ix]').forEach(b => b.onclick = () => { D.items.splice(+b.dataset.ix, 1); renderDrawPanel(); draw(); });
  const ar = $('#dAddR'); if (ar) ar.onchange = () => { if (!ar.value) return; D.items.push({ key: ar.value.split(' · ')[0], w: 1 }); renderDrawPanel(); draw(); };
  const ao = $('#dAddO'); if (ao) ao.onclick = () => objPicker({ anchor: ao, title: 'Object để vẽ', onPick: id => { D.items.push({ key: 'id:' + id, w: 1 }); renderDrawPanel(); draw(); } });
  const ok = $('#dOk'); if (ok) ok.onclick = () => { D.ghost = null; commit(); };
  $('#dEnd').onclick = stopDraw;
}
