export const categories = {
  paper: ['論文投稿','#b14c7a'], meeting:['會議','#4277bc'], course:['課程','#7962b6'],
  exam:['考試','#ce5249'], research:['研究實驗','#318779'], code:['GitHub 開發','#5675a0'],
  life:['日常','#548241'], date:['私人約會','#bd536e'], task:['待辦','#a26732']
};
export function category(key) {
  const [label,color] = Object.hasOwn(categories,key) ? categories[key] : categories.task;
  return {label,color};
}

const clock = new Intl.DateTimeFormat('sv-SE', {
  year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',
  timeZone:'Asia/Taipei',hourCycle:'h23'
});
export function taipei(d=new Date()) {
  const [date,time]=clock.format(d).split(' ');
  return {date,time};
}
export const shift=(date,n)=>new Date(Date.parse(date+'T00:00Z')+n*86400000).toISOString().slice(0,10);
export const distance=(a,b)=>(Date.parse(b)-Date.parse(a))/86400000;
export const weekday=d=>'日一二三四五六'[new Date(d+'T00:00Z').getUTCDay()];
export function minutes(t) { const [h,m]=t.split(':').map(Number); return h*60+m; }
export const hhmm=n=>String(Math.floor(n/60)%24).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
export const monthDay=d=>Number(d.slice(5,7))+' 月 '+Number(d.slice(-2))+' 日';
export const inDay=(e,date)=>e.date<=date && e.endDate>=date && (e.allDay || date===e.date || e.endDate!==date || e.end!=='00:00');
export const order=(a,b)=>a.date.localeCompare(b.date)||Number(b.allDay)-Number(a.allDay)||a.start.localeCompare(b.start)||a.title.localeCompare(b.title);
export function move(e,date,start=e.start) {
  const span=distance(e.date,e.endDate)*1440 + minutes(e.end)-minutes(e.start);
  if(e.allDay) return {...e,date,endDate:shift(date,distance(e.date,e.endDate))};
  const end=minutes(start)+span;
  return {...e,date,start,endDate:shift(date,Math.floor(end/1440)),end:hhmm(end)};
}
export function upcoming(events,today) {
  const seen=new Set();
  return events.filter(e=>{
    if(e.done||e.endDate<today||!e.deadline||seen.has(e.series||e.id))return false;
    seen.add(e.series||e.id);
    return true;
  }).sort((a,b)=>a.endDate.localeCompare(b.endDate)||a.end.localeCompare(b.end));
}
