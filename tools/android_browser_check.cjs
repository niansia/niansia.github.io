// Run against a disposable Android Google APIs emulator and a rendered _site
// served by the runner at http://127.0.0.1:4719. Only target the named AVD.
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {setTimeout: delay} = require('node:timers/promises');
const {_android} = require('playwright-core');
const origin = 'http://127.0.0.1:4719';
const serial = process.env.ANDROID_SERIAL || 'emulator-5554';
const adb = (...args) => execFileSync('adb', ['-s', serial, ...args], {
  timeout: 10000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']
}).trim();

// Chrome may serialize color-mix() as color(srgb ...). Composite translucent
// surfaces in a one-pixel canvas before calculating text contrast.
function contrast(elements) {
  const ctx = document.createElement('canvas').getContext('2d', {willReadFrequently:true});
  function paint(color) {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
  }
  function luminance() {
    const [r,g,b] = Array.from(ctx.getImageData(0,0,1,1).data, n => {
      const v = n / 255;
      return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
    });
    return .2126 * r + .7152 * g + .0722 * b;
  }
  return elements.map(el => {
    const css = getComputedStyle(el);
    const layers = [];
    for (let node = el; node; node = node.parentElement)
      layers.unshift(getComputedStyle(node).backgroundColor);
    paint('#fff');
    layers.forEach(paint);
    const bg = luminance();
    paint(css.webkitTextFillColor || css.color);
    const fg = luminance();
    return (Math.max(fg,bg) + .05) / (Math.min(fg,bg) + .05);
  });
}

async function checkPage(page) {
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => new URL(route.request().url()).origin === origin
    ? route.continue() : route.abort());
  await page.goto(origin + '/?festival=off', {waitUntil:'domcontentloaded', timeout:45000});
  await page.waitForFunction(() => window.NIANSIA_APP && window.NIANSIA_FESTIVAL);
  const info = await page.evaluate(() => ({
    ua:navigator.userAgent, width:innerWidth, height:innerHeight,
    touch:navigator.maxTouchPoints, dark:matchMedia('(prefers-color-scheme:dark)').matches
  }));
  console.log(info);
  assert.match(info.ua, /Android.*Chrome\/.*Mobile/);
  assert.ok(info.touch > 0 && info.width < 700 && info.dark);
  await page.evaluate(() => window.NIANSIA_APP.setMotion(false));

  const menu = page.locator('[data-language-menu]');
  const label = page.locator('.locale-option span').first();
  await menu.waitFor();
  const languages = [['zh-TW','繁','首頁'], ['zh-CN','简','首页'], ['en','EN','Home']];
  for (const [theme, skin] of [['dark','off'], ['glass-night','halloween'],
    ['glass-night','christmas'], ['dark','nye'], ['dark','newyear'], ['dark','off']]) {
    await page.evaluate(([theme, skin]) => {
      window.NIANSIA_APP.setTheme(theme);
      window.NIANSIA_APP.runCommand('festival ' + skin);
    }, [theme, skin]);
    await page.waitForFunction(([theme, skin]) => {
      const data = document.documentElement.dataset;
      return data.theme === theme && (data.fskin || 'off') === skin;
    }, [theme, skin]);
    let worst = Infinity;
    for (const [lang,abbr,home] of languages) {
      await menu.tap();
      const options = page.locator('[data-language-option]:visible');
      await options.first().waitFor();
      assert.ok(await options.evaluateAll(items => items.every(item => {
        const box = item.getBoundingClientRect();
        return box.left >= -1 && box.right <= innerWidth + 1 &&
          box.top >= -1 && box.bottom <= innerHeight + 1 &&
          item.scrollWidth <= item.clientWidth + 1;
      })), 'Language choices must fit the screen');
      const ratios = await options.evaluateAll(contrast);
      assert.equal(ratios.length, languages.length, 'Missing language choices');
      await page.locator('[data-language-option="' + lang + '"]').tap();
      await options.first().waitFor({state:'hidden'});
      await page.waitForFunction(lang => document.documentElement.lang === lang, lang);
      await label.waitFor();
      assert.equal((await label.innerText()).trim(), abbr);
      assert.equal((await page.locator('.phone-tabs [aria-current=page]').innerText()).trim(), home);
      worst = Math.min(worst, ...ratios, ...await label.evaluateAll(contrast));
      assert.ok(worst >= 4.5, `${theme}/${skin}/${lang} text contrast ${worst}`);
      const state = await page.evaluate(() => {
        const html = document.documentElement;
        const out = document.querySelector('.terminal-output');
        return {
          theme:html.dataset.theme, skin:html.dataset.fskin || 'off',
          lang:window.NIANSIA_APP.locale(), scheme:getComputedStyle(html).colorScheme,
          overflow:html.scrollWidth > html.clientWidth + 1 || out.scrollWidth > out.clientWidth + 1
        };
      });
      assert.deepEqual(state, {theme,skin,lang,scheme:['christmas','newyear'].includes(skin) ? 'light' : 'dark', overflow:false});
    }
    console.log({theme, skin, locales:languages.length, minContrast:worst.toFixed(2)});
  }
  for (const mode of ['readable','theme']) {
    await page.locator('[data-action=styles]').tap();
    await page.locator('[data-type-mode-pick="'+mode+'"]').tap();
    assert.equal(await page.locator('html').getAttribute('data-type-mode'),mode);
    await page.locator('[data-action=styles]').tap();
  }
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].map(f => [f.family.replace(/["']/g,''), f.status]);
  });
  console.log('Typography',fonts);
  assert.ok(!fonts.some(([,state])=>state==='error'));
  for (const family of ['Nunito','JetBrains','Niansia Round','Niansia Round SC']) {
    assert.ok(fonts.some(([name,state])=>name===family && state==='loaded'),family);
  }
  assert.deepEqual(errors, []);
}

async function main() {
  assert.match(serial, /^emulator-\d+$/, 'This check requires a disposable AVD');
  const deadline = Date.now() + 240000;
  for (;;) {
    try {
      if (adb('shell','getprop','sys.boot_completed') === '1' &&
          adb('shell','pm','path','com.android.chrome').startsWith('package:')) break;
    } catch { /* adb and the package manager can be offline during startup. */ }
    if (Date.now() >= deadline) throw Error('Timed out waiting for Chrome on ' + serial);
    await delay(2000);
  }
  assert.ok(adb('shell','getprop','ro.boot.qemu') === '1' || adb('shell','getprop','ro.kernel.qemu') === '1');
  console.log('Android', adb('shell','getprop','ro.build.version.release'),
    adb('shell','dumpsys','package','com.android.chrome').match(/versionName=\S+/)?.[0]);
  adb('shell','wm','dismiss-keyguard');
  adb('shell','cmd','uimode','night','yes');
  adb('reverse','tcp:4719','tcp:4719');
  const device = (await _android.devices({omitDriverInstall:true})).find(d => d.serial() === serial);
  assert.ok(device, 'Playwright could not attach to ' + serial);
  // launchBrowser has no implicit timeout if Chrome never opens its CDP socket.
  const timer = setTimeout(() => {
    console.error('Android Chrome did not start. Check the AVD image and Chrome package.');
    process.exit(1);
  }, 90000);
  try {
    const context = await device.launchBrowser({
      pkg:'com.android.chrome', hasTouch:true, colorScheme:'dark',
      args:['--no-first-run', '--disable-search-engine-choice-screen']
    });
    clearTimeout(timer);
    try { await checkPage(context.pages()[0] || await context.newPage()); }
    finally { await context.close(); }
  } finally {
    clearTimeout(timer);
    await device.close();
    adb('reverse','--remove','tcp:4719');
  }
}

if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1; });
