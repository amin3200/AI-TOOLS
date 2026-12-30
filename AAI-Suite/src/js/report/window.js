import { esc, fa } from '../core/dom.js';
import { WAVEM, m0, m1 } from '../marine/route.js';
import { legendHtml } from './chart.js';
import { coordDms, coordTxt, nz, p2, pct1 } from './format.js';
import { hmTable } from './weather.js';
import { MODELS } from '../weather/common.js';
import { CRIT, critLv } from '../window/data.js';

/* ---------- AAI Window ---------- */
export function rpWindow(S) {
  const { W, D, recs, lvl, act, dropped, runs, good, OPSX, fav, inWin } = S;
  if (!D || !recs.length) return null;
  const op = OPSX[W.op],
    allow = W.strict;
  const fD = new Intl.DateTimeFormat('fa-IR', { weekday: 'short', day: 'numeric', month: 'short' }),
    fH = (ms) => fa(p2(new Date(ms).getHours())) + ':۰۰';
  const when = (ms) => fD.format(ms) + ' ' + fH(ms);
  const dayKey = (ms) => {
    const d = new Date(ms);
    return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
  };
  const days = [];
  recs.forEach((r, i) => {
    const k = dayKey(r.ms);
    let d = days[days.length - 1];
    if (!d || d.k !== k) {
      d = { k, lab: fD.format(r.ms), ms: r.ms, idx: [], hrs: [] };
      days.push(d);
    }
    d.idx.push(i);
    d.hrs[new Date(r.ms).getHours()] = i;
  });
  const cnt = (l) => lvl.filter((x) => x.lv === l).length,
    tot = recs.length;
  const okHours = lvl.filter((x) => x.lv >= 0 && x.lv <= allow).length;
  const longest = runs.reduce((a, r) => (!a || r.n > a.n ? r : a), null);
  const B = [];
  const first = good[0];
  B.push(
    first
      ? {
          type: 'callout',
          tone: 'ok',
          title: 'پنجره‌ی مناسب وجود دارد.',
          t: `نخستین بازه: ${when(recs[first.s].ms)} تا ${when(recs[first.e - 1].ms + 36e5)} (${fa(first.n)} ساعت${first.worst === 1 ? '، با شرایط احتیاط' : ''}). در مجموع ${fa(good.length)} پنجره‌ی حداقل ${fa(W.dur)} ساعته در ۷ روز آینده هست.`,
        }
      : {
          type: 'callout',
          tone: 'bad',
          title: 'پنجره‌ای پیدا نشد.',
          t:
            (longest
              ? `طولانی‌ترین بازه‌ی مجاز ${fa(longest.n)} ساعت است (${when(recs[longest.s].ms)})، کمتر از ${fa(W.dur)} ساعت لازم.`
              : 'در ۷ روز آینده هیچ ساعتی با این حدها مجاز نیست.') +
            ' حدها یا طول پنجره را تغییر دهید یا «مناسب و احتیاط» را انتخاب کنید.',
        },
  );
  B.push({
    type: 'kpis',
    items: [
      { l: 'نوع کار', v: esc(op.n) },
      {
        l: 'پنجره‌ی مناسب',
        v: fa(good.length),
        s: 'حداقل ' + fa(W.dur) + ' ساعت پیوسته',
        tone: good.length ? 'ok' : 'bad',
      },
      { l: 'ساعت مجاز', v: fa(okHours) + ' از ' + fa(tot), s: pct1(okHours / tot), tone: 'info' },
      {
        l: 'طولانی‌ترین بازه‌ی مجاز',
        v: longest ? fa(longest.n) + ' ساعت' : '—',
        s: longest ? when(recs[longest.s].ms) : '',
      },
      { l: 'ساعت مناسب', v: fa(cnt(0)), tone: 'ok' },
      { l: 'ساعت احتیاط', v: fa(cnt(1)), tone: 'warn' },
      { l: 'ساعت نامناسب', v: fa(cnt(2)), tone: 'bad' },
      {
        l: 'داده‌ی ناقص',
        v: fa(cnt(-1)),
        s: cnt(-1) ? 'در تصمیم نامطمئن' : '',
        tone: cnt(-1) ? 'warn' : '',
      },
    ],
  });
  if (good.length) {
    B.push({ type: 'h', t: 'پنجره‌های مناسب' });
    B.push({
      type: 'table',
      head: ['شروع', 'پایان', { t: 'مدت', s: 'ساعت' }, 'وضعیت'],
      rows: good
        .slice(0, 12)
        .map((r) => [
          { h: when(recs[r.s].ms) },
          { h: when(recs[r.e - 1].ms + 36e5) },
          fa(r.n),
          { h: r.worst === 1 ? 'احتیاط' : 'مناسب', c: r.worst === 1 ? 'warn' : 'ok' },
        ]),
      note: good.length > 12 ? 'فقط ۱۲ پنجره‌ی نخست نمایش داده شده است.' : '',
    });
  }
  /* نقشه‌ی گرمایی */
  B.push({
    type: 'h',
    t: '۷ روز آینده، ساعت‌به‌ساعت',
    s: 'کادر تیره = ساعت‌های داخل پنجره‌ی مناسب',
  });
  const HC = ['#34a853', '#fbbc04', '#ea4335'],
    hrows = days.map((d) => ({ lab: d.lab, hrs: d.hrs }));
  B.push({
    type: 'html',
    h:
      hmTable(hrows, (i, r, h) => {
        if (i == null) return { bg: '#fff' };
        const l = lvl[i].lv;
        return { bg: l < 0 ? '#bdc1c6' : HC[l], cls: inWin && inWin.has(i) ? 'w' : '' };
      }) +
      legendHtml([
        { c: HC[0], t: 'مناسب', box: 1 },
        { c: HC[1], t: 'احتیاط', box: 1 },
        { c: HC[2], t: 'نامناسب', box: 1 },
        { c: '#bdc1c6', t: 'داده ندارد', box: 1 },
      ]),
  });
  /* خلاصه‌ی روزانه */
  const mxOf = (d, k) => {
    const v = d.idx.map((i) => recs[i][k]).filter(nz);
    return v.length ? Math.max(...v) : null;
  };
  B.push({ type: 'h', t: 'خلاصه‌ی روزانه' });
  B.push({
    type: 'table',
    cls: 'sm',
    head: [
      'روز',
      { t: 'مناسب', s: 'ساعت' },
      { t: 'احتیاط', s: 'ساعت' },
      { t: 'نامناسب', s: 'ساعت' },
      { t: 'بیشینه‌ی موج', s: 'm' },
      { t: 'بیشینه‌ی باد', s: 'kn' },
      { t: 'بیشینه‌ی تندباد', s: 'kn' },
      { t: 'طولانی‌ترین بازه‌ی مجاز', s: 'ساعت' },
    ],
    rows: days.map((d) => {
      const ls = d.idx.map((i) => lvl[i].lv);
      let best = 0,
        run = 0;
      ls.forEach((l) => {
        if (l >= 0 && l <= allow) {
          run++;
          best = Math.max(best, run);
        } else run = 0;
      });
      const hs = mxOf(d, 'hs'),
        ws = mxOf(d, 'ws'),
        gu = mxOf(d, 'gu');
      const cl = (v, k) => {
        if (v == null) return '';
        const c = act.find((x) => x.k === k);
        return c ? ['', 'warn', 'bad'][critLv(k, v, c.lim)] || '' : '';
      };
      return [
        d.lab,
        { h: fa(ls.filter((l) => l === 0).length), c: '' },
        { h: fa(ls.filter((l) => l === 1).length), c: ls.some((l) => l === 1) ? 'warn' : '' },
        { h: fa(ls.filter((l) => l === 2).length), c: ls.some((l) => l === 2) ? 'bad' : '' },
        { h: hs == null ? '—' : m1(hs), c: cl(hs, 'hs') },
        { h: ws == null ? '—' : m0(ws), c: cl(ws, 'ws') },
        { h: gu == null ? '—' : m0(gu), c: cl(gu, 'gu') },
        fa(best),
      ];
    }),
  });
  /* عوامل محدودکننده */
  const lim = act.map((c) => {
    let a = 0,
      b = 0;
    lvl.forEach((x) =>
      x.why.forEach(([cc, l]) => {
        if (cc.k === c.k) {
          if (l === 2) b++;
          else if (l === 1) a++;
        }
      }),
    );
    return { c, a, b };
  });
  B.push({
    type: 'h',
    t: 'کدام شرط محدودکننده است؟',
    s: 'تعداد ساعت‌هایی که هر معیار به‌تنهایی از حد احتیاط یا توقف گذشته است',
  });
  B.push({
    type: 'table',
    head: [
      'معیار',
      { t: 'احتیاط از' },
      { t: 'توقف از' },
      { t: 'ساعت در احتیاط' },
      { t: 'ساعت در توقف' },
    ],
    rows: lim
      .map(({ c, a, b }) => {
        const d = CRIT[c.k],
          flag = d.d === 'flag';
        return [
          { h: esc(d.n) + (d.u ? ` <small style="color:#59636e">(${d.u})</small>` : '') },
          { h: flag ? '—' : fa(c.lim[0]) },
          { h: flag ? 'وجود = توقف' : fa(c.lim[1]) },
          { h: fa(a), c: a ? 'warn' : '' },
          { h: fa(b), c: b ? 'bad' : '' },
        ];
      })
      .concat(
        dropped.map((c) => [
          { h: esc(CRIT[c.k].n) },
          {
            h: 'داده‌ی این معیار برای این نقطه یا مدل موجود نیست و در تصمیم حساب نشد',
            cs: 4,
            c: 'nod',
          },
        ]),
      ),
    note: 'ساعتی که چند معیار را هم‌زمان رد کند، در ردیف هر کدام شمرده می‌شود.',
  });
  /* پارامترها */
  const wmN = (WAVEM.find((x) => x[0] === W.wm) || WAVEM[0])[1],
    wdN = (MODELS.find((x) => x[0] === W.wd) || MODELS[0])[2];
  B.push({ type: 'h', t: 'پارامترهای محاسبه' });
  B.push({
    type: 'table',
    cls: 'sm',
    rowHead: true,
    head: ['پارامتر', 'مقدار'],
    rows: [
      ['نوع کار', esc(op.n)],
      ['مکان', esc(fav.n) + ' — ' + coordDms(fav.lat, fav.lon)],
      ['حداقل طول پنجره', fa(W.dur) + ' ساعت'],
      ['سخت‌گیری', W.strict ? 'مناسب و احتیاط' : 'فقط مناسب'],
      ['مدل موج', esc(wmN)],
      ['مدل باد', esc(wdN)],
    ].map((r) => [{ h: r[0] }, { h: r[1], c: 'l' }]),
  });
  if (D.fbm || D.fbw)
    B.push({
      type: 'callout',
      tone: 'warn',
      t: `مدل ${D.fbm ? 'موج' : ''}${D.fbm && D.fbw ? ' و ' : ''}${D.fbw ? 'باد' : ''} انتخابی پاسخ نداد؛ از حالت خودکار استفاده شد.`,
    });
  const tx = [
    `AAI Window — ${op.n} • ${fav.n}`,
    first
      ? `نخستین پنجره: ${when(recs[first.s].ms)} تا ${when(recs[first.e - 1].ms + 36e5)} (${fa(first.n)} ساعت)`
      : 'پنجره‌ای پیدا نشد',
    `ساعت مناسب ${fa(cnt(0))} • احتیاط ${fa(cnt(1))} • نامناسب ${fa(cnt(2))} از ${fa(tot)} ساعت`,
    'Data: Open-Meteo.com',
  ];
  return {
    kit: 'window',
    kitName: 'AAI Window',
    title: 'گزارش پنجره‌ی عملیات — ' + esc(op.n),
    fileTag: op.n + ' ' + fav.n,
    sub: esc(fav.n) + ' • ۷ روز آینده',
    meta: [
      ['نوع کار', esc(op.n)],
      ['مکان', esc(fav.n)],
      ['مختصات', coordTxt(fav.lat, fav.lon)],
      ['حداقل طول پنجره', fa(W.dur) + ' ساعت'],
      ['سخت‌گیری', W.strict ? 'مناسب و احتیاط' : 'فقط مناسب'],
      ['منبع داده', 'Open-Meteo Marine'],
    ],
    blocks: B,
    text: tx,
    foot: 'AAI Window • Open-Meteo.com',
    disclaimer:
      'این گزارش برای برنامه‌ریزی است و تصمیم نهایی اجرای عملیات نیست. حدها پیش‌فرض عمومی‌اند (یا همان‌هایی که شما تنظیم کرده‌اید) و باید با رویه‌ی رسمی کار تطبیق داده شوند. پیش‌بینی برای یک نقطه است و به مکان دقیق و نوع شناور بستگی دارد. تصمیم اجرا با مسئول عملیات، ناخدا و HSE است. پیش‌بینی موج نزدیک ساحل و بندر کم‌دقت‌تر است.',
  };
}
