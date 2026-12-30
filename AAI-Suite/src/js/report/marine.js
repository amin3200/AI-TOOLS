import { esc, fa } from '../core/dom.js';
import { KT, LVC, LVN, WAVEM, dir8, durTxt, fT, hav, hm, m0, m1 } from '../marine/route.js';
import { svgChart } from './chart.js';
import { coordDms, dayName, fHM, pct1, shortWhen, whenG, whenTxt } from './format.js';
import { seaAspect } from '../marine/planner.js';
import { planBlocks } from './planner.js';
import { gaugesSvg, spread, storyboardSvg } from './visuals.js';
import { brg, brgTxt, levelStrip, routeMapSvg, winStripSvg } from './map.js';
import { MODELS } from '../weather/common.js';

export function rpMarine(S) {
  const { P, G, speed, start, lim, wm, wd, labf, LCMP, plan } = S;
  if (!G || !G.ev) return null;
  const ev = G.ev,
    rows = ev.rows,
    hrs = G.hrs,
    eta = G.eta,
    wins = G.wins || [];
  const lvT = (l) => (ev.miss && l < 2 ? 'داده‌ی ناقص' : LVN[l]);
  const status = ev.miss && ev.lv < 2 ? -1 : ev.lv,
    sTone = status < 0 ? 'warn' : ['ok', 'warn', 'bad'][status];
  const wpRows = P.map((_, i) => rows.find((r) => r.wp === i));
  const legs = [];
  for (let i = 0; i < P.length - 1; i++)
    legs.push({ a: P[i], b: P[i + 1], d: hav(P[i], P[i + 1]), br: brg(P[i], P[i + 1]) });
  const swMax = rows.reduce((a, r) => (r.sw != null && (a == null || r.sw > a.sw) ? r : a), null);
  const share = (l) => {
    let n = 0,
      t = 0;
    for (let i = 1; i < rows.length; i++) {
      const d = rows[i].nm - rows[i - 1].nm;
      t += d;
      if (Math.max(rows[i].lv, rows[i - 1].lv) === l) n += d;
    }
    return t ? n / t : 0;
  };
  const crit = (r) => {
    const a = [];
    if (r.hs != null && r.hs >= lim.hs[0]) a.push(`موج ${m1(r.hs)} m`);
    if (r.ws != null && r.ws >= lim.ws[0]) a.push(`باد ${m0(r.ws)} kn`);
    if (r.gu != null && r.gu >= lim.gu[0]) a.push(`تندباد ${m0(r.gu)} kn`);
    return a.join(' • ');
  };
  const firstBad = rows.find((r) => r.lv === 2),
    firstCau = rows.find((r) => r.lv === 1);
  const B = [];
  const VERDICT = ['داخل حدود مجاز', 'نزدیک به حد — با احتیاط', 'خارج از حدود مجاز'];
  const verdict = status < 0 ? 'داده‌ی ناقص — ارزیابی قطعی نیست' : VERDICT[status];
  const from = P[0],
    to = P[P.length - 1];
  const legOf = (r) => {
    let i = 0;
    rows.forEach((x) => {
      if (x.wp >= 0 && x.nm <= r.nm + 1e-6) i = x.wp;
    });
    return legs[Math.min(i, legs.length - 1)];
  };
  const aspect = (r) => seaAspect(legOf(r).br, r.wdir);
  const where = (r) => (r.wp >= 0 ? esc(P[r.wp].n) : 'مایل ' + m0(r.nm));
  B.push({
    type: 'callout',
    tone: sTone,
    title: 'نتیجه: ' + verdict + '.',
    t: firstBad
      ? `نخستین عبور از حد توقف: مایل ${m0(firstBad.nm)}، ساعت ${fHM.format(firstBad.t)} (${crit(firstBad)}).`
      : firstCau
        ? `نخستین عبور از حد احتیاط: مایل ${m0(firstCau.nm)}، ساعت ${fHM.format(firstCau.t)} (${crit(firstCau)}).`
        : ev.miss
          ? 'در بخش‌های دارای داده، حدی رد نشده است.'
          : 'در طول مسیر هیچ حدی رد نشده است.',
  });
  B.push({
    type: 'kpis',
    cols: 4,
    items: [
      { l: 'حرکت (ETD)', v: fHM.format(start), s: dayName(new Date(start)) },
      { l: 'رسیدن (ETA)', v: fHM.format(eta), s: dayName(new Date(eta)) },
      { l: 'مدت سفر', v: hm(hrs), s: 'با سرعت ' + fa(speed) + ' گره', tone: 'info' },
      {
        l: 'مسافت',
        v: fa(G.total.toFixed(1)) + ' nm',
        s: fa((G.total * KT).toFixed(0)) + ' کیلومتر',
        tone: 'info',
      },
    ],
  });
  /* شرایط در برابر حدود */
  B.push({
    type: 'fig',
    title: 'بیشینه‌ی سفر روی حدود مجاز',
    svg: gaugesSvg([
      { label: 'ارتفاع موج', unit: 'متر', v: ev.maxHs && ev.maxHs.hs, lim: lim.hs, fmt: m1 },
      { label: 'باد پایدار', unit: 'گره', v: ev.maxWs && ev.maxWs.ws, lim: lim.ws, fmt: m0 },
      { label: 'تندباد', unit: 'گره', v: ev.maxGu && ev.maxGu.gu, lim: lim.gu, fmt: m0 },
    ]),
  });
  B.push({ type: 'h', t: 'شرایط در برابر حدود مجاز' });
  const crits = [
    ['ارتفاع موج (m)', ev.maxHs, 'hs', lim.hs, m1],
    ['باد پایدار (kn)', ev.maxWs, 'ws', lim.ws, m0],
    ['تندباد (kn)', ev.maxGu, 'gu', lim.gu, m0],
  ];
  B.push({
    type: 'table',
    cls: 'sm',
    head: [
      'معیار',
      { t: 'بیشینه در سفر' },
      { t: 'محل و ساعت' },
      { t: 'احتیاط از' },
      { t: 'توقف از' },
      { t: 'فاصله تا توقف' },
      'وضعیت',
    ],
    rows: crits.map(([n, r, k, l, f]) => {
      if (!r) return [n, '—', '—', fa(l[0]), fa(l[1]), '—', { h: 'بدون داده', c: 'nod' }];
      const v = r[k],
        lv = v >= l[1] ? 2 : v >= l[0] ? 1 : 0,
        d = l[1] - v;
      return [
        n,
        { h: `<b>${f(v)}</b>` },
        { h: `${where(r)} • ${fHM.format(r.t)}` },
        fa(l[0]),
        fa(l[1]),
        d > 0 ? f(d) : 'رد شده ' + f(-d),
        { h: LVN[lv], c: ['ok', 'warn', 'bad'][lv] },
      ];
    }),
    note:
      (swMax ? `swell تا ${m1(swMax.sw)} متر (${where(swMax)}). ` : '') +
      `سهم مسافت: مناسب ${pct1(share(0))}، احتیاط ${pct1(share(1))}، نامناسب ${pct1(share(2))}.`,
  });
  /* برنامه‌ی سفر */
  B.push({
    type: 'h',
    t: 'برنامه‌ی سفر',
    s: 'شرایط در هر نقطه و در ساعت رسیدن شناور به آن؛ جهت موج نسبت به راه شناور',
  });
  const stops = [],
    stepH = Math.max(1, Math.ceil(hrs / 7));
  let lastT = -Infinity;
  rows.forEach((r, i) => {
    if (r.wp >= 0 || i === rows.length - 1 || r.t - lastT >= stepH * 36e5) {
      stops.push(r);
      lastT = r.t;
    }
  });
  B.push({
    type: 'fig',
    svg: storyboardSvg(
      spread(stops, 6).map((r) => ({
        t: r.t,
        title: r.wp >= 0 ? esc(P[r.wp].n) : 'مایل ' + m0(r.nm),
        lv: r.lv,
        hs: r.hs,
        ws: r.ws,
        gu: r.gu,
        ad: r.ad,
        note: aspect(r) ? 'موج ' + aspect(r) : '',
      })),
    ),
    cap: 'ترتیب از راست به چپ. فلش جهت حرکت باد را نشان می‌دهد و بلندی موجِ ترسیمی متناسب با ارتفاع موج است.',
  });
  B.push({
    type: 'table',
    cls: 'sm',
    head: [
      'ساعت',
      'محل',
      { t: 'مایل' },
      { t: 'راه', s: 'درجه‌ی حقیقی' },
      { t: 'باد', s: 'kn' },
      { t: 'تندباد', s: 'kn' },
      { t: 'موج', s: 'm' },
      { t: 'وضع دریا' },
      'وضعیت',
    ],
    rows: stops.map((r) => [
      fHM.format(r.t),
      { h: r.wp >= 0 ? `<b>${labf(r.wp)}</b> ${esc(P[r.wp].n)}` : 'در راه' },
      m0(r.nm),
      brgTxt(legOf(r).br),
      m0(r.ws) + ' ' + dir8(r.ad),
      m0(r.gu),
      m1(r.hs) + ' ' + dir8(r.wdir),
      aspect(r) || '—',
      { h: lvT(r.lv), c: r.lv < 0 ? 'nod' : ['ok', 'warn', 'bad'][r.lv] },
    ]),
  });
  if (plan && plan.res.best) {
    B.push({
      type: 'h',
      t: 'زمان‌بندی جایگزین (Planner)',
      s: `حرکت‌های ${dayName(new Date(plan.from))} تا ${dayName(new Date(plan.to))} • ${plan.hourNote}`,
    });
    B.push(...planBlocks(plan));
  } else {
    B.push({
      type: 'h',
      t: 'بهترین زمان حرکت',
      s: 'ارزیابی همین مسیر برای حرکت در هر ۳ ساعت از ۷۲ ساعت آینده؛ کادر تیره = زمان انتخابی',
    });
    if (wins.length) {
      B.push({
        type: 'fig',
        svg: winStripSvg(wins, start),
        legend: [
          { c: LVC[0], t: 'مناسب', box: 1 },
          { c: LVC[1], t: 'احتیاط', box: 1 },
          { c: LVC[2], t: 'نامناسب', box: 1 },
          { c: '#bdc1c6', t: 'داده‌ی ناقص', box: 1 },
        ],
      });
      const good = wins.filter((w) => w.lv === 0),
        runs = [];
      let cur = null;
      wins.forEach((w) => {
        if (w.lv === 0) {
          if (cur && w.t - cur.e <= 3 * 36e5 + 1) cur.e = w.t;
          else {
            cur = { s: w.t, e: w.t };
            runs.push(cur);
          }
        } else cur = null;
      });
      B.push(
        good.length
          ? {
              type: 'callout',
              tone: 'ok',
              title: 'زمان‌های مناسب:',
              t: runs
                .slice(0, 6)
                .map((r) => `${whenTxt(r.s)}${r.e > r.s ? ' تا ' + whenTxt(r.e) : ''}`)
                .join(' • '),
            }
          : {
              type: 'callout',
              tone: 'bad',
              title: 'در ۷۲ ساعت آینده هیچ زمان کاملاً مناسبی نیست.',
              t: 'زمان‌های «احتیاط» را بررسی کنید یا حدها را متناسب با شناور تنظیم کنید.',
            },
      );
      const rk = wins
        .filter((w) => w.lv >= 0 && w.t >= Date.now() - 36e5)
        .sort((a, b) => a.lv - b.lv || (a.mh || 0) - (b.mh || 0) || (a.mg || 0) - (b.mg || 0))
        .slice(0, 5);
      B.push({
        type: 'table',
        cap: 'پنج زمان برتر برای حرکت',
        cls: 'sm',
        head: [
          'زمان حرکت',
          'وضعیت',
          { t: 'بیشینه‌ی موج', s: 'm' },
          { t: 'بیشینه‌ی تندباد', s: 'kn' },
        ],
        rows: rk.map((w) => [
          { h: whenTxt(w.t) },
          { h: lvT(w.lv), c: ['ok', 'warn', 'bad'][w.lv] },
          w.mh == null ? '—' : m1(w.mh),
          w.mg == null ? '—' : m0(w.mg),
        ]),
      });
    }
  }
  B.push({
    type: 'table',
    cls: 'sm sign',
    rowHead: false,
    head: ['تهیه‌کننده', 'ناخدا', 'تأیید عملیات'],
    rows: [['نام و امضا', 'نام و امضا', 'نام و امضا']],
  });
  B.push({ type: 'pb' });
  B.push({
    type: 'h',
    t: 'پیوست: نقشه‌ی مسیر',
    s: 'رنگ مسیر = وضعیت در همان نقطه و زمانی که شناور به آن می‌رسد؛ عدد زیر نام هر نقطه ساعت رسیدن است.',
  });
  B.push({
    type: 'fig',
    svg: routeMapSvg(
      P,
      rows,
      labf,
      wpRows.map((r) => (r ? fHM.format(r.t) : '')),
    ),
    legend: [
      { c: LVC[0], t: 'مناسب' },
      { c: LVC[1], t: 'احتیاط' },
      { c: LVC[2], t: 'نامناسب' },
      { c: '#80868b', t: 'داده ندارد' },
    ],
    cap: 'نقشه شماتیک است و ساحل و عمق‌ها را نشان نمی‌دهد. خشکی و جزایر را با نقاط میانی دور بزنید.',
  });
  B.push({
    type: 'fig',
    title: 'وضعیت در طول مسیر (مایل دریایی)',
    svg: levelStrip(
      rows,
      G.total,
      rows.filter((r) => r.wp >= 0).map((r) => ({ nm: r.nm, l: labf(r.wp) })),
    ),
    legend: [
      { c: LVC[0], t: 'مناسب', box: 1 },
      { c: LVC[1], t: 'احتیاط', box: 1 },
      { c: LVC[2], t: 'نامناسب', box: 1 },
    ],
  });
  /* نمودارها */
  const xs = rows.map((r) => r.nm),
    wpl = rows.filter((r) => r.wp >= 0).map((r) => ({ x: r.nm, l: labf(r.wp), color: '#59636e' }));
  B.push({ type: 'h', t: 'موج و باد در طول مسیر' });
  B.push({
    type: 'fig',
    title: 'ارتفاع موج (m)',
    svg: svgChart({
      h: 225,
      xs,
      x0: 0,
      x1: G.total,
      vlines: wpl,
      bands: [
        { y0: lim.hs[0], y1: lim.hs[1], color: '#e37400', op: 0.13 },
        { y0: lim.hs[1], y1: 99, color: '#d93025', op: 0.11, noScale: true },
      ],
      hlines: [
        { y: lim.hs[0], color: '#e37400', l: 'احتیاط ' + fa(lim.hs[0]) },
        { y: lim.hs[1], color: '#d93025', l: 'توقف ' + fa(lim.hs[1]) },
      ],
      series: [
        { xs, ys: rows.map((r) => r.hs), color: '#1a73e8', ann: true, w: 2.4 },
        { xs, ys: rows.map((r) => r.sw), color: '#9334e6', dash: true, w: 1.8 },
      ],
      yFmt: (v) => fa(+v.toFixed(1)),
      xTitle: 'nm',
      yTitle: 'm',
      minSpan: 2,
      T: 26,
      label: 'نمودار موج',
    }),
    legend: [
      { c: '#1a73e8', t: 'ارتفاع موج' },
      { c: '#9334e6', t: 'swell', dash: 1 },
    ],
  });
  B.push({
    type: 'fig',
    title: 'باد و تندباد (kn)',
    svg: svgChart({
      h: 225,
      xs,
      x0: 0,
      x1: G.total,
      vlines: wpl,
      bands: [
        { y0: lim.gu[0], y1: lim.gu[1], color: '#e37400', op: 0.13 },
        { y0: lim.gu[1], y1: 999, color: '#d93025', op: 0.11, noScale: true },
      ],
      hlines: [
        { y: lim.gu[0], color: '#e37400', l: 'احتیاط تندباد ' + fa(lim.gu[0]) },
        { y: lim.gu[1], color: '#d93025', l: 'توقف ' + fa(lim.gu[1]) },
      ],
      series: [
        { xs, ys: rows.map((r) => r.ws), color: '#188038', w: 2.2 },
        { xs, ys: rows.map((r) => r.gu), color: '#e37400', dash: true, ann: true, w: 2.2 },
      ],
      yFmt: (v) => fa(Math.round(v)),
      xTitle: 'nm',
      yTitle: 'kn',
      minSpan: 10,
      T: 26,
      label: 'نمودار باد',
    }),
    legend: [
      { c: '#188038', t: 'باد پایدار' },
      { c: '#e37400', t: 'تندباد', dash: 1 },
    ],
  });
  B.push({ type: 'h', t: 'مختصات نقاط و پاها' });
  let cum = 0;
  B.push({
    type: 'table',
    cls: 'sm',
    head: [
      'نقطه',
      { t: 'مختصات', c: 'l' },
      { t: 'راه پا', s: 'درجه‌ی حقیقی' },
      { t: 'طول پا', s: 'nm' },
      { t: 'تجمعی', s: 'nm' },
    ],
    rows: P.map((p, i) => {
      const lg = legs[i],
        cl = i > 0 ? (cum += legs[i - 1].d) : 0;
      return [
        { h: `<b>${labf(i)}</b> ${esc(p.n)}` },
        { h: coordDms(p.lat, p.lon), c: 'l' },
        lg ? brgTxt(lg.br) : '—',
        lg ? m1(lg.d) : '—',
        fa(cl.toFixed(1)),
      ];
    }),
  });
  B.push({ type: 'h', t: 'جدول کامل مسیر' });
  B.push({
    type: 'table',
    cls: 'xs',
    head: [
      { t: 'مایل', s: 'نقطه' },
      'زمان رسیدن',
      { t: 'باد', s: 'kn' },
      { t: 'تندباد', s: 'kn' },
      { t: 'موج', s: 'm' },
      { t: 'دوره', s: 's' },
      { t: 'swell', s: 'm' },
      { t: 'جریان', s: 'kn' },
    ],
    rows: rows.map((r, k) => ({
      cls: r.lv < 0 ? 'nod' : ['ok', 'warn', 'bad'][r.lv],
      c: [
        {
          h:
            m0(r.nm) +
            (r.wp >= 0 ? `<small>${labf(r.wp)} ${esc(P[r.wp].n)}</small>` : '') +
            (G.snap && G.snap[k] != null && G.snap[k] > 20
              ? '<small style="color:#d93025">⚠ دور از دریا</small>'
              : ''),
        },
        fT.format(r.t),
        m0(r.ws) + ' ' + dir8(r.ad),
        m0(r.gu),
        m1(r.hs) + ' ' + dir8(r.wdir),
        m0(r.tp),
        m1(r.sw),
        r.cu == null ? '—' : m1(r.cu) + ' ' + dir8(r.cd),
      ],
    })),
  });
  /* پارامترها و حدها */
  B.push({ type: 'h', t: 'پارامترها و حدهای مجاز' });
  const wmN = (WAVEM.find((x) => x[0] === (wm || 'best_match')) || WAVEM[0])[1],
    wdN = (MODELS.find((x) => x[0] === (wd || 'best_match')) || MODELS[0])[2];
  B.push({
    type: 'table',
    cls: 'sm',
    head: ['معیار', { t: 'احتیاط از' }, { t: 'توقف از' }],
    rows: [
      ['ارتفاع موج (m)', fa(lim.hs[0]), fa(lim.hs[1])],
      ['باد پایدار (kn)', fa(lim.ws[0]), fa(lim.ws[1])],
      ['تندباد (kn)', fa(lim.gu[0]), fa(lim.gu[1])],
    ],
    note:
      'مدل موج: ' +
      esc(wmN) +
      ' • مدل باد: ' +
      esc(wdN) +
      (G.fbm || G.fbw ? ' • مدل انتخابی پاسخ نداد و حالت خودکار به کار رفت.' : ''),
  });
  const warns = [];
  G.samples.forEach((s, k) => {
    if (G.snap && G.snap[k] != null && G.snap[k] > 20)
      warns.push(`${s.wp >= 0 ? esc(P[s.wp].n) : 'مایل ' + m0(s.nm)} (${m0(G.snap[k])} km)`);
  });
  if (warns.length)
    B.push({
      type: 'callout',
      tone: 'warn',
      title: 'هشدار اعتبار داده:',
      t:
        'این نقاط بیش از ۲۰ کیلومتر از نزدیک‌ترین سلول دریایی مدل فاصله دارند و قابل اتکا نیستند: ' +
        warns.join('، ') +
        '.',
    });
  if (ev.miss)
    B.push({
      type: 'callout',
      tone: 'warn',
      title: 'داده‌ی ناقص:',
      t: 'برای بخشی از مسیر یا زمان، داده‌ای در دسترس نیست (خارج از افق ۷ تا ۸ روزه‌ی مدل یا نقطه‌ی روی خشکی).',
    });
  if (LCMP) {
    B.push({
      type: 'h',
      t: 'مقایسه‌ی مدل‌ها برای «' + esc(LCMP.name) + '»',
      s: 'بیشینه در ۴۸ ساعت بعد از زمان حرکت',
    });
    B.push({
      type: 'table',
      cls: 'sm',
      head: ['مدل موج', { t: 'بیشینه', s: 'm' }, { t: 'میانگین', s: 'm' }],
      rows: LCMP.rowW.map((r) => [esc(r[0]), r[1] ? m1(r[1].mx) : '—', r[1] ? m1(r[1].av) : '—']),
      note: LCMP.cw,
    });
    B.push({
      type: 'table',
      cls: 'sm',
      head: ['مدل باد', { t: 'بیشینه‌ی باد', s: 'kn' }, { t: 'بیشینه‌ی تندباد', s: 'kn' }],
      rows: LCMP.rowD.map((r) => [esc(r[0]), r[1] ? m0(r[1].mx) : '—', r[2] ? m0(r[2].mx) : '—']),
      note: LCMP.cg,
    });
  }
  const pos = (p) => p.lat.toFixed(4) + ', ' + p.lon.toFixed(4);
  const tx = [
    `AAI Marine — برنامه‌ی سفر ${from.n} ← ${to.n}`,
    `نتیجه: ${verdict}`,
    `ETD: ${shortWhen(start)}`,
    `ETA: ${shortWhen(eta)}`,
    `مسافت ${fa(G.total.toFixed(1))} nm • مدت ${hm(hrs)} • سرعت ${fa(speed)} kn`,
    `بیشینه: موج ${m1(ev.maxHs && ev.maxHs.hs)} m • باد ${m0(ev.maxWs && ev.maxWs.ws)} kn • تندباد ${m0(ev.maxGu && ev.maxGu.gu)} kn`,
    `حد توقف: موج ${fa(lim.hs[1])} m • باد ${fa(lim.ws[1])} kn • تندباد ${fa(lim.gu[1])} kn`,
    plan && plan.res.best
      ? `بهترین حرکت در بازه: ${shortWhen(plan.res.best.t)} (${LVN[plan.res.best.lv]})`
      : '',
    `مبدأ: ${pos(from)}`,
    `مقصد: ${pos(to)}`,
    `پیش‌بینی دریافت‌شده: ${shortWhen(G.at)} (Open-Meteo)`,
    'غربالگری بر اساس مدل؛ تصمیم حرکت با ناخدا و پیش‌بینی رسمی دریایی است.',
  ].filter(Boolean);
  return {
    kit: 'marine',
    kitName: 'AAI Marine',
    title: 'برنامه‌ی سفر دریایی — ' + esc(P[0].n) + ' ← ' + esc(P[P.length - 1].n),
    fileTag: P[0].n + ' ' + P[P.length - 1].n,
    sub: fa(G.total.toFixed(1)) + ' مایل دریایی • ' + durTxt(hrs),
    meta: [
      ['مبدأ', esc(P[0].n)],
      ['مقصد', esc(P[P.length - 1].n)],
      ['نقاط مسیر', fa(P.length)],
      ['زمان حرکت', whenG(start)],
      ['زمان رسیدن', whenG(eta)],
      ['سرعت متوسط', fa(speed) + ' گره'],
      ['مدل موج', esc(wmN)],
      ['مدل باد', esc(wdN)],
      ['دریافت پیش‌بینی', shortWhen(G.at)],
      ['منبع داده', 'Open-Meteo Marine'],
    ],
    blocks: B,
    text: tx,
    foot: 'AAI Marine • Open-Meteo.com',
    disclaimer:
      'این گزارش برای برنامه‌ریزی و غربالگری است، نه تصمیم نهایی ناوبری. مسیر بین نقاط خط مستقیم فرض می‌شود و خشکی و جزیره را خودتان باید با نقاط میانی دور بزنید. داده‌ی مدل (موج و باد) در نزدیکی ساحل و بندر کم‌دقت‌تر است و جزر و مد در آن نیست. برای تصمیم حرکت، پیش‌بینی رسمی دریایی و دستور ناخدا یا مسئول ایمنی معتبر است. زمان‌ها به وقت دستگاه شما نمایش داده شده‌اند.',
  };
}
