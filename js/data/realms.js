// The bestiary of Vaelmoor.
// DISTANCE picks the realm (tier). WORKOUT FAMILY picks the species inside it.
// EFFORT-ADJUSTED PACE, calibrated per realm, picks the hue (variant) which feeds rarity.
import { typeById, catOfType } from './workouts.js';
import { fmtPace } from '../util.js';

export const RARITIES = [
  { id: 'common', name: 'Common', color: '#b9b3c6' },
  { id: 'uncommon', name: 'Uncommon', color: '#3fd17f' },
  { id: 'rare', name: 'Rare', color: '#4b9dff' },
  { id: 'epic', name: 'Epic', color: '#b57bff' },
  { id: 'legendary', name: 'Legendary', color: '#f5a83a' },
  { id: 'mythical', name: 'Mythical', color: '#ff5d8f' },
];
export const rarityIdx = id => RARITIES.findIndex(r => r.id === id);

export const VARIANTS = [
  { id: 'verdant', name: 'Verdant', pal: { b: '#3fb877', d: '#145a37', l: '#b9f5d2', a: '#e6ffb0', g: '#4cf09a' } },
  { id: 'azure', name: 'Azure', pal: { b: '#3a8fe6', d: '#123a73', l: '#c4e2ff', a: '#8af4ff', g: '#59b2ff' } },
  { id: 'amethyst', name: 'Amethyst', pal: { b: '#9757e6', d: '#371a68', l: '#e6ceff', a: '#ff9fe9', g: '#b98bff' } },
  { id: 'gilded', name: 'Gilded', pal: { b: '#e1a93a', d: '#6e420e', l: '#fff1bd', a: '#fffbe9', g: '#ffd26a' } },
];

const FAM = { A: 0, B: 1, C: 2, D: 3 };
export const FAMILY_NAMES = { A: 'Easy & recovery', B: 'Endurance', C: 'Speed, tempo & race', D: 'Form, mixed & terrain' };

// thresholds = [azure, amethyst, gilded] effort-adjusted pace in sec/km (must be at or under)
export const TIERS = [
  { id: 0, realm: 'Glimmerwood', min: 0, max: 2, arch: 'wisp', base: 0, th: [390, 315, 260], blurb: 'A twilight forest where lantern-spirits drift between silver birches.', sky: ['#1a2a3c', '#0d1220'] },
  { id: 1, realm: 'Mossdeep Hollow', min: 2, max: 5, arch: 'beast', base: 0, th: [405, 330, 275], blurb: 'Ferny valleys full of quick-footed kits and hollow-dwellers.', sky: ['#183226', '#0b1512'] },
  { id: 2, realm: 'Emberfen', min: 5, max: 8, arch: 'newt', base: 0, th: [420, 345, 290], blurb: 'Warm marshes lit by glowing peat, home of the fire-newts.', sky: ['#3a1d17', '#140b0b'] },
  { id: 3, realm: 'Stormcrest Aerie', min: 8, max: 12, arch: 'bird', base: 1, th: [430, 355, 300], blurb: 'Wind-carved cliffs where thunder-owls nest above the clouds.', sky: ['#1f2440', '#0b0d1a'] },
  { id: 4, realm: 'Tidewyrm Coast', min: 12, max: 16, arch: 'serpent', base: 1, th: [440, 365, 310], blurb: 'Bioluminescent reefs ruled by coiling sea-wyrms.', sky: ['#0f2d3a', '#06131a'] },
  { id: 5, realm: 'Ashen Expanse', min: 16, max: 21.0975, arch: 'phoenix', base: 2, th: [450, 375, 320], blurb: 'Endless dunes of warm ash, where firebirds are reborn.', sky: ['#3a2212', '#140c06'] },
  { id: 6, realm: 'Starfall Reaches', min: 21.0975, max: 30, arch: 'stag', base: 2, th: [465, 390, 335], blurb: 'High meadows where fallen stars graze among celestial herds.', sky: ['#1d1840', '#090718'] },
  { id: 7, realm: 'Drakeheart Spire', min: 30, max: Infinity, arch: 'dragon', base: 3, th: [480, 410, 355], blurb: 'The ancient spire of the elder drakes. Few reach it.', sky: ['#2e1230', '#0e0610'] },
];

const S = (name, lore) => ({ name, lore });
export const SPECIES = [
  [S('Lumenwisp', 'A gentle lantern-spirit that brightens with every unhurried step.'), S('Driftmote', 'Drifts for hours on night breezes, never tiring.'), S('Sparkflit', 'A crackling sprite that darts between branches in bursts.'), S('Hushling', 'A shy wisp crowned with three flames. It studies how you move.')],
  [S('Mossfox', 'A soft-pawed fox that naps in sunlit moss.'), S('Thistlekit', 'A patient wanderer that roams every ridge of the hollow.'), S('Briarlynx', 'Tufted, sharp-eyed and impossibly quick on the turn.'), S('Fernhare', 'Long-eared and nimble, it hops across any terrain.')],
  [S('Cindernewt', 'Basks on warm stones; its glow pulses slowly when calm.'), S('Fenglider', 'Spreads glowing membranes to glide across the marsh.'), S('Blazeskink', 'A spiked skink whose crest flares when it sprints.'), S('Mirelurk', 'A lumpy, curious newt that explores every channel.')],
  [S('Galeowl', 'A round-eyed owl that rides warm thermals in silence.'), S('Cloudpiper', 'Its long tail streams behind it for miles.'), S('Thunderkite', 'Dives through storms faster than the lightning.'), S('Stormgriff', 'Half-owl, half-lion. Adapts to any sky.')],
  [S('Reefcoil', 'A drowsy serpent that loops around sunken arches.'), S('Tidewhisper', 'Follows ocean currents across whole seas.'), S('Surgefang', 'Strikes in a flash of foam and spray.'), S('Pearlmaw', 'Carries a glowing pearl it found on a strange journey.')],
  [S('Ashwing', 'A calm firebird that warms travellers at night.'), S('Pyrelark', 'Sings at dawn and flies until dusk without landing.'), S('Embercrest', 'Its crest ignites at speed and leaves trails of sparks.'), S('Sunfire Roc', 'A vast bird with a crown of flame, master of every wind.')],
  [S('Starhart', 'A serene stag whose antlers hold quiet starlight.'), S('Moonstag', 'Bears a crescent mark; it wanders the reaches all night.'), S('Comethoof', 'Leaves a comet trail with every bounding stride.'), S('Nebulelk', 'A drifting elk woven from nebula mist.')],
  [S('Aurelith Drake', 'An elder drake of slow, patient fire.'), S('Obsidrake', 'Its obsidian wings have crossed the whole world.'), S('Skyrender', 'Fastest of the drakes; it splits the clouds in two.'), S('Vaelor the Wyrmking', 'Crowned sovereign of the spire, keeper of every path.')],
];

// Bonus finds that drop alongside the main creature.
export const SPECIALS = [
  { id: 'dawnwick', name: 'Dawnwick Lantern', kind: 'relic', art: 'lantern', rarity: 'rare', hidden: true, rule: 'Start a run before 06:00.', lore: 'A lantern that only lights for those who greet the sunrise on foot.' },
  { id: 'nocturne', name: 'Nocturne Moth', kind: 'creature', art: 'moth', rarity: 'rare', hidden: true, rule: 'Start a run at 21:00 or later.', lore: 'Silver-winged, it follows night runners home.' },
  { id: 'cragheart', name: 'Cragheart Golem', kind: 'creature', art: 'golem', rarity: 'epic', hidden: true, rule: 'Climb 300 m or more in one run.', lore: 'Wakes only when the ground tilts steeply under your feet.' },
  { id: 'frostmane', name: 'Frostmane', kind: 'seasonal', art: 'frost', rarity: 'rare', season: 'Winter', months: [11, 0, 1], rule: 'Your first run of 5 km+ each Frost Season (Dec–Feb).', lore: 'An ice-maned stag seen only in the Frost Season.' },
  { id: 'bloomhart', name: 'Bloomhart', kind: 'seasonal', art: 'bloom', rarity: 'rare', season: 'Spring', months: [2, 3, 4], rule: 'Your first run of 5 km+ each Bloom Season (Mar–May).', lore: 'A blossom-tailed kit that appears with the first flowers.' },
  { id: 'sunscale', name: 'Sunscale', kind: 'seasonal', art: 'sun', rarity: 'rare', season: 'Summer', months: [5, 6, 7], rule: 'Your first run of 5 km+ each Sun Season (Jun–Aug).', lore: 'A golden newt that basks on midsummer paths.' },
  { id: 'emberleaf', name: 'Emberleaf Owl', kind: 'seasonal', art: 'leafowl', rarity: 'rare', season: 'Autumn', months: [8, 9, 10], rule: 'Your first run of 5 km+ each Ember Season (Sep–Nov).', lore: 'Feathered in falling leaves; hoots as the days shorten.' },
  { id: 'oathstone', name: 'Oathstone', kind: 'relic', art: 'oathstone', rarity: 'legendary', rule: 'Complete a training program.', lore: 'A rune-carved stone that remembers every promise you kept.' },
  { id: 'hourglass', name: 'Chronoshard', kind: 'relic', art: 'hourglass', rarity: 'epic', hidden: true, rule: 'Set a new personal best at 5K, 10K, half or marathon.', lore: 'Sand that runs backwards: a shard of time you won back.' },
];

export const tierFor = km => TIERS.find(t => km >= t.min && km < t.max) || TIERS[0];
export const speciesKey = (tier, fam) => `${tier}-${fam}`;
export const entryKey = (tier, fam, v) => `${tier}-${fam}-${v}`;
export const CODEX_SIZE = TIERS.length * 4 * VARIANTS.length;

export function familyOfType(typeId) {
  const t = typeById(typeId);
  if (t.custom && t.family) return t.family;
  return catOfType(typeId).family;
}

// Effort-adjusted pace: credit for climbing and rough terrain; speed sessions credited
// for their work-rep pace when segments exist; easy family gets a relaxed scale so
// genuinely easy running can still earn colour.
export function effortPace(run) {
  let pace = run.duration / run.distance;
  const cat = typeById(run.typeId).cat;
  const work = (run.segments || []).filter(s => s.kind === 'work' && s.distance > 0 && s.duration > 0);
  if (['speed', 'tempo', 'race'].includes(cat) && work.length) {
    const d = work.reduce((a, s) => a + s.distance * (s.reps || 1), 0), t = work.reduce((a, s) => a + s.duration * (s.reps || 1), 0);
    pace = Math.min(pace, (t / d + pace) / 2);
  } else if (['speed'].includes(cat)) pace -= 15;
  pace -= 0.7 * ((run.elevation || 0) / run.distance);
  if (['trail', 'cross-country'].includes(run.typeId)) pace -= 8;
  return pace;
}

export function variantFor(run, tier) {
  const fam = familyOfType(run.typeId);
  const relax = fam === 'A' ? 45 : 0;
  const p = effortPace(run);
  let v = 0;
  tier.th.forEach((t, i) => { if (p <= t + relax) v = i + 1; });
  return { v, pace: p, relax };
}

export function rarityFor(tier, v) {
  const bonus = [0, 0, 1, 2][v];
  return RARITIES[Math.min(5, tier.base + bonus)].id;
}

export function collectibleFor(run, { pr = false } = {}) {
  const tier = tierFor(run.distance);
  const fam = familyOfType(run.typeId);
  const { v, pace, relax } = variantFor(run, tier);
  const sp = SPECIES[tier.id][FAM[fam]];
  const variant = VARIANTS[v];
  const next = tier.th[v];
  return {
    id: 'c_' + run.id, runId: run.id, date: run.date, kind: 'creature',
    tier: tier.id, fam, famIdx: FAM[fam], v, key: entryKey(tier.id, FAM[fam], v), speciesKey: speciesKey(tier.id, FAM[fam]),
    name: `${variant.name} ${sp.name}`, base: sp.name, lore: sp.lore, variant: variant.id, rarity: rarityFor(tier, v),
    radiant: pr,
    why: {
      realm: `${run.distance.toFixed(2)} km falls in ${tier.realm} (${tier.min}–${tier.max === Infinity ? '∞' : +tier.max.toFixed(1)} km).`,
      species: `${typeById(run.typeId).name} belongs to the ${FAMILY_NAMES[fam]} family, whose ${tier.realm} species is the ${sp.name}.`,
      hue: v === 3 ? `Effort-adjusted pace ${fmtPace(pace)}/km beat the Gilded mark of ${fmtPace(tier.th[2] + relax)}/km for this realm.`
        : `Effort-adjusted pace ${fmtPace(pace)}/km earned ${variant.name}. ${fmtPace(next + relax)}/km here would reach ${VARIANTS[v + 1].name}.`,
    },
  };
}

export function specialsFor(run, { pr = false, seasonTaken = new Set() } = {}) {
  const out = [];
  const m = Number(run.date.slice(5, 7)) - 1;
  const hour = run.time ? Number(run.time.slice(0, 2)) : null;
  for (const s of SPECIALS) {
    let ok = false;
    if (s.id === 'dawnwick') ok = hour !== null && hour < 6;
    else if (s.id === 'nocturne') ok = hour !== null && hour >= 21;
    else if (s.id === 'cragheart') ok = (run.elevation || 0) >= 300;
    else if (s.months) {
      const sk = `${s.id}-${m === 11 ? Number(run.date.slice(0, 4)) + 1 : run.date.slice(0, 4)}`;
      ok = s.months.includes(m) && run.distance >= 5 && !seasonTaken.has(sk);
      if (ok) seasonTaken.add(sk);
    }
    else if (s.id === 'hourglass') ok = pr;
    if (ok) out.push(special(s, run.date, run.id));
  }
  return out;
}
export const special = (s, date, runId) => ({ id: `s_${s.id}_${runId || date}`, runId, date, kind: 'special', key: 'S-' + s.id, specialId: s.id, name: s.name, base: s.name, lore: s.lore, rarity: s.rarity, variant: s.art, why: { realm: s.rule } });

// Every codex slot, for the collection grid (discovered or silhouette).
export function codexEntries() {
  const out = [];
  TIERS.forEach(t => SPECIES[t.id].forEach((sp, f) => VARIANTS.forEach((v, vi) => out.push({ key: entryKey(t.id, f, vi), tier: t.id, famIdx: f, v: vi, name: `${v.name} ${sp.name}`, base: sp.name, rarity: rarityFor(t, vi), variant: v.id }))));
  SPECIALS.forEach(s => out.push({ key: 'S-' + s.id, special: s, name: s.name, rarity: s.rarity, variant: s.art, tier: -1 }));
  return out;
}
export const FAM_LETTERS = ['A', 'B', 'C', 'D'];
