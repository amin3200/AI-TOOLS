import { $ } from '../core/dom.js';
import { editorPacks } from './editor.js';

export let GL_START = 0,
  GL_PACK = 'smart';
export function postTool() {
  const FONTS =
    'https://fonts.googleapis.com/css2?family=Vazirmatn:wght@500;700;900&family=Lalezar&family=EB+Garamond:wght@500&family=Playfair+Display:wght@600&family=Cormorant+Garamond:wght@600&family=Archivo+Black&family=Bebas+Neue&family=Inter:wght@800&family=Roboto+Slab:wght@900&family=Courier+Prime&display=swap';
  if (!document.getElementById('postfonts')) {
    const l = document.createElement('link');
    l.id = 'postfonts';
    l.rel = 'stylesheet';
    l.href = FONTS;
    document.head.appendChild(l);
  }
  const TA =
    'width:100%;min-height:70px;padding:10px;border-radius:12px;border:1px solid var(--line);background:var(--card);line-height:1.8;resize:vertical';
  $('#view').innerHTML = `
    <h1>AAI Post</h1>
    <p class="lead">ساخت پست نقل‌قول اینستاگرام با قاب ثابت؛ فارسی و انگلیسی</p>
    <canvas id="c" width="1080" height="1350" style="width:100%;height:auto;border-radius:16px;border:1px solid var(--line)"></canvas>
    <div class="label">اسم حساب یا طرح آماده</div>
    <input id="acct" type="text" list="accts" dir="ltr" placeholder="raydalio"><datalist id="accts"></datalist>
    <div class="chips" id="pre"></div>
    <div id="glbox" hidden><div class="label" id="gll"></div><select id="gl"></select></div>
    <div class="note" id="note" hidden></div>
    <div class="label">متن انگلیسی (در چیدمان «کلمهٔ بزرگ»: خط ۱ کوچک، خط ۲ وسط، خط ۳ درشت)</div>
    <textarea id="en" dir="ltr" style="${TA}">Your life is as good as
Your
Mindset</textarea>
    <div class="label">متن فارسی</div>
    <textarea id="fa" style="${TA}">زندگیت به همون اندازه خوبه
که ذهنیتت خوبه</textarea>
    <div class="row" style="margin-top:12px">
      <div style="flex:1"><div class="label" style="margin-top:0">آی‌دی پایین پست</div><input id="handle" type="text" dir="ltr" value="amin32"></div>
      <div style="flex:1"><div class="label" style="margin-top:0">عنوان بالا (اختیاری)</div><input id="head" type="text" dir="ltr"></div>
    </div>
    <div class="row" style="margin-top:12px">
      <div style="flex:1"><div class="label" style="margin-top:0">چیدمان</div><select id="layout"><option value="stack">کلمهٔ بزرگ</option><option value="classic">کلاسیک</option></select></div>
      <div style="flex:1"><div class="label" style="margin-top:0">تزئین</div><select id="motif"><option value="bubbles">حباب</option><option value="flowers">گل</option><option value="waves">موج</option><option value="confetti">کانفتی</option><option value="lines">خط</option><option value="none">بدون</option></select></div>
    </div>
    <div class="row" style="margin-top:12px">
      <div style="flex:1"><div class="label" style="margin-top:0">رنگ‌ها</div><select id="pal"><option value="sunset">غروب</option><option value="ocean">اقیانوس</option><option value="garden">باغ</option><option value="violet">بنفش</option><option value="red">قرمز کلاسیک</option><option value="ink">مشکی</option><option value="gold">زرد</option><option value="candy">آبنبات</option><option value="mint">نعنا</option></select></div>
      <div style="flex:1"><div class="label" style="margin-top:0">پس‌زمینه</div><select id="theme"><option value="cream">کرم</option><option value="light">سفید</option><option value="dark">مشکی</option><option value="black">سیاه خالص</option><option value="pink">صورتی تند</option><option value="yellow">زرد</option><option value="teal">سبز دریایی</option><option value="aurora">شفق</option><option value="paper">کاغذی</option></select></div>
    </div>
    <div class="row" style="margin-top:12px">
      <div style="flex:1"><div class="label" style="margin-top:0">فونت فارسی</div><select id="ffa"><option value="Vazirmatn:900">وزیرمتن Black</option><option value="Lalezar:400">لاله‌زار</option><option value="Vazirmatn:700">وزیرمتن Bold</option></select></div>
      <div style="flex:1"><div class="label" style="margin-top:0">فونت انگلیسی (کلاسیک)</div><select id="fen"><option value="EB Garamond">EB Garamond</option><option value="Playfair Display">Playfair Display</option><option value="Cormorant Garamond">Cormorant Garamond</option><option value="Inter">Inter ExtraBold</option><option value="Roboto Slab">Roboto Slab</option><option value="Courier Prime">Courier Prime</option></select></div>
    </div>
    <label class="label" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="caps" style="width:auto"> انگلیسی با حروف بزرگ</label>
    <p style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" id="dl">ذخیره تصویر (PNG)</button><button class="btn" id="shuffle">طرح تصادفی جدید</button></p>
    <div class="label" id="msg"></div>`;
  const g = (id) => document.getElementById(id),
    cv = g('c'),
    ctx = cv.getContext('2d'),
    W = 1080,
    H = 1350,
    M = 60;
  const PAL = {
    sunset: ['#ff4d2e', '#ff8a2a', '#ffc233', '#c2185b'],
    ocean: ['#0077b6', '#00b4d8', '#90e0ef', '#023e8a'],
    garden: ['#e63e6d', '#ff9eb5', '#6bbf59', '#f7c948'],
    violet: ['#6a4cff', '#b06bff', '#ff7bc8', '#3a1c9e'],
    red: ['#e10600', '#e10600', '#e10600', '#e10600'],
    ink: ['#111', '#111', '#111', '#111'],
    gold: ['#ffd400', '#ff9f1c', '#ff4d2e', '#ffd400'],
    candy: ['#ff3d7f', '#ffe86b', '#7c4dff', '#00c2ff'],
    mint: ['#14b8a6', '#fde68a', '#fb7185', '#0f766e'],
  };
  const BG = {
    cream: ['#fbf5ea', '#1b1b1b'],
    light: ['#ffffff', '#111111'],
    dark: ['#0b0b0b', '#ffffff'],
    black: ['#000000', '#ffffff'],
    pink: ['#ff3d7f', '#ffe86b'],
    yellow: ['#ffd400', '#111111'],
    teal: ['#0f766e', '#fef3c7'],
    aurora: ['g:#5b2bff,#ff4fa3', '#ffffff'],
    paper: ['#f3ecdc', '#2b2b2b'],
  };
  const FW = {
    Inter: 800,
    'EB Garamond': 500,
    'Playfair Display': 600,
    'Cormorant Garamond': 600,
    'Roboto Slab': 900,
    'Courier Prime': 400,
  };
  let seed = 7;
  function rng(s) {
    return () => {
      s |= 0;
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function dot(x, y, r, c) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
  }
  function bubble(x, y, r, c) {
    ctx.globalAlpha = 0.25;
    dot(x, y, r, c);
    ctx.globalAlpha = 0.8;
    ctx.strokeStyle = c;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.stroke();
    ctx.globalAlpha = 0.75;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = Math.max(2, r * 0.08);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.7, 3.6, 4.5);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  function flower(x, y, r, c, mid) {
    const n = 6;
    for (let i = 0; i < n; i++) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((i * Math.PI * 2) / n);
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.55, r * 0.3, r * 0.55, 0, 0, 7);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    dot(x, y, r * 0.27, mid);
  }
  function wave(top, col, base, amp, fr, ph, a) {
    ctx.globalAlpha = a;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, top ? 0 : H);
    for (let x = 0; x <= W; x += 10) ctx.lineTo(x, base + amp * Math.sin(x * fr + ph));
    ctx.lineTo(W, top ? 0 : H);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  function motif(kind, p, r, yB, withLine) {
    const bands = [
      [-30, 170],
      [1255, H + 30],
    ];
    if (kind === 'bubbles')
      bands.forEach((b) => {
        for (let i = 0; i < 15; i++)
          bubble(r() * W, b[0] + r() * (b[1] - b[0]), 14 + r() * r() * 55, p[i % 4]);
      });
    if (kind === 'flowers')
      bands.forEach((b) => {
        for (let i = 0; i < 8; i++)
          flower(
            40 + r() * (W - 80),
            b[0] + r() * (b[1] - b[0]),
            28 + r() * 40,
            p[i % 3],
            p[(i + 1) % 4] === '#e10600' ? p[0] : p[3],
          );
      });
    if (kind === 'waves')
      [
        [1, 0],
        [0, 0],
      ].forEach(([t]) => {
        for (let k = 0; k < 3; k++) {
          const base = t ? 80 + k * 34 : H - 80 - k * 34;
          wave(t, p[k], base, 26, 0.006 + k * 0.002, r() * 6, 0.55);
        }
      });
    if (kind === 'confetti')
      bands.forEach((b) => {
        for (let i = 0; i < 26; i++) {
          const x = r() * W,
            y = b[0] + r() * (b[1] - b[0]),
            s = 8 + r() * 14;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(r() * 6);
          ctx.fillStyle = p[i % 4];
          if (i % 3) ctx.fillRect(-s / 2, -s / 4, s, s / 2);
          else {
            ctx.beginPath();
            ctx.arc(0, 0, s / 2.2, 0, 7);
            ctx.fill();
          }
          ctx.restore();
        }
      });
    if (kind === 'lines') {
      ctx.fillStyle = p[0];
      if (!g('head').value.trim()) ctx.fillRect(M, 110, W - 2 * M, 8);
      if (withLine !== null) ctx.fillRect(M, yB, withLine, 8);
    }
  }
  function tracked(t, cx, y, sp) {
    let w = 0;
    const ws = [...t].map((c) => {
      const m = ctx.measureText(c).width;
      w += m;
      return m;
    });
    w += sp * (ws.length - 1);
    let x = cx - w / 2;
    [...t].forEach((c, i) => {
      ctx.fillText(c, x, y);
      x += ws[i] + sp;
    });
  }
  function trackedW(t, sp) {
    let w = 0;
    [...t].forEach((c) => (w += ctx.measureText(c).width));
    return w + sp * (t.length - 1);
  }
  function draw() {
    const [bg, fg] = BG[g('theme').value],
      p = PAL[g('pal').value],
      kind = g('motif').value,
      lay = g('layout').value;
    const [faFam, faW] = g('ffa').value.split(':'),
      enFam = g('fen').value,
      yB = 1215;
    ctx.globalAlpha = 1;
    if (bg.startsWith('g:')) {
      const [a, b] = bg.slice(2).split(','),
        gd = ctx.createLinearGradient(0, 0, W, H);
      gd.addColorStop(0, a);
      gd.addColorStop(1, b);
      ctx.fillStyle = gd;
    } else ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.shadowColor = 'transparent';
    const r = rng(seed * 977 + 13);
    // handle
    const h = g('handle').value.trim(),
      lineMode = kind === 'lines' && lay === 'classic';
    ctx.direction = 'ltr';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '700 46px Vazirmatn, sans-serif';
    const hw = h ? ctx.measureText(h).width : 0;
    motif(kind, p, r, yB, lineMode ? W - 2 * M - (h ? hw + 30 : 0) : null);
    ctx.fillStyle = fg;
    if (h) {
      ctx.textAlign = lineMode ? 'right' : 'center';
      ctx.fillText(h, lineMode ? W - M : W / 2, yB + (lineMode ? 16 : 6));
    }
    const fa = g('fa')
      .value.split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const en = g('en')
      .value.split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => (g('caps').checked ? s.toUpperCase() : s));
    const maxW = W - 2 * M - 40,
      top = lineMode || g('head').value.trim() ? 150 : 170,
      bot = lineMode ? yB : 1180;
    const fit = (lines, font, size, mw, sp = 0) => {
      let s = size;
      for (; s > 24; s -= 2) {
        ctx.font = font(s);
        if (Math.max(...lines.map((l) => trackedW(l, sp)), 0) <= mw) break;
      }
      return s;
    };
    ctx.direction = 'rtl';
    const fF = (s) => `${faW} ${s}px "${faFam}", Vazirmatn, sans-serif`;
    const sa = fa.length ? fit(fa, fF, lay === 'stack' ? 84 : 118, maxW) : 0,
      la = sa * 1.5;
    const persian = (y) => {
      ctx.textAlign = 'center';
      ctx.direction = 'rtl';
      ctx.font = fF(sa);
      fa.forEach((l, i) => {
        const b = y + la * (i + 1) - la * 0.28,
          w = ctx.measureText(l).width;
        ctx.fillStyle = fg;
        ctx.fillText(l, W / 2, b);
        if (i === fa.length - 1) dot(W / 2 - w / 2 - sa * 0.12, b - sa * 0.04, sa * 0.075, p[0]);
      });
    };
    ctx.direction = 'ltr';
    if (lay === 'classic') {
      const hd = g('head').value.trim().toUpperCase();
      if (hd) {
        ctx.textAlign = 'left';
        ctx.font = '800 46px Inter, Vazirmatn, sans-serif';
        const ws = hd.split(' '),
          f = ws.shift() + (ws.length ? ' ' : ''),
          w1 = ctx.measureText(f).width,
          wt = ctx.measureText(hd).width;
        ctx.fillStyle = p[0];
        ctx.fillText(f, M, 128);
        ctx.fillStyle = fg;
        ctx.fillText(ws.join(' '), M + w1, 128);
        ctx.fillStyle = p[0];
        ctx.fillRect(M + wt + 28, 110, W - M - (M + wt + 28), 8);
      }
      const eF = (s) => `${FW[enFam] || 500} ${s}px "${enFam}", serif`;
      const se = en.length ? fit(en, eF, 92, maxW) : 0,
        le = se * 1.2,
        gap = fa.length && en.length ? 90 : 0;
      const total = fa.length * la + gap + en.length * le;
      let y = top + (bot - top - total) / 2;
      persian(y);
      y += fa.length * la + gap;
      ctx.direction = 'ltr';
      ctx.font = eF(se);
      ctx.textAlign = 'center';
      en.forEach((l, i) => {
        const b = y + le * (i + 1) - le * 0.25,
          w = ctx.measureText(l).width;
        ctx.fillStyle = fg;
        ctx.fillText(l, W / 2, b);
        if (i === en.length - 1) dot(W / 2 + w / 2 + se * 0.1, b - se * 0.05, se * 0.05, p[0]);
      });
      return;
    }
    // stack layout: small tracked / flanked word / huge word
    const roles =
        en.length >= 3 ? ['top', 'mid', 'big'] : en.length === 2 ? ['top', 'big'] : ['big'],
      T = {};
    roles.forEach((k, i) => (T[k] = en[i].toUpperCase()));
    const fTop = (s) => `400 ${s}px "Bebas Neue", sans-serif`,
      fMid = (s) => `400 ${s}px "Archivo Black", sans-serif`,
      fBig = (s) => `400 ${s}px "Archivo Black", sans-serif`;
    const sT = T.top ? fit([T.top], fTop, 84, 900, 14) : 0,
      sM = T.mid ? 64 : 0,
      sB = T.big ? fit([T.big], fBig, 330, 940, 4) : 0;
    const hT = sT * 0.7,
      hM = sM * 0.72,
      hB = sB * 0.72,
      gp = 48;
    const enH = (T.top ? hT + gp : 0) + (T.mid ? hM + gp : 0) + hB,
      pH = fa.length ? 90 + fa.length * la : 0;
    let y = top + (bot - top - (enH + pH)) / 2,
      b;
    ctx.textAlign = 'left';
    if (T.top) {
      b = y + hT;
      ctx.font = fTop(sT);
      ctx.fillStyle = fg;
      tracked(T.top, W / 2, b, 14);
      y = b + gp;
    }
    if (T.mid) {
      b = y + hM;
      ctx.font = fMid(sM);
      ctx.fillStyle = fg;
      const w = trackedW(T.mid, 6),
        cy = b - hM / 2,
        bh = hM * 0.62;
      tracked(T.mid, W / 2, b, 6);
      ctx.fillStyle = p[0];
      ctx.fillRect(M, cy - bh / 2, W / 2 - w / 2 - 30 - M, bh);
      ctx.fillRect(W / 2 + w / 2 + 30, cy - bh / 2, W / 2 - w / 2 - 30 - M, bh);
      y = b + gp;
    }
    b = y + hB;
    ctx.font = fBig(sB);
    const bw = trackedW(T.big, 4),
      gr = ctx.createLinearGradient(W / 2 - bw / 2, 0, W / 2 + bw / 2, 0);
    gr.addColorStop(0, p[0]);
    gr.addColorStop(1, p[1] === p[0] ? p[0] : p[1]);
    ctx.shadowColor = 'rgba(0,0,0,.22)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = gr;
    tracked(T.big, W / 2, b, 4);
    ctx.shadowColor = 'transparent';
    if (fa.length) persian(b + 90 - la * 0.0);
  }

  async function loadFonts() {
    try {
      await Promise.all(
        [
          '900 40px Vazirmatn',
          '700 40px Vazirmatn',
          '400 40px Lalezar',
          '500 40px "EB Garamond"',
          '600 40px "Playfair Display"',
          '600 40px "Cormorant Garamond"',
          '400 40px "Archivo Black"',
          '400 40px "Bebas Neue"',
          '800 40px Inter',
          '900 40px "Roboto Slab"',
          '400 40px "Courier Prime"',
        ].map((f) => document.fonts.load(f, 'زندگی Life')),
      );
    } catch (e) {}
    if (g('c')) draw();
  }
  const N1 = 'از روی نمونهٔ خودت ساخته شده',
    N2 = 'بر اساس توضیح منبع: فونت slab درشت و رنگ‌های تند',
    N0 = 'طرح هم‌خانواده برای این سبک؛ منسوب به حساب خاصی نیست';
  const PRE = [
    {
      n: 'ری دالیو',
      al: ['raydalio', 'ray dalio', 'ری دالیو'],
      note: N1,
      s: {
        layout: 'classic',
        motif: 'lines',
        pal: 'red',
        theme: 'black',
        fen: 'Inter',
        ffa: 'Vazirmatn:900',
        head: 'Principle of the day',
        caps: 1,
      },
    },
    {
      n: 'amin32',
      al: ['amin32'],
      note: N1,
      s: {
        layout: 'classic',
        motif: 'lines',
        pal: 'red',
        theme: 'light',
        fen: 'EB Garamond',
        ffa: 'Vazirmatn:900',
        head: '',
        caps: 0,
      },
    },
    {
      n: 'The Strive',
      al: ['thestrive', 'the strive', 'strive'],
      note: N1,
      s: { layout: 'stack', motif: 'none', pal: 'ink', theme: 'light', head: '', caps: 0 },
    },
    {
      n: 'subliming.jpg',
      al: ['subliming.jpg', 'subliming'],
      note: N2,
      s: {
        layout: 'classic',
        motif: 'none',
        pal: 'ink',
        theme: 'pink',
        fen: 'Roboto Slab',
        head: '',
        caps: 0,
      },
    },
    {
      n: 'پوستر زرد',
      al: [],
      note: N0,
      s: { layout: 'stack', motif: 'none', pal: 'ink', theme: 'yellow', head: '', caps: 0 },
    },
    {
      n: 'مینیمال تاریک',
      al: [],
      note: N0,
      s: {
        layout: 'classic',
        motif: 'none',
        pal: 'gold',
        theme: 'dark',
        fen: 'EB Garamond',
        head: '',
        caps: 0,
      },
    },
    {
      n: 'پاستلی با حباب',
      al: [],
      note: N0,
      s: {
        layout: 'classic',
        motif: 'bubbles',
        pal: 'candy',
        theme: 'cream',
        fen: 'Playfair Display',
        head: '',
        caps: 0,
      },
    },
    {
      n: 'ماشین تحریر',
      al: [],
      note: N0,
      s: {
        layout: 'classic',
        motif: 'none',
        pal: 'red',
        theme: 'paper',
        fen: 'Courier Prime',
        ffa: 'Vazirmatn:700',
        head: '',
        caps: 0,
      },
    },
    {
      n: 'شفق',
      al: [],
      note: N0,
      s: { layout: 'stack', motif: 'confetti', pal: 'gold', theme: 'aurora', head: '', caps: 0 },
    },
    {
      n: 'گل و لاله‌زار',
      al: [],
      note: N0,
      s: {
        layout: 'classic',
        motif: 'flowers',
        pal: 'garden',
        theme: 'teal',
        fen: 'Playfair Display',
        ffa: 'Lalezar:400',
        head: '',
        caps: 0,
      },
    },
  ];
  let cur = -1;
  const nz = (x) => x.toLowerCase().replace(/[@\s]/g, '');
  const chips = () => {
    g('pre').innerHTML = PRE.map(
      (q, i) => `<button class="chip" aria-pressed="${i === cur}" data-i="${i}">${q.n}</button>`,
    ).join('');
  };
  g('accts').innerHTML =
    PRE.filter((q) => q.al[0])
      .map((q) => `<option value="${q.al[0]}">`)
      .join('') +
    Object.values(editorPacks().packs)
      .map((p) => `<option value="${p.al[0]}">`)
      .join('');
  const note = (t) => {
    const n = g('note');
    n.textContent = t || '';
    n.hidden = !t;
  };
  function apply(i) {
    const q = PRE[i],
      s = q.s;
    cur = i;
    ['layout', 'motif', 'pal', 'theme', 'fen', 'ffa', 'head'].forEach((k) => {
      if (s[k] !== undefined) g(k).value = s[k];
    });
    g('caps').checked = !!s.caps;
    note(q.note);
    chips();
    draw();
    loadFonts();
  }
  g('pre').onclick = (e) => {
    const b = e.target.closest('[data-i]');
    if (b) apply(+b.dataset.i);
  };
  const PK = editorPacks().packs;
  let curPack = null;
  const showPack = (k) => {
    curPack = k;
    g('glbox').hidden = !k;
    if (!k) return;
    g('gll').textContent = 'طرح‌های ' + PK[k].label + ' (قابل جابجایی و ویرایش)';
    g('gl').innerHTML =
      '<option value="">انتخاب کنید…</option><option value="gen">✨ ساخت خودکار از متن</option>' +
      PK[k].tpls.map((q, i) => `<option value="${i}">${q.n}</option>`).join('');
  };
  g('acct').oninput = () => {
    const v = nz(g('acct').value);
    if (!v) {
      showPack(null);
      return;
    }
    const pk = Object.keys(PK).find((k) => PK[k].al.some((a) => nz(a) === v));
    if (pk) {
      if (!PK[pk].tpls.length) {
        GL_START = -1;
        GL_PACK = pk;
        location.hash = '#postedit';
        return;
      }
      showPack(pk);
      note('');
      return;
    }
    showPack(null);
    const i = PRE.findIndex((q) => q.al.some((a) => nz(a) === v));
    if (i >= 0) apply(i);
    else note('این حساب را ندارم؛ اسکرین‌شات یک پستش را بفرست تا طرحش اضافه شود.');
  };
  ['fa', 'en', 'handle', 'ffa', 'fen', 'theme', 'pal', 'motif', 'layout', 'head', 'caps'].forEach(
    (id) =>
      g(id).addEventListener('input', () => {
        draw();
        loadFonts();
      }),
  );
  g('shuffle').onclick = () => {
    seed++;
    draw();
  };
  g('gl').onchange = () => {
    const v = g('gl').value;
    if (v !== '') {
      GL_START = v === 'gen' ? -1 : +v;
      GL_PACK = curPack;
      location.hash = '#postedit';
    }
  };
  g('dl').onclick = () => {
    cv.toBlob((b) => {
      const u = URL.createObjectURL(b),
        a = document.createElement('a');
      a.href = u;
      a.download = 'post.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 4000);
      g('msg').textContent = 'ذخیره شد.';
    }, 'image/png');
  };
  // بندی که از تایل تأملات فرستاده شده: سطرها با طول متن بلندتر می‌شوند تا در قاب جا شود
  let seed0 = null;
  try {
    seed0 = JSON.parse(sessionStorage.getItem('aai-post-seed'));
    sessionStorage.removeItem('aai-post-seed');
  } catch {
    /* بدون حافظه */
  }
  if (seed0) {
    const rows = (t) => {
      const max = Math.max(24, Math.round(Math.sqrt(t.length * 7))),
        out = [''];
      t.split(' ').forEach((w) => {
        const i = out.length - 1,
          next = (out[i] + ' ' + w).trim();
        if (out[i] && next.length > max) out.push(w);
        else out[i] = next;
      });
      return out.join('\n');
    };
    g('fa').value = rows(seed0.fa.replace(/\.$/, ''));
    g('en').value = rows(seed0.en.replace(/\.$/, ''));
    g('layout').value = 'classic';
    g('head').value = 'Marcus Aurelius';
    g('caps').checked = false;
  }
  chips();
  draw();
  loadFonts();
}
