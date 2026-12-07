// data/brief-parse.js — Đọc brief từ bảng dán / CSV / Excel: nhận cột theo từ khoá, tách pattern, support pack; brief mẫu.
import { $, esc } from '../core/dom.js';
import { S } from '../core/state.js';
import { setBrief } from '../ui/brief-form.js';
import { toast } from '../ui/toast.js';

export function parseTable(txt) {
  const first = txt.split(/\r?\n/)[0] || '';
  const d = first.includes('\t') ? '\t' : (first.split(';').length > first.split(',').length ? ';' : ',');
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"') { if (txt[i + 1] === '"') { cell += '"'; i++ } else q = false } else cell += c }
    else if (c === '"') q = true;
    else if (c === d) { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.some(x => x.trim())) rows.push(row); row = [] }
    else cell += c;
  }
  row.push(cell); if (row.some(x => x.trim())) rows.push(row);
  return rows;
}
export const num = x => { const v = parseFloat(String(x ?? '').replace(',', '.')); return isFinite(v) ? v : 0 };
export const PTOK = [['dring', /double\s*ring/], ['checker', /checker/], ['rows', /\brows?\b/], ['diag', /diagonal/], ['tri', /triangle|v-shape|\bv\b/], ['arc', /\barc\b|wave/], ['grid', /grid/], ['frame', /border|frame/], ['spiral', /spiral/], ['clusters', /cluster/], ['spread', /spread|singly/], ['ring', /ring/]];
export function parsePatterns(s) {
  s = String(s || '').toLowerCase(); const f = [];
  for (const [k, re] of PTOK) { const g = new RegExp(re.source, 'g'); let m; while ((m = g.exec(s))) { f.push({ k, i: m.index, e: m.index + m[0].length }) } }
  f.sort((a, b) => a.i - b.i || (b.e - b.i) - (a.e - a.i));
  const out = []; let last = null;
  for (const t of f) { if (last && t.i < last.e) continue; if (last && last.k === t.k && /^\s*\/\s*$/.test(s.slice(last.e, t.i))) { last.e = t.e; continue } out.push(t); last = t }
  return out.map(t => t.k);
}
export function parseSupport(s) {
  const out = []; const re = /([A-Za-z0-9_\-.]+)\s*[x×*]\s*(\d+)\s*(?:[,(\[]\s*(?:size\s*)?(\d+)\s*[)\]]?)?/gi; let m;
  while ((m = re.exec(String(s || '')))) { out.push({ id: m[1], n: +m[2], sheet: m[3] ? +m[3] : 0 }) }
  return out;
}
export function briefFromRow(H, r) {
  const h = H.map(x => String(x).toLowerCase().trim());
  const g = (re, ex) => { const i = h.findIndex(x => re.test(x) && !(ex && ex.test(x))); return i < 0 ? '' : String(r[i] ?? '').trim() };
  const tagRaw = g(/^tag/);
  const tag = ['Super Hard', 'Extreme', 'Relief', 'Bonus', 'Hard', 'Normal'].find(t => tagRaw.toLowerCase().includes(t.toLowerCase())) || 'Normal';
  const pats = parsePatterns(g(/pattern/));
  const goals = [];
  for (let k = 1; k <= 5; k++) {
    const id = g(new RegExp('goal\\s*' + k + '\\b.*item')); const n = num(g(new RegExp('goal\\s*' + k + '\\b.*amount')));
    const sz = num(g(new RegExp('goal\\s*' + k + '\\b.*(size|hole)'), /item|amount/));
    if (id || n) goals.push({ id, n, sheet: sz, pat: pats[goals.length] || '' });
  }
  const pl = g(/placement/).toLowerCase();
  const pp = (L, d) => { const m = pl.match(new RegExp(L + '\\D{0,8}(\\d+)')); return m ? +m[1] : d };
  const lv = num(g(/^level\b|^lv\b/, /theme/));
  return {
    level: lv, pack: g(/^pack/), theme: g(/theme/), phase: g(/^phase/), tag, threat: g(/threat/), tNeed: num(g(/time needed/)), timer: num(g(/time limit/)) || 120,
    maxHole: num(g(/max hole/)) || 8, reqHole: num(g(/required hole/)), goals, sup: parseSupport(g(/support/)),
    bomb: { L: num(g(/large/, /kill/)), M: num(g(/medium/, /kill/)), S: num(g(/small/, /kill/)) },
    kill: { L: num(g(/large.*kill/)), M: num(g(/medium.*kill/)), S: num(g(/small.*kill/)) },
    place: { S: pp('s', 33), M: pp('m', 50), L: pp('l', 70) },
    shapes: g(/shape/), haz: g(/hazard/), near: g(/near/), notes: g(/note/)
  };
}
export function loadText(txt) { loadRows(parseTable(txt)) }
export function loadRows(rows) {
  rows = rows.map(r => r.map(x => String(x ?? '')));
  const hi = rows.slice(0, 15).findIndex(r => r.filter(x => /^level$|goal\s*1|support|theme|time limit|max hole/i.test(String(x).trim())).length >= 2);
  if (hi < 0 || rows.length < hi + 2) { toast('Không thấy dòng header (cần cột Level, Goal 1 item…). Bấm Cấu trúc file để xem mẫu.'); return }
  const li0 = rows[hi].findIndex(x => /^level$/i.test(String(x).trim()));
  S.hdr = rows[hi]; S.rows = rows.slice(hi + 1).filter(r => r.some(x => x.trim()) && (li0 < 0 || String(r[li0]).trim() !== ''));
  if (!S.rows.length) { toast('Có header nhưng không có dòng level nào.'); return }
  $('#lvPick').hidden = true;
  if (S.rows.length === 1) { setBrief(briefFromRow(S.hdr, S.rows[0])) }
  else {
    const li = S.hdr.findIndex(x => /^level\b/i.test(String(x).trim()) && !/theme/i.test(x));
    $('#lvPick').hidden = false;
    $('#lvPick').innerHTML = `<label style="flex:1">Chọn level (${S.rows.length} dòng)<select id="lvSel">${S.rows.map((r, i) => `<option value="${i}">L${esc(r[li] ?? i + 1)}</option>`).join('')}</select></label>`;
    $('#lvSel').onchange = e => setBrief(briefFromRow(S.hdr, S.rows[+e.target.value]));
    setBrief(briefFromRow(S.hdr, S.rows[0]));
  }
  $('#pasteBox').hidden = true;
}
export const SAMPLE = `Level\tPack\tLevel theme\tPhase\tTag\tThreat\tTime needed (s)\tTime limit (s)\tMax hole size\tRequired hole size (biggest goal)\tGoal 1 item\tGoal 1 amount\tGoal 1 hole size\tGoal 2 item\tGoal 2 amount\tGoal 2 hole size\tGoal 3 item\tGoal 3 amount\tGoal 3 hole size\tGoal 4 item\tGoal 4 amount\tGoal 4 hole size\tMap patterns (per goal)\tLarge bombs\tMedium bombs\tSmall bombs\tLarge bombs kills from hole size\tMedium bombs kills from hole size\tSmall bombs kills from hole size\tBomb placement (%)\tSupport items (item x amount, size)\tGoal shapes allowed\tHazards\tNear-miss design\tNotes
101\tP11\tFruits\tAct 2\tNormal\tMedium\t95\t120\t7\t6\tCherry_Red\t40\t1\tLemon\t24\t3\tMango_Red\t12\t4\tPineapple\t4\t6\tRing; Rows; Triangle / V; Spread singly\t1\t1\t2\t6\t4\t2\tS 33 / M 50 / L 70\tApricot x220 (1); Apple_Whole_3 x120 (2); Mandarin_Peeled x70 (3); Banana_3 x40 (4); Cantaloupe_Half x20 (5)\tRound, Compact\t\tGoal 3 sát bomb M\tBrief mẫu để thử tool`;
