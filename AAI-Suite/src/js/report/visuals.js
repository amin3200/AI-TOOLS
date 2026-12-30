import { fa } from '../core/dom.js';
import { LVC, dir8, m0, m1 } from '../marine/route.js';
import { fHM } from './format.js';

/* ---------- نمایش تصویری موج و باد ---------- */
const level = (v, l) => (v == null ? -1 : v >= l[1] ? 2 : v >= l[0] ? 1 : 0);
const color = (lv) => (lv < 0 ? '#80868b' : LVC[lv]);
const txt = (x, y, s, size, o) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" direction="rtl" ${o || 'fill="#1f2328"'}>${s}</text>`;

/* عقربه‌ی نیم‌دایره: مناطق مناسب، احتیاط و توقف */
function dial(cx, cy, r, value, lim) {
  const top = Math.max(lim[1] * 1.4, (value || 0) * 1.1);
  const pt = (v, rad) => {
    const a = Math.PI * (1 - Math.min(v, top) / top);
    return (cx + rad * Math.cos(a)).toFixed(1) + ' ' + (cy - rad * Math.sin(a)).toFixed(1);
  };
  const arc = (a, b, c) =>
    `<path d="M${pt(a, r)} A${r} ${r} 0 0 1 ${pt(b, r)}" fill="none" stroke="${c}" stroke-width="14"/>`;
  let g = arc(0, lim[0], LVC[0]) + arc(lim[0], lim[1], LVC[1]) + arc(lim[1], top, LVC[2]);
  if (value != null)
    g += `<path d="M${cx} ${cy} L${pt(value, r - 4)}" stroke="#1f2328" stroke-width="3.5" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="5" fill="#1f2328"/>`;
  return g;
}

export function gaugesSvg(items) {
  const W = 700,
    w = W / items.length;
  const g = items
    .map((it, i) => {
      const cx = W - w * (i + 0.5),
        lv = level(it.v, it.lim);
      return (
        dial(cx, 92, 68, it.v, it.lim) +
        txt(
          cx,
          122,
          (it.v == null ? '—' : it.fmt(it.v)) + ' ' + it.unit,
          22,
          `font-weight="800" fill="${color(lv)}"`,
        ) +
        txt(cx, 140, it.label, 12) +
        txt(cx, 156, 'حد توقف ' + fa(it.lim[1]) + ' ' + it.unit, 10.5, 'fill="#59636e"')
      );
    })
    .join('');
  return `<svg class="ch" viewBox="0 0 ${W} 164" role="img" aria-label="بیشینه‌ها نسبت به حدود مجاز" direction="ltr">${g}</svg>`;
}

/* سطح آب با دامنه‌ی متناسب با ارتفاع موج */
function water(x, y, w, h, hs, fill) {
  const amp = Math.min(14, (hs || 0) * 5),
    mid = y + h * 0.45,
    step = w / 4;
  let d = `M${x} ${mid}`;
  for (let i = 0; i < 4; i++)
    d += ` Q${x + step * (i + 0.5)} ${mid + (i % 2 ? amp : -amp) * 2} ${x + step * (i + 1)} ${mid}`;
  return `<path d="${d} L${x + w} ${y + h} L${x} ${y + h} Z" fill="${fill}" opacity=".28"/><path d="${d}" fill="none" stroke="${fill}" stroke-width="2.2"/>`;
}

/* فلش در جهت حرکت باد */
const arrow = (x, y, from, c) =>
  from == null
    ? ''
    : `<g transform="translate(${x} ${y}) rotate(${(from + 180) % 360})"><path d="M0 -15 L9 2 L3 2 L3 15 L-3 15 L-3 2 L-9 2 Z" fill="${c}"/></g>`;

/* کارت‌های متوالی سفر؛ ترتیب از راست به چپ. items: {t,title,lv,hs,ws,gu,ad,note} */
export function storyboardSvg(items) {
  const W = 700,
    n = Math.max(items.length, 4),
    w = W / n,
    H = 216;
  const g = items
    .map((it, i) => {
      const x = W - w * (i + 1) + 3,
        cw = w - 6,
        cx = x + cw / 2,
        c = color(it.lv);
      return (
        `<rect x="${x}" y="1" width="${cw}" height="${H - 2}" rx="10" fill="#f6f8fa" stroke="#d0d7de"/>` +
        `<rect x="${x}" y="1" width="${cw}" height="7" rx="3" fill="${c}"/>` +
        txt(cx, 27, fHM.format(it.t), 15, 'font-weight="800" fill="#1f2328"') +
        txt(cx, 43, it.title, 10.5, 'fill="#59636e"') +
        arrow(cx, 68, it.ad, c) +
        txt(cx, 97, m0(it.ws) + ' گره ' + dir8(it.ad), 11.5, 'font-weight="700" fill="#1f2328"') +
        txt(cx, 112, 'تندباد ' + m0(it.gu), 10.5, 'fill="#59636e"') +
        water(x + 1, 118, cw - 2, 58, it.hs, c) +
        txt(cx, 192, m1(it.hs) + ' متر', 14, `font-weight="800" fill="${c}"`) +
        txt(cx, 207, it.note || '', 10, 'fill="#59636e"')
      );
    })
    .join('');
  return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="شرایط در مراحل سفر" direction="ltr">${g}</svg>`;
}

/* انتخاب حداکثر n عضو با فاصله‌ی یکنواخت، همیشه با اول و آخر */
export const spread = (list, n) =>
  list.length <= n
    ? list
    : Array.from({ length: n }, (_, i) => list[Math.round((i * (list.length - 1)) / (n - 1))]);
