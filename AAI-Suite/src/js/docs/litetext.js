import { ASSETS } from '../core/assets.js';
import { $, esc, fa, loadScript } from '../core/dom.js';
import { splitParts, stripRepeats, tidy, tokens } from './litetext-core.js';

/* ---------- متن‌سبک ---------- */
export function litetext() {
  let file = null,
    limit = 50000,
    clean = true,
    busy = false;
  $('#view').innerHTML = `
    <h1>متن‌سبک</h1>
    <p class="lead">کتاب و فایل حجیم را به متن کم‌حجم و بخش‌بندی‌شده برای هوش مصنوعی تبدیل کنید</p>
    <label class="drop" for="lf"><strong id="ln">انتخاب فایل (PDF، TXT یا MD)</strong><small>فایل روی دستگاه شما می‌ماند</small>
      <input id="lf" type="file" accept=".pdf,.txt,.md,application/pdf,text/plain"></label>
    <div class="label">اندازه‌ی هر بخش (توکن تقریبی)</div>
    <div class="chips" id="lsize"></div>
    <p><label><input type="checkbox" id="lclean" checked> حذف سربرگ و پابرگ تکراری</label></p>
    <p><button class="btn primary" id="lgo" disabled>ساخت متن</button></p>
    <div class="label" id="ls" aria-live="polite"></div>
    <div id="lout"></div>`;
  const chips = () => {
    $('#lsize').innerHTML = [20000, 50000, 100000, Infinity]
      .map(
        (n) =>
          `<button class="chip" aria-pressed="${n === limit}" data-n="${n}">${n === Infinity ? 'کل کتاب' : `${fa(n / 1000)} هزار`}</button>`,
      )
      .join('');
  };
  chips();
  $('#lsize').onclick = (e) => {
    const b = e.target.closest('[data-n]');
    if (!b || busy) return;
    limit = +b.dataset.n;
    chips();
  };
  $('#lclean').onchange = (e) => {
    clean = e.target.checked;
  };
  $('#lf').onchange = (e) => {
    file = e.target.files[0] || null;
    $('#ln').textContent = file ? file.name : 'انتخاب فایل (PDF، TXT یا MD)';
    $('#lgo').disabled = !file || busy;
  };
  // اگر کاربر صفحه را عوض کند، کار متوقف می‌شود
  const status = $('#ls'),
    out = $('#lout');
  $('#lgo').onclick = async () => {
    if (busy || !file) return;
    const f = file,
      max = limit,
      strip = clean;
    busy = true;
    $('#lgo').disabled = true;
    out.innerHTML = '';
    status.textContent = 'در حال آماده‌سازی...';
    try {
      let pages = [];
      if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') {
        await loadScript(ASSETS.pdfJs);
        pdfjsLib.GlobalWorkerOptions.workerSrc = ASSETS.pdfWorker;
        const doc = await pdfjsLib.getDocument({
          isEvalSupported: false,
          data: new Uint8Array(await f.arrayBuffer()),
        }).promise;
        try {
          for (let p = 1; p <= doc.numPages; p++) {
            if (!status.isConnected) return;
            const page = await doc.getPage(p),
              { items } = await page.getTextContent();
            pages.push(tidy(items.map((i) => i.str + (i.hasEOL ? '\n' : '')).join('')));
            page.cleanup();
            status.textContent = `صفحه‌ی ${fa(p)} از ${fa(doc.numPages)}`;
          }
        } finally {
          await doc.destroy();
        }
      } else pages = [tidy(await f.text())];
      const empty = pages.flatMap((t, i) => (t.length < 20 ? [i + 1] : []));
      if (pages.every((t) => !t)) {
        status.textContent = 'متنی پیدا نشد. اگر فایل اسکن است، از ابزار OCR استفاده کنید.';
        return;
      }
      if (strip) pages = stripRepeats(pages);
      const parts = splitParts(pages, max),
        base = f.name.replace(/\.[^.]+$/, '');
      const kb = (n) => fa(Math.max(1, Math.round(n / 1024)));
      const whole = max === Infinity;
      const docs = parts.map((p, i) =>
        whole
          ? `# ${base}\n\n${p.text}`
          : `# ${base}\nبخش ${i + 1} از ${parts.length} | صفحه‌های ${p.from} تا ${p.to}\n\n${p.text}`,
      );
      status.textContent = `${whole ? 'کل کتاب' : `${fa(parts.length)} بخش`}، حدود ${fa(tokens(docs.join('')))} توکن. حجم از ${kb(f.size)} به ${kb(new Blob(docs).size)} کیلوبایت رسید.`;
      if (empty.length)
        out.innerHTML = `<div class="msg err">${fa(empty.length)} صفحه تقریباً بدون متن است (احتمالاً عکس یا اسکن): ${esc(fa(empty.slice(0, 30).join('، ')))}${empty.length > 30 ? ' و ...' : ''}</div>`;
      const files = parts.map((p, i) => ({
        text: docs[i],
        name: whole ? `${base}.md` : `${base}_${i + 1}.md`,
        title: whole
          ? `کل کتاب در یک فایل (حدود ${fa(p.tokens)} توکن)`
          : `بخش ${fa(i + 1)}: صفحه‌های ${fa(p.from)} تا ${fa(p.to)} (حدود ${fa(p.tokens)} توکن)`,
      }));
      if (parts.length > 1) {
        const all = `# ${base}\n\n${parts.map((p) => p.text).join('')}`;
        files.unshift({
          text: all,
          name: `${base}.md`,
          title: `کل کتاب در یک فایل (حدود ${fa(tokens(all))} توکن)`,
        });
      }
      files.forEach((d) => {
        const box = document.createElement('div');
        box.className = 'res';
        box.innerHTML = `<h3>${esc(d.title)}</h3><div class="acts"><button class="btn" data-a="c">کپی</button><button class="btn" data-a="d">دانلود md</button></div>`;
        box.onclick = async (e) => {
          const a = e.target.dataset.a;
          if (!a) return;
          if (a === 'c') {
            try {
              await navigator.clipboard.writeText(d.text);
              e.target.textContent = 'کپی شد';
            } catch (_) {
              e.target.textContent = 'کپی نشد؛ دانلود کنید';
            }
          } else {
            const u = URL.createObjectURL(
              new Blob([d.text], { type: 'text/markdown;charset=utf-8' }),
            );
            const l = document.createElement('a');
            l.href = u;
            l.download = d.name;
            l.click();
            setTimeout(() => URL.revokeObjectURL(u), 2000);
          }
        };
        out.appendChild(box);
      });
    } catch (err) {
      status.textContent = 'خطا: ' + (err.message || err);
    } finally {
      busy = false;
      if (status.isConnected) $('#lgo').disabled = !file;
    }
  };
}
