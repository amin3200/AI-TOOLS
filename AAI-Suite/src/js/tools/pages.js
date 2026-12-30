/* «1-3,5» → [[1,2,3],[5]] ؛ هر بخش یک فایل خروجی. ورودی نادرست → null */
export function parseRanges(text, count) {
  const clean = String(text)
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[،؛;]/g, ',')
    .replace(/\s/g, '');
  const groups = [];
  for (const part of clean.split(',').filter(Boolean)) {
    const m = /^(\d+)(?:-(\d+))?$/.exec(part);
    if (!m) return null;
    const a = Number(m[1]),
      b = Number(m[2] || m[1]);
    if (a < 1 || b < a || b > count) return null;
    groups.push(Array.from({ length: b - a + 1 }, (_, i) => a + i));
  }
  return groups.length ? groups : null;
}
