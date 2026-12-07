// sim/ground.js — Mô phỏng GroundGenerator của Unity (lưới điểm, đảo, cầu nối, dual-grid).
import { S } from '../core/state.js';

export function groundSim(pts, spawn) {
  /* Mô phỏng đúng GroundGenerator.cs (dual-grid): đất xét theo ĐIỂM lưới, mỗi điểm đất phủ ô cs lấy điểm làm tâm */
  const g = S.ground; const P = pts.concat([spawn]); if (!P.length) return { islands: 0 };
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of P) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z) }
  x0 -= g.bound; z0 -= g.bound; x1 += g.bound; z1 += g.bound; const cs = g.cell; const nx = Math.ceil((x1 - x0) / cs), nz = Math.ceil((z1 - z0) / cs);
  const H = new Map(); const bs = Math.max(1, g.infl); for (const [x, z] of P) { const k = Math.floor(x / bs) + ',' + Math.floor(z / bs); let a = H.get(k); if (!a) H.set(k, a = []); a.push([x, z]) }
  const land = new Uint8Array(nx * nz); const id = (i, j) => j * nx + i;
  for (let i = 0; i < nx; i++)for (let j = 0; j < nz; j++) {
    const cx = x0 + i * cs, cz = z0 + j * cs; const ix = Math.floor(cx / bs), iz = Math.floor(cz / bs); let ok = false;
    for (let a = -1; a <= 1 && !ok; a++)for (let b = -1; b <= 1 && !ok; b++) { const arr = H.get((ix + a) + ',' + (iz + b)); if (arr) for (const [x, z] of arr) if ((x - cx) ** 2 + (z - cz) ** 2 <= g.infl * g.infl) { ok = true; break } } if (ok) land[id(i, j)] = 1
  }
  /* đảo: quét gx ngoài, gy trong; đại diện = ô đầu tiên (như code) */
  const lab = new Int32Array(nx * nz).fill(-1); const reps = []; const D4 = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  for (let i = 0; i < nx; i++)for (let j = 0; j < nz; j++) {
    const k = id(i, j); if (!land[k] || lab[k] >= 0) continue; const isl = reps.length; reps.push([i, j]); const Q = [[i, j]]; lab[k] = isl;
    for (let h = 0; h < Q.length; h++) { const [ci, cj] = Q[h]; for (const [da, db] of D4) { const ni = ci + da, nj = cj + db; if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue; const nk = id(ni, nj); if (land[nk] && lab[nk] < 0) { lab[nk] = isl; Q.push([ni, nj]) } } }
  }
  /* cầu: BFS từ đại diện đảo i tới đại diện đảo i+1, đi qua mọi ô (như FindBridgePath) */
  const bridge = new Uint8Array(nx * nz);
  for (let a = 0; a + 1 < reps.length; a++) {
    const [si, sj] = reps[a], [ei, ej] = reps[a + 1]; const par = new Int32Array(nx * nz).fill(-1); const vis = new Uint8Array(nx * nz); const Q = [id(si, sj)]; vis[Q[0]] = 1; let found = false;
    for (let h = 0; h < Q.length && !found; h++) { const q = Q[h]; const ci = q % nx, cj = (q / nx) | 0; if (ci === ei && cj === ej) { found = true; break } for (const [da, db] of D4) { const ni = ci + da, nj = cj + db; if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue; const nk = id(ni, nj); if (vis[nk]) continue; vis[nk] = 1; par[nk] = q; Q.push(nk) } }
    if (found) { let q = id(ei, ej); while (q >= 0) { if (!land[q]) bridge[q] = 1; q = par[q] } }
  }
  return { x0, z0, nx, nz, cs, land, bridge, islands: reps.length };
}
