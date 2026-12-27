// The blog's "Recently" card, on synthetic posts and pull requests. Run node --test tools/recent.test.cjs
const test=require('node:test');
const assert=require('node:assert/strict');
const {summary,subject}=require('../assets/js/recent.js');

const NOW=Date.parse('2026-12-27T15:00:00Z'); // 23:00 on the 27th in Taiwan
const post=(date,tags=[],type='post')=>({date,tags,type,title:date});
const pr=(date,repo='org/tool')=>({date,repo,url:`https://github.com/${repo}/pull/1`,title:'Fix'});
const github=(merged=[],open=[],releases=[])=>({generatedAt:'2026-12-27T14:00:00Z',releases,pulls:{merged,open}});

test('counts the last 30 Taiwan days and leaves out what is older',()=>{
  const posts=[post('2026-12-27'),post('2026-11-28'),post('2026-11-27')];
  // 16:00 UTC is already the next day in Taiwan
  const r=summary(posts,github([pr('2026-12-20T00:00:00Z'),pr('2026-11-27T16:00:00Z'),pr('2026-11-27T15:59:59Z')]),NOW);
  assert.deepEqual([r.days,r.from,r.to],[30,'2026-11-28','2026-12-27']);
  assert.equal(r.posts.length,2);
  assert.equal(r.merged.length,2);
});

test('moves with the calendar on unchanged data',()=>{
  const posts=[post('2026-12-27'),post('2026-12-20'),post('2026-12-10'),post('2026-12-01')];
  assert.equal(summary(posts,null,NOW).posts.length,4);
  assert.equal(summary(posts,null,NOW+10*864e5).posts.length,3);
});

test('widens after a quiet stretch, and stays silent only when there is nothing',()=>{
  const old=[post('2026-10-20'),post('2026-10-18'),post('2026-10-16')];
  assert.equal(summary(old,null,NOW).days,90);
  assert.equal(summary([post('2026-12-26')],null,NOW).posts.length,1);
  assert.equal(summary([],null,NOW),null);
  assert.equal(summary([post('2024-01-01')],github(),NOW),null);
});

test('monthly updates and answered questions are not counted as posts',()=>{
  const r=summary([post('2026-12-27',[],'now'),post('2026-12-26',[],'qa'),post('2026-12-25',[],'paper'),post('2026-12-24',[],'note')],null,NOW);
  assert.deepEqual(r.posts.map(p=>p.type),['paper','note']);
});

test('groups posts by their first specific tag and repositories by the name the posts use',()=>{
  assert.equal(subject(post('',['Open source','vLLM'])),'vLLM');
  assert.equal(subject(post('',['開源貢獻'])),'');
  assert.equal(subject({}),'');
  const posts=[post('2026-12-27',['Taiwan Exam']),post('2026-12-26',['open source','vLLM']),post('2026-12-25',['open source','vLLM'])];
  const r=summary(posts,github([pr('2026-12-20T00:00:00Z','vllm-project/vllm'),pr('2026-12-19T00:00:00Z','vllm-project/vllm'),pr('2026-12-22T00:00:00Z','other/thing')],
    [pr('2026-10-01T00:00:00Z','other/thing')]),NOW);
  assert.deepEqual(r.topics.map(g=>[g.name,g.rows.length]),[['vLLM',2],['Taiwan Exam',1]]);
  assert.deepEqual(r.repos.map(g=>[g.name,g.rows.length]),[['vLLM',2],['thing',1]]);
  assert.deepEqual(r.reviewing.map(g=>g.name),['thing']); // open work counts whatever its age
  const shipped=summary(posts,github([],[],[{repo:'taiwan-exam',tag:'v2',date:'2026-12-27T00:00:00Z'},{repo:'old',tag:'v1',date:'2026-09-01T00:00:00Z'}]),NOW);
  assert.deepEqual(shipped.releases.map(x=>[x.name,x.tag]),[['Taiwan Exam','v2']]);
});

test('works before GitHub data arrives and with a snapshot from before pull requests were recorded',()=>{
  const posts=[post('2026-12-27'),post('2026-12-26'),post('2026-12-25')];
  for(const activity of [undefined,{generatedAt:'2026-12-17T00:00:00Z',releases:[]}]) {
    const r=summary(posts,activity,NOW);
    assert.equal(r.posts.length,3);
    assert.deepEqual([r.merged,r.open,r.releases],[[],[],[]]);
  }
});

test('the published feeds produce the same totals in every language',()=>{
  global.window={};
  require('../assets/js/blog-data.js');
  const feeds=global.window.NIANSIA_BLOG.posts;
  delete global.window;
  const newest=Object.values(feeds).flat().map(p=>p.date).sort().at(-1);
  const counts=Object.values(feeds).map(posts=>{
    const r=summary(posts,null,Date.parse(newest+'T04:00:00Z'));
    return [r.days,r.posts.length,r.topics.map(g=>g.rows.length).join()];
  });
  assert.equal(counts.length,3);
  assert.deepEqual(counts[1],counts[0]);
  assert.deepEqual(counts[2],counts[0]);
});
