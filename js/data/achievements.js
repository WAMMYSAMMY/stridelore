// Achievement library. Each one reads a metric from the replay context `m`.
// lower:true means "at or below target" (times), progress = target / value.
export const ACH_CATS = [
  { id: 'distance', name: 'Distance', shape: 'cup' },
  { id: 'consistency', name: 'Consistency', shape: 'medal' },
  { id: 'workout', name: 'Workouts', shape: 'shield' },
  { id: 'improvement', name: 'Improvement', shape: 'star' },
  { id: 'program', name: 'Training programs', shape: 'crown' },
  { id: 'collection', name: 'Collection', shape: 'gem' },
  { id: 'special', name: 'Special & hidden', shape: 'orb' },
];
export const ACH_XP = { common: 25, uncommon: 50, rare: 100, epic: 200, legendary: 400 };

const A = (id, name, cat, rarity, icon, desc, metric, target, extra = {}) => ({ id, name, cat, rarity, icon, desc, metric, target, xp: ACH_XP[rarity], ...extra });
const bt = (m, ...ids) => ids.reduce((a, id) => a + (m.byType[id] || 0), 0);
const bc = (m, id) => m.byCat[id] || 0;
const rarAtLeast = (m, idx) => m.rarityCount.slice(idx).reduce((a, b) => a + b, 0);

export const ACHIEVEMENTS = [
  // Distance
  A('first-run', 'First Footfall', 'distance', 'common', 'road', 'Complete your first run in Vaelmoor.', m => m.runs, 1),
  A('first-5k', 'The Fivefold Path', 'distance', 'common', 'flag', 'Complete a run of 5 km or more.', m => m.longest, 5, { unit: 'km' }),
  A('first-10k', 'The Tenfold Path', 'distance', 'uncommon', 'flag', 'Complete a run of 10 km or more.', m => m.longest, 10, { unit: 'km' }),
  A('first-15k', 'Beyond the Treeline', 'distance', 'uncommon', 'tree', 'Complete a run of 15 km or more.', m => m.longest, 15, { unit: 'km' }),
  A('first-hm', 'Halfway to Legend', 'distance', 'rare', 'crown', 'Complete a half-marathon distance (21.1 km).', m => m.longest, 21.0975, { unit: 'km' }),
  A('first-30k', 'The Long Ascent', 'distance', 'epic', 'mountain', 'Complete a run of 30 km or more.', m => m.longest, 30, { unit: 'km' }),
  A('first-m', 'Marathon Sovereign', 'distance', 'legendary', 'crown', 'Complete a full marathon distance (42.2 km).', m => m.longest, 42.195, { unit: 'km' }),
  A('ultra', "Beyond the Map's Edge", 'distance', 'legendary', 'compass', 'Complete an ultra-distance run of 50 km.', m => m.longest, 50, { unit: 'km', hidden: true }),
  A('km-50', 'Fifty Leagues', 'distance', 'common', 'road', 'Accumulate 50 km.', m => m.km, 50, { unit: 'km' }),
  A('km-100', 'Centurion Road', 'distance', 'uncommon', 'road', 'Accumulate 100 km.', m => m.km, 100, { unit: 'km' }),
  A('km-250', 'Wayfarer of Two-Fifty', 'distance', 'uncommon', 'compass', 'Accumulate 250 km.', m => m.km, 250, { unit: 'km' }),
  A('km-500', 'Five Hundred Leagues', 'distance', 'rare', 'compass', 'Accumulate 500 km.', m => m.km, 500, { unit: 'km' }),
  A('km-1000', 'The Thousand-League Oath', 'distance', 'epic', 'crown', 'Accumulate 1,000 km.', m => m.km, 1000, { unit: 'km' }),
  A('km-2000', 'Cartographer of Vaelmoor', 'distance', 'legendary', 'compass', 'Accumulate 2,000 km.', m => m.km, 2000, { unit: 'km' }),
  A('km-5000', 'World-Walker', 'distance', 'legendary', 'infinity', 'Accumulate 5,000 km.', m => m.km, 5000, { unit: 'km' }),
  A('month-150', 'Moon of Many Leagues', 'distance', 'rare', 'moon', 'Run 150 km within one calendar month.', m => m.maxMonthKm, 150, { unit: 'km' }),
  A('year-1000', 'Annum of a Thousand', 'distance', 'epic', 'sun', 'Run 1,000 km within one calendar year.', m => m.maxYearKm, 1000, { unit: 'km' }),
  A('hours-100', 'The Hundred Hours', 'distance', 'rare', 'hourglass', 'Spend 100 hours running.', m => m.time / 3600, 100, { unit: 'h' }),

  // Consistency
  A('runs-10', 'Tenth Tale', 'consistency', 'common', 'repeat', 'Complete 10 runs.', m => m.runs, 10),
  A('runs-25', 'Quarter-Hundred', 'consistency', 'uncommon', 'repeat', 'Complete 25 runs.', m => m.runs, 25),
  A('runs-50', 'Fifty Chronicles', 'consistency', 'rare', 'repeat', 'Complete 50 runs.', m => m.runs, 50),
  A('runs-100', 'The Hundredfold', 'consistency', 'epic', 'repeat', 'Complete 100 runs.', m => m.runs, 100),
  A('runs-250', 'Saga Without End', 'consistency', 'legendary', 'infinity', 'Complete 250 runs.', m => m.runs, 250),
  A('streak-3', 'Three Dawns', 'consistency', 'common', 'flame', 'Run on 3 consecutive days.', m => m.maxStreak, 3, { unit: 'days' }),
  A('streak-7', 'Seven-Day Vigil', 'consistency', 'uncommon', 'flame', 'Run on 7 consecutive days (easy days count).', m => m.maxStreak, 7, { unit: 'days' }),
  A('streak-14', 'Fortnight of Flame', 'consistency', 'rare', 'flame', 'Run on 14 consecutive days. Stridelore never asks for more: rest is part of the path.', m => m.maxStreak, 14, { unit: 'days' }),
  A('week-4', 'Oathkeeper', 'consistency', 'uncommon', 'shield', 'Run 3+ times a week for 4 weeks in a row.', m => m.maxWeekStreak, 4, { unit: 'weeks' }),
  A('week-12', 'Season of the Oath', 'consistency', 'rare', 'shield', 'Run 3+ times a week for 12 weeks in a row.', m => m.maxWeekStreak, 12, { unit: 'weeks' }),
  A('week-26', 'Half-Year Oath', 'consistency', 'epic', 'shield', 'Run 3+ times a week for 26 weeks in a row.', m => m.maxWeekStreak, 26, { unit: 'weeks' }),
  A('week-52', 'The Unbroken Year', 'consistency', 'legendary', 'shield', 'Run 3+ times a week for 52 weeks in a row.', m => m.maxWeekStreak, 52, { unit: 'weeks' }),
  A('months-3', 'Rhythm of the Moons', 'consistency', 'rare', 'moon', 'Run 10+ times a month for 3 months in a row.', m => m.maxMonthStreak, 3, { unit: 'months' }),
  A('months-6', 'Six Moons Steady', 'consistency', 'epic', 'moon', 'Run 10+ times a month for 6 months in a row.', m => m.maxMonthStreak, 6, { unit: 'months' }),
  A('rest-10', 'The Wise Pause', 'consistency', 'uncommon', 'moon', 'Honour 10 planned rest days without running.', m => m.restHonored, 10),
  A('comeback', 'The Return', 'consistency', 'uncommon', 'trend', 'Come back with a run after three or more weeks away.', m => m.comebacks, 1, { hidden: true }),

  // Workouts
  A('easy-10', 'Gentle Strider', 'workout', 'common', 'leaf', 'Complete 10 easy or recovery runs.', m => bc(m, 'easy'), 10),
  A('easy-50', 'Master of the Easy Way', 'workout', 'rare', 'leaf', 'Complete 50 easy or recovery runs.', m => bc(m, 'easy'), 50),
  A('long-5', 'Long Road Initiate', 'workout', 'common', 'road', 'Complete 5 long runs.', m => bt(m, 'long', 'progression-long'), 5),
  A('long-25', 'Lord of Long Roads', 'workout', 'rare', 'road', 'Complete 25 long runs.', m => bt(m, 'long', 'progression-long'), 25),
  A('tempo-5', 'Tempered Steel', 'workout', 'uncommon', 'flame', 'Complete 5 tempo or threshold sessions.', m => bc(m, 'tempo'), 5),
  A('tempo-20', 'Threshold Warden', 'workout', 'rare', 'gauge', 'Complete 20 tempo or threshold sessions.', m => bc(m, 'tempo'), 20),
  A('speed-5', 'Lightning Initiate', 'workout', 'uncommon', 'bolt', 'Complete 5 speed sessions.', m => bc(m, 'speed'), 5),
  A('speed-25', 'Stormcaller', 'workout', 'rare', 'bolt', 'Complete 25 speed sessions.', m => bc(m, 'speed'), 25),
  A('hills-5', 'Hillbreaker', 'workout', 'uncommon', 'hill', 'Complete 5 hill-repeat sessions.', m => bt(m, 'hill-repeats'), 5),
  A('strides-10', 'Swift Form', 'workout', 'uncommon', 'spark', 'Complete 10 strides sessions.', m => bt(m, 'strides'), 10),
  A('form-10', 'Form Scholar', 'workout', 'uncommon', 'target', 'Complete 10 technique and form sessions.', m => bc(m, 'technique'), 10),
  A('types-5', 'Versatile Wanderer', 'workout', 'common', 'mix', 'Log 5 different workout types.', m => m.distinctTypes, 5),
  A('types-12', 'Many Paths', 'workout', 'rare', 'mix', 'Log 12 different workout types.', m => m.distinctTypes, 12),
  A('cats-8', 'Master of All Disciplines', 'workout', 'epic', 'crown', 'Log a workout in all 8 training categories.', m => m.distinctCats, 8),
  A('trail-5', 'Wildpath Walker', 'workout', 'uncommon', 'tree', 'Complete 5 trail or cross-country runs.', m => bt(m, 'trail', 'cross-country'), 5),
  A('treadmill-5', 'Indoor Alchemist', 'workout', 'common', 'treadmill', 'Complete 5 treadmill runs.', m => bt(m, 'treadmill'), 5),
  A('race-1', 'The Gauntlet Thrown', 'workout', 'uncommon', 'crown', 'Run a race, time trial or fitness test.', m => bt(m, 'race-sim', 'time-trial', 'fitness-test'), 1),
  A('negsplit-3', 'Second Wind', 'workout', 'uncommon', 'split', 'Complete 3 negative-split or progression runs.', m => bt(m, 'negative-split', 'progression', 'progression-long'), 3),

  // Improvement
  A('pr-1', 'First Record Shattered', 'improvement', 'common', 'stopwatch', 'Beat one of your own personal bests.', m => m.prImprove, 1),
  A('pr-10', 'Recordsmith', 'improvement', 'rare', 'stopwatch', 'Beat your personal bests 10 times.', m => m.prImprove, 10),
  A('pr-5k', 'The Faster Five', 'improvement', 'uncommon', 'trend', 'Improve your best 5K time.', m => m.prBy['5k'] || 0, 1),
  A('pr-10k', 'The Faster Ten', 'improvement', 'uncommon', 'trend', 'Improve your best 10K time.', m => m.prBy['10k'] || 0, 1),
  A('pr-hm', 'The Half Remade', 'improvement', 'rare', 'trend', 'Improve your best half-marathon time.', m => m.prBy.hm || 0, 1),
  A('sub-25', 'Sub-25 Sigil', 'improvement', 'rare', 'flash', 'Run 5K in under 25 minutes.', m => m.best['5k'] || Infinity, 1500, { lower: true, unit: 's' }),
  A('sub-50', 'Sub-50 Seal', 'improvement', 'epic', 'flash', 'Run 10K in under 50 minutes.', m => m.best['10k'] || Infinity, 3000, { lower: true, unit: 's' }),
  A('sub-2h', 'The Two-Hour Crown', 'improvement', 'rare', 'crown', 'Run a half-marathon in under 2 hours.', m => m.best.hm || Infinity, 7200, { lower: true, unit: 's' }),
  A('sub-20', 'Sub-20 Sovereign', 'improvement', 'legendary', 'flash', 'Run 5K in under 20 minutes.', m => m.best['5k'] || Infinity, 1200, { lower: true, unit: 's' }),
  A('elev-1000', 'Cloud Climber', 'improvement', 'uncommon', 'mountain', 'Climb 1,000 m in total.', m => m.elev, 1000, { unit: 'm' }),
  A('elev-5000', "The Mountain's Equal", 'improvement', 'rare', 'mountain', 'Climb 5,000 m in total.', m => m.elev, 5000, { unit: 'm' }),
  A('level-10', 'Ascendant', 'improvement', 'rare', 'star', 'Reach player level 10.', m => m.level, 10),
  A('level-25', 'Living Legend', 'improvement', 'legendary', 'star', 'Reach player level 25.', m => m.level, 25),

  // Programs
  A('sched-1', 'Plan Made Real', 'program', 'common', 'calendar', 'Complete a scheduled workout.', m => m.scheduled, 1),
  A('sched-25', 'Faithful to the Plan', 'program', 'uncommon', 'calendar', 'Complete 25 scheduled workouts.', m => m.scheduled, 25),
  A('sched-100', 'Disciple of the Plan', 'program', 'rare', 'calendar', 'Complete 100 scheduled workouts.', m => m.scheduled, 100),
  A('prog-1', 'Oath Fulfilled', 'program', 'rare', 'scroll', 'Complete a training program.', m => m.programs, 1),
  A('prog-3', 'Thrice Sworn', 'program', 'epic', 'scroll', 'Complete 3 training programs.', m => m.programs, 3),
  A('prog-half', 'Half-Marathon Graduate', 'program', 'epic', 'scroll', 'Complete a half-marathon preparation program.', m => m.programKinds.half || 0, 1),
  A('prog-marathon', 'Marathon Graduate', 'program', 'legendary', 'scroll', 'Complete a marathon preparation program.', m => m.programKinds.marathon || 0, 1),
  A('prog-speed', 'Speedforged', 'program', 'epic', 'bolt', 'Complete a 5K, 10K or speed-development program.', m => (m.programKinds.speed || 0) + (m.programKinds['5k'] || 0) + (m.programKinds['10k'] || 0), 1),

  // Collection
  A('col-10', 'Budding Keeper', 'collection', 'common', 'gem', 'Discover 10 codex entries.', m => m.unique, 10),
  A('col-25', 'Menagerie', 'collection', 'uncommon', 'gem', 'Discover 25 codex entries.', m => m.unique, 25),
  A('col-50', 'Grand Bestiary', 'collection', 'rare', 'gem', 'Discover 50 codex entries.', m => m.unique, 50),
  A('col-100', 'Keeper of Vaelmoor', 'collection', 'legendary', 'gem', 'Discover 100 codex entries.', m => m.unique, 100),
  A('realms-6', 'Far Traveller', 'collection', 'rare', 'compass', 'Find creatures in 6 different realms.', m => m.realmsVisited, 6),
  A('realm-species', 'Realm Warden', 'collection', 'rare', 'shield', 'Discover all four species of one realm.', m => m.realmSpecies, 1),
  A('realm-full', 'Realm Sovereign', 'collection', 'epic', 'crown', 'Discover all 16 hues of every species in one realm.', m => m.realmFull, 1),
  A('rare-10', 'Rare Collector', 'collection', 'uncommon', 'gem', 'Earn 10 collectibles of Rare rarity or higher.', m => rarAtLeast(m, 2), 10),
  A('epic-5', 'Arcane Hoard', 'collection', 'rare', 'gem', 'Earn 5 collectibles of Epic rarity or higher.', m => rarAtLeast(m, 3), 5),
  A('legend-1', 'Touched by Legend', 'collection', 'epic', 'star', 'Earn a Legendary collectible.', m => rarAtLeast(m, 4), 1),
  A('myth-1', 'Myth Made Flesh', 'collection', 'legendary', 'star', 'Earn a Mythical collectible.', m => m.rarityCount[5], 1, { hidden: true }),
  A('gilded-10', 'Gilded Hoard', 'collection', 'rare', 'sun', 'Earn 10 Gilded creatures.', m => m.gilded, 10),
  A('seasons-4', 'Wheel of Seasons', 'collection', 'epic', 'sun', 'Find all four seasonal creatures.', m => m.seasonals, 4),
  A('radiant-1', 'Radiant Find', 'collection', 'uncommon', 'spark', 'Earn a Radiant edition by setting a record on the run.', m => m.radiant, 1),

  // Special
  A('dawn-10', 'Dawnbreaker', 'special', 'uncommon', 'sun', 'Start 10 runs before 07:00.', m => m.early, 10),
  A('night-10', 'Moonwalker', 'special', 'uncommon', 'moon', 'Start 10 runs at 20:00 or later.', m => m.night, 10),
  A('new-year', 'First Light of the Year', 'special', 'rare', 'spark', 'Run on New Year\'s Day.', m => m.newYear, 1, { hidden: true }),
  A('challenge-1', 'Challenger', 'special', 'common', 'swords', 'Complete a challenge.', m => m.challenges, 1),
  A('challenge-10', 'Champion of Trials', 'special', 'rare', 'swords', 'Complete 10 challenges.', m => m.challenges, 10),
  A('event-1', 'Festival Hero', 'special', 'epic', 'swords', 'Complete a seasonal event.', m => m.events, 1),
  A('anniv', 'A Year on the Path', 'special', 'epic', 'hourglass', 'Still running one year after your first run.', m => m.daysSinceFirst, 365, { unit: 'days' }),
];
export const achById = id => ACHIEVEMENTS.find(a => a.id === id);
export function achProgress(a, m) {
  const v = a.metric(m);
  if (a.lower) return { value: v, pct: v === Infinity ? 0 : Math.min(1, a.target / v), done: v <= a.target };
  return { value: v, pct: Math.min(1, v / a.target), done: v >= a.target };
}

// Levels: cumulative XP to reach level L = 80·(L−1)²
export const xpForLevel = L => 80 * (L - 1) ** 2;
export const levelFor = xp => Math.floor(1 + Math.sqrt(Math.max(0, xp) / 80));
export const TITLES = [
  [1, 'Wanderer'], [5, 'Pathfinder'], [10, 'Trailwarden'], [15, 'Runeblade'], [20, 'Stormstrider'], [30, 'Mythrunner'], [40, 'Ascendant of Vaelmoor'],
];
export const titleFor = L => TITLES.filter(t => L >= t[0]).pop()[1];
// Cosmetic unlocks along the way
export const LEVEL_REWARDS = [
  { level: 2, kind: 'sigil', id: 'leaf', name: 'Leaf sigil' },
  { level: 3, kind: 'frame', id: 'bronze', name: 'Bronze frame' },
  { level: 5, kind: 'title', id: 'Pathfinder', name: 'Title: Pathfinder' },
  { level: 6, kind: 'sigil', id: 'flame', name: 'Flame sigil' },
  { level: 8, kind: 'frame', id: 'silver', name: 'Silver frame' },
  { level: 10, kind: 'title', id: 'Trailwarden', name: 'Title: Trailwarden' },
  { level: 12, kind: 'sigil', id: 'bolt', name: 'Storm sigil' },
  { level: 14, kind: 'frame', id: 'gold', name: 'Gold frame' },
  { level: 15, kind: 'title', id: 'Runeblade', name: 'Title: Runeblade' },
  { level: 17, kind: 'sigil', id: 'crown', name: 'Crown sigil' },
  { level: 20, kind: 'title', id: 'Stormstrider', name: 'Title: Stormstrider' },
  { level: 20, kind: 'frame', id: 'arcane', name: 'Arcane frame' },
  { level: 24, kind: 'sigil', id: 'star', name: 'Star sigil' },
  { level: 30, kind: 'title', id: 'Mythrunner', name: 'Title: Mythrunner' },
  { level: 30, kind: 'frame', id: 'mythic', name: 'Mythic frame' },
  { level: 40, kind: 'title', id: 'Ascendant of Vaelmoor', name: 'Title: Ascendant of Vaelmoor' },
];
