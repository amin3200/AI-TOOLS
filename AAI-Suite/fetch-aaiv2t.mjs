// Adds AAIV2T (Persian speech-to-text) to _site/aaiv2t/ after build:site.
// The page is src/aaiv2t/page.html; the recognition engine and model are downloaded from upstream.
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const SRC = 'https://raw.githubusercontent.com/dkaraush/tinyasr/c2e03f26442ab2e4b9e14c3919a85eede2f86d84/';
const root = new URL('.', import.meta.url);
const out = new URL('_site/aaiv2t/', root);
const get = async (path) => {
  const r = await fetch(SRC + path);
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
};
const save = async (name, data) => {
  const to = new URL(name, out);
  await mkdir(new URL('.', to), { recursive: true });
  await writeFile(to, data);
};
// Every change must still match the upstream page, otherwise the build stops.
const swap = (text, from, to) => {
  const found = typeof from === 'string' ? text.includes(from) : from.test(text);
  if (!found) throw new Error(`aaiv2t: ${from} not found`);
  return typeof from === 'string' ? text.replaceAll(from, () => to) : text.replace(from, to);
};

for (const s of ['', '-relaxed', '-mt', '-mt-relaxed']) await save(`aaiv2t${s}.wasm`, await get(`web/tinyasr${s}.wasm`));
for (const f of ['fa.tzf', 'silero_vad.onnx', 'tinypar.tpar']) await save(`models/${f}.gz`, await get(`models/${f}.gz`));
await save('LICENSE', await get('LICENSE'));
// Apache 2.0: say where the engine comes from and that the page was changed.
await save('NOTICE', `AAIV2T uses the engine and model of ${SRC}\n(Apache License 2.0, see LICENSE). The web page has been modified.\n`);

const upstream = (await get('web/index.html')).toString();
const workers = upstream.match(/<script id="[a-z-]+" type="text\/plain">[\s\S]*?<\/script>/g);
let app = upstream.match(/<script>\n([\s\S]*?)\n<\/script>/)?.[1];
if (!workers || !app) throw new Error('aaiv2t: upstream scripts not found');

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
    '  const cache = await caches.open("aaiv2t-models-v1").catch(() => null);\n' +
    '  const hit = cache && await cache.match(name + ".gz");\n  if (hit) return hit;\n' +
    '  const r = await fetch(name + ".gz");\n' +
    '  if (r.ok && cache) await cache.put(name + ".gz", r.clone()).catch(() => {});'],
  ['boot().catch(', 'window.caches?.keys().then(keys => keys.filter(k => k.endsWith("-models-v1") && k !== "aaiv2t-models-v1").forEach(k => caches.delete(k)));\nboot().catch('],
  // The suite already has its own service worker.
  ['"serviceWorker" in navigator)', 'false)'],
  // Engine files and names kept on the device.
  ['pick("tinyasr")', 'pick("aaiv2t")'],
  ['pick("tinyasr-mt")', 'pick("aaiv2t-mt")'],
  ['"tinyasr.', '"aaiv2t.'],
  ['`tinyasr-${', '`aaiv2t-${'],
  // Live waveform.
  ['recAudio.push(x.slice()); ', 'window.aaiLevel(x); recAudio.push(x.slice()); '],
  ['closeMic(r);\n', 'closeMic(r);\n  window.aaiQuiet();\n'],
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
if (!logo) throw new Error('aaiv2t: logo not found');
let page = (await readFile(new URL('src/aaiv2t/page.html', root))).toString();
page = swap(page, '/* @@STYLES@@ */', styles);
page = swap(page, '<!-- @@LOGO@@ -->', logo);
page = swap(page, '<!-- @@ENGINE@@ -->', `${workers.join('\n')}\n<script>\n${app}\n</script>`);
await save('index.html', page);
