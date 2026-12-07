// core/math.js — Hằng và hàm toán nhỏ: PI, TAU, rad, clamp, hyp.

export const PI=Math.PI, TAU=2*PI, rad=d=>d*PI/180, clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), hyp=Math.hypot;
