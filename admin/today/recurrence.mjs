import {distance, shift} from './shared.mjs';

// All inputs are local calendar dates, inclusive at both ends. UTC arithmetic
// on the date portion alone leaves wall-clock times unchanged across DST.
const FIRST = '1901-01-01', LAST = '2099-12-31';
const REPEATS = new Set(['daily','weekly','monthly','yearly']);
const LIMIT = 50000;

function valid(d) {
  if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const ms = Date.parse(d);
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0,10) === d;
}
function monthNumber(d) {
  return Number(d.slice(0,4)) * 12 + Number(d.slice(5,7)) - 1;
}
function compare(a,b) {
  return a.date.localeCompare(b.date) || Number(!!b.allDay) - Number(!!a.allDay)
    || String(a.start || '').localeCompare(String(b.start || ''))
    || String(a.title || '').localeCompare(String(b.title || ''));
}

// Seek directly to the first possible match. Each month is anchored to the
// master's day, so 1/31, 3/31, 5/31 do not drift after a short month.
function* candidates(master, lo, hi) {
  const {date,repeat} = master;
  if (repeat === 'daily' || repeat === 'weekly') {
    const step = repeat === 'daily' ? 1 : 7;
    const days = distance(date,hi);
    const start = Math.ceil(distance(date,lo) / step) * step;
    for (let i = start; i <= days; i += step) yield shift(date,i);
    return;
  }
  const first = monthNumber(date), last = monthNumber(hi);
  const step = repeat === 'yearly' ? 12 : 1;
  const start = first + Math.ceil((monthNumber(lo) - first) / step) * step;
  const day = Number(date.slice(-2));
  for (let index = start; index <= last; index += step) {
    const dt = new Date(Date.UTC(Math.floor(index/12),index%12,day));
    if (dt.getUTCDate() !== day) continue;
    const d = dt.toISOString().slice(0,10);
    if (d >= lo && d <= hi) yield d;
  }
}

export function expandEvents(records, from, to) {
  if (!Array.isArray(records)) throw new TypeError('行程資料格式錯誤。');
  if (!valid(from) || !valid(to) || from > to) throw new RangeError('請檢查查詢起迄日期。');
  if (from < FIRST) from = FIRST;
  if (to > LAST) to = LAST;
  if (from > to) return [];
  const result = [];
  let scanned = 0;
  const check = () => {
    // Fail explicitly instead of silently truncating a deadline or running
    // unbounded work on a malformed import with a large exception list.
    if (++scanned > LIMIT*5 || result.length >= LIMIT) throw new RangeError('行程過多，請縮小日期範圍。');
  };
  for (const master of records) {
    check();
    if (!master || !valid(master.date) || master.date < FIRST || master.date > to) continue;
    const {date, repeat, until} = master;
    const end = master.endDate ?? date;
    if (!valid(end) || end < date || end > LAST) continue;
    if (repeat === 'none' || !repeat) {
      if (end >= from) result.push({...master, endDate:end});
      continue;
    }
    if (!REPEATS.has(repeat) || (until && !valid(until))) continue;
    const span = distance(date,end);
    const lo = end >= from ? date : shift(from,-span);
    const hi = until && until < to ? until : to;
    if (lo > hi) continue;
    for (const d of candidates(master,lo,hi)) {
      check();
      if (master.skips?.[d] === true) continue;
      const endDate = shift(d,span);
      if (endDate > LAST) break;
      result.push({...master, date:d, endDate, series:master.id, original:d, id:master.id + '@' + d});
    }
  }
  return result.sort(compare);
}

// Callers persist both changes together. Reject an obsolete occurrence rather
// than splitting the wrong series if another device has already edited it.
export function splitOccurrence(master, occurrence, newItemOrNull, newId) {
  const d = occurrence?.original;
  if (!master || !REPEATS.has(master.repeat) || !valid(master.date) || !valid(d)
    || d < master.date || d > LAST || (master.until && d > master.until)
    || (occurrence.series != null && occurrence.series !== master.id)
    || master.skips?.[d] === true || candidates(master,d,d).next().value !== d) {
    throw new Error('這個重複行程已變更，請重新整理。');
  }
  const updated = {...master, skips:{...master.skips,[d]:true}};
  if (newItemOrNull == null) return [updated,null];
  if (!newId || newId === master.id) throw new TypeError('單次行程需要獨立的識別碼。');
  const single = {...master, ...occurrence, ...newItemOrNull, id:newId, repeat:'none', until:''};
  delete single.skips;
  delete single.series;
  delete single.original;
  return [updated,single];
}
