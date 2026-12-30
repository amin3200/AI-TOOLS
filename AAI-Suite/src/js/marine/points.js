/* نقاط اطراف FPSO: نقشه‌ی تعاملی، دانلود و تصویر بزرگ‌نمایی‌شونده */
import { esc, fa } from '../core/dom.js';
import { FPSO } from '../core/places.js';
import { giveFile } from '../trail/gpx.js';
import { baseTiles } from '../ui/basemap.js';
import { ensureLeaflet } from '../ui/leaflet.js';
import { POINTS } from './points-data.js';

const IMAGE = 'charts/fpso-area-map.png';
const TYPES = [
  ['لنگرگاه / راهنما', '#1a73e8'],
  ['ساحل / عارضه', '#795548'],
  ['خطر / کم‌عمق / مغروقه', '#d93025'],
  ['چراغ / بویه', '#f9ab00'],
  ['میدان نفت و گاز', '#8e24aa'],
  ['سکو / SPM', '#00897b'],
  ['بندر / پایانه', '#188038'],
  ['منطقه‌ی ممنوعه', '#e8710a'],
  ['نقطه‌ی مسیر', '#5f6368'],
];
const WARN = 'برای ناوبری نیست. استخراج خودکار و بازبینی‌نشده از NP 63 (۲۰۲۱)؛ با چارت تطبیق دهید.';

export function pointsPanel() {
  return `<details class="mlim" id="fp-box"><summary>نقاط اطراف FPSO (تا ۶۰ مایل)</summary>
    <p class="muted">${WARN}</p>
    <div class="chips" id="fp-types">${TYPES.map(([n, c], i) => `<button type="button" class="chip" data-t="${i}" aria-pressed="true"><i class="fp-dot" style="background:${c}"></i>${n}</button>`).join('')}</div>
    <div id="fp-map" dir="ltr"></div>
    <div class="mtools">
      <button type="button" class="btn" id="fp-img">تصویر نقشه (زوم)</button>
      <a class="btn" href="${IMAGE}" download="fpso-area-map.png">دانلود تصویر</a>
      <button type="button" class="btn" id="fp-gpx">دانلود GPX</button>
      <button type="button" class="btn" id="fp-csv">دانلود CSV</button>
    </div>
  </details>`;
}

const gpx = () =>
  `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="AAI Suite" xmlns="http://www.topografix.com/GPX/1/1">
<metadata><desc>Unreviewed extract from NP 63. Not for navigation.</desc></metadata>
` +
  POINTS.map(
    ([n, , lat, lon]) => `<wpt lat="${lat}" lon="${lon}"><name>${esc(n)}</name></wpt>`,
  ).join('\n') +
  '\n</gpx>\n';

const csv = () =>
  '\uFEFFname,type,lat,lon,dist_M,bearing\r\n' +
  POINTS.map(([n, t, ...rest]) =>
    [`"${n.replace(/"/g, '""')}"`, `"${TYPES[t][0]}"`, ...rest].join(','),
  ).join('\r\n');

function showImage() {
  const view = document.createElement('div');
  view.id = 'fp-view';
  view.setAttribute('role', 'dialog');
  view.innerHTML = `<div class="fp-bar"><button type="button" data-z="in" aria-label="بزرگ‌تر">+</button><button type="button" data-z="out" aria-label="کوچک‌تر">−</button><button type="button" data-z="x" aria-label="بستن">✕</button></div>
    <div class="fp-scroll" dir="ltr"><img src="${IMAGE}" alt="نقشه‌ی نقاط اطراف FPSO Cyrus"></div>`;
  let zoom = 1;
  view.onclick = (e) => {
    const z = e.target.closest('[data-z]')?.dataset.z;
    if (!z) return;
    if (z === 'x') return view.remove();
    zoom = Math.min(8, Math.max(1, zoom * (z === 'in' ? 1.5 : 1 / 1.5)));
    view.querySelector('img').style.width = zoom * 100 + '%';
  };
  // Appended inside the page view, so changing page removes it too.
  document.querySelector('#view').appendChild(view);
}

export function bindPoints(onAdd) {
  const box = document.querySelector('#fp-box');
  const el = box.querySelector('#fp-map');
  const off = new Set();
  let map, layer, loading;

  function draw() {
    layer.clearLayers();
    for (const [name, type, lat, lon, dist, brg] of POINTS) {
      if (off.has(type)) continue;
      const pop = document.createElement('div');
      pop.dir = 'rtl';
      pop.innerHTML = `<b dir="ltr">${esc(name)}</b><br>${TYPES[type][0]}<br><span dir="ltr">${lat}, ${lon}</span><br>${fa(dist)} مایل از FPSO، سمت ${fa(brg)}°<br><button type="button" class="chip">افزودن به مسیر</button>`;
      pop.querySelector('button').onclick = () => {
        onAdd({ n: name, lat, lon });
        map.closePopup();
      };
      L.circleMarker([lat, lon], {
        radius: 6,
        color: '#fff',
        weight: 1,
        fillColor: TYPES[type][1],
        fillOpacity: 0.95,
      })
        .bindTooltip(esc(name), { direction: 'top', offset: [0, -6] })
        .bindPopup(pop)
        .addTo(layer);
    }
  }

  async function start() {
    try {
      await ensureLeaflet();
      if (!el.isConnected) return;
      map = L.map(el).setView([FPSO.lat, FPSO.lon], 8);
      baseTiles(17).addTo(map);
      L.marker([FPSO.lat, FPSO.lon], {
        icon: L.divIcon({ className: 'fp-star', html: '★', iconSize: [24, 24] }),
      })
        .bindTooltip(FPSO.n)
        .addTo(map);
      layer = L.layerGroup().addTo(map);
      draw();
    } catch {
      loading = false;
      el.textContent = 'نقشه بارگذاری نشد (به اینترنت نیاز دارد).';
    }
  }

  box.addEventListener('toggle', () => {
    if (!box.open) return;
    if (map) map.invalidateSize();
    else if (!loading) {
      loading = true;
      start();
    }
  });
  box.querySelector('#fp-types').onclick = (e) => {
    const b = e.target.closest('[data-t]');
    if (!b) return;
    const t = +b.dataset.t;
    if (off.has(t)) off.delete(t);
    else off.add(t);
    b.setAttribute('aria-pressed', String(!off.has(t)));
    if (layer) draw();
  };
  box.querySelector('#fp-img').onclick = showImage;
  box.querySelector('#fp-gpx').onclick = () =>
    giveFile('fpso-points-60M.gpx', 'application/gpx+xml', gpx(), false);
  box.querySelector('#fp-csv').onclick = () =>
    giveFile('fpso-points-60M.csv', 'text/csv', csv(), false);
}
