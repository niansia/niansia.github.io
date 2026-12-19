const {test, before} = require('node:test');
const assert = require('node:assert/strict');

let expandEvents, splitOccurrence;
before(async () => {
  ({expandEvents, splitOccurrence} = await import('../admin/today/recurrence.mjs'));
});

function series(date, repeat, extra = {}) {
  return {id:'r', title:'Workshop', date, endDate:date, start:'09:00', end:'10:00', allDay:false, repeat, until:'', ...extra};
}
const dates = rows => rows.map(e => e.date);

test('returns inclusive intersections, unchanged IDs and chronological order', () => {
  const input = Object.freeze([
    series('2028-02-14','none',{id:'p',start:'11:00'}),
    series('2028-02-13','none',{id:'a',endDate:'2028-02-14'}),
    series('2028-02-15','none',{id:'b'}),
    series('2028-02-14','none',{id:'s'}),
    series('2028-02-14','none',{id:'f',allDay:true}),
    series('2028-02-12','none',{id:'g'})
  ].map(Object.freeze));
  const rows = expandEvents(input,'2028-02-14','2028-02-14');
  assert.deepEqual(rows.map(e => e.id), ['a','f','s','p']);
  assert.deepEqual(rows[0], input[1]);
});

test('daily keeps local time, applies exceptions, includes until and preserves metadata', () => {
  const master = series('2028-03-11','daily',{until:'2028-03-14',skips:{'2028-03-13':true},category:'course'});
  const rows = expandEvents([master],'2028-03-12','2028-03-18');
  assert.deepEqual(dates(rows),['2028-03-12','2028-03-14']);
  assert.deepEqual(rows[1],{...master,id:'r@2028-03-14',date:'2028-03-14',endDate:'2028-03-14',series:'r',original:'2028-03-14'});
});

test('weekly finds instances starting before the query, including a tail after until', () => {
  const master = series('2028-03-08','weekly',{endDate:'2028-03-10',until:'2028-04-05'});
  const rows = expandEvents([master],'2028-03-17','2028-04-25');
  assert.deepEqual(dates(rows), ['2028-03-15','2028-03-22','2028-03-29','2028-04-05']);
  assert.equal(rows[3].endDate, '2028-04-07');
  assert.deepEqual(dates(expandEvents([master],'2028-04-07','2028-04-07')),['2028-04-05']);
  assert.deepEqual(expandEvents([master],'2028-04-08','2028-04-11'),[]);
});

test('monthly skips missing dates and resumes at the original day', () => {
  const master = series('2027-12-31','monthly',{endDate:'2028-01-01'});
  const rows = expandEvents([master],'2028-01-01','2028-05-31');
  assert.deepEqual(dates(rows), ['2027-12-31','2028-01-31','2028-03-31','2028-05-31']);
  assert.equal(rows.at(-1).endDate,'2028-06-01');
  assert.deepEqual(expandEvents([master],'2028-02-02','2028-03-30'),[]);
});

test('leap-day yearly events retain Feb 29 and bounds clamp padding', () => {
  const master = series('1904-02-29','yearly');
  assert.deepEqual(dates(expandEvents([master],'2025-01-01','2032-12-31')), ['2028-02-29','2032-02-29']);
  const old = series('1901-01-01','daily');
  assert.deepEqual(dates(expandEvents([old],'1900-12-25','1901-01-02')),['1901-01-01','1901-01-02']);
  assert.deepEqual(dates(expandEvents([old],'2099-12-31','2100-01-06')),['2099-12-31']);
});

test('split only the original date, even when the occurrence is moved', () => {
  const master = Object.freeze(series('2028-06-01','daily',{
    skips:Object.freeze({'2028-06-02':true}),until:'2028-06-05',category:'code'
  }));
  const occurrence = Object.freeze(expandEvents([master],'2028-06-03','2028-06-03')[0]);
  const edited = {...occurrence,title:'New title',date:'2028-07-01',endDate:'2028-07-01'};
  const [updated,single] = splitOccurrence(master,occurrence,edited,'moved');
  assert.deepEqual(single,series('2028-07-01','none',{id:'moved',category:'code',title:'New title'}));
  assert.deepEqual(updated.skips, {'2028-06-02':true,'2028-06-03':true});
  assert.deepEqual(dates(expandEvents([updated,single],'2028-06-01','2028-07-10')), ['2028-06-01','2028-06-04','2028-06-05','2028-07-01']);
  assert.throws(() => splitOccurrence(updated,occurrence,null));
  assert.throws(() => splitOccurrence({...master,id:'b'},occurrence,null));
  assert.throws(() => splitOccurrence(master,occurrence,edited,'r'));
});

test('single deletion creates only an exception, rejecting non-matching dates', () => {
  const master = series('2028-05-10','weekly');
  const row = expandEvents([master],'2028-05-17','2028-05-17')[0];
  const [updated,single] = splitOccurrence(master,row,null);
  assert.equal(single,null);
  assert.deepEqual(dates(expandEvents([updated],'2028-05-10','2028-05-25')),['2028-05-10','2028-05-24']);
  assert.throws(() => splitOccurrence(master,{...row,original:'2028-05-16'},null));
});

test('invalid records, query bounds and pathological expansions', () => {
  const records = [null,{},series('2028-02-30','daily'),series('2028-02-14','hourly'),
    series('2028-02-14','daily',{until:'never'}),series('2028-02-14','monthly',{endDate:'2028-02-13'})];
  assert.deepEqual(expandEvents(records,'2028-01-01','2028-12-31'),[]);
  assert.throws(() => expandEvents([], '2027-02-29','2027-03-03'),RangeError);
  assert.throws(() => expandEvents([], '2027-03-02','2027-03-01'),RangeError);
  assert.throws(() => expandEvents([series('1901-01-01','daily')],'1901-01-01','2099-12-31'),RangeError);
});
