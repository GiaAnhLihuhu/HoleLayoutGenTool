// ui/modal.js — Hộp thoại modal.
import { $ } from '../core/dom.js';

export function showModal(html, copy) { $('#mBody').innerHTML = html; $('#modal').hidden = false; const n = $('#mNo'); if (n) n.onclick = () => $('#modal').hidden = true; const cp = $('#mCopy'); if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(copy); cp.textContent = 'Đã copy' } catch (e) { $('#mBody textarea').select(); cp.textContent = 'Bôi đen sẵn, Ctrl+C' } } }

/** Gắn sự kiện DOM — main.js gọi sau khi mọi module đã nạp. */
export function init() {
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') $('#modal').hidden = true });
}
