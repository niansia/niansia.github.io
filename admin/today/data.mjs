import {categories,shift} from './shared.mjs';
import {splitOccurrence} from './recurrence.mjs';

const validDay=d=>typeof d==='string' && /^\d{4}-\d{2}-\d{2}$/.test(d) &&
  d>='1901-01-01' && d<='2099-12-31' && Number.isFinite(Date.parse(d)) && shift(d,0)===d;
const validTime=t=>typeof t==='string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
const newId=()=>crypto.randomUUID();
const invalid=()=>{throw new Error('行程的日期、時間或資料格式不正確。');};
const object=value=>!!value && typeof value==='object' && !Array.isArray(value);
const flags=['done','registered','deadline','allDay'];
const badText=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

export const supportsProgress=kind=>['research','paper','code'].includes(kind);
export const validProgress=n=>Number.isInteger(n)&&n>=0&&n<=100;

function clean(o) {
  // Validate before using these values as predicates or property names. A
  // string "false" must never bypass the end-time check for a timed event.
  if(!object(o)||flags.some(key=>o[key]!==undefined&&typeof o[key]!=='boolean')||
    typeof o.category!=='string'||(o.until!==undefined&&typeof o.until!=='string')||
    !validDay(o.date)||!validDay(o.endDate)||o.endDate<o.date||!validTime(o.start)||
    !validTime(o.end)||(!o.allDay&&o.date===o.endDate&&o.start>=o.end)||
    !Object.hasOwn(categories,o.category)||!['none','daily','weekly','monthly','yearly'].includes(o.repeat)||
    (o.until&&(!validDay(o.until)||o.until<o.date)))invalid();
  const event={date:o.date,endDate:o.endDate,start:o.start,end:o.end,category:o.category,
    repeat:o.repeat,until:o.repeat==='none'?'':o.until||''};
  for(const [key,max] of Object.entries({title:160,location:240,notes:4000,project:240})){
    const value=o[key]===undefined?'':o[key];
    if(typeof value!=='string'||value.length>max||badText.test(value))invalid();
    event[key]=value.trim();
  }
  if(!event.title)invalid();
  for(const key of flags) event[key]=o[key]===true;
  if(o.progress!==undefined){
    if(!validProgress(o.progress))invalid();
    if(supportsProgress(o.category)){
      event.progress=o.progress;
      event.done=o.progress===100;
    }
  }
  if(o.skips!==undefined&&o.repeat!=='none'){
    if(!object(o.skips))invalid();
    event.skips={};
    for(const date of Object.keys(o.skips)){
      if(!validDay(date)||o.skips[date]!==true)invalid();
      event.skips[date]=true;
    }
  }
  return event;
}
export function readRows(rows){
  const records=[];
  let damaged=0;
  if(rows==null)return {records,damaged};
  if(!object(rows))return {records,damaged:1};
  for(const [id,row] of Object.entries(rows)){
    try{
      if(!object(row))invalid();
      const {revision,payload}=row;
      if(!/^[a-zA-Z0-9_-]{12,80}$/.test(id)||!Number.isSafeInteger(revision)||revision<1||
        typeof payload!=='string'||payload.length>32000)invalid();
      if(payload==='')continue;
      records.push({...clean(JSON.parse(payload)),id,revision});
    }catch{damaged++;}
  }
  return {records,damaged};
}
function entry(item,revision=0){
  if(!Number.isSafeInteger(revision+1)||(item===null&&!revision))invalid();
  const payload=item===null?'':JSON.stringify(clean(item));
  if(payload.length>32000)throw new Error('行程內容太長，請縮短備註或拆分系列。');
  return {revision:revision+1,payload};
}
export function changeSet(records,draft,original,scope){
  if(draft!==null&&!object(draft))invalid();
  if(!original)return {[newId()]:entry(draft)};
  const row=records.find(r=>r.id===(original.series||original.id));
  if(!row||row.revision!==original.revision)throw new Error('其他裝置已變更此行程，請關閉後重新打開。');
  // The agenda sends the old percentage alongside its toggled checkbox.
  // Let an explicit new percentage (or clearing the field) win in the editor.
  if(row.progress!==undefined && typeof draft?.done==='boolean' && draft.done!==row.done &&
    (!Object.hasOwn(draft,'progress') || draft.progress===row.progress)){
    draft={...draft,progress:draft.done?100:0};
  }
  if(original.series && scope!=='series'){
    const [updated,one]=splitOccurrence(row,original,draft,newId());
    const changes={[row.id]:entry(updated,row.revision)};
    if(one)changes[one.id]=entry(one);
    return changes;
  }
  return {[row.id]:entry(draft?{...row,...draft}:null,row.revision)};
}
export function importPlan(records,events){
  // Compare the full editable record. Two meetings can share a start and
  // summary, while differing by location, notes, project or recurrence.
  const signature=e=>JSON.stringify([
    e.title.trim(),e.date,e.endDate,e.allDay?'day':e.start,e.allDay?'day':e.end,
    e.category,e.location||'',e.notes||'',e.project||'',e.progress,!!e.done,!!e.deadline,!!e.registered,
    e.repeat,e.until||'',Object.keys(e.skips||{}).sort()
  ]);
  const seen=new Set(records.map(signature)), additions=[];
  let duplicates=0;
  for(const item of events){
    const e=clean(item);
    const key=signature(e);
    if(seen.has(key)){duplicates++;continue;}
    seen.add(key);additions.push(e);
  }
  return {duplicates,additions};
}
export function importSet(events) {
  if(!Array.isArray(events)||events.length>2000)invalid();
  const changes=Object.fromEntries(events.map(e=>[newId(),entry(e)]));
  if(new TextEncoder().encode(JSON.stringify(changes)).length>6000000)
    throw new Error('資料過大，請分成較小的檔案再匯入。');
  return changes;
}
