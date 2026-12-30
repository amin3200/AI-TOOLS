/* محاسبه‌های مقایسه‌ی مسیر واقعی با مسیر برنامه‌ریزی‌شده (فاصله‌ها به مایل دریایی) */
const RNM = 3440.065;
const rad = (d) => (d * Math.PI) / 180;

export function dist(a, b) {
  const x =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 2 * RNM * Math.asin(Math.sqrt(Math.min(1, x)));
}

export const length = (pts) => pts.slice(1).reduce((s, p, i) => s + dist(pts[i], p), 0);

// Distance from p to the segment a-b on a local flat projection, good enough at this scale.
function toSegment(p, a, b) {
  const k = Math.cos(rad(p.lat));
  const ax = (a.lon - p.lon) * k * 60,
    ay = (a.lat - p.lat) * 60,
    dx = (b.lon - a.lon) * k * 60,
    dy = (b.lat - a.lat) * 60;
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0;
  return Math.hypot(ax + t * dx, ay + t * dy);
}

// Drops GPS jumps: a fix that would need more than 60 knots from the last good one.
export function clean(pts) {
  const out = [];
  for (const p of pts) {
    const q = out[out.length - 1];
    if (q && p.t && q.t && dist(q, p) > (60 * Math.max(p.t - q.t, 1000)) / 36e5) continue;
    out.push(p);
  }
  return out;
}

export function compare(actual, planned) {
  let moving = 0,
    movingDist = 0,
    maxOff = 0,
    maxAt = null;
  for (let i = 0; i < actual.length; i++) {
    const p = actual[i];
    let off = Infinity;
    for (let j = 1; j < planned.length; j++)
      off = Math.min(off, toSegment(p, planned[j - 1], planned[j]));
    if (off > maxOff) [maxOff, maxAt] = [off, p];
    const q = actual[i - 1];
    if (!q || !p.t || !q.t || p.t <= q.t) continue;
    const d = dist(q, p),
      h = (p.t - q.t) / 36e5;
    // Below 1 knot counts as stopped.
    if (d / h > 1) {
      moving += h;
      movingDist += d;
    }
  }
  // Longest silence between two fixes: shows where a recorder stopped for a while.
  let gap = 0;
  for (let i = 1; i < actual.length; i++)
    if (actual[i].t && actual[i - 1].t) gap = Math.max(gap, (actual[i].t - actual[i - 1].t) / 36e5);
  const first = actual[0],
    last = actual[actual.length - 1];
  return {
    actualDist: length(actual),
    plannedDist: length(planned),
    hours: first?.t && last?.t ? (last.t - first.t) / 36e5 : null,
    speed: moving ? movingDist / moving : null,
    maxOff,
    maxAt,
    gap,
  };
}
