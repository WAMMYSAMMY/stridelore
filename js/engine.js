// The Chronicle engine. Every reward is DERIVED by replaying runs in date order,
// so edits and deletions can never duplicate or orphan a reward.
import { ACHIEVEMENTS, achProgress, levelFor, xpForLevel, titleFor, TITLES } from './data/achievements.js';
import { collectibleFor, specialsFor, special, SPECIALS, rarityIdx, TIERS } from './data/realms.js';
import { typeById } from './data/workouts.js';
import { addDays, diffDays, weekStart, today as todayStr } from './util.js';

export const PR_KEYS = [
  { key: '1k', label: '1K', km: 1 }, { key: '5k', label: '5K', km: 5 }, { key: '10k', label: '10K', km: 10 },
  { key: 'hm', label: 'Half marathon', km: 21.0975 }, { key: 'm', label: 'Marathon', km: 42.195 },
];
const SEASONAL = ['frostmane', 'bloomhart', 'sunscale', 'emberleaf'];

export function sortRuns(runs) {
  return [...runs].sort((a, b) => a.date.localeCompare(b.date) || (a.time || '12:00').localeCompare(b.time || '12:00') || (a.createdAt || 0) - (b.createdAt || 0));
}

function distXp(km) {
  const a = Math.min(km, 10), b = Math.max(0, Math.min(km, 21.0975) - 10), c = Math.max(0, km - 21.0975);
  return Math.round(a * 8 + b * 5 + c * 3);
}

function bestEfforts(run) {
  const out = {};
  for (const p of PR_KEYS) if (run.distance >= p.km * 0.995) out[p.key] = run.duration * p.km / run.distance;
  for (const s of run.segments || []) {
    if (s.distance >= 0.995 && s.duration > 0) {
      const t = s.duration / s.distance;
      if (!out['1k'] || t < out['1k']) out['1k'] = t;
    }
  }
  return out;
}

/**
 * @param data {runs, plan, programs, challenges:[{def, joined}], restDates?}
 * @param opts {today, duelResult(def) → {date} | null}
 */
export function computeWorld(data, opts = {}) {
  const T = opts.today || todayStr();
  const runs = sortRuns((data.runs || []).filter(r => r.date <= T));
  const plan = data.plan || [];
  const planById = new Map(plan.map(p => [p.id, p]));
  const runByPlan = new Map();
  for (const r of runs) if (r.planId && planById.has(r.planId) && !runByPlan.has(r.planId)) runByPlan.set(r.planId, r);

  // ---- events: program completions, challenge completions ----
  const eventsAfter = new Map(); const datedEvents = [];
  const addAfter = (runId, ev) => { if (!eventsAfter.has(runId)) eventsAfter.set(runId, []); eventsAfter.get(runId).push(ev); };
  const programStatus = {};
  for (const p of data.programs || []) {
    const ws = plan.filter(w => w.programId === p.id && w.typeId !== 'rest').sort((a, b) => a.date.localeCompare(b.date));
    const done = ws.filter(w => runByPlan.has(w.id));
    const past = ws.filter(w => w.date < T || runByPlan.has(w.id));
    const final = ws[ws.length - 1];
    const st = { total: ws.length, completed: done.length, missed: past.length - done.length, pct: ws.length ? done.length / ws.length : 0, done: false, date: null };
    if (final && runByPlan.has(final.id) && done.length / ws.length >= 0.75) {
      const r = runByPlan.get(final.id);
      st.done = true; st.date = r.date;
      addAfter(r.id, { type: 'program', program: p, date: r.date });
    }
    programStatus[p.id] = st;
  }
  const challengeStatus = {};
  for (const { def, joined } of data.challenges || []) {
    const inWin = runs.filter(r => r.date >= def.start && r.date <= def.end);
    let acc = 0, seen = new Set(), doneRun = null;
    const val = r => def.metric === 'km' ? r.distance : def.metric === 'runs' ? 1 : def.metric === 'long' ? (r.distance >= def.minKm ? 1 : 0) : 0;
    for (const r of inWin) {
      if (def.metric === 'types') seen.add(r.typeId); else acc += val(r);
      const cur = def.metric === 'types' ? seen.size : acc;
      if (!doneRun && ['km', 'runs', 'types', 'long'].includes(def.metric) && cur >= def.target - 1e-9) doneRun = r;
    }
    const progress = def.metric === 'types' ? seen.size : acc;
    const st = { progress, done: false, date: null, joined };
    if (doneRun) { st.done = true; st.date = doneRun.date; if (joined) addAfter(doneRun.id, { type: 'challenge', def, date: doneRun.date }); }
    if (['duel', 'league'].includes(def.metric) && opts.duelResult) {
      const res = opts.duelResult(def, progress);
      Object.assign(st, res);
      if (res.done && joined) datedEvents.push({ type: 'challenge', def, date: def.end });
    }
    challengeStatus[def.id] = st;
  }
  datedEvents.sort((a, b) => a.date.localeCompare(b.date));
  const restDates = plan.filter(p => p.typeId === 'rest' && p.date < T).map(p => p.date);
  const runDates = new Set(runs.map(r => r.date));
  const honoredRest = restDates.filter(d => !runDates.has(d)).sort();

  // ---- replay state ----
  const m = {
    km: 0, runs: 0, time: 0, longest: 0, streak: 0, maxStreak: 0, maxWeekStreak: 0, maxMonthStreak: 0,
    byType: {}, byCat: {}, distinctTypes: 0, distinctCats: 0, prImprove: 0, prBy: {}, best: {}, scheduled: 0, programs: 0, programKinds: {},
    unique: 0, realmsVisited: 0, realmSpecies: 0, realmFull: 0, rarityCount: [0, 0, 0, 0, 0, 0], gilded: 0, seasonals: 0, radiant: 0,
    early: 0, night: 0, elev: 0, challenges: 0, events: 0, level: 1, restHonored: 0, comebacks: 0, newYear: 0, maxMonthKm: 0, maxYearKm: 0, daysSinceFirst: 0,
  };
  let xp = 0, lastDate = null, firstDate = null;
  const weekCount = {}, weekStreak = {}, monthCount = {}, monthStreak = {}, monthKm = {}, yearKm = {};
  const typesSet = new Set(), catsSet = new Set(), codex = new Map(), speciesSet = new Set(), tierSpecies = {}, tierEntries = {}, seasonSet = new Set();
  const seasonTaken = new Set();
  const ach = {}; ACHIEVEMENTS.forEach(a => (ach[a.id] = { unlocked: false }));
  const recs = new Map(); const collection = []; const xpLog = []; const prHistory = []; const bestRun = {};
  const unlockedOrder = [];

  const addCollectible = (c, rec) => {
    collection.push(c);
    m.rarityCount[rarityIdx(c.rarity)]++;
    const isNew = !codex.has(c.key);
    if (isNew) codex.set(c.key, { first: c.date, count: 0, items: [] });
    const e = codex.get(c.key); e.count++; e.items.push(c);
    if (c.kind === 'creature') {
      speciesSet.add(c.speciesKey);
      (tierSpecies[c.tier] ||= new Set()).add(c.famIdx);
      (tierEntries[c.tier] ||= new Set()).add(c.key);
      if (c.v === 3) m.gilded++;
      if (c.radiant) m.radiant++;
    } else if (SEASONAL.includes(c.specialId)) seasonSet.add(c.specialId);
    m.unique = codex.size;
    m.realmsVisited = Object.keys(tierSpecies).length;
    m.realmSpecies = Object.values(tierSpecies).filter(s => s.size === 4).length;
    m.realmFull = Object.values(tierEntries).filter(s => s.size === 16).length;
    m.seasonals = seasonSet.size;
    if (isNew && rec) rec.newEntries.push(c.key);
    return isNew;
  };
  const gain = (rec, label, n, date) => { if (!n) return; xp += n; rec.xp.push({ label, xp: n }); xpLog.push({ date, label, xp: n }); m.level = levelFor(xp); };
  const checkAch = (rec, date, runId) => {
    let changed = true;
    while (changed) {
      changed = false;
      for (const a of ACHIEVEMENTS) {
        if (ach[a.id].unlocked) continue;
        if (achProgress(a, m).done) {
          ach[a.id] = { unlocked: true, date, runId };
          unlockedOrder.push(a.id); rec.achievements.push(a.id);
          gain(rec, `Trophy: ${a.name}`, a.xp, date); changed = true;
        }
      }
    }
  };
  const processEvent = (ev, rec) => {
    m.daysSinceFirst = firstDate ? diffDays(firstDate, ev.date) : 0;
    if (ev.type === 'program') {
      m.programs++; m.programKinds[ev.program.goalKind] = (m.programKinds[ev.program.goalKind] || 0) + 1;
      gain(rec, `Program complete: ${ev.program.name}`, 300, ev.date);
      const os = special(SPECIALS.find(s => s.id === 'oathstone'), ev.date, 'prog_' + ev.program.id);
      os.programId = ev.program.id;
      rec.specials.push(os); addCollectible(os, rec);
      rec.program = ev.program.id;
    } else if (ev.type === 'challenge') {
      m.challenges++; if (ev.def.kind === 'event') m.events++;
      gain(rec, `Challenge: ${ev.def.title}`, ev.def.xp, ev.date);
      rec.challenges.push(ev.def.id);
    }
    checkAch(rec, ev.date, rec.run?.id);
  };
  const eventRecs = [];
  const flushDated = upto => {
    while (datedEvents.length && datedEvents[0].date < upto) {
      const ev = datedEvents.shift();
      const rec = { run: null, date: ev.date, xp: [], specials: [], achievements: [], challenges: [], newEntries: [], prs: [], levelBefore: m.level };
      processEvent(ev, rec); rec.levelAfter = m.level; eventRecs.push(rec);
    }
  };

  for (const run of runs) {
    flushDated(run.date);
    const rec = { run, date: run.date, xp: [], specials: [], achievements: [], challenges: [], newEntries: [], prs: [], levelBefore: m.level };
    const t = typeById(run.typeId);
    if (!firstDate) firstDate = run.date;
    // comeback & streaks
    if (lastDate && diffDays(lastDate, run.date) >= 21) m.comebacks++;
    if (lastDate !== run.date) {
      m.streak = lastDate && diffDays(lastDate, run.date) === 1 ? m.streak + 1 : 1;
      m.maxStreak = Math.max(m.maxStreak, m.streak);
    }
    const sameDay = lastDate === run.date;
    lastDate = run.date;
    // totals
    m.runs++; m.km += run.distance; m.time += run.duration; m.longest = Math.max(m.longest, run.distance); m.elev += run.elevation || 0;
    m.byType[run.typeId] = (m.byType[run.typeId] || 0) + 1; m.byCat[t.cat] = (m.byCat[t.cat] || 0) + 1;
    typesSet.add(run.typeId); if (t.cat !== 'custom') catsSet.add(t.cat);
    m.distinctTypes = typesSet.size; m.distinctCats = catsSet.size;
    const hour = run.time ? Number(run.time.slice(0, 2)) : null;
    if (hour !== null && hour < 7) m.early++;
    if (hour !== null && hour >= 20) m.night++;
    if (run.date.slice(5) === '01-01') m.newYear = 1;
    m.daysSinceFirst = diffDays(firstDate, run.date);
    const mk = run.date.slice(0, 7), yk = run.date.slice(0, 4);
    monthKm[mk] = (monthKm[mk] || 0) + run.distance; yearKm[yk] = (yearKm[yk] || 0) + run.distance;
    m.maxMonthKm = Math.max(m.maxMonthKm, monthKm[mk]); m.maxYearKm = Math.max(m.maxYearKm, yearKm[yk]);
    while (honoredRest.length && honoredRest[0] <= run.date) { honoredRest.shift(); m.restHonored++; }

    // XP: showing up, distance (diminishing past 10 km and 21 km)
    gain(rec, 'Run completed', 10, run.date);
    gain(rec, `Distance (${run.distance.toFixed(1)} km)`, distXp(run.distance), run.date);
    if (!sameDay && m.streak >= 2) gain(rec, `Streak bonus (${m.streak} days)`, 4 * Math.min(m.streak - 1, 5), run.date);
    const wk = weekStart(run.date);
    weekCount[wk] = (weekCount[wk] || 0) + 1;
    if (weekCount[wk] === 3) {
      weekStreak[wk] = (weekStreak[addDays(wk, -7)] || 0) + 1;
      m.maxWeekStreak = Math.max(m.maxWeekStreak, weekStreak[wk]);
      gain(rec, 'Weekly oath kept (3 runs this week)', 25, run.date);
    }
    monthCount[mk] = (monthCount[mk] || 0) + 1;
    if (monthCount[mk] === 10) {
      const prev = new Date(Number(mk.slice(0, 4)), Number(mk.slice(5)) - 2, 1);
      const pk = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`;
      monthStreak[mk] = (monthStreak[pk] || 0) + 1;
      m.maxMonthStreak = Math.max(m.maxMonthStreak, monthStreak[mk]);
    }
    if (run.planId && runByPlan.get(run.planId) === run) { m.scheduled++; gain(rec, 'Scheduled workout completed', 30, run.date); rec.scheduled = run.planId; }

    // personal records
    const be = bestEfforts(run);
    let improvedRace = false;
    for (const p of PR_KEYS) {
      if (!be[p.key]) continue;
      const old = m.best[p.key];
      if (old === undefined || be[p.key] < old - 0.5) {
        m.best[p.key] = be[p.key]; bestRun[p.key] = run.id;
        rec.prs.push({ key: p.key, label: p.label, time: be[p.key], old });
        prHistory.push({ key: p.key, date: run.date, time: be[p.key], runId: run.id, first: old === undefined });
        if (old !== undefined) {
          m.prImprove++; m.prBy[p.key] = (m.prBy[p.key] || 0) + 1;
          gain(rec, `New ${p.label} record`, 50, run.date);
          if (p.key !== '1k') improvedRace = true;
        }
      }
    }

    // collectibles
    const c = collectibleFor(run, { pr: improvedRace });
    rec.collectible = c;
    if (addCollectible(c, rec)) gain(rec, `New codex entry: ${c.name}`, 15, run.date);
    for (const s of specialsFor(run, { pr: improvedRace, seasonTaken })) {
      rec.specials.push(s);
      if (addCollectible(s, rec)) gain(rec, `Bonus find: ${s.name}`, 15, run.date);
    }
    checkAch(rec, run.date, run.id);
    for (const ev of eventsAfter.get(run.id) || []) processEvent(ev, rec);
    rec.levelAfter = m.level; rec.xpTotal = rec.xp.reduce((a, x) => a + x.xp, 0);
    recs.set(run.id, rec);
  }
  flushDated('9999-12-31');
  if (firstDate) m.daysSinceFirst = Math.max(m.daysSinceFirst, diffDays(firstDate, T));
  m.streak = lastDate && diffDays(lastDate, T) <= 1 ? m.streak : 0;
  const curWeek = weekStart(T);
  m.weekStreak = weekStreak[curWeek] || (weekCount[curWeek] >= 3 ? 1 : weekStreak[addDays(curWeek, -7)] || 0);
  // final anniversary-type checks that depend on today
  const tailRec = { xp: [], achievements: [], specials: [], challenges: [], newEntries: [], prs: [] };
  checkAch(tailRec, T, null);

  for (const a of ACHIEVEMENTS) ach[a.id].progress = achProgress(a, m);
  const level = levelFor(xp);
  return {
    runs, recs, eventRecs, m, xp, level, title: (data.profile?.title && TITLES.some(t => t[0] <= level && t[1] === data.profile.title)) ? data.profile.title : titleFor(level), rankTitle: titleFor(level),
    levelInfo: { level, cur: xp - xpForLevel(level), need: xpForLevel(level + 1) - xpForLevel(level), next: xpForLevel(level + 1), pct: (xp - xpForLevel(level)) / (xpForLevel(level + 1) - xpForLevel(level)) },
    ach, unlocked: unlockedOrder.map(id => ({ id, ...ach[id] })), collection, codex, best: m.best, bestRun, prHistory, xpLog,
    runByPlan, programStatus, challengeStatus, monthKm, yearKm, weekCount,
  };
}

export const tierName = i => TIERS[i]?.realm || 'Special';
