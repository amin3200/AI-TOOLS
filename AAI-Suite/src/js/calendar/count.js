/* شمارش روز کاری و مناسبت‌های سالانه */
import { jalali, jalaliDay, jalaliLength, weekday } from './dates.js';
import { holiday } from './holidays.js';

export const MAX_RANGE = 366 * 50;
/* هر دو سرِ بازه شمرده می‌شود. extra: تعطیلات افزوده‌ی کاربر (شماره‌ی روز) */
export function workdays(a, b, extra = []) {
  const from = Math.min(a, b),
    to = Math.max(a, b),
    added = new Set(extra);
  const out = {
    total: to - from + 1,
    noFri: 0,
    noThuFri: 0,
    fridays: 0,
    thursdays: 0,
    holidays: [],
  };
  for (let day = from; day <= to; day++) {
    const w = weekday(day),
      name = holiday(day) || (added.has(day) ? 'تعطیل افزوده' : '');
    if (name) out.holidays.push({ day, name });
    if (w === 6) out.fridays++;
    if (w === 5) out.thursdays++;
    if (!name && w !== 6) out.noFri++;
    if (!name && w < 5) out.noThuFri++;
  }
  return out;
}

/* نزدیک‌ترین تکرار سالانه‌ی ماه و روز شمسی؛ ۳۰ اسفند در سال غیرکبیسه ۲۹ اسفند است */
export function nextAnnual(m, d, from) {
  const at = (y) => jalaliDay(y, m, Math.min(d, jalaliLength(y, m)));
  const { y } = jalali(from);
  return at(y) >= from ? at(y) : at(y + 1);
}
