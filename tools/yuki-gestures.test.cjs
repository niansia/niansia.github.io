// Run with node --test tools/yuki-*.test.cjs. Drive the real SVG pose code
// with a synthetic animation clock and record its wrist transforms.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

function preview(kind) {
  const window = {}, hands = [], effects = [], keys = [];
  let draw, clock = 0;
  function element() {
    return {
      dataset:{}, style:{setProperty(){},removeProperty(){}}, classList:{add(){},remove(){},toggle(){}},
      setAttribute(k,v){ this[k]=v; }, removeAttribute(k){delete this[k];},
      append(){}, replaceChildren(){}, insertAdjacentHTML(){},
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
    if (selector==='.y-snack') el.firstElementChild=element();
    return el;
  };
  root.querySelectorAll = () => {
    for (let i=0;i<8;i++) keys.push(element());
    return keys;
  };
  const score = window.YukiProps.sound.play(kind,{sound:false}).score || [];
  const cue=()=>effects.push(clock);
  const stop=window.YukiStage.start(pet,root,kind,'hoodie',{width:191,url:'pet.webp'},
    score,kind==='eat'?'fish':null,80,{bite:cue,toss:cue});
  return {score,effects,keys,duration:stop.duration,sample(t) {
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
