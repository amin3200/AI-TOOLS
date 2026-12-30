export const FPSO = { n: 'FPSO Cyrus', lat: 26.725639, lon: 52.072611 };

/* مکان‌های پیشنهادی. مختصات بندرها و جزیره‌ها نقطه‌ی مرجع‌اند، نه دهانه‌ی اسکله. */
export const PLACES = [
  FPSO,
  { n: 'کیش', lat: 26.56, lon: 54.02 },
  { n: 'سیری', lat: 25.91, lon: 54.54 },
  { n: 'لاوان', lat: 26.8, lon: 53.36 },
  { n: 'بندر آفتاب', lat: 26.71754, lon: 53.92737 },
  { n: 'بندر چارک', lat: 26.73389, lon: 54.27444 },
  { n: 'بندر نخیلو', lat: 26.89111, lon: 53.4875 },
  { n: 'بهرگان', lat: 29.82843, lon: 50.27006 },
  { n: 'خارگ', lat: 29.245, lon: 50.31 },
];
export const samePlace = (a, b) =>
  Math.abs(a.lat - b.lat) < 0.005 && Math.abs(a.lon - b.lon) < 0.005;
