// Run entry/edit modal and the run detail view.
import { esc, today, isValidDate, parseDuration, fmtDur, fmtPace, fmtKm, fmtDate, diffDays, uid, addDays } from '../util.js';
import { icon } from '../art/icons.js';
import { CATEGORIES, allTypes, typeById, catOfType } from '../data/workouts.js';
import { S, W, actions } from '../store.js';
import { modal, toast, confirmBox, closeAllModals, go, on } from './core.js';
import { typeChip, creatureCard, trophyTile } from './components.js';
import { effortPace } from '../data/realms.js';
import { achById } from '../data/achievements.js';
import { playReveal } from './reveal.js';
import { PR_KEYS } from '../engine.js';

const KINDS = [['warmup', 'Warm-up'], ['work', 'Work'], ['recovery', 'Recovery'], ['cooldown', 'Cool-down'], ['steady', 'Steady']];

function typeOptions(sel) {
  const groups = CATEGORIES.map(c => {
    const ts = allTypes().filter(t => t.cat === c.id);
    return ts.length ? `<optgroup label="${esc(c.name)}">${ts.map(t => `<option value="${t.id}" ${t.id === sel ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</optgroup>` : '';
  });
  return groups.join('');
}
const segRow = (s = {}) => `<div class="seg-row" data-seg>
  <label class="field"><span>Segment</span><input type="text" name="sl" value="${esc(s.label || '')}" placeholder="e.g. 800 m reps"></label>
  <label class="field"><span>Kind</span><select name="sk">${KINDS.map(([k, n]) => `<option value="${k}" ${s.kind === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  <label class="field"><span>Reps</span><input type="number" name="sr" min="1" max="50" value="${s.reps || 1}"></label>
  <label class="field"><span>Km each</span><input type="number" name="sd" step="0.01" min="0" value="${s.distance ?? ''}"></label>
  <label class="field"><span>Time each</span><input type="text" name="st" placeholder="3:20" value="${s.duration ? fmtDur(s.duration) : ''}"></label>
  <button type="button" class="btn ghost icon" data-segdel aria-label="Remove segment">${icon('trash', 18)}</button></div>`;

function planCandidates(date, keepId) {
  const done = W().runByPlan;
  return S().plan.filter(w => w.typeId !== 'rest' && Math.abs(diffDays(w.date, date)) <= 7 && (!done.has(w.id) || w.id === keepId) && w.status !== 'skipped')
    .sort((a, b) => Math.abs(diffDays(a.date, date)) - Math.abs(diffDays(b.date, date)));
}

export function openRunForm({ runId, planId, date } = {}) {
  const editing = runId ? S().runs.find(r => r.id === runId) : null;
  const plan = planId ? S().plan.find(w => w.id === planId) : null;
  const r = editing || {
    date: plan ? (plan.date <= today() ? plan.date : today()) : date || today(), time: '', typeId: plan?.typeId || 'easy',
    distance: plan?.distance || '', duration: plan?.distance && plan?.targetPace ? Math.round(plan.distance * plan.targetPace) : 0,
    effort: 5, elevation: '', route: '', notes: '', segments: (plan?.segments || []).map(s => ({ ...s })), extra: {}, planId: plan?.id,
  };
  const body = `<form id="rf" novalidate>
  <div class="fgrid">
    <label class="field s2"><span>Workout type</span><select name="typeId" id="rf-type">${typeOptions(r.typeId)}</select><small id="rf-tdesc"></small></label>
    <div class="field"><span>Average pace</span><div class="plaque" style="padding:8px 12px"><div class="v" id="rf-pace" style="font-size:22px;margin:0">–</div></div></div>
    <label class="field"><span>Distance (km)</span><input type="number" step="0.01" min="0" name="distance" id="rf-dist" value="${r.distance}" placeholder="7.00" inputmode="decimal" autofocus><span class="msg"></span></label>
    <label class="field"><span>Duration</span><input type="text" name="duration" id="rf-dur" value="${r.duration ? fmtDur(r.duration) : ''}" placeholder="31:30 or 1:05:00" inputmode="numeric"><span class="msg"></span></label>
    <label class="field"><span>Date</span><input type="date" name="date" id="rf-date" value="${r.date}" max="${today()}"><span class="msg"></span></label>
    <label class="field"><span>Start time <small>(optional)</small></span><input type="time" name="time" value="${r.time || ''}"><span class="msg"></span></label>
    <label class="field"><span>Elevation gain (m)</span><input type="number" min="0" name="elevation" value="${r.elevation ?? ''}" placeholder="0"></label>
    <label class="field"><span>Perceived effort <b id="rf-eff">${r.effort || 5}</b>/10</span><input type="range" min="1" max="10" name="effort" value="${r.effort || 5}" id="rf-effr" style="accent-color:#e2b65c;min-height:42px"></label>
    <label class="field s3"><span>Route</span><input type="text" name="route" value="${esc(r.route || '')}" placeholder="e.g. River loop"></label>
    <div class="s3" id="rf-extra"></div>
    <label class="field s3"><span>Linked scheduled workout</span><select name="planId" id="rf-plan"></select><small>Completing a scheduled workout marks it done on the calendar and earns +30 XP.</small></label>
    <label class="field s3"><span>Notes</span><textarea name="notes" placeholder="How did it feel?">${esc(r.notes || '')}</textarea></label>
  </div>
  <details ${r.segments?.length ? 'open' : ''} style="margin-top:16px" id="rf-segs"><summary class="lbl" style="cursor:pointer;min-height:36px">Structured workout segments (${r.segments?.length || 0})</summary>
    <div id="rf-seglist" class="stack" style="margin-top:10px">${(r.segments || []).map(segRow).join('')}</div>
    <div class="row wrap" style="margin-top:10px"><button type="button" class="btn sm" id="rf-segadd">${icon('plus', 16)} Add segment</button>
    <button type="button" class="btn sm" id="rf-segsum">${icon('reset', 16)} Use segment totals</button><span class="note" id="rf-segtot"></span></div>
  </details>
  <div id="rf-alert"></div>
  </form>`;
  const foot = `${editing ? `<button class="btn danger" id="rf-del">${icon('trash', 16)} Delete</button><span class="sp"></span>` : ''}<button class="btn ghost" data-close>Cancel</button>
    <button class="btn gold" id="rf-save">${editing ? 'Save changes' : `${icon('check', 18)} Log run`}</button>`;
  const m = modal({ title: editing ? 'Edit run' : plan ? `Log: ${plan.title || typeById(plan.typeId).name}` : 'Log a run', body, foot, size: 'mid', icon: 'run' });
  const f = m.el.querySelector('#rf');
  const $f = s => m.el.querySelector(s);

  const extraHTML = () => {
    const t = typeById($f('#rf-type').value);
    $f('#rf-tdesc').textContent = `${t.desc} ${t.purpose}`;
    if (!t.fields?.length) return '';
    return `<div class="fgrid">${t.fields.map(fd => `<label class="field"><span>${esc(fd.label)}${fd.unit ? ` (${esc(fd.unit)})` : ''}</span><input type="${fd.type === 'number' ? 'number' : 'text'}" data-extra="${fd.key}" value="${esc(r.extra?.[fd.key] ?? '')}" ${fd.type === 'pace' ? 'placeholder="4:30"' : ''}></label>`).join('')}</div>`;
  };
  const planOpts = () => {
    const c = planCandidates($f('#rf-date').value || today(), r.planId);
    const sel = $f('#rf-plan').value || r.planId || (editing ? '' : c.find(w => w.date === $f('#rf-date').value && w.typeId === $f('#rf-type').value)?.id || '');
    $f('#rf-plan').innerHTML = `<option value="">Not linked</option>` + c.map(w => `<option value="${w.id}" ${w.id === sel ? 'selected' : ''}>${fmtDate(w.date, 'day')} · ${esc(w.title || typeById(w.typeId).name)}${w.distance ? ` · ${fmtKm(w.distance)} km` : ''}</option>`).join('');
  };
  const updPace = () => {
    const d = parseFloat($f('#rf-dist').value), t = parseDuration($f('#rf-dur').value);
    $f('#rf-pace').innerHTML = d > 0 && t ? `${fmtPace(t / d)}<small>/km</small>` : '–';
  };
  const readSegs = () => [...m.el.querySelectorAll('[data-seg]')].map(row => ({
    label: row.querySelector('[name=sl]').value.trim() || 'Segment', kind: row.querySelector('[name=sk]').value,
    reps: Math.max(1, parseInt(row.querySelector('[name=sr]').value) || 1), distance: parseFloat(row.querySelector('[name=sd]').value) || 0,
    duration: parseDuration(row.querySelector('[name=st]').value) || 0,
  }));
  const segTot = () => {
    const s = readSegs();
    const d = s.reduce((a, x) => a + x.distance * x.reps, 0), t = s.reduce((a, x) => a + x.duration * x.reps, 0);
    $f('#rf-segtot').textContent = s.length ? `Segments total ${fmtKm(d, 2)} km in ${fmtDur(t)}` : '';
    m.el.querySelector('#rf-segs summary').textContent = `Structured workout segments (${s.length})`;
    return { d, t };
  };
  $f('#rf-extra').innerHTML = extraHTML(); planOpts(); updPace(); segTot();
  $f('#rf-type').addEventListener('change', () => { $f('#rf-extra').innerHTML = extraHTML(); planOpts(); });
  $f('#rf-date').addEventListener('change', planOpts);
  ['#rf-dist', '#rf-dur'].forEach(s => $f(s).addEventListener('input', updPace));
  $f('#rf-effr').addEventListener('input', e => ($f('#rf-eff').textContent = e.target.value));
  $f('#rf-segadd').addEventListener('click', () => { $f('#rf-seglist').insertAdjacentHTML('beforeend', segRow({ kind: 'work', reps: 1 })); segTot(); });
  $f('#rf-seglist').addEventListener('click', e => { if (e.target.closest('[data-segdel]')) { e.target.closest('[data-seg]').remove(); segTot(); } });
  $f('#rf-seglist').addEventListener('input', segTot);
  $f('#rf-segsum').addEventListener('click', () => { const { d, t } = segTot(); if (d > 0) $f('#rf-dist').value = d.toFixed(2); if (t > 0) $f('#rf-dur').value = fmtDur(t); updPace(); });

  const err = (name, msg) => { const fl = f.querySelector(`[name=${name}]`).closest('.field'); fl.classList.toggle('err', !!msg); fl.querySelector('.msg').textContent = msg || ''; return !msg; };
  let busy = false;
  const save = async () => {
    if (busy) return;
    const fd = new FormData(f);
    const distance = parseFloat(fd.get('distance')), duration = parseDuration(fd.get('duration')), date = fd.get('date'), time = fd.get('time');
    let ok = true;
    $f('#rf-alert').innerHTML = '';
    ok = err('distance', !(distance > 0) ? 'Enter a distance greater than 0.' : distance > 250 ? 'That is further than any single run we can record (250 km max).' : '') && ok;
    ok = err('duration', !duration ? 'Use mm:ss or h:mm:ss, e.g. 31:30.' : '') && ok;
    if (ok) { const p = duration / distance; ok = err('duration', p < 110 ? `That is ${fmtPace(p)}/km, faster than the world record. Check distance and time.` : p > 1200 ? `That is ${fmtPace(p)}/km. Over 20:00/km is walking; check the values.` : '') && ok; }
    ok = err('date', !isValidDate(date) ? 'Pick a valid date.' : date > today() ? 'Runs can only be logged for today or earlier. Schedule future runs on the calendar.' : '') && ok;
    ok = err('time', time && !/^\d{2}:\d{2}$/.test(time) ? 'Use HH:MM.' : '') && ok;
    const others = S().runs.filter(x => x.id !== editing?.id);
    if (ok && distance > 0 && duration) {
      const twin = others.find(x => x.date === date && Math.abs(x.distance - distance) <= Math.max(0.05, distance * 0.02) && Math.abs(x.duration - duration) <= Math.max(20, duration * 0.02));
      if (twin) { $f('#rf-alert').innerHTML = `<div class="form-alert">${icon('alert', 16, 'inline')} This looks like a duplicate of the ${fmtKm(twin.distance, 2)} km run you already logged on ${fmtDate(twin.date, 'long')} . Duplicate runs cannot earn rewards twice.</div>`; ok = false; }
    }
    if (!ok) { (f.querySelector('.err input') || $f('#rf-alert')).scrollIntoView?.({ block: 'center' }); f.querySelector('.err input')?.focus(); return; }
    const extra = {};
    m.el.querySelectorAll('[data-extra]').forEach(i => { if (i.value !== '') extra[i.dataset.extra] = i.type === 'number' ? Number(i.value) : i.value; });
    const data = {
      date, time, typeId: fd.get('typeId'), distance: Math.round(distance * 100) / 100, duration, effort: Number(fd.get('effort')), elevation: Number(fd.get('elevation')) || 0,
      route: String(fd.get('route')).trim(), notes: String(fd.get('notes')).trim(), segments: readSegs().filter(s => s.distance > 0 || s.duration > 0), extra, planId: fd.get('planId') || undefined,
    };
    busy = true;
    m.close();
    if (editing) {
      const { before, after } = actions.updateRun(editing.id, data);
      const dxp = after.xp - before.xp;
      toast(dxp ? `Run updated. ${dxp > 0 ? '+' : ''}${dxp} XP.` : 'Run updated.', 'check');
    } else {
      const id = uid('run');
      const { before, after } = actions.submitRun({ ...data, id });
      playReveal(id, before, after);
    }
    busy = false;
  };
  $f('#rf-save').addEventListener('click', save);
  f.addEventListener('submit', e => { e.preventDefault(); save(); });
  $f('#rf-del')?.addEventListener('click', async () => {
    m.close();
    if (await confirmBox('Delete this run? Its creature, XP and any trophies that depended on it will be recalculated.', 'Delete run')) {
      const { before, after } = actions.deleteRun(editing.id);
      toast(`Run deleted. ${before.xp - after.xp} XP and its collectible were removed.`, 'trash');
    }
  });
}

export function showRun(id) {
  const run = S().runs.find(r => r.id === id);
  if (!run) return toast('That run no longer exists.', 'x');
  const rec = W().recs.get(id);
  const t = typeById(run.typeId);
  const plan = run.planId ? S().plan.find(w => w.id === run.planId) : null;
  const ep = effortPace(run);
  const c = rec?.collectible;
  const segs = (run.segments || []).length ? `<h3 style="margin:18px 0 8px">Segments</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Segment</th><th>Kind</th><th class="n">Reps</th><th class="n">Distance</th><th class="n">Time</th><th class="n">Pace</th></tr></thead><tbody>
    ${run.segments.map(s => `<tr><td>${esc(s.label)}</td><td>${esc(KINDS.find(k => k[0] === s.kind)?.[1] || s.kind)}</td><td class="n">${s.reps}</td><td class="n">${fmtKm(s.distance, 2)} km</td><td class="n">${fmtDur(s.duration)}</td><td class="n">${s.distance ? fmtPace(s.duration / s.distance) : '–'}</td></tr>`).join('')}</tbody></table></div>` : '';
  const extras = Object.entries(run.extra || {}).filter(([, v]) => v !== '' && v != null);
  const body = `<div class="row wrap" style="gap:10px;margin-bottom:14px">${typeChip(run.typeId)}<span class="mute">${fmtDate(run.date, 'long')}${run.time ? ' · ' + run.time : ''}</span>${rec?.prs?.filter(p => p.old !== undefined).map(p => `<span class="pill" style="color:#f6d995;border-color:#8a6a2a">New ${p.label} record</span>`).join('') || ''}</div>
  <div class="kv"><div><b>${fmtKm(run.distance, 2)} km</b><span>Distance</span></div><div><b>${fmtDur(run.duration)}</b><span>Duration</span></div><div><b>${fmtPace(run.duration / run.distance)}/km</b><span>Average pace</span></div>
  <div><b>${fmtPace(ep)}/km</b><span>Effort-adjusted pace</span></div><div><b>${run.elevation || 0} m</b><span>Elevation gain</span></div><div><b>${run.effort || '–'}/10</b><span>Perceived effort</span></div></div>
  ${extras.length ? `<div class="kv" style="margin-top:10px">${extras.map(([k, v]) => { const fd = t.fields?.find(x => x.key === k); return `<div><b>${esc(v)}${fd?.unit && fd.type !== 'text' ? ' ' + esc(fd.unit) : ''}</b><span>${esc(fd?.label || k)}</span></div>`; }).join('')}</div>` : ''}
  ${run.route || run.notes ? `<p style="margin-top:14px">${run.route ? `<b>${esc(run.route)}</b>. ` : ''}<span class="ink2">${esc(run.notes || '')}</span></p>` : ''}
  ${plan ? `<p class="note" style="margin-top:10px">${icon('calendar', 14, 'inline')} Completed scheduled workout: ${esc(plan.title || typeById(plan.typeId).name)} (${fmtDate(plan.date, 'day')})</p>` : ''}
  ${segs}
  <hr class="rule">
  <div class="grid g2">
    <div>${c ? `<h3 style="margin-bottom:10px">Creature earned</h3><div style="max-width:220px">${creatureCard(c)}</div><div class="stack note" style="margin-top:10px"><p>${esc(c.why.realm)}</p><p>${esc(c.why.species)}</p><p>${esc(c.why.hue)}</p></div>` : ''}
    ${rec?.specials?.length ? `<h3 style="margin:14px 0 8px">Bonus finds</h3><div class="cgrid">${rec.specials.map(s => creatureCard(s)).join('')}</div>` : ''}</div>
    <div><h3 style="margin-bottom:10px">XP earned · ${rec?.xpTotal || 0}</h3><div class="list">${(rec?.xp || []).map(x => `<div class="row" style="justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--line)"><span class="ink2">${esc(x.label)}</span><b class="nw" style="color:var(--gold2)">+${x.xp}</b></div>`).join('')}</div>
    ${rec?.achievements?.length ? `<h3 style="margin:16px 0 8px">Trophies unlocked</h3><div class="shelf" style="padding:0">${rec.achievements.map(aid => trophyTile(achById(aid), W().ach[aid])).join('')}</div>` : ''}</div>
  </div>`;
  const m = modal({ title: t.name, body, size: 'wide', icon: t.icon, foot: `<button class="btn ghost" data-replay>${icon('spark', 16)} Replay reveal</button><span class="sp"></span><button class="btn" data-edit>${icon('edit', 16)} Edit</button><button class="btn danger" data-del>${icon('trash', 16)} Delete</button>` });
  const q = sel => m.el.querySelector(sel);
  q('[data-edit]').addEventListener('click', () => { m.close(); openRunForm({ runId: id }); });
  q('[data-del]').addEventListener('click', async () => {
    m.close();
    if (await confirmBox('Delete this run? Its creature, XP and dependent trophies will be recalculated.', 'Delete run')) {
      const { before, after } = actions.deleteRun(id);
      toast(`Run deleted. ${before.xp - after.xp} XP and its collectible were removed.`, 'trash');
    }
  });
  q('[data-replay]')?.addEventListener('click', () => { m.close(); playReveal(id, null, W(), { replay: true }); });
}
export { PR_KEYS, closeAllModals, go, addDays };
