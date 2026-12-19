import {shift,distance,taipei,weekday,monthDay,inDay,category,move,upcoming} from './shared.mjs';
import {expandEvents} from './recurrence.mjs';
import {changeSet,readRows,importPlan,importSet} from './data.mjs';
import {renderCalendar} from './calendar.mjs';
import {renderSecretary} from './secretary.mjs';
import {createStudio} from './studio.mjs';
import {createEditor} from './editor.mjs';
import {exportCalendar,importCalendar} from './ical.mjs';

const $=id=>document.getElementById(id);
const paths={
  moon:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z',
  lock:'M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3 M12 14v3',
  calendar:'M4 5h16v16H4z M4 10h16 M8 3v4 M16 3v4 M8 14h1 M12 14h1 M16 14h1 M8 17h1 M12 17h1',
  plus:'M12 5v14 M5 12h14',check:'m5 12 5 5 9-10',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1 1 M18 18l1 1 M5 19l1-1 M18 6l1-1',
  stars:'M10 4q0 8 8 9-8 1-8 9-1-8-8-9 7-1 8-9Z M19 2v6 M16 5h6',
  sync:'M4 12a8 8 0 0 1 14-5l2 2 M20 4v5h-5 M20 12A8 8 0 0 1 6 17l-2-2 M4 20v-5h5',
  play:'M7 4l13 8-13 8z',upload:'M12 16V3 M7 8l5-5 5 5 M4 15v5h16v-5',
  download:'M12 3v13 M7 11l5 5 5-5 M4 15v5h16v-5'
};
function icon(key){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const path=document.createElementNS(svg.namespaceURI,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  svg.classList.add('glyph');path.setAttribute('d',paths[key]);svg.append(path);return svg;
}
function el(tag,cls,text){
  const n=document.createElement(tag);n.className=cls;
  if(text!=null)n.textContent=text;
  return n;
}
function button(cls,label,action,glyph){
  const b=el('button',cls,glyph?null:label);
  b.type='button';
  if(glyph){b.title=label;b.setAttribute('aria-label',label);b.append(icon(glyph));}
  b.addEventListener('click',action);return b;
}
document.querySelectorAll('[data-icon]').forEach(n=>n.prepend(icon(n.dataset.icon)));
$('theme').onclick=()=>{
  const html=document.documentElement;
  html.dataset.mode=html.dataset.mode==='dark'?'light':'dark';
  try{localStorage.setItem('today-mode',html.dataset.mode);}catch{}
};
const tabs={home:'今日',calendar:'行事曆',secretary:'YUKI 私人秘書',transfer:'匯入與匯出'};
let session=null,connect,toastTimer;
function inform(message){
  $('toast').textContent=message;$('toast').hidden=false;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4200);
}
let detached;
function stopDetached(){
  detached?.destroy();
  detached=null;
  $('stop').hidden=true;
}
$('stop').onclick=stopDetached;
function idleLock(){
  const studio=session?.studio;
  if(studio?.detach(()=>{
    stopDetached();
    inform('本輪專注完成。');
  })){
    detached=studio;
    session.studio=null;
    $('stop').hidden=false;
  }
  locked('已因閒置登出。');
}
function locked(message='已鎖定，請重新登入。'){
  const old=session; session=null;
  old?.sync?.close();old?.secretary?.destroy();old?.studio?.destroy();old?.editor?.destroy();
  if(old){old.rows=[];old.list=[];old.email='';old.events=[];old.focus=null;old.focusTitle='';}
  clearTimeout(toastTimer);
  for(const id of ['heading','status','items','progress','soon','countdowns','intro','studio','calendar','secretary','modal','preview','google','toast','warning'])$(id).replaceChildren();
  for(const id of ['desk','nav','exit','status','toast','warning','preview'])$(id).hidden=true;
  $('file').value='';closeGoogle();
  $('gate').hidden=false;$('message').textContent=message;
  $('sign').disabled=!connect;
  if(!document.hidden)$('sign').focus({preventScroll:true});
}
function configure(){
  if(window.top!==window.self){$('message').textContent='請直接開啟工作台。';return;}
  import('./sync.mjs').then(module=>{
    connect=module.connect;$('sign').disabled=false;
  }).catch(()=>{$('message').textContent='登入元件未載入。請確認網路連線，重新整理後再試。';});
}
configure();
function status(s){
  $('status').textContent=s.online?(s.pending?'儲存中…':'已連線'):'離線 · 暫停儲存';
  $('status').classList.toggle('offline',!s.online);
}
$('sign').onclick=()=>{
  if(session||!connect)return;
  $('sign').disabled=true;
  $('message').textContent='請在 Google 視窗選擇帳號。';
  const s=session={pane:'home',view:'month',date:taipei().date,rows:[],events:[],list:[],
    online:false,pending:false,last:Date.now(),today:taipei().date};
  try{
    s.sync=connect({
      wait(){if(session===s)$('message').textContent='正在驗證私人工作台權限…';},
      fail(reason){if(session===s)locked(reason);},
      status(online){if(session===s){s.online=online;status(s);}},
      data(rows,email){
        if(session!==s)return;
        const {records,damaged}=readRows(rows);
        for(const e of records){
          if(e.registered&&e.category==='exam') e.title=e.title.replace(/[（(]已報名[）)]$/u,'')||e.title;
        }
        s.rows=records;
        if(!s.email){
          stopDetached();
          s.last=Date.now();s.email=email;
          $('gate').hidden=true;
          for(const id of ['desk','nav','exit','status'])$(id).hidden=false;
          s.editor=createEditor($('modal'),{
            onSave:(draft,o,scope)=>save(s,draft,o,scope),
            onDelete:(o,scope)=>save(s,null,o,scope),onFocus:e=>startFocus(s,e),
            getEvents:()=>s.pane==='calendar'?s.list:s.events
          });
          s.studio=createStudio($('studio'),{onClear:()=>{s.focus=null;},onFinish:(e,n)=>{
            if(session!==s)return;
            inform(n+' 分鐘專注結束，休息一下吧。');
            const item=e&&s.events.find(x=>x.id===e.id);
            if(item&&!item.done&&!document.querySelector('dialog[open]')&&s.pane==='home')edit(s,item);
          }});
        }
        $('warning').hidden=!damaged;
        $('warning').textContent=damaged?'有 '+damaged+' 筆格式異常，已略過。請先檢查資料再匯出。':'';
        render(s);
      }
    });
  }catch{locked('登入元件無法啟動，請更新瀏覽器後再試。');}
};
$('exit').onclick=()=>locked();
function windowEvents(rows,date){
  const year=Number(date.slice(0,4));
  return expandEvents(rows,Math.max(1901,year-1)+'-01-01',Math.min(2099,year+1)+'-12-31');
}
function openPane(pane){
  if(!session?.email)return;
  const s=session;
  if(s.pane!==pane){
    s.pane=pane;
    if(pane!=='transfer'){clearPreview();closeGoogle();}
    window.scrollTo(0,0);
  }
  render(s);$('heading').focus({preventScroll:true});
}
function navigate(date,view){
  const s=session;if(!s?.email)return;
  s.date=date;s.view=view;
  if(s.pane==='calendar')drawCalendar(s);else openPane('calendar');
}
function drawCalendar(s){
  const year=+s.date.slice(0,4);
  const from=year===1901?'1901-01-01':(year-1)+'-11-01', to=year===2099?'2099-12-31':(year+1)+'-02-28';
  s.list=expandEvents(s.rows,from,to);
  renderCalendar($('calendar'),{view:s.view,date:s.date,today:s.today,events:s.list,
    onNavigate:navigate,onEdit:e=>edit(s,e),onAdd:(date,start)=>s.editor.open({date,start}),
    onMove:(e,date,start)=>edit(s,e,move(e,date,start))});
}
function render(s){
  if(session!==s||!s.email)return;
  const {date,time}=taipei();s.today=date;s.time=time;
  $('daylabel').textContent=date.slice(0,4)+' 年 '+ monthDay(date)+'　星期'+weekday(date)+'  ·  台北 '+time;
  $('heading').textContent=s.pane==='home'?(time<'05:00'?'夜深了':time<'12:00'?'早安':time<'18:00'?'午安':'晚安')+'，Niansia':tabs[s.pane];
  for(const pane of Object.keys(tabs))$(pane).hidden=pane!==s.pane;
  document.querySelectorAll('[data-pane]').forEach(b=>{
    if(b.dataset.pane===s.pane)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  });
  status(s);
  try{
    s.events=windowEvents(s.rows,date);
    // Keep distant one-off deadlines (and the first future series date)
    // available without expanding infinite recurrences across decades.
    const edge=(+date.slice(0,4)+1)+'-12-31';
    for(const row of s.rows){
      if(row.date>edge&&row.deadline&&!row.done){
        const first=expandEvents([row],row.date,row.date)[0];
        if(first)s.events.push(first);
      }
    }
    if(s.focus){
      const target=[...s.events,...s.list].find(e=>e.id===s.focus);
      if(!target||target.done){s.studio.clear();s.focus=null;}
      else if(s.focusTitle!==target.title){s.studio.focus(target);s.focusTitle=target.title;}
    }
    const context={today:date,now:time,events:s.events};
    if(s.secretary)s.secretary.update(context);
    if(s.pane==='home')drawHome(s);
    if(s.pane==='calendar')drawCalendar(s);
    if(s.pane==='secretary'&&!s.secretary){
      s.secretary=renderSecretary($('secretary'),{...context,onDraft:d=>s.editor.open(d),onEdit:e=>edit(s,e),
        onNavigate:navigate,onFocus:e=>startFocus(s,e)});
    }
  }catch(error){
    $('warning').hidden=false;
    $('warning').textContent=error instanceof RangeError?'重複行程超出一次可顯示的數量，請縮短系列。':'這個檢視未能載入，請重新登入。';
  }
}
function edit(s,e,draft=e){
  if(session!==s)return;
  s.editor.open(draft,e,e.series?s.rows.find(row=>row.id===e.series):null);
}
async function write(s,changes){
  if(s!==session||s.pending||!s.online)throw new Error('目前無法寫入，請等待同步連線。');
  s.pending=true;status(s);
  try{await s.sync.write(changes);}
  finally{if(session===s){s.pending=false;status(s);}}
}
async function save(s,item,original,scope){
  const changes=changeSet(s.rows,item,original,scope);
  await write(s,changes);
  if(session===s)inform(item?'已儲存並同步。':'已刪除行程。');
}
function startFocus(s,e){
  if(session!==s)return;
  s.focus=e.id;s.focusTitle=e.title;s.studio.focus(e);
  openPane('home');
  $('studio').scrollIntoView({block:'center'});
  $('studio').querySelector('.studio-primary')?.focus({preventScroll:true});
}
function timeLabel(e){
  if(e.allDay)return '全天';
  return e.start+' – '+(e.endDate===e.date?'':e.endDate.slice(5)+' ')+e.end;
}
function eventRow(s,e,showDate){
  const cat=category(e.category);
  const li=el('div','taskrow'+(e.done?' done':''));
  const mark=button('mark',(e.done?'重新開啟 ':'完成 ')+e.title,async()=>{
    mark.disabled=true;
    try{await save(s,{...e,done:!e.done},e,'one');}catch(err){inform(err.message);mark.disabled=false;}
  },'check');
  mark.setAttribute('aria-pressed',String(e.done));
  const detail=button('entry','',()=>edit(s,e));
  const stamp=showDate?e.date.slice(5).replace('-','/')+' 週'+weekday(e.date):e.allDay?'全天':e.date===s.today?e.start:'跨日';
  const text=el('span','entry-body');
  const meta=el('small','meta');
  const tag=el('span','tag',cat.label);tag.style.setProperty('--color',cat.color);
  meta.append(tag,document.createTextNode([e.allDay&&!showDate?'':timeLabel(e),Number.isInteger(e.progress)?'進度 '+e.progress+'%':'',e.location||e.project,e.repeat!=='none'?'重複':''].filter(Boolean).join(' · ')));
  text.append(el('strong','',e.title),meta);
  detail.append(el('span','when',stamp),text);
  li.append(mark,detail,button('mini','專注於 '+e.title,()=>startFocus(s,e),'play'));
  return li;
}
function drawHome(s){
  const todays=s.events.filter(e=>inDay(e,s.today)),finished=todays.filter(e=>e.done).length;
  const soon=s.events.filter(e=>e.date>s.today&&e.date<=shift(s.today,7)&&!e.done);
  const next=todays.find(e=>!e.done&&!e.allDay&&(e.endDate>s.today||e.end>s.time));
  const total=todays.length;
  $('intro').textContent=next?((next.date<s.today||next.start<=s.time?'現在進行中':'下一件事在 '+next.start)+' · '+next.title):
    total>finished?'還有 '+(total-finished)+' 件事。挑一件，我陪你專心做完。':
    total?'今天的行程都完成了，好好休息吧。':'今天還沒有安排。要不要留一段時間給自己？';
  const progress=el('progress',''); progress.max=total||1;progress.value=finished;
  progress.setAttribute('aria-label','今日完成進度');
  $('progress').replaceChildren(progress,el('span','',finished+' / '+total+' 完成'));
  $('progress').hidden=!total;
  const fill=(id,events,dated,empty)=>{
    const box=$(id);box.replaceChildren(...events.slice(0,dated?6:100).map(e=>eventRow(s,e,dated)));
    if(!events.length)box.append(el('p','empty',empty));
    const rest=events.length-box.children.length;
    if(rest>0)box.append(button('textlink','再看 '+rest+' 筆',()=>box.replaceChildren(...events.map(e=>eventRow(s,e,dated)))));
  };
  fill('items',todays,false,'今天沒有行程。');
  fill('soon',soon,true,'接下來一週還有空檔。');
  const box=$('countdowns'),due=upcoming(s.events,s.today);
  box.replaceChildren();
  if(!due.length)box.append(el('p','empty','把考試、投稿或任務設成倒數，就能在這裡追蹤。'));
  function countdown(e){
    const day=distance(s.today,e.endDate);
    const b=button('due','',()=>edit(s,e)),body=el('span','due-body');
    body.append(el('strong','',e.title.replace(/[（(]已報名[）)]$/u,'')),el('small','',
      monthDay(e.endDate)+(e.allDay?'':' '+e.end)+(e.registered?' · 已報名':'')));
    b.append(body,el('b','days',day===0?'今天':day===1?'明天':day+' 天'));
    return b;
  }
  const exams=due.filter(e=>e.category==='exam'&&e.registered);
  const preview=new Set([...due.slice(0,5),...exams.slice(0,5)]);
  for(const e of due)if(preview.has(e))box.append(countdown(e));
  if(due.length>preview.size)box.append(button('textlink','顯示全部 '+due.length+' 筆',()=>box.replaceChildren(...due.map(countdown))));
}
for(const b of document.querySelectorAll('[data-pane]'))b.onclick=()=>openPane(b.dataset.pane);
$('add').onclick=()=>session.editor.open({date:session.pane==='calendar'?session.date:session.today});
$('deadline').onclick=()=>session.editor.open({date:session.today,category:'paper',allDay:true,deadline:true});
$('full').onclick=()=>navigate(session.today,'day');
$('week').onclick=()=>navigate(session.today,'week');
$('ask').onclick=()=>openPane('secretary');

function clearPreview(){
  $('file').value='';$('preview').replaceChildren();$('preview').hidden=true;
}
$('choose').onclick=()=>$('file').click();
$('file').onchange=async ()=>{
  const file=$('file').files[0],s=session;
  if(!file||!s?.email)return;
  clearPreview();
  try{
    if(file.size>2097152)throw new Error('請選擇小於 2 MiB 的 .ics 檔。');
    const parsed=importCalendar(await file.text());
    if(session!==s||s.pane!=='transfer')return;
    // Recognise previously entered, all-day registration markers even if
    // another calendar has removed our private X-TODAY fields.
    const existing=new Set(s.rows.filter(e=>e.allDay&&e.category==='exam'&&e.registered)
      .map(e=>JSON.stringify([e.date,e.title])));
    const candidates=parsed.events.filter(e=>!e.allDay||!/[（(]已報名[）)]$/u.test(e.title)||
      !existing.has(JSON.stringify([e.date,e.title.replace(/[（(]已報名[）)]$/u,'')])));
    const {duplicates:dupes,additions}=importPlan(s.rows,candidates);
    const duplicates=dupes+parsed.events.length-candidates.length;
    const preview=$('preview'),list=el('div','import-list');
    preview.hidden=false;
    preview.append(el('p','',additions.length+' 筆可匯入，已略過 '+duplicates+' 筆重複和 '+parsed.skipped+' 筆不支援的行程。'));
    const controls=additions.map(e=>{
      const row=el('label','');const input=el('input','');input.type='checkbox';input.checked=true;
      row.append(input,el('span','',e.date+'  '+timeLabel(e)+'  '+e.title));list.append(row);return input;
    });
    const cancel=button('subtle','取消',clearPreview);
    if(additions.length){
      const send=button('primary','確認匯入',async()=>{
        const chosen=additions.filter((_,i)=>controls[i].checked);
        const fresh=importPlan(s.rows,chosen).additions;
        if(!fresh.length){inform('沒有選取新行程。');return;}
        send.disabled=true;
        try{
          windowEvents([...s.rows,...fresh.map((e,i)=>({...e,id:'import'+i}))],s.today);
          await write(s,importSet(fresh));
          if(session===s){clearPreview();inform('已匯入 '+fresh.length+' 筆行程。');}
        }catch(err){if(session===s){inform(err.message);send.disabled=false;}}
      });
      preview.append(button('textlink','全選／取消全選',()=>{
        const checked=controls.some(c=>!c.checked);
        controls.forEach(c=>c.checked=checked);
      }),list,send);
    }
    preview.append(cancel);
  }catch(err){if(session===s)inform(err instanceof RangeError||err.message.includes('行程')?err.message:'無法解析這份檔案。');}
};
$('download').onclick=()=>{
  if(!session?.rows.length){inform('目前沒有行程可匯出。');return;}
  try{
    const link=el('a','');
    link.download='today-'+session.today+'.ics';
    link.href=URL.createObjectURL(new Blob([exportCalendar(session.rows)],{type:'text/calendar;charset=utf-8'}));
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
  }catch{inform('有不支援的日期或重複規則，無法完整匯出。');}
};
function closeGoogle(){
  $('google').replaceChildren();$('embed').lastChild.textContent='載入私人日曆';
}
$('embed').onclick=()=>{
  if($('google').firstChild){closeGoogle();return;}
  if(!session?.email)return;
  const f=el('iframe','google-frame');f.title='私人 Google 日曆';f.referrerPolicy='no-referrer';
  const params=new URLSearchParams({src:session.email,ctz:'Asia/Taipei',hl:'zh_TW',mode:'AGENDA',showPrint:'0',showCalendars:'0'});
  f.src='https://calendar.google.com/calendar/embed?'+params;
  $('google').replaceChildren(f);$('embed').lastChild.textContent='關閉日曆';
};

const expired=s=>Date.now()-s.last>30*60000;
for(const event of ['keydown','pointerdown','wheel','touchstart'])document.addEventListener(event,e=>{
  if(e.isTrusted&&session?.email){
    if(expired(session))idleLock();else session.last=Date.now();
  }
},{capture:true,passive:true});
function tick(){
  const s=session;
  if(!s?.email)return;
  if(expired(s))return idleLock();
  const {date,time}=taipei();
  if(date!==s.today||(s.time!==time&&s.pane!=='calendar'))render(s);
  else if(s.time!==time){s.time=time;$('daylabel').textContent=$('daylabel').textContent.replace(/\d\d:\d\d$/,time);}
}
setInterval(tick,15000);
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)tick();
  document.documentElement.classList.toggle('covered',document.hidden&&!!session?.email);
});
window.addEventListener('pagehide',()=>{stopDetached();if(session)locked();});
window.addEventListener('pageshow',()=>{if(!document.hidden)document.documentElement.classList.remove('covered');});
