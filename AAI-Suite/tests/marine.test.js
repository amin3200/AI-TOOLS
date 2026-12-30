import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { chromium } from 'playwright';
import { preparePage } from './helpers.js';

const APP = new URL('../AAI%20Suite%20Updated.html', import.meta.url).href;

describe('Windy map and weekly image', () => {
  let browser, context, page, errors;
  before(async () => {
    // A UTF-8 locale, so Chromium keeps the Persian city name in the download's file name.
    browser = await chromium.launch({ env: { ...process.env, LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8' } });
    context = await browser.newContext({ acceptDownloads: true });
    ({ page, errors } = await preparePage(context));
    // A device that can share files: saving must still download.
    await context.addInitScript(() => {
      window.shared = 0;
      navigator.canShare = () => true;
      navigator.share = async () => { window.shared++; };
    });
    await page.goto(APP);
  });
  after(async () => { await browser.close(); });

  const src = () => page.locator('.windy iframe').getAttribute('src');

  it('shows the map by default and follows the chosen layer', async () => {
    await page.evaluate(() => { location.hash = 'marine'; });
    assert.match(await src(), /overlay=wind&product=ecmwf&/);
    await page.locator('[data-w="waves"]').click();
    assert.match(await src(), /overlay=waves&product=ecmwfWaves/);
    await page.locator('#wy-t').click();
    assert.equal(await page.locator('.windy iframe').count(), 0);
  });

  it('centres on the FPSO with a star, and drops the star when the map can move', async () => {
    await page.locator('#wy-t').click();
    assert.match(await src(), /lat=26\.7256&lon=52\.0726/);
    assert.equal(await page.locator('.wy-star').isVisible(), true);
    await page.locator('[data-z="1"]').click();
    assert.match(await src(), /zoom=9/);
    await page.locator('#wy-m').click();
    assert.equal(await page.locator('.wy-star').isVisible(), false);
    await page.locator('[data-f="route"]').click();
    assert.equal(await page.locator('.wy-star').isVisible(), false);
    assert.doesNotMatch(await src(), /&lon=52\.0726&detail/);
  });

  it('plans FPSO departures for a day range and puts them in the trip report', async () => {
    await page.evaluate(() => { location.hash = 'home'; });
    await page.evaluate(() => { location.hash = 'marine'; });
    await page.locator('#pfrom').selectOption('0');
    await page.locator('#pto').selectOption('3');
    await page.locator('#pgo').click();
    await page.locator('[data-card="best"]').waitFor();
    assert.equal(await page.locator('[data-card="worst"]').count(), 1);
    assert.equal(await page.locator('#plr .pday:not(.pax)').count(), 4);
    await page.locator('#prep').click();
    const own = page.frameLocator('#rpt-fr').locator('.rp');
    await own.waitFor();
    for (const part of ['برنامه‌ریز حرکت', 'خلاصه‌ی روزانه', 'نمای ساعتی', 'ناخدا']) assert.ok((await own.innerText()).includes(part), part);
    await page.locator('#rpt-font').selectOption('sahel');
    await page.frameLocator('#rpt-fr').locator('.rp').waitFor();
    assert.match(await page.locator('#rpt-fr').getAttribute('srcdoc'), /--rpf:'Sahel'/);
    const [image] = await Promise.all([page.waitForEvent('download'), page.locator('#rpt-png').click()]);
    assert.match(image.suggestedFilename(), /Planner.*\.png$/);
    await page.locator('#rpt-x').click();
    await page.locator('[data-card="best"] button').click();
    await page.locator('#mres .mcard').waitFor();
    assert.match(await page.locator('#mpts .mn').last().inputValue(), /FPSO/);
    await page.getByRole('button', { name: /گزارش/ }).first().click();
    const report = page.frameLocator('#rpt-fr').locator('.rp');
    await report.waitFor();
    const text = await report.innerText();
    for (const part of ['نتیجه:', 'برنامه‌ی سفر', 'زمان‌بندی جایگزین', 'ناخدا', 'پیوست']) assert.ok(text.includes(part), part);
    await page.locator('#rpt-x').click();
    assert.deepEqual(errors, []);
  });

  it('saves the weekly picture, and shares only from the share button', async () => {
    await page.evaluate(() => { location.hash = 'weather'; });
    await page.locator('#qsave').waitFor({ state: 'attached' });
    if (!(await page.locator('#qsave').isVisible())) await page.locator('#qtabs [data-m]').nth(1).click();
    await page.waitForTimeout(800);
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#qsave').click()]);
    assert.match(download.suggestedFilename(), /\.png$/);
    assert.equal(await page.evaluate(() => window.shared), 0);
    await page.locator('#qshare').click();
    await page.waitForFunction(() => window.shared === 1);
  });
});

describe('operation window page', () => {
  let browser, context, page, errors;
  before(async () => {
    browser = await chromium.launch();
    context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    ({ page, errors } = await preparePage(context));
    await page.goto(APP + '#window');
  });
  after(async () => { await browser.close(); });

  // The weather page's styles once reused these class names and broke this page.
  it('draws the hourly grid and keeps the headline a normal size', async () => {
    await page.locator('#wres .wh').waitFor();
    const cell = await page.locator('#wres .wcell').nth(5).boundingBox();
    assert.ok(cell.width > 5 && cell.height > 15, JSON.stringify(cell));
    const grid = await page.locator('#wres .wh').boundingBox();
    assert.ok(grid.height < 320, JSON.stringify(grid));
    for (const big of await page.locator('#wres .mcard p').first().all()) {
      assert.ok(parseFloat(await big.evaluate((e) => getComputedStyle(e).fontSize)) < 24);
    }
    assert.deepEqual(errors, []);
  });
});

describe('marine route GPX exchange', () => {
  let browser, context, page, errors;
  before(async () => {
    browser = await chromium.launch({ env: { ...process.env, LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8' } });
    context = await browser.newContext({ acceptDownloads: true });
    ({ page, errors } = await preparePage(context));
    await page.goto(APP + '#marine');
  });
  after(async () => { await browser.close(); });

  const names = () => page.locator('#mpts .mn').evaluateAll((els) => els.map((e) => e.value));
  const upload = (name, xml) => page.locator('#mimp').setInputFiles({ name, mimeType: 'application/gpx+xml', buffer: Buffer.from(xml) });

  it('exports the route and imports it back unchanged', async () => {
    const before = await names();
    const [file] = await Promise.all([page.waitForEvent('download'), page.locator('#mgpx').click()]);
    assert.match(file.suggestedFilename(), /^AAI_Route_.*\.gpx$/);
    const xml = readFileSync(await file.path(), 'utf8');
    assert.equal(xml.match(/<rtept /g).length, before.length);
    await page.locator('#mpts .mn').first().fill('other');
    await upload('r.gpx', xml);
    await page.locator('#mgmsg', { hasText: 'وارد' }).waitFor();
    assert.deepEqual(await names(), before);
  });

  it('takes the recorded track, not the event marks, from a breadcrumb file', async () => {
    const mark = (lat) => `<wpt lat="${lat}" lon="50"><name>mark</name></wpt>`;
    await upload('trail.gpx', `<gpx>${mark(20)}${mark(21)}<trk><name>trip</name><trkseg><trkpt lat="26.5" lon="54"/><trkpt lat="26.7" lon="53"/><trkpt lat="26.72" lon="52.07"/></trkseg></trk></gpx>`);
    await page.locator('#mgmsg', { hasText: 'trip' }).waitFor();
    assert.equal((await names()).length, 3);
  });

  it('simplifies a long track and neutralises markup in names', async () => {
    const pts = Array.from({ length: 200 }, (_, i) => `<trkpt lat="${26.5 + Math.sin(i / 9) / 10}" lon="${54 - i / 100}"/>`).join('');
    await upload('long.gpx', `<gpx><trk><name>&lt;img src=x onerror=alert(1)&gt;</name><trkseg>${pts}</trkseg></trk></gpx>`);
    await page.locator('#mgmsg', { hasText: '۲۰۰' }).waitFor();
    assert.equal((await names()).length, 20);
    assert.equal(await page.locator('#view img[src="x"]').count(), 0);
    await upload('bad.gpx', 'not xml <');
    await page.locator('#mgmsg', { hasText: 'معتبر نیست' }).waitFor();
    assert.deepEqual(errors, []);
  });
});

describe('live home tile', () => {
  const offline = (url) => url.hostname.endsWith('open-meteo.com');
  let browser, context, page, errors;
  before(async () => {
    browser = await chromium.launch();
    context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    ({ page, errors } = await preparePage(context));
    await page.goto(APP + '#home');
  });
  after(async () => { await browser.close(); });

  it('is off by default and shows the chosen place once enabled', async () => {
    await page.locator('#tgear').click();
    assert.equal(await page.locator('#livebox').count(), 0);
    await page.locator('[data-m="2"]').click();
    await page.locator('#livebox .lv-vals').waitFor();
    assert.match(await page.locator('#livebox .lv-head').innerText(), /FPSO Cyrus/);
    const names = await page.locator('#tplace option').allInnerTexts();
    for (const n of ['سیری', 'لاوان', 'بندر آفتاب', 'بندر چارک', 'بندر نخیلو', 'بهرگان', 'خارگ']) assert.ok(names.includes(n), n);
    await page.locator('#tplace').selectOption({ label: 'لاوان' });
    await page.locator('#livebox .lv-head', { hasText: 'لاوان' }).waitFor();
    assert.deepEqual(errors, []);
  });

  it('greys out an old reading instead of showing it as current', async () => {
    await page.evaluate(() => {
      const key = Object.keys(localStorage).find((k) => k.includes('tilelive'));
      const value = JSON.parse(localStorage.getItem(key));
      value.at -= 5 * 36e5;
      localStorage.setItem(key, JSON.stringify(value));
    });
    // A page route, so that it takes priority over the mocked forecast.
    await page.route(offline, (route) => route.abort());
    await page.reload();
    await page.locator('#livebox.old').waitFor();
    assert.match(await page.locator('#livebox').innerText(), /داده‌ی قدیمی/);
    assert.equal(await page.locator('#lvnext').count(), 0);
  });

  it('opens the planner for the tile destination', async () => {
    await page.unroute(offline);
    await page.evaluate(() => {
      for (const k of Object.keys(localStorage)) if (k.includes('tilelive')) localStorage.removeItem(k);
      const key = Object.keys(localStorage).find((k) => k.includes('tilecfg'));
      const cfg = JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key.replace('tilecfg', 'mr'), JSON.stringify({ lim: { hs: [50, 60], ws: [90, 99], gu: [90, 99] } }));
      localStorage.setItem(key, JSON.stringify(cfg));
    });
    await page.reload();
    await page.locator('#lvnext').click();
    await page.locator('[data-card="best"]').waitFor();
    assert.equal(await page.locator('#pdest option:checked').innerText(), 'لاوان');
  });
});
