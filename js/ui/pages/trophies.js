import { esc, fmtDate } from '../../util.js';
import { icon } from '../../art/icons.js';
import { trophySVG, METALS } from '../../art/trophies.js';
import { S, W, actions } from '../../store.js';
import { on, onChangeAct, refresh, modal, toast } from '../core.js';
import { trophyTile, rarityPill, progress, progressText } from '../components.js';
import { ACHIEVEMENTS, ACH_CATS, achById } from '../../data/achievements.js';
import { showRun } from '../runform.js';

export const title = 'Trophy cabinet';
const st = { cat: '', rarity: '', sort: 'new', locked: true };
const RAR = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

export function cabinetBody(w, { readonly = false, state = st } = {}) {
  const favs = readonly ? [] : S().profile.favTrophies || [];
  const filt = a => (!state.cat || a.cat === state.cat) && (!state.rarity || a.rarity === state.rarity);
  const got = w.unlocked.map(u => ({ a: achById(u.id), st: w.ach[u.id] })).filter(x => filt(x.a));
  const sorter = state.sort === 'old' ? (x, y) => x.st.date.localeCompare(y.st.date) : state.sort === 'rar' ? (x, y) => RAR.indexOf(y.a.rarity) - RAR.indexOf(x.a.rarity) : (x, y) => y.st.date.localeCompare(x.st.date);
  const years = [...new Set(got.map(x => x.st.date.slice(0, 4)))].sort().reverse();
  const total = ACHIEVEMENTS.length, n = w.unlocked.length;
  const act = readonly ? 'ftrophy' : 'trophy';
  const head = `<div class="plaques" style="margin-bottom:16px">
    <div class="plaque"><div class="k">${icon('cup', 15)} Cabinet completion</div><div class="v">${Math.round(n / total * 100)}<small>%</small></div><div class="s">${n} of ${total} trophies</div>${progress(n / total, { cls: 'thin' })}</div>
    ${RAR.map(r => `<div class="plaque"><div class="k">${METALS[r].name} · ${r[0].toUpperCase() + r.slice(1)}</div><div class="v">${w.unlocked.filter(u => achById(u.id).rarity === r).length}<small>/ ${ACHIEVEMENTS.filter(a => a.rarity === r).length}</small></div></div>`).join('')}</div>`;
  const filters = `<div class="filters"><label class="field"><span>Category</span><select data-change="tfilt" data-k="cat"><option value="">All categories</option>${ACH_CATS.map(c => `<option value="${c.id}" ${state.cat === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}</select></label>
    <label class="field"><span>Rarity</span><select data-change="tfilt" data-k="rarity"><option value="">All rarities</option>${RAR.map(r => `<option value="${r}" ${state.rarity === r ? 'selected' : ''}>${METALS[r].name} (${r})</option>`).join('')}</select></label>
    <label class="field"><span>Sort</span><select data-change="tfilt" data-k="sort"><option value="new" ${state.sort === 'new' ? 'selected' : ''}>Newest first</option><option value="old" ${state.sort === 'old' ? 'selected' : ''}>Oldest first</option><option value="rar" ${state.sort === 'rar' ? 'selected' : ''}>Rarest first</option></select></label>
    <label class="chk"><input type="checkbox" data-change="tfilt" data-k="locked" ${state.locked ? 'checked' : ''}> Show trophies still to earn</label></div>`;
  const shelves = years.map(y => {
    const items = got.filter(x => x.st.date.startsWith(y)).sort(sorter);
    const xp = items.reduce((a, x) => a + x.a.xp, 0);
    return `<section class="cabinet"><div class="cab-head"><h2>${y} Collection</h2><span class="yr-stats">${items.length} troph${items.length === 1 ? 'y' : 'ies'} · ${xp.toLocaleString('en-GB')} XP · ${RAR.map(r => { const c = items.filter(x => x.a.rarity === r).length; return c ? `${c} ${METALS[r].name.toLowerCase()}` : ''; }).filter(Boolean).join(', ')}</span></div>
      <div class="shelf">${items.map(x => trophyTile(x.a, x.st, { act, fav: favs.includes(x.a.id) })).join('')}</div></section>`;
  }).join('');
  const locked = ACHIEVEMENTS.filter(a => !w.ach[a.id].unlocked && filt(a));
  return head + filters + (shelves || `<div class="empty" style="margin-bottom:16px">${w.unlocked.length ? 'No trophies match these filters.' : 'No trophies earned yet. Every trophy here is earned by the runs you log.'}</div>`) +
    (state.locked && locked.length ? `<section class="cabinet" style="filter:saturate(.6)"><div class="cab-head"><h2 style="color:#b9a888">Still to earn</h2><span class="yr-stats">${locked.length} remaining</span></div><div class="shelf">${locked.sort((a, b) => w.ach[b.id].progress.pct - w.ach[a.id].progress.pct).map(a => trophyTile(a, w.ach[a.id], { act })).join('')}</div></section>` : '');
}

export function render() {
  return `<div class="page-head"><div><h1>Trophy cabinet</h1><p>Every trophy you have ever earned, shelved by the year you earned it. Nothing is ever taken down: the cabinet grows with your running life.</p></div>
  <div class="acts"><a class="btn" href="#achievements">${icon('star', 18)} Achievement list</a></div></div>${cabinetBody(W())}`;
}

export function showTrophy(id, w = W(), readonly = false) {
  const a = achById(id), s = w.ach[id];
  const hidden = !s.unlocked && a.hidden;
  const fav = (S().profile.favTrophies || []).includes(id);
  const cat = ACH_CATS.find(c => c.id === a.cat);
  const run = s.runId && w.runs.find(r => r.id === s.runId);
  const m = modal({ title: hidden ? 'Hidden achievement' : a.name, icon: 'cup', size: 'mid', body: `<div style="display:grid;grid-template-columns:minmax(0,200px) minmax(0,1fr);gap:22px;align-items:center" class="tro-detail">
    <div style="padding:14px;border-radius:16px;background:radial-gradient(circle at 50% 40%,rgba(255,214,140,.14),transparent 70%),#140e0b;border:1px solid #4a3320">${trophySVG(a, { locked: !s.unlocked })}</div>
    <div><div class="row wrap" style="gap:8px">${rarityPill(a.rarity === 'legendary' ? 'legendary' : a.rarity)}<span class="pill">${METALS[a.rarity].name} ${cat.shape === 'cup' ? 'cup' : cat.shape}</span><span class="pill">${esc(cat.name)}</span></div>
    <p style="margin-top:12px;font-size:16px">${hidden ? 'This trophy is hidden. It reveals itself when you earn it.' : esc(a.desc)}</p>
    ${s.unlocked ? `<p class="ink2" style="margin-top:10px">${icon('check', 14, 'inline')} Unlocked ${fmtDate(s.date, 'long')}${run ? ` on a ${run.distance.toFixed(1)} km run` : ''}.</p>`
      : hidden ? '' : `<div style="margin-top:12px">${progress(s.progress.pct)}<p class="note" style="margin-top:6px">${progressText(a, s.progress)} · ${Math.round(s.progress.pct * 100)}%</p></div>`}
    <p style="margin-top:12px"><b style="color:var(--gold2)">+${a.xp} XP</b> <span class="note">reward</span></p></div></div>`,
    foot: readonly || !s.unlocked ? '' : `<button class="btn ${fav ? 'gold' : ''}" data-fav>${icon('star', 16)} ${fav ? 'Featured on profile' : 'Feature on profile'}</button>${run ? `<button class="btn" data-run>${icon('run', 16)} View run</button>` : ''}` });
  m.el.querySelector('[data-fav]')?.addEventListener('click', () => { actions.toggleFav('trophy', id); m.close(); toast(fav ? 'Removed from profile.' : 'Featured on your profile (up to 6).', 'star'); });
  m.el.querySelector('[data-run]')?.addEventListener('click', () => { m.close(); showRun(run.id); });
}

onChangeAct('tfilt', el => { st[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value; refresh(); });
