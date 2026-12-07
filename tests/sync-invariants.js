// tests/sync-invariants.js — Dán vào DevTools (await (<nội dung>)()) để soát đồng bộ brief ↔ map ↔ file Unity. Trả [] là khớp.
async () => {
  const S = window.__hlt.S, B = S.brief, L = S.L; const P = await import('/js/gen/patterns.js'); const U = await import('/js/io/unity-level.js'); const CB = await import('/js/ui/count-badge.js');
  const e = []; if (!L) return ['no L'];
  const ids = B.sup.map(o => o.id); const dup = ids.filter((x, i) => x && ids.indexOf(x) !== i); if (dup.length) e.push('sup trùng id ' + dup);
  const gid = new Set(B.goals.map(g => g.id)); B.sup.forEach(o => { if (!!o.goal !== gid.has(o.id)) e.push('cờ goal lệch ' + o.id); if (o.goal) { const g = B.goals.find(g => g.id === o.id); if (g.n !== o.n) e.push('SL goal lệch ' + o.id + ' ' + g.n + '/' + o.n) } });
  B.goals.forEach(g => { if (g.id && !ids.includes(g.id)) e.push('goal không có trong All objects ' + g.id) });
  const bad = {}; L.clumps.forEach(c => { if (c.kind === 'bomb' || c.kind === 'haz') return; P.slotsOf(c).forEach(s => { const r = s.r || ''; const k = r[0] === 'G' ? +r.slice(1) > B.goals.length : r[0] === 'S' ? +r.slice(1) > B.sup.length : !(r === 'F'); if (k) bad[r] = (bad[r] || 0) + 1 }) });
  if (Object.keys(bad).length) e.push('role trên map không có trong brief ' + JSON.stringify(bad));
  const sl = []; L.clumps.forEach(c => { if (c.kind !== 'bomb' && c.kind !== 'haz' && c.kind !== 'path') P.slotsOf(c).forEach(s => { if (s.r && s.r[0] === 'S' && B.sup[+s.r.slice(1) - 1]?.goal) sl.push(c.id) }) });
  if (sl.length) e.push('slot mang role của dòng goal-mirror ' + sl.length);
  const { level } = U.unityLevel({ rot: 0 }); const pl = {}; level.props.forEach(p => pl[p.propUniqueID] = (pl[p.propUniqueID] || 0) + 1);
  const rc = CB.realCounts().n; Object.keys({ ...rc, ...pl }).forEach(id => { if ((rc[id] || 0) !== (pl[id] || 0)) e.push('cột Map lệch Unity ' + id + ' ' + (rc[id] || 0) + '/' + (pl[id] || 0)) });
  const mc = CB.mapCounts(); B.goals.forEach((g, i) => { const a = mc['G' + (i + 1)] || 0, b = pl[g.id] || 0; if (a !== b) e.push('goal: badge ' + a + ' ≠ Unity ' + b + ' (' + g.id + ')') });
  document.querySelectorAll('#briefForm td.mapn').forEach(td => { const id = td.dataset.mid; if (id && String(rc[id] || 0) !== td.textContent) e.push('UI cột Map cũ ' + id + ' ' + td.textContent + ' thật ' + (rc[id] || 0)) });
  const bc = { L: 0, M: 0, S: 0 }; L.clumps.forEach(c => c.kind === 'bomb' && bc[c.size]++); if (['L', 'M', 'S'].some(k => bc[k] !== (B.bomb[k] | 0))) e.push('bomb lệch ' + JSON.stringify(bc) + ' brief ' + JSON.stringify(B.bomb));
  const rows = document.querySelectorAll('#briefForm tr[data-s]').length; if (rows !== B.sup.length) e.push('UI All objects ' + rows + ' dòng, brief ' + B.sup.length);
  const gr = document.querySelectorAll('#briefForm tr[data-g]').length; if (gr !== B.goals.length) e.push('UI Goal ' + gr + ' dòng, brief ' + B.goals.length);
  return e;
}
