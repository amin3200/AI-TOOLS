import { fa } from '../core/dom.js';
import { icon, wmo } from '../ui/icons.js';

/* ---------- هواشناسی ---------- */
export const PRESETS = [
  ['بجنورد', 37.4747, 57.329],
  ['تهران', 35.6892, 51.389],
  ['مشهد', 36.2605, 59.6168],
  ['اصفهان', 32.6546, 51.668],
  ['شیراز', 29.5918, 52.5837],
  ['تبریز', 38.0962, 46.2738],
  ['کیش', 26.5579, 54.0194],
];
export const DAYS = [1, 2, 3, 5, 7, 10, 14];
export const MODELS = [
  ['best_match', 'خودکار', 'خودکار (بهترین مدل برای منطقه)'],
  ['ecmwf_ifs025', 'ECMWF', 'ECMWF اروپا'],
  ['gfs_seamless', 'GFS', 'GFS آمریکا'],
  ['icon_seamless', 'ICON', 'ICON آلمان'],
  ['gem_seamless', 'GEM', 'GEM کانادا'],
  ['meteofrance_seamless', 'ARPEGE', 'ARPEGE فرانسه'],
  ['jma_seamless', 'JMA', 'JMA ژاپن'],
  ['ukmo_seamless', 'UKMO', 'UKMO بریتانیا'],
];
export const SOURCES = [...MODELS.slice(1), ['metno', 'MET', 'MET Norway (نروژ)']];
export const DEF_CITY = { name: 'بجنورد', lat: 37.4747, lon: 57.329 };
export const fWd = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { weekday: 'long' });
export const fDm = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { day: 'numeric', month: 'long' });
export const tmp = (v) =>
  v == null ? '—' : (Math.round(v) < 0 ? '−' : '') + fa(Math.abs(Math.round(v))) + '°';
export const mm1 = (v) => (v == null ? '—' : fa((Math.round(v * 10) / 10).toString()));
export const pk = (o, k, m) => o && (o[k + '_' + m] !== undefined ? o[k + '_' + m] : o[k]);
export const noonOf = (t) => {
  const [y, m, d] = t.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
};
export const ckey = (c) => c.lat.toFixed(2) + ',' + c.lon.toFixed(2);
export async function omFetch(city, model, days, hourly) {
  const p = new URLSearchParams({
    latitude: city.lat,
    longitude: city.lon,
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max',
    timezone: 'auto',
    forecast_days: days,
    models: model,
  });
  if (hourly)
    p.set(
      'hourly',
      'precipitation,temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day,relative_humidity_2m,surface_pressure,uv_index',
    );
  const r = await fetch('https://api.open-meteo.com/v1/forecast?' + p);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
export const DROP =
  '<svg class="dr" viewBox="0 0 10 14" aria-hidden="true"><path d="M5 0C5 0 0 6 0 9a5 5 0 0 0 10 0C10 6 5 0 5 0z" /></svg>';
export const hourIcon = (x) => {
  let k = wmo(x.wc)[0];
  if (x.dy === 0) {
    if (k === 'sun') k = 'moon';
    else if (k === 'fair' || k === 'partly') k = 'moonc';
  }
  return k;
};
export const hh2 = (h) => fa(String(h).padStart(2, '0')) + ':' + fa('00');
export function rainSum(hrs) {
  const o = [];
  let c = null,
    tot = 0,
    used = 0;
  hrs.forEach((x) => {
    tot += x.mm;
    if (x.mm >= 0.05) {
      used += x.mm;
      if (c && c.e === x.hr) ((c.e = x.hr + 1), (c.t += x.mm));
      else {
        c = { s: x.hr, e: x.hr + 1, t: x.mm };
        o.push(c);
      }
    }
  });
  if (!o.length && tot < 0.05) return '';
  let h = o.map((r) => `<span>${hh2(r.s)} تا ${hh2(r.e % 24)} • ${mm1(r.t)} mm</span>`).join('');
  const rest = tot - used;
  if (rest >= 0.05) h += `<span class="dim">ساعت‌های بسیار کم‌بارش • ${mm1(rest)} mm</span>`;
  return `<div class="rsum">${h}</div>`;
}
export function stripHtml(list) {
  if (!list.length) return '';
  return (
    `<div class="strip"><button class="sa prev" aria-label="قبلی">›</button><div class="srow">` +
    list
      .map((x) => {
        const wet = x.mm >= 0.1;
        return `<div class="si${wet ? ' wet' : ''}"><span class="st">${x.hr === 0 ? '<em>' + fWd.format(noonOf(x.date)).replace('‌', '') + '</em>' : hh2(x.hr)}</span>${icon(hourIcon(x))}<b class="sv">${x.tp == null ? '—' : tmp(x.tp)}</b><span class="sr">${wet ? DROP + mm1(x.mm) : ''}</span></div>`;
      })
      .join('') +
    `</div><button class="sa next" aria-label="بعدی">‹</button></div>`
  );
}
