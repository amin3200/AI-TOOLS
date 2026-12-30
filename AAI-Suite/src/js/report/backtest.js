import { esc, fa } from '../core/dom.js';
import { svgChart } from './chart.js';
import { coordTxt, pct1 } from './format.js';
import { notesForReport } from '../ui/notes.js';

/* ---------- ارزیابی یک‌ساله ---------- */
export function rpBacktest(S) {
  const { city, period, thr, data, stats, HM } = S;
  if (!data) return null;
  const rows = HM.map((m) => ({ m, s: stats(m) })).filter((r) => r.s);
  if (!rows.length) return null;
  rows.forEach((r) => {
    const s = r.s;
    r.v = {
      ex: s.ex / s.n,
      en: s.en / s.n,
      bias: s.bx / s.n,
      csi: s.hit + s.miss + s.fa ? s.hit / (s.hit + s.miss + s.fa) : null,
      pod: s.hit + s.miss ? s.hit / (s.hit + s.miss) : null,
      far: s.hit + s.fa ? s.fa / (s.hit + s.fa) : null,
      ratio: s.st > 0 ? s.sf / s.st : null,
    };
  });
  const best = (k, dir) => {
    const a = rows.map((r) => r.v[k]).filter((x) => x != null);
    return a.length ? (dir > 0 ? Math.max(...a) : Math.min(...a)) : null;
  };
  const bx = best('ex', -1),
    bn = best('en', -1),
    bc = best('csi', 1),
    bp = best('pod', 1),
    bf = best('far', -1);
  const bb = Math.min(...rows.map((r) => Math.abs(r.v.bias)));
  const days = rows[0].s.n,
    wet = rows[0].s.hit + rows[0].s.miss;
  const winX = rows.find((r) => r.v.ex === bx),
    winN = rows.find((r) => r.v.en === bn),
    winC = bc != null ? rows.find((r) => r.v.csi === bc) : null;
  const pLab = { 90: '۳ ماه', 180: '۶ ماه', 365: '۱ سال' }[period] || fa(period) + ' روز';
  const B = [];
  B.push({
    type: 'kpis',
    items: [
      { l: 'روز بررسی‌شده', v: fa(days), s: 'بازه‌ی ' + pLab },
      {
        l: 'روز بارانی (≥ ' + fa(thr) + ' mm)',
        v: fa(wet),
        s: pct1(days ? wet / days : 0) + ' روزها',
      },
      {
        l: 'کم‌خطاترین در بیشینه',
        v: esc(winX.m[1]),
        s: 'میانگین خطا ' + fa(bx.toFixed(1)) + '°',
        tone: 'ok',
      },
      {
        l: 'بهترین در تشخیص بارش',
        v: winC ? esc(winC.m[1]) : '—',
        s: winC ? 'نمره ' + pct1(bc) : '',
        tone: 'ok',
      },
    ],
  });
  B.push({ type: 'h', t: 'نتیجه‌ی کلی' });
  const bl = [
    `<b>دمای بیشینه:</b> ${esc(winX.m[1])} با میانگین خطای ${fa(bx.toFixed(1))}° دقیق‌ترین بود؛ ضعیف‌ترین ${esc(rows.reduce((a, r) => (r.v.ex > a.v.ex ? r : a)).m[1])} با ${fa(Math.max(...rows.map((r) => r.v.ex)).toFixed(1))}°.`,
    `<b>دمای کمینه:</b> ${esc(winN.m[1])} با میانگین خطای ${fa(bn.toFixed(1))}° بهترین بود.`,
  ];
  if (winC)
    bl.push(`<b>تشخیص بارش:</b> ${esc(winC.m[1])} بهترین نمره‌ی کلی (${pct1(bc)}) را گرفت.`);
  const wb = rows.find((r) => Math.abs(r.v.bias) === bb);
  bl.push(
    `<b>سوگیری دما:</b> ${esc(wb.m[1])} کمترین انحراف سیستماتیک (${fa(Math.abs(wb.v.bias).toFixed(1))}°) را داشت. سوگیری مثبت یعنی مدل گرم‌تر از واقع می‌گوید.`,
  );
  B.push({ type: 'bullets', items: bl });
  B.push({
    type: 'h',
    t: 'خطای دما',
    s: 'میانگین اختلاف مطلق بیشینه و کمینه‌ی پیش‌بینی روز قبل با هوای واقع‌شده',
  });
  const mx = rows.map((_, i) => i),
    mxt = mx.map((i) => ({ v: i, l: esc(rows[i].m[1]) }));
  B.push({
    type: 'fig',
    svg: svgChart({
      h: 215,
      xs: mx,
      x0: -0.5,
      x1: rows.length - 0.5,
      xt: mxt,
      series: [
        {
          xs: mx,
          ys: rows.map((r) => r.v.ex),
          bar: true,
          color: '#d93025',
          bw: 22,
          off: -13,
          lab: (v) => fa(v.toFixed(1)),
        },
        {
          xs: mx,
          ys: rows.map((r) => r.v.en),
          bar: true,
          color: '#1a73e8',
          bw: 22,
          off: 13,
          lab: (v) => fa(v.toFixed(1)),
        },
      ],
      yFmt: (v) => fa(+v.toFixed(1)) + '°',
      minSpan: 1,
      label: 'نمودار خطای دما',
    }),
    legend: [
      { c: '#d93025', t: 'خطای بیشینه', box: 1 },
      { c: '#1a73e8', t: 'خطای کمینه', box: 1 },
    ],
    cap: 'کوتاه‌تر بهتر است.',
  });
  B.push({
    type: 'table',
    head: [
      'مدل',
      'روز',
      { t: 'خطای بیشینه', s: '°C' },
      { t: 'خطای کمینه', s: '°C' },
      { t: 'سوگیری بیشینه', s: '°C' },
    ],
    rows: rows.map((r) => [
      esc(r.m[1]),
      fa(r.s.n),
      { h: fa(r.v.ex.toFixed(1)), c: r.v.ex === bx ? 'best' : '' },
      { h: fa(r.v.en.toFixed(1)), c: r.v.en === bn ? 'best' : '' },
      {
        h: (r.v.bias > 0 ? '+' : r.v.bias < 0 ? '−' : '') + fa(Math.abs(r.v.bias).toFixed(1)),
        c: Math.abs(r.v.bias) === bb ? 'best' : '',
      },
    ]),
  });
  B.push({ type: 'h', t: 'تشخیص بارش', s: 'روز بارانی: بارش ≥ ' + fa(thr) + ' میلی‌متر' });
  B.push({
    type: 'fig',
    svg: svgChart({
      h: 205,
      xs: mx,
      x0: -0.5,
      x1: rows.length - 0.5,
      xt: mxt,
      series: [
        {
          xs: mx,
          ys: rows.map((r) => (r.v.csi == null ? null : r.v.csi * 100)),
          bar: true,
          color: '#188038',
          bw: 34,
          lab: (v) => fa(Math.round(v)) + '٪',
        },
      ],
      yMin: 0,
      yMax: 100,
      yFmt: (v) => fa(v) + '٪',
      label: 'نمودار نمره‌ی تشخیص بارش',
    }),
    cap: 'نمره‌ی تشخیص بارش (CSI): هرچه بالاتر بهتر.',
  });
  B.push({
    type: 'table',
    head: [
      'مدل',
      { t: 'تشخیص بارش' },
      { t: 'بارش‌های دیده‌نشده' },
      { t: 'هشدار اشتباه' },
      { t: 'نسبت مجموع بارش' },
    ],
    rows: rows.map((r) => [
      esc(r.m[1]),
      { h: pct1(r.v.csi), c: r.v.csi === bc ? 'best' : '' },
      { h: r.v.pod == null ? '—' : pct1(1 - r.v.pod), c: r.v.pod === bp ? 'best' : '' },
      { h: pct1(r.v.far), c: r.v.far === bf ? 'best' : '' },
      r.v.ratio == null ? '—' : fa(r.v.ratio.toFixed(2)),
    ]),
    note: '«بارش‌های دیده‌نشده» درصد روزهای بارانی است که مدل خشک گفته. «هشدار اشتباه» درصد روزهایی است که مدل باران گفته ولی نباریده. «نسبت مجموع بارش» ۱ یعنی مجموع بارش مدل با مرجع برابر است و کمتر از ۱ یعنی کم‌برآورد.',
  });
  const nts = notesForReport(city);
  B.push({ type: 'h', t: 'یادداشت‌های شما درباره‌ی ' + esc(city.name) });
  B.push(
    nts.length
      ? { type: 'notes', items: nts }
      : { type: 'callout', tone: 'plain', t: 'یادداشتی ثبت نشده است.' },
  );
  const tx = [
    `ارزیابی دقت مدل‌ها — ${city.name}`,
    `بازه: ${pLab} • ${fa(days)} روز`,
    `کم‌خطاترین بیشینه: ${winX.m[1]} (${fa(bx.toFixed(1))}°)`,
    `کم‌خطاترین کمینه: ${winN.m[1]} (${fa(bn.toFixed(1))}°)`,
  ];
  if (winC) tx.push(`بهترین تشخیص بارش: ${winC.m[1]} (${pct1(bc)})`);
  return {
    kit: 'backtest',
    kitName: 'AAI Backtest',
    title: 'گزارش ارزیابی دقت مدل‌ها — ' + esc(city.name),
    fileTag: city.name,
    sub: 'پیش‌بینی‌های گذشته در برابر هوای واقع‌شده • ' + pLab,
    meta: [
      ['شهر', esc(city.name)],
      ['مختصات', coordTxt(city.lat, city.lon)],
      ['بازه', pLab],
      ['روز بررسی‌شده', fa(days)],
      ['آستانه‌ی روز بارانی', fa(thr) + ' mm'],
      ['مرجع هوای واقعی', 'بازتحلیل ERA5'],
    ],
    blocks: B,
    text: tx,
    foot: 'AAI Backtest • Open-Meteo.com',
    disclaimer:
      'پیش‌بینی هر مدل، پیش‌بینی روز قبل (نزدیک‌ترین اجرا به آن روز) است. «هوای واقعی» بازتحلیل ERA5 است، نه ایستگاه زمینی. برای دما مرجع خوبی است و برای بارش تقریبی‌تر، چون ERA5 بارش‌های شدید و موضعی را کم نشان می‌دهد؛ پس رتبه‌ی مدل‌ها معتبرتر از عدد دقیق است. MET Norway در این ارزیابی نیست، چون آرشیو پیش‌بینی‌های گذشته‌اش در دسترس نیست.',
  };
}
