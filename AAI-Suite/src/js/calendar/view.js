/* صفحه‌ی تقویم: ماه، تولدها، تبدیل، فاصله، شمارش معکوس و تم‌ها */
import { $, esc, fa, store } from '../core/dom.js';
import { MAX_RANGE, nextAnnual, workdays } from './count.js';
import {
  G_MONTHS,
  H_MONTHS,
  MONTHS,
  WEEKDAYS,
  greg,
  gregDay,
  jalali,
  jalaliDay,
  jalaliLength,
  span,
  today,
  weekday,
} from './dates.js';
import { hijri, holiday, isOfficialYear } from './holidays.js';
import { ics, permission, reminders } from './remind.js';
import { THEMES, decor, setTheme, theme, themeStyle } from './themes.js';

const TABS = [
  ['month', 'تقویم'],
  ['birth', 'تولدها'],
  ['notes', 'یادآوری و یادداشت'],
  ['convert', 'تبدیل'],
  ['diff', 'فاصله و سن'],
  ['count', 'شمارش معکوس'],
  ['theme', 'تم'],
];
let tab = 'month',
  shown = null, // {y, m} ماه نمایش‌داده‌شده
  picked = null;

const list = (key) => {
  const v = store.get(key, []);
  return Array.isArray(v) ? v : [];
};
export const jText = (day) => {
  const p = jalali(day);
  return `${fa(p.d)} ${MONTHS[p.m - 1]} ${fa(p.y)}`;
};
const gText = (day) => {
  const p = greg(day);
  return `${p.d} ${G_MONTHS[p.m - 1]} ${p.y}`;
};
export const hText = (day) => {
  const p = hijri(day);
  return `${fa(p.d)} ${H_MONTHS[p.m - 1]} ${fa(p.y)}`;
};

/* ---------- ورودی تاریخ (شمسی، میلادی یا قمری) ---------- */
const opts = (names, sel) =>
  names
    .map((n, i) => `<option value="${i + 1}"${i + 1 === sel ? ' selected' : ''}>${n}</option>`)
    .join('');
const NAMES = { j: MONTHS, g: G_MONTHS, h: H_MONTHS };
const read = { j: jalali, g: greg, h: hijri };
function dateFields(id, day = today(), kind = 'j') {
  const p = read[kind](day);
  return `<span class="cal-date" data-date="${id}" data-kind="${kind}">
    <input type="number" inputmode="numeric" data-d="d" value="${p.d}" min="1" max="31" aria-label="روز">
    <select data-d="m" aria-label="ماه">${opts(NAMES[kind], p.m)}</select>
    <input type="number" inputmode="numeric" data-d="y" value="${p.y}" aria-label="سال"></span>`;
}
function toDay(kind, y, m, d) {
  if (kind === 'j') return jalaliDay(y, m, d);
  if (kind === 'g') {
    const day = gregDay(y, m, d),
      p = greg(day);
    return y >= 1800 && y <= 2200 && p.m === m && p.d === d ? day : null;
  }
  if (!(y >= 1250 && y <= 1600)) return null;
  const guess = Math.round(gregDay(622, 7, 19) + (y - 1) * 354.367 + (m - 1) * 29.53 + d - 1);
  for (let k = -8; k <= 8; k++) {
    const h = hijri(guess + k);
    if (h.y === y && h.m === m && h.d === d) return guess + k;
  }
  return null;
}
function readDate(id) {
  const box = $(`[data-date="${id}"]`),
    v = (k) => Number(box.querySelector(`[data-d="${k}"]`).value);
  return toDay(box.dataset.kind, v('y'), v('m'), v('d'));
}
const fold = (n) => `<b>${fa(n)}</b>`;
const spanText = (a, b) => {
  const s = span(Math.min(a, b), Math.max(a, b));
  return `${fa(s.years)} سال و ${fa(s.months)} ماه و ${fa(s.days)} روز`;
};

/* ---------- ماه ---------- */
function monthPanel() {
  const now = today();
  shown ||= { y: jalali(now).y, m: jalali(now).m };
  const { y, m } = shown,
    first = jalaliDay(y, m, 1),
    births = list('birthdays'),
    events = list('countdowns'),
    memos = [
      ...list('notes').map((n) => ({ day: n.day, label: `📝 ${esc(n.text)}` })),
      ...reminders().map((r) => ({ day: dayOf(r.at), label: `⏰ ${clock(r.at)} ${esc(r.name)}` })),
    ];
  picked ??= now;
  const cells = Array.from({ length: jalaliLength(y, m) }, (_, i) => {
    const day = first + i,
      off = holiday(day) || weekday(day) === 6,
      cake = births.some((b) => nextAnnual(b.m, b.d, day) === day),
      flag = events.some((e) => e.day === day),
      memo = memos.some((x) => x.day === day);
    return `<button type="button" data-day="${day}" class="cal-day${cake || flag || memo ? ' marked' : ''}${off ? ' off' : ''}${day === now ? ' now' : ''}" aria-pressed="${day === picked}">
      <b>${fa(i + 1)}</b><small dir="ltr">${greg(day).d}</small><small>${fa(hijri(day).d)}</small>${cake ? '<em>🎂</em>' : flag ? '<em>📌</em>' : memo ? '<em>📝</em>' : ''}</button>`;
  });
  const notes = [
    holiday(picked) && `<span class="cal-off">تعطیل: ${holiday(picked)}</span>`,
    ...births
      .filter((b) => nextAnnual(b.m, b.d, picked) === picked)
      .map((b) => `<span>🎂 تولد ${esc(b.name)}</span>`),
    ...events.filter((e) => e.day === picked).map((e) => `<span>📌 ${esc(e.name)}</span>`),
  ].filter(Boolean);
  return `<div class="cal-nav"><button type="button" data-move="-1" aria-label="ماه قبل">›</button><strong>${MONTHS[m - 1]} ${fa(y)}</strong><button type="button" data-move="1" aria-label="ماه بعد">‹</button><button type="button" data-move="0">امروز</button></div>
    <div class="cal-grid">${WEEKDAYS.map((w) => `<span class="cal-wd">${w === 'سه‌شنبه' ? 'سه' : w === 'پنجشنبه' ? 'پنج' : w.replace('شنبه', '') || 'ش'}</span>`).join('')}${'<span></span>'.repeat(weekday(first))}${cells.join('')}</div>
    <div class="cal-info"><strong>${WEEKDAYS[weekday(picked)]} ${jText(picked)}</strong><small dir="ltr">${gText(picked)}</small><small>${hText(picked)}</small>${notes.join('')}</div>
    <form id="qform" class="cal-form"><label>یادداشت یا یادآوری برای ${jText(picked)}<input name="what" maxlength="80" required></label>
    <label>ساعت (برای یادآوری؛ خالی یعنی یادداشت)<input type="time" name="time"></label><button class="cal-go">ذخیره</button><output></output></form>
    ${memoItems()
      .filter((x) => x.day === picked)
      .map(memoRow)
      .join('')}
    <details class="cal-month"><summary>همه‌ی موارد ${MONTHS[m - 1]}</summary>${
      memoItems()
        .filter((x) => x.day >= first && x.day < first + jalaliLength(y, m))
        .map(memoRow)
        .join('') || '<p class="cal-hint">موردی ثبت نشده است.</p>'
    }</details>
    ${isOfficialYear(y) ? '' : '<p class="cal-hint">تعطیلات این سال برآورد محاسباتی است و مناسبت‌های قمری ممکن است یک روز اختلاف داشته باشند.</p>'}`;
}

/* ---------- تولدها ---------- */
function birthPanel() {
  const now = today();
  const rows = list('birthdays')
    .map((b) => ({ ...b, next: nextAnnual(b.m, b.d, now) }))
    .sort((a, b) => a.next - b.next);
  return `<form id="bform" class="cal-form"><label>نام<input name="who" maxlength="40" required></label>
    <label>تاریخ تولد (شمسی)${dateFields('birth', jalaliDay(1380, 1, 1))}</label>
    <button class="cal-go">ذخیره</button><output></output></form>
    ${
      rows
        .map((b) => {
          const left = b.next - now,
            age = jalali(b.next).y - b.y;
          return `<div class="cal-row"><div><strong>${esc(b.name)}</strong><small>${fa(b.d)} ${MONTHS[b.m - 1]} ${fa(b.y)}</small></div>
        <div><b>${left ? `${fa(left)} روز مانده` : '🎉 امروز'}</b><small>${fa(age)} سالگی</small></div>
        <button type="button" data-del="birthdays" data-id="${b.id}" aria-label="حذف">×</button></div>`;
        })
        .join('') || '<p class="cal-hint">هنوز تولدی ثبت نشده است.</p>'
    }
    <div class="cal-backup"><button type="button" id="bexport">پشتیبان‌گیری</button><label>بازیابی<input type="file" id="bimport" accept="application/json,.json" hidden></label></div>
    <p class="cal-hint">داده‌ها فقط روی همین دستگاه می‌ماند؛ برای انتقال یا پاک‌شدن مرورگر، فایل پشتیبان بگیرید.</p>`;
}

/* ---------- یادآوری و یادداشت ---------- */
const PERMISSION = {
  granted: 'اعلان فعال است.',
  denied: 'اعلان مسدود است؛ از تنظیمات مرورگر اجازه بدهید.',
  none: 'این مرورگر اعلان ندارد.',
};
const dayOf = (ms) => {
  const d = new Date(ms);
  return gregDay(d.getFullYear(), d.getMonth() + 1, d.getDate());
};
const clock = (ms) =>
  new Date(ms).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
const delButton = (key, id) =>
  `<button type="button" data-del="${key}" data-id="${id}" aria-label="حذف">×</button>`;
/* همه‌ی یادداشت‌ها و یادآوری‌ها، مرتب بر اساس روز */
const memoItems = () =>
  [
    ...list('notes').map((n) => ({ key: 'notes', id: n.id, day: n.day, at: 0, text: n.text })),
    ...reminders().map((r) => ({
      key: 'reminders',
      id: r.id,
      day: dayOf(r.at),
      at: r.at,
      text: r.name,
    })),
  ].sort((a, b) => a.day - b.day || a.at - b.at);
const memoRow = (x) =>
  `<div class="cal-row"><div><strong>${x.at ? '⏰' : '📝'} ${esc(x.text)}</strong><small>${jText(x.day)}${x.at ? ` · ${clock(x.at)}` : ''}</small></div>
    ${x.at ? `<button type="button" data-ics="${x.id}">تقویم گوشی</button>` : ''}${delButton(x.key, x.id)}</div>`;
const monthRange = (y, m) => [jalaliDay(y, m, 1), jalaliDay(y, m, 1) + jalaliLength(y, m) - 1];
const RANGES = [
  ['all', 'همه'],
  ['month', 'این ماه'],
  ['next', 'ماه بعد'],
  ['custom', 'بازه‌ی دلخواه'],
];
let query = '',
  range = 'all';
const plain = (t) => t.replace(/ي/g, 'ی').replace(/ك/g, 'ک').toLowerCase();
function memoList() {
  let from = -Infinity,
    to = Infinity;
  if (range === 'month' || range === 'next') {
    const p = jalali(today()),
      i = p.y * 12 + p.m - 1 + (range === 'next' ? 1 : 0);
    [from, to] = monthRange(Math.floor(i / 12), (i % 12) + 1);
  } else if (range === 'custom') {
    from = readDate('mfrom') ?? from;
    to = readDate('mto') ?? to;
  }
  $('#mcustom').hidden = range !== 'custom';
  const found = memoItems().filter(
    (x) => x.day >= from && x.day <= to && plain(x.text).includes(plain(query.trim())),
  );
  $('#mlist').innerHTML = found.map(memoRow).join('') || '<p class="cal-hint">موردی پیدا نشد.</p>';
}

function notesPanel() {
  const state = permission();
  const send = /Android/i.test(navigator.userAgent)
    ? `<a class="cal-go cal-send" href="${widgetLink()}">فرستادن به ویجت گوشی</a><p class="cal-hint">نسخه‌ی تازه‌ی ویجت باید نصب باشد. بعد از هر تغییر دوباره بفرستید.</p>`
    : '<p class="cal-hint">برای فرستادن به ویجت، تقویم را در گوشی اندروید باز کنید.</p>';
  return `${send}<h3>یادآوری</h3>
    <p class="cal-hint">${PERMISSION[state] || '<button type="button" class="cal-go" id="allow">اجازه‌ی اعلان</button>'}</p>
    <form id="rform" class="cal-form"><label>متن<input name="what" maxlength="80" required></label>
    <label>تاریخ${dateFields('remind')}</label><label>ساعت<input type="time" name="time" value="09:00" required></label>
    <button class="cal-go">ذخیره</button><output></output></form>
    <p class="cal-hint">اعلان فقط وقتی برنامه باز است می‌آید. برای زنگ در حالت بسته، «افزودن به تقویم گوشی» را بزنید.</p>
    <h3>یادداشت</h3>
    <p class="cal-warn">⚠️ یادداشت‌ها و یادآوری‌ها فقط در همین مرورگر می‌مانند و با پاک کردن داده‌های مرورگر از بین می‌روند. از تب «تولدها» پشتیبان بگیرید.</p>
    <form id="nform" class="cal-form"><label>یادداشت<textarea name="what" maxlength="500" rows="3" required></textarea></label>
    <label>تاریخ${dateFields('note', picked ?? today())}</label><button class="cal-go">ذخیره</button><output></output></form>
    <h3>جست‌وجو و فهرست</h3>
    <div class="cal-form"><label>جست‌وجو<input type="search" id="msearch" value="${esc(query)}"></label>
    <label>بازه<select id="mrange">${RANGES.map(([k, n]) => `<option value="${k}"${k === range ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <div class="cal-form" id="mcustom"><label>از${dateFields('mfrom')}</label><label>تا${dateFields('mto', today() + 30)}</label></div>
    <div id="mlist"></div>`;
}
/* فقط موارد امروز به بعد به ویجت اندروید فرستاده می‌شود */
function widgetLink() {
  const iso = (day) => {
    const g = greg(day);
    return `${g.y}-${String(g.m).padStart(2, '0')}-${String(g.d).padStart(2, '0')}`;
  };
  const items = [
    ...list('notes').map((n) => ({ day: n.day, text: n.text })),
    ...reminders().map((r) => ({ day: dayOf(r.at), text: `⏰ ${clock(r.at)} ${r.name}` })),
  ]
    .filter((x) => x.day >= today())
    .sort((a, b) => a.day - b.day)
    .slice(0, 10)
    .map((x) => [iso(x.day), x.text.slice(0, 60)]);
  const data = encodeURIComponent(JSON.stringify(items));
  return `intent://sync?d=${data}#Intent;scheme=aaiwidget;package=ir.amin.widget;end`;
}
function download(text, type, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ---------- تبدیل ---------- */
let kind = 'j';
const convertPanel = () =>
  `<div class="cal-form"><label>تقویم ورودی<select id="ckind">${[
    ['j', 'شمسی'],
    ['g', 'میلادی'],
    ['h', 'قمری'],
  ]
    .map(([v, n]) => `<option value="${v}"${v === kind ? ' selected' : ''}>${n}</option>`)
    .join(
      '',
    )}</select></label><label>تاریخ${dateFields('conv', today(), kind)}</label></div><div class="cal-result" id="cout" aria-live="polite"></div>`;
function convert() {
  const day = readDate('conv');
  $('#cout').innerHTML =
    day == null
      ? 'این تاریخ وجود ندارد.'
      : `<strong>${WEEKDAYS[weekday(day)]}</strong><span>شمسی: ${jText(day)}</span><span>میلادی: <bdi dir="ltr">${gText(day)}</bdi></span><span>قمری: ${hText(day)}</span>${holiday(day) ? `<span class="cal-off">تعطیل: ${holiday(day)}</span>` : ''}`;
}

/* ---------- فاصله و سن ---------- */
const diffPanel =
  () => `<div class="cal-form"><label>از${dateFields('from')}</label><label>تا${dateFields('to', today() + 30)}</label></div>
  <div class="cal-result" id="dout" aria-live="polite"></div>
  <div class="cal-form"><label>تعطیل افزوده (اعلامی، استانی یا شرکتی)${dateFields('extra')}</label><button type="button" class="cal-go" id="addoff">افزودن</button></div>
  <div class="cal-chips">${list('offdays')
    .sort((a, b) => a.day - b.day)
    .map(
      (o) =>
        `<button type="button" data-del="offdays" data-id="${o.id}">${jText(o.day)} ×</button>`,
    )
    .join('')}</div>
  <h3>محاسبه‌ی سن</h3><div class="cal-form"><label>تاریخ تولد${dateFields('age', jalaliDay(1370, 1, 1))}</label></div><div class="cal-result" id="aout" aria-live="polite"></div>`;
function diff() {
  const a = readDate('from'),
    b = readDate('to'),
    out = $('#dout');
  if (a == null || b == null) out.textContent = 'تاریخ نامعتبر است.';
  else if (Math.abs(b - a) > MAX_RANGE) out.textContent = 'بازه بیش از ۵۰ سال است.';
  else {
    const r = workdays(
      a,
      b,
      list('offdays').map((o) => o.day),
    );
    const years = [...new Set([jalali(Math.min(a, b)).y, jalali(Math.max(a, b)).y])];
    out.innerHTML = `<span>اختلاف: ${fold(Math.abs(b - a))} روز (${spanText(a, b)})</span>
      <span>روز تقویمی با احتساب ابتدا و انتها: ${fold(r.total)}</span>
      <span class="cal-big">روز کاری بدون جمعه و تعطیلات رسمی: ${fold(r.noFri)}</span>
      <span class="cal-big">روز کاری بدون پنجشنبه، جمعه و تعطیلات رسمی: ${fold(r.noThuFri)}</span>
      <small>جمعه: ${fa(r.fridays)} · پنجشنبه: ${fa(r.thursdays)} · تعطیل رسمی و افزوده: ${fa(r.holidays.length)}</small>
      ${r.holidays.length ? `<details><summary>فهرست تعطیلات بازه</summary>${r.holidays.map((h) => `<small>${jText(h.day)} (${WEEKDAYS[weekday(h.day)]}) — ${h.name}</small>`).join('')}</details>` : ''}
      ${years.every(isOfficialYear) ? '' : '<small>بخشی از بازه خارج از ۱۴۰۵ و ۱۴۰۶ است؛ تعطیلات آن برآوردی است.</small>'}`;
  }
}
function age() {
  const born = readDate('age'),
    now = today(),
    out = $('#aout');
  if (born == null || born > now) {
    out.textContent = 'تاریخ تولد نامعتبر است.';
    return;
  }
  const p = jalali(born),
    next = nextAnnual(p.m, p.d, now);
  out.innerHTML = `<span class="cal-big">${spanText(born, now)}</span><span>${fold(now - born)} روز زندگی · ${WEEKDAYS[weekday(born)]} به دنیا آمده</span><span>${next === now ? '🎉 تولدت مبارک' : `تا تولد بعدی ${fold(next - now)} روز`}</span>`;
}

/* ---------- شمارش معکوس ---------- */
function countPanel() {
  const now = today();
  return `<form id="eform" class="cal-form"><label>مناسبت<input name="what" maxlength="50" required></label><label>تاریخ${dateFields('event', now + 7)}</label><button class="cal-go">ذخیره</button><output></output></form>
    ${
      list('countdowns')
        .sort((a, b) => a.day - b.day)
        .map(
          (e) =>
            `<div class="cal-row"><div><strong>${esc(e.name)}</strong><small>${jText(e.day)}</small></div><div><b>${e.day > now ? `${fa(e.day - now)} روز مانده` : e.day < now ? `${fa(now - e.day)} روز گذشته` : '🎯 امروز'}</b></div><button type="button" data-del="countdowns" data-id="${e.id}" aria-label="حذف">×</button></div>`,
        )
        .join('') || '<p class="cal-hint">مناسبتی ثبت نشده است.</p>'
    }`;
}

/* ---------- تم ---------- */
const themePanel = () =>
  [...new Set(THEMES.map((t) => t.age))]
    .map(
      (group) =>
        `<h3>${group}</h3><div class="cal-themes">${THEMES.filter((t) => t.age === group)
          .map(
            (t) =>
              `<button type="button" data-theme-id="${t.id}" style="${themeStyle(t)}" aria-pressed="${t.id === theme().id}"><span>${Array.from(new Intl.Segmenter().segment(t.deco))[0]?.segment || 'Aa'}</span>${t.name}</button>`,
          )
          .join('')}</div>`,
    )
    .join('');

const PANELS = {
  month: monthPanel,
  birth: birthPanel,
  notes: notesPanel,
  convert: convertPanel,
  diff: diffPanel,
  count: countPanel,
  theme: themePanel,
};

const WIDGET_GUIDE = `<details class="cal-card cal-widget"><summary>📱 ویجت تقویم برای گوشی (اندروید)</summary>
  <a class="cal-go" href="https://github.com/amin3200/AI-TOOLS/releases/download/widget-v0.1/app-debug.apk">دانلود ویجت</a>
  <ol><li>فایل دانلودشده را باز کنید و اگر گوشی پرسید، اجازه‌ی نصب بدهید.</li>
  <li>انگشت را روی جای خالی صفحه‌ی اصلی نگه دارید و «ویجت‌ها» را بزنید.</li>
  <li>ویجت «تقویم» یا «نقل‌قول‌ها» را به صفحه بکشید.</li></ol>
  <p class="cal-hint">اگر نصب نشد، نسخه‌ی قبلی را حذف و دوباره نصب کنید. برای دیدن یادداشت‌ها و یادآوری‌ها در ویجت، از تب «یادآوری و یادداشت» آن‌ها را بفرستید.</p></details>`;

function paint() {
  const root = $('#cal');
  root.style.cssText = themeStyle();
  root.dataset.theme = theme().id;
  root.innerHTML = `${decor()}<div class="cal-head"><strong>${WEEKDAYS[weekday(today())]} ${jText(today())}</strong><small dir="ltr">${gText(today())}</small><small>${hText(today())}</small></div>
    <div class="cal-tabs" role="tablist">${TABS.map(([k, n]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${k === tab}">${n}</button>`).join('')}</div>
    <div class="cal-card">${PANELS[tab]()}</div>${WIDGET_GUIDE}`;
  if (tab === 'notes') memoList();
  if (tab === 'convert') convert();
  if (tab === 'diff') {
    diff();
    age();
  }
}

function saveMemo(form) {
  const quick = form.id === 'qform',
    isReminder = form.id === 'rform' || (quick && !!form.elements.time.value),
    day = quick ? picked : readDate(isReminder ? 'remind' : 'note'),
    text = form.elements.what.value.trim();
  const fail = (message) => (form.querySelector('output').textContent = message);
  if (day == null || !text) return fail('متن و تاریخ معتبر وارد کنید.');
  if (!isReminder) add('notes', { day, text });
  else {
    const g = greg(day),
      [h, min] = form.elements.time.value.split(':').map(Number),
      at = new Date(g.y, g.m - 1, g.d, h, min).getTime();
    if (!(at > Date.now())) return fail('زمان یادآوری باید در آینده باشد.');
    add('reminders', { name: text, at });
  }
  paint();
}

const add = (key, item) =>
  store.set(key, [
    ...list(key),
    { id: crypto.randomUUID?.() || String(Math.random()).slice(2), ...item },
  ]);
const validId = (s) => typeof s === 'string' && /^[\w-]{1,40}$/.test(s);
/* فقط رکوردهای سالم از فایل پشتیبان پذیرفته می‌شود */
export function mergeBackup(text) {
  const data = JSON.parse(text);
  const clean = {
    birthdays: (b) =>
      typeof b.name === 'string' &&
      jalaliDay(b.y, b.m, b.d) != null && {
        id: b.id,
        name: b.name.slice(0, 40),
        y: b.y,
        m: b.m,
        d: b.d,
      },
    countdowns: (e) =>
      typeof e.name === 'string' &&
      Number.isInteger(e.day) && { id: e.id, name: e.name.slice(0, 50), day: e.day },
    offdays: (o) => Number.isInteger(o.day) && { id: o.id, day: o.day },
    notes: (n) =>
      typeof n.text === 'string' &&
      Number.isInteger(n.day) && { id: n.id, day: n.day, text: n.text.slice(0, 500) },
    reminders: (r) =>
      typeof r.name === 'string' &&
      Number.isFinite(r.at) && {
        id: r.id,
        name: r.name.slice(0, 80),
        at: r.at,
        done: r.done === true,
      },
  };
  for (const [key, check] of Object.entries(clean)) {
    const have = list(key),
      ids = new Set(have.map((x) => x.id));
    const fresh = (Array.isArray(data[key]) ? data[key] : [])
      .map((x) => x && validId(x.id) && !ids.has(x.id) && check(x))
      .filter(Boolean);
    store.set(key, [...have, ...fresh]);
  }
}
function backup() {
  const data = {
    birthdays: list('birthdays'),
    countdowns: list('countdowns'),
    offdays: list('offdays'),
    notes: list('notes'),
    reminders: reminders(),
  };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  a.download = 'aai-calendar.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function calendar() {
  $('#view').innerHTML = '<h1>تقویم</h1><div id="cal" class="cal"></div>';
  const root = $('#cal');
  root.onclick = (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    const d = t.dataset;
    if (d.tab) tab = d.tab;
    else if (d.day) picked = Number(d.day);
    else if (d.move !== undefined) {
      if (d.move === '0') {
        shown = null;
        picked = today();
      } else {
        const i = shown.y * 12 + shown.m - 1 + Number(d.move),
          y = Math.floor(i / 12);
        if (y < 1300 || y > 1500) return;
        shown = { y, m: (i % 12) + 1 };
        picked = jalaliDay(y, shown.m, 1);
      }
    } else if (d.themeId) setTheme(d.themeId);
    else if (d.del)
      store.set(
        d.del,
        list(d.del).filter((x) => x.id !== d.id),
      );
    else if (t.id === 'addoff') {
      const day = readDate('extra');
      if (day == null) return;
      add('offdays', { day });
    } else if (t.id === 'bexport') return backup();
    else if (t.id === 'allow') return void Notification.requestPermission().then(paint);
    else if (d.ics) {
      const r = reminders().find((x) => x.id === d.ics);
      return r && download(ics(r), 'text/calendar', 'reminder.ics');
    } else return;
    paint();
  };
  root.onsubmit = (e) => {
    e.preventDefault();
    const form = e.target;
    if (['rform', 'nform', 'qform'].includes(form.id)) return saveMemo(form);
    const birth = form.id === 'bform',
      day = readDate(birth ? 'birth' : 'event'),
      name = form.elements[birth ? 'who' : 'what'].value.trim();
    if (day == null || !name) {
      form.querySelector('output').textContent = 'نام و تاریخ معتبر وارد کنید.';
      return;
    }
    if (birth) add('birthdays', { name, ...jalali(day) });
    else add('countdowns', { name, day });
    paint();
  };
  root.oninput = (e) => {
    if (e.target.id === 'msearch') query = e.target.value;
    if (e.target.id === 'mrange') range = e.target.value;
    if (e.target.closest('#mcustom') || ['msearch', 'mrange'].includes(e.target.id))
      return memoList();
    if (e.target.id === 'ckind') {
      kind = e.target.value;
      return paint();
    }
    const id = e.target.closest('[data-date]')?.dataset.date;
    if (id === 'conv') convert();
    if (id === 'from' || id === 'to') diff();
    if (id === 'age') age();
  };
  root.onchange = (e) => {
    if (e.target.id !== 'bimport' || !e.target.files[0]) return;
    e.target.files[0]
      .text()
      .then(mergeBackup)
      .then(paint, () => alert('فایل پشتیبان معتبر نیست.'));
  };
  paint();
}

/* تایل صفحه‌ی اصلی */
export function calendarCard() {
  const now = today(),
    p = jalali(now);
  const births = list('birthdays')
    .map((b) => ({ name: b.name, left: nextAnnual(b.m, b.d, now) - now }))
    .sort((a, b) => a.left - b.left);
  const soon =
    births[0] && births[0].left <= 30
      ? `🎂 ${esc(births[0].name)}: ${births[0].left ? `${fa(births[0].left)} روز دیگر` : 'امروز'}`
      : '';
  return `<a class="cal-tile" href="#calendar" style="${themeStyle()}" data-theme="${theme().id}">${decor()}
    <span class="cal-sheet"><i>${MONTHS[p.m - 1]}</i><b>${fa(p.d)}</b><i>${WEEKDAYS[weekday(now)]}</i></span>
    <span class="cal-tile-text"><strong>تقویم</strong><small class="cal-code" dir="ltr">D2D</small><small dir="ltr">${gText(now)}</small><small>${hText(now)}</small><small>${holiday(now) || soon || 'تولدها، تبدیل تاریخ، روز کاری'}</small></span></a>`;
}
