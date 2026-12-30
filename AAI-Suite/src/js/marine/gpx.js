/* ---------- مسیر دریایی ↔ GPX ----------
   خروجی به صورت <rte> است تا دستگاه‌های ناوبری آن را «مسیر» بشناسند، نه «ردِ طی‌شده». */
const MAX_POINTS = 30,
  SIMPLE_POINTS = 20;
const xe = (s) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  );
/* نام‌ها از فایل بیرونی می‌آیند و در صفحه نمایش داده می‌شوند */
const clean = (s) =>
  String(s || '')
    .replace(/[<>&"'`\p{Cc}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);

export function routeToGpx(pts, name) {
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="AAI Marine" xmlns="http://www.topografix.com/GPX/1/1">\n<metadata><name>${xe(name)}</name></metadata>\n<rte><name>${xe(name)}</name>\n` +
    pts
      .map(
        (p) =>
          `<rtept lat="${(+p.lat).toFixed(6)}" lon="${(+p.lon).toFixed(6)}"><name>${xe(p.n)}</name></rtept>`,
      )
      .join('\n') +
    '\n</rte>\n</gpx>\n'
  );
}

/* ساده‌سازی خط: هر بار دورترین نقطه از خط فعلی اضافه می‌شود */
function simplify(pts, max) {
  const k = Math.cos((pts[0].lat * Math.PI) / 180);
  const dist = (p, a, b) => {
    const ax = a.lon * k,
      ay = a.lat,
      dx = b.lon * k - ax,
      dy = b.lat - ay,
      l = dx * dx + dy * dy;
    const t = l ? Math.max(0, Math.min(1, ((p.lon * k - ax) * dx + (p.lat - ay) * dy) / l)) : 0;
    return Math.hypot(p.lon * k - ax - t * dx, p.lat - ay - t * dy);
  };
  const keep = [0, pts.length - 1];
  while (keep.length < max) {
    let best = -1,
      far = 0.002; /* حدود ۰٫۱ مایل دریایی */
    for (let s = 1; s < keep.length; s++)
      for (let i = keep[s - 1] + 1; i < keep[s]; i++) {
        const d = dist(pts[i], pts[keep[s - 1]], pts[keep[s]]);
        if (d > far) {
          far = d;
          best = i;
        }
      }
    if (best < 0) break;
    keep.push(best);
    keep.sort((a, b) => a - b);
  }
  return keep.map((i) => pts[i]);
}

export function parseRouteGpx(text, fileName) {
  const d = new DOMParser().parseFromString(text, 'application/xml');
  if (d.querySelector('parsererror')) throw new Error('فایل GPX معتبر نیست');
  const read = (sel) =>
    [...d.querySelectorAll(sel)]
      .map((n) => ({
        n: clean((n.querySelector(':scope > name') || {}).textContent),
        lat: parseFloat(n.getAttribute('lat')),
        lon: parseFloat(n.getAttribute('lon')),
      }))
      .filter((p) => Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180);
  /* اولویت: اولین مسیر، سپس رد ضبط‌شده، سپس نقاط راه. در فایل ردپا، نقاط راه علامت رویدادند نه مسیر. */
  const rte = d.querySelector('rte');
  let pts = rte ? read('rte:first-of-type > rtept') : [],
    kind = 'rte';
  if (pts.length < 2) {
    pts = read('trkpt');
    kind = 'trk';
  }
  if (pts.length < 2) {
    pts = read('wpt');
    kind = 'wpt';
  }
  if (pts.length < 2) throw new Error('مسیری با دست‌کم دو نقطه در فایل پیدا نشد');
  const total = pts.length,
    cut = total > MAX_POINTS;
  if (cut) pts = simplify(pts, SIMPLE_POINTS);
  pts.forEach((p, i) => {
    if (!p.n)
      p.n =
        i === 0
          ? 'مبدأ'
          : i === pts.length - 1
            ? 'مقصد'
            : 'نقطه‌ی ' + new Intl.NumberFormat('fa-IR').format(i);
  });
  const own = (
    d.querySelector('rte > name') ||
    d.querySelector('metadata > name') ||
    d.querySelector('trk > name') ||
    {}
  ).textContent;
  return {
    name: clean(own) || clean(String(fileName || '').replace(/\.gpx$/i, '')) || 'مسیر واردشده',
    pts,
    kind,
    total,
    cut,
  };
}
