import passages from './book.json';
import { $ } from '../core/dom.js';
import { ICON, SCENE } from './daily-art.js';
import { bindGuide } from './daily-guide.js';
import { applyPrefs, prefs, resetPrefs, setPref, settingsPanel } from './daily-prefs.js';
import { sendStory } from './share.js';

const APK = 'https://github.com/amin3200/AI-TOOLS/releases/download/widget-v0.1/app-debug.apk';
const FA = new Intl.NumberFormat('fa-IR');
const WEEKDAY = new Intl.DateTimeFormat('fa-IR', { weekday: 'long' });
const SHAMSI = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const MILADI = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
let offset = 0; // جابه‌جایی دستی با پیکان‌ها

export function current(live = prefs().live) {
  const now = new Date();
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
  const slot = live
    ? Math.floor((now - new Date(now).setHours(0, 0, 0, 0)) / (prefs().every * 60000))
    : 0;
  const n = passages.length;
  return passages[(((day + slot + offset) % n) + n) % n];
}

const icon = (name, label, attrs) =>
  `<button type="button" class="daily-ico" data-tip="${label}" aria-label="${label}" ${attrs}>${ICON[name]}</button>`;
const link = (name, label, attrs) =>
  `<a class="daily-ico" data-tip="${label}" aria-label="${label}" ${attrs}>${ICON[name]}</a>`;
const item = (mode, stamp, label) =>
  `<button type="button" data-send="${mode}" data-stamp="${stamp}">${label}</button>`;

export const dailyCard = () => `<figure class="daily" id="daily">
  <div class="daily-head">${ICON.book}<b>تأملات</b><div class="daily-date"><strong></strong><small dir="ltr"></small></div>
    <div class="daily-nav">${icon('prev', 'بند قبلی', 'data-step="-1"')}<button type="button" id="dailymode" data-tip="لایو یا ثابت"></button>${icon('next', 'بند بعدی', 'data-step="1"')}${icon('gear', 'تنظیمات', 'id="dailygear" aria-expanded="false"')}<button type="button" class="daily-ico" id="dailyhelp" data-tip="راهنما" aria-label="راهنما">؟</button></div></div>
  <div class="daily-settings" hidden></div>
  <blockquote title="لمس برای متن کامل" tabindex="0" role="button" aria-expanded="false"><span></span></blockquote>
  <button type="button" class="daily-flip" data-tip="ترجمه‌ی George Long" aria-expanded="false">${ICON.down}<span dir="ltr">English</span></button>
  <p class="daily-en" dir="ltr" lang="en" hidden></p>
  <figcaption></figcaption>
  <div class="daily-foot">
    <details class="daily-menu"><summary class="daily-ico" data-tip="تصویر: اشتراک و ذخیره" aria-label="تصویر: اشتراک و ذخیره">${ICON.image}</summary>
      <div>${item('share', 0, 'اشتراک')}${item('share', 1, 'اشتراک با تاریخ و ساعت')}${item('save', 0, 'ذخیره')}${item('save', 1, 'ذخیره با تاریخ و ساعت')}</div></details>
    ${icon('post', 'ساخت پست اینستاگرام از این بند', 'id="dailypost"')}
    ${link('clock', 'قاب ساعت: ساعت و تاریخ تمام‌صفحه', 'href="#clock"')}
    ${link('widget', 'دریافت ویجت اندروید (APK)', `href="${APK}" rel="noopener"`)}
  </div>
  ${SCENE}</figure>`;

export function bindDailyCard() {
  const card = $('#daily');
  if (!card) return;
  const find = (s) => card.querySelector(s);
  const quote = find('blockquote'),
    mode = $('#dailymode'),
    gear = $('#dailygear'),
    panel = find('.daily-settings');
  const flip = find('.daily-flip'),
    english = find('.daily-en'),
    menu = find('.daily-menu');
  let shown;
  const paint = () => {
    const now = new Date();
    find('.daily-date strong').textContent = `${WEEKDAY.format(now)}، ${SHAMSI.format(now)}`;
    find('.daily-date small').textContent = MILADI.format(now);
    mode.textContent = prefs().live ? 'لایو' : 'ثابت';
    mode.setAttribute('aria-pressed', String(prefs().live));
    const p = current();
    if (p === shown) return;
    shown = p;
    quote.replaceChildren(Object.assign(document.createElement('span'), { textContent: p.text }));
    english.textContent = p.en;
    find('figcaption').textContent =
      `${FA.format(passages.indexOf(p) + 1)} از ${FA.format(passages.length)} · مارکوس اورلیوس، ${p.ref}`;
  };
  const toggle = () => quote.setAttribute('aria-expanded', String(card.classList.toggle('open')));
  quote.onclick = toggle;
  quote.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggle();
    }
  };
  flip.onclick = () => {
    english.hidden = !english.hidden;
    flip.setAttribute('aria-expanded', String(!english.hidden));
  };
  mode.onclick = () => {
    setPref('live', !prefs().live);
    panel.hidden = true;
    paint();
  };
  gear.onclick = () => {
    panel.hidden = !panel.hidden;
    gear.setAttribute('aria-expanded', String(!panel.hidden));
    if (!panel.hidden) panel.innerHTML = settingsPanel();
  };
  panel.oninput = (e) => {
    const name = e.target.dataset.pref;
    if (!name) return;
    const v = e.target.value;
    setPref(
      name,
      name === 'live' ? v === 'true' : ['every', 'size'].includes(name) ? Number(v) : v,
    );
    applyPrefs(card);
    paint();
  };
  panel.onclick = (e) => {
    if (!('reset' in e.target.dataset)) return;
    resetPrefs();
    panel.innerHTML = settingsPanel();
    applyPrefs(card);
    paint();
  };
  card.querySelectorAll('[data-step]').forEach((b) => {
    b.onclick = () => {
      offset += Number(b.dataset.step);
      paint();
    };
  });
  card.querySelectorAll('[data-send]').forEach((b) => {
    b.onclick = () => {
      const now = new Date();
      menu.open = false;
      sendStory(shown, b.dataset.send, {
        number: `${FA.format(passages.indexOf(shown) + 1)} از ${FA.format(passages.length)}`,
        english: !english.hidden,
        stamp: b.dataset.stamp === '1' && [
          `${WEEKDAY.format(now)}، ${SHAMSI.format(now)}`,
          `${MILADI.format(now)} - ${now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`,
        ],
      }).catch(() => {
        find('figcaption').textContent = 'ساخت تصویر ناموفق بود.';
      });
    };
  });
  // بند به بخش پست اینستاگرام می‌رود؛ اگر انگلیسی باز باشد دوزبانه می‌شود
  $('#dailypost').onclick = () => {
    try {
      sessionStorage.setItem(
        'aai-post-seed',
        JSON.stringify({ fa: shown.text, en: english.hidden ? '' : shown.en }),
      );
    } catch {
      return;
    }
    location.hash = '#post';
  };
  applyPrefs(card);
  paint();
  bindGuide(card);
  // تا وقتی کاربر مشغول تایل است، بند عوض نمی‌شود
  const timer = setInterval(() => {
    if (!card.isConnected) clearInterval(timer);
    else if (
      !card.matches(':hover, .open') &&
      !card.querySelector('.daily-guide') &&
      !menu.open &&
      panel.hidden &&
      english.hidden
    )
      paint();
  }, 5000);
}
