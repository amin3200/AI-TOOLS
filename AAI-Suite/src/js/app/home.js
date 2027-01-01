import { calendarCard } from '../calendar/view.js';
import { $ } from '../core/dom.js';
import { TILE_SVG } from '../ui/tile-icons.js';
import { bindLiveTile, bindTileSettings, tileCfg, tileSettings } from './live-tile.js';
import { bindDailyCard, dailyCard } from './daily.js';
import { bindDonate, donateCard } from './donate.js';

/* ---------- صفحه‌ی اصلی ---------- */
let installEvt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvt = e;
  const b = $('#install');
  if (b) b.hidden = false;
});
/* دسته‌بندی ابزارها؛ نخستین ابزار هر دسته صفحه‌ی ورودی آن است */
const GROUPS = [
  {
    key: 'sea',
    name: 'هوا و دریا',
    desc: 'پیش‌بینی هوا و دریا، پنجره‌ی عملیات و مقایسه‌ی مدل‌ها',
    tools: [
      ['weather', 'هواشناسی'],
      ['marine', 'دریا'],
      ['window', 'پنجره‌ی عملیات'],
      ['compare', 'مقایسه‌ی مدل‌ها'],
    ],
  },
  {
    key: 'nav',
    name: 'ناوبری',
    desc: 'ثبت مسیر با GPS و بازگشت روی همان ردپا',
    tools: [['trail', 'ردپا']],
  },
  {
    key: 'doc',
    name: 'اسناد و محتوا',
    desc: 'OCR عکس و PDF، متن‌سبک برای هوش مصنوعی، استخراج جدول (به‌زودی) و ساخت پست',
    tools: [
      ['ocr', 'OCR'],
      ['litetext', 'متن‌سبک'],
      ['table', 'PDF به جدول'],
      ['post', 'پست اینستاگرام'],
    ],
  },
  {
    key: 'dl',
    name: 'دانلود',
    desc: 'ویدئو، صدا و زیرنویس YouTube ، منابع جایگزین Google Play و تورنت ابری',
    tools: [
      ['youtube', 'YouTube'],
      ['v2d', 'V2D · دانلود ویدئو', 'https://amin3200.github.io/AI-TOOLS/v2d/'],
      ['apps', 'برنامه‌ها'],
      ['torrent', 'تورنت ابری'],
    ],
  },
  {
    key: 'tool',
    name: 'ابزارهای روزمره',
    desc: 'کم‌حجم‌کردن عکس، ساخت و ادغام PDF، تبدیل واحد و QR',
    tools: [
      ['photo', 'عکس'],
      ['pdf', 'PDF'],
      ['units', 'تبدیل واحد'],
      ['qr', 'QR'],
      ['measure', 'متر جارویی (به‌زودی)'],
    ],
  },
];
/* صفحه‌های فرعی زیر زبانه‌ی ابزار اصلی */
const SUBVIEW = { backtest: 'compare', postedit: 'post' };
export function groupNav(k) {
  const id = SUBVIEW[k] || k,
    g = GROUPS.find((g) => g.tools.some((t) => t[0] === id)),
    el = $('#gnav');
  el.hidden = !g || g.tools.length < 2;
  el.innerHTML = g
    ? g.tools
        .map(
          (t) =>
            `<a href="${t[2] || `#${t[0]}`}"${t[0] === id ? ' aria-current="page"' : ''}>${t[1]}</a>`,
        )
        .join('')
    : '';
}
/* پس‌زمینه‌ی متحرک کاشی‌ها (کاشی هوا و دریا موج خودش را در CSS دارد) */
const art = (body, cls) =>
  `<svg class="art ${cls || ''}" viewBox="0 0 200 48" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${body}</svg>`;
const ART = {
  sea: `<svg class="art art-sky" viewBox="0 0 90 70" aria-hidden="true"><circle class="a-sun" cx="62" cy="24" r="13"/><g class="a-cloud"><circle cx="28" cy="40" r="11"/><circle cx="42" cy="34" r="14"/><circle cx="56" cy="42" r="10"/><rect x="26" y="40" width="32" height="12" rx="6"/></g></svg>`,
  nav: art(
    '<path class="a-route" d="M6 40 C40 40 40 12 78 14 S120 42 150 30 172 16 180 14"/><circle class="a-ping" cx="180" cy="14" r="5"/><circle cx="180" cy="14" r="4" fill="#fff"/>',
  ),
  doc: art(
    '<g class="a-page"><rect x="70" y="4" width="60" height="50" rx="6"/><path d="M80 16H120M80 25H120M80 34H106"/></g><rect class="a-scan" x="62" y="8" width="76" height="3" rx="1.5"/>',
  ),
  dl: art(
    [24, 62, 100, 138, 176]
      .map(
        (x, i) =>
          `<path class="a-drop" style="animation-delay:${(i % 3) * -0.6 - i * 0.15}s" d="M${x} 6v18m-7-7 7 7 7-7"/>`,
      )
      .join('') + '<path class="a-tray" d="M10 36v7h180v-7"/>',
  ),
};
/* کاشی هر دسته: کل کارت دسته را باز می‌کند و دکمه‌ها مستقیم به ابزار می‌روند */
const catCard = (g, live) => `<section class="cat cat-${g.key}">
  ${ART[g.key] || ''}
  <div class="icons">${g.tools.map((t) => TILE_SVG[t[0]]).join('')}</div>
  <a class="cat-main" href="#${g.tools[0][0]}"><strong>${g.name}</strong></a>
  ${g.key !== 'sea' ? `<p>${g.desc}</p>` : live ? '<div class="live" id="livebox" aria-live="polite"></div>' : `<p>${g.desc}</p>`}
  <div class="cat-tools">${g.tools.map((t) => `<a href="${t[2] || `#${t[0]}`}">${t[1]}</a>`).join('')}</div>
  ${g.key === 'sea' ? '<button class="tgear" id="tgear" aria-expanded="false" aria-controls="tset">⚙ تنظیم نمایش</button>' : ''}
</section>${g.key === 'sea' ? tileSettings() : ''}`;
/* کاشی ویس به متن: صفحه‌اش جداست و فقط در نسخه‌ی آنلاین ساخته می‌شود */
const voiceCard = () => {
  const url = window.AAI_ASSETS?.voice;
  if (!url) return '';
  const bars = [10, 22, 34, 18, 40, 28, 14, 36, 24, 12, 30, 20]
    .map(
      (h, i) =>
        `<rect x="${i * 10}" y="${24 - h / 2}" width="4" height="${h}" rx="2" style="animation-delay:${-i * 0.17}s"/>`,
    )
    .join('');
  return `<section class="cat cat-voice">
  <svg class="voice-wave" viewBox="0 0 114 48" aria-hidden="true">${bars}</svg>
  <a class="cat-main" href="${url}"><strong>ویس به متن · <bdi>V2T</bdi></strong></a>
  <p>ضبط صدا یا فایل صوتی را به متن فارسی تبدیل کنید؛ صدا از دستگاه شما خارج نمی‌شود.</p>
</section>`;
};
/* کاشی بازوی بله: دانلود یوتیوب با زیرنویس */
const baleCard = () => `<section class="cat cat-bale">
  <a class="cat-main" href="https://ble.ir/aaitoolsbot" target="_blank" rel="noopener"><strong>بازوی بله · دانلود یوتیوب</strong></a>
  <p>لینک یوتیوب را بفرستید و ویدئو، صدا یا زیرنویس فارسی و انگلیسی بگیرید.</p>
  <details>
    <summary>راهنما</summary>
    <p>بازو خصوصی است. به آن پیام بدهید و آیدی عددی‌ای را که نشان می‌دهد برای مدیر بازو بفرستید تا دسترسی بدهد. بعد لینک را بفرستید و نوع فایل و زیرنویس را انتخاب کنید.</p>
    <p>کاربر بازو لازم نیست کوکی بدهد. کوکی مثل رمز حساب است؛ آن را برای کسی نفرستید.</p>
    <p>مدیر بازو: اگر خطای <bdi>Sign in to confirm</bdi> آمد، با یک حساب فرعی در پنجره‌ی خصوصی وارد یوتیوب شوید، در همان تب <bdi>youtube.com/robots.txt</bdi> را باز کنید، با افزونه‌ی خروجی کوکی فایل <bdi>cookies.txt</bdi> بگیرید، پنجره را ببندید و فایل را کنار <bdi>bot.py</bdi> بگذارید.</p>
  </details>
</section>`;
/* کارت تماس: پیشنهاد و ایده */
const contactCard = () => `<section class="contact">
  <h2>جای چیزی خالیه؟</h2>
  <p>اگر ابزاری کم است، جایی خوب کار نمی‌کند یا ایده‌ای در ذهن دارید، برایم بنویسید. خیلی از ابزارهای بعدی می‌توانند از همین پیشنهادها شروع شوند.</p>
  <p class="contact-links">
    <a class="btn primary" href="mailto:apirbi@gmail.com?subject=AAI%20Suite">✉️ ایمیل</a>
    <a class="btn" href="https://ble.ir/aaitoolsbot" target="_blank" rel="noopener">بازوی بله</a>
  </p>
  <p><bdi dir="ltr">apirbi@gmail.com</bdi></p>
</section>`;
export function home(keepOpen) {
  $('#view').innerHTML = `
    <h1>ابزارهای AAI</h1>
    <p class="lead">مجموعه ابزارهای کاربردی Amin AI. روی گوشی و کامپیوتر؛ دانلود یوتیوب به موتور همراه نیاز دارد.</p>
    <div class="cats">${calendarCard()}${GROUPS.map((g) => (g.key === 'dl' ? voiceCard() + baleCard() : '') + catCard(g, tileCfg().mode === 2)).join('')}</div>
    ${dailyCard()}
    <div class="note">فایل‌هایی که در OCR انتخاب می‌کنید روی گوشی شما پردازش می‌شوند و به هیچ سرویسی فرستاده نمی‌شوند.</div>
    <p style="text-align:center;margin-top:20px"><button class="btn primary" id="install" hidden>افزودن به صفحه‌ی اصلی</button></p>
    ${donateCard()}
    ${contactCard()}`;
  bindTileSettings(home);
  bindLiveTile();
  bindDailyCard();
  bindDonate();
  if (keepOpen === true) {
    $('#tset').hidden = false;
    $('#tgear').setAttribute('aria-expanded', 'true');
  }
  const b = $('#install');
  if (installEvt) b.hidden = false;
  b.onclick = async () => {
    if (!installEvt) return;
    installEvt.prompt();
    await installEvt.userChoice;
    installEvt = null;
    b.hidden = true;
  };
}
