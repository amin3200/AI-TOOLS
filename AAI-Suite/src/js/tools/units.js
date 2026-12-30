/* تبدیل واحد */
import { $, esc } from '../core/dom.js';
import { GROUPS, convertUnit } from './unit-data.js';

const show = (v) =>
  Number.isFinite(v) ? v.toLocaleString('en-US', { maximumSignificantDigits: 8 }) : '—';
let group = 'length',
  from = 'm';

export function units() {
  $('#view').innerHTML = `<h1>تبدیل واحد</h1>
    <input type="search" id="usearch" class="tl-in" placeholder="جست‌وجوی یکا: psi، بشکه، گره…" aria-label="جست‌وجوی یکا">
    <div class="tl-chips" id="ufound"></div>
    <div class="tl-chips" id="ugroups"></div>
    <div class="tl-row"><input id="uval" class="tl-in" inputmode="decimal" value="1" dir="ltr" aria-label="مقدار"><select id="ufrom" class="tl-in" aria-label="یکای ورودی"></select></div>
    <div id="uout" class="tl-list" aria-live="polite"></div>`;
  const results = () => {
    const raw = $('#uval')
      .value.replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
      .replace(/[٫]/g, '.')
      .replace(/[,٬]/g, '');
    const v = raw.trim() === '' ? NaN : Number(raw);
    $('#uout').innerHTML = GROUPS.find((g) => g[0] === group)[2]
      .filter((u) => u[0] !== from)
      .map(
        ([sym, name]) =>
          `<div><span>${name}</span><b dir="ltr">${show(convertUnit(group, v, from, sym))} ${esc(sym)}</b></div>`,
      )
      .join('');
  };
  const paint = () => {
    $('#ugroups').innerHTML = GROUPS.map(
      ([k, n]) => `<button type="button" data-g="${k}" aria-pressed="${k === group}">${n}</button>`,
    ).join('');
    $('#ufrom').innerHTML = GROUPS.find((g) => g[0] === group)[2]
      .map(
        ([s, n]) =>
          `<option value="${esc(s)}"${s === from ? ' selected' : ''}>${n} (${esc(s)})</option>`,
      )
      .join('');
    results();
  };
  const pick = (g, u) => {
    group = g;
    from = u || GROUPS.find((x) => x[0] === g)[2][0][0];
    paint();
  };
  $('#ugroups').onclick = (e) => e.target.dataset.g && pick(e.target.dataset.g);
  $('#ufound').onclick = (e) => {
    if (!e.target.dataset.u) return;
    $('#usearch').value = '';
    $('#ufound').innerHTML = '';
    pick(e.target.dataset.in, e.target.dataset.u);
  };
  $('#usearch').oninput = (e) => {
    const q = e.target.value.trim().toLowerCase();
    $('#ufound').innerHTML = !q
      ? ''
      : GROUPS.flatMap(([g, , list]) =>
          list
            .filter((u) => `${u[0]} ${u[1]}`.toLowerCase().includes(q))
            .map(
              (u) =>
                `<button type="button" data-in="${g}" data-u="${esc(u[0])}">${u[1]} (${esc(u[0])})</button>`,
            ),
        )
          .slice(0, 8)
          .join('') || '<span>یکایی پیدا نشد.</span>';
  };
  $('#uval').oninput = results;
  $('#ufrom').onchange = (e) => {
    from = e.target.value;
    results();
  };
  paint();
}
