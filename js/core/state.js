// core/state.js — Trạng thái dùng chung S và các hàm tra bảng: FP (footprint theo size), R (bán kính hố theo stage), cost, maxStageTbl.
import { COST0, FP0 } from './constants.js';
import { clamp } from './math.js';
import { store } from './store.js';

export const S = {
  cat: [], byId: new Map(), themes: [], fpT: {}, fpKey: '', brief: null, rows: [], hdr: [],
  cfg: Object.assign({ spawn: 'center', tpl: 'auto', sym: 'off', open: 'auto', seed: 101, K: 8 }, store.get('cfg', {})),
  stage: COST0.map((c, s) => ({ s, price: c * 2, R: +(FP0[Math.min(11, s + 1)] / 1.7).toFixed(2) })),
  ground: { cell: 16, bound: 20, infl: 16, sea: 3 }, L: null, sel: new Set(), lay: { Z: 0, D: 1, A: 0, U: 1, T: 0, K: 1, G: 0 },
  view: { x: 0, z: 0, sc: 6 }, undo: [], redo: [], ev: null
};
export const FP = t => { t = clamp(Math.round(t) || 1, 1, 11); return S.fpT[t] || FP0[t] };
export const R = s => { const st = S.stage[clamp(s, 0, S.stage.length - 1)]; return st ? st.R : 1 };
export const cost = k => S.stage[k] ? S.stage[k].price / 2 : Infinity;
export const maxStageTbl = () => S.stage.length - 1;
