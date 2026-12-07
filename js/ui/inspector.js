// ui/inspector.js — Inspector cụm / object đang chọn.
import { reeval } from '../app/generate.js';
import { pushUndo } from '../app/history.js';
import { toast } from './toast.js';
import { OPENS, OPS, OPTIP, PN } from '../core/constants.js';
import { $, esc } from '../core/dom.js';
import { TAU, clamp } from '../core/math.js';
import { FP, S } from '../core/state.js';
import { num } from '../data/brief-parse.js';
import { comboName } from '../gen/combo-name.js';
import { UN, regionOf } from '../gen/layout-util.js';
import { slotsOf } from '../gen/patterns.js';
import { act, selC } from './actions.js';
import { draw } from './draw.js';
import { bindYaw, setClumpRole, stackByType, stackTypes, objC, objClear, objDelete, objEach, objList, roleItem, setStack, stackIdx, uncustomize, yawClumps, yawObjs, yawOf, yawRow } from './edit-object.js';
import { fillThumbs, objPicker } from './picker.js';
import { setOp } from './ops.js';
import { bindLayers, layersHTML } from './layers.js';
import { renderDrawPanel, startDraw } from './draw-mode.js';

export function renderInsp() {
  if (S.draw) { renderDrawPanel(); return }
  const el = $('#insp'); const ids = [...S.sel]; const L = S.L;
  const selU = new Set(selC().map(c => c.uid != null && c.uid >= 0 ? c.uid : 'c' + c.id));
  $('#sSel').textContent = ids.length ? `${selU.size} unit đang chọn` : '';
  if (!L || !ids.length) { el.innerHTML = '<span class="mu">Click một unit trên map. Shift+click để chọn nhiều, kéo khung trên nền trống.</span>'; return }
  if (selU.size > 1) {
    el.innerHTML = `<p>${selU.size} cụm đang chọn. Shift + bấm để thêm, Ctrl/Cmd + bấm để bỏ bớt.</p>
      <div class="row"><button data-a="merge" data-tip="Gộp các cụm đang chọn thành một cụm (Ctrl/Cmd+G).">Gộp cụm</button><button data-g="0.9" data-tip="Thu nhỏ 10%, bớt object (phím -).">− Thu nhỏ</button><button data-g="1.1" data-tip="Phóng to 10%, thêm object (phím =).">+ Phóng to</button></div>
      <div class="row" style="margin-top:6px"><button data-a="lock">Khoá (L)</button><button data-a="dup">Nhân bản</button><button data-a="del">Xoá</button><button data-a="copy">Copy</button></div>
      ${yawRow(null, 'Xoay hướng mọi object trong các cụm đang chọn, vị trí giữ nguyên (Shift+Q / Shift+E).', 'u')}`;
    el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => act(b.dataset.a));
    bindYaw(el, v => { pushUndo(); yawClumps(selC().filter(k => !k.locked), v); reeval(true) }, 'u');
    el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => act('grow', +b.dataset.g));
    return
  }
  let c = L.clumps.find(c => c.id === S.focusId && ids.includes(c.id)) || L.clumps.find(c => c.id === ids[0]); if (!c) { el.innerHTML = ''; return }
  const mem = c.uid != null && c.uid >= 0 ? L.clumps.filter(o => o.uid === c.uid) : [c];
  const oc = objC(); let objH = ''; const ol = objList();
  if (ol.length > 1) {
    const rs0 = new Set(ol.map(o => o.c.sr[o.i] || o.c.role)); const r0 = rs0.size === 1 ? [...rs0][0] : '';
    const roles2 = ['F', ...S.brief.goals.map((g, k) => 'G' + (k + 1)), ...S.brief.sup.map((x, k) => 'S' + (k + 1))]; const nc = new Set(ol.map(o => o.c.id)).size;
    objH = `<div style="border:2px solid #ff7a00;border-radius:10px;padding:8px;margin-bottom:10px"><b>${ol.length} object đã chọn</b><span class="mu"> · ${nc} cụm</span>
      <p class="note" style="margin:4px 0">Shift + bấm: thêm · Ctrl/Cmd + bấm: bỏ bớt · kéo vùng trống: chọn vùng · kéo object đã chọn: di chuyển cả nhóm.</p>
      ${yawRow(null, 'Xoay hướng mọi object đang chọn (Q / E). Mỗi object xoay tại chỗ.')}
      <label data-tip="Đổi vai trò cho mọi object đang chọn.">Vai trò<select id="obR">${r0 ? '' : '<option value="" selected>— nhiều vai trò —</option>'}${roles2.map(r => `<option ${r === r0 ? 'selected' : ''}>${r}</option>`).join('')}</select></label>
      <div class="row" style="margin-top:8px"><label class="sm" style="display:flex;gap:6px;align-items:center;color:var(--ink)" data-tip="Đặt số tầng cho mọi điểm đang chọn (1 = không chồng).">Số tầng<input id="obL" type="number" min="1" max="8" value="${Math.max(...ol.map(o => stackIdx(o.c, o.i).length))}" style="width:56px"></label><button id="obP" data-tip="Đặt cùng một object từ catalog cho mọi điểm đang chọn.">Đổi object…</button><button id="obC" data-tip="Bỏ object riêng, dùng lại object của vai trò.">Bỏ object riêng</button><button id="obD" data-tip="Xoá mọi object đang chọn (phím Delete).">Xoá ${ol.length} object</button><button id="obX" data-tip="Thoát chế độ sửa object (Esc).">Xong</button></div></div>`;
  } else if (oc && S.obj.i < oc.n) {
    c = oc; const i = S.obj.i; const role = oc.sr[i] || oc.role; const oid = oc.sid[i] || roleItem(role, oc.st[i]); const cat = S.byId.get(oid); const rs = roleSize(role);
    const roles2 = ['F', ...S.brief.goals.map((g, k) => 'G' + (k + 1)), ...S.brief.sup.map((x, k) => 'S' + (k + 1))];
    objH = `<div style="border:2px solid #ff7a00;border-radius:10px;padding:8px;margin-bottom:10px"><div class="row" style="gap:8px;align-items:center"><span class="th" style="width:52px;height:52px" data-img="${cat && cat.ic >= 0 ? cat.ic + ':' + cat.ip : ''}"></span>
      <div><b>Object ${i + 1}/${oc.n}</b><div class="mu">${esc(oid || 'filler (chọn ở bước Fill)')} · size ${oc.st[i] || oc.tier}${oc.sid[i] ? ' · object riêng' : ''}</div></div></div>
      ${cat && rs && cat.pts !== rs && role !== 'F' ? `<p class="note" style="color:var(--yel)">Object này size ${cat.pts}, khác size của ${role} (${rs}).</p>` : ''}
      <div class="g2" style="margin-top:6px"><label data-tip="Đổi vai trò riêng object này: goal nào, pack support nào, hay filler.">Vai trò<select id="obR">${roles2.map(r => `<option ${r === role ? 'selected' : ''}>${r}</option>`).join('')}</select></label>
      <label data-tip="Số object xếp chồng tại điểm này (1 = không chồng). Tăng = chép object lên trên; giảm = bỏ tầng trên cùng. Trên map hiện badge ×N.">Số tầng<input id="obL" type="number" min="1" max="8" value="${stackIdx(oc, i).length}"></label></div>
      ${yawRow(yawOf(oc, i), 'Hướng riêng object này (Q / E khi đang sửa object). Như rotation Y trong Unity.')}
      <p class="note" style="margin:4px 0 0">Kéo object trên map để di chuyển (snap 0.25 m, giữ Alt để tắt snap).</p>
      <div class="row" style="margin-top:8px"><button id="obP" data-tip="Chọn object khác từ catalog cho riêng điểm này.">Đổi object…</button>${oc.sid[i] ? '<button id="obC" data-tip="Bỏ object riêng, dùng lại object của vai trò.">Bỏ object riêng</button>' : ''}<button id="obD" data-tip="Xoá object này khỏi cụm (phím Delete).">Xoá object</button><button id="obX" data-tip="Thoát chế độ sửa object (Esc).">Xong</button></div></div>`
  }
  const fixed = ['bomb', 'haz', 'path'].includes(c.kind); const isOpen = c.kind === 'open' && !!c.rings;
  const dist = L.districts?.[c.did]?.name || '—'; const reg = L.outline ? 'ABC'[regionOf(L.outline, c.cx, c.cz) % 3] + (3 - Math.floor(regionOf(L.outline, c.cx, c.cz) / 3)) : '—';
  const whole = `<h3 class="sec">Cả cụm</h3><div class="kv" style="margin-bottom:6px"><span class="mu">Cụm</span><b>${esc(isOpen ? c.name : fixed ? c.name : (UN[c.utype] || c.name || PN[c.pat] || c.pat))}${c.lm ? ' · landmark' : ''}</b><span class="mu">Khu</span><span>${esc(dist)}</span><span class="mu">Vùng</span><span>${reg}</span><span class="mu">Tổng object</span><span>${mem.reduce((a, m) => a + slotsOf(m).length, 0)}</span></div>
  ${c.kind === 'bomb' ? `<div class="g2"><label>Size<select data-f="size">${['L', 'M', 'S'].map(x => `<option ${x === c.size ? 'selected' : ''}>${x}</option>`).join('')}</select></label><label>Kiểu<select data-f="bk">${['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8'].map(x => `<option ${x === c.bk ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>` : ''}
  ${isOpen ? `<label data-tip="Hình chung của các vòng mở màn.">Hình vòng<select data-f="shape">${Object.keys(OPENS).map(k => `<option value="${k}" ${k === c.shape ? 'selected' : ''}>${OPENS[k]}</option>`).join('')}</select></label>` : ''}
  <div class="row" style="margin-top:8px"><button data-a="lock">${c.locked ? 'Mở khoá' : 'Khoá'} (L)</button>${isOpen ? '' : '<button data-a="dup">Nhân bản</button><button data-a="del">Xoá</button>'}${fixed || isOpen ? '' : '<button data-a="rr" data-tip="Đổi sang combo khác, giữ số lượng từng vai trò của unit.">Sinh lại cụm</button>'}<button data-a="copy" data-tip="Copy cụm (Ctrl/Cmd+C), rồi di chuột tới chỗ cần và Ctrl/Cmd+V.">Copy</button>${fixed || isOpen ? '' : `<button id="reDraw" data-tip="Vào chế độ vẽ để vẽ lại lớp này (giữ object). Cụm vẽ tay thì hiện lại các điểm điều khiển để kéo chỉnh.">Vẽ lại</button>`}</div>
  <div class="row" style="margin-top:6px"><button data-g="0.9" data-tip="Thu nhỏ cả cụm 10%, bớt object (phím -).">− Thu nhỏ</button><button data-g="1.1" data-tip="Phóng to cả cụm 10%, thêm object, khoảng cách giữ nguyên (phím =).">+ Phóng to</button></div>
  ${fixed ? '' : yawRow(selC().length === 1 ? yawOf(c, 0) : null, 'Xoay hướng mọi object trong cụm, vị trí giữ nguyên (Shift+Q / Shift+E). Q / E thì xoay cả cụm, object quay theo.', 'u')}
  <p class="note">Q / E xoay cả cụm (object quay theo) · Shift+Q / E chỉ xoay hướng object · − / = thu nhỏ / phóng to · kéo để di chuyển.</p>`;
  const detail = fixed || isOpen ? '' : `<h3 class="sec">Chi tiết lớp đang chọn <span class="mu sm">${esc(PN[c.pat] || c.pat)} · ${c.role}</span></h3>
   ${c.custom && !c.draw ? `<p class="note" style="color:#c25e00;margin:0 0 6px">Lớp này đã sửa tay từng object. Sinh lại cụm sẽ mất các chỉnh sửa. <button id="unC" style="min-height:28px;padding:2px 8px;font-size:12px" data-tip="Bỏ mọi chỉnh sửa từng object, về lại hình như lúc gen.">Huỷ sửa tay</button></p>` : ''}
   <div class="g2"><label data-tip="Khoảng cách giữa các object trong lớp, tính theo bội số footprint. 1.0–1.15 là sát, 1.3–1.6 là thưa (phím [ ]).">Mật độ k_pitch<input data-f="kp" type="number" step="0.05" min="1" max="1.6" value="${c.kp}"></label>
   <label data-tip="Góc xoay riêng lớp này.">Xoay lớp (°)<input data-f="rot" type="number" step="15" value="${c.rot}"></label></div>
   <div class="row" style="margin-top:8px">${Object.keys(OPS).map(o => `<label class="sm" style="display:flex;gap:4px;align-items:center;color:var(--ink)" data-tip="${OPTIP[o]}"><input type="checkbox" data-op="${o}" ${c.ops.includes(o) ? 'checked' : ''}>${OPS[o]}</label>`).join('')}</div>`;
  const stT = fixed || isOpen ? [] : stackTypes(selC());
  const stackH = stT.length ? `<h3 class="sec">Xếp tầng theo loại</h3><p class="note" style="margin:0 0 4px">Đặt số tầng cho mọi object cùng loại trong cụm (1 = không chồng).</p>
    <div class="stk">${stT.map(o => `<label data-tip="${esc(o.id)} · ${o.n} điểm"><span class="th" data-img="${(() => { const k = S.byId.get(o.id); return k && k.ic >= 0 ? k.ic + ':' + k.ip : ''; })()}"></span><span class="nm">${esc(o.id)} <span class="mu">×${o.n}</span></span><input data-stk="${esc(o.id)}" type="number" min="1" max="8" value="${o.lv}" aria-label="Số tầng ${esc(o.id)}"></label>`).join('')}</div>` : '';
  el.innerHTML = objH + whole + (fixed ? '' : layersHTML(c)) + stackH + detail + `<p class="note">Bấm đúp vào một object trên map để sửa riêng object đó.</p>`;
  if (!fixed) bindLayers(el, c);
  el.querySelectorAll('[data-stk]').forEach(i => i.onchange = () => { const m = Math.max(1, Math.min(8, num(i.value) | 0)); pushUndo(); const k = stackByType(selC(), i.dataset.stk, m); toast(`${i.dataset.stk}: ${k} điểm → ${m} tầng`); reeval(true) });
  if ($('#reDraw')) $('#reDraw').onclick = () => startDraw({ editing: c.id });
  fillThumbs(el);
  if ($('#unC')) $('#unC').onclick = () => { pushUndo(); uncustomize(c); S.obj = null; reeval(true) };
  if (objH && ol.length > 1) {
    $('#obR').onchange = e => { const v = e.target.value; if (!v) return; objEach((c2, j) => { c2.sr[j] = v; const t = c2.sid[j] ? S.byId.get(c2.sid[j])?.pts : roleSize(v); c2.st[j] = t || c2.st[j]; }) };
    $('#obC').onclick = () => objEach((c2, j) => { c2.sid[j] = null; c2.st[j] = roleSize(c2.sr[j] || c2.role) || c2.st[j]; });
    bindYaw(el, yawObjs);
    $('#obD').onclick = objDelete; $('#obX').onclick = () => { objClear(); renderInsp(); draw() };
    $('#obL').onchange = e => { const m = num(e.target.value); pushUndo(); const by = new Map(); ol.forEach(({ c: c2, i: j }) => { const k = c2.pts[j].join(','); if (!by.has(c2)) by.set(c2, new Map()); by.get(c2).set(k, j) });
      for (const [c2, pts] of by) [...pts.values()].sort((a, b) => b - a).forEach(j => setStack(c2, j, m)); objClear(); toast('Đã đặt ' + m + ' tầng cho ' + ol.length + ' điểm.'); reeval(true) };
    $('#obP').onclick = () => objPicker({ anchor: $('#obP'), cur: null, title: 'Chọn object cho ' + ol.length + ' điểm', onPick: id => objEach((c2, j) => { c2.sid[j] = id; c2.st[j] = S.byId.get(id).pts; }) });
  } else if (objH) {
    const oc2 = objC(), i = S.obj.i; $('#obR').onchange = e => { pushUndo(); oc2.sr[i] = e.target.value; const t = oc2.sid[i] ? S.byId.get(oc2.sid[i])?.pts : roleSize(e.target.value); oc2.st[i] = t || oc2.st[i]; oc2.ver++; reeval(true) };
    $('#obL').onchange = e => { pushUndo(); S.obj.i = setStack(oc2, i, num(e.target.value)); S.objs = null; reeval(true) };
    bindYaw(el, yawObjs);
    $('#obD').onclick = objDelete; $('#obX').onclick = () => { objClear(); renderInsp(); draw() }; if ($('#obC')) $('#obC').onclick = () => { pushUndo(); oc2.sid[i] = null; oc2.st[i] = roleSize(oc2.sr[i]) || oc2.st[i]; oc2.ver++; reeval(true) };
    $('#obP').onclick = () => objPicker({ anchor: $('#obP'), cur: oc2.sid[i] || roleItem(oc2.sr[i], oc2.st[i]), title: 'Chọn object cho điểm ' + (i + 1), onPick: id => { pushUndo(); oc2.sid[i] = id; oc2.st[i] = S.byId.get(id).pts; oc2.ver++; reeval(true) } })
  }
  el.querySelectorAll('[data-f]').forEach(i => i.onchange = () => {
    pushUndo(); const f = i.dataset.f; const v = i.value;
    if (f === 'role') setClumpRole(c, v, roleSize(v)); else if (['n', 'tier', 'kp', 'rot'].includes(f)) c[f] = f === 'tier' ? clamp(num(v) | 0, 1, 11) : f === 'kp' ? clamp(num(v), 1, 1.6) : f === 'n' ? Math.max(1, num(v) | 0) : num(v); else c[f] = v;
    if (f === 'size' || f === 'bk') c.name = 'Bomb ' + c.size + ' · ' + c.bk; if (f === 'pat' && c.kind === 'hero') c.name = comboName(c); c._k = null; reeval(true)
  });
  el.querySelectorAll('[data-op]').forEach(i => i.onchange = () => { const on = i.checked; if (i.dataset.op === 'inter' && on) i.checked = false; setOp([c], i.dataset.op, on) });
  el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => act(b.dataset.a));
  el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => act('grow', +b.dataset.g));
  bindYaw(el, v => { pushUndo(); yawClumps(selC().filter(k => !k.locked), v); reeval(true) }, 'u');
}
export function roleSize(r) { const b = S.brief; if (!b) return 0; const o = r[0] === 'G' ? b.goals[+r.slice(1) - 1] : r[0] === 'S' ? b.sup[+r.slice(1) - 1] : null; return o ? o.size : 0 }
export function setRings(c, k) { const rs = c.rings; while (rs.length > k) rs.pop(); while (rs.length < k) { const l = rs[rs.length - 1]; const t = l.t; const r = +(l.r + FP(t) * 1.05).toFixed(2); rs.push({ r, t, n: Math.round(TAU * r / (FP(t) * 1.05)), role: l.role }) } c.n = rs.reduce((a, g) => a + g.n, 0) }
