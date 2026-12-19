// The same JSON/revision shape the private editor submits to plannerV1.
// Everything runs locally against synthetic rows, including re-import and conflicts.
const {test, before} = require('node:test');
const assert = require('node:assert/strict');

let readRows, changeSet, importSet, importPlan, exportCalendar, importCalendar, expandEvents, shared;
before(async () => {
  ({readRows, changeSet, importSet, importPlan} = await import('../admin/today/data.mjs'));
  ({exportCalendar, importCalendar} = await import('../admin/today/ical.mjs'));
  ({expandEvents} = await import('../admin/today/recurrence.mjs'));
  shared = await import('../admin/today/shared.mjs');
});

const entry = Object.freeze({
  title:'測試行程', date:'2084-02-28', endDate:'2084-02-28', start:'10:00', end:'11:00',
  allDay:false, done:false, registered:false, deadline:true, category:'code', project:'test/sample',
  location:'A', notes:'甲\n乙', repeat:'none', until:''
});
const series = Object.freeze({...entry, repeat:'daily', until:'2084-03-02'});
const rowsOf = (...items) => readRows(importSet(items)).records;
const dates = records => expandEvents(records,'2084-02-25','2084-03-04').map(e => e.date);

test('new rows normalize editor fields, use generated IDs, and keep calendar metadata out of JSON', () => {
  const changes = changeSet([], {...entry, title:' 測試行程 ', notes:'甲\n乙 ', location:' A ',
    project:' test/sample ', series:'ignored', original:'ignored', id:'ignored', revision:45, extra:1});
  assert.equal(Object.entries(changes).length,1);
  const [[id,row]] = Object.entries(changes);
  assert.match(id,/^[a-zA-Z0-9_-]{12,80}$/);
  assert.equal(row.revision,1);
  assert.deepEqual(JSON.parse(row.payload),entry);
  assert.deepEqual(readRows(changes), {records:[{...entry, id, revision:1}], damaged:0});
  for (const kind of Object.keys(shared.categories)) {
    const [saved] = rowsOf({...entry, category:kind, registered:kind === 'exam'});
    assert.equal(saved.category,kind);
    assert.equal(saved.registered,kind === 'exam');
    assert.equal(shared.category(kind).label,shared.categories[kind][0]);
  }
  assert.deepEqual(shared.category('constructor'),shared.category('task'));
});

test('strict date/time, recurrence, text and range validation prevents invalid writes or imports', () => {
  for (const bad of [
    {date:'2083-02-29'}, {date:'2084-02-30'}, {date:'2084-2-28'},
    {endDate:'2084-02-27'}, {endDate:'2100-01-01'}, {start:'24:00'}, {start:'09:60'},
    {end:'10:00'}, {end:'09:59'}, {end:'11:00:01'}, {title:' \n '}, {title:'x'.repeat(161)},
    {location:'x'.repeat(241)}, {notes:'x'.repeat(4001)}, {project:'x'.repeat(241)},
    {category:'__proto__'}, {category:'unknown'}, {repeat:'hourly'},
    {repeat:'daily',until:'2084-02-27'}, {repeat:'monthly',until:'2085-02-29'},
    {repeat:'weekly',skips:{'2084-02-30':true}}, {repeat:'daily',skips:{'2084-02-29':1}}
  ]) {
    const value = {...entry,...bad};
    assert.throws(()=>changeSet([],value));
    assert.throws(()=>importPlan([],[value]));
  }
  const [boundary] = rowsOf({...entry, notes:'界'.repeat(4000), title:'x'.repeat(160),
    location:'x'.repeat(240), project:'x'.repeat(240), start:'23:59', end:'00:00', endDate:'2084-02-29'});
  assert.equal(boundary.end,'00:00');
  assert.equal(boundary.notes.length,4000);
});

test('damaged records do not mask valid records and tombstones are omitted', () => {
  const row = {revision:1, payload:JSON.stringify(entry)};
  const input = {
    valid_item_001:row, deleted_item_001:{revision:2,payload:''}, bad_id:row,
    invalid_revision:{...row,revision:0}, floating_number:{...row,revision:2.1},
    invalid_json:{revision:1,payload:'{'}, invalid_event:{revision:1,payload:'null'}
  };
  assert.deepEqual(readRows(input), {
    records:[{...entry,id:'valid_item_001',revision:1}], damaged:5
  });
});

test('editing and deleting advance revisions, stale and absent originals are refused', () => {
  const [original] = rowsOf(entry);
  const updates = changeSet([original],{done:true},original,'one');
  const [edited] = readRows(updates).records;
  assert.deepEqual(edited,{...original,done:true,revision:2});
  assert.throws(()=>changeSet([edited],entry,original,'one'));
  assert.throws(()=>changeSet([edited],null,original,'one'));
  assert.throws(()=>changeSet([],entry,edited,'one'));
  const removed = changeSet([edited],null,edited,'one');
  assert.deepEqual(removed,{[original.id]:{payload:'',revision:3}});
  assert.deepEqual(readRows(removed),{records:[],damaged:0});
});

test('moving one occurrence atomically writes its exception and a fresh standalone record', () => {
  const [root] = rowsOf(series);
  const [one] = expandEvents([root],'2084-02-29','2084-02-29');
  const draft = {...shared.move(one,'2084-03-03','23:45'),repeat:'none',until:'', done:true};
  const patch = changeSet([root],draft,one,'one');
  assert.equal(Object.keys(patch).length,2);
  assert.equal(patch[root.id].revision,2);
  assert.deepEqual(JSON.parse(patch[root.id].payload).skips,{'2084-02-29':true});
  const {records,damaged} = readRows(patch);
  assert.equal(damaged,0);
  const moved = records.find(e => e.id !== root.id);
  assert.deepEqual(moved,{...entry, id:moved.id, date:'2084-03-03', endDate:'2084-03-04',
    start:'23:45', end:'00:45', done:true, revision:1});
  assert.deepEqual(dates(records), ['2084-02-28','2084-03-01','2084-03-02','2084-03-03']);
  assert.throws(()=>changeSet(records,null,one,'one'));
  assert.throws(()=>changeSet([root],draft,{...one,original:'2084-03-09'},'one'));
});

test('delete one day, edit the remaining series, then delete the whole series', () => {
  const [root] = rowsOf(series);
  const [one] = expandEvents([root],'2084-02-29','2084-02-29');
  const patch = changeSet([root],null,one,'one');
  assert.deepEqual(Object.keys(patch),[root.id]);
  const {records} = readRows(patch);
  assert.deepEqual(dates(records), ['2084-02-28','2084-03-01','2084-03-02']);
  const next = expandEvents(records,'2084-03-01','2084-03-01')[0];
  const after = readRows(changeSet(records,{...series,title:'新標題'},next,'series')).records;
  assert.equal(after[0].title,'新標題');
  assert.equal(after[0].revision,3);
  assert.deepEqual(after[0].skips,{'2084-02-29':true});
  assert.deepEqual(dates(after),dates(records));
  const [remaining] = expandEvents(after,'2084-03-01','2084-03-02');
  const removed = changeSet(after,null,remaining,'series');
  assert.deepEqual(removed,{[root.id]:{payload:'',revision:4}});
});

test('Google-style ICS imports, exceptions and repeated imports match storage and generated occurrences', () => {
  const source = [
    {...series,category:'course',project:'',skips:{'2084-02-29':true}},
    {...entry,category:'exam',registered:true,allDay:true,start:'00:00',end:'23:59',
      project:'',date:'2084-03-03',endDate:'2084-03-04'}
  ];
  const parsed = importCalendar(exportCalendar(rowsOf(...source)));
  assert.equal(parsed.skipped,0);
  const plan = importPlan([],parsed.events.concat(parsed.events));
  assert.equal(plan.duplicates,2);
  assert.deepEqual(plan.additions,source);
  const {records,damaged} = readRows(importSet(plan.additions));
  assert.equal(damaged,0);
  assert.deepEqual(dates(records),['2084-02-28','2084-03-01','2084-03-02','2084-03-03']);
  assert.deepEqual(importPlan(records,parsed.events),{duplicates:2,additions:[]});
  const rescheduled = {...parsed.events[0],start:'10:15'};
  assert.equal(importPlan(records,[rescheduled]).additions.length,1);
  const allDay = {...parsed.events[1],start:'09:00',end:'10:00'};
  assert.equal(importPlan(records,[allDay]).duplicates,1);
});

test('bulk import refuses a payload over the byte budget even when each entry is valid', () => {
  const item = {...entry,notes:'界'.repeat(4000)};
  assert.throws(()=>importSet(Array(501).fill(item)));
});

test('Taipei midnight, leap days, date shifting and elapsed minutes are independent of the host time zone', () => {
  const {taipei,shift,distance,minutes,hhmm,weekday,monthDay} = shared;
  assert.deepEqual(taipei(new Date('2084-02-28T15:59:59Z')),{date:'2084-02-28',time:'23:59'});
  assert.deepEqual(taipei(new Date('2084-02-28T16:00:00Z')),{date:'2084-02-29',time:'00:00'});
  assert.equal(shift('2084-03-01',-1),'2084-02-29');
  assert.equal(distance('2084-02-28','2084-03-01'),2);
  assert.equal(weekday(entry.date),'日一二三四五六'[new Date(entry.date).getUTCDay()]);
  assert.equal(monthDay(entry.date),'2 月 28 日');
  for (let n=0; n<1440; n++) assert.equal(minutes(hhmm(n)),n);
  assert.equal(hhmm(1456),'00:16');
});

test('timed movement preserves duration and excludes a midnight end; all-day movement keeps inclusive spans', () => {
  const {move, inDay} = shared;
  const shifted = move(entry,'2084-02-29','23:00');
  assert.deepEqual(shifted,{...entry, date:'2084-02-29',endDate:'2084-03-01',start:'23:00',end:'00:00'});
  assert.ok(inDay(shifted,'2084-02-29'));
  assert.ok(!inDay(shifted,'2084-03-01'));
  const later = move(shifted, '2084-02-29', '23:01');
  assert.ok(inDay(later,'2084-03-01'));
  assert.equal(later.end,'00:01');
  assert.deepEqual(move(later,entry.date,entry.start),entry);
  const allDay = {...entry, allDay:true, start:'00:00',end:'23:59',endDate:'2084-03-01'};
  const next = move(allDay,'2084-03-01','03:45');
  assert.equal(next.endDate,'2084-03-03');
  assert.equal(next.start,'00:00');
  assert.ok(inDay(next,'2084-03-03'));
  assert.ok(!inDay(next,'2084-03-04'));
});

test('day sorting and countdown keep the nearest remaining deadline in each series', () => {
  const items = rowsOf(series,
    {...entry, title:'全天', allDay:true, start:'00:00',end:'23:59'},
    {...entry, title:'一般', deadline:false},
    {...entry, title:'結束', done:true},
    {...entry, title:'先前', date:'2084-02-27',endDate:'2084-02-27'});
  const rows = expandEvents(items,'2084-02-27','2084-03-02').sort(shared.order);
  assert.equal(rows.filter(e => e.date===entry.date)[0].allDay,true);
  const deadlines = shared.upcoming(rows,entry.date);
  assert.deepEqual(deadlines.map(e=>e.title), [entry.title,'全天']);
  assert.deepEqual(shared.upcoming(rows,'2084-02-29').map(e=>e.date), ['2084-02-29']);
});

test('reject coercible values and control characters without writing unreadable records', () => {
  for (const fields of [
    {allDay:'false',end:'09:00'}, {done:1}, {registered:'true'}, {deadline:[]},
    {category:['task']}, {until:0}, {title:'a\u0000b'}, {notes:'\u007f'},
    {project:'test\u001fproject'}, {location:null}, {repeat:'daily',skips:[]}
  ]) {
    const candidate = {...entry,...fields};
    assert.throws(()=>changeSet([],candidate));
    assert.throws(()=>importPlan([],[candidate]));
  }
  assert.throws(()=>changeSet([],null));
  assert.throws(()=>changeSet([],undefined));
  assert.throws(()=>importSet([null]));
  assert.deepEqual(readRows(null),{records:[],damaged:0});
  assert.deepEqual(readRows([null]),{records:[],damaged:1});
  const valid = importSet([entry]);
  const broken = {
    missing_value:null,
    wrong_payload:{revision:1,payload:[JSON.stringify(entry)]},
    oversized_row:{revision:1,payload:' '.repeat(32000)+JSON.stringify(entry)}
  };
  assert.deepEqual(readRows({...broken,...valid}),{records:readRows(valid).records,damaged:3});
});

test('matching titles and times alone do not erase distinct meetings and recurrence rules', () => {
  const initial = {...series,skips:{'2084-02-29':true,'2084-03-01':true}};
  const existing = rowsOf(initial);
  const alternate = [
    {location:'B'}, {notes:'另一組議程'}, {project:'test/other'}, {category:'meeting'},
    {done:true}, {deadline:false}, {registered:true}, {until:'2084-03-05'},
    {skips:{'2084-03-01':true}}
  ].map(fields=>({...initial,...fields}));
  const reverse = {...initial,skips:{'2084-03-01':true,'2084-02-29':true}};
  const plan = importPlan(existing,[reverse,...alternate,...alternate]);
  assert.equal(plan.duplicates,1+alternate.length);
  assert.deepEqual(plan.additions,alternate);
});

test('editor metadata, status, project and title survive a complete storage to file to storage round trip', () => {
  const initial = {...entry,title:'測試會議, 記錄; α',done:true,project:'test/name,part;二'};
  const state = rowsOf(initial,{...entry, title:'報名測試',category:'exam',registered:true,project:''});
  const parsed = importCalendar(exportCalendar(state));
  assert.equal(parsed.skipped,0);
  const plan = importPlan([],parsed.events);
  const copies = rowsOf(...plan.additions);
  assert.deepEqual(copies.map(({id,revision,...e})=>e),state.map(({id,revision,...e})=>e));
  assert.equal(importPlan(state,parsed.events).duplicates,2);
});

test('progress is optional, typed, synchronized with completion and preserved in private imports', () => {
  const [legacy] = rowsOf(entry);
  assert.ok(!Object.hasOwn(legacy,'progress'));
  for (const category of ['research','paper','code']) {
    const [item] = rowsOf({...entry,category,progress:35});
    const [done] = readRows(changeSet([item], {...item,done:true}, item,'one')).records;
    assert.equal(done.progress,100);
    assert.equal(done.done,true);
    const [open] = readRows(changeSet([done],{done:false},done,'one')).records;
    assert.equal(open.progress,0);
    assert.equal(open.done,false);
    const [edited] = readRows(changeSet([done],{progress:76,done:false},done,'one')).records;
    assert.equal(edited.progress,76);
    const [cleared] = readRows(changeSet([edited],{progress:undefined},edited,'one')).records;
    assert.ok(!Object.hasOwn(cleared,'progress'));
    const [meeting] = readRows(changeSet([item],{category:'meeting'},item,'one')).records;
    assert.ok(!Object.hasOwn(meeting,'progress'));
    assert.equal(importPlan([item],[{...item,progress:34}]).duplicates,0);
    const {events,skipped} = importCalendar(exportCalendar([item,done,open]));
    assert.equal(skipped,0);
    assert.deepEqual(events.map(e=>[e.progress,e.done]),[[35,false],[100,true],[0,false]]);
  }
  for (const progress of [-1,101,34.5,'50',null,NaN]) {
    assert.throws(()=>changeSet([],{...entry,progress}));
    assert.throws(()=>exportCalendar([{...entry,progress}]));
  }
});

test('checking off a single occurrence updates only its percentage', () => {
  const [root] = rowsOf({...series,progress:44});
  const [one] = expandEvents([root],'2084-02-29','2084-02-29');
  const {records} = readRows(changeSet([root],{...one,done:true},one,'one'));
  const events = expandEvents(records,'2084-02-28','2084-03-01');
  assert.deepEqual(events.map(e=>[e.progress,e.done]),[[44,false],[100,true],[44,false]]);
});
