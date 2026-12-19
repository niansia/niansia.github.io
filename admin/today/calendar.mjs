import { category, shift as plus, distance, taipei, hhmm as clock } from './shared.mjs';

// Calendar dates are Taipei civil dates. Use UTC only for date arithmetic so
// the device's local daylight-saving changes never shorten or extend a day.
const FIRST = '1901-01-01', LAST = '2099-12-31';
const weekdays = [...'一二三四五六日'];
const modes = {day:'日', week:'週', month:'月', year:'年'};
const two = n => String(n).padStart(2, '0');
const iso = d => new Date(d).toISOString().slice(0, 10);
const weekday = d => (new Date(d).getUTCDay() + 6) % 7;
const monday = d => plus(d, -weekday(d));
const clamp = d => d < FIRST ? FIRST : d > LAST ? LAST : d;
const firstOf = d => d.slice(0, 8) + '01';
const dayNum = d => Number(d.slice(-2));
const shortDate = d => Number(d.slice(5, 7)) + '/' + dayNum(d);
const labelDate = d => d.slice(0, 4) + ' 年 ' + Number(d.slice(5,7)) + ' 月 ' + dayNum(d) + ' 日，星期' + weekdays[weekday(d)];
const minutes = t => t ? Number(t.slice(0, 2))*60 + Number(t.slice(3,5)) : 0;
const percent = n => (n * 100 / 1440) + '%';
const sessions = new WeakMap();

function monthAfter(d, amount) {
  const next = Date.UTC(Number(d.slice(0,4)), Number(d.slice(5,7)) - 1 + amount, 1);
  const last = dayNum(iso(Date.UTC(Number(d.slice(0,4)), Number(d.slice(5,7)) + amount, 0)));
  return plus(iso(next), Math.min(last, dayNum(d)) - 1);
}

function windowFor(date, view) {
  if (view === 'day') return [date, date];
  if (view === 'week') return [monday(date), plus(monday(date), 6)];
  if (view === 'year') return [date.slice(0,4) + '-01-01', date.slice(0,4) + '-12-31'];
  const start = monday(firstOf(date));
  const next = monthAfter(firstOf(date), 1);
  return [start, plus(start, Math.max(35, Math.ceil(distance(start, next)/7)*7) - 1)];
}

function indexEvents(events, first, last, view) {
  // Long multi-day records don't need a separate full copy for every date
  // of a year. Count all hits but retain only the labels actually shown.
  const limit = view === 'year' ? 1 : view === 'month' ? 2 : Infinity;
  const byDay = Array.from({length:distance(first,last)+1}, () => ({list:[], count:0}));
  const visible = events.filter(e => e.date <= last && (e.endDate || e.date) >= first);
  visible.sort((a,b) => Number(!!b.allDay) - Number(!!a.allDay) || a.date.localeCompare(b.date)
      || (a.start || '').localeCompare(b.start || ''));
  for (const e of visible) {
    const end = e.endDate || e.date;
    // Midnight is an exclusive boundary for timed meetings.
    const midnight = !e.allDay && end > e.date && e.end === '00:00';
    const until = Math.min(byDay.length-1, distance(first,end) - Number(midnight));
    for (let i=Math.max(0,distance(first,e.date)); i<=until; i++) {
      const day = byDay[i];
      if (++day.count <= limit) day.list.push(e);
    }
  }
  return d => byDay[distance(first,d)];
}

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = 'cal-' + cls;
  if (text != null) node.textContent = text;
  return node;
}
function action(cls, text, label, run) {
  const b = el('button', cls, text);
  b.type = 'button';
  b.setAttribute('aria-label', label);
  b.addEventListener('click', run);
  return b;
}
function arrow(back) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  path.setAttribute('d', back ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6');
  svg.append(path);
  return svg;
}

function toolbar(c, first, last) {
  const {date, view, today, onNavigate} = c;
  const bar = el('div', 'bar');
  const label = modes[view];
  const title = date.slice(0,4) + ' 年';
  const range = view === 'week' ? shortDate(first) + ' – ' + (first.slice(0,4) === last.slice(0,4) ? '' : last.slice(0,4) + '/') + shortDate(last)
    : Number(date.slice(5,7)) + ' 月' + (view === 'day' ? ' ' + dayNum(date) + ' 日' : '');
  const h = el('h2', 'title', view === 'year' ? title : (view === 'week' ? first.slice(0,4) + ' 年' : title) + ' ' + range);
  h.setAttribute('aria-live', 'polite');
  bar.append(h);
  const change = el('div', 'nav');
  for (const n of [-1, 0, 1]) {
    const target = !n ? today : view === 'day' ? plus(date, n) : view === 'week' ? plus(date, n*7) : monthAfter(date, n*(view === 'year' ? 12 : 1));
    const b = action('jump', n ? '' : '今天', n ? (n < 0 ? '上一' : '下一') + label : '回到今天', () => onNavigate(clamp(target), view));
    if (n) b.append(arrow(n < 0));
    b.disabled = !!n && (n < 0 ? first <= FIRST : last >= LAST);
    b.dataset.nav = 'jump' + n;
    change.append(b);
  }
  const switcher = el('div', 'switch');
  switcher.setAttribute('role', 'group');
  switcher.setAttribute('aria-label', '行事曆檢視');
  for (const [key, name] of Object.entries(modes)) {
    const b = action('mode', name, name + '檢視', () => onNavigate(date, key));
    b.dataset.nav = key;
    b.setAttribute('aria-pressed', String(key === view));
    switcher.append(b);
  }
  bar.append(change, switcher);
  return bar;
}

// The grab offset matters for long appointments and a drag started on a
// continuation day. Derive the new *original* start from the relative shift.
function shifted(e, days, delta) {
  const time = minutes(e.start) + delta;
  const date = plus(e.date, days + Math.floor(time / 1440));
  const start = e.allDay ? undefined : clock((time + 1440) % 1440);
  if (date !== clamp(date) || e.endDate && plus(date, distance(e.date, e.endDate)) > LAST) return null;
  return {date, start};
}
function commitMove(c, e, to) {
  if (to && (to.date !== e.date || (to.start && to.start !== e.start))) c.onMove(e, to.date, to.start);
}

function enableDrag(b, c, e, d, timed) {
  b.addEventListener('keydown', ev => {
    const key = ev.key;
    if (!ev.shiftKey || !['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(key)) return;
    ev.preventDefault();
    const sign = key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1;
    const vertical = key === 'ArrowUp' || key === 'ArrowDown';
    const byTime = !e.allDay && vertical;
    commitMove(c, e, shifted(e, byTime ? 0 : sign*(vertical ? 7 : 1), byTime ? sign*15 : 0));
  });
  b.addEventListener('pointerdown', ev => {
    if (!ev.isPrimary || ev.button !== 0) return;
    c.cancel?.();
    const {pointerId, clientX, clientY} = ev;
    let x = clientX, y = clientY, frame, ghost, active, target;
    const scroller = b.closest('.cal-scroll');
    const lane = timed && b.closest('.cal-lane');
    const offset = lane ? clientY - b.getBoundingClientRect().top : 0;
    const start = d === e.date ? minutes(e.start) : 0;

    function preview() {
      const hit = document.elementFromPoint(x,y)?.closest('[data-cal-drop]');
      const dest = hit && c.shell.contains(hit) ? hit : null;
      if (active !== dest) {
        active?.classList.remove('cal-drop');
        active = dest;
        active?.classList.add('cal-drop');
      }
      target = null;
      if (dest) {
        let delta = 0;
        if (timed && dest.classList.contains('cal-lane')) {
          const rect = dest.getBoundingClientRect();
          const raw = (y - offset - rect.top) / rect.height * 1440;
          const snapped = Math.abs(raw - start) < 7.5 ? start : Math.round(raw / 15)*15;
          delta = Math.max(0, Math.min(1425, snapped)) - start;
        }
        target = shifted(e, distance(d, dest.dataset.calDrop), delta);
      }
      ghost.textContent = target ? shortDate(target.date) + (target.start ? '  ' + target.start : '  全天') : '取消移動';
      const g = ghost.getBoundingClientRect();
      ghost.style.left = Math.max(4, Math.min(x + 10, innerWidth - g.width - 4)) + 'px';
      ghost.style.top = (y > 78 ? y - 64 : y + 20) + 'px';
    }
    function autoScroll() {
      if (!b.isConnected) return cancel();
      const r = scroller?.getBoundingClientRect();
      if (r && y >= r.top && y <= r.bottom && x >= r.left && x <= r.right) {
        if (x > r.right - 34) scroller.scrollLeft += 8;
        if (x < r.left + 66) scroller.scrollLeft -= 8;
        if (timed && y > r.bottom - 38) scroller.scrollTop += 8;
        if (timed && y < r.top + c.sticky.offsetHeight + 26) scroller.scrollTop -= 8;
      }
      if (y < 32 || y > innerHeight - 32) {
        const outer = c.outer || document.scrollingElement;
        outer.scrollTop += y < 32 ? -7 : 7;
      }
      preview();
      frame = requestAnimationFrame(autoScroll);
    }
    function move(v) {
      if (v.pointerId !== pointerId) return;
      x = v.clientX;
      y = v.clientY;
      if (!ghost && Math.hypot(x-clientX, y-clientY) >= 6) {
        c.ignoreClick = true;
        ghost = el('div','ghost');
        ghost.setAttribute('aria-hidden','true');
        c.shell.append(ghost);
        b.classList.add('cal-held');
        autoScroll();
      }
    }
    function cancel(release = true) {
      cancelAnimationFrame(frame);
      b.removeEventListener('pointermove', move);
      b.removeEventListener('pointerup', finish);
      b.removeEventListener('lostpointercapture', cancel);
      b.removeEventListener('pointercancel', cancel);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('blur', cancel);
      ghost?.remove();
      active?.classList.remove('cal-drop');
      b.classList.remove('cal-held');
      if (release && b.hasPointerCapture(pointerId)) b.releasePointerCapture(pointerId);
      c.cancel = null;
    }
    function finish(v) {
      if (v.pointerId !== pointerId) return;
      if (ghost) {
        x = v.clientX; y = v.clientY;
        preview();
      }
      cancel(false);
      if (ghost) commitMove(c, e, target);
    }
    function escape(v) {
      if (v.key === 'Escape') cancel();
    }
    b.setPointerCapture(pointerId);
    c.cancel = cancel;
    b.addEventListener('pointermove', move);
    b.addEventListener('pointerup', finish);
    b.addEventListener('pointercancel', cancel);
    b.addEventListener('lostpointercapture', cancel);
    document.addEventListener('keydown', escape);
    window.addEventListener('blur', cancel);
  });
}

function appointment(c, e, d, timed = false) {
  const kind = category(e.category);
  const time = e.allDay ? '全天' : [e.start, e.end].filter(Boolean).join('–');
  const label = [shortDate(e.date), time, kind.label, e.title, e.location, e.done ? '已完成' : ''].filter(Boolean).join('，');
  const b = action('event', '', label, () => c.onEdit(e));
  b.title = label;
  b.style.setProperty('--cal-color', kind.color);
  if (e.done) b.classList.add('cal-done');
  if (!e.allDay) {
    const when = el('span','when',d !== e.date ? '續' : e.start);
    if (timed && e.end && d === (e.endDate || e.date)) when.append(el('span','until','–' + e.end));
    b.append(when);
  }
  b.append(el('span','what', e.title));
  if (timed && e.location) b.append(el('span','where', e.location));
  enableDrag(b, c, e, d, timed);
  return b;
}

function dayKey(c, d, count) {
  const b = action('number', dayNum(d), labelDate(d) + '，' + count + ' 項行程', () => c.onNavigate(d,'day'));
  b.dataset.calDate = d;
  if (d === c.today) b.setAttribute('aria-current','date');
  if (d === c.date) b.classList.add('cal-selected');
  b.tabIndex = d === c.date ? 0 : -1;
  return b;
}

function monthGrid(c, first, last, mini) {
  const grid = el('div', mini ? 'mini' : 'month');
  weekdays.forEach((name,i) => grid.append(el('span', i >= 5 ? 'weekday cal-rest' : 'weekday', name)));
  if (mini) for (let i = 0; i < weekday(first); i++) grid.append(el('span'));
  for (let d = first; d <= last; d = plus(d,1)) {
    if (clamp(d) !== d) {
      grid.append(el('span', 'blank'));
      continue;
    }
    const {list,count} = c.items(d), num = dayKey(c,d,count);
    if (mini) {
      if (list.length) {
        num.classList.add('cal-booked');
        num.style.setProperty('--cal-color', category(list[0].category).color);
      }
      grid.append(num);
      continue;
    }
    const cell = el('div','cell');
    if (d.slice(0,7) !== c.date.slice(0,7)) cell.classList.add('cal-out');
    if (weekday(d) >= 5) cell.classList.add('cal-rest');
    cell.dataset.calDrop = d;
    const head = el('div','cell-head');
    const add = action('create','+',labelDate(d) + '新增行程', () => c.onAdd(d));
    head.append(num,add);
    cell.append(head);
    cell.addEventListener('click', ev => {
      if (ev.target === cell || ev.target === head) c.onAdd(d);
    });
    for (const e of list) cell.append(appointment(c,e,d));
    if (count > 2) cell.append(action('more', '+' + (count-2), '查看' + shortDate(d) + '全部 ' + count + ' 項行程', () => c.onNavigate(d,'day')));
    grid.append(cell);
  }
  return grid;
}

function annual(c, first) {
  const grid = el('div','year');
  for (let i=0; i<12; i++) {
    const start = monthAfter(first,i);
    const panel = el('div','period');
    const date = monthAfter(c.date, i + 1 - Number(c.date.slice(5,7)));
    const link = action('month-link', (i+1) + ' 月', '開啟 ' + (i+1) + ' 月', () => c.onNavigate(date,'month'));
    link.append(arrow(false));
    panel.append(link, monthGrid(c,start,plus(monthAfter(start,1),-1),true));
    grid.append(panel);
  }
  return grid;
}

function rovingDates(c) {
  c.shell.addEventListener('keydown', ev => {
    const d = ev.target.dataset.calDate;
    const offset = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-7, ArrowDown:7}[ev.key];
    if (!d || !offset || ev.shiftKey || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    ev.preventDefault();
    const next = clamp(plus(d,offset));
    const b = c.shell.querySelector('[data-cal-date="' + next + '"]');
    if (b) {
      ev.target.tabIndex = -1;
      b.tabIndex = 0;
      b.focus();
    } else c.onNavigate(next,c.view);
  });
}

// Split overlapping intervals into independent clusters. Only appointments
// inside a cluster share its width. Reserve enough hit area for short events.
function layout(items, d) {
  const slots = [];
  for (const e of items) {
    if (e.allDay) continue;
    const start = e.date === d ? minutes(e.start) : 0;
    const end = (e.endDate || e.date) === d ? minutes(e.end) : 1440;
    const top = Math.min(start, 1420);
    slots.push({e, top, end: Math.min(1440, Math.max(end, top+20))});
  }
  slots.sort((a,b) => a.top - b.top || b.end - a.end);
  let group, until = 0, count = 1;
  for (const slot of slots) {
    if (!group || until <= slot.top) group = [];
    const unused = group.findIndex(end => end <= slot.top);
    slot.col = unused < 0 ? group.length : unused;
    group[slot.col] = slot.end;
    slot.group = group;
    count = Math.max(count, group.length);
    until = Math.max(until, slot.end);
  }
  return {slots, count};
}

function timeline(c, first, last) {
  const scroll = el('div','scroll');
  scroll.tabIndex = 0;
  scroll.setAttribute('role', 'region');
  scroll.setAttribute('aria-label', '行程時間軸，台北時間');
  const header = el('div','band');
  const axis = el('div','axis');
  const frame = el('div','frame');
  const head = el('div','corner');
  const scale = el('div','scale');
  const todayTime = taipei().time;
  const columns = ['3.25rem'];
  let earliest = 480, hasAllDay = false, selected;
  for (let hour = 0; hour < 24; hour++) scale.append(el('span', 'hour', two(hour) + ':00'));
  header.append(head);
  axis.append(scale);
  for (let d = first; d <= last; d = plus(d,1)) {
    const items = c.items(d).list;
    const block = el('div','day');
    const lane = el('div','lane');
    const {slots, count} = layout(items,d);
    columns.push('minmax(' + Math.max(110,count*68) + 'px,1fr)');
    if (clamp(d) === d) {
      lane.dataset.calDrop = d;
      block.dataset.calDrop = d;
      if (d === c.date) selected = block;
      const link = action('day-link', '週' + weekdays[weekday(d)] + '  ' + shortDate(d), labelDate(d) + '檢視', () => c.onNavigate(d,'day'));
      if (d === c.today) {
        link.setAttribute('aria-current','date');
        const indicator = el('span','now');
        indicator.style.top = percent(minutes(todayTime));
        lane.append(indicator);
      }
      const top = el('div','day-top');
      top.append(link, action('create','+',labelDate(d) + '新增行程', () => c.onAdd(d)));
      block.append(top);
      const all = el('div','all');
      for (const e of items) {
        if (!e.allDay) continue;
        all.append(appointment(c,e,d));
        hasAllDay = true;
      }
      block.append(all);
      for (const {e, top, end, col, group} of slots) {
        const b = appointment(c,e,d,true);
        b.style.top = percent(top);
        b.style.height = 'calc(' + percent(end-top) + ' - 2px)';
        b.style.left = 'calc(' + (col/group.length*100) + '% + 2px)';
        b.style.width = 'calc(' + (100/group.length) + '% - 4px)';
        if (end - top < 42) b.classList.add('cal-brief');
        if (end - top > 180) b.classList.add('cal-long');
        earliest = Math.min(top, earliest);
        lane.append(b);
      }
      lane.addEventListener('click', ev => {
        if (ev.target !== lane) return;
        const rect = lane.getBoundingClientRect();
        const t = Math.max(0, Math.min(95, Math.floor((ev.clientY - rect.top)/rect.height*96)));
        c.onAdd(d,clock(t * 15));
      });
    }
    header.append(block);
    axis.append(lane);
  }
  head.append(el('span', 'zone', '台北'));
  if (hasAllDay) head.append(el('span', 'all-label', '全天'));
  frame.style.setProperty('--cal-cols', columns.join(' '));
  frame.append(header, axis);
  scroll.append(frame);
  c.sticky = header;
  c.scroll = scroll;
  c.position = () => {
    scroll.scrollTop = Math.floor(Math.max(earliest - 35, 0)/60) * scale.offsetHeight/24;
    if (selected) scroll.scrollLeft = Math.max(0, selected.offsetLeft - (scroll.clientWidth + scale.offsetWidth - selected.offsetWidth)/2);
  };
  return scroll;
}

export function renderCalendar(root, options) {
  const {date, view} = options;
  const [first,last] = windowFor(date,view);
  const previous = sessions.get(root.firstElementChild);
  previous?.cancel?.();
  const key = view + first;
  const before = previous?.key === key && previous.scroll;
  const scroll = before && [before.scrollLeft, before.scrollTop];
  const current = root.contains(document.activeElement) && document.activeElement;
  const shell = el('section','shell');
  shell.setAttribute('aria-label', '行事曆');
  const c = {...options, shell, key, items:indexEvents(options.events,first,last,view)};
  sessions.set(shell, c);
  // After a drag some engines dispatch click to the *drop cell*, where a
  // normal click opens a new event. Swallow that click, never the next tap.
  shell.addEventListener('pointerdown', () => { c.ignoreClick = false; }, true);
  shell.addEventListener('click', ev => {
    if (c.ignoreClick && ev.detail !== 0) {
      ev.stopPropagation();
      ev.preventDefault();
    }
    c.ignoreClick = false;
  }, true);
  shell.append(toolbar(c,first,last));
  if (view === 'year' || view === 'month') {
    shell.append(view === 'year' ? annual(c,first) : monthGrid(c, first,last,false));
    rovingDates(c);
  } else shell.append(timeline(c, first,last));
  const hint = el('p','hint', view === 'year' ? '按月份查看月曆，按日期查看當日行程。'
    : '點選行程編輯，拖曳可移動。');
  if (view !== 'year') hint.append(el('span','keys','按住 Shift 搭配左右鍵移動一天，上下鍵調整 15 分鐘，全天行程則移動一週。'));
  shell.append(hint);
  root.replaceChildren(shell);
  for (let node=root; node && node !== document.body; node=node.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(node).overflowY)) {
      c.outer = node;
      break;
    }
  }
  if (c.scroll) {
    const position = () => {
      if (!shell.isConnected) return;
      if (scroll) c.scroll.scrollTo(...scroll);
      else c.position();
    };
    if (c.scroll.clientWidth) position();
    else requestAnimationFrame(position);
  }
  if (current) {
    const id = current.dataset.nav;
    if (id) Array.from(shell.querySelectorAll('[data-nav]')).find(b => b.dataset.nav === id)?.focus({preventScroll:true});
    else if (current.dataset.calDate) shell.querySelector('[data-cal-date="' + date + '"]')?.focus({preventScroll:true});
    else if (current === previous?.scroll) c.scroll?.focus({preventScroll:true});
  }
}
