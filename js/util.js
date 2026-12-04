// Shared helpers: dates (local YYYY-MM-DD strings), formatting, seeded RNG, escaping.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESC[c]);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const sum = (arr, f = x => x) => arr.reduce((a, x) => a + f(x), 0);
export const uid = (p = 'id') => p + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

export function rng(seed) {
  let s = (seed >>> 0) % 2147483647 || 7;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
export function hash(str) {
  let h = 2166136261;
  for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// ---- dates ----
export const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const today = () => ymd(new Date());
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
export const addMonths = (s, n) => { const d = parse(s); d.setDate(1); d.setMonth(d.getMonth() + n); return ymd(d); };
export const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
export const weekStart = s => { const d = parse(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return ymd(d); };
export const monthStart = s => s.slice(0, 8) + '01';
export const monthEnd = s => addDays(addMonths(monthStart(s), 1), -1);
export const dow = s => (parse(s).getDay() + 6) % 7; // 0 = Monday
export const isValidDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && ymd(parse(s)) === s;
export const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function fmtDate(s, style = 'short') {
  if (!s) return '';
  const d = parse(s);
  if (style === 'long') return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  if (style === 'day') return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  if (style === 'month') return d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  if (style === 'mshort') return d.toLocaleDateString('en-GB', { month: 'short' });
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
export function relDate(s) {
  const n = diffDays(s, today());
  if (n === 0) return 'Today';
  if (n === 1) return 'Yesterday';
  if (n === -1) return 'Tomorrow';
  if (n > 1 && n < 7) return `${n} days ago`;
  if (n < -1 && n > -7) return `In ${-n} days`;
  return fmtDate(s);
}

// ---- running maths ----
export const paceOf = (km, sec) => (km > 0 && sec > 0 ? sec / km : 0);
export function fmtPace(sec) {
  if (!sec || !isFinite(sec)) return '–';
  const r = Math.round(sec);
  return `${Math.floor(r / 60)}:${pad(r % 60)}`;
}
export function fmtDur(sec, long = false) {
  sec = Math.round(sec || 0);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  if (long) return h ? `${h}h ${pad(m)}m` : `${m}m ${pad(s)}s`;
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}
export function fmtHours(sec) {
  const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
  return `${h.toLocaleString('en-GB')}h ${pad(m)}m`;
}
export const fmtKm = (km, dp = 1) => (Math.round(km * 10 ** dp) / 10 ** dp).toLocaleString('en-GB', { minimumFractionDigits: dp, maximumFractionDigits: dp });
export const fmtInt = n => Math.round(n).toLocaleString('en-GB');
// "31:30", "1:02:03", "45" (minutes) → seconds; null if invalid
export function parseDuration(str) {
  const t = String(str || '').trim();
  if (!t) return null;
  if (!/^\d+(:\d{1,2}){0,2}$/.test(t)) return null;
  const p = t.split(':').map(Number);
  if (p.slice(1).some(x => x > 59)) return null;
  if (p.length === 1) return p[0] * 60;
  if (p.length === 2) return p[0] * 60 + p[1];
  return p[0] * 3600 + p[1] * 60 + p[2];
}
export const parsePace = str => parseDuration(str); // "4:30" → 270 sec/km
export const plural = (n, w, pl = w + 's') => `${fmtInt(n)} ${n === 1 ? w : pl}`;
