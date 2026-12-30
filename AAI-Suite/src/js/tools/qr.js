/* ساخت و خواندن QR؛ همه‌چیز روی همین دستگاه */
import { ASSETS } from '../core/assets.js';
import { $, esc, loadScript } from '../core/dom.js';
import { download } from './common.js';
import { cardText, wifiText } from './qr-text.js';

const field = (name, label, type = 'text') =>
  `<label>${label}<input class="tl-in" name="${name}" type="${type}" dir="auto"></label>`;
const FORMS = {
  text: '<label>لینک یا متن<textarea class="tl-in" name="text" rows="3" dir="auto"></textarea></label>',
  wifi: `${field('ssid', 'نام شبکه')}${field('pass', 'گذرواژه')}<label>امنیت<select class="tl-in" name="type"><option value="WPA">WPA / WPA2 / WPA3</option><option value="WEP">WEP</option><option value="nopass">باز</option></select></label><label class="tl-check"><input type="checkbox" name="hidden"> شبکه‌ی مخفی</label>`,
  card: `${field('name', 'نام')}${field('org', 'سازمان')}${field('title', 'سمت')}${field('phone', 'تلفن', 'tel')}${field('email', 'ایمیل', 'email')}${field('url', 'وب‌سایت', 'url')}`,
};
let stop = () => {};

export function qr() {
  stop();
  $('#view').innerHTML = `<h1>QR</h1>
    <div class="tl-chips" id="qtabs"><button type="button" data-t="text" aria-pressed="true">لینک و متن</button><button type="button" data-t="wifi" aria-pressed="false">وای‌فای</button><button type="button" data-t="card" aria-pressed="false">کارت ویزیت</button></div>
    <form id="qform" class="tl-form">${FORMS.text}<button class="btn primary">ساخت QR</button></form>
    <p id="qmsg" class="tl-msg" role="status"></p>
    <div id="qout" class="tl-out" hidden><canvas id="qcanvas"></canvas><button type="button" class="btn" id="qsave">ذخیره‌ی PNG</button></div>
    <h2 class="sec">خواندن QR</h2>
    <div class="tl-row"><button type="button" class="btn" id="qcam">دوربین</button><label class="btn">انتخاب عکس<input type="file" id="qfile" accept="image/*" hidden></label></div>
    <video id="qvideo" playsinline muted hidden></video>
    <div id="qread" class="tl-out" aria-live="polite"></div>`;
  let kind = 'text';
  const msg = (t) => ($('#qmsg').textContent = t);
  $('#qtabs').onclick = (e) => {
    const t = e.target.dataset.t;
    if (!t) return;
    kind = t;
    $('#qtabs')
      .querySelectorAll('button')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === t)));
    $('#qform').innerHTML = `${FORMS[t]}<button class="btn primary">ساخت QR</button>`;
    $('#qout').hidden = true;
    msg('');
  };
  $('#qform').onsubmit = async (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.target));
    const need = { text: v.text, wifi: v.ssid, card: v.name }[kind];
    if (!need?.trim()) return msg('فیلد اصلی خالی است.');
    const text = kind === 'wifi' ? wifiText(v) : kind === 'card' ? cardText(v) : v.text;
    try {
      await loadScript(ASSETS.qrJs);
      const make = globalThis.qrcode;
      make.stringToBytes = make.stringToBytesFuncs['UTF-8'];
      const code = make(0, 'M');
      code.addData(text);
      code.make();
      const n = code.getModuleCount(),
        cell = Math.max(4, Math.floor(720 / (n + 8))),
        canvas = $('#qcanvas'),
        ctx = canvas.getContext('2d');
      canvas.width = canvas.height = (n + 8) * cell;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#000';
      for (let r = 0; r < n; r++)
        for (let c = 0; c < n; c++)
          if (code.isDark(r, c)) ctx.fillRect((c + 4) * cell, (r + 4) * cell, cell, cell);
      $('#qout').hidden = false;
      msg('');
    } catch (err) {
      $('#qout').hidden = true;
      msg(
        /overflow/i.test(String(err))
          ? 'متن برای QR بیش از حد طولانی است.'
          : 'ساخت QR ناموفق بود. اتصال اینترنت را بررسی کنید.',
      );
    }
  };
  $('#qsave').onclick = () => $('#qcanvas').toBlob((b) => download(b, 'qr.png'));

  const found = (text) => {
    const link = /^https?:\/\//i.test(text)
      ? `<a class="btn" href="${esc(text)}" target="_blank" rel="noopener noreferrer">باز کردن لینک</a>`
      : '';
    $('#qread').innerHTML =
      `<pre dir="auto">${esc(text)}</pre><div class="tl-row"><button type="button" class="btn" id="qcopy">کپی</button>${link}</div>`;
    $('#qcopy').onclick = () => navigator.clipboard?.writeText(text);
  };
  const work = document.createElement('canvas');
  const scan = (source, w, h) => {
    const k = Math.min(1, 1200 / Math.max(w, h));
    work.width = Math.round(w * k);
    work.height = Math.round(h * k);
    const ctx = work.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, work.width, work.height);
    ctx.drawImage(source, 0, 0, work.width, work.height);
    const img = ctx.getImageData(0, 0, work.width, work.height);
    return globalThis.jsQR(img.data, img.width, img.height);
  };
  $('#qfile').onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      await loadScript(ASSETS.jsqrJs);
      const bitmap = await createImageBitmap(file);
      const hit = scan(bitmap, bitmap.width, bitmap.height);
      if (hit) found(hit.data);
      else $('#qread').textContent = 'QR در تصویر پیدا نشد.';
    } catch {
      $('#qread').textContent = 'خواندن تصویر ناموفق بود.';
    }
  };
  $('#qcam').onclick = async () => {
    const video = $('#qvideo');
    if (!video.hidden) return stop();
    let stream;
    try {
      await loadScript(ASSETS.jsqrJs);
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    } catch {
      $('#qread').textContent = 'دوربین در دسترس نیست یا اجازه داده نشد.';
      return;
    }
    video.srcObject = stream;
    video.hidden = false;
    $('#qcam').textContent = 'توقف دوربین';
    let timer = 0;
    stop = () => {
      clearInterval(timer);
      stream.getTracks().forEach((t) => t.stop());
      video.hidden = true;
      if ($('#qcam')) $('#qcam').textContent = 'دوربین';
      window.removeEventListener('hashchange', stop);
      stop = () => {};
    };
    window.addEventListener('hashchange', stop);
    if (!video.isConnected) return stop();
    await video.play().catch(() => {});
    timer = setInterval(() => {
      if (!video.isConnected) return stop();
      const hit = video.videoWidth && scan(video, video.videoWidth, video.videoHeight);
      if (hit) {
        found(hit.data);
        stop();
      }
    }, 250);
  };
}
