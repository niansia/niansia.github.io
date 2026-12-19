// YUKI's private planner. No browser storage, model, network, or direct calendar writes.
// Dates and wall clocks are already in Taipei time. Only use UTC for date arithmetic.
import {category, shift as add, distance, minutes, weekday} from './shared.mjs';

const pad = n => String(n).padStart(2, '0');
const stamp = day => day.slice(5).replace('-', '/') + '（' + weekday(day) + '）';
const clock = n => pad(Math.floor(n / 60)) + ':' + pad(n % 60);
const numeric = text => {
  if (!text) return 0;
  if (/^\d+$/.test(text)) return Number(text);
  const s = text.replace(/兩/g, '二').replace(/〇/g, '零');
  const digit = ch => '零一二三四五六七八九'.indexOf(ch);
  if (s.includes('十')) {
    const [tens, units] = s.split('十');
    return (tens ? digit(tens) : 1) * 10 + (units ? digit(units) : 0);
  }
  return [...s].reduce((n, ch) => n * 10 + digit(ch), 0);
};
const normalized = s => String(s || '').normalize('NFKC').toLowerCase().trim();
const clean = s => s.replace(/^[\s,。:；，、!]+|[\s,。:；，、!]+$/g, '').trim();
const error = msg => ({kind: 'help', heading: msg, items: []});

function dayRange(source, today) {
  const exact = source.match(/(?:^|[^\d:])((?:(\d{4})[年/-])?(\d{1,2})[月/-](\d{1,2})[日號]?)(?![\d:])/);
  if (exact) {
    const year = Number(exact[2] || today.slice(0, 4));
    const date = year + '-' + pad(exact[3]) + '-' + pad(exact[4]);
    if (year < 1901 || year > 2099 || !Number.isFinite(Date.parse(date)) || add(date, 0) !== date) {
      return {invalid: true};
    }
    return {date, end: date, raw: exact[1], implicitYear: !exact[2]};
  }
  const relative = source.match(/大後天|後天|今天|今日|明天|明日|昨天|昨日|明早|明晚|今晚|今早/);
  if (relative) {
    const word = relative[0];
    const delta = word.startsWith('明') ? 1 : word.startsWith('昨') ? -1 :
      word === '大後天' ? 3 : word === '後天' ? 2 : 0;
    const date = add(today, delta);
    return {date, end: date, raw: word, period: /[早晚]$/.test(word) ? word[1] + '上' : ''};
  }
  const week = source.match(/(下下|本|這|下|上)?(?:個)?(?:週|星期|禮拜|周)([一二三四五六日天1-7])?/);
  if (week) {
    const offset = ({下下: 14, 下: 7, 上: -7})[week[1]] || 0;
    const day = week[2] && (/^\d$/.test(week[2]) ? Number(week[2]) - 1 : Math.min(6, '一二三四五六日天'.indexOf(week[2])));
    let date = add(today, offset - '一二三四五六日'.indexOf(weekday(today)) + (day || 0));
    if (day != null && !week[1] && date < today) date = add(date, 7);
    return {date, end: day == null ? add(date, 6) : date, raw: week[0]};
  }
  return {date: today, end: today, raw: ''};
}

function duration(source) {
  const hours = source.match(/(?:(\d+(?:\.\d+)?|[一二兩三四五六七八九十]+)\s*(?:個)?(半)?|(半)(?:個)?)\s*(?:小時|鐘頭|hrs?\b|hours?\b|h\b)/i);
  const mins = source.match(/(\d+|[一二兩三四五六七八九十]+)\s*(?:分鐘|mins?\b)/i);
  const h = hours?.[1];
  const count = (h?.includes('.') ? Number(h) : numeric(h)) * 60 +
    (hours?.[2] || hours?.[3] ? 30 : 0) + numeric(mins?.[1]);
  return {count: hours || mins ? Math.round(count) : null, rest: source.replace(hours?.[0] || '', '').replace(mins?.[0] || '', '')};
}

const hoursPattern = /(凌晨|清晨|早上|上午|中午|下午|傍晚|晚上|晚間)?\s*(\d{1,2}|[零〇一二兩三四五六七八九十]{1,3})\s*(?::\s*(\d{1,2})(?!\d)|[點時](?:(半)|(\d{1,2}|[零〇一二兩三四五六七八九十]+)分?)?)\s*(am\b|pm\b)?/i;
function readClock(match, inherit = '') {
  const period = match[6]?.toLowerCase() || match[1] || inherit;
  let h = numeric(match[2]);
  const m = match[4] ? 30 : numeric(match[3] || match[5]);
  if (h > 23 || m > 59 || h < 0 || m < 0) return -1;
  if (h < 12 && (/下午|傍晚|晚上|晚間|pm/.test(period) || (period === '中午' && h <= 5))) h += 12;
  if (h === 12 && /凌晨|早上|上午|am/.test(period)) h = 0;
  return h * 60 + m;
}
function timing(source, period) {
  const {count, rest} = duration(source);
  const first = rest.match(hoursPattern);
  if (!first) return {text: rest, start: null, count};
  const start = readClock(first, period);
  let after = rest.slice(first.index + first[0].length);
  let end = null;
  const separator = after.match(/^\s*(?:到|至|[-~—–])\s*/);
  if (separator) {
    const second = after.slice(separator[0].length).match(hoursPattern);
    if (second?.index === 0) {
      end = readClock(second, first[1] || period || (start >= 720 ? '下午' : ''));
      after = after.slice(separator[0].length + second[0].length);
    } else return {invalid: true};
  }
  if (start < 0 || end === -1 || (end != null && end <= start)) return {invalid: true};
  return {start, end, count, text: rest.slice(0, first.index) + after};
}

const categories = [
  ['exam', /考試|考程|筆試|口試|期中考|期末考|exam\b/i],
  ['paper', /論文|投稿|截稿|paper\b/i],
  ['course', /上課|課程|修課|講座|課表|class\b/i],
  ['meeting', /會議|開會|會談|討論|面談|meeting\b|meet\b/i],
  ['research', /實驗|研究|訓練模型|跑模型|research\b/i],
  ['code', /github|開發|寫程式|修復|debug|code review|部署|專案/i],
  ['date', /約會|紀念日/i],
  ['life', /聚餐|午餐|晚餐|看診|買菜|運動|健身|回診/i],
];
const classify = text => categories.find(([,re]) => re.test(text))?.[0];
const categoryMatches = (item, key) => !key || key === item.category || key === classify(item.title);
const inRange = (e, from, to) => e.date <= to && (e.endDate || e.date) >= from;
const isDeadline = e => e.deadline || e.category === 'exam' || e.category === 'paper' || /截止|期限|截稿|deadline/i.test(e.title);
const byTime = (a, b) => a.date.localeCompare(b.date) || Number(!!b.allDay) - Number(!!a.allDay) ||
  (a.start || '').localeCompare(b.start || '');
const search = (items, q) => items.filter(e => [e.title, e.location, e.notes, category(e.category).label]
  .some(field => normalized(field).includes(normalized(q))));

// A day may contain an overnight event. Keep intervals half-open so adjacent meetings are legal.
function blocks(items, date) {
  return items.filter(e => !e.done && !e.allDay && e.start && e.end && inRange(e, date, date))
    .map(e => ({event: e, start: e.date < date ? 0 : minutes(e.start),
      end: (e.endDate || e.date) > date ? 1440 : minutes(e.end)}))
    .filter(b => b.start < b.end).sort((a, b) => a.start - b.start);
}
function conflicts(events, date, end) {
  const found = new Set();
  for (let d = date; d <= end; d = add(d, 1)) {
    let longest;
    for (const b of blocks(events, d)) {
      if (longest && b.start < longest.end) {
        found.add(longest.event);
        found.add(b.event);
      }
      if (!longest || longest.end < b.end) longest = b;
    }
  }
  return [...found].sort(byTime);
}

function gaps(range, timing, source, {today, now, events}) {
  const required = timing.count ?? 25;
  const afternoon = /下午|中午/.test(source);
  const evening = /晚上|傍晚|晚間|明晚|今晚/.test(source);
  const morning = /早上|上午|明早|今早/.test(source);
  const from = timing.start ?? (evening ? 18 : afternoon ? 12 : 8) * 60;
  const until = timing.end ?? (timing.start != null ? Math.min(from + required, 1440) :
    (morning ? 12 : afternoon ? 18 : 22) * 60);
  const length = timing.end ? until - from : required;
  const items = [], allDay = new Set();
  for (let date = range.date; date <= range.end; date = add(date, 1)) {
    if (date < today) continue;
    const dayEvents = events.filter(e => !e.done && inRange(e, date, date));
    const dayBlocks = blocks(dayEvents, date);
    for (const e of dayEvents) if (e.allDay) allDay.add(e);
    let cursor = Math.max(from, date === today ? minutes(now) : 0);
    for (const b of [...dayBlocks, {start: until, end: until}]) {
      const to = Math.min(b.start, until);
      if (to - cursor >= length) {
        const finish = cursor + length;
        items.push({date, start: clock(cursor), end: clock(to),
          draft: {date, endDate: finish === 1440 ? add(date, 1) : date, start: clock(cursor),
            end: clock(finish % 1440), category: 'task', title: '專注時間', allDay: false}});
      }
      cursor = Math.max(cursor, b.end);
      if (cursor >= until) break;
    }
  }
  return {kind: 'gaps', ...range, items, reminders: [...allDay], length,
    heading: items.length ? '可以留給自己的 ' + items.length + ' 段時間' : '這段時間沒有足夠的空檔',
    detail: clock(from) + ' – ' + clock(until) + '，依未完成的定時行程找出至少 ' + length +
      ' 分鐘的空檔。' + (allDay.size ? '另有全天事項，請一起確認。' : '')};
}

function proposal(title, range, time, source, events) {
  if (range.date !== range.end) return error('想排在哪一天呢？試試「下週二下午三點開會」。');
  if (!title) return error('還缺行程名稱，例如「明天下午三點實驗室討論」。');
  if (time.start == null && (time.count || range.period || /早上|上午|下午|傍晚|晚上|晚間|中午/.test(title)))
    return error('再給我一個具體時間，例如「明天下午三點開會一小時」。');
  const allDay = time.start == null;
  const finish = time.end ?? (time.start + (time.count ?? 60));
  if (finish >= 1440 && range.date === '2099-12-31') return error('行程超出支援的日期範圍。');
  const draft = {title, date: range.date, endDate: finish >= 1440 ? add(range.date, 1) : range.date,
    allDay, category: classify(title) || 'task', deadline: /截止|期限|截稿|deadline/i.test(title)};
  if (!allDay) Object.assign(draft, {start: clock(time.start), end: clock(finish % 1440)});
  const location = title.match(/(?:@|地點[ :]+)\s*(.+)$/);
  if (location && location.index > 0) {
    draft.location = location[1].trim();
    draft.title = clean(title.slice(0, location.index));
  }
  const repeat = source.match(/每(?:個)?(天|日|週|周|星期|禮拜|月|年)/)?.[1];
  if (repeat) draft.repeat = /天|日/.test(repeat) ? 'daily' : repeat === '月' ? 'monthly' :
    repeat === '年' ? 'yearly' : 'weekly';
  const clash = allDay ? [] : events.filter(e => inRange(e, draft.date, draft.endDate) &&
    conflicts([draft, e], draft.date, draft.endDate).length);
  return {kind: 'draft', ...range, heading: '我先幫你整理成草稿', draft, items: clash,
    detail: (clash.length ? '這次與 ' + clash.length + ' 筆行程重疊。' : '') + '開啟後可以調整，按下儲存才會寫入行事曆。'};
}

export function askSecretary(text, {today, now, events}) {
  const source = String(text || '').slice(0, 200).normalize('NFKC').trim().replace(/[。!?]+$/, '');
  if (!source) return error('想看行程、找空檔，還是安排一件新事？');
  if (/^(幫我|請|請幫我)?(取消|刪除|改期|修改|移除|完成|改成)/.test(source))
    return error('請用「找」加上活動名稱，點開那筆行程就能編輯。');
  const range = dayRange(source, today);
  if (range.invalid || range.date < '1901-01-01' || range.end > '2099-12-31')
    return error('找不到這個日期。可以用「2027/03/15」這種格式再試一次。');
  const rest = clean(source.replace(range.raw, ''));
  const t = timing(rest, range.period);
  if (t.invalid || (t.count != null && (t.count < 1 || t.count > 1440)))
    return error('時間好像不太對。請用「14:30 到 16:00」或「下午兩點半，90 分鐘」。');
  const all = [...events].sort(byTime);
  const inPeriod = all.filter(e => inRange(e, range.date, range.end));
  const available = e => !e.done && ((e.endDate || e.date) > today ||
    ((e.endDate || e.date) === today && (e.allDay || !e.end || e.end > now)));
  const upcoming = all.filter(available);
  const key = classify(rest);
  const query = rest.match(/^(?:請)?(?:幫我)?(?:搜尋|搜索|查找|找找|找|查詢|查|search\b)[ :]*(.+)/i);
  const label = range.date === range.end ? stamp(range.date) : stamp(range.date) + ' – ' + stamp(range.end);
  const action = /^(?:請)?(?:幫我|替我)?(?:新增|建立|安排|加入|記下|記得|排入|排|加個|提醒我)[ :，,]*/;
  const title = clean(t.text.replace(action, '').replace(/^(?:請)?(?:幫我|替我|要|在)/, '')
    .replace(/每(?:個)?(?:天|日|月|年)|全天|整天|全日/g, '').replace(/^每(?:個)?/, ''));
  const question = /[?？]|怎麼|什麼|有哪些|有沒有|有幾|幾點|多久|在哪|何時|嗎|哪天|哪裡|哪一|哪個|衝突|重疊|撞期|空檔|有空|還有|剩幾|倒數|幾天|下一個|下一場|下一堂|下次/.test(text);
  if (!query && (action.test(rest) || (!question && (t.start != null || /全天|整天|全日/.test(rest)) && title))) {
    if (range.implicitYear && range.date < today)
      return error('今年這一天已經過了，請補上年份以免排錯日期。');
    return proposal(title, range, t, source, all);
  }
  if (/空檔|有空|空閒|空白時段|沒事/.test(source))
    return gaps(range, t, source, {today, now, events: inPeriod});
  if (/衝突|重疊|撞期|撞到/.test(source)) {
    const items = conflicts(inPeriod, range.date, range.end);
    return {kind: 'conflicts', ...range, items, heading: items.length ? '有 ' + items.length + ' 筆行程時間重疊' : '定時行程沒有衝突',
      detail: label + '。已略過全天和已完成的行程。'};
  }
  if (query) {
    const word = clean(query[1]);
    const items = search(range.raw ? inPeriod : all, word);
    if (!range.raw) items.sort((a, b) => {
      const past = (a.endDate || a.date) < today, previous = (b.endDate || b.date) < today;
      return Number(past) - Number(previous) || (past ? byTime(b,a) : byTime(a,b));
    });
    return {kind: 'search', ...range, items, heading: '「' + word + '」有 ' + items.length + ' 筆結果',
      detail: (range.raw ? label : '已同步的行程') + '，搜尋名稱、類別、地點和備註。'};
  }
  if (/倒數|期限|截止|截稿|剩幾天|還有幾天|deadline/i.test(source) || (!range.raw && key === 'exam' && !/下一|下次/.test(source))) {
    const seen = new Set();
    const items = upcoming.filter(e => {
      if (!isDeadline(e) || !categoryMatches(e, key) || (range.raw && !inRange(e, range.date, range.end))) return false;
      if (e.series && seen.has(e.series)) return false;
      if (e.series) seen.add(e.series);
      return true;
    }).sort((a,b) => (a.endDate || a.date).localeCompare(b.endDate || b.date));
    return {kind: 'deadlines', ...range, items, heading: items.length ? '還有 ' + items.length + ' 個重要日期' : '目前沒有待辦的期限',
      detail: (range.raw ? label + '，' : '') + '依日期列出考試、論文和已標示截止的行程。'};
  }
  if (/下一個|下一場|下一堂|下一筆|下次|接下來/.test(source)) {
    const items = upcoming.filter(e => categoryMatches(e, key) && (!range.raw || inRange(e, range.date, range.end)));
    return {kind: 'next', ...range, items: items.slice(0, 1),
      heading: items.length ? '接下來的安排' : '沒有找到下一筆行程'};
  }
  if (range.raw || key || /有什麼|今[天日]|行程|安排|待辦|規劃|日程|日曆|行事曆/.test(rest)) {
    const list = !range.raw && key ? upcoming : inPeriod;
    const pending = /待辦|未完成|還有/.test(rest);
    const items = list.filter(e => categoryMatches(e, key) && (!pending || available(e)));
    const count = items.filter(e => !e.done).length;
    return {kind: 'agenda', ...range, items,
      heading: (!range.raw && key ? '接下來的' + category(key).label : label) +
        (items.length ? '，共 ' + items.length + ' 筆' : '，沒有符合的行程'),
      detail: items.length ? '已完成 ' + (items.length - count) + ' 筆，還有 ' + count + ' 筆未完成。' :
        '可以從行事曆新增，或試試「明天下午三點開會一小時」。'};
  }
  const items = search(all, source);
  return {kind: 'search', ...range, items, heading: items.length ? '「' + source + '」有 ' + items.length + ' 筆結果' : '我沒找到「' + source + '」',
    detail: '我能查你的行程、找空檔和整理草稿。試試「找實驗室」或「明天有沒有一小時空檔？」'};
}

const node = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = 'sec-' + cls;
  if (text != null) el.textContent = text;
  return el;
};
const icons = {
  send: 'M12 20V4m-7 7 7-7 7 7',
  lock: 'M6 10h12a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Zm2 0V7a4 4 0 0 1 8 0v3m-4 5v2',
  focus: 'M12 3a9 9 0 1 0 .1 0H12Zm-2 5.5v7l6-3.5Z',
  back: 'm8 5-5 5 5 5M3 10h12a6 6 0 0 1 6 6v3',
  open: 'M5 12h14m-6-6 6 6-6 6',
  plus: 'M12 5v14M5 12h14',
};
function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const line = document.createElementNS(svg.namespaceURI, 'path');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  line.setAttribute('d', icons[name]);
  svg.append(line);
  return svg;
}
function button(cls, label, action, symbol) {
  const b = node('button', cls, label);
  b.type = 'button';
  if (symbol) b.prepend(icon(symbol));
  b.addEventListener('click', action);
  return b;
}

const shortcuts = [
  ['今天', '今天的行程'], ['明天', '明天的行程'], ['本週', '本週的行程'],
  ['截止倒數', '截止倒數'], ['找空檔', '今天有什麼空檔？'], ['查衝突', '本週有衝突嗎？'],
];
function times(e) {
  const span = e.endDate && e.endDate !== e.date;
  if (e.allDay) return span ? '至 ' + stamp(e.endDate) + ' 全天' : '全天';
  return e.start + ' – ' + (span ? stamp(e.endDate) + ' ' : '') + e.end;
}

function eventRow(e, state, kind) {
  const draft = kind === 'draft';
  const item = node('li', 'row');
  const date = node('div', 'date');
  const fullDate = (draft || e.date.slice(0, 4) !== state.today.slice(0, 4) ? e.date.slice(0, 4) + '/' : '') + stamp(e.date);
  date.append(node('strong', '', fullDate), node('span', '', times(e)));
  if (draft && e.repeat) date.append(node('span', '', {daily: '每天', weekly: '每週', monthly: '每月', yearly: '每年'}[e.repeat]));
  const info = node('div', 'info');
  const cat = category(e.category);
  const label = [cat.label, e.project, Number.isInteger(e.progress) && e.progress+'%', e.location, e.registered && '已報名', e.done && '已完成'].filter(Boolean);
  info.append(node('strong', 'title', e.title), node('span', '', label.join(' · ')));
  item.append(date, info);
  if (kind === 'deadlines') {
    const days = distance(state.today, e.endDate || e.date);
    item.append(node('strong', 'days', days < 0 ? '進行中' : days === 0 ? '今天' : days === 1 ? '明天' : '還有 ' + days + ' 天'));
  }
  const controls = node('div', 'actions');
  if (draft) controls.append(button('primary', '確認草稿', () => state.onDraft({...e}), 'open'));
  else {
    if (!e.done) controls.append(button('action', '專注', () => state.onFocus(e), 'focus'));
    controls.append(button('action', '開啟', () => state.onEdit(e), 'open'));
  }
  item.append(controls);
  return item;
}
function slotRow(slot, state, length) {
  const item = node('li', 'row');
  const date = node('div', 'date');
  date.append(node('strong', '', stamp(slot.date)), node('span', '', slot.start + ' – ' + slot.end));
  const room = minutes(slot.end) - minutes(slot.start);
  item.append(date, node('div', 'info', room + ' 分鐘空檔'),
    button('action', '安排 ' + length + ' 分鐘', () => state.onDraft({...slot.draft}), 'plus'));
  return item;
}

export function renderSecretary(root, options) {
  const state = {...options};
  const section = node('section', 'panel');
  section.setAttribute('aria-label', 'YUKI 私人秘書');
  const profile = node('header', 'profile');
  const avatar = node('span', 'face');
  avatar.setAttribute('aria-hidden', 'true');
  const intro = node('div', 'welcome');
  const title = node('h2', '', 'YUKI 私人秘書');
  const local = node('span', 'private', '本機解析');
  local.prepend(icon('lock'));
  title.append(local);
  intro.append(title, node('p', '', '幫你找行程、檢查時間重疊，或先把一句話整理成草稿。'));
  profile.append(avatar, intro);
  const form = node('form', 'form');
  form.autocomplete = 'off';
  const input = node('input', 'query');
  input.type = 'text';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.setAttribute('autocorrect', 'off');
  input.setAttribute('aria-label', '詢問 YUKI 或輸入行程');
  input.placeholder = '明天下午三點開會一小時';
  input.maxLength = 200;
  input.enterKeyHint = 'send';
  input.required = true;
  const send = node('button', 'send');
  send.type = 'submit';
  send.setAttribute('aria-label', '詢問 YUKI');
  send.append(icon('send'));
  form.append(input, send);

  const history = [shortcuts[0][1]];
  let limit = 8, active = true;
  function ask(q) {
    if (history.at(-1) !== q) history.push(q);
    if (history.length > 8) history.shift();
    limit = 8;
    draw();
  }
  form.addEventListener('submit', e => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return;
    input.value = '';
    ask(q);
  });
  const chips = node('div', 'chips');
  for (const [label, q] of shortcuts) chips.append(button('chip', label, () => ask(q)));
  const answer = node('div', 'answer');
  const toolbar = node('div', 'toolbar');
  const back = button('back', '上一則', () => {
    history.pop();
    limit = 8;
    draw();
    if (back.hidden) input.focus({preventScroll: true});
  }, 'back');
  const prompt = node('span', 'prompt');
  toolbar.append(prompt, back);
  const heading = node('h3', 'heading');
  heading.setAttribute('role', 'status');
  heading.setAttribute('aria-atomic', 'true');
  const detail = node('p', 'detail');
  const results = node('div', 'results');
  answer.append(toolbar, heading, detail, results);
  section.append(profile, form, chips, answer);
  root.replaceChildren(section);

  function draw() {
    if (!active) return;
    const q = history.at(-1);
    const answer = askSecretary(q, state);
    [...chips.children].forEach((b, i) => b.setAttribute('aria-pressed', String(q === shortcuts[i][1])));
    back.hidden = history.length < 2;
    prompt.textContent = q;
    if (heading.textContent !== answer.heading) heading.textContent = answer.heading;
    detail.textContent = answer.detail || '';
    detail.hidden = !answer.detail;
    const buttons = [...results.querySelectorAll('button')];
    const focused = buttons.indexOf(document.activeElement);
    const list = node('ul', 'list');
    if (answer.draft) list.append(eventRow(answer.draft, state, 'draft'));
    const rows = answer.items.concat(answer.reminders || []);
    for (const item of rows.slice(0, limit)) list.append(item.draft ? slotRow(item, state, answer.length) :
      eventRow(item, state, answer.kind === 'draft' ? 'conflict' : answer.kind));
    results.replaceChildren();
    if (list.children.length) results.append(list);
    const actions = node('div', 'bottom');
    if (rows.length > limit) actions.append(button('action', '再看 ' + Math.min(rows.length - limit, 8) + ' 筆',
      () => { limit += 8; draw(); }));
    if (answer.date && answer.kind !== 'search' && answer.kind !== 'deadlines' && answer.kind !== 'next') {
      const week = answer.date !== answer.end;
      actions.append(button('link', week ? '查看整週' : '前往 ' + stamp(answer.date),
        () => state.onNavigate(answer.date, week ? 'week' : 'day'), 'open'));
    } else if (!rows.length) {
      actions.append(button('action', '新增行程', () => state.onDraft({date: state.today}), 'plus'));
    }
    if (actions.children.length) results.append(actions);
    if (focused !== -1) (results.querySelectorAll('button')[focused] || input).focus({preventScroll: true});
  }
  draw();
  return {
    update(patch) {
      if (!active) return;
      Object.assign(state, patch);
      draw();
    },
    destroy() {
      active = false;
      history.length = 0;
      input.value = '';
      results.replaceChildren();
      prompt.textContent = heading.textContent = detail.textContent = '';
      for (const key of Object.keys(state)) delete state[key];
      section.remove();
    },
  };
}
