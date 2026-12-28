import { $ } from '../core/dom.js';
import { TILE_SVG } from '../ui/tile-icons.js';

/* ---------- صفحه‌ی اصلی ---------- */
let installEvt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;const b=$('#install');if(b)b.hidden=false});
/* دسته‌بندی ابزارها؛ نخستین ابزار هر دسته صفحه‌ی ورودی آن است */
const GROUPS=[
  {name:'هوا و دریا',desc:'پیش‌بینی هوا و دریا، پنجره‌ی عملیات و مقایسه‌ی مدل‌ها',tools:[['weather','هواشناسی'],['marine','دریا'],['window','پنجره‌ی عملیات'],['compare','مقایسه‌ی مدل‌ها']]},
  {name:'ناوبری',desc:'ثبت مسیر با GPS و بازگشت روی همان ردپا',tools:[['trail','ردپا']]},
  {name:'اسناد و محتوا',desc:'OCR عکس و PDF، استخراج جدول (به‌زودی) و ساخت پست',tools:[['ocr','OCR'],['table','PDF به جدول'],['post','پست اینستاگرام']]},
  {name:'دانلود',desc:'ویدئو، صدا و زیرنویس YouTube و منابع جایگزین Google Play',tools:[['youtube','YouTube'],['apps','برنامه‌ها']]}
];
/* صفحه‌های فرعی زیر زبانه‌ی ابزار اصلی */
const SUBVIEW={backtest:'compare',postedit:'post'};
export function groupNav(k){
  const id=SUBVIEW[k]||k,g=GROUPS.find(g=>g.tools.some(t=>t[0]===id)),el=$('#gnav');
  el.hidden=!g||g.tools.length<2;
  el.innerHTML=g?g.tools.map(t=>`<a href="#${t[0]}"${t[0]===id?' aria-current="page"':''}>${t[1]}</a>`).join(''):'';
}
export function home(){
  $('#view').innerHTML=`
    <h1>ابزارهای AAI</h1>
    <p class="lead">مجموعه ابزارهای کاربردی Amin AI. روی گوشی و کامپیوتر؛ دانلود یوتیوب به موتور همراه نیاز دارد.</p>
    <div class="cats">${GROUPS.map(g=>`<a class="tile cat" href="#${g.tools[0][0]}"><div class="icons">${g.tools.map(t=>TILE_SVG[t[0]]).join('')}</div><strong>${g.name}</strong><span>${g.desc}</span></a>`).join('')}</div>
    <div class="note">فایل‌هایی که در OCR انتخاب می‌کنید روی گوشی شما پردازش می‌شوند و به هیچ سرویسی فرستاده نمی‌شوند.</div>
    <p style="text-align:center;margin-top:20px"><button class="btn primary" id="install" hidden>افزودن به صفحه‌ی اصلی</button></p>`;
  const b=$('#install');if(installEvt)b.hidden=false;
  b.onclick=async()=>{if(!installEvt)return;installEvt.prompt();await installEvt.userChoice;installEvt=null;b.hidden=true};
}
