// Boot, hash routing and shared navigation.
import { $, esc, fmtInt } from './util.js';
import { icon } from './art/icons.js';
import { init, S, W, onChange, snapshot, isDemo, actions } from './store.js';
import { bindGlobal, on, setRerender, closeAllModals, modal, toast } from './ui/core.js';
import { avatar, progress } from './ui/components.js';
import { resetCharts } from './ui/charts.js';
import { openRunForm, showRun } from './ui/runform.js';
import * as dashboard from './ui/pages/dashboard.js';
import * as activities from './ui/pages/activities.js';
import * as programs from './ui/pages/programs.js';
import * as calendar from './ui/pages/calendar.js';
import * as stats from './ui/pages/stats.js';
import * as collection from './ui/pages/collection.js';
import * as trophies from './ui/pages/trophies.js';
import * as achievements from './ui/pages/achievements.js';
import * as friends from './ui/pages/friends.js';
import * as leaderboards from './ui/pages/leaderboards.js';
import * as challenges from './ui/pages/challenges.js';
import * as profile from './ui/pages/profile.js';
import { friendData } from './store.js';
import { PERSONAS } from './seed.js';

const ROUTES = { dashboard, activities, programs, calendar, stats, collection, trophies, achievements, friends, leaderboards, challenges, profile };
const NAV = [
  ['Journey', [['dashboard', 'Dashboard', 'home'], ['activities', 'Runs', 'run'], ['programs', 'Training programs', 'scroll'], ['calendar', 'Calendar', 'calendar'], ['stats', 'Statistics', 'chart']]],
  ['Legend', [['collection', 'Creature collection', 'egg'], ['trophies', 'Trophy cabinet', 'cup'], ['achievements', 'Achievements', 'star']]],
  ['Fellowship', [['friends', 'Friends', 'users'], ['leaderboards', 'Leaderboards', 'podium'], ['challenges', 'Challenges', 'swords']]],
  ['', [['profile', 'Profile & settings', 'user']]],
];

function route() {
  const h = location.hash.slice(1) || 'dashboard';
  if (h.startsWith('friend-')) return { mod: friends, param: h.slice(7), name: 'friends' };
  return ROUTES[h] ? { mod: ROUTES[h], name: h } : { mod: dashboard, name: 'dashboard' };
}

function renderChrome(name) {
  const w = W(), p = S().profile;
  const activeCh = w.challenges.filter(c => c.joined && !c.def.past && !w.challengeStatus[c.def.id].done && !w.challengeStatus[c.def.id].lost).length;
  $('#nav').innerHTML = NAV.map(([g, items]) => `${g ? `<div class="grp">${g}</div>` : '<div style="height:8px"></div>'}${items.map(([id, label, ic]) =>
    `<a href="#${id}" class="${id === name ? 'on' : ''}" ${id === name ? 'aria-current="page"' : ''}><span class="nic">${icon(ic, 17)}</span><span>${label}</span>${id === 'challenges' && activeCh ? `<span class="badge">${activeCh}</span>` : ''}${id === 'friends' && S().friendReqs.in.length ? `<span class="badge">${S().friendReqs.in.length}</span>` : ''}</a>`).join('')}`).join('');
  $('#sb-player').innerHTML = `<a class="sb-player" href="#profile">${avatar(p, 42, w.level)}<span style="flex:1"><b style="display:block;font-size:14px">${esc(p.name)}${isDemo() ? ' <span class="demo-tag">Demo</span>' : ''}</b><span class="note">${esc(w.title)} · ${fmtInt(w.xp)} XP</span>${progress(w.levelInfo.pct, { cls: 'thin xpbar' })}</span></a>`;
  $('#tb-level').innerHTML = `<a href="#profile" style="text-decoration:none">${avatar(p, 34, w.level)}</a>`;
}

let lastName = null;
function render() {
  const { mod, param, name } = route();
  const view = $('#view');
  const keepScroll = name === lastName;
  const y = scrollY;
  resetCharts();
  renderChrome(name);
  const bar = isDemo() ? `<div class="mode-bar">${icon('demo', 18)}<span><b>Demo mode.</b> You are exploring a sample runner. None of this is your progress, and nothing here touches your personal account.</span><span class="sp"></span><button class="btn sm" data-act="mode" data-m="personal">Back to my account</button></div>` : '';
  view.innerHTML = `<div class="page">${bar}${mod.render(param)}</div>`;
  mod.after?.(view.firstElementChild, param);
  document.title = `${mod.title || 'Stridelore'} · Stridelore`;
  if (keepScroll) scrollTo(0, y); else scrollTo(0, 0);
  lastName = name;
  $('#app').classList.remove('drawer');
}

function start(hot) {
  init(hot);
  bindGlobal();
  setRerender(render);
  on('log', () => openRunForm());
  on('run', el => showRun(el.dataset.id));
  on('drawer', () => $('#app').classList.toggle('drawer'));
  on('creature', el => collection.showCreature(el.dataset.key, el.dataset.id));
  on('trophy', el => trophies.showTrophy(el.dataset.id));
  on('mode', el => { closeAllModals(); actions.switchMode(el.dataset.m); location.hash = 'dashboard'; toast(el.dataset.m === 'demo' ? 'Demo mode: sample data, kept separate from your account.' : 'Back to your personal account.', el.dataset.m === 'demo' ? 'demo' : 'user'); maybeOnboard(); });
  // Simulated replies to friend requests you sent.
  setInterval(() => { for (const id of actions.tickRequests()) toast(`${esc(friendData(id).persona.name)} accepted your friend request.`, 'users'); }, 2000);
  document.addEventListener('click', e => { if ($('#app').classList.contains('drawer') && !e.target.closest('#sb') && !e.target.closest('[data-act=drawer]')) $('#app').classList.remove('drawer'); });
  onChange(() => render());
  addEventListener('hashchange', () => { closeAllModals(); render(); });
  window.claude?.hot?.snapshot?.(() => snapshot());
  render();
  maybeOnboard();
}

/** First visit to a fresh personal account: choose a name and a username others can search for. */
function maybeOnboard() {
  const s = S();
  if (isDemo() || s.meta.onboarded) return;
  const m = modal({ title: 'Welcome to Stridelore', icon: 'flame', size: 'mid', body: `<p>Your account starts completely empty: <b>no runs, no XP, no creatures, no trophies and no friends</b>. Everything here is earned by runs you log yourself.</p>
    <ol class="how"><li><b>Log a run</b> with its workout type, distance and time.</li><li><b>Save it</b>. It counts straight away.</li><li><b>Earn rewards</b>: XP, a creature, trophies and progress.</li></ol>
    <div class="fgrid" style="margin-top:14px"><label class="field s2"><span>Display name</span><input id="ob-name" maxlength="40" placeholder="e.g. Sam Rivers" autofocus><span class="msg"></span></label>
    <label class="field"><span>Username</span><input id="ob-handle" maxlength="24" placeholder="sam.runs"><span class="msg"></span></label></div>
    <p class="note" style="margin-top:10px">Want to look around first? Demo mode shows a sample runner with a full history, kept apart from your account.</p>`,
    foot: `<button class="btn ghost" data-act="mode" data-m="demo">${icon('demo', 16)} Explore demo</button><span class="sp"></span><button class="btn gold" data-ok>Start my journey</button>` });
  m.el.querySelector('[data-ok]').addEventListener('click', () => {
    const name = m.el.querySelector('#ob-name').value.trim(), handle = m.el.querySelector('#ob-handle').value.trim().replace(/^@/, '').toLowerCase();
    const bad = (sel, msg) => { const fl = m.el.querySelector(sel).closest('.field'); fl.classList.toggle('err', !!msg); fl.querySelector('.msg').textContent = msg; return !!msg; };
    const e1 = bad('#ob-name', name ? '' : 'Enter a display name.');
    const e2 = bad('#ob-handle', !/^[a-z0-9._]{3,24}$/.test(handle) ? '3 to 24 characters: letters, numbers, dots or underscores.' : PERSONAS.some(x => x.handle === handle) ? 'That username is taken.' : '');
    if (e1 || e2) return;
    actions.setProfile({ name, handle }); actions.setMeta({ onboarded: true }); m.close();
    toast('Account ready. Log your first run to begin.', 'flame');
  });
}
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? null);
