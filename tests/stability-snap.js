// tests/stability-snap.js — Dán vào DevTools: chụp object thật của từng cụm (id@vai trò). Chụp trước / sau một thao tác rồi so: cụm không đụng tới phải giống hệt.
async () => { const S = window.__hlt.S; const P = await import('/js/gen/patterns.js'); const E = await import('/js/ui/edit-object.js'); const m = {};
  S.L.clumps.forEach(c => { if (c.kind === 'bomb' || c.kind === 'haz') return; const a = P.slotsOf(c).map(s => (s.oid || E.roleItem(s.r, s.t) || '?') + '@' + (s.r || '')).sort(); m[c.id] = a.join(','); }); return m; }
