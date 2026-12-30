import { calc } from './record.js';
import { KINDS, MARKS, hmm } from './store.js';

/* ---------- GPX / CSV ---------- */
const xe = (s) =>
  String(s == null ? '' : s).replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  );
export function toGpx(t) {
  const mk = Object.fromEntries(MARKS);
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="AAI Breadcrumbs" xmlns="http://www.topografix.com/GPX/1/1"><metadata><name>${xe(t.name)}</name><time>${new Date(t.t0).toISOString()}</time></metadata>\n` +
    t.marks
      .map(
        (m) =>
          `<wpt lat="${m.lat}" lon="${m.lon}"><time>${new Date(m.t).toISOString()}</time><name>${xe((mk[m.type] || m.type).replace(/^\S+\s/, ''))}</name><desc>${xe(m.note)}</desc><type>${xe(m.type)}</type></wpt>\n`,
      )
      .join('') +
    `<trk><name>${xe(t.name)}</name><desc>${xe(t.note || '')}</desc><type>${xe(t.kind)}</type><trkseg>\n` +
    t.pts
      .map(
        (p) =>
          `<trkpt lat="${p[0]}" lon="${p[1]}">${p[4] != null ? `<ele>${p[4]}</ele>` : ''}<time>${new Date(p[2]).toISOString()}</time></trkpt>`,
      )
      .join('\n') +
    `\n</trkseg></trk></gpx>`
  );
}
export function toCsv(t) {
  let cum = 0;
  const rows = ['time_iso,lat,lon,accuracy_m,altitude_m,distance_m'];
  t.pts.forEach((p, i) => {
    if (i) cum += hmm(t.pts[i - 1], p) >= 1 ? hmm(t.pts[i - 1], p) : 0;
    rows.push(
      [
        new Date(p[2]).toISOString(),
        p[0],
        p[1],
        p[3] == null ? '' : p[3],
        p[4] == null ? '' : p[4],
        cum.toFixed(1),
      ].join(','),
    );
  });
  return rows.join('\n');
}
export function parseGpx(txt, fname) {
  const d = new DOMParser().parseFromString(txt, 'application/xml');
  if (d.querySelector('parsererror')) throw new Error('فایل GPX معتبر نیست');
  let ns = [...d.querySelectorAll('trkpt')];
  if (!ns.length) ns = [...d.querySelectorAll('rtept')];
  if (ns.length < 2) throw new Error('مسیری در فایل پیدا نشد');
  const base = Date.now();
  const pts = ns
    .map((n, i) => {
      const tm = n.querySelector('time'),
        el = n.querySelector('ele');
      const t = tm ? Date.parse(tm.textContent) : NaN;
      return [
        +(+n.getAttribute('lat')).toFixed(6),
        +(+n.getAttribute('lon')).toFixed(6),
        isNaN(t) ? base + i * 5000 : t,
        5,
        el ? Math.round(+el.textContent) : null,
      ];
    })
    .filter((p) => !isNaN(p[0]) && !isNaN(p[1]));
  const marks = [...d.querySelectorAll('wpt')].map((w) => ({
    lat: +w.getAttribute('lat'),
    lon: +w.getAttribute('lon'),
    t: Date.now(),
    type:
      (w.querySelector('type') || {}).textContent &&
      MARKS.some((m) => m[0] === w.querySelector('type').textContent)
        ? w.querySelector('type').textContent
        : 'other',
    note:
      ((w.querySelector('name') || {}).textContent || '') +
      ((w.querySelector('desc') || {}).textContent
        ? ' — ' + w.querySelector('desc').textContent
        : ''),
  }));
  marks.forEach((m) => {
    m.imp = 1;
    let bi = 0,
      bd = 1e12;
    pts.forEach((p, i) => {
      const dd = hmm(p, [m.lat, m.lon]);
      if (dd < bd) {
        bd = dd;
        bi = i;
      }
    });
    m.i = bi;
  });
  const nm =
    (d.querySelector('trk > name') || d.querySelector('metadata > name') || {}).textContent ||
    (fname || 'مسیر واردشده').replace(/\.gpx$/i, '');
  const s = calc(pts),
    kd = ((d.querySelector('trk > type') || {}).textContent || '').trim();
  return {
    id: 't' + base + Math.floor(Math.random() * 1000),
    name: nm.trim() || 'مسیر واردشده',
    kind: Object.prototype.hasOwnProperty.call(KINDS, kd) ? kd : 'walk',
    t0: pts[0][2],
    t1: pts[pts.length - 1][2],
    pts,
    marks,
    dist: s.dist,
    mov: s.mov,
    max: s.max,
    dur: s.dur,
    note: 'واردشده از فایل GPX',
    live: false,
    imp: 1,
  };
}
export function safeName(n) {
  return (
    String(n)
      .replace(/[^\p{L}\p{N} ._-]/gu, '')
      .trim()
      .slice(0, 60) || 'track'
  );
}
export async function giveFile(name, mime, text, share) {
  const f = new File([text], name, { type: mime });
  if (share && navigator.canShare && navigator.canShare({ files: [f] })) {
    try {
      await navigator.share({ files: [f], title: name });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  const u = URL.createObjectURL(new Blob([text], { type: mime })),
    a = document.createElement('a');
  a.href = u;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 4000);
}
