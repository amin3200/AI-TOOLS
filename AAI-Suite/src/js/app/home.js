import { calendarCard } from '../calendar/view.js';
import { $ } from '../core/dom.js';
import { LOGO } from '../ui/logos.js';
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
    name: 'هوا به دریا',
    code: 'W2S',
    desc: 'پیش‌بینی هوا و دریا و پنجره‌ی عملیات',
    tools: [
      ['weather', 'هواشناسی'],
      ['marine', 'دریا'],
      ['window', 'پنجره‌ی عملیات'],
      ['compare', 'مقایسه‌ی مدل‌ها'],
    ],
  },
  {
    key: 'nav',
    name: 'مکان به مسیر',
    code: 'G2T',
    desc: 'ثبت مسیر و بازگشت روی ردپا',
    tools: [['trail', 'ردپا']],
  },
  {
    key: 'doc',
    name: 'عکس به متن',
    code: 'P2T',
    desc: 'OCR، متن‌سبک و ساخت پست',
    tools: [
      ['ocr', 'OCR'],
      ['litetext', 'متن‌سبک'],
      ['table', 'PDF به جدول'],
      ['post', 'پست اینستاگرام'],
    ],
  },
  {
    key: 'dl',
    name: 'ویدیو به دستگاه',
    code: 'V2D',
    desc: 'ویدئو، صدا، زیرنویس و برنامه',
    tools: [
      ['youtube', 'YouTube'],
      ['v2d', 'دانلودر V2D', 'https://amin3200.github.io/AI-TOOLS/v2d/'],
      ['apps', 'برنامه‌ها'],
      ['torrent', 'تورنت ابری'],
    ],
  },
  {
    key: 'tool',
    name: 'فایل به فایل',
    code: 'F2F',
    desc: 'کم‌حجم‌کردن، ادغام و تبدیل',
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
const head = (logo, name, code, href) =>
  `<div class="cat-head">${logo}<div><a class="cat-main" href="${href}"><strong>${name}</strong></a><small dir="ltr">${code}</small></div></div>`;
const catCard = (g, live) => `<section class="cat cat-${g.key}">
  ${ART[g.key] || ''}
  ${head(LOGO[g.key], g.name, g.code, `#${g.tools[0][0]}`)}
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
  ${head(LOGO.voice, 'ویس به متن', 'V2T', url)}
  <p>متن فارسی؛ صدا از دستگاه شما خارج نمی‌شود.</p>
  <svg class="voice-wave" viewBox="0 0 114 48" aria-hidden="true">${bars}</svg>
</section>`;
};
/* کارت تماس: پیشنهاد و ایده */
const contactCard = () => `<section class="contact">
  <h2>جای چیزی خالیه؟</h2>
  <p>اگر ابزاری کم است، جایی خوب کار نمی‌کند یا ایده‌ای در ذهن دارید، برایم بنویسید. خیلی از ابزارهای بعدی می‌توانند از همین پیشنهادها شروع شوند.</p>
  <p class="contact-links">
    <a class="btn primary" href="mailto:apirbi@gmail.com?subject=AAI%20Suite">✉️ ایمیل</a>
    <a class="btn" href="https://ble.ir/amin032" target="_blank" rel="noopener">پیام در بله</a>
  </p>
  <p><bdi dir="ltr">apirbi@gmail.com</bdi></p>
</section>`;
export function home(keepOpen) {
  $('#view').innerHTML = `
    <div class="home-head"><h1>ابزارهای AAI</h1>
      <a class="bale" href="https://ble.ir/aaitoolsbot" target="_blank" rel="noopener" aria-label="بازوی AAI در بله"><span>همین‌ها توی بله</span><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.5-4.5A8 8 0 1 1 8.5 18.5z"/></svg></i></a></div>
    <p class="lead">مجموعه ابزارهای کاربردی Amin AI. روی گوشی و کامپیوتر؛ دانلود یوتیوب به موتور همراه نیاز دارد.</p>
    <div class="cats">${calendarCard()}${GROUPS.map((g) => (g.key === 'dl' ? voiceCard() : '') + catCard(g, tileCfg().mode === 2)).join('')}</div>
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
