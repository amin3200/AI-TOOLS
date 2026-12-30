import { $, esc, fa, store } from '../core/dom.js';
import { rpCompare } from '../report/compare.js';
import { setReporter } from '../report/format.js';
import { mountCityPicker } from '../ui/city-picker.js';
import { mountNotes } from '../ui/notes.js';
import { DEF_CITY, SOURCES, ckey, fDm, fWd, mm1, noonOf, omFetch, tmp } from '../weather/common.js';

/* ---------- مقایسه‌ی منابع ---------- */
async function metFetch(city, tz) {
  const r = await fetch(
    `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${city.lat.toFixed(4)}&lon=${city.lon.toFixed(4)}`,
  );
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const ts = (await r.json()).properties.timeseries,
    by = {},
    fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  let covered = 0;
  for (const it of ts) {
    const t = new Date(it.time),
      day = fmt.format(t),
      b = by[day] || (by[day] = { t: [], rain: 0 });
    const air = it.data.instant.details.air_temperature;
    if (air != null) b.t.push(air);
    if (t.getTime() >= covered) {
      for (const [k, hrs] of [
        ['next_1_hours', 1],
        ['next_6_hours', 6],
      ]) {
        const o = it.data[k];
        if (o) {
          b.rain += (o.details && o.details.precipitation_amount) || 0;
          covered = t.getTime() + hrs * 3600e3;
          break;
        }
      }
    }
  }
  return by;
}
function dayDiff(a, b) {
  return Math.round((noonOf(a) - noonOf(b)) / 864e5);
}
let cmpSeq = 0;
export function compare() {
  const my = ++cmpSeq;
  const city = store.get('city', DEF_CITY);
  let sel = store.get('csrc', ['ecmwf_ifs025', 'gfs_seamless', 'icon_seamless', 'metno']);
  let metric = store.get('cmetric', 'tmax'),
    lead = store.get('clead', 'all');
  const METRICS = [
    ['tmax', 'بیشینه‌ی دما'],
    ['tmin', 'کمینه‌ی دما'],
    ['rain', 'بارش'],
  ];
  $('#view').innerHTML = `
    <h1>مقایسه‌ی پیش‌بینی‌ها</h1>
    <p class="lead">${esc(city.name)} • ۱۰ روز آینده</p>
    <div id="cpick"></div>
    <div class="label">منابع</div><div class="chips" id="cs"></div>
    <div class="label">نمایش</div><div class="chips" id="cm"></div>
    <div id="ct"><div class="msg">در حال دریافت...</div></div>
    <p class="note" style="margin-top:12px">رنگ سلول‌ها نشان می‌دهد پیش‌بینی آن منبع چقدر از میانه‌ی منابع دورتر است. پراکندگی کم یعنی منابع هم‌نظرند و اطمینان بیشتر است. MET Norway بعد از چند روز فقط داده‌ی هر ۶ ساعت دارد، پس بیشینه‌ی دمایش در روزهای دور کمی پایین‌تر از واقع می‌افتد.</p>
    <p style="margin-top:20px"><a class="btn primary" href="#backtest">ارزیابی یک‌ساله از روی داده‌ی گذشته</a></p><h2 style="font-size:20px;margin:26px 0 4px">کدام دقیق‌تر است؟</h2>
    <p class="lead" style="margin-bottom:10px">هر بار که این صفحه باز شود، پیش‌بینی‌ها ذخیره می‌شوند و بعد با هوای واقعی‌شده سنجیده می‌شوند.</p>
    <div class="chips" id="cl"></div>
    <div id="ev"><div class="msg">در حال بررسی...</div></div>
    <div id="cnotes"></div>`;
  mountCityPicker($('#cpick'), city, () => compare());
  mountNotes($('#cnotes'), city);
  const cache = {};
  let dates = [],
    tz = 'Asia/Tehran',
    evRes = null;
  setReporter(() => rpCompare({ city, sel, cache, dates, evRes, lead }));
  const chips = () => {
    $('#cs').innerHTML = SOURCES.map(
      (s) =>
        `<button class="chip" aria-pressed="${sel.includes(s[0])}" data-s="${s[0]}">${s[1]}</button>`,
    ).join('');
    $('#cm').innerHTML = METRICS.map(
      (m) =>
        `<button class="chip" aria-pressed="${m[0] === metric}" data-m="${m[0]}">${m[1]}</button>`,
    ).join('');
    $('#cl').innerHTML = [
      ['all', 'همه'],
      ['1-3', '۱ تا ۳ روز مانده'],
      ['4-7', '۴ تا ۷'],
      ['8-99', '۸ به بعد'],
    ]
      .map(
        (l) =>
          `<button class="chip" aria-pressed="${l[0] === lead}" data-l="${l[0]}">${l[1]}</button>`,
      )
      .join('');
  };
  chips();
  $('#cs').onclick = (e) => {
    const b = e.target.closest('[data-s]');
    if (!b) return;
    const s = b.dataset.s;
    sel = sel.includes(s) ? sel.filter((x) => x !== s) : [...sel, s];
    if (!sel.length) sel = [s];
    store.set('csrc', sel);
    chips();
    fetchMissing();
  };
  $('#cm').onclick = (e) => {
    const b = e.target.closest('[data-m]');
    if (!b) return;
    metric = b.dataset.m;
    store.set('cmetric', metric);
    chips();
    render();
  };
  $('#cl').onclick = (e) => {
    const b = e.target.closest('[data-l]');
    if (!b) return;
    lead = b.dataset.l;
    store.set('clead', lead);
    chips();
    evaluate();
  };
  async function fetchOne(src) {
    if (cache[src]) return;
    if (src === 'metno') {
      if (!dates.length) await fetchOne('ecmwf_ifs025').catch(() => {});
      const by = await metFetch(city, tz);
      const pick = (f) => dates.map((d) => (by[d] && by[d].t.length >= 3 ? f(by[d]) : null));
      cache[src] = {
        x: pick((b) => Math.max(...b.t)),
        n: pick((b) => Math.min(...b.t)),
        r: pick((b) => b.rain),
      };
      return;
    }
    const j = await omFetch(city, src, 10, false),
      d = j.daily;
    if (!dates.length) {
      dates = d.time;
      tz = j.timezone || tz;
    }
    const g = (k) => d[k + '_' + src] || d[k] || [];
    cache[src] = {
      x: g('temperature_2m_max'),
      n: g('temperature_2m_min'),
      r: g('precipitation_sum'),
    };
  }
  async function fetchMissing() {
    const need = sel.filter((s) => !cache[s]);
    if (!need.length) {
      render();
      return;
    }
    if (!dates.length) {
      try {
        await fetchOne(
          need.includes('metno') && need.length > 1 ? need.find((s) => s !== 'metno') : need[0],
        );
      } catch (e) {}
    }
    const res = await Promise.allSettled(need.map(fetchOne));
    res.forEach((r, i) => {
      if (r.status === 'rejected') cache[need[i]] = { err: true };
    });
    render();
    saveSnap();
    evaluate();
  }
  function render() {
    if (my !== cmpSeq || !$('#ct')) return; // the user may have left the page
    if (!dates.length) {
      $('#ct').innerHTML =
        '<div class="msg err">دریافت داده ناموفق بود. اینترنت را بررسی کنید.</div>';
      return;
    }
    const key = { tmax: 'x', tmin: 'n', rain: 'r' }[metric],
      fmt = metric === 'rain' ? mm1 : tmp;
    const cols = sel.map((s) => SOURCES.find((x) => x[0] === s));
    const head = `<tr><th class="sticky">روز</th>${cols.map((c) => `<th>${c[1]}</th>`).join('')}<th>پراکندگی</th></tr>`;
    const rows = dates
      .map((t, i) => {
        const dt = noonOf(t),
          vals = cols.map((c) => {
            const o = cache[c[0]];
            return o && !o.err ? o[key][i] : null;
          });
        const ok = vals.filter((v) => v != null).sort((a, b) => a - b);
        const med = ok.length ? ok[Math.floor((ok.length - 1) / 2)] : null;
        const spread = ok.length > 1 ? ok[ok.length - 1] - ok[0] : null;
        const cls = (v) => {
          if (v == null || med == null) return '';
          const df = Math.abs(v - med);
          if (metric === 'rain') return v >= 1 !== med >= 1 ? 'dev2' : df >= 2 ? 'dev1' : '';
          return df >= 3 ? 'dev2' : df >= 1.5 ? 'dev1' : '';
        };
        return `<tr><th class="sticky"><b>${i === 0 ? 'امروز' : fWd.format(dt)}</b><small>${fDm.format(dt)}</small></th>${vals.map((v) => `<td class="${cls(v)}">${fmt(v)}</td>`).join('')}<td class="sp">${spread == null ? '—' : metric === 'rain' ? mm1(spread) : fa(Math.round(spread)) + '°'}</td></tr>`;
      })
      .join('');
    const bad = cols.filter((c) => cache[c[0]] && cache[c[0]].err).map((c) => c[1]);
    $('#ct').innerHTML =
      `<div class="tw"><table>${head}${rows}</table></div>` +
      (bad.length
        ? `<p class="note" style="margin-top:10px">دریافت نشد: ${bad.join('، ')}. ممکن است این منبع در مرورگر شما یا برای این شهر در دسترس نباشد.</p>`
        : '');
  }
  const SK = 'snaps:' + ckey(city);
  function saveSnap() {
    const s = {};
    for (const k of sel) {
      const o = cache[k];
      if (o && !o.err) s[k] = { x: o.x, n: o.n, r: o.r };
    }
    if (!dates.length || !Object.keys(s).length) return;
    let all = store.get(SK, []);
    const old = all.find((a) => a.issue === dates[0]);
    const merged = Object.assign({}, old ? old.s : {}, s);
    all = all.filter((a) => a.issue !== dates[0]);
    all.push({ issue: dates[0], dates, s: merged });
    store.set(SK, all.slice(-40));
  }
  async function evaluate() {
    const ev = $('#ev'),
      snaps = store.get(SK, []);
    if (my !== cmpSeq || !ev) return;
    evRes = null;
    if (!dates.length) {
      return;
    }
    const today = dates[0],
      tg = [];
    snaps.forEach((sn) =>
      sn.dates.forEach((d, i) => {
        const L = dayDiff(d, sn.issue);
        if (d < today && L >= 1) tg.push({ d, L, i, sn });
      }),
    );
    if (!tg.length) {
      ev.innerHTML = `<div class="msg">هنوز پیش‌بینی ذخیره‌شده‌ای که روزش گذشته باشد وجود ندارد. از امروز ثبت شروع شد. چند روز دیگر دوباره سر بزنید. (${fa(snaps.length)} روز ثبت شده)</div>`;
      return;
    }
    const ds = tg.map((x) => x.d).sort();
    try {
      const p = new URLSearchParams({
        latitude: city.lat,
        longitude: city.lon,
        start_date: ds[0],
        end_date: ds[ds.length - 1],
        daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum',
        timezone: 'auto',
      });
      const r = await fetch('https://archive-api.open-meteo.com/v1/archive?' + p);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const a = (await r.json()).daily,
        idx = {};
      if (my !== cmpSeq) return;
      a.time.forEach((d, i) => (idx[d] = i));
      const [lo, hi] = lead === 'all' ? [0, 999] : lead.split('-').map(Number);
      const st = {};
      for (const x of tg) {
        if (x.L < lo || x.L > hi) continue;
        const k = idx[x.d];
        if (k == null) continue;
        const ax = a.temperature_2m_max[k],
          an = a.temperature_2m_min[k],
          ar = a.precipitation_sum[k];
        if (ax == null || an == null) continue;
        for (const [src, o] of Object.entries(x.sn.s)) {
          const fx = o.x[x.i],
            fn = o.n[x.i],
            fr = o.r[x.i];
          if (fx == null || fn == null) continue;
          const t = st[src] || (st[src] = { n: 0, ex: 0, en: 0, hit: 0, hn: 0 });
          t.n++;
          t.ex += Math.abs(fx - ax);
          t.en += Math.abs(fn - an);
          if (fr != null && ar != null) {
            t.hn++;
            if (fr >= 1 === ar >= 1) t.hit++;
          }
        }
      }
      const keys = Object.keys(st);
      if (!keys.length) {
        ev.innerHTML =
          '<div class="msg">داده‌ی واقعی این روزها هنوز آماده نیست. مرجع حدود ۵ روز بعد از هر روز آماده می‌شود. بعداً سر بزنید.</div>';
        return;
      }
      const bx = Math.min(...keys.map((k) => st[k].ex / st[k].n)),
        bn = Math.min(...keys.map((k) => st[k].en / st[k].n));
      evRes = { keys, st, bx, bn };
      ev.innerHTML =
        `<div class="tw"><table><tr><th class="sticky">منبع</th><th>تعداد روز</th><th>خطای بیشینه</th><th>خطای کمینه</th><th>روز بارانی درست</th></tr>` +
        keys
          .map((k) => {
            const t = st[k],
              ex = t.ex / t.n,
              en = t.en / t.n;
            return `<tr><th class="sticky">${SOURCES.find((s) => s[0] === k)[1]}</th><td>${fa(t.n)}</td><td class="${ex === bx ? 'best' : ''}">${fa(ex.toFixed(1))}°</td><td class="${en === bn ? 'best' : ''}">${fa(en.toFixed(1))}°</td><td>${t.hn ? fa(Math.round((t.hit / t.hn) * 100)) + '٪' : '—'}</td></tr>`;
          })
          .join('') +
        `</table></div><p class="note" style="margin-top:10px">خطا یعنی میانگین اختلاف مطلق بر حسب درجه، پس کمتر بهتر است. مرجع «هوای واقعی» بازتحلیل ERA5 است و ایستگاه زمینی نیست. با تعداد روز کم نتیجه قطعی نیست.</p>`;
    } catch (err) {
      ev.innerHTML = `<div class="msg err">ارزیابی ناموفق بود (${esc(err.message)}).</div>`;
    }
  }
  fetchMissing();
}
