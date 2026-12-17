// Run with node --test tools/yuki-*.test.cjs. Drive the real SVG pose code
// with a synthetic animation clock and record its wrist transforms.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

function preview(kind,food='fish') {
  const window = {}, hands = [], effects = [], keys = [];
  let draw, clock = 0, yarn, lips, snack;
  function element() {
    return {
      dataset:{}, style:{setProperty(){},removeProperty(){}}, classList:{add(){},remove(){},toggle(){}},
      setAttribute(k,v){ this[k]=v; }, removeAttribute(k){delete this[k];},
      append(el){yarn=el;}, replaceChildren(){}, insertAdjacentHTML(){},
      querySelector(){ return element(); }
    };
  }
  const scope = {window, performance:{now:()=>0}, document:{createElementNS:element},
    requestAnimationFrame:fn=>{draw=fn;}, cancelAnimationFrame(){}, setTimeout(){},clearTimeout(){}};
  for (const file of ['yuki-props','yuki-stage']) {
    vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../assets/js',file+'.js'),'utf8'),scope);
  }
  const root=element(),pet=element();
  root.querySelector = selector => {
    const el=element();
    if (selector.startsWith('[data-hand=')) hands.push(el);
    if (selector==='.y-snack') { snack=el; el.firstElementChild=element(); }
    if (selector==='.y-mouth') lips=el;
    return el;
  };
  root.querySelectorAll = () => {
    for (let i=0;i<8;i++) keys.push(element());
    return keys;
  };
  const score = window.YukiProps.sound.play(kind,{sound:false}).score || [];
  const cue=()=>effects.push(clock);
  const stop=window.YukiStage.start(pet,root,kind,'hoodie',{width:191,url:'pet.webp'},
    score,kind==='eat'?food:null,80,{bite:cue,toss:cue});
  return {score,effects,keys,yarn,lips,snack,duration:stop.duration,sample(t) {
    clock=t;
    draw(1000*t);
    return hands.map(h=>h.transform.match(/-?[\d.]+(?:e[-+]?\d+)?/gi).map(Number));
  }};
}

for (const kind of ['piano','violin','guitar','dance','eat','juggle']) {
  test(kind+' returns to rest without teleporting at beat or contact boundaries',()=>{
    const run=preview(kind);
    const rest=run.sample(0);
    let last=rest;
    for (let frame=1;frame<=Math.ceil(run.duration*120);frame++) {
      const current=run.sample(frame/120);
      for (let i=0;i<2;i++) {
        const [x,y,a]=current[i], [px,py,pa]=last[i];
        assert.ok(Math.hypot(x-px,y-py)<5, 'hand displacement at '+frame);
        assert.ok(Math.abs(a-pa)<6, 'wrist rotation at '+frame);
      }
      last=current;
    }
    assert.deepEqual(last,rest);
    if (kind==='eat') assert.equal(run.effects.length,3);
    if (kind==='juggle') assert.equal(run.effects.length,4);
  });
}
test('piano contact is prepared before the sound and released between notes',()=>{
  const run=preview('piano');
  const down=()=>run.keys.filter(k=>/translate\(0 [34]/.test(k.transform));
  for(const note of run.score){
    run.sample(note.time-.1);assert.equal(down().length,0);
    run.sample(note.time);assert.equal(down().length,1);
    run.sample(note.time+.20);assert.equal(down().length,0);
  }
});

const transform=el=>el.transform.match(/-?[\d.]+(?:e[-+]?\d+)?/gi).map(Number);

test('yarn clears both eyes on the outward and return throw',()=>{
  const run=preview('juggle');
  for(let i=0;i<run.duration*120;i++) {
    run.sample(i/120);
    if(Number(run.yarn.opacity)<.1) continue;
    const [x,y]=transform(run.yarn);
    for(const [ex,ey] of [[-10,64],[11,58],[-11,72],[11,65]]) {
      assert.ok(Math.hypot(x-ex,y-ey)>23, 'yarn crosses eye at '+i);
    }
  }
});
for (const food of ['fish','cake','taiyaki']) {
  test(food+' brings the remaining edge to her lips on all three bites',()=>{
    const run=preview('eat',food);
    [1.12,2.61,4.2].forEach((at,i)=>{
      run.sample(at-.001);
      const [x,y,deg]=transform(run.snack);
      const [mx,my]=transform(run.lips);
      const edge=(food==='cake'?6:4)+13*i, tip=food==='cake'?9-4.5*i:0;
      const a=deg*Math.PI/180;
      assert.ok(Math.hypot(x+edge*Math.cos(a)-tip*Math.sin(a)-mx,
        y+edge*Math.sin(a)+tip*Math.cos(a)-my)<.1);
    });
  });
}
