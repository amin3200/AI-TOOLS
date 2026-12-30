import { esc } from '../core/dom.js';
import { fontById, fontFace } from '../core/fonts.js';
import { legendHtml } from './chart.js';
import { KIT_COL, ltr, p2, whenTxt } from './format.js';

/* ---------- بلوک‌ها ---------- */
const RB = {
  kpis(b) {
    const n = b.items.length,
      c = b.cols || (n <= 4 ? n : n % 4 === 0 ? 4 : n % 3 === 0 ? 3 : 4);
    return `<div class="kp" style="--c:${c}">${b.items.map((i) => `<div class="k ${i.tone || ''}"><small>${i.l}</small><b>${i.v}</b>${i.s ? `<em>${i.s}</em>` : ''}</div>`).join('')}</div>`;
  },
  h(b) {
    return `<h2>${b.t}</h2>${b.s ? `<p class="sub">${b.s}</p>` : ''}`;
  },
  h3(b) {
    return `<h3>${b.t}</h3>`;
  },
  p(b) {
    return `<p class="${b.c || ''}">${b.t}</p>`;
  },
  bullets(b) {
    return `<ul class="bl">${b.items.map((x) => `<li>${x}</li>`).join('')}</ul>`;
  },
  callout(b) {
    return `<div class="co ${b.tone || 'info'}">${b.title ? `<b>${b.title}</b> ` : ''}${b.t || ''}</div>`;
  },
  html(b) {
    return b.h;
  },
  fig(b) {
    return `<figure>${b.title ? `<div class="ft">${b.title}</div>` : ''}${b.svg}${b.legend ? legendHtml(b.legend) : ''}${b.cap ? `<figcaption>${b.cap}</figcaption>` : ''}</figure>`;
  },
  pb() {
    return '<div class="pb"></div>';
  },
  pre(b) {
    return `<div class="pr ${b.dir === 'ltr' ? 'ltr' : ''}">${esc(b.t)}</div>`;
  },
  notes(b) {
    return b.items.length
      ? `<div class="nts">${b.items.map((n) => `<div class="nt"><small>${n.when}</small><p>${esc(n.text)}</p></div>`).join('')}</div>`
      : '';
  },
  table(b) {
    const th = b.head
      .map((h) => {
        const o = typeof h === 'string' ? { t: h } : h;
        return `<th class="${o.c || ''}"${o.cs ? ` colspan="${o.cs}"` : ''}${o.w ? ` style="width:${o.w}"` : ''}>${o.t}${o.s ? `<small>${o.s}</small>` : ''}</th>`;
      })
      .join('');
    const rows = b.rows
      .map((r) => {
        const row = Array.isArray(r) ? { c: r } : r;
        return `<tr class="${row.cls || ''}">${row.c
          .map((c, i) => {
            const o = c !== null && typeof c === 'object' ? c : { h: c },
              tag = i === 0 && b.rowHead !== false ? 'th' : 'td';
            return `<${tag} class="${o.c || ''}${i === 0 ? ' l' : ''}"${o.cs ? ` colspan="${o.cs}"` : ''}${o.s ? ` style="${o.s}"` : ''}>${o.h == null || o.h === '' ? (o.keep ? '' : '—') : o.h}</${tag}>`;
          })
          .join('')}</tr>`;
      })
      .join('');
    return `<div class="tw">${b.cap ? `<div class="ft">${b.cap}</div>` : ''}<table class="t ${b.cls || ''}"><thead><tr>${th}</tr></thead><tbody>${rows}</tbody></table></div>${b.note ? `<p class="tn">${b.note}</p>` : ''}`;
  },
};
const LOGO = `<svg viewBox="0 0 100 100" width="38" height="38" aria-hidden="true"><defs><linearGradient id="rpbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7c4dff"/><stop offset="1" stop-color="#00c8e6"/></linearGradient></defs><rect width="100" height="100" rx="24" fill="url(#rpbg)"/><g transform="translate(18 4) scale(.64)"><g stroke="#ffc83c" stroke-width="5" stroke-linecap="round"><path d="M33 8v8M33 62v8M6 35h8M52 35h8M14 16l6 6M46 48l6 6M14 54l6-6M46 22l6-6"/></g><circle cx="33" cy="35" r="15" fill="#ffc83c"/><rect x="22" y="48" width="70" height="28" rx="14" fill="#f0f5fc"/><circle cx="46" cy="46" r="15" fill="#f0f5fc"/><circle cx="66" cy="40" r="21" fill="#f0f5fc"/></g><text x="50" y="93" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="21" fill="#fff">AAI</text></svg>`;
export const RP_CSS = `
:root{--rpf:'Vazirmatn',Tahoma,'Segoe UI',system-ui,sans-serif}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:#e6e9ee;color:#1f2328;font-family:var(--rpf);overflow-x:hidden}
#fit{width:794px;transform-origin:0 0;position:relative}
.rp{font-family:var(--rpf);--ink:#1f2328;--muted:#59636e;--faint:#8c959f;--line:#d0d7de;--accent:#1a73e8;--card:#fff;--surface:#f6f8fa;--sunf:#fbbc04;--cloud:#cfd8e6;--cloudd:#9aa8bf;--ok:#188038;--warn:#e37400;--bad:#d93025;--kit:#1a73e8;counter-reset:sec;background:#fff;width:794px;padding:36px 45px 30px;direction:rtl;text-align:right;font-size:13px;line-height:1.8;color:var(--ink);box-shadow:0 2px 14px rgba(0,0,0,.2);font-variant-numeric:tabular-nums}
.rp-top{display:flex;align-items:center;gap:10px;border-bottom:2px solid var(--ink);padding-bottom:10px}
.rp-bn{line-height:1.25}.rp-bn b{display:block;font-size:17px;font-weight:800;direction:ltr;text-align:right}.rp-bn small{display:block;color:var(--muted);font-size:11px;direction:ltr;text-align:right}
.rp-kit{margin-inline-start:auto;background:var(--kit);color:#fff;border-radius:99px;padding:3px 16px;font-weight:700;font-size:13px;direction:ltr}
.rp-title{margin:16px 0 4px;border-inline-start:6px solid var(--kit);padding-inline-start:13px}
.rp-title h1{font-size:26px;line-height:1.4;margin:0;font-weight:800}
.rp-title p{margin:2px 0 0;color:var(--muted);font-size:14px}
.rp-meta{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;background:var(--line);border:1px solid var(--line);border-radius:10px;overflow:hidden;margin:14px 0 8px}
.rp-meta>div{background:var(--surface);padding:5px 12px;min-height:46px}
.rp-meta small{display:block;color:var(--muted);font-size:10.5px;line-height:1.5}
.rp-meta span{display:block;font-size:12.5px;font-weight:600;line-height:1.55;overflow-wrap:anywhere}
.kp{display:grid;grid-template-columns:repeat(var(--c,4),1fr);gap:8px;margin:12px 0}
.k{border:1px solid var(--line);border-inline-start:5px solid var(--tone,#8c959f);border-radius:10px;padding:7px 11px;background:#fff;break-inside:avoid;min-width:0}
.k.ok{--tone:var(--ok)}.k.warn{--tone:var(--warn)}.k.bad{--tone:var(--bad)}.k.info{--tone:var(--accent)}
.k small{display:block;color:var(--muted);font-size:11px;line-height:1.5}
.k b{display:block;font-size:20px;line-height:1.35;font-weight:800;overflow-wrap:anywhere}
.k em{display:block;font-style:normal;font-size:11px;color:var(--muted);line-height:1.5}
h2{counter-increment:sec;font-size:17px;margin:24px 0 8px;padding-bottom:5px;border-bottom:1.5px solid var(--line);break-after:avoid;font-weight:800}
h2::before{content:counter(sec,persian) '. ';color:var(--kit)}
h3{font-size:14px;margin:16px 0 6px;break-after:avoid;font-weight:700}
.sub{margin:-2px 0 8px;color:var(--muted);font-size:12px}
p{margin:6px 0}
.tn{font-size:11px;color:var(--muted);margin:4px 0 10px}
.bl{margin:6px 0 10px;padding-inline-start:22px}.bl li{margin:3px 0}
.co{border:1px solid var(--line);border-inline-start:5px solid var(--accent);border-radius:8px;padding:8px 13px;margin:10px 0;background:#f2f7fe;break-inside:avoid}
.co.ok{border-inline-start-color:var(--ok);background:#eef8f1}.co.warn{border-inline-start-color:var(--warn);background:#fff8ea}.co.bad{border-inline-start-color:var(--bad);background:#fdeeed}.co.plain{border-inline-start-color:var(--faint);background:var(--surface)}
.tw{margin:8px 0 12px}.ft{font-weight:700;font-size:12.5px;margin-bottom:4px;break-after:avoid}
table.t{width:100%;border-collapse:collapse;font-size:12px;border:1px solid var(--line)}
table.t th,table.t td{padding:4px 7px;border-bottom:1px solid var(--line);text-align:center;vertical-align:middle;line-height:1.55}
table.t thead th{background:#eef1f4;color:#3d464f;font-weight:700;font-size:11px;border-bottom:1.5px solid #b8c0c8}
table.t th small{display:block;font-weight:400;color:var(--muted);font-size:10px}
table.t tbody th{font-weight:600;background:var(--surface)}
table.t .l{text-align:right}
table.t thead{display:table-header-group}
table.t tr{break-inside:avoid}
table.t tbody tr:nth-child(even) td{background-image:linear-gradient(rgba(0,0,0,.018),rgba(0,0,0,.018))}
table.sign tbody td{height:56px;vertical-align:bottom;color:var(--muted);font-size:10px}
table.sm{font-size:11px}table.xs{font-size:10px}table.xs th,table.xs td{padding:2px 4px}
td.ok,tr.ok td{background:#e6f4ea!important}td.warn,tr.warn td{background:#fef3d6!important}td.bad,tr.bad td{background:#fbe3e0!important}td.nod,tr.nod td{background:#eceff1!important;color:#59636e}
td.best{background:#d7efdf!important;font-weight:800}td.dev1{background:#fef3d6!important}td.dev2{background:#fbe3e0!important}
td.mu{color:var(--muted)}
svg.ic{width:26px;height:26px;vertical-align:middle}
.ch{width:100%;height:auto;display:block;direction:ltr}
figure{margin:8px 0 14px;break-inside:avoid}
figcaption{font-size:11px;color:var(--muted);margin-top:3px}
.lg2{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:11.5px;color:var(--muted);margin:3px 2px 0}
.lg2 i{display:inline-block;width:16px;height:4px;border-radius:2px;margin-inline-end:6px;vertical-align:middle}
.nts{display:grid;gap:8px;margin:8px 0}.nt{border:1px solid var(--line);border-inline-start:4px solid var(--kit);border-radius:8px;padding:6px 12px;background:#fff;break-inside:avoid}.nt small{color:var(--muted);font-size:11px}.nt p{margin:2px 0;white-space:pre-wrap}
.pr{border:1px solid var(--line);border-radius:8px;background:var(--surface);padding:8px 12px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px;line-height:1.9;margin:6px 0 12px}.pr.ltr{direction:ltr;text-align:left}
.hm{border-collapse:collapse;width:100%;font-size:8.5px;table-layout:fixed;direction:ltr}
.hm th,.hm td{border:1px solid #fff;text-align:center;padding:1px 0;height:19px;line-height:1.2;overflow:hidden}
.hm th{background:#eef1f4;color:#3d464f;font-weight:600}
.hm th.d{width:84px;text-align:right;padding:0 5px;font-size:10px;direction:rtl;white-space:nowrap}
.hm td{color:#1f2328}
.hm td.w{outline:2px solid #1f2328;outline-offset:-2px}
.rp-foot{display:flex;justify-content:space-between;gap:10px;border-top:1px solid var(--line);margin-top:26px;padding-top:8px;color:var(--muted);font-size:10.5px}
.rp-foot span:last-child{direction:rtl}
.dsc{font-size:10.5px;color:var(--muted);line-height:1.8;margin-top:12px;border:1px dashed var(--line);border-radius:8px;padding:8px 12px;break-inside:avoid}
.pb{break-after:page;height:0}
.trmap{width:100%;height:auto;display:block;direction:ltr;border:1px solid var(--line);border-radius:10px;background:#fff}
.gr3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.th{border:1px solid var(--line);border-radius:10px;padding:6px;break-inside:avoid}.thn{font-weight:700;font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.thm{font-size:10.5px;color:var(--muted);margin-top:3px}.th .trmap{border:0}
.fkeys{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:11.5px;color:var(--muted);margin:2px 0 8px}.fkey{display:inline-flex;align-items:center;gap:4px}.fkey svg{vertical-align:middle}
@page{size:A4;margin:12mm 12mm 15mm;@bottom-center{content:'AAI Suite  •  صفحه ' counter(page,persian) ' از ' counter(pages,persian);font:9pt Vazirmatn,Tahoma,sans-serif;color:#59636e}}
@media print{
html,body{background:#fff!important;height:auto!important;overflow:visible!important}
#fit{width:auto!important;transform:none!important;margin:0!important}
.rp{width:auto!important;padding:0!important;box-shadow:none!important;font-size:11.5px}
*{-webkit-print-color-adjust:exact;print-color-adjust:exact}
h2{margin-top:18px}
}`;
const RP_FIT = `(function(){var f=document.getElementById('fit');if(!f)return;var pr=false;function go(){if(pr)return;var w=document.documentElement.clientWidth,s=Math.min(1,(w-12)/794);f.style.transform='scale('+s+')';f.style.marginLeft=Math.max(6,(w-794*s)/2)+'px';f.style.marginTop='10px';document.body.style.height=(f.offsetHeight*s+24)+'px'}addEventListener('resize',go);addEventListener('load',go);addEventListener('beforeprint',function(){pr=true;f.style.transform='none';f.style.marginLeft='0';f.style.marginTop='0';document.body.style.height='auto'});addEventListener('afterprint',function(){pr=false;go()});if(document.fonts&&document.fonts.ready)document.fonts.ready.then(go);go();setTimeout(go,300)})();`;
function rpArticle(m, id, when) {
  const meta = (m.meta || []).filter((x) => x && x[1] != null && x[1] !== '');
  while (meta.length % 3) meta.push(['', '']);
  const blocks = m.blocks
    .filter(Boolean)
    .map((b) => RB[b.type](b))
    .join('\n');
  return `<article class="rp" dir="rtl" lang="fa" style="--kit:${KIT_COL[m.kit] || '#1a73e8'}">
<header class="rp-top">${LOGO}<div class="rp-bn"><b>AAI Suite</b><small>by Amin AI</small></div><div class="rp-kit">${esc(m.kitName)}</div></header>
<div class="rp-title"><h1>${m.title}</h1>${m.sub ? `<p>${m.sub}</p>` : ''}</div>
<div class="rp-meta">${meta.map((x) => `<div>${x[0] ? `<small>${x[0]}</small><span>${x[1]}</span>` : ''}</div>`).join('')}</div>
${blocks}
${m.disclaimer ? `<div class="dsc">${m.disclaimer}</div>` : ''}
<footer class="rp-foot"><span>${m.foot || 'AAI Suite • Amin AI'}</span><span>تهیه‌شده: ${whenTxt(when)} • شناسه‌ی گزارش ${ltr(id)}</span></footer>
</article>`;
}
export function rpDocHtml(m, id, when, title, fontId) {
  const font = fontById(fontId);
  return `<!doctype html><html lang="fa"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="generator" content="AAI Suite"><title>${esc(title)}</title><style>${fontFace(font)}${RP_CSS}:root{--rpf:'${font.family}',Tahoma,sans-serif}</style></head><body><div id="fit">${rpArticle(m, id, when)}</div><script>${RP_FIT}</script></body></html>`;
}
export function rpId(m, when) {
  let h = 0;
  const s = m.kit + m.title + when;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  const d = new Date(when);
  return (
    'AAI-' +
    String(d.getFullYear()).slice(2) +
    p2(d.getMonth() + 1) +
    p2(d.getDate()) +
    '-' +
    h.toString(36).toUpperCase().slice(0, 4)
  );
}
export function rpText(m) {
  if (m.text && m.text.length) return m.text.join('\n');
  const out = [m.kitName + ' — ' + String(m.title).replace(/<[^>]+>/g, '')];
  m.blocks.filter(Boolean).forEach((b) => {
    if (b.type === 'kpis')
      b.items.forEach((i) =>
        out.push(String(i.l).replace(/<[^>]+>/g, '') + ': ' + String(i.v).replace(/<[^>]+>/g, '')),
      );
    if (b.type === 'callout') out.push(String(b.t).replace(/<[^>]+>/g, ''));
  });
  return out.join('\n');
}
