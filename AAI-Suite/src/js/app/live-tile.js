import { $, esc, fa, store } from '../core/dom.js';
import { FPSO, PLACES, samePlace } from '../core/places.js';
import {
  LVC,
  LVN,
  MDEF,
  buildSamples,
  dir8,
  evalRoute,
  m0,
  m1,
  mFetch,
  parseLL,
} from '../marine/route.js';
import { planRoute } from '../marine/planner.js';
import { fHM, shortWhen } from '../report/format.js';

/* ---------- کاشی زنده‌ی هوا و دریا (تنظیم ۲) ---------- */
const H = 36e5,
  REFRESH = H / 2,
  STALE = 2 * H,
  HORIZON = 120;
export const tileCfg = () =>
  Object.assign(
    { mode: 1, place: { ...FPSO }, origin: { ...PLACES[1] } },
    store.get('tilecfg', {}),
  );
export const allPlaces = () => {
  const out = [...PLACES];
  (store.get('mfav', []) || []).forEach((f) => {
    if (!out.some((p) => p.n === f.n || samePlace(p, f)))
      out.push({ n: f.n, lat: f.lat, lon: f.lon });
  });
  return out;
};
const marineState = () => {
  const d = MDEF(),
    S = Object.assign(d, store.get('mr', {}));
  S.lim = Object.assign(MDEF().lim, S.lim || {});
  return S;
};
const context = () => {
  const cfg = tileCfg(),
    S = marineState();
  const route = samePlace(cfg.origin, cfg.place)
    ? null
    : planRoute(S.pts && S.pts.length > 1 ? S.pts : MDEF().pts, cfg.place, false, cfg.origin);
  return { cfg, S, route, key: JSON.stringify([cfg.place, route, S.speed, S.lim]) };
};

async function load({ cfg, S, route, key }) {
  const wm = S.wm || 'best_match',
    wd = S.wd || 'best_match',
    now = Date.now();
  const P = await mFetch(buildSamples([cfg.place]), wm, wd);
  const r = evalRoute(P, S.speed, now, S.lim).rows[0];
  const data = {
    key,
    at: P.at,
    now: { hs: r.hs, ws: r.ws, gu: r.gu, ad: r.ad, lv: r.hs == null || r.gu == null ? -1 : r.lv },
    snapKm: P.snap[0],
    next: null,
  };
  if (route) {
    const G = await mFetch(buildSamples(route), wm, wd);
    /* ساعت‌های کامل محلی، هم‌خوان با Planner (تهران نیم‌ساعت با UTC فاصله دارد) */
    const first = new Date(now).setMinutes(0, 0, 0) + H;
    for (let t = first; t < first + HORIZON * H; t += H) {
      const e = evalRoute(G, S.speed, t, S.lim);
      if (!e.miss && e.lv === 0) {
        data.next = { t, hrs: G.total / S.speed };
        break;
      }
    }
  }
  return data;
}

function view(d, ctx, state) {
  const { cfg } = ctx,
    name = `<bdi>${esc(cfg.place.n)}</bdi>`;
  if (!d)
    return `<p class="lv-note">${state === 'error' ? `وضعیت ${name} دریافت نشد؛ اینترنت را بررسی کنید.` : `در حال دریافت وضعیت ${name}…`}</p>`;
  const old = Date.now() - d.at > STALE,
    n = d.now;
  const val = (v, f, l, label) => {
    const x = v == null ? -1 : v >= l[1] ? 2 : v >= l[0] ? 1 : 0;
    return `<span><b style="--lv:${old || x < 0 ? '#c9ced6' : ['#7ee2a0', '#ffc266', '#ff9d94'][x]}">${f(v)}</b><small>${label}</small></span>`;
  };
  const lim = ctx.S.lim;
  let next = '';
  if (ctx.route) {
    const from = `<bdi>${esc(cfg.origin.n)}</bdi>`;
    if (!d.next)
      next = `<p class="lv-note">در ${fa(HORIZON / 24)} روز آینده، از ${from} حرکتی داخل حدود پیدا نشد.</p>`;
    else if (d.next.t >= Date.now() - H / 2)
      next = `<button class="lv-next" id="lvnext">حرکت مناسب بعدی از ${from}: <b>${shortWhen(d.next.t)}</b></button>`;
  }
  return `<div class="lv-head"><i style="background:${old || n.lv < 0 ? '#c9ced6' : LVC[n.lv]}"></i>${name} — ${old ? 'داده‌ی قدیمی' : n.lv < 0 ? 'داده‌ی ناقص' : LVN[n.lv]}</div>
    <div class="lv-vals">${val(n.hs, m1, lim.hs, 'موج (m)')}${val(n.ws, m0, lim.ws, 'باد (kn) ' + dir8(n.ad))}${val(n.gu, m0, lim.gu, 'تندباد (kn)')}</div>
    ${old ? '' : next}
    <p class="lv-note">دریافت ${old ? shortWhen(d.at) : fHM.format(d.at)}${state === 'error' ? ' • به‌روزرسانی ناموفق' : ''}${d.snapKm > 10 ? ` • مدل: ${fa(Math.round(d.snapKm))} کیلومتر دورتر` : ''}</p>`;
}

export function bindLiveTile() {
  const box = $('#livebox');
  if (!box) return;
  let busy = false,
    state = '';
  const paint = () => {
    const ctx = context(),
      c = store.get('tilelive', null),
      d = c && c.key === ctx.key ? c : null;
    box.classList.toggle('old', !!d && Date.now() - d.at > STALE);
    box.innerHTML = view(d, ctx, state);
    const b = $('#lvnext');
    if (b)
      b.onclick = () => {
        store.set('pintent', { origin: ctx.cfg.origin, dest: ctx.cfg.place, at: Date.now() });
        location.hash = 'marine';
      };
    return { ctx, d };
  };
  const tick = async () => {
    if (!box.isConnected) {
      clearInterval(timer);
      return;
    }
    const { ctx, d } = paint();
    if (busy || (d && Date.now() - d.at < REFRESH)) return;
    busy = true;
    try {
      store.set('tilelive', await load(ctx));
      state = '';
    } catch (e) {
      state = 'error';
    }
    busy = false;
    if (box.isConnected) paint();
  };
  const timer = setInterval(tick, 6e4);
  tick();
}

/* پنل تنظیم نمایش کاشی */
export function tileSettings() {
  const cfg = tileCfg(),
    places = allPlaces();
  const opts = (cur) =>
    places
      .map(
        (p, i) =>
          `<option value="${i}"${samePlace(p, cur) ? ' selected' : ''}>${esc(p.n)}</option>`,
      )
      .join('') +
    (places.some((p) => samePlace(p, cur))
      ? ''
      : `<option value="-1" selected>${esc(cur.n)}</option>`);
  return `<section class="tset" id="tset" hidden>
    <div class="chips" id="tmode"><button class="chip" data-m="1" aria-pressed="${cfg.mode !== 2}">تنظیم ۱: ساده</button><button class="chip" data-m="2" aria-pressed="${cfg.mode === 2}">تنظیم ۲: وضعیت زنده</button></div>
    <div class="row mtools2"><label class="mf">مکان روی کاشی<select id="tplace">${opts(cfg.place)}</select></label><label class="mf">مبدأ حرکت<select id="torigin">${opts(cfg.origin)}</select></label></div>
    <form class="row" id="tadd"><input type="text" id="tname" placeholder="نام مکان دلخواه" aria-label="نام مکان"><input type="text" id="tll" dir="ltr" placeholder="26.7256, 52.0726" aria-label="مختصات"><button class="btn" type="submit">افزودن و انتخاب</button></form>
  </section>`;
}
export function bindTileSettings(redraw) {
  const panel = $('#tset');
  $('#tgear').onclick = () => {
    panel.hidden = !panel.hidden;
    $('#tgear').setAttribute('aria-expanded', !panel.hidden);
  };
  const save = (patch) => {
    store.set('tilecfg', { ...tileCfg(), ...patch });
    redraw(true);
  };
  $('#tmode').onclick = (e) => {
    const b = e.target.closest('[data-m]');
    if (b) save({ mode: +b.dataset.m });
  };
  $('#tplace').onchange = (e) => {
    const p = allPlaces()[+e.target.value];
    if (p) save({ place: p });
  };
  $('#torigin').onchange = (e) => {
    const p = allPlaces()[+e.target.value];
    if (p) save({ origin: p });
  };
  $('#tadd').onsubmit = (e) => {
    e.preventDefault();
    const ll = parseLL($('#tll').value),
      n = $('#tname').value.trim().slice(0, 40);
    if (!ll || !n) {
      $('#tll').classList.toggle('bad', !ll);
      return;
    }
    const f = (store.get('mfav', null) || [{ ...FPSO }]).filter((x) => x.n !== n),
      p = { n, lat: ll.lat, lon: ll.lon };
    store.set('mfav', [...f, p]);
    save({ place: p });
  };
}
