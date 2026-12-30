import { ASSETS } from '../core/assets.js';
import { $, esc, fa, loadScript, store } from '../core/dom.js';
import { setReporter } from '../report/format.js';
import { rpOcr } from '../report/ocr.js';

/* ---------- OCR ---------- */
const ST_FA = {
  'loading tesseract core': 'بارگذاری موتور OCR',
  'initializing tesseract': 'آماده‌سازی',
  'loading language traineddata': 'دریافت داده‌ی زبان (بار اول طول می‌کشد)',
  'initializing api': 'آماده‌سازی',
  'loaded language traineddata': 'آماده',
};
export function ocr() {
  let files = [],
    busy = false;
  $('#view').innerHTML = `
    <h1>AAI OCR</h1>
    <p class="lead">متن را از عکس یا PDF اسکن‌شده بخوانید</p>
    <label class="drop" for="f"><strong id="fname">انتخاب فایل (عکس یا PDF)</strong><small>می‌توانید چند فایل را با هم انتخاب کنید</small>
      <input id="f" type="file" accept="image/*,application/pdf" multiple></label>
    <div class="label">زبان متن</div>
    <div class="chips" id="lang"></div>
    <div class="label">کیفیت</div>
    <div class="chips" id="qual"></div>
    <p><button class="btn primary" id="go" disabled>شروع خواندن</button></p>
    <div id="pg" hidden><div class="prog"><i id="pb"></i></div><div class="label" id="ps"></div></div>
    <div id="out"></div>`;
  let lang = store.get('olang', 'eng'),
    scale = store.get('oscale', 2);
  const LANGS = [
      ['eng', 'انگلیسی'],
      ['fas', 'فارسی'],
      ['eng+fas', 'هر دو'],
    ],
    QUAL = [
      [1.5, 'سریع'],
      [2, 'متوسط'],
      [3, 'دقیق'],
    ];
  const chips = () => {
    $('#lang').innerHTML = LANGS.map(
      (l) =>
        `<button class="chip" aria-pressed="${l[0] === lang}" data-l="${l[0]}">${l[1]}</button>`,
    ).join('');
    $('#qual').innerHTML = QUAL.map(
      (q) =>
        `<button class="chip" aria-pressed="${q[0] === scale}" data-q="${q[0]}">${q[1]}</button>`,
    ).join('');
  };
  chips();
  $('#lang').onclick = (e) => {
    const b = e.target.closest('[data-l]');
    if (!b || busy) return;
    lang = b.dataset.l;
    store.set('olang', lang);
    chips();
  };
  $('#qual').onclick = (e) => {
    const b = e.target.closest('[data-q]');
    if (!b || busy) return;
    scale = +b.dataset.q;
    store.set('oscale', scale);
    chips();
  };
  $('#f').onchange = (e) => {
    files = [...e.target.files];
    $('#fname').textContent = files.length
      ? files.map((x) => x.name).join('، ')
      : 'انتخاب فایل (عکس یا PDF)';
    $('#go').disabled = !files.length;
  };
  const setP = (frac, txt) => {
    $('#pb').style.width = Math.round(frac * 100) + '%';
    if (txt != null) $('#ps').textContent = txt;
  };
  const items = [];
  setReporter(() =>
    items.length ? rpOcr({ items, lang, scale, fileNames: files.map((f) => f.name) }) : null,
  );
  $('#go').onclick = async () => {
    if (busy || !files.length) return;
    items.length = 0;
    busy = true;
    $('#go').disabled = true;
    $('#out').innerHTML = '';
    $('#pg').hidden = false;
    setP(0, 'در حال آماده‌سازی...');
    let worker = null;
    try {
      await loadScript(ASSETS.tesseractJs);
      const isPdf = (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
      let pdfs = new Map(),
        total = 0;
      if (files.some(isPdf)) {
        await loadScript(ASSETS.pdfJs);
        pdfjsLib.GlobalWorkerOptions.workerSrc = ASSETS.pdfWorker;
      }
      for (const f of files) {
        if (isPdf(f)) {
          const doc = await pdfjsLib.getDocument({
            isEvalSupported: false,
            data: new Uint8Array(await f.arrayBuffer()),
          }).promise;
          pdfs.set(f, doc);
          total += doc.numPages;
        } else total += 1;
      }
      let done = 0;
      worker = await Tesseract.createWorker(lang, 1, {
        ...ASSETS.tesseractOptions,
        logger: (m) => {
          if (m.status === 'recognizing text')
            setP((done + m.progress) / total, `در حال خواندن (${fa(done + 1)} از ${fa(total)})`);
          else if (ST_FA[m.status]) $('#ps').textContent = ST_FA[m.status];
        },
      });
      const add = (title, text, conf) => {
        const box = document.createElement('div');
        box.className = 'res';
        box.innerHTML = `<h3>${esc(title)}</h3><textarea dir="auto"></textarea><div class="acts"><button class="btn" data-a="c">کپی</button><button class="btn" data-a="d">دانلود txt</button></div>`;
        const ta = $('textarea', box);
        ta.value = text.trim();
        items.push({
          title,
          get text() {
            return ta.value;
          },
          conf,
        });
        box.onclick = async (e) => {
          const a = e.target.dataset.a;
          if (!a) return;
          if (a === 'c') {
            try {
              await navigator.clipboard.writeText(ta.value);
              e.target.textContent = 'کپی شد';
            } catch (_) {
              ta.select();
            }
          } else {
            const u = URL.createObjectURL(
              new Blob([ta.value], { type: 'text/plain;charset=utf-8' }),
            );
            const l = document.createElement('a');
            l.href = u;
            l.download = title.replace(/[^\w؀-ۿ.-]+/g, '_') + '.txt';
            l.click();
            setTimeout(() => URL.revokeObjectURL(u), 2000);
          }
        };
        $('#out').appendChild(box);
      };
      for (const f of files) {
        if (isPdf(f)) {
          const doc = pdfs.get(f);
          for (let p = 1; p <= doc.numPages; p++) {
            const page = await doc.getPage(p),
              vp = page.getViewport({ scale });
            const cv = document.createElement('canvas');
            cv.width = vp.width;
            cv.height = vp.height;
            await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
            const { data } = await worker.recognize(cv);
            cv.width = cv.height = 0;
            add(`${f.name} — صفحه ${fa(p)}`, data.text, data.confidence);
            done++;
          }
        } else {
          const { data } = await worker.recognize(f);
          add(f.name, data.text, data.confidence);
          done++;
        }
      }
      setP(1, 'تمام شد');
    } catch (err) {
      $('#out').innerHTML = `<div class="msg err">خطا: ${esc(err.message || err)}</div>`;
      $('#pg').hidden = true;
    } finally {
      if (worker)
        try {
          await worker.terminate();
        } catch (_) {}
      busy = false;
      $('#go').disabled = !files.length;
    }
  };
}
