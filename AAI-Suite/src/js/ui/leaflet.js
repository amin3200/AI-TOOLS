import { loadScript } from '../core/dom.js';

/* ---------- نقشه‌ی زمینه‌ی اختیاری (Leaflet) ---------- */
let LFP=null;
export function ensureLeaflet(){
  if(window.L&&L.map)return Promise.resolve();
  if(LFP)return LFP;
  if(!document.getElementById('lflcss')){const l=document.createElement('link');l.id='lflcss';l.rel='stylesheet';l.href='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';document.head.appendChild(l)}
  LFP=loadScript('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js').catch(e=>{LFP=null;throw e});
  return LFP;
}
