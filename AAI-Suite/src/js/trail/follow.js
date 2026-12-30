import { rad } from '../marine/route.js';
import { followAlerts } from './alerts.js';
import { speak } from './voice.js';
import { orient, watchOff, watchOn } from './record.js';
import { KINDS, TR } from './store.js';

/* ---------- دنبال‌کردن ---------- */
export function folStart(track, rev) {
  const raw = track.pts.map((p) => [p[0], p[1]]);
  if (rev) raw.reverse();
  const o = raw[0],
    k = Math.cos(rad(o[0])) * 111320;
  const xy = raw.map((p) => [(p[1] - o[1]) * k, (p[0] - o[0]) * 110540]);
  const cum = [0];
  for (let i = 1; i < xy.length; i++)
    cum.push(cum[i - 1] + Math.hypot(xy[i][0] - xy[i - 1][0], xy[i][1] - xy[i - 1][1]));
  const K = KINDS[track.kind] || KINDS.walk;
  let lim = K.alarm;
  try {
    lim = +localStorage.getItem('aai:trail:lim:' + track.kind) || K.alarm;
  } catch (e) {}
  const F = {
    track,
    rev: !!rev,
    o,
    k,
    xy,
    cum,
    total: cum[cum.length - 1],
    last: 0,
    lim,
    K,
    off: 0,
    lastAl: 0,
    mute: false,
    night: false,
    newMarks: [],
    s: 0,
    xt: 0,
    arrived: false,
    started: Date.now(),
    spdAvg: null,
  };
  F.marks = track.marks
    .map((m) => {
      const q = folProj(F, (m.lon - o[1]) * k, (m.lat - o[0]) * 110540, 0, xy.length - 1);
      return { ...m, s: q.s };
    })
    .sort((a, b) => a.s - b.s);
  TR.fol = F;
  speak('دنبال‌کردن ردپا آغاز شد.'); // inside the tap, which some phones require before they allow speech
  watchSignal();
  if (!TR.actx) {
    try {
      TR.actx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {}
  }
  if (window.DeviceOrientationEvent && !TR.orient) {
    const on = () => {
      window.addEventListener('deviceorientationabsolute', orient, true);
      window.addEventListener('deviceorientation', orient, true);
      TR.orient = true;
    };
    if (typeof DeviceOrientationEvent.requestPermission === 'function')
      DeviceOrientationEvent.requestPermission()
        .then((r) => {
          if (r === 'granted') on();
        })
        .catch(() => {});
    else on();
  }
  watchOn();
  if (TR.fix && Date.now() - TR.fix.t < 30000) folFix();
}
export function folStop() {
  TR.fol = null;
  clearInterval(signalTimer);
  watchOff();
}
/* a silent loss of GPS must not sound like "still on course" */
let signalTimer = 0;
function watchSignal() {
  clearInterval(signalTimer);
  let lost = false;
  signalTimer = setInterval(() => {
    const F = TR.fol,
      gone = !!TR.fix && Date.now() - TR.fix.t > 45000;
    if (F && !F.mute && gone && !lost) speak('سیگنال GPS قطع شده است.');
    lost = gone;
  }, 5000);
}
function folProj(F, x, y, from, to) {
  let best = { d: 1e12, i: 0, t: 0, s: 0, side: 0 };
  for (let i = Math.max(0, from); i < Math.min(F.xy.length - 1, to); i++) {
    const [ax, ay] = F.xy[i],
      [bx, by] = F.xy[i + 1],
      vx = bx - ax,
      vy = by - ay,
      L2 = vx * vx + vy * vy;
    let t = L2 ? ((x - ax) * vx + (y - ay) * vy) / L2 : 0;
    t = Math.max(0, Math.min(1, t));
    const d = Math.hypot(x - (ax + t * vx), y - (ay + t * vy));
    if (d < best.d)
      best = { d, i, t, s: F.cum[i] + t * Math.sqrt(L2), side: vx * (y - ay) - vy * (x - ax) };
  }
  return best;
}
export function pointAt(F, s) {
  s = Math.max(0, Math.min(F.total, s));
  let i = 0;
  while (i < F.cum.length - 2 && F.cum[i + 1] < s) i++;
  const L = F.cum[i + 1] - F.cum[i] || 1,
    t = (s - F.cum[i]) / L;
  return [
    F.xy[i][0] + t * (F.xy[i + 1][0] - F.xy[i][0]),
    F.xy[i][1] + t * (F.xy[i + 1][1] - F.xy[i][1]),
  ];
}
function beep() {
  const F = TR.fol;
  if (!F || F.mute) return;
  try {
    navigator.vibrate && navigator.vibrate([300, 120, 300]);
  } catch (e) {}
  const a = TR.actx;
  if (!a) return;
  try {
    if (a.state === 'suspended') a.resume();
    const o = a.createOscillator(),
      g = a.createGain();
    o.frequency.value = 880;
    g.gain.value = 0.25;
    o.connect(g);
    g.connect(a.destination);
    o.start();
    o.stop(a.currentTime + 0.35);
  } catch (e) {}
}
export function folFix() {
  const F = TR.fol,
    f = TR.fix;
  if (!F || !f) return;
  const x = (f.lon - F.o[1]) * F.k,
    y = (f.lat - F.o[0]) * 110540;
  let q = folProj(F, x, y, F.last - 40, F.last + 80);
  if (q.d > 3 * F.lim && (F.last > 0 || q.d > 5 * F.lim)) q = folProj(F, x, y, 0, F.xy.length - 1);
  F.last = q.i;
  F.s = q.s;
  F.xt = q.side > 0 ? -q.d : q.d;
  F.x = x;
  F.y = y;
  const v = f.spd != null && f.spd > 0 ? f.spd : null;
  if (v != null) F.spdAvg = F.spdAvg == null ? v : F.spdAvg * 0.85 + v * 0.15;
  const now = Date.now();
  if (Math.abs(F.xt) > F.lim) {
    F.off++;
    if (F.off >= 2 && now - F.lastAl > 4000) {
      F.lastAl = now;
      beep();
    }
  } else F.off = 0;
  const near = F.total - F.s < Math.max(15, (f.acc || 0) * 1.5) && F.s > F.total * 0.5;
  if (near && !F.arrived) beep();
  F.arrived = near;
  if (!F.mute) followAlerts(F, now, v || 0).forEach(speak);
}
