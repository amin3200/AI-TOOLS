import { ASSETS } from '../core/assets.js';
import { loadScript } from '../core/dom.js';

/* ---------- نقشه‌ی زمینه‌ی اختیاری (Leaflet) ---------- */
let LFP = null;
export function ensureLeaflet() {
  if (window.L && L.map) return Promise.resolve();
  if (LFP) return LFP;
  if (!document.getElementById('lflcss')) {
    const l = document.createElement('link');
    l.id = 'lflcss';
    l.rel = 'stylesheet';
    l.href = ASSETS.leafletCss;
    document.head.appendChild(l);
  }
  LFP = loadScript(ASSETS.leafletJs).catch((e) => {
    LFP = null;
    throw e;
  });
  return LFP;
}
