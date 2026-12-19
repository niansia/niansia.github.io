const test = require('node:test');
const assert = require('node:assert/strict');
const {askSecretary} = require('../admin/today/secretary.mjs');

const today = '2030-05-17'; // Friday
const entry = (title, start, end, extra) => ({
  title, start, end, date: today, endDate: today, category: 'meeting', ...extra,
});
const ask = (q, events = [], now = '08:00') => askSecretary(q, {today, now, events});

test('local natural-language draft with relative days, Mandarin numerals, and location', () => {
  const {draft} = ask('明天下午三點開會一小時');
  assert.deepEqual(draft, {
    date: '2030-05-18', endDate: '2030-05-18', start: '15:00', end: '16:00',
    title: '開會', category: 'meeting', deadline: false, allDay: false,
  });
  const d = ask('下週二上午十點半會議一個半小時 @ 五樓').draft;
  assert.equal(d.start, '10:30');
  assert.equal(d.end, '12:00');
  assert.equal(d.date, '2030-05-21');
  assert.equal(d.location, '五樓');
  assert.equal(d.title, '會議');
  assert.equal(ask('明晚九點討論 1.5h').draft.end, '22:30');
  assert.equal(ask('明早七點開會半小時').draft.start, '07:00');
  assert.equal(ask('明天全天期中考').draft.allDay, true);
  assert.equal(ask('每週六 10:00 討論').draft.repeat, 'weekly');
});
test('wall-clock ranges, midnight rollover, invalid date and time rejection', () => {
  assert.equal(ask('明天 14:00-16:25 開會').draft.end, '16:25');
  assert.equal(ask('今天下午三點到四點半上課').draft.end, '16:30');
  const draft = ask('2030/12/31 晚上十一點半開會兩小時').draft;
  assert.equal(draft.endDate, '2031-01-01');
  assert.equal(draft.end, '01:30');
  for (const input of ['今天 99:55 開會', '明天 13:70 開會', '明天 16:00-15:00 會議', '明天 19:00-25:00 會議',
    '2030/2/29 上午三點論文', '新增 4/1 會議', '新增 13/8 截稿', '明天早上三點開會0分鐘']) {
    assert.equal(ask(input).kind, 'help', input);
  }
  assert.equal(ask('新增 2032/2/29 會議').draft.date, '2032-02-29');
});
test('week starts Monday and spans month and year boundaries', () => {
  const week = ask('本週行程');
  assert.equal(week.date, '2030-05-13');
  assert.equal(week.end, '2030-05-19');
  assert.equal(ask('這禮拜二的行程').date, '2030-05-14');
  assert.equal(ask('禮拜二的行程').date, '2030-05-21');
  const boundary = askSecretary('本週行程', {today: '2031-01-01', now: '08:00', events: []});
  assert.equal(boundary.date, '2030-12-30');
  assert.equal(boundary.end, '2031-01-05');
});
test('overlap and gap handling includes overnight but excludes adjacent, completed and all-day', () => {
  const overnight = entry('跨日', '23:30', '09:00', {date: '2030-05-16'});
  const early = entry('晨會', '08:45', '09:00');
  const a = entry('長會', '09:00', '12:00');
  const b = entry('短會', '10:00', '10:25');
  const c = entry('旁聽', '10:25', '10:55');
  const reminder = entry('紀念日', '', '', {allDay:true});
  const done = entry('已完', '08:00', '17:00', {done:true});
  const events = [c, overnight, early, done, b, a, reminder];
  assert.deepEqual(ask('今天有衝突嗎？', events).items, [overnight, early, a, b, c]);
  assert.deepEqual(ask('今天有衝突嗎？', [a, early, reminder, done]).items, []);
  assert.deepEqual(ask('今天十點開會一小時', events).items, [a,b,c]);
  const free = ask('今天有兩小時空檔嗎？', events);
  assert.equal(free.items[0].start, '12:00');
  assert.equal(free.items[0].draft.end, '14:00');
  assert.deepEqual(free.reminders, [reminder]);
  assert.equal(ask('今天上午有沒有空檔？', events).items.length, 0);
  assert.equal(ask('下午有空嗎？', events, '16:47').items[0].start, '16:47');
  assert.equal(ask('今天下午一點有空嗎？', events, '16:47').items.length, 0);
});
test('deadline, search, and next query do not mutate input or conflate old and upcoming events', () => {
  const yesterday = entry('舊事', '10:00', '12:00', {date:'2030-05-16',endDate:'2030-05-16',deadline:true});
  const first = entry('課程', '11:00', '12:00', {category:'course'});
  const next = entry('演講', '13:00', '14:00', {notes:'GitHub review',deadline:true,series:'talk'});
  const later = entry('演講', '15:00', '16:00', {deadline:true,series:'talk'});
  const day = entry('平時考', '', '', {category:'exam',allDay:true});
  const events = Object.freeze([yesterday, first, later, next, day].map(e => Object.freeze(e)));
  assert.deepEqual(ask('下一個行程',events,'12:01').items,[day]);
  assert.deepEqual(ask('下次會議何時？',events,'12:01').items,[next]);
  assert.deepEqual(ask('截止倒數',events).items,[day,next]);
  assert.deepEqual(ask('找 GitHub',events).items,[next]);
  assert.deepEqual(ask('本週的課程',events).items,[first]);
  assert.deepEqual(ask('考試倒數',events).items,[day]);
  assert.equal(ask('刪除今天的行程', events).kind, 'help');
});
