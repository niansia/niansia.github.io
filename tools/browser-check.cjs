// Usage: PW_CHANNEL=webkit node tools/browser-check.cjs http://127.0.0.1:4719
// Only read local pages or the published site. Each browser context gets fresh preferences.
const assert=require('node:assert/strict');
const {chromium,firefox,webkit}=require('playwright-core');
const engine=process.env.PW_CHANNEL||'chrome';
const base=new URL(process.argv[2]||'http://127.0.0.1:4719');
assert.ok(['127.0.0.1','localhost','niansia.com'].includes(base.hostname));

async function check(browser,phone){
  const page=await browser.newPage({
    viewport:phone?{width:390,height:844}:{width:1350,height:860},
    ...(engine==='firefox'?{}:{isMobile:phone}),hasTouch:phone,
    colorScheme:phone?'dark':'light',reducedMotion:phone?'no-preference':'reduce',
    timezoneId:phone?'America/Los_Angeles':'Asia/Taipei'
  });
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(15000);
  await page.route('**/*',route=>new URL(route.request().url()).origin===base.origin?route.continue():route.abort());
  await page.goto(new URL('/?festival=nye',base).href,{waitUntil:'domcontentloaded',timeout:45000});
  const get=s=>page.locator(s);
  const tap=s=>phone?get(s).tap():get(s).click();
  const idle=()=>page.waitForFunction(()=>!document.documentElement.dataset.vt);
  const menu='[data-language-menu]',styles='[data-action=styles]',skin='[data-fest-skin]';
  const html=get('html');
  const checkSkin=async(id,dark)=>{
    await idle();
    assert.equal(await html.getAttribute('data-fskin'),id);
    assert.equal(await html.evaluate(el=>getComputedStyle(el).colorScheme),dark?'dark':'light');
    assert.equal(await get('[data-action=theme]').getAttribute('aria-pressed'),String(dark));
  };
  async function switchTo(lang){
    await tap(menu);
    assert.equal(await get(menu).getAttribute('aria-expanded'),'true');
    assert.equal(await get('.style-popover').isVisible(),false);
    const rect=await get('.language-options').boundingBox();
    assert.ok(rect && rect.x>=0 && rect.y>=0 && rect.x+rect.width<=page.viewportSize().width+1
      && rect.y+rect.height<=page.viewportSize().height+1,JSON.stringify(rect));
    await tap('[data-language-option="'+lang+'"]');
    await page.waitForFunction(lang=>document.documentElement.lang===lang,lang);
    await idle();
    assert.equal(await get(menu).getAttribute('aria-expanded'),'false');
    assert.equal(await get('[data-language-option][aria-pressed=true]').getAttribute('lang'),lang);
  }
  await get('.window-peek').waitFor();
  // Recent Quarto builds make <main> focusable. Exercise the same WebKit
  // click path even if the locally installed Quarto predates this change.
  await page.locator('main#quarto-document-content').evaluate(el=>el.tabIndex=-1);
  await checkSkin('nye',true);
  await switchTo('zh-TW');
  await checkSkin('nye',true);
  assert.equal(new URL(page.url()).searchParams.get('festival'),'nye');
  await page.evaluate(()=>window.NiansiaSeasons.command('season','spring'));
  assert.equal(await html.getAttribute('data-weather'),'clear');
  await tap(styles);
  assert.equal(await get('.style-option[aria-pressed=true]').count(),1);
  await tap(skin);
  await checkSkin(null,false);
  assert.match(await html.getAttribute('data-weather'),/^(rain|breeze)$/);
  await tap(skin);
  await checkSkin('nye',true);
  assert.equal(await html.getAttribute('data-weather'),'clear');
  if(!phone){
    await get('[data-theme-pick=light]').hover();
    assert.equal(await html.getAttribute('data-theme'),'light');
    await get(skin).hover();
    await checkSkin('nye',true);
    await get('[data-theme-pick=light]').hover();
  }
  await switchTo('zh-CN');
  await checkSkin('nye',true);
  await tap(styles);
  await tap('[data-theme-pick=glass-night]');
  await checkSkin(null,true);
  await switchTo('en');
  await checkSkin(null,true);
  await page.goBack();
  await page.waitForFunction(()=>document.documentElement.lang==='zh-CN');
  await checkSkin(null,true);
  await page.goForward();
  await page.waitForFunction(()=>document.documentElement.lang==='en');
  await page.reload({waitUntil:'domcontentloaded'});
  await get(menu).waitFor();
  await checkSkin(null,true);
  assert.equal(await html.getAttribute('data-theme'),'glass-night');
  await tap('[data-action=theme]');
  await checkSkin(null,false);
  await tap('[data-action=theme]');
  await checkSkin(null,true);
  if(phone){
    for(const [width,height] of [[320,568],[681,390],[718,412],[760,390],[768,400],[844,390]]){
      await page.setViewportSize({width,height});
      const scene=await get('.study-scene').evaluate(el=>{
        const b=el.getBoundingClientRect(),o=document.querySelector('.terminal-output');
        return [b.width,b.height,getComputedStyle(el).position,o.scrollWidth-o.clientWidth];
      });
      assert.ok(scene[0]>100 && scene[1]>100 && scene[2]!=='static' && scene[3]<=1,width+' '+scene);
      await switchTo(width%2?'en':'zh-TW');
    }
    // Simulate a browser that resizes only the visual viewport for its soft keyboard.
    const input=await page.evaluate(()=>{
      const field=document.querySelector('#terminal-command');
      Object.defineProperty(window.visualViewport,'height',{configurable:true,value:200});
      field.focus();
      window.visualViewport.dispatchEvent(new Event('resize'));
      const bottom=field.getBoundingClientRect().bottom;
      const size=parseFloat(getComputedStyle(field).fontSize);
      field.blur();
      delete window.visualViewport.height;
      window.visualViewport.dispatchEvent(new Event('resize'));
      return {bottom,size,restored:!document.documentElement.hasAttribute('data-keyboard')};
    });
    assert.ok(input.bottom<=200 && input.bottom>0 && input.restored,JSON.stringify(input));
    if(engine!=='firefox')assert.ok(input.size>=16);
  }else{
    await get(menu).focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    assert.equal(await html.getAttribute('lang'),'zh-CN');
    assert.ok(await get(menu).evaluate(el=>document.activeElement===el));
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    assert.equal(await get(menu).getAttribute('aria-expanded'),'false');
    assert.ok(await get(menu).evaluate(el=>document.activeElement===el));
  }
  await page.evaluate(()=>window.NIANSIA_APP.setMotion(false));
  await page.evaluate(()=>window.NIANSIA_APP.runCommand('festival christmas'));
  await checkSkin('christmas',false);
  await page.evaluate(()=>window.NIANSIA_APP.runCommand('activity'));
  await get('input[data-day]').waitFor();
  await switchTo('en');
  await checkSkin('christmas',false);
  assert.equal(await get('input[data-day]').evaluate(el=>getComputedStyle(el).colorScheme),'light');
  await page.evaluate(()=>window.NIANSIA_APP.runCommand('festival halloween'));
  await switchTo('zh-TW');
  await checkSkin('halloween',true);
  assert.equal(await get('input[data-day]').evaluate(el=>getComputedStyle(el).colorScheme),'dark');
  if(phone) {
    // Simulate resuming a tab at Taipei midnight, with the visitor's own
    // clock still a day behind. No festival commands or query overrides.
    await page.clock.setFixedTime(new Date('2026-12-31T15:59:56Z'));
    await page.evaluate(()=>{
      window.NIANSIA_FESTIVAL.force('auto');
      localStorage.removeItem('niansia-fest-skin');
    });
    await page.goto(new URL('/zh-tw/',base).href,{waitUntil:'domcontentloaded'});
    await get('[data-fest-clock]').waitFor();
    await checkSkin('nye',true);
    await tap(menu);
    await page.clock.setFixedTime(new Date('2026-12-31T16:00:01Z'));
    await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
    await checkSkin('newyear',false);
    assert.equal(await get('[data-fest-clock]').count(),0);
    assert.equal(await get('.fest-banner').count(),1);
    await tap('[data-language-option=en]');
    await page.waitForFunction(()=>document.documentElement.lang==='en');
    await checkSkin('newyear',false);
  }
  assert.deepEqual(errors,[]);
  console.log(engine,browser.version(),phone?'touch':'desktop','passed');
  await page.close();
}
(async()=>{
  const browser=await (engine==='firefox'?firefox.launch():engine==='webkit'?webkit.launch():chromium.launch({channel:engine}));
  try{for(const phone of [false,true])await check(browser,phone);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
