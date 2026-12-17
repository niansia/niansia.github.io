// Run with node --test tools/festivals.test.cjs
const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../assets/js/festivals.js'), 'utf8');
const noon = key => new Date(key + 'T12:00:00+08:00');

function calendar({query='', intl=Intl, blocked=false}={}) {
  const location = new URL('https://niansia.com/zh-tw/' + query);
  const session = new Map();
  const history = {state:{page:2}, replaceState(state, _, url) { this.state = state; location.href = url; }};
  const sessionStorage = {
    getItem(key) { return session.get(key); },
    setItem(key,value) { session.set(key,value); },
    removeItem(key) { session.delete(key); }
  };
  const load = () => {
    const window = {};
    vm.runInNewContext(source, {window, Intl:intl, URL, URLSearchParams, location, history, sessionStorage:blocked ? null : sessionStorage});
    return window.NIANSIA_FESTIVAL;
  };
  return {F:load(),load,location,history};
}

test('Taipei midnight rolls over to New Year, including a compensatory Friday', () => {
  const {F}=calendar();
  for (let y=2024; y<=2035; y++) {
    const before = new Date(y + '-12-31T15:59:59.999Z');
    const after = new Date(+before+1);
    assert.equal(F.active(noon(y+'-12-30')),null);
    assert.equal(F.keyOf(before),y+'-12-31');
    assert.equal(F.msToMidnight(before),1);
    assert.equal(F.active(before).primary.id,'nye');
    assert.equal(F.active(after).primary.id,'newyear');
    assert.equal(F.keyOf(after),(y+1)+'-01-01');
    assert.equal(F.msToMidnight(after),86400000);
  }
});

test('every theme has a real date, localized text and visual metadata', () => {
  const {F}=calendar();
  const byDate = {
    '01-01':'newyear','02-04':'lunarnewyear','02-14':'valentine','02-20':'lantern',
    '02-28':'peace','04-04':'children','05-01':'labor','06-09':'dragonboat',
    '08-08':'qixi','09-15':'midautumn','09-28':'teachers','10-10':'national',
    '10-25':'retrocession','10-31':'halloween','12-25':'christmas','12-31':'nye'
  };
  assert.deepEqual(new Set(F.list.map(f=>f.id)),new Set(Object.values(byDate)));
  for (const [key,id] of Object.entries(byDate)) {
    const f = F.active(noon('2027-'+key)).primary;
    assert.equal(f.id,id);
    assert.ok(f.accessory && f.particle && f.motifs.length);
    for (const language of ['en','zh-TW','zh-CN']) assert.ok(f.name[language] && f.line[language]);
  }
});

test('Halloween and Christmas switch on and off at the Taipei boundaries', () => {
  const {F}=calendar();
  const at = iso => F.active(new Date(iso))?.primary.id;
  assert.equal(at('2026-10-30T15:59:59Z'),undefined);
  assert.equal(at('2026-10-30T16:00:00Z'),'halloween');
  assert.equal(at('2026-10-31T16:00:00Z'),undefined);
  assert.equal(at('2026-12-23T15:59:59Z'),undefined);
  assert.equal(at('2026-12-23T16:00:00Z'),'christmas');
  assert.equal(at('2026-12-27T15:59:59Z'),'christmas');
  assert.equal(at('2026-12-27T16:00:00Z'),undefined);
});

test('an actual holiday takes priority during a shared long weekend', () => {
  const {F}=calendar();
  assert.equal(F.active(noon('2026-02-14')).primary.id,'valentine');
  assert.equal(F.active(noon('2026-02-15')).primary.id,'lunarnewyear');
  assert.equal(F.active(noon('2026-09-25')).ids.join(','),'midautumn,teachers');
  assert.equal(F.active(noon('2026-09-28')).ids.join(','),'teachers,midautumn');
  assert.equal(F.active(noon('2026-09-29')),null);
});

test('substitute days follow multi-day holidays and upcoming does not duplicate New Year', () => {
  const {F}=calendar();
  const rows = F.upcoming(noon('2026-01-01'),40);
  const span = (id,y) => rows.filter(r=>r.festival.id===id && r.start.startsWith(y)).map(r=>r.start+'~'+r.end).join();
  assert.equal(span('lunarnewyear','2026'),'2026-02-14~2026-02-22');
  assert.equal(span('lunarnewyear','2027'),'2027-02-04~2027-02-10');
  assert.equal(span('children','2027'),'2027-04-03~2027-04-06');
  assert.equal(F.upcoming(noon('2027-12-30'),2).map(r=>r.festival.id).join(','),'nye,newyear');
});

test('lunar dates stay correct without ICU, with no false Gregorian fallback', () => {
  const fallback = {DateTimeFormat:class { resolvedOptions(){return {calendar:'gregory'};} }};
  for(const intl of [null,fallback]) {
    const {F}=calendar({intl});
    assert.equal(F.active(noon('2027-02-20')).primary.id,'lantern');
    assert.equal(F.active(noon('2027-02-21')),null);
    assert.equal(F.active(noon('2045-01-01')).ids.join(','),'newyear');
    assert.equal(F.active(noon('2045-12-24')).primary.id,'christmas');
  }
});

test('preview links show the upcoming celebration dates, even across years', () => {
  const {F}=calendar({query:'?festival=christmas'});
  const today=noon('2026-12-17');
  assert.equal(F.active(today).start,'2026-12-24');
  assert.equal(F.active(today).end,'2026-12-27');
  F.force('nye');
  assert.equal(F.active(today).start,'2026-12-31');
  F.force('newyear');
  assert.equal(F.active(today).start,'2027-01-01');
  F.force('halloween');
  assert.equal(F.active(today).start,'2027-10-31');
  F.force('auto');
  assert.equal(F.active(today),null);
});

test('a manual change can leave a preview link without losing navigation state', () => {
  const {F,load,location,history}=calendar({query:'?festival=halloween&lang=zh#about'});
  const day=noon('2026-12-25');
  assert.equal(F.active(day).primary.id,'halloween');
  F.force('nye');
  assert.equal(load().active(day).primary.id,'nye');
  assert.equal(location.href,'https://niansia.com/zh-tw/?lang=zh#about');
  assert.deepEqual(history.state,{page:2});
  F.force('off');
  assert.equal(load().active(day),null);
  F.force('auto');
  assert.equal(load().active(day).primary.id,'christmas');
  const blocked=calendar({blocked:true}).F;
  blocked.force('nye');
  assert.equal(blocked.active(day).primary.id,'nye');
  blocked.force('');
  assert.equal(blocked.active(day).primary.id,'christmas');
});
