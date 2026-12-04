import { esc, fmtDate, fmtPace, fmtKm } from '../../util.js';
import { icon } from '../../art/icons.js';
import { creatureSVG } from '../../art/creatures.js';
import { S, W, actions } from '../../store.js';
import { on, onChangeAct, refresh, modal, toast } from '../core.js';
import { creatureCard, rarityPill, progress, rarityColor } from '../components.js';
import { TIERS, SPECIES, VARIANTS, SPECIALS, RARITIES, codexEntries, CODEX_SIZE, FAMILY_NAMES, FAM_LETTERS, rarityIdx } from '../../data/realms.js';
import { showRun } from '../runform.js';

export const title = 'Creature collection';
const st = { view: 'codex', rarity: '', tier: '', sort: 'new', hideUnknown: false };
const CODEX = codexEntries();

export function collectionBody(w, { readonly = false, state = st } = {}) {
  const found = w.codex;
  const pct = found.size / CODEX.length;
  const filt = e => (!state.rarity || e.rarity === state.rarity) && (state.tier === '' || String(e.tier) === state.tier);
  const realmStats = TIERS.map(t => { const all = CODEX.filter(e => e.tier === t.id); return { t, n: all.filter(e => found.has(e.key)).length, of: all.length }; });
  const head = `<div class="plaques" style="margin-bottom:16px">
    <div class="plaque"><div class="k">${icon('egg', 15)} Codex completion</div><div class="v">${Math.round(pct * 100)}<small>%</small></div><div class="s">${found.size} of ${CODEX.length} entries</div>${progress(pct, { cls: 'thin' })}</div>
    <div class="plaque"><div class="k">Creatures earned</div><div class="v">${w.collection.length}</div><div class="s">One per run, plus bonus finds</div></div>
    ${RARITIES.slice(2).map(r => `<div class="plaque"><div class="k"><span style="color:${r.color}">●</span> ${r.name}</div><div class="v">${w.collection.filter(c => c.rarity === r.id).length}</div></div>`).join('')}
  </div>`;
  const filters = `<div class="filters"><div class="tabs">${[['codex', 'Codex by realm'], ['mine', 'All finds']].map(([v, l]) => `<button class="${state.view === v ? 'on' : ''}" data-act="cvview" data-v="${v}">${l}</button>`).join('')}</div>
    <label class="field"><span>Rarity</span><select data-change="cfilt" data-k="rarity"><option value="">All rarities</option>${RARITIES.map(r => `<option value="${r.id}" ${state.rarity === r.id ? 'selected' : ''}>${r.name}</option>`).join('')}</select></label>
    <label class="field"><span>Distance realm</span><select data-change="cfilt" data-k="tier"><option value="">All realms</option>${TIERS.map(t => `<option value="${t.id}" ${state.tier === String(t.id) ? 'selected' : ''}>${esc(t.realm)} (${t.min}–${t.max === Infinity ? '∞' : +t.max.toFixed(1)} km)</option>`).join('')}<option value="-1" ${state.tier === '-1' ? 'selected' : ''}>Special finds</option></select></label>
    ${state.view === 'mine' ? `<label class="field"><span>Sort</span><select data-change="cfilt" data-k="sort"><option value="new" ${state.sort === 'new' ? 'selected' : ''}>Newest first</option><option value="old" ${state.sort === 'old' ? 'selected' : ''}>Oldest first</option><option value="rar" ${state.sort === 'rar' ? 'selected' : ''}>Rarest first</option></select></label>` : `<label class="chk"><input type="checkbox" data-change="cfilt" data-k="hideUnknown" ${state.hideUnknown ? 'checked' : ''}> Hide undiscovered</label>`}</div>`;

  if (state.view === 'mine') {
    let list = w.collection.filter(filt);
    list = list.sort(state.sort === 'old' ? (a, b) => a.date.localeCompare(b.date) : state.sort === 'rar' ? (a, b) => rarityIdx(b.rarity) - rarityIdx(a.rarity) || b.date.localeCompare(a.date) : (a, b) => b.date.localeCompare(a.date));
    return head + filters + (list.length ? `<div class="cgrid">${list.slice(0, 240).map(c => creatureCard(c, { act: readonly ? 'fcreature' : 'creature' })).join('')}</div>${list.length > 240 ? `<p class="note" style="margin-top:12px">Showing the first 240 of ${list.length}. Narrow with filters to see more.</p>` : ''}` : '<div class="empty">No creatures match these filters.</div>');
  }
  const bands = [...TIERS.map(t => ({ t, entries: CODEX.filter(e => e.tier === t.id) })), { t: { id: -1, realm: 'Special finds', blurb: 'Hidden, seasonal and relic finds that appear alongside your main creature.', sky: ['#22182e', '#0c0912'], min: 0, max: 0 }, entries: CODEX.filter(e => e.tier === -1) }]
    .filter(b => state.tier === '' || String(b.t.id) === state.tier);
  return head + filters + bands.map(({ t, entries }) => {
    const es = entries.filter(e => !state.rarity || e.rarity === state.rarity).filter(e => !state.hideUnknown || found.has(e.key));
    if (!es.length) return '';
    const n = entries.filter(e => found.has(e.key)).length;
    return `<section class="realm-band" style="--sky1:${t.sky[0]};--sky2:${t.sky[1]}"><header><h2>${esc(t.realm)}</h2>${t.id >= 0 ? `<span class="pill">${t.min}–${t.max === Infinity ? '∞' : +t.max.toFixed(1)} km</span>` : ''}<span class="note">${n} of ${entries.length} discovered</span><p>${esc(t.blurb)}</p></header>
    <div class="cgrid" style="grid-template-columns:repeat(auto-fill,minmax(132px,1fr))">${es.map(e => {
      const f = found.get(e.key);
      if (!f) return creatureCard(e, { unknown: true });
      const last = f.items[f.items.length - 1];
      return creatureCard({ ...e, id: last.id, date: f.first, radiant: f.items.some(i => i.radiant) }, { count: f.count, act: readonly ? 'fcreature' : 'creature' });
    }).join('')}</div></section>`;
  }).join('');
}

export function render() {
  return `<div class="page-head"><div><h1>Creature collection</h1><p>Distance picks the realm, your workout type picks the species, and your effort-adjusted pace picks its hue. Undiscovered entries wait as silhouettes.</p></div>
  <div class="acts"><button class="btn" data-act="howcol">${icon('scroll', 18)} How creatures work</button></div></div>${collectionBody(W())}`;
}

export function showCreature(key, id, w = W(), readonly = false) {
  const f = w.codex.get(key);
  if (!f) return;
  const inst = (id && f.items.find(i => i.id === id)) || f.items[f.items.length - 1];
  const e = CODEX.find(x => x.key === key) || inst;
  const tier = inst.tier >= 0 ? TIERS[inst.tier] : null;
  const fav = (S().profile.favCreatures || []).includes(key);
  const relax = inst.fam === 'A' ? 45 : 0;
  const body = `<div class="grid g2" style="align-items:start">
    <div style="border-radius:18px;background:linear-gradient(160deg,${tier ? tier.sky[0] : '#22182e'},${tier ? tier.sky[1] : '#0c0912'});padding:16px;border:1px solid var(--line)">${creatureSVG(inst, { title: inst.name })}</div>
    <div><div class="row wrap" style="gap:8px">${rarityPill(inst.rarity)}${inst.radiant ? '<span class="pill" style="color:#fff6d0;border-color:#ff5d8f">Radiant edition</span>' : ''}<span class="pill">${tier ? esc(tier.realm) : 'Special find'}</span></div>
    <p style="margin-top:12px;font-size:16px">${esc(inst.lore)}</p>
    <div class="kv" style="margin-top:14px"><div><b>${f.count}</b><span>Times earned</span></div><div><b>${fmtDate(f.first)}</b><span>First found</span></div>${tier ? `<div><b>${esc(FAMILY_NAMES[inst.fam])}</b><span>Workout family</span></div>` : ''}</div>
    ${tier ? `<h3 style="margin:16px 0 8px">Hues in ${esc(tier.realm)}</h3><div class="list">${VARIANTS.map((v, i) => `<div class="row" style="justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--line)"><span><span style="color:${v.pal.b}">●</span> ${v.name}${w.codex.has(`${inst.tier}-${inst.famIdx}-${i}`) ? ' ' + icon('check', 14, 'inline') : ''}</span><span class="note">${i === 0 ? 'Any pace' : `${fmtPace(tier.th[i - 1] + relax)}/km or faster`}</span></div>`).join('')}</div><p class="note" style="margin-top:6px">Paces are effort-adjusted: climbing, trails and interval work earn credit${relax ? '; easy-family runs get 45 s/km of grace' : ''}.</p>`
      : `<p class="note" style="margin-top:12px"><b class="ink2">How to find it:</b> ${esc(SPECIALS.find(s => 'S-' + s.id === key)?.rule || '')}</p>`}
    <h3 style="margin:16px 0 8px">Earned on</h3><div class="list">${[...f.items].reverse().slice(0, 8).map(i => `<button class="lrow" ${!readonly && i.runId && !i.runId.startsWith('prog_') ? `data-crun="${i.runId}"` : ''} style="grid-template-columns:minmax(0,1fr) auto"><span>${fmtDate(i.date, 'long')}</span><span class="note">${i.radiant ? 'Radiant' : ''}</span></button>`).join('')}</div></div></div>`;
  const m = modal({ title: inst.name, icon: 'egg', size: 'wide', body, foot: readonly ? '' : `<button class="btn ${fav ? 'gold' : ''}" data-fav>${icon('star', 16)} ${fav ? 'On your profile' : 'Show on profile'}</button>${inst.runId && !String(inst.runId).startsWith('prog_') ? `<button class="btn" data-run>${icon('run', 16)} View the run that unlocked it</button>` : ''}` });
  m.el.querySelector('[data-fav]')?.addEventListener('click', () => { actions.toggleFav('creature', key); m.close(); toast(fav ? 'Removed from profile showcase.' : 'Added to your profile showcase.', 'star'); });
  m.el.querySelector('[data-run]')?.addEventListener('click', () => { m.close(); showRun(inst.runId); });
  m.el.querySelectorAll('[data-crun]').forEach(b => b.addEventListener('click', () => { m.close(); showRun(b.dataset.crun); }));
}

on('cvview', el => { st.view = el.dataset.v; refresh(); });
onChangeAct('cfilt', el => { st[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value; refresh(); });
on('howcol', () => modal({ title: 'How creatures work', icon: 'scroll', size: 'mid', body: `<div class="stack">
  <p><b>Every run summons one creature.</b> Its realm comes from the distance you ran:</p>
  <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Realm</th><th>Distance</th><th class="n">Azure</th><th class="n">Amethyst</th><th class="n">Gilded</th></tr></thead><tbody>${TIERS.map(t => `<tr><td>${esc(t.realm)}</td><td class="nw">${t.min}–${t.max === Infinity ? '∞' : +t.max.toFixed(1)} km</td>${t.th.map(x => `<td class="n">${fmtPace(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="note">Hue thresholds are effort-adjusted pace per km and relax as distance grows, so a fast 30 km is valued fairly against a fast 5 km.</p>
  <p><b>Species come from the workout family.</b> ${Object.entries(FAMILY_NAMES).map(([k, v]) => `${v}`).join(', ')}: each has its own species in every realm, so a tempo run and an easy run of the same distance summon different creatures.</p>
  <p><b>Rarity</b> rises with realm and hue: Common and Uncommon in the near realms, Rare to Legendary in the far ones, and Mythical only for a Gilded run of 30 km or more. Setting a personal best makes a <b>Radiant edition</b>.</p>
  <p><b>Bonus finds</b> appear for dawn and night runs, big climbs, each season's first 5 km+ run, personal bests and finished programs. Some are hidden until found.</p>
  <p class="note">Rewards are recomputed from your run history, so editing or deleting a run updates its creature and never creates duplicates.</p></div>` }));
on('fcreature', () => {});
export { FAM_LETTERS, SPECIES, rarityColor, fmtKm };
