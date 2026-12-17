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
  const source = load('portfolio','notes','blog','publications');
  const {build} = source.NiansiaAtlasData;
  const baseline = build('en').works;
  for (const lang of ['en','zh-TW','zh-CN']) {
    const {domains,works} = build(lang);
    const visible = p => !p.draft && !p.anonymous && !p.private && !p.hidden && !p.unlisted && !p.unpublished &&
      p.public!==false && p.published!==false && (!p.visibility || p.visibility==='public');
    const eligible = [
      ...source.NIANSIA_PROJECTS[lang].filter(visible).map(p=>p.id),
      ...source.NIANSIA_NOTES[lang].filter(visible).map(p=>p.slug),
      ...source.NIANSIA_BLOG.posts[lang].filter(visible).filter(p=>['paper','post'].includes(p.type)).map(p=>p.slug),
      ...source.NIANSIA_PUBS.papers.filter(visible).filter(p=>['published','accepted','preprint'].includes(p.status)).map(p=>p.id)
    ];
    assert.equal(works.length,eligible.length,'check the generated atlas against public content');
    assert.deepEqual(new Set(works.map(w=>w.id)),new Set(eligible));
    for (const work of works) {
      const original = baseline.find(w=>w.id===work.id && w.kind===work.kind);
      assert.ok(original,'Missing English feed entry for '+work.id);
      assert.equal(work.domain,original.domain);
      assert.equal(work.kind,original.kind);
      assert.equal(domains.filter(d=>d.id===work.domain).length,1);
      assert.equal(work.tags.length,new Set(work.tags).size,work.id+' repeats a keyword');
      assert.ok(work.tags.length && work.tags.every(t=>typeof t==='string' && t.trim()));
      if(work.href.startsWith('https://')) assert.equal(new URL(work.href).protocol,'https:');
      else if(work.href.endsWith('#papers')) assert.ok(existsSync(path.join(root,work.href.split('#')[0],'index.qmd')));
      else assert.ok(existsSync(path.join(root,work.href,'index.html')),work.href);
    }
    assert.equal(works.length,new Set(works.map(w=>w.kind+'/'+w.id)).size);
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

test('new collections, untagged entries, synonyms, edits and removal require no manual index', () => {
  const source=load();
  const all=()=>source.NiansiaAtlasData.build('en').works;
  const project={id:'nebula',name:'NebulaKit',category:'Computer vision',url:'https://github.com/niansia/nebula'};
  const note={slug:'nebula',title:'NebulaKit on WebGPU',url:'/notes/en/nebula/',tags:['  Relighting  ','Relighting','C++','C#']};
  const post={slug:'other',type:'paper',title:'A new idea',paper:'VLMs for the future',tags:['VLM','vision-language models','relighting'],url:'/blog/en/other/'};
  source.NIANSIA_PROJECTS={en:[project,project]};
  source.NIANSIA_NOTES={en:[note]};
  source.NIANSIA_BLOG={posts:{en:[post]}};
  const [p,n,r]=all();
  assert.equal(all().length,3);
  assert.equal(p.domain,'vision');
  assert.equal(n.domain,p.domain);
  assert.equal(n.repo,'nebula');
  assert.equal(r.kind,'reading');
  assert.equal(r.domain,'multimodal');
  assert.deepEqual([...n.tags].sort(),['C#','C++','NebulaKit','Relighting','WebGPU']);
  assert.deepEqual([...r.tags],['VLM','Relighting']);
  post.tags=['Privacy','Zero Knowledge'];
  post.paper='Adversarial robustness';
  assert.equal(all()[2].domain,'safety');
  assert.ok(!all()[2].tags.includes('Relighting'));
  source.NIANSIA_PROJECTS.en=[];
  assert.equal(all().length,2);
  assert.equal(all()[0].repo,undefined);
  source.NIANSIA_BLOG.posts.en[0].draft=true;
  assert.equal(all().length,1);
});

test('new papers respect release status, localization and safe link fallbacks', () => {
  const source=load();
  const pub={id:'focus',status:'published',title:{en:'A new paper','zh-TW':'新論文'},abstract:'Low-light image enhancement',page:true,topics:['Night photography']};
  source.NIANSIA_PUBS={papers:[
    pub, {...pub,id:'pre',page:false,status:'preprint',links:{arxiv:'https://arxiv.org/abs/example'}},
    {...pub,id:'yes',status:'accepted',page:false,links:{paper:'javascript:alert(1)'}},
    ...['under-review','in-prep','retracted',undefined].map((status,i)=>({...pub,id:'status'+i,status})),
    ...[{anonymous:true},{draft:true},{hidden:true},{visibility:'private'},{unlisted:true},{published:false},{private:true}]
      .map((flags,i)=>({...pub,id:'hidden'+i,...flags})),
    {...pub,id:'../danger'}
  ]};
  const {works}=source.NiansiaAtlasData.build('zh-TW');
  assert.deepEqual(Array.from(works,w=>w.href),['/paper/focus/zh-tw/','https://arxiv.org/abs/example','/zh-tw/#papers']);
  assert.equal(works[0].title,'新論文');
  assert.ok(works.every(w=>w.kind==='publication' && w.domain==='vision' && w.tags.includes('Night photography')));
});

test('a Taiwanese original with no English translation is counted once, logs and Q&A stay out', () => {
  const source=load();
  const entry={type:'post',slug:'new-work',title:'新技術分享',lang:'zh-TW',url:'/blog/zh-tw/new-work/',description:'多模態視覺語言模型的推論效率',tags:[]};
  source.NIANSIA_BLOG={posts:{en:[entry,entry,...['now','qa'].map(type=>({...entry,slug:type,type,url:'/blog/zh-tw/'+type+'/'}))]}};
  const {works}=source.NiansiaAtlasData.build('en');
  assert.equal(works.length,1);
  assert.equal(works[0].href,entry.url);
  assert.equal(works[0].domain,'multimodal');
  assert.ok(works[0].tags.includes('VLM'));
});
