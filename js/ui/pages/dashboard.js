import { esc, fmtKm, fmtDur, fmtPace, fmtHours, fmtInt, fmtDate, today, weekStart, addDays, monthStart, relDate, sum, plural } from '../../util.js';
import { icon } from '../../art/icons.js';
import { creatureSVG } from '../../art/creatures.js';
import { S, W } from '../../store.js';
import { on } from '../core.js';
import { avatar, plaque, progress, runRow, trophyTile, creatureCard, rarityPill, typeChip, progressText, eggSVG } from '../components.js';
import { barChart } from '../charts.js';
import { totals, weekly, inRange } from '../../stats.js';
import { ACHIEVEMENTS, achById, LEVEL_REWARDS } from '../../data/achievements.js';
import { TIERS } from '../../data/realms.js';
import { typeById, catOfType } from '../../data/workouts.js';
import { openRunForm } from '../runform.js';
import { showPlanItem } from './calendar.js';

export const title = 'Dashboard';

export function goalProgress(g, w = W()) {
  const T = today(), runs = w.runs;
  if (g.kind === 'pr') { const b = w.best[g.key]; return { cur: b || 0, pct: b ? Math.min(1, g.target / b) : 0, done: b && b <= g.target, text: b ? `Best ${fmtDur(b)} · target ${fmtDur(g.target)}` : 'No qualifying run yet' }; }
  const from = g.kind === 'week' ? weekStart(T) : g.kind === 'month' ? monthStart(T) : T.slice(0, 4) + '-01-01';
  const km = sum(inRange(runs, from, T), r => r.distance);
  return { cur: km, pct: Math.min(1, km / g.target), done: km >= g.target, text: `${fmtKm(km)} of ${fmtInt(g.target)} km` };
}

export function render() {
  const w = W(), s = S(), p = s.profile, T = today();
  const all = totals(w.runs);
  const wk = weekly(w.runs, 12);
  const thisW = wk[11], lastW = wk[10];
  const mFrom = monthStart(T), mRuns = inRange(w.runs, mFrom, T);
  const lmFrom = monthStart(addDays(mFrom, -1)), lmTo = addDays(lmFrom, Number(T.slice(8)) - 1);
  const mKm = sum(mRuns, r => r.distance), lmKm = sum(inRange(w.runs, lmFrom, lmTo), r => r.distance);
  const delta = (a, b, unit = 'km') => { const d = a - b; return `<span class="${d >= 0 ? 'up' : 'dn'}">${d >= 0 ? '+' : '−'}${fmtKm(Math.abs(d))} ${unit}</span>`; };
  const lastRec = w.runs.length ? w.recs.get(w.runs[w.runs.length - 1].id) : null;
  const latest = lastRec?.collectible;
  const tier = latest ? TIERS[latest.tier] : TIERS[0];
  const recent = [...w.runs].reverse().slice(0, 5);
  const prog = s.programs.find(pr => pr.startDate <= T && pr.endDate >= T) || null;
  const pst = prog ? w.programStatus[prog.id] : null;
  const upcoming = s.plan.filter(x => x.date >= T && !w.runByPlan.has(x.id) && x.status !== 'skipped').sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
  const recentAch = [...w.unlocked].reverse().slice(0, 6);
  const recentCol = [...w.collection].reverse().slice(0, 6);
  const next = ACHIEVEMENTS.filter(a => !w.ach[a.id].unlocked && !a.hidden).map(a => ({ a, p: w.ach[a.id].progress })).sort((x, y) => y.p.pct - x.p.pct).slice(0, 4);
  const nextReward = LEVEL_REWARDS.find(r => r.level > w.level);
  const hour = new Date().getHours();
  const greet = hour < 5 ? 'Still up' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const todayPlan = upcoming.filter(x => x.date === T);

  return `<div class="page-head"><div><h1>${greet}, ${esc(p.name.split(' ')[0])}</h1><p>${fmtDate(T, 'long')}. ${todayPlan.length ? `Today: <b>${esc(todayPlan[0].title || typeById(todayPlan[0].typeId).name)}</b>.` : w.m.streak ? `Your streak stands at ${plural(w.m.streak, 'day')}.` : 'A fresh day on the path.'}</p></div>
  <div class="acts"><a class="btn" href="#calendar">${icon('calendar', 18)} Calendar</a><button class="btn gold" data-act="log">${icon('plus', 18)} Log a run</button></div></div>

  <section class="hero">
    <div class="hero-main"><div class="embers">${Array.from({ length: 14 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${(i * 0.73) % 9}s;animation-duration:${7 + (i % 5)}s"></i>`).join('')}</div>
      <div class="who" style="position:relative">${avatar(p, 76)}<div><div class="title">${esc(w.title)} of Vaelmoor</div><h2 style="font-size:26px">${esc(p.name)}</h2><p class="ink2" style="margin-top:2px">${esc(p.motto || '')}</p></div></div>
      <div class="lvbig" style="position:relative"><b>${w.level}</b><span class="ink2">Level</span><span class="sp"></span>${w.m.streak ? `<span class="streak" data-tip="Consecutive days with a run">${icon('flame', 20)} ${w.m.streak}-day streak</span>` : `<span class="streak" style="color:var(--mute)" data-tip="Weeks in a row with 3+ runs">${icon('shield', 18)} ${w.m.weekStreak}-week oath</span>`}</div>
      <div class="xpline"><span>${fmtInt(w.levelInfo.cur)} / ${fmtInt(w.levelInfo.need)} XP to level ${w.level + 1}</span><span>${fmtInt(w.xp)} total</span></div>
      ${progress(w.levelInfo.pct, { cls: 'thick xpbar' })}
      <div class="hero-acts" style="position:relative">${nextReward ? `<span class="pill">${icon('lock', 14)} Level ${nextReward.level}: ${esc(nextReward.name)}</span>` : ''}<span class="pill">${icon('shield', 14)} ${w.m.weekStreak}-week oath</span><span class="pill">${icon('egg', 14)} ${w.codex.size} codex entries</span><span class="pill">${icon('cup', 14)} ${w.unlocked.length} trophies</span></div>
    </div>
    ${latest ? `<button class="latest" style="--sky1:${tier.sky[0]};--sky2:${tier.sky[1]}" data-act="creature" data-key="${latest.key}" data-id="${latest.id}">
      <span class="art">${creatureSVG(latest, { title: latest.name })}</span>
      <span class="info"><span class="note" style="color:var(--gold2)">Latest find · ${relDate(latest.date)}</span><h3>${esc(latest.name)}</h3>${rarityPill(latest.rarity)}<small>${esc(latest.lore)}</small><small>${esc(tier.realm)} · from your ${esc(typeById(lastRec.run.typeId).name.toLowerCase())} of ${fmtKm(lastRec.run.distance)} km</small></span></button>`
      : `<div class="latest" style="place-items:center;display:grid;text-align:center"><span style="width:120px;display:block;margin:20px auto 0" class="sealed-egg">${eggSVG("#e1a93a")}</span><p class="mute" style="padding:8px 26px 26px">Your first run hatches your first creature.</p></div>`}
  </section>
  ${w.runs.length ? '' : firstSteps(w)}

  <section class="plaques" style="margin-bottom:16px">
    ${plaque('Total distance', fmtKm(all.km, 0), 'km', `${fmtKm(all.longest)} km longest`, 'road', 'data-act="goto" data-to="stats"')}
    ${plaque('Runs', fmtInt(all.n), '', `${fmtKm(all.avgDist)} km average`, 'run', 'data-act="goto" data-to="activities"')}
    ${plaque('Time on feet', fmtHours(all.time), '', `${fmtInt(w.m.elev)} m climbed`, 'clock')}
    ${plaque('Average pace', fmtPace(all.avgPace), '/km', `Best 5K ${w.best['5k'] ? fmtDur(w.best['5k']) : '–'}`, 'gauge')}
    ${plaque('This week', fmtKm(thisW.km), 'km', `${delta(thisW.km, lastW.km)} vs last week`, 'calendar')}
    ${plaque('This month', fmtKm(mKm), 'km', `${delta(mKm, lmKm)} vs same point last month`, 'moon')}
  </section>

  <section class="grid g3" style="margin-bottom:16px;grid-template-columns:minmax(0,2fr) minmax(0,1fr)">
    <div class="card"><div class="card-h"><h3>${icon('chart', 18)} Weekly distance</h3><a href="#stats">All statistics</a></div>
      <div class="fig" style="min-height:230px"><svg id="d-week"></svg></div></div>
    <div class="card"><div class="card-h"><h3>${icon('calendar', 18)} Up next</h3><a href="#calendar">Calendar</a></div>
      ${upcoming.length ? `<div class="list">${upcoming.map(x => `<button class="lrow" data-act="plan" data-id="${x.id}" style="grid-template-columns:auto minmax(0,1fr) auto">${typeChip(x.typeId, { label: false })}<span><span class="t">${esc(x.title || typeById(x.typeId).name)}</span><span class="d" style="display:block">${relDate(x.date)}${x.distance ? ` · ${fmtKm(x.distance)} km` : ''}</span></span>${x.date === T && x.typeId !== 'rest' ? `<span class="pill" style="color:var(--gold2)">Today</span>` : ''}</button>`).join('')}</div>` : `<p class="mute">Nothing scheduled. <a href="#programs">Start a program</a> or add workouts on the calendar.</p>`}
    </div>
  </section>

  <section class="grid g2" style="margin-bottom:16px">
    <div class="card gilt"><div class="card-h"><h3>${icon('scroll', 18)} Current program</h3><a href="#programs">Programs</a></div>
      ${prog ? `<h2>${esc(prog.name)}</h2><p class="ink2" style="margin:4px 0 12px">${esc(prog.goal)} · ${fmtDate(prog.startDate)} – ${fmtDate(prog.endDate)}</p>
      <div class="row" style="justify-content:space-between;font-size:13px;margin-bottom:6px"><span>${pst.completed} of ${pst.total} workouts complete</span><span class="mute">${pst.missed} missed</span></div>${progress(pst.pct, { cls: 'thick' })}
      ${todayPlan[0] && todayPlan[0].typeId !== 'rest' ? `<button class="btn gold" style="margin-top:14px" data-act="logplan" data-id="${todayPlan[0].id}">${icon('run', 18)} Log today's ${esc(todayPlan[0].title || 'workout')}</button>` : ''}`
      : `<p class="mute">No active program. The AI coach can build one around your goal in seconds.</p><a class="btn gold" style="margin-top:12px" href="#programs">${icon('wand', 18)} Build a program</a>`}
    </div>
    <div class="card"><div class="card-h"><h3>${icon('target', 18)} Goals</h3><a href="#profile">Edit goals</a></div>
      ${p.goals.map(g => { const gp = goalProgress(g); return `<div style="margin-bottom:12px"><div class="row" style="justify-content:space-between"><b>${esc(g.label)}</b><span class="note nw">${gp.done ? '<span style="color:var(--good)">Achieved</span>' : Math.round(gp.pct * 100) + '%'}</span></div>${progress(gp.pct, { color: gp.done ? '#3fd17f' : '' })}<span class="note">${gp.text}</span></div>`; }).join('') || '<p class="mute">Set goals in your profile.</p>'}
    </div>
  </section>

  <section class="grid g2" style="margin-bottom:16px">
    <div class="card"><div class="card-h"><h3>${icon('run', 18)} Recent runs</h3><a href="#activities">All runs</a></div>
      <div class="list">${recent.map(r => runRow(r, w.recs.get(r.id))).join('') || '<p class="mute">No runs yet.</p>'}</div></div>
    <div class="card"><div class="card-h"><h3>${icon('star', 18)} Next milestones</h3><a href="#achievements">Achievements</a></div>
      ${next.map(({ a, p: pr }) => `<button class="lrow" data-act="trophy" data-id="${a.id}" style="grid-template-columns:minmax(0,1fr) auto"><span><span class="t">${esc(a.name)}</span><span class="d" style="display:block;margin-bottom:6px">${esc(a.desc)}</span>${progress(pr.pct, { cls: 'thin' })}<span class="d">${progressText(a, pr)}</span></span><span class="pill rar rar-${a.rarity}">+${a.xp} XP</span></button>`).join('')}
    </div>
  </section>

  <section class="grid g2">
    <div class="card"><div class="card-h"><h3>${icon('cup', 18)} Recently unlocked</h3><a href="#trophies">Trophy cabinet</a></div>
      ${recentAch.length ? `<div class="shelf" style="grid-template-columns:repeat(auto-fill,minmax(100px,1fr));margin-bottom:12px">${recentAch.map(u => trophyTile(achById(u.id), w.ach[u.id])).join('')}</div>` : '<p class="mute">No trophies yet. Log runs to earn them.</p>'}</div>
    <div class="card"><div class="card-h"><h3>${icon('egg', 18)} Recently earned</h3><a href="#collection">Collection</a></div>
      ${recentCol.length ? `<div class="cgrid" style="grid-template-columns:repeat(auto-fill,minmax(118px,1fr))">${recentCol.map(c => creatureCard(c, { date: false })).join('')}</div>` : '<p class="mute">Your collection is empty. Each run you log summons one creature.</p>'}</div>
  </section>`;
}

function firstSteps(w) {
  const step = (n, ic, t, d, done) => `<div class="fstep ${done ? 'done' : ''}"><span class="emb" style="--c:#e1a93a">${icon(done ? 'check' : ic, 20)}</span><div><b>${n}. ${t}</b><p class="note">${d}</p></div></div>`;
  const submitted = S().runs.length > 0;
  return `<section class="card gilt" style="margin-bottom:16px"><div class="card-h"><h3>${icon('flame', 18)} Your journey begins</h3></div>
    <p class="ink2" style="margin-bottom:14px">Your account starts empty on purpose. Everything you see here (distance, XP, creatures, trophies, records) comes only from runs you log.</p>
    <div class="fsteps">${step(1, 'run', 'Log a run', 'Workout type, distance and time.', submitted)}${step(2, 'spark', 'Earn rewards', 'XP, a creature and trophies, straight away.', submitted)}${step(3, 'trend', 'Keep going', 'Build streaks, records and levels.', false)}</div>
    <div class="row wrap" style="margin-top:14px"><button class="btn gold" data-act="log">${icon('plus', 18)} Log your first run</button><a class="btn" href="#programs">${icon('wand', 18)} Build a training program</a><a class="btn ghost" href="#friends">${icon('userplus', 18)} Find friends</a></div></section>`;
}

export function after(root) {
  const wk = weekly(W().runs, 12);
  const goal = S().profile.goals.find(g => g.kind === 'week')?.target;
  barChart(root.querySelector('#d-week'), wk.map((x, i) => ({ label: x.label, value: x.km, hi: i === wk.length - 1, tip: `Week of ${fmtDate(x.start)}<br><b>${fmtKm(x.km)} km</b> · ${x.n} runs · ${fmtDur(x.time, true)}` })), { unit: 'km', goal, dim: '#7d6430' });
}

on('goto', el => (location.hash = el.dataset.to));
on('plan', el => showPlanItem(el.dataset.id));
on('logplan', el => openRunForm({ planId: el.dataset.id }));
