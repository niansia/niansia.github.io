// Optional integration check. Run 'quarto render', serve _site over loopback,
// then node tools/yuki-outfit-check.cjs http://127.0.0.1:4717.
// Requires playwright-core (or playwright) and Chrome. No writes to the site.
'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
// PW_CHANNEL=chromium selects Playwright's own browser if installed.
const url = new URL('/zh-tw/', process.argv[2] || 'http://127.0.0.1:4717');
assert.ok(['localhost','127.0.0.1'].includes(url.hostname) && url.protocol === 'http:');

async function main() {
  const browser = await chromium.launch({channel:process.env.PW_CHANNEL || 'chrome'});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
    const errors=[];
    page.on('pageerror',e => errors.push(e.message));
    page.on('response',r => {
      if (r.status()>=400 && r.url().includes('/yuki')) errors.push(r.url()+' '+r.status());
    });
    await page.goto(url.href+'?festival=off');
    await page.waitForFunction(()=>window.YUKI_TEST && window.YukiWardrobe && window.YukiStage);
    const outfits = await page.evaluate(async()=>{
      await YukiWardrobe.ready;
      if (!YUKI.visible()) YUKI.act('show');
      YUKI_TEST.needs({xp:30000,energy:90,food:55,mood:75});
      return YukiWardrobe.outfits();
    });
    assert.equal(outfits.length,39);
    assert.equal(new Set(outfits.map(o=>o.id)).size,outfits.length);
    // Browser-driven CSS decorations use a different clock than the gesture
    // callbacks. Freeze those decorations while measuring their anchor points.
    await page.addStyleTag({content:'.yuki,.yuki *{animation:none!important;transition:none!important}'});
    const totals={};
    for(const outfit of outfits) {
      await page.evaluate(id=>YUKI.setOutfit(id),outfit.id);
      await page.waitForFunction(sheet=>document.querySelector('.yuki').style.getPropertyValue('--sheet').includes(sheet+'pet.webp'),outfit.sheet);
      const result=await page.evaluate(exercise,outfit);
      console.log(outfit.id, result.counts.pairs, result.counts.samples, result.errors.length);
      for(const [key,n] of Object.entries(result.counts)) totals[key]=(totals[key]||0)+n;
      if(result.errors.length) {
        console.error(outfit.id, result.errors.slice(0,5),result.errors.length);
        errors.push(...result.errors);
      }
    }
    console.log('Costumes',outfits.length,totals);
    assert.equal(totals.pairs,outfits.length*await page.evaluate(()=>Object.keys(YukiWardrobe.accessories).length));
    assert.equal(totals.actions,14*totals.pairs);
    assert.equal(errors.length,0,errors.slice(0,4).join('\n'));
  } finally {await browser.close();}
}

async function exercise(outfit) {
  const counts={}, errors=[];
  let context=outfit.id;
  const count=key=>counts[key]=(counts[key]||0)+1;
  const check=(ok,msg)=>{if(!ok) errors.push(context+' '+msg);};
  const load=async name=>{
    const img=new Image();
    img.src=outfit.sheet+name+'.webp';
    await img.decode();
    count('decoded');
    return img;
  };
  const layout=await fetch(outfit.sheet+'layout.json').then(r=>r.json());
  const body=await load('pet');
  await load('heads');
  if(layout.tail) await load('tail');
  const [width,height]=layout.cell;
  check(height===444 && body.naturalHeight===height && body.naturalWidth===width*13,'invalid sheet dimensions');
  // Assets must contain a head at every declared crown position, including
  // the eight different gait cells that are not used by the instrument rig.
  const silhouettes=[];
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  check(layout.anchors.length===13,'incomplete anchors');
  for(const [i,a] of layout.anchors.entries()){
    ctx.clearRect(0,0,width,height);
    ctx.drawImage(body,-i*width,0);
    const alpha=(x,y)=>ctx.getImageData(Math.round(x),Math.round(y),1,1).data[3];
    const [x,y,w,top=y]=a;
    check(w>0 && w<1 && x>0 && x<1 && y>=0 && y<.2,'bad head anchor '+i);
    check(alpha(x*width,top*height+w*width*.3)>128,'empty head at cell '+i);
    check(alpha(width/2,160)>128,'empty torso at cell '+i);
    silhouettes.push(ctx.getImageData(0,0,width,120).data);
    count('spriteCells');
  }

  const pet=document.querySelector('.yuki');
  const find=selector=>pet.querySelector(selector);
  const hit=find('.yuki-hit'), acc=find('.yuki-acc');
  const probe=(selector,x=50,y=6)=>{
    const el=document.createElement('i');
    el.style.cssText='position:absolute;left:'+x+'%;top:'+y+'%;width:0;height:0';
    find(selector).append(el);
    return el;
  };
  const crown=probe('.ys-head'), mount=probe('.yuki-headbox');
  // Three markers recover the inverse sprite transform even under reflection
  // and head tilt. Test the graphic against the actual alpha of its source cell.
  const basis=[probe('.ys-head',0,0),probe('.ys-head',100,0),probe('.ys-head',0,100)];
  function onHead(screen,radius){
    const [o,u,v]=basis.map(el=>el.getBoundingClientRect());
    const matrix=new DOMMatrix([(u.x-o.x)/width,(u.y-o.y)/width,(v.x-o.x)/height,(v.y-o.y)/height,o.x,o.y]);
    const pos=screen.matrixTransform(matrix.inverse());
    const image=silhouettes[Number(pet.dataset.frame)];
    for(let y=Math.round(pos.y)-radius;y<=pos.y+radius;y++){
      if(y<0 || y>=120)continue;
      for(let x=Math.round(pos.x)-radius;x<=pos.x+radius;x++){
        if(x>=0 && x<width && Math.hypot(x-pos.x,y-pos.y)<=radius && image[4*(y*width+x)+3]>128)return true;
      }
    }
    return false;
  }
  function onHat(screen){
    for(const shape of acc.querySelectorAll('path,circle,ellipse,rect')){
      const p=screen.matrixTransform(shape.getScreenCTM().inverse());
      const style=getComputedStyle(shape);
      if((style.fill!=='none' && shape.isPointInFill(p)) ||
          (style.stroke!=='none' && shape.isPointInStroke(p)))return true;
    }
    return false;
  }
  const scale=height/pet.getBoundingClientRect().height;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function local(el,x=0,y=0){
    let pos=new DOMPoint(x,y);
    const transforms=el.transform.baseVal;
    for(let i=transforms.numberOfItems-1;i>=0;--i) pos=pos.matrixTransform(transforms.getItem(i).matrix);
    return pos;
  }
  const edge=()=> {
    const clip=getComputedStyle(hit).clipPath;
    if(!clip.startsWith('inset(')) return -Infinity;
    const top=clip.slice(6).split(' ')[0];
    return hit.getBoundingClientRect().top+parseFloat(top)*(top.includes('%')?height/scale/100:1);
  };

  // The app runs the real action handlers. Advance only RAF while each
  // outfit is sampled in one synchronous turn. Interrupting an action cancels
  // its outstanding callbacks as it would on the live site.
  const raf=window.requestAnimationFrame, cancel=window.cancelAnimationFrame;
  const work=new Map();
  let clock=performance.now(),counter=100000;
  Object.defineProperty(performance,'now',{value:()=>clock,configurable:true});
  window.requestAnimationFrame=cb=>{work.set(++counter,cb);return counter;};
  window.cancelAnimationFrame=id=>work.delete(id);
  function tick(dt){
    clock+=dt;
    for(const id of [...work.keys()]){
      const cb=work.get(id);work.delete(id);cb?.(clock);
    }
  }
  function sample(action,at,stage,pat=false){
    context=outfit.id+'/'+pet.dataset.headwear+'/'+action+'@'+at;
    const anchor=crown.getBoundingClientRect();
    check(distance(anchor,mount.getBoundingClientRect())*scale<1,'head mount separation');
    const box=acc.getBoundingClientRect();
    check(!acc.hidden && box.width>0 && box.height>0,'missing headwear');
    check(box.bottom>anchor.y-12/scale && box.top<anchor.y+44/scale,'floating headwear');
    const graphic=acc.querySelector('svg');
    const art=YukiWardrobe.accessories[pet.dataset.headwear], view=graphic.viewBox.baseVal;
    const socket=new DOMPoint(view.width*art.ax, view.height*art.ay).matrixTransform(graphic.getScreenCTM());
    // A halo floats on purpose, so there is no hair at its socket.
    check(art.floats || onHead(socket,7),'no hair near attachment');
    const cut=edge();
    check(box.top>=cut-3/scale,'crown clipped by '+((cut-box.top)*scale).toFixed(2));
    if(pat) {
      const hand=find('.yp-hand');
      check(hand && +getComputedStyle(hand).opacity>.5,'pat missing');
      if(hand){
        // The outer fingers can touch a pointed hat while the palm is
        // still clear. Probe the painted lower contour from fingers to palm.
        const handMatrix=hand.getScreenCTM();
        const touches=[[7,51],[12,54],[17,57],[28,55],[37,57],[49,53],[60,50]].some(([x,y])=>{
          const p=new DOMPoint(x,y).matrixTransform(handMatrix);
          return onHead(p,5)||onHat(p);
        });
        check(touches,'pat away from hair and accessory');
        count('palmContacts');
        const b=hand.getBoundingClientRect();
        check(distance({x:b.x+b.width/2,y:b.bottom},anchor)*scale<94,'pat detached');
        check(b.top>=cut-5/scale,'hand clipped by '+((cut-b.top)*scale).toFixed(2));
      }
    }
    count('samples');
    if(!stage)return;
    check(pet.dataset.stage===stage,'missing stage '+stage);
    check(find('#ys-cloth').getAttribute('href')===body.src,'wrong sleeve material');
    check(getComputedStyle(find('.yuki-sprite')).clipPath.startsWith('polygon('),'unmasked sleeves');
    const hands=[-1,1].map(side=>find('[data-hand="'+side+'"]'));
    const grip=hands.map((el,i)=>{
      const wrist=find('[data-arm="'+(i?1:-1)+'"] .wrist');
      check(distance(local(el),local(wrist))<.02,'wrist separated');
      count('wrists');
      return local(el,0,16);
    });
    if(stage==='eat' && at>=600 && at<=4200){
      const snack=local(find('.y-snack'),43,6);
      check(distance(snack,grip[1])<1,'food lost grip');
      count('foodContacts');
    }
    if(stage==='piano' && at>500){
      const key=find('.yp-key.on');
      const x=key && Number(key.getAttribute('x'))+10;
      check(key && grip.some(h=>Math.abs(h.x-x)<4 && h.y>=212 && h.y<=234),'missed piano key');
      count('keyContacts');
    }
    if((stage==='violin'||stage==='guitar') && at>600){
      const neck=find('.ys-instrument>g');
      const fret=new DOMPoint(0,16).matrixTransform(hands[1].getCTM()).matrixTransform(neck.getCTM().inverse());
      check(Math.abs(fret.y)<2 && fret.x>8 && fret.x<=(stage==='violin'?109:135),'missed fingerboard');
      count('frets');
    }
    if(stage==='violin'){
      check(distance(local(find('.y-bow')),grip[0])<1,'bow lost grip');
      count('bowContacts');
    }
    if(stage==='desk' && pet.dataset.rest==='resting'){
      check(grip.every(h=>h.y>=270 && h.y<=309),'forearm off tabletop');
      check(find('.y-desk-layer') && anchor.y<hit.getBoundingClientRect().top+268/scale,'head below tabletop');
    }
    if(stage==='kick'||stage==='reach')return;
    const before=hands.map(h=>local(h));
    tick(8);
    hands.forEach((h,i)=>{
      const jump=distance(before[i],local(h));
      check(jump<7,'wrist jump '+jump.toFixed(2));
    });
  }
  function run(action,times,stage,pat=false){
    context=outfit.id+'/'+pet.dataset.headwear+'/'+action;
    let elapsed=0;
    YUKI.act(action);
    for(const at of times){
      tick(at-elapsed);
      sample(action,at,stage,pat);
      elapsed=at+(stage?8:0);
    }
    count('actions');
  }
  const song=YukiProps.sound.play('piano',{sound:false});
  const notes=[0,2,4,7,10].map(i=>song.score[i].time*1000);
  song.stop();
  // Feed known targets to the same two rigs used for catching feathers
  // and kicking a ball. This removes dependence on the random toy paths.
  function targetTests(){
    const sheet={width,url:body.src},root=find('.yuki-props');
    const reach=YukiStage.start(pet,root,'reach',outfit.id,sheet);
    for(const [x,y] of [[76,152],[91,127],[110,91]]){
      const palm=reach.point(x,y,1);
      check(distance(palm,{x,y})<1,'missed feather');
      sample('reach',y,'reach');
    }
    reach();count('actions');
    const kick=YukiStage.kick(pet,root,sheet,outfit.id);
    for(const t of [.12,.24,.49]){
      const foot=kick.point(YukiMotion.strike(t),t);
      check(foot.y>320 && foot.y<=444 && Math.abs(foot.x)<168,'foot outside leg reach');
      sample('kick',t,'kick');
    }
    kick();count('actions');
  }
  try {
    const accessories=Object.keys(YukiWardrobe.accessories);
    check(accessories.length>=14,'missing headwear');
    for(const id of accessories){
      context=outfit.id+'/'+id;
      YUKI.setAccessory(id);
      check(pet.dataset.headwear===id,'accessory was not equipped');
      count('pairs');
      run('lie',[250,780,1440,1980],'desk');
      run('pat',[420,1180,1810],'desk',true);
      run('wake',[280,850,1280],'desk');
      tick(330);
      check(!find('.y-desk-layer,.yp-hand,.y-stage'),'desk cleanup failed');
      run('pat',[420,1180,1810],null,true);
      tick(630);
      targetTests();
      for(const food of ['fish','taiyaki','cake']){
        run('feed:'+food,[630,1120,1880,2610,3580,4200],'eat');
      }
      for(const kind of ['piano','guitar','violin','dance']){
        run('trick:'+kind,kind==='piano'?notes:[220,730,1450,2390,3300],kind);
      }
      run('play:yarn',[470,910,1590,2340,3220],'juggle');
      // FX nodes normally leave on CSS animationend, disabled in this test.
      find('.yuki-fx').replaceChildren();
    }
  } finally {
    YUKI.act('lie');YUKI.act('wake');tick(1600);
    window.requestAnimationFrame=raf;window.cancelAnimationFrame=cancel;
    delete performance.now;
    crown.remove();mount.remove();basis.forEach(el=>el.remove());
  }
  return {counts,errors};
}

main().catch(err=>{console.error(err);process.exitCode=1;});
