// Procedural creature artwork. One archetype per realm, four species each,
// recoloured by the pace hue. Light comes from the upper left.
import { VARIANTS, TIERS } from '../data/realms.js';

const SPECIAL_PAL = {
  frost: { b: '#8fd3ff', d: '#24557f', l: '#f0fbff', a: '#ffffff', g: '#a6e8ff' },
  bloom: { b: '#f08cb8', d: '#82294f', l: '#ffe0ef', a: '#fff4a8', g: '#ff9fd0' },
  sun: { b: '#ffb43a', d: '#934407', l: '#fff0b0', a: '#ffffff', g: '#ffcf5a' },
  leafowl: { b: '#d9692a', d: '#62260e', l: '#ffd6a0', a: '#ffe58a', g: '#ff9a4a' },
  moth: { b: '#b9c2e0', d: '#383f62', l: '#f4f6ff', a: '#e2e8ff', g: '#c9d4ff' },
  golem: { b: '#8c8a99', d: '#33313e', l: '#d9d6e2', a: '#7ff3c8', g: '#5ee8b8' },
  lantern: { b: '#e1a93a', d: '#4f2e0d', l: '#fff1bd', a: '#fff6d0', g: '#ffcf5a' },
  oathstone: { b: '#6c6f86', d: '#22243a', l: '#c7cadb', a: '#8af4ff', g: '#59b2ff' },
  hourglass: { b: '#c9a45a', d: '#4f3a1a', l: '#fff1bd', a: '#c69bff', g: '#d6a8ff' },
};

let n = 0;
let R = 0; // rarity index of the creature currently being drawn (0 common … 5 mythical)
const eye = (x, y, r, p, look = 1) => {
  if (R < 2) return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fffaf0"/><circle cx="${x + look * r * 0.25}" cy="${y + r * 0.1}" r="${r * 0.62}" fill="#1a1222"/><circle cx="${x + look * r * 0.05}" cy="${y - r * 0.3}" r="${r * 0.26}" fill="#fff"/>`;
  // rare+: glowing irises; legendary+: slit pupils and a halo of light
  const iris = R >= 5 ? '#ff7ad9' : R >= 4 ? '#ffd45a' : p.a;
  return `<circle cx="${x}" cy="${y}" r="${r * (R >= 4 ? 2.1 : 1.7)}" fill="${iris}" opacity="${R >= 4 ? 0.45 : 0.3}" class="cr-eyeglow"/><circle cx="${x}" cy="${y}" r="${r}" fill="#160f22"/><circle cx="${x + look * r * 0.15}" cy="${y + r * 0.05}" r="${r * 0.78}" fill="${iris}"/>
${R >= 4 ? `<ellipse cx="${x + look * r * 0.15}" cy="${y + r * 0.05}" rx="${r * 0.18}" ry="${r * 0.62}" fill="#1a0f12"/>` : `<circle cx="${x + look * r * 0.2}" cy="${y + r * 0.1}" r="${r * 0.36}" fill="#1a1222"/>`}<circle cx="${x - look * r * 0.15}" cy="${y - r * 0.35}" r="${r * 0.24}" fill="#fff"/>`;
};
const star4 = (x, y, s, c) => `<path d="M${x} ${y - s}L${x + s * 0.28} ${y - s * 0.28}L${x + s} ${y}L${x + s * 0.28} ${y + s * 0.28}L${x} ${y + s}L${x - s * 0.28} ${y + s * 0.28}L${x - s} ${y}L${x - s * 0.28} ${y - s * 0.28}Z" fill="${c}"/>`;
const flameP = (x, y, w, h) => `M${x} ${y} C${x - w} ${y - h * 0.35} ${x - w * 0.4} ${y - h * 0.7} ${x} ${y - h} C${x + w * 0.4} ${y - h * 0.7} ${x + w} ${y - h * 0.35} ${x} ${y}Z`;

function defs(u, p) {
  return `<defs>
<radialGradient id="gl${u}" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="${p.g}" stop-opacity=".55"/><stop offset=".6" stop-color="${p.g}" stop-opacity=".12"/><stop offset="1" stop-color="${p.g}" stop-opacity="0"/></radialGradient>
<linearGradient id="bd${u}" x1=".15" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${p.l}"/><stop offset=".38" stop-color="${p.b}"/><stop offset="1" stop-color="${p.d}"/></linearGradient>
<linearGradient id="dk${u}" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="${p.b}"/><stop offset="1" stop-color="${p.d}"/></linearGradient>
<linearGradient id="lt${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="${p.l}" stop-opacity=".85"/></linearGradient>
<radialGradient id="gw${u}"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${p.a}"/><stop offset="1" stop-color="${p.g}" stop-opacity="0"/></radialGradient>
</defs>`;
}

// ---- archetypes: each returns SVG body markup ----
const ARCH = {
  wisp(s, u, p) {
    const B = `url(#bd${u})`;
    let back = '', front = '';
    if (s === 1) back += [0, 1, 2].map(i => `<circle cx="${100 + Math.cos(i * 2.1) * 62}" cy="${108 + Math.sin(i * 2.1) * 34}" r="${6 - i}" fill="url(#gw${u})"/>`).join('') + `<path d="M84 150 C70 168 82 182 66 192 M100 156 C100 172 110 180 104 194 M116 150 C130 168 120 180 136 190" stroke="${p.g}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".55"/>`;
    if (s === 2) back += `<ellipse cx="62" cy="96" rx="34" ry="18" transform="rotate(-30 62 96)" fill="${p.a}" opacity=".35" stroke="${p.l}" stroke-width="1.5"/><ellipse cx="138" cy="96" rx="34" ry="18" transform="rotate(30 138 96)" fill="${p.a}" opacity=".35" stroke="${p.l}" stroke-width="1.5"/><ellipse cx="70" cy="126" rx="20" ry="10" transform="rotate(20 70 126)" fill="${p.a}" opacity=".3"/><ellipse cx="130" cy="126" rx="20" ry="10" transform="rotate(-20 130 126)" fill="${p.a}" opacity=".3"/>`;
    const tip = s === 3 ? '' : `<path d="M100 26 C108 40 116 46 112 60 C106 54 100 52 98 44 C96 38 98 32 100 26Z" fill="${p.l}"/>`;
    const crown = s === 3 ? [78, 100, 122].map((x, i) => `<path d="${flameP(x, i === 1 ? 62 : 70, 9, i === 1 ? 30 : 22)}" fill="${i === 1 ? p.a : p.l}"/>`).join('') : '';
    if (s === 2) front += [[46, 60], [156, 54], [160, 140]].map(([x, y]) => star4(x, y, 7, p.a)).join('');
    if (s === 0) front += `<ellipse cx="62" cy="128" rx="9" ry="6" fill="${p.b}" transform="rotate(-30 62 128)"/><ellipse cx="138" cy="128" rx="9" ry="6" fill="${p.b}" transform="rotate(30 138 128)"/>`;
    return `${back}<path d="M100 44 C128 72 146 98 146 126 A46 42 0 0 1 54 126 C54 98 72 72 100 44Z" fill="${B}"/>
<path d="M100 44 C88 62 74 80 66 104 C80 90 92 76 100 44Z" fill="#fff" opacity=".35"/>
<ellipse cx="100" cy="132" rx="28" ry="24" fill="${p.l}" opacity=".45"/>${tip}${crown}
${eye(86, 124, s === 3 ? 7 : 9, p)}${eye(114, 124, s === 3 ? 7 : 9, p)}
${s === 3 ? `<path d="M77 117 h18 M105 117 h18" stroke="${p.d}" stroke-width="3" stroke-linecap="round"/>` : ''}
<path d="M93 141 Q100 147 107 141" stroke="${p.d}" stroke-width="2.5" fill="none" stroke-linecap="round"/>${front}`;
  },

  beast(s, u, p) {
    const B = `url(#bd${u})`, D = `url(#dk${u})`;
    const tails = [
      `<path d="M78 166 C34 170 22 128 40 100 C46 126 60 140 84 146Z" fill="${D}"/><path d="M40 100 C36 112 38 122 44 130 C46 120 44 110 40 100Z" fill="${p.l}"/>`,
      `<path d="M80 164 C50 168 40 150 36 126" stroke="${p.d}" stroke-width="7" fill="none" stroke-linecap="round"/>${[0, 1, 2, 3, 4, 5].map(i => `<path d="M36 126 l${Math.cos(i) * 12} ${-8 - Math.sin(i) * 10}" stroke="${p.a}" stroke-width="3" stroke-linecap="round"/>`).join('')}`,
      `<path d="M80 160 C66 164 58 158 56 148 C64 150 72 150 82 150Z" fill="${D}"/><circle cx="56" cy="148" r="5" fill="${p.d}"/>`,
      `<circle cx="72" cy="158" r="13" fill="${p.l}"/><circle cx="68" cy="154" r="6" fill="#fff" opacity=".7"/>`,
    ];
    const ears = [
      `<path d="M88 66 L80 26 L106 54Z" fill="${D}"/><path d="M88 60 L84 36 L100 54Z" fill="${p.l}" opacity=".7"/><path d="M114 56 L130 22 L134 62Z" fill="${B}"/><path d="M118 56 L128 32 L130 58Z" fill="${p.l}" opacity=".7"/>`,
      `<circle cx="86" cy="58" r="13" fill="${D}"/><circle cx="86" cy="58" r="7" fill="${p.l}" opacity=".7"/><circle cx="128" cy="54" r="13" fill="${B}"/><circle cx="128" cy="54" r="7" fill="${p.l}" opacity=".7"/>${[0, 1, 2, 3, 4].map(i => `<path d="M107 50 l${(i - 2) * 6} ${-14 + Math.abs(i - 2) * 3}" stroke="${p.a}" stroke-width="3" stroke-linecap="round"/>`).join('')}<circle cx="107" cy="50" r="5" fill="${p.g}"/>`,
      `<path d="M88 66 L82 28 L106 54Z" fill="${D}"/><path d="M114 56 L128 22 L134 62Z" fill="${B}"/><path d="M82 28 L80 14 M128 22 L130 8" stroke="${p.d}" stroke-width="3" stroke-linecap="round"/>`,
      `<ellipse cx="88" cy="36" rx="9" ry="30" transform="rotate(-14 88 36)" fill="${D}"/><ellipse cx="88" cy="38" rx="4" ry="22" transform="rotate(-14 88 38)" fill="${p.l}" opacity=".7"/><ellipse cx="122" cy="32" rx="9" ry="31" transform="rotate(12 122 32)" fill="${B}"/><ellipse cx="122" cy="34" rx="4" ry="22" transform="rotate(12 122 34)" fill="${p.l}" opacity=".7"/>`,
    ];
    const mark = [
      `<circle cx="84" cy="118" r="7" fill="${p.a}" opacity=".55"/><circle cx="76" cy="132" r="5" fill="${p.a}" opacity=".5"/><circle cx="90" cy="106" r="4" fill="${p.a}" opacity=".5"/>`,
      '',
      `<path d="M80 88 l-14 4 M80 96 l-14 8 M136 88 l14 4 M136 96 l14 8" stroke="${p.l}" stroke-width="3" stroke-linecap="round"/>`,
      `<path d="M80 120 C90 112 96 120 92 132 M84 124 l6 2 M86 116 l5 4" stroke="${p.a}" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".7"/>`,
    ];
    return `${tails[s]}<path d="M72 172 C62 132 76 100 104 98 C132 96 146 132 140 172Z" fill="${B}"/>
<ellipse cx="110" cy="138" rx="16" ry="26" fill="${p.l}" opacity=".6"/>${mark[s]}
${ears[s]}<circle cx="108" cy="80" r="31" fill="${B}"/>
<path d="M120 80 C140 80 152 90 154 96 C142 104 126 104 116 98Z" fill="${p.l}"/>
<circle cx="153" cy="95" r="4" fill="#1a1222"/>${s === 2 ? `<path d="M80 88 l-14 4 M80 96 l-14 8" stroke="${p.l}" stroke-width="3" stroke-linecap="round"/>` : ''}
${eye(98, 78, 7.5, p)}${eye(124, 76, 7, p)}
<path d="M90 150 h14 v20 a7 7 0 0 1 -14 0Z M114 150 h14 v20 a7 7 0 0 1 -14 0Z" fill="${D}"/><path d="M91 168 h12 M115 168 h12" stroke="${p.l}" stroke-width="5" stroke-linecap="round"/>`;
  },

  newt(s, u, p) {
    const B = `url(#bd${u})`, D = `url(#dk${u})`;
    let back = '', top = '';
    if (s === 1) back = `<path d="M66 132 C70 86 128 80 146 126 C120 112 92 112 66 132Z" fill="${p.a}" opacity=".45" stroke="${p.l}" stroke-width="1.5"/><path d="M80 124 L92 96 M100 118 L106 92 M120 118 L124 96" stroke="${p.l}" stroke-width="2" opacity=".7"/>`;
    if (s === 2) top = [60, 76, 92, 108, 124].map((x, i) => `<path d="${flameP(x, 130 - Math.sin(i / 4 * Math.PI) * 4, 9, 22 + (i % 2) * 8)}" fill="${i % 2 ? p.a : p.g}"/>`).join('');
    if (s === 3) top = [66, 86, 106, 126].map((x, i) => `<circle cx="${x}" cy="${130 + (i % 2) * 2}" r="${9 - (i % 2) * 2}" fill="${D}"/><circle cx="${x - 2}" cy="${127 + (i % 2) * 2}" r="3" fill="${p.l}" opacity=".6"/>`).join('');
    const spots = s === 0 ? [70, 90, 110, 130].map(x => `<circle cx="${x}" cy="138" r="5" fill="${p.a}"/><circle cx="${x}" cy="138" r="9" fill="${p.g}" opacity=".3"/>`).join('') : '';
    return `${back}<path d="M64 146 C38 146 20 132 16 108 C30 126 44 136 70 136Z" fill="${D}"/>
<path d="M58 150 h10 l-4 22 h-10Z M80 154 h10 l2 20 h-12Z M126 154 h10 l4 20 h-12Z M146 150 h10 l6 20 h-12Z" fill="${D}"/>
<ellipse cx="104" cy="146" rx="54" ry="22" fill="${B}"/>${top}
<ellipse cx="108" cy="156" rx="40" ry="8" fill="${p.l}" opacity=".45"/>${spots}
<ellipse cx="160" cy="138" rx="26" ry="18" fill="${B}"/>${s === 3 ? `<circle cx="164" cy="122" r="11" fill="${B}"/>` : ''}
${eye(166, s === 3 ? 121 : 130, s === 3 ? 9 : 7, p)}
<path d="M150 146 Q166 152 182 142" stroke="${p.d}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
<path d="M52 172 h12 M76 174 h14 M124 174 h14 M148 170 h14" stroke="${p.l}" stroke-width="3" stroke-linecap="round"/>`;
  },

  bird(s, u, p) {
    const B = `url(#bd${u})`, D = `url(#dk${u})`;
    let back = '';
    if (s === 1) back = `<path d="M110 160 C140 176 168 170 190 150 C172 168 148 184 112 172Z" fill="${p.a}" opacity=".8"/><path d="M110 164 C140 186 160 192 184 186 C160 196 130 192 108 172Z" fill="${p.b}" opacity=".8"/>`;
    if (s === 3) back = `<path d="M74 164 C40 172 30 150 38 132" stroke="${p.d}" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="38" cy="128" rx="8" ry="11" fill="${p.d}"/>`;
    const wings = s === 2
      ? `<path d="M62 100 C30 80 14 60 6 40 C30 56 40 52 50 60 C44 70 56 78 60 76 C56 88 64 94 70 98Z" fill="${D}"/><path d="M138 100 C170 80 186 60 194 40 C170 56 160 52 150 60 C156 70 144 78 140 76 C144 88 136 94 130 98Z" fill="${D}"/>`
      : `<path d="M60 96 C40 122 44 160 72 170 C66 142 66 118 60 96Z" fill="${D}"/><path d="M140 96 C160 122 156 160 128 170 C134 142 134 118 140 96Z" fill="${D}"/>`;
    const tufts = s === 0 ? `<path d="M72 64 L62 34 L88 56Z M128 64 L138 34 L112 56Z" fill="${D}"/>` : s === 1 ? `<path d="M100 50 C96 36 104 26 112 22 C108 32 108 40 106 50Z" fill="${p.a}"/>` : s === 3 ? [0, 1, 2, 3, 4, 5, 6].map(i => { const a = Math.PI * (0.95 + i * 0.185); return `<path d="M${100 + Math.cos(a) * 30} ${92 + Math.sin(a) * 30} L${100 + Math.cos(a) * 46} ${92 + Math.sin(a) * 46} L${100 + Math.cos(a + 0.2) * 30} ${92 + Math.sin(a + 0.2) * 30}Z" fill="${p.d}"/>`; }).join('') : '';
    const chest = s === 2 ? `<path d="M104 116 L94 132 L104 132 L96 150" stroke="${p.a}" stroke-width="4" fill="none" stroke-linejoin="round" stroke-linecap="round"/>` : [0, 1, 2].map(r => [0, 1, 2].map(c => `<path d="M${88 + c * 12 + (r % 2) * 6} ${124 + r * 11} l4 4 4 -4" stroke="${p.d}" stroke-width="2" fill="none" opacity=".5"/>`).join('')).join('');
    return `${back}${tufts}${wings}<path d="M100 50 C140 50 150 100 146 138 C142 172 58 172 54 138 C50 100 60 50 100 50Z" fill="${B}"/>
<ellipse cx="100" cy="134" rx="30" ry="32" fill="${p.l}" opacity=".45"/>${chest}
<circle cx="82" cy="90" r="22" fill="${p.l}" opacity=".75"/><circle cx="118" cy="90" r="22" fill="${p.l}" opacity=".75"/>
<circle cx="82" cy="90" r="13" fill="${p.a}"/><circle cx="118" cy="90" r="13" fill="${p.a}"/>${eye(82, 90, 9, p, 0)}${eye(118, 90, 9, p, 0)}
<path d="M94 100 L106 100 L100 114Z" fill="#f0b23c"/>
<path d="M84 170 l-6 8 M88 170 v9 M92 170 l5 8 M108 170 l-5 8 M112 170 v9 M116 170 l6 8" stroke="#f0b23c" stroke-width="3" stroke-linecap="round"/>`;
  },

  serpent(s, u, p) {
    const body = 'M36 176 C34 136 92 146 96 116 C100 88 58 88 66 62 C72 44 100 38 116 52';
    const fins = s === 0 ? [[48, 150, -40], [92, 128, 20], [74, 82, -60], [80, 52, -30]].map(([x, y, r]) => `<path d="M${x} ${y} l-6 -20 l16 8Z" transform="rotate(${r} ${x} ${y})" fill="${p.a}" opacity=".85"/>`).join('') : '';
    const head = `<path d="M108 44 C124 32 152 36 164 50 C154 62 130 66 112 62 C104 58 102 50 108 44Z" fill="url(#bd${u})"/>`;
    let extra = '';
    if (s === 1) extra = `<path d="M162 54 C176 62 180 78 172 92 M160 58 C168 70 166 84 156 94" stroke="${p.a}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
    if (s === 2) extra = `<path d="M120 40 C118 24 126 14 136 10 C132 22 134 30 132 38Z M134 40 C136 26 146 18 156 18 C150 26 148 34 144 42Z" fill="${p.l}"/><path d="M150 60 l2 8 3 -7 M140 62 l2 7 3 -6" fill="#fff"/>` + [[30, 150], [170, 120], [160, 160], [24, 120]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${p.l}" opacity=".8"/>`).join('');
    if (s === 3) extra = `<circle cx="172" cy="56" r="13" fill="url(#gw${u})"/><circle cx="172" cy="56" r="8" fill="#fff" opacity=".9"/>`;
    if (s === 0 || s === 1) extra += `<path d="M118 42 C116 30 122 22 130 20 C128 30 130 36 128 42Z" fill="${p.a}" opacity=".9"/>`;
    return `<path d="M10 176 C30 168 50 184 70 176 S110 168 130 176 S170 184 190 176" stroke="${p.g}" stroke-width="3" fill="none" opacity=".5"/>
${fins}<path d="${body}" stroke="${p.d}" stroke-width="26" fill="none" stroke-linecap="round"/>
<path d="${body}" stroke="url(#bd${u})" stroke-width="20" fill="none" stroke-linecap="round"/>
<path d="M44 170 C44 144 96 150 100 118 C104 92 66 90 72 66" stroke="${p.l}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".6" stroke-dasharray="6 6"/>
${head}${eye(138, 47, 7, p)}<path d="M126 58 Q146 60 162 52" stroke="${p.d}" stroke-width="2" fill="none"/>${extra}
<path d="M14 186 C34 178 54 194 74 186 S114 178 134 186 S174 194 194 186" stroke="${p.l}" stroke-width="2" fill="none" opacity=".35"/>`;
  },

  phoenix(s, u, p) {
    const B = `url(#bd${u})`, D = `url(#dk${u})`;
    const big = s === 3 ? 1.12 : 1;
    const wing = `<path d="M92 100 C60 94 30 66 20 30 C40 46 52 50 62 46 C54 58 60 66 70 66 C62 76 72 86 92 88Z" fill="${D}"/><path d="M90 96 C66 90 44 70 34 46 C50 62 70 72 90 78Z" fill="${p.a}" opacity=".45"/>`;
    const halo = s === 3 ? `<circle cx="100" cy="66" r="30" fill="none" stroke="${p.a}" stroke-width="3" opacity=".8"/><circle cx="100" cy="66" r="36" fill="none" stroke="${p.g}" stroke-width="1.5" opacity=".6"/>` : '';
    const tail = s === 1
      ? `<path d="M96 140 C80 160 60 172 40 194 C60 184 80 176 100 156Z M104 140 C120 160 140 172 160 194 C140 184 120 176 100 156Z" fill="${p.a}" opacity=".9"/>`
      : `<path d="M100 140 C84 156 70 176 62 194 C78 184 90 174 100 160 C110 174 122 184 138 194 C130 176 116 156 100 140Z" fill="${D}"/><path d="M100 146 C96 164 98 180 100 196 C102 180 104 164 100 146Z" fill="${p.a}"/>`;
    const crest = s === 2 ? `<path d="${flameP(100, 58, 12, 44)}" fill="${p.g}"/><path d="${flameP(100, 58, 7, 30)}" fill="${p.a}"/>` + [[66, 36], [140, 30], [150, 120], [50, 126]].map(([x, y]) => star4(x, y, 5, p.a)).join('') : `<path d="${flameP(100, 58, 8, 22)}" fill="${p.a}"/>`;
    return `${halo}<g transform="translate(100 100) scale(${big}) translate(-100 -100)">${wing}<g transform="translate(200 0) scale(-1 1)">${wing}</g></g>${tail}
<path d="M100 74 C118 80 124 110 118 134 C114 148 86 148 82 134 C76 110 82 80 100 74Z" fill="${B}"/>
<ellipse cx="100" cy="122" rx="12" ry="18" fill="${p.l}" opacity=".6"/>${crest}
<circle cx="100" cy="68" r="15" fill="${B}"/>${eye(94, 66, 4.5, p)}${eye(106, 66, 4.5, p)}<path d="M96 74 L104 74 L100 82Z" fill="#f0b23c"/>`;
  },

  stag(s, u, p) {
    const B = `url(#bd${u})`, D = `url(#dk${u})`;
    const ant = s === 3
      ? `<path d="M66 50 C56 30 40 24 30 26 C38 30 42 38 40 44 C34 40 26 40 22 44 C34 46 44 54 56 58Z M78 48 C82 28 96 18 108 18 C100 24 98 32 100 38 C106 34 112 34 118 38 C106 40 94 48 84 56Z" fill="${p.l}" opacity=".9"/>`
      : `<path d="M64 52 C58 36 50 28 42 20 M56 38 L44 40 M60 46 L48 52 M74 50 C78 34 88 26 98 18 M82 36 L94 38 M78 44 L90 50" stroke="${p.l}" stroke-width="4" fill="none" stroke-linecap="round"/>` + (s === 0 ? [[42, 20], [44, 40], [98, 18], [94, 38]].map(([x, y]) => star4(x, y, 6, p.a)).join('') : '');
    const mark = s === 1 ? `<path d="M58 66 A7 7 0 1 0 64 74 A5.5 5.5 0 1 1 58 66Z" fill="${p.a}"/>` : '';
    const comet = s === 2 ? `<path d="M140 168 L196 150 M126 170 L186 166 M90 170 L150 180" stroke="${p.a}" stroke-width="3" stroke-linecap="round" opacity=".6"/><path d="M140 120 C160 114 180 118 196 110 C180 126 160 128 146 128Z" fill="${p.a}" opacity=".5"/>` : '';
    const mist = s === 3 ? `<ellipse cx="80" cy="96" rx="22" ry="12" fill="${p.a}" opacity=".35"/><ellipse cx="92" cy="104" rx="18" ry="9" fill="${p.g}" opacity=".35"/>` : '';
    const specks = [[96, 112], [118, 106], [132, 118], [108, 126], [140, 108]].map(([x, y]) => star4(x, y, 3, p.a)).join('');
    return `${comet}<path d="M86 132 l-4 40 h8 l4 -38Z M100 134 l2 38 h8 l-2 -40Z M130 134 l-4 38 h8 l4 -38Z M146 130 l4 42 h8 l-4 -44Z" fill="${D}"/>
<path d="M80 172 h10 M100 172 h10 M124 172 h10 M150 172 h10" stroke="${p.d}" stroke-width="5" stroke-linecap="round"/>
<ellipse cx="118" cy="118" rx="44" ry="24" fill="${B}"/><path d="M160 108 C170 104 172 112 166 116Z" fill="${p.l}"/>
<path d="M78 116 C70 96 66 80 66 66 L86 64 C88 82 96 98 104 106Z" fill="${B}"/>${mist}
${ant}<path d="M54 64 C60 52 80 50 86 60 C88 70 80 76 70 78 C62 80 52 86 44 84 C38 82 40 74 54 64Z" fill="${B}"/>
<ellipse cx="78" cy="56" rx="5" ry="10" transform="rotate(30 78 56)" fill="${D}"/>${mark}
${eye(66, 66, 5, p, -1)}<circle cx="42" cy="80" r="3" fill="#1a1222"/>
<ellipse cx="120" cy="130" rx="30" ry="7" fill="${p.l}" opacity=".35"/>${specks}`;
  },

  dragon(s, u, p) {
    const B = `url(#bd${u})`, D = `url(#dk${u})`;
    const wk = s === 1 ? 1.15 : 1;
    const wing = `<g transform="translate(130 100) scale(${wk}) translate(-130 -100)"><path d="M126 96 C142 54 176 30 196 30 C186 52 192 74 188 98 C178 92 166 96 160 108 C154 100 142 104 138 114Z" fill="${D}"/><path d="M130 96 L190 34 M140 104 L188 70 M150 108 L188 98" stroke="${p.l}" stroke-width="2" opacity=".5"/></g>`;
    const horns = s === 2
      ? `<path d="M80 40 C96 26 120 22 138 26 C122 30 108 36 92 46Z M74 44 C86 34 104 32 118 36 C104 40 94 44 84 50Z" fill="${p.l}"/>`
      : s === 3 ? `<path d="M76 40 C80 18 98 6 116 8 C102 14 94 26 90 42Z M64 44 C60 24 66 10 78 2 C74 16 76 30 76 44Z" fill="${p.l}"/><path d="M60 30 L64 18 L70 28 L76 14 L82 28 L88 18 L90 32Z" fill="#ffd86a" stroke="#a8761a" stroke-width="1.5"/>`
      : `<path d="M76 40 C80 22 94 14 108 14 C98 20 92 30 90 42Z M66 42 C62 28 68 18 78 12 C74 22 74 32 76 44Z" fill="${p.l}"/>`;
    const spines = s === 1 ? [0, 1, 2, 3, 4].map(i => `<path d="M${108 + i * 9} ${92 + i * 6} l8 -10 l2 12Z" fill="${p.d}"/>`).join('') : '';
    const bolts = s === 2 ? `<path d="M24 40 L34 56 L28 58 L38 76 M170 150 L180 160 L174 164 L186 178" stroke="${p.a}" stroke-width="3" fill="none" stroke-linejoin="round" stroke-linecap="round"/>` : '';
    const gem = s === 3 ? `<path d="M110 120 l8 -10 8 10 -8 12Z" fill="#ff5d8f" stroke="#fff" stroke-width="1.5"/>` : '';
    return `${bolts}${wing}<path d="M146 166 C178 172 192 150 180 132 C176 144 168 152 150 154Z" fill="${D}"/><path d="M180 132 l10 -6 -2 14Z" fill="${p.d}"/>
${spines}<path d="M70 172 C58 126 80 88 112 88 C144 88 158 128 152 172Z" fill="${B}"/>
${[0, 1, 2, 3].map(i => `<path d="M${92 - i * 2} ${118 + i * 14} Q112 ${124 + i * 14} ${132 + i * 2} ${118 + i * 14}" stroke="${p.l}" stroke-width="5" fill="none" opacity=".55" stroke-linecap="round"/>`).join('')}${gem}
<path d="M84 102 C70 84 68 66 74 52 L96 54 C94 70 98 84 106 94Z" fill="${B}"/>
${horns}<path d="M60 46 C70 34 96 36 100 52 C98 64 82 70 62 66 C44 64 34 56 60 46Z" fill="${B}"/>
<path d="M40 58 C50 62 64 62 74 60" stroke="${p.d}" stroke-width="2" fill="none"/><circle cx="44" cy="54" r="2" fill="#1a1222"/>
<ellipse cx="78" cy="50" rx="6" ry="5" fill="${p.a}"/><ellipse cx="78" cy="50" rx="1.8" ry="4.5" fill="#1a1222"/>
<path d="M84 168 h18 M118 168 h18" stroke="${p.d}" stroke-width="8" stroke-linecap="round"/><path d="M82 172 l-4 4 M90 172 v5 M120 172 l-2 5 M128 172 v5" stroke="${p.l}" stroke-width="2.5" stroke-linecap="round"/>`;
  },
};

const SPECIAL_ART = {
  frost: (u, p) => ARCH.stag(3, u, p) + [[36, 40], [164, 50], [30, 120], [176, 130]].map(([x, y]) => star4(x, y, 7, '#fff')).join(''),
  bloom: (u, p) => ARCH.beast(0, u, p) + [[46, 90], [150, 40], [160, 140], [40, 150]].map(([x, y]) => [0, 1, 2, 3, 4].map(i => `<ellipse cx="${x + Math.cos(i * 1.256) * 6}" cy="${y + Math.sin(i * 1.256) * 6}" rx="5" ry="3.5" transform="rotate(${i * 72} ${x + Math.cos(i * 1.256) * 6} ${y + Math.sin(i * 1.256) * 6})" fill="${p.l}"/>`).join('') + `<circle cx="${x}" cy="${y}" r="3" fill="${p.a}"/>`).join(''),
  sun: (u, p) => `<circle cx="100" cy="70" r="40" fill="${p.a}" opacity=".25"/>` + ARCH.newt(0, u, p),
  leafowl: (u, p) => ARCH.bird(0, u, p) + [[30, 60, 30], [170, 90, -20], [40, 150, 60], [160, 30, 10]].map(([x, y, r]) => `<path d="M${x} ${y} c6 -10 16 -10 20 0 c-6 8 -14 8 -20 0Z" transform="rotate(${r} ${x} ${y})" fill="${p.b}"/>`).join(''),
  moth: (u, p) => `<path d="M100 90 C70 40 22 40 20 80 C18 110 60 116 96 104Z M100 90 C130 40 178 40 180 80 C182 110 140 116 104 104Z" fill="url(#bd${u})"/><path d="M98 108 C76 120 50 150 64 162 C78 170 92 140 100 116Z M102 108 C124 120 150 150 136 162 C122 170 108 140 100 116Z" fill="url(#dk${u})"/>
<circle cx="56" cy="76" r="11" fill="${p.a}" opacity=".8"/><circle cx="144" cy="76" r="11" fill="${p.a}" opacity=".8"/><circle cx="56" cy="76" r="5" fill="${p.d}"/><circle cx="144" cy="76" r="5" fill="${p.d}"/>
<ellipse cx="100" cy="110" rx="10" ry="30" fill="${p.d}"/><circle cx="100" cy="80" r="10" fill="${p.b}"/>${eye(96, 78, 3.5, p)}${eye(104, 78, 3.5, p)}<path d="M96 72 C90 56 80 50 74 50 M104 72 C110 56 120 50 126 50" stroke="${p.l}" stroke-width="2" fill="none"/>`,
  golem: (u, p) => `<path d="M60 170 L66 120 L92 112 L110 112 L136 120 L142 170Z" fill="url(#bd${u})"/><path d="M48 120 L66 108 L72 150 L54 156Z M152 120 L134 108 L128 150 L146 156Z" fill="url(#dk${u})"/>
<path d="M74 112 L78 70 L124 70 L128 112Z" fill="url(#bd${u})"/><path d="M84 92 h12 M106 92 h12" stroke="${p.a}" stroke-width="5" stroke-linecap="round"/><path d="M90 130 L100 146 L112 128 L104 160" stroke="${p.a}" stroke-width="3" fill="none"/>
<path d="M70 70 l10 -14 8 10 10 -16 10 14 10 -10 6 16Z" fill="${p.d}"/><circle cx="100" cy="140" r="16" fill="url(#gw${u})" opacity=".8"/>`,
  lantern: (u, p) => `<path d="M100 18 C110 18 114 26 108 34 M92 34 h16" stroke="${p.d}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M76 40 h48 l-8 12 h-32Z" fill="url(#dk${u})"/>
<path d="M80 52 h40 l8 82 h-56Z" fill="${p.d}" opacity=".6"/><circle cx="100" cy="96" r="38" fill="url(#gw${u})"/><path d="${flameP(100, 120, 12, 40)}" fill="#fff"/>
<path d="M80 52 v82 M120 52 v82 M100 52 v82" stroke="url(#bd${u})" stroke-width="5"/><path d="M68 134 h64 l-6 14 h-52Z" fill="url(#bd${u})"/><path d="M60 148 h80" stroke="${p.d}" stroke-width="4" stroke-linecap="round"/>`,
  oathstone: (u, p) => `<path d="M70 172 L76 56 L100 30 L124 56 L130 172Z" fill="url(#bd${u})"/><path d="M100 30 L124 56 L130 172 L104 172 L102 56Z" fill="${p.d}" opacity=".45"/>
<path d="M92 70 L100 82 L108 70 M100 82 V100 M90 110 h20 M92 126 L108 142 M108 126 L92 142 M96 154 h8" stroke="${p.a}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M56 172 h88" stroke="${p.d}" stroke-width="6" stroke-linecap="round"/>`,
  hourglass: (u, p) => `<path d="M64 30 h72 M64 170 h72" stroke="url(#bd${u})" stroke-width="10" stroke-linecap="round"/><path d="M72 36 C72 80 98 90 98 100 C98 110 72 120 72 164 h56 C128 120 102 110 102 100 C102 90 128 80 128 36Z" fill="${p.l}" opacity=".25" stroke="${p.l}" stroke-width="2"/>
<path d="M78 150 C86 130 114 130 122 150 L124 164 H76Z M84 56 h32 C112 72 104 80 100 92 C96 80 88 72 84 56Z" fill="${p.a}"/><path d="M100 92 V150" stroke="${p.a}" stroke-width="2" stroke-dasharray="3 4"/><path d="M66 36 V164 M134 36 V164" stroke="url(#dk${u})" stroke-width="6"/>`,
};

// ---------- rarity layers ----------
const RAR_IDX = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4, mythical: 5 };
// where the head sits for each archetype (crest / crown / halo anchor) and how big headgear is
const HEAD = { wisp: [100, 30, 0.9], beast: [107, 46, 0.8], newt: [163, 112, 0.7], bird: [100, 46, 0.95], serpent: [136, 32, 0.7], phoenix: [100, 48, 0.75], stag: [68, 44, 0.65], dragon: [76, 30, 0.75], special: [100, 24, 0.85] };

const seeded = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const ringTicks = (r, n, len, c, w = 1.5) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return `<path d="M${100 + Math.cos(a) * r} ${100 + Math.sin(a) * r}L${100 + Math.cos(a) * (r - len)} ${100 + Math.sin(a) * (r - len)}" stroke="${c}" stroke-width="${w}"/>`; }).join('');
const runeGlyphs = (r, n, c) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, x = 100 + Math.cos(a) * r, y = 100 + Math.sin(a) * r, k = i % 4;
  const g = ['M-3 -4L0 4L3 -4', 'M-3 -4V4M-3 0L3 -4M-3 0L3 4', 'M0 -4V4M-3 -1L3 -1', 'M-3 4L0 -4L3 4M-2 1H2'][k];
  return `<path d="${g}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(a * 180 / Math.PI + 90).toFixed(0)})" stroke="${c}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`; }).join('');

function layerDefs(u, p, sky) {
  return `<radialGradient id="sk${u}" cx=".5" cy=".42" r=".6"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></radialGradient>
<radialGradient id="neb${u}" cx=".3" cy=".3" r=".9"><stop offset="0" stop-color="#ff7ad9" stop-opacity=".55"/><stop offset=".35" stop-color="#7b4dff" stop-opacity=".45"/><stop offset=".7" stop-color="#1e3a8a" stop-opacity=".5"/><stop offset="1" stop-color="#05040c"/></radialGradient>
<radialGradient id="sun${u}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff3c4" stop-opacity=".9"/><stop offset=".35" stop-color="#ffc94a" stop-opacity=".45"/><stop offset="1" stop-color="#ff8a00" stop-opacity="0"/></radialGradient>
<linearGradient id="pr${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff7ad9"/><stop offset=".25" stop-color="#ffd45a"/><stop offset=".5" stop-color="#6ef3c5"/><stop offset=".75" stop-color="#6aa8ff"/><stop offset="1" stop-color="#c78bff"/></linearGradient>
<linearGradient id="gold${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6cf"/><stop offset=".45" stop-color="#ffcf4a"/><stop offset="1" stop-color="#9a5b0c"/></linearGradient>
<linearGradient id="sh${u}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<clipPath id="cp${u}"><circle cx="100" cy="100" r="96"/></clipPath>
<filter id="wh${u}"><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0"/></filter>
<mask id="m${u}" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200"><use href="#b${u}" filter="url(#wh${u})"/></mask>
<filter id="au${u}" x="-30%" y="-30%" width="160%" height="160%"><feMorphology in="SourceAlpha" operator="dilate" radius="${R >= 5 ? 5 : R >= 4 ? 4 : 2.5}" result="d"/><feGaussianBlur in="d" stdDeviation="${R >= 4 ? 6 : 4}" result="b"/><feFlood flood-color="${R >= 5 ? '#ff7ad9' : R >= 4 ? '#ffc23a' : p.g}" flood-opacity="${R >= 4 ? 0.95 : 0.8}"/><feComposite in2="b" operator="in"/></filter>
<pattern id="pt${u}" width="${[0, 22, 14, 30, 34, 26][R]}" height="${[0, 22, 12, 30, 34, 26][R]}" patternUnits="userSpaceOnUse">${[
    '',
    `<circle cx="6" cy="7" r="3.2" fill="${p.l}" opacity=".22"/><circle cx="16" cy="16" r="2.2" fill="${p.l}" opacity=".18"/>`,
    `<path d="M0 12 A7 7 0 0 1 14 12" stroke="${p.d}" stroke-width="1.2" fill="none" opacity=".35"/><path d="M-7 6 A7 7 0 0 1 7 6 M7 6 A7 7 0 0 1 21 6" stroke="${p.l}" stroke-width="1" fill="none" opacity=".35"/>`,
    `<path d="M4 4 L12 12 L4 20 M18 6 L26 6 L22 14 M14 24 L24 26" stroke="${p.a}" stroke-width="1.1" fill="none" opacity=".5" stroke-linecap="round"/>`,
    `<path d="M2 17 C8 4 14 30 20 17 S30 4 34 17" stroke="#ffe39a" stroke-width="1.5" fill="none" opacity=".75"/><circle cx="17" cy="17" r="2" fill="#fff6cf" opacity=".9"/>`,
    `<rect width="26" height="26" fill="#120a2e" opacity=".45"/><circle cx="4" cy="5" r="1" fill="#fff"/><circle cx="17" cy="9" r="1.4" fill="#ffd6f5"/><circle cx="10" cy="20" r=".8" fill="#cfe3ff"/><circle cx="22" cy="21" r="1" fill="#fff"/>`,
  ][R]}</pattern>`;
}

function backdrop(u, p, seed) {
  if (R === 0) return '';
  const r = seeded(seed);
  let b = `<g clip-path="url(#cp${u})">`;
  if (R >= 5) b += `<rect width="200" height="200" fill="url(#neb${u})"/>` + Array.from({ length: 34 }, () => `<circle cx="${(r() * 200).toFixed(0)}" cy="${(r() * 200).toFixed(0)}" r="${(0.4 + r() * 1.3).toFixed(1)}" fill="#fff" opacity="${(0.4 + r() * 0.6).toFixed(2)}" class="tw" style="animation-delay:${(r() * 3).toFixed(2)}s"/>`).join('');
  else b += `<circle cx="100" cy="100" r="96" fill="url(#sk${u})" opacity="${[0, 0.7, 0.85, 0.95, 1][R]}"/>`;
  if (R === 1 || R === 2) b += `<ellipse cx="100" cy="196" rx="120" ry="34" fill="${p.d}" opacity=".55"/>` + Array.from({ length: 9 }, (_, i) => `<path d="M${14 + i * 22} 190 q${3 - r() * 6} ${-10 - r() * 14} ${2 + r() * 4} ${-20 - r() * 12}" stroke="${p.b}" stroke-width="2.5" fill="none" opacity=".5" stroke-linecap="round"/>`).join('');
  if (R >= 3) b += `<g class="spin slow" opacity="${R >= 4 ? 0.85 : 0.6}">${Array.from({ length: R >= 4 ? 24 : 14 }, (_, i) => { const a = (i / (R >= 4 ? 24 : 14)) * Math.PI * 2, w = R >= 4 ? 0.07 : 0.05; return `<path d="M100 100L${100 + Math.cos(a - w) * 150} ${100 + Math.sin(a - w) * 150}L${100 + Math.cos(a + w) * 150} ${100 + Math.sin(a + w) * 150}Z" fill="${R >= 5 ? '#c78bff' : R >= 4 ? '#ffd45a' : p.g}" opacity="${i % 2 ? 0.16 : 0.3}"/>`; }).join('')}</g>`;
  if (R >= 4) b += `<circle cx="100" cy="100" r="80" fill="url(#sun${u})" opacity="${R >= 5 ? 0.55 : 0.9}"/>`;
  b += '</g>';
  // rune circles: rare one ring, epic two, legendary+ ornate counter-rotating pair
  if (R >= 2) {
    const c = R >= 5 ? `url(#pr${u})` : R >= 4 ? `url(#gold${u})` : p.a;
    b += `<g class="spin" opacity="${R >= 4 ? 0.95 : 0.7}" fill="none"><circle cx="100" cy="100" r="88" stroke="${c}" stroke-width="${R >= 4 ? 2.2 : 1.4}" stroke-dasharray="${R >= 3 ? '2 5' : '1 6'}"/>${R >= 3 ? runeGlyphs(80, R >= 4 ? 16 : 10, c) : ringTicks(88, 24, 5, c)}</g>`;
    if (R >= 3) b += `<g class="spin rev" opacity=".75" fill="none"><circle cx="100" cy="100" r="70" stroke="${c}" stroke-width="1.2"/>${ringTicks(70, R >= 4 ? 36 : 18, 6, c, 1.2)}</g>`;
  }
  return b;
}

function wingsOfLight(u) {
  if (R < 4) return '';
  const c = R >= 5 ? `url(#pr${u})` : `url(#gold${u})`;
  const wing = `<path d="M100 104 C78 70 40 46 8 40 C22 56 26 66 22 74 C36 72 44 78 42 88 C54 84 62 90 60 100 C72 98 84 102 100 112Z" fill="${c}" opacity=".42"/><path d="M100 104 C76 76 44 56 14 46 M98 106 C72 86 50 78 26 74 M96 108 C78 96 64 92 44 90" stroke="#fff" stroke-width="1" opacity=".45" fill="none"/>`;
  return `<g class="flap l">${wing}</g><g class="flap r"><g transform="translate(200 0) scale(-1 1)">${wing}</g></g>`;
}

function headgear(u, p, arch) {
  if (R < 3) return '';
  const [x, y, k] = HEAD[arch] || HEAD.special;
  let g = '';
  if (R === 3) // epic: crystal diadem of light
    g = `<g opacity=".95">${[-14, 0, 14].map((dx, i) => `<path d="M${dx} 0 L${dx - 4} ${-8 - (i === 1 ? 10 : 4)} L${dx} ${-14 - (i === 1 ? 12 : 4)} L${dx + 4} ${-8 - (i === 1 ? 10 : 4)}Z" fill="${p.a}" stroke="#fff" stroke-width="1"/>`).join('')}<path d="M-20 2 Q0 -6 20 2" stroke="${p.l}" stroke-width="2.5" fill="none"/></g>`;
  else { // legendary / mythical: golden crown with gems
    g = `<path d="M-20 4 L-22 -16 L-11 -6 L0 -22 L11 -6 L22 -16 L20 4Z" fill="url(#gold${u})" stroke="#7a4708" stroke-width="1.4" stroke-linejoin="round"/><path d="M-20 4 H20" stroke="#7a4708" stroke-width="2"/>
<circle cx="0" cy="-22" r="3.2" fill="${R >= 5 ? '#ff7ad9' : '#ff4d6d'}" stroke="#fff" stroke-width="1"/><circle cx="-22" cy="-16" r="2.4" fill="#5ad1ff"/><circle cx="22" cy="-16" r="2.4" fill="#5ad1ff"/><path d="M-6 -3 l6 -6 6 6 -6 5z" fill="${R >= 5 ? '#6ef3c5' : '#ff4d6d'}" stroke="#fff" stroke-width=".8"/>`;
    if (R >= 5) g = `<ellipse cx="0" cy="-34" rx="26" ry="7" fill="none" stroke="url(#pr${u})" stroke-width="3" class="halo"/>` + g;
  }
  return `<g transform="translate(${x} ${y}) scale(${k})">${g}</g>`;
}

function motes(u, p, seed) {
  if (R === 0) return '';
  const r = seeded(seed), n = [0, 4, 7, 9, 12, 16][R];
  const col = R >= 5 ? ['#ff7ad9', '#6ef3c5', '#ffd45a', '#cfe3ff'] : R >= 4 ? ['#ffd45a', '#fff3c4'] : [p.l, p.a];
  return Array.from({ length: n }, (_, i) => { const x = 16 + r() * 168, y = 30 + r() * 150, s = 1 + r() * (R >= 3 ? 2.6 : 1.8);
    return R >= 3 && i % 3 === 0 ? `<g class="rise" style="animation-delay:${(r() * 4).toFixed(2)}s">${star4(x, y, s * 2.2, col[i % col.length])}</g>`
      : `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${s.toFixed(1)}" fill="${col[i % col.length]}" class="${R >= 2 ? 'tw' : ''}" style="animation-delay:${(r() * 3).toFixed(2)}s" opacity="${(0.4 + r() * 0.5).toFixed(2)}"/>`; }).join('');
}

const DEFAULT_SKY = ['#2a1d3a', '#0e0a16'];

/** item: { tier, famIdx, v, rarity } for creatures, or { variant: specialArtKey, rarity } for specials.
 *  Rarity decides how elaborate the art is: common creatures are small and plain, every step up
 *  adds habitat, runes, glowing eyes, body markings, auras, crests, crowns, wings and finally a cosmic form. */
export function creatureSVG(item, { cls = '', title = '', silhouette = false } = {}) {
  const u = 'c' + (n++).toString(36);
  let p, body, arch, sky = DEFAULT_SKY;
  R = silhouette ? 0 : RAR_IDX[item.rarity] ?? 0;
  if (item.tier >= 0 && item.famIdx !== undefined) {
    p = VARIANTS[item.v].pal; arch = TIERS[item.tier].arch; sky = TIERS[item.tier].sky;
    body = ARCH[arch](item.famIdx, u, p);
  } else {
    p = SPECIAL_PAL[item.variant] || SPECIAL_PAL.oathstone; arch = 'special';
    body = (SPECIAL_ART[item.variant] || SPECIAL_ART.oathstone)(u, p);
  }
  const seed = ((item.tier ?? -1) + 3) * 97 + (item.v || 0) * 13 + (item.famIdx || 0) * 7 + 1;
  const floaty = item.tier === 0 || item.variant === 'moth';
  const scale = [0.8, 0.88, 0.95, 1, 1, 1][R];
  const fx = R >= 3 ? `<use href="#b${u}" filter="url(#au${u})" class="aura"/>` : '';
  const tex = R >= 1 ? `<g mask="url(#m${u})" class="${R >= 3 ? 'pulse' : ''}"><rect width="200" height="200" fill="url(#pt${u})"/></g>` : '';
  const sheen = R >= 4 ? `<g mask="url(#m${u})"><rect class="sweep" x="-80" y="0" width="60" height="200" fill="url(#sh${u})" transform="skewX(-18)"/></g>` : '';
  R = silhouette ? 0 : RAR_IDX[item.rarity] ?? 0;
  const out = `<svg class="cr cr-r${R} ${cls}" viewBox="0 0 200 200" role="img" aria-label="${title}"><defs>${defs(u, p).replace(/<\/?defs>/g, '')}${layerDefs(u, p, sky)}</defs>
${silhouette ? '' : backdrop(u, p, seed)}
<circle class="cr-glow" cx="100" cy="104" r="96" fill="url(#gl${u})" opacity="${[0.35, 0.6, 0.8, 1, 1, 1][R]}"/>
<ellipse class="cr-shadow" cx="100" cy="${floaty ? 186 : 178}" rx="${(floaty ? 32 : 58) * scale}" ry="${floaty ? 5 : 8}" fill="#000" opacity=".38"/>
<g transform="translate(100 ${floaty ? 100 : 178}) scale(${scale}) translate(-100 -${floaty ? 100 : 178})">
${silhouette ? '' : wingsOfLight(u)}${fx}<g class="cr-body" id="b${u}">${body}</g>${tex}${sheen}${silhouette ? '' : headgear(u, p, arch)}</g>
${silhouette ? '' : motes(u, p, seed)}</svg>`;
  R = 0;
  return out;
}
