// Builds the single-file app from src/.
//   node build.mjs          write "AAI Suite Updated.html"
//   node build.mjs --check  fail if the committed file does not match src/
//   node build.mjs --site   also write _site/, the installable offline web app
import { build } from 'esbuild';
import { buildSite } from './build-site.mjs';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('.', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');
const OUT = new URL('AAI Suite Updated.html', root);

const { outputFiles } = await build({
  entryPoints: ['src/js/main.js'],
  absWorkingDir: fileURLToPath(root),
  bundle: true,
  format: 'iife',
  target: 'es2022',
  charset: 'utf8',
  legalComments: 'none',
  write: false,
});

let html = await read('src/index.html');
for (const [marker, name] of [...html.matchAll(/\/\* build:css (\w+) \*\//g)]) {
  const css = await read(`src/styles/${name}.css`);
  html = html.replace(marker, () => css);
}
const js = outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
html = html.replace('/* build:js */', () => `\n${js}`).replace(/\r\n/g, '\n');

if (process.argv.includes('--check')) {
  const current = (await readFile(OUT, 'utf8').catch(() => '')).replace(/\r\n/g, '\n');
  if (current !== html) {
    console.error('"AAI Suite Updated.html" is out of date. Run: npm run build');
    process.exit(1);
  }
} else {
  await writeFile(OUT, html);
  if (process.argv.includes('--site')) await buildSite(html);
}
