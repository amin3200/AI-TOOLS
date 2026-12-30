/* کم‌حجم‌کردن و تغییر اندازه‌ی عکس */
import { $, esc } from '../core/dom.js';
import { baseName, download, size } from './common.js';

export async function render(file, { max, quality, type }) {
  const bitmap = await createImageBitmap(file);
  const k = max ? Math.min(1, max / Math.max(bitmap.width, bitmap.height)) : 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * k));
  canvas.height = Math.max(1, Math.round(bitmap.height * k));
  const ctx = canvas.getContext('2d');
  if (type === 'image/jpeg') {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise((res) => canvas.toBlob(res, type, quality));
  if (!blob) throw new Error('encode');
  return { blob, width: canvas.width, height: canvas.height };
}

export function photo() {
  $('#view').innerHTML = `<h1>کم‌حجم‌کردن عکس</h1>
    <p class="lead">تغییر اندازه و فشرده‌سازی؛ هیچ فایلی از دستگاه بیرون نمی‌رود.</p>
    <div class="tl-form">
      <label>بزرگ‌ترین ضلع<select class="tl-in" id="pmax"><option value="0">اندازه‌ی اصلی</option><option value="2560">۲۵۶۰ پیکسل</option><option value="1920" selected>۱۹۲۰ پیکسل</option><option value="1280">۱۲۸۰ پیکسل</option><option value="800">۸۰۰ پیکسل</option></select></label>
      <label>قالب<select class="tl-in" id="ptype"><option value="image/jpeg">JPG</option><option value="image/webp">WebP</option><option value="image/png">PNG (بدون افت کیفیت)</option></select></label>
      <label>کیفیت<input type="range" id="pq" min="30" max="95" value="75"></label>
      <label class="btn primary">انتخاب عکس‌ها<input type="file" id="pfile" accept="image/*" multiple hidden></label>
    </div>
    <div id="pout" class="tl-list" aria-live="polite"></div>`;
  let files = [],
    run = 0;
  const paint = async () => {
    const mine = ++run,
      out = $('#pout');
    if (!out) return;
    out.textContent = files.length ? 'در حال پردازش…' : '';
    const opt = {
      max: Number($('#pmax').value),
      type: $('#ptype').value,
      quality: Number($('#pq').value) / 100,
    };
    const rows = [];
    for (const file of files) {
      try {
        const r = await render(file, opt);
        const ext = r.blob.type.split('/')[1].replace('jpeg', 'jpg');
        rows.push({ ...r, name: `${baseName(file.name)}-small.${ext}`, before: file.size });
      } catch {
        rows.push({ name: file.name, error: true });
      }
      if (mine !== run || !out.isConnected) return;
    }
    out.innerHTML = rows
      .map((r, i) =>
        r.error
          ? `<div><span dir="auto">${esc(r.name)}</span><b>خوانده نشد</b></div>`
          : `<div><span dir="auto">${esc(r.name)}<small dir="ltr">${r.width}×${r.height} · ${size(r.before)} → ${size(r.blob.size)}</small></span><button type="button" class="btn" data-i="${i}">ذخیره</button></div>`,
      )
      .join('');
    out.onclick = (e) => {
      const r = rows[e.target.dataset.i];
      if (r) download(r.blob, r.name);
    };
  };
  $('#pfile').onchange = (e) => {
    files = [...e.target.files];
    paint();
  };
  $('#pmax').onchange = $('#ptype').onchange = $('#pq').onchange = paint;
}
