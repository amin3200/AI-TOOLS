import { FONTS, fontById, fontFace } from '../core/fonts.js';

/* تنظیمات تایل تأملات: فقط روی همین دستگاه می‌ماند */
const KEY = 'aai-daily';
const DEFAULTS = {
  live: true,
  every: 5,
  font: 'vazirmatn',
  size: 18,
  hl: '#ffffff',
  bg: '#ffda00',
};
export const EN_FONT = "'Cormorant Garamond', Georgia, serif";
const EN_URL =
  'https://cdn.jsdelivr.net/npm/@fontsource/cormorant-garamond@5.1.0/files/cormorant-garamond-latin-500-italic.woff2';

export function prefs() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return { ...DEFAULTS };
  }
}
export function setPref(name, value) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...prefs(), [name]: value }));
  } catch {
    /* بدون حافظه */
  }
}
export const family = () => `'${fontById(prefs().font).family}', Vazirmatn, Tahoma, sans-serif`;

export function loadFonts() {
  let style = document.getElementById('dailyfonts');
  if (!style)
    style = document.head.appendChild(
      Object.assign(document.createElement('style'), { id: 'dailyfonts' }),
    );
  style.textContent = `${fontFace(fontById(prefs().font))}@font-face{font-family:'Cormorant Garamond';font-style:italic;font-weight:500;font-display:swap;src:url("${EN_URL}") format('woff2')}`;
}

export function applyPrefs(el) {
  const p = prefs();
  loadFonts();
  el.style.setProperty('--hl', p.hl);
  el.style.setProperty('--tile', p.bg);
  el.style.setProperty('--qfont', family());
  el.style.setProperty('--qsize', `${p.size}px`);
}

const options = (list, selected) =>
  list
    .map(
      ([v, label]) =>
        `<option value="${v}"${String(v) === String(selected) ? ' selected' : ''}>${label}</option>`,
    )
    .join('');

export function settingsPanel() {
  const p = prefs();
  return `<label>حالت<select data-pref="live">${options(
    [
      [true, 'لایو'],
      [false, 'ثابت (بند روز)'],
    ],
    p.live,
  )}</select></label>
    <label>تعویض در حالت لایو<select data-pref="every">${options(
      [
        [1, '۱ دقیقه'],
        [5, '۵ دقیقه'],
        [15, '۱۵ دقیقه'],
        [30, '۳۰ دقیقه'],
        [60, '۱ ساعت'],
      ],
      p.every,
    )}</select></label>
    <label>قلم فارسی<select data-pref="font">${options(
      FONTS.map((f) => [f.id, f.name]),
      p.font,
    )}</select></label>
    <label>اندازه‌ی متن<input type="range" min="15" max="26" data-pref="size" value="${p.size}"></label>
    <label>رنگ نوار<input type="color" data-pref="hl" value="${p.hl}"></label>
    <label>رنگ تایل<input type="color" data-pref="bg" value="${p.bg}"></label>
    <button type="button" data-reset>پیش‌فرض</button>`;
}
export function resetPrefs() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* بدون حافظه */
  }
}
