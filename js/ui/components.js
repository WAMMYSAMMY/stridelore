// Reusable view fragments.
import { esc, fmtKm, fmtDur, fmtPace, fmtDate, relDate, clamp } from '../util.js';
import { icon } from '../art/icons.js';
import { creatureSVG } from '../art/creatures.js';
import { trophySVG } from '../art/trophies.js';
import { typeById, catOfType } from '../data/workouts.js';
import { RARITIES, TIERS } from '../data/realms.js';
import { demoThumb } from '../proof.js';

export const rarityName = id => RARITIES.find(r => r.id === id)?.name || id;
export const rarityPill = id => `<span class="pill rar rar-${id}">${rarityName(id)}</span>`;
export const rarityColor = id => RARITIES.find(r => r.id === id)?.color || '#999';

export function typeChip(typeId, { label = true } = {}) {
  const t = typeById(typeId), c = catOfType(typeId);
  return `<span class="tchip" style="--c:${c.color}"><span class="emb sm">${icon(t.icon, 15)}</span>${label ? esc(t.name) : ''}</span>`;
}
export const progress = (pct, { cls = '', color = '' } = {}) => `<div class="bar ${cls}"><i style="width:${clamp(pct * 100, 0, 100).toFixed(1)}%;${color ? `--c:${color}` : ''}"></i></div>`;

export function avatar(p, size = 48, level = null) {
  return `<span class="av fr-${p.frame || 'none'}" style="--c:${p.color || '#e1a93a'};width:${size}px;height:${size}px">${icon(p.sigil || 'flame', 24)}${level !== null ? `<span class="lv">${level}</span>` : ''}</span>`;
}

export function plaque(k, v, unit = '', sub = '', ic = '', act = '') {
  const tag = act ? 'button' : 'div';
  return `<${tag} class="plaque" ${act}><div class="k">${ic ? `<span class="emb xs">${icon(ic, 12)}</span>` : ''}${k}</div><div class="v">${v}${unit ? `<small>${unit}</small>` : ''}</div>${sub ? `<div class="s">${sub}</div>` : ''}</${tag}>`;
}

const RIDX = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4, mythical: 5 };
/** Rarity indicator: one gem per tier, so rarity never depends on colour alone. */
export const rarityPips = r => `<span class="pips" aria-label="${esc(r)} rarity">${Array.from({ length: (RIDX[r] ?? 0) + 1 }, () => '<i></i>').join('')}</span>`;
export function creatureCard(c, { count = 0, date = true, act = 'creature', unknown = false } = {}) {
  const rc = rarityColor(c.rarity);
  if (unknown) {
    return `<div class="ccard unknown" style="--rc:${rc}"><div class="art">${creatureSVG(c, { silhouette: true })}</div><div class="nm">${c.special?.hidden ? 'Hidden find' : '???'}</div>
    <div class="meta"><span>${c.tier >= 0 ? esc(TIERS[c.tier].realm) : esc(c.special?.season ? c.special.season + ' season' : 'Special')}</span>${c.special && !c.special.hidden ? '' : ''}</div></div>`;
  }
  return `<button class="ccard r-${c.rarity} ${c.radiant ? 'radiant' : ''}" style="--rc:${rc}" data-act="${act}" data-key="${esc(c.key)}" data-id="${esc(c.id || '')}">
    ${c.radiant ? '<span class="radiant-tag">Radiant</span>' : ''}${count > 1 ? `<span class="cnt">×${count}</span>` : ''}
    <div class="art">${creatureSVG(c, { title: c.name })}</div>${rarityPips(c.rarity)}<div class="nm">${esc(c.name)}</div>
    <div class="meta">${rarityPill(c.rarity)}${date && c.date ? `<span class="nw">${fmtDate(c.date)}</span>` : ''}</div></button>`;
}

export function runRow(run, rec, { act = 'run' } = {}) {
  const c = rec?.collectible;
  return `<button class="lrow" data-act="${act}" data-id="${esc(run.id)}">
    <span class="mini-cr" style="--rc:${c ? rarityColor(c.rarity) : '#444'}">${c ? creatureSVG(c) : ''}</span>
    <span><span class="t">${esc(typeById(run.typeId).name)}</span><span class="d"> · ${relDate(run.date)}${run.route ? ' · ' + esc(run.route) : ''}</span>
      <span class="d" style="display:block">${c ? `${esc(c.name)} · ` : ''}+${rec?.xpTotal || 0} XP</span></span>
    <span class="vals"><span><b>${fmtKm(run.distance, 2)}</b><span>km</span></span><span class="hide-s"><b>${fmtDur(run.duration)}</b><span>time</span></span><span><b>${fmtPace(run.duration / run.distance)}</b><span>/km</span></span></span></button>`;
}

export function trophyTile(a, st, { act = 'trophy', fav = false } = {}) {
  const locked = !st?.unlocked;
  const hidden = locked && a.hidden;
  return `<button class="tro ${locked ? 'locked' : ''}" data-act="${act}" data-id="${a.id}" data-tip="${esc(hidden ? 'Hidden achievement' : a.name)}${locked ? '' : ' · ' + fmtDate(st.date)}">
    ${fav ? `<span class="fav">${icon('star', 14)}</span>` : ''}${trophySVG(a, { locked })}<span class="nm">${hidden ? '???' : esc(a.name)}</span></button>`;
}

export function achCard(a, st) {
  const locked = !st?.unlocked, hidden = locked && a.hidden;
  const p = st?.progress;
  return `<button class="acard ${locked ? 'locked' : ''}" data-act="trophy" data-id="${a.id}">${trophySVG(a, { locked })}
    <span><span class="row" style="gap:8px"><span class="nm">${hidden ? 'Hidden achievement' : esc(a.name)}</span></span>
    <span class="ds" style="display:block">${hidden ? 'Keep exploring Vaelmoor to reveal this one.' : esc(a.desc)}</span>
    ${locked ? (hidden ? '' : `${progress(p?.pct || 0, { cls: 'thin' })}<span class="note" style="display:block;margin-top:4px">${progressText(a, p)}</span>`) : `<span class="row wrap" style="gap:6px">${rarityPill(a.rarity)}<span class="note">${fmtDate(st.date)} · +${a.xp} XP</span></span>`}</span></button>`;
}

export function progressText(a, p) {
  if (!p) return '';
  const v = p.value;
  if (a.lower) return v === Infinity ? 'No qualifying run yet' : `Best ${fmtDur(v)} · target ${fmtDur(a.target)}`;
  const fmt = x => (a.unit === 'km' ? fmtKm(x, x < 100 ? 1 : 0) + ' km' : a.unit === 'h' ? Math.floor(x) + ' h' : a.unit === 'm' ? Math.round(x).toLocaleString('en-GB') + ' m' : Math.floor(x).toLocaleString('en-GB') + (a.unit ? ' ' + a.unit : ''));
  return `${fmt(Math.min(v, a.target))} of ${fmt(a.target)}`;
}

export const eggSVG = color => `<svg class="eggsvg" viewBox="0 0 100 120"><defs><radialGradient id="eg" cx=".35" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="${color}"/><stop offset="1" stop-color="#1a1030"/></radialGradient></defs>
<path d="M50 6 C78 6 94 54 94 76 C94 102 74 116 50 116 C26 116 6 102 6 76 C6 54 22 6 50 6Z" fill="url(#eg)"/>
<path d="M30 60 l8 -6 6 8 8 -10 8 8 8 -6" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/>
<path d="M22 40 C26 26 34 18 40 16" stroke="#fff" stroke-width="3" fill="none" opacity=".6" stroke-linecap="round"/></svg>`;

export const runeRing = color => `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="92" fill="none" stroke="${color}" stroke-width="1.5" opacity=".6"/><circle cx="100" cy="100" r="84" fill="none" stroke="${color}" stroke-width="1" stroke-dasharray="2 6" opacity=".7"/>
${Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8; return `<path d="M${100 + Math.cos(a) * 88} ${100 + Math.sin(a) * 88} l${Math.cos(a + 1.2) * 6} ${Math.sin(a + 1.2) * 6} l${Math.cos(a - 1.2) * 6} ${Math.sin(a - 1.2) * 6}" stroke="${color}" stroke-width="1.5" fill="none"/>`; }).join('')}</svg>`;

/** emptyState(text, btn) or emptyState(icon, title, text, btn) */
export function emptyState(a, b = '', c, d = '') {
  if (c === undefined) return `<div class="empty">${a}${b ? `<div style="margin-top:12px">${b}</div>` : ''}</div>`;
  return `<div class="empty rich"><span class="emb lg" style="--c:#e1a93a">${icon(a, 26)}</span><b>${b}</b><p>${c}</p>${d ? `<div class="row wrap" style="justify-content:center;margin-top:12px">${d}</div>` : ''}</div>`;
}

// ---- verification ----
export const STATUS = {
  pending: { label: 'Pending review', icon: 'pending', color: '#f5c46a' },
  verified: { label: 'Verified', icon: 'verified', color: '#3fd17f' },
  rejected: { label: 'Rejected', icon: 'rejected', color: '#ff7a6b' },
};
export const runStatus = r => r.status ?? 'verified';
export function statusPill(st, { short = false } = {}) {
  const s = STATUS[st] || STATUS.verified;
  return `<span class="spill s-${st}" style="--sc:${s.color}">${icon(s.icon, 14)}${short ? '' : ` ${s.label}`}</span>`;
}
/** Small private thumbnail of the evidence. Full image loads on demand (data-act="evidence"). */
export function proofThumb(run, size = 64) {
  const p = run.proof;
  if (!p) return `<span class="pthumb none" style="width:${size}px;height:${size}px" title="No evidence attached">${icon('image', 18)}</span>`;
  const src = p.thumb || (p.demo ? demoThumb(p.id) : '');
  return `<button class="pthumb" style="width:${size}px;height:${size}px" data-act="evidence" data-id="${esc(run.id)}" aria-label="View private evidence">${src ? `<img alt="" src="${esc(src)}">` : icon('image', 18)}<span class="lockb">${icon('lock', 11)}</span></button>`;
}
