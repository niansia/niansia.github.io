// Local integration check. Serve a rendered _site on loopback, then run
// node tools/yuki-sleep-check.cjs http://127.0.0.1:4717 (playwright-core + Chrome).
'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const url = new URL('/zh-tw/?festival=off', process.argv[2] || 'http://127.0.0.1:4717');
assert.ok(['localhost','127.0.0.1'].includes(url.hostname) && url.protocol==='http:');

async function main() {
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL || 'chrome'});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference',timezoneId:'Asia/Taipei'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{
      if(r.status()>=400 && r.url().includes('/yuki')) errors.push(r.status()+' '+r.url());
    });
    page.on('console',m=>{
      if(m.type()==='error' && m.text().includes('attribute')) errors.push(m.text());
    });
    await page.clock.install({time:new Date('2026-03-04T14:00:00+08:00')});
    await page.goto(url.href);
    await page.waitForFunction(()=>window.YUKI_TEST && window.YukiWardrobe && window.YukiNap);
    // CSS fades use wall time, outside the controlled animation frame clock.
    await page.addStyleTag({content:'.yuki,.yuki .yuki-acc,.yuki .yuki-figure{animation:none!important;transition:none!important}'});
    const {outfits,hats}=await page.evaluate(installChecks);
    assert.equal(new Set(outfits.map(o=>o.id)).size,24);
    assert.equal(hats.length,14);
    await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now()+1000)));

    // Advance across keyframes, retaining the real timers, RAF callbacks and UI.
    const sample=async(ms,phase)=>{
      if(ms) await page.clock.fastForward(ms);
      await page.evaluate(p=>sleepTest.check(p),phase);
    };
    const turn=()=>page.evaluate(()=>sleepTest.turn());
    const wake=()=>page.evaluate(()=>YUKI.act('wake'));
    const start=(hat,pose)=>page.evaluate(v=>sleepTest.start(...v),[hat,pose]);
    async function cycle(hat,pose,interrupt) {
      await start(hat,pose);
      await page.clock.fastForward(520); // yawn
      if(hat!=='none') await sample(760,'remove');
      await sample(1650,'settle');
      await sample(540,'settle');
      await sample(2760,'rest');
      await turn();
      await sample(950,'turn');
      await sample(1450,'rest');
      if(interrupt){
        await turn();
        await sample(875,'turn');
      }
      await wake();
      await sample(32,'rise');
      await sample(3368,'stretch');
      if(hat!=='none') await sample(1800,'wear');
      await sample(2300,'awake');
    }
    for(const outfit of outfits) {
      await page.evaluate(o=>sleepTest.dress(o),outfit);
      await page.waitForFunction(sheet=>document.querySelector('.yuki').style.getPropertyValue('--sheet')
        .includes(sheet+'pet.webp'),outfit.sheet,{polling:25});
      for(const [i,hat] of hats.entries()){
        await cycle(hat,i%2?'hug':'side',i%3===0);
      }
      console.log(outfit.id,hats.length,'headwear passed');
    }
    await page.setViewportSize({width:320,height:640});
    await page.clock.runFor(250);
    await cycle('none','side',false);
    await cycle('witchhat','hug',true);
    await start('santahat','hug');
    await page.clock.fastForward(520);
    await sample(760,'remove');
    await wake();
    await sample(1600,'awake');
    await start('crown','side');
    await page.clock.fastForward(520);
    await sample(2400,'settle');
    await page.evaluate(()=>YUKI.act('hide'));
    assert.equal(await page.locator('.yn-stage').count(),0);
    await page.evaluate(()=>YUKI.act('show'));
    await sample(0,'rest');
    await wake();
    await sample(6500,'awake');
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.clock.runFor(100);
    await start('bunnyears','side');
    await sample(0,'rest');
    await turn();
    await sample(0,'rest');
    await wake();
    await sample(0,'awake');
    await sample(7500,'awake'); // no stale callback should remount the scene
    assert.equal(errors.length,0,errors.slice(0,4).join('\n'));
    console.log(outfits.length*hats.length,'wardrobe pairs, mobile and reduced motion passed');
  } finally { await browser.close(); }
}

async function installChecks(){
  await YukiWardrobe.ready;
  if(!YUKI.visible()) YUKI.act('show');
  YUKI.stay(true);
  const pet=document.querySelector('.yuki');
  const find=s=>pet.querySelector(s);
  const visible=el=>el?.checkVisibility({opacityProperty:true,visibilityProperty:true});
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  let outfit,hat,pose,prev;
  function expect(ok,message){
    if(!ok) throw Error([outfit.id,hat,pose,pet.dataset.sleepPhase||'awake',message].join(' / '));
  }
  function dress(o) {
    outfit=o;
    YUKI_TEST.needs({xp:2000,energy:75,food:55,mood:75});
    YUKI.setOutfit(o.id);
  }
  function start(id,side){
    prev=null; hat=id; pose=side;
    NIANSIA_APP.store.set('yuki-nap',pose);
    YUKI.setAccessory(hat);
    YUKI.act('sleep');
  }
  function turn(){
    pose=pose==='side'?'hug':'side';
    YUKI.openPanel('set');
    const select=document.querySelector('.yuki-menu [data-nap]');
    select.value=pose;
    select.dispatchEvent(new Event('change',{bubbles:true}));
    window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));
  }
  // Adjacent triangles must agree at every common vertex, even around the
  // bent knees. Read source points before the anti-aliasing bleed is applied.
  function checkFabric(svg){
    const seam=new Map();
    for(const cell of svg.querySelectorAll('.yn-cell')){
      const clip=cell.getAttribute('clip-path').slice(4,-1);
      const matrix=cell.transform.baseVal.getItem(0).matrix;
      for(const source of svg.querySelector(clip+' polygon').points){
        const key=source.x+','+source.y, point=source.matrixTransform(matrix);
        if(seam.has(key)) expect(distance(point,seam.get(key))<.05,'open seam at '+key);
        seam.set(key,point);
      }
    }
    expect(seam.size>6 && visible(find('.yn-lower')),'missing skirt or legs');
  }
  // Probe the actual ink under a 10 × 20 hand. Bounding boxes would let the
  // hand pass through the empty space under the flower crown's arched band.
  function holding(hand,accessory){
    const shapes=accessory.querySelectorAll('path,ellipse,circle,rect,polygon');
    const matrix=hand.getScreenCTM();
    for(const shape of shapes){
      const style=getComputedStyle(shape);
      const toShape=shape.getScreenCTM().inverse().multiply(matrix);
      for(let y=0;y<=20;y++) for(const x of [-5,-3,0,3,5]){
        const p=new DOMPoint(x,y).matrixTransform(toShape);
        if(style.fill!=='none' && shape.isPointInFill(p)) return true;
        if(style.stroke!=='none' && shape.isPointInStroke(p)) return true;
      }
    }
    return false;
  }
  function check(phase){
    expect(YUKI.outfit()===outfit.id && YUKI.accessory()===hat,'wardrobe selection changed');
    const svg=find('.yuki-nap > svg.yn-stage');
    const equipped=hat!=='none';
    if(phase==='awake'){
      expect(!svg && !pet.dataset.sleepPhase && !YUKI.asleep() && !YUKI_TEST.state().busy,'sleep scene not cleared');
      expect(!pet.classList.contains('nap-ready') && !pet.style.getPropertyValue('--nap-height') &&
        !pet.style.getPropertyValue('--nap-wide'),'sleep sizing not cleared');
      expect(visible(find('.yuki-acc'))===equipped && pet.dataset.headwear===(equipped?hat:''),'headwear not restored');
      return;
    }
    expect(pet.dataset.sleepPhase===phase,'expected '+phase);
    expect(visible(svg),'missing sleep stage');
    expect(!visible(find('.yuki-acc')),'duplicate headwear');
    expect(find('image.yn-sheet')?.href.baseVal.endsWith(outfit.sheet+'pet.webp'),'wrong outfit sheet');
    const local=(el,x=0,y=0)=>new DOMPoint(x,y).matrixTransform(el.getScreenCTM()).matrixTransform(svg.getScreenCTM().inverse());
    const onScreen=p=>{
      const q=p.matrixTransform(svg.getScreenCTM());
      return q.x>=0 && q.x<=innerWidth && q.y>=0 && q.y<=innerHeight;
    };
    // Clipped sprite bounds include transparent and masked cells. Probe its face.
    const head=local(find('.yn-head'),0,56);
    const near=find('[data-hand="-1"]'), far=find('[data-hand="1"]');
    const wrist=local(near), toy=local(find('.yn-toy')), accessory=find('.yn-accessory');
    expect(onScreen(head),'face outside viewport');
    if(phase==='settle') checkFabric(svg);
    if(phase==='rise'){
      expect(distance(prev.head,head)<6 && distance(prev.toy,toy)<6 && distance(prev.wrist,wrist)<6,
        'pose jumped on wake');
    }
    if(phase==='stretch'){
      expect(local(far).y<35 && (equipped || wrist.y<35),'hand never reached overhead');
      expect(head.y<60,'did not stand up to stretch');
    }
    if(equipped && ['remove','settle','wear'].includes(phase)){
      expect(holding(near,accessory),'headwear out of hand');
    }
    if(phase!=='rest' && phase!=='turn') return;
    expect(YUKI.asleep() && pet.dataset.nap===pose,'sleep setting not applied');
    expect(visible(find('.yn-bed')) && visible(find('.yn-quilt')),'missing bedding');
    expect([-250,250].every(x=>onScreen(new DOMPoint(x,420))),'bed clipped by viewport');
    const shell=find('.yn-shell');
    const under=p=>shell.isPointInFill(p.matrixTransform(svg.getScreenCTM()).matrixTransform(shell.getScreenCTM().inverse()));
    expect(!under(head) && under(new DOMPoint(100,365)),'quilt covers face or misses legs');
    const hem=find('.yn-quilt path.yn-hem');
    expect(hem.getTotalLength()>0 && distance(local(far),hem.getPointAtLength(0))<34,'hand lost quilt edge');
    if(equipped){
      expect(visible(accessory),'missing stashed headwear');
      const b=accessory.getBBox();
      const center=local(accessory,b.x+b.width/2,b.y+b.height/2);
      expect(b.width>0 && b.height>0 && distance(center,{x:-209,y:412})<20 && onScreen(center),'headwear left its shelf');
    } else expect(!visible(accessory) || !accessory.childElementCount,'unexpected headwear');
    expect(onScreen(toy),'plushie outside viewport');
    const joints=Array.from(svg.querySelectorAll('.yn-chest,[data-lock]'),el=>el.getAttribute('transform'));
    const quilt=shell.getAttribute('d'), pillow=find('.yn-cushion').getAttribute('d');
    if(phase==='rest'){
      expect(distance(head,{x:-149,y:320})<22,'head off pillow');
      expect(visible(find('.yn-toy'))===(pose==='hug'),'wrong plushie visibility');
      expect((distance(toy,{x:-86,y:348})<30)===(pose==='hug'),'plushie position does not match pose');
      if(pose==='hug') expect(distance(wrist,toy)<25,'hand missed plushie');
      if(prev) expect(distance(prev.restToy,toy)>32,'plushie did not move with turn');
    } else {
      expect(distance(prev.head,head)>1,'head did not move during turn');
      expect(prev.quilt!==quilt && prev.pillow!==pillow,'bedding did not deform during turn');
      expect(joints.length && joints.every((v,i)=>v && v!==prev.joints[i]),'static clothing or hair during turn');
    }
    prev={head,toy,wrist,joints,quilt,pillow,restToy:phase==='rest'?toy:prev.restToy};
  }
  window.sleepTest={dress,start,turn,check};
  return {outfits:YukiWardrobe.outfits(),hats:Object.keys(YukiWardrobe.accessories)};
}

main().catch(err=>{console.error(err);process.exitCode=1;});
