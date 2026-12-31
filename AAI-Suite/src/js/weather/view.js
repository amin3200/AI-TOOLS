import { $, esc, fa, store } from '../core/dom.js';
import { setReporter } from '../report/format.js';
import { rpWeather } from '../report/weather.js';
import { icon, wmo } from '../ui/icons.js';
import {
  DAYS,
  DEF_CITY,
  DROP,
  MODELS,
  PRESETS,
  fDm,
  fWd,
  hh2,
  hourIcon,
  mm1,
  noonOf,
  omFetch,
  rainSum,
  stripHtml,
  tmp,
} from './common.js';
import { QTH, quickViews } from './quick-views.js';
import { wsBar, wsInit } from './themes.js';

/* دکمه‌ی هر روز نوار را به اول همان روز می‌برد و با پیمایش، روز فعال عوض می‌شود. */
function hourlyInit(list) {
  const bar = $('#hdays'),
    row = $('#whourly .srow');
  if (!bar || !row) return;
  const items = row.querySelectorAll('.si'),
    start = () =>
      row.getBoundingClientRect().right - parseFloat(getComputedStyle(row).paddingRight);
  const mark = (date) =>
    bar.querySelectorAll('.chip').forEach((b) => {
      const on = b.dataset.day === date;
      if (on && b.getAttribute('aria-pressed') !== 'true')
        b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      b.setAttribute('aria-pressed', String(on));
    });
  let target = null,
    idle = 0;
  bar.onclick = (e) => {
    const b = e.target.closest('[data-day]');
    if (!b) return;
    const el = items[list.findIndex((x) => x.date === b.dataset.day)];
    target = b.dataset.day;
    mark(target);
    row.scrollBy({ left: el.getBoundingClientRect().right - start(), behavior: 'smooth' });
  };
  row.addEventListener('scroll', () => {
    // هنگام پرش، روز انتخاب‌شده ثابت بماند تا پیمایش تمام شود
    clearTimeout(idle);
    idle = setTimeout(() => (target = null), 150);
    if (target) return;
    const edge = start();
    const i = [...items].findIndex(
      (el) => el.getBoundingClientRect().left + el.offsetWidth / 2 < edge,
    );
    if (i >= 0) mark(list[i].date);
  });
}

export function weather() {
  let city = store.get('city', DEF_CITY),
    days = store.get('days', 7),
    model = store.get('model', 'best_match');
  $('#view').innerHTML = `
    <h1>AAI Weather</h1>
    <p class="lead">پیش‌بینی هوا برای هر شهر</p>
    <div class="label">شهر</div>
    <div class="chips" id="cities"></div>
    <form class="row" id="sf"><input type="search" id="q" placeholder="جستجوی شهر دیگر..." aria-label="جستجوی شهر"><button class="btn" type="submit">جستجو</button></form>
    <ul class="results" id="found" hidden></ul>
    <div class="label">تعداد روز</div>
    <div class="chips" id="dayc"></div>
    <label class="label" for="mdl" style="display:block">مدل پیش‌بینی</label>
    <select id="mdl">${MODELS.map((m) => `<option value="${m[0]}">${m[2]}</option>`).join('')}</select>
    <p><a class="btn" href="#compare" style="margin-top:12px">مقایسه‌ی مدل‌ها در یک جدول</a></p>
    <div id="wx"></div>`;
  const wx = $('#wx');
  $('#mdl').value = model;
  let WS = null;
  setReporter(() => (WS ? rpWeather(WS) : null));
  wx.onclick = (e) => {
    const sa = e.target.closest('.sa');
    if (sa) {
      const row = sa.parentElement.querySelector('.srow');
      row.scrollBy({
        left: (sa.classList.contains('next') ? -1 : 1) * row.clientWidth * 0.7,
        behavior: 'smooth',
      });
      return;
    }
    const b = e.target.closest('.dr1');
    if (b) {
      const r = b.parentElement;
      r.classList.toggle('open');
      b.setAttribute('aria-expanded', r.classList.contains('open'));
    }
  };
  const drawChips = () => {
    $('#cities').innerHTML =
      PRESETS.map(
        (p) =>
          `<button class="chip" aria-pressed="${p[0] === city.name}" data-n="${p[0]}">${p[0]}</button>`,
      ).join('') +
      (PRESETS.some((p) => p[0] === city.name)
        ? ''
        : `<button class="chip" aria-pressed="true">${esc(city.name)}</button>`);
    $('#dayc').innerHTML = DAYS.map(
      (d) => `<button class="chip" aria-pressed="${d === days}" data-d="${d}">${fa(d)}</button>`,
    ).join('');
  };
  drawChips();
  $('#cities').onclick = (e) => {
    const b = e.target.closest('[data-n]');
    if (!b) return;
    const p = PRESETS.find((x) => x[0] === b.dataset.n);
    city = { name: p[0], lat: p[1], lon: p[2] };
    store.set('city', city);
    drawChips();
    load();
  };
  $('#dayc').onclick = (e) => {
    const b = e.target.closest('[data-d]');
    if (!b) return;
    days = +b.dataset.d;
    store.set('days', days);
    drawChips();
    load();
  };
  $('#mdl').onchange = (e) => {
    model = e.target.value;
    store.set('model', model);
    load();
  };
  $('#sf').onsubmit = async (e) => {
    e.preventDefault();
    const q = $('#q').value.trim();
    if (!q) return;
    const ul = $('#found');
    ul.hidden = false;
    ul.innerHTML = '<li><button disabled>در حال جستجو...</button></li>';
    try {
      const r = await fetch(
        'https://geocoding-api.open-meteo.com/v1/search?count=6&language=fa&format=json&name=' +
          encodeURIComponent(q),
      );
      const list = (await r.json()).results || [];
      ul.innerHTML = list.length
        ? list
            .map(
              (c, i) =>
                `<li><button data-i="${i}">${esc(c.name)}${c.admin1 ? '، ' + esc(c.admin1) : ''}${c.country ? ' — ' + esc(c.country) : ''}</button></li>`,
            )
            .join('')
        : '<li><button disabled>شهری پیدا نشد</button></li>';
      ul.onclick = (ev) => {
        const b = ev.target.closest('[data-i]');
        if (!b) return;
        const c = list[+b.dataset.i];
        city = { name: c.name, lat: c.latitude, lon: c.longitude };
        store.set('city', city);
        ul.hidden = true;
        $('#q').value = '';
        drawChips();
        load();
      };
    } catch (err) {
      ul.innerHTML = '<li><button disabled>جستجو ناموفق بود. اینترنت را بررسی کنید.</button></li>';
    }
  };
  let seq = 0;
  async function load() {
    const my = ++seq;
    WS = null;
    wx.innerHTML = '<div class="msg" style="margin-top:16px">در حال دریافت پیش‌بینی...</div>';
    try {
      const j = await omFetch(city, model, days, true);
      if (my !== seq) return;
      const d = j.daily,
        h = j.hourly || {};
      const g = (k) => d[k + '_' + model] || d[k] || [],
        hv = (k) => h[k + '_' + model] || h[k] || [];
      const T = g('time'),
        hi = g('temperature_2m_max'),
        lo = g('temperature_2m_min'),
        wc = g('weather_code'),
        pr = g('precipitation_sum'),
        wd = g('wind_speed_10m_max');
      const ht = h.time || [],
        hp = hv('precipitation'),
        hT = hv('temperature_2m'),
        hW = hv('weather_code'),
        hS = hv('wind_speed_10m'),
        hD = hv('is_day'),
        hA = hv('apparent_temperature'),
        hH = hv('relative_humidity_2m'),
        hP = hv('surface_pressure'),
        hU = hv('uv_index');
      if (!hi.concat(lo).some((v) => v != null))
        throw new Error('این مدل برای این بازه داده ندارد');
      const HRS = ht.map((t, n) => ({
        date: t.slice(0, 10),
        hr: +t.slice(11, 13),
        mm: hp[n] || 0,
        tp: hT[n],
        wc: hW[n],
        ws: hS[n],
        dy: hD[n],
        ap: hA[n],
        hu: hH[n],
        ps: hP[n],
        uv: hU[n],
      }));
      const nowIso = new Date(Date.now() + (j.utc_offset_seconds || 0) * 1000)
        .toISOString()
        .slice(0, 13);
      let ci = ht.findIndex((t) => t.slice(0, 13) === nowIso);
      if (ci < 0) ci = 0;
      const cur = HRS[ci] || null;
      const mname = MODELS.find((m) => m[0] === model)[1];
      let head = '';
      if (cur) {
        const k = hourIcon(cur),
          st = wmo(cur.wc)[1];
        head = `<div class="cur"><div class="ctop">${icon(k)}<span class="ctemp">${tmp(cur.tp)}</span></div>
          <h2 class="ccity">${esc(city.name)}</h2>
          <div class="ccond">${st}${cur.ap != null ? ` • حس ${tmp(cur.ap)}` : ''}</div>
          <div class="chl">بیشینه ${tmp(hi[0])} • کمینه ${tmp(lo[0])}</div>
          <div class="cup">ساعت ${hh2(cur.hr)} • مدل ${mname}</div></div>`;
      }
      const all = lo.concat(hi).filter((v) => v != null),
        mn = Math.min(...all),
        sp = Math.max(...all) - mn || 1,
        rng = (a, b) =>
          a == null
            ? ''
            : `<i style="left:${((a - mn) / sp) * 100}%;width:${Math.max(5, ((b - a) / sp) * 100)}%"></i>`;
      const rows = T.map((t, i) => {
        const dt = noonOf(t),
          title = i === 0 ? 'امروز' : i === 1 ? 'فردا' : fWd.format(dt),
          sub = fDm.format(dt);
        if (hi[i] == null)
          return `<div class="drow off"><div class="dr1 static"><span class="dn"><strong>${title}</strong><small>${sub}</small></span><span class="doff">پیش‌بینی ندارد</span></div></div>`;
        const k = wmo(wc[i])[0],
          rain = pr[i] || 0,
          dh = HRS.filter((x) => x.date === t);
        return `<div class="drow k-${k}"><button class="dr1" aria-expanded="false"><span class="dn"><strong>${title}</strong><small>${sub}</small></span>${icon(k)}
          <span class="dt"><span>${tmp(lo[i])}</span><span class="rng">${rng(lo[i], hi[i])}</span><b>${tmp(hi[i])}</b></span>
          <span class="dp">${rain >= 0.1 ? DROP + mm1(rain) : ''}</span><span class="ch">▾</span></button>
          <div class="dx"><div class="dm"><span>${wmo(wc[i])[1]}</span><span>بارش ${mm1(rain)} میلی‌متر</span><span>باد تا ${fa(Math.round(wd[i] || 0))} km/h</span></div>
            ${rainSum(dh)}${stripHtml(dh)}</div></div>`;
      }).join('');
      /* پیمایش ساعتی همه‌ی روزها: از همین ساعت تا پایان پیش‌بینی */
      const ahead = HRS.slice(ci).filter((x) => x.tp != null);
      const hdays = T.map((t, i) => ({
        t,
        name: i === 0 ? 'امروز' : i === 1 ? 'فردا' : fWd.format(noonOf(t)),
        sub: fDm.format(noonOf(t)),
      })).filter((day) => ahead.some((x) => x.date === day.t));
      const hourly = ahead.length
        ? `<div id="whourly"><h3 class="ph">پیش‌بینی ساعتی</h3>
          <div class="chips" id="hdays">${hdays.map((day, i) => `<button class="chip" type="button" data-day="${day.t}" aria-pressed="${i === 0}" title="${day.sub}">${day.name}</button>`).join('')}</div>
          ${stripHtml(ahead)}</div>`
        : '';
      WS = {
        city: { ...city },
        model,
        mname,
        days,
        T,
        hi,
        lo,
        wc,
        pr,
        wd,
        HRS,
        ci,
        j,
        issued: Date.now(),
      };
      wx.innerHTML = `${wsBar()}<div class="wpanel"><div id="whead">${head}</div><div id="wsv" hidden></div>${hourly}<h3 class="ph">پیش‌بینی ${fa(T.length)} روزه</h3><div class="dlist">${rows}</div></div>
        <div class="wpanel" id="qv"><h3 class="ph">نمای هفتگی سریع</h3>
          <div class="chips" id="qtab"><button class="chip" aria-pressed="true" data-q="list">فهرست هفتگی</button><button class="chip" aria-pressed="false" data-q="curve">منحنی دما</button></div>
          <div class="chips" id="qsty">${QTH.map((t, i) => `<button class="chip" type="button" data-s="${i}" aria-pressed="${i === store.get('qstyle', 1)}">${t[0]}</button>`).join('')}</div>
          <canvas id="qc" width="1080" height="600" style="width:100%;height:auto;margin-top:8px;border-radius:16px;border:1px solid var(--line);background:#fff"></canvas>
          <p style="display:flex;gap:12px;flex-wrap:wrap;align-items:center"><button class="btn primary" id="qsave" type="button">ذخیره به‌صورت تصویر</button><button class="btn" id="qshare" type="button" hidden>ارسال تصویر</button><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="qconf" checked>نمایش احتمال و اطمینان (چند اجرا)</label></p>
          <div class="note" id="qnote">در حال آماده‌سازی…</div></div>
        <div class="foot">Weather data by Open-Meteo.com</div>`;
      hourlyInit(ahead);
      wsInit(WS, () => {
        const t = $('#qtab [aria-pressed="true"]');
        if (t) t.click();
      });
      quickViews($('#qv'), { ...city }, model);
    } catch (err) {
      if (my !== seq) return;
      wx.innerHTML = `<div class="msg err" style="margin-top:16px">دریافت پیش‌بینی ناموفق بود (${esc(err.message)}). اینترنت را بررسی و دوباره تلاش کنید.<p><button class="btn" id="retry">تلاش دوباره</button></p></div>`;
      $('#retry').onclick = load;
    }
  }
  load();
}
