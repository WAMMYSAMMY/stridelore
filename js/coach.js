// Simulated AI training assistant: a rules-based program generator with sensible
// progression (≈8%/week), cutback weeks, tapering and goal-specific quality sessions.
import { addDays, dow, diffDays, uid, fmtPace, weekStart } from './util.js';

export const GOALS = [
  { id: '5k', name: 'Beginner 5K', race: 5, weeks: 8 },
  { id: '10k', name: '10K preparation', race: 10, weeks: 10 },
  { id: 'half', name: 'Half-marathon preparation', race: 21.0975, weeks: 12 },
  { id: 'marathon', name: 'Marathon preparation', race: 42.195, weeks: 16 },
  { id: 'fitness', name: 'General fitness & endurance', race: 0, weeks: 8 },
  { id: 'speed', name: 'Speed development', race: 5, weeks: 6 },
  { id: 'return', name: 'Return to running', race: 0, weeks: 6 },
];
export const goalById = id => GOALS.find(g => g.id === id) || GOALS[4];

const seg = (label, kind, distance, pace, reps = 1, recovery) => ({ label, kind, distance: +distance.toFixed(2), duration: Math.round(distance * pace), pace: Math.round(pace), reps, recovery });

// Paces from a 5K race pace (sec/km)
export const paceZones = p5 => ({ easy: p5 * 1.27, long: p5 * 1.3, recovery: p5 * 1.38, tempo: p5 * 1.09, threshold: p5 * 1.06, interval: p5 * 0.97, rep: p5 * 0.92, mp: p5 * 1.16, hmp: p5 * 1.1, tenk: p5 * 1.04 });

function quality(kind, z, weekIdx, exp) {
  const lvl = exp === 'beginner' ? 0 : exp === 'advanced' ? 2 : 1;
  const step = Math.min(weekIdx, 6);
  switch (kind) {
    case 'intervals': {
      const reps = 4 + Math.min(step, 2 + lvl), d = 0.8;
      return { typeId: 'intervals', title: `${reps} × 800 m`, segments: [seg('Warm-up', 'warmup', 2, z.easy), seg('800 m reps', 'work', d, z.interval, reps, 90), seg('Recovery jogs', 'recovery', 0.4, z.recovery, reps - 1), seg('Cool-down', 'cooldown', 1.5, z.easy)] };
    }
    case 'tempo': {
      const t = 3 + Math.min(step, 4) * 0.5 + lvl;
      return { typeId: 'tempo', title: `${t.toFixed(1)} km tempo`, segments: [seg('Warm-up', 'warmup', 2, z.easy), seg('Tempo', 'work', t, z.tempo), seg('Cool-down', 'cooldown', 1.5, z.easy)] };
    }
    case 'cruise': {
      const reps = 3 + Math.min(step, 2);
      return { typeId: 'cruise', title: `${reps} × 1.6 km cruise`, segments: [seg('Warm-up', 'warmup', 2, z.easy), seg('Cruise reps', 'work', 1.6, z.threshold, reps, 60), seg('Cool-down', 'cooldown', 1.5, z.easy)] };
    }
    case 'hills': {
      const reps = 6 + Math.min(step, 4);
      return { typeId: 'hill-repeats', title: `${reps} × 60 s hills`, segments: [seg('Warm-up', 'warmup', 2, z.easy), seg('Hill reps', 'work', 0.25, z.rep, reps, 120), seg('Cool-down', 'cooldown', 1.5, z.easy)] };
    }
    case 'reps': {
      const reps = 8 + Math.min(step, 4);
      return { typeId: 'repetitions', title: `${reps} × 300 m`, segments: [seg('Warm-up', 'warmup', 2, z.easy), seg('300 m reps', 'work', 0.3, z.rep, reps, 120), seg('Cool-down', 'cooldown', 1.5, z.easy)] };
    }
    case 'fartlek':
      return { typeId: 'fartlek', title: 'Fartlek 10 × 1 min', segments: [seg('Warm-up', 'warmup', 1.5, z.easy), seg('Surges', 'work', 0.25, z.interval, 10), seg('Float', 'recovery', 0.18, z.easy, 10), seg('Cool-down', 'cooldown', 1.5, z.easy)] };
    case 'mp': {
      const d = 6 + Math.min(step, 5) * 1.5;
      return { typeId: 'pace-m', title: `${d.toFixed(0)} km at marathon pace`, segments: [seg('Warm-up', 'warmup', 2, z.easy), seg('Marathon pace', 'work', d, z.mp), seg('Cool-down', 'cooldown', 1.5, z.easy)] };
    }
    case 'hmp': {
      const d = 4 + Math.min(step, 5);
      return { typeId: 'pace-hm', title: `${d} km at half-marathon pace`, segments: [seg('Warm-up', 'warmup', 2, z.easy), seg('HM pace', 'work', d, z.hmp), seg('Cool-down', 'cooldown', 1.5, z.easy)] };
    }
    default: return { typeId: 'strides', title: 'Easy + 6 strides', segments: [] };
  }
}

const QUALITY = {
  '5k': ['intervals', 'fartlek'], '10k': ['intervals', 'tempo'], half: ['tempo', 'hmp', 'cruise'], marathon: ['tempo', 'mp', 'cruise'],
  fitness: ['fartlek', 'tempo'], speed: ['reps', 'intervals', 'hills'], return: [],
};

/**
 * input: {goal, experience, weeklyKm, longestKm, fivekPace(sec/km), days:[0..6], startDate, weeks, preferred:[typeIds], name}
 */
export function generateProgram(input) {
  const g = goalById(input.goal);
  const exp = input.experience || 'intermediate';
  const weeks = Math.max(4, Math.min(24, input.weeks || g.weeks));
  const days = [...new Set(input.days)].sort((a, b) => a - b);
  const z = paceZones(input.fivekPace || 330);
  const start = weekStart(input.startDate);
  const longDay = days.includes(6) ? 6 : days.includes(5) ? 5 : days[days.length - 1];
  const others = days.filter(d => d !== longDay);
  const nQual = input.goal === 'return' || exp === 'beginner' ? Math.min(1, others.length - 1) : Math.min(2, Math.max(0, others.length - 1));
  // spread quality days apart
  const qualDays = [];
  for (const d of others) if (qualDays.length < nQual && qualDays.every(q => Math.abs(q - d) >= 2) && Math.abs(d - longDay) >= 2) qualDays.push(d);
  const startKm = Math.max(input.goal === 'return' ? 6 : 10, input.weeklyKm || 15);
  const peakTarget = { '5k': 25, '10k': 38, half: 50, marathon: 70, fitness: 30, speed: 32, return: 22 }[g.id] * (exp === 'beginner' ? 0.75 : exp === 'advanced' ? 1.3 : 1);
  const longMax = { '5k': 8, '10k': 14, half: 19, marathon: 32, fitness: 14, speed: 12, return: 8 }[g.id] * (exp === 'advanced' ? 1.1 : 1);
  const programId = uid('prog');
  const workouts = []; const weeksOut = [];
  let vol = startKm;
  const qList = QUALITY[g.id];
  const pref = input.preferred || [];
  for (let w = 0; w < weeks; w++) {
    const taper = g.race >= 10 && w >= weeks - 2 ? (w === weeks - 1 ? 0.55 : 0.75) : g.race > 0 && w === weeks - 1 ? 0.7 : 1;
    const cut = (w + 1) % 4 === 0 && w < weeks - 2 ? 0.8 : 1;
    if (w > 0 && cut === 1 && taper === 1) vol = Math.min(peakTarget, vol * 1.08);
    const wkVol = vol * cut * taper;
    const longKm = Math.min(longMax, Math.max(4, wkVol * 0.32 + (input.longestKm ? Math.min(2, w * 0.2) : 0)));
    let remaining = wkVol - longKm;
    weeksOut.push({ week: w + 1, km: +wkVol.toFixed(1), note: taper < 1 ? 'Taper' : cut < 1 ? 'Cutback' : w === 0 ? 'Foundation' : 'Build' });
    for (let d = 0; d < 7; d++) {
      const date = addDays(start, w * 7 + d);
      if (date < input.startDate) continue;
      const base = { id: uid('w'), date, programId, notes: '' };
      if (!days.includes(d)) { workouts.push({ ...base, typeId: 'rest', title: 'Rest day', distance: 0 }); continue; }
      const isLast = w === weeks - 1 && d === longDay;
      if (isLast && g.race > 0) {
        workouts.push({ ...base, typeId: g.id === 'speed' ? 'time-trial' : 'race-sim', title: `Goal ${g.race === 21.0975 ? 'half marathon' : g.race === 42.195 ? 'marathon' : g.race + 'K'}`, distance: g.race, targetPace: Math.round(g.race >= 42 ? z.mp : g.race >= 21 ? z.hmp : g.race >= 10 ? z.tenk : z.interval * 1.03), notes: 'Race day. Start controlled, finish strong.' });
        continue;
      }
      if (d === longDay) {
        const type = g.id === 'marathon' && w % 3 === 2 ? 'progression-long' : 'long';
        workouts.push({ ...base, typeId: type, title: `${longKm.toFixed(0)} km long run`, distance: +longKm.toFixed(1), targetPace: Math.round(z.long), notes: 'Conversational effort. Fuel and hydrate if over 90 minutes.' });
        continue;
      }
      if (qualDays.includes(d) && taper > 0.6 && !(w === 0 && input.goal === 'return')) {
        const kind = qList.length ? qList[(w + qualDays.indexOf(d) + (input.variant || 0)) % qList.length] : 'strides';
        const q = quality(kind, z, w, exp);
        const dist = q.segments.reduce((a, s) => a + s.distance * (s.reps || 1), 0) || 6;
        remaining -= dist;
        workouts.push({ ...base, ...q, distance: +dist.toFixed(1), targetPace: q.segments.find(s => s.kind === 'work')?.pace || Math.round(z.easy) });
        continue;
      }
      const easyCount = others.filter(x => !qualDays.includes(x)).length || 1;
      const km = Math.max(3, Math.min(12, remaining / easyCount));
      const prefEasy = pref.find(p => ['easy', 'recovery', 'conversational', 'aerobic', 'trail', 'treadmill'].includes(p));
      const typeId = d === (longDay + 1) % 7 ? 'recovery' : w % 2 === 1 && d === others[others.length - 1] ? 'strides' : prefEasy || 'easy';
      workouts.push({ ...base, typeId, title: `${km.toFixed(0)} km ${typeId === 'strides' ? 'easy + strides' : typeId === 'recovery' ? 'recovery' : 'easy'}`, distance: +km.toFixed(1), targetPace: Math.round(typeId === 'recovery' ? z.recovery : z.easy) });
    }
  }
  const end = workouts[workouts.length - 1]?.date || addDays(start, weeks * 7 - 1);
  const program = {
    id: programId, name: input.name || `${g.name} · ${weeks} weeks`, goal: input.goalText || g.name, goalKind: g.id, startDate: input.startDate, endDate: end,
    days, source: 'ai', createdAt: Date.now(),
    summary: { weeks: weeksOut, peakKm: Math.max(...weeksOut.map(w => w.km)), longMax: +longMax.toFixed(0), zones: z },
  };
  return { program, workouts };
}

export function coachMessage(input, res) {
  const g = goalById(input.goal);
  const z = res.program.summary.zones;
  const w = res.program.summary.weeks;
  const qual = res.workouts.filter(x => !['rest', 'easy', 'recovery', 'long', 'strides', 'progression-long', 'race-sim', 'time-trial', 'conversational', 'aerobic', 'trail', 'treadmill'].includes(x.typeId)).length;
  return [
    `I've built a ${w.length}-week ${g.name.toLowerCase()} plan around your ${input.days.length} running days.`,
    `Weekly volume starts near ${w[0].km} km and peaks around ${res.program.summary.peakKm} km, rising no more than about 8% a week. Every fourth week is a cutback so your body can absorb the work${g.race >= 10 ? ', and the final two weeks taper into race day' : ''}.`,
    `There are ${qual} quality sessions in total. Everything else is easy running, kept deliberately relaxed: easy pace ${fmtPace(z.easy)}/km, tempo ${fmtPace(z.tempo)}/km, intervals ${fmtPace(z.interval)}/km.`,
    input.experience === 'beginner' ? 'Because you are newer to structured training, I kept to one harder session a week. If any day feels wrong, swap it for rest; consistency beats heroics.' : 'If a hard session leaves you flat for more than a day, swap the next one for an easy run. Recovery is where fitness is made.',
  ];
}

export const sampleCoachInput = start => ({ goal: '10k', experience: 'intermediate', weeklyKm: 28, longestKm: 14, fivekPace: 285, days: [1, 3, 5, 6], startDate: start, weeks: 10, preferred: ['tempo', 'intervals'], history: 'Running 3–4 times a week for a year. Recent 5K in 23:45.', goalText: 'Run a 10K under 49 minutes' });
export const weeksBetween = (a, b) => Math.max(1, Math.round(diffDays(a, b) / 7));
export { dow };
