import { $, store } from '../core/dom.js';
import { FONTS, fontById, fontFace, fontUrl } from '../core/fonts.js';
import { RP_CSS, rpDocHtml, rpId, rpText } from './document.js';
import { REPORTER, p2 } from './format.js';
import { giveFile } from '../trail/gpx.js';

/* ---------- رابط: پیش‌نمایش و خروجی‌ها ---------- */
const RPT_UI_CSS = `
#rpt{position:fixed;inset:0;z-index:1000;display:flex;flex-direction:column;background:var(--bg);color:var(--ink);font-family:var(--font)}
#rpt[hidden]{display:none!important}
.rpt-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px 12px;padding-top:max(10px,env(safe-area-inset-top,0px));border-bottom:1px solid var(--line);background:var(--card)}
.rpt-bar strong{flex:1 1 110px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:15px}
.rpt-bar select{width:auto;flex:none;padding:5px 10px;font-size:14px}
.rpt-acts{display:flex;gap:6px;flex-wrap:wrap}
.rpt-bar .btn{padding:5px 14px;font-size:14px}
#rpt-fr{flex:1;width:100%;border:0;background:#e6e9ee;min-height:0}
#rpt-toast{position:absolute;inset-inline:12px;bottom:calc(14px + env(safe-area-inset-bottom,0px));margin:auto;max-width:460px;background:#202124;color:#fff;padding:10px 16px;border-radius:12px;font-size:14px;text-align:center;opacity:0;pointer-events:none;transition:opacity .2s}
#rpt-toast.on{opacity:.96}
body.rpt-open{overflow:hidden}
.rbtn{display:inline-flex;align-items:center;gap:6px}.rbtn svg{width:16px;height:16px}
`;
let RPCUR = null,
  toastT = 0;
function rpToast(msg) {
  const t = $('#rpt-toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('on'), 3800);
}
function rpSafe(n) {
  return (
    String(n)
      .replace(/<[^>]+>/g, '')
      .replace(/[^\p{L}\p{N} ._-]/gu, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 70) || 'report'
  );
}
function rpUi() {
  if ($('#rpt')) return;
  const st = document.createElement('style');
  st.textContent = RPT_UI_CSS;
  document.head.appendChild(st);
  const el = document.createElement('div');
  el.id = 'rpt';
  el.hidden = true;
  el.dir = 'rtl';
  el.lang = 'fa';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'پیش‌نمایش گزارش');
  el.innerHTML = `<div class="rpt-bar"><button class="btn" id="rpt-x" aria-label="بستن گزارش">✕ بستن</button><strong id="rpt-t"></strong><select id="rpt-font" aria-label="قلم گزارش">${FONTS.map((f) => `<option value="${f.id}">قلم ${f.name}</option>`).join('')}</select><span class="rpt-acts"><button class="btn primary" id="rpt-pdf">PDF / چاپ</button><button class="btn" id="rpt-html">فایل HTML</button><button class="btn" id="rpt-png">تصویر PNG</button><button class="btn" id="rpt-txt">متن خلاصه</button></span></div><iframe id="rpt-fr" title="گزارش"></iframe><div id="rpt-toast" role="status" aria-live="polite"></div>`;
  document.body.appendChild(el);
  $('#rpt-x').onclick = rpClose;
  $('#rpt-font').value = curFont().id;
  $('#rpt-font').onchange = (e) => {
    store.set('rpfont', e.target.value);
    if (RPCUR) rpShow();
  };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !el.hidden) rpClose();
  });
  $('#rpt-pdf').onclick = () => {
    if (!RPCUR) return;
    const fr = $('#rpt-fr'),
      old = document.title;
    document.title = RPCUR.file;
    try {
      fr.contentWindow.focus();
      fr.contentWindow.print();
    } catch (e) {
      rpToast('چاپ در این مرورگر ممکن نشد. فایل HTML را ذخیره و از مرورگر چاپ کنید.');
    }
    setTimeout(() => {
      document.title = old;
    }, 1500);
  };
  $('#rpt-html').onclick = () => {
    if (!RPCUR) return;
    giveFile(RPCUR.file + '.html', 'text/html;charset=utf-8', RPCUR.html, false);
    rpToast('فایل HTML ذخیره شد. روی هر دستگاهی با مرورگر باز می‌شود.');
  };
  $('#rpt-txt').onclick = async () => {
    if (!RPCUR) return;
    const tx = RPCUR.text;
    if (navigator.share) {
      try {
        await navigator.share({ title: RPCUR.title, text: tx });
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(tx);
      rpToast('خلاصه‌ی گزارش کپی شد. در پیام‌رسان بچسبانید.');
    } catch (e) {
      giveFile(RPCUR.file + '.txt', 'text/plain;charset=utf-8', tx, false);
    }
  };
  $('#rpt-png').onclick = rpPng;
}
export function rpClose() {
  const el = $('#rpt');
  if (!el) return;
  el.hidden = true;
  document.body.classList.remove('rpt-open');
  const fr = $('#rpt-fr');
  if (fr) fr.srcdoc = '';
  RPCUR = null;
}
export function rpOpen(build) {
  let m;
  const make = typeof build === 'function' ? build : REPORTER;
  try {
    m = make && make();
  } catch (e) {
    console.error(e);
    rpUi();
    m = null;
  }
  rpUi();
  if (!m) {
    const el = $('#rpt');
    el.hidden = false;
    document.body.classList.add('rpt-open');
    $('#rpt-t').textContent = 'گزارش';
    $('#rpt-fr').srcdoc = '';
    rpToast('هنوز داده‌ای برای گزارش آماده نیست. بعد از بارگذاری کامل صفحه دوباره بزنید.');
    setTimeout(rpClose, 1800);
    return;
  }
  const when = Date.now(),
    id = rpId(m, when),
    stamp = new Date(when),
    file =
      'AAI-' +
      rpSafe(m.kitName.replace(/^AAI\s*/, '')) +
      '-' +
      rpSafe(m.fileTag || m.title) +
      '-' +
      stamp.getFullYear() +
      p2(stamp.getMonth() + 1) +
      p2(stamp.getDate()) +
      '-' +
      p2(stamp.getHours()) +
      p2(stamp.getMinutes()),
    title = m.kitName + ' — ' + String(m.title).replace(/<[^>]+>/g, '');
  RPCUR = { m, id, when, file, title, text: rpText(m) };
  $('#rpt').hidden = false;
  document.body.classList.add('rpt-open');
  $('#rpt-t').textContent = title;
  rpShow();
}
const FONT_DATA = {};
const asDataUrl = async (u) => {
  const res = await fetch(u);
  if (!res.ok) throw new Error('font');
  const b = await res.blob();
  return new Promise((r) => {
    const f = new FileReader();
    f.onload = () => r(f.result);
    f.readAsDataURL(b);
  });
};
/* در تصویر، قلم باید داخل خود فایل باشد */
async function rpFontCss(font) {
  if (!FONT_DATA[font.id]) {
    try {
      const data = new Map(
        await Promise.all(font.files.map(async (f) => [f, await asDataUrl(fontUrl(f))])),
      );
      FONT_DATA[font.id] = fontFace(font, (f) => data.get(f));
    } catch (e) {
      return '';
    }
  }
  return FONT_DATA[font.id] + `:root,.rp{--rpf:'${font.family}',Tahoma,sans-serif}`;
}
const curFont = () => fontById(store.get('rpfont', 'vazirmatn'));
function rpShow() {
  RPCUR.html = rpDocHtml(RPCUR.m, RPCUR.id, RPCUR.when, RPCUR.file, curFont().id);
  $('#rpt-fr').srcdoc = RPCUR.html;
}
async function rpPng() {
  if (!RPCUR) return;
  const b = $('#rpt-png');
  b.disabled = true;
  const old = b.textContent;
  b.textContent = 'در حال ساخت…';
  try {
    const fr = $('#rpt-fr'),
      doc = fr.contentDocument,
      node = doc.querySelector('.rp');
    const w = 794,
      h = node.scrollHeight;
    const sc = Math.min(2, 15000 / h, Math.sqrt(16e6 / (w * h)));
    if (sc < 0.75) throw new Error('long');
    const fonts = await rpFontCss(curFont());
    const xml = new XMLSerializer().serializeToString(node);
    const css = RP_CSS.replace(/@page\{[\s\S]*?\}\}/, '')
      .replace(/@media print\{[\s\S]*$/, '')
      .replace(/#fit\{[^}]*\}/, '')
      .replace(/body\{[^}]*\}/, 'body{margin:0}');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><foreignObject x="0" y="0" width="${w}" height="${h}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${w}px"><style>${fonts}${css}</style>${xml}</div></foreignObject></svg>`;
    /* data: و نه blob: — در Chrome تصویرِ blob دارای foreignObject بوم را آلوده می‌کند و خروجی PNG شکست می‌خورد */
    const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    const img = new Image();
    await new Promise((res, rej) => {
      img.onload = res;
      img.onerror = () => rej(new Error('img'));
      img.src = url;
    });
    const cv = document.createElement('canvas');
    cv.width = Math.round(w * sc);
    cv.height = Math.round(h * sc);
    const cx = cv.getContext('2d');
    cx.fillStyle = '#fff';
    cx.fillRect(0, 0, cv.width, cv.height);
    cx.drawImage(img, 0, 0, cv.width, cv.height);
    const blob = await new Promise((res, rej) => {
      try {
        cv.toBlob((x) => (x ? res(x) : rej(new Error('blob'))), 'image/png');
      } catch (e) {
        rej(e);
      }
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = RPCUR.file + '.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    rpToast('تصویر گزارش ذخیره شد.');
  } catch (e) {
    rpToast(
      e && e.message === 'long'
        ? 'گزارش برای یک تصویر خیلی بلند است. از PDF استفاده کنید.'
        : 'ساخت تصویر در این مرورگر ممکن نشد. از PDF یا فایل HTML استفاده کنید.',
    );
  } finally {
    b.disabled = false;
    b.textContent = old;
  }
}
