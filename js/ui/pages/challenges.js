import { esc, fmtKm, fmtDate, today, diffDays } from '../../util.js';
import { icon } from '../../art/icons.js';
import { S, W, actions, friendData } from '../../store.js';
import { on, toast } from '../core.js';
import { progress } from '../components.js';
import { windowLabel, EVENTS } from '../../challenges.js';

export const title = 'Challenges';

function row({ def, joined }, w) {
  const s = w.challengeStatus[def.id], T = today();
  const left = diffDays(T, def.end);
  let pct = 0, txt = '';
  if (def.metric === 'duel') { const o = friendData(def.opponent).persona; pct = s.progress + s.opponent ? s.progress / Math.max(0.01, s.progress + s.opponent) : 0; txt = `You ${fmtKm(s.progress)} km · ${esc(o.name.split(' ')[0])} ${fmtKm(s.opponent)} km`; }
  else if (def.metric === 'league') { pct = s.of ? (s.of - s.rank + 1) / s.of : 0; txt = `Rank #${s.rank} of ${s.of} · ${def.measure === 'km' ? fmtKm(s.progress) + ' km' : s.progress + ' runs'} · top ${def.top} wins`; }
  else { pct = Math.min(1, s.progress / def.target); txt = `${def.metric === 'km' ? fmtKm(s.progress) : Math.min(s.progress, 99)} of ${def.target}${def.metric === 'km' ? ' km' : def.metric === 'types' ? ' workout types' : def.metric === 'long' ? ` runs of ${def.minKm} km+` : ' runs'}`; }
  const status = s.done ? `<span class="pill" style="color:var(--good);border-color:#2f6b47">${icon('check', 14)} ${joined ? 'Complete · ' + esc(def.reward) : 'Complete (not joined)'}</span>` : s.lost ? '<span class="pill" style="color:#ffa38a">Not won</span>' : def.end < T ? '<span class="pill">Ended</span>' : '';
  const title = def.metric === 'duel' ? `${def.title} vs ${esc(friendData(def.opponent).persona.name)}` : esc(def.title);
  return `<div class="chal ${s.done ? 'done' : ''}" style="--c:${def.color}"><div class="ci">${icon(def.icon, 24)}</div>
    <div><b style="font-size:15.5px">${title}</b><p class="note" style="margin:2px 0 8px">${esc(def.desc)} · ${windowLabel(def)}${def.end >= T ? ` · ${left === 0 ? 'ends today' : left + ' day' + (left === 1 ? '' : 's') + ' left'}` : ''}</p>
    ${progress(pct, { color: s.done ? '#3fd17f' : def.color })}<span class="note" style="display:block;margin-top:4px">${txt}${!s.done && def.end >= T ? ` · Reward: ${esc(def.reward)}` : ''}</span></div>
    <div class="row" style="justify-content:flex-end">${status}${def.end >= T && !s.done ? (joined ? `<button class="btn sm" data-act="cjoin" data-id="${def.id}" data-j="0">Leave</button>` : `<button class="btn sm gold" data-act="cjoin" data-id="${def.id}" data-j="1">Join</button>`) : ''}</div></div>`;
}

export function render() {
  const w = W(), T = today();
  const cur = w.challenges.filter(c => !c.def.past);
  const past = w.challenges.filter(c => c.def.past && c.joined).sort((a, b) => b.def.end.localeCompare(a.def.end));
  const sec = (kind, name, blurb) => { const list = cur.filter(c => c.def.kind === kind); return list.length ? `<section style="margin-bottom:22px"><div class="row" style="margin-bottom:10px"><h2>${name}</h2><span class="note">${blurb}</span></div><div class="stack">${list.map(c => row(c, w)).join('')}</div></section>` : ''; };
  const ev = cur.find(c => c.def.kind === 'event')?.def;
  const won = past.filter(c => w.challengeStatus[c.def.id].done).length;
  return `<div class="page-head"><div><h1>Challenges</h1><p>Weekly and monthly trials, duels with friends and seasonal festivals. Progress fills in automatically from the runs you log.</p></div></div>
  ${ev ? `<section class="hero-main" style="margin-bottom:22px;border-color:${ev.color}55;background:radial-gradient(600px 240px at 0 0, ${ev.color}33, transparent 70%), linear-gradient(180deg,#1a1626,#110f19)"><div class="row wrap" style="gap:16px"><span style="color:${ev.color}">${icon(ev.icon, 44)}</span><div style="flex:1"><div class="title" style="color:${ev.color}">Seasonal event · ${windowLabel(ev)}</div><h2 style="font-size:26px">${esc(ev.title.split(' · ')[0])}</h2><p class="ink2">${esc(EVENTS.find(e => ev.title.startsWith(e.name))?.blurb || '')} Complete the festival challenges for bonus XP and the epic <b>Festival Hero</b> trophy.</p></div></div></section>` : ''}
  ${sec('personal', 'Personal trials', 'Just you against the calendar')}
  ${S().friends.length ? sec('friend', 'Friend competitions', 'Measured against your fellowship') : `<section style="margin-bottom:22px"><div class="row" style="margin-bottom:10px"><h2>Friend competitions</h2></div><div class="card row wrap" style="gap:14px">${icon('swords', 26)}<p class="ink2" style="flex:1;min-width:220px">Duels and leagues need rivals. Add friends by username to unlock weekly duels and monthly leagues.</p><a class="btn gold" href="#friends">${icon('userplus', 16)} Add friends</a></div></section>`}
  ${sec('event', 'Festival challenges', 'Limited time')}
  <section><div class="row" style="margin-bottom:10px"><h2>History</h2><span class="note">${won} of ${past.length} past challenges completed · ${w.m.challenges} total</span></div>
  <div class="card" style="padding:6px 8px"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Challenge</th><th class="hs">Window</th><th>Result</th><th class="n">Reward</th></tr></thead><tbody>
  ${past.map(({ def }) => { const s = w.challengeStatus[def.id]; return `<tr><td><b>${def.metric === 'duel' ? `Duel vs ${esc(friendData(def.opponent).persona.name)}` : esc(def.title)}</b></td><td class="hs nw">${windowLabel(def)}</td><td>${s.done ? `<span style="color:var(--good);font-weight:700">${def.metric === 'duel' || def.metric === 'league' ? 'Won' : 'Completed'}</span>` : `<span class="mute">${def.metric === 'duel' || def.metric === 'league' ? 'Lost' : 'Missed'}</span>`}</td><td class="n">${s.done ? '+' + def.xp + ' XP' : '–'}</td></tr>`; }).join('')}
  </tbody></table></div></div></section>`;
}
on('cjoin', el => { const j = el.dataset.j === '1'; actions.setJoin(el.dataset.id, j); toast(j ? 'Challenge joined. Your runs this window already count.' : 'You left the challenge.', 'swords'); });
export { fmtDate };
