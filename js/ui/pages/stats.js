import { esc, fmtKm, fmtDur, fmtPace, fmtHours, fmtInt, fmtDate, today, addDays, weekStart, monthStart, addMonths, monthEnd, diffDays, isValidDate, sum, MONTHS } from '../../util.js';
import { icon } from '../../art/icons.js';
import { S, W } from '../../store.js';
import { on, onChangeAct, refresh } from '../core.js';
import { plaque, progress, typeChip } from '../components.js';
import { barChart, paceLine } from '../charts.js';
import { totals, inRange, series, byCategory, byType, weekly, monthly } from '../../stats.js';
import { PR_KEYS } from '../../engine.js';
import { typeById } from '../../data/workouts.js';
import { goalProgress } from './dashboard.js';

export const title = 'Statistics';
const st = { period: 'year', anchor: today(), from: addDays(today(), -89), to: today(), prKey: '5k' };

function range() {
  const a = st.anchor;
  if (st.period === 'week') { const s = weekStart(a); return [s, addDays(s, 6), `Week of ${fmtDate(s)}`]; }
  if (st.period === 'month') { const s = monthStart(a); return [s, monthEnd(s), fmtDate(s, 'month')]; }
  if (st.period === 'year') { const y = a.slice(0, 4); return [`${y}-01-01`, `${y}-12-31`, y]; }
  if (st.period === 'all') { const f = W().runs[0]?.date || today(); return [f, today(), 'All time']; }
  return [st.from, st.to, `${fmtDate(st.from)} – ${fmtDate(st.to)}`];
}

export function render() {
  const w = W();
  const [from, to, label] = range();
  const toC = to > today() ? today() : to;
  const rs = inRange(w.runs, from, to), t = totals(rs);
  const prev = (() => { const span = diffDays(from, toC) + 1; return totals(inRange(w.runs, addDays(from, -span), addDays(from, -1))); })();
  const cmp = (a, b, f = x => fmtKm(x)) => st.period === 'all' ? '' : `${a >= b ? '<span class="up">▲' : '<span class="dn">▼'} ${f(Math.abs(a - b))}</span> vs previous`;
  const cats = byCategory(rs), maxCat = Math.max(1, ...cats.map(c => c.n));
  const types = byType(rs).slice(0, 10), maxT = Math.max(1, ...types.map(x => x.n));
  const count = ids => rs.filter(r => ids.includes(r.typeId)).length;
  const prRows = PR_KEYS.map(p => { const v = w.best[p.key], rid = w.bestRun[p.key], run = rid && w.runs.find(r => r.id === rid); return `<tr ${run ? `class="click" data-act="run" data-id="${rid}"` : ''}><td><b>${p.label}</b></td><td class="n">${v ? fmtDur(v) : '–'}</td><td class="n">${v ? fmtPace(v / p.km) + '/km' : '–'}</td><td class="n hs">${run ? fmtDate(run.date) : '–'}</td><td class="hs">${run ? typeChip(run.typeId) : '<span class="mute">Not yet run</span>'}</td></tr>`; }).join('');
  const longest = [...w.runs].sort((a, b) => b.distance - a.distance)[0];
  const climb = [...w.runs].sort((a, b) => (b.elevation || 0) - (a.elevation || 0))[0];
  const fastestLong = [...w.runs].filter(r => r.distance >= 10).sort((a, b) => a.duration / a.distance - b.duration / b.distance)[0];
  const hist = w.prHistory.filter(h => h.key === st.prKey);
  const wk8 = weekly(w.runs, 8).reverse(), mo6 = monthly(w.runs, 6).reverse();
  // consistency heatmap, last 53 weeks
  const hs = weekStart(addDays(today(), -364)), dayKm = {};
  w.runs.forEach(r => (dayKm[r.date] = (dayKm[r.date] || 0) + r.distance));
  const cells = [];
  for (let d = hs; d <= today(); d = addDays(d, 1)) { const k = dayKm[d] || 0; cells.push(`<i data-l="${k === 0 ? 0 : k < 5 ? 1 : k < 10 ? 2 : k < 16 ? 3 : 4}" data-tip="${fmtDate(d)}: ${k ? fmtKm(k) + ' km' : 'rest'}"></i>`); }

  return `<div class="page-head"><div><h1>Statistics</h1><p>Calculated live from every run in your log. Change the period to re-cut every figure on this page.</p></div></div>
  <div class="card" style="margin-bottom:16px"><div class="row wrap" style="gap:10px">
    <div class="tabs">${['week', 'month', 'year', 'all', 'custom'].map(p => `<button class="${st.period === p ? 'on' : ''}" data-act="speriod" data-p="${p}">${p === 'all' ? 'All time' : p[0].toUpperCase() + p.slice(1)}</button>`).join('')}</div>
    ${['week', 'month', 'year'].includes(st.period) ? `<button class="btn icon" data-act="snav" data-d="-1" aria-label="Previous">${icon('left')}</button><button class="btn icon" data-act="snav" data-d="1" aria-label="Next" ${to >= today() ? 'disabled' : ''}>${icon('right')}</button>` : ''}
    ${st.period === 'custom' ? `<label class="field"><span>From</span><input type="date" value="${st.from}" data-change="srange" data-k="from"></label><label class="field"><span>To</span><input type="date" value="${st.to}" data-change="srange" data-k="to"></label>` : ''}
    <h2 style="margin-left:6px">${esc(label)}</h2></div></div>

  <section class="plaques" style="margin-bottom:16px">
    ${plaque('Distance', fmtKm(t.km), 'km', cmp(t.km, prev.km, x => fmtKm(x) + ' km'), 'road')}
    ${plaque('Runs', t.n, '', cmp(t.n, prev.n, x => x), 'run')}
    ${plaque('Running time', fmtHours(t.time), '', cmp(t.time, prev.time, x => fmtDur(x, true)), 'clock')}
    ${plaque('Average pace', fmtPace(t.avgPace), '/km', st.period === 'all' || !prev.avgPace ? '' : `${t.avgPace <= prev.avgPace ? '<span class="up">▲ ' : '<span class="dn">▼ '}${fmtPace(Math.abs(t.avgPace - prev.avgPace)).replace(/^0:/, '')}s</span> vs previous`, 'gauge')}
    ${plaque('Longest run', fmtKm(t.longest), 'km', '', 'trend')}
    ${plaque('Fastest pace', fmtPace(t.fastest), '/km', 'Any run of 1 km+', 'bolt')}
    ${plaque('Average distance', fmtKm(t.avgDist), 'km', '', 'mix')}
    ${plaque('Elevation', fmtInt(t.elev), 'm', '', 'mountain')}
  </section>

  <section class="grid g2" style="margin-bottom:16px">
    <div class="card"><div class="card-h"><h3>${icon('chart', 18)} Distance</h3><span class="note" id="s-bucket"></span></div><div class="fig tall"><svg id="s-dist"></svg></div></div>
    <div class="card"><div class="card-h"><h3>${icon('gauge', 18)} Average pace trend</h3><span class="note">Lower is faster</span></div><div class="fig tall"><svg id="s-pace"></svg></div></div>
  </section>

  <section class="grid g2" style="margin-bottom:16px">
    <div class="card"><div class="card-h"><h3>${icon('stopwatch', 18)} Personal records</h3><span class="note">Best efforts, all time</span></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Distance</th><th class="n">Time</th><th class="n">Pace</th><th class="n hs">Date</th><th class="hs">Run</th></tr></thead><tbody>${prRows}
      <tr ${longest ? `class="click" data-act="run" data-id="${longest.id}"` : ''}><td><b>Longest run</b></td><td class="n">${longest ? fmtKm(longest.distance, 2) + ' km' : '–'}</td><td class="n">${longest ? fmtPace(longest.duration / longest.distance) + '/km' : ''}</td><td class="n hs">${longest ? fmtDate(longest.date) : ''}</td><td class="hs">${longest ? typeChip(longest.typeId) : ''}</td></tr>
      <tr ${fastestLong ? `class="click" data-act="run" data-id="${fastestLong.id}"` : ''}><td><b>Fastest 10 km+ run</b></td><td class="n">${fastestLong ? fmtDur(fastestLong.duration) : '–'}</td><td class="n">${fastestLong ? fmtPace(fastestLong.duration / fastestLong.distance) + '/km' : ''}</td><td class="n hs">${fastestLong ? fmtDate(fastestLong.date) : ''}</td><td class="hs">${fastestLong ? fmtKm(fastestLong.distance) + ' km' : ''}</td></tr>
      <tr ${climb ? `class="click" data-act="run" data-id="${climb.id}"` : ''}><td><b>Most climbing</b></td><td class="n">${climb ? fmtInt(climb.elevation || 0) + ' m' : '–'}</td><td class="n">${climb ? fmtKm(climb.distance) + ' km' : ''}</td><td class="n hs">${climb ? fmtDate(climb.date) : ''}</td><td class="hs">${climb ? typeChip(climb.typeId) : ''}</td></tr>
      </tbody></table></div>
      <p class="note" style="margin-top:8px">Best efforts are estimated from the average pace of any run at least that long, and from 1 km+ segments for the 1K.</p></div>
    <div class="card"><div class="card-h"><h3>${icon('trend', 18)} Record progression</h3><div class="tabs">${PR_KEYS.map(p => `<button class="${st.prKey === p.key ? 'on' : ''}" data-act="sprk" data-k="${p.key}">${p.label === 'Half marathon' ? 'Half' : p.label}</button>`).join('')}</div></div>
      ${hist.length ? `<div class="list">${[...hist].reverse().slice(0, 8).map((h, i, arr) => `<button class="lrow" data-act="run" data-id="${h.runId}" style="grid-template-columns:auto minmax(0,1fr) auto"><span class="pill" style="${h.first ? '' : 'color:#f6d995;border-color:#8a6a2a'}">${h.first ? 'First' : 'PR'}</span><span><span class="t">${fmtDur(h.time)}</span><span class="d"> · ${fmtPace(h.time / PR_KEYS.find(p => p.key === h.key).km)}/km</span></span><span class="note">${fmtDate(h.date)}</span></button>`).join('')}</div>` : '<p class="mute">No efforts at this distance yet.</p>'}
    </div>
  </section>

  <section class="grid g2" style="margin-bottom:16px">
    <div class="card"><div class="card-h"><h3>${icon('mix', 18)} Workout distribution</h3><span class="note">${esc(label)} · runs per category</span></div>
      <div class="hbars">${cats.map(c => `<div class="hbar"><span class="tchip" style="--c:${c.color}">${esc(c.short)}</span>${progress(c.n / maxCat, { color: c.color })}<span class="v">${c.n} <span class="note">· ${fmtKm(c.km, 0)} km</span></span></div>`).join('') || '<p class="mute">No runs in this period.</p>'}</div>
      <div class="kv" style="margin-top:16px"><div><b>${count(['easy', 'conversational', 'aerobic'])}</b><span>Easy runs</span></div><div><b>${count(['long', 'progression-long', 'endurance'])}</b><span>Long runs</span></div><div><b>${count(['tempo', 'threshold', 'cruise', 'sustained-tempo'])}</b><span>Tempo sessions</span></div><div><b>${count(['intervals', 'track-intervals', 'repetitions', 'ladder', 'pyramid'])}</b><span>Interval sessions</span></div><div><b>${count(['recovery', 'recovery-jog'])}</b><span>Recovery runs</span></div><div><b>${count(['hill-repeats'])}</b><span>Hill sessions</span></div></div></div>
    <div class="card"><div class="card-h"><h3>${icon('star', 18)} Most-run workout types</h3></div>
      <div class="hbars">${types.map(x => `<div class="hbar"><span>${typeChip(x.typeId)}</span>${progress(x.n / maxT, { color: '#6a5aa0' })}<span class="v">${x.n}</span></div>`).join('') || '<p class="mute">No runs in this period.</p>'}</div></div>
  </section>

  <section class="card" style="margin-bottom:16px"><div class="card-h"><h3>${icon('calendar', 18)} Consistency, last 12 months</h3><span class="legend"><span><i style="background:#1f1c2c"></i>Rest</span><span><i style="background:#4a3a1c"></i>&lt;5 km</span><span><i style="background:#7d5f22"></i>5–10</span><span><i style="background:#c0922f"></i>10–16</span><span><i style="background:#f6d995"></i>16+</span></span></div>
    <div class="heat">${cells.join('')}</div><p class="note" style="margin-top:8px">Best day streak ${w.m.maxStreak} · best weekly oath ${w.m.maxWeekStreak} weeks in a row with 3+ runs · ${w.m.restHonored} planned rest days honoured.</p></section>

  <section class="grid g2">
    <div class="card"><div class="card-h"><h3>Weekly summary</h3></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Week</th><th class="n">Km</th><th class="n">Runs</th><th class="n hs">Time</th><th class="n">Pace</th></tr></thead><tbody>
      ${wk8.map(x => `<tr><td class="nw">${fmtDate(x.start, 'day')}</td><td class="n">${fmtKm(x.km)}</td><td class="n">${x.n}</td><td class="n hs">${fmtDur(x.time, true)}</td><td class="n">${x.km ? fmtPace(x.time / x.km) : '–'}</td></tr>`).join('')}</tbody></table></div></div>
    <div class="card"><div class="card-h"><h3>Monthly summary & goals</h3><a href="#profile">Edit goals</a></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Month</th><th class="n">Km</th><th class="n">Runs</th><th class="n hs">Time</th><th class="n">Pace</th></tr></thead><tbody>
      ${mo6.map(x => `<tr><td class="nw">${fmtDate(x.start, 'month')}</td><td class="n">${fmtKm(x.km)}</td><td class="n">${x.n}</td><td class="n hs">${fmtDur(x.time, true)}</td><td class="n">${x.km ? fmtPace(x.pace) : '–'}</td></tr>`).join('')}</tbody></table></div>
      <div style="margin-top:14px">${S().profile.goals.map(g => { const gp = goalProgress(g); return `<div style="margin-bottom:10px"><div class="row" style="justify-content:space-between;font-size:13.5px"><b>${esc(g.label)}</b><span class="note">${gp.text}</span></div>${progress(gp.pct, { cls: 'thin', color: gp.done ? '#3fd17f' : '' })}</div>`; }).join('')}</div></div>
  </section>`;
}

export function after(root) {
  const w = W();
  const [from, to] = range();
  const sr = series(w.runs, from, to > today() ? today() : to);
  root.querySelector('#s-bucket').textContent = { day: 'Per day', week: 'Per week', month: 'Per month' }[sr.kind];
  const lab = x => sr.kind === 'month' ? x.label : sr.kind === 'week' ? fmtDate(x.start, 'day').split(' ').slice(1).join(' ') : x.label;
  barChart(root.querySelector('#s-dist'), sr.data.map((x, i) => ({ label: lab(x), value: x.km, hi: i === sr.data.length - 1, tip: `${sr.kind === 'day' ? fmtDate(x.start, 'day') : sr.kind === 'week' ? 'Week of ' + fmtDate(x.start) : fmtDate(x.start, 'month')}<br><b>${fmtKm(x.km)} km</b> · ${x.n} runs` })), { unit: 'km', color: '#e2b65c', dim: '#7d6430' });
  // pace trend: monthly across all time if period is long, weekly otherwise
  const span = diffDays(from, to);
  const pts = span > 120 || st.period === 'all' ? monthly(w.runs, Math.max(3, Math.min(18, Math.round(diffDays(w.runs[0]?.date || today(), today()) / 30.4) + 1)), to > today() ? today() : to).filter(m => m.end >= (st.period === 'all' ? '0' : from))
    : weekly(w.runs, Math.max(4, Math.ceil(span / 7) + 4), to > today() ? today() : to);
  paceLine(root.querySelector('#s-pace'), pts.map(p => ({ label: p.label || fmtDate(p.start, 'day'), value: p.km ? p.time / p.km : 0, tip: `${p.pace !== undefined ? fmtDate(p.start, 'month') : 'Week of ' + fmtDate(p.start)}<br><b>${p.km ? fmtPace(p.time / p.km) : '–'}/km</b> over ${fmtKm(p.km)} km` })), { fmt: v => fmtPace(v) });
}

on('speriod', el => { st.period = el.dataset.p; st.anchor = today(); refresh(); });
on('snav', el => { const d = +el.dataset.d; st.anchor = st.period === 'week' ? addDays(st.anchor, 7 * d) : st.period === 'month' ? addMonths(monthStart(st.anchor), d) : `${Number(st.anchor.slice(0, 4)) + d}-06-01`; if (st.anchor > today()) st.anchor = today(); refresh(); });
on('sprk', el => { st.prKey = el.dataset.k; refresh(); });
onChangeAct('srange', el => { if (isValidDate(el.value)) { st[el.dataset.k] = el.value; if (st.from > st.to) [st.from, st.to] = [st.to, st.from]; refresh(); } });
export { MONTHS, sum, typeById };
