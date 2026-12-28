import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { chromium } from 'playwright';

const APP = new URL('../AAI%20Suite%20Updated.html', import.meta.url).href;

describe('MOB and voice alerts', () => {
  let browser, context, page;
  const errors = [];
  before(async () => { browser = await chromium.launch(); });
  after(async () => { await browser.close(); });

  const open = async () => {
    await context?.close();
    context = await browser.newContext({ permissions: ['geolocation'], geolocation: { latitude: 27, longitude: 53, accuracy: 5 } });
    await context.route(/^https?:/, (r) => r.abort());
    // Record what would be spoken instead of using the machine's speech engine.
    await context.addInitScript(() => {
      window.said = [];
      window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
      Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [{ lang: 'fa-IR' }], speak: (u) => window.said.push(u.text), cancel() {} } });
    });
    page = await context.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('dialog', (d) => d.accept());
    await page.goto(`${APP}#trail`);
  };
  const said = (pattern) => page.waitForFunction((p) => window.said.some((t) => new RegExp(p).test(t)), pattern.source);

  it('marks a MOB, keeps it over a reload and ends on request', async () => {
    await open();
    await page.locator('[data-mob]').click();
    await said(/موقعیت نفر در آب ثبت شد/);
    await context.setGeolocation({ latitude: 27.001, longitude: 53, accuracy: 5 });
    await page.locator('#mob-d', { hasText: '۱۱۱' }).waitFor();
    assert.match(await page.locator('#mob-g').innerText(), /۱۸۰°/);

    await page.evaluate(() => { location.hash = 'home'; });
    await page.locator('#mobbar').waitFor();
    await page.reload();
    await page.locator('#mobbar').click();
    await page.locator('#mob-x').click();
    await page.locator('#go').waitFor();
    assert.equal(await page.locator('#mobbar').isVisible(), false);
    assert.deepEqual(errors, []);
  });

  it('speaks when the follower leaves the track and when they return', async () => {
    await open();
    const gpx = `<gpx><trk><name>R</name><trkseg>${[0, 1, 2, 3, 4, 5].map((i) => `<trkpt lat="${27 + i * 0.001}" lon="53"/>`).join('')}</trkseg></trk></gpx>`;
    await page.locator('#imp').setInputFiles({ name: 'r.gpx', mimeType: 'application/gpx+xml', buffer: Buffer.from(gpx) });
    await page.locator('.trc [data-a="fol"]').click();
    await said(/آغاز شد/);
    for (const [i, lon] of [53.001, 53.00101, 53.00102].entries()) {
      await context.setGeolocation({ latitude: 27.001 + i * 1e-6, longitude: lon, accuracy: 5 });
      await page.waitForTimeout(300);
    }
    await said(/از مسیر خارج شده‌اید.*سمت راست/);
    await context.setGeolocation({ latitude: 27.002, longitude: 53, accuracy: 5 });
    await said(/به مسیر برگشتید/);
    assert.deepEqual(errors, []);
  });
});
