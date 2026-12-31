// Adds the offline speech-to-text page (TinyASR, Apache 2.0) to _site/asr/ after build:site.
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const SRC = 'https://raw.githubusercontent.com/dkaraush/tinyasr/c2e03f26442ab2e4b9e14c3919a85eede2f86d84/';
const out = new URL('_site/asr/', import.meta.url);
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
const swap = (text, pattern, value) => {
  if (!pattern.test(text)) throw new Error(`asr: ${pattern} not found`);
  return text.replace(pattern, value);
};

for (const f of ['tinyasr.wasm', 'tinyasr-relaxed.wasm', 'tinyasr-mt.wasm', 'tinyasr-mt-relaxed.wasm']) await save(f, await get(`web/${f}`));
for (const f of ['fa.tzf', 'silero_vad.onnx', 'tinypar.tpar', 'tinylid.bin']) await save(`models/${f}.gz`, await get(`models/${f}.gz`));
await save('LICENSE', await get('LICENSE'));

let html = (await get('web/index.html')).toString();
html = swap(html, /const BASE = "\.\.\/models\/";/, 'const BASE = "models/";');
// Only the Persian model is published.
html = swap(html, /(const MODELS = \[[\s\S]*?\n\])/, '$1.filter(m => m.file === "fa.tzf")');
// Keep downloaded models on the device.
html = swap(html, /async function fetchModelFile\(name\) \{\n {2}const r = await fetch\(name \+ "\.gz"\);/,
  'async function fetchModelFile(name) {\n  const cache = await caches.open("asr-models-v1").catch(() => null);\n' +
  '  const hit = cache && await cache.match(name + ".gz");\n  if (hit) return hit;\n  const r = await fetch(name + ".gz");\n' +
  '  if (r.ok && cache) await cache.put(name + ".gz", r.clone()).catch(() => {});');
// One model only: no language auto-detect.
html = swap(html, /\$\("model"\)\.insertAdjacentHTML\("beforeend", `<option value="auto">[^\n]*\n/, '');
html = swap(html, /\$\("model"\)\.value = "auto";/, '$("model").value = "0";');
// The suite already has its own service worker.
html = swap(html, /"serviceWorker" in navigator\)/, 'false)');
html = swap(html, /<body[^>]*>/, '$&\n<p dir="rtl" style="text-align:center"><a href="../">→ بازگشت</a> · ویس به متن: «Transcribe a file» را بزنید و فایل صوتی را انتخاب کنید. صدا از دستگاه شما خارج نمی‌شود.</p>');
await save('index.html', html);

const home = new URL('_site/index.html', import.meta.url);
const link = '<a href="asr/" dir="rtl" style="position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:9999;padding:10px 14px;border-radius:24px;background:#5b5bf0;color:#fff;text-decoration:none">🎙️ ویس به متن</a>\n';
const page = await readFile(home, 'utf8');
const end = page.lastIndexOf('</body>');
await writeFile(home, end < 0 ? page + link : page.slice(0, end) + link + page.slice(end));
