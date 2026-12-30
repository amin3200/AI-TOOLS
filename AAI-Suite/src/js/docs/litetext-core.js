/* ---------- متن‌سبک: پاک‌سازی و بخش‌بندی ---------- */
export const tidy = (s) =>
  s
    .normalize('NFKC')
    .replace(/\0/g, '')
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/ ?\r?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
// برآورد تقریبی: حروف فارسی و عربی توکن بیشتری می‌گیرند
export const tokens = (s) => {
  const ar = (s.match(/[\u0600-\u06ff]/g) || []).length;
  return Math.ceil(ar / 2 + (s.length - ar) / 4);
};
// فقط شماره‌ی ابتدا یا انتهای سطر (شماره‌ی صفحه) نادیده گرفته می‌شود
const key = (l) => l.trim().replace(/^[0-9۰-۹٠-٩]+|[0-9۰-۹٠-٩]+$/g, '#');
const edges = (n) => [...new Set([0, 1, n - 2, n - 1])].filter((i) => i >= 0 && i < n);
// سطرهایی که در بالا یا پایین بیش از نیمی از صفحه‌ها تکرار شده‌اند
export function stripRepeats(pages) {
  if (pages.length < 4) return pages;
  const split = pages.map((p) => p.split('\n')),
    count = new Map();
  for (const ls of split)
    for (const k of new Set(edges(ls.length).map((i) => key(ls[i]))))
      count.set(k, (count.get(k) || 0) + 1);
  return split.map((ls) => {
    const e = new Set(edges(ls.length));
    return ls
      .filter((l, i) => !(e.has(i) && count.get(key(l)) > pages.length / 2))
      .join('\n')
      .trim();
  });
}
// برش فقط روی مرز صفحه؛ صفحه‌ی خیلی بزرگ روی مرز سطر شکسته می‌شود
export function splitParts(pages, limit) {
  const parts = [];
  let cur = null;
  pages.forEach((text, i) => {
    const chunks = [''];
    for (const line of text.split('\n')) {
      const last = chunks.length - 1;
      if (chunks[last] && tokens(chunks[last] + line) > limit) chunks.push(line);
      else chunks[last] += (chunks[last] ? '\n' : '') + line;
    }
    for (const c of chunks) {
      const block = `<!-- page ${i + 1} -->\n${c}\n\n`,
        t = tokens(block);
      if (!cur || cur.tokens + t > limit) {
        cur = { from: i + 1, to: i + 1, text: '', tokens: 0 };
        parts.push(cur);
      }
      cur.text += block;
      cur.tokens += t;
      cur.to = i + 1;
    }
  });
  return parts;
}
