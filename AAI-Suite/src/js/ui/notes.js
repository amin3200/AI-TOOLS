import { $, esc, fa, store } from '../core/dom.js';
import { whenTxt } from '../report/format.js';
import { ckey } from '../weather/common.js';

/* ---------- یادداشت‌های شهر و انتخاب شهر (مشترک بین مقایسه و ارزیابی) ---------- */
const NOTES_KEY = 'cnotes';
const notesGet = (city) => store.get(NOTES_KEY, {})[ckey(city)] || [];
function notesSet(city, list) {
  const a = store.get(NOTES_KEY, {});
  if (list.length) a[ckey(city)] = list;
  else delete a[ckey(city)];
  store.set(NOTES_KEY, a);
}
export const notesForReport = (city) =>
  notesGet(city).map((n) => ({ when: whenTxt(n.t) + (n.e ? ' (ویرایش‌شده)' : ''), text: n.text }));
export function mountNotes(el, city) {
  el.innerHTML = `<h2 class="sec">یادداشت‌ها <small class="fa-sub">${esc(city.name)}</small></h2>
    <p class="muted" style="margin:0 0 8px">مشاهده‌ها و نکته‌های خودتان درباره‌ی هوای این شهر؛ مثلاً «بارش ساعت ۱۶ دیروز را ECMWF درست گفته بود». یادداشت‌ها روی همین دستگاه می‌مانند و در گزارش هم می‌آیند.</p>
    <textarea id="ntx" rows="3" class="ntx" placeholder="یادداشت تازه..." aria-label="یادداشت تازه"></textarea>
    <div class="mtools"><button class="btn primary" id="nadd">افزودن یادداشت</button><span class="muted" id="ncnt"></span></div><div id="nlist"></div>`;
  const list = $('#nlist', el);
  const draw = () => {
    const a = notesGet(city);
    $('#ncnt', el).textContent = a.length ? fa(a.length) + ' یادداشت ثبت شده' : '';
    list.innerHTML = a.length
      ? a
          .slice()
          .sort((x, y) => y.t - x.t)
          .map(
            (n) =>
              `<div class="nt-card" data-id="${n.id}"><small>${whenTxt(n.t)}${n.e ? ' • ویرایش‌شده' : ''}</small><p>${esc(n.text)}</p><div class="mtools"><button class="btn" data-a="e">ویرایش</button><button class="btn stop" data-a="d">حذف</button></div></div>`,
          )
          .join('')
      : '<div class="msg">هنوز یادداشتی برای این شهر ننوشته‌اید.</div>';
  };
  draw();
  $('#nadd', el).onclick = () => {
    const ta = $('#ntx', el),
      v = ta.value.trim();
    if (!v) {
      ta.focus();
      return;
    }
    const a = notesGet(city);
    a.push({
      id: 'n' + Date.now() + Math.floor(Math.random() * 999),
      t: Date.now(),
      text: v.slice(0, 4000),
    });
    notesSet(city, a);
    ta.value = '';
    draw();
  };
  list.onclick = (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const card = b.closest('.nt-card'),
      id = card.dataset.id,
      a = notesGet(city),
      n = a.find((x) => x.id === id);
    if (!n) return;
    if (b.dataset.a === 'd') {
      if (!confirm('این یادداشت حذف شود؟')) return;
      notesSet(
        city,
        a.filter((x) => x.id !== id),
      );
      draw();
      return;
    }
    if (b.dataset.a === 'e') {
      card.innerHTML = `<textarea class="ntx" rows="3" aria-label="ویرایش یادداشت">${esc(n.text)}</textarea><div class="mtools"><button class="btn primary" data-a="s">ذخیره</button><button class="btn" data-a="c">انصراف</button></div>`;
      card.querySelector('textarea').focus();
      return;
    }
    if (b.dataset.a === 'c') {
      draw();
      return;
    }
    if (b.dataset.a === 's') {
      const v = card.querySelector('textarea').value.trim();
      if (!v) return;
      n.text = v.slice(0, 4000);
      n.e = Date.now();
      notesSet(city, a);
      draw();
    }
  };
}
