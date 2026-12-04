// UI plumbing: delegated actions, modals, toasts, tooltips, re-render hook.
import { $, esc } from '../util.js';
import { icon } from '../art/icons.js';

export const acts = {};
export const changes = {};
export const on = (name, fn) => (acts[name] = fn);
export const onChangeAct = (name, fn) => (changes[name] = fn);
let rerender = () => {};
export const setRerender = f => (rerender = f);
export const refresh = () => rerender();
export const go = h => { if (location.hash === '#' + h) refresh(); else location.hash = h; };

export function bindGlobal() {
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const fn = acts[el.dataset.act];
    if (fn) { e.preventDefault(); fn(el, e); }
  });
  const ch = e => {
    const el = e.target.closest('[data-change]');
    if (el && changes[el.dataset.change]) changes[el.dataset.change](el, e);
  };
  document.addEventListener('change', ch);
  document.addEventListener('input', e => { if (e.target.closest('[data-live]')) ch(e); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { const m = stack[stack.length - 1]; if (m) m.close(); }
    const el = e.target.closest('[data-act][role=button]');
    if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); el.click(); }
  });
  // tooltips
  const tip = $('#tip');
  document.addEventListener('mouseover', e => {
    const el = e.target.closest('[data-tip]');
    if (!el) { tip.classList.remove('on'); return; }
    tip.innerHTML = el.dataset.tip; tip.classList.add('on');
  });
  document.addEventListener('mousemove', e => {
    if (!tip.classList.contains('on')) return;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.min(innerWidth - w - 8, e.clientX + 14) + 'px';
    tip.style.top = (e.clientY - h - 12 < 0 ? e.clientY + 16 : e.clientY - h - 12) + 'px';
  });
}

const stack = [];
export function modal({ title, body, foot = '', size = '', onMount, onClose, icon: ic }) {
  const bg = document.createElement('div');
  bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal ${size}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="modal-h">${ic ? icon(ic, 22) : ''}<h2>${esc(title)}</h2><button class="btn ghost icon" data-close aria-label="Close">${icon('x')}</button></div>
    <div class="modal-b">${body}</div>${foot ? `<div class="modal-f">${foot}</div>` : ''}</div>`;
  document.body.appendChild(bg);
  const prev = document.activeElement;
  const m = {
    el: bg.querySelector('.modal'),
    close() { bg.remove(); const i = stack.indexOf(m); if (i >= 0) stack.splice(i, 1); onClose?.(); prev?.focus?.(); },
    set(html) { m.el.querySelector('.modal-b').innerHTML = html; },
  };
  bg.addEventListener('mousedown', e => { if (e.target === bg) m.close(); });
  bg.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => m.close()));
  stack.push(m);
  onMount?.(m);
  setTimeout(() => (m.el.querySelector('[autofocus]') || m.el.querySelector('input,select,button:not([data-close])'))?.focus(), 30);
  return m;
}
export const closeAllModals = () => [...stack].forEach(m => m.close());

export function confirmBox(text, okLabel = 'Confirm', danger = true) {
  return new Promise(res => {
    const m = modal({ title: 'Are you sure?', body: `<p>${text}</p>`, foot: `<button class="btn ghost" data-close>Cancel</button><button class="btn ${danger ? 'danger' : 'gold'}" data-ok>${okLabel}</button>`, onClose: () => res(false) });
    m.el.querySelector('[data-ok]').addEventListener('click', () => { res(true); m.close(); });
  });
}

export function toast(html, ic = 'check') {
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `${icon(ic, 18)}<div>${html}</div>`;
  $('#toasts').appendChild(t);
  setTimeout(() => { t.style.transition = 'opacity .4s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 400); }, 3200);
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast('Copied to clipboard'); }
  catch { toast('Copy was blocked. Select the text and copy it manually.', 'x'); }
}
