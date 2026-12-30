/* تم‌های تقویم: [شناسه، نام، گروه سنی، رنگ اول، رنگ دوم، رنگ تأکیدی، متن کارت، زمینه‌ی کارت، نقش‌ها] */
import { store } from '../core/dom.js';

const L = '#ffffff',
  D = '#1d1b26',
  W = '#f4f2ff';
export const THEMES = [
  ['marine', 'ناوبری', 'دریایی', '#0f204b', '#00658f', '#00658f', D, '#f5f9fc', '⚓🧭🚢'],
  ['abyss', 'اقیانوس ژرف', 'دریایی', '#03111f', '#0a3d62', '#38bdf8', '#e8f4ff', '#0d2237', '🌊⚓'],
  ['harbour', 'بندر', 'دریایی', '#33495c', '#8aa4b8', '#1d4e6f', D, '#f6f9fb', '🚢🏗️⚓'],
  [
    'bridge',
    'پل فرماندهی',
    'دریایی',
    '#050b0a',
    '#10302a',
    '#3ddc97',
    '#e6fff4',
    '#0e1f1b',
    '🧭📡',
  ],
  ['offshore', 'فراساحل', 'دریایی', '#12263a', '#e8710a', '#b45309', D, '#fffaf4', '🛢️🚁🌊'],
  ['dawn', 'سپیده‌ی دریا', 'دریایی', '#1f4e79', '#f4a582', '#1f4e79', D, '#fff8f3', '🌅⛵'],
  ['minimal', 'مینیمال', 'بزرگسال', '#e9ecef', '#adb5bd', '#212529', D, L, '◦•◦'],
  ['night', 'شب آرام', 'بزرگسال', '#14213d', '#000000', '#fca311', W, '#1b2436', '🌙⭐🕯️'],
  ['desert', 'کویر', 'بزرگسال', '#e09f3e', '#9e2a2b', '#9e2a2b', D, '#fff9ee', '🐫🌵☀️'],
  ['yalda', 'یلدا', 'بزرگسال', '#800f2f', '#2b0a12', '#d00000', D, '#fff5f5', '🍉🕯️📜'],
  ['garden', 'باغ ایرانی', 'بزرگسال', '#2d6a4f', '#95d5b2', '#1b4332', D, '#f7fdf9', '🌹🌿⛲'],
  ['tile', 'کاشی فیروزه‌ای', 'بزرگسال', '#0096a6', '#023e73', '#006d77', D, '#f2fdff', '🔷🕌🔹'],
  ['paper', 'دفتر قدیمی', 'سالمند', '#d9c6a0', '#8d6e4a', '#6b4226', D, '#fbf3e0', '📜🖋️🍂'],
  ['large', 'درشت‌خوان', 'سالمند', '#000000', '#1a1a1a', '#ffd400', '#ffffff', '#000000', ''],
].map(([id, name, age, c1, c2, accent, ink, card, deco]) => ({
  id,
  name,
  age,
  c1,
  c2,
  accent,
  ink,
  card,
  deco,
}));

export const theme = () => THEMES.find((t) => t.id === store.get('cal-theme')) || THEMES[0]; // پیش‌فرض: ناوبری;
export const setTheme = (id) => store.set('cal-theme', id);
export const themeStyle = (t = theme()) =>
  `--c1:${t.c1};--c2:${t.c2};--ac:${t.accent};--tink:${t.ink};--tcard:${t.card}`;
export const decor = (t = theme()) => {
  const marks = Array.from(new Intl.Segmenter().segment(t.deco), (s) => s.segment);
  if (!marks.length) return '';
  return `<div class="cal-deco" aria-hidden="true">${Array.from(
    { length: 9 },
    (_, i) =>
      `<i style="left:${(i * 37 + 7) % 92}%;top:${(i * 53 + 5) % 80}%;animation-delay:-${i * 0.7}s">${marks[i % marks.length]}</i>`,
  ).join('')}</div>`;
};
