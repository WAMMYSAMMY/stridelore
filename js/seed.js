// Sample data: a primary runner with ~15 months of history built around real training
// programs, plus simulated friends whose histories come from the same generator.
import { rng, hash, addDays, dow, diffDays, weekStart, today, uid } from './util.js';
import { generateProgram, paceZones } from './coach.js';

const NOTES = [
  'Legs felt fresh, kept it honest.', 'Windy along the river path.', 'Negative split without trying.', 'Heavy legs from yesterday, stayed easy.',
  'Ran with the Thursday crew.', 'Rain the whole way. Loved it.', 'New shoes, very bouncy.', 'Felt strong on the last rep.', 'Sunrise over the park.',
  'Hot. Slowed down on purpose.', 'Hill at 6 km is brutal.', 'Practised fuelling at 45 min.', '', '', '', '',
];
const ROUTES = ['River loop', 'Old canal towpath', 'Hilltop park circuit', 'Harbour promenade', 'Forest trail', 'Track, lane 1', 'City centre loop', 'Reservoir lap', 'Treadmill, gym'];

function mkRun(r, date, typeId, km, pace, extra = {}) {
  const winterish = [11, 0, 1].includes(Number(date.slice(5, 7)) - 1);
  let hourPick = r();
  let time = hourPick < 0.06 ? `05:${String(30 + Math.floor(r() * 25)).padStart(2, '0')}` : hourPick < 0.5 ? `07:${String(Math.floor(r() * 50)).padStart(2, '0')}` : hourPick < 0.93 ? `18:${String(Math.floor(r() * 55)).padStart(2, '0')}` : `21:${String(Math.floor(r() * 30)).padStart(2, '0')}`;
  if (winterish && typeId === 'easy' && r() < 0.25) typeId = 'treadmill';
  const elev = typeId === 'trail' ? 180 + Math.floor(r() * 220) : typeId === 'hill-repeats' ? 90 + Math.floor(r() * 80) : typeId === 'treadmill' ? 0 : Math.floor(km * (2 + r() * 6));
  const dist = Math.round(km * 100) / 100;
  return {
    id: 'r' + hash(date + typeId + km + r()).toString(36), date, time, typeId, distance: dist, duration: Math.round(dist * pace),
    elevation: elev, effort: typeId === 'easy' || typeId === 'recovery' ? 3 + Math.floor(r() * 2) : 6 + Math.floor(r() * 3),
    route: typeId === 'treadmill' ? ROUTES[8] : typeId === 'trail' ? ROUTES[4] : ROUTES[Math.floor(r() * 8)], notes: NOTES[Math.floor(r() * NOTES.length)],
    segments: [], extra: {}, createdAt: 0, ...extra,
  };
}

function withSegments(r, run, plan) {
  if (!plan?.segments?.length) return run;
  const f = run.duration / (plan.segments.reduce((a, s) => a + s.duration * (s.reps || 1), 0) || 1);
  run.segments = plan.segments.map(s => ({ label: s.label, kind: s.kind, reps: s.reps || 1, distance: s.distance, duration: Math.round(s.duration * f * (0.98 + r() * 0.04)) }));
  run.distance = Math.round(plan.segments.reduce((a, s) => a + s.distance * (s.reps || 1), 0) * 100) / 100;
  run.duration = run.segments.reduce((a, s) => a + s.duration * s.reps, 0);
  const work = plan.segments.find(s => s.kind === 'work');
  if (work && ['intervals', 'repetitions', 'cruise', 'hill-repeats'].includes(run.typeId)) run.extra = { reps: work.reps, repDist: Math.round(work.distance * 1000), recovery: work.recovery || 90 };
  return run;
}

/** Generic weekly-habit generator used for friends and the user's unstructured periods. */
export function genHabit(p, from, to, skip = new Set()) {
  const r = rng(p.seed);
  const out = [];
  const span = Math.max(1, diffDays(p.start || from, to));
  for (let d = from; d < to; d = addDays(d, 1)) {
    if (skip.has(d) || (p.start && d < p.start)) continue;
    if (p.breaks?.some(([a, b]) => d >= a && d <= b)) continue;
    const prog = Math.min(1, Math.max(0, diffDays(p.start || from, d) / span));
    const p5 = p.p5a + (p.p5b - p.p5a) * prog;
    const z = paceZones(p5);
    const wd = dow(d);
    const slot = p.pattern[wd];
    if (!slot || r() > p.reliability) continue;
    const noise = 0.97 + r() * 0.06;
    const longKm = p.longA + (p.longB - p.longA) * prog;
    let run;
    if (slot === 'Q') {
      const opts = p.quality || ['tempo', 'intervals', 'fartlek', 'hill-repeats', 'strides'];
      const t = opts[Math.floor(r() * opts.length)];
      const km = t === 'strides' ? 5 + r() * 3 : 6 + r() * 4 * (0.5 + prog);
      const pace = t === 'tempo' ? z.tempo * 1.05 : t === 'intervals' ? z.easy * 0.92 : t === 'hill-repeats' ? z.easy * 0.98 : t === 'fartlek' ? z.easy * 0.93 : z.easy;
      run = mkRun(r, d, t, km, pace * noise);
    } else if (slot === 'L') {
      run = mkRun(r, d, p.longType || (r() < 0.15 ? 'progression-long' : 'long'), longKm * (0.9 + r() * 0.2), z.long * noise);
    } else if (slot === 'T') {
      run = mkRun(r, d, 'trail', 6 + r() * 8 * (0.5 + prog), z.long * 1.08 * noise);
    } else {
      const t = slot === 'R' ? 'recovery' : r() < 0.12 ? 'conversational' : r() < 0.08 ? 'aerobic' : 'easy';
      run = mkRun(r, d, t, (slot === 'R' ? 3.5 : p.easyKm) * (0.8 + r() * 0.5 * (0.6 + prog)), (slot === 'R' ? z.recovery : z.easy) * noise);
    }
    run.id = (p.idPrefix || 'r') + hash(p.seed + d).toString(36);
    out.push(run);
  }
  return out;
}

function runFromPlan(r, w, p5, date) {
  const z = paceZones(p5);
  const noise = 0.97 + r() * 0.05;
  const pace = w.typeId === 'race-sim' || w.typeId === 'time-trial' ? w.targetPace * (0.985 + r() * 0.02) : (w.targetPace || z.easy) * noise;
  let run = mkRun(r, date, w.typeId, w.distance * (0.97 + r() * 0.06), pace, { planId: w.id });
  if (w.typeId === 'race-sim' || w.typeId === 'time-trial') { run.time = '09:00'; run.distance = w.distance; run.duration = Math.round(w.distance * pace); run.notes = 'Race day! Executed the plan, strong final 3 km.'; run.extra = { result: 'Finished ' + (12 + Math.floor(r() * 30)) + 'th in age group' }; run.effort = 9; }
  run = withSegments(r, run, w);
  run.id = 'p' + hash(w.id).toString(36);
  return run;
}

export function buildSampleState() {
  const T = today();
  const S = addDays(T, -470);
  const r = rng(424242);
  const p5At = d => 348 - (348 - 262) * Math.min(1, diffDays(S, d) / 470); // 5:48 → 4:22 per km at 5K effort

  // Programs: completed 5K starter, completed autumn half, current winter 10K block
  const prog1 = generateProgram({ goal: '5k', experience: 'beginner', weeklyKm: 10, longestKm: 5, fivekPace: p5At(S), days: [1, 3, 5], startDate: weekStart(addDays(S, 7)), weeks: 8, name: 'First Embers · 5K Starter' });
  const p2Start = weekStart(addDays(T, -132));
  const prog2 = generateProgram({ goal: 'half', experience: 'intermediate', weeklyKm: 26, longestKm: 14, fivekPace: p5At(p2Start) - 8, days: [1, 3, 5, 6], startDate: p2Start, weeks: 12, name: 'Autumn Half-Marathon Quest' });
  const p3Start = weekStart(addDays(T, -24));
  const prog3 = generateProgram({ goal: '10k', experience: 'intermediate', weeklyKm: 30, longestKm: 16, fivekPace: p5At(p3Start) - 4, days: [1, 3, 5, 6], startDate: p3Start, weeks: 8, name: 'Winter Speed Forge · 10K' });
  prog1.program.source = 'custom'; prog3.program.source = 'custom';
  prog1.program.goal = 'Run 5K without stopping'; prog2.program.goal = 'Finish a half marathon under 2 hours'; prog3.program.goal = 'Break 47 minutes for 10K';
  const programs = [prog1.program, prog2.program, prog3.program];
  const plan = [...prog1.workouts, ...prog2.workouts, ...prog3.workouts];

  // Runs from program days (≈90% adherence), habits elsewhere, a three-week break mid-history
  const runs = [];
  const planDates = new Set(plan.map(w => w.date));
  const brk = [addDays(S, 205), addDays(S, 228)];
  for (const w of plan) {
    if (w.date >= T || w.typeId === 'rest') continue;
    const final = w.typeId === 'race-sim' || w.typeId === 'time-trial';
    if (!final && r() < 0.1) continue; // missed
    runs.push(runFromPlan(r, w, p5At(w.date), w.date));
  }
  const habit = genHabit({
    seed: 77, start: S, p5a: 352, p5b: 268, reliability: 0.86, pattern: ['', 'Q', 'E', 'E', '', 'L', 'R'], easyKm: 6.5, longA: 6, longB: 17,
    breaks: [brk], quality: ['tempo', 'intervals', 'fartlek', 'hill-repeats', 'strides', 'strides', 'threshold'], idPrefix: 'h',
  }, S, T, planDates);
  runs.push(...habit);
  // occasional trail weekends and form sessions to round out the codex
  const rr = rng(99);
  for (let d = S; d < T; d = addDays(d, 9)) {
    if (planDates.has(d) || (d >= brk[0] && d <= brk[1])) continue;
    const z = paceZones(p5At(d));
    const pick = rr();
    if (pick < 0.3) runs.push({ ...mkRun(rr, d, 'trail', 8 + rr() * 6, z.long * 1.1), id: 't' + hash(d).toString(36) });
    else if (pick < 0.45) runs.push({ ...mkRun(rr, d, ['drills', 'cadence', 'form'][Math.floor(rr() * 3)], 5 + rr() * 2, z.easy), id: 'f' + hash(d).toString(36) });
    else if (pick < 0.55) runs.push({ ...mkRun(rr, d, 'negative-split', 8 + rr() * 3, z.easy * 0.94), id: 'n' + hash(d).toString(36) });
  }
  // a New Year's Day run if the history covers one
  const ny = `${T.slice(0, 4)}-01-01`;
  if (ny > S && ny < T) runs.push({ ...mkRun(rr, ny, 'easy', 7.1, paceZones(p5At(ny)).easy), time: '10:30', notes: 'First light of the year. Frosty and perfect.', id: 'ny' + ny.slice(0, 4) });
  // dedupe same-day collisions from habits + extras: keep at most one run per date except program days
  const byDate = new Map();
  for (const run of runs.sort((a, b) => (a.planId ? -1 : 1) - (b.planId ? -1 : 1))) {
    if (!byDate.has(run.date)) byDate.set(run.date, run);
  }
  const finalRuns = [...byDate.values()].map((x, i) => ({ ...x, createdAt: i + 1 }));

  const demoRuns = finalRuns.map(x => ({ ...x, status: 'verified' }));
  return {
    version: 2,
    meta: { mode: 'demo', created: S },
    profile: {
      name: 'Elowen Marsh', handle: 'elowen', sigil: 'flame', frame: 'gold', color: '#e1a93a', title: 'Runeblade', motto: 'Steady feet, bright fire.',
      favTrophies: ['first-hm', 'km-1000', 'sub-2h', 'prog-half'], favCreatures: [], since: S,
      goals: [
        { id: 'g1', label: 'Weekly distance', kind: 'week', target: 30 },
        { id: 'g2', label: 'Monthly distance', kind: 'month', target: 120 },
        { id: 'g3', label: `Distance in ${T.slice(0, 4)}`, kind: 'year', target: 1200 },
        { id: 'g4', label: 'Break 47:00 for 10K', kind: 'pr', key: '10k', target: 47 * 60 },
      ],
    },
    runs: demoRuns, plan, programs, customTypes: [
      { id: 'custom-stairs', name: 'Stadium stairs', icon: 'mountain', desc: 'Running the stadium steps, jog the flats.', purpose: 'Leg power and climbing strength.', family: 'C', fields: [] },
    ],
    friends: ['kaelin', 'mira', 'tobias', 'saoirse', 'ren'],
    friendReqs: { out: [], in: [] },
    social: { likes: {}, comments: {} },
    challengeJoins: {},
    seen: { level: null, ach: null },
    settings: { reduceMotion: false, revealSpeed: 'normal', visibility: 'friends' },
  };
}

/** A brand-new personal account: nothing earned, nothing pre-filled. */
export function buildFreshState() {
  const T = today();
  return {
    version: 2,
    meta: { mode: 'personal', created: T, onboarded: false },
    profile: { name: 'New runner', handle: '', sigil: 'flame', frame: 'bronze', color: '#e1a93a', title: '', motto: '', favTrophies: [], favCreatures: [], since: T, goals: [] },
    runs: [], plan: [], programs: [], customTypes: [],
    friends: [], friendReqs: { out: [], in: [] },
    social: { likes: {}, comments: {} },
    challengeJoins: {},
    seen: { level: null, ach: null },
    settings: { reduceMotion: false, revealSpeed: 'normal', visibility: 'friends' },
  };
}

// ---- Simulated friends ----
export const PERSONAS = [
  { id: 'kaelin', handle: 'kaelin.runs', name: 'Kaelin Ashby', sigil: 'bolt', color: '#4b9dff', frame: 'arcane', motto: 'Chasing the sub-40.', seed: 101, p5a: 252, p5b: 232, reliability: 0.88, pattern: ['E', 'Q', 'E', 'Q', 'E', 'L', 'R'], easyKm: 9, longA: 16, longB: 22, startAgo: 470 },
  { id: 'mira', handle: 'mira_o', name: 'Mira Okonkwo', sigil: 'leaf', color: '#3fd17f', frame: 'silver', motto: 'Every run is a good run.', seed: 202, p5a: 330, p5b: 300, reliability: 0.82, pattern: ['', 'E', 'Q', '', 'E', 'L', ''], easyKm: 6, longA: 8, longB: 14, startAgo: 420 },
  { id: 'tobias', handle: 'tobi.fenn', name: 'Tobias Fenn', sigil: 'spark', color: '#f5a83a', frame: 'bronze', motto: 'Couch to 10K, then who knows.', seed: 303, p5a: 395, p5b: 335, reliability: 0.78, pattern: ['', 'E', '', 'E', '', 'L', ''], easyKm: 4.5, longA: 4, longB: 9, startAgo: 150 },
  { id: 'saoirse', handle: 'saoirse.trails', name: 'Saoirse Vale', sigil: 'tree', color: '#c0638e', frame: 'gold', motto: 'Mud, hills and good company.', seed: 404, p5a: 270, p5b: 255, reliability: 0.85, pattern: ['E', '', 'Q', 'E', '', 'T', 'T'], easyKm: 8, longA: 12, longB: 18, startAgo: 470, quality: ['hill-repeats', 'fartlek', 'tempo'] },
  { id: 'ren', handle: 'ren_marathons', name: 'Ren Takahashi', sigil: 'crown', color: '#b57bff', frame: 'mythic', motto: 'Marathon number 7 loading.', seed: 505, p5a: 280, p5b: 268, reliability: 0.9, pattern: ['E', 'Q', 'E', 'E', '', 'L', 'R'], easyKm: 10, longA: 24, longB: 32, startAgo: 470, quality: ['tempo', 'threshold', 'cruise', 'intervals'] },
  { id: 'lior', handle: 'lior.dawn', name: 'Lior Ben-David', sigil: 'flame', color: '#e5533f', frame: 'silver', motto: 'Morning miles only.', seed: 606, p5a: 320, p5b: 298, reliability: 0.8, pattern: ['E', '', 'Q', '', 'E', 'L', ''], easyKm: 7, longA: 10, longB: 15, startAgo: 300 },
  { id: 'amara', handle: 'amara.track', name: 'Amara Quinn', sigil: 'star', color: '#1fb0a4', frame: 'gold', motto: 'Track Tuesdays forever.', seed: 707, p5a: 290, p5b: 268, reliability: 0.84, pattern: ['', 'Q', 'E', 'Q', '', 'L', 'E'], easyKm: 7, longA: 12, longB: 16, startAgo: 380, quality: ['track-intervals', 'repetitions', 'tempo'] },
  { id: 'hugo', handle: 'hugo.slow', name: 'Hugo Lindqvist', sigil: 'mountain', color: '#9b62f0', frame: 'bronze', motto: 'Slow and steady wins.', seed: 808, p5a: 380, p5b: 352, reliability: 0.75, pattern: ['', 'E', '', 'E', '', '', 'L'], easyKm: 5, longA: 7, longB: 12, startAgo: 250 },
  { id: 'noor', handle: 'noor.strides', name: 'Noor Haddad', sigil: 'moon', color: '#8fd3ff', frame: 'silver', motto: 'Night runs and city lights.', seed: 909, p5a: 335, p5b: 310, reliability: 0.8, pattern: ['E', '', 'E', 'Q', '', 'L', ''], easyKm: 6, longA: 9, longB: 14, startAgo: 330 },
  { id: 'jonah', handle: 'jonah.hills', name: 'Jonah Whitlock', sigil: 'mountain', color: '#2fb36f', frame: 'gold', motto: 'If there is a hill, I am on it.', seed: 1010, p5a: 300, p5b: 284, reliability: 0.83, pattern: ['E', 'Q', '', 'E', '', 'T', 'E'], easyKm: 8, longA: 12, longB: 18, startAgo: 400, quality: ['hill-repeats', 'tempo'] },
  { id: 'freya', handle: 'freya.paces', name: 'Freya Lund', sigil: 'leaf', color: '#f08cb8', frame: 'bronze', motto: 'First half marathon this spring.', seed: 1111, p5a: 372, p5b: 340, reliability: 0.78, pattern: ['', 'E', '', 'E', '', 'L', ''], easyKm: 5, longA: 6, longB: 13, startAgo: 200 },
  { id: 'mateo', handle: 'mateo.tempo', name: 'Mateo Rivas', sigil: 'bolt', color: '#e5533f', frame: 'arcane', motto: 'Threshold Thursdays.', seed: 1212, p5a: 262, p5b: 248, reliability: 0.87, pattern: ['E', 'Q', 'E', 'Q', '', 'L', 'R'], easyKm: 10, longA: 16, longB: 24, startAgo: 460, quality: ['tempo', 'threshold', 'intervals'] },
  { id: 'ingrid', handle: 'ingrid.ultra', name: 'Ingrid Solberg', sigil: 'tree', color: '#b8920c', frame: 'mythic', motto: 'Long days on the trail.', seed: 1313, p5a: 310, p5b: 296, reliability: 0.82, pattern: ['E', '', 'E', '', 'E', 'T', 'L'], easyKm: 9, longA: 22, longB: 34, startAgo: 470 },
  { id: 'theo', handle: 'theo.c25k', name: 'Theo Marchetti', sigil: 'spark', color: '#1fb0a4', frame: 'bronze', motto: 'Week 6 of couch to 5K.', seed: 1414, p5a: 430, p5b: 390, reliability: 0.72, pattern: ['', 'E', '', 'E', '', 'E', ''], easyKm: 3.5, longA: 3, longB: 6, startAgo: 60 },
];
export const personaById = id => PERSONAS.find(p => p.id === id);

export function friendRuns(persona) {
  const T = today();
  const start = addDays(T, -persona.startAgo);
  const runs = genHabit({ ...persona, start, idPrefix: persona.id + '_' }, start, addDays(T, 1));
  return runs.map((r, i) => ({ ...r, createdAt: i }));
}

export const SAMPLE_COMMENTS = [
  ['kaelin', 'Strong session! That last rep pace is spicy.'], ['mira', 'Lovely route, I need to try that one.'], ['ren', 'Textbook pacing.'],
  ['saoirse', 'Come join us on the trails next weekend!'], ['tobias', 'Inspiring. I managed 5K today too!'], ['kaelin', 'Recovery is training too.'],
];
export { uid };
