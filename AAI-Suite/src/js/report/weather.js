import { esc, fa } from '../core/dom.js';
import { svgChart } from './chart.js';
import { avg, coordTxt, dayAb, fDayNum, ltr, tcol, whenTxt } from './format.js';
import { icon, wmo } from '../ui/icons.js';
import { notesForReport } from '../ui/notes.js';
import { fDm, fWd, hh2, hourIcon, mm1, noonOf, tmp } from '../weather/common.js';

/* ======================= گزارش: Weather / Compare / Backtest / OCR ======================= */
export const SRC_COL = [
  '#1a73e8',
  '#d93025',
  '#188038',
  '#e37400',
  '#8e4ec6',
  '#0b8fa8',
  '#5f6368',
  '#c2185b',
];
const tcolS = (t) => {
  if (t == null) return '#bbb';
  const h = Math.max(0, Math.min(230, 230 - ((t + 15) / 60) * 230));
  return `hsl(${h.toFixed(0)} 68% 62%)`;
};
const tI = (v) => (v == null ? '' : (Math.round(v) < 0 ? '−' : '') + fa(Math.abs(Math.round(v))));
function rainRanges(dh) {
  const o = [];
  let c = null;
  dh.forEach((x) => {
    if (x.mm >= 0.05) {
      if (c && c.e === x.hr) {
        c.e = x.hr + 1;
        c.t += x.mm;
      } else {
        c = { s: x.hr, e: x.hr + 1, t: x.mm };
        o.push(c);
      }
    } else c = null;
  });
  return o;
}
const rrTxt = (r) => ltr(hh2(r.s) + '–' + hh2(r.e % 24)) + ' (' + mm1(r.t) + ' mm)';
export function hmTable(rows, cellFn, hdr) {
  return `<table class="hm"><thead><tr><th class="d">${hdr || ''}</th>${Array.from({ length: 24 }, (_, h) => `<th>${fa(h)}</th>`).join('')}</tr></thead><tbody>${rows
    .map(
      (r) =>
        `<tr><th class="d">${r.lab}</th>${Array.from({ length: 24 }, (_, h) => {
          const x = r.hrs[h];
          const c = cellFn(x, r, h) || {};
          return `<td${c.cls ? ` class="${c.cls}"` : ''} style="${c.bg ? 'background:' + c.bg + ';' : ''}${c.fg ? 'color:' + c.fg : ''}">${c.t || ''}</td>`;
        }).join('')}</tr>`,
    )
    .join('')}</tbody></table>`;
}
export function rpWeather(S) {
  const { city, mname, T, hi, lo, wc, pr, wd, HRS, ci, j, issued } = S;
  const n = T.length,
    cur = HRS[ci] || null,
    ok = (i) => hi[i] != null && lo[i] != null,
    idx = T.map((_, i) => i).filter(ok);
  if (!idx.length) return null;
  const dn = (i) => (i === 0 ? 'امروز' : i === 1 ? 'فردا' : fWd.format(noonOf(T[i]))),
    dd = (i) => dn(i) + ' ' + fDm.format(noonOf(T[i]));
  const pick = (f, better) => idx.reduce((a, i) => (a == null || better(f(i), f(a)) ? i : a), null);
  const mxHi = pick(
      (i) => hi[i],
      (a, b) => a > b,
    ),
    mnLo = pick(
      (i) => lo[i],
      (a, b) => a < b,
    ),
    wnd = pick(
      (i) => wd[i] || 0,
      (a, b) => a > b,
    ),
    wet1 = pick(
      (i) => pr[i] || 0,
      (a, b) => a > b,
    );
  const tot = idx.reduce((a, i) => a + (pr[i] || 0), 0),
    wetDays = idx.filter((i) => (pr[i] || 0) >= 1),
    frost = idx.filter((i) => lo[i] <= 0),
    gale = idx.filter((i) => (wd[i] || 0) >= 40);
  const thunder = idx.filter((i) => wc[i] >= 95),
    snow = idx.filter((i) => (wc[i] >= 71 && wc[i] <= 77) || wc[i] === 85 || wc[i] === 86),
    hot = idx.filter((i) => hi[i] >= 38);
  const H24 = HRS.slice(ci, ci + 24);
  const kp = [];
  if (cur)
    kp.push({
      l: 'اکنون',
      v: tmp(cur.tp),
      s: wmo(cur.wc)[1] + (cur.ap != null ? ' • حس ' + tmp(cur.ap) : ''),
      tone: 'info',
    });
  kp.push({
    l: 'امروز: بیشینه',
    v: tmp(hi[0]),
    s: ok(0) ? 'کمینه ' + tmp(lo[0]) + ' • ' + wmo(wc[0])[1] : '',
  });
  kp.push({
    l: 'بارش کل بازه',
    v: mm1(tot) + ' mm',
    s: fa(wetDays.length) + ' روز بارانی (≥ ۱ mm)',
    tone: tot >= 1 ? 'info' : '',
  });
  if (wet1 != null && (pr[wet1] || 0) >= 0.1)
    kp.push({ l: 'بیشترین بارش روزانه', v: mm1(pr[wet1]) + ' mm', s: dd(wet1), tone: 'info' });
  kp.push({ l: 'گرم‌ترین روز', v: tmp(hi[mxHi]), s: dd(mxHi), tone: hi[mxHi] >= 38 ? 'bad' : '' });
  kp.push({ l: 'سردترین شب', v: tmp(lo[mnLo]), s: dd(mnLo), tone: lo[mnLo] <= 0 ? 'info' : '' });
  kp.push({
    l: 'بیشینه‌ی باد',
    v: fa(Math.round(wd[wnd] || 0)) + ' km/h',
    s: dd(wnd),
    tone: (wd[wnd] || 0) >= 40 ? 'warn' : '',
  });
  kp.push({
    l: 'شب‌های یخبندان',
    v: fa(frost.length) + ' شب',
    s: frost.length
      ? frost.slice(0, 3).map(dn).join('، ') + (frost.length > 3 ? '، ...' : '')
      : 'کمینه‌ی همه‌ی روزها بالای صفر',
    tone: frost.length ? 'info' : 'ok',
  });
  /* برداشت‌های هوشمند */
  const ins = [];
  if (idx.length >= 4) {
    const h = Math.floor(idx.length / 2),
      a = avg(idx.slice(0, h).map((i) => hi[i])),
      b = avg(idx.slice(h).map((i) => hi[i])),
      d = b - a;
    if (Math.abs(d) >= 2)
      ins.push(
        `<b>روند دما:</b> میانگین بیشینه‌ی نیمه‌ی اول بازه ${tmp(a)} و نیمه‌ی دوم ${tmp(b)} است؛ هوا حدود ${fa(Math.abs(Math.round(d)))} درجه ${d > 0 ? 'گرم‌تر' : 'سردتر'} می‌شود.`,
      );
    else
      ins.push(
        `<b>روند دما:</b> در کل بازه تقریباً پایدار است (میانگین بیشینه ${tmp(avg(idx.map((i) => hi[i])))}).`,
      );
  }
  let jump = null;
  for (let k = 1; k < idx.length; k++) {
    const a = idx[k - 1],
      b = idx[k];
    if (b - a === 1) {
      const d = hi[b] - hi[a];
      if (Math.abs(d) >= 6 && (!jump || Math.abs(d) > Math.abs(jump.d))) jump = { a, b, d };
    }
  }
  if (jump)
    ins.push(
      `<b>تغییر ناگهانی دما:</b> بیشینه از ${tmp(hi[jump.a])} (${dn(jump.a)}) به ${tmp(hi[jump.b])} (${dn(jump.b)}) ${jump.d < 0 ? 'می‌افتد' : 'می‌رسد'}.`,
    );
  const fr = HRS.findIndex((x, k) => k >= ci && x.mm >= 0.1);
  if (fr >= 0) {
    const x = HRS[fr],
      di = T.indexOf(x.date);
    ins.push(`<b>نخستین بارش:</b> ${di >= 0 ? dn(di) : x.date} ساعت ${ltr(hh2(x.hr))}.`);
  }
  if (wetDays.length)
    ins.push(
      `<b>روزهای بارانی (≥ ۱ mm):</b> ${wetDays.map((i) => `${dn(i)} (${mm1(pr[i])} mm)`).join('، ')}.`,
    );
  else
    ins.push(
      tot >= 0.1
        ? `<b>بارش:</b> فقط بارش جزئی (مجموع ${mm1(tot)} mm) پیش‌بینی شده و روز بارانی معناداری نداریم.`
        : '<b>بارش:</b> در این بازه بارشی پیش‌بینی نشده است.',
    );
  if (frost.length)
    ins.push(
      `<b>یخبندان (کمینه ≤ ۰°):</b> ${frost.map((i) => `${dn(i)} (${tmp(lo[i])})`).join('، ')}.`,
    );
  if (snow.length) ins.push(`<b>برف:</b> ${snow.map(dn).join('، ')}.`);
  if (thunder.length) ins.push(`<b>رعد و برق:</b> ${thunder.map(dn).join('، ')}.`);
  if (gale.length)
    ins.push(
      `<b>باد شدید (≥ ۴۰ km/h):</b> ${gale.map((i) => `${dn(i)} (${fa(Math.round(wd[i]))})`).join('، ')}.`,
    );
  if (hot.length)
    ins.push(
      `<b>گرمای شدید (≥ ۳۸°):</b> ${hot.map((i) => `${dn(i)} (${tmp(hi[i])})`).join('، ')}.`,
    );
  const nod = T.length - idx.length;
  if (nod)
    ins.push(
      `برای ${fa(nod)} روز این مدل پیش‌بینی ندارد؛ در جدول با «پیش‌بینی ندارد» مشخص شده است.`,
    );
  const far = idx.filter((i) => i >= 7).length;
  if (far)
    ins.push(
      `روزهای بعد از هفتم (${fa(far)} روز) عدم قطعیت بیشتری دارند؛ برای تصمیم مهم آن‌ها را با مدل دیگر مقایسه کنید.`,
    );
  const B = [];
  B.push({ type: 'kpis', items: kp });
  B.push({ type: 'h', t: 'خلاصه‌ی پیش‌بینی', s: 'برداشت‌ها از روی همین داده‌ها محاسبه شده‌اند.' });
  B.push({ type: 'bullets', items: ins });
  /* ۲۴ ساعت */
  if (H24.length >= 6) {
    const xs = H24.map((_, i) => i),
      vb = [];
    let s0 = null;
    H24.forEach((x, i) => {
      if (x.dy === 0) {
        if (s0 == null) s0 = i;
      } else if (s0 != null) {
        vb.push({ x0: s0 - 0.5, x1: i - 0.5, color: '#1f2a44', op: 0.08 });
        s0 = null;
      }
    });
    if (s0 != null) vb.push({ x0: s0 - 0.5, x1: H24.length - 0.5, color: '#1f2a44', op: 0.08 });
    const xt = H24.map((x, i) => (i % 3 === 0 ? { v: i, l: hh2(x.hr) } : null)).filter(Boolean),
      vl = H24.map((x, i) =>
        x.hr === 0 && i > 0
          ? { x: i - 0.5, l: fWd.format(noonOf(x.date)), color: '#59636e' }
          : null,
      ).filter(Boolean);
    const rr = rainRanges(H24);
    B.push({
      type: 'h',
      t: '۲۴ ساعت آینده',
      s: 'از ساعت ' + hh2(H24[0].hr) + ' • ناحیه‌ی تیره = شب',
    });
    B.push({
      type: 'fig',
      title: 'دما و حس دما (°)',
      svg: svgChart({
        h: 215,
        xs,
        x0: -0.5,
        x1: H24.length - 0.5,
        xt,
        vbands: vb,
        vlines: vl,
        series: [
          { xs, ys: H24.map((x) => x.tp), color: '#d93025', ann: true, dots: true, fill: true },
          { xs, ys: H24.map((x) => x.ap), color: '#59636e', dash: true, w: 1.6 },
        ],
        yFmt: (v) => tmp(v),
        label: 'نمودار دمای ۲۴ ساعت',
      }),
      legend: [
        { c: '#d93025', t: 'دمای هوا' },
        { c: '#59636e', t: 'حس دما', dash: 1 },
      ],
    });
    B.push({
      type: 'fig',
      title: 'بارش ساعتی (mm)',
      svg: svgChart({
        h: 120,
        B: 28,
        xs,
        x0: -0.5,
        x1: H24.length - 0.5,
        xt,
        vbands: vb,
        series: [
          {
            xs,
            ys: H24.map((x) => x.mm),
            bar: true,
            color: '#4285f4',
            bw: 13,
            lab: (v) => (v >= 0.1 ? mm1(v) : ''),
          },
        ],
        yFmt: (v) => mm1(v),
        minSpan: 1,
        yTicks: 3,
        label: 'نمودار بارش ساعتی',
      }),
    });
    B.push({
      type: 'callout',
      tone: rr.length ? 'info' : 'plain',
      title: 'ساعت‌های بارش:',
      t: rr.length ? rr.map(rrTxt).join(' • ') : 'در ۲۴ ساعت آینده بارشی پیش‌بینی نشده است.',
    });
    B.push({
      type: 'table',
      cap: 'جدول ساعتی',
      cls: 'sm',
      head: [
        { t: 'ساعت' },
        { t: 'وضعیت', cs: 2 },
        { t: 'دما' },
        { t: 'حس دما' },
        { t: 'باد', s: 'km/h' },
        { t: 'بارش', s: 'mm' },
      ],
      rows: H24.map((x) => {
        const k = wmo(x.wc),
          ic = hourIcon(x);
        return {
          cls: x.mm >= 0.1 ? '' : '',
          c: [
            { h: (x.hr === 0 ? `<b>${fWd.format(noonOf(x.date))}</b> ` : '') + hh2(x.hr) },
            { h: icon(ic) },
            { h: x.dy === 0 && k[0] === 'sun' ? 'صاف (شب)' : k[1], c: 'l' },
            tmp(x.tp),
            tmp(x.ap),
            x.ws == null ? '—' : fa(Math.round(x.ws)),
            { h: x.mm >= 0.05 ? mm1(x.mm) : '', c: x.mm >= 0.1 ? 'warn' : '', keep: 1 },
          ],
        };
      }),
    });
  }
  /* روزانه */
  B.push({
    type: 'h',
    t: 'پیش‌بینی ' + fa(n) + ' روزه',
    s: 'مدل ' + mname + ' • زمان‌ها به وقت محلی شهر',
  });
  const dxs = T.map((_, i) => i),
    dayLab = (i) => {
      const d = noonOf(T[i]);
      return (i === 0 ? 'امروز' : n <= 9 ? fWd.format(d) : dayAb(d)) + '|' + fDayNum.format(d);
    };
  const dxt = dxs.map((i) => ({ v: i, l: dayLab(i) }));
  B.push({
    type: 'fig',
    title: 'بازه‌ی دما در هر روز (بیشینه و کمینه)',
    svg: svgChart({
      h: 240,
      xs: dxs,
      x0: -0.5,
      x1: n - 0.5,
      xt: dxt,
      B: 40,
      series: [
        {
          range: true,
          xs: dxs,
          lo: T.map((_, i) => (ok(i) ? lo[i] : null)),
          hi: T.map((_, i) => (ok(i) ? hi[i] : null)),
          cols: T.map((_, i) => (ok(i) ? tcolS((hi[i] + lo[i]) / 2) : '#ccc')),
          labHi: (v) => tI(v) + '°',
          labLo: (v) => tI(v) + '°',
        },
      ],
      hlines: [{ y: 0, color: '#1a73e8', l: 'صفر درجه', noScale: true }],
      yFmt: (v) => tmp(v),
      minSpan: 6,
      label: 'نمودار بازه‌ی دمای روزانه',
    }),
  });
  B.push({
    type: 'fig',
    title: 'بارش روزانه (mm)',
    svg: svgChart({
      h: 135,
      B: 40,
      xs: dxs,
      x0: -0.5,
      x1: n - 0.5,
      xt: dxt,
      series: [
        {
          xs: dxs,
          ys: T.map((_, i) => (ok(i) ? pr[i] || 0 : null)),
          bar: true,
          color: '#4285f4',
          bw: Math.min(28, (560 / n) * 0.55),
          lab: (v) => (v >= 0.1 ? mm1(v) : ''),
        },
      ],
      hlines: [{ y: 1, color: '#e37400', l: 'آستانه‌ی روز بارانی ۱ mm', noScale: true }],
      yFmt: (v) => mm1(v),
      minSpan: 2,
      label: 'نمودار بارش روزانه',
    }),
  });
  B.push({
    type: 'fig',
    title: 'بیشینه‌ی باد (km/h)',
    svg: svgChart({
      h: 135,
      B: 40,
      xs: dxs,
      x0: -0.5,
      x1: n - 0.5,
      xt: dxt,
      series: [
        {
          xs: dxs,
          ys: T.map((_, i) => (ok(i) ? wd[i] || 0 : null)),
          bar: true,
          color: '#188038',
          bw: Math.min(28, (560 / n) * 0.55),
          lab: (v) => fa(Math.round(v)),
        },
      ],
      hlines: [{ y: 40, color: '#d93025', l: 'باد شدید ۴۰', noScale: true }],
      yFmt: (v) => fa(Math.round(v)),
      minSpan: 20,
      label: 'نمودار باد روزانه',
    }),
  });
  B.push({
    type: 'table',
    cap: 'جدول روزانه',
    cls: 'sm',
    head: [
      'روز',
      'وضعیت',
      { t: 'بیشینه' },
      { t: 'کمینه' },
      { t: 'بارش', s: 'mm' },
      { t: 'باد', s: 'km/h' },
      { t: 'ساعت‌های بارش (mm)', c: 'l' },
    ],
    rows: T.map((t, i) => {
      if (!ok(i))
        return {
          cls: 'nod',
          c: [
            {
              h: `<b>${dn(i)}</b><small style="display:block;font-weight:400">${fDm.format(noonOf(t))}</small>`,
            },
            { h: 'پیش‌بینی ندارد', cs: 6 },
          ],
        };
      const k = wmo(wc[i]),
        rr = rainRanges(HRS.filter((x) => x.date === t));
      return [
        {
          h: `<b>${dn(i)}</b><small style="display:block;font-weight:400">${fDm.format(noonOf(t))}</small>`,
        },
        { h: icon(k[0]) + '<br>' + k[1] },
        { h: `<b>${tmp(hi[i])}</b>`, s: `background:${tcol(hi[i])}` },
        { h: tmp(lo[i]), s: `background:${tcol(lo[i])}` },
        { h: (pr[i] || 0) >= 0.05 ? mm1(pr[i]) : '—', c: (pr[i] || 0) >= 1 ? 'warn' : '' },
        { h: fa(Math.round(wd[i] || 0)), c: (wd[i] || 0) >= 40 ? 'bad' : '' },
        { h: rr.length ? rr.map(rrTxt).join('<br>') : '—', c: 'l' },
      ];
    }),
  });
  /* نقشه‌ی گرمایی ساعتی */
  const byDay = T.map((t) => {
    const a = [];
    HRS.filter((x) => x.date === t).forEach((x) => (a[x.hr] = x));
    return a;
  });
  const rowsHm = T.map((t, i) => ({ lab: dn(i) + ' ' + fDayNum.format(noonOf(t)), hrs: byDay[i] }));
  B.push({
    type: 'h',
    t: 'نقشه‌ی گرمایی ساعتی',
    s: 'هر ردیف یک روز و هر ستون یک ساعت (۰ تا ۲۳) است.',
  });
  B.push({
    type: 'html',
    h:
      `<div class="ft">دمای هوا (°C)</div>` +
      hmTable(rowsHm, (x) =>
        x && x.tp != null ? { bg: tcol(x.tp), t: tI(x.tp) } : { bg: '#f0f2f4' },
      ),
  });
  B.push({
    type: 'html',
    h:
      `<div class="ft" style="margin-top:14px">بارش (mm)</div>` +
      hmTable(rowsHm, (x) => {
        if (!x) return { bg: '#f0f2f4' };
        const v = x.mm || 0;
        if (v < 0.05) return { bg: '#fafbfc' };
        const a = Math.min(1, 0.18 + (v / 4) * 0.82);
        return {
          bg: `rgba(26,115,232,${a.toFixed(2)})`,
          fg: a > 0.55 ? '#fff' : '#1f2328',
          t: v >= 0.1 ? mm1(v) : '·',
        };
      }) +
      `<p class="tn">خانه‌ی خالی یعنی بارشی نیست؛ نقطه یعنی کمتر از ۰٫۱ میلی‌متر. هرچه آبی پررنگ‌تر، بارش شدیدتر.</p>`,
  });
  const nts = notesForReport(city);
  if (nts.length) {
    B.push({ type: 'h', t: 'یادداشت‌های شما' });
    B.push({ type: 'notes', items: nts });
  }
  const tx = [`AAI Weather — ${city.name}`, `مدل: ${mname} • ${fa(n)} روز`];
  if (cur) tx.push(`اکنون: ${tmp(cur.tp)} • ${wmo(cur.wc)[1]}`);
  T.forEach((t, i) => {
    if (ok(i))
      tx.push(
        `${dd(i)}: ${tmp(hi[i])} / ${tmp(lo[i])} • ${wmo(wc[i])[1]}${(pr[i] || 0) >= 0.1 ? ' • بارش ' + mm1(pr[i]) + ' mm' : ''}`,
      );
  });
  tx.push('Weather data by Open-Meteo.com');
  return {
    kit: 'weather',
    kitName: 'AAI Weather',
    title: 'گزارش پیش‌بینی هوا — ' + esc(city.name),
    fileTag: city.name,
    sub: `پیش‌بینی ${fa(n)} روزه با مدل ${mname}`,
    meta: [
      ['مکان', esc(city.name)],
      ['مختصات', coordTxt(city.lat, city.lon)],
      ['ارتفاع از دریا', j && j.elevation != null ? ltr(Math.round(j.elevation) + ' m') : ''],
      ['مدل پیش‌بینی', esc(mname)],
      ['منطقه‌ی زمانی', esc((j && j.timezone) || '')],
      ['دریافت داده', whenTxt(issued)],
      ['بازه', fDm.format(noonOf(T[0])) + ' تا ' + fDm.format(noonOf(T[n - 1]))],
      ['تاریخ میلادی', ltr(T[0] + ' → ' + T[n - 1])],
      ['منبع داده', 'Open-Meteo.com'],
    ],
    blocks: B,
    text: tx,
    foot: 'AAI Weather • داده: Open-Meteo.com',
    disclaimer:
      'این گزارش پیش‌بینی مدل عددی است، نه مشاهده‌ی ایستگاه. دقت پیش‌بینی با دورترشدن روز کم می‌شود و بارش‌های محلی و تندری‌ها را ممکن است دقیق نشان ندهد. «روز بارانی» یعنی مجموع بارش حداقل ۱ میلی‌متر. «حس دما» تخمین مدل از اثر باد و رطوبت است. برای تصمیم‌های مهم ایمنی، پیش‌بینی رسمی سازمان هواشناسی را هم ببینید.',
  };
}
