// core/store.js — Lưu/đọc localStorage với tiền tố hlt_.

export const store={get(k,d){try{const v=localStorage.getItem('hlt_'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem('hlt_'+k,JSON.stringify(v))}catch(e){}}};
