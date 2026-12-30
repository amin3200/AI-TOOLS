import { ASSETS } from './assets.js';

/* قلم‌های فارسی گزارش (همگی با مجوز OFL).
   هر فایل: [مسیر در npm، نام فایل در نسخه‌ی سایت، وزن، محدوده‌ی یونیکد] */
const AR = 'U+0600-06FF,U+0750-077F,U+200C-200F,U+2010-2011,U+FB50-FDFF,U+FE70-FEFF';
const LA = 'U+0000-00FF,U+2000-206F,U+2190-21FF';
const est = (s, range) => [
  `@fontsource-variable/estedad@6.0.0/files/estedad-${s}-wght-normal.woff2`,
  `estedad-${s}.woff2`,
  '100 900',
  range,
];
const stat = (pkg, name, weight) => [`${pkg}/dist/${name}.woff2`, `${name}.woff2`, weight];
export const FONTS = [
  {
    id: 'vazirmatn',
    name: 'وزیرمتن',
    family: 'Vazirmatn',
    files: [
      ['vazirmatn@33.0.3/fonts/webfonts/Vazirmatn%5Bwght%5D.woff2', 'vazirmatn.woff2', '100 900'],
    ],
  },
  {
    id: 'estedad',
    name: 'استعداد',
    family: 'Estedad',
    files: [est('arabic', AR), est('latin', LA)],
  },
  {
    id: 'shabnam',
    name: 'شبنم',
    family: 'Shabnam',
    files: [
      stat('shabnam-font@5.0.0', 'Shabnam', '400'),
      stat('shabnam-font@5.0.0', 'Shabnam-Bold', '700 900'),
    ],
  },
  {
    id: 'sahel',
    name: 'ساحل',
    family: 'Sahel',
    files: [
      stat('sahel-font@3.4.0', 'Sahel', '400'),
      stat('sahel-font@3.4.0', 'Sahel-Bold', '700'),
      stat('sahel-font@3.4.0', 'Sahel-Black', '800 900'),
    ],
  },
  {
    id: 'samim',
    name: 'صمیم',
    family: 'Samim',
    files: [
      stat('samim-font@4.0.5', 'Samim', '400'),
      stat('samim-font@4.0.5', 'Samim-Bold', '700 900'),
    ],
  },
];
export const fontById = (id) => FONTS.find((f) => f.id === id) || FONTS[0];
export const fontUrl = ([path, local]) =>
  ASSETS.fontDir ? ASSETS.fontDir + local : 'https://cdn.jsdelivr.net/npm/' + path;
export const fontFace = (font, url = fontUrl) =>
  font.files
    .map(
      (f) =>
        `@font-face{font-family:'${font.family}';src:url("${url(f)}") format('woff2');font-weight:${f[2]};font-display:swap${f[3] ? ';unicode-range:' + f[3] : ''}}`,
    )
    .join('');
