import { $, esc, fa, store } from '../core/dom.js';
import { samePlace } from '../core/places.js';
import { allPlaces } from '../app/live-tile.js';
import { LVN, buildSamples, evalRoute, m0, m1, mFetch } from './route.js';
import { hoursIn, planDepartures, planRoute } from './planner.js';
import { rpPlanner } from '../report/planner.js';
import { rpOpen } from '../report/ui.js';
import { dayName, dayShort, fHM, shortWhen } from '../report/format.js';

/* ---------- رابط برنامه‌ریز FPSO ---------- */
const HOURS = { all: [0, 23, 'همه‌ی ساعت‌ها'], day: [6, 17, 'فقط روز (۰۶ تا ۱۷)'] };
const AHEAD = 8;
const cls = (l) => (l < 0 ? 'st-1' : 'st' + l);
const lvName = (l) => (l < 0 ? 'داده‌ی ناقص' : LVN[l]);

export function plannerPanel() {
  const t0 = new Date();
  t0.setHours(12, 0, 0, 0);
  const opts = (sel) =>
    Array.from({ length: AHEAD }, (_, i) => {
      const d = new Date(t0);
      d.setDate(d.getDate() + i);
      return `<option value="${i}"${i === sel ? ' selected' : ''}>${dayName(d)}</option>`;
    }).join('');
  const places = (sel) =>
    allPlaces()
      .map((p, i) => `<option value="${i}"${i === sel ? ' selected' : ''}>${esc(p.n)}</option>`)
      .join('');
  return `<section class="plan" id="plan">
    <h3 class="mh">Planner رفت‌وآمد</h3>
    <p class="muted">بازه‌ی روزها را انتخاب کنید؛ تمام ساعت‌های حرکت با سرعت و حدود مجاز همین صفحه ارزیابی و رتبه‌بندی می‌شوند.</p>
    <div class="row mtools2"><label class="mf">مبدأ<select id="porigin"><option value="-1">مبدأ مسیر فعلی</option>${places(-1)}</select></label><label class="mf">مقصد<select id="pdest">${places(0)}</select></label></div>
    <div class="chips" id="pdir"><button class="chip" data-v="go" aria-pressed="true">رفت به مقصد</button><button class="chip" data-v="back" aria-pressed="false">برگشت از مقصد</button></div>
    <div class="row mtools2"><label class="mf">از روز<select id="pfrom">${opts(0)}</select></label><label class="mf">تا روز<select id="pto">${opts(4)}</select></label></div>
    <div class="chips" id="phr">${Object.entries(HOURS)
      .map(
        ([k, v], i) => `<button class="chip" data-v="${k}" aria-pressed="${!i}">${v[2]}</button>`,
      )
      .join('')}</div>
    <button class="btn primary" id="pgo">محاسبه‌ی بهترین و بدترین زمان</button>
    <div id="plr" aria-live="polite"></div>
  </section>`;
}

export function bindPlanner({ S, open }) {
  let PLAN = null,
    seq = 0;
  const opt = { dir: 'go', hr: 'all' };
  const list = allPlaces();
  const ends = () => ({
    dest: list[+$('#pdest').value] || list[0],
    origin: list[+$('#porigin').value],
  });
  const route = () => {
    const { dest, origin } = ends();
    return planRoute(S.pts, dest, opt.dir === 'back', origin);
  };
  const keyOf = (pts) =>
    JSON.stringify([pts.map((p) => [p.lat, p.lon]), S.speed, S.lim, S.wm, S.wd]);
  const reset = () => {
    seq++;
    if (PLAN || $('#plr').innerHTML) {
      PLAN = null;
      $('#plr').innerHTML = '<p class="muted">تنظیمات تغییر کرد؛ دوباره محاسبه کنید.</p>';
    }
  };
  [
    ['pdir', 'dir'],
    ['phr', 'hr'],
  ].forEach(
    ([id, k]) =>
      ($('#' + id).onclick = (e) => {
        const b = e.target.closest('[data-v]');
        if (!b) return;
        opt[k] = b.dataset.v;
        $('#' + id)
          .querySelectorAll('[data-v]')
          .forEach((x) => x.setAttribute('aria-pressed', x === b));
        reset();
      }),
  );
  $('#porigin').onchange = $('#pdest').onchange = () => reset();
  $('#pfrom').onchange = () => {
    if (+$('#pto').value < +$('#pfrom').value) $('#pto').value = $('#pfrom').value;
    reset();
  };
  $('#pto').onchange = () => {
    if (+$('#pfrom').value > +$('#pto').value) $('#pfrom').value = $('#pto').value;
    reset();
  };

  const card = (x, title, tag) => `<div class="mcard ${cls(x.lv)}" data-card="${tag}">
      <div class="mtop"><span class="mst">${title}</span><span class="mmeta">${lvName(x.lv)}</span></div>
      <div class="ptime">${shortWhen(x.t)}</div>
      <div class="muted">رسیدن ${shortWhen(x.eta)}</div>
      <div class="pnums"><span>موج <b>${m1(x.mh)}</b> m</span><span>باد <b>${m0(x.mw)}</b> kn</span><span>تندباد <b>${m0(x.mg)}</b> kn</span></div>
      <button class="btn" data-t="${x.t}">مشاهده‌ی سفر و گزارش</button></div>`;

  function summary(p) {
    const line = (n, x) =>
      `${n}: ${shortWhen(x.t)} (${lvName(x.lv)}) — موج ${m1(x.mh)} m، تندباد ${m0(x.mg)} kn، رسیدن ${shortWhen(x.eta)}`;
    return [
      `AAI Marine — Planner ${p.pts[0].n} ← ${p.pts[p.pts.length - 1].n}`,
      `بازه: ${dayName(new Date(p.from))} تا ${dayName(new Date(p.to))} • سرعت ${fa(p.speed)} kn`,
      line('بهترین حرکت', p.res.best),
      p.res.worst ? line('بدترین حرکت', p.res.worst) : '',
      'غربالگری بر اساس پیش‌بینی مدل (Open-Meteo)؛ جایگزین پیش‌بینی رسمی و دستور ناخدا نیست.',
    ]
      .filter(Boolean)
      .join('\n');
  }

  function render() {
    const { res, pts, total, speed, hrs } = PLAN,
      box = $('#plr');
    const head = `<p class="pline"><b><bdi>${esc(pts[0].n)}</bdi> ← <bdi>${esc(pts[pts.length - 1].n)}</bdi></b> • ${fa(total.toFixed(1))} مایل • ${fa(speed)} گره • حدود ${fa(Math.round(hrs * 10) / 10)} ساعت</p>`;
    if (!res.best) {
      box.innerHTML =
        head +
        '<div class="msg">برای این بازه داده‌ی کامل پیش‌بینی وجود ندارد. بازه‌ی نزدیک‌تری انتخاب کنید.</div>';
      return;
    }
    const allGood = res.worst && res.worst.lv === 0;
    box.innerHTML =
      head +
      card(
        res.best,
        res.best.lv === 2 ? 'کم‌خطرترین زمان (همه خارج از حد)' : 'بهترین زمان حرکت',
        'best',
      ) +
      (res.worst
        ? card(
            res.worst,
            allGood ? 'ضعیف‌ترین زمان (همچنان داخل حدود)' : 'بدترین زمان حرکت',
            'worst',
          )
        : '') +
      `<h3 class="mh">بازه‌های داخل حدود مجاز</h3>` +
      (res.runs.length
        ? `<ul class="mwhy">${res.runs.map((r) => `<li>${shortWhen(r.s)}${r.e > r.s ? ' تا ' + (new Date(r.s).toDateString() === new Date(r.e).toDateString() ? fHM.format(r.e) : shortWhen(r.e)) : ''}</li>`).join('')}</ul>`
        : '<p class="mwarn">هیچ ساعتی کاملاً داخل حدود مجاز نیست.</p>') +
      `<h3 class="mh">نمای ساعتی</h3><div class="pgrid" dir="ltr">${res.days.map((d) => `<div class="pday"><span>${dayShort(new Date(d.k))}</span><div>${d.all.map((x) => `<button class="pc ${cls(x.lv)}" data-t="${x.t}" style="grid-column:${new Date(x.t).getHours() + 1}" aria-label="${shortWhen(x.t)} ${lvName(x.lv)}" title="${fHM.format(x.t)} ${lvName(x.lv)}"></button>`).join('')}</div></div>`).join('')}
        <div class="pday pax"><span></span><div>${[0, 6, 12, 18].map((h) => `<i style="grid-column:${h + 1}/span 6">${fa(h)}</i>`).join('')}</div></div></div>` +
      `<h3 class="mh">خلاصه‌ی روزانه</h3><div class="tw"><table class="mtb"><tr><th>روز</th><th>بهترین</th><th>بدترین</th><th>داخل حد</th></tr>${res.days.map((d) => `<tr><th>${dayShort(new Date(d.k))}</th>${d.best ? [d.best, d.worst].map((x) => `<td class="${cls(x.lv)}">${fHM.format(x.t)}<small>${m1(x.mh)} m • ${m0(x.mg)} kn</small></td>`).join('') + `<td>${fa(d.ok)}<small>از ${fa(d.full)} ساعت</small></td>` : '<td colspan="3">داده‌ی ناقص</td>'}</tr>`).join('')}</table></div>` +
      (res.missing
        ? `<p class="muted">${fa(res.missing)} ساعت حرکت به‌دلیل نبود داده‌ی کامل (انتهای افق پیش‌بینی) رتبه‌بندی نشد.</p>`
        : '') +
      (Math.max(...res.list.map((x) => x.t)) - Date.now() > 5 * 864e5
        ? '<p class="mwarn">روزهای دورتر از ۵ روز اطمینان کمتری دارند؛ نزدیک زمان حرکت دوباره محاسبه کنید.</p>'
        : '') +
      '<div class="mtools"><button class="btn primary" id="prep">گزارش Planner (PDF / عکس)</button><button class="btn" id="pshare">ارسال خلاصه‌ی Planner</button></div>';
    $('#prep').onclick = () => rpOpen(() => rpPlanner(PLAN));
    $('#pshare').onclick = async (e) => {
      const text = summary(PLAN),
        b = e.currentTarget;
      if (navigator.share) {
        try {
          await navigator.share({ text });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      try {
        await navigator.clipboard.writeText(text);
        b.textContent = 'کپی شد';
      } catch (err) {
        prompt('متن را کپی کنید:', text);
      }
    };
  }

  $('#plr').onclick = (e) => {
    const b = e.target.closest('[data-t]');
    if (b && PLAN)
      open(
        PLAN.pts.map((p) => ({ ...p })),
        +b.dataset.t,
      );
  };

  $('#pgo').onclick = async () => {
    const my = ++seq,
      box = $('#plr'),
      btn = $('#pgo');
    const pts = route(),
      speed = S.speed,
      lim = JSON.parse(JSON.stringify(S.lim));
    const at = (i) => {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() + i);
      return d.getTime();
    };
    const from = at(+$('#pfrom').value),
      to = at(+$('#pto').value),
      [h0, h1] = HOURS[opt.hr],
      key = keyOf(pts);
    if (samePlace(pts[0], pts[pts.length - 1])) {
      PLAN = null;
      box.innerHTML = '<div class="msg" style="margin-top:12px">مبدأ و مقصد یکی است.</div>';
      return;
    }
    btn.disabled = true;
    PLAN = null;
    box.innerHTML =
      '<div class="msg" style="margin-top:12px">در حال دریافت پیش‌بینی و محاسبه…</div>';
    try {
      const G = await mFetch(buildSamples(pts), S.wm || 'best_match', S.wd || 'best_match');
      if (my !== seq || !box.isConnected) return;
      const hrs = G.total / speed;
      const res = planDepartures({
        times: hoursIn(from, to, h0, h1),
        evaluate: (t) => evalRoute(G, speed, t, lim),
        lim,
        hours: hrs,
        now: Date.now(),
      });
      PLAN = {
        key,
        pts,
        lim,
        from,
        to,
        speed,
        hrs,
        total: G.total,
        res,
        hourNote: HOURS[opt.hr][2],
        at: G.at,
      };
      render();
    } catch (err) {
      if (my === seq && box.isConnected)
        box.innerHTML = `<div class="msg err" style="margin-top:12px">دریافت پیش‌بینی ناموفق بود (${esc(err.message)}). اتصال اینترنت را بررسی و دوباره تلاش کنید.</div>`;
    } finally {
      btn.disabled = false;
    }
  };

  /* ورود از کاشی صفحه‌ی اصلی: مبدأ و مقصد را بگذار و حساب کن */
  const intent = store.get('pintent', null);
  if (intent) {
    store.set('pintent', null);
    if (Date.now() - intent.at < 6e4) {
      const at = (q) => list.findIndex((p) => samePlace(p, q));
      if (at(intent.dest) >= 0) $('#pdest').value = at(intent.dest);
      if (at(intent.origin) >= 0) $('#porigin').value = at(intent.origin);
      setTimeout(() => {
        if (!$('#plan')) return;
        $('#plan').scrollIntoView({ block: 'start' });
        $('#pgo').click();
      }, 0);
    }
  }
  return {
    /* برنامه‌ی محاسبه‌شده فقط وقتی معتبر است که مسیر و تنظیمات همان باشد */
    current: (pts) => (PLAN && PLAN.key === keyOf(pts) ? PLAN : null),
    sync: () => {
      if (PLAN && PLAN.key !== keyOf(route())) reset();
    },
  };
}
