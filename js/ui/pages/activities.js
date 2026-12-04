import { esc, fmtKm, fmtDur, fmtPace, fmtDate, today, sum } from '../../util.js';
import { icon } from '../../art/icons.js';
import { creatureSVG } from '../../art/creatures.js';
import { S, W, actions } from '../../store.js';
import { on, onChangeAct, refresh, modal, toast, confirmBox } from '../core.js';
import { typeChip, rarityColor, plaque, statusPill, runStatus, proofThumb, emptyState } from '../components.js';
import { CATEGORIES, allTypes, typeById, ICON_CHOICES } from '../../data/workouts.js';
import { FAMILY_NAMES } from '../../data/realms.js';
import { totals } from '../../stats.js';

export const title = 'Runs';
export const setStatusFilter = k => { st.status = k; st.tab = 'log'; refresh(); };
const st = { tab: 'log', status: 'all', from: '', to: '', type: '', dmin: '', dmax: '', q: '', limit: 40, sort: 'date' };

function filtered() {
  const q = st.q.trim().toLowerCase();
  let rs = S().runs.filter(r => r.date <= today() && (st.status === 'all' || runStatus(r) === st.status) && (!st.from || r.date >= st.from) && (!st.to || r.date <= st.to)
    && (!st.type || (st.type.startsWith('cat:') ? typeById(r.typeId).cat === st.type.slice(4) : r.typeId === st.type))
    && (!st.dmin || r.distance >= +st.dmin) && (!st.dmax || r.distance <= +st.dmax)
    && (!q || `${r.route} ${r.notes} ${typeById(r.typeId).name}`.toLowerCase().includes(q)));
  const k = { date: (a, b) => b.date.localeCompare(a.date) || (b.time || '').localeCompare(a.time || ''), dist: (a, b) => b.distance - a.distance, pace: (a, b) => a.duration / a.distance - b.duration / b.distance };
  return rs.sort(k[st.sort]);
}

function logTab() {
  const rs = filtered(), ver = rs.filter(r => runStatus(r) === 'verified'), t = totals(ver), w = W();
  const cnt = k => S().runs.filter(r => k === 'all' || runStatus(r) === k).length;
  if (!S().runs.length) return emptyState('run', 'No runs yet', 'Log a run and it appears here straight away with its creature and XP.', '<button class="btn gold" data-act="log">Log your first run</button>');
  const typeOpts = CATEGORIES.map(c => { const ts = allTypes().filter(x => x.cat === c.id); return ts.length ? `<optgroup label="${esc(c.name)}"><option value="cat:${c.id}" ${st.type === 'cat:' + c.id ? 'selected' : ''}>All ${esc(c.short.toLowerCase())} workouts</option>${ts.map(x => `<option value="${x.id}" ${st.type === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>` : ''; }).join('');
  const active = st.from || st.to || st.type || st.dmin || st.dmax || st.q;
  return `<div class="card" style="margin-bottom:16px"><div class="filters" style="margin:0">
    <label class="field" style="flex:1 1 200px"><span>Search</span><input type="search" id="f-q" value="${esc(st.q)}" placeholder="Route, notes, type" data-change="f" data-live data-k="q"></label>
    <label class="field" style="flex:1 1 200px"><span>Workout type</span><select data-change="f" data-k="type"><option value="">All types</option>${typeOpts}</select></label>
    <label class="field"><span>From</span><input type="date" value="${st.from}" data-change="f" data-k="from" max="${today()}"></label>
    <label class="field"><span>To</span><input type="date" value="${st.to}" data-change="f" data-k="to" max="${today()}"></label>
    <label class="field" style="width:96px"><span>Min km</span><input type="number" min="0" value="${st.dmin}" data-change="f" data-k="dmin"></label>
    <label class="field" style="width:96px"><span>Max km</span><input type="number" min="0" value="${st.dmax}" data-change="f" data-k="dmax"></label>
    <label class="field"><span>Sort</span><select data-change="f" data-k="sort"><option value="date" ${st.sort === 'date' ? 'selected' : ''}>Newest</option><option value="dist" ${st.sort === 'dist' ? 'selected' : ''}>Longest</option><option value="pace" ${st.sort === 'pace' ? 'selected' : ''}>Fastest pace</option></select></label>
    ${active ? `<button class="btn ghost" data-act="fclear">${icon('x', 16)} Clear</button>` : ''}
  </div></div>
  <div class="plaques" style="margin-bottom:16px">${plaque('Runs shown', rs.length)}${plaque('Distance', fmtKm(t.km), 'km')}${plaque('Time', fmtDur(t.time, true))}${plaque('Average pace', fmtPace(t.avgPace), '/km')}</div>
  <div class="card" style="padding:6px 8px"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Workout</th><th class="n">Distance</th><th class="n hs">Time</th><th class="n">Pace</th><th class="hs">Creature</th><th class="n hs">XP</th></tr></thead><tbody>
  ${rs.slice(0, st.limit).map(r => { const v = runStatus(r) === 'verified', rec = v ? w.recs.get(r.id) : null, c = rec?.collectible; return `<tr class="click ${v ? '' : 'unver'}" data-act="run" data-id="${r.id}" tabindex="0" role="button"><td class="nw">${fmtDate(r.date)}</td><td>${typeChip(r.typeId)}${rec?.prs?.some(p => p.old !== undefined) ? ` <span class="pill" style="color:#f6d995;border-color:#8a6a2a">PR</span>` : ''}</td>
    <td class="n">${fmtKm(r.distance, 2)} km</td><td class="n hs">${fmtDur(r.duration)}</td><td class="n">${fmtPace(r.duration / r.distance)}</td>
    <td class="hs"><span class="row" style="gap:8px"><span class="mini-cr" style="width:36px;height:36px">${c ? creatureSVG(c) : ''}</span><span style="color:${c ? rarityColor(c.rarity) : ''};font-weight:700;font-size:13px">${c ? esc(c.name) : v ? '' : `<span class="note">${runStatus(r) === 'pending' ? 'Sealed until verified' : 'None'}</span>`}</span></span></td><td class="n hs">${v ? '+' + (rec?.xpTotal || 0) : '<span class="note">–</span>'}</td></tr>`; }).join('')}
  </tbody></table></div>
  ${!rs.length ? '<div class="empty" style="margin:12px">No runs match these filters.</div>' : ''}
  ${rs.length > st.limit ? `<div style="text-align:center;padding:12px"><button class="btn" data-act="more">Show ${Math.min(40, rs.length - st.limit)} more of ${rs.length - st.limit}</button></div>` : ''}</div>`;
}

function libTab() {
  const counts = {}; W().runs.forEach(r => (counts[r.typeId] = (counts[r.typeId] || 0) + 1));
  const intens = { low: 'Low intensity', moderate: 'Moderate', high: 'High intensity', none: '' };
  const card = t => `<div class="card" style="padding:14px"><div class="row" style="justify-content:space-between;align-items:flex-start">${typeChip(t.id)}${t.custom ? `<button class="btn ghost sm icon" data-act="deltype" data-id="${t.id}" aria-label="Delete custom type">${icon('trash', 16)}</button>` : `<span class="note nw">${counts[t.id] || 0} logged</span>`}</div>
    <p style="margin-top:10px">${esc(t.desc)}</p><p class="note" style="margin-top:6px"><b class="ink2">Purpose:</b> ${esc(t.purpose)}</p>
    <div class="row wrap" style="gap:6px;margin-top:10px">${t.intensity ? `<span class="pill">${intens[t.intensity] || t.intensity}</span>` : ''}${(t.fields || []).map(f => `<span class="pill">${esc(f.label)}</span>`).join('')}${t.custom ? `<span class="pill">Creature family: ${esc(FAMILY_NAMES[t.family || 'D'])}</span>` : ''}</div></div>`;
  return `<p class="ink2" style="margin-bottom:16px;max-width:70ch">Every workout type has its own purpose and tracking fields. The category also decides which creature species a run summons: easy runs, long runs, quality sessions and form/terrain work each have their own species in every realm.</p>
  ${CATEGORIES.map(c => { const ts = allTypes().filter(t => t.cat === c.id); return `<section style="margin-bottom:22px"><div class="row" style="margin-bottom:10px"><h2 style="color:${c.color}">${esc(c.name)}</h2><span class="note">${ts.length} types · ${esc(FAMILY_NAMES[c.family])} species</span><span class="sp"></span>${c.id === 'custom' ? `<button class="btn sm gold" data-act="newtype">${icon('plus', 16)} Create custom type</button>` : ''}</div>
  ${ts.length ? `<div class="grid g3">${ts.map(card).join('')}</div>` : '<p class="mute">No custom types yet. Create one for workouts the library does not cover.</p>'}</section>`; }).join('')}`;
}

export function render() {
  return `<div class="page-head"><div><h1>Runs</h1><p>Every run you have logged, with the creature and XP it earned.</p></div>
  <div class="acts"><button class="btn gold" data-act="log">${icon('plus', 18)} Log a run</button></div></div>
  <div class="tabs" style="margin-bottom:16px;width:max-content;max-width:100%"><button class="${st.tab === 'log' ? 'on' : ''}" data-act="atab" data-t="log">Run log</button><button class="${st.tab === 'lib' ? 'on' : ''}" data-act="atab" data-t="lib">Workout library</button></div>
  ${st.tab === 'log' ? logTab() : libTab()}`;
}

let deb;
onChangeAct('f', el => {
  st[el.dataset.k] = el.value; st.limit = 40;
  clearTimeout(deb);
  if (el.dataset.k === 'q') deb = setTimeout(() => { refresh(); const i = document.getElementById('f-q'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250);
  else refresh();
});
on('fclear', () => { Object.assign(st, { from: '', to: '', type: '', dmin: '', dmax: '', q: '' }); refresh(); });
on('more', () => { st.limit += 40; refresh(); });
on('atab', el => { st.tab = el.dataset.t; refresh(); });
on('astat', el => { st.status = el.dataset.s; st.limit = 40; refresh(); });
on('deltype', async el => {
  const used = S().runs.some(r => r.typeId === el.dataset.id);
  if (await confirmBox(used ? 'Runs already use this type; they will keep it but show as a generic run. Delete anyway?' : 'Delete this custom workout type?', 'Delete')) { actions.deleteCustomType(el.dataset.id); toast('Custom type deleted.', 'trash'); }
});
on('newtype', () => {
  const m = modal({ title: 'Create a custom workout type', icon: 'wand', body: `<form id="ct" class="fgrid">
    <label class="field s3"><span>Name</span><input type="text" name="name" required maxlength="40" placeholder="e.g. Stadium stairs" autofocus><span class="msg"></span></label>
    <label class="field s3"><span>Description</span><input type="text" name="desc" maxlength="120" placeholder="What the session involves"></label>
    <label class="field s3"><span>Training purpose</span><input type="text" name="purpose" maxlength="120" placeholder="Why you do it"></label>
    <label class="field s2"><span>Creature family</span><select name="family">${Object.entries(FAMILY_NAMES).map(([k, v]) => `<option value="${k}" ${k === 'D' ? 'selected' : ''}>${v}</option>`).join('')}</select><small>Decides which species this workout summons.</small></label>
    <label class="field"><span>Intensity</span><select name="intensity"><option value="low">Low</option><option value="moderate" selected>Moderate</option><option value="high">High</option></select></label>
    <div class="field s3"><span>Icon</span><div class="row wrap">${ICON_CHOICES.map((ic, i) => `<label class="chk" style="padding:6px;border:1px solid var(--line2);border-radius:10px"><input type="radio" name="icon" value="${ic}" ${i === 0 ? 'checked' : ''}>${icon(ic, 20)}</label>`).join('')}</div></div></form>`,
    foot: `<button class="btn ghost" data-close>Cancel</button><button class="btn gold" data-save>Create type</button>` });
  m.el.querySelector('[data-save]').addEventListener('click', () => {
    const fd = new FormData(m.el.querySelector('#ct'));
    const name = String(fd.get('name')).trim();
    const fl = m.el.querySelector('[name=name]').closest('.field');
    if (!name) { fl.classList.add('err'); fl.querySelector('.msg').textContent = 'Give the type a name.'; return; }
    if (allTypes().some(t => t.name.toLowerCase() === name.toLowerCase())) { fl.classList.add('err'); fl.querySelector('.msg').textContent = 'A type with that name exists.'; return; }
    actions.addCustomType({ name, desc: String(fd.get('desc')).trim() || 'Custom workout.', purpose: String(fd.get('purpose')).trim() || 'Your own training goal.', family: fd.get('family'), intensity: fd.get('intensity'), icon: fd.get('icon'), fields: [] });
    m.close(); toast(`Custom type “${esc(name)}” created. It is now in the run form.`);
  });
});
export { sum };
