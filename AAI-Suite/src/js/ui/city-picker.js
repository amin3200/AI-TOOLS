import { $, esc, store } from '../core/dom.js';
import { PRESETS } from '../weather/common.js';

/* شهرهای من: تا وقتی کاربر تغییرشان ندهد همان فهرست پیش‌فرض است */
const defaults = () => PRESETS.map((p) => ({ name: p[0], lat: p[1], lon: p[2] }));
const same = (a, b) =>
  a.name === b.name && Math.abs(a.lat - b.lat) < 0.01 && Math.abs(a.lon - b.lon) < 0.01;

export function mountCityPicker(el, city, onPick) {
  el.innerHTML = `<div class="label">شهر</div><div class="chips" data-r="c"></div><div class="chips" data-r="a"></div><form class="row" data-r="f"><input type="search" placeholder="جستجوی شهر دیگر..." aria-label="جستجوی شهر"><button class="btn" type="submit">جستجو</button></form><ul class="results" data-r="u" hidden></ul>`;
  const chips = $('[data-r=c]', el),
    actions = $('[data-r=a]', el),
    form = $('[data-r=f]', el),
    ul = $('[data-r=u]', el),
    inp = $('input', el);
  let list = store.get('cities', null) || defaults(),
    editing = false;
  const save = (next) => {
    list = next;
    store.set('cities', list);
    draw();
  };
  const draw = () => {
    const saved = list.some((c) => same(c, city));
    chips.innerHTML =
      list
        .map((c, i) =>
          editing
            ? `<button class="chip" data-del="${i}" aria-label="حذف ${esc(c.name)}">${esc(c.name)} ✕</button>`
            : `<button class="chip" aria-pressed="${same(c, city)}" data-i="${i}">${esc(c.name)}</button>`,
        )
        .join('') +
      (saved || editing
        ? ''
        : `<button class="chip" aria-pressed="true">${esc(city.name)}</button>`);
    actions.innerHTML =
      (saved || editing
        ? ''
        : `<button class="chip" data-a="add">☆ افزودن ${esc(city.name)} به شهرهای من</button>`) +
      (editing ? '<button class="chip" data-a="reset">بازگرداندن پیش‌فرض‌ها</button>' : '') +
      `<button class="chip" data-a="edit" aria-pressed="${editing}">${editing ? 'تمام شد' : '✎ ویرایش فهرست'}</button>`;
  };
  draw();
  const pick = (c) => {
    store.set('city', c);
    onPick(c);
  };
  chips.onclick = (e) => {
    const del = e.target.closest('[data-del]');
    if (del) return save(list.filter((c, i) => i !== +del.dataset.del));
    const b = e.target.closest('[data-i]');
    if (b && !same(list[+b.dataset.i], city)) pick(list[+b.dataset.i]);
  };
  actions.onclick = (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'add') save([...list, { name: city.name, lat: city.lat, lon: city.lon }]);
    if (a === 'reset') save(defaults());
    if (a === 'edit') {
      editing = !editing;
      draw();
    }
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const q = inp.value.trim();
    if (!q) return;
    ul.hidden = false;
    ul.innerHTML = '<li><button disabled>در حال جستجو...</button></li>';
    try {
      const r = await fetch(
        'https://geocoding-api.open-meteo.com/v1/search?count=6&language=fa&format=json&name=' +
          encodeURIComponent(q),
      );
      const list = (await r.json()).results || [];
      ul.innerHTML = list.length
        ? list
            .map(
              (c, i) =>
                `<li><button data-i="${i}">${esc(c.name)}${c.admin1 ? '، ' + esc(c.admin1) : ''}${c.country ? ' — ' + esc(c.country) : ''}</button></li>`,
            )
            .join('')
        : '<li><button disabled>شهری پیدا نشد</button></li>';
      ul.onclick = (ev) => {
        const b = ev.target.closest('[data-i]');
        if (!b) return;
        const c = list[+b.dataset.i];
        pick({ name: c.name, lat: c.latitude, lon: c.longitude });
      };
    } catch (err) {
      ul.innerHTML = '<li><button disabled>جستجو ناموفق بود. اینترنت را بررسی کنید.</button></li>';
    }
  };
}
