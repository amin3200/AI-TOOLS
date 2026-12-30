import { fa, store } from '../core/dom.js';
import { safeName } from '../trail/gpx.js';
import { wmo } from '../ui/icons.js';
import { noonOf, pk } from './common.js';
import { wsTheme } from './themes.js';

/* ---------- نمای هفتگی سریع (قابل ذخیره به‌صورت تصویر) ---------- */
const QM = ['ecmwf_ifs025', 'gfs_seamless', 'icon_seamless', 'gem_seamless'];
const QF = 'Vazirmatn,Tahoma,sans-serif';
const fWdL = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { weekday: 'long' }),
  fDmL = new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-latn', { day: 'numeric', month: 'long' });
const QLV = [
  ['اطمینان کم', '#ea4335'],
  ['اطمینان متوسط', '#e8a500'],
  ['اطمینان بالا', '#34a853'],
];
const d1 = (v) => (v == null ? '—' : (Math.round(v * 10) / 10).toFixed(1));
function qStamp() {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-latn', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
      .formatToParts(new Date())
      .filter((x) => x.type !== 'literal')
      .map((x) => [x.type, x.value]),
  );
  const n = new Date();
  return `${p.year}/${p.month}/${p.day} - ${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`;
}
async function qFetch(city, model) {
  const mk = (pv) =>
    new URLSearchParams({
      latitude: city.lat,
      longitude: city.lon,
      daily:
        'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max' +
        (pv ? ',precipitation_probability_max' : ''),
      current: 'temperature_2m,weather_code',
      timezone: 'auto',
      forecast_days: 8,
      models: model,
    });
  let r = await fetch('https://api.open-meteo.com/v1/forecast?' + mk(true));
  if (!r.ok) r = await fetch('https://api.open-meteo.com/v1/forecast?' + mk(false));
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json(),
    d = j.daily || {},
    g = (k) => pk(d, k, model) || [],
    c = j.current || {};
  const Q = {
    city: { ...city },
    T: g('time'),
    hi: g('temperature_2m_max'),
    lo: g('temperature_2m_min'),
    wc: g('weather_code'),
    pr: g('precipitation_sum'),
    pp: g('precipitation_probability_max'),
    wd: g('wind_speed_10m_max'),
    cur: { t: pk(c, 'temperature_2m', model), wc: pk(c, 'weather_code', model) },
  };
  if (!Q.T.length || !Q.hi.some((v) => v != null)) throw new Error('این مدل داده ندارد');
  return Q;
}
async function qSpread(city) {
  const p = new URLSearchParams({
    latitude: city.lat,
    longitude: city.lon,
    daily: 'temperature_2m_max,precipitation_sum',
    timezone: 'auto',
    forecast_days: 8,
    models: QM.join(','),
  });
  const r = await fetch('https://api.open-meteo.com/v1/forecast?' + p);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const d = (await r.json()).daily,
    out = [];
  for (let i = 0; i < d.time.length; i++) {
    const t = QM.map((m) => d['temperature_2m_max_' + m] && d['temperature_2m_max_' + m][i]).filter(
        (v) => v != null,
      ),
      pr = QM.map((m) => d['precipitation_sum_' + m] && d['precipitation_sum_' + m][i]).filter(
        (v) => v != null,
      );
    if (t.length < 2) {
      out.push(null);
      continue;
    }
    const lo = Math.min(...t),
      hi = Math.max(...t),
      sp = hi - lo,
      wet = pr.filter((v) => v >= 1).length,
      dis = wet > 0 && wet < pr.length;
    out.push({ lo, hi, sp, n: t.length, lvl: sp > 5 ? 0 : sp > 2.5 || dis ? 1 : 2 });
  }
  return out;
}
async function qEns(city) {
  const p = new URLSearchParams({
    latitude: city.lat,
    longitude: city.lon,
    hourly: 'temperature_2m,precipitation',
    models: 'ecmwf_ifs025,gfs025',
    forecast_days: 8,
    timezone: 'auto',
  });
  const r = await fetch('https://ensemble-api.open-meteo.com/v1/ensemble?' + p);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const h = (await r.json()).hourly || {},
    tm = h.time || [];
  const mem = (v) =>
    Object.keys(h)
      .filter((k) => k === v || k.startsWith(v + '_'))
      .map((k) => h[k])
      .filter(Array.isArray);
  const MT = mem('temperature_2m'),
    MP = mem('precipitation');
  if (!MT.length || !MP.length || !tm.length) throw new Error('بدون داده');
  const q = (a, f) => {
    const s = a.slice().sort((x, y) => x - y),
      i = (s.length - 1) * f,
      lo = Math.floor(i);
    return s[lo] + (s[Math.ceil(i)] - s[lo]) * (i - lo);
  };
  return [...new Set(tm.map((t) => t.slice(0, 10)))].slice(0, 8).map((d) => {
    const idx = [];
    tm.forEach((t, i) => {
      if (t.startsWith(d)) idx.push(i);
    });
    if (idx.length < 20) return null;
    const tx = MT.map((a) => Math.max(...idx.map((i) => a[i]).filter((v) => v != null))).filter(
        isFinite,
      ),
      ps = MP.map((a) => idx.reduce((s, i) => s + (a[i] || 0), 0));
    if (tx.length < 5) return null;
    const lo = q(tx, 0.1),
      hi = q(tx, 0.9),
      sp = hi - lo,
      pr = ps.filter((v) => v >= 0.2).length / ps.length;
    return {
      lo,
      hi,
      med: q(tx, 0.5),
      sp,
      p: pr,
      n: tx.length,
      lvl: sp > 6 ? 0 : sp > 3 || (pr > 0.25 && pr < 0.75) ? 1 : 2,
    };
  });
}
function qCond(Q, i) {
  const hi = Q.hi[i],
    lo = Q.lo[i],
    pr = Q.pr[i] || 0,
    k = wmo(Q.wc[i])[0];
  if (k === 'snow' || (pr >= 0.5 && lo != null && lo <= 1)) return ['برفی', '#4285f4'];
  if (pr >= 1 || k === 'rain' || k === 'thunder') return ['بارشی', '#4285f4'];
  if (lo != null && lo < 0) return ['سرد و یخبندان', '#4285f4'];
  if (hi >= 35) return ['بسیار گرم', '#ea4335'];
  if (hi >= 28) return ['گرم', '#e8a500'];
  return ['معتدل و خشک', '#e8a500'];
}
function qRR(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function qT(c, t, x, y, s, col, w, al, dir) {
  c.font = `${w || 400} ${s}px ${QF}`;
  c.fillStyle = col;
  c.textAlign = al || 'right';
  c.textBaseline = 'middle';
  c.direction = dir || 'rtl';
  c.fillText(t, x, y);
}
/* تم‌های تصویر هفتگی: زمینه بالا، زمینه پایین، کارت، متن، کم‌رنگ، تأکید */
export const QTH = [
  ['همرنگ سبک'],
  ['روشن', '#f4f7fb', '#f4f7fb', '#ffffff', '#1c2733', '#6b7787', '#2563c9'],
  ['شب', '#0b1224', '#1a2747', '#172340', '#eef3ff', '#95a6c8', '#7fb4ff'],
  ['آسمان', '#2f6fb5', '#8cc0ea', '#ffffff2b', '#ffffff', '#e3f0fc', '#ffe28a'],
  ['کاغذی', '#f3ecdf', '#eadfca', '#fbf7ee', '#3b3128', '#8a7a66', '#9c5b2e'],
];
function qPal() {
  const i = store.get('qstyle', 1);
  if (QTH[i] && i) return QTH[i].slice(1);
  const w = wsTheme();
  return w ? [w[0], w[0], w[1], w[2], w[3], w[4]] : QTH[1].slice(1);
}
function qIcon(c, k, x, y, P) {
  const dot = (a, b, r, col) => {
    c.beginPath();
    c.arc(a, b, r, 0, 7);
    c.fillStyle = col;
    c.fill();
  };
  if (k === 'sun' || k === 'fair' || k === 'partly')
    dot(k === 'sun' ? x : x + 14, k === 'sun' ? y : y - 12, k === 'sun' ? 30 : 22, '#fbbc04');
  if (k === 'sun') return;
  const col = P[2] === '#ffffff' ? '#b9c4d4' : '#dfe6f0';
  dot(x - 20, y + 6, 19, col);
  dot(x + 4, y - 4, 27, col);
  dot(x + 27, y + 8, 17, col);
  c.fillStyle = col;
  c.fillRect(x - 20, y + 5, 47, 20);
  if (k === 'rain' || k === 'thunder') {
    c.strokeStyle = '#3b8ef0';
    c.lineWidth = 6;
    c.lineCap = 'round';
    for (const d of [-18, 3, 24]) {
      c.beginPath();
      c.moveTo(x + d, y + 34);
      c.lineTo(x + d - 6, y + 48);
      c.stroke();
    }
  }
  if (k === 'snow') for (const d of [-18, 3, 24]) dot(x + d, y + 40, 6, '#6cc4ee');
}
function qList(cv, Q, S) {
  const n = Math.min(7, Q.T.length),
    ch = 170,
    step = ch + 14,
    H = 170 + n * step + 40;
  cv.width = 1080;
  cv.height = H;
  const c = cv.getContext('2d'),
    P = qPal();
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, P[0]);
  g.addColorStop(1, P[1]);
  c.fillStyle = g;
  c.fillRect(0, 0, 1080, H);
  const all = Q.lo
      .slice(0, n)
      .concat(Q.hi.slice(0, n))
      .filter((v) => v != null),
    mn = Math.min(...all),
    sp = Math.max(...all) - mn || 1;
  const X = (v) => 225 + ((v - mn) / sp) * 385,
    deg = (v) => (v == null ? '—' : fa(Math.round(v)) + '°');
  qT(c, Q.city.name, 1040, 66, 60, P[3], 800);
  qT(c, `پیش‌بینی ${fa(n)} روزه`, 40, 52, 32, P[5], 600, 'left');
  qT(c, `به‌روزرسانی: ${fa(qStamp())}`, 40, 104, 26, P[4], 400, 'left');
  for (let i = 0; i < n; i++) {
    const y = 160 + i * step,
      dt = noonOf(Q.T[i]),
      hi = Q.hi[i],
      lo = Q.lo[i],
      cd = qCond(Q, i),
      e = S && S[i];
    qRR(c, 24, y, 1032, ch, 28);
    c.fillStyle = P[2];
    c.fill();
    qT(c, fWdL.format(dt), 1024, y + 44, 42, P[3], 800);
    qT(c, fa(fDmL.format(dt)), 1024, y + 91, 28, P[4]);
    if (e) {
      const L = QLV[e.lvl];
      c.beginPath();
      c.arc(1015, y + 136, 8, 0, 7);
      c.fillStyle = L[1];
      c.fill();
      qT(c, L[0], 995, y + 136, 25, P[4]);
    }
    qIcon(c, wmo(Q.wc[i])[0], 755, y + ch / 2 - 8, P);
    c.lineCap = 'round';
    c.lineWidth = 14;
    c.strokeStyle = P[4] + '33';
    c.beginPath();
    c.moveTo(225, y + 62);
    c.lineTo(610, y + 62);
    c.stroke();
    if (lo != null && hi != null) {
      const gr = c.createLinearGradient(225, 0, 610, 0);
      gr.addColorStop(0, '#48b4ea');
      gr.addColorStop(1, '#f59e2c');
      c.strokeStyle = gr;
      c.beginPath();
      c.moveTo(X(lo), y + 62);
      c.lineTo(Math.max(X(hi), X(lo) + 1), y + 62);
      c.stroke();
    }
    qT(c, deg(lo), 168, y + 62, 40, P[4], 400, 'center', 'ltr');
    qT(c, deg(hi), 665, y + 62, 46, P[3], 800, 'center', 'ltr');
    qT(
      c,
      `${cd[0]}، باد ${fa(Math.round(Q.wd[i] || 0))} کیلومتر بر ساعت`,
      418,
      y + 122,
      28,
      P[4],
      400,
      'center',
    );
    const pr = Q.pr[i] || 0;
    qT(
      c,
      pr >= 0.1 ? fa(d1(pr)) : 'بدون بارش',
      80,
      y + 58,
      pr >= 0.1 ? 36 : 23,
      pr >= 0.1 ? P[5] : P[4],
      600,
      'center',
    );
    if (pr >= 0.1) qT(c, 'میلی‌متر', 80, y + 96, 22, P[4], 400, 'center');
    if (e && e.p != null)
      qT(c, `احتمال ${fa(Math.round(e.p * 100))}٪`, 80, y + 136, 23, P[5], 600, 'center');
  }
}
function qCurvePath(c, P, move) {
  if (move) c.moveTo(P[0].x, P[0].y);
  else c.lineTo(P[0].x, P[0].y);
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[i - 1] || P[i],
      p1 = P[i],
      p2 = P[i + 1],
      p3 = P[i + 2] || p2;
    c.bezierCurveTo(
      p1.x + (p2.x - p0.x) / 6,
      p1.y + (p2.y - p0.y) / 6,
      p2.x - (p3.x - p1.x) / 6,
      p2.y - (p3.y - p1.y) / 6,
      p2.x,
      p2.y,
    );
  }
}
let QSEL = 0;
function qCurve(cv, Q, S) {
  const n = Math.min(8, Q.T.length);
  cv.width = 1080;
  cv.height = 900;
  const c = cv.getContext('2d'),
    P = qPal();
  const k = Math.min(Math.max(QSEL, 0), n - 1),
    g = c.createLinearGradient(0, 0, 0, 900);
  g.addColorStop(0, P[0]);
  g.addColorStop(1, P[1]);
  c.fillStyle = g;
  c.fillRect(0, 0, 1080, 900);
  const deg = (v) => (v == null ? '—' : fa(Math.round(v)) + '°'),
    now = k === 0 && Q.cur && Q.cur.t != null,
    wc = k === 0 && Q.cur && Q.cur.wc != null ? Q.cur.wc : Q.wc[k],
    dt = noonOf(Q.T[k]);
  qT(c, Q.city.name, 1030, 70, 52, P[3], 800);
  qT(c, `${k === 0 ? 'امروز' : fWdL.format(dt)}، ${fa(fDmL.format(dt))}`, 1030, 135, 34, P[5], 600);
  qT(c, deg(now ? Q.cur.t : Q.hi[k]), 60, 130, 150, P[3], 800, 'left', 'ltr');
  qT(c, now ? 'دمای الان' : 'بیشینه‌ی روز', 65, 232, 28, P[4], 400, 'left');
  qIcon(c, wmo(wc)[0], 520, 125, P);
  qT(c, wmo(wc)[1], 1030, 200, 40, P[3], 600);
  const e = S && S[k],
    pe = e && e.p != null ? e.p * 100 : Q.pp && Q.pp[k];
  const info = [
    ['بیشینه', deg(Q.hi[k])],
    ['کمینه', deg(Q.lo[k])],
    ['باد (km/h)', fa(Math.round(Q.wd[k] || 0))],
    ['بارش (mm)', fa(d1(Q.pr[k] || 0))],
    ['احتمال بارش', pe == null ? '—' : fa(Math.round(pe)) + '٪'],
  ];
  info.forEach((r, i) => {
    const x = 1056 - (i + 1) * 206.4;
    qRR(c, x + 6, 270, 194, 120, 22);
    c.fillStyle = P[2];
    c.fill();
    qT(c, r[0], x + 103, 305, 26, P[4], 400, 'center');
    qT(c, r[1], x + 103, 353, 42, P[3], 800, 'center');
  });
  const band = S && S.length >= n && S.slice(0, n).every(Boolean),
    vals = Q.hi
      .slice(0, n)
      .concat(band ? S.slice(0, n).flatMap((q) => [q.lo, q.hi]) : [])
      .filter((v) => v != null),
    mn = Math.min(...vals),
    mx = Math.max(...vals);
  const ym = (t) => 650 - ((t - mn) / (mx - mn || 1)) * 140,
    w = 1000 / n,
    xs = (i) => 40 + w * (i + 0.5);
  qRR(c, xs(k) - w / 2 + 4, 420, w - 8, 420, 28);
  c.fillStyle = P[2];
  c.fill();
  c.strokeStyle = P[5];
  c.lineWidth = 4;
  c.stroke();
  const mk = (a) => {
    const L = a.map((t, i) => ({ x: xs(i), y: ym(t == null ? mn : t) }));
    return [{ x: 40, y: L[0].y }, ...L, { x: 1040, y: L[L.length - 1].y }];
  };
  if (band) {
    const U = mk(S.slice(0, n).map((q) => q.hi)),
      L = mk(S.slice(0, n).map((q) => q.lo));
    c.beginPath();
    qCurvePath(c, U, true);
    c.lineTo(L[L.length - 1].x, L[L.length - 1].y);
    qCurvePath(c, L.slice().reverse(), false);
    c.closePath();
    c.fillStyle = P[5] + '30';
    c.fill();
  }
  c.beginPath();
  qCurvePath(c, mk(Q.hi.slice(0, n)), true);
  c.strokeStyle = P[5];
  c.lineWidth = 6;
  c.stroke();
  for (let i = 0; i < n; i++) {
    const x = xs(i),
      t = Q.hi[i],
      y = ym(t == null ? mn : t),
      v = S && S[i],
      pc = v && v.p != null ? v.p * 100 : Q.pp && Q.pp[i];
    c.beginPath();
    c.arc(x, y, i === k ? 13 : 7, 0, 7);
    c.fillStyle = i === k ? P[3] : P[5];
    c.fill();
    qT(c, deg(t), x, y - 40, i === k ? 44 : 36, P[3], i === k ? 800 : 400, 'center', 'ltr');
    qT(
      c,
      i === 0 ? 'امروز' : fWdL.format(noonOf(Q.T[i])),
      x,
      712,
      26,
      P[3],
      i === k ? 800 : 400,
      'center',
    );
    if (v) {
      c.beginPath();
      c.arc(x, 755, 8, 0, 7);
      c.fillStyle = QLV[v.lvl][1];
      c.fill();
    }
    qT(
      c,
      pc == null ? fa(d1(Q.pr[i] || 0)) : fa(Math.round(pc)) + '٪',
      x,
      800,
      28,
      P[4],
      400,
      'center',
    );
  }
  qT(c, 'نقطه‌ی رنگی: اطمینان', 1030, 870, 24, P[4]);
  qT(c, 'Weather data from Open-Meteo', 50, 870, 24, P[4], 400, 'left', 'ltr');
}
const qFile = async (cv, name) => {
  const blob = await new Promise((res, rej) => {
    try {
      cv.toBlob((x) => (x ? res(x) : rej(new Error('blob'))), 'image/png');
    } catch (e) {
      rej(e);
    }
  });
  return new File([blob], name, { type: 'image/png' });
};
function qSave(f) {
  const u = URL.createObjectURL(f),
    a = document.createElement('a');
  a.href = u;
  a.download = f.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 4000);
}
async function qShare(f) {
  if (navigator.canShare && navigator.canShare({ files: [f] })) {
    try {
      await navigator.share({ files: [f], title: f.name });
    } catch (e) {
      if (e && e.name !== 'AbortError') qSave(f);
    }
  } else qSave(f);
}
export function quickViews(root, city, model) {
  if (!root) return;
  let mode = 'list',
    Q = null,
    S = null,
    conf = true;
  const cv = root.querySelector('#qc'),
    note = root.querySelector('#qnote');
  const draw = async () => {
    if (!Q || !cv.isConnected) return;
    try {
      await Promise.all(
        ['400', '600'].map((w) => document.fonts.load(`${w} 30px Vazirmatn`, 'آب')),
      );
    } catch (e) {}
    (mode === 'list' ? qList : qCurve)(cv, Q, conf ? S : null);
  };
  root.querySelector('#qtab').onclick = (e) => {
    const b = e.target.closest('[data-q]');
    if (!b) return;
    mode = b.dataset.q;
    root.querySelectorAll('#qtab .chip').forEach((x) => x.setAttribute('aria-pressed', x === b));
    draw();
  };
  const qs = root.querySelector('#qsty');
  qs.onclick = (e) => {
    const b = e.target.closest('[data-s]');
    if (!b) return;
    store.set('qstyle', +b.dataset.s);
    qs.querySelectorAll('.chip').forEach((x) => x.setAttribute('aria-pressed', x === b));
    draw();
  };
  QSEL = 0;
  cv.style.cursor = 'pointer';
  cv.onclick = (e) => {
    if (mode !== 'curve' || !Q) return;
    const r = cv.getBoundingClientRect(),
      x = ((e.clientX - r.left) / r.width) * 1080,
      n = Math.min(8, Q.T.length);
    QSEL = Math.min(n - 1, Math.max(0, Math.floor((x - 40) / (1000 / n))));
    draw();
  };
  root.querySelector('#qconf').onchange = (e) => {
    conf = e.target.checked;
    draw();
  };
  const picture = async () => {
    await draw();
    return qFile(cv, safeName(`weather-${mode}-${city.name}-${Q.T[0]}`) + '.png');
  };
  root.querySelector('#qsave').onclick = async () => {
    if (Q) qSave(await picture());
  };
  const sh = root.querySelector('#qshare');
  sh.hidden = !navigator.canShare;
  sh.onclick = async () => {
    if (Q) await qShare(await picture());
  };
  qFetch(city, model)
    .then(async (q) => {
      Q = q;
      note.textContent = '';
      await draw();
      let how = 'ens';
      try {
        S = await qEns(city);
      } catch (e) {
        how = 'mm';
        try {
          S = await qSpread(city);
        } catch (e2) {
          S = null;
        }
      }
      if (!S) {
        note.textContent = 'داده‌ی چندمدلی دریافت نشد؛ تصویر بدون احتمال و اطمینان ساخته شد.';
        return;
      }
      await draw();
      const n = (S.find(Boolean) || {}).n;
      note.textContent =
        how === 'ens'
          ? `احتمال بارش و اطمینان از ${n ? 'حدود ' + n + ' ' : ''}اجرای مستقل (پیش‌بینی گروهی ECMWF و GFS) محاسبه شده است: احتمال بارش یعنی سهم اجراهایی که در آن روز دست‌کم ۰٫۲ میلی‌متر باران دارند، و سایه‌ی روشن منحنی بازه‌ی ۱۰ تا ۹۰ درصدِ بیشینه‌ی دماست. این‌ها دقت را تضمین نمی‌کنند؛ فقط نشان می‌دهند پیش‌بینی چقدر پایدار است.`
          : 'پیش‌بینی گروهی در دسترس نبود؛ اطمینان از اختلاف چهار مدل (ECMWF، GFS، ICON، GEM) محاسبه شد و احتمال بارش از خود مدل انتخابی می‌آید.';
    })
    .catch((e) => {
      note.textContent = 'ساخت نمای هفتگی ناموفق بود (' + e.message + ').';
    });
}
