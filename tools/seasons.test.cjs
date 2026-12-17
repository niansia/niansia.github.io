const test=require('node:test');
const assert=require('node:assert/strict');
const {forecast,spawn,step,simulate,ground,specs}=require('../assets/js/seasons.js');

test('calendar transitions, seasonal weather constraints and holidays',()=>{
  const day=(month,part='morning',fest='',opt={})=>forecast(new Date(2026,month-1,18,8),part,fest,opt);
  const seasons=Array.from({length:12},(_,i)=>day(i+1).season);
  assert.equal(seasons.join(' '),'winter winter spring spring spring summer summer summer autumn autumn autumn winter');
  assert.equal(day(12,'night','christmas').kind,'snow');
  assert.equal(day(10,'evening','midautumn').kind,'clear');
  assert.equal(day(7,'night').kind,'firefly');
  assert.equal(day(8,'afternoon').kind,'rain');
  for(const month of [3,6,9]) assert.notEqual(day(month,'night','',{weather:'snow'}).kind,'snow');
  for(const opt of [{season:'autumn',weather:'off'},{weather:'rain'},{weather:'clear'}])
    assert.equal(day(12,'night','christmas',opt).kind,opt.weather);
});

test('falling particles respond to acceleration, finite drag and surface impacts',()=>{
  for(const kind of Object.keys(specs).filter(k=>k!=='firefly')){
    const p=spawn(kind,false,()=>.68);
    p.vy=0;
    let t=0, alive=true;
    while(!p.rest && t<40){
      const previous=p.y;
      alive=step(p,kind,1/120,-40,t);
      assert.ok(p.y>=previous && p.y<=ground && p.vy<=p.speed*1.321);
      assert.ok(alive);
      t+=1/120;
    }
    assert.equal(p.y,ground);
    assert.equal(p.vy,0);
    while(alive && t<45){alive=step(p,kind,1/120,50,t);t+=1/120;}
    assert.ok(!alive);
    assert.equal(p.y,ground);
  }
});

test('same wind governs foliage and clouds, with inertia and frame-rate independent damping',()=>{
  const run=hz=>{
    const p=spawn('petal',true,()=>.45,30);
    const world={t:0,wind:30,strength:-50,flex:.02,flexV:0,cloud:30,particles:[p],view:{kind:'petal'}};
    for(let i=0;i<hz;i++){
      const n=Math.ceil(120/hz);
      for(let j=0;j<n;j++)simulate(world,1/(hz*n));
      if(!i)assert.ok(p.vx>0);
    }
    assert.ok(p.vx<0&&world.wind<0&&world.cloud<30&&world.flex<0);
    return p;
  };
  const reference=run(60);
  for(const hz of [24,30,90,144]){
    const p=run(hz);
    assert.ok(Math.abs(p.x-reference.x)<.25 && Math.abs(p.y-reference.y)<.25);
  }
});

test('fireflies remain aloft and have bounded acceleration through wind reversals',()=>{
  const p=spawn('firefly',true,()=>.5);
  for(let i=0;i<7200;i++){
    const {vx,vy}=p;
    step(p,'firefly',1/120,Math.sin(i/150)*88,i/120);
    assert.ok(Math.hypot(vx-p.vx,vy-p.vy)<=38/120+1e-6);
    assert.ok(p.y>0 && p.y<ground && Math.abs(p.x)<760);
  }
});
