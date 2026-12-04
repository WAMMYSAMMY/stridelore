// The run-completion ceremony: summary → summoning → creature → XP → trophies & milestones.
import { esc, fmtKm, fmtDur, fmtPace, fmtInt } from '../util.js';
import { icon } from '../art/icons.js';
import { creatureSVG } from '../art/creatures.js';
import { trophySVG } from '../art/trophies.js';
import { ACHIEVEMENTS, achById, titleFor, LEVEL_REWARDS } from '../data/achievements.js';
import { TIERS, VARIANTS } from '../data/realms.js';
import { typeById } from '../data/workouts.js';
import { S } from '../store.js';
import { rarityPill, rarityColor, eggSVG, runeRing, progress, progressText, creatureCard } from './components.js';
import { go } from './core.js';

let active = null;

function particles(canvas) {
  const ctx = canvas.getContext('2d');
  let ps = [], raf = 0, W = 0, H = 0;
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * d; canvas.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
  size(); addEventListener('resize', size);
  const tick = () => {
    ctx.clearRect(0, 0, W, H);
    ps = ps.filter(p => p.life > 0);
    for (const p of ps) {
      if (p.target) { p.vx += (p.target.x - p.x) * 0.004; p.vy += (p.target.y - p.y) * 0.004; p.vx *= 0.94; p.vy *= 0.94; }
      else { p.vy += p.g || 0; p.vx *= 0.985; p.vy *= 0.985; }
      p.x += p.vx; p.y += p.vy; p.life -= p.decay;
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(tick);
  };
  tick();
  return {
    center() { const el = canvas.parentElement.querySelector('.portal'); if (!el) return { x: W / 2, y: H / 2 }; const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; },
    converge(colors, n = 90) {
      const c = this.center();
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = 180 + Math.random() * 260; ps.push({ x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d, vx: 0, vy: 0, r: 1 + Math.random() * 2.2, c: colors[i % colors.length], life: 1.4, decay: 0.008, target: c }); }
    },
    burst(colors, n = 140, power = 9) {
      const c = this.center();
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = 2 + Math.random() * power; ps.push({ x: c.x, y: c.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, g: 0.05, r: 1 + Math.random() * 3, c: colors[i % colors.length], life: 1, decay: 0.008 + Math.random() * 0.01 }); }
    },
    confetti(colors) { for (let i = 0; i < 120; i++) ps.push({ x: Math.random() * W, y: -10, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, g: 0.03, r: 2 + Math.random() * 2, c: colors[i % colors.length], life: 1.6, decay: 0.006 }); },
    stop() { cancelAnimationFrame(raf); removeEventListener('resize', size); },
  };
}

export function playReveal(runId, before, after, { replay = false, verified = false } = {}) {
  active?.close();
  const rec = after.recs.get(runId);
  if (!rec) return;
  const run = rec.run, c = rec.collectible;
  const newAch = before ? after.unlocked.filter(u => !before.ach[u.id]?.unlocked).map(u => u.id) : rec.achievements;
  const xpGain = before ? after.xp - before.xp : rec.xpTotal;
  const lvBefore = before ? before.level : rec.levelBefore, lvAfter = before ? after.level : rec.levelAfter;
  const rc = rarityColor(c.rarity), glow = c.tier >= 0 ? VARIANTS[c.v].pal.g : '#ffd26a';
  const colors = [rc, glow, '#fff6d0', '#f6d995'];
  const rIdx = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythical'].indexOf(c.rarity);
  const fast = S().settings?.revealSpeed === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tier = TIERS[c.tier];
  const milestones = ACHIEVEMENTS.filter(a => !after.ach[a.id].unlocked && !a.hidden).map(a => ({ a, p: after.ach[a.id].progress })).sort((x, y) => y.p.pct - x.p.pct).slice(0, 3);
  const rewards = LEVEL_REWARDS.filter(r => r.level > lvBefore && r.level <= lvAfter);
  const items = rec.xp.slice();
  const listed = items.reduce((a, x) => a + x.xp, 0);
  if (before && xpGain !== listed) items.push({ label: 'History recalculated (back-dated run)', xp: xpGain - listed });

  const el = document.createElement('div');
  el.className = 'rv';
  el.innerHTML = `<canvas></canvas><div class="flash"></div>
  <div class="rv-top"><div class="rv-steps">${[0, 1, 2, 3].map(i => `<i data-s="${i}"></i>`).join('')}</div>
  <div class="row"><button class="btn ghost sm" data-skip>${icon('skip', 16)} Skip</button><button class="btn ghost sm icon" data-x aria-label="Close">${icon('x', 18)}</button></div></div>
  <div class="rv-stage" id="rv-stage"></div>`;
  document.body.appendChild(el);
  const P = particles(el.querySelector('canvas'));
  const stage = el.querySelector('#rv-stage');
  const timers = [];
  const later = (f, ms) => timers.push(setTimeout(f, fast ? 0 : ms));
  let step = -1;
  const setStep = i => { step = i; el.querySelectorAll('.rv-steps i').forEach((d, j) => d.classList.toggle('on', j <= i)); timers.splice(0).forEach(clearTimeout); };
  const nav = (next, label = 'Continue') => `<div class="rv-nav">${next ? `<button class="btn gold" data-next="${next}">${label} ${icon('right', 16)}</button>` : ''}</div>`;

  const count = (node, to, dur = 900, f = v => fmtInt(v)) => {
    if (fast) { node.textContent = f(to); return; }
    const t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - (1 - k) ** 3; node.textContent = f(to * e); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };

  const stages = [
    () => {
      stage.innerHTML = `<div class="eyebrow">${replay ? 'Replaying' : verified ? 'Run verified' : 'Run complete'} · ${esc(typeById(run.typeId).name)}</div><h1>${replay ? 'A tale retold' : verified ? 'Proof accepted' : 'The path remembers'}</h1>
      <div class="rv-sum"><div><b id="c-d">0</b><span>kilometres</span></div><div><b>${fmtDur(run.duration)}</b><span>duration</span></div><div><b>${fmtPace(run.duration / run.distance)}</b><span>min / km</span></div></div>
      ${rec.prs.filter(p => p.old !== undefined).map(p => `<span class="pill" style="color:#f6d995;border-color:#8a6a2a;margin:4px">New ${p.label} record · ${fmtDur(p.time)} (was ${fmtDur(p.old)})</span>`).join('')}
      ${rec.scheduled ? `<p class="ink2" style="margin-top:10px">${icon('calendar', 14)} Scheduled workout completed</p>` : ''}
      <p class="ink2" style="margin-top:14px">Something stirs in ${esc(tier.realm)}…</p>${nav(1, 'Summon')}`;
      count(stage.querySelector('#c-d'), run.distance, 900, v => fmtKm(v, 2));
      later(() => go2(1), 3200);
    },
    () => {
      stage.innerHTML = `<div class="eyebrow">${esc(tier.realm)}</div>
      <div class="portal" style="--rc:${rc}"><div class="rays"></div><div class="ring">${runeRing(rc)}</div><div class="ring2">${runeRing(glow)}</div>
      <div class="egg">${eggSVG(glow)}</div><div class="beast">${creatureSVG(c, { title: c.name })}</div></div>
      <div class="rv-name"><div style="margin-bottom:8px">${rarityPill(c.rarity)} ${c.radiant ? '<span class="pill" style="color:#fff6d0;border-color:#ff5d8f">Radiant edition</span>' : ''}</div><h1>${esc(c.name)}</h1><p class="ink2" style="margin-top:6px">${esc(c.lore)}</p>
      <div class="rv-why"><div><i>${icon('road', 18)}</i><span><b>Realm, from distance</b>${esc(c.why.realm)}</span></div><div><i>${icon(typeById(run.typeId).icon, 18)}</i><span><b>Species, from workout type</b>${esc(c.why.species)}</span></div><div><i>${icon('gauge', 18)}</i><span><b>Hue, from pace</b>${esc(c.why.hue)}</span></div></div>
      ${rec.specials.length ? `<p class="eyebrow" style="margin-top:18px">Bonus find${rec.specials.length > 1 ? 's' : ''}</p><div class="cgrid" style="width:100%;max-width:${rec.specials.length * 190}px;margin:0 auto">${rec.specials.map(s => creatureCard(s, { act: 'noop' })).join('')}</div>` : ''}
      ${rec.newEntries.includes(c.key) ? '<p style="color:#4cf09a;margin-top:12px;font-weight:700">New codex entry discovered</p>' : ''}${nav(2, 'Claim XP')}</div>`;
      const portal = stage.querySelector('.portal'), name = stage.querySelector('.rv-name');
      P.converge(colors, 60 + rIdx * 25);
      later(() => {
        portal.classList.add('revealed'); name.classList.add('on');
        const fl = el.querySelector('.flash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
        P.burst(colors, 90 + rIdx * 45, 6 + rIdx * 1.5);
        if (rIdx >= 4) setTimeout(() => P.confetti(colors), 500);
      }, 1700);
    },
    () => {
      stage.innerHTML = `<div class="eyebrow">Experience earned</div><div class="rv-total">+<span id="c-xp">0</span> XP</div>
      <div class="rv-xp"><ul>${items.map((x, i) => `<li style="animation-delay:${fast ? 0 : i * 0.12}s"><span>${esc(x.label)}</span><b>${x.xp > 0 ? '+' : ''}${x.xp}</b></li>`).join('')}</ul></div>
      <div style="width:100%;margin-top:18px;text-align:left"><div class="row" style="justify-content:space-between"><b>Level ${after.level} · ${esc(after.title)}</b><span class="ink2 num">${fmtInt(after.levelInfo.cur)} / ${fmtInt(after.levelInfo.need)} XP</span></div>
      <div class="bar thick xpbar" style="margin-top:8px"><i id="rv-xpbar"></i></div></div>
      ${lvAfter > lvBefore ? `<div class="lvup" id="rv-lv" hidden><div class="eyebrow">Level up</div><h1 style="font-family:var(--display)">Level ${lvAfter}</h1><p class="ink2">${titleFor(lvAfter) !== titleFor(lvBefore) ? `New title: <b style="color:var(--gold2)">${esc(titleFor(lvAfter))}</b>. ` : ''}${rewards.length ? 'Unlocked: ' + rewards.map(r => `<b>${esc(r.name)}</b>`).join(', ') + '. Equip them in Profile.' : 'Your legend grows.'}</p></div>` : ''}
      ${nav(3, newAch.length ? `Reveal ${newAch.length} troph${newAch.length > 1 ? 'ies' : 'y'}` : 'Continue')}`;
      count(stage.querySelector('#c-xp'), xpGain, 1100);
      const bar = stage.querySelector('#rv-xpbar');
      if (lvAfter > lvBefore) {
        bar.style.width = '100%';
        later(() => { bar.style.transition = 'none'; bar.style.width = '0'; void bar.offsetWidth; bar.style.transition = ''; bar.style.width = (after.levelInfo.pct * 100) + '%'; const lv = stage.querySelector('#rv-lv'); lv.hidden = false; P.burst(['#f6d995', '#fff', '#b57bff'], 160, 10); }, 1000);
      } else later(() => (bar.style.width = (after.levelInfo.pct * 100) + '%'), 60);
    },
    () => {
      stage.innerHTML = `<div class="eyebrow">Chronicle updated</div><h1>${newAch.length ? 'Trophies unlocked' : 'Onward'}</h1>
      ${newAch.length ? `<div class="rv-achs">${newAch.map((id, i) => { const a = achById(id); return `<div class="rv-ach" style="animation-delay:${fast ? 0 : i * 0.18}s">${trophySVG(a)}<b>${esc(a.name)}</b><span class="note">${esc(a.desc)}</span><div style="margin-top:6px">${rarityPill(a.rarity)}</div></div>`; }).join('')}</div>` : '<p class="ink2" style="margin-top:8px">No new trophies this time, but every run moves the needle.</p>'}
      ${rec.challenges.length ? `<p style="margin-top:16px;color:#4cf09a;font-weight:700">${icon('swords', 16)} Challenge complete: ${rec.challenges.map(id => esc(after.challenges.find(x => x.def.id === id)?.def.title || id)).join(', ')}</p>` : ''}
      ${rec.program ? `<p style="margin-top:8px;color:var(--gold2);font-weight:700">${icon('scroll', 16)} Training program complete! The Oathstone is yours.</p>` : ''}
      <div style="width:100%;text-align:left;margin-top:22px"><h3 style="margin-bottom:10px">Next milestones</h3>
      ${milestones.map(({ a, p }) => `<div style="margin-bottom:12px"><div class="row" style="justify-content:space-between"><span><b>${esc(a.name)}</b> <span class="note">${esc(a.desc)}</span></span><span class="note nw">${Math.round(p.pct * 100)}%</span></div>${progress(p.pct, { cls: 'thin' })}<span class="note">${progressText(a, p)}</span></div>`).join('')}</div>
      <div style="display:grid;grid-template-columns:110px minmax(0,1fr);gap:14px;align-items:center;width:100%;text-align:left;margin-top:8px;padding:12px;border:1px solid #3a3152;border-radius:14px"><div>${creatureSVG(c)}</div><div><b>${esc(c.name)}</b><div class="note">${rarityPill(c.rarity)} · +${xpGain} XP · Level ${after.level}</div></div></div>
      <div class="rv-nav"><button class="btn" data-goto="collection">${icon('egg', 16)} View collection</button><button class="btn" data-goto="trophies">${icon('cup', 16)} Trophy cabinet</button><button class="btn gold" data-x>Done</button></div>`;
      if (newAch.length) later(() => P.burst(['#f6d995', '#fff', rc], 100, 7), 200);
    },
  ];
  const go2 = i => { if (i >= stages.length) return; setStep(i); stages[i](); stage.scrollIntoView?.({ block: 'start' }); };
  const close = () => { timers.forEach(clearTimeout); P.stop(); el.remove(); document.removeEventListener('keydown', key); active = null; };
  const key = e => { if (e.key === 'Escape') close(); else if ((e.key === 'Enter' || e.key === 'ArrowRight') && step < 3 && !e.target.closest('button')) go2(step + 1); };
  document.addEventListener('keydown', key);
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.next) go2(+b.dataset.next);
    else if (b.hasAttribute('data-skip')) go2(3);
    else if (b.hasAttribute('data-x')) close();
    else if (b.dataset.goto) { close(); go(b.dataset.goto); }
  });
  active = { close };
  go2(fast ? 3 : 0);
}
