import { folFix } from './follow.js';
import { mobFix } from './mob.js';
import { KINDS, TR, dbPut, fDT, hmm } from './store.js';

export function calc(pts) {
  let dist = 0,
    mov = 0,
    max = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = hmm(pts[i - 1], pts[i]),
      dt = (pts[i][2] - pts[i - 1][2]) / 1000;
    if (d >= 1) {
      dist += d;
      if (dt > 0) {
        const v = d / dt;
        if (v > 0.3) mov += dt;
        if (v > max && v < 80) max = v;
      }
    }
  }
  return { dist, mov, max, dur: pts.length > 1 ? (pts[pts.length - 1][2] - pts[0][2]) / 1000 : 0 };
}
/* ---------- GPS مشترک ---------- */
export function watchOn() {
  if (TR.watch != null) return;
  if (!navigator.geolocation) {
    TR.err = 'این مرورگر موقعیت‌یابی ندارد';
    return;
  }
  TR.watch = navigator.geolocation.watchPosition(
    onFix,
    (e) => {
      TR.err =
        e.code === 1
          ? 'دسترسی به موقعیت داده نشد. اجازه‌ی مکان را در مرورگر فعال کنید.'
          : 'سیگنال GPS در دسترس نیست';
      TR.ui && TR.ui();
    },
    { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 },
  );
  if (navigator.wakeLock && !TR.lock)
    navigator.wakeLock
      .request('screen')
      .then((l) => {
        TR.lock = l;
        l.addEventListener('release', () => {
          TR.lock = null;
        });
      })
      .catch(() => {});
}
export function watchOff() {
  if (TR.rec || TR.fol || TR.mob) return;
  if (TR.watch != null) {
    navigator.geolocation.clearWatch(TR.watch);
    TR.watch = null;
  }
  if (TR.lock) {
    TR.lock.release().catch(() => {});
    TR.lock = null;
  }
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && (TR.rec || TR.fol || TR.mob) && !TR.lock && navigator.wakeLock)
    navigator.wakeLock
      .request('screen')
      .then((l) => {
        TR.lock = l;
      })
      .catch(() => {});
});
export function orient(e) {
  const a =
    e.webkitCompassHeading != null
      ? e.webkitCompassHeading
      : e.absolute && e.alpha != null
        ? (360 - e.alpha) % 360
        : null;
  if (a != null) TR.cmp = a;
}
function onFix(pos) {
  const c = pos.coords;
  TR.err = null;
  TR.fix = {
    lat: c.latitude,
    lon: c.longitude,
    acc: c.accuracy,
    spd: c.speed,
    hdg: c.heading,
    alt: c.altitude,
    t: pos.timestamp,
  };
  if (c.speed != null && c.speed >= 0.8 && c.heading != null && !isNaN(c.heading))
    TR.hdg = TR.hdg == null ? c.heading : smoothAng(TR.hdg, c.heading, 0.5);
  else if (TR.cmp != null && (c.speed == null || c.speed < 0.8)) TR.hdg = TR.cmp;
  recFix(pos);
  folFix();
  mobFix();
  TR.ui && TR.ui();
}
function smoothAng(a, b, k) {
  let d = ((b - a + 540) % 360) - 180;
  return (a + d * k + 360) % 360;
}
/* ---------- ضبط ---------- */
export function recStart(kind, name) {
  const t = Date.now();
  TR.rec = {
    id: 't' + t,
    name: name || 'مسیر ' + fDT.format(t),
    kind,
    t0: t,
    pts: [],
    marks: [],
    dist: 0,
    mov: 0,
    max: 0,
    paused: false,
    segStart: t,
    durAcc: 0,
    note: '',
    saved: 0,
  };
  try {
    localStorage.setItem('aai:trail:active', TR.rec.id);
  } catch (e) {}
  watchOn();
  dbPut(snap(TR.rec));
}
export const snap = (r) => ({
  id: r.id,
  name: r.name,
  kind: r.kind,
  t0: r.t0,
  t1: r.t1 || null,
  pts: r.pts,
  marks: r.marks,
  dist: r.dist,
  mov: r.mov,
  max: r.max,
  dur: recDur(r),
  note: r.note,
  live: !r.t1,
});
export const recDur = (r) => r.durAcc + (r.paused || r.t1 ? 0 : (Date.now() - r.segStart) / 1000);
function recFix(pos) {
  const r = TR.rec;
  if (!r || r.paused) return;
  const K = KINDS[r.kind],
    c = pos.coords,
    t = pos.timestamp;
  if (c.accuracy > K.maxAcc) return;
  const p = [
    +c.latitude.toFixed(6),
    +c.longitude.toFixed(6),
    t,
    Math.round(c.accuracy),
    c.altitude == null ? null : Math.round(c.altitude),
  ];
  const last = r.pts[r.pts.length - 1];
  if (last) {
    const d = hmm(last, p),
      dt = (t - last[2]) / 1000;
    if (dt < K.minS) return;
    if (d < K.minD) {
      if (dt < 30) return;
    } else {
      if (dt > 0 && d / dt > K.maxV) return;
      r.dist += d;
      if (dt > 0) {
        const v = d / dt;
        if (v > 0.3) r.mov += dt;
        if (v > r.max) r.max = v;
      }
    }
  }
  r.pts.push(p);
  if (r.pts.length % 10 === 0 || Date.now() - r.saved > 20000) {
    r.saved = Date.now();
    dbPut(snap(r));
  }
}
export function recPause() {
  const r = TR.rec;
  if (!r) return;
  if (r.paused) {
    r.paused = false;
    r.segStart = Date.now();
  } else {
    r.durAcc += (Date.now() - r.segStart) / 1000;
    r.paused = true;
  }
  dbPut(snap(r));
}
export async function recMark(type, note, target) {
  const f = TR.fix;
  if (!f) {
    alert('هنوز موقعیت GPS دریافت نشده است.');
    return false;
  }
  const m = {
    lat: +f.lat.toFixed(6),
    lon: +f.lon.toFixed(6),
    t: Date.now(),
    type,
    note: note || '',
    acc: Math.round(f.acc || 0),
    alt: f.alt == null ? null : Math.round(f.alt),
  };
  const r = TR.rec;
  if (r) {
    m.i = r.pts.length;
    r.marks.push(m);
    dbPut(snap(r));
  } else if (TR.fol) {
    TR.fol.newMarks.push(m);
    TR.fol.track.marks.push(m);
    dbPut(TR.fol.track);
  }
  return true;
}
export async function recStop() {
  const r = TR.rec;
  if (!r) return null;
  if (!r.paused) r.durAcc += (Date.now() - r.segStart) / 1000;
  r.paused = true;
  r.t1 = Date.now();
  const s = snap(r);
  s.live = false;
  await dbPut(s);
  try {
    localStorage.removeItem('aai:trail:active');
  } catch (e) {}
  TR.rec = null;
  watchOff();
  return s;
}
