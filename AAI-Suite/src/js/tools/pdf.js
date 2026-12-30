/* عکس به PDF، ادغام و جداسازی PDF */
import { ASSETS } from '../core/assets.js';
import { $, esc, fa, loadScript } from '../core/dom.js';
import { baseName, download, size } from './common.js';
import { parseRanges } from './pages.js';
import { render } from './photo.js';

const MODES = {
  images: { label: 'عکس به PDF', accept: 'image/*', multiple: true, go: 'ساخت PDF' },
  merge: { label: 'ادغام PDF', accept: 'application/pdf,.pdf', multiple: true, go: 'ادغام' },
  split: { label: 'جداسازی PDF', accept: 'application/pdf,.pdf', multiple: false, go: 'جداسازی' },
};
const save = async (doc, name) =>
  download(new Blob([await doc.save()], { type: 'application/pdf' }), name);

export function pdfTool() {
  $('#view').innerHTML = `<h1>ابزار PDF</h1>
    <p class="lead">همه‌ی پردازش‌ها روی همین دستگاه انجام می‌شود.</p>
    <div class="tl-chips" id="dmodes">${Object.entries(MODES)
      .map(([k, m]) => `<button type="button" data-m="${k}">${m.label}</button>`)
      .join('')}</div>
    <div class="tl-form" id="dform"></div>
    <div id="dlist" class="tl-list"></div>
    <p id="dmsg" class="tl-msg" role="status"></p>`;
  let mode = 'images',
    files = [],
    pages = 0;
  const msg = (t) => $('#dmsg') && ($('#dmsg').textContent = t);
  const paintList = () => {
    $('#dlist').innerHTML = files
      .map(
        (f, i) =>
          `<div><span dir="auto">${esc(f.name)}<small dir="ltr">${size(f.size)}</small></span><span class="tl-row"><button type="button" class="btn" data-up="${i}" aria-label="بالاتر"${i ? '' : ' disabled'}>↑</button><button type="button" class="btn" data-rm="${i}" aria-label="حذف">×</button></span></div>`,
      )
      .join('');
  };
  const setMode = (m) => {
    mode = m;
    files = [];
    pages = 0;
    const cfg = MODES[m];
    $('#dmodes')
      .querySelectorAll('button')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === m)));
    $('#dform').innerHTML =
      `<label class="btn">انتخاب فایل<input type="file" id="dfile" accept="${cfg.accept}"${cfg.multiple ? ' multiple' : ''} hidden></label>
      ${m === 'images' ? '<label>اندازه‌ی صفحه<select class="tl-in" id="dpage"><option value="a4">A4</option><option value="fit">هم‌اندازه‌ی عکس</option></select></label>' : ''}
      ${m === 'split' ? '<label>صفحه‌ها (هر بخش یک فایل)<input class="tl-in" id="dranges" dir="ltr" placeholder="1-3, 4, 7-9"></label><label class="tl-check"><input type="checkbox" id="deach"> هر صفحه یک فایل</label>' : ''}
      <button type="button" class="btn primary" id="dgo">${cfg.go}</button>`;
    paintList();
    msg('');
    $('#dfile').onchange = async (e) => {
      const chosen = [...e.target.files];
      e.target.value = '';
      files = cfg.multiple ? [...files, ...chosen] : chosen;
      paintList();
      msg('');
      if (mode !== 'split' || !files[0]) return;
      try {
        const doc = await open(files[0]);
        pages = doc.getPageCount();
        msg(`${fa(pages)} صفحه`);
      } catch (err) {
        pages = 0;
        msg(reason(err));
      }
    };
    $('#dgo').onclick = run;
  };
  const open = async (file) => {
    await loadScript(ASSETS.pdfLibJs);
    return globalThis.PDFLib.PDFDocument.load(await file.arrayBuffer());
  };
  const reason = (err) =>
    /encrypt/i.test(String(err?.message))
      ? 'فایل رمزدار است؛ اول رمز آن را بردارید.'
      : 'فایل خوانده نشد یا ابزار PDF بارگذاری نشد.';
  const run = async () => {
    if (!files.length) return msg('اول فایل انتخاب کنید.');
    if (mode === 'merge' && files.length < 2) return msg('برای ادغام دست‌کم دو فایل لازم است.');
    const button = $('#dgo');
    button.disabled = true;
    msg('در حال پردازش…');
    try {
      await loadScript(ASSETS.pdfLibJs);
      const { PDFDocument } = globalThis.PDFLib;
      if (mode === 'images') {
        const out = await PDFDocument.create();
        const a4 = $('#dpage').value === 'a4';
        for (const file of files) {
          const r = await render(file, { max: 2480, quality: 0.85, type: 'image/jpeg' });
          const img = await out.embedJpg(await r.blob.arrayBuffer());
          const wide = a4 && img.width > img.height;
          const [pw, ph] = !a4
            ? [img.width * 0.75, img.height * 0.75]
            : wide
              ? [841.89, 595.28]
              : [595.28, 841.89];
          const margin = a4 ? 24 : 0;
          const k = Math.min((pw - 2 * margin) / img.width, (ph - 2 * margin) / img.height);
          out.addPage([pw, ph]).drawImage(img, {
            x: (pw - img.width * k) / 2,
            y: (ph - img.height * k) / 2,
            width: img.width * k,
            height: img.height * k,
          });
        }
        await save(out, 'images.pdf');
      } else if (mode === 'merge') {
        const out = await PDFDocument.create();
        for (const file of files) {
          const doc = await open(file);
          (await out.copyPages(doc, doc.getPageIndices())).forEach((p) => out.addPage(p));
        }
        await save(out, 'merged.pdf');
      } else {
        const doc = await open(files[0]);
        const count = doc.getPageCount();
        const groups = $('#deach').checked
          ? Array.from({ length: count }, (_, i) => [i + 1])
          : parseRanges($('#dranges').value, count);
        if (!groups) return msg(`بازه‌ی صفحه نادرست است (۱ تا ${fa(count)}).`);
        if (groups.length > 100) return msg('بیش از ۱۰۰ فایل خروجی می‌شود؛ بازه‌ها را محدود کنید.');
        for (const g of groups) {
          const out = await PDFDocument.create();
          (
            await out.copyPages(
              doc,
              g.map((p) => p - 1),
            )
          ).forEach((p) => out.addPage(p));
          await save(
            out,
            `${baseName(files[0].name)}-${g.length > 1 ? `${g[0]}-${g.at(-1)}` : g[0]}.pdf`,
          );
        }
      }
      msg('آماده شد ✓');
    } catch (err) {
      msg(reason(err));
    } finally {
      button.disabled = false;
    }
  };
  $('#dmodes').onclick = (e) => e.target.dataset.m && setMode(e.target.dataset.m);
  $('#dlist').onclick = (e) => {
    const { up, rm } = e.target.dataset;
    if (up) [files[up - 1], files[up]] = [files[up], files[up - 1]];
    else if (rm) files.splice(Number(rm), 1);
    else return;
    paintList();
  };
  setMode('images');
}
