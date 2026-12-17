// The atlas indexes public pages once, even if they appear in several menus.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {existsSync,readFileSync} = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname,'..');

function load(...files) {
  const window = {};
  for (const name of [...files,'atlas']) {
    const file = path.join(root,'assets/js',name+'-data.js');
    vm.runInNewContext(readFileSync(file,'utf8'),{window});
  }
  return window;
}

test('atlas has unique, reachable, equally weighted works in all three languages', () => {
  const source = load('portfolio','notes','blog');
  const {build} = source.NiansiaAtlasData;
  const baseline = build('en').works;
  for (const lang of ['en','zh-TW','zh-CN']) {
    const {domains,works} = build(lang);
    const eligible = [
      ...source.NIANSIA_PROJECTS[lang].map(p=>p.id),
      ...source.NIANSIA_NOTES[lang].map(p=>p.slug),
      ...source.NIANSIA_BLOG.posts[lang].filter(p=>['paper','post'].includes(p.type)).map(p=>p.slug)
    ];
    assert.equal(works.length,eligible.length,'check the curated atlas index against public content');
    assert.deepEqual(new Set(works.map(w=>w.id)),new Set(eligible));
    for (const work of works) {
      const original = baseline.find(w=>w.id===work.id);
      assert.equal(work.domain,original.domain);
      assert.equal(work.kind,original.kind);
      assert.equal(domains.filter(d=>d.id===work.domain).length,1);
      assert.equal(work.tags.length,new Set(work.tags).size,work.id+' repeats a keyword');
      assert.ok(work.tags.length && work.tags.every(t=>typeof t==='string' && t.trim()));
      assert.ok(existsSync(path.join(root,work.href,'index.html')),work.href);
    }
    for (const domain of domains) {
      const keys = new Set(works.filter(w=>w.domain===domain.id).flatMap(w=>w.tags));
      assert.ok(works.some(w=>w.domain!==domain.id && w.tags.some(t=>keys.has(t))),domain.id+' has no shared keywords');
    }
    assert.equal(works.find(w=>w.id==='lumigrid-notes').repo,'LumiGrid');
  }
});

test('atlas tolerates missing registries and skips duplicates, private records and bad links', () => {
  const source = load();
  const {build} = source.NiansiaAtlasData;
  assert.equal(build('en').works.length,0);
  const valid = {id:'psg',name:'PSG'};
  source.NIANSIA_PROJECTS = {en:[null,valid,valid,{id:'__proto__',name:'unknown'},
    {id:'merriv',name:'draft',draft:true},{id:'zerostel',name:'hidden',anonymous:true}]};
  source.NIANSIA_NOTES = {en:[{slug:'lumigrid-notes',title:'bad',url:'https://example.com'}]};
  source.NIANSIA_BLOG = {posts:{en:'broken'}};
  const {works} = build('en');
  assert.equal(works.length,1);
  assert.equal(works[0].href,'/p/psg/');
});
