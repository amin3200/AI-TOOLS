import { $ } from '../core/dom.js';
import { TILE_SVG } from '../ui/tile-icons.js';

export function youtube() {
  $('#view').innerHTML =
    `<style>#yt{max-width:680px;margin:auto}#yt form{display:grid;gap:12px}#yt .card{border:1px solid var(--line);border-radius:16px;padding:16px;background:var(--card);display:grid;gap:12px;min-width:0}#yt label{display:grid;gap:6px;min-width:0}#yt input,#yt select{width:100%;min-width:0;box-sizing:border-box;font:inherit;background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:12px;padding:12px}#yt img{width:100%;max-height:260px;object-fit:contain;border-radius:12px;background:#111}#yt button{justify-content:center;background:#27704d;color:white;border:0;border-radius:16px;padding:14px}#yt small{line-height:2;color:var(--muted)}</style>
  <section id="yt"><h1 dir="ltr" style="display:flex;align-items:center;justify-content:center;gap:10px;font-size:clamp(17px,4vw,26px)"><span style="width:46px">${TILE_SVG.youtube}</span>AAI YouTube Downloader</h1>
  <form><div class="card"><label>لینک ویدئو<input dir="ltr" required type="url" placeholder="https://youtu.be/…"></label><img hidden alt="پیش‌نمایش ویدئو"></div>
  <div class="card"><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px"><label>خروجی<select id="ytType"><option value="video">ویدئو MP4</option><option value="audio">صدا MP3</option><option value="fa">زیرنویس فارسی</option><option value="en">زیرنویس انگلیسی</option></select></label><label id="ytLimit">حداکثر کیفیت<select dir="ltr">${[2160, 1440, 1080, 720, 480, 360].map((n) => `<option value="${n}" ${n === 1080 ? 'selected' : ''}>${n}p</option>`).join('')}</select></label></div></div>
  <button class="btn">↓ آماده‌سازی دانلود</button><small role="status"></small><a hidden download>ذخیره فایل</a></form><p><a class="btn" href="#home">بازگشت به ابزارها</a></p></section>`;
  const f = $('#yt form'),
    input = f.querySelector('input'),
    img = f.querySelector('img'),
    kind = $('#ytType'),
    limit = $('#ytLimit'),
    msg = f.querySelector('small'),
    save = f.querySelector('a');
  const hint =
    'برای دانلود، Start.cmd را در ویندوز اجرا کنید. برای استفاده از گوشی در همان Wi-Fi، آن را با گزینه‌ی ‎--lan‎ اجرا کنید: Start.cmd --lan';
  let ready = false,
    id = '';
  msg.textContent = hint;
  if (/^https?:$/.test(location.protocol))
    fetch('/api/ready')
      .then((r) => r.text())
      .then((t) => {
        if (t === 'AAI-YT') {
          ready = true;
          msg.textContent = 'موتور متصل است • زیرنویس در صورت موجود بودن با فرمت SRT ذخیره می‌شود.';
        }
      })
      .catch(() => {});
  input.oninput = () => {
    id = '';
    img.hidden = true;
    save.hidden = true;
    try {
      const u = new URL(input.value.trim()),
        host = u.hostname.replace(/^(www|m|music)\./, ''),
        p = u.pathname.split('/');
      const v =
        host === 'youtu.be'
          ? p[1]
          : host === 'youtube.com'
            ? p[1] === 'watch'
              ? u.searchParams.get('v')
              : ['shorts', 'embed', 'live'].includes(p[1])
                ? p[2]
                : ''
            : '';
      if (v && /^[\w-]{11}$/.test(v)) {
        id = v;
        img.src = 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg';
        img.hidden = false;
      }
    } catch {}
  };
  kind.onchange = () => {
    limit.style.display = kind.value === 'video' ? 'grid' : 'none';
    save.hidden = true;
  };
  limit.onchange = () => (save.hidden = true);
  f.onsubmit = async (e) => {
    e.preventDefault();
    input.oninput();
    if (!id) {
      msg.textContent = 'لینک معتبر ویدئوی یوتیوب وارد کنید.';
      return;
    }
    if (!ready) {
      msg.textContent = hint;
      return;
    }
    const lock = (b) => Array.from(f.elements).forEach((el) => (el.disabled = b));
    lock(true);
    msg.textContent = 'در حال دریافت و پردازش… این صفحه را باز نگه دارید.';
    try {
      const r = await fetch('/api/download', {
        method: 'POST',
        headers: { 'X-AAI': '1' },
        body: JSON.stringify({ id, kind: kind.value, q: limit.querySelector('select').value }),
      });
      if (!r.ok) throw Error();
      const path = await r.text();
      if (!/^\/file\/[a-f0-9]{32}$/.test(path)) throw Error();
      save.href = path;
      save.hidden = false;
      msg.textContent = 'فایل آماده است. برای ذخیره روی دستگاه بزنید:';
    } catch {
      msg.textContent = 'دانلود نشد. اتصال، موجود بودن خروجی و پیام پنجره موتور را بررسی کنید.';
    } finally {
      lock(false);
    }
  };
}
