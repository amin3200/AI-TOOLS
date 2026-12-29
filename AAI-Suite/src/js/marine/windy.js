// Windy's official embedded map, for the big picture along the route.
// It is display only: route figures, the Window tool and reports do not read it.
import { $, store } from '../core/dom.js';

const LAYERS = [
  ['wind', 'باد', 'ecmwf'],
  ['gust', 'تندباد', 'ecmwf'],
  ['waves', 'موج', 'ecmwfWaves'],
  ['swell1', 'سوئل', 'ecmwfWaves'],
];

export function windyUrl(points, layer) {
  const [overlay, , product] = LAYERS.find((l) => l[0] === layer) || LAYERS[0];
  const lats = points.map((p) => p.lat), lons = points.map((p) => p.lon);
  const mid = (a) => ((Math.min(...a) + Math.max(...a)) / 2).toFixed(3);
  const span = Math.max(Math.max(...lats) - Math.min(...lats), Math.max(...lons) - Math.min(...lons));
  const zoom = span > 6 ? 5 : span > 3 ? 6 : span > 1.2 ? 7 : 8;
  const dest = points[points.length - 1];
  const q = new URLSearchParams({
    lat: mid(lats), lon: mid(lons), detailLat: dest.lat.toFixed(3), detailLon: dest.lon.toFixed(3),
    zoom, level: 'surface', overlay, product, menu: '', message: '', marker: '', calendar: 'now',
    type: 'map', location: 'coordinates', detail: '', metricWind: 'kt', metricTemp: '°C', radarRange: '-1',
  });
  return `https://embed.windy.com/embed2.html?${q}`;
}

export const windyPanel = () => `<section class="windy">
  <div class="chips" id="wy-c">${LAYERS.map(([k, n]) => `<button type="button" class="chip" data-w="${k}">${n}</button>`).join('')}<button type="button" class="chip" id="wy-t"></button></div>
  <div id="wy-b"></div>
</section>`;

// getPoints returns the current route; call the result again after the route changes.
export function bindWindy(getPoints) {
  const box = $('#wy-b'), bar = $('#wy-c'), toggle = $('#wy-t');
  let layer = store.get('windyLayer', 'wind'), open = store.get('windyOpen', true);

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
    if (!open) { box.innerHTML = ''; return; }
    if (!navigator.onLine) { box.innerHTML = '<div class="msg">نقشه‌ی Windy به اینترنت نیاز دارد.</div>'; return; }
    let frame = box.querySelector('iframe');
    if (!frame) {
      box.innerHTML = '<iframe title="نقشه‌ی Windy"></iframe><p class="muted">فقط برای دیدن الگوی باد و موج (مدل ECMWF). اعداد مسیر از مدل‌های انتخابی پایین صفحه محاسبه می‌شود.</p>';
      frame = box.querySelector('iframe');
    }
    const url = windyUrl(getPoints(), layer);
    if (frame.getAttribute('src') !== url) frame.setAttribute('src', url);
  };

  bar.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b === toggle) { open = !open; store.set('windyOpen', open); }
    else { layer = b.dataset.w; store.set('windyLayer', layer); }
    paint();
  };
  window.addEventListener('online', paint);
  window.addEventListener('offline', paint);
  paint();
  return paint;
}
