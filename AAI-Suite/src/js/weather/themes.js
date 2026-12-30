import { $, esc, fa, store } from '../core/dom.js';
import { icon, wmo } from '../ui/icons.js';
import { hourIcon, mm1, tmp } from './common.js';

/* ===== سبک‌های نمایش هواشناسی: یک چیدمان، ده رنگ‌بندی ===== */
const WNAMES = [
  'فعلی',
  'هشدار آبی',
  'حس دما',
  'کاشی شیشه‌ای',
  'تب و نمودار',
  'بنفش تمام‌صفحه',
  'نوار حرارتی',
  'ساعتی سبز',
  'ایستگاه',
  'طنز',
  'تایم‌لاین بارش',
];
/* پس‌زمینه، کارت، متن، متن کم‌رنگ، تأکید */
const WPAL = [
  null,
  ['#0b2341', '#12325a', '#f2f7ff', '#a9c1e0', '#6cb6ff'],
  ['#fbf7f4', '#ffffff', '#2a211c', '#7a6a60', '#c2540a'],
  ['#2f6aac', '#3f7bbd', '#ffffff', '#e0eefc', '#ffe08a'],
  ['#1d1f23', '#282b31', '#eceef2', '#a5abb6', '#8ab4f8'],
  ['#24144f', '#34206b', '#f6f1ff', '#c3b3ee', '#d6a8ff'],
  ['#12151c', '#1c212b', '#f4f5f7', '#9ea7b6', '#ff9f5a'],
  ['#e6f3ef', '#ffffff', '#0d2b27', '#4d6f69', '#00796b'],
  ['#17191a', '#222526', '#f1f1ec', '#a4a89f', '#f5c400'],
  ['#22142f', '#321e44', '#fdf4ff', '#c9abd8', '#ffb74d'],
  ['#08111f', '#111f36', '#eaf3ff', '#93abcc', '#4aa3ff'],
];
const wsv = (v, u) => (v == null ? '—' : fa(Math.round(v)) + (u || ''));
export const wsTheme = () => WPAL[store.get('wstyle', 0)] || null;
function wsApply(n) {
  const el = $('#wx'),
    p = WPAL[n];
  el.classList.toggle('wthm', !!p);
  const v = {
    '--bg': 0,
    '--card': 1,
    '--surface': 1,
    '--ink': 2,
    '--muted': 3,
    '--faint': 3,
    '--accent': 4,
    '--chipink': 4,
  };
  for (const k in v) p ? el.style.setProperty(k, p[v[k]]) : el.style.removeProperty(k);
  for (const [k, a] of [
    ['--line', 16],
    ['--chipline', 45],
    ['--chipbg', 18],
  ])
    p
      ? el.style.setProperty(k, `color-mix(in srgb,${p[4]} ${a}%,${p[1]})`)
      : el.style.removeProperty(k);
  el.style.background = p ? p[0] : '';
}
function wsCtx(S) {
  const c = S.HRS[S.ci] || S.HRS[0] || {};
  return { c, nx: S.HRS.slice(S.ci, S.ci + 24), cond: wmo(c.wc)[1] };
}
const wsHh = (h) => fa(String(h.hr).padStart(2, '0'));
const wsHrs = (l) =>
  `<div class="whr">${l
    .slice(0, 12)
    .map((h) => `<div><span>${wsHh(h)}</span>${icon(hourIcon(h))}<b>${tmp(h.tp)}</b></div>`)
    .join('')}</div>`;
const wsTiles = (a) =>
  `<div class="wgrid">${a.map((r) => `<div class="wbox"><span class="wsm">${r[0]}</span><b>${r[1]}</b></div>`).join('')}</div>`;
const wsAll = (c) => [
  ['حس دما', tmp(c.ap)],
  ['رطوبت', wsv(c.hu, '٪')],
  ['باد (km/h)', wsv(c.ws)],
  ['شاخص UV', wsv(c.uv)],
  ['فشار (hPa)', wsv(c.ps)],
  ['بارش این ساعت (mm)', mm1(c.mm || 0)],
];
/* ستون‌های ۲۴ ساعته؛ f ارتفاع (درصد) و col رنگ هر ستون */
const wsCols = (l, f, col, title) =>
  `<div class="wbox"><span class="wsm">${title}</span><div class="wcols" dir="ltr">${l.map((h) => `<i style="height:${f(h)}%;background:${col(h)}"></i>`).join('')}</div><div class="wax" dir="ltr">${[0, 6, 12, 18, 23].map((i) => (l[i] ? `<span>${wsHh(l[i])}</span>` : '')).join('')}</div></div>`;
function wsScale(l, k) {
  const a = l.map((h) => h[k]).filter((v) => v != null),
    lo = Math.min(...a),
    sp = Math.max(...a) - lo || 1;
  return (h) => (h[k] == null ? 0 : (h[k] - lo) / sp);
}
const wsRain = (l) => {
  const mx = Math.max(1, ...l.map((h) => h.mm || 0));
  return wsCols(
    l,
    (h) => (h.mm >= 0.05 ? Math.max(8, (h.mm / mx) * 100) : 3),
    () => 'var(--accent)',
    'بارش ۲۴ ساعت آینده',
  );
};
const WSR = {
  1: (S, x) => {
    const al =
      S.hi[0] >= 40
        ? 'گرمای شدید: بیشینه‌ی امروز ' + tmp(S.hi[0])
        : S.pr[0] >= 1
          ? 'بارش امروز: ' + mm1(S.pr[0]) + ' میلی‌متر'
          : S.wd[0] >= 40
            ? 'باد تند: تا ' + wsv(S.wd[0]) + ' km/h'
            : 'امروز هشداری نیست';
    return `<div class="wbox walert">${al}</div>${wsHrs(x.nx)}`;
  },
  2: (S, x) => wsTiles(wsAll(x.c).slice(0, 4)),
  3: (S, x) => wsHrs(x.nx) + wsTiles(wsAll(x.c).slice(1, 5)),
  4: (S, x) => {
    const k = S.wt || 'tp',
      f = wsScale(x.nx, k);
    return (
      `<div class="chips">${[
        ['tp', 'دما'],
        ['mm', 'بارش'],
        ['ws', 'باد'],
      ]
        .map(
          (t) =>
            `<button type="button" class="chip" data-wt="${t[0]}" aria-pressed="${k === t[0]}">${t[1]}</button>`,
        )
        .join('')}</div>` +
      wsCols(
        x.nx,
        (h) => (k === 'mm' && !h.mm ? 3 : 12 + f(h) * 88),
        () => 'var(--accent)',
        '۲۴ ساعت آینده',
      )
    );
  },
  5: (S, x) =>
    wsHrs(x.nx) +
    wsTiles([
      ['فردا، بیشینه', tmp(S.hi[1])],
      ['فردا، کمینه', tmp(S.lo[1])],
    ]),
  6: (S, x) => {
    const f = wsScale(x.nx, 'tp');
    return (
      wsCols(
        x.nx,
        () => 100,
        (h) => `hsl(${Math.round((1 - f(h)) * 210)},75%,52%)`,
        'تغییر دما در ۲۴ ساعت: آبی خنک‌تر، قرمز گرم‌تر',
      ) + wsHrs(x.nx)
    );
  },
  7: (S, x) => {
    const f = wsScale(x.nx, 'tp');
    return (
      wsCols(
        x.nx,
        (h) => 15 + f(h) * 85,
        () => 'var(--accent)',
        'دمای ۲۴ ساعت آینده',
      ) + wsHrs(x.nx)
    );
  },
  8: (S, x) => wsTiles(wsAll(x.c)),
  9: (S, x) => {
    const h = S.hi[0];
    return `<div class="wbox walert">${h >= 40 ? 'کولر را بغل کن.' : S.pr[0] >= 1 ? 'چتر بردار، آسمان دلش پر است.' : S.wd[0] >= 30 ? 'محکم بایست، باد شوخی ندارد.' : h <= 5 ? 'شال‌گردن یادت نرود.' : 'هوا قابل تحمل است، برو بیرون.'}</div>${wsHrs(x.nx)}`;
  },
  10: (S, x) =>
    wsRain(x.nx) +
    wsTiles([
      ['مجموع ۲۴ ساعت (mm)', mm1(x.nx.reduce((a, h) => a + (h.mm || 0), 0))],
      ['ساعت‌های بارانی', fa(x.nx.filter((h) => h.mm >= 0.1).length)],
    ]),
};
const wsCard = (S, n) => {
  const x = wsCtx(S);
  return `<div class="wcard"><div class="whero"><div><h2>${esc(S.city.name)}</h2><p>${x.cond}</p><p class="wsm">بیشینه ${tmp(S.hi[0])}، کمینه ${tmp(S.lo[0])}</p></div>${icon(hourIcon(x.c))}<div class="wbig">${tmp(x.c.tp)}</div></div>${WSR[n](S, x)}</div>`;
};
export const wsBar = () =>
  `<div class="label">سبک نمایش</div><div class="chips" id="wsbar">${WNAMES.map((t, i) => `<button class="chip" type="button" data-n="${i}" aria-pressed="false">${t}</button>`).join('')}</div>`;
export function wsInit(S, redraw) {
  const bar = $('#wsbar'),
    h = $('#whead'),
    v = $('#wsv');
  if (!bar || !h || !v) return;
  let n = store.get('wstyle', 0);
  S.wt = 'tp';
  const draw = () => {
    bar
      .querySelectorAll('.chip')
      .forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.n === n)));
    wsApply(n);
    h.hidden = !!WSR[n];
    v.hidden = !WSR[n];
    if (WSR[n]) v.innerHTML = wsCard(S, n);
  };
  bar.onclick = (e) => {
    const b = e.target.closest('[data-n]');
    if (!b) return;
    n = +b.dataset.n;
    store.set('wstyle', n);
    draw();
    if (redraw) redraw();
  };
  v.onclick = (e) => {
    const b = e.target.closest('[data-wt]');
    if (b) {
      S.wt = b.dataset.wt;
      draw();
    }
  };
  draw();
}
