import { $, esc, store } from '../core/dom.js';
import { PRESETS } from '../weather/common.js';

export function mountCityPicker(el, city, onPick) {
  el.innerHTML = `<div class="label">شهر</div><div class="chips" data-r="c"></div><form class="row" data-r="f"><input type="search" placeholder="جستجوی شهر دیگر..." aria-label="جستجوی شهر"><button class="btn" type="submit">جستجو</button></form><ul class="results" data-r="u" hidden></ul>`;
  const chips = $('[data-r=c]', el),
    form = $('[data-r=f]', el),
    ul = $('[data-r=u]', el),
    inp = $('input', el);
  chips.innerHTML =
    PRESETS.map(
      (p) =>
        `<button class="chip" aria-pressed="${p[0] === city.name}" data-n="${esc(p[0])}">${esc(p[0])}</button>`,
    ).join('') +
    (PRESETS.some((p) => p[0] === city.name)
      ? ''
      : `<button class="chip" aria-pressed="true">${esc(city.name)}</button>`);
  const pick = (c) => {
    store.set('city', c);
    onPick(c);
  };
  chips.onclick = (e) => {
    const b = e.target.closest('[data-n]');
    if (!b) return;
    const p = PRESETS.find((x) => x[0] === b.dataset.n);
    if (p && p[0] !== city.name) pick({ name: p[0], lat: p[1], lon: p[2] });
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
