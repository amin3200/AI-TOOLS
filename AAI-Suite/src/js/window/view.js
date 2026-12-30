import { $, FA, esc, fa, store } from '../core/dom.js';
import { LATIN, LVC, LVN, WAVEM, parseLL } from '../marine/route.js';
import { setReporter } from '../report/format.js';
import { rpWindow } from '../report/window.js';
import { MODELS } from '../weather/common.js';
import { CRIT, OPS, critLv, getFavs, winFetch, winRecs } from './data.js';

export function opwin() {
  const defW = {
    fav: null,
    op: 'crane',
    dur: 6,
    strict: 0,
    lim: {},
    on: {},
    wm: 'best_match',
    wd: 'best_match',
  };
  let W = Object.assign(defW, store.get('win', {}));
  const persist = () => store.set('win', W);
  const fDay = new Intl.DateTimeFormat('fa-IR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const fH = (ms) => fa(String(new Date(ms).getHours()).padStart(2, '0')) + ':۰۰';
  const crits = () => {
    const op = OPS[W.op],
      out = [];
    Object.keys(CRIT).forEach((k) => {
      const on = W.on[W.op] && W.on[W.op][k] != null ? W.on[W.op][k] : k in op.c;
      const lim =
        (W.lim[W.op] && W.lim[W.op][k]) || (Array.isArray(op.c[k]) ? op.c[k] : CRIT[k].def);
      out.push({ k, on, lim });
    });
    return out;
  };
  const favs = getFavs();
  if (!W.fav || !favs.some((f) => f.n === W.fav)) W.fav = favs[0] ? favs[0].n : null;
  $('#view').innerHTML = `<h1>AAI Window</h1>
    <p class="lead">پنجره‌ی عملیات: بازه‌هایی از ۷ روز آینده که شرایط دریا برای کار انتخابی مجاز است.</p>
    <div class="label">نوع کار</div><div class="chips" id="wop"></div>
    <div class="label">مکان</div>
    <div class="mtools"><select id="wloc" aria-label="مکان"></select></div>
    <form class="row" id="wadd"><input type="text" id="wan" placeholder="نام نقطه‌ی جدید" aria-label="نام"><input type="text" id="wac" dir="ltr" placeholder="26.7256, 52.0726" aria-label="مختصات"><button class="btn" type="submit">افزودن</button></form>
    <div class="row mtools2">
      <label class="mf">حداقل طول پنجره (ساعت)<input type="text" inputmode="numeric" id="wdur" value="${W.dur}"></label>
      <div class="mf">سخت‌گیری<div class="chips" id="wst"></div></div>
    </div>
    <details class="mlim"><summary>شرایط و حدود مجاز این کار</summary>
      <p class="muted">حدها پیش‌فرض و کلی‌اند. با رویه‌ی رسمی کار و نظر ناخدا یا مسئول HSE خودتان جایگزین کنید.</p>
      <table class="lt" id="wlim"></table></details>
    <details class="mlim"><summary>مدل‌های پیش‌بینی</summary>
      <div class="row mtools2"><label class="mf">مدل موج<select id="wwm">${WAVEM.map((m) => `<option value="${m[0]}">${m[1]}</option>`).join('')}</select></label>
      <label class="mf">مدل باد<select id="wwd">${MODELS.map((m) => `<option value="${m[0]}">${m[2]}</option>`).join('')}</select></label></div></details>
    <div id="wres"></div>`;
  $('#wwm').value = W.wm;
  $('#wwd').value = W.wd;
  function fillLoc() {
    const f = getFavs();
    $('#wloc').innerHTML = f
      .map(
        (p) =>
          `<option value="${esc(p.n)}"${p.n === W.fav ? ' selected' : ''}>${esc(p.n)}</option>`,
      )
      .join('');
  }
  function drawCtl() {
    $('#wop').innerHTML = Object.entries(OPS)
      .map(
        ([k, v]) =>
          `<button class="chip" aria-pressed="${k === W.op}" data-o="${k}">${v.n}</button>`,
      )
      .join('');
    $('#wst').innerHTML = [
      ['مناسب', '0'],
      ['مناسب و احتیاط', '1'],
    ]
      .map(
        ([n, v]) =>
          `<button class="chip" aria-pressed="${+v === W.strict}" data-s="${v}">${n}</button>`,
      )
      .join('');
    $('#wlim').innerHTML =
      '<tr><th></th><th>احتیاط از</th><th>توقف از</th></tr>' +
      crits()
        .map((c) => {
          const d = CRIT[c.k],
            flag = d.d === 'flag';
          return `<tr><td><label><input type="checkbox" data-u="${c.k}"${c.on ? ' checked' : ''}> ${d.n}${d.u ? ` <small>(${d.u}${d.d === 'min' ? '، کمتر بد است' : ''})</small>` : ''}</label></td>${flag ? '<td colspan="2" class="muted">وجود = توقف</td>' : `<td><input type="text" inputmode="decimal" data-l="${c.k}" data-j="0" value="${c.lim[0]}"></td><td><input type="text" inputmode="decimal" data-l="${c.k}" data-j="1" value="${c.lim[1]}"></td>`}</tr>`;
        })
        .join('');
  }
  fillLoc();
  drawCtl();
  $('#wop').onclick = (e) => {
    const b = e.target.closest('[data-o]');
    if (!b) return;
    W.op = b.dataset.o;
    persist();
    drawCtl();
    run();
  };
  $('#wst').onclick = (e) => {
    const b = e.target.closest('[data-s]');
    if (!b) return;
    W.strict = +b.dataset.s;
    persist();
    drawCtl();
    render();
  };
  $('#wloc').onchange = (e) => {
    W.fav = e.target.value;
    persist();
    run();
  };
  $('#wdur').onchange = (e) => {
    const v = parseInt(LATIN(e.target.value), 10);
    if (v >= 1 && v <= 72) {
      W.dur = v;
      persist();
      render();
    } else e.target.value = W.dur;
  };
  $('#wlim').onchange = (e) => {
    const t = e.target;
    if (t.dataset.u) {
      W.on[W.op] = W.on[W.op] || {};
      W.on[W.op][t.dataset.u] = t.checked;
      persist();
      run();
      return;
    }
    if (t.dataset.l) {
      const v = parseFloat(LATIN(t.value));
      if (isNaN(v) || v < 0) {
        drawCtl();
        return;
      }
      const c = crits().find((x) => x.k === t.dataset.l),
        l = c.lim.slice();
      l[+t.dataset.j] = v;
      W.lim[W.op] = W.lim[W.op] || {};
      W.lim[W.op][t.dataset.l] = l;
      persist();
      render();
    }
  };
  $('#wwm').onchange = (e) => {
    W.wm = e.target.value;
    persist();
    run();
  };
  $('#wwd').onchange = (e) => {
    W.wd = e.target.value;
    persist();
    run();
  };
  $('#wadd').onsubmit = (e) => {
    e.preventDefault();
    const ll = parseLL($('#wac').value),
      n = $('#wan').value.trim();
    if (!ll || !n) {
      $('#wac').classList.toggle('bad', !ll);
      return;
    }
    $('#wac').classList.remove('bad');
    const f = getFavs().filter((x) => x.n !== n);
    f.push({ n, lat: ll.lat, lon: ll.lon });
    store.set('mfav', f);
    W.fav = n;
    persist();
    $('#wan').value = '';
    $('#wac').value = '';
    fillLoc();
    run();
  };
  let D = null,
    seq = 0,
    recs = [],
    sel = -1,
    WST = null;
  setReporter(() => (WST ? rpWindow(WST) : null));
  async function run() {
    const my = ++seq,
      p = getFavs().find((f) => f.n === W.fav);
    if (!p) {
      $('#wres').innerHTML =
        '<div class="msg">یک نقطه از علاقه‌مندی‌ها انتخاب یا اضافه کنید.</div>';
      return;
    }
    WST = null;
    $('#wres').innerHTML =
      '<div class="msg" style="margin-top:16px">در حال دریافت پیش‌بینی...</div>';
    try {
      const needCu = crits().some((c) => c.on && c.k === 'cu');
      const d = await winFetch(p, W.wm, W.wd, needCu);
      if (my !== seq) return;
      D = d;
      recs = winRecs(d);
      sel = -1;
      render();
    } catch (err) {
      if (my !== seq) return;
      D = null;
      $('#wres').innerHTML =
        `<div class="msg err" style="margin-top:16px">دریافت پیش‌بینی ناموفق بود (${esc(err.message)}). اینترنت را بررسی و دوباره تلاش کنید.<p><button class="btn" id="wretry">تلاش دوباره</button></p></div>`;
      $('#wretry').onclick = run;
    }
  }
  function render() {
    if (!D) return;
    const all = crits().filter((c) => c.on),
      act = [],
      dropped = [];
    all.forEach((c) => {
      if (recs.some((r) => r[c.k] != null)) act.push(c);
      else dropped.push(c);
    });
    const lvl = recs.map((r) => {
      let lv = 0,
        why = [],
        miss = false;
      act.forEach((c) => {
        const x = critLv(c.k, r[c.k], c.lim);
        if (x < 0) miss = true;
        else {
          if (x > lv) lv = x;
          if (x > 0) why.push([c, x]);
        }
      });
      return { lv: miss && lv < 2 ? -1 : lv, why, miss };
    });
    {
      const allow = W.strict;
      const runs = [];
      let s = -1;
      for (let i = 0; i <= recs.length; i++) {
        const ok = i < recs.length && lvl[i].lv >= 0 && lvl[i].lv <= allow;
        if (ok && s < 0) s = i;
        if (!ok && s >= 0) {
          runs.push({ s, e: i, n: i - s, worst: Math.max(...lvl.slice(s, i).map((x) => x.lv)) });
          s = -1;
        }
      }
      const good = runs.filter((r) => r.n >= W.dur),
        longest = runs.reduce((a, r) => (!a || r.n > a.n ? r : a), null);
      const inWin = new Set();
      good.forEach((r) => {
        for (let i = r.s; i < r.e; i++) inWin.add(i);
      });
      WST = {
        W: { ...W },
        D,
        recs,
        lvl,
        act,
        dropped,
        runs,
        good,
        OPSX: OPS,
        fav: getFavs().find((f) => f.n === W.fav) || { n: W.fav, lat: 0, lon: 0 },
        inWin,
      };
      const when = (ms) => fDay.format(ms) + ' ' + fH(ms);
      const first = good[0];
      let head;
      if (first) {
        head = `<div class="mcard st0"><div class="mtop"><span class="mst">پنجره دارید</span><span class="mmeta">${esc(OPS[W.op].n)} • ${esc(W.fav)}</span></div>
          <p class="owbig">${when(recs[first.s].ms)} تا ${fDay.format(recs[first.e - 1].ms + 36e5)} ${fH(recs[first.e - 1].ms + 36e5)}</p>
          <p class="muted">نزدیک‌ترین بازه‌ی ${fa(first.n)} ساعته${first.worst === 1 ? ' (با شرایط احتیاط)' : ''}. ${good.length > 1 ? `در مجموع ${fa(good.length)} پنجره‌ی مناسب در ۷ روز آینده هست.` : ''}</p></div>`;
      } else {
        head = `<div class="mcard st2"><div class="mtop"><span class="mst">پنجره‌ای پیدا نشد</span><span class="mmeta">${esc(OPS[W.op].n)} • ${esc(W.fav)}</span></div>
          <p class="muted">${longest ? `طولانی‌ترین بازه‌ی مجاز ${fa(longest.n)} ساعت است (${when(recs[longest.s].ms)})، کمتر از ${fa(W.dur)} ساعت لازم.` : 'در ۷ روز آینده هیچ ساعتی با این حدها مجاز نیست.'} حدها یا طول پنجره را تغییر دهید یا «مناسب و احتیاط» را انتخاب کنید.</p></div>`;
      }
      const warn =
        (D.fbm || D.fbw
          ? `<p class="mwarn">مدل ${D.fbm ? 'موج' : ''}${D.fbm && D.fbw ? ' و ' : ''}${D.fbw ? 'باد' : ''} انتخابی پاسخ نداد؛ از حالت خودکار استفاده شد.</p>`
          : '') +
        (dropped.length
          ? `<p class="mwarn">داده‌ی ${dropped.map((c) => CRIT[c.k].n).join('، ')} برای این نقطه یا مدل موجود نیست و در تصمیم حساب نشد.</p>`
          : '');
      const wl = good.length
        ? `<h3 class="mh">پنجره‌ها</h3><div class="wlist">${good
            .slice(0, 8)
            .map(
              (r) =>
                `<div class="wl st${r.worst}"><b>${when(recs[r.s].ms)} ← ${fH(recs[r.e - 1].ms + 36e5)}</b><span>${fa(r.n)} ساعت${r.worst === 1 ? ' • احتیاط' : ' • مناسب'}</span></div>`,
            )
            .join('')}</div>`
        : '';
      /* نقشه‌ی گرمایی */
      const rows = [];
      let curDay = '';
      recs.forEach((r, i) => {
        const d = new Date(r.ms),
          k = d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
        if (k !== curDay) {
          curDay = k;
          rows.push({ lab: fDay.format(r.ms), cells: Array(24).fill(null) });
        }
        rows[rows.length - 1].cells[d.getHours()] = i;
      });
      const hm = `<h3 class="mh">۷ روز آینده، ساعت‌به‌ساعت</h3><div class="lg"><span><i style="background:#188038"></i>مناسب</span><span><i style="background:#e37400"></i>احتیاط</span><span><i style="background:#d93025"></i>نامناسب</span><span><i style="background:#9aa0a6"></i>داده ندارد</span></div>
      <div class="wh"><div class="owr whh"><span class="whd"></span><div class="whc">${[0, 3, 6, 9, 12, 15, 18, 21].map((h) => `<span style="grid-column:${h + 1}/span 3">${fa(h)}</span>`).join('')}</div></div>
      ${rows.map((row) => `<div class="owr"><span class="whd">${row.lab}</span><div class="whc">${row.cells.map((i) => (i == null ? '<i class="whx"></i>' : `<button class="wcell l${lvl[i].lv}${inWin.has(i) ? ' win' : ''}${i === sel ? ' sel' : ''}" data-i="${i}" aria-label="${fH(recs[i].ms)}"></button>`)).join('')}</div></div>`).join('')}</div>`;
      /* جزئیات ساعت */
      let det = '<p class="muted">برای دیدن مقدارها، روی یک ساعت بزنید.</p>';
      if (sel >= 0 && recs[sel]) {
        const r = recs[sel];
        det = `<div class="mcard st${lvl[sel].lv < 0 ? '-1' : lvl[sel].lv}"><div class="mtop"><span class="mst">${fDay.format(r.ms)} ${fH(r.ms)}</span><span class="mmeta">${lvl[sel].lv < 0 ? 'داده‌ی ناقص' : LVN[lvl[sel].lv]}</span></div>
          <div class="mgrid">${act
            .map((c) => {
              const v = r[c.k],
                x = critLv(c.k, v, c.lim),
                d = CRIT[c.k];
              return `<div><b style="color:${x < 0 ? 'var(--muted)' : LVC[x]}">${v == null ? '—' : d.d === 'flag' ? (v ? 'دارد' : 'ندارد') : (+v).toFixed(d.dec).replace(/\d/g, (z) => FA[z])}</b><small>${d.n}${d.u ? ' (' + d.u + ')' : ''}</small></div>`;
            })
            .join('')}</div>
          ${lvl[sel].why.length ? `<p class="mwhy">${lvl[sel].why.map(([c, x]) => `${CRIT[c.k].n}: ${x === 2 ? 'بیش از حد توقف' : 'بیش از حد احتیاط'}`).join(' • ')}</p>` : ''}</div>`;
      }
      $('#wres').innerHTML =
        head +
        warn +
        wl +
        hm +
        det +
        `<div class="note">این ابزار برای برنامه‌ریزی است و تصمیم نهایی اجرای عملیات نیست. حدها پیش‌فرض عمومی‌اند. پیش‌بینی برای یک نقطه است و به مکان دقیق، نوع شناور و رویه‌ی رسمی بستگی دارد. تصمیم اجرا با مسئول عملیات، ناخدا و HSE است. پیش‌بینی موج نزدیک ساحل و بندر کم‌دقت‌تر است.</div><div class="foot">Marine &amp; weather data by Open-Meteo.com</div>`;
      const hmEl = $('#wres .wh');
      if (hmEl)
        hmEl.onclick = (e) => {
          const b = e.target.closest('[data-i]');
          if (!b) return;
          sel = +b.dataset.i;
          render();
        };
    }
  }
  run();
}
