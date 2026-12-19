// RFC 5545 subset for local, private file interchange. No URLs are opened.
// Only scalar fields are copied. Callers must display all imported values as plain text.
import {categories, shift, taipei} from './shared.mjs';
import {supportsProgress, validProgress} from './data.mjs';

const limit = 2 * 1024 * 1024;
const maxEvents = 2000;
const firstDay = '1901-01-01', lastDay = '2099-12-31';
const modernTaipei = '1980-01-01';
const utf8 = new TextEncoder();
const weekdays = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const repeats = ['daily', 'weekly', 'monthly', 'yearly'];
const allocationError = '檔案過大，請分批處理。每批限 2 MB、2,000 筆行程。';
const invalidFile = '無法讀取行事曆，請提供完整的 UTF-8 .ics 檔案。';
const invalidEvent = '行程資料或重複規則不支援，請檢查內容與日期。';

function check(ok, message = invalidEvent) {
  if (!ok) throw new RangeError(message);
}
function checkSize(text) {
  check(typeof text === 'string', invalidFile);
  check(text.length <= limit && utf8.encode(text).length <= limit, allocationError);
}
function dateOK(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(date)) return false;
  const stamp = Date.parse(date + 'T00:00Z');
  return Number.isFinite(stamp) && new Date(stamp).toISOString().startsWith(date + 'T');
}
const timeOK = time => typeof time === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time);
const safeText = (s, max) => typeof s === 'string' && s.length <= max &&
  !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\ufffd]/.test(s);

function validate(e) {
  check(safeText(e.title, 160) && e.title.trim() && safeText(e.location, 240) && safeText(e.notes, 4000));
  check(e.project === undefined || safeText(e.project, 240));
  check(dateOK(e.date) && dateOK(e.endDate) && e.date >= firstDay && e.endDate <= lastDay);
  check(typeof e.allDay === 'boolean' && e.endDate >= e.date);
  if (!e.allDay) {
    check(timeOK(e.start) && timeOK(e.end) && (e.endDate > e.date || e.end > e.start));
  }
  check(e.repeat === 'none' || repeats.includes(e.repeat));
  if (e.until) check(e.repeat !== 'none' && dateOK(e.until) && e.until >= e.date && e.until <= lastDay);
  if (e.progress === undefined) return e;
  check(supportsProgress(e.category) && validProgress(e.progress));
  return {...e, done: e.progress === 100};
}

const pack = day => day.replaceAll('-', '');
const escape = value => value.replaceAll('\\', '\\\\').replace(/\r\n?|\n/g, '\\n').replace(/[,;]/g, '\\$&');
const unescape = value => value.replace(/\\([\\,;nN])/g, (_, c) => /[nN]/.test(c) ? '\n' : c);

// 75 octets per physical line, including the continuation space. Iterate complete code points.
function fold(line) {
  let output = '', used = 0;
  for (const char of line) {
    const code = char.codePointAt(0);
    const bytes = code < 128 ? 1 : code < 2048 ? 2 : code < 65536 ? 3 : 4;
    if (used + bytes > 75) {
      output += '\r\n ';
      used = 1;
    }
    output += char;
    used += bytes;
  }
  return output + '\r\n';
}

// Taipei's modern offset has no DST. For earlier dates use floating local
// times on export instead of applying today's offset to a historical clock.
const zone = [
  'BEGIN:VTIMEZONE', 'TZID:Asia/Taipei', 'BEGIN:STANDARD', 'DTSTART:19800101T000000',
  'TZOFFSETFROM:+0800', 'TZOFFSETTO:+0800', 'TZNAME:CST', 'END:STANDARD', 'END:VTIMEZONE'
];

export function exportCalendar(events) {
  check(Array.isArray(events) && events.length <= maxEvents, allocationError);
  const stamp = new Date().toISOString().slice(0, 19).replace(/[-:]/g, '') + 'Z';
  const header = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Niansia//Today//ZH-TW', 'CALSCALE:GREGORIAN'];
  header.push('X-WR-TIMEZONE:Asia/Taipei');
  if (events.some(e => !e.allDay && e.date >= modernTaipei)) header.push(...zone);
  const chunks = [header.map(fold).join('')];
  let bytes = utf8.encode(chunks[0]).length;
  for (const event of events) {
    const e = validate({location: '', notes: '', repeat: 'none', ...event});
    const lines = ['BEGIN:VEVENT', 'UID:' + crypto.randomUUID() + '@niansia.com', 'DTSTAMP:' + stamp,
      'CLASS:PRIVATE', 'SUMMARY:' + escape(e.title)];
    if (e.location) lines.push('LOCATION:' + escape(e.location));
    if (e.notes) lines.push('DESCRIPTION:' + escape(e.notes));
    if (e.project) lines.push('X-TODAY-PROJECT:' + escape(e.project));
    if (e.progress !== undefined) lines.push('X-TODAY-PROGRESS:' + e.progress);
    const floating = !e.allDay && e.date < modernTaipei;
    const timeTag = floating ? ':' : ';TZID=Asia/Taipei:';
    if (e.allDay) {
      lines.push('DTSTART;VALUE=DATE:' + pack(e.date), 'DTEND;VALUE=DATE:' + pack(shift(e.endDate, 1)));
    } else {
      lines.push('DTSTART' + timeTag + pack(e.date) + 'T' + e.start.replace(':', '') + '00',
        'DTEND' + timeTag + pack(e.endDate) + 'T' + e.end.replace(':', '') + '00');
    }
    if (e.repeat !== 'none') {
      const until = e.until ? ';UNTIL=' + pack(e.until) + (e.allDay ? '' : floating ? 'T235959' : 'T155959Z') : '';
      lines.push('RRULE:FREQ=' + e.repeat.toUpperCase() + until);
      if (e.skips) {
        const dates = Object.keys(e.skips).filter(key => e.skips[key] === true);
        check(dates.length <= 366 && dates.every(key => dateOK(key) && key >= firstDay && key <= lastDay));
        if (dates.length) {
          const tag = e.allDay ? 'EXDATE;VALUE=DATE:' : 'EXDATE' + timeTag;
          const time = e.allDay ? '' : 'T' + e.start.replace(':', '') + '00';
          lines.push(tag + dates.sort().map(day => pack(day) + time).join(','));
        }
      }
    }
    const category = typeof e.category === 'string' && Object.hasOwn(categories, e.category) ? e.category : 'task';
    lines.push('CATEGORIES:' + category);
    for (const flag of ['done', 'registered', 'deadline']) {
      if (e[flag] === true) lines.push('X-TODAY-' + flag.toUpperCase() + ':TRUE');
    }
    lines.push('END:VEVENT');
    const chunk = lines.map(fold).join('');
    bytes += utf8.encode(chunk).length;
    check(bytes + 15 <= limit, allocationError);
    chunks.push(chunk);
  }
  return chunks.join('') + 'END:VCALENDAR\r\n';
}

function parseStamp({value, params}, boundary = false) {
  let zone = '', kind = '';
  for (const param of params) {
    const m = /^(TZID|VALUE)=(?:"([^"]+)"|([^"]+))$/i.exec(param);
    check(m);
    const text = (m[2] || m[3]).toUpperCase();
    if (m[1].toUpperCase() === 'TZID') {
      check(!zone && ['ASIA/TAIPEI', 'UTC', 'ETC/UTC'].includes(text));
      zone = text;
    } else {
      check(!kind && ['DATE', 'DATE-TIME'].includes(text));
      kind = text;
    }
  }
  const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)([0-5]\d)(Z)?)?$/i.exec(value);
  check(m);
  const raw = m[1] + '-' + m[2] + '-' + m[3];
  check(dateOK(raw));
  if (!m[4]) {
    check(!zone && kind !== 'DATE-TIME');
    return {allDay: true, raw, date: raw};
  }
  const time = m[4] + ':' + m[5];
  check(kind !== 'DATE' && timeOK(time) && (boundary || m[6] === '00'));
  check(!m[7] || !zone);
  // A floating DATE-TIME stays at its stated clock time in this Taipei calendar.
  const utc = !!m[7] || zone === 'UTC' || zone === 'ETC/UTC';
  const local = utc ? taipei(new Date(raw + 'T' + time + 'Z')) : {date: raw, time};
  return {allDay: false, raw, ...local, utc};
}

// Reject any unrepresentable recurrence; dropping a restriction would add phantom occurrences.
function parseRule(row, start) {
  if (!row) return {repeat: 'none', until: ''};
  // Historical fixed-UTC series may shift their local hour across summer
  // time transitions. Our recurrence engine only repeats local wall times.
  check(!row.params.length && !(start.utc && start.date < modernTaipei));
  const rule = new Map();
  for (const part of row.value.toUpperCase().split(';')) {
    const pair = /^(FREQ|UNTIL|INTERVAL|WKST|BYDAY)=([^=]+)$/.exec(part);
    check(pair && !rule.has(pair[1]));
    rule.set(pair[1], pair[2]);
  }
  const repeat = (rule.get('FREQ') || '').toLowerCase();
  check(repeats.includes(repeat) && (!rule.has('INTERVAL') || rule.get('INTERVAL') === '1'));
  check(!rule.has('WKST') || weekdays.includes(rule.get('WKST')));
  if (rule.has('BYDAY')) {
    const day = new Date(start.raw + 'T00:00Z').getUTCDay();
    check(repeat === 'weekly' && rule.get('BYDAY') === weekdays[day]);
  }
  if (repeat === 'monthly' || repeat === 'yearly') check(start.raw === start.date);
  let until = '';
  if (rule.has('UNTIL')) {
    const bound = parseStamp({value: rule.get('UNTIL'), params: []}, true);
    check(bound.allDay === start.allDay);
    until = !bound.allDay && bound.time < start.time ? shift(bound.date, -1) : bound.date;
  }
  return {repeat, until};
}

const accepted = new Set(['UID', 'EXDATE', 'SUMMARY', 'LOCATION', 'DESCRIPTION', 'DTSTART', 'DTEND', 'RRULE',
  'CATEGORIES', 'X-TODAY-PROJECT', 'X-TODAY-PROGRESS', 'X-TODAY-DONE', 'X-TODAY-REGISTERED', 'X-TODAY-DEADLINE', 'STATUS']);
const unsupported = new Set(['RDATE', 'EXRULE', 'RECURRENCE-ID', 'DURATION']);

function readField(fields, line) {
  const key = /^([A-Z0-9-]+)[:;]/i.exec(line)?.[1]?.toUpperCase();
  if (!key || unsupported.has(key) || fields.has(key)) fields.invalid = true;
  if (!accepted.has(key)) return;
  let quote = false;
  for (let i = key.length; i < line.length; i++) {
    if (line[i] === '"') quote = !quote;
    if (line[i] !== ':' || quote) continue;
    if (i > 4096) { fields.invalid = true; return; }
    const params = line.slice(key.length, i).split(';').slice(1);
    const value = line.slice(i + 1);
    if (params.some(p => /^(ENCODING=|FMTTYPE=text\/html)/i.test(p))) fields.invalid = true;
    if (key === 'EXDATE') {
      fields.exceptions ??= [];
      fields.exceptions.push({params, value});
    } else fields.set(key, {params, value});
    return;
  }
  fields.invalid = true;
}

function exclusions(fields, start, rule) {
  if (!fields.exceptions) return {};
  check(rule.repeat !== 'none');
  const skips = {};
  let count = 0;
  for (const {params, value} of fields.exceptions) {
    for (const date of value.split(',', 367)) {
      check(++count <= 366);
      const ex = parseStamp({params, value: date});
      check(ex.allDay === start.allDay && ex.time === start.time);
      check(ex.date >= firstDay && ex.date <= lastDay);
      skips[ex.date] = true;
    }
  }
  return {skips};
}

function decode(fields) {
  const get = key => fields.get(key)?.value || '';
  check(!fields.invalid && get('STATUS').toUpperCase() !== 'CANCELLED' && fields.has('DTSTART'));
  const first = parseStamp(fields.get('DTSTART'));
  const last = fields.has('DTEND') ? parseStamp(fields.get('DTEND')) : null;
  check(last ? first.allDay === last.allDay : first.allDay);
  const endDate = !last ? first.date : first.allDay ? shift(last.date, -1) : last.date;
  const category = get('CATEGORIES').toLowerCase();
  const rule = parseRule(fields.get('RRULE'), first);
  const progress = get('X-TODAY-PROGRESS');
  if (fields.has('X-TODAY-PROGRESS')) check(/^\d{1,3}$/.test(progress));
  return validate({
    title: unescape(get('SUMMARY')), date: first.date, endDate,
    start: first.allDay ? '00:00' : first.time, end: first.allDay ? '23:59' : last.time,
    allDay: first.allDay, location: unescape(get('LOCATION')), notes: unescape(get('DESCRIPTION')),
    ...(fields.has('X-TODAY-PROJECT') ? {project: unescape(get('X-TODAY-PROJECT'))} : {}),
    ...(progress && supportsProgress(category) ? {progress: Number(progress)} : {}),
    category: Object.hasOwn(categories, category) ? category : 'task',
    done: get('X-TODAY-DONE').toUpperCase() === 'TRUE', registered: get('X-TODAY-REGISTERED').toUpperCase() === 'TRUE',
    deadline: get('X-TODAY-DEADLINE').toUpperCase() === 'TRUE', ...rule, ...exclusions(fields, first, rule)
  });
}

export function importCalendar(text) {
  checkSize(text);
  const lines = text.replace(/^\uFEFF/, '').replace(/\r?\n[ \t]/g, '').trim().split(/\r?\n/, 100001);
  check(lines.length <= 100000, allocationError);
  check(lines.shift()?.toUpperCase() === 'BEGIN:VCALENDAR' && lines.pop()?.toUpperCase() === 'END:VCALENDAR',
    invalidFile);
  const stack = [], entries = [], ids = new Map();
  for (const line of lines) {
    if (!line) continue;
    const edge = /^(BEGIN|END):([A-Z0-9-]+)$/i.exec(line);
    check(edge || !/^(?:BEGIN|END)[:;]/i.test(line), invalidFile);
    if (edge) {
      const name = edge[2].toUpperCase();
      if (edge[1].toUpperCase() === 'END') {
        check(stack.pop() === name, invalidFile);
      } else {
        check(stack.length < 8 && name !== 'VCALENDAR', invalidFile);
        if (name === 'VEVENT') {
          check(!stack.length, invalidFile);
          check(entries.length < maxEvents, allocationError);
          entries.push(new Map());
        }
        stack.push(name);
      }
    } else if (!stack.length) {
      // An invitation, cancellation or reply is not a local calendar snapshot.
      if (/^METHOD[:;]/i.test(line)) check(/^METHOD:PUBLISH$/i.test(line), invalidFile);
      if (/^CALSCALE[:;]/i.test(line)) check(/^CALSCALE:GREGORIAN$/i.test(line), invalidFile);
    } else if (stack.length === 1 && stack[0] === 'VEVENT') {
      readField(entries.at(-1), line);
    }
    // Ignore alarms, attachments, participant controls, and timezone components.
  }
  check(stack.length === 0, invalidFile);
  // A detached instance and its master share a UID. Drop both rather than silently
  // recreating an occurrence that was moved or cancelled in the source calendar.
  for (const fields of entries) {
    const uid = fields.get('UID')?.value;
    if (uid) ids.set(uid, (ids.get(uid) || 0) + 1);
  }
  const events = [];
  for (const fields of entries) {
    if (ids.get(fields.get('UID')?.value) > 1) continue;
    try {
      events.push(decode(fields));
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
    }
  }
  return {events, skipped: entries.length - events.length};
}
