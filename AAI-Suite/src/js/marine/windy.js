// Windy's official embedded map, for the big picture along the route.
// It is display only: route figures, the Window tool and reports do not read it.
import { $, store } from '../core/dom.js';
import { FPSO } from '../core/places.js';

const LAYERS = [
  ['wind', 'باد', 'ecmwf'],
  ['gust', 'تندباد', 'ecmwf'],
  ['waves', 'موج', 'ecmwfWaves'],
  ['swell1', 'سوئل', 'ecmwfWaves'],
];

// focus 'fpso' centres on the FPSO; 'route' fits the whole route.
export function windyUrl(points, layer, focus = 'fpso', zoom = 8) {
  const [overlay, , product] = LAYERS.find((l) => l[0] === layer) || LAYERS[0];
  const lats = points.map((p) => p.lat),
    lons = points.map((p) => p.lon);
  const mid = (a) => (Math.min(...a) + Math.max(...a)) / 2;
  const span = Math.max(
    Math.max(...lats) - Math.min(...lats),
    Math.max(...lons) - Math.min(...lons),
  );
  const fit = span > 6 ? 5 : span > 3 ? 6 : span > 1.2 ? 7 : 8;
  const centre =
    focus === 'route' ? { lat: mid(lats), lon: mid(lons), zoom: fit } : { ...FPSO, zoom };
  const q = new URLSearchParams({
    lat: centre.lat.toFixed(4),
    lon: centre.lon.toFixed(4),
    detailLat: FPSO.lat.toFixed(4),
    detailLon: FPSO.lon.toFixed(4),
    zoom: centre.zoom,
    level: 'surface',
    overlay,
    product,
    menu: '',
    message: '',
    marker: 'true',
    calendar: 'now',
    type: 'map',
    location: 'coordinates',
    detail: '',
    metricWind: 'kt',
    metricTemp: '°C',
    radarRange: '-1',
  });
  return `https://embed.windy.com/embed2.html?${q}`;
}

export const windyPanel = () => `<section class="windy">
  <div class="chips" id="wy-c">${LAYERS.map(([k, n]) => `<button type="button" class="chip" data-w="${k}">${n}</button>`).join('')}<button type="button" class="chip" id="wy-t"></button></div>
  <div class="chips" id="wy-f"><button type="button" class="chip" data-f="fpso">★ ${FPSO.n}</button><button type="button" class="chip" data-f="route">کل مسیر</button><button type="button" class="chip" id="wy-m"></button></div>
  <div id="wy-b"></div>
</section>`;

// getPoints returns the current route; call the result again after the route changes.
export function bindWindy(getPoints) {
  const box = $('#wy-b'),
    bar = $('#wy-c'),
    toggle = $('#wy-t'),
    views = $('#wy-f'),
    move = $('#wy-m');
  let layer = store.get('windyLayer', 'wind'),
    open = store.get('windyOpen', true);
  // The star is drawn over the middle of the frame, so the map is held still while it shows.
  let focus = 'fpso',
    free = false,
    zoom = 8;

  const paint = () => {
    if (!box.isConnected) {
      window.removeEventListener('online', paint);
      window.removeEventListener('offline', paint);
      return;
    }
    toggle.textContent = open ? 'بستن نقشه' : 'نمایش نقشه‌ی Windy';
    bar.querySelectorAll('[data-w]').forEach((b) => {
      b.hidden = !open;
      b.setAttribute('aria-pressed', b.dataset.w === layer);
    });
    views.hidden = !open;
    views
      .querySelectorAll('[data-f]')
      .forEach((b) => b.setAttribute('aria-pressed', b.dataset.f === focus));
    move.hidden = focus !== 'fpso';
    move.textContent = free ? 'قفل روی FPSO' : 'جابه‌جایی و زمان‌بندی نقشه';
    if (!open) {
      box.innerHTML = '';
      return;
    }
    if (!navigator.onLine) {
      box.innerHTML = '<div class="msg">نقشه‌ی Windy به اینترنت نیاز دارد.</div>';
      return;
    }
    let frame = box.querySelector('iframe');
    if (!frame) {
      box.innerHTML = `<div class="wy-map"><iframe title="نقشه‌ی Windy"></iframe><div class="wy-star" aria-hidden="true"><i>★</i><b>${FPSO.n}</b></div><div class="wy-zoom"><button type="button" data-z="1" aria-label="بزرگ‌نمایی">+</button><button type="button" data-z="-1" aria-label="کوچک‌نمایی">−</button></div></div><p class="muted">فقط برای دیدن الگوی باد و موج (مدل ECMWF). اعداد مسیر از مدل‌های انتخابی پایین صفحه محاسبه می‌شود.</p>`;
      frame = box.querySelector('iframe');
    }
    const url = windyUrl(getPoints(), layer, focus, zoom);
    if (frame.getAttribute('src') !== url) frame.setAttribute('src', url);
    const locked = focus === 'fpso' && !free;
    frame.classList.toggle('locked', locked);
    box.querySelector('.wy-star').hidden = !locked;
    box.querySelector('.wy-zoom').hidden = !locked;
  };

  bar.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b === toggle) {
      open = !open;
      store.set('windyOpen', open);
    } else {
      layer = b.dataset.w;
      store.set('windyLayer', layer);
    }
    paint();
  };
  views.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b === move) free = !free;
    else {
      focus = b.dataset.f;
      free = false;
    }
    // Locking again reloads the frame, which puts the FPSO back under the star.
    if (focus === 'fpso' && !free) box.querySelector('iframe')?.removeAttribute('src');
    paint();
  };
  // The locked frame takes no clicks, so these cover Windy's own zoom buttons.
  box.onclick = (e) => {
    const step = Number(e.target.closest('[data-z]')?.dataset.z);
    if (!step) return;
    zoom = Math.min(11, Math.max(4, zoom + step));
    paint();
  };
  window.addEventListener('online', paint);
  window.addEventListener('offline', paint);
  paint();
  return paint;
}
