/* مقایسه‌ی مسیر ضبط‌شده (GPX) با مسیر برنامه‌ریزی‌شده. همه‌چیز روی خود گوشی محاسبه می‌شود. */
import { fa } from '../core/dom.js';
import { baseTiles } from '../ui/basemap.js';
import { ensureLeaflet } from '../ui/leaflet.js';
import { clean, compare } from './track-math.js';

export function actualPanel() {
  return `<details class="mlim" id="ac-box"><summary>مقایسه با مسیر واقعی (GPX)</summary>
    <p class="muted">فایل ضبط‌شده را انتخاب کنید. مسیر بالای صفحه (برنامه) تغییر نمی‌کند. بدون اینترنت هم کار می‌کند، فقط نقشه‌ی زمینه دیده نمی‌شود.</p>
    <label class="btn" for="ac-file">انتخاب فایل GPX</label><input type="file" id="ac-file" accept=".gpx,application/gpx+xml,text/xml,application/xml" hidden>
    <div id="ac-out" aria-live="polite"></div>
    <div id="ac-map" dir="ltr" hidden></div>
  </details>`;
}

function readTrack(text) {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  return [...doc.getElementsByTagName('trkpt')]
    .map((e) => ({
      lat: parseFloat(e.getAttribute('lat')),
      lon: parseFloat(e.getAttribute('lon')),
      t: Date.parse(e.getElementsByTagName('time')[0]?.textContent) || null,
    }))
    .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon));
}

const num = (v) => fa(v.toFixed(1));
const duration = (h) => {
  const m = Math.round(h * 60);
  return `${fa(Math.floor(m / 60))} ساعت و ${fa(m % 60)} دقیقه`;
};

export function bindActual(getRoute) {
  const box = document.querySelector('#ac-box'),
    out = box.querySelector('#ac-out'),
    el = box.querySelector('#ac-map');
  let map, layer;

  box.querySelector('#ac-file').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const track = clean(readTrack(await file.text()));
    e.target.value = '';
    if (track.length < 2) {
      out.innerHTML = '<p class="msg">در این فایل مسیر ضبط‌شده (track) پیدا نشد.</p>';
      return;
    }
    const plan = getRoute(),
      r = compare(track, plan);
    const rows = [
      ['مسافت برنامه', num(r.plannedDist) + ' مایل'],
      ['مسافت واقعی', num(r.actualDist) + ' مایل'],
      ['زمان کل', r.hours == null ? '—' : duration(r.hours)],
      ['سرعت متوسط در حرکت', r.speed == null ? '—' : num(r.speed) + ' گره'],
      ['بیشترین فاصله از مسیر برنامه', num(r.maxOff) + ' مایل'],
    ];
    out.innerHTML = `<table class="lt">${rows.map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('')}</table>
      <p class="muted"><span style="color:#1a73e8">■</span> برنامه &nbsp; <span style="color:#d93025">■</span> واقعی</p>`;
    try {
      await ensureLeaflet();
      if (!el.isConnected) return;
      el.hidden = false;
      if (!map) {
        map = L.map(el);
        baseTiles(17).addTo(map);
        layer = L.layerGroup().addTo(map);
      }
      layer.clearLayers();
      const planned = L.polyline(
        plan.map((p) => [p.lat, p.lon]),
        { color: '#1a73e8', weight: 3, dashArray: '8 6' },
      ).addTo(layer);
      const actual = L.polyline(
        track.map((p) => [p.lat, p.lon]),
        { color: '#d93025', weight: 3 },
      ).addTo(layer);
      if (r.maxAt)
        L.circleMarker([r.maxAt.lat, r.maxAt.lon], { radius: 6, color: '#d93025' })
          .bindTooltip('بیشترین انحراف')
          .addTo(layer);
      map.invalidateSize();
      map.fitBounds(planned.getBounds().extend(actual.getBounds()), { padding: [20, 20] });
    } catch {
      el.hidden = true;
      out.insertAdjacentHTML('beforeend', '<p class="muted">نقشه بارگذاری نشد؛ اعداد معتبرند.</p>');
    }
  };
}
