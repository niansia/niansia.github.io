// Exercise the real wardrobe and cat layout with a small DOM for the two slots.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const layout = require('../assets/lab/yuki/cat/layout.json');

function element() {
  return {
    dataset:{}, children:[], style:{setProperty(k,v){this[k]=v;}},
    append(child) { child.parentElement=this; this.children.push(child); },
    querySelector(selector) {
      for (const child of this.children) {
        if (child.className?.split(' ').includes(selector.slice(1))) return child;
        const match=child.querySelector(selector);
        if (match) return match;
      }
    }
  };
}
const window = {};
const scope = {window, document:{createElement:element}, fetch:async()=>({ok:false})};
for (const name of ['cat','wardrobe']) {
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../assets/js/yuki-'+name+'.js'),'utf8'),scope);
}
const cat=window.YukiCat, wardrobe=window.YukiWardrobe.cat;
const choices = slot => [null,...Object.entries(wardrobe[slot]).map(([id,item])=>({id,...item}))];

test('the cat palm and headwear use the same painted crown in every pose', () => {
  const [width,height]=layout.cell;
  for (const frame of layout.frames) {
    const [x,y,w]=cat.anchor(frame);
    const {head}=cat.wear(frame);
    assert.ok(Math.abs(x-head.x)*width<1,frame);
    assert.ok(Math.abs((y-head.y)*height+.22*w*width)<1,frame);
    assert.equal(w,head.w);
    assert.ok(x>0 && x<1 && y>0 && y<1 && w>0);
  }
});

test('all cat accessories can be swapped, hidden and restored in every pose', () => {
  const box=element(),heads=choices('head'),collars=choices('neck');
  for (const name of layout.frames) for (const head of heads) for (const neck of collars) {
    cat.dress(box,name,{head,neck});
    for (const [slot,item] of [['head',head],['neck',neck]]) {
      const el=box.querySelector('.ycw-'+slot);
      assert.equal(el.hidden,!item || (slot==='neck' && ['groom','curl'].includes(name)));
      if (el.hidden) continue;
      assert.equal(el.innerHTML,item.svg);
      assert.ok(parseFloat(el.style.width)>0);
      assert.ok(parseFloat(el.style.left)>0 && parseFloat(el.style.left)<100);
      assert.ok(parseFloat(el.style.top)>0 && parseFloat(el.style.top)<100);
      if (slot==='neck') {
        const masked=['leap','belly','stretch','crouch','swipe'].includes(name);
        assert.equal(el.parentElement.style.clipPath.startsWith('polygon('),masked,name);
      }
    }
    assert.equal(box.children.length,2);
  }
});

test('a wardrobe change during a flip tracks the visible frame until the pose swaps', () => {
  const sprite=element(), box=element();
  sprite.append(box);
  const pieces={head:choices('head')[1],neck:choices('neck')[1]};
  cat.paint(sprite,'stand');
  cat.dress(box,'belly',pieces);
  const neck=box.querySelector('.ycw-neck');
  assert.equal(neck.style['--r'],'0deg');
  assert.equal(neck.parentElement.style.clipPath,'none');
  cat.paint(sprite,'belly');
  cat.dress(box,'belly',pieces);
  assert.ok(parseFloat(neck.style['--r'])>90);
  assert.match(neck.parentElement.style.clipPath,/^polygon\(/);
});
