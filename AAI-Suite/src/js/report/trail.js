import { esc, fa } from '../core/dom.js';
import { rad } from '../marine/route.js';
import { svgChart } from './chart.js';
import { avg, coordDms, coordTxt, flagG, flagIcon, ltr, nz, pct1, whenTxt } from './format.js';
import { arrowAt, brg, brgTxt, mapBase, mapExtras } from './map.js';
import { KINDS, MARKS, fDT, fdist, fdur, fspd, hmm } from '../trail/store.js';

/* ======================= ردپا: پرچم‌ها، نقشه‌ی غنی، آمار و گزارش ======================= */
export const FLAGC = {
  hazard: '#d93025',
  anchor: '#1a73e8',
  buoy: '#e8710a',
  fork: '#9334e6',
  water: '#0891b2',
  other: '#5f6368',
  mob: '#b80000',
};
export const MARKN = Object.fromEntries(MARKS.map(([k, n]) => [k, n.replace(/^\S+\s/, '')]));
export const pctl = (a, p) => {
  if (!a.length) return null;
  const s = a.slice().sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))];
};
export function nearestIdx(pts, lat, lon) {
  const k = Math.cos(rad(lat));
  let bi = 0,
    bd = 1e18;
  for (let i = 0; i < pts.length; i++) {
    const dy = pts[i][0] - lat,
      dx = (pts[i][1] - lon) * k,
      d = dx * dx + dy * dy;
    if (d < bd) {
      bd = d;
      bi = i;
    }
  }
  return bi;
}
function ascDesc(alt) {
  const v = alt.filter(nz);
  if (v.length < 5) return null;
  const sm = [];
  for (let i = 0; i < v.length; i++) {
    let s = 0,
      c = 0;
    for (let j = Math.max(0, i - 2); j <= Math.min(v.length - 1, i + 2); j++) {
      s += v[j];
      c++;
    }
    sm.push(s / c);
  }
  let up = 0,
    dn = 0,
    ref = sm[0];
  for (let i = 1; i < sm.length; i++) {
    const d = sm[i] - ref;
    if (d >= 3) {
      up += d;
      ref = sm[i];
    } else if (d <= -3) {
      dn -= d;
      ref = sm[i];
    }
  }
  return { up, dn, min: Math.min(...v), max: Math.max(...v) };
}
/* همه‌ی آمارهای یک مسیر در یک جا: مسافت تجمعی، سرعت، پرچم‌های مرتب‌شده روی مسیر، تقسیم‌های مساوی */
export function trackStats(t) {
  const pts = t.pts,
    n = pts.length,
    K = KINDS[t.kind] || KINDS.walk;
  const cum = new Array(n).fill(0),
    tt = new Array(n).fill(0),
    vs = new Array(n).fill(0);
  let mov = 0;
  for (let i = 1; i < n; i++) {
    const d = hmm(pts[i - 1], pts[i]),
      dt = (pts[i][2] - pts[i - 1][2]) / 1000;
    cum[i] = cum[i - 1] + (d >= 1 ? d : 0);
    tt[i] = (pts[i][2] - pts[0][2]) / 1000;
    const v = dt > 0 ? d / dt : 0;
    vs[i] = v < K.maxV * 1.6 ? v : vs[i - 1];
    if (dt > 0 && v > 0.3 && v < 80) mov += dt;
  }
  const vsm = vs.map((_, i) => {
    let s = 0,
      c = 0;
    for (let j = Math.max(1, i - 2); j <= Math.min(n - 1, i + 2); j++) {
      s += vs[j];
      c++;
    }
    return c ? s / c : 0;
  });
  const total = cum[n - 1] || 0,
    dur = n > 1 ? (pts[n - 1][2] - pts[0][2]) / 1000 : 0,
    durRec = t.dur || dur;
  const alt = pts.map((p) => p[4]),
    altOk = alt.filter(nz).length >= Math.max(5, n * 0.6),
    ad = altOk ? ascDesc(alt) : null;
  const accs = pts.map((p) => p[3]).filter(nz);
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
  const bboxW = hmm([(mnLa + mxLa) / 2, mnLo], [(mnLa + mxLa) / 2, mxLo]),
    bboxH = hmm([mnLa, mnLo], [mxLa, mnLo]);
  const straight = n > 1 ? hmm(pts[0], pts[n - 1]) : 0;
  const dts = [];
  for (let i = 1; i < n; i++) {
    const d = (pts[i][2] - pts[i - 1][2]) / 1000;
    if (d > 0) dts.push(d);
  }
  const movSp = pctl(
    vsm.filter((v) => v > 0.3),
    0.95,
  );
  /* پرچم‌ها: شماره بر اساس ترتیب روی مسیر */
  const fl = (t.marks || [])
    .map((m, ix) => {
      const ni = nearestIdx(pts, m.lat, m.lon);
      return { ...m, ix, ni };
    })
    .sort((a, b) => a.ni - b.ni || a.t - b.t);
  fl.forEach((f, k) => {
    f.n = k + 1;
    f.col = FLAGC[f.type] || FLAGC.other;
    f.cum = cum[f.ni];
    f.tt = tt[f.ni];
    f.off = hmm(pts[f.ni], [f.lat, f.lon]);
    f.alt2 = f.alt != null ? f.alt : pts[f.ni][4];
    f.dPrev = k ? f.cum - fl[k - 1].cum : null;
    f.bPrev = k
      ? brg({ lat: fl[k - 1].lat, lon: fl[k - 1].lon }, { lat: f.lat, lon: f.lon })
      : null;
    f.when = t.imp || f.imp ? pts[f.ni][2] : f.t;
  });
  /* تقسیم‌های مساوی */
  const base = K.u === 'nm' ? 1852 : 1000,
    mult =
      [0.1, 0.2, 0.25, 0.5, 1, 2, 5, 10, 20, 50, 100, 200].find((m) => total / (base * m) <= 20) ||
      200,
    U = base * mult;
  const splits = [];
  let nb = U,
    pt = 0,
    lastC = 0;
  for (let i = 1; i < n && total > U * 0.5; i++) {
    while (cum[i] >= nb && cum[i] > cum[i - 1]) {
      const fr = (nb - cum[i - 1]) / (cum[i] - cum[i - 1]),
        tm = tt[i - 1] + fr * (tt[i] - tt[i - 1]);
      splits.push({ n: splits.length + 1, dist: U, dt: tm - pt, end: nb, i, alt: alt[i] });
      pt = tm;
      lastC = nb;
      nb += U;
    }
  }
  if (n > 1 && total - lastC > U * 0.15 && total > 0)
    splits.push({
      n: splits.length + 1,
      dist: total - lastC,
      dt: tt[n - 1] - pt,
      end: total,
      i: n - 1,
      alt: alt[n - 1],
      partial: true,
    });
  return {
    n,
    K,
    cum,
    tt,
    vs,
    vsm,
    total,
    dur,
    durRec,
    mov,
    altOk,
    ad,
    accs,
    bbox: { mnLa, mxLa, mnLo, mxLo },
    bboxW,
    bboxH,
    straight,
    dts,
    movSp,
    fl,
    splits,
    splitU: U,
  };
}
export const spdCol = (v, vmax) =>
  `hsl(${((1 - Math.max(0, Math.min(1, v / vmax))) * 220).toFixed(0)} 78% 46%)`;
/* ---------- نقشه‌ی پرچم‌دار ---------- */
export function trackMap(t, S, o) {
  o = o || {};
  const pts = t.pts,
    K = S.K,
    n = pts.length,
    thumb = !!o.thumb,
    W = o.w || 704;
  if (n < 2) return `<div class="msg">برای رسم نقشه حداقل دو نقطه لازم است.</div>`;
  const ex = [];
  S.fl.forEach((f) => ex.push([f.lat, f.lon]));
  if (o.live) ex.push([o.live.lat, o.live.lon]);
  const all = pts.map((p) => [p[0], p[1]]).concat(ex);
  const bb = S.bbox,
    kk = Math.max(0.05, Math.cos(rad((bb.mnLa + bb.mxLa) / 2))),
    aspect = Math.max(
      0.35,
      Math.min(3, ((bb.mxLo - bb.mnLo) * kk) / Math.max(1e-9, bb.mxLa - bb.mnLa)),
    );
  const padv = thumb ? { l: 6, r: 6, t: 26, b: 6 } : { l: 54, r: 18, t: 44, b: 34 };
  const H =
    o.h ||
    Math.round(
      Math.max(
        thumb ? 110 : 300,
        Math.min(
          o.maxH || (thumb ? 190 : 580),
          (W - padv.l - padv.r) / aspect / 0.9 + padv.t + padv.b,
        ),
      ),
    );
  const B = mapBase(all, W, H, { pad: padv, minM: 100, noGrid: thumb, fit: thumb ? 0.86 : 0.84 });
  let g = B.bg,
    L = '';
  const step = Math.max(1, Math.floor(n / 700)),
    ids = [];
  for (let i = 0; i < n; i += step) ids.push(i);
  if (ids[ids.length - 1] !== n - 1) ids.push(n - 1);
  const px = (i) => B.X(pts[i][1]),
    py = (i) => B.Y(pts[i][0]);
  const vmax = Math.max(
    0.5,
    pctl(
      S.vsm.filter((v) => v > 0.2),
      0.95,
    ) || 0.5,
  );
  L += `<polyline fill="none" stroke="#fff" stroke-width="${thumb ? 5 : 8}" stroke-linecap="round" stroke-linejoin="round" opacity=".95" points="${ids.map((i) => px(i).toFixed(1) + ',' + py(i).toFixed(1)).join(' ')}"/>`;
  for (let q = 1; q < ids.length; q++) {
    const a = ids[q - 1],
      b = ids[q];
    let v = 0,
      c = 0;
    for (let j = a + 1; j <= b; j++) {
      v += S.vsm[j];
      c++;
    }
    v = c ? v / c : 0;
    L += `<line x1="${px(a).toFixed(1)}" y1="${py(a).toFixed(1)}" x2="${px(b).toFixed(1)}" y2="${py(b).toFixed(1)}" stroke="${o.plain ? 'var(--accent)' : spdCol(v, vmax)}" stroke-width="${thumb ? 2.6 : 4.2}" stroke-linecap="round"/>`;
  }
  if (!thumb) {
    let acc = 0;
    for (let q = 1; q < ids.length; q++) {
      const a = ids[q - 1],
        b = ids[q],
        dx = px(b) - px(a),
        dy = py(b) - py(a),
        len = Math.hypot(dx, dy);
      acc += len;
      if (acc >= 105 && len > 3) {
        acc = 0;
        L += arrowAt(
          (px(a) + px(b)) / 2,
          (py(a) + py(b)) / 2,
          (Math.atan2(dy, dx) * 180) / Math.PI,
        );
      }
    }
    /* نشانه‌های مسافت */
    const cands =
      K.u === 'nm'
        ? [0.1, 0.25, 0.5, 1, 2, 5, 10, 20, 50].map((x) => x * 1852)
        : [50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 50000, 100000];
    const cd = cands.find((c) => S.total / c <= 9) || cands[cands.length - 1];
    let tickMeta = '';
    if (S.total > cd * 0.9) {
      tickMeta =
        K.u === 'nm'
          ? 'هر ' + fa(+(cd / 1852).toFixed(2)) + ' nm'
          : cd >= 1000
            ? 'هر ' + fa(cd / 1000) + ' km'
            : 'هر ' + fa(cd) + ' m';
      for (let j = 1; j * cd < S.total - cd * 0.2; j++) {
        const target = j * cd;
        let i = 1;
        while (i < n - 1 && S.cum[i] < target) i++;
        const f = (target - S.cum[i - 1]) / Math.max(1e-6, S.cum[i] - S.cum[i - 1]),
          la = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f,
          lo = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f,
          x = B.X(lo),
          y = B.Y(la),
          lab =
            K.u === 'nm'
              ? fa(+(target / 1852).toFixed(2))
              : cd >= 1000
                ? fa(+(target / 1000).toFixed(1))
                : fa(target);
        L += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.4" fill="#fff" stroke="var(--ink)" stroke-width="1.4"/><text x="${(x + 6).toFixed(1)}" y="${(y + 14).toFixed(1)}" font-size="10" font-weight="600" fill="var(--ink)" font-family="inherit" stroke="var(--mapbg,#f1f6fb)" stroke-width="3" paint-order="stroke">${lab}</text>`;
      }
    }
    o._tick = tickMeta;
  }
  /* شروع و پایان */
  const sx = px(0),
    sy = py(0),
    ex2 = px(n - 1),
    ey2 = py(n - 1),
    close = Math.hypot(sx - ex2, sy - ey2) < 22;
  const chk = (x, y, h, d) => {
    let c = '';
    for (let r = 0; r < 2; r++)
      for (let q = 0; q < 4; q++)
        c += `<rect x="${d > 0 ? q * 6.5 : -26 + q * 6.5}" y="${-h + r * 7}" width="6.5" height="7" fill="${(r + q) % 2 ? '#fff' : '#202124'}"/>`;
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><line x1="0" y1="-1" x2="0" y2="${-h}" stroke="#37474f" stroke-width="1.7" stroke-linecap="round"/>${c}<rect x="${d > 0 ? 0 : -26}" y="${-h}" width="26" height="14" fill="none" stroke="#202124" stroke-width="1"/><circle r="4.4" fill="#202124" stroke="#fff" stroke-width="1.6"/></g>`;
  };
  const hS = thumb ? 20 : 34;
  L +=
    flagG(sx, sy, '▶', '#188038', { h: hS, w: thumb ? 20 : 26, fs: 9, aria: 'شروع' }) +
    chk(ex2, ey2, close ? hS + 14 : hS, close ? 1 : -1);
  if (!thumb) {
    /* پرچم‌ها با جلوگیری از هم‌پوشانی */
    const placed = [];
    S.fl.forEach((f) => {
      const x = B.X(f.lon),
        y = B.Y(f.lat);
      let near = 0;
      placed.forEach((p) => {
        if (Math.abs(p.x - x) < 24 && Math.abs(p.y - y) < 44) near++;
      });
      placed.push({ x, y });
      let h = 26 + (near % 4) * 11;
      if (y - h < 8) h = Math.max(14, y - 8);
      const d = x > W - pad2(B) - 34 ? -1 : 1;
      L += flagG(x, y, fa(f.n), f.col, {
        h,
        dir: d,
        k: f.n,
        w: 26,
        aria: 'پرچم ' + f.n + ' ' + (MARKN[f.type] || '') + ' ' + (f.note || ''),
        cls: o.hl === f.n ? 'hl' : '',
      });
    });
  } else
    S.fl.forEach((f) => {
      L += `<circle cx="${B.X(f.lon).toFixed(1)}" cy="${B.Y(f.lat).toFixed(1)}" r="3.4" fill="${f.col}" stroke="#fff" stroke-width="1.2"/>`;
    });
  if (o.live) {
    const x = B.X(o.live.lon),
      y = B.Y(o.live.lat),
      r = Math.max(7, Math.min(60, (o.live.acc || 0) / B.mpp));
    L += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="#1a73e8" opacity=".14"/><g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${o.live.hdg == null ? 0 : o.live.hdg.toFixed(0)})">${o.live.hdg != null ? '<path d="M0 -17 L7 -4 L-7 -4Z" fill="#1a73e8"/>' : ''}<circle r="7" fill="#1a73e8" stroke="#fff" stroke-width="2.6"/></g>`;
  }
  g += `<g ${B.clip}>${L}</g>${B.frame}`;
  if (!thumb) {
    g += mapExtras(B, K.u === 'nm' ? 'nm' : 'm');
    /* راهنمای رنگ سرعت */
    const gid = 'sg' + B.uid,
      gx = W - B.pad.r - 136,
      gy = H - B.pad.b - 16;
    g += `<defs><linearGradient id="${gid}" x1="0" x2="1">${[0, 0.25, 0.5, 0.75, 1].map((r) => `<stop offset="${r}" stop-color="hsl(${(1 - r) * 220} 78% 46%)"/>`).join('')}</linearGradient></defs><g font-family="inherit"><rect x="${gx - 6}" y="${gy - 16}" width="132" height="34" rx="6" fill="var(--card)" opacity=".88"/><rect x="${gx}" y="${gy}" width="120" height="7" rx="3.5" fill="url(#${gid})"/><text x="${gx}" y="${gy - 4}" font-size="9.5" fill="var(--ink)">سرعت</text><text x="${gx}" y="${gy + 16}" font-size="9" fill="var(--muted)" text-anchor="start">۰</text><text x="${gx + 120}" y="${gy + 16}" font-size="9" fill="var(--muted)" text-anchor="end">${fspd(vmax, K.sp)}</text></g>`;
    g += `<text x="${B.pad.l + 8}" y="${B.pad.t + 15}" font-size="10.5" fill="var(--muted)" font-family="inherit">${fa((S.bboxW / 1000).toFixed(S.bboxW < 10000 ? 2 : 1))} × ${fa((S.bboxH / 1000).toFixed(S.bboxH < 10000 ? 2 : 1))} km</text>`;
  }
  if (o.keepInv) MAPINV = B.inv;
  return `<svg class="trmap" viewBox="0 0 ${W} ${H}" role="img" aria-label="نقشه‌ی مسیر با پرچم‌ها و نشانه‌های مسافت">${g}</svg>`;
}
export let MAPINV = null;
const pad2 = (B) => B.pad.r;
/* ---------- نمودارهای سرعت و ارتفاع با پرچم ---------- */
export function trackCharts(t, S, w) {
  const K = S.K,
    u = K.u === 'nm' ? 1852 : 1000,
    uu = K.u === 'nm' ? 'nm' : 'km',
    n = S.n,
    ds = Math.max(1, Math.floor(n / 400)),
    idx = [];
  for (let i = 0; i < n; i += ds) idx.push(i);
  if (idx[idx.length - 1] !== n - 1) idx.push(n - 1);
  const xs = idx.map((i) => S.cum[i] / u),
    vk = (v) => v * (K.sp === 'kn' ? 1.94384 : 3.6),
    fl = S.fl.map((f) => ({ x: f.cum / u, n: fa(f.n), color: f.col }));
  const out = [];
  out.push({
    title: 'سرعت در طول مسیر (' + (K.sp === 'kn' ? 'گره' : 'km/h') + ')',
    svg: svgChart({
      w: w || 704,
      h: 215,
      xs,
      x0: 0,
      x1: Math.max(1e-6, S.total / u),
      series: [{ xs, ys: idx.map((i) => vk(S.vsm[i])), color: '#1a73e8', fill: true, w: 2 }],
      flags: fl,
      yFmt: (v) => fa(Math.round(v)),
      xFmt: (v) => fa(+v.toFixed(2)),
      xTitle: uu,
      yTitle: K.sp === 'kn' ? 'kn' : 'km/h',
      label: 'نمودار سرعت',
    }),
  });
  if (S.altOk)
    out.push({
      title: 'نیم‌رخ ارتفاع (متر)',
      svg: svgChart({
        w: w || 704,
        h: 215,
        xs,
        x0: 0,
        x1: Math.max(1e-6, S.total / u),
        series: [{ xs, ys: idx.map((i) => t.pts[i][4]), color: '#188038', fill: true, w: 2 }],
        flags: fl,
        yFmt: (v) => fa(Math.round(v)),
        xFmt: (v) => fa(+v.toFixed(2)),
        xTitle: uu,
        yTitle: 'm',
        minSpan: 10,
        label: 'نمودار ارتفاع',
      }),
    });
  return out;
}
export const flagLegendHtml = (S) => {
  const c = {};
  S.fl.forEach((f) => (c[f.type] = (c[f.type] || 0) + 1));
  return Object.keys(c)
    .map(
      (k) =>
        `<span class="fkey">${flagIcon('', FLAGC[k] || FLAGC.other, 16)} ${MARKN[k] || k} <b>${fa(c[k])}</b></span>`,
    )
    .join('');
};
/* ---------- گزارش مسیر ---------- */
export function rpTrack(t, opt) {
  opt = opt || {};
  if (!t || !t.pts || t.pts.length < 2) return null;
  const S = trackStats(t),
    K = S.K,
    u = K.u,
    sp = K.sp,
    uu = u === 'nm' ? 1852 : 1000,
    ul = u === 'nm' ? 'nm' : 'km';
  const mapO = {};
  const mapSvg2 = trackMap(t, S, mapO);
  const B = [];
  if (opt.live)
    B.push({
      type: 'callout',
      tone: 'warn',
      title: 'نسخه‌ی لحظه‌ای:',
      t: 'این گزارش حین ضبط ساخته شده و فقط تا همین لحظه را دربر می‌گیرد. پس از پایان ضبط، گزارش نهایی را دوباره بگیرید.',
    });
  const moving = S.mov,
    stopped = Math.max(0, S.durRec - S.mov);
  const kp = [
    {
      l: 'مسافت',
      v: fdist(t.dist || S.total, u),
      s: ul === 'nm' ? fa(((t.dist || S.total) / 1000).toFixed(2)) + ' km' : '',
      tone: 'info',
    },
    { l: 'مدت ضبط', v: fdur(S.durRec) },
    { l: 'زمان حرکت', v: fdur(moving), s: pct1(S.durRec ? moving / S.durRec : 0) + ' زمان' },
    { l: 'زمان توقف', v: fdur(stopped) },
    { l: 'میانگین در حرکت', v: fspd((t.dist || S.total) / Math.max(1, moving), sp) },
    { l: 'میانگین کلی', v: fspd((t.dist || S.total) / Math.max(1, S.durRec), sp) },
    { l: 'بیشینه‌ی سرعت', v: fspd(t.max || pctl(S.vs, 1) || 0, sp) },
    {
      l: 'پرچم‌ها',
      v: fa(S.fl.length),
      s: S.fl.length ? fa(new Set(S.fl.map((f) => f.type)).size) + ' نوع' : '',
      tone: S.fl.length ? 'warn' : '',
    },
  ];
  if (S.ad)
    kp.push(
      {
        l: 'صعود / نزول',
        v: ltr('+' + fa(Math.round(S.ad.up)) + ' / −' + fa(Math.round(S.ad.dn)) + ' m'),
      },
      {
        l: 'کمینه / بیشینه‌ی ارتفاع',
        v: ltr(fa(Math.round(S.ad.min)) + ' / ' + fa(Math.round(S.ad.max)) + ' m'),
      },
    );
  B.push({ type: 'kpis', items: kp, cols: 4 });
  B.push({
    type: 'h',
    t: 'نقشه‌ی مسیر و پرچم‌ها',
    s:
      'رنگ مسیر = سرعت، فلش = جهت حرکت، دایره‌های سفید = نشانه‌ی مسافت' +
      (mapO._tick ? ' (' + mapO._tick + ')' : '') +
      '. پرچم سبز ▶ شروع و پرچم شطرنجی پایان است.',
  });
  B.push({ type: 'fig', svg: mapSvg2, legend: S.fl.length ? null : null });
  if (S.fl.length) B.push({ type: 'html', h: `<div class="fkeys">${flagLegendHtml(S)}</div>` });
  /* پرچم‌ها */
  if (S.fl.length) {
    B.push({
      type: 'h',
      t: 'فهرست پرچم‌ها',
      s: 'شماره‌ها به ترتیب قرارگیری روی مسیر است. «فاصله از قبلی» طول پیموده‌شده روی مسیر است و «جهت» زاویه‌ی مستقیم از پرچم قبلی (درجه‌ی حقیقی).',
    });
    B.push({
      type: 'table',
      cls: 'sm',
      head: [
        'پرچم',
        { t: 'نوع', c: 'l' },
        { t: 'یادداشت', c: 'l' },
        { t: 'مختصات', c: 'l' },
        { t: 'از شروع', s: ul },
        { t: 'زمان از شروع' },
        { t: 'از پرچم قبلی', s: ul },
        { t: 'جهت' },
        { t: 'ارتفاع', s: 'm' },
      ],
      rows: S.fl.map((f) => [
        { h: flagIcon(fa(f.n), f.col, 26) },
        { h: esc(MARKN[f.type] || f.type), c: 'l' },
        { h: esc(f.note || '—'), c: 'l' },
        {
          h:
            coordTxt(f.lat, f.lon) +
            (f.off > 25
              ? `<small style="color:#e37400">${fa(Math.round(f.off))} m از مسیر</small>`
              : ''),
          c: 'l',
        },
        fa((f.cum / uu).toFixed(f.cum / uu < 10 ? 2 : 1)),
        fdur(f.tt),
        f.dPrev == null ? '—' : fa((f.dPrev / uu).toFixed(f.dPrev / uu < 10 ? 2 : 1)),
        f.bPrev == null ? '—' : brgTxt(f.bPrev),
        f.alt2 == null ? '—' : fa(Math.round(f.alt2)),
      ]),
    });
    B.push({
      type: 'table',
      cls: 'sm',
      head: [
        'پرچم',
        { t: 'زمان ثبت', c: 'l' },
        { t: 'دقت GPS هنگام ثبت' },
        { t: 'مختصات (درجه، دقیقه، ثانیه)', c: 'l' },
      ],
      rows: S.fl.map((f) => [
        { h: flagIcon(fa(f.n), f.col, 22) },
        {
          h:
            t.imp || f.imp
              ? '<span style="color:#59636e">از فایل GPX واردشده</span>'
              : whenTxt(f.t),
          c: 'l',
        },
        f.acc != null ? fa(f.acc) + ' m' : '—',
        { h: coordDms(f.lat, f.lon), c: 'l' },
      ]),
    });
  } else
    B.push({
      type: 'callout',
      tone: 'plain',
      t: 'در این مسیر پرچمی ثبت نشده است. هنگام ضبط یا دنبال‌کردن مسیر، با «📍 ثبت نقطه» خطر، لنگرگاه، شناور راهنما، دوراهی، آب یا هر نقطه‌ی مهم را علامت بزنید تا در گزارش بیاید.',
    });
  /* نمودارها */
  B.push({
    type: 'h',
    t: 'نیم‌رخ مسیر',
    s: S.fl.length ? 'پرچم‌ها روی نمودارها هم در همان فاصله‌ی خودشان نشان داده شده‌اند.' : '',
  });
  trackCharts(t, S, 704).forEach((c) => B.push({ type: 'fig', title: c.title, svg: c.svg }));
  /* تقسیم‌ها */
  if (S.splits.length >= 2) {
    const spl = S.splits;
    const fast = spl
        .filter((s) => !s.partial)
        .reduce((a, s) => (a == null || s.dist / s.dt > a.dist / a.dt ? s : a), null),
      slow = spl
        .filter((s) => !s.partial && s.dt > 0)
        .reduce((a, s) => (a == null || s.dist / s.dt < a.dist / a.dt ? s : a), null);
    B.push({
      type: 'h',
      t: 'تقسیم‌های مساوی',
      s:
        'هر ' +
        (u === 'nm'
          ? fa(+(S.splitU / 1852).toFixed(2)) + ' مایل دریایی'
          : S.splitU >= 1000
            ? fa(+(S.splitU / 1000).toFixed(2)) + ' کیلومتر'
            : fa(S.splitU) + ' متر') +
        (spl.some((s) => s.partial) ? ' • آخرین بخش ناقص است' : ''),
    });
    let prevAlt = S.altOk ? t.pts[0][4] : null;
    B.push({
      type: 'table',
      cls: 'sm',
      head: [
        'بخش',
        { t: 'مسافت', s: 'تا اینجا' },
        { t: 'زمان بخش' },
        { t: 'زمان تجمعی' },
        { t: 'سرعت' },
        ...(S.altOk ? [{ t: 'تغییر ارتفاع', s: 'm' }] : []),
      ],
      rows: spl.map((s) => {
        const al = S.altOk && nz(s.alt) && nz(prevAlt) ? s.alt - prevAlt : null;
        if (nz(s.alt)) prevAlt = s.alt;
        const isF = fast && s.n === fast.n,
          isS = slow && s.n === slow.n && slow.n !== (fast && fast.n);
        return [
          fa(s.n) + (s.partial ? ' (ناقص)' : ''),
          (u === 'nm' ? fa((s.end / 1852).toFixed(2)) : fa((s.end / 1000).toFixed(2))) + ' ' + ul,
          fdur(s.dt),
          fdur(S.tt[s.i]),
          { h: fspd(s.dt > 0 ? s.dist / s.dt : 0, sp), c: isF ? 'best' : isS ? 'warn' : '' },
          ...(S.altOk
            ? [al == null ? '—' : (al > 0 ? '+' : al < 0 ? '−' : '') + fa(Math.abs(Math.round(al)))]
            : []),
        ];
      }),
      note: fast && slow ? 'سبزتر = سریع‌ترین بخش، زرد = کندترین بخش.' : '',
    });
  }
  /* جزئیات فنی */
  const accAvg = avg(S.accs),
    accMed = pctl(S.accs, 0.5),
    accMax = S.accs.length ? Math.max(...S.accs) : null,
    dtMed = pctl(S.dts, 0.5);
  B.push({ type: 'h', t: 'جزئیات فنی' });
  B.push({
    type: 'table',
    cls: 'sm',
    head: ['مورد', { t: 'مقدار', c: 'l' }],
    rowHead: true,
    rows: [
      ['شروع', { h: whenTxt(t.pts[0][2]) + ' — ' + coordTxt(t.pts[0][0], t.pts[0][1]), c: 'l' }],
      [
        'پایان',
        {
          h: whenTxt(t.pts[S.n - 1][2]) + ' — ' + coordTxt(t.pts[S.n - 1][0], t.pts[S.n - 1][1]),
          c: 'l',
        },
      ],
      [
        'فاصله‌ی مستقیم شروع تا پایان',
        {
          h:
            fdist(S.straight, u) +
            (S.total > 0
              ? ' • ضریب پیچ‌وخم ' + fa((S.total / Math.max(1, S.straight)).toFixed(2))
              : ''),
          c: 'l',
        },
      ],
      [
        'ابعاد محدوده‌ی مسیر',
        {
          h: fa((S.bboxW / 1000).toFixed(2)) + ' × ' + fa((S.bboxH / 1000).toFixed(2)) + ' km',
          c: 'l',
        },
      ],
      [
        'تعداد نقطه‌ی ثبت‌شده',
        {
          h:
            fa(S.n) +
            (dtMed ? ' • فاصله‌ی معمول ثبت ' + fa(Math.round(dtMed)) + ' ثانیه' : '') +
            (S.total > 0
              ? ' • ' + fa((S.n / (S.total / 1000)).toFixed(1)) + ' نقطه در هر کیلومتر'
              : ''),
          c: 'l',
        },
      ],
      [
        'دقت GPS',
        {
          h: S.accs.length
            ? `میانگین ${fa(Math.round(accAvg))} m • میانه ${fa(Math.round(accMed))} m • بدترین ${fa(Math.round(accMax))} m`
            : 'نامشخص',
          c: 'l',
        },
      ],
      [
        'نوع مسیر و فیلترها',
        {
          h:
            esc(K.n) +
            ` • حداقل فاصله‌ی ثبت ${fa(K.minD)} m • حداکثر خطای پذیرفته‌شده ${fa(K.maxAcc)} m • نقطه‌ی بالاتر از سرعت ${fa(K.maxV)} m/s حذف می‌شود`,
          c: 'l',
        },
      ],
      ...(S.ad
        ? [
            [
              'ارتفاع',
              {
                h: `از ${fa(Math.round(S.ad.min))} تا ${fa(Math.round(S.ad.max))} متر • صعود ${fa(Math.round(S.ad.up))} و نزول ${fa(Math.round(S.ad.dn))} متر (پس از هموارسازی)`,
                c: 'l',
              },
            ],
          ]
        : []),
    ],
  });
  if (t.note && t.note !== 'واردشده از فایل GPX')
    (B.push({ type: 'h', t: 'یادداشت مسیر' }), B.push({ type: 'pre', t: t.note }));
  const tx = [
    `AAI Breadcrumbs — ${t.name}`,
    `${K.n} • ${fDT.format(t.t0)}`,
    `مسافت ${fdist(t.dist || S.total, u)} • مدت ${fdur(S.durRec)} • میانگین در حرکت ${fspd((t.dist || S.total) / Math.max(1, moving), sp)}`,
  ];
  S.fl.forEach((f) =>
    tx.push(
      `پرچم ${fa(f.n)} (${MARKN[f.type] || f.type}) ${f.note || ''} — ${fa((f.cum / uu).toFixed(2))} ${ul} از شروع • ${f.lat.toFixed(5)}, ${f.lon.toFixed(5)}`,
    ),
  );
  return {
    kit: 'trail',
    kitName: 'AAI Breadcrumbs',
    title: esc(t.name),
    fileTag: t.name,
    sub: esc(K.n) + ' • ' + fDT.format(t.t0) + (opt.live ? ' • در حال ضبط' : ''),
    meta: [
      ['نوع', esc(K.n)],
      ['شروع', whenTxt(t.pts[0][2])],
      ['پایان', whenTxt(t.pts[S.n - 1][2])],
      ['مسافت', fdist(t.dist || S.total, u)],
      ['مدت ضبط', fdur(S.durRec)],
      ['پرچم‌ها', fa(S.fl.length)],
    ],
    blocks: B,
    text: tx,
    foot: 'AAI Breadcrumbs • ردپا',
    disclaimer:
      'این ابزار کمکی است. در دریا جایگزین رادار، AIS، نقشه‌ی رسمی و دیده‌بان نیست و مسئولیت ناوبری با ناخدا است. در جنگل و زیر درختان انبوه خطای GPS ممکن است ۱۰ تا ۳۰ متر باشد. نقشه‌ی گزارش شماتیک است (بدون لایه‌ی زمین)؛ برای نمایش روی نقشه، فایل GPX را در برنامه‌ی نقشه‌ی خود باز کنید. مسافت و سرعت از مختصات ثبت‌شده محاسبه شده‌اند و ممکن است با کیلومترشمار وسیله اختلاف داشته باشند.',
  };
}
export function rpTrails(list) {
  if (!list.length) return null;
  const rows = list.map((t) => ({ t, S: t.pts && t.pts.length > 1 ? trackStats(t) : null }));
  const tot = (k) => rows.filter((r) => r.t.kind === k).reduce((a, r) => a + (r.t.dist || 0), 0);
  const B = [];
  B.push({
    type: 'kpis',
    items: [
      { l: 'تعداد مسیر', v: fa(list.length) },
      { l: 'مجموع مدت', v: fdur(list.reduce((a, t) => a + (t.dur || 0), 0)) },
      { l: 'پیاده / جنگل', v: fdist(tot('walk'), 'm'), tone: 'ok' },
      { l: 'خودرو', v: fdist(tot('car'), 'm'), tone: 'warn' },
      { l: 'شناور', v: fdist(tot('boat'), 'nm'), tone: 'info' },
      { l: 'کل پرچم‌ها', v: fa(list.reduce((a, t) => a + (t.marks || []).length, 0)) },
    ],
    cols: 3,
  });
  B.push({ type: 'h', t: 'فهرست مسیرها' });
  B.push({
    type: 'table',
    cls: 'sm',
    head: [
      { t: 'نام', c: 'l' },
      'نوع',
      'تاریخ',
      { t: 'مسافت' },
      { t: 'مدت' },
      { t: 'میانگین' },
      { t: 'پرچم' },
    ],
    rows: rows.map(({ t }) => {
      const K = KINDS[t.kind] || KINDS.walk;
      return [
        { h: esc(t.name), c: 'l' },
        K.n,
        fDT.format(t.t0),
        fdist(t.dist, K.u),
        fdur(t.dur),
        fspd((t.dist || 0) / Math.max(1, t.mov || t.dur), K.sp),
        fa((t.marks || []).length),
      ];
    }),
  });
  B.push({ type: 'h', t: 'نمای کلی مسیرها' });
  B.push({
    type: 'html',
    h: `<div class="gr3">${rows
      .filter((r) => r.S)
      .slice(0, 24)
      .map(({ t, S }) => {
        const K = S.K;
        return `<div class="th"><div class="thn">${esc(t.name)}</div>${trackMap(t, S, { thumb: true, w: 220, plain: true })}<div class="thm">${fdist(t.dist, K.u)} • ${fdur(t.dur)}${(t.marks || []).length ? ' • ' + fa(t.marks.length) + ' پرچم' : ''}</div></div>`;
      })
      .join('')}</div>`,
  });
  return {
    kit: 'trail',
    kitName: 'AAI Breadcrumbs',
    title: 'گزارش مسیرهای ذخیره‌شده',
    fileTag: 'مسیرها',
    sub: fa(list.length) + ' مسیر',
    meta: [
      ['تعداد مسیر', fa(list.length)],
      [
        'بازه',
        fDT.format(Math.min(...list.map((t) => t.t0))) +
          ' تا ' +
          fDT.format(Math.max(...list.map((t) => t.t0))),
      ],
      ['ذخیره‌سازی', 'روی همین دستگاه'],
    ],
    blocks: B,
    text: [
      'AAI Breadcrumbs — ' + fa(list.length) + ' مسیر',
      ...list.map(
        (t) => `${t.name} • ${fdist(t.dist, (KINDS[t.kind] || KINDS.walk).u)} • ${fdur(t.dur)}`,
      ),
    ],
    foot: 'AAI Breadcrumbs • ردپا',
  };
}
