import { ALT_ICON } from '../ui/tile-icons.js';

export const YT_ALTS = [
  {
    k: 'seal',
    n: 'Seal',
    p: 'اندروید',
    d: 'رابط ساده و متن‌باز روی yt-dlp؛ پلی‌لیست، زیرنویس و صدا. ',
    u: 'https://f-droid.org/packages/com.junkfood.seal/',
  },
  {
    k: 'ytdlnis',
    n: 'YTDLnis',
    p: 'اندروید',
    d: 'نزدیک‌ترین جایگزین Seal، با صف و زمان‌بندی دانلود.',
    u: 'https://f-droid.org/packages/com.deniscerri.ytdl/',
  },
  {
    k: 'newpipe',
    n: 'NewPipe',
    p: 'اندروید',
    d: 'مرورگر و دانلودر مستقل، بدون حساب گوگل و بدون وابستگی به yt-dlp.',
    u: 'https://newpipe.net',
  },
  {
    k: 'termux',
    n: 'Termux',
    p: 'اندروید',
    d: 'ترمینال روی گوشی؛ با نصب yt-dlp بیشترین کنترل را می‌دهد.',
    u: 'https://termux.dev',
  },
  {
    k: 'ytdlp',
    n: 'yt-dlp',
    p: 'همه‌جا',
    d: 'موتور اصلی که بیشتر ابزارها رویش ساخته شده‌اند. خط فرمان.',
    u: 'https://github.com/yt-dlp/yt-dlp/releases/latest',
  },
  {
    k: 'cobalt',
    n: 'cobalt',
    p: 'وب',
    d: 'سرویس وب ساده؛ قابل نصب روی سرور خودتان.',
    u: 'https://cobalt.tools',
  },
  {
    k: 'ovd',
    n: 'Open Video Downloader',
    p: 'ویندوز و مک',
    d: 'رابط گرافیکی دسکتاپ روی yt-dlp.',
    u: 'https://jely2002.github.io/youtube-dl-gui/',
  },
  {
    k: 'tartube',
    n: 'Tartube',
    p: 'دسکتاپ',
    d: 'مدیریت کتابخانه‌ی ویدئوها و کانال‌ها.',
    u: 'https://tartube.sourceforge.io/',
  },
];
export const APP_SRCS = [
  {
    k: 'aurora',
    n: 'Aurora Store',
    p: 'اندروید',
    d: 'کلاینت متن‌باز Google Play. خودش اپ است و لینک لازم ندارد.',
    u: 'https://auroraoss.com',
  },
  {
    k: 'apkmirror',
    n: 'APKMirror',
    p: 'وب',
    d: 'نسخه‌های اصلی امضادار؛ امضا قابل‌مقایسه با نسخه‌ی رسمی است.',
    u: 'https://www.apkmirror.com',
    deep: (p) =>
      `https://www.apkmirror.com/?post_type=app_release&searchtype=apk&s=${encodeURIComponent(p)}`,
  },
  {
    k: 'fdroid',
    n: 'F-Droid',
    p: 'اندروید',
    d: 'فروشگاه برنامه‌های متن‌باز.',
    u: 'https://f-droid.org',
    deep: (p) => `https://f-droid.org/packages/${encodeURIComponent(p)}/`,
  },
  {
    k: 'obtainium',
    n: 'Obtainium',
    p: 'اندروید',
    d: 'نسخه‌های جدید را مستقیم از منبع خود برنامه می‌گیرد؛ اگر نصب باشد، لینک «این برنامه» آن را مستقیم در Obtainium اضافه می‌کند.',
    u: 'https://f-droid.org/packages/dev.imranr.obtainium.fdroid/',
    deep: (p) =>
      `obtainium://add/https://play.google.com/store/apps/details?id=${encodeURIComponent(p)}`,
  },
  {
    k: 'uptodown',
    n: 'Uptodown',
    p: 'وب',
    d: 'فروشگاه جایگزین با نسخه‌های قدیمی و جدید.',
    u: 'https://en.uptodown.com',
  },
  {
    k: 'apkpure',
    n: 'APKPure',
    p: 'وب',
    d: 'فروشگاه جایگزین؛ منبع را قبل از نصب بسنجید.',
    u: 'https://apkpure.com',
  },
  {
    k: 'apkcombo',
    n: 'APKCombo',
    p: 'وب',
    d: 'لینک Google Play را می‌گیرد و فایل می‌دهد.',
    u: 'https://apkcombo.com/apk-downloader/',
  },
  {
    k: 'evozi',
    n: 'Evozi APK Downloader',
    p: 'وب',
    d: 'لینک Google Play را می‌گیرد. ممکن است گاهی کار نکند.',
    u: 'https://apps.evozi.com/apk-downloader/',
    deep: (p) => `https://apps.evozi.com/apk-downloader/?id=${encodeURIComponent(p)}`,
  },
];
export const ALT_CSS = `<style>.alts{margin-top:26px}.alts h2{font-size:20px;margin:0 0 4px}.alts .lead{color:var(--muted);margin:0 0 12px}.alt{display:flex;gap:12px;align-items:flex-start;padding:12px;border:1px solid var(--line);border-radius:16px;background:var(--card);margin:8px 0}.alt .ai{width:52px;height:52px;flex:none}.alt .ab{flex:1;min-width:0}.alt strong{display:block}.alt p{margin:2px 0;color:var(--muted);font-size:14px;line-height:1.7}.alt .pl{display:inline-block;font-size:12px;border:1px solid var(--line);border-radius:99px;padding:0 9px;color:var(--muted);margin-inline-end:6px}.alt .ar{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}.alt .ar a{font-size:13px;text-decoration:none;border:1px solid var(--line);border-radius:10px;padding:2px 12px;color:var(--ink)}.alt .ar a.pri{background:var(--ink);color:var(--card);border-color:var(--ink)}.altnote{font-size:13px;color:var(--muted);margin-top:10px;line-height:1.8}.pkg{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0}.pkg code{direction:ltr;unicode-bidi:isolate;background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:2px 10px}</style>`;
export function altCards(list, pkg) {
  return list
    .map((a) => {
      const deep =
        pkg && a.deep
          ? `<a class="pri" target="_blank" rel="noopener noreferrer" href="${a.deep(pkg)}">این برنامه در ${a.n}</a>`
          : '';
      return `<div class="alt"><span class="ai">${ALT_ICON[a.k]}</span><div class="ab"><strong>${a.n}</strong><span class="pl">${a.p}</span><p>${a.d}</p><div class="ar">${deep}<a target="_blank" rel="noopener noreferrer" href="${a.u}">صفحه‌ی دانلود</a></div></div></div>`;
    })
    .join('');
}
