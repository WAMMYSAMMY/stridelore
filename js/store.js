// State container + persistence. All derived data comes from computeWorld().
// Two completely separate saves exist: the user's PERSONAL account (starts empty) and an
// optional DEMO world with sample data. Demo data is never written into the personal save.
// Runs are logged instantly and count straight away (no proof or review step).
import { buildSampleState, buildFreshState, PERSONAS, friendRuns, personaById } from './seed.js';
import { computeWorld } from './engine.js';
import { setCustomTypes } from './data/workouts.js';
import { buildChallenges } from './challenges.js';
import { today, uid, sum } from './util.js';
import { deleteProof } from './proof.js';

const KEYS = { personal: 'stridelore.personal.v2', demo: 'stridelore.demo.v2' };
const MODE_KEY = 'stridelore.mode';
const LEGACY_KEY = 'stridelore.save.v1';
let state = null, world = null, mode = 'personal';
const listeners = new Set();
const friendCache = new Map();

const ls = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } },
};
function readSaved(m) { try { const raw = ls.get(KEYS[m]); const s = raw ? JSON.parse(raw) : null; return s && s.version === 2 ? s : null; } catch { return null; } }
function persist() { ls.set(KEYS[mode], JSON.stringify(state)); }

export const isVerified = r => (r.status ?? 'verified') === 'verified';

/** The old v1 save was the sample world. Only runs the user typed in themselves (real timestamps)
 *  are carried over, and they go back through verification because they have no proof yet. */
function migrateLegacy(fresh) {
  const raw = ls.get(LEGACY_KEY);
  if (!raw) return fresh;
  try {
    const old = JSON.parse(raw);
    const mine = (old.runs || []).filter(r => r.createdAt > 1e12);
    fresh.runs = mine.map(r => ({ ...r, planId: undefined, status: 'verified' }));
  } catch { /* unreadable legacy save: start clean */ }
  ls.del(LEGACY_KEY);
  return fresh;
}

export function init(hotData) {
  const saved = ls.get(MODE_KEY);
  mode = hotData?.version === 2 ? hotData.meta?.mode || 'personal' : saved === 'demo' ? 'demo' : 'personal';
  state = (hotData?.version === 2 && hotData) || readSaved(mode);
  if (!state) { state = mode === 'demo' ? buildSampleState() : migrateLegacy(buildFreshState()); persist(); }
  normalise();
  recompute();
}
function normalise() {
  state.friendReqs ||= { out: [], in: [] };
  state.settings ||= {};
  state.settings.visibility ||= 'friends';
  state.meta ||= { mode, created: today() };
  // Proof of completion was removed: every run counts as soon as it is logged.
  state.runs.forEach(r => {
    if (r.proof?.id) deleteProof(r.proof.id);
    r.status = 'verified'; delete r.proof; delete r.review; delete r.history; delete r.submittedAt;
  });
}

export const S = () => state;
export const W = () => world;
export const getMode = () => mode;
export const isDemo = () => mode === 'demo';
export const onChange = f => (listeners.add(f), () => listeners.delete(f));
export const verifiedRuns = () => state.runs.filter(isVerified);
export const runsByStatus = st => state.runs.filter(r => (r.status ?? 'verified') === st);

// ---- simulated community ----
export function friendData(id) {
  const key = id + today();
  if (!friendCache.has(key)) {
    const p = personaById(id);
    if (!p) return null;
    const runs = friendRuns(p);
    friendCache.set(key, { persona: p, runs, world: computeWorld({ runs }) });
  }
  return friendCache.get(key);
}
export const friendList = () => state.friends.map(friendData).filter(Boolean);
export const allPersonas = () => PERSONAS;
export function searchUsers(q) {
  const t = q.trim().toLowerCase().replace(/^@/, '');
  if (!t) return [];
  return PERSONAS.filter(p => p.handle.toLowerCase().includes(t) || p.name.toLowerCase().includes(t));
}
export function relation(id) {
  if (state.friends.includes(id)) return 'friend';
  if (state.friendReqs.out.some(r => r.id === id)) return 'outgoing';
  if (state.friendReqs.in.some(r => r.id === id)) return 'incoming';
  return 'none';
}
export function measureIn(runs, start, end, measure) {
  const rs = runs.filter(r => r.date >= start && r.date <= end && isVerified(r));
  return measure === 'runs' ? rs.length : sum(rs, r => r.distance);
}

function duelResult(def, mine) {
  const T = today();
  if (def.metric === 'duel') {
    const o = friendData(def.opponent);
    const theirs = o ? measureIn(o.runs, def.start, def.end, def.measure) : 0;
    return { opponent: theirs, done: def.end < T && mine > theirs, lost: def.end < T && mine <= theirs, progress: mine };
  }
  const myVal = measureIn(state.runs, def.start, def.end, def.measure);
  const board = [{ id: 'me', v: myVal }, ...friendList().map(f => ({ id: f.persona.id, v: measureIn(f.runs, def.start, def.end, def.measure) }))].sort((a, b) => b.v - a.v);
  const rank = board.findIndex(b => b.id === 'me') + 1;
  // A league needs rivals and actual running: nobody wins a league alone or with zero distance.
  const contested = board.length > 1 && myVal > 0;
  return { rank, of: board.length, done: def.end < T && contested && rank <= def.top, lost: def.end < T && !(contested && rank <= def.top), progress: myVal };
}

function recompute() {
  setCustomTypes(state.customTypes);
  const challenges = buildChallenges(state);
  world = computeWorld({ runs: verifiedRuns(), plan: state.plan, programs: state.programs, challenges, profile: state.profile }, { duelResult });
  world.challenges = challenges;
  world.pending = runsByStatus('pending');
  world.rejected = runsByStatus('rejected');
}

/** Apply a mutation, recompute every derived system, persist, notify. Returns before/after worlds. */
export function commit(mutator) {
  const before = world;
  mutator(state);
  recompute();
  persist();
  listeners.forEach(f => f(before, world));
  return { before, after: world };
}
const reload = () => { friendCache.clear(); normalise(); recompute(); listeners.forEach(f => f(null, world)); };

const findRun = (s, id) => s.runs.find(r => r.id === id);
const log = (r, ev, extra = {}) => (r.history ||= []).push({ at: Date.now(), ev, ...extra });

// ---- actions ----
export const actions = {
  /** Runs are logged instantly and earn their rewards straight away. */
  submitRun(run) {
    return commit(s => { s.runs.push({ id: uid('run'), createdAt: Date.now(), ...run, status: 'verified' }); });
  },
  /** Plain edit. Pass {resubmit:true} to send it back to the review queue (rewards are withheld meanwhile). */
  updateRun(id, patch, { resubmit = false } = {}) {
    return commit(s => {
      const r = findRun(s, id); if (!r) return;
      Object.assign(r, patch);
      if (resubmit) { const was = r.status; r.status = 'pending'; r.submittedAt = Date.now(); r.review = null; log(r, was === 'rejected' ? 'resubmitted' : was === 'verified' ? 'changed after approval' : 'updated'); }
    });
  },
  /** Simulated manual review. Idempotent: only a PENDING run can be decided, so approval can never pay out twice. */
  reviewRun(id, decision, { reason = '', note = '' } = {}) {
    const r0 = findRun(state, id);
    if (!r0 || r0.status !== 'pending' || !['verified', 'rejected'].includes(decision)) return null;
    return commit(s => {
      const r = findRun(s, id);
      r.status = decision;
      r.review = { decision, at: Date.now(), by: 'Reviewer (simulated)', reason, note };
      log(r, decision, reason ? { reason } : {});
    });
  },
  setProof(id, proof) { return commit(s => { const r = findRun(s, id); if (r) { r.proof = proof; log(r, 'evidence replaced'); } }); },
  removeProof(id) {
    const r0 = findRun(state, id); const pid = r0?.proof?.id;
    const res = commit(s => { const r = findRun(s, id); if (r) { r.proof = null; log(r, 'evidence removed'); } });
    if (pid) deleteProof(pid);
    return res;
  },
  deleteRun(id) {
    const pid = findRun(state, id)?.proof?.id;
    const res = commit(s => { s.runs = s.runs.filter(r => r.id !== id); });
    if (pid) deleteProof(pid);
    return res;
  },
  addPlan(items) { return commit(s => { s.plan.push(...(Array.isArray(items) ? items : [items]).map(w => ({ id: uid('w'), ...w }))); }); },
  updatePlan(id, patch) { return commit(s => { const w = s.plan.find(x => x.id === id); if (w) Object.assign(w, patch); }); },
  deletePlan(id) { return commit(s => { s.plan = s.plan.filter(w => w.id !== id); s.runs.forEach(r => { if (r.planId === id) delete r.planId; }); }); },
  addProgram(program, workouts) { return commit(s => { s.programs.push(program); s.plan.push(...workouts); }); },
  updateProgram(id, patch) { return commit(s => { const p = s.programs.find(x => x.id === id); if (p) Object.assign(p, patch); }); },
  deleteProgram(id) {
    return commit(s => {
      const ids = new Set(s.plan.filter(w => w.programId === id).map(w => w.id));
      s.plan = s.plan.filter(w => !ids.has(w.id)); s.programs = s.programs.filter(p => p.id !== id);
      s.runs.forEach(r => { if (ids.has(r.planId)) delete r.planId; });
    });
  },
  setProfile(patch) { return commit(s => Object.assign(s.profile, patch)); },
  setMeta(patch) { return commit(s => Object.assign(s.meta, patch)); },
  toggleFav(kind, id) {
    return commit(s => {
      const k = kind === 'trophy' ? 'favTrophies' : 'favCreatures';
      const list = s.profile[k] || (s.profile[k] = []);
      const i = list.indexOf(id);
      if (i >= 0) list.splice(i, 1); else { list.push(id); if (list.length > 6) list.shift(); }
    });
  },
  // ---- friend requests (simulated: other users answer after a short delay) ----
  sendRequest(id) {
    return commit(s => {
      if (relation(id) !== 'none' || !personaById(id)) return;
      s.friendReqs.out.push({ id, at: Date.now(), respondAt: Date.now() + 5000 + Math.round(Math.random() * 7000) });
    });
  },
  cancelRequest(id) { return commit(s => { s.friendReqs.out = s.friendReqs.out.filter(r => r.id !== id); }); },
  acceptRequest(id) { return commit(s => { s.friendReqs.in = s.friendReqs.in.filter(r => r.id !== id); if (!s.friends.includes(id)) s.friends.push(id); }); },
  declineRequest(id) { return commit(s => { s.friendReqs.in = s.friendReqs.in.filter(r => r.id !== id); }); },
  /** Prototype tool: lets you try the "accept a request" side without a real second user. Never runs by itself. */
  simulateIncoming() {
    const pool = PERSONAS.filter(p => relation(p.id) === 'none');
    if (!pool.length) return null;
    const p = pool[Math.floor(Math.random() * pool.length)];
    commit(s => { s.friendReqs.in.push({ id: p.id, at: Date.now() }); });
    return p;
  },
  /** Resolves outgoing requests whose simulated reply time has passed. Returns the ids that accepted. */
  tickRequests() {
    const due = state.friendReqs.out.filter(r => r.respondAt <= Date.now()).map(r => r.id);
    if (!due.length) return [];
    commit(s => { s.friendReqs.out = s.friendReqs.out.filter(r => !due.includes(r.id)); due.forEach(id => { if (!s.friends.includes(id)) s.friends.push(id); }); });
    return due;
  },
  removeFriend(id) { return commit(s => { s.friends = s.friends.filter(f => f !== id); }); },
  toggleLike(postId) { return commit(s => { s.social.likes[postId] = !s.social.likes[postId]; }); },
  comment(postId, text) { return commit(s => { (s.social.comments[postId] ||= []).push({ who: 'me', text, at: Date.now() }); }); },
  setJoin(id, joined) { return commit(s => { s.challengeJoins[id] = joined; }); },
  addCustomType(t) { return commit(s => { s.customTypes.push({ ...t, id: 'custom-' + uid('t').slice(2, 9) }); }); },
  deleteCustomType(id) { return commit(s => { s.customTypes = s.customTypes.filter(t => t.id !== id); }); },
  setSettings(patch) { return commit(s => Object.assign(s.settings, patch)); },
  setSeen(patch) { state.seen = { ...state.seen, ...patch }; persist(); },
  // ---- modes ----
  switchMode(m) {
    if (m === mode || !KEYS[m]) return;
    persist();
    mode = m; ls.set(MODE_KEY, m);
    state = readSaved(m) || (m === 'demo' ? buildSampleState() : buildFreshState());
    persist(); reload();
  },
  resetDemo() { if (mode !== 'demo') return; state = buildSampleState(); persist(); reload(); },
  resetAccount() {
    if (mode !== 'personal') return;
    state.runs.forEach(r => r.proof?.id && deleteProof(r.proof.id));
    state = buildFreshState(); persist(); reload();
  },
  importJSON(obj) {
    if (!obj || obj.version !== 2 || !Array.isArray(obj.runs)) throw new Error('Not a Stridelore v2 save');
    if ((obj.meta?.mode || 'personal') !== mode) throw new Error(`That is a ${obj.meta?.mode} save; switch to ${obj.meta?.mode} mode first.`);
    state = obj; persist(); reload();
  },
};
export const snapshot = () => state;
