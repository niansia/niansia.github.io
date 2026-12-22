// Yuki's fifty levels: the curve, the rewards and what each of them points at.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');

const window = {};
const scope = {window, document: {createElement: () => ({style: {}, dataset: {}})}, fetch: async () => ({ok: false}), console, setTimeout, clearTimeout, Path2D: class {}, matchMedia: () => ({matches: false})};
scope.globalThis = scope;
vm.createContext(scope);
for (const name of ['journey', 'atelier', 'wardrobe', 'props', 'cat', 'headwear', 'stage', 'acts']) vm.runInContext(read(`assets/js/yuki-${name}.js`), scope);
const J = window.YukiJourney || scope.YukiJourney, Art = window.YukiAtelier;
const outfits = JSON.parse(read('assets/lab/yuki/outfits.json')), variants = JSON.parse(read('assets/lab/yuki/variants.json'));
const old = xp => Math.floor(Math.sqrt(xp / 12)) + 1;

test('nobody loses a level or a point of progress', () => {
  for (let lv = 1; lv <= 12; lv++) assert.equal(J.xpFor(lv), 12 * (lv - 1) ** 2, `Lv ${lv}`);
  for (let xp = 0; xp <= 40000; xp++) assert.ok(J.levelAt(xp) >= Math.min(50, old(xp)), `${xp} XP`);
  assert.equal(J.levelAt(1244), 11);
  assert.deepEqual({...J.progress(1244)}, {span: 252, into: 44});
});

test('the curve rises to fifty and then counts stars', () => {
  let step = 0;
  for (let lv = 2; lv <= 50; lv++) {
    const next = J.xpFor(lv) - J.xpFor(lv - 1);
    assert.ok(next >= step, `Lv ${lv} needs less than the level before`);
    step = next;
    assert.equal(J.levelAt(J.xpFor(lv)), lv);
    assert.equal(J.levelAt(J.xpFor(lv) - 1), lv - 1);
  }
  const top = J.xpFor(50);
  assert.equal(J.levelAt(top * 9), 50);
  assert.equal(J.stars(top), 0);
  assert.equal(J.stars(top + J.STAR * 3), 3);
  for (const xp of [0, 1, 1452, top - 1, top, top + 599, top + 600]) { const p = J.progress(xp); assert.ok(p.into >= 0 && p.into < p.span, `${xp}`); }
});

test('every level opens something, every fifth level a milestone', () => {
  for (let lv = 2; lv <= 50; lv++) assert.ok(J.at(lv).length, `Lv ${lv} is empty`);
  assert.equal(J.chapters.length, 10);
  for (let lv = 15; lv <= 50; lv += 5) {
    const kinds = J.at(lv).map(r => r.kind);
    assert.ok(kinds.includes('outfit') && kinds.includes('scene'), `Lv ${lv}`);
  }
});

test('reward ids never shadow something visitors already had', () => {
  const ids = J.rewards.map(r => r.id);
  assert.equal(new Set(ids).size, ids.length);
  const free = ['fish', 'yarn', 'chase', 'jump', 'run', 'butterfly', 'roll', 'spin', 'guitar', 'auto', 'none', 'white', ...outfits.map(o => o.id)];
  for (const id of free) assert.ok(!J.byId[id], `${id} would become locked`);
  const mine = new Set(J.ofKind('acc').map(r => r.id)), W = window.YukiWardrobe;
  for (const id of [...Object.keys(W.accessories), ...Object.keys(W.cat.head), ...Object.keys(W.cat.neck)]) assert.equal(!!J.byId[id], mine.has(id), id);
});

test('every reward leads to something real', () => {
  const acts = window.YukiActs({}), exists = p => assert.ok(fs.existsSync(path.join(root, p)), p);
  const before = ['dance', 'piano', 'violin', 'encore', 'wand'];
  for (const r of J.rewards) {
    if (r.kind === 'outfit') {
      const o = variants.find(v => v.id === r.id);
      assert.ok(o, r.id);
      assert.equal(o.level, r.lv, `${r.id} level`);
      assert.ok(outfits.some(b => b.id === o.base), `${r.id} base`);
      for (const f of ['pet.webp', 'heads.webp', 'thumb.webp', 'layout.json']) exists(`assets/lab/yuki/outfits/${r.id}/${f}`);
    } else if (r.kind === 'coat') for (const f of ['cat.webp', 'heads.webp', 'thumb.webp']) exists(`assets/lab/yuki/cat/coats/${r.id}/${f}`);
    else if (r.kind === 'acc') assert.ok(window.YukiWardrobe.accessories[r.id] && window.YukiWardrobe.cat.head[r.id], r.id);
    else if (r.kind === 'back') assert.ok(Art.backs[r.id].svg, r.id);
    else if (r.kind === 'scene') assert.match(Art.scene(r.id), /viewBox="0 0 420 250"/, r.id);
    else if (r.kind === 'food') assert.match(window.YukiProps.food(r.id), /<svg/, r.id);
    else if (r.kind === 'perform') assert.ok(before.includes(r.id) || acts.performs.includes(r.id), r.id);
    else if (r.kind === 'play') assert.ok(before.includes(r.id) || acts.plays.includes(r.id), r.id);
  }
  assert.equal(variants.length, J.ofKind('outfit').length);
});

test('all copy exists in the three languages', () => {
  const three = (text, where) => {
    assert.equal(text.length, 3, where);
    text.forEach((s, i) => assert.ok(typeof s === 'string' && s.trim(), `${where} ${i}`));
    assert.doesNotMatch(text[0], /[\u4e00-\u9fff]/, `${where}: Chinese in the English copy`);
  };
  for (const r of J.rewards) { three(r.name, r.id); three(r.note, `${r.id} note`); }
  for (const c of J.chapters) { three(c.name, c.id); three(c.title, c.id); three(c.intro, c.id); three(c.page.name, c.id); three(c.page.text, c.id); }
  for (const [k, l] of Object.entries(J.lines)) three(l, k);
  for (const q of Object.values(J.quests)) three(q.name, q.id);
  for (const o of variants) for (const l of ['en', 'zh-TW', 'zh-CN']) assert.ok(o.name[l], o.id);
  for (const [l, i] of [['en', 0], ['zh-TW', 1], ['zh-CN', 2]]) for (const o of variants) assert.equal(J.byId[o.id].name[i], o.name[l], `${o.id} ${l}`);
});

test('daily wishes suit her level and the streak never punishes', () => {
  for (let day = 20000; day < 20400; day++) for (const lv of [1, 11, 20, 21, 50]) {
    const ids = J.questsFor(day, lv);
    assert.equal(new Set(ids).size, 3);
    for (const id of ids) assert.ok((J.quests[id].from || 1) <= lv, `${id} at Lv ${lv}`);
    assert.deepEqual([...ids], [...J.questsFor(day, lv)]);
  }
  let s = J.streak(null, 100);
  assert.equal(s.n, 1);
  s = J.streak(s, 101); s = J.streak(s, 101);
  assert.equal(s.n, 2);
  s = J.streak(s, 140);
  assert.ok(s.n >= 1 && s.best === 2);
  for (let n = 1; n < 60; n++) assert.ok(J.streakXp(n) >= 5 && J.streakXp(n + 1) >= J.streakXp(n));
});

test('a second copy of a drawing gets ids of its own', () => {
  const svg = Art.backs.moonwings.svg, a = Art.unique(svg), b = Art.unique(svg);
  const ids = s => [...s.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.ok(ids(svg).length);
  assert.equal(ids(a).filter(id => ids(b).includes(id)).length, 0);
  for (const s of [a, b]) for (const [, id] of s.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids(s).includes(id), id);
});
