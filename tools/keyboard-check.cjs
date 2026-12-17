// Usage: PW_CHANNEL=webkit node tools/keyboard-check.cjs http://127.0.0.1:4719
// Simulate the visual viewport change separately from focus, as on a soft keyboard.
const assert=require('node:assert/strict');
const {chromium,firefox,webkit}=require('playwright-core');
const engine=process.env.PW_CHANNEL||'chrome';
const base=new URL(process.argv[2]||'http://127.0.0.1:4719');
assert.ok(['127.0.0.1','localhost','niansia.com'].includes(base.hostname));

async function check(browser){
  const page=await browser.newPage({
    viewport:{width:390,height:844},hasTouch:true,...(engine==='firefox'?{}:{isMobile:true}),
    colorScheme:'dark',reducedMotion:'reduce',timezoneId:'Asia/Taipei'
  });
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(15000);
  await page.route('**/*',route=>new URL(route.request().url()).origin===base.origin?route.continue():route.abort());
  await page.goto(new URL('/zh-tw/?festival=nye',base).href,{waitUntil:'domcontentloaded',timeout:45000});
  const get=s=>page.locator(s);
  await get('.window-peek').waitFor();
  const resize=async height=>{
    const active=await page.evaluate(height=>{
      const vp=window.visualViewport;
      if(height)Object.defineProperty(vp,'height',{configurable:true,value:height});
      else delete vp.height;
      vp.dispatchEvent(new Event('resize'));
      return document.documentElement.hasAttribute('data-keyboard');
    },height);
    assert.equal(active,!!height,'keyboard state');
  };
  async function type(selector,value,height,panel){
    await get(selector).fill(value);
    await resize(height);
    const metrics=await get(selector).evaluate((el,panel)=>{
      const b=el.getBoundingClientRect(),p=panel&&document.querySelector(panel);
      return {size:parseFloat(getComputedStyle(el).fontSize),top:b.top,bottom:b.bottom,
        panelBottom:p?.getBoundingClientRect().bottom,overflow:p?p.scrollHeight-p.clientHeight:0};
    },panel);
    assert.ok(metrics.size>=16 && metrics.top>=0 && metrics.bottom<=height+1
      && (!panel||metrics.panelBottom<=height+1) && metrics.overflow<=1,
      JSON.stringify({selector,height,metrics}));
  }
  for(const [width,height,visible] of [[390,844,484],[718,412,222],[844,390,200],[568,320,105]]){
    await page.setViewportSize({width,height});
    // A tap must survive focusout before click. Enter alone would miss this regression.
    await type('#terminal-command','whoami',visible);
    await get('.command-form button').tap();
    assert.equal(await get('#terminal-command').inputValue(),'','terminal submit at '+width);
    await resize(null);

    await get('.desk-chat').tap();
    await type('#yuki-chat-input','hello',visible,'.yuki-chat');
    await get('.chat-form button').tap();
    assert.equal(await get('#yuki-chat-input').inputValue(),'','chat submit at '+width);
    await resize(null);
    await get('.chat-close').tap();

    await get('.bar-search').tap();
    await type('.palette-input input','>help',visible,'.palette-box');
    await get('.palette-input [data-palette-close]').tap();
    assert.equal(await get('.palette-box').isVisible(),false,'palette close at '+width);
    await resize(null);
    console.log(engine,browser.version(),width+'x'+height,'keyboard passed');
  }
  assert.deepEqual(errors,[]);
  await page.close();
}
(async()=>{
  const browser=await (engine==='firefox'?firefox.launch():engine==='webkit'?webkit.launch():chromium.launch({channel:engine}));
  try{await check(browser);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
