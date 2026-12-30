/* متر جارویی (آزمایشی): مقیاس از مرجع، طول از حرکت تصویر */
import { $, fa } from '../core/dom.js';
import { findShift, textured } from './shift.js';

const REFS = { card: ['کارت بانکی', 8.56], a4: ['کاغذ A4', 29.7] };
const W = 160,
  BOX = 0.5; // سهم کادر راهنما از عرض تصویر

export function measure() {
  $('#view').innerHTML = `<h1>متر جارویی <small>(آزمایشی)</small></h1>
    <ol><li>مرجع را روی میز بگذارید و طوری از بالا نگاه کنید که ضلع بلندش درست هم‌اندازه‌ی کادر شود.</li>
    <li>ارتفاع و زاویه‌ی گوشی را ثابت نگه دارید و نشانه‌ی + را روی یک لبه‌ی میز بیاورید.</li>
    <li>«شروع» را بزنید، آهسته تا لبه‌ی دیگر بروید و «پایان» را بزنید.</li></ol>
    <div class="tl-row"><select id="mref" class="tl-in" aria-label="مرجع">${Object.entries(REFS)
      .map(([k, [n]]) => `<option value="${k}">${n}</option>`)
      .join('')}</select><button type="button" class="chip" id="mgo">روشن کردن دوربین</button></div>
    <div class="ms-view" hidden><video playsinline muted></video><i class="ms-box"></i><i class="ms-cross">+</i></div>
    <p id="mout" class="ms-out" aria-live="polite"></p>`;
  const video = $('.ms-view video'),
    go = $('#mgo'),
    out = $('#mout'),
    canvas = document.createElement('canvas');
  let stream,
    key,
    last,
    x = 0,
    y = 0,
    bad = 0,
    running = false;

  const stop = () => {
    running = false;
    stream?.getTracks().forEach((t) => t.stop());
    window.removeEventListener('hashchange', stop);
  };
  const grab = () => {
    const w = W,
      h = Math.round((W * video.videoHeight) / video.videoWidth);
    canvas.width = w;
    canvas.height = h;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    g.drawImage(video, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data,
      a = new Uint8Array(w * h);
    for (let i = 0; i < a.length; i++) a[i] = (d[i * 4] + d[i * 4 + 1] * 2 + d[i * 4 + 2]) >> 2;
    return { a, w, h };
  };
  const length = (dx, dy) => Math.hypot(dx, dy) / ((BOX * W) / REFS[$('#mref').value][1]);
  const show = (cm) => `${fa(Math.round(cm))} سانتی‌متر`;
  const finish = (message) => {
    running = false;
    go.textContent = 'شروع';
    $('#mref').disabled = false;
    out.textContent = message;
  };
  const step = () => {
    if (!running) return;
    if (video.currentTime !== last) {
      last = video.currentTime;
      const now = grab(),
        s = findShift(key.a, now.a, key.w, key.h);
      if (!s.ok) bad++;
      else {
        bad = 0;
        out.textContent = show(length(x + s.dx, y + s.dy));
        if (Math.hypot(s.dx, s.dy) > 6) {
          x += s.dx;
          y += s.dy;
          key = now;
        }
      }
      if (bad > 8) return finish('رد تصویر گم شد. آهسته‌تر و روی سطح طرح‌دار دوباره شروع کنید.');
    }
    requestAnimationFrame(step);
  };

  go.onclick = async () => {
    if (!stream) {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
      } catch {
        out.textContent = 'دوربین در دسترس نیست. اجازه‌ی دوربین را بررسی کنید.';
        return;
      }
      if (!video.isConnected) return stop();
      window.addEventListener('hashchange', stop);
      video.srcObject = stream;
      $('.ms-view').hidden = false;
      await video.play();
      go.textContent = 'شروع';
    } else if (!running) {
      if (!video.videoWidth) return;
      key = grab();
      if (!textured(key.a)) {
        out.textContent = 'سطح خیلی ساده است. چند چیز کوچک در مسیر بگذارید.';
        return;
      }
      x = y = bad = 0;
      running = true;
      $('#mref').disabled = true;
      go.textContent = 'پایان';
      step();
    } else {
      const s = findShift(key.a, grab().a, key.w, key.h);
      const cm = length(x + (s.ok ? s.dx : 0), y + (s.ok ? s.dy : 0));
      finish(`حدود ${show(cm)} (برآورد؛ با متر مقایسه کنید)`);
    }
  };
}
