// Small SVG chart kit, drawn at real pixel size with ResizeObserver.
// Thin marks, rounded data ends on the baseline, recessive axes, hover tooltips via data-tip.
import { esc } from '../util.js';

const observers = [];
export function resetCharts() { observers.splice(0).forEach(o => o.disconnect()); }
function mount(svg, draw) {
  const ro = new ResizeObserver(() => draw(svg.clientWidth, svg.clientHeight));
  ro.observe(svg); observers.push(ro);
}
const niceMax = v => { if (v <= 0) return 1; const p = 10 ** Math.floor(Math.log10(v)); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; };
const roundTop = (x, y, w, h, r) => { r = Math.min(r, w / 2, h); return h <= 0 ? '' : `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h}Z`; };

/** data: [{label, value, tip, hi}] */
export function barChart(svg, data, { unit = '', color = '#e2b65c', dim = '#6a5a3a', goal = null } = {}) {
  mount(svg, (W, H) => {
    if (!W || !H) return;
    const L = 38, R = 8, T = 14, B = 26;
    const max = niceMax(Math.max(goal || 0, ...data.map(d => d.value), 1));
    const iw = W - L - R, ih = H - T - B, n = data.length, slot = iw / n, bw = Math.max(3, Math.min(34, slot * 0.68));
    const every = W < 520 ? Math.ceil(n / 6) : Math.ceil(n / 14);
    let s = '';
    for (let i = 0; i <= 4; i++) {
      const v = (max / 4) * i, y = T + ih - (v / max) * ih;
      s += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="#2b2740" stroke-width="1"/><text x="${L - 8}" y="${y + 4}" text-anchor="end">${+v.toFixed(1)}</text>`;
    }
    data.forEach((d, i) => {
      const x = L + i * slot + (slot - bw) / 2, h = (d.value / max) * ih, y = T + ih - h;
      s += `<path d="${roundTop(x, y, bw, h, 4)}" fill="${d.hi ? color : dim}"/>`;
      s += `<rect x="${L + i * slot}" y="${T}" width="${slot}" height="${ih}" fill="transparent" data-tip="${esc(d.tip || `${d.label}: ${d.value.toFixed(1)} ${unit}`)}"/>`;
      if (i % every === 0 || i === n - 1) s += `<text x="${L + i * slot + slot / 2}" y="${H - 6}" text-anchor="middle">${esc(d.label)}</text>`;
    });
    if (goal) { const y = T + ih - (goal / max) * ih; s += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="#f6d995" stroke-dasharray="4 4" stroke-width="1.5"/><text x="${W - R}" y="${y - 6}" text-anchor="end" style="fill:#f6d995">Goal ${goal} ${unit}</text>`; }
    s += `<line x1="${L}" x2="${W - R}" y1="${T + ih}" y2="${T + ih}" stroke="#4a4466"/>`;
    svg.innerHTML = s;
  });
}

/** Pace line: lower is better, so the axis is flipped (faster = higher). data: [{label, value(sec/km), tip}] */
export function paceLine(svg, data, { color = '#b57bff', fmt = v => v } = {}) {
  mount(svg, (W, H) => {
    if (!W || !H) return;
    const pts = data.filter(d => d.value > 0);
    if (pts.length < 2) { svg.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle">Not enough runs in this range</text>`; return; }
    const L = 46, R = 14, T = 16, B = 26;
    const lo = Math.floor(Math.min(...pts.map(d => d.value)) / 15) * 15, hi = Math.ceil(Math.max(...pts.map(d => d.value)) / 15) * 15 || lo + 15;
    const iw = W - L - R, ih = H - T - B, n = data.length;
    const X = i => L + (n === 1 ? iw / 2 : (i / (n - 1)) * iw), Y = v => T + ((v - lo) / (hi - lo || 1)) * ih;
    let s = '';
    for (let i = 0; i <= 3; i++) { const v = lo + ((hi - lo) / 3) * i, y = Y(v); s += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="#2b2740"/><text x="${L - 8}" y="${y + 4}" text-anchor="end">${fmt(v)}</text>`; }
    const every = W < 520 ? Math.ceil(n / 5) : Math.ceil(n / 12);
    let d = '', area = '';
    data.forEach((p, i) => { if (!(p.value > 0)) return; d += `${d ? 'L' : 'M'}${X(i)} ${Y(p.value)}`; });
    const first = data.findIndex(p => p.value > 0), last = data.length - 1 - [...data].reverse().findIndex(p => p.value > 0);
    area = `${d}L${X(last)} ${T + ih}L${X(first)} ${T + ih}Z`;
    s += `<defs><linearGradient id="pl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".28"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>`;
    s += `<path d="${area}" fill="url(#pl)"/><path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>`;
    data.forEach((p, i) => {
      if (i % every === 0 || i === n - 1) s += `<text x="${X(i)}" y="${H - 6}" text-anchor="middle">${esc(p.label)}</text>`;
      if (p.value > 0) s += `<circle cx="${X(i)}" cy="${Y(p.value)}" r="${i === last ? 5 : 3}" fill="${i === last ? '#fff' : color}" stroke="#15131f" stroke-width="2"/><rect x="${X(i) - iw / n / 2}" y="${T}" width="${iw / n}" height="${ih}" fill="transparent" data-tip="${esc(p.tip)}"/>`;
    });
    s += `<text x="${L}" y="10" style="fill:#c3bccf">Faster ↑</text>`;
    svg.innerHTML = s;
  });
}

/** Cumulative line (e.g., XP or distance over the year) */
export function areaLine(svg, data, { color = '#e2b65c', unit = '' } = {}) {
  mount(svg, (W, H) => {
    if (!W || !H || data.length < 2) return;
    const L = 46, R = 14, T = 14, B = 26, max = niceMax(Math.max(...data.map(d => d.value), 1));
    const iw = W - L - R, ih = H - T - B, n = data.length;
    const X = i => L + (i / (n - 1)) * iw, Y = v => T + ih - (v / max) * ih;
    let s = '', d = '';
    for (let i = 0; i <= 4; i++) { const v = (max / 4) * i; s += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#2b2740"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${Math.round(v).toLocaleString('en-GB')}</text>`; }
    data.forEach((p, i) => { d += `${i ? 'L' : 'M'}${X(i)} ${Y(p.value)}`; });
    s += `<defs><linearGradient id="al" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".35"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>`;
    s += `<path d="${d}L${X(n - 1)} ${T + ih}L${L} ${T + ih}Z" fill="url(#al)"/><path d="${d}" fill="none" stroke="${color}" stroke-width="2"/>`;
    const every = W < 520 ? Math.ceil(n / 5) : Math.ceil(n / 10);
    data.forEach((p, i) => { if (p.label && (i % every === 0)) s += `<text x="${X(i)}" y="${H - 6}" text-anchor="middle">${esc(p.label)}</text>`; s += `<rect x="${X(i) - iw / n / 2}" y="${T}" width="${iw / n}" height="${ih}" fill="transparent" data-tip="${esc(p.tip || '')}"/>`; });
    const lp = data[n - 1]; s += `<circle cx="${X(n - 1)}" cy="${Y(lp.value)}" r="5" fill="#fff" stroke="${color}" stroke-width="2"/>`;
    svg.innerHTML = s;
  });
}
