// ui/tooltip.js — Tooltip cho mọi phần tử có data-tip; giải thích mã check và phần điểm.
import { clamp } from '../core/math.js';

export const CK_TIP={GOAL_COUNT:'Số slot goal trên map khác số lượng trong brief.',ID_MISSING:'ID trong brief không có trong Object Catalog.',SIZE_DIFF:'Size ghi trong sheet khác size của object trong catalog. Tool dùng size catalog.',SUP_COUNT:'Số slot support trên map khác brief.',GROWTH_FAIL:'Ăn hết map vẫn không đủ size cho goal cuối, hoặc còn goal không ăn được.',GROWTH_TIGHT:'Đủ size nhưng dư ít hơn target của tag.',GOAL_SPREAD:'Goal có mặt ở quá ít vùng, hoặc thiếu ở một nửa map.',GOAL_CLUMPED:'Một vùng giữ quá nhiều goal đó (> 40%), hoặc hai cụm cùng goal dính nhau không có unit khác xen.',OUTWARD_LINE:'Có cụm nhô ra ngoài outline, hoặc unit dạng dải dài (dài/rộng > 4) không phải belt ôm mép.',EMPTY_AREA:'Có chỗ trống lớn hơn 3 u trong outline hoặc sát mép. Reroll unit khâu hoặc thêm hàng rào.',MIX_ROLE:'Dưới 60% unit lớn trộn ≥ 2 vai trò.',LANDMARK:'Thiếu landmark, hoặc landmark không lặp lại.',OPENING_RING:'Vòng mở màn thiếu, hở quá nhiều, dùng size quá lớn, hoặc không đủ điểm lên stage 1.',OPENING_SAFE:'Có bomb / hazard / tower quá gần vòng mở màn (+4 m).',BOMB_ZONE:'Bomb nằm ngoài dải tiến độ L/M/S của sheet, hoặc level < 8 mà có bomb.',BOMB_COUNT:'Số bomb trên map khác brief.',ISLAND:'Unity sẽ dựng đất thành nhiều đảo và tự nối cầu.',GAP:'Unit chồng lên nhau (đỏ) hoặc sát nhau < 0.75 m.',VARIETY:'Chưa đủ loại pattern / combo, hoặc một combo chiếm > 30%.',BALANCE:'Khối lượng object lệch về một phía.',BIG_ONLY:'Unit toàn object size ≥ 4 mà không có lớp đồ nhỏ.'};
export const tipEl=document.createElement('div');
export let tipT=0,tipFor=null;
export function showTip(el){const t=el.dataset.tip;if(!t)return;tipEl.textContent=t;tipEl.hidden=false;const r=el.getBoundingClientRect();const w=tipEl.offsetWidth,h=tipEl.offsetHeight;
  let x=clamp(r.left+r.width/2-w/2,8,innerWidth-w-8),y=r.bottom+8;if(y+h>innerHeight-8)y=r.top-h-8;tipEl.style.left=x+'px';tipEl.style.top=y+'px'}
export function hideTip(){clearTimeout(tipT);tipEl.hidden=true;tipFor=null}
export const PART_TIP={Flow:'Đồ nhỏ quanh spawn, size support tăng dần theo khoảng cách, không có đồ to sát spawn.',Hierarchy:'Có 3–5 landmark, chiếm khoảng 20–45% số slot.',Balance:'Trọng tâm khối lượng gần tâm outline (lệch ≤ 5% là tối đa).',Spacing:'Khe giữa các unit nằm trong 0.6–2.8 m.',Variety:'Đủ loại pattern, ≥ 4 combo, ≥ 2 combo nhiều lớp, ≥ 5 toán tử, không combo nào > 30%.',Rhythm:'Landmark lặp lại; có combo M xuất hiện ≥ 2 lần.',Coverage:'Outline phủ kín: không chỗ trống > 3 u, mép không trống, mật độ gần mục tiêu của tag.',Readability:'Unit đủ lớn và ≥ 60% unit lớn trộn ≥ 2 vai trò.',Growth:'Mô phỏng engine (ăn unit gần nhất ăn được): mọi goal ăn được, size ratio đạt target.',Dispersion:'Mỗi goal có mặt ở đủ vùng, vùng nhiều nhất ≤ 35%, có ở cả hai nửa map, cụm không dính nhau.'};

/** Gắn sự kiện DOM — main.js gọi sau khi mọi module đã nạp. */
export function init(){
  tipEl.id='tip';
  tipEl.hidden=true;
  tipEl.setAttribute('role','tooltip');
  document.body.append(tipEl);
  document.addEventListener('mouseover',e=>{const el=e.target.closest&&e.target.closest('[data-tip]');if(el===tipFor)return;hideTip();if(!el)return;tipFor=el;tipT=setTimeout(()=>showTip(el),280)});
  document.addEventListener('focusin',e=>{const el=e.target.closest&&e.target.closest('[data-tip]');hideTip();if(el&&e.target.matches(':focus-visible')){tipFor=el;showTip(el)}});
  document.addEventListener('focusout',hideTip);
  document.addEventListener('pointerdown',hideTip,true);
  addEventListener('scroll',hideTip,true);
}
