import { esc, fmtKm, fmtDur, fmtPace, fmtDate, today, addDays, weekStart, monthStart, addMonths, parse, DOW, MONTHS, parseDuration, isValidDate, dow } from '../../util.js';
import { icon } from '../../art/icons.js';
import { S, W, actions } from '../../store.js';
import { on, onChangeAct, refresh, modal, toast, confirmBox } from '../core.js';
import { typeChip } from '../components.js';
import { CATEGORIES, allTypes, typeById, catOfType } from '../../data/workouts.js';
import { openRunForm, showRun } from '../runform.js';

export const title = 'Calendar';
const st = { view: 'month', cursor: today(), sel: today() };

export function planStatus(x, w = W()) {
  if (x.typeId === 'rest') return 'rest';
  if (w.runByPlan.has(x.id)) return 'done';
  if (w.pending?.some(r => r.planId === x.id)) return 'pending';
  if (x.status === 'skipped') return 'skipped';
  return x.date < today() ? 'missed' : 'upcoming';
}
const STATUS_TXT = { pending: 'Awaiting verification', done: 'Completed', skipped: 'Skipped', missed: 'Missed', upcoming: 'Scheduled', rest: 'Rest day' };

function dayItems(d) {
  const w = W();
  const plans = S().plan.filter(x => x.date === d).map(x => ({ kind: 'plan', x, status: planStatus(x) }));
  const runs = w.runs.filter(r => r.date === d && !(r.planId && w.runByPlan.get(r.planId) === r)).map(r => ({ kind: 'run', r }))
    .concat(w.pending.filter(r => r.date === d && !(r.planId && S().plan.some(x => x.id === r.planId))).map(r => ({ kind: 'run', r, pending: true })));
  return [...plans, ...runs];
}
function evHTML(it, big = false) {
  if (it.kind === 'run') {
    const r = it.r, c = catOfType(r.typeId), pd = it.pending;
    return big ? `<button class="wcard ${pd ? 'pending' : ''}" style="--c:var(--gold)" data-act="run" data-id="${r.id}"><b>${icon(pd ? 'pending' : 'check', 14)} ${esc(typeById(r.typeId).name)}</b><small>${fmtKm(r.distance)} km · ${fmtPace(r.duration / r.distance)}/km · ${pd ? 'awaiting verification' : 'unplanned'}</small></button>`
      : `<button class="ev run ${pd ? 'pending' : 'done'}" style="--c:${c.color}" data-act="run" data-id="${r.id}" data-tip="${esc(typeById(r.typeId).name)} · ${fmtKm(r.distance)} km (${pd ? 'awaiting verification' : 'unplanned'})">${icon(typeById(r.typeId).icon, 12)}<span>${fmtKm(r.distance)} ${esc(typeById(r.typeId).name)}</span></button>`;
  }
  const x = it.x, c = catOfType(x.typeId), t = typeById(x.typeId);
  const drag = it.status === 'upcoming' || it.status === 'rest' || it.status === 'missed' || it.status === 'skipped' ? 'draggable="true"' : '';
  if (big) return `<button class="wcard ${it.status}" style="--c:${c.color}" data-act="plan" data-id="${x.id}" ${drag}><b>${it.status === 'done' ? icon('check', 14) + ' ' : ''}${esc(x.title || t.name)}</b><small>${STATUS_TXT[it.status]}${x.distance ? ` · ${fmtKm(x.distance)} km` : ''}${x.targetPace ? ` · ${fmtPace(x.targetPace)}/km` : ''}</small></button>`;
  return `<button class="ev ${it.status}" style="--c:${c.color}" data-act="plan" data-id="${x.id}" ${drag} data-tip="${esc(x.title || t.name)} · ${STATUS_TXT[it.status]}">${icon(t.icon, 12)}<span>${x.typeId === 'rest' ? 'Rest' : esc(x.title || t.name)}</span></button>`;
}

function monthView() {
  const m0 = monthStart(st.cursor), start = weekStart(m0), T = today();
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = addDays(start, i);
    if (i === 35 && d.slice(0, 7) !== m0.slice(0, 7)) break;
    const items = dayItems(d);
    cells.push(`<div class="day ${d.slice(0, 7) !== m0.slice(0, 7) ? 'out' : ''} ${d === T ? 'today' : ''}" data-date="${d}"><div class="dn"><span>${Number(d.slice(8))}</span><button data-act="addon" data-date="${d}" aria-label="Add workout on ${fmtDate(d)}">${icon('plus', 14)}</button></div>${items.map(it => evHTML(it)).join('')}</div>`);
  }
  return `<div class="cal">${DOW.map(d => `<div class="dh">${d}</div>`).join('')}${cells.join('')}</div>`;
}
function weekView() {
  const s = weekStart(st.cursor), T = today();
  return `<div class="week">${Array.from({ length: 7 }, (_, i) => { const d = addDays(s, i), items = dayItems(d); return `<div class="col ${d === T ? 'today' : ''}" data-date="${d}"><h4><span>${fmtDate(d, 'day')}</span><button class="btn ghost sm icon" data-act="addon" data-date="${d}" aria-label="Add workout">${icon('plus', 14)}</button></h4>${items.map(it => evHTML(it, true)).join('') || '<span class="note">Free day</span>'}</div>`; }).join('')}</div>`;
}
function dayView() {
  const d = st.cursor, items = dayItems(d);
  return `<div class="card"><div class="card-h"><h2>${fmtDate(d, 'long')}</h2><div class="row"><button class="btn sm" data-act="addon" data-date="${d}">${icon('plus', 16)} Add workout</button><button class="btn sm" data-act="addrest" data-date="${d}">${icon('moon', 16)} Rest day</button></div></div>
  ${items.length ? items.map(it => it.kind === 'run' ? `<div style="margin-bottom:10px">${evHTML(it, true)}</div>` : planDetailHTML(it.x)).join('<hr class="rule">') : '<p class="mute">Nothing on this day.</p>'}</div>`;
}

function planDetailHTML(x) {
  const t = typeById(x.typeId), status = planStatus(x), run = W().runByPlan.get(x.id);
  const prog = x.programId ? S().programs.find(p => p.id === x.programId) : null;
  return `<div class="row wrap" style="gap:10px;margin-bottom:10px">${typeChip(x.typeId)}<span class="pill">${STATUS_TXT[status]}</span>${prog ? `<span class="pill">${icon('scroll', 13)} ${esc(prog.name)}</span>` : ''}</div>
  <h3>${esc(x.title || t.name)}</h3><p class="ink2" style="margin-top:4px">${esc(x.notes || t.desc)}</p>
  ${x.typeId !== 'rest' ? `<div class="kv" style="margin-top:12px"><div><b>${x.distance ? fmtKm(x.distance) + ' km' : '–'}</b><span>Planned distance</span></div><div><b>${x.targetPace ? fmtPace(x.targetPace) + '/km' : '–'}</b><span>Target pace</span></div><div><b>${x.distance && x.targetPace ? fmtDur(x.distance * x.targetPace) : '–'}</b><span>Estimated time</span></div>${run ? `<div><b>${fmtKm(run.distance)} km · ${fmtPace(run.duration / run.distance)}</b><span>Actual</span></div>` : ''}</div>` : ''}
  ${x.segments?.length ? `<div class="tbl-wrap" style="margin-top:12px"><table class="tbl"><thead><tr><th>Segment</th><th class="n">Reps</th><th class="n">Distance</th><th class="n">Pace</th></tr></thead><tbody>${x.segments.map(s => `<tr><td>${esc(s.label)}</td><td class="n">${s.reps || 1}${s.recovery ? ` <span class="note">(${s.recovery}s rec)</span>` : ''}</td><td class="n">${fmtKm(s.distance, 2)} km</td><td class="n">${s.pace ? fmtPace(s.pace) + '/km' : '–'}</td></tr>`).join('')}</tbody></table></div>` : ''}`;
}

export function showPlanItem(id) {
  const x = S().plan.find(p => p.id === id);
  if (!x) return;
  const status = planStatus(x), run = W().runByPlan.get(x.id);
  const m = modal({ title: fmtDate(x.date, 'long'), icon: 'calendar', size: 'mid', body: planDetailHTML(x) + `<div class="row wrap" style="margin-top:16px;align-items:end"><label class="field"><span>Move to</span><input type="date" id="pm-date" value="${x.date}"></label><button class="btn" data-move ${status === 'done' ? 'disabled' : ''}>${icon('move', 16)} Move</button></div>`,
    foot: `<button class="btn danger" data-del>${icon('trash', 16)} Delete</button><span class="sp"></span>${x.typeId !== 'rest' && status !== 'done' ? `<button class="btn" data-skip>${status === 'skipped' ? 'Restore' : 'Mark skipped'}</button>` : ''}<button class="btn" data-edit>${icon('edit', 16)} Edit</button>
    ${run ? `<button class="btn gold" data-run>View run</button>` : status === 'pending' ? `<button class="btn gold" data-prun>${icon('pending', 16)} View submission</button>` : x.typeId !== 'rest' ? `<button class="btn gold" data-log>${icon('run', 16)} Log this workout</button>` : ''}` });
  const q = s => m.el.querySelector(s);
  q('[data-move]')?.addEventListener('click', () => { const d = q('#pm-date').value; if (!isValidDate(d)) return toast('Pick a valid date.', 'x'); actions.updatePlan(x.id, { date: d }); m.close(); toast(`Moved to ${fmtDate(d, 'day')}.`, 'move'); });
  q('[data-del]').addEventListener('click', async () => { m.close(); if (await confirmBox('Delete this scheduled item?', 'Delete')) { actions.deletePlan(x.id); toast('Removed from calendar.', 'trash'); } });
  q('[data-skip]')?.addEventListener('click', () => { actions.updatePlan(x.id, { status: status === 'skipped' ? undefined : 'skipped' }); m.close(); toast(status === 'skipped' ? 'Workout restored.' : 'Marked as skipped. Listening to your body is training too.', 'moon'); });
  q('[data-edit]').addEventListener('click', () => { m.close(); planForm({ item: x }); });
  q('[data-prun]')?.addEventListener('click', () => { m.close(); showRun(W().pending.find(r => r.planId === x.id).id); });
  q('[data-log]')?.addEventListener('click', () => { m.close(); openRunForm({ planId: x.id }); });
  q('[data-run]')?.addEventListener('click', () => { m.close(); showRun(run.id); });
}

export function planForm({ item, date } = {}) {
  const x = item || { date: date || today(), typeId: 'easy', title: '', distance: '', targetPace: '', notes: '' };
  const typeOpts = `<option value="rest" ${x.typeId === 'rest' ? 'selected' : ''}>Rest day</option>` + CATEGORIES.map(c => { const ts = allTypes().filter(t => t.cat === c.id); return ts.length ? `<optgroup label="${esc(c.name)}">${ts.map(t => `<option value="${t.id}" ${t.id === x.typeId ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</optgroup>` : ''; }).join('');
  const progs = S().programs;
  const m = modal({ title: item ? 'Edit scheduled workout' : 'Schedule a workout', icon: 'calendar', body: `<form id="pf" class="fgrid">
    <label class="field s2"><span>Workout type</span><select name="typeId">${typeOpts}</select></label>
    <label class="field"><span>Date</span><input type="date" name="date" value="${x.date}"><span class="msg"></span></label>
    <label class="field s3"><span>Title</span><input type="text" name="title" value="${esc(x.title || '')}" placeholder="e.g. 5 × 1 km at threshold"></label>
    <label class="field"><span>Distance (km)</span><input type="number" step="0.1" min="0" name="distance" value="${x.distance || ''}"><span class="msg"></span></label>
    <label class="field"><span>Target pace (/km)</span><input type="text" name="targetPace" value="${x.targetPace ? fmtPace(x.targetPace) : ''}" placeholder="5:30"><span class="msg"></span></label>
    <label class="field"><span>Program</span><select name="programId"><option value="">None</option>${progs.map(p => `<option value="${p.id}" ${p.id === x.programId ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
    <label class="field s3"><span>Notes</span><textarea name="notes">${esc(x.notes || '')}</textarea></label></form>`,
    foot: `<button class="btn ghost" data-close>Cancel</button><button class="btn gold" data-save>${item ? 'Save' : 'Add to calendar'}</button>` });
  m.el.querySelector('[data-save]').addEventListener('click', () => {
    const fd = new FormData(m.el.querySelector('#pf'));
    const err = (n, msg) => { const f = m.el.querySelector(`[name=${n}]`).closest('.field'); f.classList.toggle('err', !!msg); f.querySelector('.msg').textContent = msg || ''; return !msg; };
    const d = fd.get('date'), typeId = fd.get('typeId'), dist = parseFloat(fd.get('distance')) || 0, tp = String(fd.get('targetPace')).trim();
    const pace = tp ? parseDuration(tp) : null;
    let ok = err('date', isValidDate(d) ? '' : 'Pick a valid date.');
    ok = err('distance', dist < 0 || dist > 250 ? 'Distance must be 0–250 km.' : '') && ok;
    ok = err('targetPace', tp && (!pace || pace < 120 || pace > 1200) ? 'Use m:ss between 2:00 and 20:00.' : '') && ok;
    if (!ok) return;
    const data = { date: d, typeId, title: String(fd.get('title')).trim() || (typeId === 'rest' ? 'Rest day' : `${dist ? fmtKm(dist) + ' km ' : ''}${typeById(typeId).name.toLowerCase()}`), distance: typeId === 'rest' ? 0 : dist, targetPace: pace || undefined, notes: String(fd.get('notes')).trim(), programId: fd.get('programId') || undefined };
    m.close();
    if (item) { actions.updatePlan(item.id, data); toast('Workout updated.'); } else { actions.addPlan(data); toast(`Scheduled for ${fmtDate(d, 'day')}.`, 'calendar'); }
  });
}

export function render() {
  const label = st.view === 'month' ? fmtDate(st.cursor, 'month') : st.view === 'week' ? `Week of ${fmtDate(weekStart(st.cursor))}` : fmtDate(st.cursor, 'long');
  const w = W(), T = today();
  const m0 = monthStart(st.cursor), m1 = addDays(addMonths(m0, 1), -1);
  const mPlans = S().plan.filter(x => x.date >= m0 && x.date <= m1 && x.typeId !== 'rest');
  const counts = { done: 0, missed: 0, upcoming: 0, skipped: 0, pending: 0, rest: 0 };
  mPlans.forEach(x => counts[planStatus(x)]++);
  return `<div class="page-head"><div><h1>Training calendar</h1><p>Drag a scheduled workout to another day to move it. Completed workouts tick themselves off when you log the run.</p></div>
  <div class="acts"><button class="btn" data-act="addrest" data-date="${st.sel}">${icon('moon', 18)} Add rest day</button><button class="btn gold" data-act="addon" data-date="${st.cursor >= T ? st.cursor : T}">${icon('plus', 18)} Schedule workout</button></div></div>
  <div class="row wrap" style="margin-bottom:14px;gap:10px"><div class="tabs">${['month', 'week', 'day'].map(v => `<button class="${st.view === v ? 'on' : ''}" data-act="cview" data-v="${v}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}</div>
  <div class="row"><button class="btn icon" data-act="cnav" data-d="-1" aria-label="Previous">${icon('left')}</button><button class="btn" data-act="ctoday">Today</button><button class="btn icon" data-act="cnav" data-d="1" aria-label="Next">${icon('right')}</button></div>
  <h2 style="margin-left:6px">${label}</h2><span class="sp"></span><span class="note">${fmtDate(m0, 'month')}: ${counts.done} completed${counts.pending ? ` · ${counts.pending} awaiting verification` : ''} · ${counts.upcoming} upcoming · ${counts.missed} missed · ${counts.skipped} skipped</span></div>
  ${st.view === 'month' ? monthView() : st.view === 'week' ? weekView() : dayView()}
  <div class="cal-legend">${CATEGORIES.filter(c => c.id !== 'custom').map(c => `<span><i style="--c:${c.color}"></i>${esc(c.short)}</span>`).join('')}<span><i style="--c:#5b5670"></i>Rest</span><span>✓ completed</span><span style="text-decoration:line-through">missed</span><span style="font-style:italic">skipped</span></div>`;
}

export function after(root) {
  let dragId = null;
  root.addEventListener('dragstart', e => { const el = e.target.closest('[data-act=plan][draggable=true]'); if (!el) return; dragId = el.dataset.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragId); });
  root.addEventListener('dragover', e => { const d = e.target.closest('[data-date]'); if (d && dragId) { e.preventDefault(); root.querySelectorAll('.drop').forEach(x => x.classList.remove('drop')); d.classList.add('drop'); } });
  root.addEventListener('dragleave', e => { const d = e.target.closest('[data-date]'); if (d && !d.contains(e.relatedTarget)) d.classList.remove('drop'); });
  root.addEventListener('drop', e => {
    const d = e.target.closest('[data-date]'); if (!d || !dragId) return;
    e.preventDefault();
    const x = S().plan.find(p => p.id === dragId); dragId = null;
    if (x && x.date !== d.dataset.date) { actions.updatePlan(x.id, { date: d.dataset.date }); toast(`Moved to ${fmtDate(d.dataset.date, 'day')}.`, 'move'); }
    else refresh();
  });
}

on('cview', el => { st.view = el.dataset.v; refresh(); });
on('ctoday', () => { st.cursor = today(); refresh(); });
on('cnav', el => { const n = +el.dataset.d; st.cursor = st.view === 'month' ? addMonths(monthStart(st.cursor), n) : addDays(st.cursor, st.view === 'week' ? 7 * n : n); refresh(); });
on('plan', el => showPlanItem(el.dataset.id));
on('addon', el => planForm({ date: el.dataset.date }));
on('addrest', el => { actions.addPlan({ date: el.dataset.date || today(), typeId: 'rest', title: 'Rest day', distance: 0 }); toast(`Rest day added on ${fmtDate(el.dataset.date || today(), 'day')}.`, 'moon'); });
export { parse, MONTHS, dow };
