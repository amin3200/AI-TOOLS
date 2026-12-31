import { CLOUD, cloudSvg, sunSvg } from './icons.js';

export const TILE_SVG = {
  photo: `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="6" y="6" width="88" height="88" rx="22" fill="#2a9d8f"/><g fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><rect x="22" y="26" width="56" height="48" rx="8"/><path d="M26 68l16-18 12 12 8-8 14 14"/><circle cx="62" cy="40" r="4"/></g></svg>`,
  pdf: `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="6" y="6" width="88" height="88" rx="22" fill="#d93025"/><g fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M32 20h26l14 14v46H32zM58 20v14h14M42 52h20M42 66h20"/></g></svg>`,
  units: `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="6" y="6" width="88" height="88" rx="22" fill="#1a73e8"/><g fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 38h54l-12-12M78 62H24l12 12"/></g></svg>`,
  qr: `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="6" y="6" width="88" height="88" rx="22" fill="#202124"/><g fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M24 24h18v18H24zM58 24h18v18H58zM24 58h18v18H24zM58 58h6v6h-6zM74 58v18H60"/></g></svg>`,
  measure: `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="6" y="6" width="88" height="88" rx="22" fill="#e37400"/><g fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"><path d="M22 58h56M22 46v24M78 46v24M38 58v-10M50 58v-14M62 58v-10"/></g></svg>`,
  v2d: `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="6" y="6" width="88" height="88" rx="22" fill="#6f42c1"/><g fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M50 24v36M34 46l16 16 16-16M28 76h44"/></g></svg>`,
  youtube: `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="5" y="18" width="90" height="64" rx="18" fill="#f00"/><path d="M41 34v32l27-16z" fill="white"/></svg>`,
  weather: `<svg viewBox="0 0 100 100" aria-hidden="true">${sunSvg(36, 36, 14)}${cloudSvg(20, 36, 72, CLOUD)}</svg>`,
  marine: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M10 66c10-9 20-9 30 0s20 9 30 0 15-6 20-3" fill="none" stroke="#1a73e8" stroke-width="6" stroke-linecap="round"/><path d="M10 82c10-9 20-9 30 0s20 9 30 0 15-6 20-3" fill="none" stroke="#4285f4" stroke-width="6" stroke-linecap="round" opacity=".55"/><path d="M26 54l8-26h32l8 26z" style="fill:var(--tile)"/><rect x="46" y="14" width="8" height="14" rx="2" fill="#d93025"/></svg>`,
  trail: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M18 82C30 60 14 48 38 40s20-22 44-22" fill="none" stroke="#5f6368" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/><circle cx="20" cy="80" r="7" fill="#188038"/><circle cx="46" cy="52" r="5" fill="#e37400"/><circle cx="80" cy="20" r="9" fill="#d93025"/></svg>`,
  window: `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="12" y="22" width="76" height="56" rx="10" style="fill:var(--tile)" stroke="#9aa0a6" stroke-width="2"/><rect x="20" y="34" width="12" height="12" rx="3" fill="#d93025"/><rect x="34" y="34" width="12" height="12" rx="3" fill="#188038"/><rect x="48" y="34" width="12" height="12" rx="3" fill="#188038"/><rect x="62" y="34" width="12" height="12" rx="3" fill="#188038"/><rect x="20" y="52" width="12" height="12" rx="3" fill="#e37400"/><rect x="34" y="52" width="12" height="12" rx="3" fill="#e37400"/><rect x="48" y="52" width="12" height="12" rx="3" fill="#d93025"/><rect x="62" y="52" width="12" height="12" rx="3" fill="#188038"/></svg>`,
  ocr: `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="22" y="10" width="56" height="80" rx="8" style="fill:var(--tile)"/><g stroke="#1a73e8" stroke-width="5" stroke-linecap="round"><path d="M34 30h32M34 44h32M34 58h20"/></g><path d="M12 50h76" stroke="#34a853" stroke-width="4" stroke-linecap="round"/></svg>`,
  litetext: `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="22" y="10" width="56" height="80" rx="8" style="fill:var(--tile)"/><g stroke="#1a73e8" stroke-width="5" stroke-linecap="round"><path d="M34 28h32M34 40h24"/></g><path d="M50 52v24m-9-9 9 9 9-9" fill="none" stroke="#34a853" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  post: `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="igp" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fbbc04"/><stop offset=".5" stop-color="#ea4335"/><stop offset="1" stop-color="#7c4dff"/></linearGradient></defs><rect x="8" y="8" width="84" height="84" rx="24" fill="url(#igp)"/><rect x="17" y="17" width="66" height="66" rx="17" fill="none" stroke="#fff" stroke-width="3" opacity=".55"/><circle cx="72" cy="28" r="5" fill="none" stroke="#fff" stroke-width="3"/><g fill="#fff" stroke="#fff" stroke-width="7" stroke-linecap="round"><circle cx="36" cy="60" r="8" stroke="none"/><path d="M44 36C34 39 28 46 28 58" fill="none"/><circle cx="62" cy="60" r="8" stroke="none"/><path d="M70 36C60 39 54 46 54 58" fill="none"/></g></svg>`,
  compare: `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="14" y="54" width="16" height="32" rx="4" fill="#4285f4"/><rect x="42" y="30" width="16" height="56" rx="4" fill="#fbbc04"/><rect x="70" y="44" width="16" height="42" rx="4" fill="#34a853"/><path d="M14 30l28-14 28 8 16-10" stroke="#ea4335" stroke-width="5" fill="none" stroke-linecap="round"/></svg>`,
  table: `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="12" y="20" width="76" height="60" rx="8" style="fill:var(--tile)"/><g stroke="#1a73e8" stroke-width="4"><path d="M12 40h76M12 60h76M38 20v60M62 20v60"/></g></svg>`,
};
/* ===== جایگزین‌های بیرونی: یوتیوب و دانلود برنامه ===== */
const AI = (bg, body) =>
  `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="24" fill="${bg}"/>${body}</svg>`;
const W_ =
  'stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"';
export const ALT_ICON = {
  seal: AI(
    '#2a9d8f',
    '<ellipse cx="50" cy="56" rx="30" ry="25" fill="#eceff1"/><circle cx="38" cy="48" r="4.5" fill="#263238"/><circle cx="62" cy="48" r="4.5" fill="#263238"/><ellipse cx="50" cy="58" rx="8" ry="5.5" fill="#37474f"/><g stroke="#90a4ae" stroke-width="2.5" stroke-linecap="round"><path d="M40 63h-16M40 68l-14 4M60 63h16M60 68l14 4"/></g><path d="M50 63v6" stroke="#37474f" stroke-width="3"/>',
  ),
  ytdlnis: AI('#e94560', `<path d="M50 20v38M33 44l17 17 17-17M28 78h44" ${W_}/>`),
  newpipe: AI(
    '#cd201f',
    `<path d="M26 32h30a16 16 0 0 1 16 16v28" stroke="#fff" stroke-width="15" stroke-linecap="round" fill="none"/><rect x="18" y="24" width="12" height="16" rx="3" fill="#fff"/><rect x="64" y="72" width="16" height="12" rx="3" fill="#fff"/><path d="M46 44l14 9-14 9z" fill="#cd201f"/>`,
  ),
  termux: AI(
    '#14181d',
    '<path d="M26 36l20 16-20 16" stroke="#7ee787" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M52 70h24" stroke="#fff" stroke-width="7" stroke-linecap="round"/>',
  ),
  ytdlp: AI(
    '#111827',
    '<text x="50" y="58" text-anchor="middle" font-family="monospace" font-weight="700" font-size="29" fill="#fff">dlp</text><path d="M32 74h36" stroke="#f43f5e" stroke-width="6" stroke-linecap="round"/><path d="M42 24v12M50 24v12M58 24v12" stroke="#a1a1aa" stroke-width="3" stroke-linecap="round"/>',
  ),
  cobalt: AI(
    '#1d4ed8',
    '<path d="M50 20l26 15v30L50 80 24 65V35z" stroke="#fff" stroke-width="6" stroke-linejoin="round" fill="none"/><path d="M24 35l26 15 26-15M50 50v30" stroke="#93c5fd" stroke-width="4" stroke-linejoin="round" fill="none"/>',
  ),
  ovd: AI(
    '#6d28d9',
    '<rect x="18" y="26" width="64" height="48" rx="8" fill="#fff"/><rect x="18" y="26" width="64" height="12" rx="6" fill="#c4b5fd"/><path d="M50 44v18M42 55l8 8 8-8" stroke="#6d28d9" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  ),
  tartube: AI(
    '#0f766e',
    '<g transform="rotate(35 50 50)"><rect x="40" y="16" width="20" height="68" rx="10" fill="#e6fffa"/><rect x="40" y="48" width="20" height="36" rx="10" fill="#34d399"/><rect x="36" y="14" width="28" height="7" rx="3.5" fill="#fff"/></g>',
  ),
  aurora: AI(
    '#0b1b3a',
    '<g fill="none" stroke-linecap="round" stroke-width="7"><path d="M14 60c14-30 28 10 42-18s22-6 30-14" stroke="#34d399"/><path d="M14 74c14-30 28 10 42-18s22-6 30-14" stroke="#22d3ee" opacity=".85"/><path d="M14 88c14-30 28 10 42-18s22-6 30-14" stroke="#a78bfa" opacity=".8"/></g><circle cx="76" cy="24" r="4" fill="#fff"/><circle cx="30" cy="28" r="2.5" fill="#fff"/>',
  ),
  apkmirror: AI(
    '#ea580c',
    '<ellipse cx="50" cy="44" rx="24" ry="28" fill="#fff7ed"/><path d="M36 30c4-6 10-9 16-9" stroke="#fdba74" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M42 72h16l6 12H36z" fill="#fff"/><path d="M38 36l6 18" stroke="#fed7aa" stroke-width="3" stroke-linecap="round"/>',
  ),
  uptodown: AI(
    '#0ea5e9',
    '<path d="M36 78V28M24 40l12-12 12 12" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M64 22v50M52 60l12 12 12-12" stroke="#bae6fd" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  ),
  apkpure: AI(
    '#16a34a',
    '<path d="M50 18c18 20 26 32 26 44a26 26 0 0 1-52 0c0-12 8-24 26-44z" fill="#fff"/><path d="M50 78V46M50 62c-8-2-12-8-12-14" stroke="#16a34a" stroke-width="5" stroke-linecap="round" fill="none"/>',
  ),
  apkcombo: AI(
    '#7c3aed',
    '<rect x="34" y="20" width="32" height="26" rx="7" fill="#fff"/><rect x="16" y="52" width="32" height="26" rx="7" fill="#ddd6fe"/><rect x="52" y="52" width="32" height="26" rx="7" fill="#c4b5fd"/>',
  ),
  evozi: AI(
    '#0369a1',
    '<g fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"><path d="M42 58l-8 8a11 11 0 0 1-16-16l12-12a11 11 0 0 1 16 0"/><path d="M58 42l8-8a11 11 0 0 1 16 16L70 62a11 11 0 0 1-16 0"/><path d="M40 60l20-20" stroke="#7dd3fc"/></g>',
  ),
  fdroid: AI(
    '#1976d2',
    '<path d="M26 60a24 24 0 0 1 48 0z" fill="#fff"/><circle cx="40" cy="52" r="3.5" fill="#1976d2"/><circle cx="60" cy="52" r="3.5" fill="#1976d2"/><path d="M34 30l6 8M66 30l-6 8" stroke="#fff" stroke-width="4" stroke-linecap="round"/><rect x="26" y="66" width="48" height="14" rx="5" fill="#bbdefb"/>',
  ),
  obtainium: AI(
    '#5b21b6',
    '<path d="M28 24v28a22 22 0 0 0 44 0V24" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="butt"/><rect x="22" y="22" width="12" height="14" fill="#ef4444"/><rect x="66" y="22" width="12" height="14" fill="#38bdf8"/><rect x="40" y="66" width="20" height="16" rx="3" fill="#ddd6fe"/>',
  ),
  torrent: AI(
    '#00695c',
    '<path d="M30 56a14 14 0 0 1 2-28 20 20 0 0 1 38 4 12 12 0 0 1 2 24" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M50 46v34M39 70l11 11 11-11" fill="none" stroke="#a5d6a7" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>',
  ),
  apps: AI(
    '#455a64',
    '<rect x="20" y="20" width="26" height="26" rx="7" fill="#fff"/><rect x="54" y="20" width="26" height="26" rx="7" fill="#80deea"/><rect x="20" y="54" width="26" height="26" rx="7" fill="#a5d6a7"/><path d="M67 54v18M58 64l9 9 9-9" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  ),
};
TILE_SVG.apps = ALT_ICON.apps;
TILE_SVG.torrent = ALT_ICON.torrent;
