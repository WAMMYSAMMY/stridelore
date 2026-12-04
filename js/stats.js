// Pure statistics over a list of runs.
import { sum, addDays, weekStart, monthStart, addMonths, diffDays, fmtDate, MONTHS, today } from './util.js';
import { typeById, catById, CATEGORIES } from './data/workouts.js';

export const inRange = (runs, from, to) => runs.filter(r => (!from || r.date >= from) && (!to || r.date <= to));
export function totals(runs) {
  const km = sum(runs, r => r.distance), time = sum(runs, r => r.duration);
  const real = runs.filter(r => r.distance >= 1);
  return {
    km, time, n: runs.length, avgPace: km ? time / km : 0, longest: runs.reduce((a, r) => Math.max(a, r.distance), 0),
    fastest: real.length ? Math.min(...real.map(r => r.duration / r.distance)) : 0, avgDist: runs.length ? km / runs.length : 0,
    elev: sum(runs, r => r.elevation || 0),
  };
}
export function weekly(runs, count, end = today()) {
  const last = weekStart(end);
  return Array.from({ length: count }, (_, i) => {
    const s = addDays(last, -7 * (count - 1 - i)), e = addDays(s, 6);
    const rs = inRange(runs, s, e);
    return { start: s, end: e, km: sum(rs, r => r.distance), n: rs.length, time: sum(rs, r => r.duration), label: fmtDate(s, 'day').split(' ').slice(1).join(' ') };
  });
}
export function monthly(runs, count, end = today()) {
  const last = monthStart(end);
  return Array.from({ length: count }, (_, i) => {
    const s = addMonths(last, -(count - 1 - i)), e = addDays(addMonths(s, 1), -1);
    const rs = inRange(runs, s, e);
    const km = sum(rs, r => r.distance), time = sum(rs, r => r.duration);
    return { start: s, end: e, km, n: rs.length, time, pace: km ? time / km : 0, label: MONTHS[Number(s.slice(5, 7)) - 1].slice(0, 3) + (count > 12 ? ' ' + s.slice(2, 4) : '') };
  });
}
export function daily(runs, from, to) {
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const rs = runs.filter(r => r.date === d);
    out.push({ start: d, km: sum(rs, r => r.distance), n: rs.length, time: sum(rs, r => r.duration), label: String(Number(d.slice(8))) });
  }
  return out;
}
/** Choose a sensible bucket size for an arbitrary range */
export function series(runs, from, to) {
  const span = diffDays(from, to);
  if (span <= 45) return { kind: 'day', data: daily(runs, from, to) };
  if (span <= 200) { const n = Math.ceil(span / 7) + 1; return { kind: 'week', data: weekly(runs, n, to).filter(w => w.end >= from) }; }
  const months = Math.round(span / 30.4) + 1;
  return { kind: 'month', data: monthly(runs, months, to).filter(m => m.end >= from) };
}
export function byCategory(runs) {
  return CATEGORIES.map(c => {
    const rs = runs.filter(r => typeById(r.typeId).cat === c.id);
    return { ...c, n: rs.length, km: sum(rs, r => r.distance) };
  }).filter(c => c.n);
}
export function byType(runs) {
  const m = new Map();
  for (const r of runs) { const e = m.get(r.typeId) || { typeId: r.typeId, n: 0, km: 0 }; e.n++; e.km += r.distance; m.set(r.typeId, e); }
  return [...m.values()].sort((a, b) => b.n - a.n);
}
export const favouriteType = runs => byType(runs)[0]?.typeId;
export { catById };
