import { $, esc, fa, store } from '../core/dom.js';
import { rad } from '../marine/route.js';
import { flagG, flagIcon, setReporter } from '../report/format.js';
import {
  FLAGC,
  MAPINV,
  flagLegendHtml,
  nearestIdx,
  pctl,
  rpTrack,
  rpTrails,
  trackCharts,
  trackMap,
  trackStats,
} from '../report/trail.js';
import { rpOpen } from '../report/ui.js';
import { folStart, folStop, pointAt } from './follow.js';
import { giveFile, parseGpx, safeName, toCsv, toGpx } from './gpx.js';
import { lfTrack } from './map.js';
import { bindMobButton, mobButton, mobScreen } from './mob.js';
import { setVoice, voiceOn, voiceProblem } from './voice.js';
import { recDur, recMark, recPause, recStart, recStop, snap } from './record.js';
import { KINDS, MARKS, TR, dbAll, dbDel, dbPut, fDT, fdist, fdur, fspd, memOnly } from './store.js';

/* ---------- صفحه‌ها ---------- */
export function trail() {
  const root = $('#view');
  root.onclick = null;
  let scr = TR.rec ? 'rec' : TR.fol ? 'fol' : 'home',
    CURT = null,
    HOMELIST = [];
  setReporter(() => {
    if (scr === 'det' && CURT) return rpTrack(CURT);
    if (scr === 'rec' && TR.rec) return rpTrack(snap(TR.rec), { live: true });
    if (scr === 'fol' && TR.fol) return rpTrack(TR.fol.track);
    return rpTrails(HOMELIST);
  });
  const U = (k) => KINDS[k] || KINDS.walk;
  const kindOpts = Object.entries(KINDS)
    .map(([k, v]) => `<option value="${k}">${v.n}</option>`)
    .join('');
  const note =
    '<div class="note">این ابزار کمکی است. در دریا جایگزین رادار، AIS، نقشه‌ی رسمی و دیده‌بان نیست و مسئولیت ناوبری با ناخدا است. در جنگل، زیر درختان انبوه خطای GPS ممکن است ۱۰ تا ۳۰ متر باشد. صفحه باید روشن و برنامه باز بماند.</div>';
  const mkSheet = () =>
    `<div class="mks" id="mks" hidden><div class="chips">${MARKS.map(([k, n], i) => `<button class="chip" aria-pressed="${i === 0}" data-mk="${k}">${n}</button>`).join('')}</div><input type="text" id="mkn" placeholder="یادداشت (اختیاری)"><div class="mtools"><button class="btn" id="mks-ok">ثبت نقطه</button><button class="btn" id="mks-x">لغو</button></div></div>`;
  function bindMarks() {
    let type = 'hazard';
    $('#mkb').onclick = () => {
      $('#mks').hidden = !$('#mks').hidden;
    };
    $('#mks').onclick = (e) => {
      const b = e.target.closest('[data-mk]');
      if (!b) return;
      type = b.dataset.mk;
      document
        .querySelectorAll('[data-mk]')
        .forEach((x) => x.setAttribute('aria-pressed', x === b));
    };
    $('#mks-x').onclick = () => {
      $('#mks').hidden = true;
    };
    $('#mks-ok').onclick = async () => {
      if (await recMark(type, $('#mkn').value.trim())) {
        $('#mkn').value = '';
        $('#mks').hidden = true;
        TR.ui && TR.ui();
      }
    };
  }
  async function home() {
    scr = 'home';
    TR.ui = null;
    const all = await dbAll(),
      list = all.filter((t) => !t.live).sort((a, b) => b.t0 - a.t0);
    HOMELIST = list;
    let orphan = null;
    try {
      const id = localStorage.getItem('aai:trail:active');
      if (id && !TR.rec) orphan = all.find((t) => t.id === id);
    } catch (e) {}
    root.innerHTML = `<h1>AAI Breadcrumbs <small class="fa-sub">ردپا</small></h1>
      <p class="lead">یک بار مسیر را در هوای خوب ضبط کنید؛ بعداً در مه، شب یا جنگل همان ردپا را دنبال کنید.</p>
      ${mobButton()}
      ${orphan ? `<div class="msg" id="orph">یک ضبط نیمه‌تمام پیدا شد: «${esc(orphan.name)}». <div class="mtools"><button class="btn" id="o-keep">ذخیره‌ی آن</button><button class="btn" id="o-del">حذف</button></div></div>` : ''}
      <div class="trbox"><div class="label">ضبط مسیر جدید</div>
        <div class="mtools"><select id="nk" aria-label="نوع">${kindOpts}</select></div>
        <input type="text" id="nn" placeholder="نام مسیر (اختیاری)" aria-label="نام مسیر">
        <div class="mtools"><button class="btn big" id="go">● شروع ضبط</button><label class="btn" for="imp">ورود فایل GPX</label><input type="file" id="imp" accept=".gpx,application/gpx+xml,text/xml,application/xml" hidden></div>
      </div>
      <div class="label">مسیرهای ذخیره‌شده</div>
      <div id="tl">${
        list.length
          ? list
              .map(
                (
                  t,
                ) => `<div class="trc" data-id="${t.id}"><div class="trh"><strong>${esc(t.name)}</strong><span class="chip-s">${U(t.kind).n}</span></div>
        <div class="trm">${fDT.format(t.t0)} • ${fdist(t.dist, U(t.kind).u)} • ${fdur(t.dur)}${t.marks.length ? ' • ' + fa(t.marks.length) + ' نقطه' : ''}</div>
        <div class="mtools"><button class="btn" data-a="fol">دنبال‌کردن ردپا</button><button class="btn" data-a="rev">برعکس</button><button class="btn" data-a="det">جزئیات</button></div></div>`,
              )
              .join('')
          : '<div class="msg">هنوز مسیری ذخیره نشده است.</div>'
      }</div>
      ${memOnly ? '<div class="note">⚠ حافظه‌ی دائمی مرورگر در دسترس نیست؛ مسیرها فقط تا بستن برنامه می‌مانند. خروجی GPX بگیرید.</div>' : ''}${note}`;
    bindMobButton(root, trail);
    $('#go').onclick = () => {
      recStart($('#nk').value, $('#nn').value.trim());
      recScr();
    };
    $('#imp').onchange = async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        const t = parseGpx(await f.text(), f.name);
        await dbPut(t);
        home();
      } catch (err) {
        alert(err.message);
      }
    };
    if (orphan) {
      $('#o-keep').onclick = async () => {
        orphan.live = false;
        orphan.t1 =
          orphan.t1 || (orphan.pts.length ? orphan.pts[orphan.pts.length - 1][2] : Date.now());
        await dbPut(orphan);
        try {
          localStorage.removeItem('aai:trail:active');
        } catch (e) {}
        home();
      };
      $('#o-del').onclick = async () => {
        await dbDel(orphan.id);
        try {
          localStorage.removeItem('aai:trail:active');
        } catch (e) {}
        home();
      };
    }
    $('#tl').onclick = async (e) => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      const id = b.closest('.trc').dataset.id,
        t = list.find((x) => x.id === id);
      if (b.dataset.a === 'det') detail(t);
      else {
        if (t.pts.length < 2) {
          alert('این مسیر نقطه‌ی کافی ندارد.');
          return;
        }
        folStart(t, b.dataset.a === 'rev');
        folScr();
      }
    };
  }
  /* ضبط */
  function recScr() {
    scr = 'rec';
    const r = TR.rec;
    if (!r) {
      home();
      return;
    }
    const K = KINDS[r.kind];
    root.innerHTML = `${mobButton()}<h1>در حال ضبط</h1><p class="lead">${esc(r.name)} • ${K.n}</p>
      <div class="rbig" id="rt">۰:۰۰:۰۰</div>
      <div class="mgrid" id="rg"></div>
      <div id="rmap"></div>
      <div class="mtools"><button class="btn" id="mkb">📍 ثبت نقطه</button><button class="btn" id="rp">مکث</button><button class="btn stop" id="rs">■ پایان</button></div>
      ${mkSheet()}<div id="rerr" class="mwarn"></div>${note}`;
    bindMarks();
    bindMobButton(root, trail);
    $('#rp').onclick = () => {
      recPause();
      paint();
    };
    $('#rs').onclick = async () => {
      if (!confirm('ضبط پایان یابد و ذخیره شود؟')) return;
      const s = await recStop();
      TR.ui = null;
      if (s && s.pts.length > 1) detail(s);
      else {
        alert('نقطه‌ی کافی ثبت نشد و مسیر ذخیره نشد.');
        if (s) await dbDel(s.id);
        home();
      }
    };
    function paint() {
      if (!$('#rt')) {
        TR.ui = null;
        return;
      }
      const r = TR.rec;
      if (!r) return;
      const f = TR.fix;
      $('#rt').textContent = fdur(recDur(r));
      $('#rp').textContent = r.paused ? 'ادامه' : 'مکث';
      $('#rg').innerHTML =
        `<div><b>${fdist(r.dist, K.u)}</b><small>مسافت</small></div><div><b>${fspd(f && f.spd, K.sp)}</b><small>سرعت</small></div><div><b>${fspd(recDur(r) > 0 ? r.dist / recDur(r) : 0, K.sp)}</b><small>میانگین</small></div><div><b>${fspd(r.max, K.sp)}</b><small>بیشینه</small></div><div><b>${fa(r.pts.length)}</b><small>نقطه</small></div><div><b>${f ? fa(Math.round(f.acc)) + ' m' : '—'}</b><small>دقت GPS</small></div>`;
      $('#rerr').textContent =
        TR.err || (r.paused ? 'مکث شده — موقعیت ثبت نمی‌شود' : !f ? 'در انتظار سیگنال GPS...' : '');
      if (r.pts.length > 1 && Date.now() - (r._mp || 0) > 2500) {
        r._mp = Date.now();
        const tt = { pts: r.pts, marks: r.marks, kind: r.kind };
        $('#rmap').innerHTML = trackMap(tt, trackStats(tt), {
          w: 420,
          h: 340,
          live: f ? { lat: f.lat, lon: f.lon, acc: f.acc, hdg: TR.hdg } : null,
        });
      }
    }
    TR.ui = paint;
    paint();
    const iv = setInterval(() => {
      if (!$('#rt') || scr !== 'rec') {
        clearInterval(iv);
        return;
      }
      $('#rt').textContent = fdur(recDur(TR.rec || { durAcc: 0, paused: true }));
    }, 1000);
  }
  /* دنبال‌کردن */
  function folScr() {
    scr = 'fol';
    const F = TR.fol;
    if (!F) {
      home();
      return;
    }
    const u = F.K.u,
      sp = F.K.sp;
    root.innerHTML = `<div class="fol" id="fol">${mobButton()}<div class="fban" id="fb">در انتظار GPS...</div>
      <div class="fstage"><svg id="fsvg" viewBox="0 0 300 380" aria-label="نمای راهرو"></svg><div class="farrow" id="far"></div></div>
      <div class="mgrid" id="fg"></div>
      <div class="mtools"><button class="btn" id="mkb">📍 نقطه</button><button class="btn" id="f-lm">− حد</button><button class="btn" id="f-lp">+ حد</button><button class="btn" id="f-mu">🔔</button><button class="btn" id="f-nt">🌙</button></div>
      ${mkSheet()}
      <div class="mtools"><button class="btn" id="f-rv">برعکس‌کردن مسیر</button><button class="btn stop" id="f-st">■ توقف</button></div>
      <div class="mtools"><button class="btn" id="f-vo"></button></div><p class="muted" id="flim"></p>${note}</div>`;
    bindMarks();
    bindMobButton(root, trail);
    const setLim = (d) => {
      const step = u === 'nm' ? 46 : 10;
      F.lim = Math.max(step, F.lim + d * step);
      try {
        localStorage.setItem('aai:trail:lim:' + F.track.kind, F.lim);
      } catch (e) {}
      paint();
    };
    $('#f-lm').onclick = () => setLim(-1);
    $('#f-lp').onclick = () => setLim(1);
    $('#f-mu').onclick = () => {
      F.mute = !F.mute;
      $('#f-mu').textContent = F.mute ? '🔕' : '🔔';
    };
    const voiceLabel = () => {
      $('#f-vo').textContent = voiceOn() ? '🗣️ هشدار صوتی روشن' : '🔇 هشدار صوتی خاموش';
    };
    $('#f-vo').onclick = () => {
      setVoice(!voiceOn());
      voiceLabel();
      paint();
    };
    voiceLabel();
    $('#f-nt').onclick = () => {
      F.night = !F.night;
      $('#fol').classList.toggle('night', F.night);
    };
    $('#f-rv').onclick = () => {
      const t = F.track,
        r = !F.rev;
      folStart(t, r);
      folScr();
    };
    $('#f-st').onclick = () => {
      folStop();
      TR.ui = null;
      home();
    };
    function paint() {
      const F = TR.fol;
      if (!F || !$('#fsvg')) {
        TR.ui = null;
        return;
      }
      const f = TR.fix,
        ban = $('#fb');
      $('#flim').textContent =
        (voiceOn() && voiceProblem() ? voiceProblem() + ' ' : '') +
        'حد انحراف: ' +
        fdist(F.lim, u) +
        ' • سرعت‌ها ' +
        (sp === 'kn' ? 'به گره' : 'به km/h') +
        (TR.hdg == null ? ' • جهت هنوز معلوم نیست؛ نقشه شمال‌بالا است. کمی حرکت کنید.' : '');
      if (!f || F.x == null) {
        ban.className = 'fban';
        ban.textContent = TR.err || 'در انتظار سیگنال GPS...';
        return;
      }
      const a = Math.abs(F.xt),
        side = F.xt > 0 ? 'راست' : 'چپ',
        st = a > F.lim ? 2 : a > F.lim * 0.5 ? 1 : 0;
      ban.className = 'fban st' + st;
      ban.textContent = F.arrived
        ? 'به مقصد رسیدید'
        : st === 2
          ? 'از مسیر دور شده‌اید — ' + fdist(a, u) + ' سمت ' + side
          : st === 1
            ? 'کم‌کم از مسیر دور می‌شوید — ' + fdist(a, u) + ' سمت ' + side
            : 'روی مسیرید — ' + fdist(a, u) + ' سمت ' + side;
      /* نمای راهرو */
      const hd = TR.hdg,
        th = hd == null ? 0 : rad(hd),
        c = Math.cos(th),
        s = Math.sin(th);
      const Rv = Math.max(F.lim * 5, u === 'nm' ? 600 : 80),
        sc = 150 / Rv,
        X0 = 150,
        Y0 = 300;
      const tx = (px, py) => {
        const dx = px - F.x,
          dy = py - F.y;
        return [X0 + (dx * c - dy * s) * sc, Y0 - (dx * s + dy * c) * sc];
      };
      const lo = F.s - Rv * 2.2,
        hi = F.s + Rv * 3;
      let pts = '',
        pp = '';
      for (let i = 0; i < F.xy.length; i++) {
        if (F.cum[i] < lo || F.cum[i] > hi) continue;
        const [px, py] = tx(F.xy[i][0], F.xy[i][1]);
        pts += (pts ? 'L' : 'M') + px.toFixed(1) + ' ' + py.toFixed(1) + ' ';
        if (F.cum[i] <= F.s) pp += (pp ? 'L' : 'M') + px.toFixed(1) + ' ' + py.toFixed(1) + ' ';
      }
      let g = `<path d="${pts}" fill="none" stroke="#188038" stroke-opacity=".16" stroke-width="${Math.max(4, F.lim * 2 * sc).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${pts}" fill="none" stroke="var(--accent)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
      if (pp)
        g += `<path d="${pp}" fill="none" stroke="#9aa0a6" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
      F.marks.forEach((m, ii) => {
        if (m.s < lo || m.s > hi) return;
        const [px, py] = tx((m.lon - F.o[1]) * F.k, (m.lat - F.o[0]) * 110540);
        g +=
          flagG(px, py, fa(ii + 1), FLAGC[m.type] || FLAGC.other, { h: 26, w: 24, fs: 9 }) +
          (m.note
            ? `<text x="${(px + 28).toFixed(1)}" y="${(py - 14).toFixed(1)}" font-size="10" fill="var(--ink)" stroke="var(--card)" stroke-width="3" paint-order="stroke">${esc(m.note.slice(0, 18))}</text>`
            : '');
      });
      const [ex, ey] = tx(F.xy[F.xy.length - 1][0], F.xy[F.xy.length - 1][1]);
      if (F.total - F.s < hi - F.s)
        g += `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="7" fill="#d93025" stroke="#fff" stroke-width="2"/>`;
      g += `<path d="M150 ${Y0 - 14} L160 ${Y0 + 10} L150 ${Y0 + 4} L140 ${Y0 + 10} Z" fill="${st === 2 ? '#d93025' : st === 1 ? '#e37400' : '#1a73e8'}" stroke="#fff" stroke-width="2"/>`;
      g += `<g transform="translate(270 34) rotate(${hd == null ? 0 : -hd})"><path d="M0 -16 L7 6 L0 2 L-7 6 Z" fill="#d93025"/><text y="20" font-size="10" text-anchor="middle" fill="var(--muted)">N</text></g>`;
      $('#fsvg').innerHTML = g;
      /* فلش به نقطه‌ی جلو */
      const la = Math.max(F.lim * 0.8, (F.spdAvg || 0) * 10, 20),
        tg = pointAt(F, F.s + la),
        brg = ((Math.atan2(tg[0] - F.x, tg[1] - F.y) * 180) / Math.PI + 360) % 360,
        rel = hd == null ? brg : ((brg - hd + 540) % 360) - 180;
      $('#far').innerHTML =
        `<svg viewBox="-20 -20 40 40" width="46" height="46"><g transform="rotate(${rel})"><path d="M0 -16 L10 12 L0 6 L-10 12 Z" fill="var(--accent)"/></g></svg><small>${hd == null ? fa(Math.round(brg)) + '°' : Math.abs(rel) < 8 ? 'مستقیم' : fa(Math.round(Math.abs(rel))) + '° به ' + (rel > 0 ? 'راست' : 'چپ')}</small>`;
      const rem = F.total - F.s,
        v = F.spdAvg || (f.spd > 0 ? f.spd : null),
        nxt = F.marks.find((m) => m.s > F.s + 3);
      $('#fg').innerHTML =
        `<div><b>${fdist(rem, u)}</b><small>باقی‌مانده</small></div><div><b>${v && v > 0.3 ? fdur(rem / v) : '—'}</b><small>زمان تخمینی</small></div><div><b>${fspd(f.spd, sp)}</b><small>سرعت</small></div><div><b>${nxt ? fdist(nxt.s - F.s, u) : '—'}</b><small>${nxt ? esc((MARKS.find((z) => z[0] === nxt.type) || MARKS[5])[1].split(' ')[0] + ' ' + (nxt.note || '')).slice(0, 14) : 'نقطه‌ی بعد'}</small></div>`;
    }
    TR.ui = paint;
    paint();
  }
  /* جزئیات */
  async function detail(t0) {
    scr = 'det';
    TR.ui = null;
    const t = t0;
    CURT = t;
    if (!t.marks) t.marks = [];
    const K = U(t.kind),
      sp = K.sp,
      uu = K.u === 'nm' ? 1852 : 1000,
      ul = K.u === 'nm' ? 'nm' : 'km';
    if (!t.pts || t.pts.length < 2) {
      root.innerHTML = `<h1>${esc(t.name)}</h1><div class="msg">این مسیر نقطه‌ی کافی ندارد.</div><div class="mtools"><button class="btn stop" id="d-del">حذف</button><button class="btn" id="d-back">بازگشت</button></div>`;
      $('#d-back').onclick = () => home();
      $('#d-del').onclick = async () => {
        await dbDel(t.id);
        home();
      };
      return;
    }
    let S = trackStats(t),
      mode = store.get('tmap', 'svg'),
      lf = null,
      hl = 0,
      addMode = false,
      addType = 'hazard';
    root.innerHTML = `<h1>${esc(t.name)}</h1><p class="lead">${K.n} • ${fDT.format(t.t0)}</p>
      <div class="mcard st0"><div class="mgrid"><div><b>${fdist(t.dist || S.total, K.u)}</b><small>مسافت</small></div><div><b>${fdur(t.dur || S.durRec)}</b><small>مدت</small></div><div><b>${fspd((t.dist || S.total) / Math.max(1, t.mov || S.mov), sp)}</b><small>میانگین در حرکت</small></div><div><b>${fspd(t.max || pctl(S.vs, 1) || 0, sp)}</b><small>بیشینه‌ی سرعت</small></div>${S.ad ? `<div><b>${fa(Math.round(S.ad.up))} m</b><small>صعود</small></div><div><b>${fa(Math.round(S.ad.dn))} m</b><small>نزول</small></div>` : ''}</div></div>
      <div class="label">نقشه (رنگ مسیر = سرعت: آبی کند، قرمز تند)</div>
      <div class="chips" id="dmode"></div>
      <div id="dmap" dir="ltr"></div>
      <p class="muted" id="dtick"></p>
      <div class="fkeys" id="dkeys"></div>
      <div class="mtools"><button class="chip" id="dadd" aria-pressed="false">🚩 افزودن پرچم با لمس نقشه</button><select id="dtype" aria-label="نوع پرچم">${MARKS.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></div>
      <h3 class="mh">پرچم‌ها <small class="fa-sub" id="dfc"></small></h3>
      <div id="dfl"></div>
      <div id="dch"></div>
      <div class="label">نام و یادداشت</div><input type="text" id="dn" value="${esc(t.name)}" aria-label="نام"><textarea id="dnote" rows="3" placeholder="یادداشت آزاد (هوا، وسیله، توضیح)">${esc(t.note || '')}</textarea>
      <div class="mtools"><button class="btn primary rbtn" id="d-rep">📄 گزارش این مسیر</button><button class="btn" data-x="gpx">ذخیره GPX</button><button class="btn" data-x="gpxs">ارسال GPX</button><button class="btn" data-x="csv">CSV</button></div>
      <div class="mtools"><button class="btn" id="d-fol">دنبال‌کردن ردپا</button><button class="btn stop" id="d-del">حذف</button><button class="btn" id="d-back">بازگشت</button></div>`;
    const persist = () => dbPut(t);
    function hlFlag(n, scroll) {
      hl = n;
      root
        .querySelectorAll('[data-k]')
        .forEach((x) => x.classList.toggle('hl', +x.dataset.k === n));
      const row = $('#dfl [data-k="' + n + '"]');
      if (row && scroll) row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    function paintModes() {
      $('#dmode').innerHTML = [
        ['svg', 'طرح ساده (بدون اینترنت)'],
        ['lf', 'نقشه‌ی زمینه (آنلاین)'],
      ]
        .map(
          ([k, n]) =>
            `<button class="chip" aria-pressed="${k === mode}" data-m="${k}">${n}</button>`,
        )
        .join('');
    }
    async function paintMap() {
      const el = $('#dmap');
      if (!el) return;
      if (lf) {
        lf.destroy();
        lf = null;
      }
      $('#dkeys').innerHTML = S.fl.length ? flagLegendHtml(S) : '';
      if (mode === 'lf') {
        el.className = 'lmap';
        el.innerHTML =
          '<div class="msg" style="border-radius:0;height:100%;display:grid;place-items:center">در حال بارگذاری نقشه...</div>';
        $('#dtick').textContent = '';
        try {
          el.innerHTML = '';
          lf = await lfTrack(el, t, S, (n) => hlFlag(n, true));
          lf.map.on('click', (e) => {
            if (addMode) addFlagAt(e.latlng.lat, e.latlng.lng);
          });
        } catch (err) {
          mode = 'svg';
          store.set('tmap', 'svg');
          paintModes();
          el.className = '';
          el.innerHTML = '';
          const w = document.createElement('div');
          w.className = 'msg';
          w.textContent =
            'نقشه‌ی زمینه بارگذاری نشد (به اینترنت نیاز دارد). طرح ساده نمایش داده شد.';
          el.before(w);
          setTimeout(() => w.remove(), 6000);
          paintMap();
        }
        return;
      }
      el.className = '';
      const mo = { keepInv: 1, hl };
      el.innerHTML = trackMap(t, S, mo);
      $('#dtick').textContent = mo._tick
        ? 'نشانه‌های مسافت: ' + mo._tick + ' • برای دیدن جزئیات روی هر پرچم بزنید.'
        : '';
    }
    function paintFlags() {
      $('#dfc').textContent = S.fl.length ? fa(S.fl.length) + ' پرچم' : '';
      $('#dfl').innerHTML = S.fl.length
        ? S.fl
            .map(
              (f) =>
                `<div class="flr${hl === f.n ? ' hl' : ''}" data-k="${f.n}" data-ix="${f.ix}"><span class="fi">${flagIcon(fa(f.n), f.col, 30)}</span><div class="fb"><div class="fbr"><select data-f="type" aria-label="نوع">${MARKS.map(([k, n]) => `<option value="${k}"${k === f.type ? ' selected' : ''}>${n}</option>`).join('')}</select><button class="btn stop fx" data-a="del" aria-label="حذف پرچم ${fa(f.n)}">✕</button></div><input type="text" data-f="note" value="${esc(f.note || '')}" placeholder="یادداشت" aria-label="یادداشت پرچم ${fa(f.n)}"><small>${fa((f.cum / uu).toFixed(f.cum / uu < 10 ? 2 : 1))} ${ul} از شروع • ${fdur(f.tt)} • ${fa(f.lat.toFixed(5))}، ${fa(f.lon.toFixed(5))}${f.off > 25 ? ' • ' + fa(Math.round(f.off)) + ' m از مسیر' : ''}</small></div></div>`,
            )
            .join('')
        : '<div class="msg">هنوز پرچمی ثبت نشده. هنگام ضبط با «📍 ثبت نقطه» یا همین‌جا با «افزودن پرچم با لمس نقشه» پرچم بگذارید.</div>';
    }
    function paintCharts() {
      $('#dch').innerHTML =
        trackCharts(t, S, 704)
          .map(
            (c) =>
              `<h3 class="mh">${c.title}</h3>${c.svg.replace('class="ch"', 'class="ch mchart"')}`,
          )
          .join('') +
        (S.fl.length
          ? '<p class="muted">پرچم‌ها روی نمودارها در همان فاصله‌ی خودشان دیده می‌شوند.</p>'
          : '');
    }
    function refresh() {
      S = trackStats(t);
      paintMap();
      paintFlags();
      paintCharts();
    }
    function addFlagAt(lat, lon) {
      const note = prompt('یادداشت پرچم (اختیاری):', '');
      if (note === null) return;
      t.marks.push({
        lat: +lat.toFixed(6),
        lon: +lon.toFixed(6),
        t: Date.now(),
        type: addType,
        note: (note || '').trim(),
        i: nearestIdx(t.pts, lat, lon),
        imp: 1,
      });
      persist();
      refresh();
    }
    paintModes();
    paintMap();
    paintFlags();
    paintCharts();
    $('#dmode').onclick = (e) => {
      const b = e.target.closest('[data-m]');
      if (!b || b.dataset.m === mode) return;
      mode = b.dataset.m;
      store.set('tmap', mode);
      paintModes();
      paintMap();
    };
    $('#dtype').onchange = (e) => {
      addType = e.target.value;
    };
    $('#dadd').onclick = (e) => {
      addMode = !addMode;
      e.currentTarget.setAttribute('aria-pressed', addMode);
      e.currentTarget.textContent = addMode
        ? 'لمس نقشه فعال است — محل پرچم را لمس کنید'
        : '🚩 افزودن پرچم با لمس نقشه';
      $('#dmap').style.cursor = addMode ? 'crosshair' : '';
    };
    $('#dmap').onclick = (e) => {
      if (mode !== 'svg') return;
      const g = e.target.closest('.fl');
      if (g && g.dataset.k) {
        hlFlag(+g.dataset.k, true);
        return;
      }
      if (!addMode || !MAPINV) return;
      const svg = $('#dmap svg');
      if (!svg) return;
      const pt = svg.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const q = pt.matrixTransform(svg.getScreenCTM().inverse()),
        ll = MAPINV(q.x, q.y);
      addFlagAt(ll.lat, ll.lon);
    };
    $('#dmap').onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const g = e.target.closest && e.target.closest('.fl');
        if (g && g.dataset.k) {
          e.preventDefault();
          hlFlag(+g.dataset.k, true);
        }
      }
    };
    $('#dfl').onclick = (e) => {
      const row = e.target.closest('.flr');
      if (!row) return;
      const b = e.target.closest('[data-a]');
      if (b && b.dataset.a === 'del') {
        if (!confirm('این پرچم حذف شود؟')) return;
        t.marks.splice(+row.dataset.ix, 1);
        persist();
        hl = 0;
        refresh();
        return;
      }
      if (!e.target.closest('select,input')) hlFlag(+row.dataset.k, false);
    };
    $('#dfl').onchange = (e) => {
      const row = e.target.closest('.flr'),
        f = e.target.dataset.f;
      if (!row || !f) return;
      const m = t.marks[+row.dataset.ix];
      if (!m) return;
      if (f === 'type') m.type = e.target.value;
      else m.note = e.target.value.trim();
      persist();
      refresh();
    };
    const saveMeta = async () => {
      t.name = $('#dn').value.trim() || t.name;
      t.note = $('#dnote').value;
      await dbPut(t);
    };
    $('#dn').onchange = saveMeta;
    $('#dnote').onchange = saveMeta;
    root.onclick = async (e) => {
      const b = e.target.closest('[data-x]');
      if (!b || scr !== 'det' || !$('#d-back')) return;
      await saveMeta();
      const n = safeName(t.name);
      if (b.dataset.x === 'csv') giveFile('AAI_Trail_' + n + '.csv', 'text/csv', toCsv(t), false);
      else
        giveFile(
          'AAI_Trail_' + n + '.gpx',
          'application/gpx+xml',
          toGpx(t),
          b.dataset.x === 'gpxs',
        );
    };
    $('#d-rep').onclick = async () => {
      await saveMeta();
      rpOpen();
    };
    $('#d-fol').onclick = () => {
      if (lf) lf.destroy();
      folStart(t, false);
      folScr();
    };
    $('#d-back').onclick = async () => {
      await saveMeta();
      if (lf) lf.destroy();
      root.onclick = null;
      home();
    };
    $('#d-del').onclick = async () => {
      if (!confirm('این مسیر حذف شود؟')) return;
      if (lf) lf.destroy();
      await dbDel(t.id);
      root.onclick = null;
      home();
    };
  }
  if (TR.mob) mobScreen(root, trail);
  else if (scr === 'rec') recScr();
  else if (scr === 'fol') folScr();
  else home();
}
