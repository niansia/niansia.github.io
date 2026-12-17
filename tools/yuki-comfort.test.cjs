// Use a manual frame clock so reversal and cleanup are independent of frame rate.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const src = fs.readFileSync(path.join(__dirname, '../assets/js/yuki-comfort.js'), 'utf8');

function fixture() {
  const frames = new Map(), style = new Map(), dataset = {};
  let now = 0, id = 0, removed = 0, stopped = 0;
  const pet = {
    dataset, hasAttribute: () => 'stroking' in dataset,
    style: {setProperty: (k,v) => style.set(k,v), removeProperty: k => style.delete(k)}
  };
  const head = {firstElementChild: {style:{}, remove:()=>removed++}};
  const window = {
    YukiProps: {hand: () => '<svg/>'},
    YukiStage: {rest: () => ({draw:t=>t*.4,stop:()=>stopped++})}
  };
  vm.runInNewContext(src, {
    window, performance: {now:()=>now},
    requestAnimationFrame: cb => { frames.set(++id,cb);return id; },
    cancelAnimationFrame: k => frames.delete(k), clearTimeout
  });
  const step = ms => {
    now+=ms;
    const next=[...frames.values()]; frames.clear();
    next.forEach(cb=>cb(now));
  };
  const rest = (cat=false,motion=true) => window.YukiComfort.rest(
    pet,{},'hoodie',{},cat,()=>motion,f=>dataset.frame=String(f),()=>control.stop()
  );
  let control;
  return {step,rest:(...args)=>control=rest(...args),touch:window.YukiComfort.touch(pet,head,()=>true),
    dataset, style, frames, get removed(){return removed;},get stopped(){return stopped;}};
}

test('getting up early reverses from the current height and releases the desk', () => {
  const f=fixture(), rest=f.rest();
  f.step(700);
  const height=rest.drop;
  assert.ok(height>0 && height<.4);
  rest.rise();
  assert.equal(rest.drop,height);
  assert.equal(f.dataset.rest,'rising');
  f.step(100);assert.ok(rest.drop<height);
  f.step(800);
  assert.equal(f.stopped,1);
  assert.equal(f.dataset.rest,undefined);
  assert.equal(f.frames.size,0);
});

test('a continuous stroke keeps one hand attached while the head settles', () => {
  const f=fixture(), rest=f.rest(), events=[];
  f.step(750);
  f.touch.start(pressed=>events.push(pressed));
  f.step(100);
  assert.deepEqual(events,[]);
  f.step(320);
  assert.deepEqual(events,[true]);
  f.step(980);
  assert.equal(f.dataset.rest,'resting');
  f.touch.start(pressed=>events.push(pressed),-.5);
  f.step(1000);
  assert.equal(f.removed,0);
  f.touch.move(1,true);
  f.step(740);
  assert.deepEqual(events,[true,false]);
  assert.equal(f.removed,1);
  assert.equal(f.style.size,0);
  assert.equal(f.frames.size,0);
  assert.equal(f.dataset.rest,'resting');
  rest.rise();f.step(1550);
  assert.equal(f.stopped,1);
});

test('interrupted touch cannot fire a late reaction or leave a head transform', () => {
  const f=fixture();
  f.touch.start(()=>assert.fail('stale response'));
  f.step(80);f.touch.stop();f.step(3000);
  assert.equal(f.removed,1);
  assert.equal(f.style.size,0);
  assert.equal(f.touch.active,false);
  assert.equal(f.dataset.stroking,undefined);
});

test('cat folds down in stages and reduced motion rests without a frame loop', () => {
  const f=fixture(), cat=f.rest(true);
  for (const [i,ms] of [0,180,420,470].entries()) {
    f.step(ms);assert.equal(String(f.dataset.catRest),String(i));
  }
  cat.rise();f.step(1200);
  assert.equal(f.dataset.catRest,undefined);
  assert.equal(f.style.size,0);
  assert.equal(f.stopped,0);
  const seated=f.rest(false,false);
  assert.equal(f.dataset.rest,'resting');
  seated.rise();assert.equal(f.dataset.rest,undefined);
  assert.equal(f.frames.size,0);
  assert.equal(f.stopped,1);
});
