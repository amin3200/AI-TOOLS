import { fa } from '../core/dom.js';
import { hav } from '../marine/route.js';

/* ---------- AAI Breadcrumbs (ردپا) ---------- */
export const KINDS = {
  walk: { n: 'پیاده / جنگل', minD: 5, minS: 3, maxAcc: 40, alarm: 25, u: 'm', sp: 'kmh', maxV: 9 },
  boat: { n: 'شناور', minD: 20, minS: 10, maxAcc: 30, alarm: 185, u: 'nm', sp: 'kn', maxV: 35 },
  car: { n: 'خودرو', minD: 15, minS: 5, maxAcc: 40, alarm: 50, u: 'm', sp: 'kmh', maxV: 70 },
};
export const MARKS = [
  ['hazard', '⚠ خطر'],
  ['anchor', '⚓ لنگرگاه'],
  ['buoy', '🔴 شناور راهنما'],
  ['fork', '⑂ دوراهی'],
  ['water', '💧 آب'],
  ['other', '📍 نقطه'],
  ['mob', '🛟 نفر در آب'],
];
export const TR = {
  rec: null,
  mob: null,
  watch: null,
  lock: null,
  fol: null,
  ui: null,
  actx: null,
  fix: null,
  hdg: null,
  orient: false,
};
export const hmm = (p, q) => hav({ lat: p[0], lon: p[1] }, { lat: q[0], lon: q[1] }) * 1852;
/* ذخیره‌سازی: IndexedDB با حافظه‌ی موقت به‌عنوان پشتیبان */
let _db = null;
const MEM = new Map();
export let memOnly = false;
function idb() {
  return (
    _db ||
    (_db = new Promise((res, rej) => {
      try {
        const r = indexedDB.open('aai-trail', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('tracks', { keyPath: 'id' });
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      } catch (e) {
        rej(e);
      }
    }))
  );
}
async function dbx(mode, fn) {
  if (memOnly) return null;
  try {
    const db = await idb();
    return await new Promise((res, rej) => {
      const t = db.transaction('tracks', mode),
        r = fn(t.objectStore('tracks'));
      t.oncomplete = () => res(r && r.result);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error);
    });
  } catch (e) {
    memOnly = true;
    return null;
  }
}
export const dbAll = async () => {
  const r = await dbx('readonly', (s) => s.getAll());
  return memOnly ? [...MEM.values()] : r || [];
};
export const dbPut = async (o) => {
  MEM.set(o.id, o);
  await dbx('readwrite', (s) => s.put(o));
};
export const dbDel = async (id) => {
  MEM.delete(id);
  await dbx('readwrite', (s) => s.delete(id));
};
/* قالب‌بندی */
export const fdist = (m, u) =>
  u === 'nm'
    ? m < 185
      ? fa(Math.round(m)) + ' m'
      : fa((m / 1852).toFixed(2)) + ' nm'
    : m < 1000
      ? fa(Math.round(m)) + ' m'
      : fa((m / 1000).toFixed(m < 10000 ? 2 : 1)) + ' km';
export const fspd = (v, sp) =>
  v == null
    ? '—'
    : fa((v * (sp === 'kn' ? 1.94384 : 3.6)).toFixed(1)) + (sp === 'kn' ? ' kn' : ' km/h');
export const fdur = (s) => {
  s = Math.max(0, Math.round(s));
  return (
    fa(Math.floor(s / 3600)) +
    ':' +
    fa(String(Math.floor(s / 60) % 60).padStart(2, '0')) +
    ':' +
    fa(String(s % 60).padStart(2, '0'))
  );
};
export const fDT = new Intl.DateTimeFormat('fa-IR', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});
