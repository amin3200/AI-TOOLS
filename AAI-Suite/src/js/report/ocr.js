import { esc, fa } from '../core/dom.js';
import { avg, nz } from './format.js';

/* ---------- OCR ---------- */
export function rpOcr(S) {
  const { items, lang, scale, fileNames } = S;
  if (!items.length) return null;
  const words = (t) => (t.match(/\S+/g) || []).length;
  const tw = items.reduce((a, x) => a + words(x.text), 0),
    tc = items.reduce((a, x) => a + x.text.replace(/\s/g, '').length, 0);
  const confs = items.map((x) => x.conf).filter(nz),
    lowC = items.filter((x) => nz(x.conf) && x.conf < 70);
  const LN = { eng: 'انگلیسی', fas: 'فارسی', 'eng+fas': 'انگلیسی و فارسی' }[lang] || lang,
    QN = { 1.5: 'سریع', 2: 'متوسط', 3: 'دقیق' }[scale] || fa(scale);
  const B = [];
  B.push({
    type: 'kpis',
    items: [
      { l: 'تعداد فایل', v: fa(fileNames.length) },
      { l: 'صفحه / تصویر', v: fa(items.length) },
      { l: 'کلمه', v: fa(tw) },
      { l: 'کاراکتر (بدون فاصله)', v: fa(tc) },
      ...(confs.length
        ? [
            {
              l: 'میانگین اطمینان OCR',
              v: fa(Math.round(avg(confs))) + '٪',
              tone: avg(confs) >= 85 ? 'ok' : avg(confs) >= 70 ? 'warn' : 'bad',
            },
          ]
        : []),
    ],
  });
  if (lowC.length)
    B.push({
      type: 'callout',
      tone: 'warn',
      title: 'نیاز به بازبینی:',
      t: `اطمینان OCR در ${fa(lowC.length)} مورد کمتر از ۷۰٪ بود (${lowC.map((x) => esc(x.title)).join('، ')}). متن این موارد را با اصل سند تطبیق دهید.`,
    });
  B.push({ type: 'h', t: 'فهرست صفحه‌ها' });
  B.push({
    type: 'table',
    cls: 'sm',
    head: ['منبع', { t: 'کلمه' }, { t: 'کاراکتر' }, { t: 'اطمینان' }],
    rows: items.map((x) => [
      { h: esc(x.title), c: 'l' },
      fa(words(x.text)),
      fa(x.text.replace(/\s/g, '').length),
      nz(x.conf)
        ? {
            h: fa(Math.round(x.conf)) + '٪',
            c: x.conf >= 85 ? 'ok' : x.conf >= 70 ? 'warn' : 'bad',
          }
        : '—',
    ]),
  });
  B.push({ type: 'h', t: 'متن استخراج‌شده' });
  items.forEach((x) => {
    B.push({ type: 'h3', t: esc(x.title) });
    B.push({ type: 'pre', t: x.text.trim() || '(متنی پیدا نشد)' });
  });
  const tx = [
    `AAI OCR — ${fa(items.length)} صفحه، ${fa(tw)} کلمه`,
    '',
    ...items.map((x) => x.title + '\n' + x.text.trim()),
  ];
  return {
    kit: 'ocr',
    kitName: 'AAI OCR',
    title: 'گزارش استخراج متن (OCR)',
    fileTag: fileNames[0] || 'OCR',
    sub: fa(items.length) + ' صفحه • زبان ' + LN,
    meta: [
      ['فایل‌ها', fileNames.map(esc).join('، ')],
      ['زبان تشخیص', LN],
      ['کیفیت پردازش', QN],
      ['پردازش', 'روی دستگاه شما (بدون ارسال به سرویس)'],
    ],
    blocks: B,
    text: tx,
    foot: 'AAI OCR • Tesseract.js',
    disclaimer:
      'OCR ممکن است در متن‌های کم‌کیفیت، دست‌نویس، جدول و فارسی/انگلیسی مخلوط خطا داشته باشد. اعداد، تاریخ‌ها و نام‌ها را پیش از استفاده با سند اصلی تطبیق دهید.',
  };
}
