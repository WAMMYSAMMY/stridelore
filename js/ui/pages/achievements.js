import { esc } from '../../util.js';
import { icon } from '../../art/icons.js';
import { W } from '../../store.js';
import { on, refresh } from '../core.js';
import { achCard, progress } from '../components.js';
import { ACHIEVEMENTS, ACH_CATS } from '../../data/achievements.js';

export const title = 'Achievements';
const st = { cat: '', show: 'all' };

export function render() {
  const w = W();
  const list = ACHIEVEMENTS.filter(a => (!st.cat || a.cat === st.cat) && (st.show === 'all' || (st.show === 'done') === !!w.ach[a.id].unlocked))
    .sort((a, b) => (w.ach[b.id].unlocked ? 1 : 0) - (w.ach[a.id].unlocked ? 1 : 0) || (w.ach[a.id].unlocked ? (w.ach[b.id].date || '').localeCompare(w.ach[a.id].date || '') : w.ach[b.id].progress.pct - w.ach[a.id].progress.pct));
  const total = ACHIEVEMENTS.length, n = w.unlocked.length, xp = w.unlocked.reduce((s, u) => s + ACHIEVEMENTS.find(a => a.id === u.id).xp, 0);
  return `<div class="page-head"><div><h1>Achievements</h1><p>${total} achievements across distance, consistency, workouts, improvement, programs, collection and secrets. Rest days and steady weeks count as much as speed.</p></div>
  <div class="acts"><a class="btn" href="#trophies">${icon('cup', 18)} Trophy cabinet</a></div></div>
  <div class="grid g3" style="margin-bottom:16px">${ACH_CATS.map(c => { const all = ACHIEVEMENTS.filter(a => a.cat === c.id), d = all.filter(a => w.ach[a.id].unlocked).length; return `<button class="plaque" data-act="acat" data-c="${st.cat === c.id ? '' : c.id}" style="${st.cat === c.id ? 'border-color:var(--gold)' : ''}"><div class="k">${esc(c.name)}</div><div class="v">${d}<small>/ ${all.length}</small></div>${progress(d / all.length, { cls: 'thin' })}</button>`; }).join('')}
  <div class="plaque"><div class="k">Achievement XP earned</div><div class="v">${xp.toLocaleString('en-GB')}</div><div class="s">${n} of ${total} unlocked</div></div></div>
  <div class="row wrap" style="margin-bottom:14px"><div class="tabs">${[['all', 'All'], ['done', 'Unlocked'], ['todo', 'In progress']].map(([k, l]) => `<button class="${st.show === k ? 'on' : ''}" data-act="ashow" data-k="${k}">${l}</button>`).join('')}</div>${st.cat ? `<button class="btn ghost sm" data-act="acat" data-c="">${icon('x', 14)} ${esc(ACH_CATS.find(c => c.id === st.cat).name)}</button>` : ''}</div>
  <div class="tgrid">${list.map(a => achCard(a, w.ach[a.id])).join('')}</div>`;
}
on('acat', el => { st.cat = el.dataset.c; refresh(); });
on('ashow', el => { st.show = el.dataset.k; refresh(); });
