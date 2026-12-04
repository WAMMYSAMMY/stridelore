// Challenge definitions are generated from the calendar so they roll over by themselves.
import { today, weekStart, addDays, monthStart, monthEnd, addMonths, fmtDate, MONTHS } from './util.js';

const SEASON = m => (m === 11 || m <= 1 ? 0 : m <= 4 ? 1 : m <= 7 ? 2 : 3);
export const EVENTS = [
  { name: 'Frostfall Vigil', color: '#8fd3ff', icon: 'moon', blurb: 'The Frost Season festival. Lanterns burn on every path.' },
  { name: 'Bloomrun Rite', color: '#f08cb8', icon: 'leaf', blurb: 'Spring rite of renewal across Mossdeep Hollow.' },
  { name: 'Solstice Blaze', color: '#ffb43a', icon: 'sun', blurb: 'Midsummer fires on the Ashen Expanse.' },
  { name: 'Harvest Moon Trials', color: '#d9692a', icon: 'moon', blurb: 'Autumn trials beneath the great orange moon.' },
];

export function buildChallenges(state) {
  const T = today();
  const defs = [];
  const friends = state.friends || [];
  const opp = i => friends.length ? friends[i % friends.length] : null;
  const wk = weekStart(T);
  // weekly: current + 6 past
  for (let i = 0; i <= 6; i++) {
    const s = addDays(wk, -7 * i), e = addDays(s, 6), past = i > 0;
    defs.push({ id: `wk20-${s}`, kind: 'personal', title: 'Twenty-League Week', desc: 'Run 20 km between Monday and Sunday.', metric: 'km', target: 20, start: s, end: e, xp: 100, icon: 'road', color: '#3d8ef0', reward: '100 XP', defaultJoin: true, past });
    defs.push({ id: `wk3-${s}`, kind: 'personal', title: 'Three Oaths', desc: 'Complete three runs this week, any distance.', metric: 'runs', target: 3, start: s, end: e, xp: 60, icon: 'repeat', color: '#2fb36f', reward: '60 XP', defaultJoin: true, past });
    const o = opp(i);
    if (o && i <= 3) defs.push({ id: `duel-${s}`, kind: 'friend', title: 'Weekly duel', desc: 'Out-distance your rival between Monday and Sunday.', metric: 'duel', measure: 'km', opponent: o, start: s, end: e, xp: 120, icon: 'swords', color: '#e5533f', reward: '120 XP', defaultJoin: true, past });
  }
  if (friends.length) defs.push({ id: `mostruns-${wk}`, kind: 'friend', title: 'Most Runs Wins', desc: 'Log more runs than every friend this week.', metric: 'league', measure: 'runs', top: 1, start: wk, end: addDays(wk, 6), xp: 100, icon: 'podium', color: '#d98a1c', reward: '100 XP', defaultJoin: false });
  // monthly: current + 3 past
  for (let i = 0; i <= 3; i++) {
    const s = addMonths(monthStart(T), -i), e = monthEnd(s), past = i > 0, mName = MONTHS[Number(s.slice(5, 7)) - 1];
    defs.push({ id: `m100-${s.slice(0, 7)}`, kind: 'personal', title: `The Hundred-League Moon · ${mName}`, desc: 'Accumulate 100 km within the month.', metric: 'km', target: 100, start: s, end: e, xp: 250, icon: 'moon', color: '#9b62f0', reward: '250 XP', defaultJoin: true, past });
    defs.push({ id: `m5t-${s.slice(0, 7)}`, kind: 'personal', title: `Five Disciplines · ${mName}`, desc: 'Log five different workout types this month.', metric: 'types', target: 5, start: s, end: e, xp: 150, icon: 'mix', color: '#1fb0a4', reward: '150 XP', defaultJoin: true, past });
    if (friends.length) defs.push({ id: `league-${s.slice(0, 7)}`, kind: 'friend', title: `Moon League · ${mName}`, desc: 'Finish in the top 3 of your friends for distance this month.', metric: 'league', measure: 'km', top: 3, start: s, end: e, xp: 200, icon: 'podium', color: '#b8920c', reward: '200 XP', defaultJoin: true, past });
    const ev = EVENTS[SEASON(Number(s.slice(5, 7)) - 1)];
    if (i <= 2) {
      defs.push({ id: `ev-${s.slice(0, 7)}`, kind: 'event', title: `${ev.name} · ${mName}`, desc: `${ev.blurb} Run 60 km during the festival month.`, metric: 'km', target: 60, start: s, end: e, xp: 400, icon: ev.icon, color: ev.color, reward: '400 XP + Festival Hero trophy', defaultJoin: true, past });
      defs.push({ id: `evl-${s.slice(0, 7)}`, kind: 'event', title: `${ev.name}: Long Night`, desc: 'Complete two runs of 10 km or more during the festival.', metric: 'long', minKm: 10, target: 2, start: s, end: e, xp: 150, icon: 'road', color: ev.color, reward: '150 XP', defaultJoin: true, past });
    }
  }
  // Never invent history: windows that ended before the account existed are not shown or scored.
  const since = state.meta?.created || state.profile?.since || '0000';
  return defs.filter(d => d.end >= since).map(def => ({ def, joined: state.challengeJoins?.[def.id] ?? def.defaultJoin }));
}
export const windowLabel = d => `${fmtDate(d.start, 'day')} – ${fmtDate(d.end, 'day')}`;
