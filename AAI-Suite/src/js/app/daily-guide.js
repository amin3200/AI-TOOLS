/* راهنمای تایل تأملات: بار اول خودش باز می‌شود؛ دکمه‌ی «؟» دوباره بازش می‌کند */
import { fa, store } from '../core/dom.js';

const KEY = 'daily-guide-off';
// [جای راهنما، عنوان، توضیح]
const STEPS = [
  ['blockquote', 'متن بند', 'با لمس متن، بند کامل باز و دوباره جمع می‌شود.'],
  [
    '.daily-flip',
    'متن انگلیسی',
    'ترجمه‌ی George Long. تا باز باشد، تصویر و پست دوزبانه ساخته می‌شود.',
  ],
  ['#dailymode', 'لایو یا ثابت', 'لایو: تعویض دوره‌ای بندها. ثابت: یک بند برای هر روز.'],
  ['[data-step="1"]', 'مرور بندها', 'با پیکان‌ها به بند قبلی و بعدی بروید.'],
  ['#dailygear', 'تنظیمات', 'بازه‌ی تعویض، قلم، اندازه‌ی متن و رنگ‌ها.'],
  ['.daily-menu summary', 'خروجی تصویر', 'اشتراک یا ذخیره، با تاریخ و ساعت یا بدون آن.'],
  ['#dailypost', 'پست اینستاگرام', 'همین بند مستقیم به پست‌ساز می‌رود.'],
  ['[href="#clock"]', 'قاب ساعت', 'ساعت و تاریخ تمام‌صفحه.'],
  ['[href$=".apk"]', 'ویجت اندروید', 'دریافت APK برای صفحه‌ی اصلی گوشی.'],
];
let closed = false; // بستن با × فقط تا بارگذاری بعدی صفحه

export function bindGuide(card) {
  let box, target;
  const close = () => {
    box?.remove();
    target?.classList.remove('daily-target');
    box = target = null;
  };
  const show = (i) => {
    close();
    const [selector, title, text] = STEPS[i];
    const last = i === STEPS.length - 1;
    target = card.querySelector(selector);
    target.classList.add('daily-target');
    box = document.createElement('div');
    box.className = 'daily-guide';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'راهنمای تأملات');
    box.innerHTML = `<div class="daily-guide-head"><b>${title}</b><small>${fa(i + 1)} از ${fa(STEPS.length)}</small>
      <button type="button" data-guide="close" aria-label="بستن">×</button></div><p>${text}</p>
      <div class="daily-guide-foot"><button type="button" data-guide="off">دیگر نمایش نده</button>
      <button type="button" data-guide="next">${last ? 'پایان' : 'بعدی'}</button></div>`;
    box.onclick = (e) => {
      const action = e.target.dataset.guide;
      if (!action) return;
      if (action === 'next' && !last) return show(i + 1);
      if (action !== 'close') store.set(KEY, true);
      closed = true;
      close();
    };
    card.appendChild(box);
    // جای کادر: زیر هدف، و فلش رو به مرکز آن
    const c = card.getBoundingClientRect();
    const t = target.getBoundingClientRect();
    const w = box.offsetWidth;
    const mid = t.left - c.left + t.width / 2;
    const left = Math.max(8, Math.min(mid - w / 2, c.width - w - 8));
    box.style.left = `${left}px`;
    box.style.top = `${t.bottom - c.top + 12}px`;
    box.style.setProperty('--arrow', `${Math.max(14, Math.min(mid - left, w - 14))}px`);
    if (i) box.scrollIntoView({ block: 'nearest' });
  };
  card.querySelector('#dailyhelp').onclick = () => (box ? close() : show(0));
  if (!closed && !store.get(KEY, false)) show(0);
}
