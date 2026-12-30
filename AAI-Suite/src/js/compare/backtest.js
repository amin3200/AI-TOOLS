import { $, esc, fa, store } from '../core/dom.js';
import { rpBacktest } from '../report/backtest.js';
import { setReporter } from '../report/format.js';
import { mountCityPicker } from '../ui/city-picker.js';
import { mountNotes } from '../ui/notes.js';
import { DEF_CITY, MODELS } from '../weather/common.js';

/* ---------- ارزیابی یک‌ساله ---------- */
let btSeq = 0;
function ymdLocal(d) {
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  );
}
export function backtest() {
  const my = ++btSeq;
  const city = store.get('city', DEF_CITY);
  let period = store.get('bperiod', 365),
    thr = store.get('bthr', 1);
  $('#view').innerHTML = `
    <h1>ارزیابی دقت مدل‌ها</h1>
    <p class="lead">${esc(city.name)} • پیش‌بینی‌های گذشته در برابر هوای واقعی‌شده</p>
    <div id="cpick"></div>
    <div class="label">بازه</div><div class="chips" id="bp"></div>
    <div class="label">آستانه‌ی «روز بارانی»</div><div class="chips" id="bt"></div>
    <div id="bs" class="msg">در حال دریافت داده‌ی یک سال گذشته...</div>
    <div id="br"></div>
    <div class="note">پیش‌بینی هر مدل، پیش‌بینی روز قبل (نزدیک‌ترین اجرا به آن روز) است. «هوای واقعی» بازتحلیل ERA5 است، نه ایستگاه زمینی بجنورد. برای دما مرجع خوبی است و برای بارش تقریبی‌تر، چون ERA5 بارش‌های شدید و موضعی را کم نشان می‌دهد. پس رتبه‌ی مدل‌ها معتبرتر از عدد دقیق است. MET Norway در این ارزیابی نیست، چون آرشیو پیش‌بینی‌های گذشته‌اش در دسترس نیست. پیش‌بینی چند روز جلوتر دقت کمتری دارد.</div><div id="cnotes"></div>`;
  mountCityPicker($('#cpick'), city, () => backtest());
  mountNotes($('#cnotes'), city);
  const chips = () => {
    $('#bp').innerHTML = [
      [90, '۳ ماه'],
      [180, '۶ ماه'],
      [365, '۱ سال'],
    ]
      .map(
        (p) =>
          `<button class="chip" aria-pressed="${p[0] === period}" data-p="${p[0]}">${p[1]}</button>`,
      )
      .join('');
    $('#bt').innerHTML = [
      [1, '۱ میلی‌متر یا بیشتر'],
      [5, '۵ میلی‌متر یا بیشتر'],
    ]
      .map(
        (p) =>
          `<button class="chip" aria-pressed="${p[0] === thr}" data-t="${p[0]}">${p[1]}</button>`,
      )
      .join('');
  };
  chips();
  let data = null;
  $('#bp').onclick = (e) => {
    const b = e.target.closest('[data-p]');
    if (!b) return;
    period = +b.dataset.p;
    store.set('bperiod', period);
    chips();
    if (data) show();
  };
  $('#bt').onclick = (e) => {
    const b = e.target.closest('[data-t]');
    if (!b) return;
    thr = +b.dataset.t;
    store.set('bthr', thr);
    chips();
    if (data) show();
  };
  const HM = MODELS.slice(1);
  setReporter(() => (data ? rpBacktest({ city, period, thr, data, stats, HM }) : null));
  function stats(m) {
    const t = data.truth,
      f = data.fc[m[0]];
    if (!f) return null;
    const from = Math.max(0, t.time.length - period);
    const s = { n: 0, ex: 0, en: 0, bx: 0, hit: 0, miss: 0, fa: 0, sf: 0, st: 0 };
    for (let i = from; i < t.time.length; i++) {
      const ax = t.x[i],
        an = t.n[i],
        ar = t.r[i],
        fx = f.x[i],
        fn = f.n[i],
        fr = f.r[i];
      if (ax == null || an == null || fx == null || fn == null) continue;
      s.n++;
      s.ex += Math.abs(fx - ax);
      s.en += Math.abs(fn - an);
      s.bx += fx - ax;
      if (ar != null && fr != null) {
        const w = ar >= thr,
          p = fr >= thr;
        if (w && p) s.hit++;
        else if (w) s.miss++;
        else if (p) s.fa++;
        s.sf += fr;
        s.st += ar;
      }
    }
    return s.n ? s : null;
  }
  function show() {
    const rows = HM.map((m) => ({ m, s: stats(m) }));
    const ok = rows.filter((r) => r.s);
    if (!ok.length) {
      $('#br').innerHTML = '<div class="msg err">هیچ مدلی داده‌ی کافی برای این بازه نداشت.</div>';
      return;
    }
    const val = (r) => {
      const s = r.s;
      return {
        ex: s.ex / s.n,
        en: s.en / s.n,
        bias: Math.abs(s.bx / s.n),
        csi: s.hit + s.miss + s.fa ? s.hit / (s.hit + s.miss + s.fa) : null,
        pod: s.hit + s.miss ? s.hit / (s.hit + s.miss) : null,
        far: s.hit + s.fa ? s.fa / (s.hit + s.fa) : null,
        ratio: s.st > 0 ? s.sf / s.st : null,
      };
    };
    ok.forEach((r) => (r.v = val(r)));
    const best = (k, dir) => {
      const a = ok.map((r) => r.v[k]).filter((x) => x != null);
      return a.length ? (dir > 0 ? Math.max(...a) : Math.min(...a)) : null;
    };
    const bx = best('ex', -1),
      bn = best('en', -1),
      bc = best('csi', 1),
      bp = best('pod', 1),
      bf = best('far', -1);
    const wet = ok[0].s.hit + ok[0].s.miss,
      days = ok[0].s.n;
    const pc = (v) => (v == null ? '—' : fa(Math.round(v * 100)) + '٪');
    const winC = ok.find((r) => r.v.csi === bc),
      winX = ok.find((r) => r.v.ex === bx);
    $('#br').innerHTML =
      `
      <p class="lead" style="margin-top:14px">${fa(days)} روز بررسی شد که حدود ${fa(wet)} روز آن بارانی بود.</p>
      <div class="msg" style="margin-bottom:12px">${bc != null ? `<b>تشخیص بارش:</b> بهترین مدل ${winC.m[1]} بود. ` : ''}<b>دمای بیشینه:</b> کم‌خطاترین ${winX.m[1]} (میانگین خطا ${fa(bx.toFixed(1))}°).</div>
      <div class="tw"><table><tr><th class="sticky">مدل</th><th>خطای بیشینه</th><th>خطای کمینه</th><th>تشخیص بارش</th><th>بارش‌های دیده‌نشده</th><th>هشدار اشتباه</th><th>نسبت مجموع بارش</th></tr>` +
      ok
        .map((r) => {
          const v = r.v;
          return `<tr><th class="sticky">${r.m[1]}</th><td class="${v.ex === bx ? 'best' : ''}">${fa(v.ex.toFixed(1))}°</td><td class="${v.en === bn ? 'best' : ''}">${fa(v.en.toFixed(1))}°</td><td class="${v.csi === bc ? 'best' : ''}">${pc(v.csi)}</td><td class="${v.pod === bp ? 'best' : ''}">${v.pod == null ? '—' : pc(1 - v.pod)}</td><td class="${v.far === bf ? 'best' : ''}">${pc(v.far)}</td><td>${v.ratio == null ? '—' : fa(v.ratio.toFixed(2))}</td></tr>`;
        })
        .join('') +
      `</table></div>
      <p class="note" style="margin-top:10px"><b>تشخیص بارش</b> نمره‌ی کلی است (هرچه بالاتر بهتر). <b>بارش‌های دیده‌نشده</b> درصد روزهای بارانی است که مدل خشک گفته. <b>هشدار اشتباه</b> درصد روزهایی است که مدل باران گفته ولی نباریده. <b>نسبت مجموع بارش</b> ۱ یعنی مجموع بارش مدل با مرجع برابر است و کمتر از ۱ یعنی مدل کم‌برآورد کرده.</p>`;
  }
  (async () => {
    try {
      const end = new Date();
      end.setDate(end.getDate() - 6);
      const start = new Date(end);
      start.setDate(start.getDate() - 364);
      const q = {
        latitude: city.lat,
        longitude: city.lon,
        start_date: ymdLocal(start),
        end_date: ymdLocal(end),
        daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum',
        timezone: 'auto',
      };
      const tr = await fetch(
        'https://archive-api.open-meteo.com/v1/archive?' + new URLSearchParams(q),
      );
      if (!tr.ok) throw new Error('آرشیو هوای واقعی HTTP ' + tr.status);
      const td = (await tr.json()).daily;
      data = {
        truth: {
          time: td.time,
          x: td.temperature_2m_max,
          n: td.temperature_2m_min,
          r: td.precipitation_sum,
        },
        fc: {},
      };
      let done = 0;
      await Promise.all(
        HM.map(async (m) => {
          try {
            const r = await fetch(
              'https://historical-forecast-api.open-meteo.com/v1/forecast?' +
                new URLSearchParams({ ...q, models: m[0] }),
            );
            if (!r.ok) throw new Error('HTTP ' + r.status);
            const d = (await r.json()).daily,
              ix = {};
            d.time.forEach((t, i) => (ix[t] = i));
            const g = (k) => d[k + '_' + m[0]] || d[k] || [];
            const X = g('temperature_2m_max'),
              N = g('temperature_2m_min'),
              R = g('precipitation_sum');
            data.fc[m[0]] = {
              x: td.time.map((t) => (ix[t] == null ? null : X[ix[t]])),
              n: td.time.map((t) => (ix[t] == null ? null : N[ix[t]])),
              r: td.time.map((t) => (ix[t] == null ? null : R[ix[t]])),
            };
          } catch (e) {
            data.fc[m[0]] = null;
          }
          done++;
          if (my === btSeq)
            $('#bs').textContent =
              `دریافت پیش‌بینی‌های آرشیوشده (${fa(done)} از ${fa(HM.length)})...`;
        }),
      );
      if (my !== btSeq) return;
      $('#bs').hidden = true;
      show();
    } catch (err) {
      if (my !== btSeq) return;
      $('#bs').className = 'msg err';
      $('#bs').textContent =
        'ارزیابی ناموفق بود: ' + err.message + '. اینترنت را بررسی و صفحه را دوباره باز کنید.';
    }
  })();
}
