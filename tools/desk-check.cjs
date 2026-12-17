// Exercise the window, preferences and hidden terminal commands on a rendered site.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const base=new URL(process.argv[2]||'http://127.0.0.1:4719');
assert.ok(['127.0.0.1','localhost'].includes(base.hostname));

async function check(browser,width,path){
  const phone=width<760,still=width===360;
  const page=await browser.newPage({viewport:{width,height:phone?810:940},isMobile:phone,hasTouch:phone,
    timezoneId:'Asia/Taipei',reducedMotion:still?'reduce':'no-preference'});
  page.setDefaultTimeout(12000);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  const get=s=>page.locator(s);
  const click=s=>phone?get(s).tap():get(s).click();
  const run=value=>page.evaluate(v=>window.NIANSIA_APP.runCommand(v),value);
  const data=k=>get('html').getAttribute('data-'+k);
  await page.goto(new URL(path,base).href,{waitUntil:'domcontentloaded'});
  await get('.window-peek').waitFor();
  await page.evaluate(()=>window.NIANSIA_APP.setTheme('glass-night'));
  await click('.window-peek');
  await get('.window-settings[open]').waitFor();
  const canvas=get('.window-settings canvas');
  const paint=()=>canvas.evaluate(c=>c.toDataURL());
  await click('button[data-season=summer]');
  await get('select[data-day]').selectOption('night');
  await get('select[data-weather]').selectOption('breeze');
  assert.equal(await data('season'),'summer');
  assert.ok(await get('select[data-weather] option[value=snow]').isDisabled());
  assert.equal(await get('.wind-line input').isDisabled(),still);
  if(!still){
    await get('.wind-line input').press('Home');
    assert.match(await get('.wind-line output').innerText(),/← 8/);
  }
  const a=await paint();
  await page.waitForTimeout(180);
  assert.equal(a===await paint(),still);
  for(const season of ['spring','autumn','winter']){
    await click('button[data-season='+season+']');
    await get('select[data-weather]').selectOption(season==='winter'?'snow':'rain');
    assert.equal(await data('season'),season);
  }
  const layout=await page.evaluate(()=>{
    const box=document.querySelector('.window-settings');
    const wrap=[...box.querySelectorAll('.season-picks button')].some(n=>n.scrollWidth>n.clientWidth+1);
    const panel=document.querySelector('.terminal-output');
    return wrap||box.scrollWidth>box.clientWidth+1||panel.scrollWidth>panel.clientWidth+1;
  });
  assert.equal(layout,false,'Window overflow at '+width);
  await click('.window-settings footer [data-close]');
  await get('[data-language-menu]').click();
  await get('[data-language-option="'+(path==='/'?'zh-TW':'en')+'"]').click();
  assert.equal(await get('.study-scene canvas').count(),1);
  assert.equal(await data('weather'),'snow');
  await page.reload({waitUntil:'domcontentloaded'});
  await get('.window-peek').waitFor();
  assert.equal(await data('season'),'winter');
  assert.equal(await data('daypart'),'night');
  if(phone)await click('[data-action=more]');
  await click(phone?'#phone-menu [data-action=seasons]':'.window-clock');
  await get('dialog.window-settings[open]').waitFor();
  await page.keyboard.press('Escape');
  await run('season');
  await click('.window-settings [data-reset]');
  assert.equal(await get('select[data-day]').inputValue(),'auto');
  await page.keyboard.press('Escape');
  await run('season winter');await run('weather auto');await run('festival christmas');
  assert.equal(await data('weather'),'snow');
  await run('festival off');await run('weather rain');await run('motion ui off');
  await click('.window-peek');
  const b=await paint();await page.waitForTimeout(190);
  assert.ok(b===await paint(),'paused sky moved');
  await page.keyboard.press('Escape');
  await run('weather off');assert.equal(await data('weather'),'off');
  await page.evaluate(()=>window.NIANSIA_APP.navigate('home','',{keyboard:true}));
  for(let i=0;i<3;i++)await click('.window-bar .brand');
  await get('.ns-eggs[open]').waitFor();
  for(const [index,actions] of [[1,['factor=60000']],[2,['food=pop','food=2','food=0']],[3,['bit=32','bit=8','bit=2']]]){
    await click('[data-egg-open="'+index+'"]');
    for(const action of actions){
      const [key,value]=action.split('=');
      await click('[data-'+key+'="'+value+'"]');
    }
    assert.ok(await get('.egg-report.is-solved').isVisible(),'egg '+index);
    await click('[data-egg-open="0"]');
  }
  assert.match(await get('.egg-score').innerText(),/3 \/ 3/);
  await page.keyboard.press('Escape');
  for(const v of ['git blame','sudo make me a sandwich','42','eggs']) {
    await run(v);await get('.ns-eggs[open]').waitFor();
    await page.keyboard.press('Escape');
  }
  await run('dive lumigrid');await get('#dive-title').waitFor();
  assert.equal(await get('.study-scene canvas').count(),0);
  assert.deepEqual(errors,[]);
  await page.close();console.log(path,width,'weather, theme, language, pause, eggs, dive passed');
}
(async()=>{
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL||'chrome'});
  try{for(const [width,path] of [[320,'/'],[1440,'/zh-tw/'],[360,'/zh-cn/']]) await check(browser,width,path);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
