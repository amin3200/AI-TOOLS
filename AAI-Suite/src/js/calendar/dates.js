/* هسته‌ی تاریخ: هر روز یک عدد صحیح (روز از ۱۹۷۰ به وقت UTC) است تا منطقه‌ی زمانی اثر نگذارد */
export const MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];
export const G_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
export const H_MONTHS = [
  'محرم',
  'صفر',
  'ربیع‌الاول',
  'ربیع‌الثانی',
  'جمادی‌الاول',
  'جمادی‌الثانی',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذی‌القعده',
  'ذی‌الحجه',
];
export const WEEKDAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];

const parts = (calendar) => {
  const f = new Intl.DateTimeFormat(`en-US-u-ca-${calendar}-nu-latn`, {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  });
  const cache = new Map();
  return (day) => {
    let v = cache.get(day);
    if (!v) {
      const p = {};
      for (const { type, value } of f.formatToParts(day * 864e5)) p[type] = parseInt(value, 10);
      v = { y: p.year, m: p.month, d: p.day };
      cache.set(day, v);
    }
    return v;
  };
};
export const jalali = parts('persian');
export const umalqura = parts('islamic-umalqura');

export const gregDay = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 864e5);
export function greg(day) {
  const t = new Date(day * 864e5);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}
export const today = () => {
  const n = new Date();
  return gregDay(n.getFullYear(), n.getMonth() + 1, n.getDate());
};
/* ۰ = شنبه … ۶ = جمعه */
export const weekday = (day) => (((day + 5) % 7) + 7) % 7;

/* روزِ معادل تاریخ شمسی؛ برای تاریخ ناموجود null */
export function jalaliDay(y, m, d) {
  if (!(y >= 1200 && y <= 1600 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
  const guess = gregDay(y + 621, 3, 21) + (m <= 7 ? (m - 1) * 31 : 186 + (m - 7) * 30) + d - 1;
  for (let k = -4; k <= 4; k++) {
    const p = jalali(guess + k);
    if (p.y === y && p.m === m && p.d === d) return guess + k;
  }
  return null;
}
export const jalaliLength = (y, m) =>
  m <= 6 ? 31 : m <= 11 ? 30 : jalaliDay(y, 12, 30) == null ? 29 : 30;

/* فاصله‌ی تقویمی به سال، ماه و روز (بر پایه‌ی شمسی) */
export function span(from, to) {
  const a = jalali(from),
    b = jalali(to);
  let months = (b.y - a.y) * 12 + (b.m - a.m);
  const anchor = (n) => {
    const i = a.y * 12 + a.m - 1 + n,
      y = Math.floor(i / 12),
      m = (i % 12) + 1;
    return jalaliDay(y, m, Math.min(a.d, jalaliLength(y, m)));
  };
  if (anchor(months) > to) months--;
  return { years: Math.floor(months / 12), months: months % 12, days: to - anchor(months) };
}
