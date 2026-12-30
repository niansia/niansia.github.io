// node tools/dive-check.cjs http://127.0.0.1:4719
// Run against the served Quarto build with playwright-core and local Chrome.
'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const base = new URL(process.argv[2] || 'http://127.0.0.1:4719');
assert.ok(['localhost','127.0.0.1'].includes(base.hostname) && base.protocol==='http:');

async function visit(browser,path,mobile,articles) {
  const page=await browser.newPage({
    viewport:mobile ? {width:360,height:800} : {width:1440,height:900},
    isMobile:mobile, hasTouch:mobile, reducedMotion:'reduce', timezoneId:'Asia/Taipei'
  });
  page.setDefaultTimeout(9000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(new URL(path+'?festival=off#projects/lumigrid',base).href,{waitUntil:'domcontentloaded'});
  const dive=page.locator('.project-dive');
  const title=dive.locator('#dive-title');
  const activate=el=>mobile ? el.tap() : el.click();
  const navigate=id=>page.evaluate(id=>window.NIANSIA_APP.navigate('projects',id,{keyboard:true}),id);
  await title.waitFor();
  await page.evaluate(()=>document.fonts.ready);
  const ids=await page.evaluate(()=>window.NIANSIA_APP.projects().map(p=>p.id));
  assert.equal(new Set(ids).size,ids.length);
  assert.ok(ids.includes('admittracetw'));
  assert.ok(ids.includes('lumigrid'));

  for (const id of ['lumigrid',...ids.filter(i=>i!=='lumigrid')]) {
    if(id!=='lumigrid') await navigate(id);
    await title.waitFor();
    const url='/p/'+id+path;
    const label=url+' '+page.viewportSize().width+'px';
    assert.equal(new URL(page.url()).hash,'#projects/'+id,label);
    let html='';
    if(!mobile) {
      const response=await page.request.get(new URL(url,base).href);
      assert.equal(response.status(),200,url);
      html=await response.text();
      await response.dispose();
    }

    // Exercise the real touch / mouse target once per layout and the native
    // disclosure everywhere. Read the static HTML in an inert template.
    const summary=dive.locator('details summary');
    const toggle=()=>id==='lumigrid' ? activate(summary) :
      id==='zerostel' && !mobile ? summary.press('Enter') : summary.evaluate(el=>el.click());
    assert.equal(await dive.locator('details').getAttribute('open'),null,label);
    await toggle();
    const result=await dive.evaluate((box,html)=>{
      function read(root) {
        const values=sel=>Array.from(root.querySelectorAll(sel),el=>el.textContent.trim());
        return {
          title:values('#dive-title'),story:values('.dive-story'),steps:values('li'),
          summary:values('details summary'),details:values('details p'),limit:values('.dive-limit')
        };
      }
      const template=document.createElement('template');
      template.innerHTML=html;
      const shared=template.content.querySelector('.project-dive');
      const bounds=box.getBoundingClientRect();
      const panel=box.closest('.terminal-output').getBoundingClientRect();
      const clipped=[];
      for(const el of [box,...box.querySelectorAll('h2,h3,p,li,summary,details')]) {
        const r=el.getBoundingClientRect();
        if(!r.width || !r.height || r.left<Math.max(panel.left,bounds.left)-1 ||
           r.right>Math.min(panel.right,bounds.right)+1 || el.scrollWidth>el.clientWidth+1)
          clipped.push(el.tagName+' '+el.textContent.trim().slice(0,50));
      }
      return {opened:box.querySelector('details').open,clipped,
        article:read(box),shared:shared && read(shared)};
    },html);
    assert.ok(result.opened,label);
    assert.deepEqual(result.clipped,[],label);
    const {article}=result;
    for(const [key,count] of Object.entries({title:1,story:1,steps:3,summary:1,details:2,limit:1})) {
      assert.equal(article[key].length,count,label+' '+key);
      assert.ok(article[key].every(Boolean),label+' '+key);
    }
    if(!mobile) articles.set(id,result.shared);
    assert.deepEqual(article,articles.get(id),label+' differs from the static page');
    await toggle();
    assert.equal(await dive.locator('details').getAttribute('open'),null,label);
  }

  await navigate('');
  const index=page.locator('.dive-idx');
  await activate(index);
  assert.equal(await index.getAttribute('aria-pressed'),'true');
  const rows=await page.locator('.project-row[data-project]').evaluateAll(items=>
    items.map(el=>[el.dataset.project,el.innerText]));
  assert.equal(rows.length,ids.length);
  for(const [id,copy] of rows) assert.ok(copy.includes(articles.get(id).title[0]),id+' missing question');
  await activate(index);
  assert.equal(await index.getAttribute('aria-pressed'),'false');
  if(mobile) await page.evaluate(()=>window.NIANSIA_APP.runCommand('dive lumigrid'));
  else {
    const input=page.locator('#terminal-command');
    await input.fill('dive lumigrid');
    await input.press('Enter');
  }
  await title.waitFor();
  assert.equal((await title.textContent()).trim(),articles.get('lumigrid').title[0]);
  assert.equal(await dive.locator('details').getAttribute('open'),null);
  assert.deepEqual(errors,[],path);
  await page.close();
}

async function main() {
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL || 'chrome'});
  try {
    for(const path of ['/','/zh-tw/','/zh-cn/']) {
      const articles=new Map();
      await visit(browser,path,false,articles);
      await visit(browser,path,true,articles);
      console.log(path,articles.size,'deep dives passed on desktop, mobile and static pages');
    }
  } finally {await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
