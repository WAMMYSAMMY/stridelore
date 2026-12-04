// The workout library. Each type has a category; categories map to a "family"
// (A easy, B endurance, C quality, D form/mixed/terrain) which chooses the creature species.
export const CATEGORIES = [
  { id: 'easy', name: 'Easy & recovery', short: 'Easy', color: '#2fb36f', family: 'A' },
  { id: 'speed', name: 'Speed training', short: 'Speed', color: '#e5533f', family: 'C' },
  { id: 'endurance', name: 'Distance & endurance', short: 'Endurance', color: '#3d8ef0', family: 'B' },
  { id: 'tempo', name: 'Tempo & threshold', short: 'Tempo', color: '#d98a1c', family: 'C' },
  { id: 'mixed', name: 'Mixed & specialised', short: 'Mixed', color: '#9b62f0', family: 'D' },
  { id: 'technique', name: 'Technique & form', short: 'Form', color: '#1fb0a4', family: 'D' },
  { id: 'race', name: 'Race-specific', short: 'Race', color: '#b8920c', family: 'C' },
  { id: 'terrain', name: 'Terrain & setting', short: 'Terrain', color: '#c0638e', family: 'D' },
  { id: 'custom', name: 'Custom', short: 'Custom', color: '#8a84a0', family: 'D' },
];
export const REST = { id: 'rest', name: 'Rest day', cat: 'rest', icon: 'moon', desc: 'Planned recovery. Adaptation happens while you rest.', purpose: 'Absorb training, prevent injury.', intensity: 'none' };

const F = {
  reps: { key: 'reps', label: 'Repetitions', unit: '×', type: 'number' },
  repDist: { key: 'repDist', label: 'Rep distance', unit: 'm', type: 'number' },
  recovery: { key: 'recovery', label: 'Recovery between reps', unit: 'sec', type: 'number' },
  cadence: { key: 'cadence', label: 'Average cadence', unit: 'spm', type: 'number' },
  incline: { key: 'incline', label: 'Treadmill incline', unit: '%', type: 'number' },
  grade: { key: 'grade', label: 'Hill gradient', unit: '%', type: 'number' },
  surges: { key: 'surges', label: 'Surges', unit: '×', type: 'number' },
  surface: { key: 'surface', label: 'Surface', unit: '', type: 'text' },
  hr: { key: 'hr', label: 'Average heart rate', unit: 'bpm', type: 'number' },
  splits: { key: 'splitDiff', label: 'Second-half gain', unit: 'sec', type: 'number' },
  drills: { key: 'drills', label: 'Drills performed', unit: '', type: 'text' },
  target: { key: 'targetPace', label: 'Target pace', unit: '/km', type: 'pace' },
  result: { key: 'result', label: 'Result / placing', unit: '', type: 'text' },
};

const T = (id, name, cat, icon, desc, purpose, intensity, fields = []) => ({ id, name, cat, icon, desc, purpose, intensity, fields: fields.map(k => F[k]) });

export const TYPES = [
  T('easy', 'Easy run', 'easy', 'leaf', 'Relaxed running at a pace you could hold for hours.', 'Builds aerobic base and durability with low stress.', 'low', ['hr']),
  T('recovery', 'Recovery run', 'easy', 'feather', 'Short, very gentle running the day after a hard session.', 'Promotes blood flow and recovery without adding fatigue.', 'low', ['hr']),
  T('conversational', 'Conversational run', 'easy', 'chat', 'Easy enough to talk in full sentences the whole way.', 'Keeps easy days truly easy; ideal with friends.', 'low'),
  T('shakeout', 'Shakeout run', 'easy', 'wind', 'A brief loosen-up, often the day before a race.', 'Primes legs and calms nerves.', 'low'),
  T('recovery-jog', 'Recovery jog', 'easy', 'feather', 'Slow jogging, often as a cool-down or active rest.', 'Active recovery between demanding days.', 'low'),

  T('long', 'Long run', 'endurance', 'road', 'The longest run of the week at an easy, steady effort.', 'Builds endurance, fat use and mental resilience.', 'moderate', ['hr']),
  T('endurance', 'Endurance run', 'endurance', 'infinity', 'Medium-long steady running below threshold.', 'Extends aerobic capacity between long runs.', 'moderate', ['hr']),
  T('progression-long', 'Progression long run', 'endurance', 'trend', 'Long run whose final third gets faster.', 'Teaches pacing on tired legs.', 'moderate', ['splits']),
  T('aerobic', 'Aerobic base run', 'endurance', 'heart', 'Steady zone-2 running guided by heart rate.', 'Grows mitochondria and capillary density.', 'low', ['hr']),

  T('intervals', 'Interval training', 'speed', 'bolt', 'Repeated hard efforts with jog recoveries.', 'Raises VO₂max and speed endurance.', 'high', ['reps', 'repDist', 'recovery']),
  T('track-intervals', 'Track intervals', 'speed', 'oval', 'Measured repetitions on a 400 m track.', 'Precise pacing practice at VO₂max pace.', 'high', ['reps', 'repDist', 'recovery']),
  T('repetitions', 'Repetitions', 'speed', 'repeat', 'Short fast reps with full recovery.', 'Develops speed, economy and form at pace.', 'high', ['reps', 'repDist', 'recovery']),
  T('hill-repeats', 'Hill repeats', 'speed', 'hill', 'Hard uphill efforts, easy jog back down.', 'Strength, power and running economy.', 'high', ['reps', 'grade', 'recovery']),
  T('speed-work', 'Short speed work', 'speed', 'flash', 'Fast efforts of 100–300 m.', 'Neuromuscular speed and turnover.', 'high', ['reps', 'repDist']),
  T('sprints', 'Sprint session', 'speed', 'sprint', 'Near-maximal sprints with long rests.', 'Top-end speed and power.', 'high', ['reps', 'repDist', 'recovery']),

  T('tempo', 'Tempo run', 'tempo', 'flame', 'Comfortably hard running for 20–40 minutes.', 'Raises lactate threshold so faster paces feel easier.', 'high', ['target', 'hr']),
  T('threshold', 'Threshold run', 'tempo', 'gauge', 'Running right at lactate threshold.', 'Pushes the threshold upward.', 'high', ['target', 'hr']),
  T('cruise', 'Cruise intervals', 'tempo', 'waves', 'Threshold-pace reps with short recoveries.', 'More time at threshold with less strain.', 'high', ['reps', 'repDist', 'recovery']),
  T('sustained-tempo', 'Sustained tempo', 'tempo', 'hourglass', 'Long continuous effort just under threshold.', 'Builds stamina for half-marathon and beyond.', 'high', ['target']),

  T('strides', 'Strides', 'technique', 'spark', 'Easy run finished with 6–10 relaxed accelerations.', 'Form and turnover without fatigue.', 'low', ['reps']),
  T('drills', 'Running drills', 'technique', 'ladder', 'A-skips, B-skips, high knees and bounding.', 'Coordination, posture and elastic strength.', 'low', ['drills']),
  T('form', 'Form-focused session', 'technique', 'target', 'Easy running with attention on posture and foot strike.', 'Efficiency and injury resilience.', 'low', ['cadence']),
  T('cadence', 'Cadence session', 'technique', 'metronome', 'Running to a target step rate.', 'Reduces overstriding and impact.', 'low', ['cadence']),

  T('fartlek', 'Fartlek', 'mixed', 'shuffle', 'Unstructured "speed play" surges by feel.', 'Pace changes and fun variety.', 'moderate', ['surges']),
  T('progression', 'Progression run', 'mixed', 'trend', 'Each segment a little faster than the last.', 'Pacing control and finishing strength.', 'moderate', ['splits']),
  T('negative-split', 'Negative split', 'mixed', 'split', 'Second half faster than the first.', 'Discipline at the start, strength at the end.', 'moderate', ['splits']),
  T('mixed-pace', 'Mixed-pace workout', 'mixed', 'mix', 'Blocks at several different paces.', 'Teaches you to shift gears.', 'moderate', ['target']),
  T('ladder', 'Ladder intervals', 'mixed', 'ladder', 'Reps climbing in length, e.g. 200-400-600-800.', 'Combines speed and stamina.', 'high', ['reps', 'recovery']),
  T('pyramid', 'Pyramid intervals', 'mixed', 'pyramid', 'Reps up then down, e.g. 400-800-1200-800-400.', 'Speed endurance with variety.', 'high', ['reps', 'recovery']),

  T('pace-5k', '5K race-pace workout', 'race', 'flag', 'Reps at goal 5K pace.', 'Locks in 5K rhythm.', 'high', ['target', 'reps', 'repDist']),
  T('pace-10k', '10K race-pace workout', 'race', 'flag', 'Reps or blocks at goal 10K pace.', 'Specific 10K endurance.', 'high', ['target', 'reps', 'repDist']),
  T('pace-hm', 'Half-marathon pace workout', 'race', 'flag', 'Sustained blocks at goal half-marathon pace.', 'Race-specific stamina.', 'moderate', ['target']),
  T('pace-m', 'Marathon pace workout', 'race', 'flag', 'Long blocks at goal marathon pace.', 'Fuel and pacing rehearsal.', 'moderate', ['target']),
  T('race-sim', 'Race simulation', 'race', 'crown', 'A dress rehearsal or the race itself.', 'Tests fitness, kit and routine.', 'high', ['result']),
  T('time-trial', 'Time trial', 'race', 'stopwatch', 'All-out solo effort over a set distance.', 'Benchmarks fitness and sets training paces.', 'high', ['result']),
  T('fitness-test', 'Fitness test', 'race', 'pulse', 'Standard test such as a Cooper 12-minute run.', 'Tracks progress over months.', 'high', ['result', 'hr']),

  T('treadmill', 'Treadmill run', 'terrain', 'treadmill', 'Indoor running on a belt.', 'Controlled pace, any weather.', 'low', ['incline']),
  T('trail', 'Trail run', 'terrain', 'tree', 'Off-road paths with roots, rocks and climbs.', 'Strength, balance and joy.', 'moderate', ['surface']),
  T('cross-country', 'Cross-country run', 'terrain', 'compass', 'Grass, mud and hills, often in races.', 'Rugged strength and racing grit.', 'moderate', ['surface']),
  T('track', 'Track run', 'terrain', 'oval', 'Steady running on the track.', 'Measured, flat, predictable.', 'low'),
  T('road', 'Road run', 'terrain', 'road', 'General running on roads and pavements.', 'Everyday miles.', 'low'),
];

export const ICON_CHOICES = ['leaf', 'bolt', 'flame', 'road', 'heart', 'spark', 'tree', 'crown', 'wind', 'target', 'mix', 'compass'];

let custom = [];
export function setCustomTypes(list) { custom = (list || []).map(c => ({ fields: [], intensity: 'moderate', ...c, cat: 'custom', custom: true })); }
export const allTypes = () => [...TYPES, ...custom];
export function typeById(id) { return id === 'rest' ? REST : allTypes().find(t => t.id === id) || { id, name: 'Run', cat: 'custom', icon: 'road', desc: '', purpose: '', fields: [], intensity: 'moderate' }; }
export const catById = id => CATEGORIES.find(c => c.id === id) || CATEGORIES[CATEGORIES.length - 1];
export const catOfType = id => (id === 'rest' ? { id: 'rest', name: 'Rest', short: 'Rest', color: '#5b5670', family: '-' } : catById(typeById(id).cat));
export const familyOf = typeId => catOfType(typeId).family;
export const isQuality = typeId => ['speed', 'tempo', 'race'].includes(typeById(typeId).cat);
