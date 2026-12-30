import { esc, fa } from '../core/dom.js';
import { LVC, LVN, durTxt, m0, m1 } from '../marine/route.js';
import { svgChart } from './chart.js';
import { storyboardSvg } from './visuals.js';
import { dayName, dayShort, fHM, shortWhen, whenG } from './format.js';

/* ---------- گزارش Planner ---------- */
const TONE = ['ok', 'warn', 'bad'];

/* جدول‌های مشترک بین گزارش Planner و گزارش سفر */
export function planBlocks(plan) {
  const r = plan.res;
  const row = (n, x) => [
    n,
    { h: shortWhen(x.t) },
    { h: shortWhen(x.eta) },
    m1(x.mh),
    m0(x.mw),
    m0(x.mg),
    { h: LVN[x.lv], c: TONE[x.lv] },
  ];
  return [
    {
      type: 'table',
      cls: 'sm',
      head: [
        '',
        { t: 'حرکت' },
        { t: 'رسیدن' },
        { t: 'موج', s: 'm' },
        { t: 'باد', s: 'kn' },
        { t: 'تندباد', s: 'kn' },
        'وضعیت',
      ],
      rows: [row('بهترین', r.best), ...(r.worst ? [row('بدترین', r.worst)] : [])],
    },
    {
      type: 'table',
      cls: 'sm',
      cap: 'خلاصه‌ی روزانه',
      head: [
        'روز',
        'بهترین ساعت',
        { t: 'موج', s: 'm' },
        { t: 'تندباد', s: 'kn' },
        'بدترین ساعت',
        'ساعتِ داخل حد',
      ],
      rows: r.days.map((d) =>
        d.best
          ? [
              dayShort(new Date(d.k)),
              { h: fHM.format(d.best.t), c: TONE[d.best.lv] },
              m1(d.best.mh),
              m0(d.best.mg),
              { h: fHM.format(d.worst.t), c: TONE[d.worst.lv] },
              fa(d.ok) + ' از ' + fa(d.full),
            ]
          : [dayShort(new Date(d.k)), { h: 'داده‌ی ناقص', cs: 5 }],
      ),
    },
  ];
}

/* نمای ساعتی: هر ردیف یک روز، هر خانه یک ساعتِ حرکت */
function gridSvg(days) {
  const W = 700,
    L = 86,
    cw = (W - L) / 24,
    rh = 18;
  let g = '';
  days.forEach((d, i) => {
    const y = i * (rh + 3);
    g += `<text x="${L - 8}" y="${y + 13}" text-anchor="middle" transform="translate(-34 0)" font-size="11" fill="#59636e" direction="rtl">${dayShort(new Date(d.k))}</text>`;
    d.all.forEach((x) => {
      g += `<rect x="${(L + new Date(x.t).getHours() * cw).toFixed(1)}" y="${y}" width="${(cw - 1.5).toFixed(1)}" height="${rh}" rx="2" fill="${x.miss ? '#bdc1c6' : LVC[x.lv]}"/>`;
    });
  });
  const base = days.length * (rh + 3) + 11;
  [0, 6, 12, 18].forEach((h) => {
    g += `<text x="${L + h * cw + cw / 2}" y="${base}" text-anchor="middle" font-size="10" fill="#59636e">${fa(h)}</text>`;
  });
  return `<svg class="ch" viewBox="0 0 ${W} ${base + 4}" direction="ltr" role="img" aria-label="نمای ساعتی">${g}</svg>`;
}

export function rpPlanner(plan) {
  const { res, pts, lim, speed, hrs, total, from, to, at, hourNote } = plan;
  if (!res.best) return null;
  const a = pts[0],
    z = pts[pts.length - 1],
    range = `${dayName(new Date(from))} تا ${dayName(new Date(to))}`;
  const B = [];
  B.push({
    type: 'callout',
    tone: TONE[res.best.lv],
    title:
      (res.best.lv === 2 ? 'کم‌خطرترین حرکت (همه خارج از حد): ' : 'بهترین حرکت: ') +
      shortWhen(res.best.t) +
      '.',
    t: `رسیدن ${shortWhen(res.best.eta)} • موج تا ${m1(res.best.mh)} m • تندباد تا ${m0(res.best.mg)} kn`,
  });
  if (res.worst)
    B.push({
      type: 'callout',
      tone: TONE[res.worst.lv],
      title:
        (res.worst.lv === 0 ? 'ضعیف‌ترین حرکت (داخل حدود): ' : 'بدترین حرکت: ') +
        shortWhen(res.worst.t) +
        '.',
      t: `موج تا ${m1(res.worst.mh)} m • تندباد تا ${m0(res.worst.mg)} kn`,
    });
  const pair = res.worst ? [res.best, res.worst] : [res.best];
  B.push({
    type: 'fig',
    title: 'مقایسه‌ی تصویری بهترین و بدترین حرکت (بیشینه‌های طول سفر)',
    svg: storyboardSvg(
      pair.map((x, i) => ({
        t: x.t,
        title: (i ? 'بدترین • ' : 'بهترین • ') + dayShort(new Date(x.t)),
        lv: x.lv,
        hs: x.mh,
        ws: x.mw,
        gu: x.mg,
        ad: x.ad,
        note: 'رسیدن ' + fHM.format(x.eta),
      })),
    ),
  });
  const xs = res.list.map((x) => x.t),
    ticks = res.days.map((d) => ({ x: d.k, l: dayShort(new Date(d.k)), color: '#59636e' }));
  const trend = (title, unit, key, l, col) => ({
    type: 'fig',
    title,
    svg: svgChart({
      h: 200,
      xs,
      x0: xs[0],
      x1: xs[xs.length - 1],
      vlines: ticks,
      bands: [
        { y0: l[0], y1: l[1], color: '#e37400', op: 0.13 },
        { y0: l[1], y1: 999, color: '#d93025', op: 0.11, noScale: true },
      ],
      hlines: [{ y: l[1], color: '#d93025', l: 'توقف ' + fa(l[1]) }],
      series: [{ xs, ys: res.list.map((x) => (x.miss ? null : x[key])), color: col, w: 2.4 }],
      xFmt: () => '',
      yFmt: (v) => fa(+v.toFixed(1)),
      yTitle: unit,
      minSpan: 2,
      T: 26,
      label: title,
    }),
  });
  B.push({ type: 'h', t: 'روند شرایط بر حسب ساعت حرکت' });
  B.push(trend('بیشینه‌ی موج سفر (m)', 'm', 'mh', lim.hs, '#1a73e8'));
  B.push(trend('بیشینه‌ی تندباد سفر (kn)', 'kn', 'mg', lim.gu, '#e37400'));
  B.push({ type: 'h', t: 'مقایسه و خلاصه‌ی روزانه' });
  B.push(...planBlocks(plan));
  B.push({ type: 'h', t: 'بازه‌های داخل حدود مجاز' });
  B.push(
    res.runs.length
      ? {
          type: 'bullets',
          items: res.runs.map((r) => shortWhen(r.s) + (r.e > r.s ? ' تا ' + shortWhen(r.e) : '')),
        }
      : { type: 'p', t: 'هیچ ساعتی کاملاً داخل حدود مجاز نیست.' },
  );
  B.push({
    type: 'fig',
    title: 'نمای ساعتی حرکت',
    svg: gridSvg(res.days),
    legend: [
      { c: LVC[0], t: 'مناسب', box: 1 },
      { c: LVC[1], t: 'احتیاط', box: 1 },
      { c: LVC[2], t: 'نامناسب', box: 1 },
      { c: '#bdc1c6', t: 'داده‌ی ناقص', box: 1 },
    ],
  });
  B.push({
    type: 'table',
    cls: 'sm',
    cap: 'حدود مجاز به‌کاررفته',
    head: ['معیار', 'احتیاط از', 'توقف از'],
    rows: [
      ['ارتفاع موج (m)', fa(lim.hs[0]), fa(lim.hs[1])],
      ['باد پایدار (kn)', fa(lim.ws[0]), fa(lim.ws[1])],
      ['تندباد (kn)', fa(lim.gu[0]), fa(lim.gu[1])],
    ],
  });
  if (res.missing)
    B.push({
      type: 'callout',
      tone: 'warn',
      title: 'داده‌ی ناقص:',
      t: `${fa(res.missing)} ساعت حرکت رتبه‌بندی نشد (انتهای افق پیش‌بینی).`,
    });
  B.push({
    type: 'table',
    cls: 'sm sign',
    rowHead: false,
    head: ['تهیه‌کننده', 'ناخدا', 'تأیید عملیات'],
    rows: [['نام و امضا', 'نام و امضا', 'نام و امضا']],
  });
  const text = [
    `AAI Marine — Planner ${a.n} ← ${z.n}`,
    `بازه: ${range} • سرعت ${fa(speed)} kn`,
    `بهترین حرکت: ${shortWhen(res.best.t)} (${LVN[res.best.lv]})`,
    res.worst ? `بدترین حرکت: ${shortWhen(res.worst.t)} (${LVN[res.worst.lv]})` : '',
    'غربالگری بر اساس مدل؛ تصمیم حرکت با ناخدا و پیش‌بینی رسمی دریایی است.',
  ].filter(Boolean);
  return {
    kit: 'marine',
    kitName: 'AAI Marine',
    title: 'برنامه‌ریز حرکت — ' + esc(a.n) + ' ← ' + esc(z.n),
    fileTag: 'Planner ' + a.n + ' ' + z.n,
    sub: range + ' • ' + fa(total.toFixed(1)) + ' مایل • ' + durTxt(hrs),
    meta: [
      ['مبدأ', esc(a.n)],
      ['مقصد', esc(z.n)],
      ['سرعت متوسط', fa(speed) + ' گره'],
      ['ساعت‌های حرکت', hourNote],
      ['دریافت پیش‌بینی', whenG(at)],
      ['منبع داده', 'Open-Meteo'],
    ],
    blocks: B,
    text,
    foot: 'AAI Marine • Open-Meteo.com',
    disclaimer:
      'این گزارش برای برنامه‌ریزی و غربالگری است، نه تصمیم نهایی ناوبری. مسیر بین نقاط خط مستقیم فرض می‌شود و داده‌ی مدل نزدیک ساحل کم‌دقت‌تر است و جزر و مد ندارد. زمان‌ها به وقت دستگاه‌اند.',
  };
}
