/* تم‌های تقویم: [شناسه، نام، گروه سنی، رنگ اول، رنگ دوم، رنگ تأکیدی، متن کارت، زمینه‌ی کارت، نقش‌ها] */
import { store } from '../core/dom.js';

const L = '#ffffff',
  D = '#1d1b26',
  N = '#171a2b',
  W = '#f4f2ff';
export const THEMES = [
  ['marine', 'ناوبری', 'بزرگسال', '#0f204b', '#00658f', '#00658f', D, '#f5f9fc', '⚓🧭🚢'],
  ['minimal', 'مینیمال', 'بزرگسال', '#e9ecef', '#adb5bd', '#212529', D, L, '◦•◦'],
  ['night', 'شب آرام', 'بزرگسال', '#14213d', '#000000', '#fca311', W, '#1b2436', '🌙⭐🕯️'],
  ['desert', 'کویر', 'بزرگسال', '#e09f3e', '#9e2a2b', '#9e2a2b', D, '#fff9ee', '🐫🌵☀️'],
  ['yalda', 'یلدا', 'بزرگسال', '#800f2f', '#2b0a12', '#d00000', D, '#fff5f5', '🍉🕯️📜'],
  ['garden', 'باغ ایرانی', 'بزرگسال', '#2d6a4f', '#95d5b2', '#1b4332', D, '#f7fdf9', '🌹🌿⛲'],
  ['tile', 'کاشی فیروزه‌ای', 'بزرگسال', '#0096a6', '#023e73', '#006d77', D, '#f2fdff', '🔷🕌🔹'],
  ['paper', 'دفتر قدیمی', 'سالمند', '#d9c6a0', '#8d6e4a', '#6b4226', D, '#fbf3e0', '📜🖋️🍂'],
  ['large', 'درشت‌خوان', 'سالمند', '#000000', '#1a1a1a', '#ffd400', '#ffffff', '#000000', ''],
  ['sunset', 'غروب', 'جوان', '#ff7b54', '#6a0572', '#c1440e', D, '#fffaf7', '🌅🕊️✨'],
  ['coffee', 'کافه', 'جوان', '#6f4e37', '#c8a27a', '#6f4e37', D, '#fdf8f2', '☕📖🥐'],
  ['blossom', 'شکوفه', 'جوان', '#ffb3c6', '#fb6f92', '#c9184a', D, '#fff7f9', '🌸🦋🌷'],
  ['travel', 'سفر', 'جوان', '#2193b0', '#6dd5ed', '#0b6e8a', D, L, '✈️🧳🗺️'],
  ['neon', 'نئون گیمر', 'نوجوان', '#12002f', '#ff007a', '#00f5d4', W, '#160f2b', '🎮👾⚡'],
  ['galaxy', 'کهکشان', 'نوجوان', '#0b0c2a', '#3a0ca3', '#f72585', W, N, '🌌☄️🌙'],
  ['music', 'ریتم', 'نوجوان', '#7209b7', '#f77f00', '#7209b7', D, L, '🎧🎵🎸'],
  ['sport', 'ورزشگاه', 'نوجوان', '#007f5f', '#80b918', '#007f5f', D, '#fbfff5', '⚽🏀🏆'],
  ['street', 'خیابان', 'نوجوان', '#232526', '#6c757d', '#ffd60a', W, '#2b2d31', '🛹🎨🔥'],
  ['unicorn', 'تک‌شاخ', 'کودک', '#ff9ad5', '#8f7bff', '#d63384', D, L, '🦄🌈⭐'],
  ['dino', 'دایناسور', 'کودک', '#4caf50', '#b7d94c', '#2e7d32', D, '#fbfff2', '🦕🌿🥚'],
  ['space', 'فضانورد', 'کودک', '#1b1f5e', '#5b2a86', '#ffb703', W, N, '🚀🪐✨'],
  ['sea', 'زیر دریا', 'کودک', '#00a6c8', '#1f4e9a', '#0277bd', D, '#f0fbff', '🐠🐙🫧'],
  ['jungle', 'دوستان جنگل', 'کودک', '#f4a261', '#2a9d8f', '#b85c00', D, '#fffaf2', '🦁🐒🌴'],
  ['candy', 'آبنبات', 'کودک', '#ff6f91', '#ffc75f', '#c2185b', D, '#fff8fb', '🍭🍬🧁'],
  ['tale', 'قصر قصه', 'کودک', '#b76cfd', '#ff8fb1', '#7b2cbf', D, '#fdf7ff', '🏰👑🪄'],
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
