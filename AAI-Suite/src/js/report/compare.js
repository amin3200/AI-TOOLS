import { esc, fa } from '../core/dom.js';
import { svgChart } from './chart.js';
import { avg, coordTxt, dayAb, fDayNum, ltr, pct1 } from './format.js';
import { SRC_COL } from './weather.js';
import { notesForReport } from '../ui/notes.js';
import { SOURCES, fDm, fWd, mm1, noonOf, tmp } from '../weather/common.js';

/* ---------- مقایسه ---------- */
export function rpCompare(S) {
  const { city, sel, cache, dates, evRes, lead } = S;
  if (!dates.length) return null;
  const cols = sel.map((s) => SOURCES.find((x) => x[0] === s)),
    valid = cols.filter((c) => cache[c[0]] && !cache[c[0]].err),
    failed = cols.filter((c) => !cache[c[0]] || cache[c[0]].err);
  if (!valid.length) return null;
  const dn = (i) => (i === 0 ? 'امروز' : fWd.format(noonOf(dates[i]))),
    n = dates.length;
  const get = (c, key, i) => {
    const o = cache[c[0]];
    return o && !o.err ? o[key][i] : null;
  };
  const stat = (key, i) => {
    const v = valid
      .map((c) => get(c, key, i))
      .filter((x) => x != null)
      .sort((a, b) => a - b);
    return {
      v,
      med: v.length ? v[Math.floor((v.length - 1) / 2)] : null,
      sp: v.length > 1 ? v[v.length - 1] - v[0] : null,
    };
  };
  const lvlT = (sp) => (sp == null ? null : sp <= 1.5 ? 0 : sp <= 3 ? 1 : 2);
  const verdict = (i) => {
    const st = stat('r', i);
    if (st.v.length < 2) return null;
    const wet = st.v.filter((x) => x >= 1).length;
    if (wet > 0 && wet < st.v.length)
      return {
        lv: 2,
        t: `اختلاف خشک/بارانی (${fa(wet)} از ${fa(st.v.length)} منبع باران می‌گویند)`,
      };
    return { lv: st.sp >= 3 ? 1 : 0, t: wet ? 'همه باران می‌گویند' : 'همه خشک می‌گویند' };
  };
  const LVT = ['اطمینان بالا', 'اطمینان متوسط', 'اطمینان پایین'],
    LVC = ['ok', 'warn', 'bad'];
  const days = dates.map((_, i) => {
    const a = stat('x', i),
      b = stat('n', i),
      c = verdict(i);
    const lv = Math.max(lvlT(a.sp) ?? 0, lvlT(b.sp) ?? 0, c ? c.lv : 0);
    return { a, b, c, lv };
  });
  const low = days.filter((d) => d.lv === 2).length,
    high = days.filter((d) => d.lv === 0).length;
  const sx = days.map((d) => d.a.sp).filter((x) => x != null);
  const B = [];
  B.push({
    type: 'kpis',
    items: [
      { l: 'منابع بررسی‌شده', v: fa(valid.length), s: valid.map((c) => c[1]).join('، ') },
      {
        l: 'میانگین پراکندگی بیشینه',
        v: sx.length ? fa(avg(sx).toFixed(1)) + '°' : '—',
        s: 'اختلاف بیشترین و کمترین منبع',
      },
      { l: 'روزهای اطمینان بالا', v: fa(high) + ' از ' + fa(n), tone: 'ok' },
      { l: 'روزهای اطمینان پایین', v: fa(low) + ' از ' + fa(n), tone: low ? 'bad' : 'ok' },
    ],
  });
  if (failed.length)
    B.push({
      type: 'callout',
      tone: 'warn',
      title: 'دریافت نشد:',
      t:
        failed.map((c) => esc(c[1])).join('، ') +
        '. ممکن است این منبع در مرورگر شما یا برای این شهر در دسترس نباشد.',
    });
  B.push({
    type: 'h',
    t: 'توافق منابع روز به روز',
    s: 'اطمینان از روی پراکندگی منابع سنجیده می‌شود: دما ≤ ۱٫۵ درجه بالا، ≤ ۳ متوسط، بیشتر پایین؛ اختلاف در خشک/بارانی‌بودن همیشه پایین.',
  });
  B.push({
    type: 'table',
    cls: 'sm',
    head: [
      'روز',
      { t: 'پراکندگی بیشینه' },
      { t: 'پراکندگی کمینه' },
      { t: 'بارش', c: 'l' },
      'نتیجه',
    ],
    rows: dates.map((t, i) => {
      const d = days[i];
      return [
        {
          h: `<b>${dn(i)}</b><small style="display:block;font-weight:400">${fDm.format(noonOf(t))}</small>`,
        },
        {
          h: d.a.sp == null ? '—' : fa(d.a.sp.toFixed(1)) + '°',
          c: ['', 'warn', 'bad'][lvlT(d.a.sp) || 0],
        },
        {
          h: d.b.sp == null ? '—' : fa(d.b.sp.toFixed(1)) + '°',
          c: ['', 'warn', 'bad'][lvlT(d.b.sp) || 0],
        },
        { h: d.c ? d.c.t : '—', c: 'l' },
        { h: LVT[d.lv], c: LVC[d.lv] },
      ];
    }),
  });
  const dxs = dates.map((_, i) => i),
    dxt = dxs.map((i) => ({
      v: i,
      l:
        (i === 0 ? 'امروز' : n <= 9 ? fWd.format(noonOf(dates[i])) : dayAb(noonOf(dates[i]))) +
        '|' +
        fDayNum.format(noonOf(dates[i])),
    }));
  const leg = valid.map((c, k) => ({
    c: SRC_COL[SOURCES.findIndex((x) => x[0] === c[0]) % SRC_COL.length],
    t: esc(c[1]),
  }));
  const colOf = (c) => SRC_COL[SOURCES.findIndex((x) => x[0] === c[0]) % SRC_COL.length];
  [
    ['x', 'بیشینه‌ی دما', 'tmax'],
    ['n', 'کمینه‌ی دما', 'tmin'],
  ].forEach(([key, name]) => {
    B.push({ type: 'h', t: name });
    B.push({
      type: 'fig',
      svg: svgChart({
        h: 230,
        xs: dxs,
        x0: -0.3,
        x1: n - 0.7,
        xt: dxt,
        B: 40,
        series: valid.map((c) => ({
          xs: dxs,
          ys: dates.map((_, i) => get(c, key, i)),
          color: colOf(c),
          dots: true,
          w: 2,
        })),
        yFmt: (v) => tmp(v),
        label: 'نمودار ' + name,
      }),
      legend: leg,
    });
    B.push({
      type: 'table',
      cls: 'sm',
      head: ['روز', ...valid.map((c) => ({ t: esc(c[1]) })), 'میانه', 'پراکندگی'],
      rows: dates.map((t, i) => {
        const st = stat(key, i);
        return [
          {
            h: `<b>${dn(i)}</b><small style="display:block;font-weight:400">${fDm.format(noonOf(t))}</small>`,
          },
          ...valid.map((c) => {
            const v = get(c, key, i),
              df = v != null && st.med != null ? Math.abs(v - st.med) : 0;
            return { h: tmp(v), c: df >= 3 ? 'dev2' : df >= 1.5 ? 'dev1' : '' };
          }),
          { h: tmp(st.med), c: 'mu' },
          { h: st.sp == null ? '—' : fa(Math.round(st.sp)) + '°', c: 'mu' },
        ];
      }),
    });
  });
  B.push({ type: 'h', t: 'بارش' });
  const slot = (704 - 68) / n,
    bw = Math.max(3, Math.min(16, (slot * 0.8) / valid.length));
  B.push({
    type: 'fig',
    svg: svgChart({
      h: 215,
      xs: dxs,
      x0: -0.5,
      x1: n - 0.5,
      xt: dxt,
      B: 40,
      series: valid.map((c, k) => ({
        xs: dxs,
        ys: dates.map((_, i) => get(c, 'r', i)),
        bar: true,
        color: colOf(c),
        bw,
        off: (k - (valid.length - 1) / 2) * (bw + 1),
      })),
      yFmt: (v) => mm1(v),
      minSpan: 2,
      hlines: [{ y: 1, color: '#e37400', l: '۱ mm', noScale: true }],
      label: 'نمودار بارش',
    }),
    legend: leg,
  });
  B.push({
    type: 'table',
    cls: 'sm',
    head: ['روز', ...valid.map((c) => ({ t: esc(c[1]) })), 'بیشینه‌ی اختلاف'],
    rows: dates.map((t, i) => {
      const st = stat('r', i);
      return [
        {
          h: `<b>${dn(i)}</b><small style="display:block;font-weight:400">${fDm.format(noonOf(t))}</small>`,
        },
        ...valid.map((c) => {
          const v = get(c, 'r', i),
            dis = v != null && st.v.length > 1 && v >= 1 !== st.med >= 1;
          return {
            h: v == null ? '—' : mm1(v),
            c: dis
              ? 'dev2'
              : v != null && st.med != null && Math.abs(v - st.med) >= 2
                ? 'dev1'
                : '',
          };
        }),
        { h: st.sp == null ? '—' : mm1(st.sp) + ' mm', c: 'mu' },
      ];
    }),
    note: 'سلول قرمز یعنی آن منبع درباره‌ی بارانی‌بودن (≥ ۱ mm) با میانه‌ی منابع هم‌نظر نیست؛ زرد یعنی بیش از ۲ mm اختلاف.',
  });
  /* ارزیابی دقت */
  B.push({ type: 'h', t: 'کدام منبع دقیق‌تر بوده است؟' });
  if (evRes && evRes.keys && evRes.keys.length) {
    const lt =
        {
          all: 'همه‌ی روزها',
          '1-3': '۱ تا ۳ روز مانده',
          '4-7': '۴ تا ۷ روز مانده',
          '8-99': '۸ روز مانده به بعد',
        }[lead] || lead,
      bx = evRes.bx,
      bn = evRes.bn;
    B.push({
      type: 'table',
      cap: 'بازه‌ی فاصله‌ی پیش‌بینی: ' + lt,
      head: ['منبع', 'تعداد روز', 'خطای بیشینه', 'خطای کمینه', 'روز بارانی درست'],
      rows: evRes.keys.map((k) => {
        const t = evRes.st[k],
          ex = t.ex / t.n,
          en = t.en / t.n;
        return [
          esc(SOURCES.find((s) => s[0] === k)[1]),
          fa(t.n),
          { h: fa(ex.toFixed(1)) + '°', c: ex === bx ? 'best' : '' },
          { h: fa(en.toFixed(1)) + '°', c: en === bn ? 'best' : '' },
          t.hn ? pct1(t.hit / t.hn) : '—',
        ];
      }),
      note: 'خطا = میانگین اختلاف مطلق بر حسب درجه (کمتر بهتر). مرجع «هوای واقعی» بازتحلیل ERA5 است، نه ایستگاه زمینی. با تعداد روز کم نتیجه قطعی نیست.',
    });
  } else
    B.push({
      type: 'callout',
      tone: 'plain',
      t:
        evRes && evRes.msg
          ? esc(evRes.msg)
          : 'هنوز پیش‌بینی ذخیره‌شده‌ای که روزش گذشته باشد برای ارزیابی وجود ندارد. با هر بار باز کردن صفحه‌ی مقایسه، پیش‌بینی‌های امروز ذخیره می‌شوند و چند روز بعد با هوای واقعی سنجیده می‌شوند.',
    });
  const nts = notesForReport(city);
  B.push({ type: 'h', t: 'یادداشت‌های شما درباره‌ی ' + esc(city.name) });
  B.push(
    nts.length
      ? { type: 'notes', items: nts }
      : { type: 'callout', tone: 'plain', t: 'یادداشتی ثبت نشده است.' },
  );
  const tx = [`مقایسه‌ی پیش‌بینی‌ها — ${city.name}`, 'منابع: ' + valid.map((c) => c[1]).join('، ')];
  dates.forEach((t, i) => {
    const d = days[i];
    tx.push(
      `${dn(i)} ${fDm.format(noonOf(t))}: بیشینه ${tmp(d.a.med)} (پراکندگی ${d.a.sp == null ? '—' : fa(Math.round(d.a.sp)) + '°'}) • ${LVT[d.lv]}`,
    );
  });
  tx.push('Data: Open-Meteo.com, MET Norway');
  return {
    kit: 'compare',
    kitName: 'AAI Compare',
    title: 'گزارش مقایسه‌ی پیش‌بینی‌ها — ' + esc(city.name),
    fileTag: city.name,
    sub: fa(n) + ' روز آینده • ' + fa(valid.length) + ' منبع',
    meta: [
      ['شهر', esc(city.name)],
      ['مختصات', coordTxt(city.lat, city.lon)],
      ['منابع', valid.map((c) => esc(c[1])).join('، ')],
      ['بازه', fDm.format(noonOf(dates[0])) + ' تا ' + fDm.format(noonOf(dates[n - 1]))],
      ['تاریخ میلادی', ltr(dates[0] + ' → ' + dates[n - 1])],
      ['منبع داده', 'Open-Meteo.com و MET Norway'],
    ],
    blocks: B,
    text: tx,
    foot: 'AAI Compare • Open-Meteo.com • MET Norway',
    disclaimer:
      'پراکندگی کم یعنی منابع هم‌نظرند، نه لزوماً درست‌بودن پیش‌بینی. MET Norway بعد از چند روز فقط داده‌ی هر ۶ ساعت دارد و بیشینه‌ی دمای آن در روزهای دور کمی پایین‌تر از واقع می‌افتد. برای ارزیابی دقت باید چند روز پیش‌بینی ذخیره شود و با هوای واقع‌شده سنجیده شود.',
  };
}
