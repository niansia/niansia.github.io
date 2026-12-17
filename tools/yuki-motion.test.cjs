// Run with node --test tools/yuki-motion.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const window = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../assets/js/yuki-motion.js'), 'utf8'), {window});
const { tick, gravity, tracker, steer, integrate } = window.YukiMotion;
const area = {left:50, right:358, top:180, bottom:700};

test('holding a drag still kills stale release momentum', () => {
  const sample = tracker(0, 0, 0);
  assert.ok(sample(100, 0, 60).x > 0);
  assert.equal(sample(100, 0, 240).x, 0);
  assert.equal(sample(100, 0, 240).y, 0);
});

test('steering arrives without overshoot in both directions', () => {
  for (const target of [50, 189.5, 201, 358]) {
    let x = 200, v = 0;
    for (let i = 0; i < 600; i++) {
      const s = steer(x, v, target, 165, tick);
      assert.ok(Math.abs(s.x-target) <= Math.abs(x-target));
      x = s.x; v = s.v;
      if (s.done) break;
    }
    assert.equal(x, target);
    assert.equal(v, 0);
  }
});

test('fixed steps keep the jump arc stable at different refresh rates', () => {
  for (const fps of [30, 60, 90, 120, 144]) {
    let debt = 0, elapsed = 0, apex = Infinity;
    let s = {x:100,y:area.bottom,vx:200,vy:-600};
    while (elapsed < 2 && !s.landed) {
      debt += 1/fps;
      while (debt >= tick && !s.landed) {
        s = integrate(s, area, tick);
        apex = Math.min(apex, s.y);
        elapsed += tick; debt -= tick;
      }
    }
    assert.ok(Math.abs(apex - (area.bottom - 600**2 / (2*gravity))) < .1);
    assert.ok(Math.abs(elapsed - 1200/gravity) < tick);
    assert.equal(s.y,area.bottom);
    assert.equal(s.vy,0);
  }
});

test('throws cannot cross the walls or floor, and a ball comes to rest', () => {
  for (const ball of [true, false]) {
    for (const vx of [-1500,0,1500]) for (const vy of [-1500,0,1500]) {
      let s = {x:210, y:380, vx, vy};
      for (let i = 0; i < 960; i++) {
        s = integrate(s, area, tick, ball);
        assert.ok(s.x >= area.left && s.x <= area.right);
        assert.ok(s.y >= area.top && s.y <= area.bottom);
      }
      assert.equal(s.y,area.bottom);
      assert.equal(s.vy,0);
      assert.ok(Math.abs(s.vx) < .1);
    }
  }
});

test('moving contacts require intersection even between frames', () => {
  const {touches} = window.YukiMotion;
  assert.ok(touches({x:12,y:2},{x:-12,y:2},4));
  assert.ok(!touches({x:12,y:6},{x:-12,y:6},4));
  assert.ok(!touches({x:8,y:0},{x:8,y:0},4));
  assert.ok(touches({x:0,y:0},{x:0,y:0},4));
});

test('a moving toy brakes on reversal and the kick returns to rest', () => {
  const {follow,strike} = window.YukiMotion;
  const tip = {x:0, v:0};
  for (let i=0; i<8; i++) follow(tip,100,14,tick,-100,100);
  const speed = tip.v;
  follow(tip,-100,14,tick,-100,100);
  assert.ok(tip.v>0 && tip.v<speed);
  for (let i=0; i<100; i++) follow(tip,-100,14,tick,-100,100);
  assert.ok(Math.abs(tip.x+100)<.1);
  assert.equal(strike(0),0);
  assert.ok(strike(.12)<0 && strike(.28)>0);
  assert.equal(strike(.52),0);
});

vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../assets/js/yuki-drape.js'), 'utf8'),{window});
const still = {vx:0,vy:0,dir:1,stride:0,spin:0,lean:0,kick:0};

test('the hem trails the waist, keeps its momentum on turns and settles', () => {
  for (const rate of [11,15,21]) {
    const cloth = window.YukiDrape.dynamics();
    assert.equal(cloth.step(tick,rate,still),false);
    for (let i=0;i<6;i++) cloth.step(tick,rate,{...still,vx:1});
    assert.ok(cloth.sway.x<cloth.hem.x && cloth.hem.x<0);
    for (let i=0;i<54;i++) cloth.step(tick,rate,{...still,vx:1});
    const before = cloth.hem.x;
    cloth.step(tick,rate,{...still,vx:-1,dir:-1});
    assert.ok(before<-.6 && Math.abs(cloth.hem.x-before)<.04);
    for (let i=0;i<60;i++) cloth.step(tick,rate,{...still,vx:-1,dir:-1});
    assert.ok(cloth.hem.x>.6);
    for (let i=0;i<240;i++) cloth.step(tick,rate,still);
    assert.equal(cloth.step(tick,rate,still),false);
  }
});

test('a falling garment follows the landing, and a reset removes inertia', () => {
  const cloth = window.YukiDrape.dynamics();
  for (let i=0;i<36;i++) cloth.step(tick,15,{...still,vy:4});
  assert.ok(cloth.lift.x>.45 && cloth.folds.x>.2);
  for (let i=0;i<21;i++) cloth.step(tick,15,still);
  assert.ok(cloth.lift.x<0);
  cloth.reset();
  assert.equal(cloth.step(tick,15,still),false);
  assert.equal(cloth.lift.v,0);
});
