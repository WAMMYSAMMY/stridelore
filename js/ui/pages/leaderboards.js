import { esc, fmtKm, fmtInt, fmtHours, today, weekStart, monthStart, fmtDate, sum } from '../../util.js';
import { icon } from '../../art/icons.js';
import { S, W, friendData } from '../../store.js';
import { on, refresh } from '../core.js';
import { avatar } from '../components.js';
import { inRange } from '../../stats.js';

export const title = 'Leaderboards';
const st = { metric: 'km', period: 'week' };
const METRICS = { km: ['Distance', x => fmtKm(x) + ' km'], runs: ['Runs', x => fmtInt(x)], time: ['Time', x => fmtHours(x)], xp: ['XP', x => fmtInt(x) + ' XP'] };
const PERIODS = { week: 'This week', month: 'This month', year: 'This year', all: 'All time' };

export function board(metric = st.metric, period = st.period) {
  const T = today();
  const from = period === 'week' ? weekStart(T) : period === 'month' ? monthStart(T) : period === 'year' ? T.slice(0, 4) + '-01-01' : '0000';
  const people = [{ id: 'me', p: S().profile, w: W(), runs: W().runs }, ...S().friends.map(id => { const f = friendData(id); return { id, p: f.persona, w: f.world, runs: f.runs }; })];
  const val = x => {
    if (metric === 'xp') return period === 'all' ? x.w.xp : sum(x.w.xpLog.filter(e => e.date >= from && e.date <= T), e => e.xp);
    const rs = inRange(x.runs, from === '0000' ? '' : from, T);
    return metric === 'km' ? sum(rs, r => r.distance) : metric === 'runs' ? rs.length : sum(rs, r => r.duration);
  };
  return people.map(x => ({ ...x, v: val(x) })).sort((a, b) => b.v - a.v);
}

export function render() {
  const b = board(), [mName, fmt] = METRICS[st.metric];
  const meIdx = b.findIndex(x => x.id === 'me');
  const pod = [b[1], b[0], b[2]].filter(Boolean);
  return `<div class="page-head"><div><h1>Leaderboards</h1><p>You and your fellowship, ranked from everyone's logged runs. ${PERIODS[st.period]} you are <b style="color:var(--gold2)">#${meIdx + 1} of ${b.length}</b> for ${mName.toLowerCase()}.</p></div></div>
  <div class="row wrap" style="gap:10px;margin-bottom:18px"><div class="tabs">${Object.entries(METRICS).map(([k, [n]]) => `<button class="${st.metric === k ? 'on' : ''}" data-act="lbm" data-k="${k}">${n}</button>`).join('')}</div>
  <div class="tabs">${Object.entries(PERIODS).map(([k, n]) => `<button class="${st.period === k ? 'on' : ''}" data-act="lbp" data-k="${k}">${n}</button>`).join('')}</div></div>
  <div class="lb-pod">${pod.map(x => { const r = b.indexOf(x) + 1; return `<div class="p p${r}"><span class="rank">${r === 1 ? icon('crown', 26) : '#' + r}</span>${avatar(x.p, r === 1 ? 72 : 56, x.w.level)}<b style="margin-top:6px">${esc(x.id === 'me' ? 'You' : x.p.name)}</b><span class="val">${fmt(x.v)}</span></div>`; }).join('')}</div>
  <div class="card" style="padding:6px 8px"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>Runner</th><th class="n">${mName}</th><th class="n hs">Level</th><th class="n hs">Gap to leader</th></tr></thead><tbody>
  ${b.map((x, i) => `<tr class="${x.id === 'me' ? 'me' : 'click'}" ${x.id === 'me' ? '' : `data-act="lbgo" data-id="${x.id}"`}><td><b>${i + 1}</b></td><td><span class="row">${avatar(x.p, 34, null)}<span><b>${esc(x.id === 'me' ? x.p.name + ' (you)' : x.p.name)}</b><span class="note" style="display:block">${esc(x.w.title)}</span></span></span></td><td class="n"><b>${fmt(x.v)}</b></td><td class="n hs">${x.w.level}</td><td class="n hs">${i ? '−' + fmt(b[0].v - x.v) : '–'}</td></tr>`).join('')}
  </tbody></table></div></div>
  <p class="note" style="margin-top:10px">Weeks start on Monday. Add more friends to grow the board.</p>`;
}
on('lbm', el => { st.metric = el.dataset.k; refresh(); });
on('lbp', el => { st.period = el.dataset.k; refresh(); });
on('lbgo', el => (location.hash = 'friend-' + el.dataset.id));
export { fmtDate };
