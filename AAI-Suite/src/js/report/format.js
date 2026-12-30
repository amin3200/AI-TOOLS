import { esc, fa } from '../core/dom.js';

/* ======================= موتور گزارش AAI =======================
   اصل کار: گزارش از روی «داده» ساخته می‌شود، نه از روی عکس یا چاپ صفحه.
   هر کیت یک REPORTER ثبت می‌کند که مدل گزارش (عنوان، مشخصات، بلوک‌ها) را برمی‌گرداند.
   مدل در یک سند HTML مستقل و ایزوله (iframe) نمایش داده می‌شود و همان سند برای PDF، HTML و PNG به کار می‌رود. */
export let REPORTER = null;
export const setReporter = (fn) => {
  REPORTER = fn;
};
export const p2 = (n) => String(n).padStart(2, '0');
export const ltr = (s) => `<bdi dir="ltr">${s}</bdi>`;
export const nz = (v) => v != null && isFinite(v);
export const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
export const KIT_COL = {
  weather: '#1a73e8',
  marine: '#0b6e99',
  window: '#188038',
  trail: '#d9730d',
  compare: '#8e4ec6',
  backtest: '#8e4ec6',
  ocr: '#1967d2',
};
function dms(v, isLat) {
  const a = Math.abs(v),
    t = Math.round(a * 36000),
    d = Math.floor(t / 36000),
    m = Math.floor((t % 36000) / 600),
    s = (t % 600) / 10;
  return (
    d +
    '°' +
    p2(m) +
    '′' +
    (s < 10 ? '0' : '') +
    s.toFixed(1) +
    '″' +
    (isLat ? (v < 0 ? 'S' : 'N') : v < 0 ? 'W' : 'E')
  );
}
export const coordTxt = (la, lo) => ltr(la.toFixed(5) + ', ' + lo.toFixed(5));
export const coordDms = (la, lo) => ltr(dms(la, 1) + ' ' + dms(lo, 0));
const gYMD = (ms) => {
  const d = new Date(ms);
  return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
};
const fFull = new Intl.DateTimeFormat('fa-IR', {
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
});
export const fHM = new Intl.DateTimeFormat('fa-IR', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});
export const whenTxt = (ms) => fFull.format(ms) + ' ساعت ' + fHM.format(ms);
export const whenG = (ms) => whenTxt(ms) + ' ' + ltr('(' + gYMD(ms) + ')');
const fDN = new Intl.DateTimeFormat('fa-IR', { weekday: 'long', month: 'long', day: 'numeric' });
const fDS = new Intl.DateTimeFormat('fa-IR', {
  weekday: 'short',
  month: 'numeric',
  day: 'numeric',
});
export const dayName = (d) => fDN.format(d);
export const dayShort = (d) => fDS.format(d);
export const shortWhen = (ms) => dayName(new Date(ms)) + '، ' + fHM.format(ms);
const WD_AB = ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'];
/* یکشنبه..شنبه */
export const dayAb = (d) => WD_AB[d.getDay()];
export const fDayNum = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { day: 'numeric' });
export const tcol = (t) => {
  if (t == null) return '#f0f2f4';
  const h = Math.max(0, Math.min(230, 230 - ((t + 15) / 60) * 230));
  return `hsl(${h.toFixed(0)} 78% 80%)`;
};
export const pct1 = (v) => (v == null ? '—' : fa(Math.round(v * 100)) + '٪');
/* ---------- محاسبه‌ی محور ---------- */
export function nice(lo, hi, n) {
  if (!(hi > lo)) hi = lo + 1;
  const raw = (hi - lo) / (n || 5),
    mag = Math.pow(10, Math.floor(Math.log10(raw))),
    f = raw / mag,
    step = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * mag;
  const a = Math.floor(lo / step + 1e-9) * step,
    b = Math.ceil(hi / step - 1e-9) * step,
    t = [];
  for (let v = a; v <= b + step * 1e-6; v += step) t.push(+v.toFixed(10));
  return { a, b, step, t };
}
export const lines2 = (x, y, s, ex) =>
  String(s)
    .split('|')
    .map((l, i) => `<text x="${x}" y="${y + i * 12}" text-anchor="middle"${ex || ''}>${l}</text>`)
    .join('');
/* پرچم کوچک برای نمودار و نقشه */
function flagPath(h, d, w) {
  w = w || 28;
  const q = w / 4;
  return `M0 ${-h} Q${d * q} ${-h - 4} ${d * 2 * q} ${-h} T${d * w} ${-h} L${d * w} ${-h + 14} Q${d * 3 * q} ${-h + 18} ${d * 2 * q} ${-h + 14} T0 ${-h + 14} Z`;
}
export function flagG(x, y, label, color, o) {
  o = o || {};
  const h = o.h || 30,
    d = o.dir || 1,
    w = o.w || 28,
    k =
      o.k != null
        ? ` data-k="${o.k}" tabindex="0" role="button" aria-label="${esc(o.aria || 'پرچم')}"`
        : '';
  return `<g class="fl${o.cls ? ' ' + o.cls : ''}"${k} transform="translate(${(+x).toFixed(1)} ${(+y).toFixed(1)})">${k ? `<rect x="${d > 0 ? -6 : -w - 2}" y="${-h - 4}" width="${w + 8}" height="${h + 10}" fill="#000" fill-opacity="0" stroke="none"/>` : ''}<line x1="0" y1="-1" x2="0" y2="${-h}" stroke="#37474f" stroke-width="1.7" stroke-linecap="round"/><path class="flp" d="${flagPath(h, d, w)}" fill="${color}" stroke="#fff" stroke-width="1.1" stroke-linejoin="round"/>${label == null ? '' : `<text x="${(d * w) / 2}" y="${-h + 10.5}" text-anchor="middle" font-size="${o.fs || 9.5}" font-weight="700" fill="#fff" stroke="none">${label}</text>`}<circle r="4.2" fill="${color}" stroke="#fff" stroke-width="1.6"/></g>`;
}
export function flagIcon(label, color, px) {
  px = px || 24;
  return `<svg viewBox="-4 -34 36 40" width="${px}" height="${Math.round((px * 40) / 36)}" aria-hidden="true">${flagG(0, 0, label, color, { h: 28, w: 26, fs: 9 })}</svg>`;
}
