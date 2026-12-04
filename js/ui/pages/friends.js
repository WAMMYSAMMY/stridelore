import { esc, fmtKm, fmtDur, fmtPace, fmtInt, fmtDate, relDate, today, addDays, weekStart, monthStart, hash, sum } from '../../util.js';
import { icon } from '../../art/icons.js';
import { creatureSVG } from '../../art/creatures.js';
import { S, W, actions, friendData, allPersonas, measureIn, searchUsers, relation } from '../../store.js';
import { on, onChangeAct, refresh, modal, toast, confirmBox } from '../core.js';
import { avatar, typeChip, rarityPill, progress, creatureCard, trophyTile, emptyState } from '../components.js';
import { achById, titleFor } from '../../data/achievements.js';
import { typeById } from '../../data/workouts.js';
import { SAMPLE_COMMENTS } from '../../seed.js';
import { collectionBody, showCreature } from './collection.js';
import { cabinetBody, showTrophy } from './trophies.js';
import { showRun } from '../runform.js';

export const title = 'Friends';
const st = { tab: 'feed', ftab: 'runs', fid: null, limit: 20, q: '' };

const me = () => ({ id: 'me', persona: { ...S().profile, id: 'me' }, runs: W().runs, world: W() });
const who = id => (id === 'me' ? me() : friendData(id));

function feedItems() {
  const from = addDays(today(), -14);
  const people = [me(), ...S().friends.map(friendData)];
  const items = [];
  for (const p of people) for (const r of p.runs) if (r.date >= from && r.date <= today()) items.push({ p, r, rec: p.world.recs.get(r.id) });
  return items.sort((a, b) => b.r.date.localeCompare(a.r.date) || (b.r.time || '').localeCompare(a.r.time || ''));
}
function seededComments(postId, ownerId) {
  const h = hash(postId);
  if (h % 3 !== 0) return [];
  const [fid, text] = SAMPLE_COMMENTS[h % SAMPLE_COMMENTS.length];
  if (fid === ownerId || (!S().friends.includes(fid) && ownerId === 'me')) return [];
  return [{ who: fid, text }];
}
function feedCard({ p, r, rec }) {
  const pid = r.id, liked = !!S().social.likes[pid], base = hash(pid) % 7;
  const comments = [...seededComments(pid, p.persona.id), ...(S().social.comments[pid] || [])];
  const c = rec?.collectible;
  const lvl = p.world.level;
  return `<article class="feed-card"><div class="fh">${avatar(p.persona, 44, lvl)}<div style="flex:1"><a href="#${p.persona.id === 'me' ? 'profile' : 'friend-' + p.persona.id}" style="color:var(--ink);font-weight:800;text-decoration:none">${esc(p.persona.name)}</a><div class="note">${relDate(r.date)}${r.time ? ' at ' + r.time : ''} · ${esc(titleFor(lvl))}${p.persona.id === 'me' ? ` · ${icon('verified', 12, 'inline')} verified · visible to ${VIS[S().settings.visibility] || VIS.friends}` : ''}</div></div>${typeChip(r.typeId)}</div>
  <div class="fb"><div><div class="stats"><div><b>${fmtKm(r.distance, 2)}</b><span>km</span></div><div><b>${fmtDur(r.duration)}</b><span>time</span></div><div><b>${fmtPace(r.duration / r.distance)}</b><span>/km</span></div></div>
    ${r.notes ? `<p class="ink2" style="margin-top:10px">${esc(r.notes)}</p>` : ''}
    ${c ? `<p style="margin-top:10px;font-size:13.5px">Summoned <b>${esc(c.name)}</b> ${rarityPill(c.rarity)}</p>` : ''}
    ${rec?.achievements?.length ? `<p style="margin-top:6px;font-size:13.5px">${icon('cup', 14, 'inline')} Unlocked ${rec.achievements.map(id => `<b style="color:var(--gold2)">${esc(achById(id).name)}</b>`).join(', ')}</p>` : ''}
    ${rec?.prs?.some(x => x.old !== undefined) ? `<p style="margin-top:6px;font-size:13.5px;color:#f6d995">${icon('stopwatch', 14, 'inline')} New ${rec.prs.filter(x => x.old !== undefined).map(x => x.label).join(', ')} record</p>` : ''}</div>
    <div class="fart">${c ? creatureSVG(c) : ''}</div></div>
  ${comments.length ? `<div class="cm">${comments.map(cm => { const n = cm.who === 'me' ? S().profile.name : friendData(cm.who).persona.name; return `<div><b>${esc(n)}</b>${esc(cm.text)}</div>`; }).join('')}</div>` : ''}
  <div class="ff"><button class="btn ghost sm ${liked ? 'liked' : ''}" data-act="like" data-id="${pid}" aria-pressed="${liked}">${icon('heart', 16)} ${base + (liked ? 1 : 0)}</button><button class="btn ghost sm" data-act="cmt" data-id="${pid}">${icon('chat', 16)} Comment</button><span class="sp"></span>${p.persona.id === 'me' ? `<button class="btn ghost sm" data-act="run" data-id="${pid}">Details</button>` : `<button class="btn ghost sm" data-act="frun" data-f="${p.persona.id}" data-id="${pid}">Details</button>`}</div></article>`;
}

function friendRow(id) {
  const f = friendData(id), w = f.world, T = today();
  const wk = measureIn(f.runs, weekStart(T), T, 'km');
  return `<div class="card" style="display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:14px;align-items:center">${avatar(f.persona, 54, w.level)}
    <div><a href="#friend-${id}" style="color:var(--ink);font-weight:800;text-decoration:none;font-size:16px">${esc(f.persona.name)}</a><div class="note">${esc(w.title)} · “${esc(f.persona.motto)}”</div>
    <div class="row wrap" style="gap:14px;margin-top:6px;font-size:13px"><span><b>${fmtKm(wk)}</b> km this week</span><span><b>${fmtInt(w.m.km)}</b> km total</span><span><b>${w.unlocked.length}</b> trophies</span><span><b>${w.codex.size}</b> codex</span></div></div>
    <div class="row"><a class="btn sm" href="#friend-${id}">View</a><button class="btn ghost sm icon" data-act="unfriend" data-id="${id}" aria-label="Remove friend">${icon('x', 16)}</button></div></div>`;
}

function relBtn(id, { big = false } = {}) {
  const rel = relation(id), sz = big ? '' : 'sm';
  if (rel === 'friend') return `<span class="spill" style="--sc:#3fd17f">${icon('check', 14)} Friends</span>`;
  if (rel === 'outgoing') return `<span class="row" style="gap:6px"><span class="spill" style="--sc:#f5c46a">${icon('clock', 14)} Request sent</span><button class="btn ghost ${sz}" data-act="fcancel" data-id="${id}">Cancel</button></span>`;
  if (rel === 'incoming') return `<span class="row" style="gap:6px"><button class="btn gold ${sz}" data-act="facc" data-id="${id}">${icon('check', 14)} Accept</button><button class="btn ghost ${sz}" data-act="fdec" data-id="${id}">Decline</button></span>`;
  return `<button class="btn gold ${sz}" data-act="freq" data-id="${id}">${icon('userplus', 15)} Add friend</button>`;
}
function personRow(pr, extra = '') {
  const f = friendData(pr.id);
  return `<div class="card prow">${avatar(pr, 48, f.world.level)}<div style="min-width:0"><a href="#friend-${pr.id}" style="color:var(--ink);font-weight:800;text-decoration:none">${esc(pr.name)}</a> <span class="note">@${esc(pr.handle)}</span><div class="note">${esc(f.world.title)} · level ${f.world.level}${extra}</div></div><div>${relBtn(pr.id)}</div></div>`;
}

function addTab() {
  const s = S(), res = searchUsers(st.q);
  const inc = s.friendReqs.in.map(r => friendData(r.id)?.persona).filter(Boolean), out = s.friendReqs.out.map(r => friendData(r.id)?.persona).filter(Boolean);
  return `<div class="grid g2 feed-wrap" style="grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);align-items:start">
    <div class="stack"><div class="card"><div class="card-h"><h3>${icon('search', 18)} Find runners by username</h3></div>
      <label class="field"><span>Username or name</span><input type="search" id="fs-q" value="${esc(st.q)}" placeholder="e.g. @kaelin.runs" data-change="fsearch" data-live autocomplete="off"></label>
      <p class="note" style="margin-top:8px">Your username is <b>@${esc(s.profile.handle || 'not set')}</b>. ${s.profile.handle ? 'Others can find you with it.' : '<a href="#profile">Set one in your profile.</a>'}</p></div>
      ${st.q.trim() ? (res.length ? res.map(pr => personRow(pr)).join('') : `<div class="empty">No runner matches “${esc(st.q)}”. Check the spelling of the username.</div>`) : `<div class="empty">Search for a username to send a friend request. Friends appear in your feed, leaderboards and duels.</div>`}</div>
    <div class="stack">
      <div class="card"><div class="card-h"><h3>${icon('inbox', 18)} Requests for you</h3></div>${inc.length ? inc.map(pr => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line)">${avatar(pr, 36)}<span style="flex:1;min-width:0"><b>${esc(pr.name)}</b><span class="note" style="display:block">@${esc(pr.handle)}</span></span>${relBtn(pr.id)}</div>`).join('') : '<p class="mute">No requests waiting.</p>'}</div>
      <div class="card"><div class="card-h"><h3>${icon('send', 18)} Sent requests</h3></div>${out.length ? out.map(pr => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line)">${avatar(pr, 36)}<span style="flex:1;min-width:0"><b>${esc(pr.name)}</b><span class="note" style="display:block">@${esc(pr.handle)} · waiting for a reply</span></span><button class="btn ghost sm" data-act="fcancel" data-id="${pr.id}">Cancel</button></div>`).join('') : '<p class="mute">You have no pending requests.</p>'}</div>
      <div class="card" style="border-style:dashed"><div class="card-h"><h3>${icon('demo', 18)} Prototype tools</h3></div><p class="note">There are no other real users in this prototype. The runners you can find are simulated, they answer requests automatically after a few seconds, and nobody sends you a request unless you press this button.</p><button class="btn sm" style="margin-top:10px" data-act="fsim">${icon('inbox', 15)} Simulate an incoming request</button></div>
    </div></div>`;
}

function mainPage() {
  const s = S();
  let body = '';
  if (st.tab === 'feed') {
    const items = feedItems();
    body = `<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,320px);gap:16px" class="feed-wrap">
      <div class="stack">${items.slice(0, st.limit).map(feedCard).join('') || emptyState('users', s.friends.length ? 'Quiet on the path' : 'Your feed is empty', s.friends.length ? 'No runs from you or your friends in the last two weeks.' : 'Add friends by username to see their runs here. Your own runs appear too.', `<button class="btn gold" data-act="ftab" data-t="add">${icon('userplus', 16)} Add friends</button>`)}
      ${items.length > st.limit ? `<div style="text-align:center"><button class="btn" data-act="fmore">Load more</button></div>` : ''}</div>
      <aside class="stack"><div class="card"><div class="card-h"><h3>Your fellowship</h3><a href="#leaderboards">Leaderboards</a></div>${s.friends.map(id => { const f = friendData(id); return `<a class="lrow" href="#friend-${id}" style="grid-template-columns:auto minmax(0,1fr) auto">${avatar(f.persona, 34, f.world.level)}<span class="t">${esc(f.persona.name)}</span><span class="note nw">${fmtKm(measureIn(f.runs, weekStart(today()), today(), 'km'))} km wk</span></a>`; }).join('') || '<p class="mute">No friends yet.</p>'}</div>
      <div class="card"><div class="card-h"><h3>${icon('lock', 16)} Your privacy</h3></div><p class="note">Your runs are visible to: <b>${VIS[s.settings.visibility] || VIS.friends}</b>. <a href="#profile">Change</a></p></div></aside></div>`;
  } else if (st.tab === 'list') {
    body = `<div class="stack">${s.friends.map(friendRow).join('') || emptyState('users', 'No friends yet', 'Your friends list starts empty. Search for runners by username and send a request.', `<button class="btn gold" data-act="ftab" data-t="add">${icon('userplus', 16)} Add friends</button>`)}</div>`;
  } else body = addTab();
  const nIn = s.friendReqs.in.length;
  return `<div class="page-head"><div><h1>Friends</h1><p>Your fellowship's recent runs, creatures and trophies.</p></div><div class="acts"><button class="btn gold" data-act="ftab" data-t="add">${icon('userplus', 18)} Add friends</button></div></div>
  <div class="tabs" style="margin-bottom:16px;width:max-content;max-width:100%">${[['feed', 'Activity feed'], ['list', `Friends (${s.friends.length})`], ['add', `Add friends${nIn ? ` · ${nIn} new` : ''}`]].map(([k, l]) => `<button class="${st.tab === k ? 'on' : ''}" data-act="ftab" data-t="${k}">${l}</button>`).join('')}</div>${body}
  <style>@media(max-width:900px){.feed-wrap,.grid.g2.feed-wrap{grid-template-columns:minmax(0,1fr)!important}}@media(max-width:560px){.feed-card .fb{grid-template-columns:minmax(0,1fr) 84px}}</style>`;
}
const VIS = { friends: 'friends only', public: 'everyone', private: 'only you' };

function friendPage(id) {
  const f = friendData(id);
  if (!f?.persona) return '<div class="empty">Runner not found.</div>';
  st.fid = id;
  const w = f.world, mw = W(), T = today(), isFriend = S().friends.includes(id);
  const rows = [
    ['Level', mw.level, w.level, false, x => x], ['Total XP', mw.xp, w.xp, false, fmtInt],
    ['Distance this week', measureIn(mw.runs, weekStart(T), T, 'km'), measureIn(f.runs, weekStart(T), T, 'km'), false, x => fmtKm(x) + ' km'],
    ['Distance this month', measureIn(mw.runs, monthStart(T), T, 'km'), measureIn(f.runs, monthStart(T), T, 'km'), false, x => fmtKm(x) + ' km'],
    ['Total distance', mw.m.km, w.m.km, false, x => fmtInt(x) + ' km'], ['Runs', mw.m.runs, w.m.runs, false, x => x],
    ['Longest run', mw.m.longest, w.m.longest, false, x => fmtKm(x) + ' km'],
    ['Best 5K', mw.best['5k'] || Infinity, w.best['5k'] || Infinity, true, x => (x === Infinity ? '–' : fmtDur(x))],
    ['Best 10K', mw.best['10k'] || Infinity, w.best['10k'] || Infinity, true, x => (x === Infinity ? '–' : fmtDur(x))],
    ['Trophies', mw.unlocked.length, w.unlocked.length, false, x => x], ['Codex entries', mw.codex.size, w.codex.size, false, x => x],
  ];
  const recent = [...f.runs].reverse().slice(0, 8);
  let tab = '';
  if (st.ftab === 'runs') tab = `<div class="list">${recent.map(r => { const c = w.recs.get(r.id)?.collectible; return `<button class="lrow" data-act="frun" data-f="${id}" data-id="${r.id}"><span class="mini-cr">${c ? creatureSVG(c) : ''}</span><span><span class="t">${esc(typeById(r.typeId).name)}</span><span class="d"> · ${relDate(r.date)}</span><span class="d" style="display:block">${c ? esc(c.name) : ''}</span></span><span class="vals"><span><b>${fmtKm(r.distance, 1)}</b><span>km</span></span><span><b>${fmtPace(r.duration / r.distance)}</b><span>/km</span></span></span></button>`; }).join('')}</div>`;
  else if (st.ftab === 'col') tab = collectionBody(w, { readonly: true });
  else tab = cabinetBody(w, { readonly: true });
  return `<div class="page-head"><div><a class="lnk" href="#friends">${icon('left', 14)} Friends</a></div></div>
  <section class="profile-hero">${avatar(f.persona, 96, w.level)}<div><div style="color:var(--gold2);font-family:var(--display)">${esc(w.title)} of Vaelmoor</div><h1>${esc(f.persona.name)}</h1><p class="ink2" style="margin-top:4px">“${esc(f.persona.motto)}”</p>
    <div class="row wrap" style="gap:16px;margin-top:10px;font-size:14px"><span><b>${fmtInt(w.m.km)}</b> km</span><span><b>${w.m.runs}</b> runs</span><span><b>${w.unlocked.length}</b> trophies</span><span><b>${w.codex.size}</b> codex entries</span></div>
    ${progress(w.levelInfo.pct, { cls: 'xpbar' })}</div>
    <div class="stack" style="justify-items:end">${isFriend ? `<button class="btn" data-act="unfriend" data-id="${id}">Remove friend</button>` : relBtn(id, { big: true })}<span class="note">@${esc(f.persona.handle)}</span></div></section>
  <div class="grid g2" style="margin-bottom:16px;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr)">
    <div class="card"><div class="card-h"><h3>${icon('scale', 18)} You vs ${esc(f.persona.name.split(' ')[0])}</h3></div><div class="tbl-wrap"><table class="tbl cmp"><thead><tr><th></th><th class="n">You</th><th class="n">${esc(f.persona.name.split(' ')[0])}</th></tr></thead><tbody>
      ${rows.map(([l, a, b, lower, fm]) => { const aw = lower ? a < b : a > b, bw = lower ? b < a : b > a; return `<tr><td>${l}</td><td class="${aw ? 'win' : ''}">${fm(a)}</td><td class="${bw ? 'win' : ''}">${fm(b)}</td></tr>`; }).join('')}</tbody></table></div></div>
    <div class="card"><div class="card-h"><h3>${icon('cup', 18)} Recent trophies</h3></div><div class="shelf" style="grid-template-columns:repeat(auto-fill,minmax(96px,1fr));margin-bottom:12px">${[...w.unlocked].reverse().slice(0, 8).map(u => trophyTile(achById(u.id), w.ach[u.id], { act: 'ftrophy' })).join('')}</div></div></div>
  <div class="tabs" style="margin-bottom:16px;width:max-content;max-width:100%">${[['runs', 'Recent activities'], ['col', 'Collection'], ['cab', 'Trophy cabinet']].map(([k, l]) => `<button class="${st.ftab === k ? 'on' : ''}" data-act="fptab" data-t="${k}">${l}</button>`).join('')}</div>${tab}`;
}

export function render(param) { return param ? friendPage(param) : mainPage(); }

on('ftab', el => { st.tab = el.dataset.t; refresh(); });
on('fptab', el => { st.ftab = el.dataset.t; refresh(); });
on('fmore', () => { st.limit += 20; refresh(); });
on('like', el => actions.toggleLike(el.dataset.id));
on('freq', el => { actions.sendRequest(el.dataset.id); toast(`Friend request sent to ${esc(friendData(el.dataset.id).persona.name)}.`, 'send'); });
on('fcancel', el => { actions.cancelRequest(el.dataset.id); toast('Request cancelled.', 'x'); });
on('facc', el => { actions.acceptRequest(el.dataset.id); toast(`You and ${esc(friendData(el.dataset.id).persona.name)} are now friends.`, 'users'); });
on('fdec', el => { actions.declineRequest(el.dataset.id); toast('Request declined.', 'x'); });
on('fsim', () => { const p = actions.simulateIncoming(); toast(p ? `${esc(p.name)} (@${esc(p.handle)}) sent you a friend request.` : 'Every simulated runner is already connected to you.', 'inbox'); });
let qdeb;
onChangeAct('fsearch', el => { st.q = el.value; clearTimeout(qdeb); qdeb = setTimeout(() => { refresh(); const i = document.getElementById('fs-q'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 200); });
on('unfriend', async el => { if (await confirmBox(`Remove ${esc(friendData(el.dataset.id).persona.name)} from your friends? They will leave your leaderboards and duels.`, 'Remove')) actions.removeFriend(el.dataset.id); });
on('cmt', el => {
  const m = modal({ title: 'Add a comment', icon: 'chat', body: `<label class="field"><span>Comment</span><textarea id="cm-t" maxlength="280" autofocus placeholder="Great run!"></textarea></label>`, foot: `<button class="btn ghost" data-close>Cancel</button><button class="btn gold" data-ok>${icon('send', 16)} Post</button>` });
  m.el.querySelector('[data-ok]').addEventListener('click', () => { const t = m.el.querySelector('#cm-t').value.trim(); if (!t) return; actions.comment(el.dataset.id, t); m.close(); toast('Comment posted.', 'chat'); });
});
on('fcreature', el => { const f = friendData(st.fid); showCreature(el.dataset.key, el.dataset.id, f.world, true); });
on('ftrophy', el => { const f = friendData(st.fid); showTrophy(el.dataset.id, f.world, true); });
on('frun', el => {
  st.fid = el.dataset.f;
  const f = friendData(el.dataset.f), r = f.runs.find(x => x.id === el.dataset.id), rec = f.world.recs.get(r.id), c = rec?.collectible;
  modal({ title: `${f.persona.name.split(' ')[0]}'s ${typeById(r.typeId).name.toLowerCase()}`, icon: typeById(r.typeId).icon, size: 'mid', body: `<p class="mute" style="margin-bottom:12px">${fmtDate(r.date, 'long')}${r.time ? ' · ' + r.time : ''}${r.route ? ' · ' + esc(r.route) : ''}</p>
    <div class="kv"><div><b>${fmtKm(r.distance, 2)} km</b><span>Distance</span></div><div><b>${fmtDur(r.duration)}</b><span>Time</span></div><div><b>${fmtPace(r.duration / r.distance)}/km</b><span>Pace</span></div><div><b>${r.elevation || 0} m</b><span>Elevation</span></div></div>
    ${r.notes ? `<p style="margin-top:12px" class="ink2">${esc(r.notes)}</p>` : ''}${c ? `<div style="max-width:200px;margin-top:14px">${creatureCard(c, { act: 'fcreature' })}</div>` : ''}` });
  st.fid = el.dataset.f;
});
export { sum, showRun };
