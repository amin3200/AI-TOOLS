import { FPSO } from '../core/places.js';
import { esc, fa } from '../core/dom.js';

/* ---------- مسیریاب ---------- */
/* ---------- AAI Marine ---------- */
export const RNM = 3440.065,
  KT = 1.852;
export const MPORTS = [
  ['کیش', 26.56, 54.02],
  ['لاوان', 26.8, 53.36],
  ['هندورابی', 26.66, 53.62],
  ['پارس جنوبی (عسلویه)', 27.47, 52.6],
  ['بندر عباس', 27.14, 56.2],
  ['قشم', 26.95, 56.27],
  ['هرمز', 27.06, 56.46],
  ['بندر لنگه', 26.55, 54.88],
  ['تنب بزرگ', 26.26, 55.3],
  ['ابوموسی', 25.87, 55.03],
  ['سیری', 25.91, 54.54],
  ['بوشهر', 28.95, 50.84],
  ['خارک', 29.24, 50.31],
  ['بندر آفتاب', 26.71754, 53.92737],
  ['بندر چارک', 26.73389, 54.27444],
  ['بندر نخیلو', 26.89111, 53.4875],
  ['بهرگان', 29.82843, 50.27006],
  ['چابهار', 25.3, 60.62],
];
/* مسیر پیش‌فرض: کیش تا FPSO. «جنوب کیش» و «شمال‌شرقی Cable Bank» از NP 63 (Route 2.23 و 7.457) هستند؛
   «شرق کیش» و قطعه‌ی آخر تا FPSO از کتاب نیستند. */
export const DEF_ROUTE = 'کیش ← FPSO Cyrus';
export const MDEF = () => ({
  pts: [
    { n: 'کیش', lat: 26.56, lon: 54.02 },
    { n: 'شرق کیش', lat: 26.53, lon: 54.09 },
    { n: 'جنوب کیش', lat: 26.367667, lon: 53.978667 },
    { n: 'NE Cable Bank', lat: 26.931167, lon: 52.621167 },
    { ...FPSO },
  ],
  speed: 10,
  start: 0,
  lim: { hs: [1.5, 2.5], ws: [22, 30], gu: [30, 40] },
});
export const rad = (d) => (d * Math.PI) / 180;
export const hav = (a, b) => {
  const dl = rad(b.lat - a.lat),
    dn = rad(b.lon - a.lon);
  const x =
    Math.sin(dl / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dn / 2) ** 2;
  return 2 * RNM * Math.asin(Math.sqrt(Math.min(1, x)));
};
const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export const dir8 = (d) => (d == null ? '' : DIRS[Math.round(d / 45) % 8]);
export const m1 = (v) => (v == null ? '—' : fa(v.toFixed(1)));
export const m0 = (v) => (v == null ? '—' : fa(Math.round(v)));
export const fT = new Intl.DateTimeFormat('fa-IR', {
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});
export const hm = (h) => {
  const t = Math.round(h * 60);
  return fa(Math.floor(t / 60)) + ':' + fa(String(t % 60).padStart(2, '0'));
};
export const durTxt = (h) => {
  const t = Math.round(h * 60),
    hh = Math.floor(t / 60),
    mi = t % 60;
  return fa(hh) + ' ساعت' + (mi ? ' و ' + fa(mi) + ' دقیقه' : '');
};
export const LVN = ['مناسب', 'احتیاط', 'نامناسب'],
  LVC = ['#188038', '#e37400', '#d93025'];
export const LATIN = (s) =>
  String(s)
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[٫]/g, '.');
export const MON = {
  persian: [
    'فروردین',
    'اردیبهشت',
    'خرداد',
    'تیر',
    'مرداد',
    'شهریور',
    'مهر',
    'آبان',
    'آذر',
    'دی',
    'بهمن',
    'اسفند',
  ],
  gregory: [
    'ژانویه',
    'فوریه',
    'مارس',
    'آوریل',
    'مه',
    'ژوئن',
    'ژوئیه',
    'اوت',
    'سپتامبر',
    'اکتبر',
    'نوامبر',
    'دسامبر',
  ],
};
export function P(ms, cal) {
  const f = new Intl.DateTimeFormat('en-US-u-ca-' + cal + '-nu-latn', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  });
  const o = {};
  f.formatToParts(new Date(ms)).forEach((x) => {
    if (x.type !== 'literal') o[x.type] = +x.value;
  });
  return { y: o.year, m: o.month, d: o.day, h: o.hour, n: o.minute };
}
export function toMs(y, m, d, h, n, cal) {
  if (cal === 'gregory') {
    const dim = new Date(y, m, 0).getDate();
    return new Date(y, m - 1, Math.min(d, dim), h, n).getTime();
  }
  const off =
    m <= 6 ? (m - 1) * 31 + (d - 1) : m <= 11 ? 186 + (m - 7) * 30 + (d - 1) : 336 + (d - 1);
  let t = new Date(y + 621, 2, 21 + off, 12, 0).getTime();
  const key = (p) => p.y * 10000 + p.m * 100 + p.d,
    want = y * 10000 + m * 100 + d;
  for (let k = 0; k < 6; k++) {
    const p = P(t, 'persian');
    if (key(p) === want) break;
    t += (key(p) < want ? 1 : -1) * 864e5;
  }
  const g = new Date(t);
  return new Date(g.getFullYear(), g.getMonth(), g.getDate(), h, n).getTime();
}
export function dim(y, m, cal) {
  if (cal === 'gregory') return new Date(y, m, 0).getDate();
  if (m <= 6) return 31;
  if (m <= 11) return 30;
  return P(toMs(y, 12, 30, 12, 0, 'persian'), 'persian').m === 12 ? 30 : 29;
}
export function parseLL(s) {
  s = LATIN(s).trim();
  let m = s.match(/^(-?\d+(?:\.\d+)?)\s*[,،;\s]\s*(-?\d+(?:\.\d+)?)$/);
  if (m) {
    const a = +m[1],
      b = +m[2];
    if (Math.abs(a) <= 90 && Math.abs(b) <= 180) return { lat: a, lon: b };
    return null;
  }
  const re =
    /(\d+(?:\.\d+)?)\s*[°º\s]\s*(?:(\d+(?:\.\d+)?)\s*['′’\s]\s*)?(?:(\d+(?:\.\d+)?)\s*(?:["″”]|'')?\s*)?([NSEW])/gi;
  const v = [];
  let t;
  while ((t = re.exec(s))) {
    let x = +t[1] + (t[2] ? +t[2] / 60 : 0) + (t[3] ? +t[3] / 3600 : 0);
    if (/[SW]/i.test(t[4])) x = -x;
    v.push([t[4].toUpperCase(), x]);
  }
  if (v.length === 2) {
    const la = v.find((a) => a[0] === 'N' || a[0] === 'S'),
      lo = v.find((a) => a[0] === 'E' || a[0] === 'W');
    if (la && lo && Math.abs(la[1]) <= 90 && Math.abs(lo[1]) <= 180)
      return { lat: la[1], lon: lo[1] };
  }
  return null;
}
export function buildSamples(pts) {
  const legs = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = hav(pts[i], pts[i + 1]);
    legs.push(d);
    total += d;
  }
  const step = Math.max(5, Math.ceil(total / 30 / 5) * 5);
  const out = [];
  let cum = 0;
  pts.forEach((p, i) => {
    out.push({ lat: p.lat, lon: p.lon, nm: cum, wp: i });
    if (i < pts.length - 1) {
      const d = legs[i],
        n = Math.max(1, Math.round(d / step));
      for (let k = 1; k < n; k++) {
        const f = k / n;
        out.push({
          lat: p.lat + (pts[i + 1].lat - p.lat) * f,
          lon: p.lon + (pts[i + 1].lon - p.lon) * f,
          nm: cum + d * f,
          wp: -1,
        });
      }
      cum += d;
    }
  });
  return { samples: out, total, step };
}
const mcache = {};
export async function mOk(r) {
  if (r.ok) return r.json();
  let why = 'HTTP ' + r.status;
  try {
    const j = await r.json();
    if (j && j.reason) why = j.reason;
  } catch (e) {}
  throw new Error(why);
}
export const MURL = 'https://marine-api.open-meteo.com/v1/marine?',
  FURL = 'https://api.open-meteo.com/v1/forecast?';
export const WAVEM = [
  ['best_match', 'خودکار (Open-Meteo)'],
  ['ecmwf_wam025', 'ECMWF WAM'],
  ['ncep_gfswave025', 'GFS Wave (آمریکا)'],
  ['meteofrance_wave', 'Météo-France Wave'],
  ['gwam', 'DWD GWAM'],
];
export const nrm = (a, mod) => {
  if (mod && mod !== 'best_match')
    a.forEach((o) => {
      const h = o.hourly;
      Object.keys(h).forEach((k) => {
        if (k.endsWith('_' + mod)) h[k.slice(0, -mod.length - 1)] = h[k];
      });
    });
  return a;
};
export async function mFetch(B, wm, wd) {
  const S = B.samples;
  const key =
    S.map((s) => s.lat.toFixed(3) + ',' + s.lon.toFixed(3)).join(';') + '|' + wm + '|' + wd;
  if (mcache[key] && Date.now() - mcache[key].at < 36e5) return mcache[key];
  const lat = S.map((s) => s.lat.toFixed(3)).join(','),
    lon = S.map((s) => s.lon.toFixed(3)).join(',');
  const q = (o, mod) =>
    new URLSearchParams({
      latitude: lat,
      longitude: lon,
      timezone: 'GMT',
      past_days: 1,
      forecast_days: 8,
      ...o,
      ...(mod && mod !== 'best_match' ? { models: mod } : {}),
    });
  const get = async (url, mod, o) => {
    try {
      return { j: await fetch(url + q(o, mod)).then(mOk), mod };
    } catch (e) {
      if (mod && mod !== 'best_match')
        return { j: await fetch(url + q(o, 'best_match')).then(mOk), mod: 'best_match', fb: mod };
      throw e;
    }
  };
  const [m, w] = await Promise.all([
    get(MURL, wm, {
      hourly:
        'wave_height,wave_direction,wave_period,wind_wave_height,swell_wave_height,swell_wave_period',
    }),
    get(FURL, wd, {
      hourly: 'wind_speed_10m,wind_gusts_10m,wind_direction_10m',
      wind_speed_unit: 'kn',
    }),
  ]);
  let c;
  try {
    c = await fetch(MURL + q({ hourly: 'ocean_current_velocity,ocean_current_direction' })).then(
      mOk,
    );
  } catch (e) {
    c = null;
  }
  const arr = (j) => (Array.isArray(j) ? j : [j]);
  const M = nrm(arr(m.j), m.mod),
    W = nrm(arr(w.j), w.mod),
    C = c ? arr(c) : null;
  if (M.length !== S.length || W.length !== S.length) throw new Error('پاسخ ناقص از سرور');
  const tz = (a) => Date.parse(a[0].hourly.time[0] + ':00Z');
  const snap = S.map((s, k) =>
    M[k].latitude == null ? null : hav(s, { lat: M[k].latitude, lon: M[k].longitude }) * KT,
  );
  return (mcache[key] = {
    ...B,
    at: Date.now(),
    m: M,
    w: W,
    c: C,
    tm0: tz(M),
    tw0: tz(W),
    tc0: C ? tz(C) : 0,
    snap,
    fbm: m.fb,
    fbw: w.fb,
  });
}
function lerp(a, i) {
  if (!a || !(i >= 0) || i > a.length - 1) return null;
  const f = Math.floor(i),
    c = Math.ceil(i),
    x = a[f],
    y = a[c];
  if (x == null && y == null) return null;
  if (x == null) return y;
  if (y == null || f === c) return x;
  return x + (y - x) * (i - f);
}
const near = (a, i) => (a && i >= 0 && i <= a.length - 1 ? a[Math.round(i)] : null);
function lvOf(v, l) {
  return v == null ? -1 : v >= l[1] ? 2 : v >= l[0] ? 1 : 0;
}
export function evalRoute(G, speed, S0, lim) {
  const rows = G.samples.map((s, k) => {
    const t = S0 + (s.nm / speed) * 36e5,
      im = (t - G.tm0) / 36e5,
      iw = (t - G.tw0) / 36e5,
      ic = (t - G.tc0) / 36e5;
    const mh = G.m[k].hourly,
      wh = G.w[k].hourly,
      ch = G.c && G.c[k].hourly;
    const cu = ch ? lerp(ch.ocean_current_velocity, ic) : null;
    const r = {
      ...s,
      t,
      hs: lerp(mh.wave_height, im),
      tp: lerp(mh.wave_period, im),
      wdir: near(mh.wave_direction, im),
      sw: lerp(mh.swell_wave_height, im),
      ws: lerp(wh.wind_speed_10m, iw),
      gu: lerp(wh.wind_gusts_10m, iw),
      ad: near(wh.wind_direction_10m, iw),
      cu: cu == null ? null : cu / KT,
      cd: ch ? near(ch.ocean_current_direction, ic) : null,
    };
    r.lv = Math.max(lvOf(r.hs, lim.hs), lvOf(r.ws, lim.ws), lvOf(r.gu, lim.gu));
    r.miss = r.hs == null || r.gu == null;
    return r;
  });
  const lv = Math.max(-1, ...rows.map((r) => r.lv)),
    miss = rows.some((r) => r.miss);
  const top = (k) =>
    rows.reduce((a, r) => (r[k] != null && (a == null || r[k] > a[k]) ? r : a), null);
  return { rows, lv, miss, maxHs: top('hs'), maxGu: top('gu'), maxWs: top('ws') };
}
function niceStep(mx) {
  return mx <= 3 ? 0.5 : mx <= 6 ? 1 : mx <= 15 ? 2 : mx <= 40 ? 10 : mx <= 100 ? 20 : 50;
}
export function chartSvg(rows, total, series, lim, label, wps) {
  const W = 340,
    H = 140,
    L = 30,
    R = 8,
    T = 10,
    B = 24,
    x = (n) => L + (W - L - R) * (total ? n / total : 0);
  let mx = lim[1] * 1.2;
  series.forEach((s) =>
    rows.forEach((r) => {
      if (r[s.k] != null && r[s.k] * 1.1 > mx) mx = r[s.k] * 1.1;
    }),
  );
  const y = (v) => T + (H - T - B) * (1 - v / mx);
  let g = `<rect x="${L}" y="${y(mx)}" width="${W - L - R}" height="${y(lim[1]) - y(mx)}" fill="#d93025" opacity=".1"/><rect x="${L}" y="${y(lim[1])}" width="${W - L - R}" height="${y(lim[0]) - y(lim[1])}" fill="#e37400" opacity=".12"/>`;
  const st = niceStep(mx);
  for (let v = 0; v <= mx; v += st)
    g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width=".6"/><text x="${L - 4}" y="${y(v) + 3}" text-anchor="end" font-size="9" fill="var(--muted)">${fa(+v.toFixed(1))}</text>`;
  const xs = [5, 10, 20, 25, 50, 100, 200].find((s) => total / s <= 6) || 200;
  for (let n = 0; n <= total + 0.01; n += xs)
    g += `<text x="${x(n)}" y="${H - 8}" text-anchor="middle" font-size="9" fill="var(--muted)">${fa(Math.round(n))}</text>`;
  g += `<text x="${W - R}" y="${H - 0}" text-anchor="end" font-size="8" fill="var(--faint)">nm</text>`;
  wps.forEach((w) => {
    g += `<line x1="${x(w.nm)}" x2="${x(w.nm)}" y1="${T}" y2="${H - B}" stroke="var(--faint)" stroke-width=".7" stroke-dasharray="2 3"/><text x="${x(w.nm)}" y="${T - 2}" text-anchor="middle" font-size="8" fill="var(--muted)">${esc(w.l)}</text>`;
  });
  g += `<line x1="${L}" x2="${W - R}" y1="${y(lim[1])}" y2="${y(lim[1])}" stroke="#d93025" stroke-width="1" stroke-dasharray="4 3"/><line x1="${L}" x2="${W - R}" y1="${y(lim[0])}" y2="${y(lim[0])}" stroke="#e37400" stroke-width="1" stroke-dasharray="4 3"/>`;
  series.forEach((s) => {
    let d = '',
      pen = false;
    rows.forEach((r) => {
      if (r[s.k] == null) {
        pen = false;
        return;
      }
      d += (pen ? 'L' : 'M') + x(r.nm).toFixed(1) + ' ' + y(r[s.k]).toFixed(1) + ' ';
      pen = true;
    });
    g += `<path d="${d}" fill="none" stroke="${s.c}" stroke-width="2" ${s.dash ? 'stroke-dasharray="5 3"' : ''} stroke-linejoin="round"/>`;
  });
  return `<svg class="mchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}" direction="ltr">${g}</svg>`;
}
