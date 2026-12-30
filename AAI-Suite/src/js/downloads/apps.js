import { $, esc } from '../core/dom.js';
import { ALT_CSS, APP_SRCS, altCards } from './sources.js';
import { TILE_SVG } from '../ui/tile-icons.js';

export function appsView() {
  $('#view').innerHTML =
    ALT_CSS +
    `<section id="apps" style="max-width:680px;margin:auto"><h1 style="display:flex;align-items:center;justify-content:center;gap:10px;font-size:clamp(17px,4vw,26px)"><span style="width:46px">${TILE_SVG.apps}</span>دانلود برنامه</h1>
  <p class="lead" style="text-align:center;color:var(--muted)">لینک Google Play یا نام بسته را بچسبانید و منبع مناسب را انتخاب کنید.</p>
  <label style="display:grid;gap:6px">لینک Google Play یا نام بسته<input id="apkIn" dir="ltr" placeholder="https://play.google.com/store/apps/details?id=…" style="width:100%;box-sizing:border-box;font:inherit;background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:12px;padding:12px"></label>
  <div class="pkg" id="pkgBox" hidden></div>
  <div id="apkList">${altCards(APP_SRCS)}</div>
  <p class="altnote">برنامه‌ی رایگان را از منبعی بگیرید که می‌شناسید و بعد از نصب مجوزها را ببینید. این صفحه فقط مسیر را نشان می‌دهد و خودش فایلی دانلود نمی‌کند. برنامه ممکن است در همه‌ی منبع‌ها نباشد. دور زدن پرداخت برنامه‌های پولی توصیه نمی‌شود.</p>
  <p><a class="btn" href="#home">بازگشت به ابزارها</a></p></section>`;
  const inp = $('#apkIn'),
    box = $('#pkgBox'),
    list = $('#apkList');
  inp.oninput = () => {
    const v = inp.value.trim();
    let p = '';
    try {
      const u = new URL(v);
      p = u.searchParams.get('id') || '';
    } catch {
      if (/^[a-zA-Z][\w]*(\.[a-zA-Z_][\w]*)+$/.test(v)) p = v;
    }
    if (!/^[a-zA-Z][\w]*(\.[a-zA-Z_][\w]*)+$/.test(p)) p = '';
    list.innerHTML = altCards(APP_SRCS, p);
    if (p) {
      box.hidden = false;
      box.innerHTML = `<span>بسته:</span><code>${esc(p)}</code><button class="btn" type="button" id="cpk">کپی</button><a class="btn" target="_blank" rel="noopener noreferrer" href="https://play.google.com/store/apps/details?id=${encodeURIComponent(p)}">Google Play</a>`;
      $('#cpk').onclick = async (e) => {
        try {
          await navigator.clipboard.writeText(p);
          e.target.textContent = 'کپی شد';
        } catch {}
      };
    } else box.hidden = true;
  };
}
