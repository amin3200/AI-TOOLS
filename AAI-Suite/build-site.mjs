// Turns the single-file app into an installable web app that works offline:
// third-party files are copied next to it and cached by a service worker.
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';

const root = new URL('.', import.meta.url);
const site = new URL('_site/', root);
const nm = (path) => new URL(`node_modules/${path}`, root);

// [source, destination]. "core" is cached on install, "extra" (OCR) right after.
const core = [
  [nm('leaflet/dist/leaflet.css'), 'vendor/leaflet/leaflet.css'],
  [nm('leaflet/dist/leaflet.js'), 'vendor/leaflet/leaflet.js'],
  ...['layers.png', 'layers-2x.png', 'marker-icon.png', 'marker-icon-2x.png', 'marker-shadow.png']
    .map((f) => [nm(`leaflet/dist/images/${f}`), `vendor/leaflet/images/${f}`]),
  [nm('vazirmatn/fonts/webfonts/Vazirmatn[wght].woff2'), 'vendor/font/vazirmatn.woff2'],
  ...['arabic', 'latin'].map((s) => [nm(`@fontsource/lalezar/files/lalezar-${s}-400-normal.woff2`), `vendor/font/lalezar-${s}.woff2`]),
  // Report fonts; the file names must match src/js/core/fonts.js.
  ...['arabic', 'latin'].map((s) => [nm(`@fontsource-variable/estedad/files/estedad-${s}-wght-normal.woff2`), `vendor/font/estedad-${s}.woff2`]),
  ...[['shabnam-font', ['Shabnam', 'Shabnam-Bold']], ['sahel-font', ['Sahel', 'Sahel-Bold', 'Sahel-Black']], ['samim-font', ['Samim', 'Samim-Bold']]]
    .flatMap(([pkg, names]) => names.map((n) => [nm(`${pkg}/dist/${n}.woff2`), `vendor/font/${n}.woff2`])),
  [nm('pdf-lib/dist/pdf-lib.min.js'), 'vendor/tools/pdf-lib.min.js'],
  [nm('qrcode-generator/dist/qrcode.js'), 'vendor/tools/qrcode.js'],
  [nm('jsqr/dist/jsQR.js'), 'vendor/tools/jsQR.js'],
  [new URL('src/pwa/font.css', root), 'vendor/font/font.css'],
  [new URL('charts/fpso-area-map.png', root), 'charts/fpso-area-map.png'],
  [new URL('src/pwa/pwa.js', root), 'pwa.js'],
  [new URL('src/pwa/manifest.webmanifest', root), 'manifest.webmanifest'],
  ...['icon-192.png', 'icon-512.png', 'icon-maskable.png']
    .map((f) => [new URL(`src/pwa/icons/${f}`, root), `icons/${f}`]),
];
const extra = [
  [nm('tesseract.js/dist/tesseract.min.js'), 'vendor/ocr/tesseract.min.js'],
  [nm('tesseract.js/dist/worker.min.js'), 'vendor/ocr/worker.min.js'],
  [nm('tesseract.js-core/tesseract-core-simd-lstm.wasm.js'), 'vendor/ocr/core/tesseract-core-simd-lstm.wasm.js'],
  [nm('tesseract.js-core/tesseract-core-lstm.wasm.js'), 'vendor/ocr/core/tesseract-core-lstm.wasm.js'],
  ...['eng', 'fas'].map((l) => [nm(`@tesseract.js-data/${l}/4.0.0_best_int/${l}.traineddata.gz`), `vendor/ocr/lang/${l}.traineddata.gz`]),
  [nm('pdfjs-dist/build/pdf.min.js'), 'vendor/pdf/pdf.min.js'],
  [nm('pdfjs-dist/build/pdf.worker.min.js'), 'vendor/pdf/pdf.worker.min.js'],
];

const assets = `<script>
(function(){var u=function(p){return new URL(p,document.baseURI).href};
window.AAI_ASSETS={leafletCss:u('vendor/leaflet/leaflet.css'),leafletJs:u('vendor/leaflet/leaflet.js'),
tesseractJs:u('vendor/ocr/tesseract.min.js'),
tesseractOptions:{workerPath:u('vendor/ocr/worker.min.js'),corePath:u('vendor/ocr/core'),langPath:u('vendor/ocr/lang')},
pdfJs:u('vendor/pdf/pdf.min.js'),pdfWorker:u('vendor/pdf/pdf.worker.min.js'),
pdfLibJs:u('vendor/tools/pdf-lib.min.js'),qrJs:u('vendor/tools/qrcode.js'),jsqrJs:u('vendor/tools/jsQR.js'),fontDir:u('vendor/font/'),voice:u('v2t/')};})();
</script>
`;
const head = `<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#5b5bf0">
<link rel="apple-touch-icon" href="icons/icon-192.png">
<link rel="stylesheet" href="vendor/font/font.css">`;

function replaceOnce(text, pattern, value) {
  if (!pattern.test(text)) throw new Error(`site build: ${pattern} not found`);
  return text.replace(pattern, () => value);
}

async function copyAll(list, hash) {
  for (const [from, to] of list) {
    const target = new URL(to, site);
    await mkdir(new URL('.', target), { recursive: true });
    await cp(from, target);
    hash.update(to).update(await readFile(from));
  }
  return list.map(([, to]) => to);
}

export async function buildSite(app) {
  await rm(site, { recursive: true, force: true });
  await mkdir(site, { recursive: true });

  // Swap the Google Fonts links for the bundled font, then add the PWA pieces.
  // The first three matches are the page's own links; exported reports keep theirs.
  let html = replaceOnce(app, /<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\n<link rel="preconnect"[^\n]*\n<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^\n]*/, head);
  html = replaceOnce(html, /<script>\n\(\(\) => \{/, `${assets}<script src="pwa.js" defer></script>\n<script>\n(() => {`);
  await writeFile(new URL('index.html', site), html);
  // V2D download page, with the same styles, font and logo as the app.
  const read = (path) => readFile(new URL(path, root), 'utf8');
  const logo = (await read('src/index.html')).match(/<button class="brand"[^>]*>\s*(<svg[\s\S]*?<\/svg>)/)?.[1] ?? '';
  let ytd = replaceOnce(await read('src/v2d/page.html'), /\/\* @@STYLES@@ \*\//, await read('src/styles/base.css'));
  ytd = replaceOnce(ytd, /<!-- @@LOGO@@ -->/, logo);
  // The Android version comes from the Gradle file, so the page cannot fall behind.
  const android = (await read('../V2D/Android/app/build.gradle.kts')).match(/versionName = "([^"]+)"/)?.[1];
  if (!android) throw new Error('site build: V2D versionName not found');
  ytd = replaceOnce(ytd, /@@ANDROID_VERSION@@/, android);
  await mkdir(new URL('v2d/', site), { recursive: true });
  await writeFile(new URL('v2d/index.html', site), ytd);
  // The Android widget reads new passages from here, without a new APK.
  await cp(new URL('src/js/app/book.json', root), new URL('book.json', site));

  const coreHash = createHash('sha256').update(html);
  const extraHash = createHash('sha256');
  const shell = ['./', ...(await copyAll(core, coreHash))];
  const libs = await copyAll(extra, extraHash);

  const sw = (await readFile(new URL('src/pwa/sw.js', root), 'utf8'))
    .replace('__SHELL_VERSION__', coreHash.digest('hex').slice(0, 12))
    .replace('__LIBS_VERSION__', extraHash.digest('hex').slice(0, 12))
    .replace('__SHELL_FILES__', JSON.stringify(shell))
    .replace('__LIB_FILES__', JSON.stringify(libs));
  await writeFile(new URL('sw.js', site), sw);
}
