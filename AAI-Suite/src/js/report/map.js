import { esc, fa } from '../core/dom.js';
import { LVC, MPORTS, rad } from '../marine/route.js';
import { nextUid } from './chart.js';
import { ltr, p2 } from './format.js';
import { getFavs } from '../window/data.js';

/* ======================= نقشه‌ی پایه و گزارش: Marine / Window ======================= */
export const brg = (a, b) => {
  const y = Math.sin(rad(b.lon - a.lon)) * Math.cos(rad(b.lat)),
    x =
      Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) -
      Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lon - a.lon));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
};
export const brgTxt = (d) => ltr(String(Math.round(d) % 360).padStart(3, '0') + '°');
/* نقشه‌ی پایه‌ی برداری: پروجکشن محلی، شبکه‌ی مختصات، مقیاس و شمال. بدون نیاز به اینترنت و در چاپ کاملاً شفاف */
export function mapBase(pts, w, h, o) {
  o = o || {};
  const pad = o.pad || { l: 50, r: 16, t: 16, b: 30 };
  let mnLa = 1e9,
    mxLa = -1e9,
    mnLo = 1e9,
    mxLo = -1e9;
  pts.forEach((p) => {
    if (p[0] < mnLa) mnLa = p[0];
    if (p[0] > mxLa) mxLa = p[0];
    if (p[1] < mnLo) mnLo = p[1];
    if (p[1] > mxLo) mxLo = p[1];
  });
  const k = Math.max(0.05, Math.cos(rad((mnLa + mxLa) / 2))),
    minM = o.minM || 150;
  if ((mxLa - mnLa) * 110540 < minM) {
    const c = (mxLa + mnLa) / 2,
      hh = minM / 110540 / 2;
    mnLa = c - hh;
    mxLa = c + hh;
  }
  if ((mxLo - mnLo) * k * 111320 < minM) {
    const c = (mxLo + mnLo) / 2,
      hh = minM / 111320 / k / 2;
    mnLo = c - hh;
    mxLo = c + hh;
  }
  const sw = (mxLo - mnLo) * k,
    sh = mxLa - mnLa,
    aw = w - pad.l - pad.r,
    ah = h - pad.t - pad.b,
    sc = Math.min(aw / sw, ah / sh) * (o.fit || 0.9);
  const ox = pad.l + (aw - sw * sc) / 2,
    oy = pad.t + (ah - sh * sc) / 2;
  const X = (lo) => ox + (lo - mnLo) * k * sc,
    Y = (la) => oy + (mxLa - la) * sc,
    inv = (x, y) => ({ lon: mnLo + (x - ox) / (k * sc), lat: mxLa - (y - oy) / sc }),
    mpp = 110540 / sc;
  const uid = nextUid(),
    la0 = inv(0, h - pad.b).lat,
    la1 = inv(0, pad.t).lat,
    lo0 = inv(pad.l, 0).lon,
    lo1 = inv(w - pad.r, 0).lon;
  const steps = [0.0002, 0.0005, 0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10];
  const step = steps.find((s) => (la1 - la0) / s <= 5 && (lo1 - lo0) / s <= 6) || 10,
    dec = Math.max(0, Math.ceil(-Math.log10(step) - 1e-9));
  let g = `<defs><clipPath id="mc${uid}"><rect x="${pad.l}" y="${pad.t}" width="${aw}" height="${ah}"/></clipPath></defs><rect x="0" y="0" width="${w}" height="${h}" rx="10" fill="var(--card)"/><rect x="${pad.l}" y="${pad.t}" width="${aw}" height="${ah}" fill="var(--mapbg,#f1f6fb)"/>`;
  if (!o.noGrid) {
    let gl = '',
      tx = '';
    for (let q = Math.ceil(la0 / step); q * step <= la1; q++) {
      const v = q * step,
        y = Y(v);
      if (y < pad.t || y > h - pad.b) continue;
      gl += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}"/>`;
      tx += `<text x="${pad.l - 6}" y="${(y + 3.5).toFixed(1)}" text-anchor="end">${v.toFixed(dec)}°${v < 0 ? 'S' : 'N'}</text>`;
    }
    for (let q = Math.ceil(lo0 / step); q * step <= lo1; q++) {
      const v = q * step,
        x = X(v);
      if (x < pad.l || x > w - pad.r) continue;
      gl += `<line y1="${pad.t}" y2="${h - pad.b}" x1="${x.toFixed(1)}" x2="${x.toFixed(1)}"/>`;
      tx += `<text x="${x.toFixed(1)}" y="${h - pad.b + 14}" text-anchor="middle">${v.toFixed(dec)}°${v < 0 ? 'W' : 'E'}</text>`;
    }
    g += `<g stroke="var(--line)" stroke-width=".7" stroke-dasharray="3 4" opacity=".9">${gl}</g><g font-size="10" fill="var(--muted)" font-family="inherit">${tx}</g>`;
  }
  const clip = `clip-path="url(#mc${uid})"`;
  const frame = `<rect x="${pad.l}" y="${pad.t}" width="${aw}" height="${ah}" fill="none" stroke="var(--faint)" stroke-width="1"/>`;
  return { X, Y, inv, mpp, w, h, pad, k, sc, bg: g, clip, frame, aw, ah, uid };
}
export function mapExtras(B, unit) {
  const w = B.w,
    h = B.h,
    pad = B.pad;
  const cand =
    unit === 'nm'
      ? [0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 20, 50, 100, 200].map((x) => x * 1852)
      : [
          5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 50000,
          100000, 200000, 500000,
        ];
  let Lm = cand[0];
  for (const c of cand) {
    if (c / B.mpp <= 140) Lm = c;
    else break;
  }
  const px = Lm / B.mpp,
    x0 = pad.l + 10,
    y0 = h - pad.b - 12;
  const lab =
    unit === 'nm'
      ? fa(+(Lm / 1852).toFixed(2)) + ' nm'
      : Lm >= 1000
        ? fa(Lm / 1000) + ' km'
        : fa(Lm) + ' m';
  const sb = `<g><rect x="${x0 - 6}" y="${y0 - 22}" width="${px + 12 + Math.max(0, lab.length * 6.5 - px)}" height="34" rx="6" fill="var(--card)" opacity=".85"/><rect x="${x0}" y="${y0}" width="${(px / 2).toFixed(1)}" height="5" fill="var(--ink)"/><rect x="${(x0 + px / 2).toFixed(1)}" y="${y0}" width="${(px / 2).toFixed(1)}" height="5" fill="#fff" stroke="var(--ink)" stroke-width="1"/><rect x="${x0}" y="${y0}" width="${px.toFixed(1)}" height="5" fill="none" stroke="var(--ink)" stroke-width="1"/><text x="${x0}" y="${y0 - 5}" font-size="10" fill="var(--ink)" font-family="inherit">${lab}</text></g>`;
  const na = `<g transform="translate(${w - pad.r - 20} ${pad.t + 30})"><circle r="16" fill="var(--card)" opacity=".85"/><path d="M0 -13 L5.5 7 L0 3.5 L-5.5 7Z" fill="var(--ink)"/><text y="-17" text-anchor="middle" font-size="10" font-weight="700" fill="var(--ink)" font-family="inherit" stroke="var(--card)" stroke-width="3" paint-order="stroke">N</text></g>`;
  return sb + na;
}
export const arrowAt = (x, y, ang, c) =>
  `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(0)})"><path d="M-4.5 -4.5 L3 0 L-4.5 4.5" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M-4.5 -4.5 L3 0 L-4.5 4.5" fill="none" stroke="${c || '#202124'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></g>`;
/* ---------- نقشه‌ی مسیر دریایی ---------- */
export function routeMapSvg(P, rows, labf, etaTxt) {
  const W = 704,
    H = Math.round(Math.min(520, Math.max(300, W * 0.62)));
  const all = P.map((p) => [p.lat, p.lon]).concat(rows.map((r) => [r.lat, r.lon]));
  const B = mapBase(all, W, H, { minM: 3000, pad: { l: 56, r: 20, t: 18, b: 34 } });
  let g = B.bg,
    layer = '';
  /* نقاط مرجع (بنادر و جزایر آشنا) */
  const bb = {
    la0: B.inv(0, H - B.pad.b).lat,
    la1: B.inv(0, B.pad.t).lat,
    lo0: B.inv(B.pad.l, 0).lon,
    lo1: B.inv(W - B.pad.r, 0).lon,
  };
  const refs = MPORTS.map((p) => ({ n: p[0], lat: p[1], lon: p[2] }))
    .concat(getFavs())
    .filter(
      (p) =>
        p.lat >= bb.la0 &&
        p.lat <= bb.la1 &&
        p.lon >= bb.lo0 &&
        p.lon <= bb.lo1 &&
        !P.some((q) => Math.hypot(B.X(q.lon) - B.X(p.lon), B.Y(q.lat) - B.Y(p.lat)) < 14),
    )
    .slice(0, 14);
  refs.forEach((p) => {
    const x = B.X(p.lon),
      y = B.Y(p.lat);
    layer += `<g><rect x="${(x - 3.5).toFixed(1)}" y="${(y - 3.5).toFixed(1)}" width="7" height="7" fill="#9aa0a6" stroke="#fff" stroke-width="1" transform="rotate(45 ${x.toFixed(1)} ${y.toFixed(1)})"/><text x="${(x + 7).toFixed(1)}" y="${(y + 3.5).toFixed(1)}" font-size="9.5" fill="#5f6368" font-family="inherit" stroke="var(--mapbg,#f1f6fb)" stroke-width="3" paint-order="stroke">${esc(p.n)}</text></g>`;
  });
  const col = (l) => (l < 0 ? '#80868b' : LVC[l]);
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1],
      b = rows[i];
    layer += `<line x1="${B.X(a.lon).toFixed(1)}" y1="${B.Y(a.lat).toFixed(1)}" x2="${B.X(b.lon).toFixed(1)}" y2="${B.Y(b.lat).toFixed(1)}" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`;
  }
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1],
      b = rows[i];
    layer += `<line x1="${B.X(a.lon).toFixed(1)}" y1="${B.Y(a.lat).toFixed(1)}" x2="${B.X(b.lon).toFixed(1)}" y2="${B.Y(b.lat).toFixed(1)}" stroke="${col(Math.max(a.lv, b.lv))}" stroke-width="4.4" stroke-linecap="round"/>`;
  }
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1],
      b = P[i],
      mx = (B.X(a.lon) + B.X(b.lon)) / 2,
      my = (B.Y(a.lat) + B.Y(b.lat)) / 2,
      ang = (Math.atan2(B.Y(b.lat) - B.Y(a.lat), B.X(b.lon) - B.X(a.lon)) * 180) / Math.PI;
    layer += arrowAt(mx, my, ang);
  }
  rows.forEach((r) => {
    if (r.wp < 0)
      layer += `<circle cx="${B.X(r.lon).toFixed(1)}" cy="${B.Y(r.lat).toFixed(1)}" r="2.8" fill="${col(r.lv)}" stroke="#fff" stroke-width="1"/>`;
  });
  P.forEach((p, i) => {
    const r = rows.find((x) => x.wp === i),
      x = B.X(p.lon),
      y = B.Y(p.lat),
      right = x < W * 0.62,
      tx = right ? x + 16 : x - 16,
      an = right ? 'start' : 'end';
    layer += `<g><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11" fill="${col(r ? r.lv : -1)}" stroke="#fff" stroke-width="2.2"/><text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#fff" font-family="inherit">${labf(i)}</text>
      <text x="${tx.toFixed(1)}" y="${(y - 1).toFixed(1)}" text-anchor="${an}" font-size="11" font-weight="700" fill="var(--ink)" font-family="inherit" stroke="var(--mapbg,#f1f6fb)" stroke-width="3.5" paint-order="stroke">${esc(p.n)}</text>
      ${etaTxt[i] ? `<text x="${tx.toFixed(1)}" y="${(y + 11).toFixed(1)}" text-anchor="${an}" font-size="9.5" fill="var(--muted)" font-family="inherit" stroke="var(--mapbg,#f1f6fb)" stroke-width="3" paint-order="stroke">${etaTxt[i]}</text>` : ''}</g>`;
  });
  g += `<g ${B.clip}>${layer}</g>${B.frame}${mapExtras(B, 'nm')}`;
  return `<svg class="trmap" viewBox="0 0 ${W} ${H}" role="img" aria-label="نقشه‌ی مسیر دریایی">${g}</svg>`;
}
export function levelStrip(rows, total, wps) {
  const W = 704,
    H = 70,
    L = 14,
    R = 14,
    x = (n) => L + (W - L - R) * (total ? n / total : 0);
  let g = '';
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1],
      b = rows[i],
      lv = Math.max(a.lv, b.lv);
    g += `<rect x="${x(a.nm).toFixed(1)}" y="26" width="${Math.max(0.5, x(b.nm) - x(a.nm) + 0.4).toFixed(1)}" height="20" fill="${lv < 0 ? '#9aa0a6' : LVC[lv]}"/>`;
  }
  wps.forEach((w) => {
    g += `<line x1="${x(w.nm).toFixed(1)}" x2="${x(w.nm).toFixed(1)}" y1="20" y2="52" stroke="#202124" stroke-width="1.4"/><text x="${x(w.nm).toFixed(1)}" y="14" text-anchor="middle" font-weight="700" font-size="11" fill="#202124">${w.l}</text><text x="${x(w.nm).toFixed(1)}" y="64" text-anchor="middle" font-size="10">${fa(Math.round(w.nm))}</text>`;
  });
  return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="نوار وضعیت طول مسیر"><g font-family="inherit" fill="var(--muted)">${g}</g></svg>`;
}
export function winStripSvg(wins, start) {
  const W = 704,
    H = 88,
    L = 8,
    R = 8,
    n = wins.length,
    cw = (W - L - R) / n;
  let g = '';
  wins.forEach((w, i) => {
    const d = new Date(w.t),
      x = L + i * cw,
      sel = Math.abs(w.t - start) < 1.5 * 36e5;
    g += `<rect x="${x.toFixed(1)}" y="30" width="${(cw - 1.5).toFixed(1)}" height="34" rx="3" fill="${w.lv < 0 ? '#bdc1c6' : LVC[w.lv]}" ${sel ? 'stroke="#202124" stroke-width="2.4"' : ''}/>`;
    if (i % 2 === 0)
      g += `<text x="${(x + cw / 2).toFixed(1)}" y="78" text-anchor="middle" font-size="10">${fa(p2(d.getHours()))}</text>`;
    if (d.getHours() < 3 || i === 0)
      g += `<text x="${x.toFixed(1)}" y="20" text-anchor="start" font-size="10.5" font-weight="700" fill="var(--ink)">${new Intl.DateTimeFormat('fa-IR', { weekday: 'short', day: 'numeric', month: 'short' }).format(w.t)}</text><line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="24" y2="68" stroke="var(--faint)" stroke-width=".6" stroke-dasharray="2 2"/>`;
  });
  return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="زمان‌های حرکت"><g font-family="inherit" fill="var(--muted)">${g}</g></svg>`;
}
