/* ---------- برنامه‌ریز حرکت ----------
   منطق خالص رتبه‌بندی ساعت‌های حرکت؛ ارزیابی مسیر از بیرون داده می‌شود. */
const H = 36e5;
const ratio = (v, l) => (v == null ? 0 : v / (l[1] || 1));
const rowLoad = (r, lim) => Math.max(ratio(r.hs, lim.hs), ratio(r.ws, lim.ws), ratio(r.gu, lim.gu));
const max = (rows, k) =>
  rows.reduce((a, r) => (r[k] != null && (a == null || r[k] > a) ? r[k] : a), null);

/* مرتب‌سازی: اول سطح وضعیت، بعد اوج فشار (گام ۵٪)، بعد میانگین فشار در طول سفر */
export const rank = (a, b) =>
  a.lv - b.lv || Math.round(a.peak * 20) - Math.round(b.peak * 20) || a.mean - b.mean || a.t - b.t;

export function hoursIn(day0, day1, h0, h1) {
  const out = [],
    end = new Date(day1);
  end.setHours(23, 0, 0, 0);
  for (const d = new Date(day0); d <= end; d.setDate(d.getDate() + 1))
    for (let h = h0; h <= h1; h++)
      out.push(new Date(d.getFullYear(), d.getMonth(), d.getDate(), h).getTime());
  return out;
}

export function planDepartures({ times, evaluate, lim, hours, now }) {
  const list = times
    .filter((t) => t >= now - H / 2)
    .map((t) => {
      const e = evaluate(t),
        rows = e.rows,
        miss = e.miss || rows.some((r) => r.ws == null);
      const loads = rows.map((r) => rowLoad(r, lim));
      return {
        t,
        eta: t + hours * H,
        miss,
        lv: miss ? -1 : e.lv,
        mh: max(rows, 'hs'),
        mw: max(rows, 'ws'),
        mg: max(rows, 'gu'),
        ad: rows.reduce((a, r) => (r.ws != null && (!a || r.ws > a.ws) ? r : a), null)?.ad,
        peak: Math.max(0, ...loads),
        mean: loads.reduce((a, v) => a + v, 0) / (loads.length || 1),
      };
    });
  const full = list.filter((x) => !x.miss),
    sorted = [...full].sort(rank);
  const dayKey = (t) => new Date(t).setHours(0, 0, 0, 0),
    days = [];
  list.forEach((x) => {
    const k = dayKey(x.t);
    let d = days[days.length - 1];
    if (!d || d.k !== k) days.push((d = { k, all: [] }));
    d.all.push(x);
  });
  days.forEach((d) => {
    const s = d.all.filter((x) => !x.miss).sort(rank);
    d.best = s[0] || null;
    d.worst = s[s.length - 1] || null;
    d.ok = s.filter((x) => x.lv === 0).length;
    d.full = s.length;
  });
  /* بازه‌های پیوسته‌ی داخل حدود */
  const runs = [];
  let cur = null;
  list.forEach((x) => {
    if (x.miss || x.lv !== 0) {
      cur = null;
      return;
    }
    if (cur && x.t - cur.e <= H) cur.e = x.t;
    else runs.push((cur = { s: x.t, e: x.t }));
  });
  return {
    list,
    days,
    runs,
    best: sorted[0] || null,
    worst: sorted.length > 1 ? sorted[sorted.length - 1] : null,
    missing: list.length - full.length,
  };
}

/* مسیر رفت یا برگشت به مقصد. مسیر فعلی (با نقاط میانی) فقط وقتی به‌کار می‌رود که دو سر آن بخورد. */
export function planRoute(pts, dest, back, origin) {
  const is = (p, q) => Math.abs(p.lat - q.lat) < 0.005 && Math.abs(p.lon - q.lon) < 0.005;
  const first = pts[0],
    last = pts[pts.length - 1],
    from = origin || (is(last, dest) ? first : is(first, dest) ? last : first);
  let go;
  if (is(first, from) && is(last, dest)) go = pts;
  else if (is(first, dest) && is(last, from)) go = [...pts].reverse();
  else go = [from, { ...dest }];
  return (back ? [...go].reverse() : go).map((p) => ({ n: p.n, lat: p.lat, lon: p.lon }));
}

/* وضعیت موج نسبت به راه شناور (جهت موج = جهتی که موج از آن می‌آید) */
export function seaAspect(course, waveFrom) {
  if (course == null || waveFrom == null) return '';
  const a = Math.abs(((((waveFrom - course) % 360) + 540) % 360) - 180);
  return a <= 45 ? 'از سینه' : a < 135 ? 'از پهلو' : 'از پاشنه';
}
