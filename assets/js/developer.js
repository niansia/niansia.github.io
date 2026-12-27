/* Public data comes from the Pages build. No client-side GitHub token,
   visitor tracking, or requests to the GitHub API. */
(() => {
  'use strict';
  const language=locale=>(en,tw,cn=tw)=>locale==='en'?en:locale==='zh-TW'?tw:cn;
  const sum=rows=>rows.reduce((a,b)=>a+b.count,0);
  const number=(n,l)=>n.toLocaleString(l);
  const dateTime=(iso,locale)=>new Date(iso).toLocaleString(locale,{
    timeZone:'Asia/Taipei',year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
  const dateFormats=new Map();
  function date(iso,locale) {
    if(!dateFormats.has(locale)) dateFormats.set(locale,new Intl.DateTimeFormat(locale,{
      timeZone:'UTC',month:'short',day:'numeric',year:'numeric'}));
    return dateFormats.get(locale).format(new Date(iso+'T00:00:00Z'));
  }
  const profile='https://github.com/niansia';
  let cached, pending, lastRead=0;
  function load(force=false) {
    if(!force && cached && Date.now()-lastRead<900000) return Promise.resolve(cached);
    if(pending) return pending;
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),10000);
    pending=fetch('/assets/data/github-activity.json',{cache:'no-cache',signal:controller.signal})
      .then(r=>{if(!r.ok) throw Error('Activity '+r.status);return r.json();})
      .then(data=>{
        if(!Array.isArray(data.days)||data.days.length!==365||!Array.isArray(data.repos)||!data.repos.length||
          !Array.isArray(data.languages)||!Array.isArray(data.commits)||!Array.isArray(data.releases)||
          !Number.isFinite(Date.parse(data.generatedAt))) throw Error('Incomplete activity data');
        if(!cached||cached.generatedAt<=data.generatedAt) cached=data;
        lastRead=Date.now();
        return cached;
      }).finally(()=>{clearTimeout(timer);pending=null;});
    return pending;
  }
  function level(n) {return n===0?0:n<3?1:n<6?2:n<12?3:4;}
  function preview(el,locale) {
    if(!el) return;
    const t=language(locale);
    load().then(d=>{
      if(!el.isConnected) return;
      const n=sum(d.days);
      el.textContent=t(`${n} commits in 365 days`,`近 365 天 · ${n} 次提交`);
      const stamp=el.closest('a').querySelector('.dev-stamp');
      stamp.innerHTML=`<span aria-hidden="true">${d.days.slice(-84).map(day=>`<i data-heat="${level(day.count)}"></i>`).join('')}</span>`;
    }).catch(()=>{}); // The normal link still works on a failed prefetch.
  }

  function mount(root,locale,route) {
    const {icon,esc,navLabel}=window.NIANSIA_APP, t=language(locale);
    const all=t('All repositories','全部儲存庫','全部仓库');
    const labels={commits:t('Recent commits','最近提交'),releases:t('Latest releases','版本發布','版本发布')};
    const profileLink=t('View GitHub','前往 GitHub');
    const retry=t('Refresh','重新整理','刷新');
    const find=s=>root.querySelector(s);
    let requested='';
    try {requested=decodeURIComponent(location.hash.split('/')[1]||'');} catch {}
    const current=history.state?.developer;
    let chosen=current?.chosen??requested, range=current?.range||365, tab=current?.tab||'commits';
    let day=current?.day||'', limit=5, expanded=false, snapshot;
    const save=()=>history.replaceState({...history.state,developer:{chosen,range,tab,day}},'',
      route('activity')+(chosen?'/'+encodeURIComponent(chosen):''));
    const repoLink=name=>profile+'/'+encodeURIComponent(name);
    const link=(url,content)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${content} ${icon('upRight')}</a>`;
    root.innerHTML=`<header class="ins-heading"><h1>${t('Developer activity','開發動態','开发动态')}</h1>
      ${link(profile,profileLink)}</header>
      <div class="ins-status"><span role="status">${t('Loading GitHub activity…','讀取 GitHub 動態中…','正在读取 GitHub 动态…')}</span>
        <button data-refresh aria-label="${retry}" title="${retry}"><svg class="icon" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 10a8 8 0 1 0-.6 7M20 4v6h-6" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
      <div class="dev-body" aria-busy="true"><div class="heat-loading"></div></div>`;
    const body=find('.dev-body'), stamp=find('[role=status]'), refresh=find('[data-refresh]');
    const dateCounts=(repo,days)=>repo?days.map(d=>({date:d.date,count:repo.daily[d.date]||0})):days;
    const countText=n=>t(`${n} commit${n===1?'':'s'}`,`${n} 次提交`);
    const daysText=n=>t(`${n} days`,`${n} 天`);
    const total=n=>number(n,locale);
    const colors=['#487bb8','#d88059','#e8ba48','#8967c2','#d05e91','#58a7ac','#a57256','#48639b','#678755'];
    const dot=i=>`<i style="--lang:${colors[i%colors.length]}"></i>`;
    function languages(d) {
      const bytes=d.languages.reduce((s,l)=>s+l.bytes,0);
      const percent=n=>(n/bytes*100).toLocaleString(locale,{maximumFractionDigits:1})+'%';
      return `<h2>${t('Language mix','程式語言占比','编程语言占比')}</h2>
        <div class="language-bar" aria-hidden="true">${d.languages.map((l,i)=>`<i title="${esc(l.name)} · ${percent(l.bytes)}" style="flex:${l.bytes};background:${colors[i%colors.length]}"></i>`).join('')}</div>
        <ul class="language-list">${d.languages.map((l,i)=>`<li title="${total(l.bytes)} B">${dot(i)}${esc(l.name)}<b>${percent(l.bytes)}</b></li>`).join('')}</ul>
        <small class="ins-note">${t('GitHub language bytes across all public, non-fork repositories I own.',
          '依 GitHub 統計的程式碼位元組數計算，涵蓋全部自有公開儲存庫，排除 fork。','按 GitHub 统计的代码字节数计算，涵盖全部自有公开仓库，排除 fork。')}</small>`;
    }

    // Split into two aligned half years on narrow screens instead of requiring
    // horizontal page scrolling. Only one day enters the tab order at a time.
    function calendar(days) {
      const offset=new Date(days[0].date).getUTCDay();
      const weeks=Math.ceil((offset+days.length)/7);
      const weekDay=i=>new Date(Date.UTC(2026,0,4+i)).toLocaleDateString(locale,{timeZone:'UTC',weekday:'narrow'});
      const monthLabel=day=>new Date(day.date).toLocaleDateString(locale,{timeZone:'UTC',month:'short'});
      const half=Math.ceil(weeks/2);
      function group(start,end) {
        const slots=days.map((d,i)=>{
          const week=Math.floor((offset+i)/7);
          if(week<start||week>=end) return '';
          const col=week-start+1;
          let title='';
          // Anchor a month only once, to the week containing its first day.
          if(d.date.endsWith('-01')){
            const first=Math.min(col,end-start-2);
            title=`<span style="grid-column:${first}/span 3;grid-row:1">${monthLabel(d)}</span>`;
          }
          return title+`<button data-date="${d.date}" data-heat="${level(d.count)}" style="grid-column:${col};grid-row:${(i+offset)%7+2}"
            aria-label="${date(d.date,locale)} · ${countText(d.count)}" aria-pressed="${day===d.date}" tabindex="${day===d.date?0:-1}"></button>`;
        }).join('');
        return `<div class="heat-block" style="--weeks:${end-start}"><div class="heat-labels" aria-hidden="true">
          ${[1,3,5].map(n=>`<span style="grid-row:${n+2}">${weekDay(n)}</span>`).join('')}</div>
          <div class="heat-squares">${slots}</div></div>`;
      }
      return `<div class="heat-calendar" role="group" aria-label="${t('Daily commits','每日提交')}">
        ${group(0,half)}${group(half,weeks)}</div>
        <div class="heat-foot">
          <input type="date" data-day value="${day}" min="${days[0].date}" max="${days.at(-1).date}" aria-label="${t('Choose date','選擇日期','选择日期')}">
          <output aria-live="polite"></output>
          <div class="heat-key">${t('Less','少')}${[0,1,2,3,4].map(i=>`<i data-heat="${i}" title="${['0','1–2','3–5','6–11','12+'][i]}"></i>`).join('')}${t('More','多')}</div>
        </div>`;
    }
    function details(value) {
      const d=snapshot.days.find(d=>d.date===value);
      if(!d) return;
      const repos=snapshot.repos.filter(r=>(!chosen||chosen===r.name)&&r.daily[value]).sort((a,b)=>b.daily[value]-a.daily[value]);
      const text=repos.map(r=>`${r.name} × ${r.daily[value]}`).join(' · ');
      const n=repos.reduce((s,r)=>s+r.daily[value],0);
      const hover=d.date===day?'':date(d.date,locale)+' · ';
      find('.heat-foot output').textContent=hover+countText(n)+(text?' · '+text:'');
    }
    function pick(value,focus=false) {
      const prev=find('.heat-squares [tabindex="0"]');
      const next=find(`[data-date="${value}"]`);
      if(!next) return;
      if(prev) {prev.tabIndex=-1;prev.setAttribute('aria-pressed','false');}
      next.tabIndex=0;next.setAttribute('aria-pressed','true');
      if(focus) next.focus({preventScroll:true});
      day=value;find('[data-day]').value=value;details(day);save();
    }

    function ranking() {
      const days=snapshot.days.slice(-range);
      const repos=snapshot.repos.map(r=>({r,n:sum(dateCounts(r,days))})).sort((a,b)=>b.n-a.n);
      const grand=sum(days);
      const openCount=expanded?repos.length:5;
      find('.dev-rank').innerHTML=`<div class="ins-line"><h2>${t('Commits by repository','各儲存庫提交次數','各仓库提交次数')}</h2>
        <select data-range aria-label="${t('Period','統計期間','统计期间')}">${[30,90,365].map(n=>`<option value="${n}" ${range===n?'selected':''}>${daysText(n)}</option>`).join('')}</select></div>
        <div class="repo-bars">${repos.slice(0,openCount).map(({r,n})=>`<button data-repo="${esc(r.name)}" aria-pressed="${r.name===chosen}" title="${esc(r.name)} · ${countText(n)}">
          <span>${esc(r.name)}</span><i><b style="width:${n/(repos[0].n||1)*100}%"></b></i><strong>${total(n)}</strong></button>`).join('')}</div>
        <div class="ins-line"><small>${countText(grand)}</small>${repos.length>5?`<button data-expand aria-expanded="${expanded}">${expanded?t('Show fewer','收合','收起'):t('Show all','展開全部','展开全部')} ${icon(expanded?'chevUp':'chevDown')}</button>`:''}</div>`;
    }

    function feed() {
      const releases=tab==='releases';
      const r=snapshot.repos.find(r=>r.name===chosen);
      const rows=(releases?snapshot.releases:snapshot.commits).filter(c=>!chosen||c.repo===chosen);
      if(!releases && !rows.length && r?.latest) rows.push(r.latest);
      const card=find('.dev-feed');
      card.innerHTML=`<div class="ins-line"><div class="ins-switch" role="group" aria-label="GitHub">
        ${Object.entries(labels).map(([key,title])=>`<button data-stream="${key}" aria-pressed="${key===tab}">${title}</button>`).join('')}</div>
        ${link(chosen?repoLink(chosen):profile,chosen?esc(chosen):'GitHub')}</div>
        <ul>${rows.slice(0,limit).map(c=>{
          const url=releases?c.url:repoLink(c.repo)+'/commit/'+encodeURIComponent(c.sha);
          const text=esc((releases?c.name:c.message)||c.repo);
          return `<li><small>${esc(c.repo)} · <time datetime="${esc(c.date)}">${dateTime(c.date,locale)}</time></small>
            ${url.startsWith(repoLink(c.repo)+'/')?link(url,text):text}
            <code>${esc(releases?c.tag:c.sha.slice(0,7))}</code></li>`;
        }).join('')||`<li>${t('No recent entries here.','這裡暫時沒有紀錄。','这里暂时没有记录。')}</li>`}</ul>
        ${rows.length>limit?`<button class="ins-more" data-more>${t('Show more','顯示更多','显示更多')} ${icon('chevDown')}</button>`:''}`;
    }
    function render() {
      const d=snapshot;
      const repo=d.repos.find(r=>r.name.toLowerCase()===chosen.toLowerCase());
      chosen=repo?.name||'';
      const days=dateCounts(repo,d.days);
      if(!days.some(d=>d.date===day)) day=days.filter(d=>d.count).at(-1)?.date||d.to;
      const stats=[[sum(days),t('Commits · 365 days','近 365 天提交','近 365 天提交')],
        [days.filter(d=>d.count).length,t('Active days','活躍天數','活跃天数')],
        [sum(days.slice(-30)),t('Commits · 30 days','近 30 天提交','近 30 天提交')]];
      body.innerHTML=`<section class="dev-year">
        <div class="ins-line"><h2>${t('Commit calendar','提交日曆','提交日历')}</h2>
          <select data-repository aria-label="${all}"><option value="">${all} · ${d.repos.length}</option>
          ${d.repos.map(r=>`<option ${r.name===chosen?'selected':''}>${esc(r.name)}</option>`).join('')}</select></div>
        <dl class="dev-stats">${stats.map(([n,title])=>`<div><dt>${title}</dt><dd>${total(n)}</dd></div>`).join('')}</dl>
        ${calendar(days)}</section>
        <small class="ins-note">${t('My commits on the default branches of public, non-fork repositories I own. Days use Taipei time.',
          '統計我在自有公開儲存庫預設分支上的提交，排除 fork，依台北時間分日。','统计我在自有公开仓库默认分支上的提交，排除 fork，按台北时间分日。')}</small>
        <div class="dev-pair"><section class="dev-rank"></section><section>${languages(d)}</section></div>
        <section class="dev-feed"></section>
        <div class="ins-line dev-end"><a href="${route('atlas')}" data-view="atlas">${icon('atlas')} ${navLabel('atlas')} ${icon('arrow')}</a>
          ${link(profile+'?tab=repositories',all)}</div>`;
      details(day);ranking();feed();
      find('.heat-calendar').addEventListener('pointerleave',()=>details(day));
    }
    const status=()=>t('Updated','更新於','更新于')+' '+dateTime(snapshot.generatedAt,locale)+' UTC+8 · '+
      t('6-hour sync','每 6 小時同步','每 6 小时同步');
    async function refreshData(force) {
      if(refresh.disabled) return;
      refresh.disabled=true;
      if(force) stamp.textContent=t('Checking for updates…','檢查更新中…','检查更新中…');
      try {
        const data=await load(force);
        if(!root.isConnected) return;
        if(snapshot?.generatedAt!==data.generatedAt) {snapshot=data;render();}
        stamp.textContent=(force?t('Checked · ','已檢查 · ','已检查 · '):'')+status();
      } catch {
        if(!root.isConnected) return;
        if(!snapshot&&cached){snapshot=cached;render();}
        if(snapshot) stamp.textContent=t('Offline copy · ','上次資料 · ','上次数据 · ')+status();
        else {
          stamp.textContent=t('Unable to load activity.','暫時無法取得開發紀錄。','暂时无法获取开发记录。');
          body.innerHTML=`<button data-retry class="ins-more">${retry}</button>`;
        }
      } finally {refresh.disabled=false;body.setAttribute('aria-busy','false');}
    }
    root.addEventListener('change',e=>{
      if(e.target.matches('[data-day]')){
        pick(e.target.value);
        e.target.value=day;
      } else if(e.target.matches('[data-repository]')) {
        chosen=e.target.value;day='';limit=5;render();save();find('[data-repository]').focus({preventScroll:true});
      } else if(e.target.matches('[data-range]')) {
        range=Number(e.target.value);ranking();save();find('[data-range]').focus({preventScroll:true});
      }
    });
    root.addEventListener('click',e=>{
      const btn=e.target.closest('button');
      if(!btn) return;
      if(btn.matches('[data-refresh],[data-retry]')) {refreshData(true);return;}
      if(!snapshot) return;
      if(btn.dataset.date) {pick(btn.dataset.date);return;}
      if(btn.dataset.repo) {
        chosen=chosen===btn.dataset.repo?'':btn.dataset.repo;
        day='';limit=5;render();save();
        find('[data-repository]').focus({preventScroll:true});
        root.scrollIntoView({block:'start'});return;
      }
      if(btn.hasAttribute('data-expand')) {
        expanded=!expanded;ranking();find('[data-expand]').focus({preventScroll:true});return;
      }
      if(btn.dataset.stream || btn.hasAttribute('data-more')) {
        if(btn.dataset.stream){tab=btn.dataset.stream;limit=5;} else limit+=5;
        feed();save();
        const target=btn.dataset.stream?find(`[data-stream="${tab}"]`):find(`.dev-feed li:nth-child(${limit-4}) a`);
        target?.focus({preventScroll:true});
      }
    });
    root.addEventListener('pointerover',e=>{if(e.target.dataset.date) details(e.target.dataset.date);});
    root.addEventListener('keydown',e=>{
      if(!e.target.dataset.date) return;
      const ds=snapshot.days, i=ds.findIndex(d=>d.date===day);
      const keys={ArrowLeft:-7,ArrowRight:7,ArrowUp:-1,ArrowDown:1,Home:-i,End:ds.length-1-i};
      if(!Object.hasOwn(keys,e.key)) return;
      e.preventDefault();
      pick(ds[Math.min(ds.length-1,Math.max(0,i+keys[e.key]))].date,true);
    });
    const check=()=>{if(!document.hidden && root.isConnected && Date.now()-lastRead>900000) refreshData(false);};
    const timer=setInterval(check,900000);
    document.addEventListener('visibilitychange',check);
    refreshData(false);
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',check);};
  }
  window.NiansiaDeveloper={mount,preview,load,latest:()=>cached};
})();
