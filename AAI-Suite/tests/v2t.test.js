import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const SITE = new URL('../_site/', import.meta.url);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };

const server = createServer(async (req, res) => {
  let path = new URL(req.url, 'http://x').pathname.slice(1);
  if (!path || path.endsWith('/')) path += 'index.html';
  try {
    const body = await readFile(new URL(path, SITE));
    res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});

// One second of a quiet tone, as a WAV file.
function tone() {
  const n = 16000, b = Buffer.alloc(44 + 2 * n);
  b.write('RIFF'); b.writeUInt32LE(36 + 2 * n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(n, 24); b.writeUInt32LE(2 * n, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(2 * n, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(1000 * Math.sin(i / 8)), 44 + 2 * i);
  return b;
}

describe('V2T', () => {
  let browser;
  before(async () => {
    execFileSync(process.execPath, ['fetch-v2t.mjs'], { cwd: fileURLToPath(new URL('..', import.meta.url)) });
    await new Promise((done) => server.listen(0, '127.0.0.1', done));
    browser = await chromium.launch();
  });
  after(async () => { await browser?.close(); if (server.listening) server.close(); });

  it('transcribes a file with the server gone after preparing for offline use', async () => {
    const page = await (await browser.newContext()).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/v2t/`);
    await page.locator('#prepare:not([disabled])').click({ timeout: 90000 });
    await page.getByText('آماده‌ی کار آفلاین ✓').waitFor({ timeout: 90000 });
    server.closeAllConnections();
    await new Promise((done) => server.close(done));
    await page.reload();
    await page.locator('#file:not([disabled])').waitFor({ state: 'attached', timeout: 90000 });
    await page.locator('#file').setInputFiles({ name: 'tone.wav', mimeType: 'audio/wav', buffer: tone() });
    await page.getByText('تمام شد.').waitFor({ timeout: 90000 });
    await page.locator('#boost').check();
    // The tone has no words, so put some text in before saving it.
    await page.locator('#out').evaluate((el) => { el.textContent = 'متن آزمایشی'; });
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#savetext').click()]);
    assert.match(download.suggestedFilename(), /^v2t-.*\.txt$/);
    assert.equal(await readFile(await download.path(), 'utf8'), '\ufeffمتن آزمایشی');
    const [word] = await Promise.all([page.waitForEvent('download'), page.locator('#saveword').click()]);
    const docx = await readFile(await word.path(), 'utf8');
    assert.match(word.suggestedFilename(), /\.docx$/);
    assert.ok(docx.includes('متن آزمایشی') && docx.includes('B Nazanin') && docx.includes('w:val="both"'));

    /* global paras, renderFrozen, show -- globals of the V2T page */
    // An edit made while the transcript is still growing is kept.
    await page.locator('#clear').click();
    await page.evaluate(() => {
      paras[0].push({ text: 'سلام', start: 0 });
      renderFrozen();
      show();
    });
    await page.locator('#out').click();
    await page.keyboard.press('End');
    await page.keyboard.type(' ویرایش');
    const grown = await page.evaluate(() => {
      paras[0].push({ text: 'دوباره', start: 1 });
      renderFrozen();
      show();
      return document.getElementById('out').innerText;
    });
    assert.match(grown, /سلام\s+ویرایش\s+دوباره/);
    assert.deepEqual(errors, []);
  });
});
