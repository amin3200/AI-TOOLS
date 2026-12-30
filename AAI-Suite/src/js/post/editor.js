import { $ } from '../core/dom.js';
import { GL_PACK, GL_START } from './gallery.js';

/* ===== AAI Post Editor: text-to-design generator + draggable objects ===== */
export function editorPacks() {
  const W = 1080,
    H = 1350,
    GR = '#22e07a',
    RD = '#ff3b30',
    WH = '#ffffff',
    DM = '#8a8a8a';
  const C = (cx, cy, r) =>
    `M${cx + r} ${cy}a${r} ${r} 0 1 0 ${-2 * r} 0a${r} ${r} 0 1 0 ${2 * r} 0`;
  const IC = {
    leaf: 'M5 19C5 9 11 4 20 4c0 9-5 15-15 15zM5 19L14 10',
    stairs: 'M3 20h4v-4h4v-4h4V8h4V4',
    rings: C(9, 12, 5) + C(15, 12, 5),
    arrow: 'M3 12h14M13 7l5 5-5 5M18 5l3 3-3 3',
    nodes:
      'M12 12L6 6M12 12L18 6M12 12L6 18M12 12L18 18' +
      C(12, 12, 2) +
      C(6, 6, 2) +
      C(18, 6, 2) +
      C(6, 18, 2) +
      C(18, 18, 2),
    shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z',
    loop: 'M20 8a8 8 0 0 0-14-2M4 4v4h4M4 16a8 8 0 0 0 14 2M20 20v-4h-4',
    target: C(12, 12, 9) + C(12, 12, 5) + C(12, 12, 1.5),
    hourglass: 'M6 3h12M6 21h12M7 3c0 6 10 6 10 18M17 3c0 6-10 6-10 18',
    inward: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
    outward: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
    bolt: 'M13 2L5 14h6l-1 8 8-12h-6z',
    arrowL: 'M21 12H7M11 7l-5 5 5 5M6 5L3 8l3 3',
    person: C(12, 7, 4.5) + 'M3.5 22c0-6 3-9.5 8.5-9.5s8.5 3.5 8.5 9.5',
    sunrise: 'M3 18h18M7 18a5 5 0 0 1 10 0M12 6v3M4.5 10l2 2M19.5 10l-2 2',
    run: C(14, 4, 1.6) + 'M7 20l4-5 3 2 2-6M9 11l4-2 3 3',
    smile: C(12, 12, 9) + 'M8 14c1 2 7 2 8 0M9 9v1M15 9v1',
    moon: 'M20 14a8 8 0 1 1-10-10 6 6 0 0 0 10 10z',
    trophy: 'M8 4h8v6a4 4 0 0 1-8 0zM8 6H4c0 3 1 4 4 5M16 6h4c0 3-1 4-4 5M12 14v4M8 20h8',
    dumbbell: 'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12M3 9h3M18 9h3',
    palm: 'M12 21V10M12 10c-3-4-7-3-8-1M12 10c3-4 7-3 8-1M12 10c-1-4 1-6 0-7M12 10c1-4-1-6 0-7M5 21h14',
    house: 'M3 11l9-8 9 8M6 10v10h12V10',
    lighthouse: 'M9 21l1-13h4l1 13zM9 8l3-5 3 5M8 21h8M11 12h2',
    heart: 'M12 20S4 14.5 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 5.500-8 11-8 11z',
  };
  const T = (x, y, text, s, c, extra) =>
    Object.assign({ t: 'text', x, y, text, s: s || 34, c: c || WH, w: 500 }, extra);
  const I = (k, x, y, sz, c) => ({ t: 'icon', k, x, y, w: sz, h: sz, c });
  const R = (x, y, w, h, c, dash, fill) => ({
    t: 'rect',
    x,
    y,
    w,
    h,
    c,
    dash: !!dash,
    fill: !!fill,
  });
  const P = (x, y, w, h, pts, c, lw, dash) => ({
    t: 'poly',
    x,
    y,
    w,
    h,
    pts,
    c,
    lw: lw || 5,
    dash: !!dash,
  });
  const O = (x, y, w, h, c, fill, dash) => ({
    t: 'ellipse',
    x,
    y,
    w,
    h,
    c,
    fill: !!fill,
    dash: !!dash,
  });
  const TPL = [];
  /* ===== موتور استعاره: ساخت طرح از روی متن ===== */
  const NEG_EN = new Set(
    'no not never stop dont lonely lost lose pain painful fear afraid fail failure sick bad hard regret anxiety worry doubt weak quit unhealthy average stuck lie lies disappointment disappointments mock excuse excuses lazy waste late ignore broke hate blame stress fake empty'.split(
      ' ',
    ),
  );
  const POS_EN = new Set(
    'start grow growth strong strength healthy health courage brave win success happy joy love gratitude peace calm gentle kind kindness patient patience focus discipline better best great good free freedom hope dream power believe trust learn learning rise attract attracting easy'.split(
      ' ',
    ),
  );
  const NEG_FA =
    'نه نمی نباید ترس بد درد شکست تنها تنهایی پشیمان نگران شک ضعف بیمار ناسالم عادی بهانه دروغ ناامید تنبل خستگی'.split(
      ' ',
    );
  const POS_FA =
    'شروع رشد قوی قدرت سالم سلامت شجاعت پیروزی موفقیت شادی عشق سپاس آرامش مهربان صبر تمرکز انضباط بهتر عالی آزاد امید رویا باور اعتماد یادگیری آسان جذب'.split(
      ' ',
    );
  const GFA = (w, l) => l.some((x) => w === x || (x.length > 3 && w.startsWith(x)));
  const sc = (t) => {
    let s = 0;
    (t.toLowerCase().match(/[a-z']+|[\u0600-\u06FF]+/g) || []).forEach((w) => {
      const e = w.replace(/'/g, '');
      if (NEG_EN.has(e) || GFA(w, NEG_FA)) s--;
      else if (POS_EN.has(e) || GFA(w, POS_FA)) s++;
    });
    return s;
  };
  const GICONS = [
    ['heart', /health|heal|body|love|heart|kind|سلامت|قلب|عشق|مهربان/i],
    ['hourglass', /time|patien|wait|late|زمان|صبر|وقت|انتظار/i],
    ['target', /goal|focus|aim|purpose|obsess|هدف|تمرکز|مقصد/i],
    ['nodes', /mind|think|idea|curio|ذهن|فکر|ایده|کنجکاو/i],
    ['shield', /courage|brave|fear|protect|شجاعت|ترس|محافظ/i],
    ['stairs', /grow|level|step|progress|rise|رشد|پله|پیشرفت/i],
    ['arrow', /path|journey|direction|move|مسیر|راه|سفر|حرکت/i],
    ['loop', /habit|repeat|cycle|routine|consisten|عادت|تکرار|چرخه|پایدار|مداوم/i],
    ['leaf', /gentle|soft|nature|calm|peace|نرم|آرام|طبیعت|ملایم/i],
    ['sunrise', /morning|start|begin|dawn|صبح|شروع/i],
    ['moon', /sleep|night|rest|dream|خواب|شب|استراحت/i],
    ['trophy', /win|success|champion|victory|موفق|پیروز|قهرمان/i],
    ['dumbbell', /workout|gym|strong|discipline|تمرین|ورزش|قوی|انضباط/i],
    ['lighthouse', /guide|light|hope|راهنما|نور|امید/i],
    ['smile', /happy|joy|smile|شاد|لبخند/i],
    ['palm', /vacation|relax|آرامش|ساحل/i],
    ['house', /home|safe|خانه|امن/i],
    ['bolt', /energy|power|fast|انرژی|قدرت|سریع/i],
    ['rings', /connect|together|community|people|ارتباط|جمع|آدم‌ها/i],
    ['person', /yourself|myself|self|person|human|خود|آدم|شخص/i],
  ];
  const iconFor = (t, fb) => {
    const m = GICONS.find((q) => q[1].test(t));
    return m ? m[0] : fb || 'rings';
  };
  const mix = (a, b, t) => {
    const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
      A = p(a),
      B = p(b);
    return (
      '#' +
      A.map((v, i) =>
        Math.round(v + (B[i] - v) * t)
          .toString(16)
          .padStart(2, '0'),
      ).join('')
    );
  };
  const MONO = { green: GR, red: RD, white: WH };
  const gpick = (c, s) => {
    if (c.mode === 'custom') return s < 0 ? c.a : c.b;
    if (MONO[c.mode]) return MONO[c.mode];
    const neg = c.mode === 'swap' ? s >= 0 : s < 0;
    return neg ? RD : GR;
  };
  const gpair = (c, a, b) => {
    if (c.mode === 'custom') return [c.a, c.b];
    if (MONO[c.mode]) return [MONO[c.mode], MONO[c.mode]];
    const p = a > b ? [GR, RD] : [RD, GR];
    return c.mode === 'swap' ? p.reverse() : p;
  };
  const gramp = (c, t) =>
    c.mode === 'custom'
      ? mix(c.a, c.b, t)
      : MONO[c.mode]
        ? MONO[c.mode]
        : c.mode === 'swap'
          ? mix(GR, RD, t)
          : mix(RD, GR, t);
  const gclean = (s) => s.replace(/^[\s,;،؛:\-–—]+|[\s,;،؛:\-–—.!؟?]+$/g, '');
  const wrap = (t, n) => {
    const w = t.trim().split(/\s+/),
      L = [];
    let c = '';
    w.forEach((x) => {
      if ((c + ' ' + x).trim().length > n && c) {
        L.push(c);
        c = x;
      } else c = (c + ' ' + x).trim();
    });
    if (c) L.push(c);
    return L.join('\n');
  };
  const gfs = (n) => (n < 25 ? 60 : n < 50 ? 50 : n < 90 ? 42 : 34);
  function gparts(t) {
    let m;
    if (
      (m = t.match(/^(?:if|when)\s+(.+?)[,،]\s*(?:then\s+)?([\s\S]+)$/i)) ||
      (m = t.match(/^(?:اگر|وقتی)\s+(.+?)[،,]\s*([\s\S]+)$/))
    )
      return { k: 'ifthen', p: [gclean(m[1]), gclean(m[2])] };
    const L = t.split(/\n+/).map(gclean).filter(Boolean);
    if (L.length === 2) return { k: 'contrast', p: L };
    if (L.length === 1) {
      if (
        (m = t.match(
          /^(?:not\s+)?(.+?)[,;]?\s+(?:but|yet|however|vs\.?|versus|instead of|rather than)\s+([\s\S]+)$/i,
        )) ||
        (m = t.match(/^(.+?)[،,؛]?\s+(?:اما|ولی|بلکه|درحالیکه|در حالی که)\s+([\s\S]+)$/))
      )
        return { k: 'contrast', p: [gclean(m[1]), gclean(m[2])] };
      const S = t
        .split(/(?<=[.!?؟])\s+/)
        .map(gclean)
        .filter(Boolean);
      if (S.length === 2) return { k: 'contrast', p: S };
    }
    return null;
  }
  function gitems(t) {
    const L = t.split(/\n+/).map(gclean).filter(Boolean);
    if (L.length >= 3) return { a: L, arrow: false };
    const A = t
      .split(/\s*(?:→|->|=>|>)\s*|\s+(?:then|بعد)\s+/i)
      .map(gclean)
      .filter(Boolean);
    if (A.length >= 3) return { a: A, arrow: true };
    const C = t
      .split(/\s*[,،]\s*/)
      .map(gclean)
      .filter(Boolean);
    if (C.length >= 3) return { a: C, arrow: false };
    return null;
  }
  const gchunk = (t, n) => {
    const w = t.split(/\s+/),
      k = Math.max(1, Math.ceil(w.length / n)),
      r = [];
    for (let i = 0; i < w.length; i += k) r.push(w.slice(i, i + k).join(' '));
    return r;
  };
  const GNAME = {
    contrast: 'تقابل (دو ستون)',
    ifthen: 'اگر ← آنگاه',
    steps: 'پله‌ها',
    grid: 'شبکهٔ آیکن',
    growth: 'رشد',
    hero: 'نماد اصلی',
  };
  function gen(text, author, force, cc) {
    const t = text.trim(),
      sa = sc(t),
      o = [];
    let k = force && force !== 'auto' ? force : null,
      P2 = null,
      IT = null;
    if (!k) {
      P2 = gparts(t);
      if (P2) k = P2.k;
      else {
        IT = gitems(t);
        if (IT) {
          const short = IT.a.every((x) => x.split(/\s+/).length <= 4);
          k = !IT.arrow && IT.a.length >= 4 && short ? 'grid' : 'steps';
        } else
          k =
            /daily|habit|consisten|repeat|practice|compound|grow|every day|روزانه|عادت|تکرار|تمرین|پایدار|مداوم|رشد/i.test(
              t,
            )
              ? 'growth'
              : 'hero';
      }
    }
    if (k === 'contrast' || k === 'ifthen') {
      if (!P2) P2 = gparts(t);
      if (!P2 || P2.p.length < 2) {
        const c = gchunk(t, 2);
        P2 = { p: [c[0], c[1] || c[0]] };
      }
    }
    if (k === 'steps' || k === 'grid') {
      if (!IT) IT = gitems(t);
      if (!IT) IT = { a: gchunk(t, k === 'grid' ? 6 : 3) };
      IT.a = IT.a.slice(0, k === 'grid' ? 9 : 6);
    }
    const fa = /[\u0600-\u06FF]/.test(t),
      mx = (x, w) => (fa ? W - x - w : x);
    let dy = 0;
    if (k === 'contrast') {
      const [A, B] = P2.p,
        [ca, cb] = gpair(cc, sc(A), sc(B));
      dy = 230;
      o.push(
        P(
          W / 2,
          260,
          2,
          680,
          [
            [0, 0],
            [0, 1],
          ],
          '#444',
          2,
          1,
        ),
      );
      [
        [A, ca, 290, 'inward'],
        [B, cb, 790, 'outward'],
      ].forEach(([x, c, cx, fb]) => {
        cx = fa ? W - cx : cx;
        o.push(
          I(iconFor(x, fb), cx - 70, 280, 140, c),
          R(cx - 60, 470, 120, 6, c, 0, 1),
          T(cx, 700, wrap(x, 14), x.length < 20 ? 60 : x.length < 40 ? 50 : 40, WH, { w: 700 }),
        );
      });
    } else if (k === 'ifthen') {
      const [A, B] = P2.p,
        [ca, cb] = gpair(cc, sc(A), sc(B));
      dy = 200;
      o.push(
        R(mx(110, 250), 380, 250, 250, ca, 1),
        I(iconFor(A, 'inward'), mx(185, 100), 455, 100, ca),
        I(fa ? 'arrowL' : 'arrow', 440, 405, 200, WH),
        R(mx(720, 250), 380, 250, 250, cb),
        I(iconFor(B, 'outward'), mx(795, 100), 455, 100, cb),
        T(fa ? W - 235 : 235, 780, wrap(A, 12), 50, WH, { w: 700 }),
        T(fa ? W - 845 : 845, 780, wrap(B, 12), 50, WH, { w: 700 }),
      );
    } else if (k === 'steps') {
      const n = IT.a.length,
        bw = 900 / n;
      dy = 160;
      IT.a.forEach((x, i) => {
        const c = gramp(cc, n > 1 ? i / (n - 1) : 1),
          h = 140 + i * (480 / Math.max(1, n - 1)),
          X = mx(90 + i * bw, bw - 24),
          top = 900 - h,
          L = wrap(x, Math.max(6, Math.floor((bw - 20) / 22))),
          nl = L.split('\n').length;
        o.push(R(X, top, bw - 24, h, c), T(X + (bw - 24) / 2, top - 30 - nl * 23, L, 32));
      });
    } else if (k === 'growth') {
      const ws = [70, 110, 150, 190, 250];
      let x = 75;
      o.push(
        P(
          60,
          450,
          960,
          2,
          [
            [0, 0],
            [1, 0],
          ],
          '#444',
          2,
        ),
      );
      ws.forEach((w, i) => {
        o.push(O(mx(x, w), 450 - w / 2, w, w, gramp(cc, i / 4)));
        x += w + 40;
      });
      o.push(T(W / 2, 860, wrap(t, 24), gfs(t.length), WH, { w: 700 }));
    } else if (k === 'grid') {
      const n = IT.a.length,
        cols = n <= 4 ? 2 : 3,
        rows = Math.ceil(n / cols),
        FB = ['stairs', 'rings', 'arrow', 'nodes', 'target', 'shield', 'loop', 'hourglass', 'leaf'];
      dy = Math.round(640 - (215 + 400 + (rows - 1) * 280) / 2);
      IT.a.forEach((x, i) => {
        const c0 = i % cols,
          cx = (((fa ? cols - 1 - c0 : c0) + 0.5) * W) / cols,
          cy = 260 + Math.floor(i / cols) * 280;
        o.push(
          I(iconFor(x, FB[i % FB.length]), cx - 45, cy - 45, 90, gpick(cc, sc(x) || 1)),
          T(cx, cy + 110, wrap(x, 16), 32),
        );
      });
    } else {
      const L = wrap(t, 24),
        nl = L.split('\n').length,
        c = gpick(cc, sa || 1);
      dy = 60;
      o.push(
        O(290, 140, 500, 500, '#2a2a2a', 0, 1),
        I(iconFor(t, 'rings'), 390, 240, 300, c),
        R(440, 720, 200, 5, c, 0, 1),
        T(W / 2, 850 + nl * 34, L, gfs(t.length), WH, { w: 700 }),
      );
    }
    o.forEach((q) => {
      q.y += dy;
    });
    if (author) o.push(T(W / 2, 1230, author, 28, DM));
    return { objs: o, k, name: GNAME[k] };
  }
  /* رجیستری حساب‌ها: برای افزودن حساب تازه، یک ورودی دیگر به packs اضافه کن
     {label:'نام نمایشی', al:['نام‌های قابل تایپ'], tpls:[ {n:'اسم طرح', f:()=>[اشیاء]} ]} */
  return {
    W,
    H,
    GR,
    RD,
    WH,
    DM,
    IC,
    T,
    I,
    R,
    O,
    gen,
    GNAME,
    packs: {
      smart: {
        label: 'ساخت از متن',
        al: ['ساخت از متن', 'طرح ساز', 'طرح‌ساز', 'generator'],
        tpls: TPL,
      },
    },
  };
}
export function postEditor() {
  if (!document.getElementById('postfonts')) {
    const l = document.createElement('link');
    l.id = 'postfonts';
    l.rel = 'stylesheet';
    l.href =
      'https://fonts.googleapis.com/css2?family=Vazirmatn:wght@500;700;900&family=Inter:wght@400;500;700&display=swap';
    document.head.appendChild(l);
  }
  const { W, H, GR, RD, WH, IC, T, I, R, O, gen, GNAME, packs } = editorPacks();
  const PKG = packs[GL_PACK] || Object.values(packs)[0],
    TPL = PKG.tpls;
  const IMG = {};
  let objs = [],
    sel = -1,
    hist = [],
    fut = [],
    bg = '#000000',
    drag = null,
    tplI = 0,
    uid = 1;
  $('#view').innerHTML =
    `<h1>AAI Post Editor</h1><p class="lead">جمله‌ات را بنویس تا طرح ساخته شود؛ بعد هر متن، آیکن، شکل و تصویر را بکش، بزرگ/کوچک کن و ویرایش کن</p>
  <div class="row" style="gap:8px;align-items:center"><a class="btn" href="#post">← AAI Post</a><select id="tp" style="flex:1"></select></div>
  <details id="gd" ${GL_START === -1 || !TPL.length ? 'open' : ''} style="margin-top:10px"><summary class="label" style="cursor:pointer">✨ ساخت خودکار از روی متن</summary>
    <textarea id="gt" dir="auto" placeholder="جمله‌ات را بنویس؛ ساختار و آیکن از روی معنی انتخاب می‌شود" style="width:100%;min-height:90px;padding:10px;border-radius:12px;border:1px solid var(--line);background:var(--card);line-height:1.8"></textarea>
    <input id="ga" type="text" dir="auto" placeholder="گوینده یا عنوان (اختیاری)" style="margin-top:8px">
    <div class="row" style="gap:8px;margin-top:8px"><select id="gg" style="flex:1"><option value="auto">ساختار: خودکار</option>${Object.entries(
      GNAME,
    )
      .map(([k, v]) => `<option value="${k}">${v}</option>`)
      .join(
        '',
      )}</select><select id="gc" style="flex:1"><option value="auto">رنگ: بر اساس معنی</option><option value="swap">رنگ: معکوس</option><option value="green">همه سبز</option><option value="red">همه قرمز</option><option value="white">همه سفید</option><option value="custom">رنگ دلخواه</option></select></div>
    <div class="row" id="gcc" hidden style="gap:8px;margin-top:8px;align-items:center"><span class="label" style="margin:0">رنگ اول / دوم</span><input type="color" id="c1" value="#ff3b30" style="width:56px;height:38px"><input type="color" id="c2" value="#22e07a" style="width:56px;height:38px"></div>
    <p style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="btn primary" id="gb">بساز</button><span class="label" id="gn" style="margin:0"></span></p>
  </details>
  <canvas id="ec" width="${W}" height="${H}" style="width:100%;height:auto;border-radius:16px;border:1px solid var(--line);touch-action:none;background:#000;margin-top:10px"></canvas>
  <div class="row" style="margin-top:10px;flex-wrap:wrap;gap:8px"><button class="btn" id="un">↶ بازگشت</button><button class="btn" id="re">↷ جلو</button><button class="btn" id="aT">+ متن</button><button class="btn" id="aI">+ آیکن</button><button class="btn" id="aR">+ مستطیل</button><button class="btn" id="aO">+ دایره</button><button class="btn" id="aP">+ تصویر</button><input type="file" id="fi" accept="image/*" hidden></div>
  <div id="pn" class="note" style="margin-top:10px" hidden></div>
  <div class="label">لایه‌ها</div><div class="chips" id="ly"></div>
  <div class="row" style="margin-top:12px"><div style="flex:1"><div class="label" style="margin-top:0">پس‌زمینه</div><input type="color" id="bgc" value="#000000" style="width:100%;height:42px"></div></div>
  <p style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" id="sv">ذخیره تصویر (PNG)</button></p><div class="label" id="em"></div>`;
  const g = (id) => document.getElementById(id),
    cv = g('ec'),
    ctx = cv.getContext('2d');
  const isFa = (s) => /[\u0600-\u06FF]/.test(s);
  const fnt = (o) =>
    `${o.w || 500} ${o.s}px ${isFa(o.text || '') ? 'Vazirmatn' : 'Inter'}, Vazirmatn, sans-serif`;
  function tb(o) {
    ctx.font = fnt(o);
    const L = o.text.split('\n'),
      lh = o.s * 1.4,
      w = Math.max(...L.map((l) => ctx.measureText(l).width), 20);
    return { x: o.x - w / 2, y: o.y - lh / 2, w, h: L.length * lh, L, lh };
  }
  function box(o) {
    if (o.t === 'text') {
      const b = tb(o);
      return b;
    }
    if (o.t === 'brand') {
      ctx.font = `500 ${o.s}px Inter,sans-serif`;
      const w = ctx.measureText(o.text).width + 80;
      return { x: o.x - w / 2, y: o.y - o.s, w, h: o.s * 2 };
    }
    return { x: o.x, y: o.y, w: o.w, h: o.h };
  }
  function draw1(o) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (o.t === 'text') {
      const b = tb(o);
      ctx.font = fnt(o);
      ctx.fillStyle = o.c;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.direction = isFa(o.text) ? 'rtl' : 'ltr';
      b.L.forEach((l, i) => ctx.fillText(l, o.x, b.y + b.lh * (i + 0.5)));
    } else if (o.t === 'brand') {
      ctx.font = `500 ${o.s}px Inter,sans-serif`;
      const w = ctx.measureText(o.text).width,
        x0 = o.x - w / 2 - 60;
      [RD, WH, GR].forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(x0 + i * 18, o.y, 5, 0, 7);
        ctx.fill();
      });
      ctx.fillStyle = o.c;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(o.text, x0 + 44, o.y);
    } else if (o.t === 'icon') {
      ctx.translate(o.x, o.y);
      ctx.scale(o.w / 24, o.h / 24);
      ctx.strokeStyle = o.c;
      ctx.lineWidth = 1.7;
      ctx.stroke(new Path2D(IC[o.k] || IC.bolt));
    } else if (o.t === 'rect') {
      ctx.strokeStyle = o.c;
      ctx.lineWidth = 5;
      if (o.dash) ctx.setLineDash([10, 10]);
      if (o.fill) {
        ctx.fillStyle = o.c;
        ctx.fillRect(o.x, o.y, o.w, o.h);
      } else ctx.strokeRect(o.x, o.y, o.w, o.h);
    } else if (o.t === 'ellipse') {
      ctx.strokeStyle = o.c;
      ctx.lineWidth = 5;
      if (o.dash) ctx.setLineDash([10, 9]);
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2, 0, 0, 7);
      if (o.fill) {
        ctx.fillStyle = o.c;
        ctx.fill();
      } else ctx.stroke();
    } else if (o.t === 'poly') {
      ctx.strokeStyle = o.c;
      ctx.lineWidth = o.lw || 5;
      if (o.dash) ctx.setLineDash([14, 10]);
      ctx.beginPath();
      o.pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](o.x + p[0] * o.w, o.y + p[1] * o.h));
      ctx.stroke();
    } else if (o.t === 'img') {
      const im = IMG[o.src];
      if (im && im.complete) ctx.drawImage(im, o.x, o.y, o.w, o.h);
    }
    ctx.restore();
  }
  function render(ui) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    objs.forEach(draw1);
    if (ui && objs[sel]) {
      const b = box(objs[sel]);
      ctx.save();
      ctx.strokeStyle = '#4da3ff';
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 8]);
      ctx.strokeRect(b.x - 8, b.y - 8, b.w + 16, b.h + 16);
      ctx.setLineDash([]);
      ctx.fillStyle = '#4da3ff';
      ctx.fillRect(b.x + b.w + 2, b.y + b.h + 2, 26, 26);
      ctx.restore();
    }
  }
  const snap = () => {
    hist.push(JSON.stringify({ objs, bg }));
    if (hist.length > 60) hist.shift();
    fut = [];
  };
  const load = (s) => {
    const d = JSON.parse(s);
    objs = d.objs;
    bg = d.bg;
    g('bgc').value = bg.length === 7 ? bg : '#000000';
  };
  const nm = (o) =>
    o.t === 'text'
      ? o.text.split('\n')[0].slice(0, 14)
      : o.t === 'brand'
        ? 'امضا'
        : { icon: 'آیکن', rect: 'مستطیل', ellipse: 'دایره', poly: 'خط', img: 'تصویر' }[o.t];
  function ui() {
    g('ly').innerHTML = objs
      .map(
        (o, i) =>
          `<button class="chip" aria-pressed="${i === sel}" data-l="${i}">${nm(o)}</button>`,
      )
      .join('');
    g('tp').innerHTML = TPL.map(
      (q, i) => `<option value="${i}"${i === tplI ? ' selected' : ''}>${q.n}</option>`,
    ).join('');
    const o = objs[sel],
      p = g('pn');
    if (!o) {
      p.hidden = true;
      render(1);
      return;
    }
    p.hidden = false;
    let h = '';
    if (o.t === 'text' || o.t === 'brand')
      h += `<textarea id="pt" style="width:100%;min-height:64px;padding:8px;border-radius:10px;border:1px solid var(--line);background:var(--card)">${o.text.replace(/</g, '&lt;')}</textarea>`;
    h += `<div class="row" style="gap:8px;align-items:center;margin-top:8px">`;
    if (o.t !== 'img')
      h += `<input type="color" id="pc" value="${/^#[0-9a-f]{6}$/i.test(o.c) ? o.c : '#ffffff'}" style="width:48px;height:38px">`;
    if (o.t === 'text' || o.t === 'brand')
      h += `<input type="range" id="ps" min="14" max="140" value="${o.s}" style="flex:1">`;
    h += `<button class="btn" id="pd">کپی</button><button class="btn" id="pu">↑</button><button class="btn" id="pw">↓</button><button class="btn" id="px">حذف</button></div>`;
    p.innerHTML = h;
    render(1);
    const ch = (id, fn, ev) => {
      const e = g(id);
      if (!e) return;
      let first = true;
      e.addEventListener(ev || 'input', () => {
        if (first) {
          snap();
          first = false;
        }
        fn(e);
        render(1);
      });
    };
    ch('pt', (e) => {
      o.text = e.value;
    });
    ch('pc', (e) => {
      o.c = e.value;
    });
    ch('ps', (e) => {
      o.s = +e.value;
    });
    g('pd').onclick = () => {
      snap();
      const c = JSON.parse(JSON.stringify(o));
      c.x += 30;
      c.y += 30;
      objs.push(c);
      sel = objs.length - 1;
      ui();
    };
    g('pu').onclick = () => {
      if (sel < objs.length - 1) {
        snap();
        [objs[sel], objs[sel + 1]] = [objs[sel + 1], objs[sel]];
        sel++;
        ui();
      }
    };
    g('pw').onclick = () => {
      if (sel > 0) {
        snap();
        [objs[sel], objs[sel - 1]] = [objs[sel - 1], objs[sel]];
        sel--;
        ui();
      }
    };
    g('px').onclick = () => {
      snap();
      objs.splice(sel, 1);
      sel = -1;
      ui();
    };
  }
  function pos(e) {
    const r = cv.getBoundingClientRect();
    return [((e.clientX - r.left) * W) / r.width, ((e.clientY - r.top) * H) / r.height];
  }
  function hit(x, y) {
    const o = objs[sel];
    if (o) {
      const b = box(o);
      if (x > b.x + b.w && x < b.x + b.w + 34 && y > b.y + b.h && y < b.y + b.h + 34)
        return { i: sel, rs: 1 };
    }
    for (let i = objs.length - 1; i >= 0; i--) {
      const b = box(objs[i]),
        pd = 14;
      if (x >= b.x - pd && x <= b.x + b.w + pd && y >= b.y - pd && y <= b.y + b.h + pd)
        return { i };
    }
    return null;
  }
  cv.addEventListener('pointerdown', (e) => {
    const [x, y] = pos(e),
      h = hit(x, y);
    if (!h) {
      sel = -1;
      ui();
      return;
    }
    sel = h.i;
    snap();
    const o = objs[sel],
      b = box(o);
    drag = { rs: h.rs, x, y, ox: o.x, oy: o.y, ow: o.w, oh: o.h, os: o.s, bw: b.w, bh: b.h };
    cv.setPointerCapture(e.pointerId);
    ui();
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const [x, y] = pos(e),
      o = objs[sel],
      dx = x - drag.x,
      dy = y - drag.y;
    if (drag.rs) {
      if (o.t === 'text' || o.t === 'brand')
        o.s = Math.max(14, Math.round((drag.os * (drag.bw + dx)) / drag.bw));
      else {
        o.w = Math.max(20, drag.ow + dx);
        o.h = o.t === 'icon' ? o.w : Math.max(20, drag.oh + dy);
      }
    } else {
      o.x = Math.round(drag.ox + dx);
      o.y = Math.round(drag.oy + dy);
    }
    render(1);
  });
  const up = () => {
    if (drag) {
      drag = null;
      ui();
    }
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  g('ly').onclick = (e) => {
    const b = e.target.closest('[data-l]');
    if (b) {
      sel = +b.dataset.l;
      ui();
    }
  };
  g('tp').onchange = (e) => setT(+e.target.value);
  function setT(i) {
    tplI = i;
    snap();
    bg = '#000000';
    g('bgc').value = bg;
    objs = TPL[i].f();
    sel = -1;
    ui();
  }
  const add = (o) => {
    snap();
    objs.push(o);
    sel = objs.length - 1;
    ui();
  };
  g('aT').onclick = () => add(T(W / 2, H / 2, 'متن جدید', 48));
  g('aI').onclick = () => {
    const ks = Object.keys(IC);
    const o = objs[sel];
    if (o && o.t === 'icon') {
      snap();
      o.k = ks[(ks.indexOf(o.k) + 1) % ks.length];
      ui();
    } else add(I(ks[0], W / 2 - 50, H / 2 - 50, 100, GR));
  };
  g('aR').onclick = () => add(R(W / 2 - 100, H / 2 - 100, 200, 200, GR));
  g('aO').onclick = () => add(O(W / 2 - 100, H / 2 - 100, 200, 200, WH));
  g('aP').onclick = () => g('fi').click();
  g('fi').onchange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      const im = new Image(),
        k = 'img' + uid++;
      im.onload = () => {
        IMG[k] = im;
        const s = Math.min(700 / im.width, 700 / im.height);
        add({
          t: 'img',
          src: k,
          x: W / 2 - (im.width * s) / 2,
          y: H / 2 - (im.height * s) / 2,
          w: im.width * s,
          h: im.height * s,
        });
      };
      im.src = r.result;
    };
    r.readAsDataURL(f);
    e.target.value = '';
  };
  g('un').onclick = () => {
    if (!hist.length) return;
    fut.push(JSON.stringify({ objs, bg }));
    load(hist.pop());
    sel = -1;
    ui();
  };
  g('re').onclick = () => {
    if (!fut.length) return;
    hist.push(JSON.stringify({ objs, bg }));
    load(fut.pop());
    sel = -1;
    ui();
  };
  g('bgc').oninput = (e) => {
    snap();
    bg = e.target.value;
    render(1);
  };
  g('sv').onclick = () => {
    render(0);
    cv.toBlob((b) => {
      const u = URL.createObjectURL(b),
        a = document.createElement('a');
      a.href = u;
      a.download = 'post.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 4000);
      g('em').textContent = 'ذخیره شد.';
      render(1);
    }, 'image/png');
  };
  Promise.all(['500 30px Inter', '500 30px Vazirmatn'].map((f) => document.fonts.load(f, 'Aب')))
    .catch(() => {})
    .then(() => {
      if (g('ec')) render(1);
    });
  const runGen = () => {
    const t = g('gt').value.trim();
    if (!t) return;
    snap();
    const r = gen(t, g('ga').value.trim(), g('gg').value, {
      mode: g('gc').value,
      a: g('c1').value,
      b: g('c2').value,
    });
    objs = r.objs;
    bg = '#000000';
    g('bgc').value = bg;
    sel = -1;
    ui();
    g('gn').textContent = 'ساختار: ' + r.name;
  };
  g('gb').onclick = runGen;
  ['gg', 'gc', 'c1', 'c2'].forEach(
    (id) =>
      (g(id).onchange = () => {
        g('gcc').hidden = g('gc').value !== 'custom';
        runGen();
      }),
  );
  if (!TPL.length) g('tp').hidden = true;
  if (GL_START === -1 || !TPL.length) {
    g('gt').value = 'Stop trying to impress.\nStart attracting.';
    runGen();
  } else setT(Math.max(0, GL_START || 0));
  hist = [];
}
