import { esc, fmtKm, fmtInt, fmtHours, fmtDate, uid, parseDuration, fmtDur } from '../../util.js';
import { icon } from '../../art/icons.js';
import { S, W, actions, snapshot, isDemo } from '../../store.js';
import { PERSONAS } from '../../seed.js';
import { on, modal, toast, confirmBox, copyText } from '../core.js';
import { avatar, progress, trophyTile, creatureCard, typeChip, runRow } from '../components.js';
import { achById, LEVEL_REWARDS, TITLES, ACHIEVEMENTS } from '../../data/achievements.js';
import { favouriteType } from '../../stats.js';
import { goalProgress } from './dashboard.js';
import { codexEntries } from '../../data/realms.js';

export const title = 'Profile';
const BASE_SIGILS = ['road', 'compass'];
const FRAMES = [['none', 'Plain', 1], ['bronze', 'Bronze', 3], ['silver', 'Silver', 8], ['gold', 'Gold', 14], ['arcane', 'Arcane', 20], ['mythic', 'Mythic', 30]];
const RAR = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

export function render() {
  const s = S(), w = W(), p = s.profile;
  const fav = favouriteType(w.runs);
  const favT = (p.favTrophies || []).filter(id => w.ach[id]?.unlocked);
  const favC = (p.favCreatures || []).filter(k => w.codex.has(k));
  const showcase = [...w.unlocked].sort((a, b) => RAR.indexOf(achById(b.id).rarity) - RAR.indexOf(achById(a.id).rarity) || b.date.localeCompare(a.date)).slice(0, 6);
  const sigils = [...BASE_SIGILS, ...LEVEL_REWARDS.filter(r => r.kind === 'sigil').map(r => r.id)];
  const sigilLv = id => LEVEL_REWARDS.find(r => r.kind === 'sigil' && r.id === id)?.level || 1;
  const titles = TITLES.filter(t => t[0] <= w.level).map(t => t[1]);
  const codex = codexEntries();
  return `<section class="profile-hero">${avatar(p, 110, w.level)}
    <div><div style="color:var(--gold2);font-family:var(--display)">${esc(w.title)} of Vaelmoor</div><h1>${esc(p.name)}</h1><p class="ink2" style="margin-top:4px">${p.motto ? `“${esc(p.motto)}” · ` : ''}${p.handle ? '@' + esc(p.handle) : '<a href="#" data-act="pfedit">set a username</a>'} · ${w.runs[0] ? 'running since ' + fmtDate(w.runs[0].date, 'month') : 'joined ' + fmtDate(p.since, 'month')}</p>
      <div class="row wrap" style="gap:18px;margin:12px 0 10px;font-size:14px"><span><b>${fmtInt(w.m.km)}</b> km</span><span><b>${w.m.runs}</b> runs</span><span><b>${fmtHours(w.m.time)}</b></span><span><b>${fmtInt(w.xp)}</b> XP</span>${fav ? `<span>Favourite: ${typeChip(fav)}</span>` : ''}</div>
      <div class="row" style="justify-content:space-between;font-size:13px"><span>Level ${w.level}</span><span class="mute">${fmtInt(w.levelInfo.cur)} / ${fmtInt(w.levelInfo.need)} XP</span></div>${progress(w.levelInfo.pct, { cls: 'xpbar' })}</div>
    <div class="stack"><button class="btn" data-act="pfedit">${icon('edit', 16)} Edit profile</button><a class="btn ghost" href="#trophies">${icon('cup', 16)} Cabinet</a></div></section>

  <section class="grid g2" style="margin-bottom:16px">
    <div class="card gilt"><div class="card-h"><h3>${icon('star', 18)} Featured trophies</h3><span class="note">Pick from any trophy's detail view</span></div>
      ${favT.length ? `<div class="shelf" style="grid-template-columns:repeat(auto-fill,minmax(100px,1fr));margin-bottom:12px">${favT.map(id => trophyTile(achById(id), w.ach[id], { fav: true })).join('')}</div>` : '<p class="mute">No featured trophies yet.</p>'}
      <h3 style="margin:14px 0 8px">Rarest achievements</h3>${showcase.length ? `<div class="shelf" style="grid-template-columns:repeat(auto-fill,minmax(100px,1fr));margin-bottom:12px">${showcase.map(u => trophyTile(achById(u.id), w.ach[u.id])).join('')}</div>` : '<p class="mute">None earned yet.</p>'}</div>
    <div class="card gilt"><div class="card-h"><h3>${icon('egg', 18)} Favourite creatures</h3><span class="note">Pick from any creature's detail view</span></div>
      ${favC.length ? `<div class="cgrid" style="grid-template-columns:repeat(auto-fill,minmax(120px,1fr))">${favC.map(k => { const f = w.codex.get(k), last = f.items[f.items.length - 1]; const e = codex.find(x => x.key === k) || last; return creatureCard({ ...e, ...last, key: k, date: f.first }, { count: f.count }); }).join('')}</div>`
        : `<p class="mute" style="margin-bottom:10px">${w.collection.length ? 'None chosen yet. Your rarest finds:' : 'No creatures yet. Each run you log summons one.'}</p><div class="cgrid" style="grid-template-columns:repeat(auto-fill,minmax(120px,1fr))">${[...w.collection].sort((a, b) => ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythical'].indexOf(b.rarity) - ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythical'].indexOf(a.rarity)).filter((c, i, arr) => arr.findIndex(x => x.key === c.key) === i).slice(0, 6).map(c => creatureCard(c, { date: false })).join('')}</div>`}</div>
  </section>

  <section class="grid g2" style="margin-bottom:16px">
    <div class="card"><div class="card-h"><h3>${icon('target', 18)} Goals</h3><button class="lnk" data-act="goaladd">+ Add goal</button></div>
      ${p.goals.map(g => { const gp = goalProgress(g); return `<div style="margin-bottom:12px"><div class="row" style="justify-content:space-between"><b>${esc(g.label)}</b><span class="row"><span class="note">${gp.text}</span><button class="btn ghost sm icon" data-act="goaldel" data-id="${g.id}" aria-label="Remove goal">${icon('x', 14)}</button></span></div>${progress(gp.pct, { color: gp.done ? '#3fd17f' : '' })}</div>`; }).join('') || '<p class="mute">No goals set.</p>'}</div>
    <div class="card"><div class="card-h"><h3>${icon('run', 18)} Recent activities</h3><a href="#activities">All runs</a></div><div class="list">${[...w.runs].reverse().slice(0, 4).map(r => runRow(r, w.recs.get(r.id))).join('')}</div></div>
  </section>

  <section class="card" style="margin-bottom:16px"><div class="card-h"><h3>${icon('crown', 18)} Level rewards</h3><span class="note">Cosmetics unlock as you level. Equip them below.</span></div>
    <div class="row wrap" style="gap:8px">${LEVEL_REWARDS.map(r => `<span class="pill" style="${r.level <= w.level ? 'color:var(--gold2);border-color:#8a6a2a' : 'opacity:.6'}">${r.level <= w.level ? icon('check', 13) : icon('lock', 13, 'inline')} Lv ${r.level} · ${esc(r.name)}</span>`).join('')}</div>
    <hr class="rule">
    <div class="grid g3">
      <div><div class="lbl" style="margin-bottom:8px">Sigil</div><div class="row wrap">${sigils.map(sg => { const ok = sigilLv(sg) <= w.level; return `<button class="btn icon ${p.sigil === sg ? 'gold' : ''}" ${ok ? `data-act="setp" data-k="sigil" data-v="${sg}"` : 'disabled'} data-tip="${ok ? 'Equip' : 'Unlocks at level ' + sigilLv(sg)}" aria-label="${sg} sigil">${icon(ok ? sg : 'lock', 18)}</button>`; }).join('')}</div></div>
      <div><div class="lbl" style="margin-bottom:8px">Frame</div><div class="row wrap">${FRAMES.map(([id, n, lv]) => `<button class="btn sm ${p.frame === id ? 'gold' : ''}" ${lv <= w.level ? `data-act="setp" data-k="frame" data-v="${id}"` : 'disabled'}>${lv <= w.level ? '' : icon('lock', 13, 'inline')} ${n}</button>`).join('')}</div></div>
      <div><div class="lbl" style="margin-bottom:8px">Title</div><div class="row wrap">${titles.map(t => `<button class="btn sm ${w.title === t ? 'gold' : ''}" data-act="setp" data-k="title" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>
    </div>
    <div class="row wrap" style="gap:8px;margin-top:14px"><span class="lbl">Sigil colour</span>${['#e1a93a', '#4b9dff', '#3fd17f', '#b57bff', '#ff5d8f', '#e5533f', '#1fb0a4', '#c9d1dc'].map(c => `<button class="btn sm icon" style="background:${c};border-color:${p.color === c ? '#fff' : 'transparent'}" data-act="setp" data-k="color" data-v="${c}" aria-label="Colour ${c}"></button>`).join('')}</div></section>

  <section class="card" style="margin-bottom:16px"><div class="card-h"><h3>${icon('demo', 18)} Account mode</h3></div>
    <div class="grid g2">
      <button class="mode-card ${isDemo() ? '' : 'on'}" data-act="mode" data-m="personal" ${isDemo() ? '' : 'disabled'}>${icon('user', 22)}<b>My account</b><span class="note">Your real progress. Starts empty and only grows from runs you log.</span>${isDemo() ? '' : '<span class="spill" style="--sc:#3fd17f">Active</span>'}</button>
      <button class="mode-card ${isDemo() ? 'on' : ''}" data-act="mode" data-m="demo" ${isDemo() ? 'disabled' : ''}>${icon('demo', 22)}<b>Demo mode</b><span class="note">A sample runner with 15 months of history and five friends, to show every feature. Stored separately and never mixed into your account.</span>${isDemo() ? '<span class="spill" style="--sc:#8fb7ff">Active</span>' : ''}</button>
    </div></section>

  <section class="card"><div class="card-h"><h3>${icon('reset', 18)} Settings & data</h3></div>
    <div class="grid g3">
      <div class="stack"><div class="lbl">Who can see your runs</div><div class="tabs" style="width:max-content;max-width:100%">${[['public', 'Everyone'], ['friends', 'Friends'], ['private', 'Only me']].map(([k, l]) => `<button class="${(s.settings.visibility || 'friends') === k ? 'on' : ''}" data-act="setvis" data-v="${k}">${l}</button>`).join('')}</div><p class="note">${icon('lock', 13, 'inline')}</p></div>
      <div class="stack"><div class="lbl">Run reward ceremony</div><div class="tabs" style="width:max-content">${[['normal', 'Full ceremony'], ['off', 'Summary only']].map(([k, l]) => `<button class="${(s.settings.revealSpeed || 'normal') === k ? 'on' : ''}" data-act="setrv" data-v="${k}">${l}</button>`).join('')}</div><p class="note">The ceremony plays when a run is verified and can always be skipped.</p></div>
      <div class="stack"><div class="lbl">${isDemo() ? 'Demo data' : 'Your data'}</div><p class="note">Saved in this browser only. ${w.runs.length} runs, ${s.plan.length} scheduled items, ${s.programs.length} programs.</p>
        <div class="row wrap"><button class="btn sm" data-act="export">${icon('copy', 16)} Copy save as JSON</button><button class="btn sm" data-act="import">Import save</button>${isDemo() ? `<button class="btn sm danger" data-act="reset">${icon('reset', 16)} Restore demo data</button>` : `<button class="btn sm danger" data-act="wipe">${icon('trash', 16)} Delete my progress</button>`}</div></div>
    </div></section>`;
}

on('setp', el => { actions.setProfile({ [el.dataset.k]: el.dataset.v }); });
on('setrv', el => { actions.setSettings({ revealSpeed: el.dataset.v }); toast(el.dataset.v === 'off' ? 'Reward ceremony set to summary only.' : 'Full reward ceremony on.'); });
on('pfedit', () => {
  const p = S().profile;
  const m = modal({ title: 'Edit profile', icon: 'user', body: `<div class="fgrid"><label class="field s2"><span>Display name</span><input type="text" id="pf-n" maxlength="40" value="${esc(p.name)}"></label><label class="field"><span>Username</span><input type="text" id="pf-h" maxlength="24" value="${esc(p.handle)}" placeholder="sam.runs"><span class="msg"></span></label><label class="field s3"><span>Motto</span><input type="text" id="pf-m" maxlength="80" value="${esc(p.motto || '')}"></label></div>`, foot: `<button class="btn ghost" data-close>Cancel</button><button class="btn gold" data-ok>Save</button>` });
  m.el.querySelector('[data-ok]').addEventListener('click', () => {
    const name = m.el.querySelector('#pf-n').value.trim(); if (!name) return toast('Name cannot be empty.', 'x');
    const handle = m.el.querySelector('#pf-h').value.trim().replace(/^@/, '').toLowerCase();
    const fl = m.el.querySelector('#pf-h').closest('.field');
    const bad = !/^[a-z0-9._]{3,24}$/.test(handle) ? '3 to 24 characters: letters, numbers, dots or underscores.' : PERSONAS.some(x => x.handle === handle) ? 'That username is taken.' : '';
    fl.classList.toggle('err', !!bad); fl.querySelector('.msg').textContent = bad; if (bad) return;
    actions.setProfile({ name, handle, motto: m.el.querySelector('#pf-m').value.trim() }); m.close(); toast('Profile saved.');
  });
});
on('goaldel', el => actions.setProfile({ goals: S().profile.goals.filter(g => g.id !== el.dataset.id) }));
on('goaladd', () => {
  const m = modal({ title: 'Add a goal', icon: 'target', body: `<div class="fgrid"><label class="field s2"><span>Goal type</span><select id="g-k"><option value="week">Weekly distance (km)</option><option value="month">Monthly distance (km)</option><option value="year">Yearly distance (km)</option><option value="pr-5k">5K time</option><option value="pr-10k">10K time</option><option value="pr-hm">Half-marathon time</option></select></label>
    <label class="field"><span>Target</span><input type="text" id="g-t" placeholder="30 or 24:59"><span class="msg"></span></label><label class="field s3"><span>Label</span><input type="text" id="g-l" placeholder="Optional"></label></div>`, foot: `<button class="btn ghost" data-close>Cancel</button><button class="btn gold" data-ok>Add goal</button>` });
  m.el.querySelector('[data-ok]').addEventListener('click', () => {
    const k = m.el.querySelector('#g-k').value, raw = m.el.querySelector('#g-t').value.trim(), fl = m.el.querySelector('#g-t').closest('.field');
    const isPr = k.startsWith('pr-'), target = isPr ? parseDuration(raw) : parseFloat(raw);
    if (!target || target <= 0) { fl.classList.add('err'); fl.querySelector('.msg').textContent = isPr ? 'Use mm:ss, e.g. 24:59' : 'Enter a number of km.'; return; }
    const names = { week: 'Weekly distance', month: 'Monthly distance', year: 'Yearly distance', 'pr-5k': `5K under ${fmtDur(target)}`, 'pr-10k': `10K under ${fmtDur(target)}`, 'pr-hm': `Half marathon under ${fmtDur(target)}` };
    const g = { id: uid('g'), label: m.el.querySelector('#g-l').value.trim() || names[k], kind: isPr ? 'pr' : k, key: isPr ? k.slice(3) : undefined, target };
    actions.setProfile({ goals: [...S().profile.goals, g] }); m.close(); toast('Goal added.', 'target');
  });
});
on('export', () => copyText(JSON.stringify(snapshot())));
on('import', () => {
  const m = modal({ title: 'Import a save', icon: 'copy', body: `<label class="field"><span>Paste a Stridelore save (JSON)</span><textarea id="im-t" style="min-height:160px;font-family:monospace;font-size:13px"></textarea><span class="msg" id="im-e"></span></label>`, foot: `<button class="btn ghost" data-close>Cancel</button><button class="btn gold" data-ok>Import</button>` });
  m.el.querySelector('[data-ok]').addEventListener('click', () => {
    try { actions.importJSON(JSON.parse(m.el.querySelector('#im-t').value)); m.close(); toast('Save imported.'); }
    catch (e) { m.el.querySelector('#im-e').textContent = 'That does not look like a valid Stridelore save.'; }
  });
});
on('reset', async () => { if (await confirmBox('Restore the demo world to its original sample data? Your personal account is not affected.', 'Restore demo data')) { actions.resetDemo(); toast('Demo data restored.', 'reset'); } });
on('wipe', async () => { if (await confirmBox('Delete every run, program, friend and reward in your personal account and start again from zero? This cannot be undone.', 'Delete everything')) { actions.resetAccount(); toast('Your account was reset to a clean start.', 'trash'); } });
on('setvis', el => { actions.setSettings({ visibility: el.dataset.v }); toast(`Your runs are now visible to ${({ public: 'everyone', friends: 'friends only', private: 'only you' })[el.dataset.v]}.`, 'lock'); });
export { ACHIEVEMENTS };
