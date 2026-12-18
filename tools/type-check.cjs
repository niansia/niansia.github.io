// PW_CHANNEL=webkit node tools/type-check.cjs http://127.0.0.1:4719
// A separate browser context per cold start. Never fetch third-party content.
'use strict';
const assert=require('node:assert/strict');
const {chromium,firefox,webkit}=require('playwright-core');
const channel=process.env.PW_CHANNEL||'chrome';
const base=new URL(process.argv[2]||'http://127.0.0.1:4719');
assert.ok(['127.0.0.1','localhost','niansia.com'].includes(base.hostname));
const languages=['en','zh-TW','zh-CN'];
const samples=['Hi, I’m Yuki!', '嗨，我是 Yuki！', '你好，我是 Yuki！'];
const profiles=[['sakura','christmas'],['retro','halloween'],['glass-night','nye']];
const used=new Set();

// A layout flush starts any font requests from newly rendered or translated text.
// Give ResizeObserver (in particular the keyword cloud) time to repack it.
async function settle(page) {
  return page.evaluate(async()=>{
    const frame=()=>new Promise(done=>requestAnimationFrame(done));
    await frame();
    await document.fonts.ready;
    await frame();
    await frame();
    const loaded=new Set();
    for(const face of document.fonts){
      if(face.status==='error')throw Error('Cannot load '+face.family);
      if(face.status==='loaded')loaded.add(face.family.replace(/["']/g,''));
    }
    return [...loaded];
  });
}

async function layout(page,where) {
  const issues=await page.evaluate(()=>{
    const errors=[], find=s=>document.querySelector(s);
    const visible=el=>el.getClientRects().length>0;
    // The command chips and the Yuki suggestions intentionally scroll horizontally.
    for(const el of document.querySelectorAll([
      'html','.terminal-output','.window-bar','.phone-tabs','.phone-tabs a',
      '.language-options button','.welcome-copy','.welcome-copy h1','.intro-links a',
      '.desk-heading','.fest-banner','.fest-copy','.yuki-chat','.yuki-chat header',
      '.chat-log','.chat-models button','.msg-body p','.ins-heading','.insights',
      '.top','main .project-dive','[data-type-mode-pick]'
    ].join(','))){
      if(visible(el)&&el.clientWidth&&el.scrollWidth>el.clientWidth+2)
        errors.push((el.className||el.tagName)+' overflow '+el.scrollWidth+' > '+el.clientWidth);
    }
    const hero=find('.welcome-copy h1');
    if(hero){
      const title=getComputedStyle(hero);
      const intro=getComputedStyle(find('.welcome-copy p'));
      if(!visible(hero)||!hero.textContent.includes('Niansia')||
        hero.clientHeight>2*parseFloat(title.lineHeight)+2)errors.push('Hidden or wrapped hero');
      if(parseFloat(intro.fontSize)<14.5||parseFloat(intro.lineHeight)<parseFloat(intro.fontSize)*1.45)
        errors.push('Intro too small or crowded');
    }
    const plot=find('.night-sky')?.getBoundingClientRect(),placed=[];
    for(const el of document.querySelectorAll('.word-sky button:not([hidden]),.sky-node span,.sky-core')){
      if(!visible(el))continue;
      const box=el.getBoundingClientRect();
      if(box.left<plot.left-1||box.right>plot.right+1||box.top<plot.top-1||box.bottom>plot.bottom+1)
        errors.push('Clipped '+el.textContent);
      for(const other of placed){
        if(box.right>other.box.left+1&&box.left<other.box.right-1&&
           box.bottom>other.box.top+1&&box.top<other.box.bottom-1)
          errors.push('Overlap '+el.textContent+' / '+other.text);
      }
      placed.push({box,text:el.textContent});
    }
    if(plot&&placed.length<2)errors.push('Missing topic labels');
    return errors;
  });
  assert.deepEqual(issues,[],where+' '+issues.slice(0,5).join(', '));
}

async function check(browser,width,height,start){
  const phone=width<=844;
  const page=await browser.newPage({viewport:{width,height},hasTouch:phone,
    ...(channel==='firefox'?{}:{isMobile:phone}),reducedMotion:'reduce',
    colorScheme:phone?'dark':'light',timezoneId:'Asia/Taipei'});
  page.setDefaultTimeout(15000);
  const errors=[],bytes=new Map();
  const get=s=>page.locator(s),tap=s=>phone?get(s).tap():get(s).click();
  const inspect=async label=>{
    for(const family of await settle(page))used.add(family);
    await layout(page,width+'px '+label);
  };
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',response=>{
    if(response.request().resourceType()!=='font')return;
    if(!response.ok())errors.push(response.status()+' '+response.url());
    const length=Number(response.headers()['content-length']);
    bytes.set(response.url(),length||response.body().then(b=>b.length).catch(()=>0));
  });
  await page.route('**/*',route=>{
    const request=route.request(),url=new URL(request.url());
    if(url.origin===base.origin)return route.continue();
    if(request.resourceType()==='font'||url.hostname==='fonts.googleapis.com')
      errors.push('External font '+url.href);
    return route.abort();
  });
  const locale=languages[start],path=locale==='en'?'/':'/'+locale.toLowerCase()+'/';
  await page.goto(new URL(path+'?festival=off',base).href,{waitUntil:'domcontentloaded',timeout:45000});
  await get('.welcome-copy h1').waitFor();
  await inspect(locale+' cold');
  assert.equal(await get('html').getAttribute('lang'),locale);
  const sizes=await Promise.all(bytes.values());
  assert.ok(sizes.length&&sizes.every(n=>n>0),'Unmeasurable font transfer at '+path);
  const kib=sizes.reduce((a,b)=>a+b,0)/1024;
  console.log(channel,width+'px',locale,'cold fonts',sizes.length,kib.toFixed(1)+' KiB');
  const skip=get('#quarto-skip-link');
  if(await skip.count())assert.doesNotMatch(await skip.evaluate(el=>getComputedStyle(el).fontFamily),/Niansia Round/);
  assert.ok(kib<=(locale==='en'?120:270),locale+' cold font budget exceeded');
  assert.ok(![...bytes.keys()].some(url=>url.includes('-more.woff2')),
    'A supplemental font was fetched during initial layout');

  for(let offset=0;offset<languages.length;offset++){
    const i=(start+offset)%languages.length,lang=languages[i];
    const [theme,festival]=profiles[offset];
    await page.evaluate(theme=>window.NIANSIA_APP.setTheme(theme),theme);
    if(offset){
      await tap('[data-language-menu]');
      await inspect(lang+' language menu');
      await tap('[data-language-option="'+lang+'"]');
    }
    await page.waitForFunction(lang=>document.documentElement.lang===lang,lang);
    assert.equal(await get('html').getAttribute('data-theme'),theme);
    await inspect(lang+' '+theme);
    await page.evaluate(id=>window.NIANSIA_APP.runCommand('festival '+id),festival);
    assert.equal(await get('html').getAttribute('data-fskin'),festival);
    await inspect(lang+' '+festival);

    await tap('.desk-chat');
    await get('#yuki-chat-title').waitFor();
    await page.evaluate(sample=>{
      window.YUKI.say('LumiGrid '+sample.repeat(20));
      window.YUKI.say(sample);
    },samples[i]);
    const message=get('.from-yuki p').filter({hasText:samples[i]}).last();
    await message.waitFor();
    await inspect(lang+' chat');
    const family=el=>getComputedStyle(el).fontFamily;
    assert.match(await message.evaluate(family),/Yuki Pop/,lang+' Yuki voice');
    const prose=get('.from-yuki p').filter({hasText:'LumiGrid '+samples[i]}).last();
    assert.doesNotMatch(await prose.evaluate(family),/Yuki Pop|Niansia Pen/,lang+' long reply');
    await tap('.chat-close');

    await page.evaluate(()=>window.NIANSIA_APP.navigate('atlas','',{keyboard:true}));
    await get('.sky-core').waitFor();
    await inspect(lang+' map');
    await tap('[data-mode=cloud]');
    await get('.word-sky button:not([hidden])').first().waitFor();
    await inspect(lang+' cloud');
    await page.evaluate(()=>window.NIANSIA_APP.navigate('home','',{keyboard:true}));
  }
  // A reader's choice should survive a language switch, an occasion and a reload.
  const mode=async value=>{
    if(await get('.style-popover').isHidden())await tap('[data-action=styles]');
    await tap('[data-type-mode-pick="'+value+'"]');
    assert.equal(await get('html').getAttribute('data-type-mode'),value);
  };
  await mode('readable');
  await tap('[data-language-menu]');
  await tap('[data-language-option="'+locale+'"]');
  await page.evaluate(()=>window.NIANSIA_APP.runCommand('festival newyear'));
  await page.reload({waitUntil:'domcontentloaded'});
  await get('.welcome-copy h1').waitFor();
  await inspect(locale+' readable');
  assert.equal(await get('html').getAttribute('data-type-mode'),'readable');
  assert.equal(await get('html').getAttribute('data-fskin'),'newyear');
  await mode('theme');

  // Static pages have their own templates and CSP. Check their font loads too.
  await page.goto(new URL('/p/lumigrid'+path,base).href,{waitUntil:'domcontentloaded'});
  await get('.project-dive').waitFor();
  await inspect(locale+' article');
  const reading=await page.evaluate(()=>({
    fonts:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family),
    body:getComputedStyle(document.querySelector('.project-dive p')).fontFamily
  }));
  assert.match(reading.fonts.join(),/Nunito/);
  assert.match(reading.body,/Nunito/);
  assert.deepEqual(errors,[]);
  console.log(channel,width+'px','all locales, Yuki, topic map and keyword cloud passed');
  await page.close();
}

// A browser that refuses storage and web fonts must still support a
// session-only type change, legible controls and a usable chat panel.
async function fallback(browser) {
  const page=await browser.newPage({viewport:{width:320,height:700},hasTouch:true,
    ...(channel==='firefox'?{}:{isMobile:true}),reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.addInitScript(()=>{
    Object.defineProperty(window,'localStorage',{
      get(){throw new DOMException('Storage disabled','SecurityError');}
    });
  });
  await page.route('**/*',route=>{
    const req=route.request();
    if(req.resourceType()==='font'||new URL(req.url()).origin!==base.origin)return route.abort();
    return route.continue();
  });
  await page.goto(new URL('/zh-tw/?festival=christmas',base).href,{waitUntil:'domcontentloaded'});
  await page.locator('.welcome-copy h1').waitFor();
  await page.locator('[data-action=styles]').tap();
  await page.locator('[data-type-mode-pick=readable]').tap();
  await page.keyboard.press('Escape');
  await page.locator('.desk-chat').tap();
  await page.locator('#yuki-chat-title').waitFor();
  assert.equal(await page.locator('html').getAttribute('data-type-mode'),'readable');
  await layout(page,'system fallback');
  assert.deepEqual(errors,[]);
  console.log(channel,'system fonts and disabled storage passed');
  await page.close();
}

(async()=>{
  const browser=await (channel==='firefox'?firefox.launch():channel==='webkit'?webkit.launch():chromium.launch({channel}));
  try{
    for(const args of [[1360,860,0],[320,640,1],[844,390,2]])await check(browser,...args);
    await fallback(browser);
    for(const name of ['Nunito','JetBrains','Niansia Round','Niansia Round SC','Niansia Pen',
      'Niansia Pen SC','Niansia Display','Yuki Pop']){
      assert.ok(used.has(name),'Missing '+name+' in '+[...used].join(', '));
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
