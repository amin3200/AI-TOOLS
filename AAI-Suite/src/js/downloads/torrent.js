import { $ } from '../core/dom.js';
import { TILE_SVG } from '../ui/tile-icons.js';

/* ---------- تورنت ابری ---------- */
const SERVICES = [
  ['Seedr', 'https://www.seedr.cc', 'فایل را روی فضای ابری می‌گیرد؛ پخش و دانلود. حساب لازم دارد.'],
  [
    'SonicBit',
    'https://sonicbit.net',
    'شبیه Seedr. حساب لازم دارد؛ فایل‌های حساب رایگان بعد از مدتی پاک می‌شوند.',
  ],
  ['Webtor', 'https://webtor.io', 'پخش و دانلود مستقیم در مرورگر، بدون ثبت‌نام.'],
];
export function torrentView() {
  $('#view').innerHTML = `<section style="max-width:680px;margin:auto">
    <h1 style="display:flex;align-items:center;justify-content:center;gap:10px"><span style="width:46px">${TILE_SVG.torrent}</span>تورنت ابری</h1>
    <p class="lead">لینک magnet را بچسبانید، سرویس را باز کنید و آنجا Paste کنید</p>
    <input id="mg" dir="ltr" aria-label="لینک magnet" placeholder="magnet:?xt=urn:btih:…" style="width:100%;box-sizing:border-box;font:inherit;background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:12px;padding:12px">
    <div class="label" id="mgs" aria-live="polite"></div>
    ${SERVICES.map(([n, u, d]) => `<div class="res"><h3>${n}</h3><p>${d}</p><div class="acts"><a class="btn" data-go href="${u}" target="_blank" rel="noopener noreferrer">باز کردن ${n}</a></div></div>`).join('')}
    <p class="label">این‌ها سرویس‌های بیرونی‌اند و شرایطشان ممکن است تغییر کند. فقط محتوایی را دانلود کنید که اجازه‌اش را دارید.</p></section>`;
  // لینک پیش از باز شدن سرویس در کلیپ‌بورد قرار می‌گیرد
  $('#view')
    .querySelectorAll('[data-go]')
    .forEach((a) => {
      a.onclick = () => {
        const v = $('#mg').value.trim(),
          s = $('#mgs');
        if (!v) return;
        Promise.resolve()
          .then(() => navigator.clipboard.writeText(v))
          .then(
            () => {
              s.textContent = 'لینک کپی شد';
            },
            () => {
              s.textContent = 'کپی نشد؛ لینک را دستی کپی کنید';
            },
          );
      };
    });
}
