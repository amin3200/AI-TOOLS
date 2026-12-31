import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, it } from 'node:test';
import { chromium } from 'playwright';
import { preparePage } from './helpers.js';

const APP = new URL('../AAI%20Suite%20Updated.html', import.meta.url).href;
const vendor = {
  'pdf-lib.min.js': 'pdf-lib/dist/pdf-lib.min.js',
  'qrcode.js': 'qrcode-generator/dist/qrcode.js',
  'jsQR.js': 'jsqr/dist/jsQR.js',
};

describe('calendar and everyday tools', () => {
  let browser, context;
  before(async () => { browser = await chromium.launch(); });
  after(async () => { await browser.close(); });

  const open = async (hash) => {
    await context?.close();
    context = await browser.newContext({ timezoneId: 'Asia/Tehran', acceptDownloads: true });
    const app = await preparePage(context);
    for (const [name, path] of Object.entries(vendor))
      await app.page.route(`**/${name}`, (route) => route.fulfill({ path: fileURLToPath(new URL(`../node_modules/${path}`, import.meta.url)), contentType: 'text/javascript' }));
    await app.page.goto(`${APP}#${hash}`);
    return app;
  };

  it('keeps a birthday, switches theme and shows every tab', async () => {
    const { page, errors } = await open('calendar');
    await page.locator('[data-tab="birth"]').click();
    await page.locator('[name="who"]').fill('<b>سارا</b>');
    await page.locator('#bform .cal-go').click();
    await page.reload();
    await page.locator('[data-tab="birth"]').click();
    assert.equal(await page.locator('.cal-row strong').innerText(), '<b>سارا</b>');
    for (const tab of ['convert', 'diff', 'count', 'theme', 'month']) await page.locator(`[data-tab="${tab}"]`).click();
    await page.locator('[data-tab="theme"]').click();
    assert.ok((await page.locator('[data-theme-id]').count()) >= 14);
    await page.locator('[data-theme-id="yalda"]').click();
    await page.evaluate(() => { location.hash = 'home'; });
    assert.equal(await page.locator('.cal-tile').getAttribute('data-theme'), 'yalda');
    assert.deepEqual(errors, []);
  });

  it('makes a QR code that reads back, including Persian text', async () => {
    const { page, errors } = await open('qr');
    await page.locator('[name="text"]').fill('سلام AAI https://example.com');
    await page.locator('#qform button').click();
    await page.locator('#qout').waitFor();
    const [png] = await Promise.all([page.waitForEvent('download'), page.locator('#qsave').click()]);
    await page.locator('#qfile').setInputFiles({ name: 'qr.png', mimeType: 'image/png', buffer: await readFile(await png.path()) });
    await page.locator('#qread pre').waitFor();
    assert.equal(await page.locator('#qread pre').innerText(), 'سلام AAI https://example.com');
    assert.deepEqual(errors, []);
  });

  it('shrinks a photo, then builds, merges and splits PDF files', async () => {
    const { page, errors } = await open('photo');
    const png = await page.screenshot();
    const image = { name: 'a.png', mimeType: 'image/png', buffer: png };
    await page.locator('#pfile').setInputFiles(image);
    const [small] = await Promise.all([page.waitForEvent('download'), page.locator('#pout button').click()]);
    assert.equal(small.suggestedFilename(), 'a-small.jpg');

    await page.evaluate(() => { location.hash = 'pdf'; });
    await page.locator('#dfile').setInputFiles([image, image]);
    const [made] = await Promise.all([page.waitForEvent('download'), page.locator('#dgo').click()]);
    const pdf = { name: 'x.pdf', mimeType: 'application/pdf', buffer: await readFile(await made.path()) };
    await page.locator('[data-m="merge"]').click();
    await page.locator('#dfile').setInputFiles([pdf, pdf]);
    const [merged] = await Promise.all([page.waitForEvent('download'), page.locator('#dgo').click()]);
    await page.locator('[data-m="split"]').click();
    await page.locator('#dfile').setInputFiles({ ...pdf, buffer: await readFile(await merged.path()) });
    await page.getByText('۴ صفحه').waitFor();
    await page.locator('#dranges').fill('2-3');
    const [part] = await Promise.all([page.waitForEvent('download'), page.locator('#dgo').click()]);
    assert.equal(part.suggestedFilename(), 'x-2-3.pdf');
    assert.deepEqual(errors, []);
  });

  it('converts units', async () => {
    const { page, errors } = await open('units');
    await page.locator('#usearch').fill('psi');
    await page.locator('[data-u="psi"]').click();
    await page.locator('#uval').fill('۱۰۰');
    assert.match(await page.locator('#uout').innerText(), /6\.894757\d* bar/);
    assert.deepEqual(errors, []);
  });
});

describe('favourite cities', () => {
  let browser;
  before(async () => { browser = await chromium.launch(); });
  after(async () => { await browser.close(); });

  it('removes a default city, adds the current one and keeps both changes', async () => {
    const context = await browser.newContext();
    const app = await preparePage(context);
    const { page, errors } = app;
    await page.goto(APP);
    await page.evaluate(() => {
      localStorage.setItem('aai:city', JSON.stringify({ name: 'رشت', lat: 37.28, lon: 49.58 }));
      location.hash = 'weather';
    });
    const names = () => page.locator('#cpick [data-i]').allInnerTexts();
    await page.locator('[data-a="edit"]').click();
    await page.getByRole('button', { name: 'حذف تهران' }).click();
    await page.locator('[data-a="edit"]').click();
    await page.locator('[data-a="add"]').click();
    await page.reload();
    const list = await names();
    assert.ok(!list.includes('تهران'));
    assert.ok(list.includes('رشت'));
    assert.equal(await page.locator('[data-a="add"]').count(), 0);
    await page.evaluate(() => { location.hash = 'compare'; });
    assert.deepEqual(await names(), list);
    assert.deepEqual(errors, []);
    await context.close();
  });
});
