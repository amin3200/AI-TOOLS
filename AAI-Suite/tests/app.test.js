import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, it } from 'node:test';
import { chromium } from 'playwright';
import { preparePage } from './helpers.js';

const APP = new URL('../AAI%20Suite%20Updated.html', import.meta.url).href;
const ROUTES = ['home', 'calendar', 'photo', 'pdf', 'units', 'qr', 'measure', 'weather', 'marine', 'window', 'compare', 'backtest', 'trail', 'ocr', 'table', 'post', 'postedit', 'youtube', 'apps'];

describe('AAI Suite (built file)', () => {
  let browser, context;
  before(async () => { browser = await chromium.launch(); });
  after(async () => { await browser.close(); });

  const open = async () => {
    await context?.close();
    context = await browser.newContext({ timezoneId: 'Asia/Tehran', acceptDownloads: true });
    const app = await preparePage(context);
    await app.page.goto(APP);
    return app;
  };

  it('renders every route without page errors', async () => {
    const { page, errors } = await open();
    for (const name of ROUTES) {
      await page.evaluate((hash) => { location.hash = hash; }, name);
      await page.waitForTimeout(400);
      assert.ok((await page.locator('#view').innerText()).length > 0, `${name} is empty`);
    }
    assert.deepEqual(errors, []);
  });

  it('survives leaving the comparison page while data is loading', async () => {
    const { page, errors } = await open();
    for (let i = 0; i < 3; i++) {
      await page.evaluate(() => { location.hash = 'compare'; });
      await page.evaluate(() => { location.hash = 'trail'; });
    }
    await page.waitForTimeout(800);
    assert.deepEqual(errors, []);
  });

  it('shows the reflections guide on first visit until it is turned off', async () => {
    const { page, errors } = await open();
    const guide = page.locator('.daily-guide');
    await guide.waitFor();
    for (let i = 0; i < 8; i++) await page.locator('[data-guide="next"]').click();
    assert.equal(await page.locator('[data-guide="next"]').innerText(), 'پایان');
    await page.locator('[data-guide="close"]').click();
    await page.reload();
    await page.locator('[data-guide="off"]').click();
    await page.reload();
    await page.locator('#daily').waitFor();
    assert.equal(await guide.count(), 0);
    await page.locator('#dailyhelp').click();
    await guide.waitFor();
    assert.deepEqual(errors, []);
  });

  for (const kind of ['walk', 'boat', 'car']) {
    it(`keeps the "${kind}" track type through GPX import and export`, async () => {
      const { page } = await open();
      await page.evaluate(() => { location.hash = 'trail'; });
      const gpx = `<gpx version="1.1"><trk><name>T-${kind}</name><type>${kind}</type><trkseg>
        <trkpt lat="27.00" lon="53.00"><time>2026-06-15T04:00:00Z</time></trkpt>
        <trkpt lat="27.01" lon="53.01"><time>2026-06-15T04:10:00Z</time></trkpt></trkseg></trk></gpx>`;
      await page.locator('#imp').setInputFiles({ name: 't.gpx', mimeType: 'application/gpx+xml', buffer: Buffer.from(gpx) });
      await page.locator('.trc', { hasText: `T-${kind}` }).locator('[data-a="det"]').click();
      const [download] = await Promise.all([page.waitForEvent('download'), page.locator('[data-x="gpx"]').click()]);
      assert.match(await readFile(await download.path(), 'utf8'), new RegExp(`<type>${kind}</type><trkseg>`));
    });
  }
});
