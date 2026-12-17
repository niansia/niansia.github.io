// Run `node tools/insights-check.cjs http://127.0.0.1:4718` against a served
// Quarto build. Requires playwright-core and a local Chrome installation.
'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const base = new URL(process.argv[2] || 'http://127.0.0.1:4718');
assert.ok(['localhost','127.0.0.1'].includes(base.hostname) && base.protocol === 'http:');
const titles = {
  '/': ['Knowledge map','Developer activity'],
  '/zh-tw/': ['知識星圖','開發動態'],
  '/zh-cn/': ['知识星图','开发动态']
};
const snapshot = '/assets/data/github-activity.json';
const integer = text => Number(text.replace(/\D/g,''));

async function layout(page, view) {
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  const issues = await page.evaluate(() => {
    const panel = document.querySelector('.terminal-output');
    const box = panel.getBoundingClientRect(), errors = [];
    if (panel.scrollWidth > panel.clientWidth + 1) errors.push('horizontal scroll');
    const targets = panel.querySelectorAll('.insights :is(button,select,a,.sky-node span),.insight-launch a');
    for (const el of targets) {
      const r = el.getBoundingClientRect();
      if (r.width && (r.left < box.left-1 || r.right > box.right+1)) errors.push('clipped '+el.outerHTML.slice(0,80));
    }
    const plot = panel.querySelector('.night-sky')?.getBoundingClientRect();
    const placed = [];
    for (const el of panel.querySelectorAll('.word-sky button:not([hidden]),.sky-node span,.sky-core')) {
      const r = el.getBoundingClientRect();
      if (r.left < plot.left-1 || r.top < plot.top-1 || r.right > plot.right+1 || r.bottom > plot.bottom+1)
        errors.push('outside sky '+el.textContent);
      for (const b of placed) {
        if (r.right>b.left+1 && r.left<b.right-1 && r.bottom>b.top+1 && r.top<b.bottom-1)
          errors.push('overlap '+el.textContent+' / '+b.text);
      }
      placed.push({...r.toJSON(),text:el.textContent});
    }
    return errors;
  });
  assert.deepEqual(issues,[],view+' '+page.viewportSize().width+'px '+page.url()+' '+issues.slice(0,4).join(', '));
}

async function visit(browser, path, mobile) {
  const page = await browser.newPage({
    viewport:mobile ? {width:320,height:640} : {width:1440,height:900},
    isMobile:mobile, hasTouch:mobile, reducedMotion:'reduce', timezoneId:'Asia/Taipei'
  });
  page.setDefaultTimeout(7000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const get = s => page.locator(s);
  const activate = el => mobile ? el.tap() : el.click();
  const waitForActivity = () => get('.heat-calendar').waitFor();
  await page.goto(new URL(path+'?festival=off',base).href);
  await get('.dev-stamp [data-heat]').first().waitFor();
  await layout(page,'home');
  await activate(get('.insight-launch [data-view=atlas]'));
  await get('.atlas-repo').first().waitFor();
  assert.equal(await get('.ins-heading h1').innerText(),titles[path][0]);
  const rows=get('.atlas-list li'), total=await rows.count();
  const counts=await get('.atlas-bars small').allTextContents();
  assert.equal(counts.map(Number).reduce((a,b)=>a+b,0),total);
  await layout(page,'atlas');
  if (!mobile) {
    const urls = await rows.locator('div:first-child > a').evaluateAll(as=>as.map(a=>a.href));
    assert.equal(urls.length,total);
    for (const url of urls) {
      assert.equal(new URL(url).origin,base.origin);
      const response=await page.request.head(url);
      assert.equal(response.status(),200,'Missing atlas item '+url);
    }
  }
  const biggest = get('.atlas-bars [data-domain]').first();
  const field = await biggest.getAttribute('data-domain');
  await activate(get('.sky-node[data-domain="'+field+'"]'));
  assert.equal(await rows.count(),Number(counts[0]));
  assert.equal(await biggest.getAttribute('aria-pressed'),'true');
  await activate(get('.sky-core'));
  assert.equal(await rows.count(),total);
  await get('[data-kind]').selectOption('project');
  const projects = await rows.count();
  assert.ok(projects>0 && projects<total);
  const links = await rows.locator('div:first-child > a').evaluateAll(as=>as.map(a=>a.href));
  assert.equal(links.length,projects);
  assert.ok(links.every(href=>href.startsWith(base.origin+'/p/')));
  await activate(get('[data-mode=cloud]'));
  await layout(page,'cloud');
  const top = get('.word-sky button:not([hidden])').first();
  const term = await top.getAttribute('data-tag');
  const weight = Number(await top.getAttribute('data-weight'));
  await top.focus();
  await top.press('Enter');
  assert.equal(await get('[data-pick]').inputValue(),term);
  assert.equal(await rows.count(),weight);
  await activate(get('.word-sky [aria-pressed=true]'));
  assert.equal(await rows.count(),projects);
  await get('[data-pick]').selectOption(term);
  assert.equal(await rows.count(),weight);
  await get('[data-pick]').selectOption('');
  assert.equal(await rows.count(),projects);
  const related=get('.atlas-repo').first();
  const repo=await related.getAttribute('data-section');
  await activate(related);
  await waitForActivity();
  assert.equal(await get('.ins-heading h1').innerText(),titles[path][1]);
  assert.equal(await get('[data-repository]').inputValue().then(v=>v.toLowerCase()),repo.toLowerCase());
  assert.equal(new URL(page.url()).hash.toLowerCase(),'#activity/'+repo.toLowerCase());
  await page.goBack();
  await get('.word-sky').waitFor();
  assert.equal(await get('[data-kind]').inputValue(),'project');
  assert.equal(await rows.count(),projects);
  await get('[data-kind]').selectOption('all');
  await layout(page,'all keywords');
  await activate(get('.ins-heading [data-view=activity]'));
  await waitForActivity();
  assert.equal(await get('[data-repository]').inputValue(),'');
  const data = await (await page.request.get(new URL(snapshot,base).href)).json();
  const sum=days=>days.reduce((s,d)=>s+d.count,0);
  assert.equal(await get('[data-date]').count(),365);
  assert.deepEqual((await get('.dev-stats dd').allTextContents()).map(integer),
    [sum(data.days), data.days.filter(d=>d.count).length, sum(data.days.slice(-30))]);
  const bytes=data.languages.reduce((s,lang)=>s+lang.bytes,0);
  const percentages=(await get('.language-list b').allTextContents()).map(t=>parseFloat(t));
  assert.equal(percentages.length,data.languages.length);
  percentages.forEach((p,i)=>assert.ok(Math.abs(p-data.languages[i].bytes*100/bytes)<=.051));
  await layout(page,'activity');
  const day = data.days.findIndex(d=>d.count>0);
  assert.ok(day>=0);
  await activate(get('[data-date]').nth(day));
  const selected=get('[data-date][aria-pressed=true]');
  assert.equal(await selected.getAttribute('data-date'),data.days[day].date);
  assert.ok((await get('.heat-foot output').textContent()).includes('×'));
  await selected.press('Home');
  await selected.press('ArrowRight');
  assert.equal(await selected.getAttribute('data-date'),data.days[7].date);
  await selected.press('End');
  assert.equal(await selected.getAttribute('data-date'),data.to);
  assert.equal(await get('[data-date][tabindex="0"]').count(),1);
  await get('[data-range]').selectOption('30');
  assert.equal(integer(await get('.dev-rank .ins-line small').textContent()),sum(data.days.slice(-30)));
  if (data.repos.length>5) await activate(get('[data-expand]'));
  assert.equal(await get('.repo-bars button').count(),data.repos.length);
  const first=get('.repo-bars button').first();
  const name=await first.getAttribute('data-repo');
  await activate(first);
  assert.equal(await get('[data-repository]').inputValue(),name);
  const daily=data.repos.find(r=>r.name===name).daily;
  assert.equal(integer(await get('.dev-stats dd').first().textContent()),Object.values(daily).reduce((a,b)=>a+b,0));
  await get('[data-repository]').selectOption('');
  await activate(get('[data-stream=releases]'));
  assert.equal(await get('[data-stream=releases]').getAttribute('aria-pressed'),'true');
  if (data.releases.length) {
    assert.equal(await get('.dev-feed li a').first().getAttribute('href'),data.releases[0].url);
  }
  await layout(page,'releases');
  await activate(get('[data-stream=commits]'));
  const link=get('.dev-feed li a').first();
  const latest=data.commits[0];
  assert.equal(await link.getAttribute('href'),'https://github.com/niansia/'+latest.repo+'/commit/'+latest.sha);
  assert.equal(await link.getAttribute('target'),'_blank');
  const more=get('.dev-feed [data-more]');
  if (await more.count()) {
    const before=await get('.dev-feed li').count();
    await activate(more);
    assert.ok(await get('.dev-feed li').count()>before);
    await layout(page,'more commits');
  }
  if (mobile) {
    await get('.phone-tabs [data-action=more]').tap();
    await get('#phone-menu [data-view=atlas]').tap();
  } else {
    await get('#terminal-command').fill('cat atlas.svg');
    await get('#terminal-command').press('Enter');
  }
  await get('.sky-node').first().waitFor();
  const article=rows.first().locator('div:first-child > a');
  const destination=await article.getAttribute('href');
  await activate(article);
  await page.waitForURL(new URL(destination,base).href);
  await page.goBack();
  await get('.sky-node').first().waitFor();
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(path,mobile?'mobile':'desktop','passed');
}

async function retry(browser) {
  const page=await browser.newPage({reducedMotion:'reduce'});
  page.setDefaultTimeout(7000);
  let offline=true;
  await page.route('**'+snapshot,r=>offline?r.abort('failed'):r.continue());
  await page.goto(new URL('/#activity',base).href);
  await page.locator('[data-retry]').waitFor();
  offline=false;
  await page.locator('[data-retry]').click();
  await page.locator('.heat-calendar').waitFor();
  offline=true;
  await page.locator('[data-refresh]').click();
  await page.locator('[role=status]').filter({hasText:'Offline copy'}).first().waitFor();
  assert.equal(await page.locator('[data-date]').count(),365);
  await page.close();
  console.log('Offline, retry and last known data passed');
}

async function main() {
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL || 'chrome'});
  try {
    await retry(browser);
    for (const path of Object.keys(titles)) {
      for (const mobile of [false,true]) await visit(browser,path,mobile);
    }
  } finally {await browser.close();}
}
main().catch(err=>{console.error(err);process.exitCode=1;});
