// Run after quarto render. Test the source stylesheet with a locally rendered shell.
const assert = require('node:assert/strict');
const {existsSync} = require('node:fs');
const path = require('node:path');
const {chromium,webkit,firefox} = require('playwright-core');
const engine=process.env.PW_CHANNEL||'chrome';
const root = path.resolve(__dirname,'..');
const site = path.join(root,'_site');
const origin = 'http://127.0.0.1:9941';

async function visit(browser,mobile) {
  const page = await browser.newPage({
    viewport:mobile?{width:360,height:800}:{width:1366,height:860},
    colorScheme:mobile?'dark':'light', reducedMotion:'reduce', ...(engine==='firefox'?{}:{isMobile:mobile}), hasTouch:mobile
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
  const menu=page.locator('[data-language-menu]');
  await menu.waitFor();
  await page.evaluate(()=>window.NIANSIA_APP.setTheme('glass-night'));
  for(const [locale,abbr,home] of [['zh-TW','繁','首頁'],['zh-CN','简','首页'],['en','EN','Home']]) {
    await menu.click();
    await page.locator('[data-language-option="'+locale+'"]').click();
    await page.waitForFunction(l=>document.documentElement.lang===l,locale);
    assert.equal(await page.locator('[data-language-option][aria-pressed=true]').getAttribute('data-language-option'),locale);
    assert.equal(await page.locator('.locale-option span').textContent(),abbr);
    const active=page.locator(mobile?'.phone-tabs [aria-current=page]':'.explorer nav .is-current');
    assert.equal((await active.innerText()).trim(),home);
    assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'glass-night');
  }

  await page.evaluate(()=>window.NIANSIA_APP.runCommand('activity'));
  await page.locator('input[data-day]').waitFor();
  await menu.focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  assert.ok(await menu.evaluate(el=>document.activeElement===el));
  assert.equal(await page.locator('.locale-option').evaluate(el=>getComputedStyle(el).outlineStyle),'solid');
  await menu.click();
  await page.locator('.language-options').waitFor();
  const stats=await page.evaluate(()=>{
    const html=document.documentElement;
    const picker=document.querySelector('.language-options');
    const check=[picker,...document.querySelectorAll('[data-language-option],select option')];
    const themes=window.NIANSIA_APP.themes;
    const skins=['',...window.NIANSIA_FESTIVAL.list.map(f=>f.id)];
    let tested=0, worst=Infinity;
    const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
    function luminance(rgb) {
      ctx.fillStyle=rgb;
      ctx.fillRect(0,0,1,1);
      const [r,g,b]=Array.from(ctx.getImageData(0,0,1,1).data,v=>{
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
        const fg=css.webkitTextFillColor||css.color,bg=css.backgroundColor;
        ctx.clearRect(0,0,1,1);
        luminance(getComputedStyle(picker).backgroundColor);
        if(ctx.getImageData(0,0,1,1).data[3]!==255) throw Error('Non-opaque popup '+theme+'/'+skin);
        const dark=luminance(bg),light=luminance(fg);
        const ratio=(Math.max(light,dark)+.05)/(Math.min(light,dark)+.05);
        if(!(ratio>=4.5)||css.colorScheme!==scheme)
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
  const browser=await (engine==='firefox'?firefox.launch():engine==='webkit'?webkit.launch():chromium.launch({channel:engine}));
  console.log(engine,browser.version());
  try {for(const mobile of [false,true]) await visit(browser,mobile);}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
