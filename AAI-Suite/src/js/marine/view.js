import { FPSO } from '../core/places.js';
import { baseTiles } from '../ui/basemap.js';
import { bindWindy, windyPanel } from './windy.js';
import { parseRouteGpx, routeToGpx } from './gpx.js';
import { giveFile, safeName } from '../trail/gpx.js';
import { bindPlanner, plannerPanel } from './planner-view.js';
import { bindPoints, pointsPanel } from './points.js';
import { actualPanel, bindActual } from './actual.js';
import { ensureLeaflet } from '../ui/leaflet.js';
import { $, esc, fa, store } from '../core/dom.js';
import {
  DEF_ROUTE,
  FURL,
  LATIN,
  LVC,
  LVN,
  MDEF,
  MON,
  MPORTS,
  MURL,
  P,
  WAVEM,
  buildSamples,
  chartSvg,
  dim,
  dir8,
  evalRoute,
  fT,
  hm,
  m0,
  m1,
  mFetch,
  mOk,
  nrm,
  parseLL,
  toMs,
} from './route.js';
import { setReporter } from '../report/format.js';
import { rpMarine } from '../report/marine.js';
import { MODELS } from '../weather/common.js';

async function cmpModels(p, S0, hrs) {
  const q = (o, mod) =>
    new URLSearchParams({
      latitude: p.lat.toFixed(3),
      longitude: p.lon.toFixed(3),
      timezone: 'GMT',
      past_days: 1,
      forecast_days: 8,
      ...o,
      ...(mod !== 'best_match' ? { models: mod } : {}),
    });
  const win = (h, key) => {
    const a = h[key];
    if (!a) return null;
    const t0 = Date.parse(h.time[0] + ':00Z');
    const i0 = Math.max(0, Math.ceil((S0 - t0) / 36e5)),
      i1 = Math.min(a.length - 1, Math.floor((S0 + hrs * 36e5 - t0) / 36e5));
    const v = [];
    for (let i = i0; i <= i1; i++) if (a[i] != null) v.push(a[i]);
    return v.length ? { mx: Math.max(...v), av: v.reduce((x, y) => x + y, 0) / v.length } : null;
  };
  const one = async (url, mod, o, keys) => {
    try {
      const j = await fetch(url + q(o, mod)).then(mOk);
      nrm([j], mod);
      const r = {};
      keys.forEach((k) => (r[k] = win(j.hourly, k)));
      return r;
    } catch (e) {
      return null;
    }
  };
  const [wv, wd] = await Promise.all([
    Promise.all(WAVEM.map((m) => one(MURL, m[0], { hourly: 'wave_height' }, ['wave_height']))),
    Promise.all(
      MODELS.map((m) =>
        one(FURL, m[0], { hourly: 'wind_speed_10m,wind_gusts_10m', wind_speed_unit: 'kn' }, [
          'wind_speed_10m',
          'wind_gusts_10m',
        ]),
      ),
    ),
  ]);
  return { wv, wd };
}
export function marine() {
  let S = Object.assign(MDEF(), store.get('mr', {}));
  S.lim = Object.assign(MDEF().lim, S.lim || {});
  if (!S.pts || S.pts.length < 2) S.pts = MDEF().pts;
  /* یک بار: مسیر پیش‌فرض تازه جای مسیر قبلی می‌نشیند و مسیر قبلی در «ذخیره‌شده‌ها» می‌ماند */
  if (store.get('mrdef', 0) !== 1) {
    const s = store.get('mroutes', {}),
      old = (store.get('mr', {}) || {}).pts;
    if (old && old.length > 1) {
      s['مسیر قبلی'] = { pts: old };
      S.pts = MDEF().pts;
      store.set('mr', S);
    }
    s[DEF_ROUTE] = { pts: MDEF().pts };
    store.set('mroutes', s);
    store.set('mrdef', 1);
  }
  const nowH = () => Math.ceil(Date.now() / 36e5) * 36e5;
  if (!S.start || S.start < Date.now() - 36e5) S.start = nowH();
  const saved = () => store.get('mroutes', {});
  const lab = (i) => (i === 0 ? 'A' : i === S.pts.length - 1 ? 'B' : fa(i));
  const persist = () => store.set('mr', S);
  const LIMS = [
    ['hs', 'ارتفاع موج (متر)'],
    ['ws', 'باد پایدار (گره)'],
    ['gu', 'تندباد (گره)'],
  ];
  $('#view').innerHTML = `
    <h1>AAI Marine</h1>
    <p class="lead">پیش‌بینی باد، تندباد و موج در طول مسیر دریایی، به تفکیک زمان رسیدن شناور به هر نقطه</p>
    ${windyPanel()}
    <div class="label">مسیر (مبدأ، نقاط میانی، مقصد)</div>
    <div id="mpts"></div>
    <div class="mtools">
      <select id="mport" aria-label="افزودن از فهرست"></select>
      <button class="btn" id="mgps">موقعیت من</button>
      <button class="btn" id="mrev">معکوس‌کردن مسیر</button>
    </div>
    <form class="row" id="mcf"><input type="text" id="mcin" dir="ltr" placeholder="26.55, 54.02  |  26°33'N 54°01'E" aria-label="مختصات"><button class="btn" type="submit">افزودن</button></form>
    <div class="mtools"><button class="chip" id="mtap" aria-pressed="false">افزودن نقطه‌ی میانی با لمس نقشه</button></div>
    <div id="mmap" dir="ltr"></div>
    ${pointsPanel()}
    ${actualPanel()}
    <div class="row mtools2">
      <label class="mf">سرعت متوسط (گره)<input type="text" inputmode="decimal" id="mspd" value="${S.speed}"></label>
      </div>
    <div class="label">زمان حرکت</div>
    <div class="chips" id="mcal"></div>
    <div class="mdsel" id="mdt"></div>
    <div class="row mtools2">
      <label class="mf">مدل موج<select id="mwm">${WAVEM.map((m) => `<option value="${m[0]}">${m[1]}</option>`).join('')}</select></label>
      <label class="mf">مدل باد<select id="mwd">${MODELS.map((m) => `<option value="${m[0]}">${m[2]}</option>`).join('')}</select></label>
    </div>
    <details class="mlim"><summary>حدود مجاز شناور (قابل تنظیم)</summary>
      <p class="muted">این مقادیر پیش‌فرض و کلی‌اند؛ با توجه به نوع شناور و دستورالعمل شرکت خودتان تنظیم کنید.</p>
      <table class="lt"><tr><th></th><th>احتیاط از</th><th>توقف از</th></tr>
      ${LIMS.map(([k, n]) => `<tr><td>${n}</td><td><input type="text" inputmode="decimal" data-l="${k}" data-j="0" value="${S.lim[k][0]}"></td><td><input type="text" inputmode="decimal" data-l="${k}" data-j="1" value="${S.lim[k][1]}"></td></tr>`).join('')}</table>
    </details>
    <div class="mtools"><button class="btn" id="msave">ذخیره‌ی مسیر</button><select id="mload" aria-label="مسیرهای ذخیره‌شده"></select><button class="btn" id="mdel">حذف</button></div>
    <div class="mtools"><button class="btn" id="mgpx">ذخیره GPX</button><button class="btn" id="mgpxs">ارسال GPX</button><label class="btn" for="mimp">ورود GPX</label><input type="file" id="mimp" accept=".gpx,application/gpx+xml,text/xml,application/xml" hidden></div>
    <p class="muted">مسیر پیش‌فرض کیش ← FPSO فقط کمکی است: بخش میانی از NP 63، خروج از کیش و قطعه‌ی آخر خارج از کتاب. پیش از حرکت با چارت و اصلاحیه‌ها تطبیق دهید.</p>
    <p class="muted" id="mgmsg" aria-live="polite"></p>
    <div id="mres"></div>
    ${plannerPanel()}
    <h3 class="mh">مقایسه‌ی مدل‌ها برای یک نقطه</h3>
    <p class="muted">برای یک نقطه (مثلاً سکو یا مقصد)، بیشینه‌ی باد و موج ۴۸ ساعتِ بعد از زمان حرکت را در مدل‌های مختلف کنار هم ببینید. هرچه مدل‌ها به هم نزدیک‌تر باشند، اطمینان بیشتر است.</p>
    <div class="row"><select id="mcp" aria-label="نقطه"></select><button class="btn" id="mcb">مقایسه</button></div>
    <div id="mcr"></div>`;
  const paintWindy = bindWindy(() => S.pts);
  let G = null,
    seq = 0,
    timer = 0,
    MAP = null,
    LAY = null,
    addMode = false,
    first = true,
    LCMP = null;
  const planner = bindPlanner({ S, open: openTrip });
  setReporter(() =>
    G && G.ev
      ? rpMarine({
          P: S.pts,
          G,
          speed: S.speed,
          start: S.start,
          lim: S.lim,
          wm: S.wm,
          wd: S.wd,
          labf: lab,
          LCMP,
          plan: planner.current(S.pts),
        })
      : null,
  );
  async function openTrip(pts, t) {
    S.pts = pts;
    S.start = t;
    persist();
    ptsHtml();
    paintWindy();
    renderDt();
    clearTimeout(timer);
    drawMap(true);
    await refetch();
    const el = $('#mres');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  const mapEl = $('#mmap');
  bindActual(() => S.pts);
  bindPoints((p) => {
    addPt(p);
    drawMap(true);
  });
  /* --- نقشه --- */
  (async () => {
    try {
      await ensureLeaflet();
      if (!$('#mmap') || $('#mmap') !== mapEl) return;
      MAP = L.map(mapEl, { zoomControl: true, attributionControl: true }).setView([26.8, 53.8], 7);
      const base = baseTiles(17);
      const warning = document.createElement('div');
      warning.className = 'msg';
      warning.hidden = true;
      mapEl.after(warning);
      warning.textContent = 'بخشی از نقشه بارگذاری نشد. مسیر روی زمینهٔ ناقص نمایش داده می‌شود.';
      base
        .on('load', () => {
          warning.hidden =
            !!mapEl.querySelector('.leaflet-layer img.leaflet-tile-loaded') &&
            !mapEl.querySelector('img[data-failed]');
        })
        .on('tileerror', (e) => {
          e.tile.dataset.failed = '1';
          warning.hidden = false;
        })
        .addTo(MAP);
      L.tileLayer('https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png', {
        maxZoom: 17,
        opacity: 0.9,
        attribution: '© OpenSeaMap',
      }).addTo(MAP);
      LAY = L.layerGroup().addTo(MAP);
      MAP.on('click', (e) => {
        if (addMode)
          addPt({ n: 'نقطه‌ی ' + fa(S.pts.length - 1), lat: e.latlng.lat, lon: e.latlng.lng });
      });
      drawMap(true);
    } catch (e) {
      mapEl.innerHTML =
        '<div class="msg" style="margin:0">نقشه بارگذاری نشد (به اینترنت نیاز دارد). بقیه‌ی بخش‌ها کار می‌کنند.</div>';
    }
  })();
  const lvCol = (l) => (l < 0 ? '#80868b' : LVC[l]);
  function drawMap(fit) {
    if (!MAP || !LAY) return;
    LAY.clearLayers();
    const rows = G && G.ev ? G.ev.rows : null;
    const line = (rows || S.pts.map((p) => p)).map((r) => [r.lat, r.lon]);
    L.polyline(line, { color: '#5f6368', weight: 2, dashArray: '6 6' }).addTo(LAY);
    if (rows)
      rows.forEach((r) => {
        if (r.wp < 0)
          L.circleMarker([r.lat, r.lon], {
            radius: 5,
            color: '#fff',
            weight: 1,
            fillColor: lvCol(r.lv),
            fillOpacity: 1,
          })
            .bindTooltip(
              `${m0(r.nm)} nm • ${fT.format(r.t)}<br>موج ${m1(r.hs)} m • باد ${m0(r.ws)}/${m0(r.gu)} kn`,
            )
            .addTo(LAY);
      });
    S.pts.forEach((p, i) => {
      const r = rows && rows.find((x) => x.wp === i);
      const mk = L.marker([p.lat, p.lon], {
        draggable: true,
        icon: L.divIcon({
          className: '',
          html: `<div class="mpin" style="background:${lvCol(r ? r.lv : -1)}">${lab(i)}</div>`,
          iconSize: [26, 26],
          iconAnchor: [13, 13],
        }),
      }).addTo(LAY);
      mk.bindTooltip(esc(p.n));
      mk.on('dragend', () => {
        const ll = mk.getLatLng();
        S.pts[i].lat = ll.lat;
        S.pts[i].lon = ll.lng;
        changed(false);
      });
    });
    if (fit && line.length > 1) MAP.fitBounds(line, { padding: [24, 24] });
  }
  /* --- فهرست نقاط --- */
  function ptsHtml() {
    $('#mpts').innerHTML = S.pts
      .map(
        (p, i) => `<div class="mp" data-i="${i}"><span class="mb">${lab(i)}</span>
      <input type="text" class="mn" value="${esc(p.n)}" aria-label="نام نقطه">
      <input type="text" class="mc" dir="ltr" value="${p.lat.toFixed(4)}, ${p.lon.toFixed(4)}" aria-label="مختصات نقطه">
      <span class="mbt"><button data-a="fav" aria-label="علاقه‌مندی" class="${isFav(p) ? 'on' : ''}">★</button><button data-a="up" aria-label="بالا" ${i === 0 ? 'disabled' : ''}>▲</button><button data-a="dn" aria-label="پایین" ${i === S.pts.length - 1 ? 'disabled' : ''}>▼</button><button data-a="rm" aria-label="حذف" ${S.pts.length <= 2 ? 'disabled' : ''}>✕</button></span></div>`,
      )
      .join('');
    const cp = $('#mcp');
    if (cp) {
      const cur = cp.value;
      cp.innerHTML = S.pts
        .map((p, i) => `<option value="${i}">${lab(i)} — ${esc(p.n)}</option>`)
        .join('');
      if (cur && cp.options[+cur]) cp.value = cur;
    }
  }
  function changed(fit) {
    persist();
    ptsHtml();
    paintWindy();
    clearTimeout(timer);
    timer = setTimeout(refetch, 600);
    drawMap(!!fit);
  }
  function addPt(p, atEnd) {
    if (S.pts.length >= 12) {
      alert('حداکثر ۱۲ نقطه');
      return;
    }
    if (atEnd) S.pts.push(p);
    else S.pts.splice(S.pts.length - 1, 0, p);
    changed(false);
  }
  $('#mpts').onclick = (e) => {
    const b = e.target.closest('button[data-a]');
    if (!b) return;
    const i = +b.closest('.mp').dataset.i,
      a = b.dataset.a;
    if (a === 'fav') {
      const f = favs(),
        p = S.pts[i],
        k = f.findIndex(
          (x) => Math.abs(x.lat - p.lat) < 0.0005 && Math.abs(x.lon - p.lon) < 0.0005,
        );
      if (k >= 0) f.splice(k, 1);
      else f.push({ n: p.n, lat: p.lat, lon: p.lon });
      store.set('mfav', f);
      fillPorts();
      ptsHtml();
      return;
    }
    if (a === 'rm' && S.pts.length > 2) S.pts.splice(i, 1);
    else if (a === 'up' && i > 0) [S.pts[i - 1], S.pts[i]] = [S.pts[i], S.pts[i - 1]];
    else if (a === 'dn' && i < S.pts.length - 1)
      [S.pts[i + 1], S.pts[i]] = [S.pts[i], S.pts[i + 1]];
    changed(true);
  };
  $('#mpts').onchange = (e) => {
    const t = e.target,
      row = t.closest('.mp');
    if (!row) return;
    const i = +row.dataset.i;
    if (t.classList.contains('mn')) {
      S.pts[i].n = t.value.trim() || S.pts[i].n;
      persist();
      return;
    }
    if (t.classList.contains('mc')) {
      const ll = parseLL(t.value);
      if (!ll) {
        t.classList.add('bad');
        return;
      }
      S.pts[i].lat = ll.lat;
      S.pts[i].lon = ll.lon;
      changed(true);
    }
  };
  const favs = () => {
    let f = store.get('mfav', null);
    if (!f) {
      f = [{ ...FPSO }];
      store.set('mfav', f);
    }
    return f;
  };
  const isFav = (p) =>
    favs().some((f) => Math.abs(f.lat - p.lat) < 0.0005 && Math.abs(f.lon - p.lon) < 0.0005);
  function fillPorts() {
    $('#mport').innerHTML =
      '<option value="">+ افزودن از علاقه‌مندی‌ها، بنادر و جزایر</option>' +
      `<optgroup label="★ علاقه‌مندی‌ها">${
        favs()
          .map((p, i) => `<option value="f${i}">${esc(p.n)}</option>`)
          .join('') || '<option disabled>خالی</option>'
      }</optgroup>` +
      `<optgroup label="بنادر و جزایر">${MPORTS.map((p, i) => `<option value="p${i}">${p[0]}</option>`).join('')}</optgroup>`;
  }
  $('#mport').onchange = (e) => {
    const v = e.target.value;
    e.target.value = '';
    if (!v) return;
    const p =
      v[0] === 'f'
        ? favs()[+v.slice(1)]
        : ((a) => a && { n: a[0], lat: a[1], lon: a[2] })(MPORTS[+v.slice(1)]);
    if (!p) return;
    addPt({ n: p.n, lat: p.lat, lon: p.lon });
    drawMap(true);
  };
  $('#mcf').onsubmit = (e) => {
    e.preventDefault();
    const ll = parseLL($('#mcin').value);
    if (!ll) {
      $('#mcin').classList.add('bad');
      return;
    }
    $('#mcin').classList.remove('bad');
    $('#mcin').value = '';
    addPt({ n: 'نقطه‌ی ' + fa(S.pts.length - 1), lat: ll.lat, lon: ll.lon });
    drawMap(true);
  };
  $('#mgps').onclick = () => {
    if (!navigator.geolocation) {
      alert('این مرورگر موقعیت‌یابی ندارد');
      return;
    }
    const b = $('#mgps');
    b.disabled = true;
    b.textContent = 'در حال یافتن...';
    navigator.geolocation.getCurrentPosition(
      (p) => {
        b.disabled = false;
        b.textContent = 'موقعیت من';
        addPt({ n: 'موقعیت من', lat: p.coords.latitude, lon: p.coords.longitude });
        drawMap(true);
      },
      () => {
        b.disabled = false;
        b.textContent = 'موقعیت من';
        alert('دسترسی به موقعیت داده نشد. اجازه‌ی مکان را در مرورگر فعال کنید.');
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };
  $('#mrev').onclick = () => {
    S.pts.reverse();
    changed(true);
  };
  $('#mtap').onclick = (e) => {
    addMode = !addMode;
    e.currentTarget.setAttribute('aria-pressed', addMode);
    e.currentTarget.textContent = addMode
      ? 'لمس نقشه فعال است — نقطه را روی نقشه بزنید'
      : 'افزودن نقطه‌ی میانی با لمس نقشه';
  };
  $('#mspd').onchange = (e) => {
    const v = parseFloat(LATIN(e.target.value));
    if (v > 0 && v < 60) {
      S.speed = v;
      persist();
      recompute();
    } else e.target.value = S.speed;
  };
  const cal = () => store.get('mcal', 'persian');
  function renderDt() {
    const c = cal(),
      p = P(S.start, c),
      yrs = [p.y - 1, p.y, p.y + 1],
      nd = dim(p.y, p.m, c);
    const opt = (v, t, cur) => `<option value="${v}"${v === cur ? ' selected' : ''}>${t}</option>`;
    const mins = [...new Set([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, p.n])].sort(
      (a, b) => a - b,
    );
    $('#mcal').innerHTML = [
      ['persian', 'شمسی'],
      ['gregory', 'میلادی'],
    ]
      .map(([k, n]) => `<button class="chip" aria-pressed="${k === c}" data-c="${k}">${n}</button>`)
      .join('');
    $('#mdt').innerHTML =
      `<select data-f="d" aria-label="روز">${Array.from({ length: nd }, (_, i) => opt(i + 1, fa(i + 1), p.d)).join('')}</select>
      <select data-f="m" aria-label="ماه">${MON[c].map((n, i) => opt(i + 1, n, p.m)).join('')}</select>
      <select data-f="y" aria-label="سال">${yrs.map((y) => opt(y, c === 'persian' ? fa(y) : y, p.y)).join('')}</select>
      <select data-f="h" aria-label="ساعت">${Array.from({ length: 24 }, (_, i) => opt(i, fa(String(i).padStart(2, '0')), p.h)).join('')}</select><b>:</b>
      <select data-f="n" aria-label="دقیقه">${mins.map((v) => opt(v, fa(String(v).padStart(2, '0')), p.n)).join('')}</select>`;
  }
  $('#mcal').onclick = (e) => {
    const b = e.target.closest('[data-c]');
    if (!b) return;
    store.set('mcal', b.dataset.c);
    renderDt();
  };
  $('#mdt').onchange = () => {
    const c = cal(),
      v = {};
    document.querySelectorAll('#mdt [data-f]').forEach((x) => (v[x.dataset.f] = +x.value));
    S.start = toMs(v.y, v.m, Math.min(v.d, dim(v.y, v.m, c)), v.h, v.n, c);
    persist();
    renderDt();
    recompute();
  };
  renderDt();
  $('#mwm').value = S.wm || 'best_match';
  $('#mwd').value = S.wd || 'best_match';
  $('#mwm').onchange = (e) => {
    S.wm = e.target.value;
    persist();
    refetch();
  };
  $('#mwd').onchange = (e) => {
    S.wd = e.target.value;
    persist();
    refetch();
  };
  document.querySelectorAll('[data-l]').forEach(
    (i) =>
      (i.onchange = () => {
        const v = parseFloat(LATIN(i.value));
        if (!(v >= 0)) {
          i.value = S.lim[i.dataset.l][+i.dataset.j];
          return;
        }
        S.lim[i.dataset.l][+i.dataset.j] = v;
        persist();
        recompute();
      }),
  );
  /* مسیرهای ذخیره‌شده */
  const fillSaved = () => {
    const s = saved(),
      ks = Object.keys(s);
    $('#mload').innerHTML =
      '<option value="">مسیرهای ذخیره‌شده' +
      (ks.length ? '' : ' (خالی)') +
      '</option>' +
      ks.map((k) => `<option>${esc(k)}</option>`).join('');
  };
  fillSaved();
  $('#msave').onclick = () => {
    const n = (prompt('نام مسیر؟', S.pts[0].n + ' ← ' + S.pts[S.pts.length - 1].n) || '').trim();
    if (!n) return;
    const s = saved();
    s[n] = { pts: S.pts };
    store.set('mroutes', s);
    fillSaved();
    $('#mload').value = n;
  };
  $('#mload').onchange = (e) => {
    const r = saved()[e.target.value];
    if (!r) return;
    S.pts = JSON.parse(JSON.stringify(r.pts));
    changed(true);
  };
  $('#mdel').onclick = () => {
    const k = $('#mload').value;
    if (!k) return;
    const s = saved();
    delete s[k];
    store.set('mroutes', s);
    fillSaved();
  };
  /* تبادل مسیر با فایل GPX */
  const exportGpx = (share) => {
    const name = ($('#mload').value || S.pts[0].n + ' - ' + S.pts[S.pts.length - 1].n).trim();
    giveFile(
      'AAI_Route_' + safeName(name) + '.gpx',
      'application/gpx+xml',
      routeToGpx(S.pts, name),
      share,
    );
  };
  $('#mgpx').onclick = () => exportGpx(false);
  $('#mgpxs').onclick = () => exportGpx(true);
  $('#mimp').onchange = async (e) => {
    const file = e.target.files[0],
      msg = $('#mgmsg');
    if (!file) return;
    try {
      const r = parseRouteGpx(await file.text(), file.name),
        s = saved();
      /* مسیر ذخیره‌شده‌ی هم‌نام اما متفاوت بازنویسی نمی‌شود */
      let n = r.name;
      for (let i = 2; s[n] && JSON.stringify(s[n].pts) !== JSON.stringify(r.pts); i++)
        n = r.name + ' ' + i;
      s[n] = { pts: r.pts };
      store.set('mroutes', s);
      fillSaved();
      $('#mload').value = n;
      S.pts = JSON.parse(JSON.stringify(r.pts));
      changed(true);
      msg.textContent =
        'مسیر «' +
        n +
        '» با ' +
        fa(r.pts.length) +
        ' نقطه وارد و ذخیره شد.' +
        (r.cut
          ? ' (از ' + fa(r.total) + ' نقطه‌ی فایل ساده شد؛ پیش از حرکت روی نقشه بررسی کنید.)'
          : '');
    } catch (err) {
      msg.textContent = err.message;
    }
    e.target.value = '';
  };
  /* --- دریافت و محاسبه --- */
  async function refetch() {
    const my = ++seq,
      B = buildSamples(S.pts);
    $('#mres').innerHTML =
      '<div class="msg" style="margin-top:16px">در حال دریافت پیش‌بینی مسیر...</div>';
    try {
      const g = await mFetch(B, S.wm || 'best_match', S.wd || 'best_match');
      if (my !== seq) return;
      G = g;
      recompute();
    } catch (err) {
      if (my !== seq) return;
      G = null;
      $('#mres').innerHTML =
        `<div class="msg err" style="margin-top:16px">دریافت پیش‌بینی ناموفق بود (${esc(err.message)}). اینترنت را بررسی و دوباره تلاش کنید.<p><button class="btn" id="mretry">تلاش دوباره</button></p></div>`;
      $('#mretry').onclick = refetch;
    }
  }
  function winEval(G, S0) {
    return evalRoute(G, S.speed, S0, S.lim);
  }
  function recompute() {
    if (!G) return;
    const ev = winEval(G, S.start);
    G.ev = ev;
    const hrs = G.total / S.speed,
      eta = S.start + hrs * 36e5;
    /* پنجره‌ی حرکت: ۷۲ ساعت آینده، هر ۳ ساعت */
    const base = Math.ceil(Date.now() / 36e5) * 36e5,
      wins = [];
    for (let k = 0; k <= 24; k++) {
      const t = base + k * 3 * 36e5,
        e = winEval(G, t);
      wins.push({
        t,
        lv: e.miss ? -1 : e.lv,
        mh: e.maxHs && e.maxHs.hs,
        mg: e.maxGu && e.maxGu.gu,
        miss: e.miss,
      });
    }
    G.wins = wins;
    G.hrs = hrs;
    G.eta = eta;
    const wps = ev.rows.filter((r) => r.wp >= 0).map((r) => ({ nm: r.nm, l: lab(r.wp) }));
    const warns = [];
    G.samples.forEach((s, k) => {
      if (G.snap[k] != null && G.snap[k] > 20)
        warns.push(`${s.wp >= 0 ? esc(S.pts[s.wp].n) : 'مایل ' + m0(s.nm)} (${m0(G.snap[k])} km)`);
    });
    const stc = (l) => (l < 0 ? 'st-1' : 'st' + l);
    const why = [];
    if (ev.maxHs)
      why.push(
        `بیشینه‌ی موج ${m1(ev.maxHs.hs)} متر، مایل ${m0(ev.maxHs.nm)}، ${fT.format(ev.maxHs.t)}`,
      );
    if (ev.maxGu)
      why.push(
        `بیشینه‌ی تندباد ${m0(ev.maxGu.gu)} گره، مایل ${m0(ev.maxGu.nm)}، ${fT.format(ev.maxGu.t)}`,
      );
    if (ev.maxWs) why.push(`بیشینه‌ی باد پایدار ${m0(ev.maxWs.ws)} گره`);
    $('#mres').innerHTML = `
      ${G.fbm || G.fbw ? `<p class="mwarn" style="margin-top:14px">مدل ${G.fbm ? 'موج' : ''}${G.fbm && G.fbw ? ' و ' : ''}${G.fbw ? 'باد' : ''} انتخابی پاسخ نداد؛ از حالت خودکار استفاده شد.</p>` : ''}
      <div class="mcard ${stc(ev.miss && ev.lv < 2 ? -1 : ev.lv)}">
        <div class="mtop"><span class="mst">${ev.lv < 0 || (ev.miss && ev.lv < 2) ? 'داده‌ی ناقص' : LVN[ev.lv]}</span><span class="mmeta">${fT.format(S.start)} ← ${fT.format(eta)}</span></div>
        <div class="mgrid"><div><b>${fa(G.total.toFixed(1))}</b><small>مایل دریایی</small></div><div><b>${hm(hrs)}</b><small>مدت (ساعت:دقیقه)</small></div><div><b>${m1(ev.maxHs && ev.maxHs.hs)}</b><small>بیشینه موج (m)</small></div><div><b>${m0(ev.maxGu && ev.maxGu.gu)}</b><small>بیشینه تندباد (kn)</small></div></div>
        <ul class="mwhy">${why.map((w) => `<li>${w}</li>`).join('')}</ul>
        ${ev.miss ? '<p class="mwarn">برای بخشی از مسیر یا زمان، داده‌ای در دسترس نیست (خارج از افق ۷ تا ۸ روزه‌ی مدل یا نقطه‌ی روی خشکی).</p>' : ''}
      </div>
      <h3 class="mh">بهترین زمان حرکت (هر ۳ ساعت، ۷۲ ساعت آینده)</h3>
      <div class="wrow" id="mwin">${wins.map((w) => `<button class="wch ${stc(w.lv)}" data-t="${w.t}" aria-pressed="${w.t === S.start}"><b>${fT.format(w.t)}</b><span>${w.lv < 0 ? '—' : LVN[w.lv]}</span><small>${w.mh == null ? '' : m1(w.mh) + ' m • ' + m0(w.mg) + ' kn'}</small></button>`).join('')}</div>
      <h3 class="mh">موج در طول مسیر</h3>
      <div class="lg"><span><i style="background:var(--accent)"></i>ارتفاع موج (m)</span><span><i style="background:#9334e6"></i>swell (m)</span></div>
      ${chartSvg(
        ev.rows,
        G.total,
        [
          { k: 'hs', c: 'var(--accent)' },
          { k: 'sw', c: '#9334e6', dash: 1 },
        ],
        S.lim.hs,
        'نمودار موج',
        wps,
      )}
      <h3 class="mh">باد و تندباد در طول مسیر</h3>
      <div class="lg"><span><i style="background:#188038"></i>باد (kn)</span><span><i style="background:#e37400"></i>تندباد (kn)</span></div>
      ${chartSvg(
        ev.rows,
        G.total,
        [
          { k: 'ws', c: '#188038' },
          { k: 'gu', c: '#e37400', dash: 1 },
        ],
        S.lim.gu,
        'نمودار باد',
        wps,
      )}
      <h3 class="mh">جدول مسیر</h3>
      <div class="tw"><table class="mtb"><tr><th class="sticky">مایل<small>نقطه</small></th><th>زمان<small>رسیدن</small></th><th>باد<small>kn</small></th><th>تندباد<small>kn</small></th><th>موج<small>m</small></th><th>دوره<small>s</small></th><th>swell<small>m</small></th><th>جریان<small>kn</small></th></tr>
      ${ev.rows.map((r, k) => `<tr class="${stc(r.lv)}"><th class="sticky">${m0(r.nm)}${r.wp >= 0 ? `<small>${lab(r.wp)} ${esc(S.pts[r.wp].n)}</small>` : ''}${G.snap[k] != null && G.snap[k] > 20 ? '<small class="mw">⚠ دور از دریا</small>' : ''}</th><td>${fT.format(r.t)}</td><td>${m0(r.ws)} <small>${dir8(r.ad)}</small></td><td>${m0(r.gu)}</td><td>${m1(r.hs)} <small>${dir8(r.wdir)}</small></td><td>${m0(r.tp)}</td><td>${m1(r.sw)}</td><td>${r.cu == null ? '—' : m1(r.cu) + ' <small>' + dir8(r.cd) + '</small>'}</td></tr>`).join('')}</table></div>
      ${warns.length ? `<div class="note">⚠ نقاط زیر بیش از ۲۰ کیلومتر از نزدیک‌ترین سلول دریایی مدل فاصله دارند (احتمالاً روی خشکی یا خارج از پوشش): ${warns.join('، ')}. مقدار آن‌ها از نزدیک‌ترین سلول دریایی گرفته شده و قابل اتکا نیست. نقطه‌ی میانی بگذارید تا مسیر دور خشکی بگذرد.</div>` : ''}
      <div class="note">این ابزار برای برنامه‌ریزی و غربالگری است، نه تصمیم نهایی ناوبری. مسیر بین نقاط خط مستقیم فرض می‌شود و خشکی و جزیره را خودتان باید با نقاط میانی دور بزنید. داده‌ی مدل (Open-Meteo: موج و باد) در نزدیکی ساحل و بندر کم‌دقت‌تر است و جزر و مد در آن نیست. برای تصمیم حرکت، پیش‌بینی رسمی دریایی و دستور ناخدا یا مسئول ایمنی معتبر است. زمان‌ها به وقت دستگاه شما نمایش داده می‌شوند.</div>
      <div class="foot">Marine &amp; weather data by Open-Meteo.com</div>`;
    $('#mwin').onclick = (e) => {
      const b = e.target.closest('[data-t]');
      if (!b) return;
      S.start = +b.dataset.t;
      persist();
      renderDt();
      recompute();
    };
    planner.sync();
    drawMap(first);
    first = false;
  }
  $('#mcb').onclick = async () => {
    const p = S.pts[+$('#mcp').value || 0],
      box = $('#mcr');
    box.innerHTML = '<div class="msg" style="margin-top:12px">در حال دریافت از مدل‌ها...</div>';
    const { wv, wd } = await cmpModels(p, S.start, 48);
    const rowW = WAVEM.map((m, i) => [m[1], wv[i] && wv[i].wave_height]),
      rowD = MODELS.map((m, i) => [
        m[1],
        wd[i] && wd[i].wind_speed_10m,
        wd[i] && wd[i].wind_gusts_10m,
      ]);
    const rel = (a) => {
      const v = a.filter((x) => x != null);
      if (v.length < 2) return null;
      const mx = Math.max(...v),
        mn = Math.min(...v),
        av = v.reduce((x, y) => x + y, 0) / v.length;
      return { d: mx - mn, r: av ? (mx - mn) / av : 0 };
    };
    const rw = rel(rowW.map((r) => r[1] && r[1].mx)),
      rg = rel(rowD.map((r) => r[2] && r[2].mx));
    const conf = (r, u) =>
      r == null
        ? ''
        : r.r > 0.35
          ? `<span class="mwarn">اختلاف زیاد (${m1(r.d)} ${u}) → عدم قطعیت بالا</span>`
          : r.r > 0.15
            ? `اختلاف متوسط (${m1(r.d)} ${u})`
            : `اختلاف کم (${m1(r.d)} ${u}) → اطمینان بهتر`;
    LCMP = {
      name: p.n,
      rowW,
      rowD,
      cw: conf(rw, 'm').replace(/<[^>]+>/g, ''),
      cg: conf(rg, 'kn').replace(/<[^>]+>/g, ''),
    };
    box.innerHTML = `<div class="tw" style="margin-top:10px"><table><tr><th class="sticky">مدل موج</th><th>بیشینه (m)</th><th>میانگین (m)</th></tr>${rowW.map((r) => `<tr><th class="sticky">${r[0]}</th><td>${r[1] ? m1(r[1].mx) : '—'}</td><td>${r[1] ? m1(r[1].av) : '—'}</td></tr>`).join('')}</table></div><p class="muted">${conf(rw, 'm')}</p>
    <div class="tw"><table><tr><th class="sticky">مدل باد</th><th>بیشینه باد (kn)</th><th>بیشینه تندباد (kn)</th></tr>${rowD.map((r) => `<tr><th class="sticky">${esc(r[0])}</th><td>${r[1] ? m0(r[1].mx) : '—'}</td><td>${r[2] ? m0(r[2].mx) : '—'}</td></tr>`).join('')}</table></div><p class="muted">${conf(rg, 'kn')}</p>
    <div class="note">بدون مقایسه با مشاهده‌ی واقعی (ثبت دستی موج و باد در سفر) نمی‌توان گفت کدام مدل برای این نقطه دقیق‌تر است. این جدول فقط میزان توافق مدل‌ها را نشان می‌دهد.</div>`;
  };
  fillPorts();
  ptsHtml();
  refetch();
}
