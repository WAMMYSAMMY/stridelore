import { esc, fmtKm, fmtDur, fmtPace, fmtDate, today, addDays, weekStart, diffDays, DOW, parseDuration, isValidDate, uid, sum } from '../../util.js';
import { icon } from '../../art/icons.js';
import { S, W, actions } from '../../store.js';
import { on, refresh, modal, toast, confirmBox } from '../core.js';
import { progress, typeChip } from '../components.js';
import { typeById, catOfType, TYPES } from '../../data/workouts.js';
import { GOALS, goalById, generateProgram, coachMessage } from '../../coach.js';
import { planStatus, planForm, showPlanItem } from './calendar.js';
import { barChart } from '../charts.js';
import { totals, inRange } from '../../stats.js';

export const title = 'Training programs';
const st = { open: null };

function progCard(p) {
  const ps = W().programStatus[p.id], T = today();
  const state = ps.done ? 'Completed' : p.endDate < T ? 'Ended' : p.startDate > T ? 'Upcoming' : 'Active';
  const color = ps.done ? '#3fd17f' : state === 'Active' ? '#e2b65c' : state === 'Upcoming' ? '#4b9dff' : '#9089a3';
  const wk = Math.max(1, Math.ceil((diffDays(p.startDate, p.endDate) + 1) / 7));
  return `<button class="card gilt" style="text-align:left;cursor:pointer;color:inherit;font:inherit" data-act="popen" data-id="${p.id}">
    <div class="row" style="justify-content:space-between"><span class="pill" style="color:${color};border-color:${color}">${state}</span><span class="note">${p.source === 'ai' ? icon('wand', 14) : ''} ${p.source === 'ai' ? 'AI coach' : 'Custom'}</span></div>
    <h2 style="margin:12px 0 4px">${esc(p.name)}</h2><p class="ink2">${esc(p.goal)}</p>
    <p class="note" style="margin:8px 0 12px">${fmtDate(p.startDate)} – ${fmtDate(p.endDate)} · ${wk} weeks · ${p.days.map(d => DOW[d]).join(', ')}</p>
    <div class="row" style="justify-content:space-between;font-size:13px;margin-bottom:6px"><span>${ps.completed}/${ps.total} workouts</span><span class="mute">${Math.round(ps.pct * 100)}%</span></div>${progress(ps.pct, { color: ps.done ? '#3fd17f' : '' })}</button>`;
}

function detail(p) {
  const ps = W().programStatus[p.id];
  const items = S().plan.filter(x => x.programId === p.id).sort((a, b) => a.date.localeCompare(b.date));
  const start = weekStart(p.startDate), weeks = Math.max(1, Math.ceil((diffDays(start, p.endDate) + 1) / 7));
  const rows = Array.from({ length: weeks }, (_, wi) => {
    const ws = addDays(start, wi * 7);
    const cells = Array.from({ length: 7 }, (_, d) => {
      const day = addDays(ws, d), its = items.filter(x => x.date === day);
      return `<td style="vertical-align:top;min-width:110px">${its.map(x => { const s = planStatus(x); return `<button class="ev ${s}" style="--c:${catOfType(x.typeId).color};margin-bottom:3px" data-act="plan" data-id="${x.id}" data-tip="${esc(x.title || typeById(x.typeId).name)}">${icon(typeById(x.typeId).icon, 12)}<span>${x.typeId === 'rest' ? 'Rest' : esc(x.title || typeById(x.typeId).name)}</span></button>`; }).join('')}
        ${day >= p.startDate && day <= p.endDate ? `<button class="lnk" style="font-size:12px" data-act="padd" data-date="${day}" data-pid="${p.id}" aria-label="Add workout on ${fmtDate(day)}">+ add</button>` : ''}</td>`;
    }).join('');
    const km = sum(items.filter(x => x.date >= ws && x.date <= addDays(ws, 6)), x => x.distance || 0);
    return `<tr><th class="nw" style="vertical-align:top">Week ${wi + 1}<br><span class="note">${fmtDate(ws, 'day')}</span><br><span class="note">${fmtKm(km, 0)} km</span></th>${cells}</tr>`;
  }).join('');
  return `<div class="page-head"><div><button class="lnk" data-act="pclose">${icon('left', 14)} All programs</button><h1 style="margin-top:6px">${esc(p.name)}</h1><p>${esc(p.goal)} · ${fmtDate(p.startDate)} – ${fmtDate(p.endDate)}</p></div>
  <div class="acts"><button class="btn" data-act="pedit" data-id="${p.id}">${icon('edit', 16)} Edit details</button><button class="btn danger" data-act="pdel" data-id="${p.id}">${icon('trash', 16)} Delete</button></div></div>
  <div class="plaques" style="margin-bottom:16px">
    <div class="plaque"><div class="k">Completion</div><div class="v">${Math.round(ps.pct * 100)}<small>%</small></div><div class="s">${ps.completed} of ${ps.total} workouts</div></div>
    <div class="plaque"><div class="k">Missed</div><div class="v">${ps.missed}</div><div class="s">Past workouts not logged</div></div>
    <div class="plaque"><div class="k">Planned volume</div><div class="v">${fmtKm(sum(items, x => x.distance || 0), 0)}<small>km</small></div><div class="s">${weeks} weeks</div></div>
    <div class="plaque"><div class="k">Status</div><div class="v" style="font-size:20px">${ps.done ? 'Completed' : 'In progress'}</div><div class="s">${ps.done ? `Finished ${fmtDate(ps.date)} · Oathstone earned` : 'Finish the final workout with 75%+ done'}</div></div>
  </div>
  <div class="card" style="margin-bottom:16px"><div class="card-h"><h3>Weekly volume</h3><span class="note">Planned km per week</span></div><div class="fig short"><svg id="p-vol"></svg></div></div>
  <div class="card" style="padding:8px"><div class="tbl-wrap"><table class="tbl"><thead><tr><th></th>${DOW.map(d => `<th>${d}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div></div>
  <p class="note" style="margin-top:10px">Click any workout to edit, move, skip or log it. Changes here update the calendar too.</p>`;
}

export function render() {
  const s = S();
  const p = st.open && s.programs.find(x => x.id === st.open);
  if (p) return detail(p);
  const T = today();
  const ord = x => (x.startDate <= T && x.endDate >= T ? 0 : x.startDate > T ? 1 : 2);
  const progs = [...s.programs].sort((a, b) => ord(a) - ord(b) || b.startDate.localeCompare(a.startDate));
  return `<div class="page-head"><div><h1>Training programs</h1><p>Structured plans with progression, cutback weeks and tapers. Every workout lands on your calendar and ticks off when you log the run.</p></div>
  <div class="acts"><button class="btn" data-act="pnew">${icon('plus', 18)} Custom program</button><button class="btn gold" data-act="coach">${icon('wand', 18)} Ask the AI coach</button></div></div>
  <div class="grid g3">${progs.map(progCard).join('') || '<div class="empty">No programs yet.</div>'}</div>
  <div class="card" style="margin-top:18px"><div class="card-h"><h3>${icon('wand', 18)} Program templates the coach can build</h3></div>
  <div class="row wrap" style="gap:8px">${GOALS.map(g => `<button class="btn sm" data-act="coach" data-goal="${g.id}">${esc(g.name)} · ${g.weeks} wk</button>`).join('')}</div></div>`;
}

export function after(root) {
  const svg = root.querySelector('#p-vol');
  if (!svg) return;
  const p = S().programs.find(x => x.id === st.open);
  const items = S().plan.filter(x => x.programId === p.id);
  const start = weekStart(p.startDate), weeks = Math.max(1, Math.ceil((diffDays(start, p.endDate) + 1) / 7));
  barChart(svg, Array.from({ length: weeks }, (_, i) => { const ws = addDays(start, i * 7); const km = sum(items.filter(x => x.date >= ws && x.date <= addDays(ws, 6)), x => x.distance || 0); return { label: 'W' + (i + 1), value: km, hi: today() >= ws && today() <= addDays(ws, 6), tip: `Week ${i + 1}: ${fmtKm(km)} km planned` }; }), { unit: 'km', dim: '#5a4a7a', color: '#e2b65c' });
}

on('popen', el => { st.open = el.dataset.id; refresh(); scrollTo(0, 0); });
on('pclose', () => { st.open = null; refresh(); });
on('padd', el => { planForm({ date: el.dataset.date }); setTimeout(() => { const sel = document.querySelector('#pf [name=programId]'); if (sel) sel.value = el.dataset.pid; }, 0); });
on('pdel', async el => {
  if (await confirmBox('Delete this program and all of its scheduled workouts? Runs you logged stay in your history.', 'Delete program')) { actions.deleteProgram(el.dataset.id); st.open = null; toast('Program deleted.', 'trash'); }
});
on('pedit', el => programMeta(S().programs.find(x => x.id === el.dataset.id)));

function programMeta(p) {
  const m = modal({ title: p ? 'Edit program' : 'Create a custom program', icon: 'scroll', size: 'mid', body: `<form id="pm" class="fgrid">
    <label class="field s3"><span>Program name</span><input type="text" name="name" value="${esc(p?.name || '')}" placeholder="e.g. Spring 10K build" autofocus><span class="msg"></span></label>
    <label class="field s2"><span>Goal</span><input type="text" name="goal" value="${esc(p?.goal || '')}" placeholder="e.g. Run 10K under 50 minutes"></label>
    <label class="field"><span>Type</span><select name="goalKind">${GOALS.map(g => `<option value="${g.id}" ${p?.goalKind === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select></label>
    <label class="field"><span>Start date</span><input type="date" name="startDate" value="${p?.startDate || addDays(weekStart(today()), 7)}"><span class="msg"></span></label>
    <label class="field"><span>Target completion</span><input type="date" name="endDate" value="${p?.endDate || addDays(weekStart(today()), 7 * 9 - 1)}"><span class="msg"></span></label>
    <div class="field s3"><span>Training days</span><div class="daypick">${DOW.map((d, i) => `<label><input type="checkbox" name="days" value="${i}" ${(p?.days || [1, 3, 5, 6]).includes(i) ? 'checked' : ''}><span>${d}</span></label>`).join('')}</div><span class="msg"></span></div>
    ${p ? '' : `<label class="field s3"><span>Starting schedule</span><select name="seed"><option value="base">Fill with a balanced base schedule I can edit</option><option value="empty">Start empty, I will add workouts myself</option></select><small>The base schedule puts easy runs on your days, a long run at the weekend and rest days in between.</small></label>
    <label class="field"><span>Current weekly km</span><input type="number" name="weeklyKm" value="20" min="0"></label>
    <label class="field"><span>Recent 5K time</span><input type="text" name="fivek" value="27:30" placeholder="27:30"></label>`}
  </form>`, foot: `<button class="btn ghost" data-close>Cancel</button><button class="btn gold" data-save>${p ? 'Save' : 'Create program'}</button>` });
  m.el.querySelector('[data-save]').addEventListener('click', () => {
    const f = m.el.querySelector('#pm'), fd = new FormData(f);
    const err = (n, msg) => { const fl = f.querySelector(`[name=${n}]`).closest('.field'); fl.classList.toggle('err', !!msg); fl.querySelector('.msg').textContent = msg || ''; return !msg; };
    const name = String(fd.get('name')).trim(), sd = fd.get('startDate'), ed = fd.get('endDate'), days = fd.getAll('days').map(Number);
    let ok = err('name', name ? '' : 'Name your program.');
    ok = err('startDate', isValidDate(sd) ? '' : 'Pick a start date.') && ok;
    ok = err('endDate', !isValidDate(ed) ? 'Pick an end date.' : ed <= sd ? 'Must be after the start date.' : diffDays(sd, ed) > 7 * 30 ? 'Keep programs under 30 weeks.' : '') && ok;
    ok = err('days', days.length ? '' : 'Choose at least one day.') && ok;
    if (!ok) return;
    const meta = { name, goal: String(fd.get('goal')).trim() || goalById(fd.get('goalKind')).name, goalKind: fd.get('goalKind'), startDate: sd, endDate: ed, days };
    m.close();
    if (p) { actions.updateProgram(p.id, meta); toast('Program updated.'); return; }
    const program = { id: uid('prog'), ...meta, source: 'custom', createdAt: Date.now() };
    let workouts = [];
    if (fd.get('seed') === 'base') {
      const weeks = Math.max(1, Math.round((diffDays(sd, ed) + 1) / 7));
      const gen = generateProgram({ goal: meta.goalKind, experience: 'intermediate', weeklyKm: Number(fd.get('weeklyKm')) || 20, fivekPace: (parseDuration(fd.get('fivek')) || 1650) / 5, days, startDate: sd, weeks });
      workouts = gen.workouts.filter(w => w.date <= ed).map(w => ({ ...w, programId: program.id }));
    }
    actions.addProgram(program, workouts);
    st.open = program.id; refresh();
    toast(`Program created${workouts.length ? ` with ${workouts.filter(w => w.typeId !== 'rest').length} workouts` : ''}. Click any day to customise it.`, 'scroll');
  });
}
on('pnew', () => programMeta(null));

// ---------- AI coach ----------
function coachForm(goal) {
  const all = W().runs, recent = inRange(all, addDays(today(), -42), today()), t = totals(recent);
  const wkKm = t.km / 6;
  const b5 = W().best['5k'];
  return `<form id="cf" class="fgrid">
    <label class="field"><span>Goal</span><select name="goal">${GOALS.map(g => `<option value="${g.id}" ${g.id === goal ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select></label>
    <label class="field"><span>Experience</span><select name="experience"><option value="beginner">Beginner (under 1 year)</option><option value="intermediate" selected>Intermediate</option><option value="advanced">Advanced</option></select></label>
    <label class="field"><span>Weeks</span><input type="number" name="weeks" min="4" max="24" value="${goalById(goal).weeks}"></label>
    <label class="field"><span>Current km per week</span><input type="number" name="weeklyKm" min="0" value="${Math.round(wkKm)}"><small>Your last 6 weeks: ${fmtKm(wkKm)} km/wk</small></label>
    <label class="field"><span>Longest recent run (km)</span><input type="number" name="longestKm" min="0" step="0.5" value="${Math.round(t.longest)}"></label>
    <label class="field"><span>Recent 5K time</span><input type="text" name="fivek" value="${b5 ? fmtDur(b5) : '27:00'}"><small>${b5 ? 'Pre-filled from your best' : 'Estimate is fine'}</small></label>
    <label class="field"><span>Start date</span><input type="date" name="startDate" value="${addDays(weekStart(today()), 7)}"></label>
    <label class="field s2"><span>Your target</span><input type="text" name="goalText" placeholder="e.g. Finish my first half marathon feeling strong"></label>
    <div class="field s3"><span>Available training days</span><div class="daypick">${DOW.map((d, i) => `<label><input type="checkbox" name="days" value="${i}" ${[1, 3, 5, 6].includes(i) ? 'checked' : ''}><span>${d}</span></label>`).join('')}</div><span class="msg"></span></div>
    <label class="field s3"><span>Recent running history</span><textarea name="history" placeholder="e.g. Three runs a week for a year, a 10K race in the spring">${esc(`${recent.length} runs in the last 6 weeks, ${fmtKm(t.km)} km total, average pace ${fmtPace(t.avgPace)}/km.`)}</textarea></label>
    <div class="field s3"><span>Preferred workout types</span><div class="row wrap">${['tempo', 'intervals', 'hill-repeats', 'fartlek', 'trail', 'treadmill'].map(id => `<label class="chk" style="padding:0 10px;border:1px solid var(--line2);border-radius:10px"><input type="checkbox" name="pref" value="${id}">${esc(TYPES.find(t => t.id === id).name)}</label>`).join('')}</div></div>
  </form>`;
}

function previewHTML(input, res) {
  const msg = coachMessage(input, res);
  const ws = res.program.summary.weeks;
  const max = Math.max(...ws.map(w => w.km));
  const firstWeek = res.workouts.filter(w => w.date < addDays(weekStart(input.startDate), 7));
  return `<div class="chatlog">
    <div class="bubble me">${esc(input.goalText || goalById(input.goal).name)}. ${esc(input.history || '')} I can run on ${input.days.map(d => DOW[d]).join(', ')}.</div>
    <div class="bubble ai">${msg.map(p => `<p>${esc(p)}</p>`).join('')}</div>
    <div class="bubble ai" style="max-width:100%;width:100%"><b>Weekly volume</b>
      <div class="hbars" style="margin-top:10px">${ws.map(w => `<div class="hbar"><span class="nw">Week ${w.week} <span class="note">${w.note}</span></span>${progress(w.km / max, { color: w.note === 'Taper' ? '#4b9dff' : w.note === 'Cutback' ? '#9089a3' : '' })}<span class="v">${fmtKm(w.km, 0)} km</span></div>`).join('')}</div>
      <b style="display:block;margin-top:14px">Week 1</b>
      <div class="list">${firstWeek.map(w => `<div class="lrow" style="cursor:default;grid-template-columns:70px minmax(0,1fr) auto"><span class="note">${fmtDate(w.date, 'day')}</span><span>${typeChip(w.typeId)} <span class="ink2" style="font-size:13px">${esc(w.title)}</span></span><span class="note nw">${w.distance ? fmtKm(w.distance) + ' km' : ''}${w.targetPace ? ' · ' + fmtPace(w.targetPace) : ''}</span></div>`).join('')}</div>
    </div></div>`;
}

on('coach', el => {
  const goal = el.dataset.goal || '10k';
  let input = null, res = null;
  const m = modal({ title: 'AI training coach', icon: 'wand', size: 'wide', body: `<div class="bubble ai" style="margin-bottom:16px">Tell me where you are and where you want to go. I will build a plan with sensible progression, recovery and a taper. Everything stays editable afterwards.</div>${coachForm(goal)}`,
    foot: `<span class="note" style="margin-right:auto">Simulated coach: plans are generated by built-in training rules, not a live AI service.</span><button class="btn ghost" data-close>Cancel</button><button class="btn gold" data-gen>${icon('wand', 18)} Generate plan</button>` });
  const foot = m.el.querySelector('.modal-f');
  const gen = () => {
    const f = m.el.querySelector('#cf'), fd = new FormData(f);
    const days = fd.getAll('days').map(Number);
    const dm = f.querySelector('[name=days]').closest('.field');
    if (days.length < 2) { dm.classList.add('err'); dm.querySelector('.msg').textContent = 'Pick at least two days so there is room for recovery.'; return; }
    const sd = fd.get('startDate');
    if (!isValidDate(sd)) return toast('Pick a valid start date.', 'x');
    input = { goal: fd.get('goal'), experience: fd.get('experience'), weeks: Number(fd.get('weeks')) || goalById(fd.get('goal')).weeks, weeklyKm: Number(fd.get('weeklyKm')) || 0, longestKm: Number(fd.get('longestKm')) || 0, fivekPace: (parseDuration(fd.get('fivek')) || 1620) / 5, days, startDate: sd, goalText: String(fd.get('goalText')).trim(), history: String(fd.get('history')).trim(), preferred: fd.getAll('pref') };
    input.name = `${goalById(input.goal).name} · ${input.weeks} weeks`;
    m.set(`<div class="chatlog"><div class="bubble ai"><span class="typing"><i></i><i></i><i></i></span> Analysing your history and building your plan…</div></div>`);
    foot.innerHTML = '';
    setTimeout(() => {
      res = generateProgram(input);
      if (input.goalText) res.program.goal = input.goalText;
      m.set(previewHTML(input, res));
      foot.innerHTML = `<button class="btn ghost" data-back>${icon('left', 16)} Change inputs</button><span class="sp"></span><button class="btn" data-regen>${icon('reset', 16)} Regenerate</button><button class="btn gold" data-adopt>${icon('check', 18)} Adopt plan</button>`;
      foot.querySelector('[data-back]').addEventListener('click', () => { m.set(coachForm(input.goal)); foot.innerHTML = `<button class="btn ghost" data-close>Cancel</button><button class="btn gold" data-gen>${icon('wand', 18)} Generate plan</button>`; foot.querySelector('[data-gen]').addEventListener('click', gen); foot.querySelector('[data-close]').addEventListener('click', () => m.close()); });
      foot.querySelector('[data-regen]').addEventListener('click', () => { input.variant = (input.variant || 0) + 1; res = generateProgram(input); if (input.goalText) res.program.goal = input.goalText; m.set(previewHTML(input, res)); toast('Plan regenerated with fresh session variety.', 'reset'); });
      foot.querySelector('[data-adopt]').addEventListener('click', () => { actions.addProgram(res.program, res.workouts); m.close(); st.open = res.program.id; location.hash = 'programs'; refresh(); toast(`${esc(res.program.name)} added to your calendar.`, 'scroll'); });
    }, 1100);
  };
  m.el.querySelector('[data-gen]').addEventListener('click', gen);
});
export { showPlanItem };
