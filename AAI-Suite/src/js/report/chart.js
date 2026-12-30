import { esc, fa } from '../core/dom.js';
import { flagG, lines2, nice, nz } from './format.js';

/* ---------- نمودار برداری عمومی ---------- */
let _uid = 0;
export const nextUid = () => ++_uid;
export function svgChart(o) {
  const W = o.w || 704,
    H = o.h || 230,
    L = o.L != null ? o.L : 50,
    R = o.R != null ? o.R : 18,
    T = o.T != null ? o.T : o.flags && o.flags.length ? 40 : 20,
    B = o.B != null ? o.B : 36;
  const S = o.series || [];
  let lo = Infinity,
    hi = -Infinity;
  const feed = (v) => {
    if (nz(v)) {
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
  };
  S.forEach((s) => {
    if (s.range) {
      s.lo.forEach(feed);
      s.hi.forEach(feed);
    } else if (s.ys) s.ys.forEach(feed);
  });
  (o.hlines || []).forEach((h) => {
    if (!h.noScale) feed(h.y);
  });
  (o.bands || []).forEach((b) => {
    if (!b.noScale) {
      feed(b.y0);
      feed(b.y1);
    }
  });
  if (!isFinite(lo)) {
    lo = 0;
    hi = 1;
  }
  if (o.zero || S.some((s) => s.bar)) lo = Math.min(lo, 0);
  if (o.yMin != null) lo = o.yMin;
  if (o.yMax != null) hi = o.yMax;
  if (hi - lo < (o.minSpan || 1)) hi = lo + (o.minSpan || 1);
  const nt = nice(lo, hi + (o.yMax != null ? 0 : (hi - lo) * 0.07), o.yTicks || 5);
  if (o.yMin == null) lo = nt.a;
  if (o.yMax == null) hi = nt.b;
  let xa = o.x0,
    xb = o.x1;
  if (xa == null || xb == null) {
    let a = Infinity,
      b = -Infinity;
    S.forEach((s) =>
      (s.xs || []).forEach((x) => {
        if (x < a) a = x;
        if (x > b) b = x;
      }),
    );
    if (xa == null) xa = a;
    if (xb == null) xb = b;
  }
  if (!isFinite(xa)) {
    xa = 0;
    xb = 1;
  }
  if (xb <= xa) xb = xa + 1;
  const X = (v) => L + ((W - L - R) * (v - xa)) / (xb - xa),
    Y = (v) => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
  const yfmt = o.yFmt || ((v) => fa(+v.toFixed(2)));
  let g = '';
  (o.vbands || []).forEach((b) => {
    const a = Math.max(X(b.x0), L),
      z = Math.min(X(b.x1), W - R);
    if (z > a)
      g += `<rect x="${a.toFixed(1)}" y="${T}" width="${(z - a).toFixed(1)}" height="${H - T - B}" fill="${b.color || '#000'}" opacity="${b.op != null ? b.op : 0.06}"/>`;
  });
  (o.bands || []).forEach((b) => {
    const t = Y(Math.min(hi, b.y1)),
      u = Y(Math.max(lo, b.y0));
    if (u > t)
      g += `<rect x="${L}" y="${t.toFixed(1)}" width="${W - L - R}" height="${(u - t).toFixed(1)}" fill="${b.color}" opacity="${b.op != null ? b.op : 0.12}"/>`;
  });
  nt.t.forEach((v) => {
    if (v < lo - 1e-9 || v > hi + 1e-9) return;
    g += `<line x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="var(--line)" stroke-width="${Math.abs(v) < 1e-9 ? 1.1 : 0.6}"/><text x="${L - 7}" y="${(Y(v) + 3.5).toFixed(1)}" text-anchor="end">${yfmt(v)}</text>`;
  });
  let xt = o.xt;
  if (!xt) {
    const n2 = nice(xa, xb, 6),
      xf = o.xFmt || ((v) => fa(+v.toFixed(2)));
    xt = n2.t.filter((v) => v >= xa - 1e-9 && v <= xb + 1e-9).map((v) => ({ v, l: xf(v) }));
  }
  xt.forEach((t) => {
    const x = X(t.v).toFixed(1);
    if (o.xgrid)
      g += `<line x1="${x}" x2="${x}" y1="${T}" y2="${H - B}" stroke="var(--line)" stroke-width=".5" stroke-dasharray="2 3"/>`;
    g += `<line x1="${x}" x2="${x}" y1="${H - B}" y2="${H - B + 4}" stroke="var(--faint)" stroke-width=".8"/>${lines2(x, H - B + 16, t.l)}`;
  });
  g += `<line x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}" stroke="var(--faint)" stroke-width="1"/>`;
  (o.hlines || []).forEach((h) => {
    if (h.y < lo || h.y > hi) return;
    g += `<line x1="${L}" x2="${W - R}" y1="${Y(h.y).toFixed(1)}" y2="${Y(h.y).toFixed(1)}" stroke="${h.color || 'var(--faint)'}" stroke-width="1.2" ${h.dash === false ? '' : 'stroke-dasharray="5 4"'}/>${h.l ? `<text x="${W - R - 3}" y="${(Y(h.y) - 4).toFixed(1)}" text-anchor="end" fill="${h.color || 'var(--muted)'}" font-size="10">${h.l}</text>` : ''}`;
  });
  (o.vlines || []).forEach((v) => {
    const x = X(v.x).toFixed(1);
    if (v.x < xa || v.x > xb) return;
    g += `<line x1="${x}" x2="${x}" y1="${T}" y2="${H - B}" stroke="${v.color || 'var(--faint)'}" stroke-width="1" ${v.dash === false ? '' : 'stroke-dasharray="3 3"'}/>${v.l ? `<text x="${x}" y="${T - 5}" text-anchor="middle" font-size="10" font-weight="700" fill="${v.color || 'var(--muted)'}">${v.l}</text>` : ''}`;
  });
  const base = Y(Math.max(lo, 0));
  S.forEach((s) => {
    const col = s.color || 'var(--accent)';
    if (s.bar) {
      const nb = s.xs.length,
        bw = s.bw || Math.max(2, ((W - L - R) / Math.max(1, nb)) * 0.6);
      s.xs.forEach((x, i) => {
        const v = s.ys[i];
        if (!nz(v) || v <= 0) return;
        const y = Y(Math.min(v, hi)),
          cx = X(x) + (s.off || 0),
          c = s.cols ? s.cols[i] : col;
        g += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0.8, base - y).toFixed(1)}" rx="${Math.min(2, bw / 3)}" fill="${c}" opacity="${s.op || 0.92}"/>`;
        if (s.lab) {
          const t = s.lab(v, i);
          if (t)
            g += `<text x="${cx.toFixed(1)}" y="${(y - 3).toFixed(1)}" text-anchor="middle" font-size="${s.fs || 9.5}" fill="var(--ink)">${t}</text>`;
        }
      });
      return;
    }
    if (s.range) {
      const bw = s.bw || Math.max(6, ((W - L - R) / Math.max(1, s.xs.length)) * 0.46);
      s.xs.forEach((x, i) => {
        const a = s.hi[i],
          b = s.lo[i];
        if (!nz(a) || !nz(b)) return;
        const cx = X(x),
          y1 = Y(a),
          y2 = Y(b);
        g += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${y1.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(3, y2 - y1).toFixed(1)}" rx="${(bw / 2).toFixed(1)}" fill="${s.cols ? s.cols[i] : col}" stroke="#fff" stroke-width="1"/>`;
        if (s.labHi)
          g += `<text x="${cx.toFixed(1)}" y="${(y1 - 4).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--bad)">${s.labHi(a, i)}</text>`;
        if (s.labLo)
          g += `<text x="${cx.toFixed(1)}" y="${(y2 + 12).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#1a73e8">${s.labLo(b, i)}</text>`;
      });
      return;
    }
    let d = '',
      a = '',
      pen = false;
    s.xs.forEach((x, i) => {
      const v = s.ys[i];
      if (!nz(v)) {
        pen = false;
        return;
      }
      const px = X(x).toFixed(1),
        py = Y(v).toFixed(1);
      d += (pen ? 'L' : 'M') + px + ' ' + py + ' ';
      pen = true;
    });
    if (s.fill) {
      let run = [];
      const flush = () => {
        if (run.length > 1)
          a +=
            `M${run[0][0]} ${base.toFixed(1)} ` +
            run.map((p) => `L${p[0]} ${p[1]}`).join(' ') +
            ` L${run[run.length - 1][0]} ${base.toFixed(1)} Z `;
        run = [];
      };
      s.xs.forEach((x, i) => {
        const v = s.ys[i];
        if (!nz(v)) {
          flush();
          return;
        }
        run.push([X(x).toFixed(1), Y(v).toFixed(1)]);
      });
      flush();
      g += `<path d="${a}" fill="${col}" opacity=".13"/>`;
    }
    g += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${s.w || 2.2}" ${s.dash ? 'stroke-dasharray="6 4"' : ''} stroke-linejoin="round" stroke-linecap="round"/>`;
    if (s.dots)
      s.xs.forEach((x, i) => {
        const v = s.ys[i];
        if (nz(v))
          g += `<circle cx="${X(x).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="${s.dots === true ? 2.6 : s.dots}" fill="#fff" stroke="${col}" stroke-width="1.6"/>`;
      });
    if (s.ann) {
      let mx = -1,
        mn = -1;
      s.ys.forEach((v, i) => {
        if (!nz(v)) return;
        if (mx < 0 || v > s.ys[mx]) mx = i;
        if (mn < 0 || v < s.ys[mn]) mn = i;
      });
      const put = (i, up) => {
        if (i < 0) return;
        const x = X(s.xs[i]),
          y = Y(s.ys[i]);
        g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.8" fill="${col}" stroke="#fff" stroke-width="1.6"/><text x="${Math.max(L + 10, Math.min(W - R - 10, x)).toFixed(1)}" y="${(y + (up ? -9 : 15)).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="${col}">${yfmt(s.ys[i])}</text>`;
      };
      put(mx, true);
      if (mn !== mx) put(mn, false);
    }
  });
  (o.flags || []).forEach((f, i, arr) => {
    const x = X(f.x);
    if (f.x < xa || f.x > xb) return;
    let near = 0;
    for (let j = 0; j < i; j++) if (Math.abs(X(arr[j].x) - x) < 20) near++;
    g +=
      `<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${T}" y2="${H - B}" stroke="${f.color}" stroke-width="1" stroke-dasharray="2 3" opacity=".75"/>` +
      flagG(x, T, f.n, f.color, { h: 14 + (near % 3) * 10, w: 20, fs: 8.5 });
  });
  if (o.yTitle)
    g += `<text x="4" y="${T - 8}" text-anchor="start" font-size="10.5">${o.yTitle}</text>`;
  if (o.xTitle)
    g += `<text x="${W - R}" y="${H - 3}" text-anchor="end" font-size="10.5">${o.xTitle}</text>`;
  return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || 'نمودار')}"><g font-size="11" fill="var(--muted)" font-family="inherit">${g}</g></svg>`;
}
export const legendHtml = (a) =>
  `<div class="lg2">${a.map((x) => `<span><i style="background:${x.c};${x.dash ? 'background:repeating-linear-gradient(90deg,' + x.c + ' 0 6px,transparent 6px 9px)' : ''}${x.box ? ';height:10px;border-radius:2px' : ''}"></i>${x.t}</span>`).join('')}</div>`;
