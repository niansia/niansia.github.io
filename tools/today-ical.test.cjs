// Synthetic dates only. No calendar, clock or network credentials are required.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const api = import('../admin/today/ical.mjs');

const event = {
  title: '測試,行程;可還原\\n', date: '2084-06-15', endDate: '2084-06-15',
  start: '03:30', end: '05:00', allDay: false, location: '室內 A\\B', notes: '第一行\n第二行',
  category: 'research', done: false, registered: true, deadline: true,
  repeat: 'monthly', until: '2084-09-15'
};
const wrap = (...rows) => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'METHOD:PUBLISH',
  ...rows.map(row => ['BEGIN:VEVENT','SUMMARY:Sample',row,'END:VEVENT'].join('\n')), 'END:VCALENDAR'].join('\n');
const timed = 'DTSTART:20840615T170000Z\nDTEND:20840615T183000Z';
const day = 'DTSTART;VALUE=DATE:20840615';

test('iCalendar round-trip keeps local dates, private flags, escaped characters and UTF-8 folding', async () => {
  const {importCalendar, exportCalendar} = await api;
  const records = [
    {...event, title: '海🌊，'.repeat(31) + event.title, notes: event.notes + '。'.repeat(91)},
    {...event, start:'00:00', end:'23:59', endDate:'2084-06-17', allDay:true, repeat:'yearly'},
    {...event, done:true, registered:false, deadline:false, repeat:'none', until:'', category:'code'}
  ];
  const file = exportCalendar(records);
  assert.match(file, /DTEND;VALUE=DATE:20840618\r\n/);
  assert.match(file, /DTSTART;TZID=Asia\/Taipei:20840615T033000/);
  assert.match(file, /RRULE:FREQ=MONTHLY;UNTIL=20840915T155959Z/);
  assert.equal((file.match(/CLASS:PRIVATE\r\n/g) || []).length, records.length);
  assert.ok(file.endsWith('END:VCALENDAR\r\n'));
  for (const line of file.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75);
  assert.deepEqual(importCalendar(file), {events:records, skipped:0});
});

test('UTC rolls forward into Taipei and a date-only end is exclusive', async () => {
  const {importCalendar} = await api;
  const file = '\ufeff' + wrap(timed, day, day + '\nDTEND;VALUE=DATE:20840618',
    'DTSTART;TZID="Asia/Taipei":20840615T233000\nDTEND;TZID=Asia/Taipei:20840616T001500');
  const {events,skipped} = importCalendar(file);
  assert.equal(skipped,0);
  assert.deepEqual(events.map(e=>[e.date,e.endDate,e.start,e.end,e.allDay]), [
    ['2084-06-16','2084-06-16','01:00','02:30',false],
    ['2084-06-15','2084-06-15','00:00','23:59',true],
    ['2084-06-15','2084-06-17','00:00','23:59',true],
    ['2084-06-15','2084-06-16','23:30','00:15',false]
  ]);
});

test('simple recurrences map inclusively, including UNTIL just before a scheduled time', async () => {
  const {importCalendar} = await api;
  const dow = ['SU','MO','TU','WE','TH','FR','SA'][new Date('2084-06-15T00:00Z').getUTCDay()];
  const {events,skipped} = importCalendar(wrap(
    day + '\nRRULE:FREQ=WEEKLY;INTERVAL=1;WKST=MO;BYDAY=' + dow + ';UNTIL=20840830',
    timed + '\nRRULE:FREQ=DAILY;UNTIL=20840619T165959Z',
    timed + '\nRRULE:FREQ=DAILY;UNTIL=20840619T170000Z',
    day + '\nRRULE:FREQ=MONTHLY',
    day + '\nRRULE:FREQ=YEARLY;UNTIL=20860615'));
  assert.equal(skipped,0);
  assert.deepEqual(events.map(e=>[e.repeat,e.until]),[
    ['weekly','2084-08-30'],['daily','2084-06-19'],['daily','2084-06-20'],['monthly',''],['yearly','2086-06-15']
  ]);
});

test('single occurrence exclusions survive export and re-import without restoring skipped days', async () => {
  const {importCalendar, exportCalendar} = await api;
  const skips = {'2084-07-15':true, '2084-08-15':true};
  const records = [{...event, skips},{...event,allDay:true,start:'00:00',end:'23:59',skips}];
  const file = exportCalendar(records);
  assert.deepEqual(importCalendar(file),{events:records,skipped:0});
  const {events} = importCalendar(wrap(timed+'\nRRULE:FREQ=DAILY\nEXDATE:20840616T170000Z\nEXDATE:20840617T170000Z'));
  assert.deepEqual(events[0].skips, {'2084-06-17':true,'2084-06-18':true});
});

test('unsupported recurrence or zones, detached and cancelled items cannot become extra events', async () => {
  const {importCalendar} = await api;
  const bad = [
    'DTSTART;TZID=Pacific/Honolulu:20840615T120000\nDTEND;TZID=Pacific/Honolulu:20840615T130000',
    day + '\nRRULE:FREQ=WEEKLY;BYDAY=MO,WE',
    day + '\nRRULE:FREQ=MONTHLY;BYSETPOS=-1',
    day + '\nRRULE:FREQ=DAILY;COUNT=2',
    day + '\nRRULE:FREQ=WEEKLY;INTERVAL=2',
    day + '\nRRULE:FREQ=DAILY;UNTIL=20840610',
    timed + '\nRRULE:FREQ=DAILY\nEXDATE;VALUE=DATE:20840620',
    day + '\nRDATE;VALUE=DATE:20840617',
    day + '\nUID:one\nRRULE:FREQ=DAILY',
    day + '\nUID:one\nRECURRENCE-ID;VALUE=DATE:20840619',
    day + '\nSTATUS:CANCELLED',
    timed + '\nRRULE:FREQ=MONTHLY',
    timed.replace('T170000','T170001'),
    day + '\nDURATION:P2D'
  ];
  const {events, skipped} = importCalendar(wrap(...bad, timed));
  assert.equal(skipped, bad.length);
  assert.equal(events.length, 1);
});

test('no alarm, attendee, link, organizer, external attachment or embedded markup is executed or re-exported', async () => {
  const {importCalendar, exportCalendar} = await api;
  const extras = [day, 'ATTENDEE:mailto:unused@example.invalid', 'ORGANIZER:mailto:unused@example.invalid',
    'URL:https://example.invalid/', 'ATTACH:https://example.invalid/audio', 'X-ALT-DESC;FMTTYPE=text/html:<b>note</b>',
    'LOCATION;ALTREP="https://example.invalid/":Room', 'DESCRIPTION:ab\n cd\n\tef',
    'BEGIN:VALARM','ACTION:AUDIO','DESCRIPTION:Noise','END:VALARM'];
  const {events,skipped} = importCalendar(wrap(extras.join('\n')));
  assert.equal(skipped,0);
  assert.equal(events[0].notes,'abcdef');
  assert.equal(events[0].location,'Room');
  const file = exportCalendar([...events,{...event,title:'test\r\nATTENDEE:mailto:x',notes:'\nBEGIN:VALARM\nACTION:DISPLAY'}]);
  assert.doesNotMatch(file,/\r\n(?:ATTENDEE|ORGANIZER|URL|ATTACH|ACTION|BEGIN:VALARM)|example\.invalid|<b>/i);
  assert.equal(importCalendar(file).events.length,2);
});

test('bad dates are skipped; malformed envelopes, injected date fields, and oversized input are rejected', async () => {
  const {importCalendar,exportCalendar} = await api;
  assert.equal(importCalendar(wrap(day.replace('0615','0230'),day+'\nDTEND;VALUE=DATE:20840614',
    timed.replace('T170000','T270000'),timed.replace('T183000','T163000'),
    day+'\nDTSTART;VALUE=DATE:20840617',day+'\nDESCRIPTION:'+'a'.repeat(4096))).skipped,6);
  for (const invalid of ['', 'VCALENDAR', wrap(day).replace('PUBLISH','CANCEL'),
    wrap(day).replace('END:VEVENT','END:VTODO'), wrap(day).repeat(2),
    wrap(day+'\nDESCRIPTION:'+'界'.repeat(710000)), wrap(...Array(2001).fill(day))]) {
    assert.throws(()=>importCalendar(invalid),RangeError);
  }
  assert.throws(()=>exportCalendar([{...event, date:'2084-06-15\r\nURL:any'}]),RangeError);
  assert.throws(()=>exportCalendar([{...event, repeat:'daily\r\nURL:any'}]),RangeError);
  assert.throws(()=>exportCalendar([{...event, endDate:'2084-06-14'}]),RangeError);
  assert.equal(importCalendar(wrap(...['19001231','21000101'].map(d=>'DTSTART;VALUE=DATE:'+d))).skipped, 2);
  assert.equal(importCalendar(wrap(...['19010101','20991231'].map(d=>'DTSTART;VALUE=DATE:'+d))).skipped, 0);
  assert.deepEqual(importCalendar(exportCalendar([])),{events:[], skipped:0});
});

test('historical local dates stay at wall time and a historical UTC series cannot drift silently', async () => {
  const {importCalendar,exportCalendar} = await api;
  const local = {...event,date:'1901-01-01',endDate:'1901-01-01',until:'1901-06-01',
    skips:{'1901-02-01':true},project:'demo/one'};
  const file = exportCalendar([local]);
  assert.match(file,/DTSTART:19010101T033000/);
  assert.match(file,/UNTIL=19010601T235959/);
  assert.doesNotMatch(file,/TZOFFSETTO/);
  assert.deepEqual(importCalendar(file),{events:[local],skipped:0});
  const historical = 'DTSTART:19550515T040000Z\nDTEND:19550515T053000Z';
  const parsed = importCalendar(wrap(historical,historical+'\nRRULE:FREQ=DAILY'));
  assert.equal(parsed.skipped,1);
  const {taipei} = await import('../admin/today/shared.mjs');
  assert.equal(parsed.events[0].start,taipei(new Date('1955-05-15T04:00Z')).time);
  assert.throws(()=>exportCalendar([{...local,date:'1900-12-31'}]),RangeError);
  assert.throws(()=>exportCalendar([{...local,project:'x'.repeat(241)}]),RangeError);
});
