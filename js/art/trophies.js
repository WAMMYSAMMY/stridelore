// Trophy artwork: shape by achievement category, metal by rarity.
import { iconPath } from './icons.js';
import { ACH_CATS } from '../data/achievements.js';

export const METALS = {
  common: { name: 'Bronze', l: '#f6c79a', b: '#b8733a', d: '#4f2a12', e: '#3a1f0e' },
  uncommon: { name: 'Silver', l: '#ffffff', b: '#b9c3d0', d: '#4a5566', e: '#26303d' },
  rare: { name: 'Gold', l: '#fff4c4', b: '#e8b23e', d: '#73440c', e: '#4a2c06' },
  epic: { name: 'Arcane', l: '#f1deff', b: '#a565f0', d: '#33115f', e: '#fff0b8' },
  legendary: { name: 'Celestial', l: '#ffffff', b: '#ffd56b', d: '#b5501a', e: '#5a2208' },
};
let n = 0;
const emblem = (name, x, y, s, col) => `<g transform="translate(${x - 12 * s} ${y - 12 * s}) scale(${s})"><path d="${iconPath(name)}" fill="none" stroke="${col}" stroke-width="${2 / s * 1.1}" stroke-linecap="round" stroke-linejoin="round"/></g>`;

const SHAPES = {
  cup: (g, m, ic) => `<path d="M30 22 h60 v20 c0 24 -14 38 -30 40 c-16 -2 -30 -16 -30 -40Z" fill="url(#m${g})"/>
<path d="M30 28 c-16 0 -18 22 2 28 M90 28 c16 0 18 22 -2 28" stroke="url(#m${g})" stroke-width="6" fill="none"/>
<path d="M36 26 c0 20 6 34 14 42" stroke="${m.l}" stroke-width="4" fill="none" opacity=".7" stroke-linecap="round"/>
<path d="M54 82 h12 l4 18 h-20Z" fill="url(#d${g})"/><path d="M40 100 h40 l4 10 h-48Z" fill="url(#m${g})"/>${emblem(ic, 60, 46, 0.95, m.e)}`,
  medal: (g, m, ic) => `<path d="M38 6 L52 52 L60 46 L68 52 L82 6 L70 6 L60 36 L50 6Z" fill="#7d2238"/><path d="M50 6 L60 36 L70 6" fill="#b2344f"/>
<circle cx="60" cy="78" r="32" fill="url(#m${g})"/><circle cx="60" cy="78" r="25" fill="none" stroke="${m.d}" stroke-width="2"/>
<circle cx="60" cy="78" r="32" fill="none" stroke="${m.l}" stroke-width="2" stroke-dasharray="2 4" opacity=".6"/>${emblem(ic, 60, 78, 1.1, m.e)}`,
  shield: (g, m, ic) => `<path d="M60 8 L98 20 V58 C98 88 80 104 60 114 C40 104 22 88 22 58 V20Z" fill="url(#m${g})"/>
<path d="M60 16 L90 26 V58 C90 82 76 96 60 104 C44 96 30 82 30 58 V26Z" fill="none" stroke="${m.d}" stroke-width="2.5"/>
<path d="M60 8 V114" stroke="${m.l}" stroke-width="1.5" opacity=".35"/>${emblem(ic, 60, 58, 1.2, m.e)}`,
  star: (g, m, ic) => `<path d="M60 6 L73 40 L110 42 L81 64 L92 100 L60 80 L28 100 L39 64 L10 42 L47 40Z" fill="url(#m${g})"/>
<path d="M60 18 L69 44 L96 46 L75 62 L83 88 L60 74 L37 88 L45 62 L24 46 L51 44Z" fill="none" stroke="${m.d}" stroke-width="2"/>${emblem(ic, 60, 58, 0.9, m.e)}`,
  crown: (g, m, ic) => `<path d="M18 86 L14 30 L38 52 L60 16 L82 52 L106 30 L102 86Z" fill="url(#m${g})"/>
<circle cx="14" cy="28" r="6" fill="url(#m${g})"/><circle cx="60" cy="14" r="7" fill="url(#m${g})"/><circle cx="106" cy="28" r="6" fill="url(#m${g})"/>
<path d="M18 86 h84 v14 h-84Z" fill="url(#d${g})"/><circle cx="40" cy="93" r="4" fill="#ff5d8f"/><circle cx="60" cy="93" r="4" fill="#59b2ff"/><circle cx="80" cy="93" r="4" fill="#4cf09a"/>${emblem(ic, 60, 62, 0.95, m.e)}`,
  gem: (g, m, ic) => `<path d="M32 22 H88 L108 48 L60 112 L12 48Z" fill="url(#m${g})"/><path d="M12 48 H108 M32 22 L46 48 L60 112 L74 48 L88 22 M46 48 L60 22 L74 48" stroke="${m.d}" stroke-width="1.6" fill="none" opacity=".7"/>
<path d="M32 22 L46 48 L12 48Z" fill="${m.l}" opacity=".45"/>${emblem(ic, 60, 66, 0.75, m.e)}`,
  orb: (g, m, ic) => `<path d="M30 96 C30 84 90 84 90 96 L96 110 H24Z" fill="url(#d${g})"/><circle cx="60" cy="58" r="40" fill="url(#m${g})"/>
<circle cx="60" cy="58" r="40" fill="none" stroke="${m.l}" stroke-width="1.5" opacity=".6"/><ellipse cx="46" cy="40" rx="14" ry="9" fill="#fff" opacity=".35" transform="rotate(-30 46 40)"/>${emblem(ic, 60, 60, 1.1, m.e)}`,
};

const RI = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 };
const laurel = (side, col) => { const sx = side < 0 ? 1 : -1;
  return `<g transform="translate(${side < 0 ? 0 : 120} 0) scale(${sx} 1)"><path d="M30 112 C10 96 6 70 14 44" stroke="${col}" stroke-width="2.5" fill="none" stroke-linecap="round"/>${[0, 1, 2, 3, 4, 5].map(i => { const y = 104 - i * 12, x = 22 - Math.sin(i / 5 * 2.4) * 10 + (i > 3 ? 4 : 0);
    return `<ellipse cx="${x - 6}" cy="${y}" rx="7" ry="3.4" transform="rotate(-35 ${x - 6} ${y})" fill="${col}"/><ellipse cx="${x + 5}" cy="${y - 4}" rx="7" ry="3.4" transform="rotate(35 ${x + 5} ${y - 4})" fill="${col}" opacity=".85"/>`; }).join('')}</g>`; };
const plinth = (r, g) => [
  `<path d="M30 122 h60 l4 12 h-68Z" fill="#3a2a1c"/><path d="M30 122 h60" stroke="#5e4530" stroke-width="2"/>`,
  `<path d="M28 122 h64 l4 12 h-72Z" fill="#2c2a36"/><path d="M28 122 h64" stroke="#8a8fa0" stroke-width="2"/><rect x="48" y="125" width="24" height="5" rx="1.5" fill="#8a8fa0" opacity=".6"/>`,
  `<path d="M24 120 h72 l6 14 h-84Z" fill="#2a2230"/><path d="M24 120 h72" stroke="url(#gt${g})" stroke-width="3"/><path d="M22 134 h76" stroke="#73440c" stroke-width="2"/><rect x="46" y="124" width="28" height="6" rx="2" fill="url(#gt${g})"/>`,
  `<path d="M22 119 h76 l7 15 h-90Z" fill="#1d1230"/><path d="M22 119 h76" stroke="#c99bff" stroke-width="2.5"/>${[34, 48, 60, 72, 86].map((x, i) => `<path d="M${x} ${127 + (i % 2)} l3 -4 3 4 -3 3z" fill="#d7b4ff" class="tpulse" style="animation-delay:${i * 0.3}s"/>`).join('')}`,
  `<path d="M18 118 h84 l8 16 h-100Z" fill="url(#gt${g})"/><path d="M18 118 h84" stroke="#fff6cf" stroke-width="2"/><path d="M10 134 h100" stroke="#7a4708" stroke-width="2.5"/>${[36, 60, 84].map((x, i) => `<path d="M${x} ${126} l4 -5 4 5 -4 4z" fill="${['#ff4d6d', '#5ad1ff', '#6ef3c5'][i]}" stroke="#fff" stroke-width=".8"/>`).join('')}`,
][r];

export function trophySVG(a, { locked = false, cls = '' } = {}) {
  const g = 't' + (n++).toString(36);
  const m = METALS[a.rarity];
  const r = locked ? 0 : RI[a.rarity] ?? 0;
  const shape = ACH_CATS.find(c => c.id === a.cat)?.shape || 'orb';
  const back = [
    '', '',
    laurel(-1, '#b88a2a') + laurel(1, '#b88a2a'),
    `<g class="tspin" opacity=".75" fill="none"><circle cx="60" cy="62" r="56" stroke="#c99bff" stroke-width="1.3" stroke-dasharray="2 5"/>${Array.from({ length: 10 }, (_, i) => { const t = i / 10 * Math.PI * 2; return `<path d="M${60 + Math.cos(t) * 50} ${62 + Math.sin(t) * 50} l3 -5 3 5 -3 4z" fill="#d7b4ff"/>`; }).join('')}</g>` + laurel(-1, '#9a6cd6') + laurel(1, '#9a6cd6'),
    `<g class="tspin slow" opacity=".6">${Array.from({ length: 16 }, (_, i) => { const t = i * Math.PI / 8; return `<path d="M60 62 L${60 + Math.cos(t - 0.06) * 80} ${62 + Math.sin(t - 0.06) * 80} L${60 + Math.cos(t + 0.06) * 80} ${62 + Math.sin(t + 0.06) * 80}Z" fill="#ffe7a0" opacity="${i % 2 ? 0.5 : 1}"/>`; }).join('')}</g>
     <g opacity=".9"><path d="M28 70 C10 60 2 40 0 22 C10 32 16 34 22 32 C18 42 24 48 30 48 C26 56 30 62 36 64Z" fill="url(#gt${g})"/><g transform="translate(120 0) scale(-1 1)"><path d="M28 70 C10 60 2 40 0 22 C10 32 16 34 22 32 C18 42 24 48 30 48 C26 56 30 62 36 64Z" fill="url(#gt${g})"/></g></g>` + laurel(-1, '#e1a93a') + laurel(1, '#e1a93a'),
  ][r];
  const aura = r >= 3 ? `<circle cx="60" cy="60" r="54" fill="url(#a${g})"/>` : '';
  const sparks = r >= 1 ? [[96, 20], [22, 30], [100, 88], [16, 96]].slice(0, r + 1).map(([x, y], i) => `<path d="M${x} ${y - 6} L${x + 1.6} ${y - 1.6} L${x + 6} ${y} L${x + 1.6} ${y + 1.6} L${x} ${y + 6} L${x - 1.6} ${y + 1.6} L${x - 6} ${y} L${x - 1.6} ${y - 1.6}Z" fill="${r >= 4 ? '#fff6cf' : m.l}" class="ttw" style="animation-delay:${i * 0.6}s"/>`).join('') : '';
  const sheen = r >= 2 ? `<g mask="url(#k${g})"><rect class="tsweep" x="-60" y="0" width="40" height="140" fill="url(#s${g})" transform="skewX(-20)"/></g>` : '';
  return `<svg class="tr tr-r${r} ${locked ? 'locked' : ''} ${cls}" viewBox="0 0 120 140" role="img" aria-label="${a.name}"><defs>
<linearGradient id="m${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${m.l}"/><stop offset=".45" stop-color="${m.b}"/><stop offset="1" stop-color="${m.d}"/></linearGradient>
<linearGradient id="d${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${m.b}"/><stop offset="1" stop-color="${m.d}"/></linearGradient>
<linearGradient id="gt${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6cf"/><stop offset=".5" stop-color="#ffcf4a"/><stop offset="1" stop-color="#9a5b0c"/></linearGradient>
<linearGradient id="s${g}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<filter id="w${g}"><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0"/></filter>
<mask id="k${g}" maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="140"><use href="#h${g}" filter="url(#w${g})"/></mask>
<radialGradient id="a${g}"><stop offset="0" stop-color="${m.b}" stop-opacity=".55"/><stop offset="1" stop-color="${m.b}" stop-opacity="0"/></radialGradient></defs>
${back}${aura}<g transform="translate(0 6)"><g id="h${g}">${SHAPES[shape](g, m, a.icon)}</g>${sheen}</g>${sparks}${plinth(r, g)}</svg>`;
}
