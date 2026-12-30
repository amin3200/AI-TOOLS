/* مقایسه‌ی مسیر ضبط‌شده (GPX) با مسیر برنامه‌ریزی‌شده. همه‌چیز روی خود گوشی محاسبه می‌شود. */
import { esc, fa } from '../core/dom.js';
import { giveFile } from '../trail/gpx.js';
import { baseTiles } from '../ui/basemap.js';
import { ensureLeaflet } from '../ui/leaflet.js';
import { clean, compare } from './track-math.js';

export function actualPanel() {
  return `<details class="mlim" id="ac-box"><summary>مقایسه با مسیر واقعی (GPX)</summary>
    <p class="muted">یک تا سه فایل ضبط‌شده را با هم یا یکی‌یکی انتخاب کنید (مثلاً OsmAnd و AAI). مسیر بالای صفحه (برنامه) تغییر نمی‌کند. بدون اینترنت هم کار می‌کند، فقط نقشه‌ی زمینه دیده نمی‌شود.</p>
    <label class="btn" for="ac-file">انتخاب فایل GPX</label><input type="file" id="ac-file" accept=".gpx,application/gpx+xml,text/xml,application/xml" multiple hidden>
    <button type="button" class="btn" id="ac-clear">پاک کردن</button> <button type="button" class="btn" id="ac-csv" disabled>ذخیره‌ی نتیجه (CSV)</button>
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

const COLORS = ['#d93025', '#188038', '#8e24aa'];
const METRICS = [
  ['مسافت (مایل)', (r) => num(r.actualDist)],
  ['زمان کل', (r) => (r.hours == null ? '—' : duration(r.hours))],
  ['سرعت متوسط در حرکت (گره)', (r) => (r.speed == null ? '—' : num(r.speed))],
  ['بیشترین فاصله از برنامه (مایل)', (r) => num(r.maxOff)],
  ['بزرگ‌ترین وقفه در ضبط', (r) => duration(r.gap)],
];

export function bindActual(getRoute) {
  const box = document.querySelector('#ac-box'),
    out = box.querySelector('#ac-out'),
    el = box.querySelector('#ac-map'),
    save = box.querySelector('#ac-csv');
  let map,
    layer,
    files = [];

  async function show() {
    save.disabled = !files.length;
    if (!files.length) {
      out.innerHTML = '';
      el.hidden = true;
      return;
    }
    const plan = getRoute(),
      res = files.map((f) => compare(f.track, plan));
    const row = (label, cells) =>
      `<tr><th>${label}</th>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
    out.innerHTML = `<p class="muted">مسافت برنامه: ${num(res[0].plannedDist)} مایل</p><div style="overflow-x:auto"><table class="lt">
      ${row(
        '',
        files.map((f, i) => `<span style="color:${COLORS[i]}">■</span> <bdi>${esc(f.name)}</bdi>`),
      )}
      ${METRICS.map(([label, get]) => row(label, res.map(get))).join('')}
      ${
        files.length > 1
          ? row(
              'بیشترین اختلاف با فایل اول (مایل)',
              files.map((f, i) => (i ? num(compare(f.track, files[0].track).maxOff) : '—')),
            )
          : ''
      }
    </table></div><p class="muted">خط‌چین آبی: برنامه</p>`;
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
      const line = (pts, style) =>
        L.polyline(
          pts.map((p) => [p.lat, p.lon]),
          style,
        ).addTo(layer);
      const bounds = line(plan, { color: '#1a73e8', weight: 3, dashArray: '8 6' }).getBounds();
      files.forEach((f, i) =>
        bounds.extend(line(f.track, { color: COLORS[i], weight: 3 }).getBounds()),
      );
      map.invalidateSize();
      map.fitBounds(bounds, { padding: [20, 20] });
    } catch {
      el.hidden = true;
      out.insertAdjacentHTML('beforeend', '<p class="muted">نقشه بارگذاری نشد؛ اعداد معتبرند.</p>');
    }
  }

  box.querySelector('#ac-file').onchange = async (e) => {
    const chosen = [...e.target.files];
    e.target.value = '';
    const bad = [];
    for (const file of chosen) {
      const track = clean(readTrack(await file.text()));
      if (track.length < 2) bad.push(file.name);
      else
        files = [...files.filter((f) => f.name !== file.name), { name: file.name, track }].slice(
          -3,
        );
    }
    await show();
    if (bad.length)
      out.insertAdjacentHTML(
        'afterbegin',
        `<p class="msg">در این فایل مسیر ضبط‌شده (track) پیدا نشد: <bdi>${esc(bad.join('، '))}</bdi></p>`,
      );
  };
  box.querySelector('#ac-clear').onclick = () => {
    files = [];
    show();
  };
  save.onclick = () => {
    const plan = getRoute();
    const rows = files.map((f) => {
      const r = compare(f.track, plan);
      return [
        `"${f.name.replace(/"/g, '""')}"`,
        r.plannedDist.toFixed(2),
        r.actualDist.toFixed(2),
        r.hours?.toFixed(2) ?? '',
        r.speed?.toFixed(2) ?? '',
        r.maxOff.toFixed(2),
        (r.gap * 60).toFixed(1),
      ].join(',');
    });
    const head = 'file,planned_M,actual_M,hours,moving_kn,max_off_M,max_gap_min';
    giveFile('track-compare.csv', 'text/csv', '\uFEFF' + [head, ...rows].join('\r\n'), false);
  };
}
