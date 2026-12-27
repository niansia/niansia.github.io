/* The "Recently" card on blog/: what was published and merged over the last 30 days.
   Everything is counted from the published feeds and the GitHub snapshot that the Pages
   build refreshes, so nobody has to rewrite it every month. After a quiet stretch the
   window widens until there is something to show. */
(() => {
  'use strict';
  const DAY=864e5, SPANS=[30,60,90,180,365], ENOUGH=3;
  // Posts carry Taiwan dates, so GitHub timestamps are read in the same time zone.
  const taipei=ms=>new Date(ms+8*36e5).toISOString().slice(0,10);
  const generic=/^(open[ -]source|開源貢獻|开源贡献)$/i;
  const plain=s=>s.toLowerCase().replace(/[-_ ]/g,''), same=(a,b)=>plain(a)===plain(b);
  // The first specific tag says what a post is about: AstrBot, pytest, Taiwan Exam…
  const subject=p=>(p.tags||[]).find(tag=>!generic.test(tag))||'';

  function group(rows,key) {
    const out=[];
    for(const row of rows) {
      const name=key(row);
      if(!name) continue;
      const found=out.find(g=>same(g.name,name));
      if(found) found.rows.push(row); else out.push({name,rows:[row]});
    }
    return out.sort((a,b)=>b.rows.length-a.rows.length); // stable: ties stay newest first
  }

  /* entries: posts, notes and log rows, newest first. activity: github-activity.json, or nothing
     while it loads. Returns null when there is nothing at all to report. */
  function summary(entries,activity,now=Date.now()) {
    const written=entries.filter(p=>p.type!=='now'&&p.type!=='qa');
    const dated=rows=>(rows||[]).map(r=>({...r,day:taipei(Date.parse(r.date))}))
      .sort((a,b)=>b.date.localeCompare(a.date));
    const merged=dated(activity?.pulls?.merged), releases=dated(activity?.releases), open=dated(activity?.pulls?.open);
    let result=null;
    for(const days of SPANS) {
      const from=taipei(now-(days-1)*DAY);
      const posts=written.filter(p=>p.date>=from), prs=merged.filter(p=>p.day>=from), tags=releases.filter(r=>r.day>=from);
      const total=posts.length+prs.length+tags.length;
      result={days,from,to:taipei(now),posts,merged:prs,releases:tags,open,topics:group(posts,subject)};
      if(total>=ENOUGH) break;
      if(!total) result=null;
    }
    if(!result) return null;
    // Spell a repository the way the posts do (vllm -> vLLM, taiwan-exam -> Taiwan Exam).
    const names=written.flatMap(p=>p.tags||[]);
    const repoName=row=>{const name=row.repo.split('/').pop();return names.find(tag=>same(tag,name))||name;};
    result.repos=group(result.merged,repoName);
    result.reviewing=group(open,repoName);
    result.releases=result.releases.map(r=>({...r,name:repoName(r)}));
    result.updatedAt=activity?.generatedAt||'';
    return result;
  }

  const api={summary,subject};
  if(typeof module==='object') module.exports=api; else window.NiansiaRecent=api;
})();
