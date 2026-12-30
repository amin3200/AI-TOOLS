import { baseTiles } from '../ui/basemap.js';
import { esc, fa } from '../core/dom.js';
import { flagIcon } from '../report/format.js';
import { MARKN, pctl, spdCol } from '../report/trail.js';
import { fDT, fdur } from './store.js';
import { ensureLeaflet } from '../ui/leaflet.js';

export async function lfTrack(el, t, S, onFlag) {
  await ensureLeaflet();
  const K = S.K,
    pts = t.pts,
    map = L.map(el, { zoomControl: true, attributionControl: true });
  const warn = document.createElement('div');
  warn.className = 'msg';
  warn.hidden = true;
  warn.textContent = 'بخشی از نقشه بارگذاری نشد. مسیر روی زمینه‌ی ناقص نمایش داده می‌شود.';
  el.after(warn);
  const base = baseTiles(19);
  base
    .on('tileerror', () => {
      warn.hidden = false;
    })
    .addTo(map);
  if (t.kind === 'boat')
    L.tileLayer('https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png', {
      maxZoom: 17,
      opacity: 0.9,
      attribution: '© OpenSeaMap',
    }).addTo(map);
  const step = Math.max(1, Math.floor(pts.length / 600)),
    ids = [];
  for (let i = 0; i < pts.length; i += step) ids.push(i);
  if (ids[ids.length - 1] !== pts.length - 1) ids.push(pts.length - 1);
  const vmax = Math.max(
    0.5,
    pctl(
      S.vsm.filter((v) => v > 0.2),
      0.95,
    ) || 0.5,
  );
  L.polyline(
    ids.map((i) => [pts[i][0], pts[i][1]]),
    { color: '#fff', weight: 8, opacity: 0.9 },
  ).addTo(map);
  for (let q = 1; q < ids.length; q++) {
    const a = ids[q - 1],
      b = ids[q];
    let v = 0,
      c = 0;
    for (let j = a + 1; j <= b; j++) {
      v += S.vsm[j];
      c++;
    }
    L.polyline(
      [
        [pts[a][0], pts[a][1]],
        [pts[b][0], pts[b][1]],
      ],
      { color: spdCol(c ? v / c : 0, vmax), weight: 4.5, lineCap: 'round' },
    ).addTo(map);
  }
  const ic = (lab, col) =>
    L.divIcon({
      className: 'lfl',
      html: flagIcon(lab, col, 40),
      iconSize: [40, 44],
      iconAnchor: [4, 38],
      popupAnchor: [12, -34],
    });
  L.marker([pts[0][0], pts[0][1]], { icon: ic('▶', '#188038'), title: 'شروع' })
    .addTo(map)
    .bindPopup('<b>شروع</b><br>' + fDT.format(pts[0][2]));
  L.marker([pts[pts.length - 1][0], pts[pts.length - 1][1]], {
    icon: ic('■', '#202124'),
    title: 'پایان',
  })
    .addTo(map)
    .bindPopup('<b>پایان</b><br>' + fDT.format(pts[pts.length - 1][2]));
  const mk = {};
  S.fl.forEach((f) => {
    const m = L.marker([f.lat, f.lon], { icon: ic(fa(f.n), f.col), title: 'پرچم ' + f.n }).addTo(
      map,
    );
    m.bindPopup(
      `<b>پرچم ${fa(f.n)} — ${esc(MARKN[f.type] || f.type)}</b>${f.note ? '<br>' + esc(f.note) : ''}<br><small>${fa((f.cum / (K.u === 'nm' ? 1852 : 1000)).toFixed(2))} ${K.u === 'nm' ? 'nm' : 'km'} از شروع • ${fdur(f.tt)}</small>`,
    );
    m.on('click', () => onFlag && onFlag(f.n));
    mk[f.n] = m;
  });
  map.fitBounds(pts.map((p) => [p[0], p[1]]).concat(S.fl.map((f) => [f.lat, f.lon])), {
    padding: [34, 34],
  });
  setTimeout(() => map.invalidateSize(), 150);
  return {
    map,
    mk,
    destroy() {
      try {
        map.remove();
      } catch (e) {}
      warn.remove();
    },
  };
}
