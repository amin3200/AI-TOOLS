// Adds V2T (Persian speech-to-text) to _site/v2t/ after build:site.
// The page is src/v2t/page.html; the engine and model are kept in vendor/v2t/,
// so building the site does not depend on any other repository.
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('.', import.meta.url);
const vendor = new URL('vendor/v2t/', root);
const out = new URL('_site/v2t/', root);
const save = (name, data) => writeFile(new URL(name, out), data);
// Every change must still match the upstream page, otherwise the build stops.
const swap = (text, from, to) => {
  const found = typeof from === 'string' ? text.includes(from) : from.test(text);
  if (!found) throw new Error(`v2t: ${from} not found`);
  return typeof from === 'string' ? text.replaceAll(from, () => to) : text.replace(from, to);
};

await mkdir(out, { recursive: true });
// engine.html is the original page of the engine; only its scripts are used.
await cp(vendor, out, { recursive: true, filter: (from) => !from.endsWith('engine.html') });
// Apache 2.0: say where the engine comes from and that the page was changed.
await save('NOTICE', await readFile(new URL('NOTICE', vendor)));

const upstream = (await readFile(new URL('engine.html', vendor))).toString();
const workers = upstream.match(/<script id="[a-z-]+" type="text\/plain">[\s\S]*?<\/script>/g);
let app = upstream.match(/<script>\n([\s\S]*?)\n<\/script>/)?.[1];
if (!workers || !app) throw new Error('v2t: upstream scripts not found');

const changes = [
  [/const BASE = "\.\.\/models\/";/, 'const BASE = "models/";'],
  // Only the Persian model is published, so there is no language detection.
  [/(const MODELS = \[[\s\S]*?\n\])/, '$1.filter(m => m.file === "fa.tzf")'],
  [/\$\("model"\)\.insertAdjacentHTML\("beforeend", `<option value="auto">[^\n]*\n/, ''],
  [/\$\("model"\)\.value = "auto";/, '$$("model").value = "0";'],
  [/ {2}lidBoot\(\)\.catch[^\n]*\n/, ''],
  // Keep downloaded models on the device and drop caches left by earlier versions.
  [/async function fetchModelFile\(name\) \{\n {2}const r = await fetch\(name \+ "\.gz"\);/,
    'async function fetchModelFile(name) {\n' +
    '  const cache = await caches.open("v2t-models-v1").catch(() => null);\n' +
    '  const hit = cache && await cache.match(name + ".gz");\n  if (hit) return hit;\n' +
    '  const r = await fetch(name + ".gz");\n' +
    '  if (r.ok && cache) await cache.put(name + ".gz", r.clone()).catch(() => {});'],
  ['boot().catch(', 'window.caches?.keys().then(keys => keys.filter(k => k.endsWith("-models-v1") && k !== "v2t-models-v1").forEach(k => caches.delete(k)));\nboot().catch('],
  // The suite already has its own service worker.
  ['"serviceWorker" in navigator)', 'false)'],
  // Engine files and names kept on the device.
  ['pick("tinyasr")', 'pick("v2t")'],
  ['pick("tinyasr-mt")', 'pick("v2t-mt")'],
  ['"tinyasr.', '"v2t.'],
  ['`tinyasr-${', '`v2t-${'],
  // Live waveform.
  ['recAudio.push(x.slice()); ', 'window.aaiLevel(x); recAudio.push(x.slice()); '],
  ['closeMic(r);\n', 'closeMic(r);\n  window.aaiQuiet();\n'],
  // Optional clearer consonants for muffled files such as phone calls (same as ffmpeg highpass=70, treble +9 dB).
  ['s.connect(off.destination); s.start();', [
    'let end = off.destination;',
    '    if ($("boost").checked) {',
    '      const hp = off.createBiquadFilter(), hs = off.createBiquadFilter(), g = off.createGain();',
    '      hp.type = "highpass"; hp.frequency.value = 70; hs.type = "highshelf"; hs.frequency.value = 2800; hs.gain.value = 9;',
    '      g.gain.value = 0.7; hp.connect(hs).connect(g).connect(end); end = hp;',
    '    }',
    '    s.connect(end); s.start();'].join('\n')],
  // The transcript can be edited while it grows: one element per paragraph, and an edited one only gets new words added.
  [/function renderFrozen\(\) \{[\s\S]*?\n\}\n/, `function renderFrozen() {
  frozen = paras.flat();
  for (const el of [...frozenEl.children]) if (!paras.includes(el.para)) el.remove();
  paras.forEach((p, i) => {
    let el = p.el;
    const edited = el && el.dataset.edited && p.length;
    if (edited && p.length <= el.n) return;
    if (!el || !el.isConnected) {
      const from = edited ? el.n : 0;
      if (p.length <= from) return;
      el = p.el = document.createElement("span"); el.para = p; el.n = from;
      if (edited) el.dataset.edited = "1";
      frozenEl.append(el);
    }
    const lead = frozenEl.firstElementChild === el ? "" : "\\\\n\\\\n";
    if (edited) el.insertAdjacentHTML("beforeend", " " + spans(p.slice(el.n), i));
    else { delete el.dataset.edited; el.innerHTML = lead + spans(p, i); }
    el.n = p.length;
  });
}
`],
  ['if (!out.contains(frozenEl)) { out.innerHTML = ""; out.append(frozenEl, openEl, tailEl); }',
    'out.querySelector(".empty")?.remove();\n  if (!frozenEl.isConnected) out.prepend(frozenEl);\n  if (!openEl.isConnected) out.append(openEl, tailEl);\n  openEl.contentEditable = tailEl.contentEditable = "false";'],
  ['if (follow) out.scrollTop', 'if (follow && document.activeElement !== out) out.scrollTop'],
  // Persian interface.
  ['"■ Stop"', '"توقف ضبط"'],
  ['"● Record"', '"ضبط صدا"'],
  ['Transcript appears here. Record, or drop an audio or video file on the page.', 'متن اینجا نوشته می‌شود.'],
  ['`Ready${m.threads > 1 ? ` (${m.threads} threads)` : ""}. The speech model downloads when you first use it (about 31 MB).`', '"آماده است."'],
  ['"Error: "', '"خطا: "'],
  ['`Transcribing… <progress', '`در حال تبدیل به متن… <progress'],
  ['`Done (${esc(langName(m.lang))}): ${(1 / m.rtf).toFixed(1)}× faster than real time on this device. Click a word to play from it.`', '"تمام شد. برای شنیدن از هر کلمه، روی آن بزنید."'],
  ['`Downloading the ${esc(M.name)} model… <progress', '`دانلود مدل فارسی… <progress'],
  ['`Loading the ${esc(M.name)} model…`', '"بارگذاری مدل…"'],
  ['`Could not download ${esc(BASE + M.file)}: ', '`دانلود مدل ناموفق بود: '],
  ['"Downloading the model…"', '"دانلود مدل…"'],
  ['auto() ? `Listening… (${esc(langName(startLang))}, detecting the language)` : "Listening…"', '"در حال شنیدن…"'],
  ['status("Microphone: " + esc(err.message))', 'status("میکروفون: " + esc(err.message))'],
  [/status\(`No sound from the microphone [^\n]*/, 'status("صدایی از میکروفون نمی‌رسد؛ شاید بی‌صدا شده است.");'],
  ['"Stopped."', '"ضبط تمام شد."'],
  ['`Decoding ${esc(f.name)}…`', '`خواندن ${esc(f.name)}…`'],
  ['"Transcribing…"', '"در حال تبدیل به متن…"'],
  ['"Could not decode the file: "', '"فایل خوانده نشد: "'],
  ['"Failed to start: "', '"راه‌اندازی ناموفق بود: "'],
];
for (const [from, to] of changes) app = swap(app, from, to);

const styles = (await readFile(new URL('src/styles/base.css', root))).toString();
const logo = (await readFile(new URL('src/index.html', root))).toString().match(/<button class="brand"[^>]*>\s*(<svg[\s\S]*?<\/svg>)/)?.[1];
if (!logo) throw new Error('v2t: logo not found');
let page = (await readFile(new URL('src/v2t/page.html', root))).toString();
page = swap(page, '/* @@STYLES@@ */', styles);
page = swap(page, '<!-- @@LOGO@@ -->', logo);
page = swap(page, '<!-- @@ENGINE@@ -->', `${workers.join('\n')}\n<script>\n${app}\n</script>`);
await save('index.html', page);

// The offline copy: the page, the engine and what the page takes from the suite.
const files = ['./', 'v2t.wasm', 'v2t-relaxed.wasm', '../vendor/font/font.css', '../vendor/font/vazirmatn.woff2', '../icons/icon-192.png'];
const hash = createHash('sha256').update(page);
for (const f of files.slice(1)) hash.update(await readFile(new URL(f, out)));
const sw = (await readFile(new URL('src/v2t/sw.js', root))).toString();
await save('sw.js', swap(swap(sw, '__VERSION__', hash.digest('hex').slice(0, 12)), '__FILES__', JSON.stringify(files)));
