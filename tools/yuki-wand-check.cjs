// Serve the rendered _site locally, then run node tools/yuki-wand-check.cjs http://127.0.0.1:4717.
'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const url = new URL('/zh-tw/?festival=off', process.argv[2] || 'http://127.0.0.1:4717');
assert.ok(['localhost', '127.0.0.1'].includes(url.hostname) && url.protocol === 'http:');

async function check(browser, phone) {
  const page = await browser.newPage({
    viewport: phone ? {width:390, height:844} : {width:1360, height:850},
    isMobile:phone, hasTouch:phone, reducedMotion:'no-preference'
  });
  await page.route('**/*', route => new URL(route.request().url()).origin === url.origin ? route.continue() : route.abort());
  await page.goto(url.href, {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => window.YUKI_TEST && document.querySelector('.yuki.is-ready'));
  await page.evaluate(async () => {
    await YukiWardrobe.ready;
    YUKI_TEST.preview(3);
    YUKI.stay(true);
    if (!YUKI.visible()) YUKI.act('show');
  });
  for (const afterRelease of [false, true]) {
    await page.evaluate(() => YUKI.act('play:wand'));
    await page.waitForFunction(() => YUKI_TEST.state().wand?.caught);
    if (afterRelease) await page.waitForFunction(() => !YUKI_TEST.state().wand?.caught);
    // Use screen coordinates so the phone's full-page playfield receives the tap.
    const {x, y, width, height} = await page.locator('.yuki-hit').boundingBox();
    const cx = x + width / 2, cy = y + height / 2;
    if (phone) await page.touchscreen.tap(cx, cy);
    else await page.mouse.click(cx, cy);
    await page.locator('.yuki-menu').waitFor({timeout:2000});
    assert.equal(await page.locator('.yuki-hit').getAttribute('aria-expanded'), 'true');
    assert.equal(await page.locator('.yuki-wandfield').count(), 0);
    assert.equal(await page.evaluate(() => YUKI_TEST.state().wand), null);
    await page.keyboard.press('Escape');
  }
  await page.close();
}

(async () => {
  const browser = await chromium.launch({channel:process.env.PW_CHANNEL || 'chrome'});
  try {
    await check(browser, false);
    await check(browser, true);
    console.log('Yuki wand taps passed with mouse and touch, during and after a catch.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
