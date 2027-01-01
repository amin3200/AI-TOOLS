import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { chromium } from 'playwright';

// Serves _site/ under a sub-path, as GitHub Pages does. Closing it stands in for "no signal".
const SITE = new URL('../_site/', import.meta.url);
const BASE = '/AI-TOOLS/';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };

const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname).slice(BASE.length) || 'index.html';
  try {
    const body = await readFile(new URL(path, SITE));
    res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});

describe('offline site', () => {
  let browser, page, url;
  const errors = [];
  const external = [];

  before(async () => {
    await new Promise((done) => server.listen(0, '127.0.0.1', done));
    url = `http://127.0.0.1:${server.address().port}${BASE}`;
    browser = await chromium.launch();
    const context = await browser.newContext();
    await context.route((u) => u.hostname !== '127.0.0.1', (route) => { external.push(route.request().url()); return route.abort(); });
    page = await context.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(url);
    await page.getByText('آماده‌ی کار آفلاین').waitFor({ timeout: 90000 });
    server.closeAllConnections();
    await new Promise((done) => server.close(done));
    await page.reload();
  });
  after(async () => { await browser?.close(); if (server.listening) server.close(); });

  const go = (hash) => page.evaluate((h) => { location.hash = h; }, hash);

  it('opens again with the server gone', async () => {
    assert.equal(await page.locator('.cat').count(), 7);
    for (const name of ['weather', 'marine', 'window', 'trail', 'ocr', 'post', 'home']) {
      await go(name);
      await page.waitForTimeout(300);
      assert.ok((await page.locator('#view').innerText()).length > 0, `${name} is empty`);
    }
    assert.deepEqual(errors, []);
  });

  it('makes a QR code while offline', async () => {
    external.length = 0;
    await go('qr');
    await page.locator('[name="text"]').fill('AAI');
    await page.locator('#qform button').click();
    await page.locator('#qout').waitFor();
    assert.deepEqual(external, []);
  });

  it('loads the map library and font from the cache', async () => {
    external.length = 0;
    await go('marine');
    await page.locator('#mmap.leaflet-container').waitFor();
    assert.equal(await page.evaluate(() => document.fonts.load('16px Vazirmatn').then((f) => f.length > 0)), true);
    // The optional report fonts are bundled and cached as well.
    assert.equal(await page.evaluate(() => fetch('vendor/font/Sahel.woff2').then((r) => r.ok)), true);
    assert.deepEqual(external.filter((u) => /cdnjs|jsdelivr/.test(u)), []);
  });

  const recognise = async (file) => {
    await go('home');
    await go('ocr');
    await page.locator('#f').setInputFiles(file);
    await page.locator('#go').click();
    const result = page.locator('.res textarea').first();
    await result.waitFor({ timeout: 90000 });
    return result.inputValue();
  };

  const sample = async (kind) => {
    const sheet = await browser.newPage({ viewport: { width: 700, height: 200 } });
    await sheet.setContent('<p style="font:48px sans-serif">RIG REPAIR 2026</p>');
    const buffer = kind === 'pdf' ? await sheet.pdf() : await sheet.screenshot();
    await sheet.close();
    return { name: `s.${kind}`, mimeType: kind === 'pdf' ? 'application/pdf' : 'image/png', buffer };
  };

  for (const kind of ['png', 'pdf']) {
    it(`reads a ${kind} with OCR while offline`, async () => {
      assert.match(await recognise(await sample(kind)), /RIG REPAIR 2026/);
      assert.deepEqual(errors, []);
    });
  }
});
