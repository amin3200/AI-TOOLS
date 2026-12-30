/* جابه‌جایی بین دو فریم خاکستری (تطبیق بلوکی) */
export const R = 16;

export function findShift(a, b, w, h) {
  const cost = (dx, dy) => {
    let sum = 0,
      n = 0;
    for (let y = R; y < h - R; y += 2)
      for (let x = R; x < w - R; x += 2) {
        sum += Math.abs(a[y * w + x] - b[(y + dy) * w + x + dx]);
        n++;
      }
    return sum / n;
  };
  let best = { dx: 0, dy: 0, err: Infinity };
  for (let dy = -R; dy <= R; dy++)
    for (let dx = -R; dx <= R; dx++) {
      const err = cost(dx, dy);
      if (err < best.err) best = { dx, dy, err };
    }
  const edge = Math.abs(best.dx) === R || Math.abs(best.dy) === R;
  // دقت زیرپیکسلی با برازش سهمی
  const fine = (l, r) => {
    const d = l - 2 * best.err + r;
    return d > 0 ? (l - r) / (2 * d) : 0;
  };
  const { dx, dy, err } = best;
  return {
    dx: edge ? dx : dx + fine(cost(dx - 1, dy), cost(dx + 1, dy)),
    dy: edge ? dy : dy + fine(cost(dx, dy - 1), cost(dx, dy + 1)),
    err,
    ok: !edge && err < 25,
  };
}

/* سطح ساده و بی‌طرح قابل ردگیری نیست */
export function textured(a) {
  let mean = 0,
    dev = 0;
  for (const v of a) mean += v;
  mean /= a.length;
  for (const v of a) dev += Math.abs(v - mean);
  return dev / a.length > 6;
}
