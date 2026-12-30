import { $ } from '../core/dom.js';
import { current } from './daily.js';

/* قاب ساعت: ساعت، تاریخ شمسی و میلادی و بند تأملات */
const fmt = (locale, options) => new Intl.DateTimeFormat(locale, options);
const TIME = fmt('fa-IR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const WEEKDAY = fmt('fa-IR', { weekday: 'long' });
const SHAMSI = fmt('fa-IR-u-ca-persian', { day: 'numeric', month: 'long', year: 'numeric' });
const MILADI = fmt('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

export function clock() {
  $('#view').innerHTML = `<section class="clock" id="clock">
    <a href="#home">بازگشت</a>
    <time></time><b></b><strong></strong><small dir="ltr"></small>
    <p><span></span></p><cite></cite></section>`;
  const root = $('#clock');
  const set = (selector, text) => {
    const el = root.querySelector(selector);
    if (el.textContent !== text) el.textContent = text;
  };
  const paint = () => {
    const now = new Date();
    const p = current();
    set('time', TIME.format(now));
    set('b', WEEKDAY.format(now));
    set('strong', SHAMSI.format(now));
    set('small', MILADI.format(now));
    set('p span', p.text);
    set('cite', `مارکوس اورلیوس، ${p.ref}`);
  };
  // صفحه تا وقتی قاب باز است خاموش نشود (اگر مرورگر اجازه بدهد)
  let lock;
  const awake = async () => {
    try {
      lock = await navigator.wakeLock?.request('screen');
    } catch {
      /* پشتیبانی نمی‌شود */
    }
    if (!root.isConnected) lock?.release();
  };
  const onVisible = () => {
    if (document.visibilityState === 'visible') awake();
  };
  document.addEventListener('visibilitychange', onVisible);
  paint();
  awake();
  const timer = setInterval(() => {
    if (root.isConnected) {
      paint();
      return;
    }
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisible);
    lock?.release();
  }, 1000);
}
