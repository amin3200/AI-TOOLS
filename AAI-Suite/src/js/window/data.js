import { FPSO } from '../core/places.js';
import { store } from '../core/dom.js';
import { FURL, KT, MURL, mOk, nrm } from '../marine/route.js';

/* ---------- AAI Window (پنجره‌ی عملیات) ---------- */
export const CRIT = {
  hs: { n: 'ارتفاع موج', u: 'm', d: 'max', dec: 1, def: [1, 1.5] },
  sw: { n: 'swell (موج بلند)', u: 'm', d: 'max', dec: 1, def: [0.8, 1.2] },
  ws: { n: 'باد پایدار', u: 'kn', d: 'max', dec: 0, def: [18, 25] },
  gu: { n: 'تندباد', u: 'kn', d: 'max', dec: 0, def: [25, 32] },
  cu: { n: 'جریان آب', u: 'kn', d: 'max', dec: 1, def: [1, 2] },
  vis: { n: 'دید', u: 'km', d: 'min', dec: 1, def: [3, 1] },
  rain: { n: 'شدت باران', u: 'mm/h', d: 'max', dec: 1, def: [2, 7] },
  ts: { n: 'رعد و برق', u: '', d: 'flag', dec: 0, def: [1, 1] },
};
export const OPS = {
  crane: {
    n: 'جرثقیل و بارگیری',
    c: { hs: [1, 1.5], sw: [0.8, 1.2], ws: [20, 25], gu: [25, 32], rain: [2, 7], ts: 1 },
  },
  transfer: {
    n: 'انتقال خدمه',
    c: { hs: [1, 1.5], ws: [18, 25], gu: [25, 30], vis: [3, 1], rain: [2, 7], ts: 1 },
  },
  anchor: {
    n: 'لنگر‌انداختن / لنگربرداری',
    c: { hs: [1.5, 2.5], ws: [22, 30], gu: [30, 38], cu: [1.5, 2.5], vis: [2, 0.5] },
  },
  dive: {
    n: 'غواصی / ROV',
    c: { hs: [0.8, 1.2], ws: [15, 20], gu: [22, 28], cu: [0.8, 1.5], ts: 1 },
  },
  custom: { n: 'دلخواه', c: { hs: [1.5, 2.5], ws: [22, 30], gu: [30, 40] } },
};
const wcache = {};
export function getFavs() {
  let f = store.get('mfav', null);
  if (!f) {
    f = [{ ...FPSO }];
    store.set('mfav', f);
  }
  return f;
}
export async function winFetch(p, wm, wd, needCu) {
  const key = p.lat.toFixed(3) + ',' + p.lon.toFixed(3) + '|' + wm + '|' + wd;
  let D = wcache[key];
  const q = (o, mod) =>
    new URLSearchParams({
      latitude: p.lat.toFixed(4),
      longitude: p.lon.toFixed(4),
      timezone: 'GMT',
      forecast_days: 8,
      ...o,
      ...(mod && mod !== 'best_match' ? { models: mod } : {}),
    });
  if (!D || Date.now() - D.at > 20 * 60000) {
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
      get(MURL, wm, { hourly: 'wave_height,swell_wave_height' }),
      get(FURL, wd, {
        hourly: 'wind_speed_10m,wind_gusts_10m,visibility,precipitation,weather_code',
        wind_speed_unit: 'kn',
      }),
    ]);
    nrm([m.j], m.mod);
    nrm([w.j], w.mod);
    D = wcache[key] = { at: Date.now(), m: m.j, w: w.j, fbm: m.fb, fbw: w.fb, c: null, ct: false };
  }
  if (needCu && !D.ct) {
    D.ct = true;
    try {
      D.c = await fetch(MURL + q({ hourly: 'ocean_current_velocity' })).then(mOk);
    } catch (e) {
      D.c = null;
    }
  }
  return D;
}
export function winRecs(D) {
  const mh = D.m.hourly,
    mt = mh.time,
    vh = D.w.hourly,
    wi = new Map(vh.time.map((t, i) => [t, i]));
  const ci = D.c ? new Map(D.c.hourly.time.map((t, i) => [t, i])) : null,
    ch = D.c && D.c.hourly.ocean_current_velocity;
  const now0 = Math.floor(Date.now() / 36e5) * 36e5,
    out = [];
  const g = (a, k) => (a && k != null && a[k] != null ? a[k] : null);
  for (let i = 0; i < mt.length && out.length < 168; i++) {
    const ms = Date.parse(mt[i] + ':00Z');
    if (ms < now0) continue;
    const j = wi.get(mt[i]),
      code = g(vh.weather_code, j),
      vs = g(vh.visibility, j),
      cu = ci && ch ? g(ch, ci.get(mt[i])) : null;
    out.push({
      ms,
      hs: g(mh.wave_height, i),
      sw: g(mh.swell_wave_height, i),
      ws: g(vh.wind_speed_10m, j),
      gu: g(vh.wind_gusts_10m, j),
      vis: vs == null ? null : vs / 1000,
      rain: g(vh.precipitation, j),
      ts: code == null ? null : code >= 95 ? 1 : 0,
      cu: cu == null ? null : cu / KT,
    });
  }
  return out;
}
export function critLv(k, v, l) {
  if (v == null) return -1;
  const c = CRIT[k];
  if (c.d === 'flag') return v ? 2 : 0;
  if (c.d === 'min') return v <= l[1] ? 2 : v <= l[0] ? 1 : 0;
  return v >= l[1] ? 2 : v >= l[0] ? 1 : 0;
}
