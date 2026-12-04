// Proof-of-completion images. Evidence is private: it is stored only in this browser
// (IndexedDB, falling back to memory) and is never rendered in feeds or on public profiles.
import { hash } from './util.js';

const DB = 'stridelore-evidence', STORE = 'proofs';
const mem = new Map();
let dbp = null;

function db() {
  if (dbp) return dbp;
  dbp = new Promise(res => {
    try {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => res(req.result);
      req.onerror = () => res(null);
      req.onblocked = () => res(null);
    } catch { res(null); }
  });
  return dbp;
}
async function tx(modeRW, fn) {
  const d = await db();
  if (!d) return null;
  return new Promise(res => {
    try {
      const t = d.transaction(STORE, modeRW), st = t.objectStore(STORE), r = fn(st);
      t.oncomplete = () => res(r?.result ?? true);
      t.onerror = () => res(null);
    } catch { res(null); }
  });
}

/** Returns true when stored durably, false when only kept in memory for this session. */
export async function saveProof(id, dataURL) {
  mem.set(id, dataURL);
  return !!(await tx('readwrite', st => st.put(dataURL, id)));
}
export async function loadProof(id) {
  if (mem.has(id)) return mem.get(id);
  if (id?.startsWith('demo-proof')) return demoEvidence(id);
  const v = await tx('readonly', st => st.get(id));
  if (typeof v === 'string') mem.set(id, v);
  return typeof v === 'string' ? v : null;
}
export function deleteProof(id) { mem.delete(id); tx('readwrite', st => st.delete(id)); }
export const storageAvailable = async () => !!(await db());

export const ACCEPT = 'image/png,image/jpeg,image/webp,image/gif,image/heic,image/heif,.png,.jpg,.jpeg,.webp,.gif,.heic,.heif';
export const MAX_BYTES = 20 * 1024 * 1024;

function decode(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); res(img); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('decode')); };
    img.src = url;
  });
}
function draw(img, max, q) {
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', q);
}
async function digest(file) {
  try {
    const buf = await file.arrayBuffer();
    const h = await crypto.subtle.digest('SHA-256', buf);
    return [...new Uint8Array(h)].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
  } catch { return 'h' + hash(file.name + file.size + file.lastModified).toString(16); }
}

/** Validates and prepares an uploaded image. Throws an Error with a user-facing message. */
export async function processEvidence(file) {
  if (!file) throw new Error('Choose an image to upload.');
  const okType = /^image\/(png|jpe?g|webp|gif|heic|heif)$/i.test(file.type) || /\.(png|jpe?g|webp|gif|heic|heif)$/i.test(file.name);
  if (!okType) throw new Error('Use a PNG, JPG, WebP, GIF or HEIC image.');
  if (file.size > MAX_BYTES) throw new Error(`That file is ${(file.size / 1048576).toFixed(1)} MB. The limit is 20 MB.`);
  let img;
  try { img = await decode(file); } catch {
    throw new Error(/heic|heif/i.test(file.type + file.name) ? 'This browser cannot open HEIC images. Export the screenshot as JPG or PNG and try again.' : 'That image could not be opened. Try another file.');
  }
  if (img.naturalWidth < 120 || img.naturalHeight < 120) throw new Error('That image is too small to read. Upload the full screenshot.');
  const [full, thumb, h] = [draw(img, 1600, 0.86), draw(img, 180, 0.66), await digest(file)];
  return { dataURL: full, meta: { name: file.name.slice(0, 80), type: file.type || 'image', size: file.size, w: img.naturalWidth, h: img.naturalHeight, hash: h, uploadedAt: Date.now() }, thumb };
}

// Neutral placeholder evidence for demo-mode submissions (clearly labelled as a sample, no app branding).
function demoEvidence(id) {
  const km = id.endsWith('2') ? '6.00' : '6.20', t = id.endsWith('2') ? '28:11' : '34:56';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="1000" viewBox="0 0 600 1000"><rect width="600" height="1000" fill="#f4f5f7"/><rect width="600" height="120" fill="#2b2f3a"/>
<text x="40" y="75" font-family="Arial" font-size="34" fill="#fff">Workout summary</text><text x="40" y="200" font-family="Arial" font-size="26" fill="#666">Outdoor run · sample image</text>
<rect x="40" y="250" width="520" height="300" rx="20" fill="#fff" stroke="#dde"/><text x="70" y="320" font-family="Arial" font-size="24" fill="#888">Distance</text><text x="70" y="380" font-family="Arial" font-size="60" font-weight="bold" fill="#222">${km} km</text>
<text x="70" y="450" font-family="Arial" font-size="24" fill="#888">Time</text><text x="70" y="510" font-family="Arial" font-size="52" font-weight="bold" fill="#222">${t}</text>
<path d="M60 760 C140 640 220 820 300 700 S460 640 540 720" stroke="#e5533f" stroke-width="8" fill="none"/><text x="40" y="940" font-family="Arial" font-size="22" fill="#999">DEMO EVIDENCE · NOT A REAL ACTIVITY</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
export const demoThumb = id => demoEvidence(id);
