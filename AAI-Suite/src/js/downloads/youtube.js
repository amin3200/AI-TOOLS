import { $ } from '../core/dom.js';
import { ALT_CSS, YT_ALTS, altCards } from './sources.js';
import { youtube } from './youtube-form.js';

const youtube0 = youtube;
export function youtubeAlt() {
  youtube0();
  const host = $('#yt');
  host.insertAdjacentHTML(
    'beforeend',
    ALT_CSS +
      `<div class="alts"><h2>اگر موتور کار نکرد</h2><p class="lead">یوتیوب مرتب روش‌هایش را عوض می‌کند و ابزارهای مبتنی بر yt-dlp گاهی باید به‌روز شوند. این‌ها جایگزین‌های بیرونی هستند.</p>
  <button class="btn" id="ytShare" type="button">ارسال لینک ویدئو به یک اپ دانلودر</button><div id="ytAlts">${altCards(YT_ALTS)}</div>
  <p class="altnote">فقط محتوایی را دانلود کنید که حق استفاده‌اش را دارید. دانلود از یوتیوب با شرایط استفاده‌ی خود یوتیوب هم‌خوان نیست.</p></div>`,
  );
  const sh = $('#ytShare'),
    inp = host.querySelector('form input');
  sh.onclick = async () => {
    const u = inp.value.trim();
    if (!/^https?:\/\//.test(u)) {
      inp.focus();
      return;
    }
    if (navigator.share) {
      try {
        await navigator.share({ text: u, url: u });
      } catch {}
    } else {
      try {
        await navigator.clipboard.writeText(u);
        sh.textContent = 'لینک کپی شد';
      } catch {
        sh.textContent = 'اشتراک‌گذاری در این مرورگر ممکن نیست';
      }
    }
  };
  /* جابه‌جایی دکمه‌ی بازگشت به پایین صفحه */
  const back = host.querySelector('a.btn[href="#home"]');
  if (back) host.appendChild(back.parentElement);
}
