// Validate the actual wardrobe metadata and SVG sockets without a browser.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const read = file => fs.readFileSync(path.join(__dirname,'../assets',file),'utf8');
const window = {};
for (const file of ['yuki-wardrobe','yuki-headwear']) {
  vm.runInNewContext(read('js/'+file+'.js'), {window,fetch:async()=>({ok:false})});
}
const {fit} = window.YukiHeadwear;
const accessories = window.YukiWardrobe.accessories;
const roster = [{id:'hoodie',sheet:'/assets/lab/yuki/'}, ...JSON.parse(read('lab/yuki/outfits.json'))];
const poses = roster.flatMap(({id,sheet}) => {
  const {cell,anchors} = JSON.parse(read(sheet.slice('/assets/'.length)+'layout.json'));
  return anchors.map((a,frame) => ({
    id,frame,a,head:a[2]*cell[0],height:cell[1],styles:acc=>fit(acc,id,accessories[acc],frame,a,cell[0])
  }));
});

test('every headwear and frame yields a complete fit, including removal', () => {
  const keys = Object.keys(poses[0].styles('witchhat'));
  for (const pose of poses) {
    for (const acc of [...Object.keys(accessories),'none']) {
      const v = pose.styles(acc);
      assert.deepEqual(Object.keys(v),keys);
      assert.ok(Object.values(v).every(x=>Number.isFinite(parseFloat(x))));
      const crown = v['--pat-scale'] * pose.head;
      assert.ok(crown>=59 && crown<=74, pose.id+' crown width '+crown);
      assert.ok(v['--pat-sweep']>0 && v['--pat-sweep']<=1);
    }
  }
});

test('earcups and dangling charms clear the painted irises', () => {
  for (const {id,frame,head,styles} of poses) {
    // Eye centres relative to layout.json crown in the native 444px sheets.
    const side = frame === 1 || frame>=5;
    const eyes = id==='hoodie' ? (side ? [[-2,44],[21,38]] : [[-10,46],[12,39]])
      : id.startsWith('22-') ? [[-14,40],[7,34]]
      : id.startsWith('15-') ? [[-10,43],[11,37]] : [[-9,40],[12,34]];
    for (const acc of ['headphones','lanternpin','sachet']) {
      const v = styles(acc);
      const radians = parseFloat(v['--arot'])*Math.PI/180;
      // Project the eye into the accessory's SVG viewBox. The headphones
      // have two 20 x 30 cups, and both dangling pieces use a 40 x 70 box.
      const [w] = accessories[acc].svg.match(/viewBox="0 0 (\d+) (\d+)"/).slice(1).map(Number);
      const scale = head*v['--aws']/w;
      for (const [x,y] of eyes) {
        const dx = x-head*v['--adx'], dy = y-head*v['--ady'];
        const u = v['--aax']*w+(dx*Math.cos(radians)+dy*Math.sin(radians))/scale;
        const vLeft = acc==='headphones' ? 22 : w;
        const vRight = acc==='headphones' ? 78 : Infinity;
        assert.ok((u-vLeft)*scale>5 && (vRight-u)*scale>5, id+' frame '+frame+' '+acc);
      }
    }
  }
});

test('palm stays in contact with the hair when head width and ear height change', () => {
  for (const {styles,id,frame,head,height,a} of poses) {
    const v = styles('none');
    const w = head*v['--pat-scale']*1.45, h = w*72/104;
    const angle = parseFloat(v['--pat-angle'])*Math.PI/180;
    const palmY = (a[1]-a[3])*height + head*.36 + h*(.86+parseFloat(v['--pat-y'])/100)
      - w*.65*Math.sin(angle) - h*.89*Math.cos(angle);
    assert.ok(palmY>1 && palmY<8, id+' frame '+frame+' palm '+palmY);
    assert.ok(styles('witchhat')['--pat-sweep']<v['--pat-sweep']);
  }
});
