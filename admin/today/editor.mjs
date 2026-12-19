import {categories, category, taipei, hhmm, minutes, move, shift} from './shared.mjs';

import {supportsProgress, validProgress} from './data.mjs';

const FIRST = '1901-01-01', LAST = '2099-12-31';
const cycles = {none:'不重複', daily:'每天', weekly:'每週', monthly:'每月', yearly:'每年'};
function day(d) {
  if (!/^\d{4}-\d\d-\d\d$/.test(d) || d < FIRST || d > LAST) return false;
  const ms = Date.parse(d);
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0,10) === d;
}
const time = t => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t);
const startKey = e => e.date + (e.allDay ? '00:00' : e.start);
const endKey = e => e.endDate + (e.allDay ? '24:00' : e.end);
function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = 'edit-' + cls;
  if (text != null) n.textContent = text;
  return n;
}
function button(cls, label, run) {
  const b = el('button',cls,label);
  b.type = 'button';
  b.addEventListener('click',run);
  return b;
}
function row(...nodes) {
  const group = el('div','row');
  group.append(...nodes);
  return group;
}
function field(label, control) {
  const wrap = el('label','field');
  wrap.append(el('span','label',label), control);
  return wrap;
}
function toggle(label, control) {
  const wrap = el('label','toggle');
  wrap.append(control,el('span','caption',label));
  return wrap;
}
function message(cls, role) {
  const note = el('p',cls);
  note.setAttribute('role',role);
  return note;
}

function defaults(source) {
  const now = taipei();
  const date = source.date || now.date;
  const next = date === now.date ? Math.min(1410,Math.ceil((minutes(now.time)+1)/30)*30) : 540;
  const start = (source.allDay && source.start === '00:00') ? '09:00' : source.start || hhmm(next);
  const endMinutes = minutes(start) + 60;
  const overnight = !source.allDay && !source.end && endMinutes >= 1440;
  const endDate = source.endDate || (overnight && day(date) && date !== LAST ? shift(date,1) : date);
  const end = (source.allDay && source.end === '23:59') ? hhmm(endMinutes) : source.end || hhmm(endMinutes);
  const kind = Object.hasOwn(categories,source.category) ? source.category : 'task';
  return {...source, date, endDate, start, end, category:kind,
    deadline:source.deadline ?? ['exam','paper'].includes(kind)};
}

function makeFields(source, original, scope, detached, getEvents) {
  const draft = defaults(source);
  const panel = el('div','panel');
  const controls = {};
  const remember = (key, input) => {
    controls[key] = input;
    input.name = key;
    if (input.type === 'checkbox') input.checked = !!draft[key];
    else input.value = draft[key] ?? '';
    return input;
  };
  function input(key, type, max) {
    const node = el(type === 'textarea' ? 'textarea' : 'input');
    if (type !== 'textarea') node.type = type;
    if (type === 'date') { node.min = FIRST; node.max = LAST; }
    if (max) node.maxLength = max;
    if (['text','textarea'].includes(type)) {
      node.spellcheck = false;
      node.autocomplete = 'off';
    }
    return remember(key,node);
  }
  function select(key, pairs) {
    const node = el('select');
    for (const [value,name] of pairs) node.add(new Option(name,value));
    remember(key,node);
    if (!node.value) node.selectedIndex = 0;
    return node;
  }

  const title = input('title','text',160);
  title.required = true;
  title.placeholder = '行程名稱';
  const kind = select('category',Object.keys(categories).map(k => [k,category(k).label]));
  const deadline = input('deadline','checkbox');
  const allDay = input('allDay','checkbox');
  const registered = toggle('已報名',input('registered','checkbox'));
  const done = toggle('已完成',input('done','checkbox'));
  const progress = input('progress','number');
  Object.assign(progress,{min:'0',max:'100',step:'1',inputMode:'numeric',placeholder:'選填'});
  const percent = el('label','percent');
  percent.append('進度',progress,'%');
  const flags = row(toggle('全天',allDay),toggle('截止倒數',deadline),registered,done,percent);
  flags.classList.add('edit-flags');
  const date = input('date','date'), endDate = input('endDate','date');
  const start = input('start','time'), end = input('end','time');
  date.required = endDate.required = start.required = end.required = true;
  const startLabel = field('開始時間',start), endLabel = field('結束時間',end);
  const times = row(field('開始日期',date),field('結束日期',endDate),startLabel,endLabel);
  const overlap = message('overlap','status');
  const repeat = select('repeat',Object.entries(cycles));
  const until = input('until','date');
  const untilLabel = field('重複至（可留空）',until);
  const schedule = row(field('重複',repeat),untilLabel);
  schedule.hidden = detached;
  const rule = el('p','rule');
  const location = input('location','text',240);
  const project = field('GitHub 專案（選填）',input('project','text',240));
  controls.project.placeholder = 'owner/repository';
  const notes = input('notes','textarea',4000);
  notes.rows = 3;
  const main = row(field('名稱',title),field('分類',kind));
  main.classList.add('edit-main');
  panel.append(main, flags, times, overlap, schedule, rule, field('地點',location), project, field('備註',notes));

  function read() {
    const item = {};
    for (const [key,node] of Object.entries(controls)) {
      item[key] = node.type === 'checkbox' ? node.checked : node.value;
    }
    if (item.allDay) { item.start = '00:00'; item.end = '23:59'; }
    item.progress = supportsProgress(item.category) && progress.value !== '' ? progress.valueAsNumber : undefined;
    if (item.category !== 'exam') item.registered = false;
    if (detached) item.repeat = 'none';
    if (item.repeat === 'none') item.until = '';
    return item;
  }
  function checkTime(e) {
    if (!day(e.date)) return ['date','請選擇 1901 至 2099 年間的開始日期。'];
    if (!day(e.endDate)) return ['endDate','請選擇 1901 至 2099 年間的結束日期。'];
    if (e.endDate < e.date) return ['endDate','結束日期不能早於開始日期。'];
    if (!time(e.start)) return ['start','請填寫開始時間。'];
    if (!time(e.end)) return ['end','請填寫結束時間。'];
    if (endKey(e) <= startKey(e)) return ['end','結束時間須晚於開始時間。跨日行程請調整結束日期。'];
  }
  function validate(e) {
    if (!e.title.trim()) return ['title','請填寫行程名稱。'];
    for (const key of ['title','location','project','notes']) {
      const max = controls[key].maxLength;
      if (e[key].length > max) return [key,'這個欄位最多可填寫 ' + max + ' 字。'];
      if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(e[key])) return [key,'請移除無法顯示的控制字元。'];
    }
    if (supportsProgress(e.category) && (progress.validity.badInput ||
      (e.progress !== undefined && !validProgress(e.progress)))) {
      return ['progress','進度須為 0 至 100 之間的整數，也可以留空。'];
    }
    const invalid = checkTime(e);
    if (invalid) return invalid;
    if (e.repeat !== 'none' && (until.validity.badInput || (e.until && (!day(e.until) || e.until < e.date)))) {
      return ['until','重複截止日期不能早於開始日期，最晚可到 2099 年 12 月 31 日。'];
    }
  }
  function warn(e) {
    overlap.textContent = '';
    if (checkTime(e)) return;
    const from = startKey(e), to = endKey(e), conflicts = [];
    for (const other of getEvents()) {
      if (other.done || (original && other.id === original.id)) continue;
      if (scope === 'series' && source.id && (other.series === source.id || other.id === source.id)) continue;
      if (startKey(other) < to && endKey(other) > from) conflicts.push(other.title);
    }
    if (!conflicts.length) return;
    const tail = conflicts.length > 2 ? ' 等 ' + conflicts.length + ' 項行程' : '';
    const who = conflicts.slice(0,2).map(t => '「' + t + '」').join('、');
    overlap.textContent = (e.repeat === 'none' ? '這段時間' : '首次排程') + '與' + who + tail + '重疊，仍可儲存。';
  }
  function sync() {
    const e = read();
    registered.hidden = e.category !== 'exam';
    percent.hidden = progress.disabled = !supportsProgress(e.category);
    project.hidden = e.category !== 'code' && !e.project;
    start.disabled = end.disabled = startLabel.hidden = endLabel.hidden = e.allDay;
    endDate.min = until.min = day(e.date) ? e.date : FIRST;
    untilLabel.hidden = e.repeat === 'none';
    rule.textContent = e.repeat === 'monthly' ? '每月同一天，遇到沒有這一天的月份會略過。'
      : e.repeat === 'yearly' ? '每年同一天，遇到沒有這一天的年份會略過。' : '';
    warn(e);
  }
  function syncDone() {
    if (supportsProgress(kind.value) && validProgress(progress.valueAsNumber)) {
      controls.done.checked = progress.valueAsNumber === 100;
    }
  }
  progress.addEventListener('input',syncDone);
  let previous = read(), manualDeadline = !!original || source.deadline != null;
  panel.addEventListener('change', ev => {
    if (ev.target === kind || ev.target === progress) syncDone();
    if (ev.target === controls.done && !progress.disabled && progress.value !== '') {
      progress.value = controls.done.checked ? '100' : '0';
    }
    if (ev.target === deadline) manualDeadline = true;
    if (ev.target === kind && !manualDeadline) deadline.checked = ['exam','paper'].includes(kind.value);
    // Moving the start keeps the duration, including overnight appointments.
    if ((ev.target === date || ev.target === start) && day(date.value)
      && (allDay.checked || time(start.value)) && !checkTime(previous)) {
      const moved = move(previous,date.value,start.value);
      endDate.value = moved.endDate;
      if (!allDay.checked) end.value = moved.end;
    }
    previous = read();
    sync();
  });
  sync();
  const snapshot = JSON.stringify(read());
  return {panel, controls, read, validate, dirty:() => JSON.stringify(read()) !== snapshot};
}

export function createEditor(root, {onSave, onDelete, onFocus, getEvents}) {
  let active;
  function destroy() {
    if (!active) return;
    const {dialog} = active;
    active = null;
    dialog.close();
    root.replaceChildren();
  }
  function open(draft = {}, original = null, master = null) {
    if (active?.pending) return;
    destroy();
    const dialog = el('dialog','dialog');
    const session = {dialog,pending:false};
    active = session;
    const form = el('form','form');
    form.autocomplete = 'off';
    form.method = 'dialog';
    form.noValidate = true;
    const header = el('div','header');
    const title = !original ? '新增行程' : ['date','endDate','start','end'].some(k => draft[k] != null && draft[k] !== original[k]) ? '調整行程' : '編輯行程';
    dialog.setAttribute('aria-label',title);
    const dismiss = button('close','×',() => leave('cancel'));
    dismiss.setAttribute('aria-label','關閉');
    header.append(el('h2','title',title),dismiss);
    const body = el('fieldset','body');
    const fields = el('div','fields');
    const scopes = el('div','scopes');
    scopes.setAttribute('role','group');
    scopes.setAttribute('aria-label','編輯範圍');
    const one = button('scope','僅這一次',() => choose('one'));
    const series = button('scope','整個系列',() => choose('series'));
    const scopeNote = el('p','scope-note');
    scopes.append(one,series);
    if (master) body.append(scopes,scopeNote);
    body.append(fields);
    const footer = el('div','footer');
    const error = message('error','alert');
    const actions = el('div','actions');
    const remove = button('remove','刪除',() => leave('delete'));
    const focus = button('focus','開始專注',() => leave('focus'));
    const cancel = button('cancel','取消',() => leave('cancel'));
    const save = el('button','save','儲存');
    save.type = 'submit';
    if (original) actions.append(remove,focus);
    actions.append(cancel,save);
    footer.append(error,actions);
    form.append(header,body,footer);
    dialog.append(form);
    root.append(dialog);

    const panels = {};
    let scope, page, confirm;
    function choose(key) {
      if (scope === key || session.pending || confirm) return;
      scope = key;
      one.setAttribute('aria-pressed',String(key === 'one'));
      series.setAttribute('aria-pressed',String(key === 'series'));
      scopeNote.textContent = key === 'one' ? '儲存後，這一次會成為獨立行程。' : '以下顯示系列的起始日期，變更會套用到整個系列。';
      const source = key === 'series' ? master : {...original,...draft};
      page = panels[key] ??= makeFields(source,original,key,!!master && key === 'one',getEvents);
      fields.replaceChildren(page.panel);
      error.textContent = '';
      body.scrollTop = 0;
    }
    function busy(pending) {
      session.pending = body.disabled = dismiss.disabled = pending;
      for (const b of footer.querySelectorAll('button')) b.disabled = pending;
      form.setAttribute('aria-busy', String(pending));
      save.textContent = pending ? '儲存中…' : '儲存';
      if (pending && confirm) confirm.querySelector('.edit-discard').textContent = '刪除中…';
    }
    function back() {
      if (!confirm) return;
      confirm.remove();
      confirm = null;
      actions.hidden = false;
      body.disabled = false;
      save.focus();
    }
    async function persist(run) {
      if (session.pending || active !== session) return;
      error.textContent = '';
      busy(true);
      try {
        await run();
        if (active === session) destroy();
      } catch (err) {
        if (active !== session) return;
        busy(false);
        back();
        error.textContent = err?.message || '無法儲存變更，請稍後再試。';
      }
    }
    function leave(action) {
      if (session.pending || active !== session) return;
      if (confirm) return back();
      const exit = () => {
        destroy();
        if (action === 'focus') onFocus(original);
      };
      const deleting = action === 'delete';
      if (!deleting && !Object.values(panels).some(p => p.dirty())) return exit();
      error.textContent = '';
      const text = deleting ? scope === 'series' ? '確定刪除整個系列的所有行程？' : master ? '確定只刪除這一次行程？' : '確定刪除這筆行程？'
        : action === 'focus' ? '捨棄未儲存的編輯，並開始專注？' : '捨棄未儲存的編輯？';
      confirm = el('div','confirm');
      const keep = button('back','繼續編輯',back);
      const ok = button('discard',deleting ? '確認刪除' : '捨棄變更',() => deleting ? persist(() => onDelete(original,scope)) : exit());
      const prompt = el('span','prompt',text);
      prompt.setAttribute('role','alert');
      confirm.append(prompt,keep,ok);
      body.disabled = actions.hidden = true;
      footer.append(confirm);
      keep.focus();
    }
    form.addEventListener('submit',ev => {
      ev.preventDefault();
      if (session.pending || confirm) return;
      const item = page.read();
      const problem = page.validate(item);
      if (problem) {
        const [name,text] = problem;
        error.textContent = text;
        const invalid = page.controls[name];
        invalid.setAttribute('aria-invalid','true');
        invalid.focus();
        return;
      }
      for (const key of ['title','location','project']) item[key] = item[key].trim();
      persist(() => onSave(item,original,scope));
    });
    form.addEventListener('input',ev => {
      ev.target.removeAttribute('aria-invalid');
      error.textContent = '';
    });
    dialog.addEventListener('cancel',ev => {
      ev.preventDefault();
      leave('cancel');
    });
    choose('one');
    if (!original && !draft.title) page.controls.title.autofocus = true;
    dialog.showModal();
  }
  return {open,destroy};
}
