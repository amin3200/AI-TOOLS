import { mobResume, syncMobBar } from '../trail/mob.js';
import { groupNav, home } from './home.js';
import { backtest } from '../compare/backtest.js';
import { compare } from '../compare/view.js';
import { $ } from '../core/dom.js';
import { ocr } from '../docs/ocr.js';
import { table } from '../docs/table.js';
import { appsView } from '../downloads/apps.js';
import { youtubeAlt } from '../downloads/youtube.js';
import { marine } from '../marine/view.js';
import { postEditor } from '../post/editor.js';
import { postTool } from '../post/gallery.js';
import { setReporter } from '../report/format.js';
import { rpClose, rpOpen } from '../report/ui.js';
import { trail } from '../trail/view.js';
import { weather } from '../weather/view.js';
import { opwin } from '../window/view.js';

const VIEWS={youtube:youtubeAlt,apps:appsView,home,weather,marine,window:opwin,trail,compare,backtest,ocr,table,post:postTool,postedit:postEditor};
const NAMES={apps:'دانلود برنامه',youtube:'YouTube',home:'',weather:'Weather',marine:'Marine',trail:'Breadcrumbs',window:'Window',compare:'مقایسه',backtest:'ارزیابی',ocr:'OCR',table:'جدول',post:'Post',postedit:'Post Editor'};
$('#rep').onclick=rpOpen;
const REPORT_KITS=new Set(['weather','marine','window','trail','compare','backtest','ocr']);
function route(){
  rpClose();setReporter(null);
  const n=(location.hash||'#home').slice(1);const k=VIEWS[n]?n:'home';
  $('#rep').hidden=!REPORT_KITS.has(k);$('#crumb').textContent=NAMES[k];groupNav(k);syncMobBar();VIEWS[k]();window.scrollTo(0,0);
}
$('#brand').onclick=()=>{location.hash='home'};
window.addEventListener('hashchange',route);
mobResume();
route();
