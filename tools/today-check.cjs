// Local integration checks. Serve the site root over loopback, then run:
//   node tools/today-check.cjs http://127.0.0.1:4719/
// Set PW_BROWSER=firefox or webkit to exercise another installed engine.
// Only the sync module response is replaced. Nothing signs in or writes online.
const assert = require('node:assert/strict');
const engines = require('playwright-core');
const base = new URL(process.argv[2] || 'http://127.0.0.1:4719/');
assert.ok(['http:', 'https:'].includes(base.protocol) && ['127.0.0.1','localhost','[::1]'].includes(base.hostname)
  && !base.username && !base.password, 'Use a local loopback test server only.');
const engine = process.env.PW_BROWSER || 'chromium';
assert.ok(['chromium','firefox','webkit'].includes(engine));
const today = '2032-06-16', tomorrow = '2032-06-17';
const marker = 'SYNTHETIC-';
const seriesId = 'fixture-series-01';
const demo = marker + 'Study';
const target = marker + 'Deadline';

function record(title, date, extra) {
  return {revision:1, payload: JSON.stringify({title,date,endDate:date,start:'08:00',end:'09:00',
    done:false,category:'research',allDay:false,registered:false,deadline:false,
    repeat:'none',until:'',notes:'',location:'',project:'',...extra})};
}
const fixture = {
  [seriesId]:record(demo,'2032-06-09',{repeat:'weekly',until:'2032-07-01'}),
  'fixture-exam-002':record(target, '2032-06-19', {category:'exam',allDay:true,registered:true,deadline:true}),
  'fixture-meet-003':record(marker + 'Discussion',today,{category:'meeting',start:'14:00',end:'15:00'})
};

// The first attempt is denied. A successful subscription uses detached
// snapshots, so the DOM cannot observe writes until a data callback arrives.
function memorySync(rows) {
  const log = {attempts:0, closes:0, changes:[]};
  let listener;
  const snapshot = () => listener?.data(structuredClone(rows), 'owner@example.invalid');
  function connect(handlers) {
    const denied = ++log.attempts === 1;
    let stopped = false;
    function close() {
      if (!stopped) log.closes++;
      stopped = true;
      if (listener === handlers) listener = null;
    }
    queueMicrotask(() => {
      if (stopped) return;
      handlers.wait();
      if (denied) {
        close();
        handlers.fail('測試帳號沒有工作台權限。');
        return;
      }
      listener = handlers;
      handlers.status(true);
      snapshot();
    });
    return {close, async write(changes) {
      if (stopped || !listener) throw new Error('測試連線已中斷。');
      for (const [id,row] of Object.entries(changes)) {
        if ((rows[id]?.revision || 0)+1 !== row.revision) throw new Error('測試版本衝突。');
      }
      log.changes.push(structuredClone(changes));
      Object.assign(rows,structuredClone(changes));
      snapshot();
    }};
  }
  function updateTitle(id,title) {
    const row = rows[id], data = JSON.parse(row.payload);
    row.payload = JSON.stringify({...data,title});
    row.revision++;
    snapshot();
  }
  return {connect, audit:() => structuredClone(log), updateTitle};
}
const fake = 'export const {connect,audit,updateTitle}=(' + memorySync.toString() + ')(' + JSON.stringify(fixture) + ');';

async function drag(page, from, to, touch) {
  await from.scrollIntoViewIfNeeded();
  await to.scrollIntoViewIfNeeded();
  const a = await from.boundingBox(), b = await to.boundingBox();
  const x = a.x+a.width/2, y = a.y+a.height/2, u = b.x+b.width/2, v = b.y+b.height/2;
  if (touch && engine === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    const point = (type, points) => cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
    await point('touchStart',[{x,y}]);
    for (let i=1;i<=8;i++) await point('touchMove',[{x:x+(u-x)*i/8,y:y+(v-y)*i/8}]);
    // Hold the drop position. Ending at full velocity asks Chromium for a
    // fling whose next tap stops inertial scrolling instead of clicking Save.
    await page.waitForTimeout(120);
    await point('touchEnd',[]);
    await cdp.detach();
  } else if (touch) {
    await from.press('Shift+ArrowRight');
  } else {
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(u,v,{steps:8});
    await page.mouse.up();
  }
}

async function check(browser,width) {
  const phone = width < 700;
  const context = await browser.newContext({viewport:{width,height:phone?800:980},
    hasTouch:phone,isMobile:phone && engine !== 'firefox',timezoneId:'Asia/Taipei',locale:'zh-TW',
    colorScheme:phone?'dark':'light',reducedMotion:'reduce',serviceWorkers:'block'});
  const errors = [];
  let syncURL;
  await context.route('**/*',route => {
    const url = new URL(route.request().url());
    if (url.origin !== base.origin) {
      errors.push('unexpected external request: ' + url.origin);
      return route.abort();
    }
    if (url.pathname === '/admin/today/sync.mjs') {
      syncURL = url.href;
      return route.fulfill({contentType:'text/javascript; charset=utf-8',body:fake});
    }
    return route.continue();
  });
  await context.routeWebSocket('**/*',ws => {
    errors.push('unexpected websocket');
    ws.close();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  page.on('pageerror',e => errors.push(e.message));
  page.on('response',r => {if (r.status()>=400) errors.push(r.status()+' '+new URL(r.url()).pathname);});
  const el = s => page.locator(s);
  const click = s => phone ? el(s).tap() : el(s).click();
  const field = name => el('#modal [name="' + name + '"]');
  const pane = name => click('#nav [data-pane="' + name + '"]');
  const audit = () => page.evaluate(async url => (await import(url)).audit(),syncURL);
  const save = async () => {await click('.edit-save');await el('#modal dialog').waitFor({state:'detached'});};
  const fit = async step => {
    const sizes = await page.evaluate(() => [document.documentElement.scrollWidth,innerWidth]);
    assert.ok(sizes[0] <= sizes[1]+1, step+' overflow '+sizes);
  };
  const locked = async () => {
    await el('#gate').waitFor();
    assert.ok(await el('#desk').isHidden() && await el('#nav').isHidden());
    assert.equal(await el('#modal dialog, #google iframe').count(),0);
    assert.ok(!await page.evaluate(m => document.body.innerHTML.includes(m)
      || Array.from(document.querySelectorAll('input,textarea')).some(n => n.value.includes(m))
      || JSON.stringify([localStorage,sessionStorage]).includes(m),marker),'Private data survived lock');
  };
  try {
    await page.clock.setFixedTime(new Date(today + 'T02:00:00Z'));
    await page.goto(new URL('/admin/today/index.html',base).href);
    await locked();
    await fit('gate');
    await click('#sign');
    await el('#message').filter({hasText:'沒有工作台權限'}).waitFor();
    await locked();
    assert.ok(syncURL);
    assert.equal((await audit()).changes.length,0);
    await click('#sign');
    await el('#home').waitFor();
    await el('#items').getByText(demo,{exact:false}).first().waitFor();
    assert.ok((await el('#countdowns').innerText()).includes(target));
    assert.match(await el('#countdowns').innerText(),/已報名/);
    assert.equal(await el('#countdowns .days').first().innerText(),'3 天');
    await fit('today');
    const mode = () => el('html').getAttribute('data-mode');
    const initial = await mode();
    assert.equal(initial,phone?'dark':'light');
    await click('#theme');
    assert.notEqual(await mode(),initial);
    await click('#theme');
    assert.equal(await mode(),initial);

    await click('#add');
    await field('title').fill(marker+'Code');
    await field('category').selectOption('code');
    await field('project').fill('example/course');
    await fit('new form');
    await save();
    const [created] = (await audit()).changes;
    const newId = Object.keys(created)[0];
    const added = JSON.parse(created[newId].payload);
    assert.equal(added.date,today);
    assert.equal(added.project,'example/course');
    await click('#full');
    const code = el('#calendar .cal-event').filter({hasText:marker+'Code'});
    await code.click();
    await field('title').fill(marker+'Revision');
    await save();
    const edited = (await audit()).changes.at(-1)[newId];
    assert.equal(edited.revision,2);
    assert.equal(JSON.parse(edited.payload).title,marker+'Revision');

    const event = title => el('#calendar .cal-event').filter({hasText:title}).first();
    await event(marker+'Revision').click();
    await field('title').fill(marker+'Stale');
    await page.evaluate(async ({url,id,next}) => (await import(url)).updateTitle(id,next),
      {url:syncURL,id:newId,next:marker+'Remote'});
    await click('.edit-save');
    await el('.edit-error').filter({hasText:'其他裝置'}).waitFor();
    assert.equal((await audit()).changes.length,2,'Stale edit overwrote a newer revision');
    await click('.edit-cancel');
    await click('.edit-discard');
    await event(marker+'Remote').click();
    await click('.edit-focus');
    await el('#studio .studio-task').filter({hasText:marker+'Remote'}).waitFor();
    await click('#studio [aria-label="開始專注"]');
    await click('#studio [aria-label="暫停專注"]');
    await click('#studio [aria-label="重設計時器"]');
    await pane('calendar');
    for (const view of ['week','year','month']) {
      await click('#calendar [data-nav="'+view+'"]');
      await fit(view);
    }
    const cell = d => '#calendar .cal-cell[data-cal-drop="'+d+'"]';
    const source = el(cell(today)+' .cal-event').filter({hasText:demo});
    await drag(page,source,el(cell(tomorrow)),phone);
    await el('#modal dialog').waitFor();
    assert.equal(await field('date').inputValue(),tomorrow);
    assert.equal(await el('.edit-scope').first().getAttribute('aria-pressed'),'true');
    await save();
    const changes = (await audit()).changes.at(-1);
    assert.equal(Object.keys(changes).length,2);
    assert.equal(JSON.parse(changes[seriesId].payload).skips[today],true);
    const separate = JSON.parse(Object.entries(changes).find(([id]) => id!==seriesId)[1].payload);
    assert.equal(separate.date,tomorrow);
    assert.equal(separate.repeat,'none');
    await el(cell(tomorrow)+' .cal-event').filter({hasText:demo}).waitFor();
    await event(marker+'Remote').click();
    await click('.edit-remove');
    await click('.edit-back');
    assert.equal((await audit()).changes.length,3);
    await click('.edit-remove');
    await click('.edit-discard');
    await el('#modal dialog').waitFor({state:'detached'});
    const tombstone = (await audit()).changes.at(-1)[newId];
    assert.deepEqual(tombstone,{revision:4,payload:''});

    const before = (await audit()).changes.length;
    await pane('secretary');
    await el('.sec-query').fill('明天下午三點開會一小時');
    await click('.sec-send');
    await el('.sec-results').getByRole('button',{name:'確認草稿'}).click();
    assert.equal(await field('date').inputValue(),tomorrow);
    assert.equal(await field('start').inputValue(),'15:00');
    assert.equal(await field('end').inputValue(),'16:00');
    await click('.edit-cancel');
    await fit('secretary');
    await pane('transfer');
    const lines = ['BEGIN:VCALENDAR','VERSION:2.0','BEGIN:VEVENT','UID:testing@example.invalid',
      'DTSTART;VALUE=DATE:20320621','DTEND;VALUE=DATE:20320622','SUMMARY:'+marker+'Preview','END:VEVENT','END:VCALENDAR'];
    await el('#file').setInputFiles({name:'synthetic.ics', mimeType:'text/calendar', buffer:Buffer.from(lines.join('\r\n'))});
    await el('#preview').filter({hasText:marker+'Preview'}).waitFor();
    assert.equal((await audit()).changes.length,before,'Preview must not write');
    await fit('calendar import');
    await click('#exit');
    await locked();
    assert.equal((await audit()).closes,2);

    // An idle lock must also dispose a still-open editor and its private fields.
    await click('#sign');
    await el('#studio .studio-duration').selectOption('50');
    await click('#items .taskrow:not(.done) .mini >> nth=0');
    await click('#studio .studio-primary');
    await click('#add');
    await field('title').fill(marker+'Unsaved');
    await page.clock.setFixedTime(new Date(today+'T02:31:00Z'));
    await page.keyboard.press('Tab');
    await locked();
    assert.equal((await audit()).closes,3);
    await el('#stop').waitFor();
    await click('#stop');
    assert.ok(await el('#stop').isHidden());
    assert.deepEqual(errors,[]);
    console.log(engine,width,'owner gate, agenda, editor, focus, occurrence, YUKI, import, lock passed');
  } catch (e) {
    if (errors.length) console.error(errors);
    throw e;
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await engines[engine].launch(engine === 'chromium' ? {channel:process.env.PW_CHANNEL || 'chrome'} : {});
  try {
    for (const width of [1360,375,320]) await check(browser,width);
  } finally {
    await browser.close();
  }
})().catch(err=>{console.error(err);process.exitCode=1;});
