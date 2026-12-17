// Run after quarto render. Test the source stylesheet with a locally rendered shell.
const assert = require('node:assert/strict');
const {existsSync} = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright-core');
const root = path.resolve(__dirname,'..');
const site = path.join(root,'_site');
const origin = 'http://127.0.0.1:9941';

async function visit(browser,mobile) {
  const page = await browser.newPage({
    viewport:mobile?{width:360,height:800}:{width:1366,height:860},
    colorScheme:mobile?'dark':'light', reducedMotion:'reduce', isMobile:mobile, hasTouch:mobile
  });
  page.setDefaultTimeout(8000);
  // Keep the check offline, even when the page normally uses external services.
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin) return route.abort();
    const file=url.pathname==='/assets/css/desktop.css'?path.join(root,url.pathname):
      path.join(site,url.pathname==='/'?'index.html':url.pathname);
    return file.startsWith(root+path.sep) && existsSync(file) ? route.fulfill({path:file}) : route.abort();
  });
  await page.goto(origin+'/?festival=off',{waitUntil:'domcontentloaded'});
  const select=page.locator('[data-locale-select]');
  await select.waitFor();
  await page.evaluate(()=>window.NIANSIA_APP.setTheme('glass-night'));
  for(const [locale,abbr,home] of [['zh-TW','繁','首頁'],['zh-CN','简','首页'],['en','EN','Home']]) {
    await select.selectOption(locale);
    await page.waitForFunction(l=>document.documentElement.lang===l,locale);
    assert.equal(await select.inputValue(),locale);
    assert.equal(await page.locator('.locale-option span').textContent(),abbr);
    const active=page.locator(mobile?'.phone-tabs [aria-current=page]':'.explorer nav .is-current');
    assert.equal((await active.innerText()).trim(),home);
    assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'glass-night');
  }

  await page.evaluate(()=>window.NIANSIA_APP.runCommand('activity'));
  await page.locator('input[data-day]').waitFor();
  await select.focus();
  assert.equal(await page.locator('.locale-option').evaluate(el=>getComputedStyle(el).outlineStyle),'solid');
  const stats=await page.evaluate(()=>{
    const html=document.documentElement;
    const picker=document.querySelector('[data-locale-select]');
    const check=[picker,...document.querySelectorAll('select option')];
    const themes=window.NIANSIA_APP.themes;
    const skins=['',...window.NIANSIA_FESTIVAL.list.map(f=>f.id)];
    let tested=0, worst=Infinity;
    function luminance(rgb) {
      const [r,g,b]=rgb.match(/[\d.]+/g).map(v=>{
        const f=Number(v)/255;
        return f<=.04045 ? f/12.92 : ((f+.055)/1.055)**2.4;
      });
      return .2126*r+.7152*g+.0722*b;
    }
    for(const theme of themes) for(const skin of skins) {
      html.dataset.theme=theme;
      if(skin) html.dataset.fskin=skin; else delete html.dataset.fskin;
      const scheme=getComputedStyle(html).colorScheme;
      const date=document.querySelector('input[data-day]');
      if(getComputedStyle(date).colorScheme!==scheme) throw Error('Calendar scheme '+theme+'/'+skin);
      for(const el of check) {
        const css=getComputedStyle(el);
        const fg=css.color,bg=css.backgroundColor;
        const light=luminance(fg),dark=luminance(bg);
        const ratio=(Math.max(light,dark)+.05)/(Math.min(light,dark)+.05);
        if(!bg.startsWith('rgb(')||!(ratio>=4.5)||css.colorScheme!==scheme)
          throw Error(theme+'/'+skin+' '+el.tagName+' '+fg+' on '+bg);
        worst=Math.min(worst,ratio);
      }
      tested++;
    }
    return {themes:themes.length,skins:skins.length-1,tested,worst:worst.toFixed(2)};
  });
  console.log(mobile?'mobile':'desktop',stats);
  await page.close();
}

(async()=>{
  assert.ok(existsSync(path.join(site,'index.html')),'Run quarto render first');
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL||'chrome'});
  try {for(const mobile of [false,true]) await visit(browser,mobile);}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
