// Man overboard: marks the position and guides back to it. Survives a reload.
import { $, fa, store } from '../core/dom.js';
import { coordDms } from '../report/format.js';
import { bearing, distance } from './geo.js';
import { recMark, watchOff, watchOn } from './record.js';
import { TR, fdist, fdur } from './store.js';
import { setVoice, speak, voiceOn, voiceProblem } from './voice.js';

const KEY = 'mob';
const FRESH_MS = 5000;
let timer = 0;

export const mobButton = () =>
  '<button type="button" class="btn mobbtn" data-mob>🛟 MOB — نفر در آب</button>';

export function bindMobButton(root, show) {
  const b = root.querySelector('[data-mob]');
  if (b)
    b.onclick = () => {
      mobStart();
      show();
    };
}

export function syncMobBar() {
  const bar = $('#mobbar');
  bar.hidden = !TR.mob || location.hash === '#trail';
}

function setPosition(fix) {
  const m = TR.mob;
  Object.assign(m, {
    lat: fix.lat,
    lon: fix.lon,
    acc: Math.round(fix.acc || 0),
    delay: Math.max(0, Math.round((fix.t - m.t) / 1000)),
  });
  store.set(KEY, m);
  speak('موقعیت نفر در آب ثبت شد.');
  if (TR.rec || TR.fol) recMark('mob', 'MOB'); // also flag it on the active track
}

// Called for every GPS fix: a MOB pressed without a current position takes the next one.
export function mobFix() {
  if (TR.mob && TR.mob.lat == null && TR.fix && TR.fix.t >= TR.mob.t - FRESH_MS)
    setPosition(TR.fix);
}

function announce() {
  const m = TR.mob,
    f = TR.fix;
  if (!m || m.lat == null || !f) return;
  if (Date.now() - f.t > 45000) {
    speak('سیگنال GPS قطع شده است.');
    return;
  }
  speak(
    `نفر در آب. فاصله ${Math.round(distance(f, m))} متر. سمت ${Math.round(bearing(f, m))} درجه.`,
  );
}

function run() {
  watchOn();
  clearInterval(timer);
  timer = setInterval(announce, 30000);
}

export function mobStart() {
  if (TR.mob) return;
  const t = Date.now();
  TR.mob = { t };
  store.set(KEY, TR.mob);
  speak('هشدار نفر در آب.');
  try {
    navigator.vibrate?.([500, 150, 500]);
  } catch {}
  run();
  if (TR.fix && t - TR.fix.t <= FRESH_MS) {
    setPosition(TR.fix);
  }
}

function mobStop() {
  clearInterval(timer);
  TR.mob = null;
  store.set(KEY, null);
  window.speechSynthesis?.cancel();
  watchOff();
  syncMobBar();
}

export function mobResume() {
  const saved = store.get(KEY, null);
  if (saved?.t) {
    TR.mob = saved;
    run();
  }
}

export function mobScreen(root, done) {
  root.onclick = null;
  root.innerHTML = `<div class="mob">
    <div class="mobhead">نفر در آب — <span id="mob-t"></span></div>
    <div class="mobarrow" id="mob-a"></div>
    <div class="rbig" id="mob-d">—</div>
    <div class="mgrid" id="mob-g"></div>
    <p class="mwarn" id="mob-w" role="status"></p>
    <div class="mtools"><button class="btn" id="mob-v"></button><button class="btn" id="mob-s">ارسال مختصات</button><button class="btn stop" id="mob-x">پایان MOB</button></div>
    <div class="note">جایگزین دکمه‌ی MOB دستگاه ناوبری، اعلام VHF/DSC و دستورالعمل اضطراری شناور نیست. صفحه باید روشن و برنامه باز بماند.</div></div>`;

  const paint = () => {
    if (!$('#mob-d') || !TR.mob) {
      TR.ui = null;
      return;
    }
    const m = TR.mob,
      f = TR.fix,
      has = m.lat != null;
    $('#mob-t').textContent = fdur((Date.now() - m.t) / 1000);
    $('#mob-v').textContent = voiceOn() ? '🗣️ صدا روشن' : '🔇 صدا خاموش';
    const warn = [TR.err, voiceOn() ? voiceProblem() : ''];
    if (!has) warn.unshift('در انتظار GPS… موقعیت در اولین دریافت ثبت می‌شود.');
    else if (m.delay > 5) warn.unshift(`موقعیت ${fa(m.delay)} ثانیه پس از فشردن دکمه ثبت شده است.`);
    $('#mob-w').textContent = warn.filter(Boolean).join(' ');
    if (!has) return;
    const to = f && bearing(f, m),
      hd = TR.hdg;
    $('#mob-d').textContent = f ? fdist(distance(f, m), 'nm') : '—';
    $('#mob-a').innerHTML = f
      ? `<svg viewBox="-20 -20 40 40" aria-hidden="true"><path d="M0 -17 L11 13 L0 7 L-11 13 Z" transform="rotate(${to - (hd ?? 0)})"/></svg><small>${hd == null ? 'فلش نسبت به شمال' : 'فلش نسبت به جهت حرکت'}</small>`
      : '';
    $('#mob-g').innerHTML =
      `<div><b>${f ? fa(Math.round(to)) + '°' : '—'}</b><small>سمت حقیقی</small></div>
      <div><b>${fa(m.acc)} m</b><small>دقت ثبت</small></div>
      <div class="wide"><b>${coordDms(m.lat, m.lon)}</b><small>موقعیت نفر در آب</small></div>`;
  };

  $('#mob-v').onclick = () => {
    setVoice(!voiceOn());
    paint();
  };
  $('#mob-s').onclick = async () => {
    const m = TR.mob;
    if (m.lat == null) return;
    const text = `MOB ${new Date(m.t).toISOString()}\n${m.lat.toFixed(5)}, ${m.lon.toFixed(5)}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        $('#mob-s').textContent = 'کپی شد';
      }
    } catch {}
  };
  $('#mob-x').onclick = () => {
    if (!confirm('عملیات MOB پایان یابد؟ موقعیت ثبت‌شده پاک می‌شود.')) return;
    mobStop();
    TR.ui = null;
    done();
  };
  TR.ui = paint;
  paint();
  const iv = setInterval(() => {
    if (!$('#mob-d')) clearInterval(iv);
    else paint();
  }, 1000);
}
